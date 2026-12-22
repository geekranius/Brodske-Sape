// Dolina skloništa: raspored svijeta, zone, likovi, questovi i postignuća.
// Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
import { MJESTA_BROJ } from './sklonista-podaci.js';

export const SK_BOUNDS = { minX: -62, maxX: 62, minZ: -164, maxZ: 170 };
export const SK_SPAWN = { x: 0, z: 152, ry: Math.PI };
export const SK_JEZERCE = { x: 0, z: -147, r: 9 };
export const SK_INFO = { x: 9, z: 140 }; // info točka: popis skloništa, partneri, kod
// ulaz iz Broda: pred sjevernim vratima Livade, blizu azila
export const SK_ULAZ_BROD = { x: 80, z: 2.2 };
export const SK_POVRATAK_BROD = { x: 76, z: 1.5, ry: Math.PI };

// ------------------------------------------------------------------ parcele
// Šest sa svake strane aleje. Lokalno: u = metri od aleje prema kući, v = uzduž aleje.
export const PARC = { x0: 13, dub: 36, sir: 34, razmak: 42, z0: 100, vrata: 2.6 };
export const PARCELE = Array.from({ length: MJESTA_BROJ }, (_, i) => {
  const s = i % 2 ? 1 : -1; // lijevo pa desno, od dolaska prema jezercu
  const z = PARC.z0 - Math.floor(i / 2) * PARC.razmak;
  return { i, s, z, x: s * (PARC.x0 + PARC.dub / 2) };
});
export const naParceli = (p, u, v) => ({ x: p.s * (PARC.x0 + u), z: p.z + v });
/** Smjer (ry) prema aleji (−1) ili prema kući (+1). */
export const smjer = (p, prema = -1) => Math.atan2(p.s * prema, 0);
// 12 mjesta u dvorištu i dva uz aleju ispred ograde
export const PSI_MJESTA = [[8, 6], [11, -5.5], [19, 4.5], [15, 1.5], [22.5, -3], [-4, 11], [11, 3], [19, -5.5], [15, -3.5], [-4, -11.2], [22.5, 7], [7.5, -4], [15, 7], [19, 0]];
export const PLOCA = [-1.6, 6.4]; // oglasna ploča s popisom pasa, uz aleju
export const POMOC = [-1.6, -6.4]; // kutija za pomoć (donacije)
export const KUCA = { u: 31, v: 0, du: 7, dv: 17, h: 6.1 };
export const parcelaAt = (x, z) => PARCELE.find((p) => Math.abs(x - p.x) < PARC.dub / 2 && Math.abs(z - p.z) < PARC.sir / 2) || null;

/** Krug za šetnju: od vrata lijevo-desno po aleji i natrag u dvorište. */
export function krugSetnje(p) {
  const a = p.s * 3.2;
  const z1 = Math.max(-126, p.z - 26);
  const z2 = Math.min(128, p.z + 26);
  return [{ x: a, z: p.z }, { x: a, z: z1 }, { x: -a, z: z1 }, { x: -a, z: z2 }, { x: a, z: z2 }, { x: a, z: p.z }, naParceli(p, 6, 0)];
}

export const SK_ZONES = [
  { id: 'sk_dolazak', name: 'Trg dobrih šapa', rect: [-24, 122, 24, 168], color: '#c9b28c',
    fact: 'Skloništa rade zahvaljujući ljudima koji volontiraju: šeću pse, čiste, hrane i traže im dom.' },
  { id: 'sk_jezerce', name: 'Jezerce prijatelja', rect: [-24, -164, 24, -128], color: '#4fa3c7',
    fact: 'Mirna šetnja uz njuškanje psa umori više nego trčanje. Nos je psu isto što i nama knjiga.' },
  { id: 'sk_aleja', name: 'Aleja skloništa', rect: [-13, -128, 13, 122], color: '#b7a27a',
    fact: 'Pas u skloništu brže nađe dom kad ga netko redovito šeće: opusti se, pa ljudi vide kakav je zapravo.' },
  { id: 'sklonista', name: 'Dolina skloništa', rect: [-70, -170, 70, 175], color: '#7aa64a' },
];

export const SK_FAST_TRAVEL = [
  { id: 'sk_dolazak', region: 'sklonista', zone: 'sk_dolazak', name: 'Trg dobrih šapa', icon: '🏠', x: 0, z: 150, ry: Math.PI },
  { id: 'sk_aleja', region: 'sklonista', zone: 'sk_aleja', name: 'Sredina aleje', icon: '🌳', x: 0, z: -5, ry: Math.PI },
  { id: 'sk_jezerce', region: 'sklonista', zone: 'sk_jezerce', name: 'Jezerce prijatelja', icon: '🏞️', x: 0, z: -132, ry: Math.PI },
];

