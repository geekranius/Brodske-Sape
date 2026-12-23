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
