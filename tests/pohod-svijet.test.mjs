// 3D pohoda: svaka tema i svaka zagonetka se izgradi i crta sa stanjem domaćina, a nakon
// rastavljanja u sceni ne ostane ništa (pohod se gradi iznova za svaku ekipu).
import test from 'node:test';
import assert from 'node:assert/strict';
import './pomoc/svjetovi.mjs';
import { Ekipica } from './pomoc/botovi.mjs';
import * as P from '../public/js/pohod-logika.js';
import { DUBOKE } from '../public/js/dungeoni.js';

test('svih sedam tema i sve zagonetke se nacrtaju i počiste', async () => {
  const THREE = await import('three');
  const { createPohodWorld } = await import('../public/js/pohod-svijet.js');
  const scene = new THREE.Scene();
  const world = createPohodWorld(scene);
  const teme = new Set();
  const tipovi = new Set();
  const mjesta = Object.keys(DUBOKE);
  for (let i = 0; i < 24 + mjesta.length; i++) {
    const mjesto = mjesta[i - 24];
    const o = { seed: 40 + i * 13, vrsta: mjesto ? 'duboka' : ['tamnica', 'tamnica', 'oblaci', 'vrt'][i % 4], mjesto, razina: 30, izazov: i % 8 };
    const e = new Ekipica(o, mjesto ? DUBOKE[mjesto].min + (i % 2) : 2 + (i % 5));
    world.slozi(e.L);
    teme.add(e.L.tema);
    let soba = -1;
    let n = 0;
    while (!e.sim.kraj && n < 24000) {
      if (e.sim.i !== soba) {
        soba = e.sim.i;
        for (const b of e.psi) b.korak = null;
      }
      e.misli();
      e.tik();
      if (n++ % 40 === 0) {
        const s = JSON.parse(JSON.stringify(e.sim.stanje()));
        tipovi.add(e.L.sobe[s.i].tip);
        world.postaviStanje(s.i, s.s, s.z);
        world.update(0.05, n / 15);
        world.prikazi(0.05, n / 15, { now: e.now, n: s.n, ja: e.psi[0], kam: { x: e.psi[0].x, y: 4, z: e.psi[0].z + 7 }, mojId: 'p0', psi: e.psi.map((b) => ({ ...b, boja: 0xffffff })), kraj: s.kraj, krajOd: e.now, otvorene: new Set(['3', 'bos']), dodatna: {} });
        for (const b of e.psi) assert.ok(Number.isFinite(world.groundHeight(b.x, b.z)));
      }
    }
    assert.ok(e.sim.kraj, `sjeme ${o.seed}`);
  }
  for (const t of [...P.TEME_TAMNICA, 'oblaci', 'vrt']) assert.ok(teme.has(t), `nema teme ${t}`);
  for (const t of Object.keys(P.ZAGONETKE)) assert.ok(tipovi.has(t), `nema zagonetke ${t}`);
  world.rastavi();
  assert.equal(world.root.children.length, 0);
  assert.equal(world.colliders.length, 0);
});
