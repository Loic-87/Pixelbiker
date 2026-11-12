// Fabrique la version publiée du jeu : index.html minifié (JS + CSS) et config.js sans serveur.
// Utilise rolldown et lightningcss, installés par `npm install` (devDependencies du package.json).
// Usage : npm run build                 -> écrit dans dist/ (c'est ce que fait Netlify)
//         node build-demo.mjs <dossier>  -> écrit dans un autre dossier
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { minifySync } from 'rolldown/experimental';
import { transform as minifyCss } from 'lightningcss';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(root, process.argv[2] || 'dist');

const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let html = src
  // CSS minifié
  .replace(/<style>([\s\S]*?)<\/style>/, (m, css) =>
    '<style>' + minifyCss({ filename: 'game.css', code: Buffer.from(css), minify: true }).code.toString() + '</style>')
  // JS du jeu minifié (les noms globaux restent, le reste est raccourci, commentaires supprimés)
  .replace(/<script>([\s\S]*?)<\/script>/, (m, js) => {
    const r = minifySync('game.js', js, { compress: true, mangle: { toplevel: false } });
    if (r.errors && r.errors.length) throw new Error(r.errors.map(e => e.message).join('\n'));
    return '<script>' + r.code + '</script>';
  })
  // commentaires HTML et lignes vides
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\n\s*\n/g, '\n');

fs.writeFileSync(path.join(out, 'index.html'), html);
// la version publiée n'a pas encore de serveur de classement : le jeu l'indique au lieu d'essayer de s'y connecter
fs.writeFileSync(path.join(out, 'config.js'), "window.TRON_SERVER='';window.TRON_NO_SERVER=true;\n");

const kb = f => (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + ' Ko';
console.log(`Jeu écrit dans ${out} : index.html ${kb('index.html')} (source ${(src.length / 1024).toFixed(0)} Ko), config.js`);
