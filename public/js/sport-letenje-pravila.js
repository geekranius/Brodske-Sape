// Natjecanja u letenju na Sportskom aerodromu: utrka aviona i zmajem na metu (bez Three.js).
// Botovi se ne šalju mrežom: iz istog sjemena i statsa svaki igrač izračuna isti let.
import { uz, umBota, rng } from './sport-logika.js';
import { AVION, SPORT_AERO, AEROI, PISTA, METE_ZMAJA, naAerodromu, KOLUT_R } from './letenje-podaci.js';

const NA = (lx, lz) => naAerodromu(lx, lz, SPORT_AERO);

// ------------------------------------------------------------------ staze: x, z i visina sredine koluta iznad tla
export const STAZE_LETA = {
  krug: {
    // oko igrališta Sportskog svijeta i natrag nad pistu
    zlato: 56, srebro: 68, bronca: 100,
    kolutovi: [
      { x: 1450, z: -446, h: 24 }, { x: 1570, z: -390, h: 32 }, { x: 1640, z: -270, h: 40 }, { x: 1640, z: -130, h: 32 }, { x: 1570, z: -10, h: 24 }, { x: 1440, z: 50, h: 22 },
      { x: 1290, z: 40, h: 26 }, { x: 1150, z: -20, h: 24 }, { x: 1030, z: -110, h: 36 }, { x: 960, z: -230, h: 44 }, { x: 980, z: -360, h: 34 }, { x: 1080, z: -440, h: 22 }, { x: 1230, z: -446, h: 14 },
    ],
  },
  divljina: {
    // preko granice u staru Divljinu, iznad Kristalnih brda i kanjona, pa natrag
    zlato: 78, srebro: 95, bronca: 140,
    kolutovi: [
      { x: 1440, z: -460, h: 24 }, { x: 1500, z: -570, h: 34 }, { x: 1410, z: -660, h: 40 }, { x: 1250, z: -670, h: 34 }, { x: 1070, z: -640, h: 30 }, { x: 890, z: -600, h: 36 }, { x: 730, z: -530, h: 40 }, { x: 610, z: -420, h: 40 },
      { x: 530, z: -280, h: 38 }, { x: 510, z: -130, h: 34 }, { x: 580, z: 0, h: 34 }, { x: 720, z: 60, h: 30 }, { x: 870, z: 20, h: 26 }, { x: 990, z: -80, h: 34 }, { x: 1030, z: -220, h: 40 }, { x: 1070, z: -360, h: 32 }, { x: 1230, z: -446, h: 14 },
    ],
  },
};

/** Mjesto na startu: po dva aviona u redu, redovi razmaknuti 10 m. */
export const startUtrke = (i) => ({ ...NA(-AEROI[1].pista / 2 + 28 - Math.floor(i / 2) * 10, PISTA.z + (i % 2 ? 2.7 : -2.7)), ry: Math.PI / 2 });

