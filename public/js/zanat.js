// Zanat: materijali, dragulji, rune, runske riječi, začaravanje, ojačanje, recepti i stablo zanata.
// Sve što ovdje piše su podaci i čiste funkcije (bez DOM-a), da se mogu testirati u Nodeu.

import { ITEMS, TREATS, RARITY, SHOP } from './content.js';
import { sumFx, fxAttrs } from './fx.js';

// ---------------------------------------------------------------- MATERIJALI
export const MATERIALS = {
  vlakna: { id: 'vlakna', name: 'Vlakna', icon: '🧶', rarity: 'common', desc: 'Od starih ogrlica, konopa i pletiva.' },
  koza: { id: 'koza', name: 'Kožica', icon: '🟫', rarity: 'common', desc: 'Mekana koža za prsluke i čizmice.' },
  drvo: { id: 'drvo', name: 'Štapići', icon: '🪵', rarity: 'common', desc: 'Svaki pas zna: štap je blago.' },
  zrnje: { id: 'zrnje', name: 'Zrnje', icon: '🌾', rarity: 'common', desc: 'Za kolačiće i buhtle.' },
  med: { id: 'med', name: 'Med', icon: '🍯', rarity: 'common', desc: 'Sladak, ljepljiv i omiljen.' },
  metal: { id: 'metal', name: 'Šarafići', icon: '🔩', rarity: 'rare', desc: 'Za kopče, utore i ojačanje.' },
  kristal: { id: 'kristal', name: 'Kristalna prašina', icon: '💠', rarity: 'rare', desc: 'Iz nje se bruse dragulji.' },
  zvjezdana: { id: 'zvjezdana', name: 'Zvjezdana prašina', icon: '✨', rarity: 'epic', desc: 'Svjetluca. Treba za rune i epsku opremu.' },
  zlatna: { id: 'zlatna', name: 'Zlatna nit', icon: '🧵', rarity: 'legendary', desc: 'Najrjeđi materijal u Brodu.' },
};
const MAT_VALUE = { common: 3, rare: 8, epic: 22, legendary: 70 };

// ---------------------------------------------------------------- DRAGULJI
// odjeća (prsluk, kapa, cipelice) → osobina; nakit (ogrlica, privjesak, naočale) → postotak
export const CLOTHES = ['vest', 'hat', 'boots'];
export const JEWELRY = ['collar', 'charm', 'glasses'];
export const GEMS = {
  rubin: { id: 'rubin', name: 'Rubin', color: '#e0445a', attr: 'snaga', stat: 'dig', scale: 1.5 },
  smaragd: { id: 'smaragd', name: 'Smaragd', color: '#3fbf6f', attr: 'spretnost', stat: 'speed', scale: 0.5 },
  safir: { id: 'safir', name: 'Safir', color: '#3f7fe0', attr: 'izdrzljivost', stat: 'swim', scale: 1.5 },
  topaz: { id: 'topaz', name: 'Topaz', color: '#e8b830', attr: 'njuh', stat: 'sniff', scale: 1 },
  ametist: { id: 'ametist', name: 'Ametist', color: '#a85be0', attr: 'pamet', stat: 'xp', scale: 1 },
  dijamant: { id: 'dijamant', name: 'Dijamant', color: '#dfe9f2', attr: 'sarm', stat: 'bones', scale: 1 },
};
export const GEM_TIERS = [
  { t: 1, name: 'Krhotina', attr: 1, pct: 0.03, value: 15 },
  { t: 2, name: 'Brušeni', attr: 1, pct: 0.05, value: 45 },
  { t: 3, name: 'Sjajni', attr: 2, pct: 0.08, value: 120 },
  { t: 4, name: 'Savršeni', attr: 3, pct: 0.12, value: 320 },
];
export const gemKey = (type, t) => `${type}_${t}`;
export function parseGem(key) {
  const m = /^([a-z]+)_([1-4])$/.exec(String(key || ''));
  if (!m || !GEMS[m[1]]) return null;
  return { type: m[1], t: Number(m[2]), gem: GEMS[m[1]], tier: GEM_TIERS[Number(m[2]) - 1] };
}
export function gemName(key) {
  const g = parseGem(key);
  if (!g) return key;
  return g.t === 1 ? `Krhotina ${g.gem.name.toLowerCase()}a` : `${g.tier.name} ${g.gem.name.toLowerCase()}`;
}

