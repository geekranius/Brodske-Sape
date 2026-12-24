// Pravila za opremu s razinama: uvjeti nošenja, snaga predmeta, provjera zapisa za slanje, cijene u kovačnici.
// Čiste funkcije (bez DOM-a i Three.js): koriste ih igra, server (hostcore.js) i testovi.

import { ITEMS, LEVELS } from './content.js';
import { razinaIzXp } from './napredak-podaci.js';
import { AFFIXES, RUNES, parseGem, socketCount, UPG_RULES, SOCKET_RULES } from './zanat.js';
import { fxAttrs } from './fx.js';
import {
  RIJETKOSTI, RIJ_REDOM, UTORI, MAX_RAZINA, redRijetkosti, jeNaden, izId, rastaviId, slozi, brojId, noviPredmet, razinaPlijena, bacajRijetkost, IZVORI, kompletiNaPsu,
} from './oprema-podaci.js';

export function defaultOprema() {
  return {
    slobodno: null, // zaslužena i stara oprema: nosi se bez obzira na razinu (null = još nije popisana)
    zak: [], // zaključani predmeti
    auto: '', // automatski rastavi do ove rijetkosti
    bezR: 0, bezL: 0, // predmeta za redom bez rijetkog / legendarnog
    n: {}, // koliko je čega nađeno
    dan: '', danas: {}, // dnevni broj po izvoru
    ponuda: null, // Cicina dnevna ponuda
  };
}

/** Dopuni stari napredak. Sve što je pas imao prije razina smije nositi i dalje. */
export function popraviOpremu(o, equipment = []) {
  const x = { ...defaultOprema(), ...(o && typeof o === 'object' ? o : {}) };
  for (const k of ['zak']) if (!Array.isArray(x[k])) x[k] = [];
  for (const k of ['n', 'danas']) if (!x[k] || typeof x[k] !== 'object') x[k] = {};
  if (!Array.isArray(x.slobodno)) x.slobodno = [...equipment];
  return x;
}

// ---------------------------------------------------------------- RAZINA I UVJETI
const RAZINA_KATALOGA = { common: 1, rare: 6, epic: 12, legendary: 22 };
export const jeZasluzen = (id) => !jeNaden(id) && !!ITEMS[id] && !ITEMS[id].price && !ITEMS[id].crafted;

/** Razina predmeta. Za opremu iz kataloga računa se iz rijetkosti i cijene. */
export function razinaPredmeta(id) {
  const it = ITEMS[id];
  if (!it) return 1;
  if (it.lvl) return it.lvl;
  const r = it.rarity || 'common';
  if (r === 'common') return it.price >= 240 ? 4 : it.price >= 200 ? 3 : it.price >= 160 ? 2 : 1;
  return RAZINA_KATALOGA[r] || 1;
}

export const brojQuestova = (progress) => Object.values(progress?.quests || {}).filter((q) => q?.status === 'done').length;

/** Uvjeti predmeta za tog psa: [{ tekst, ok }] */
export function uvjeti(id, progress) {
  const it = ITEMS[id];
  if (!it) return [];
  if (progress?.oprema?.slobodno?.includes(id)) return [{ tekst: 'Tvoj pas je ovo zaslužio: nosi se odmah.', ok: true, slobodno: true }];
  const lvl = razinaPredmeta(id);
  const moja = razinaIzXp(LEVELS, progress?.xp || 0);
  const out = [{ tekst: `Razina ${lvl}${moja < lvl ? ` (tvoj pas je ${moja}.)` : ''}`, ok: moja >= lvl }];
  const q = it.naden ? RIJETKOSTI[it.rarity].questova || 0 : 0;
  if (q) {
    const n = brojQuestova(progress);
    out.push({ tekst: `${q} riješenih questova${n < q ? ` (imaš ${n})` : ''}`, ok: n >= q });
  }
  return out;
}
export function smijeNositi(id, progress) {
  const u = uvjeti(id, progress);
  if (!u.length) return { ok: false, razlozi: ['Nepoznat predmet'] };
  const razlozi = u.filter((x) => !x.ok).map((x) => x.tekst);
  return { ok: !razlozi.length, razlozi };
}

