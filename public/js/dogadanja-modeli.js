// Izgled zajedničkih događanja: igrališta (stalno stoje), štandovi u taborima, ploča na Vatrištu,
// kola putujućeg trgovca i stvari koje se pojave samo dok događanje traje (vatre, zvjezdice, ovce…).
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { boxCollider, circleCollider } from './physics.js';
import { IGRALISTA } from './divljina-krajevi.js';
import { TOR, KANTE, DRVA, PODIJ, BOJE, STAZA } from './dogadanja-podaci.js';
import { VATRISTE_DOG } from './dogadanja-sadrzaj.js';
import { TRGOVCI, STANDOVI, standNa } from './trgovci-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjajni = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
const dio = (g, geo, mat, x = 0, y = 0, z = 0, rot = null, sjena = true) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  m.castShadow = sjena;
  m.receiveShadow = true;
  g.add(m);
  return m;
};
const giba = (o) => {
  o.userData.giba = true;
  return o;
};
const DRVO = 0x7a5636;
const DASKA = 0xa9794a;
const VESELE = [0xff5a5a, 0xffd23f, 0x4fc45a, 0x4a90ff, 0xff7ac8];

// ------------------------------------------------------------------ jeti
/** Dobroćudni jeti, visok oko 4 m, gleda prema +z. userData: ruke, noge, glava, suze. */
export function napraviJetija() {
  const root = new THREE.Group();
  root.name = 'jeti';
  const krzno = lam(0xf2f7fc);
  const sjenka = lam(0xd3e2f0);
  const koza = lam(0x86b4d8);
  const crno = lam(0x1c2430);
  const tijelo = giba(new THREE.Group());
  root.add(tijelo);
  dio(tijelo, new THREE.SphereGeometry(1.25, 18, 14), krzno, 0, 1.9, 0).scale.set(1, 1.12, 0.86);
  dio(tijelo, new THREE.SphereGeometry(0.85, 14, 10), sjenka, 0, 1.75, 0.45).scale.set(1, 1.05, 0.8);
  // čupavo krzno na ramenima i dolje
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dio(tijelo, new THREE.ConeGeometry(0.3, 0.75, 5), i % 2 ? krzno : sjenka, Math.sin(a) * 1.02, 0.95, Math.cos(a) * 0.85, [Math.PI + Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25], false);
  }
  const glava = giba(new THREE.Group());
  glava.position.set(0, 3.15, 0.15);
  tijelo.add(glava);
  dio(glava, new THREE.SphereGeometry(0.82, 16, 12), krzno, 0, 0.2, 0);
  dio(glava, new THREE.SphereGeometry(0.62, 14, 10), koza, 0, 0.12, 0.34).scale.set(1, 0.88, 0.72);
  for (const s of [-1, 1]) {
    dio(glava, new THREE.SphereGeometry(0.16, 10, 8), lam(0xffffff), s * 0.24, 0.3, 0.7, null, false);
    dio(glava, new THREE.SphereGeometry(0.085, 8, 6), crno, s * 0.23, 0.29, 0.84, null, false);
    dio(glava, new THREE.ConeGeometry(0.13, 0.5, 7), lam(0xe8dcc0), s * 0.5, 0.92, 0, [0, 0, -s * 0.45]);
    dio(glava, new THREE.BoxGeometry(0.34, 0.09, 0.1), sjenka, s * 0.25, 0.53, 0.76, [0, 0, -s * 0.28], false);
  }
  dio(glava, new THREE.SphereGeometry(0.12, 8, 6), crno, 0, 0.1, 0.86, null, false).scale.set(1.3, 0.8, 0.8);
  const usta = giba(dio(glava, new THREE.TorusGeometry(0.24, 0.045, 6, 14, Math.PI), crno, 0, -0.2, 0.76, [0, 0, 0], false));
  for (let i = 0; i < 5; i++) dio(glava, new THREE.ConeGeometry(0.17, 0.5, 5), krzno, (i - 2) * 0.2, 0.98, -0.05, [0, 0, -(i - 2) * 0.22], false);
  const udovi = (y, dx, duz, r, boja) => [-1, 1].map((s) => {
    const o = giba(new THREE.Group());
    o.position.set(s * dx, y, 0);
    dio(o, new THREE.CapsuleGeometry(r, duz, 5, 10), krzno, 0, -duz / 2, 0);
    dio(o, new THREE.SphereGeometry(r * 1.2, 10, 8), boja, 0, -duz - r * 0.5, 0.1).scale.set(1, 0.75, 1.3);
    tijelo.add(o);
    return o;
  });
  const ruke = udovi(2.75, 1.2, 1.15, 0.33, koza);
  const noge = udovi(0.95, 0.55, 0.35, 0.4, koza);
  ruke.forEach((r, i) => (r.rotation.z = (i ? 1 : -1) * 0.35));
  Object.assign(root.userData, { tijelo, glava, ruke, noge, usta });
  return root;
}

