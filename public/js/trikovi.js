// Trikovi na dasci: snowboard na Papuku i skateboard u parku imaju isti sustav.
// Čista pravila bez grafike (dijele ih igra i testovi s botom):
//  • pet poteza na tipkama 1–5, a smjer palice bira inačicu
//  • kombinacija: zbroj trikova × koliko ih je zaredom, isti trik svaki put vrijedi manje
//  • posebni potez kad se napuni mjerač, a pad odnosi cijelu kombinaciju
//  • osobine psa pomažu, ali nikad više od petine
import { uz } from './sport-logika.js';

const steg = (v, a, b) => Math.max(a, Math.min(b, v));

// tipka 1–5: što potez radi na snijegu i na betonu
export const POTEZI = {
  snijeg: [
    { n: 1, icon: '🌀', ime: 'Salto', kako: 'u zraku' },
    { n: 2, icon: '🐾', ime: 'Hvat', kako: 'drži u zraku' },
    { n: 3, icon: '🛤️', ime: 'Klizanje', kako: 'iznad ograde' },
    { n: 4, icon: '⚖️', ime: 'Balans', kako: 'na tlu, spaja trikove' },
    { n: 5, icon: '⭐', ime: 'Posebni', kako: 'u zraku, kad je mjerač pun' },
  ],
  beton: [
    { n: 1, icon: '🛹', ime: 'Okret daske', kako: 'u zraku' },
    { n: 2, icon: '🐾', ime: 'Hvat', kako: 'drži u zraku' },
    { n: 3, icon: '🛤️', ime: 'Klizanje', kako: 'iznad ograde' },
    { n: 4, icon: '⚖️', ime: 'Balans', kako: 'na tlu, spaja trikove' },
    { n: 5, icon: '⭐', ime: 'Posebni', kako: 'u zraku, kad je mjerač pun' },
  ],
};

// Inačice po smjeru: o = bez smjera, l = lijevo, d = desno, g = gore (naprijed), n = dolje (natrag).
// poza = kretnja psa (pokreti.js), traje = sekundi dok trik nije gotov (doskok prije toga je pad)
const HVATOVI = {
  o: { id: 'indy', ime: 'Indy', baza: 200, poza: 'dhindy' },
  l: { id: 'melon', ime: 'Melon', baza: 220, poza: 'dhmelon' },
  d: { id: 'stalefish', ime: 'Stalefish', baza: 260, poza: 'dhstale' },
  g: { id: 'nosegrab', ime: 'Nosegrab', baza: 240, poza: 'dhnos' },
  n: { id: 'method', ime: 'Method', baza: 280, poza: 'dhmethod' },
};
const KLIZANJA = {
  o: { id: 'pedeset', ime: '50-50', baza: 150, okret: 0, poza: 'dklizi' },
  l: { id: 'boardslide', ime: 'Boardslide', baza: 220, okret: Math.PI / 2, poza: 'dklizi' },
  d: { id: 'lipslide', ime: 'Lipslide', baza: 220, okret: -Math.PI / 2, poza: 'dklizi' },
  g: { id: 'nosegrind', ime: 'Nosegrind', baza: 260, okret: 0, poza: 'dnos' },
  n: { id: 'tailgrind', ime: '5-0', baza: 240, okret: 0, poza: 'dbalans' },
};
const POSEBNI = {
  o: { id: 'lovac', ime: 'Lovac na rep', baza: 1600, traje: 0.95, poza: 'dplovac' },
  l: { id: 'vihor', ime: 'Vihor', baza: 1900, traje: 1.05, poza: 'dpvihor' },
  d: { id: 'vihor', ime: 'Vihor', baza: 1900, traje: 1.05, poza: 'dpvihor' },
  g: { id: 'letecasapa', ime: 'Leteća šapa', baza: 1700, traje: 0.95, poza: 'dpsapa' },
  n: { id: 'dvostruki', ime: 'Dvostruki salto', baza: 2200, traje: 1.1, poza: 'dpdvostruki' },
};
export const TRIKOVI = {
  snijeg: {
    1: {
      o: { id: 'saltonatrag', ime: 'Salto natrag', baza: 400, traje: 0.72, poza: 'dsnatrag' },
      l: { id: 'corklijevo', ime: 'Cork lijevo', baza: 520, traje: 0.78, poza: 'dscorkl' },
      d: { id: 'corkdesno', ime: 'Cork desno', baza: 520, traje: 0.78, poza: 'dscorkd' },
      g: { id: 'saltonaprijed', ime: 'Salto naprijed', baza: 450, traje: 0.72, poza: 'dsnaprijed' },
      n: { id: 'bacva', ime: 'Bačva', baza: 480, traje: 0.72, poza: 'dsbacva' },
    },
    2: HVATOVI, 3: KLIZANJA, 5: POSEBNI,
  },
  beton: {
    1: {
      o: { id: 'kickflip', ime: 'Kickflip', baza: 200, traje: 0.42, poza: 'dfkick' },
      l: { id: 'heelflip', ime: 'Heelflip', baza: 220, traje: 0.42, poza: 'dfheel' },
      d: { id: 'shoveit', ime: 'Shove-it', baza: 180, traje: 0.38, poza: 'dfshove' },
      g: { id: 'impossible', ime: 'Impossible', baza: 320, traje: 0.5, poza: 'dfimp' },
      n: { id: 'triflip', ime: '360 flip', baza: 420, traje: 0.55, poza: 'dftri' },
    },
    2: HVATOVI, 3: KLIZANJA, 5: POSEBNI,
  },
};
export const BALANS = { id: 'balans', ime: 'Balans', baza: 100, poza: 'dbalans' };

