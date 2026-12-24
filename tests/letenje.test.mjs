// Letenje: pravila aviona i zmaja, kolutovi, mete i stari napredak (letenje-podaci.js, bez preglednika).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/letenje-podaci.js';
import { visinaTla, uNovojVodi, uJezeru, slobodnoTlo, DV_BOUNDS, PARCELE } from '../public/js/divljina-teren.js';

import * as U from '../public/js/sport-letenje-pravila.js';
import { sportStatsi, statsiBota, rng } from '../public/js/sport-logika.js';
import { LIMITS } from '../public/js/hostcore.js';

const SPOR = sportStatsi();
const JAK = sportStatsi({ snaga: 20, spretnost: 20, izdrzljivost: 20, pamet: 20, njuh: 20 }, { speed: 1.8 });
const voda = (x, z) => (uNovojVodi(x, z) || uJezeru(x, z)) && visinaTla(x, z) < -0.35;
const svijet = (o = {}) => ({ tlo: visinaTla, voda, zapreka: () => 0, granice: DV_BOUNDS, uzgon: L.uzgonNa, ...o });
const RAVNO = svijet({ tlo: () => 2, voda: () => false, uzgon: () => 0 });
const DT = 1 / 30;
const N = { ix: 0, iz: 0, turbo: false, zamah: false };

/** Pilot koji leti od koluta do koluta kao pristojan igrač. */
function krug(p, W = svijet(), turbo = true, KOL = L.KOLUTOVI, s0 = L.startPiste(1)) {
  const s = L.noviAvion(s0.x, s0.z, s0.ry, visinaTla(s0.x, s0.z));
  let i = 0; let t = 0; let od = null;
  for (; t < 300 && i < KOL.length; t += DT) {
    const k = KOL[i];
    const y = Math.max(0, visinaTla(k.x, k.z)) + k.h;
    const d = Math.atan2(k.x - s.x, k.z - s.z) - s.ry;
    const e = Math.atan2(Math.sin(d), Math.cos(d));
    const u = { ix: s.naTlu ? 0 : Math.max(-1, Math.min(1, -e * 2.5)), iz: s.naTlu ? 1 : Math.max(-1, Math.min(1, (y - 1.2 - s.y) * 0.25)), gas: 1, turbo };
    L.korakAviona(s, u, p, W, DT);
    if (L.krozKolut(s, k, y)) { od ??= t; i++; }
  }
  return { i, t: t - (od ?? 0), ukupno: t, s };
}

test('avion poleti s piste, i najslabiji pas stane na nju', () => {
  const p = L.startPiste(1);
  const s = L.noviAvion(p.x, p.z, p.ry, visinaTla(p.x, p.z));
  let sto = '';
  for (let i = 0; i < 600 && sto !== 'poletio'; i++) sto = L.korakAviona(s, { ...N, iz: 1 }, SPOR, svijet(), DT);
  assert.equal(sto, 'poletio');
  assert.ok(s.x < L.AERO.x + L.AERO.w / 2 - 20, `polijetanje na ${s.x - L.AERO.x}`);
});

test('drži natrag nad ravnim: avion mekano sleti i stane', () => {
  const s = Object.assign(L.noviAvion(0, 0, 0, 40), { naTlu: false, v: 27 });
  let sto = '';
  let vy = 0;
  for (let i = 0; i < 900 && sto !== 'sletio'; i++) { vy = s.vy; sto = L.korakAviona(s, { ...N, iz: -1 }, SPOR, RAVNO, DT); }
  assert.equal(sto, 'sletio');
  assert.ok(vy > -3, `udar ${vy}`);
  for (let i = 0; i < 120; i++) L.korakAviona(s, { ...N, iz: -1 }, SPOR, RAVNO, DT);
  assert.equal(s.v, 0);
});

test('gas i kočnica: četiri jasno različite brzine, a sporiji avion oštrije skreće', () => {
  const leti = (u, p = SPOR) => {
    const s = Object.assign(L.noviAvion(0, 0, 0, 60), { naTlu: false, v: 25, uZraku: 9 });
    for (let i = 0; i < 150; i++) L.korakAviona(s, { ...N, ...u }, p, { ...RAVNO, tlo: () => -200 }, DT);
    return s;
  };
  for (const p of [SPOR, JAK]) {
    const [koci, lagano, gas, turbo] = [{ gas: -1, iz: 0.11 }, {}, { gas: 1 }, { gas: 1, turbo: true }].map((u) => leti(u, p).v);
    assert.ok(koci * 1.25 < lagano && lagano * 1.25 < gas && gas * 1.25 < turbo, [koci, lagano, gas, turbo].join());
  }
  assert.ok(leti({ gas: -1, ix: -1 }).ry > leti({ gas: 1, ix: -1 }).ry * 1.15);
});

