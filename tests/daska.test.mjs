// Snowboard i skateboard: trikovi, fizika vožnje, Velika staza, snowpark i skate park.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Voznja } from '../public/js/daska-fizika.js';
import * as S from '../public/js/staza-daske.js';
import * as P from '../public/js/sport-skate-pravila.js';
import { Bodovi, TRIKOVI, POTEZI, BALANS, statiDaske } from '../public/js/trikovi.js';
import { SNOWPARK, PARK, papukTlo } from '../public/js/papuk-teren.js';
import { ZIMSKI_SPORTOVI, medalZaRezultat } from '../public/js/papuk-sadrzaj.js';
import { POKRET_BY_ID } from '../public/js/pokreti.js';
import { rng, statsiBota } from '../public/js/sport-logika.js';

const SMJEROVI = [[0, 0], [-1, 0], [1, 0], [0, 1], [0, -1]];
const RUBNIK = P.RUB.pod; // na vrhu rampe je još pod za stajanje
const steg = (v) => Math.max(-1, Math.min(1, v));

/** Vozi sam: rampe su mu cilj, a vjestina kaže koliko trikova zna (0 samo skače, 1 salto, 2 sve). */
function vozi(teren, rampe, cilj, vjestina, atributi) {
  const v = new Voznja(teren, { ...teren.start, atributi });
  let n = 0;
  while (v.t < 150 && v.z < cilj) {
    const r = rampe.find((q) => q.z > v.z + 2);
    let ix = 0;
    const njise = v.balans || v.sina;
    if (njise) ix = vjestina ? steg(-(njise.b + njise.w * 0.4) * 3) : 0;
    else if (v.na === 'tlo') {
      ix = steg(v.h * 1.5 - ((r ? r.x : PARK.zCilj === cilj ? PARK.x : 0) - v.x) * 0.25);
      if (vjestina >= 0 && r && r.z - v.z < v.v * 0.2 + 2) v.skoci();
    } else if (v.na === 'zrak' && v.zrakT > 0.05 && !v.trik) {
      if (vjestina === 1 && v.vy > 1 && !v.uZraku.length) v.potez(1, ...SMJEROVI[n++ % 5]);
      if (vjestina === 2 && v.vy > 2.5) v.potez(v.b.spreman ? 5 : 1, ...SMJEROVI[n++ % 5]);
      if (vjestina === 2 && v.vy < -2 && v.y - teren.visina(v.x, v.z) < 1.2) v.potez(4);
    }
    v.korak(1 / 60, { ix, iz: 0 });
    assert.ok(Number.isFinite(v.x + v.y + v.z + v.v), 'vožnja je izgubila položaj');
    v.dogadaji.length = 0;
  }
  assert.ok(v.z >= cilj, `nije stigao do cilja: ${v.z}`);
  return { t: v.t, bodovi: v.zavrsi() };
}
// -1 bez medalje, 0 bronca, 1 srebro, 2 zlato
const medalja = (id, b) => medalZaRezultat(ZIMSKI_SPORTOVI[id], b);

test('trikovi: kombinacija množi, ponavljanje vrijedi manje, a pad nosi niz', () => {
  const T = TRIKOVI.snijeg[1];
  const zbroj = (...t) => { const b = new Bodovi(); t.forEach((x) => b.dodaj(x)); b.spremi(); return b.ukupno; };
  assert.ok(zbroj(T.o, T.g) > zbroj(T.o) + zbroj(T.g));
  assert.ok(zbroj(T.o, T.o) < zbroj(T.o, T.g));
  const b = new Bodovi();
  b.dodaj(T.o);
  b.izgubi();
  b.spremi();
  assert.equal(b.ukupno, 0);
});

test('svaka tipka 1–5 ima potez, a svaki trik kretnju psa i ime', () => {
  for (const podloga of ['snijeg', 'beton']) {
    assert.deepEqual(POTEZI[podloga].map((p) => p.n), [1, 2, 3, 4, 5]);
    for (const n of [1, 2, 3, 5]) for (const t of Object.values(TRIKOVI[podloga][n])) {
      assert.ok(POKRET_BY_ID[t.poza], `${t.ime}: nema kretnje ${t.poza}`);
      assert.ok(t.ime && t.baza > 0);
    }
  }
  assert.ok(POKRET_BY_ID[BALANS.poza]);
});

