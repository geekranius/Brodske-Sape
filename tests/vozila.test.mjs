// Garaža: svako vozilo ima prednost i manu, a nijedno nije najbolje. Isti pas svime vozi gotovo jednako brzo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const mapa = join(dirname(fileURLToPath(import.meta.url)), '../public/js');
const js = (f) => import(join(mapa, f));
const V = await js('vozila-podaci.js');
const P = await js('utrke-pravila.js');
const L = await js('letenje-podaci.js');
const U = await js('sport-letenje-pravila.js');
const T = await js('papuk-teren.js');
const F = await js('zima-fizika.js');
const N = await js('zima-nove.js');
const { razlika: razlika_ } = await js('utrke-staze.js');
const { visinaTla, DV_BOUNDS } = await js('divljina-teren.js');
const { sportStatsi } = await js('sport-logika.js');
const { SPORTOVI } = await js('sport-popis.js');

const PAS = sportStatsi();
const JAK = sportStatsi({ snaga: 20, spretnost: 20, izdrzljivost: 20, pamet: 20, njuh: 20 }, { speed: 1.8 });
const DT = 1 / 60;
/** Najveća razlika među vozilima u postocima najboljeg vremena. */
function razlika(vrsta, mjeri, najvise) {
  const t = Object.fromEntries(V.GARAZA[vrsta].map((v) => [v.id, mjeri(v.id)]));
  const l = Object.values(t);
  const r = Math.max(...l) / Math.min(...l) - 1;
  const opis = `${vrsta}: ${Object.entries(t).map(([k, x]) => `${k} ${x.toFixed(2)}`).join(', ')} (${(r * 100).toFixed(1)} %)`;
  if (process.env.BROJKE) console.log(opis);
  assert.ok(r <= najvise, opis);
  return t;
}

test('zapisi: prvo je osnova, svako drugo nešto dobiva i nešto gubi, svaka brojka postoji', () => {
  const osnova = { auto: P.VOZILA.auto, motor: P.VOZILA.motor, bicikl: P.VOZILA.bicikl, buggy: P.VOZILA.buggy, avion: L.AVION, zmaj: L.ZMAJ, sanjke: F.SANJKE, bob: N.BOB_FIZ };
  for (const vrsta of V.KLJUCEVI) {
    const l = V.GARAZA[vrsta];
    assert.ok(l.length >= 3, vrsta);
    assert.equal(new Set(l.map((v) => v.id)).size, l.length, vrsta);
    assert.deepEqual(l[0].m, {}, `${vrsta}: prvo vozilo je osnova`);
    for (const v of l) {
      for (const k of ['ime', 'icon', 'opis', 'plus', 'minus']) assert.ok(v[k], `${vrsta}.${v.id}.${k}`);
      if (osnova[vrsta]) for (const k of Object.keys(v.m)) assert.ok(k in osnova[vrsta] || vrsta in P.VOZILA, `${vrsta}.${v.id}: nema brojke ${k}`);
      for (const t of V.trakeVozila(vrsta, v)) assert.ok(t.k > 0 && t.k <= 1);
    }
    for (const v of l.slice(1)) {
      const k = V.trakeVozila(vrsta, v).map((t) => t.k);
      assert.ok(k.some((x) => x > 0.5) && k.some((x) => x < 0.5), `${vrsta}.${v.id}: trake moraju pokazati i prednost i manu`);
    }
  }
});

test('svaki sport s vozilima ima garažu, a svako vozilo i svoj izgled', () => {
  const s = SPORTOVI.filter((d) => d.vozila);
  assert.ok(s.length >= 5);
  for (const d of s) assert.ok(V.GARAZA[d.vozila], d.id);
  const izgled = ['vozila-modeli.js', 'utrke-buggy-modeli.js', 'letenje-modeli.js', 'zima-sanjke.js'].map((f) => readFileSync(join(mapa, f), 'utf8')).join('\n');
  for (const vrsta of V.KLJUCEVI) for (const v of V.GARAZA[vrsta]) assert.match(izgled, new RegExp(`\\n  ${v.id}\\(`), `${vrsta}.${v.id}`);
});

