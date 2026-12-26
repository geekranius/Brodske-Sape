// Zvučna karta svijeta: što se čuje gdje, po kakvoj podlozi pas hoda
// i od čega je sastavljena glazba. Čisti podaci i matematika bez Web Audija,
// pa ih dijele zvuk-svijeta.js, glazba.js i testovi.
import { MELODIJE } from './melodije.js';
import { MELODIJE_BOZIC, TEME_BOZIC, blagdanskaTema } from './melodije-bozic.js';

// ------------------------------------------------------------------ ambijent
// Podloge (beds) su stalni zvukovi 0..1: vjetar, grad (žamor), cvrcci, lisce, spilja,
// stroj, kukuruz. Kratki zvukovi (jednokratni) imaju učestalost u minuti.
// Voda (rijeka, jezero, potok) se ne upisuje ovdje: računa se iz blizine vode oko psa.

const R = (podloge, zvukovi = {}) => ({ podloge, zvukovi });

export const ZVUK_REGIJA = {
  brod: R({ grad: 0.3, vjetar: 0.22 }, { ptica: 5, golub: 2.5, zvono: 0.5, pasDaleko: 0.6, bicikl: 0.8 }),
  poloj: R({ vjetar: 0.3, cvrcci: 0.25 }, { ptica: 5, zaba: 3, patka: 1.5 }),
  ramarin: R({ vjetar: 0.35, cvrcci: 0.3 }, { ptica: 5, konjDaleko: 1, avion: 0.35, kokos: 0.6 }),
  vinogorje: R({ cvrcci: 0.42, vjetar: 0.28 }, { ptica: 6, traktor: 0.45, zvono: 0.3, kokos: 0.6 }),
  dilj: R({ vjetar: 0.38, lisce: 0.35 }, { ptica: 8, djetlic: 1.4, kukavica: 1.1 }),
  katakombe: R({ spilja: 0.8 }, { kapljica: 6, kamencic: 1 }),
  labirint: R({ kukuruz: 0.65, cvrcci: 0.35 }, { vrana: 1.5, ptica: 2 }),
  loznica: R({ stroj: 0.55, spilja: 0.35 }, { para: 3, kapljica: 2, zvizdaljka: 0.5, metal: 1.5 }),
  marsonija: R({ spilja: 0.5, vjetar: 0.12 }, { kapljica: 4, kamencic: 1.2 }),
  jelas: R({ vjetar: 0.28, cvrcci: 0.2 }, { zaba: 6, caplja: 2, ptica: 8, patka: 2 }),
  papuk: R({ vjetar: 0.55 }, { vrana: 1.2, zvono: 0.4, ptica: 2, djetlic: 0.6 }),
  ledena: R({ spilja: 0.75, vjetar: 0.08 }, { kapljica: 5, kamencic: 0.6 }),
  sklonista: R({ vjetar: 0.2, cvrcci: 0.3 }, { ptica: 7, pasDaleko: 2.2, bumbar: 1 }),
  divljina: R({ vjetar: 0.32, lisce: 0.3, cvrcci: 0.2 }, { ptica: 8, djetlic: 1, kukavica: 0.8, zaba: 1.5 }),
  gajna: R({ vjetar: 0.3, cvrcci: 0.35 }, { ptica: 7, zaba: 2.5, caplja: 0.8, patka: 1, konjDaleko: 0.5 }),
  stribor: R({ lisce: 0.4, vjetar: 0.2, cvrcci: 0.3 }, { ptica: 3, kukavica: 1.2, djetlic: 0.6, zvono: 0.3 }),
  basne: R({ vjetar: 0.26, cvrcci: 0.3, lisce: 0.15 }, { ptica: 7, kokos: 0.5, zvono: 0.35, bumbar: 0.8 }),
  zagreb: R({ grad: 0.3, vjetar: 0.14 }, { golub: 1.5, zvono: 0.35, pasDaleko: 0.8 }),
  predvorje: R({ vjetar: 0.3 }, { zvono: 0.6, ptica: 1.5 }),
  pohod: R({ spilja: 0.45, vjetar: 0.15 }, { kapljica: 2.5, kamencic: 0.8 }),
};

// tamnice u Divljini
Object.assign(ZVUK_REGIJA, {
  dt_krijesnice: R({ spilja: 0.6, cvrcci: 0.25 }, { kapljica: 4 }),
  dt_medvjed: R({ spilja: 0.7 }, { kapljica: 2, kamencic: 0.8 }),
  dt_hrast: R({ spilja: 0.35, lisce: 0.35 }, { djetlic: 1, kapljica: 1.5 }),
  dt_zrcala: R({ spilja: 0.6 }, { zvono: 0.5, kapljica: 3 }),
  dt_rudnik: R({ stroj: 0.3, spilja: 0.5 }, { metal: 2, kamencic: 2 }),
  dt_hram: R({ spilja: 0.6 }, { kapljica: 8, riba: 1 }),
  dt_kula: R({ vjetar: 0.7 }, { zvono: 0.6 }),
  dt_vilinske: R({ spilja: 0.4, cvrcci: 0.3 }, { zaba: 2, kapljica: 3 }),
  dt_ledenica: R({ spilja: 0.7, vjetar: 0.15 }, { kapljica: 4 }),
  dt_srce: R({ spilja: 0.7, vjetar: 0.2 }, { zvono: 0.4, kapljica: 2 }),
});

