// Gajna i Šuma Striborova: oblik terena, vode, staze i važna mjesta. Čista matematika bez
// Three.js, pa je dijele svjetovi (gajna.js, stribor.js), sadržaj i testovi.
// Koordinate kao svugdje: -z je sjever, +z jug (prema Savi).
import { distPolyline } from './dilj-teren.js';

export { distPolyline };

export function glatko(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** Visine na mreži: isti trokuti kao PlaneGeometry, pa pas i stvari stoje točno na nacrtanom tlu. */
export class Mreza {
  constructor(fn, size = 340, seg = 170) {
    this.size = size;
    this.seg = seg;
    this.step = size / seg;
    this.fn = fn;
    this.h = null;
  }

  tlo(x, z) {
    const n = this.seg + 1;
    if (!this.h) {
      this.h = new Float32Array(n * n);
      for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) this.h[iz * n + ix] = this.fn(-this.size / 2 + ix * this.step, -this.size / 2 + iz * this.step);
    }
    const fx = Math.min(this.seg - 1e-6, Math.max(0, (x + this.size / 2) / this.step));
    const fz = Math.min(this.seg - 1e-6, Math.max(0, (z + this.size / 2) / this.step));
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const u = fx - ix;
    const v = fz - iz;
    const a = this.h[iz * n + ix];
    const b = this.h[(iz + 1) * n + ix];
    const c = this.h[(iz + 1) * n + ix + 1];
    const d = this.h[iz * n + ix + 1];
    if (u + v <= 1) return a + (d - a) * u + (b - a) * v;
    return c + (b - c) * (1 - u) + (d - c) * (1 - v);
  }
}

/** Je li točka na nekoj od staza (pad = dodatni rub)? */
export function naStaziOd(staze, x, z, pad = 0) {
  for (const s of staze) if (distPolyline(s.pts, x, z) < s.w / 2 + pad) return s;
  return null;
}

const ravnina = (platoi, x, z, h) => {
  for (const p of platoi) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 6) h += (p.h - h) * (1 - glatko(p.r, p.r + 6, d));
  }
  return h;
};

// =================================================================== GAJNA
export const GJ_BOUNDS = { minX: -116, maxX: 116, minZ: -98, maxZ: 96 };
export const GJ = {
  skela: { x: -84, z: 74 },
  salas: { x: -54, z: 38 },
  stado: { x: 2, z: 46 },
  konji: { x: 66, z: 46 },
  cardak: { x: 10, z: 4 },
  velika: { x: -28, z: -32, rx: 20, rz: 12 },
  zabnjak: { x: 48, z: -22, rx: 17, rz: 12 },
  mrijest: { x: 92, z: 2, rx: 11, rz: 17 },
  otok: { x: 48, z: -22 },
  hrastik: { x: -90, z: -10 },
  ustava: { x: -60, z: -66 },
  nasip: { x: 0, z: -84 },
  sjenica: { x: 80, z: -52 },
  ladja: { x: 88, z: 74 },
};
// razine vode: bare su prije questa gotovo suhe, a kad se ustava otvori napune se
export const GJ_SUHO = -1.25;
export const GJ_PUNO = -0.1;
export const GJ_SAVA = -0.7;
export const GJ_BARE = [GJ.velika, GJ.zabnjak, GJ.mrijest];
export const GJ_KANAL = [[-60, -76], [-60, -58], [-52, -46], [-40, -36], [-14, -30], [12, -26], [34, -24], [62, -20], [78, -10], [88, 0]];

function gjVisina(x, z) {
  let h = 0.55 + 0.22 * Math.sin(x * 0.06 + 0.8) * Math.cos(z * 0.05) + 0.12 * Math.sin(x * 0.13 - z * 0.1);
  // savski nasip na sjeveru
  h += 3.2 * (1 - glatko(2.2, 9, Math.abs(z - GJ.nasip.z)));
  // kanal s Dilja prema barama (plitak: pas ga pregazi)
  if (z > -78) {
    const dk = distPolyline(GJ_KANAL, x, z);
    if (dk < 4.5) h += (-0.42 - h) * (1 - glatko(1.6, 4.5, dk));
  }
  for (const b of GJ_BARE) {
    const d = Math.hypot((x - b.x) / b.rx, (z - b.z) / b.rz);
    if (d < 1.35) h += (-1.5 - h) * (1 - glatko(0.55, 1.35, d));
  }
  // Otok čaplji usred Žabnjaka
  const o = Math.hypot(x - GJ.otok.x, z - GJ.otok.z);
  if (o < 7) h += (0.55 - h) * (1 - glatko(3, 7, o));
  // Sava
  h += (-3 - h) * glatko(80, 87, z) * (1 - glatko(136, 146, z));
  return h;
}
const GJ_PLATOI = [
  { ...GJ.skela, r: 7 }, { ...GJ.salas, r: 14 }, { ...GJ.cardak, r: 10 }, { ...GJ.sjenica, r: 6 }, { ...GJ.ustava, r: 0 },
].filter((p) => p.r).map((p) => ({ x: p.x, z: p.z, r: p.r, h: 0.6 }));
export const gjMreza = new Mreza((x, z) => (z > 80 ? gjVisina(x, z) : ravnina(GJ_PLATOI, x, z, gjVisina(x, z))));

