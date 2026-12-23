// Papuk: zimska regija sa stazama, skakaonicom, Ledenom arenom, Zimskim igrama i Ledenom špiljom.
// Provjerava da je teren u granicama servera, da bot spusti svaku stazu bez promašenih vratašca
// unutar vremena za medalju, da skok i klizanje daju medalje, da Zimske igre isto računaju
// poredak kod svih pasa i da se Ledena špilja može riješiti sam (slab pas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const T = await js('papuk-teren.js');
const F = await js('zima-fizika.js');
const S = await js('papuk-sadrzaj.js');
const { Tamnica } = await js('tamnica.js');
const { TAMNICE_SPECS } = await js('razine.js');
const { toplaRjesenja } = await js('ledena.js');
const { REGIONS } = await js('hostcore.js');
const { ALL_QUESTS, NPC_BY_ID, ITEMS, ACHIEVEMENTS, FAST_TRAVEL, REGION_INFO } = await js('content.js');

test('teren Papuka: ispod visine koju server dopušta, tlo isto kao mreža', () => {
  let max = -Infinity;
  for (let x = T.PAPUK_BOUNDS.minX; x <= T.PAPUK_BOUNDS.maxX; x += 2) {
    for (let z = T.PAPUK_BOUNDS.minZ; z <= T.PAPUK_BOUNDS.maxZ; z += 2) {
      const h = T.papukTlo(x, z);
      assert.ok(Number.isFinite(h), `tlo ${x},${z}`);
      max = Math.max(max, h);
    }
  }
  assert.ok(max < 38, `najviša točka ${max.toFixed(1)} m (server reže y iznad 40)`);
  // izvan skakaonice tlo je točno ono što se vidi (mreža)
  for (const [x, z] of [[0, 100], [-62, -110], [96, -92], [-104, 82], [30, 0]]) {
    assert.ok(Math.abs(T.papukTlo(x, z) - T.tloMreze(x, z)) < 1e-6, `${x},${z}`);
  }
  assert.equal(worlds.papuk.groundHeight(0, 0), T.papukTlo(0, 0));
});

// bot vozi sanjke kroz vratašca prema cilju
function vozi(p, brzina, dt = 1 / 60) {
  const gates = T.vratasca(p);
  const cilj = T.ciljPiste(p);
  let x = p.pts[0][0];
  let z = p.pts[0][1] - 3.5;
  const s = { v: 0, h: 0 };
  const targets = [...gates.map((g) => ({ x: g.x, z: g.z })), { x: cilj.x, z: cilj.z + 2 }];
  let gi = 0;
  let t = 0;
  let miss = 0;
  while (t < 200) {
    const tg = targets[Math.min(gi, targets.length - 1)];
    let dx = tg.x - x;
    let dz = tg.z - z;
    const L = Math.hypot(dx, dz);
    dx /= L;
    dz /= L;
    const r = F.korakSanjki(s, x, z, { x: dx, z: dz }, dt, T.papukTlo, brzina);
    const pz = z;
    x += r.vx * dt;
    z += r.vz * dt;
    t += dt;
    if (gi < gates.length && pz < gates[gi].z && z >= gates[gi].z) {
      if (Math.abs(x - gates[gi].x) > gates[gi].w / 2) miss++;
      gi++;
    }
    if (pz < cilj.z && z >= cilj.z) return { t, miss };
    if (s.v < 0.01 && t > 5) return { t: Infinity, miss };
  }
  return { t: Infinity, miss };
}

test('svaka staza: bot prolazi sva vratašca, običan pas srebro, brz pas zlato', () => {
  for (const p of T.PISTE) {
    const d = S.ZIMSKI_SPORTOVI[p.id];
    assert.ok(d, `nema sporta ${p.id}`);
    const obican = vozi(p, 1);
    assert.equal(obican.miss, 0, `${p.id}: promašena vratašca`);
    assert.ok(obican.t <= d.times[1], `${p.id}: ${obican.t.toFixed(1)} s nije srebro (${d.times[1]})`);
    assert.ok(obican.t > d.times[2], `${p.id}: zlato prelako (${obican.t.toFixed(1)} s)`);
    const brz = vozi(p, 1.3);
    assert.equal(brz.miss, 0);
    assert.ok(brz.t <= d.times[2], `${p.id}: brz pas ${brz.t.toFixed(1)} s nije zlato (${d.times[2]})`);
    // pista se spušta (start je više od cilja) i ne izlazi iz svijeta
    assert.ok(T.papukTlo(...p.pts[0]) > T.papukTlo(...p.pts.at(-1)) + 5, `${p.id} nije nizbrdo`);
    for (const [x, z] of p.pts) assert.ok(x > T.PAPUK_BOUNDS.minX && x < T.PAPUK_BOUNDS.maxX && z > T.PAPUK_BOUNDS.minZ && z < T.PAPUK_BOUNDS.maxZ);
  }
});

