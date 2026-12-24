// Mini igre na otvorenom: mjesta su slobodna i dostupna, upute su jasne, a „bot” koji trči kao
// običan pas (bez opreme) može dobiti zvjezdice. Bot koji ništa ne radi ne smije pobijediti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
import { supportAt } from '../public/js/physics.js';

const { worlds, js } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const S = await js('zabava-sadrzaj.js');
const L = await js('zabava-logika.js');
const { Zabava } = await js('zabava.js');
const C = await js('content.js');
const { NavGrid } = await js('pathfind.js');
const { ZABAVA, ZABAVA_IDS, ZABAVA_NPCS, ZABAVA_QUESTS } = S;
const SP = { brod: C.SPAWN, poloj: C.POLOJ_SPAWN, ramarin: C.RAMARIN_SPAWN, vinogorje: C.VINOGORJE_SPAWN, dilj: C.DILJ_SPAWN, papuk: C.PAPUK_SPAWN };
const TRK = 8.4;

function lazna(region) {
  const toasts = [];
  const nagrade = [];
  const poslano = [];
  const game = {
    worlds, region, world: worlds[region], pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, ry: 0, time: 0, grounded: true, keys: new Set(), get hodaTipkama() { return this.keys.has('KeyW'); },
    progress: { flags: {}, quests: {}, achievements: [] }, netHandlers: [], levelInfo: { level: 1 }, selfId: 'p1', playerName: 'Bot',
    net: { on() {}, send: (m) => poslano.push(m) },
    ui: { toast: (t) => toasts.push(t) }, audio: {}, effects: {},
    setFlag(f) { this.progress.flags[f] = true; }, unlock(id) { this.progress.achievements.push(id); },
    updateTracker() {}, saveSoon() {}, addXp() {}, addTreat() {}, rewardSimple: (r) => nagrade.push(r), dogSize: () => 1,
  };
  return { game, toasts, nagrade, poslano };
}
/** Pas trči prema točki (uz male okrete kao u igri). */
function trci(game, t, dt, v = TRK, stani = 0.15) {
  const dx = t ? t.x - game.pos.x : 0;
  const dz = t ? t.z - game.pos.z : 0;
  const d = Math.hypot(dx, dz);
  const k = 1 - Math.exp(-dt * 12);
  const cx = d > stani ? (dx / d) * v : 0;
  const cz = d > stani ? (dz / d) * v : 0;
  game.vel.x += (cx - game.vel.x) * k;
  game.vel.z += (cz - game.vel.z) * k;
  game.pos.x += game.vel.x * dt;
  game.pos.z += game.vel.z * dt;
  if (Math.hypot(game.vel.x, game.vel.z) > 0.5) game.ry = Math.atan2(game.vel.x, game.vel.z);
  game.pos.y = game.world.groundHeight(game.pos.x, game.pos.z);
}
function odigraj(id, bot, { v = TRK, max = 200 } = {}) {
  const def = ZABAVA[id];
  const { game, nagrade } = lazna(def.region);
  const zb = new Zabava(game);
  game.pos.x = def.start.x;
  game.pos.z = def.start.z;
  assert.ok(zb.start(id), id);
  const dt = 1 / 30;
  let rezultat = 0;
  const kraj = zb.kraj.bind(zb);
  zb.kraj = (i, x, o) => { rezultat = x; return kraj(i, x, o); };
  for (let t = 0; t < max && zb.run; t += dt) {
    game.time += dt;
    trci(game, zb.run.faza === 'igra' ? bot(zb, game, dt) : null, dt, v);
    zb.update(dt);
  }
  assert.ok(!zb.run, `${id}: igra ne završava`);
  assert.equal(zb.objs.length, 0, `${id}: ostali su predmeti`);
  return { rezultat, zv: L.zvjezdice(def, rezultat), game, nagrade };
}
const prosjek = (f, n = 5) => { const r = Array.from({ length: n }, f).map((x) => x.rezultat).sort((a, b) => a - b); return { min: r[0], med: r[n >> 1], max: r[n - 1] }; };

