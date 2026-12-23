// Izgled svega za dasku: snowboard, skateboard, ograde i velika staza na Papuku.
// Sve što stoji na mjestu spaja se u nekoliko mreža s bojom po vrhu, da staza radi i na mobitelu.
import * as THREE from 'three';
import { povrsina } from './povrsine.js';
import { STAZA, RAMPE, KOLIBA, POTOK, SINE, SLOVA_STAZE, SNJEGOVICI, snijeg, visina, uSvijet } from './staza-daske.js';
import { SLOVA } from './trikovi.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const BOJE_OGRADE = { cijev: 0xd0302a, trupac: 0x8a5a34, kutija: 0x7a4ab0, sljeme: 0xffc83d };
const C = new THREE.Color();
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const E = new THREE.Euler();
const V = new THREE.Vector3();
const J = new THREE.Vector3(1, 1, 1);

/** Skuplja obojene oblike u jednu mrežu. */
export class Skup {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  geo(g, boja, m = null) {
    const r = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    if (m) r.applyMatrix4(m);
    C.set(boja);
    const { position: p, normal: n } = r.attributes;
    for (let i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i));
      this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      this.c.push(C.r, C.g, C.b);
    }
    r.dispose();
  }
  na(g, boja, x, y, z, rx = 0, ry = 0, rz = 0, s = J) {
    this.geo(g, boja, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), s));
  }
  /** Greda ili cijev između dvije točke. */
  izmedu(a, b, r, boja, sir = 0) {
    const d = V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = d.length();
    const g = sir ? new THREE.BoxGeometry(sir, L, r * 2) : new THREE.CylinderGeometry(r, r, L, 8);
    const q = Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    this.geo(g, boja, M.compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, J));
  }
  /** Četverokut (a, b, c, d u krug), ravno osvijetljen. */
  cetiri(a, b, c, d, boja) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.computeVertexNormals();
    this.geo(g, boja);
  }
  mreza(mat = lam(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), sjena = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = sjena;
    m.receiveShadow = true;
    m.userData.razmakIgnore = true;
    return m;
  }
}

// ------------------------------------------------------------------ daske
export function daskaMesh() {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.5, 4, 12), lam(0x7a4ab0));
  d.rotation.x = Math.PI / 2;
  d.scale.set(1, 1, 0.12);
  d.position.y = 0.05;
  g.add(d);
  const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 1.3), lam(0xffc83d));
  p.position.y = 0.09;
  g.add(p);
  g.userData.razmakIgnore = true;
  return g;
}
export function skateMesh() {
  const S = new Skup();
  // gornja strana je tamna, donja šarena, pa se okret daske dobro vidi
  S.na(new THREE.BoxGeometry(0.46, 0.035, 1.1), 0x23272e, 0, 0.185, 0);
  S.na(new THREE.BoxGeometry(0.46, 0.03, 1.1), 0xff7a2f, 0, 0.153, 0);
  for (const s of [-1, 1]) {
    S.na(new THREE.BoxGeometry(0.46, 0.035, 0.34), 0x23272e, 0, 0.235, s * 0.69, -s * 0.36);
    S.na(new THREE.BoxGeometry(0.46, 0.03, 0.34), 0xffd84a, 0, 0.204, s * 0.68, -s * 0.36);
    S.na(new THREE.BoxGeometry(0.3, 0.06, 0.09), 0xaab2ba, 0, 0.11, s * 0.42);
    for (const k of [-1, 1]) S.na(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), 0xf4f4f4, k * 0.2, 0.075, s * 0.42, 0, 0, Math.PI / 2);
  }
  const g = new THREE.Group();
  g.add(S.mreza());
  g.userData.razmakIgnore = true;
  return g;
}