// ---------------------------------------------------------------- RUNE (slova glagoljice)
export const RUNES = {
  A: { id: 'A', name: 'Az', fx: { speed: 0.03 } },
  B: { id: 'B', name: 'Buki', fx: { bark: 0.08 } },
  D: { id: 'D', name: 'Dobro', fx: { bones: 0.04 } },
  J: { id: 'J', name: 'Jest', fx: { jump: 0.04 } },
  K: { id: 'K', name: 'Kako', fx: { dig: 0.08 } },
  M: { id: 'M', name: 'Mislite', fx: { xp: 0.04 } },
  O: { id: 'O', name: 'On', fx: { sniff: 0.05 } },
  S: { id: 'S', name: 'Slovo', fx: { swim: 0.08 } },
};
const RUNE_VALUE = 60;

// Runske riječi: točan redoslijed runa u predmetu s točno toliko utora (kao u Diablu 2)
export const RUNEWORDS = [
  { id: 'DA', name: 'Da!', fx: { xp: 0.08, luck: 0.04 } },
  { id: 'AS', name: 'As', fx: { speed: 0.08, jump: 0.1 } },
  { id: 'SOK', name: 'Sok', fx: { swim: 0.25, buff: 0.2 } },
  { id: 'OKO', name: 'Oko', fx: { see: 0.4, sniff: 0.1, flags: ['dowsing'] } },
  { id: 'BOK', name: 'Bok!', fx: { bark: 0.3, herd: 0.15, pack: 0.1 } },
  { id: 'DOM', name: 'Dom', fx: { bones: 0.15, herd: 0.2, flags: ['lucky'] } },
  { id: 'MOJ', name: 'Moj', fx: { attrs: { sve: 1 }, xp: 0.1 } },
];

// ---------------------------------------------------------------- ZAČARAVANJE (sufiksi kao u Diablu)
export const AFFIXES = {
  vjetra: { id: 'vjetra', fx: { speed: 0.05 } },
  oblaka: { id: 'oblaka', fx: { jump: 0.07 } },
  lisice: { id: 'lisice', fx: { sniff: 0.08 } },
  rijeke: { id: 'rijeke', fx: { swim: 0.12 } },
  sove: { id: 'sove', fx: { xp: 0.06 } },
  zlata: { id: 'zlata', fx: { bones: 0.07 } },
  krtice: { id: 'krtice', fx: { dig: 0.12 } },
  groma: { id: 'groma', fx: { bark: 0.12 } },
  djeteline: { id: 'djeteline', fx: { luck: 0.03 } },
  medvjeda: { id: 'medvjeda', fx: { attrs: { snaga: 1 } } },
  vjeverice: { id: 'vjeverice', fx: { attrs: { spretnost: 1 } } },
  vidre: { id: 'vidre', fx: { attrs: { izdrzljivost: 1 } } },
  jazavca: { id: 'jazavca', fx: { attrs: { njuh: 1 } } },
  gavrana: { id: 'gavrana', fx: { attrs: { pamet: 1 } } },
  labuda: { id: 'labuda', fx: { attrs: { sarm: 1 } } },
};

// ---------------------------------------------------------------- PREDMETI
export const BASE_SOCKETS = { trash: 0, common: 1, uncommon: 1, rare: 1, epic: 2, legendary: 3, mythic: 3, ancient: 3 };
export const SOCKET_RULES = { maxExtra: 1, maxTotal: 4 };
export const UPG_RULES = { max: 5, perLevel: 0.12 };
export const itemRarity = (id) => ITEMS[id]?.rarity || 'common';

