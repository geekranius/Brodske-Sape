// Razmjena među igračima: što se smije dati i koliko vrijedi. Čiste funkcije (bez DOM-a i Three.js):
// iste provjere rade igra, server (hostcore.js) i primatelj, pa nitko ne može poslati izmišljenu stvar.
//
// Stavka je { k: vrsta, id, n: koliko, m?: ukrasi na predmetu }. Dati se može samo ono što je u
// VRSTE. Ukrasi (progress.ukrasi, i oni iz „Podrži igru”) namjerno nisu na popisu: ostaju tvoji.
import { TREATS } from './content.js';
import { RESURSI } from './gradnja-podaci.js';
import { UKRASI } from './ukrasi-podaci.js';
import { validGift, sellPrice } from './zanat.js';
import { cistiPredmet, jeVezan } from './oprema-logika.js';

export const VRSTE = {
  item: { name: 'Oprema', icon: '🎽', max: 1 },
  treat: { name: 'Poslastice', icon: '🍖', max: 999 },
  mat: { name: 'Materijali', icon: '🧱', max: 999 },
  gem: { name: 'Dragulji', icon: '💎', max: 999 },
  rune: { name: 'Rune', icon: '🔣', max: 999 },
  piece: { name: 'Dijelovi zbirki', icon: '🧩', max: 999 },
  res: { name: 'Iz Divljine', icon: '🌲', max: 9999 },
  kosti: { name: 'Kosti', icon: '🦴', max: 1000000 },
};
export const MJESTA = 12; // stavki po ponudi
export const POZIV_MS = 30000; // koliko poziv na razmjenu čeka odgovor
export const PREDAJA_MS = 12000; // koliko server čeka da obje strane predaju stvari
export const PROMJENA_MS = 2000; // nakon promjene ponude ne može se odmah pristati
export const ISHOD_MS = 6 * 3600000; // koliko server pamti kako je razmjena završila
export const POVRAT_MS = 3600000; // stvari u nedovršenoj razmjeni na drugom serveru vraćaju se nakon sat

// zašto se stvar ne može dati drugome (ili null)
export function neMozeSeDati(k, id, m = null) {
  if (UKRASI[id] || !VRSTE[k]) return 'Ukrasi su samo tvoji i ne mogu se dati.';
  if (k === 'item' && jeVezan(m ? { id, ...m } : id)) return 'Ovo je samo tvoje i ne može se dati.';
  if (k === 'treat' && TREATS[id]?.vezano) return 'Ovo je samo tvoje i ne može se dati.';
  return null;
}

// Provjerena stavka ili null. Nikad ne vraća ništa osim poznatih polja.
export function cistiStavku(s) {
  if (!s || typeof s !== 'object' || !Object.hasOwn(VRSTE, s.k)) return null;
  const k = s.k;
  const id = String(s.id ?? '');
  if (id in {}) return null; // 'constructor' i slično nije stvar
  const n = Math.floor(Number(s.n));
  if (!(n >= 1) || n > VRSTE[k].max) return null;
  if (k === 'kosti') return { k, id: 'kosti', n };
  if (UKRASI[id] || neMozeSeDati(k, id)) return null;
  if (k === 'res') return Object.hasOwn(RESURSI, id) ? { k, id, n } : null;
  if (k === 'item') {
    const p = cistiPredmet({ id, m: s.m, v: s.v });
    if (!p || jeVezan(p)) return null;
    return { k, id: p.id, n: 1, ...(p.m && Object.keys(p.m).length ? { m: p.m } : {}) };
  }
  return validGift(k, id) ? { k, id, n } : null;
}

export const kljucStavke = (s) => `${s.k}:${s.id}`;

// Cijela ponuda ili null ako je bilo što u njoj neispravno (ne propušta „skoro ispravne” ponude).
export function cistiPonudu(list) {
  if (!Array.isArray(list) || list.length > MJESTA) return null;
  const out = [];
  const vidjeno = new Set();
  for (const s of list) {
    const c = cistiStavku(s);
    if (!c || vidjeno.has(kljucStavke(c))) return null;
    vidjeno.add(kljucStavke(c));
    out.push(c);
  }
  return out;
}

// gruba vrijednost u kostima, samo za upozorenje „daješ puno više nego što dobivaš”
export function vrijednost(list) {
  let v = 0;
  for (const s of list) {
    if (s.k === 'kosti') v += s.n;
    else if (s.k === 'res') v += s.n * (RESURSI[s.id]?.mat ? 4 : 2);
    else v += s.n * sellPrice(s.k, s.id) * (s.k === 'item' ? 3 : 1); // prodaja opreme daje trećinu vrijednosti
  }
  return Math.round(v);
}

// 'poklon' = ne dobivaš ništa, 'malo' = daješ barem triput više, '' = u redu
export function procjena(dajem, dobivam) {
  if (!dajem.length) return '';
  if (!dobivam.length) return 'poklon';
  const a = vrijednost(dajem);
  return a > 60 && a > vrijednost(dobivam) * 3 ? 'malo' : '';
}

