// Osam čuda Divljine: velike igračke za istraživače, po jedna u svakom kraju. Ovdje su podaci i čiste
// funkcije (bez Three.js i bez igre), da ih koriste svijet, igra, sadržaj i testovi.
// Mjesta na karti su u divljina-krajevi.js (CUDA, METE).
import { CUDA, METE } from './divljina-krajevi.js';

export { CUDA, METE };
export const CUDO = Object.fromEntries(CUDA.map((c) => [c.id.slice(5), c])); // 'klavir' → mjesto
export const CUDA_IDS = Object.keys(CUDO);
export const VATRISTE_CUDA = { fico: { x: 8.2, z: 14.2 }, ploca: { x: 11.4, z: 12.6 }, vatromet: { x: 12, z: -9 } };

// ------------------------------------------------------------------ napredak
/** Stanje čuda u napretku: dodaje polja koja stari napredak nema i miče nepoznato. */
export function popraviCuda(s) {
  const o = s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  const cisti = (l, popis) => (Array.isArray(l) ? [...new Set(l)].filter((id) => popis.includes(id)) : []);
  o.nadjeno = cisti(o.nadjeno, CUDA_IDS);
  o.napitci = cisti(o.napitci, NAPITCI.map((n) => n.id));
  o.pjesma = Number.isInteger(o.pjesma) && o.pjesma >= 0 ? o.pjesma : 0;
  return o;
}

// ------------------------------------------------------------------ divovski klavir
// Bijele tipke idu s lijeva na desno (+x), crne su između njih, na sjevernoj strani.
export const KLAVIR = { sirina: 2.3, duzina: 8, crnaS: 1.3, crnaD: 4.2 };
const POLUTON = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16]; // C4 … E5
export const BOJE_TIPKI = [0xff5a5a, 0xff9a3d, 0xffd23f, 0x7ddc5a, 0x3fc9b0, 0x4aa8ff, 0x8f7bff, 0xff7ac8, 0xff5a5a, 0xff9a3d];
export const TIPKE = (() => {
  const { sirina: s, duzina: d, crnaS, crnaD } = KLAVIR;
  const n = POLUTON.length;
  const x0 = (-n * s) / 2;
  const bijele = POLUTON.map((p, i) => ({ i, p, crna: false, x: x0 + (i + 0.5) * s, z: 0, w: s, d }));
  const crne = [];
  for (let i = 0; i < n - 1; i++) {
    if (POLUTON[i + 1] - POLUTON[i] !== 2) continue;
    crne.push({ i: n + crne.length, p: POLUTON[i] + 1, crna: true, x: x0 + (i + 1) * s, z: -(d - crnaD) / 2, w: crnaS, d: crnaD });
  }
  return [...bijele, ...crne];
})();
export const frekvencija = (poluton) => 261.63 * 2 ** (poluton / 12);
/** Tipka na lokalnoj točki (x, z), ili -1. Crne su iznad bijelih. */
export function tipkaNa(x, z) {
  for (let k = TIPKE.length - 1; k >= 0; k--) {
    const t = TIPKE[k];
    if (Math.abs(x - t.x) <= t.w / 2 && Math.abs(z - t.z) <= t.d / 2) return t.i;
  }
  return -1;
}
// pjesme kao redni brojevi bijelih tipki (0 = C)
export const PJESME = [
  { ime: 'Blistaj, blistaj, zvijezdo mala', note: [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0] },
  { ime: 'Bratec Martin', note: [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4] },
  { ime: 'Oda radosti', note: [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1] },
];

// ------------------------------------------------------------------ skakutave gljive
// Klobuci se penju spiralom; sa svakog se odskoči do idućeg. h = visina klobuka.
export const ODSKOK = { obican: 13, jaki: 15.5 };
export const KLOBUCI = (() => {
  const out = [];
  let a = 0.5;
  const visine = [0.8, 1.5, 2.5, 3.6, 4.8, 6, 7.2, 8.4];
  visine.forEach((h, i) => {
    const R = 11.5 - i * 0.95;
    out.push({ x: Math.cos(a) * R, z: Math.sin(a) * R, h, r: 1.75 });
    a += 5.2 / (R - 0.5);
  });
  return out;
})();
// zvjezdice lebde iznad klobuka, na vrhu odskoka
export const ZVJEZDICE = KLOBUCI.map((k) => ({ x: k.x, y: k.h + 3.2, z: k.z }));

