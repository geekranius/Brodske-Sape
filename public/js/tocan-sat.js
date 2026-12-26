// Točno vrijeme za ono što svi gledaju zajedno (doček i dronovi). Sat na uređaju zna kasniti ili
// žuriti i po nekoliko minuta, pa se uspoređuje s poslužiteljem. Bez poslužitelja vrijedi sat uređaja.
const NAJDULJE = 4000; // odgovor koji je putovao dulje od ovoga (ms) nije pouzdan
const OPET = 15 * 60000;
const OPET_BRZO = 20000; // prvo mjerenje pada u učitavanje igre i zna kasniti: ponovi ga kad se smiri
const DOBAR = 250;

let pomak = 0;
let zadnji = -Infinity;
let losih = 0;

/** Vrijeme na poslužitelju u trenutku upita: `sada` iz odgovora, poslano i primljeno po satu uređaja. */
export function uskladi(sada, poslano, primljeno) {
  const put = primljeno - poslano;
  if (!Number.isFinite(sada) || !(put >= 0 && put <= NAJDULJE)) return false;
  const novi = sada - (poslano + primljeno) / 2;
  // sitnu razliku pravi i sama mreža: slika na nebu zbog nje ne smije poskočiti
  if (Math.abs(novi - pomak) > put / 2 + 150) pomak = novi;
  zadnji = primljeno;
  losih = put > DOBAR ? losih + 1 : 0;
  return true;
}
export const tocnoSada = () => Date.now() + pomak;
export const pomakSata = () => pomak;

let ceka = false;
/** Povremeno provjeri sat (kad se kartica vrati iz pozadine ili prođe četvrt sata). */
export async function osvjeziSat(dohvati = () => fetch('/api/status', { cache: 'no-store' })) {
  const poslano = Date.now();
  if (ceka || Math.abs(poslano - zadnji) < (losih && losih < 4 ? OPET_BRZO : OPET)) return;
  ceka = true;
  zadnji = poslano; // i neuspjeh čeka do sljedećeg puta
  try {
    const r = await dohvati();
    const primljeno = Date.now(); // zaglavlje je stiglo, tijelo je kratko
    if (r.ok) uskladi((await r.json()).sada, poslano, primljeno);
  } catch {
    /* bez poslužitelja: sat uređaja */
  }
  ceka = false;
}
