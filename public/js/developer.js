// Developerski lik: pas sa svime na maksimumu (svi questovi, sve regije, najviša razina, sva
// oprema, cijelo stablo vještina i zanata, Divljina…), za obilazak i provjeru svijeta bez igranja.
//
// - Otključava se šifrom u lobbyju (gumb 🛠️ dolje u kartici). U kodu je samo sažetak šifre,
//   ne i sama šifra. Novu šifru: `node scripts/dev-sifra.mjs "nova šifra"` i zamijeni SOL i PROVJERA.
// - Kad je uključen, napredak se NE sprema na račun ni na server: ide samo u localStorage ovog
//   uređaja (bs_dev_napredak_<pas>). Pravi napredak psa na računu ostaje netaknut.
// - Svaki ulazak ponovno digne sve na maksimum, pa i novi sadržaj (novi questovi, predmeti…)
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
import { DV_ZONES } from './divljina-sadrzaj.js';
import { TRZNICE_IDS, UGLED, KOLICA } from './trznice-sadrzaj.js';
import { TREE_NODES, DOG_HOME, startNode } from './stablo.js';
import { MOCI, MAJSTORSTVA, popraviPut } from './napredak-podaci.js';
import { MATERIALS, GEMS, GEM_TIERS, RUNES, CRAFT_TREE, ZANAT_LEVELS, UPG_RULES, gemKey } from './zanat.js';
import { RES_IDS, SAPICE, SAPICE_IDS, VJESTINE, GRADITELJ_XP, NACRTI } from './gradnja-podaci.js';
import { popraviStanje, kapacitetTorbe } from './gradnja-logika.js';

// ---------------------------------------------------------------- šifra
// kljuc = sha256 ponovljen ITERACIJA puta nad (SOL + šifra); PROVJERA = sha256('dev:' + kljuc)
const SOL = 'brodske-sape/dev/4b83f10e';
const ITERACIJA = 30000;
const PROVJERA = '3cf0bac412cf0412b5adffc9047ba6463a14b7cadacc9c67e17afd739db2d3c2';
const LS_KLJUC = 'bs_dev';
const LS_NAPREDAK = 'bs_dev_napredak_';

// SHA-256 u čistom JS-u: crypto.subtle ne postoji na http:// LAN adresi (nije „secure context”)
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256(bytes) {
  const len = bytes.length;
  const n = (((len + 9 + 63) >> 6) << 6);
  const m = new Uint8Array(n);
  m.set(bytes);
  m[len] = 0x80;
  const bits = len * 8;
  const dv = new DataView(m.buffer);
  dv.setUint32(n - 4, bits >>> 0);
  dv.setUint32(n - 8, Math.floor(bits / 0x100000000));
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64);
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15];
      const b = w[i - 2];
      const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
      const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const t1 = (hh + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += hh;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 8; i++) ov.setUint32(i * 4, h[i]);
  return out;
}

const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const utf8 = (s) => new TextEncoder().encode(s);

/** Ključ iz šifre (spori dio, ~50 ms). Isti postupak koristi scripts/dev-sifra.mjs. */
export function kljucIzSifre(sifra, sol = SOL, iter = ITERACIJA) {
  let b = sha256(utf8(sol + String(sifra).trim()));
  for (let i = 1; i < iter; i++) b = sha256(b);
  return hex(b);
}
export const provjeraKljuca = (kljuc) => hex(sha256(utf8('dev:' + kljuc)));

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

let aktivan = (() => {
  const k = lsGet(LS_KLJUC);
  return !!k && provjeraKljuca(k) === PROVJERA;
})();
let pas = null; // pas s kojim je developer ušao u igru (za spremanje u localStorage)

export const devAktivan = () => aktivan;

/** Upiši šifru: true ako je točna (i dev lik je uključen na ovom uređaju). */
export function devOtkljucaj(sifra) {
  const k = kljucIzSifre(sifra);
  if (provjeraKljuca(k) !== PROVJERA) return false;
  lsSet(LS_KLJUC, k);
  aktivan = true;
  return true;
}

export function devIskljuci() {
  lsSet(LS_KLJUC, null);
  aktivan = false;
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
  LOZNICA_ZONES, MARSONIJA_ZONES, JELAS_ZONES, LEDENA_ZONES, ...Object.values(DVT_ZONES), DILJ_ZONES, PAPUK_ZONES, DV_ZONES, PREDVORJE_ZONES, GJ_ZONES, ST_ZONES,
];

// zastavice koje se postavljaju u kodu, a ne u podacima questova
const ZASTAVICE_U_KODU = [
  'ship', 'visitedPoloj', 'visitedRamarin', 'ramarinUnlocked', 'visitedVinogorje', 'visitedDilj', 'visitedPapuk',
  'visitedDivljina', 'visitedSklonista', 'visitedGajna', 'visitedStribor', 'trainingDone', 'mrvicaFound', 'mrvicaHome', 'mrvicaPet',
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
  for (const id of Object.values(p.equipped)) p.itemMods[id] = { ...(p.itemMods[id] || {}), u: UPG_RULES.max };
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