// drveni mol za skelu
export const GJ_MOL = { x1: -87, z1: 78, x2: -81, z2: 91, y: 0.62 };
export const naGjMolu = (x, z) => x >= GJ_MOL.x1 && x <= GJ_MOL.x2 && z >= GJ_MOL.z1 && z <= GJ_MOL.z2;
// drveni mostić preko kanala na sjevernoj stazi
export const GJ_MOSTIC = { x: 7.8, z: -26.6, w: 2.8, d: 12, y: 0.62 };
export const naGjMosticu = (x, z) => Math.abs(x - GJ_MOSTIC.x) <= GJ_MOSTIC.w / 2 && Math.abs(z - GJ_MOSTIC.z) <= GJ_MOSTIC.d / 2;
export function gjTlo(x, z) {
  if (naGjMolu(x, z)) return GJ_MOL.y;
  const h = gjMreza.tlo(x, z);
  return naGjMosticu(x, z) ? Math.max(h, GJ_MOSTIC.y) : h;
}

export const GJ_STAZE = [
  { id: 'glavna', w: 3, pts: [[-84, 78], [-82, 64], [-70, 50], [-44, 46], [-22, 40], [-4, 24], [6, 14]] },
  { id: 'istok', w: 2.4, pts: [[14, 14], [28, 26], [44, 38], [58, 46]] },
  { id: 'nasip', w: 2.6, pts: [[-108, -84], [-60, -84], [0, -84], [60, -84], [108, -84]] },
  { id: 'sjever', w: 2.2, pts: [[10, -8], [8, -22], [6, -40], [4, -60], [2, -82]] },
  { id: 'hrastik', w: 2.2, pts: [[-66, 30], [-76, 16], [-84, 2]] },
  { id: 'ustava', w: 2, pts: [[-88, -26], [-80, -44], [-66, -62]] },
  { id: 'sjenica', w: 2, pts: [[6, -46], [28, -50], [54, -50], [76, -50]] },
  { id: 'ladja', w: 2, pts: [[70, 54], [78, 64], [86, 70]] },
];