test('samim gasom avion poleti i digne se, a samom kočnicom sleti i stane', () => {
  const s = L.noviAvion(0, 0, 0, 2);
  for (let i = 0; i < 300; i++) L.korakAviona(s, { ...N, gas: 1 }, SPOR, RAVNO, DT);
  assert.ok(!s.naTlu && s.y > 10, `visina ${s.y}`);
  let sto = '';
  for (let i = 0; i < 1500 && sto !== 'sletio'; i++) sto = L.korakAviona(s, { ...N, gas: -1 }, SPOR, RAVNO, DT);
  assert.equal(sto, 'sletio');
  for (let i = 0; i < 120; i++) L.korakAviona(s, { ...N, gas: -1 }, SPOR, RAVNO, DT);
  assert.equal(s.v, 0);
});

test('zmaj: gas ubrza i strmije spušta, kočnica uspori, a visine ne dobije ni naizmjence', () => {
  const leti = (f, p = SPOR) => {
    const s = L.noviZmaj(0, 0, 0, 100, p, 0);
    for (let i = 0; i < 900 && s.y > 12; i++) L.korakZmaja(s, { ...N, ...f(i) }, p, RAVNO, DT);
    return s;
  };
  const [brzo, obicno, sporo] = [1, 0, -1].map((gas) => leti(() => ({ gas })));
  assert.ok(brzo.v > obicno.v * 1.25 && obicno.v > sporo.v * 1.4, [brzo.v, obicno.v, sporo.v].join());
  assert.ok((100 - brzo.y) / brzo.t > ((100 - obicno.y) / obicno.t) * 1.5);
  for (const p of [SPOR, JAK]) for (const n of [20, 45, 90]) {
    const s = leti((i) => (i % (2 * n) < n ? { gas: 1 } : { gas: -1, iz: 1 }), p);
    assert.ok(s.y < 100 - s.t * 0.8, `${n}: ${s.y} nakon ${s.t} s`);
  }
});

test('avion bez upravljanja nikad ne prođe kroz brijeg, vodu, strop ni rub svijeta', () => {
  const W = svijet();
  for (let k = 0; k < 24; k++) {
    const s = Object.assign(L.noviAvion(0, 0, (k / 24) * Math.PI * 2, visinaTla(0, 0) + 12), { naTlu: false, v: 30 });
    for (let i = 0; i < 1800; i++) {
      L.korakAviona(s, { ...N, turbo: k % 2 === 0, iz: k % 3 === 0 ? 1 : 0, gas: (k % 5) / 2 - 1 }, JAK, W, DT);
      assert.ok(s.y >= visinaTla(s.x, s.z) - 0.6, `smjer ${k}: ${(visinaTla(s.x, s.z) - s.y).toFixed(1)} m ispod tla na ${s.x | 0}, ${s.z | 0}`);
      assert.ok(s.y <= L.STROP);
      assert.ok(s.x >= DV_BOUNDS.minX && s.x <= DV_BOUNDS.maxX && Math.abs(s.z) <= 792);
    }
  }
  assert.ok(LIMITS.divljina.maxY > L.STROP + 5, 'server reže visinu leta');
});

test('avion pred preprekom se digne i nikad ne ostane zaglavljen', () => {
  const W = svijet({ tlo: () => 2, voda: () => false, zapreka: (x, z, y) => (z > 60 && z < 66 && y < 20 ? 20 : 0) });
  for (const iz of [0, -1]) {
    const s = Object.assign(L.noviAvion(0, 0, 0, 14), { naTlu: false, v: 27 });
    for (let i = 0; i < 600 && s.z < 80; i++) L.korakAviona(s, { ...N, iz }, SPOR, W, DT);
    assert.ok(s.z >= 80, `iz ${iz}: stao na ${s.z}`);
  }
});