export function itemValue(id) {
  const it = ITEMS[id];
  if (!it) return 0;
  return it.vrijednost || it.price || { common: 150, rare: 260, epic: 480, legendary: 1000 }[itemRarity(id)];
}

export function socketCount(id, mods, craft = {}) {
  const base = BASE_SOCKETS[itemRarity(id)] ?? 1;
  return Math.min(SOCKET_RULES.maxTotal, base + Math.min(mods?.x || 0, SOCKET_RULES.maxExtra + (craft.socketMax || 0)));
}

export function displayName(id, mods) {
  const it = ITEMS[id];
  if (!it) return id;
  let n = it.name;
  if (mods?.a && AFFIXES[mods.a]) n += ` ${mods.a}`;
  if (mods?.u) n += ` +${mods.u}`;
  return n;
}

export function runewordOf(id, mods, craft = {}) {
  const s = mods?.s || [];
  const n = socketCount(id, mods, craft);
  if (s.length < n) return null;
  let word = '';
  for (let i = 0; i < n; i++) {
    const v = s[i];
    if (!v || !v.startsWith('r:')) return null;
    word += v.slice(2);
  }
  return RUNEWORDS.find((w) => w.id === word) || null;
}

// Učinci predmeta osim njegovih osnovnih statsa: ojačanje, dragulji, rune, runska riječ, začaravanje.
// Vraća popis fx-ova (svaki ima i izvor za prikaz).
export function itemExtraFx(id, mods, craft = {}) {
  const it = ITEMS[id];
  if (!it || !mods) return [];
  const out = [];
  // ojačanje: osnovni postoci predmeta jači za 12% po razini, na +3 i +5 osobine predmeta još +1
  const u = mods.u || 0;
  if (u > 0) {
    const f = UPG_RULES.perLevel * u * (1 + (craft.upgPower || 0));
    const fx = {};
    for (const [k, v] of Object.entries(it.stats || {})) {
      if (k === 'bag') continue;
      if (typeof v === 'number' && v !== 1) fx[k] = (v - 1) * f;
    }
    const bonus = (u >= 3 ? 1 : 0) + (u >= 5 ? 1 : 0) + (u >= 7 ? 1 : 0);
    if (bonus && it.attrs) fx.attrs = Object.fromEntries(Object.keys(it.attrs).map((a) => [a, bonus]));
    if (Object.keys(fx).length) out.push(fx);
  }
  const n = socketCount(id, mods, craft);
  const s = (mods.s || []).slice(0, n);
  const clothes = CLOTHES.includes(it.slot);
  for (const v of s) {
    if (!v) continue;
    if (v.startsWith('g:')) {
      const g = parseGem(v.slice(2));
      if (!g) continue;
      const fx = {};
      const pctFx = () => (fx[g.gem.stat] = g.tier.pct * g.gem.scale * (1 + (craft.gemPower || 0)));
      if (clothes || craft.gemsBoth) fx.attrs = { [g.gem.attr]: g.tier.attr };
      if (!clothes || craft.gemsBoth) pctFx();
      out.push(fx);
    } else if (v.startsWith('r:')) {
      const r = RUNES[v.slice(2)];
      if (r) out.push(r.fx);
    }
  }
  const rw = runewordOf(id, mods, craft);
  if (rw) out.push(rw.fx);
  if (mods.a && AFFIXES[mods.a]) out.push(AFFIXES[mods.a].fx);
  return out;
}

