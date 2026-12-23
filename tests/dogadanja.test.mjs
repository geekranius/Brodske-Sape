// Zajednička događanja i trgovci u Divljini: raspored, pravila servera, nagrada za svakog psa zasebno,
// slobodna mjesta, upute za djecu i poštene cijene.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const W = worlds.divljina;
W.izgradiSve();
const P = await js('dogadanja-podaci.js');
const S = await js('dogadanja-sadrzaj.js');
const T = await js('trgovci-podaci.js');
const K = await js('divljina-krajevi.js');
const C = await js('content.js');
const { DogadanjaHost } = await js('dogadanja-host.js');
const { GameHost } = await js('hostcore.js');
const { RESURSI, STIPE_TRGOVINA } = await js('gradnja-podaci.js');
const { PARCELE, PARCELA } = await js('divljina-teren.js');
const { prugaUdaljenost } = await js('vlak-pruga.js');
const { sellPrice } = await js('zanat.js');

/** Server s lažnim satom i psima na zadanim mjestima. */
function server(...imena) {
  let sat = 1e12;
  const host = { players: new Map(), clients: new Set(), send: (c, m) => c.poruke.push(m) };
  const psi = imena.map((ime) => {
    const p = { id: ime, name: ime, region: 'divljina', x: 0, y: 0, z: 0 };
    const c = { player: p, poruke: [], closed: false };
    host.players.set(ime, p);
    host.clients.add(c);
    return c;
  });
  const h = new DogadanjaHost(host, () => sat);
  const teci = (ms, svaki = null) => {
    for (let t = 0; t < ms; t += 66) {
      sat += 66;
      svaki?.();
      h.tik();
    }
  };
  const na = (c, v, x = 0, z = 0) => Object.assign(c.player, { x: P.IGRALISTE[v].x + x, z: P.IGRALISTE[v].z + z });
  const pocni = (v) => {
    h.tik();
    h.receive(psi[0], { a: 'zovi', v });
    teci(P.NAJAVA + 200);
    assert.equal(h.e.faza, 'traje', v);
  };
  const korak = (c, i = 0, vise = {}) => h.receive(c, { a: 'korak', e: h.e.id, i, ...vise });
  return { h, psi, host, teci, na, pocni, korak, sat: () => sat };
}

test('raspored: počne samo kad ima pasa, izredaju se sva, a između je mir', () => {
  const prazan = server();
  prazan.teci(600000);
  assert.equal(prazan.h.e, null);
  const { h, teci } = server('Ana');
  const redom = [];
  let prije = null;
  teci(9 * (P.NAJAVA + 240000 + P.KRAJ_MS + P.PAUZA) + P.PRVO, () => {
    if (h.e && h.e.id !== prije) {
      prije = h.e.id;
      redom.push(h.e.v);
    }
  });
  assert.ok(redom.length >= 9, String(redom.length));
  assert.equal(new Set(redom.slice(0, 9)).size, 9, 'svako se dogodi prije nego što se ijedno ponovi');
});

test('poziv s ploče: radi kad je mirno, a dok nešto traje kaže što', () => {
  const { h, psi, teci } = server('Ana', 'Ivo');
  h.tik();
  h.receive(psi[0], { a: 'zovi', v: 'cvijet' });
  assert.equal(h.e.v, 'cvijet');
  h.receive(psi[1], { a: 'zovi', v: 'dine' });
  assert.equal(h.e.v, 'cvijet');
  assert.match(psi[1].poruke.at(-1).razlog, /Ovce u tor/);
  h.receive(psi[1], { a: 'zovi', v: '__proto__' });
  teci(1000);
  assert.ok(psi[1].poruke.some((m) => m.t === 'dog' && m.e?.faza === 'najava'));
});

