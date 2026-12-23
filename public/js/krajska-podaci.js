// Događanja u krajevima između grada i Divljine: Gajna, Šuma Striborova, Vinogorje i Dilj. Razlog da se pas vrati i
// kad je ondje završio questove. Samo podaci i čiste funkcije (bez Three.js i DOM-a), kao
// gradska-podaci.js. Izgled i igra: krajska.js.
// Ova događanja NEMAJU raspored: počnu samo kad ih netko zatraži kod lika, pa nikoga ne zovu bez veze.
import { rng } from './dogadanja-podaci.js';

export const KRAJSKA = {
  caplja: { region: 'gajna', icon: '🪶', name: 'Tiho, čaplja gleda!', gdje: 'na pašnjaku kod Čardaka', cilj: 26, plus: 15, traje: 180, razmak: 0.3, jedinica: 'pero', daje: [], slastica: 'suseno', lik: 'gj_perka',
    poziv: 'Perka treba pera za svoju sliku, a čaplja Klara ne voli gužvu.', kako: 'Skupljaj pera s trave. Kad čaplja digne glavu i krug pocrveni, stani i ne miči se!' },
  domaci: { region: 'stribor', icon: '🔥', name: 'Lovice s Domaćima', gdje: 'na proplanku kraj ruba šume', cilj: 20, plus: 12, traje: 180, razmak: 0.5, jedinica: 'ulov', daje: [], slastica: 'medenjak', lik: 'st_toporko',
    poziv: 'Domaći su iskočili iz vatre i hoće se igrati lovice!', kako: 'Domaći skaču po proplanku. Dotrči do njih i dotakni ih dok ne nestanu u iskrama.' },
  kaca: { region: 'vinogorje', icon: '🍇', name: 'Skok u grožđe!', gdje: 'kraj stare klijeti', cilj: 24, plus: 15, traje: 180, razmak: 0.3, jedinica: 'grozd', daje: [], slastica: 'kolacic', lik: 'vino_rezika',
    poziv: 'Rezikina kaca puna je grožđa, a za sok trebaju šape!', kako: 'Skoči ([Skok]) i doskoči na hrpu grožđa. Ako na njoj sjedi osa, pričekaj da odleti.' },
  jezevi: { region: 'dilj', icon: '🦔', name: 'Skrivača s ježićima', gdje: 'na proplanku ispod klupe s pogledom', cilj: 18, plus: 11, traje: 180, razmak: 0.4, jedinica: 'ježić', daje: [], slastica: 'medenjak', lik: 'dilj_neda',
    poziv: 'Ježići su se sakrili u lišće i čekaju tko će ih naći!', kako: 'Zalaj ([B]) pa slušaj: hrpa u kojoj je ježić zašušti i zasvijetli. Dotrči do nje dok se ne smiri!' },
};

export const IGRALISTA_KRAJA = [
  { id: 'igr_caplja', v: 'caplja', name: 'Klarin pašnjak', icon: '🪶', x: -20, z: 4, r: 12 },
  { id: 'igr_domaci', v: 'domaci', name: 'Proplanak Domaćih', icon: '🔥', x: -27, z: 78, r: 11.5 },
  { id: 'igr_kaca', v: 'kaca', name: 'Rezikina kaca', icon: '🍇', x: -18, z: -12, r: 11 },
  { id: 'igr_jezevi', v: 'jezevi', name: 'Ježev proplanak', icon: '🦔', x: 18, z: 72, r: 11.5 },
];
const mjesto = Object.fromEntries(IGRALISTA_KRAJA.map((a) => [a.v, a]));

/** Kamo pas stigne na „Kreni” i gdje ga čeka škrinja (prema sredini igrališta). */
export const DOLAZAK_KRAJ = { caplja: { x: 6, z: 7, ry: Math.PI * 1.22 }, domaci: { x: 8, z: 2, ry: -Math.PI / 2 }, kaca: { x: 3, z: 8, ry: Math.PI * 1.1 }, jezevi: { x: 2, z: 8.6, ry: Math.PI * 1.05 } };
export const SKRINJA_KRAJ = { caplja: [4.5, 6], domaci: [4.5, 0], kaca: [2.5, 4.5], jezevi: [2, 5] };

