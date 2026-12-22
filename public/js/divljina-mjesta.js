// Tabori i znamenitosti novih krajeva Divljine. Svako mjesto ima svoj crtač: gradi se tek kad mu se
// pas prvi put približi, u jednu grupu, a obični dijelovi se spoje u jednu ili dvije mreže.
// Koordinate u crtačima su lokalne: (0, 0, 0) je sredina mjesta na tlu.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { textBoard } from './papuk.js';
import { krosnjaGeo, lisnati } from './priroda.js';
import { TABORI, ZNAMENITOSTI, KRAJ, LEDENO, KIPOVI, SKRINJE } from './divljina-krajevi.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const DRVO = 0x7a5636;
const DASKA = 0xa9794a;
const KAMEN = 0x9a958c;

// ------------------------------------------------------------------ pomagala jednog mjesta
export function alat(m, W) {
  const y0 = W.gy(m.x, m.z);
  const g = new THREE.Group();
  g.name = `mjesto_${m.id}`;
  g.position.set(m.x, y0, m.z);
  const mat = (b) => (typeof b === 'number' ? lam(b) : b);
  const mesh = (geo, b, x, y, z, rot = null, sjena = true) => {
    const o = new THREE.Mesh(geo, mat(b));
    o.position.set(x, y, z);
    if (rot) o.rotation.set(...rot);
    o.castShadow = sjena;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };
  const A = {
    g, m, y0, mesh, giba: [],
    // visina tla u lokalnim koordinatama
    tlo: (x, z) => W.gy(m.x + x, m.z + z) - y0,
    kutija: (w, h, d, b, x, y, z, ry = 0) => mesh(new THREE.BoxGeometry(w, h, d), b, x, y, z, [0, ry, 0]),
    valjak: (a, c, h, b, x, y, z, n = 10, rot = null) => mesh(new THREE.CylinderGeometry(a, c, h, n), b, x, y, z, rot),
    stozac: (r, h, b, x, y, z, n = 8, ry = 0) => mesh(new THREE.ConeGeometry(r, h, n), b, x, y, z, [0, ry, 0]),
    kugla: (r, b, x, y, z, s = null) => {
      const o = mesh(new THREE.IcosahedronGeometry(r, 1), b, x, y, z);
      if (s) o.scale.set(...s);
      return o;
    },
    krug: (x, z, r, h, o = {}) => W.stalniSudar(Object.assign(circleCollider(m.x + x, m.z + z, r, y0 + h, o), { base: y0 - 1, ...(o.under != null ? { under: y0 + o.under } : {}) })),
    zid: (x, z, w, d, h, ry = 0, o = {}) => W.stalniSudar(Object.assign(boxCollider(m.x + x, m.z + z, w, d, ry, y0 + h, o), { base: y0 - 1, ...(o.under != null ? { under: y0 + o.under } : {}) })),
    ploca: (linije, x, y, z, ry = 0, w = 3, h = 0.8, bg = '#3a4a2a') => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), textBoard(linije, { w, h, bg }));
      o.position.set(x, y, z);
      o.rotation.y = ry;
      g.add(o);
      return o;
    },
    sjaj: (geo, boja, o, x, y, z) => {
      const s = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }));
      s.position.set(x, y, z);
      s.userData.razmakIgnore = true;
      g.add(s);
      return s;
    },
    // dio koji se miče: fn(objekt, dt, t) zove se samo dok se mjesto vidi
    mice: (o, fn) => {
      o.userData.giba = true;
      A.giba.push([o, fn]);
      return o;
    },
  };
  return A;
}

