// Divljina: oblik terena (dol, šuma, brijeg, jezero, močvare), potok, parcele i mjesta izvora.
// Čista matematika bez Three.js: dijele je svijet (divljina-svijet.js), gradnja (gradnja.js),
// sadržaj i testovi. Teren je mreža od 2 m (ista kao mreža gradnje), a pas uvijek
// hoda po istoj plohi koja se crta. Na parcelama se zemlja kopa i slaže u kockama od 1 m.
// Koordinate: -z je sjever, +z jug, +x istok, -x zapad.
//
// Svijet je 1600 × 1600 m. U sredini je prvotna Divljina (od -200 do 200), a oko nje osam novih
// krajeva iz divljina-krajevi.js. Ništa se ne računa unaprijed za cijeli svijet: visine se pune
// kad ih netko prvi put zatraži, a stabla i ukrasi po komadima od 64 m (komad(kx, kz)).
import {
  SVIJET, STARI_RUB, KRAJEVI, KRAJ, JEZERO2, OTOCI, OAZA, LEDENO, TABORI, ZNAMENITOSTI, ULAZI, NOVE_PARCELE, PUTEVI, KIPOVI, SKRINJE, CUDA, METE, IGRALISTA, CISTO, AERODROMI,
  ISTOK_KOMADA, PROSTORI, SPORT_Y, SPORT_KRAJ, SPORT_VODE,
} from './divljina-krajevi.js';
import { prugaUdaljenost, tloUzPrugu } from './vlak-pruga.js';
import { mostUdaljenost } from './mostovi.js';
import { dinaU } from './utrke-staze.js';

export const CELL = 2; // mreža gradnje i terena
export const KOMAD = 64; // komad svijeta koji se učitava odjednom
export const KOMADA = SVIJET / KOMAD; // 25 × 25 u prvotnom kvadratu
export const KOMADA_X = KOMADA + ISTOK_KOMADA; // stupaca sa Sportskim svijetom; redaka je i dalje KOMADA
export const SIRINA = KOMADA_X * KOMAD; // cijeli svijet po x (po z je SVIJET)
export const ISTOK = SIRINA - SVIJET / 2; // istočni rub svijeta
export const DV_BOUNDS = { minX: -796, maxX: ISTOK - 4, minZ: -796, maxZ: 796 };
// Ishodište mreže je (-size/2, -size/2). seg je broj polja po z, segX po x.
export const MREZA = { size: SVIJET, seg: SVIJET / CELL, segX: SIRINA / CELL };
export const N = MREZA.seg + 1; // vrhova po z
export const NX = MREZA.segX + 1; // vrhova po x
/** Redni broj komada. Prvotni kvadrat zadržava stare brojeve, a novi stupci se dodaju na kraj. */
export const kljucKomada = (kx, kz) => (kx < KOMADA ? kz * KOMADA + kx : KOMADA * KOMADA + (kx - KOMADA) * KOMADA + kz);
const komadKljuca = (k) => (k < KOMADA * KOMADA ? [k % KOMADA, Math.floor(k / KOMADA)] : [KOMADA + Math.floor((k - KOMADA * KOMADA) / KOMADA), k % KOMADA]);
export const VODA_Y = 0; // razina jezera i potoka

export const DV_SPAWN = { x: 0, z: 18, ry: Math.PI };

// važna mjesta
export const MJESTA = {
  vatriste: { x: 0, z: 0 }, // Vatrište tragača: zajednička radna mjesta i spremište
  mlin: { x: 34, z: 66 }, // Stari mlin na potoku (Mlinar Stipe)
  vidikovac: { x: 142, z: -12 }, // vrh Kamenog brijega
  spilja: { x: 118, z: 34 }, // špiljica s rudom
  kula: { x: -150, z: -58 }, // Ruševna kula u močvari (gnijezdo sjena)
  jezero: { x: 10, z: 146, rx: 76, rz: 38 },
  otok: { x: 30, z: 150, r: 7 },
  vrata: { x: 0, z: 30 }, // kamena vrata (povratak u Brod)
};

// predjeli (biomi): o njima ovise izvori, sitnice i odakle dolaze sjene
export const PREDJELI = [
  { id: 'dol', name: 'Livadski dol', color: '#7aa64a' },
  { id: 'suma', name: 'Hrastova šuma', color: '#3f6b34' },
  { id: 'brijeg', name: 'Kameni brijeg', color: '#8d8572' },
  { id: 'jezero', name: 'Jezero Zrcalo', color: '#d9c58f' },
  { id: 'mocvara', name: 'Maglene močvare', color: '#5a6b52' },
  ...KRAJEVI.map((k) => ({ id: k.id, name: k.name, color: k.color, opasnost: k.opasnost })),
  { id: 'sport', name: SPORT_KRAJ.name, color: SPORT_KRAJ.color, opasnost: 0 },
];

function stariPredjel(x, z) {
  const J = MJESTA.jezero;
  if (((x - J.x) / (J.rx + 22)) ** 2 + ((z - J.z) / (J.rz + 26)) ** 2 < 1) return 'jezero';
  if (x > 86 && Math.abs(z) < 150) return 'brijeg';
  if (x < -84) return 'mocvara';
  if (z < -74) return 'suma';
  return 'dol';
}

