// Zagrebačke zgrade i tlo. Zgrade su stvarni tlocrti s karte (zagreb-karta.js): pročelja, vijenci s
// lampicama i crijep sa snijegom. Cijeli komad grada (48 × 48 m) jedna je mreža i jedan poziv crtanja,
// a prozori, izlozi i crijep su slojevi jedne teksture. Zato grad radi i na mobitelu.
import * as THREE from 'three';
import { zgTlo, zgZgrade, zgRub, PROLAZ_H, RUB, ZG_MREZA, ZG_BOUNDS } from './zagreb-teren.js';

export const KOMAD = 48;
export const SLOJ = { hist: 0, secesija: 1, barok: 2, moderna: 3, tkalca: 4, izlog: 5, vrata: 6, crijep: 7, zid: 8, vijenac: 9, snijeg: 10, kamen: 11 };
const T = 128;

/** Zajedničko za sve komade: noc (0–1) pali prozore, blagdan (0–1) lampice i snijeg. */
export const ZG_UNI = { uZgNoc: { value: 0 }, uZgBlagdan: { value: 0 }, uZgVrijeme: { value: 0 } };

// ------------------------------------------------------------------ slojevi teksture
// Alfa: 1 = zid (dobije boju zgrade), 0,5 = okvir i štukatura (ostaje bijela), 0 = staklo (noću svijetli).
function nacrtajSloj(i, sve) {
  const S = T;
  // izravno u polje bajtova: platno bi uz malu alfu izgubilo boju
  const box = (c, X, Y, W, H, alfa = 1) => {
    const [r, g, b] = c.split(',').map(Number);
    const a = Math.round(alfa * 255);
    for (let y = Math.max(0, Math.round(Y)); y < Math.min(S, Math.round(Y + H)); y++) {
      for (let x = Math.max(0, Math.round(X)); x < Math.min(S, Math.round(X + W)); x++) {
        const o = ((i * S + (S - 1 - y)) * S + x) * 4; // redovi obrnuto: v ide prema gore
        sve[o] = r;
        sve[o + 1] = g;
        sve[o + 2] = b;
        sve[o + 3] = a;
      }
    }
  };
  const zid = (s) => box(`${s},${s},${s}`, 0, 0, S, S);
  const OKVIR = '246,240,226';
  const sum = (n, jak) => {
    for (let k = 0; k < n; k++) {
      const v = 238 - Math.floor(((k * 7919) % 97) / 97 * jak);
      box(`${v},${v},${v}`, (k * 53) % S, (k * 97) % S, 2 + (k % 3), 1, 1);
    }
  };
  const prozor = (X, Y, W, H, okvir = OKVIR) => {
    box(okvir, X - 5, Y - 5, W + 10, H + 9, 0.5);
    box('38,50,64', X, Y, W, H, 0.02);
    box('70,88,108', X + 2, Y + 2, W * 0.3, H * 0.4, 0.02);
    box(okvir, X + W / 2 - 1.5, Y, 3, H, 0.5);
    box(okvir, X, Y + H * 0.3, W, 3, 0.5);
  };
  if (i === SLOJ.hist) {
    // historicizam Donjega grada: visoki prozor s trokutastim zabatom i balustradom
    zid(244);
    sum(60, 14);
    box('222,222,222', 0, S - 4, S, 4);
    prozor(43, 34, 42, 66);
    for (let k = 0; k < 9; k++) box(OKVIR, 34 + k * 3.4, 26 - k * 1.6, 60 - k * 6.8, 2.4, 0.5);
    box('196,190,176', 34, 28, 60, 2, 0.5);
    box(OKVIR, 34, 104, 60, 5, 0.5);
    for (let k = 0; k < 7; k++) box(OKVIR, 38 + k * 8, 109, 4, 10, 0.5);
    for (const X of [4, S - 14]) box('250,248,240', X, 0, 10, S, 0.75);
  } else if (i === SLOJ.secesija) {
    zid(246);
    sum(50, 12);
    prozor(38, 28, 52, 72);
    for (let k = 0; k < 13; k++) box(OKVIR, 32 + k * 5, 20 - Math.round(Math.sin((k / 12) * Math.PI) * 10), 6, 4, 0.5);
    box('206,178,96', 56, 5, 16, 8, 0.5);
    for (const X of [8, S - 18]) for (let k = 0; k < 4; k++) box('226,226,226', X, 14 + k * 26, 10, 18);
    box(OKVIR, 28, 106, 72, 4, 0.5);
  } else if (i === SLOJ.barok) {
    // Gornji grad: mirna žbuka i drvene grilje
    zid(242);
    sum(90, 20);
    prozor(48, 36, 32, 50);
    for (const X of [28, 85]) {
      box('64,92,74', X, 33, 15, 56, 0.5);
      for (let k = 0; k < 9; k++) box('48,72,58', X + 1, 36 + k * 6, 13, 2, 0.5);
    }
    box('214,214,214', 0, S - 5, S, 5);
  } else if (i === SLOJ.moderna) {
    zid(236);
    box('34,48,62', 0, 26, S, 74, 0.02);
    box('74,96,116', 0, 26, S, 14, 0.02);
    for (let k = 0; k <= 4; k++) box('206,210,214', k * 32 - 2, 26, 4, 74, 0.5);
    box('214,216,218', 0, 22, S, 5, 0.5);
    box('214,216,218', 0, 99, S, 5, 0.5);
  } else if (i === SLOJ.tkalca) {
    zid(244);
    sum(110, 26);
    prozor(44, 38, 40, 46, '250,250,246');
    box('122,82,52', 38, 90, 52, 9, 0.5);
    for (let k = 0; k < 10; k++) box(k % 2 ? '206,52,58' : '60,110,58', 39 + k * 5, 85 + (k % 3), 5, 6, 0.5);
  } else if (i === SLOJ.izlog) {
    // trgovine: natpisna letva, topao izlog i tenda
    zid(208);
    box('58,48,42', 6, 34, S - 12, 90, 0.5);
    box('60,64,70', 12, 48, 66, 70, 0.02);
    box('60,64,70', 86, 48, 30, 78, 0.02);
    box('58,48,42', 43, 48, 3, 70, 0.5);
    for (let k = 0; k < 8; k++) box(k % 2 ? '250,246,236' : '176,40,44', 6 + k * 14.5, 30, 14.5, 13, 0.5);
    box('38,34,32', 6, 14, S - 12, 15, 0.5);
    for (let k = 0; k < 9; k++) box('236,214,150', 24 + k * 9, 18, 5 + (k % 3), 7, 0.5);
    for (let k = 0; k < 6; k++) box(['214,70,60', '236,190,80', '80,150,100'][k % 3], 16 + k * 10, 104 - (k % 2) * 6, 7, 12 + (k % 2) * 6, 0.5);
  } else if (i === SLOJ.vrata) {
    zid(214);
    for (let k = 0; k < 6; k++) box('190,190,190', 0, k * 22, S, 2);
    prozor(12, 40, 28, 46);
    box(OKVIR, 56, 22, 58, S - 22, 0.5);
    box('74,48,34', 63, 34, 44, S - 34, 0.5);
    for (const X of [67, 87]) for (const Y of [60, 92]) box('98,66,46', X, Y, 16, 24, 0.5);
    box('60,60,60', 67, 38, 36, 15, 0.02);
  } else if (i === SLOJ.crijep) {
    zid(236);
    for (let r = 0; r < 16; r++) {
      box('176,176,176', 0, r * 8 + 6, S, 2);
      for (let k = 0; k < 16; k++) if ((k * 5 + r * 3) % 7 < 2) box('214,214,214', k * 8 + (r % 2) * 4, r * 8, 7, 6);
    }
  } else if (i === SLOJ.zid) {
    zid(238);
    sum(140, 24);
  } else if (i === SLOJ.vijenac) {
    // vijenac: profil, a u sredini žaruljice (alfa 0,02 i topla boja, pa svijetle)
    box('240,234,220', 0, 0, S, S, 0.5);
    box('204,198,184', 0, 88, S, 6, 0.5);
    box('214,208,194', 0, 112, S, 16, 0.5);
    for (let k = 0; k < 6; k++) box('255,224,150', 5 + k * 21.3, 46, 11, 26, 0.02);
  } else if (i === SLOJ.snijeg) {
    box('240,245,250', 0, 0, S, S, 0.5);
    for (let k = 0; k < 120; k++) box('228,236,244', (k * 53) % S, (k * 37) % S, 4, 3, 0.5);
  } else {
    box('176,170,160', 0, 0, S, S, 1);
    for (let r = 0; r < 8; r++) {
      box('140,135,126', 0, r * 16, S, 2);
      for (let k = 0; k < 4; k++) box('140,135,126', (k * 32 + (r % 2) * 16) % S, r * 16, 2, 16);
    }
  }
}

