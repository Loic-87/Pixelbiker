# Serveur de classement Laser Riders

API Node/Express + SQLite (intégré à Node 22.13+) pour le classement en ligne du jeu.

## Lancer en local

```bash
npm install
npm start
```

Le serveur écoute sur `http://localhost:3000` (variable `PORT` pour changer).
La base est créée dans `data/classement.db` (variable `DATA_DIR` pour changer de dossier).

Dans le jeu : **Classement amis > SERVEUR EN LIGNE**, adresse `http://localhost:3000`.

## API

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/health` | vérifie que le serveur répond |
| POST | `/api/players` `{ pseudo }` | inscription, renvoie `{ id, token }` |
| PUT | `/api/players/me` `{ pseudo }` | change le pseudo (jeton requis) |
| POST | `/api/results` `{ matchId, type, players: [{ playerId, place, points }] }` | envoie un résultat (jeton requis) |
| GET | `/api/leaderboard?limit=50` | classement |

Authentification : en-tête `Authorization: Bearer <jeton>`. Seule l'empreinte SHA-256 du jeton est stockée.

## Anti-triche

Chaque joueur envoie le résultat avec son propre jeton. Une partie n'est validée que quand la
**majorité des joueurs** a envoyé exactement le même résultat (2 sur 2, 2 sur 3, 3 sur 4).
Côté jeu, chaque joueur calcule les places à partir de ce qu'il a vu lui-même : un hôte qui
modifierait le résultat ne serait pas confirmé par les autres.

Limite : des joueurs qui s'entendent (la majorité d'une partie) peuvent encore valider un faux résultat.

## Mettre en ligne

Pour jouer entre amis sur des réseaux différents, le serveur doit être accessible à tous :
hébergeur Node (Render, Railway, Fly.io, un VPS...) avec un disque persistant pour `DATA_DIR`.
Si le jeu est servi en **https**, le serveur doit l'être aussi (sinon le navigateur bloque les requêtes).