/** Smjer palice ili tipki → inačica. ix desno, iz naprijed. */
export function smjer(ix, iz) {
  if (Math.hypot(ix || 0, iz || 0) < 0.4) return 'o';
  if (Math.abs(ix) >= Math.abs(iz)) return ix < 0 ? 'l' : 'd';
  return iz > 0 ? 'g' : 'n';
}

// ------------------------------------------------------------------ osobine psa
/** Raste brzo na početku, a poslije sve sporije: 0 kod početnika, blizu 1 kod psa na 50. razini. */
const udio = (a) => { const x = Math.max(0, (a || 0) - 4); return x / (x + 12); };
/** Što osobine daju na dasci. a = { snaga, spretnost, … }; sve ostaje unutar petine. */
export function statiDaske(a = {}) {
  return {
    skok: 1 + 0.12 * udio(a.snaga), // jači odraz, ali nikad previsok
    okret: 1 + 0.2 * udio(a.spretnost), // brža vrtnja u zraku
    brzina: 1 + 0.12 * udio(a.spretnost),
    balans: 1 - 0.35 * udio(a.izdrzljivost), // ograda i balans se manje njišu
    mjerac: 1 + 0.4 * udio(a.pamet), // posebni potez prije
    publika: 1 + 0.15 * udio(a.sarm), // publika voli šarmantnog psa
  };
}

/** Isto, ali iz zajedničkih statsa Sportskog svijeta (0 do 1, sport-logika.js). */
export function statiSporta(s = {}) {
  return { skok: uz(s.skok, 0.2), okret: uz(s.okretnost), brzina: uz(s.brzina, 0.2), balans: 2 - uz(s.izdrzljivost, 0.4), mjerac: uz(s.taktika, 0.4), publika: 1 };
}

// ------------------------------------------------------------------ bodovi
export const PONAVLJANJE = [1, 0.75, 0.5, 0.3, 0.2];
export const NAJVISE_X = 15;
export const MJERAC = 5000; // toliko bodova napuni posebni potez

export class Bodovi {
  constructor(stati = statiDaske()) {
    this.st = stati;
    this.ukupno = 0;
    this.najbolja = 0;
    this.puta = {}; // id → koliko je puta trik već spremljen ili započet
    this.mjerac = 0;
    this.trikova = 0;
    this.ocisti();
  }
  ocisti() {
    this.niz = []; // { id, ime, b }
    this.zbroj = 0;
  }
  get x() {
    return Math.min(NAJVISE_X, this.niz.length);
  }
  get vrijedi() {
    return Math.round(this.zbroj * this.x);
  }
  /** Novi trik u kombinaciji. Isti trik svaki put nosi manje. */
  dodaj(t, mnozi = 1) {
    const n = this.puta[t.id] || 0;
    this.puta[t.id] = n + 1;
    const b = Math.round(t.baza * mnozi * PONAVLJANJE[Math.min(n, PONAVLJANJE.length - 1)] * this.st.publika);
    const s = { id: t.id, ime: t.ime, b };
    this.niz.push(s);
    this.zbroj += b;
    this.trikova++;
    return s;
  }
  /** Bodovi koji kapaju dok traje klizanje, hvat ili balans. */
  kapaj(koliko) {
    if (!this.niz.length) return;
    this.zbroj += koliko * this.st.publika;
  }
  /** Bodovi izvan kombinacije (slova, bonusi). */
  bonus(b) {
    this.ukupno += b;
  }
  /** Čist kraj kombinacije: bodovi su spremljeni. */
  spremi() {
    const b = this.vrijedi;
    const niz = this.niz;
    this.ocisti();
    if (!niz.length) return null;
    this.ukupno += b;
    this.najbolja = Math.max(this.najbolja, b);
    this.mjerac = steg(this.mjerac + (b / MJERAC) * this.st.mjerac, 0, 1);
    return { b, niz };
  }
  /** Pad: kombinacija propada, mjerač se isprazni. */
  izgubi() {
    const b = this.vrijedi;
    this.ocisti();
    this.mjerac = 0;
    return b;
  }
  get spreman() {
    return this.mjerac >= 1;
  }
  potrosi() {
    this.mjerac = 0;
  }
}

/** Ime vrtnje: 180, 360, 540… */
export const imeVrtnje = (pola) => `${pola * 180}°`;

export const SLOVA = ['Š', 'A', 'P', 'A'];
export const BONUS_SLOVO = 250;
export const BONUS_RIJEC = 3000;
