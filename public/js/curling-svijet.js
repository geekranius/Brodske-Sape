// Izgled curlinga: staze s kućama, granitno kamenje i metle. Mjere su prave (curling-logika.js).
import * as THREE from 'three';
import { STAZA, KAMEN } from './curling-logika.js';

// iste boje kao krugovi ekipa u sport.js
export const EKIPE = [{ name: 'Plavi', boja: 0x3f8cff, css: '#8fbcff' }, { name: 'Crveni', boja: 0xff5648, css: '#ff9a90' }];
export const RAZMAK_STAZA = 4.85; // od sredine jedne do sredine druge staze
export const BOJE_KUCE = [0x2f9e68, 0xf6fbff, 0xf0b91c, 0xf6fbff];
const VISINA = 0.05; // led je malo iznad tla

/** Točka staze u svijetu. Svaki drugi end se igra u suprotnom smjeru (okrenuto). */
export function uSvijet(st, x, y, okrenuto, out = {}) {
  const u = okrenuto ? -x : x;
  const v = okrenuto ? STAZA.sredina - y : y - STAZA.sredina;
  const s = Math.sin(st.ry);
  const c = Math.cos(st.ry);
  out.x = st.x + s * v - c * u;
  out.z = st.z + c * v + s * u;
  return out;
}
/** Kut psa koji gleda niz stazu (kamo kamen putuje). */
export const smjer = (st, okrenuto) => st.ry + (okrenuto ? Math.PI : 0);

/** Staze jednog borilišta: sredine u svijetu, svaka sa svojim mjestom za početak. */
export function stazeMjesta(m) {
  const c = Math.cos(m.ry);
  const s = Math.sin(m.ry);
  return Array.from({ length: m.staza }, (_, i) => {
    const u = (i - (m.staza - 1) / 2) * RAZMAK_STAZA;
    return { x: m.x - c * u, z: m.z + s * u, ry: m.ry };
  });
}
/** Vanjske mjere borilišta (u smjeru staze i poprijeko), s ogradom. */
export const mjereMjesta = (m) => ({ d: STAZA.duljina + 0.4, w: m.staza * RAZMAK_STAZA + 0.3 });

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });

/** Rubovi ograde: [širina, dubina, x, z] u mjerama borilišta. */
function ograda(m) {
  const M = mjereMjesta(m);
  return [-1, 1].flatMap((s) => [[0.16, M.d + 0.3, s * (M.w / 2 + 0.08), 0], [M.w, 0.16, 0, s * (M.d / 2 + 0.08)]]);
}
export function sudariCurlinga(m, addBox) {
  const c = Math.cos(m.ry);
  const q = Math.sin(m.ry);
  for (const [w, d, x, z] of ograda(m)) addBox(m.x + c * x + q * z, m.z - q * x + c * z, w, d, m.ry, 0.48);
}

export function dodajCurling(m, { textBoard, gy }) {
  const g = new THREE.Group();
  g.position.set(m.x, gy(m.x, m.z), m.z);
  g.rotation.y = m.ry;
  g.userData.razmakIgnore = true;
  const M = mjereMjesta(m);
  const D = STAZA.duljina;
  const ravno = (geo, boja, x, v, y) => {
    const o = new THREE.Mesh(geo, lam(boja));
    o.rotation.x = -Math.PI / 2;
    o.position.set(x, y, v);
    o.receiveShadow = true;
    o.userData.razmakIgnore = true;
    g.add(o);
    return o;
  };
  ravno(new THREE.PlaneGeometry(M.w, M.d), 0xd3ecfa, 0, 0, VISINA).material.emissive.setHex(0x1c2a30);
  for (let i = 0; i < m.staza; i++) {
    const x = -(i - (m.staza - 1) / 2) * RAZMAK_STAZA;
    const W = STAZA.pola * 2;
    ravno(new THREE.PlaneGeometry(0.03, D - 3), 0x33475a, x, 0, VISINA + 0.012); // središnja crta
    for (const k of [-1, 1]) {
      const tee = -k * STAZA.sredina;
      STAZA.krugovi.forEach((r, j) => ravno(new THREE.CircleGeometry(r, 48), BOJE_KUCE[j], x, tee, VISINA + 0.004 + j * 0.003));
      ravno(new THREE.PlaneGeometry(W, 0.04), 0x33475a, x, tee, VISINA + 0.016);
      ravno(new THREE.PlaneGeometry(W, 0.04), 0x33475a, x, tee + k * STAZA.straznja, VISINA + 0.016);
      ravno(new THREE.PlaneGeometry(W, 0.1), 0xd0302a, x, tee + k * STAZA.hog, VISINA + 0.016);
      for (const s of [-1, 1]) {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.22), lam(0x1d2430));
        h.position.set(x + s * 0.14, VISINA + 0.03, k * (-STAZA.hack + STAZA.sredina) );
        g.add(h);
      }
    }
    if (i) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, D), lam(0x2a3a4a));
      r.position.set(x + RAZMAK_STAZA / 2, VISINA + 0.045, 0);
      g.add(r);
    }
  }
  // niska ograda: pas je preskoči ili uđe s početnog kruga
  const bijela = lam(0xf4f4f4);
  const plava = lam(0x1f4f7a);
  for (const [w, d, x, z] of ograda(m)) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.42, d), bijela);
    b.position.set(x, 0.21, z);
    b.castShadow = true;
    g.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.07, d + 0.02), plava);
    t.position.set(x, 0.44, z);
    g.add(t);
  }
  // natpis na oba kraja, iznad kuće
  for (const k of [-1, 1]) {
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 8), lam(0x5a6470));
      st.position.set(s * (M.w / 2 - 0.3), 1.8, k * (M.d / 2 + 0.35));
      g.add(st);
    }
    const n = new THREE.Mesh(new THREE.PlaneGeometry(M.w - 1, 0.9), textBoard(['CURLING'], { w: M.w - 1, h: 0.9, bg: '#1f4f7a', size: 64 }));
    n.position.set(0, 3.2, k * (M.d / 2 + 0.28));
    n.rotation.y = k > 0 ? Math.PI : 0;
    g.add(n);
    const iza = new THREE.Mesh(new THREE.PlaneGeometry(M.w - 1, 0.9), plava);
    iza.position.set(0, 3.2, k * (M.d / 2 + 0.3));
    iza.rotation.y = k > 0 ? 0 : Math.PI;
    g.add(iza);
  }
  return g;
}

