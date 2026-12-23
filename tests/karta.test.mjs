// Velika karta: nazivi se ne preklapaju, znakovi se skupljaju, pogled ostaje u svijetu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mjeriloCijele, najveceMjerilo, pocetniPogled, povecaj, rasporediNatpise, sijeku, skupine, stegniPogled, kutijaKruga, skupineKrajeva } from '../public/js/karta-raspored.js';
import { drawFullMap } from '../public/js/map.js';
import { FAST_TRAVEL, DV_ZONES } from '../public/js/content.js';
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

test('skloništa i Divljina stoje prvi i odvojeno, a nijedan kraj se ne izgubi', () => {
  const krajevi = ['brod', 'poloj', 'divljina', 'sklonista', 'gajna'].map((id) => ({ id }));
  const [uvijek, prica] = skupineKrajeva(krajevi);
  assert.deepEqual(uvijek.krajevi.map((r) => r.id), ['sklonista', 'divljina']);
  assert.deepEqual(prica.krajevi.map((r) => r.id), ['brod', 'poloj', 'gajna']);
});
