// Staze za utrke u Sportskom svijetu: tlocrt, visina, skokovi i ono što na stazi leži.
// Čista matematika bez Three.js: dijele je svijet, vožnja, botovi i testovi.
//  • sve je u lokalnim koordinatama oko sredine trkališta (prostor „utrke” u divljina-krajevi.js)
//  • staza je zatvorena petlja: s = metri od crte cilja, u = lijevo (+) i desno (-) od sredine
//  • visina se crta iznad ravnog tla, a nasip uz stazu je dio tla, pa po njoj smije hodati svaki pas

import { PROSTOR, SPORT_Y } from './divljina-krajevi.js';
import { DINE, dodajSkokove, sirinaPijeska, tloDina } from './utrke-dine.js';

const { x: X0, z: Z0, w: W0, d: D0 } = PROSTOR.utrke;
export const TRKALISTE = { x: X0, z: Z0, y: SPORT_Y, w: W0, d: D0 };

export const RUB = 4.5; // trava između ceste i ograde od guma
export const NASIP = 1; // koliko metara u stranu padne nasip za metar visine

// t: točke petlje [x, z, visina]. bregovi: [s sredine, pola duljine, visina]. Sve ostalo je [s, u].
export const STAZE = {
  auto: {
    id: 'auto', ime: 'Šareni krug', w: 11, krugova: 3, boja: 0x6d7076, rubnik: [0xe8413a, 0xffffff],
    t: [
      [-62, -30, 0], [-34, -48, 0], [-22, -80, 0], [-42, -112, 0], [-76, -106, 0], [-104, -84, 0], [-138, -104, 0], [-170, -88, 0], [-172, -52, 1.5],
      [-138, -24, 6.6], [-95, 0, 6.8], [-54, 24, 5], [-26, 52, 1], [-24, 88, 0], [-52, 112, 0], [-84, 94, 0], [-114, 82, 0], [-140, 108, 0], [-170, 94, 0],
      [-172, 54, 0], [-140, 26, 0], [-95, 0, 0],
    ],
    start: 0.6, // kontrolna točka (s ostatkom) na kojoj je crta cilja
    bregovi: [[760, 8, 1.1]],
    turbo: [[92, 0], [300, 0], [392, 0], [560, 2], [738, 0]],
    kutije: [[72, [-3.6, -1.2, 1.2, 3.6]], [222, [-3, 0, 3]], [470, [-3.6, -1.2, 1.2, 3.6]], [692, [-3, 0, 3]]],
  },
  motor: {
    id: 'motor', ime: 'Blatnjavi skokovi', w: 8.5, krugova: 3, boja: 0x9a6a42, rubnik: [0x7a5030, 0xb98a5c],
    t: [
      [60, -20, 0], [100, -18, 0], [140, -20, 0], [172, -34, 0], [172, -60, 0], [146, -70, 0], [112, -56, 0], [84, -60, 0], [86, -86, 0], [120, -94, 0], [151, -96, 0],
      [163, -107, 0], [151, -118, 0], [90, -118, 0], [44, -118, 0], [16, -102, 0], [22, -74, 0], [46, -61, 0], [45, -46, 0], [28, -41, 0], [17, -31, 0], [28, -20, 0],
    ],
    start: 0.1,
    bregovi: [[36, 9, 1.9], [60, 9, 1.9], [180, 9, 1.7], [276, 6, 0.8], [288, 6, 0.8], [300, 6, 0.8], [400, 11, 2.6], [432, 11, 2.6], [466, 10, 1.9]],
    turbo: [[12, 0], [384, 0]],
    kutije: [],
  },
  bicikl: {
    id: 'bicikl', ime: 'Brdska petlja', w: 7.5, krugova: 2, boja: 0x565b63, rubnik: [0xffffff, 0x2f7fc1],
    t: [
      [60, 112, 0], [30, 112, 0], [14, 96, 0], [22, 76, 1], [46, 70, 3], [66, 82, 5], [92, 90, 7], [114, 78, 9], [112, 54, 10], [88, 46, 9], [58, 48, 7], [28, 44, 5],
      [16, 24, 3], [36, 10, 2], [76, 14, 1.4], [116, 12, 1], [152, 10, 0.4], [174, 26, 0], [168, 50, 0], [149, 65, 0], [152, 82, 0], [170, 90, 0], [173, 104, 0], [156, 113, 0], [128, 114, 0], [96, 112, 0],
    ],
    start: 25.2,
    bregovi: [],
    turbo: [],
    kutije: [],
  },
  buggy: DINE, // po pravom pješčanom terenu, vidi utrke-dine.js
};
export const STAZA_IDS = Object.keys(STAZE);

