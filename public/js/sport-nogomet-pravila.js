// Nogomet: zapis za odabir sporta i mjere igrališta (bez Three.js).
import { PROSTOR } from './divljina-krajevi.js';

const P = PROSTOR.nogomet;
export const NOGOMET = {
  id: 'nogomet', name: 'Nogomet', icon: '⚽', prostor: 'nogomet',
  opis: 'Dvije ekipe, golmani i jedna lopta. Oduzmi loptu, dodaj suigraču i zabij!',
  kako: ['Priđi lopti i pas je vodi. Drži [1] pa pusti za šut, a [2] je dodavanje.', 'Bez lopte: [1] oduzima loptu, a [2] traži dodavanje.', '[3] je finta s kojom prolaziš protivnika. Igra traje 3 minute.'],
  prijava: { x: P.x - 14, z: P.z + 31 },
  ekipe: 2, po: { min: 1, max: 5, zadano: 3 }, sam: false,
  statsi: { brzina: 3, snaga: 2, preciznost: 2, okretnost: 2, izdrzljivost: 1, taktika: 1 },
  jed: 'golova',
};
