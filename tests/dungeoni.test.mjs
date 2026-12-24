// Duboke tamnice: dugi nasumični dungeoni za 1–6 pasa. Raspored, prelazivost (i za sasvim samog psa),
// provjere vještina, nastavak od odmorišta, nagrade i relikvije.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/pohod-logika.js';
import * as D from '../public/js/dungeoni.js';
import { sljedecaDuboka } from '../public/js/dungeoni-sadrzaj.js';
import { Ekipica, Mjesovita } from './pomoc/botovi.mjs';

const opis = (o, e) => `${JSON.stringify(o)} soba ${e.sim.i} ${e.L.sobe[e.sim.i].tip} ${JSON.stringify(e.sim.s).slice(0, 400)}`;

test('raspored: tri dijela s odmorištima, otimači, bos na kraju, sve u granicama servera', () => {
  for (let i = 0; i < 1400; i++) {
    const mjesto = D.DUBOKE_IDS[i % 7];
    const o = { seed: i * 7919, vrsta: 'duboka', mjesto, razina: 1 + (i % 50), izazov: i % 16 };
    const L = P.slozi(o);
    if (i < 20) assert.deepEqual(L, P.slozi(o));
    assert.equal(L.tema, D.DUBOKE[mjesto].tema);
    assert.equal(L.min, D.DUBOKE[mjesto].min);
    assert.equal(L.sobe.filter((s) => s.tip === 'odmor').length, 2);
    assert.equal(L.sobe.filter((s) => s.tip === 'otimaci').length, 2);
    assert.ok(L.sobe.length >= 13, `${L.sobe.length} soba`);
    assert.equal(L.sobe.at(-1).tip, 'cuvar');
    for (const a of L.sobe) for (const b of L.sobe) if (a.i < b.i) assert.ok(Math.abs(a.cx - b.cx) >= a.s + b.s || Math.abs(a.cz - b.cz) >= a.s + b.s, `sjeme ${i}`);
    assert.ok(L.bounds.minX > -420 && L.bounds.maxX < 420 && L.bounds.minZ > -420 && L.bounds.maxZ < 420);
    for (const s of L.sobe) {
      const j = P.ZAGONETKE[s.tip]?.jama;
      for (const q of P.tockeSobe(s)) {
        assert.ok(Math.abs(q.x) < s.s - 1.5 && Math.abs(q.z) < s.s - 1.5, `${s.tip} ${JSON.stringify(q)}`);
        if (j) assert.ok(q.z < j[0] - 1 || q.z > j[1] + 1, `${s.tip} u ponoru`);
      }
      // između ruba i kamenja je najviše 2,3 m zraka: preskoči i pas s najslabijim skokom
      if (s.tip === 'skokovi') {
        const put = [{ x: s.m.kam[0].x, z: 7.65 }, ...s.m.kam, { x: s.m.kam[3].x, z: -7.65 }];
        for (let k = 1; k < put.length; k++) {
          const zrak = Math.hypot(Math.max(0, Math.abs(put[k].x - put[k - 1].x) - 2 * P.KAMEN_POLA), Math.abs(put[k].z - put[k - 1].z) - 2 * P.KAMEN_POLA);
          assert.ok(zrak < 1.2 && Math.abs(put[k].x - put[k - 1].x) < 1.8, `razmak ${zrak}`);
        }
      }
    }
  }
});

test('duboku tamnicu prijeđe 1–6 pasa, od najlakše do najteže', () => {
  const vidjeno = new Set();
  const min = {};
  for (let i = 0; i < 84; i++) {
    const n = 1 + (i % 6);
    const o = { seed: 500 + i * 37, vrsta: 'duboka', mjesto: D.DUBOKE_IDS.filter((m) => D.DUBOKE[m].min <= n)[i % (n === 1 ? 5 : 7)], razina: [5, 15, 50][Math.floor(i / 6) % 3], izazov: [0, 0, 5, 15][Math.floor(i / 18) % 4] };
    const e = new Ekipica(o, n);
    const od = e.now;
    assert.ok(e.igraj(3000), `zapelo n=${n}: ${opis(o, e)}`);
    (min[n] ||= []).push((e.now - od) / 60000);
    e.poSobi.forEach((s) => vidjeno.add(s.tip));
  }
  for (const t of Object.keys(P.ZAGONETKE).filter((x) => P.ZAGONETKE[x].dub)) assert.ok(vidjeno.has(t), t);
  if (process.env.ISPIS) for (const [n, l] of Object.entries(min)) console.log(n, (l.reduce((a, b) => a + b, 0) / l.length).toFixed(1), 'min', Math.max(...l).toFixed(1));
});

