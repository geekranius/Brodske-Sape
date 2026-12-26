// Ljudi za ultra grafiku: tijelo, lice, kosa i odjeća u ljudskim omjerima. Oblik se računa iz
// istih podataka (npc.look) kao i jednostavni lik iz likovi.js, pa svaki stari i novi lik dobije
// svoje tijelo bez ručnog posla. Zglobovi ostaju isti, a jednostavni lik samo se sakrije.
import * as THREE from 'three';
import { ploha, materijaliKose } from './krzno.js';
import { dodajKameru } from './izgled.js';
import { povrsina } from './povrsine.js';
import { izvorno } from './jezik.js';

// visoka grafika: krupnija mreža, bez slojeva vlasi i bliže; ultra: sve
let puno = true;
export function postaviLjude(ultra) {
  puno = ultra;
}
/** Dalje od ovoga ostaje jednostavni lik. */
export const ljudiBlizu = () => (puno ? 38 : 24);
const TIJELO = 0;
const GLAVA = 1;
const LAKAT = { [-1]: 4, 1: 5 };
const RUKA = { [-1]: 2, 1: 3 };

// ------------------------------------------------------------------ oblici
const klamp = THREE.MathUtils.clamp;
const glatko = THREE.MathUtils.smoothstep;
function elipsoid(c, r) {
  const [a, b, d] = r;
  return {
    c, R: Math.max(a, b, d),
    f(x, y, z) {
      x -= c[0]; y -= c[1]; z -= c[2];
      const k0 = Math.sqrt((x / a) ** 2 + (y / b) ** 2 + (z / d) ** 2);
      const k1 = Math.sqrt((x / (a * a)) ** 2 + (y / (b * b)) ** 2 + (z / (d * d)) ** 2);
      return k1 < 1e-6 ? -Math.min(a, b, d) : (k0 * (k0 - 1)) / k1;
    },
  };
}
function ud(a, b, r0, r1 = r0) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9;
  return {
    c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], R: Math.sqrt(L) / 2 + Math.max(r0, r1),
    f(x, y, z) {
      x -= a[0]; y -= a[1]; z -= a[2];
      const t = klamp((x * d[0] + y * d[1] + z * d[2]) / L, 0, 1);
      return Math.hypot(x - d[0] * t, y - d[1] * t, z - d[2] * t) - (r0 + (r1 - r0) * t);
    },
  };
}
function obruc(c, rx, rz, r, nagib = 0) {
  return {
    c, R: Math.max(rx, rz) + r + 0.02,
    f(x, y, z) {
      x -= c[0]; z -= c[2]; y -= c[1] + z * nagib;
      const l = Math.hypot(x / rx, z / rz) || 1e-6;
      return Math.hypot((l - 1) * Math.min(rx, rz), y) - r;
    },
  };
}
// k = mekoća spoja, kost = zglob koji dio pomiče
const plus = (o, k = 0.02, kost = TIJELO) => ({ ...o, k, kost });
const minus = (o, k = 0.01) => ({ ...o, k, neg: true });

function sum3(x, y, z) {
  const h = (i, j, k) => {
    const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const i = Math.floor(x); const j = Math.floor(y); const k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i); const v = s(y - j); const w = s(z - k);
  const m = (a, b, t) => a + (b - a) * t;
  return m(
    m(m(h(i, j, k), h(i + 1, j, k), u), m(h(i, j + 1, k), h(i + 1, j + 1, k), u), v),
    m(m(h(i, j, k + 1), h(i + 1, j, k + 1), u), m(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w,
  );
}

/** Dijelovi se stope u jednu mrežu. rub(x,y,z) reže (rukav, porub), nabor pomiče plohu. */
function izlij(dijelovi, vel, { rub = null, nabor = null, tanko = false } = {}) {
  if (!puno && !tanko) vel *= vel < 0.0045 ? 1.25 : 1.5; // lice zadrži više detalja
  const a = [Infinity, Infinity, Infinity];
  const b = [-Infinity, -Infinity, -Infinity];
  for (const d of dijelovi) {
    if (d.neg) continue;
    for (let i = 0; i < 3; i++) {
      a[i] = Math.min(a[i], d.c[i] - d.R);
      b[i] = Math.max(b[i], d.c[i] + d.R);
    }
  }
  const kut = new THREE.Vector3(...a).subScalar(vel * 4);
  const [nx, ny, nz] = b.map((v, i) => Math.ceil((v - kut.getComponent(i)) / vel) + 5);
  const F = new Float32Array(nx * ny * nz).fill(0.2);
  for (const d of dijelovi) {
    const R = d.R + d.k + vel * 3;
    const o = (i, n) => [Math.max(0, Math.floor((d.c[i] - R - kut.getComponent(i)) / vel)), Math.min(n - 1, Math.ceil((d.c[i] + R - kut.getComponent(i)) / vel))];
    const [x0, x1] = o(0, nx);
    const [y0, y1] = o(1, ny);
    const [z0, z1] = o(2, nz);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
      let i = (z * ny + y) * nx + x0;
      for (let x = x0; x <= x1; x++, i++) {
        let v = d.f(kut.x + x * vel, kut.y + y * vel, kut.z + z * vel);
        const s = F[i];
        if (d.neg) {
          v = -v;
          const h = Math.max(d.k - Math.abs(s - v), 0) / d.k;
          F[i] = Math.max(s, v) + h * h * d.k * 0.25;
        } else {
          const h = Math.max(d.k - Math.abs(s - v), 0) / d.k;
          F[i] = Math.min(s, v) - h * h * d.k * 0.25;
        }
      }
    }
  }
  if (rub || nabor) {
    for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) {
      if (F[i] > 0.05) continue;
      const X = kut.x + x * vel; const Y = kut.y + y * vel; const Z = kut.z + z * vel;
      if (nabor && F[i] > -0.05) F[i] += nabor(X, Y, Z);
      if (rub) F[i] = Math.max(F[i], rub(X, Y, Z));
    }
  }
  const { pos, idx } = ploha(F, nx, ny, nz, kut, vel);
  const n = pos.length / 3;
  const nor = new Float32Array(n * 3);
  const N = new THREE.Vector3();
  const uzmi = (x, y, z) => {
    x = klamp((x - kut.x) / vel, 0, nx - 1.001); y = klamp((y - kut.y) / vel, 0, ny - 1.001); z = klamp((z - kut.z) / vel, 0, nz - 1.001);
    const i = x | 0; const j = y | 0; const k = z | 0;
    x -= i; y -= j; z -= k;
    const q = (k * ny + j) * nx + i; const s = nx * ny;
    const r = (o) => (F[q + o] * (1 - x) + F[q + o + 1] * x) * (1 - y) + (F[q + o + nx] * (1 - x) + F[q + o + nx + 1] * x) * y;
    return r(0) * (1 - z) + r(s) * z;
  };
  const e = vel * 0.8;
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3]; const y = pos[i * 3 + 1]; const z = pos[i * 3 + 2];
    N.set(uzmi(x + e, y, z) - uzmi(x - e, y, z), uzmi(x, y + e, z) - uzmi(x, y - e, z), uzmi(x, y, z + e) - uzmi(x, y, z - e)).normalize().toArray(nor, i * 3);
  }
  // težine zglobova: točka prati dio kojem je najbliža, a na spoju se udio prelijeva
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  const plusi = dijelovi.filter((d) => !d.neg);
  const u = new Float32Array(6);
  const jedna = plusi.every((d) => d.kost === plusi[0].kost) ? plusi[0].kost : -1;
  for (let i = 0; i < n; i++) {
    if (jedna >= 0) {
      si[i * 4] = jedna;
      sw[i * 4] = 1;
      continue;
    }
    u.fill(9);
    let naj = 9;
    for (const d of plusi) {
      const v = d.f(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      if (v < u[d.kost]) u[d.kost] = v;
      if (v < naj) naj = v;
    }
    const red = [0, 1, 2, 3, 4, 5].sort((p, q) => u[p] - u[q]).slice(0, 4);
    const t = red.map((k) => Math.exp((naj - u[k]) / 0.017));
    const zb = t.reduce((p, q) => p + q, 0);
    red.forEach((k, j) => {
      si[i * 4 + j] = k;
      sw[i * 4 + j] = t[j] / zb;
    });
  }
  return { pos: new Float32Array(pos), nor, idx, si, sw, n };
}

