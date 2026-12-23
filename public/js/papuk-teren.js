// Papuk: oblik terena (zimska planina), skijaške staze, skakaonica, žičara, klizalište i staza zaprege.
// Čista matematika bez Three.js: dijele je svijet (papuk.js), zimski sportovi (zima.js) i testovi.
// Koordinate: -z je sjever (uzbrdo, prema vrhu), +z jug (dolina sa selom i arenom).
// Visina je uvijek ispod 38 m (server pamti visinu psa samo do 40 m).

import { naStaziDaske, tloStaze } from './staza-daske.js';

export const PAPUK_BOUNDS = { minX: -116, maxX: 116, minZ: -122, maxZ: 128 };

// važna mjesta
export const MJESTA = {
  dolazak: { x: -30, z: 118 }, // kombi s Dilja
  dom: { x: 0, z: 100 }, // skijaški dom
  dolje: { x: -5, z: 78 }, // donja stanica žičare
  gore: { x: -5, z: -100 }, // gornja stanica žičare
  vrh: { x: -62, z: -110 }, // vrh Papuk (953 m)
  arena: { x: 69, z: 105 }, // Ledena arena (klizalište, olimpijske igre)
  stenara: { x: -78, z: 100 }, // štenara zaprege
  rupnica: { x: -98, z: -40 }, // kameni stupovi (Rupnica)
  jankovac: { x: 96, z: -92 }, // smrznuti slap Skakavac i jezero
  spilja: { x: -104, z: 82 }, // ulaz u Ledenu špilju
  kuca: { x: 24, z: -104 }, // planinarska kuća na vrhu (topli čaj)
  djeca: { x: 26, z: 92 }, // dječje sanjkalište i snjegović
};

function smooth(e0, e1, x) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// udaljenost točke od izlomljene crte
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

// osnovna padina: ravna dolina na jugu (z > 78), uspon do platoa na sjeveru (z < -92)
export const PADINA = { z0: 78, z1: -96, h: 32 };
export function padina(z) {
  const t = Math.min(1, Math.max(0, (PADINA.z0 - z) / (PADINA.z0 - PADINA.z1)));
  return PADINA.h * t * t * (3 - 2 * t);
}

// ---------------- skakaonica: zaletište (rampa od snijega) → odskočni prag → doskočište → zaustavni dio
export const SKOK = {
  x: 90, // os skakaonice (pas leti prema jugu, +z)
  w: 7, // širina zaletišta i doskočišta
  zVrh: -22, // vrh zaletišta (startni krug)
  hVrh: 26,
  zPrag: 8, // odskočni prag
  hPrag: 14,
  zDoskok: 9.5, // odmah ispod praga tlo pada
  hDoskok: 10.5,
  zDno: 46, // kraj doskočišta
  hDno: 0.6,
  zKraj: 66, // kraj zaustavnog dijela (ravno)
};
// visina osi skakaonice na z (null = izvan skakaonice)
function skokOs(z) {
  const S = SKOK;
  if (z < S.zVrh - 11 || z > S.zKraj + 8) return null;
  if (z <= S.zVrh) return S.hVrh; // mali plato na vrhu
  if (z <= S.zPrag) {
    // zaletište: ravna strmina, a zadnja 3 m se blago izdigne (prag baca psa malo gore)
    const t = (z - S.zVrh) / (S.zPrag - S.zVrh);
    let h = S.hVrh + (S.hPrag - S.hVrh) * t;
    if (z > S.zPrag - 3) h += 0.12 * (z - (S.zPrag - 3));
    return h;
  }
  if (z <= S.zDoskok) return S.hPrag + 0.36 + (S.hDoskok - S.hPrag - 0.36) * ((z - S.zPrag) / (S.zDoskok - S.zPrag));
  if (z <= S.zDno) {
    // doskočište: najstrmije na početku, blaže prema dnu (kao pravo doskočište)
    const t = (z - S.zDoskok) / (S.zDno - S.zDoskok);
    return S.hDoskok + (S.hDno - S.hDoskok) * (1 - (1 - t) ** 1.6);
  }
  return S.hDno * (1 - smooth(S.zDno, S.zKraj, z));
}
export function naSkakaonici(x, z, pad = 0) {
  return Math.abs(x - SKOK.x) < SKOK.w / 2 + pad && z > SKOK.zVrh - 6 && z < SKOK.zKraj;
}