test('svaka soba posebno: sam pas je prijeđe na svakoj težini', () => {
  for (const tip of Object.keys(P.ZAGONETKE)) for (const [razina, izazov] of [[1, 0], [20, 3], [50, 15]]) for (let k = 0; k < 3; k++) {
    const e = new Ekipica({ seed: 77 + k, vrsta: 'duboka', mjesto: 'led', razina, izazov }, 1);
    const soba = e.L.sobe[1];
    soba.tip = tip;
    soba.m = P.ZAGONETKE[tip].gen(P.slucajni(3 + k), e.L.P, 13.5);
    e.sim.i = 1;
    e.sim.s = P.ZAGONETKE[tip].pocetak(e.L.P);
    e.sim.pocetak = e.now;
    Object.assign(e.psi[0], P.mjestoUlaska(e.L, 1));
    for (let t = 0; t < 15 * 400 && e.sim.i === 1; t++) { e.misli(); e.tik(); }
    assert.equal(e.sim.i, 2, `${tip} razina ${razina} izazov ${izazov}: ${JSON.stringify(e.sim.s)}`);
  }
});

test('mjesto za ekipu (min 2) sam pas ne može ni početi', () => {
  const e = new Ekipica({ seed: 9, vrsta: 'duboka', mjesto: 'palaca', razina: 24 }, 1);
  assert.equal(e.igraj(120), false);
  assert.equal(e.sim.i, 0);
});

test('s unajmljenim psima: igrač i 1–2 pomoćnika prijeđu cijelu tamnicu', () => {
  for (let i = 0; i < 24; i++) {
    const o = { seed: 9000 + i * 53, vrsta: 'duboka', mjesto: D.DUBOKE_IDS[i % 7], razina: [8, 25, 50][i % 3], izazov: [0, 4][i % 2] };
    const e = new Mjesovita(o, 1, 1 + (i % 2), i % 4 > 1);
    assert.ok(e.igraj(4000), `zapelo: ${opis(o, e)}`);
  }
});

test('otimači odnesu kosti ako ih nitko ne otjera, a lavež ih otjera', () => {
  const e = new Ekipica({ seed: 3, vrsta: 'duboka', mjesto: 'led', razina: 10 }, 1);
  const soba = e.L.sobe[1];
  soba.tip = 'otimaci';
  soba.m = P.ZAGONETKE.otimaci.gen(Math.random);
  e.sim.i = 1;
  e.sim.s = P.ZAGONETKE.otimaci.pocetak();
  Object.assign(e.psi[0], P.mjestoUlaska(e.L, 1));
  for (let t = 0; t < 15 * 90; t++) e.tik();
  assert.equal(e.sim.i, 1, 'stajanjem se ne prolazi');
  assert.ok(e.sim.greske > 0 || e.sim.s.k < 5);
});

test('provjera vještina: klasa, osobina i pomoć dižu šansu, izazov je spušta', () => {
  const pas = (o) => ({ at: [10, 10, 10, 10, 10, 10], kl: 'srce', r: 1, ...o });
  const s = (p, o = {}) => D.sansaProvjere(pas(p), 'snaga', { razina: 18, ...o });
  assert.ok(s({}) >= 0.4 && s({}) <= 0.6);
  assert.ok(s({ kl: 'cuvar' }) > s({}) && s({ kl2: 'cuvar' }) > s({}));
  assert.ok(s({ at: [16, 10, 10, 10, 10, 10] }) > s({}));
  assert.ok(s({}, { pomoc: 2 }) > s({}) && s({}, { izazov: 9 }) < s({}));
  for (const a of Object.keys(D.PROVJERE)) assert.ok(D.PROVJERE[a].length >= 2);
  assert.equal(D.provjera(pas({ at: [60, 60, 60, 60, 60, 60], r: 5 }), 'snaga', { rng: () => 0 }).ok, 0, 'jedinica nikad ne uspije');
  assert.equal(D.provjera(pas({ at: [1, 1, 1, 1, 1, 1] }), 'snaga', { razina: 50, izazov: 15, rng: () => 0.999 }).ok, 1, 'dvadesetica uvijek uspije');
});

test('nastavak od odmorišta: isti raspored, ista soba, vrijeme i pogreške se pamte', () => {
  const o = { seed: 321, vrsta: 'duboka', mjesto: 'vrt', razina: 20, izazov: 2 };
  const L = P.slozi(o);
  const od = L.sobe.findIndex((s) => s.tip === 'odmor');
  const e = new Ekipica({ ...o, od, v: 300000, g: 4 }, 1);
  assert.equal(e.sim.i, od);
  assert.equal(e.sim.greske, 4);
  Object.assign(e.psi[0], P.mjestoUlaska(e.L, od));
  assert.ok(e.igraj(3000));
  assert.ok(e.sim.kraj.vrijeme > 300000);
  // od obične sobe se ne može krenuti
  assert.equal(new P.PohodSim({ ...o, od: od + 1 }, 0).i, 0);
});

