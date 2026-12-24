// Pohodi čopora: sadržaj (zone, likovi, questovi, oprema, postignuća) za Predvorje čopora i pohode.
// Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
// Pravila i raspored su u pohod-logika.js, 3D u pohod-svijet.js, upravljanje u pohod.js.

export const PREDVORJE_SPAWN = { x: 0, z: 19, ry: Math.PI };
export const POHOD_SPAWN = { x: 0, z: 4, ry: Math.PI };
// portal u Brodu, zapadno od Trga pobjede
export const POHOD_ULAZ = { region: 'brod', x: -13, z: 14, ry: Math.PI / 2, r: 3.4, out: { x: -9.4, z: 14, ry: Math.PI / 2 } };
// izlaz iz predvorja (iza leđa kad pas stigne)
export const PREDVORJE_IZLAZ = { x: 0, z: 24.5 };
export const PREDVORJE_PLOCA = { x: 0, z: 1.5 };
// tri portala u predvorju: tko priđe i pritisne E, otvori prozor ekipe s tim svijetom
export const PORTALI = [
  { vrsta: 'oblaci', x: -17, z: -9, ry: 1.05, boja: 0x8fd3ff },
  { vrsta: 'tamnica', x: 0, z: -19, ry: 0, boja: 0xb48cff },
  { vrsta: 'vrt', x: 17, z: -9, ry: -1.05, boja: 0x8fe06a },
];

export const PREDVORJE_ZONES = [
  { id: 'pred_portali', name: 'Portali pohoda', rect: [-26, -26, 26, -3], color: '#6a5aa8',
    fact: 'Vukovi i psi love i putuju u čoporu. Zajedno mogu ono što nijedan ne može sam.' },
  { id: 'pred_trg', name: 'Trg čopora', rect: [-26, -3, 26, 26], color: '#8a7ab8',
    fact: 'Psi se razumiju bez riječi: položaj repa, ušiju i tijela kaže drugima kako se osjećaju.' },
  { id: 'predvorje', name: 'Predvorje čopora', rect: [-60, -60, 60, 60], color: '#5a4a90' },
];
export const POHOD_ZONES = [{ id: 'pohod', name: 'Pohod čopora', rect: [-500, -500, 500, 500], color: '#6a5aa8' }];

export const POHOD_REGION_INFO = {
  predvorje: { name: 'Predvorje čopora', short: 'Predvorje', loc: 'Predvorju čopora', icon: '🌀', lockHint: 'Portal čopora je u Brodu, zapadno od Trga pobjede, kod kujice Bure (razina 2).' },
  pohod: { name: 'Pohod čopora', short: 'Pohod', loc: 'pohodu', icon: '🐾', lockHint: 'U pohod se ide s ekipom iz Predvorja čopora. Pridruži se tipkom Z.' },
};
export const POHOD_FAST_TRAVEL = [
  { id: 'pred_trg', region: 'predvorje', zone: 'pred_trg', name: 'Predvorje čopora', icon: '🌀', x: 0, z: 19, ry: Math.PI },
];

// Bura je tornjak, hrvatska pasmina koja čuva stada
export const BURA_DOG = {
  id: 'bura', name: 'Bura',
  colors: { coat: 0xf2ece0, light: 0xffffff, dark: 0x3a322c, ear: 0x3a322c, eye: 0x5a3a20, nose: 0x1e1612 },
  look: { pattern: 'patch', ears: 'floppy', tail: 'bushy', fluff: 1.35, size: 1.15 },
};