test('likovi i questovi imaju uputu, ispravan rod i mjesto', () => {
  for (const q of ZABAVA_QUESTS) {
    assert.ok(C.NPC_BY_ID[q.giver], q.id);
    assert.ok(C.TREATS[q.reward.treat]);
    if (q.require.quest) assert.ok(C.QUEST_BY_ID[q.require.quest]);
    for (const s of q.steps) assert.ok(s.how?.length > 20 && !/[{}]/.test(s.title), q.id);
  }
  const sve = JSON.stringify([ZABAVA, ZABAVA_NPCS, ZABAVA_QUESTS]);
  assert.ok(!/[\u0400-\u04FF]/.test(sve));
  for (const id of ZABAVA_IDS) {
    assert.equal(C.NPC_BY_ID[ZABAVA[id].giver].region, ZABAVA[id].region);
    assert.equal(ZABAVA[id].prag.length, 3);
  }
});

test('igrališta su na suhom, bez prepreka i dostupna pješice', () => {
  const lose = [];
  for (const id of ZABAVA_IDS) {
    const g = ZABAVA[id];
    const w = worlds[g.region];
    const nav = new NavGrid(w);
    const p = nav.findPath(SP[g.region].x, SP[g.region].z, g.start.x, g.start.z);
    const e = p?.[p.length - 1];
    if (!e || Math.hypot(e[0] - g.start.x, e[1] - g.start.z) > 1.5) lose.push(`${id}: početak nedostupan`);
    if (id === 'pecanje') {
      if (!w.isWater(g.plovak.x, g.plovak.z)) lose.push('plovak nije u vodi');
      continue;
    }
    const hx = g.w ? g.w / 2 - 0.5 : g.r - 0.5;
    const hz = g.l ? g.l / 2 - 1 : g.r - 0.5;
    for (let x = -hx; x <= hx; x += 1) for (let z = -hz; z <= hz; z += 1) {
      if (!g.w && Math.hypot(x, z) > g.r - 0.5) continue;
      const X = g.c.x + x;
      const Z = g.c.z + z;
      if (w.isWater(X, Z) || w.isBlocked(X, Z, 0.42, w.groundHeight(X, Z)) || w.isMud?.(X, Z)) lose.push(`${id}: (${X}, ${Z}) nije slobodno`);
    }
  }
  assert.deepEqual(lose, []);
});

const diskBot = (skok) => (zb, g) => {
  const d = zb.run.disk;
  if (skok && d && Math.hypot(g.pos.x - d.x, g.pos.z - d.z) < 1 && d.t / d.traje > 0.72) { g.grounded = false; g.pos.y = 0.8; } else g.grounded = true;
  return d;
};
test('leteći disk: trk donosi prvu zvjezdicu, skokovi treću', () => {
  const bez = prosjek(() => odigraj('disk', diskBot(false)));
  const sa = prosjek(() => odigraj('disk', diskBot(true)));
  assert.ok(bez.min >= 8 && bez.max < 19, JSON.stringify(bez));
  assert.ok(sa.med >= 20, JSON.stringify(sa));
  assert.equal(odigraj('disk', () => null).zv, 0);
});

// Kao dijete: trči do lopte (sa svoje strane), okreni se prema praznom kutu gola i zalaj.
const nogometas = (zb, g) => {
  const { lopta: b, def, branko } = zb.run;
  const gz = def.c.z - def.l / 2;
  const kut = { x: def.c.x + (branko.x > def.c.x ? -1 : 1) * (def.gol / 2 - 0.7), z: gz };
  const uz = Math.hypot(b.x - g.pos.x, b.z - g.pos.z);
  if (g.pos.z < b.z - 0.6) zb._iza = false; // ispred lopte sam: prvo je obiđi
  if (!zb._iza) {
    const w = { x: b.x + (g.pos.x > b.x ? 1.7 : -1.7), z: b.z + 1.6 };
    if (g.pos.z > b.z + 1) zb._iza = true;
    else return w;
  }
  if (uz > 1.7) return { x: b.x, z: b.z + 0.8 };
  const kamo = Math.atan2(kut.x - b.x, kut.z - b.z);
  const krivo = Math.abs(Math.atan2(Math.sin(kamo - g.ry), Math.cos(kamo - g.ry)));
  if (b.z - gz < 9 && krivo < 0.3) zb.onBark();
  return { x: g.pos.x + Math.sin(kamo) * 3, z: g.pos.z + Math.cos(kamo) * 3 };
};
test('nogomet: napadač zabija, a lopta sama ne ulazi u gol', () => {
  const r = prosjek(() => odigraj('nogomet', nogometas), 3);
  assert.ok(r.med >= 6 && r.max < 30, JSON.stringify(r));
  assert.equal(odigraj('nogomet', () => null).rezultat, 0);
});

