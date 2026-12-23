// Dolina basni: oblik tla, potok, Sava, staze i važna mjesta. Čista matematika bez Three.js, pa je
// dijele svijet (basne.js), sadržaj (basne-sadrzaj.js) i testovi. -z je sjever, +z jug (prema Savi).
import { distPolyline, glatko, Mreza, naStaziOd } from './krajevi-teren.js';

export { distPolyline, glatko, naStaziOd };

export const BS_BOUNDS = { minX: -98, maxX: 98, minZ: -96, maxZ: 90 };
export const BS = {
  davor: { x: 2, z: 60 },
  skola: { x: -14, z: 40 },
  zdenac: { x: -6, z: 54 },
  bus: { x: 32, z: 70 },
  gaj: { x: -66, z: 44 },
  brvno: { x: -31, z: 10 },
  kolo: { x: 4, z: 12 },
  dvor: { x: 58, z: 44 },
  lan: { x: 58, z: 2 },
  stijena: { x: -72, z: -12 },
  bara: { x: -76, z: -54, r: 9 },
  gajKojiHoda: { x: 2, z: -56 },
  loncarnica: { x: 52, z: -48 },
  brdo: { x: 80, z: -78 },
};
export const BS_VODA = 0;
export const BS_POTOK = [[-34, -130], [-32, -80], [-38, -50], [-28, -18], [-31, 10], [-36, 34], [-32, 58], [-30, 100]];
const BRDA = [
  [80, -80, 8, 15], // vjetrovito brdo
  [-76, -14, 4.5, 12], // Kurjakova stijena
  [0, -94, 5, 22],
  [-92, 72, 4, 16],
  [94, 24, 4, 14],
];

function visina(x, z) {
  let h = 1.5;
  for (const [bx, bz, bh, bs] of BRDA) h += bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (2 * bs * bs));
  h += 0.32 * Math.sin(x * 0.07 + 0.6) * Math.cos(z * 0.08) + 0.16 * Math.sin(x * 0.16 - z * 0.11);
  const rub = Math.max(Math.abs(x) - 92, -90 - z, 0);
  h += 8 * glatko(0, 34, rub);
  const dp = distPolyline(BS_POTOK, x, z);
  if (dp < 6.5) h += (-1.35 - h) * (1 - glatko(1.8, 6.5, dp));
  const db = Math.hypot(x - BS.bara.x, z - BS.bara.z);
  if (db < BS.bara.r + 5) h += (-1.2 - h) * (1 - glatko(BS.bara.r - 5, BS.bara.r + 5, db));
  h += (-3 - h) * glatko(78, 86, z) * (1 - glatko(134, 146, z)); // Sava
  return h;
}
const PLATOI = [
  { ...BS.davor, r: 19 }, { ...BS.bus, r: 8 }, { ...BS.gaj, r: 12 }, { ...BS.kolo, r: 12 }, { ...BS.dvor, r: 13 },
  { ...BS.lan, r: 14 }, { ...BS.stijena, r: 6 }, { ...BS.gajKojiHoda, r: 11 }, { ...BS.loncarnica, r: 11 }, { ...BS.brdo, r: 5 },
].map((p) => ({ x: p.x, z: p.z, r: p.r, h: Math.max(1, visina(p.x, p.z)) }));

export const bsMreza = new Mreza((x, z) => {
  let h = visina(x, z);
  if (z > 74 || distPolyline(BS_POTOK, x, z) < 6.5) return h;
  for (const p of PLATOI) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 6) h += (p.h - h) * (1 - glatko(p.r, p.r + 6, d));
  }
  return h;
});

// tri prijelaza preko potoka (idu istok-zapad); srednji je široko brvno iz basne o psu i njegovoj slici
export const BS_MOSTOVI = [{ x: -33.5, z: 50, w: 17, d: 3.2 }, { x: BS.brvno.x, z: BS.brvno.z, w: 17, d: 2.6, brvno: true }, { x: -37.5, z: -52, w: 17, d: 3 }].map((m) => ({
  ...m,
  y: Math.max(bsMreza.tlo(m.x - m.w / 2, m.z), bsMreza.tlo(m.x + m.w / 2, m.z)) + 0.1,
}));
export const naBsMostu = (x, z) => BS_MOSTOVI.find((m) => Math.abs(x - m.x) <= m.w / 2 && Math.abs(z - m.z) <= m.d / 2) || null;
export function bsTlo(x, z) {
  const m = naBsMostu(x, z);
  return m ? Math.max(m.y, bsMreza.tlo(x, z)) : bsMreza.tlo(x, z);
}

export const BS_STAZE = [
  { id: 'glavna', w: 3, pts: [[28, 66], [14, 62], [6, 54], [5, 40], [4, 24]] },
  { id: 'gaj', w: 2.4, pts: [[8, 60], [-8, 60], [-20, 54], [-26, 50], [-41, 50], [-54, 46]] },
  { id: 'dvor', w: 2.2, pts: [[6, 44], [22, 42], [46, 44]] },
  { id: 'lan', w: 2.2, pts: [[15, 12], [30, 8], [45, 4]] },
  { id: 'brvno', w: 2.2, pts: [[-7, 12], [-22, 10], [-40, 10], [-54, 2], [-63, -6]] },
  { id: 'bara', w: 1.9, pts: [[-66, -20], [-64, -32], [-64, -42]] },
  { id: 'gajHoda', w: 2.2, pts: [[4, 0], [4, -20], [3, -44]] },
  { id: 'sjever', w: 2, pts: [[-8, -54], [-28, -52], [-46, -52], [-62, -46]] },
  { id: 'loncarnica', w: 2.4, pts: [[4, -14], [20, -26], [34, -38], [43, -44]] },
  { id: 'brdo', w: 2, pts: [[60, -54], [68, -62], [74, -70], [78, -74]] },
];
