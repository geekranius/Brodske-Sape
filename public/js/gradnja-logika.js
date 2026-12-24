// Divljina: pravila gradnje, izrade i grebanja kao čiste funkcije (bez Three.js i DOM-a).
// Koriste ih gradnja.js (igra) i testovi. Stanje psa u Divljini je progress.divljina.
import {
  RESURSI, SAPICE, IZVORI, RECEPTI, DIJELOVI, MATERIJALI, MAT_IDS, DIO_IDS, KAT, MAX_KAT,
  cijenaDijela, VJESTINE, GRADITELJ_XP, graditeljRazina, TORBA_DIVLJINE, GRANICA_DIJELOVA, GRANICA_UKUPNO, NACRTI,
} from './gradnja-podaci.js';
import { PARCELA } from './divljina-teren.js';
import { kakoDo } from './ukrasi-podaci.js';
import { bazaPolja, cistiBaze, izStarogTerena, mokroPolje, najviseUPolju, otvoriTlo, valjanoTlo, zapamtiBazu } from './tlo-parcele.js';
import { previsoko, zastoPada } from './oslonac.js';
import { NAJVISE_GRADILISTA } from './gradilista-podaci.js';

export const SMJER = [
  [0, -1], // 0 sjever
  [1, 0], // 1 istok
  [0, 1], // 2 jug
  [-1, 0], // 3 zapad
];

// ---------------------------------------------------------------- stanje
/** Ono što pripada jednom gradilištu. Aktivno je izravno u stanju (st.dijelovi…), ostala su sažeta u st.druga. */
export const PO_GRADILISTU = ['dijelovi', 'tlo', 'baze', 'voda', 'spremista'];
export function novoStanje() {
  return {
    v: 1,
    res: {},
    sapice: 'bose',
    sapiceTr: {}, // koliko je šapica ostalo (od SAPICE.trajanje)
    slomljene: {}, // šapice koje su se raspale, a nisu ponovno izrađene
    imaSapice: { bose: true },
    sapNacin: 'auto', // 'auto' = pas sam bira najbolje, 'rucno' = grebe onima koje igrač odabere
    sapSkrivene: {}, // šapice koje igrač ne želi u malom izborniku na traci
    xp: 0,
    vj: {},
    nacrti: {},
    plot: null,
    dijelovi: [], // { id, c, l, r, m, e? }
    tlo: '', // iskopana i nasuta zemlja: jedno slovo po stupcu od 1 m (tlo-parcele.js)
    baze: {}, // polje → visina na kojoj stoji gradnja (kad tlo nije ravno ili je ispod nje iskopano)
    voda: [], // polja u koja je ulivena voda (razlije se po cijeloj rupi)
    spremista: {}, // ključ dijela → { resurs: n }
    druga: [], // ostala gradilišta psa: { plot, dijelovi (sažeto), e?, tlo, baze, voda, spremista }
    glavno: null, // oznaka prvog (besplatnog) gradilišta: na punom serveru dobiva mjesto prije kupljenih
    kupljeno: 0, // koliko je dodatnih gradilišta plaćeno (srušeno se kasnije besplatno postavi drugdje)
    kanta: false,
    srusen: {}, // moji izgrebeni izvori: broj izvora → kad raste natrag (ms)
    uzete: [], // sitnice koje sam već pokupio (ključevi iz sitniceKomada), dok leže na tlu
    gotovo: {}, // prvi put: šapice, dom, noć… (za questove i savjete)
    noc: { zadnja: -1, ukradeno: 0, ocjena: '' },
    traka: popraviTraku(null), // traka s dijelovima (kao u Minecraftu)
    brza: popraviBrzu(null), // traka izvan gradilišta: { p: mjesto moći } ili { h: jelo }
  };
}

/** Popravi i dopuni stanje iz spremljenog napretka (stari saveovi, ručno mijenjani podaci). */
export const UZETE_MAX = 600;
const NAJDULJI_RAST = Math.max(...Object.values(IZVORI).map((i) => i.raste)) * 1000;
/** Samo izvori koji još rastu; krivi sat na uređaju ne smije izvor sakriti dulje nego što raste. */
export function cistiSrusene(s, now = Date.now()) {
  const out = {};
  for (const [k, v] of Object.entries(s && typeof s === 'object' ? s : {})) {
    const u = Number(v);
    if (/^\d+$/.test(k) && u > now) out[k] = Math.min(u, now + NAJDULJI_RAST);
  }
  return out;
}
export function popraviStanje(s) {
  const d = novoStanje();
  if (!s || typeof s !== 'object') return d;
  const out = { ...d, ...s };
  out.res = cistiResurse(s.res);
  out.imaSapice = { bose: true, ...(s.imaSapice || {}) };
  for (const k of Object.keys(out.imaSapice)) if (!SAPICE[k]) delete out.imaSapice[k];
  if (!SAPICE[out.sapice] || !out.imaSapice[out.sapice]) out.sapice = 'bose';
  out.sapiceTr = { ...(s.sapiceTr || {}) };
  out.slomljene = {};
  for (const k of Object.keys(s.slomljene || {})) if (SAPICE[k] && k !== 'bose' && !out.imaSapice[k]) out.slomljene[k] = true;
  out.sapNacin = s.sapNacin === 'rucno' ? 'rucno' : 'auto';
  out.sapSkrivene = {};
  for (const k of Object.keys(s.sapSkrivene || {})) if (SAPICE[k] && k !== 'bose' && s.sapSkrivene[k]) out.sapSkrivene[k] = true;
  out.brza = popraviBrzu(s.brza, s);
  preseliHranu(out.brza, s);
  delete out.hrana;
  out.vj = { ...(s.vj || {}) };
  out.nacrti = { ...(s.nacrti || {}) };
  out.gotovo = { ...(s.gotovo || {}) };
  out.noc = { ...d.noc, ...(s.noc || {}) };
  out.xp = Math.max(0, Number(s.xp) || 0);
  out.plot = Number.isInteger(s.plot) ? s.plot : null;
  out.dijelovi = Array.isArray(s.dijelovi) ? s.dijelovi.filter(valjanDio).slice(0, GRANICA_DIJELOVA) : [];
  out.voda = Array.isArray(s.voda) ? [...new Set(s.voda.filter((c) => Number.isInteger(c) && c >= 0 && c < POLJA))] : [];
  if (typeof s.tlo === 'string') {
    out.tlo = valjanoTlo(s.tlo) ? s.tlo : '';
    out.baze = cistiBaze(s.baze);
  } else {
    // dom iz vremena stare lopate: brda i rupe postaju kocke (polje `teren` ostaje u zapisu, ali se više ne čita)
    Object.assign(out, izStarogTerena(cistiTeren(s.teren), out.dijelovi, out.voda));
  }
  out.spremista = {};
  for (const [k, v] of Object.entries(s.spremista || {})) out.spremista[k] = cistiResurse(v);
  out.druga = popraviDruga(s.druga, out.plot);
  out.kupljeno = Math.max(out.druga.length - (out.plot == null ? 1 : 0), Math.min(NAJVISE_GRADILISTA - 1, Math.floor(Number(s.kupljeno)) || 0), 0);
  if (out.plot == null && out.druga.length) prebaciGradiliste(out, out.druga[0].plot);
  out.glavno = svaGradilista(out).includes(s.glavno) ? s.glavno : out.plot;
  out.kanta = !!s.kanta;
  out.srusen = cistiSrusene(s.srusen);
  out.uzete = Array.isArray(s.uzete) ? s.uzete.filter((k) => typeof k === 'string' && /^\d+:-?\d+,-?\d+:\d+$/.test(k)).slice(-UZETE_MAX) : [];
  out.traka = popraviTraku(s.traka);
  return out;
}