// više mreža u jednu; svaka dobije boju po točki i mjesto na slici lica
function slozi(komadi) {
  const n = komadi.reduce((s, k) => s + k.m.n, 0);
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3); const nor = new Float32Array(n * 3); const col = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2); const si = new Uint16Array(n * 4); const sw = new Float32Array(n * 4);
  const idx = [];
  let o = 0;
  const c = new THREE.Color();
  for (const { m, boja, uv: fuv } of komadi) {
    pos.set(m.pos, o * 3); nor.set(m.nor, o * 3); si.set(m.si, o * 4); sw.set(m.sw, o * 4);
    for (let i = 0; i < m.n; i++) {
      const p = [m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2]];
      if (boja.isColor) c.copy(boja);
      else boja(c, ...p);
      c.toArray(col, (o + i) * 3);
      if (fuv) uv.set(fuv(...p), (o + i) * 2);
    }
    for (const i of m.idx) idx.push(i + o);
    o += m.n;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ osobine lika
export function zensko(npc) {
  const ime = (izvorno(npc.name) || '').trim().split(' ').pop();
  if (!ime) return (parseInt(String(npc.id).match(/\d+/)?.[0] || '0', 10) % 2) === 1;
  return /a$/i.test(ime) && !/^(luka|joža|joza|nikola|jura|ivica|matija)$/i.test(ime);
}
function osobine(npc) {
  const l = npc.look || {};
  const id = String(npc.id || 'x');
  let s = 7;
  // isti lik u drugom kraju (npr. tomo i tomo_loz) mora imati isto lice, pa sjeme ide iz imena
  for (const z of izvorno(npc.name) || id) s = (s * 31 + z.charCodeAt(0)) >>> 0;
  const sl = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const hsl = new THREE.Color(l.hair || 0x3a2a1e).getHSL({}, THREE.SRGBColorSpace);
  const z = zensko(npc);
  const dijete = (npc.scale && npc.scale < 0.9) || /dijete/.test(id) || /dječak|djevojčica|mali|mala/i.test(izvorno(npc.name) || '');
  const star = !dijete && (/baka|djed|kumica/i.test(izvorno(npc.name) || '') || (hsl.s < 0.22 && hsl.l > 0.5));
  const snijeg = /papuk|led|nevenka|vjeko/.test(id);
  const mlad = !star && !dijete;
  return {
    l, id, z, dijete, star, snijeg, sl,
    glava: dijete ? 1.16 : 1.05,
    celjust: (z ? 0.9 : 1.04) + sl() * 0.08,
    nos: (z ? 0.88 : 1.02) + sl() * 0.2 + (star ? 0.08 : 0),
    trbuh: star && !z ? 0.7 : z ? 0 : sl() * 0.25,
    brkovi: !z && !dijete && (/jozo|duro|stipo|stipe|stanko|joza|roko|kapetan|luka$/.test(id) || sl() < 0.18),
    brada: !z && !dijete && (/kapetan|luka$|marin|vjeko|tomo/.test(id) || sl() < 0.22),
    oci: [0x5b3a20, 0x4a6b7c, 0x6b7a4a, 0x3e2a1a, 0x7a5a30][Math.floor(sl() * 5)],
    kratki: !snijeg && !star && sl() < 0.55,
    suknja: z && !dijete && !snijeg && (star || !!l.apron),
    kosulja: !snijeg && !dijete && sl() < (z ? 0.45 : 0.7),
    kosa: !z ? 'kratka' : star ? 'pundja' : dijete || sl() < 0.35 ? 'rep' : 'duga',
    kapa: l.bozicna ? 'vunena' : !l.hat ? null : snijeg ? 'vunena' : star || l.apron || /duro|stipo|stipe|iva|kata|marin|ivo|pavo|evica|ljubica|cico|iskra/.test(id) ? 'sesir' : 'silterica',
    mlad,
  };
}

// ------------------------------------------------------------------ glava (y gore, z naprijed)
const OKO = [0.0325, 0.015, 0.071];
const OKO_R = 0.0143;
function glava(o) {
  const c = o.celjust; const n = o.nos; const z = o.z || o.dijete; const d = o.dijete;
  const A = [plus(elipsoid([0, 0.045, -0.014], [0.0765, 0.094, 0.097]), 0.02, GLAVA)];
  const g = (ob, k) => A.push(plus(ob, k, GLAVA));
  g(elipsoid([0, -0.018, 0.024], [0.062 * c, d ? 0.078 : 0.088, 0.066]), 0.035);
  for (const s of [-1, 1]) {
    g(ud([s * 0.05 * c, -0.04, 0.0], [s * 0.012, d ? -0.076 : -0.086, 0.062], z ? 0.016 : 0.021, 0.016), 0.032);
    g(elipsoid([s * 0.044 * c, -0.0145, 0.0585], [0.0225, 0.0175, 0.0185]), 0.03); // jagodice
    g(ud([s * 0.012, 0.037, 0.0855], [s * 0.05, 0.037, 0.066], z ? 0.0075 : 0.0105), 0.022); // čeona kost
  }
  g(elipsoid([0, d ? -0.08 : -0.09, 0.07], [z ? 0.014 : 0.02, 0.014, 0.013]), 0.022);
  for (const s of [-1, 1]) A.push(minus(elipsoid([s * OKO[0], OKO[1], 0.094], [0.0195, 0.0135, 0.0175]), 0.012));
  // kapak i podočnjak: meki rub oko oka
  for (const s of [-1, 1]) g(elipsoid([s * (OKO[0] + 0.001), OKO[1], 0.069], [0.0182, 0.0156, 0.0126]), 0.006);
  g(ud([0, 0.024, 0.081], [0, -0.02, 0.0925 + 0.012 * n], 0.0075, 0.0095 * n), 0.014);
  g(elipsoid([0, -0.022, 0.095 + 0.0125 * n], [0.0105 * n, 0.0095, 0.0098]), 0.009);
  for (const s of [-1, 1]) {
    g(elipsoid([s * 0.0115 * n, -0.0265, 0.0955], [0.0074, 0.0068, 0.0095]), 0.007);
    A.push(minus(elipsoid([s * 0.0062 * n, -0.0335, 0.102], [0.0036, 0.0032, 0.005]), 0.003));
  }
  // usne: luk gornje, punija donja, crta između
  const u = o.z ? 1.18 : 1;
  for (const s of [-1, 1]) {
    g(ud([s * 0.0275, -0.0462, 0.0765], [s * 0.004, -0.0495, 0.0925], 0.003, 0.0052 * u), 0.007);
    g(ud([s * 0.0255, -0.0496, 0.0765], [0, -0.0605, 0.0905], 0.0032, 0.0062 * u), 0.006);
    A.push(minus(ud([s * 0.0285, -0.0452, 0.085], [0, -0.0553, 0.1005], 0.0012, 0.0016), 0.003));
    // uho
    g(elipsoid([s * 0.0805, 0.004, -0.012], [0.0075, 0.03, 0.0175]), 0.008);
    A.push(minus(elipsoid([s * 0.0885, 0.008, -0.007], [0.0055, 0.0175, 0.0095]), 0.004));
  }
  return A;
}

function mjestoLica(H) {
  // slika lica projicira se sprijeda; točke straga padnu na njezin bijeli rub
  return (x, y, z, nx, ny, nz) => {
    const px = x / H.s; const py = (y - H.y) / H.s; const pz = z / H.s;
    const u = pz < 0.012 || nz < -0.25 ? (px < 0 ? 0.004 : 0.996) : 0.5 + px / 0.2;
    return [klamp(u, 0.004, 0.996), klamp((py + 0.14) / 0.28, 0.004, 0.996)];
  };
}