let atlas = null;
function slojevi() {
  if (atlas) return atlas;
  const n = Object.keys(SLOJ).length;
  const sve = new Uint8Array(T * T * 4 * n);
  for (let i = 0; i < n; i++) nacrtajSloj(i, sve);
  atlas = new THREE.DataArrayTexture(sve, T, T, n);
  atlas.format = THREE.RGBAFormat;
  atlas.wrapS = atlas.wrapT = THREE.RepeatWrapping;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.magFilter = THREE.LinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  return atlas;
}

let mat = null;
/** Materijal zgrada: slojevi teksture, boja po vrhu, prozori koji noću svijetle i snijeg na krovu. */
export function materijalZgrada() {
  if (mat) return mat;
  mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.userData.unique = true;
  const osnovni = THREE.Material.prototype.onBeforeCompile;
  mat.onBeforeCompile = (sh, rend) => {
    osnovni.call(mat, sh, rend);
    sh.uniforms.uSlojevi = { value: slojevi() };
    Object.assign(sh.uniforms, ZG_UNI);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 zg;\nvarying vec3 vZg;\nvarying vec3 vZgP;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZg = zg;\nvZgP = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
precision highp sampler2DArray;
uniform sampler2DArray uSlojevi;
uniform float uZgNoc; uniform float uZgBlagdan; uniform float uZgVrijeme;
varying vec3 vZg; varying vec3 vZgP;
float zgHash( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5453 ); }
float zgSum( vec2 p ) { vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( zgHash( i ), zgHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( zgHash( i + vec2( 0.0, 1.0 ) ), zgHash( i + 1.0 ), f.x ), f.y ); }`)
      .replace('#include <color_fragment>', `float zgS = floor( vZg.z + 0.5 );
vec4 zgT = texture( uSlojevi, vec3( vZg.xy, zgS ) );
float zgZid = smoothstep( 0.55, 0.95, zgT.a );
float zgStaklo = 1.0 - smoothstep( 0.05, 0.4, zgT.a );
diffuseColor.rgb = zgT.rgb * zgT.rgb * mix( vec3( 1.0 ), vColor, zgZid );
if ( zgS > 6.5 && zgS < 7.5 ) {
  float zgSn = smoothstep( 0.5, 0.72, zgSum( vZgP.xz * 0.55 ) * 0.7 + zgSum( vZgP.xz * 2.1 ) * 0.3 + 0.1 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.86, 0.9, 0.95 ), zgSn * uZgBlagdan );
}
if ( zgS > 9.5 && zgS < 10.5 ) diffuseColor.rgb = mix( vec3( 0.3, 0.28, 0.27 ), diffuseColor.rgb, uZgBlagdan );`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if ( zgS > 8.5 && zgS < 9.5 ) {
  float zgTr = 0.7 + 0.3 * sin( uZgVrijeme * 2.2 + floor( vZg.x * 4.0 ) * 2.4 );
  totalEmissiveRadiance += vec3( 1.0, 0.74, 0.34 ) * zgStaklo * uZgBlagdan * zgTr * ( 0.9 + 2.6 * uZgNoc );
} else if ( zgS < 6.5 ) {
  float zgG = zgHash( floor( vZg.xy ) + floor( vColor.rg * 97.0 ) );
  float zgUpaljen = zgS > 4.5 ? 1.0 : step( 0.42, zgG );
  totalEmissiveRadiance += mix( vec3( 1.0, 0.66, 0.3 ), vec3( 1.0, 0.82, 0.55 ), zgG ) * zgStaklo * zgUpaljen * ( zgS > 4.5 ? 0.14 + 0.62 * uZgNoc : 0.66 * uZgNoc );
}`);
  };
  mat.customProgramCacheKey = () => 'zgZgrade';
  return mat;
}

