// Novi izgled Kukuruznog labirinta ne smije taknuti staze: stabljike su samo ukras uz zidove.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const { mazeForDay } = await js('maze.js');
const K = await js('kukuruz.js');

test('stabljike rastu samo u zidovima, svaki dan drugačije', () => {
  const w = worlds.labirint;
  const zbroj = [];
  for (const dan of ['2026-12-23', '2026-12-24', '2027-05-02', '2026-12-23']) {
    w.buildMaze(mazeForDay(dan));
    const zidovi = w.colliders.filter((c) => c.kind === 'corn');
    zbroj.push(w.colliders.length);
    let biljaka = 0;
    w.root.traverse((o) => {
      if (!o.isInstancedMesh || o.geometry !== K.kukuruzGeo()) return;
      for (let i = 0; i < o.count; i++) {
        biljaka++;
        const [x, z] = [o.instanceMatrix.array[i * 16 + 12], o.instanceMatrix.array[i * 16 + 14]];
        assert.ok(zidovi.some((c) => x >= c.minX - 0.01 && x <= c.maxX + 0.01 && z >= c.minZ - 0.01 && z <= c.maxZ + 0.01), `${dan}: stabljika na stazi (${x}, ${z})`);
      }
    });
    assert.ok(biljaka > 600 && biljaka < 1600, `${biljaka} stabljika`);
  }
  assert.equal(zbroj[0], zbroj[3], 'zidovi se ne gomilaju kad se dan promijeni');
});

test('ukrasi dvorišta nemaju sudara i ne smetaju pravilu o razmaku', () => {
  for (const o of [K.slavoluk(0, 0, 2), K.bundeve([[0, 0, 1]]), K.bacve([[0, 0]]), K.vrane([[0, 1, 0, 0]]), K.zastavice([[[0, 3, 0], [4, 3, 0]]])]) {
    o.traverse((q) => assert.equal(q.userData.razmakIgnore, true));
  }
});
