// Nove zimske igre na Papuku: bob staza, snowpark, umjetničko klizanje i hokej.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/js/papuk-teren.js';
import * as F from '../public/js/zima-fizika.js';
import * as N from '../public/js/zima-nove.js';
import * as S from '../public/js/papuk-sadrzaj.js';
import { bobStaza, bobTocka, BOB, uzBobStazu } from '../public/js/bob-staza.js';

const dt = 1 / 60;
const medalja = (id, v) => S.medalZaRezultat(S.ZIMSKI_SPORTOVI[id], v);

test('bob staza: duga, uvijek nizbrdo, iznad snijega i s mjestom ispod svakog kruga', () => {
  const { pts, duljina } = bobStaza();
  assert.ok(duljina > 280, `duljina ${duljina}`);
  pts.forEach((p, i) => {
    assert.ok(p.y > T.papukTlo(p.x, p.z) + 0.3, `točka ${i} je u snijegu`);
    assert.ok(p.y < 38 && p.x < T.PAPUK_BOUNDS.maxX - 2 && p.z < T.PAPUK_BOUNDS.maxZ, `točka ${i} je izvan svijeta`);
    if (i) assert.ok(p.y < pts[i - 1].y, `točka ${i} ide uzbrdo`);
    assert.ok(!T.naSkakaonici(p.x, p.z, 2), `točka ${i} je na skakaonici`);
    for (let k = i + 15; k < pts.length; k++) {
      if (Math.hypot(p.x - pts[k].x, p.z - pts[k].z) < BOB.pol * 2 + 0.4) assert.ok(p.y - pts[k].y > 2.6, `krug kod ${i} je prenizak`);
    }
  });
  assert.equal(BOB.krugovi.length, 3);
});

function vozi(volan, brzina = 1, guranja = 0) {
  const b = N.noviBob();
  b.v += guranja * N.BOB_FIZ.guranje;
  while (b.t < 90 && !N.korakBoba(b, volan(b), dt, brzina)) assert.ok(Math.abs(b.u) < BOB.pol);
  return b.t;
}
const skrece = (b) => (b.u > 0.4 ? -1 : b.u < -0.4 ? 1 : 0);

test('bob: skretanje se isplati, a puna posada je brža od jednog psa', () => {
  const nista = vozi(() => 0);
  const sam = vozi(skrece, 1, 3);
  const troje = vozi(skrece, 1, 14);
  assert.ok(sam < nista - 4, `sa skretanjem ${sam.toFixed(1)}, bez ${nista.toFixed(1)}`);
  assert.ok(troje < sam - 1.5);
  assert.equal(medalja('bob', nista), -1);
  assert.equal(medalja('bob', sam), 1);
  assert.equal(medalja('bob', troje), 2);
  assert.ok(Math.abs(N.skreciZajedno([1, 1, 1])) > 1, 'složna posada skreće bolje');
  assert.equal(N.skreciZajedno([1, -1]), 0, 'kad svatko vuče na svoju stranu, bob ide ravno');
  const a = bobTocka(50, 0, {});
  const l = bobTocka(50, 1, {});
  assert.ok(Math.abs(Math.hypot(a.x - l.x, a.z - l.z) - 1) < 1e-6);
});

test('snowpark: rampe su visoke koliko treba i ne smetaju zelenoj stazi', () => {
  for (const r of T.PARK.skokovi) {
    assert.ok(Math.abs(T.rampa(r.x, r.z) - T.PARK.vis) < 1e-9);
    assert.equal(T.rampa(r.x, r.z + 0.01), 0);
    assert.ok(T.uParku(r.x, r.z));
    assert.equal(T.naPisti(r.x, r.z, 1), null);
  }
  assert.equal(T.rampa(0, 0), 0);
  assert.ok(!uzBobStazu(T.PARK.x, 0));
});

test('snowboard: trikovi nose bodove, ponavljanje manje, a loš doskok ništa', () => {
  const pi = Math.PI;
  const pola = N.ocijeniTrik(pi, 0);
  assert.ok(pola.ok && pola.bodovi > N.ocijeniTrik(0, 0).bodovi);
  assert.ok(N.ocijeniTrik(2 * pi, 0).bodovi > pola.bodovi);
  assert.ok(N.ocijeniTrik(pi, 0.5).bodovi > pola.bodovi);
  assert.ok(N.ocijeniTrik(pi, 0, [pola.ime]).bodovi < pola.bodovi);
  assert.deepEqual([N.ocijeniTrik(pi / 2, 0).ok, N.ocijeniTrik(pi / 2, 0).bodovi], [false, 0]);
  // bez palice se daska sama poravna
  let k = 0.9 * pi;
  for (let i = 0; i < 30; i++) k = N.okretUZraku(k, 0, dt);
  assert.ok(Math.abs(k - pi) < 0.01);
  // pet samih ravnih letova je bronca, pet različitih trikova uz brzu vožnju zlato
  const zbroj = (trikovi) => trikovi.reduce(({ b, vec }, [kut, hvat]) => {
    const o = N.ocijeniTrik(kut, hvat, vec);
    return { b: b + o.bodovi, vec: [...vec, o.ime] };
  }, { b: 0, vec: [] }).b + N.bodoviVremena(14.5);
  assert.equal(medalja('daska', zbroj(Array(5).fill([0, 0]))), 0);
  assert.equal(medalja('daska', zbroj([[pi, 0], [2 * pi, 0], [2 * pi, 0.5], [pi, 0.5], [0, 0.5]])), 2);
});

