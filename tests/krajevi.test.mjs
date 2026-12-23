// Gajna, Šuma Striborova i priča „Izgubljene stranice”: svaki korak kaže što i kamo, svi likovi,
// stvari i zastavice postoje, priča se može proći redom, a do svakog cilja vodi put.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { ALL_NPCS, ALL_QUESTS, QUEST_BY_ID, ITEMS, TREATS, ACHIEVEMENTS, FAST_TRAVEL, REGION_INFO } = await js('content.js');
const { KN_QUESTS, KN_NPCS, KN_UKUPNO, KN_ACHIEVEMENTS, KN_PAMTI, KN_KNJIGA, KN_POVRATAK } = await js('knjiga-sadrzaj.js');
const { GJ_QUESTS, GJ_NPCS, GJ_ZONES, GJ_SPAWN, GJ_PLOCE } = await js('gajna-sadrzaj.js');
const { ST_QUESTS, ST_NPCS, ST_ZONES, ST_SPAWN, ST_IZLAZ } = await js('stribor-sadrzaj.js');
const { BS_QUESTS, BS_NPCS, BS_ZONES, BS_SPAWN, BS_POVRATAK, BS_KIPOVI, BS_PAMTI, BS_ACHIEVEMENTS } = await js('basne-sadrzaj.js');
const { BS_STAZE, bsTlo } = await js('basne-teren.js');
const { NavGrid } = await js('pathfind.js');
const { meetsRequire } = await js('ui.js');
const { ST, GJ_STAZE, ST_STAZE, gjTlo, stTlo } = await js('krajevi-teren.js');
const { REGIONS } = await js('hostcore.js');

const NPC = Object.fromEntries(ALL_NPCS.map((n) => [n.id, n]));
const QUESTOVI = [...KN_QUESTS, ...GJ_QUESTS, ...ST_QUESTS, ...BS_QUESTS];
const regijaKoraka = (q, s) => s.region || (s.npc && NPC[s.npc]?.region) || q.region;

test('svaki korak ima uputu i sve što spominje postoji', () => {
  const lose = [];
  for (const q of QUESTOVI) {
    if (QUEST_BY_ID[q.id] !== q) lose.push(`${q.id}: nije uključen u ALL_QUESTS ili je id zauzet`);
    if (!NPC[q.giver]) lose.push(`${q.id}: nema davatelja ${q.giver}`);
    for (const r of [q.require?.quest, ...(q.require?.allQuests || [])]) if (r && !QUEST_BY_ID[r]) lose.push(`${q.id}: traži nepostojeći ${r}`);
    if (q.reward.item && !ITEMS[q.reward.item]) lose.push(`${q.id}: nema nagrade ${q.reward.item}`);
    if (q.reward.treat && !TREATS[q.reward.treat]) lose.push(`${q.id}: nema poslastice ${q.reward.treat}`);
    q.steps.forEach((s, i) => {
      const id = `${q.id}#${i}`;
      if (!s.how || s.how.length < 20) lose.push(`${id}: nema upute`);
      if (/[{}]/.test(s.title)) lose.push(`${id}: naslov ne smije imati {muški|ženski}`);
      for (const n of [s.npc, ...(typeof s.targets?.[0] === 'string' ? s.targets : [])]) if (n && !NPC[n]) lose.push(`${id}: nema lika ${n}`);
      if (s.lines && !Array.isArray(s.lines)) for (const n of Object.keys(s.lines)) if (!NPC[n]) lose.push(`${id}: rečenice za nepostojećeg ${n}`);
      if (s.spots && s.count > s.spots.length) lose.push(`${id}: premalo mjesta`);
      if (s.points && s.count !== s.points.length) lose.push(`${id}: broj točaka traga`);
      if (s.type === 'izbor' && s.opcije.some((o) => o.krivo) && s.opcije.filter((o) => o.tocno).length !== 1) lose.push(`${id}: mora biti jedan točan odgovor`);
    });
  }
  assert.deepEqual(lose, []);
});

