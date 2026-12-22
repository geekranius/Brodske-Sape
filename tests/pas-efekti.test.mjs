// Pas i efekti: hod bez klizanja, mirne poze na tlu, odjeća po mjeri svakog psa,
// svaka moć ima svoj prikaz, a za svakim slavljem scena ostane čista.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, js } = await sviSvjetovi();
const { createDog, updateDogEquipment } = await js('models.js');
const { HODOVI, nogaUHodu, dnoSape, taktHoda } = await js('pas-zivot.js');
const { Effects } = await js('effects.js');
const { Trenuci } = await js('trenuci.js');
const { MOCI, VELIKE } = await js('napredak-podaci.js');
const { polumjer } = await js('oprema-modeli.js');
const PSI = ['balto', 'roxy', 'koda', 'rexe', 'mo'];

const visinaSapa = (pas) => {
  pas.updateMatrixWorld(true);
  return pas.userData.parts.legs.map((l) => new THREE.Box3().setFromObject(l.paw, true).min.y);
};

test('hod, kas i galop: šapa na tlu ide unatrag, a kutovi su glatki', () => {
  for (const [ime, h] of Object.entries(HODOVI)) for (const key of ['fl', 'bl']) {
    let prije = null;
    for (let f = 0; f <= 1.0001; f += 0.01) {
      const k = [...nogaUHodu(h, f, key[0] === 'f')];
      assert.ok(k.every(Number.isFinite));
      const z = dnoSape(key, ...k)[1];
      if (prije) {
        assert.ok(k.every((x, i) => Math.abs(x - prije.k[i]) < 0.45), `${ime} ${key} skok u ${f.toFixed(2)}`);
        if (f < h.tlo) assert.ok(z < prije.z + 0.003, `${ime} ${key}: šapa na tlu ide naprijed u ${f.toFixed(2)}`);
      }
      prije = { k, z };
    }
    assert.ok(taktHoda(h, 6) >= taktHoda(h, 2));
  }
});

test('svaki pas u svakoj mirnoj pozi stoji na tlu i vrati se u stajanje', () => {
  for (const id of PSI) {
    const pas = createDog(id);
    for (const pose of ['sit', 'lie', 'spava', 'paw', 'howl', 'poklon', 'jede', 'dig']) {
      for (let i = 0; i < 120; i++) pas.userData.update(1 / 60, { pose });
      const v = visinaSapa(pas);
      // kopanje: šapa smije zaroniti u zemlju
      assert.ok(Math.min(...v) > (pose === 'dig' ? -0.16 : -0.06), `${id} ${pose} propada: ${Math.min(...v).toFixed(3)}`);
      assert.ok(Math.min(...v) < 0.1, `${id} ${pose} lebdi: ${Math.min(...v).toFixed(3)}`);
      if (pose === 'lie' || pose === 'spava') assert.ok(Math.max(...v) < 0.12, `${id} ${pose}: šapa u zraku ${Math.max(...v).toFixed(3)}`);
      for (let i = 0; i < 120; i++) pas.userData.update(1 / 60, {});
      const s = visinaSapa(pas);
      assert.ok(s.every((y) => Math.abs(y) < 0.07), `${id} nakon ${pose}: ${s.map((y) => y.toFixed(3))}`);
    }
  }
});

test('odjeća: prsluk je izvan tijela svakog psa, a skidanje ne ostavi ništa', () => {
  for (const id of PSI) {
    const pas = createDog(id);
    const p = pas.userData.parts;
    for (const vest of ['vest_rain', 'vest_pockets', 'vest_reflect']) {
      updateDogEquipment(pas, { vest, boots: 'boots_rubber', hat: 'hat_helmet', collar: 'collar_bells' });
      const P = p.equipBody.children.find((m) => m.castShadow).geometry.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i);
        const y = P.getY(i) - 0.66;
        const r = Math.hypot(x, y);
        assert.ok(r > polumjer(p.trup, P.getZ(i), Math.atan2(x, y)) + 0.05, `${id} ${vest}`);
        assert.ok(r < 0.45, `${id} ${vest} predaleko: ${r}`);
      }
      assert.ok(p.legs.every((l) => l.boot));
    }
    updateDogEquipment(pas, {});
    assert.equal(p.equipBody.children.length + p.equipHead.children.length, 0);
    assert.ok(p.legs.every((l) => !l.boot));
  }
});

const igra = () => {
  const scene = new THREE.Scene();
  const dog = createDog('balto');
  scene.add(dog);
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 400);
  const world = { roads: [], isMud: () => false, isWater: () => false, groundHeight: () => 0, isBlocked: () => false };
  const g = { scene, dog, camera, world, region: 'brod', time: 10, pos: new THREE.Vector3(), vel: new THREE.Vector3(), ry: 0, yaw: 0, grounded: true, vy: 0, keys: new Set(), remotes: new Map(), effects: new Effects(scene), progress: { xp: 0 }, npcs: [] };
  g.trenuci = new Trenuci(g);
  return g;
};

test('svaka moć ima svoj prikaz', () => {
  const sve = [...MOCI, ...Object.values(VELIKE)];
  assert.ok(sve.length >= 18);
  for (const m of sve) {
    const g = igra();
    const prije = g.scene.children.length;
    g.trenuci.moc(m.id, 0x6cc0ff, g.dog, { traje: 5, R: 20 });
    for (let i = 0; i < 10; i++) g.effects.update(1 / 60);
    const vidi = g.effects.particles.length + (g.scene.children.length - prije) + g.trenuci.aure.size;
    assert.ok(vidi > 0, `${m.id} se ne vidi`);
  }
});

test('nakon slavlja u sceni ne ostane ništa', () => {
  const g = igra();
  const prije = g.scene.children.length;
  g.trenuci.novaRazina(10);
  g.trenuci.quest();
  g.trenuci.plijen(5, 0xff9d2e);
  g.trenuci.skrinja(new THREE.Vector3(1, 0, 1));
  g.trenuci.laj(g.dog);
  g.effects.fireworks(new THREE.Vector3(3, 0, 3));
  g.effects.update(1 / 60);
  assert.ok(g.effects.particles.length > 20);
  for (let i = 0; i < 60 * 14; i++) { g.time += 1 / 60; g.effects.update(1 / 60); }
  assert.equal(g.effects.particles.length, 0);
  assert.equal(g.scene.children.length, prije);
});
