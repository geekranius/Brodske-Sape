// Ugradi ../public u sam Worker (src/datoteke.gen.js), za objavu bez Workers Static Assets.
// Koristi se samo s wrangler.ugradeno.jsonc (npm run deploy:ugradeno). Obični "npm run deploy" ovo ne treba.
import fs from 'node:fs';
import path from 'node:path';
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
fs.writeFileSync(out, '// Generirano, ne uređivati.\nexport default ' + JSON.stringify(files) + ';\n');
console.log(`Ugrađeno ${Object.keys(files).length} datoteka u ${path.relative(process.cwd(), out)}`);