// ------------------------------------------------------------------ ovca, vatra, zvjezdica, stvari
let ovcaDijelovi = null;
export function napraviOvcu(i = 0) {
  ovcaDijelovi ??= {
    vuna: lam(0xf7f2e8), siva: lam(0xd8cfc0), crna: lam(0x3a322c), oko: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    kugla: new THREE.IcosahedronGeometry(1, 1), noga: new THREE.CylinderGeometry(0.055, 0.05, 0.42, 6),
  };
  const D = ovcaDijelovi;
  const g = new THREE.Group();
  g.name = 'ovca';
  const vuna = i % 5 === 3 ? D.siva : D.vuna;
  const k = (m, x, y, z, a, b, c) => dio(g, D.kugla, m, x, y, z).scale.set(a, b, c);
  k(vuna, 0, 0.66, 0, 0.4, 0.36, 0.52);
  k(vuna, 0, 0.8, 0.26, 0.3, 0.28, 0.3);
  k(vuna, 0, 0.8, -0.26, 0.3, 0.27, 0.3);
  k(vuna, 0, 1.06, 0.55, 0.17, 0.12, 0.17);
  k(D.crna, 0, 0.9, 0.66, 0.15, 0.17, 0.22);
  for (const s of [-1, 1]) {
    k(D.crna, s * 0.2, 0.97, 0.58, 0.12, 0.045, 0.07);
    k(D.oko, s * 0.085, 0.96, 0.82, 0.035, 0.035, 0.03);
    for (const z of [-0.27, 0.27]) dio(g, D.noga, D.crna, s * 0.2, 0.21, z);
  }
  return g;
}

export function napraviVatru(s = 1) {
  const g = new THREE.Group();
  g.name = 'vatra';
  for (let i = 0; i < 4; i++) dio(g, new THREE.CylinderGeometry(0.09, 0.11, 1.7 * s, 6), 0x4a2f1c, 0, 0.18, 0, [Math.PI / 2 - 0.12, (i * Math.PI) / 4, 0]);
  const plamen = [];
  for (const [x, z, r, h, b] of [[0, 0, 0.62, 2.1, 0xff7a1e], [0.3, 0.15, 0.4, 1.4, 0xffa53a], [-0.28, -0.1, 0.42, 1.5, 0xffa53a], [0, 0.05, 0.3, 1.1, 0xffe27a]]) {
    const p = dio(g, new THREE.ConeGeometry(r * s, h * s, 8).translate(0, (h * s) / 2, 0), sjajni(b, 0.85), x * s, 0.12, z * s, null, false);
    plamen.push(p);
  }
  const krug = dio(g, new THREE.RingGeometry(1.25 * s, 1.5 * s, 28), sjajni(0xff8a3a, 0.5), 0, 0.05, 0, [-Math.PI / 2, 0, 0], false);
  g.userData = { plamen, krug };
  g.traverse((o) => (o.userData.razmakIgnore = true));
  return g;
}

