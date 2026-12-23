// Oslonac: dio gradnje mora stajati na zemlji ili se držati nečega što stoji na zemlji.
// Čista pravila bez Three.js i DOM-a: ista su u igri, kod domaćina čopora i u testovima.
//
// Svaki dio ima „udaljenost od oslonca”: 0 na zemlji i na onome što je pod njim, a svaki korak
// postrance (na susjedno polje) dodaje 2. Preko NAJDALJE dio se ne može postaviti, pa most ili balkon
// smije stršati tri polja, a za više treba zid ili stup. Ono što već stoji nikad se ne ruši samo.
import { DIJELOVI, DIO_IDS, KAT, MAX_KAT } from './gradnja-podaci.js';
import { P2, bazaPolja, kopijaTla, mokroPolje, postaviKocku, poljeStupca, puna, razlijVodu, stupciPolja } from './tlo-parcele.js';

export const NAJVISE_KATOVA = 10; // novi dijelovi; stare više kuće (do MAX_KAT) ostaju
export const NAJVISE_METARA = 30; // od ravnog tla, i kad se gradi na brdu
export const POLJA_BEZ_OSLONCA = 3;
const PO_POLJU = 2; // korak na susjedno polje (sitna kocka uz kocku je pola toga)
const NAJDALJE = POLJA_BEZ_OSLONCA * PO_POLJU;
const DODIR = 0.3; // spojeno gradilište smije biti malo više ili niže
const SMJER = [[0, -1], [1, 0], [0, 1], [-1, 0]];

const PUNI_ZID = ['zid', 'prozor', 'vrata', 'luk'];
const RAVNI = ['pod', 'krov_ravni']; // ploča na dnu kata: na njoj se stoji u istom katu
/** 'zid' (na rubu), 'stup' (u sredini), 'sitno' (četvrtina), 'puno' (cijelo polje) ili 'predmet'. */
function oblik(id) {
  const D = DIJELOVI[id];
  if (!D.mat) return 'predmet';
  if (D.mini) return 'sitno';
  if (id === 'stup') return 'stup';
  return D.rub || PUNI_ZID.includes(id) || id === 'ograda' ? 'zid' : 'puno';
}
function visina(id) {
  const D = DIJELOVI[id];
  if (D.mini) return D.mini / 2;
  if (RAVNI.includes(id)) return 0;
  if (id === 'ograda' || id === 'pola_zida' || id === 'stepenice_pola') return 1;
  if (id === 'zabat' || (D.krov && id !== 'krov_strmi')) return 1.2;
  return KAT;
}

// ---------------------------------------------------------------- zemlja
/**
 * Doseže li zemlja u polju c visinu y (m od ravnog tla)? t = { h, baze, mokro } ili null (ravno).
 * Jedino mjesto na kojem oslonac čita zapis zemlje.
 */
export function dodirZemlje(t, c, y) {
  // kocka pod y ili kocka u kojoj je y: u tunelu ispod gradnje zemlje više nema
  return t ? stupciPolja(c).some((i) => puna(t.h, i, Math.ceil(y) - 1) || puna(t.h, i, Math.floor(y))) : y <= 0;
}
/** Koliko daleko od zemlje je dio koji počinje na visini y: 0 na njoj, 2 uz nju, inače Infinity. */
function odZemlje(m, c, y, l) {
  if (m.visina) return y <= m.visina(c) + DODIR ? 0 : Infinity;
  const v = y - (m.oy || 0);
  if (dodirZemlje(m.t, c, v)) return 0;
  if (l === 0 && m.t.mokro && mokroPolje(m.t.mokro, c)) return 0; // most i splav na vodi
  const x = c % P2;
  const z = (c / P2) | 0;
  for (const [dx, dz] of SMJER) {
    const a = x + dx;
    const b = z + dz;
    // preko ruba parcele je netaknuta zemlja
    if (a < 0 || b < 0 || a >= P2 || b >= P2 ? v <= 0 : dodirZemlje(m.t, b * P2 + a, v)) return PO_POLJU;
  }
  return Infinity;
}