// ---------------------------------------------------------------- RASTAVLJANJE I PRODAJA
const SALVAGE = {
  trash: [['vlakna', 0, 1], ['drvo', 0, 1]],
  common: [['vlakna', 1, 2], ['koza', 1, 2], ['drvo', 0, 1], ['metal', 0, 1, 0.35]],
  uncommon: [['vlakna', 1, 2], ['koza', 1, 2], ['metal', 1, 1], ['kristal', 1, 1, 0.2]],
  rare: [['vlakna', 1, 2], ['koza', 1, 3], ['metal', 1, 2], ['kristal', 1, 1, 0.5], ['gem', 1, 1, 0.25]],
  epic: [['koza', 2, 3], ['metal', 2, 3], ['kristal', 1, 2], ['zvjezdana', 1, 1, 0.4], ['gem', 1, 1, 0.45], ['rune', 1, 1, 0.15], ['zlatna', 1, 1, 0.05]],
  legendary: [['metal', 3, 4], ['kristal', 2, 3], ['zvjezdana', 2, 2], ['zlatna', 1, 1], ['gem', 1, 2], ['rune', 1, 1, 0.5]],
  mythic: [['metal', 4, 5], ['kristal', 3, 4], ['zvjezdana', 3, 4], ['zlatna', 1, 2], ['gem', 1, 2], ['rune', 1, 1]],
  ancient: [['metal', 5, 6], ['kristal', 4, 6], ['zvjezdana', 4, 5], ['zlatna', 2, 3], ['gem', 2, 3], ['rune', 1, 2]],
};
const SLOT_MAT = { collar: 'vlakna', vest: 'koza', hat: 'vlakna', glasses: 'kristal', boots: 'koza', charm: 'metal' };

function randInt(rng, a, b) {
  return a + Math.floor(rng() * (b - a + 1));
}

export function randomGemKey(rng = Math.random, t = 1) {
  const types = Object.keys(GEMS);
  return gemKey(types[Math.floor(rng() * types.length)], t);
}
export function randomRune(rng = Math.random) {
  const ids = Object.keys(RUNES);
  return ids[Math.floor(rng() * ids.length)];
}

// Što daje rastavljanje: { mats: {id: n}, gems: {key: n}, runes: {id: n} }
export function salvageYield(kind, id, craft = {}, rng = Math.random) {
  const out = { mats: {}, gems: {}, runes: {} };
  const addMat = (m, n) => n > 0 && (out.mats[m] = (out.mats[m] || 0) + n);
  const dbl = () => (rng() < (craft.salvageMore || 0) ? 2 : 1);
  if (kind === 'item') {
    const r = itemRarity(id);
    for (const [m, a, b, p = 1] of SALVAGE[r] || SALVAGE.common) {
      if (rng() > p) continue;
      const n = randInt(rng, a, b) * dbl();
      if (m === 'gem') {
        const k = randomGemKey(rng, ['legendary', 'mythic', 'ancient'].includes(r) ? 2 : 1);
        out.gems[k] = (out.gems[k] || 0) + n;
      }
      else if (m === 'rune') {
        const k = randomRune(rng);
        out.runes[k] = (out.runes[k] || 0) + n;
      } else addMat(m, n);
    }
    const sm = SLOT_MAT[ITEMS[id]?.slot];
    if (sm) addMat(sm, 1);
    if (craft.salvageRune && r !== 'common') {
      if (rng() < 0.3) {
        const k = randomRune(rng);
        out.runes[k] = (out.runes[k] || 0) + 1;
      } else addMat('kristal', 1);
    }
  } else if (kind === 'treat') {
    addMat('zrnje', 1 * dbl());
    if (rng() < 0.5) addMat('med', 1);
  } else if (kind === 'piece') {
    addMat('kristal', randInt(rng, 1, 2) * dbl());
    if (rng() < 0.25) addMat('zvjezdana', 1);
  } else if (kind === 'gem') {
    const g = parseGem(id);
    if (g) addMat('kristal', g.t * 2 * dbl());
  } else if (kind === 'rune') {
    addMat('zvjezdana', 1);
    addMat('kristal', 1);
  }
  return out;
}