// ------------------------------------------------------------------ geometrija jednog komada
const BOJE = [
  [0xe8c987, 0xead9b6, 0xe2b48c, 0xd8d2c0, 0xe6cfa0, 0xc9d3bf, 0xdcb9a4, 0xf0dfae], // historicizam: austrougarska žuta i krem
  [0xe9dfc6, 0xd9c2a0, 0xcfd6cf, 0xe8c9b4, 0xdfd3e0, 0xf0e2b8, 0xc8cfd8, 0xe4b9a0],
  [0xf0dcae, 0xe8c78e, 0xeee6d6, 0xdfb9a0, 0xe9d3c0, 0xd6dcc6, 0xf2e2bc, 0xe0c8a8],
  [0xd6d8da, 0xc9c4bb, 0xdcd6cc, 0xbfc6cb, 0xe0dcd2, 0xcac2b4, 0xd2d8d8, 0xc6bfb2],
  [0xf0b98a, 0xf2d58a, 0xc7dcc0, 0xe79f8c, 0xf3e4c4, 0xb9cfdf, 0xeac0c4, 0xe0d08c],
].map((l) => l.map((h) => new THREE.Color(h)));
const CRIJEP = [0xb5603f, 0xa8553a, 0xc06a48, 0x9c5a44, 0xa9694e, 0x8f5a4a].map((h) => new THREE.Color(h));
const LIM = new THREE.Color(0x6f8f86);
const BIJELA = new THREE.Color(0xffffff);

