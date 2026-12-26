// Doček svima počinje u istom trenutku, i kad sat na uređaju ne valja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uskladi, tocnoSada, pomakSata, osvjeziSat } from '../public/js/tocan-sat.js';
import { stanjePosluzitelja } from '../public/js/posluzitelj.js';

const blizu = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} ≠ ${b}`);

test('uređaj čiji sat kasni dobije točno vrijeme iz prvog odgovora poslužitelja', async () => {
  await stanjePosluzitelja({ spremnik: null, dohvati: async () => ({ ok: true, json: async () => ({ mode: 'cloud', sada: Date.now() + 90000 }) }) });
  blizu(tocnoSada() - Date.now(), 90000, 60);
});

test('spor ili pokvaren odgovor ne kvari sat, a mrežni šum ga ne trza', () => {
  uskladi(5000, 1000, 1000);
  assert.equal(pomakSata(), 4000);
  assert.equal(uskladi(99999, 0, 9000), false);
  assert.equal(uskladi(undefined, 0, 10), false);
  uskladi(1000 + 4000 + 100, 1000, 1000);
  assert.equal(pomakSata(), 4000);
  uskladi(1000, 1000, 1000);
  assert.equal(pomakSata(), 0);
});

test('provjera se ne ponavlja prečesto, a bez poslužitelja igra ide dalje', async () => {
  let n = 0;
  await osvjeziSat(async () => { n++; throw new Error('nema mreže'); });
  await osvjeziSat(async () => { n++; throw new Error('nema mreže'); });
  assert.equal(n, 1);
  assert.equal(pomakSata(), 0);
});

test('oba poslužitelja javljaju vrijeme', () => {
  for (const f of ['../cloudflare/src/worker.js', '../server.mjs']) assert.match(readFileSync(new URL(f, import.meta.url), 'utf8'), /sada: Date\.now\(\)/, f);
});
