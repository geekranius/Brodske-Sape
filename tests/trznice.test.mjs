// Tržnice i razrađeni questovi: pravila cijena, dnevna ponuda, narudžbe, dostupnost svakog mjesta,
// vremena dostave i prolazak svih novih koraka (izbor, donesi, dostava) lažnom igrom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const C = await js('content.js');
const S = await js('trznice-sadrzaj.js');
const L = await js('trznice-logika.js');
const Z = await js('zanat.js');
const D = await js('questovi-dodatak.js');
const { Koraci } = await js('koraci.js');
const { NavGrid } = await js('pathfind.js');
const { stepHow } = await js('ui.js');
document.body = { classList: { contains: () => false } }; // ui.js pita je li mobitel
const DANI = Array.from({ length: 60 }, (_, i) => L.danas(new Date(2026, 11, 22 + i)));
const novi = [...S.TRZ_QUESTS, ...D.DODATNI_KORACI.map((d) => C.QUEST_BY_ID[d.quest])];

test('ponuda i cijene su iste za sve igrače istog dana, a mijenjaju se iz dana u dan', () => {
  for (const r of S.TRZNICE_IDS) {
    assert.deepEqual(L.ponuda(r, DANI[0]), L.ponuda(r, DANI[0]));
    assert.ok(new Set(DANI.map((d) => JSON.stringify(L.ponuda(r, d)))).size > 40, r);
    for (const d of DANI) {
      const p = L.ponuda(r, d);
      assert.equal(new Set(p.map((x) => x.key)).size, p.length, `dvostruka stavka ${r} ${d}`);
      for (const x of p) assert.ok(L.opisStvari(x.kind, x.id).name && x.cijena > 0, x.key);
    }
  }
});

test('trgovina među krajevima se isplati, a preprodaja na istom mjestu nikad', () => {
  for (const d of DANI) {
    for (const id of S.ROBA_IDS) {
      const najmanje = L.cijenaZa(L.nabavna(id, d), { shop: 0.5, ugled: 999, cjenkanje: 0.18 });
      assert.ok(najmanje >= L.otkupna(S.DOMA[id], id, d), `${id} ${d}: preprodaja kod kuće`);
      assert.ok(L.najboljaProdaja(id, d)[0].cijena > L.nabavna(id, d), `${id} ${d}: nema zarade`);
    }
    for (const r of S.TRZNICE_IDS) {
      for (const x of L.ponuda(r, d)) {
        const min = L.cijenaZa(x.cijena, { shop: 0.5, ugled: 999, cjenkanje: 0.18, akcija: x.akcija });
        const natrag = Z.sellPrice(x.kind, x.id, { sellMore: 0.6 }) * x.n;
        assert.ok(min >= natrag, `${r} ${x.key}: kupi ${min}, prodaj u radionici ${natrag}`);
      }
    }
  }
});

test('narudžbe traže samo ono što pas može nabaviti', () => {
  for (const r of S.TRZNICE_IDS) for (const d of DANI) {
    for (const krajevi of [[r], ['brod', r], S.TRZNICE_IDS]) {
      const n = L.narudzbe(r, d, krajevi);
      assert.equal(n.length, 3);
      assert.equal(new Set(n.map((o) => o.tko)).size, 3);
      for (const o of n) {
        if (o.kind === 'roba') assert.ok(krajevi.includes(S.DOMA[o.sto]) && S.DOMA[o.sto] !== r && o.n <= L.ZALIHA);
        assert.ok(L.opisStvari(o.kind, o.sto).name && L.gdjeNabaviti(o.kind, o.sto) && o.nagrada.bones > 0);
      }
    }
  }
});

test('stanje: stari napredak dobije tržnicu, a novi dan briše samo dnevne brojače', () => {
  const p = {};
  const s = L.stanjeTrznica(p, '2026-12-22');
  assert.equal(L.kapacitet(s), 8);
  s.roba.vez = 3;
  s.ugled.brod = 90;
  s.kup.brod = { vez: 3 };
  s.cjen.trz_manda = { popust: 0.1 };
  const t = L.stanjeTrznica(p, '2026-12-23');
  assert.deepEqual([t.roba.vez, t.ugled.brod, t.kup, t.cjen], [3, 90, {}, {}]);
  assert.equal(L.razinaUgleda(90).name, 'Stalni kupac');
  L.stanjeTrznica({ trznica: { roba: { nepoznato: 2 }, kolica: 99 } });
});

test('cjenkanje: zlato u sredini, ništa izvan polja', () => {
  const p = L.poljeCjenkanja(5, () => 0.5);
  assert.equal(L.ishodCjenkanja(p.sredina, p).vrsta, 'zlato');
  assert.equal(L.ishodCjenkanja(p.sredina + p.sirina * 0.4, p).vrsta, 'dobro');
  assert.equal(L.ishodCjenkanja(p.sredina + p.sirina, p).popust, 0);
  for (let t = 0; t < 9; t += 0.1) assert.ok(L.kazaljka(t) >= 0 && L.kazaljka(t) <= 1);
});