// ---------------------------------------------------------------- novi krajevi: podjela zemlje
function smooth(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}
function kocka(ix, iz) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Meki šum 0–1 (vrijednosti u cijelim točkama, glatko između). */
export function sum2(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  let u = x - ix;
  let v = z - iz;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = kocka(ix, iz);
  const b = kocka(ix + 1, iz);
  const c = kocka(ix, iz + 1);
  const d = kocka(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** 0 = prvotna Divljina, 1 = novi krajevi. Unutar 184 m od sredine uvijek je točno 0. */
export function novost(x, z) {
  const m = Math.max(Math.abs(x), Math.abs(z));
  if (m <= 184) return 0;
  if (m >= 238) return 1;
  return smooth(184, 214, m - 24 * sum2(x * 0.03 + 7, z * 0.03 + 3));
}

/** 0 = osam krajeva, 1 = Sportski svijet. Zapadno od x = 796 uvijek je točno 0. */
export function sportski(x, z) {
  if (x <= 796) return 0;
  if (x >= 868) return 1;
  return smooth(796, 846, x - 22 * sum2(z * 0.02 + 5, 3.5));
}

const tez = new Float64Array(KRAJEVI.length);
/** Udjeli novih krajeva na (x, z), zbroj 1. Granice su valovite. Niz se dijeli među pozivima. */
export function udjeli(x, z) {
  const wx = x + 28 * Math.sin(z * 0.013 + 1.3) + 10 * Math.sin(z * 0.041);
  const wz = z + 28 * Math.sin(x * 0.012 + 0.4) + 10 * Math.sin(x * 0.037 + 2);
  let min = Infinity;
  for (let i = 0; i < KRAJEVI.length; i++) {
    const d = (wx - KRAJEVI[i].x) ** 2 + (wz - KRAJEVI[i].z) ** 2 + 1;
    tez[i] = d;
    if (d < min) min = d;
  }
  let s = 0;
  for (let i = 0; i < KRAJEVI.length; i++) {
    const q = min / tez[i];
    const w = q ** 12;
    tez[i] = w < 0.02 ? 0 : w;
    s += tez[i];
  }
  for (let i = 0; i < KRAJEVI.length; i++) tez[i] /= s;
  return tez;
}

/** Predjel na (x, z): dol, suma, brijeg, jezero, mocvara ili jedan od novih krajeva. */
export function predjelAt(x, z) {
  if (novost(x, z) < 0.5) return stariPredjel(x, z);
  if (sportski(x, z) >= 0.5) return 'sport';
  const w = udjeli(x, z);
  let b = 0;
  for (let i = 1; i < w.length; i++) if (w[i] > w[b]) b = i;
  return KRAJEVI[b].id;
}

// potok: izvire ispod Kamenog brijega, teče pokraj mlina u jezero
export const POTOK = [
  [96, -20], [84, -6], [70, 8], [60, 22], [50, 36], [42, 52], [36, 62], [30, 76], [24, 92], [18, 110],
];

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

// ---------------------------------------------------------------- parcele
// 48 parcela (24 prvotne i 24 u novim krajevima) od 32 × 32 m (16 × 16 polja). Središta su na mreži od 2 m, pa rubovi padaju na vrhove.
export const PARCELA = { size: 32, cells: 16 };
export const PARCELE = [
  // Livadski dol, oko Vatrišta
  { x: -48, z: -20 }, { x: -48, z: 22 }, { x: 48, z: -20 }, { x: 30, z: 18 },
  { x: -18, z: -56 }, { x: 18, z: -56 }, { x: -24, z: 58 }, { x: -60, z: 62 },
  // rub Hrastove šume
  { x: -76, z: -104 }, { x: -40, z: -100 }, { x: 18, z: -98 }, { x: 64, z: -102 },
  // obala Jezera Zrcalo
  { x: -84, z: 120 }, { x: 112, z: 122 }, { x: -48, z: 98 }, { x: 76, z: 96 },
  // podnožje Kamenog brijega
  { x: 104, z: -54 }, { x: 112, z: 70 }, { x: 168, z: 60 }, { x: 170, z: -96 },
  // Maglene močvare
  { x: -112, z: -40 }, { x: -116, z: 26 }, { x: -166, z: 70 }, { x: -160, z: -6 },
  ...NOVE_PARCELE,
].map((o, i) => ({ id: i, ...o, p: predjelAt(o.x, o.z), x0: o.x - PARCELA.size / 2, z0: o.z - PARCELA.size / 2 }));

/** Parcela na (x, z) ili null. */
export function parcelaAt(x, z) {
  for (const p of blizuKomada(x, z).parcele) if (x >= p.x0 && x < p.x0 + PARCELA.size && z >= p.z0 && z < p.z0 + PARCELA.size) return p;
  return null;
}

// ---------------------------------------------------------------- osnovni teren
const BRDA = [
  // [x, z, visina, širina]
  [142, -12, 24, 26], // Kameni brijeg
  [168, 40, 12, 24],
  [150, -76, 14, 22],
  [-60, -150, 9, 30], // brežuljci u šumi
  [40, -160, 11, 28],
  [-130, -140, 7, 24],
  [100, -150, 8, 24],
];

function staroTlo(x, z) {
  let h = 2;
  for (const [bx, bz, bh, bs] of BRDA) {
    const d2 = (x - bx) ** 2 + (z - bz) ** 2;
    h += bh * Math.exp(-d2 / (2 * bs * bs));
  }
  // valovita livada i šumski brežuljci
  h += 0.8 * Math.sin(x * 0.051 + 0.7) * Math.cos(z * 0.047 - 1.1) + 0.45 * Math.sin(x * 0.11 - z * 0.09 + 2.3);
  const sumaK = smooth(-60, -110, z);
  h += sumaK * (1.6 * Math.sin(x * 0.07 + 2.0) * Math.sin(z * 0.06 + 0.4) + 1.6);
  // močvara je niska i ravna
  const moc = smooth(-80, -110, x);
  h = h * (1 - moc) + (0.7 + 0.25 * Math.sin(x * 0.2) * Math.cos(z * 0.17)) * moc;
  // jezero: zdjela ispod razine vode
  const J = MJESTA.jezero;
  const e = Math.sqrt(((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2);
  if (e < 1.35) {
    const dno = -1.7 + 0.5 * e;
    const k = smooth(1.35, 0.9, e);
    h = h * (1 - k) + dno * k;
    if (e > 0.88 && e < 1.25) h = Math.min(h, 0.9 + (e - 0.88) * 4); // pješčana obala
  }
  // otočić
  const O = MJESTA.otok;
  const od = Math.hypot(x - O.x, z - O.z);
  if (od < O.r + 4) h = Math.max(h, 1.2 * smooth(O.r + 4, O.r - 2, od));
  // korito potoka
  const pd = distPolyline(POTOK, x, z);
  if (pd < 5) h = Math.min(h, h - 1.6 * smooth(5, 1.2, pd) + 0.0) ;
  if (pd < 1.6) h = Math.min(h, -0.5);
  // ivica prvotne doline (parcele uz rub su izmjerene s njom, pa visina mora ostati ista)
  const edge = Math.min(4, Math.max(Math.abs(x) - 178, Math.abs(z) - 178, 0));
  h += edge * edge * 0.05;
  return Math.max(-1.9, Math.min(h, 34));
}

// brda novih krajeva: [x, z, visina, širina]
const BRDA2 = [
  [40, -650, 58, 62], [-150, -700, 44, 52], [210, -660, 40, 48], [-230, -560, 24, 46], [250, -520, 20, 44],
  [670, 60, 30, 24], // Orlovo gnijezdo
];
const greben = (x, z) => 1 - Math.abs(2 * sum2(x, z) - 1);

const TLO = {
  snijeg(x, z) {
    let h = 7;
    for (const [bx, bz, bh, bs] of BRDA2) h += bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (2 * bs * bs));
    const v = smooth(-300, -440, z);
    return h + v * (9 * greben(x * 0.021, z * 0.021) + 3 * greben(x * 0.06 + 5, z * 0.06)) + 1.5 * sum2(x * 0.03, z * 0.03);
  },
  prasuma: (x, z) => 3 + 5 * sum2(x * 0.016 + 3, z * 0.016) + 1.4 * sum2(x * 0.06, z * 0.06 + 9),
  kristal(x, z) {
    const n = 0.62 * (1 - Math.hypot(x - 560, z + 560) / 270) + 0.45 * sum2(x * 0.014, z * 0.014);
    let h = 4 + 13 * smooth(0.3, 0.44, n) + 9 * smooth(0.58, 0.68, n) + 1.6 * sum2(x * 0.05, z * 0.05);
    const d = Math.hypot(x - 450, z + 660); // Zvjezdani krater
    if (d < 70) h += 6 * Math.exp(-((d - 33) ** 2) / 90) - 9 * smooth(32, 8, d);
    return h;
  },
  kanjon(x, z) {
    const n = 0.72 * sum2(x * 0.017 + 2, z * 0.017) + 0.28 * sum2(x * 0.055, z * 0.055);
    // staze, tabor i znamenitosti su na dnu kanjona
    let m = smooth(8, 20, putUdaljenost(x, z));
    for (const p of blizuKomada(x, z).parcele) m *= smooth(3, 20, doParcele(p, x, z));
    for (const c of blizuKomada(x, z).krugovi) m *= smooth(c.r + 4, c.r + 20, Math.hypot(x - c.x, z - c.z));
    let h = 3 + m * (12 * smooth(0.46, 0.52, n) + 9 * smooth(0.6, 0.65, n)) + 1.2 * sum2(x * 0.08, z * 0.08);
    const [bx, bz, bh, bs] = BRDA2[BRDA2.length - 1];
    h += bh * Math.exp(-((x - bx) ** 2 + (z - bz) ** 2) / (2 * bs * bs));
    return h;
  },
  dine(x, z) {
    const s = x * 0.04 + 1.6 * Math.sin(z * 0.013) + 3 * sum2(x * 0.01, z * 0.01);
    let h = 3 + 6.5 * (0.5 + 0.5 * Math.sin(s)) ** 1.7 + 2.2 * sum2(x * 0.045, z * 0.03);
    const d = Math.hypot(x - OAZA.x, z - OAZA.z);
    if (d < 70) {
      h += (1 - h) * smooth(66, 26, d);
      const e = Math.sqrt(((x - OAZA.x) / OAZA.rx) ** 2 + ((z - OAZA.z) / OAZA.rz) ** 2);
      if (e < 1.3) h += (-1.4 - h) * smooth(1.25, 0.7, e);
    }
    return h;
  },
  more: (x, z) => 2.6 + 2 * sum2(x * 0.02, z * 0.02),
  cvijet: (x, z) => 2.4 + 5 * sum2(x * 0.012 + 4, z * 0.012) + 1.2 * Math.sin(x * 0.03) * Math.cos(z * 0.028),
  gljive(x, z) {
    let h = 1.8 + 3.6 * sum2(x * 0.022, z * 0.022 + 6) + 1.2 * sum2(x * 0.08, z * 0.08);
    const d = Math.hypot(x - BARA.x, z - BARA.z);
    if (d < 60) h += (-1.1 - h) * smooth(52, 18, d);
    return h;
  },
};
export const BARA = { x: -660, z: 90, r: 40 }; // Crna bara
const TLO_REDOM = KRAJEVI.map((k) => TLO[k.id]);

function novoTlo(x, z) {
  const w = udjeli(x, z);
  let h = 0;
  // kopija udjela nije potrebna: funkcije tla ne zovu udjeli()
  for (let i = 0; i < w.length; i++) if (w[i] > 0) h += w[i] * TLO_REDOM[i](x, z);
  // Veliko jezero: zdjela, pješčana obala i otoci
  const e = Math.sqrt(((x - JEZERO2.x) / JEZERO2.rx) ** 2 + ((z - JEZERO2.z) / JEZERO2.rz) ** 2);
  if (e < 1.25) {
    const k = smooth(1.22, 0.9, e);
    h = h * (1 - k) + (-3.4 + 2 * e) * k;
    if (e > 0.9 && e < 1.2) h = Math.min(h, 0.7 + (e - 0.94) * 10);
    for (const o of OTOCI) {
      const d = Math.hypot(x - o.x, z - o.z);
      if (d < o.r + 9) h = Math.max(h, -2 + 4.2 * smooth(o.r + 9, o.r - 7, d));
    }
  }
  return h + rubniBrijeg(x, z);
}
/** Rub svijeta zatvaraju visoka brda; prema istoku tek iza Sportskog svijeta. */
function rubniBrijeg(x, z) {
  const rub = Math.max(-x, Math.abs(z), x - (ISTOK - 800)) - 748;
  return rub > 0 ? rub * rub * 0.022 : 0;
}

/** Udaljenost od pravokutnika { x, z, w, d } (0 unutra). */
const doPravokutnika = (p, x, z) => Math.hypot(Math.max(0, Math.abs(x - p.x) - p.w / 2), Math.max(0, Math.abs(z - p.z) - p.d / 2));
/** Prostor nekog sporta na (x, z), s rubom od m metara, ili null. */
export function prostorNa(x, z, m = 0) {
  if (x < 800) return null;
  for (const p of PROSTORI) if (Math.abs(x - p.x) <= p.w / 2 + m && Math.abs(z - p.z) <= p.d / 2 + m) return p;
  return null;
}
/** Voda Sportskog svijeta na (x, z) ili null. Je li ondje stvarno mokro, kaže dubina tla. */
export function sportskaVoda(x, z) {
  if (x < 800) return null;
  for (const v of SPORT_VODE) if (Math.abs(x - v.x) < v.w / 2 && Math.abs(z - v.z) < v.d / 2) return v;
  return null;
}
// blago valovita ravnica s ravnim prostorima i vodom
function sportTlo(x, z) {
  let d = 40;
  for (const p of PROSTORI) d = Math.min(d, doPravokutnika(p, x, z));
  let h = SPORT_Y;
  if (d > 0) h += smooth(0, 40, d) * smooth(2, 26, putUdaljenost(x, z)) * (5 * sum2(x * 0.018 + 9, z * 0.018) + sum2(x * 0.07, z * 0.07));
  if (d === 0 && prostorNa(x, z)?.dine) h += dinaU(x, z);
  for (const v of SPORT_VODE) {
    const u = Math.min(v.w / 2 - Math.abs(x - v.x), v.d / 2 - Math.abs(z - v.z)); // koliko je unutra
    if (u > 0) h += (v.dno - h) * (v.obala ? smooth(0, v.obala, u) : 1);
  }
  return h + rubniBrijeg(x, z);
}

function prirodno(x, z) {
  const s = sportski(x, z);
  if (s >= 1) return sportTlo(x, z);
  if (s > 0) return novoTlo(x, z) * (1 - s) + sportTlo(x, z) * s;
  const k = novost(x, z);
  if (k <= 0) return staroTlo(x, z);
  if (k >= 1) return novoTlo(x, z);
  return staroTlo(x, z) * (1 - k) + novoTlo(x, z) * k;
}

// ---------------------------------------------------------------- što je blizu (po komadima)
// Parcele, ravni krugovi i dijelovi puteva popisani su po komadima, pa se za svaku točku
// provjerava samo nekoliko njih, a ne svi u svijetu.
const NOVI_KRUGOVI = [
  ...TABORI.map((t) => ({ x: t.x, z: t.z, r: t.r - 6 })),
  ...ZNAMENITOSTI.filter((t) => t.r > 0),
  ...ULAZI,
  ...KIPOVI,
  ...SKRINJE,
  ...CUDA,
  ...METE,
  ...IGRALISTA,
];
const ODSJECCI = PUTEVI.flatMap((p) => p.slice(1).map((b, i) => [p[i][0], p[i][1], b[0], b[1]]));
const blizuCache = new Map();
export const komadNa = (v) => Math.max(0, Math.min(KOMADA - 1, Math.floor((v + SVIJET / 2) / KOMAD))); // po z
export const komadNaX = (v) => Math.max(0, Math.min(KOMADA_X - 1, Math.floor((v + SVIJET / 2) / KOMAD)));
function blizuKomada(x, z) {
  const kx = komadNaX(x);
  const kz = komadNa(z);
  const kljuc = kljucKomada(kx, kz);
  let b = blizuCache.get(kljuc);
  if (b) return b;
  const x0 = -SVIJET / 2 + kx * KOMAD;
  const z0 = -SVIJET / 2 + kz * KOMAD;
  const x1 = x0 + KOMAD;
  const z1 = z0 + KOMAD;
  const M = 48; // dokle se utjecaj može osjetiti
  const kutija = (ax, az, bx, bz, m) => bx > x0 - m && ax < x1 + m && bz > z0 - m && az < z1 + m;
  b = {
    parcele: PARCELE.filter((p) => kutija(p.x0, p.z0, p.x0 + PARCELA.size, p.z0 + PARCELA.size, M)),
    aerodromi: AERODROMI.filter((a) => kutija(a.x - a.w / 2, a.z - a.d / 2, a.x + a.w / 2, a.z + a.d / 2, M)),
    krugovi: NOVI_KRUGOVI.filter((c) => kutija(c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r, M)),
    putevi: ODSJECCI.filter(([ax, az, bx, bz]) => kutija(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), M)),
  };
  blizuCache.set(kljuc, b);
  return b;
}
/** Udaljenost do najbliže utabane staze (najviše 40). */
export function putUdaljenost(x, z) {
  let best = 1600;
  for (const [ax, az, bx, bz] of blizuKomada(x, z).putevi) {
    const dx = bx - ax;
    const dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2;
    if (d < best) best = d;
  }
  return Math.min(40, Math.sqrt(best));
}

// ravna mjesta: parcele, Vatrište, mlin, tabori, znamenitosti i ulazi (gradi se i stoji na ravnom)
const PRVE_PARCELE = 24;
function doParcele(p, x, z) {
  const dx = Math.max(p.x0 - x, 0, x - (p.x0 + PARCELA.size));
  const dz = Math.max(p.z0 - z, 0, z - (p.z0 + PARCELA.size));
  return Math.hypot(dx, dz);
}
const doAerodroma = (a, x, z) => Math.hypot(Math.max(Math.abs(x - a.x) - a.w / 2, 0), Math.max(Math.abs(z - a.z) - a.d / 2, 0));
const krugH = new Map();
const visinaKruga = (c) => {
  if (!krugH.has(c)) krugH.set(c, Math.max(1.2, prirodno(c.x, c.z)));
  return krugH.get(c);
};
function ravnaj(x, z, h) {
  const { parcele, krugovi, aerodromi } = blizuKomada(x, z);
  for (const a of aerodromi) {
    const d = doAerodroma(a, x, z);
    if (d <= 0) return visinaKruga(a);
    if (d < 16) h += (visinaKruga(a) - h) * smooth(16, 0, d);
  }
  // novi krajevi: širi, blaži prijelaz; unutar ravnog mjesta ništa drugo ne mijenja visinu
  for (const c of krugovi) {
    const d = Math.hypot(x - c.x, z - c.z) - c.r;
    if (d <= 0) return visinaKruga(c);
    if (d < 14) h += (visinaKruga(c) - h) * smooth(14, 0, d);
  }
  for (const p of parcele) {
    const d = doParcele(p, x, z);
    if (p.id < PRVE_PARCELE) {
      if (d < 6) h += (visinaParcele(p) - h) * smooth(6, 0, d);
    } else {
      if (d <= 0) return visinaParcele(p);
      if (d < 12) h += (visinaParcele(p) - h) * smooth(12, 0, d);
    }
  }
  if (Math.abs(x) < STARI_RUB && Math.abs(z) < STARI_RUB) {
    for (const m of [MJESTA.vatriste, MJESTA.mlin, MJESTA.vrata, MJESTA.vidikovac, MJESTA.kula]) {
      const r = m === MJESTA.vatriste ? 16 : 9;
      const d = Math.hypot(x - m.x, z - m.z);
      if (d < r + 6) {
        const k = smooth(r + 6, r, d);
        h = h * (1 - k) + prirodno(m.x, m.z) * k;
      }
    }
  }
  return tloUzPrugu(x, z, h); // usjeci i nasipi vlakića
}

const parcelH = new Map();
export function visinaParcele(p) {
  if (!parcelH.has(p.id)) {
    // prosjek prirodnog terena, nikad ispod vode
    let s = 0;
    for (const [ox, oz] of [[0, 0], [-10, -10], [10, -10], [-10, 10], [10, 10]]) s += prirodno(p.x + ox, p.z + oz);
    parcelH.set(p.id, Math.max(1.4, Math.round((s / 5) * 2) / 2));
  }
  return parcelH.get(p.id);
}

/** Visina vrha mreže bez lopate (uvijek ista, za sve igrače). */
export function osnovaVrha(ix, iz) {
  const x = -MREZA.size / 2 + ix * CELL;
  const z = -MREZA.size / 2 + iz * CELL;
  return ravnaj(x, z, prirodno(x, z));
}

// Visine u vrhovima mreže, red po red od sjevera. NaN = još nije izračunato (visinaVrha to napravi).
// Jedan niz za cijelu igru. Kopanje na parcelama ga ne dira (vidi ZEMLJA).
export const VISINE = new Float32Array(NX * N).fill(NaN);
export function visinaVrha(ix, iz) {
  const i = iz * NX + ix;
  const h = VISINE[i];
  if (h === h) return h;
  return (VISINE[i] = osnovaVrha(ix, iz));
}

// Iskopana i nasuta zemlja na parcelama: id parcele → 32 × 32 stupca od 1 m (tlo-parcele.js).
// Upisuje ih svijet (postaviTlo), a visinaTla() ih čita, pa ih poštuju svi koji hodaju po tlu.
export const ZEMLJA = new Map();
/** Visina zemlje na izmijenjenoj parceli, ili null ako tu nema izmijenjene parcele. */
function visinaZemlje(x, z) {
  for (const [id, h] of ZEMLJA) {
    const p = PARCELE[id];
    if (x >= p.x0 && z >= p.z0 && x < p.x0 + PARCELA.size && z < p.z0 + PARCELA.size) return visinaParcele(p) + h[Math.floor(z - p.z0) * PARCELA.size + Math.floor(x - p.x0)];
  }
  return null;
}

/**
 * Visina tla na (x, z), ista triangulacija kao mesh tla:
 * dijagonala svakog polja ide od (ix, iz+1) do (ix+1, iz).
 */
export function visinaTla(x, z) {
  if (ZEMLJA.size) {
    const y = visinaZemlje(x, z);
    if (y !== null) return y;
  }
  const half = MREZA.size / 2;
  const fx = Math.min(MREZA.segX - 1e-6, Math.max(0, (x + half) / CELL));
  const fz = Math.min(MREZA.seg - 1e-6, Math.max(0, (z + half) / CELL));
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const u = fx - ix;
  const v = fz - iz;
  const hb = visinaVrha(ix, iz + 1);
  const hd = visinaVrha(ix + 1, iz);
  if (u + v <= 1) {
    const ha = visinaVrha(ix, iz);
    return ha + (hd - ha) * u + (hb - ha) * v;
  }
  const hc = visinaVrha(ix + 1, iz + 1);
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}

/** Isto što i visinaTla (stari naziv, koriste ga drugi moduli i testovi). */
export const osnovnaVisina = visinaTla;

export function uJezeru(x, z) {
  const J = MJESTA.jezero;
  return ((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2 < 0.86 && Math.hypot(x - MJESTA.otok.x, z - MJESTA.otok.z) > MJESTA.otok.r;
}
const uElipsi = (e, x, z, k = 1) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 < k;
/** Je li (x, z) unutar nove vode (Veliko jezero, oaza, Crna bara). Dubinu provjerava svijet. */
export function uNovojVodi(x, z) {
  if (Math.max(Math.abs(x), Math.abs(z)) < STARI_RUB) return false;
  return uElipsi(JEZERO2, x, z, 1.1) || uElipsi(OAZA, x, z, 1.4) || Math.hypot(x - BARA.x, z - BARA.z) < BARA.r;
}
export function uPotoku(x, z) {
  if (x < 14 || x > 100 || z < -24 || z > 114) return false;
  return distPolyline(POTOK, x, z) < 1.3;
}

// ---------------------------------------------------------------- izvori (stabla, stijene, grmlje…)
// Ista mjesta za sve igrače (sjeme), daleko od parcela, putova i važnih mjesta.
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// koliko izvora svake vrste i u kojem predjelu
const RASPORED = [
  { tip: 'grm', n: 70, predjeli: ['dol', 'suma', 'jezero', 'brijeg'] },
  { tip: 'breza', n: 46, predjeli: ['dol', 'jezero'] },
  { tip: 'hrast', n: 70, predjeli: ['suma'] },
  { tip: 'stijena', n: 44, predjeli: ['brijeg'] },
  { tip: 'glina', n: 22, uz: 'voda' },
  { tip: 'ruda', n: 12, predjeli: ['brijeg'], blizu: MJESTA.spilja, r: 34 },
  { tip: 'pamuk', n: 18, predjeli: ['dol'] },
  { tip: 'mahovina', n: 30, predjeli: ['mocvara'] },
];

const SLOBODNO_OD = [
  { ...MJESTA.vatriste, r: 18 }, { ...MJESTA.mlin, r: 11 }, { ...MJESTA.vrata, r: 7 }, { ...MJESTA.vidikovac, r: 8 },
  { ...MJESTA.kula, r: 10 }, { ...MJESTA.spilja, r: 6 }, { ...DV_SPAWN, r: 6 },
  ...ULAZI.map((u) => ({ x: u.x, z: u.z, r: u.r + 1 })),
];

let izvoriCache = null;
const STARO = { minX: -196, maxX: 196, minZ: -196, maxZ: 196 };
/** Izvori prvotne Divljine (indeksi 0–311). Novi krajevi: komad(kx, kz).izvori. */
export function izvori() {
  if (izvoriCache) return izvoriCache;
  const out = [];
  const r = rng(20261221);
  const free = (x, z, rad) => {
    if (x < STARO.minX + 14 || x > STARO.maxX - 14 || z < STARO.minZ + 14 || z > STARO.maxZ - 14) return false;
    for (const p of PARCELE) {
      if (x > p.x0 - 4 && x < p.x0 + PARCELA.size + 4 && z > p.z0 - 4 && z < p.z0 + PARCELA.size + 4) return false;
    }
    for (const m of SLOBODNO_OD) if (Math.hypot(x - m.x, z - m.z) < m.r + rad) return false;
    if (putUdaljenost(x, z) < 2 + rad) return false;
    if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.6 + rad) return false;
    if (visinaTla(x, z) < 0.4) return false;
    for (const o of out) if (Math.hypot(o.x - x, o.z - z) < o.rad + rad + 1.2) return false;
    return true;
  };
  for (const R of RASPORED) {
    let placed = 0;
    let tries = 0;
    while (placed < R.n && tries < R.n * 400) {
      tries++;
      let x;
      let z;
      if (R.uz === 'voda') {
        // glinena obala: uz potok ili rub jezera
        if (r() < 0.5) {
          const i = Math.floor(r() * (POTOK.length - 1));
          const t = r();
          const [ax, az] = POTOK[i];
          const [bx, bz] = POTOK[i + 1];
          const side = r() < 0.5 ? -1 : 1;
          const nx = -(bz - az);
          const nz = bx - ax;
          const L = Math.hypot(nx, nz) || 1;
          x = ax + (bx - ax) * t + (nx / L) * side * 5;
          z = az + (bz - az) * t + (nz / L) * side * 5;
        } else {
          const J = MJESTA.jezero;
          const a = r() * Math.PI * 2;
          x = J.x + Math.cos(a) * (J.rx + 6);
          z = J.z + Math.sin(a) * (J.rz + 6);
        }
      } else if (R.blizu) {
        const a = r() * Math.PI * 2;
        const d = 6 + r() * R.r;
        x = R.blizu.x + Math.cos(a) * d;
        z = R.blizu.z + Math.sin(a) * d;
      } else {
        x = STARO.minX + r() * (STARO.maxX - STARO.minX);
        z = STARO.minZ + r() * (STARO.maxZ - STARO.minZ);
      }
      if (R.predjeli && !R.predjeli.includes(predjelAt(x, z))) continue;
      const rad = R.tip === 'hrast' ? 1.0 : R.tip === 'stijena' || R.tip === 'ruda' ? 1.1 : R.tip === 'breza' ? 0.6 : 0.7;
      if (!free(x, z, rad + 1)) continue;
      out.push({ i: out.length, tip: R.tip, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, rad, s: 0.85 + r() * 0.35, ry: r() * Math.PI * 2 });
      placed++;
    }
  }
  izvoriCache = out;
  return out;
}

// ---------------------------------------------------------------- komadi svijeta (64 × 64 m)
// Što raste u kojem predjelu: [vrsta, prosječan broj po komadu]. `izvori` se grebu šapicama,
// `ukrasi` samo stoje (i pas ih zaobilazi ako imaju polumjer u UKRASI).
const RASTE = {
  dol: { izvori: [['grm', 2], ['breza', 2], ['pamuk', 0.8]], ukrasi: [['cvijet', 10]] },
  suma: { izvori: [['hrast', 4], ['grm', 2]], ukrasi: [['paprat', 6], ['gljivica', 2]] },
  brijeg: { izvori: [['stijena', 3], ['grm', 1]], ukrasi: [['kamen', 3]] },
  jezero: { izvori: [['breza', 2], ['grm', 1.5], ['glina', 1]], ukrasi: [['trska', 4]] },
  mocvara: { izvori: [['mahovina', 2]], ukrasi: [['trska', 6], ['suho', 2]] },
  snijeg: { izvori: [['stijena', 1.6], ['ruda', 0.7]], ukrasi: [['jela', 9], ['kamen_s', 3]] },
  prasuma: { izvori: [['hrast', 4], ['mahovina', 1.6], ['grm', 2]], ukrasi: [['div', 3], ['paprat', 14], ['gljivica', 3]] },
  kristal: { izvori: [['ruda', 2], ['stijena', 1.6]], ukrasi: [['kristal', 7], ['suho', 2.5], ['kamen', 2]] },
  kanjon: { izvori: [['stijena', 2.2], ['ruda', 1.1], ['glina', 0.8]], ukrasi: [['stup', 2], ['kamen_c', 5], ['kaktus', 1.5], ['suho', 1.5]] },
  dine: { izvori: [['glina', 0.8], ['stijena', 0.6]], ukrasi: [['kaktus', 3], ['trava_s', 9], ['kamen_c', 1]] },
  more: { izvori: [['breza', 3], ['grm', 2], ['glina', 1.6]], ukrasi: [['trska', 5], ['cvijet', 5], ['kamen', 1.5]] },
  cvijet: { izvori: [['pamuk', 2.4], ['grm', 1.4], ['breza', 1.3]], ukrasi: [['cvijet', 34], ['suncokret', 7]] },
  sport: { izvori: [['breza', 1], ['grm', 0.8]], ukrasi: [['cvijet', 9]] },
  gljive: { izvori: [['mahovina', 2.6], ['hrast', 1]], ukrasi: [['gljiva', 6], ['gljivica', 12], ['paprat', 4]] },
};
// ukrasi: r = polumjer sudara (0 = prolazi se kroz njih), h = visina, m = razmak od drugih
export const UKRASI = {
  cvijet: { r: 0, h: 0.4, m: 0.3 }, suncokret: { r: 0, h: 1.6, m: 0.5 }, paprat: { r: 0, h: 0.8, m: 0.6 }, gljivica: { r: 0, h: 0.4, m: 0.4 },
  trska: { r: 0, h: 1.5, m: 0.4 }, trava_s: { r: 0, h: 0.6, m: 0.4 },
  kamen: { r: 0.9, h: 1.1, m: 1.2 }, kamen_s: { r: 1.0, h: 1.3, m: 1.3 }, kamen_c: { r: 1.0, h: 1.3, m: 1.3 },
  jela: { r: 0.45, h: 8, m: 1.8 }, div: { r: 1.5, h: 18, m: 5 }, suho: { r: 0.3, h: 4, m: 1.2 }, stup: { r: 1.9, h: 11, m: 3.4 },
  kaktus: { r: 0.4, h: 2.8, m: 1 }, kristal: { r: 0.8, h: 3.4, m: 1.4 }, gljiva: { r: 0.55, h: 5, m: 2.6 },
};
const IZVOR_R = { hrast: 1.0, stijena: 1.1, ruda: 1.1, breza: 0.6 };
export const IZVOR_BAZA = 1000; // indeks izvora u novim krajevima = 1000 + komad × 32 + redni broj

/** Koliko metara od sredine pruge ne raste ništa (da vlakić ne prolazi kroz grane). */
export const PRUGA_SLOBODNO = 3;
/** Je li mjesto slobodno za nešto polumjera rad (nije na parceli, stazi, taboru, ulazu ni u vodi). */
export function slobodnoTlo(x, z, rad = 1) {
  if (Math.max(-x, Math.abs(z), x - (ISTOK - 800)) > 756 || prostorNa(x, z, 3 + rad)) return false;
  const { parcele, krugovi, aerodromi } = blizuKomada(x, z);
  for (const p of parcele) if (doParcele(p, x, z) < 3 + rad) return false;
  for (const a of aerodromi) if (doAerodroma(a, x, z) < 3 + rad) return false;
  for (const c of krugovi) if (Math.hypot(x - c.x, z - c.z) < c.r + 2 + rad) return false;
  for (const c of CISTO) if (Math.hypot(x - c.x, z - c.z) < c.r + rad) return false;
  if (putUdaljenost(x, z) < 2 + rad) return false;
  if (prugaUdaljenost(x, z) < PRUGA_SLOBODNO + rad || mostUdaljenost(x, z) < 2.4 + rad) return false;
  if (Math.max(Math.abs(x), Math.abs(z)) < STARI_RUB) {
    for (const m of SLOBODNO_OD) if (Math.hypot(x - m.x, z - m.z) < m.r + rad) return false;
    if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.6 + rad) return false;
  }
  return visinaTla(x, z) > 0.35;
}

const komadi = new Map();
/** Sadržaj komada svijeta: { izvori, ukrasi }. Isti za sve igrače, računa se kad zatreba. */
export function komad(kx, kz) {
  const kljuc = kljucKomada(kx, kz);
  let K = komadi.get(kljuc);
  if (K) return K;
  K = { kx, kz, izvori: [], ukrasi: [] };
  komadi.set(kljuc, K);
  const x0 = -SVIJET / 2 + kx * KOMAD;
  const z0 = -SVIJET / 2 + kz * KOMAD;
  if (x0 < STARI_RUB && x0 + KOMAD > -STARI_RUB && z0 < STARI_RUB && z0 + KOMAD > -STARI_RUB) {
    for (const s of izvori()) if (s.x >= x0 && s.x < x0 + KOMAD && s.z >= z0 && s.z < z0 + KOMAD) K.izvori.push(s);
  }
  const stari = [...K.izvori];
  const r = rng(kljuc * 7349 + 90210);
  const uzeto = stari.map((s) => ({ x: s.x, z: s.z, m: s.rad + 0.6 }));
  const slobodno = (x, z, m) => {
    for (const o of uzeto) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.m + m) ** 2) return false;
    return true;
  };
  // koliko čega: predjeli u komadu se miješaju po uzorku točaka
  const dodaj = (kojih, POKUSAJA) => {
    const zeli = new Map();
    for (let i = 0; i < 9; i++) {
      const px = x0 + ((i % 3) + 0.5) * (KOMAD / 3);
      const pz = z0 + (Math.floor(i / 3) + 0.5) * (KOMAD / 3);
      if (Math.max(Math.abs(px), Math.abs(pz)) < 196) continue;
      const pr = predjelAt(px, pz);
      for (const [tip, n] of RASTE[pr][kojih]) {
        const k = `${pr}|${tip}`;
        zeli.set(k, (zeli.get(k) || 0) + n / 9);
      }
    }
    for (const [k, n] of zeli) {
      const [pr, tip] = k.split('|');
      const kom = Math.floor(n + r());
      for (let i = 0; i < kom; i++) {
        for (let p = 0; p < POKUSAJA; p++) {
          const x = Math.round((x0 + 1 + r() * (KOMAD - 2)) * 10) / 10;
          const z = Math.round((z0 + 1 + r() * (KOMAD - 2)) * 10) / 10;
          if (Math.max(Math.abs(x), Math.abs(z)) < 197 || predjelAt(x, z) !== pr) continue;
          const rad = kojih === 'izvori' ? IZVOR_R[tip] || 0.7 : UKRASI[tip].r;
          const m = kojih === 'izvori' ? rad + 0.9 : UKRASI[tip].m;
          if (!slobodno(x, z, m) || !slobodnoTlo(x, z, rad + 0.4)) continue;
          if (tip === 'trska' && visinaTla(x, z) > 1.6) continue;
          uzeto.push({ x, z, m });
          const o = { tip, x, z, s: 0.85 + r() * 0.35, ry: r() * Math.PI * 2 };
          if (kojih === 'izvori') {
            if (K.izvori.length - stari.length >= 32) break;
            K.izvori.push({ i: IZVOR_BAZA + kljuc * 32 + K.izvori.length - stari.length, ...o, rad });
          } else K.ukrasi.push({ ...o, v: r() });
          break;
        }
      }
    }
  };
  dodaj('izvori', 8);
  dodaj('ukrasi', 5);
  return K;
}
/** Izvori najviše r metara od (x, z), iz stare Divljine i novih krajeva. */
export function izvoriOko(x, z, r) {
  const out = [];
  for (let kz = komadNa(z - r); kz <= komadNa(z + r); kz++) {
    for (let kx = komadNaX(x - r); kx <= komadNaX(x + r); kx++) {
      for (const s of komad(kx, kz).izvori) if (Math.hypot(s.x - x, s.z - z) <= r) out.push(s);
    }
  }
  return out;
}
/** Komad u kojem je izvor s indeksom i (ili null ako takvog indeksa nema). */
export function komadIzvora(i) {
  if (i >= 0 && i < IZVOR_BAZA) {
    const s = izvori()[i];
    return s ? [komadNaX(s.x), komadNa(s.z)] : null;
  }
  const k = Math.floor((i - IZVOR_BAZA) / 32);
  return k >= 0 && k < KOMADA_X * KOMADA ? komadKljuca(k) : null;
}

