# Laser Riders

Jeu de motos laser, style néon, dans le navigateur : vues 2D / 3D / poursuite,
IA, bonus, mode Mirage, tournoi, éditeur de circuits, manette, multijoueur en ligne (WebRTC)
et classement en ligne.

## Jouer en local

- Ouvrir `index.html` dans le navigateur, ou lancer `node serve.js` puis ouvrir http://localhost:5180
- Serveur de classement (facultatif) : voir [server/README.md](server/README.md)

## Version publiée sur Netlify (sans classement)

https://pixelbiker.netlify.app : Netlify lance `npm run build` (`build-demo.mjs`), qui écrit dans `dist/` une version minifiée du jeu (JS et CSS, sans source map) et un `config.js` qui désactive le classement en ligne. Seul `dist/` est publié : le code source et le serveur restent privés. À chaque `git push`, Netlify republie tout seul. Le multijoueur entre amis (WebRTC) marche quand même.

Pour tester la version publiée en local : `npm install`, `npm run build`, puis servir le dossier `dist/`.

## Mise en ligne complète avec classement (Render + Neon, gratuit)

Le fichier `render.yaml` décrit les deux services : le **jeu** (site statique) et le
**serveur de classement** (Node/Express). La base de données PostgreSQL est chez **Neon**.

1. **Neon** (https://neon.tech) : créer un projet, puis copier la *connection string*
   (`postgresql://...?sslmode=require`).
2. **Render** (https://render.com) : se connecter avec GitHub, puis
   **New > Blueprint**, choisir ce dépôt. Render lit `render.yaml` et crée les deux services.
3. Quand Render demande `DATABASE_URL`, coller la connection string de Neon.
4. Une fois déployé, le jeu est disponible à l'adresse du service `laser-riders` (https://laser-riders-xxxx.onrender.com).
   Son adresse de serveur de classement est remplie automatiquement.

À chaque `git push`, Render redéploie automatiquement.

Offre gratuite : le serveur de classement s'endort après 15 minutes sans visite et met jusqu'à
une minute à se réveiller ; le jeu le réveille dès qu'on ouvre l'écran « Jouer en ligne ».
