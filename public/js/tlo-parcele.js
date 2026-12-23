// Zemlja na parceli kao u Minecraftu: 32 × 32 stupca od 1 m, svaki se može iskopati ili nasuti po
// jednu kocku (1 m). Čista pravila bez Three.js i DOM-a: koriste ih gradnja, mreža i testovi.
//
// Sve stane u niz od 1024 slova (jedno po stupcu, 'k' = ravno tlo), pa je isti zapis u
// spremljenom napretku i na mreži. Prazan niz = netaknuta parcela.
// `baze`: na kojoj visini stoji gradnja u polju 2 × 2 m. Pamti se, pa kuća ne propadne kad se ispod nje kopa.
import { PARCELA } from './divljina-teren.js';
import { DIJELOVI } from './gradnja-podaci.js';

export const S = PARCELA.size; // 32 stupca po strani
export const STUPACA = S * S;
export const P2 = PARCELA.cells; // 16 polja za gradnju po strani
export const DNO = -10; // najdublja rupa (m)
export const VRH = 15; // najviše brdo (m)
export const VODA_ISPOD = 0.25; // voda u bazenu je malo ispod ruba
const NULA = 107; // 'k'
export const ZEMLJE_NAJVISE = 20; // kopanje puni torbu zemljom samo do ovoga, da ne zatrpa ostalo