const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** Glatka putanja kroz kolutove od mjesta i: { duljina, doKoluta[], na(put) → { x, y, z, ry, zavoj } }. */
export function putanja(staza, i, tlo) {
  const S = startUtrke(i);
  const y0 = tlo(S.x, S.z);
  const T = [{ x: S.x, y: y0, z: S.z }, { x: S.x + 45, y: y0 + 1, z: S.z }];
  // svaki bot prolazi malo sa strane, da ne lete jedan kroz drugoga
  const bok = ((i % 3) - 1) * KOLUT_R * 0.45;
  staza.kolutovi.forEach((k, n, l) => {
    const a = l[Math.max(0, n - 1)];
    const b = l[Math.min(l.length - 1, n + 1)];
    const m = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    T.push({ x: k.x - ((b.z - a.z) / m) * bok, y: Math.max(0, tlo(k.x, k.z)) + k.h - 1.2 + ((i % 2) - 0.5) * 3, z: k.z + ((b.x - a.x) / m) * bok });
  });
  const toc = [];
  const doKoluta = [];
  let d = 0;
  const N = 14;
  for (let n = 0; n < T.length - 1; n++) {
    const [a, b, c, e] = [T[Math.max(0, n - 1)], T[n], T[n + 1], T[Math.min(T.length - 1, n + 2)]];
    for (let q = 0; q < N; q++) {
      const t = q / N;
      const p = { x: cr(a.x, b.x, c.x, e.x, t), y: cr(a.y, b.y, c.y, e.y, t), z: cr(a.z, b.z, c.z, e.z, t) };
      p.y = Math.max(p.y, n ? tlo(p.x, p.z) + 7 * Math.min(1, n - 1 + t) : y0);
      const z = toc[toc.length - 1];
      if (z) d += Math.hypot(p.x - z.x, p.z - z.z);
      toc.push({ ...p, d });
    }
    if (n >= 1) doKoluta.push(0); // popuni se ispod
  }
  const k = T[T.length - 1];
  d += Math.hypot(k.x - toc[toc.length - 1].x, k.z - toc[toc.length - 1].z);
  toc.push({ ...k, d });
  for (let n = 0; n < doKoluta.length; n++) doKoluta[n] = toc[(n + 2) * N].d;
  let zadnji = 0;
  return {
    duljina: d, doKoluta,
    na(put) {
      if (toc[zadnji].d > put) zadnji = 0;
      while (zadnji < toc.length - 2 && toc[zadnji + 1].d < put) zadnji++;
      const a = toc[zadnji];
      const b = toc[zadnji + 1];
      const f = Math.max(0, Math.min(1, (put - a.d) / (b.d - a.d || 1)));
      const c = toc[Math.min(toc.length - 1, zadnji + 2)];
      const r1 = Math.atan2(b.x - a.x, b.z - a.z);
      const r2 = c === b ? r1 : Math.atan2(c.x - b.x, c.z - b.z);
      const zavoj = Math.atan2(Math.sin(r2 - r1), Math.cos(r2 - r1));
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, ry: r1 + zavoj * f, zavoj };
    },
  };
}

// Bot leti točno po sredini kolutova i nikad ne griješi, pa je sporiji od aviona igrača. Među sobom se razlikuju
// do 12 %, da ih igrač jednog po jednog stiže.
const TEMPO_AVIONA = [0.7, 0.87, 1.05];
/** Kako bot leti utrku: najveća brzina i ubrzanje. */
export function botAviona(s, tezina, r) {
  return { v: AVION.krstari * uz(s.brzina, 0.26) * TEMPO_AVIONA[tezina in TEMPO_AVIONA ? tezina : 1] * (0.94 + r() * 0.12), a: AVION.ubrzaj * uz(s.ubrzanje, 0.4) };
}
/** Koliko je bot prešao t sekundi nakon starta. */
export function putBota(B, t) {
  if (t <= 0) return 0;
  const z = B.v / B.a;
  return t < z ? (B.a * t * t) / 2 : (B.v * z) / 2 + B.v * (t - z);
}
export const vrijemeBota = (B, duljina) => (duljina + (B.v * B.v) / (2 * B.a)) / B.v;

/** Poredak: tko je stigao, po vremenu; ostali po broju kolutova. rez = { id: { t, k } } */
export function poredakUtrke(rez) {
  return Object.entries(rez).sort(([, a], [, b]) => (a.t ?? 1e6) - (b.t ?? 1e6) || (b.k || 0) - (a.k || 0)).map(([id]) => id);
}
export const medaljaUtrke = (staza, t) => (t == null ? 0 : t <= staza.zlato ? 3 : t <= staza.srebro ? 2 : t <= staza.bronca ? 1 : 0);

