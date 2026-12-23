// Krošnje, četinari i tlo: jedan prolaz kroz gotov svijet zamijeni jednostavne
// zelene kugle i stošce lisnatim krošnjama, a tlu doda prirodne razlike u boji.
// Položaji, veličine i sudari ostaju isti, pa radi i za svjetove koji se tek dodaju.
import * as THREE from 'three';
import { SUM_GLSL, dodajKameru } from './izgled.js';
import { povrsina } from './povrsine.js';

export const VJETAR = { value: 0 };

function slucaj(sjeme) {
  let a = sjeme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ lišće
// Slika grančica: lijeva polovica je grozd lišća, desna grana jele s iglicama. Boja je siva,
// jer je daje materijal. Uz donji rub je puna traka za jezgre krošanja i jela.
const SL = 512;
const PUNO = [0.5, 0.012]; // mjesto na slici gdje nema rupa
let listTex = null;
function tekstura() {
  if (listTex) return listTex;
  const c = document.createElement('canvas');
  c.width = SL * 2;
  c.height = SL;
  const x = c.getContext('2d');
  const r = slucaj(77);
  const list = (px, py, kut, L, v, topl) => {
    x.save();
    x.translate(px, py);
    x.rotate(kut);
    const W = L * (0.42 + r() * 0.14);
    x.fillStyle = `rgb(${Math.min(255, v + topl)},${v},${Math.max(0, v - topl * 1.6)})`;
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(L * 0.4, -W, L, 0);
    x.quadraticCurveTo(L * 0.4, W, 0, 0);
    x.fill();
    // jedna polovica lista svjetlija, pa se vidi pregib
    x.fillStyle = 'rgba(255,255,255,0.13)';
    x.beginPath();
    x.moveTo(0, 0);
    x.quadraticCurveTo(L * 0.4, -W, L, 0);
    x.fill();
    x.restore();
  };
  for (let sloj = 0; sloj < 3; sloj++) {
    const grana = 15 - sloj * 2;
    for (let g = 0; g < grana; g++) {
      let kut = (g / grana) * Math.PI * 2 + sloj + r() * 0.5;
      const D = SL * (0.44 - sloj * 0.05) * (0.72 + r() * 0.28);
      let px = SL / 2;
      let py = SL / 2;
      const n = 9;
      const savij = (r() - 0.5) * 0.14;
      for (let i = 0; i < n; i++) {
        const qx = px + (Math.cos(kut) * D) / n;
        const qy = py + (Math.sin(kut) * D) / n;
        x.strokeStyle = 'rgb(96,84,70)';
        x.lineWidth = 3.4 - i * 0.3;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(qx, qy);
        x.stroke();
        px = qx;
        py = qy;
        kut += savij;
        const v = Math.floor(138 + sloj * 34 + r() * 34);
        for (const s of [-1, 1]) if (i > 0) list(px, py, kut + s * (0.65 + r() * 0.5), 21 + r() * 13, v, (r() - 0.35) * 26);
      }
      list(px, py, kut, 30, 205, 10);
    }
  }
  // jela: srednja grana od dna prema vrhu, postrane grančice i iglice
  const O = SL;
  const iglice = (x0, y0, x1, y1, L, v) => {
    const d = Math.hypot(x1 - x0, y1 - y0);
    const k = Math.atan2(y1 - y0, x1 - x0);
    x.lineWidth = 2.6;
    for (let t = 0; t < d; t += 3.4) {
      for (const s of [-1, 1]) {
        const q = v + r() * 46 + (t / d) * 26;
        x.strokeStyle = `rgb(${q | 0},${q | 0},${(q * 0.97) | 0})`;
        const a = k + s * (0.62 + r() * 0.35);
        const l = L * (0.75 + r() * 0.4) * (1 - (t / d) * 0.35);
        const px = x0 + Math.cos(k) * t;
        const py = y0 + Math.sin(k) * t;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
        x.stroke();
      }
    }
    x.strokeStyle = 'rgb(92,74,60)';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(x0, y0);
    x.lineTo(x1, y1);
    x.stroke();
  };
  for (let i = 0; i < 11; i++) {
    const t = i / 11;
    const y = SL * (0.96 - t * 0.84);
    const L = SL * 0.4 * (1 - t * 0.72);
    for (const s of [-1, 1]) iglice(O + SL / 2, y, O + SL / 2 + s * L, y - L * (0.62 + r() * 0.16), 24, 118);
  }
  iglice(O + SL / 2, SL * 0.98, O + SL / 2, SL * 0.05, 26, 140);
  x.fillStyle = 'rgb(178,178,178)';
  x.fillRect(0, SL * 0.97, SL * 2, SL * 0.03);
  // prozirni rubovi dobiju boju lišća, inače se u daljini vidi tamni obrub
  const slika = x.getImageData(0, 0, SL * 2, SL);
  if (slika?.data?.length === SL * SL * 8) {
    const p = slika.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) p[i] = p[i + 1] = p[i + 2] = 168;
    // redovi idu odozdo prema gore, kao i koordinate na mreži
    const red = SL * 8;
    const o = new Uint8Array(p.length);
    for (let y = 0; y < SL; y++) o.set(p.subarray((SL - 1 - y) * red, (SL - y) * red), y * red);
    listTex = new THREE.DataTexture(o, SL * 2, SL, THREE.RGBAFormat);
    listTex.generateMipmaps = true;
    listTex.minFilter = THREE.LinearMipmapLinearFilter;
    listTex.magFilter = THREE.LinearFilter;
    listTex.anisotropy = 4;
    listTex.needsUpdate = true;
  } else listTex = new THREE.CanvasTexture(c);
  listTex.colorSpace = THREE.SRGBColorSpace;
  return listTex;
}