// ------------------------------------------------------------------ kamen
let PROFIL = null;
function dijelovi() {
  if (PROFIL) return PROFIL;
  const r = KAMEN.r;
  const t = [[0, 0], [r * 0.5, 0], [r * 0.9, 0.022], [r, 0.05], [r, 0.066], [r * 0.9, 0.094], [r * 0.55, 0.114], [0, 0.114]].map(([x, y]) => new THREE.Vector2(x, y));
  const drska = new THREE.BoxGeometry(0.035, 0.03, 0.16);
  drska.translate(0, 0.165, 0.02);
  const vrat = new THREE.CylinderGeometry(0.018, 0.024, 0.06, 8);
  vrat.translate(0, 0.14, -0.045);
  PROFIL = {
    tijelo: new THREE.LatheGeometry(t, 24),
    pojas: new THREE.CylinderGeometry(r + 0.001, r + 0.001, 0.014, 24, 1, true).translate(0, 0.058, 0),
    ploca: new THREE.CylinderGeometry(0.075, 0.078, 0.012, 20).translate(0, 0.118, 0),
    drska, vrat,
    granit: lam(0x8a8f96),
    svijetli: lam(0xc3c8ce),
    boje: EKIPE.map((e) => lam(e.boja)),
  };
  return PROFIL;
}
export function kamenMesh(tim) {
  const P = dijelovi();
  const g = new THREE.Group();
  const dodaj = (geo, mat, sjena = false) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = sjena;
    g.add(m);
  };
  dodaj(P.tijelo, P.granit, true);
  dodaj(P.pojas, P.svijetli);
  for (const d of [P.ploca, P.drska, P.vrat]) dodaj(d, P.boje[tim]);
  g.userData.zajednicko = true;
  return g;
}
export function metlaMesh(tim) {
  const g = new THREE.Group();
  const drzak = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.15, 7), lam(0xe9e2d0));
  drzak.rotation.x = -0.85;
  drzak.position.set(0, 0.42, 0.42);
  const glava = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.08), lam(EKIPE[tim].boja));
  glava.position.y = 0.04;
  g.add(drzak, glava);
  return g;
}
/** Metla kojom skip pokazuje kamo se gađa, s krugom na ledu. */
export function ciljMesh() {
  const g = new THREE.Group();
  const m = metlaMesh(0);
  m.children[0].rotation.x = 0;
  m.children[0].position.set(0, 0.6, 0);
  g.add(m);
  const k = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.24, 28), new THREE.MeshBasicMaterial({ color: 0x1fa34a, side: THREE.DoubleSide }));
  k.rotation.x = -Math.PI / 2;
  k.position.y = 0.012;
  g.add(k);
  g.userData.glava = m.children[1];
  return g;
}
/** Crta puta po ledu: do 60 točaka. */
export function putMesh() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(60 * 6), 3));
  const idx = [];
  for (let i = 0; i < 59; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1fa34a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }));
  m.frustumCulled = false;
  return m;
}
export const LED_Y = VISINA + 0.02;