function skok(brzina, naVrijeme, drzi, dt = 1 / 60) {
  const K = T.SKOK;
  let x = K.x;
  let z = K.zVrh - 2.5;
  let y = T.papukTlo(x, z);
  const s = { v: 0, h: 0 };
  let vy = 0;
  let air = false;
  for (let t = 0; t < 30; t += dt) {
    if (!air) {
      const r = F.korakSanjki(s, x, z, { x: 0, z: 1 }, dt, T.papukTlo, brzina);
      const pz = z;
      z += r.vz * dt;
      x += r.vx * dt;
      if (pz < K.zPrag && z >= K.zPrag) {
        air = true;
        vy = F.odskok(s.v, naVrijeme, brzina);
        y = T.papukTlo(x, z);
      }
    } else {
      z += s.v * dt;
      vy -= (drzi ? F.LET_G.drzi : F.LET_G.pusti) * dt;
      y += vy * dt;
      if (y <= T.papukTlo(x, z)) return z - K.zPrag;
    }
  }
  return 0;
}

test('skakaonica: odskok na vrijeme leti dalje, običan pas dobije medalju', () => {
  const d = S.ZIMSKI_SPORTOVI.skok;
  const dobar = skok(1, true, true);
  const kasno = skok(1, false, true);
  assert.ok(dobar > kasno + 2, `odskok na vrijeme ${dobar.toFixed(1)} m, bez ${kasno.toFixed(1)} m`);
  assert.ok(S.medalZaRezultat(d, dobar) >= 0, `običan pas ${dobar.toFixed(1)} m bez medalje`);
  assert.equal(S.medalZaRezultat(d, skok(1.3, true, true)), 2, 'jak pas mora moći do zlata');
  assert.ok(T.SKOK.hVrh < 38);
});

test('Ledena arena: zvjezdice su na ledu, svaka daleko od prethodne i iste za isti krug', () => {
  const a = F.zvjezdice(42, S.ZVJEZDICE);
  const b = F.zvjezdice(42, S.ZVJEZDICE);
  assert.deepEqual(a, b);
  assert.equal(a.length, S.ZVJEZDICE);
  for (const p of a) assert.ok(T.naLedu(p.x, p.z), `zvjezdica ${p.x},${p.z} nije na ledu`);
  for (let i = 1; i < a.length; i++) assert.ok(Math.hypot(a[i].x - a[i - 1].x, a[i].z - a[i - 1].z) >= 9 - 1e-9, 'sljedeća zvjezdica je preblizu');
  // led klizi: bez ulaza pas sporo staje, ali staje
  const s = { vx: 6, vz: 0 };
  let n = 0;
  while (Math.hypot(s.vx, s.vz) > 0.05 && n < 2000) {
    F.korakLeda(s, null, 1 / 60);
    n++;
  }
  assert.ok(n > 60 && n < 2000, `zaustavljanje na ledu: ${n} koraka`);
});

test('Zimske igre: raspored iz sata i poredak isti kod svih', () => {
  const t0 = 1_800_000_000_000 - (1_800_000_000_000 % S.IGRE.krug);
  assert.equal(S.igreKrug(t0).faza, 'prijave');
  assert.equal(S.igreKrug(t0 + S.IGRE.prijaveDo + 1).faza, 'priprema');
  assert.equal(S.igreKrug(t0 + S.IGRE.start + 1).faza, 'utrka');
  assert.equal(S.igreKrug(t0 + S.IGRE.kraj + 1).faza, 'rezultati');
  assert.notEqual(S.igreKrug(t0).e, S.igreKrug(t0 + S.IGRE.krug).e, 'svaki krug druga disciplina');
  for (const e of S.IGRE.discipline) assert.ok(S.ZIMSKI_SPORTOVI[e], e);
  const sud = [
    { id: 'a', name: 'Roxy', st: 'f', v: 22.4 },
    { id: 'b', name: 'Mo', st: 'f', v: 20.1 },
    { id: 'c', name: 'Koda', st: 'p' },
    { id: 'd', name: 'Balto', st: 'f', v: 20.1 },
  ];
  assert.deepEqual(S.poredak(S.ZIMSKI_SPORTOVI.zelena, sud).map((s) => s.id), ['d', 'b', 'a']);
  assert.deepEqual(S.poredak(S.ZIMSKI_SPORTOVI.skok, sud).map((s) => s.id), ['a', 'd', 'b']);
  // isti rezultat bez obzira na redoslijed poruka
  assert.deepEqual(S.poredak(S.ZIMSKI_SPORTOVI.zelena, [...sud].reverse()).map((s) => s.id), ['d', 'b', 'a']);
});

