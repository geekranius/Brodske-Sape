// Događanja u krajevima između grada i Divljine: Gajna i Šuma Striborova. Razlog da se pas vrati i
// kad je ondje završio questove. Samo podaci i čiste funkcije (bez Three.js i DOM-a), kao
// gradska-podaci.js. Izgled i igra: krajska.js.
// Ova događanja NEMAJU raspored: počnu samo kad ih netko zatraži kod lika, pa nikoga ne zovu bez veze.
import { rng } from './dogadanja-podaci.js';

export const KRAJSKA = {
  caplja: { region: 'gajna', icon: '🪶', name: 'Tiho, čaplja gleda!', gdje: 'na pašnjaku kod Čardaka', cilj: 26, plus: 15, traje: 180, razmak: 0.3, jedinica: 'pero', daje: [], slastica: 'suseno', lik: 'gj_perka',
    poziv: 'Perka treba pera za svoju sliku, a čaplja Klara ne voli gužvu.', kako: 'Skupljaj pera s trave. Kad čaplja digne glavu i krug pocrveni, stani i ne miči se!' },
  domaci: { region: 'stribor', icon: '🔥', name: 'Lovice s Domaćima', gdje: 'na proplanku kraj ruba šume', cilj: 20, plus: 12, traje: 180, razmak: 0.5, jedinica: 'ulov', daje: [], slastica: 'medenjak', lik: 'st_toporko',
    poziv: 'Domaći su iskočili iz vatre i hoće se igrati lovice!', kako: 'Domaći skaču po proplanku. Dotrči do njih i dotakni ih dok ne nestanu u iskrama.' },
};

export const IGRALISTA_KRAJA = [
  { id: 'igr_caplja', v: 'caplja', name: 'Klarin pašnjak', icon: '🪶', x: -20, z: 4, r: 12 },
  { id: 'igr_domaci', v: 'domaci', name: 'Proplanak Domaćih', icon: '🔥', x: -27, z: 78, r: 11.5 },
];
const mjesto = Object.fromEntries(IGRALISTA_KRAJA.map((a) => [a.v, a]));

/** Kamo pas stigne na „Kreni” i gdje ga čeka škrinja (prema sredini igrališta). */
export const DOLAZAK_KRAJ = { caplja: { x: 6, z: 7, ry: Math.PI * 1.22 }, domaci: { x: 8, z: 2, ry: -Math.PI / 2 } };
export const SKRINJA_KRAJ = { caplja: [4.5, 6], domaci: [4.5, 0] };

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
};
export const CIJELA_ZBIRKA = { bones: 150, xp: 200 }; // jednom, kad je zbirka puna
export const STALAK = { x: mjesto.caplja.x + 9, z: mjesto.caplja.z + 11.4, ry: 2.6 }; // Perkina slika
export const FENJERI = [0.75, 1.95, 3.2, 4.4, 5.6].map((a) => ({ x: mjesto.domaci.x + Math.cos(a) * 12.6, z: mjesto.domaci.z + Math.sin(a) * 12.6 }));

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
    pocni: 'Idemo na lovice!',
  },
];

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
  return false;
}