// ------------------------------------------------------------------ zajednički dijelovi tabora
function vatra(A, x, z) {
  for (let i = 0; i < 8; i++) A.kugla(0.26, 0x8a857c, x + Math.cos(i * 0.785) * 0.95, 0.12, z + Math.sin(i * 0.785) * 0.95);
  A.valjak(0.1, 0.1, 1.3, 0x5b3b22, x, 0.22, z, 6, [0, 0.4, 1.2]);
  A.valjak(0.1, 0.1, 1.3, 0x5b3b22, x, 0.22, z, 6, [0, 2.1, 1.2]);
  A.krug(x, z, 1.1, 0.45);
  const p = A.sjaj(new THREE.ConeGeometry(0.42, 1.05, 7), 0xffa53a, 0.88, x, 0.75, z);
  A.mice(p, (o, dt, t) => o.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13) * 0.14, 1));
}
function sator(A, x, z, boja, ry = 0, s = 1) {
  const o = A.mesh(new THREE.ConeGeometry(2.3 * s, 2.7 * s, 4), boja, x, 1.35 * s, z, [0, ry + Math.PI / 4, 0]);
  const c = Math.cos(ry);
  const n = Math.sin(ry);
  A.mesh(new THREE.ConeGeometry(0.75 * s, 1.5 * s, 3), 0x2a2420, x + n * 1.2 * s, 0.7 * s, z + c * 1.2 * s, [0, ry + Math.PI / 2, 0], false);
  A.krug(x, z, 1.7 * s, 2.4 * s);
  return o;
}
function sanduci(A, x, z) {
  A.kutija(0.9, 0.9, 0.9, DASKA, x, 0.45, z, 0.2);
  A.kutija(0.8, 0.8, 0.8, 0x8a6238, x + 1.05, 0.4, z + 0.15, -0.15);
  A.kutija(0.7, 0.7, 0.7, DASKA, x + 0.4, 1.2, z + 0.05, 0.5);
  A.zid(x + 0.5, z + 0.05, 2.1, 1.1, 1.0);
}
function koliba(A, x, z, w, d, h, boja, krov, ry = 0) {
  const c = Math.cos(ry);
  const n = Math.sin(ry);
  const L = (lx, lz) => [x + lx * c + lz * n, z - lx * n + lz * c];
  A.kutija(w, h, d, boja, x, h / 2, z, ry);
  A.kutija(w + 0.3, 0.35, d + 0.3, KAMEN, x, 0.17, z, ry);
  // krov na dvije vode
  const kosina = Math.hypot(d / 2 + 0.6, h * 0.55);
  const kut = Math.atan2(h * 0.55, d / 2 + 0.6);
  for (const s of [-1, 1]) {
    const [kx, kz] = L(0, (s * (d / 2 + 0.6)) / 2);
    const o = A.kutija(w + 0.9, 0.16, kosina, krov, kx, h + (h * 0.55) / 2 - 0.05, kz, ry);
    o.rotation.order = 'YXZ';
    o.rotation.x = s * kut;
  }
  for (const s of [-1, 1]) {
    const [kx, kz] = L(s * (w / 2 - 0.08), 0);
    const zab = new THREE.CylinderGeometry(0.01, d / 2, h * 0.53, 4, 1);
    const o = A.mesh(zab, boja, kx, h + h * 0.26, kz, [0, ry + Math.PI / 4, 0]);
    o.scale.set(0.2, 1, 1);
    o.rotation.y = ry;
    o.geometry.rotateY(Math.PI / 4);
  }
  const [vx, vz] = L(0, d / 2 + 0.03);
  A.kutija(1.1, 1.9, 0.12, 0x5a3b1e, vx, 0.95, vz, ry);
  for (const s of [-1, 1]) {
    const [px, pz] = L(s * w * 0.32, d / 2 + 0.03);
    A.kutija(0.8, 0.8, 0.1, 0xffe9a8, px, h * 0.58, pz, ry);
  }
  A.zid(x, z, w + 0.2, d + 0.2, h + 1.2, ry);
}
function bacva(A, x, z, b = 0x8a5a32) {
  A.valjak(0.42, 0.42, 1, b, x, 0.5, z, 10);
  A.krug(x, z, 0.45, 1);
}
function putokaz(A, x, z, naziv) {
  A.valjak(0.1, 0.12, 2.9, DRVO, x, 1.45, z, 7);
  A.krug(x, z, 0.2, 3);
  A.ploca([naziv, '⬅ Vatrište'], x, 2.4, z + 0.13, 0, 2.5, 0.85, '#5a3b1e');
  A.ploca([naziv, 'Vatrište ➡'], x, 2.4, z - 0.13, Math.PI, 2.5, 0.85, '#5a3b1e');
}
function zastava(A, x, z, boja) {
  A.valjak(0.07, 0.09, 6.4, 0xd9d4c8, x, 3.2, z, 7);
  A.krug(x, z, 0.18, 6);
  const f = A.mesh(new THREE.PlaneGeometry(1.8, 1.1, 6, 1).translate(0.9, 0, 0), lam(boja, { side: THREE.DoubleSide }), x + 0.06, 5.7, z);
  A.mice(f, (o, dt, t) => {
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 2.6 - t * 5) * 0.16 * p.getX(i));
    p.needsUpdate = true;
  });
}

