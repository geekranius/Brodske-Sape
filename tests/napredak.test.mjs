// Napredovanje (v1.23): razine 1–50, moći, nagrade, majstorstva, slava, odmor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, ITEMS, TREATS, DOGS } from '../public/js/content.js';
import { MATERIALS, RUNES, parseGem } from '../public/js/zanat.js';
import { BRANCHES, TREE, startNode, canAllocate } from '../public/js/stablo.js';
import { maksimalniNapredak } from '../public/js/developer.js';
import { GameHost } from '../public/js/hostcore.js';
import * as N from '../public/js/napredak-podaci.js';

test('50 razina: pragovi rastu, a prvih 20 je isto kao prije', () => {
  assert.equal(LEVELS.length, 50);
  assert.deepEqual([0, 9, 19].map((i) => LEVELS[i].xp), [0, 3400, 17500]);
  for (let i = 1; i < 50; i++) assert.ok(LEVELS[i].xp > LEVELS[i - 1].xp && LEVELS[i].name);
  assert.equal(new Set(LEVELS.map((l) => l.name)).size, 50);
  assert.equal(N.razinaIzXp(LEVELS, 17499), 19);
  assert.equal(N.razinaIzXp(LEVELS, 17500), 20);
  assert.equal(N.razinaIzXp(LEVELS, 1e9), 50);
});

test('bodovi osobina: 2 do 20. razine, zatim 1', () => {
  assert.equal(N.bodoviOsobina(1, 20), 38);
  assert.equal(N.bodoviOsobina(20, 50), 30);
  assert.equal(N.bodoviOsobina(1, 50), 68);
  assert.equal(N.bodoviOsobina(7, 7), 0);
});

test('odmor i društvo: bonus se troši i nikad ne prelazi zalihu', () => {
  assert.deepEqual(N.xpSBonusima(100, { zaliha: 30 }), { ukupno: 130, odmor: 30, drustvo: 0 });
  assert.deepEqual(N.xpSBonusima(100, { zaliha: 500, drustvo: true }), { ukupno: 160, odmor: 50, drustvo: 10 });
  assert.equal(N.xpSBonusima(1, { zaliha: 500, drustvo: true }).ukupno, 1);
  assert.equal(N.skupiOdmor(0, 10, 5), 200);
  assert.equal(N.skupiOdmor(0, 9999, 5), N.odmorNajvise(5));
  assert.equal(N.skupiOdmor(50, -3, 5), 50, 'sat uređaja unatrag ne oduzima');
});

test('moći: svaka grana ima dvije, brojke rastu, a bodova nema za sve', () => {
  for (const b of BRANCHES) assert.equal(N.MOCI.filter((m) => m.grana === b.id).length, 2, b.id);
  for (const m of [...N.MOCI, ...Object.values(N.VELIKE)]) {
    assert.equal(m.r.length, 3, m.id);
    for (let i = 1; i < 3; i++) assert.ok(m.r[i].cd < m.r[i - 1].cd, m.id);
    assert.ok(N.mocRedci(m.r[0]).length >= 2 && m.desc && m.icon);
  }
  for (const d of DOGS) assert.ok(N.VELIKE[d.id], `${d.id} nema veliku moć`);
  assert.ok(N.bodoviMoci(50) < N.MOCI.length * 3);
  assert.equal(N.bodoviMoci(1), 0);
  assert.equal(N.bodoviMoci(2), 1);
});

test('učenje moći traži razinu i bod', () => {
  assert.equal(N.smijeUciti({}, 'juris', 1), 'razina');
  assert.equal(N.smijeUciti({}, 'juris', 2), '');
  assert.equal(N.smijeUciti({ juris: 1 }, 'juris', 2), 'bodovi');
  assert.equal(N.smijeUciti({ juris: 3 }, 'juris', 50), 'max');
  assert.equal(N.smijeUciti({}, 'nepoznata', 50), 'nema');
});

test('pow i cdr mijenjaju brojke, čekanje se krati najviše 40 %', () => {
  const m = N.MOC_BY_ID.vjetar;
  const b = N.mocBrojke(m, 1, { pow: 0.5, cdr: 0.9 });
  assert.equal(b.cd, 30);
  assert.equal(b.t, 15);
  assert.equal(m.r[0].cd, 50, 'podaci se ne mijenjaju');
});