// ---------------------------------------------------------------- više gradilišta
// Neaktivno gradilište je sažeto, jer cijeli napredak psa mora stati u 200 kB: dijelovi su jedan
// niz „vrsta,polje,kat,smjer,materijal,sitno” odvojen s ;, a usjevi i kokoši (d.e) stoje posebno.
export function sazmiDijelove(dijelovi) {
  const e = {};
  const d = dijelovi.map((x, i) => {
    if (x.e) e[i] = x.e;
    return [x.id, x.c, x.l, x.r, x.m || '', x.s ?? ''].join(',').replace(/,+$/, '');
  }).join(';');
  return { d, ...(Object.keys(e).length ? { e } : {}) };
}
export function rasklopiDijelove(o) {
  if (!o || typeof o.d !== 'string' || !o.d) return [];
  return o.d.split(';').map((t, i) => {
    const [id, c, l, r, m, s] = t.split(',');
    const x = { id, c: Number(c), l: Number(l), r: Number(r) };
    if (m) x.m = m;
    if (s) x.s = Number(s);
    if (o.e?.[i]) x.e = o.e[i];
    return x;
  }).filter(valjanDio).slice(0, GRANICA_DIJELOVA);
}
/** Aktivno gradilište kao zapis za st.druga. */
export function spakiraj(st) {
  const out = { plot: st.plot };
  for (const k of PO_GRADILISTU) out[k] = k === 'dijelovi' ? sazmiDijelove(st.dijelovi) : st[k];
  return out;
}
/** Zapis iz st.druga kao polja aktivnog gradilišta. */
export function raspakiraj(z) {
  const prazno = novoStanje();
  const out = { plot: z.plot };
  for (const k of PO_GRADILISTU) out[k] = k === 'dijelovi' ? rasklopiDijelove(z.dijelovi) : z[k] ?? prazno[k];
  return out;
}
function popraviDruga(l, aktivno) {
  const out = [];
  if (!Array.isArray(l)) return out;
  for (const z of l) {
    if (!z || typeof z !== 'object' || out.length >= NAJVISE_GRADILISTA) continue;
    if (!Number.isInteger(z.plot) || z.plot < 0 || z.plot === aktivno || out.some((x) => x.plot === z.plot)) continue;
    // ista provjera kao za aktivno gradilište, pa natrag u sažeti oblik
    // (bez polja `tlo` zapis je iz vremena lopate, pa popraviStanje pretvori njegov `teren`)
    const cisto = popraviStanje({ ...raspakiraj(z), ...(typeof z.tlo === 'string' ? {} : { tlo: undefined, teren: z.teren }), druga: [] });
    out.push(spakiraj(cisto));
  }
  return out;
}
/** Oznake svih gradilišta psa: prvo aktivno. */
export function svaGradilista(st) {
  return [...(st.plot != null ? [st.plot] : []), ...st.druga.map((z) => z.plot)];
}
/** Prebaci aktivno gradilište (u stanju su uvijek dijelovi samo jednoga). Vrati je li se promijenilo. */
export function prebaciGradiliste(st, plot) {
  const i = st.druga.findIndex((z) => z.plot === plot);
  if (i < 0) return false;
  const [novo] = st.druga.splice(i, 1);
  if (st.plot != null) st.druga.push(spakiraj(st));
  Object.assign(st, raspakiraj(novo));
  return true;
}
/** Napusti aktivno gradilište; ako pas ima još koje, ono postaje aktivno. */
export function napustiGradiliste(st) {
  st.plot = null;
  if (st.druga.length) prebaciGradiliste(st, st.druga[0].plot); // bez drugih teren ostaje i seli na novu parcelu
  if (!svaGradilista(st).includes(st.glavno)) st.glavno = st.plot;
}
/** Koliko gradilišta pas još smije postaviti bez plaćanja (prvo, i plaćeno koje je srušio). */
export function slobodnihPrava(st) {
  return 1 + (st.kupljeno || 0) - svaGradilista(st).length;
}
/** Dijelova na svim gradilištima zajedno. */
export function ukupnoDijelova(st) {
  let n = st.dijelovi.length;
  for (const z of st.druga || []) if (z.dijelovi?.d) n += z.dijelovi.d.split(';').length;
  return n;
}

