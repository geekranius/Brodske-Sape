// Nove zimske igre na Papuku: bob staza, snowpark, umjetničko klizanje i hokej.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import * as T from '../public/js/papuk-teren.js';
import * as F from '../public/js/zima-fizika.js';
import * as N from '../public/js/zima-nove.js';
import * as S from '../public/js/papuk-sadrzaj.js';
import { POKRET_BY_ID } from '../public/js/pokreti.js';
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

test('klizalište je dvostruko veće, a zajedno s tribinama stane do bob staze', () => {
  const L = T.LED;
  assert.ok((L.x2 - L.x1) * (L.z2 - L.z1) >= 2 * 32 * 18);
  assert.ok(T.ARENA_VAN.x1 < L.x1 && T.ARENA_VAN.x2 > L.x2 && T.ARENA_VAN.z1 < L.z1 && T.ARENA_VAN.z2 > L.z2);
  for (let x = L.x1; x <= L.x2; x += 2) for (let z = L.z1; z <= L.z2; z += 2) assert.ok(Math.abs(T.papukTlo(x, z)) < 0.04, `led nije ravan kod ${x},${z}`);
  for (const p of bobStaza().pts) assert.ok(p.x - BOB.pol > T.ARENA_VAN.x2 || p.z < T.ARENA_VAN.z1, 'bob staza prolazi kroz tribinu');
});

test('umjetničko klizanje: program je isti za isti krug, na ledu i s finalom na kraju', () => {
  for (let seed = 1; seed < 40; seed++) {
    const p = N.program(seed);
    assert.deepEqual(p, N.program(seed));
    assert.equal(p.length, N.PLES.n);
    assert.equal(p[0].niz.length, 2, 'prvi niz je kratak');
    assert.equal(p.at(-1).ime, 'Veliko finale');
    for (const f of p) assert.ok(T.naLedu(f.x, f.z) && f.niz.every((i) => N.POTEZI[i]));
  }
  for (const p of N.POTEZI) assert.ok(POKRET_BY_ID[p.pokret]?.f, `${p.ime} nema kretnju`);
  const f = N.program(1)[0];
  assert.equal(N.ocjenaFigure(f, f.idealno), 10);
  assert.ok(N.ocjenaFigure(f, f.idealno + 2) < 10 && N.ocjenaFigure(f, f.idealno, 1) < 10);
  assert.equal(N.ocjenaFigure(f, f.idealno + N.PLES.rok + 1), 0);
  assert.ok(N.suci(118).every((x) => x <= 10) && N.suci(0).every((x) => x >= 1));
});

test('klizanje: potezi vrijede samo redom i u krugu, a krivi odnose bodove', () => {
  const n = new N.Nastup(N.program(3));
  const f = n.f;
  assert.equal(n.treba, -1);
  assert.equal(n.pritisni(4).vrsta, 'stil');
  assert.equal(n.pritisni(4).vrsta, 'slobodno', 'jedan bod za stil po figuri');
  n.korak(dt, f.x, f.z);
  assert.equal(n.treba, f.niz[0]);
  assert.equal(n.pritisni((f.niz[0] + 1) % 5).vrsta, 'slobodno', 'pritisak pri ulasku u krug nije greška');
  for (let i = 0; i < 30; i++) n.korak(dt, f.x, f.z);
  assert.equal(n.pritisni((f.niz[0] + 1) % 5).vrsta, 'krivo');
  assert.equal(n.pritisni(f.niz[0]).vrsta, 'tocno');
  const kraj = n.pritisni(f.niz[1]);
  assert.deepEqual([kraj.vrsta, kraj.b], ['gotovo', 10 - N.PLES.greska]);
  assert.equal(n.fi, 1);
  // tko ne stigne, izgubi figuru, ali nastup ide dalje
  let propala = null;
  for (let i = 0; i < 60 * 20 && !propala; i++) propala = n.korak(dt, 0, 0);
  assert.ok(propala && n.fi === 2);
});

