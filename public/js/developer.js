// Developerski lik ima dva načina (izbor u lobbyju, devpanel.js):
//  • 'max': pas sa svime na maksimumu (svi questovi, sve regije, najviša razina, sva oprema,
//    cijelo stablo vještina i zanata, Divljina…), za obilazak i provjeru svijeta bez igranja;
//  • 'moj': pas s kojim igrač stvarno prolazi igru, s pravim napretkom koji se sprema kao i inače.
// U oba načina prijave grešaka nemaju ograničenje broja (ključ provjerava Worker).
//
// - Otključava se šifrom u lobbyju (gumb 🛠️ dolje u kartici). U kodu je samo sažetak šifre,
//   ne i sama šifra. Novu šifru: `node scripts/dev-sifra.mjs "nova šifra"` i zamijeni SOL i PROVJERA u dev-provjera.js.
// - Napredak na maksimumu nosi `dev: true` i po tome se prepoznaje svugdje u igri. On se NE sprema na
//   račun ni na server: ide samo u localStorage ovog uređaja (bs_dev_napredak_<pas>). Pravi napredak
//   psa na računu ostaje netaknut.
// - Svaki ulazak na maksimumu ponovno digne sve na maksimum, pa i novi sadržaj (novi questovi, predmeti…)
//   bude odmah otključan.
import {
  ALL_QUESTS, ALL_NPCS, ACHIEVEMENTS, LEVELS, ITEMS, TREATS, ATTRS, ATTR_RULES, EQUIP_SLOTS, BAG, SPORTS,
  COLLECTIONS, TAMNICE_FLAGS, MEDALS, CHALLENGES, DOG_BY_ID,
  ZONES, POLOJ_ZONES, RAMARIN_ZONES, VINOGORJE_ZONES, KATAKOMBE_ZONES, LABIRINT_ZONES,
  LOZNICA_ZONES, MARSONIJA_ZONES, JELAS_ZONES, LEDENA_ZONES, DVT_ZONES,
} from './content.js';
import { DILJ_ZONES } from './dilj-sadrzaj.js';
import { PAPUK_ZONES } from './papuk-sadrzaj.js';
import { PREDVORJE_ZONES } from './pohod-sadrzaj.js';
import { GJ_ZONES } from './gajna-sadrzaj.js';
import { ST_ZONES } from './stribor-sadrzaj.js';
import { BS_ZONES } from './basne-sadrzaj.js';
import { ZG_ZONES } from './zagreb-sadrzaj.js';
import { DV_ZONES } from './divljina-sadrzaj.js';
import { TRZNICE_IDS, UGLED, KOLICA } from './trznice-sadrzaj.js';
import { TREE_NODES, DOG_HOME, startNode } from './stablo.js';
import { MOCI, MAJSTORSTVA, popraviPut } from './napredak-podaci.js';
import { MATERIALS, GEMS, GEM_TIERS, RUNES, CRAFT_TREE, ZANAT_LEVELS, UPG_RULES, gemKey } from './zanat.js';
import { RES_IDS, SAPICE, SAPICE_IDS, VJESTINE, GRADITELJ_XP, NACRTI } from './gradnja-podaci.js';
import { popraviStanje, kapacitetTorbe } from './gradnja-logika.js';
import { jeKljucDevelopera, kljucIzSifre } from './dev-provjera.js';

const LS_KLJUC = 'bs_dev';
const LS_NACIN = 'bs_dev_nacin';
const LS_NAPREDAK = 'bs_dev_napredak_';

function lsGet(k) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function lsSet(k, v) {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* privatni način rada: vrijedi do zatvaranja kartice */
  }
}

let kljuc = (() => {
  const k = lsGet(LS_KLJUC);
  return jeKljucDevelopera(k) ? k : null;
})();
let nacin = lsGet(LS_NACIN) === 'moj' ? 'moj' : 'max';
let pas = null; // pas s kojim je developer ušao u igru (za spremanje u localStorage)