// ---------------------------------------------------------------- što se s čim dodiruje
/** Mjesto = { dijelovi, t, ox, oz, oy | visina(c) }: gradilište ili komad čopora na zajedničkoj mreži polja. */
function cvor(m, d) {
  const baza = m.visina ? m.visina(d.c) : (m.oy || 0) + (m.t ? bazaPolja(m.t.h, m.t.baze, m.t.mokro, d.c) : 0);
  const dno = baza + d.l * KAT + (DIJELOVI[d.id].mini ? (d.s >> 2) / 2 : 0);
  return { d, m, x: (m.ox || 0) + (d.c % P2), z: (m.oz || 0) + ((d.c / P2) | 0), o: oblik(d.id), dno, vrh: dno + visina(d.id), k: Infinity };
}
const naRubu = (s, r) => (r === 0 ? !(s & 2) : r === 1 ? !!(s & 1) : r === 2 ? !!(s & 2) : !(s & 1));
const na = (A, B) => Math.abs(B.dno - A.vrh) < DODIR;
/** Koliko dalje od oslonca je B ako se drži za A u istom polju. */
function uPolju(A, B) {
  if (B.o === 'predmet') return na(A, B) && (RAVNI.includes(A.d.id) || A.d.id === 'blok' || A.o === 'sitno') ? 0 : Infinity;
  const zidStup = (A.o === 'zid' && B.o === 'stup') || (A.o === 'stup' && B.o === 'zid');
  if (zidStup) return Infinity;
  if (A.o === 'sitno' && B.o === 'sitno') {
    const dijele = (A.d.s & 3) ^ (B.d.s & 3);
    if (dijele === 3) return Infinity; // kutom se ne drže
    if (dijele) return A.dno < B.vrh - 0.01 && B.dno < A.vrh - 0.01 ? PO_POLJU / 2 : Infinity;
  } else if (A.o === 'sitno' && B.o === 'zid' ? !naRubu(A.d.s, B.d.r) : A.o === 'zid' && B.o === 'sitno' && !naRubu(B.d.s, A.d.r)) return Infinity;
  if (A.o === 'zid' && B.o === 'zid' && A.d.r !== B.d.r) {
    if ((A.d.r - B.d.r) % 2 === 0) return Infinity; // nasuprotni zidovi
    return A.dno < B.vrh - 0.01 && B.dno < A.vrh - 0.01 ? PO_POLJU / 2 : Infinity;
  }
  if (na(A, B)) return 0;
  if (na(B, A)) return PO_POLJU; // visi ispod
  return A.dno < B.vrh && B.dno < A.vrh ? PO_POLJU / 2 : Infinity;
}
/** Isto, kad je B u susjednom polju u smjeru r od A. */
function preko(A, B, r) {
  if (B.o === 'predmet' || A.o === 'stup' || B.o === 'stup') return Infinity;
  if (A.dno > B.vrh + DODIR || B.dno > A.vrh + DODIR) return Infinity;
  const r2 = (r + 2) % 4;
  if ((A.o === 'zid' && A.d.r === r2) || (B.o === 'zid' && B.d.r === r)) return Infinity; // na suprotnoj strani polja
  if ((A.o === 'sitno' && !naRubu(A.d.s, r)) || (B.o === 'sitno' && !naRubu(B.d.s, r2))) return Infinity;
  const aRub = A.o === 'zid' && A.d.r === r;
  const bRub = B.o === 'zid' && B.d.r === r2;
  if (A.o === 'zid' && B.o === 'zid' && !aRub && !bRub && A.d.r !== B.d.r) return Infinity;
  // zid na zajedničkom rubu nosi oba polja; mali korak ipak košta, da stube od podova i zidova ne idu u nedogled
  if ((aRub || bRub) && na(A, B)) return aRub && bRub ? 0 : PO_POLJU / 2;
  if (A.o === 'sitno' && B.o === 'sitno') {
    const uzduz = r % 2 ? 2 : 1; // četvrtine moraju biti jedna nasuprot drugoj
    return (A.d.s & uzduz) === (B.d.s & uzduz) && A.dno < B.vrh - 0.01 && B.dno < A.vrh - 0.01 ? PO_POLJU / 2 : Infinity;
  }
  return PO_POLJU;
}