// što se u Divljini može jesti (učinak daje energija psa)
export const HRANA_RES = ['bobice', ...Object.keys(RESURSI).filter((k) => RESURSI[k].hrana)];
export function valjanoJelo(k) {
  return typeof k === 'string' && (k.startsWith('r:') ? HRANA_RES.includes(k.slice(2)) : /^t:[a-z_]{1,24}$/.test(k));
}
// traka za gradnju (kao u Minecraftu): dva reda po devet mjesta, svako { d: dio, m?: materijal }; samo dijelovi
export const TRAKA_RED = 9;
export const TRAKA_MJESTA = 2 * TRAKA_RED;
// tko nije ništa birao dobije ovo; prazna mjesta se pune istim redom
export const TRAKA_POCETNA = [
  'zid', 'pod', 'vrata', 'prozor', 'krov', 'stepenice', 'stup', 'blok', 'ograda',
  'pola_zida', 'stepenice_pola', 'krov_strmi', 'kocka', 'ploca', 'baklja', 'sanduk', 'panj', 'krevet',
];
// Izvan gradilišta: šapice su na 1, a ovo su mjesta 2–9.
export const BRZA_MJESTA = 8;
export const MOCI_MJESTA = 5; // četiri moći i velika moć (moci.js)
/** Bez zapisa: moći redom, pa hrana koju je pas već imao na staroj traci. */
export function popraviBrzu(t, staro = null) {
  const ulaz = Array.isArray(t)
    ? t
    : [...Array.from({ length: MOCI_MJESTA }, (_, p) => ({ p })), ...[staro?.hrana, ...(Array.isArray(staro?.traka) ? staro.traka : []).map((x) => x?.h)].filter(valjanoJelo).map((h) => ({ h }))];
  const bilo = new Set();
  return Array.from({ length: BRZA_MJESTA }, (_, i) => {
    // dvostruko ispadne prije brojanja mjesta samo kod starog zapisa; u novom svako mjesto ostaje gdje jest
    if (!Array.isArray(t)) while (ulaz[i] && bilo.has(ulaz[i].h ?? ulaz[i].p)) ulaz.splice(i, 1);
    const x = ulaz[i];
    const cist = x && Number.isInteger(x.p) && x.p >= 0 && x.p < MOCI_MJESTA ? { p: x.p } : x && valjanoJelo(x.h) ? { h: x.h } : null;
    const k = cist && (cist.h ?? cist.p);
    if (!cist || bilo.has(k)) return null;
    bilo.add(k);
    return cist;
  });
}
/** Stavi { p } ili { h } (ili null) na mjesto; ako je već drugdje, mjesta se zamijene. */
export function staviNaBrzu(brza, i, x) {
  const od = x ? brza.findIndex((y) => y && y.p === x.p && y.h === x.h) : -1;
  if (od >= 0) brza[od] = brza[i];
  brza[i] = x;
}
export function popraviTraku(t) {
  const out = [];
  if (Array.isArray(t)) {
    for (const x of t) {
      if (out.length >= TRAKA_MJESTA) break;
      if (!x || !DIJELOVI[x.d] || out.some((y) => y.d === x.d)) continue;
      out.push(x.m && MATERIJALI[x.m] && DIJELOVI[x.d].mat ? { d: x.d, m: x.m } : { d: x.d });
    }
  }
  for (const d of TRAKA_POCETNA) if (out.length < TRAKA_MJESTA && !out.some((y) => y.d === d)) out.push({ d });
  return out;
}
/** Hrana sa stare trake za gradnju (do 1.73) preseli se na slobodna mjesta obične trake. */
function preseliHranu(brza, s) {
  for (const h of [s.hrana, ...(Array.isArray(s.traka) ? s.traka : []).map((x) => x?.h)]) {
    const i = brza.indexOf(null);
    if (i >= 0 && valjanoJelo(h) && !brza.some((x) => x?.h === h)) brza[i] = { h };
  }
}
/** Koliko komada dijela se može napraviti od onoga što je u torbi (null = ne troši ništa). */
export function kolikoDijelova(st, id, mat) {
  const D = DIJELOVI[id];
  if (!D) return 0;
  const c = D.teren || D.voda ? D.cijena || {} : cijenaZa(st, id, mat) || {};
  const e = Object.entries(c);
  if (!e.length) return null;
  return Math.min(...e.map(([k, v]) => Math.floor((st.res[k] || 0) / v)));
}

function cistiResurse(r) {
  const out = {};
  for (const [k, v] of Object.entries(r || {})) {
    const n = Math.floor(Number(v));
    if (RESURSI[k] && n > 0) out[k] = Math.min(n, 99999);
  }
  return out;
}

export const STRANA = PARCELA.cells; // 16 polja
export const POLJA = STRANA * STRANA;
// stara lopata (do 1.63): pomak vrhova mreže od 2 m u koracima od pola metra
function cistiTeren(t) {
  const out = {};
  for (const [k, v] of t && typeof t === 'object' ? Object.entries(t) : []) {
    const i = Number(k);
    const n = Math.round(Number(v));
    if (Number.isInteger(i) && i >= 0 && i < (STRANA + 1) ** 2 && n && n >= -6 && n <= 12) out[i] = n;
  }
  return out;
}