// ---------------------------------------------------------------- sitnice (grančice, travke, kamenčići…)
// Svijet je podijeljen na komade od 32 m. Svakih SITNICE_SLOT sekundi u svakom komadu se pojavi
// nova hrpa sitnica. Isto za sve igrače (sat), a svaki pas skuplja svoje (kao kosti). Računaju se
// samo komadi oko psa, pa gustoća i brzina ostaju iste koliko god svijet bio velik.
export const SITNICE_SLOT = 180;
export const SITNICE_SLOTOVA = 3; // toliko zadnjih slotova leži na tlu (9 minuta)
export const SITNICE_KOMAD = 32;
export const SITNICE_PO_KOMADU = 2; // po slotu
export const SITNICE_UDIO = 0.85; // toliki dio ih stvarno padne na tlo (igrači su javili da ih je previše)
export const HRPA_SANSA = 0.1; // velika hrpa daje više komada odjednom
export const HRPA_N = 4;
export const SITNICE_PO_PREDJELU = {
  dol: ['grancica', 'grancica', 'travka', 'travka', 'kamencic', 'perce'],
  suma: ['grancica', 'grancica', 'zir', 'travka'],
  brijeg: ['kamencic', 'kamencic', 'grancica'],
  jezero: ['skoljka', 'kamencic', 'travka', 'grancica'],
  mocvara: ['grancica', 'travka', 'perce'],
  // krajevi velike Divljine (predjel kojeg nema na popisu dobije sitnice Livadskog dola)
  snijeg: ['grancica', 'grancica', 'kamencic'],
  prasuma: ['grancica', 'grancica', 'travka', 'perce'],
  kristal: ['kamencic', 'kamencic', 'grancica'],
  kanjon: ['kamencic', 'kamencic', 'grancica'],
  dine: ['kamencic', 'skoljka', 'grancica'],
  more: ['skoljka', 'skoljka', 'grancica', 'kamencic'],
  cvijet: ['travka', 'travka', 'perce', 'grancica'],
  gljive: ['grancica', 'grancica', 'zir', 'travka'],
  sport: ['travka', 'travka', 'grancica', 'kamencic'],
};
const komadOd = (x, z) => [Math.floor(x / SITNICE_KOMAD), Math.floor(z / SITNICE_KOMAD)];
const izvoriUzKomad = (kx, kz) => izvoriOko((kx + 0.5) * SITNICE_KOMAD, (kz + 0.5) * SITNICE_KOMAD, SITNICE_KOMAD);

