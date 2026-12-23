// Oprema s razinama i rijetkostima: samo podaci i čiste funkcije (bez DOM-a i Three.js, ne uvozi content.js).
//
// Nađeni predmet je cijeli zapisan u svom id-ju:
//   osnova : slovo rijetkosti + razina (2 znamenke) + dodaci (slovo + kvaliteta 0–z) : jedinstveni broj
//   npr. „hat_sum:e24ox3c7:k3f9x2”
// ITEMS[id] (content.js) iz takvog id-ja izračuna predmet, pa torba, usporedba, radionica, mreža i
// razmjena rade s njim kao sa svakom drugom opremom.
//
// VAŽNO: slova dodataka i id-jevi osnova su u spremljenom napretku igrača. Smiju se samo dodavati;
// ne preimenuj ih i ne daj staro slovo novom dodatku.

export const RIJETKOSTI = {
  trash: { slovo: 't', red: 0, name: 'otrcano', color: '#a39c90', dodataka: 0, jacina: 0.5, vrijednost: 8, desc: 'Staro i izlizano. Rastavi ga na materijale.' },
  common: { slovo: 'c', red: 1, name: 'obično', color: '#d9d2c3', dodataka: 0, jacina: 0.8, vrijednost: 25, desc: 'Pošten komad opreme bez dodataka.' },
  uncommon: { slovo: 'u', red: 2, name: 'neobično', color: '#7ddc7a', dodataka: 1, jacina: 0.85, vrijednost: 60, desc: 'Jedan dodatak.' },
  rare: { slovo: 'r', red: 3, name: 'rijetko', color: '#6cc0ff', dodataka: 2, jacina: 0.9, vrijednost: 140, desc: 'Dva dodatka.' },
  epic: { slovo: 'e', red: 4, name: 'epsko', color: '#cf8bff', dodataka: 3, jacina: 1, vrijednost: 300, odRazine: 5, desc: 'Tri dodatka. Može biti dio kompleta.' },
  legendary: { slovo: 'l', red: 5, name: 'legendarno', color: '#ffb02e', dodataka: 3, moc: 1, jacina: 1.1, vrijednost: 700, odRazine: 10, questova: 10, desc: 'Tri dodatka i posebna moć.' },
  mythic: { slovo: 'm', red: 6, name: 'mitsko', color: '#ff7a9c', dodataka: 4, moc: 1.25, jacina: 1.2, vrijednost: 1500, odRazine: 30, questova: 25, desc: 'Četiri dodatka i pojačana moć.' },
  ancient: { slovo: 'd', red: 7, name: 'pradavno', color: '#5ff0e0', dodataka: 4, moc: 1.5, jacina: 1.3, vrijednost: 3000, odRazine: 45, questova: 40, desc: 'Četiri savršena dodatka i najjača moć. Najrjeđe što postoji.' },
};
export const RIJ_REDOM = Object.keys(RIJETKOSTI);
const PO_SLOVU = Object.fromEntries(RIJ_REDOM.map((r) => [RIJETKOSTI[r].slovo, r]));
export const redRijetkosti = (r) => RIJETKOSTI[r]?.red ?? 1;

export const MAX_RAZINA = 50;
export const razinaMnozi = (lvl) => 0.5 + 0.5 * (Math.min(MAX_RAZINA, Math.max(1, lvl)) / MAX_RAZINA);

// ---------------------------------------------------------------- DODACI
// k: stat (ili a: osobina), max: na 50. razini s najboljom kvalitetom; ime: „Kapa <ime>”
export const DODACI = {
  a: { k: 'speed', max: 0.06, u: ['boots', 'charm', 'hat'], ime: 'brzih šapa' },
  b: { k: 'jump', max: 0.075, u: ['boots', 'vest'], ime: 'visokog skoka' },
  c: { k: 'sniff', max: 0.19, u: ['collar', 'glasses', 'charm'], ime: 'oštrog njuha' },
  d: { k: 'swim', max: 0.304, u: ['vest', 'boots'], ime: 'mirne Save' },
  e: { k: 'xp', max: 0.133, u: ['collar', 'glasses', 'hat'], ime: 'bistre glave' },
  f: { k: 'bones', max: 0.152, u: ['collar', 'charm', 'glasses'], ime: 'punih džepova' },
  g: { k: 'dig', max: 0.266, u: ['boots', 'charm', 'vest'], ime: 'brzog kopanja' },
  h: { k: 'see', max: 0.342, u: ['glasses', 'hat'], ime: 'dalekog pogleda' },
  i: { k: 'luck', max: 0.06, u: ['charm', 'collar'], zbroj: true, ime: 'sretne zvijezde' },
  j: { k: 'bark', max: 0.304, u: ['collar', 'hat'], ime: 'jakog glasa' },
  k: { k: 'herd', max: 0.228, u: ['collar', 'hat'], ime: 'dobrog pastira' },
  l: { k: 'buff', max: 0.304, u: ['vest', 'hat'], ime: 'sitog trbuha' },
  n: { k: 'bag', max: 3, u: ['vest'], cijeli: true, ime: 'dubokih džepova' },
  o: { a: 'snaga', max: 2, ime: 'snažnih mišića' },
  p: { a: 'spretnost', max: 2, ime: 'spretnih nogu' },
  q: { a: 'izdrzljivost', max: 2, ime: 'dugog daha' },
  r: { a: 'njuh', max: 2, ime: 'vlažne njuške' },
  s: { a: 'pamet', max: 2, ime: 'mudre sove' },
  t: { a: 'sarm', max: 2, ime: 'mekog pogleda' },
  v: { k: 'pow', max: 0.091, u: ['charm', 'glasses', 'hat'], zbroj: true, ime: 'jačih moći' },
  w: { k: 'cdr', max: 0.04, u: ['charm', 'collar'], zbroj: true, ime: 'brzog predaha' },
};
// dodatak pripada utoru i ne ponavlja ono što osnova već daje
const mozeNa = (d, o) => (!d.u || d.u.includes(o.slot)) && !(d.k && d.k in o.impl);

