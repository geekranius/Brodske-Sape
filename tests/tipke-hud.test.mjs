// Tipke i izbornici na zaslonu računala: stanu na svaki zaslon i pokazuju igračeve tipke.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rasporediHud, natpisTipke, TIPKE_SIRINA, TRAKA_DIVLJINA } from '../public/js/tipke-hud.js';

const ZASLONI = [[1024, 768], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440]];

test('pločice, donja traka i minimapa ne preklapaju se ni na jednom zaslonu', () => {
  for (const [W, H] of ZASLONI) for (const s of [0.8, 1]) for (const mm of [0, 150, 220]) for (const n of [9, 12]) {
    const ime = `${W}x${H} s=${s} mm=${mm} n=${n}`;
    const r = rasporediHud({ W, H, s, mm, n });
    const trakaDesno = W / 2 + ((r.stupaca * r.gumb + 8) / 2) * s;
    const mapaLijevo = mm ? W - 16 - mm : W;
    assert.ok(trakaDesno <= mapaLijevo, `traka i minimapa ${ime}`);
    assert.notEqual(r.tipke, 'nema', ime);
    if (r.tipke === 'uz') assert.ok(trakaDesno <= mapaLijevo - TIPKE_SIRINA * s, `traka i pločice ${ime}`);
    const d = rasporediHud({ W, H, s, mm, n, divljina: true });
    assert.ok(d.stupaca * d.redova >= n, ime);
    assert.ok(16 + (d.stupaca * d.gumb + 8) * s <= W / 2 - TRAKA_DIVLJINA + 1, `izbornici i traka u Divljini ${ime}`);
    if (d.tipke === 'uz') assert.ok(W / 2 + TRAKA_DIVLJINA <= mapaLijevo - TIPKE_SIRINA * s, `Divljina ${ime}`);
  }
});

test('chat se podigne kad bi ga donja traka dirala', () => {
  assert.ok(rasporediHud({ W: 1366, H: 768, n: 12 }).chat > 60);
  assert.equal(rasporediHud({ W: 2560, H: 1440, n: 9 }).chat, 16);
});

test('pločica pokazuje igračevu tipku, a uz kontroler njegov gumb', () => {
  const naziv = (k) => ({ KeyE: 'U', KeyB: 'Č', KeyW: '↑', KeyA: '←', KeyS: '↓', KeyD: '→' })[k] || k;
  assert.equal(natpisTipke({ id: 'akcija', kod: 'KeyE', pad: 'X' }, { naziv }), 'U');
  assert.equal(natpisTipke({ id: 'akcija', kod: 'KeyE', pad: 'X' }, { naziv, pad: true }), 'X');
  assert.equal(natpisTipke({ id: 'hod' }, { naziv }), '↑←↓→');
  assert.equal(natpisTipke({ id: 'ples' }, { naziv }), 'drži Č');
});

test('česti prozori su u donjoj traci, a traka se vidi i u Divljini', () => {
  const redci = readFileSync(new URL('../public/js/izbornik.js', import.meta.url), 'utf8').match(/^ {2}\{ kod: .*$/gm);
  for (const ime of ['Torba', 'Questovi', 'Karta', 'Igrači', 'Chat', 'Pomoć i tipke']) assert.ok(redci.find((r) => r.includes(`'${ime}'`)).includes('dok: true'), ime);
  assert.doesNotMatch(readFileSync(new URL('../public/css/gradnja.css', import.meta.url), 'utf8'), /uDivljini #helpHint\{display:none/);
});