// što je posebno u kojem taboru (vatra je u sredini, lik stoji na (3, 5), pas stiže na (0, 11))
const TABOR = {
  snijeg(A) {
    koliba(A, -8, -9, 8, 6, 3.4, 0x8a5f3a, 0xeaf2f8, 0.3);
    A.valjak(0.4, 0.4, 2, KAMEN, -10, 5.4, -9.5, 6);
    for (const i of [0, 1, 2]) A.valjak(0.05, 0.05, 2.2, [0xd0402a, 0x3a7ad0, 0xe8b83a][i], -2.4 + i * 0.35, 1.05, -7.4, 5, [0.18, 0, 0]);
    sator(A, 9, -6, 0xd0502f, -0.6);
  },
  prasuma(A) {
    // kućica na stablu
    A.valjak(1.0, 1.5, 9, 0x5a4430, -9, 4.5, -8, 10);
    A.krug(-9, -8, 1.4, 9);
    A.mesh(krosnjaGeo(1, 34).clone().scale(5, 3.6, 5), lisnati(0x2f6a34, true), -9, 10.4, -8);
    A.valjak(3, 3, 0.25, DASKA, -9, 4.6, -8, 8);
    A.kutija(2.4, 2, 2.4, 0x9a6b3f, -9, 5.8, -6.6);
    A.stozac(2.3, 1.4, 0x4f7a3a, -9, 7.5, -6.6, 4, Math.PI / 4);
    for (let i = 0; i < 9; i++) A.kutija(0.9, 0.08, 0.12, DASKA, -9, 0.4 + i * 0.5, -5.1);
    sator(A, 9, -6, 0x5a7a3a, -0.6);
    sator(A, 10, 3, 0x7a8a4a, -1.4, 0.9);
  },
  kristal(A) {
    // zvjezdarnica s kupolom i dalekozorom
    A.valjak(3.6, 3.8, 3.6, 0xd8d2e6, -8, 1.8, -8, 16);
    A.krug(-8, -8, 3.8, 6);
    A.mesh(new THREE.SphereGeometry(3.7, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), 0x6a5a9a, -8, 3.6, -8);
    const tel = new THREE.Group();
    tel.position.set(-8, 5.4, -8);
    const cijev = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 5, 12), lam(0xe8c25a));
    cijev.rotation.x = 0.9;
    cijev.position.set(0, 1.1, 1.8);
    cijev.castShadow = true;
    tel.add(cijev);
    A.g.add(tel);
    A.mice(tel, (o, dt, t) => (o.rotation.y = Math.sin(t * 0.12) * 1.2 + 0.6));
    A.kutija(1.1, 2, 0.2, 0x4a3a6a, -5.3, 1, -5.3, Math.PI / 4);
    sator(A, 9, -6, 0x6a5ac0, -0.6);
  },
  kanjon(A) {
    // rudarska dizalica i vagonet na tračnicama
    for (const [x, z] of [[-10, -10], [-6, -10], [-10, -6], [-6, -6]]) {
      A.valjak(0.16, 0.2, 5.4, DRVO, x, 2.7, z, 6);
      A.krug(x, z, 0.3, 5);
    }
    A.kutija(4.8, 0.3, 4.8, DASKA, -8, 5.4, -8);
    const kolo = A.mesh(new THREE.TorusGeometry(1.1, 0.14, 6, 18), 0x5a4a3a, -8, 6.8, -8);
    A.mice(kolo, (o, dt) => (o.rotation.z += dt * 0.8));
    for (const s of [-0.5, 0.5]) A.kutija(9, 0.1, 0.1, 0x6a6a70, 6, 0.1, -9 + s);
    for (let i = 0; i < 8; i++) A.kutija(0.25, 0.08, 1.6, DRVO, 2.2 + i * 1.1, 0.04, -9);
    A.kutija(1.8, 0.9, 1.2, 0x7a5a48, 6, 0.85, -9);
    A.kugla(0.5, 0xd9822b, 5.7, 1.35, -9);
    A.kugla(0.42, 0x7fd3ff, 6.4, 1.32, -9);
    A.zid(6, -9, 1.9, 1.4, 1.5);
    sator(A, 10, 2, 0xb0703a, -1.2);
  },
  dine(A) {
    // karavanski štandovi pod šarenim platnima
    [[-9, -7, 0xd0502f], [-2, -11, 0x3a8a9a], [8, -8, 0xe0a83a]].forEach(([x, z, b], i) => {
      for (const [a, c] of [[-1.7, -1.3], [1.7, -1.3], [-1.7, 1.3], [1.7, 1.3]]) A.valjak(0.07, 0.07, 2.6, DRVO, x + a, 1.3, z + c, 5);
      A.kutija(3.9, 0.1, 3.1, b, x, 2.7, z).rotation.x = 0.12;
      A.kutija(3, 0.9, 1, DASKA, x, 0.45, z);
      for (let k = 0; k < 4; k++) A.kugla(0.2, [0xe8c25a, 0xb03a5a, 0x6a9a4a, 0xe07a3a][(k + i) % 4], x - 1.1 + k * 0.7, 1.08, z);
      A.zid(x, z, 3.6, 2.8, 2.7);
    });
    A.mesh(new THREE.CircleGeometry(3.4, 18), lam(0xa8324a, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0.04, 0, [-Math.PI / 2, 0, 0], false);
  },
  more(A) {
    koliba(A, -9, -8, 5.5, 4.6, 2.8, 0x6a93a8, 0xb04a3a, 0.4);
    koliba(A, 9, -8, 5, 4.4, 2.6, 0xd9b27a, 0x5a7a8a, -0.4);
    // izvučena lađa i mreže
    const lada = A.mesh(new THREE.SphereGeometry(1.5, 14, 7, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam(0xc0502f, { side: THREE.DoubleSide }), 11, 0.95, 3, [0, 0.4, 0.12]);
    lada.scale.set(0.8, 0.62, 1.8);
    A.krug(11, 3, 1.9, 1.2);
    for (const x of [-12, -9.5, -7]) A.valjak(0.07, 0.08, 2.2, DRVO, x, 1.1, 4, 5);
    A.mesh(new THREE.PlaneGeometry(5, 1.4, 10, 3), lam(0xd9d4c0, { wireframe: true }), -9.5, 1.3, 4, null, false).name = 'mreza';
    A.zid(-9.5, 4, 5.2, 0.3, 2);
  },
  cvijet(A) {
    // košnice u bojama i pčelareva kućica
    koliba(A, -9, -8, 5, 4.4, 2.7, 0xf2dfa8, 0xc9693a, 0.4);
    for (let i = 0; i < 6; i++) {
      const x = 5 + (i % 3) * 2.4;
      const z = -10 + Math.floor(i / 3) * 3;
      A.kutija(1.1, 0.75, 1.0, [0xf2c94c, 0x7ab8e0, 0xef8a8a][i % 3], x, 0.75, z);
      A.kutija(1.1, 0.6, 1.0, [0xffffff, 0xf2c94c, 0x7ab8e0][i % 3], x, 1.42, z);
      A.kutija(1.3, 0.12, 1.2, 0x8a8a90, x, 1.78, z);
      A.kutija(1.2, 0.36, 1.1, DRVO, x, 0.18, z);
      A.zid(x, z, 1.3, 1.2, 1.8);
    }
  },
  gljive(A) {
    // kuća u golemom panju, krov je klobuk gljive
    A.valjak(3, 3.6, 4, 0x6a4c34, -8, 2, -8, 12);
    A.krug(-8, -8, 3.5, 6);
    A.mesh(new THREE.SphereGeometry(4.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8402f, -8, 3.8, -8).scale.y = 0.7;
    for (let i = 0; i < 7; i++) A.kugla(0.5, 0xfff6e0, -8 + Math.cos(i * 0.9) * 3.1, 6.1 - (i % 2) * 0.25, -8 + Math.sin(i * 0.9) * 3.1, [1, 0.45, 1]);
    A.kutija(1.3, 2.1, 0.3, 0x4a2f1a, -5.7, 1.05, -5.6, Math.PI / 4);
    A.kugla(0.45, 0xffe08a, -8.6, 2.6, -4.7, [1, 1, 0.3]);
    sator(A, 9, -6, 0x7a5a9a, -0.6);
  },
};

function tabor(m, W) {
  const A = alat(m, W);
  vatra(A, 0, 0);
  putokaz(A, -4, 9, m.name.toUpperCase());
  zastava(A, 6, 9, KRAJ[m.kraj].color);
  sanduci(A, -11.5, 1);
  bacva(A, 12, -2);
  for (const [x, z, r] of [[-3.2, 1.6, 0.5], [-1.4, -3.4, 1.2]]) {
    A.valjak(0.28, 0.28, 2, DRVO, x, 0.28, z, 7, [Math.PI / 2, 0, r]);
    A.krug(x, z, 0.7, 0.55, { top: true });
  }
  TABOR[m.kraj](A);
  return A;
}

// ------------------------------------------------------------------ znamenitosti
const ZNAMEN = {
  vrh(A) {
    // hrpa kamenja s križićem smjerova i zvonom
    for (let i = 0; i < 5; i++) A.valjak(1.9 - i * 0.34, 2.1 - i * 0.34, 0.5, i % 2 ? 0x8a8f98 : 0xa0a5ad, 0, 0.25 + i * 0.48, 0, 9);
    A.krug(0, 0, 2.0, 2.4);
    A.valjak(0.08, 0.08, 3.4, DRVO, 0, 4, 0, 6);
    A.kutija(2, 0.12, 0.12, DRVO, 0, 5, 0);
    const zv = A.mesh(new THREE.CylinderGeometry(0.16, 0.4, 0.6, 10), 0xe0b23a, 0.75, 4.6, 0);
    A.mice(zv, (o, dt, t) => (o.rotation.z = Math.sin(t * 1.7) * 0.25));
    A.ploca(['BIJELI VRH', '76 m'], 0, 1.35, 1.95, 0, 1.7, 0.6, '#2a4a6a');
  },
  led(A) {
    const L = A.mesh(new THREE.CircleGeometry(LEDENO.r, 40), new THREE.MeshLambertMaterial({ color: 0xbfe4f5, emissive: 0x16303c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0.04, 0, [-Math.PI / 2, 0, 0], false);
    L.name = 'led';
    for (let i = 0; i < 7; i++) A.kutija(3 + (i % 3) * 2, 0.02, 0.07, 0xf4fbff, Math.cos(i * 2.3) * 13, 0.07, Math.sin(i * 2.3) * 13, i * 1.1);
    // zaleđeni slap
    for (let i = 0; i < 6; i++) A.stozac(1.1 + (i % 2) * 0.5, 7 + (i % 3) * 2, new THREE.MeshLambertMaterial({ color: 0xa8dcf2, emissive: 0x123040 }), -5 + i * 2, 3.4, -LEDENO.r + 0.5 + (i % 2) * 0.6, 7);
    A.zid(0, -LEDENO.r + 0.7, 13, 2.4, 8);
  },
  divhrast(A) {
    A.valjak(3, 5.2, 16, 0x5f4830, 0, 8, 0, 14);
    A.krug(0, 0, 4.7, 24);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898;
      A.mesh(new THREE.CylinderGeometry(0.35, 1.1, 6, 7), 0x5f4830, Math.cos(a) * 5.4, 0.7, Math.sin(a) * 5.4, [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]);
    }
    for (const [x, y, z, r] of [[0, 23, 0, 10], [8, 18, 3, 6.5], [-7, 19, 5, 7], [-3, 18, -8, 7], [5, 20, -7, 6]]) A.mesh(krosnjaGeo(1 + (r | 0) % 3, 46).clone().scale(r, r * 0.72, r), lisnati(0x3a7434, true), x, y, z);
    // vrata u korijenju i svjetiljke
    A.kutija(1.5, 2.2, 0.5, 0x3a2414, 0, 1.1, 4.7);
    for (let i = 0; i < 8; i++) {
      const s = A.sjaj(new THREE.SphereGeometry(0.24, 8, 6), 0xffe08a, 0.95, Math.cos(i * 0.785) * 8.5, 7 + (i % 3), Math.sin(i * 0.785) * 8.5);
      A.mice(s, (o, dt, t) => (o.position.y = 7 + (i % 3) + Math.sin(t * 0.9 + i) * 0.35));
    }
  },
  krug(A) {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const h = 4 + ((i * 7) % 3) * 0.6;
      A.kutija(1.5, h, 0.9, i % 2 ? 0x8f9488 : 0x7f8578, Math.cos(a) * 9, h / 2, Math.sin(a) * 9, -a + Math.PI / 2);
      A.zid(Math.cos(a) * 9, Math.sin(a) * 9, 1.6, 1.0, h, -a + Math.PI / 2);
      if (i % 3 === 0) {
        const b = a + Math.PI / 9;
        A.kutija(6.6, 0.8, 1, 0x8f9488, Math.cos(b) * 8.5, 4.6, Math.sin(b) * 8.5, -b + Math.PI / 2);
      }
    }
    A.kutija(2.6, 0.8, 1.6, 0x8f9488, 0, 0.4, 0, 0.4);
    A.zid(0, 0, 2.6, 1.6, 0.8, 0.4, { top: true });
    const s = A.sjaj(new THREE.RingGeometry(5.6, 6, 40), 0x9dffb0, 0.4, 0, 0.08, 0);
    s.rotation.x = -Math.PI / 2;
    A.mice(s, (o, dt, t) => (o.material.opacity = 0.25 + Math.sin(t * 1.4) * 0.15));
  },
  siljci(A) {
    const M = [0xa88cf0, 0x7fd8ff, 0xf09ae0].map((b) => new THREE.MeshLambertMaterial({ color: b, emissive: new THREE.Color(b).multiplyScalar(0.25), transparent: true, opacity: 0.9 }));
    for (const [x, z, r, h, n] of [[0, 0, 2.6, 17, 0], [4.6, 1.6, 1.7, 10, 1], [-4, 2.8, 1.6, 11, 2], [-2.6, -4.4, 1.5, 8, 1], [3.4, -4.2, 1.8, 12, 2], [8, -2, 1, 6, 0], [-8, -1, 1.1, 6, 1]]) {
      const o = A.mesh(new THREE.OctahedronGeometry(1, 0), M[n], x, h * 0.42, z, [z * 0.03, x, -x * 0.03]);
      o.scale.set(r, h * 0.55, r);
      A.krug(x, z, r * 0.85, h);
    }
  },
  krater(A) {
    // pala zvijezda na dnu kratera
    A.kugla(1.9, 0x3a3444, 0, 0.9, 0, [1.1, 0.8, 1]);
    A.krug(0, 0, 1.9, 2.4);
    for (let i = 0; i < 6; i++) A.mesh(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ color: 0xfff08a, emissive: 0x8a6a10 }), Math.cos(i * 1.05) * 1.6, 1.1 + (i % 2) * 0.6, Math.sin(i * 1.05) * 1.6, [i, i * 2, 0]);
    const s = A.sjaj(new THREE.CylinderGeometry(0.7, 2.2, 26, 16, 1, true), 0xfff2a8, 0.2, 0, 13, 0);
    A.mice(s, (o, dt, t) => (o.material.opacity = 0.15 + Math.sin(t * 1.2) * 0.06));
  },
  luk(A) {
    // kameni luk: dva stupa i most od slojeva pijeska
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) A.valjak(2.9 - i * 0.25, 3.2 - i * 0.22, 2.4, i % 2 ? 0xd9935c : 0xb5603c, s * (9 - i * 0.55), 1.2 + i * 2.35, 0, 9);
      A.krug(s * 8.5, 0, 3.1, 12);
    }
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * (i / 8);
      A.mesh(new THREE.DodecahedronGeometry(2.3, 0), i % 2 ? 0xd9935c : 0xb5603c, Math.cos(a) * 6.4, 11.4 + Math.sin(a) * 3.4, 0, [i, i, 0]);
    }
  },
  gnijezdo(A) {
    for (let i = 0; i < 22; i++) A.mesh(new THREE.CylinderGeometry(0.1, 0.14, 4.4, 5), i % 2 ? 0x7a5a38 : 0x9a7a4c, Math.cos(i * 0.571) * 3, 0.5 + (i % 3) * 0.28, Math.sin(i * 0.571) * 3, [Math.PI / 2, 0, -i * 0.571 + (i % 2 ? 0.25 : -0.2)]);
    A.mesh(new THREE.CircleGeometry(2.8, 14), 0xb09a6a, 0, 0.12, 0, [-Math.PI / 2, 0, 0], false);
    for (const [x, z] of [[0.7, 0.4], [-0.8, 0.2], [0, -0.9]]) A.kugla(0.5, 0xf2ead8, x, 0.6, z, [0.85, 1.15, 0.85]);
    const orao = new THREE.Group();
    const smedja = lam(0x5a3d24, { side: THREE.DoubleSide });
    const tijelo = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), smedja);
    tijelo.scale.set(0.8, 0.7, 2);
    const glava = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), lam(0xf4f0e6));
    glava.position.set(0, 0.12, 0.9);
    const krila = [-1, 1].map((s) => {
      const k = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9).rotateX(-Math.PI / 2).translate(s * 1.4, 0, 0), smedja);
      return k;
    });
    orao.add(tijelo, glava, ...krila);
    A.g.add(orao);
    A.mice(orao, (o, dt, t) => {
      const a = t * 0.35;
      o.position.set(Math.cos(a) * 15, 13 + Math.sin(t * 0.5) * 1.5, Math.sin(a) * 15);
      o.rotation.set(0, -a, 0.25);
      krila.forEach((k, i) => (k.rotation.z = (i ? 1 : -1) * (0.12 + Math.sin(t * 2.4) * 0.22)));
    });
  },
  oaza(A) {
    // palme oko vode
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.3;
      const x = Math.cos(a) * 23;
      const z = Math.sin(a) * 18;
      const y = A.tlo(x, z);
      const h = 6 + (i % 3);
      const nag = 0.12 + (i % 4) * 0.05;
      A.valjak(0.2, 0.34, h, 0x9a7448, x, y + h / 2, z, 7, [0, 0, nag]);
      const vx = x - Math.sin(nag) * h * 0.5;
      for (let k = 0; k < 7; k++) {
        const b = k * 0.898 + i;
        const list = A.mesh(new THREE.ConeGeometry(0.5, 3.4, 4).scale(1, 1, 0.18), 0x4f9a3f, vx + Math.cos(b) * 1.45, y + h - 0.35, z + Math.sin(b) * 1.45);
        list.rotation.order = 'YXZ';
        list.rotation.set(Math.PI / 2 + 0.35, Math.PI / 2 - b, 0);
      }
      A.kugla(0.2, 0x6a4524, vx + 0.3, y + h - 0.5, z);
      A.kugla(0.2, 0x6a4524, vx - 0.2, y + h - 0.55, z + 0.25);
      A.krug(x, z, 0.4, y + h);
    }
  },
  hram(A) {
    // stupovi napola u pijesku i kameni psi čuvari
    A.kutija(20, 1, 14, 0xd9bf86, 0, -0.2, -2);
    A.zid(0, -2, 20, 14, 0.3, 0, { top: true });
    for (const x of [-8, -4, 4, 8]) for (const z of [-7, 3]) {
      const h = 3 + ((x * 3 + z * 5 + 60) % 5);
      A.valjak(0.8, 0.95, h, 0xe6cf98, x, 0.3 + h / 2, z, 12);
      A.kutija(2.1, 0.5, 2.1, 0xd9bf86, x, 0.5 + h, z);
      A.krug(x, z, 0.95, h + 0.8);
    }
    A.kutija(19, 1.1, 2, 0xe6cf98, 0, 7.6, -7).rotation.z = 0.05;
    for (const s of [-1, 1]) {
      A.kutija(1.4, 1, 3, 0xcfae70, s * 2.6, 0.8, 5.6);
      A.kutija(1.1, 1.4, 1.1, 0xe0c488, s * 2.6, 2, 6.4);
      for (const u of [-0.35, 0.35]) A.stozac(0.22, 0.6, 0xe0c488, s * 2.6 + u, 2.95, 6.3, 4);
      A.kutija(0.6, 0.5, 0.7, 0xe0c488, s * 2.6, 1.8, 7.2);
      A.zid(s * 2.6, 6, 1.5, 3.2, 2.7);
    }
  },
  svjetionik(A) {
    for (let i = 0; i < 6; i++) A.valjak(2.5 - i * 0.22, 2.7 - i * 0.22, 2.6, i % 2 ? 0xd0402f : 0xf6f2ea, 0, 1.3 + i * 2.6, 0, 16);
    A.krug(0, 0, 2.8, 20);
    A.valjak(2.2, 2.2, 0.3, 0x3a4048, 0, 15.8, 0, 16);
    A.valjak(1.1, 1.1, 1.8, new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), 0, 16.8, 0, 12).name = 'svjetiljka';
    A.stozac(1.7, 1.5, 0xd0402f, 0, 18.4, 0, 16);
    A.kutija(1.2, 2.1, 0.4, 0x5a3b1e, 0, 1.05, 2.6);
    const zraka = new THREE.Group();
    zraka.position.y = 16.8;
    for (const s of [0, Math.PI]) {
      const k = new THREE.Mesh(new THREE.ConeGeometry(3.4, 34, 14, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 17), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
      k.rotation.y = s;
      zraka.add(k);
    }
    zraka.traverse((o) => (o.userData.razmakIgnore = true));
    A.g.add(zraka);
    A.mice(zraka, (o, dt) => (o.rotation.y += dt * 0.6));
  },
  lada(A) {
    // stari jedrenjak nasukan na sprud
    const trup = A.mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam(0x7a5030, { side: THREE.DoubleSide }), 0, 2.4, 0, [0, 0.5, 0.2]);
    trup.scale.set(2.6, 3, 7);
    A.kutija(4.4, 0.2, 10, DASKA, 0, 2.2, 0, 0.5).rotation.z = 0.2;
    A.valjak(0.2, 0.28, 11, DRVO, -0.9, 6.6, 0, 8, [0, 0, 0.2]);
    const jed = A.mesh(new THREE.PlaneGeometry(5.4, 5, 6, 5), lam(0xf0e8d4, { side: THREE.DoubleSide }), -1.2, 7.6, 0.4, [0, 0.5, 0.2]);
    const p = jed.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.9 * (1 - (p.getX(i) / 2.7) ** 2));
    jed.geometry.computeVertexNormals();
    A.zid(0, 0, 4.6, 12.4, 4.4, 0.5);
    bacva(A, 5, 3);
    sanduci(A, 4.5, -3);
  },
  vjetrenjaca(A) {
    A.valjak(2.3, 3.6, 9, 0xf2ead8, 0, 4.5, 0, 12);
    A.krug(0, 0, 3.6, 11);
    A.stozac(3, 2.8, 0x8a4a32, 0, 10.3, 0, 12);
    A.kutija(1.5, 2.3, 0.4, 0x5a3b1e, 0, 1.15, 3.45);
    A.kutija(0.9, 0.9, 0.3, 0xffe9a8, 0, 5.6, 2.85);
    const v = new THREE.Group();
    v.position.set(0, 8.6, 3.1);
    for (let i = 0; i < 4; i++) {
      const k = new THREE.Group();
      k.rotation.z = (i * Math.PI) / 2;
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6.6, 0.16), lam(DRVO));
      gr.position.y = 3.3;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5), lam(0xf6f0e0, { side: THREE.DoubleSide }));
      pl.position.set(0.75, 3.9, 0.03);
      gr.castShadow = pl.castShadow = true;
      k.add(gr, pl);
      v.add(k);
    }
    A.g.add(v);
    A.mice(v, (o, dt) => (o.rotation.z += dt * 0.55));
  },
  kosnica(A) {
    // div-košnica od prstenova, med curi niz nju
    const R = [3.4, 4.2, 4.5, 4.1, 3.3, 2.1];
    R.forEach((r, i) => A.mesh(new THREE.TorusGeometry(r * 0.62, r * 0.4, 8, 20), i % 2 ? 0xe0a03a : 0xf0bc52, 0, 1 + i * 1.5, 0, [Math.PI / 2, 0, 0]));
    A.valjak(2.4, 3, 8, 0xd8942e, 0, 4, 0, 12);
    A.krug(0, 0, 4.5, 10);
    A.kugla(1.1, 0x4a2c10, 0, 2.6, 4.0, [1, 1, 0.4]);
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Group();
      const t0 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), lam(0xf2c22e));
      t0.scale.z = 1.5;
      const kr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
      kr.position.y = 0.17;
      p.add(t0, kr);
      A.g.add(p);
      A.mice(p, (o, dt, t) => {
        const a = t * (0.6 + i * 0.07) + i * 2.1;
        o.position.set(Math.cos(a) * (6 + (i % 3)), 3 + Math.sin(t * 1.3 + i) * 1.4 + (i % 4), Math.sin(a) * (6 + (i % 3)));
        o.rotation.y = -a;
      });
    }
  },
  kralj(A) {
    A.valjak(2.1, 3.1, 11, 0xf0e4cc, 0, 5.5, 0, 14);
    A.krug(0, 0, 3, 18);
    A.mesh(new THREE.SphereGeometry(10, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xc0352a, 0, 10.4, 0).scale.y = 0.62;
    A.valjak(9.8, 2.4, 1.3, 0xf2e2c8, 0, 10, 0, 26);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const r = 2.5 + (i % 4) * 1.8;
      A.kugla(0.85 + (i % 3) * 0.2, 0xfff6e0, Math.cos(a) * r, 10.4 + 6.2 * Math.sqrt(Math.max(0, 1 - (r / 10) ** 2)), Math.sin(a) * r, [1, 0.4, 1]);
    }
    for (let i = 0; i < 7; i++) {
      const s = A.sjaj(new THREE.SphereGeometry(0.16, 6, 5), 0xb8ffe0, 0.9, 0, 0, 0);
      A.mice(s, (o, dt, t) => o.position.set(Math.cos(i * 0.9 + t * 0.1) * 7, ((t * 0.7 + i * 1.4) % 9) + 0.5, Math.sin(i * 0.9 + t * 0.1) * 7));
    }
  },
  bara(A) {
    // mostić od dasaka preko crne vode, lopoči i svjetlucavi mjehuri
    for (let i = 0; i < 24; i++) A.kutija(2.2, 0.14, 1.1, i % 2 ? 0x6a5238 : 0x5a4530, 0, 1.75 + Math.sin(i * 1.3) * 0.02, -29 + i * 2.5);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) A.valjak(0.12, 0.15, 3.4, 0x4a3826, s * 1.1, 1, -27 + i * 9, 6);
    A.zid(0, -0.2, 2.2, 60, 1.82, 0, { top: true, under: 0.9 });
    for (let i = 0; i < 12; i++) {
      const a = i * 1.7;
      const r = 6 + (i % 5) * 4;
      A.valjak(1 + (i % 3) * 0.3, 1 + (i % 3) * 0.3, 0.06, 0x4f7a3a, Math.cos(a) * r + (Math.cos(a) > 0 ? 3 : -3), 1.13, Math.sin(a) * r, 9);
    }
    for (let i = 0; i < 6; i++) {
      const s = A.sjaj(new THREE.SphereGeometry(0.3, 8, 6), 0x9aff9a, 0.45, 0, 0, 0);
      A.mice(s, (o, dt, t) => {
        const f = (t * 0.25 + i * 0.17) % 1;
        o.position.set(Math.cos(i * 2.2) * 13, 1.1 + f * 3, Math.sin(i * 2.2) * 13);
        o.material.opacity = 0.5 * (1 - f);
      });
    }
  },
};

