// Objavljene skripte nemaju razmake, pa greška igrača pokazuje npr. „game.js:1:48213”. Ovo vrati pravi redak:
//   node scripts/gdje.mjs game.js:1:48213
// Prije toga prebaci repo na verziju iz prijave (git checkout), jer se mjesta mijenjaju sa svakom izmjenom.
import fs from 'node:fs';
import { SourceMap } from 'node:module';
import esbuild from 'esbuild';

for (const a of process.argv.slice(2)) {
  const [, ime, red, stupac] = a.match(/([\w-]+\.js):(\d+):(\d+)/) || [];
  if (!ime) throw new Error('Očekujem npr. game.js:1:48213');
  const put = [`../../public/js/${ime}`, `../../public/vendor/${ime}`].map((p) => new URL(p, import.meta.url)).find((p) => fs.existsSync(p));
  const kod = fs.readFileSync(put, 'utf8');
  const { map } = esbuild.transformSync(kod, { minifyWhitespace: true, charset: 'utf8', legalComments: 'inline', target: 'esnext', sourcemap: true, sourcefile: ime });
  const m = new SourceMap(JSON.parse(map)).findEntry(red - 1, stupac - 1);
  console.log(`${ime}:${m.originalLine + 1}:${m.originalColumn + 1}  ${kod.split('\n')[m.originalLine]?.trim()}`);
}
