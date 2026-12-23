// Zemlja na parceli kao u Minecraftu: 32 × 32 stupca od 1 m, svaki se može iskopati ili nasuti po
// jednu kocku (1 m). Čista pravila bez Three.js i DOM-a: koriste ih gradnja, mreža i testovi.
//
// Stupac se pamti kao visina vrha, a udubine, tuneli i kocke koje vise u zraku kao šupljine ispod
// tog vrha (h.sup: stupac → bitovi praznih kocaka). Zato sve što gleda samo površinu radi i dalje.
// Zapis je niz od 1024 slova (jedno po stupcu, 'k' = ravno tlo), a iza znaka | po 7 znakova za svaki
// šuplji stupac. Isti je u spremljenom napretku i na mreži. Prazan niz = netaknuta parcela.
// `baze`: na kojoj visini stoji gradnja u polju 2 × 2 m. Pamti se, pa kuća ne propadne kad se ispod nje kopa.
import { PARCELA } from './divljina-teren.js';
import { DIJELOVI } from './gradnja-podaci.js';
import { padaBezZemlje } from './oslonac.js';

export const S = PARCELA.size; // 32 stupca po strani
export const STUPACA = S * S;
export const P2 = PARCELA.cells; // 16 polja za gradnju po strani
export const DNO = -10; // najdublja rupa (m)
export const VRH = 15; // najviše brdo (m)
export const VODA_ISPOD = 0.25; // voda u bazenu je malo ispod ruba
const NULA = 107; // 'k'
export const ZEMLJE_NAJVISE = 20; // kopanje puni torbu zemljom samo do ovoga, da ne zatrpa ostalo

const SLOJEVA = VRH - DNO; // kocke y = DNO .. VRH - 1
const SUPLJI_ZNAKOVA = 7; // 2 za stupac, 5 za bitove (oboje u bazi 36)
export const KOCAKA = STUPACA * SLOJEVA;
/** Broj kocke (za mrežu i popise): stupac i, donja ploha na visini y. */
export const kocka = (i, y) => i * SLOJEVA + (y - DNO);
export const odKocke = (k) => [Math.floor(k / SLOJEVA), (k % SLOJEVA) + DNO];

export const praznoTlo = () => new Int8Array(STUPACA);
export function citajTlo(s) {
  const h = praznoTlo();
  if (!valjanoTlo(s)) return h;
  for (let i = 0; i < STUPACA; i++) h[i] = Math.max(DNO, Math.min(VRH, s.charCodeAt(i) - NULA));
  for (let k = STUPACA + 1; k < s.length; k += SUPLJI_ZNAKOVA) {
    const i = parseInt(s.slice(k, k + 2), 36);
    if (i < STUPACA) postaviSuplje(h, i, parseInt(s.slice(k + 2, k + SUPLJI_ZNAKOVA), 36));
  }
  return h;
}
export function pisiTlo(h) {
  let s = '';
  let ravno = true;
  for (let i = 0; i < STUPACA; i++) {
    if (h[i]) ravno = false;
    s += String.fromCharCode(NULA + h[i]);
  }
  if (!h.sup?.size) return ravno ? '' : s;
  const b36 = (n, d) => n.toString(36).padStart(d, '0');
  return `${s}|${[...h.sup].sort((a, b) => a[0] - b[0]).map(([i, m]) => b36(i, 2) + b36(m, 5)).join('')}`;
}
export const valjanoTlo = (s) => typeof s === 'string' && s.length <= STUPACA * (1 + SUPLJI_ZNAKOVA) + 1 && /^[a-z]{1024}(\|([a-z0-9]{7})+)?$/.test(s);

