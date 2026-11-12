// Serveur de classement en ligne du jeu Laser Riders
// Local : npm install puis npm start (SQLite, port 3000)
// En ligne : variable DATABASE_URL (PostgreSQL) et PORT fournie par l'hébergeur
const crypto = require('crypto');
const express = require('express');
const db = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// ---------- Outils ----------
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');
const randomId = (n, chars = 'abcdefghijklmnopqrstuvwxyz0123456789') =>
  Array.from(crypto.randomBytes(n), b => chars[b % chars.length]).join('');

// mêmes règles que dans le jeu : lettres, chiffres, espace et - _ . (12 caractères maximum)
function cleanPseudo(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9ÀÂÄÇÉÈÊËÎÏÔÖÙÛÜ _.-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12);
}

// ---------- Middlewares ----------
app.disable('x-powered-by');
// en ligne, le serveur est derrière le relais de l'hébergeur : on lit la vraie adresse du joueur
if (process.env.TRUST_PROXY !== '0') app.set('trust proxy', 1);
app.use(express.json({ limit: '10kb' }));

// CORS : origines autorisées (ALLOWED_ORIGINS, séparées par des virgules), ou toutes par défaut.
// Pas de cookies : l'authentification passe par un jeton dans l'en-tête Authorization.
const ALLOWED = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (!ALLOWED.length) res.set('Access-Control-Allow-Origin', '*');
  else if (origin && ALLOWED.includes(origin)) { res.set('Access-Control-Allow-Origin', origin); res.set('Vary', 'Origin'); }
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// limite simple : 60 requêtes par minute et par adresse IP
const hits = new Map();
app.use((req, res, next) => {
  const now = Date.now(), key = req.ip;
  const h = hits.get(key) || { count: 0, reset: now + 60_000 };
  if (now > h.reset) { h.count = 0; h.reset = now + 60_000; }
  h.count++;
  hits.set(key, h);
  if (h.count > 60) return res.status(429).json({ error: 'Trop de requêtes, réessaie dans une minute' });
  next();
});
setInterval(() => { const now = Date.now(); for (const [k, h] of hits) if (now > h.reset) hits.delete(k); }, 60_000).unref();

// authentification : "Authorization: Bearer <jeton>"
async function auth(req, res, next) {
  const token = (req.get('Authorization') || '').replace(/^Bearer /, '');
  if (!/^[a-f0-9]{64}$/.test(token)) return res.status(401).json({ error: 'Jeton manquant ou invalide' });
  const [player] = await db.query('SELECT id, pseudo FROM players WHERE token_hash = ?', [sha256(token)]);
  if (!player) return res.status(401).json({ error: 'Jeton inconnu' });
  req.player = player;
  next();
}

// ---------- Routes ----------
app.get('/api/health', async (req, res) => {
  await db.query('SELECT 1 AS ok');
  res.json({ ok: true, name: 'tron-classement', db: db.kind });
});

// inscription : renvoie un identifiant public et un jeton secret (à garder côté joueur)
app.post('/api/players', async (req, res) => {
  const pseudo = cleanPseudo(req.body && req.body.pseudo);
  if (!pseudo) return res.status(400).json({ error: 'Pseudo invalide' });
  const id = randomId(12);
  const token = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO players (id, pseudo, token_hash, created_at) VALUES (?, ?, ?, ?)', [id, pseudo, sha256(token), Date.now()]);
  res.status(201).json({ id, token, pseudo });
});

// changement de pseudo
app.put('/api/players/me', auth, async (req, res) => {
  const pseudo = cleanPseudo(req.body && req.body.pseudo);
  if (!pseudo) return res.status(400).json({ error: 'Pseudo invalide' });
  await db.query('UPDATE players SET pseudo = ? WHERE id = ?', [pseudo, req.player.id]);
  res.json({ id: req.player.id, pseudo });
});