// Okvirni prikaz što rastavljanje daje (bez slučajnosti)
export function salvagePreview(kind, id) {
  if (kind === 'item') {
    const r = itemRarity(id);
    const names = [...new Set((SALVAGE[r] || []).map(([m]) => m))].map((m) => (m === 'gem' ? '💎 dragulj' : m === 'rune' ? '🔣 runa' : `${MATERIALS[m].icon} ${MATERIALS[m].name}`));
    return names.join(', ');
  }
  if (kind === 'treat') return '🌾 Zrnje, 🍯 Med';
  if (kind === 'piece') return '💠 Kristalna prašina, ponekad ✨';
  if (kind === 'gem') return '💠 Kristalna prašina';
  if (kind === 'rune') return '✨ Zvjezdana prašina, 💠 Kristal';
  return '';
}

export const PIECE_VALUE = 30;
// Poslastica se nikad ne prodaje skuplje nego što se najpovoljnije kupi (POPUST_NAJVISE u game.js),
// inače bi se kupovanjem i prodajom kod istog trgovca kosti množile same.
const POSLASTICA = Object.fromEntries(SHOP.treats.map((t) => [t.id, Math.min(12, Math.floor((t.price / t.qty) * 0.35))]));
export function sellPrice(kind, id, craft = {}) {
  let v = 0;
  if (kind === 'item') v = Math.round(itemValue(id) * 0.35);
  else if (kind === 'treat') v = POSLASTICA[id] ?? 12;
  else if (kind === 'piece') v = PIECE_VALUE;
  else if (kind === 'mat') v = MAT_VALUE[MATERIALS[id]?.rarity] || 2;
  else if (kind === 'gem') v = parseGem(id)?.tier.value || 10;
  else if (kind === 'rune') v = RUNE_VALUE;
  return Math.max(1, Math.round(v * (1 + (craft.sellMore || 0))));
}

// ---------------------------------------------------------------- RAZINE ZANATA
export const ZANAT_LEVELS = [0, 40, 100, 180, 280, 400, 550, 730, 950, 1200, 1500, 1850, 2250, 2700, 3200, 3800];
export function zanatLevel(xp = 0) {
  let lv = 1;
  for (let i = 0; i < ZANAT_LEVELS.length; i++) if (xp >= ZANAT_LEVELS[i]) lv = i + 1;
  const cur = ZANAT_LEVELS[lv - 1];
  const next = ZANAT_LEVELS[lv];
  return { level: lv, pct: next ? (xp - cur) / (next - cur) : 1, next: next ?? null };
}

