// Čopori (stalne ekipe igrača na jednom serveru): brojke, uloge i pravila. Čiste funkcije i podaci,
// koriste ih igra, domaćin (copor-host.js) i testovi. Ne miješati s „pohodima čopora” (pohod*.js).
//
// Pravilo cijelog sustava: čopor daje mjesto, društvo i izgled, nikad snagu, XP ni bolji plijen.

import { DIJELOVI } from './gradnja-podaci.js';

export const OSNUJ = { razina: 5, kosti: 300 };
export const NAJVISE_COPORA = 8; // na jednom serveru
export const SLOBODNIH_OSTAJE = 12; // toliko gradilišta čopori uvijek ostave za prve domove
export const STENE_MS = 24 * 3600000; // novi član je prvi dan štene
export const STENE_DIJELOVA = 60;
export const NOVI_COPOR_MS = 3600000; // nakon izlaska toliko nema ulaska u drugi čopor
export const POZIV_MS = 60000;
export const MOLBI_NAJVISE = 20;
export const VODJA_ODSUTAN_MS = 14 * 86400000;
export const NAPUSTENO_MS = 60 * 86400000;

// ---------------------------------------------------------------- ime, znak i boja
// Ime se slaže iz ponuđenih riječi (na javnom serveru igraju i djeca, pa nema slobodnog teksta).
// Preko mreže idu samo brojevi, zato: nove riječi dodavati na kraj, stare ne micati.
export const PRIDJEVI = [
  { m: 'Hrabri', f: 'Hrabre' }, { m: 'Brzi', f: 'Brze' }, { m: 'Veseli', f: 'Vesele' }, { m: 'Savski', f: 'Savske' },
  { m: 'Šumski', f: 'Šumske' }, { m: 'Zlatni', f: 'Zlatne' }, { m: 'Srebrni', f: 'Srebrne' }, { m: 'Mjesečevi', f: 'Mjesečeve' },
  { m: 'Zvjezdani', f: 'Zvjezdane' }, { m: 'Olujni', f: 'Olujne' }, { m: 'Snježni', f: 'Snježne' }, { m: 'Posavski', f: 'Posavske' },
  { m: 'Tihi', f: 'Tihe' }, { m: 'Vječni', f: 'Vječne' }, { m: 'Mudri', f: 'Mudre' }, { m: 'Razigrani', f: 'Razigrane' },
];
export const IMENICE = [
  { ime: 'vukovi', r: 'm' }, { ime: 'šape', r: 'f' }, { ime: 'njuške', r: 'f' }, { ime: 'graditelji', r: 'm' },
  { ime: 'tragači', r: 'm' }, { ime: 'čuvari', r: 'm' }, { ime: 'lisice', r: 'f' }, { ime: 'medvjedi', r: 'm' },
  { ime: 'sokolovi', r: 'm' }, { ime: 'iskre', r: 'f' }, { ime: 'repovi', r: 'm' }, { ime: 'putnici', r: 'm' },
  { ime: 'krijesnice', r: 'f' }, { ime: 'majstori', r: 'm' }, { ime: 'vidre', r: 'f' }, { ime: 'ježevi', r: 'm' },
];
export const ZNAKOVI = ['🐺', '🐾', '🦴', '🌲', '🌙', '⭐', '🔥', '🌊', '🍀', '🦊', '🐻', '🦅', '🌻', '⚡', '🏔️', '👑'];
export const BOJE = ['#e0564a', '#e8973a', '#e8c93a', '#5fbf5a', '#3fb8a8', '#4f9be8', '#8a6be0', '#e06bb0', '#a5785a', '#dfe6ea'];
/** Znakovi i boje od ovog broja nadalje otvaraju se na 4. razini čopora. */
export const POSEBNO_OD = { znak: 12, boja: 8, razina: 4 };

const indeks = (n, l) => Number.isInteger(n) && n >= 0 && n < l.length;
export function valjanIzgled(o, razina = 1) {
  if (!o || !Array.isArray(o.ime) || o.ime.length !== 2) return false;
  if (!indeks(o.ime[0], PRIDJEVI) || !indeks(o.ime[1], IMENICE) || !indeks(o.znak, ZNAKOVI) || !indeks(o.boja, BOJE)) return false;
  return razina >= POSEBNO_OD.razina || (o.znak < POSEBNO_OD.znak && o.boja < POSEBNO_OD.boja);
}
export function imeCopora(ime) {
  const i = IMENICE[ime?.[1]] || IMENICE[0];
  return `${(PRIDJEVI[ime?.[0]] || PRIDJEVI[0])[i.r]} ${i.ime}`;
}

