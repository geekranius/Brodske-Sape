// Advent: poslastice koje se prodaju samo dok traju blagdani (štandovi: zagreb-sadrzaj.js i bozic.js) i
// rekviziti za slavlje. Samo podaci. advent: true = ne pojavljuju se u škrinjama, kod torbara ni u zemlji.
const t = (id, name, icon, desc, duration, stats) => ({ id, name, icon, desc, duration, stats, advent: true });
export const ADVENT_TREATS = Object.fromEntries([
  t('fritule', 'Fritule', '🍩', 'Brzina +8% (8 min)', 480, { speed: 1.08 }),
  t('germknedla', 'Germknedla', '🥟', 'XP +15% (15 min)', 900, { xp: 1.15 }),
  t('cokolada', 'Topla šalica juhice', '☕', 'Skok +12% (8 min)', 480, { jump: 1.12 }),
  t('medenjacic', 'Licitarski medenjačić', '🍪', 'Njuh +15% (8 min)', 480, { sniff: 1.15 }),
  t('kesteni', 'Pečeni kesteni', '🌰', 'Lavež +20% (8 min)', 480, { bark: 1.2 }),
  t('jabuka', 'Pečena jabuka', '🍎', 'Skok +10% (10 min)', 600, { jump: 1.1 }),
  t('strukli', 'Zagorski štrukli', '🥠', 'XP +12% (12 min)', 720, { xp: 1.12 }),
  t('orahnjaca', 'Blagdanska pita', '🥧', 'Njuh +12% (12 min)', 720, { sniff: 1.12 }),
  t('purica', 'Purica s mlincima', '🍗', 'Kosti +10% (12 min)', 720, { bones: 1.1 }),
  t('kiflice', 'Vanilin kiflice', '🌙', 'Brzina +6% (12 min)', 720, { speed: 1.06 }),
  t('kobasica', 'Kobasica s roštilja', '🌭', 'Lavež +25% (6 min)', 360, { bark: 1.25 }),
  t('psecikolac', 'Pseći kolačić zvjezdica', '⭐', 'Sve +6% (6 min)', 360, { speed: 1.06, jump: 1.06, sniff: 1.06, bark: 1.06, xp: 1.06 }),
].map((o) => [o.id, o]));
export const ADVENT_IDS = Object.keys(ADVENT_TREATS);

// ------------------------------------------------------------------ rekviziti za doček
// Trajni su: jednom dobiveni ili kupljeni, koriste se koliko god puta. Nijedan ne puca.
export const REKVIZITI = {
  stapic: { ime: 'Svjetleći štapić', icon: '🪄', opis: 'pas ga nosi u zubima, a za njim ostaje svjetlosni trag', traje: 45 },
  mjehurici: { ime: 'Mjehurići od sapunice', icon: '🫧', opis: 'oko psa se dižu šareni mjehurići', traje: 9 },
  trake: { ime: 'Papirnate trake', icon: '🎊', opis: 'tiho padaju s neba u svim bojama', traje: 5 },
  truba: { ime: 'Vesela trubica', icon: '🎺', opis: 'kratka vesela fanfara', traje: 3 },
  srce: { ime: 'Leteća licitarska srca', icon: '💝', opis: 'srca kruže oko psa', traje: 8 },
};
export const POKLON_DOCEKA = ['stapic', 'mjehurici', 'trake', 'truba'];
/** Stanje rekvizita u napretku: samo poznati. */
export const cistiRekviziti = (l) => [...new Set((Array.isArray(l) ? l : []).filter((id) => Object.hasOwn(REKVIZITI, id)))];