export function valjanDio(d) {
  return !!(d && DIJELOVI[d.id] && Number.isInteger(d.c) && d.c >= 0 && d.c < POLJA && Number.isInteger(d.l) && d.l >= 0 && d.l < MAX_KAT
    && Number.isInteger(d.r) && d.r >= 0 && d.r < 4 && (!DIJELOVI[d.id].mat || MAT_IDS.includes(d.m))
    && (!DIJELOVI[d.id].mini || (Number.isInteger(d.s) && d.s >= 0 && d.s < 16 && (d.s >> 2) + DIJELOVI[d.id].mini <= 4)));
}

// ---------------------------------------------------------------- resursi i torba
export function ukupno(res) {
  let n = 0;
  for (const v of Object.values(res || {})) n += v;
  return n;
}
export function kapacitetTorbe(st) {
  return TORBA_DIVLJINE + vjestina(st, 'velika_torba') * (VJ.velika_torba.po || 0);
}
export function ima(res, cijena) {
  for (const [k, v] of Object.entries(cijena || {})) if ((res[k] || 0) < v) return false;
  return true;
}
export function fali(res, cijena) {
  const out = [];
  for (const [k, v] of Object.entries(cijena || {})) if ((res[k] || 0) < v) out.push({ id: k, treba: v, ima: res[k] || 0 });
  return out;
}
export function oduzmi(res, cijena) {
  for (const [k, v] of Object.entries(cijena || {})) {
    res[k] = (res[k] || 0) - v;
    if (res[k] <= 0) delete res[k];
  }
}
/** Dodaj u torbu do kapaciteta; vrati koliko je stvarno stalo. */
export function dodaj(st, id, n) {
  const mjesta = Math.max(0, kapacitetTorbe(st) - ukupno(st.res));
  const k = Math.min(n, mjesta);
  if (k > 0) st.res[id] = (st.res[id] || 0) + k;
  return k;
}
/**
 * Sitnice s tla (grančice, travke, perca) skupljaju se same i zato znaju napuniti cijelu torbu.
 * Kad ih je već puno, a mjesta malo, pas ih ostavi da stanu drvo i kamen.
 */
export const MJESTA_ZA_GRADU = 50;
export const DOSTA_SITNICA = 20;
export function ostaviSitnicu(st, id) {
  return (st.res[id] || 0) >= DOSTA_SITNICA && kapacitetTorbe(st) - ukupno(st.res) <= MJESTA_ZA_GRADU;
}
/** Izvadi iz torbe do n sitnica, uvijek onih kojih ima najviše. Vrati { id: koliko }. */
export function istresiSitnice(st, sitnice, n = MJESTA_ZA_GRADU) {
  const van = {};
  for (let i = 0; i < n; i++) {
    const id = sitnice.filter((k) => (st.res[k] || 0) > DOSTA_SITNICA).sort((a, b) => st.res[b] - st.res[a])[0];
    if (!id) break;
    st.res[id]--;
    van[id] = (van[id] || 0) + 1;
  }
  return van;
}

// ---------------------------------------------------------------- vještine Divljine
export const VJ = Object.fromEntries(VJESTINE.map((v) => [v.id, v]));
export function vjestina(st, id) {
  return Math.max(0, Math.min(VJ[id]?.max || 0, st?.vj?.[id] || 0));
}
export function razinaGraditelja(st) {
  return graditeljRazina(st?.xp || 0);
}
export function bodoviVjestina(st) {
  const ukupnoBodova = razinaGraditelja(st) - 1;
  let potroseno = 0;
  for (const v of VJESTINE) potroseno += vjestina(st, v.id);
  return { ukupno: ukupnoBodova, slobodno: Math.max(0, ukupnoBodova - potroseno), potroseno };
}
export function mozeUcitiVjestinu(st, id) {
  const v = VJ[id];
  if (!v) return 'Nepoznata vještina.';
  if (vjestina(st, id) >= v.max) return 'Već je najviša razina.';
  if (bodoviVjestina(st).slobodno < 1) return 'Nemaš slobodnih bodova. Bod dobiješ sa svakom razinom Graditelja.';
  return null;
}
export function xpDoSljedece(st) {
  const r = razinaGraditelja(st);
  if (r >= GRADITELJ_XP.length) return null;
  return { od: GRADITELJ_XP[r - 1], do: GRADITELJ_XP[r], ima: st.xp || 0 };
}

// ---------------------------------------------------------------- šapice i grebanje
/** Mogu li ove šapice grebati ovaj izvor? Vrati null ili razlog. */
export function mozeGrebati(izvorTip, sapiceId) {
  const iz = IZVORI[izvorTip];
  const s = SAPICE[sapiceId] || SAPICE.bose;
  if (!iz) return 'Ovo se ne može grebati.';
  if (s.razina < iz.razina) return 'slabe';
  return null;
}
/**
 * Koliko udaraca treba za izvor. Brzina šapica, vještina Brze šape i stat kopanja (dig)
 * smanjuju broj udaraca, ali uvijek barem 2.
 */
export function udaraca(izvorTip, sapiceId, st, digBonus = 0) {
  const iz = IZVORI[izvorTip];
  const s = SAPICE[sapiceId] || SAPICE.bose;
  const brzina = s.brzina * (1 + vjestina(st, 'brze_sape') * VJ.brze_sape.po) * (1 + Math.max(0, digBonus) * 0.5);
  return Math.max(2, Math.round(iz.udarci / brzina));
}
export const UDARAC_S = 0.42; // jedan udarac šapom traje 0,42 s

