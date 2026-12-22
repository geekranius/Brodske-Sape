// Stabla, stijene, cvijeće i ostalo što je rasuto po Divljini. Svaka vrsta je jedan crtež
// (InstancedMesh) za cijeli vidljivi krug, a ne jedan po komadu svijeta: broj crteža ostaje isti
// koliko god svijet bio velik. Popis primjeraka puni se iznova kad se kamera pomakne ili okrene,
// samo s onim što se vidi. Izbliza se crta pun oblik, izdaleka jednostavniji.
import * as THREE from 'three';
import { povrsina } from './povrsine.js';
import { krosnjaGeo, jelaGeo, debloGeo, lisnati } from './priroda.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const kugla = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const valjak = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const krosnja = (r, sj) => krosnjaGeo(sj, 34).clone().scale(r, r, r);
const krosnjaD = (r, sj) => krosnjaGeo(sj, 13, 0).clone().scale(r, r, r);
const jela = (r, h, sj, n) => jelaGeo(sj, n).clone().scale(r, h, r);
// busen listova iz jedne točke: n listova, visina h, tjeme na 55 % duljine, vrh na visini vrh·h
function busen(n, h, vrh, sir, r) {
  const v = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (i % 2) * 0.25;
    const q = i % 2 ? 0.8 : 1;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const t = (d, y, b) => [c * d - s * b, y, s * d + c * b];
    const l0 = t(0.04, 0, -sir * 0.4);
    const d0 = t(0.04, 0, sir * 0.4);
    const l1 = t(r * 0.5 * q, h * q, -sir);
    const d1 = t(r * 0.5 * q, h * q, sir);
    v.push(...l0, ...l1, ...d0, ...d0, ...l1, ...d1, ...l1, ...t(r * q, h * vrh * q, 0), ...d1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  // osvijetljeno odozgo kao trava, bez tamnih naličja
  g.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

// oblici: { g: geometrija, d: jednostavnija za daljinu (null = u daljini se ne crta), m: materijal,
//           y, s: [sx, sy, sz], p: [x, z] pomak, r: [rx, ry, rz], boje: boja po primjerku }
function oblici() {
  const kora = (c) => povrsina(lam(c), 'kora');
  const deblo = kora(0x6b4a2e);
  const bijelo = kora(0xd9d4c8);
  const lisceHrast = lisnati(0x3f7a33, true);
  const lisceBreza = lisnati(0x8cc14f, true);
  const lisceGrm = lisnati(0x4f8f3a, true);
  const jelaM = lisnati(0x3d6b52, false);
  const snijeg = lam(0xf4f8fb);
  const sivi = lam(0x8e8a84);
  const crveni = lam(0xb5603c);
  const crveni2 = lam(0xd08a58);
  const kristalM = lam(0xa88cf0, { emissive: 0x35206a, transparent: true, opacity: 0.88 });
  const kristalM2 = lam(0x7fd8ff, { emissive: 0x123c52, transparent: true, opacity: 0.88 });
  const kaktusM = lam(0x4f8a4a);
  const drzak = lam(0xeadfca);
  const klobuk = lam(0xffffff);
  const tocke = lam(0xfff6e0);
  const pol = (r, w = 12, h = 6) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
  return {
    // ---- izvori (grebu se)
    grm: { doseg: 150, dijelovi: [
      { g: krosnja(0.9, 1), d: krosnjaD(0.9, 1), m: lisceGrm, y: 0.55, s: [1.2, 0.8, 1.2] },
      { g: kugla(0.16), d: null, m: lam(0x5560c8), y: 0.95, p: [0.45, 0.3] },
    ] },
    pamuk: { doseg: 150, dijelovi: [
      { g: krosnja(0.74, 2), d: krosnjaD(0.74, 2), m: lisnati(0x5d8f45, true), y: 0.5, s: [1, 0.9, 1] },
      { g: kugla(0.22, 1), d: null, m: lam(0xfafafa), y: 1.0, p: [0.2, 0.1] },
      { g: kugla(0.2, 1), d: null, m: lam(0xfafafa), y: 0.85, p: [-0.35, -0.2] },
    ] },
    breza: { doseg: 300, dijelovi: [
      { g: debloGeo(0.13, 0.2, 4.4, 2), d: valjak(0.15, 0.2, 4.4, 4), m: bijelo, y: 2.2 },
      { g: krosnja(1.6, 3), d: krosnjaD(1.6, 3), m: lisceBreza, y: 4.8, s: [1, 1.35, 1] },
    ] },
    hrast: { doseg: 300, dijelovi: [
      { g: debloGeo(0.32, 0.48, 3.6, 1), d: valjak(0.35, 0.48, 3.6, 4), m: deblo, y: 1.8 },
      { g: krosnja(2.75, 1), d: krosnjaD(2.75, 1), m: lisceHrast, y: 5.2, s: [1.15, 0.9, 1.15] },
      { g: krosnja(1.7, 2), d: null, m: lisnati(0x4d8a3c, true), y: 6.6, s: [1, 0.9, 1], p: [0.8, -0.5] },
    ] },
    stijena: { doseg: 200, dijelovi: [
      { g: new THREE.DodecahedronGeometry(1.25, 0), m: sivi, y: 0.7, s: [1.25, 0.85, 1.05] },
      { g: new THREE.DodecahedronGeometry(0.6, 0), d: null, m: lam(0x7a766f), y: 0.5, s: [1, 0.8, 1], p: [1.0, 0.4] },
    ] },
    ruda: { doseg: 200, dijelovi: [
      { g: new THREE.DodecahedronGeometry(1.2, 0), m: lam(0x4e4a48), y: 0.75, s: [1.2, 0.95, 1.1] },
      { g: new THREE.OctahedronGeometry(0.28, 0), m: lam(0xd9822b, { emissive: 0x4a2000 }), y: 1.3, s: [1, 1.4, 1], p: [0.3, 0.5] },
      { g: new THREE.OctahedronGeometry(0.22, 0), d: null, m: lam(0x7fd3ff, { emissive: 0x103040 }), y: 1.1, s: [1, 1.5, 1], p: [-0.5, 0.2] },
    ] },
    glina: { doseg: 130, dijelovi: [
      { g: pol(1.2, 10), m: lam(0xa0623c), s: [1.3, 0.6, 1.0] },
      { g: pol(0.5, 8, 5), d: null, m: lam(0xd8c07a), s: [1, 0.6, 1], p: [0.9, 0.6] },
    ] },
    mahovina: { doseg: 150, dijelovi: [
      { g: valjak(0.45, 0.5, 3.2, 8), d: valjak(0.45, 0.5, 3.2, 5), m: lam(0x5a4632), y: 0.45, r: [0, 0, Math.PI / 2] },
      { g: new THREE.CylinderGeometry(0.5, 0.55, 2.4, 8, 1, false, 0, Math.PI), d: null, m: lam(0x5f8f3a), y: 0.55, r: [0, 0, Math.PI / 2] },
      { g: new THREE.SphereGeometry(0.18, 8, 5), d: null, m: tocke, y: 0.95, s: [1, 0.6, 1], p: [0.6, 0.3] },
    ] },
    // ---- ukrasi
    cvijet: { doseg: 85, bezSjene: true, dijelovi: [
      { g: valjak(0.02, 0.03, 0.42, 3), d: null, m: lam(0x5f9a45), y: 0.2 },
      { g: kugla(0.17), m: lam(0xffffff), y: 0.46, s: [1, 0.65, 1], boje: [0xf2d04b, 0xff7fa8, 0xffffff, 0xb07cff, 0xff6a4a, 0x7aa8ff] },
    ] },
    suncokret: { doseg: 130, bezSjene: true, dijelovi: [
      { g: valjak(0.04, 0.05, 1.5, 4), d: null, m: lam(0x5f9a45), y: 0.75 },
      { g: valjak(0.42, 0.36, 0.1, 9), m: lam(0xf5c22e), y: 1.55, r: [1.15, 0, 0] },
      { g: valjak(0.2, 0.2, 0.14, 7), d: null, m: lam(0x5a3a1c), y: 1.57, r: [1.15, 0, 0] },
    ] },
    paprat: { doseg: 75, bezSjene: true, dijelovi: [{ g: busen(7, 0.95, 0.62, 0.17, 1.05), m: lam(0x4f8f42, { side: THREE.DoubleSide }), y: 0 }] },
    gljivica: { doseg: 65, bezSjene: true, dijelovi: [
      { g: valjak(0.05, 0.07, 0.26, 5), d: null, m: drzak, y: 0.13 },
      { g: pol(0.2, 8, 4), m: klobuk, y: 0.22, boje: [0xd8402f, 0xe8a24a, 0x9a6ad0, 0x4fc0b0] },
    ] },
    trska: { doseg: 110, bezSjene: true, dijelovi: [
      { g: valjak(0.03, 0.05, 1.6, 4), m: lam(0x7a9a4a), y: 0.8, r: [0.08, 0, 0.05] },
      { g: valjak(0.03, 0.05, 1.3, 4), d: null, m: lam(0x7a9a4a), y: 0.65, p: [0.22, 0.1], r: [-0.06, 0, -0.1] },
      { g: valjak(0.07, 0.07, 0.35, 5), d: null, m: lam(0x6b4426), y: 1.6, r: [0.08, 0, 0.05] },
    ] },
    trava_s: { doseg: 95, bezSjene: true, dijelovi: [{ g: busen(9, 0.85, 0.85, 0.05, 0.42), m: lam(0xc9a655, { side: THREE.DoubleSide }), y: 0 }] },
    kamen: { doseg: 200, dijelovi: [{ g: new THREE.DodecahedronGeometry(1, 0), m: sivi, y: 0.35, s: [1.1, 0.8, 0.95] }] },
    kamen_s: { doseg: 200, dijelovi: [
      { g: new THREE.DodecahedronGeometry(1.1, 0), m: lam(0x7f868f), y: 0.4, s: [1.1, 0.85, 1] },
      { g: pol(1.02, 9, 4), m: snijeg, y: 0.72, s: [1.02, 0.6, 0.94] },
    ] },
    kamen_c: { doseg: 200, dijelovi: [{ g: new THREE.DodecahedronGeometry(1.1, 0), m: crveni, y: 0.4, s: [1.15, 0.8, 1] }] },
    jela: { doseg: 300, dijelovi: [
      { g: debloGeo(0.22, 0.34, 2.2, 3, 0), d: null, m: deblo, y: 1.1 },
      { g: jela(2.1, 3.2, 0, 16), d: jela(2.1, 3.2, 0, 8), m: jelaM, y: 3.1 },
      { g: jela(1.6, 2.9, 1, 14), d: jela(1.6, 2.9, 1, 7), m: jelaM, y: 5.0 },
      { g: jela(1.05, 2.5, 2, 12), d: jela(1.05, 2.5, 2, 6), m: snijeg, y: 6.8 },
    ] },
    div: { doseg: 300, dijelovi: [
      { g: debloGeo(0.85, 1.7, 13, 2, 6), d: valjak(0.9, 1.6, 13, 6), m: kora(0x5a4430), y: 6.4 },
      { g: krosnja(5.6, 1), d: krosnjaD(5.6, 1), m: lisnati(0x2f6a34, true), y: 14.5, s: [1.1, 0.7, 1.1] },
      { g: krosnja(3.6, 3), d: krosnjaD(3.6, 3), m: lisnati(0x3c7a38, true), y: 11, s: [1, 0.6, 1], p: [3.2, 1.4] },
    ] },
    suho: { doseg: 200, dijelovi: [
      { g: valjak(0.09, 0.24, 3.8, 6), d: valjak(0.1, 0.24, 3.8, 4), m: lam(0x6a5a4c), y: 1.9 },
      { g: valjak(0.04, 0.1, 1.8, 5), d: null, m: lam(0x6a5a4c), y: 2.7, p: [0.6, 0], r: [0, 0, -0.9] },
      { g: valjak(0.04, 0.09, 1.5, 5), d: null, m: lam(0x6a5a4c), y: 3.1, p: [-0.5, 0.1], r: [0.2, 0, 0.9] },
    ] },
    stup: { doseg: 300, dijelovi: [
      { g: valjak(1.5, 2.1, 5, 8), m: crveni, y: 2.4 },
      { g: valjak(1.75, 1.45, 2.2, 8), m: crveni2, y: 6 },
      { g: valjak(2.2, 1.6, 2.6, 8), m: crveni, y: 8.4 },
    ] },
    kaktus: { doseg: 170, dijelovi: [
      { g: new THREE.CapsuleGeometry(0.32, 2, 3, 8), d: valjak(0.3, 0.32, 2.6, 5), m: kaktusM, y: 1.3 },
      { g: new THREE.CapsuleGeometry(0.17, 0.8, 2, 6), d: null, m: kaktusM, y: 1.7, p: [0.6, 0] },
      { g: new THREE.CapsuleGeometry(0.15, 0.5, 2, 6), d: null, m: kaktusM, y: 1.35, p: [-0.55, 0] },
      { g: kugla(0.14), d: null, m: lam(0xff7fa8), y: 2.7 },
    ] },
    kristal: { doseg: 260, dijelovi: [
      { g: new THREE.OctahedronGeometry(0.8, 0), m: kristalM, y: 1.3, s: [0.8, 2.5, 0.8], r: [0.12, 0, 0.1] },
      { g: new THREE.OctahedronGeometry(0.5, 0), m: kristalM2, y: 0.8, s: [0.8, 2.1, 0.8], p: [0.8, 0.3], r: [0, 0, -0.35] },
      { g: new THREE.OctahedronGeometry(0.42, 0), d: null, m: kristalM, y: 0.6, s: [0.8, 1.9, 0.8], p: [-0.6, -0.4], r: [0.3, 0, 0.4] },
    ] },
    gljiva: { doseg: 280, dijelovi: [
      { g: valjak(0.38, 0.6, 4, 9), d: valjak(0.4, 0.6, 4, 5), m: drzak, y: 2 },
      { g: pol(2.1, 16, 7), d: pol(2.1, 9, 4), m: klobuk, y: 3.8, s: [1, 0.72, 1], boje: [0xd8402f, 0x8a5ac8, 0xe08a3a, 0x3fa89c] },
      { g: valjak(2.05, 0.5, 0.35, 14), d: null, m: lam(0xf2e2c8), y: 3.7 },
      { g: kugla(0.3, 1), d: null, m: tocke, y: 5.05, s: [1, 0.4, 1], p: [0.8, 0.5] },
      { g: kugla(0.36, 1), d: null, m: tocke, y: 5.0, s: [1, 0.4, 1], p: [-0.7, 0.7] },
      { g: kugla(0.26, 1), d: null, m: tocke, y: 5.2, s: [1, 0.4, 1], p: [0, -0.8] },
    ] },
    panj: { doseg: 120, dijelovi: [
      { g: valjak(0.3, 0.42, 0.5, 8), m: lam(0x7a5636), y: 0.25 },
      { g: valjak(0.3, 0.3, 0.02, 8), d: null, m: lam(0xe8cfa0), y: 0.51 },
    ] },
  };
}

const m4 = new THREE.Matrix4();
const poz = new THREE.Vector3();
const kv = new THREE.Quaternion();
const kv2 = new THREE.Quaternion();
const eu = new THREE.Euler();
const mj = new THREE.Vector3();
const os = new THREE.Vector3(0, 1, 0);
const boja = new THREE.Color();
const BLIZU = 58; // do ovoliko metara pun oblik

export class Rasuto {
  constructor(root) {
    this.root = root;
    this.vrste = {};
    for (const [tip, V] of Object.entries(oblici())) {
      this.vrste[tip] = { doseg: V.doseg, dijelovi: V.dijelovi.map((D) => ({
        ...D,
        daleko: D.d === undefined ? D.g : D.d,
        paleta: D.boje?.map((b) => new THREE.Color(b)) || null,
        blizi: this.mreza(tip, D.g, D, !V.bezSjene),
        dalji: D.d === null || D.d === undefined ? null : this.mreza(tip, D.d, D, false),
      })) };
    }
    this.n = 0;
  }

  mreza(tip, geo, D, sjena) {
    const im = new THREE.InstancedMesh(geo, D.m, 32);
    im.count = 0;
    im.castShadow = sjena;
    im.receiveShadow = true;
    im.frustumCulled = false; // popis je već probran po pogledu
    im.name = `rasuto_${tip}`;
    im.userData = { bezKrosnje: true, razmakIgnore: true };
    im.visible = false;
    if (D.boje) im.setColorAt(0, boja.set(0xffffff));
    this.root.add(im);
    return im;
  }

  /** Matrica jednog dijela primjerka (s = { x, y, z, s, ry }). */
  matrica(s, D, out) {
    const c = Math.cos(s.ry);
    const n = Math.sin(s.ry);
    const [px, pz] = D.p || [0, 0];
    poz.set(s.x + (px * c + pz * n) * s.s, s.y + (D.y || 0) * s.s, s.z + (-px * n + pz * c) * s.s);
    kv.setFromAxisAngle(os, s.ry);
    if (D.r) kv.multiply(kv2.setFromEuler(eu.set(...D.r)));
    const q = D.s || [1, 1, 1];
    return out.compose(poz, kv, mj.set(q[0] * s.s, q[1] * s.s, q[2] * s.s));
  }

  /** Izračunaj matrice primjerka jednom, da punjenje bude samo prepisivanje. */
  pripremi(s) {
    const V = this.vrste[s.tip];
    const a = new Float32Array(V.dijelovi.length * 16);
    V.dijelovi.forEach((D, i) => this.matrica(s, D, m4).toArray(a, i * 16));
    s.mat = a;
    return s;
  }

  /** Zasebna kopija (tresenje dok pas grebe, pad stabla). */
  kopija(s) {
    const g = new THREE.Group();
    g.position.set(s.x, s.y, s.z);
    for (const D of this.vrste[s.tip].dijelovi) {
      const m = new THREE.Mesh(D.g, D.m);
      m.applyMatrix4(this.matrica({ ...s, x: 0, y: 0, z: 0 }, D, m4));
      m.castShadow = true;
      g.add(m);
    }
    g.userData.razmakIgnore = true;
    return g;
  }

  upisi(im, s, i, D) {
    let k = im.count;
    if (k >= im.instanceMatrix.count) this.povecaj(im);
    im.instanceMatrix.array.set(s.mat.subarray(i * 16, i * 16 + 16), k * 16);
    if (s.f < 1) {
      // na rubu vidljivog kruga stablo izraste iz tla, pa ne iskoči odjednom
      const a = im.instanceMatrix.array;
      k *= 16;
      for (let q = 0; q < 12; q++) a[k + q] *= s.f;
      a[k + 13] = s.y + (a[k + 13] - s.y) * s.f;
      k /= 16;
    }
    if (D.paleta) D.paleta[Math.floor((s.v || 0) * D.paleta.length)].toArray(im.instanceColor.array, k * 3);
    im.count = k + 1;
  }

  povecaj(im) {
    const n = im.instanceMatrix.count * 2;
    const zam = (a, v) => {
      const b = new THREE.InstancedBufferAttribute(new Float32Array(n * v), v);
      b.array.set(a.array);
      return b;
    };
    const m = im.instanceMatrix;
    const c = im.instanceColor;
    im.dispose(); // oslobodi stare spremnike na grafici
    im.instanceMatrix = zam(m, 16);
    if (c) im.instanceColor = zam(c, 3);
  }

  /** Popuni sve vrste primjercima iz komada koje kamera vidi. */
  osvjezi(komadi, kx, kz, fx, fz, kos, doseg) {
    for (const V of Object.values(this.vrste)) for (const D of V.dijelovi) {
      D.blizi.count = 0;
      if (D.dalji) D.dalji.count = 0;
    }
    this.n = 0;
    for (const K of komadi) {
      // cijeli komad iza leđa ili predaleko
      const cx = K.x0 + 32 - kx;
      const cz = K.z0 + 32 - kz;
      const cd = Math.hypot(cx, cz);
      if (cd > doseg + 46) continue;
      if (cd > 100 && (cx * fx + cz * fz) < cd * kos - 46) continue;
      for (const s of K.stvari) {
        if (s.vidljiv === false && !s.panj) continue;
        const dx = s.x - kx;
        const dz = s.z - kz;
        const d = Math.hypot(dx, dz);
        const V = this.vrste[s.tip];
        const max = Math.min(doseg, V.doseg);
        if (d > max) continue;
        // iza kamere ostaje samo ono što može baciti sjenu u sliku
        if (d > 34 && dx * fx + dz * fz < d * kos) continue;
        s.f = d > max * 0.86 ? Math.max(0.02, (max - d) / (max * 0.14)) : 1;
        if (s.vidljiv === false) {
          this.dodajPrimjerak(this.vrste.panj, s.panj, d);
          continue;
        }
        this.dodajPrimjerak(V, s, d);
      }
    }
    for (const V of Object.values(this.vrste)) for (const D of V.dijelovi) for (const im of [D.blizi, D.dalji]) {
      if (!im) continue;
      im.visible = im.count > 0;
      if (!im.count) continue;
      for (const a of [im.instanceMatrix, im.instanceColor]) {
        if (!a) continue;
        a.clearUpdateRanges();
        a.addUpdateRange(0, im.count * a.itemSize);
        a.needsUpdate = true;
      }
    }
  }

  dodajPrimjerak(V, s, d) {
    if (s.f == null) s.f = 1;
    this.n++;
    for (let i = 0; i < V.dijelovi.length; i++) {
      const D = V.dijelovi[i];
      if (d < BLIZU || D.d === undefined) this.upisi(D.blizi, s, i, D);
      else if (D.dalji) this.upisi(D.dalji, s, i, D);
    }
  }
}
