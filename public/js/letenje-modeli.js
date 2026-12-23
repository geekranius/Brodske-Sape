// Letenje: izgled aviona i zmaja, aerodrom, zmajišta, mete, kolutovi i stupovi toplog zraka.
// Avion i zmaj su okrenuti prema +z (kao pas), a ishodište im je pod šapama psa koji leti.
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { vozilo } from './cuda-modeli.js';
import { spojiNepomicno } from './spoji.js';
import { AEROI, PISTA, BOJE_AVIONA, BOJE_UTRKE, PARKING_Z, ZMAJISTA, METE_ZMAJA, KOLUTOVI, KOLUT_R } from './letenje-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjajni = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const dio = (g, geo, mat, x = 0, y = 0, z = 0, rot = null) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
};
const stap = (g, a, b, r, boja) => {
  const od = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(od);
  const m = dio(g, new THREE.CylinderGeometry(r, r, d.length(), 6), boja);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  m.position.copy(od).addScaledVector(d, 0.5);
  return m;
};

/** Koliko su šape psa iznad kotača dok sjedi u avionu, odnosno iznad tla dok visi pod zmajem. */
export const SJEDALO = 0.98;

// ------------------------------------------------------------------ dvokrilac s otvorenom kabinom
export function napraviAvion(i = 0, stoji = false) {
  const { boja, pruga } = BOJE_UTRKE[i] || BOJE_UTRKE[0];
  const root = new THREE.Group();
  root.name = 'avion';
  const t = new THREE.Group();
  root.add(t);
  const drvo = 0x9a6a3a;
  // trup: nos, kabina bez krova (pas viri van) i rep koji se sužava
  dio(t, new THREE.CylinderGeometry(0.62, 0.52, 1.5, 16), boja, 0, 0.05, 1.75, [Math.PI / 2, 0, 0]);
  dio(t, new THREE.CylinderGeometry(0.64, 0.64, 0.28, 16), pruga, 0, 0.05, 2.35, [Math.PI / 2, 0, 0]);
  dio(t, new THREE.BoxGeometry(1.14, 0.7, 2.1), boja, 0, -0.2, 0.05);
  for (const s of [-1, 1]) {
    dio(t, new THREE.BoxGeometry(0.12, 0.42, 1.9), boja, s * 0.53, 0.3, 0.02);
    dio(t, new THREE.BoxGeometry(0.02, 0.16, 2.1), pruga, s * 0.585, -0.02, 0.05);
  }
  dio(t, new THREE.BoxGeometry(1.14, 0.46, 0.14), boja, 0, 0.3, 0.98);
  dio(t, new THREE.BoxGeometry(1.14, 0.62, 0.14), 0x6b4a2e, 0, 0.38, -0.98);
  dio(t, new THREE.CylinderGeometry(0.17, 0.52, 3, 12), boja, 0, 0.1, -2.45, [-Math.PI / 2, 0, 0]);
  const staklo = dio(t, new THREE.CylinderGeometry(0.56, 0.62, 0.4, 14, 1, true, -1.1, 2.2), sjajni(0xbfe6ff, 0.5), 0, 0.7, 0.5);
  staklo.castShadow = false;
  // krila, podupirači i žice
  for (const [y, w, z] of [[-0.32, 7.4, 0.75], [1.62, 8.4, 0.95]]) {
    dio(t, new THREE.BoxGeometry(w, 0.1, 1.35), boja, 0, y, z);
    for (const s of [-1, 1]) {
      dio(t, new THREE.CylinderGeometry(0.685, 0.685, 0.116, 14), pruga, (s * w) / 2, y, z);
      dio(t, new THREE.BoxGeometry(0.5, 0.132, 1.39), pruga, s * w * 0.36, y, z);
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [0.4, 1.3]) stap(t, [s * 2.9, -0.3, z - 0.1], [s * 3.1, 1.6, z + 0.1], 0.05, drvo);
    stap(t, [s * 0.5, 0.4, 1.25], [s * 0.75, 1.6, 1.3], 0.05, drvo);
    stap(t, [s * 0.6, -0.25, 0.85], [s * 3, 1.58, 0.95], 0.018, 0xd8dde2);
  }
  // rep
  dio(t, new THREE.BoxGeometry(2.7, 0.08, 0.85), boja, 0, 0.22, -3.65);
  dio(t, new THREE.BoxGeometry(2.72, 0.1, 0.24), pruga, 0, 0.22, -4.0);
  dio(t, new THREE.CylinderGeometry(0.62, 0.62, 0.09, 16), boja, 0, 0.75, -3.75, [0, 0, Math.PI / 2]);
  dio(t, new THREE.CylinderGeometry(0.34, 0.34, 0.12, 14), pruga, 0, 0.8, -3.75, [0, 0, Math.PI / 2]);
  // kotači stoje točno SJEDALO ispod šapa
  for (const s of [-1, 1]) {
    stap(t, [s * 0.45, -0.45, 1.1], [s * 0.95, -SJEDALO + 0.34, 1.2], 0.05, drvo);
    dio(t, new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16), 0x26262b, s * 1.0, -SJEDALO + 0.34, 1.2, [0, 0, Math.PI / 2]);
    dio(t, new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10), pruga, s * 1.0, -SJEDALO + 0.34, 1.2, [0, 0, Math.PI / 2]);
  }
  stap(t, [0, -0.02, -3.5], [0, -SJEDALO + 0.12, -3.75], 0.05, 0x26262b);
  dio(t, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), 0x26262b, 0, -SJEDALO + 0.12, -3.75, [0, 0, Math.PI / 2]);
  // elisa
  const elisa = new THREE.Group();
  elisa.userData.giba = true;
  elisa.position.set(0, 0.05, 2.62);
  dio(elisa, new THREE.BoxGeometry(2.1, 0.2, 0.07), drvo);
  dio(elisa, new THREE.SphereGeometry(0.2, 12, 8), pruga, 0, 0, 0.06);
  const krug = dio(elisa, new THREE.CircleGeometry(1.06, 24), sjajni(0xe8eef4, 0.22), 0, 0, 0.02);
  krug.castShadow = false;
  krug.visible = false;
  t.add(elisa);
  if (stoji) return root; // avion na parkingu peče se zajedno s aerodromom
  spojiNepomicno(t);
  root.userData.update = (dt, v = 0) => {
    elisa.rotation.z += dt * (6 + v * 2.2);
    krug.visible = v > 6;
  };
  return vozilo(root);
}

