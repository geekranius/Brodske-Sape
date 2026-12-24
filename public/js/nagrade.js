import { TRAINING } from './content.js';

// Pravila za nagrade koje se mogu ponavljati, na jednom mjestu, da jedna igra ne vrijedi peterostruko
// više od druge. Čiste funkcije (bez DOM-a i Three.js).

// Sport, mini igre, golf, revanši i Zimske igre: prvih nekoliko pobjeda na dan u svakoj igri nosi punu
// nagradu, a poslije trećinu. Igrati se može koliko god hoćeš, samo se jedna igra ne isplati vrtjeti u krug.
export const PUNIH_NA_DAN = 3;
export const POSLIJE = 0.35;

export const danasnjiDan = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Zabilježi pobjedu u igri `id` i vrati udio nagrade (1 ili POSLIJE). */
export function udioZaDanas(progress, id, dan = danasnjiDan()) {
  let s = progress.igreDanas;
  if (!s || s.dan !== dan || !s.n) s = progress.igreDanas = { dan, n: {} };
  s.n[id] = (s.n[id] || 0) + 1;
  return s.n[id] <= PUNIH_NA_DAN ? 1 : POSLIJE;
}

/** Kratka napomena uz nagradu kad je manja (prazno dok je puna). */
export const napomenaUdjela = (udio) => (udio < 1 ? ' Danas si ovdje već puno {osvojio|osvojila}, pa je nagrada manja. Sutra je opet puna!' : '');

// Dnevni zadaci, ponovljene tamnice i XP iz sportova, mini igara i događanja rastu s razinom psa: na 1. razini su kao prije, na 26. dvostruki,
// na 50. gotovo trostruki. Bez toga dnevni zadatak na visokoj razini ne pomakne ni jedan posto.
export const rastSRazinom = (razina) => 1 + (Math.min(50, Math.max(1, razina)) - 1) * 0.04;

/** Najveći popust u trgovini. Trgovina otkupljuje najviše za 56 % cijene, pa kupnja i prodaja nikad ne donose dobit. */
export const POPUST_NAJVISE = 0.4;

/** Koliko kostiju vrijedi jedna kost s poda: cijeli dio bonusa sigurno, a ostatak kao šansa za još jednu. */
export function kostiZaKost(bonus, rnd = Math.random) {
  const b = Math.max(1, bonus || 1);
  return Math.floor(b) + (rnd() < b % 1 ? 1 : 0);
}

/** Trening kod Borisa; stats.trainingRuns već broji i ovaj trening. */
export function nagradaTreninga(progress, razina, stats) {
  const udio = udioZaDanas(progress, 'trening');
  const { bones, xp, skillPoint } = TRAINING.reward;
  return {
    bones: Math.round(bones * udio * stats.bones),
    xp: Math.round(xp * udio * rastSRazinom(razina) * stats.xp),
    bod: (progress.stats?.trainingRuns || 0) <= TRAINING.bodova ? skillPoint : 0,
    udio,
  };
}
