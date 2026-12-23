// Velika Divljina: stari dio ostaje gdje je bio (parcele, kuće i izvori igrača), novi krajevi su
// raspoređeni bez preklapanja, svako mjesto se može posjetiti, a pas ne može zapeti.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const T = await js('divljina-teren.js');
const K = await js('divljina-krajevi.js');
const S = await js('divljina-sadrzaj.js');
const I = await js('divljina-istrazivanje.js');
const H = await js('hostcore.js');
const W = worlds.divljina;
const PARCELE = T.PARCELE;

test('prve 24 parcele su na istom mjestu i visini kao prije proširenja', () => {
  // visine iz verzije 1.29.0: kuće igrača spremljene su prema njima
  const y = [2, 1.5, 2, 2.5, 2, 1.5, 2, 2, 6, 4.5, 5, 4.5, 1.5, 2, 2.5, 3, 6, 2.5, 10, 10, 1.4, 1.4, 1.4, 1.4];
  y.forEach((v, i) => {
    const p = PARCELE[i];
    assert.equal(p.id, i);
    assert.ok(Math.abs(p.x) < 200 && Math.abs(p.z) < 200, `parcela ${i} više nije u staroj dolini`);
    assert.ok(Math.abs(W.groundHeight(p.x, p.z) - v) < 0.01, `parcela ${i}: ${W.groundHeight(p.x, p.z)} umjesto ${v}`);
  });
});

test('stari izvori zadržali su redne brojeve', () => {
  const stari = T.izvori();
  assert.ok(stari.length > 300 && stari.length < 1000);
  for (const s of stari) {
    const n = W.izvor(s.i);
    assert.ok(n && n.tip === s.tip && Math.hypot(n.x - s.x, n.z - s.z) < 0.01, `izvor ${s.i} se pomaknuo`);
  }
});

test('svako mjesto je u svom kraju, a mjesta, ulazi i parcele se ne preklapaju', () => {
  const krugovi = [...K.TABORI, ...K.ZNAMENITOSTI, ...K.ULAZI, ...K.KIPOVI, ...K.SKRINJE];
  for (const m of krugovi) if (K.KRAJ[m.kraj]) assert.equal(T.predjelAt(m.x, m.z), m.kraj, `${m.id} nije u kraju ${m.kraj}`);
  for (const a of krugovi) for (const b of krugovi) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.r + b.r, `${a.id} i ${b.id} se preklapaju`);
  for (const m of krugovi) for (const p of PARCELE) {
    const h = T.PARCELA.size / 2;
    const d = Math.hypot(Math.max(0, Math.abs(m.x - p.x) - h), Math.max(0, Math.abs(m.z - p.z) - h));
    assert.ok(d > m.r, `${m.id} je na parceli ${p.id + 1}`);
  }
});

test('ulazi u tamnice su ravni, a uz sam ulaz ondje ne stoji ništa drugo', () => {
  const ulazi = W.colliders.splice(0); // kamen samih ulaza (addTamnicaEntrance)
  for (const u of K.ULAZI) {
    const y = W.groundHeight(u.x, u.z);
    for (let a = 0; a < 8; a++) for (const r of [0, u.r * 0.45, u.r * 0.9]) {
      const x = u.x + Math.cos(a * 0.785) * r;
      const z = u.z + Math.sin(a * 0.785) * r;
      assert.ok(Math.abs(W.groundHeight(x, z) - y) < 0.8, `${u.id}: tlo nije ravno`);
      assert.ok(!W.isBlocked(x, z, 0.42, W.groundHeight(x, z)), `${u.id}: nešto stoji na ulazu`);
    }
  }
  W.colliders.push(...ulazi);
});

