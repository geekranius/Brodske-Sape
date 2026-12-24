// Vještine, statsi i nagrade rade ono što piše: sposobnosti imaju kod, nagrade za razine su u punoj
// snazi kad ih pas dobije, a bodovi i kosti se ne mogu množiti u nedogled.
import './pomoc/svjetovi.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const js = new URL('../public/js/', import.meta.url);
const C = await import('../public/js/content.js');
const { TREE } = await import('../public/js/stablo.js');
const { ADD_STATS } = await import('../public/js/fx.js');
const { Game } = await import('../public/js/game.js');
const { Radionica } = await import('../public/js/radionica.js');
const { popraviPut, nagradaRazine } = await import('../public/js/napredak-podaci.js');
const { ucinakRazine } = await import('../public/js/oprema-logika.js');
const { sellPrice } = await import('../public/js/zanat.js');
const { kostiZaKost, nagradaTreninga, POPUST_NAJVISE, PUNIH_NA_DAN } = await import('../public/js/nagrade.js');
const { korakEnergije, EN } = await import('../public/js/energija.js');
const { VJESTINE } = await import('../public/js/gradnja-podaci.js');

const izvor = readdirSync(js).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(new URL(f, js), 'utf8')]);

function pas({ razina = 1, tree = [], equipped = {} } = {}) {
  const g = Object.create(Game.prototype);
  g.dogId = 'koda';
  g.progress = { xp: C.LEVELS[razina - 1].xp, equipped, itemMods: {}, tree: { n: tree }, zanat: { xp: 0, n: [] }, attrs: {}, buffs: [], put: popraviPut({}), inventory: { equipment: [], spare: {}, treats: {} } };
  g.drugiIgraci = () => [];
  g.zanat = Object.create(Radionica.prototype);
  g.zanat.g = g;
  return g;
}

test('svaka vještina u stablu mijenja pravi stat', () => {
  const prije = pas().getStats();
  for (const n of Object.values(TREE.nodes)) {
    if (n.id === 'snaga_start') continue; // Kodin početak je već uključen
    const s = pas({ tree: [n.id] }).getStats();
    for (const [k, v] of Object.entries(n.fx)) {
      if (k === 'attrs' || k === 'flags') continue;
      assert.ok(k in s, `${n.id}: nema statsa ${k}`);
      if (n.fx.attrs) continue;
      const dobio = ADD_STATS.includes(k) ? s[k] - prije[k] : s[k] / prije[k] - 1;
      assert.ok(Math.abs(dobio - v) < 1e-6, `${n.id}: ${k} daje ${dobio}, a piše ${v}`);
    }
    for (const f of n.fx.flags || []) assert.ok(s.flags.has(f), `${n.id}: ${f}`);
  }
});

test('svaka posebna sposobnost i svaka vještina Divljine imaju kod koji ih koristi', () => {
  const zastavice = new Set();
  for (const n of Object.values(TREE.nodes)) for (const f of n.fx.flags || []) zastavice.add(f);
  for (const it of Object.values(C.ITEMS)) for (const f of it.flags || []) zastavice.add(f);
  assert.ok(zastavice.has('reflect') && zastavice.has('waterproof'));
  for (const f of zastavice) assert.ok(izvor.some(([, s]) => s.includes(`has('${f}')`)), `sposobnost ${f} ne radi ništa`);
  for (const v of VJESTINE) assert.ok(izvor.some(([, s]) => s.includes(`, '${v.id}')`) || s.includes(`vj: ['${v.id}'`)), `vještina ${v.id} ne radi ništa`);
});

test('oprema za razinu je u punoj snazi kad je pas dobije', () => {
  let n = 0;
  for (let r = 2; r <= 50; r++) {
    const id = nagradaRazine(r).oprema;
    if (!id) continue;
    n++;
    assert.equal(ucinakRazine(id, {}, r), 1, id);
  }
  assert.ok(n >= 5);
  // nagrade iz priče „Zvijezde Velikog Psa” (najranija razina na kojoj se dobiju, pa do kraja priče)
  for (const [id, r] of [['charm_furud', 43], ['charm_veliki_pas', 50]]) assert.equal(ucinakRazine(id, {}, r), 1, id);
});

test('trening daje bod za stablo samo prvih pet puta, a nagrada u danu pada', () => {
  const p = { stats: { trainingRuns: 0 } };
  const st = { xp: 1, bones: 1 };
  let bodova = 0;
  const kosti = [];
  for (let i = 0; i < 30; i++) {
    p.stats.trainingRuns += 1;
    const n = nagradaTreninga(p, 1, st);
    bodova += n.bod;
    kosti.push(n.bones);
  }
  assert.equal(bodova, C.TRAINING.bodova);
  assert.equal(kosti[0], C.TRAINING.reward.bones);
  assert.ok(kosti[PUNIH_NA_DAN] < kosti[0] / 2);
});

test('kupovanjem i prodajom u istoj trgovini kosti se ne množe', () => {
  const craft = { sellMore: 0.6 };
  for (const t of C.SHOP.treats) assert.ok(sellPrice('treat', t.id, craft) * t.qty <= Math.round(t.price * (1 - POPUST_NAJVISE)), t.id);
  for (const id of C.SHOP.items) assert.ok(sellPrice('item', id, craft) <= Math.round(C.ITEMS[id].price * (1 - POPUST_NAJVISE)), id);
  const g = pas();
  g.getStats = () => ({ shop: 0.3 });
  assert.equal(g.shopPrice(100), 60);
});

test('bonus na kosti vrijedi i za jednu kost s poda', () => {
  assert.equal(kostiZaKost(1, () => 0), 1);
  assert.equal(kostiZaKost(1.2, () => 0.1), 2);
  assert.equal(kostiZaKost(1.2, () => 0.5), 1);
  assert.equal(kostiZaKost(2.5, () => 0.9), 2);
  assert.equal(kostiZaKost(0.8, () => 0), 1);
});

test('vodootporan pas se plivanjem ne umara', () => {
  const u = { max: 100, pliva: true, giba: true };
  const s = korakEnergije({ e: 50, iscrpljen: false, mir: 0 }, 1, { ...u });
  assert.equal(s.e, 50 - EN.plivanje);
  assert.ok(korakEnergije({ e: 50, iscrpljen: false, mir: 0 }, 1, { ...u, vodootporan: true }).e >= 50);
});

test('Noćne oči: sjene se na karti vide 20 m dalje po razini', async () => {
  const { Gradnja } = await import('../public/js/gradnja.js');
  const d = (razina) => Gradnja.prototype.sjeneNaKarti.call({ g: { pos: { x: 0, z: 0 } }, st: { vj: { nocne_oci: razina } }, sjene: new Map([10, 30, 50, 70].map((x) => [x, { x, z: 0 }])) }).length;
  assert.deepEqual([d(0), d(1), d(2)], [1, 2, 3]);
});

test('nanjušeni put ostaje na minimapi samo uz opremu za to', () => {
  const g = pas();
  g.region = 'brod';
  g.time = 1;
  g.pos = { x: 0, z: 0 };
  g.nanjuseno = { x: 30, z: 0, region: 'brod', pts: [[0, 0], [30, 0]], at: 5 };
  g.statsNow = { flags: new Set(['reflect']) };
  assert.equal(g.putNaKarti().length, 2);
  g.pos.x = 28;
  assert.equal(g.putNaKarti(), null, 'kad pas stigne, put nestane');
  g.nanjuseno = { x: 30, z: 0, region: 'brod', pts: [], at: 5 };
  g.pos.x = 0;
  g.statsNow = { flags: new Set() };
  assert.equal(g.putNaKarti(), null);
});