function mreza() {
  const pos = [];
  const nor = [];
  const col = [];
  const uv = [];
  const idx = [];
  return {
    pos, nor, col, uv, idx,
    tocka(p, n, v, u) {
      pos.push(p.x, p.y, p.z);
      nor.push(n.x, n.y, n.z);
      if (v.length) col.push(...v);
      else col.push(v, v, v);
      uv.push(u[0], u[1]);
      return pos.length / 3 - 1;
    },
    gotovo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeBoundingSphere();
      return g;
    },
  };
}

// Krošnja polumjera 1: nekoliko grozdova lišća različite veličine, između njih tamni prolazi.
// Normale su mješavina smjera grozda i cijele krošnje, pa se svaki grozd vidi na suncu.
const krosnje = new Map();
export function krosnjaGeo(sjeme = 1, kartica = 46, detalj = 1) {
  const kljuc = `${sjeme}|${kartica}|${detalj}`;
  if (krosnje.has(kljuc)) return krosnje.get(kljuc);
  const r = slucaj(sjeme * 971 + 5);
  const G = mreza();
  // grozdovi: sredina, vrh i vijenac oko njih
  const grozd = [{ c: new THREE.Vector3(0, 0.02, 0), r: 0.64 }, { c: new THREE.Vector3((r() - 0.5) * 0.3, 0.52, (r() - 0.5) * 0.3), r: 0.44 }];
  const vij = 6;
  for (let i = 0; i < vij; i++) {
    const a = (i / vij) * 6.283 + sjeme + (r() - 0.5) * 0.5;
    const d = 0.52 + r() * 0.1;
    grozd.push({ c: new THREE.Vector3(Math.cos(a) * d, (i % 2 ? 0.2 : -0.16) + (r() - 0.5) * 0.16, Math.sin(a) * d), r: 0.38 + r() * 0.1 });
  }
  const n = new THREE.Vector3();
  const p = new THREE.Vector3();
  const N = new THREE.Vector3();
  // koliko je mjesto zaklonjeno: dno i procjepi među grozdovima su tamniji
  const svj = (q) => {
    let gust = 0;
    for (const g of grozd) gust += Math.max(0, 1 - q.distanceTo(g.c) / (g.r * 1.12));
    return (0.62 + 0.3 * THREE.MathUtils.smoothstep(q.y, -0.7, 0.8)) * (1 - Math.min(0.5, gust * 0.62)) * 1.16;
  };
  const normala = (q, g) => {
    N.copy(q).sub(g.c).normalize().multiplyScalar(0.62);
    n.copy(q).normalize();
    N.addScaledVector(n, 0.5);
    N.y += 0.12;
    return N.normalize();
  };
  // tamne jezgre zatvaraju pogled kroz krošnju
  for (const [i, g] of grozd.entries()) {
    if (!detalj && i) break;
    const j = new THREE.IcosahedronGeometry(detalj ? g.r * 0.8 : 0.8, 0);
    const jp = j.attributes.position;
    for (let k = 0; k < jp.count; k++) {
      p.fromBufferAttribute(jp, k).add(g.c);
      G.idx.push(G.tocka(p, normala(p, g), svj(p) * (detalj ? 0.6 : 0.8), PUNO));
    }
  }
  const U = new THREE.Vector3();
  const V = new THREE.Vector3();
  const o = new THREE.Vector3();
  const broj = detalj ? Math.round(kartica * 2.1) : kartica + 3;
  const povrsina = grozd.reduce((s, g) => s + g.r * g.r, 0);
  let dug = 0;
  for (const g of grozd) {
    dug += (broj * g.r * g.r) / povrsina;
    const m = Math.round(dug);
    dug -= m;
    for (let i = 0; i < m; i++) {
      // bira smjer koji gleda van iz krošnje, a ne u susjedni grozd
      for (let k = 0; k < 7; k++) {
        const y = 1 - r() * 2;
        const a = r() * 6.283;
        const q = Math.sqrt(1 - y * y);
        n.set(Math.cos(a) * q, y, Math.sin(a) * q);
        p.copy(g.c).addScaledVector(n, g.r * 0.92);
        if (!grozd.some((h) => h !== g && p.distanceTo(h.c) < h.r * 0.8)) break;
      }
      const s = (detalj ? 0.25 : 0.46) * (0.8 + r() * 0.45);
      o.set((r() - 0.5) * 1.3, (r() - 0.5) * 1.3, (r() - 0.5) * 1.3).add(n).normalize();
      U.set(0, 1, 0).cross(o);
      if (U.lengthSq() < 0.01) U.set(1, 0, 0);
      U.normalize();
      V.crossVectors(o, U);
      const kut = r() * 6.283;
      const cu = Math.cos(kut) * s;
      const su = Math.sin(kut) * s;
      const ton = 0.86 + r() * 0.28;
      const topl = (r() - 0.4) * 0.12;
      const b = G.pos.length / 3;
      const sred = p.clone();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        p.copy(sred).addScaledVector(U, sx * cu - sy * su).addScaledVector(V, sx * su + sy * cu);
        const v = svj(p) * ton * 1.12;
        G.tocka(p, normala(p, g), [v * (1.02 + topl), v, v * (0.94 - topl)], [((sx + 1) / 2) * 0.49 + 0.005, ((sy + 1) / 2) * 0.93 + 0.05]);
      }
      G.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  }
  const g = G.gotovo();
  krosnje.set(kljuc, g);
  return g;
}

