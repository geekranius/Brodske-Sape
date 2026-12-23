// Klase pasa u pohodima i tamnicama (kao uloge u D&D-u): svaka klasa stoji na jednoj osobini i pomaže
// CIJELOJ ekipi. Ista klasa se ne zbraja, pa je šarolik čopor najjači.
// Čista logika: koriste je domaćin (pohod-logika.js), igra i testovi.
import { ATTR_IDS } from './fx.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const KLASE = {
  cuvar: { id: 'cuvar', ime: 'Čuvar', icon: '🛡️', attr: 'snaga', boja: '#ff9d6b', opis: 'Jak kao medvjed. Gura teret za dvoje, a ekipa kod čuvara tamnice ima srce više.' },
  skakac: { id: 'skakac', ime: 'Skakač', icon: '🤸', attr: 'spretnost', boja: '#7fd0ff', opis: 'Brz i okretan. Mostovi i zavjese ostaju dulje, a za ples i krugove ima više vremena.' },
  planinar: { id: 'planinar', ime: 'Planinar', icon: '🏔️', attr: 'izdrzljivost', boja: '#8fe08a', opis: 'Nikad se ne umori. Ploče i svjetlo treba držati kraće, a kamen ne klizi natrag.' },
  tragac: { id: 'tragac', ime: 'Tragač', icon: '👃', attr: 'njuh', boja: '#ffd76b', opis: 'Nanjuši svašta. Put se vidi češće i dulje, a rijetke stvari su češće za cijelu ekipu.' },
  mudrac: { id: 'mudrac', ime: 'Mudrac', icon: '🦉', attr: 'pamet', boja: '#c9a4ff', opis: 'Zna svaku zagonetku. Ima više vremena za zvona, a prva pogreška u svakoj sobi se ne broji.' },
  srce: { id: 'srce', ime: 'Srce čopora', icon: '💖', attr: 'sarm', boja: '#ff9ec4', opis: 'Svakoga razveseli. Čuvar tamnice se prije nasmije i ne rastuži se tako lako.' },
};
export const KLASE_IDS = Object.keys(KLASE);

// Rang klase raste s brojem prijeđenih pohoda u toj klasi, i svaki rang malo pojača pomoć.
export const RANGOVI = [0, 2, 6, 14, 30];
export const RANG_MAX = RANGOVI.length;
export const rangKlase = (n = 0) => RANGOVI.filter((x) => (n || 0) >= x).length;
export const doRanga = (n = 0) => (rangKlase(n) >= RANG_MAX ? 0 : RANGOVI[rangKlase(n)] - (n || 0));

/** Klasa koja psu najbolje leži: ona s najvećom osobinom. osobine = { snaga: 5, … } */
export function klasaZa(osobine = {}) {
  let naj = KLASE.cuvar;
  for (const k of Object.values(KLASE)) if ((osobine[k.attr] || 0) > (osobine[naj.attr] || 0)) naj = k;
  return naj.id;
}

/** Što igrač šalje domaćinu o svom psu; krivo i izmišljeno se odbaci. at = osobine redom kao ATTR_IDS. */
export function cistiLik(o) {
  const kl = Object.hasOwn(KLASE, String(o?.kl)) ? o.kl : 'cuvar';
  const r = Number.isInteger(o?.r) ? clamp(o.r, 1, RANG_MAX) : 1;
  const at = ATTR_IDS.map((_, i) => clamp(Math.round(Number(o?.at?.[i]) || 3), 1, 60));
  return { kl, r, at };
}

/** Najbolji rang po klasi u ekipi: { cuvar: 2, srce: 1 }. lik = { kl, kl2?, r } */
export function klaseEkipe(psi) {
  const out = {};
  for (const p of psi) for (const k of [p?.kl, p?.kl2]) if (k) out[k] = Math.max(out[k] || 0, p.r || 1); // neki pomoćnici znaju dvije klase
  return out;
}

/** Pravila pohoda (parametri u pohod-logika.js) s pomoći klasa koje su u ekipi. */
export function sKlasama(P, tim) {
  const Q = { ...P };
  const r = (id) => tim[id] || 0;
  if (r('cuvar')) Q.srca = P.srca + (r('cuvar') >= 4 ? 2 : 1);
  if (r('skakac')) {
    Q.popust = P.popust + 0.5 + 0.15 * r('skakac');
    Q.ples = P.ples * (1.1 + 0.04 * r('skakac'));
    Q.krug = P.krug * (1.1 + 0.04 * r('skakac'));
  }
  if (r('planinar')) {
    Q.drzi = P.drzi * (0.8 - 0.05 * r('planinar'));
    Q.klizi = 0;
  }
  if (r('tragac')) {
    Q.savjet = P.savjet * (0.7 - 0.05 * r('tragac'));
    Q.svijetli = 1 + 0.3 * r('tragac'); // sekundi dulje svijetli put
  }
  if (r('mudrac')) {
    Q.prozor = P.prozor * (1.2 + 0.06 * r('mudrac'));
    Q.oprost = 1;
  }
  if (r('srce')) {
    Q.radost = 1.15 + 0.05 * r('srce');
    Q.pad = 0.7 + 0.05 * r('srce'); // koliko radosti ostane kad ponestane srca (inače pola)
  }
  return Q;
}

/** Sreća za plijen koju ekipi donosi tragač. */
export const srecaKlasa = (tim) => (tim.tragac ? 0.15 + 0.05 * tim.tragac : 0);