// ---------------- klizalište u Ledenoj areni (ravan led)
// dvostruko veće od prvog (32 × 18 m), da hokej može igrati osam pasa
export const LED = { x1: 46, z1: 92, x2: 92, z2: 118 };
export const naLedu = (x, z) => x > LED.x1 && x < LED.x2 && z > LED.z1 && z < LED.z2;
// arena: tribine oko klizališta (prsten između LED i ARENA_VAN)
export const ARENA_VAN = { x1: 38, z1: 84, x2: 99, z2: 126 };

// ---------------- curling južno od doma: dvije staze prave duljine, pod njima je ravno
export const CURLING_PAPUK = { x: 5.5, z: 118.4, ry: Math.PI / 2, staza: 2, prijava: { x: 5.5, z: 111 } };
export const naCurlingu = (x, z, pad = 0) => Math.abs(x - CURLING_PAPUK.x) < 23.2 + pad && Math.abs(z - CURLING_PAPUK.z) < 5.1 + pad;

// ---------------- ravna mjesta (kuće, likovi, platoi)
const RAVNO = [
  { x: MJESTA.gore.x, z: MJESTA.gore.z, r: 10 },
  { x: MJESTA.kuca.x, z: MJESTA.kuca.z, r: 9 },
  { x: MJESTA.vrh.x, z: MJESTA.vrh.z, r: 7 },
  { x: MJESTA.rupnica.x, z: MJESTA.rupnica.z, r: 9 },
  { x: MJESTA.jankovac.x, z: MJESTA.jankovac.z, r: 12 },
];

function brijeg(x, z) {
  let h = padina(z);
  // vrh Papuk na sjeverozapadu i niži greben na sjeveroistoku
  h += 4.5 * Math.exp(-((x - MJESTA.vrh.x) ** 2 + (z - MJESTA.vrh.z) ** 2) / (2 * 16 * 16));
  h += 2.5 * Math.exp(-((x - 70) ** 2 + (z + 112) ** 2) / (2 * 20 * 20));
  // sitni valovi snijega (u dolini ih nema: tamo su selo i arena)
  const k = Math.min(1, Math.max(0, (PADINA.z0 + 4 - z) / 30));
  h += k * (0.55 * Math.sin(x * 0.083 + 1.1) * Math.cos(z * 0.07 - 0.3) + 0.3 * Math.sin(x * 0.17 - z * 0.13 + 2.4));
  // rub svijeta se diže (zatvorena dolina)
  const edge = Math.max(Math.abs(x) - 108, z - 120, 0);
  if (!naCurlingu(x, z, 2)) h += edge * edge * 0.04;
  return Math.min(h, 37);
}

function bezSkoka(x, z) {
  let h = brijeg(x, z);
  for (const p of RAVNO) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 7) {
      const ph = brijeg(p.x, p.z);
      h += (ph - h) * (1 - smooth(p.r, p.r + 7, d));
    }
  }
  return h;
}

export function teren(x, z) {
  let h = bezSkoka(x, z);
  // skakaonica: os ima svoj oblik, a sa strane se blago spaja s padinom
  const dx = Math.abs(x - SKOK.x);
  if (dx < SKOK.w / 2 + 7) {
    const s = skokOs(z);
    if (s != null) {
      const wz = z < SKOK.zVrh - 5 ? 1 - smooth(SKOK.zVrh - 5, SKOK.zVrh - 11, z) : z > SKOK.zKraj ? 1 - smooth(SKOK.zKraj, SKOK.zKraj + 8, z) : 1;
      const wx = 1 - smooth(SKOK.w / 2 + 0.6, SKOK.w / 2 + 7, dx);
      const w = wx * wz;
      h += (s - h) * w;
    }
  }
  return h;
}

