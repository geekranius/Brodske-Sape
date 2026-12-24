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
import { curlingSvijet, Curling } from './sport-curling.js';
import { Olimpijska } from './sport-olimp.js';
import { atletikaSvijet, bazenSvijet, skokoviSvijet, veslanjeSvijet } from './sport-olimp-svijet.js';
import { stolniSvijet, StolniTenis } from './sport-stolni.js';
import { tenisSvijet, Tenis } from './sport-tenis.js';
import { skateSvijet, Skate } from './sport-skate.js';
import { UtrkaIgra, Gledatelji } from './utrke.js';
import { stazaSvijet } from './utrke-modeli.js';
import { dineSvijet } from './utrke-buggy-modeli.js';
import { UtrkaAviona, ZmajNaMetu } from './sport-letenje.js';

export const SPORT_IGRE = {
  nogomet: { svijet: nogometSvijet, igra: Nogomet },
  kosarka: { svijet: kosarkaSvijet, igra: Kosarka },
  curling: { svijet: curlingSvijet, igra: Curling },
  curling_papuk: { igra: Curling }, // stazu slaže papuk.js
  trcanje: { svijet: atletikaSvijet, igra: Olimpijska },
  dalj: { igra: Olimpijska }, // na istom stadionu
  koplje: { igra: Olimpijska },
  plivanje: { svijet: bazenSvijet, igra: Olimpijska },
  skokovi: { svijet: skokoviSvijet, igra: Olimpijska },
  veslanje: { svijet: veslanjeSvijet, igra: Olimpijska },
  stolni: { svijet: stolniSvijet, igra: StolniTenis },
  tenis: { svijet: tenisSvijet, igra: Tenis },
  skate: { svijet: skateSvijet, igra: Skate },
  auti: { svijet: (W, P) => stazaSvijet('auto', W, P), igra: UtrkaIgra, gledatelji: Gledatelji },
  motori: { svijet: (W, P) => stazaSvijet('motor', W, P), igra: UtrkaIgra },
  bicikli: { svijet: (W, P) => stazaSvijet('bicikl', W, P), igra: UtrkaIgra },
  buggy: { svijet: dineSvijet, igra: UtrkaIgra },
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