// ---------------------------------------------------------------- RECEPTI
// need: { mats, gems, bones }; gives: { treat|item|mat|gem|rune, n }; lvl: razina zanata; node: čvor stabla zanata
export const RECIPES = [
  // poslastice
  { id: 'r_kolacic', cat: 'poslastice', lvl: 1, need: { mats: { zrnje: 2, med: 1 } }, gives: { treat: 'kolacic', n: 2 }, xp: 8 },
  { id: 'r_medenjak', cat: 'poslastice', lvl: 2, need: { mats: { med: 2, zrnje: 1 } }, gives: { treat: 'medenjak', n: 2 }, xp: 10 },
  { id: 'r_suseno', cat: 'poslastice', lvl: 3, need: { mats: { koza: 1, zrnje: 2, med: 1 } }, gives: { treat: 'suseno', n: 2 }, xp: 12 },
  { id: 'r_riblja', cat: 'poslastice', lvl: 3, need: { mats: { zrnje: 2, med: 1, drvo: 1 } }, gives: { treat: 'riblja', n: 2 }, xp: 12 },
  { id: 'r_buhtla', cat: 'poslastice', lvl: 4, need: { mats: { zrnje: 3, med: 2 } }, gives: { treat: 'buhtla', n: 2 }, xp: 14 },
  { id: 'r_zvjezdica', cat: 'poslastice', lvl: 6, need: { mats: { zvjezdana: 1, med: 2, zrnje: 2 } }, gives: { treat: 'zvjezdica', n: 2 }, xp: 25 },
  { id: 'r_sapica', cat: 'poslastice', lvl: 5, node: 'kuhar_3', need: { mats: { med: 3, zrnje: 3, kristal: 1 } }, gives: { treat: 'sapica', n: 2 }, xp: 30 },
  // materijali
  { id: 'r_kristal', cat: 'materijali', lvl: 2, need: { mats: { metal: 2, drvo: 2 }, bones: 20 }, gives: { mat: 'kristal', n: 1 }, xp: 10 },
  { id: 'r_zvjezdana', cat: 'materijali', lvl: 6, need: { mats: { kristal: 4 }, bones: 40 }, gives: { mat: 'zvjezdana', n: 1 }, xp: 25 },
  { id: 'r_zlatna', cat: 'materijali', lvl: 10, need: { mats: { zvjezdana: 3, vlakna: 10 }, bones: 120 }, gives: { mat: 'zlatna', n: 1 }, xp: 70 },
  // dragulji i rune
  { id: 'r_krhotina', cat: 'dragulji', lvl: 2, need: { mats: { kristal: 2 }, bones: 20 }, gives: { gem: 'choose', n: 1 }, xp: 12 },
  { id: 'r_runa', cat: 'dragulji', lvl: 5, need: { mats: { zvjezdana: 1, kristal: 2 }, bones: 60 }, gives: { rune: 'choose', n: 1 }, xp: 30 },
  // oprema
  { id: 'r_collar_pletena', cat: 'oprema', lvl: 1, need: { mats: { vlakna: 6, koza: 2 } }, gives: { item: 'collar_pletena' }, xp: 20 },
  { id: 'r_boots_cavlici', cat: 'oprema', lvl: 3, need: { mats: { koza: 5, metal: 2, drvo: 2 } }, gives: { item: 'boots_cavlici' }, xp: 30 },
  { id: 'r_vest_kozni', cat: 'oprema', lvl: 4, need: { mats: { koza: 6, vlakna: 4, metal: 2 } }, gives: { item: 'vest_kozni' }, xp: 35 },
  { id: 'r_hat_vjetar', cat: 'oprema', lvl: 5, need: { mats: { vlakna: 4, drvo: 4, kristal: 1 } }, gives: { item: 'hat_vjetar' }, xp: 35 },
  { id: 'r_glasses_kristal', cat: 'oprema', lvl: 7, need: { mats: { kristal: 6, metal: 3, zvjezdana: 1 } }, gives: { item: 'glasses_kristal' }, xp: 55 },
  { id: 'r_charm_zvoncic', cat: 'oprema', lvl: 8, need: { mats: { metal: 4, zvjezdana: 2, kristal: 3 } }, gives: { item: 'charm_zvoncic' }, xp: 60 },
  { id: 'r_collar_majstor', cat: 'oprema', lvl: 12, need: { mats: { zlatna: 1, zvjezdana: 3, metal: 5, kristal: 5 }, bones: 200 }, gives: { item: 'collar_majstor' }, xp: 120 },
];
export const RECIPE_CATS = [
  { id: 'poslastice', name: 'Poslastice', icon: '🍪' },
  { id: 'oprema', name: 'Oprema', icon: '🧥' },
  { id: 'dragulji', name: 'Dragulji i rune', icon: '💎' },
  { id: 'materijali', name: 'Materijali', icon: '⚗️' },
];