export const SK_REGION_INFO = { name: 'Dolina skloništa', short: 'Skloništa', loc: 'Dolini skloništa', icon: '🏠', lockHint: 'Nika kod sjevernih vrata Livade u Brodu vodi u Dolinu skloništa. Otvorena je za svakog psa.' };

const NIKA_LOOK = { shirt: 0x3f8f8b, pants: 0x3d4a5c, skin: 0xe2b48f, hair: 0x4a2f1c, scarf: 0xf2a541 };

export const SK_NPCS = [
  {
    id: 'sk_nika_brod', name: 'Nika', role: 'vodi u Dolinu skloništa', kind: 'human', emoji: '🏠',
    x: SK_ULAZ_BROD.x, z: SK_ULAZ_BROD.z, ry: Math.PI, region: 'brod', travel: 'sklonista', sklonista: true,
    look: NIKA_LOOK,
    idle: ['U Dolini skloništa žive psi koji čekaju svoj dom. Dođi im u posjet!', 'Pas iz skloništa nije pokvaren pas. Samo mu se nešto dogodilo.'],
  },
  {
    id: 'sk_nika', name: 'Nika', role: 'koordinatorica skloništa', kind: 'human', emoji: '🏠',
    x: -6, z: 139, ry: 0.4, region: 'sklonista', travel: 'brod', sklonista: true, quest: 'sk_prijatelj', quest2: 'sk_setnja_q',
    look: NIKA_LOOK,
    idle: ['Neki psi priđu odmah. Nekima treba sto malih posjeta. Vrijedi svaki.', 'Povjerenje raste polako, ali nikad ne nestane.', 'Kad sklonište upiše novog psa, on se pojavi ovdje u svom dvorištu.'],
    intro: [
      '{Dobrodošao|Dobrodošla} u Dolinu skloništa! Ja sam Nika. Svako dvorište uz ovu aleju je jedno sklonište.',
      'Psi u dvorištima čekaju dom, a do tada im treba prijatelj. Upoznaj jednog, nahrani ga i ohrabri. Bit će ti drago, i njemu još više.',
    ],
    intro2: [
      'Vidjela sam kako te gleda. To je početak prijateljstva!',
      'Znaš što psu iz skloništa najviše znači? Šetnja. Povedi prijatelja jedan krug po aleji i odigrajte lopticu.',
    ],
    thanks: ['Danas netko u dvorištu spava mirnije jer si {došao|došla}. Hvala ti!'],
    busy: ['Priđi psu u dvorištu i pritisni [E]. Otvorit će se njegova kartica.'],
  },
  {
    id: 'sk_dora', name: 'Veterinarka Dora', role: 'uči kako prići psu', kind: 'human', emoji: '🩺',
    x: -9, z: 130, ry: 0.9, region: 'sklonista', quest: 'sk_kviz',
    look: { shirt: 0xf2f6f8, pants: 0x5a8fb0, skin: 0xd9a98a, hair: 0xb5552b },
    idle: ['Cijepljen, čipiran i nahranjen pas je sretan pas.', 'Prvo pitaj čovjeka, onda psa. Tako se prilazi svakom psu.'],
    intro: [
      'Bok! Ja sam Dora, veterinarka. Prije nego što priđeš psu kojeg ne poznaješ, moraš znati nekoliko stvari.',
      'Imam pet pitanja. Vrijede i u igri i u stvarnom životu!',
    ],
    thanks: ['Sve znaš! Pokaži to i svojim ljudima.'],
  },
];