function zvijezdaGeo(r = 0.5, debljina = 0.18) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? r * 0.46 : r;
    if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    else s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: debljina, bevelEnabled: false }).translate(0, 0, -debljina / 2);
}
let zvG = null;
export function napraviZvjezdicu() {
  zvG ??= { geo: zvijezdaGeo(0.55), prsten: new THREE.RingGeometry(0.75, 0.95, 24), mat: new THREE.MeshLambertMaterial({ color: 0xffe27a, emissive: 0xc08a10 }), krug: sjajni(0x9fe3ff, 0.6), rep: sjajni(0xbfe9ff, 0.4), repG: new THREE.ConeGeometry(0.3, 5, 8).translate(0, 2.8, 0) };
  const g = new THREE.Group();
  const zv = dio(g, zvG.geo, zvG.mat);
  const rep = dio(g, zvG.repG, zvG.rep, 0, 0, 0, null, false);
  const krug = dio(g, zvG.prsten, zvG.krug, 0, 0.06, 0, [-Math.PI / 2, 0, 0], false);
  g.userData = { zv, rep, krug };
  return g;
}

export function napraviHrpu(i = 0) {
  const g = new THREE.Group();
  dio(g, new THREE.SphereGeometry(0.95, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe6c98a, 0, 0, 0).scale.y = 0.5;
  dio(g, new THREE.SphereGeometry(0.55, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9b872, 0.5, 0, 0.35).scale.y = 0.45;
  // vrh vaze ili stupa viri iz pijeska
  if (i % 3 === 0) dio(g, new THREE.CylinderGeometry(0.2, 0.28, 0.5, 9), 0xb5603c, -0.1, 0.55, 0, [0.3, 0, 0.35]);
  else if (i % 3 === 1) dio(g, new THREE.BoxGeometry(0.4, 0.5, 0.4), 0xcfae70, 0, 0.5, 0, [0.2, 0.5, 0.3]);
  else dio(g, new THREE.TorusGeometry(0.24, 0.07, 6, 14), 0xe8c25a, 0, 0.62, 0, [0.4, 0.3, 0]);
  const sjaj = dio(g, new THREE.RingGeometry(1.1, 1.3, 26), sjajni(0xffe27a, 0.6), 0, 0.06, 0, [-Math.PI / 2, 0, 0], false);
  g.userData = { sjaj };
  return g;
}

/** Plutajuće smeće: boca, čizma, vrećica, limenka. */
export function napraviSmece(i = 0) {
  const g = new THREE.Group();
  const v = i % 4;
  if (v === 0) {
    dio(g, new THREE.CylinderGeometry(0.22, 0.22, 0.75, 10), 0x4fb08a, 0, 0.12, 0, [0, 0, Math.PI / 2 - 0.25]);
    dio(g, new THREE.CylinderGeometry(0.08, 0.16, 0.3, 8), 0x3a8a6a, 0.48, 0.25, 0, [0, 0, -Math.PI / 2 - 0.25]);
  } else if (v === 1) {
    dio(g, new THREE.CylinderGeometry(0.2, 0.22, 0.7, 9), 0x6a4a34, 0, 0.35, 0, [0.2, 0, 0]);
    dio(g, new THREE.BoxGeometry(0.36, 0.24, 0.72), 0x5a3c28, 0, 0.02, 0.22);
  } else if (v === 2) dio(g, new THREE.IcosahedronGeometry(0.42, 1), 0xf4f6f8, 0, 0.15, 0).scale.set(1.1, 0.6, 0.9);
  else {
    dio(g, new THREE.CylinderGeometry(0.2, 0.2, 0.5, 12), 0xd0403a, 0, 0.12, 0, [Math.PI / 2, 0, 0.5]);
    dio(g, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 12), 0xd8dce0, 0, 0.12, 0.25, [Math.PI / 2, 0, 0.5]);
  }
  dio(g, new THREE.RingGeometry(0.85, 1.05, 24), sjajni(0xffe27a, 0.65), 0, 0.05, 0, [-Math.PI / 2, 0, 0], false);
  dio(g, new THREE.CylinderGeometry(0.1, 0.1, 5, 6, 1, true), sjajni(0xffe27a, 0.35), 0, 2.6, 0, null, false);
  return g;
}

/** Ono što pas nosi u zubima. */
export function napraviTeret(sto) {
  const g = new THREE.Group();
  if (sto === 'vjedro') {
    dio(g, new THREE.CylinderGeometry(0.2, 0.15, 0.3, 12, 1, true), lam(0xb8c0c8, { side: THREE.DoubleSide }), 0, -0.15, 0);
    dio(g, new THREE.CircleGeometry(0.18, 12), 0x4aa8e0, 0, -0.03, 0, [-Math.PI / 2, 0, 0], false);
    dio(g, new THREE.TorusGeometry(0.19, 0.018, 5, 14, Math.PI), 0x6a6a70, 0, 0, 0, null, false);
  } else if (sto === 'cjepanica') {
    dio(g, new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8), 0x7a5232, 0, 0, 0, [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) dio(g, new THREE.CircleGeometry(0.115, 10), 0xe0b980, s * 0.478, 0, 0, [0, (s * Math.PI) / 2, 0], false);
  } else dio(g, new THREE.IcosahedronGeometry(0.2, 1), 0x3a5a3a, 0, 0, 0);
  return g;
}

export function napraviVrata(broj, cilj = false) {
  const g = new THREE.Group();
  const b = cilj ? 0xffffff : VESELE[broj % VESELE.length];
  for (const s of [-1, 1]) dio(g, new THREE.CylinderGeometry(0.1, 0.12, 4.2, 8), b, s * 3.6, 2.1, 0);
  dio(g, new THREE.BoxGeometry(7.4, 0.5, 0.12), b, 0, 4.2, 0);
  const stup = dio(g, new THREE.CylinderGeometry(3.2, 3.2, 14, 20, 1, true), sjajni(0xffe27a, 0.16), 0, 7, 0, null, false);
  g.userData = { stup };
  return g;
}

// ------------------------------------------------------------------ stalna igrališta
function natpis(A, m, x, z, ry = 0) {
  for (const s of [-1, 1]) {
    const [sx, sz] = [x + Math.cos(ry) * s * 1.45, z - Math.sin(ry) * s * 1.45];
    A.valjak(0.09, 0.11, 2.6, DRVO, sx, 1.3, sz, 7);
    A.krug(sx, sz, 0.16, 2.6);
  }
  A.kutija(3.2, 1, 0.1, DRVO, x, 2, z, ry);
  A.ploca([`${m.icon} ${m.name.toUpperCase()}`, 'zajedničko događanje'], x + Math.sin(ry) * 0.07, 2, z + Math.cos(ry) * 0.07, ry, 3, 0.85, '#8a4a1a');
}
/** Šareni stupići sa zastavicama oko igrališta: izdaleka se vidi gdje je. */
function ograda(A, r, n = 10, preskoci = () => false) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    if (preskoci(x, z)) continue;
    A.valjak(0.06, 0.08, 2.4, 0xf2ede0, x, A.tlo(x, z) + 1.2, z, 6);
    A.krug(x, z, 0.12, 2.4);
    const f = A.mesh(new THREE.ConeGeometry(0.28, 0.75, 3), VESELE[i % VESELE.length], x + Math.cos(a) * 0.36, A.tlo(x, z) + 2.15, z - Math.sin(a) * 0.36, [0, a, -Math.PI / 2], false);
    f.scale.z = 0.12;
  }
}

