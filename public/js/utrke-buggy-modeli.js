// Izgled buggy staze „Zlatne dine” i samih buggyja. Teren crta Divljina (dine su dio tla), a ovdje je
// ono što stoji uz stazu. Podijeljeno je na dionice, da mobitel ne crta kostur dok je pas kod oaze.
import * as THREE from 'three';
import { TRKALISTE, staza, tockaStaze } from './utrke-staze.js';
import { DIONICE, OKO } from './utrke-dine.js';
import { circleCollider, boxCollider } from './physics.js';
import { textBoard } from './papuk.js';
import { spojiNepomicno } from './spoji.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const SARENO = [0xe8413a, 0x2f7fe0, 0xf2b632, 0x3fae5a, 0x9a5fd0, 0xff8a3d, 0x2fb8b0, 0xf07ab0];
const PRIJAVA_S = -6;

/** Prijava stoji sa sjeverne strane starta, izvan mekog pijeska (isto piše u sport-utrke-pravila.js). */
export function prijavaBuggy(S = staza('buggy')) {
  const p = tockaStaze(S, PRIJAVA_S, S.w / 2 + 13, {});
  return { x: p.x, z: p.z, ry: p.h + Math.PI / 2 + Math.PI };
}

// ------------------------------------------------------------------ orijentiri u polju dina
const SFINGA = { x: 306, z: 300, ry: 0.25 };
const PIRAMIDE = [{ x: 58, z: 336, a: 38, h: 24 }, { x: 92, z: 372, a: 22, h: 14 }, { x: -214, z: 268, a: 20, h: 12 }];
const KOSTI = [1112, 1132, 1152, 1172, 1192, 1212, 1232];

function sudari(S) {
  const out = [];
  for (const s of [-1, 1]) {
    const t = tockaStaze(S, 0, s * (S.w / 2 + 11), {});
    out.push({ x: t.x, z: t.z, r: 0.5, h: t.y + 7 });
  }
  for (const s of KOSTI) for (const str of [-1, 1]) {
    const t = tockaStaze(S, s, str * (S.w / 2 + 7.6), {});
    out.push({ x: t.x, z: t.z, r: 0.7, h: t.y + 6 });
  }
  for (const p of PIRAMIDE) out.push({ x: p.x, z: p.z, w: p.a * 0.86, d: p.a * 0.86, ry: 0.6, h: S.tlo(p.x, p.z) + p.h * 0.6 });
  out.push({ x: SFINGA.x, z: SFINGA.z, w: 11, d: 27, ry: SFINGA.ry, h: S.tlo(SFINGA.x, SFINGA.z) + 9 });
  return out;
}

/** Trake položene na pijesak: crta cilja i ploče za turbo. */
function trakeNaPijesku(S, od, do_) {
  const p = [];
  const c = [];
  const i = [];
  const T = {};
  const boja = new THREE.Color();
  // kosa pruga strelice: od (s, u0) prema sredini i naprijed
  const kosa = (s, u, str) => {
    boja.set(0xffd23f);
    const n = p.length / 3;
    for (const [ds, du] of [[0, 1.5], [0.45, 1.5], [0.4, 0.75], [0.85, 0.75], [0.8, 0], [1.25, 0]]) {
      tockaStaze(S, s + ds, u + du * str, T);
      p.push(T.x, T.y + 0.17, T.z);
      c.push(boja.r, boja.g, boja.b);
    }
    for (const k of [0, 2]) i.push(...(str > 0 ? [n + k, n + k + 1, n + k + 2, n + k + 2, n + k + 1, n + k + 3] : [n + k, n + k + 2, n + k + 1, n + k + 1, n + k + 2, n + k + 3]));
  };
  const polje = (s0, s1, u0, u1, b, dy) => {
    boja.set(b);
    const n = p.length / 3;
    for (const s of [s0, s1]) for (const u of [u1, u0]) {
      tockaStaze(S, s, u, T);
      p.push(T.x, T.y + dy, T.z);
      c.push(boja.r, boja.g, boja.b);
    }
    i.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  };
  if (od <= 0) for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) polje(-1.5 + r, -0.5 + r, S.w / 2 - k - 1, S.w / 2 - k, (r + k) % 2 ? 0xffffff : 0x1d1d22, 0.13);
  for (const [s, u] of S.turbo) {
    if (s < od || s >= do_) continue;
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) polje(s - 1.8 + a * 0.9, s - 0.9 + a * 0.9, u - 1.9 + b * 0.95, u - 0.95 + b * 0.95, 0xff7a2f, 0.13);
    for (const d of [-1.6, -0.65, 0.3]) for (const str of [-1, 1]) kosa(s + d, u, str);
  }
  if (!i.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(i);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  m.name = 'cesta';
  m.userData.oslobodi = true;
  return m;
}