// Envoi d'un résultat. Chaque joueur de la partie envoie sa version ;
// la partie n'est validée que quand la majorité des joueurs a envoyé exactement le même résultat.
app.post('/api/results', auth, async (req, res) => {
  const b = req.body || {};
  if (typeof b.matchId !== 'string' || !/^[A-Za-z0-9]{12}$/.test(b.matchId)) return res.status(400).json({ error: 'Identifiant de partie invalide' });
  if (b.type !== 'partie' && b.type !== 'tournoi') return res.status(400).json({ error: 'Type de partie invalide' });
  if (!Array.isArray(b.players) || b.players.length < 2 || b.players.length > 4) return res.status(400).json({ error: 'Il faut de 2 à 4 joueurs' });

  const players = [];
  for (const p of b.players) {
    if (!p || typeof p.playerId !== 'string' || !/^[a-z0-9]{12}$/.test(p.playerId)) return res.status(400).json({ error: 'Joueur invalide' });
    if (!Number.isInteger(p.place) || p.place < 1 || p.place > 4) return res.status(400).json({ error: 'Place invalide' });
    const points = b.type === 'tournoi' && Number.isInteger(p.points) && p.points >= 0 && p.points <= 60 ? p.points : 0;
    players.push({ playerId: p.playerId, place: p.place, points });
  }
  if (new Set(players.map(p => p.playerId)).size !== players.length) return res.status(400).json({ error: 'Joueur en double' });
  if (!players.some(p => p.playerId === req.player.id)) return res.status(403).json({ error: 'Tu ne fais pas partie de cette partie' });
  const known = await db.query(`SELECT id FROM players WHERE id IN (${players.map(() => '?').join(', ')})`, players.map(p => p.playerId));
  if (known.length !== players.length) return res.status(400).json({ error: 'Joueur inconnu' });
  if ((await db.query('SELECT id FROM matches WHERE id = ?', [b.matchId])).length) return res.json({ status: 'confirmed' });

  // version canonique du résultat (ordre fixe) pour comparer les envois des différents joueurs
  players.sort((a, c) => a.playerId.localeCompare(c.playerId));
  const payload = JSON.stringify({ type: b.type, players });
  const hash = sha256(b.matchId + payload);
  await db.query(`INSERT INTO submissions (match_id, submitter_id, payload_hash, payload, created_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT (match_id, submitter_id) DO NOTHING`, [b.matchId, req.player.id, hash, payload, Date.now()]);

  const needed = Math.floor(players.length / 2) + 1; // majorité : 2 sur 2, 2 sur 3, 3 sur 4
  const [{ n }] = await db.query('SELECT COUNT(*) AS n FROM submissions WHERE match_id = ? AND payload_hash = ?', [b.matchId, hash]);
  if (Number(n) < needed) return res.status(202).json({ status: 'pending', confirmations: Number(n), needed });

  try {
    await db.transaction(async q => {
      await q('INSERT INTO matches (id, type, confirmed_at) VALUES (?, ?, ?)', [b.matchId, b.type, Date.now()]);
      for (const p of players) await q('INSERT INTO match_players (match_id, player_id, place, points) VALUES (?, ?, ?, ?)', [b.matchId, p.playerId, p.place, p.points]);
    });
  } catch (e) {
    // validée au même moment par un autre envoi : rien à refaire
    if (!(await db.query('SELECT id FROM matches WHERE id = ?', [b.matchId])).length) throw e;
  }
  res.json({ status: 'confirmed' });
});

// classement : victoires, puis % de victoires, puis points de tournoi
app.get('/api/leaderboard', async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const rows = await db.query(`
    SELECT p.id, p.pseudo,
           COUNT(*) AS games,
           SUM(CASE WHEN mp.place = 1 THEN 1 ELSE 0 END) AS wins,
           SUM(CASE WHEN m.type = 'tournoi' THEN mp.points ELSE 0 END) AS points,
           MAX(m.confirmed_at) AS last
    FROM match_players mp
    JOIN matches m ON m.id = mp.match_id
    JOIN players p ON p.id = mp.player_id
    GROUP BY p.id, p.pseudo
    ORDER BY wins DESC, CAST(SUM(CASE WHEN mp.place = 1 THEN 1 ELSE 0 END) AS REAL) / COUNT(*) DESC, points DESC, games DESC
    LIMIT ?`, [limit]);
  // PostgreSQL renvoie les grands nombres en texte : on les convertit
  res.json(rows.map(r => ({ id: r.id, pseudo: r.pseudo, games: Number(r.games), wins: Number(r.wins), points: Number(r.points), last: Number(r.last) })));
});

// erreurs : jamais de détail technique renvoyé au client
app.use((req, res) => res.status(404).json({ error: 'Route inconnue' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') return res.status(400).json({ error: 'Requête invalide' });
  console.error(err);
  res.status(500).json({ error: 'Erreur du serveur' });
});

db.init()
  .then(() => app.listen(PORT, () => console.log(`Serveur de classement Laser Riders sur le port ${PORT} (base : ${db.kind})`)))
  .catch(err => { console.error('Impossible de préparer la base :', err.message); process.exit(1); });