function slikaLica(o) {
  const V = 512;
  const pl = document.createElement('canvas');
  pl.width = pl.height = V;
  const c = pl.getContext('2d');
  c.fillStyle = '#fff';
  c.fillRect(0, 0, V, V);
  const X = (x) => (0.5 + x / 0.2) * V;
  const Y = (y) => (1 - (y + 0.14) / 0.28) * V;
  const mm = V / 200; // točaka po milimetru (vodoravno)
  c.globalCompositeOperation = 'multiply';
  const mrlja = (x, y, rx, ry, boja, jako) => {
    c.save();
    c.translate(X(x), Y(y));
    c.scale(rx * mm, ry * mm * 0.714);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${boja},${jako})`);
    g.addColorStop(0.5, `rgba(${boja},${jako * 0.6})`);
    g.addColorStop(1, `rgba(${boja},0)`);
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  const { sl } = o;
  // rumenilo: obrazi, nos, brada; sjena oko očiju
  for (const s of [-1, 1]) {
    mrlja(s * 0.045, -0.02, 24, 22, '236,150,135', o.z || o.dijete ? 0.55 : 0.38);
    mrlja(s * OKO[0], OKO[1] + 0.001, 21, 15, '205,150,138', 0.32);
    mrlja(s * 0.024, OKO[1] - 0.012, 12, 6, '170,120,125', o.star ? 0.5 : 0.22);
    mrlja(s * 0.0065, -0.0325, 4.4, 3.2, '70,30,25', 0.95);
  }
  mrlja(0, -0.022, 15, 14, '232,150,135', 0.5);
  mrlja(0, -0.09, 18, 12, '240,175,160', 0.3);
  // pore i pjegice
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = `rgba(${190 + sl() * 30},${140 + sl() * 30},${120 + sl() * 30},${sl() * 0.13})`;
    c.fillRect(40 + sl() * (V - 80), sl() * V, 1 + sl() * 2, 1 + sl() * 2);
  }
  if (o.dijete || (o.z && sl() < 0.4)) {
    for (let i = 0; i < 70; i++) {
      const x = (sl() + sl() + sl() - 1.5) * 0.06;
      c.fillStyle = `rgba(170,105,70,${0.15 + sl() * 0.3})`;
      c.beginPath();
      c.arc(X(x), Y(-0.012 + (sl() - 0.5) * 0.03), 0.8 + sl() * 1.1, 0, 7);
      c.fill();
    }
  }
  // usne
  c.filter = 'blur(1.3px)';
  c.fillStyle = o.z && !o.dijete ? 'rgba(226,128,128,0.62)' : 'rgba(226,158,146,0.5)';
  c.beginPath();
  c.moveTo(X(-0.0295), Y(-0.0462));
  c.quadraticCurveTo(X(-0.012), Y(-0.047), X(-0.0045), Y(-0.0447));
  c.quadraticCurveTo(X(0), Y(-0.0465), X(0.0045), Y(-0.0447));
  c.quadraticCurveTo(X(0.012), Y(-0.047), X(0.0295), Y(-0.0462));
  c.quadraticCurveTo(X(0.012), Y(-0.0668), X(0), Y(-0.0672));
  c.quadraticCurveTo(X(-0.012), Y(-0.0668), X(-0.0295), Y(-0.0462));
  c.fill();
  c.strokeStyle = 'rgba(80,28,28,0.75)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(X(-0.0295), Y(-0.0452));
  c.quadraticCurveTo(X(0), Y(-0.0655), X(0.0295), Y(-0.0452));
  c.stroke();
  // bore
  if (o.star) {
    c.strokeStyle = 'rgba(140,85,70,0.5)';
    c.lineWidth = 1.7;
    const crta = (a, b, d) => { c.beginPath(); c.moveTo(X(a[0]), Y(a[1])); c.quadraticCurveTo(X(b[0]), Y(b[1]), X(d[0]), Y(d[1])); c.stroke(); };
    for (const s of [-1, 1]) {
      crta([s * 0.016, -0.026], [s * 0.029, -0.038], [s * 0.03, -0.058]);
      for (let i = -1; i < 2; i++) crta([s * 0.05, OKO[1] + i * 0.003], [s * 0.056, OKO[1] + i * 0.007], [s * 0.061, OKO[1] + i * 0.01]);
      crta([s * 0.02, 0.001], [s * 0.032, -0.004], [s * 0.044, 0.002]);
    }
    for (let i = 0; i < 3; i++) crta([-0.036, 0.062 + i * 0.011], [0, 0.066 + i * 0.011], [0.036, 0.062 + i * 0.011]);
  } else if (!o.dijete) {
    c.strokeStyle = 'rgba(160,100,85,0.22)';
    c.lineWidth = 2.4;
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.016), Y(-0.027)); c.quadraticCurveTo(X(s * 0.027), Y(-0.036), X(s * 0.029), Y(-0.05)); c.stroke(); }
  }
  c.filter = 'none';
  // sjenka brade
  if (!o.z && !o.dijete) {
    c.filter = 'blur(9px)';
    c.fillStyle = 'rgba(140,130,130,0.26)';
    c.beginPath();
    c.ellipse(X(0), Y(-0.078), 52 * mm, 30 * mm * 0.714, 0, 0, Math.PI * 2);
    c.fill();
    c.filter = 'none';
  }
  // obrve od dlačica
  const kosa = new THREE.Color(o.l.hair || 0x3a2a1e).lerp(new THREE.Color(0x2a1c14), o.star ? 0.15 : 0.45);
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = `#${kosa.getHexString()}`;
  const deb = o.z || o.dijete ? 0.85 : 1.3;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 230; i++) {
      const t = sl();
      const x = 0.012 + t * 0.039;
      const y = 0.0365 + Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.62) * 0.0065 - t * 0.0035 + (sl() - 0.5) * 0.0058 * deb * (1.1 - t * 0.7);
      const k = 0.5 + t * 1.3;
      const L = 0.0048;
      c.globalAlpha = 0.35 + sl() * 0.45;
      c.lineWidth = 0.7 + sl() * 0.7;
      c.beginPath();
      c.moveTo(X(s * x), Y(y));
      c.lineTo(X(s * (x + Math.sin(k) * L)), Y(y + Math.cos(k) * L * 0.8));
      c.stroke();
    }
  }
  c.globalAlpha = 1;
  const t = new THREE.CanvasTexture(pl);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const oci = new Map();
function slikaOka(boja) {
  if (oci.has(boja)) return oci.get(boja);
  const V = 128;
  const pl = document.createElement('canvas');
  pl.width = pl.height = V;
  const c = pl.getContext('2d');
  const b = new THREE.Color(boja);
  const tk = (k) => `#${b.clone().multiplyScalar(k).getHexString()}`;
  c.fillStyle = '#e9e3dc';
  c.fillRect(0, 0, V, V);
  const r = 30;
  const krug = (R, boj) => { c.fillStyle = boj; c.beginPath(); c.arc(64, 64, R, 0, 7); c.fill(); };
  krug(r + 1.5, tk(0.25));
  krug(r - 2, tk(1));
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * 6.283;
    c.strokeStyle = i % 3 ? tk(1.7) : tk(0.5);
    c.globalAlpha = 0.45;
    c.beginPath();
    c.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12);
    c.lineTo(64 + Math.cos(a) * (r - 4), 64 + Math.sin(a) * (r - 4));
    c.stroke();
  }
  c.globalAlpha = 1;
  krug(12.5, '#070505');
  // sjena gornjeg kapka i odsjaj neba
  const g = c.createLinearGradient(0, 26, 0, 66);
  g.addColorStop(0, 'rgba(40,20,15,0.7)');
  g.addColorStop(1, 'rgba(40,20,15,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, V, 66);
  c.fillStyle = 'rgba(255,255,255,0.92)';
  c.beginPath();
  c.ellipse(74, 53, 5, 4, 0, 0, 7);
  c.fill();
  const t = new THREE.CanvasTexture(pl);
  t.colorSpace = THREE.SRGBColorSpace;
  oci.set(boja, t);
  return t;
}

