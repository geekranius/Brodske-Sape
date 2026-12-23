// Izgled i igra svakog sporta (Three.js). Zapis i pravila su u sport-popis.js.
//  svijet(W, prostor)  → složi igralište: jednom se zove kad se slaže Divljina. Unutra:
//                        W.stalniSudar(kolider)  sudari (odmah, i kad je pas daleko)
//                        W.mjesto(x, z, () => grupa, { doseg, r, spoji })  izgled, napravi se tek kad je pas blizu
//                        W.gy(x, z) visina tla, W.updaters.push((dt, t) => …) ono što se miče
//                        Najlakše: igraliste(W, { id, x, z }, (A) => …) i dijelovi iz sport-modeli.js.
//  igra                → klasa jedne utakmice (što smije imati piše u sport.js, uz klasu Utakmica)
import { SPORTOVI } from './sport-popis.js';
import { PROSTOR } from './divljina-krajevi.js';
import { igraliste, stupPrijave } from './sport-modeli.js';
import { trgSporta } from './sport-trg.js';
import { nogometSvijet, Nogomet } from './sport-nogomet.js';
import { kosarkaSvijet, Kosarka } from './sport-kosarka.js';
import { skateSvijet, Skate } from './sport-skate.js';
import { UtrkaIgra, Gledatelji } from './utrke.js';
import { stazaSvijet } from './utrke-modeli.js';
import { UtrkaAviona, ZmajNaMetu } from './sport-letenje.js';

export const SPORT_IGRE = {
  nogomet: { svijet: nogometSvijet, igra: Nogomet },
  kosarka: { svijet: kosarkaSvijet, igra: Kosarka },
  skate: { svijet: skateSvijet, igra: Skate },
  auti: { svijet: (W, P) => stazaSvijet('auto', W, P), igra: UtrkaIgra, gledatelji: Gledatelji },
  motori: { svijet: (W, P) => stazaSvijet('motor', W, P), igra: UtrkaIgra },
  bicikli: { svijet: (W, P) => stazaSvijet('bicikl', W, P), igra: UtrkaIgra },
  avioni: { igra: UtrkaAviona },
  zmajevi: { igra: ZmajNaMetu },
};

/** Sva igrališta Sportskog svijeta i stup za prijavu uz svako (zove divljina-svijet.js). */
export function dodajSportove(W) {
  trgSporta(W);
  for (const s of SPORTOVI) {
    if ((s.region || 'divljina') !== 'divljina') continue;
    SPORT_IGRE[s.id]?.svijet?.(W, PROSTOR[s.prostor]);
    igraliste(W, { id: `sp_${s.id}`, ...s.prijava }, (A) => stupPrijave(A, s), { doseg: 260, r: 3 });
  }
}
