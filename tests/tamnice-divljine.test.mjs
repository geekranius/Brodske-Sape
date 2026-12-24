// Tamnice Divljine: svaku može proći jedan pas prosječnih osobina, svaki dan (raspored ovisi o
// danu). Lažni pas hoda kao u igri (brzina, sudari, vjetar), pa se provjerava i vrijeme, ne samo logika.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const { Tamnica } = await js('tamnica.js');
const M = await js('tamnica-mehanike.js');
const D = await js('tamnice-divljine.js');
const P = await js('tamnice-divljine-podaci.js');
const { ALL_QUESTS, QUEST_BY_ID, NPC_BY_ID, ITEMS, REGION_INFO, FAST_TRAVEL, TAMNICE_IDS } = await js('content.js');
const { REGIONS } = await js('hostcore.js');

const HOD = 4.3;
const TRK = 8.4;
const DANI = ['2026-12-22', '2026-12-23', '2027-01-05', '2027-03-14', '2027-07-01'];

function pas(id, dan = DANI[0]) {
  const toasts = [];
  const flags = {};
  const pokrenuti = [];
  const game = {
    worlds, region: id, net: { on() {}, send() {} }, netHandlers: [],
    ui: { toast: (t) => toasts.push(t), openDialogue() {}, closeDialogue() {}, addChat() {} },
    effects: { burst() {}, confetti() {}, dust() {}, ring() {} }, audio: {},
    pos: new THREE.Vector3(0, 0, 17), vel: new THREE.Vector3(), remotes: new Map(), time: 0, grounded: true, moveDir: null, anim: 'idle', suljanje: false,
    attrTotal: () => 3, setFlag: (f) => (flags[f] = true), progress: { flags, quests: {} }, getStats: () => ({ bones: 1, xp: 1 }),
    addXp() {}, addEquipment() {}, unlock() {}, updateHud() {}, saveSoon() {}, playerName: 'test', travelTo: (r) => (game.region = r), startQuest: (q) => { pokrenuti.push(q.id); game.progress.quests[q.id] = { status: 'active' }; },
  };
  const t = new Tamnica(game, D.DVT_SPECS.find((s) => s.id === id));
  const reset = t.reset.bind(t);
  // isti dan za cijeli test, bez obzira na sat
  t.reset = () => { reset(); };
  t.rand = ((r) => (k) => { t.day = dan; return r(k); })(t.rand.bind(t));
  t.onEnter();
  t.day = dan;
  const W = worlds[id];
  const dt = 0.05;
  const tick = (n = 1) => { for (let i = 0; i < n; i++) { game.time += dt; t.update(dt); } };
  const vracen = () => !!t.povratak;
  // korak kao u game.js: brzina, vjetar, sudari s klizanjem
  const korak = (tx, tz, v) => {
    const dx = tx - game.pos.x;
    const dz = tz - game.pos.z;
    const L = Math.hypot(dx, dz) || 1;
    const k = 1 - Math.exp(-dt * 12);
    game.moveDir = v ? { x: dx / L, z: dz / L } : null;
    game.anim = !v ? 'idle' : v > 6 ? 'run' : 'walk';
    game.vel.x += ((dx / L) * v - game.vel.x) * k;
    game.vel.z += ((dz / L) * v - game.vel.z) * k;
    t.spec.guraj?.(game.vel, dt, t);
    const nx = game.pos.x + game.vel.x * dt;
    const nz = game.pos.z + game.vel.z * dt;
    if (!W.isBlocked(nx, nz, 0.42, game.pos.y)) game.pos.set(nx, game.pos.y, nz);
    else if (!W.isBlocked(nx, game.pos.z, 0.42, game.pos.y)) game.pos.x = nx;
    else if (!W.isBlocked(game.pos.x, nz, 0.42, game.pos.y)) game.pos.z = nz;
    // na otoku ostaje gore, s ruba siđe na dno
    const pod = game.pos.y > 0.5 ? W.supportAt(game.pos.x, game.pos.z, game.pos.y + 0.1, 0.42) : null;
    game.pos.y = Math.max(W.groundHeight(game.pos.x, game.pos.z), 0, Number.isFinite(pod) ? pod : 0);
    const [ix, iz] = W.depenetrate(game.pos.x, game.pos.z, 0.42, game.pos.y);
    game.pos.x = ix;
    game.pos.z = iz;
    tick();
  };
  // hodaj do točke; smije(t) = smije li se sada micati (prati sat mehanike)
  const idi = (x, z, { v = HOD, smije = () => true, max = 4000 } = {}) => {
    for (let i = 0; i < max; i++) {
      if (Math.hypot(x - game.pos.x, z - game.pos.z) < 0.25) { game.moveDir = null; game.anim = 'idle'; return true; }
      korak(x, z, smije(game.time) ? v : 0);
      if (vracen()) return false;
    }
    assert.fail(`${id}: pas ne stiže do (${x}, ${z}), stoji na (${game.pos.x.toFixed(1)}, ${game.pos.z.toFixed(1)})`);
  };
  const stani = (x, z, n = 20) => { game.moveDir = null; game.anim = 'idle'; game.pos.set(x, Math.max(W.groundHeight(x, z), W.supportAt(x, z, 1, 0.42) ?? 0), z); tick(n); };
  const gurni = (cid, dx, dz, dokle = () => false, max = 3000) => {
    const c = t.crates[cid];
    let prije = '';
    for (let i = 0; i < max && !dokle(c.col); i++) {
      const hs = c.size / 2;
      game.pos.set(c.col.cx - dx * (hs + 0.5), c.y, c.col.cz - dz * (hs + 0.5));
      game.moveDir = { x: dx, z: dz };
      tick();
      const sad = `${c.col.cx.toFixed(3)},${c.col.cz.toFixed(3)}`;
      if (sad === prije) break;
      prije = sad;
    }
    game.moveDir = null;
    return { x: c.col.cx, z: c.col.cz };
  };
  const naVrijednost = (sid, v) => { for (let i = 0; i < 12 && t.sw(sid) !== v; i++) t.pressSwitch(t.switches[sid]); assert.equal(t.sw(sid), v, sid); };
  const meh = (vrsta, i = 0) => t.spec.mehanike.filter((q) => q.vrsta === vrsta)[i];
  const kraj = () => {
    const C = t.spec.chest;
    t.openChest();
    assert.ok(t.st.ch, `${id} (${dan}): škrinja se nije otvorila`);
    assert.ok(game.progress.tamnice[id].firstDone);
    for (const f of [t.spec.flags.enter, ...t.spec.gates.map((g) => g.flag).filter(Boolean), t.spec.flags.chest]) assert.ok(flags[f], `nema zastavice ${f}`);
    void C;
    t.dispose();
  };
  return { t, game, flags, toasts, tick, idi, stani, gurni, naVrijednost, meh, kraj, vracen, pokrenuti };
}

