// Zajednička događanja u Divljini, u Brodu (gradska-podaci.js) i u krajevima (krajska-podaci.js): što se događa, gdje, koliko traje i koliko tko dobije.
// Samo podaci i čiste funkcije (bez Three.js i DOM-a): koriste ih server (dogadanja-host.js), igra
// (dogadanja.js) i testovi. Stvari se skupljaju svakome zasebno, a trud svih ide u isti zajednički cilj.
import { IGRALISTA } from './divljina-krajevi.js';
import { RESURSI } from './gradnja-podaci.js';
import { jeBozic, BOR_DIVLJINA, KUGLICE } from './bozic-podaci.js';
import { GRADSKA, IGRALISTA_GRADA, DOLAZAK_GRAD, SKRINJA_GRAD } from './gradska-podaci.js';
import { KRAJSKA, IGRALISTA_KRAJA, DOLAZAK_KRAJ, SKRINJA_KRAJ } from './krajska-podaci.js';

export const IGRALISTE = Object.fromEntries([...IGRALISTA, ...IGRALISTA_GRADA, ...IGRALISTA_KRAJA].map((a) => [a.v, a]));
// blagdansko događanje nema svoje igralište: bor stoji na Vatrištu samo dok traje Božić
IGRALISTE.bor = { id: 'igr_bor', v: 'bor', kraj: 'suma', name: 'Božićni bor', icon: '🎄', x: BOR_DIVLJINA.x, z: BOR_DIVLJINA.z, r: 14 };