// =================================================================== ŠUMA STRIBOROVA
export const ST_BOUNDS = { minX: -104, maxX: 104, minZ: -100, maxZ: 98 };
export const ST = {
  rub: { x: 0, z: 82 },
  koliba: { x: -46, z: 58 },
  polja: { x: 52, z: 58 },
  jaglac: { x: 80, z: -14 },
  hrast: { x: 0, z: -14 },
  krcevina: { x: -44, z: -22 },
  uvala: { x: -86, z: -6, r: 13 },
  zdenac: { x: -58, z: -70 },
  legen: { x: 60, z: -66 },
  brana: { x: 34, z: 34 },
  most: { x: 0, z: 26 },
  most2: { x: 76, z: 12 },
  mlin: { x: -92, z: 33.5 },
  vrt: { x: -8, z: -64 },
  stala: { x: 90, z: 61 },
  mokos: { x: -58, z: 84 },
};
export const ST_VODA = 0;
export const ST_RIJEKA = [[-130, 16], [-72, 20], [-40, 28], [-16, 28], [0, 26], [20, 25], [36, 24], [58, 16], [76, 12], [130, 18]];
const ST_BRDA = [
  [-58, -72, 8, 20], // kamenita visoravan
  [62, -72, 6, 26], // Legen-grad
  [0, -14, 2.6, 18], // brežuljak Striborova hrasta
  [92, -30, 5, 16],
  [-90, -50, 6, 18],
  [10, -96, 8, 22],
];
function stVisina(x, z) {
  let h = 1.5;
  for (const [bx, bz, bh, bs] of ST_BRDA) h += bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (2 * bs * bs));
  h += 0.35 * Math.sin(x * 0.08 + 1.1) * Math.cos(z * 0.07) + 0.2 * Math.sin(x * 0.15 - z * 0.12);
  const rub = Math.max(Math.abs(x) - 98, Math.abs(z) - 94, 0);
  h += 9 * glatko(0, 34, rub); // blag brežuljkast rub, da se iznad šume vidi nebo
  const dr = distPolyline(ST_RIJEKA, x, z);
  if (dr < 8) h += (-1.5 - h) * (1 - glatko(2.4, 8, dr));
  const du = Math.hypot(x - ST.uvala.x, z - ST.uvala.z);
  if (du < ST.uvala.r + 7) h += (-1.7 - h) * (1 - glatko(ST.uvala.r - 6, ST.uvala.r + 7, du));
  return h;
}
const ST_PLATOI = [
  { ...ST.rub, r: 9 }, { ...ST.koliba, r: 11 }, { ...ST.polja, r: 17 }, { ...ST.hrast, r: 11 }, { ...ST.krcevina, r: 9 },
  { ...ST.zdenac, r: 8 }, { ...ST.legen, r: 15 }, { ...ST.jaglac, r: 10 },
  { x: -88, z: 38.5, r: 9 }, { ...ST.vrt, r: 11 }, { ...ST.stala, r: 11 }, { ...ST.mokos, r: 5 },
].map((p) => ({ x: p.x, z: p.z, r: p.r, h: stVisina(p.x, p.z) }));
// uz rijeku se tlo ne ravna, da obala i korito ostanu isti
export const stMreza = new Mreza((x, z) => (distPolyline(ST_RIJEKA, x, z) < 8 ? stVisina(x, z) : ravnina(ST_PLATOI, x, z, stVisina(x, z))));

// dva drvena mosta preko Zlovode (idu u smjeru sjever-jug)
export const ST_MOSTOVI = [{ ...ST.most, w: 3.4, d: 17 }, { ...ST.most2, w: 3, d: 17 }].map((m) => ({
  ...m,
  y: Math.max(stMreza.tlo(m.x, m.z - m.d / 2), stMreza.tlo(m.x, m.z + m.d / 2)) + 0.12,
}));
export const naStMostu = (x, z) => ST_MOSTOVI.find((m) => Math.abs(x - m.x) <= m.w / 2 && Math.abs(z - m.z) <= m.d / 2) || null;
export function stTlo(x, z) {
  const m = naStMostu(x, z);
  return m ? Math.max(m.y, stMreza.tlo(x, z)) : stMreza.tlo(x, z);
}

export const ST_STAZE = [
  { id: 'glavna', w: 3, pts: [[0, 90], [0, 76], [-2, 60], [0, 44], [0, 34], [0, 18], [0, 4]] },
  { id: 'koliba', w: 2.2, pts: [[-4, 66], [-18, 62], [-36, 58]] },
  { id: 'proplanak', w: 1.8, pts: [[-1, 82], [-8, 82], [-15, 80]] },
  { id: 'polja', w: 2.2, pts: [[2, 62], [18, 60], [36, 58]] },
  { id: 'krcevina', w: 2.2, pts: [[-12, -14], [-24, -18], [-36, -22]] },
  { id: 'uvala', w: 2, pts: [[-52, -20], [-62, -14], [-70, -10]] },
  { id: 'zdenac', w: 2, pts: [[-46, -30], [-50, -44], [-56, -60]] },
  { id: 'legen', w: 2.4, pts: [[10, -22], [24, -36], [40, -50], [50, -58]] },
  { id: 'jaglac', w: 2, pts: [[14, -14], [36, -12], [58, -12], [70, -14]] },
  { id: 'mlin', w: 2, pts: [[-56, 58], [-68, 52], [-80, 44]] },
  { id: 'mokos', w: 1.8, pts: [[-80, 48], [-72, 62], [-62, 79]] },
  { id: 'vrt', w: 2, pts: [[-13, -17], [-16, -30], [-13, -42], [-8, -53]] },
  { id: 'stala', w: 1.9, pts: [[68, 56], [78, 59], [86, 60.5]] },
  { id: 'most2', w: 2, pts: [[64, 46], [72, 32], [76, 22], [76, 2], [78, -6]] },
];