// Kat jele: grane s iglicama koje se spuštaju oko tamne sredine (polumjer 1, visina 1, sredina u 0).
// Izdaleka (N ≤ 10) ostaje samo nazubljena suknja.
const jele = new Map();
export function jelaGeo(sjeme = 1, N = 22) {
  const kljuc = `${sjeme}|${N}`;
  if (jele.has(kljuc)) return jele.get(kljuc);
  const r = slucaj(sjeme * 313 + 9);
  const G = mreza();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const grane = N > 10;
  const uze = grane ? 0.74 : 1;
  const prsten = [[0.5, 0.0, 0.95], [0.06, 0.5, 0.86], [-0.42, 1.0, 0.7]];
  prsten.forEach(([y, rad, v], k) => {
    for (let i = 0; i <= N; i++) {
      const a = ((i % N) / N) * Math.PI * 2;
      const zub = k === 2 ? (i % 2 ? 1.1 : 0.8) : k === 1 ? (i % 2 ? 1.04 : 0.95) : 1;
      p.set(Math.cos(a) * rad * zub * uze, y - (k === 2 && i % 2 ? 0.1 : 0), Math.sin(a) * rad * zub * uze);
      n.set(Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72);
      G.tocka(p, n, v * (grane ? 0.55 : k === 2 && i % 2 ? 1.2 : 1) * (0.95 + r() * 0.1), PUNO);
    }
  });
  for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) {
    const a = k * (N + 1) + i;
    G.idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
  }
  // donja strana: tamno dno da se kroz jelu ne vidi
  const dno = G.tocka(p.set(0, -0.18, 0), n.set(0, -1, 0), 0.35, PUNO);
  for (let i = 0; i <= N; i++) {
    const j = (2 * (N + 1) + (i % N)) * 3;
    G.tocka(p.set(G.pos[j], G.pos[j + 1], G.pos[j + 2]), n, 0.42, PUNO);
  }
  for (let i = 0; i < N; i++) G.idx.push(dno, dno + 1 + i, dno + 2 + i);
  if (grane) {
    // dva vijenca grana: gornji kraći, donji do ruba
    for (const [br, y0, y1, dulj, sir] of [[Math.round(N * 0.62), 0.12, -0.5, 1.16, 0.3], [Math.round(N * 0.42), 0.42, -0.08, 0.72, 0.24]]) {
      for (let i = 0; i < br; i++) {
        const a = (i / br) * Math.PI * 2 + r() * 0.3 + y0;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const D = dulj * (0.88 + r() * 0.24);
        const pad = (r() - 0.5) * 0.12;
        const kos = (r() - 0.5) * 0.24;
        const b = G.pos.length / 3;
        const ton = 0.84 + r() * 0.3;
        for (let j = 0; j < 3; j++) {
          const t = j / 2;
          const d = 0.06 + t * D;
          const y = y0 + (y1 + pad - y0) * (t * 0.75 + t * t * 0.25) + (j === 2 ? 0.05 : 0);
          for (const q of [-1, 1]) {
            p.set(c * d - s * sir * q, y - Math.abs(q) * 0.03 + kos * q * sir, s * d + c * sir * q);
            n.set(c * 0.55, 0.82, s * 0.55).normalize();
            G.tocka(p, n, ton * (0.62 + t * 0.62), [0.505 + ((q + 1) / 2) * 0.49, 0.04 + t * 0.94]);
          }
        }
        G.idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4);
      }
    }
  }
  const g = G.gotovo();
  jele.set(kljuc, g);
  return g;
}