// ---------------------------------------------------------------- POSEBNE MOĆI (od legendarnog)
export const POSEBNE = {
  A: { name: 'Vjetrova šapa', u: ['boots'], fx: { speed: 0.04, jump: 0.06, flags: ['mud'] } },
  B: { name: 'Vidrino krzno', u: ['vest'], fx: { swim: 0.3, attrs: { izdrzljivost: 1 }, flags: ['waterproof'] } },
  C: { name: 'Sovino oko', u: ['glasses'], fx: { xp: 0.06, flags: ['read', 'night'] } },
  D: { name: 'Krtičja sreća', u: ['charm'], fx: { luck: 0.05, flags: ['fastdig'] } },
  E: { name: 'Vođa čopora', u: ['collar'], fx: { pack: 0.12, bark: 0.2 } },
  F: { name: 'Zlatna njuška', u: ['hat'], fx: { bones: 0.12, flags: ['lucky'] } },
  G: { name: 'Zvjezdana iskra', u: ['charm', 'hat', 'collar'], fx: { pow: 0.12, cdr: 0.05 } },
  H: { name: 'Medvjeđe srce', u: ['vest', 'collar'], fx: { dig: 0.12, attrs: { snaga: 2 } } },
  I: { name: 'Lovac na blago', u: ['glasses', 'charm'], fx: { see: 0.3, flags: ['dowsing'] } },
  J: { name: 'Skok preko mjeseca', u: ['boots'], fx: { jump: 0.05, flags: ['doublejump'] } },
  K: { name: 'Bezdana torba', u: ['vest'], fx: { bag: 4, buff: 0.25 } },
  L: { name: 'Mirisni kompas', u: ['collar', 'glasses'], fx: { sniff: 0.12, flags: ['supersniff'] } },
  M: { name: 'Pastirski blagoslov', u: ['hat'], fx: { herd: 0.25, attrs: { sarm: 2 } } },
  // samo na relikvijama iz škrinja bosova (dungeoni.js), po jedna za svaku duboku tamnicu
  N: { name: 'Nepokolebljiv', rel: true, u: ['vest', 'collar'], fx: { bark: 0.15, dig: 0.1, attrs: { snaga: 3 } } },
  O: { name: 'Trag mećave', rel: true, u: ['boots', 'hat'], fx: { speed: 0.04, jump: 0.05, attrs: { izdrzljivost: 2 }, flags: ['mud'] } },
  P: { name: 'Šapat korijenja', rel: true, u: ['collar', 'charm'], fx: { sniff: 0.15, attrs: { njuh: 2 }, flags: ['supersniff'] } },
  Q: { name: 'Divovska snaga', rel: true, u: ['vest', 'glasses'], fx: { bones: 0.12, buff: 0.25, attrs: { izdrzljivost: 2 } } },
  R: { name: 'Kristalna jeka', rel: true, u: ['glasses', 'charm'], fx: { pow: 0.14, cdr: 0.06, attrs: { pamet: 2 } } },
  S: { name: 'Careva riječ', rel: true, u: ['hat', 'collar'], fx: { pack: 0.14, bones: 0.08, attrs: { sarm: 3 } } },
  T: { name: 'Dah oluje', rel: true, u: ['boots', 'charm'], fx: { speed: 0.03, jump: 0.06, attrs: { spretnost: 2 }, flags: ['doublejump'] } },
};
/** Smije li ta posebna moć na tu osnovu. Relikvija ima samo svoju. */
const mocMoze = (s, o) => (o.relikvija ? o.relikvija === s : !POSEBNE[s].rel && POSEBNE[s].u.includes(o.slot));