const kljuc = (x, z) => x * 4096 + z;
function mreza(cvorovi) {
  const m = new Map();
  for (const n of cvorovi) {
    const k = kljuc(n.x, n.z);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(n);
  }
  return m;
}
/** Prođi sve što dodiruje A: fn(B, cijena od A do B). */
function dodiri(M, A, fn) {
  for (const B of M.get(kljuc(A.x, A.z)) || []) if (B !== A) fn(B, uPolju(A, B));
  for (let r = 0; r < 4; r++) for (const B of M.get(kljuc(A.x + SMJER[r][0], A.z + SMJER[r][1])) || []) fn(B, preko(A, B, r));
}
function izracunaj(cvorovi) {
  const M = mreza(cvorovi);
  const red = Array.from({ length: NAJDALJE + 1 }, () => []);
  const daj = (n, k) => {
    if (k >= n.k || k > NAJDALJE) return;
    n.k = k;
    red[k].push(n);
  };
  for (const n of cvorovi) daj(n, odZemlje(n.m, n.d.c, n.dno, DIJELOVI[n.d.id].mini && n.d.s >> 2 ? 1 : n.d.l));
  for (let k = 0; k <= NAJDALJE; k++) {
    for (let i = 0; i < red[k].length; i++) {
      const A = red[k][i];
      if (A.k !== k || A.o === 'predmet') continue; // predmet ništa ne nosi
      dodiri(M, A, (B, c) => daj(B, k + c));
    }
  }
  return M;
}

// obris se provjerava svaki kadar, a gradnja i zemlja se mijenjaju rijetko
const pamti = [];
const PAMTI = 4;
const RED = new Map(DIO_IDS.map((id, i) => [id, i]));
function stanje(mjesta) {
  const cvorovi = mjesta.flatMap((m) => m.dijelovi.map((d) => cvor(m, d)));
  let h = cvorovi.length;
  for (const n of cvorovi) h = (Math.imul(h, 31) + n.x * 7919 + n.z * 104729 + n.dno * 26 + n.d.r * 5 + (n.d.s || 0) * 613 + RED.get(n.d.id) * 1291) | 0;
  const zemlja = mjesta.map((m) => (m.oy || 0) + (m.t ? `${m.t.h.join()}|${m.t.h.sup ? [...m.t.h.sup].join(';') : ''}|${m.t.mokro?.join('') || ''}` : '')).join('|');
  const staro = pamti.find((p) => p.h === h && p.zemlja === zemlja);
  if (staro) return staro.M;
  const M = izracunaj(cvorovi);
  pamti.unshift({ h, zemlja, M });
  pamti.length = Math.min(pamti.length, PAMTI);
  return M;
}