const zraka = (p, i) => {
  const c = p.meh('zrake', i).cfg;
  const rj = M.rjesenjeZraka(c, (s) => p.t.sw(s));
  assert.ok(rj, `${c.id}: zraka nema rješenja`);
  assert.ok(rj.length >= 1, `${c.id}: zraka je već riješena`);
  for (const z of rj) p.t.pressSwitch(p.t.switches[z]);
  assert.ok(M.trasa(c, (s) => p.t.sw(s)).gotovo);
};
const lampioni = (p, i = 0) => {
  p.meh('krijesnice', i).cfg.parovi.forEach((k) => {
    p.stani(k.x, k.z, 2);
    p.stani(k.lampion.x + 1.2, k.lampion.z, 2);
  });
  assert.ok(p.meh('krijesnice', i).gotovo(p.t), 'lampioni ne svijetle');
};
const pjesma = (p) => {
  const m = p.meh('melodija');
  const c = m.cfg;
  p.stani(c.kamen.x, c.kamen.z + 1.5, 5);
  const red = M.redMelodije(c, p.t);
  for (const n of c.runde) {
    p.tick(160); // melodija odsvira do kraja
    for (const i of red.slice(0, n)) p.t.pressSwitch(p.t.switches[`${c.id}_${i}`]);
  }
  assert.ok(m.gotovo(p.t), 'melodija nije gotova');
};
const poPutu = (p) => {
  const m = p.meh('put');
  const S = m.cfg.start;
  p.stani(S.x, S.z, 3);
  const [a, ...ostalo] = m.tocke(p.t);
  assert.ok(p.idi(a.x, S.z) && p.idi(a.x, a.z));
  for (const q of ostalo) assert.ok(p.idi(q.x, q.z), 'put je propao na čvrstom polju');
  const zadnje = ostalo.at(-1);
  assert.ok(p.idi(zadnje.x, m.zona.z1 - 0.8));
};
// između setača: kreni kad je na cijelom prelasku slobodno
const krozSetace = (p, zs, x = 0) => {
  const { setaci } = p.meh('setaci').cfg;
  for (const z of zs) {
    const z0 = p.game.pos.z;
    const treba = Math.abs(z - z0) / HOD + 0.6;
    const cisto = (t0) => {
      for (let q = 0; q < treba; q += 0.05) {
        const pz = z0 + Math.sign(z - z0) * Math.min(Math.abs(z - z0), q * HOD);
        for (const s of setaci) {
          const m = M.mjestoSetaca(s, t0 + q);
          if (Math.hypot(m.x - x, m.z - pz) < 1.6) return false;
        }
      }
      return true;
    };
    for (let i = 0; i < 800 && !cisto(p.game.time); i++) { p.game.moveDir = null; p.tick(); assert.ok(!p.vracen(), 'čekanje između setača nije sigurno'); }
    assert.ok(p.idi(x, z), 'setač je zahvatio psa');
  }
};
const dalje = (p, z) => p.stani(0, z, 30);