// ------------------------------------------------------------------ zmaj: trokutasto krilo iznad psa
const BOJE_ZMAJA = [[0xff5a5a, 0xffd23f], [0x4aa8ff, 0xffd23f], [0x7ddc5a, 0xff9a3d], [0x8f7bff, 0xff8ad0]];
export function napraviZmaj(i = 0) {
  const [b1, b2] = BOJE_ZMAJA[i % BOJE_ZMAJA.length];
  const root = new THREE.Group();
  root.name = 'zmaj';
  const nos = [0, 2.0, 1.9];
  const rep = [0, 1.95, -1.2];
  // platno: dva krila, svako u dvije boje, blago podignuta prema vrhu
  for (const s of [-1, 1]) {
    const vrh = [s * 4.1, 2.25, -0.9];
    const pol = [s * 2.05, 2.1, 0.5];
    const polR = [s * 2.0, 1.9, -1.0];
    for (const [tocke, b] of [[[nos, pol, rep], b1], [[pol, polR, rep], b1], [[pol, vrh, polR], b2]]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(tocke.flat(), 3));
      g.computeVertexNormals();
      dio(root, g, lam(b, { side: THREE.DoubleSide }));
    }
    stap(root, nos, vrh, 0.045, 0xd8dde2);
    stap(root, [0, 1.98, 0.3], [s * 2.4, 2.1, 0.15], 0.03, 0xd8dde2);
    // trapez koji pas drži prednjim šapama
    stap(root, [0, 1.95, 0.35], [s * 0.62, 0.35, 0.75], 0.03, 0xd8dde2);
    stap(root, [s * 0.18, 1.95, -0.1], [s * 0.2, 0.55, -0.15], 0.018, 0x3a3a45);
  }
  stap(root, nos, rep, 0.045, 0xd8dde2);
  stap(root, [-0.62, 0.35, 0.75], [0.62, 0.35, 0.75], 0.035, 0x3a3a45);
  root.userData.update = () => {};
  return vozilo(root);
}