test('dva psa rade istodobno: svaki kupi istu zvjezdicu i iskopa istu hrpu, a broj je zajednički', () => {
  const s = server('Ana', 'Ivo');
  s.pocni('kristal');
  s.psi.forEach((c) => s.na(c, 'kristal', 2, 2));
  s.teci(4000);
  for (const c of s.psi) s.korak(c, 0);
  assert.equal(s.h.e.n, 2);
  assert.deepEqual([...s.h.e.s.values()], [1, 1]);
  s.teci(500);
  s.korak(s.psi[0], 0); // istu zvjezdicu isti pas ne može dvaput
  assert.equal(s.h.e.n, 2);
  assert.equal(s.h.e.cilj, P.ciljZa('kristal', 2));

  const d = server('Ana', 'Ivo');
  d.pocni('dine');
  d.psi.forEach((c) => d.na(c, 'dine'));
  for (const c of d.psi) d.korak(c, 3);
  assert.equal(d.h.e.n, 2);
  d.teci(1500);
  d.korak(d.psi[0], P.HRPE.length + 1); // idući val tek kad su sve hrpe iskopane
  assert.equal(d.h.e.n, 2);
});

test('server ne priznaje poteze izdaleka, prebrze, prerane ni preko reda', () => {
  const s = server('Ana');
  s.pocni('krijes');
  s.korak(s.psi[0]);
  assert.equal(s.h.e.n, 0, 'pas je na Vatrištu, ne na krijesu');
  s.na(s.psi[0], 'krijes');
  for (let i = 0; i < 10; i++) s.korak(s.psi[0]);
  assert.equal(s.h.e.n, 1, 'deset poteza u istom trenutku vrijedi kao jedan');
  s.h.receive(s.psi[0], { a: 'korak', e: 'krivo', i: 0 });
  s.teci(2000);
  s.h.receive(s.psi[0], { a: 'korak', e: s.h.e.id, i: -4 });
  s.h.receive(s.psi[0], { a: 'korak', e: s.h.e.id, i: 'x' });
  assert.equal(s.h.e.n, 1);
  s.psi[0].player.region = 'brod';
  s.korak(s.psi[0]);
  assert.equal(s.h.e?.n ?? 1, 1);

  const u = server('Ana');
  u.pocni('kanjon');
  Object.assign(u.psi[0].player, P.STAZA[3]);
  u.korak(u.psi[0], 3);
  assert.equal(u.h.e.n, 0, 'vrata se prolaze po redu');
  for (let i = 0; i < P.STAZA.length; i++) {
    Object.assign(u.psi[0].player, P.STAZA[i]);
    u.korak(u.psi[0], i);
    u.teci(2500);
  }
  assert.equal(u.h.e.n, P.STAZA.length);
});

