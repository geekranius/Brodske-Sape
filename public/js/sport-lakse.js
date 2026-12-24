// Koliko igra pomaže igraču i kako botovi popuste. Bez Three.js, za igru, domaćina i testove.
// Pomoć dobiva samo čovjek, nikad bot. Lako mora moći dobiti dijete koje igra prvi put (tests/sport-lakse.test.mjs),
// srednje uvježban igrač, a teško ostaje izazov.
//   tempo    koliko koraka u sekundi treba za punu brzinu u trčanju i zaletu
//   sire     koliko su puta šira zelena polja i prozori za udarac
//   ista     ista šapa dvaput zaredom vrijedi kao korak
//   crta     na crti se pas odrazi (ili baci) sam, pa nema prijestupa
//   kut      koliko se brzo puni mjera kuta
//   ravna    u skoku u vodu tijelo se samo ispravi kad pustiš salto
const POMOC = [
  { tempo: 3, sire: 1.7, ista: true, crta: true, kut: 0.55, ravna: 1 },
  { tempo: 4, sire: 1.3, ista: false, crta: true, kut: 0.75, ravna: 0.6 },
  { tempo: 4.6, sire: 1, ista: false, crta: false, kut: 1, ravna: 0 },
];
export const BEZ_POMOCI = { tempo: 5, sire: 1, ista: false, crta: false, kut: 1, ravna: 0 };
/** Pomoć za postavke igre. Trening i igra protiv ljudi su kao srednje: svima isto. */
export const pomocZa = (p) => POMOC[p?.nacin === 'botovi' ? p.tezina ?? 1 : 1] || POMOC[1];

/** Koliko bot misli kad mu je ekipa `vodi` pogodaka ispred: tko bježi, popusti; na teškom ne popušta. */
export const popusti = (um, tezina, vodi, korak = 2) => (tezina >= 2 || vodi <= 0 ? um : um * (1 - Math.min(0.7, (vodi / korak) * 0.3)));

/** Težina koju prozor sam predloži: prvi put lako. Stari zapisi (bez `d`) s pobjedom idu na srednje. */
export const predloziTezinu = (st) => (Number.isInteger(st?.d) ? Math.max(0, Math.min(2, st.d)) : st?.w ? 1 : 0);
/**
 * Zapiši ishod igre protiv botova i odredi iduću težinu: dvije pobjede zaredom su korak gore, dva poraza zaredom
 * korak dolje. niz = pobjeda (+) ili poraza (−) zaredom. Vraća 1, -1 ili 0: kamo se težina pomaknula.
 */
export function zapisiTezinu(st, tezina, pobjeda) {
  const niz = st.niz || 0;
  st.niz = pobjeda ? Math.max(0, niz) + 1 : Math.min(0, niz) - 1;
  const korak = st.niz >= 2 && tezina < 2 ? 1 : st.niz <= -2 && tezina > 0 ? -1 : 0;
  st.d = tezina + korak;
  if (korak) st.niz = 0;
  return korak;
}