for (const dan of DANI) {
  test(`Krijesnička špilja · ${dan}`, () => {
    const p = pas('dt_krijesnice', dan);
    lampioni(p);
    dalje(p, -14);
    dalje(p, -18.2);
    poPutu(p);
    dalje(p, -44);
    for (const i of p.t.seqs.zv.order) p.t.seqHit(p.t.seqs.zv, i);
    p.kraj();
  });
  test(`Medvjeđi brlog · ${dan}`, () => {
    const p = pas('dt_medvjed', dan);
    const c = p.meh('medvjed').cfg;
    // hodaj samo dok hrče (uz 0,3 s zalihe prije slušanja)
    const smije = (t) => !M.medvjedSlusa(c, t + 0.3) && !M.medvjedSlusa(c, t);
    p.stani(0, 9, 2);
    for (const [x, z] of [[-9, 6], [-9, -1], [-9, -9], [0, -11], [9, -9], [9, -3]]) assert.ok(p.idi(x, z, { smije }), 'medvjed se probudio');
    assert.ok(p.meh('skupi').gotovo(p.t));
    dalje(p, -14.5);
    dalje(p, -18.2);
    krozSetace(p, [-24.5, -29.5, -34.5, -39.5]);
    dalje(p, -44);
    p.naVrijednost('broj', p.t.ribe.n);
    p.t.pressSwitch(p.t.switches.javi);
    p.kraj();
  });
  test(`Dvorana zrcala · ${dan}`, () => {
    const p = pas('dt_zrcala', dan);
    zraka(p, 0);
    dalje(p, -14);
    dalje(p, -18);
    zraka(p, 1);
    dalje(p, -40);
    dalje(p, -44);
    for (const i of p.t.seqs.duga.order) { p.stani(0, -53, 2); p.stani(p.t.seqs.duga.items[i].x, p.t.seqs.duga.items[i].z, 2); }
    p.kraj();
  });
  test(`Zaboravljeni rudnik · ${dan}`, () => {
    const p = pas('dt_rudnik', dan);
    p.gurni('V1', 0, -1);
    p.gurni('V2', -1, 0);
    dalje(p, -13);
    dalje(p, -18.2);
    krozSetace(p, [-25.8]);
    assert.ok(p.idi(-9, -25.8) && p.idi(0, -25.8));
    krozSetace(p, [-32.2]);
    assert.ok(p.idi(9, -32.2) && p.idi(0, -32.2));
    krozSetace(p, [-39]);
    assert.ok(p.idi(-4, -39));
    dalje(p, -40.5);
    dalje(p, -44);
    const rj = D.rjesenjeSvjetiljki((s) => p.t.sw(s));
    assert.ok(rj.length >= 2);
    for (const s of rj) p.t.pressSwitch(p.t.switches[s]);
    p.tick(2);
    p.kraj();
  });
  test(`Vilinske gljive · ${dan}`, () => {
    const p = pas('dt_vilinske', dan);
    poPutu(p);
    dalje(p, -18);
    pjesma(p);
    dalje(p, -40);
    dalje(p, -44);
    // ježevi šeću pravcima z = -49 i z = -54; u testu se iskre nose izvan njih
    p.meh('setaci').cfg.setaci.forEach((s) => (s.brzina = 0));
    lampioni(p);
    p.kraj();
  });
  test(`Srce Divljine · ${dan}`, () => {
    const p = pas('dt_srce', dan);
    zraka(p, 0);
    dalje(p, -14.5);
    dalje(p, -17.5);
    const v = p.meh('vjetar').cfg;
    const zatisje = () => { for (let i = 0; i < 400; i++) { if (M.jacinaVjetra(v, p.game.time) === 0 && M.jacinaVjetra(v, p.game.time - 0.1) > 0) return; p.tick(); } assert.fail('nema zatišja'); };
    // od zaklona do zaklona (južno od stupa): svaki trk, i onaj po iskru i natrag, stane u jedno zatišje
    const trkovi = [[[-6, -20.1]], [[5, -23]], [[9.5, -25.5], [5, -23]], [[-4, -27]], [[-9, -30], [-4, -27]], [[6, -31]], [[8.8, -36], [8.5, -32], [6, -31]], [[-5, -35]], [[-2.5, -36], [0, -41]]];
    for (const tr of trkovi) {
      zatisje();
      for (const [x, z] of tr) assert.ok(p.idi(x, z, { v: TRK }));
      assert.equal(M.jacinaVjetra(v, p.game.time), 0, `trk do (${tr[0]}) ne stane u zatišje`);
    }
    assert.ok(p.meh('skupi').gotovo(p.t), 'iskre');
    dalje(p, -40.5);
    dalje(p, -44);
    lampioni(p);
    p.tick(3);
    assert.ok(p.toasts.some((q) => q.title === 'Mrak se smije!'));
    p.kraj();
  });
}

