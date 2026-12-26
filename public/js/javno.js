// Javni serveri: pravila koja dijele igra, domaćin i Worker.
// Na javnom serveru sreću se nepoznati igrači, i djeca: zato se ondje pišu samo gotove poruke,
// a imena s psovkama ili podacima za kontakt se ne prikazuju.

import { imeUredu } from './filter.js';

/** Gotove poruke za chat. Preko mreže ide oznaka, pa svatko poruku vidi na svom jeziku. */
export const FRAZE = {
  bok: '👋 Bok!',
  za_mnom: '🐾 Pođi za mnom!',
  cekaj: '✋ Čekaj me!',
  pomoc: '🆘 Treba mi pomoć!',
  moze: '👍 Može!',
  ne_sada: '🙅 Ne sada.',
  hvala: '💛 Hvala!',
  bravo: '🎉 Bravo!',
  igra: '🎾 Idemo se igrati!',
  gdje: '🔎 Gdje si?',
  oprosti: '🙈 Oprosti!',
  odlazim: '🌙 Moram ići, bok!',
};

export const IME_NAJVISE = 30;
/** Više od ovoga jedan preglednik kao server ne može pouzdano držati. */
export const IGRACA_NAJVISE = 24;
export const IZBOR_IGRACA = [2, 4, 6, 8, 10, 12, 16, 20, 24];

// dijelovi riječi koji ne smiju stajati nigdje u imenu
const LOSE = ['kurac', 'kurc', 'kurv', 'pizd', 'picka', 'picku', 'jeb', 'govno', 'govna', 'sranj', 'drkad', 'drkan', 'peder', 'drolj', 'fuksa', 'siptar', 'ustas', 'cetnik', 'hitler', 'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagot', 'faggot', 'porn', 'penis', 'vagin', 'asshole', 'instagram', 'snapchat', 'tiktok', 'whatsapp', 'telegram', 'discord', 'http'];
// ovo samo kao cijela riječ, jer se nalazi i u pristojnim riječima
const LOSE_RIJECI = ['nazi', 'sex', 'seks', 'rape', 'insta', 'snap', 'viber', 'www', 'dick', 'cock'];
const ZNAKOVI = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

/** Smije li se ime pokazati nepoznatima (bez psovki, brojeva telefona i adresa). */
export function pristojno(ime) {
  if (!imeUredu(ime)) return false;
  const s = String(ime || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  if (/\d{6,}/.test(s.replace(/[\s./()+-]/g, ''))) return false;
  if (/\S@\S+\.\S|\.(com|net|org|hr|gg|me|io)\b/.test(s)) return false;
  const slova = s.replace(/[013457@$!]/g, (c) => ZNAKOVI[c]);
  const rijeci = slova.split(/[^a-z]+/);
  if (rijeci.some((r) => LOSE_RIJECI.includes(r))) return false;
  const spojeno = rijeci.join('');
  return !LOSE.some((l) => spojeno.includes(l));
}

export function cistoImeServera(ime) {
  return String(ime || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, IME_NAJVISE);
}