class Mreza {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.z = [];
    this.i = [];
  }
  vrh(x, y, z, nx, ny, nz, c, u, v, s) {
    this.p.push(x, y, z);
    this.n.push(nx * 127, ny * 127, nz * 127);
    this.c.push(c.r * 255, c.g * 255, c.b * 255);
    this.z.push(u, v, s);
    return this.p.length / 3 - 1;
  }
  /** Okomiti zid od a do b; vani je lijevo od smjera (nx, nz). */
  zid(ax, az, bx, bz, y0, y1, nx, nz, c, s, u0, u1, v0, v1, y0b = y0) {
    if (y1 - Math.min(y0, y0b) < 0.02) return;
    const k = [
      this.vrh(ax, y0, az, nx, 0, nz, c, u0, v0, s), this.vrh(bx, y0b, bz, nx, 0, nz, c, u1, v0, s),
      this.vrh(bx, y1, bz, nx, 0, nz, c, u1, v1, s), this.vrh(ax, y1, az, nx, 0, nz, c, u0, v1, s),
    ];
    // strana prema van: provjeri smjer vektorskim umnoškom
    const van = (bz - az) * nx - (bx - ax) * nz < 0;
    if (van) this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    else this.i.push(k[0], k[2], k[1], k[0], k[3], k[2]);
  }
  trokuti(tocke, trok, y, n, c, s, m = 0.25) {
    const od = this.p.length / 3;
    tocke.forEach(([x, z], i) => this.vrh(x, typeof y === 'number' ? y : y[i], z, n[0], n[1], n[2], c, x * m, z * m, s));
    for (const [a, b, d] of trok) {
      const [A, B, D] = [tocke[a], tocke[b], tocke[d]];
      const gore = (B[1] - A[1]) * (D[0] - A[0]) - (B[0] - A[0]) * (D[1] - A[1]) > 0;
      if (gore) this.i.push(od + a, od + b, od + d);
      else this.i.push(od + a, od + d, od + b);
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    const n = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c), 3, true));
    g.setAttribute('zg', new THREE.Float32BufferAttribute(this.z, 3));
    g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere();
    return g;
  }
}
function unutar(p, x, z) {
  let u = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) u = !u;
  return u;
}
const V2 = ([x, z]) => new THREE.Vector2(x, z);