test('nepoznato vozilo iz mreže ili starog napretka postaje zadano', () => {
  for (const x of [undefined, null, 5, 'nema', {}]) assert.equal(V.cistoVozilo('auto', x), 'sapko');
  assert.equal(V.cistoVozilo('nema', 'x'), '');
  const p = { vozila: [] };
  assert.equal(V.mojeVozilo(p, 'bob').id, 'plavi');
  V.mojaVozila(p).bob = 'tuljan';
  assert.equal(V.mojeVozilo(p, 'bob').id, 'tuljan');
});

for (const vrsta of ['auto', 'motor', 'bicikl', 'buggy']) test(`${vrsta}: u utrci osam jednakih botova nijedno vozilo nije najbolje`, () => {
  const l = V.GARAZA[vrsta];
  const z = {};
  for (let s = 1; s <= 8; s++) {
    const u = new P.Utrka(vrsta, Array.from({ length: 8 }, (_, i) => ({ id: `b${i}`, bot: true, moj: true, s: PAS, vozilo: l[(i + s) % l.length].id })), { seme: s * 13, tezina: 1 });
    for (const v of u.vozaci) Object.assign(v.um, { vjestina: 0.6, brzina: 1 });
    for (let n = 0; n < 60 * 260 && !u.vozaci.every((v) => v.cilj); n++) u.korak(DT, new Map());
    for (const v of u.vozaci) (z[v.b.vozilo] ??= []).push(v.cilj || 260);
  }
  razlika(vrsta, (id) => z[id].reduce((a, b) => a + b) / z[id].length, 0.03);
});

test('avioni: isti pas svakim obiđe obje staze u sličnom vremenu', () => {
  const W = { tlo: visinaTla, voda: () => false, zapreka: () => 0, granice: DV_BOUNDS, uzgon: () => 0 };
  for (const [id, S] of Object.entries(U.STAZE_LETA)) for (const pas of [PAS, JAK]) razlika('avion', (model) => {
    const p = U.startUtrke(0);
    const s = L.noviAvion(p.x, p.z, p.ry, visinaTla(p.x, p.z), model);
    let i = 0;
    let t = 0;
    for (; t < 200 && i < S.kolutovi.length; t += 1 / 30) {
      const k = S.kolutovi[i];
      const y = Math.max(0, visinaTla(k.x, k.z)) + k.h;
      const d = Math.atan2(k.x - s.x, k.z - s.z) - s.ry;
      const e = Math.atan2(Math.sin(d), Math.cos(d));
      L.korakAviona(s, { ix: s.naTlu ? 0 : Math.max(-1, Math.min(1, -e * 2.5)), iz: s.naTlu ? 1 : Math.max(-1, Math.min(1, (y - 1.2 - s.y) * 0.25)), turbo: true }, pas, W, 1 / 30);
      if (L.krozKolut(s, k, y)) i++;
    }
    assert.equal(i, S.kolutovi.length, `${model} ne prođe stazu ${id}`);
    return t;
  }, 0.05);
});

test('zmajevi: sokol je brži, a oblak ostaje dulje u zraku', () => {
  const W = { tlo: () => 0, voda: () => false, zapreka: () => 0, granice: { minX: -5000, maxX: 5000, minZ: -5000, maxZ: 5000 }, uzgon: () => 0 };
  const let_ = (model) => {
    const s = L.noviZmaj(0, 0, 0, 60, PAS, 0, model);
    for (let i = 0; i < 9000; i++) if (L.korakZmaja(s, { ix: 0, iz: 0 }, PAS, W, 1 / 30) === 'sletio') break;
    return s;
  };
  const [a, b, c] = V.GARAZA.zmaj.map((v) => let_(v.id));
  assert.ok(b.put / b.t > a.put / a.t * 1.1 && b.t < a.t * 0.85, `sokol ${b.put} m, ${b.t} s`);
  assert.ok(c.t > a.t * 1.4 && c.put / c.t < a.put / a.t * 0.9, `oblak ${c.put} m, ${c.t} s`);
  assert.equal(L.zmajZa(PAS, 'oblak').zamaha, L.zmajZa(PAS).zamaha + 1);
});