test('svaka razina ima nagradu od postojećih stvari', () => {
  for (let r = 2; r <= 50; r++) {
    const n = N.nagradaRazine(r);
    assert.ok(n.kosti > 0);
    if (n.oprema) assert.ok(ITEMS[n.oprema], n.oprema);
    if (n.poslastica) assert.ok(TREATS[n.poslastica[0]]);
    if (n.materijal) assert.ok(MATERIALS[n.materijal[0]]);
    if (n.dragulj) assert.ok(parseGem(n.dragulj[0]), n.dragulj[0]);
    if (n.runa) assert.ok(RUNES[n.runa[0]]);
    assert.ok(N.otkljucano(r, 'roxy').length);
  }
});

test('stari napredak: razina ostaje, a sve nagrade čekaju', () => {
  const p = { xp: 2100, quests: { a: { status: 'done' } }, stats: { digs: 45 }, achievements: [] };
  p.put = N.popraviPut(undefined);
  const z = N.zaPreuzeti(p, LEVELS);
  assert.deepEqual(z.raz, [2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(z.maj, [['kopac', 0], ['kopac', 1]]);
  p.put.uzeto.push(2);
  p.put.maj.kopac = 2;
  assert.equal(N.zaPreuzeti(p, LEVELS).n, 6);
});

test('pokvareno stanje moći se popravi', () => {
  const p = N.popraviPut({ moci: { juris: 9, xx: 2, vjetar: 0 }, traka: ['juris', 'juris', 'xx'], uzeto: [2, 2, 'a', 1] });
  assert.deepEqual(p.moci, { juris: 3 });
  assert.deepEqual(p.traka, ['juris', null, null, null]);
  assert.deepEqual(p.uzeto, [2]);
});

test('slava raste i dev lik je u najvišoj ligi po razinama i questovima', () => {
  const nov = N.slava({ xp: 0 }, LEVELS);
  assert.equal(nov, 10);
  assert.equal(N.ligaZa(0).i, 0);
  assert.equal(N.ligaZa(99999).dalje, null);
  const d = maksimalniNapredak('mo');
  assert.ok(N.slava(d, LEVELS) > 2000);
  assert.equal(N.zaPreuzeti(d, LEVELS).n, 0);
  assert.equal(d.put.traka.filter(Boolean).length, 4);
  assert.equal(new Set(d.put.traka).size, 4);
});

test('zvjezdane razine tek nakon 50.', () => {
  const vrh = LEVELS[49].xp;
  assert.equal(N.zvijezdeIzXp(LEVELS, vrh - 1).n, 0);
  assert.equal(N.zvijezdeIzXp(LEVELS, vrh + 2 * N.ZVIJEZDA_XP + 5).n, 2);
  assert.ok(Math.abs(N.zvijezdeFx({ xp: 3, speed: 10 }).speed - 0.05) < 1e-9);
});

test('vrh grane s moći traži put kroz granu', () => {
  assert.equal(canAllocate(['spretnost_L4'], 'spretnost_M1', 'roxy'), true);
  assert.equal(canAllocate(['spretnost_L4'], 'spretnost_MV', 'roxy'), false);
  assert.equal(canAllocate(['spretnost_M1'], 'spretnost_MV', 'roxy'), true);
  assert.equal(Object.values(TREE.nodes).filter((n) => n.kind === 'moc').length, 6);
  assert.ok(startNode('roxy'));
});

test('host prenosi moć samo psima u istoj regiji i ograničava brojke', () => {
  const sent = [];
  const h = Object.create(GameHost.prototype);
  const kl = (id, region) => ({ id, player: { id, name: id, region } });
  const a = kl('a', 'brod');
  h.clients = new Set([a, kl('b', 'brod'), kl('c', 'poloj')]);
  h.send = (c, m) => sent.push([c.id, m]);
  h.receive(a, { t: 'moc', k: 'pjesma', m: 9999, sec: 9999, r: 7 });
  h.receive(a, { t: 'moc', k: 'pjesma', m: 1 });
  h.receive(a, { t: 'moc', k: '<b>' });
  assert.equal(sent.length, 1);
  assert.equal(sent[0][0], 'b');
  assert.deepEqual([sent[0][1].m, sent[0][1].sec, sent[0][1].r], [150, 120, 3]);
});