// moć jača s rijetkošću: postoci se množe, osobine i mjesta u torbi zaokruže
export function mocFx(slovo, x = 1) {
  const p = POSEBNE[slovo];
  if (!p) return null;
  const fx = {};
  for (const [k, v] of Object.entries(p.fx)) {
    if (k === 'flags') fx.flags = [...v];
    else if (k === 'attrs') fx.attrs = Object.fromEntries(Object.entries(v).map(([a, n]) => [a, Math.round(n * x)]));
    else if (k === 'bag') fx.bag = Math.round(v * x);
    else fx[k] = zaokruzi(v * x);
  }
  return fx;
}

// ---------------------------------------------------------------- KOMPLETI
// bonus vrijedi za dovoljno različitih dijelova na psu (kao setovi u Diablu)
export const KOMPLETI = {
  vuk: { id: 'vuk', name: 'Vučji čopor', icon: '🐺', color: '#9fb4d8', bonus: { 2: { bark: 0.15, pack: 0.08 }, 4: { speed: 0.04, attrs: { snaga: 2 } }, 6: { pow: 0.15, attrs: { sve: 1 } } } },
  vidra: { id: 'vidra', name: 'Savska vidra', icon: '🦦', color: '#5fc3d8', bonus: { 2: { swim: 0.25 }, 4: { buff: 0.25, attrs: { izdrzljivost: 2 } }, 6: { jump: 0.08, bones: 0.1, attrs: { sve: 1 } } } },
  sova: { id: 'sova', name: 'Mudra sova', icon: '🦉', color: '#c9a46a', bonus: { 2: { xp: 0.05 }, 4: { cdr: 0.06, attrs: { pamet: 2 } }, 6: { xp: 0.08, attrs: { sve: 1 }, flags: ['night'] } } },
  krtica: { id: 'krtica', name: 'Tragač blaga', icon: '🗺️', color: '#d8b04a', bonus: { 2: { dig: 0.15, see: 0.15 }, 4: { luck: 0.06, attrs: { njuh: 2 } }, 6: { bones: 0.12, attrs: { sve: 1 }, flags: ['lucky', 'dowsing'] } } },
};

