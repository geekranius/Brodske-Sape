// Buggy staza „Zlatne dine”: jedan velik krug kroz pravi pustinjski krajolik jugoistoka Sportskog svijeta.
// Za razliku od ostalih staza ovdje je teren stvaran: dine su dio tla Divljine (divljina-teren.js), pa se po
// njima vozi, skače i hoda, a uz utabanu traku smije se sjeći i kroz mekani pijesak.
// Čista matematika bez Three.js i bez uvoza: dijele je teren, vožnja, botovi i testovi.
//  • sve je lokalno oko sredine trkališta, kao i ostale staze (utrke-staze.js); s, u i visina znače isto
//  • visina tla = traka staze (točke, skokovi, nasipi u zavojima) koja se stapa s poljem dina oko nje

/** Zapis staze za STAZE. t: [x, z, visina]; skokovi: [s vrha, dužina uspona, dužina pada, visina]. */
export const DINE = {
  id: 'buggy', ime: 'Zlatne dine', w: 13, krugova: 1, boja: 0xd9b46c, rubnik: [0xe8413a, 0xffffff], prostor: 'dine_staza',
  t: [
    // startna ravnina i Valovi
    [-140, 186, 0], [-70, 184, 0], [0, 186, 0], [70, 182, 0], [140, 188, 0], [215, 182, 1],
    // istok: uspon na Veliku dinu
    [290, 178, 2], [348, 190, 3], [374, 236, 5], [366, 292, 9], [376, 345, 13], [364, 398, 15], [318, 428, 14],
    // Zmija: vijuga natrag prema sjeveru
    [262, 418, 4], [232, 372, 2], [246, 318, 1], [226, 268, 2], [172, 252, 3], [130, 286, 3], [140, 344, 1], [118, 402, 2],
    // Kosti: suho korito
    [64, 432, 1], [6, 424, 0], [-24, 376, 0], [-8, 318, 1], [-34, 266, 3], [-92, 254, 4],
    // Hrbat: duga dina, vozi se po samom vrhu
    [-138, 292, 7], [-150, 352, 10], [-140, 408, 9], [-184, 436, 6], [-244, 424, 2],
    // Oaza
    [-276, 372, 0], [-262, 316, 0], [-292, 266, 1], [-346, 262, 2],
    // Otvorena pustinja i povratak
    [-386, 306, 3], [-378, 366, 5], [-404, 416, 5], [-436, 380, 3], [-438, 310, 2], [-430, 236, 2], [-396, 188, 2], [-330, 180, 1], [-260, 190, 0], [-200, 188, 0],
  ],
  start: 2.2,
  bregovi: [
    ...[72, 85, 98, 111, 124, 137].map((s) => [s, 6.5, 0.95]), // Valovi: ritam malih grba
    ...[800, 812, 824].map((s) => [s, 6, 0.8]),
    ...[2236, 2256, 2276, 2296].map((s) => [s, 10, 1.7]), // otvorena pustinja: dugi mekani valovi
  ],
  skokovi: [
    [212, 24, 18, 4], // prvi skok, širok i lagan
    [420, 14, 26, 2.2], // stuba na usponu
    [606, 18, 22, 4.4], // Velika dina: s vrha se leti preko cijele padine
    [1020, 20, 15, 3.2],
    [1378, 18, 22, 3],
    [1650, 16, 22, 3.8], // kraj Hrbata, dolje je oaza
    [1960, 22, 15, 3.6],
    [2500, 22, 16, 3.8], [2560, 22, 16, 3.8], [2624, 26, 22, 5], // tri skoka prije cilja
  ],
  siroko: [[540, 740, 17], [1090, 1330, 6], [1700, 1920, 13], [2000, 2120, 11], [2200, 2400, 13]],
  turbo: [[40, 0], [186, 0], [392, 0], [590, 0], [760, 2], [1100, 0], [1350, 0], [1520, 0], [1632, 0], [1934, 0], [2182, 0], [2380, 0], [2474, 0], [2740, 0]],
  kutije: [[170, [-4, -1.3, 1.3, 4]], [470, [-3, 0, 3]], [900, [-4, -1.3, 1.3, 4]], [1210, [-3, 0, 3]], [1570, [-3, 0, 3]], [1850, [-4, -1.3, 1.3, 4]], [2130, [-3, 0, 3]], [2420, [-4, -1.3, 1.3, 4]]],
  gaz: [1812, 1844], // plitka voda kroz oazu: prska i malo uspori
};
/** Dijelovi staze, za natpise i ukrase: [od, ime]. */
export const DIONICE = [[60, 'Valovi'], [330, 'Velika dina'], [740, 'Zmija'], [1080, 'Kosti'], [1450, 'Hrbat'], [1690, 'Oaza'], [2060, 'Zdjela'], [2200, 'Otvorena pustinja'], [2470, 'Tri skoka']];

