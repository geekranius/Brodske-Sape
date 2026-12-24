// Svaki igrač ima svoje škrinje i resurse: tko prvi otvori ili izgrebe, drugome ništa ne uzme,
// a ista nagrada ne može se uzeti dvaput (ponovni ulazak, drugi server, pukla veza).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
import { GameHost } from '../public/js/hostcore.js';
import { popraviStanje, cistiSrusene, UZETE_MAX } from '../public/js/gradnja-logika.js';

const { THREE, worlds, js } = await sviSvjetovi();
const { Tamnica } = await js('tamnica.js');
const { Dungeon } = await js('dungeon.js');
const { Maze } = await js('maze.js');
const { TAMNICE_SPECS } = await js('razine.js');

const cekaj = () => new Promise((r) => setTimeout(r, 0));

function server(t) {
  const h = new GameHost({ store: {} });
  h.staniOtkucaj();
  t.after(() => h.stop());
  return h;
}

// igrač s pravom vezom do servera i lažnom igrom; `napredak` putuje s njim na drugi server
async function igrac(h, name, dogId, region, Vrsta, spec, napredak = { flags: {}, quests: {} }) {
  const slusaju = {};
  const toasts = [];
  const primljeno = [];
  const c = h.connect({
    send: (m) => {
      const k = JSON.parse(JSON.stringify(m));
      primljeno.push(k);
      for (const f of slusaju[k.t] || []) f(k);
    },
    close() {},
  });
  const nista = () => {};
  const game = {
    worlds, region, playerName: name, time: 0, grounded: true, moveDir: null, anim: 'idle',
    net: { on: (k, f) => (slusaju[k] = slusaju[k] || []).push(f), send: (m) => h.receive(c, m) },
    netHandlers: [], audio: {}, remotes: new Map(),
    ui: { toast: (x) => toasts.push(x), openDialogue: nista, closeDialogue: nista, addChat: nista },
    effects: { burst: nista, confetti: nista, dust: nista, ring: nista },
    pos: new THREE.Vector3(), vel: new THREE.Vector3(),
    attrTotal: () => 3, setFlag: (f) => (napredak.flags[f] = true), progress: napredak,
    levelInfo: { level: 10 }, getStats: () => ({ bones: 1, xp: 1 }),
    addXp: nista, addEquipment: nista, unlock: (id) => (napredak.ach = { ...napredak.ach, [id]: 1 }), updateHud: nista, saveSoon: nista,
  };
  h.receive(c, { t: 'join', name, dogId });
  await cekaj();
  const m = new Vrsta(game, spec);
  m.onEnter();
  const idi = (x, z) => {
    game.pos.set(x, worlds[region].groundHeight(x, z), z);
    h.receive(c, { t: 'state', x, y: game.pos.y, z, ry: 0, region, anim: 'idle' });
  };
  return { c, game, m, toasts, primljeno, idi, napredak };
}
const vidi = (a, b) => a.game.remotes.set('x', { region: b.game.region, target: { x: b.game.pos.x, y: b.game.pos.y, z: b.game.pos.z } });

const SVE = [
  ...TAMNICE_SPECS.map((s) => [s.id, Tamnica, { ...s, chestRequires: () => true }, s.chest]),
  ['katakombe', Dungeon, undefined, { x: 0, z: -88.5 }],
  ['labirint', Maze, undefined, { x: 0, z: -46 }],
];
for (const [id, Vrsta, spec, C] of SVE) {
  test(`${id}: svaki pas otvori svoju škrinju, a nitko dvaput`, async (t) => {
    const h = server(t);
    const a = await igrac(h, 'Ana', 'roxy', id, Vrsta, spec);
    const b = await igrac(h, 'Bruno', 'mo', id, Vrsta, spec);
    t.after(() => [a, b].forEach((p) => p.m.dispose()));
    a.idi(C.x, C.z + 2);
    b.idi(C.x, C.z + 3);
    vidi(a, b);
    vidi(b, a);
    a.m.openChest();
    assert.ok(a.m.st.ch);
    assert.ok(a.napredak.bones > 0);
    // Bruno je uz nju, ali mu je škrinja i dalje puna i zatvorena
    assert.ok(!b.m.st.ch, 'tuđe otvaranje ne otvara moju');
    assert.ok(!b.napredak.bones);
    assert.ok(b.toasts.some((x) => /Ana/.test(x.title)), 'javi da je Ana otvorila svoju');
    // Ana ode, a Bruno otvori svoju i dobije isto, zajedno s bonusom
    a.idi(0, 10);
    b.game.remotes.clear();
    b.m.openChest();
    assert.equal(b.napredak.bones, a.napredak.bones);
    // onaj koji dođe tek sada dobije svoju punu škrinju
    const v = await igrac(h, 'Cvita', 'balto', id, Vrsta, spec);
    t.after(() => v.m.dispose());
    v.idi(C.x, C.z + 2);
    assert.ok(!v.m.st.ch);
    assert.ok(!v.primljeno.some((m) => m.t === 'objs' && m.list.some(([k]) => k === 'ch')));
    v.m.openChest();
    assert.ok(v.napredak.bones > 0);
    // dvaput: isti ulazak, ponovni ulazak i drugi server
    const imao = b.napredak.bones;
    b.m.openChest();
    b.m.reset();
    b.m.openChest();
    const h2 = server(t);
    const b2 = await igrac(h2, 'Bruno', 'mo', id, Vrsta, spec, JSON.parse(JSON.stringify(b.napredak)));
    t.after(() => b2.m.dispose());
    b2.idi(C.x, C.z + 2);
    b2.m.openChest();
    assert.equal(b.napredak.bones, imao);
    assert.equal(b2.napredak.bones, imao);
  });
}