const okoGeo = new THREE.SphereGeometry(OKO_R, 20, 16);
{
  const p = okoGeo.attributes.position;
  for (let i = 0; i < p.count; i++) okoGeo.attributes.uv.setXY(i, 0.5 + p.getX(i) / OKO_R / 2, 0.5 + p.getY(i) / OKO_R / 2);
}
// kapak: dio kugle čiji rub prati bademasti oblik oka
function kapakGeo(gore, trepavice) {
  const N = 18; const M = 7;
  const pos = []; const col = []; const idx = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 2 - 1;
    const az = a * 1.25;
    const rub = (gore ? 0.44 : -0.36) * (1 - a * a) ** 0.7;
    for (let j = 0; j <= M; j++) {
      const t = j / M;
      const el = rub + (gore ? 1 : -1) * t * 1.15;
      const R = OKO_R * (j === 0 ? 1.03 : 1.1);
      pos.push(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R);
      const k = j < (gore ? 2 : 1) ? (gore ? (trepavice ? 0.06 : 0.2) : 0.5) : 0.86;
      col.push(k, k * (j < 2 ? 0.8 : 0.93), k * (j < 2 ? 0.75 : 0.9));
      if (i < N && j < M) {
        const q = i * (M + 1) + j;
        if (gore) idx.push(q, q + M + 1, q + 1, q + 1, q + M + 1, q + M + 2);
        else idx.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const kapci = [kapakGeo(false, false), kapakGeo(true, false), kapakGeo(true, true)];

// ------------------------------------------------------------------ kosa, brada i brkovi
function kosa(o) {
  const A = [];
  const g = (ob, k = 0.02) => A.push(plus(ob, k, GLAVA));
  const kapa = o.kapa;
  const v = kapa ? 0.004 : o.z ? 0.014 : 0.009;
  g(elipsoid([0, 0.047, -0.02], [0.079 + v, 0.095 + v, 0.098 + v]));
  if (!kapa && !o.z) g(elipsoid([0.012, 0.128, 0.035], [0.056, 0.026, 0.05]), 0.03);
  if (!kapa && o.z) for (const s of [-1, 1]) g(ud([s * 0.02, 0.135, 0.045], [s * 0.078, 0.05, 0.03], 0.018, 0.016), 0.02);
  const ravno = (y, pred) => (x, Y, z) => (z > pred - 0.4 ? 1 : -1) * 0 + y - Y;
  // čelo i lice ostaju slobodni
  A.push(minus(elipsoid([0, -0.035, 0.1], [0.077, o.dijete ? 0.112 : 0.118, 0.088]), 0.012));
  for (const s of [-1, 1]) A.push(minus(elipsoid([s * 0.088, 0.0, -0.008], [0.03, 0.033, 0.024]), 0.008));
  let rub = ravno(o.z ? -0.07 : -0.045, 0);
  if (o.kosa === 'duga') {
    g(elipsoid([0, -0.055, -0.075], [0.088, 0.17, 0.052]), 0.03);
    for (const s of [-1, 1]) g(ud([s * 0.084, 0.05, 0.0], [s * 0.092, -0.17, 0.012], 0.017, 0.013), 0.025);
    rub = (x, y) => -0.205 - Math.sin(x * 90) * 0.006 - y;
  } else if (o.kosa === 'pundja') {
    g(elipsoid([0, 0.045, -0.142], [0.042, 0.038, 0.034]), 0.012);
  } else if (o.kosa === 'rep') {
    g(ud([0, 0.065, -0.125], [0, 0.03, -0.165], 0.02, 0.026), 0.015);
    g(ud([0, 0.03, -0.165], [0, -0.14, -0.15], 0.027, 0.012), 0.02);
    rub = (x, y, z) => (z < -0.12 ? -0.18 : -0.06) - y;
  }
  const out = [{ A, rub, vel: 0.0072, dl: kapa ? 0.006 : o.z ? 0.01 : 0.014 }];
  const L = [];
  if (o.brkovi || o.brada) {
    for (const s of [-1, 1]) L.push(plus(ud([s * 0.003, -0.0405, 0.0965], [s * 0.028, -0.05, 0.08], 0.0048, 0.0028), 0.004, GLAVA));
  }
  if (o.brada) {
    for (const s of [-1, 1]) {
      L.push(plus(ud([s * 0.071, -0.012, 0.012], [s * 0.056, -0.058, 0.032], 0.006, 0.012), 0.01, GLAVA));
      L.push(plus(ud([s * 0.056, -0.058, 0.032], [0, -0.09, 0.071], 0.013, 0.0165), 0.014, GLAVA));
      L.push(plus(ud([s * 0.029, -0.052, 0.078], [s * 0.017, -0.08, 0.079], 0.004, 0.009), 0.01, GLAVA));
    }
  }
  if (L.length) out.push({ A: L, rub: null, vel: 0.004, dl: o.brada ? 0.009 : 0.005 });
  return out;
}

function geoKose(o, H) {
  const osnova = new THREE.Color(o.l.hair || 0x3a2a1e);
  const komadi = [];
  const dl = []; const smj = []; const ko = [];
  const D = new THREE.Vector3(); const N = new THREE.Vector3();
  for (const k of kosa(o)) {
    const m = izlij(k.A, k.vel, { rub: k.rub });
    for (let i = 0; i < m.n; i++) {
      const x = m.pos[i * 3]; const y = m.pos[i * 3 + 1]; const z = m.pos[i * 3 + 2];
      N.fromArray(m.nor, i * 3);
      // od tjemena prema van i dolje; kratka sprijeda ide naprijed i u stranu
      if (o.z) D.set(x * 5, -0.25 - Math.max(0, 0.1 - y) * 14, (z + 0.03) * 3);
      else D.set(x * 6 + 0.25, -0.5 - Math.max(0, 0.08 - y) * 8, (z + 0.05) * 6);
      if (o.kosa === 'pundja' || o.kosa === 'rep') D.set(-x * 2, (0.05 - y) * 4 - (z < -0.13 ? 2 : 0), -1);
      if (y < -0.03 && z > 0.01) D.set(x * 6, -1, 0.3);
      D.addScaledVector(N, -D.dot(N)).normalize();
      smj.push(D.x, D.y, D.z);
      const f = Math.atan2(x, z + 0.04);
      const q = 0.09 * 2.3;
      ko.push(Math.sin(f) * q + x * 0.6, (Math.hypot(x, z + 0.04) * 0.5 - y) * 0.16, Math.cos(f) * q);
      dl.push((puno ? 1 : 0) * k.dl * (k.rub ? glatko(-k.rub(x, y, z), 0.0, 0.02) * 0.6 + 0.4 : 1) * (z > 0.03 && y > 0.05 && k.rub ? 0.75 : 1));
    }
    // glava se skalira i pomiče zajedno s licem
    for (let i = 0; i < m.n; i++) {
      m.pos[i * 3] *= H.s; m.pos[i * 3 + 1] = m.pos[i * 3 + 1] * H.s + H.y; m.pos[i * 3 + 2] *= H.s;
    }
    komadi.push({ m, boja: osnova });
  }
  const g = slozi(komadi);
  g.setAttribute('aDlaka', new THREE.Float32BufferAttribute(dl, 1));
  g.setAttribute('aSmjer', new THREE.Float32BufferAttribute(smj, 3));
  g.setAttribute('aKosa', new THREE.Float32BufferAttribute(ko, 3));
  return g;
}

// ------------------------------------------------------------------ tijelo i odjeća
const pomakni = (m, H) => {
  for (let i = 0; i < m.n; i++) {
    m.pos[i * 3] *= H.s; m.pos[i * 3 + 1] = m.pos[i * 3 + 1] * H.s + H.y; m.pos[i * 3 + 2] *= H.s;
  }
  return m;
};
const RAME = 0.18;
const KOORD = (s, o) => {
  const r = o.z ? 0.158 : RAME;
  return { S: [s * r, 1.405, -0.012], E: [s * (r + 0.046), 1.125, -0.028], W: [s * (r + 0.056), 0.885, 0.03], r };
};
function saka(s, o) {
  const { W } = KOORD(s, o);
  const k = o.z ? 0.9 : 1;
  const K = LAKAT[s];
  const [x, y, z] = W;
  const A = [plus(ud(W, [x, y - 0.03, z + 0.008], 0.023 * k, 0.024 * k), 0.012, K), plus(elipsoid([x + s * 0.002, y - 0.062, z + 0.014], [0.0165 * k, 0.043, 0.037 * k]), 0.016, K)];
  const D = [[-0.024, 0.052], [-0.008, 0.062], [0.009, 0.06], [0.025, 0.048]];
  for (const [dz, L] of D) {
    const p = [x + s * 0.002, y - 0.096, z + 0.02 - dz];
    const q = [x - s * 0.007, p[1] - L * 0.55, p[2] + 0.004];
    A.push(plus(ud(p, q, 0.0092 * k, 0.0086 * k), 0.005, K), plus(ud(q, [x - s * 0.024, q[1] - L * 0.5, q[2] + 0.004], 0.0085 * k, 0.0072 * k), 0.003, K));
  }
  A.push(plus(ud([x - s * 0.006, y - 0.04, z + 0.04], [x - s * 0.017, y - 0.078, z + 0.062], 0.0125 * k, 0.0098 * k), 0.01, K));
  A.push(plus(ud([x - s * 0.017, y - 0.078, z + 0.062], [x - s * 0.021, y - 0.104, z + 0.06], 0.0098 * k, 0.0078 * k), 0.004, K));
  return A;
}

function odjeca(o) {
  const z = o.z; const b = o.trbuh;
  const st = z ? 0.122 : 0.146; // struk
  const bok = z ? 0.158 : 0.15;
  const deb = o.snijeg ? 0.016 : 0;
  const G = [
    plus(elipsoid([0, 1.27, -0.008], [(z ? 0.142 : 0.168) + deb, 0.17, (z ? 0.1 : 0.115) + deb]), 0.03),
    plus(elipsoid([0, 1.06, 0.004], [st + deb, 0.2, (z ? 0.095 : 0.108) + deb]), 0.06),
    plus(elipsoid([0, 0.91, 0], [bok + deb, 0.13, 0.112 + deb]), 0.05),
    plus(ud([0, 1.455, -0.022], [0, 1.38, -0.018], 0.057, 0.08), 0.05),
  ];
  if (b) G.push(plus(elipsoid([0, 1.03, 0.045], [0.13, 0.15, 0.07 + b * 0.035]), 0.06));
  if (z && !o.dijete) for (const s of [-1, 1]) G.push(plus(elipsoid([s * 0.064, 1.265, 0.07], [0.056, 0.058, 0.052]), 0.045));
  const rukavi = []; // zasebna mreža, da se podignuta ruka ne zalijepi za bok
  for (const s of [-1, 1]) {
    const { S, E, W, r } = KOORD(s, o);
    G.push(plus(ud([s * 0.03, 1.452, -0.026], [s * (r - 0.012), 1.418, -0.014], 0.04, 0.046 + deb * 0.5), 0.045));
    const R = (z ? 0.044 : 0.052) + deb * 0.8;
    rukavi.push(plus(ud(S, E, R, R * 0.86), 0.02, RUKA[s]));
    if (!o.kratki) rukavi.push(plus(ud(E, W, R * 0.86, R * 0.7), 0.02, LAKAT[s]));
  }
  // ovratnik
  G.push(plus(obruc([0, 1.474, -0.018], 0.063, 0.062, o.snijeg ? 0.017 : 0.0085, -0.35), 0.008));
  if (o.kosulja) {
    for (const s of [-1, 1]) G.push(plus(ud([s * 0.014, 1.452, 0.05], [s * 0.048, 1.425, 0.066], 0.008, 0.006), 0.006));
    for (let i = 0; i < 12; i++) G.push(plus(ud([0, 1.44 - i * 0.045, prsa(1.44 - i * 0.045, o)], [0, 1.4 - i * 0.045, prsa(1.4 - i * 0.045, o)], 0.011), 0.004));
  }
  const dno = o.suknja ? 0.93 : 0.845;
  const nabor = (rukav) => (x, y, zz) => {
    const n = sum3(x * 9 + 4, y * (rukav ? 34 : 15) + Math.abs(x) * 22, zz * 9);
    const struk = Math.exp(-(((y - (rukav ? 1.12 : 0.96)) / 0.12) ** 2));
    return (n - 0.5) * (0.009 + 0.02 * struk);
  };
  return [
    izlij(G, 0.0122, { rub: (x, y) => dno + Math.sin(x * 26) * 0.004 - y, nabor: nabor(false) }),
    izlij(rukavi, 0.0122, { tanko: !!o.kratki, rub: o.kratki ? (x, y) => 1.165 - y : null, nabor: nabor(true) }),
  ];
}
// koliko je prednjica košulje izbočena na visini y
function prsa(y, o) {
  const t = Math.max(0, 1 - ((y - 1.27) / 0.17) ** 2);
  const a = Math.sqrt(t) * (o.z ? 0.1 : 0.115) - 0.008;
  const u = Math.max(0, 1 - ((y - 1.06) / 0.2) ** 2);
  const c = Math.sqrt(u) * (o.z ? 0.095 : 0.108) + 0.004;
  const v = Math.max(0, 1 - ((y - 0.91) / 0.13) ** 2);
  const tr = o.trbuh ? Math.sqrt(Math.max(0, 1 - ((y - 1.03) / 0.15) ** 2)) * (0.07 + o.trbuh * 0.035) + 0.045 : 0;
  return Math.max(a, c, Math.sqrt(v) * 0.112, tr, 0.052) - 0.001;
}

function hlace(o) {
  const G = [plus(elipsoid([0, 0.91, 0], [o.z ? 0.15 : 0.143, 0.11, 0.1]), 0.03)];
  if (o.suknja) {
    G.push(plus(ud([0, 0.93, 0], [0, 0.42, 0], 0.128, 0.2), 0.05));
    return izlij(G, 0.013, {
      rub: (x, y) => Math.max(0.4 - y, y - 0.955),
      nabor: (x, y, z) => Math.sin(Math.atan2(x, z) * 11 + Math.sin(y * 7)) * 0.013 * glatko(0.95 - y, 0.05, 0.45),
    });
  }
  for (const s of [-1, 1]) {
    const m = o.z ? 1.02 : 1;
    G.push(plus(elipsoid([s * 0.068, 0.885, -0.038], [0.078, 0.088, 0.082]), 0.04));
    G.push(plus(ud([s * 0.08, 0.85, 0], [s * 0.093, 0.48, 0.012], 0.083 * m, 0.058), 0.025));
    G.push(plus(ud([s * 0.093, 0.48, 0.012], [s * 0.1, 0.08, -0.018], 0.058, o.z ? 0.046 : 0.054), 0.02));
  }
  return izlij(G, 0.0128, {
    rub: (x, y) => Math.max(0.055 - y, y - 0.885),
    nabor: (x, y, z) => {
      const n = sum3(x * 12 + 9 + y * 5, y * 20 + z * 14 + x * 18, z * 12);
      const k = Math.exp(-(((y - 0.48) / 0.08) ** 2)) + 1.5 * Math.exp(-(((y - 0.1) / 0.09) ** 2)) + 0.8 * Math.exp(-(((y - 0.8) / 0.07) ** 2));
      return (n - 0.5) * (0.007 + 0.013 * k);
    },
  });
}

function cipele(o) {
  const G = [];
  const v = o.snijeg ? 0.006 : 0;
  for (const s of [-1, 1]) {
    G.push(plus(elipsoid([s * 0.1, 0.05, -0.03], [0.045 + v, 0.056, 0.054 + v]), 0.02));
    G.push(plus(ud([s * 0.1, 0.05, 0], [s * 0.111, 0.03, 0.142], 0.047 + v, 0.041 + v), 0.03));
    G.push(plus(ud([s * 0.1, 0.06, -0.018], [s * 0.1, 0.13, -0.018], 0.04 + v, 0.041 + v), 0.025));
    // potplat
    G.push(plus(ud([s * 0.1, 0.004, -0.035], [s * 0.112, 0.004, 0.142], 0.05 + v, 0.047 + v), 0.003));
  }
  return izlij(G, 0.0085, { rub: (x, y) => Math.max(0.002 - y, y > 0.024 ? -1 : -1) });
}

function noge(o) {
  if (!o.suknja) return null;
  return izlij([-1, 1].map((s) => plus(ud([s * 0.085, 0.46, 0], [s * 0.1, 0.1, -0.018], 0.05, 0.034), 0.004)), 0.0095);
}

function dodaci(o) {
  const l = o.l;
  const K = [];
  const c = (h) => new THREE.Color(h);
  if (l.scarf && !o.z) K.push({ m: izlij([plus(obruc([0, 1.478, -0.012], 0.074, 0.074, 0.023, -0.3), 0.02), plus(ud([0.03, 1.455, 0.075], [0.052, 1.24, 0.115], 0.02, 0.028), 0.02)], 0.008, { nabor: naborSala, rub: (x, y, z) => (z - 0.17) }), boja: c(l.scarf) });
  if (l.scarf && o.z) K.push({ m: izlij([plus(obruc([0, 1.468, -0.012], 0.082, 0.08, 0.024, -0.45), 0.02), plus(ud([-0.02, 1.43, 0.09], [-0.045, 1.33, 0.13], 0.02, 0.026), 0.02), plus(ud([0.02, 1.43, 0.09], [0.035, 1.35, 0.13], 0.018, 0.022), 0.02)], 0.008, { nabor: naborSala }), boja: c(l.scarf) });
  if (l.apron) {
    // pregača: ploha koja prati prednju stranu tijela
    const N = 22; const M = 30;
    const pos = []; const nor = []; const idx = [];
    const dno = o.suknja ? 0.47 : 0.6;
    for (let j = 0; j <= M; j++) {
      const y = 1.33 - (j / M) * (1.33 - dno);
      const sir = y > 1.05 ? 0.105 : 0.105 + glatko(1.05 - y, 0, 0.06) * 0.055;
      for (let i = 0; i <= N; i++) {
        const u = (i / N) * 2 - 1;
        const x = u * sir;
        const sirT = o.z ? 0.165 : 0.178;
        let zz = (y > (o.suknja ? 0.99 : 0.92) ? prsa(y, o) + (o.z && y > 1.16 ? 0.034 : 0) : (o.suknja ? 0.128 + (0.97 - y) * 0.155 : 0.112 - (0.92 - y) * 0.02)) + 0.017;
        zz *= Math.sqrt(Math.max(0.05, 1 - (x / sirT) ** 2 * 0.8));
        zz += Math.sin(u * 7 + 1) * 0.007 * glatko(0.98 - y, 0, 0.3);
        pos.push(x, y, zz);
        nor.push(0, 0, 1);
        if (i < N && j < M) { const q = j * (N + 1) + i; idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const n = pos.length / 3;
    const sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) sw[i * 4] = 1;
    const boja = c(l.apron);
    K.push({ m: { pos: new Float32Array(pos), nor: g.attributes.normal.array, idx, si: new Uint16Array(n * 4), sw, n }, boja: (k, x, y) => k.copy(boja).multiplyScalar(y > 1.315 || Math.abs(y - 1.03) < 0.012 ? 0.72 : 1) });
    // naramenice i vezica
    K.push({ m: izlij([-1, 1].map((s) => plus(ud([s * 0.085, 1.32, prsa(1.32, o) * 0.86 + (o.z ? 0.028 : 0.014)], [s * 0.06, 1.485, -0.01], 0.008), 0.002)).concat([plus(obruc([0, 1.03, 0.004], (o.z ? 0.126 : 0.15) + 0.006, (o.z ? 0.099 : 0.112) + 0.006 + o.trbuh * 0.02, 0.008), 0.002)]), 0.007), boja: boja.clone().multiplyScalar(0.75) });
  }
  if (l.bag) {
    K.push({ m: izlij([plus({ c: [0.235, 0.86, 0.0], R: 0.24, f: (x, y, z) => { const q = [Math.abs(x - 0.235) - 0.03, Math.abs(y - 0.86) - 0.1, Math.abs(z) - 0.13]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - 0.022; } }, 0.01),
      plus({ c: [0.235, 0.91, 0.0], R: 0.22, f: (x, y, z) => { const q = [Math.abs(x - 0.237) - 0.036, Math.abs(y - 0.92) - 0.05, Math.abs(z) - 0.136]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - 0.022; } }, 0.002),
      ...remen(o)], 0.009), boja: c(l.bag) });
  }
  return K;
}
const naborSala = (x, y, z) => Math.sin(Math.atan2(x, z) * 9 + y * 60) * 0.004;
function remen(o) {
  const A = [];
  let p = null;
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const y = 0.96 + t * 0.5;
    const x = 0.2 - t * 0.29;
    const q = [x, y, prsa(y, o) * Math.sqrt(Math.max(0.1, 1 - (x / 0.2) ** 2)) + 0.012];
    if (p) A.push(plus(ud(p, q, 0.013), 0.004));
    p = q;
  }
  return A;
}

function pokrivalo(o) {
  if (!o.kapa) return [];
  const osn = new THREE.Color(o.l.bozicna || o.l.hat);
  const bijela = new THREE.Color(0xfaf8f2);
  if (o.kapa === 'vunena') {
    const m = izlij([plus(elipsoid([0, 0.062, -0.018], [0.094, 0.108, 0.113]), 0.01, GLAVA), plus(obruc([0, 0.066, -0.016], 0.093, 0.111, 0.015, -0.16), 0.006, GLAVA), plus(elipsoid([0, 0.185, -0.03], [0.028, 0.027, 0.028]), 0.006, GLAVA)], 0.0075, {
      tanko: true,
      rub: (x, y, z) => 0.05 + (z + 0.016) * 0.16 - y,
      nabor: (x, y, z) => (y > 0.165 ? (sum3(x * 160, y * 160, z * 160) - 0.5) * 0.008 : Math.sin(Math.atan2(x, z + 0.018) * 46) * 0.0017),
    });
    // božićna: bijeli rub i cof
    if (o.l.bozicna) return [{ m, boja: (c, x, y, z) => c.copy(y > 0.163 || y - z * 0.16 < 0.092 ? bijela : osn), kapa: true }];
    return [{ m, boja: (c, x, y, z) => c.copy(osn).multiplyScalar(y > 0.163 ? 1.5 : Math.abs(y - 0.105) < 0.009 ? 1.6 : y - z * 0.16 < 0.088 ? 0.8 : 1), kapa: true }];
  }
  if (o.kapa === 'silterica') {
    const stit = { c: [0, 0.062, 0.12], R: 0.12, f: (x, y, z) => {
      const p = 0.068 - (z - 0.07) * 0.2 - x * x * 3.2;
      const d = Math.hypot(x / 0.078, (z - 0.075) / 0.092) - 1;
      return Math.max(d * 0.07, Math.abs(y - p) - 0.0048);
    } };
    const m = izlij([plus(elipsoid([0, 0.062, -0.018], [0.091, 0.092, 0.111]), 0.01, GLAVA), plus(stit, 0.006, GLAVA), plus(elipsoid([0, 0.155, -0.018], [0.008, 0.006, 0.008]), 0.003, GLAVA)], 0.007, {
      tanko: true,
      rub: (x, y, z) => (z > 0.07 ? -1 : 0.055 - y),
      nabor: (x, y, z) => (z > 0.09 ? 0 : 0.0013 * glatko(1 - Math.abs(Math.sin(Math.atan2(x, z + 0.018) * 3)), 0.9, 1)),
    });
    return [{ m, boja: (c, x, y, z) => c.copy(osn).multiplyScalar(z > 0.093 ? 0.72 : 1), kapa: true }];
  }
  // šešir: tjeme s udubinom i blago valovit obod
  const sir = o.z ? 0.19 : 0.17;
  const obod = { c: [0, 0.075, -0.018], R: 0.21, f: (x, y, z) => {
    const Z = z + 0.018; const r = Math.hypot(x, Z * 0.93);
    const p = 0.072 + (x * x) * 1.5 - Z * Z * 0.75 - Z * 0.06;
    return Math.max(r - sir, Math.abs(y - p) - 0.0055);
  } };
  const m = izlij([plus(elipsoid([0, 0.085, -0.018], [0.09, 0.1, 0.108]), 0.01, GLAVA), plus(ud([0, 0.09, -0.02], [0, 0.14, -0.02], 0.082, 0.07), 0.02, GLAVA), minus(ud([0, 0.226, -0.08], [0, 0.226, 0.03], 0.024), 0.03), plus(obod, 0.008, GLAVA)], 0.0075, { tanko: true, rub: (x, y, z) => (Math.hypot(x, z + 0.018) < 0.075 ? 0.09 - y : -1) });
  return [{ m, boja: (c, x, y, z) => c.copy(osn).multiplyScalar(Math.hypot(x, z + 0.018) < 0.12 && y > 0.082 && y < 0.108 ? 0.38 : 1), kapa: true }];
}

// ------------------------------------------------------------------ materijali
let M = null;
function materijali() {
  if (M) return M;
  const tk = (razred, op = {}) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...op });
    m.userData.unique = true;
    return povrsina(m, razred);
  };
  M = { platno: tk('tkanina', { side: THREE.DoubleSide }), koza: tk('koza'), obuca: tk('glatko'), kapak: tk('koza', { side: THREE.DoubleSide }) };
  M.platno.userData.pov.value.set(-1, 1, 0, 0.06); // tkanje bi na metar daljine titralo, nabori su u obliku
  mekaKoza(M.koza);
  mekaKoza(M.kapak);
  return M;
}
// svjetlo koje uđe u kožu izađe crvenkasto uz rub sjene
function mekaKoza(m) {
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{
  float kl = dot( normal, directionalLights[ 0 ].direction );
  float pr = smoothstep( -0.35, 0.05, kl ) * ( 1.0 - smoothstep( 0.05, 0.55, kl ) );
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3( 0.17, 0.06, 0.04 ) * directionalLights[ 0 ].color * pr * 0.35;
  reflectedLight.directDiffuse /= 1.0 + 0.35 * max( 0.0, reflectedLight.directDiffuse.r - 0.75 );
}
#endif`);
  };
  m.customProgramCacheKey = () => 'bsLjudskaKoza';
  return m;
}
const mOci = new Map();
function materijalOka(boja) {
  if (!mOci.has(boja)) {
    const m = new THREE.MeshLambertMaterial({ map: slikaOka(boja) });
    m.userData.unique = true;
    povrsina(m, 'glatko');
    m.userData.pov.value.set(-1, 1, 0, 1.25);
    mOci.set(boja, m);
  }
  return mOci.get(boja);
}