// ------------------------------------------------------------------ cirkuski top
export const TOP = { g: 14, nagib: 0.87, min: 17, max: 37, usta: 2.6 };
/** Jedan korak leta. s = { x, y, z, vx, vy, vz } */
export function korakLeta(s, dt) {
  s.vy -= TOP.g * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.z += s.vz * dt;
}
export function hitac(x, y, z, smjer, snaga) {
  const v = Math.cos(TOP.nagib) * snaga;
  return { x, y, z, vx: Math.sin(smjer) * v, vy: Math.sin(TOP.nagib) * snaga, vz: Math.cos(smjer) * v };
}
/** Gdje hitac padne na tlo (visina tla iz funkcije tlo). */
export function doskok(s0, tlo) {
  const s = { ...s0 };
  for (let i = 0; i < 400; i++) {
    korakLeta(s, 0.03);
    if (s.vy < 0 && s.y <= tlo(s.x, s.z)) break;
  }
  return { x: s.x, z: s.z };
}
/** Meta na točki (x, z), ili null. */
export const metaNa = (x, z) => METE.find((m) => Math.hypot(m.x - x, m.z - z) < m.r) || null;

// ------------------------------------------------------------------ vodeni tobogan
// Lokalne koordinate prema sredini tornja; y je visina iznad tla tornja. Dva i četvrt kruga pa u jezero.
export const TOBOGAN = { R: 6, krugova: 2.25, vrh: 16, kraj: 4.4, izlaz: 26, dno: 0.4, korak: 0.5, sirina: 1.25 };
export function stazaTobogana() {
  const T = TOBOGAN;
  const pts = [];
  const od = -T.krugova * Math.PI * 2;
  const n = 90;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const a = od * (1 - k);
    pts.push([Math.cos(a) * T.R, T.vrh + (T.kraj - T.vrh) * k, Math.sin(a) * T.R]);
  }
  for (let i = 1; i <= 26; i++) {
    const k = i / 26;
    pts.push([T.R, T.kraj + (T.dno - T.kraj) * (k * (1.35 - 0.35 * k)), T.izlaz * k]);
  }
  // jednaki razmaci
  const out = [];
  let ostatak = 0;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (let s = ostatak; s < L; s += T.korak) {
      const k = s / L;
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
    }
    ostatak = (Math.ceil((L - ostatak) / T.korak - 1e-9) * T.korak + ostatak) - L;
  }
  return out;
}
// gumene patkice: [koliko daleko niz stazu 0–1, pomak lijevo-desno -1..1]
export const PATKICE = [[0.12, 0.7], [0.2, -0.7], [0.28, 0], [0.36, 0.8], [0.45, -0.8], [0.54, 0.5], [0.62, -0.5], [0.71, 0.8], [0.8, -0.7], [0.88, 0]];

// ------------------------------------------------------------------ dinosaur Dinko
export const DINKO = { R: 19, brzina: 2.2, sjedalo: 5.15 };
/** Gdje je Dinko u trenutku ms. Računa se iz sata, pa je svim psima na istom mjestu. */
export function dinkoNa(ms) {
  const krug = (2 * Math.PI * DINKO.R) / DINKO.brzina;
  const a = (((ms / 1000) % krug) / krug) * Math.PI * 2;
  return { x: Math.cos(a) * DINKO.R, z: Math.sin(a) * DINKO.R, ry: Math.atan2(-Math.sin(a), Math.cos(a)), a };
}

// ------------------------------------------------------------------ leteći tanjur
export const TANJUR = { vrijeme: 120, doseg: 105, najnize: 4, najvise: 24, brzina: 15, zraka: 4.2, zrakaVisina: 10 };
export const KRISTALI = [[24, 0.4], [38, 1.5], [52, 2.6], [66, 3.5], [46, 4.6], [74, 5.6]].map(([d, a]) => ({ x: Math.sin(a) * d, z: Math.cos(a) * d }));

// ------------------------------------------------------------------ čarobni kotlić
export const NAPITAK_S = 90;
export const NAPITCI = [
  { id: 'div', ime: 'Divovski napitak', icon: '🦣', boja: 0xff6a4a, skala: 2.6, opis: 'Najveći pas na svijetu! Zemlja se trese pod šapama.' },
  { id: 'mini', ime: 'Mišji napitak', icon: '🐭', boja: 0x5ab8ff, skala: 0.38, opis: '{Smanjio|Smanjila} si se! Trava je sad prava šuma.' },
  { id: 'balon', ime: 'Mjehurić-napitak', icon: '🫧', boja: 0xb8f0ff, skala: 1, tezina: 0.28, opis: '{Lagan|Lagana} si kao mjehurić. Skoči i lebdi!' },
  { id: 'duga', ime: 'Dugin napitak', icon: '🌈', boja: 0xff8ae0, skala: 1, opis: 'Kud god trčiš, za tobom ostaje duga.' },
];
export const NAPITAK = Object.fromEntries(NAPITCI.map((n) => [n.id, n]));
/** Stolići s napitcima oko kotlića (lokalno). */
export const STOLICI = NAPITCI.map((n, i) => ({ id: n.id, x: Math.cos(0.4 + i * 0.78) * 5.2, z: Math.sin(0.4 + i * 0.78) * 5.2 }));

