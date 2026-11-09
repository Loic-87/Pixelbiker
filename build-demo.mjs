// Fabrique la démo du jeu pour le portfolio : index.html minifié (JS + CSS) et config.js sans serveur.
// Utilise les outils déjà installés dans le portfolio (rolldown et lightningcss, fournis avec Vite).
// Usage : node build-demo.mjs "<dossier du portfolio>"
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const portfolio = process.argv[2];
if (!portfolio || !fs.existsSync(path.join(portfolio, 'node_modules'))) {
  console.error('Usage : node build-demo.mjs "<dossier du portfolio>" (avec ses node_modules installés)');
  process.exit(1);
}
const nm = path.join(portfolio, 'node_modules');
const { minifySync } = await import(pathToFileURL(path.join(nm, 'rolldown/dist/experimental-index.mjs')));
const { transform: minifyCss } = createRequire(path.join(nm, 'x.js'))('lightningcss');

const src = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const out = path.join(portfolio, 'public', 'jeux', 'tron');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

let html = src
  // CSS minifié
  .replace(/<style>([\s\S]*?)<\/style>/, (m, css) =>
    '<style>' + minifyCss({ filename: 'tron.css', code: Buffer.from(css), minify: true }).code.toString() + '</style>')
  // JS du jeu minifié (les noms globaux restent, le reste est raccourci, commentaires supprimés)
  .replace(/<script>([\s\S]*?)<\/script>/, (m, js) => {
    const r = minifySync('tron.js', js, { compress: true, mangle: { toplevel: false } });
    if (r.errors && r.errors.length) throw new Error(r.errors.map(e => e.message).join('\n'));
    return '<script>' + r.code + '</script>';
  })
  // commentaires HTML et lignes vides
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/\n\s*\n/g, '\n');

fs.writeFileSync(path.join(out, 'index.html'), html);
// la démo n'a pas de serveur de classement : le jeu l'indique au lieu d'essayer de s'y connecter
fs.writeFileSync(path.join(out, 'config.js'), "window.TRON_SERVER='';window.TRON_NO_SERVER=true;\n");

const kb = f => (fs.statSync(path.join(out, f)).size / 1024).toFixed(0) + ' Ko';
console.log(`Démo écrite dans ${out} : index.html ${kb('index.html')} (source ${(src.length / 1024).toFixed(0)} Ko), config.js`);