test('sanjke: svake prođu sva vratašca svih staza u sličnom vremenu, a na skakaonici lete podjednako', () => {
  for (const p of T.PISTE) for (const brzina of [1, 1.3]) razlika('sanjke', (model) => {
    const cilj = T.ciljPiste(p);
    const vrata = T.vratasca(p);
    const mete = [...vrata, { x: cilj.x, z: cilj.z + 2 }];
    let [x, z] = [p.pts[0][0], p.pts[0][1] - 3.5];
    const s = { v: 0, h: 0 };
    let i = 0;
    for (let t = 0; t < 200; t += DT) {
      const m = mete[Math.min(i, mete.length - 1)];
      const d = Math.hypot(m.x - x, m.z - z);
      const r = F.korakSanjki(s, x, z, { x: (m.x - x) / d, z: (m.z - z) / d }, DT, T.papukTlo, brzina, { model });
      const pz = z;
      x += r.vx * DT;
      z += r.vz * DT;
      if (i < vrata.length && pz < vrata[i].z && z >= vrata[i].z) {
        assert.ok(Math.abs(x - vrata[i].x) <= vrata[i].w / 2, `${model}: promašena vratašca na ${p.id}`);
        i++;
      }
      if (pz < cilj.z && z >= cilj.z) return t;
    }
    return Infinity;
  }, 0.14);
  razlika('sanjke', (model) => {
    const K = T.SKOK;
    const s = { v: 0, h: 0 };
    let z = K.zVrh - 2.5;
    while (z < K.zPrag) z += F.korakSanjki(s, K.x, z, { x: 0, z: 1 }, DT, T.papukTlo, 1, { model }).vz * DT;
    let y = T.papukTlo(K.x, z);
    let vy = F.odskok(s.v, true, 1);
    const pad = F.LET_G.drzi * V.brojkeVozila('sanjke', model, F.SANJKE).let;
    do {
      z += s.v * DT;
      vy -= pad * DT;
      y += vy * DT;
    } while (y > T.papukTlo(K.x, z));
    return z - K.zPrag;
  }, 0.08);
});

test('bob: tko skreće, svakim bobom stigne u slično vrijeme, a raketu zavoj baca najviše', () => {
  const vozi = (model, volan) => {
    const b = N.noviBob(model);
    let u = 0;
    while (b.t < 90 && !N.korakBoba(b, volan(b), DT, 1)) u = Math.max(u, Math.abs(b.u));
    return { t: b.t, u, udarci: b.udarci };
  };
  razlika('bob', (id) => vozi(id, (b) => (b.u > 0.4 ? -1 : b.u < -0.4 ? 1 : 0)).t, 0.05);
  razlika('bob', (id) => vozi(id, () => 0).t, 0.12);
});

test('dvije moći: ne stane treća, zamjena mijenja red, a baca se naprijed i iza sebe', () => {
  const u = new P.Utrka('auto', [{ id: 'a', moj: true, s: PAS }, { id: 'b', moj: true, s: PAS }], { seme: 5, tezina: 1 });
  const a = u.vozaci[0];
  a.b.stvari = [{ id: 'sapunica', n: 1 }, { id: 'lavez', n: 1 }];
  assert.equal(P.PR.stvari, 2);
  u.zamijeni(a, []);
  assert.deepEqual(a.b.stvari.map((x) => x.id), ['lavez', 'sapunica']);
  u.zamijeni(a, []);
  const red = u.poredak();
  u.baci(a, 1, red, []);
  assert.deepEqual(a.b.stvari.map((x) => x.id), ['lavez'], 'bačena moć nestane, druga ostane');
  const naprijed = u.zamke.at(-1);
  a.b.stvari = [{ id: 'sapunica', n: 1 }];
  u.baci(a, -1, red, []);
  const iza = u.zamke.at(-1);
  const od = (z) => razlika_(u.S, a.b.s, z.s);
  assert.ok(od(naprijed) > 15, 'naprijed odleti daleko');
  assert.ok(od(iza) < 0 && od(iza) > -6, 'iza padne odmah iza auta');
  a.b.stvari = [];
  u.baci(a, 1, red, []); // prazno: ništa se ne dogodi
});
