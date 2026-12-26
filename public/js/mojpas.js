// „Moj pas”: igrač od fotografija svog psa napravi lika u igri.
// Ovdje je samo zajednički dio bez DOM-a i bez Three.js (koriste ga preglednik, Node server i Worker):
// provjera opisa psa, pretvaranje opisa u lika za createDog, analiza boja s fotografije
// i spajanje odgovora umjetne inteligencije s bojama s fotografije.

import { imeUredu } from './filter.js';

export const MOJ_ID = 'moj';

export const UZORCI = {
  plain: 'jednobojan',
  saddle: 'tamno sedlo na leđima',
  husky: 'haski (svijetla maska i trbuh)',
  malinois: 'tamna maska i njuška',
  mrlja: 'samo svijetla mrlja na prsima',
  tuxedo: 'svijetla prsa, trbuh i šape',
};
export const USI = { erect: 'stoje', big: 'velike, stoje', semi: 'napola stoje', fold: 'preklopljene pri vrhu', floppy: 'klempave' };
export const REPOVI = { saber: 'ravan', curl: 'zavijen preko leđa', bushy: 'gust, pahuljast', short: 'kratak' };

const IME_RE = /^[\p{L}\p{N} .'-]{1,16}$/u;
const clamp = (v, a, b, d) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d;
};
const boja = (v, d) => {
  if (typeof v === 'string' && /^#?[0-9a-f]{6}$/i.test(v.trim())) return parseInt(v.trim().replace('#', ''), 16);
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 0xffffff ? n : d;
};
const izbor = (v, popis, d) => (Object.prototype.hasOwnProperty.call(popis, v) ? v : d);

export const ZADANI_IZGLED = {
  v: 1,
  ime: 'Moj pas',
  spol: 'muško',
  pasmina: 'mješanac',
  boje: { coat: 0xb08a5e, light: 0xf1e6d4, dark: 0x3a2e25, ear: 0x8a6a48, eye: 0x4a3020, nose: 0x1c1a1a, tail: null, edge: null },
  uzorak: 'plain',
  usi: 'semi',
  rep: 'saber',
  velicina: 1,
  dlaka: 1,
  njuska: 1,
  lice: '',
};

// Opis psa dolazi od igrača (i preko mreže od drugih igrača), pa se uvijek čisti.
export function cistiMojPas(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const z = ZADANI_IZGLED;
  const b = raw.boje && typeof raw.boje === 'object' ? raw.boje : {};
  let ime = String(raw.ime || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
  if (!IME_RE.test(ime) || !imeUredu(ime)) ime = z.ime;
  let pasmina = String(raw.pasmina || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 30) || z.pasmina;
  if (!imeUredu(pasmina)) pasmina = z.pasmina;
  return {
    v: 1,
    ime,
    spol: raw.spol === 'ženka' ? 'ženka' : 'muško',
    pasmina,
    boje: {
      coat: boja(b.coat, z.boje.coat),
      light: boja(b.light, z.boje.light),
      dark: boja(b.dark, z.boje.dark),
      ear: boja(b.ear, z.boje.ear),
      eye: boja(b.eye, z.boje.eye),
      nose: boja(b.nose, z.boje.nose),
      tail: b.tail == null ? null : boja(b.tail, null),
      edge: b.edge == null ? null : boja(b.edge, null),
    },
    // „patch” je uzorak Kode (svijetla prsa, trbuh i šape); za „Moj pas” je to sad „mrlja” (samo prsa)
    uzorak: izbor(raw.uzorak === 'patch' ? 'mrlja' : raw.uzorak, UZORCI, z.uzorak),
    usi: izbor(raw.usi, USI, z.usi),
    rep: izbor(raw.rep, REPOVI, z.rep),
    velicina: Math.round(clamp(raw.velicina, 0.78, 1.18, 1) * 100) / 100,
    dlaka: Math.round(clamp(raw.dlaka, 0.9, 1.15, 1) * 100) / 100,
    njuska: Math.round(clamp(raw.njuska, 0.75, 1.35, 1) * 100) / 100,
    lice: raw.lice === 'light' ? 'light' : '',
    // udomljen iz stvarnog skloništa (upisan kod udomljenja): srce uz ime iznad psa
    ...(raw.udomljen ? { udomljen: 1 } : {}),
  };
}

const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');

// Opis → lik za createDog (isti oblik kao psi u content.js). Osobine su iste za svaki „moj pas”.
export function mojPasDef(izgled, osnova = {}) {
  const iz = cistiMojPas(izgled) || ZADANI_IZGLED;
  const fem = iz.spol === 'ženka';
  return {
    ...osnova,
    id: MOJ_ID,
    name: iz.ime,
    breed: iz.pasmina,
    sex: iz.spol,
    age: osnova.age || 'tvoj pas',
    emoji: '📸',
    perk: fem ? 'Tvoja je — tvoja prava psica, sada i u Brodu.' : 'Tvoj je — tvoj pravi pas, sada i u Brodu.',
    bio: `${iz.ime} je ${fem ? 'stigla' : 'stigao'} u Brod iz stvarnog svijeta (s tvojih fotografija ili iz Šapa po šapa). Svaki pas je poseban, pa ${fem ? 'ona' : 'on'} nema posebnu prednost, ali u svemu je ${fem ? 'solidna' : 'solidan'}.`,
    accent: hex(iz.boje.coat),
    colors: { coat: iz.boje.coat, light: iz.boje.light, dark: iz.boje.dark, ear: iz.boje.ear, eye: iz.boje.eye, nose: iz.boje.nose },
    look: {
      pattern: iz.uzorak,
      face: iz.lice || undefined,
      ears: iz.usi,
      tail: iz.rep,
      tailColor: iz.boje.tail ?? undefined,
      saddleEdge: iz.uzorak === 'saddle' ? iz.boje.edge ?? undefined : undefined,
      fluff: iz.dlaka,
      size: iz.velicina,
      snout: iz.njuska,
    },
    izgled: iz,
  };
}

// ------------------------------------------------------------------ boje s fotografije
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const dist2 = (a, b) => {
  // približno „ljudska” udaljenost boja (redmean)
  const rm = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
};
export const rgbBroj = ([r, g, b]) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
export const brojRgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

// Koliko boja nalikuje psećoj dlaci: sive, bijele, crne i smeđe/riđe da; zelena (trava),
// plava i ljubičasta (deke, nebo) gotovo ne.
export function nalikDlaci([r, g, b]) {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const sat = mx ? (mx - mn) / mx : 0;
  if (mx < 40) return 0.5; // sjene i tamna pozadina (crni pas i dalje prolazi, samo slabije)
  if (sat < 0.16) return 1;
  let h;
  const d = mx - mn;
  if (mx === r) h = ((g - b) / d) * 60;
  else if (mx === g) h = ((b - r) / d) * 60 + 120;
  else h = ((r - g) / d) * 60 + 240;
  if (h < 0) h += 360;
  if (h >= 8 && h <= 48) return sat > 0.75 ? 0.4 : 1;
  if (h > 48 && h <= 58) return 0.4;
  return sat < 0.25 ? 0.4 : 0.05;
}

// Glavne boje sa slike (k-means). Sredina slike vrijedi više jer je pas obično u sredini;
// jako zasićena zelena i plava (trava, nebo, deke) vrijede manje.
export function paletaSlike(px, w, h, k = 6) {
  const uzorci = [];
  const korak = Math.max(1, Math.floor(Math.sqrt((w * h) / 5000)));
  for (let y = 0; y < h; y += korak) {
    for (let x = 0; x < w; x += korak) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 128) continue;
      const c = [px[i], px[i + 1], px[i + 2]];
      const dx = (x / w - 0.5) * 2;
      const dy = (y / h - 0.52) * 2;
      let tez = Math.exp(-(dx * dx + dy * dy) * 2.6);
      tez *= nalikDlaci(c);
      uzorci.push({ c, tez });
    }
  }
  if (!uzorci.length) return [];
  // početna središta: raspoređena po svjetlini
  const poSvj = [...uzorci].sort((a, b) => lum(a.c) - lum(b.c));
  let sred = Array.from({ length: k }, (_, j) => [...poSvj[Math.floor(((j + 0.5) / k) * poSvj.length)].c]);
  let grupe = [];
  for (let it = 0; it < 10; it++) {
    const zbroj = sred.map(() => [0, 0, 0, 0]);
    for (const u of uzorci) {
      let best = 0;
      let bd = Infinity;
      for (let j = 0; j < sred.length; j++) {
        const d = dist2(u.c, sred[j]);
        if (d < bd) {
          bd = d;
          best = j;
        }
      }
      const z = zbroj[best];
      z[0] += u.c[0] * u.tez;
      z[1] += u.c[1] * u.tez;
      z[2] += u.c[2] * u.tez;
      z[3] += u.tez;
    }
    sred = zbroj.map((z, j) => (z[3] > 0 ? [z[0] / z[3], z[1] / z[3], z[2] / z[3]] : sred[j]));
    grupe = zbroj.map((z, j) => ({ c: sred[j], tez: z[3] }));
  }
  const ukupno = grupe.reduce((s, g) => s + g.tez, 0) || 1;
  return grupe
    .filter((g) => g.tez / ukupno > 0.02)
    .map((g) => ({ boja: rgbBroj(g.c), udio: g.tez / ukupno, svj: lum(g.c) }))
    .sort((a, b) => b.udio - a.udio);
}