/** Dodaj jednu zgradu u mrežu komada. */
function zgrada(M, b) {
  const { p, rub, krov } = b;
  const boja = BOJE[b.stil][b.boja % 8];
  const sokl = boja.clone().multiplyScalar(0.72);
  const c2 = boja.clone().multiplyScalar(0.94);
  let pov = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    pov += p[i][0] * q[1] - q[0] * p[i][1];
  }
  const sm = Math.sign(pov) || 1;
  const kat = (b.vrh - b.g0 - 0.5) / b.kat;
  const prizemlje = b.g0 + Math.min(3, kat);
  p.forEach(([ax, az], i) => {
    const r = rub[i];
    if (r === RUB.ZAKLONJEN) return;
    const [bx, bz] = p[(i + 1) % p.length];
    const L = Math.hypot(bx - ax, bz - az);
    if (L < 0.02) return;
    const nx = (sm * (bz - az)) / L;
    const nz = (-sm * (bx - ax)) / L;
    const dno = r > -50 ? r : b.dno;
    if (r > -50 || L < 1.3) return void M.zid(ax, az, bx, bz, dno, b.vrh, nx, nz, c2, SLOJ.zid, 0, L / 3, dno / 3, b.vrh / 3);
    const polja = Math.max(1, Math.round(L / (b.stil === 3 ? 3 : 2.5)));
    const lice = r === RUB.PROCELJE;
    // pod prizemljem (na kosini) je kameni sokl
    M.zid(ax, az, bx, bz, dno, b.g0, nx, nz, sokl, SLOJ.kamen, 0, L / 3, dno / 3, b.g0 / 3);
    const s0 = !lice ? b.stil : b.lokal && b.kat > 1 ? SLOJ.izlog : SLOJ.vrata;
    M.zid(ax, az, bx, bz, b.g0, prizemlje, nx, nz, lice ? c2 : boja, s0, 0, Math.max(1, Math.round(polja / (s0 === b.stil ? 1 : 1.5))), 0, 1);
    if (b.kat > 1) M.zid(ax, az, bx, bz, prizemlje, b.vrh - 0.45, nx, nz, boja, b.stil, 0, polja, 0, b.kat - 1);
    // vijenac viri iznad ulice
    const V = lice ? 0.28 : 0.1;
    const ox = nx * V;
    const oz = nz * V;
    M.zid(ax + ox, az + oz, bx + ox, bz + oz, b.vrh - 0.5, b.vrh, nx, nz, BIJELA, SLOJ.vijenac, 0, Math.max(1, Math.round(L / 2.4)), 0, 1);
    for (const [y, ny] of [[b.vrh, 1], [b.vrh - 0.5, -1]]) {
      const k = [M.vrh(ax, y, az, 0, ny, 0, BIJELA, 0, 0, SLOJ.snijeg), M.vrh(bx, y, bz, 0, ny, 0, BIJELA, 1, 0, SLOJ.snijeg), M.vrh(bx + ox, y, bz + oz, 0, ny, 0, BIJELA, 1, 1, SLOJ.snijeg), M.vrh(ax + ox, y, az + oz, 0, ny, 0, BIJELA, 0, 1, SLOJ.snijeg)];
      if ((sm > 0) === (ny > 0)) M.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      else M.i.push(k[0], k[2], k[1], k[0], k[3], k[2]);
    }
    if (lice && b.kat > 1) M.zid(ax + nx * 0.09, az + nz * 0.09, bx + nx * 0.09, bz + nz * 0.09, prizemlje - 0.1, prizemlje + 0.1, nx, nz, BIJELA, SLOJ.snijeg, 0, L / 3, 0, 0.1);
  });
  if (b.prolaz) {
    // strop prolaza i zidovi uz put kroz zgradu
    const y = b.g0 + PROLAZ_H;
    M.trokuti(p, THREE.ShapeUtils.triangulateShape(p.map(V2), []).map(([i, j, k]) => [i, j, k]), y, [0, -1, 0], boja, SLOJ.kamen, 0.3);
    const n = M.i.length;
    for (let k = n - (p.length - 2) * 3; k < n; k += 3) [M.i[k], M.i[k + 1]] = [M.i[k + 1], M.i[k]];
    for (const [ax, az, bx, bz] of zgRub()) {
      if (!unutar(p, (ax + bx) / 2, (az + bz) / 2)) continue;
      const L = Math.hypot(bx - ax, bz - az);
      M.zid(ax, az, bx, bz, zgTlo(ax, az) - 0.3, y, -(bz - az) / L, (bx - ax) / L, c2, SLOJ.kamen, 0, L / 3, 0, y / 3, zgTlo(bx, bz) - 0.3);
    }
  }
  const crijep = b.stil === 3 ? LIM : CRIJEP[b.boja % CRIJEP.length];
  const obris = p.map(V2);
  if (krov.length > 2) {
    const visina = b.vrh + (b.stil === 3 ? 0.25 : Math.min(2.6, b.strmo * 1.15));
    const sve = [...p, ...krov];
    const y = sve.map((_, i) => (i < p.length ? b.vrh : visina));
    const trok = THREE.ShapeUtils.triangulateShape(obris, [krov.map(V2)]);
    // svaka ploha krova ima svoju normalu, da se kosine vide
    for (const t of trok) {
      const [A, B, D] = t.map((i) => new THREE.Vector3(sve[i][0], y[i], sve[i][1]));
      const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
      if (n.y < 0) n.negate();
      M.trokuti([A, B, D].map((q) => [q.x, q.z]), [[0, 1, 2]], [A.y, B.y, D.y], [n.x, n.y, n.z], crijep, SLOJ.crijep, 0.3);
    }
    M.trokuti(krov, THREE.ShapeUtils.triangulateShape(krov.map(V2), []), visina, [0, 1, 0], BIJELA, SLOJ.snijeg);
  } else M.trokuti(p, THREE.ShapeUtils.triangulateShape(obris, []), b.vrh, [0, 1, 0], crijep, SLOJ.crijep, 0.3);
  // dimnjak
  if (b.stil !== 3 && krov.length > 2 && b.boja % 3) {
    const [kx, kz] = krov[b.boja % krov.length];
    const cx = kx * 0.8 + (krov.reduce((s, q) => s + q[0], 0) / krov.length) * 0.2;
    const cz = kz * 0.8 + (krov.reduce((s, q) => s + q[1], 0) / krov.length) * 0.2;
    const y = b.vrh + 1;
    const H = 2.7;
    const k = 0.32;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) M.zid(cx + nx * k - nz * k, cz + nz * k - nx * k, cx + nx * k + nz * k, cz + nz * k + nx * k, y, y + H, nx, nz, CRIJEP[1], SLOJ.kamen, 0, 0.3, 0, 1);
    M.trokuti([[cx - k, cz - k], [cx + k, cz - k], [cx + k, cz + k], [cx - k, cz + k]], [[0, 1, 2], [0, 2, 3]], y + H, [0, 1, 0], BIJELA, SLOJ.snijeg);
  }
}