/** Je li developerski lik otključan na ovom uređaju (u bilo kojem načinu). */
export const devAktivan = () => !!kljuc;
/** Ulazi li pas u igru sa svime na maksimumu. */
export const devMax = () => !!kljuc && nacin === 'max';
export const devNacin = () => nacin;
/** Ključ koji ide uz prijavu greške, da je Worker primi bez ograničenja broja. */
export const devKljuc = () => kljuc || undefined;

export function devPostaviNacin(n) {
  nacin = n === 'moj' ? 'moj' : 'max';
  lsSet(LS_NACIN, nacin);
}

/** Upiši šifru: true ako je točna (i dev lik je uključen na ovom uređaju). */
export function devOtkljucaj(sifra) {
  const k = kljucIzSifre(sifra);
  if (!jeKljucDevelopera(k)) return false;
  lsSet(LS_KLJUC, k);
  kljuc = k;
  return true;
}

export function devIskljuci() {
  lsSet(LS_KLJUC, null);
  kljuc = null;
  pas = null;
}

/** Spremi napredak dev lika samo na ovaj uređaj (nikad na račun ni server). */
export function devSpremi(data) {
  if (!pas || !data) return;
  try {
    lsSet(LS_NAPREDAK + pas, JSON.stringify(data));
  } catch {
    /* prevelik ili pun localStorage: dev napredak se samo ne pamti */
  }
}

/** Napredak dev lika za ovog psa: zadnji spremljeni (mjesto, gradnja…) digne se opet na maksimum. */
export function devUlaz(dogId) {
  pas = dogId;
  let stari = null;
  try {
    stari = JSON.parse(lsGet(LS_NAPREDAK + dogId) || 'null');
  } catch {
    stari = null;
  }
  return maksimalniNapredak(dogId, stari);
}

// ---------------------------------------------------------------- sve na maksimum
const SVE_ZONE = [
  ZONES, POLOJ_ZONES, RAMARIN_ZONES, VINOGORJE_ZONES, KATAKOMBE_ZONES, LABIRINT_ZONES,
  LOZNICA_ZONES, MARSONIJA_ZONES, JELAS_ZONES, LEDENA_ZONES, ...Object.values(DVT_ZONES), DILJ_ZONES, PAPUK_ZONES, DV_ZONES, PREDVORJE_ZONES, GJ_ZONES, ST_ZONES, BS_ZONES, ZG_ZONES,
];

// zastavice koje se postavljaju u kodu, a ne u podacima questova
const ZASTAVICE_U_KODU = [
  'ship', 'visitedPoloj', 'visitedRamarin', 'ramarinUnlocked', 'visitedVinogorje', 'visitedDilj', 'visitedPapuk',
  'visitedDivljina', 'visitedSklonista', 'visitedGajna', 'visitedStribor', 'visitedBasne', 'visitedZagreb', 'trainingDone', 'mrvicaFound', 'mrvicaHome', 'mrvicaPet',
  'kat_usao', 'kat_d1', 'kat_d3', 'kat_izbocina', 'kat_kanal', 'kat_skrinja',
  'lab_usao', 'lab_g1', 'lab_g2', 'lab_klip', 'lab_kroz', 'papuk_zicara', 'dilj_skrinja', 'zi_medalja', 'zi_sudjelovao',
  'dt_prva', 'dt_tri', 'dt_kljuc', 'sk_upoznao', 'sk_nahranio', 'sk_ohrabrio', 'sk_setao', 'sk_loptao', 'sk_srce',
  'zb_prvak',
  'poh_predvorje', 'poh_ekipa', 'poh_tamnica', 'poh_oblaci', 'poh_vrt', 'poh_izazov3', 'poh_zvjezdice',
];
// zastavice koje znače „već je iskorišteno” ili jednokratnu poruku: dev lik ih ne dobiva
const NE_ZASTAVICE = new Set(['treeRefund', 'treeRespecUsed', 'craftRespecUsed', 'attrRespecUsed']);