// ---------------------------------------------------------------- OSNOVE
// [id, utor, ime, ikona, od razine, { stat: max na 50. razini }, izgled (oblik iz models.js), boja, komplet]
const O = [
  ['col_uze', 'collar', 'Uzica', '🪢', 1, { sniff: 0.152 }, '', 0xa98a5a],
  ['col_koza', 'collar', 'Kožna ogrlica', '➰', 6, { bark: 0.266 }, '', 0x7a4a2a],
  ['col_lanac', 'collar', 'Lančić', '🔗', 16, { bones: 0.133 }, '', 0xc3c9d1],
  ['col_zvona', 'collar', 'Ogrlica s praporcima', '🔔', 28, { bark: 0.38 }, 'collar_bells', 0x9a3f6a],
  ['col_jantar', 'collar', 'Jantarna ogrlica', '📿', 40, { xp: 0.152 }, '', 0xe09a2a],
  ['ves_krpa', 'vest', 'Krpeni prsluk', '🧥', 1, { swim: 0.19 }, '', 0x8f7f6a],
  ['ves_lan', 'vest', 'Laneni prsluk', '🎽', 6, { bag: 3 }, 'vest_pockets', 0xc9b98f],
  ['ves_filc', 'vest', 'Prsluk od filca', '🦺', 16, { jump: 0.08 }, '', 0x5a7a4a],
  ['ves_mornar', 'vest', 'Mornarski prsluk', '⚓', 28, { swim: 0.456 }, 'vest_reflect', 0x2f4f8a],
  ['ves_vitez', 'vest', 'Viteški prsluk', '🛡️', 40, { dig: 0.304 }, 'vest_reflect', 0x8f97a3],
  ['hat_marama', 'hat', 'Kapica', '🧢', 1, { xp: 0.095 }, '', 0xa35f4a],
  ['hat_beretka', 'hat', 'Beretka', '🎨', 6, { herd: 0.228 }, '', 0x6a3f7a],
  ['hat_sum', 'hat', 'Šumarski šešir', '🌲', 16, { see: 0.342 }, 'hat_fisher', 0x3f6a45],
  ['hat_vitez', 'hat', 'Viteška kaciga', '🪖', 28, { jump: 0.09 }, 'hat_helmet', 0x9aa3ad],
  ['hat_zlato', 'hat', 'Svečani šešir', '🎩', 40, { bones: 0.171 }, 'hat_straw', 0x2f2f45],
  ['gla_zica', 'glasses', 'Žičane naočale', '👓', 1, { see: 0.19 }, '', 0x26323a],
  ['gla_plave', 'glasses', 'Plave naočale', '🕶️', 6, { xp: 0.095 }, '', 0x2f5fa0],
  ['gla_pilot', 'glasses', 'Pilotske naočale', '🥽', 16, { speed: 0.036 }, '', 0xb07a2a],
  ['gla_urar', 'glasses', 'Urarska lupa', '🔍', 28, { bones: 0.171 }, 'glasses_magnify', 0xbfeaf5],
  ['gla_zvijezda', 'glasses', 'Zvjezdarske naočale', '🔭', 40, { sniff: 0.228 }, '', 0x5a4ab0],
  ['boo_slama', 'boots', 'Slamnate papuče', '👡', 1, { jump: 0.062 }, '', 0xd8c07a],
  ['boo_platno', 'boots', 'Platnene tenisice', '👟', 6, { speed: 0.06 }, '', 0xe8e2d0],
  ['boo_koza', 'boots', 'Kožne čizmice', '🥾', 16, { dig: 0.266 }, '', 0x6a4528],
  ['boo_riba', 'boots', 'Ribarske čizme', '🎣', 28, { swim: 0.38 }, '', 0x3a6a5a],
  ['boo_vjetar', 'boots', 'Trkaće čizmice', '⚡', 40, { speed: 0.084 }, '', 0xd8483a],
  ['cha_kamen', 'charm', 'Šareni kamenčić', '🪨', 1, { dig: 0.152 }, '', 0x9a8f8a],
  ['cha_pero', 'charm', 'Čapljino pero', '🪶', 6, { jump: 0.075 }, '', 0xdfe6ea],
  ['cha_kost', 'charm', 'Rezbarena kost', '🦴', 16, { bones: 0.133 }, '', 0xf0e6cc],
  ['cha_mjesec', 'charm', 'Mjesečev privjesak', '🌙', 28, { pow: 0.091 }, '', 0xcfd8ff],
  ['cha_sunce', 'charm', 'Sunčev privjesak', '☀️', 40, { luck: 0.06 }, '', 0xffc23a],
  // kompleti
  ['vuk_col', 'collar', 'Vučja ogrlica', '🐺', 5, { bark: 0.38 }, '', 0x6f7f9f, 'vuk'],
  ['vuk_ves', 'vest', 'Vučji prsluk', '🐺', 5, { dig: 0.266 }, '', 0x5f6a80, 'vuk'],
  ['vuk_hat', 'hat', 'Vučja kapa', '🐺', 5, { speed: 0.048 }, '', 0x7f8ba5, 'vuk'],
  ['vuk_gla', 'glasses', 'Vučji pogled', '🐺', 5, { see: 0.304 }, '', 0x8fa8d8, 'vuk'],
  ['vuk_boo', 'boots', 'Vučje šape', '🐺', 5, { speed: 0.072 }, '', 0x4f5a70, 'vuk'],
  ['vuk_cha', 'charm', 'Vučji zub', '🐺', 5, { pow: 0.078 }, '', 0xe8eef8, 'vuk'],
  ['vid_col', 'collar', 'Vidrina ogrlica', '🦦', 5, { bones: 0.133 }, '', 0x3f8fa5, 'vidra'],
  ['vid_ves', 'vest', 'Vidrin prsluk', '🦦', 5, { swim: 0.456 }, '', 0x2f7f98, 'vidra'],
  ['vid_hat', 'hat', 'Vidrina kapa', '🦦', 5, { buff: 0.304 }, 'hat_fisher', 0x4fa3b5, 'vidra'],
  ['vid_gla', 'glasses', 'Vidrine naočale', '🦦', 5, { sniff: 0.19 }, '', 0x5fd0e8, 'vidra'],
  ['vid_boo', 'boots', 'Vidrine peraje', '🦦', 5, { swim: 0.38 }, '', 0x2a6a80, 'vidra'],
  ['vid_cha', 'charm', 'Savski biser', '🦦', 5, { bones: 0.133 }, '', 0xdff6ff, 'vidra'],
  ['sov_col', 'collar', 'Sovina ogrlica', '🦉', 5, { xp: 0.133 }, '', 0x9a7a4a, 'sova'],
  ['sov_ves', 'vest', 'Sovin plašt', '🦉', 5, { bag: 3 }, '', 0x7a6040, 'sova'],
  ['sov_hat', 'hat', 'Sovina kapa', '🦉', 5, { xp: 0.114 }, '', 0x8a6a45, 'sova'],
  ['sov_gla', 'glasses', 'Sovine naočale', '🦉', 5, { xp: 0.114 }, '', 0xe0b050, 'sova'],
  ['sov_boo', 'boots', 'Sovine kandže', '🦉', 5, { jump: 0.1 }, '', 0x6a5030, 'sova'],
  ['sov_cha', 'charm', 'Sovino pero', '🦉', 5, { pow: 0.078 }, '', 0xf0dcb0, 'sova'],
  ['krt_col', 'collar', 'Tragačeva ogrlica', '🗺️', 5, { sniff: 0.228 }, '', 0xb08a30, 'krtica'],
  ['krt_ves', 'vest', 'Tragačev prsluk', '🗺️', 5, { bag: 3 }, 'vest_pockets', 0x9a7a35, 'krtica'],
  ['krt_hat', 'hat', 'Tragačev šešir', '🗺️', 5, { see: 0.342 }, 'hat_straw', 0xa88545, 'krtica'],
  ['krt_gla', 'glasses', 'Tragačeva lupa', '🗺️', 5, { see: 0.38 }, 'glasses_magnify', 0xffe0a0, 'krtica'],
  ['krt_boo', 'boots', 'Tragačeve čizmice', '🗺️', 5, { dig: 0.304 }, '', 0x7a5a25, 'krtica'],
  ['krt_cha', 'charm', 'Zlatni ključić', '🗺️', 5, { luck: 0.06 }, '', 0xffd24a, 'krtica'],
  // relikvije: samo iz škrinja bosova u dubokim tamnicama; zadnje je njihova posebna moć
  ['rel_ope_ves', 'vest', 'Oklop zapovjednika', '🧱', 5, { dig: 0.35 }, 'vest_reflect', 0xb8583a, null, 'N'],
  ['rel_ope_col', 'collar', 'Ključarska ogrlica', '🗝️', 5, { bark: 0.44 }, 'collar_bells', 0xc9a24a, null, 'N'],
  ['rel_led_boo', 'boots', 'Čizme ledenih staza', '🧊', 5, { speed: 0.09 }, '', 0xbfeaff, null, 'O'],
  ['rel_led_hat', 'hat', 'Kruna mećave', '❄️', 5, { jump: 0.1 }, 'hat_helmet', 0xd9f2ff, null, 'O'],
  ['rel_kor_col', 'collar', 'Ogrlica od živog korijena', '🌿', 5, { sniff: 0.26 }, '', 0x6fae45, null, 'P'],
  ['rel_kor_cha', 'charm', 'Sjeme svijeta', '🌰', 5, { luck: 0.07 }, '', 0x9b6a3a, null, 'P'],
  ['rel_vrt_ves', 'vest', 'Plašt od divovskog lista', '🥬', 5, { buff: 0.36 }, 'vest_pockets', 0x5fa83c, null, 'Q'],
  ['rel_vrt_gla', 'glasses', 'Kap divovske rose', '💧', 5, { see: 0.44 }, 'glasses_magnify', 0x9fe6ff, null, 'Q'],
  ['rel_kri_gla', 'glasses', 'Kristalne oči', '💎', 5, { xp: 0.14 }, '', 0xb79bff, null, 'R'],
  ['rel_kri_cha', 'charm', 'Srce kristala', '🔮', 5, { pow: 0.1 }, '', 0x8f5cff, null, 'R'],
  ['rel_mra_hat', 'hat', 'Careva kruna', '👑', 5, { bones: 0.19 }, 'hat_helmet', 0xffd23f, null, 'S'],
  ['rel_mra_col', 'collar', 'Carev lanac', '⚜️', 5, { xp: 0.17 }, '', 0xe8c25a, null, 'S'],
  ['rel_obl_boo', 'boots', 'Olujne čizme', '⛈️', 5, { jump: 0.12 }, '', 0x5a6ab0, null, 'T'],
  ['rel_obl_cha', 'charm', 'Grom u boci', '🌩️', 5, { pow: 0.1 }, '', 0xffe45c, null, 'T'],
];
export const OSNOVE = Object.fromEntries(O.map(([id, slot, name, icon, od, impl, oblik, boja, komplet, relikvija]) => [id, { id, slot, name, icon, od, impl, oblik: oblik || id, boja, komplet: komplet || null, ...(relikvija ? { relikvija } : {}) }]));
export const UTORI = ['collar', 'vest', 'hat', 'glasses', 'boots', 'charm'];