// zone mijenjaju ili dodaju na zvuk regije
export const ZVUK_ZONA = {
  // Divljina: osam velikih krajeva
  dv_sport: R({ vjetar: 0.2, lisce: 0.1 }, { ptica: 4, golub: 2, zaba: 0, djetlic: 0, kukavica: 0 }),
  dv_snijeg: R({ vjetar: 0.6, lisce: 0, cvrcci: 0 }, { ptica: 1, zaba: 0, kukavica: 0, vrana: 1 }),
  dv_prasuma: R({ lisce: 0.6 }, { ptica: 10, djetlic: 2.5, kukavica: 1.5 }),
  dv_kristal: R({ vjetar: 0.45, lisce: 0, cvrcci: 0 }, { ptica: 1, zaba: 0, djetlic: 0, kapljica: 3 }),
  dv_kanjon: R({ vjetar: 0.5, lisce: 0 }, { ptica: 2, zaba: 0, djetlic: 0, kukavica: 0, vrana: 1.5, kamencic: 1 }),
  dv_dine: R({ vjetar: 0.6, lisce: 0, cvrcci: 0.1 }, { ptica: 0.5, zaba: 0, djetlic: 0, kukavica: 0 }),
  dv_more: R({ vjetar: 0.4, lisce: 0.1 }, { galeb: 4, riba: 2, patka: 2, djetlic: 0 }),
  dv_cvijet: R({ cvrcci: 0.5, vjetar: 0.2 }, { bumbar: 4, ptica: 8, djetlic: 0 }),
  dv_gljive: R({ lisce: 0.4, cvrcci: 0.35 }, { zaba: 5, kapljica: 1.5, ptica: 3 }),
  // Brod
  trg: R({ grad: 0.55 }, { golub: 6, ptica: 3, zvono: 0.8 }),
  korzo: R({ grad: 0.65 }, { golub: 5, bicikl: 1.5 }),
  riva: R({ grad: 0.3, vjetar: 0.3 }, { galeb: 2, brodSirena: 0.4, ptica: 3 }),
  sava: R({ grad: 0.08, vjetar: 0.42 }, { galeb: 3, brodSirena: 0.5, riba: 1 }),
  most: R({ grad: 0.12, vjetar: 0.55 }, { galeb: 2, brodSirena: 0.5 }),
  tvrdjava: R({ grad: 0.08, vjetar: 0.45 }, { ptica: 4, vrana: 1, zvono: 0.7 }),
  samostan: R({ grad: 0.1 }, { zvono: 2, ptica: 5 }),
  vrt: R({ grad: 0.05, cvrcci: 0.3 }, { ptica: 8, bumbar: 2.5 }),
  livada: R({ grad: 0.05, cvrcci: 0.5, vjetar: 0.25 }, { ptica: 7, bumbar: 1.5, pasDaleko: 1.2 }),
  // Poloj
  poloj_voda: R({}, { zaba: 6, galeb: 1, riba: 2, patka: 2 }),
  poloj_mlin: R({}, { ptica: 4 }),
  poloj_blato: R({ cvrcci: 0.4 }, { zaba: 8 }),
  poloj_suma: R({ lisce: 0.55 }, { ptica: 9, djetlic: 2 }),
  poloj_toranj: R({ vjetar: 0.55 }, { galeb: 2 }),
  poloj_selo: R({ grad: 0.1 }, { kokos: 3, pasDaleko: 1, ptica: 4 }),
  poloj_trgovina: R({ grad: 0.15 }, { kokos: 1, ptica: 3 }),
  poloj_dock: R({}, { galeb: 2, brodSirena: 0.3, riba: 2 }),
  // Ramarin
  ramarin_tor: R({}, { koza: 3 }),
  ramarin_hangar: R({ vjetar: 0.5 }, { avion: 1.5, metal: 1 }),
  ramarin_pista: R({ vjetar: 0.65 }, { avion: 1.6 }),
  ramarin_arena: R({}, { konjDaleko: 4 }),
  ramarin_staje: R({}, { konjDaleko: 4, kokos: 1.5 }),
  ramarin_jezero: R({}, { zaba: 3, riba: 2, patka: 1.5 }),
  ramarin_sport: R({ grad: 0.12 }, { ptica: 3 }),
  ramarin_restoran: R({ grad: 0.28 }, { ptica: 3 }),
  ramarin_kukuruz: R({ kukuruz: 0.55, cvrcci: 0.5 }, { vrana: 1 }),
  // Vinogorje
  vino_kokosinjac: R({}, { kokos: 6 }),
  vino_vinograd: R({ cvrcci: 0.6 }, { ptica: 5 }),
  vino_suma: R({ lisce: 0.5 }, { ptica: 8, djetlic: 2, kukavica: 1 }),
  vino_vidikovac: R({ vjetar: 0.6 }, { ptica: 3 }),
  vino_ribnjak: R({}, { zaba: 6, riba: 3 }),
  // Dilj
  dilj_klupa: R({ vjetar: 0.5 }, {}),
  dilj_dom: R({ grad: 0.12 }, { ptica: 5 }),
  dilj_jezero: R({}, { zaba: 4, riba: 2 }),
  dilj_cardak: R({ vjetar: 0.8, lisce: 0.15 }, { sokol: 1.2 }),
  dilj_pecina: R({ spilja: 0.6, lisce: 0.1 }, { kapljica: 6 }),
  dilj_paprat: R({ lisce: 0.6 }, { ptica: 6 }),
  dilj_cistina: R({ cvrcci: 0.3 }, { ptica: 7 }),
  // Gajna
  gj_skela: R({}, { galeb: 1.5, riba: 2 }),
  gj_konji: R({}, { konjDaleko: 4 }),
  gj_velika: R({}, { zaba: 7, patka: 2, caplja: 2 }),
  gj_zabnjak: R({}, { zaba: 9, caplja: 3 }),
  gj_mrijest: R({}, { riba: 4, zaba: 4 }),
  gj_hrastik: R({ lisce: 0.5 }, { djetlic: 2, ptica: 7 }),
  gj_nasip: R({ vjetar: 0.55 }, { ptica: 5 }),
  // Šuma Striborova
  st_uvala: R({ vjetar: 0.35 }, { riba: 3, galeb: 1 }),
  st_zdenac: R({ vjetar: 0.6 }, { kapljica: 2, sokol: 0.6 }),
  st_legen: R({ vjetar: 0.6 }, { kamencic: 1.5, vrana: 1 }),
  st_polja: R({ cvrcci: 0.6 }, { ptica: 5, bumbar: 1.5 }),
  // Dolina basni
  bs_davor: R({}, { zvono: 1.2, galeb: 0.8, kokos: 0.8 }),
  bs_gaj: R({ lisce: 0.5 }, { djetlic: 2, kukavica: 1.2 }),
  bs_dvor: R({}, { kokos: 6 }),
  bs_lan: R({ cvrcci: 0.6 }, { ptica: 9, bumbar: 2 }),
  bs_stijena: R({ vjetar: 0.45 }, { sokol: 0.8, kamencic: 0.8 }),
  bs_bara: R({}, { zaba: 7, caplja: 2, riba: 1.5 }),
  bs_hoda: R({ lisce: 0.65 }, { ptica: 6, djetlic: 1.5 }),
  bs_brdo: R({ vjetar: 0.8 }, { sokol: 1 }),
  // Zagreb
  zg_trg: R({ grad: 0.45 }, { golub: 3 }),
  zg_kaptol: R({ grad: 0.15 }, { zvono: 1.6 }),
  zg_dolac: R({ grad: 0.5 }, { golub: 3 }),
  zg_gornji: R({ grad: 0.08, vjetar: 0.25 }, { zvono: 0.7 }),
  zg_markov: R({ grad: 0.12, vjetar: 0.22 }, { zvono: 0.8, golub: 2 }),
  zg_strossmayerovo: R({ grad: 0.1, vjetar: 0.32 }, { zvono: 0.6 }),
  zg_ribnjak: R({ grad: 0.06, vjetar: 0.2 }, { pasDaleko: 3 }),
  // Labirint
  lab_strasila: R({}, { vrana: 3 }),
};

