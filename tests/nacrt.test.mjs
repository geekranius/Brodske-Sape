// Nedovršena prijava buga ostaje sačuvana dok je igrač ne pošalje (public/js/nacrt.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { imaTeksta, naGresku, naObicnu, prazanNacrt, spremiNacrt, ucitajNacrt } from '../public/js/nacrt.js';

const spremnik = () => {
  const m = new Map();
  return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
};

test('nacrt preživi ponovno učitavanje, a prazan se ne pamti', () => {
  const s = spremnik();
  const n = { ...prazanNacrt(), kind: 'ideja', naslov: 'Veslanje', opis: 'Zapeo sam', bezPodataka: true, ctx: { kraj: 'Divljina' } };
  spremiNacrt(n, s);
  assert.deepEqual(ucitajNacrt(s), n);
  spremiNacrt(prazanNacrt(), s);
  assert.equal(s.m.size, 0);
});

test('pokvaren zapis ili zabranjen spremnik daje prazan nacrt', () => {
  for (const v of ['{', '5', 'null', '{"naslov":7,"greska":{},"ctx":"x"}']) assert.deepEqual(ucitajNacrt({ getItem: () => v }), prazanNacrt());
  const zabranjen = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  assert.deepEqual(ucitajNacrt(zabranjen), prazanNacrt());
  spremiNacrt({ ...prazanNacrt(), opis: 'a' }, zabranjen);
});

test('prelazak na prijavu poznate greške i natrag ne gubi tekst', () => {
  const n = { ...prazanNacrt(), naslov: 'Veslanje', opis: 'Zapeo sam' };
  naGresku(n, { poruka: 'puklo' });
  assert.equal(n.radio, 'Veslanje\nZapeo sam');
  naObicnu(n);
  assert.equal(n.opis, 'Veslanje\nZapeo sam');
  assert.equal(n.greska, null);
  assert.ok(imaTeksta(n));
});