/** Sve uz stazu od s = od do s = do_. */
function dionica(S, od, do_) {
  const g = new THREE.Group();
  const na = (s, u, dy = 0) => {
    const t = tockaStaze(S, s, u, {});
    t.y += dy;
    return t;
  };
  const dio = (geo, boja, x, y, z, rot = null, roditelj = g) => {
    const m = new THREE.Mesh(geo, typeof boja === 'number' ? lam(boja) : boja);
    m.position.set(x, y, z);
    if (rot) m.rotation.set(...rot, 'YXZ');
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.bezKrosnje = true;
    roditelj.add(m);
    return m;
  };
  const skup = (x, y, z, ry) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.rotation.y = ry;
    g.add(o);
    return o;
  };
  const ploca = (txt, w, h, o, p, ry, dy, opt) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), textBoard(txt, { w, h, ...opt }));
    m.position.set(p.x, p.y + dy, p.z);
    m.rotation.y = ry;
    o.add(m);
    return m;
  };
  const trake = trakeNaPijesku(S, od, do_);
  if (trake) g.add(trake);

  // zastavice uz rub mekog pijeska i niski stupići uz utabanu stazu
  const platno = [lam(0xe8413a, { side: THREE.DoubleSide }), lam(0xffffff, { side: THREE.DoubleSide })];
  const drvo = lam(0x8a5a34);
  for (let s = Math.ceil(od / 18) * 18; s < do_; s += 18) for (const str of [-1, 1]) {
    const t = na(s, 0);
    const q = na(s, str * (S.w / 2 + t.rame + 0.8));
    dio(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 5), drvo, q.x, q.y + 1.1, q.z);
    dio(new THREE.PlaneGeometry(0.95, 0.55), platno[(s / 18) % 2], q.x + Math.cos(q.h) * 0.5 * str, q.y + 2, q.z - Math.sin(q.h) * 0.5 * str, [0, q.h, 0]);
  }
  const guma = lam(0x2b2c30);
  const bijela = lam(0xf4f0e2);
  // strelice i gume s vanjske strane zavoja
  let zadnja = -99;
  for (const p of S.pts) {
    if (p.s < od || p.s >= do_ || Math.abs(p.k) < 0.026 || p.s - zadnja < 15) continue;
    zadnja = p.s;
    const van = -Math.sign(p.k);
    const q = na(p.s, van * (S.w / 2 + p.rame + 2));
    ploca(p.k > 0 ? '◀ ◀' : '▶ ▶', 2.8, 1.4, g, q, p.h + Math.PI, 1.9, { bg: '#ffd23f', color: '#1d1d22', size: 150 });
    dio(new THREE.BoxGeometry(2.95, 1.55, 0.1), 0x4a4038, q.x + Math.sin(p.h) * 0.07, q.y + 1.9, q.z + Math.cos(p.h) * 0.07, [0, p.h, 0]);
    for (const k of [-1, 0, 1]) {
      const w = na(p.s + k * 1.5, van * (S.w / 2 + p.rame + 0.9));
      dio(new THREE.TorusGeometry(0.42, 0.2, 7, 12), k ? guma : bijela, w.x, w.y + 0.2, w.z, [Math.PI / 2, 0, 0]);
    }
  }
  // imena dionica na drvenim pločama
  for (const [s, ime] of DIONICE) {
    if (s < od || s >= do_) continue;
    const q = na(s, -(S.w / 2 + 5));
    ploca(ime.toUpperCase(), 5.6, 1.3, g, q, q.h + Math.PI, 2.9, { bg: '#7a4a24', color: '#ffe9b8', size: 84 });
    dio(new THREE.BoxGeometry(5.9, 1.55, 0.14), 0x5a3418, q.x + Math.sin(q.h) * 0.1, q.y + 2.9, q.z + Math.cos(q.h) * 0.1, [0, q.h, 0]);
    for (const k of [-2.3, 2.3]) dio(new THREE.CylinderGeometry(0.11, 0.13, 3.6, 7), drvo, q.x + Math.cos(q.h) * k + Math.sin(q.h) * 0.2, q.y + 1.3, q.z - Math.sin(q.h) * k + Math.cos(q.h) * 0.2);
  }

  // ---- start: vrata, šatori i publika
  if (od <= 0) {
    const V = na(0, 0);
    const vrata = skup(V.x, V.y, V.z, V.h);
    const sir = S.w / 2 + 11;
    for (const s of [-1, 1]) {
      dio(new THREE.CylinderGeometry(0.4, 0.55, 8.4, 9), 0xc9965a, s * sir, 3.6, 0, null, vrata);
      dio(new THREE.ConeGeometry(0.9, 1.5, 9), 0xe8413a, s * sir, 8.4, 0, null, vrata);
    }
    dio(new THREE.BoxGeometry(sir * 2 + 1, 1.9, 0.4), 0x8a3f10, 0, 6.6, 0, null, vrata);
    for (const s of [-1, 1]) ploca('ZLATNE DINE', 15, 1.7, vrata, { x: 0, y: 0, z: s * 0.22 }, s < 0 ? Math.PI : 0, 6.6, { bg: '#8a3f10', color: '#ffe08a', size: 74 });
    // karavana: šareni šatori s južne strane starta
    [[-34, 0], [-20, 1], [16, 2], [32, 4]].forEach(([s, b]) => {
      const q = na(s, -(S.w / 2 + 17));
      dio(new THREE.ConeGeometry(4.2, 3.2, 8), SARENO[b], q.x, q.y + 3.6, q.z);
      dio(new THREE.CylinderGeometry(3.5, 3.7, 2.2, 8), 0xfff0d6, q.x, q.y + 1, q.z);
      dio(new THREE.SphereGeometry(0.28, 8, 6), 0xffd23f, q.x, q.y + 5.3, q.z);
    });
    for (let r = 0; r < 2; r++) for (let k = 0; k < 12; k++) {
      const q = na(-12 + k * 2, -(S.w / 2 + 12 + r * 1.5));
      const krzno = [0xc48a52, 0x3a2f28, 0xf0e2c8, 0x8a5a32][(k + r) % 4];
      dio(new THREE.SphereGeometry(0.36, 9, 7), SARENO[(k * 3 + r) % 8], q.x, q.y + 0.35 + r * 0.4, q.z);
      dio(new THREE.SphereGeometry(0.29, 9, 7), krzno, q.x, q.y + 0.9 + r * 0.4, q.z);
      for (const s of [-1, 1]) dio(new THREE.ConeGeometry(0.1, 0.25, 5), krzno, q.x + Math.cos(q.h + Math.PI / 2) * 0.17 * s, q.y + 1.2 + r * 0.4, q.z + Math.sin(q.h) * 0.17 * s);
    }
  }
  // ---- Kosti: rebra divovskog zmaja iznad staze i lubanja na kraju
  const kost = lam(0xf1e6cc);
  for (const s of KOSTI) {
    if (s < od || s >= do_) continue;
    const q = na(s, 0);
    const R = S.w / 2 + 7.6;
    const vis = 11 - Math.abs(s - 1172) * 0.04;
    for (const str of [-1, 1]) {
      const tocke = [0, 0.3, 0.55, 0.8, 1].map((t) => {
        const a = t * Math.PI * 0.46;
        const w = na(s + 2.5 * t, str * Math.cos(a) * R);
        const dno = na(s, str * R).y - 1;
        return new THREE.Vector3(w.x, dno + (q.y + vis - dno) * Math.sin(a), w.z);
      });
      dio(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tocke), 14, 0.5, 7), kost, 0, 0, 0);
    }
    const k = na(s + 2.5, 0);
    for (const d of [0, 5, 10, 15]) {
      const w = na(s + 2.5 + d, 0);
      dio(new THREE.SphereGeometry(d ? 0.75 : 1.15, 9, 7), kost, w.x, k.y + vis + 0.2, w.z);
    }
  }
  if (od <= 1252 && do_ > 1252) {
    const q = na(1256, S.w / 2 + 14);
    const l = skup(q.x, q.y + 1.6, q.z, q.h + Math.PI + 0.5);
    dio(new THREE.SphereGeometry(3, 14, 10), kost, 0, 1.2, 0, null, l).scale.set(1, 0.85, 1.1);
    dio(new THREE.CapsuleGeometry(1.5, 3.4, 5, 12), kost, 0, 0, 3.6, [0, Math.PI / 2, 0], l).rotation.set(Math.PI / 2, 0, 0);
    dio(new THREE.SphereGeometry(0.75, 10, 8), 0x3a2f28, -1.35, 1.9, 2, null, l);
    dio(new THREE.SphereGeometry(0.75, 10, 8), 0x3a2f28, 1.35, 1.9, 2, null, l);
    for (const s of [-1, 1]) {
      dio(new THREE.ConeGeometry(0.6, 3.2, 7), kost, s * 1.7, 4, -1.2, [-0.6, 0, -s * 0.4], l);
      for (let k = 0; k < 4; k++) dio(new THREE.ConeGeometry(0.22, 0.8, 5), 0xffffff, s * 1.05, -1.3, 2.8 + k * 0.8, [Math.PI, 0, 0], l);
    }
  }
  // ---- oaza: jezerce preko staze, palme i trska
  if (od <= 1800 && do_ > 1800) {
    const voda = new THREE.Mesh(new THREE.CircleGeometry(OKO.r + 2.5, 36), lam(0x3fb0c8, { transparent: true, opacity: 0.72, depthWrite: false }));
    voda.rotation.x = -Math.PI / 2;
    voda.position.set(OKO.x, 0.4, OKO.z);
    voda.name = 'voda';
    g.add(voda);
    const lisce = lam(0x3f9a4a, { side: THREE.DoubleSide });
    const deblo = lam(0xa87a4a);
    for (let k = 0; k < 22; k++) {
      const a = k * 2.4;
      const r = OKO.r + 5 + ((k * 37) % 23);
      const x = OKO.x + Math.cos(a) * r;
      const z = OKO.z + Math.sin(a) * r;
      if (S.pts.some((p) => Math.hypot(p.x - x, p.z - z) < S.w / 2 + p.rame + 1.5)) continue;
      const y = S.tlo(x, z);
      const h = 5 + (k % 4);
      const nag = 0.12 * Math.sin(k * 5);
      dio(new THREE.CylinderGeometry(0.2, 0.34, h, 7), deblo, x, y + h / 2 - 0.2, z, [nag, a, 0]);
      const vx = x + Math.sin(a) * Math.sin(nag) * h * 0.5;
      const vz = z + Math.cos(a) * Math.sin(nag) * h * 0.5;
      for (let l = 0; l < 7; l++) {
        const b = (l / 7) * Math.PI * 2 + k;
        const list = dio(new THREE.ConeGeometry(0.55, 3.4, 4), lisce, vx + Math.sin(b) * 1.45, y + h - 0.35, vz + Math.cos(b) * 1.45, [Math.PI / 2 + 0.42, b, 0]);
        list.scale.z = 0.22;
      }
      dio(new THREE.SphereGeometry(0.24, 7, 6), 0x7a4a24, vx + 0.25, y + h - 0.35, vz);
    }
  }
  // ---- kaktusi i kamenje po dinama, daleko od vožnje
  const zelena = lam(0x4f9a4c);
  const kamen = lam(0xb98a5c);
  for (let s = od + 9; s < do_; s += 23) {
    const str = Math.sin(s * 1.7) > 0 ? 1 : -1;
    const t = na(s, 0);
    const u = str * (S.w / 2 + t.rame + 4 + (s * 7) % 6);
    const q = na(s, u);
    if (Math.hypot(q.x - OKO.x, q.z - OKO.z) < 30 || (od <= 0 && s < 60) || s > S.L - 60 || S.pts.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < S.w / 2 + p.rame + 3)) continue;
    if (Math.round(s) % 3) {
      const v = 1 + ((s * 3) % 10) / 12;
      dio(new THREE.CapsuleGeometry(0.34 * v, 2 * v, 4, 9), zelena, q.x, q.y + 1.1 * v, q.z);
      for (const k of [-1, 1]) {
        dio(new THREE.CapsuleGeometry(0.2 * v, 0.6 * v, 4, 8), zelena, q.x + k * 0.75 * v, q.y + (1.5 + k * 0.25) * v, q.z);
        dio(new THREE.CapsuleGeometry(0.17 * v, 0.35 * v, 3, 7), zelena, q.x + k * 0.5 * v, q.y + (1.2 + k * 0.25) * v, q.z, [0, 0, Math.PI / 2]);
      }
      dio(new THREE.SphereGeometry(0.2 * v, 7, 5), 0xf07ab0, q.x, q.y + 2.45 * v, q.z);
    } else dio(new THREE.DodecahedronGeometry(1.1 + ((s * 5) % 9) / 9), kamen, q.x, q.y + 0.4, q.z, [s, s * 2, 0]).scale.y = 0.7;
  }
  spojiNepomicno(g);
  return g;
}