/** Klizač s vremenom reakcije: od kruga do kruga, u krugu pritišće redom. */
function nastupi(seed, reakcija, grijesi) {
  const n = new N.Nastup(N.program(seed));
  const r = N.rng(seed);
  const c = { vx: 0, vz: 0, x: T.LED.x1 + 12, z: T.LED.z1 + 3 };
  let ceka = 0;
  while (n.f) {
    const f = n.f;
    const tx = f.x - c.x - c.vx * 0.6;
    const tz = f.z - c.z - c.vz * 0.6;
    const d = Math.hypot(tx, tz) || 1;
    F.korakLeda(c, n.u ? null : { x: tx / d, z: tz / d }, dt);
    c.x += c.vx * dt;
    c.z += c.vz * dt;
    const prije = n.u;
    n.korak(dt, c.x, c.z);
    ceka = !prije && n.u ? reakcija * 1.3 : ceka - dt;
    if (!n.u || ceka > 0) continue;
    ceka = reakcija;
    n.pritisni(r() < grijesi ? (n.treba + 1) % 5 : n.treba);
  }
  return n.bodovi;
}
test('klizanje: spor početnik dobije broncu, a brz i točan pas zlato', () => {
  const prosjek = (...a) => Array.from({ length: 20 }, (_, i) => nastupi(i + 1, ...a)).reduce((x, y) => x + y) / 20;
  assert.equal(medalja('ples', prosjek(1.05, 0.25)), 0);
  assert.equal(medalja('ples', prosjek(0.4, 0)), 2);
});

const H = N.HOKEJ;
const pas = (id, tim, x, z, ry = tim ? -Math.PI / 2 : Math.PI / 2) => ({ id, tim, x, z, vx: 0, vz: 0, ry });
/** Utakmica bez botova i pauze, s pakom kod zadanog psa. */
function namjesti(psi, kod = null) {
  const h = new N.HokejIgra(5);
  h.slozi = () => {};
  h.korak(dt, psi);
  if (kod) h.daj(kod);
  return h;
}

test('hokej: pak se uzme tipkom, nosi ispred psa i oduzme protivniku', () => {
  const a = pas('a', 0, H.x - 1.8, H.z);
  const b = pas('b', 1, H.x + 9, H.z + 9);
  const h = namjesti([a, b]);
  h.pak = { x: H.x, z: H.z, vx: 0, vz: 0 };
  assert.equal(h.uzmi(b), false, 'predaleko');
  assert.equal(h.uzmi(a), true);
  a.z += 5;
  for (let i = 0; i < 30; i++) h.korak(dt, [a, b]);
  assert.ok(Math.hypot(h.pak.x - a.x - H.ispred, h.pak.z - a.z) < 0.1, 'pak je ispred njuške');
  Object.assign(b, { x: a.x + 2, z: a.z });
  h.finta(a);
  assert.equal(h.uzmi(b), false, 'finta čuva pak');
  for (let i = 0; i < 60; i++) h.korak(dt, [a, b]);
  assert.equal(h.uzmi(b), true);
  assert.equal(h.ima, 'b');
  assert.equal(h.uzmi(a), false, 'pas kojem je oduzet pak malo pričeka');
});

test('hokej: dodavanje stigne do suigrača', () => {
  const a = pas('a', 0, H.x - 8, H.z);
  const c = pas('c', 0, H.x + 3, H.z + 5);
  const h = namjesti([a, c], a);
  assert.equal(h.dodaj(c), false, 'bez paka nema dodavanja');
  for (let i = 0; i < 20; i++) h.korak(dt, [a, c]);
  assert.equal(h.dodaj(a), true);
  for (let i = 0; i < 120 && h.ima !== 'c'; i++) h.korak(dt, [a, c]);
  assert.equal(h.ima, 'c');
});