export const SK_QUESTS = [
  {
    id: 'sk_prijatelj', region: 'sklonista', title: 'Prijatelj iz skloništa', giver: 'sk_nika',
    text: 'Upoznaj psa u jednom od dvorišta, nahrani ga, ohrabri i osvoji njegovo prvo srce.',
    steps: [
      { type: 'flag', title: 'Upoznaj psa u dvorištu', flag: 'sk_upoznao', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Dvorišta su uz aleju, prvo je odmah lijevo. Uđi kroz vrata, priđi psu i pritisni [E]. Sramežljivim psima prilazi polako.' },
      { type: 'flag', title: 'Nahrani ga', flag: 'sk_nahranio', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Na kartici psa odaberi 🍖 Nahrani (3 kosti).' },
      { type: 'flag', title: 'Ohrabri ga', flag: 'sk_ohrabrio', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Na kartici psa odaberi 💛 Ohrabri, pa mirno ostani uz njega dok se srce ne napuni.' },
      { type: 'flag', title: 'Osvoji prvo srce povjerenja', flag: 'sk_srce', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Brini se dalje: voda, loptica i šetnja. Svaka briga jednom dnevno puni srce.' },
      { type: 'talk', title: 'Javi se Niki', npc: 'sk_nika', how: 'Nika stoji na Trgu dobrih šapa, na početku aleje.' },
    ],
    reward: { bones: 80, xp: 100 },
    done: 'Imaš prijatelja u skloništu. Sutra će te opet čekati!',
  },
  {
    id: 'sk_setnja_q', region: 'sklonista', title: 'Krug po aleji', giver: 'sk_nika',
    require: { quest: 'sk_prijatelj' },
    text: 'Povedi psa iz skloništa u šetnju i odigraj s njim lopticu.',
    steps: [
      { type: 'flag', title: 'Prošeći psa po aleji', flag: 'sk_setao', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Na kartici psa odaberi 🦮 Šetnja i prati svijetle stupove. Čekaj ga ako zaostane.' },
      { type: 'flag', title: 'Odigraj lopticu', flag: 'sk_loptao', region: 'sklonista', ...naParceli(PARCELE[0], 6, 0),
        how: 'Na kartici psa odaberi 🎾 Loptica: pokupi lopticu i donesi je prijatelju četiri puta.' },
      { type: 'talk', title: 'Javi se Niki', npc: 'sk_nika', how: 'Nika stoji na Trgu dobrih šapa, na početku aleje.' },
    ],
    reward: { bones: 120, xp: 140 },
    done: 'Prava šetnja! Nika kaže da su svi psi zavidni.',
  },
  {
    id: 'sk_kviz', region: 'sklonista', title: 'Kako prići psu', giver: 'sk_dora',
    text: 'Odgovori na Dorina pitanja o sigurnom susretu sa psom.',
    steps: [
      { type: 'riddle', title: 'Dorina pitanja', count: 5, riddles: [
        { q: 'Vidiš nepoznatog psa s vlasnikom. Što prvo?', options: ['Pitam vlasnika smijem li ga pomaziti', 'Odmah ga zagrlim', 'Potrčim prema njemu'], answer: 0, hint: 'Prvo pitaj čovjeka.' },
        { q: 'Kako daš psu da te upozna?', options: ['Stanem bočno i pustim da me ponjuši', 'Gledam ga ravno u oči i mašem rukama', 'Povučem ga za ogrlicu'], answer: 0, hint: 'Pas svijet upoznaje nosom.' },
        { q: 'Pas jede ili spava. Što radiš?', options: ['Pustim ga na miru', 'Uzmem mu zdjelu', 'Probudim ga da se igramo'], answer: 0, hint: 'I ti voliš mir dok jedeš.' },
        { q: 'Pas je spustio rep, okreće glavu i oblizuje se. Što ti govori?', options: ['Da mu je neugodno i treba prostora', 'Da želi zagrljaj', 'Da je gladan'], answer: 0, hint: 'To su znakovi nelagode.' },
        { q: 'Želiš udomiti psa. Tko odlučuje?', options: ['Cijela obitelj zajedno, uz sklonište', 'Samo ja, i to danas', 'Onaj tko prvi dođe'], answer: 0, hint: 'Pas ostaje s vama cijeli svoj život.' },
      ] },
    ],
    reward: { bones: 100, xp: 130 },
    done: 'Sada znaš prići svakom psu, i u igri i vani.',
  },
];

export const SK_ACHIEVEMENTS = [
  { id: 'sk_dosao', icon: '🏠', name: 'Posjet skloništu', desc: 'Dođi u Dolinu skloništa.' },
  { id: 'sk_srce5', icon: '💛', name: 'Najbolji prijatelj', desc: 'Skupi svih pet srca povjerenja s jednim psom iz skloništa.' },
  { id: 'sk_pet', icon: '🐾', name: 'Prijatelj svih', desc: 'Osvoji srce pet različitih pasa iz skloništa.' },
  { id: 'sk_donator', icon: '🎁', name: 'Dobro srce', desc: 'Upiši kod zahvale koji je sklonište dalo za stvarnu donaciju.' },
  { id: 'sk_udomitelj', icon: '❤️', name: 'Udomljen pas', desc: 'Udomi stvarnog psa iz skloništa i upiši kod udomljenja.' },
];

export const SK_ITEMS = {
  collar_udomljen: { id: 'collar_udomljen', slot: 'collar', rarity: 'epic', name: 'Ogrlica udomljenog psa', icon: '❤️', desc: 'Šarm +2, Izdržljivost +1. XP +10%, kosti +10%. Samo za pse koji su stvarno našli dom.', attrs: { sarm: 2, izdrzljivost: 1 }, stats: { xp: 1.1, bones: 1.1 } },
  charm_dobro_srce: { id: 'charm_dobro_srce', slot: 'charm', rarity: 'rare', name: 'Dobro srce', icon: '💝', desc: 'Šarm +1. XP +6%, kosti +6%. Zahvala skloništa za stvarnu donaciju.', attrs: { sarm: 1 }, stats: { xp: 1.06, bones: 1.06 } },
};