const CRTAJ = {
  snijeg(A, R) {
    const j = napraviJetija();
    A.g.add(j);
    R.jeti = giba(j);
    A.krug(0, 0, 1.5, 4);
    // ledeni prijesto iza njega
    for (const [x, h] of [[-1.7, 2.6], [-0.9, 3.6], [0, 4.2], [0.9, 3.5], [1.7, 2.5]]) A.stozac(0.55, h, 0xa8dcf2, x, h / 2, -2.6, 5);
    A.zid(0, -2.6, 4.4, 1, 3.2);
    for (const [x, z, r] of [[-8, -9, 1.3], [9, -7, 1.1], [-12, 3, 0.9], [12, 5, 1]]) A.kugla(r, 0xf4faff, x, r * 0.45, z, [1.2, 0.7, 1.1]);
  },
  prasuma(A) {
    // kameno korito s vodom i pumpa
    A.valjak(2.1, 2.3, 0.75, 0x9a958c, 0, 0.37, 0, 18);
    A.valjak(1.8, 1.8, 0.05, 0x4aa8e0, 0, 0.76, 0, 18);
    A.valjak(0.14, 0.16, 1.7, 0xc8342a, 0, 1.5, 0, 9);
    A.kutija(0.14, 0.14, 1, 0xc8342a, 0, 2.2, 0.35);
    A.krug(0, 0, 2.2, 0.85);
    for (let i = 0; i < 3; i++) A.valjak(0.22, 0.17, 0.36, 0xb8c0c8, 2.9, 0.18, -0.6 + i * 0.6, 10);
  },
  kristal(A) {
    const M = [0xa88cf0, 0x7fd8ff, 0xf09ae0].map((b) => lam(b, { emissive: new THREE.Color(b).multiplyScalar(0.25) }));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.35;
      const r = 21.4;
      const h = 1.6 + (i % 3) * 0.7;
      A.mesh(new THREE.OctahedronGeometry(1, 0), M[i % 3], Math.sin(a) * r, h * 0.42, Math.cos(a) * r, [0.1, i, 0.12]).scale.set(0.5, h * 0.6, 0.5);
      A.krug(Math.sin(a) * r, Math.cos(a) * r, 0.42, h);
    }
    const s = A.sjaj(new THREE.RingGeometry(6.6, 7, 5), 0xffe27a, 0.4, 0, 0.06, 0);
    s.rotation.x = -Math.PI / 2;
  },
  kanjon(A) {
    const smjer = Math.atan2(STAZA[0].x - A.m.x, STAZA[0].z - A.m.z);
    const x = Math.sin(smjer) * 8;
    const z = Math.cos(smjer) * 8;
    for (const s of [-1, 1]) {
      const px = x + Math.cos(smjer) * s * 4;
      const pz = z - Math.sin(smjer) * s * 4;
      A.valjak(0.2, 0.24, 5, 0xd0342a, px, 2.5, pz, 9);
      A.krug(px, pz, 0.3, 5);
    }
    A.kutija(8.6, 1, 0.24, 0xffffff, x, 4.9, z, smjer);
    for (const s of [0, Math.PI]) A.ploca(['🏁 KANJONSKA UTRKA 🏁'], x - Math.sin(smjer + s) * 0.14, 4.9, z - Math.cos(smjer + s) * 0.14, smjer + s + Math.PI, 8, 0.8, '#1a1a1a');
    for (let i = 0; i < 14; i++) A.kutija(0.56, 0.03, 0.56, i % 2 ? 0xffffff : 0x1a1a1a, x - Math.cos(smjer) * (3.64 - (i % 7) * 1.2) + Math.sin(smjer) * (i > 6 ? 0.6 : 0), 0.03, z + Math.sin(smjer) * (3.64 - (i % 7) * 1.2) + Math.cos(smjer) * (i > 6 ? 0.6 : 0), smjer);
  },
  dine(A) {
    // ostaci stupova uz rub i pločnik u sredini
    A.mesh(new THREE.CircleGeometry(2.6, 8), lam(0xcfae70, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0.04, 0, [-Math.PI / 2, 0, 0], false);
    for (const [x, z, h] of [[-15, -13, 3.4], [-9.5, -17.5, 2.2], [10, -17.5, 3.9], [15.5, -12, 1.8], [20, 0, 2.8], [-20, 0, 2.4]]) {
      A.valjak(0.6, 0.72, h, 0xe6cf98, x, h / 2, z, 11);
      A.kutija(1.6, 0.35, 1.6, 0xd9bf86, x, h + 0.15, z, h);
      A.krug(x, z, 0.75, h + 0.3);
    }
  },
  jezero(A) {
    // četiri kante u bojama za razvrstavanje
    [[0x2f7ad0, 'papir'], [0xf2c12e, 'plastika'], [0x3a9a4a, 'staklo'], [0x8a5a34, 'ostalo']].forEach(([b, ime], i) => {
      const x = KANTE.x - 2.4 + i * 1.6;
      A.kutija(1.15, 1.25, 1, b, x, 0.63, KANTE.z);
      A.kutija(1.25, 0.16, 1.1, 0x2a2e34, x, 1.32, KANTE.z);
      for (const s of [0, Math.PI]) A.ploca([ime], x, 0.75, KANTE.z + (s ? -0.52 : 0.52), s, 0.95, 0.34, '#ffffff22');
    });
    A.zid(KANTE.x, KANTE.z, 6, 1.1, 1.4);
  },
  krijes(A, R) {
    // složena drva u sredini
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      A.valjak(0.13, 0.16, 3.6, i % 2 ? 0x7a5232 : 0x8f6440, Math.sin(a) * 0.95, 1.6, Math.cos(a) * 0.95, 6, [-Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]);
    }
    for (let i = 0; i < 14; i++) A.kugla(0.34, 0x8a857c, Math.sin(i * 0.449) * 2.3, 0.14, Math.cos(i * 0.449) * 2.3);
    A.krug(0, 0, 2.1, 3.2);
    // hrpe cjepanica na rubu
    for (const d of DRVA) {
      for (let k = 0; k < 6; k++) A.valjak(0.2, 0.2, 1.9, k % 2 ? 0x7a5232 : 0x9a6b42, d.x + [-0.42, 0, 0.42, -0.21, 0.21, 0][k], [0.2, 0.2, 0.2, 0.55, 0.55, 0.9][k], d.z, 8, [Math.PI / 2, 0, 0]);
      A.zid(d.x, d.z, 1.3, 1.9, 1);
    }
    R.plamen = giba(napraviVatru(1.9));
    R.plamen.position.y = 0.4;
    R.plamen.visible = false;
    A.g.add(R.plamen);
  },
  cvijet(A) {
    // tor s vratima prema sredini
    const x0 = TOR.x - TOR.w / 2;
    const x1 = TOR.x + TOR.w / 2;
    const z0 = TOR.z - TOR.d / 2;
    const z1 = TOR.z + TOR.d / 2;
    const plot = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az);
      const ry = Math.atan2(bx - ax, bz - az);
      const n = Math.max(1, Math.round(L / 1.8));
      for (let i = 0; i <= n; i++) A.valjak(0.08, 0.1, 1.25, DRVO, ax + ((bx - ax) * i) / n, 0.62, az + ((bz - az) * i) / n, 6);
      for (const y of [0.5, 0.95]) A.kutija(0.07, 0.14, L, DASKA, (ax + bx) / 2, y, (az + bz) / 2, ry);
      A.zid((ax + bx) / 2, (az + bz) / 2, 0.22, L, 1.25, ry);
    };
    plot(x0, z0, x1, z0);
    plot(x0, z0, x0, z1);
    plot(x1, z0, x1, z1);
    plot(x0, z1, TOR.x - TOR.vrata / 2, z1);
    plot(TOR.x + TOR.vrata / 2, z1, x1, z1);
    const kr = A.sjaj(new THREE.PlaneGeometry(TOR.vrata, 1.6), 0x7dff8a, 0.45, TOR.x, 0.05, z1 + 0.6);
    kr.rotation.x = -Math.PI / 2;
    A.ploca(['⬇ ULAZ U TOR ⬇'], TOR.x, 2.9, z1, 0, 4, 0.7, '#2f7a3a');
    for (const s of [-1, 1]) A.valjak(0.09, 0.11, 3.3, DRVO, TOR.x + s * (TOR.vrata / 2 + 0.05), 1.65, z1, 7);
    A.valjak(0.5, 0.5, 1.1, 0xe3c24a, x1 - 1.2, 0.5, z0 + 1.2, 12, [0, 0, Math.PI / 2]);
  },
  gljive(A, R) {
    const h = (PODIJ.n * PODIJ.polje) / 2;
    A.kutija(h * 2 + 0.7, 0.1, h * 2 + 0.7, 0x3a2f4a, 0, 0.03, 0);
    R.polja = [];
    const geo = new THREE.BoxGeometry(PODIJ.polje - 0.16, 0.08, PODIJ.polje - 0.16);
    for (let i = 0; i < PODIJ.n * PODIJ.n; i++) {
      const b = BOJE[(i + Math.floor(i / 4)) % 4].hex;
      const o = giba(dio(A.g, geo, new THREE.MeshLambertMaterial({ color: b, emissive: b, emissiveIntensity: 0.18 }), -h + PODIJ.polje * ((i % PODIJ.n) + 0.5), 0.08, -h + PODIJ.polje * (Math.floor(i / PODIJ.n) + 0.5), null, false));
      R.polja.push(o);
    }
    // četiri gljive-svjetiljke i gramofon
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      A.valjak(0.22, 0.3, 2.4, 0xfff0e0, x * 10.4, 1.2, z * 10.4, 9);
      A.mesh(new THREE.SphereGeometry(1.05, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xff5aa0, { emissive: 0x7a1a44 }), x * 10.4, 2.3, z * 10.4).scale.y = 0.75;
      A.krug(x * 10.4, z * 10.4, 0.35, 3);
    }
    A.kutija(1.2, 0.8, 1, 0x6a4226, 0, 0.4, -11.4);
    A.valjak(0.45, 0.45, 0.06, 0x1a1a20, 0, 0.84, -11.4, 18);
    A.mesh(new THREE.CylinderGeometry(0.75, 0.08, 1.2, 14, 1, true), lam(0xe8c25a, { side: THREE.DoubleSide }), 0.45, 1.7, -11.7, [0.7, 0, -0.5]);
    A.zid(0, -11.4, 1.3, 1.1, 1.4);
  },
};
// gdje stoji ploča s nazivom igrališta (lijevo od mjesta na koje pas stigne)
const NATPIS = { jezero: [-4.6, -4.4, Math.PI], kanjon: [-7.5, -7, 0.8], cvijet: [-6, 22.5, 0], gljive: [-5.5, 13.5, 0] };

