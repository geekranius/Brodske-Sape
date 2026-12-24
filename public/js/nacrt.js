// Nacrt prijave (report.js): ono što je igrač napisao ostaje na uređaju dok prijavu ne pošalje ili sam ne obriše,
// i kad se prozor zatvori, igra izađe iz mini igre ili se stranica ponovno učita.
const KLJUC = 'bs_prijava_nacrt';

/** kind, naslov, opis = obična prijava; greska, radio = kratki obrazac za poznatu grešku; ctx = podaci iz igre kad je pisanje počelo. */
export const prazanNacrt = () => ({ kind: 'bug', naslov: '', opis: '', greska: null, radio: '', bezPodataka: false, potpis: false, ctx: null });

const t = (v) => (typeof v === 'string' ? v : '');

export const imaTeksta = (n) => !!(n.naslov.trim() || n.opis.trim() || n.radio.trim());

export function ucitajNacrt(spremnik = globalThis.localStorage) {
  const n = prazanNacrt();
  try {
    const s = JSON.parse(spremnik.getItem(KLJUC) || 'null');
    if (!s || typeof s !== 'object') return n;
    if (s.greska && t(s.greska.poruka)) n.greska = s.greska;
    if (s.ctx && typeof s.ctx === 'object') n.ctx = s.ctx;
    return Object.assign(n, { kind: t(s.kind) || 'bug', naslov: t(s.naslov), opis: t(s.opis), radio: t(s.radio), bezPodataka: !!s.bezPodataka, potpis: !!s.potpis });
  } catch {
    return n;
  }
}

/** Prazan nacrt se ne pamti. Kad preglednik ne da spremati, nacrt živi samo dok je stranica otvorena. */
export function spremiNacrt(n, spremnik = globalThis.localStorage) {
  try {
    if (imaTeksta(n)) spremnik.setItem(KLJUC, JSON.stringify(n));
    else spremnik.removeItem(KLJUC);
  } catch { /* pun ili zabranjen spremnik */ }
}

/** Prelazak na drugi obrazac nosi tekst sa sobom, da igrač ne ostane pred praznim poljem. */
export function naGresku(n, greska) {
  if (!n.radio.trim()) {
    n.radio = [n.naslov, n.opis].filter((x) => x.trim()).join('\n');
    n.naslov = n.opis = '';
  }
  n.greska = greska;
}
export function naObicnu(n) {
  n.opis = [n.opis, n.radio].filter((x) => x.trim()).join('\n');
  n.radio = '';
  n.greska = null;
}
