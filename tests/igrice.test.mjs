// Mini-igre u stilu Nintenda: jasne upute, sve je na slobodnom i dostupnom mjestu,
// panjevi su preskočivi, a igre se mogu odigrati do pobjede.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const { IGRE, IGRE_NPCS, IGRE_QUESTS, IGRE_ACHIEVEMENTS } = await js('igrice-sadrzaj.js');
const { Igrice, vrhPanja } = await js('igrice.js');
const C = await js('content.js');
const { NavGrid } = await js('pathfind.js');
const SP = { brod: C.SPAWN, poloj: C.POLOJ_SPAWN, ramarin: C.RAMARIN_SPAWN, vinogorje: C.VINOGORJE_SPAWN, dilj: C.DILJ_SPAWN };

test('svaki quest mini-igre ima lika, uputu i ispravan rod', () => {
  for (const q of IGRE_QUESTS) {
    assert.ok(C.NPC_BY_ID[q.giver], q.id);
    for (const s of q.steps) {
      assert.ok(s.how && s.how.length > 20, `${q.id}: nema upute`);
      assert.ok(!/[{}]/.test(s.title), `${q.id}: rod u naslovu`);
    }
  }
  const sve = JSON.stringify([IGRE_NPCS, IGRE_QUESTS]);
  assert.ok(!/[\u0400-\u04FF]/.test(sve));
  assert.ok(!/(?<![{|])\b(uspio|pobijedio|zaslužio|našao|stigao|skupio) si\b/.test(sve), 'tekst psu treba {muški|ženski}');
  for (const a of IGRE_ACHIEVEMENTS) assert.ok(C.ACHIEVEMENTS.some((x) => x.id === a.id));
});

test('sve točke igara su na suhom, slobodne i dostupne pješice', () => {
  const lose = [];
  for (const [id, g] of Object.entries(IGRE)) {
    const w = worlds[g.region];
    const nav = new NavGrid(w);
    const pts = [['start', g.start], ...(g.djeca || g.kovanice || g.obruci || g.lopoci || []).map((p, i) => [i, p])];
    for (const [k, p] of pts) {
      if (w.isWater(p.x, p.z)) lose.push(`${id}:${k} u vodi`);
      if (w.isBlocked(p.x, p.z, 0.4, w.groundHeight(p.x, p.z))) lose.push(`${id}:${k} u prepreci`);
      const path = nav.findPath(SP[g.region].x, SP[g.region].z, p.x, p.z);
      const end = path && path[path.length - 1];
      if (!end || Math.hypot(end[0] - p.x, end[1] - p.z) > 2) lose.push(`${id}:${k} nedostupno`);
    }
  }
  assert.deepEqual(lose, []);
});

test('panjevi: svaki sljedeći je preskočiv, a prvi se dohvati s tla', () => {
  const w = worlds.dilj;
  const P = IGRE.panjevi.panjevi;
  const first = P[0];
  assert.ok(vrhPanja(first) - w.groundHeight(first.x, first.z + -first.r - 0.6) < 0.8, 'prvi panj previsok');
  for (let i = 0; i < P.length; i++) {
    assert.ok(vrhPanja(P[i]) > w.groundHeight(P[i].x, P[i].z) + 0.3, `panj ${i} je u zemlji`);
    if (!i) continue;
    const rise = vrhPanja(P[i]) - vrhPanja(P[i - 1]);
    const gap = Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) - P[i].r - P[i - 1].r;
    assert.ok(rise <= 0.45, `panj ${i}: ${rise.toFixed(2)} m više`);
    assert.ok(gap <= 0.9 && gap > 0.3, `panj ${i}: razmak ${gap.toFixed(2)} m`);
  }
});

function lazna(region) {
  const toasts = [];
  const game = {
    worlds, region, world: worlds[region], pos: { x: 0, y: 0, z: 0 }, time: 0, grounded: true,
    progress: { flags: {}, quests: {}, achievements: [] },
    ui: { toast: (t) => toasts.push(t), openDialogue() {} }, audio: {}, effects: {},
    setFlag(f) { this.progress.flags[f] = true; }, unlock(id) { this.progress.achievements.push(id); },
    updateTracker() {}, saveSoon() {}, rewardSimple: (r) => toasts.push(r), navFor: (w) => new NavGrid(w),
  };
  return { game, toasts };
}

test('skrivača, kovanice, žablji zbor i utrka mogu se dobiti', () => {
  for (const id of ['skrivaca', 'kovanice', 'zabe', 'utrka']) {
    const def = IGRE[id];
    const { game } = lazna(def.region);
    game.progress.quests[`ig_q_${id}`] = { status: 'active', step: 0 };
    const ig = new Igrice(game);
    const go = (p) => { game.pos.x = p.x; game.pos.z = p.z; };
    if (id === 'kovanice') { go(def.start); ig.update(0.1); } else ig.start(id);
    assert.equal(ig.run?.id, id);
    if (id === 'skrivaca') for (const k of [...ig.run.kids]) { go(k); ig.interactions().find((x) => /pronađi/.test(x.prompt)).run(); }
    if (id === 'kovanice') for (const c of def.kovanice) { go(c); ig.update(0.05); }
    if (id === 'zabe') {
      for (let guard = 0; guard < 5000 && ig.run; guard++) {
        const r = ig.run;
        if (r.phase === 'show') { ig.update(0.1); continue; }
        const want = r.seq[r.input.length];
        go({ x: 0, z: 0 }); ig.update(0.05);
        go(def.lopoci[want]); ig.update(0.05);
      }
    }
    if (id === 'utrka') {
      ig.update(3.1);
      for (const o of def.obruci) { go(o); ig.update(0.05); }
    }
    assert.ok(game.progress.flags[def.flag], `${id}: nema pobjede`);
    assert.ok(!ig.run);
    ig.dispose();
  }
});

