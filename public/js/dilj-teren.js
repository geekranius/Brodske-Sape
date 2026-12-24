// Dilj gora: oblik terena (brda, dolina s jezerom, korito potoka), puteljci i važna mjesta.
// Čista matematika bez Three.js, pa je dijele svijet (dilj.js), sadržaj (likovi stoje na tlu)
// i testovi. Koordinate: -z je sjever (prema vrhu Čardak), +z jug (prema Vinogorju i Brodu).

export const DILJ_BOUNDS = { minX: -138, maxX: 138, minZ: -138, maxZ: 136 };

// važna mjesta (zone, likovi, otkrića i questovi ih koriste)
export const MJESTA = {
  podnozje: { x: 0, z: 120 },
  dom: { x: -12, z: 22 },
  jezero: { x: 50, z: 6, r: 17 },
  most: { x: 9, z: -40 },
  izvor: { x: -30, z: -56 },
  cardak: { x: -62, z: -96 },
  lugarnica: { x: -92, z: -8 },
  skloniste: { x: 104, z: -104 },
  bukva: { x: 84, z: -24 },
  cistina: { x: 96, z: 62 },
  pecina: { x: -112, z: -62 },
  paprat: { x: -74, z: 62 },
  slap: { x: 36, z: -74 },
  meda: { x: 44, z: -92 },
  klupa: { x: 22, z: 92 },
};

// brda: [x, z, visina, širina]
const BRDA = [
  [-62, -98, 30, 34], // Čardak 421 m
  [-20, -120, 12, 26],
  [70, -78, 18, 30], // istočni greben
  [108, -108, 15, 22],
  [-110, -20, 13, 24],
  [-120, 70, 12, 22],
  [104, 72, 9, 22],
  [-40, 40, 5, 18],
  [116, 8, 8, 20],
];

// potok: od izvora Bazovac nizbrdo ispod Djevojačkog mosta do jezera Ljeskove vode
export const POTOK = [
  [-30, -54], [-20, -50], [-8, -46], [2, -42], [9, -40], [16, -36], [24, -28], [32, -18], [40, -8], [45, -2],
];

function smooth(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// udaljenost točke od izlomljene crte, i parametar (0..1 po cijeloj duljini)
export function distPolyline(pts, x, z) {
  // zove se stotinama tisuća puta dok se svijet slaže, zato bez Math.hypot i razlaganja polja
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const px = x - a[0];
    const pz = z - a[1];
    const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz || 1)));
    const ex = px - dx * t;
    const ez = pz - dz * t;
    const d = ex * ex + ez * ez;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

function brda(x, z) {
  // blagi uspon od Vinogorja (jug) prema vrhu (sjever)
  let h = 12 * smooth(-0.1, 1, (122 - z) / 250);
  for (const [bx, bz, bh, bs] of BRDA) {
    const d2 = (x - bx) ** 2 + (z - bz) ** 2;
    h += bh * Math.exp(-d2 / (2 * bs * bs));
  }
  // sitne neravnine
  h += 0.9 * Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063 - 0.4) + 0.5 * Math.sin(x * 0.13 - z * 0.11 + 2.1);
  // rub svijeta se diže (dolina je zatvorena brdima)
  const edge = Math.max(Math.abs(x) - 118, -z - 118, 0);
  h += Math.min(edge, 30) ** 2 * 0.035;
  // iza granice kraja greben se opet spušta: bez toga se penjao na 300 m i završavao ravnim rezom usred neba
  const vani = Math.max(Math.abs(x) - 146, -z - 146, z - 138, 0);
  return h + (-3 - h) * smooth(0, 62, vani);
}

const J = MJESTA.jezero;
// razina vode jezera: malo ispod tla oko njega
export const JEZERO_Y = brda(J.x, J.z) - 0.9;

function bezRavnina(x, z) {
  let h = brda(x, z);
  // jezero: zdjela ispod razine vode, blaga obala
  const dj = Math.hypot(x - J.x, z - J.z);
  if (dj < J.r + 12) {
    const dno = JEZERO_Y - 0.25 - 1.8 * Math.max(0, 1 - dj / J.r);
    const obala = JEZERO_Y + 0.35;
    if (dj < J.r) h = dno;
    else h = h + (obala - h) * (1 - smooth(J.r, J.r + 12, dj));
  }
  // korito potoka (plitko, može se prehodati i preskočiti)
  const dp = distPolyline(POTOK, x, z);
  if (dp < 4) h -= 1.3 * (1 - smooth(0.8, 4, dp));
  return h;
}

// ravni platoi: kuće, likovi, vidikovci (tlo se izravna da ništa ne lebdi ni ne tone)
const RAVNO = [
  { ...MJESTA.podnozje, r: 9 },
  { ...MJESTA.dom, r: 11 },
  { ...MJESTA.lugarnica, r: 8 },
  { ...MJESTA.cardak, r: 8 },
  { ...MJESTA.skloniste, r: 7 },
  { ...MJESTA.cistina, r: 10 },
  { ...MJESTA.paprat, r: 8 },
  { ...MJESTA.bukva, r: 6 },
  { ...MJESTA.klupa, r: 4 },
  { x: 32, z: 20, r: 6 }, // Mijin mol i stolovi
  { ...MJESTA.meda, r: 4 },
].map((p) => ({ ...p, h: bezRavnina(p.x, p.z) }));

export function teren(x, z) {
  let h = bezRavnina(x, z);
  for (const p of RAVNO) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 6) h += (p.h - h) * (1 - smooth(p.r, p.r + 6, d));
  }
  return h;
}