// jednostavan bot: koliko mu treba da sam ispuni cilj, uz hod između točaka od 7 m/s
test('jedan pas može sam ispuniti svaki cilj na vrijeme, a tko ništa ne radi, ne dobije ništa', () => {
  const sek = {};
  for (const v of P.DOG_IDS) {
    const s = server('Ana');
    s.pocni(v);
    const c = s.psi[0];
    const p = c.player;
    s.na(c, v, 0, v === 'jezero' ? 0 : 6);
    const a = P.IGRALISTE[v];
    const brz = v === 'jezero' ? 4 : 7;
    const idi = (x, z, r = 0.6, v2 = brz) => {
      const d = Math.hypot(a.x + x - p.x, a.z + z - p.z);
      if (d < r) return true;
      p.x += ((a.x + x - p.x) / d) * Math.min(d, v2 * 0.066);
      p.z += ((a.z + z - p.z) / d) * Math.min(d, v2 * 0.066);
      return false;
    };
    const B = { i: 0, nosi: 0, red: 0, val: new Set(), uzeto: new Set() };
    let od = null;
    let gotovo = null;
    s.teci(P.DOGADANJA[v].traje * 1000 + 500, () => {
      const e = s.h.e;
      if (e?.faza === 'kraj') gotovo = e;
      if (e?.faza !== 'traje' || gotovo) return;
      od ??= s.sat();
      sek[v] = (s.sat() - od) / 1000;
      const t = (s.sat() - e.od) / 1000;
      if (v === 'snijeg') { if (P.jetiNa(t).faza === 'slusa') s.korak(c); } else if (v === 'prasuma') {
        const i = e.hp.findIndex((h) => h > 0);
        if (!B.nosi) B.nosi = idi(0, 0, 2.6); else if (idi(P.VATRE[i].x, P.VATRE[i].z, 2.4)) { s.korak(c, i); B.nosi = 0; }
      } else if (v === 'kristal') {
        const i = P.zvjezdiceNa(t).find((k) => !B.uzeto.has(k) && t - k * P.KISA.razmak > 0.5);
        if (i == null) return;
        const z = P.zvjezdica(P.sjemeOd(e.id), i);
        if (idi(z.x, z.z, 1.2) && t - z.t > P.KISA.pada) { s.korak(c, i); B.uzeto.add(i); }
      } else if (v === 'kanjon') {
        const q = P.STAZA[B.red];
        if (idi(q.x - a.x, q.z - a.z, 3)) { s.korak(c, B.red); if (++B.red === P.STAZA.length) { B.red = 0; p.x = a.x; p.z = a.z; } }
      } else if (v === 'dine') {
        // kad su sve hrpe iskopane, vjetar otkrije novi val (kao R.val u igri)
        const val = Math.floor(B.uzeto.size / P.HRPE.length) * P.HRPE.length;
        const k = P.HRPE.findIndex((_, i) => !B.uzeto.has(val + i));
        if (k >= 0 && idi(P.HRPE[k].x, P.HRPE[k].z, 1.5)) { if ((B.kopa = (B.kopa || 0) + 0.066) > 1.4) { s.korak(c, val + k); B.uzeto.add(val + k); B.kopa = 0; } }
      } else if (v === 'jezero') {
        if (B.nosi < 3) { if (idi(P.SMECE[B.i % 12].x, P.SMECE[B.i % 12].z, 1.6)) { B.nosi++; B.i++; } } else if (idi(P.KANTE.x, P.KANTE.z, 3)) { s.korak(c, 0, { n: 3 }); B.nosi = 0; }
      } else if (v === 'krijes') {
        const q = P.DRVA[B.i % 4];
        if (!B.nosi) B.nosi = idi(q.x, q.z, 2.6); else if (idi(0, 0, 3.8)) { s.korak(c); B.nosi = 0; }
      } else if (v === 'cvijet') {
        // ovčar: stani iza ovce, gledano od vrata tora
        const zv = P.TOR.z + P.TOR.d / 2;
        const o = e.ovce.filter((q) => !q.u).sort((q, r) => Math.hypot(q.x, q.z - zv) - Math.hypot(r.x, r.z - zv))[0];
        if (!o) return;
        const d = Math.hypot(o.x - P.TOR.x, o.z - zv) || 1;
        const iza = { x: o.x + ((o.x - P.TOR.x) / d) * 3.2, z: o.z + ((o.z - zv) / d) * 3.2 };
        idi(iza.x, iza.z, 0.3, 6);
      } else if (v === 'gljive') {
        const r = Math.floor(t / P.PODIJ.runda);
        const pod = P.podij(P.sjemeOd(e.id), r);
        const h = (P.PODIJ.n * P.PODIJ.polje) / 2;
        const f = pod.polja.map((b, i) => ({ b, x: -h + P.PODIJ.polje * ((i % 4) + 0.5), z: -h + P.PODIJ.polje * (Math.floor(i / 4) + 0.5) })).filter((q) => q.b === pod.trazi);
        idi(f[0].x, f[0].z, 0.5);
        if (t % P.PODIJ.runda > P.PODIJ.gledaj && B.i <= r) { B.i = r + 1; s.korak(c, r); }
      }
    });
    assert.ok(gotovo?.uspjeh, `${v}: bot nije stigao, ${gotovo?.n}/${gotovo?.cilj}`);
    if (process.env.ISPIS) console.log(v, sek[v].toFixed(0), 's');
    assert.ok(sek[v] > 25, `${v}: gotovo je za ${sek[v].toFixed(0)} s, prebrzo`);
    assert.ok(gotovo.s.get('Ana') >= P.MIN_TRUD);
  }
  const lijen = server('Ana');
  lijen.pocni('snijeg');
  lijen.na(lijen.psi[0], 'snijeg', 3, 3);
  lijen.teci(201000);
  assert.equal(lijen.h.e.uspjeh, false);
  assert.equal(lijen.h.e.s.size, 0);
});