// ------------------------------------------------------------------ što ostaje u svijetu
// Svaka škrinja s događanja dodaje nešto što se vidi: pticu na Perkinoj slici ili fenjer oko
// Toporkova proplanka. Brojke kažu nakon koliko pomoći stigne sljedeće.
export const PRAG = [1, 2, 4, 7, 10];
export const koliko = (n) => PRAG.filter((p) => n >= p).length;
/** Koliko još pomoći do sljedećeg; 0 = sve je gotovo. */
export const josDo = (n) => Math.max(0, (PRAG.find((p) => n < p) || n) - n);
export const ZBIRKA = {
  caplja: { ima: 'Na slici su već', sto: ['roda', 'bijela čaplja', 'siva čaplja', 'žličarka', 'divlja patka'], icon: '🎨', naslov: 'Nova ptica na slici', kraj: 'Perkina slika je gotova', znacka: 'dog_slika' },
  domaci: { ima: 'Već svijetle', sto: ['crveni fenjer', 'žuti fenjer', 'zeleni fenjer', 'plavi fenjer', 'ljubičasti fenjer'], icon: '🏮', naslov: 'Novi fenjer na proplanku', kraj: 'Svi fenjeri svijetle', znacka: 'dog_fenjeri' },
  kaca: { ima: 'Pune su već', sto: ['bačvica sa suncem', 'bačvica sa srcem', 'bačvica sa zvijezdom', 'bačvica s grozdom', 'bačvica sa šapom'], icon: '🧃', naslov: 'Nova bačvica soka', kraj: 'Svih pet bačvica je puno', znacka: 'dog_bacvice' },
  jezevi: { ima: 'U svojim kućicama već su', sto: ['Bodljo', 'Iglica', 'Kesten', 'Žirko', 'Loptica'], icon: '🏡', naslov: 'Kućica više nije prazna', kraj: 'Svi ježići imaju dom', znacka: 'dog_jezevi' },
};
export const CIJELA_ZBIRKA = { bones: 150, xp: 200 }; // jednom, kad je zbirka puna
export const STALAK = { x: mjesto.caplja.x + 9, z: mjesto.caplja.z + 11.4, ry: 2.6 }; // Perkina slika
export const FENJERI = [0.75, 1.95, 3.2, 4.4, 5.6].map((a) => ({ x: mjesto.domaci.x + Math.cos(a) * 12.6, z: mjesto.domaci.z + Math.sin(a) * 12.6 }));
const naLuku = (m, r, kutovi) => kutovi.map((a) => ({ x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r, ry: -a - Math.PI / 2 })); // licem prema sredini
export const BACVICE = naLuku(mjesto.kaca, 13.4, [0.22, 0.38, 0.54, 0.7, 0.86]);
export const JEZEVE_KUCICE = naLuku(mjesto.jezevi, 13.2, [0.32, 0.55, 0.78, 1.01, 1.24]);

