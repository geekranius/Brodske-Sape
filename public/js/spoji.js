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

// Kao `peci`, ali štedi memoriju: zajednički vrhovi, a normale i boje u bajtovima. Bez toga bi
// jedan čovjek od tridesetak kugli zauzeo oko megabajt.
function peciStedljivo(lista, baza) {
  let n = 0;
  let k = 0;
  for (const { geometry: g } of lista) {
    n += g.attributes.position.count;
    k += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(n * 3);
  const nor = new Int8Array(n * 3);
  const col = new Uint8Array(n * 3);
  const idx = n > 65535 ? new Uint32Array(k) : new Uint16Array(k);
  const inv = new THREE.Matrix4().copy(baza.matrixWorld).invert();
  const mx = new THREE.Matrix4();
  const nm = new THREE.Matrix3();
  const v = new THREE.Vector3();
  let o = 0;
  let q = 0;
  for (const m of lista) {
    const g = m.geometry;
    const p = g.attributes.position;
    const c = m.material.color;
    mx.multiplyMatrices(inv, m.matrixWorld);
    nm.getNormalMatrix(mx);
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[q++] = o + g.index.getX(i);
    else for (let i = 0; i < p.count; i++) idx[q++] = o + i;
    for (let i = 0; i < p.count; i++, o++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mx).toArray(pos, o * 3);
      v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(nm).normalize().multiplyScalar(127).round().toArray(nor, o * 3);
      col[o * 3] = Math.round(c.r * 255);
      col[o * 3 + 1] = Math.round(c.g * 255);
      col[o * 3 + 2] = Math.round(c.b * 255);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(geo, MAT);
  mesh.userData.spojeno = true;
  return mesh;
}

/**
 * Rjeđa mreža: vrhovi iste boje u istoj kockici stranice `celija` postanu jedan, a trokuti koji se
 * pritom stisnu otpadnu. Za lika koji je na zaslonu malen, pa se razlika ne vidi.
 */
function prorijedi(geo, celija) {
  const { position: P, normal: N, color: C } = geo.attributes;
  const novi = new Map();
  const kamo = new Uint32Array(P.count);
  const pos = [];
  const nor = [];
  const col = [];
  const broj = [];
  for (let i = 0; i < P.count; i++) {
    const k = i * 3;
    const [x, y, z] = [P.array[k], P.array[k + 1], P.array[k + 2]];
    // pas je manji od 4 m, pa osam bitova po osi i dvanaest za boju stanu u jedan broj
    const mjesto = ((Math.round(x / celija) & 255) * 65536 + (Math.round(y / celija) & 255) * 256 + (Math.round(z / celija) & 255)) * 4096;
    const kljuc = mjesto + ((C.array[k] >> 4) << 8 | (C.array[k + 1] >> 4) << 4 | C.array[k + 2] >> 4);
    let j = novi.get(kljuc);
    if (j === undefined) {
      novi.set(kljuc, (j = broj.length));
      broj.push(0);
      pos.push(0, 0, 0);
      nor.push(0, 0, 0);
      col.push(C.array[k], C.array[k + 1], C.array[k + 2]);
    }
    kamo[i] = j;
    broj[j]++;
    for (let q = 0; q < 3; q++) {
      pos[j * 3 + q] += P.array[k + q];
      nor[j * 3 + q] += N.array[k + q];
    }
  }
  broj.forEach((b, j) => {
    let d = Math.hypot(nor[j * 3], nor[j * 3 + 1], nor[j * 3 + 2]);
    // stisnuta ploča: normale su se poništile, a normala bez smjera crta se kao crna mrlja
    if (d < 13) {
      nor[j * 3 + 1] += 127;
      d = Math.hypot(nor[j * 3], nor[j * 3 + 1], nor[j * 3 + 2]) || 1;
    }
    for (let q = 0; q < 3; q++) {
      pos[j * 3 + q] /= b;
      nor[j * 3 + q] = Math.round((nor[j * 3 + q] / d) * 127);
    }
  });
  const idx = [];
  const I = geo.index.array;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [kamo[I[i]], kamo[I[i + 1]], kamo[I[i + 2]]];
    if (a !== b && b !== c && a !== c) idx.push(a, b, c);
  }
  geo.dispose();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 3, true));
  out.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 3, true));
  out.setIndex(broj.length > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return out;
}

/**
 * Čovjek iz likovi.js: tridesetak dijelova postane sedam, po jedan za svaki zglob i oko.
 * Glava, ruke, treptaj i sjena rade isto kao prije. Lik u ultra tijelu (ljudi.js) se preskače.
 */