test('questovi Papuka: likovi, upute, nagrade i postignuća postoje', () => {
  const qs = ALL_QUESTS.filter((q) => q.region === 'papuk' || S.PAPUK_QUESTS.includes(q));
  assert.ok(qs.length >= 12, `samo ${qs.length} questova`);
  for (const q of qs) {
    assert.ok(NPC_BY_ID[q.giver], `${q.id}: nema lika ${q.giver}`);
    q.steps.forEach((s, i) => {
      assert.ok(s.how, `${q.id}#${i}: korak nema uputu „Kako”`);
      if (s.type === 'talk') assert.ok(NPC_BY_ID[s.npc || q.giver], `${q.id}#${i}: nema lika ${s.npc}`);
    });
    if (q.reward?.item) assert.ok(ITEMS[q.reward.item], `${q.id}: nema predmeta ${q.reward.item}`);
  }
  for (const a of S.PAPUK_ACHIEVEMENTS) assert.ok(ACHIEVEMENTS.some((x) => x.id === a.id));
  for (const id of Object.keys(S.PAPUK_ITEMS)) assert.ok(ITEMS[id], id);
  assert.ok(REGION_INFO.papuk && REGION_INFO.ledena);
  assert.ok(FAST_TRAVEL.some((f) => f.region === 'papuk'));
});

test('Papuk i Ledena špilja su u svim popisima regija', () => {
  assert.ok(REGIONS.includes('papuk') && REGIONS.includes('ledena'), 'hostcore REGIONS');
  const worker = readFileSync(new URL('../cloudflare/src/worker.js', import.meta.url), 'utf8');
  assert.match(worker, /'ledena', 'dilj', 'papuk'/);
  const game = readFileSync(new URL('../public/js/game.js', import.meta.url), 'utf8');
  assert.match(game, /const REGIONS = \[[^\]]*'ledena'[^\]]*'papuk'/);
  const main = readFileSync(new URL('../public/js/main.js', import.meta.url), 'utf8');
  assert.match(main, /papuk: papukWorld/);
  assert.ok(worlds.papuk.hilly && worlds.papuk.id === 'papuk');
});

// ------------------------------------------------------------------ Ledena špilja
function lazniPas(id, attrs = {}) {
  const flags = {};
  const toasts = [];
  const game = {
    worlds,
    region: id,
    net: { on() {}, send() {} },
    netHandlers: [],
    ui: { toast: (t) => toasts.push(t), openDialogue() {}, closeDialogue() {}, addChat() {} },
    effects: { burst() {}, confetti() {}, dust() {}, ring() {} },
    audio: {},
    pos: new THREE.Vector3(0, 0, 17),
    vel: new THREE.Vector3(),
    remotes: new Map(),
    time: 0,
    grounded: true,
    moveDir: null,
    anim: 'walk',
    attrTotal: (a) => attrs[a] ?? 3,
    setFlag: (f) => (flags[f] = true),
    progress: { flags, quests: {} },
    getStats: () => ({ bones: 1, xp: 1 }),
    addXp() {},
    addEquipment() {},
    unlock() {},
    updateHud() {},
    saveSoon() {},
    playerName: 'test',
  };
  const spec = TAMNICE_SPECS.find((s) => s.id === id);
  const t = new Tamnica(game, spec);
  t.onEnter();
  const tick = (n = 1, dt = 0.05) => {
    for (let i = 0; i < n; i++) {
      game.time += dt;
      t.update(dt);
    }
  };
  const push = (cid, dx, dz, max = 2000) => {
    const c = t.crates[cid];
    let last = null;
    for (let i = 0; i < max; i++) {
      const hs = c.size / 2;
      game.pos.set(c.col.cx - dx * (hs + 0.5), c.y, c.col.cz - dz * (hs + 0.5));
      game.moveDir = { x: dx, z: dz };
      tick(1);
      const now = `${c.col.cx.toFixed(3)},${c.col.cz.toFixed(3)}`;
      if (now === last) break;
      last = now;
    }
    game.moveDir = null;
    return { x: c.col.cx, z: c.col.cz };
  };
  const stand = (x, z, n = 30) => {
    game.pos.set(x, worlds[id].groundHeight(x, z), z);
    tick(n);
  };
  return { t, game, tick, push, stand, flags };
}