// ---------------------------------------------------------------- ID ↔ PREDMET
const KLJUC = /^([a-z_]{3,12}):([tcurelmd])(\d\d)((?:[a-zA-Z][0-9a-z]){0,5}):([0-9a-z]{6})$/;
export const ID_DULJINA = 48;
export const jeNaden = (id) => typeof id === 'string' && id.includes(':');
const zaokruzi = (v) => Math.round(v * 1000) / 1000;

export function brojId(rng = Math.random) {
  let s = '';
  for (let i = 0; i < 6; i++) s += Math.floor(rng() * 36).toString(36);
  return s;
}

/** Rastavi id na dijelove i provjeri svako pravilo. Kriv ili izmišljen id vrati null. */
export function rastaviId(id) {
  const m = KLJUC.exec(String(id || ''));
  if (!m) return null;
  const osnova = Object.hasOwn(OSNOVE, m[1]) ? OSNOVE[m[1]] : null;
  const rarity = PO_SLOVU[m[2]];
  const lvl = Number(m[3]);
  if (!osnova || lvl < 1 || lvl > MAX_RAZINA) return null;
  const R = RIJETKOSTI[rarity];
  if (lvl < (R.odRazine || 1) || lvl < osnova.od) return null;
  if ((osnova.komplet || osnova.relikvija) && R.red < 4) return null;
  const dodaci = [];
  let moc = null;
  const bilo = new Set();
  for (let i = 0; i < m[4].length; i += 2) {
    const s = m[4][i];
    const q = parseInt(m[4][i + 1], 36);
    if (bilo.has(s)) return null;
    bilo.add(s);
    if (s >= 'A' && s <= 'Z') {
      if (moc || !R.moc || !Object.hasOwn(POSEBNE, s) || !mocMoze(s, osnova) || q !== 0) return null;
      moc = s;
    } else {
      if (moc || !Object.hasOwn(DODACI, s) || !mozeNa(DODACI[s], osnova)) return null;
      if (rarity === 'ancient' && q !== 35) return null;
      dodaci.push({ s, q });
    }
  }
  if (dodaci.length !== R.dodataka || !!moc !== !!R.moc) return null;
  return { osnova, rarity, lvl, dodaci, moc, br: m[5] };
}