export const POHOD_NPCS = [
  {
    id: 'bura', name: 'Bura', role: 'čuvarica čopora', kind: 'dog', emoji: '🐕‍🦺', dogDef: BURA_DOG, markerY: 1.9,
    x: -9.5, z: 17.6, ry: 1.2, region: 'brod', quest: 'copor_zov',
    idle: ['Ja sam tornjak. Moji su stoljećima čuvali stada na planinama. Ja čuvam čopor.', 'Portal vodi u Predvorje čopora. Tamo se skupljaju ekipe.', 'Sam pas je brz. Čopor je nezaustavljiv.'],
    intro: [
      'Stani, njuško! Ja sam Bura, čuvarica čopora. Vidiš li ovaj portal?',
      'Iza njega su tamnice koje se svaki put slože drukčije, i svjetovi koje nijedan pas ne može prijeći sam.',
      'Unutra nema borbe. Ali treba stajati na pravom mjestu, zalajati u isti tren i držati most jedno drugome.',
      'Uđi u Predvorje, povedi prijatelja ili psa pomoćnika i prijeđite zajedno prvu tamnicu.',
    ],
    thanks: ['Čula sam vas čak ovdje! Sad ste pravi čopor.'],
    busy: ['Prijatelj ti treba biti na istom serveru. Nemaš s kim? U Predvorju sjede psi pomoćnici, za nešto kostiju idu s tobom cijeli dan.'],
    lockedLines: ['Portal je za pse koji već znaju osnove. Vrati se kad budeš razina 2.'],
  },
  {
    id: 'bura_p', name: 'Bura', role: 'čuvarica čopora', kind: 'dog', emoji: '🐕‍🦺', dogDef: BURA_DOG, markerY: 1.9,
    x: 6.5, z: 9, ry: 0.4, region: 'predvorje', quest: 'copor_oblaci',
    idle: [
      'Težina se ravna po razini cijele ekipe, pa mladi i stari psi mogu zajedno.',
      'Kad ekipa svlada tamnicu, vođa može podići izazov. Teže je, ali je nagrada veća.',
      'Ako netko ispadne, ostali mogu dalje. Zagonetke se prilagode broju pasa.',
      'Ako padneš, ništa strašno. Vratiš se na ulaz sobe.',
      'Svaki pas ima svoju klasu. Čuvar gura, Mudrac pamti, Srce čopora nasmijava. Šareni čopor je najjači.',
      'Psi uz rub trga čekaju posao. Plati jednom i idu s tobom 24 sata.',
    ],
    intro: [
      'Tamnicu ste svladali. Sad gledaj lijevi portal: Oblačni otoci.',
      'Gore mostovi postoje samo dok ih netko drži. Povedi ekipu i razveselite Oluju Grmelja.',
    ],
    thanks: ['Tako se to radi! Zajedno.'],
    busy: ['Otvori prozor ekipe kod portala ili tipkom Z, odaberi svijet i kreni kad svi budu spremni.'],
    lockedLines: ['Prvo prijeđi jednu promjenjivu tamnicu s ekipom. Srednji portal, ravno naprijed.'],
  },
];