// ---------------------------------------------------------------- SNAGA PREDMETA
// Jedan broj za brzu usporedbu (kao „item power”): koliko svaki postotak vrijedi psu.
const TEZINA_STATA = { speed: 260, jump: 170, sniff: 110, energija: 110, reveal: 2, swim: 70, bark: 60, xp: 200, bones: 170, dig: 80, see: 60, herd: 70, buff: 70, luck: 260, pow: 170, cdr: 260, pack: 90 };
const fxSnaga = (fx) => {
  let n = 0;
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'flags') n += v.length * 10;
    else if (k === 'bag') n += v * 3;
    else if (TEZINA_STATA[k]) n += v * TEZINA_STATA[k];
  }
  for (const v of Object.values(fxAttrs(fx))) n += v * 7;
  return n;
};
export function snagaPredmeta(id) {
  const it = ITEMS[id];
  if (!it) return 0;
  const st = {};
  for (const [k, v] of Object.entries(it.stats || {})) st[k] = k === 'bag' ? v : v - 1;
  let n = fxSnaga({ ...st, attrs: it.attrs || {}, flags: it.flags || [] });
  for (const fx of it.fx || []) n += fxSnaga(fx);
  return Math.max(1, Math.round(n));
}

// ---------------------------------------------------------------- STARENJE OPREME
// Predmet pun učinak daje psu do šest razina iznad svoje, a zatim 3 % manje po razini (najmanje 30 %).
// Posebne sposobnosti (zastavice), mjesta u torbi, dragulji, rune i začaravanje ne slabe nikad.
// `snagaPredmeta(id)` namjerno ne ovisi o psu: to je vrijednost predmeta samog po sebi.
export const STARENJE = { mirno: 6, poRazini: 0.03, najmanje: 0.3 };
/** Razina predmeta zajedno s onim što je podignuto u kovačnici (itemMods.r, samo oprema iz kataloga). */
export const razinaSada = (id, m) => Math.max(razinaPredmeta(id), jeNaden(id) ? 0 : m?.r || 0);
/** Koliki dio snage predmet daje psu te razine: 0,3–1. */
export function ucinakRazine(id, m, razina) {
  const vise = razina - razinaSada(id, m) - STARENJE.mirno;
  return vise <= 0 ? 1 : Math.max(STARENJE.najmanje, 1 - vise * STARENJE.poRazini);
}
/** Isti učinci oslabljeni na dio f. */
export function oslabi(fx, f) {
  if (f >= 1) return fx;
  const out = {};
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'attrs') out.attrs = Object.fromEntries(Object.entries(v).map(([a, n]) => [a, Math.round(n * f)]));
    else out[k] = k === 'bag' || typeof v !== 'number' ? v : v * f;
  }
  return out;
}

// ---------------------------------------------------------------- UČINCI OPREME (uz stats/attrs/flags)
/** ucinak(id) = dio snage predmeta (ucinakRazine). Komplet slabi koliko i njegov najstariji dio. */
export function opremaFx(equipped = {}, ucinak = () => 1) {
  const out = [];
  for (const id of Object.values(equipped)) for (const fx of ITEMS[id]?.fx || []) out.push(oslabi(fx, ucinak(id)));
  for (const k of kompletiNaPsu(equipped)) {
    const f = Math.min(...Object.values(equipped).filter((id) => ITEMS[id]?.komplet === k.komplet.id).map(ucinak));
    out.push(...k.fx.map((fx) => oslabi(fx, Number.isFinite(f) ? f : 1)));
  }
  return out;
}

// ---------------------------------------------------------------- ZAPIS ZA SLANJE
const cijeli = (v, max) => (Number.isInteger(v) && v >= 0 && v <= max ? v : null);

export function jeVezan(o) {
  const id = typeof o === 'string' ? o : o?.id;
  return !!ITEMS[id]?.vezano || (typeof o === 'object' && !!o?.v);
}

