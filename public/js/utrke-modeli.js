// Izgled trkališta i vozila (podaci: utrke-staze.js). Trkalište se gradi tek kad mu se pas približi,
// a sve što se ne miče spojeno je u nekoliko mreža po stazi, da mobitel ne crta tisuće dijelova.
import * as THREE from 'three';
import { TRKALISTE, staza, tockaStaze, NASIP } from './utrke-staze.js';
import { VOZILA } from './utrke-pravila.js';
import { circleCollider, boxCollider } from './physics.js';
import { textBoard } from './papuk.js';
import { spojiNepomicno } from './spoji.js';
import { vozilo } from './cuda-modeli.js';

const lam = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const BOJE_VOZILA = [0xe8413a, 0x2f7fe0, 0xf2b632, 0x3fae5a, 0x9a5fd0, 0xff8a3d, 0x2fb8b0, 0xf07ab0];
const P = {};

// ------------------------------------------------------------------ trake duž staze
/** Skuplja četverokute s bojom po vrhu; na kraju je to jedna mreža. */
class Traka {
  constructor() {
    this.p = [];
    this.c = [];
    this.i = [];
  }
  /** a, b: lijevi i desni rub na početku; c, d: isto na kraju odsječka. */
  cetvorka(a, b, c, d, boja) {
    const n = this.p.length / 3;
    for (const v of [a, b, c, d]) {
      this.p.push(...v);
      this.c.push(boja.r, boja.g, boja.b);
    }
    this.i.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
  }
  mreza(sjena = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    m.receiveShadow = true;
    m.castShadow = sjena;
    m.name = 'cesta';
    m.userData.oslobodi = true;
    return m;
  }
}

