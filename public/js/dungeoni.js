// Duboke tamnice: dugi nasumični dungeoni za jednog ili više pasa. Podaci i čista pravila
// (mjesta, bosovi, provjere vještina, nagrade, relikvije). Raspored i zagonetke su u pohod-logika.js.
// Ne uvozi content.js, pa ga smiju uvesti content.js, domaćin i testovi.
import { ATTR_IDS } from './fx.js';
import { KLASE } from './klase.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Mjesta. od = najmanja razina, min = najmanje pasa, tema = izgled (TEME u pohod-logika.js),
 * ulaz = { region, x, z, ry }: ry gleda prema psu koji dolazi. Id je u spremljenom napretku, ne mijenjaj ga.
 */
export const DUBOKE = {
  tvrdava: { id: 'tvrdava', ime: 'Podzemlje Tvrđave', icon: '🧱', tema: 'opeka', od: 5, min: 1, boja: 0xe0815a, kamen: 0x8a5a48,
    ulaz: { region: 'brod', x: -62, z: -59, ry: -Math.PI / 2 }, gdje: 'u dvorištu Tvrđave u Brodu',
    boss: 'Zapovjednik Bedem', opis: 'Hodnici ispod starih zidina. Zapovjednik Bedem još čuva vrata koja nitko ne traži.' },
  led: { id: 'led', ime: 'Ledene dubine', icon: '🧊', tema: 'led', od: 6, min: 1, boja: 0x8fdcff, kamen: 0x8fa6b4,
    ulaz: { region: 'divljina', x: 40, z: -242, ry: 0.37 }, gdje: 'na putu prema Snježnim vrhovima',
    boss: 'Kraljica Mećava', opis: 'Pod snijegom je dvorac od leda. Kraljici Mećavi je hladno jer je predugo sama.' },
  gljive: { id: 'gljive', ime: 'Korijenje svijeta', icon: '🌳', tema: 'korijen', od: 9, min: 1, boja: 0x9be06a, kamen: 0x5d5440,
    ulaz: { region: 'divljina', x: -314, z: 106, ry: 1.75 }, gdje: 'na rubu Gljivlje šume',
    boss: 'Stari Grmoslav', opis: 'Korijenje najstarijeg stabla čuva tajne. Stari Grmoslav ih nema kome ispričati.' },
  vrt: { id: 'vrt', ime: 'Vrt divova', icon: '🥕', tema: 'vrt', od: 13, min: 1, boja: 0xffc24a, kamen: 0x8a7a50,
    ulaz: { region: 'divljina', x: -338, z: 290, ry: 1.11 }, gdje: 'uz put kroz Cvjetna polja',
    boss: 'Div Krumpirko', opis: 'Ovdje si mali kao bubamara. Div Krumpirko traži nekoga tko će se igrati lovice.' },
  kristal: { id: 'kristal', ime: 'Kristalne dubine', icon: '💎', tema: 'kristal', od: 18, min: 1, boja: 0xb79bff, kamen: 0x6a5f90,
    ulaz: { region: 'divljina', x: 466, z: -458, ry: -2.36 }, gdje: 'na Kristalnoj visoravni',
    boss: 'Vuk Sjajko', opis: 'Svaki kristal pjeva svoju notu. Vuk Sjajko je zaboravio pjesmu.' },
  palaca: { id: 'palaca', ime: 'Zatrpana palača', icon: '🏛️', tema: 'mramor', od: 24, min: 2, boja: 0xffd76b, kamen: 0xb5a888,
    ulaz: { region: 'divljina', x: 374, z: 368, ry: -0.86 }, gdje: 'u Zlatnim dinama',
    boss: 'Car Zlatozub', opis: 'Palača pod pijeskom otvara se samo ekipi. Car Zlatozub ima sve osim prijatelja.' },
  oluja: { id: 'oluja', ime: 'Dvorac oluje', icon: '⛈️', tema: 'oblaci', od: 30, min: 2, boja: 0x9fc8ff, kamen: 0x9aa6c0,
    ulaz: { region: 'dilj', x: -46, z: 10, ry: 0 }, gdje: 'na Dilj gori, uz zapadnu stazu',
    boss: 'Gromovnik Tutnjko', opis: 'Portal vodi visoko iznad Dilja. Gromovnik Tutnjko grmi, a zapravo samo zove društvo.' },
};
export const DUBOKE_IDS = Object.keys(DUBOKE);
for (const D of Object.values(DUBOKE)) {
  const e = D.ulaz;
  e.r = 3.8;
  e.out = { x: e.x + Math.sin(e.ry) * 5, z: e.z + Math.cos(e.ry) * 5, ry: e.ry };
}

