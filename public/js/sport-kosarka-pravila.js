// Košarka: zapis za odabir sporta i mjere igrališta (bez Three.js).
import { PROSTOR } from './divljina-krajevi.js';

const P = PROSTOR.kosarka;
export const KOSARKA = {
  id: 'kosarka', name: 'Košarka', icon: '🏀', prostor: 'kosarka',
  opis: 'Koševi za dva i tri poena, zakucavanja, blokade i dodavanja.',
  kako: ['Drži [1] i pusti kad je mjera u zelenom polju: tada lopta ide u koš.', '[2] dodaje suigraču. Bez lopte [1] skače u blok, a [2] krade loptu.', '[3] je lažnjak. Tik do koša [1] zakucava. Igra traje 3 minute.'],
  prijava: { x: P.x - 14, z: P.z - 22 },
  ekipe: 2, po: { min: 1, max: 3, zadano: 2 }, sam: true,
  statsi: { preciznost: 3, skok: 2, brzina: 2, okretnost: 2, snaga: 1, izdrzljivost: 1 },
  jed: 'poena',
};