// ------------------------------------------------------------------ ograde
/** gdje(x, z, y) → [x, y, z] u svijetu; tlo(x, z) = visina ispod ograde. */
export function ogradeU(S, sine, gdje = (x, z, y) => [x, y, z], tlo = null) {
  for (const s of sine) {
    const boja = BOJE_OGRADE[s.vrsta];
    const L = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    const n = Math.max(1, Math.round(L / 3));
    const t = (i) => [0, 1, 2].map((k) => s.a[k] + ((s.b[k] - s.a[k]) * i) / n);
    for (let i = 0; i <= n; i++) {
      const p = t(i);
      const vrh = gdje(...p);
      const dno = tlo ? tlo(p[0], p[1]) : p[2] - 0.62;
      if (p[2] - dno > 0.12) S.izmedu(gdje(p[0], p[1], dno - 0.25), vrh, s.vrsta === 'trupac' ? 0.09 : 0.045, s.vrsta === 'trupac' ? 0x5a3e28 : 0x5a6470);
      if (!i) continue;
      const o = t(i - 1);
      if (s.vrsta === 'kutija') S.izmedu(gdje(o[0], o[1], o[2] - 0.12), gdje(p[0], p[1], p[2] - 0.12), 0.11, boja, 0.55);
      else {
        const r = s.vrsta === 'trupac' ? 0.17 : 0.07;
        S.izmedu(gdje(o[0], o[1], o[2] - r), gdje(p[0], p[1], p[2] - r), r, boja);
      }
    }
  }
}
export function dodajOgrade(root, sine) {
  const S = new Skup();
  ogradeU(S, sine);
  root.add(S.mreza());
}