test('pravi server prosljeđuje poruku i kucanjem vodi događanja', () => {
  const izvor = GameHost.toString();
  assert.match(izvor, /case 'dog'/);
  assert.match(izvor, /this\.dogadanja\.tik\(\)/);
});

test('igrališta: ravno, bez prepreka na dolasku, ne diraju parcele, prugu ni druga mjesta', () => {
  const drugi = [...K.TABORI, ...K.ZNAMENITOSTI, ...K.ULAZI, ...K.KIPOVI, ...K.SKRINJE, ...K.CUDA, ...K.METE];
  for (const a of K.IGRALISTA) {
    assert.ok(P.DOGADANJA[a.v] && a.id === `igr_${a.v}`);
    for (const b of drugi) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r, `${a.id} i ${b.id}`);
    for (const p of PARCELE) {
      const h = PARCELA.size / 2;
      assert.ok(Math.hypot(Math.max(0, Math.abs(a.x - p.x) - h), Math.max(0, Math.abs(a.z - p.z) - h)) > a.r, `${a.id} na parceli ${p.id + 1}`);
    }
    const y = W.groundHeight(a.x, a.z);
    for (let i = 0; i < 24; i++) for (const r of [0.4, 0.8, 1]) {
      const x = a.x + Math.sin(i * 0.262) * a.r * r;
      const z = a.z + Math.cos(i * 0.262) * a.r * r;
      assert.ok(prugaUdaljenost(x, z) > 3, `${a.id} je na pruzi`);
      if (r < 1) assert.ok(Math.abs(W.groundHeight(x, z) - y) < 0.9, `${a.id}: tlo nije ravno (${(W.groundHeight(x, z) - y).toFixed(2)})`);
    }
    const slobodno = (x, z, sto, rad = 0.5) => assert.ok(!W.isBlocked(a.x + x, a.z + z, rad, W.groundHeight(a.x + x, a.z + z)), `${a.v}: ${sto} (${x}, ${z}) je u prepreci`);
    const d = P.dolazak(a.v);
    slobodno(d.x - a.x, d.z - a.z, 'dolazak');
    slobodno(...P.SKRINJA[a.v], 'škrinja');
    if (a.v === 'prasuma') P.VATRE.forEach((q) => slobodno(q.x, q.z, 'vatra', 1.2));
    if (a.v === 'dine') P.HRPE.forEach((q) => slobodno(q.x, q.z, 'hrpa', 0.9));
    if (a.v === 'jezero') for (const q of P.SMECE) assert.ok(W.isWater(a.x + q.x, a.z + q.z), `smeće (${q.x}, ${q.z}) nije u vodi`);
    if (a.v === 'gljive') for (let i = 0; i < 16; i++) slobodno(-6.6 + (i % 4) * 4.4, -6.6 + (i >> 2) * 4.4, 'polje');
  }
  // cijela staza utrke je prohodna
  let [ax, az] = [P.dolazak('kanjon').x, P.dolazak('kanjon').z];
  for (const s of P.STAZA) {
    const L = Math.hypot(s.x - ax, s.z - az);
    for (let k = 0; k <= L; k += 0.5) {
      const x = ax + ((s.x - ax) * k) / L;
      const z = az + ((s.z - az) * k) / L;
      assert.ok(!W.isBlocked(x, z, 0.45, W.groundHeight(x, z)), `staza je zatvorena kod ${x.toFixed(0)}, ${z.toFixed(0)}`);
      assert.ok(!W.isWater(x, z));
    }
    [ax, az] = [s.x, s.z];
  }
});