// ------------------------------------------------------------------ divovski snjegović
// Tri grude: donja, srednja i glava. r = koliko mora narasti, y = gdje joj je sredina na snjegoviću.
export const GRUDE = [{ r: 1.5, y: 1.3 }, { r: 1.1, y: 3.35 }, { r: 0.8, y: 4.9 }];
export const GRUDA = { pocetak: 0.4, raste: 0.05, polje: 18, krug: 2.2 };
/**
 * Pas gura grudu. s = { x, z, vx, vz, r } lokalno, pas = { x, z, vx, vz }, treba = ciljni polumjer.
 * Vraća put koji je gruda prešla.
 */
export function korakGrude(s, pas, treba, dt) {
  const dx = s.x - pas.x;
  const dz = s.z - pas.z;
  const d = Math.hypot(dx, dz) || 1e-4;
  const dodir = s.r + 0.5;
  if (d < dodir) {
    const nx = dx / d;
    const nz = dz / d;
    s.x = pas.x + nx * dodir;
    s.z = pas.z + nz * dodir;
    const v = Math.max(1.2, Math.hypot(pas.vx, pas.vz)) * 1.05;
    s.vx = nx * v;
    s.vz = nz * v;
  }
  const px = s.vx * dt;
  const pz = s.vz * dt;
  s.x += px;
  s.z += pz;
  const k = Math.exp(-dt * 2.2);
  s.vx *= k;
  s.vz *= k;
  // rub polja vraća grudu prema sredini
  const R = Math.hypot(s.x, s.z);
  const max = GRUDA.polje - s.r;
  if (R > max) {
    s.x *= max / R;
    s.z *= max / R;
    s.vx = (-s.x / max) * 4;
    s.vz = (-s.z / max) * 4;
  }
  const put = Math.hypot(px, pz);
  s.r = Math.min(treba, s.r + put * GRUDA.raste);
  return put;
}

// ------------------------------------------------------------------ zone, putovanje, lik, zadatak, postignuća
const ZANIMLJIVO = {
  klavir: 'Pravi klavir ima 88 tipki: 52 bijele i 36 crnih.',
  gljive: 'Sićušna gljiva Pilobolus ispali svoje spore i do dva metra daleko.',
  dino: 'Najduži dinosauri bili su dugi kao tri autobusa, a jeli su samo biljke.',
  tobogan: 'Voda na toboganu smanjuje trenje. Zato na mokrom kliziš puno brže.',
  top: 'Kod čovjeka-topa u cirkusu zapravo nema baruta: izbaci ga snažna opruga ili zrak.',
  tanjur: 'Psica Laika bila je prvo živo biće koje je obišlo Zemlju, 1957. godine.',
  kotlic: 'Prvi kemičari zvali su se alkemičari. Tražili su recept za zlato, a našli porculan i fosfor.',
  snjegovic: 'Najviši snjegović na svijetu bio je visok 38 metara, kao zgrada od dvanaest katova.',
};
export const CUDA_ZONE = CUDA.map((c) => ({ id: `dv_${c.id}`, kraj: c.kraj, name: c.name, rect: [c.x - 14, c.z - 14, c.x + 14, c.z + 14], color: '#ff9ad5', fact: ZANIMLJIVO[c.id.slice(5)] }));
// kamo pas stigne brzim putovanjem: na rub mjesta, licem prema čudu (tobogan ima jezero s juga)
const DOLAZAK = { tobogan: [0, -13], dino: [-32, 0], kotlic: [0, 10], tanjur: [0, 11], top: [-9, 0], klavir: [0, 9], gljive: [0, 18], snjegovic: [0, 17] };
export const dolazak = (id) => {
  const c = CUDO[id];
  const [dx, dz] = DOLAZAK[id];
  return { x: c.x + dx, z: c.z + dz, ry: Math.atan2(-dx, -dz) };
};
export const CUDA_FAST_TRAVEL = CUDA.map((c) => ({ skupina: 'Velike igračke', id: `dv_${c.id}`, region: 'divljina', zone: `dv_${c.id}`, name: c.name, icon: c.icon, ...dolazak(c.id.slice(5)) }));

