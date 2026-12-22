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
// Popis svih modula u <head> pušta ga da ih zatraži odjednom.
const moduli = new Set();
(function uvozi(p) {
  if (moduli.has(p) || !files[p]) return;
  moduli.add(p);
  for (const m of Buffer.from(files[p], 'base64').toString().matchAll(/^(?:import|export)\b[^;'"]*?(?:from\s*)?['"](\.\.?\/[^'"]+|three)['"]/gm)) {
    uvozi(m[1] === 'three' ? '/vendor/three.module.js' : path.posix.join(path.posix.dirname(p), m[1]));
  }
})('/js/main.js');
const html = Buffer.from(files['/index.html'], 'base64').toString();
const mjesto = html.indexOf('</script>', html.indexOf('type="importmap"')) + '</script>'.length;
const veze = [...moduli].map((p) => `<link rel="modulepreload" href="${p.slice(1)}" />`).join('\n');
files['/index.html'] = Buffer.from(html.slice(0, mjesto) + '\n' + veze + html.slice(mjesto)).toString('base64');

// otisak sadržaja: po njemu preglednik zna što već ima, pa skida samo ono što se promijenilo
const otisci = {};
for (const [p, b] of Object.entries(files)) otisci[p] = createHash('sha256').update(b).digest('base64url').slice(0, 16);
fs.writeFileSync(out, '// Generirano, ne uređivati.\nexport default ' + JSON.stringify(files) + ';\nexport const OTISCI = ' + JSON.stringify(otisci) + ';\n');
console.log(`Ugrađeno ${Object.keys(files).length} datoteka u ${path.relative(process.cwd(), out)}`);
