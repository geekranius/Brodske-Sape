// Rječnik i engleske datoteke igre. Koristi ga server.mjs (prevodi pri posluživanju) i
// cloudflare/scripts/ugradi-datoteke.mjs (prevodi pri objavi).
//   en/*.json    { "hrvatski": "English" } za cijelu igru
//   rijeci.json  { "datoteka.js": { "riječ": "word", "polje:riječ": "word", "funkcija:riječ": "word" } } za kratke riječi koje su
//                drugdje oznaka ili imaju više značenja; ima prednost pred en/
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { POSLUZITELJ } from './posluzitelj.js';
import { izmjeneSkripte, izmjeneHtml, primijeni, tekstoviSkripte } from './alat.mjs';

const DIR = fileURLToPath(new URL('.', import.meta.url));
const citaj = (p) => fs.readFileSync(DIR + p, 'utf8');
const imena = fs.readdirSync(DIR + 'en').filter((f) => f.endsWith('.json')).sort();
const izvor = [...imena.map((f) => citaj('en/' + f)), citaj('rijeci.json'), citaj('alat.mjs'), citaj('rjecnik.mjs'), citaj('posluzitelj.js')];

export const RJECNIK = new Map(imena.flatMap((f, i) => Object.entries(JSON.parse(izvor[i]))));
export const RIJECI = JSON.parse(izvor[imena.length]);
/** Mijenja se sa svakom promjenom prijevoda. */
export const OTISAK_PRIJEVODA = createHash('sha256').update(izvor.join('\0')).digest('base64url').slice(0, 10);

/** Ove stranice i skripte vidi samo onaj tko vodi igru, pa ostaju hrvatske. */
export const SAMO_HRVATSKI = /^(devpanel|developer|konzola|sklonista-admin|greske|config|snimka|dev-provjera)\b/;

/** Kod domaćina sobe: šalje poruke igračima na oba jezika, pa ostaje hrvatski (vidi public/js/poruke.js). */
export const DOMACIN = /^(hostcore|razmjena-host|pohod-ekipe|dogadanja-host|vlak-host|gradilista-host|verzija|nadogradnja-host|filter)\.js$/;

/** nadji(tekst, niz) za alat.mjs, s riječima te datoteke. */
export function zaDatoteku(ime) {
  const svoje = RIJECI[ime] || {};
  return (tekst, niz) => {
    const polje = niz ? niz.kljuc || (niz.prije === '(' ? niz.prije2 : '') : '';
    return svoje[`${polje}:${tekst}`] ?? svoje[tekst] ?? RJECNIK.get(tekst);
  };
}

const POLJA_IZVORNO = new Set(['label', 'name', 'role', 'ostaje']);
/** Sadržaj izvorno.js: engleske oznake i imena → hrvatski, po kojima se biraju oblik, lice i glas. */
function izvorno(skripte) {
  const van = {};
  for (const [ime, src] of skripte) {
    if (!/content|sadrzaj|podaci|pohod-logika/.test(ime)) continue;
    const nadji = zaDatoteku(ime);
    for (const { tekst, niz } of tekstoviSkripte(src)) {
      if (!(POLJA_IZVORNO.has(niz.kljuc) || (niz.kljuc === 'ime' && ime === 'pohod-logika.js')) || tekst.length > 60 || tekst.includes('${')) continue;
      const en = nadji(tekst, niz);
      if (en && en !== tekst) van[en] ??= tekst;
    }
  }
  return van;
}

/** Rječnik u poruke.js: sve što domaćin i poslužitelj mogu poslati. */
function poruke(skripte) {
  const van = {};
  for (const [ime, src] of skripte) {
    if (!DOMACIN.test(ime)) continue;
    for (const { tekst } of tekstoviSkripte(src)) if (/\p{L}{2,}.* /u.test(tekst) && RJECNIK.has(tekst)) van[tekst] = RJECNIK.get(tekst);
  }
  return { ...van, ...POSLUZITELJ };
}
/** Prazan objekt iza `const IME = ` zamijeni sadržajem. */
const ispuni = (tekst, ime, sadrzaj) => {
  const od = tekst.indexOf('{}', tekst.indexOf(`const ${ime}`));
  if (od < 0) throw new Error(`nema mjesta za ${ime}`);
  return [[od, od + 2, JSON.stringify(sadrzaj)]];
};

/**
 * Izmjene [od, do, novo] koje od hrvatske datoteke rade englesku, ili null ako je ista.
 * sveSkripte: () => [[ime, sadržaj]…], potrebno samo za izvorno.js.
 */
export function izmjene(putanja, tekst, sveSkripte) {
  const ime = putanja.split('/').pop();
  if (SAMO_HRVATSKI.test(ime) || DOMACIN.test(ime)) return null;
  let l;
  if (ime === 'izvorno.js') l = ispuni(tekst, 'IZVORNO', izvorno(sveSkripte()));
  else if (ime === 'poruke.js') l = ispuni(tekst, 'RJECNIK', poruke(sveSkripte()));
  else if (/^\/js\/[^/]+\.js$/.test(putanja)) l = izmjeneSkripte(tekst, zaDatoteku(ime));
  else if (/^\/[^/]+\.html$/.test(putanja)) l = izmjeneHtml(tekst, zaDatoteku(ime));
  else if (ime === 'manifest.webmanifest') {
    const m = JSON.parse(tekst);
    for (const k of ['description']) m[k] = RJECNIK.get(m[k]) ?? m[k];
    return [[0, tekst.length, JSON.stringify({ ...m, lang: 'en' }, null, 2)]];
  }
  return l?.length ? l : null;
}
export const engleski = (putanja, tekst, sveSkripte) => {
  const l = izmjene(putanja, tekst, sveSkripte);
  return l && primijeni(tekst, l);
};

export { primijeni };

/** Izmjene u kraćem zapisu za objavu: [koliko prepisati, koliko preskočiti, novo, …], bez zajedničkog početka i kraja. */
export function zbijeno(tekst, l) {
  const van = [];
  let a = 0;
  for (let [p, k, t] of l) {
    while (p < k && t && tekst[p] === t[0]) [p, t] = [p + 1, t.slice(1)];
    while (p < k && t && tekst[k - 1] === t.at(-1)) [k, t] = [k - 1, t.slice(0, -1)];
    if (p === k && !t) continue;
    van.push(p - a, k - p, t);
    a = k;
  }
  return van;
}