export function slozi({ osnova, rarity, lvl, dodaci = [], moc = null, br }) {
  const b = typeof osnova === 'string' ? osnova : osnova.id;
  return `${b}:${RIJETKOSTI[rarity].slovo}${String(lvl).padStart(2, '0')}${dodaci.map((d) => d.s + d.q.toString(36)).join('')}${moc ? `${moc}0` : ''}:${br}`;
}

/** Koliko dodatak daje na toj razini. q je kvaliteta 0–35. */
export function dodatakVrijednost(s, lvl, rarity, q) {
  const d = DODACI[s];
  const v = d.max * razinaMnozi(lvl) * RIJETKOSTI[rarity].jacina * (0.6 + 0.4 * (q / 35));
  return d.a || d.cijeli ? Math.max(1, Math.round(v)) : zaokruzi(v);
}

const cache = new Map();
/** Predmet iz id-ja u istom obliku kao zapisi u ITEMS (plus lvl, dodaci, moc, komplet, fx). */
export function izId(id) {
  const c = cache.get(id);
  if (c !== undefined) return c;
  const r = rastaviId(id);
  let it = null;
  if (r) {
    const { osnova: o, rarity, lvl } = r;
    const R = RIJETKOSTI[rarity];
    const mult = {};
    const fx = {};
    const attrs = {};
    const dodaj = (k, v) => {
      if (k === 'bag') mult.bag = (mult.bag || 0) + v;
      else if (k === 'luck' || k === 'pow' || k === 'cdr') fx[k] = zaokruzi((fx[k] || 0) + v);
      else mult[k] = zaokruzi((mult[k] || 1) + v);
    };
    for (const [k, max] of Object.entries(o.impl)) {
      const v = max * razinaMnozi(lvl) * R.jacina;
      dodaj(k, k === 'bag' ? Math.max(1, Math.round(v)) : zaokruzi(v));
    }
    const dodaci = r.dodaci.map(({ s, q }) => {
      const v = dodatakVrijednost(s, lvl, rarity, q);
      const d = DODACI[s];
      if (d.a) attrs[d.a] = (attrs[d.a] || 0) + v;
      else dodaj(d.k, v);
      return { s, q, v };
    });
    const pfx = r.moc ? mocFx(r.moc, R.moc) : null;
    // ime: posebna moć, dio kompleta ili najkvalitetniji dodatak
    let name = o.name;
    if (r.moc) name = `${o.name} „${POSEBNE[r.moc].name}”`;
    else if (rarity === 'trash') name = `${o.name} iz ropotarnice`;
    else if (!o.komplet && !o.relikvija && dodaci.length) name = `${o.name} ${DODACI[[...dodaci].sort((a, b) => b.q - a.q)[0].s].ime}`;
    it = {
      id, naden: true, osnova: o.id, slot: o.slot, rarity, lvl, name, icon: o.icon, desc: R.desc,
      stats: mult, dodaci, moc: r.moc, komplet: o.komplet,
      vrijednost: Math.round(R.vrijednost * (0.4 + 0.6 * (lvl / MAX_RAZINA)) * (o.komplet || o.relikvija ? 1.3 : 1)),
      ...(o.relikvija ? { relikvija: true, vezano: true } : {}), // relikvija se ne poklanja i ne prodaje: svaki pas mora do bosa
    };
    if (Object.keys(attrs).length) it.attrs = attrs;
    const sve = [];
    if (Object.keys(fx).length) sve.push(fx);
    if (pfx) sve.push(pfx);
    if (sve.length) it.fx = sve;
  }
  if (cache.size > 3000) cache.clear();
  cache.set(id, it);
  return it;
}

