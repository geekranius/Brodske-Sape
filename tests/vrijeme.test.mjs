// Brojač vremena igranja: mirovanje, skriveni ekran, spremanje i zbroj računa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BrojacVremena, PAUZA_MS, trajanjeTekst, vrijemeRacuna } from '../public/js/vrijeme.js';

function novi(stats = {}) {
  const s = { t: 0, spremljeno: 0, stats };
  s.b = new BrojacVremena({ stats: () => s.stats, spremi: () => s.spremljeno++, izvor: new EventTarget(), sada: () => s.t });
  s.vozi = (sec, kretanje) => {
    for (let i = 0; i < sec; i++) {
      s.t += 1000;
      s.b.update(kretanje);
    }
  };
  return s;
}

test('broji aktivno igranje, nastavlja stari zbroj i sprema svake minute', () => {
  const s = novi({ igraSec: 100 });
  s.vozi(150, true);
  assert.equal(s.stats.igraSec, 250);
  assert.ok(s.stats.igraOd > 0);
  assert.equal(s.spremljeno, 2);
});

test('nakon tri minute mirovanja stane, a tipka ga ponovno pokrene', () => {
  const s = novi();
  s.vozi(600);
  assert.equal(s.stats.igraSec, PAUZA_MS / 1000);
  s.b.izvor.dispatchEvent(new Event('keydown'));
  s.vozi(10);
  assert.equal(s.stats.igraSec, PAUZA_MS / 1000 + 10);
  s.b.dispose();
  s.vozi(600);
  const prije = s.stats.igraSec;
  s.b.izvor.dispatchEvent(new Event('keydown'));
  s.vozi(5);
  assert.equal(s.stats.igraSec, prije);
});

test('skriveni ekran (rupa između kadrova) ne dodaje vrijeme', () => {
  const s = novi();
  s.t += 60_000;
  s.b.update(true);
  assert.ok(s.stats.igraSec <= 2);
});

test('zbroj svih pasa i tekst trajanja', () => {
  assert.deepEqual(vrijemeRacuna({ a: { stats: { igraSec: 60, igraOd: 9 } }, b: { stats: { igraSec: 3600, igraOd: 5 } }, c: {} }), { sec: 3660, od: 5 });
  assert.deepEqual(vrijemeRacuna(null), { sec: 0, od: 0 });
  assert.equal(trajanjeTekst(3660), '1 h 1 min');
  assert.equal(trajanjeTekst(150), '2 min');
  assert.equal(trajanjeTekst(20), 'manje od minute');
});