const glatko = (t) => t * t * (3 - 2 * t);
export const kut = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Zatvorena Catmull-Rom krivulja kroz točke, pa točke na točno metar razmaka. */
function izgradi(S) {
  const P = S.t;
  const n = P.length;
  const guste = [];
  const M = 40;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [P[(i + n - 1) % n], P[i], P[(i + 1) % n], P[(i + 2) % n]];
    // centripetalna: ne radi petlje ni šiljke kad su točke nejednako razmaknute
    const d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1])) || 1e-3;
    const t1 = d(p0, p1);
    const t2 = t1 + d(p1, p2);
    const t3 = t2 + d(p2, p3);
    for (let k = 0; k < M; k++) {
      const t = t1 + ((t2 - t1) * k) / M;
      const o = [0, 1].map((c) => {
        const a1 = ((t1 - t) * p0[c] + t * p1[c]) / t1;
        const a2 = ((t2 - t) * p1[c] + (t - t1) * p2[c]) / (t2 - t1);
        const a3 = ((t3 - t) * p2[c] + (t - t2) * p3[c]) / (t3 - t2);
        const b1 = ((t2 - t) * a1 + t * a2) / t2;
        const b2 = ((t3 - t) * a2 + (t - t1) * a3) / (t3 - t1);
        return ((t2 - t) * b1 + (t - t1) * b2) / (t2 - t1);
      });
      guste.push([o[0], o[1], p1[2] + (p2[2] - p1[2]) * (k / M), i + k / M]);
    }
  }
  // crta cilja je prva točka
  const od = guste.findIndex((g) => g[3] >= S.start);
  const g = [...guste.slice(od), ...guste.slice(0, od)];
  g.push(g[0]);
  let L = 0;
  const duz = [0];
  for (let i = 1; i < g.length; i++) duz.push((L += Math.hypot(g[i][0] - g[i - 1][0], g[i][1] - g[i - 1][1])));
  const N = Math.round(L);
  const korak = L / N;
  const pts = [];
  for (let i = 0, j = 0; i < N; i++) {
    const s = i * korak;
    while (duz[j + 1] < s) j++;
    const f = (s - duz[j]) / (duz[j + 1] - duz[j] || 1);
    pts.push({ s, x: g[j][0] + (g[j + 1][0] - g[j][0]) * f, z: g[j][1] + (g[j + 1][1] - g[j][1]) * f, y: g[j][2] + (g[j + 1][2] - g[j][2]) * f });
  }
  const zagladi = (kljuc, r) => {
    const v = pts.map((p) => p[kljuc]);
    pts.forEach((p, i) => {
      let z = 0;
      for (let k = -r; k <= r; k++) z += v[(i + k + N) % N];
      p[kljuc] = z / (r * 2 + 1);
    });
  };
  zagladi('y', 7);
  zagladi('y', 7);
  for (const [s0, pola, vis] of S.bregovi) {
    for (const p of pts) {
      let ds = Math.abs(p.s - s0);
      ds = Math.min(ds, L - ds);
      if (ds < pola) p.y += vis * glatko(1 - ds / pola);
    }
  }
  if (S.skokovi) dodajSkokove(S, pts, L);
  pts.forEach((p, i) => {
    const a = pts[(i + N - 1) % N];
    const b = pts[(i + 1) % N];
    p.h = Math.atan2(b.x - a.x, b.z - a.z);
    p.nagib = (b.y - a.y) / (2 * korak);
  });
  pts.forEach((p, i) => (p.k = kut(pts[(i + 2) % N].h - pts[(i + N - 2) % N].h) / (4 * korak)));
  zagladi('k', 4);
  if (S.prostor) {
    for (const p of pts) p.rame = sirinaPijeska(S, p.s);
    const G = { ...S, pts, L, N, korak };
    const tlo = tloDina(G);
    return Object.assign(G, { tlo: tlo.h, vrh: tlo.vrh, naStazi: tlo.staza });
  }
  // most: tu bi nasip pao na donju cestu, pa umjesto njega ima stupove
  for (const p of pts) {
    const siroko = S.w + RUB + p.y * NASIP + 1;
    p.most = p.y > 3 && pts.some((q) => p.y - q.y > 3 && Math.hypot(p.x - q.x, p.z - q.z) < siroko);
  }
  // bankina se prije mosta suzi, pa ograda stoji uz cestu
  pts.forEach((p, i) => {
    let d = 30;
    for (let k = -30; k <= 30; k++) if (pts[(i + k + N) % N].most) d = Math.min(d, Math.abs(k));
    p.rame = 0.9 + (RUB - 0.9) * glatko(Math.min(1, Math.max(0, d - 6) / 24));
  });
  return { ...S, pts, L, N, korak };
}