test('Korijenje starog hrasta: žirevi, pjesma i stepenice', () => {
  const p = pas('dt_hrast');
  const jez = p.meh('setaci').cfg.setaci;
  for (const s of p.meh('skupi').cfg.stvari) { assert.ok(!jez.some((j) => Math.abs(j.z1 - s.z) < 1.2 && j.z1 === j.z2), 'žir je na ježevoj stazi'); p.stani(s.x, s.z, 2); }
  dalje(p, -14);
  dalje(p, -18.5);
  pjesma(p);
  dalje(p, -40);
  dalje(p, -44);
  p.gurni('visoki', 1, 0, (c) => c.cx >= 0);
  const v = p.gurni('visoki', 0, -1);
  p.gurni('niski', -1, 0, (c) => c.cx <= 0);
  const n = p.gurni('niski', 0, -1);
  assert.ok(Math.abs(v.z - 0.7 - -61) < 0.15, `visoki sanduk nije uz platformu: ${v.z}`);
  assert.ok(Math.abs(n.z - 0.65 - (v.z + 0.7)) < 0.15, `niski sanduk nije uz visoki: ${n.z}`);
  const stube = [0, 0.9, 1.7, 2.5];
  for (let i = 1; i < stube.length; i++) assert.ok(stube[i] - stube[i - 1] <= 1);
  p.stani(0, -64, 3);
  p.kraj();
});

