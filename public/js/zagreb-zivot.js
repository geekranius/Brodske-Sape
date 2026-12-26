// Život u Zagrebu: ljudi u zimskim kaputima, razigrani psići i tramvaji. Svi ljudi u gradu jedan su
// poziv crtanja, a svi psi drugi: hod računa grafička kartica. Gdje je tko računa se iz sata, pa svi
// igrači vide iste prolaznike na istom mjestu.
import * as THREE from 'three';
import { boxCollider, hits } from './physics.js';
import { spojiNepomicno, spojiPoMaterijalu } from './spoji.js';
import { textBoard } from './papuk.js';
import { zgTlo, zgPutevi, PRUGE, kvartAt, odCrte } from './zagreb-teren.js';

const PI = Math.PI;
const NAJVISE = { low: [34, 14], medium: [60, 24], high: [110, 40], ultra: [150, 50] };
const DOSEG = { low: 55, medium: 75, high: 105, ultra: 130 };

// ------------------------------------------------------------------ likovi od malo trokuta
// dio: 0 = vlastita boja, 1–3 = boja s popisa tog lika. ud: [koliko se njiše, visina zgloba, dubina zgloba]
function skupi(dijelovi) {
  const p = [];
  const n = [];
  const c = [];
  const d = [];
  const u = [];
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  const b = new THREE.Color();
  for (const { geo, boja = 0xffffff, dio = 0, at: [x, y, z], rot = [0, 0, 0], s = [1, 1, 1], ud = [0, 0, 0] } of dijelovi) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...s));
    nm.getNormalMatrix(m4);
    b.setHex(boja);
    const P = g.attributes.position;
    const N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m4);
      p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      n.push(v.x, v.y, v.z);
      c.push(b.r, b.g, b.b);
      d.push(dio);
      u.push(...ud);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.setAttribute('dio', new THREE.Float32BufferAttribute(d, 1));
  g.setAttribute('ud', new THREE.Float32BufferAttribute(u, 3));
  return g;
}
const K = (r, n = 8, m = 6) => new THREE.SphereGeometry(r, n, m);
const V = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);

function covjekGeo() {
  const KOZA = 0xe6b892;
  const l = [];
  for (const s of [-1, 1]) {
    l.push({ geo: V(0.085, 0.075, 0.68), dio: 3, at: [s * 0.1, 0.46, 0], ud: [s, 0.8, 0] });
    l.push({ geo: B(0.15, 0.12, 0.3), boja: 0x3a2a20, at: [s * 0.1, 0.07, 0.05], ud: [s, 0.8, 0] });
    l.push({ geo: V(0.075, 0.07, 0.52), dio: 1, at: [s * 0.29, 1.08, 0], rot: [0, 0, s * 0.12], ud: [-s * 0.8, 1.32, 0] });
    l.push({ geo: K(0.075, 6, 5), dio: 2, at: [s * 0.325, 0.8, 0], ud: [-s * 0.8, 1.32, 0] });
    l.push({ geo: K(0.028, 5, 4), boja: 0x1d1612, at: [s * 0.075, 1.68, 0.19] });
  }
  l.push({ geo: V(0.2, 0.29, 0.76, 10), dio: 1, at: [0, 1.02, 0], s: [1, 1, 0.8] });
  l.push({ geo: V(0.13, 0.215, 0.1, 10), dio: 1, at: [0, 1.44, 0], s: [1, 1, 0.8] });
  l.push({ geo: new THREE.TorusGeometry(0.13, 0.055, 5, 10), dio: 2, at: [0, 1.46, 0.01], rot: [PI / 2, 0, 0] });
  l.push({ geo: B(0.09, 0.3, 0.05), dio: 2, at: [0.09, 1.28, 0.2], rot: [-0.12, 0, 0.1] });
  l.push({ geo: K(0.205, 10, 8), boja: KOZA, at: [0, 1.65, 0], s: [1, 1.08, 1] });
  l.push({ geo: K(0.03, 5, 4), boja: 0xe08a6a, at: [0, 1.63, 0.21] });
  l.push({ geo: K(0.2, 8, 6), boja: 0x4a3222, at: [0, 1.63, -0.05], s: [1.04, 1, 0.95] });
  // vunena kapa s cofom
  l.push({ geo: new THREE.SphereGeometry(0.225, 10, 5, 0, PI * 2, 0, PI / 2), dio: 2, at: [0, 1.71, -0.01], s: [1, 1.05, 1] });
  l.push({ geo: V(0.232, 0.232, 0.075, 10), boja: 0xf6f2ea, at: [0, 1.73, -0.01] });
  l.push({ geo: K(0.075, 6, 5), boja: 0xf6f2ea, at: [0, 1.97, -0.01] });
  return skupi(l);
}
function pasGeo() {
  const l = [];
  for (const s of [-1, 1]) for (const z of [0.27, -0.29]) {
    const f = s * (z > 0 ? 1 : -1);
    l.push({ geo: V(0.06, 0.05, 0.42, 6), dio: 1, at: [s * 0.12, 0.27, z], ud: [f * 1.25, 0.5, z] });
    l.push({ geo: K(0.065, 6, 4), dio: 3, at: [s * 0.12, 0.06, z + 0.03], ud: [f * 1.25, 0.5, z] });
  }
  l.push({ geo: new THREE.CapsuleGeometry(0.2, 0.42, 3, 8), dio: 1, at: [0, 0.6, 0], rot: [PI / 2, 0, 0] });
  l.push({ geo: K(0.19, 8, 6), dio: 3, at: [0, 0.6, 0.27], s: [0.95, 1, 0.9] });
  l.push({ geo: V(0.11, 0.15, 0.3, 7), dio: 1, at: [0, 0.8, 0.36], rot: [0.7, 0, 0] });
  l.push({ geo: new THREE.TorusGeometry(0.135, 0.045, 5, 10), dio: 2, at: [0, 0.79, 0.36], rot: [PI / 2 + 0.7, 0, 0] });
  l.push({ geo: K(0.18, 9, 7), dio: 1, at: [0, 0.97, 0.5] });
  l.push({ geo: B(0.15, 0.12, 0.2), dio: 3, at: [0, 0.92, 0.68] });
  l.push({ geo: K(0.045, 6, 4), boja: 0x1d1612, at: [0, 0.96, 0.79] });
  l.push({ geo: B(0.07, 0.02, 0.1), boja: 0xe8707a, at: [0, 0.85, 0.76], rot: [0.5, 0, 0] });
  for (const s of [-1, 1]) {
    l.push({ geo: K(0.027, 5, 4), boja: 0x1d1612, at: [s * 0.08, 1.02, 0.655] });
    l.push({ geo: new THREE.ConeGeometry(0.065, 0.17, 5), dio: 1, at: [s * 0.11, 1.15, 0.46], rot: [0, 0, -s * 0.25] });
  }
  l.push({ geo: V(0.03, 0.055, 0.42, 6), dio: 1, at: [0, 0.86, -0.5], rot: [-0.65, 0, 0], ud: [9, 0.7, -0.4] });
  return skupi(l);
}