// ---------------------------------------------------------------- kocke
/** Zapiši prazne kocke stupca i. Šupljina otvorena prema gore samo spusti vrh. */
function postaviSuplje(h, i, m) {
  m %= 2 ** SLOJEVA;
  m &= 2 ** (h[i] - DNO) - 1;
  while (h[i] > DNO && (m >> (h[i] - 1 - DNO)) & 1) {
    h[i]--;
    m &= ~(1 << (h[i] - DNO));
  }
  if (m) (h.sup ||= new Map()).set(i, m);
  else h.sup?.delete(i);
}
export const suplje = (h, i) => h.sup?.get(i) || 0;
/** Je li kocka na visini y (od y do y + 1) puna zemlje? Izvan parcele je tlo ravno. */
export const puna = (h, i, y) => (i < 0 ? y < 0 : y < DNO || (y < h[i] && !((suplje(h, i) >> (y - DNO)) & 1)));
export function postaviKocku(h, i, y, zemlja) {
  const m = suplje(h, i);
  if (!zemlja) {
    if (y < h[i]) postaviSuplje(h, i, m | (1 << (y - DNO)));
  } else if (y < h[i]) postaviSuplje(h, i, m & ~(1 << (y - DNO)));
  else {
    let n = m;
    for (let k = h[i]; k < y; k++) n |= 1 << (k - DNO); // kocka visi iznad praznine
    h[i] = y + 1;
    postaviSuplje(h, i, n);
  }
}
/** Tlo pod šapama na visini y (od ravnog tla): u tunelu njegovo dno, a ne trava iznad njega. */
export function podStupca(h, i, y) {
  if (i < 0) return 0;
  if (!suplje(h, i)) return h[i];
  let f = Math.max(DNO, Math.min(h[i], Math.floor(y + 0.35)));
  if (puna(h, i, f)) while (puna(h, i, f)) f++;
  else while (f > DNO && !puna(h, i, f - 1)) f--;
  return f;
}
/** Donja ploha zemlje iznad visine y, ili Infinity pod vedrim nebom. */
export function stropStupca(h, i, y) {
  if (i < 0 || !suplje(h, i)) return Infinity;
  for (let k = podStupca(h, i, y); k < h[i]; k++) if (puna(h, i, k)) return k;
  return Infinity;
}

export function cistiBaze(b) {
  const out = {};
  for (const [k, v] of b && typeof b === 'object' ? (Array.isArray(b) ? b.filter(Array.isArray) : Object.entries(b)) : []) {
    const c = Number(k);
    const n = Number(v);
    if (Number.isInteger(c) && c >= 0 && c < P2 * P2 && Number.isInteger(n) && n >= DNO && n <= VRH) out[c] = n;
  }
  return out;
}

export const stupac = (sx, sz) => (sx >= 0 && sx < S && sz >= 0 && sz < S ? sz * S + sx : -1);
/** Polje za gradnju (2 × 2 m) u kojem je stupac. */
export const poljeStupca = (i) => ((i / S) >> 1) * P2 + ((i % S) >> 1);
export function stupciPolja(c) {
  const a = ((c / P2) | 0) * 2 * S + (c % P2) * 2;
  return [a, a + 1, a + S, a + S + 1];
}
export const najviseUPolju = (h, c) => Math.max(...stupciPolja(c).map((i) => h[i]));

// ---------------------------------------------------------------- voda
/** Voda se razlije po cijeloj rupi: kreće iz polja u koja je ulivena i ide svuda gdje je iskopano. */
export function razlijVodu(h, voda) {
  const mokro = new Uint8Array(STUPACA);
  const red = [];
  const u = (i) => {
    if (h[i] < 0 && !mokro[i] && !suplje(h, i)) {
      mokro[i] = 1;
      red.push(i);
    }
  };
  for (const c of voda || []) stupciPolja(c).forEach(u);
  while (red.length) {
    const i = red.pop();
    const x = i % S;
    if (x > 0) u(i - 1);
    if (x < S - 1) u(i + 1);
    if (i >= S) u(i - S);
    if (i < STUPACA - S) u(i + S);
  }
  return mokro;
}
/** Bi li voda otekla u tunel: mokri stupac uz šupljinu ispod razine ruba. */
export function curi(h, mokro) {
  if (!h.sup?.size) return false;
  const ispodRuba = 2 ** -DNO - 1;
  for (const [i, m] of h.sup) {
    if (!(m & ispodRuba)) continue;
    const x = i % S;
    if ((x > 0 && mokro[i - 1]) || (x < S - 1 && mokro[i + 1]) || mokro[i - S] || mokro[i + S]) return true;
  }
  return false;
}
export const mokroPolje = (mokro, c) => stupciPolja(c).some((i) => mokro[i]);