/** Što izvor daje kad ga pas izgrebe do kraja. rnd() vraća broj 0..1, dodatno = bonus dobrih zamaha. */
export function dobitIzvora(izvorTip, sapiceId, st, rnd = Math.random, dodatno = 0) {
  const iz = IZVORI[izvorTip];
  const s = SAPICE[sapiceId] || SAPICE.bose;
  const mnoz = 1 + vjestina(st, 'pun_zalogaj') * VJ.pun_zalogaj.po + (s.bonus || 0) + dodatno;
  const sreca = vjestina(st, 'sretna_kandza') * VJ.sretna_kandza.po;
  const out = {};
  for (const [id, min, max, sansa = 1] of iz.daje) {
    if (sansa < 1 && rnd() > sansa + sreca) continue;
    let n = min + Math.floor(rnd() * (max - min + 1));
    n = Math.round(n * mnoz);
    if (n > 0) out[id] = (out[id] || 0) + n;
  }
  return out;
}

/** Koliko jedan izvor potroši šapice. Šapice jače od potrebnih troše se 40 % manje po razini razlike. */
export const JACE_MANJE = 0.6;
export function habanje(izvorTip, sapiceId, st) {
  const iz = IZVORI[izvorTip];
  const s = SAPICE[sapiceId];
  if (!iz || !s || !Number.isFinite(s.trajanje)) return 0;
  return iz.habanje * JACE_MANJE ** Math.max(0, s.razina - iz.razina) * (1 - vjestina(st, 'cuvar_sapica') * VJ.cuvar_sapica.po);
}
const ostaloSapica = (st, id) => Math.min(SAPICE[id].trajanje, st.sapiceTr?.[id] ?? SAPICE[id].trajanje);
/** Koliko još ovakvih izvora šapice izdrže (zadnji se uvijek dovrši); Infinity za bose. */
export function izdrzeJos(st, id, izvorTip) {
  const h = habanje(izvorTip, id, st);
  return h ? Math.max(1, Math.ceil(ostaloSapica(st, id) / h - 1e-6)) : Infinity;
}
/** Potroši šapice nakon jednog izvora; vrati true ako su se upravo raspale. */
export function trosiSapice(st, izvorTip, id = st.sapice) {
  const h = habanje(izvorTip, id, st);
  if (!h || !st.imaSapice[id]) return false;
  const left = ostaloSapica(st, id) - h;
  if (left <= 1e-6) {
    delete st.sapiceTr[id];
    delete st.imaSapice[id];
    st.slomljene = { ...st.slomljene, [id]: true }; // izrada istih se odmah ponudi
    if (st.sapice === id) {
      st.sapice = najboljeSapice(st);
      st.sapNacin = 'auto'; // odabranih više nema, pa pas opet bira sam
    }
    return true;
  }
  st.sapiceTr[id] = left;
  return false;
}
export function najboljeSapice(st) {
  let best = 'bose';
  for (const id of Object.keys(st.imaSapice || {})) if (SAPICE[id] && SAPICE[id].brzina > SAPICE[best].brzina) best = id;
  return best;
}
/** Najbolje šapice koje mogu grebati izvor (pas ih sam navuče kad počne grebati). */
export function sapiceZa(st, izvorTip) {
  let best = null;
  for (const id of Object.keys(st.imaSapice || {})) {
    if (mozeGrebati(izvorTip, id)) continue;
    if (!best || SAPICE[id].brzina > SAPICE[best].brzina) best = id;
  }
  return best;
}

/** Šapice koje pas ima i koje je igrač ostavio u malom izborniku. */
export function dostupneSapice(st) {
  return Object.keys(SAPICE).filter((id) => st.imaSapice?.[id] && !st.sapSkrivene?.[id]);
}
/**
 * Čime pas grebe ovaj izvor. Ručni izbor vrijedi kakav je (null = preslabe su), a „pas bira”
 * uzima najslabije koje su dovoljne (skuplje se čuvaju), prvo s trake, pa tek onda sklonjene.
 */
export function sapiceZaGrebanje(st, izvorTip) {
  if (st.sapNacin === 'rucno') return mozeGrebati(izvorTip, st.sapice) ? null : st.sapice;
  const moze = (id) => !mozeGrebati(izvorTip, id);
  return dostupneSapice(st).find(moze) || Object.keys(SAPICE).find((id) => st.imaSapice?.[id] && moze(id)) || null;
}
/** Koliko je šapica ostalo, 0..1 (bose se ne troše). */
export function udioSapica(st, id) {
  const max = SAPICE[id]?.trajanje;
  return Number.isFinite(max) ? Math.max(0, Math.min(1, (st.sapiceTr?.[id] ?? max) / max)) : 1;
}

// ---------------------------------------------------------------- izrada
export function receptPoId(id) {
  return RECEPTI.find((r) => r.id === id) || null;
}
/** ctx = { level, stanice: Set (radna mjesta u blizini) }. Vrati { ok, razlog, fali }. */
export function provjeriRecept(st, r, ctx) {
  if (!r) return { ok: false, razlog: 'Nepoznat recept.' };
  if ((ctx.level || 1) < r.level) return { ok: false, razlog: `Treba razina psa ${r.level}.`, zakljucano: true };
  if (r.nacrt && !st.nacrti?.[r.nacrt]) return { ok: false, razlog: `Treba ${NACRTI[r.nacrt]?.name || 'nacrt'} (Mlinar Stipe).`, zakljucano: true };
  if (r.st !== 'torba' && !ctx.stanice?.has(r.st)) return { ok: false, razlog: `Priđi radnom mjestu: ${r.st === 'panj' ? 'radni panj' : r.st === 'pec' ? 'glinena peć' : 'kamenorezačka klupa'}.`, stanica: r.st };
  if (r.sapice && st.imaSapice?.[r.sapice]) {
    const s = SAPICE[r.sapice];
    if ((st.sapiceTr[r.sapice] ?? s.trajanje) >= s.trajanje) return { ok: false, razlog: 'Već imaš nove takve šapice.' };
  }
  const nema = fali(st.res, r.iz);
  if (nema.length) return { ok: false, razlog: 'Nemaš dovoljno sirovina.', fali: nema };
  return { ok: true };
}
export function izradi(st, r) {
  oduzmi(st.res, r.iz);
  if (r.sapice) {
    st.imaSapice[r.sapice] = true;
    if (st.slomljene) delete st.slomljene[r.sapice];
    st.sapiceTr[r.sapice] = SAPICE[r.sapice].trajanje;
    if (SAPICE[r.sapice].brzina >= (SAPICE[st.sapice]?.brzina || 0)) st.sapice = r.sapice;
    return { sapice: r.sapice };
  }
  const got = {};
  for (const [k, v] of Object.entries(r.daje || {})) {
    st.res[k] = (st.res[k] || 0) + v; // izrada smije prijeći kapacitet (inače bi sirovina nestala)
    got[k] = v;
  }
  return got;
}