function crtajStazu(S) {
  const g = new THREE.Group();
  const cesta = new Traka();
  const zid = new Traka();
  const B = (h) => new THREE.Color(h);
  const asfalt = B(S.boja);
  const tamni = asfalt.clone().multiplyScalar(0.92);
  const crta = B(S.id === 'motor' ? 0xc79a66 : 0xf4f0e2);
  const trava = B(0x79ad4c);
  const zemlja = B(0x8f7349);
  const beton = B(0xc9c4b8);
  const [r1, r2] = S.rubnik.map(B);
  const ograda = S.id === 'motor' ? [B(0xe0b63c), B(0x4a4038)] : S.id === 'auto' ? [B(0xe8413a), B(0xffffff)] : [B(0x2f7fc1), B(0xffffff)];
  // u zavoju i na brijegu gušće, na ravnom rjeđe
  const rezovi = [];
  for (let s = 0; s < S.L - 0.8;) {
    rezovi.push(s);
    const t = tockaStaze(S, s + 1, 0, P);
    s += Math.abs(t.k) > 0.02 || Math.abs(t.nagib) > 0.03 ? 1 : 2;
  }
  rezovi.push(S.L);
  const tocka = (s, u, dy = 0) => {
    tockaStaze(S, s, u, P);
    return [P.x, P.y + dy, P.z];
  };
  const w = S.w / 2;
  for (let n = 0; n < rezovi.length - 1; n++) {
    const a = rezovi[n];
    const b = rezovi[n + 1];
    const A = { ...tockaStaze(S, a, 0, P) };
    const Bb = { ...tockaStaze(S, b, 0, P) };
    const i = Math.floor(a / 2);
    const red = (u1, u2, boja, dy = 0, gdje = cesta) => gdje.cetvorka(tocka(a, u1, dy), tocka(a, u2, dy), tocka(b, u1, dy), tocka(b, u2, dy), boja);
    red(w, -w, i % 2 ? asfalt : tamni, 0.06);
    if (S.id === 'motor') for (const u of [-1.6, 0.2, 1.9]) red(u + 0.22, u - 0.22, tamni.clone().multiplyScalar(0.82), 0.075);
    else if (i % 4 < 2) red(0.1, -0.1, crta, 0.075);
    for (const s of [1, -1]) {
      const vani = (t) => w + t.rame;
      const rb = i % 2 ? r1 : r2;
      if (s > 0) red(w + 0.55, w, rb, 0.085);
      else red(-w, -w - 0.55, rb, 0.085);
      // bankina: na ravnom je to prava trava, na brijegu i mostu je crtamo
      if (A.y > 0.02 || Bb.y > 0.02) {
        const boja = A.most ? beton : trava;
        const v = [tocka(a, s * (w + 0.5), 0.03), tocka(a, s * vani(A), 0.03), tocka(b, s * (w + 0.5), 0.03), tocka(b, s * vani(Bb), 0.03)];
        cesta.cetvorka(s > 0 ? v[1] : v[0], s > 0 ? v[0] : v[1], s > 0 ? v[3] : v[2], s > 0 ? v[2] : v[3], boja);
        const pt = S.pts[Math.floor(a / S.korak) % S.N];
        if (!pt.most) {
          // nasip do ravnog tla
          const dno = (t, q) => {
            const [x, , z] = tocka(q, s * (vani(t) + t.y * NASIP));
            return [x, -0.15, z];
          };
          const n4 = [tocka(a, s * vani(A), 0.03), dno(A, a), tocka(b, s * vani(Bb), 0.03), dno(Bb, b)];
          cesta.cetvorka(s > 0 ? n4[1] : n4[0], s > 0 ? n4[0] : n4[1], s > 0 ? n4[3] : n4[2], s > 0 ? n4[2] : n4[3], S.id === 'motor' ? zemlja : trava.clone().multiplyScalar(0.93));
        } else {
          zid.cetvorka(tocka(a, s * vani(A), 0.05), tocka(a, s * vani(A), -0.7), tocka(b, s * vani(Bb), 0.05), tocka(b, s * vani(Bb), -0.7), beton);
        }
      }
      // niska šarena ograda od spužve
      const og = ograda[Math.floor(a / 3) % 2];
      const O = (q, t, du, y) => tocka(q, s * (vani(t) + du), y);
      zid.cetvorka(O(a, A, 0, 0.42), O(a, A, 0, -0.05), O(b, Bb, 0, 0.42), O(b, Bb, 0, -0.05), og);
      zid.cetvorka(O(a, A, 0.3, 0.42), O(a, A, 0.3, -0.05), O(b, Bb, 0.3, 0.42), O(b, Bb, 0.3, -0.05), og);
      zid.cetvorka(O(a, A, 0, 0.42), O(a, A, 0.3, 0.42), O(b, Bb, 0, 0.42), O(b, Bb, 0.3, 0.42), og);
    }
    const pt = S.pts[Math.floor(a / S.korak) % S.N];
    if (pt.most) zid.cetvorka(tocka(a, w + A.rame, -0.7), tocka(a, -w - A.rame, -0.7), tocka(b, w + Bb.rame, -0.7), tocka(b, -w - Bb.rame, -0.7), beton);
  }
  // crta cilja: šahovnica
  const bijela = B(0xffffff);
  const crna = B(0x1d1d22);
  const polja = Math.round(S.w);
  for (let r = 0; r < 3; r++) for (let k = 0; k < polja; k++) {
    const u1 = w - (k * S.w) / polja;
    const u2 = w - ((k + 1) * S.w) / polja;
    const s = -1.5 + r;
    cesta.cetvorka(tocka(s, u1, 0.09), tocka(s, u2, 0.09), tocka(s + 1, u1, 0.09), tocka(s + 1, u2, 0.09), (r + k) % 2 ? bijela : crna);
  }
  // mjesta na startu
  for (let i = 0; i < 8; i++) {
    const s = -5 - i * (S.id === 'auto' ? 4 : 3) + 1.3;
    const u = (i % 2 ? -1 : 1) * S.w * 0.22;
    cesta.cetvorka(tocka(s, u + 1, 0.085), tocka(s, u - 1, 0.085), tocka(s + 0.16, u + 1, 0.085), tocka(s + 0.16, u - 1, 0.085), bijela);
  }
  // ploče za turbo: tri strelice
  const zuta = B(0xffd23f);
  const nar = B(0xff7a2f);
  for (const [s, u] of S.turbo) {
    cesta.cetvorka(tocka(s - 1.6, u + 1.7, 0.095), tocka(s - 1.6, u - 1.7, 0.095), tocka(s + 1.6, u + 1.7, 0.095), tocka(s + 1.6, u - 1.7, 0.095), nar);
    for (const d of [-1.3, -0.3, 0.7]) for (const t of [1, -1]) {
      cesta.cetvorka(tocka(s + d, u + t * 1.4, 0.11), tocka(s + d + 0.7, u, 0.11), tocka(s + d + 0.4, u + t * 1.4, 0.11), tocka(s + d + 1.1, u, 0.11), zuta);
    }
  }
  g.add(cesta.mreza(), zid.mreza());
  return g;
}

