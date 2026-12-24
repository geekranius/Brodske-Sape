// Utrke: staze, vožnja, botovi, utjecaj statsa i zapisi sportova.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STAZA_IDS, STAZE, staza, tockaStaze, nadjiNaStazi, visinaStaze, nasipU, mostU, TRKALISTE } from '../public/js/utrke-staze.js';
import { Utrka, STVARI, PR, izKutije, zavrti } from '../public/js/utrke-pravila.js';
import { PROSTOR } from '../public/js/divljina-krajevi.js';
import { visinaTla } from '../public/js/divljina-teren.js';
import { UTRKE } from '../public/js/sport-utrke-pravila.js';
import { statsiBota, rng, ocjenaPsa } from '../public/js/sport-logika.js';

const VRSTA = { auti: 'auto', motori: 'motor', bicikli: 'bicikl', buggy: 'buggy' };
const def = (vrsta) => UTRKE.find((d) => VRSTA[d.id] === vrsta);

const S_dine = (id) => !!STAZE[id].prostor;

/** Osam botova odveze utrku do kraja. */
function utrka(vrsta, tezina, seme, statsi = null, prosjek = 0.35) {
  const r = rng(seme);
  const U = new Utrka(vrsta, Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, bot: true, moj: true, s: statsi?.(i) || statsiBota(tezina, r, prosjek) })), { seme, tezina });
  for (let n = 0; n < 60 * 300 && !U.vozaci.every((v) => v.cilj); n++) U.korak(1 / 60, new Map());
  return U;
}
const sredina = (U) => U.vozaci.reduce((n, v) => n + (v.cilj || 999), 0) / U.vozaci.length;

