// Sportski svijet: likovi, zadaci i postignuća. Ne uvozi content.js (uvozi ga preko divljina-sadrzaj.js).
import { NOGOMET } from './sport-nogomet-pravila.js';
import { KOSARKA } from './sport-kosarka-pravila.js';

const izgled = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });
const kod = (s, dx) => ({ x: s.prijava.x + dx, z: s.prijava.z - 0.6 });
const korak = (title, flag, m, how) => ({ type: 'flag', title, flag, region: 'divljina', x: m.x, z: m.z, how });

export const SPORT_NPCS = [
  {
    id: 'sp_tena', name: 'Trenerica Tena', role: 'vodi Sportski svijet', kind: 'human', emoji: '🏅',
    x: 899, z: 3, ry: -1.6, region: 'divljina', quest: 'sp_prvi', quest2: 'sp_pobjednik',
    look: izgled(0x2f8f4a, 0x22303a, 0xe8bd98, 0x5a3420, { hat: 0xf4f4f0 }),
    intro: ['Dobro {došao|došla} u Sportski svijet! Ovdje se svaki pas može okušati u svemu.', 'Odigraj jednu igru, bilo koju. Ako nemaš društvo, uskočit će naši psi.'],
    intro2: ['Sad kad znaš kako ide, vrijeme je za pravu pobjedu!', 'Botovi mogu biti lagani, srednji i teški. Odaberi kako ti paše.'],
    idle: ['Brz pas je dobar u svemu, ali snaga pomaže udarcu, a pamet preciznosti.', 'Na ploči pokraj mene su svi sportovi.'],
    busy: ['Hajde, na teren! Ploča sportova je odmah pokraj mene.'],
    thanks: ['Tako se to radi! Tko trenira, taj i pobjeđuje.'],
  },
  {
    id: 'sp_stipe', name: 'Sudac Stipe', role: 'sudi nogomet', kind: 'human', emoji: '⚽',
    ...kod(NOGOMET, 4.5), ry: 0.2, region: 'divljina', quest: 'sp_strijelac',
    look: izgled(0x22262b, 0x22262b, 0xf0c8a0, 0x2a1a10),
    intro: ['Fiju! Ja sam Stipe i sudim svaku utakmicu na ovom stadionu.', 'Zabij gol, pa ću te upisati među strijelce!'],
    idle: ['Finta je najbolja kad protivnik već krene na tebe.', 'Golman teško brani udarac u kut.'],
    thanks: ['Upisano! Tvoje ime je sada na popisu strijelaca.'],
  },
  {
    id: 'sp_dado', name: 'Košarkaš Dado', role: 'zakucava od malih nogu', kind: 'human', emoji: '🏀',
    ...kod(KOSARKA, 4.5), ry: Math.PI + 0.2, region: 'divljina', quest: 'sp_zakucavanje',
    look: izgled(0xff7a2a, 0x2a3a6a, 0x8a5a3a, 0x1a1210),
    intro: ['Hej! Psi su rođeni za košarku. Pogledaj samo kako skačete!', 'Dođi tik do koša s loptom i zakucaj. Hoću to vidjeti!'],
    idle: ['Pusti šut kad je mjera u zelenom polju. Precizan pas ima šire polje!', 'S velike daljine vrijedi tri poena.'],
    thanks: ['Obruč se još trese! Kakvo zakucavanje!'],
  },
];
const PLOCA = { x: 906, z: -5 };
const vrati = (npc, ime, how) => ({ type: 'talk', title: `Vrati se: ${ime}`, npc, how });
export const SPORT_QUESTS = [
  {
    id: 'sp_prvi', region: 'divljina', title: 'Prvi trening', giver: 'sp_tena', text: 'Odigraj jednu igru u Sportskom svijetu.',
    steps: [
      korak('Odigraj bilo koji sport', 'sp_igra', PLOCA, 'Priđi ploči na Trgu sporta i pritisni [E]. Odaberi sport i protivnike, pa pritisni Igraj!'),
      vrati('sp_tena', 'Trenerica Tena', 'Tena stoji na Trgu sporta, odmah iza velikih vrata.'),
    ],
    reward: { bones: 70, xp: 90 }, done: 'Prvi trening je gotov. Sada znaš kako se bira sport!',
  },
  {
    id: 'sp_pobjednik', region: 'divljina', title: 'Okus pobjede', giver: 'sp_tena', require: { allQuests: ['sp_prvi'] }, text: 'Pobijedi u bilo kojem sportu.',
    steps: [
      korak('Pobijedi u jednoj igri', 'sp_pobjeda', PLOCA, 'Vrijedi svaki sport, protiv botova ili protiv igrača. Za početak odaberi lagane botove.'),
      vrati('sp_tena', 'Trenerica Tena', 'Tena stoji na Trgu sporta, odmah iza velikih vrata.'),
    ],
    thanks: ['Znala sam! Pobjednik se vidi već po repu.', 'Teški botovi te čekaju kad god poželiš novi izazov.'],
    reward: { bones: 140, xp: 170 }, done: 'Pobjeda! Tena ti je namjestila mjesto na postolju.',
  },
  {
    id: 'sp_strijelac', region: 'divljina', title: 'Popis strijelaca', giver: 'sp_stipe', text: 'Zabij gol na nogometnom stadionu.',
    steps: [
      korak('Zabij gol', 'sp_gol', NOGOMET.prijava, 'Uzmi loptu, okreni se prema golu i drži Pucaj. Što duže držiš, to je udarac jači.'),
      vrati('sp_stipe', 'Sudac Stipe', 'Stipe stoji kraj ulaza na nogometni stadion.'),
    ],
    reward: { bones: 110, xp: 130 }, done: 'Tvoj gol je upisan u Stipinu bilježnicu.',
  },
  {
    id: 'sp_zakucavanje', region: 'divljina', title: 'Iznad obruča', giver: 'sp_dado', text: 'Zakucaj loptu na košarkaškom igralištu.',
    steps: [
      korak('Zakucaj loptu', 'sp_zakucao', KOSARKA.prijava, 'Vodi loptu tik do koša i pritisni Pucaj. Možeš i na treningu, bez protivnika.'),
      vrati('sp_dado', 'Košarkaš Dado', 'Dado stoji kraj ulaza na košarkaško igralište.'),
    ],
    reward: { bones: 110, xp: 130 }, done: 'Dado priznaje: bolje zakucavanje još nije vidio.',
  },
];
export const SPORT_ACHIEVEMENTS = [
  { id: 'sp_pobjeda', icon: '🏆', name: 'Zlatna šapa', desc: 'Pobijedi u jednom sportu u Sportskom svijetu.' },
  { id: 'sp_svestran', icon: '🏅', name: 'Svestrani sportaš', desc: 'Odigraj pet različitih sportova.' },
];