// ------------------------------------------------------------------ zmajem na metu
export const KOLA = 3;
export const META_SPORT = METE_ZMAJA.find((m) => m.id === 'm_sport');
/** Odakle vitlo povuče i-tog natjecatelja. */
export const startZmaja = (i) => {
  const p = NA(-88 - i * 6, 2 + (i % 2) * 7);
  return { ...p, ry: Math.atan2(META_SPORT.x - p.x, META_SPORT.z - p.z) };
};
/** Bodovi za slijetanje d metara od sredine: 100 u samu sredinu, 0 od 25 m. Precizan pas zadnji korak napravi bliže sredini. */
export const bodoviSlijetanja = (d, preciznost = 0.5, sire = 1) => Math.max(0, Math.round(100 - Math.max(0, d / uz(preciznost) / sire - 0.6) * 4.1));
/** Sva slijetanja jednog bota: [{ x, z, d, b }]. */
export function letoviBota(s, tezina, r) {
  return Array.from({ length: KOLA }, () => {
    const d = Math.min(24, ([13, 7, 3.3][tezina] ?? 9 - 6.2 * umBota(tezina)) * Math.sqrt(-2 * Math.log(Math.max(0.02, r()))));
    const a = r() * Math.PI * 2;
    return { x: META_SPORT.x + Math.sin(a) * d, z: META_SPORT.z + Math.cos(a) * d, d, b: bodoviSlijetanja(d, s.preciznost) };
  });
}
/** Zbroj letova; uz pravilo „Zadnji let” treći vrijedi dvostruko. */
export const zbrojLetova = (l, varijanta = '') => l.reduce((a, b, i) => a + b * (varijanta === 'zadnji' && i === KOLA - 1 ? 2 : 1), 0);
/** Koliko su puta kolutovi veći: uz pomoć početniku i uz pravilo „Golemi kolutovi”. */
export const velicinaKoluta = (sire, varijanta = '') => (1 + (sire - 1) * 0.6) * (varijanta === 'golemi' ? 1.7 : 1);
export const KOLO_S = 16; // bot kreće u novi let svakih toliko sekundi
export const LET_S = 12.5; // i toliko leti
export const zvjezdiceZmaja = (b) => (b >= 255 ? 3 : b >= 195 ? 2 : b >= 100 ? 1 : 0);

// ------------------------------------------------------------------ zapisi za odabir sporta
export const AVIONI = {
  id: 'avioni', vozila: 'avion', name: 'Utrka aviona', icon: '✈️', prostor: 'aerodrom',
  opis: 'Poleti s piste i projuri kroz sve kolutove prije ostalih.',
  kako: ['Drži [Gas]: avion ubrza i poleti. [Kocnica] ga uspori pa oštrije skreće. Gore i dolje: [Nos].', 'Prati zlatni kolut. Trk ([Shift]) je turbo, a sam se puni.', 'Pobjeđuje tko prvi prođe zadnji kolut iznad piste.'],
  prijava: NA(10, 14),
  ekipe: 0, po: { min: 2, max: 6, zadano: 4 }, sam: true,
  staze: [{ id: 'krug', name: 'Krug oko igrališta', icon: '🏟️' }, { id: 'divljina', name: 'Preko brda i kanjona', icon: '🏔️', duljina: 1.4 }],
  statsi: { brzina: 3, okretnost: 2, ubrzanje: 1, izdrzljivost: 1 },
  manje: true, jed: 's',
};
export const ZMAJEVI = {
  id: 'zmajevi', vozila: 'zmaj', name: 'Zmajem na metu', icon: '🪁', prostor: 'aerodrom',
  opis: 'Vitlo te povuče uvis, a ti zmajem sleti što bliže sredini mete.',
  kako: ['[Gas] ubrzava, [Kocnica] usporava. Gore i dolje: [Nos].', 'Skok ([Skok]) je zamah krilima. Sleti u žuti krug!', 'Svatko ima tri leta. Sredina vrijedi 100 bodova.'],
  prijava: NA(-74, 15),
  ekipe: 0, po: { min: 2, max: 6, zadano: 4 }, sam: true,
  statsi: { preciznost: 2, okretnost: 2, izdrzljivost: 1, brzina: 1 },
  jed: 'bodova',
};
export const sjemeBota = (sjeme, i) => rng(sjeme + 7919 * (i + 1));