/** Pseća sfinga: ležeći pas od pješčenjaka, vidi se s pola staze. */
function sfinga(S) {
  const g = new THREE.Group();
  const m = lam(0xd8ac68);
  const t = lam(0xb98848);
  const plava = lam(0x2f6fb1);
  const dio = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.castShadow = o.receiveShadow = true;
    o.userData.bezKrosnje = true;
    g.add(o);
    return o;
  };
  dio(new THREE.BoxGeometry(12, 3, 28), t, 0, -0.4, 0);
  dio(new THREE.CapsuleGeometry(3.6, 13, 6, 14), m, 0, 4.4, -2.5).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    dio(new THREE.CapsuleGeometry(1.2, 9, 5, 10), m, s * 2.7, 2.2, 8.4).rotation.x = Math.PI / 2;
    dio(new THREE.SphereGeometry(3, 12, 9), m, s * 3.1, 3.6, -8, 0.8, 1, 1.2);
    dio(new THREE.ConeGeometry(1.25, 3.6, 8), m, s * 1.9, 15.4, 3.6);
    dio(new THREE.BoxGeometry(1.1, 6.4, 2.8), plava, s * 3, 9.6, 3.4);
    dio(new THREE.SphereGeometry(0.42, 9, 7), t, s * 1.15, 12.4, 6.45);
  }
  dio(new THREE.CapsuleGeometry(2.6, 3.4, 5, 12), m, 0, 7.6, 3.6);
  dio(new THREE.SphereGeometry(3, 14, 11), m, 0, 11.8, 4, 1, 1, 0.95);
  dio(new THREE.CapsuleGeometry(1.15, 1.6, 5, 10), m, 0, 11, 7.2).rotation.x = Math.PI / 2;
  dio(new THREE.SphereGeometry(0.6, 9, 7), lam(0x4a4038), 0, 11.5, 9.1);
  dio(new THREE.BoxGeometry(6.4, 1, 4), lam(0xffd23f), 0, 14.1, 3.3);
  dio(new THREE.CapsuleGeometry(0.6, 6, 4, 8), m, 4.4, 2, -9).rotation.x = Math.PI / 2;
  g.position.set(SFINGA.x, S.tlo(SFINGA.x, SFINGA.z), SFINGA.z);
  g.rotation.y = SFINGA.ry;
  spojiNepomicno(g);
  return g;
}
function piramida(S, p) {
  const g = new THREE.Group();
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = p.a * (1 - i / n);
    const m = new THREE.Mesh(new THREE.BoxGeometry(a, p.h / n + 0.02, a), lam(i === n - 1 ? 0xffd23f : i % 2 ? 0xd3a660 : 0xe0b872));
    m.position.y = (p.h / n) * (i + 0.5) - 1.5;
    m.castShadow = m.receiveShadow = true;
    m.userData.bezKrosnje = true;
    g.add(m);
  }
  g.position.set(p.x, S.tlo(p.x, p.z), p.z);
  g.rotation.y = 0.6;
  spojiNepomicno(g);
  return g;
}