// ------------------------------------------------------------------ slaganje
const SLOJEVA = 14;
const oblici = new Map();
function* izradi(npc) {
  const kljuc = `${npc.name || npc.id}|${JSON.stringify(npc.look || {})}|${npc.scale || 1}`;
  if (oblici.has(kljuc)) return oblici.get(kljuc);
  const o = osobine(npc);
  const H = { s: o.glava, y: 1.632 };
  const koza = new THREE.Color(o.l.skin || 0xd8a179);
  const rumena = koza.clone().multiply(new THREE.Color(1, 0.8, 0.76));
  const bk = (c, x, y) => c.copy(koza).lerp(rumena, glatko(0.8 - y, 0, 0.05) * 0.8);
  const kut = () => [0.004, 0.004];
  // koža: glava s vratom, šake i podlaktice
  const lice = pomakni(izlij(glava(o), 0.0041), H);
  yield;
  const vrat = izlij([
    plus(ud([0, 1.56, -0.012], [0, 1.51, -0.016], o.z ? 0.046 : 0.055), 0.02, GLAVA),
    plus(ud([0, 1.49, -0.018], [0, 1.4, -0.024], o.z ? 0.048 : 0.057, 0.066), 0.03, TIJELO),
  ], 0.008);
  const kompKoza = [{ m: lice, boja: (c, x, y, z) => c.copy(koza).lerp(rumena, Math.abs(x) > 0.078 && y < 1.68 ? 0.7 : 0), uv: mjestoLica(H) }, { m: vrat, boja: koza, uv: kut }];
  for (const s of [-1, 1]) {
    yield;
    kompKoza.push({ m: izlij(saka(s, o), 0.0048), boja: bk, uv: kut });
    if (o.kratki) {
      const { E, W, S } = KOORD(s, o);
      const r = o.z ? 0.036 : 0.043;
      const g = S.map((v, i) => v + (E[i] - v) * 0.6);
      kompKoza.push({ m: izlij([plus(ud(g, E, r, r * 0.95), 0.02, RUKA[s]), plus(ud(E, W, r * 0.98, r * 0.58), 0.02, LAKAT[s])], 0.008), boja: koza, uv: kut });
    }
  }
  yield;
  const nogice = noge(o);
  if (nogice) kompKoza.push({ m: nogice, boja: koza.clone().multiplyScalar(0.72), uv: kut });
  // odjeća
  const maj = new THREE.Color(o.l.shirt || 0x5a7d9a);
  const hla = new THREE.Color(o.l.pants || 0x3a3833).multiplyScalar(1.25);
  const pruge = o.kosulja && !o.star && o.sl() < 0.35;
  const tamno = maj.clone().multiplyScalar(0.55);
  const bojaMajice = (c, x, y, z) => {
    c.copy(maj);
    if (pruge) { // karirana košulja
      const a = Math.sin(x * 105) > 0.55 ? 1 : 0; const b = Math.sin(y * 105) > 0.55 ? 1 : 0;
      c.lerp(tamno, (a + b) * 0.36);
    }
    if (o.snijeg && z > 0.05 && Math.abs(x) < 0.008) c.multiplyScalar(0.35);
    if (!o.kosulja && y > 1.462) c.multiplyScalar(0.75);
    if (o.kratki && Math.abs(x) > 0.17 && y < 1.185) c.multiplyScalar(0.8);
  };
  const bojaHlaca = (c, x, y, z) => {
    c.copy(hla);
    if (o.suknja) { if (y < 0.43) c.multiplyScalar(0.7); return; }
    // izlizano sprijeda na bedrima i koljenima, tamniji šav izvana
    c.multiplyScalar(1 + 0.32 * glatko(z, 0.03, 0.09) * (Math.exp(-(((y - 0.68) / 0.12) ** 2)) + 0.7 * Math.exp(-(((y - 0.47) / 0.06) ** 2))));
    if (y < 0.075) c.multiplyScalar(0.72);
  };
  const mMajica = odjeca(o);
  yield;
  const mHlace = hlace(o);
  yield;
  const mDodaci = dodaci(o);
  yield;
  const platno = slozi([...mMajica.map((m) => ({ m, boja: bojaMajice })), { m: mHlace, boja: bojaHlaca }, ...mDodaci, ...pokrivalo(o).map((k) => ({ m: pomakni(k.m, H), boja: (c, x, y, z) => k.boja(c, x / H.s, (y - H.y) / H.s, z / H.s) }))]);
  yield;
  // obuća i gumbi
  const cip = new THREE.Color(o.snijeg ? 0x3a3f4a : o.star ? 0x3b2a20 : [0x4a382c, 0x5b4632, 0x33363c, 0x6a4a34][Math.floor(o.sl() * 4)]);
  const pot = new THREE.Color(o.mlad && !o.snijeg ? 0xb8b0a2 : 0x1c1815);
  const obucaK = [{ m: cipele(o), boja: (c, x, y, z) => { c.copy(y < 0.026 ? pot : cip); if (y > 0.05 && z > 0.02 && z < 0.09 && Math.abs(Math.abs(x) - 0.104) < 0.016 && Math.sin(z * 420) > 0.1) c.lerp(pot, 0.7); } }];
  if (o.kosulja) {
    const g = [];
    for (let i = 0; i < 6; i++) { const y = 1.4 - i * 0.082; g.push(plus(elipsoid([0, y, prsa(y, o) + 0.0125], [0.0056, 0.0056, 0.003]), 0.001)); }
    if (!o.l.apron) obucaK.push({ m: izlij(g, 0.0026), boja: maj.clone().lerp(new THREE.Color(0xf2ead8), 0.65) });
  }
  const obuca = slozi(obucaK);
  yield;
  const vlasi = geoKose(o, H);
  yield;
  const out = { o, H, koza: slozi(kompKoza), platno, obuca, vlasi, lice: slikaLica(o), boja: koza };
  oblici.set(kljuc, out);
  return out;
}