test('izgrebeni izvor ne putuje drugim igračima, ni od stare verzije igre', async (t) => {
  const h = server(t);
  const a = await igrac(h, 'Ana', 'roxy', 'katakombe', Dungeon);
  const b = await igrac(h, 'Bruno', 'mo', 'katakombe', Dungeon);
  t.after(() => [a, b].forEach((p) => p.m.dispose()));
  for (const p of [a, b]) h.receive(p.c, { t: 'state', x: 0, y: 0, z: 0, ry: 0, region: 'divljina', anim: 'idle' });
  b.primljeno.length = 0;
  h.receive(a.c, { t: 'obj', region: 'divljina', id: 'dv12', s: { u: Date.now() + 1e5 } });
  assert.ok(!b.primljeno.some((m) => m.t === 'obj'));
  h.receive(a.c, { t: 'obj', region: 'divljina', id: 'cu_vatromet', s: { n: 1 } });
  assert.ok(b.primljeno.some((m) => m.t === 'obj'), 'zajedničke igračke i dalje rade');
});

test('moji izgrebeni izvori i pokupljene sitnice ostaju u napretku', () => {
  const now = Date.now();
  const st = popraviStanje({ srusen: { 5: now + 60000, 6: now - 1, 7: now + 9e9, x: now + 60000 }, uzete: ['991:3,-4:1', 'krivo', 7] });
  assert.equal(st.srusen[5], now + 60000);
  assert.deepEqual(Object.keys(st.srusen), ['5', '7'], 'izrasli i neispravni otpadnu');
  assert.ok(st.srusen[7] <= Date.now() + 420000, 'krivi sat ne sakrije izvor zauvijek');
  assert.deepEqual(st.uzete, ['991:3,-4:1']);
  assert.equal(popraviStanje({ uzete: Array(2000).fill('1:0,0:0') }).uzete.length, UZETE_MAX);
  assert.deepEqual(cistiSrusene(null), {});
  assert.deepEqual(popraviStanje({}).srusen, {}, 'stari napredak bez polja');
});

test('tko ode ili promijeni kraj, sa sobom nosi svoje zajedničke objekte', async (t) => {
  const h = server(t);
  const pas = (name, dogId) => {
    const box = [];
    const c = h.connect({ send: (m) => box.push(JSON.parse(JSON.stringify(m))), close() {} });
    return { c, box, salji: (m) => h.receive(c, m) };
  };
  const a = pas('Ana', 'roxy');
  const b = pas('Bruno', 'mo');
  a.salji({ t: 'join', name: 'Ana', dogId: 'roxy' });
  b.salji({ t: 'join', name: 'Bruno', dogId: 'mo' });
  await new Promise((r) => setTimeout(r, 20));
  const u = (x, region) => x.salji({ t: 'state', x: 0, y: 0, z: 0, ry: 0, region });
  u(a, 'divljina');
  u(b, 'divljina');
  const moj = `le_${a.c.player.id}`.slice(0, 40);
  a.salji({ t: 'obj', region: 'divljina', id: moj, s: { v: 'zmaj', b: 1 } });
  a.salji({ t: 'obj', region: 'divljina', id: 'cu_vatromet', s: { n: 1 } });
  assert.deepEqual(b.box.at(-1).s, { n: 1 });
  u(a, 'papuk');
  assert.deepEqual(b.box.filter((m) => m.t === 'obj' && m.id === moj).map((m) => m.s), [{ v: 'zmaj', b: 1 }, null]);
  assert.deepEqual([...h.objs.get('divljina').keys()], ['cu_vatromet'], 'što nije njegovo, ostaje');
  // rezultat Zimskih igara: popis se očisti, ali ostalima se ne briše
  u(b, 'papuk');
  const igre = `oi:${a.c.player.id}`.slice(0, 33);
  a.salji({ t: 'obj', region: 'papuk', id: igre, s: { st: 'k', v: 41.2 } });
  h.dropPlayer(a.c.player.id, a.c.player);
  for (const [k, p] of [...h.players]) if (p === a.c.player) h.dropPlayer(k, p);
  assert.equal(h.objs.get('papuk').size, 0);
  assert.equal(b.box.filter((m) => m.t === 'obj' && m.id === igre && m.s === null).length, 0);
});
