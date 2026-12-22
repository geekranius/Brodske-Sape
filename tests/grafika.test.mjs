// Ultra grafika: prijedlog kvalitete po uređaju, prepoznavanje površina i glatki pas s krznom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { THREE, worlds, js } = await sviSvjetovi();
const { predloziKvalitetu, nazivGrafike, KVALITETE } = await js('uredaj.js');
const { pogodiRazred, povrsina, razvrstaj, RAZREDI } = await js('povrsine.js');

test('prijedlog kvalitete prati uređaj', () => {
  const p = (grafika, x = {}) => predloziKvalitetu({ grafika, ...x });
  assert.equal(p('NVIDIA GeForce RTX 3060'), 'ultra');
  assert.equal(p('AMD Radeon RX 6600 XT'), 'ultra');
  assert.equal(p('Apple M2'), 'ultra');
  assert.equal(p('Intel Iris Xe Graphics'), 'high');
  assert.equal(p('Intel UHD Graphics 620'), 'medium');
  assert.equal(p('Adreno 740', { dodir: true }), 'medium');
  assert.equal(p('Mali-G52', { dodir: true, memorija: 2 }), 'low');
  assert.equal(p('Google SwiftShader'), 'low');
  assert.equal(p(''), 'high');
  assert.deepEqual(KVALITETE.map((k) => k[0]), ['low', 'medium', 'high', 'ultra']);
});

test('naziv grafičke kartice čita se i iz ANGLE zapisa', () => {
  const gl = (s) => ({ RENDERER: 1, getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }), getParameter: () => s });
  assert.equal(nazivGrafike(gl('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)')), 'NVIDIA GeForce RTX 3060');
  assert.equal(nazivGrafike(gl('ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)')), 'Intel UHD Graphics 620');
  assert.equal(nazivGrafike(gl('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)')), 'Apple M2');
  assert.equal(predloziKvalitetu({ grafika: nazivGrafike(gl('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)')) }), 'low');
  assert.equal(nazivGrafike({ getExtension() { throw new Error('ne'); } }), '');
});

test('površine: daska je drvo, siva ploča beton, a ručni razred ostaje', () => {
  const o = (geo, color) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.updateMatrixWorld(true); return m; };
  const daska = o(new THREE.BoxGeometry(2, 0.1, 0.2), 0x8b5e3c);
  assert.equal(pogodiRazred(daska, daska.material), 'drvo');
  const blok = o(new THREE.BoxGeometry(2, 1, 2), 0x9a9a9a);
  assert.equal(pogodiRazred(blok, blok.material), 'beton');
  povrsina(daska.material, 'metal');
  const g = new THREE.Group();
  g.add(daska, blok);
  razvrstaj(g);
  assert.equal(daska.material.userData.razred, 'metal');
  assert.equal(blok.material.userData.pov.value.x, RAZREDI.beton.sloj);
});

test('svaki materijal svih svjetova dobije razred bez greške', () => {
  for (const w of Object.values(worlds)) {
    razvrstaj(w.root);
    w.root.traverse((o) => {
      for (const m of [].concat(o.material || [])) if (o.isMesh && m.type === 'MeshLambertMaterial') assert.ok(m.userData.razred);
    });
  }
});

test('pročelja: zidovi se zamijene i vrate, a svaka kuća ima prozore', async () => {
  const { izgradiProcelja } = await js('procelja.js');
  const { kuce } = worlds.brod;
  assert.ok(kuce.length > 15);
  const prije = kuce.map((k) => k.zidovi.material);
  const p = izgradiProcelja(worlds.brod.root, kuce);
  p.prikazi(true);
  assert.ok(kuce.every((k, i) => k.zidovi.material !== prije[i]));
  assert.ok(p.grupa.children.length < 30, 'previše crteža');
  p.prikazi(false);
  assert.ok(kuce.every((k, i) => k.zidovi.material === prije[i]));
  p.grupa.removeFromParent();
});

test('pas s krznom: zatvoreno tijelo, ispravne težine, a skidanje vrati stari izgled', async () => {
  const { createDog } = await js('models.js');
  const { obuciPsa, skiniKrzno, podesiKrzno } = await js('krzno.js');
  const { DOGS } = await js('content.js');
  for (const d of DOGS) {
    const pas = createDog(d.id);
    for (let i = 0; i < 12; i++) pas.userData.update(0.05, { pose: 'sit' });
    const nagib = pas.userData.parts.body.rotation.x;
    const t0 = performance.now();
    const k = obuciPsa(pas);
    assert.ok(performance.now() - t0 < 3000, 'predugo');
    assert.ok(k, d.id);
    assert.equal(pas.userData.parts.body.rotation.x, nagib, 'poza se promijenila');
    const g = k.tijelo.geometry;
    const { position, skinWeight, normal } = g.attributes;
    assert.ok(position.count > 3000 && position.count < 30000, `${position.count}`);
    for (let i = 0; i < position.count; i += 37) {
      const w = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i);
      assert.ok(Math.abs(w - 1) < 1e-3);
      assert.ok(Number.isFinite(normal.getX(i)));
    }
    // svaki brid dijele točno dva trokuta: nema rupa
    const br = new Map();
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const x = ix[i + a];
      const y = ix[i + b];
      const kl = x < y ? `${x},${y}` : `${y},${x}`;
      br.set(kl, (br.get(kl) || 0) + 1);
    }
    assert.ok([...br.values()].every((n) => n % 2 === 0), 'rupa u tijelu');
    podesiKrzno(pas, 100);
    assert.equal(k.dlaka.visible, false);
    skiniKrzno(pas);
    assert.ok(k.mesh.every((m) => m.visible));
    assert.equal(k.tijelo.parent, null);
  }
});