const berac = (zb, g) => {
  const r = zb.run;
  if (r.ose.some((o) => !o.kraj && Math.hypot(o.x - g.pos.x, o.z - g.pos.z) < 3)) zb.onBark();
  const jos = r.def.vrijeme - r.t;
  if (r.kos.length >= 7 || (jos < 3.5 && r.kos.length)) return { x: r.def.kaca.x, z: r.def.kaca.z - 1.5 };
  let naj = null;
  for (const p of r.padaju) {
    const t = Math.max(0, (p.y - 1) / p.v);
    const d = Math.hypot(p.x - g.pos.x, p.z - g.pos.z);
    if (d / 8 > t + 0.2) continue;
    if (!naj || t < naj.t) naj = { x: p.x, z: p.z, t };
  }
  return naj;
};
test('berba: vrijedan pas napuni kacu, a tko ne nosi u kacu nema ništa', () => {
  const r = prosjek(() => odigraj('berba', berac));
  assert.ok(r.min >= 15 && r.med >= 42 && r.med < 85, JSON.stringify(r));
  assert.equal(odigraj('berba', () => ZABAVA.berba.c).rezultat, 0);
});

const pozdravljac = (zb, g) => {
  const R = worlds.dilj.zabava.krtice.rupe;
  let naj = null;
  for (const [i, k] of zb.run.vani) {
    if (k.vrsta === 'jez') continue;
    const d = Math.hypot(R[i].x - g.pos.x, R[i].z - g.pos.z) - (k.vrsta === 'zlatna' ? 2 : 0);
    if (!naj || d < naj.d) naj = { ...R[i], d };
  }
  return naj;
};
test('krtice: brze šape dobiju zvjezdice, stajanje ne', () => {
  const r = prosjek(() => odigraj('krtice', pozdravljac));
  assert.ok(r.min >= 18 && r.med >= 40 && r.med < 80, JSON.stringify(r));
  assert.ok(odigraj('krtice', () => null).zv < 1);
});

test('rukavice: savršeno pamćenje 2–3 zvjezdice, igra se uvijek može završiti', () => {
  const rez = [];
  for (let n = 0; n < 12; n++) {
    const { game } = lazna('papuk');
    Object.assign(game.pos, ZABAVA.rukavice.c);
    const zb = new Zabava(game);
    zb.start('rukavice');
    zb.update(0.1);
    zb.update(0.1);
    const zna = new Map();
    let kraj = null;
    const k0 = zb.kraj.bind(zb);
    zb.kraj = (i, v, o) => { kraj = v; return k0(i, v, o); };
    for (let korak = 0; korak < 80 && zb.run; korak++) {
      const r = zb.run;
      const otv = (i) => { zb.otkopaj(i); zna.set(i, r.karte[i]); };
      const ost = r.karte.map((_, i) => i).filter((i) => !r.nadeni.has(i));
      if (!ost.length) { zb.update(0.5); continue; }
      const par = ost.find((i) => zna.has(i) && ost.some((j) => j !== i && zna.get(j) === zna.get(i)));
      const prvi = par ?? ost.find((i) => !zna.has(i));
      otv(prvi);
      const drugi = ost.find((i) => i !== prvi && zna.get(i) === r.karte[prvi]) ?? ost.find((i) => i !== prvi && !zna.has(i));
      otv(drugi);
      zb.update(0.5);
    }
    assert.ok(kraj != null && !zb.run);
    rez.push(L.zvjezdice(ZABAVA.rukavice, kraj));
  }
  assert.ok(rez.every((z) => z >= 2) && rez.some((z) => z === 3), rez.join());
  const { game } = lazna('papuk');
  Object.assign(game.pos, ZABAVA.rukavice.c);
  const zb = new Zabava(game);
  zb.start('rukavice');
  zb.update(0.1);
  assert.equal(zb.onSniff(), true);
  assert.equal(zb.run.v, 1);
  assert.equal(zb.run.modeli.size, 12);
  zb.update(0.1); for (let i = 0; i < 20; i++) zb.update(0.1);
  assert.equal(zb.run.modeli.size, 0);
  zb.dispose();
});