// ------------------------------------------------------------------ štand
function stand(kraj, W) {
  const T = TRGOVCI[kraj];
  const s = standNa(kraj);
  const A = alat({ id: `stand_${kraj}`, x: s.x, z: s.z }, W);
  tezga(A.g, T);
  A.ploca([`${T.icon} ${T.name.toUpperCase()}`], 0, 2.98, 0.98, 0, 3.2, 0.62, '#4a2f1a');
  A.g.rotation.y = s.ry;
  return A;
}
function tezga(g, T) {
  const boja = lam(T.boja);
  const bijela = lam(0xf7f0e0);
  dio(g, new THREE.BoxGeometry(3.2, 0.12, 1.1), DASKA, 0, 0.98, 0);
  dio(g, new THREE.BoxGeometry(3.1, 0.92, 0.08), boja, 0, 0.5, 0.5);
  for (const x of [-1.5, 1.5]) for (const z of [-0.5, 0.5]) dio(g, new THREE.CylinderGeometry(0.06, 0.07, 2.7, 6), DRVO, x, 1.35, z);
  for (let i = 0; i < 8; i++) dio(g, new THREE.BoxGeometry(0.42, 0.07, 1.5), i % 2 ? bijela : boja, -1.47 + i * 0.42, 2.68, 0.3, [0.14, 0, 0]);
  // roba na tezgi
  const R = [0xe8c25a, 0xb03a5a, 0x6a9a4a, 0x7fd3ff];
  for (let i = 0; i < 4; i++) {
    dio(g, new THREE.BoxGeometry(0.62, 0.2, 0.7), DRVO, -1.12 + i * 0.75, 1.13, 0.05);
    for (let k = 0; k < 4; k++) dio(g, new THREE.IcosahedronGeometry(0.14, 1), i === 1 ? T.boja : R[i], -1.25 + i * 0.75 + (k % 2) * 0.26, 1.3, -0.1 + (k >> 1) * 0.28, null, false);
  }
}