/** Najviša stuba koju pas u hodu prijeđe (kocka je 1 m; malo više zbog vode ispod ruba). */
export const STUBA = 1.3;
const RAZINA = SLOJEVA + 1; // tlo može biti na DNO .. VRH
/**
 * Mjesta s kojih pas sam ode s parcele, kocku po kocku i kroz tunele. Ide od ruba parcele prema
 * unutra, a silazak je uvijek moguć. Vidi mozeVan.
 */
export function putVan(h, mokro) {
  const van = new Uint8Array(STUPACA * RAZINA);
  const red = [];
  const podovi = (i) => {
    if (!suplje(h, i)) return [h[i]];
    const out = [h[i]];
    for (let y = DNO; y < h[i]; y++) if (!puna(h, i, y) && puna(h, i, y - 1)) out.push(y);
    return out;
  };
  const visina = (i, f) => (mokro?.[i] ? -VODA_ISPOD : f);
  // slobodno od poda do glave psa koji prelazi stubu
  const slobodno = (i, f, doo) => {
    for (let y = f; y <= doo; y++) if (puna(h, i, y)) return false;
    return true;
  };
  const u = (i, j, cilj) => {
    for (const f of podovi(i)) {
      const k = i * RAZINA + f - DNO;
      const v = visina(i, f);
      if (van[k] || cilj - v > STUBA) continue;
      const gore = Math.floor(Math.max(cilj, v));
      if (!mokro?.[i] && !slobodno(i, f, gore)) continue;
      if (j >= 0 && !mokro?.[j] && !slobodno(j, cilj, gore)) continue;
      van[k] = 1;
      red.push([i, v]);
    }
  };
  for (let k = 0; k < S; k++) for (const i of [k, (S - 1) * S + k, k * S, k * S + S - 1]) u(i, -1, 0);
  while (red.length) {
    const [i, v] = red.pop();
    const x = i % S;
    if (x > 0) u(i - 1, i, v);
    if (x < S - 1) u(i + 1, i, v);
    if (i >= S) u(i - S, i, v);
    if (i < STUPACA - S) u(i + S, i, v);
  }
  return van;
}
/** Može li pas koji stoji na stupcu i, na visini y, sam otići? (van = putVan) */
export const mozeVan = (van, h, i, y = VRH) => van[i * RAZINA + podStupca(h, i, y) - DNO] === 1;

/** Visina na kojoj stoji gradnja u polju c (m od ravnog tla). Preko vode se gradi na razini ruba. */
export function bazaPolja(h, baze, mokro, c) {
  if (baze?.[c] != null) return baze[c];
  return mokro && mokroPolje(mokro, c) ? Math.max(0, najviseUPolju(h, c)) : najviseUPolju(h, c);
}

// ---------------------------------------------------------------- kopanje i dodavanje
// dijelovi do kojih pas dolazi šapama: ispod njih se ne kopa dok ne stoje na podu
const naZemlji = (d) => {
  const D = DIJELOVI[d.id];
  return !!(D && (D.gredica || D.zivotinja || D.stanica || D.spremiste || D.krevet || D.dom));
};
/** Popis dijelova po poljima, da se za svaki stupac ne prolazi cijela parcela. */
export function poPoljima(dijelovi) {
  const m = new Map();
  for (const d of dijelovi) {
    if (!m.has(d.c)) m.set(d.c, []);
    m.get(d.c).push(d);
  }
  return m;
}
/**
 * Može li se kocka (stupac i, visina y) iskopati (smjer -1) ili dodati (+1)? Vrati null ili poruku.
 * t = { h, baze, mokro, voda, polja } (polja = poPoljima(dijelovi)).
 */
