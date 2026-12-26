// Gužva: kad je mnogo pasa na trgu, dalji se crtaju lakše, a izgled im ostaje prepoznatljiv.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
const THREE = await import('three');
const { Guzva, PUNIH, najblizi, napraviDvojnika } = await js('guzva.js');
const { createDog } = await js('models.js');
const { DOG_BY_ID } = await js('content.js');
const { UKRASI_PAS } = await js('ukrasi-podaci.js');
const psi = Object.values(DOG_BY_ID).filter((d) => d.id !== 'moj');
const broj = (root) => {
  let trokuta = 0;
  let mreza = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    mreza++;
    trokuta += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  });
  return { trokuta, mreza };
};

test('dvojnik ima mnogo manje trokuta i dijelova, a ostane jednako velik', () => {
  for (const d of psi) {
    const pun = createDog(d);
    const lak = napraviDvojnika(d, {}, {});
    const a = broj(pun);
    const b = broj(lak);
    assert.ok(b.trokuta < a.trokuta * 0.4, `${d.id}: ${a.trokuta} → ${b.trokuta}`);
    assert.ok(b.mreza <= 14, `${d.id}: ${b.mreza} dijelova`);
    const v = [pun, lak].map((x) => new THREE.Box3().setFromObject(x).getSize(new THREE.Vector3()));
    assert.ok(v[0].distanceTo(v[1]) < 0.12, d.id);
    lak.userData.update(0.016, { moving: true, speed: 3 });
  }
});

test('svaki ukras stoji i na dvojniku', () => {
  for (const [id, u] of Object.entries(UKRASI_PAS)) assert.doesNotThrow(() => napraviDvojnika(psi[0], { hat: 'none' }, { [u.utor]: id }).userData.update(0.016, { moving: true }), id);
});

test('najbliži ostaju lijepi, izbor ne treperi, a kad gužva prođe svi su opet kao prije', () => {
  assert.deepEqual([...najblizi([{ id: 'a', d: 5 }, { id: 'b', d: 4.2 }, { id: 'c', d: 9 }], 1)], ['b']);
  assert.deepEqual([...najblizi([{ id: 'a', d: 5, pun: true }, { id: 'b', d: 4.2 }], 1)], ['a']);
  const g = new Guzva();
  const remotes = new Map();
  for (let i = 0; i < 9; i++) {
    const mesh = createDog(psi[i % psi.length], { name: `P${i}` });
    mesh.position.x = 2 + i * 2;
    remotes.set(i, { id: i, mesh });
  }
  const opis = () => ({ kljuc: '', def: psi[0], eq: {}, nosi: {} });
  const ja = new THREE.Vector3();
  for (let k = 0; k < 20; k++) g.update(0.1, remotes, ja, 'low', opis);
  const lagani = [...remotes.values()].filter((r) => r.skriven);
  assert.equal(lagani.length, 9 - PUNIH.low);
  assert.ok(lagani.every((r) => r.mesh.position.x > 7));
  for (const r of lagani) assert.ok(r.mesh.children.some((c) => c.isSprite && c.visible) && !r.mesh.userData.parts.body.visible, 'ime se vidi i u gužvi');
  for (let i = 3; i < 9; i++) {
    g.makni(remotes.get(i));
    remotes.delete(i);
  }
  for (let i = 0; i < 9; i++) g.update(0.1, remotes, ja, 'low', opis);
  for (const r of remotes.values()) assert.ok(!r.skriven && r.mesh.userData.parts.body.visible);
});