/** Katalog opreme koji zna i nađene predmete: katalog[id] radi za oba, a Object.keys daje samo katalog. */
export function sNadenim(katalog) {
  return new Proxy(katalog, {
    get: (t, k, r) => (typeof k === 'string' && !Object.hasOwn(t, k) && k.includes(':') ? izId(k) || undefined : Reflect.get(t, k, r)),
  });
}

// ---------------------------------------------------------------- IZGLED NA PSU
// Kroz mrežu i do modela ide kratki opis: „hat_sum.e” ili „hat_cap” (bez brojki predmeta).
export const SJAJ_JACINA = { e: 0.16, l: 0.3, m: 0.38, d: 0.46 };
export const SJAJ = { e: RIJETKOSTI.epic.color, l: RIJETKOSTI.legendary.color, m: RIJETKOSTI.mythic.color, d: RIJETKOSTI.ancient.color };
export function izgledOpreme(id) {
  if (!jeNaden(id)) return String(id || '');
  const it = izId(id);
  if (!it) return '';
  const s = RIJETKOSTI[it.rarity].slovo;
  return SJAJ[s] ? `${it.osnova}.${s}` : it.osnova;
}
export function citajIzgled(t) {
  const [id, s] = izgledOpreme(t).split('.');
  return { id, sjaj: SJAJ[s] || null, jacina: SJAJ_JACINA[s] || 0 };
}

// ---------------------------------------------------------------- KOMPLETI NA PSU
/** Broj različitih dijelova po kompletu i učinci koji vrijede. equipped = { utor: id } */
export function kompletiNaPsu(equipped = {}) {
  const n = {};
  for (const id of Object.values(equipped)) {
    const k = jeNaden(id) ? izId(id)?.komplet : null;
    if (k) n[k] = (n[k] || 0) + 1;
  }
  return Object.entries(n).map(([k, broj]) => ({
    komplet: KOMPLETI[k],
    broj,
    fx: Object.entries(KOMPLETI[k].bonus).filter(([treba]) => broj >= Number(treba)).map(([, fx]) => fx),
  }));
}

// ---------------------------------------------------------------- PLIJEN
// Težine rijetkosti prije sreće. Prikazuju se i u igri („Rijetkosti” u radionici).
export const TEZINE = { trash: 20, common: 34, uncommon: 27, rare: 13, epic: 4.6, legendary: 1.1, mythic: 0.24, ancient: 0.06 };
// Jamstvo: predmet za redom bez rijetkog odnosno legendarnog; sljedeći je sigurno takav.
export const JAMSTVO = { rare: 8, legendary: 60 };

// p: šansa, min: najslabija rijetkost, sreca: množi težine od rijetkog naviše, dan: nakon toliko puta u danu šansa pada na trećinu
export const IZVORI = {
  kopanje: { name: 'Rupe s blagom', icon: '⛏️', p: 0.2, sreca: 1, dan: 25 },
  skrinja: { name: 'Škrinje u svijetu', icon: '🧰', p: 1, min: 'uncommon', sreca: 1.5 },
  quest: { name: 'Questovi', icon: '📜', p: 1, min: 'common', sreca: 1.3 },
  igra: { name: 'Sport i mini igre', icon: '🏅', p: 0.3, sreca: 1, dan: 8 },
  medalja: { name: 'Nova medalja', icon: '🥇', p: 1, min: 'uncommon', sreca: 1.8 },
  tajna: { name: 'Skrivene tajne', icon: '🔎', p: 1, min: 'uncommon', sreca: 2 },
  dnevni: { name: 'Svi dnevni zadaci', icon: '🌟', p: 1, min: 'uncommon', sreca: 2 },
  tamnica: { name: 'Tamnice', icon: '🗝️', p: 1, min: 'uncommon', sreca: 2.5 },
  tamnica_prva: { name: 'Tamnica prvi put', icon: '🗝️', p: 1, min: 'rare', sreca: 3 },
  otimac: { name: 'Otjerani otimači', icon: '🛡️', p: 0.25, sreca: 1, dan: 6 },
  pohod: { name: 'Pohodi čopora', icon: '🌀', p: 1, min: 'uncommon', sreca: 2.5, dan: 6 },
  duboka_skrinja: { name: 'Odmorišta u dubokim tamnicama', icon: '🔥', p: 0.6, min: 'uncommon', sreca: 2, dan: 9 },
  duboka: { name: 'Bosovi dubokih tamnica', icon: '🕯️', p: 1, min: 'rare', sreca: 3, dan: 4 },
};

