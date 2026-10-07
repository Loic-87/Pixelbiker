// Accès à la base de données.
// - En ligne : PostgreSQL (Neon) si la variable DATABASE_URL est définie
// - En local : SQLite intégré à Node, dans data/classement.db (rien à installer)
// Les deux offrent la même interface : query(sql, params) et transaction(fn), avec des "?" comme paramètres.
const fs = require('fs');
const path = require('path');

const SCHEMA = `
  -- un joueur : identifiant public + empreinte de son jeton secret (le jeton lui-même n'est jamais stocké)
  CREATE TABLE IF NOT EXISTS players (
    id          TEXT PRIMARY KEY,
    pseudo      TEXT NOT NULL,
    token_hash  TEXT NOT NULL UNIQUE,
    created_at  BIGINT NOT NULL
  );

  -- chaque joueur envoie sa version du résultat d'une partie
  CREATE TABLE IF NOT EXISTS submissions (
    match_id      TEXT NOT NULL,
    submitter_id  TEXT NOT NULL REFERENCES players(id),
    payload_hash  TEXT NOT NULL,
    payload       TEXT NOT NULL,
    created_at    BIGINT NOT NULL,
    PRIMARY KEY (match_id, submitter_id)
  );

  -- parties validées (la majorité des joueurs a envoyé le même résultat)
  CREATE TABLE IF NOT EXISTS matches (
    id            TEXT PRIMARY KEY,
    type          TEXT NOT NULL CHECK (type IN ('partie', 'tournoi')),
    confirmed_at  BIGINT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS match_players (
    match_id   TEXT NOT NULL REFERENCES matches(id),
    player_id  TEXT NOT NULL REFERENCES players(id),
    place      INTEGER NOT NULL,
    points     INTEGER NOT NULL,
    PRIMARY KEY (match_id, player_id)
  );
`;

function postgres(url) {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: url, max: 5 });
  // "?" -> "$1", "$2"... (syntaxe PostgreSQL)
  const toPg = sql => { let i = 0; return sql.replace(/\?/g, () => '$' + ++i); };
  const run = (client, sql, params = []) => client.query(toPg(sql), params).then(r => r.rows);
  return {
    kind: 'postgres',
    init: () => pool.query(SCHEMA),
    query: (sql, params) => run(pool, sql, params),
    async transaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn((sql, params) => run(client, sql, params));
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

function sqlite() {
  const { DatabaseSync } = require('node:sqlite');
  const dir = process.env.DATA_DIR || path.join(__dirname, 'data');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'classement.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const run = (sql, params = []) => {
    const stmt = db.prepare(sql);
    return /^\s*select/i.test(sql) ? stmt.all(...params) : (stmt.run(...params), []);
  };
  return {
    kind: 'sqlite',
    init: async () => db.exec(SCHEMA),
    query: async (sql, params) => run(sql, params),
    async transaction(fn) {
      db.exec('BEGIN');
      try {
        const out = await fn(async (sql, params) => run(sql, params));
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

module.exports = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL) : sqlite();