/** Sitnice jednog komada u jednom slotu: { key, id, n, x, z }. */
export function sitniceKomada(slot, kx, kz) {
  const r = rng((slot * 7919 + 17) ^ Math.imul(kx + 4096, 73856093) ^ Math.imul(kz + 4096, 19349663));
  const out = [];
  const blizu = izvoriUzKomad(kx, kz);
  const stabla = blizu.filter((s) => IMA_GRANE.has(s.tip) && komadOd(s.x, s.z).join() === `${kx},${kz}`);
  for (let tries = 0; out.length < SITNICE_PO_KOMADU && tries < 24; tries++) {
    let x = (kx + r()) * SITNICE_KOMAD;
    let z = (kz + r()) * SITNICE_KOMAD;
    const izbor = r();
    const uzStablo = r() < 0.7;
    const kut = r() * Math.PI * 2;
    const hrpa = r() < HRPA_SANSA;
    let list = SITNICE_PO_PREDJELU[predjelAt(x, z)] || SITNICE_PO_PREDJELU.dol;
    let id = list[Math.floor(izbor * list.length)];
    // grančice padaju sa stabala, pa ih najviše leži oko debla
    if (id === 'grancica' && stabla.length && uzStablo) {
      const s = stabla[Math.floor(r() * stabla.length)];
      const d = s.rad + 2 + r() * 1.6;
      x = s.x + Math.cos(kut) * d;
      z = s.z + Math.sin(kut) * d;
      list = SITNICE_PO_PREDJELU[predjelAt(x, z)] || list;
      if (!list.includes(id)) id = list[0];
    }
    if (x < DV_BOUNDS.minX + 20 || x > DV_BOUNDS.maxX - 20 || z < DV_BOUNDS.minZ + 20 || z > DV_BOUNDS.maxZ - 20) continue;
    if (Math.max(Math.abs(x), Math.abs(z)) >= STARI_RUB && !slobodnoTlo(x, z, 0)) continue;
    if (uJezeru(x, z) || distPolyline(POTOK, x, z) < 2.2 || visinaTla(x, z) < 0.15) continue;
    if (parcelaAt(x, z) || prugaUdaljenost(x, z) < 1.8) continue;
    if (SLOBODNO_OD.some((m) => Math.hypot(x - m.x, z - m.z) < m.r * 0.6)) continue;
    if (blizu.some((s) => Math.hypot(s.x - x, s.z - z) < s.rad + 1.4)) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
    out.push({ key: `${slot}:${kx},${kz}:${out.length}`, id, n: hrpa ? HRPA_N : 1, x, z });
  }
  // prvi tabor je pošteđen: početnik tu uči skupljati i mora naći dovoljno za prvi zadatak
  return out.filter((s) => r() < SITNICE_UDIO || Math.hypot(s.x - MJESTA.vatriste.x, s.z - MJESTA.vatriste.z) < 70);
}
const IMA_GRANE = new Set(['breza', 'hrast']);