/** Provjeri predmet koji dolazi izvana: { id, m, v }. Izmišljen ili prejak vrati null. */
export function cistiPredmet(o) {
  if (!o || typeof o !== 'object' || typeof o.id !== 'string') return null;
  const it = ITEMS[o.id];
  if (!it || typeof it !== 'object' || it.id !== o.id || !it.slot) return null;
  const src = o.m == null ? {} : o.m;
  if (typeof src !== 'object' || Array.isArray(src)) return null;
  const m = {};
  if (src.x != null) {
    const x = cijeli(src.x, SOCKET_RULES.maxExtra + 1);
    if (x == null) return null;
    if (x) m.x = x;
  }
  if (src.u != null) {
    const u = cijeli(src.u, UPG_RULES.max + 2);
    if (u == null) return null;
    if (u) m.u = u;
  }
  if (src.r != null) {
    const r = cijeli(src.r, MAX_RAZINA);
    if (r == null) return null;
    if (r && !jeNaden(o.id)) m.r = r;
  }
  if (src.a != null) {
    if (typeof src.a !== 'string' || !Object.hasOwn(AFFIXES, src.a)) return null;
    m.a = src.a;
  }
  if (src.s != null) {
    if (!Array.isArray(src.s) || src.s.length > socketCount(o.id, m, { socketMax: 1 })) return null;
    const s = [];
    for (const v of src.s) {
      if (v == null) s.push(null);
      else if (typeof v === 'string' && ((v.startsWith('g:') && parseGem(v.slice(2))) || (v.startsWith('r:') && Object.hasOwn(RUNES, v.slice(2))))) s.push(v);
      else return null;
    }
    if (s.some(Boolean)) m.s = s;
  }
  const out = { id: o.id, m };
  if (o.v) out.v = 1;
  return out;
}

/** Isti predmet s novim jedinstvenim brojem (kad primatelj već ima baš taj id). */
export function noviBroj(id, rng = Math.random) {
  const r = rastaviId(id);
  return r ? slozi({ ...r, br: brojId(rng) }) : id;
}

// ---------------------------------------------------------------- PLIJEN
/** Baci plijen iz izvora. Mijenja brojače u `o` (progress.oprema). Vrati id ili null. */
export function baciPlijen(o, izvor, { razina, luck = 0, equipped = {}, dan = '', min = null, rng = Math.random } = {}) {
  const I = IZVORI[izvor];
  if (!I) return null;
  if (o.dan !== dan) {
    o.dan = dan;
    o.danas = {};
  }
  const n = (o.danas[izvor] = (o.danas[izvor] || 0) + 1);
  const p = I.dan && n > I.dan ? I.p / 3 : I.p;
  if (rng() >= p) return null;
  let rarity = bacajRijetkost(izvor, razina, { luck, bezR: o.bezR, bezL: o.bezL, rng });
  if (min && redRijetkosti(rarity) < redRijetkosti(min)) rarity = min;
  const red = redRijetkosti(rarity);
  o.bezR = red >= 3 ? 0 : o.bezR + 1;
  // prije 10. razine legendarni još ne postoje, pa ni jamstvo ne broji
  o.bezL = red >= 5 ? 0 : razina >= RIJETKOSTI.legendary.odRazine ? o.bezL + 1 : 0;
  o.n[rarity] = (o.n[rarity] || 0) + 1;
  return noviPredmet({ razina: razinaPlijena(razina, rng), rarity, slot: pametanUtor(equipped, rng), rng });
}

/** Najjači predmet koji pas ima po utoru (na sebi ili u torbi), za pametan plijen. */
export function najboljePoUtoru(progress) {
  const out = {};
  for (const id of [...(progress.inventory?.equipment || []), ...Object.values(progress.equipped || {})]) {
    const slot = ITEMS[id]?.slot;
    if (slot && (!out[slot] || snagaPredmeta(id) > snagaPredmeta(out[slot]))) out[slot] = id;
  }
  return out;
}

/**
 * Što iz torbe je jače od onoga što pas nosi: { utor: id }. Samo ono što smije nositi.
 * Ne dira dijelove kompleta koji već radi ni stvari u koje je igrač ulagao (dragulji, rune, kovačnica).
 */