test('svaki korak ima uputu, postojeće likove i ispravne odluke', () => {
  for (const q of novi) {
    assert.ok(C.NPC_BY_ID[q.giver], q.id);
    q.steps.forEach((s, i) => {
      const id = `${q.id}#${i}`;
      assert.ok(stepHow(q, i).length > 15, `${id} nema upute`);
      if (s.npc) assert.ok(C.NPC_BY_ID[s.npc], `${id}: ${s.npc}`);
      if (s.izvor) assert.ok(C.NPC_BY_ID[s.izvor], `${id}: ${s.izvor}`);
      if (s.type === 'talkMany') for (const n of s.targets) assert.ok(C.NPC_BY_ID[n], `${id}: ${n}`);
      if (s.type === 'izbor') {
        const krivi = s.opcije.filter((o) => o.krivo);
        assert.ok(krivi.length < s.opcije.length, id);
        if (krivi.length) assert.equal(s.opcije.filter((o) => o.tocno).length, 1, id);
        for (const o of s.opcije) assert.ok(o.krivo || o.odgovor?.length, `${id}: ${o.label}`);
      }
      for (const k of ['spots', 'points']) if (s[k]) assert.ok(s[k].length >= s.count, id);
    });
  }
  const zastavice = new Set(C.ALL_QUESTS.flatMap((q) => q.steps.flatMap((s) => [s.setFlag, ...(s.opcije || []).map((o) => o.setFlag)])));
  for (const [npc, l] of Object.entries(D.PAMTI)) {
    assert.ok(C.NPC_BY_ID[npc], npc);
    for (const [f] of l) assert.ok(zastavice.has(f), `${npc}: ${f}`);
  }
});

test('do svakog trgovca i cilja dolazi se pješice, a dostava stiže na vrijeme', () => {
  const nav = {};
  const lose = [];
  const put = (r, a, b) => {
    nav[r] ??= new NavGrid(worlds[r]);
    const p = nav[r].findPath(a.x, a.z, b.x, b.z);
    if (!p) return null;
    let d = 0;
    let [px, pz] = [a.x, a.z];
    for (const [x, z] of p) {
      d += Math.hypot(x - px, z - pz);
      [px, pz] = [x, z];
    }
    return Math.hypot(px - b.x, pz - b.z) > 3 ? null : d;
  };
  const start = Object.fromEntries(S.TRZNICE_IDS.map((r) => [r, S.uSvijet(S.TRZNICE[r], S.RASPORED.dolazak)]));
  const ulaz = { brod: C.SPAWN, poloj: C.POLOJ_SPAWN, ramarin: C.RAMARIN_SPAWN, vinogorje: C.VINOGORJE_SPAWN, dilj: C.DILJ_SPAWN, papuk: C.PAPUK_SPAWN, divljina: C.DV_SPAWN };
  for (const r of S.TRZNICE_IDS) if (put(r, ulaz[r], start[r]) == null) lose.push(`tržnica ${r} od ulaza`);
  for (const n of S.TRZ_NPCS) if (put(n.region, start[n.region], n) == null) lose.push(n.id);
  for (const q of novi) q.steps.forEach((s, i) => {
    const r = s.region || q.region || 'brod';
    for (const k of ['spots', 'points', 'targets']) for (const p of s[k] || []) if (p.x != null && put(r, start[r], p) == null) lose.push(`${q.id}#${i} (${p.x}, ${p.z})`);
    if (s.type !== 'dostava') return;
    if (put(r, start[r], s.od) == null) lose.push(`${q.id}#${i} paket`);
    const d = put(r, s.od, s.do);
    if (d == null) lose.push(`${q.id}#${i} nema puta`);
    else if (d / 6.2 > s.vrijeme) lose.push(`${q.id}#${i}: ${d.toFixed(0)} m za ${s.vrijeme} s, treba ${Math.ceil(d / 6.2)}`);
    else if (d / 3.6 < s.vrijeme) lose.push(`${q.id}#${i}: prelagano, ${d.toFixed(0)} m za ${s.vrijeme} s`);
  });
  assert.deepEqual(lose, []);
});

test('tržnica i ciljevi u Divljini nisu na parcelama na kojima igrači grade', async () => {
  const { PARCELE, PARCELA } = await js('divljina-teren.js');
  const t = S.TRZNICE.divljina;
  const tocke = [];
  for (let x = -8.5; x <= 8.5; x += 0.5) for (const z of [-2.6, 0, 3.3]) tocke.push(S.uSvijet(t, { x, z }));
  for (const q of S.TRZ_QUESTS) if (q.region === 'divljina') for (const s of q.steps) tocke.push(...(s.spots || []), ...(s.targets || []));
  for (const p of tocke) assert.ok(!PARCELE.some((o) => p.x > o.x0 - 1 && p.x < o.x0 + PARCELA.size + 1 && p.z > o.z0 - 1 && p.z < o.z0 + PARCELA.size + 1), JSON.stringify(p));
});

