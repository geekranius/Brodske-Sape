// Zajednički opis „učinaka” (fx) za stablo vještina, stablo zanata, dragulje, rune i začaravanje.
// fx = { speed: 0.05, ..., luck: 0.02, bag: 1, reveal: 3, attrs: { snaga: 1 }, flags: ['mud'], ...zanat ključevi }
//  - postotni statsi množe (1 + v): speed, jump, sniff, swim, bark, xp, bones, dig, see, herd, buff, energija
//  - shop: negativno = jeftinije (množi 1 + v)
//  - zbrajaju se: luck, bag, reveal, pack, pow (jače moći), cdr (kraće čekanje na moći)
//  - zanat ključevi (craftDouble, gemPower …) vrijede samo u radionici

export const PCT_STATS = ['speed', 'jump', 'sniff', 'swim', 'bark', 'xp', 'bones', 'dig', 'see', 'herd', 'buff', 'energija', 'shop'];
export const ADD_STATS = ['luck', 'bag', 'reveal', 'pack', 'pow', 'cdr'];

export const STAT_NAMES = {
  speed: '🏃 brzina',
  jump: '🦘 skok',
  sniff: '👃 njuh',
  swim: '🏊 plivanje',
  bark: '📣 lavež',
  xp: '⭐ XP',
  bones: '🦴 kosti',
  dig: '⛏️ kopanje',
  see: '🔭 vid za blago',
  herd: '🐐 stado te sluša',
  buff: '🍪 trajanje poslastica',
  energija: '⚡ energija',
  shop: '🛒 cijene u trgovini',
  luck: '🍀 rijetki nalazi',
  bag: '🎒 mjesta u torbi',
  reveal: '🌙 njuškanje traje',
  pack: '🐾 čopor (drugi pas do 30 m): XP i kosti',
  pow: '💫 moći traju dulje i dosežu dalje',
  cdr: '⏱️ kraće čekanje na moći',
};

export const ATTR_NAMES = { snaga: '💪 Snaga', spretnost: '🤸 Spretnost', izdrzljivost: '🫁 Izdržljivost', njuh: '👃 Njuh', pamet: '🧠 Pamet', sarm: '💖 Šarm' };
export const ATTR_IDS = Object.keys(ATTR_NAMES);

export const FLAG_NAMES = {
  doublejump: '🤸 Dvostruki skok',
  supersniff: '👃 Supernjuh (dvostruki krug njuškanja)',
  rider: '🐎 Jahač (15% brži na konju)',
  mud: '🥾 Blato te ne usporava',
  night: '🌙 Noćni vid (skriveni tragovi)',
  fastdig: '⛏️ Brzo kopanje',
  lucky: '🍀 Sretna šapa (dvostruka šansa za rijetko)',
  dowsing: '🧭 Blago na minimapi',
  reflect: '🦺 Nanjušeni put na minimapi',
  read: '👓 Čita rune i skrivene tragove',
  waterproof: '💧 Vodootporan (plivanje ne umara)',
  kopac: '⛏️ Kopač (dodatne kosti iz rupa)',
};

// zanatski ključevi (stablo zanata)
export const CRAFT_NAMES = {
  upgCheap: '🔨 ojačanje jeftinije',
  upgPower: '🔨 ojačanje jače',
  upgMax: '🔨 najveće ojačanje',
  socketMax: '🕳️ dodatnih utora',
  gemPower: '💎 postoci dragulja jači',
  fuseTwo: '💎 spajanje 2 → 1',
  freeRemove: '💎 vađenje besplatno',
  gemsBoth: '👑 dragulji daju i osobinu i postotak',
  craftDouble: '🍳 šansa za dvostruku poslasticu',
  treatSave: '🍳 šansa da se poslastica ne potroši',
  salvageMore: '⛏️ šansa za dvostruke materijale',
  matFind: '⛏️ više materijala iz kopanja',
  digMat: '⛏️ svako kopanje daje materijal',
  salvageRune: '⚗️ rastavljanje daje i kristal ili runu',
  sellMore: '💰 bolja prodajna cijena',
  giftXp: '🎁 poklon prijatelju daje ti XP',
  craftBonesCheap: '💰 recepti traže manje kostiju',
  unlock: '📜 novi recept',
};

const pct = (v) => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`;

// Čitljivi redci za opis čvora, dragulja ili rune.
export function fxLines(fx = {}) {
  const out = [];
  for (const [k, v] of Object.entries(fx)) {
    if (k === 'attrs') {
      for (const [a, n] of Object.entries(v)) {
        if (a === 'sve') out.push(`Sve osobine ${n > 0 ? '+' : '−'}${Math.abs(n)}`);
        else out.push(`${ATTR_NAMES[a] || a} ${n > 0 ? '+' : '−'}${Math.abs(n)}`);
      }
    } else if (k === 'flags') {
      for (const f of v) out.push(FLAG_NAMES[f] || f);
    } else if (k === 'shop') {
      out.push(`${STAT_NAMES.shop} ${pct(v)}`);
    } else if (PCT_STATS.includes(k)) {
      out.push(`${STAT_NAMES[k]} ${pct(v)}`);
    } else if (k === 'luck') {
      out.push(`${STAT_NAMES.luck} ${pct(v)}`);
    } else if (k === 'bag') {
      out.push(`${STAT_NAMES.bag} +${v}`);
    } else if (k === 'reveal') {
      out.push(`${STAT_NAMES.reveal} +${v} s`);
    } else if (k === 'pack' || k === 'pow') {
      out.push(`${STAT_NAMES[k]} ${pct(v)}`);
    } else if (k === 'cdr') {
      out.push(`${STAT_NAMES.cdr} −${Math.round(v * 100)}%`);
    } else if (k === 'unlock') {
      out.push(`${CRAFT_NAMES.unlock}: ${v}`);
    } else if (['fuseTwo', 'freeRemove', 'gemsBoth', 'digMat', 'salvageRune', 'giftXp'].includes(k)) {
      out.push(CRAFT_NAMES[k]);
    } else if (k === 'upgMax' || k === 'socketMax') {
      out.push(`${CRAFT_NAMES[k]} +${v}`);
    } else if (CRAFT_NAMES[k]) {
      out.push(`${CRAFT_NAMES[k]} ${pct(v)}`);
    }
  }
  return out;
}

// Zbroji više fx-ova u jedan (za sažetak stabla).
export function sumFx(list) {
  const out = { attrs: {}, flags: [] };
  for (const fx of list) {
    if (!fx) continue;
    for (const [k, v] of Object.entries(fx)) {
      if (k === 'attrs') {
        for (const [a, n] of Object.entries(v)) out.attrs[a] = (out.attrs[a] || 0) + n;
      } else if (k === 'flags') {
        for (const f of v) if (!out.flags.includes(f)) out.flags.push(f);
      } else if (k === 'unlock') {
        out.unlock = [...(out.unlock || []), v];
      } else if (typeof v === 'number') {
        out[k] = (out[k] || 0) + v;
      }
    }
  }
  if (!Object.keys(out.attrs).length) delete out.attrs;
  if (!out.flags.length) delete out.flags;
  return out;
}

// Proširi „sve” u osobinama na svih šest.
export function fxAttrs(fx) {
  const out = {};
  for (const [a, n] of Object.entries(fx?.attrs || {})) {
    if (a === 'sve') for (const id of ATTR_IDS) out[id] = (out[id] || 0) + n;
    else out[a] = (out[a] || 0) + n;
  }
  return out;
}