test('Velika staza: duga je, a karta i staza se točno preslikavaju', () => {
  assert.ok(S.STAZA.cilj > 600);
  for (let z = 0; z < S.STAZA.duljina; z += 7) for (let x = -30; x <= 30; x += 6) {
    const w = S.uSvijet(x, z, 0);
    const q = S.uTraku(w.x, w.z);
    assert.ok(Math.hypot(q.x - x, q.z - z) < 0.05, `preslika kod ${x},${z}`);
    assert.ok(w.x > S.STAZA_GRANICE.minX && w.x < S.STAZA_GRANICE.maxX, `rub karte kod ${x},${z}`);
    assert.ok(Number.isFinite(papukTlo(w.x, w.z)));
  }
});

test('Velika staza: tko samo vozi ne dobije medalju, a više trikova nosi bolju', () => {
  const v = (n, a) => vozi(S.VELIKA_STAZA, S.RAMPE, S.STAZA.cilj, n, a);
  const [bez, skokovi, salta, sve] = [v(-1), v(0), v(1), v(2)];
  assert.ok(bez.t > 30 && bez.t < 90, `vožnja traje ${bez.t} s`);
  assert.equal(medalja('spust', bez.bodovi), -1);
  assert.ok(salta.bodovi > skokovi.bodovi && sve.bodovi > salta.bodovi);
  assert.ok(medalja('spust', salta.bodovi) >= 0);
  assert.equal(medalja('spust', sve.bodovi), 2);
});

test('snowpark: samo skokovi ne nose srebro, a sve zajedno nosi zlato', () => {
  const v = (n) => vozi(SNOWPARK, PARK.skokovi, PARK.zCilj, n).bodovi;
  assert.ok(medalja('daska', v(0)) < 1);
  assert.ok(medalja('daska', v(1)) >= 0);
  assert.equal(medalja('daska', v(2)), 2);
});

test('osobine psa mijenjaju vožnju, ali ostaju u granicama', () => {
  const slab = statiDaske({});
  const jak = statiDaske({ snaga: 40, spretnost: 40, izdrzljivost: 40, pamet: 40, sarm: 40 });
  assert.notDeepEqual(slab, jak);
  for (const k of Object.keys(slab)) assert.ok(jak[k] / slab[k] > 0.5 && jak[k] / slab[k] < 2, `${k}: ${slab[k]} → ${jak[k]}`);
});

test('skate park: slova i ograde su iznad tla, a rub zatvara park', () => {
  for (const s of P.SLOVA_PARKA) {
    const d = s.y - P.visinaParka(s.x, s.z);
    assert.ok(d > 0.5 && d < 4, `slovo na ${s.x},${s.z} je ${d.toFixed(1)} m iznad tla`);
  }
  for (const s of P.SINE) for (const k of ['a', 'b']) assert.ok(Math.abs(s[k][0]) <= P.RUB.x && Math.abs(s[k][1]) <= P.RUB.z);
  for (let i = 0; i < 8; i++) assert.ok(Math.abs(P.visinaParka(P.startNa(i, 8).x, P.startNa(i, 8).z)) < 1);
});

test('skate botovi: teži skupe više, ostaju u parku i ne zapnu', () => {
  const prosjek = [0, 1, 2].map((tezina) => {
    let zbroj = 0;
    for (let k = 0; k < 6; k++) {
      const b = new P.BotSkate({ s: statsiBota(tezina, rng(k + 5)), tezina, r: rng(100 + k), start: P.startNa(k, 6) });
      for (let i = 0; i < P.TRAJANJE * 30; i++) {
        b.korak(1 / 30);
        assert.ok(Math.abs(b.v.x) <= P.RUB.x + RUBNIK && Math.abs(b.v.z) <= P.RUB.z + RUBNIK, `bot je izašao: ${b.v.x},${b.v.z}`);
      }
      zbroj += b.v.zavrsi();
    }
    return zbroj / 6;
  });
  assert.ok(prosjek[0] > 1000 && prosjek[0] < prosjek[1] && prosjek[1] < prosjek[2], prosjek.join(' '));
});

test('gumbi za trikove vide se i dok traje sport u Sportskom svijetu', () => {
  // sport.css za vrijeme igre skriva traku moći, a na dasci su na njoj trikovi
  const css = readFileSync(new URL('../public/css/daska.css', import.meta.url), 'utf8');
  assert.match(css, /body\.sportIgra\.naDasci #mociBar\s*\{\s*display:\s*flex !important/);
});