test('zapis odmorišta: krivo i staro se odbaci', () => {
  const now = 1e12;
  const t = { mjesto: 'led', seed: 5, razina: 10, izazov: 1, i: 4, kad: now - 1000, v: 5, g: 1 };
  assert.deepEqual(D.cistaTocka(t, now), t);
  for (const krivo of [null, 5, { ...t, mjesto: 'x' }, { ...t, mjesto: '__proto__' }, { ...t, seed: -1 }, { ...t, seed: 1.5 }, { ...t, i: 99 }, { ...t, izazov: 16 }, { ...t, kad: now - D.TOCKA_MS - 1 }, { ...t, kad: now + 1e9 }]) assert.equal(D.cistaTocka(krivo, now), null);
});

test('nagrade rastu s razinom, a najam se isplati jednom tamnicom', async () => {
  const { cijenaNajma, POMOCNICI_IDS } = await import('../public/js/pomocnici.js');
  for (const razina of [5, 10, 20, 35, 50]) {
    const n = D.nagradaDuboke({ razina, zvj: 2, n: 2 }).bones + 2 * D.kostiSkrinje(razina);
    const c = Math.min(...POMOCNICI_IDS.map((id) => cijenaNajma(id, razina)));
    assert.ok(n > c * 1.3, `razina ${razina}: ${n} za ${c}`);
    assert.ok(n < c * 4, `razina ${razina}: previše, ${n} za ${c}`);
  }
  assert.ok(D.nagradaDuboke({ razina: 20, danas: 3 }).bones < D.nagradaDuboke({ razina: 20 }).bones / 2);
});

test('relikvije: samo iz škrinje bosa, jače od obične opreme iste razine i vezane uz razinu', async () => {
  const O = await import('../public/js/oprema-podaci.js');
  const rel = Object.values(O.OSNOVE).filter((o) => o.relikvija);
  assert.deepEqual(rel.map((o) => o.id).sort(), Object.values(D.RELIKVIJE).flat().sort());
  assert.deepEqual(Object.keys(D.RELIKVIJE), D.DUBOKE_IDS);
  for (const [mjesto, par] of Object.entries(D.RELIKVIJE)) {
    assert.equal(new Set(par.map((id) => O.OSNOVE[id].relikvija)).size, 1, `${mjesto}: jedna moć po tamnici`);
    for (const osnova of par) for (const razina of [5, 10, 30, 50]) {
      const id = O.noviPredmet({ razina, rarity: D.rijetkostRelikvije(razina), osnova });
      const r = O.rastaviId(id);
      assert.ok(r, id);
      assert.equal(r.moc, razina < 10 ? null : O.OSNOVE[osnova].relikvija, id); // epska još nema posebnu moć
      if (r.moc) assert.ok(!O.rastaviId(id.replace(osnova, 'krt_cha')), 'moć relikvije ne ide na drugi predmet');
    }
  }
  // ni dvadeset tisuća običnih nalaza ne da relikviju
  for (let i = 0; i < 20000; i++) assert.ok(!/rel_/.test(O.noviPredmet({ razina: 1 + (i % 50), rarity: ['rare', 'epic', 'legendary', 'mythic'][i % 4] })));
});

test('relikvija: prvi put sigurna, peti put bez nje opet sigurna, nakon tri tamnice u danu rijetka', () => {
  assert.equal(D.sansaRelikvije({ prvi: true }), 1);
  assert.equal(D.sansaRelikvije({ bez: D.RELIKVIJA_JAMSTVO }), 1);
  assert.ok(D.sansaRelikvije({ izazov: 5 }) > D.sansaRelikvije({ izazov: 0 }));
  assert.ok(D.sansaRelikvije({ bez: 9, danas: 3 }) < 0.1);
  assert.equal(D.rijetkostRelikvije(6), 'epic');
});

test('strelica questa: tamnica za barem dva psa dolazi tek kad su prođene one za jednog', () => {
  const palaca = D.DUBOKE.palaca.ulaz;
  const uz = (dub) => sljedecaDuboka({ pohodi: { dub } }, 24, palaca.region, palaca);
  const kraj = (c, u) => Math.hypot(c.x - u.x, c.z - u.z) < 8;
  assert.ok(!kraj(uz({ led: 1, kristal: 1 }), palaca), 'pas sam ne može u palaču');
  assert.ok(kraj(uz(Object.fromEntries(D.DUBOKE_IDS.filter((id) => D.DUBOKE[id].min < 2).map((id) => [id, 1]))), palaca));
});