// Spoji palete više fotografija u jednu.
export function spojiPalete(palete) {
  const sve = [];
  for (const p of palete) for (const b of p) sve.push({ ...b, udio: b.udio / palete.length });
  const out = [];
  for (const b of sve.sort((a, c) => c.udio - a.udio)) {
    const isti = out.find((o) => dist2(brojRgb(o.boja), brojRgb(b.boja)) < 2600);
    if (isti) isti.udio += b.udio;
    else out.push({ ...b });
  }
  return out.sort((a, b) => b.udio - a.udio).slice(0, 8);
}

// Najbliža boja s fotografije (ako je dovoljno blizu), inače ona koju je predložio model.
function prema(paleta, n, maxD = 30000) {
  if (n == null) return null;
  let best = null;
  let bd = Infinity;
  for (const p of paleta) {
    const d = dist2(brojRgb(p.boja), brojRgb(n));
    if (d < bd) {
      bd = d;
      best = p.boja;
    }
  }
  return best != null && bd < maxD ? best : n;
}

// Bez umjetne inteligencije: pogodi boje samo iz palete.
export function izPalete(paleta, staro = ZADANI_IZGLED) {
  const iz = cistiMojPas(staro) || { ...ZADANI_IZGLED };
  if (!paleta.length) return iz;
  const top = paleta.slice(0, 4);
  const coat = top[0];
  const svijetle = [...top].sort((a, b) => b.svj - a.svj);
  const tamne = [...top].sort((a, b) => a.svj - b.svj);
  iz.boje.coat = coat.boja;
  iz.boje.light = svijetle[0].svj > coat.svj + 25 ? svijetle[0].boja : posvijetli(coat.boja, 0.45);
  iz.boje.dark = tamne[0].svj < coat.svj - 25 ? tamne[0].boja : potamni(coat.boja, 0.55);
  iz.boje.ear = coat.boja;
  const kontrast = svijetle[0].svj - tamne[0].svj;
  const tamniUdio = paleta.filter((p) => p.svj < coat.svj - 40).reduce((s, p) => s + p.udio, 0);
  if (kontrast > 90 && tamniUdio > 0.12 && coat.svj > 120) iz.uzorak = 'saddle';
  else if (kontrast > 90 && coat.svj < 110) iz.uzorak = 'tuxedo';
  else iz.uzorak = 'plain';
  iz.lice = iz.uzorak === 'saddle' ? 'light' : '';
  return iz;
}