let matLik = null;
function materijal() {
  if (matLik) return matLik;
  matLik = new THREE.MeshLambertMaterial({ vertexColors: true });
  matLik.userData.unique = true;
  const osnovni = THREE.Material.prototype.onBeforeCompile;
  matLik.onBeforeCompile = (sh, rend) => {
    osnovni.call(matLik, sh, rend);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float dio; attribute vec3 ud; attribute vec3 iA; attribute vec3 iB; attribute vec3 iC; attribute vec2 iHod;`)
      .replace('#include <color_vertex>', `vec3 bojaDijela = color;
if ( dio > 2.5 ) bojaDijela = iC; else if ( dio > 1.5 ) bojaDijela = iB; else if ( dio > 0.5 ) bojaDijela = iA;
vColor = bojaDijela;`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
if ( ud.x > 5.0 ) { float mh = sin( iHod.x * 2.3 ) * 0.3; transformed.x += mh * ( ud.z - position.z + position.y - ud.y ); }
else if ( ud.x != 0.0 ) {
  float kut = sin( iHod.x ) * iHod.y * ud.x;
  vec2 r = vec2( position.y - ud.y, position.z - ud.z );
  transformed.y = ud.y + r.x * cos( kut ) - r.y * sin( kut );
  transformed.z = ud.z + r.x * sin( kut ) + r.y * cos( kut );
}
transformed.y += abs( sin( iHod.x ) ) * iHod.y * 0.07;`);
  };
  matLik.customProgramCacheKey = () => 'zgLikovi';
  return matLik;
}

class Gomila {
  constructor(geo, n, ime) {
    this.n = n;
    this.m = new THREE.InstancedMesh(geo, materijal(), n);
    this.m.name = ime;
    this.m.frustumCulled = false;
    this.m.castShadow = true;
    this.m.userData.razmakIgnore = true;
    this.a = ['iA', 'iB', 'iC'].map((k) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      geo.setAttribute(k, a);
      return a;
    });
    this.h = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
    geo.setAttribute('iHod', this.h);
    this.k = 0;
    this.tko = [];
  }
  pocni() {
    this.k = 0;
    this.nove = false;
  }
  stavi(id, x, y, z, ry, s, faza, hod, boje) {
    const k = this.k;
    if (k >= this.n) return;
    this.k++;
    const e = this.m.instanceMatrix.array;
    const c = Math.cos(ry) * s;
    const si = Math.sin(ry) * s;
    const o = k * 16;
    e[o] = c; e[o + 1] = 0; e[o + 2] = -si; e[o + 3] = 0;
    e[o + 4] = 0; e[o + 5] = s; e[o + 6] = 0; e[o + 7] = 0;
    e[o + 8] = si; e[o + 9] = 0; e[o + 10] = c; e[o + 11] = 0;
    e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
    this.h.array[k * 2] = faza;
    this.h.array[k * 2 + 1] = hod;
    if (this.tko[k] !== id) {
      this.tko[k] = id;
      this.nove = true;
      boje.forEach((b, i) => b.toArray(this.a[i].array, k * 3));
    }
  }
  gotovo() {
    this.m.count = this.k;
    this.m.visible = this.k > 0;
    this.m.instanceMatrix.needsUpdate = true;
    this.h.needsUpdate = true;
    if (this.nove) for (const a of this.a) a.needsUpdate = true;
  }
}

