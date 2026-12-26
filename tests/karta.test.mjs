// Velika karta: nazivi se ne preklapaju, znakovi se skupljaju, pogled ostaje u svijetu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mjeriloCijele, najveceMjerilo, pocetniPogled, povecaj, rasporediNatpise, sijeku, skupine, stegniPogled, kutijaKruga, skupineKrajeva, skupineMjesta } from '../public/js/karta-raspored.js';
import { drawFullMap } from '../public/js/map.js';
import { FAST_TRAVEL, DV_ZONES, REGION_INFO, TAMNICE_NA_KARTI } from '../public/js/content.js';
import { DV_BOUNDS } from '../public/js/divljina-teren.js';

const B = DV_BOUNDS;
const ctx = new Proxy({ font: '' }, {
  get(o, k) {
    if (k === 'measureText') return (t) => ({ width: t.length * parseFloat(/(\d+)px/.exec(o.font)[1]) * 0.62 });
    if (k === 'createRadialGradient') return () => ({ addColorStop() {} });
    return k in o ? o[k] : () => {};
  },
  set(o, k, v) {
    o[k] = v;
    return true;
  },
});
const points = FAST_TRAVEL.filter((p) => p.region === 'divljina').map((p) => ({ ...p, unlocked: true }));
const zones = DV_ZONES.map((z) => ({ ...z, visited: true }));

test('nazivi u Divljini se ne preklapaju ni međusobno ni sa znakovima', () => {
  for (const [W, H] of [[650, 280], [380, 350], [860, 560], [320, 240]]) for (const f of [0.2, 1, 1.6, 3, 8]) {
    const pogled = { ...pocetniPogled(B, W, H, { x: -260, z: -70 }) };
    pogled.s *= f;
    const { hits, nazivi } = drawFullMap(ctx, W, H, { world: { bounds: B }, points, zones, pogled, player: { x: -260, z: -70, ry: 0 } });
    assert.ok(f > 1.6 || nazivi.length, `${W}×${H} ×${f}: nema naziva`);
    nazivi.forEach((a, i) => {
      assert.ok(a.kutija.x1 >= 0 && a.kutija.y1 >= 0 && a.kutija.x2 <= W && a.kutija.y2 <= H, `${a.tekst} izlazi s karte`);
      for (const b of nazivi.slice(i + 1)) assert.ok(!sijeku(a.kutija, b.kutija), `${a.tekst} × ${b.tekst} (${W}×${H} ×${f})`);
      for (const h of hits) assert.ok(!sijeku(a.kutija, kutijaKruga(h.x, h.y, 13)), `${a.tekst} preko znaka`);
    });
    hits.forEach((a, i) => hits.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 26, 'znakovi se preklapaju')));
  }
});

test('kad se karta približi, svako mjesto za putovanje može se dodirnuti zasebno', () => {
  const s = najveceMjerilo(B, 650, 280);
  assert.equal(skupine(points.map((p) => ({ ...p, x: p.x * s, y: p.z * s })), 29).length, points.length);
});

test('pogled ostaje u svijetu, a povećanje drži točku pod prstom', () => {
  const W = 650;
  const H = 280;
  const p = stegniPogled({ x: 9999, z: -9999, s: 1 }, B, W, H);
  assert.ok(p.x < B.maxX && p.z > B.minZ);
  assert.equal(stegniPogled({ x: 0, z: 0, s: 0 }, B, W, H).s, mjeriloCijele(B, W, H));
  const a = { x: 0, z: 0, s: 1 };
  const b = povecaj(a, 1.5, 400, 100, B, W, H);
  assert.ok(Math.abs(a.x + (400 - W / 2) / a.s - (b.x + (400 - W / 2) / b.s)) < 1e-6);
  assert.ok(Math.abs(a.z + (100 - H / 2) / a.s - (b.z + (100 - H / 2) / b.s)) < 1e-6);
});

test('naziv koji nema mjesta ne crta se preko drugoga, važniji ima prednost', () => {
  const n = (tekst, vazno) => ({ tekst, x: 50, y: 20, r: 0, vel: 12, vazno, povrsina: true });
  const out = rasporediNatpise([n('Manjevažno', 1), n('Važno', 9)], [], 100, 30, (t) => t.length * 8);
  assert.deepEqual(out.map((o) => o.tekst), ['Važno']);
});

test('svaki kraj stoji u točno jednoj vrsti, a skloništa i otvoreni svijet su prvi', () => {
  const krajevi = Object.keys(REGION_INFO).map((id) => ({ id }));
  const vrste = skupineKrajeva(krajevi, TAMNICE_NA_KARTI);
  assert.deepEqual(vrste.map((v) => v.id), ['sklonista', 'otvoreni', 'krajevi', 'tamnice']);
  const po = Object.fromEntries(vrste.map((v) => [v.id, v.krajevi.map((r) => r.id)]));
  assert.deepEqual([po.sklonista, po.otvoreni], [['sklonista'], ['zagreb', 'divljina']]);
  assert.deepEqual(po.krajevi.sort(), ['basne', 'brod', 'dilj', 'gajna', 'papuk', 'poloj', 'ramarin', 'stribor', 'vinogorje']);
  assert.equal(Object.values(po).flat().length, krajevi.length);
});

test('popis mjesta u Divljini složen je po skupinama i ništa se ne izgubi', () => {
  const s = skupineMjesta(points);
  assert.deepEqual(s.map((x) => x.naslov), ['', 'Tabori', 'Velike igračke', 'Događanja', 'Ulazi u tamnice']);
  assert.equal(s.flatMap((x) => x.lista).length, points.length);
});

test('velika karta: zadaci se ne preklapaju, praćeni cilj se uvijek može dodirnuti, a dodir zna do kojeg zadatka vodi', () => {
  const zadaci = [
    { vrsta: 'quest', quest: 'pracen', x: -200, z: -60, naziv: 'Praćeni', pracen: true },
    { vrsta: 'quest', quest: 'drugi', x: -190, z: -52, naziv: 'Drugi zadatak' },
    ...points.map((p, i) => ({ vrsta: 'lik', oznaka: ['!', '!s', '★', '?'][i % 4], quest: `q${i}`, x: p.x + 3, z: p.z, naziv: `Lik ${i}` })),
    { vrsta: 'lik', oznaka: null, quest: null, x: 0, z: 0, naziv: 'Bez zadatka' },
  ];
  for (const [W, H] of [[650, 280], [380, 350], [860, 560]]) for (const f of [0.2, 1, 3, 8]) {
    const pogled = { ...pocetniPogled(B, W, H, { x: -200, z: -60 }) };
    pogled.s *= f;
    const { hits, nazivi } = drawFullMap(ctx, W, H, { world: { bounds: B }, points, zones, zadaci, pogled, target: { x: -200, z: -60, label: 'Cilj', questId: 'pracen' }, player: { x: -260, z: -70, ry: 0 }, stvari: [{ x: 5, z: 5, kind: 'vlak' }], skrinje: [{ x: 9, z: 9 }] });
    assert.ok(hits.some((h) => h.zadatak === 'pracen'));
    assert.ok(!hits.some((h) => h.zadatak === null || h.zadatak === undefined && !h.id && !h.skupina));
    const z = hits.filter((h) => h.r === 18);
    z.forEach((a, i) => z.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 14, `${W}×${H} ×${f}: zadaci jedan preko drugoga`)));
    nazivi.forEach((a, i) => nazivi.slice(i + 1).forEach((b) => assert.ok(!sijeku(a.kutija, b.kutija))));
  }
});