// Cijene radnji na predmetu
export function upgradeCost(u, craft = {}) {
  const k = 1 - Math.min(0.6, craft.upgCheap || 0);
  const mats = { metal: Math.ceil((u + 1) * k) };
  if (u >= 2) mats.kristal = Math.ceil((u - 1) * k);
  if (u >= 4) mats.zvjezdana = 1;
  if (u >= 5) mats.zlatna = 1;
  return { mats, bones: Math.round(40 * (u + 1) * k) };
}
export function upgradeMax(craft = {}) {
  return UPG_RULES.max + (craft.upgMax || 0);
}
export const SOCKET_COST = { mats: { metal: 3, kristal: 2 }, bones: 120 };
export const ENCHANT_COST = { mats: { kristal: 2, vlakna: 2 }, bones: 60 };
export const REMOVE_COST = 25;
export function fuseCost(t) {
  return { mats: t >= 2 ? { kristal: t - 1 } : {}, bones: 20 * t };
}
export function fuseNeed(craft = {}) {
  return craft.fuseTwo ? 2 : 3;
}

// ---------------------------------------------------------------- STABLO ZANATA
export const CRAFT_BRANCHES = [
  { id: 'kovac', name: 'Kovač', icon: '🔨', color: '#e0734f', nodes: [
    { fx: { upgCheap: 0.15 } },
    { fx: { upgPower: 0.1 } },
    { n: 'Bušilica', fx: { socketMax: 1 } },
    { fx: { upgCheap: 0.15 } },
    { n: 'Majstor kovač', fx: { upgMax: 2, upgPower: 0.1 } },
  ] },
  { id: 'draguljar', name: 'Draguljar', icon: '💎', color: '#b48cff', nodes: [
    { fx: { gemPower: 0.1 } },
    { fx: { gemPower: 0.1 } },
    { n: 'Brusač', fx: { fuseTwo: 1 } },
    { fx: { freeRemove: 1 } },
    { n: 'Kraljevski draguljar', fx: { gemsBoth: 1 } },
  ] },
  { id: 'kuhar', name: 'Kuhar', icon: '🍳', color: '#f2a541', nodes: [
    { fx: { craftDouble: 0.15 } },
    { fx: { buff: 0.15 } },
    { n: 'Pekarnica', fx: { unlock: 'Šapica energije' } },
    { fx: { craftDouble: 0.15 } },
    { n: 'Kuhar Broda', fx: { treatSave: 0.25 } },
  ] },
  { id: 'sakupljac', name: 'Sakupljač', icon: '⛏️', color: '#7ac77d', nodes: [
    { fx: { salvageMore: 0.2 } },
    { fx: { matFind: 0.15 } },
    { n: 'Oko za sitnice', fx: { digMat: 1 } },
    { fx: { salvageMore: 0.2 } },
    { n: 'Alkemičar', fx: { salvageRune: 1 } },
  ] },
  { id: 'trgovac', name: 'Trgovac', icon: '💰', color: '#ffce7a', nodes: [
    { fx: { sellMore: 0.15 } },
    { fx: { shop: -0.03 } },
    { n: 'Darežljivi', fx: { giftXp: 1 } },
    { fx: { sellMore: 0.15 } },
    { n: 'Veletrgovac', fx: { sellMore: 0.3, craftBonesCheap: 0.25 } },
  ] },
];

function buildCraftTree() {
  const nodes = {};
  const links = [];
  const adj = {};
  nodes.stol = { id: 'stol', kind: 'start', name: 'Radni stol', icon: '🛠️', fx: { matFind: 0.05 }, x: 0, y: 0 };
  CRAFT_BRANCHES.forEach((b, bi) => {
    const ang = ((-90 + bi * 72) * Math.PI) / 180;
    let prev = 'stol';
    b.nodes.forEach((nd, i) => {
      const id = `${b.id}_${i + 1}`;
      const r = 80 + i * 62;
      const kind = i === 4 ? 'keystone' : nd.n ? 'notable' : 'small';
      nodes[id] = { id, kind, name: nd.n || `${b.name} ${'I'.repeat(Math.min(3, i + 1))}`, icon: kind !== 'small' ? b.icon : '', branch: b.id, fx: nd.fx, x: Math.round(Math.cos(ang) * r), y: Math.round(Math.sin(ang) * r) };
      links.push([prev, id]);
      prev = id;
    });
  });
  for (const id of Object.keys(nodes)) adj[id] = [];
  for (const [a, b] of links) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return { nodes, links, adj };
}
export const CRAFT_TREE = buildCraftTree();