// Mreža terena: isti trokuti kao 3D tlo (PlaneGeometry 260 m, 130 polja), pa pas i likovi
// stoje točno na nacrtanom tlu (kao na Dilju).
export const MREZA = { size: 260, seg: 130, cz: 3 };
let visine = null;
function mreza() {
  if (visine) return visine;
  const n = MREZA.seg + 1;
  const step = MREZA.size / MREZA.seg;
  visine = new Float32Array(n * n);
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) visine[iz * n + ix] = teren(-MREZA.size / 2 + ix * step, MREZA.cz - MREZA.size / 2 + iz * step);
  return visine;
}
export function tloMreze(x, z) {
  const h = mreza();
  const n = MREZA.seg + 1;
  const step = MREZA.size / MREZA.seg;
  const fx = Math.min(MREZA.seg - 1e-6, Math.max(0, (x + MREZA.size / 2) / step));
  const fz = Math.min(MREZA.seg - 1e-6, Math.max(0, (z - MREZA.cz + MREZA.size / 2) / step));
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const u = fx - ix;
  const v = fz - iz;
  const ha = h[iz * n + ix];
  const hb = h[(iz + 1) * n + ix];
  const hc = h[(iz + 1) * n + ix + 1];
  const hd = h[iz * n + ix + 1];
  if (u + v <= 1) return ha + (hd - ha) * u + (hb - ha) * v;
  return hc + (hb - hc) * (1 - u) + (hd - hc) * (1 - v);
}

// ---------------- snowpark: ravna staza sa skokovima za snowboard, zapadno od zelene staze
export const PARK = {
  x: -74, w: 10, zStart: -86, zCilj: 62,
  // z = rub skoka (odraz), x = sredina rampe
  skokovi: [{ x: -75.5, z: -58 }, { x: -72.5, z: -33 }, { x: -75.5, z: -8 }, { x: -72.5, z: 17 }, { x: -74.5, z: 42 }],
  dul: 4, sir: 4.6, vis: 1.1,
};
export const uParku = (x, z, pad = 0) => Math.abs(x - PARK.x) < PARK.w / 2 + pad && z > PARK.zStart - 6 - pad && z < PARK.zCilj + 6 + pad;
/** Koliko je rampa viša od snijega na tom mjestu (0 izvan rampi). */
export function rampa(x, z) {
  if (!uParku(x, z)) return 0;
  for (const s of PARK.skokovi) {
    const t = (z - s.z + PARK.dul) / PARK.dul;
    if (t > 0 && t <= 1 && Math.abs(x - s.x) < PARK.sir / 2) return PARK.vis * t ** 1.5;
  }
  return 0;
}

// ograde između rampi: a, b = [x, z, visina]
const parkOgrada = (x, z1, z2, vrsta) => ({ a: [x, z1, tloMreze(x, z1) + 0.6], b: [x, z2, tloMreze(x, z2) + 0.6], vrsta });
export const PARK_SINE = [parkOgrada(-78, -48, -37, 'cijev'), parkOgrada(-70, -22, -11, 'trupac'), parkOgrada(-78, 3, 14, 'cijev'), parkOgrada(-74, 26, 34, 'kutija')];
/** Snowpark za vožnju na dasci (daska-fizika.js); tu je svijet ravan kao i staza. */
export const SNOWPARK = {
  vrsta: 'snijeg', visina: (x, z) => tloMreze(x, z) + rampa(x, z), sine: PARK_SINE,
  granice: { x1: PARK.x - 7.4, x2: PARK.x + 7.4, z1: PARK.zStart - 4, z2: PARK.zCilj + 7 },
  start: { x: PARK.x, z: PARK.zStart, h: 0 },
};

/** Visina tla na Papuku: na skakaonici točna formula (glatko zaletište i prag), drugdje mreža. */
export function papukTlo(x, z) {
  if (naStaziDaske(x)) return tloStaze(x, z);
  if (Math.abs(x - SKOK.x) < SKOK.w / 2 && z > SKOK.zVrh - 5 && z < SKOK.zDno) return teren(x, z);
  return tloMreze(x, z) + rampa(x, z);
}

