// Tenis: zapis za popis sportova i mjesto terena. Pravila igre su u tenis-logika.js. Bez Three.js.
import { PROSTOR } from './divljina-krajevi.js';

const P = PROSTOR.tenis;
export const TENIS_MJESTO = { x: P.x, z: P.z + 3 };
export const TENIS = {
  id: 'tenis', name: 'Tenis', icon: '🎾', prostor: 'tenis', prijava: { x: P.x, z: P.z - 27 },
  opis: 'Trči po velikom terenu i vrati lopticu preko mreže. Jedan na jedan ili u paru.',
  kako: [
    'Dotrči do zelenog kruga: ondje ćeš najbolje dočekati lopticu.',
    'Pritisni udarac malo prije nego što loptica stigne. Pas je udari sam.',
    'Dok udaraš, drži smjer u koji želiš poslati lopticu.',
    'Za servis pritisni [Skok] dvaput: baci lopticu, pa je udari kad je mjera u zelenom.',
  ],
  ekipe: 2, po: { min: 1, max: 2, zadano: 1 },
  staze: [{ id: 'brzo', name: 'Kratko: do 2 gema', icon: '⏱️' }, { id: 'mec', name: 'Meč do 4 gema', icon: '🎾', duljina: 2.4 }, { id: 'set', name: 'Pravi set do 6', icon: '🏅', duljina: 3.6 }],
  statsi: { brzina: 3, preciznost: 2, okretnost: 2, snaga: 2, izdrzljivost: 1 }, jed: 'gemova',
};
