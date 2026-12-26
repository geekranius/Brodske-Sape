// Zagreb: visine, rub ulica i mjesta. Čista matematika bez Three.js, pa je dijele svijet
// (zagreb.js), sadržaj (zagreb-sadrzaj.js) i testovi. 1 jedinica = 2 m u stvarnosti, -z je sjever.
import { ZG_BOUNDS, ZG_VISINE, ZG_ZGRADE, ZG_RUB, ZG_STABLA, ZG_STUBE, ZG_PUTEVI } from './zagreb-karta.js';

export { ZG_BOUNDS };

function int16(b64) {
  const s = atob(b64);
  const u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Int16Array(u.buffer);
}
const lijeno = (fn) => {
  let v;
  return () => (v ??= fn());
};

const V = ZG_VISINE;
const visine = lijeno(() => int16(V.b64));

/** Visina tla: isti trokuti kao nacrtana mreža, pa šape i zgrade stoje točno na njoj. */
export function zgTlo(x, z) {
  const h = visine();
  const fx = Math.min(V.nx - 1.001, Math.max(0, (x - V.x0) / V.korak));
  const fz = Math.min(V.nz - 1.001, Math.max(0, (z - V.z0) / V.korak));
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const u = fx - i;
  const v = fz - j;
  const a = h[j * V.nx + i];
  const b = h[(j + 1) * V.nx + i];
  const c = h[(j + 1) * V.nx + i + 1];
  const d = h[j * V.nx + i + 1];
  return (u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v)) / 100;
}
export const ZG_MREZA = { x0: V.x0, z0: V.z0, korak: V.korak, nx: V.nx, nz: V.nz };

/**
 * Zgrade s karte: { p: [[x, z]…] (tlocrt), rub: [oznaka po bridu], krov: [[x, z]…], stil, kat, lokal, posebna, prolaz (kroz nju se hoda), boja, g0, dno, vrh, strmo }
 * Oznaka brida: -2 = pročelje na ulici, -1 = zaklonjen susjedom, -3 = dvorište, ≥ 0 = vidi se tek iznad te visine.
 */
export const zgZgrade = lijeno(() => {
  const a = int16(ZG_ZGRADE);
  const out = [];
  let o = 0;
  while (a[o]) {
    const [n, m, stil, kat, zast, boja, g0, dno, vrh, strmo] = a.subarray(o, o + 10);
    o += 10;
    const p = [];
    const rub = [];
    for (let i = 0; i < n; i++, o += 3) {
      p.push([a[o] / 20, a[o + 1] / 20]);
      rub.push(a[o + 2] >= 0 ? a[o + 2] / 20 - 20 : a[o + 2] - 100);
    }
    const krov = [];
    for (let i = 0; i < m; i++, o += 2) krov.push([a[o] / 20, a[o + 1] / 20]);
    out.push({ p, rub, krov, stil, kat, lokal: !!(zast & 1), posebna: !!(zast & 2), prolaz: !!(zast & 4), boja, g0: g0 / 20, dno: dno / 20, vrh: vrh / 20, strmo: strmo / 20 });
  }
  return out;
});
export const RUB = { PROCELJE: -102, ZAKLONJEN: -101, DVORISTE: -103 };

/** Rub prostora po kojem se hoda: [ax, az, bx, bz, vrsta] (0 = zgrada, 1 = zid, 2 = kraj karte); vani je s (dz, -dx) strane. */
export const zgRub = lijeno(() => {
  const a = int16(ZG_RUB);
  const out = [];
  for (let i = 0; i < a.length; i += 5) out.push([a[i] / 20, a[i + 1] / 20, a[i + 2] / 20, a[i + 3] / 20, a[i + 4]]);
  return out;
});
export const zgStabla = lijeno(() => {
  const a = int16(ZG_STABLA);
  const out = [];
  for (let i = 0; i < a.length; i += 2) out.push([a[i] / 20, a[i + 1] / 20]);
  return out;
});

