# TRON Light Cycles - textes pour le portfolio

## Titre

TRON Light Cycles - jeu web multijoueur

## Accroche (carte projet, 1 phrase)

Jeu de motos de lumière façon Tron dans le navigateur, avec vue 3D, IA, multijoueur en ligne
et classement protégé contre la triche.

## Description courte (2 à 3 lignes)

Un jeu d'arcade inspiré du film Tron : chaque moto laisse un mur de lumière derrière elle, le
dernier survivant gagne. Trois vues (2D, 3D, poursuite), IA, tournoi, éditeur de circuits,
multijoueur en ligne entre navigateurs et classement en ligne avec un serveur Node/Express.

## Description longue

TRON Light Cycles est un jeu web que j'ai imaginé comme projet personnel. Il tient dans un seul
fichier HTML en JavaScript sans framework, avec un rendu 2D (Canvas) et un rendu 3D (Three.js),
et se joue au clavier ou à la manette.

Au-delà du jeu en solo contre l'IA, j'ai voulu un vrai mode en ligne : les joueurs se connectent
directement entre navigateurs (WebRTC) avec un code de partie, discutent dans un salon et
s'affrontent en partie libre ou en tournoi. Un serveur Node/Express avec une base PostgreSQL tient
un classement en ligne, avec un système qui empêche un joueur de s'inventer des victoires.

## Fonctionnalités (liste à puces)

- 3 vues : 2D de dessus, 3D inclinée façon film, caméra de poursuite avec mini-carte
- IA à 3 niveaux qui mesure l'espace libre autour d'elle
- Bonus (turbo, fantôme, ralenti, bouclier) et mode Legacy où les murs s'effacent
- Tournoi en 5 manches avec classement aux points et records
- Éditeur de circuits avec obstacles et symétrie
- Manette (Xbox / PlayStation) avec vibrations
- Musique et sons de moteur générés en direct (Web Audio API)
- Multijoueur en ligne jusqu'à 4 pilotes, écran partagé, chat et messages rapides
- Classement en ligne : API Node/Express + PostgreSQL, validation par la majorité des joueurs

## Technologies

JavaScript, HTML, CSS, Canvas 2D, Three.js, Web Audio API, Gamepad API, WebRTC (PeerJS),
Node.js, Express, PostgreSQL (Neon), SQLite, Render, Git

## Compétences mises en avant

- Développement d'un jeu en JavaScript sans framework (boucle de jeu, collisions, rendu)
- Création d'une API REST avec Node.js et Express
- Base de données SQL (PostgreSQL / SQLite) : schéma, requêtes, transactions
- Communication temps réel entre navigateurs (WebRTC)
- Sécurité : validation des données, échappement contre l'injection de HTML, jetons d'authentification
- Mise en ligne d'une application (Render + Neon)

## Mention de l'IA (à garder, adapter si besoin)

Projet mené avec un assistant de code IA (Claude Code) : j'ai imaginé le jeu, décidé de chaque
fonctionnalité et fait les choix de conception ; le code a été écrit et testé avec l'aide de l'IA.

## Liens à compléter

- Jouer : adresse du site `tron` sur Render (après la mise en ligne)
- Code : adresse du dépôt GitHub `tron-neon` (à rendre public si tu veux que les recruteurs le voient)
