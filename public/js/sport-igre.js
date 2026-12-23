// Izgled i igra svakog sporta (Three.js). Zapis i pravila su u sport-popis.js.
//  svijet(W, prostor)  → složi igralište: jednom se zove kad se slaže Divljina. Unutra:
//                        W.stalniSudar(kolider)  sudari (odmah, i kad je pas daleko)
//                        W.mjesto(x, z, () => grupa, { doseg, r, spoji })  izgled, napravi se tek kad je pas blizu
//                        W.gy(x, z) visina tla, W.updaters.push((dt, t) => …) ono što se miče
//                        Najlakše: const A = alat({ id, x, z }, W) iz divljina-mjesta.js.
//  igra                → klasa jedne utakmice (što smije imati piše u sport.js, uz klasu Utakmica)
import { SPORTOVI } from './sport-popis.js';
import { PROSTOR } from './divljina-krajevi.js';
import { nogometSvijet, Nogomet } from './sport-nogomet.js';
import { kosarkaSvijet, Kosarka } from './sport-kosarka.js';
import { curlingSvijet, Curling } from './sport-curling.js';

export const SPORT_IGRE = {
  nogomet: { svijet: nogometSvijet, igra: Nogomet },
  kosarka: { svijet: kosarkaSvijet, igra: Kosarka },
  curling: { svijet: curlingSvijet, igra: Curling },
  curling_papuk: { igra: Curling }, // stazu slaže papuk.js
};

/** Sva igrališta Sportskog svijeta (zove divljina-svijet.js). */
export function dodajSportove(W) {
  for (const s of SPORTOVI) if ((s.region || 'divljina') === 'divljina') SPORT_IGRE[s.id]?.svijet?.(W, PROSTOR[s.prostor]);
}