/** Stube: { w, pts }. */
export const zgStube = lijeno(() => {
  const a = int16(ZG_STUBE);
  const out = [];
  for (let o = 0; o < a.length;) {
    const n = a[o];
    const s = { w: a[o + 1] / 20, pts: [] };
    o += 2;
    for (let i = 0; i < n; i++, o += 2) s.pts.push([a[o] / 20, a[o + 1] / 20]);
    out.push(s);
  }
  return out;
});
/** Pješački putevi s karte: [[x, z]…] po putu, najduži prvi. */
export const zgPutevi = lijeno(() => {
  const a = int16(ZG_PUTEVI);
  const out = [];
  for (let o = 0; o < a.length;) {
    const n = a[o++];
    const p = [];
    for (let i = 0; i < n; i++, o += 2) p.push([a[o] / 20, a[o + 1] / 20]);
    out.push(p);
  }
  return out;
});
export const PROLAZ_H = 3.7;

// ------------------------------------------------------------------ mjesta
export const ZG = {
  ban: { x: 0, z: -3.5 }, // u stvarnosti spomenik gleda prema jugu
  mandusevac: { x: 27.1, z: 5, r: 4.2 },
  bor: { x: -27, z: -9 },
  europski: { x: 90, z: -13 },
  dolac: { x: -2, z: -62 },
  barica: { x: -17, z: -43 },
  katedrala: { x: 99.9, z: -78.8 },
  kaptolStup: { x: 52.9, z: -88.6 },
  marko: { x: -140.1, z: -184.6 },
  lotrscak: { x: -155.9, z: -86.5 },
  uspDolje: { x: -164.3, z: -45 },
  uspGore: { x: -165.2, z: -79 },
  kamenita: { x: -77.8, z: -149.6 },
  cvjetni: { x: -124, z: 46 },
  zrinjevac: { x: 38.2, z: 147.5 },
  gljiva: { x: 24.3, z: 123.2 },
  meteo: { x: 33, z: 97 },
  paviljon: { x: 52.4, z: 332.6 },
  led: { x: 55, z: 374, rx: 17, rz: 27 },
  tomislav: { x: 57, z: 424 },
  kolodvor: { x: 57.5, z: 467 },
  neboder: { x: -52.7, z: 11.9 },
};

// tramvaj: stvarne pruge s karte (istok-zapad preko Trga i sjever-jug uz Zrinjevac do kolodvora)
export const PRUGE = {
  ilica: [[-234, -10], [-202, -7], [-163, -6], [-106, -1], [-61, 0], [-46, 0], [-27, 3], [4, 10], [16, 14], [53, 29], [67, 34], [186, 45]],
  zrinjevac: [[4, 10], [10, 14.5], [13, 18], [13.5, 24], [8, 74], [8, 93], [12, 139], [19, 203], [25, 259], [30, 402]],
};

/** Udaljenost točke od izlomljene crte. */
export function odCrte(pts, x, z) {
  let naj = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1];
    const dx = pts[i][0] - ax;
    const dz = pts[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    naj = Math.min(naj, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return naj;
}

// ------------------------------------------------------------------ kvart: za glazbu, zvukove i natpise
const KVARTOVI = [
  ['trg', -62, -32, 47, 32], ['europski', 47, -31, 126, 0], ['kaptol', 34, -120, 142, -31], ['dolac', -19, -90, 16, -36],
  ['strossmayerovo', -236, -91, -86, -56], ['markov', -161, -206, -123, -155], ['gornji', -236, -262, -86, -91],
  ['radiceva', -86, -262, -53, -33], ['tkalca', -53, -262, -19, -33], ['ribnjak', 58, -262, 188, -31],
  ['cvjetni', -141, 27, -34, 69], ['ilica', -236, -56, -62, 27], ['zrinjevac', 0, 86, 82, 206], ['strossmayerov', 6, 206, 92, 304],
  ['tomislavac', 6, 304, 104, 476],
];
export function kvartAt(x, z) {
  for (const [id, x1, z1, x2, z2] of KVARTOVI) if (x >= x1 && x <= x2 && z >= z1 && z <= z2) return id;
  return z < -91 ? 'kaptol' : 'donji';
}
export const KVART_RECT = Object.fromEntries(KVARTOVI.map(([id, ...r]) => [id, r]));