// ------------------------------------------------------------------ mjesta u svijetu
export function natpis(A, x, z, linije, bg, ry = 0) {
  A.valjak(0.09, 0.11, 1.6, 0x6b4a2e, x, 0.8, z, 7);
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  A.kutija(3.3, 1.05, 0.1, 0x6b4a2e, x, 2.1, z, ry);
  A.ploca(linije, x + s * 0.07, 2.1, z + c * 0.07, ry, 3.1, 0.9, bg);
  A.ploca(linije, x - s * 0.07, 2.1, z - c * 0.07, ry + Math.PI, 3.1, 0.9, bg);
  A.krug(x, z, 0.2, 2.6);
}
const plosno = (A, w, d, b, x, y, z) => {
  const o = A.mesh(new THREE.PlaneGeometry(w, d), lam(b, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, [-Math.PI / 2, 0, 0], false);
  o.userData.razmakIgnore = true;
  return o;
};

function aerodrom(a, W) {
  const A = alat(a, W);
  const pola = a.pista / 2;
  // pista: utabana zemlja, bijela crta po sredini, pragovi i stožci uz rub
  plosno(A, a.pista, PISTA.sirina, 0x8d8a84, 0, 0.03, PISTA.z);
  for (let x = 12 - pola; x <= pola - 12; x += 8) plosno(A, 4, 0.35, 0xffffff, x, 0.045, PISTA.z);
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) plosno(A, 3.4, 0.7, 0xffffff, s * (pola - 3.2), 0.045, PISTA.z + i * 1.45);
  for (let x = 2 - pola; x <= pola - 2; x += 12) for (const s of [-1, 1]) A.stozac(0.22, 0.5, 0xff8a2a, x, 0.25, PISTA.z + s * (PISTA.sirina / 2 + 0.7), 8);
  plosno(A, 62, 11, 0xa39a8a, -6, 0.03, PARKING_Z);
  // tri aviona za posudbu
  for (const b of BOJE_AVIONA) {
    const o = napraviAvion(b.id, true);
    o.name = '';
    o.position.set(b.x, SJEDALO, PARKING_Z);
    o.rotation.y = Math.PI;
    A.g.add(o);
    A.zid(b.x, PARKING_Z - 1.4, 1.5, 2.6, 1.6);
    A.zid(b.x, PARKING_Z + 2.2, 0.8, 4, 1.3);
  }
  // hangar
  {
    const x = -46;
    const z = 9;
    for (const s of [-1, 1]) {
      A.kutija(0.3, 4.2, 9, 0xb8c4cc, x + s * 6, 2.1, z);
      A.zid(x + s * 6, z, 0.4, 9, 6);
    }
    A.kutija(12, 4.2, 0.3, 0xb8c4cc, x, 2.1, z + 4.5);
    A.zid(x, z + 4.5, 12, 0.4, 6);
    A.mesh(new THREE.CylinderGeometry(6.2, 6.2, 9.4, 24, 1, true, Math.PI / 2, Math.PI), lam(0xd9574a, { side: THREE.DoubleSide }), x, 4.1, z, [Math.PI / 2, 0, Math.PI]).scale.set(1, 1, 0.42);
    A.mesh(new THREE.CircleGeometry(6.1, 24, 0, Math.PI), lam(0xb8c4cc, { side: THREE.DoubleSide }), x, 4.1, z + 4.5).scale.y = 0.42;
    A.ploca([a.natpis], x, 3.9, z - 4.62, Math.PI, 7, 0.8, '#1f3f66');
    A.kutija(11.7, 0.9, 0.16, 0x9fb0ba, x, 3.9, z - 4.5);
    for (const [dx, dz, b] of [[-4.4, 2.6, 0x8a6238], [-3.2, 2.9, 0xb08a5a], [4.2, 2.8, 0x5a7a8a]]) {
      A.kutija(1, 1, 1, b, x + dx, 0.5, z + dz, dx);
      A.krug(x + dx, z + dz, 0.6, 1);
    }
  }
  // vjetrulja
  A.valjak(0.07, 0.1, 5.4, 0xf2f2f2, 40, 2.7, 13, 7);
  A.krug(40, 13, 0.2, 5.4);
  const v = new THREE.Group();
  v.position.set(40, 5.2, 13);
  for (let i = 0; i < 4; i++) dio(v, new THREE.CylinderGeometry(0.34 - i * 0.05, 0.38 - i * 0.05, 0.6, 10, 1, true), lam(i % 2 ? 0xffffff : 0xff6a3a, { side: THREE.DoubleSide }), 0, -i * 0.05, 0.4 + i * 0.6, [Math.PI / 2, 0, 0]);
  A.g.add(v);
  A.mice(v, (o, dt, t) => o.rotation.set(Math.sin(t * 2.3) * 0.1 + 0.08, 1 + Math.sin(t * 0.5) * 0.4, 0));
  natpis(A, 6, 3, ['✈️ AVIONI', 'priđi i pritisni E'], '#1f3f66', Math.PI);
  return A;
}