const OKVIR = { x0: -470, x1: 420, z0: 142, z1: 474 }; // prostor staze (PROSTOR.dine_staza) u lokalnim metrima
export const OKO = { x: -262, z: 344, r: 17 }; // jezerce oaze, sa strane staze
const glatko = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Slobodno polje dina, bez staze: dugi hrbati poredani vjetrom, viši prema jugu. */
function polje(x, z) {
  const val = x * 0.052 + 1.5 * Math.sin(z * 0.021 + 0.6) + 0.9 * Math.sin(x * 0.013 - z * 0.017);
  const hrbat = (0.5 + 0.5 * Math.sin(val)) ** 1.7;
  let h = 1.2 + (5 + 3 * glatko(180, 400, z)) * hrbat + 0.8 * Math.sin(x * 0.083 + z * 0.06) * Math.sin(z * 0.071);
  // oko Hrbata i oaze je nisko, a suho korito Kosti ima visoke strane
  const krug = (kx, kz, r) => 1 - glatko(r * 0.55, r, Math.hypot(x - kx, z - kz));
  h += (1 - h) * 0.85 * Math.max(krug(-160, 360, 95), krug(-275, 330, 85));
  h += 4 * krug(20, 370, 105);
  return Math.max(0.2, h);
}

/** Skok s oštrim vrhom: uspon je sve strmiji, pa vozilo s vrha poleti. */
export function dodajSkokove(S, pts, L) {
  for (const [s0, gore, dolje, vis] of S.skokovi) for (const p of pts) {
    let d = p.s - s0;
    if (d > L / 2) d -= L;
    if (d < -L / 2) d += L;
    if (d > -gore && d <= 0) p.y += vis * ((d + gore) / gore) ** 1.7;
    else if (d > 0 && d < dolje) p.y += vis * (1 - glatko(0, dolje, d));
  }
}
/** Koliko je mekog pijeska uz stazu na s, s blagim prijelazima. */
export function sirinaPijeska(S, s) {
  let r = 9;
  for (const [a, b, w] of S.siroko) r += (w - 9) * glatko(a - 25, a, s) * (1 - glatko(b, b + 25, s));
  return r;
}

const C = 16;
const NX = (OKVIR.x1 - OKVIR.x0) / 2 + 1;
const NZ = (OKVIR.z1 - OKVIR.z0) / 2 + 1;
/** Tlo staze S: { vrh(x, z) u vrhovima mreže od 2 m, h(x, z) glatko između njih, u(x, z) udaljenost od staze }. */
export function tloDina(S) {
  const polja = new Map();
  for (const p of S.pts) {
    const k = `${Math.floor(p.x / C)},${Math.floor(p.z / C)}`;
    if (!polja.has(k)) polja.set(k, []);
    polja.get(k).push(p);
  }
  const najblizi = (x, z) => {
    const cx = Math.floor(x / C);
    const cz = Math.floor(z / C);
    let naj = null;
    let nd = 40 * 40;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const p of polja.get(`${cx + i},${cz + j}`) || []) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < nd) {
        nd = d;
        naj = p;
      }
    }
    return naj && { p: naj, d: Math.sqrt(nd) };
  };
  function racunaj(x, z) {
    const rub = Math.min(x - OKVIR.x0, OKVIR.x1 - x, z - OKVIR.z0, OKVIR.z1 - z);
    if (rub <= 0) return 0;
    let h = polje(x, z);
    const n = najblizi(x, z);
    if (n) {
      const { p, d } = n;
      const u = (x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h);
      const pola = S.w / 2;
      // nasip s vanjske strane zavoja drži vozilo na stazi
      const vani = -Math.sign(p.k) * u;
      const nasip = vani > 0 ? Math.min(2.4, Math.abs(p.k) * 70) * glatko(pola * 0.35, pola + 3, vani) : 0;
      h = p.y + nasip + (h - p.y - nasip) * glatko(pola + 1, pola + p.rame + 8, d);
    }
    const o = Math.hypot(x - OKO.x, z - OKO.z);
    if (o < OKO.r + 6) h += (0.1 - h) * (1 - glatko(OKO.r - 2, OKO.r + 6, o));
    return h * glatko(0, 15, rub);
  }
  const V = new Float32Array(NX * NZ).fill(NaN);
  const na = (i, j) => {
    if (i <= 0 || j <= 0 || i >= NX - 1 || j >= NZ - 1) return 0;
    const k = j * NX + i;
    if (Number.isNaN(V[k])) V[k] = racunaj(OKVIR.x0 + i * 2, OKVIR.z0 + j * 2);
    return V[k];
  };
  const red = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  return {
    vrh: (x, z) => na(Math.round((x - OKVIR.x0) / 2), Math.round((z - OKVIR.z0) / 2)),
    /** Ista ploha koja se crta (vrhovi su isti), ali bez bridova, pa vožnja ne trese. */
    h(x, z) {
      const fx = (x - OKVIR.x0) / 2;
      const fz = (z - OKVIR.z0) / 2;
      const i = Math.floor(fx);
      const j = Math.floor(fz);
      const tx = fx - i;
      const tz = fz - j;
      const r = (q) => red(na(i - 1, q), na(i, q), na(i + 1, q), na(i + 2, q), tx);
      return red(r(j - 1), r(j), r(j + 1), r(j + 2), tz);
    },
    /** 1 na utabanoj stazi, 0 u mekom pijesku (za boju tla). */
    staza(x, z) {
      const n = najblizi(x, z);
      return n ? 1 - glatko(S.w / 2 - 1.5, S.w / 2 + 1.5, n.d) : 0;
    },
  };
}