export function mozeKocka(t, i, y, smjer) {
  if (i < 0 || i >= STUPACA) return 'Kopa se samo na tvojoj parceli (zlatni rub).';
  if (smjer < 0 && y < DNO) return 'Dublje ne ide: tu je tvrda stijena.';
  if (smjer > 0 && y >= VRH) return 'Više ne ide: brdo bi se odronilo.';
  if (y < DNO || y >= VRH || puna(t.h, i, y) !== smjer < 0) return smjer < 0 ? 'Tu više nema zemlje.' : 'Tu već jest zemlja.';
  const c = poljeStupca(i);
  const tu = t.polja.get(c);
  if (tu && smjer < 0) {
    const pod = tu.some((d) => d.l === 0 && d.id === 'pod');
    const smeta = !pod && tu.find((d) => d.l === 0 && naZemlji(d));
    if (smeta) return `Tu stoji: ${DIJELOVI[smeta.id].name}. Prvo to sruši pa kopaj.`;
  }
  if (smjer < 0) {
    const pada = padaBezZemlje(t, i, y);
    if (pada) return `Ova zemlja drži gradnju (${DIJELOVI[pada.id].name}). Ostavi je kao stup ili prvo sruši gradnju.`;
  }
  if (tu && smjer > 0 && y + 1 > bazaPolja(t.h, t.baze, t.mokro, c)) return 'Tu stoji gradnja. Prvo je sruši pa dodaj zemlju.';
  if (!t.voda?.length) return null;
  // voda puni samo rupe otvorene prema nebu: uz tunel bi otekla
  if (t.mokro[i] && y !== t.h[i] - (smjer < 0 ? 1 : 0)) return 'Tu je voda. Prvo je pokupi kantom.';
  if (smjer < 0) {
    const h = kopijaTla(t.h);
    postaviKocku(h, i, y, false);
    if (h.sup?.size && curi(h, razlijVodu(h, t.voda))) return 'Iza je voda i sve bi poplavila. Prvo je pokupi kantom.';
  }
  return null;
}
export const kopijaTla = (h) => {
  const k = Int8Array.from(h);
  if (h.sup?.size) k.sup = new Map(h.sup);
  return k;
};
/** Isto za vrh stupca: spusti ga (-1) ili podigni (+1). */
export const mozeStupac = (t, i, smjer) => mozeKocka(t, i, i >= 0 && i < STUPACA ? t.h[i] - (smjer < 0 ? 1 : 0) : 0, smjer);

/** Stanje parcele spremno za kopanje (iz spremljenog napretka). */
export function otvoriTlo(st) {
  const h = citajTlo(st.tlo);
  const mokro = razlijVodu(h, st.voda);
  return { h, baze: { ...st.baze }, mokro, bilo: mokro, voda: st.voda, polja: poPoljima(st.dijelovi) };
}
/**
 * Iskopaj (-1) ili dodaj (+1) popis kocaka (brojevi iz kocka()). Mijenja st (tlo, baze, voda, zemlja
 * u torbi). Vrati popis kocaka koje su se stvarno promijenile.
 */