export function spojiCovjeka(root) {
  const P = root.userData.parts;
  if (!root.userData.covjek || !P?.oci || root.userData.spojen || root.userData.ljudski !== undefined) return false;
  root.userData.spojen = true;
  root.updateMatrixWorld(true);
  const po = new Map([P.body, P.head, P.armL, P.armR, ...P.oci].map((z) => [z, []]));
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.normal || Array.isArray(o.material) || o.material.map || o.material.transparent) return;
    let z = o.parent;
    while (z && !po.has(z)) z = z.parent;
    if (z) po.get(z).push(o);
  });
  for (const [z, l] of po) {
    if (l.length < 2) continue;
    const m = peciStedljivo(l, z);
    m.castShadow = !P.oci.includes(z);
    for (const x of l) x.removeFromParent();
    z.add(m);
  }
  return true;
}

/**
 * Nepomična skupina: mreže istog materijala postanu jedna. Materijal ostaje isti (i s teksturom),
 * pa slika izgleda jednako na svakoj kvaliteti, a poziva crtanja je višestruko manje.
 */
export function spojiPoMaterijalu(grupa) {
  grupa.updateMatrixWorld(true);
  const po = new Map();
  grupa.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.children.length || o.name || !o.visible || Array.isArray(o.material)) return;
    if (o.userData.giba || o.material.transparent || o.material.vertexColors || o.material.userData.unique || o.matrixWorld.determinant() < 0) return;
    const a = o.geometry.attributes;
    if (!a.normal || !a.uv) return;
    for (let p = o.parent; p && p !== grupa; p = p.parent) if (p.userData.giba || p.name || !p.visible) return;
    const k = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${!!o.userData.razmakIgnore}`;
    if (!po.has(k)) po.set(k, []);
    po.get(k).push(o);
  });
  const inv = new THREE.Matrix4().copy(grupa.matrixWorld).invert();
  let manje = 0;
  for (const l of po.values()) {
    if (l.length < 2) continue;
    const dijelovi = l.map((o) => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
    const geo = new THREE.BufferGeometry();
    for (const [ime, vel] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const niz = new Float32Array(dijelovi.reduce((n, g) => n + g.attributes[ime].count * vel, 0));
      let o = 0;
      for (const g of dijelovi) {
        niz.set(g.attributes[ime].array, o);
        o += g.attributes[ime].array.length;
      }
      geo.setAttribute(ime, new THREE.BufferAttribute(niz, vel));
    }
    for (const g of dijelovi) g.dispose();
    const m = new THREE.Mesh(geo, l[0].material);
    m.castShadow = l[0].castShadow;
    m.receiveShadow = l[0].receiveShadow;
    m.userData = { ...l[0].userData, spojeno: true };
    for (const x of l) x.removeFromParent();
    grupa.add(m);
    manje += l.length - 1;
  }
  return manje;
}

/**
 * Kutija s popisom materijala crta se jednom za svaku stranu, i kad su strane iste. Ovdje se strane
 * istog materijala poredaju jedna do druge: kuća je dva poziva crtanja umjesto šest.
 */
export function sazmiStrane(grupa) {
  let manje = 0;
  grupa.traverse((o) => {
    const staro = o.geometry?.groups;
    if (!o.isMesh || o.isInstancedMesh || !Array.isArray(o.material) || !o.geometry.index) return;
    const razni = [...new Set(staro.map((s) => o.material[s.materialIndex]))];
    if (razni.length >= staro.length || razni.some((m) => !m || m.transparent)) return;
    const geo = o.geometry.clone();
    const iz = geo.index.array;
    const u = new iz.constructor(iz.length);
    geo.clearGroups();
    let n = 0;
    razni.forEach((m, i) => {
      const od = n;
      for (const s of staro) {
        if (o.material[s.materialIndex] !== m) continue;
        u.set(iz.subarray(s.start, s.start + s.count), n);
        n += s.count;
      }
      geo.addGroup(od, n - od, i);
    });
    geo.setIndex(new THREE.BufferAttribute(u, 1));
    o.geometry = geo;
    o.material = razni.length > 1 ? razni : razni[0];
    manje += staro.length - razni.length;
  });
  return manje;
}

/** Lik (pas, čovjek): dijelovi istog zgloba postanu jedna mreža. zglobovi = grupe koje se miču. */
export function spojiLik(root, zglobovi, celija = 0) {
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
    const m = (celija ? peciStedljivo : peci)(l, z);
    if (celija) m.geometry = prorijedi(m.geometry, celija);
    for (const x of l) x.removeFromParent();
    m.castShadow = z === zglobovi[0]; // sjenu baca samo trup, dovoljno za cijelog psa
    z.add(m);
  }
}
/** celija > 0: još i rjeđa mreža, za psa u gužvi ili daljini (vidi guzva.js). */
export function spojiPsa(root, celija = 0) {
  const p = root.userData.parts;
  p.kruto = true; // cijela noga je jedna mreža, bez koljena
  const rep = [];
  p.tail.traverse((o) => o.isGroup && rep.push(o));
  spojiLik(root, [p.body, p.head, p.earL, p.earR, ...rep, ...p.legs.map((l) => l.pivot)], celija);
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