test('staze stanu u svoj prostor i ne dodiruju se', () => {
  const sve = STAZA_IDS.map(staza);
  for (const S of sve) {
    const P = PROSTOR[S.prostor || 'utrke'];
    for (const p of S.pts) {
      const r = S.w / 2 + (S.prostor ? p.rame + 3 : 5.5); // cesta, trava ili pijesak, ograda i nasip
      assert.ok(Math.abs(p.x + TRKALISTE.x - P.x) + r <= P.w / 2 && Math.abs(p.z + TRKALISTE.z - P.z) + r <= P.d / 2, `${S.id} izlazi iz prostora na ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
    }
    for (const D of sve) {
      if (D === S) continue;
      for (const p of S.pts) for (const q of D.pts) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) > (S.w + D.w) / 2 + 6, `${S.id} i ${D.id} preblizu`);
    }
  }
});

test('mjesto na stazi: tamo i natrag, i na mostu iznad donje ceste', () => {
  for (const id of STAZA_IDS) {
    const S = staza(id);
    for (let s = 0; s < S.L; s += 7) for (const u of [-2, 0, 2]) {
      const t = { ...tockaStaze(S, s, u, {}) };
      const q = nadjiNaStazi(S, t.x, t.z, s, {});
      assert.ok(Math.abs(q.u - u) < 0.25, `${id} s=${s} u=${u} → ${q.u}`);
    }
  }
});

test('pas može hodati po stazi: tlo i most imaju visinu ceste', () => {
  for (const id of STAZA_IDS) {
    for (const p of staza(id).pts) {
      const [X, Z] = [p.x + TRKALISTE.x, p.z + TRKALISTE.z];
      const tlo = S_dine(id) ? visinaTla(X, Z) : p.most ? mostU(X, Z, TRKALISTE.y + p.y) : TRKALISTE.y + nasipU(X, Z);
      assert.ok(Math.abs(tlo - TRKALISTE.y - p.y) < 0.35, `${id} s=${p.s.toFixed(0)}: ${tlo - TRKALISTE.y} ≠ ${p.y}`);
    }
  }
  assert.equal(visinaStaze(0, 129), 0);
  assert.equal(nasipU(0, 0), 0, 'izvan trkališta nema nasipa');
});

test('svi botovi stignu na cilj, a teži su brži', () => {
  for (const vrsta of STAZA_IDS) {
    const t = [0, 1, 2].map((tezina) => {
      const U = utrka(vrsta, tezina, 3);
      assert.ok(U.vozaci.every((v) => v.cilj), `${vrsta} ${tezina}: netko nije stigao`);
      return sredina(U);
    });
    assert.ok(t[0] > t[1] * 1.03 && t[1] > t[2] * 1.02, `${vrsta}: ${t.map((x) => x.toFixed(1))}`);
    assert.ok(t[1] > 70 && t[1] < (S_dine(vrsta) ? 170 : 150), `${vrsta}: utrka traje ${t[1].toFixed(0)} s`);
  }
});

test('statsi psa utječu na utrku, ali ne odlučuju sami', () => {
  const svi = (x) => () => ({ brzina: x, ubrzanje: x, okretnost: x, izdrzljivost: x });
  for (const vrsta of STAZA_IDS) {
    const slab = sredina(utrka(vrsta, 1, 5, svi(0.25)));
    const jak = sredina(utrka(vrsta, 1, 5, svi(0.85)));
    assert.ok(jak < slab * 0.97, `${vrsta}: jak pas ${jak.toFixed(1)} s, slab ${slab.toFixed(1)} s`);
    assert.ok(jak > slab * 0.8, `${vrsta}: razlika je prevelika`);
    assert.ok(ocjenaPsa(def(vrsta), svi(0.85)()) > 0.8);
  }
});

test('isto sjeme daje istu utrku', () => {
  const a = utrka('auto', 1, 9);
  const b = utrka('auto', 1, 9);
  assert.deepEqual(a.vozaci.map((v) => v.cilj), b.vozaci.map((v) => v.cilj));
});

test('kutije: prvi dobiva obranu, zadnji brzinu, mjehurić čuva jednom', () => {
  const broji = (m) => {
    const r = rng(4);
    const n = Object.fromEntries(Object.keys(STVARI).map((k) => [k, 0]));
    for (let i = 0; i < 2000; i++) n[izKutije(m, r())]++;
    return n;
  };
  const prvi = broji(0);
  const zadnji = broji(1);
  assert.equal(prvi.trokost + prvi.lavez, 0);
  assert.ok(zadnji.trokost > 400 && prvi.stit > zadnji.stit);
  const b = utrka('auto', 0, 2).vozaci[0].b;
  Object.assign(b, { stit: 5, imun: 0, vrti: 0 });
  assert.equal(zavrti(b), 'stit');
  assert.equal(zavrti(b), '', 'odmah poslije je siguran');
  b.imun = 0;
  assert.equal(zavrti(b), 'vrti');
});

test('utrka čeka ljude, ali ne zauvijek', () => {
  const U = new Utrka('auto', [{ id: 'a' }, { id: 'b' }, { id: 'x', bot: true }], { t: 0 });
  assert.equal(U.gotova, false);
  U.vozac('a').cilj = 100;
  U.t = 110;
  assert.equal(U.gotova, false);
  U.t = 101 + PR.poslijeCilja;
  assert.equal(U.gotova, true);
  U.t = 110;
  U.vozac('b').otisao = true;
  assert.equal(U.gotova, true);
});

test('prijava je uz start svoje staze i izvan svake ceste', () => {
  assert.equal(UTRKE.length, 4);
  for (const d of UTRKE) {
    const [x, z] = [d.prijava.x - TRKALISTE.x, d.prijava.z - TRKALISTE.z];
    const S = staza(VRSTA[d.id]);
    const p = tockaStaze(S, 0, 0, {});
    assert.ok(Math.hypot(p.x - x, p.z - z) < 34, `${d.id}: predaleko od starta`);
    for (const id of STAZA_IDS) for (const q of staza(id).pts) assert.ok(Math.hypot(q.x - x, q.z - z) > staza(id).w / 2 + 6.5, `${d.id}: na cesti`);
    assert.ok(S.L * S.krugova > 1300, `${d.id}: prekratka utrka`);
  }
});

test('utrka protiv botova završi i kad igrač ne stigne do cilja, a sporom ostane dovoljno vremena', () => {
  const U = new Utrka('motor', [{ id: 'a' }, { id: 'x', bot: true }, { id: 'y', bot: true }], { t: 0 });
  U.vozac('x').cilj = 100;
  U.t = 5000;
  assert.equal(U.gotova, false, 'još vozi bot');
  U.vozac('y').cilj = 110;
  U.t = 250;
  assert.equal(U.gotova, false);
  U.t = 310;
  assert.equal(U.gotova, true);
});