test('priča ima 12 dijelova koji se otključavaju redom', () => {
  assert.equal(KN_QUESTS.length, KN_UKUPNO);
  assert.deepEqual(KN_QUESTS.map((q) => q.lanac), Array.from({ length: KN_UKUPNO }, (_, i) => i + 1));
  const progress = { quests: {}, flags: {}, xp: 0 };
  assert.equal(meetsRequire(KN_QUESTS[0], progress), false, 'prvi dio traži razinu 3');
  progress.xp = 1e6;
  for (const q of KN_QUESTS) {
    assert.ok(meetsRequire(q, progress), `${q.id} se ne može početi nakon prethodnih dijelova`);
    progress.quests[q.id] = { status: 'done' };
  }
  // dijelovi 8, 9 i 10 mogu se raditi bilo kojim redom, a 11. čeka sva tri
  const bez = { quests: Object.fromEntries(KN_QUESTS.slice(0, 9).map((q) => [q.id, { status: 'done' }])), flags: {}, xp: 1e6 };
  assert.equal(meetsRequire(KN_QUESTS[10], bez), false);
});

test('tekstovi nemaju ćirilicu, a postignuća i sjećanja su povezana', () => {
  assert.ok(!/[\u0400-\u04FF]/.test(JSON.stringify([QUESTOVI, KN_NPCS, GJ_NPCS, ST_NPCS, BS_NPCS, BS_ZONES, BS_PAMTI, GJ_ZONES, ST_ZONES, GJ_PLOCE, KN_PAMTI])));
  for (const a of [...KN_ACHIEVEMENTS, ...BS_ACHIEVEMENTS]) assert.ok(ACHIEVEMENTS.includes(a), a.id);
  const zastavice = new Set(ALL_QUESTS.flatMap((q) => q.steps.flatMap((s) => [s.setFlag, ...(s.opcije || []).map((o) => o.setFlag)])));
  for (const [id, l] of Object.entries({ ...KN_PAMTI, ...BS_PAMTI })) {
    assert.ok(NPC[id], id);
    for (const [f] of l) assert.ok(zastavice.has(f), `${id}: nitko ne postavlja ${f}`);
  }
  for (const n of [...ST_NPCS, ...GJ_NPCS, ...BS_NPCS]) for (const f of [n.requiresFlag, n.hideIfFlag]) if (f) assert.ok(zastavice.has(f), `${n.id}: ${f}`);
});

test('novi krajevi su poznati poslužitelju, karti i brzom putovanju', () => {
  for (const r of ['gajna', 'stribor', 'basne']) {
    assert.ok(REGIONS.includes(r));
    assert.ok(REGION_INFO[r].lockHint);
    assert.ok(FAST_TRAVEL.some((f) => f.region === r));
    const b = worlds[r].bounds;
    for (const f of FAST_TRAVEL.filter((p) => p.region === r)) assert.equal(worlds[r].zoneAt(f.x, f.z).id, f.zone, `${f.id} nije u svojoj zoni`);
    assert.ok(b.minX < 0 && b.maxX > 0);
  }
});

function ciljevi(region) {
  const out = [];
  for (const n of ALL_NPCS) if (n.region === region) out.push({ id: n.id, x: n.x, z: n.z });
  for (const q of ALL_QUESTS) {
    q.steps.forEach((s, i) => {
      if ((s.region || q.region) !== region) return;
      for (const k of ['spots', 'points', 'targets']) (s[k] || []).forEach((p, j) => { if (p.x != null) out.push({ id: `${q.id}#${i}.${j}`, x: p.x, z: p.z }); });
      if (s.x != null) out.push({ id: `${q.id}#${i}`, x: s.x, z: s.z });
      if (s.od) out.push({ id: `${q.id}#${i} od`, ...s.od }, { id: `${q.id}#${i} do`, ...s.do });
    });
  }
  return out;
}
function nedostizni(world, od, popis) {
  const nav = new NavGrid(world);
  return popis.map((c) => {
    const p = nav.findPath(od.x, od.z, c.x, c.z);
    if (!p) return `${c.id} (${c.x}, ${c.z}): nema puta`;
    const [lx, lz] = p[p.length - 1];
    const d = Math.hypot(lx - c.x, lz - c.z);
    return d > 3 ? `${c.id} (${c.x}, ${c.z}): put staje ${d.toFixed(1)} m prije` : null;
  }).filter(Boolean);
}

test('do svakog cilja na Gajni vodi put, i prije i poslije vode', () => {
  const popis = [...ciljevi('gajna'), ...GJ_PLOCE];
  for (const voda of [false, true]) {
    worlds.gajna.setVoda(voda, true);
    assert.deepEqual(nedostizni(worlds.gajna, GJ_SPAWN, popis), [], `voda: ${voda}`);
  }
  worlds.gajna.setVoda(false, true);
});