test('svaki pas može obići kolutove, a bolji je pas brži', () => {
  const a = krug(SPOR);
  const b = krug(JAK);
  const bez = krug(SPOR, svijet(), false);
  assert.equal(a.i, L.KOLUTOVI.length);
  assert.equal(b.i, L.KOLUTOVI.length);
  assert.equal(bez.i, L.KOLUTOVI.length);
  assert.ok(b.t < a.t - 3, `${b.t} prema ${a.t}`);
  assert.equal(L.medalja(b.t), 3, `zlato: ${b.t}`);
  assert.ok(L.medalja(bez.t) >= 1, `bronca bez turba: ${bez.t}`);
  assert.ok(L.medalja(a.t) >= 1 && L.medalja(a.t) < 3, `početnik: ${a.t}`);
});

test('zmaj bez toplog zraka ne može dobiti visinu ni pametnim poniranjem', () => {
  for (const p of [SPOR, JAK]) for (const [dolje, gore] of [[30, 45], [60, 60], [20, 20], [90, 45]]) {
    const s = L.noviZmaj(0, 0, 0, 100, p, 0);
    for (let i = 0; i < 1200 && s.y > 12; i++) L.korakZmaja(s, { ...N, iz: i % (dolje + gore) < dolje ? -1 : 1 }, p, RAVNO, DT);
    assert.ok(s.y < 100 - s.t * 0.8, `${dolje}/${gore}: ${s.y} nakon ${s.t} s`);
  }
});

test('izdržljiv pas klizi dalje, a topli zrak digne zmaja i vrati mu zamahe', () => {
  const put = (p) => {
    const s = L.noviZmaj(0, 0, 0, 60, p, 0);
    for (let i = 0; i < 9000; i++) if (L.korakZmaja(s, N, p, RAVNO, DT) === 'sletio') break;
    return s.put;
  };
  assert.ok(put(JAK) > put(SPOR) * 1.4, `${put(JAK)} i ${put(SPOR)}`);
  const s = L.noviZmaj(12, 0, 0, 40, SPOR, 0);
  s.zamaha = 0;
  for (let i = 0; i < 360; i++) L.korakZmaja(s, { ...N, ix: 1 }, SPOR, svijet({ tlo: () => 2, voda: () => false }), DT);
  assert.ok(s.y > 70, `visina ${s.y}`);
  assert.ok(s.zamaha > 0);
});

test('sa svakog zmajišta najslabiji pas dosegne svoju metu', () => {
  for (const z of L.ZMAJISTA) {
    const m = L.METE_ZMAJA.find((q) => q.id === z.meta);
    const s = L.noviZmaj(z.x, z.z, z.ry, visinaTla(z.x, z.z), SPOR);
    let sto = '';
    let kruzi = false;
    for (let i = 0; i < 6000 && !['sletio', 'voda'].includes(sto); i++) {
      const d = Math.hypot(m.x - s.x, m.z - s.z);
      const e0 = Math.atan2(m.x - s.x, m.z - s.z) - s.ry;
      const e = Math.atan2(Math.sin(e0), Math.cos(e0));
      const h = s.y - visinaTla(m.x, m.z);
      kruzi = d < 40 && h > 14;
      const u = { ...N, ix: kruzi && d < 22 ? 0 : Math.max(-1, Math.min(1, -e * 2)), iz: h > d * 0.3 ? -1 : 0, zamah: h < d / 9 };
      sto = L.korakZmaja(s, u, SPOR, svijet(), DT);
    }
    assert.equal(sto, 'sletio', z.id);
    const d = Math.hypot(m.x - s.x, m.z - s.z);
    assert.ok(d < 30, `${z.id}: ${d.toFixed(1)} m od mete`);
  }
});

test('aerodrom je ravan, prazan i dalje od parcela; mete su na suhom i gotovo ravne', () => {
  const y = visinaTla(L.AERO.x, L.AERO.z);
  for (let x = -L.AERO.w / 2; x <= L.AERO.w / 2; x += 2) for (let z = -L.AERO.d / 2; z <= L.AERO.d / 2; z += 2) {
    assert.ok(Math.abs(visinaTla(L.AERO.x + x, L.AERO.z + z) - y) < 0.35, `${x}, ${z}`);
    assert.ok(!slobodnoTlo(L.AERO.x + x, L.AERO.z + z), 'na aerodromu nešto raste');
  }
  for (const p of PARCELE) assert.ok(Math.abs(p.x - L.AERO.x) > L.AERO.w / 2 + 16 || Math.abs(p.z - L.AERO.z) > L.AERO.d / 2 + 16);
  for (const m of L.METE_ZMAJA) for (let a = 0; a < 6.28; a += 0.4) {
    const [x, z] = [m.x + Math.cos(a) * m.r, m.z + Math.sin(a) * m.r];
    assert.ok(!voda(x, z) && Math.abs(visinaTla(x, z) - visinaTla(m.x, m.z)) < 1.6, m.id);
  }
});