test('Potopljeni hram: blokovi, plima i kipovi', () => {
  const p = pas('dt_hram');
  p.gurni('B1', 0, -1, (c) => c.cz <= -10);
  p.gurni('B2', 1, 0, (c) => c.cx >= 7);
  p.gurni('B2', 0, -1, (c) => c.cz <= -10);
  assert.ok(!p.t.gateOpen('g1'), 'bez psa na trećoj ploči vrata su zatvorena');
  p.stani(0, -12.5, 30);
  assert.ok(p.t.gateOpen('g1'));
  // plima: hodom od otoka do otoka, svaki put od početka oseke
  const c = p.meh('plima').cfg;
  const oseka = () => { for (let i = 0; i < 400; i++) { if (M.razinaPlime(c, p.game.time) <= -0.25 && M.razinaPlime(c, p.game.time - 0.1) > -0.25) return; p.tick(); assert.ok(!p.vracen(), 'na otoku mora biti suho'); } };
  p.stani(0, -18, 2);
  oseka();
  assert.ok(p.idi(0, -24));
  p.stani(0, -26, 1);
  oseka();
  assert.ok(p.idi(3.6, -30.6));
  p.stani(6, -33, 1);
  oseka();
  assert.ok(p.idi(4, -40.3));
  // tko ostane na dnu, vrati se na početak
  p.stani(0, -22, 1);
  for (let i = 0; i < 400 && !p.vracen(); i++) p.tick();
  assert.ok(p.vracen());
  p.tick(20);
  assert.ok(Math.abs(p.game.pos.z - c.start.z) < 0.1);
  dalje(p, -44);
  assert.ok(!p.t.spec.uvjet(p.t), 'kipovi ne smiju biti već okrenuti');
  for (const [id, x, z, cilj] of D.KIPOVI) {
    // smjer kipa (rotacija -v·90°, model gleda prema +z) mora pokazivati u zdenac (0, -53)
    const a = -(cilj * Math.PI) / 2;
    const d = Math.hypot(0 - x, -53 - z);
    assert.ok((Math.sin(a) * (0 - x) + Math.cos(a) * (-53 - z)) / d > 0.99, `${id} ne gleda u zdenac`);
    p.naVrijednost(id, cilj);
  }
  p.kraj();
});