const boja = (h) => new THREE.Color(h);
const KAPUTI = [0xb8262c, 0x2f5a8a, 0x3f6b4a, 0xc9a24a, 0x6a4a7a, 0x8a5a3a, 0x3a4250, 0xd8d0c0, 0xa84a5a, 0x4a7a8a].map(boja);
const KAPE = [0xd8302c, 0x2f8a46, 0xf0c23a, 0xf4f0e6, 0x3a6ad0, 0xe07ab0, 0xd8302c, 0x2f8a46].map(boja);
const HLACE = [0x2c3440, 0x4a3a30, 0x3a3f58, 0x5a5248].map(boja);
const KRZNA = [[0xd8a050, 0xf4e6cc], [0x2f2a28, 0xc98a4a], [0xf0ece4, 0xffffff], [0x8a5a34, 0xe0c49a], [0x8d95a0, 0xf4f6f8], [0xb8703a, 0xf6ead8], [0x4a3a30, 0x8a7460], [0xe8c890, 0xfff4dc]].map((l) => l.map(boja));

const mjesaj = (i) => {
  let h = Math.imul(i + 17, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
};
const odjeca = (id) => [KAPUTI[Math.floor(mjesaj(id + 41) * 10)], KAPE[Math.floor(mjesaj(id + 42) * 8)], HLACE[Math.floor(mjesaj(id + 43) * 4)]];
class Put {
  constructor(pts) {
    this.p = pts;
    this.d = [0];
    for (let i = 1; i < pts.length; i++) this.d.push(this.d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.L = this.d[this.d.length - 1];
  }
  /** Točka na udaljenosti s, pomaknuta u stranu za o: [x, z, dx, dz] */
  na(s, o = 0, out = []) {
    let i = 1;
    while (i < this.d.length - 1 && this.d[i] < s) i++;
    const u = (s - this.d[i - 1]) / (this.d[i] - this.d[i - 1] || 1);
    const [ax, az] = this.p[i - 1];
    const [bx, bz] = this.p[i];
    const L = this.d[i] - this.d[i - 1] || 1;
    const dx = (bx - ax) / L;
    const dz = (bz - az) / L;
    out[0] = ax + (bx - ax) * u - dz * o;
    out[1] = az + (bz - az) * u + dx * o;
    out[2] = dx;
    out[3] = dz;
    return out;
  }
}

// ------------------------------------------------------------------ tramvaj
// Niskopodni plavi tramvaj u pet članaka, kakav vozi Zagrebom: zaobljeno čelo s velikim staklom, tamna
// traka prozora, harmonike između članaka, oprema i pantograf na krovu. Kotači su pod oplatom.
// Presjek: [polovica širine, visina, boja plohe do sljedeće točke]
const PL = 0x1668bd;
const PRESJEK = [[0.86, 0.16, 0x23282e], [0.98, 0.42, PL], [1.06, 0.62, PL], [1.06, 1.18, -1], [1.03, 2.18, PL], [0.98, 2.5, PL], [0.8, 2.72, 0xc8ced4], [0.4, 2.8, 0xc8ced4]];
/** Ljuska članka: presjeci duž z; k(y) ga na čelu suzi i zakosi. Vraća [oplata, staklo]. */
function ljuska(presjeci, zatvori) {
  const M = [{ p: [], c: [] }, { p: [], c: [] }];
  const b = new THREE.Color();
  const T = ({ z, s = 1, kosi = 0, dno = 0 }, [w, y], strana) => [strana * w * s, y + dno * (1 - y / 2.8), z - kosi * Math.max(0, y - 0.9) ** 1.35];
  const ploha = (q, boja) => {
    const o = M[boja === -1 ? 1 : 0];
    b.setHex(boja === -1 ? 0xffffff : boja);
    for (const i of [0, 1, 2, 0, 2, 3]) {
      o.p.push(...q[i]);
      o.c.push(b.r, b.g, b.b);
    }
  };
  for (let i = 1; i < presjeci.length; i++) {
    const A = presjeci[i - 1];
    const Z = presjeci[i];
    for (let k = 0; k < PRESJEK.length; k++) {
      const n = PRESJEK[k + 1];
      if (n) {
        ploha([T(A, PRESJEK[k], 1), T(A, n, 1), T(Z, n, 1), T(Z, PRESJEK[k], 1)], PRESJEK[k][2]);
        ploha([T(A, PRESJEK[k], -1), T(Z, PRESJEK[k], -1), T(Z, n, -1), T(A, n, -1)], PRESJEK[k][2]);
      } else ploha([T(A, PRESJEK[k], 1), T(A, PRESJEK[k], -1), T(Z, PRESJEK[k], -1), T(Z, PRESJEK[k], 1)], PRESJEK[k][2]);
    }
  }
  for (const [S, sm] of zatvori) for (let k = 0; k < PRESJEK.length - 1; k++) {
    const q = [T(S, PRESJEK[k], -1), T(S, PRESJEK[k], 1), T(S, PRESJEK[k + 1], 1), T(S, PRESJEK[k + 1], -1)];
    ploha(sm > 0 ? q : q.reverse(), PRESJEK[k][2]);
  }
  return M.map(({ p, c }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.computeVertexNormals();
    return g;
  });
}
const CLANCI = [4.9, 3.3, 4, 3.3, 4.9];
const HARMONIKA = 0.36;
const MJ = CLANCI.map((L, i) => CLANCI.slice(0, i).reduce((a, b) => a + b + HARMONIKA, 0) + L / 2); // sredina članka od čela
export const TRAMVAJ_L = CLANCI.reduce((a, b) => a + b, 0) + 4 * HARMONIKA;
let matTram = null;
function tramvaj(linija, smjerIme) {
  matTram ||= {
    oplata: new THREE.MeshLambertMaterial({ vertexColors: true }),
    staklo: new THREE.MeshLambertMaterial({ color: 0x22303c, emissive: 0x1c1a16 }),
    lampice: new THREE.MeshBasicMaterial({ color: 0xffdf90 }),
    crvena: new THREE.MeshBasicMaterial({ color: 0xff3a2a }),
  };
  const { oplata, staklo, lampice, crvena } = matTram;
  return CLANCI.map((L, i) => {
    const g = new THREE.Group();
    const d = (geo, m, x, y, z, rx = 0, ry = 0) => {
      const o = new THREE.Mesh(geo, typeof m === 'number' ? new THREE.MeshLambertMaterial({ color: m }) : m);
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, 0);
      o.castShadow = true;
      g.add(o);
      return o;
    };
    const celo = i === 0 ? 1 : i === 4 ? -1 : 0;
    const h = L / 2;
    // čelni članak se prema naprijed suzi, a staklo se nagne unatrag
    const N = [{ z: h - 1.5 }, { z: h - 0.75, s: 0.98, kosi: 0.03 }, { z: h - 0.2, s: 0.88, kosi: 0.16 }, { z: h + 0.1, s: 0.7, kosi: 0.27, dno: 0.12 }];
    const pr = celo ? [{ z: -h }, ...N] : [{ z: -h }, { z: h }];
    const [o, s] = ljuska(pr, celo ? [[N[3], 1]] : []);
    const lj = new THREE.Group();
    if (celo < 0) lj.rotation.y = PI;
    g.add(lj);
    for (const [geo, m] of [[o, oplata], [s, staklo]]) {
      const x = new THREE.Mesh(geo, m);
      x.castShadow = true;
      x.name = 'ljuska';
      lj.add(x);
    }
    // stupići prozora i dvokrilna vrata do poda
    for (const q of [-1, 1]) {
      const n = Math.round(L / 1.15);
      for (let k = 0; k <= n; k++) {
        const z = -h + 0.05 + (k * (L - 0.1 - (celo ? 1.2 : 0))) / n;
        d(B(0.03, 1.04, 0.07), 0x0f151c, q * 1.055, 1.68, celo < 0 ? -z : z).castShadow = false;
      }
      for (const z of celo ? [-0.55] : L > 3.5 ? [-0.95, 0.95] : [0]) {
        const zz = celo < 0 ? -z : z;
        d(B(0.05, 1.86, 1.24), 0x10161d, q * 1.055, 1.3, zz).castShadow = false;
        for (const w of [-0.3, 0.3]) d(B(0.05, 1.6, 0.5), staklo, q * 1.07, 1.34, zz + w).castShadow = false;
        d(B(0.06, 0.05, 1.3), 0xe8c23a, q * 1.06, 0.36, zz).castShadow = false;
      }
    }
    // krovna oprema
    d(B(1.15, 0.24, L * 0.5), 0x9aa4ae, 0, 2.92, celo * -0.3);
    d(B(0.9, 0.16, L * 0.26), 0x7a848e, 0, 3.1, celo * -0.3);
    if (i === 2) {
      // pantograf dodiruje žicu
      for (const q of [-0.35, 0.35]) {
        d(B(0.05, 0.05, 1.25), 0x2c3036, q, 3.42, -0.42, 0.62);
        d(B(0.05, 0.05, 1.2), 0x2c3036, q, 4.02, -0.42, -0.72);
      }
      d(B(1.5, 0.06, 0.1), 0x2c3036, 0, 4.42, 0.03);
    }
    if (i < 4) for (const q of [0, 1, 2]) d(B(1.9 - (q % 2) * 0.14, 2.3 - (q % 2) * 0.12, HARMONIKA / 3), 0x2a2e34, 0, 1.5, -h - HARMONIKA * ((q + 0.5) / 3));
    if (celo) {
      const z = celo * (h + 0.06);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.27), textBoard(`${linija}  ${smjerIme}`, { w: 1.24, h: 0.27, bg: '#14100a', color: '#ffb02e', size: 92 }));
      pl.position.set(0, 2.3, celo * (h - 0.2));
      pl.rotation.set(celo > 0 ? -0.42 : 0.42, celo > 0 ? 0 : PI, 0);
      pl.rotation.order = 'YXZ';
      if (celo < 0) pl.rotation.x = -0.42;
      g.add(pl);
      const svj = i === 0 ? lampice : crvena;
      for (const q of [-1, 1]) {
        d(K(0.11, 9, 6), svj, q * 0.52, 0.78, z).castShadow = false;
        d(B(0.06, 0.3, 0.14), 0x14181d, q * 1.13, 1.75, celo * (h - 0.75));
      }
      d(B(0.3, 0.1, 0.05), 0xf2f4f6, 0, 0.72, z + celo * 0.02);
      // vijenac i mašna na čelu
      const v = d(new THREE.TorusGeometry(0.2, 0.07, 6, 14), 0x2f7a46, 0, 1.0, z);
      v.castShadow = false;
      d(B(0.18, 0.1, 0.06), 0xd8302c, 0, 0.84, z + celo * 0.05).castShadow = false;
    }
    for (let k = 0; k < Math.round(L * 1.6); k++) for (const q of [-1, 1]) d(K(0.045, 5, 4), lampice, q * 1.0, 2.53 + (k % 2) * 0.05, -h + 0.2 + (k * (L - 0.4 - (celo ? 0.9 : 0))) / Math.round(L * 1.6) + (celo < 0 ? 0.9 : 0)).castShadow = false;
    spojiNepomicno(g);
    spojiPoMaterijalu(g);
    g.userData.razmakIgnore = true;
    return g;
  });
}