export function jaceIzTorbe(progress, razina = 1) {
  const mods = progress.itemMods || {};
  const vrijedi = (id) => snagaPredmeta(id) * ucinakRazine(id, mods[id], razina);
  const uKompletu = new Set(kompletiNaPsu(progress.equipped || {}).map((k) => k.komplet.id));
  const out = {};
  for (const id of progress.inventory?.equipment || []) {
    const slot = ITEMS[id]?.slot;
    if (!UTORI.includes(slot)) continue;
    const na = progress.equipped?.[slot];
    if (na && (na === id || Object.keys(mods[na] || {}).length || uKompletu.has(ITEMS[na]?.komplet))) continue;
    const prije = out[slot] || na;
    if ((!prije || vrijedi(id) > vrijedi(prije)) && smijeNositi(id, progress).ok) out[slot] = id;
  }
  return out;
}

/** Pametan plijen: u pola slučajeva cilja utor za koji pas ima najslabiju opremu (ili nikakvu). */
export function pametanUtor(equipped, rng = Math.random) {
  if (rng() < 0.5) return null;
  const s = UTORI.map((slot) => ({ slot, s: equipped[slot] ? snagaPredmeta(equipped[slot]) : 0 }));
  const min = Math.min(...s.map((x) => x.s));
  const naj = s.filter((x) => x.s === min);
  return naj[Math.floor(rng() * naj.length)].slot;
}

// ---------------------------------------------------------------- SPREMNIK
export const SPREMNIK = 60; // nađeni predmeti ne zauzimaju torbu, imaju svoj spremnik

/** Koje nađene predmete smije rastaviti „počisti”: do rijetkosti, ne na psu i ne zaključane. */
export function zaCiscenje(progress, doRijetkosti) {
  const max = redRijetkosti(doRijetkosti);
  const na = new Set(Object.values(progress.equipped || {}));
  return (progress.inventory?.equipment || []).filter((id) => {
    const it = jeNaden(id) ? izId(id) : null;
    return it && redRijetkosti(it.rarity) <= max && !na.has(id) && !progress.oprema.zak.includes(id) && !progress.itemMods?.[id];
  });
}

// ---------------------------------------------------------------- KOVAČNICA: CIJENE
const RM = { trash: 0.5, common: 0.7, uncommon: 1, rare: 1.4, epic: 2, legendary: 3, mythic: 4.5, ancient: 6 };
export function cijenaPrekivanja(id) {
  const it = izId(id);
  const k = RM[it.rarity];
  return { mats: { kristal: Math.ceil(k), ...(k >= 3 ? { zvjezdana: 1 } : {}) }, bones: Math.round((25 + it.lvl * 2) * k) };
}
export function cijenaRazine(id, razina) {
  const it = izId(id);
  const k = RM[it.rarity];
  const d = Math.max(1, Math.min(50, razina) - it.lvl);
  return { mats: { metal: Math.ceil(k + d / 5), ...(k >= 2 ? { kristal: Math.ceil((k + d / 5) / 2) } : {}), ...(k >= 4 ? { zvjezdana: 1 } : {}) }, bones: Math.round((20 + d * 10) * k) };
}
/** Podizanje opreme iz kataloga (nema svoj zapis razine, pa `od` dolazi izvana). */
export function cijenaRazineKataloga(id, od, razina) {
  const k = RM[ITEMS[id]?.rarity || 'common'];
  const d = Math.max(1, Math.min(MAX_RAZINA, razina) - od);
  return { mats: { metal: Math.ceil(k + d / 5), ...(k >= 2 ? { kristal: Math.ceil((k + d / 5) / 2) } : {}) }, bones: Math.round((20 + d * 10) * k) };
}
export function cijenaSpajanja(rarity) {
  const k = RM[rarity];
  return { mats: { metal: Math.ceil(k), ...(k >= 1.4 ? { kristal: Math.ceil(k) } : {}), ...(k >= 2 ? { zvjezdana: 1 } : {}) }, bones: Math.round(60 * k) };
}
export const cijenaKovanja = (razina) => ({ mats: { koza: 3, vlakna: 3, metal: 2 + Math.floor(razina / 15) }, bones: 60 + razina * 6 });

export { RIJ_REDOM };