const gotove = {};
export const staza = (id) => (gotove[id] ||= izgradi(STAZE[id]));
export const naKrug = (S, s) => ((s % S.L) + S.L) % S.L;
/** Koliko je b ispred a po stazi, najviše pola kruga u svaku stranu. */
export const razlika = (S, a, b) => {
  const d = naKrug(S, b - a);
  return d > S.L / 2 ? d - S.L : d;
};

/** Mjesto na stazi (lokalno): x, y, z, smjer h, zavoj k (+ ulijevo) i nagib uzbrdo. */
export function tockaStaze(S, s, u = 0, o = {}) {
  const q = naKrug(S, s) / S.korak;
  const i = Math.floor(q) % S.N;
  const f = q - Math.floor(q);
  const a = S.pts[i];
  const b = S.pts[(i + 1) % S.N];
  o.h = a.h + kut(b.h - a.h) * f;
  o.k = a.k + (b.k - a.k) * f;
  o.nagib = a.nagib + (b.nagib - a.nagib) * f;
  o.x = a.x + (b.x - a.x) * f + Math.cos(o.h) * u;
  o.z = a.z + (b.z - a.z) * f - Math.sin(o.h) * u;
  o.y = S.tlo ? S.tlo(o.x, o.z) : a.y + (b.y - a.y) * f;
  o.rame = a.rame + (b.rame - a.rame) * f;
  return o;
}

/** Gdje je (x, z) na stazi, tražeći samo blizu prijašnjeg s: na mostu zato ostaje na svojoj razini. */
export function nadjiNaStazi(S, x, z, s0, o = {}, doseg = 9) {
  let naj = Infinity;
  let ni = 0;
  const i0 = Math.round(naKrug(S, s0) / S.korak);
  const n = Math.ceil(doseg / S.korak);
  for (let d = -n; d <= n; d++) {
    const i = (i0 + d + S.N * 2) % S.N;
    const p = S.pts[i];
    const q = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (q < naj) {
      naj = q;
      ni = i;
    }
  }
  const p = S.pts[ni];
  const dx = x - p.x;
  const dz = z - p.z;
  o.u = dx * Math.cos(p.h) - dz * Math.sin(p.h);
  // iznutra je zavoj kraći: isti metar u svijetu je više metara po sredini staze
  o.s = naKrug(S, p.s + (dx * Math.sin(p.h) + dz * Math.cos(p.h)) / Math.max(0.35, 1 - o.u * p.k));
  return o;
}