test('pecanje: tko vuče kad je riba mirna ulovi svaku, tko lupa bez gledanja ili ne dira ne ulovi', () => {
  const ishod = (riba, pritisni) => {
    const s = L.novaBorba(riba);
    let t = 0;
    for (let i = 0; i < 1800; i++) {
      t += 1 / 30;
      const o = L.korakBorbe(s, 1 / 30, pritisni(s, i));
      if (o) return { o, t };
    }
    return { o: 'istek', t };
  };
  // klinac: pritisne dva i pol puta u sekundi, a na promjenu natpisa reagira nakon 0,4 s
  const klinac = (s, i) => i % 12 === 0 && (s.vuci ? s.f > 0.4 : s.f < 0.4);
  for (const riba of S.RIBE) {
    const r = Array.from({ length: 40 }, () => ishod(riba, klinac));
    assert.ok(r.filter((x) => x.o === 'ulov').length >= 36, `${riba.ime}: ${r.filter((x) => x.o === 'ulov').length}/40`);
    assert.ok(r.reduce((z, x) => z + x.t, 0) / r.length < 20, `${riba.ime} ne traje predugo`);
    assert.equal(ishod(riba, () => false).o, 'pobjegla');
  }
  const lupa = Array.from({ length: 60 }, () => ishod(S.RIBE[8], () => true).o).filter((o) => o === 'ulov').length;
  assert.ok(lupa < 12, `samo lupa: ${lupa}/60`);
});

test('pas pri pecanju stoji na daskama, a ne u njima', () => {
  const w = worlds.poloj;
  const p = ZABAVA.pecanje.start;
  assert.ok(Math.abs(supportAt(w.colliders, p.x, p.z + 0.8, 0) - 0.2) < 1e-6);
  assert.ok(!w.isWater(p.x, p.z + 0.8));
});

test('pecanje u igri: plovak, trzaj, ulov, knjiga i zvjezdica nakon tri vrste', () => {
  const { game } = lazna('poloj');
  const zb = new Zabava(game);
  zb.start('pecanje');
  for (let i = 0; i < 60000 && !game.progress.flags.zb_pecanje; i++) {
    game.time += 1 / 30;
    const r = zb.run;
    if (r.faza === 'grize') zb.interactions()[0].run();
    if (r.faza === 'borba') { if (r.borba.vuci && i % 10 === 0) { if (i % 20) game.keys.add('Space'); else zb.interactions()[0].run(); } else game.keys.delete('Space'); }
    zb.update(1 / 30);
  }
  assert.ok(game.progress.flags.zb_pecanje);
  assert.ok(zb.drzi);
  game.keys.add('KeyW');
  for (let i = 0; i < 15; i++) zb.update(1 / 30);
  assert.ok(!zb.run, 'kretanje prekida pecanje');
  assert.equal(L.knjigaRiba(game.progress).filter((r) => r.n).length >= 3, true);
});

test('ploče: isti raspored kod svih, prave boje uvijek ima i stigne se do nje', () => {
  let najdalje = 0;
  for (let n = 0; n < 60; n++) for (let r = 0; r < 8; r++) {
    const a = L.plocaRaspored(n, r);
    assert.deepEqual(a, L.plocaRaspored(n, r));
    const prave = a.boje.map((b, i) => (b === a.cilj ? L.plocaSredina(i) : null)).filter(Boolean);
    assert.ok(prave.length >= 4);
    for (let i = 0; i < 36; i++) {
      const p = L.plocaSredina(i);
      assert.equal(L.plocaNa(p.x, p.z), i);
      const d = Math.min(...prave.map((q) => Math.hypot(q.x - p.x, q.z - p.z))) - 0.9;
      najdalje = Math.max(najdalje, d / (TRK * (L.PLOCE.boja[r] / 1000 - 0.45)));
    }
  }
  assert.ok(najdalje < 1, `najgori slučaj traži ${najdalje.toFixed(2)} brzine trka`);
  const zbroj = L.PLOCE.cekanje + L.PLOCE.boja.reduce((a, b) => a + b + L.PLOCE.pad + L.PLOCE.stanka, 0);
  assert.ok(zbroj < L.PLOCE.krug);
});

