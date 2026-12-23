// Donja traka u Divljini: izbor šapica, hrana na traci i čuvanje hrane da se ne potroši uzalud.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../public/js/gradnja-logika.js';
import { DIJELOVI } from '../public/js/gradnja-podaci.js';
import { TREATS } from '../public/js/content.js';
import { Hrana, jelo, popisJela, uzalud } from '../public/js/hrana.js';
import { brojZaMjesto, mjestoZaBroj } from '../public/js/brza-traka.js';

test('šapice: pas sam čuva skuplje, a ručni izbor se poštuje', () => {
  const st = L.popraviStanje({ imaSapice: { pruce: true, kremen: true } });
  assert.equal(st.sapNacin, 'auto');
  assert.equal(L.sapiceZaGrebanje(st, 'grm'), 'bose');
  assert.equal(L.sapiceZaGrebanje(st, 'breza'), 'pruce');
  assert.equal(L.sapiceZaGrebanje(st, 'hrast'), 'kremen');
  st.sapNacin = 'rucno';
  st.sapice = 'pruce';
  assert.equal(L.sapiceZaGrebanje(st, 'breza'), 'pruce');
  assert.equal(L.sapiceZaGrebanje(st, 'stijena'), null, 'preslabe se ne zamijene potajno');
  assert.equal(L.sapiceZa(st, 'stijena'), 'kremen');
});

test('šapice: sklonjene se ne nude i pas ih uzme samo kad druge ne mogu', () => {
  const st = L.popraviStanje({ imaSapice: { pruce: true, kremen: true }, sapSkrivene: { kremen: true, bose: true, izmisljene: true } });
  assert.deepEqual(L.dostupneSapice(st), ['bose', 'pruce']);
  assert.equal(L.sapiceZaGrebanje(st, 'breza'), 'pruce');
  assert.equal(L.sapiceZaGrebanje(st, 'stijena'), 'kremen');
  assert.equal(L.sapiceZaGrebanje(st, 'ruda'), null);
});

test('traka za gradnju ima samo dijelove: hrana s nje prijeđe na slobodna mjesta obične trake', () => {
  const brza = [{ p: 0 }, null, { p: 2 }, null, null, null, null, null];
  const st = L.popraviStanje({ hrana: 'r:kolac', brza, traka: [{ d: 'zid', m: 'drvo' }, { h: 't:kolacic' }, { h: 'r:kolac' }, { h: 'r:kamen' }, { d: 'luk' }] });
  assert.equal(st.traka.length, L.TRAKA_MJESTA);
  assert.ok(st.traka.every((x) => DIJELOVI[x.d] && !x.h));
  assert.deepEqual(st.traka.slice(0, 2), [{ d: 'zid', m: 'drvo' }, { d: 'luk' }], 'odabrani dijelovi ostaju prvi');
  assert.deepEqual(st.brza, [{ p: 0 }, { h: 'r:kolac' }, { p: 2 }, { h: 't:kolacic' }, null, null, null, null]);
  assert.ok(!('hrana' in st));
  const opet = L.popraviStanje(JSON.parse(JSON.stringify(st)));
  assert.deepEqual([opet.traka, opet.brza], [st.traka, st.brza]);
  assert.equal(new Set(L.TRAKA_POCETNA).size, 2 * L.TRAKA_RED, 'oba reda su puna i bez igračeva izbora');
});

function igra({ energija = null, treats = {}, res = {}, buffs = [] } = {}) {
  const g = {
    progress: { inventory: { treats }, buffs },
    poruke: [],
    audio: { success() {}, ui() {} },
    ui: { toast: (t) => g.poruke.push(t.title) },
    getStats: () => ({ buff: 1 }),
    consumeTreat: (id) => { treats[id]--; },
    gradnja: { zal: () => ({ res }), plati: (c) => { for (const k in c) res[k] -= c[k]; return true; }, spremi() {} },
  };
  if (energija) g.izdrzljivost = energija;
  g.hrana = new Hrana(g);
  return g;
}

test('hrana: bez energije se resursi ne nude, s njom da', () => {
  assert.deepEqual(popisJela(igra({ treats: { kolacic: 1 }, res: { kolac: 2 } })).map((j) => j.k), ['t:kolacic']);
  const e = { puna: false, opisHrane: () => '+40 % energije', pojedi: () => '+40 % energije' };
  const g = igra({ energija: e, treats: { kolacic: 1 }, res: { kolac: 2, kamen: 5 } });
  assert.deepEqual(popisJela(g).map((j) => j.k), ['t:kolacic', 'r:kolac']);
  assert.ok(g.hrana.sTrake('r:kolac'));
});