/** Slovo koje se skuplja. */
export function slovoMesh(t) {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = '#ffd84a';
  c.strokeStyle = '#ffffff';
  c.lineWidth = 10;
  c.beginPath();
  c.arc(64, 64, 56, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = '#3a2408';
  c.font = 'bold 84px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(t, 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.setScalar(1.3);
  s.userData.razmakIgnore = true;
  return s;
}
export function slovaMesh(root, slova, uS = null) {
  return slova.map((s, i) => {
    const m = slovoMesh(SLOVA[i]);
    const p = uS ? uS(s.x, s.z, s.y, {}) : s;
    m.position.set(p.x, p.y, p.z);
    root.add(m);
    return m;
  });
}

// ------------------------------------------------------------------ velika staza
const DIJELOVA = 6;
const STUPCI = [0, 2.2, 4.4, 5.4, 6.2, 6.9, 7.4, 7.8, 8.24, 8.5, 9.2, 10.4, 11.7, 13, 14, 16, 19, 23, 28, 34, 40];
const T = (x, z, y) => {
  const p = uSvijet(x, z, y, {});
  return [p.x, p.y, p.z];
};

/** Složi stazu; vidi se samo dok je pas na njoj. Vraća { g, slova, snjegovici }. */
export function velikaStaza(textBoard, tekstura) {
  const g = new THREE.Group();
  g.name = 'velikaStaza';
  const xs = [...STUPCI.slice(1).reverse().map((x) => -x), ...STUPCI];
  const snijegMat = povrsina(new THREE.MeshLambertMaterial({ map: tekstura, vertexColors: true }), 'snijeg');
  const L = STAZA.duljina;
  const cBijela = new THREE.Color(0xffffff);
  const cSjena = new THREE.Color(0xc9d9ea);
  const cPruga = new THREE.Color(0xe2ecf6);
  let a = 7919;
  const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  for (let d = 0; d < DIJELOVA; d++) {
    const z0 = (L / DIJELOVA) * d;
    const nz = Math.round(L / DIJELOVA / 1.25);
    const pos = [];
    const uv = [];
    const col = [];
    const idx = [];
    for (let i = 0; i <= nz; i++) {
      const z = z0 + ((L / DIJELOVA) * i) / nz;
      xs.forEach((x, j) => {
        pos.push(...T(x, z, snijeg(x, z)));
        uv.push(x / 4, z / 4);
        const ax = Math.abs(x);
        // uređena staza ima poprečne tragove stroja, rub je u plavkastoj sjeni
        C.copy(cBijela).lerp(cPruga, ax < 8 && Math.floor(z / 5) % 2 ? 0.9 : 0.15).lerp(cSjena, ax > 13 ? 0.75 : ax > 8 ? 0.5 : 0);
        col.push(C.r, C.g, C.b);
        if (!i || !j) return;
        const e = i * xs.length + j;
        idx.push(e - xs.length - 1, e - 1, e - xs.length, e - xs.length, e - 1, e);
      });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, snijegMat);
    m.receiveShadow = true;
    g.add(m);

    // šuma, štapovi uz rub i oprema ovog dijela
    const S = new Skup();
    const S2 = new Skup();
    const z1 = z0 + L / DIJELOVA;
    for (let k = 0; k < 46; k++) {
      const s = k % 2 ? 1 : -1;
      const x = s * (16.5 + rnd() ** 1.5 * 22);
      const z = z0 + rnd() * (z1 - z0);
      const v = 0.9 + rnd() * 0.9;
      const [wx, wy, wz] = T(x, z, snijeg(x, z));
      const vel = new THREE.Vector3(v, v, v);
      S.na(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 5), 0x5a3e28, wx, wy + 0.6 * v, wz, 0, 0, 0, vel);
      for (const [y, r, h, c] of [[1.8, 1.6, 2.4, 0x2c5a3a], [3.4, 1.1, 2.1, 0x356a46]]) {
        S.na(new THREE.ConeGeometry(r, h, 7), c, wx, wy + y * v, wz, 0, k, 0, vel);
        S.na(new THREE.ConeGeometry(r * 0.8, h * 0.45, 7), 0xf6f9fc, wx, wy + (y + h * 0.31) * v, wz, 0, k, 0, vel);
      }
    }
    for (let z = Math.ceil(z0 / 10) * 10; z < z1; z += 10) for (const s of [-1, 1]) {
      const [wx, wy, wz] = T(s * 13.6, z, snijeg(13.6, z));
      S2.na(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 6), Math.floor(z / 10) % 2 ? 0xd0302a : 0xffc83d, wx, wy + 0.8, wz);
    }
    ploha(S2, RAMPE.filter((r) => r.z > z0 && r.z <= z1));
    ogradeU(S2, SINE.filter((s) => s.a[1] >= z0 && s.a[1] < z1), T, visina);
    g.add(S.mreza(undefined, false), S2.mreza());
  }

  // koliba: brvnara sa snijegom na krovu
  const K = new Skup();
  const kz = 8;
  for (let i = 0; i < kz; i++) {
    const za = KOLIBA.z1 + ((KOLIBA.z2 - KOLIBA.z1) * i) / kz;
    const zb = KOLIBA.z1 + ((KOLIBA.z2 - KOLIBA.z1) * (i + 1)) / kz;
    const w = KOLIBA.pol;
    const v = (x, z, d) => T(x, z, snijeg(0, z) + KOLIBA.vis + d);
    K.cetiri(v(-w, za, 0.01), v(-w, zb, 0.01), v(w, zb, 0.01), v(w, za, 0.01), 0xf6f9fc);
    for (const s of [-1, 1]) {
      K.cetiri(v(s * w, za, 0.01), v(s * w, zb, 0.01), v(s * w, zb, -0.35), v(s * w, za, -0.35), 0xffffff);
      for (let r = 0; r < 5; r++) K.cetiri(v(s * (w - 0.15), za, -0.35 - r * 0.45), v(s * (w - 0.15), zb, -0.35 - r * 0.45), v(s * (w - 0.15), zb, -0.8 - r * 0.45), v(s * (w - 0.15), za, -0.8 - r * 0.45), r % 2 ? 0x7a4e2c : 0x8f5f38);
    }
  }
  const kraj = (x, d) => T(x, KOLIBA.z2, snijeg(0, KOLIBA.z2) + KOLIBA.vis + d);
  K.cetiri(kraj(-KOLIBA.pol, 0.01), kraj(KOLIBA.pol, 0.01), kraj(KOLIBA.pol, -3), kraj(-KOLIBA.pol, -3), 0x8f5f38);
  const van = (x, d) => T(x, KOLIBA.z2 + 0.03, snijeg(0, KOLIBA.z2) + KOLIBA.vis + d);
  K.cetiri(van(-0.6, -0.6), van(0.6, -0.6), van(0.6, -2.4), van(-0.6, -2.4), 0x4a2f1c);
  for (const s of [-2.1, 2.1]) K.cetiri(van(s - 0.5, -0.7), van(s + 0.5, -0.7), van(s + 0.5, -1.5), van(s - 0.5, -1.5), 0xffd98a);
  // potok
  for (let x = -14; x < 14; x += 2) {
    const v = (xx, z) => T(xx, z + Math.sin(xx * 0.7) * 0.5, snijeg(xx, z) + 0.07);
    K.cetiri(v(x, POTOK.z1), v(x, POTOK.z2), v(x + 2, POTOK.z2), v(x + 2, POTOK.z1), 0x57b4e0);
  }
  g.add(K.mreza());

  const natpis = (z, t, boja) => {
    const L2 = new THREE.Group();
    const p = uSvijet(0, z, snijeg(0, z), {});
    const S = new Skup();
    for (const s of [-1, 1]) S.na(new THREE.BoxGeometry(0.4, 6, 0.4), 0x23272e, s * 9, 3.4, 0);
    L2.add(S.mreza());
    for (const k of [0, Math.PI]) {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(17.6, 1.7), textBoard([t], { w: 17.6, h: 1.7, bg: boja, size: 58 }));
      n.position.set(0, 5.5, k ? -0.05 : 0.05);
      n.rotation.y = k;
      L2.add(n);
    }
    L2.position.set(p.x, p.y, p.z);
    L2.rotation.y = p.h;
    g.add(L2);
  };
  natpis(13, 'VELIKA STAZA · START', '#7a4ab0');
  natpis(STAZA.cilj, 'VELIKA STAZA · CILJ', '#d0302a');

  const slova = slovaMesh(g, SLOVA_STAZE, uSvijet);
  const snjegovici = SNJEGOVICI.map(({ x, z }) => {
    const S = new Skup();
    for (const [r, y] of [[0.55, 0.45], [0.4, 1.2], [0.28, 1.75]]) S.na(new THREE.SphereGeometry(r, 9, 7), 0xf9fcff, 0, y, 0);
    S.na(new THREE.ConeGeometry(0.06, 0.34, 6), 0xff8a2a, 0, 1.75, -0.4, -Math.PI / 2);
    for (const s of [-1, 1]) S.na(new THREE.SphereGeometry(0.045, 6, 5), 0x1d1d1d, s * 0.11, 1.84, -0.25);
    S.na(new THREE.CylinderGeometry(0.2, 0.24, 0.3, 9), 0xd0302a, 0, 2.1, 0);
    const m = S.mreza();
    const p = uSvijet(x, z, snijeg(x, z), {});
    m.position.set(p.x, p.y, p.z);
    m.rotation.y = p.h;
    g.add(m);
    return m;
  });
  return { g, slova, snjegovici };
}