// ------------------------------------------------------------------ tlo za pse koji ne voze
const C = 8;
function mreza() {
  const m = new Map();
  for (const id of STAZA_IDS) {
    if (STAZE[id].prostor) continue; // dine su već dio tla
    const S = staza(id);
    for (const p of S.pts) {
      const kk = `${Math.floor(p.x / C)},${Math.floor(p.z / C)}`;
      let l = m.get(kk);
      if (!l) m.set(kk, (l = []));
      l.push([p, S]);
    }
  }
  return m;
}
let polja = null;
function okolo(x, z, fn) {
  if (Math.abs(x) > TRKALISTE.w / 2 || Math.abs(z) > TRKALISTE.d / 2) return;
  polja ||= mreza();
  const cx = Math.floor(x / C);
  const cz = Math.floor(z / C);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const [p, S] of polja.get(`${cx + i},${cz + j}`) || []) fn(p, S);
}
/** Visina ceste i nasipa u točki (lokalno), iznad ravnog tla. Most nije ovdje, vidi visinaMosta. */
export function visinaStaze(x, z) {
  let nasip = 0;
  let cesta = 0;
  let naj = Infinity;
  okolo(x, z, (p, S) => {
    if (p.most) return;
    const d = Math.hypot(p.x - x, p.z - z);
    const pola = S.w / 2 + p.rame + 0.4;
    // na cesti vrijedi najbliža točka (inače bi brijeg bio stepenast), pokraj nje nasip
    if (d <= pola + 0.3) {
      if (d < naj) {
        naj = d;
        cesta = p.y;
      }
    } else if (p.y > 0.02) nasip = Math.max(nasip, p.y - (d - pola) / NASIP);
  });
  return naj < Infinity ? cesta : nasip;
}
/** Visina mosta u točki za psa koji je već gore, ili -Infinity (ispod mosta se normalno prolazi). */
export function visinaMosta(x, z, noge) {
  let naj = Infinity;
  let y = -Infinity;
  okolo(x, z, (p, S) => {
    if (!p.most) return;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < S.w / 2 + p.rame + 0.4 && d < naj && noge > p.y - 0.8) {
      naj = d;
      y = p.y;
    }
  });
  return y;
}

/** Visina dine u vrhu mreže tla (svjetske koordinate), za divljina-teren.js. */
export const dinaU = (x, z) => staza('buggy').vrh(x - TRKALISTE.x, z - TRKALISTE.z);
/** Koliko je tlo ondje utabana buggy staza: 0 do 1. */
export const stazaDina = (x, z) => staza('buggy').naStazi(x - TRKALISTE.x, z - TRKALISTE.z);

/** Isto u svjetskim koordinatama: koliko je tlo na (x, z) više zbog staze, i visina mosta. */
export const nasipU = (x, z) => visinaStaze(x - TRKALISTE.x, z - TRKALISTE.z);
export const mostU = (x, z, noge) => TRKALISTE.y + visinaMosta(x - TRKALISTE.x, z - TRKALISTE.z, noge - TRKALISTE.y);

/** Mjesta na startu: dva reda naizmjence, iza crte. */
export const mjestoNaStartu = (S, i) => ({ s: naKrug(S, -5 - i * (S.id === 'auto' ? 4 : 3)), u: (i % 2 ? -1 : 1) * S.w * 0.22 });

const KRIVO_S = 1.6; // toliko sekundi u krivom smjeru, pa se vozilo počne samo okretati
const OKRENI = 3.2; // radijana u sekundi
/**
 * Tko vozi u krivom smjeru, vozilo ga nakon kratke stanke samo okrene natrag: na uskoj stazi uz ogradu mnogi to ne
 * mogu izvesti. Vraća koliko u ovom koraku treba okrenuti nos.
 */
export function vratiNaSmjer(b, uzStazu, smjerStaze, dt) {
  b.krivo = uzStazu < -0.3 && b.v > 2 ? b.krivo + dt : 0;
  if (b.krivo > KRIVO_S) b.vraca = true;
  else if (uzStazu > 0.8) b.vraca = false;
  if (!b.vraca || b.zrak) return 0;
  const d = kut(smjerStaze - b.h);
  return Math.sign(d) * Math.min(Math.abs(d), OKRENI * dt);
}
