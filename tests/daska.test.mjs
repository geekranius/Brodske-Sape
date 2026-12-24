// Snowboard i skateboard: trikovi, fizika vožnje, Velika staza, snowpark i skate park.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Voznja } from '../public/js/daska-fizika.js';
import * as S from '../public/js/staza-daske.js';
import * as P from '../public/js/sport-skate-pravila.js';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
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

test('skate: tko preuzme vođenje, bota vozi dalje s istog mjesta', async () => {
  const { js } = await sviSvjetovi();
  const { Skate } = await js('sport-skate.js');
  const vozaci = new Map();
  const sastav = [{ id: 1, s: {} }, { id: 'b1', bot: true, s: statsiBota(1, rng(5)) }];
  const u = {
    sastav, jaId: 1, voditeljId: 2, voditelj: false, sjeme: 9, p: { tezina: 1, varijanta: '' }, faza: 'igra',
    natjecatelj: (id) => sastav.find((n) => n.id === id), bot: (id, x, z, ry, o) => vozaci.set(id, { x, z, y: o.y }),
  };
  const S = Object.assign(Object.create(Skate.prototype), { u, g: { time: 0 }, bodovi: new Map([['b1', 0]]), gotovi: new Set(), botovi: new Map(), zadnje: new Map(), start: (i) => P.startNa(i, 2) });
  const pravi = new P.BotSkate({ s: sastav[1].s, tezina: 1, r: rng(3), start: P.startNa(1, 2) });
  let uZraku = 0;
  for (let i = 0; i < 40 * 30; i++) {
    pravi.korak(1 / 30);
    S.g.time += 1 / 30;
    const q = pravi.v;
    if (i % 4 === 0) S.primi(2, { v: [['b1', q.x, q.z, q.y, q.ry, 0, 1234]] });
    if (i % 97 || i < 97) continue;
    Object.assign(u, { voditeljId: 1, voditelj: true });
    S.dodajBotove();
    const b = S.botovi.get('b1');
    assert.ok(Math.hypot(b.v.x - q.x, b.v.z - q.z) < 1.5, `skok s ${q.x},${q.z} na ${b.v.x},${b.v.z}`);
    assert.equal(b.v.b.ukupno, 1234);
    if (b.v.na === 'zrak') uZraku++;
    for (let k = 0; k < 150; k++) b.korak(1 / 30);
    assert.ok(Math.abs(b.v.x) <= P.RUB.x + RUBNIK && Math.abs(b.v.z) <= P.RUB.z + RUBNIK && b.v.y >= P.visinaParka(b.v.x, b.v.z) - 0.05);
    Object.assign(u, { voditeljId: 2, voditelj: false });
    S.botovi.clear();
  }
  assert.ok(uZraku, 'isprobano je i usred skoka');
});