/** Cijela staza sa svime uz nju (zove sport-igre.js). */
export function dineSvijet(W) {
  const S = staza('buggy');
  const y = TRKALISTE.y;
  for (const k of sudari(S)) {
    const X = TRKALISTE.x + k.x;
    const Z = TRKALISTE.z + k.z;
    W.stalniSudar(Object.assign(k.r ? circleCollider(X, Z, k.r, y + k.h) : boxCollider(X, Z, k.w, k.d, k.ry, y + k.h), { base: y - 3 }));
  }
  const mjesto = (x, z, r, doseg, napravi) => W.mjesto(TRKALISTE.x + x, TRKALISTE.z + z, () => {
    const g = new THREE.Group();
    g.name = 'buggy staza';
    g.position.set(TRKALISTE.x, y, TRKALISTE.z);
    g.add(napravi());
    return g;
  }, { doseg, r });
  const n = 12;
  for (let i = 0; i < n; i++) {
    const od = (S.L / n) * i;
    const do_ = (S.L / n) * (i + 1);
    const sr = tockaStaze(S, (od + do_) / 2, 0, {});
    mjesto(sr.x, sr.z, 125, 330, () => dionica(S, od, do_));
  }
  mjesto(SFINGA.x, SFINGA.z, 16, 600, () => sfinga(S));
  for (const p of PIRAMIDE) mjesto(p.x, p.z, p.a / 2, 600, () => piramida(S, p));
}