const stranaTribine = (S) => (S.id === 'bicikl' ? 1 : -1);
function mjestoTribine(S) {
  const s = stranaTribine(S);
  const t = tockaStaze(S, S.id === 'auto' ? -16 : 14, s * (S.w / 2 + 9.5), {});
  return { ...t, ry: t.h - (s * Math.PI) / 2 };
}
/** Gdje je pult duž staze: kraj brda kod Brdske petlje nema mjesta uz sam start. */
const pultS = (S) => (S.id === 'bicikl' ? 26 : -4);
/** Pult za prijavu s druge strane starta, leđima okrenut stazi; pas stane ispred njega (prijava). */
export function pult(S) {
  const s = -stranaTribine(S);
  const t = tockaStaze(S, pultS(S), s * (S.w / 2 + 7), {});
  const p = tockaStaze(S, pultS(S), s * (S.w / 2 + 9), {});
  return { x: t.x, z: t.z, ry: t.h + (s * Math.PI) / 2, prijava: { x: p.x, z: p.z } };
}
/** Stupovi mosta, dalje od donje ceste. */
function stupovi(S) {
  const out = [];
  let zadnji = -99;
  for (const p of S.pts) {
    if (!p.most || p.s - zadnji < 7) continue;
    for (const s of [-1, 1]) {
      const q = tockaStaze(S, p.s, s * (S.w / 2 + p.rame - 0.3), {});
      if (S.pts.some((t) => !t.most && t.y < 1 && Math.hypot(t.x - q.x, t.z - q.z) < S.w / 2 + 1.6)) continue;
      zadnji = p.s;
      out.push({ x: q.x, z: q.z, h: p.y - 0.6 });
    }
  }
  return out;
}