// ------------------------------------------------------------------ likovi
export const KRAJSKI_LIKOVI = [
  {
    id: 'gj_perka', name: 'Slikarica Perka', role: 'slika ptice perom', kind: 'human', emoji: '🎨',
    x: mjesto.caplja.x + 11.6, z: mjesto.caplja.z + 10.4, ry: 3.6, region: 'gajna', zove: 'caplja',
    look: { shirt: 0x7a5aa8, pants: 0x3a4a6a, skin: 0xe6bd98, hair: 0xb8542a, hat: 0xd0402a, apron: 0xf4ecdc },
    idle: ['Baka mi je pričala o svim pticama Gajne. Sad ih slikam za nju, jer više ne može doći ovamo.', 'Slikam samo perom koje je ptica sama ispustila. Nijedno se ne čupa!', 'Klara je najstroža čaplja na svijetu. Gleda me kao učiteljica.'],
    gotovo: ['Slika je gotova! Baka ju je objesila iznad kreveta i svako jutro pozdravi sve ptice.', 'Pera mi uvijek trebaju. Krećem na novu sliku, a Klara ionako voli kad dođeš.'],
    pocni: 'Tiho, idemo po pera!',
  },
  {
    id: 'st_toporko', name: 'Toporko Lutonjica', role: 'dječak od drveta', kind: 'human', emoji: '🪵',
    x: mjesto.domaci.x + 13.4, z: mjesto.domaci.z + 1.6, ry: -1.6, region: 'stribor', scale: 0.72, markerY: 2.05, zove: 'domaci',
    look: { shirt: 0x5f8a3a, pants: 0x6b4a2a, skin: 0xc8965a, hair: 0x4f7a34, hat: 0x7aa84a },
    idle: ['Ja sam od drveta, pa ne smijem blizu ognjišta. A baš bih volio sjediti s drugima!', 'Domaći mi žele donijeti svjetlo koje ne peče. Ali daju ga samo onome tko ih ulovi.', 'Lutam svijetom i svugdje mi kažu: pazi, iskra! Zato su mi fenjeri najdraži.'],
    gotovo: ['Pogledaj, svih pet fenjera! Sad i drveni dječak ima svoje toplo mjesto.', 'Domaći dolaze svaku večer. Kažu da nitko ne lovi kao ti!'],
    pocni: 'Idemo na lovice!', quest: 'st_zid_q',
    thanks: ['Nema zida? A župančići već trče?! Jedan je pao, ustao i smijao se. Znači, sve je kako treba!', 'Sad nas je od drveta deset. Trebat će nam više fenjera!'],
  },
  {
    id: 'vino_rezika', name: 'Bačvarica Rezika', role: 'složila je svoju prvu kacu', kind: 'human', emoji: '🛢️',
    x: mjesto.kaca.x + 4.2, z: mjesto.kaca.z + 12.6, ry: -2.82, region: 'vinogorje', zove: 'kaca',
    look: { shirt: 0xc8793a, pants: 0x4a3a5a, skin: 0xe2b48e, hair: 0x5a3420, hat: 0x8a5a34, apron: 0x7a4a9a },
    idle: ['Moj djed je radio bačve za cijelo Vinogorje. Ovo je prva kaca koju sam složila bez njega.', 'Svi kažu da će moja kaca procuriti. Pokazat ćemo im: iz nje ide sok za cijelu školu!', 'Djed je govorio: bačvu ne drže čavli, nego strpljenje. Ja bih rekla i pokoja šapa.'],
    gotovo: ['Pet bačvica soka i nijedna kap na podu! Djed bi zaplesao od sreće.', 'Djeca iz škole pitaju kad će opet sok. Skačemo?'],
    pocni: 'Idemo skakati!',
  },
  {
    id: 'dilj_neda', name: 'Neda iz ježeve bolnice', role: 'liječi ježiće', kind: 'human', emoji: '🦔',
    x: mjesto.jezevi.x - 0.4, z: mjesto.jezevi.z + 13.6, ry: Math.PI, region: 'dilj', zove: 'jezevi',
    look: { shirt: 0x4a9a8a, pants: 0x5a4a3a, skin: 0xeac4a0, hair: 0x3a2a20, hat: 0xe0b040, apron: 0xf0f4f0 },
    idle: ['Prošle zime netko mi je donio pet malih ježića u kutiji za cipele. Hranila sam ih kapaljkom.', 'Sad su veliki i žive ovdje. Samo bih voljela znati da su dobro prije nego što zaspu.', 'Mene više ne slušaju, ali kad zalaje pas, odmah se jave. Valjda misle da je igra.'],
    gotovo: ['Svih pet spava na toplom. Noćas ću i ja prvi put mirno zaspati.', 'Ježići se bude samo zbog jednog razloga: kad ti dođeš na skrivača!'],
    pocni: 'Idemo ih tražiti!',
  },
];
/** Je li mjesto na igralištu, uz njega ili kod lika: ondje svijet ne sadi ništa. */
export const uzIgraliste = (region, x, z, rub = 0) => IGRALISTA_KRAJA.some((a) => KRAJSKA[a.v].region === region && Math.hypot(a.x - x, a.z - z) < a.r + rub);

