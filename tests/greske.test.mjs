// Zapis grešaka: čišćenje, prepoznavanje iste greške, tekst za GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import { naslovGreske, opisGreske, potpis, procitajGresku } from '../cloudflare/src/greske.js';
import { ocekivana, ocistiPoruku, ocistiStog, sum } from '../public/js/greske.js';

const isto = (s, n) => String(s ?? '').trim().slice(0, n);

test('poruka: mail, telefon, adrese i upiti se skrivaju', () => {
  assert.equal(ocistiPoruku('Pao ana@primjer.hr 091 234 5678'), 'Pao [mail skriven] [broj skriven]');
  assert.equal(ocistiPoruku('puklo https://x.hr/js/game.js:12'), 'puklo game.js:12');
  assert.equal(ocistiPoruku('GET https://x.hr/api/soba?kod=TAJNO pao'), 'GET https://x.hr/api/soba pao');
});

test('stog nema poruku ni adrese', () => {
  const s = ocistiStog({ stack: 'TypeError: tajna\n    at f (https://x.hr/js/game.js:1:2)\n    at g (https://x.hr/js/ui.js:3:4)' });
  assert.equal(s, 'at f (game.js:1:2)\nat g (ui.js:3:4)');
});

test('šum preglednika i uredni odgovori servera nisu greške', () => {
  assert.ok(sum('ResizeObserver loop completed with undelivered notifications.'));
  assert.ok(sum('x is undefined', 'chrome-extension://abc/a.js'));
  assert.ok(!sum('Ne mogu otvoriti fotografiju.'));
  assert.ok(ocekivana({ status: 401 }));
  assert.ok(!ocekivana({ status: 500 }));
  assert.ok(!ocekivana(new Error('mreža')));
});

test('ista greška s drugim brojevima ima isti potpis', () => {
  const g = (poruka, mjesto = '') => potpis(procitajGresku({ poruka, mjesto }, isto));
  assert.equal(g('puklo @game.js:120'), g('Puklo @game.js:4431'));
  assert.notEqual(g('puklo', 'Moj pas'), g('puklo', 'Račun'));
});

test('neispravan i zlonamjeran zapis', () => {
  assert.equal(procitajGresku(null, isto), null);
  assert.equal(procitajGresku({ poruka: '' }, isto), null);
  const g = procitajGresku({ vrsta: 'server', poruka: '<img> ``` kraj', n: 1e9, stog: '```\nx' }, isto);
  assert.equal(g.vrsta, 'js');
  assert.equal(g.n, 1000);
  assert.ok(!/[`<>]/.test(g.poruka + g.stog));
});

test('naslov i opis za GitHub', () => {
  const g = procitajGresku({ vrsta: 'poruka', mjesto: 'Moj pas', poruka: 'Ne mogu otvoriti fotografiju.', detalji: 'image/heic, 3400 kB, .heic' }, isto);
  assert.equal(naslovGreske(g), 'Greška (Moj pas): Ne mogu otvoriti fotografiju.');
  assert.match(opisGreske(g, 'Slikao sam psa'), /^Slikao sam psa\n\n\*\*Greška:\*\*[\s\S]*image\/heic/);
  assert.ok(naslovGreske({ ...g, poruka: 'x'.repeat(300) }).length <= 90);
});