// stvarni sat igrača: noću (21–5 h) manje ptica, više cvrčaka, žaba i sova
export function jeNoc(sat) {
  return sat >= 21 || sat < 5;
}

const PODZEMLJE = new Set(['katakombe', 'loznica', 'marsonija', 'ledena', 'pohod']);
export const jePodzemlje = (region) => PODZEMLJE.has(region) || String(region).startsWith('dt_');

// koliko je gdje živo na Adventu (0–1)
const ZAMOR_KVART = { trg: 0.8, europski: 0.55, tkalca: 0.7, zrinjevac: 0.75, dolac: 0.65, cvjetni: 0.6, ilica: 0.5, strossmayerov: 0.6, tomislavac: 0.55, strossmayerovo: 0.5, markov: 0.3, gornji: 0.2, radiceva: 0.35, kaptol: 0.3, ribnjak: 0.3 };
const ZAMOR_BROD = { trg: 0.65, korzo: 0.6, riva: 0.3, samostan: 0.25, tvrdjava: 0.15 };

// konačni recept za mjesto: regija + zona + doba dana
// kraj = predjel Divljine ('snijeg'); vrijedi i u taborima i na znamenitostima koji nemaju svoj zapis
export function zvukMjesta(region, zoneId, noc = false, kraj = '', blagdan = false) {
  if (blagdan) {
    // Advent: tihi žamor ljudi i psi koji se dozivaju, i kasno navečer. Bez cvrčaka i sova.
    const r = zvukMjesta(region, zoneId, false, kraj);
    const zivo = region === 'zagreb' ? ZAMOR_KVART[kraj] ?? 0.4 : ZAMOR_BROD[zoneId] ?? 0.14;
    delete r.podloge.cvrcci;
    for (const v of ['bumbar', 'kukavica', 'ptica', 'zaba']) delete r.zvukovi[v];
    return { podloge: { ...r.podloge, zamor: zivo }, zvukovi: { ...r.zvukovi, psiRazgovor: kraj === 'ribnjak' ? 4 : 1.1 + zivo * 1.6, praporci: 1.2 } };
  }
  const reg = ZVUK_REGIJA[region] || ZVUK_REGIJA.brod;
  const zona = ZVUK_ZONA[zoneId] || ZVUK_ZONA[`dv_${kraj}`];
  const podloge = { ...reg.podloge, ...(zona?.podloge || {}) };
  const zvukovi = { ...reg.zvukovi, ...(zona?.zvukovi || {}) };
  if (noc && !jePodzemlje(region)) {
    if (zvukovi.ptica) zvukovi.ptica *= 0.2;
    if (zvukovi.golub) zvukovi.golub *= 0.2;
    if (zvukovi.galeb) zvukovi.galeb *= 0.3;
    delete zvukovi.kukavica;
    delete zvukovi.bumbar;
    delete zvukovi.avion;
    delete zvukovi.traktor;
    podloge.cvrcci = Math.min(0.8, (podloge.cvrcci || 0) + 0.3);
    if (podloge.grad) podloge.grad *= 0.4;
    if (zvukovi.zaba) zvukovi.zaba *= 1.5;
    zvukovi.sova = 1.2;
  }
  return { podloge, zvukovi };
}

// ------------------------------------------------------------------ izvori na karti
// stalni zvukovi s mjestom: čuju se jače što je pas bliže, i s lijeve/desne strane
export const IZVORI = {
  brod: [{ id: 'fontana', x: 0, z: 11, r: 24, vol: 0.5 }],
  poloj: [{ id: 'mlin', x: -22, z: -46, r: 34, vol: 0.6 }],
  dilj: [
    { id: 'slap', x: 36, z: -74, r: 40, vol: 0.75 },
    { id: 'izvor', x: -30, z: -56, r: 16, vol: 0.4 },
  ],
  marsonija: [{ id: 'fontana', x: 0, z: -75, r: 18, vol: 0.4 }],
  loznica: [{ id: 'lokomotiva', x: 0, z: -73, r: 26, vol: 0.5 }],
  vinogorje: [{ id: 'kokosinjac', x: -48, z: 38, r: 22, vol: 0.35 }],
};