test('stari i pokvareni napredak dobije prazna polja', () => {
  for (const s of [undefined, null, 5, 'x', []]) assert.deepEqual(L.popraviLetenje(s), { gotovo: [], najbolje: null, zv: {} });
  assert.deepEqual(L.popraviLetenje({ gotovo: ['zmaj', 'zmaj', 'x'], najbolje: 44.2, zv: { vid: 9, x: 2 } }), { gotovo: ['zmaj'], najbolje: 44.2, zv: { vid: 3 } });
  assert.deepEqual(L.popraviLetenje({ gotovo: ['avion', 'target'] }).gotovo, ['avion', 'meta'], 'stari engleski zapis');
});

test('statsi psa: bolji pas nigdje nije lošiji', () => {
  const [a, b] = [L.avionZa(SPOR), L.avionZa(JAK)];
  for (const k of Object.keys(a)) assert.ok(b[k] > a[k], k);
  const [c, d] = [L.zmajZa(SPOR), L.zmajZa(JAK)];
  assert.ok(d.brzina > c.brzina && d.okret > c.okret && d.propada < c.propada && d.zamaha > c.zamaha);
});

test('utrka aviona: svaki pas prođe obje staze, a botovi su redom sve jači', () => {
  for (const [id, S] of Object.entries(U.STAZE_LETA)) {
    const [a, b] = [SPOR, JAK].map((p) => krug(p, svijet(), true, S.kolutovi, U.startUtrke(0)));
    assert.equal(a.i, S.kolutovi.length, id);
    assert.equal(b.i, S.kolutovi.length, id);
    const bot = [0, 1, 2].map((t) => {
      const v = [];
      for (let i = 0; i < 20; i++) { const r = rng(i * 77 + 5); v.push(U.vrijemeBota(U.botAviona(statsiBota(t, r, 0.3), t, r), U.putanja(S, i % 6, visinaTla).duljina)); }
      return v.reduce((x, y) => x + y) / v.length;
    });
    assert.ok(bot[0] > bot[1] && bot[1] > bot[2], id);
    assert.ok(a.ukupno < bot[0] && a.ukupno < bot[1] * 1.06 && a.ukupno > bot[2] * 0.97, `početnik ${a.ukupno}, botovi ${bot}`);
    assert.ok(U.medaljaUtrke(S, a.ukupno) >= 1 && U.medaljaUtrke(S, a.ukupno) < 3 && U.medaljaUtrke(S, b.ukupno) === 3, id);
  }
});

test('putanja bota ne ide kroz brijeg i prolazi kroz kolutove', () => {
  for (const S of Object.values(U.STAZE_LETA)) for (let i = 0; i < 6; i++) {
    const P = U.putanja(S, i, visinaTla);
    for (let d = 0; d < P.duljina; d += 3) { const p = P.na(d); assert.ok(p.y > visinaTla(p.x, p.z) - 0.4 && p.y < L.STROP, `${p.x | 0}, ${p.z | 0}`); }
    S.kolutovi.forEach((k, n) => { const p = P.na(P.doKoluta[n]); assert.ok(L.krozKolut(p, k, Math.max(0, visinaTla(k.x, k.z)) + k.h), `kolut ${n}`); });
  }
});

test('zmajem na metu: bodovi padaju s daljinom, a teži botovi skupe više', () => {
  assert.equal(U.bodoviSlijetanja(0), 100);
  assert.equal(U.bodoviSlijetanja(40), 0);
  assert.ok(U.bodoviSlijetanja(6, 0.9) > U.bodoviSlijetanja(6, 0.2));
  const pros = [0, 1, 2].map((t) => { let n = 0; for (let i = 0; i < 60; i++) { const r = rng(i * 31 + 2); n += U.letoviBota(statsiBota(t, r), t, r).reduce((a, l) => a + l.b, 0); } return n / 60; });
  assert.ok(pros[0] < pros[1] && pros[1] < pros[2] && pros[2] < 290 && pros[0] > 100, String(pros));
});