// cilj = koliko zajedno treba za jednog psa, plus = koliko još za svakog idućeg psa koji pomaže
// razmak = najmanje sekundi između dva priznata poteza istog psa (server ne vjeruje bržima)
// daje = resursi tog kraja u škrinji
export const DOGADANJA = {
  snijeg: { icon: '❄️', name: 'Razveseli jetija', gdje: 'u Snježnim vrhovima', cilj: 32, plus: 20, traje: 200, razmak: 0.9, jedinica: 'smijeh', daje: ['kamen', 'smola'],
    poziv: 'Jeti Jura se probudio tužan. Treba ga razveseliti lavežom!', kako: 'Kad Jura podigne ruke i sluša, laj ([B]). Kad digne nogu, odmakni se ili preskoči snježni val.' },
  prasuma: { icon: '🧯', name: 'Ugasi vatru', gdje: 'u Staroj prašumi', cilj: 20, plus: 12, traje: 220, razmak: 1.2, jedinica: 'vjedro', daje: ['hrast', 'mahovina'],
    poziv: 'Na čistini se zapalilo suho granje. Vatrogasci trebaju pse!', kako: 'Napuni vjedro na koritu u sredini ([E]), odnesi ga do vatre i izlij ([E]).' },
  kristal: { icon: '🌠', name: 'Zvjezdana kiša', gdje: 'u Kristalnom kraju', cilj: 18, plus: 12, traje: 180, razmak: 0.3, jedinica: 'zvjezdica', daje: ['kristal', 'kremen'],
    poziv: 'S neba padaju zvjezdice. Svaki pas skuplja svoje!', kako: 'Gledaj svijetli krug na tlu: tamo pada zvjezdica. Dotrči i pokupi je prije nego što se ugasi.' },
  kanjon: { icon: '🏁', name: 'Velika kanjonska utrka', gdje: 'u Crvenom kanjonu', cilj: 16, plus: 9, traje: 240, razmak: 1.2, jedinica: 'vrata', daje: ['ruda', 'kamen'],
    poziv: 'Kreće utrka kroz kanjon. Trči se koliko puta hoćeš!', kako: 'Trči kroz vrata po redu, slijedi svjetleći stup. Na cilju pritisni [E] i vraćaš se na start.' },
  dine: { icon: '🏺', name: 'Zatrpano blago', gdje: 'u Zlatnim dinama', cilj: 24, plus: 12, traje: 200, razmak: 1.2, jedinica: 'nalaz', daje: ['pijesak', 'glina'],
    poziv: 'Vjetar je otkrio stari grad. Pomozi iskopati blago!', kako: 'Trči do hrpe pijeska koja se ljeska i kopaj ([E]). Svaki pas ima svoje hrpe.' },
  jezero: { icon: '♻️', name: 'Očisti jezero', gdje: 'na jezeru kod Ribarskog sela', cilj: 12, plus: 8, traje: 240, razmak: 0.3, jedinica: 'komad smeća', daje: ['skoljka', 'pijesak'],
    poziv: 'Vjetar je u jezero donio smeće. Ribe mole pse za pomoć!', kako: 'Doplivaj do smeća i pokupi ga, najviše tri komada odjednom. Onda ga odnesi u kante na obali.' },
  krijes: { icon: '🔥', name: 'Veliki krijes', gdje: 'kod Ribarskog sela', cilj: 20, plus: 12, traje: 220, razmak: 1.2, jedinica: 'cjepanica', daje: ['breza', 'grancica'],
    poziv: 'Večeras gori najveći krijes u Divljini. Treba nanositi drva!', kako: 'Uzmi cjepanicu s hrpe na rubu ([E]), odnesi je na krijes u sredini i dodaj ([E]).' },
  cvijet: { icon: '🐑', name: 'Ovce u tor', gdje: 'na Cvjetnim poljima', cilj: 8, plus: 3, traje: 240, razmak: 0, jedinica: 'ovca', daje: ['pamuk', 'slama'],
    poziv: 'Ovce su se razbježale po pašnjaku. Pravi posao za ovčara!', kako: 'Ovce bježe od tebe. Stani iza ovce i polako je guraj prema otvorenim vratima tora.' },
  gljive: { icon: '💃', name: 'Ples na bojama', gdje: 'u Gljivljoj šumi', cilj: 10, plus: 7, traje: 200, razmak: 3, jedinica: 'korak', daje: ['gljiva', 'bobice'],
    poziv: 'Na plesnom podiju svira glazba. Dođi plesati!', kako: 'Pogledaj koja je boja na redu i stani na polje te boje prije nego što istekne vrijeme.' },
  bor: { icon: '🎄', name: 'Okitimo bor', gdje: 'na Vatrištu', cilj: 24, plus: 14, traje: 200, razmak: 1.2, jedinica: 'kuglica', daje: ['smola', 'grancica'], samo: jeBozic,
    poziv: 'Bor na Vatrištu ostao je bez kuglica. Okitimo ga zajedno!', kako: 'Pogledaj koju boju bor želi, uzmi takvu kuglicu iz sanduka ([E]), odnesi je na bor i objesi ([E]).' },
  ...GRADSKA,
  ...KRAJSKA,
};
export const SVA_DOG = Object.keys(DOGADANJA);
/** Kraj u kojem se događanje odvija. */
export const regijaDog = (v) => DOGADANJA[v].region || 'divljina';
export const KRAJ_REGIJE = [...new Set(Object.values(KRAJSKA).map((d) => d.region))];
export const DOG_REGIJE = ['divljina', 'brod', ...KRAJ_REGIJE];
/** Zovu li se događanja sama po rasporedu. U krajevima ih pokreće samo igrač, kod lika. */
export const imaRaspored = (regija) => !KRAJ_REGIJE.includes(regija);
// stalna događanja Divljine; ono s poljem `samo` postoji samo u svoje doba godine i ne broji se u „svih devet”
export const DOG_IDS = SVA_DOG.filter((v) => !DOGADANJA[v].samo && regijaDog(v) === 'divljina');
export const GRAD_IDS = Object.keys(GRADSKA);
/** Događanja koja se u trenutku ms u tom kraju mogu dogoditi (blagdansko je prvo). */
export const dogadanjaSada = (ms = Date.now(), regija = 'divljina') => (regija === 'divljina' ? [...SVA_DOG.filter((v) => DOGADANJA[v].samo?.(ms)), ...DOG_IDS] : SVA_DOG.filter((v) => regijaDog(v) === regija));

// ------------------------------------------------------------------ raspored (ms)
export const NAJAVA = 45000; // od poziva do početka: dovoljno da se dotrči ili skoči kartom
export const NAJAVA_SAM = 12000; // u kraju u kojem nema nikoga drugog nema ni koga čekati
export const KRAJ_MS = 45000; // toliko škrinje čekaju na igralištu
export const PAUZA = 240000; // od kraja jednog do poziva na sljedeće
export const PRVO = 75000; // od ulaska prvog psa u taj kraj
export const ODMOR = 30000; // nakon kraja se novo događanje može pozvati s ploče tek za pola minute
export const MIN_TRUD = 2; // za škrinju treba barem dva puta pomoći

/** Zajednički cilj za toliko pasa. */
export const ciljZa = (v, pasa) => DOGADANJA[v].cilj + DOGADANJA[v].plus * Math.max(0, pasa - 1);

