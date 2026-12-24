import test from 'node:test';
import assert from 'node:assert/strict';
import { Cuvar } from '../public/js/sigurno.js';
import { fizickaTipka, novaVeza, prevedi, ocistiVeze, RADNJE } from '../public/js/tipke.js';
import { hodPoPalici, pratiKamera, krivulja } from '../public/js/kretanje.js';
import { sljedeci } from '../public/js/padprozor.js';
import { GameHost } from '../public/js/hostcore.js';

test('čuvar: greška u jednom dijelu ne ide dalje, javi se jednom i dio se odmori', () => {
  let sad = 0;
  let zvano = 0;
  const javljeno = [];
  const c = new Cuvar({ javi: (ime) => javljeno.push(ime), sat: () => sad });
  const puca = () => { zvano++; throw new Error('x'); };
  for (let i = 0; i < 100; i++) assert.equal(c.korak('a', puca, 7), 7);
  assert.deepEqual(javljeno, ['a']);
  assert.equal(zvano, 30, 'nakon 30 grešaka zaredom dio se odmara');
  assert.equal(c.korak('b', () => 5), 5, 'ostali dijelovi rade');
  sad = 3001;
  assert.equal(c.korak('a', () => 9), 9, 'nakon odmora opet radi');
});

test('tipke: zamjena, prijevod i pokvaren zapis', () => {
  let v = novaVeza({}, 'KeyE', 'KeyG');
  assert.equal(prevedi(v, 'KeyG'), 'KeyE');
  assert.equal(prevedi(v, 'KeyE'), 'KeyG', 'dvije radnje se zamijene');
  v = novaVeza({}, 'KeyE', 'Semicolon');
  assert.equal(prevedi(v, 'Semicolon'), 'KeyE');
  assert.equal(prevedi(v, 'KeyE'), null, 'stara tipka više ne radi ništa');
  assert.deepEqual(novaVeza(v, 'KeyE', 'KeyE'), {});
  // nakon bilo kojih promjena svaka radnja ima točno jednu svoju tipku
  const sve = ['Semicolon', 'Quote', ...RADNJE.map(([k]) => k)];
  let w = {};
  for (let i = 0; i < 300; i++) {
    w = novaVeza(w, RADNJE[(i * 7) % RADNJE.length][0], sve[(i * 11) % sve.length]);
    assert.equal(new Set(RADNJE.map(([k]) => w[k] || k)).size, RADNJE.length);
    assert.deepEqual(ocistiVeze(w), w);
  }
  assert.deepEqual(ocistiVeze({ KeyE: 'Escape', nema: 'KeyP' }), {});
  assert.deepEqual(ocistiVeze({ KeyE: 'KeyG' }), {}, 'G bi radio dvije stvari');
  assert.equal(fizickaTipka({ code: 'KeyZ', key: 'y' }), 'KeyY', 'hrvatska tipkovnica');
});

test('palica: do ruba puni hod, malo nagnuta polako', () => {
  assert.equal(hodPoPalici(1, 0), 1);
  assert.equal(hodPoPalici(0.6, 0.6), 1);
  assert.ok(hodPoPalici(0.3, 0) < 0.5);
  assert.ok(krivulja(0.3) < 0.3 && krivulja(1) === 1 && krivulja(-1) === -1);
});

test('kamera dođe iza psa, a ne vrti se kad pas ide prema njoj', () => {
  let yaw = 0;
  const ry = Math.PI + 1.2; // iza psa je yaw = 1.2 (mod 2π)
  for (let i = 0; i < 300; i++) yaw += pratiKamera(yaw, ry, 1 / 30);
  assert.ok(Math.abs(Math.sin((yaw - 1.2) / 2)) < 0.02, `yaw ${yaw}`);
  assert.equal(pratiKamera(0, 0, 1 / 30), 0);
});

test('kontroler u prozoru: bira gumb u smjeru', () => {
  const p = [{ x: 100, y: 0 }, { x: 0, y: 50 }, { x: 60, y: 50 }];
  assert.equal(sljedeci(p, { x: 0, y: 0 }, 0, 1), p[1]);
  assert.equal(sljedeci(p, { x: 0, y: 0 }, 1, 0), p[0]);
  assert.equal(sljedeci(p, { x: 0, y: 0 }, -1, 0), null);
  // desno ostaje u istom redu i kad je gumb red iznad bliži
  const iznad = { x: 15, y: -33 };
  const uRedu = { x: 125, y: 0 };
  assert.equal(sljedeci([iznad, uRedu], { x: 0, y: 0 }, 1, 0), uRedu);
  assert.equal(sljedeci([iznad], { x: 0, y: 0 }, 1, 0), iznad);
});

test('neispravna poruka ne ruši server', () => {
  const orig = console.error;
  console.error = () => {};
  try {
    const h = { obradi() { throw new Error('x'); } };
    GameHost.prototype.receive.call(h, {}, { t: 'state' });
  } finally {
    console.error = orig;
  }
});