/** Sve zastavice koje igra zna (iz questova, likova i koda). */
export function sveZastavice() {
  const out = new Set(ZASTAVICE_U_KODU);
  for (const f of Object.values(TAMNICE_FLAGS)) out.add(f);
  for (const q of ALL_QUESTS) {
    if (q.setFlag) out.add(q.setFlag);
    for (const f of q.require?.anyFlag || []) out.add(f);
    for (const s of q.steps || []) {
      if (s.setFlag) out.add(s.setFlag);
      if (s.flag) out.add(s.flag);
      for (const o of s.opcije || []) if (o.setFlag) out.add(o.setFlag);
    }
  }
  for (const n of ALL_NPCS) {
    if (n.requiresFlag) out.add(n.requiresFlag);
    if (n.travelFlag) out.add(n.travelFlag);
  }
  // izazovi (bronca/srebro/zlato) i Zimske igre (medalje 0–2)
  for (const id of Object.keys(CHALLENGES)) for (const m of MEDALS) out.add(`iz_${id}_${m.id}`);
  for (const f of [...out]) {
    const z = /^zs_(.+)_\d$/.exec(f);
    if (z) for (let m = 0; m < MEDALS.length; m++) out.add(`zs_${z[1]}_${m}`);
  }
  for (const f of NE_ZASTAVICE) out.delete(f);
  return [...out];
}

import { RIJ_REDOM, UTORI, jeNaden, noviPredmet } from './oprema-podaci.js';
const RANG = { common: 0, rare: 1, epic: 2, legendary: 3 };