// ------------------------------------------------------------------ provjere vještina (kao u D&D-u)
// Na odmorištu je po jedna prepreka. Pas baci dvadesetostranu kocku i doda ono što zna; ostali psi mu pomažu.
// Neuspjeh ne zaustavlja put: samo ostane zatvorena dodatna škrinja.
export const PROVJERE = {
  snaga: [['🚪', 'Zaglavljena vrata', 'Teška vrata skrivaju još jednu škrinju. Treba ih odgurnuti.'], ['🪨', 'Kamen na poklopcu', 'Na škrinji leži kamen velik kao bačva.']],
  spretnost: [['🕳️', 'Uski prolaz', 'Škrinja je iza prolaza u koji stane samo okretan pas.'], ['🪵', 'Klimava greda', 'Do škrinje vodi greda koja se njiše.']],
  izdrzljivost: [['🌬️', 'Ledeni propuh', 'Do škrinje treba izdržati hladan vjetar.'], ['⛓️', 'Dugo uže', 'Škrinja visi na užetu. Treba vući dugo i bez stanke.']],
  njuh: [['👃', 'Skriveni miris', 'Negdje u zidu je škrinja. Može je naći samo dobra njuška.'], ['🌫️', 'Trag u prašini', 'Stari trag vodi do škrinje, ali je jako slab.']],
  pamet: [['📜', 'Stara zagonetka', 'Na škrinji piše: „Što ima vrat, a nema glavu?”'], ['🔢', 'Brava s kotačićima', 'Brava ima četiri kotačića. Treba pogoditi red.']],
  sarm: [['🦇', 'Preplašeni šišmiš', 'Mali šišmiš sjedi na škrinji i ne da se. Treba ga umiriti.'], ['🐭', 'Miš čuvar', 'Miš čuva ključ. Dat će ga samo nekome tko lijepo pita.']],
};

/** Koliko pas dodaje kocki: osobina prema onome što je za tu razinu uobičajeno, od −4 do +6. */
export const dodatakOsobine = (v, razina) => clamp(Math.round((v - (5 + 0.28 * razina)) / (1 + razina / 12)), -4, 6);
export const trebaProvjera = (izazov = 0) => 11 + Math.floor(izazov / 3);

/** pas = { at, kl, kl2, r }; pomoc = koliko drugih pasa je u sobi. */
export function provjera(pas, attr, { razina = 1, izazov = 0, pomoc = 0, rng = Math.random } = {}) {
  const d = 1 + Math.floor(rng() * 20);
  const o = dodatakOsobine(pas.at?.[ATTR_IDS.indexOf(attr)] ?? 5 + 0.28 * razina, razina);
  const kl = [pas.kl, pas.kl2].some((k) => KLASE[k]?.attr === attr) ? 2 + (pas.r || 1) : 0;
  const p = Math.min(3, pomoc) * 2;
  const treba = trebaProvjera(izazov);
  const z = d + o + kl + p;
  return { d, o, kl, p, z, treba, ok: d === 20 || (d !== 1 && z >= treba) ? 1 : 0 };
}
/** Šansa 0..1 za prikaz prije bacanja. */
export function sansaProvjere(pas, attr, o) {
  let n = 0;
  for (let i = 0; i < 20; i++) n += provjera(pas, attr, { ...o, rng: () => (i + 0.5) / 20 }).ok;
  return n / 20;
}