// ---------------------------------------------------------------- gradnja
// Polje parcele c = cz * STRANA + cx. Dio zauzima „mjesta” u katu l:
//  'p' pod, 'e0'..'e3' rub polja (zid, prozor, vrata, ograda), 'f' cijelo polje (blok, stepenice, predmet),
//  't' tepih na podu, 'w0'..'w3' ukras na zidu uz taj rub.
// Sitni dijelovi (kocka, ploča): s = q + 4 · v, q = četvrtina polja (0 SZ, 1 SI, 2 JZ, 3 JI),
// v = visina u katu po pola metra (0..3). Zauzimaju mjesta 'q{q}v{v}'.
export const MINI_POLA = 0.5;
export function miniMjesta(id, s) {
  const n = DIJELOVI[id]?.mini || 0;
  const q = s & 3;
  const v = s >> 2;
  const out = [];
  for (let i = 0; i < n; i++) out.push(`q${q}v${v + i}`);
  return out;
}
export function mjesta(id, r, s = 0) {
  const d = DIJELOVI[id];
  if (!d) return [];
  if (d.mini) return miniMjesta(id, s);
  if (id === 'pod' || id === 'krov_ravni') return ['p']; // na terasu idu stol, baklja i ograda kao na pod
  if (['zid', 'prozor', 'vrata', 'ograda'].includes(id) || d.rub) return [`e${r}`];
  if (id === 'blok') return ['f', 'p', 'e0', 'e1', 'e2', 'e3', 't', 'w0', 'w1', 'w2', 'w3'];
  if (d.zidni) return [`w${r}`]; // slika na zidu
  if (d.tepih) return ['t']; // na tepih ide namještaj
  return ['f'];
}
// blok, stepenice i krovovi: ispod njih se ne gradi (gradi se odozdo prema gore)
export const visokDio = (id) => id === 'blok' || !!DIJELOVI[id]?.stube || (!!DIJELOVI[id]?.krov && id !== 'krov_ravni');

/** Je li dio zaključan za ovog psa? Vrati razlog (razina, vještina, nacrt ili ukras koji nema) ili ''. */
export function zakljucanDio(st, id, level = 1, ima = null) {
  const d = DIJELOVI[id];
  if (!d) return 'Nepoznat dio.';
  if (d.ukras) return ima?.(id) ? '' : `${kakoDo(id)} Otvori 🎨 Ukrasi.`;
  if (level < d.level) return `Otključava se na razini psa ${d.level}.`;
  if (d.vj && (st?.vj?.[d.vj[0]] || 0) < d.vj[1]) {
    const v = VJESTINE.find((x) => x.id === d.vj[0]);
    return `Treba vještina ${v?.icon || ''} ${v?.name || d.vj[0]} (stablo Divljine → Graditelj).`;
  }
  if (d.nacrt && !st?.nacrti?.[d.nacrt]) return `Treba ${NACRTI[d.nacrt]?.name || 'nacrt'} (kupi ga kod mlinara Stipe).`;
  return '';
}
export const cxz = (c) => [c % STRANA, Math.floor(c / STRANA)];
export const poljeOd = (cx, cz) => (cx >= 0 && cx < STRANA && cz >= 0 && cz < STRANA ? cz * STRANA + cx : -1);

/** Isti rub gledan iz susjednog polja (zid istočno od A je zid zapadno od B). */
export function susjedniRub(c, r) {
  const [cx, cz] = cxz(c);
  const [dx, dz] = SMJER[r];
  const n = poljeOd(cx + dx, cz + dz);
  return n < 0 ? null : { c: n, r: (r + 2) % 4 };
}

export function zauzetaMjesta(dijelovi) {
  const set = new Map();
  for (const d of dijelovi) {
    for (const m of mjesta(d.id, d.r, d.s)) set.set(`${d.c}:${d.l}:${m}`, d);
  }
  return set;
}

/** Je li mjesto slobodno (i susjedni rub za zidove)? */
export function slobodno(zauzeto, id, c, l, r, s = 0) {
  if (DIJELOVI[id]?.mini) {
    if ((s >> 2) + DIJELOVI[id].mini > 4) return false;
    if (zauzeto.has(`${c}:${l}:f`)) return false; // blok ili predmet zauzima cijelo polje
    return miniMjesta(id, s).every((m) => !zauzeto.has(`${c}:${l}:${m}`));
  }
  // cijelo polje ne ide preko sitnih kocki
  if (mjesta(id, r).includes('f')) for (let k = 0; k < 16; k++) if (zauzeto.has(`${c}:${l}:q${k & 3}v${k >> 2}`)) return false;
  for (const m of mjesta(id, r)) {
    if (zauzeto.has(`${c}:${l}:${m}`)) return false;
    if (!m.startsWith('e')) continue;
    // rubni dio: susjedno polje ne smije imati isti rub ni blok
    const er = Number(m.slice(1));
    const s = susjedniRub(c, er);
    if (s && (zauzeto.has(`${s.c}:${l}:e${s.r}`) || zauzeto.has(`${s.c}:${l}:f`) && zauzeto.get(`${s.c}:${l}:f`).id === 'blok')) return false;
  }
  // blok ne ide uz zid susjednog polja koji gleda u njega
  if (id === 'blok') {
    for (let er = 0; er < 4; er++) {
      const s = susjedniRub(c, er);
      if (s && zauzeto.has(`${s.c}:${l}:e${s.r}`)) return false;
    }
  }
  // predmet na polju (sanduk, baklja…) ne ide preko poda istog kata? Ide: stoji na podu.
  if (mjesta(id, r).includes('f') && id !== 'blok' && zauzeto.has(`${c}:${l}:f`)) return false;
  return true;
}