/** Što stoji uz stazu: startna vrata, tribina, strelice u zavojima, stupovi mosta i zastavice. */
function ukrasi(S) {
  const g = new THREE.Group();
  const w = S.w / 2;
  const na = (s, u, dy = 0) => {
    const t = tockaStaze(S, s, u, {});
    return { x: t.x, y: t.y + dy, z: t.z, h: t.h, rame: t.rame, y0: t.y };
  };
  const dio = (geo, boja, x, y, z, ry = 0, roditelj = g) => {
    const m = new THREE.Mesh(geo, typeof boja === 'number' ? lam(boja) : boja);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    roditelj.add(m);
    return m;
  };
  // startna vrata
  const V = na(0, 0);
  const sir = S.w + 9.6;
  const vrata = new THREE.Group();
  vrata.position.set(V.x, 0, V.z);
  vrata.rotation.y = V.h;
  for (const s of [-1, 1]) {
    dio(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 10), 0xf4f0e2, (s * sir) / 2 + s * 0.6, 3.1, 0, 0, vrata);
    dio(new THREE.SphereGeometry(0.42, 12, 9), BOJE_VOZILA[2], (s * sir) / 2 + s * 0.6, 6.4, 0, 0, vrata).userData.bezKrosnje = true;
  }
  dio(new THREE.BoxGeometry(sir + 1.4, 1.5, 0.3), S.id === 'motor' ? 0xc4661f : S.id === 'auto' ? 0xd0302a : 0x2f6fb1, 0, 5.4, 0, 0, vrata);
  g.add(vrata);
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.3), textBoard(S.ime.toUpperCase(), { w: 11, h: 1.3, bg: S.id === 'motor' ? '#8a3f10' : S.id === 'auto' ? '#a3201b' : '#1f4f86', size: 60 }));
    m.position.set(V.x + Math.sin(V.h) * 0.17 * s, 5.4, V.z + Math.cos(V.h) * 0.17 * s);
    m.rotation.y = V.h + (s < 0 ? Math.PI : 0);
    g.add(m);
  }
  // strelice s vanjske strane oštrih zavoja
  let zadnja = -99;
  for (const p of S.pts) {
    if (Math.abs(p.k) < 0.045 || p.s - zadnja < 9 || p.most) continue;
    zadnja = p.s;
    const van = -Math.sign(p.k);
    const q = na(p.s, van * (w + p.rame + 1.1));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), textBoard(p.k > 0 ? '◀ ◀' : '▶ ▶', { w: 2, h: 1, bg: '#ffd23f', color: '#1d1d22', size: 150 }));
    // ploča gleda prema onome tko dolazi
    m.position.set(q.x, q.y + 1.15, q.z);
    m.rotation.y = p.h + Math.PI;
    g.add(m);
    dio(new THREE.BoxGeometry(2.1, 1.1, 0.08), 0x4a4038, q.x + Math.sin(p.h) * 0.06, q.y + 1.15, q.z + Math.cos(p.h) * 0.06, p.h);
    dio(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 6), 0x4a4038, q.x + Math.sin(p.h) * 0.1, q.y + 0.1, q.z + Math.cos(p.h) * 0.1);
  }
  for (const m of stupovi(S)) dio(new THREE.CylinderGeometry(0.4, 0.5, m.h, 10), 0xb9b3a6, m.x, m.h / 2, m.z);
  // pult za prijavu s natpisom
  const Q = pult(S);
  const pl = new THREE.Group();
  pl.position.set(Q.x, 0, Q.z);
  pl.rotation.y = Q.ry;
  const boja = S.id === 'motor' ? 0xc4661f : S.id === 'auto' ? 0xd0302a : 0x2f6fb1;
  dio(new THREE.BoxGeometry(3.2, 1.05, 0.8), 0xf4f0e2, 0, 0.52, 0, 0, pl);
  dio(new THREE.BoxGeometry(3.4, 0.12, 1), boja, 0, 1.1, 0, 0, pl);
  for (const s of [-1, 1]) dio(new THREE.CylinderGeometry(0.07, 0.07, 3, 8), 0x6b5a4a, s * 1.55, 1.5, -0.3, 0, pl);
  dio(new THREE.BoxGeometry(3.6, 0.95, 0.12), boja, 0, 2.6, -0.3, 0, pl);
  g.add(pl);
  const natpis = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.8), textBoard(`${VOZILA[S.id].icon} PRIJAVA`, { w: 3.4, h: 0.8, bg: `#${boja.toString(16).padStart(6, '0')}`, size: 80 }));
  natpis.position.set(Q.x - Math.sin(Q.ry) * 0.23, 2.6, Q.z - Math.cos(Q.ry) * 0.23);
  natpis.rotation.y = Q.ry;
  g.add(natpis);
  // tribina uz startnu ravninu
  const strana = stranaTribine(S);
  const T0 = mjestoTribine(S);
  const tr = new THREE.Group();
  tr.position.set(T0.x, 0, T0.z);
  tr.rotation.y = T0.ry;
  for (let r = 0; r < 3; r++) {
    dio(new THREE.BoxGeometry(14, 0.5 + r * 0.5, 1.1), r % 2 ? 0xd9b98a : 0xc9a470, 0, (0.5 + r * 0.5) / 2, -r * 1.1, 0, tr);
    for (let k = 0; k < 9; k++) if ((k * 7 + r * 5) % 4) {
      // publika: šarene pseće glave s ušima
      const boja = [0xc48a52, 0x3a2f28, 0xf0e2c8, 0x8a5a32][(k + r) % 4];
      const x = -5.8 + k * 1.45;
      const y = 0.5 + r * 0.5;
      dio(new THREE.SphereGeometry(0.34, 10, 8), BOJE_VOZILA[(k * 3 + r) % 8], x, y + 0.26, -r * 1.1, 0, tr).userData.bezKrosnje = true;
      dio(new THREE.SphereGeometry(0.27, 10, 8), boja, x, y + 0.76, -r * 1.1 + 0.05, 0, tr).userData.bezKrosnje = true;
      dio(new THREE.SphereGeometry(0.13, 8, 6), boja, x, y + 0.7, -r * 1.1 + 0.3, 0, tr).userData.bezKrosnje = true;
      for (const s of [-1, 1]) dio(new THREE.ConeGeometry(0.1, 0.24, 6), boja, x + s * 0.17, y + 1.04, -r * 1.1, 0, tr);
    }
  }
  g.add(tr);
  // zastavice uz startnu ravninu (osim ispred pulta)
  for (let i = 0; i < 8; i++) {
    const s = -26 + i * 7;
    if (Math.abs(s - pultS(S)) < 4) continue;
    const q = na(s, -strana * (w + 4.5 + 1.2));
    dio(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 6), 0xf4f0e2, q.x, 1.7, q.z);
    dio(new THREE.BoxGeometry(0.05, 0.7, 1.1), BOJE_VOZILA[i % 8], q.x + Math.sin(q.h) * 0.58, 3, q.z + Math.cos(q.h) * 0.58, q.h);
  }
  spojiNepomicno(g);
  return g;
}