/** Koliko od 60 udaraca uđe u gol s te udaljenosti, u sredinu ili u ugao. */
function udarci(daleko, ugao) {
  let golova = 0;
  for (let s = 1; s <= 60; s++) {
    const x = H.gol[1] - daleko;
    const a = pas('a', 0, x, H.z, Math.atan2(daleko - H.ispred, ugao));
    const h = new N.HokejIgra(s);
    h.slozi = () => {};
    h.korak(dt, [a]);
    h.daj(a);
    for (let i = 0; i < 30; i++) h.korak(dt, [a]);
    h.puc(a, a.ry, 0.8);
    for (let i = 0; i < 90; i++) if (h.korak(dt, [a]) === 0) { golova++; break; }
  }
  return golova;
}
test('hokej: vratar obrani sredinu i dalek puc, a ugao izbliza prolazi', () => {
  assert.ok(udarci(9, 0) <= 6, `u sredinu ${udarci(9, 0)}/60`);
  assert.ok(udarci(20, 2.1) <= 15, `iz daljine ${udarci(20, 2.1)}/60`);
  assert.ok(udarci(7, 2.1) >= 35, `u ugao ${udarci(7, 2.1)}/60`);
});

function utakmica(seed, igra) {
  const h = new N.HokejIgra(seed);
  const ja = pas('ja', 0, 62, H.z);
  let ceka = 0;
  while (h.t > 0) {
    ceka -= dt;
    const nosi = h.ima === 'ja';
    let tx = h.pak.x + h.pak.vx * 0.3;
    let tz = h.pak.z + h.pak.vz * 0.3;
    if (nosi) {
      tx = H.gol[1] - 1;
      tz = H.z + (ja.z > H.z ? 2.2 : -2.2);
      if (igra && ceka < 0 && H.gol[1] - ja.x < 8 && h.puc(ja, ja.ry, 0.8)) ceka = 0.8;
    } else if (igra && ceka < 0 && h.ima?.[0] === 'b') {
      h.uzmi(ja);
      ceka = 0.8;
    }
    const d = Math.hypot(tx - ja.x, tz - ja.z) || 1;
    F.korakLeda(ja, igra ? { x: (tx - ja.x) / d, z: (tz - ja.z) / d } : null, dt, nosi ? H.nosi : 1);
    ja.x = Math.max(T.LED.x1 + 0.5, Math.min(T.LED.x2 - 0.5, ja.x + ja.vx * dt));
    ja.z = Math.max(T.LED.z1 + 0.5, Math.min(T.LED.z2 - 0.5, ja.z + ja.vz * dt));
    if (Math.hypot(ja.vx, ja.vz) > 0.5) ja.ry = Math.atan2(ja.vx, ja.vz);
    h.korak(dt, [ja]);
    assert.ok(h.pak.x >= T.LED.x1 && h.pak.x <= T.LED.x2 && h.pak.z >= T.LED.z1 && h.pak.z <= T.LED.z2, 'pak je izletio s leda');
    assert.ok(Object.values(h.pak).every(Number.isFinite));
  }
  return h;
}
test('hokej: tko igra zabija, a tko samo stoji gubi', () => {
  const zbroj = (igra) => {
    let moji = 0;
    let tudi = 0;
    for (let s = 1; s <= 12; s++) {
      const h = utakmica(s, igra);
      moji += h.gol[0] / 12;
      tudi += h.gol[1] / 12;
    }
    return [moji, tudi];
  };
  const [moji, tudi] = zbroj(true);
  assert.ok(moji >= 2 && moji > tudi + 1, `prosjek ${moji.toFixed(1)} : ${tudi.toFixed(1)}`);
  const [m2, t2] = zbroj(false);
  assert.ok(m2 < 1 && t2 > m2, `bez igre ${m2.toFixed(1)} : ${t2.toFixed(1)}`);
});

test('hokej: botovi popune momčadi, a kad dođe osam pasa, nema ih', () => {
  const momcadi = (a, b) => {
    const h = new N.HokejIgra(1);
    h.psi = [...Array.from({ length: a }, (_, i) => pas(`p${i}`, 0, 60, 100 + i)), ...Array.from({ length: b }, (_, i) => pas(`c${i}`, 1, 80, 100 + i))];
    h.slozi();
    assert.equal(new Set(h.botovi.map((x) => x.id)).size, h.botovi.length);
    return [0, 1].map((tim) => h.botovi.filter((x) => x.tim === tim).length);
  };
  assert.deepEqual(momcadi(1, 0), [1, 2]);
  assert.deepEqual(momcadi(1, 1), [1, 1]);
  assert.deepEqual(momcadi(3, 1), [0, 2]);
  assert.deepEqual(momcadi(4, 4), [0, 0]);
  assert.equal(H.momcad * 2, H.najvise);
});