export function craftCanAllocate(owned, id) {
  const set = new Set(owned || []);
  if (set.has(id) || !CRAFT_TREE.nodes[id] || id === 'stol') return false;
  return CRAFT_TREE.adj[id].some((nb) => nb === 'stol' || set.has(nb));
}

// zbroj zanatskih učinaka (uključuje i početni „Radni stol”)
export function craftFx(owned) {
  return sumFx(['stol', ...(owned || [])].map((id) => CRAFT_TREE.nodes[id]?.fx));
}

// Bodovi zanata: 1 na početku + 1 po svakoj razini iznad prve
export function craftPoints(xp, owned) {
  return zanatLevel(xp).level - (owned || []).length;
}

// ---------------------------------------------------------------- KOPANJE
export const DIG_MATS = {
  brod: ['vlakna', 'koza', 'metal'],
  poloj: ['drvo', 'zrnje', 'med'],
  ramarin: ['koza', 'zrnje', 'vlakna'],
  vinogorje: ['med', 'drvo', 'zrnje'],
  dilj: ['drvo', 'vlakna', 'med'],
  papuk: ['drvo', 'vlakna', 'metal'],
  divljina: ['drvo', 'vlakna', 'zrnje'],
  sklonista: ['vlakna', 'zrnje'],
  gajna: ['zrnje', 'vlakna', 'koza'],
  stribor: ['drvo', 'med', 'vlakna'],
  basne: ['vlakna', 'zrnje', 'drvo'],
};
// Što još izađe iz rupe uz glavni nalaz
export function digExtras(region, craft = {}, luck = 1, rng = Math.random) {
  const out = { mats: {}, gems: {}, runes: {} };
  const pool = DIG_MATS[region] || DIG_MATS.brod;
  const pMat = 0.55 + (craft.matFind || 0);
  if (craft.digMat || rng() < pMat) {
    const m = pool[Math.floor(rng() * pool.length)];
    out.mats[m] = 1 + (rng() < 0.35 ? 1 : 0);
  }
  if (rng() < 0.08 * luck) out.mats.kristal = 1;
  if (rng() < 0.12) out.mats.metal = (out.mats.metal || 0) + 1;
  if (rng() < 0.015 * luck) out.mats.zvjezdana = 1;
  if (rng() < 0.003 * luck) out.mats.zlatna = 1;
  if (rng() < 0.04 * luck) out.gems[randomGemKey(rng, 1)] = 1;
  if (rng() < 0.012 * luck) out.runes[randomRune(rng)] = 1;
  return out;
}

// ---------------------------------------------------------------- PROVJERE ZA POKLONE
const ID_RE = /^[a-zA-Z0-9_:]{1,48}$/;
export function validGift(kind, id) {
  if (!ID_RE.test(String(id || ''))) return false;
  if (kind === 'item') return !!ITEMS[id];
  if (kind === 'treat') return !!TREATS[id];
  if (kind === 'mat') return !!MATERIALS[id];
  if (kind === 'gem') return !!parseGem(id);
  if (kind === 'rune') return !!RUNES[id];
  if (kind === 'piece') return /^[a-z_]+:[a-z_]+$/.test(id);
  return false;
}

export function rarityColor(r) {
  return RARITY[r]?.color || RARITY.common.color;
}

// osobine iz fx popisa
export function attrsFromFx(list) {
  const out = {};
  for (const fx of list) for (const [a, n] of Object.entries(fxAttrs(fx))) out[a] = (out[a] || 0) + n;
  return out;
}