export const praznoTlo = () => new Int8Array(STUPACA);
export function citajTlo(s) {
  const h = praznoTlo();
  if (valjanoTlo(s)) for (let i = 0; i < s.length; i++) h[i] = s.charCodeAt(i) - NULA;
  return h;
}
export function pisiTlo(h) {
  let s = '';
  let ravno = true;
  for (let i = 0; i < STUPACA; i++) {
    if (h[i]) ravno = false;
    s += String.fromCharCode(NULA + h[i]);
  }
  return ravno ? '' : s;
}
export const valjanoTlo = (s) => typeof s === 'string' && s.length === STUPACA && /^[a-z]+$/.test(s);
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
    if (h[i] < 0 && !mokro[i]) {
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
export const mokroPolje = (mokro, c) => stupciPolja(c).some((i) => mokro[i]);

/** Najviša stuba koju pas u hodu prijeđe (kocka je 1 m; malo više zbog vode ispod ruba). */
export const STUBA = 1.3;
/**
 * Stupci s kojih pas sam ode s parcele, kocku po kocku: 1 = izlaz postoji, 0 = rupa (ili ograda od
 * zemlje) iz koje se hodom ne može. Ide od ruba parcele prema unutra; silazak je uvijek moguć.
 */
export function putVan(h, mokro) {
  const v = (i) => (mokro?.[i] ? -VODA_ISPOD : h[i]);
  const van = new Uint8Array(STUPACA);
  const red = [];
  const u = (i, cilj) => {
    if (van[i] || cilj - v(i) > STUBA) return;
    van[i] = 1;
    red.push(i);
  };
  for (let k = 0; k < S; k++) for (const i of [k, (S - 1) * S + k, k * S, k * S + S - 1]) u(i, 0);
  while (red.length) {
    const i = red.pop();
    const x = i % S;
    if (x > 0) u(i - 1, v(i));
    if (x < S - 1) u(i + 1, v(i));
    if (i >= S) u(i - S, v(i));
    if (i < STUPACA - S) u(i + S, v(i));
  }
  return van;
}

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
 * Može li se stupac i spustiti (smjer -1) ili podići (+1)? Vrati null ili poruku.
 * t = { h, baze, mokro, polja } (polja = poPoljima(dijelovi)).
 */
export function mozeStupac(t, i, smjer) {
  if (i < 0 || i >= STUPACA) return 'Kopa se samo na tvojoj parceli (zlatni rub).';
  if (smjer < 0 && t.h[i] <= DNO) return 'Dublje ne ide: tu je tvrda stijena.';
  if (smjer > 0 && t.h[i] >= VRH) return 'Više ne ide: brdo bi se odronilo.';
  const c = poljeStupca(i);
  const tu = t.polja.get(c);
  if (!tu) return null;
  if (smjer < 0) {
    const pod = tu.some((d) => d.l === 0 && d.id === 'pod');
    const smeta = !pod && tu.find((d) => d.l === 0 && naZemlji(d));
    return smeta ? `Tu stoji: ${DIJELOVI[smeta.id].name}. Prvo to sruši pa kopaj.` : null;
  }
  return t.h[i] + 1 > bazaPolja(t.h, t.baze, t.mokro, c) ? 'Tu stoji gradnja. Prvo je sruši pa dodaj zemlju.' : null;
}

/** Stanje parcele spremno za kopanje (iz spremljenog napretka). */
export function otvoriTlo(st) {
  const h = citajTlo(st.tlo);
  return { h, baze: { ...st.baze }, mokro: razlijVodu(h, st.voda), polja: poPoljima(st.dijelovi) };
}
/**
 * Pomakni popis stupaca za jednu kocku. Mijenja st (tlo, baze, voda, zemlja u torbi).
 * Vrati popis stupaca koji su se stvarno pomaknuli.
 */
export function pomakniStupce(st, popis, smjer) {
  const t = otvoriTlo(st);
  const gotovo = [];
  for (const i of popis) {
    if (mozeStupac(t, i, smjer)) continue;
    const c = poljeStupca(i);
    // kuća ostaje na svojoj visini i kad se ispod nje kopa
    if (t.polja.has(c) && t.baze[c] == null) t.baze[c] = bazaPolja(t.h, t.baze, t.mokro, c);
    t.h[i] += smjer;
    gotovo.push(i);
  }
  if (!gotovo.length) return gotovo;
  zapisi(st, t);
  if (smjer < 0 && st.res) {
    const n = Math.min(gotovo.length, ZEMLJE_NAJVISE - (st.res.zemlja || 0));
    if (n > 0) st.res.zemlja = (st.res.zemlja || 0) + n;
  }
  return gotovo;
}
function zapisi(st, t) {
  st.tlo = pisiTlo(t.h);
  st.baze = t.baze;
  if (!st.voda.length) return;
  // zatrpan je dio bazena u koji je voda ulivena: ostatak bazena ostaje pun
  const voda = st.voda.filter((c) => stupciPolja(c).some((i) => t.h[i] < 0));
  let mokro = razlijVodu(t.h, voda);
  for (let i = 0; i < STUPACA; i++) {
    if (!t.mokro[i] || t.h[i] >= 0 || mokro[i]) continue;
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
  const cilj = citajTlo(prije.tlo);
  for (let i = 0; i < STUPACA; i++) {
    if (cilj[i] === t.h[i]) continue;
    const smjer = Math.sign(cilj[i] - t.h[i]);
    const c = poljeStupca(i);
    if (t.polja.has(c) && t.baze[c] == null) t.baze[c] = bazaPolja(t.h, t.baze, t.mokro, c);
    while (t.h[i] !== cilj[i] && !mozeStupac(t, i, smjer)) t.h[i] += smjer;
  }
  if (String(st.voda) === prije.poslije) st.voda = [...prije.voda]; // zatrpan bazen je opet pun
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
 * y od ravnog tla. Vrati { i, n, x, y, z, t }: stupac, lice ([0,0] = gore ili [dx,dz] = strana) i točku.
 */
export function zrakaTla(h, o, d, dokle = 60) {
  const visina = (x, z) => {
    const i = stupac(x, z);
    return i < 0 ? 0 : h[i];
  };
  let x = Math.floor(o.x);
  let z = Math.floor(o.z);
  const sx = d.x > 0 ? 1 : -1;
  const sz = d.z > 0 ? 1 : -1;
  const rub = (p, q, s) => (q ? ((s > 0 ? Math.floor(p) + 1 : Math.floor(p)) - p) / q : Infinity);
  let tx = rub(o.x, d.x, sx);
  let tz = rub(o.z, d.z, sz);
  const ux = d.x ? Math.abs(1 / d.x) : Infinity;
  const uz = d.z ? Math.abs(1 / d.z) : Infinity;
  let t = 0;
  let n = null;
  const out = (tt, lice) => ({ i: stupac(x, z), sx: x, sz: z, n: lice, x: o.x + d.x * tt, y: o.y + d.y * tt, z: o.z + d.z * tt, t: tt });
  while (t <= dokle) {
    const top = visina(x, z);
    if (n && o.y + d.y * t < top) return out(t, n);
    const kraj = Math.min(tx, tz, dokle + 1);
    if (d.y < 0 && o.y + d.y * kraj <= top && o.y + d.y * t >= top) return out((top - o.y) / d.y, [0, 0]);
    if (tx < tz) {
      t = tx;
      tx += ux;
      x += sx;
      n = [-sx, 0];
    } else {
      t = tz;
      tz += uz;
      z += sz;
      n = [0, -sz];
    }
  }
  return null;
}