/** Ono kroz što pas ne prolazi: stupovi vrata i mosta, tribina i pult za prijavu (lokalno). */
function sudari(S) {
  const out = [];
  for (const s of [-1, 1]) {
    const t = tockaStaze(S, 0, s * ((S.w + 9.6) / 2 + 0.6), {});
    out.push({ x: t.x, z: t.z, r: 0.35, h: 6 });
  }
  const t = mjestoTribine(S);
  out.push({ x: t.x - Math.sin(t.ry) * 1.1, z: t.z - Math.cos(t.ry) * 1.1, w: 14, d: 3.3, ry: t.ry, h: 1.5 });
  const q = pult(S);
  out.push({ x: q.x, z: q.z, w: 3.2, d: 1, ry: q.ry, h: 3 });
  for (const m of stupovi(S)) out.push({ x: m.x, z: m.z, r: 0.55, h: m.h });
  return out;
}

// ------------------------------------------------------------------ kutije, sapunice, loptice
function slikaKutije() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  const b = c.createLinearGradient(0, 0, 128, 128);
  ['#ff7ac8', '#ffd23f', '#4ad6a0', '#4aa8ff'].forEach((x, i) => b.addColorStop(i / 3, x));
  c.fillStyle = b;
  c.fillRect(0, 0, 128, 128);
  c.strokeStyle = '#ffffff';
  c.lineWidth = 10;
  c.strokeRect(5, 5, 118, 118);
  c.fillStyle = '#ffffff';
  // šapa umjesto upitnika
  for (const [x, y, r] of [[64, 80, 22], [36, 56, 11], [54, 38, 11], [76, 38, 11], [94, 56, 11]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Sve što se na stazi pojavljuje i nestaje. osvjezi(utrka, t) ga namjesti prema stanju utrke. */
export function napraviStvari() {
  const g = new THREE.Group();
  g.name = 'stvari';
  g.userData.razmakIgnore = true;
  const mk = new THREE.MeshLambertMaterial({ map: slikaKutije(), emissive: 0x333333 });
  const kutije = new THREE.InstancedMesh(new THREE.BoxGeometry(1.25, 1.25, 1.25), mk, 32);
  kutije.frustumCulled = false;
  kutije.count = 0;
  g.add(kutije);
  const skup = (napravi) => {
    const l = [];
    return (n) => {
      while (l.length < n) {
        const o = napravi();
        g.add(o);
        l.push(o);
      }
      l.forEach((o, i) => (o.visible = i < n));
      return l;
    };
  };
  const sapun = skup(() => {
    const o = new THREE.Group();
    const lokva = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.05, 20), lam(0xa8e4ff, { transparent: true, opacity: 0.85 }));
    lokva.position.y = 0.09;
    const kocka = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.5), lam(0xff9ad5));
    kocka.position.y = 0.28;
    o.add(lokva, kocka);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.05, 8, 6), lam(0xffffff, { transparent: true, opacity: 0.85 }));
      m.position.set(Math.cos(i) * 0.75, 0.16, Math.sin(i * 1.05) * 0.75);
      m.userData.bezKrosnje = true;
      o.add(m);
    }
    return o;
  });
  const lopta = skup(() => {
    const o = new THREE.Group();
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), lam(0xd4f04a, { emissive: 0x2a3000 }));
    m.userData.bezKrosnje = true;
    const sav = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 6, 24), lam(0xffffff));
    o.add(m, sav);
    return o;
  });
  const M = new THREE.Matrix4();
  const R = new THREE.Euler();
  const Kv = new THREE.Quaternion();
  const J = new THREE.Vector3();
  const V = new THREE.Vector3();
  return {
    g,
    osvjezi(U, t) {
      g.visible = !!U;
      if (!U) return;
      let n = 0;
      U.kutije.forEach((k, i) => {
        const od = U.t - k.od;
        if (od < 4) return;
        tockaStaze(U.S, k.s, k.u, P);
        Kv.setFromEuler(R.set(0.5, t * 1.4 + i, 0.4));
        kutije.setMatrixAt(n++, M.compose(V.set(P.x, P.y + 1.15 + Math.sin(t * 2 + i) * 0.12, P.z), Kv, J.setScalar(Math.min(1, (od - 4) * 3 + 0.05))));
      });
      kutije.count = n;
      kutije.instanceMatrix.needsUpdate = true;
      const s = sapun(U.zamke.length);
      U.zamke.forEach((z, i) => {
        tockaStaze(U.S, z.s, z.u, P);
        s[i].position.set(P.x, P.y, P.z);
      });
      const l = lopta(U.lopte.length);
      U.lopte.forEach((z, i) => {
        tockaStaze(U.S, z.s, z.u, P);
        l[i].position.set(P.x, P.y + 0.55, P.z);
        l[i].rotation.set(z.t * 18, P.h, 0, 'YXZ');
      });
    },
    dispose() {
      g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      mk.map.dispose();
      g.removeFromParent();
    },
  };
}