/** Rampe kao klinovi s obojenim rubom. */
function ploha(S, rampe) {
  for (const r of rampe) {
    const n = 8;
    const y = (x, i) => snijeg(x, r.z - r.dul + (r.dul * i) / n) + r.vis * (i / n) ** 1.6 + 0.03;
    const z = (i) => r.z - r.dul + (r.dul * i) / n;
    const w = r.sir / 2;
    for (let i = 0; i < n; i++) {
      const p = [r.x - w, r.x, r.x + w];
      for (let k = 0; k < 2; k++) S.cetiri(T(p[k], z(i), y(p[k], i)), T(p[k], z(i + 1), y(p[k], i + 1)), T(p[k + 1], z(i + 1), y(p[k + 1], i + 1)), T(p[k + 1], z(i), y(p[k + 1], i)), i === n - 1 ? 0x7a4ab0 : i % 2 ? 0xd3e6f7 : 0xc4dcf2);
      for (const s of [p[0], p[2]]) S.cetiri(T(s, z(i), y(s, i)), T(s, z(i + 1), y(s, i + 1)), T(s, z(i + 1), snijeg(s, z(i + 1)) - 0.4), T(s, z(i), snijeg(s, z(i)) - 0.4), 0x9fc0de);
    }
    S.cetiri(T(r.x - w, r.z, y(r.x - w, n)), T(r.x + w, r.z, y(r.x + w, n)), T(r.x + w, r.z, snijeg(r.x + w, r.z) - 0.5), T(r.x - w, r.z, snijeg(r.x - w, r.z) - 0.5), 0x9fc0de);
  }
}