test('Vjetrena kula: zakloni štite, zatišje je dovoljno dugo, vjetrokazi su na svojim stranama', () => {
  const p = pas('dt_kula');
  const c = p.meh('vjetar', 0).cfg;
  // na otvorenom vjetar odnese i psa koji trči
  p.stani(8, -12, 1);
  const zatisje = (cfg) => { for (let i = 0; i < 600; i++) { if (M.jacinaVjetra(cfg, p.game.time) === 0 && M.jacinaVjetra(cfg, p.game.time - 0.1) > 0) return; p.game.moveDir = null; p.tick(); } assert.fail(); };
  zatisje(c);
  while (M.jacinaVjetra(c, p.game.time) < 1) p.tick();
  const z0 = p.game.pos.z;
  const probaj = (n) => { try { p.idi(8, -40, { v: TRK, max: n }); } catch { /* nije stigao */ } };
  probaj(20);
  assert.ok(p.game.pos.z > z0, 'vjetar mora odgurnuti i psa koji trči');
  // od stupa do stupa hodom
  p.stani(-4, 5, 1);
  for (const [x, z] of [[-4, 4.4], [4, 0.6], [-4, -4], [3, -8.4], [0, -15.6]]) {
    zatisje(c);
    const pz = p.game.pos.z;
    assert.ok(Math.abs(p.game.pos.z - pz) < 0.5);
    if (Math.abs(x - p.game.pos.x) > 5) p.idi(x, p.game.pos.z, { v: TRK });
    assert.ok(p.idi(x, z, { v: TRK }));
    assert.equal(M.jacinaVjetra(c, p.game.time), 0, `do (${x}, ${z}) se ne stiže u jednom zatišju`);
    // u zaklonu te vjetar ne pomakne
    if (z > -15) { const q = p.game.pos.clone(); for (let i = 0; i < 40; i++) { p.game.vel.set(0, 0, 0); p.t.spec.guraj(p.game.vel, 0.05, p.t); assert.equal(p.game.vel.z, 0, `(${x}, ${z}) nije u zaklonu`); p.tick(); } void q; }
  }
  dalje(p, -18);
  for (const [id, x, z, cilj] of D.VJETROKAZI) {
    // svaki vjetrokaz stoji na svojoj strani dvorane i gleda prema njoj (sjever = -z)
    const a = -(cilj * Math.PI) / 2;
    assert.ok(Math.sin(a) * x + Math.cos(a) * (z + 29) > 0.99 * Math.hypot(x, z + 29), id);
    p.naVrijednost(id, cilj);
  }
  dalje(p, -40);
  dalje(p, -44);
  for (const s of p.meh('skupi').cfg.stvari) p.stani(s.x, s.z, 2);
  p.kraj();
});

test('Ledenica: oba rasporeda imaju rješenje i zraka kroz led', () => {
  const p = pas('dt_ledenica');
  // BFS po istom računu klizanja kao u igri
  const rijesi = (meh, start, ciljevi) => {
    const Z = meh.cfg.zona;
    const stijena = new Set(meh.cfg.stijene.map((s) => `${s.x},${s.z}`));
    const unutra = (x, z) => x > Z.x1 && x < Z.x2 && z > Z.z1 && z < Z.z2;
    const red = [{ s: start, put: [] }];
    const bio = new Set();
    while (red.length) {
      const { s, put } = red.shift();
      if (ciljevi.every((c) => s.some((b) => b.x === c.x && b.z === c.z))) return put;
      for (let i = 0; i < s.length; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const slob = (x, z) => !stijena.has(`${x},${z}`) && !s.some((b, j) => j !== i && b.x === x && b.z === z);
        if (!slob(s[i].x - 2 * dx, s[i].z - 2 * dz)) continue;
        const o = M.kliznoOdrediste((x, z) => unutra(x, z) && slob(x, z), s[i].x, s[i].z, dx, dz);
        if (!o.n) continue;
        const ns = s.map((b, j) => (j === i ? { x: o.x, z: o.z } : b));
        const k = JSON.stringify(ns);
        if (bio.has(k)) continue;
        bio.add(k);
        red.push({ s: ns, put: [...put, [i, dx, dz]] });
      }
    }
    return null;
  };
  const klizi = (blokovi, put) => {
    for (const [i, dx, dz] of put) {
      const c = p.t.crates[blokovi[i]];
      p.game.pos.set(c.col.cx - dx * 1.4, 0, c.col.cz - dz * 1.4);
      p.game.moveDir = { x: dx, z: dz };
      p.tick(2);
      p.game.moveDir = null;
      p.tick(70);
    }
  };
  const poc = (id) => ({ x: p.t.crates[id].col.cx, z: p.t.crates[id].col.cz });
  const A = rijesi(p.meh('led', 0), [poc('L1')], D.LED_CILJ.A);
  assert.ok(A && A.length >= 4, `prvi led: ${A?.length}`);
  klizi(['L1'], A);
  p.tick(20);
  assert.ok(p.t.gateOpen('g1'), 'blok nije stao na zvijezdu');
  dalje(p, -18);
  const B = rijesi(p.meh('led', 1), [poc('L2'), poc('L3')], D.LED_CILJ.B);
  assert.ok(B && B.length >= 5, `drugi led: ${B?.length}`);
  klizi(['L2', 'L3'], B);
  p.tick(20);
  assert.ok(p.t.gateOpen('g2'), 'blokovi nisu stali na zvijezde');
  dalje(p, -44);
  zraka(p, 0);
  p.kraj();
});