const PRED = { region: 'predvorje' };
export const POHOD_QUESTS = [
  {
    id: 'copor_zov', region: 'brod', title: 'Zov čopora', giver: 'bura', coop: true, require: { level: 2 },
    text: 'Bura čuva portal u Predvorje čopora. Povedi prijatelja ili psa pomoćnika i prijeđite zajedno tamnicu koja se svaki put složi drukčije.',
    steps: [
      { type: 'flag', title: 'Uđi u Predvorje čopora', how: 'Portal je odmah do Bure, na zapadnoj strani Trga pobjede. Stani pred njega i pritisni [E].', flag: 'poh_predvorje', region: 'brod', x: POHOD_ULAZ.x + 1.6, z: POHOD_ULAZ.z },
      { type: 'flag', title: 'Budi u ekipi s još jednim psom', how: 'Priđi ploči nasred trga i pritisni [E]. Pridruži se nečijoj ekipi ili dodirni „Unajmi” kod psa pomoćnika. Prijatelj mora biti na istom serveru.', flag: 'poh_ekipa', ...PRED, x: PREDVORJE_PLOCA.x, z: PREDVORJE_PLOCA.z + 2.4 },
      { type: 'flag', title: 'Prijeđite promjenjivu tamnicu', how: 'U prozoru ekipe odaberi 🌀 Promjenjive tamnice. Kad svi pritisnu „Spremno”, krećete zajedno. Na kraju razveselite čuvara.', flag: 'poh_tamnica', ...PRED, x: 0, z: -15.5 },
      { type: 'talk', title: 'Javi se Buri', npc: 'bura_p', alt: ['bura'] },
    ],
    reward: { bones: 260, xp: 320, skillPoint: 1 },
    done: 'Bura te upisala u čopor. Od sada možeš u svaki pohod!',
  },
  {
    id: 'copor_oblaci', region: 'predvorje', title: 'Otoci na nebu', giver: 'bura_p', coop: true, require: { quest: 'copor_zov' },
    text: 'Oblačni otoci lebde iznad Slavonije. Mostovi među njima postoje samo dok ih netko drži, pa se sam ne može prijeći.',
    steps: [
      { type: 'flag', title: 'Prijeđite Oblačne otoke', how: 'Lijevi portal ☁️. Skupi ekipu, prijeđite otoke i razveselite Oluju Grmelja na kraju.', flag: 'poh_oblaci', ...PRED, x: -14, z: -7.2 },
      { type: 'talk', title: 'Javi se Buri', npc: 'bura_p' },
    ],
    reward: { bones: 380, xp: 460, item: 'hat_oblak' },
    done: 'Oluja Grmelj više ne grmi od tuge, nego od smijeha.',
  },
  {
    id: 'copor_vrt', region: 'predvorje', title: 'Mali kao mravi', giver: 'bura_p', coop: true, require: { quest: 'copor_oblaci' },
    intro: ['Desni portal vodi u Divovski vrt. Tamo su psi mali kao mravi, a mrkve velike kao tornjevi.', 'Sve je preteško za jednog. Gurajte zajedno!'],
    text: 'U Divovskom vrtu sve je ogromno. Kamenje guraju barem dva psa, a Grga Gomolj čeka nekoga za igru.',
    steps: [
      { type: 'flag', title: 'Prijeđite Divovski vrt', how: 'Desni portal 🥕. Skupi ekipu, prijeđite vrt i razveselite Grgu Gomolja na kraju.', flag: 'poh_vrt', ...PRED, x: 14, z: -7.2 },
      { type: 'talk', title: 'Javi se Buri', npc: 'bura_p' },
    ],
    reward: { bones: 380, xp: 460, item: 'boots_vrt' },
    done: 'Grga Gomolj se smije tako da se trese cijeli vrt.',
  },
  {
    id: 'copor_izazov', region: 'predvorje', title: 'Pravi čopor', giver: 'bura_p', coop: true, require: { quest: 'copor_vrt' },
    intro: ['Svladali ste sva tri portala. Sad me zanima koliko ste složni kad je stvarno teško.', 'Podignite izazov na 3 ili više. Pojavit će se mijene: magla, tama, žurba i druga iznenađenja.'],
    text: 'Vođa ekipe u prozoru ekipe podiže izazov. Na izazovu 3 dolaze dvije mijene, posebna pravila koja se svaki put mijenjaju.',
    steps: [
      { type: 'flag', title: 'Prijeđite bilo koji pohod na izazovu 3 ili većem', how: 'Svaki prijeđeni pohod otključa sljedeći izazov. Vođa ekipe bira izazov gumbima − i + u prozoru ekipe.', flag: 'poh_izazov3', ...PRED, x: PREDVORJE_PLOCA.x, z: PREDVORJE_PLOCA.z + 2.4 },
      { type: 'flag', title: 'Osvojite tri zvjezdice', how: 'Tri zvjezdice su za prijeđen pohod, prije isteka vremena i s malo pogrešaka. Vrijedi svaki pohod.', flag: 'poh_zvjezdice', ...PRED, x: PREDVORJE_PLOCA.x, z: PREDVORJE_PLOCA.z + 2.4 },
      { type: 'talk', title: 'Javi se Buri', npc: 'bura_p' },
    ],
    reward: { bones: 600, xp: 800, skillPoint: 2, item: 'collar_copor' },
    done: 'Bura ti je svojim zubima zakopčala Ogrlicu čopora.',
  },
];

