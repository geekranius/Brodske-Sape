// Popis svih sportova Sportskog svijeta. Samo podaci i čista pravila (bez Three.js): čitaju ga i domaćin i igra.
//
// NOVI SPORT, četiri koraka:
//  1. Pravila i podaci u svojoj datoteci (npr. sport-odbojka-pravila.js) s jednim zapisom kao dolje,
//     i jedan red u SPORTOVI ovdje.
//  2. Izgled i igra u svojoj datoteci (npr. sport-odbojka.js) i jedan red u sport-igre.js.
//  3. Upute s tipkama u upute-podaci.js.
//  4. Prijevod svakog teksta u prijevod/en/dodano.json.
//
// Zapis sporta:
//  id, name, icon      ime u igri
//  opis                jedna rečenica (do 110 znakova)
//  kako                2 do 4 kratke rečenice s tipkama ([E], [Skok], [B]…)
//  region              kraj u kojem se igra (bez njega: 'divljina')
//  prostor             id iz PROSTORI (divljina-krajevi.js); izvan Sportskog svijeta izostavi
//  prijava             { x, z } gdje pas pritisne [E] i otvori odabir (stvarne koordinate)
//  ekipe               2 = dvije ekipe, 0 = svatko za sebe (utrke, skokovi…)
//  po                  { min, max, zadano }: igrača po ekipi, ili natjecatelja kad nema ekipa
//  sam                 true ako ima smisla i bez protivnika (trening, lov na rekord)
//  staze               (nije obavezno) [{ id, name, icon, duljina }]: staza, disciplina ili duljina koju bira domaćin;
//                      duljina = koliko puta veća nagrada, jer traje dulje (bez nje 1)
//  statsi              { brzina: 2, snaga: 1 … }: što je u ovom sportu važno (ključevi iz SPORT_STATSI), za
//                      prikaz na prozoru i za jakost botova
//  vozila              (nije obavezno) ključ iz GARAZA (vozila-podaci.js): igrač bira vozilo, a u sastavu je `vozilo`
//  manje               true ako je manji rezultat bolji (vrijeme), inače je veći bolji
//  jed                 jedinica rezultata za ispis ('s', 'm', 'bodova')
import { PROSTOR } from './divljina-krajevi.js';
import { naCurlingu } from './papuk-teren.js';
import { NOGOMET } from './sport-nogomet-pravila.js';
import { KOSARKA } from './sport-kosarka-pravila.js';
import { CURLING, CURLING_P } from './sport-curling-pravila.js';
import { SKATE } from './sport-skate-pravila.js';
import { OLIMPIJSKI } from './sport-olimp-pravila.js';
import { STOLNI } from './sport-stolni-pravila.js';
import { TENIS } from './sport-tenis-pravila.js';
import { UTRKE } from './sport-utrke-pravila.js';
import { AVIONI, ZMAJEVI } from './sport-letenje-pravila.js';

export const SPORTOVI = [
  NOGOMET,
  KOSARKA,
  TENIS,
  CURLING,
  CURLING_P,
  SKATE,
  ...UTRKE,
  ...OLIMPIJSKI,
  STOLNI,
  AVIONI,
  ZMAJEVI,
];
export const SPORT = Object.fromEntries(SPORTOVI.map((s) => [s.id, s]));
export const PLOCA = { x: 906, z: -8 }; // ploča sa svim sportovima na Trgu sporta

/** Je li točka na terenu tog sporta: cijeli njegov prostor, ne samo mjesto prijave. */
export function naTerenu(def, x, z) {
  if (def.region === 'papuk') return naCurlingu(x, z, 3);
  const P = PROSTOR[def.prostor];
  return !!P && Math.abs(x - P.x) <= P.w / 2 && Math.abs(z - P.z) <= P.d / 2;
}
/** Sportovi koji se igraju ovdje gdje pas stoji; prvi je onaj čija je prijava najbliža. */
export function sportoviOvdje(region, x, z) {
  const d = (s) => Math.hypot(s.prijava.x - x, s.prijava.z - z);
  return SPORTOVI.filter((s) => (s.region || 'divljina') === region && naTerenu(s, x, z)).sort((a, b) => d(a) - d(b));
}
