// Velika staza za snowboard: 690 m dug spust na vlastitom brijegu zapadno od Papuka, bez Three.js.
// Staza je opisana kao ravna traka: z = metri od starta, x = lijevo-desno od sredine (x > 0 je lijevo
// kad se gleda nizbrdo, kao i svugdje u igri). uSvijet() je savije u zavoje, pa fizika ostaje ravna i brza.
const PI = Math.PI;
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const STAZA = { x: -430, z: -300, duljina: 690, cilj: 652, pol: 13, rub: 8, van: 40, zadnjiX: -250 };
export const STAZA_GRANICE = { minX: -520, maxX: -330, minZ: -316, maxZ: 362 };

// ---------------- središnja crta: blage zavojnice
const smjerStaze = (s) => 0.5 * Math.sin((s - 30) * 2 * PI / 230) * smooth(20, 80, s) * (1 - smooth(585, 640, s));
const N = STAZA.duljina + 20;
const crta = new Float64Array((N + 1) * 3); // x, z, visina na svaki metar
// nagib po dijelovima: [metar, nagib]; između je glatko
const NAGIBI = [[0, 0.1], [20, 0.24], [60, 0.18], [120, 0.21], [200, 0.15], [330, 0.15], [360, 0.17], [400, 0.2], [500, 0.17], [585, 0.2], [600, 0.25], [635, 0.17], [660, 0.03], [690, 0]];
function nagibNa(s) {
  for (let i = 1; i < NAGIBI.length; i++) if (s <= NAGIBI[i][0]) return NAGIBI[i - 1][1] + (NAGIBI[i][1] - NAGIBI[i - 1][1]) * smooth(NAGIBI[i - 1][0], NAGIBI[i][0], s);
  return 0;
}
{
  let pad = 0;
  const nag = [];
  for (let i = 0; i <= N; i++) { nag.push(nagibNa(i)); pad += i ? (nag[i] + nag[i - 1]) / 2 : 0; }
  let x = STAZA.x;
  let z = STAZA.z;
  let y = pad + 2;
  for (let i = 0; i <= N; i++) {
    crta[i * 3] = x;
    crta[i * 3 + 1] = z;
    crta[i * 3 + 2] = y;
    const h = smjerStaze(i + 0.5);
    x += Math.sin(h);
    z += Math.cos(h);
    y -= (nag[i] + (nag[i + 1] ?? 0)) / 2;
  }
}
const iz = (s, k) => {
  const t = Math.max(0, Math.min(N - 1e-6, s));
  const i = Math.floor(t);
  return crta[i * 3 + k] + (crta[i * 3 + 3 + k] - crta[i * 3 + k]) * (t - i);
};
export const osnova = (s) => iz(s, 2);

// ---------------- što je na stazi
/** Rampe: z = rub (odraz), dul = zalet, vis = visina ruba. */
export const RAMPE = [
  { x: 0, z: 42, sir: 6, dul: 6, vis: 1.1 },
  { x: -4, z: 98, sir: 5, dul: 6, vis: 1.4 }, { x: 4, z: 98, sir: 5, dul: 6, vis: 1.4 },
  { x: 0, z: 126, sir: 9, dul: 7, vis: 1.8 },
  { x: 0, z: 190, sir: 6, dul: 6, vis: 1.4 },
  { x: 0, z: 372, sir: 7, dul: 8, vis: 2.2 },
  { x: -4.5, z: 414, sir: 5, dul: 6, vis: 1.5 }, { x: 4.5, z: 414, sir: 5, dul: 6, vis: 1.5 },
  { x: 0, z: 456, sir: 7, dul: 7, vis: 1.8 },
  { x: -4.5, z: 482, sir: 5, dul: 6, vis: 1.3 }, { x: 4.5, z: 482, sir: 5, dul: 6, vis: 1.3 },
  { x: 0, z: 552, sir: 6, dul: 6, vis: 1.5 },
  { x: 0, z: 606, sir: 11, dul: 10, vis: 2.9 },
];
/** Koliba na koju se može doskočiti; po sljemenu ide ograda. */
export const KOLIBA = { x: 0, z1: 372, z2: 383, pol: 3.3, vis: 2.2 };
export const POTOK = { z1: 128, z2: 135 };
/** Snježna cijev. */
export const CIJEV = { z1: 226, z2: 338, dno: 4.4, r: 4.1, sir: 3.85, prijelaz: 12 };
const cijevUdio = (z) => smooth(CIJEV.z1, CIJEV.z1 + CIJEV.prijelaz, z) * (1 - smooth(CIJEV.z2 - CIJEV.prijelaz, CIJEV.z2, z));