/**
 * Zid na kojem visi ukras uz rub r polja c: 'moj' (zid je u istom polju), 'susjed' (zid ili blok
 * susjednog polja) ili null (nema punog zida).
 */
export function zidIza(dijelovi, c, l, r) {
  const s = susjedniRub(c, r);
  let out = null;
  for (const d of dijelovi) {
    if (d.l !== l) continue;
    if (d.c === c && d.r === r && d.id === 'zid') return 'moj';
    if (s && d.c === s.c && (d.id === 'blok' || (d.id === 'zid' && d.r === s.r))) out = 'susjed';
  }
  return out;
}
/** Rub polja c na kojem je dodirnuti zid ili blok (ili -1). */
export function rubZida(d, c) {
  if (!d || (d.id !== 'zid' && d.id !== 'blok')) return -1;
  if (d.c === c) return d.id === 'zid' ? d.r : -1;
  for (let r = 0; r < 4; r++) {
    const s = susjedniRub(c, r);
    if (s && s.c === d.c && (d.id === 'blok' || d.r === s.r)) return r;
  }
  return -1;
}
/** Ukrasi koji su ostali bez zida (nakon rušenja). */
export const bezZida = (dijelovi) => dijelovi.filter((d) => DIJELOVI[d.id]?.zidni && !zidIza(dijelovi, d.c, d.l, d.r));

/** Najniži kat na koji dio može stati u tom polju (automatski kat). */
export function prviSlobodniKat(dijelovi, id, c, r, od = 0) {
  const z = zauzetaMjesta(dijelovi);
  // ne ispod nečega što već stoji (gradi se odozdo prema gore), i ne ispod kata na koji igrač cilja
  let min = Math.max(0, od | 0);
  for (const d of dijelovi) if (d.c === c && visokDio(d.id)) min = Math.max(min, d.l + 1);
  for (let l = min; l < MAX_KAT; l++) if (slobodno(z, id, c, l, r)) return l;
  return -1;
}

/**
 * Prva slobodna visina za sitni dio u četvrtini q polja c: vrati { l, s } ili null.
 * Slaže se na vrh onoga što već stoji u toj četvrtini (kao kocke u Minecraftu).
 */
export function prvoMiniMjesto(dijelovi, id, c, q, odU = 0) {
  const z = zauzetaMjesta(dijelovi);
  const n = DIJELOVI[id].mini;
  let min = Math.max(0, odU | 0); // u pola metra od dna parcele
  for (const d of dijelovi) {
    if (d.c !== c) continue;
    if (DIJELOVI[d.id].mini && (d.s & 3) === q) min = Math.max(min, d.l * 4 + (d.s >> 2) + DIJELOVI[d.id].mini);
    if (visokDio(d.id) || (mjesta(d.id, d.r).includes('f') && !DIJELOVI[d.id].mini)) min = Math.max(min, (d.l + 1) * 4);
  }
  for (let u = min; u < MAX_KAT * 4; u++) {
    const l = u >> 2;
    const v = u & 3;
    if (v + n > 4) continue;
    const s = q + 4 * v;
    if (slobodno(z, id, c, l, 0, s)) return { l, s };
  }
  return null;
}

/** Cijena dijela s vještinom Laka šapa. */
export function cijenaZa(st, id, mat) {
  const c = cijenaDijela(id, mat);
  if (!c) return null;
  const k = 1 - vjestina(st, 'laka_sapa') * VJ.laka_sapa.po;
  if (DIJELOVI[id].teren || DIJELOVI[id].voda || DIJELOVI[id].dom) return c;
  for (const key of Object.keys(c)) c[key] = Math.max(1, Math.round(c[key] * k));
  return c;
}

/** Dijelovi kojima pas prilazi i pritisne [E], pa moraju stajati na tlu ili podu. */
const naTlu = (d) => !!(d && (d.gredica || d.zivotinja || d.stanica || d.spremiste || d.krevet));

/**
 * Može li pas postaviti dio? ctx = { level, imaUkras, copor, mjesta }.
 * mjesta = gradilište i ono što je s njim spojeno (oslonac.js); bez toga samo dijelovi iz st.
 * bezOslonca = vraćanje onoga što je već stajalo.
 * Vrati null (može) ili poruku za dijete što treba napraviti.
 */