test('Ledena špilja: blokovi, svirale, topli izvori i slap (sam pas, slab)', () => {
  const { t, push, stand, flags, game } = lazniPas('ledena', { snaga: 3, pamet: 3 });
  // 1) dva bloka leda na ploče (-5,-9) i (5,-9)
  let a = push('B1', 0, -1, 1);
  for (let i = 0; i < 2000 && a.z > -9; i++) a = push('B1', 0, -1, 1);
  assert.ok(Math.abs(a.z - -9) < 0.7 && Math.abs(a.x - -5) < 0.7, `B1 ${a.x},${a.z}`);
  let b = push('B2', -1, 0, 1);
  for (let i = 0; i < 400 && b.x > 5; i++) b = push('B2', -1, 0, 1);
  for (let i = 0; i < 2000 && b.z > -9; i++) b = push('B2', 0, -1, 1);
  stand(0, -6);
  assert.ok(t.plate('p1') && t.plate('p2'), `ploče B1=${a.x},${a.z} B2=${b.x},${b.z}`);
  stand(0, -6, 40);
  assert.ok(t.gateOpen('g1'), 'ledeni zid 1 se nije otopio');
  // 2) svirale od najduže do najkraće
  const q = t.seqs.svirale;
  const red = [...q.items].sort((x, y) => y.h - x.h);
  for (const it of red) {
    stand(it.x, it.z + 1, 2);
    t.onBark();
  }
  stand(0, -38);
  assert.ok(t.gateOpen('g2'), 'svirale nisu otvorile zid');
  // 3) topli izvori
  stand(0, -48);
  const st = Object.fromEntries(['t1', 't2', 't3', 't4'].map((id) => [id, t.sw(id)]));
  for (const id of toplaRjesenja(st)) t.pressSwitch(t.switches[id]);
  stand(0, -60, 40);
  assert.ok(t.gateOpen('g3'), 'izvori nisu otopili zid');
  // 4) stepenice do vrha slapa: blok leda uz slap, gruda ispred njega
  let k = push('blok', 1, 0, 1);
  for (let i = 0; i < 4000 && k.x < 0; i++) k = push('blok', 1, 0, 1);
  k = push('blok', 0, -1, 6000);
  let g = push('gruda', -1, 0, 1);
  for (let i = 0; i < 400 && g.x > 0; i++) g = push('gruda', -1, 0, 1);
  g = push('gruda', 0, -1, 3000);
  assert.ok(Math.abs(k.z - (-86 + 0.7)) < 0.15, `blok je stao na z=${k.z}`);
  assert.ok(g.z > k.z && g.z - k.z < 1.5, `gruda ${g.x},${g.z}`);
  const stube = [0, t.crates.gruda.h, t.crates.blok.h, 2.5];
  for (let i = 1; i < stube.length; i++) assert.ok(stube[i] - stube[i - 1] <= 1.0, `stuba ${i} je previsoka`);
  game.pos.set(0, 2.5, -89);
  t.openChest();
  for (const f of ['led_usao', 'led_g1', 'led_g2', 'led_g3', 'led_skrinja']) assert.ok(flags[f], `nema zastavice ${f}`);
  t.dispose();
});

test('sanjke: kočnica (drži Skok) brzo uspori, šuljanje drži sanjke sporima, jako brz pas ne promaši vratašca', () => {
  const ravno = () => 0;
  const nizbrdo = (x, z) => -z * 0.3;
  // kočnica na ravnom: s 15 m/s do stajanja za manje od 2 s
  const s = { v: 15, h: 0 };
  let t = 0;
  while (s.v > 0 && t < 5) {
    F.korakSanjki(s, 0, 0, null, 1 / 60, ravno, 1, { koci: true });
    t += 1 / 60;
  }
  assert.ok(t < 2, `kočenje traje ${t.toFixed(2)} s`);
  // šuljanje nizbrdo: nikad brže od SANJKE.polako
  const p = { v: 0, h: 0 };
  let z = 0;
  for (let i = 0; i < 600; i++) {
    const r = F.korakSanjki(p, 0, z, { x: 0, z: 1 }, 1 / 60, nizbrdo, 3.4, { polako: true });
    z += r.vz / 60;
    assert.ok(p.v <= F.SANJKE.polako + 1e-9, `šuljanje ${p.v.toFixed(2)} m/s`);
  }
  // dev lik (brzina 3.4) ide brže od običnog psa, ali ne preko granice i bez promašenih vratašca
  for (const pista of T.PISTE) assert.equal(vozi(pista, 3.4).miss, 0, `${pista.id}: brz pas promašuje vratašca`);
  // led: šuljanje ograniči klizanje
  const l = { vx: 0, vz: 0 };
  for (let i = 0; i < 600; i++) F.korakLeda(l, { x: 1, z: 0 }, 1 / 60, 3.4, { polako: true });
  assert.ok(Math.hypot(l.vx, l.vz) <= F.LED_FIZ.polako + 1e-9);
});

test('nijedna kutija u svijetu nije izvrnuta (izvrnuta se crta kao crna mrlja na tlu)', () => {
  for (const [kraj, w] of Object.entries(worlds)) w.root?.traverse((o) => {
    const g = o.geometry?.parameters;
    if (o.isMesh && g) for (const k of ['width', 'height', 'depth']) assert.ok(!(g[k] < 0), `${kraj}: kutija na ${o.position.toArray()} ima ${k} ${g[k]}`);
  });
});