export function pomakniKocke(st, popis, smjer) {
  return pomakni(st, popis, smjer, (t, k) => k);
}
/** Isto za vrhove stupaca: svaki spomenuti stupac ide za jednu kocku niže ili više. */
export function pomakniStupce(st, popis, smjer) {
  return pomakni(st, popis, smjer, (t, i) => kocka(i, t.h[i] - (smjer < 0 ? 1 : 0))).map((k) => odKocke(k)[0]);
}
function pomakni(st, popis, smjer, koja) {
  const t = otvoriTlo(st);
  const gotovo = [];
  for (const q of popis) {
    const k = koja(t, q);
    const [i, y] = odKocke(k);
    if (mozeKocka(t, i, y, smjer)) continue;
    promijeni(t, i, y, smjer);
    gotovo.push(k);
  }
  if (!gotovo.length) return gotovo;
  zapisi(st, t);
  if (smjer < 0 && st.res) {
    const n = Math.min(gotovo.length, ZEMLJE_NAJVISE - (st.res.zemlja || 0));
    if (n > 0) st.res.zemlja = (st.res.zemlja || 0) + n;
  }
  return gotovo;
}
function promijeni(t, i, y, smjer) {
  const c = poljeStupca(i);
  // kuća ostaje na svojoj visini i kad se ispod nje kopa
  if (t.polja.has(c) && t.baze[c] == null) t.baze[c] = bazaPolja(t.h, t.baze, t.mokro, c);
  postaviKocku(t.h, i, y, smjer > 0);
  if (t.voda.length) t.mokro = razlijVodu(t.h, t.voda);
}
function zapisi(st, t) {
  st.tlo = pisiTlo(t.h);
  st.baze = t.baze;
  if (!st.voda.length) return;
  // zatrpan je dio bazena u koji je voda ulivena: ostatak bazena ostaje pun
  const voda = st.voda.filter((c) => stupciPolja(c).some((i) => t.h[i] < 0));
  let mokro = razlijVodu(t.h, voda);
  for (let i = 0; i < STUPACA; i++) {
    if (!t.bilo[i] || t.h[i] >= 0 || mokro[i]) continue;
    voda.push(poljeStupca(i));
    mokro = razlijVodu(t.h, voda);
  }
  st.voda = [...new Set(voda)];
}
/**
 * Koje stupce oko i zahvaća alat (1 × 1 ili 3 × 3) dok ravna tlo na visinu `razina`: kopanje skida
 * samo ono što strši, a dodavanje puni samo ono što je niže. Zato potez prstom ostavlja ravnu
 * rupu ili ravan brežuljak, a ne rupe različite dubine.
 */
export function zahvat(h, i, razina, smjer, velicina = 1) {
  if (i < 0) return [];
  const x = i % S;
  const z = (i / S) | 0;
  const r = velicina >> 1;
  const out = [];
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
    const k = stupac(x + dx, z + dz);
    if (k >= 0 && (smjer < 0 ? h[k] > razina : h[k] < razina)) out.push(k);
  }
  return out;
}
/**
 * Kocke koje alat zahvaća na okomitoj plohi (bok rupe, brda ili tunela). os = 'x' ili 'z' smjer u kojem
 * ploha gleda; 3 × 3 se diže tako da nikad ne kopa ispod visine `pod` (šape psa).
 */