/** Tračnice u pločniku, vozni vod i poprečne žice sa stupovima, po dionicama od 40 m. */
export function dodajPruge(G) {
  const celik = new THREE.MeshLambertMaterial({ color: 0x9aa2aa });
  const zlijeb = new THREE.MeshLambertMaterial({ color: 0x2a2a2c });
  const zica = new THREE.LineBasicMaterial({ color: 0x15181c });
  const q = [];
  for (const pts of Object.values(PRUGE)) {
    const p = new Put(pts);
    for (let od = 0; od < p.L; od += 40) {
      const dok = Math.min(p.L, od + 40);
      const [cx, cz] = p.na((od + dok) / 2, 0, []);
      G.mjesto(cx, cz, 24, (g) => {
        g.position.y = 0;
        const traka = (o, w, dy, m) => {
          const v = [];
          const id = [];
          let k = 0;
          for (let s = od; s <= dok + 0.01; s += 2) {
            const a = p.na(Math.min(s, p.L), o - w / 2, []);
            const b = p.na(Math.min(s, p.L), o + w / 2, []);
            for (const t of [a, b]) v.push(t[0] - cx, zgTlo(t[0], t[1]) + dy, t[1] - cz);
            if (k) id.push(k - 2, k - 1, k, k - 1, k + 1, k);
            k += 2;
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
          geo.setAttribute('normal', new THREE.Float32BufferAttribute(v.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
          geo.setIndex(id);
          const o2 = new THREE.Mesh(geo, m);
          o2.receiveShadow = true;
          g.add(o2);
        };
        for (const kol of [-RAZMAK_PRUGA, RAZMAK_PRUGA]) for (const s of [-0.55, 0.55]) {
          traka(kol + s, 0.2, 0.025, zlijeb);
          traka(kol + s, 0.09, 0.035, celik);
        }
        const l = [];
        const T = (s, o, y) => {
          const a = p.na(Math.min(s, p.L), o, []);
          return [a[0] - cx, zgTlo(a[0], a[1]) + y, a[1] - cz];
        };
        for (const kol of [-RAZMAK_PRUGA, RAZMAK_PRUGA]) for (let s = od; s < dok; s += 4) {
          l.push(...T(s, kol, 4.46), ...T(Math.min(dok, s + 4), kol, 4.46));
          // nosivo uže se između ovjesa malo spusti
          const h = (x) => 4.95 - Math.sin((((x - od) % 20) / 20) * PI) * 0.3;
          l.push(...T(s, kol, h(s)), ...T(Math.min(dok, s + 4), kol, h(Math.min(dok, s + 4) === od + 20 || Math.min(dok, s + 4) === od + 40 ? od : s + 4)));
        }
        for (let s = od + 0.01; s < dok; s += 20) l.push(...T(s, -4.4, 5.6), ...T(s, -RAZMAK_PRUGA, 4.96), ...T(s, -RAZMAK_PRUGA, 4.96), ...T(s, RAZMAK_PRUGA, 4.96), ...T(s, RAZMAK_PRUGA, 4.96), ...T(s, 4.4, 5.6));
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
        g.add(new THREE.LineSegments(geo, zica));
      }, { spoji: false, doseg: 170 });
      q.push([cx, cz]);
    }
  }
  return q;
}
/** Razmak osi kolosijeka od sredine ulice. */
export const RAZMAK_PRUGA = 1.25;

export function dodajZivot(G) {
  const { root } = G;
  dodajPruge(G);
  // putevi po kojima se hoda: samo dijelovi na kojima ništa ne stoji
  const blokirano = (x, z, r) => {
    for (const c of G.oko(x, z, r)) if (c.kind !== 'tram' && !c.top && hits(c, x, z, r)) return true;
    return false;
  };
  const putevi = [];
  const p4 = [];
  let ljudi = null;
  let psi = null;
  const igraci = [];

  function pripremi() {
    for (const sirov of zgPutevi()) {
      const p = new Put(sirov);
      let dio = [];
      const zavrsi = () => {
        const q = dio.length > 1 ? new Put(dio) : null;
        if (q && q.L > 13) putevi.push(q);
        dio = [];
      };
      for (let s = 0; s <= p.L; s += 1.5) {
        p.na(s, 0, p4);
        const [x, z] = p4;
        if (blokirano(x, z, 0.95) || odCrte(PRUGE.ilica, x, z) < 2.7 || odCrte(PRUGE.zrinjevac, x, z) < 2.7) zavrsi();
        else dio.push([x, z]);
      }
      zavrsi();
    }
    // gdje je živahno: Trg, Tkalča, Zrinjevac i Cvjetni imaju više prolaznika
    const GUSTO = { trg: 5, tkalca: 3, zrinjevac: 3, cvjetni: 4, europski: 3, dolac: 2.5, ilica: 2.5, strossmayerov: 2, tomislavac: 1.8, strossmayerovo: 2.2, ribnjak: 1.4, markov: 2 };
    ljudi = [];
    psi = [];
    putevi.forEach((p, i) => {
      const [x, z] = p.na(p.L / 2, 0, []);
      const g = GUSTO[kvartAt(x, z)] || 1;
      const n = Math.max(1, Math.round((p.L * g) / 34));
      for (let k = 0; k < n; k++) {
        const h = mjesaj(i * 97 + k * 13);
        const id = i * 1000 + k;
        ljudi.push({ id, p, od: h * p.L * 2, v: 0.95 + mjesaj(id + 5) * 0.6, o: (mjesaj(id + 9) - 0.5) * 1, s: 0.9 + mjesaj(id + 3) * 0.14, dijete: mjesaj(id + 31) < 0.16, boje: odjeca(id), cx: x, cz: z, r: p.L / 2 });
        if (mjesaj(id + 71) < 0.3) psi.push({ id, p, od: h * p.L * 2 + 1.6, v: 0.95 + mjesaj(id + 5) * 0.6, o: (mjesaj(id + 9) - 0.5) * 1 + 0.75, s: 0.62 + mjesaj(id + 8) * 0.3, boje: bojePsa(id), cx: x, cz: z, r: p.L / 2 });
      }
    });
    // psići koji se love u krug na otvorenim mjestima
    for (const [x, z, r, n] of IGRALISTA) for (let k = 0; k < n; k++) {
      const id = 900000 + Math.round(x * 31 + z * 7) * 10 + k;
      psi.push({ id, igra: true, x, z, R: r * (0.55 + mjesaj(id) * 0.45), v: 3 + mjesaj(id + 1) * 1.8, f: mjesaj(id + 2) * 6.28 + k * 0.5, smjer: k % 3 === 2 ? -1 : 1, s: 0.55 + mjesaj(id + 4) * 0.25, boje: bojePsa(id), cx: x, cz: z, r });
    }
  }
  const bojePsa = (id) => {
    const k = KRZNA[Math.floor(mjesaj(id + 11) * KRZNA.length)];
    return [k[0], KAPE[Math.floor(mjesaj(id + 12) * 8)], k[1]];
  };
  // stajaći: grupe uz štandove i oko događanja, puni ih zagreb-advent.js
  const stoje = [];
  /** Skupina ljudi (i pokoji pas) koja stoji i gleda prema (gx, gz). */
  function skupina(x, z, gx, gz, n, r = 1.3) {
    for (let k = 0; k < n; k++) {
      const id = 500000 + stoje.length;
      // svatko ima svoje mjesto u krugu, da ne stoje jedan u drugome
      const a = ((k + mjesaj(id) * 0.5) / n) * PI * 2 + x;
      const q = r * (n > 5 && k % 2 ? 0.55 : 0.95 + mjesaj(id + 1) * 0.15);
      const px = x + Math.cos(a) * q;
      const pz = z + Math.sin(a) * q;
      stoje.push({ id, x: px, z: pz, ry: Math.atan2(gx - px, gz - pz) + (mjesaj(id + 2) - 0.5) * 0.9, s: 0.9 + mjesaj(id + 3) * 0.14, pas: mjesaj(id + 6) < 0.2, dijete: mjesaj(id + 7) < 0.2 });
    }
  }

  let gL = null;
  let gP = null;
  let kv = '';
  let kamera = null;
  function prijeCrtanja(camera, gfx) {
    kamera = camera.position;
    if (gfx !== kv) {
      kv = gfx;
      const [a, b] = NAJVISE[gfx] || NAJVISE.high;
      for (const g of [gL, gP]) {
        g?.m.removeFromParent();
        g?.m.geometry.dispose();
      }
      gL = new Gomila(covjekGeo(), a, 'prolaznici');
      gP = new Gomila(pasGeo(), b, 'psici');
      root.add(gL.m, gP.m);
    }
  }
  /** Prolaznik se odmakne psu igrača. */
  function odmakni(o) {
    for (const p of igraci) {
      const dx = o[0] - p.x;
      const dz = o[1] - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.15 && d > 0.01) {
        o[0] += (dx / d) * (1.15 - d);
        o[1] += (dz / d) * (1.15 - d);
      }
    }
  }
  function crtajGomile() {
    if (!kamera || !gL) return;
    if (!ljudi) pripremi();
    const R = DOSEG[kv] || 100;
    const t = (Date.now() % 86400000) / 1000;
    const { x: kx, z: kz } = kamera;
    gL.pocni();
    gP.pocni();
    const blizu = (l) => {
      const d = Math.hypot(l.cx - kx, l.cz - kz) - l.r;
      return d < R;
    };
    const hoda = (l, G2) => {
      if (!blizu(l)) return;
      let s = (l.od + t * l.v) % (l.p.L * 2);
      const natrag = s > l.p.L;
      if (natrag) s = l.p.L * 2 - s;
      l.p.na(s, natrag ? -l.o : l.o, p4);
      if (Math.hypot(p4[0] - kx, p4[1] - kz) > R) return;
      odmakni(p4);
      const ry = Math.atan2(p4[2], p4[3]) + (natrag ? PI : 0);
      const m = l.dijete ? 0.68 : l.s;
      G2.stavi(l.id, p4[0], zgTlo(p4[0], p4[1]), p4[1], ry, m, (t * l.v * 4.4) / m + l.id, G2 === gP ? 0.5 : 0.42, l.boje);
    };
    for (const l of stoje) {
      if (Math.hypot(l.x - kx, l.z - kz) > R || !root.userData.blagdan) continue;
      p4[0] = l.x;
      p4[1] = l.z;
      odmakni(p4);
      l.boje ||= l.pas ? bojePsa(l.id) : odjeca(l.id);
      (l.pas ? gP : gL).stavi(l.id, p4[0], zgTlo(l.x, l.z), p4[1], l.ry + Math.sin(t * 0.4 + l.id) * 0.25, l.pas ? l.s * 0.8 : l.dijete ? 0.68 : l.s, t * 1.6 + l.id, 0.07, l.boje);
    }
    for (const l of psi) {
      if (!l.igra) {
        hoda(l, gP);
        continue;
      }
      if (!blizu(l)) continue;
      const w = (l.smjer * l.v) / l.R;
      const a = t * w + l.f;
      const r = l.R * (1 + 0.24 * Math.sin(a * 3 + l.f * 5));
      p4[0] = l.x + Math.cos(a) * r;
      p4[1] = l.z + Math.sin(a) * r;
      odmakni(p4);
      const skok = Math.max(0, Math.sin(t * 2.1 + l.f * 9) - 0.86) * 3;
      gP.stavi(l.id, p4[0], zgTlo(p4[0], p4[1]) + skok, p4[1], Math.atan2(-Math.sin(a) * w, Math.cos(a) * w), l.s, t * l.v * 4.2 + l.f, 0.8, l.boje);
    }
    for (const l of ljudi) hoda(l, gL);
    gL.gotovo();
    gP.gotovo();
  }

  // ---------------------------------------------------------------- tramvaji
  // stajalište na Trgu: nadstrešnica s klupom i znakom
  for (const [x, z, ry, ime] of [[-17, 9.6, PI + 0.12, 'TRG BANA JELAČIĆA'], [5.6, 112, PI / 2, 'ZRINJEVAC']]) {
    G.mjesto(x, z, 4, (g) => {
      const plava = 0x1f4f8f;
      for (const q of [-1.9, 1.9]) G.dio(g, B(0.1, 2.5, 0.1), 0x4a5058, q, 1.25, -0.6);
      G.dio(g, B(4.4, 0.1, 1.7), plava, 0, 2.55, 0);
      G.dio(g, B(4.4, 0.08, 1.6), 0xf4f8fc, 0, 2.64, 0);
      G.dio(g, B(3.8, 1.5, 0.05), new THREE.MeshLambertMaterial({ color: 0xbfd8e8, transparent: true, opacity: 0.4 }), 0, 1.4, -0.62).castShadow = false;
      G.dio(g, B(2.6, 0.08, 0.45), 0x8a5f3a, 0, 0.5, -0.3);
      for (const q of [-1, 1]) G.dio(g, B(0.08, 0.5, 0.4), 0x4a5058, q, 0.25, -0.3);
      const t = G.dio(g, new THREE.PlaneGeometry(3.6, 0.36), textBoard(`🚋 ${ime}`, { w: 3.6, h: 0.36, bg: '#1f4f8f', color: '#ffffff', size: 60 }), 0, 2.36, 0.86);
      t.castShadow = false;
    }, { ry, doseg: 130 });
    G.box(x - Math.sin(ry) * 0.5, z - Math.cos(ry) * 0.5, 4.2, 0.7, ry, 2.6);
  }
  const linije = [];
  for (const [ime, pts, stajalista, tamo, ovamo] of [['ilica', PRUGE.ilica, [[-1, 8], [-168, -6]], ['6', 'ČRNOMEREC'], ['11', 'DUBEC']], ['zrinjevac', PRUGE.zrinjevac, [[11, 120], [23, 240]], ['13', 'ŽITNJAK'], ['14', 'MIHALJEVAC']]]) {
    const p = new Put(pts);
    const st = stajalista.map(([x, z]) => {
      let naj = [1e9, 0];
      for (let s = 0; s < p.L; s += 1) {
        const [a, b] = p.na(s, 0, p4);
        naj = Math.min(naj[0], Math.hypot(a - x, b - z)) === naj[0] ? naj : [Math.hypot(a - x, b - z), s];
      }
      return naj[1];
    });
    for (const smjer of [1, -1]) linije.push({ ime, p, smjer, st, natpis: smjer > 0 ? ovamo : tamo, o: RAZMAK_PRUGA, v: 5.2, pomak: smjer > 0 ? 0 : 31 });
  }
  const CEKA = 9;
  const tramvaji = linije.map((l) => {
    const duz = l.p.L + 32;
    const krug = duz / l.v + l.st.length * CEKA + 14;
    return { ...l, krug, duz, s: null, kasni: 0, clanci: null, kol: null, stoji: false };
  });
  /** Gdje bi tramvaj trebao biti po satu: udaljenost od početka pruge u svom smjeru. */
  function poSatu(T, t) {
    let u = (t + T.pomak) % T.krug;
    const st = T.st.map((s) => (T.smjer > 0 ? s : T.p.L - s) + 10 + TRAMVAJ_L / 2).sort((a, b) => a - b);
    let s = 0;
    for (const x of st) {
      const d = (x - s) / T.v;
      if (u < d) return [s + u * T.v, false];
      u -= d;
      s = x;
      if (u < CEKA) return [s, true];
      u -= CEKA;
    }
    return [Math.min(T.duz + 20, s + u * T.v), false];
  }
  function voziTramvaje(dt) {
    const t = Date.now() / 1000;
    for (const T of tramvaji) {
      if (!T.clanci) {
        T.clanci = tramvaj(...T.natpis);
        for (const c of T.clanci) {
          c.visible = false;
          root.add(c);
        }
        T.kol = Object.assign(boxCollider(9999, 9999, 2.1, TRAMVAJ_L, 0, 3, { kind: 'tram' }), { base: -5 });
        G.colliders.push(T.kol);
      }
      const [cilj, stoji] = poSatu(T, t);
      if (T.s == null || Math.abs(cilj - T.s) > 60) T.s = cilj;
      const celo = tocka(T, T.s + 0.5);
      // pas ispred tramvaja: vozač stane i pozvoni
      const pas = igraci.some((p) => {
        const dx = p.x - celo[0];
        const dz = p.z - celo[1];
        const n = dx * celo[2] + dz * celo[3];
        return n > -1.5 && n < 6.5 && Math.abs(dx * celo[3] - dz * celo[2]) < 1.7;
      });
      if (pas) {
        if (!T.ceka) van.zvoni?.(celo[0], celo[1]);
        T.ceka = true;
      } else {
        T.ceka = false;
        const fali = cilj - T.s;
        T.s += Math.max(0, Math.min(fali, dt * T.v * (fali > 1.5 ? 1.5 : 1.05)));
      }
      T.stoji = (stoji && Math.abs(cilj - T.s) < 0.3) || pas;
      T.naStanici = stoji && Math.abs(cilj - T.s) < 0.3;
      let vidi = false;
      T.clanci.forEach((c, i) => {
        const [x, z, dx, dz] = tocka(T, T.s - MJ[i]);
        const u = T.s - MJ[i];
        c.visible = u > 1 && u < T.duz - 9;
        if (!c.visible) return;
        vidi = true;
        c.position.set(x, zgTlo(x, z) + 0.02, z);
        c.rotation.y = Math.atan2(dx, dz);
        c.rotation.order = 'YXZ';
        c.rotation.x = -Math.atan2(zgTlo(x + dx * 2, z + dz * 2) - zgTlo(x - dx * 2, z - dz * 2), 4);
      });
      const [x, z, dx, dz] = tocka(T, T.s - TRAMVAJ_L / 2);
      Object.assign(T.kol, vidi ? boxCollider(x, z, 2.1, TRAMVAJ_L, Math.atan2(dx, dz), zgTlo(x, z) + 3, { kind: 'tram' }) : { minX: 9e3, maxX: 9e3, minZ: 9e3, maxZ: 9e3 });
      T.x = x;
      T.z = z;
      T.vidljiv = vidi;
    }
  }
  function tocka(T, s) {
    const d = s - 10;
    const u = T.smjer > 0 ? d : T.p.L - d;
    const c = Math.max(0, Math.min(T.p.L, u));
    const q = T.p.na(c, 0, []);
    // prije početka i iza kraja pruge ravno dalje
    const v = u - c;
    const [x, z, dx, dz] = q;
    return [x + dx * v - dz * T.o * T.smjer, z + dz * v + dx * T.o * T.smjer, dx * T.smjer, dz * T.smjer];
  }

  const van = {
    prijeCrtanja,
    skupina,
    tramvaji,
    igraci, // psi igrača: prolaznici im se sklone, a tramvaj stane
    zvoni: null,
    update(dt) {
      voziTramvaje(dt);
      crtajGomile();
    },
    /** Za testove: putevi po kojima se hoda. */
    putevi: () => {
      if (!ljudi) pripremi();
      return putevi;
    },
    broj: () => ({ ljudi: gL?.k || 0, psi: gP?.k || 0 }),
  };
  G.updaters.push((dt) => van.update(dt));
  return van;
}

// [x, z, polumjer, koliko psića]: slobodna mjesta za trčanje u krug
const IGRALISTA = [
  [9, 1.5, 3.6, 4], [-46, 1, 2.4, 2], [40, 118, 6, 5], [33, 160, 5, 4], [106, -190, 7, 7], [120, -160, 6, 5], [92, -222, 6, 5],
  [48, 250, 6, 4], [-104, 345, 7, 4], [-140, -168, 3.2, 3], [66, -80, 5, 3], [-124, 57, 3, 3], [56, 408, 5, 4],
];