export function mozePostaviti(st, { id, c, l, r, m, s = 0 }, ctx = {}) {
  const d = DIJELOVI[id];
  if (!d) return 'Nepoznat dio.';
  if (c < 0 || c >= POLJA) return 'Gradi se samo na tvojoj parceli.';
  const zak = zakljucanDio(st, id, ctx.level || 1, ctx.imaUkras);
  if (zak) return zak;
  if (d.mat) {
    const M = MATERIJALI[m];
    if (!M) return 'Odaberi materijal.';
    if ((ctx.level || 1) < M.level) return `Za ${M.name} treba razina psa ${M.level}.`;
  }
  if (d.copor && !ctx.copor) return 'Ovo se gradi samo na gradilištu čopora.';
  if (d.teren || d.voda) return null; // teren se provjerava posebno
  if (l < 0 || l >= MAX_KAT) return `Najviše ${MAX_KAT} katova.`;
  if (st.dijelovi.length >= GRANICA_DIJELOVA) return `Parcela je puna (${GRANICA_DIJELOVA} dijelova). Sruši nešto prije gradnje.`;
  if (ukupnoDijelova(st) >= GRANICA_UKUPNO) return `Sva tvoja gradilišta zajedno mogu imati ${GRANICA_UKUPNO} dijelova. Sruši nešto prije gradnje.`;
  if (d.dom && st.dijelovi.some((x) => x.id === 'kamen_doma')) return 'Kamen doma već stoji na tvojoj parceli.';
  if (d.krevet && st.dijelovi.some((x) => x.id === 'krevet')) return 'Već imaš krevet.';
  const tlo = st.tlo ? otvoriTlo(st) : null;
  if (d.rupa && (l !== 0 || !tlo || Math.min(najviseUPolju(tlo.h, c), bazaPolja(tlo.h, tlo.baze, null, c)) > -1)) return 'Jazbina ide u rupu: prvo iskopaj (⛏️) rupu od 2 × 2 kocke.';
  if (d.zivotinja && st.dijelovi.filter((x) => x.id === id).length >= 4) return 'Najviše 4 kokošinjca.';
  if (l === 0 && id !== 'pod' && tlo && mokroPolje(tlo.mokro, c) && !st.dijelovi.some((x) => x.c === c && x.l === 0 && x.id === 'pod')) return 'Tu je voda. Prvo postavi pod (most) ili odaberi drugo polje.';
  if (d.zidni && !zidIza(st.dijelovi, c, l, r)) return 'Ovo visi na zidu: dodirni puni zid (ne prozor ni vrata).';
  const z = zauzetaMjesta(st.dijelovi);
  if (d.mini && (!Number.isInteger(s) || s < 0 || s > 15 || (s >> 2) + d.mini > 4)) return 'Tu sitni dio ne stane.';
  if (!slobodno(z, id, c, l, r, s)) return d.mini ? 'To mjesto je zauzeto. Podigni ili spusti visinu (▲▼).' : 'To mjesto je zauzeto. Odaberi drugi kat (▲▼) ili drugo polje.';
  // gredica na radnom panju ili sanduk na gredici: pas do toga više ne dosegne
  if (l > 0 && naTlu(d)) {
    const ispod = st.dijelovi.find((x) => x.c === c && x.l === l - 1 && (naTlu(DIJELOVI[x.id]) || DIJELOVI[x.id]?.dom));
    if (ispod) return `Ispod je ${DIJELOVI[ispod.id].name.toLowerCase()}, pa ne bi {mogao|mogla} do toga. Odmakni se korak i odaberi prazno polje.`;
  }
  if (!ctx.bezOslonca) {
    const pada = previsoko(l, tlo ? bazaPolja(tlo.h, tlo.baze, tlo.mokro, c) : 0) || zastoPada(ctx.mjesta || [{ dijelovi: st.dijelovi, t: tlo }], { id, c, l, r, s });
    if (pada) return pada;
  }
  const cijena = cijenaZa(st, id, m);
  if (!ima(st.res, cijena)) return 'nema';
  return null;
}

// ---------------------------------------------------------------- mreža: sažeto stanje parcele
// Ide drugima kad pas uđe u Divljinu ili nešto sagradi: { d: dijelovi, z, b, w: voda }.
// (z = zemlja u kockama, b = visine gradnje, vidi tlo-parcele.js)
// Dio: [indeks vrste, polje, kat, smjer, materijal, faza] (faza: rast usjeva, sretne kokoši…)
export function sazmi(st, faze = {}) {
  const dio = st.dijelovi.map((d) => {
    const a = [DIO_IDS.indexOf(d.id), d.c, d.l, d.r, d.m ? MAT_IDS.indexOf(d.m) : -1, faze[`${d.c}:${d.l}`] || 0];
    if (DIJELOVI[d.id].mini) a.push(d.s);
    return a;
  });
  return { d: dio, z: st.tlo || '', b: Object.entries(st.baze || {}).map(([k, v]) => [Number(k), v]), w: [...st.voda] };
}
export function rasklopi(o) {
  const out = { dijelovi: [], tlo: '', baze: {}, voda: [], faze: {} };
  if (!o || typeof o !== 'object') return out;
  for (const a of Array.isArray(o.d) ? o.d.slice(0, GRANICA_DIJELOVA) : []) {
    if (!Array.isArray(a)) continue;
    const id = DIO_IDS[a[0]];
    const d = { id, c: a[1], l: a[2], r: a[3], m: a[4] >= 0 ? MAT_IDS[a[4]] : undefined };
    if (DIJELOVI[id]?.mini) d.s = a[6];
    if (!valjanDio(d)) continue;
    out.dijelovi.push(d);
    if (a[5]) out.faze[`${d.c}:${d.l}`] = Math.max(0, Math.min(31, Math.floor(Number(a[5]) || 0)));
  }
  for (const c of Array.isArray(o.w) ? o.w.slice(0, POLJA) : []) if (Number.isInteger(c) && c >= 0 && c < POLJA) out.voda.push(c);
  if (valjanoTlo(o.z)) {
    out.tlo = o.z;
    out.baze = cistiBaze(o.b);
  } else if (Array.isArray(o.t)) Object.assign(out, izStarogTerena(cistiTeren(Object.fromEntries(o.t.filter(Array.isArray))), out.dijelovi, out.voda)); // igrač sa starom verzijom
  return out;
}

// ---------------------------------------------------------------- noćna ocjena
export function ocjenaNoci(ukradeno, otjerano) {
  if (ukradeno === 0 && otjerano > 0) return 'zlatna';
  if (ukradeno <= 5) return 'srebrna';
  return 'broncana';
}

export { KAT, DIO_IDS, MAT_IDS, zapamtiBazu };