// Vrba: zavjesa tankih grana koja pada iz luka (polumjer 1, visina 1, sredina u 0)
let vrba = null;
function vrbaGeo() {
  if (vrba) return vrba;
  const r = slucaj(4242);
  const G = mreza();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39996;
    const R = 0.35 + 0.62 * Math.sqrt((i + 0.5) / 26);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const kr = -0.62 - r() * 0.3 + (1 - R) * 0.4;
    const sir = 0.2 + r() * 0.1;
    const b = G.pos.length / 3;
    const ton = 0.8 + r() * 0.3;
    const put = [[0.1, 0.5], [0.72, 0.52], [1.0, 0.18], [1.06, kr]];
    put.forEach(([k, y], j) => {
      for (const q of [-1, 1]) {
        p.set(c * R * k - s * sir * q, y, s * R * k + c * sir * q);
        n.set(c * 0.7, 0.75 - j * 0.12, s * 0.7).normalize();
        G.tocka(p, n, ton * (0.78 + j * 0.13), [0.1 + ((q + 1) / 2) * 0.3, 0.06 + (1 - j / 3) * 0.9]);
      }
    });
    for (let j = 0; j < 3; j++) { const k = b + j * 2; G.idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  vrba = G.gotovo();
  return vrba;
}

// Deblo: prošireno korijenje, blago savijeno, s granama koje ulaze u krošnju.
// rg i rd = polumjer gore i dolje, h = visina, sredina u 0 kao kod valjka koji zamjenjuje.
const debla = new Map();
export function debloGeo(rg, rd, h, sjeme = 1, grana = 5) {
  const kljuc = `${rg}|${rd}|${h}|${sjeme}|${grana}`;
  if (debla.has(kljuc)) return debla.get(kljuc);
  const r = slucaj(sjeme * 577 + 3);
  const G = mreza();
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const sx = (r() - 0.5) * rd * 0.9;
  const sz = (r() - 0.5) * rd * 0.9;
  const sred = (t) => [Math.sin(t * Math.PI) * sx, Math.sin(t * Math.PI) * sz];
  const S = 9;
  const R = [0, 0.05, 0.14, 0.4, 0.7, 1, 1.12];
  R.forEach((t) => {
    const [cx, cz] = sred(Math.min(1, t));
    const sirina = (rd + (rg - rd) * Math.min(1, t)) * (1 + 0.75 * Math.exp(-t * 15)) * (t > 1 ? 0.6 : 1);
    for (let i = 0; i <= S; i++) {
      const a = ((i % S) / S) * Math.PI * 2;
      const zila = 1 + (0.09 + 0.24 * Math.exp(-t * 13)) * Math.sin(a * 4 + sjeme);
      p.set(cx + Math.cos(a) * sirina * zila, -h / 2 + t * h - (t ? 0 : 0.06), cz + Math.sin(a) * sirina * zila);
      G.tocka(p, n.set(Math.cos(a), 0.1, Math.sin(a)).normalize(), 0.72 + 0.28 * Math.min(1, t * 3), [i / S, t]);
    }
  });
  for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < S; i++) {
    const a = k * (S + 1) + i;
    G.idx.push(a, a + S + 1, a + 1, a + 1, a + S + 1, a + S + 2);
  }
  const os = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let g = 0; g < grana; g++) {
    const a = g * 2.4 + sjeme;
    const t0 = 0.66 + (g / grana) * 0.36;
    const [cx, cz] = sred(t0);
    const L = h * (0.34 + r() * 0.14);
    const od = new THREE.Vector3(cx, -h / 2 + t0 * h, cz);
    os.set(Math.cos(a) * 0.72, 0.75, Math.sin(a) * 0.72).normalize();
    u.set(0, 1, 0).cross(os).normalize();
    v.crossVectors(os, u);
    const b = G.pos.length / 3;
    for (let j = 0; j < 3; j++) {
      const t = j / 2;
      for (let i = 0; i <= 5; i++) {
        const k = ((i % 5) / 5) * Math.PI * 2;
        n.copy(u).multiplyScalar(Math.cos(k)).addScaledVector(v, Math.sin(k));
        p.copy(od).addScaledVector(os, t * L).addScaledVector(n, rg * (0.5 - t * 0.34));
        p.y += t * t * L * 0.12;
        G.tocka(p, n, 0.85, [i / 5, t]);
      }
    }
    for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) {
      const q = b + j * 6 + i;
      G.idx.push(q, q + 1, q + 6, q + 1, q + 7, q + 6);
    }
  }
  const geo = G.gotovo();
  debla.set(kljuc, geo);
  return geo;
}