// Slaganje jednog lika traje predugo za jednu sliku, pa ide korak po korak.
const uTijeku = new WeakMap();
/** Napravi jedan korak; true = lik je gotov i može se obući. */
export function pripremiCovjeka(root) {
  const npc = root.userData.covjek;
  if (!uTijeku.has(root)) uTijeku.set(root, izradi(npc));
  const gotov = uTijeku.get(root).next().done;
  if (gotov) uTijeku.delete(root);
  return gotov;
}
/** Zamijeni jednostavnog lika pravim tijelom. Vraća null ako root nije takav lik. */
export function obuciCovjeka(root) {
  if (root.userData.ljudski !== undefined) return root.userData.ljudski;
  root.userData.ljudski = null;
  const P = root.userData.parts;
  const npc = root.userData.covjek;
  if (!npc || !P?.armL || !P.head) return null;
  const posao = izradi(npc);
  let G;
  for (let k = posao.next(); ; k = posao.next()) if (k.done) { G = k.value; break; }
  const mt = materijali();
  const stari = [];
  root.traverse((x) => { if (x.isMesh || x.isSkinnedMesh) stari.push(x); });

  const zgl = [P.body, P.head, P.armL, P.armR];
  const lakti = [-1, 1].map((s) => {
    const g = new THREE.Group();
    (s < 0 ? P.armL : P.armR).add(g);
    zgl.push(g);
    return g;
  });
  // osnovna poza: mjere zglobova u koordinatama tijela
  const ruke = [P.armL.position.clone(), P.armR.position.clone()];
  const inv = [new THREE.Matrix4(), new THREE.Matrix4().makeTranslation(-P.head.position.x, -P.head.position.y, -P.head.position.z)];
  const kutR = 0.13;
  const m4 = new THREE.Matrix4();
  [-1, 1].forEach((s, i) => {
    const { S, E } = KOORD(s, G.o);
    const a = i ? P.armR : P.armL;
    a.position.set(...S);
    m4.compose(a.position, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * kutR)), new THREE.Vector3(1, 1, 1));
    inv[2 + i] = m4.clone().invert();
    lakti[i].position.set(...E).applyMatrix4(inv[2 + i]);
    inv[4 + i] = m4.clone().multiply(new THREE.Matrix4().makeTranslation(...lakti[i].position.toArray())).invert();
  });
  // bind matrica je tijelo → svijet, pa se inverzije zglobova računaju od tijela
  const kostur = new THREE.Skeleton(zgl, inv);
  const novo = [];
  const mreza = (geo, mat, sjena = true) => {
    const m = new THREE.SkinnedMesh(geo, mat);
    m.bind(kostur, new THREE.Matrix4());
    m.castShadow = sjena;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.raycast = () => {};
    P.body.add(m);
    novo.push(m);
    return m;
  };
  const mKoza = mt.koza.clone();
  mKoza.map = G.lice;
  mKoza.userData = { unique: true };
  povrsina(mKoza, 'koza');
  mekaKoza(mKoza);
  mreza(G.koza, mKoza);
  mreza(G.platno, mt.platno);
  mreza(G.obuca, mt.obuca);
  const [dno, vlas] = materijaliKose();
  mreza(G.vlasi, dno);
  const gv = new THREE.InstancedBufferGeometry();
  for (const k of Object.keys(G.vlasi.attributes)) gv.setAttribute(k, G.vlasi.attributes[k]);
  gv.setIndex(G.vlasi.index);
  gv.setAttribute('aSloj', new THREE.InstancedBufferAttribute(new Float32Array(SLOJEVA), 1));
  const dlake = mreza(gv, vlas, false);

  // oči i kapci
  const ocni = [];
  const mKapak = mt.kapak.clone();
  mKapak.color.copy(G.boja);
  mKapak.userData = { unique: true };
  povrsina(mKapak, 'koza');
  mekaKoza(mKapak);
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * OKO[0], OKO[1], OKO[2]).multiplyScalar(G.H.s).add(new THREE.Vector3(0, G.H.y - P.head.position.y, 0));
    g.scale.setScalar(G.H.s);
    g.rotation.y = s * 0.09;
    const oko = new THREE.Mesh(okoGeo, materijalOka(G.o.oci));
    const donji = new THREE.Mesh(kapci[0], mKapak);
    const gornji = new THREE.Mesh(kapci[G.o.z ? 2 : 1], mKapak);
    for (const m of [oko, donji, gornji]) { m.receiveShadow = true; m.raycast = () => {}; g.add(m); }
    P.head.add(g);
    novo.push(g);
    ocni.push({ oko, gornji });
  }

  const L = {
    root, novo, stari, dlake, slojeva: 0, vidi: null, kostur, mKoza, mKapak, lakti, ruke, P,
    pokret(dt, t, mah, trepne, pogled) {
      if (!L.vidi) return;
      lakti[0].rotation.x = -0.12 + Math.sin(t * 0.9) * 0.04;
      lakti[1].rotation.x = -0.12 * (1 - mah);
      lakti[1].rotation.z = mah * (1.3 + Math.sin(t * 11) * 0.3);
      if (mah > 0) P.armR.rotation.z = 0.13 + mah * 1.3;
      for (const { oko, gornji } of ocni) {
        gornji.rotation.x += ((trepne ? 0.78 : 0) - gornji.rotation.x) * Math.min(1, dt * 28);
        // oči stignu prije glave, a u miru sitno šaraju
        const c = klamp(pogled * 0.9, -0.42, 0.42) + Math.sin(Math.floor(t * 0.8) * 12.9) * 0.05;
        oko.rotation.y += (c - oko.rotation.y) * Math.min(1, dt * 14);
      }
    },
  };
  root.userData.ljudski = L;
  prikazi(L, true);
  return L;
}