test('hrana: kad bi propala, prvi dodir upozori, a drugi pojede; brzi dvostruki dodir ne pojede dvije', () => {
  const res = { mrkva: 3 };
  const g = igra({ energija: { puna: true, opisHrane: () => '+10 %', pojedi: () => '+10 %' }, res });
  assert.ok(uzalud(g, 'r:mrkva'));
  assert.equal(g.hrana.sTrake('r:mrkva'), false);
  assert.equal(res.mrkva, 3);
  assert.equal(g.hrana.sTrake('r:mrkva'), true);
  assert.equal(res.mrkva, 2);
  g.izdrzljivost.puna = false;
  assert.equal(g.hrana.sTrake('r:mrkva'), false);
  assert.equal(res.mrkva, 2);
});

test('hrana: ista poslastica se čuva dok učinak traje, a pred kraj se smije obnoviti', () => {
  const treba = (udio) => uzalud(igra({ treats: { kolacic: 2 }, buffs: [{ id: 'kolacic', until: Date.now() + TREATS.kolacic.duration * 1000 * udio }] }), 't:kolacic');
  assert.equal(treba(0.9), true);
  assert.equal(treba(0.2), false);
  assert.equal(uzalud(igra({ treats: { kolacic: 2 } }), 't:kolacic'), false);
});

test('poslastica: učinak se upiše i kad getStats usput zamijeni popis učinaka', async () => {
  const src = await (await import('node:fs/promises')).readFile(new URL('../public/js/game.js', import.meta.url), 'utf8');
  const tijelo = src.slice(src.indexOf('  consumeTreat(id'), src.indexOf('  openInventory('));
  const g = {
    progress: { inventory: { treats: { kolacic: 2 } }, buffs: [], stats: {} },
    getStats() { this.progress.buffs = [...this.progress.buffs]; return { buff: 1 }; },
    dailyEvent() {}, checkAchievements() {}, updateHud() {}, saveSoon() {}, audio: { success() {} }, ui: { toast() {} },
  };
  new Function('TREATS', `return { ${tijelo} }`)(TREATS).consumeTreat.call(g, 'kolacic', false);
  assert.deepEqual(g.progress.buffs.map((b) => b.id), ['kolacic']);
  assert.equal(g.progress.inventory.treats.kolacic, 1);
});

test('obična traka: stari zapis dobije moći i svoju hranu, a svako mjesto preživi spremanje', () => {
  const st = L.popraviStanje({ hrana: 'r:kolac', traka: [{ d: 'zid' }, { h: 'r:kolac' }, { h: 't:kolacic' }] });
  assert.deepEqual(st.brza, [{ p: 0 }, { p: 1 }, { p: 2 }, { p: 3 }, { p: 4 }, { h: 'r:kolac' }, { h: 't:kolacic' }, null]);
  assert.equal(L.novoStanje().brza.length, L.BRZA_MJESTA);
  L.staviNaBrzu(st.brza, 0, { h: 't:kolacic' }); // već je na 7. mjestu: zamijene se
  assert.deepEqual([st.brza[0], st.brza[6]], [{ h: 't:kolacic' }, { p: 0 }]);
  L.staviNaBrzu(st.brza, 2, null);
  assert.deepEqual(L.popraviStanje(JSON.parse(JSON.stringify(st))).brza, st.brza);
  const lose = L.popraviStanje({ brza: [{ p: 9 }, { h: 'r:kamen' }, { p: 1 }, { p: 1 }, 'x', { h: '<b>' }] }).brza;
  assert.deepEqual(lose, [null, null, { p: 1 }, null, null, null, null, null]);
});

test('tipke: na obje trake brojevi idu redom kako stoje gumbi', () => {
  const red = (gradnja) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => mjestoZaBroj(n, gradnja));
  assert.deepEqual(red(false), [0, 'b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'meni']);
  assert.deepEqual(red(true), [1, 2, 3, 4, 5, 6, 7, 8, 9, 'meni']);
  for (const g of [false, true]) assert.deepEqual(red(g).map(brojZaMjesto), [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]);
  assert.equal(mjestoZaBroj(1, true, true), 10);
  assert.equal(brojZaMjesto(18), '⇧9');
});
