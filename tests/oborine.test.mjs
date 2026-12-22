// Kiša i duga: isto vrijeme za sve igrače, bez skokova, i nikad tamo gdje ne smije padati.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, THREE, js } = await sviSvjetovi();
const { vrijemeU, Oborine } = await js('oborine.js');
const PLJUSAK = 150_000; // u prvom odsječku tada pada

test('kiša ponekad pada, duga dođe tek nakon nje, a prijelazi su blagi', () => {
  let kisnih = 0;
  let duga = 0;
  let prije = vrijemeU(0);
  const N = 480 * 60;
  for (let s = 1; s < N; s++) {
    const v = vrijemeU(s * 1000);
    for (const k of ['kisa', 'duga', 'mokro', 'oblaci']) {
      assert.ok(v[k] >= 0 && v[k] <= 1, `${k} izvan raspona u ${s}. sekundi`);
      assert.ok(Math.abs(v[k] - prije[k]) < 0.08, `${k} skoči u ${s}. sekundi`);
    }
    if (v.kisa > 0.5) kisnih++;
    if (v.duga > 0.5) duga++;
    prije = v;
  }
  assert.ok(kisnih / N > 0.03 && kisnih / N < 0.25, `kiša pada ${Math.round((kisnih / N) * 100)} % vremena`);
  assert.ok(duga > 0);
  assert.ok(vrijemeU(PLJUSAK).kisa > 0.9);
});

test('ne pada na Papuku, u podzemlju ni uz postavku „uvijek dan”', () => {
  const rig = { sat: PLJUSAK, tama: 0, nacin: 'mijenja' };
  const igra = { scene: new THREE.Scene(), skyRig: rig, camera: { position: new THREE.Vector3() }, pos: { x: 0, y: 0, z: 0 } };
  const o = new Oborine(igra);
  const u = (id, w = worlds[id]) => {
    igra.region = id;
    igra.world = w;
    o.update(0.05);
    return rig.kisa;
  };
  assert.ok(u('brod') > 0.9);
  assert.equal(u('papuk'), 0);
  assert.equal(u('spilja', { mood: 'cave', groundHeight: () => 0 }), 0);
  rig.nacin = 'dan';
  assert.equal(u('poloj'), 0);
  o.dispose();
  assert.equal(igra.scene.children.length, 0);
  assert.equal(rig.kisa, 0);
});