export function posvijetli(n, t) {
  return rgbBroj(brojRgb(n).map((v) => v + (255 - v) * t));
}
export function potamni(n, t) {
  return rgbBroj(brojRgb(n).map((v) => v * (1 - t)));
}

// ------------------------------------------------------------------ umjetna inteligencija
// Upit za model koji gleda fotografiju (Worker ga šalje na Workers AI).
export const AI_UPIT = `You see a photo that should show a dog. Describe ONLY the dog. Reply with ONLY this JSON, no other text:
{"pas":true|false,"pasmina":"breed guess in Croatian, max 3 words","spol":"muško|ženka|nepoznato","velicina":"mali|srednji|veliki","dlaka":"kratka|srednja|duga|kovrcava","usi":"stoje|velike|napola|preklopljene|klempave","rep":"ravan|zavijen|pahuljast|kratak","njuska":"kratka|srednja|duga","uzorak":"jednobojan|sedlo|haski|maska|mrlja_na_prsima|svijetla_prsa_i_sape","lice":"svijetlo|tamno|kao_tijelo","boje":{"tijelo":"#hex main body color","svijetla":"#hex lightest fur (chest, belly, legs)","tamna":"#hex darkest fur (saddle, mask, back)","usi":"#hex","rep":"#hex","oci":"#hex iris color"}}`;