export const CUDA_NPCS = [
  {
    id: 'dv_fico', name: 'Zabavljač Fićo', role: 'gradi čuda za klince', kind: 'human', emoji: '🎪',
    ...VATRISTE_CUDA.fico, ry: -2.2, region: 'divljina', quest: 'dv_cuda',
    look: { shirt: 0xff5a7a, pants: 0x3a5ad0, skin: 0xe0b48c, hair: 0xe06a2a, hat: 0xffd23f },
    intro: [
      'Stani, stani! Izgledaš kao pas koji voli zabavu. Ja sam Fićo i sagradio sam osam čuda, po jedno u svakom kraju Divljine!',
      'Klavir po kojem se trči, top koji ispaljuje pse, dinosaur za jahanje i leteći tanjur… Isprobaj ih sve! Na ploči pokraj mene piše gdje je koje.',
    ],
    idle: ['Najbolje čudo? Ono koje još nisi {isprobao|isprobala}!', 'Kod vatrometa na Vatrištu pritisni [E]. Vide ga svi psi u Divljini!'],
    busy: ['Osam čuda, osam krajeva. Dodirni ploču pokraj mene i ona će te voditi.'],
    thanks: ['Svih osam! Od danas si {glavni ispitivač|glavna ispitivačica} čuda. Ovo moramo proslaviti vatrometom!'],
  },
];

const KAKO = {
  klavir: ['Odsviraj pjesmu na Divovskom klaviru', 'Stani do notnog stalka ispred klavira i pritisni [E]. Onda trči na tipku koja svijetli.'],
  gljive: ['Skupi zvjezdice na Skakutavim gljivama', 'Skoči na najnižu gljivu i odbijaj se s jedne na drugu, sve više. Drži skok ([Skok]) i odskočit ćeš više.'],
  dino: ['Provozaj se na dinosauru Dinku', 'Priđi Dinku dok hoda i pritisni [E]. Ostani na leđima dok ne dobiješ nagradu.'],
  tobogan: ['Spusti se Vodenim toboganom', 'Stani podno tornja i pritisni [E]. Mjehur te digne na vrh, a na stazi skreći lijevo i desno po patkice.'],
  top: ['Pogodi jastuk iz Cirkuskog topa', 'Uđi u top s [E]. Lijevo i desno okreće top, naprijed i natrag mijenja snagu. Kad je krug na jastuku, pritisni skok ([Skok]).'],
  tanjur: ['Pokupi zvjezdane kristale Letećim tanjurom', 'Sjedni u tanjur s [E]. Drži skok ([Skok]) i dižeš se, a za kristal se spusti nisko iznad njega.'],
  kotlic: ['Popij napitak kod Čarobnog kotlića', 'Oko kotlića su četiri napitka. Priđi jednom i pritisni [E]. Djeluje minutu i pol.'],
  snjegovic: ['Sagradi Divovskog snjegovića', 'Guraj grudu njuškom da naraste, pa je doguraj u krug u sredini. Trebaju tri grude.'],
};
export const kakoCudo = (id) => KAKO[id];
export const CUDA_QUESTS = [
  {
    id: 'dv_cuda', region: 'divljina', title: 'Osam čuda Divljine', giver: 'dv_fico',
    text: 'Isprobaj svih osam čuda: klavir, gljive, dinosaura, tobogan, top, tanjur, kotlić i snjegovića.',
    steps: [
      ...CUDA_IDS.map((id) => ({ type: 'flag', title: KAKO[id][0], how: `${KAKO[id][1]} Redoslijed biraš ti: isprobano čudo se samo prizna.`, flag: `dv_cudo_${id}`, region: 'divljina', x: dolazak(id).x, z: dolazak(id).z })),
      { type: 'talk', title: 'Javi se zabavljaču Fići', npc: 'dv_fico', how: 'Fićo je na Vatrištu, u sredini Divljine. Najbrže je brzim putovanjem s karte ([M]).' },
    ],
    reward: { bones: 350, xp: 400 },
    done: '{Isprobao|Isprobala} si svih osam čuda Divljine!',
  },
];
export const CUDA_ACHIEVEMENTS = [
  { id: 'cudo_prvo', icon: '🎪', name: 'Uh, kako zabavno!', desc: 'Isprobaj jedno od osam čuda Divljine.' },
  { id: 'cuda_sva', icon: '🌟', name: 'Osam čuda', desc: 'Isprobaj svih osam čuda Divljine.' },
  { id: 'cudo_meta', icon: '🎯', name: 'Pas iz topa', desc: 'Pogodi najdalji jastuk iz Cirkuskog topa.' },
  { id: 'cudo_napitci', icon: '🧪', name: 'Mali kemičar', desc: 'Popij sva četiri napitka kod Čarobnog kotlića.' },
  { id: 'cudo_patkice', icon: '🦆', name: 'Patkice na broju', desc: 'Skupi svih deset patkica u jednoj vožnji toboganom.' },
];