// Djevojački most: drveni most preko korita (pas hoda po njemu)
export const MOST = { x: MJESTA.most.x, z: MJESTA.most.z, len: 8.4, w: 3.0, ry: 0 };
{
  // most ide okomito na potok
  const i = POTOK.findIndex(([px, pz]) => px === MOST.x && pz === MOST.z);
  const [ax, az] = POTOK[Math.max(0, i - 1)];
  const [bx, bz] = POTOK[Math.min(POTOK.length - 1, i + 1)];
  MOST.ry = Math.atan2(bx - ax, bz - az) + Math.PI / 2;
  MOST.y = Math.max(teren(MOST.x + Math.sin(MOST.ry) * 4.2, MOST.z + Math.cos(MOST.ry) * 4.2), teren(MOST.x - Math.sin(MOST.ry) * 4.2, MOST.z - Math.cos(MOST.ry) * 4.2)) + 0.1;
}
export function naMostu(x, z) {
  const dx = x - MOST.x;
  const dz = z - MOST.z;
  const s = Math.sin(MOST.ry);
  const c = Math.cos(MOST.ry);
  const along = dx * s + dz * c;
  const across = dx * c - dz * s;
  return Math.abs(along) <= MOST.len / 2 && Math.abs(across) <= MOST.w / 2;
}

// Mijin drveni mol u jezero
export const MOL = { x1: 34.5, z1: 15, x2: 39.5, z2: 17 };
export const MOL_Y = JEZERO_Y + 0.45;
export const naMolu = (x, z) => x >= MOL.x1 && x <= MOL.x2 && z >= MOL.z1 && z <= MOL.z2;

// Mreža terena: isti trokuti kao 3D tlo (PlaneGeometry 420 m, 210 polja), pa pas, likovi i
// staze stoje točno na nacrtanom tlu, a ne na glatkoj formuli ispod ili iznad njega.
export const MREZA = { size: 420, seg: 210 };
let visine = null;
function mreza() {
  if (visine) return visine;
  const n = MREZA.seg + 1;
  const step = MREZA.size / MREZA.seg;
  visine = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) visine[iz * n + ix] = teren(-MREZA.size / 2 + ix * step, -MREZA.size / 2 + iz * step);
  return visine;
}
export function tloMreze(x, z) {
  const h = mreza();
  const n = MREZA.seg + 1;
  const step = MREZA.size / MREZA.seg;
  const fx = Math.min(MREZA.seg - 1e-6, Math.max(0, (x + MREZA.size / 2) / step));
  const fz = Math.min(MREZA.seg - 1e-6, Math.max(0, (z + MREZA.size / 2) / step));
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const u = fx - ix;
  const v = fz - iz;
  const ha = h[iz * n + ix];
  const hb = h[(iz + 1) * n + ix];
  const hc = h[(iz + 1) * n + ix + 1];
  const hd = h[iz * n + ix + 1];
  // dijagonala ide od (ix, iz+1) do (ix+1, iz), kao u PlaneGeometry
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v;
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}

/** Visina tla s mostom i molom (pas hoda po njima). */
export function diljTlo(x, z) {
  const h = tloMreze(x, z);
  if (naMostu(x, z)) return Math.max(h, MOST.y);
  if (naMolu(x, z)) return Math.max(h, MOL_Y);
  return h;
}

export function uJezeru(x, z) {
  return Math.hypot(x - J.x, z - J.z) < J.r - 0.6 && !naMolu(x, z);
}

// Puteljci (planinarske staze). Šuma se ne sadi na njih; njuška ih voli.
export const STAZE = [
  // glavna: podnožje → planinarski dom (markacije)
  { id: 'glavna', w: 2.6, pts: [[0, 134], [0, 120], [2, 104], [-4, 88], [-10, 70], [-8, 54], [-12, 40], [-12, 30]] },
  // dom → lugarnica
  { id: 'zapad', w: 2.2, pts: [[-18, 22], [-34, 18], [-52, 12], [-70, 4], [-86, -6]] },
  // dom → sjever → Djevojački most → izvor Bazovac
  { id: 'sjever', w: 2.2, pts: [[-10, 12], [-6, -4], [0, -20], [6, -32], [7.4, -36.3], [10.6, -43.7], [4, -50], [-8, -55], [-22, -58], [-28, -58]] },
  // izvor → Čardak
  { id: 'vrh', w: 2.0, pts: [[-32, -60], [-38, -68], [-46, -76], [-52, -86], [-58, -92]] },
  // dom → jezero
  { id: 'jezero', w: 2.2, pts: [[-2, 22], [12, 21], [24, 20], [32, 20]] },
  // jezero → čistina
  { id: 'cistina', w: 2.0, pts: [[64, 18], [74, 30], [84, 46], [92, 56]] },
  // jezero → stara bukva
  { id: 'bukva', w: 1.8, pts: [[64, -2], [72, -12], [80, -20]] },
  // most → istočni greben → slap → Torbarevo sklonište (zarasla staza)
  { id: 'greben', w: 1.8, pts: [[13, -42], [24, -52], [33, -66], [36, -70], [42, -84], [44, -88], [60, -96], [80, -100], [98, -102]] },
  // lugarnica → hajdučka pećina
  { id: 'pecina', w: 1.6, pts: [[-92, -14], [-98, -30], [-104, -46], [-108, -56]] },
  // podnožje → paprat dolina
  { id: 'paprat', w: 1.8, pts: [[-1, 110], [-20, 100], [-42, 86], [-60, 72], [-70, 64]] },
  // podnožje → klupa s pogledom
  { id: 'klupa', w: 1.6, pts: [[2, 112], [12, 100], [20, 94]] },
];

export function naStazi(x, z, pad = 0) {
  for (const s of STAZE) if (distPolyline(s.pts, x, z) < s.w / 2 + pad) return s;
  return null;
}
