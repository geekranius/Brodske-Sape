// Buggy reli po dinama: letovi, pijesak, nitro, doskok i utrka na jedan ili dva kruga.
import test from 'node:test';
import assert from 'node:assert/strict';
import { staza, nadjiNaStazi, tockaStaze } from '../public/js/utrke-staze.js';
import { DIONICE } from '../public/js/utrke-dine.js';
import { Utrka, novoVozilo, korakVozila, ulazBota, brojke } from '../public/js/utrke-pravila.js';
import { sportStatsi, rng } from '../public/js/sport-logika.js';

const S = staza('buggy');
const PAS = sportStatsi();
const DT = 1 / 60;
const RAVNO = { volan: 0, koci: 0, skok: false, stisak: false, nagni: 0 };
/** Vozilo na mjestu s, u, okrenuto niz stazu. */
function na(s, u, vozilo = '', v = 15) {
  const b = novoVozilo('buggy', S, 0, vozilo);
  const t = tockaStaze(S, s, u, {});
  return Object.assign(b, { x: t.x, z: t.z, y: S.tlo(t.x, t.z), h: t.h, smjer: t.h, s, u, v, put: s });
}
/** Jedan vozač odveze krug: vrijeme i popis letova dužih od pola sekunde. */
function krug(vozilo, skok = true) {
  const b = novoVozilo('buggy', S, 0, vozilo);
  const um = { r: rng(4), linija: 0, vjestina: 0.7 };
  const letovi = [];
  let t = 0;
  for (; t < 260 && b.put < S.L; t += DT) {
    const zrak = b.zrakS;
    const bio = b.zrak;
    const ulaz = ulazBota(b, um, S, [], [], DT);
    korakVozila(b, skok ? ulaz : { ...ulaz, skok: false }, DT, S, PAS);
    if (bio && !b.zrak && zrak > 0.5) letovi.push(zrak);
    assert.ok(Number.isFinite(b.x + b.y + b.z + b.v), 'vozilo je nestalo');
    assert.ok(b.y > S.tlo(b.x, b.z) - 0.01, 'vozilo je propalo kroz pijesak');
  }
  return { t, letovi };
}

test('staza je velika, a dionice idu redom', () => {
  assert.ok(S.L > 2500, `${S.L} m`);
  for (let i = 1; i < DIONICE.length; i++) assert.ok(DIONICE[i][0] > DIONICE[i - 1][0]);
  assert.ok(DIONICE.at(-1)[0] < S.L);
});

test('buggy na krugu stvarno leti s dina, a nitro ga ubrza', () => {
  const a = krug('');
  assert.ok(a.letovi.length >= 6, `samo ${a.letovi.length} letova`);
  assert.ok(Math.max(...a.letovi) > 1, 'ni jedan let nije dulji od sekunde');
  assert.ok(krug('', false).t > a.t + 2, 'nitro ne ubrzava');
  const skakac = krug('skakac');
  assert.ok(Math.max(...skakac.letovi) > Math.max(...a.letovi) * 0.98);
});

test('mekani pijesak koči, a Deva u njemu ide brže od Pustinjske lisice', () => {
  const vozi = (u, vozilo = '') => {
    const b = na(2250, u, vozilo);
    for (let n = 0; n < 50; n++) korakVozila(b, RAVNO, DT, S, PAS);
    return b.v;
  };
  const rub = S.w / 2 + 6;
  assert.ok(vozi(rub) < vozi(0) * 0.85);
  assert.ok(vozi(rub, 'deva') > vozi(rub, 'lisica') * 1.15);
});

test('doskok: poravnat puni nitro, a na nos uspori', () => {
  const pad = (kut) => {
    const b = na(2250, 0);
    Object.assign(b, { y: b.y + 4, vy: 0, zrak: true, zrakS: 0.3, nitro: 0.2 });
    const ev = [];
    for (let n = 0; n < 120 && b.zrak; n++) {
      if (kut) b.nagib = kut;
      ev.push(...korakVozila(b, RAVNO, DT, S, PAS));
    }
    return { ev, b };
  };
  const krivo = pad(-1.1);
  assert.ok(krivo.ev.includes('tezak'), krivo.ev.join());
  const b = na(2250, 0);
  const t = pad(0.001);
  assert.ok(t.ev.includes('doskok') || t.ev.includes('tlo'), t.ev.join());
  assert.ok(t.b.nitro > krivo.b.nitro - 0.01 && t.b.v > krivo.b.v, 'loš doskok mora biti skuplji');
  assert.ok(brojke(b).ovjes < brojke(na(0, 0, 'skakac')).ovjes);
});

test('tko izleti iz polja dina, ostane na njegovu rubu', () => {
  for (const kut of [1.4, -1.4]) {
    const b = na(2250, 0);
    b.h = b.smjer += kut;
    for (let n = 0; n < 60 * 6; n++) korakVozila(b, RAVNO, DT, S, PAS);
    const q = nadjiNaStazi(S, b.x, b.z, b.s, {});
    assert.ok(Math.abs(q.u) <= S.w / 2 + tockaStaze(S, q.s, 0, {}).rame + 0.5, `u = ${q.u}`);
  }
});

test('dva kruga: utrka traje dvostruko, a zajednička staza ostaje na jednom', () => {
  const u = new Utrka('buggy', [{ id: 'a', bot: true, moj: true, s: PAS }], { seme: 2, tezina: 2, krugova: 2 });
  assert.equal(u.S.krugova, 2);
  assert.equal(staza('buggy').krugova, 1);
  assert.ok(Math.abs(u.duljina - 2 * S.L) < 1);
  for (let n = 0; n < 60 * 400 && !u.vozaci[0].cilj; n++) u.korak(DT, new Map());
  assert.ok(u.vozaci[0].cilj > 200);
});