const listMat = new Map();
export function lisnati(boja, lisce, bijela = false) {
  const kljuc = bijela ? `bijela|${lisce}` : `${boja}|${lisce}`;
  if (listMat.has(kljuc)) return listMat.get(kljuc);
  const c = new THREE.Color(boja);
  if (bijela) c.setRGB(1, 1, 1); // boju tada nosi svaka krošnja za sebe
  else if (lisce) {
    // malo življe i svjetlije od starih kugli, jer lišće samo sebi baca sjenu
    const h = {};
    c.getHSL(h);
    c.setHSL(h.h, Math.min(1, h.s * 1.12), Math.min(0.62, h.l * 1.3));
  }
  const m = new THREE.MeshLambertMaterial({ color: c, vertexColors: true, side: THREE.DoubleSide });
  m.map = tekstura();
  m.alphaTest = 0.42;
  m.userData.unique = true;
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.uniforms.uVjetar = VJETAR;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uVjetar;')
      .replace(
        '#include <project_vertex>',
        `vec4 bsW = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  bsW = instanceMatrix * bsW;
#endif
  bsW = modelMatrix * bsW;
  float bsF = uVjetar * 1.5 + bsW.x * 0.35 + bsW.z * 0.27;
  float bsJ = ${lisce ? '1.0' : '0.45'};
  vec3 bsP = vec3( sin( bsF ) * 0.06 + sin( uVjetar * 3.7 + bsW.x * 2.1 + bsW.y * 1.7 ) * 0.025, sin( uVjetar * 2.9 + bsW.z * 2.3 ) * 0.02, cos( bsF * 0.8 ) * 0.05 + sin( uVjetar * 4.3 + bsW.z * 2.7 ) * 0.02 ) * bsJ;
  bsW.xyz += bsP;
  vec4 mvPosition = viewMatrix * bsW;
  gl_Position = projectionMatrix * mvPosition;`,
      );
    {
      sh.fragmentShader = sh.fragmentShader
        // u daljini se listići stope u prozirno, pa bi krošnja prorijedila: pojačaj prekrivenost
        .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
{ vec2 bsT = vMapUv * vec2( ${SL * 2}.0, ${SL}.0 ); float bsMip = max( 0.0, 0.5 * log2( max( dot( dFdx( bsT ), dFdx( bsT ) ), dot( dFdy( bsT ), dFdy( bsT ) ) ) ) ); diffuseColor.a *= 1.0 + bsMip * 0.28; }
#endif`)
        // obje strane lista svijetle jednako
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;')
        // sunce prosijava kroz lišće
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  float bsProsj = pow( max( 0.0, dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ) ), 3.0 );
  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * bsProsj * 0.16 * vec3( 1.1, 1.0, 0.45 );
#endif`,
        );
    }
  };
  m.customProgramCacheKey = () => (lisce ? 'bsList' : 'bsJela');
  listMat.set(kljuc, m);
  return m;
}

