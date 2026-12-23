// Jezik igre. Kod je na hrvatskom; engleska inačica (/en/) nastaje iz istog koda i rječnika u
// prijevod/ (vidi prijevod/alat.mjs), pa ovdje u njoj piše 'en'.
import { IZVORNO } from './izvorno.js';

/** Riječ koja je drugdje u istoj datoteci i oznaka: prevodi se samo ovdje, `T('stoj')`. */
export const T = (rijec) => rijec;

export const JEZIK = T('hr');
export const ENGLESKI = JEZIK === 'en';
/** Za datume, brojeve i abecedu. */
export const LOKALNO = ENGLESKI ? 'en-GB' : 'hr-HR';
export const ZAREZ = ENGLESKI ? '.' : ','; // u decimalnom broju

/**
 * Hrvatski oblik oznake ili imena. Oblik predmeta, lice i glas lika biraju se po hrvatskom imenu, da
 * isti lik na oba jezika izgleda i zvuči jednako.
 */
export const izvorno = (tekst) => IZVORNO[tekst] ?? tekst;

/** Je li uz broj jednina: hrvatski 1, 21, 31…, engleski samo 1. */
export const jednina = (n) => (ENGLESKI ? n === 1 : n % 10 === 1 && n % 100 !== 11);

const SPOL = { muško: T('muško'), ženka: T('ženka') };
/** Spol psa za ispis; u podacima uvijek piše 'muško' ili 'ženka'. */
export const spolPsa = (spol) => SPOL[spol] || spol;