// ------------------------------------------------------------------ vozila
/** Šasija od cijevi, ovjes, motor, volan i kotači; svaki buggy preko toga ima svoj oblik. */
function sasija(A, O) {
  const { dio, skupina, kotac, tijelo, volani, mb, tam, crna, siva, krem } = A;
  const y = O.vis;
  const cijev = (a, b, r = 0.045, m = siva) => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const o = dio(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 7), m, 0, 0, 0);
    o.position.copy(A).add(B).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  };
  // dno i zaštitni luk od cijevi
  dio(new THREE.BoxGeometry(1.0, 0.14, 2.0), tam, 0, y, 0);
  for (const s of [-1, 1]) {
    cijev([s * 0.52, y, -0.72], [s * 0.44, O.luk, -0.6]);
    cijev([s * 0.44, O.luk, -0.6], [s * 0.42, O.luk - 0.06, 0.12]);
    cijev([s * 0.42, O.luk - 0.06, 0.12], [s * 0.5, y + 0.16, 0.72]);
    cijev([s * 0.52, y + 0.42, -0.68], [s * 0.5, y + 0.36, 0.5], 0.035);
    // ovjes: ruke do kotača i šarene opruge
    cijev([s * 0.4, y, O.naprijed - 0.1], [s * O.sir, O.rp, O.naprijed], 0.04);
    cijev([s * 0.4, y, -O.natrag + 0.1], [s * O.sir, O.rz, -O.natrag], 0.05);
    cijev([s * 0.42, y + 0.34, O.naprijed - 0.12], [s * (O.sir - 0.12), O.rp + 0.05, O.naprijed], 0.07, mb);
    cijev([s * 0.46, y + 0.42, -O.natrag + 0.12], [s * (O.sir - 0.12), O.rz + 0.05, -O.natrag], 0.08, mb);
  }
  cijev([-0.44, O.luk, -0.6], [0.44, O.luk, -0.6]);
  cijev([-0.42, O.luk - 0.06, 0.12], [0.42, O.luk - 0.06, 0.12]);
  dio(new THREE.BoxGeometry(0.72, 0.6, 0.12), crna, 0, y + 0.42, -0.62, [-0.15, 0, 0]); // naslon
  // motor straga i dva auspuha
  dio(new THREE.BoxGeometry(0.62, 0.4, 0.5), siva, 0, y + 0.28, -1.02);
  for (const s of [-1, 1]) dio(new THREE.CylinderGeometry(0.06, 0.08, 0.6, 8), siva, s * 0.24, y + 0.42, -1.36, [Math.PI / 2 - 0.45, 0, 0]);
  // zastavica na dugoj antenici: vidi se i iza dine
  cijev([-0.42, y + 0.3, -0.95], [-0.46, O.luk + 1, -1.1], 0.018, krem);
  dio(new THREE.BoxGeometry(0.03, 0.24, 0.42), mb, -0.46, O.luk + 0.9, -1.32);
  const v = skupina(tijelo, 0, y + 0.52, 0.42);
  dio(new THREE.TorusGeometry(0.2, 0.035, 8, 18), crna, 0, 0, 0, [-0.7, 0, 0], v);
  v.userData.volan = 1;
  volani.push(v);
  for (const s of [-1, 1]) {
    const p = skupina(tijelo, s * O.sir, O.rp, O.naprijed);
    p.userData.volan = 0.5;
    p.userData.okomito = true;
    volani.push(p);
    kotac(p, 0, 0, 0, O.rp, 0.32);
    kotac(tijelo, s * (O.sir + 0.04), O.rz, -O.natrag, O.rz, 0.46);
  }
  const svjetla = (z, h, r = 0.13) => {
    for (const s of [-1, 1]) dio(new THREE.SphereGeometry(r, 10, 8), krem, s * 0.27, h, z);
  };
  const plamen = [-0.25, 0.25].map((x) => [x, 1.1, -1.75]);
  return { y, cijev, svjetla, kraj: { sjedalo: { y: y + 0.18, z: -0.3 }, plamen, mjehur: 1.9 } };
}