test('do svakog cilja u Šumi Striborovoj vodi put', () => {
  const w = worlds.stribor;
  assert.deepEqual(nedostizni(w, ST_SPAWN, [...ciljevi('stribor'), ST_IZLAZ]), []);
  // zid župana Jurine zaustavlja psa dok quest ne kaže drukčije
  const { x, z } = ST.vrt;
  assert.ok(w.isBlocked(x, z + 6.5, 0.42, stTlo(x, z + 6.5)));
  w.setZid(true);
  assert.ok(!w.isBlocked(x, z + 6.5, 0.42, stTlo(x, z + 6.5)));
  assert.deepEqual(nedostizni(w, ST_SPAWN, [{ id: 'sredina vrta', x, z }]), []);
  w.setZid(false);
  assert.ok(w.isBlocked(x, z + 6.5, 0.42, stTlo(x, z + 6.5)));
});

test('do svakog cilja u Dolini basni vodi put, i prije i poslije questova', () => {
  const w = worlds.basne;
  assert.deepEqual(nedostizni(w, BS_SPAWN, ciljevi('basne')), []);
  assert.deepEqual(BS_KIPOVI.map((k) => k.quest).sort(), BS_QUESTS.filter((q) => !['bs_dolazak', 'bs_vecer'].includes(q.id)).map((q) => q.id).sort(), 'svaka basna ima svoj kip');
});

test('novi ciljevi u starim krajevima su dostupni', () => {
  const nasi = new Set([...KN_QUESTS, ...GJ_QUESTS, ...BS_QUESTS].map((q) => q.id));
  for (const [r, od] of [['brod', { x: 0, z: 20 }], ['vinogorje', { x: 0, z: 60 }], ['poloj', { x: 0, z: 56 }], ['ramarin', { x: -52, z: 66 }], ['dilj', { x: 0, z: 118 }]]) {
    const popis = ciljevi(r).filter((c) => nasi.has(c.id.split('#')[0]) || c.id.startsWith('kn_') || c.id.startsWith('gj_') || c.id.startsWith('bs_'));
    if (r === 'brod') popis.push({ id: 'knjiga', ...KN_KNJIGA }, { id: 'povratak', ...KN_POVRATAK }, { id: 'povratak bibliobusom', ...BS_POVRATAK });
    assert.ok(popis.length, r);
    assert.deepEqual(nedostizni(worlds[r], od, popis), [], r);
  }
});

test('staze su prohodne, a Čardak se može popeti', () => {
  for (const [staze, tlo] of [[GJ_STAZE, gjTlo], [ST_STAZE, stTlo], [BS_STAZE, bsTlo]]) {
    for (const s of staze) {
      for (let i = 0; i < s.pts.length - 1; i++) {
        const [ax, az] = s.pts[i];
        const [bx, bz] = s.pts[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        for (let t = 0; t + 1 < L; t++) {
          const d = Math.abs(tlo(ax + ((bx - ax) * (t + 1)) / L, az + ((bz - az) * (t + 1)) / L) - tlo(ax + ((bx - ax) * t) / L, az + ((bz - az) * t) / L));
          assert.ok(d < 1.6, `${s.id} dio ${i} na ${t} m: ${d.toFixed(2)}`);
        }
      }
    }
  }
  // penjanje: korak po korak uz stube prema zapadu
  const w = worlds.gajna;
  let y = gjTlo(20, 4);
  for (let x = 20; x > 10; x -= 0.1) {
    assert.ok(!w.isBlocked(x, 4, 0.42, y), `stube zapinju na x=${x.toFixed(1)}, y=${y.toFixed(2)}`);
    y = Math.max(gjTlo(x, 4), w.supportAt(x, 4, y));
  }
  assert.ok(y > gjTlo(10, 4) + 3.4, `pas je tek na ${y.toFixed(2)}`);
});

test('dostave se mogu stići trkom, ali nisu prelagane', () => {
  const lose = [];
  for (const q of QUESTOVI) {
    q.steps.forEach((s, i) => {
      if (s.type !== 'dostava') return;
      const put = new NavGrid(worlds[regijaKoraka(q, s)]).findPath(s.od.x, s.od.z, s.do.x, s.do.z);
      let d = 0;
      for (let k = 1; k < put.length; k++) d += Math.hypot(put[k][0] - put[k - 1][0], put[k][1] - put[k - 1][1]);
      const brzina = d / s.vrijeme;
      if (brzina < 3.6 || brzina > 6.2) lose.push(`${q.id}#${i}: ${d.toFixed(0)} m u ${s.vrijeme} s = ${brzina.toFixed(1)} m/s`);
    });
  }
  assert.deepEqual(lose, []);
});