// ------------------------------------------------------------------ čaplja
// Krug: slobodno → upozorenje (diže vrat) → gleda. Slobodni dio nije uvijek jednako dug.
export const CAPLJA = { upozori: 1.3, gleda: 2.2, popust: 0.4, brzina: 0.8, razmak: 1.2, pada: 1.6, lezi: 13, r: 10.6, doseg: 1.6 };
const SLOBODNO = [6, 4.6, 6.6, 4, 5.4];
const KRUG_CAPLJE = SLOBODNO.reduce((a, b) => a + b + CAPLJA.upozori + CAPLJA.gleda, 0);
/** { i: redni broj kruga, faza: 'slobodno'|'pazi'|'gleda', f: sekunde u toj fazi } */
export function capljaNa(t) {
  const s = Math.max(0, t);
  let i = Math.floor(s / KRUG_CAPLJE) * SLOBODNO.length;
  let f = s % KRUG_CAPLJE;
  for (;;) {
    const sl = SLOBODNO[i % SLOBODNO.length];
    if (f < sl) return { i, faza: 'slobodno', f };
    f -= sl;
    if (f < CAPLJA.upozori) return { i, faza: 'pazi', f };
    f -= CAPLJA.upozori;
    if (f < CAPLJA.gleda) return { i, faza: 'gleda', f };
    f -= CAPLJA.gleda;
    i++;
  }
}
export function pero(seme, i) {
  const r = rng(seme + i * 6871);
  const a = r() * Math.PI * 2;
  const d = 3 + Math.sqrt(r()) * (CAPLJA.r - 3);
  return { i, t: i * CAPLJA.razmak, x: Math.cos(a) * d, z: Math.sin(a) * d, kut: r() * Math.PI * 2 };
}
const naRedu = (t, razmak, traje) => {
  const prva = Math.max(0, Math.ceil((t - traje) / razmak));
  return Array.from({ length: Math.max(0, Math.floor(t / razmak) - prva + 1) }, (_, k) => prva + k);
};
/** Redni brojevi pera koja u trenutku t padaju ili leže. */
export const peraNa = (t) => naRedu(t, CAPLJA.razmak, CAPLJA.pada + CAPLJA.lezi);

// ------------------------------------------------------------------ Domaći
// Svaki skače po svojim točkama; svi igrači ih vide na istom mjestu, a svatko lovi svoje.
export const DOMACI = { razmak: 2, zivi: 15, skok: 1.2, stoji: 0.5, r: 9.8, doseg: 1.6, visina: 1.1 };
const putevi = new Map();
function putDomaceg(seme, i) {
  const kljuc = `${seme}:${i}`;
  if (putevi.has(kljuc)) return putevi.get(kljuc);
  const r = rng(seme + i * 5113);
  const out = [];
  let a = r() * Math.PI * 2;
  let p = { x: Math.cos(a) * 5, z: Math.sin(a) * 5 };
  while (out.length <= Math.ceil(DOMACI.zivi / DOMACI.skok) + 1) {
    out.push(p);
    a += (r() - 0.5) * 2.4;
    const d = 2.6 + r() * 1.9;
    let q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
    if (Math.hypot(q.x, q.z) > DOMACI.r) {
      // na rubu se okrene prema sredini
      a = Math.atan2(-p.z, -p.x) + (r() - 0.5);
      q = { x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d };
    }
    p = q;
  }
  if (putevi.size > 400) putevi.clear();
  putevi.set(kljuc, out);
  return out;
}
/** Gdje je Domaći i u trenutku t: { x, z, y (visina skoka), ry, k (0–1 kroz skok; 0 = stoji) } */
export function domaciNa(seme, i, t) {
  const s = Math.min(DOMACI.zivi, Math.max(0, t - i * DOMACI.razmak));
  const put = putDomaceg(seme, i);
  const n = Math.floor(s / DOMACI.skok);
  const k = Math.max(0, (s / DOMACI.skok - n - DOMACI.stoji) / (1 - DOMACI.stoji));
  const a = put[n];
  const b = put[n + 1];
  return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: Math.sin(k * Math.PI) * DOMACI.visina, ry: Math.atan2(b.x - a.x, b.z - a.z), k };
}
export const domaciZivi = (t) => naRedu(t, DOMACI.razmak, DOMACI.zivi);

