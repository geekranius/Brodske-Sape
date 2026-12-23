// Ugradi ../public u sam Worker (src/datoteke.gen.js), za objavu bez Workers Static Assets.
// Koristi se samo s wrangler.ugradeno.jsonc (npm run deploy:ugradeno). Obični "npm run deploy" ovo ne treba.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { izmjene, primijeni, zbijeno } from '../../prijevod/rjecnik.mjs';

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
// (paket.txt). Bez njega (igra otvorena unutar Facebooka na iPhoneu, privatni način) sve skripte dolaze
// spojene u jednu datoteku (js/sve.js), a tek ako ni nje nema, preglednik traži svaku posebno.
// Ako se skripte ne slože (objava usred prvog otvaranja, oštećena kopija), stranica se sama osvježi,
// a drugi put prije toga isprazni spremnik igre. Napredak nije u tom spremniku. Bez poslužitelja se ne prazni.
const pokreni = `<script>(function(){
var m=${JSON.stringify([...moduli].map((p) => p.slice(1)))},s=navigator.serviceWorker,g=0,O='bs_opet',S=window.sessionStorage;
function pao(){if(window.__brod||g>1)return;g=2;var n;try{n=+S.getItem(O)||0;S.setItem(O,n+1)}catch(e){return}
if(n>1)return;if(!n)return location.reload();
fetch('/popis.json',{cache:'no-store'}).then(function(r){if(r.ok)return caches.delete('brodske-sape-v1').then(function(){return s&&s.getRegistration()}).then(function(r){return r&&r.unregister()}).then(function(){location.reload()})}).catch(function(){})}
addEventListener('error',function(e){if(e.error instanceof SyntaxError||/import|export|module/i.test(e.message||''))pao()});
addEventListener('load',function(){setTimeout(function(){if(window.__brod)try{S.removeItem(O)}catch(e){}},15000)});
function b(){if(g)return;g=1;var j=document.createElement('script');j.type='module';j.src='js/sve.js';j.onerror=function(){g=0;k()};document.body.appendChild(j)}
function k(){if(g)return;g=1;m.forEach(function(p){var l=document.createElement('link');l.rel='modulepreload';l.href=p;document.head.appendChild(l)});var j=document.createElement('script');j.type='module';j.src='js/main.js';j.onerror=pao;document.body.appendChild(j)}
if(!s)return b();if(s.controller)return k();
s.addEventListener('controllerchange',k);setTimeout(b,6000);s.register('/sw.js').catch(b);
})()</script>`;
// verzija skripti na stranici; poslužitelj zna već imati noviju
const verzija = JSON.parse(fs.readFileSync(path.resolve(dir, '../../package.json'), 'utf8')).version;
const GLAVNA = '<script type="module" src="js/main.js"></script>';
const STILOVI = /(?:<link rel="stylesheet" href="css\/[\w-]+\.css" \/>\s*)+/;
if (html.split(GLAVNA).length !== 2 || !STILOVI.test(html)) throw new Error('index.html: nema očekivanih oznaka za skripte i stilove');
// svi stilovi u jednoj datoteci, istim redom
const stilovi = [...html.match(STILOVI)[0].matchAll(/href="(css\/[\w-]+\.css)"/g)].map((m) => Buffer.from(files['/' + m[1]], 'base64').toString());
files['/css/sve.css'] = Buffer.from(stilovi.join('\n')).toString('base64');
files['/index.html'] = Buffer.from(html.replace('<html ', `<html data-verzija="${verzija}" `).replace(STILOVI, '<link rel="stylesheet" href="css/sve.css" />\n').replace(GLAVNA, () => pokreni)).toString('base64');

// Igrač skida skripte i stilove bez komentara i suvišnih razmaka: petina manje. (Worker smije imati
// do 64 MB nesažeto, granice od 3 MB sažeto više nema.) Imena ostaju ista. Redak iz prijave greške vrati gdje.mjs.
// esbuild dolazi uz wrangler; gdje njega nema (testovi), datoteke ostaju kakve jesu.
let esbuild = null;
try {
  esbuild = createRequire(import.meta.url)('esbuild');
} catch {
  console.warn('esbuild nije instaliran (npm ci u cloudflare/): skripte ostaju pune veličine.');
}
if (esbuild) {
  for (const p of Object.keys(files)) {
    const vrsta = p.split('.').pop();
    if (vrsta !== 'js' && vrsta !== 'css') continue;
    const { code } = esbuild.transformSync(Buffer.from(files[p], 'base64').toString(), { loader: vrsta, minifyWhitespace: true, charset: 'utf8', legalComments: 'inline', target: 'esnext' });
    files[p] = Buffer.from(code).toString('base64');
  }
}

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