// ---------------- skijaške staze (sanjkanje): od vrha prema dolini, z uvijek raste
// razina: 1 zelena (lagana), 2 plava, 3 crvena, 4 crna (najteža). w = širina vratašca.
export const PISTE = [
  { id: 'zelena', name: 'Zelena staza', boja: 0x3fb950, css: '#3fb950', razina: 1, w: 9, sirina: 16,
    pts: [[-40, -90], [-54, -62], [-40, -34], [-58, -6], [-44, 22], [-54, 48], [-48, 70]] },
  { id: 'plava', name: 'Plava staza', boja: 0x3d8bfd, css: '#3d8bfd', razina: 2, w: 7, sirina: 13,
    pts: [[-20, -90], [-30, -66], [-15, -42], [-30, -16], [-15, 10], [-28, 36], [-20, 70]] },
  { id: 'crvena', name: 'Crvena staza', boja: 0xe5534b, css: '#e5534b', razina: 3, w: 5.5, sirina: 11,
    pts: [[10, -90], [24, -70], [5, -50], [27, -28], [7, -6], [28, 16], [9, 38], [20, 70]] },
  { id: 'crna', name: 'Crna staza', boja: 0x23272e, css: '#23272e', razina: 4, w: 4.5, sirina: 9,
    pts: [[42, -90], [64, -74], [40, -56], [66, -38], [42, -20], [68, -2], [44, 18], [66, 40], [52, 70]] },
];
export const PISTA_BY_ID = Object.fromEntries(PISTE.map((p) => [p.id, p]));
// vratašca: na svakom zavoju (bez prve i zadnje točke), cilj na kraju
export function vratasca(p) {
  return p.pts.slice(1, -1).map(([x, z], i) => ({ i, x, z, w: p.w }));
}
export function startPiste(p) {
  return { x: p.pts[0][0], z: p.pts[0][1] - 3 };
}
export function ciljPiste(p) {
  const [x, z] = p.pts[p.pts.length - 1];
  return { x, z, w: p.sirina + 4 };
}
export function naPisti(x, z, pad = 0) {
  for (const p of PISTE) if (distPolyline(p.pts, x, z) < p.sirina / 2 + pad) return p;
  return null;
}

// ---------------- žičara (sjedežnica): ravno od doline do vrha
export const ZICARA = { x: -5, z1: MJESTA.dolje.z - 3, z2: MJESTA.gore.z + 4, stupovi: [62, 30, 0, -30, -58, -80] };

// ---------------- staza zaprege (pas vuče saonice) u dolini: krug kroz šumicu
export const ZAPREGA = {
  start: { x: -60, z: 92 },
  pts: [{ x: -84, z: 90 }, { x: -100, z: 104 }, { x: -96, z: 122 }, { x: -70, z: 124 }, { x: -46, z: 118 }, { x: -40, z: 102 }],
  cilj: { x: -58, z: 100 },
  r: 3.2,
};

// ---------------- staze po kojima se hoda (utabani snijeg): dom, arena, štenara, žičara
export const STAZE = [
  { id: 'selo', w: 3.2, pts: [[-30, 120], [-16, 110], [0, 104], [20, 104], [40, 104]] },
  { id: 'zicara', w: 2.8, pts: [[0, 104], [-4, 92], [-5, 82]] },
  { id: 'stenara', w: 2.6, pts: [[-30, 120], [-48, 110], [-64, 104], [-76, 104]] },
  { id: 'spilja', w: 2.2, pts: [[-76, 104], [-90, 96], [-100, 88]] },
  { id: 'skok', w: 2.6, pts: [[37, 104], [37, 84], [46, 78], [66, 78], [80, 74], [88, 66]] },
  { id: 'gore', w: 2.6, pts: [[-5, -96], [6, -102], [18, -104]] },
  { id: 'vrh', w: 2.2, pts: [[-12, -100], [-30, -104], [-48, -108], [-58, -110]] },
];
export function naStazi(x, z, pad = 0) {
  for (const s of STAZE) if (distPolyline(s.pts, x, z) < s.w / 2 + pad) return s;
  return null;
}