function poprecno(a, z) {
  const rub = a > STAZA.rub ? 0.1 * (a - STAZA.rub) ** 2 : 0;
  const w = cijevUdio(z);
  if (!w) return rub;
  const d = Math.max(0, Math.min(CIJEV.sir, a - CIJEV.dno));
  const c = CIJEV.r - Math.sqrt(CIJEV.r * CIJEV.r - d * d);
  return rub + (c - rub) * w;
}
/** Snijeg bez rampi i kolibe: po ovome se crta tlo. */
export function snijeg(x, z) {
  const a = Math.abs(x);
  const h = osnova(z) + poprecno(Math.min(a, STAZA.pol + 1), z);
  if (a <= STAZA.pol + 1) return h;
  return h + 0.95 * (a - STAZA.pol - 1) * Math.exp(-(a - STAZA.pol - 1) / 60) + Math.sin(z * 0.09 + x * 0.2) * Math.min(1.2, (a - STAZA.pol - 1) * 0.12);
}
/** Visina po kojoj daska vozi: snijeg, rampe i krov kolibe. */
export function visina(x, z) {
  let h = snijeg(x, z);
  for (const r of RAMPE) {
    const t = (z - r.z + r.dul) / r.dul;
    if (t > 0 && t <= 1 && Math.abs(x - r.x) < r.sir / 2) h += r.vis * t ** 1.6;
  }
  if (z > KOLIBA.z1 && z < KOLIBA.z2 && Math.abs(x - KOLIBA.x) < KOLIBA.pol) h += KOLIBA.vis;
  return h;
}
const ograda = (x1, z1, x2, z2, vis, vrsta) => ({ a: [x1, z1, osnova(z1) + vis], b: [x2, z2, osnova(z2) + vis], vrsta });
export const SINE = [
  ograda(-4, 62, -4, 78, 0.6, 'cijev'), ograda(4, 62, 4, 78, 0.6, 'trupac'),
  ograda(0, 150, 0, 164, 0.6, 'kutija'), ograda(0, 168, 0, 181, 0.6, 'kutija'),
  ograda(-4, 200, -4, 215, 0.65, 'trupac'), ograda(4, 200, 4, 215, 0.65, 'cijev'),
  ograda(-5, 346, -5, 362, 0.65, 'cijev'), ograda(5, 346, 5, 362, 0.65, 'cijev'),
  { a: [0, 373.5, osnova(373.5) + KOLIBA.vis + 0.55], b: [0, 383, osnova(383) + KOLIBA.vis + 0.55], vrsta: 'sljeme' },
  ograda(0, 424, 0, 440, 0.65, 'kutija'),
  ograda(-5.5, 504, -5.5, 522, 0.6, 'cijev'), ograda(0, 508, 0, 526, 0.6, 'trupac'), ograda(5.5, 504, 5.5, 522, 0.6, 'cijev'),
  ograda(-3, 564, -3, 582, 0.65, 'trupac'), ograda(3, 564, 3, 582, 0.65, 'kutija'),
];
export const PRIJELAZI = [
  { id: 'potok', ime: 'Preko potoka', z1: POTOK.z1, z2: POTOK.z2, b: 400 },
  { id: 'koliba', ime: 'Preko kolibe', z1: 372, z2: KOLIBA.z2, b: 900 },
  { id: 'veliki', ime: 'Veliki let', z1: 606, z2: 626, b: 1000 },
];
export const SLOVA_STAZE = [[0, 48, 2.2], [4, 70, 1.4], [-7.4, 285, 3.4], [0, 462, 3]].map(([x, z, v]) => ({ x, z, y: osnova(z) + v }));
export const SNJEGOVICI = [[-6, 30], [6.5, 112], [-6.5, 142], [6, 184], [-3, 400], [3.4, 400], [6.5, 440], [-6.5, 470], [6.8, 540], [-6.8, 540], [5, 595]].map(([x, z]) => ({ x, z }));

export const VELIKA_STAZA = {
  vrsta: 'snijeg', visina, sine: SINE, prijelazi: PRIJELAZI, slova: SLOVA_STAZE, snjegovici: SNJEGOVICI,
  granice: { x1: -STAZA.pol, x2: STAZA.pol, z1: 0, z2: STAZA.duljina },
  // gornji rub cijevi: smjer prema van
  rubovi: (x, z) => (cijevUdio(z) > 0.6 && Math.abs(x) > CIJEV.dno + CIJEV.sir - 0.5 && Math.abs(x) < CIJEV.dno + CIJEV.sir + 0.8 ? [Math.sign(x), 0] : null),
  start: { x: 0, z: 6, h: 0 },
};

// ---------------- ravna traka ↔ svijet
/** Točka trake u svijetu: { x, y, z, h } (h = koliko je staza ovdje zakrenuta). */
export function uSvijet(x, z, y, van = {}) {
  const h = smjerStaze(z);
  van.x = iz(z, 0) + x * Math.cos(h);
  van.z = iz(z, 1) - x * Math.sin(h);
  van.y = y;
  van.h = h;
  return van;
}
/** Točka svijeta → { x, z } na traci. */
export function uTraku(wx, wz) {
  let s = Math.max(0, Math.min(N, (wz - STAZA.z) * 1.05));
  let x = 0;
  for (let i = 0; i < 7; i++) {
    const h = smjerStaze(s);
    const dx = wx - iz(s, 0);
    const dz = wz - iz(s, 1);
    s = Math.max(0, Math.min(N, s + dx * Math.sin(h) + dz * Math.cos(h)));
    x = dx * Math.cos(h) - dz * Math.sin(h);
  }
  return { x, z: s };
}
export const naStaziDaske = (x) => x < STAZA.zadnjiX;
export function tloStaze(wx, wz) {
  const p = uTraku(wx, wz);
  return visina(Math.max(-STAZA.van, Math.min(STAZA.van, p.x)), p.z);
}