/** Kola putujućeg trgovca: tezga na kotačima. Mjesto joj daje trgovci.js. */
function kola() {
  const g = new THREE.Group();
  g.name = 'putujuca_kola';
  tezga(g, TRGOVCI.putujuci);
  for (const x of [-1.25, 1.25]) for (const z of [-0.62, 0.62]) {
    dio(g, new THREE.TorusGeometry(0.42, 0.07, 6, 18), 0x5a3b1e, x, 0.42, z);
    for (let k = 0; k < 3; k++) dio(g, new THREE.BoxGeometry(0.78, 0.05, 0.05), 0x7a5636, x, 0.42, z, [0, 0, (k * Math.PI) / 3], false);
  }
  dio(g, new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), DRVO, 2.3, 0.55, 0, [0, 0, Math.PI / 2 - 0.25]);
  g.traverse((o) => (o.userData.razmakIgnore = true));
  return g;
}

// ------------------------------------------------------------------ sve u svijet
export function dodajDogadanja(W) {
  const out = {};
  const gibaju = [];
  const uzmi = (A) => {
    for (const [o, fn] of A.giba) gibaju.push([A.g, o, fn]);
    return A.g;
  };
  for (const m of IGRALISTA) {
    const R = (out[m.v] = { g: null });
    W.mjesto(m.x, m.z, () => {
      const A = alat(m, W);
      CRTAJ[m.v](A, R);
      const n = NATPIS[m.v] || [-6, m.r - 2.2, 0];
      natpis(A, m, ...n);
      if (m.v !== 'jezero' && m.v !== 'kanjon' && m.v !== 'kristal') ograda(A, m.r - 0.6, m.r > 18 ? 12 : 9, (x, z) => (m.v === 'cvijet' && z < -8 && Math.abs(x) < 9) || (z > 0 && Math.abs(x) < 3.5) || Math.hypot(x - n[0], z - n[1]) < 2.4 || DRVA.some((d) => m.v === 'krijes' && Math.hypot(x - d.x, z - d.z) < 1.8));
      R.g = A.g;
      return uzmi(A);
    }, { doseg: 320, r: m.r, spoji: true });
  }
  for (const kraj of STANDOVI) {
    const s = standNa(kraj);
    const y = W.gy(s.x, s.z);
    W.stalniSudar(Object.assign(boxCollider(s.x, s.z, 3.3, 1.2, s.ry, y + 1.15), { base: y - 1 }));
    W.mjesto(s.x, s.z, () => uzmi(stand(kraj, W)), { doseg: 200, r: 3, spoji: true });
  }
  // ploča događanja na Vatrištu
  {
    const p = VATRISTE_DOG.ploca;
    const y = W.gy(p.x, p.z);
    for (const s of [-1.35, 0, 1.35]) W.stalniSudar(Object.assign(circleCollider(p.x + s, p.z, 0.35, y + 2.6), { base: y - 1 }));
    W.mjesto(p.x, p.z, () => {
      const A = alat({ id: 'ploca_dogadanja', ...p }, W);
      for (const s of [-1, 1]) A.valjak(0.1, 0.13, 2.9, 0x6b4a2e, s * 1.45, 1.45, 0, 7);
      A.kutija(3.4, 1.8, 0.12, 0x6b4a2e, 0, 1.85, 0);
      A.ploca(['📯 ŠTO SE DOGAĐA?', '❄️ 🧯 🌠 🏁 🏺', '♻️ 🔥 🐑 💃'], 0, 1.85, 0.08, 0, 3.2, 1.6, '#1f5a6a');
      A.kutija(3.9, 0.12, 0.7, 0xd0402a, 0, 2.95, 0);
      return uzmi(A);
    }, { doseg: 160, r: 3, spoji: true });
  }
  out.kola = kola();
  out.kola.visible = false;
  W.root.add(out.kola);
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of gibaju) if (g.visible) fn(o, dt, t);
  });
  return out;
}