/** Izgled po id-ju iz garaže (vozila-podaci.js). Gradi u `A`, kao i ostala vozila u vozila-modeli.js. */
export const buggy = {
  skarabej(A) {
    const { dio, mb, crna } = A;
    const { y, svjetla, kraj } = sasija(A, { sir: 0.88, naprijed: 0.98, natrag: 0.92, rp: 0.42, rz: 0.52, vis: 0.48, luk: 1.72 });
    // skarabej: okrugao oklop s crtom po sredini i mali rog
    dio(new THREE.SphereGeometry(0.62, 14, 10), mb, 0, y + 0.12, 0.86).scale.set(1, 0.72, 1.05);
    dio(new THREE.SphereGeometry(0.6, 14, 10), mb, 0, y + 0.3, -1.12).scale.set(1.1, 0.8, 0.8);
    dio(new THREE.BoxGeometry(0.05, 0.05, 1.0), crna, 0, y + 0.74, -1.12, [0.1, 0, 0]);
    dio(new THREE.ConeGeometry(0.11, 0.55, 8), crna, 0, y + 0.5, 1.5, [0.7, 0, 0]);
    svjetla(1.36, y + 0.3, 0.12);
    return kraj;
  },
  lisica(A) {
    const { dio, mb, crna, krem } = A;
    const { y, svjetla, kraj } = sasija(A, { sir: 0.78, naprijed: 0.92, natrag: 0.86, rp: 0.36, rz: 0.47, vis: 0.42, luk: 1.62 });
    // šiljata njuška, velike uši i kitnjast rep
    dio(new THREE.ConeGeometry(0.44, 1.25, 10), mb, 0, y + 0.2, 1.2, [Math.PI / 2, 0, 0]).scale.set(1.05, 1, 0.62);
    dio(new THREE.SphereGeometry(0.1, 9, 7), crna, 0, y + 0.2, 1.84);
    for (const s of [-1, 1]) {
      dio(new THREE.ConeGeometry(0.17, 0.5, 6), mb, s * 0.27, y + 0.66, 0.78, [-0.2, 0, -s * 0.25]);
      dio(new THREE.ConeGeometry(0.09, 0.32, 6), krem, s * 0.27, y + 0.64, 0.84, [-0.2, 0, -s * 0.25]);
    }
    dio(new THREE.CapsuleGeometry(0.17, 0.5, 5, 10), mb, 0, y + 0.72, -1.5, [-0.7, 0, 0]);
    dio(new THREE.SphereGeometry(0.17, 9, 7), krem, 0, y + 0.98, -1.74);
    svjetla(1.12, y + 0.42, 0.1);
    return kraj;
  },
  skakac(A) {
    const { dio, mb, tam, crna, krem } = A;
    const { y, cijev, kraj } = sasija(A, { sir: 0.98, naprijed: 1.12, natrag: 1.05, rp: 0.5, rz: 0.54, vis: 0.78, luk: 2.02 });
    // dugi ticali, oči sa strane i skakavčeve noge preko stražnjih kotača
    dio(new THREE.CapsuleGeometry(0.34, 0.7, 5, 12), mb, 0, y + 0.26, 1.02, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.2, 11, 9), krem, s * 0.32, y + 0.5, 1.28);
      dio(new THREE.SphereGeometry(0.1, 9, 7), crna, s * 0.38, y + 0.54, 1.42);
      cijev([s * 0.16, y + 0.55, 1.2], [s * 0.4, y + 1.2, 1.75], 0.022, crna);
      dio(new THREE.SphereGeometry(0.06, 7, 6), mb, s * 0.4, y + 1.2, 1.75);
      cijev([s * 0.6, y + 0.2, -0.4], [s * 0.78, y + 1.05, -1.0], 0.09, mb);
      cijev([s * 0.78, y + 1.05, -1.0], [s * 0.84, y + 0.15, -1.7], 0.05, tam);
    }
    return kraj;
  },
  deva(A) {
    const { dio, mb, tam, siva, krem } = A;
    const { y, cijev, svjetla, kraj } = sasija(A, { sir: 1.02, naprijed: 1.18, natrag: 1.1, rp: 0.56, rz: 0.62, vis: 0.6, luk: 1.95 });
    // dvije grbe na krovu, bisage i široki branik
    dio(new THREE.BoxGeometry(0.96, 0.5, 0.86), mb, 0, y + 0.26, 1.04);
    dio(new THREE.BoxGeometry(1.5, 0.2, 0.16), siva, 0, y - 0.02, 1.62);
    for (const z of [-0.5, 0.06]) dio(new THREE.SphereGeometry(0.4, 12, 9), mb, 0, 1.97, z).scale.set(1.15, 0.8, 0.72);
    for (const s of [-1, 1]) {
      dio(new THREE.BoxGeometry(0.22, 0.42, 0.7), tam, s * 0.7, y + 0.34, -0.2);
      dio(new THREE.BoxGeometry(0.24, 0.1, 0.74), krem, s * 0.7, y + 0.58, -0.2);
      cijev([s * 0.36, y + 0.5, 1.2], [s * 0.36, y + 0.05, 1.7], 0.05);
    }
    svjetla(1.48, y + 0.32, 0.15);
    return kraj;
  },
};