test('ploče u igri: tko prati boju preživi svih osam, tko stoji ispadne; čopor vidi pobjednika', () => {
  for (const prati of [true, false]) {
    const { game, nagrade, poslano } = lazna('brod');
    const zb = new Zabava(game);
    game.pos.x = ZABAVA.ploce.c.x + 1;
    game.pos.z = ZABAVA.ploce.c.z + 1;
    zb.primiObj('zp:p2', { r: 1000, k: 3, z: 0, n: 'Ana' });
    const t0 = 1000 * L.PLOCE.krug;
    for (let t = 0; t < L.PLOCE.krug - 100; t += 33) {
      const K = L.plocaKrug(t0 + t);
      if (prati && K.faza === 'boja') {
        const R = L.plocaRaspored(K.n, K.runda);
        const c = R.boje.map((b, i) => (b === R.cilj ? L.plocaSredina(i) : null)).filter(Boolean).sort((a, b) => Math.hypot(a.x - game.pos.x, a.z - game.pos.z) - Math.hypot(b.x - game.pos.x, b.z - game.pos.z))[0];
        trci(game, c, 0.033);
      }
      zb.tickPloce(0.033, t0 + t);
    }
    if (prati) {
      assert.equal(game.progress.zabava.ploce.best, 8);
      assert.ok(game.progress.flags.zb_ploce);
      assert.ok(nagrade.some((n) => n.title === 'Pobjeda u čoporu!'));
      assert.equal(poslano.at(-1).s.k, 8);
    } else assert.ok((game.progress.zabava?.ploce?.best || 0) < 8);
    assert.ok(!zb.run);
  }
});

test('zvjezdice, rekord, igra dana i popis za dnevnik', () => {
  const { game, nagrade } = lazna('ramarin');
  const zb = new Zabava(game);
  zb.sve.dan = L.danas();
  assert.equal(zb.kraj('nogomet', 6, 'x'), 2);
  assert.equal(zb.kraj('nogomet', 4, 'x'), 1);
  assert.deepEqual(game.progress.zabava.nogomet, { w: 2, best: 6, m: 2 });
  assert.ok(nagrade[0].bones > nagrade[1].bones, 'nova zvjezdica nosi više od ponavljanja');
  assert.equal(new Set(Array.from({ length: 7 }, (_, i) => L.igraDana(`2026-12-${20 + i}`))).size, 7);
  const p = L.popisZabave(game.progress);
  assert.equal(p.length, ZABAVA_IDS.length);
  assert.equal(p.filter((x) => x.dana).length, 1);
  assert.equal(L.popisZabave({}).reduce((n, x) => n + x.m, 0), 0);
});

test('„Prvak svih igara” vodi do igre u kojoj još fali zvjezdica i samo u otkrivene krajeve', () => {
  assert.equal(ZABAVA_QUESTS.find((q) => q.id === 'zb_q_prvak').steps[0].cilj, 'igra');
  const u = { x: 33, z: 28 };
  assert.equal(L.sljedecaIgra({}, 'brod', u).x, ZABAVA.ploce.start.x);
  const s = { ploce: { m: 3 }, disk: { m: 1 }, nogomet: { m: 2 }, pecanje: { m: 1 } };
  assert.match(L.sljedecaIgra(s, 'brod', u, (r) => ['brod', 'poloj'].includes(r)).label, /Leteći disk \(1\/3/);
  s.disk.m = 3;
  const dalje = L.sljedecaIgra(s, 'brod', u, (r) => ['brod', 'poloj', 'ramarin'].includes(r));
  assert.equal(dalje.region, 'poloj');
  assert.equal(L.sljedecaIgra(Object.fromEntries(ZABAVA_IDS.map((id) => [id, { m: 3 }])), 'brod', u), null);
});
