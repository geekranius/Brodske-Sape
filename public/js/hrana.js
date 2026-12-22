// Hrana i poslastice: jedino mjesto na kojem se jelo troši, s donje trake i iz torbe.
// Ključ je tekst: 't:kolacic' (poslastica iz TREATS) ili 'r:kolac' (resurs Divljine).
// Energiju puni game.izdrzljivost: pojedi(kljuc) i opisHrane(kljuc) vraćaju tekst, npr. '+40 % energije'.
import { TREATS } from './content.js';
import { RESURSI } from './gradnja-podaci.js';
import { HRANA_RES } from './gradnja-logika.js';

export const RAZMAK_JELA = 1.2; // sekundi između dva zalogaja, da dvostruki dodir ne pojede dvije
export const POTVRDA_JELA = 5; // koliko dugo vrijedi upozorenje „nije ti potrebno”

const rastavi = (k) => [String(k).slice(0, 1), String(k).slice(2)];
/** Naziv i ikona jela, ili null za nepoznato. */
export function jelo(k) {
  const [v, id] = rastavi(k);
  const d = v === 't' ? TREATS[id] : v === 'r' && HRANA_RES.includes(id) ? RESURSI[id] : null;
  return d ? { k, id, icon: d.icon, ime: d.name.charAt(0).toUpperCase() + d.name.slice(1), poslastica: v === 't', opis: v === 't' ? d.desc : '' } : null;
}
export function koliko(game, k) {
  const [v, id] = rastavi(k);
  if (v === 't') return game.progress.inventory?.treats?.[id] || 0;
  return game.gradnja?.zal().res[id] || 0;
}
/** Koliko još traje učinak poslastice (0..1). */
export function ostatak(game, k, now = Date.now()) {
  const [v, id] = rastavi(k);
  const b = v === 't' && (game.progress.buffs || []).find((x) => x?.id === id && x.until > now);
  return b ? Math.min(1, (b.until - now) / (TREATS[id].duration * 1000 * (game.getStats?.().buff || 1))) : 0;
}
export function opisJela(game, k) {
  const j = jelo(k);
  return j ? [j.opis, game.izdrzljivost?.opisHrane?.(k)].filter(Boolean).join(' · ') : '';
}
/** Sve što pas sada može pojesti. Resurs se nudi samo ako nešto daje. */
export function popisJela(game) {
  const svi = [...Object.keys(TREATS).map((id) => `t:${id}`), ...HRANA_RES.map((id) => `r:${id}`)];
  return svi
    .map((k) => ({ ...jelo(k), n: koliko(game, k), opis: opisJela(game, k) }))
    .filter((j) => j.n > 0 && (j.poslastica || j.opis));
}
/** Bi li jelo sada propalo: energija je puna, a učinak iste poslastice tek je počeo. */
export function uzalud(game, k) {
  if (!jelo(k)) return false;
  const puna = game.izdrzljivost ? !!game.izdrzljivost.puna : true;
  return puna && (k[0] === 'r' || ostatak(game, k) > 0.5);
}

export class Hrana {
  constructor(game) {
    this.g = game;
    this.zadnje = -Infinity;
    this.upozoren = null;
  }
  /** Jedi s trake. Ako bi hrana propala, prvi dodir samo upozori, a drugi je ipak pojede. */
  sTrake(k) {
    const g = this.g;
    const j = jelo(k);
    const sad = performance.now() / 1000;
    if (!j || koliko(g, k) <= 0 || sad - this.zadnje < RAZMAK_JELA) return false;
    if (uzalud(g, k) && !(this.upozoren?.k === k && sad - this.upozoren.t < POTVRDA_JELA)) {
      this.upozoren = { k, t: sad };
      g.audio.ui?.();
      g.ui.toast({ icon: j.icon, title: 'Sačuvaj za kasnije?', text: `${j.ime} ti sada ne treba${j.poslastica ? ', učinak još traje' : ', energija je puna'}. Dodirni još jednom ako je ipak želiš pojesti.` });
      return false;
    }
    if (!j.poslastica && !opisJela(g, k)) return false;
    return this.pojedi(k);
  }
  pojedi(k) {
    const g = this.g;
    const j = jelo(k);
    if (!j || koliko(g, k) <= 0) return false;
    if (j.poslastica) g.consumeTreat(j.id, false);
    else {
      if (!g.gradnja.plati({ [j.id]: 1 })) return false;
      const text = g.izdrzljivost?.pojedi?.(k) || '';
      g.audio.success();
      g.ui.toast({ icon: j.icon, title: `${j.ime}: njam!`, text });
      g.gradnja.spremi();
    }
    this.zadnje = performance.now() / 1000;
    this.upozoren = null;
    return true;
  }
}