/** Komadi svijeta kojih se dotiče krug oko (x, z). */
export function komadiOko(x, z, r) {
  const [ax, az] = komadOd(Math.max(DV_BOUNDS.minX, x - r), Math.max(DV_BOUNDS.minZ, z - r));
  const [bx, bz] = komadOd(Math.min(DV_BOUNDS.maxX, x + r), Math.min(DV_BOUNDS.maxZ, z + r));
  const out = [];
  for (let kx = ax; kx <= bx; kx++) for (let kz = az; kz <= bz; kz++) out.push([kx, kz]);
  return out;
}

/** Sve sitnice jednog slota na cijelom svijetu (za testove i kartu). */
export function sitnice(slot) {
  return komadiOko(0, 0, 1e6).flatMap(([kx, kz]) => sitniceKomada(slot, kx, kz));
}

// ---------------------------------------------------------------- dan i noć (isti sat za sve)
// Krug traje 16 minuta: 11 min dan, 1 min sumrak (upozorenje), 4 min noć.
export const DAN = { krug: 960, dan: 660, sumrak: 60, noc: 240 };
export function doba(ms = Date.now()) {
  const s = (ms / 1000) % DAN.krug;
  const n = Math.floor(ms / 1000 / DAN.krug);
  if (s < DAN.dan) return { faza: 'dan', t: s / DAN.dan, doNoci: DAN.dan + DAN.sumrak - s, noc: n };
  if (s < DAN.dan + DAN.sumrak) return { faza: 'sumrak', t: (s - DAN.dan) / DAN.sumrak, doNoci: DAN.dan + DAN.sumrak - s, noc: n };
  return { faza: 'noc', t: (s - DAN.dan - DAN.sumrak) / DAN.noc, doJutra: DAN.krug - s, noc: n };
}
/** 0 = puni dan, 1 = puna noć (za svjetlo i boje neba). */
export function tama(ms = Date.now()) {
  const s = (ms / 1000) % DAN.krug;
  const a = DAN.dan - 20;
  const b = DAN.dan + DAN.sumrak;
  if (s < a) return 0;
  if (s < b) return smooth(a, b, s);
  if (s > DAN.krug - 25) return 1 - smooth(DAN.krug - 25, DAN.krug, s);
  return 1;
}
