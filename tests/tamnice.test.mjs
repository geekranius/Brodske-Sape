// Nove tamnice (Stara ložionica, Marsonija, Ribnjaci Jelas): svaka zagonetka se može riješiti
// i sam pas je može proći. Test gradi svjetove kao igra, a pas je „lažan”: stoji gdje mu kažemo
// i gura u smjeru koji mu zadamo. Provjerava i da mehanizmi ne stoje u zidu ni jedni na drugima.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const { Tamnica } = await js('tamnica.js');
const { TAMNICE_SPECS } = await js('razine.js');
const { valveSolution } = await js('loznica.js');
const { blockedAt } = await js('physics.js');
const { ALL_QUESTS, NPC_BY_ID, ITEMS, ACHIEVEMENTS } = await js('content.js');
const { NPC_R } = await js('razmak.js');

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
  // pas stane iza tereta i gura ga u smjeru (dx, dz) dok ne stane (cilj ili prepreka)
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
  const pressUntil = (sid, v) => {
    for (let i = 0; i < 12 && t.sw(sid) !== v; i++) t.pressSwitch(t.switches[sid]);
    assert.equal(t.sw(sid), v, `${sid} ne ide na ${v}`);
  };
  return { t, game, tick, push, stand, pressUntil, flags, toasts };
}

const blizu = (a, b, eps = 0.06) => Math.abs(a - b) < eps;

test('Stara ložionica: vagonet, okretnica, ventili, lokomotiva i škrinja (sam pas, slab)', () => {
  const { t, game, push, stand, pressUntil, flags } = lazniPas('loznica', { snaga: 3 });
  // 1) vagonet na desnu vagu, pas na lijevu
  const v1 = push('V1', 0, -1);
  assert.ok(blizu(v1.z, -8), `V1 je stao na z=${v1.z}`);
  stand(-5, -8);
  assert.ok(t.gateOpen('g1'), 'rešetka 1 se nije otvorila');
  // 2) okretnica: vagonet na krug, poluga, pa na vagu desno
  const v2 = push('V2', 0, -1);
  assert.ok(blizu(v2.z, -28), `V2 je stao na z=${v2.z}`);
  const prije = push('V2', 1, 0, 20);
  assert.ok(blizu(prije.x, -6), 'vagonet ne smije ići bočno prije okretanja');
  stand(-10, -21);
  t.pressSwitch(t.switches.L1);
  assert.equal(t.crates.V2.axis, 'x');
  const v2b = push('V2', 1, 0);
  assert.ok(blizu(v2b.x, 6), `V2 je stao na x=${v2b.x}`);
  stand(0, -30);
  assert.ok(t.gateOpen('g2'), 'rešetka 2 se nije otvorila');
  // 3) ventili: rješenje s manometra
  stand(0, -46);
  const sol = valveSolution(Object.fromEntries(['v1', 'v2', 'v3', 'v4'].map((id) => [id, t.sw(id)])));
  assert.ok(sol.length >= 1, 'ventili ne smiju biti već riješeni');
  for (const id of sol) t.pressSwitch(t.switches[id]);
  stand(0, -46);
  assert.ok(t.gateOpen('g3'), 'rešetka 3 se nije otvorila');
  // 4) težak ugljen (slab pas gura polako, ali stigne), vatra, zviždaljka
  const k = push('K', 0, -1, 4000);
  assert.ok(Math.abs(k.z - -78) < 0.95, `ugljen je stao na z=${k.z}`);
  stand(0, -72);
  assert.ok(t.gateOpen('vatra'), 'vatra se nije upalila');
  stand(-3.2, -69);
  t.onBark();
  stand(0, -80);
  assert.ok(t.gateOpen('g4'), 'vrata spremišta se nisu otvorila');
  // 5) škrinja
  stand(0, -90);
  t.openChest(true, true, 'test');
  assert.ok(t.st.ch);
  for (const f of ['loz_usao', 'loz_g1', 'loz_g2', 'loz_g3', 'loz_g4', 'loz_skrinja']) assert.ok(flags[f], `nema zastavice ${f}`);
  assert.ok(game.progress.tamnice.loznica.firstDone);
  t.dispose();
});

