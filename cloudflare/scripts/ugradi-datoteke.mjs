// Ugradi ../public u sam Worker (src/datoteke.gen.js), za objavu bez Workers Static Assets.
// Koristi se samo s wrangler.ugradeno.jsonc (npm run deploy:ugradeno). Obični "npm run deploy" ovo ne treba.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const pub = path.resolve(dir, '../../public');
const out = path.resolve(dir, '../src/datoteke.gen.js');
const files = {};
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else files['/' + path.relative(pub, p).split(path.sep).join('/')] = fs.readFileSync(p).toString('base64');
  }
}
walk(pub);

// Preglednik inače sazna za module tek kad pročita one koji ih uvoze, pa čeka krug po krug.
// Popis svih modula pušta ga da ih zatraži odjednom.
const moduli = new Set();
(function uvozi(p) {
  if (moduli.has(p) || !files[p]) return;
  moduli.add(p);
  for (const m of Buffer.from(files[p], 'base64').toString().matchAll(/^(?:import|export)\b[^;'"]*?(?:from\s*)?['"](\.\.?\/[^'"]+|three)['"]/gm)) {
    uvozi(m[1] === 'three' ? '/vendor/three.module.js' : path.posix.join(path.posix.dirname(p), m[1]));
  }
})('/js/main.js');
const html = Buffer.from(files['/index.html'], 'base64').toString();
// Prvi posjet: stranica pričeka service worker (najviše 6 s), pa on skripte uzme jednim zahtjevom
// (paket.txt). Bez njega preglednik traži svaku skriptu posebno.
const pokreni = `<script>(function(){
var m=${JSON.stringify([...moduli].map((p) => p.slice(1)))},s=navigator.serviceWorker,g=0;
function k(){if(g)return;g=1;m.forEach(function(p){var l=document.createElement('link');l.rel='modulepreload';l.href=p;document.head.appendChild(l)});var j=document.createElement('script');j.type='module';j.src='js/main.js';document.body.appendChild(j)}
if(!s||s.controller)return k();
s.addEventListener('controllerchange',k);setTimeout(k,6000);s.register('sw.js').catch(k);
})()</script>`;
const GLAVNA = '<script type="module" src="js/main.js"></script>';
const STILOVI = /(?:<link rel="stylesheet" href="css\/[\w-]+\.css" \/>\s*)+/;
if (html.split(GLAVNA).length !== 2 || !STILOVI.test(html)) throw new Error('index.html: nema očekivanih oznaka za skripte i stilove');
// svi stilovi u jednoj datoteci, istim redom
const stilovi = [...html.match(STILOVI)[0].matchAll(/href="(css\/[\w-]+\.css)"/g)].map((m) => Buffer.from(files['/' + m[1]], 'base64').toString());
files['/css/sve.css'] = Buffer.from(stilovi.join('\n')).toString('base64');
files['/index.html'] = Buffer.from(html.replace(STILOVI, '<link rel="stylesheet" href="css/sve.css" />\n').replace(GLAVNA, () => pokreni)).toString('base64');

// otisak sadržaja: po njemu preglednik zna što već ima, pa skida samo ono što se promijenilo
const otisak = (b) => createHash('sha256').update(b).digest('base64url').slice(0, 16);
const otisci = {};
for (const [p, b] of Object.entries(files)) otisci[p] = otisak(b);

// Tekstovi idu u jedan niz (paket): prvi red je popis [putanja, duljina, otisak], a iza njega datoteke.
// Worker ga pošalje kakav jest, a pojedinu datoteku izreže iz njega.
const tekstovi = Object.keys(files).filter((p) => /\.(js|css|html)$/.test(p) && p !== '/sw.js');
const sadrzaj = tekstovi.map((p) => Buffer.from(files[p], 'base64').toString());
const paket = JSON.stringify(tekstovi.map((p, i) => [p, sadrzaj[i].length, otisci[p]])) + '\n' + sadrzaj.join('');
for (const p of tekstovi) delete files[p];
otisci['/paket.txt'] = otisak(paket);
fs.writeFileSync(out, '// Generirano, ne uređivati.\nexport default ' + JSON.stringify(files) + ';\nexport const OTISCI = ' + JSON.stringify(otisci) + ';\nexport const PAKET = ' + JSON.stringify(paket) + ';\n');
console.log(`Ugrađeno ${Object.keys(otisci).length} datoteka u ${path.relative(process.cwd(), out)}`);