export function zahvatSaStrane(h, i, y, os, smjer, velicina = 1, pod = DNO) {
  const x = i % S;
  const z = (i / S) | 0;
  const r = velicina >> 1;
  const sredina = r && y >= pod ? Math.max(y, pod + r) : y;
  const out = [];
  for (let dy = -r; dy <= r; dy++) for (let d = -r; d <= r; d++) {
    const k = os === 'x' ? stupac(x, z + d) : stupac(x + d, z);
    const v = sredina + dy;
    if (k >= 0 && v >= DNO && v < VRH && puna(h, k, v) === smjer < 0) out.push(kocka(k, v));
  }
  return out;
}
/** Kocke na kojima se dva tla razlikuju: { kopaj, dodaj } vode od a do b. */
export function razlikaTla(a, b) {
  const kopaj = [];
  const dodaj = [];
  for (let i = 0; i < STUPACA; i++) {
    if (a[i] === b[i] && suplje(a, i) === suplje(b, i)) continue;
    for (let y = DNO; y < VRH; y++) {
      const [pa, pb] = [puna(a, i, y), puna(b, i, y)];
      if (pa && !pb) kopaj.unshift(kocka(i, y)); // odozgo prema dolje
      else if (pb && !pa) dodaj.push(kocka(i, y));
    }
  }
  return { kopaj, dodaj };
}
/** Cijela zemlja jedne parcele kao mala vrijednost, za povijest: { tlo, baze, voda }. */
export const snimiZemlju = (st) => ({ tlo: st.tlo, baze: { ...st.baze }, voda: [...st.voda] });
/** Postavi zemlju točno na snimku (zajedno s dijelovima iz istog trenutka). */
export function postaviZemlju(st, z) {
  st.tlo = valjanoTlo(z?.tlo) ? z.tlo : '';
  st.baze = cistiBaze(z?.baze);
  st.voda = (Array.isArray(z?.voda) ? z.voda : []).filter((c) => Number.isInteger(c) && c >= 0 && c < P2 * P2);
}
/** Vrati tlo na raniji zapis { tlo, voda, poslije } (↩️), ali ne preko onoga što je u međuvremenu sagrađeno. */
export function vratiTlo(st, prije) {
  const t = otvoriTlo(st);
  const { kopaj, dodaj } = razlikaTla(t.h, citajTlo(prije.tlo));
  for (const [popis, smjer] of [[kopaj, -1], [dodaj, 1]]) {
    for (const k of popis) {
      const [i, y] = odKocke(k);
      if (!mozeKocka(t, i, y, smjer)) promijeni(t, i, y, smjer);
    }
  }
  // zatrpan bazen je opet pun
  if (String(st.voda) === prije.poslije && !curi(t.h, razlijVodu(t.h, prije.voda))) st.voda = [...prije.voda];
  zapisi(st, t);
}
/** Prvi dio u polju: zapamti visinu na kojoj stoji. Zove se prije nego što dio uđe u popis. */
export function zapamtiBazu(st, c) {
  if (!st.tlo || st.baze[c] != null || st.dijelovi.some((d) => d.c === c)) return;
  const t = otvoriTlo(st);
  st.baze[c] = bazaPolja(t.h, t.baze, t.mokro, c);
}
/** Polja u kojima više ništa ne stoji zaboravljaju svoju visinu. */
export function ocistiBaze(st) {
  if (!Object.keys(st.baze).length) return;
  const puna = new Set(st.dijelovi.map((d) => d.c));
  for (const c of Object.keys(st.baze)) if (!puna.has(Number(c))) delete st.baze[c];
}

// ---------------------------------------------------------------- voda iz kante
export function mozeVodu(st, c, i = -1) {
  if (c < 0 || c >= P2 * P2) return 'Voda se lije samo na tvojoj parceli.';
  const t = otvoriTlo(st);
  if (mokroPolje(t.mokro, c)) return null; // kanta vrati vodu
  if (!st.kanta) return 'Kanta je prazna. Napuni je na jezeru ili potoku (stani u vodu i pritisni E).';
  if (stupciPolja(c).some((k) => suplje(t.h, k)) || curi(t.h, razlijVodu(t.h, [...st.voda, c]))) return 'Voda bi otekla u tunel. Prvo ga zatvori zemljom.';
  if (i >= 0 ? t.h[i] >= 0 : najniziUPolju(t.h, c) >= 0) return 'Voda ne bi ostala ovdje. Prvo iskopaj rupu (⛏️).';
  return null;
}
const najniziUPolju = (h, c) => Math.min(...stupciPolja(c).map((i) => h[i]));
/** Ulij vodu (razlije se po cijeloj rupi) ili je pokupi natrag. Vrati true ako je ulivena. */
export function vodaIzKante(st, c) {
  const t = otvoriTlo(st);
  if (mokroPolje(t.mokro, c)) {
    const bazen = razlijVodu(t.h, [c]);
    st.voda = st.voda.filter((v) => !stupciPolja(v).some((i) => bazen[i]));
    st.kanta = true;
    return false;
  }
  st.voda.push(c);
  st.kanta = false;
  return true;
}

