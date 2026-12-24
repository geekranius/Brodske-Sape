// Curling: zapis za popis sportova. Fizika i pravila su u curling-logika.js. Bez Three.js.
import { CURLING_PAPUK } from './papuk-teren.js';

/** Borilište u Sportskom svijetu: dvije staze jedna uz drugu, igra se na prvoj. */
export const CURLING_SPORT = { x: 1290, z: 62, ry: Math.PI / 2, staza: 2 };

const zajednicko = {
  name: 'Curling', icon: '🥌',
  opis: 'Gurni kamen niz led i zaustavi ga što bliže sredini kuće. Metenjem mu pomažeš.',
  kako: [
    'Kad bacaš, namjesti metlu lijevo ili desno i snagu gore ili dolje. Kreni: [Skok].',
    'Pusti kamen kad je igla u zelenom, prije crvene crte: [Skok].',
    'Dok kamen klizi, meti da ide dalje i ravnije: drži [Skok]. Kad je kružić na karti zelen, stani.',
    'Bod nosi svaki kamen koji je bliži sredini od najboljeg protivničkog.',
  ],
  ekipe: 2,
  po: { min: 1, max: 4, zadano: 1 },
  staze: [
    { id: 'brza', name: 'Brzo: 2 enda', icon: '⏱️' },
    { id: 'srednja', name: 'Srednje: 4 enda', icon: '🥌', duljina: 2 },
    { id: 'prava', name: 'Olimpijski: 8 endova', icon: '🏅', duljina: 4 },
  ],
  statsi: { preciznost: 3, taktika: 2, snaga: 2, izdrzljivost: 1 },
  jed: 'bodova',
};
export const CURLING = { id: 'curling', prostor: 'curling', prijava: { x: 1290, z: 54 }, ...zajednicko };
export const CURLING_P = { id: 'curling_papuk', region: 'papuk', prijava: CURLING_PAPUK.prijava, ...zajednicko, name: 'Curling na Papuku' };
/** Na kojem se borilištu igra koji zapis. */
export const BORILISTE = { curling: CURLING_SPORT, curling_papuk: CURLING_PAPUK };