test('zec Brzić je sporiji od psa u trku, ali brži od hoda', () => {
  const { game } = lazna('ramarin');
  game.progress.quests.ig_q_utrka = { status: 'active', step: 0 };
  const ig = new Igrice(game);
  ig.start('utrka');
  const zec = ig.run.len / IGRE.utrka.zecBrzina;
  const trk = ig.run.len / 8.4;
  const hod = ig.run.len / 4.3;
  assert.ok(trk < zec * 0.85 && hod > zec, `zec ${zec.toFixed(1)} s, trk ${trk.toFixed(1)} s, hod ${hod.toFixed(1)} s`);
  ig.dispose();
});

test('revanš: skrovišta, rasporedi i staze su dostupni, a svaki revanš je drukčiji i može se dobiti', () => {
  const lose = [];
  const tocke = {
    skrivaca: IGRE.skrivaca.skrovista,
    kovanice: IGRE.kovanice.rasporedi.flatMap((l) => l.t.map(([x, z]) => ({ x, z }))),
    utrka: IGRE.utrka.staze.flatMap((l) => l.t.map(([x, z]) => ({ x, z }))),
  };
  for (const [id, pts] of Object.entries(tocke)) {
    const w = worlds[IGRE[id].region];
    const sp = SP[IGRE[id].region];
    const nav = new NavGrid(w);
    for (const p of pts) {
      if (w.isWater(p.x, p.z) || w.isBlocked(p.x, p.z, 0.4, w.groundHeight(p.x, p.z))) lose.push(`${id} ${p.x},${p.z}: voda ili prepreka`);
      const end = nav.findPath(sp.x, sp.z, p.x, p.z)?.at(-1);
      if (!end || Math.hypot(end[0] - p.x, end[1] - p.z) > 2) lose.push(`${id} ${p.x},${p.z}: nedostupno`);
    }
  }
  assert.deepEqual(lose, []);

  for (const id of ['skrivaca', 'kovanice', 'zabe', 'utrka']) {
    const { game, toasts } = lazna(IGRE[id].region);
    game.levelInfo = { level: 10 };
    game.progress.quests[`ig_q_${id}`] = { status: 'done' };
    game.progress.flags[IGRE[id].flag] = true;
    game.progress.igrice = { [id]: { wins: 1, best: null } };
    const ig = new Igrice(game);
    const go = (p) => { game.pos.x = p.x; game.pos.z = p.z; };
    const vidjeno = [];
    for (let k = 0; k < 4; k++) {
      ig.start(id);
      const r = ig.run;
      if (id === 'skrivaca') {
        vidjeno.push(JSON.stringify(r.kids.map((x) => [x.x, x.z])));
        const bjezi = !!r.bjezi;
        while (ig.run) { go(r.kids.find((x) => !x.found)); ig.interactions().find((x) => /pronađi/.test(x.prompt)).run(); }
        assert.equal(toasts.some((t) => /mijenja skrovište/.test(t.title)), bjezi);
        toasts.length = 0;
      }
      if (id === 'kovanice') { vidjeno.push(r.lik.ime); assert.equal(r.coins.length, 8); for (const c of r.coins) { go(c); ig.update(0.05); } }
      if (id === 'utrka') {
        vidjeno.push(JSON.stringify(r.obruci));
        assert.ok(r.brzina > IGRE.utrka.zecBrzina && r.brzina <= IGRE.utrka.zecNajbrzi);
        assert.ok(r.len / 8.4 < (r.len / r.brzina) * 0.86, 'pas u trku mora moći pobijediti');
        ig.update(3.1);
        for (const o of r.obruci) { go(o); ig.update(0.05); }
      }
      if (id === 'zabe') {
        vidjeno.push(r.pjesma?.ime || 'obična');
        for (let c = 0; c < 9000 && ig.run; c++) {
          if (r.phase === 'show') { ig.update(0.1); continue; }
          const n = r.input.length;
          const want = r.pjesma?.unatrag ? r.seq[r.seq.length - 1 - n] : r.seq[n];
          go({ x: 0, z: 0 }); ig.update(0.05);
          go(IGRE.zabe.lopoci[want]); ig.update(0.05);
        }
      }
      assert.ok(!ig.run, `${id}: revanš ${k} nije dobiven`);
    }
    assert.equal(new Set(vidjeno).size, 4, `${id}: revanši se ponavljaju ${vidjeno}`);
    ig.dispose();
  }
});