test('Marsonija: mozaik, klizni blokovi, rimski brojevi, kipovi i riznica', () => {
  const { t, push, stand, pressUntil, flags } = lazniPas('marsonija');
  for (const id of ['t0', 't1', 't2', 't3']) pressUntil(id, 0);
  stand(0, 5);
  assert.ok(t.gateOpen('g1'), 'mozaik nije otvorio vrata');
  // blok 1: lijevo, pa prema jugu do ploče (-9, -36)
  let b = push('B1', -1, 0, 1);
  for (let i = 0; i < 400 && b.x > -8; i++) b = push('B1', -1, 0, 1);
  assert.ok(b.x <= -7.9, `B1 x=${b.x}`);
  for (let i = 0; i < 2000 && b.z > -36; i++) b = push('B1', 0, -1, 1);
  // blok 2: desno, pa prema sjeveru do ploče (9, -18.5)
  let c = push('B2', 1, 0, 1);
  for (let i = 0; i < 400 && c.x < 8; i++) c = push('B2', 1, 0, 1);
  for (let i = 0; i < 2000 && c.z < -18.5; i++) c = push('B2', 0, 1, 1);
  stand(0, -20);
  assert.ok(t.plate('m1') && t.plate('m2'), `ploče: ${t.plate('m1')} ${t.plate('m2')} B1=${b.x},${b.z} B2=${c.x},${c.z}`);
  stand(0, -20, 40);
  assert.ok(t.gateOpen('g2'), 'terme nisu otvorile vrata');
  // rimski brojevi redom (ploče su razbacane)
  const q = t.seqs.brojevi;
  for (const label of ['I', 'II', 'III', 'IV', 'V']) {
    const it = q.items.find((x) => x.label === label);
    stand(0, -52, 2);
    stand(it.x, it.z, 4);
  }
  stand(0, -60);
  assert.ok(t.gateOpen('g3'), 'miljokaz nije otvorio vrata');
  // kipovi gledaju u fontanu
  pressUntil('k_vuk', 3);
  pressUntil('k_orao', 1);
  pressUntil('k_pas', 0);
  stand(0, -66);
  assert.ok(t.gateOpen('g4'), 'kipovi nisu otvorili riznicu');
  stand(0, -92);
  t.openChest(true, true, 'test');
  for (const f of ['mar_usao', 'mar_g1', 'mar_g2', 'mar_g3', 'mar_g4', 'mar_skrinja']) assert.ok(flags[f], `nema zastavice ${f}`);
  t.dispose();
});

test('Marsonija: kriv rimski broj vraća na početak', () => {
  const { t, stand } = lazniPas('marsonija');
  const q = t.seqs.brojevi;
  const ii = q.items.find((x) => x.label === 'II');
  stand(ii.x, ii.z, 4);
  assert.equal(t.st.seq.brojevi, 0);
  t.dispose();
});

test('Ribnjaci Jelas: ustave, tiha kolonija, brojanje i promatračnica', () => {
  const { t, game, push, stand, pressUntil, flags, toasts } = lazniPas('jelas', { snaga: 3 });
  assert.ok(!t.gateOpen('g1'));
  pressUntil('dotok', 0);
  pressUntil('odvod', 1);
  pressUntil('susjed', 0);
  stand(0, -5);
  assert.ok(t.gateOpen('g1'), 'voda nije otišla');
  // trk kroz koloniju preplaši ptice
  game.anim = 'run';
  stand(0, -25, 2);
  assert.ok(t.scared > 0, 'trk mora preplašiti čaplje');
  assert.ok(toasts.some((x) => /poletjele/.test(x.title)));
  stand(0, -10, 80); // pričekaj da se ptice vrate
  game.anim = 'walk';
  stand(0, -25, 4);
  stand(0, -46, 4);
  assert.ok(flags.jel_tiho);
  // krivi broj ne otvara, točan otvara
  t.pressSwitch(t.switches.javi);
  stand(0, -55, 30);
  assert.ok(!t.gateOpen('g3'));
  pressUntil('broj', t.herons.n);
  t.pressSwitch(t.switches.javi);
  stand(0, -55, 30);
  assert.ok(t.gateOpen('g3'), 'točan broj nije otvorio vrata');
  // stepenice do promatračnice: visoki sanduk uz platformu, bala uz njega
  let a = push('visoki', 1, 0, 1);
  for (let i = 0; i < 3000 && a.x < 0; i++) a = push('visoki', 1, 0, 1);
  a = push('visoki', 0, -1, 4000);
  let b = push('bala', -1, 0, 1);
  for (let i = 0; i < 400 && b.x > 0; i++) b = push('bala', -1, 0, 1);
  b = push('bala', 0, -1, 2000);
  const W = worlds.jelas;
  assert.ok(Math.abs(a.z - -80.8) < 0.1 && Math.abs(a.x) < 0.1, `visoki sanduk ${a.x},${a.z}`);
  assert.ok(Math.abs(b.z - -79.45) < 0.15 && Math.abs(b.x) < 0.15, `bala ${b.x},${b.z}`);
  // svaka stuba je dovoljno niska za običan skok (≤ 1,0 m)
  const stube = [0, t.crates.bala.h, t.crates.visoki.h, W.groundHeight(0, -85)];
  for (let i = 1; i < stube.length; i++) assert.ok(stube[i] - stube[i - 1] <= 1.0, `stuba ${i} je previsoka`);
  game.pos.set(0, W.groundHeight(0, -85), -84.5);
  t.openChest(true, true, 'test');
  assert.ok(flags.jel_skrinja);
  t.dispose();
});