export function maksimalniNapredak(dogId, stari = null) {
  const p = stari && typeof stari === 'object' ? JSON.parse(JSON.stringify(stari)) : {};
  p.dev = true;

  // questovi: svi gotovi
  p.quests = {};
  for (const q of ALL_QUESTS) p.quests[q.id] = { status: 'done', step: (q.steps || []).length, collected: {}, talked: [] };
  p.selectedQuest = null;

  p.flags = { ...(p.flags || {}) };
  for (const f of sveZastavice()) p.flags[f] = true;
  for (const f of NE_ZASTAVICE) delete p.flags[f];

  p.visited = [...new Set([...(p.visited || []), ...SVE_ZONE.flat().map((z) => z.id)])];
  p.achievements = ACHIEVEMENTS.map((a) => a.id);

  // razina, kosti, bodovi
  p.xp = Math.max(p.xp || 0, LEVELS[LEVELS.length - 1].xp);
  p.levelsSeen = LEVELS.length;
  // tržnice: najviši ugled svugdje i najveća kolica
  p.trznica = { ...(p.trznica || {}), kolica: KOLICA.cijene.length, ugled: Object.fromEntries(TRZNICE_IDS.map((r) => [r, UGLED[UGLED.length - 1].od])) };
  // sve moći na najvišem rangu, sve nagrade preuzete (moći na traci ostaju kako ih je lik složio)
  const put = (p.put = popraviPut(p.put));
  put.moci = Object.fromEntries(MOCI.map((m) => [m.id, 3]));
  put.traka = put.traka.map((id, i) => id || MOCI.map((m) => m.id).filter((x) => !put.traka.includes(x))[i]);
  put.uzeto = LEVELS.map((_, i) => i + 1).slice(1);
  put.maj = Object.fromEntries(MAJSTORSTVA.map((m) => [m.id, m.p.length]));
  p.bones = Math.max(p.bones || 0, 999999);
  p.skillPoints = 0;
  p.skills = {};
  p.attrPoints = 0;
  const base = DOG_BY_ID[dogId]?.attrs || {};
  p.attrs = Object.fromEntries(ATTRS.map((a) => [a.id, Math.max(0, ATTR_RULES.max - (base[a.id] || 3))]));

  // oprema: sve, a na psu najbolja po utoru, nadograđena do kraja
  const inv = (p.inventory = { equipment: [], treats: {}, spare: {}, pieces: {}, mats: {}, gems: {}, runes: {}, ...(p.inventory || {}) });
  const nadeno = (inv.equipment || []).filter(jeNaden);
  // po jedan nađeni predmet svake rijetkosti, da se sve može isprobati
  if (!nadeno.length) RIJ_REDOM.forEach((rarity, i) => nadeno.push(noviPredmet({ razina: 50, rarity, slot: UTORI[i % UTORI.length] })));
  inv.equipment = [...Object.keys(ITEMS), ...nadeno];
  inv.treats = Object.fromEntries(Object.keys(TREATS).map((id) => [id, 99]));
  inv.mats = Object.fromEntries(Object.keys(MATERIALS).map((id) => [id, 999]));
  inv.gems = Object.fromEntries(Object.keys(GEMS).map((g) => [gemKey(g, GEM_TIERS.length), 20]));
  inv.runes = Object.fromEntries(Object.keys(RUNES).map((r) => [r, 20]));
  p.equipped = {};
  for (const s of EQUIP_SLOTS) {
    const best = Object.values(ITEMS)
      .filter((it) => it.slot === s.id)
      .sort((a, b) => (RANG[b.rarity] || 0) - (RANG[a.rarity] || 0) || (b.price || 0) - (a.price || 0))[0];
    if (best) p.equipped[s.id] = best.id;
  }
  p.itemMods = { ...(p.itemMods || {}) };
  for (const id of Object.values(p.equipped)) p.itemMods[id] = { ...(p.itemMods[id] || {}), u: UPG_RULES.max, r: 50 };
  p.bagUpgrades = BAG.prices.length;
  p.buffs = [];

  // stablo vještina: svi čvorovi (duša samo vlastitog psa), stablo zanata: sve
  const dusa = DOG_HOME[dogId] ? dogId : 'moj';
  const start = startNode(dogId);
  p.tree = { n: Object.keys(TREE_NODES).filter((id) => id !== start && (TREE_NODES[id].kind !== 'soul' || TREE_NODES[id].dog === dusa)) };
  p.zanat = { xp: ZANAT_LEVELS[ZANAT_LEVELS.length - 1], n: Object.keys(CRAFT_TREE.nodes).filter((id) => id !== 'stol') };

  // zbirke, sportovi, ljubimica
  p.collections = Object.fromEntries(COLLECTIONS.map((c) => [c.id, c.items.map((i) => i.id)]));
  p.collectionsDone = COLLECTIONS.map((c) => c.id);
  p.sports = { ...Object.fromEntries(Object.keys(SPORTS).map((id) => [id, 1])), ...(p.sports || {}) };
  p.petOff = false;
  p.lost = null;

  // Divljina: najviši graditelj, sve vještine, sve šapice, puna torba resursa
  const dv = popraviStanje(p.divljina);
  dv.xp = Math.max(dv.xp, GRADITELJ_XP[GRADITELJ_XP.length - 1]);
  dv.vj = Object.fromEntries(VJESTINE.map((v) => [v.id, v.max]));
  dv.nacrti = Object.fromEntries(Object.keys(NACRTI).map((id) => [id, true]));
  dv.imaSapice = Object.fromEntries(SAPICE_IDS.map((id) => [id, true]));
  dv.sapice = 'kristal';
  dv.sapiceTr = Object.fromEntries(SAPICE_IDS.filter((id) => Number.isFinite(SAPICE[id].trajanje)).map((id) => [id, SAPICE[id].trajanje]));
  const po = Math.floor(kapacitetTorbe(dv) / RES_IDS.length);
  dv.res = Object.fromEntries(RES_IDS.map((id) => [id, po]));
  dv.kanta = true;
  p.divljina = dv;
  return p;
}
