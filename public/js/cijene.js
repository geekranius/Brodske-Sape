// Procjena cijene u kostima za prodavaonice čopora. Čiste funkcije (bez DOM-a i Three.js):
// istu cijenu izračunaju igra i domaćin, pa nitko ne može poslati izmišljenu.
//
// Cijena opreme = rijetkost i razina (itemValue) × kvaliteta dodataka + snaga predmeta
//               + ono što je netko u predmet uložio (ojačanje, utor, dragulji, rune, začaranost).
import { ITEMS } from './content.js';
import { itemValue, sellPrice, upgradeCost, parseGem, runewordOf, RUNES, SOCKET_COST, ENCHANT_COST } from './zanat.js';
import { snagaPredmeta } from './oprema-logika.js';
import { cistiStavku } from './razmjena-podaci.js';
import { RESURSI } from './gradnja-podaci.js';

/** Prodavač bira samo jedno od ovoga. */
export const PONUDE = {
  jeftino: { ime: 'Jeftinije', k: 0.8 },
  posteno: { ime: 'Pošteno', k: 1 },
  skuplje: { ime: 'Skuplje', k: 1.2 },
};
/** Dio cijene koji ide u blagajnu čopora na čijem je gradilištu štand. */
export const UDIO_BLAGAJNE = 0.05;

const PO_SNAZI = 3; // kostiju po bodu snage
const ULOZENO = 0.75; // ojačanje i začaranost vrijede tri četvrtine onoga što su koštali
const RUNSKA_RIJEC = 180;
// Trgovina bez cjenkanja plaća najviše 1,6 × sellPrice (stablo zanata), pa i najjeftinija ponuda (0,8)
// mora biti iznad toga. Inače bi se kupovalo na štandu i prodavalo trgovini za dobit.
const NA_KOMADE = 2.2;
const RES_VRIJEDI = { kristal: 25, sipka: 14, ruda: 9, staklo: 9, krhotina: 8, kolac: 12 }; // ostalo: izrađeno 5, s tla 3

const radnja = (c) => ULOZENO * (c.bones + Object.entries(c.mats).reduce((s, [k, n]) => s + n * sellPrice('mat', k), 0));
const okruglo = (v) => Math.max(1, v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10);

/** Od čega se sastoji cijena predmeta: [{ ime, kosti }]. Zbroj je poštena cijena prije zaokruživanja. */
export function racunOpreme(id, m = {}) {
  const it = ITEMS[id];
  if (!it) return [];
  const out = [];
  const dodaj = (ime, kosti) => kosti >= 1 && out.push({ ime, kosti: Math.round(kosti) });
  const d = it.dodaci || [];
  const kvaliteta = d.length ? 0.85 + 0.3 * (d.reduce((s, x) => s + x.q, 0) / d.length / 35) : 1;
  dodaj('Rijetkost i razina', itemValue(id));
  if (kvaliteta !== 1) {
    const razlika = Math.round(itemValue(id) * (kvaliteta - 1));
    if (razlika) out.push({ ime: 'Kvaliteta dodataka', kosti: razlika });
  }
  dodaj('Snaga', snagaPredmeta(id) * PO_SNAZI);
  let ojacanje = 0;
  for (let u = 0; u < (m?.u || 0); u++) ojacanje += radnja(upgradeCost(u));
  dodaj('Ojačanje', ojacanje);
  dodaj('Dodatni utor', (m?.x || 0) * radnja(SOCKET_COST));
  let dragulji = 0;
  let rune = 0;
  for (const v of m?.s || []) {
    if (v?.startsWith('g:')) dragulji += sellPrice('gem', v.slice(2)) * (parseGem(v.slice(2)) ? 1.5 : 0);
    else if (v?.startsWith('r:') && RUNES[v.slice(2)]) rune += sellPrice('rune', v.slice(2)) * 1.5;
  }
  dodaj('Dragulji', dragulji);
  dodaj('Rune', rune);
  if (runewordOf(id, m || {}, { socketMax: 1 })) dodaj('Runska riječ', RUNSKA_RIJEC);
  if (m?.a) dodaj('Začaranost', radnja(ENCHANT_COST));
  return out;
}

/** Poštena cijena jednog komada, ili 0 ako se to ne može prodati. */
export function procijeni(k, id, m = null) {
  const s = cistiStavku({ k, id, n: 1, ...(m ? { m } : {}) });
  if (!s || s.k === 'kosti' || s.k === 'piece') return 0;
  if (s.k === 'item') return okruglo(racunOpreme(s.id, s.m).reduce((a, x) => a + x.kosti, 0));
  if (s.k === 'res') return RES_VRIJEDI[s.id] || (RESURSI[s.id].mat ? 5 : 3);
  return okruglo(sellPrice(s.k, s.id) * NA_KOMADE);
}

/** Cijena cijele stavke uz odabranu ponudu ('jeftino' | 'posteno' | 'skuplje'), ili 0. */
export function cijenaStavke(s, ponuda = 'posteno') {
  if (!s || !Object.hasOwn(PONUDE, ponuda)) return 0;
  const jedan = procijeni(s.k, s.id, s.m || null);
  return jedan ? Math.max(1, Math.ceil(jedan * s.n * PONUDE[ponuda].k - 1e-9)) : 0;
}

/** Koliko od prodaje dobije prodavač, a koliko blagajna čopora. */
export function podijeli(cijena) {
  const blagajna = Math.floor(cijena * UDIO_BLAGAJNE);
  return { prodavac: cijena - blagajna, blagajna };
}