test('mehanizmi tamnica ne stoje u zidu ni jedni na drugima', () => {
  const lose = [];
  for (const s of TAMNICE_SPECS) {
    const w = worlds[s.id];
    const stvari = [];
    const add = (kind, id, x, z, r, solid = true) => stvari.push({ kind, id, x, z, r, solid });
    for (const p of s.plates || []) add('ploča', p.id, p.x, p.z, 1.05, false);
    for (const c of s.crates || []) add('teret', c.id, c.x, c.z, c.size * 0.71);
    for (const sw of s.switches || []) add('sklopka', sw.id, sw.x, sw.z, sw.kind === 'tile' ? (sw.size || 2.4) * 0.5 : sw.kind === 'turntable' ? 1.5 : sw.r || 0.45, !['tile', 'turntable'].includes(sw.kind));
    for (const q of s.seqs || []) for (const it of q.items) add('redoslijed', `${q.id}:${it.label || it.name}`, it.x, it.z, q.by === 'step' ? 1 : 0.55, q.by !== 'step');
    for (const r of s.readables || []) add('natpis', r.title, r.x, r.z, 0.85);
    for (const r of s.resets || []) add('kamen povratka', '↺', r.x, r.z, 0.55);
    add('škrinja', 'škrinja', s.chest.x, s.chest.z, 1);
    add('izlaz', 'izlaz', s.exit.x, s.exit.z, 1.1, false);
    add('dolazak', 'spawn', s.spawn.x, s.spawn.z, 0.45, false);
    for (const n of Object.values(NPC_BY_ID).filter((n) => n.region === s.id)) add('lik', n.id, n.x, n.z, NPC_R[n.kind] || 0.45);
    // u zidu? (sudari svijeta bez mehanizama, koje Tamnica tek dodaje)
    for (const e of stvari) {
      const gy = w.groundHeight(e.x, e.z);
      const ignore = (c) => c.kind === 'crate';
      const c = blockedAt(w.colliders.filter((o) => !ignore(o)), e.x, e.z, Math.min(e.r, 0.6), gy);
      if (c && e.kind !== 'škrinja') lose.push(`[${s.id}] ${e.kind} ${e.id} (${e.x}, ${e.z}) je u zidu oko (${c.cx.toFixed(1)}, ${c.cz.toFixed(1)})`);
      if (e.x < -11.4 || e.x > 11.4 || e.z > s.zMax - 1 || e.z < s.zMin + 1) lose.push(`[${s.id}] ${e.kind} ${e.id} je izvan dvorane`);
    }
    for (let i = 0; i < stvari.length; i++) {
      for (let j = i + 1; j < stvari.length; j++) {
        const a = stvari[i];
        const b = stvari[j];
        if (!a.solid && !b.solid) continue;
        // teret smije početi blizu ploče, ali ne na njoj; ploča ispod sklopke nije problem
        const d = Math.hypot(a.x - b.x, a.z - b.z);
        if (d < a.r + b.r + 0.2) lose.push(`[${s.id}] ${a.kind} ${a.id} ↔ ${b.kind} ${b.id}: ${d.toFixed(2)} m`);
      }
    }
  }
  assert.equal(lose.length, 0, `\n  ${lose.join('\n  ')}\n`);
});

test('novi questovi: likovi, nagrade, zastavice i upute postoje', () => {
  const nove = ALL_QUESTS.filter((q) => ['loznica', 'rimski_novcici', 'marsonija', 'rodino_gnijezdo', 'dabrova_brana', 'ptice_ramarina', 'jelas', 'izgubljeni_gonic', 'posavac'].includes(q.id));
  assert.equal(nove.length, 9);
  for (const q of nove) {
    assert.ok(NPC_BY_ID[q.giver], `${q.id}: nema lika ${q.giver}`);
    q.steps.forEach((s, i) => {
      assert.ok(s.how || s.type === 'talk', `${q.id}#${i}: korak nema uputu „Kako”`);
      if (s.type === 'talk') assert.ok(NPC_BY_ID[s.npc || q.giver], `${q.id}#${i}: nema lika`);
      if (s.type === 'talkMany') for (const n of s.targets) assert.ok(NPC_BY_ID[n], `${q.id}: nema lika ${n}`);
    });
  }
  for (const s of TAMNICE_SPECS) {
    assert.ok(ITEMS[s.rewards.first.item], `${s.id}: nema predmeta ${s.rewards.first.item}`);
    for (const a of [s.ach.done, s.ach.coop, s.ach.allId].filter(Boolean)) assert.ok(ACHIEVEMENTS.some((x) => x.id === a), `nema postignuća ${a}`);
    const q = ALL_QUESTS.find((x) => x.id === s.quest);
    const flagSteps = q.steps.filter((x) => x.type === 'flag').map((x) => x.flag);
    const gateFlags = s.gates.map((g) => g.flag).filter(Boolean);
    for (const f of flagSteps) assert.ok(f === s.flags.enter || f === s.flags.chest || gateFlags.includes(f), `${s.id}: korak traži zastavicu ${f} koju nitko ne postavlja`);
  }
});

test('nijedan tekst nema ćirilična slova umjesto latinice', () => {
  const dir = new URL('../public/js/', import.meta.url);
  const lose = [];
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.js')) continue;
    readFileSync(new URL(f, dir), 'utf8').split('\n').forEach((l, i) => {
      if (/[\u0400-\u04FF]/.test(l)) lose.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(lose, []);
});
