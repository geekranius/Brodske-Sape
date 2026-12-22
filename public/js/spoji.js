// Spajanje više malih mreža u jednu s bojama po vrhovima: pas od ~40 dijelova postane ~10 poziva
// crtanja, a nepomični svijet nekoliko. Treba za Dolinu skloništa, gdje je mnogo pasa odjednom.
import * as THREE from 'three';

const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });

function peci(lista, baza) {
  let n = 0;
  const dijelovi = lista.map((m) => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    n += g.attributes.position.count;
    return { g, m };
  });
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const inv = new THREE.Matrix4().copy(baza.matrixWorld).invert();
  const mx = new THREE.Matrix4();
  const nm = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let o = 0;
  for (const { g, m } of dijelovi) {
    mx.multiplyMatrices(inv, m.matrixWorld);
    nm.getNormalMatrix(mx);
    const p = g.attributes.position;
    const q = g.attributes.normal;
    const c = m.material.color;
    for (let i = 0; i < p.count; i++, o += 3) {
      v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray(pos, o);
      v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize().toArray(nor, o);
      col[o] = c.r;
      col[o + 1] = c.g;
      col[o + 2] = c.b;
    }
    if (g !== m.geometry) g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, MAT);
  mesh.userData.spojeno = true;
  return mesh;
}

/** Lik (pas, čovjek): dijelovi istog zgloba postanu jedna mreža. zglobovi = grupe koje se miču. */
export function spojiLik(root, zglobovi) {
  root.updateMatrixWorld(true);
  const po = new Map(zglobovi.filter(Boolean).map((z) => [z, []]));
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.normal) return;
    let z = o.parent;
    while (z && !po.has(z)) z = z.parent;
    if (z) po.get(z).push(o);
  });
  for (const [z, l] of po) {
    if (!l.length) continue;
    const m = peci(l, z);
    for (const x of l) x.removeFromParent();
    m.castShadow = z === zglobovi[0]; // sjenu baca samo trup, dovoljno za cijelog psa
    z.add(m);
  }
}
export function spojiPsa(root) {
  const p = root.userData.parts;
  const rep = [];
  p.tail.traverse((o) => o.isGroup && rep.push(o));
  spojiLik(root, [p.body, p.head, p.earL, p.earR, ...rep, ...p.legs.map((l) => l.pivot)]);
}
export function oslobodi(root) {
  root.traverse((o) => {
    if (o.userData.spojeno) o.geometry.dispose();
    // natpis s imenom je vlastita slika svakog lika: bez ovoga ostaje u memoriji grafike
    if (o.isSprite) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
}

/** Nepomična grupa: sve obične jednobojne mreže u najviše dvije (sa sjenom i bez nje). */
export function spojiNepomicno(grupa) {
  grupa.updateMatrixWorld(true);
  const s = [];
  const b = [];
  grupa.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.name || o.userData.giba) return;
    for (let p = o.parent; p && p !== grupa; p = p.parent) if (p.userData.giba || p.userData.odvojeno) return;
    const m = o.material;
    if (m.type !== 'MeshLambertMaterial' || m.map || m.transparent || m.userData.unique || m.emissive?.getHex()) return;
    (o.castShadow ? s : b).push(o);
  });
  for (const l of [s, b]) {
    if (l.length < 2) continue;
    const m = peci(l, grupa);
    for (const x of l) x.removeFromParent();
    m.castShadow = l === s;
    m.receiveShadow = true;
    grupa.add(m);
  }
}