test('umjetničko klizanje: program je isti za isti krug, na ledu i s piruetom na kraju', () => {
  for (let seed = 1; seed < 40; seed++) {
    const p = N.program(seed);
    assert.deepEqual(p, N.program(seed));
    assert.equal(p.length, N.PLES.n);
    assert.equal(p.at(-1).v, 'pirueta');
    for (const f of p) assert.ok(T.naLedu(f.x, f.z) && N.FIGURE[f.v]);
  }
  const f = N.program(1)[0];
  assert.equal(N.ocjenaFigure(f, f.idealno), 10);
  assert.ok(N.ocjenaFigure(f, f.idealno + 2) < 10);
  assert.equal(N.ocjenaFigure(f, f.idealno + N.PLES.rok + 1), 0);
  assert.ok(N.suci(100).every((x) => x <= 10) && N.suci(0).every((x) => x >= 1));
});

function utakmica(seed, igra) {
  const h = new N.HokejIgra(seed);
  const ja = { tim: 0, x: 55, z: N.HOKEJ.z, vx: 0, vz: 0 };
  let ceka = 0;
  while (h.t > 0) {
    if (igra) {
      const k = h.pak;
      const gx = N.HOKEJ.gol[1];
      let ax = k.x - gx;
      let az = k.z - N.HOKEJ.z;
      const L = Math.hypot(ax, az) || 1;
      ax /= L;
      az /= L;
      const iza = (ja.x - k.x) * ax + (ja.z - k.z) * az > 0.3;
      const tx = k.x + (iza ? 0 : ax * 2) - ja.x;
      const tz = k.z + (iza ? 0 : az * 2 + 1) - ja.z;
      const d = Math.hypot(tx, tz) || 1;
      F.korakLeda(ja, { x: tx / d, z: tz / d }, dt);
      ja.x = Math.max(T.LED.x1 + 0.5, Math.min(T.LED.x2 - 0.5, ja.x + ja.vx * dt));
      ja.z = Math.max(T.LED.z1 + 0.5, Math.min(T.LED.z2 - 0.5, ja.z + ja.vz * dt));
      ceka -= dt;
      if (iza && ceka < 0 && k.x > 58 && h.udari(ja, Math.atan2(gx - k.x, N.HOKEJ.z - k.z))) ceka = 1;
    }
    h.korak(dt, [ja]);
    assert.ok(h.pak.x >= T.LED.x1 && h.pak.x <= T.LED.x2 && h.pak.z >= T.LED.z1 && h.pak.z <= T.LED.z2, 'pak je izletio s leda');
  }
  return h;
}

test('hokej: tko puca na gol zabija, momčad bez igrača dobije bota', () => {
  let moji = 0;
  let tudi = 0;
  for (let s = 1; s <= 12; s++) {
    const h = utakmica(s, true);
    moji += h.gol[0];
    tudi += h.gol[1];
    assert.deepEqual(h.botovi.map((b) => b.tim), [1]);
  }
  assert.ok(moji / 12 >= 1.5 && moji > tudi, `prosjek ${(moji / 12).toFixed(1)} : ${(tudi / 12).toFixed(1)}`);
  const h = new N.HokejIgra(1);
  h.slozi([{ tim: 0 }]);
  h.slozi([{ tim: 0 }, { tim: 1 }]);
  assert.equal(h.botovi.length, 0);
});

test('nove igre: start, medalje i quest za svaku, a nova disciplina je i u Zimskim igrama', () => {
  const mjesta = Object.values(S.ZIMSKI_SPORTOVI).map((d) => S.startSporta(d));
  mjesta.forEach((a, i) => mjesta.forEach((b, k) => i < k && assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4.6, `startovi ${i} i ${k} su preblizu`)));
  for (const id of ['daska', 'bob', 'ples', 'hokej']) assert.equal(S.ZIMSKI_SPORTOVI[id].rewards.length, 3);
  for (const id of ['daska', 'bob', 'ples']) assert.ok(S.IGRE.discipline.includes(id));
  assert.ok(!S.IGRE.discipline.includes('hokej'), 'hokej je momčadski pa nije u Igrama');
});