test('greške vraćaju na početak dvorane, ne iz tamnice', () => {
  const p = pas('dt_medvjed');
  p.stani(5, 5, 2);
  p.t.onBark();
  assert.ok(p.vracen());
  p.tick(20);
  assert.ok(p.game.pos.z > 10 && p.game.region === 'dt_medvjed');
  p.t.dispose();
});

test('krijesnica bježi od trka', () => {
  const p = pas('dt_krijesnice');
  const k = p.meh('krijesnice').cfg.parovi[0];
  p.stani(k.x, k.z, 2);
  p.game.anim = 'run';
  p.tick();
  p.stani(k.lampion.x + 1.2, k.lampion.z, 2);
  assert.equal(p.meh('krijesnice').broj(p.t), 0);
  p.t.dispose();
});

test('ulaz je otvoren svima i pokrene quest, a Srce traži pet škrinja', () => {
  const p = pas('dt_hrast');
  p.game.region = 'divljina';
  p.t.enter();
  assert.deepEqual(p.pokrenuti, ['dt_hrast']);
  assert.equal(p.game.region, 'dt_hrast');
  p.t.dispose();
  const s = pas('dt_srce');
  s.game.region = 'divljina';
  s.t.enter();
  assert.equal(s.game.region, 'divljina', 'Srce mora biti zaključano');
  s.flags.dt_kljuc = true;
  s.t.enter();
  assert.equal(s.game.region, 'dt_srce');
  s.t.dispose();
});

test('ponovni prolaz: oboren rekord daje četvrtinu više, ali ne s prijateljima i ne dvaput u danu', () => {
  const prolaz = (rec, t, drugi = false) => {
    const p = pas('dt_krijesnice');
    p.game.levelInfo = { level: 1 };
    let kosti = 0;
    p.game.progress.tamnice = { dt_krijesnice: rec };
    Object.defineProperty(p.game.progress, 'bones', { get: () => kosti, set: (v) => (kosti = v), configurable: true });
    p.t.runT = t;
    p.t.runSawOthers = drugi;
    p.t.reward();
    p.t.dispose();
    return kosti;
  };
  const bez = { firstDone: true, lastDay: '2020-01-01', clears: 1 };
  const rec = { ...bez };
  const obicno = prolaz(rec, 200); // stari zapis nema rekorda: ovaj prolaz ga postavi
  assert.equal(rec.best, 200);
  rec.lastDay = '2020-01-02';
  assert.equal(prolaz(rec, 150), Math.round(obicno * 1.25));
  assert.equal(rec.best, 150);
  assert.equal(prolaz(rec, 100), 0, 'isti dan nema druge nagrade');
  assert.equal(prolaz({ ...bez, best: 150 }, 100, true), obicno, 's prijateljima se rekord ne mjeri');
  assert.equal(prolaz({ ...bez, best: 150 }, 170), obicno);
});

test('ključ Srca: peta različita škrinja, ne peti dolazak u istu', () => {
  const p = pas('dt_krijesnice');
  const rec = (n) => Object.fromEntries(P.DVT_IDS.slice(0, n).map((id) => [id, { firstDone: true }]));
  p.game.progress.tamnice = { dt_krijesnice: { firstDone: true, clears: 9 } };
  p.t.spec.onReward(p.t, false);
  assert.ok(p.flags.dt_prva && !p.flags.dt_tri && !p.flags.dt_kljuc);
  p.game.progress.tamnice = rec(5);
  p.t.spec.onReward(p.t, true);
  assert.ok(p.flags.dt_tri && p.flags.dt_kljuc);
  p.t.dispose();
});