// glasnoća i strana (pan) izvora prema kameri; yaw je kut kamere iz game.js
export function prostorno(sx, sz, px, pz, yaw, r) {
  const dx = sx - px;
  const dz = sz - pz;
  const d = Math.hypot(dx, dz);
  if (d >= r) return { vol: 0, pan: 0, d };
  const k = 1 - d / r;
  const vol = k * k;
  // desno od kamere: (cos yaw, -sin yaw)
  const pan = d < 0.5 ? 0 : ((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d) * Math.min(1, d / 4) * 0.85;
  return { vol, pan, d };
}

// ------------------------------------------------------------------ koraci
// Podloga pod šapama: o njoj ovisi zvuk koraka (trava, kamen, daske, blato...)
export const PODLOGE = ['trava', 'kamen', 'staza', 'drvo', 'blato', 'lisce', 'kukuruz', 'spilja', 'voda', 'snijeg', 'pijesak'];

const SUME = new Set(['poloj_suma', 'vino_suma', 'dilj_paprat', 'dilj_bukva', 'dilj_lugarnica']);
const DV_PODLOGA = { dv_suma: 'lisce', dv_brezik: 'lisce', dv_prasuma: 'lisce', dv_gljive: 'lisce', dv_snijeg: 'snijeg', dv_vrh: 'snijeg', dv_led: 'snijeg', dv_kristal: 'kamen', dv_kanjon: 'kamen', dv_bara: 'drvo', dv_dine: 'pijesak', dv_oaza: 'pijesak' };
const DASKE = new Set(['poloj_dock', 'dilj_most']);

export function podloga({ region, zoneId = '', cesta = null, blato = false, voda = false, daske = false, kraj = '' }) {
  if (voda) return 'voda';
  if (blato) return 'blato';
  if (PODZEMLJE.has(region)) return 'spilja';
  if (daske || DASKE.has(zoneId)) return 'drvo';
  if (cesta) {
    if (region === 'brod' || cesta === 'runway' || cesta === 'korzo' || cesta === 'riva') return 'kamen';
    return 'staza';
  }
  if (region === 'labirint' || zoneId === 'ramarin_kukuruz') return 'kukuruz';
  if (zoneId === 'most') return 'kamen';
  if (SUME.has(zoneId) || region === 'dilj') return 'lisce';
  if (region === 'divljina') return DV_PODLOGA[zoneId] || DV_PODLOGA[`dv_${kraj}`] || 'trava';
  if (region === 'papuk') return 'snijeg';
  return 'trava';
}

// je li točka na cesti (isti oblik kao u ambient.js); vraća vrstu ceste ili null
export function cestaNa(roads, x, z) {
  for (const r of roads || []) {
    const c = Math.cos(r.rot || 0);
    const s = Math.sin(r.rot || 0);
    const dx = x - r.x;
    const dz = z - r.z;
    if (Math.abs(dx * c - dz * s) < r.w / 2 && Math.abs(dx * s + dz * c) < r.d / 2) return r.kind || 'road';
  }
  return null;
}

// ------------------------------------------------------------------ govor likova
// Izmišljeni jezik i glasovi likova su u govor.js; ovdje je samo tekst za čitanje naglas.
export function hashStr(s) {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}


// ------------------------------------------------------------------ glazba
// Svaka regija ima svoju temu: tonalitet, tempo, mjeru, akorde i glavni instrument.
// Krajevi svijeta imaju napisanu melodiju (melodije.js), pa se svaki prepozna po pjesmi.
// Teme bez napisane melodije (podzemlje, labirint, kolo) slaže generator iz motiva koji je
// za temu uvijek isti, a svaka fraza ima malu varijaciju.
// ritam = udaraljke po taktu: [doba, instrument, jačina]; drugi = glazbalo koje se u trećoj
// i četvrtoj frazi pridruži melodiji.
const DUR = [0, 2, 4, 5, 7, 9, 11];
const MOL = [0, 2, 3, 5, 7, 8, 10];
const DORSKI = [0, 2, 3, 5, 7, 9, 10];
const MIKSOLIDIJSKI = [0, 2, 4, 5, 7, 9, 10];
const LIDIJSKI = [0, 2, 4, 6, 7, 9, 11];
const HIDZAZ = [0, 1, 4, 5, 7, 8, 10];

export const TEME = {
  // Brod: tamburica i bugarija, slavonski štih
  brod: { ime: 'Korzo u predvečerje', root: 55, ljestvica: DUR, tempo: 96, mjera: 4, akordi: [0, 3, 4, 0, 5, 3, 4, 0], vodi: 'tambura', pratnja: 'bugarija', bas: 'korak', gustoca: 0.7 },
  // Poloj: frula nad mirnom vodom
  poloj: { ime: 'Vrbe na Poloju', root: 50, ljestvica: DUR, tempo: 76, mjera: 4, akordi: [0, 5, 3, 4, 0, 5, 3, 0], vodi: 'frula', pratnja: 'arpeggio', bas: 'dugi', gustoca: 0.5, pentatonika: true },
  // Ramarin: veselo trzanje, ranč
  ramarin: { ime: 'Dobro jutro, Ramarin', root: 48, ljestvica: DUR, tempo: 108, mjera: 4, akordi: [0, 0, 3, 0, 4, 3, 4, 0], vodi: 'pizz', pratnja: 'bumcika', bas: 'korak', gustoca: 0.75 },
  // Vinogorje: valcer na harmonici
  vinogorje: { ime: 'Valcer među trsovima', root: 53, ljestvica: DUR, tempo: 126, mjera: 3, akordi: [0, 4, 4, 0, 3, 0, 4, 0], vodi: 'harmonika', pratnja: 'valcer', bas: 'valcer', gustoca: 0.65 },
  // Dilj: frula i bordun, gora
  dilj: { ime: 'Puteljak na Dilju', root: 57, ljestvica: DORSKI, tempo: 72, mjera: 4, akordi: [0, 0, 6, 0, 3, 3, 6, 0], vodi: 'frula', pratnja: 'harfa', bas: 'bordun', gustoca: 0.5 },
  // Jelas: ptice, voda, zvončići
  jelas: { ime: 'Čaplje na Jelasu', root: 52, ljestvica: DUR, tempo: 80, mjera: 4, akordi: [0, 3, 0, 4, 5, 3, 4, 0], vodi: 'zvoncici', pratnja: 'arpeggio', bas: 'dugi', gustoca: 0.5, pentatonika: true },
  // Papuk: zimska bajka, zvončići saonica
  papuk: { ime: 'Snijeg na Papuku', root: 62, ljestvica: DUR, tempo: 112, mjera: 3, akordi: [0, 3, 4, 0, 5, 3, 4, 0], vodi: 'zvoncici', pratnja: 'valcer', bas: 'valcer', gustoca: 0.55, pentatonika: true },
  // podzemlje: tajanstveno, ali ne strašno
  podzemlje: { ime: 'Ispod Tvrđave', root: 50, ljestvica: DORSKI, tempo: 64, mjera: 4, akordi: [0, 0, 6, 6, 3, 3, 4, 0], vodi: 'zvoncici', pratnja: 'pad', bas: 'bordun', gustoca: 0.35 },
  // labirint: zaigrano, na prstima
  labirint: { ime: 'Gdje je izlaz?', root: 60, ljestvica: MIKSOLIDIJSKI, tempo: 116, mjera: 4, akordi: [0, 6, 0, 6, 3, 4, 6, 0], vodi: 'pizz', pratnja: 'bumcika', bas: 'korak', gustoca: 0.8, kratko: true },
  // izazovi, igre i utrke: brzo kolo
  akcija: { ime: 'Kolo na Poloju', root: 50, ljestvica: DUR, tempo: 138, mjera: 2, akordi: [0, 0, 4, 4, 0, 0, 4, 0, 3, 3, 0, 0, 4, 4, 4, 0], vodi: 'tambura', pratnja: 'bugarija', bas: 'korak', gustoca: 0.9 },
  // tužni i dirljivi trenuci (glavna priča) mogu koristiti mol
  sjeta: { ime: 'Put kući', root: 57, ljestvica: MOL, tempo: 70, mjera: 4, akordi: [0, 5, 2, 6, 0, 3, 4, 0], vodi: 'frula', pratnja: 'harfa', bas: 'dugi', gustoca: 0.45 },
  // ---- Divljina: stara dolina i osam krajeva, svaki sa svojim glazbalom
  divljina: { ime: 'Šape u divljini', root: 50, ljestvica: DUR, tempo: 88, mjera: 4, akordi: [0, 3, 5, 4, 0, 3, 4, 0], vodi: 'frula', pratnja: 'osmine', bas: 'dugi', gustoca: 0.6, drugi: 'harfa', ritam: [[0, 'bubanj', 0.5], [2, 'bubanj', 0.35], [3, 'zvecka', 0.4]] },
  dv_sport: { ime: 'Svi na stadion', root: 55, ljestvica: DUR, tempo: 120, mjera: 4, akordi: [0, 3, 4, 0, 0, 3, 4, 0], vodi: 'klarinet', pratnja: 'bumcika', bas: 'korak', gustoca: 0.8, drugi: 'harmonika', ritam: [[0, 'bubanj', 0.9], [1, 'def', 0.5], [2, 'bubanj', 0.7], [2.5, 'bubanj', 0.5], [3, 'def', 0.6]] },
  dv_snijeg: { ime: 'Tišina na Bijelom vrhu', root: 52, ljestvica: MOL, tempo: 66, mjera: 4, akordi: [0, 5, 2, 6, 0, 5, 3, 0], vodi: 'staklo', pratnja: 'zbor', bas: 'bordun', gustoca: 0.4, drugi: 'zvoncici', ritam: [[0, 'praporci', 0.35], [2, 'praporci', 0.2]] },
  dv_prasuma: { ime: 'Bubnjevi stare šume', root: 50, ljestvica: DORSKI, tempo: 108, mjera: 4, akordi: [0, 0, 3, 0, 6, 3, 6, 0], vodi: 'marimba', pratnja: 'zbor', bas: 'korak', gustoca: 0.8, drugi: 'frula', ritam: [[0, 'bubanj', 1], [1, 'def', 0.5], [1.5, 'bubanj', 0.7], [2.5, 'bubanj', 0.8], [3, 'def', 0.6], [3.5, 'zvecka', 0.6]] },
  dv_kristal: { ime: 'Svjetlo u kamenu', root: 55, ljestvica: LIDIJSKI, tempo: 72, mjera: 4, akordi: [0, 1, 0, 1, 5, 1, 4, 0], vodi: 'zvoncici', pratnja: 'osmine', pratnjaIns: 'staklo', bas: 'bordun', gustoca: 0.5, drugi: 'zbor' },
  dv_kanjon: { ime: 'Prašina i sunce', root: 52, ljestvica: MOL, tempo: 116, mjera: 4, akordi: [0, 0, 5, 6, 0, 3, 6, 0], vodi: 'zvizduk', pratnja: 'bumcika', bas: 'korak', gustoca: 0.7, drugi: 'tambura', ritam: [[0, 'bubanj', 0.7], [0.75, 'def', 0.3], [1, 'def', 0.5], [2, 'bubanj', 0.7], [2.75, 'def', 0.3], [3, 'def', 0.5]] },
  dv_dine: { ime: 'Karavana', root: 50, ljestvica: HIDZAZ, tempo: 96, mjera: 4, akordi: [0, 0, 1, 0, 3, 1, 6, 0], vodi: 'saz', pratnja: 'pad', bas: 'bordun', gustoca: 0.8, drugi: 'klarinet', ritam: [[0, 'bubanj', 1], [0.5, 'def', 0.5], [1.5, 'def', 0.6], [2, 'bubanj', 0.8], [3, 'def', 0.7], [3.5, 'zvecka', 0.5]] },
  dv_more: { ime: 'Ribarski valcer', root: 55, ljestvica: DUR, tempo: 132, mjera: 3, akordi: [0, 0, 3, 0, 5, 3, 4, 0], vodi: 'klarinet', pratnja: 'valcer', bas: 'valcer', gustoca: 0.7, drugi: 'harmonika', ritam: [[0, 'bubanj', 0.45], [2, 'zvecka', 0.35]] },
  dv_cvijet: { ime: 'Pčele i tulipani', root: 55, ljestvica: DUR, tempo: 98, mjera: 4, akordi: [0, 5, 3, 4, 0, 5, 4, 0], vodi: 'harfa', pratnja: 'pizz', bas: 'dugi', gustoca: 0.7, drugi: 'zvoncici', ritam: [[1, 'zvecka', 0.35], [3, 'zvecka', 0.35]] },
  dv_gljive: { ime: 'Na prstima među gljivama', root: 48, ljestvica: MOL, tempo: 86, mjera: 4, akordi: [0, 4, 0, 4, 3, 0, 4, 0], vodi: 'klarinet', pratnja: 'pizz', bas: 'korak', gustoca: 0.7, drugi: 'marimba', ritam: [[1.5, 'drvce', 0.5], [3, 'drvce', 0.4]] },
  // ---- ostali svjetovi
  gajna: { ime: 'Konji na Gajni', root: 50, ljestvica: DUR, tempo: 108, mjera: 3, akordi: [0, 3, 4, 0, 3, 0, 4, 0], vodi: 'tambura', pratnja: 'valcer', pratnjaIns: 'gitara', bas: 'valcer', gustoca: 0.7, drugi: 'frula' },
  stribor: { ime: 'U Šumi Striborovoj', root: 52, ljestvica: DORSKI, tempo: 90, mjera: 3, akordi: [0, 6, 0, 3, 0, 6, 4, 0], vodi: 'frula', pratnja: 'zbor', bas: 'bordun', gustoca: 0.5, drugi: 'harfa', ritam: [[0, 'praporci', 0.2]] },
  basne: { ime: 'Bibliobus u Dolini basni', root: 55, ljestvica: DUR, tempo: 104, mjera: 4, akordi: [0, 4, 5, 3, 0, 3, 4, 0], vodi: 'klarinet', pratnja: 'pizz', bas: 'korak', gustoca: 0.7, drugi: 'zvizduk', ritam: [[1, 'drvce', 0.4], [3, 'drvce', 0.4]] },
  sklonista: { ime: 'Netko te čeka', root: 53, ljestvica: DUR, tempo: 112, mjera: 4, akordi: [0, 0, 3, 0, 5, 1, 4, 0], vodi: 'marimba', pratnja: 'bumcika', bas: 'korak', gustoca: 0.75, drugi: 'zvizduk', ritam: [[1, 'zvecka', 0.5], [3, 'zvecka', 0.5]] },
  predvorje: { ime: 'Čopor se okuplja', root: 50, ljestvica: DORSKI, tempo: 78, mjera: 4, akordi: [0, 6, 3, 0, 0, 6, 4, 0], vodi: 'zbor', pratnja: 'harfa', bas: 'dugi', gustoca: 0.4, drugi: 'frula', ritam: [[0, 'bubanj', 0.7], [2.5, 'bubanj', 0.4]] },
};

Object.assign(TEME, TEME_BOZIC);
const SVE_MELODIJE = { ...MELODIJE, ...MELODIJE_BOZIC };

export const TEMA_REGIJE = {
  zagreb: 'zagreb',
  brod: 'brod', poloj: 'poloj', ramarin: 'ramarin', vinogorje: 'vinogorje', dilj: 'dilj', jelas: 'jelas', papuk: 'papuk', ledena: 'podzemlje', divljina: 'divljina', sklonista: 'sklonista',
  katakombe: 'podzemlje', loznica: 'podzemlje', marsonija: 'podzemlje', labirint: 'labirint', predvorje: 'predvorje', pohod: 'podzemlje', gajna: 'gajna', stribor: 'stribor', basne: 'basne',
  dt_krijesnice: 'podzemlje', dt_medvjed: 'podzemlje', dt_hrast: 'dv_prasuma', dt_zrcala: 'dv_kristal', dt_rudnik: 'podzemlje',
  dt_hram: 'jelas', dt_kula: 'predvorje', dt_vilinske: 'dv_gljive', dt_ledenica: 'dv_snijeg', dt_srce: 'podzemlje',
};

// koja glazba sada: izazov > tema regije; noću (stvarni sat) ista melodija, ali kao uspavanka
export function odaberiTemu({ region, akcija = false, noc = false, kraj = '', blagdan = false, predstava = null, ms = Date.now() }) {
  if (akcija) return 'akcija';
  if (predstava) return predstava; // dronovi na nebu
  if (blagdan && (region === 'zagreb' || region === 'brod')) return blagdanskaTema(region === 'brod' ? 'brod' : kraj, ms);
  // u Divljini svaki od osam krajeva ima svoju glazbu, stara dolina svoju
  const t = region === 'divljina' && TEME[`dv_${kraj}`] ? `dv_${kraj}` : TEMA_REGIJE[region] || 'brod';
  if (noc && !jePodzemlje(region) && region !== 'labirint') return `${t}@noc`;
  return t;
}

// tema po id-u; „brod@noc” je noćna inačica: sporije, tiše, zvončići umjesto tambure
const nocne = new Map();
const MEKA = new Set(['frula', 'staklo', 'harfa', 'zbor', 'saz', 'marimba']); // ova glazbala ostaju i noću
export function temaPo(id) {
  if (TEME[id]) return TEME[id];
  const [baza, var_] = String(id).split('@');
  if (var_ !== 'noc' || !TEME[baza]) return null;
  if (!nocne.has(baza)) {
    const t = TEME[baza];
    nocne.set(baza, {
      ...t,
      ime: `${t.ime} (noću)`,
      tempo: Math.round(t.tempo * 0.8),
      vodi: MEKA.has(t.vodi) ? t.vodi : 'zvoncici',
      pratnja: t.mjera === 3 ? 'harfa' : 'arpeggio',
      ritam: null,
      drugi: null,
      bas: 'dugi',
      gustoca: t.gustoca * 0.8,
    });
  }
  return nocne.get(baza);
}

// mali deterministički generator slučajnih brojeva (ista tema = isti motiv)
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

// ritmovi motiva po taktu (u dobama); zbroj = mjera
const RITMOVI = {
  4: [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [2, 1, 1], [1, 1, 2], [0.5, 0.5, 0.5, 0.5, 1, 1]],
  3: [[1, 1, 1], [2, 1], [1.5, 0.5, 1], [1, 0.5, 0.5, 1], [3]],
  2: [[0.5, 0.5, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0.5, 1], [0.25, 0.25, 0.5, 1], [1, 1]],
};

// stupanj ljestvice → MIDI
export function stupanjUMidi(tema, st) {
  const lj = tema.ljestvica;
  const n = lj.length;
  const okt = Math.floor(st / n);
  const i = ((st % n) + n) % n;
  return tema.root + lj[i] + 12 * okt;
}

const KORACI = [-3, -2, -1, -1, 0, 1, 1, 2, 3];
const PENTA_PRESKOCI = new Set([3, 6]); // dur pentatonika: bez 4. i 7. stupnja

// Jedna fraza (svi taktovi akorda): note glasa, akordi pratnje i bas.
// Vraća [{ b: doba od početka, d: trajanje u dobama, m: midi, ins, v: jačina }]
export function fraza(temaId, broj = 0) {
  const tema = temaPo(temaId);
  const sid = String(temaId).split('@')[0]; // noćna inačica ima istu melodiju
  if (SVE_MELODIJE[sid]) return napisana(tema, SVE_MELODIJE[sid], broj);
  const mjera = tema.mjera;
  const motivRng = rng(hashStr(sid));
  const varRng = rng(hashStr(sid) ^ (broj * 2654435761));
  const ritmovi = RITMOVI[mjera];
  // motiv: dva takta ritma i smjer kretanja; isti za cijelu temu
  const motiv = [0, 1].map(() => {
    const r = ritmovi[Math.floor(motivRng() * ritmovi.length)];
    return r.map(() => KORACI[Math.floor(motivRng() * KORACI.length)]);
  });
  const motivRitam = [0, 1].map((i) => ritmovi[Math.floor(rng(hashStr(sid) + i * 97)() * ritmovi.length)]);
  const out = [];
  const lead = 7; // glas oktavu iznad tonike
  let st = lead + (tema.akordi[0] % 7);
  let prev = st;
  const nTakta = tema.akordi.length;
  for (let bar = 0; bar < nTakta; bar++) {
    const akord = tema.akordi[bar];
    const tonovi = [akord, akord + 2, akord + 4];
    const b0 = bar * mjera;
    // forma: A A' B A (po dva takta); B ima vlastiti ritam
    const dio = Math.floor(bar / 2) % 4;
    const zadnji = bar === nTakta - 1;
    let ritam = dio === 2 ? ritmovi[Math.floor(varRng() * ritmovi.length)] : motivRitam[bar % 2];
    if (zadnji) ritam = mjera === 2 ? [1, 1] : mjera === 3 ? [3] : [2, 2];
    const smjer = motiv[bar % 2];
    let t = 0;
    ritam.forEach((d, i) => {
      // gustoća: neke note postaju stanke (ne prva u taktu)
      const pauza = i > 0 && !(zadnji && i === ritam.length - 1) && varRng() > tema.gustoca + 0.25;
      let korak = smjer[i % smjer.length] || 0;
      if (dio === 1 && varRng() < 0.3) korak = -korak; // A' malo drugačije
      st += korak;
      // jake dobe sjednu na ton akorda (najbliži)
      if (t === 0 || (mjera === 4 && t === 2)) st = najbliziTon(st, tonovi, korak);
      if (tema.pentatonika && PENTA_PRESKOCI.has(((st % 7) + 7) % 7)) st += korak >= 0 ? 1 : -1;
      // bez velikih skokova i u lijepom rasponu
      while (st - prev > 6) st -= 7;
      while (prev - st > 6) st += 7;
      if (st > lead + 9) st -= 7;
      if (st < lead - 3) st += 7;
      if (zadnji && i === ritam.length - 1) st = Math.abs(prev - lead) <= Math.abs(prev - lead - 7) ? lead : lead + 7; // kraj na tonici
      if (!pauza) {
        prev = st; // skokovi se mjere od zadnje odsvirane note
        const dd = tema.kratko ? Math.min(d, 0.5) : d;
        out.push({ b: b0 + t, d: dd, m: stupanjUMidi(tema, st), ins: tema.vodi, v: t === 0 ? 0.9 : 0.7 });
      }
      t += d;
    });
    podrska(out, tema, b0, bar, akord);
  }
  return { tema, note: out.sort((a, b) => a.b - b.b), doba: nTakta * mjera };
}

// napisana melodija: glas iz melodije.js, pratnja, bas i udaraljke po akordima
function napisana(tema, mel, broj) {
  const { mjera, akordi } = tema;
  const pola = akordi.length / 2;
  const drugiDio = broj % 2 === 1;
  const takti = drugiDio ? [...mel.b, ...mel.a.slice(pola)] : mel.a;
  const ak = drugiDio ? [...mel.akordiB, ...akordi.slice(pola)] : akordi;
  const puno = broj % 4 >= 2 && tema.drugi;
  const out = [];
  takti.forEach((takt, bar) => {
    const b0 = bar * mjera;
    let t = 0;
    for (const [st, d] of takt) {
      if (st !== null) {
        const m = stupanjUMidi(tema, st + 7);
        out.push({ b: b0 + t, d, m, ins: tema.vodi, v: t === 0 ? 0.95 : 0.75 });
        if (puno) out.push({ b: b0 + t, d, m, ins: tema.drugi, v: 0.35 });
      }
      t += d;
    }
    podrska(out, tema, b0, bar, ak[bar]);
    for (const [b, ins, v] of tema.ritam || []) out.push({ b: b0 + b, d: 0.25, m: tema.root, ins, v });
  });
  return { tema, note: out.sort((a, b) => a.b - b.b), doba: takti.length * mjera };
}

// pratnja i bas jednog takta
function podrska(out, tema, b0, bar, akord) {
  const mjera = tema.mjera;
  const korijen = stupanjUMidi(tema, akord);
  const akordMidi = [akord, akord + 2, akord + 4].map((s) => stupanjUMidi(tema, s));
  pratnja(out, tema, b0, akordMidi);
  // bas
  const basM = korijen - 12;
  const kvinta = stupanjUMidi(tema, akord + 4) - 12;
  if (tema.bas === 'korak') {
    for (let k = 0; k < mjera; k += 2 > mjera ? 1 : 2) out.push({ b: b0 + k, d: 1, m: k % 4 === 0 ? basM : kvinta, ins: 'bas', v: 0.8 });
    if (mjera === 2) out.push({ b: b0 + 1, d: 1, m: kvinta, ins: 'bas', v: 0.6 });
  } else if (tema.bas === 'valcer') out.push({ b: b0, d: 1, m: basM, ins: 'bas', v: 0.8 });
  else if (tema.bas === 'bordun') {
    if (bar % 2 === 0) out.push({ b: b0, d: mjera * 2, m: tema.root - 12, ins: 'pad', v: 0.45 });
  } else out.push({ b: b0, d: mjera, m: basM, ins: 'bas', v: 0.6 });
}

// ton akorda najbliži st, u smjeru kretanja melodije (da se melodija ne zaglavi na istom tonu)
function najbliziTon(st, tonovi, smjer = 0) {
  let best = st;
  let bd = Infinity;
  for (const t of tonovi) {
    for (const o of [-14, -7, 0, 7, 14]) {
      const c = t + o;
      if ((smjer > 0 && c < st) || (smjer < 0 && c > st)) continue;
      const d = Math.abs(c - st);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
  }
  return best;
}

function pratnja(out, tema, b0, akord) {
  const m = tema.mjera;
  const [a, b, c] = akord;
  switch (tema.pratnja) {
    case 'bugarija': // udarci na neparne osmine, kao bugarija u tamburaškom sastavu
      for (let k = 0.5; k < m; k += 1) for (const n of [a, b, c]) out.push({ b: b0 + k, d: 0.4, m: n, ins: 'gitara', v: 0.4 });
      break;
    case 'bumcika':
      for (let k = 1; k < m; k += 2) for (const n of [a, b, c]) out.push({ b: b0 + k, d: 0.5, m: n, ins: 'gitara', v: 0.4 });
      break;
    case 'valcer':
      for (let k = 1; k < m; k++) for (const n of [a, b, c]) out.push({ b: b0 + k, d: 0.8, m: n, ins: tema.pratnjaIns || 'harmonikaAkord', v: 0.35 });
      break;
    case 'arpeggio':
      [a, b, c, b].slice(0, m).forEach((n, i) => out.push({ b: b0 + i, d: 1, m: n, ins: 'gitara', v: 0.35 }));
      break;
    case 'harfa':
      [a, b, c, a + 12].slice(0, m).forEach((n, i) => out.push({ b: b0 + i, d: 1.5, m: n, ins: 'harfa', v: 0.35 }));
      break;
    case 'osmine': // razloženi akord u osminkama
      for (let k = 0; k < m * 2; k++) out.push({ b: b0 + k / 2, d: 0.9, m: [a, b, c, a + 12, c, b][k % 6], ins: tema.pratnjaIns || 'gitara', v: k % 2 ? 0.22 : 0.32 });
      break;
    case 'pizz':
      for (let k = 1; k < m; k += 2) for (const n of [a, b, c]) out.push({ b: b0 + k, d: 0.3, m: n, ins: 'pizz', v: 0.22 });
      break;
    case 'zbor':
      for (const n of [a, b, c]) out.push({ b: b0, d: m, m: n, ins: 'zbor', v: 0.3 });
      break;
    default: // pad
      for (const n of [a, b, c]) out.push({ b: b0, d: m, m: n, ins: 'pad', v: 0.3 });
  }
}