/** Šanse po rijetkosti (zbroj 1) za psa te razine. */
export function sanse(izvor, razina, luck = 0) {
  const I = IZVORI[izvor] || IZVORI.kopanje;
  const minRed = redRijetkosti(I.min || 'trash');
  const mno = (I.sreca || 1) * (1 + Math.max(0, luck));
  const w = {};
  let s = 0;
  for (const r of RIJ_REDOM) {
    const R = RIJETKOSTI[r];
    if (R.red < minRed || razina < (R.odRazine || 1)) continue;
    w[r] = TEZINE[r] * (R.red >= 3 ? mno : 1);
    s += w[r];
  }
  for (const r of Object.keys(w)) w[r] /= s;
  return w;
}

export function bacajRijetkost(izvor, razina, { luck = 0, bezR = 0, bezL = 0, rng = Math.random } = {}) {
  const w = sanse(izvor, razina, luck);
  let min = 0;
  if (bezL + 1 >= JAMSTVO.legendary && w.legendary) min = 5;
  else if (bezR + 1 >= JAMSTVO.rare) min = 3;
  const e = Object.entries(w).filter(([r]) => redRijetkosti(r) >= min);
  let x = rng() * e.reduce((a, [, v]) => a + v, 0);
  for (const [r, v] of e) if ((x -= v) < 0) return r;
  return e[e.length - 1][0];
}

const biraj = (list, rng) => list[Math.floor(rng() * list.length)];

function novaKvaliteta(rarity, rng) {
  return rarity === 'ancient' ? 35 : Math.floor(rng() * 36);
}
export function moguciDodaci(osnova, osim = []) {
  return Object.keys(DODACI).filter((s) => mozeNa(DODACI[s], osnova) && !osim.includes(s));
}

/** Novi predmet: vrati id. slot i osnova su neobavezni. */
export function noviPredmet({ razina, rarity, slot = null, osnova = null, rng = Math.random }) {
  const R = RIJETKOSTI[rarity];
  const lvl = Math.max(1, Math.min(MAX_RAZINA, Math.round(Math.max(razina, R.odRazine || 1))));
  let o = osnova ? OSNOVE[osnova] : null;
  if (!o) {
    const u = slot || biraj(UTORI, rng);
    const sve = Object.values(OSNOVE).filter((x) => x.slot === u && x.od <= lvl && !x.relikvija);
    const kom = R.red >= 4 && rng() < 0.3;
    let izbor = sve.filter((x) => !!x.komplet === kom);
    // obične osnove: tri najnovije za tu razinu, da stare ne iskaču zauvijek
    if (!kom) izbor = izbor.sort((a, b) => b.od - a.od).slice(0, 3);
    o = biraj(izbor, rng);
  }
  const dodaci = [];
  let osobina = 0;
  while (dodaci.length < R.dodataka) {
    const s = biraj(moguciDodaci(o, dodaci.map((d) => d.s)), rng);
    // najviše dvije osobine na jednom predmetu
    if (DODACI[s].a && ++osobina > 2) {
      osobina = 2;
      continue;
    }
    dodaci.push({ s, q: novaKvaliteta(rarity, rng) });
  }
  const moc = R.moc ? biraj(Object.keys(POSEBNE).filter((s) => mocMoze(s, o)), rng) : null;
  return slozi({ osnova: o, rarity, lvl, dodaci, moc, br: brojId(rng) });
}

/** Razina plijena oko razine psa: najčešće ista, ponekad malo ispod ili do dvije iznad. */
export function razinaPlijena(razina, rng = Math.random) {
  const x = rng();
  const d = x < 0.15 ? -3 : x < 0.35 ? -2 : x < 0.55 ? -1 : x < 0.85 ? 0 : x < 0.95 ? 1 : 2;
  return Math.max(1, Math.min(MAX_RAZINA, razina + d));
}

// ---------------------------------------------------------------- KOVAČNICA
/** Promijeni jedan dodatak (kao začaravanje kod okultistice). Vrati novi id. */
export function prekuj(id, i, rng = Math.random) {
  const r = rastaviId(id);
  if (!r || !r.dodaci[i]) return null;
  const ostali = r.dodaci.filter((_, j) => j !== i);
  const osobina = ostali.filter((d) => DODACI[d.s].a).length;
  const izbor = moguciDodaci(r.osnova, r.dodaci.map((d) => d.s)).filter((s) => !(DODACI[s].a && osobina >= 2));
  const dodaci = r.dodaci.map((d, j) => (j === i ? { s: biraj(izbor, rng), q: novaKvaliteta(r.rarity, rng) } : d));
  return slozi({ ...r, dodaci });
}
export function podigniRazinu(id, razina) {
  const r = rastaviId(id);
  const lvl = Math.min(MAX_RAZINA, Math.floor(razina));
  return r && lvl > r.lvl ? slozi({ ...r, lvl }) : null;
}
export const sljedecaRijetkost = (rarity) => RIJ_REDOM[redRijetkosti(rarity) + 1] || null;
export const SPAJANJE = { treba: 3, najvise: 'epic' }; // tri epska → jedan legendarni; dalje samo nalaz
