import { JEZIK } from './jezik.js';

// „Čitaj mi”: tekst naglas pročita glas samog uređaja (speechSynthesis), za djecu koja
// još ne čitaju. Koristi se samo glas koji radi na uređaju: neki preglednici imaju i mrežne
// glasove, a oni bi svaku rečenicu poslali svom poslužitelju. Bez glasa na jeziku igre se ne čita,
// jer bi engleski glas hrvatski tekst izgovorio nerazumljivo.

const NAS_JEZIK = new RegExp(`^${JEZIK}([-_]|$)`, 'i');
const NAJDULJE = 180; // Chrome dugačak tekst prekine nakon petnaestak sekundi, pa se čita dio po dio
const TISINA = 5000; // glas koji se u tom roku ne javi, ne radi

/** 'ima', 'mreza' (glas našeg jezika samo preko interneta) ili 'nema'. */
export function stanjeGlasa(glasovi) {
  const nasi = (glasovi || []).filter((v) => NAS_JEZIK.test(v.lang || ''));
  return nasi.some((v) => v.localService) ? 'ima' : nasi.length ? 'mreza' : 'nema';
}

export function odaberiGlas(glasovi) {
  const nasi = (glasovi || []).filter((v) => v.localService && NAS_JEZIK.test(v.lang || ''));
  return nasi.find((v) => v.default) || nasi.find((v) => /enhanced|premium|poboljšan/i.test(v.name || '')) || nasi[0] || null;
}

// znakovi koji u uputi stoje umjesto riječi
const GUMBI = { '🐾': 'radnja', '👃': 'njuh', '📣': 'laj', '🏃': 'trk', '🐢': 'šuljaj', '🗺': 'karta', '🎒': 'torba', '⚡': 'munja', '☰': 'izbornik', '⤒': 'skok', '🎭': 'pokreti' };
const ZNAK = Object.keys(GUMBI).join('|');

/** Tekst s ekrana → ono što glas treba izgovoriti: bez sličica, s riječima umjesto znakova. */
export function tekstZaCitanje(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\uFE0F/g, '')
    .replace(new RegExp(`\\((${ZNAK})\\)`, 'gu'), (_, z) => `(gumb ${GUMBI[z]})`)
    .replace(new RegExp(`(gumb)\\s+(${ZNAK})(\\s+\\p{L}+)?`, 'giu'), (_, g, z, r) => `${g} ${GUMBI[z]}${r && r.trim().toLowerCase() !== GUMBI[z] ? r : ''}`)
    .replace(/❓/g, ' upitnik ')
    .replace(/❗/g, ' uskličnik ')
    .replace(/\+?(\d+)\s*🦴/gu, '$1 kostiju')
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u200D\u20E3▶▸▲▼◀☰⤒✓✔]/gu, ' ')
    .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 od $2')
    .replace(/(\d)\s*%/g, '$1 posto')
    .replace(/(\d)\s*m(?![\p{L}\d])/gu, '$1 metara')
    .replace(/(\d)\s*s(?![\p{L}\d])/gu, '$1 sekundi')
    .replace(/(^|[\s(])\+(?=\d)/g, '$1plus ')
    .replace(/\bXP\b/g, 'bodova iskustva')
    .replace(/[„”“"«»*_[\]]/g, '')
    .replace(/\s*[·•|→]\s*/g, ', ')
    .replace(/\s+[–—-]\s+/g, ', ')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?:;)])/g, '$1')
    .replace(/([,.])(?:\s*,)+/g, '$1')
    .replace(/^[\s,.]+/, '')
    .trim();
}