// ---------------------------------------------------------------- razine
export const RAZINE = [
  { xp: 0, clanova: 6, standova: 1, gradilista: 1 },
  { xp: 300, clanova: 8, standova: 2, gradilista: 1, siri: true },
  { xp: 900, clanova: 9, standova: 3, gradilista: 2, siri: true, spaja: true },
  { xp: 2000, clanova: 10, standova: 4, gradilista: 2, siri: true, spaja: true },
  { xp: 4000, clanova: 12, standova: 5, gradilista: 3, siri: true, spaja: true },
];
export function razinaCopora(xp = 0) {
  let r = 1;
  for (let i = 0; i < RAZINE.length; i++) if (xp >= RAZINE[i].xp) r = i + 1;
  return r;
}
export const pravaRazine = (xp) => RAZINE[razinaCopora(xp) - 1];
/** Doprinos čoporu; dnevna granica po članu, da se ne isplati igrati bez prestanka. */
export const XP = { dio: 1, prodaja: 5, okupljanje: 20, kostiZaBod: 20 };
export const XP_DAN = 60;

// ---------------------------------------------------------------- uloge i dozvole
export const ULOGE = {
  stene: { ime: 'Štene', icon: '🐶', red: 0 },
  clan: { ime: 'Član', icon: '🐕', red: 1 },
  cuvar: { ime: 'Čuvar', icon: '🛡️', red: 2 },
  vodja: { ime: 'Vođa', icon: '👑', red: 3 },
};
const TREBA = {
  gradi: 'stene',
  prodaje: 'clan',
  rusi_tude: 'cuvar',
  zemlja: 'cuvar',
  povijest: 'cuvar', // poništi i vrati starije stanje
  prima: 'cuvar',
  okuplja: 'cuvar',
  izbacuje: 'cuvar',
  siri: 'vodja',
  uloge: 'vodja',
  izgled: 'vodja',
};
/** Uloga člana sada: novi član je prvi dan štene. */
export function ulogaClana(cl, now = Date.now()) {
  if (!cl) return null;
  return cl.u === 'clan' && now - cl.od < STENE_MS ? 'stene' : cl.u;
}
export function smije(uloga, sto) {
  return !!ULOGE[uloga] && Object.hasOwn(TREBA, sto) && ULOGE[uloga].red >= ULOGE[TREBA[sto]].red;
}

// ---------------------------------------------------------------- blagajna: cijene u kostima
export const cijenaSirenja = (vec = 0) => 600 + 400 * vec; // vec = koliko je pojaseva čopor već dodao
export const CIJENA_SPAJANJA = 500;
export const cijenaGradilista = (ima = 0) => (ima === 0 ? 0 : ima === 1 ? 1500 : 3000);

// ---------------------------------------------------------------- što se gradi zajedno
/** Bez dijelova sa stanjem jednog psa (krevet, sanduk, farma) i njegovih osobnih ukrasa. */
export function dioZaCopor(id) {
  const d = Object.hasOwn(DIJELOVI, id) ? DIJELOVI[id] : null;
  return !!d && !d.dom && !d.krevet && !d.spremiste && !d.gredica && !d.zivotinja && !d.ukras && !d.rupa && !d.teren && !d.voda;
}

// ---------------------------------------------------------------- povijest gradnje
export const PONISTI_NAJVISE = 200; // radnji unatrag, jedna po jedna
export const SLIKA_MS = 4 * 3600000; // inačica gradilišta svaka četiri sata…
export const DAN_MS = 86400000;
export const SLIKA_DANA = 7; // …a starije od jednog dana po jedna dnevno, do sedam dana
export const POVRAT_MATERIJALA_MS = 600000;
/** Koje inačice ostaju: sve iz zadnjeg dana i najnovija iz svakog od prethodnih dana. */
export function prorijediSlike(slike, now = Date.now()) {
  const dani = new Set();
  return [...slike]
    .sort((a, b) => b.t - a.t)
    .filter((s) => {
      const star = now - s.t;
      if (star > SLIKA_DANA * DAN_MS) return false;
      if (star <= DAN_MS) return true;
      const d = Math.floor(star / DAN_MS);
      if (dani.has(d)) return false;
      dani.add(d);
      return true;
    })
    .sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- prodavaonica i okupljanje
export const IZLOZENO_PO_CLANU = 6;
export const IZLOZENO_PO_STANDU = 12;
export const IZLOZENO_MS = 7 * 86400000;
export const OKUP = { pasa: 3, doseg: 14, sekundi: 45, kosti: 30, vrijedi: 300000 };
