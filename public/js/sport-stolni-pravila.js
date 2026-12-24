// Stolni tenis: zapis za popis sportova i mjesto stola. Pravila su u stolni-logika.js. Bez Three.js.
import { PROSTOR } from './divljina-krajevi.js';

const P = PROSTOR.stolni;
export const STOL_MJESTO = { x: P.x, z: P.z + 3 };
export const STOLNI = {
  id: 'stolni', name: 'Stolni tenis', icon: '🏓', prostor: 'stolni', prijava: { x: P.x, z: P.z - 16 },
  opis: 'Brze izmjene preko mreže. Topspin, rezani udarac, smeč i lob, sam ili u paru.',
  kako: [
    'Pomiči se lijevo i desno do mjesta gdje loptica stiže.',
    'Udari kad je mjera u zelenom polju: [Skok] ili gumbi 1 do 4.',
    'Dok udaraš, drži lijevo ili desno i loptica ide na tu stranu.',
    'Visoku lopticu smečiraj, a na tuđi smeč odgovori lobom.',
  ],
  ekipe: 2, po: { min: 1, max: 2, zadano: 1 },
  staze: [{ id: 'brzo', name: 'Brzo: do 7', icon: '⏱️' }, { id: 'set', name: 'Set do 11', icon: '🏓', duljina: 1.5 }, { id: 'tri', name: 'Dva dobivena seta', icon: '🏅', duljina: 2.5 }],
  statsi: { okretnost: 3, preciznost: 3, brzina: 1, snaga: 1 }, jed: 'bodova',
};