// ------------------------------------------------------------------ nagrade
/** Glavna nagrada na kraju. danas = koliko je dubokih tamnica pas danas već prošao. */
export function nagradaDuboke({ razina, izazov = 0, zvj = 1, n = 1, zlatne = 0, mijene = [], danas = 0 }) {
  const k = (1 + 0.12 * izazov) * (0.8 + 0.2 * zvj) * (1 + 0.06 * (clamp(n, 1, 6) - 1)) * (1 + 0.04 * zlatne) * (mijene.includes('zlato') ? 1.25 : 1) * (danas < 3 ? 1 : 0.4);
  return { bones: Math.round((260 + 22 * razina) * k), xp: Math.round((340 + 34 * razina) * k) };
}
/** Kosti iz škrinje na odmorištu; dodatna (iz provjere) vrijedi više. */
export const kostiSkrinje = (razina, dodatna = false) => Math.round((18 + 2.2 * razina) * (dodatna ? 1.6 : 1));
export const SKRINJA_DNEVNO = 9; // nakon toliko škrinja s odmorišta u danu nema više opreme, samo kosti

/** Relikvija iz bosove škrinje: prvi put sigurna, inače šansa raste s izazovom, a peti put bez nje opet sigurna. */
export const RELIKVIJA_JAMSTVO = 4;
export function sansaRelikvije({ prvi, izazov = 0, bez = 0, sreca = 0, danas = 0 }) {
  if (prvi) return 1;
  if (danas >= 3) return 0.08;
  if (bez >= RELIKVIJA_JAMSTVO) return 1;
  return Math.min(0.9, (0.3 + 0.03 * izazov) * (1 + sreca));
}
/** Rijetkost relikvije: legendarna, prije 10. razine epska, na visokim razinama i jača. */
export function rijetkostRelikvije(razina, izazov = 0, rng = Math.random) {
  if (razina < 10) return 'epic';
  const x = rng();
  if (razina >= 45 && x < 0.04 + 0.006 * izazov) return 'ancient';
  if (razina >= 30 && x < 0.15 + 0.015 * izazov) return 'mythic';
  return 'legendary';
}
export const RELIKVIJE = {
  tvrdava: ['rel_ope_ves', 'rel_ope_col'],
  led: ['rel_led_boo', 'rel_led_hat'],
  gljive: ['rel_kor_col', 'rel_kor_cha'],
  vrt: ['rel_vrt_ves', 'rel_vrt_gla'],
  kristal: ['rel_kri_gla', 'rel_kri_cha'],
  palaca: ['rel_mra_hat', 'rel_mra_col'],
  oluja: ['rel_obl_boo', 'rel_obl_cha'],
};

// ------------------------------------------------------------------ odmorište kao mjesto spremanja
export const TOCKA_MS = 24 * 3600 * 1000;
/** Provjeri zapis (iz napretka ili poruke). Krivo ili staro vrati null. */
export function cistaTocka(t, now = Date.now()) {
  if (!t || typeof t !== 'object' || !Object.hasOwn(DUBOKE, String(t.mjesto))) return null;
  const c = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  if (!c(t.seed, 0, 4294967295) || !c(t.razina, 1, 99) || !c(t.izazov, 0, 15) || !c(t.i, 1, 40)) return null;
  if (!(Number.isFinite(t.kad) && now - t.kad < TOCKA_MS && t.kad - now < 60000)) return null;
  return { mjesto: t.mjesto, seed: t.seed, razina: t.razina, izazov: t.izazov, i: t.i, kad: t.kad, v: clamp(Math.round(Number(t.v) || 0), 0, 7200000), g: clamp(Math.round(Number(t.g) || 0), 0, 999) };
}