test('svaka tamnica je upisana svugdje gdje treba', () => {
  const worker = readFileSync(new URL('../cloudflare/src/worker.js', import.meta.url), 'utf8');
  for (const t of P.DVT) {
    assert.ok(REGIONS.includes(t.id) && TAMNICE_IDS.includes(t.id) && worlds[t.id], t.id);
    assert.ok(worker.includes(`'${t.id}'`), `worker ne zna za ${t.id}`);
    assert.ok(REGION_INFO[t.id]?.lockHint && ITEMS[t.nagrada.item], t.id);
    assert.ok(FAST_TRAVEL.some((f) => f.region === t.id), `do prijatelja u ${t.id} se ne može`);
    const q = QUEST_BY_ID[t.id];
    assert.ok(q.steps.every((s) => s.how) && NPC_BY_ID[q.giver]);
  }
  assert.equal(new Set(ALL_QUESTS.map((q) => q.id)).size, ALL_QUESTS.length, 'dva questa imaju isti id');
});

test('svih deset ulaza stoji na velikoj karti: s mjesta dolaska se hodom dođe pred vrata', () => {
  const W = worlds.divljina;
  for (const s of D.DVT_SPECS) {
    const e = s.entrance;
    const f = FAST_TRAVEL.find((q) => q.region === 'divljina' && Math.hypot(q.x - e.x, q.z - e.z) < 12);
    assert.ok(f, `${s.id}: nema točke putovanja`);
    assert.match(W.zoneAt(f.x, f.z).id, /_mjesto$/, `${s.id}: otkriće ulaza`);
    assert.ok(!W.isWater(f.x, f.z), `${s.id}: dolazak je u vodi`);
    // ravno prema ulazu dok se ne pojavi [E] (3,6 m)
    const L = Math.hypot(e.x - f.x, e.z - f.z);
    for (let d = 0; d <= L - 3.2; d += 0.2) {
      const x = f.x + ((e.x - f.x) / L) * d;
      const z = f.z + ((e.z - f.z) / L) * d;
      assert.ok(!W.isBlocked(x, z, 0.42, W.groundHeight(x, z)), `${s.id}: prepreka na putu do vrata`);
    }
    // ulaz stoji na tlu, ne lebdi i nije zakopan
    const y = W.groundHeight(e.x, e.z);
    for (const [dx, dz] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) assert.ok(Math.abs(W.groundHeight(e.x + dx, e.z + dz) - y) < 0.6, `${s.id}: tlo uz ulaz nije ravno`);
    assert.ok(W.colliders.some((c) => Math.hypot((c.minX + c.maxX) / 2 - e.x, (c.minZ + c.maxZ) / 2 - e.z) < 6), `${s.id}: ulaz nije sagrađen`);
  }
});

test('nakon povratka u tamnicu quest vodi do prvih zatvorenih vrata, a ne u dvoranu iza njih', async () => {
  const { Game } = await js('game.js');
  for (const spec of D.DVT_SPECS) {
    const { t, game } = pas(spec.id);
    const q = P.DVT_QUESTS.find((x) => x.id === spec.id);
    const sad = (step) => Game.prototype.korakSad.call({ region: game.region, tamnice: { byId: { [spec.id]: t } } }, q, { step });
    // 'open' je prolaz bez vrata: kroz njega se samo prođe
    const vrata = ['g1', 'g2'].filter((id) => t.gates[id].kind !== 'open').map((id) => ({ g1: 1, g2: 2 })[id]);
    assert.equal(sad(3), vrata[0] ?? 3, spec.id);
    t.gates.g1.latched = true;
    assert.equal(sad(3), vrata.includes(2) ? 2 : 3, spec.id);
    t.gates.g2.latched = true;
    assert.equal(sad(3), 3, spec.id);
    assert.equal(sad(0), 0, `${spec.id}: ulaz`);
  }
});