test('škrinja: svatko dobije svoju, trud se isplati, a isto događanje cijeli dan ne donosi sve više', () => {
  const n = (o) => P.nagradaZa('dine', { uspjeh: true, moje: 6, rnd: () => 0.5, ...o });
  assert.ok(n({}).bones > n({ uspjeh: false }).bones && n({ moje: 12 }).bones > n({ moje: 2 }).bones);
  assert.equal(n({ moje: 500 }).bones, n({ moje: 12 }).bones, 'nitko ne može skupiti beskonačno');
  assert.ok(n({ udio: 0.35 }).bones < n({}).bones / 2 && Object.keys(n({ udio: 0.35 }).res).length === 0);
  for (const v of P.DOG_IDS) assert.ok(P.nagradaZa(v, { uspjeh: true, moje: 99 }).bones <= 90, v);
  assert.deepEqual(P.popraviDogadanja(undefined), { zetoni: 0, ukupno: 0, vrste: {}, utrka: 0, susret: {}, uzeto: [], ceka: null });
  const s = P.popraviDogadanja({ zetoni: 7, vrste: { dine: 2, izmisljeno: 4 }, uzeto: ['a', 3], ceka: { id: 'x', v: 'nema' } });
  assert.deepEqual([s.zetoni, s.vrste, s.uzeto, s.ceka], [7, { dine: 2 }, ['a'], null]);
});

