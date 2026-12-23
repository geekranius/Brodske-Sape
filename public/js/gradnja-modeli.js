// Divljina: 3D modeli dijelova za gradnju i njihovi sudari.
// Polje je 2 × 2 m, kat 2 m. Dio je okrenut prema smjeru r (0 sjever, 1 istok, 2 jug, 3 zapad):
// model se gradi okrenut prema sjeveru (-z) pa se zakrene za -r · 90°.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { MATERIJALI, KAT } from './gradnja-podaci.js';
import { SMJER } from './gradnja-logika.js';
import { ukrasDoma, ZID_MOJ, ZID_SUSJED } from './ukrasi-dom.js';

const geoCache = new Map();
function geo(key, make) {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}
const matCache = new Map();
export function mat(color, extra = null) {
  const key = `${color}|${extra ? JSON.stringify(extra) : ''}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, ...(extra || {}) });
    matCache.set(key, m);
  }
  return m;
}
const boxG = (w, h, d) => geo(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylG = (rt, rb, h, s = 8) => geo(`c${rt}|${rb}|${h}|${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const sphG = (r, ws = 10, hs = 8) => geo(`s${r}|${ws}|${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const coneG = (r, h, s = 8) => geo(`k${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s));

function add(g, geometry, material, x, y, z, ry = 0, shadow = true) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = shadow;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// kosi krov: nizak na sjevernom rubu, visok na južnom (dva krova leđima jedan drugom = dvostrešni krov)
const krovG = () => geo('krov', () => {
  const o = 1.08;
  const v = [
    -o, 0, -o, o, 0, -o, o, 1.2, o, -o, 0, -o, o, 1.2, o, -o, 1.2, o, // kosina
    -o, 0, -o, -o, 1.2, o, -o, 0, o, // zapadni zabat
    o, 0, -o, o, 0, o, o, 1.2, o, // istočni zabat
    -o, 0, o, -o, 1.2, o, o, 1.2, o, -o, 0, o, o, 1.2, o, o, 0, o, // stražnji zid
    -o, 0, -o, -o, 0, o, o, 0, o, -o, 0, -o, o, 0, o, o, 0, -o, // dno
  ];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
});

// oblik krova iz trokuta gornje plohe (x, z u -1..1, y je visina): bočne stranice i dno se dodaju same
function oblikKrova(key, tris) {
  return geo(key, () => {
    const o = 1.08;
    const v = [];
    const rubovi = new Map();
    const k = (a) => `${a[0]},${a[1]},${a[2]}`;
    for (const t of tris) {
      for (const a of t) v.push(a[0] * o, a[1], a[2] * o);
      for (let i = 0; i < 3; i++) {
        const a = t[i];
        const b = t[(i + 1) % 3];
        const kk = [k(a), k(b)].sort().join('|');
        rubovi.set(kk, rubovi.has(kk) ? null : [a, b]);
      }
    }
    for (const e of rubovi.values()) {
      if (!e) continue;
      const [a, b] = e;
      if (a[1] < 0.001 && b[1] < 0.001) continue;
      v.push(a[0] * o, 0, a[2] * o, b[0] * o, 0, b[2] * o, b[0] * o, b[1], b[2] * o);
      v.push(a[0] * o, 0, a[2] * o, b[0] * o, b[1], b[2] * o, a[0] * o, a[1], a[2] * o);
    }
    v.push(-o, 0, -o, o, 0, -o, o, 0, o, -o, 0, -o, o, 0, o, -o, 0, o);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    return g;
  });
}
const NW = (h) => [-1, h, -1];
const NE = (h) => [1, h, -1];
const SW = (h) => [-1, h, 1];
const SE = (h) => [1, h, 1];
// svi krovovi: sjeverni (-z) rub je nizak, osim gdje piše drukčije
const KROVOVI = {
  krov_strmi: { h: 2, tris: [[NW(0), NE(0), SE(2)], [NW(0), SE(2), SW(2)]] },
  krov_vanjski: { h: 1.2, tris: [[NW(0), NE(0), SE(1.2)], [NW(0), SE(1.2), SW(0)]] }, // spušta se na sjever i zapad
  krov_unutarnji: { h: 1.2, tris: [[NW(1.2), NE(0), SW(0)], [NE(0), SE(1.2), SW(0)]] }, // žlijeb po dijagonali
  krov_sljeme: { h: 1.2, tris: [[NW(0), NE(0), [1, 1.2, 0]], [NW(0), [1, 1.2, 0], [-1, 1.2, 0]], [[-1, 1.2, 0], [1, 1.2, 0], SE(0)], [[-1, 1.2, 0], SE(0), SW(0)]] },
  krov_piramida: { h: 1.8, tris: [[NW(0), NE(0), [0, 1.8, 0]], [NE(0), SE(0), [0, 1.8, 0]], [SE(0), SW(0), [0, 1.8, 0]], [SW(0), NW(0), [0, 1.8, 0]]] },
};
const bojaKrova = (M) => (M === MATERIJALI.slama ? 0xd9b45a : M === MATERIJALI.drvo ? 0x9c5340 : M === MATERIJALI.kamen ? 0x6f6b64 : M === MATERIJALI.cigla ? 0xb5553b : 0x4a5560);
// zabat: trokut koji se diže od lijevog do desnog kraja ruba (pod kosim krovom koji gleda u smjeru zida)
const zabatG = () => geo('zabat', () => {
  const sh = new THREE.Shape();
  sh.moveTo(-1, 0);
  sh.lineTo(1, 0);
  sh.lineTo(0, 1.2);
  sh.lineTo(-1, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false });
  g.translate(0, 0, -0.125);
  return g;
});
const lukG = () => geo('luk', () => {
  const sh = new THREE.Shape();
  sh.moveTo(-1, 0);
  sh.lineTo(-0.62, 0);
  sh.lineTo(-0.62, 1.05);
  sh.absarc(0, 1.05, 0.62, Math.PI, 0, true);
  sh.lineTo(0.62, 0);
  sh.lineTo(1, 0);
  sh.lineTo(1, 2);
  sh.lineTo(-1, 2);
  sh.lineTo(-1, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -0.125);
  return g;
});

/**
 * Model i sudari jednog dijela.
 * @param d    { id, r, m } dio
 * @param p    { x, z, y } središte polja i visina dna kata
 * @param opt  { faza, prizemlje, naPodu, duh }
 * @returns { group, cols, svjetlo?, zvono?, plamen? }
 */
export function dioModel(d, p, opt = {}) {
  const g = new THREE.Group();
  const rotY = (-d.r * Math.PI) / 2;
  const [dx, dz] = SMJER[d.r];
  g.position.set(p.x, p.y, p.z);
  g.rotation.y = rotY;
  const M = MATERIJALI[d.m] || MATERIJALI.drvo;
  const m1 = mat(M.boja);
  const m2 = mat(M.boja2);
  const cols = [];
  const y0 = p.y + (opt.naPodu ? 0.2 : 0);
  const out = { group: g, cols };
  const col = (c) => {
    c.base = p.y;
    c.under = p.y;
    cols.push(c);
    return c;
  };
  const rub = (w, d2, h, opts = {}) => col(boxCollider(p.x + dx * 0.875, p.z + dz * 0.875, w, d2, rotY, p.y + h, opts));
  const sredina = (w, d2, h, opts = {}) => col(boxCollider(p.x, p.z, w, d2, rotY, y0 + h, opts));
  const krug = (r, h, opts = {}) => col(circleCollider(p.x, p.z, r, y0 + h, opts));
  const oy = y0 - p.y; // dio stoji na podu istog kata

  switch (d.id) {
    case 'pod': {
      add(g, boxG(2, 0.2, 2), m1, 0, 0.1, 0);
      add(g, boxG(1.9, 0.02, 0.06), m2, 0, 0.205, 0.5, 0, false);
      add(g, boxG(1.9, 0.02, 0.06), m2, 0, 0.205, -0.5, 0, false);
      if (opt.prizemlje) add(g, boxG(2, 1, 2), m2, 0, -0.5, 0, 0, false);
      sredina(2, 2, 0.2, { top: true, kind: 'pod' }).under = p.y - 0.05;
      break;
    }
    case 'kocka':
    case 'ploca': {
      // četvrtina polja: q = s & 3 (0 SZ, 1 SI, 2 JZ, 3 JI), visina po pola metra v = s >> 2
      const q = (d.s || 0) & 3;
      const v = (d.s || 0) >> 2;
      const n = d.id === 'kocka' ? 2 : 1;
      const lx = q & 1 ? 0.5 : -0.5;
      const lz = q & 2 ? 0.5 : -0.5;
      const vis = n * 0.5;
      const dno = v * 0.5;
      add(g, boxG(1, vis, 1), m1, lx, dno + vis / 2, lz);
      add(g, boxG(1.02, 0.06, 1.02), m2, lx, dno + vis - 0.03, lz, 0, false);
      if (opt.prizemlje && v === 0) add(g, boxG(1, 1, 1), m2, lx, -0.5, lz, 0, false);
      const c = col(boxCollider(p.x + lx, p.z + lz, 1, 1, 0, p.y + dno + vis, { top: true, kind: 'kocka' }));
      c.base = p.y + dno;
      c.under = p.y + dno;
      break;
    }
    case 'blok': {
      add(g, boxG(2, 2, 2), m1, 0, 1, 0);
      add(g, boxG(2.02, 0.12, 2.02), m2, 0, 1.94, 0, 0, false);
      if (opt.prizemlje) add(g, boxG(2, 1, 2), m2, 0, -0.5, 0, 0, false);
      sredina(2, 2, 2, { top: true, kind: 'blok' });
      break;
    }
    case 'zid': {
      add(g, boxG(2, 2, 0.25), m1, 0, 1, -0.875);
      add(g, boxG(2.02, 0.14, 0.3), m2, 0, 1.93, -0.875, 0, false);
      if (d.m === 'drvo' || d.m === 'slama') for (const x of [-0.95, 0.95]) add(g, boxG(0.14, 2, 0.3), m2, x, 1, -0.875, 0, false);
      rub(2, 0.25, 2, { kind: 'zid' });
      break;
    }
    case 'prozor': {
      add(g, boxG(2, 0.8, 0.25), m1, 0, 0.4, -0.875);
      add(g, boxG(2, 0.5, 0.25), m1, 0, 1.75, -0.875);
      add(g, boxG(0.6, 0.7, 0.25), m1, -0.7, 1.15, -0.875);
      add(g, boxG(0.6, 0.7, 0.25), m1, 0.7, 1.15, -0.875);
      add(g, boxG(0.86, 0.08, 0.32), m2, 0, 0.82, -0.875, 0, false);
      const staklo = d.m === 'cigla' || d.m === 'zeljezo';
      if (staklo) add(g, boxG(0.8, 0.7, 0.04), mat(0xbfe6ff, { transparent: true, opacity: 0.45 }), 0, 1.15, -0.875, 0, false);
      else for (const s of [-1, 1]) add(g, boxG(0.42, 0.7, 0.05), m2, s * 0.62, 1.15, -0.72, s * 0.5, false); // otvorene škure
      rub(2, 0.25, 2, { kind: 'zid' });
      break;
    }
    case 'vrata': {
      add(g, boxG(0.5, 2, 0.25), m1, -0.75, 1, -0.875);
      add(g, boxG(0.5, 2, 0.25), m1, 0.75, 1, -0.875);
      add(g, boxG(1.0, 0.36, 0.25), m1, 0, 1.82, -0.875);
      add(g, boxG(1.08, 0.1, 0.3), m2, 0, 1.62, -0.875, 0, false);
      // otvoreno krilo vrata
      add(g, boxG(0.06, 1.55, 0.9), mat(0x7a5232), -0.47, 0.8, -0.42, 0, true);
      add(g, sphG(0.05, 6, 4), mat(0xe8c050), -0.42, 0.85, -0.05, 0, false);
      // lokalni x → svijet: (x · cos(rotY), -x · sin(rotY))
      for (const s of [-0.75, 0.75]) col(boxCollider(p.x + dx * 0.875 + Math.cos(rotY) * s, p.z + dz * 0.875 - Math.sin(rotY) * s, 0.5, 0.25, rotY, p.y + 2, { kind: 'zid' }));
      // nadvoje iznad otvora: pas prolazi ispod
      const nad = col(boxCollider(p.x + dx * 0.875, p.z + dz * 0.875, 1.0, 0.25, rotY, p.y + 2, { kind: 'zid' }));
      nad.under = p.y + 1.62;
      break;
    }
    case 'ograda': {
      for (const x of [-0.95, 0, 0.95]) add(g, boxG(0.14, 1.0, 0.14), m2, x, 0.5, -0.875);
      add(g, boxG(2, 0.1, 0.08), m1, 0, 0.78, -0.875);
      add(g, boxG(2, 0.1, 0.08), m1, 0, 0.42, -0.875);
      rub(2, 0.2, 1.0, { kind: 'ograda' });
      break;
    }
    case 'stup': {
      add(g, cylG(0.24, 0.28, 2, 10), m1, 0, 1, 0);
      add(g, boxG(0.6, 0.14, 0.6), m2, 0, 1.93, 0, 0, false);
      add(g, boxG(0.6, 0.14, 0.6), m2, 0, 0.07, 0, 0, false);
      krug(0.3, 2, { kind: 'stup' });
      break;
    }
    case 'stepenice': {
      // 8 stuba po 25 cm (pas zakorači do 32 cm), penju se prema smjeru r
      for (let i = 0; i < 8; i++) {
        const h = (i + 1) * 0.25;
        const z = 1 - (i + 0.5) * 0.25;
        add(g, boxG(1.9, h, 0.25), i % 2 ? m1 : m2, 0, h / 2, z);
        // lokalni z → svijet: (x, z) = (z · sin(rotY), z · cos(rotY))
        const wx = p.x + z * Math.sin(rotY);
        const wz = p.z + z * Math.cos(rotY);
        col(boxCollider(wx, wz, 1.9, 0.25, rotY, p.y + h, { top: true, kind: 'stuba' }));
      }
      for (const s of [-1, 1]) add(g, boxG(0.08, 0.9, 2), m2, s * 0.98, 1.35, 0, 0, false);
      break;
    }
    case 'krov': {
      const k = add(g, krovG(), m1, 0, 0, 0);
      k.material = mat(bojaKrova(M), { side: THREE.DoubleSide });
      sredina(2, 2, 1.2, { kind: 'krov' });
      break;
    }
    case 'krov_strmi':
    case 'krov_vanjski':
    case 'krov_unutarnji':
    case 'krov_sljeme':
    case 'krov_piramida': {
      const K = KROVOVI[d.id];
      add(g, oblikKrova(d.id, K.tris), mat(bojaKrova(M), { side: THREE.DoubleSide }), 0, 0, 0);
      if (d.id === 'krov_piramida') add(g, cylG(0.04, 0.04, 0.6, 6), m2, 0, 1.95, 0, 0, false);
      sredina(2, 2, K.h, { kind: 'krov' });
      break;
    }
    case 'krov_ravni': {
      add(g, boxG(2.1, 0.2, 2.1), m1, 0, 0.1, 0);
      for (const [x, z, w, dd] of [[0, -1, 2.1, 0.16], [0, 1, 2.1, 0.16], [-1, 0, 0.16, 2.1], [1, 0, 0.16, 2.1]]) add(g, boxG(w, 0.28, dd), m2, x, 0.34, z, 0, false);
      sredina(2, 2, 0.2, { top: true, kind: 'pod' }).under = p.y - 0.05;
      break;
    }
    case 'pola_zida': {
      add(g, boxG(2, 1, 0.25), m1, 0, 0.5, -0.875);
      add(g, boxG(2.06, 0.12, 0.34), m2, 0, 1.0, -0.875, 0, false);
      rub(2, 0.25, 1.0, { kind: 'zid', top: true });
      break;
    }
    case 'zabat': {
      add(g, zabatG(), m1, 0, 0, -0.875);
      rub(2, 0.25, 1.2, { kind: 'zid' });
      break;
    }
    case 'luk': {
      add(g, lukG(), m1, 0, 0, -0.875);
      add(g, boxG(2.02, 0.14, 0.3), m2, 0, 1.93, -0.875, 0, false);
      for (const s2 of [-0.81, 0.81]) col(boxCollider(p.x + dx * 0.875 + Math.cos(rotY) * s2, p.z + dz * 0.875 - Math.sin(rotY) * s2, 0.38, 0.25, rotY, p.y + 2, { kind: 'zid' }));
      const nad = col(boxCollider(p.x + dx * 0.875, p.z + dz * 0.875, 1.24, 0.25, rotY, p.y + 2, { kind: 'zid' }));
      nad.under = p.y + 1.6;
      break;
    }
    case 'stepenice_pola': {
      // 4 stube po 25 cm i 50 cm duljine: pola kata
      for (let i = 0; i < 4; i++) {
        const h = (i + 1) * 0.25;
        const z = 1 - (i + 0.5) * 0.5;
        add(g, boxG(1.9, h, 0.5), i % 2 ? m1 : m2, 0, h / 2, z);
        col(boxCollider(p.x + z * Math.sin(rotY), p.z + z * Math.cos(rotY), 1.9, 0.5, rotY, p.y + h, { top: true, kind: 'stuba' }));
      }
      break;
    }
    case 'rampa': {
      // glatka kosina; sudari su 16 tankih stuba po 12,5 cm (pas ih prelazi kao kosinu)
      const k = add(g, boxG(1.9, 0.12, 2.83), m1, 0, 0.96, 0);
      k.rotation.x = Math.PI / 4;
      for (const s2 of [-1, 1]) {
        const r2 = add(g, boxG(0.08, 0.2, 2.83), m2, s2 * 0.95, 1.08, 0, 0, false);
        r2.rotation.x = Math.PI / 4;
      }
      for (let i = 0; i < 16; i++) {
        const h = (i + 1) * 0.125;
        const z = 1 - (i + 0.5) * 0.125;
        col(boxCollider(p.x + z * Math.sin(rotY), p.z + z * Math.cos(rotY), 1.9, 0.125, rotY, p.y + h, { top: true, kind: 'stuba' }));
      }
      break;
    }
    case 'stepenice_zavojite': {
      add(g, cylG(0.12, 0.12, 2.1, 8), m2, 0, 1.05, 0);
      for (let i = 0; i < 8; i++) {
        const h = (i + 1) * 0.25;
        const fi = Math.PI - (i * Math.PI) / 4; // počinje na jugu, penje se u krug
        const lx = Math.sin(fi) * 0.56;
        const lz = Math.cos(fi) * 0.56;
        add(g, boxG(0.55, 0.12, 0.95), i % 2 ? m1 : m2, lx, h - 0.06, lz, fi);
        const th = rotY + fi;
        col(boxCollider(p.x + Math.sin(th) * 0.56, p.z + Math.cos(th) * 0.56, 0.55, 0.95, th, p.y + h, { top: true, kind: 'stuba' }));
      }
      break;
    }
    case 'stol': {
      add(g, boxG(1.2, 0.08, 0.7), mat(0x9a6a3e), 0, oy + 0.72, 0);
      for (const [x, z] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) add(g, boxG(0.07, 0.7, 0.07), mat(0x6b4a2e), x, oy + 0.35, z, 0, false);
      for (const z of [-0.62, 0.62]) add(g, boxG(1.1, 0.07, 0.28), mat(0x8a5a32), 0, oy + 0.42, z);
      sredina(1.2, 0.7, 0.76, { kind: 'stol' });
      break;
    }
    case 'kamin': {
      add(g, boxG(1.4, 1.0, 0.8), mat(0xa0543a), 0, oy + 0.5, -0.35);
      add(g, boxG(0.7, 0.55, 0.3), mat(0x1a1410), 0, oy + 0.33, 0.07, 0, false);
      add(g, boxG(0.6, 1.4, 0.5), mat(0x8a4630), 0, oy + 1.7, -0.5);
      add(g, boxG(1.6, 0.12, 0.9), mat(0x6f6b64), 0, oy + 1.05, -0.35, 0, false);
      const f = add(g, coneG(0.2, 0.4, 7), new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.9 }), 0, oy + 0.3, 0.05, 0, false);
      out.plamen = f;
      out.svjetlo = 5;
      sredina(1.4, 0.8, 1.1, { kind: 'stanica' });
      break;
    }
    case 'kamen_doma': {
      add(g, boxG(0.7, 1.4, 0.5), mat(0x8e8a84), 0, oy + 0.7, 0);
      add(g, boxG(0.9, 0.2, 0.7), mat(0x6f6b64), 0, oy + 0.1, 0);
      const s = add(g, cylG(0.2, 0.2, 0.04, 12), mat(0xffd84a, { emissive: 0x6a4a00 }), 0, oy + 1.0, -0.26, 0, false);
      s.rotation.x = Math.PI / 2;
      krug(0.45, 1.4, { kind: 'dom' });
      break;
    }
    case 'panj': {
      add(g, cylG(0.6, 0.7, 0.8, 12), mat(0x7a5636), 0, oy + 0.4, 0);
      add(g, cylG(0.6, 0.6, 0.02, 12), mat(0xe0c290), 0, oy + 0.81, 0, 0, false);
      add(g, boxG(0.08, 0.45, 0.5), mat(0x9a9a9a), 0.18, oy + 1.02, 0, 0.4);
      krug(0.7, 0.8, { kind: 'stanica' });
      break;
    }
    case 'pec': {
      add(g, geo('kupola', () => new THREE.SphereGeometry(0.9, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat(0xa8643e), 0, oy, 0);
      add(g, geo('usta', () => new THREE.CircleGeometry(0.3, 10)), mat(0xff8a2a, { emissive: 0xff5a00 }), 0, oy + 0.3, -0.86, Math.PI, false);
      add(g, cylG(0.12, 0.15, 0.6, 8), mat(0x8a4a2e), 0.3, oy + 1.0, 0.25);
      krug(0.92, 0.9, { kind: 'stanica' });
      out.svjetlo = 3;
      break;
    }
    case 'klupa': {
      add(g, boxG(1.7, 0.8, 0.9), mat(0x9a958c), 0, oy + 0.4, 0);
      add(g, boxG(0.45, 0.28, 0.35), mat(0x6f6b64), -0.3, oy + 0.94, 0);
      sredina(1.7, 0.9, 0.8, { kind: 'stanica' });
      break;
    }
    case 'sanduk':
    case 'skrinja': {
      const iron = d.id === 'skrinja';
      add(g, boxG(1.2, 0.75, 0.8), mat(iron ? 0x4c535c : 0x9a6a3a), 0, oy + 0.375, 0);
      add(g, boxG(1.24, 0.1, 0.84), mat(iron ? 0x2c3238 : 0x5a3b1e), 0, oy + 0.72, 0, 0, false);
      for (const x of [-0.4, 0.4]) add(g, boxG(0.08, 0.77, 0.84), mat(iron ? 0x8a929c : 0x4a3a2a), x, oy + 0.38, 0, 0, false);
      if (iron) add(g, boxG(0.2, 0.22, 0.06), mat(0xffd84a), 0, oy + 0.5, -0.42, 0, false);
      sredina(1.2, 0.8, 0.75, { top: true, kind: 'sanduk' });
      break;
    }
    case 'jazbina': {
      add(g, cylG(0.75, 0.75, 0.08, 14), mat(0x7a5232), 0, oy + 0.05, 0);
      add(g, boxG(1.4, 0.03, 0.1), mat(0x4a3a2a), 0, oy + 0.1, 0, 0, false);
      add(g, cylG(0.08, 0.08, 0.06, 8), mat(0xc0c0c0), 0.4, oy + 0.12, 0, 0, false);
      break;
    }
    case 'baklja': {
      add(g, cylG(0.05, 0.07, 1.5, 6), mat(0x5b3b22), 0, oy + 0.75, 0);
      add(g, cylG(0.1, 0.07, 0.2, 6), mat(0x3a2a1a), 0, oy + 1.55, 0);
      const f = add(g, coneG(0.13, 0.36, 7), new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.9 }), 0, oy + 1.8, 0, 0, false);
      out.plamen = f;
      krug(0.15, 1.6, { kind: 'baklja' });
      out.svjetlo = 4;
      break;
    }
    case 'lanterna': {
      add(g, cylG(0.06, 0.08, 1.9, 6), mat(0x2c3238), 0, oy + 0.95, 0);
      add(g, boxG(0.5, 0.06, 0.06), mat(0x2c3238), 0.2, oy + 1.9, 0);
      const l = add(g, boxG(0.24, 0.32, 0.24), mat(0xfff0b0, { emissive: 0xffb040 }), 0.4, oy + 1.68, 0, 0, false);
      out.plamen = l;
      krug(0.15, 1.9, { kind: 'baklja' });
      out.svjetlo = 7;
      break;
    }
    case 'zvono': {
      for (const x of [-0.6, 0.6]) add(g, boxG(0.12, 1.8, 0.12), mat(0x6b4a2e), x, oy + 0.9, 0);
      add(g, boxG(1.4, 0.12, 0.14), mat(0x6b4a2e), 0, oy + 1.8, 0);
      const b = add(g, coneG(0.28, 0.42, 12), mat(0xe8c050), 0, oy + 1.45, 0);
      out.zvonoMesh = b;
      add(g, cylG(0.015, 0.015, 1.3, 4), mat(0xd8c8a0), 0.25, oy + 0.75, 0, 0, false);
      sredina(1.4, 0.3, 1.8, { kind: 'zvono' });
      out.zvono = 10;
      break;
    }
    case 'strasilo': {
      add(g, cylG(0.05, 0.05, 1.7, 6), mat(0x6b4a2e), 0, oy + 0.85, 0);
      add(g, boxG(1.2, 0.08, 0.08), mat(0x6b4a2e), 0, oy + 1.3, 0);
      add(g, boxG(0.6, 0.7, 0.3), mat(0x5a7ab8), 0, oy + 1.1, 0);
      add(g, sphG(0.24, 10, 8), mat(0xf08a2a), 0, oy + 1.75, 0);
      add(g, coneG(0.3, 0.3, 8), mat(0xd9b45a), 0, oy + 2.0, 0);
      krug(0.3, 1.8, { kind: 'strasilo' });
      break;
    }
    case 'gredica': {
      add(g, boxG(1.8, 0.3, 1.8), mat(0x7a5232), 0, oy + 0.15, 0);
      add(g, boxG(1.6, 0.05, 1.6), mat(0x4a3220), 0, oy + 0.3, 0, 0, false);
      const faza = opt.faza || 0;
      const st = faza % 4;
      const usjev = Math.floor(faza / 4);
      if (st > 0) {
        const boja = [0xf08a2a, 0xf2d04b, 0xf08a2a, 0xfafafa][usjev] || 0xf08a2a;
        for (let i = 0; i < 4; i++) {
          const x = (i % 2 ? 0.4 : -0.4);
          const z = (i < 2 ? 0.4 : -0.4);
          const h = st === 1 ? 0.12 : st === 2 ? 0.35 : 0.55;
          add(g, coneG(0.12, h, 5), mat(0x5fa83a), x, oy + 0.32 + h / 2, z, 0, false);
          if (st === 3) {
            if (usjev === 2) add(g, sphG(0.22, 10, 8), mat(boja), x, oy + 0.45, z + 0.15, 0, false);
            else add(g, sphG(0.1, 8, 6), mat(boja), x + 0.08, oy + 0.42 + (usjev === 1 ? 0.35 : 0), z, 0, false);
          }
        }
      }
      sredina(1.8, 1.8, 0.3, { top: true, kind: 'gredica' });
      break;
    }
    case 'kokosinjac': {
      add(g, boxG(1.5, 1.0, 1.2), mat(0xc9a46a), 0, oy + 0.6, 0.2);
      const k = add(g, krovG(), mat(0x9c5340, { side: THREE.DoubleSide }), 0, oy + 1.1, 0.2);
      k.scale.set(0.8, 0.5, 0.65);
      add(g, boxG(0.4, 0.4, 0.05), mat(0x3a2a1a), 0, oy + 0.5, -0.42, 0, false);
      add(g, boxG(0.35, 0.05, 0.6), mat(0x8a6a3a), 0, oy + 0.2, -0.65, 0, false);
      out.kokosi = [];
      for (const [x, z] of [[-0.55, -0.7], [0.55, -0.75]]) {
        const c = new THREE.Group();
        add(c, sphG(0.16, 8, 6), mat(0xfafafa), 0, 0.2, 0);
        add(c, sphG(0.09, 8, 6), mat(0xfafafa), 0, 0.36, -0.12);
        add(c, boxG(0.04, 0.06, 0.08), mat(0xd0302a), 0, 0.46, -0.12, 0, false);
        add(c, coneG(0.03, 0.06, 4), mat(0xf2a541), 0, 0.35, -0.22, 0, false).rotation.x = -Math.PI / 2;
        c.position.set(x, oy, z);
        g.add(c);
        out.kokosi.push(c);
      }
      sredina(1.5, 1.2, 1.1, { kind: 'kokosinjac' });
      break;
    }
    case 'krevet': {
      add(g, boxG(1.7, 0.25, 1.0), mat(0x8a6a3a), 0, oy + 0.125, 0);
      add(g, boxG(1.6, 0.18, 0.9), mat(0xe8cf7a), 0, oy + 0.34, 0);
      add(g, boxG(0.4, 0.12, 0.7), mat(0xf2f2f2), 0.55, oy + 0.48, 0, 0, false);
      sredina(1.7, 1.0, 0.42, { top: true, kind: 'krevet' });
      break;
    }
    case 'kucica': {
      add(g, boxG(1.3, 0.9, 1.4), mat(0xd9b48a), 0, oy + 0.45, 0);
      const k = add(g, krovG(), mat(0xc0392b, { side: THREE.DoubleSide }), 0, oy + 0.9, 0);
      k.scale.set(0.7, 0.45, 0.7);
      add(g, geo('kucicaUlaz', () => new THREE.CircleGeometry(0.3, 12)), mat(0x2a1a10), 0, oy + 0.35, -0.71, Math.PI, false);
      sredina(1.3, 1.4, 1.2, { kind: 'kucica' });
      break;
    }
    case 'cvijece': {
      add(g, cylG(0.22, 0.16, 0.35, 10), mat(0xb5553b), 0, oy + 0.175, 0);
      const boje = [0xff8fb1, 0xf2d04b, 0xb48cff, 0xffffff];
      for (let i = 0; i < 5; i++) add(g, sphG(0.08, 6, 4), mat(boje[i % 4]), Math.cos(i * 1.3) * 0.12, oy + 0.48 + (i % 2) * 0.06, Math.sin(i * 1.3) * 0.12, 0, false);
      krug(0.25, 0.4, { kind: 'cvijece', top: true });
      break;
    }
    case 'zastava': {
      add(g, cylG(0.05, 0.05, 2.6, 6), mat(0xd8d8d8), 0, oy + 1.3, 0);
      const z = add(g, geo('zastavaPl', () => new THREE.PlaneGeometry(0.9, 0.6)), mat(opt.boja || 0xd0302a, { side: THREE.DoubleSide }), 0.46, oy + 2.3, 0, 0, false);
      out.zastava = z;
      krug(0.1, 2.6, { kind: 'zastava' });
      break;
    }
    case 'cp_stand': {
      const boja = opt.copor?.boja || '#e8973a';
      add(g, boxG(1.8, 0.85, 0.7), mat(0x9a6a3a), 0, oy + 0.43, -0.35);
      add(g, boxG(1.9, 0.08, 0.85), mat(0xc99a5e), 0, oy + 0.89, -0.35);
      for (const [x, z] of [[-0.88, -0.7], [0.88, -0.7], [-0.88, 0.7], [0.88, 0.7]]) add(g, cylG(0.05, 0.05, 2, 6), mat(0x6b4a2e), x, oy + 1, z, 0, false);
      for (let i = 0; i < 6; i++) {
        const t = add(g, boxG(0.33, 0.06, 1.75), mat(i % 2 ? 0xf7efe2 : new THREE.Color(boja).getHex()), -0.83 + i * 0.332, oy + 1.98, 0);
        t.rotation.x = 0.16;
      }
      add(g, sphG(0.12), mat(0xe05a4a), -0.5, oy + 1.03, -0.35, 0, false);
      add(g, boxG(0.3, 0.2, 0.25), mat(0x4f9be8), 0.1, oy + 1.03, -0.4, 0.3, false);
      add(g, cylG(0.1, 0.12, 0.26, 8), mat(0xe8c050), 0.55, oy + 1.06, -0.3, 0, false);
      col(boxCollider(p.x + dx * 0.35, p.z + dz * 0.35, 1.8, 0.7, rotY, y0 + 0.93, { kind: 'stanica' }));
      break;
    }
    case 'cp_klupa': {
      add(g, boxG(1.7, 0.12, 0.9), mat(0x8a5a32), 0, oy + 0.8, 0);
      for (const [x, z] of [[-0.72, -0.35], [0.72, -0.35], [-0.72, 0.35], [0.72, 0.35]]) add(g, boxG(0.14, 0.75, 0.14), mat(0x5a3b1e), x, oy + 0.37, z, 0, false);
      add(g, boxG(0.5, 0.2, 0.24), mat(0x5b6470), -0.35, oy + 0.98, 0);
      add(g, boxG(0.08, 0.08, 0.5), mat(0x6b4a2e), 0.3, oy + 0.9, 0.05, 0.6, false);
      add(g, boxG(0.22, 0.14, 0.14), mat(0x9aa2ac), 0.16, oy + 0.92, -0.16, 0.6, false);
      add(g, sphG(0.1, 6, 4), mat(0x54d0e8, { emissive: 0x145060 }), 0.62, oy + 0.95, -0.2, 0, false);
      sredina(1.7, 0.9, 0.9, { kind: 'stanica' });
      break;
    }
    case 'cp_vatra': {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        add(g, sphG(0.17, 6, 5), mat(i % 2 ? 0x8e8a84 : 0x6f6b64), Math.sin(a) * 0.68, oy + 0.1, Math.cos(a) * 0.68, 0, false);
      }
      for (let i = 0; i < 3; i++) {
        const t = add(g, cylG(0.08, 0.08, 1, 6), mat(0x5a3b1e), 0, oy + 0.25, 0, (i * Math.PI) / 3);
        t.rotation.z = 1.2;
      }
      const f = add(g, coneG(0.36, 1, 8), new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.9 }), 0, oy + 0.7, 0, 0, false);
      out.plamen = f;
      out.svjetlo = 8;
      krug(0.75, 0.6, { kind: 'baklja' });
      break;
    }
    case 'cp_stijeg': {
      add(g, cylG(0.06, 0.08, 3.4, 8), mat(0x6b4a2e), 0, oy + 1.7, 0);
      add(g, boxG(1.15, 0.07, 0.07), mat(0x6b4a2e), 0.3, oy + 3.2, 0, 0, false);
      const z = add(g, geo('stijegPl', () => new THREE.PlaneGeometry(1, 1.6)), stijegMat(opt.copor), 0.36, oy + 2.36, 0, 0, false);
      out.zastava = z;
      krug(0.12, 3.4, { kind: 'zastava' });
      break;
    }
    default: {
      const u = ukrasDoma(d.id, g, oy, opt);
      if (u) {
        if (u.krug) krug(u.krug, u.h, { kind: 'ukras' });
        else if (u.box) sredina(u.box[0], u.box[1], u.h, { kind: 'ukras' });
        break;
      }
      add(g, boxG(1, 1, 1), m1, 0, oy + 0.5, 0);
      sredina(1, 1, 1);
    }
  }
  return out;
}