test('od Vatrišta se može doći do svakog mjesta', () => {
  // preplavljivanje mrežom od 4 m: pas se penje i uz strmo, a kroz vodu pliva, pa ga zaustavljaju samo predmeti
  const n = 396;
  const kor = 4;
  const ide = new Uint8Array(n * n);
  const xy = (i) => -790 + i * kor;
  const k = (ix, iz) => iz * n + ix;
  const poc = k(Math.round(790 / kor), Math.round(794 / kor));
  const red = [poc];
  ide[poc] = 1;
  while (red.length) {
    const c = red.pop();
    const ix = c % n;
    const iz = (c / n) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const jx = ix + dx;
      const jz = iz + dz;
      if (jx < 0 || jz < 0 || jx >= n || jz >= n || ide[k(jx, jz)]) continue;
      const x = xy(jx);
      const z = xy(jz);
      const y2 = W.groundHeight(x, z);
      if (W.isBlocked(x, z, 0.42, y2)) continue;
      ide[k(jx, jz)] = 1;
      red.push(k(jx, jz));
    }
  }
  for (const m of [...K.TABORI, ...K.ZNAMENITOSTI, ...K.ULAZI, ...K.KIPOVI, ...K.SKRINJE, ...PARCELE]) {
    let ok = false;
    const R = Math.max(5, m.r || 0);
    for (let dz = -R; dz <= R && !ok; dz += kor) for (let dx = -R; dx <= R && !ok; dx += kor) {
      ok = !!ide[k(Math.round((m.x + dx + 790) / kor), Math.round((m.z + dz + 790) / kor))];
    }
    assert.ok(ok, `do ${m.id} se ne može doći`);
  }
  // iz svake točke svijeta u kojoj pas može stajati, mora se moći i izaći
  let zatvoreno = 0;
  for (let i = 0; i < ide.length; i += 7) if (!ide[i] && !W.isBlocked(xy(i % n), xy((i / n) | 0), 0.42, W.groundHeight(xy(i % n), xy((i / n) | 0)))) zatvoreno++;
  assert.ok(zatvoreno / (ide.length / 7) < 0.01, `${zatvoreno} točaka je odsječeno`);
});

test('svaka zona Divljine se stvarno može otkriti', () => {
  const nadjene = new Set();
  for (let x = -794; x <= T.DV_BOUNDS.maxX; x += 6) for (let z = -794; z <= 794; z += 6) nadjene.add(W.zoneAt(x, z)?.id);
  const bez = S.DV_ZONES.filter((z) => z.fact && !nadjene.has(z.id)).map((z) => z.id);
  assert.deepEqual(bez, []);
  for (const t of K.TABORI) assert.equal(W.zoneAt(t.x, t.z + 11).id, `dv_${t.id}`);
});

test('server prihvaća položaje i parcele u cijelom velikom svijetu', () => {
  const L = H.LIMITS.divljina;
  assert.ok(L, 'granice Divljine su izvezene');
  let max = 0;
  for (let x = -790; x <= T.DV_BOUNDS.maxX; x += 20) for (let z = -790; z <= 790; z += 20) max = Math.max(max, W.groundHeight(x, z));
  assert.ok(L.maxY > max + 20, `najviše tlo ${max.toFixed(1)} m, granica ${L.maxY}`);
});

test('istraživanje: stari napredak dobije polja, nepoznato se briše, škrinje daju više gdje je opasnije', () => {
  assert.deepEqual(I.popraviIstragu(undefined), { kipovi: [], skrinje: [] });
  assert.deepEqual(I.popraviIstragu({ kipovi: ['kip_more_1', 'kip_more_1', 'x'], skrinje: null }), { kipovi: ['kip_more_1'], skrinje: [] });
  const n = (kraj) => I.nagradaSkrinje(K.SKRINJE.find((s) => s.kraj === kraj)).bones;
  assert.ok(n('kristal') > n('cvijet'));
});

test('„Karta osam krajeva” vodi do najbližeg nepronađenog tabora, nikad na već pronađeni', async () => {
  const { TABORI, sljedeciTabor } = await js('divljina-krajevi.js');
  const { DV_QUESTS } = await js('divljina-sadrzaj.js');
  const koraci = DV_QUESTS.find((q) => q.id === 'dv_krajevi').steps.filter((s) => s.type === 'flag');
  assert.ok(koraci.every((s) => s.cilj === 'tabor'));
  const progress = { visited: [] };
  let pos = { x: 0, z: 0 };
  for (let n = 0; n < TABORI.length; n++) {
    const t = sljedeciTabor(progress, pos);
    const m = TABORI.find((x) => x.name === t.label);
    assert.ok(!progress.visited.includes(`dv_${m.id}`));
    progress.visited.push(`dv_${m.id}`);
    pos = t;
  }
  assert.equal(sljedeciTabor(progress, pos), null);
});