test('gumbi za trikove vide se i dok traje sport u Sportskom svijetu', () => {
  // sport.css za vrijeme igre skriva traku moći, a na dasci su na njoj trikovi
  const css = readFileSync(new URL('../public/css/daska.css', import.meta.url), 'utf8');
  assert.match(css, /body\.sportIgra\.naDasci #mociBar\s*\{\s*display:\s*flex !important/);
});

test('skate park: ono što se vidi je i ono po čemu pas vozi', async () => {
  // beton je nekoć bio nacrtan preko rampi, pa je pas izgledao kao da propada do 90 cm u njih
  const { THREE, js } = await sviSvjetovi();
  const { skateMreza } = await js('sport-skate.js');
  const m = skateMreza();
  const p = m.geometry.attributes.position;
  // za svaku točku najviši trokut iznad nje, bez ograda (tanke su i pas je na njima namjerno)
  const uzOgradu = (x, z) => P.SINE.some((s) => {
    const lx = s.b[0] - s.a[0];
    const lz = s.b[1] - s.a[1];
    const t = Math.max(0, Math.min(1, ((x - s.a[0]) * lx + (z - s.a[1]) * lz) / (lx * lx + lz * lz)));
    return Math.hypot(x - s.a[0] - lx * t, z - s.a[1] - lz * t) < 0.6;
  });
  const lose = [];
  const T = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const tocke = [];
  for (let x = -48.9; x < 49; x += 0.83) for (let z = P.PRED + 1.13; z < 39; z += 0.89) {
    const stube = x > P.BINA.x2 && x < P.BINA.x2 + P.BINA.stube && z > P.BINA.z1 && z < P.BINA.z2;
    const hrbat = Math.abs(x - P.HRBAT.x) < 0.1;
    if (!uzOgradu(x, z) && !stube && !hrbat) tocke.push({ x, z, y: -1 });
  }
  const stupac = new Map();
  for (const t of tocke) { const k = Math.floor(t.x); (stupac.get(k) || stupac.set(k, []).get(k)).push(t); }
  for (let i = 0; i < p.count; i += 3) {
    T.forEach((v, k) => v.fromBufferAttribute(p, i + k));
    const [a, b, c] = T;
    const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(det) < 1e-6) continue;
    for (let k = Math.floor(Math.min(a.x, b.x, c.x)); k <= Math.max(a.x, b.x, c.x); k++) for (const t of stupac.get(k) || []) {
      const u = ((b.z - c.z) * (t.x - c.x) + (c.x - b.x) * (t.z - c.z)) / det;
      const v = ((c.z - a.z) * (t.x - c.x) + (a.x - c.x) * (t.z - c.z)) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      t.y = Math.max(t.y, u * a.y + v * b.y + (1 - u - v) * c.y);
    }
  }
  for (const t of tocke) {
    const d = t.y - P.visinaParka(t.x, t.z);
    if (d > 0.09 || d < -0.02) lose.push(`${t.x.toFixed(1)},${t.z.toFixed(1)}: ${d.toFixed(2)}`);
  }
  assert.ok(tocke.length > 7000);
  assert.deepEqual(lose.slice(0, 12), []);
});

const cekaj = (v, s, u = {}) => {
  const van = [];
  for (let i = 0; i < s * 60; i++) {
    v.korak(1 / 60, { ix: 0, iz: 0, ...u });
    van.push(...v.dogadaji.splice(0));
  }
  return van;
};
const naRavnom = (o = {}) => {
  const v = new Voznja(P.SKATE_PARK, { x: 0, z: -34, h: 0, atributi: {}, ...o });
  v.v = 6;
  return v;
};

test('lakši trikovi: jedan pritisak na tlu je i skok i gotov trik', () => {
  for (const n of [1, 2]) {
    const v = naRavnom();
    assert.ok(v.potez(n));
    const d = cekaj(v, 1.2);
    assert.ok(d.some((e) => e.tip === 'trik' && e.tipka === n), `potez ${n}`);
    assert.ok(!d.some((e) => e.tip === 'pad'), `potez ${n} bez pada`);
  }
});

test('lakši trikovi: isti gumb bez smjera svaki put daje drugi trik', () => {
  const v = naRavnom();
  const imena = new Set();
  for (let i = 0; i < 5; i++) {
    Object.assign(v, { x: 0, z: -34, h: 0, v: 6 });
    v.potez(1);
    for (const e of cekaj(v, 1.3)) if (e.tip === 'trik') imena.add(e.ime);
  }
  assert.equal(imena.size, 5);
});

test('lakši trikovi: prenizak trik se ne počne, a pas sa zadržanim smjerom ne padne', () => {
  const v = naRavnom();
  v.skoci();
  cekaj(v, 0.05);
  while (v.na === 'zrak' && v.doTla() > 0.1) cekaj(v, 1 / 60);
  assert.equal(v.potez(1), false);
  const w = naRavnom();
  w.potez(1);
  assert.ok(!cekaj(w, 1.2, { ix: 1 }).some((e) => e.tip === 'pad'));
});

test('lakši trikovi: potez 3 na tlu skoči na ogradu ispred psa', () => {
  const s = P.SINE[0];
  const v = naRavnom({ x: s.a[0] + 0.8, z: s.a[1] - 2 });
  assert.ok(v.potez(3));
  assert.ok(cekaj(v, 1).some((e) => e.tip === 'sina'));
  assert.equal(naRavnom({ x: 0, z: -34 }).potez(3), false, 'bez ograde ne skače');
});