let poKomadu = null;
/** Zgrade razvrstane po komadu u kojem im je prva točka. */
export function zgradeKomada(kx, kz) {
  if (!poKomadu) {
    poKomadu = new Map();
    for (const b of zgZgrade()) {
      if (b.posebna) continue;
      const k = `${Math.floor(b.p[0][0] / KOMAD)},${Math.floor(b.p[0][1] / KOMAD)}`;
      if (!poKomadu.has(k)) poKomadu.set(k, []);
      poKomadu.get(k).push(b);
    }
  }
  return poKomadu.get(`${kx},${kz}`) || [];
}
export function geoZgrada(lista) {
  const M = new Mreza();
  for (const b of lista) zgrada(M, b);
  return M.p.length ? M.geo() : null;
}

// ------------------------------------------------------------------ tlo
let tloM = null;
export function materijalTla() {
  if (tloM) return tloM;
  tloM = new THREE.MeshLambertMaterial({ color: 0xffffff });
  tloM.userData.unique = true;
  const maska = new THREE.Texture();
  maska.minFilter = THREE.LinearMipmapLinearFilter;
  maska.flipY = false;
  maska.anisotropy = 4;
  if (typeof Image !== 'undefined') {
    const im = new Image();
    im.onload = () => {
      maska.image = im;
      maska.needsUpdate = true;
    };
    im.src = '/slike/zagreb-tlo.png';
  }
  const osnovni = THREE.Material.prototype.onBeforeCompile;
  tloM.onBeforeCompile = (sh, rend) => {
    osnovni.call(tloM, sh, rend);
    // tlo se pred kamerom ne razrjeđuje, kao ni u Divljini
    sh.uniforms.uKamera = { value: new THREE.Vector4(0, 1, 1, 0) };
    sh.uniforms.uMaska = { value: maska };
    Object.assign(sh.uniforms, ZG_UNI);
    const B = ZG_BOUNDS;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTlo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTlo = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vTlo; uniform sampler2D uMaska; uniform float uZgBlagdan;
float tHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
float tSum( vec2 p ) { vec2 i = floor( p ); vec2 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( tHash( i ), tHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( tHash( i + vec2( 0.0, 1.0 ) ), tHash( i + 1.0 ), f.x ), f.y ); }
float tFuga( vec2 p, float s ) { vec2 f = abs( fract( p ) - 0.5 ); vec2 w = fwidth( p ) + s; vec2 q = smoothstep( 0.5 - w, vec2( 0.5 ), f ); return max( q.x, q.y ) * ( 1.0 - smoothstep( 0.25, 0.7, max( fwidth( p.x ), fwidth( p.y ) ) ) ); }`)
      .replace('#include <color_fragment>', `vec4 zm = texture2D( uMaska, ( vTlo - vec2( ${B.minX.toFixed(1)}, ${B.minZ.toFixed(1)} ) ) / vec2( ${(B.maxX - B.minX).toFixed(1)}, ${(B.maxZ - B.minZ).toFixed(1)} ) );
float n1 = tSum( vTlo * 0.35 ); float n2 = tSum( vTlo * 1.9 ); float n3 = tSum( vTlo * 7.0 );
// kamene ploče pješačkih ulica i trgova, kocka na Gornjem gradu, asfalt na cestama
float trg = step( vTlo.x, 47.0 ) * step( -62.0, vTlo.x ) * step( -33.0, vTlo.y ) * step( vTlo.y, 32.0 );
float gornji = step( vTlo.x, -53.0 ) * step( vTlo.y, -58.0 );
vec2 pl = vTlo * mat2( 0.985, 0.174, -0.174, 0.985 );
float ploca = tHash( floor( pl * vec2( 1.0, 2.0 ) ) );
vec3 kamen = mix( vec3( 0.44, 0.42, 0.395 ), vec3( 0.52, 0.5, 0.47 ), ploca ) * ( 0.93 + 0.1 * n2 );
kamen *= 1.0 - 0.3 * tFuga( pl * vec2( 1.0, 2.0 ), 0.02 );
vec3 plTrg = mix( vec3( 0.5, 0.485, 0.46 ), vec3( 0.56, 0.54, 0.51 ), tHash( floor( pl * 1.25 ) ) );
plTrg *= 1.0 - 0.25 * tFuga( pl * 1.25, 0.02 );
vec2 crta = abs( fract( pl / 7.0 ) - 0.5 );
plTrg = mix( plTrg, vec3( 0.4, 0.25, 0.21 ), smoothstep( 0.462, 0.472, max( crta.x, crta.y ) ) * 0.75 );
kamen = mix( kamen, plTrg, trg );
vec3 kocka = mix( vec3( 0.3, 0.29, 0.28 ), vec3( 0.42, 0.405, 0.385 ), tHash( floor( pl * 4.0 ) ) ) * ( 1.0 - 0.35 * tFuga( pl * 4.0, 0.05 ) );
kamen = mix( kamen, kocka, gornji * 0.85 );
vec3 asfalt = vec3( 0.215, 0.215, 0.225 ) * ( 0.88 + 0.2 * n3 + 0.12 * n1 );
vec3 c = mix( kamen, asfalt, smoothstep( 0.35, 0.6, zm.g ) * ( 1.0 - gornji ) * ( 1.0 - trg ) );
vec3 trava = mix( vec3( 0.2, 0.3, 0.1 ), vec3( 0.3, 0.39, 0.15 ), n1 );
vec3 snijeg = vec3( 0.84, 0.88, 0.94 ) * ( 0.94 + 0.08 * n2 );
c = mix( c, mix( trava, snijeg, uZgBlagdan * smoothstep( 0.1, 0.32, n1 * 0.6 + n2 * 0.4 ) ), smoothstep( 0.35, 0.65, zm.r ) );
// ostaci snijega uz rubove i u kutovima
float ostaci = smoothstep( 0.68, 0.8, n1 * 0.65 + n2 * 0.35 ) * ( 1.0 - smoothstep( 0.3, 0.5, zm.g ) ) * ( 1.0 - 0.75 * trg );
c = mix( c, snijeg, ostaci * uZgBlagdan * 0.8 );
c = mix( c, vec3( 0.5, 0.52, 0.55 ), smoothstep( 0.3, 0.7, zm.b ) );
diffuseColor.rgb = c;`);
  };
  tloM.customProgramCacheKey = () => 'zgTlo';
  return tloM;
}
/** Mreža tla od čvora (i0, j0), n × m polja. */
export function geoTla(i0, j0, n, m) {
  const { x0, z0, korak } = ZG_MREZA;
  const p = [];
  const nr = [];
  const id = [];
  const y = (i, j) => zgTlo(x0 + i * korak, z0 + j * korak);
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const a = i0 + i;
    const b = j0 + j;
    p.push(x0 + a * korak, y(a, b), z0 + b * korak);
    const v = new THREE.Vector3(y(a - 1, b) - y(a + 1, b), 2 * korak, y(a, b - 1) - y(a, b + 1)).normalize();
    nr.push(v.x, v.y, v.z);
  }
  const W = n + 1;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = j * W + i;
    id.push(a, a + W, a + 1, a + W, a + W + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3));
  g.setIndex(id);
  g.computeBoundingSphere();
  return g;
}