function prikazi(L, da) {
  if (L.vidi === da) return;
  L.vidi = da;
  for (const m of L.novo) m.visible = da;
  for (const m of L.stari) m.visible = !da;
  const { P } = L;
  if (da) [-1, 1].forEach((s, i) => (i ? P.armR : P.armL).position.set(...KOORD(s, osobineOd(L)).S));
  else {
    P.armL.position.copy(L.ruke[0]);
    P.armR.position.copy(L.ruke[1]);
  }
}
const osobineOd = (L) => ({ z: zensko(L.root.userData.covjek) });

export function podesiCovjeka(root, daljina) {
  const L = root.userData.ljudski;
  if (!L) return;
  prikazi(L, daljina < ljudiBlizu() + (L.vidi ? 6 : 0));
  const n = !puno ? 0 : daljina < 5 ? SLOJEVA : daljina < 11 ? 8 : daljina < 22 ? 4 : 0;
  L.dlake.visible = L.vidi && n > 0;
  if (!n || n === L.slojeva) return;
  L.slojeva = n;
  const a = L.dlake.geometry.attributes.aSloj;
  for (let i = 0; i < n; i++) a.array[i] = (i + 1) / n;
  a.needsUpdate = true;
  L.dlake.geometry.instanceCount = n;
}

export function skiniCovjeka(root) {
  const L = root.userData.ljudski;
  if (L) {
    prikazi(L, false);
    for (const m of L.novo) m.removeFromParent();
    for (const g of L.lakti) g.removeFromParent();
    L.dlake.geometry.dispose();
    L.kostur.dispose();
    L.mKoza.dispose();
    L.mKapak.dispose();
  }
  delete root.userData.ljudski;
}
export function oslobodiLjude() {
  for (const g of oblici.values()) {
    for (const k of [g.koza, g.platno, g.obuca, g.vlasi]) k.dispose();
    g.lice.dispose();
  }
  oblici.clear();
}