export const POHOD_ITEMS = {
  hat_oblak: { id: 'hat_oblak', slot: 'hat', rarity: 'epic', name: 'Kapa od oblaka', icon: '☁️', desc: 'Spretnost +1, Pamet +1. Skok +10%, XP +6%. Lagana kao ništa.', attrs: { spretnost: 1, pamet: 1 }, stats: { jump: 1.1, xp: 1.06 } },
  boots_vrt: { id: 'boots_vrt', slot: 'boots', rarity: 'epic', name: 'Vrtlarske čizmice', icon: '🥾', desc: 'Snaga +1, Izdržljivost +1. Brzina +7%, blato te ne usporava.', attrs: { snaga: 1, izdrzljivost: 1 }, stats: { speed: 1.07 }, flags: ['mud'] },
  collar_copor: { id: 'collar_copor', slot: 'collar', rarity: 'legendary', name: 'Ogrlica čopora', icon: '🐾', desc: 'Šarm +2, Snaga +1, Pamet +1. Lavež +25%, XP +10%. Za pravog člana čopora.', attrs: { sarm: 2, snaga: 1, pamet: 1 }, stats: { bark: 1.25, xp: 1.1 } },
  // nalazi iz pohoda (mala šansa na kraju, veća na težim izazovima)
  vest_cuvar: { id: 'vest_cuvar', slot: 'vest', rarity: 'epic', name: 'Prsluk čuvara', icon: '🦺', desc: 'Snaga +2. +3 mjesta u torbi, kosti +8%. Dar razveseljenog čuvara.', attrs: { snaga: 2 }, stats: { bag: 3, bones: 1.08 } },
  glasses_magla: { id: 'glasses_magla', slot: 'glasses', rarity: 'epic', name: 'Naočale za maglu', icon: '🥽', desc: 'Njuh +1, Pamet +1. Njuh +12%, čitaš skrivene tragove. Nađene u pohodu.', attrs: { njuh: 1, pamet: 1 }, stats: { sniff: 1.12 }, flags: ['read'] },
  charm_srce: { id: 'charm_srce', slot: 'charm', rarity: 'legendary', name: 'Srce čuvara', icon: '💛', desc: 'Šarm +2, Izdržljivost +1. Sve nagrade u kostima +12%, XP +10%. Rijedak dar s teških izazova.', attrs: { sarm: 2, izdrzljivost: 1 }, stats: { bones: 1.12, xp: 1.1 } },
};
export const POHOD_NALAZI = ['vest_cuvar', 'glasses_magla'];

export const POHOD_ACHIEVEMENTS = [
  { id: 'poh_prvi', icon: '🌀', name: 'Zajedno smo jači', desc: 'Prijeđi promjenjivu tamnicu s ekipom.' },
  { id: 'poh_oblaci', icon: '☁️', name: 'Iznad oblaka', desc: 'Prijeđi Oblačne otoke.' },
  { id: 'poh_vrt', icon: '🥕', name: 'Velika mrkva', desc: 'Prijeđi Divovski vrt.' },
  { id: 'poh_zvjezdice', icon: '🌟', name: 'Tri zvjezdice', desc: 'Prijeđi pohod na vrijeme i gotovo bez pogreške.' },
  { id: 'poh_cetvorka', icon: '🐕‍🦺', name: 'Veliki čopor', desc: 'Prijeđi pohod u ekipi od barem četiri psa.' },
  { id: 'poh_zlatne', icon: '✨', name: 'Zlatne šape', desc: 'Nađite sve zlatne šape u jednom pohodu.' },
  { id: 'poh_izazov5', icon: '🔥', name: 'Bez straha', desc: 'Prijeđi pohod na izazovu 5 ili većem.' },
  { id: 'poh_izazov10', icon: '👑', name: 'Legenda čopora', desc: 'Prijeđi pohod na izazovu 10 ili većem.' },
  { id: 'poh_teme', icon: '🗺️', name: 'Svaka tamnica ima srce', desc: 'Upoznaj svih pet čuvara promjenjivih tamnica.' },
];

// boje pasa u ekipi (ista boja u popisu, na podu i u plesu)
export const POHOD_BOJE = [0x4fb3ff, 0xff7a5c, 0x7fdc6a, 0xffd23f, 0xc58bff, 0xff8fd0];