// ------------------------------------------------------------------ tlo
const TLO_IMENA = /ground|teren|tlo/i;
export function doradiTlo(m) {
  if (!m || m.userData.doradeno || m.type !== 'MeshLambertMaterial' || m.transparent) return;
  m.userData.doradeno = true;
  m.userData.unique = true;
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBsSv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBsSv = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBsSv;\n${SUM_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec2 bp = vBsSv.xz;
  float velik = bsSum( bp * 0.045 ) * 0.6 + bsSum( bp * 0.13 + 11.0 ) * 0.4;
  float sitan = bsSum( bp * 1.3 + 3.0 ) * 0.5 + bsSum( bp * 5.5 ) * 0.5;
  float zeleno = smoothstep( 0.0, 0.06, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) );
  vec3 topla = diffuseColor.rgb * vec3( 1.16, 1.07, 0.78 );
  vec3 hladna = diffuseColor.rgb * vec3( 0.8, 0.93, 0.86 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( hladna, topla, velik ), 0.75 * zeleno + 0.12 );
  diffuseColor.rgb *= 0.9 + 0.2 * sitan;
}`,
      );
  };
  m.customProgramCacheKey = () => 'bsTlo';
}

// ------------------------------------------------------------------ prolaz kroz svijet
const hsl = {};
function zeleno(m) {
  if (!m?.color || m.type !== 'MeshLambertMaterial' || m.map || m.transparent || m.vertexColors) return false;
  m.color.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.h > 0.18 && hsl.h < 0.45 && hsl.s > 0.12 && hsl.l < 0.62;
}
const tM = new THREE.Matrix4();
const tP = new THREE.Vector3();
const tQ = new THREE.Quaternion();
const tS = new THREE.Vector3();

export function uljepsajPrirodu(root) {
  const zamjene = [];
  const debla = [];
  const sitno = [];
  const stabla = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.userData.bezKrosnje) return;
    const g = o.geometry;
    if (g?.userData.sitno && o.isInstancedMesh) {
      sitno.push(o);
      return;
    }
    const p = g?.parameters || {};
    if (TLO_IMENA.test(o.name)) doradiTlo(o.material);
    if (o.isInstancedMesh && g.type === 'CylinderGeometry' && p.height >= 1.9 && !o.name && o.count > 40) debla.push(o);
    if (g.type === 'CylinderGeometry' && drvenasto(o.material) && p.height >= 1.3 && p.radiusTop < p.radiusBottom && p.radiusTop > 0.1 && p.radiusBottom < 0.6 && p.radialSegments <= 8 && !p.openEnded) stabla.push(o);
    if (!zeleno(o.material)) return;
    if (o.isInstancedMesh) {
      o.getMatrixAt(0, tM);
      tM.decompose(tP, tQ, tS);
    } else o.getWorldScale(tS);
    const mjera = Math.max(tS.x, tS.y, tS.z);
    if (g.type === 'IcosahedronGeometry' || g.type === 'SphereGeometry' || g.type === 'DodecahedronGeometry') {
      const R = p.radius * mjera;
      // premalo = cvijet ili ukras, preveliko = brdo u daljini
      if (R < 0.45 || (p.phiLength && p.phiLength < 6) || (p.thetaLength && p.thetaLength < 3)) return;
      if (R > 6) {
        zamjene.push([o, 'brdo']);
        return;
      }
      zamjene.push([o, 'krosnja', p.radius]);
    } else if (g.type === 'ConeGeometry' && p.radius * mjera > 0.6 && p.height * mjera > 1.4 && !p.openEnded) {
      zamjene.push([o, o.name === 'vrba' ? 'vrba' : 'jela', p.radius, p.height]);
    }
  });
  let i = 0;
  const gotove = new Map();
  for (const [o, vrsta, R, H] of zamjene) {
    i++;
    if (vrsta === 'brdo') {
      const m = o.material.clone();
      m.flatShading = false;
      doradiTlo(m);
      o.material = m;
      continue;
    }
    const oblik = i % 4;
    const kljuc = `${vrsta}|${R}|${H}|${oblik}|${o.isInstancedMesh ? 1 : 0}`;
    let geo = gotove.get(kljuc);
    if (!geo) {
      geo = vrsta === 'jela' ? jelaGeo(oblik, 18).clone().scale(R, H, R) : vrsta === 'vrba' ? vrbaGeo().clone().scale(R, H, R) : krosnjaGeo(oblik + 1, o.isInstancedMesh ? 34 : 40).clone().scale(R * 1.06, R * 1.06, R * 1.06);
      geo.computeBoundingSphere();
      if (o.isInstancedMesh) {
        // jednostavniji oblik za šumu u daljini (bira ga dalje.js)
        const d = vrsta === 'jela' ? jelaGeo(oblik, 10).clone().scale(R, H, R) : krosnjaGeo(oblik + 1, 13, 0).clone().scale(R * 1.06, R * 1.06, R * 1.06);
        d.computeBoundingSphere();
        geo.userData = { daleko: d };
        d.userData = { blizu: geo };
      }
      gotove.set(kljuc, geo);
    }
    const boja = o.material.color.getHex();
    o.geometry = geo;
    o.material = lisnati(boja, vrsta !== 'jela');
    o.userData.krosnja = true;
    if (o.isInstancedMesh) o.boundingSphere = null;
  }
  // velike šume: razdijeli na komade, da se ne crta ono što kamera ne vidi
  spojiSume(root, zamjene.filter(([x]) => x.isInstancedMesh && !x.name && x.count > 60));
  for (const o of zamijeniDebla(root, stabla)) razdijeli(o);
  for (const o of sitno) razdijeli(o);
  for (const o of debla) if (o.parent && !o.userData.deblo) razdijeli(o);
}

function drvenasto(m) {
  if (!m?.color || m.type !== 'MeshLambertMaterial' || m.map || m.transparent || m.vertexColors) return false;
  m.color.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.h < 0.17 && hsl.l < 0.72;
}
const kore = new Map();
function kora(m) {
  const k = m.color.getHex();
  if (!kore.has(k)) {
    const n = povrsina(new THREE.MeshLambertMaterial({ color: k, vertexColors: true }), 'kora');
    n.userData.unique = true;
    kore.set(k, n);
  }
  return kore.get(k);
}
// Valjak ispod krošnje postane pravo deblo. Stup, kolac i bačva nemaju krošnju, pa ostaju.
function zamijeniDebla(root, popis) {
  const sume = [];
  let i = 0;
  for (const o of popis) {
    const { radiusTop: a, radiusBottom: b, height: h } = o.geometry.parameters;
    if (o.isInstancedMesh) {
      if (o.name || o.count < 12) continue;
    } else if (!o.parent.children.some((c) => c.userData.krosnja)) continue;
    const g = debloGeo(a, b, h, (i++ % 3) + 1, h > 2.4 ? 5 : 0);
    if (o.isInstancedMesh) {
      const d = o.geometry.clone();
      d.setAttribute('color', new THREE.BufferAttribute(new Float32Array(d.attributes.position.count * 3).fill(0.9), 3));
      g.userData.daleko ||= d;
      d.userData.blizu = g;
      sume.push(o);
    }
    o.geometry = g;
    o.material = kora(o.material);
    o.userData.deblo = true;
    if (o.isInstancedMesh) o.boundingSphere = null;
  }
  return sume;
}

// Sve krošnje istog oblika u istom komadu zemlje idu u jedan crtež, svaka sa svojom bojom.
function spojiSume(root, popis) {
  const grupe = new Map();
  const c = new THREE.Color();
  const mj = new THREE.Vector3();
  root.updateMatrixWorld(true);
  const natrag = new THREE.Matrix4().copy(root.matrixWorld).invert();
  popis.forEach(([o, vrsta, R, H], red) => {
    const jela = vrsta === 'jela';
    if (jela) mj.set(R, H, R);
    else mj.setScalar(R * 1.06);
    const sjena = o.castShadow;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, tM);
      const m = new THREE.Matrix4().multiplyMatrices(natrag, o.matrixWorld).multiply(tM).scale(mj);
      c.copy(o.material.color);
      if (o.instanceColor) c.multiply(new THREE.Color().fromBufferAttribute(o.instanceColor, i));
      const kljuc = `${jela ? 'jela' : 'krosnja'}|${red % 2}|${sjena}|${Math.floor(m.elements[12] / KOMAD)}|${Math.floor(m.elements[14] / KOMAD)}`;
      if (!grupe.has(kljuc)) grupe.set(kljuc, { jela, oblik: red % 2, sjena, list: [] });
      grupe.get(kljuc).list.push([m, c.clone()]);
    }
    o.parent.remove(o);
  });
  for (const { jela, oblik, sjena, list } of grupe.values()) {
    const geo = jela ? jelaGeo(oblik, 18) : krosnjaGeo(oblik + 1, 34);
    if (!geo.userData.daleko) {
      const d = jela ? jelaGeo(oblik, 10) : krosnjaGeo(oblik + 1, 13, 0);
      geo.userData = { daleko: d };
      d.userData = { blizu: geo };
    }
    const im = new THREE.InstancedMesh(geo, lisnati(0, !jela, true), list.length);
    list.forEach(([m, b], i) => {
      im.setMatrixAt(i, m);
      im.setColorAt(i, b);
    });
    im.castShadow = sjena;
    im.receiveShadow = true;
    im.userData = { krosnja: true, komad: true };
    im.computeBoundingSphere();
    root.add(im);
  }
}

const KOMAD = 64;
function razdijeli(im) {
  const grupe = new Map();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, tM);
    const k = `${Math.floor(tM.elements[12] / KOMAD)}|${Math.floor(tM.elements[14] / KOMAD)}`;
    if (!grupe.has(k)) grupe.set(k, []);
    grupe.get(k).push(i);
  }
  if (grupe.size < 2) return;
  const roditelj = new THREE.Group();
  roditelj.position.copy(im.position);
  roditelj.quaternion.copy(im.quaternion);
  roditelj.scale.copy(im.scale);
  const c = new THREE.Color();
  for (const list of grupe.values()) {
    const m = new THREE.InstancedMesh(im.geometry, im.material, list.length);
    list.forEach((i, k) => {
      im.getMatrixAt(i, tM);
      m.setMatrixAt(k, tM);
      if (im.instanceColor) {
        im.getColorAt(i, c);
        m.setColorAt(k, c);
      }
    });
    m.castShadow = im.castShadow;
    m.receiveShadow = im.receiveShadow;
    m.userData = { ...im.userData, komad: true };
    m.computeBoundingSphere();
    roditelj.add(m);
  }
  im.parent.add(roditelj);
  im.parent.remove(im);
}