/** Platno stijega: boja čopora i njegov znak. */
function stijegMat({ boja = '#4f9be8', znak = '🐾' } = {}) {
  const key = `stijeg|${boja}|${znak}`;
  let m = matCache.get(key);
  if (!m) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 200;
    const x = c.getContext('2d');
    x.fillStyle = boja;
    x.fillRect(0, 0, 128, 200);
    x.fillStyle = 'rgba(255,255,255,.85)';
    x.fillRect(0, 0, 128, 8);
    x.fillRect(0, 192, 128, 8);
    x.beginPath();
    x.arc(64, 96, 48, 0, Math.PI * 2);
    x.fill();
    x.font = '60px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(znak, 64, 100);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide });
    matCache.set(key, m);
  }
  return m;
}

/** Proziran obris dijela (zeleno = može, crveno = ne može). */
export function obrisModel(d, p) {
  const m = dioModel(d, p, { prizemlje: false });
  const okMat = new THREE.MeshBasicMaterial({ color: 0x5fe07a, transparent: true, opacity: 0.45, depthWrite: false });
  const noMat = new THREE.MeshBasicMaterial({ color: 0xff5a4a, transparent: true, opacity: 0.45, depthWrite: false });
  m.group.traverse((o) => {
    if (o.isMesh) {
      o.material = okMat;
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  m.group.userData.razmakIgnore = true;
  const visi = m.group.userData.visi;
  return {
    group: m.group,
    // ukras na zidu: zid susjednog polja je 25 cm dalje
    zid(susjed) {
      if (visi) visi.position.z = susjed ? ZID_SUSJED : ZID_MOJ;
    },
    set(ok) {
      m.group.traverse((o) => {
        if (o.isMesh) o.material = ok ? okMat : noMat;
      });
    },
  };
}

/** Okvir polja na tlu (za alate terena i vodu). */
export function okvirPolja() {
  const g = new THREE.Group();
  const okMat = new THREE.MeshBasicMaterial({ color: 0x5fe07a, transparent: true, opacity: 0.55, depthWrite: false });
  for (const [x, z, w, d] of [[0, -0.97, 2, 0.06], [0, 0.97, 2, 0.06], [-0.97, 0, 0.06, 2], [0.97, 0, 0.06, 2]]) {
    const m = new THREE.Mesh(boxG(w, 0.06, d), okMat);
    m.position.set(x, 0.05, z);
    g.add(m);
  }
  const strelica = new THREE.Mesh(coneG(0.3, 0.6, 6), okMat);
  strelica.position.set(0, 1.0, 0);
  g.add(strelica);
  g.userData.razmakIgnore = true;
  return {
    group: g,
    strelica,
    set(ok) {
      okMat.color.setHex(ok ? 0x5fe07a : 0xff5a4a);
    },
  };
}

export { KAT };