// Engleska igra (/en/) su iste datoteke s drugim tekstom, pa se uz paket šalju samo izmjene: prvi red je
// popis [putanja, duljina, otisak engleske, otisak hrvatske], a iza njega izmjene svake datoteke.
// Nanose ih worker-ugradeno.js i sw.js. Što nije ovdje, na engleskom je ista datoteka iz korijena.
const skripte = () => tekstovi.map((p, i) => [p.split('/').pop(), sadrzaj[i], p]).filter(([, , p]) => /^\/js\/[^/]+\.js$/.test(p));
const red = [];
const blokovi = [];
tekstovi.forEach((p, i) => {
  const l = izmjene(p, sadrzaj[i], skripte);
  if (!l) return;
  const engleska = primijeni(sadrzaj[i], l);
  const blok = JSON.stringify(zbijeno(sadrzaj[i], l));
  otisci['/en' + p] = otisak(engleska);
  red.push([p, blok.length, otisci['/en' + p], otisci[p]]);
  blokovi.push(blok);
});
const izmjeneEn = JSON.stringify(red) + '\n' + blokovi.join('');
otisci['/en/izmjene.txt'] = otisak(izmjeneEn);
const manifest = '/manifest.webmanifest';
const manifestHr = Buffer.from(files[manifest], 'base64').toString();
const manifestEn = primijeni(manifestHr, izmjene(manifest, manifestHr));
files['/en' + manifest] = Buffer.from(manifestEn).toString('base64');
otisci['/en' + manifest] = otisak(manifestEn);

// Sve skripte u jednoj datoteci, za preglednike bez service workera. Nije u popisu, da je sw.js ne skida.
const naEngleskom = new Map(tekstovi.map((p, i) => [p, izmjene(p, sadrzaj[i], skripte)]));
async function spojeno(jezik) {
  const izvor = new Map(tekstovi.map((p, i) => [p, jezik === 'en' && naEngleskom.get(p) ? primijeni(sadrzaj[i], naEngleskom.get(p)) : sadrzaj[i]]));
  const { outputFiles } = await esbuild.build({
    entryPoints: ['/js/main.js'], bundle: true, write: false, format: 'esm', target: 'esnext', charset: 'utf8', minifyWhitespace: true, legalComments: 'inline', logLevel: 'error',
    plugins: [{
      name: 'igra',
      setup(b) {
        b.onResolve({ filter: /^(three|\/.*|\.\.?\/.*)$/ }, (a) => ({ path: a.path === 'three' ? '/vendor/three.module.js' : path.posix.resolve(path.posix.dirname(a.importer || '/js/x'), a.path), namespace: 'igra' }));
        b.onLoad({ filter: /.*/, namespace: 'igra' }, (a) => ({ contents: izvor.get(a.path), loader: 'js' }));
      },
    }],
  });
  return outputFiles[0].text;
}
const sve = {};
if (esbuild) for (const j of ['hr', 'en']) sve[j === 'en' ? '/en/js/sve.js' : '/js/sve.js'] = await spojeno(j);
const sveOtisci = Object.fromEntries(Object.entries(sve).map(([p, t]) => [p, otisak(t)]));
fs.writeFileSync(out, '// Generirano, ne uređivati.\nexport default ' + JSON.stringify(files) + ';\nexport const OTISCI = ' + JSON.stringify(otisci) + ';\nexport const PAKET = ' + JSON.stringify(paket) + ';\nexport const IZMJENE_EN = ' + JSON.stringify(izmjeneEn) + ';\nexport const SVE = ' + JSON.stringify(sve) + ';\nexport const SVE_OTISCI = ' + JSON.stringify(sveOtisci) + ';\n');
console.log(`Ugrađeno ${Object.keys(otisci).length} datoteka u ${path.relative(process.cwd(), out)}`);