// ---------------------------------------------------------------- stari domovi (lopata do verzije 1.63)
/**
 * Prije je lopata pomicala vrhove mreže od 2 m po pola metra (17 × 17 vrhova). Stara brda i rupe
 * postaju stupci iste visine, a polja s gradnjom su ravna da kuća ostane gdje je bila.
 */
export function izStarogTerena(teren, dijelovi, voda = []) {
  const W = P2 + 1;
  const v = (x, z) => (Number(teren[z * W + x]) || 0) / 2;
  const h = praznoTlo();
  const baze = {};
  const puna = new Set(dijelovi.map((d) => d.c));
  const mokra = new Set(voda);
  const stegni = (n) => Math.max(DNO, Math.min(VRH, Math.round(n)));
  for (let c = 0; c < P2 * P2; c++) {
    const x = c % P2;
    const z = (c / P2) | 0;
    const [a, b, d, e] = [v(x, z), v(x + 1, z), v(x, z + 1), v(x + 1, z + 1)];
    if (!a && !b && !d && !e) continue;
    const [i0, i1, i2, i3] = stupciPolja(c);
    if (puna.has(c)) {
      const n = stegni(Math.max(a, b, d, e));
      for (const i of [i0, i1, i2, i3]) h[i] = n;
      if (n) baze[c] = n;
      continue;
    }
    const u = (s, t) => a * (1 - s) * (1 - t) + b * s * (1 - t) + d * (1 - s) * t + e * s * t;
    [[i0, 0.25, 0.25], [i1, 0.75, 0.25], [i2, 0.25, 0.75], [i3, 0.75, 0.75]].forEach(([i, s, t]) => {
      h[i] = stegni(u(s, t));
      if (mokra.has(c)) h[i] = Math.min(-1, h[i]);
    });
  }
  return { tlo: pisiTlo(h), baze };
}

// ---------------------------------------------------------------- ciljanje
/**
 * Prva kocka zemlje na zraci (o = početak, d = smjer) u koordinatama parcele: x i z od 0 do 32,
 * y od ravnog tla. Vrati { i, k, n, ny, x, y, z, t }: stupac, visinu kocke, lice ([dx, dz] = strana,
 * [0, 0] uz ny = 1 gore ili -1 dolje) i točku.
 */
export function zrakaTla(h, o, d, dokle = 60) {
  const p = [o.x, o.y, o.z];
  const v = [d.x, d.y, d.z];
  const c = p.map(Math.floor);
  const korak = v.map((q) => (q > 0 ? 1 : -1));
  const du = v.map((q) => (q ? Math.abs(1 / q) : Infinity));
  const tt = v.map((q, a) => (q ? ((q > 0 ? c[a] + 1 : c[a]) - p[a]) / q : Infinity));
  const zemlja = () => puna(h, stupac(c[0], c[2]), c[1]);
  let vani = !zemlja(); // zraka koja počinje u zemlji prvo mora izaći iz nje
  for (;;) {
    const a = tt[0] < tt[1] ? (tt[0] < tt[2] ? 0 : 2) : tt[1] < tt[2] ? 1 : 2;
    const t = tt[a];
    if (t > dokle) return null;
    tt[a] += du[a];
    c[a] += korak[a];
    if (a === 1 && (c[1] > VRH + 60 || c[1] < DNO - 60)) return null;
    if (!zemlja()) {
      vani = true;
      continue;
    }
    if (!vani) continue;
    const n = a === 0 ? [-korak[0], 0] : a === 2 ? [0, -korak[2]] : [0, 0];
    return { i: stupac(c[0], c[2]), k: c[1], sx: c[0], sz: c[2], n, ny: a === 1 ? -korak[1] : 0, x: p[0] + v[0] * t, y: p[1] + v[1] * t, z: p[2] + v[2] * t, t };
  }
}