// ------------------------------------------------------------------ kaca
// Hrpe grožđa rastu po kaci. Na svakoj četvrtoj isprva sjedi osa, pa treba pričekati da odleti.
export const KACA = { razmak: 1.4, raste: 0.8, zivi: 13, osa: 5, r: 8.8, doseg: 1.7, skok: 0.3 };
export function hrpaGrozda(seme, i) {
  const r = rng(seme + i * 7219);
  const a = r() * Math.PI * 2;
  const d = Math.sqrt(r()) * KACA.r;
  return { i, t: i * KACA.razmak, x: Math.cos(a) * d, z: Math.sin(a) * d, kut: r() * Math.PI * 2, osa: i % 4 === 2 };
}
export const hrpeNa = (t) => naRedu(t, KACA.razmak, KACA.zivi);
/** Od koje se sekunde na hrpu smije skočiti. */
export const zreloOd = (h) => h.t + (h.osa ? KACA.osa : KACA.raste);

// ------------------------------------------------------------------ ježići
// Devetnaest hrpa lišća stoji cijelo vrijeme, a ježići se izmjenjuju u njima.
export const JEZEVI = { razmak: 2, zivi: 17, odgovor: 4.5, cuje: 9.5, javi: 2, doseg: 1.7 };
export const LISCE = [[0, 1], [4.4, 6], [8.6, 12]].flatMap(([d, n]) => Array.from({ length: n }, (_, k) => {
  const a = (k / n) * Math.PI * 2 + d * 0.13;
  const m = d + (d ? Math.sin(k * 5.1 + d) * 0.45 : 0);
  return { x: Math.cos(a) * m, z: Math.sin(a) * m };
}));
const skrovista = new Map();
/** U kojoj je hrpi ježić i: nikad u onoj u kojoj se još netko skriva. */
export function hrpaJezica(seme, i) {
  let s = skrovista.get(seme);
  if (!s) {
    if (skrovista.size > 40) skrovista.clear();
    skrovista.set(seme, (s = { r: rng(seme), l: [] }));
  }
  const pamti = Math.ceil(JEZEVI.zivi / JEZEVI.razmak) + 1;
  while (s.l.length <= i) {
    const zauzete = s.l.slice(-pamti);
    const slobodne = LISCE.map((_, k) => k).filter((k) => !zauzete.includes(k));
    s.l.push(slobodne[Math.floor(s.r() * slobodne.length)]);
  }
  return s.l[i];
}
export const jezeviNa = (t) => naRedu(t, JEZEVI.razmak, JEZEVI.zivi);

// potezi čaplje: 0–999 = mirno odstajan krug, od 1000 = pero
export const PERO_OD = 1000;
/** Server: vrijedi li potez i na mjestu (x, z) u trenutku t? Kao gradskiPotez: položaj psa malo kasni. */
export function krajskiPotez(v, { i, x, z, t, seme, uzeto }) {
  const kasni = [t, t - 0.35, t - 0.7];
  const jednom = () => !uzeto.set.has(i) && !!uzeto.set.add(i);
  if (v === 'caplja') {
    if (i < PERO_OD) return [...kasni, t - 1].some((s) => capljaNa(s).i === i && capljaNa(s).faza === 'gleda' && capljaNa(s).f > CAPLJA.gleda * 0.5) && jednom();
    const p = pero(seme, i - PERO_OD);
    if (t < p.t + CAPLJA.pada - 0.2 || t > p.t + CAPLJA.pada + CAPLJA.lezi + 1) return false;
    return kasni.some((s) => capljaNa(s).faza !== 'gleda') && Math.hypot(x - p.x, z - p.z) < CAPLJA.doseg + 3.5 && jednom();
  }
  if (v === 'domaci') {
    const od = i * DOMACI.razmak;
    if (t < od || t > od + DOMACI.zivi + 1) return false;
    return kasni.some((s) => { const d = domaciNa(seme, i, s); return Math.hypot(x - d.x, z - d.z) < DOMACI.doseg + 3; }) && jednom();
  }
  if (v === 'kaca') {
    const h = hrpaGrozda(seme, i);
    if (t < zreloOd(h) - 0.2 || t > h.t + KACA.zivi + 1) return false;
    return Math.hypot(x - h.x, z - h.z) < KACA.doseg + 3 && jednom();
  }
  if (v === 'jezevi') {
    if (t < i * JEZEVI.razmak || t > i * JEZEVI.razmak + JEZEVI.zivi + 1) return false;
    const h = LISCE[hrpaJezica(seme, i)];
    return Math.hypot(x - h.x, z - h.z) < JEZEVI.doseg + 3 && jednom();
  }
  return false;
}