// ------------------------------------------------------------------ kameni psi i tragačke škrinje
const kamenKipa = () => lam(0xa3a59c);
function kip(m, W) {
  const A = alat(m, W);
  const K = kamenKipa();
  A.kutija(1.5, 0.5, 1.5, 0x7d7f77, 0, 0.2, 0);
  A.kutija(0.75, 0.9, 0.7, K, 0, 0.95, -0.18).rotation.x = -0.35;
  A.kutija(0.6, 0.9, 0.42, K, 0, 1.15, 0.12);
  for (const s of [-1, 1]) {
    A.kutija(0.2, 0.85, 0.22, K, s * 0.2, 0.86, 0.34);
    A.kutija(0.24, 0.24, 0.5, K, s * 0.32, 0.56, 0.1);
    A.stozac(0.15, 0.36, K, s * 0.2, 2.12, 0.14, 4);
  }
  A.kutija(0.6, 0.55, 0.55, K, 0, 1.75, 0.2);
  A.kutija(0.32, 0.26, 0.36, K, 0, 1.64, 0.56);
  A.kutija(0.14, 0.1, 0.08, 0x55574f, 0, 1.72, 0.76);
  const oci = new THREE.MeshBasicMaterial({ color: 0x6d7068 });
  for (const s of [-1, 1]) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), oci);
    o.position.set(s * 0.15, 1.85, 0.48);
    o.name = 'oko';
    A.g.add(o);
  }
  A.g.rotation.y = (m.x * 7 + m.z * 3) % 6;
  A.stanje = (on) => oci.color.setHex(on ? 0x8affd0 : 0x6d7068);
  return A;
}
function skrinja(m, W) {
  const A = alat(m, W);
  A.kutija(1.2, 0.55, 0.8, 0x8a5a32, 0, 0.3, 0);
  for (const x of [-0.45, 0.45]) A.kutija(0.12, 0.58, 0.84, 0xd9a93a, x, 0.3, 0);
  const pok = new THREE.Group();
  pok.position.set(0, 0.58, -0.4);
  const v = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.2, 12, 1, false, 0, Math.PI), lam(0x9a673a));
  v.rotation.z = Math.PI / 2;
  v.position.z = 0.4;
  v.scale.x = 0.6;
  v.castShadow = true;
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.08), lam(0xf2cf5a));
  br.position.set(0, -0.02, 0.82);
  pok.add(v, br);
  pok.userData.giba = true;
  A.g.add(pok);
  A.g.rotation.y = (m.x * 5 + m.z) % 6;
  A.stanje = (on) => (pok.rotation.x = on ? -1.2 : 0);
  return A;
}