// ------------------------------------------------------------------ mjerila pojedinih događanja
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Sjeme iz oznake događanja: svi igrači dobiju iste točke, bez dodatnih poruka. */
export function sjemeOd(id) {
  let h = 2166136261;
  for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

// Jeti: sluša → digne nogu → udari (snježni val se širi do ruba)
export const JETI = { krug: 7, slusa: 4.4, udar: 5.6, val: 1.3, doseg: 13, r: 2.2 };
export function jetiNa(t) {
  const f = ((t % JETI.krug) + JETI.krug) % JETI.krug;
  if (f < JETI.slusa) return { faza: 'slusa', k: f / JETI.slusa };
  if (f < JETI.udar) return { faza: 'noga', k: (f - JETI.slusa) / (JETI.udar - JETI.slusa) };
  return { faza: 'val', k: Math.min(1, (f - JETI.udar) / JETI.val) };
}

const krugTocaka = (n, r, pomak = 0) => Array.from({ length: n }, (_, i) => ({ x: Math.round(Math.cos((i / n) * Math.PI * 2 + pomak) * r * 10) / 10, z: Math.round(Math.sin((i / n) * Math.PI * 2 + pomak) * r * 10) / 10 }));
export const VATRE = [...krugTocaka(4, 10, 0.5), ...krugTocaka(5, 16.5, 0.2)];
export const VATRA_HP = 2;

export const KISA = { razmak: 1.5, pada: 1.8, traje: 13, r: 20 };
export function zvjezdica(seme, i) {
  const r = rng(seme + i * 7919);
  const a = r() * Math.PI * 2;
  const d = 3 + Math.sqrt(r()) * (KISA.r - 3);
  return { i, t: i * KISA.razmak, x: Math.cos(a) * d, z: Math.sin(a) * d };
}
/** Redni brojevi zvjezdica koje u trenutku t padaju ili leže. */
export function zvjezdiceNa(t) {
  const do_ = Math.floor(t / KISA.razmak);
  const od = Math.max(0, Math.ceil((t - KISA.pada - KISA.traje) / KISA.razmak));
  return Array.from({ length: Math.max(0, do_ - od + 1) }, (_, k) => od + k);
}

// staza utrke kroz kanjon (svijet): start na igralištu, uz tabor i po putu do Kamenog luka
export const STAZA = [[290, 42], [308, 20], [334, 12], [354, -4], [392, -37], [430, -60], [465, -85], [500, -110], [534, -132]].map(([x, z]) => ({ x, z }));
export const VRATA_R = 6;

export const HRPE = [...krugTocaka(4, 6.5, 0.4), ...krugTocaka(6, 12.5, 0.9), ...krugTocaka(6, 18, 0.35)];

// jezero: plutajuće smeće prema sredini igrališta (sve je u vodi), i kante na obali
export const SMECE = [[-22, 24], [-14, 29], [-6, 23], [2, 28], [10, 24], [18, 30], [26, 25], [-26, 35], [-10, 38], [4, 37], [14, 41], [24, 38]].map(([x, z]) => ({ x, z }));
export const KANTE = { x: 0, z: 3.5, r: 3.4 };
export const NOSI_NAJVISE = 3;

export const DRVA = krugTocaka(4, 13, Math.PI / 4);

export const TOR = { x: 0, z: -17, w: 11, d: 9, vrata: 5 }; // vrata su na južnoj strani (prema sredini)
export const OVCA = { boji: 6.5, brzina: 3.9, setnja: 0.5, r: 24, zasluga: 16 };

export const PODIJ = { n: 4, polje: 4.4, runda: 7, gledaj: 5 };
export const BOJE = [
  { ime: 'CRVENO', hex: 0xf0504a, icon: '🔴' },
  { ime: 'ŽUTO', hex: 0xffd23f, icon: '🟡' },
  { ime: 'ZELENO', hex: 0x4fc45a, icon: '🟢' },
  { ime: 'PLAVO', hex: 0x4a90ff, icon: '🔵' },
];
/** Boje 16 polja: svaka boja četiri puta, u svakoj rundi drukčije. */
export function podij(seme, runda) {
  const r = rng(seme + runda * 104729);
  const b = Array.from({ length: PODIJ.n * PODIJ.n }, (_, i) => i % BOJE.length);
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return { polja: b, trazi: Math.floor(r() * BOJE.length) };
}
/** Polje pod psom (koordinate prema sredini podija) ili −1. */
export function poljeNa(x, z) {
  const h = (PODIJ.n * PODIJ.polje) / 2;
  if (Math.abs(x) >= h || Math.abs(z) >= h) return -1;
  return Math.floor((z + h) / PODIJ.polje) * PODIJ.n + Math.floor((x + h) / PODIJ.polje);
}

/** Smije li pas s tog mjesta uopće raditi na događanju (server; položaj malo kasni). */
export function naMjestu(v, p, i = 0) {
  const a = IGRALISTE[v];
  if (v === 'kanjon') {
    const s = STAZA[i];
    return !!s && Math.hypot(p.x - s.x, p.z - s.z) < VRATA_R + 9;
  }
  return Math.hypot(p.x - a.x, p.z - a.z) < a.r + (v === 'jezero' ? 9 : 5);
}

/** Kamo pas stigne kad pritisne „Kreni”: na rub igrališta, licem prema sredini. */
export function dolazak(v) {
  const a = IGRALISTE[v];
  const g = DOLAZAK_GRAD[v] || DOLAZAK_KRAJ[v];
  if (g) return { x: a.x + g.x, z: a.z + g.z, ry: g.ry };
  if (v === 'jezero') return { x: a.x, z: a.z - 4, ry: 0 };
  if (v === 'bor') return { x: a.x - 6, z: a.z, ry: Math.PI / 2 };
  if (v === 'kanjon') return { x: a.x - 4, z: a.z + 2, ry: Math.atan2(STAZA[0].x - a.x, STAZA[0].z - a.z) };
  return { x: a.x, z: a.z + a.r - 4, ry: Math.PI };
}
/** Gdje stoji škrinja na kraju (prema sredini igrališta). */
export const SKRINJA = { snijeg: [0, 9], prasuma: [0, 6], kristal: [0, 8], kanjon: [0, 0], dine: [0, 3.5], jezero: [4, -2], krijes: [0, 8.5], cvijet: [0, 6], gljive: [0, 12], bor: [4.6, -3.9], ...SKRINJA_GRAD, ...SKRINJA_KRAJ };
/** Utrka: škrinja kod startne ploče ili kod vrata staze, što god je psu bliže (prema sredini igrališta). */
export function skrinjaUtrke(p) {
  const a = IGRALISTE.kanjon;
  const m = [a, ...STAZA].reduce((naj, s) => (Math.hypot(p.x - s.x, p.z - s.z) < Math.hypot(p.x - naj.x, p.z - naj.z) ? s : naj));
  return [m.x - a.x, m.z - a.z];
}

// ------------------------------------------------------------------ nagrada
/**
 * Škrinja jednog psa. moje = koliko je puta pomogao, udio = 1 ili manje kad se isto igra cijeli dan.
 * Dobiva je svatko tko je pomogao, i nitko nikome ništa ne uzima.
 */
export function nagradaZa(v, { uspjeh, moje, udio = 1, rnd = Math.random }) {
  const D = DOGADANJA[v];
  const k = (uspjeh ? 1 : 0.45) * (1 + Math.min(1, moje / 12) * 0.5);
  const res = {};
  if (udio >= 1) for (const id of D.daje) res[id] = uspjeh ? 2 + Math.floor(rnd() * 3) : 1;
  // kristal je rijedak: najviše jedan
  if (res.kristal) res.kristal = 1;
  return { bones: Math.round(45 * k * udio), xp: Math.round(55 * k * udio), zetoni: udio < 1 || !uspjeh ? 1 : 3, res, slastica: udio >= 1 && uspjeh ? D.slastica || null : null };
}

/** Stanje u napretku: stari napredak dobije polja, nepoznato se makne. */
export function popraviDogadanja(s) {
  const o = s && typeof s === 'object' ? s : {};
  const broj = (n) => Math.max(0, Math.floor(Number(n) || 0));
  const vrste = {};
  for (const v of SVA_DOG) if (broj(o.vrste?.[v])) vrste[v] = broj(o.vrste[v]);
  return {
    zetoni: Math.min(9999, broj(o.zetoni)),
    ukupno: broj(o.ukupno),
    vrste,
    utrka: Number(o.utrka) > 0 ? Number(o.utrka) : 0, // najbolji krug kanjonske utrke (s)
    susret: o.susret && typeof o.susret === 'object' ? o.susret : {}, // skitnica → dan zadnjeg dara
    uzeto: Array.isArray(o.uzeto) ? o.uzeto.filter((x) => typeof x === 'string').slice(-60) : [],
    ceka: o.ceka && DOGADANJA[o.ceka.v] && typeof o.ceka.id === 'string' ? { id: o.ceka.id, v: o.ceka.v, uspjeh: !!o.ceka.uspjeh, moje: broj(o.ceka.moje) } : null,
  };
}

// kićenje bora: do bora se dođe na toliko metara, a do sanduka na toliko
export const BOR = { r: 3.6, sanduk: 2.6, kuglice: KUGLICE };

export const popisDaje = (v) => (DOGADANJA[v].slastica ? 'i poslastica' : DOGADANJA[v].daje.map((id) => RESURSI[id].icon).join(' '));
