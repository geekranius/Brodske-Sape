// Sportski svijet: likovi, zadaci i postignuća. Ne uvozi content.js (uvozi ga preko divljina-sadrzaj.js).
import { NOGOMET } from './sport-nogomet-pravila.js';
import { KOSARKA } from './sport-kosarka-pravila.js';
import { SKOK_DALJ, PLIVANJE } from './sport-olimp-pravila.js';
import { CURLING } from './sport-curling-pravila.js';
import { PLOCA } from './sport-popis.js';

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
  {
    id: 'sp_ines', name: 'Atletičarka Ines', role: 'trči, skače i baca', kind: 'human', emoji: '🏃',
    ...kod(SKOK_DALJ, 4.5), ry: 0.2, region: 'divljina', quest: 'sp_skokudalj',
    look: izgled(0xd8453a, 0x1f3f8f, 0xe0ac84, 0x3a2418),
    intro: ['Na stadionu se trči, skače i baca koplje. Ja najviše volim skok u dalj!', 'Zatrči se, odrazi se prije crte i poleti u pijesak. Probaj!'],
    idle: ['Šape idu naizmjence, lijeva pa desna. Dvaput ista i odmah gubiš brzinu.', 'Kod skoka u dalj prijeđena crta znači da skok ne vrijedi.'],
    thanks: ['To je bio pravi let! Pijesak ti je još u ušima.'],
  },
  {
    id: 'sp_vlado', name: 'Spasilac Vlado', role: 'čuva bazene', kind: 'human', emoji: '🏊',
    ...kod(PLIVANJE, 4.5), ry: 0.2, region: 'divljina', quest: 'sp_bazen',
    look: izgled(0xffd23a, 0xc8322a, 0xd8a078, 0x2a1a10),
    intro: ['Bok! Pas pliva kao od šale, ali olimpijsko plivanje traži ritam.', 'Otplivaj jednu utrku, a ja ću mjeriti vrijeme.'],
    idle: ['Ne zaboravi udahnuti! Bez zraka plivaš sve sporije.', 'S tornja se skače s deset metara. Tko se usudi?'],
    thanks: ['Odlično plivanje! A sad se dobro otresi, samo ne na mene.'],
  },
  {
    id: 'sp_grga', name: 'Curlingaš Grga', role: 'čita led', kind: 'human', emoji: '🥌',
    ...kod(CURLING, 4.5), ry: 0.2, region: 'divljina', quest: 'sp_kamen',
    look: izgled(0x2a7a9a, 0x22303a, 0xf0c8a0, 0x8a8a8a, { hat: 0xc8322a }),
    intro: ['Curling zovu šah na ledu. Kamen teži gotovo dvadeset kila, a pobjeđuje pamet!', 'Kamen uvijek malo zakrene. Ciljaj pokraj kuće i pusti ga da skrene u nju.'],
    idle: ['Kad metlom trljaš led, kamen ide dalje i manje skreće.', 'Zadnji kamen u endu zove se čekić. Tko ga ima, taj vodi igru.'],
    thanks: ['Lijepo! Još malo pa te zovem u svoju ekipu.'],
  },
];
const PRED_PLOCOM = { x: PLOCA.x, z: PLOCA.z + 0.8 }; // strelica staje ondje gdje [E] otvara ploču
const vrati = (npc, ime, how) => ({ type: 'talk', title: `Vrati se: ${ime}`, npc, how });
export const SPORT_QUESTS = [
  {
    id: 'sp_prvi', region: 'divljina', title: 'Prvi trening', giver: 'sp_tena', text: 'Odigraj jednu igru u Sportskom svijetu.',
    steps: [
      korak('Odigraj bilo koji sport', 'sp_igra', PRED_PLOCOM, 'Priđi ploči na Trgu sporta i pritisni [E]. Odaberi sport i protivnike, pa pritisni Igraj!'),
      vrati('sp_tena', 'Trenerica Tena', 'Tena stoji na Trgu sporta, odmah iza velikih vrata.'),
    ],
    reward: { bones: 70, xp: 90 }, done: 'Prvi trening je gotov. Sada znaš kako se bira sport!',
  },
  {
    id: 'sp_pobjednik', region: 'divljina', title: 'Okus pobjede', giver: 'sp_tena', require: { allQuests: ['sp_prvi'] }, text: 'Pobijedi u bilo kojem sportu.',
    steps: [
      korak('Pobijedi u jednoj igri', 'sp_pobjeda', PRED_PLOCOM, 'Vrijedi svaki sport, protiv botova ili protiv igrača. Za početak odaberi lagane botove.'),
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
  {
    id: 'sp_skokudalj', region: 'divljina', title: 'Let u pijesak', giver: 'sp_ines', text: 'Natječi se u skoku u dalj.',
    steps: [
      korak('Završi skok u dalj', 'sp_dalj', SKOK_DALJ.prijava, 'Šape idu naizmjence, lijeva pa desna. Pred crtom drži [Skok] i pusti ga kad je kut u zelenom.'),
      vrati('sp_ines', 'Atletičarka Ines', 'Ines stoji na stadionu, kod prijave za skok u dalj.'),
    ],
    reward: { bones: 110, xp: 130 }, done: 'Ines je tvoj skok izmjerila dvaput. Vrijedi!',
  },
  {
    id: 'sp_bazen', region: 'divljina', title: 'Ritam u vodi', giver: 'sp_vlado', text: 'Otplivaj jednu utrku u olimpijskom bazenu.',
    steps: [
      korak('Otplivaj utrku', 'sp_plivanje', PLIVANJE.prijava, 'Pritisni [Skok] kad je mjera u zelenom i udahni prije nego što ti ponestane zraka.'),
      vrati('sp_vlado', 'Spasilac Vlado', 'Vlado stoji kod prijave za plivanje, uz bazen.'),
    ],
    reward: { bones: 110, xp: 130 }, done: 'Vlado je tvoje vrijeme zapisao na ploču uz bazen.',
  },
  {
    id: 'sp_kamen', region: 'divljina', title: 'Šah na ledu', giver: 'sp_grga', text: 'Odigraj jednu utakmicu curlinga.',
    steps: [
      korak('Odigraj curling', 'sp_curling', CURLING.prijava, 'Namjesti metlu i snagu, kreni i pusti kamen prije crvene crte. Dok klizi, meti da ide dalje.'),
      vrati('sp_grga', 'Curlingaš Grga', 'Grga stoji ispred leda za curling.'),
    ],
    reward: { bones: 130, xp: 150 }, done: 'Grga ti je darovao komadić starog kamena za curling.',
  },
];
export const SPORT_ACHIEVEMENTS = [
  { id: 'sp_pobjeda', icon: '🏆', name: 'Zlatna šapa', desc: 'Pobijedi u jednom sportu u Sportskom svijetu.' },
  { id: 'sp_svestran', icon: '🏅', name: 'Svestrani sportaš', desc: 'Odigraj pet različitih sportova.' },
];
