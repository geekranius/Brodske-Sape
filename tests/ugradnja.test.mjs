// Ugrađena objava: iz jednog paketa Worker mora izrezati točno one datoteke koje su u public/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as nodeModule from 'node:module';

const put = (p) => fileURLToPath(new URL('../' + p, import.meta.url));

test('ugrađena objava: datoteke, paket i popis se slažu', { skip: !nodeModule.registerHooks && 'treba noviji Node 22' }, async () => {
  execFileSync(process.execPath, [put('cloudflare/scripts/ugradi-datoteke.mjs')]);
  nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : n(s, c)) });
  const worker = (await import('../cloudflare/src/worker-ugradeno.js')).default;
  const uzmi = (p) => worker.fetch(new Request('https://igra.test' + p), {}, {});
  const popis = await (await uzmi('/popis.json')).json();
  for (const p of Object.keys(popis)) {
    const r = await uzmi(p);
    assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('x-otisak'), popis[p], p);
    const izvor = put('public' + p);
    // skriptama i stilovima objava makne razmake ako ima esbuild; ostalo mora biti isto
    if (/\.(js|css)$/.test(p)) assert.ok((await r.text()).length > 20, p);
    else if (p.startsWith('/en/')) continue;
    else if (p !== '/index.html' && existsSync(izvor)) assert.ok(Buffer.from(await r.arrayBuffer()).equals(readFileSync(izvor)), p);
  }
  // kako paket čita service worker
  const t = await (await uzmi('/paket.txt')).text();
  let od = t.indexOf('\n') + 1;
  for (const [p, duljina, otisak] of JSON.parse(t.slice(0, od))) {
    assert.equal(otisak, popis[p], p);
    assert.equal(t.slice(od, od + duljina), await (await uzmi(p)).text(), p);
    od += duljina;
  }
  assert.equal(od, t.length);
  // engleska igra: izmjene su zapisane za svaku datoteku, a sve ostalo je isto kao u korijenu
  const iz = await (await uzmi('/en/izmjene.txt')).text();
  const red = JSON.parse(iz.slice(0, iz.indexOf('\n')));
  assert.ok(red.length > 100);
  for (const [p, , otisak, osnova] of red) {
    assert.equal(osnova, popis[p], p);
    assert.equal(otisak, createHash('sha256').update(await (await uzmi('/en' + p)).text()).digest('base64url').slice(0, 16), p);
  }
  assert.match(await (await uzmi('/en/')).text(), /<html[^>]* lang="en"/);
  assert.equal((await uzmi('/en/css/sve.css')).headers.get('x-otisak'), popis['/css/sve.css']);
  assert.equal((await uzmi('/en/privatnost')).status, 200);
  assert.equal((await uzmi('/en?soba=ABC')).headers.get('location'), '/en/?soba=ABC');
  const html = await (await uzmi('/')).text();
  assert.match(html, /css\/sve\.css/);
  assert.ok(!html.includes('href="css/style.css"') && html.includes("j.src='js/main.js'"));
  // bez service workera (igra otvorena unutar Facebooka na iPhoneu) sve skripte stignu jednim zahtjevom
  assert.ok(html.includes("j.src='js/sve.js'") && !popis['/js/sve.js']);
  if (!existsSync(put('cloudflare/node_modules/esbuild'))) return; // spaja ih esbuild iz wranglera
  for (const [p, tekst] of [['/js/sve.js', 'Prijavi se ili napravi račun'], ['/en/js/sve.js', 'Log in or create an account']]) {
    const r = await uzmi(p);
    const t = await r.text();
    assert.equal(r.status, 200);
    assert.ok(t.includes(tekst), p);
    assert.doesNotMatch(t, /(from|import)\s*["']\.{0,2}\//, p);
  }
});
