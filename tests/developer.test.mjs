// Developerski lik: šifra, sve na maksimumu, nijedna zastavica iz koda ne smije faliti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { sha256, kljucIzSifre, provjeraKljuca, jeKljucDevelopera } from '../public/js/dev-provjera.js';
import { maksimalniNapredak, sveZastavice } from '../public/js/developer.js';
import { Net } from '../public/js/net.js';
import { ALL_QUESTS, ACHIEVEMENTS, LEVELS, ITEMS, DOGS, TAMNICE_FLAGS } from '../public/js/content.js';
import { TREE_NODES } from '../public/js/stablo.js';
import { createHash } from 'node:crypto';

const hex = (b) => Buffer.from(b).toString('hex');

test('SHA-256 u čistom JS-u je isti kao u Nodeu', () => {
  for (const s of ['', 'abc', 'š'.repeat(40), 'x'.repeat(1000)]) {
    assert.equal(hex(sha256(new TextEncoder().encode(s))), createHash('sha256').update(s).digest('hex'));
  }
});

test('šifra: kriva ne prolazi, u kodu nema same šifre', () => {
  const src = readFileSync(new URL('../public/js/dev-provjera.js', import.meta.url), 'utf8');
  const provjera = /const PROVJERA = '([0-9a-f]{64})'/.exec(src)[1];
  assert.notEqual(provjeraKljuca(kljucIzSifre('krivo')), provjera);
  assert.notEqual(provjeraKljuca(kljucIzSifre('')), provjera);
});

test('dev lik: svi questovi gotovi, najviša razina, sva postignuća i oprema', () => {
  for (const d of DOGS) {
    const p = maksimalniNapredak(d.id);
    for (const q of ALL_QUESTS) assert.equal(p.quests[q.id]?.status, 'done', `${d.id}: ${q.id}`);
    assert.ok(p.xp >= LEVELS[LEVELS.length - 1].xp);
    assert.equal(p.achievements.length, ACHIEVEMENTS.length);
    assert.equal(p.inventory.equipment.filter((id) => !id.includes(':')).length, Object.keys(ITEMS).length);
    for (const id of Object.values(p.equipped)) assert.ok(ITEMS[id]);
    // stablo: sve osim početka psa i tuđih duša
    for (const id of p.tree.n) assert.ok(TREE_NODES[id] && (TREE_NODES[id].kind !== 'soul' || TREE_NODES[id].dog === d.id || TREE_NODES[id].dog === 'moj'));
    assert.ok(p.tree.n.length > 80);
    for (const f of Object.values(TAMNICE_FLAGS)) assert.equal(p.flags[f], true);
    assert.equal(p.flags.treeRefund, undefined);
  }
});

test('dev lik zadrži mjesto i gradnju, a podigne sve na maksimum', () => {
  const stari = { lastPos: { region: 'papuk', x: 3, z: 4 }, bones: 5, divljina: { plot: 2, dijelovi: [] }, flags: { treeRespecUsed: true } };
  const p = maksimalniNapredak('roxy', stari);
  assert.deepEqual(p.lastPos, stari.lastPos);
  assert.equal(p.divljina.plot, 2);
  assert.equal(p.divljina.sapice, 'kristal');
  assert.ok(p.bones >= 999999);
  assert.equal(p.flags.treeRespecUsed, undefined);
  assert.equal(stari.bones, 5, 'stari napredak se ne mijenja');
});

test('svaka zastavica koju kod postavlja imenom ima i dev lik', () => {
  const dir = new URL('../public/js/', import.meta.url);
  const nadene = new Set();
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const m of src.matchAll(/setFlag\(\s*'([a-zA-Z_0-9]+)'\s*\)/g)) nadene.add(m[1]);
    for (const m of src.matchAll(/flags\.([a-zA-Z_][a-zA-Z_0-9]*)\s*=(?!=)/g)) nadene.add(m[1]);
  }
  const ima = new Set(sveZastavice());
  const izuzeci = new Set(['treeRefund', 'treeRespecUsed', 'craftRespecUsed', 'attrRespecUsed']);
  for (const f of nadene) if (!izuzeci.has(f)) assert.ok(ima.has(f), `dev lik nema zastavicu ${f}`);
});

test('ključ developera: javni sažetak i krivi ključ ne prolaze', () => {
  const src = readFileSync(new URL('../public/js/dev-provjera.js', import.meta.url), 'utf8');
  const provjera = /const PROVJERA = '([0-9a-f]{64})'/.exec(src)[1];
  for (const k of [undefined, null, '', true, {}, provjera, kljucIzSifre('krivo'), 'a'.repeat(64)]) assert.equal(jeKljucDevelopera(k), false);
});

test('napredak na maksimumu nikad ne ide na račun ni server, a pravi ide', () => {
  const net = new Net();
  const poslano = [];
  net.send = (m) => poslano.push(m);
  net.saveProgress(maksimalniNapredak('roxy'));
  assert.equal(poslano.length, 0);
  net.saveProgress({ xp: 5 });
  assert.equal(poslano.length, 1);
  net.racun = { game: {}, save: (d) => poslano.push(d) };
  net.saveProgress(maksimalniNapredak('roxy'));
  assert.equal(poslano.length, 1);
  net.saveProgress({ xp: 6 });
  assert.equal(poslano.length, 2);
});