/** Razlomi na rečenice, a predugu rečenicu na zarezu ili razmaku. */
export function naKomade(tekst, najdulje = NAJDULJE) {
  const out = [];
  for (const r of String(tekst || '').match(/[^.!?…]+[.!?…]*\s*/g) || []) {
    let o = r.trim();
    while (o.length > najdulje) {
      const kraj = o.slice(0, najdulje);
      const i = Math.max(kraj.lastIndexOf(', ') + 1, 0) || kraj.lastIndexOf(' ') || najdulje;
      out.push(o.slice(0, i > 0 ? i : najdulje).trim());
      o = o.slice(i > 0 ? i : najdulje).trim();
    }
    if (/[\p{L}\d]/u.test(o)) out.push(o);
  }
  return out;
}

export class Citac {
  constructor(sinteza, Izgovor) {
    this.s = sinteza || null;
    this.Izgovor = Izgovor;
    this.sad = null; // { izvor, red } dok čita
    this.neuspjeha = 0;
    this.slusaci = new Set();
    this.s?.addEventListener?.('voiceschanged', () => this.javi());
  }

  get stanje() {
    if (!this.s || !this.Izgovor || this.neuspjeha >= 2) return 'nema';
    return stanjeGlasa(this.s.getVoices());
  }
  get ima() {
    return this.stanje === 'ima';
  }
  get cita() {
    return !!this.sad;
  }

  /** fn se pozove kad se promijeni popis glasova ili kad čitanje krene i stane. */
  naPromjenu(fn) {
    this.slusaci.add(fn);
    return () => this.slusaci.delete(fn);
  }
  javi() {
    for (const f of this.slusaci) f(this);
  }

  /** Pročitaj; prekida ono što se čitalo. Vrati false ako uređaj ne može čitati na jeziku igre. */
  citaj(text, { izvor = '', visina = 1, brzina = 0.95, glasnoca = 1 } = {}) {
    this.stani();
    const komadi = naKomade(tekstZaCitanje(text));
    const glas = this.ima && odaberiGlas(this.s.getVoices());
    if (!glas || !komadi.length) return false;
    const sad = { izvor, red: [] };
    sad.red = komadi.map((k, i) => {
      const u = new this.Izgovor(k);
      Object.assign(u, { voice: glas, lang: glas.lang.replace('_', '-'), pitch: visina, rate: brzina, volume: glasnoca });
      u.onstart = () => {
        clearTimeout(sad.cuvar);
        this.neuspjeha = 0;
      };
      u.onend = () => i === komadi.length - 1 && this.sad === sad && this.zavrsi();
      u.onerror = (e) => {
        if (this.sad !== sad) return;
        // prekid nije kvar, a prije prvog dodira preglednik ne smije govoriti
        this.stani();
        if (!/^(canceled|interrupted|not-allowed)$/.test(e?.error || '')) this.zakazi();
      };
      return u;
    });
    this.sad = sad;
    sad.cuvar = setTimeout(() => {
      if (this.sad !== sad) return;
      this.stani();
      this.zakazi();
    }, TISINA);
    for (const u of sad.red) this.s.speak(u);
    this.javi();
    return true;
  }

  /** Glas s popisa se nije javio (npr. nije do kraja skinut); nakon dva puta se više ne nudi. */
  zakazi() {
    this.neuspjeha++;
    this.onKvar?.();
    this.javi();
  }

  zavrsi() {
    clearTimeout(this.sad?.cuvar);
    this.sad = null;
    this.javi();
  }

  /** Utihni; uz `izvor` samo ako se čita baš to. */
  stani(izvor) {
    if (!this.sad || (izvor && this.sad.izvor !== izvor)) return;
    this.zavrsi();
    this.s.cancel();
  }

  /** iPhone dopušta govor tek nakon što je jednom krenuo iz dodira: tihi prazan izgovor. */
  otkljucaj() {
    if (this.otkljucan || !this.ima) return;
    this.otkljucan = true;
    if (this.cita) return;
    const u = new this.Izgovor(' ');
    u.volume = 0;
    this.s.speak(u);
  }
}

const g = globalThis;
export const citac = new Citac(g.speechSynthesis, g.SpeechSynthesisUtterance);
g.document?.addEventListener?.('visibilitychange', () => g.document.hidden && citac.stani());