test('nove igre: start, medalje i quest za svaku, a nova disciplina je i u Zimskim igrama', () => {
  const mjesta = Object.values(S.ZIMSKI_SPORTOVI).map((d) => S.startSporta(d));
  mjesta.forEach((a, i) => mjesta.forEach((b, k) => i < k && assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4.6, `startovi ${i} i ${k} su preblizu`)));
  for (const id of ['daska', 'spust', 'bob', 'ples', 'hokej']) assert.equal(S.ZIMSKI_SPORTOVI[id].rewards.length, 3);
  for (const id of ['spust', 'bob', 'ples']) assert.ok(S.IGRE.discipline.includes(id));
  assert.ok(!S.IGRE.discipline.includes('hokej'), 'hokej je momčadski pa nije u Igrama');
});

test('hokej: kad domaćin ode, vodi sljedeći s popisa, a tko se vrati nastavlja kod njega', async () => {
  register('./pomoc/three-hook.mjs', import.meta.url);
  const { NoveIgre } = await import('../public/js/zima-nove-igre.js');
  const psi = ['a', 'b', 'c'];
  const svi = new Map(psi.map((id) => {
    const O = Object.create(NoveIgre.prototype);
    const poslano = [];
    const g = { selfId: id, time: 10, region: 'papuk', ui: { toast() {} }, remotes: new Map(psi.filter((x) => x !== id).map((x) => [x, { region: 'papuk' }])), net: { send: (m) => poslano.push(m) } };
    const run = { d: { kind: 'hokej' }, host: 'a', tim: 0, igraci: [['a', 0], ['b', 1], ['c', 0]], igra: new N.HokejIgra(1), udarci: new Map(), udarac: 4, dog: 3 };
    run.igra.gol = [2, 1];
    run.igra.ima = 'a';
    run.igra.botovi = [{ id: 'b0', tim: 1, x: 70, z: 10 }];
    Object.assign(O, { g, zima: { run, stopRun() { this.run = null; } }, utakmice: new Map([['a', { igraci: [] }]]) });
    return [id, { O, run, poslano }];
  }));
  for (const id of ['b', 'c']) svi.get(id).O.primi('hok:a', null);
  const [a, b, c] = psi.map((id) => svi.get(id));
  assert.deepEqual([b.run.host, c.run.host], ['b', 'b']);
  assert.deepEqual(b.run.igra.gol, [2, 1], 'rezultat ostaje');
  assert.equal(b.run.igra.ima, null, 'pak nije kod psa kojeg više nema');
  for (let i = 0; i < 200; i++) b.run.igra.korak(0.016, [{ id: 'b', tim: 1, x: 60, z: 10, vx: 0, vz: 0, ry: 0 }, { id: 'c', tim: 0, x: 80, z: 12, vx: 0, vz: 0, ry: 0 }]);
  assert.ok(Object.values(b.run.igra.pak).every(Number.isFinite) && b.run.igra.botovi.every((x) => Number.isFinite(x.x)));
  // prva radnja gosta nakon preuzimanja vrijedi
  const radnje = [];
  b.O.izvedi = (r, p, sto) => radnje.push(sto);
  b.O.primi('hokp:c', { h: 'b', m: 0, u: 5, a: 'uzmi' });
  assert.deepEqual(radnje, ['uzmi']);
  // stari domaćin se vrati iz pozadine: ne vodi drugu utakmicu
  const popis = b.poslano.find((m) => m.id.startsWith('hokl:'));
  a.O.primi(popis.id, popis.s);
  assert.equal(a.run.host, 'b');
  const moj = a.poslano.at(-1);
  b.O.primi(moj.id, moj.s);
  assert.deepEqual(b.run.igraci.map(([id]) => id).sort(), psi);
});