const MAP = {
  usi: { stoje: 'erect', velike: 'big', napola: 'semi', preklopljene: 'fold', klempave: 'floppy' },
  rep: { ravan: 'saber', zavijen: 'curl', pahuljast: 'bushy', kratak: 'short' },
  uzorak: { jednobojan: 'plain', sedlo: 'saddle', haski: 'husky', maska: 'malinois', mrlja_na_prsima: 'mrlja', svijetla_prsa_i_sape: 'tuxedo' },
  velicina: { mali: 0.84, srednji: 1, veliki: 1.12 },
  dlaka: { kratka: 0.95, srednja: 1.02, duga: 1.1, kovrcava: 1.1 },
  njuska: { kratka: 0.8, srednja: 1, duga: 1.22 },
};

// Iz teksta modela izvuci JSON (zna dodati ```json … ```).
export function procitajAi(txt) {
  if (txt && typeof txt === 'object') return txt;
  const s = String(txt || '');
  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    return null;
  }
}

// Više odgovora (po jedan za svaku fotografiju) → jedan: za svako svojstvo pobjeđuje najčešći.
export function spojiAi(odgovori) {
  const psi = odgovori.filter((o) => o && o.pas !== false);
  if (!psi.length) return null;
  const glas = (k) => {
    const n = {};
    for (const o of psi) if (o[k] != null) n[o[k]] = (n[o[k]] || 0) + 1;
    return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const out = { pas: true };
  for (const k of ['pasmina', 'spol', 'velicina', 'dlaka', 'usi', 'rep', 'njuska', 'uzorak', 'lice']) out[k] = glas(k);
  out.boje = {};
  for (const k of ['tijelo', 'svijetla', 'tamna', 'usi', 'rep', 'oci']) {
    const v = psi.map((o) => o.boje?.[k]).find((x) => typeof x === 'string' && /^#?[0-9a-f]{6}$/i.test(x));
    if (v) out.boje[k] = v;
  }
  return out;
}

// smeđe, tamnosmeđe, jantarne, plave (haski), sivoplave
const OCI = [0x5a3a22, 0x3c2a1e, 0xa8742a, 0x6ec6ff, 0x7d93a8];

// Odgovor modela + paleta s fotografija → opis psa.
export function izAnalize(ai, paleta, staro = ZADANI_IZGLED) {
  const iz = paleta?.length ? izPalete(paleta, staro) : cistiMojPas(staro) || { ...ZADANI_IZGLED };
  if (!ai) return iz;
  if (ai.pasmina && typeof ai.pasmina === 'string') iz.pasmina = ai.pasmina.slice(0, 30);
  if (ai.spol === 'ženka' || ai.spol === 'muško') iz.spol = ai.spol;
  if (MAP.usi[ai.usi]) iz.usi = MAP.usi[ai.usi];
  if (MAP.rep[ai.rep]) iz.rep = MAP.rep[ai.rep];
  if (MAP.uzorak[ai.uzorak]) iz.uzorak = MAP.uzorak[ai.uzorak];
  if (MAP.velicina[ai.velicina]) iz.velicina = MAP.velicina[ai.velicina];
  if (MAP.dlaka[ai.dlaka]) iz.dlaka = MAP.dlaka[ai.dlaka];
  if (MAP.njuska[ai.njuska]) iz.njuska = MAP.njuska[ai.njuska];
  if (iz.usi === 'erect' && iz.velicina >= 1.1) iz.usi = 'big';
  if (ai.lice) iz.lice = ai.lice === 'svijetlo' ? 'light' : '';
  const b = ai.boje || {};
  const p = paleta || [];
  const c = (k) => (b[k] ? boja(b[k], null) : null);
  const tijelo = prema(p, c('tijelo'));
  const svijetla = prema(p, c('svijetla'));
  const tamna = prema(p, c('tamna'));
  if (tijelo != null) iz.boje.coat = tijelo;
  if (svijetla != null) iz.boje.light = svijetla;
  if (tamna != null) iz.boje.dark = tamna;
  // isti svijetli dio i tijelo: svijetli malo posvijetli da se šare vide
  if (dist2(brojRgb(iz.boje.light), brojRgb(iz.boje.coat)) < 1500) iz.boje.light = posvijetli(iz.boje.coat, 0.5);
  if (dist2(brojRgb(iz.boje.dark), brojRgb(iz.boje.coat)) < 1500) iz.boje.dark = potamni(iz.boje.coat, 0.55);
  const usi = prema(p, c('usi'), 12000);
  iz.boje.ear = usi ?? iz.boje.coat;
  const rep = prema(p, c('rep'), 12000);
  iz.boje.tail = rep != null && rep !== iz.boje.coat ? rep : null;
  // oči su premale za fotografiju: boja modela svede se na najbližu pravu boju psećih očiju
  const oci = c('oci');
  iz.boje.eye = oci == null ? 0x4a3020 : OCI.reduce((a, o) => (dist2(brojRgb(o), brojRgb(oci)) < dist2(brojRgb(a), brojRgb(oci)) ? o : a), OCI[0]);
  // haski i sedlo imaju svjetliji prijelaz oko tamnog dijela
  iz.boje.edge = iz.uzorak === 'saddle' && iz.lice === 'light' ? rgbBroj(brojRgb(iz.boje.dark).map((v, i) => (v + brojRgb(iz.boje.coat)[i]) / 2)) : null;
  return cistiMojPas(iz);
}

// ------------------------------------------------------------------ pas iz aplikacije Šapa po šapa
// Aplikacija ima avatar psa (oblik kao D.lookFor u aplikaciji: build, muzzle 0-1, ears, tail, coat,
// pattern, c1 dlaka, c2 tamna, c3 svijetla, c4 palež, eye) i pošalje ga uz ime, spol i pasminu
// kad igrač poveže psa kodom. Ovdje se to pretvara u opis za „Moj pas”.
const APP_VELICINA = { xs: 0.8, s: 0.88, m: 1, l: 1.1, xl: 1.18 };
const APP_GRADA = { toy: 0.8, slim: 0.92, long: 0.92, medium: 1, stocky: 1, athletic: 1.04, fluffy: 1.06, giant: 1.18 };

export function izgledIzAplikacije(pas, staro = null) {
  if (!pas || typeof pas !== 'object') return null;
  const look = pas.look && typeof pas.look === 'object' ? pas.look : {};
  const s = (v) => String(v || '').toLowerCase();
  const pattern = s(look.pattern);
  const ears = s(look.ears);
  const tail = s(look.tail);
  const coat = s(look.coat);
  const spol = pas.spol === 'f' || pas.spol === 'ženka' ? 'ženka' : 'muško';
  const osnovno = { ime: pas.ime, spol, pasmina: pas.pasmina };
  // igrač je psa već napravio iz fotografija: zadrži taj izgled, preuzmi ime, spol i pasminu
  if (staro) return cistiMojPas({ ...staro, ...osnovno });
  const c1 = boja(look.c1, ZADANI_IZGLED.boje.coat);
  const uzorak = pattern.includes('husky') ? 'husky' : pattern.includes('saddle') ? 'saddle' : pattern.includes('mask') ? 'malinois' : pattern.includes('tux') ? 'tuxedo' : pattern.includes('chest') || pattern.includes('pied') ? 'patch' : 'plain';
  const usi = ears === 'bat' ? 'big' : ears === 'prick' ? 'erect' : ears === 'half' ? 'semi' : ears === 'button' || ears === 'rose' ? 'fold' : ears ? 'floppy' : 'semi';
  const rep = ['curl', 'sickle', 'plume'].includes(tail) ? 'curl' : ['bob', 'docked'].includes(tail) ? 'short' : ['otter', 'feather'].includes(tail) ? 'bushy' : 'saber';
  const muzzle = Number(look.muzzle);
  return cistiMojPas({
    ...osnovno,
    boje: {
      coat: c1,
      light: boja(look.c3, 0xf1e6d4),
      dark: boja(look.c2, potamni(c1, 0.55)),
      ear: boja(look.c2, potamni(c1, 0.25)),
      eye: boja(look.eye, ZADANI_IZGLED.boje.eye),
      nose: boja(look.nose, ZADANI_IZGLED.boje.nose),
      tail: null,
      edge: null,
    },
    uzorak,
    usi,
    rep,
    velicina: APP_VELICINA[pas.velicina] || APP_GRADA[s(look.build)] || 1,
    dlaka: ['fluffy', 'long', 'curly', 'silky'].includes(coat) ? 1.12 : coat === 'wire' ? 1.05 : 1,
    njuska: Number.isFinite(muzzle) ? 0.75 + Math.max(0, Math.min(1, muzzle)) * 0.6 : 1,
    lice: uzorak === 'husky' ? 'light' : '',
  });
}

// ------------------------------------------------------------------ psi iz skloništa
// Worker nema piksele fotografije (samo model), pa se boje biraju s popisa stvarnih boja dlake.
const DLAKA = {
  black: 0x201e20, 'dark grey': 0x4a4a4e, grey: 0x8a8c90, 'silver': 0xb9b6b0, white: 0xf4f0e8, cream: 0xead7b4,
  yellow: 0xdcb97c, golden: 0xc98f47, 'light brown': 0xb08254, tan: 0xb5844e, red: 0xa85a2a, brown: 0x6b4428, 'dark brown': 0x3f2a1e,
};
export const upitSklonista = (pasmina) => `The photo shows a dog from an animal shelter${pasmina ? ` (breed in Croatian: ${pasmina})` : ''}. Describe ONLY the dog's look. Reply with ONLY this JSON, no other text:
{"pas":true|false,"pasmina":"breed guess in Croatian, max 3 words, lowercase","velicina":"mali|srednji|veliki","dlaka":"kratka|srednja|duga|kovrcava","usi":"stoje (both pointy, fully upright)|napola (upright, only tip bent)|preklopljene (small, folded forward)|klempave (hanging down beside the head)","rep":"ravan|zavijen|pahuljast|kratak","njuska":"kratka|srednja|duga","boje":{"tijelo":"X","njuska":"X","celo":"X","prsa":"X","sape":"X","ledja":"X","usi":"X"},"oci":"brown|dark|amber|blue"}
Every X must be one of: ${Object.keys(DLAKA).join(', ')}. "tijelo" is the color that covers most of the body, "njuska" is the muzzle, "celo" the forehead, "prsa" the chest, "sape" the paws, "ledja" the back. For ears choose only the first word. Floppy ears hanging down are "klempave".`;

/** Odgovor na upitSklonista → izgled. pasmina = što piše sklonište (važnije od pogađanja). */
export function izgledSklonista(ai, pasmina, staro) {
  const iz = cistiMojPas({ ...ZADANI_IZGLED, ...staro });
  if (!ai || !iz) return iz;
  const rijec = (v) => String(v || '').trim().split(/[\s(]/)[0];
  for (const k of ['usi', 'rep']) if (MAP[k][rijec(ai[k])]) iz[k] = MAP[k][rijec(ai[k])];
  for (const k of ['velicina', 'dlaka', 'njuska']) if (MAP[k][ai[k]]) iz[k] = MAP[k][ai[k]];
  const rasa = `${pasmina || ai.pasmina || ''}`.toLowerCase();
  if (/bernard|labrador|gonič|retriver|kokeršpanijel|cane corso|jazav/.test(rasa) && iz.usi !== 'fold') iz.usi = 'floppy';
  if (/bernard|cane corso|šarplan|azijsk|kavkask|tornjak/.test(rasa)) iz.velicina = 1.18;
  const b = ai.boje || {};
  const c = (k, d) => DLAKA[b[k]] ?? d;
  const sv = (n) => lum(brojRgb(n));
  const tijelo = c('tijelo', iz.boje.coat);
  const bijelo = ['white', 'cream', 'silver'];
  const prsa = c('prsa', tijelo);
  const sape = c('sape', prsa);
  const ledja = c('ledja', tijelo);
  const njuska = c('njuska', tijelo);
  const svijetla = [prsa, sape, njuska].sort((x, y) => sv(y) - sv(x))[0];
  const tamna = [ledja, njuska, c('celo', tijelo), c('usi', tijelo)].sort((x, y) => sv(x) - sv(y))[0];
  iz.boje.coat = tijelo;
  iz.boje.light = sv(svijetla) > sv(tijelo) + 12 ? svijetla : posvijetli(tijelo, 0.12);
  iz.boje.dark = sv(tamna) < sv(tijelo) - 12 ? tamna : potamni(tijelo, 0.3);
  iz.boje.ear = c('usi', tijelo);
  iz.boje.tail = null;
  iz.boje.edge = null;
  iz.lice = sv(njuska) > sv(c('celo', tijelo)) + 25 ? 'light' : '';
  if (sv(ledja) < sv(tijelo) - 30) iz.uzorak = 'saddle';
  else if (bijelo.includes(b.prsa) && bijelo.includes(b.sape) && !bijelo.includes(b.tijelo)) iz.uzorak = iz.lice && /hask|husk|malamut/.test(rasa) ? 'husky' : 'tuxedo';
  else if (sv(prsa) > sv(tijelo) + 40 || sv(sape) > sv(tijelo) + 40) iz.uzorak = sv(njuska) < sv(tijelo) + 10 ? 'patch' : 'tuxedo';
  else if (sv(njuska) < sv(tijelo) - 35) iz.uzorak = 'malinois';
  else iz.uzorak = 'plain';
  iz.boje.eye = { blue: 0x6ec6ff, amber: 0xa8742a, dark: 0x3c2a1e }[ai.oci] ?? 0x5a3a22;
  if (iz.usi === 'erect' && iz.velicina >= 1.1 && /njema|belgij/.test(rasa)) iz.usi = 'big';
  return cistiMojPas(iz);
}