function zmajiste(z, i, W) {
  const A = alat({ ...z, r: 4 }, W);
  A.g.rotation.y = z.ry;
  // zmaj na niskom stalku, okrenut prema meti
  const o = napraviZmaj(i);
  o.name = '';
  o.position.y = 0.15;
  A.g.add(o);
  for (const s of [-1, 1]) stap(A.g, [s * 0.9, 0, -1.4], [s * 0.3, 2, -0.9], 0.05, 0x8a5a32);
  const kut = 2.3;
  A.valjak(0.08, 0.1, 1.36, 0x6b4a2e, kut, 0.68, -2, 7);
  A.kutija(2, 0.72, 0.08, 0x6b4a2e, kut, 1.7, -2);
  A.ploca(['🪁 ZMAJ', 'pogodi metu'], kut, 1.7, -2.06, Math.PI, 1.85, 0.6, '#7a3a8a');
  return A;
}

/** Obojeni krug koji prati oblik livade. */
function meta(m, W) {
  const A = alat(m, W);
  const prsten = (a, b, boja, y) => {
    const g = new THREE.RingGeometry(a, b, 36, 4).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, A.tlo(p.getX(i), p.getZ(i)) + y);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, lam(boja, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    o.receiveShadow = true;
    o.userData.razmakIgnore = true;
    A.g.add(o);
  };
  prsten(5, 8.8, 0xff5a5a, 0.07);
  prsten(2.5, 5, 0xffffff, 0.08);
  prsten(0, 2.5, 0xffd23f, 0.09);
  return A;
}

/** Prijavi aerodrom, zmajišta i mete svijetu Divljine. Vraća { kolutovi, topli } koje pali letenje.js. */
export function dodajLetenje(W) {
  const giba = [];
  const uzmi = (A) => {
    for (const [o, fn] of A.giba) giba.push([A.g, o, fn]);
    return A.g;
  };
  for (const a of AEROI) W.mjesto(a.x, a.z, () => uzmi(aerodrom(a, W)), { doseg: 520, r: a.w / 2, spoji: true });
  ZMAJISTA.forEach((z, i) => W.mjesto(z.x, z.z, () => uzmi(zmajiste(z, i, W)), { doseg: 260, r: 5, spoji: true }));
  for (const m of METE_ZMAJA) W.mjesto(m.x, m.z, () => uzmi(meta(m, W)), { doseg: 420, r: m.r, spoji: true });
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of giba) if (g.visible) fn(o, dt, t);
  });
  return { root: W.root, kolutovi: null, topli: null };
}

/** Kolutovi se naprave tek kad pas prvi put sjedne u avion ili krene utrka. */
export function napraviKolutove(gy, lista = KOLUTOVI) {
  const root = new THREE.Group();
  root.name = 'kolutovi';
  root.userData.razmakIgnore = true;
  root.visible = false;
  const geo = new THREE.TorusGeometry(KOLUT_R, 0.42, 8, 32);
  const sj = new THREE.CircleGeometry(KOLUT_R - 0.3, 28);
  lista.forEach((k, i) => {
    const o = new THREE.Group();
    const prije = lista[i ? i - 1 : 0];
    const posl = lista[Math.min(lista.length - 1, i + 1)];
    o.position.set(k.x, Math.max(0, gy(k.x, k.z)) + k.h, k.z);
    o.rotation.y = Math.atan2(posl.x - prije.x, posl.z - prije.z);
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const s = new THREE.Mesh(sj, sjajni(0xffd23f, 0.22));
    for (const q of [p, s]) {
      q.userData.razmakIgnore = true;
      o.add(q);
    }
    root.add(o);
  });
  return root;
}

/** Stup toplog zraka: prozirni plašt i prstenovi koji se dižu. */
export function napraviTopli(r, h) {
  const root = new THREE.Group();
  root.name = 'topli zrak';
  root.visible = false;
  const plast = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.55, h, 24, 1, true), sjajni(0xffd9a0, 0.1));
  plast.position.y = h / 2;
  root.add(plast);
  const prsteni = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 5, 28).rotateX(Math.PI / 2), sjajni(0xfff0c8, 0.6));
    root.add(p);
    prsteni.push(p);
  }
  root.traverse((o) => (o.userData.razmakIgnore = true));
  root.userData.update = (t) => prsteni.forEach((p, i) => {
    const f = (t * 0.09 + i / prsteni.length) % 1;
    p.position.y = f * h;
    p.scale.setScalar(r * (0.55 + 0.45 * f));
    p.material.opacity = 0.6 * Math.sin(f * Math.PI);
  });
  return root;
}