test('zadaci, likovi i postignuća su povezani i imaju uputu', async () => {
  const { readFileSync } = await import('node:fs');
  const kod = ['dogadanja.js', 'trgovci.js', 'krajska-podaci.js'].map((f) => readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8')).join('\n');
  for (const q of S.DOG_QUESTS) {
    assert.ok(C.QUEST_BY_ID[q.id] && C.NPC_BY_ID[q.giver], q.id);
    if (q.reward.treat) assert.ok(C.TREATS[q.reward.treat]);
    for (const s of q.steps) {
      assert.ok(s.how?.length > 20, `${q.id}: ${s.title}`);
      if (s.npc) assert.ok(C.NPC_BY_ID[s.npc], s.npc);
      if (s.type === 'flag') assert.ok(kod.includes(s.flag) || (s.flag.startsWith('dv_dog_') && P.DOGADANJA[s.flag.slice(7)]), s.flag);
      for (const t of s.treba || []) assert.ok(RESURSI[t.id], t.id);
    }
  }
  for (const a of S.DOG_ACHIEVEMENTS) assert.ok(kod.includes(`'${a.id}'`), a.id);
  assert.ok(!/[\u0400-\u04FF]/.test(JSON.stringify([S, P.DOGADANJA, T.TRGOVCI])));
  // skitnice šeću po suhom i ne prolaze kroz predmete
  for (const i of [0, 1]) for (let ms = 0; ms < 900000; ms += 700) {
    const q = S.skitnicaNa(i, ms);
    assert.ok(!W.isWater(q.x, q.z) || W.supportAt(q.x, q.z, 3) > -0.3, `skitnica ${i} u vodi kod ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`);
    assert.ok(!W.isBlocked(q.x, q.z, 0.3, W.groundHeight(q.x, q.z)), `skitnica ${i} kroz prepreku kod ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`);
  }
});

test('trgovci: po jedan u svakom taboru, sve je objašnjeno, a zamjenom u krug se ne zarađuje', () => {
  assert.equal(T.STANDOVI.length, 8);
  const vr = (res) => Object.entries(res).reduce((a, [id, n]) => a + T.VRIJEDNOST[id] * n, 0);
  for (const t of STIPE_TRGOVINA) assert.ok(T.VRIJEDNOST[t.id] * t.n <= t.cijena * 1.01, `${t.id}: vrijednost ne smije biti veća od cijene kod Stipe`);
  for (const [tko, t] of Object.entries(T.TRGOVCI)) {
    assert.ok(t.roba.length >= 5 && t.roba.length <= 8, tko);
    for (const p of t.roba) {
      const naziv = `${tko}: ${p.id}`;
      assert.ok(p.v === 'res' ? RESURSI[p.id] : p.v === 'treat' ? C.TREATS[p.id] : C.ITEMS[p.id], naziv);
      assert.equal(Object.keys(p.c).length, 1, naziv);
      if (p.v !== 'item') assert.ok(p.dan >= 1, `${naziv}: treba dnevna zaliha`);
      const dobije = p.v === 'res' ? vr({ [p.id]: p.n }) : p.v === 'treat' ? sellPrice('treat', p.id) : 0;
      if (p.c.res) assert.ok(vr(p.c.res) >= dobije * 1.3, `${naziv}: zamjena vrijedi previše`);
      if (p.c.bones) assert.ok(p.c.bones >= dobije * (p.v === 'treat' ? 2.7 : 1), `${naziv}: prejeftino`);
      if (p.v === 'item') assert.ok(p.c.zetoni && !C.ITEMS[p.id].price, `${naziv}: oprema je samo za žetone`);
    }
  }
  const p = T.TRGOVCI.dine.roba.find((x) => x.c.res);
  const ima = { bones: 0, zetoni: 0, res: { ...p.c.res }, danas: 0 };
  assert.equal(T.zastoNe(p, ima), '');
  assert.match(T.zastoNe(p, { ...ima, res: {} }), /^Fali/);
  assert.match(T.zastoNe(p, { ...ima, danas: p.dan }), /rasprodano/);
  assert.deepEqual(T.popraviTrgovce({ posjeceno: ['more', 'more', 'x'] }).posjeceno, ['more']);
});

test('putujući trgovac: svaka stanka je slobodna, na suhom i mijenja se svakih deset minuta', () => {
  for (const s of T.STANKE) {
    const y = W.groundHeight(s.x, s.z);
    assert.ok(!W.isBlocked(s.x, s.z, 1.9, y), `stanka ${s.x}, ${s.z}`);
    const n = T.izaTezge(s);
    assert.ok(!W.isBlocked(n.x, n.z, 0.45, W.groundHeight(n.x, n.z)) && !W.isWater(s.x, s.z));
    assert.ok(Math.abs(W.groundHeight(n.x, n.z) - y) < 0.6);
    for (const p of PARCELE) assert.ok(Math.max(Math.abs(p.x - s.x), Math.abs(p.z - s.z)) > PARCELA.size / 2 + 2, `stanka na parceli ${p.id + 1}`);
  }
  assert.notEqual(T.stankaNa(0), T.stankaNa(T.STANKA_MS));
});

test('utrka: tko se usred kruga vrati na start, trči dalje, a ista vrata ne broje dvaput', () => {
  const s = server('Ana');
  s.pocni('kanjon');
  const ana = s.psi[0];
  const vrata = (i) => {
    Object.assign(ana.player, P.STAZA[i]);
    s.teci(1500);
    s.korak(ana, i);
  };
  [0, 1, 2].forEach(vrata);
  assert.equal(s.h.e.n, 3);
  vrata(0); // skok na start: krug ispočetka
  assert.equal(s.h.e.n, 3, 'start opet ne donosi bod');
  [1, 2, 3].forEach(vrata);
  assert.equal(s.h.e.n, 6, 'ostala vrata opet broje');
  vrata(0);
  vrata(0);
  assert.equal(s.h.e.n, 6, 'stajanje na startu ne donosi bodove');
});