/** Prijavi sva mjesta svijetu: grade se tek kad ih netko prvi put približi. */
export function dodajMjesta(W) {
  const giba = [];
  const sve = [
    ...TABORI.map((m) => [m, () => tabor(m, W), 24]),
    ...ZNAMENITOSTI.map((m) => [m, () => {
      const A = alat(m, W);
      ZNAMEN[m.id](A);
      return A;
    }, Math.max(m.r, m.id === 'bara' || m.id === 'oaza' ? 34 : 10)]),
  ];
  for (const [m, crtaj, r] of sve) {
    W.mjesto(m.x, m.z, () => {
      const A = crtaj();
      for (const [o, fn] of A.giba) giba.push([A.g, o, fn]);
      return A.g;
    }, { doseg: 420, r, spoji: true });
  }
  // što je pas već našao: divljina-istrazivanje.js puni skup i zove osvjezi()
  const nalazi = { nadjeno: new Set(), stanja: new Map(), osvjezi() { for (const [id, fn] of nalazi.stanja) fn(nalazi.nadjeno.has(id)); } };
  for (const [popis, crtaj, r, h] of [[KIPOVI, kip, 0.95, 2.2], [SKRINJE, skrinja, 0.7, 0.9]]) {
    for (const m of popis) {
      const y = W.gy(m.x, m.z);
      W.stalniSudar(Object.assign(circleCollider(m.x, m.z, r, y + h, { kind: 'nalaz' }), { base: y - 1 }));
      W.mjesto(m.x, m.z, () => {
        const A = crtaj(m, W);
        nalazi.stanja.set(m.id, A.stanje);
        A.stanje(nalazi.nadjeno.has(m.id));
        return A.g;
      }, { doseg: 130, r: 2, spoji: true });
    }
  }
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of giba) if (g.visible) fn(o, dt, t);
  });
  return nalazi;
}