// ---------------------------------------------------------------- pitanja
/** Zašto dio d ne bi stajao na mjestu mjesta[0] (ostala su spojena s njim), ili null. */
export function zastoPada(mjesta, d) {
  if (DIJELOVI[d.id].zidni) return null; // visi na zidu: to pravilo je u mozePostaviti
  const N = cvor(mjesta[0], d);
  let k = odZemlje(N.m, d.c, N.dno, DIJELOVI[d.id].mini && d.s >> 2 ? 1 : d.l);
  let dira = k < Infinity;
  if (k > 0) {
    // dodir se gleda od svakog susjeda prema novom dijelu
    const M = stanje(mjesta);
    const uzmi = (A, c) => {
      if (A.o === 'predmet' || c === Infinity) return;
      dira ||= A.k < Infinity;
      k = Math.min(k, A.k + c);
    };
    for (const A of M.get(kljuc(N.x, N.z)) || []) uzmi(A, uPolju(A, N));
    for (let r = 0; r < 4; r++) for (const A of M.get(kljuc(N.x - SMJER[r][0], N.z - SMJER[r][1])) || []) uzmi(A, preko(A, N, r));
  }
  if (k <= NAJDALJE) return null;
  if (N.o === 'predmet') return 'Ovo ne može lebdjeti. Prvo ispod postavi pod.';
  return dira
    ? `Predaleko je od oslonca. Bez zida ili stupa ispod gradnja smije stršati najviše ${POLJA_BEZ_OSLONCA} polja.`
    : 'U zraku se ne gradi. Kreni od tla ili spoji dio s gradnjom: ispod stavi zid ili stup.';
}
/** Dijelovi koji bi ostali u zraku kad se makne d (slike padnu sa zidom, pa se ne broje). */
export function stojiNa(mjesta, d) {
  const cvorovi = (bez) => mjesta.flatMap((m) => m.dijelovi.filter((x) => x !== bez).map((x) => cvor(m, x)));
  const prije = new Set();
  for (const l of izracunaj(cvorovi(null)).values()) for (const n of l) if (n.k < Infinity) prije.add(n.d);
  if (!prije.has(d)) return [];
  const out = [];
  for (const l of izracunaj(cvorovi(d)).values()) for (const n of l) if (n.k === Infinity && prije.has(n.d) && !DIJELOVI[n.d.id].zidni) out.push(n.d);
  return out;
}
/**
 * Koji bi dio ostao u zraku kad se iskopa kocka (stupac i, visina y)? Vrati ga ili null.
 * t = { h, baze, mokro, voda, polja }, kao u mozeKocka. Ono što je i prije lebdjelo se ne broji.
 */
export function padaBezZemlje(t, i, y) {
  const c = poljeStupca(i);
  const x = c % P2;
  const z = (c / P2) | 0;
  const blizu = [[0, 0], ...SMJER].filter(([dx, dz]) => x + dx >= 0 && x + dx < P2 && z + dz >= 0 && z + dz < P2).flatMap(([dx, dz]) => t.polja.get((z + dz) * P2 + x + dx) || []);
  if (!blizu.length) return null;
  const h = kopijaTla(t.h);
  postaviKocku(h, i, y, false);
  // gradnja ostaje na svojoj visini i kad se ispod nje kopa
  const baze = { ...t.baze, ...(t.polja.has(c) ? { [c]: bazaPolja(t.h, t.baze, t.mokro, c) } : null) };
  const poslije = { h, baze, mokro: t.voda?.length ? razlijVodu(h, t.voda) : t.mokro };
  const A = { t: { h: t.h, baze, mokro: t.mokro } };
  const B = { t: poslije };
  if (!blizu.some((d) => { const n = cvor(A, d); return odZemlje(A, d.c, n.dno, d.l) !== odZemlje(B, d.c, n.dno, d.l); })) return null;
  const dijelovi = [...t.polja.values()].flat();
  const prije = new Set();
  for (const l of stanje([{ ...A, dijelovi }]).values()) for (const n of l) if (n.k < Infinity) prije.add(kljucDijela(n.d));
  for (const l of stanje([{ ...B, dijelovi }]).values()) for (const n of l) if (n.k === Infinity && prije.has(kljucDijela(n.d)) && !DIJELOVI[n.d.id].zidni) return n.d;
  return null;
}
const kljucDijela = (d) => `${d.id}|${d.c}|${d.l}|${d.r}|${d.s || 0}`; // zapamćeno stanje može držati starije kopije dijelova
/** Je li dio previsoko? baza = visina tla ili temelja u tom polju. */
export function previsoko(l, baza = 0) {
  if (l >= Math.min(NAJVISE_KATOVA, MAX_KAT)) return `Najviše ${NAJVISE_KATOVA} katova.`;
  return baza + (l + 1) * KAT > NAJVISE_METARA ? `Previsoko: gradi se do ${NAJVISE_METARA} m iznad ravnog tla, i na brdu.` : null;
}