// ------------------------------------------------------------------ vozila
/** Vozilo okrenuto prema +z, kotači na y = 0. userData: sjedalo, osvjezi(dt, b) i pokazi(b). */
export function napraviVozilo(vrsta, boja) {
  const root = new THREE.Group();
  const tijelo = new THREE.Group(); // naginje se u zavoju
  root.add(tijelo);
  const kotaci = [];
  const volani = [];
  const crna = lam(0x24262b);
  const siva = lam(0xaeb4bb);
  const mb = lam(boja);
  const tam = lam(new THREE.Color(boja).multiplyScalar(0.62).getHex());
  const krem = lam(0xfff0d6);
  const dio = (geo, m, x, y, z, rot = null, p = tijelo) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    if (rot) o.rotation.set(...rot);
    o.castShadow = true;
    o.userData.bezKrosnje = true;
    p.add(o);
    return o;
  };
  const skupina = (p, x, y, z) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.userData.giba = true;
    p.add(o);
    return o;
  };
  const kotac = (p, x, y, z, r, sir, zbice) => {
    const k = skupina(p, x, y, z);
    k.userData.r = r;
    if (zbice) {
      dio(new THREE.TorusGeometry(r - 0.03, 0.04, 8, 28), crna, 0, 0, 0, [0, Math.PI / 2, 0], k);
      for (let i = 0; i < 5; i++) dio(new THREE.BoxGeometry(0.015, r * 1.9, 0.015), siva, 0, 0, 0, [(i * Math.PI) / 5, 0, 0], k);
      dio(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8), siva, 0, 0, 0, [0, 0, Math.PI / 2], k);
    } else {
      dio(new THREE.CylinderGeometry(r, r, sir, 18), crna, 0, 0, 0, [0, 0, Math.PI / 2], k);
      dio(new THREE.CylinderGeometry(r * 0.55, r * 0.55, sir + 0.03, 12), krem, 0, 0, 0, [0, 0, Math.PI / 2], k);
      for (let i = 0; i < 3; i++) dio(new THREE.BoxGeometry(sir + 0.05, r * 1, r * 0.16), mb, 0, 0, 0, [(i * Math.PI) / 3, 0, 0], k);
    }
    spojiNepomicno(k);
    kotaci.push(k);
    return k;
  };
  let sjedalo;
  let pedale = null;
  if (vrsta === 'auto') {
    sjedalo = { y: 0.34, z: -0.28 };
    dio(new THREE.BoxGeometry(1.15, 0.2, 2.1), tam, 0, 0.3, 0);
    dio(new THREE.CapsuleGeometry(0.42, 0.7, 6, 14), mb, 0, 0.42, 0.95, [Math.PI / 2, 0, 0]).scale.set(1.15, 1, 0.62);
    // njuška sprijeda: nos i dva oka, uši na vrhu
    dio(new THREE.SphereGeometry(0.13, 12, 9), crna, 0, 0.5, 1.72);
    for (const s of [-1, 1]) {
      dio(new THREE.SphereGeometry(0.12, 12, 9), krem, s * 0.2, 0.66, 1.3);
      dio(new THREE.SphereGeometry(0.06, 8, 6), crna, s * 0.2, 0.7, 1.39);
      dio(new THREE.CapsuleGeometry(0.24, 1.1, 5, 12), mb, s * 0.68, 0.42, -0.15, [Math.PI / 2, 0, 0]);
      dio(new THREE.SphereGeometry(0.15, 10, 8), tam, s * 0.36, 0.72, 0.98).scale.set(0.6, 1, 0.35);
      dio(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 8), siva, s * 0.25, 0.55, -1.2, [Math.PI / 2 - 0.3, 0, 0]);
      dio(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), crna, s * 0.45, 0.8, -1.0);
    }
    dio(new THREE.BoxGeometry(1.0, 0.62, 0.16), tam, 0, 0.66, -0.74, [-0.2, 0, 0]);
    dio(new THREE.BoxGeometry(1.5, 0.07, 0.36), mb, 0, 1.06, -1.05);
    const v = skupina(tijelo, 0, 0.78, 0.36);
    dio(new THREE.TorusGeometry(0.19, 0.035, 8, 18), crna, 0, 0, 0, [-0.7, 0, 0], v);
    v.userData.volan = 1;
    volani.push(v);
    for (const s of [-1, 1]) {
      const p = skupina(tijelo, s * 0.78, 0.3, 0.82);
      p.userData.volan = 0.5;
      p.userData.okomito = true;
      volani.push(p);
      kotac(p, 0, 0, 0, 0.3, 0.3);
      kotac(tijelo, s * 0.8, 0.35, -0.82, 0.35, 0.38);
    }
  } else if (vrsta === 'motor') {
    sjedalo = { y: 0.62, z: -0.28 };
    const prednji = skupina(tijelo, 0, 0.42, 0.78);
    prednji.userData.volan = 0.4;
    prednji.userData.okomito = true;
    volani.push(prednji);
    kotac(prednji, 0, 0, 0, 0.42, 0.18);
    kotac(tijelo, 0, 0.42, -0.78, 0.42, 0.24);
    for (const s of [-1, 1]) {
      dio(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 7), siva, s * 0.14, 0.42, -0.12, [-0.35, 0, 0], prednji);
      dio(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 7), crna, s * 0.4, 0.88, -0.3, [0, 0, Math.PI / 2], prednji);
      dio(new THREE.BoxGeometry(0.05, 0.07, 0.8), siva, s * 0.17, 0.46, -0.5);
    }
    dio(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 7), siva, 0, 0.88, -0.3, [0, 0, Math.PI / 2], prednji);
    dio(new THREE.BoxGeometry(0.26, 0.05, 0.7), mb, 0, 0.5, 0.02, [0.12, 0, 0], prednji); // blatobran
    dio(new THREE.BoxGeometry(0.3, 0.34, 0.05), krem, 0, 0.78, 0, [-0.3, 0, 0], prednji);
    dio(new THREE.BoxGeometry(0.3, 0.36, 0.5), siva, 0, 0.5, 0.02);
    dio(new THREE.CapsuleGeometry(0.2, 0.36, 5, 12), mb, 0, 0.86, 0.22, [Math.PI / 2 - 0.25, 0, 0]);
    dio(new THREE.BoxGeometry(0.34, 0.14, 0.95), crna, 0, 0.78, -0.42);
    dio(new THREE.BoxGeometry(0.28, 0.05, 0.6), mb, 0, 0.86, -1.05, [0.25, 0, 0]);
    dio(new THREE.CylinderGeometry(0.07, 0.05, 0.9, 8), siva, 0.24, 0.52, -0.6, [Math.PI / 2 - 0.2, 0, 0]);
  } else {
    sjedalo = { y: 0.66, z: -0.3 };
    const prednji = skupina(tijelo, 0, 0.42, 0.66);
    prednji.userData.volan = 0.45;
    prednji.userData.okomito = true;
    volani.push(prednji);
    kotac(prednji, 0, 0, 0, 0.42, 0, true);
    kotac(tijelo, 0, 0.42, -0.62, 0.42, 0, true);
    const cijev = (a, b, r = 0.035, m = mb, p = tijelo) => {
      const A = new THREE.Vector3(...a);
      const Bv = new THREE.Vector3(...b);
      const o = dio(new THREE.CylinderGeometry(r, r, A.distanceTo(Bv), 7), m, 0, 0, 0, null, p);
      o.position.copy(A).add(Bv).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), Bv.sub(A).normalize());
    };
    cijev([0, 0.42, -0.62], [0, 0.4, -0.02]);
    cijev([0, 0.4, -0.02], [0, 0.86, 0.46]);
    cijev([0, 0.4, -0.02], [0, 0.84, -0.26]);
    cijev([0, 0.84, -0.26], [0, 0.42, -0.62]);
    cijev([0, 0.8, -0.22], [0, 0.9, 0.44]);
    for (const s of [-1, 1]) cijev([s * 0.07, 0, 0], [s * 0.07, 0.56, -0.2], 0.028, siva, prednji);
    cijev([-0.3, 0.64, -0.2], [0.3, 0.64, -0.2], 0.03, crna, prednji);
    dio(new THREE.BoxGeometry(0.3, 0.1, 0.42), crna, 0, 0.84, -0.32);
    // košarica s kosti
    dio(new THREE.BoxGeometry(0.42, 0.26, 0.28), lam(0xc99a5a), 0, 0.56, 0.12, null, prednji);
    pedale = skupina(tijelo, 0, 0.4, -0.02);
    dio(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14), siva, 0.07, 0, 0, [0, 0, Math.PI / 2], pedale);
    for (const s of [-1, 1]) {
      dio(new THREE.BoxGeometry(0.03, 0.2, 0.04), siva, s * 0.11, s * 0.1, 0, null, pedale);
      dio(new THREE.BoxGeometry(0.14, 0.03, 0.1), crna, s * 0.18, s * 0.2, 0, null, pedale);
    }
    spojiNepomicno(pedale);
  }
  for (const v of volani) spojiNepomicno(v);
  spojiNepomicno(tijelo);
  // mjehurić štita, iskre i plamen turba
  const mjehur = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 14), new THREE.MeshBasicMaterial({ color: 0xaee8ff, transparent: true, opacity: 0.28, depthWrite: false }));
  mjehur.position.y = 0.95;
  mjehur.visible = false;
  mjehur.userData.bezKrosnje = true;
  const plamen = new THREE.Group();
  for (const s of vrsta === 'auto' ? [-0.25, 0.25] : [0]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.95, 9), new THREE.MeshBasicMaterial({ color: 0xffa52e, transparent: true, opacity: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(s, 0.52, -1.75);
    plamen.add(m);
  }
  plamen.visible = false;
  root.add(mjehur, plamen);
  root.name = `vozilo ${vrsta}`;
  root.userData.razmakIgnore = true;
  root.userData.giba = true;
  let okret = 0;
  let nagnut = 0;
  let zanos = 0;
  Object.assign(root.userData, {
    sjedalo,
    tijelo,
    /** b: { x, y, z, h, v, volan, nagib, klizi, vrti, turbo, stit } lokalno na trkalištu. Vraća kut psa. */
    osvjezi(dt, b, t) {
      const m = Math.min(1, dt * 9);
      nagnut += ((vrsta === 'auto' ? b.volan * 0.07 : -b.volan * Math.min(1, b.v / 10) * 0.42) - nagnut) * m;
      zanos += ((b.klizi || 0) * 0.42 - zanos) * m;
      const vrtnja = b.vrti > 0 ? (0.95 - b.vrti) * Math.PI * 4.2 : 0;
      root.position.set(b.x + TRKALISTE.x, b.y + TRKALISTE.y + 0.08, b.z + TRKALISTE.z);
      root.rotation.set(-(b.nagib || 0), b.h + zanos + vrtnja, 0, 'YXZ');
      tijelo.rotation.z = nagnut;
      tijelo.position.y = b.v > 3 && !b.zrak ? Math.sin(t * 34) * (b.trava ? 0.035 : 0.008) : 0;
      okret += b.v * dt;
      for (const k of kotaci) k.rotation.x = okret / k.userData.r;
      for (const v of volani) {
        if (v.userData.okomito) v.rotation.y = b.volan * v.userData.volan;
        else v.rotation.z = -b.volan * v.userData.volan;
      }
      if (pedale) pedale.rotation.x = okret * 1.1;
      mjehur.visible = b.stit > 0 && (b.stit > 2 || Math.sin(t * 16) > 0);
      plamen.visible = b.turbo > 0;
      plamen.scale.setScalar(0.8 + Math.sin(t * 50) * 0.25);
      return b.h + zanos + vrtnja;
    },
    dispose() {
      root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      root.removeFromParent();
    },
  });
  return vozilo(root);
}

/** Jedna staza sa svime uz nju. Zove se kad se slaže Divljina (sport-igre.js). */
export function stazaSvijet(id, W) {
  const S = staza(id);
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const p of S.pts) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
  }
  const y = TRKALISTE.y;
  for (const k of sudari(S)) {
    const X = TRKALISTE.x + k.x;
    const Z = TRKALISTE.z + k.z;
    W.stalniSudar(Object.assign(k.r ? circleCollider(X, Z, k.r, y + k.h) : boxCollider(X, Z, k.w, k.d, k.ry, y + k.h), { base: y - 1 }));
  }
  W.mjesto(TRKALISTE.x + (x0 + x1) / 2, TRKALISTE.z + (z0 + z1) / 2, () => {
    const g = new THREE.Group();
    g.name = `staza ${id}`;
    g.position.set(TRKALISTE.x, y, TRKALISTE.z);
    g.add(crtajStazu(S), ukrasi(S));
    return g;
  }, { doseg: 520, r: Math.hypot(x1 - x0, z1 - z0) / 2 });
}