// ------------------------------------------------------------------ prolazak koraka
function laznaIgra() {
  const g = {
    progress: { quests: {}, flags: {}, bones: 0 }, pos: { x: 0, y: 0, z: 0 }, region: 'brod', time: 0, objectiveGroups: [], log: [],
    world: { groundHeight: () => 0 }, scene: { add() {}, remove() {} },
    audio: new Proxy({}, { get: () => () => {} }), effects: new Proxy({}, { get: () => () => {} }),
    ui: { dlg: null, modalOpen: false, toast: (t) => g.log.push(t), openDialogue(d) { this.dlg = d; }, closeDialogue() { const d = this.dlg; this.dlg = null; d?.onClose?.(); }, get dialogueOpen() { return !!this.dlg; } },
    mats: {}, zanat: { count: (k, id) => g.mats[id] || 0, take: (k, id, n) => { g.mats[id] -= n; }, put: (k, id, n) => { g.mats[id] = (g.mats[id] || 0) + n; } },
    trznice: { s: { roba: {} }, dajRobu: (id, n) => { g.trznice.s.roba[id] = (g.trznice.s.roba[id] || 0) + n; }, dodajUgled() {} },
    setFlag: (f) => { g.progress.flags[f] = true; }, addXp() {}, addTreat() {}, updateHud() {}, saveSoon() {}, selectQuest() {}, refreshQuestVisuals() {}, updateTracker() {},
    activeQuests: () => Object.keys(g.progress.quests).filter((id) => g.progress.quests[id].status === 'active').map((id) => C.QUEST_BY_ID[id]),
    zavrseno: 0,
    finishStep(id) { this.progress.quests[id].step += 1; this.zavrseno += 1; },
  };
  g.koraci = new Koraci(g);
  return g;
}
const biraj = (g, i) => g.ui.dlg.options[i].action();

test('odluka: svaki odgovor završi korak točno jednom, krivi nikad', () => {
  for (const q of novi) q.steps.forEach((s, i) => {
    if (s.type !== 'izbor') return;
    const npc = C.NPC_BY_ID[s.npc || q.giver];
    s.opcije.forEach((o, k) => {
      const g = laznaIgra();
      const st = (g.progress.quests[q.id] = { status: 'active', step: i });
      assert.ok(g.koraci.razgovor(npc, q, st, s), q.id);
      biraj(g, k);
      if (o.krivo) {
        assert.equal(g.ui.dlg.lines[0], o.krivo);
        biraj(g, 0);
        assert.equal(g.zavrseno, 0);
        assert.ok(g.ui.dlg.options.length === s.opcije.length);
      } else {
        biraj(g, 0);
        assert.equal(g.zavrseno, 1, `${q.id}#${i} ${o.label}`);
        if (o.setFlag) assert.ok(g.progress.flags[o.setFlag]);
      }
    });
  });
});

test('donesi: bez stvari ne prolazi, s njima ih predaje', () => {
  for (const q of novi) q.steps.forEach((s, i) => {
    if (s.type !== 'donesi') return;
    const g = laznaIgra();
    const st = (g.progress.quests[q.id] = { status: 'active', step: i });
    const npc = C.NPC_BY_ID[s.npc];
    g.koraci.razgovor(npc, q, st, s);
    biraj(g, 0);
    assert.equal(g.zavrseno, 0);
    for (const t of s.treba) t.kind === 'roba' ? g.trznice.dajRobu(t.id, t.n) : g.zanat.put(t.kind, t.id, t.n);
    g.koraci.razgovor(npc, q, st, s);
    biraj(g, 0);
    assert.equal(g.zavrseno, 1);
    for (const t of s.treba) assert.equal(g.koraci.ima(t), 0);
  });
});

test('dostava: stigne na vrijeme, istekne ili se prekine teleportom', () => {
  const q = C.QUEST_BY_ID.trz_sir;
  const s = q.steps[0];
  const nova = () => {
    const g = laznaIgra();
    g.region = 'ramarin';
    g.progress.quests[q.id] = { status: 'active', step: 0 };
    Object.assign(g.pos, s.od);
    g.koraci.interactions()[0].run();
    return g;
  };
  const vozi = (g, sek) => { // ravno prema cilju, 7 m/s
    for (let t = 0; t < sek && g.koraci.nosi; t += 0.1) {
      const d = Math.hypot(s.do.x - g.pos.x, s.do.z - g.pos.z);
      g.pos.x += ((s.do.x - g.pos.x) / d) * 0.7;
      g.pos.z += ((s.do.z - g.pos.z) / d) * 0.7;
      g.time += 0.1;
      g.koraci.update(0.1);
    }
  };
  let g = nova();
  vozi(g, 40);
  assert.equal(g.zavrseno, 1);
  g = nova();
  for (let t = 0; t < s.vrijeme + 1; t++) g.koraci.update(1);
  assert.equal(g.zavrseno, 0);
  assert.ok(!g.koraci.nosi && g.koraci.interactions().length === 1, 'smije pokušati opet');
  g = nova();
  Object.assign(g.pos, s.do);
  g.koraci.update(0.1);
  assert.equal(g.zavrseno, 0, 'teleport ne vrijedi');
});
