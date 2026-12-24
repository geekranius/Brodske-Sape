// Mini-igre u stilu Nintenda (bez borbe): skrivača, crvene kovanice, utrka sa zecom,
// žablji zbor (ponovi redoslijed) i penjanje po panjevima do zvijezde.
// Samo podaci (bez Three.js): čitaju ih content.js, razmak.js, server i testovi.

export const IGRE = {
  skrivaca: {
    region: 'brod', icon: '🙈', name: 'Skrivača po Brodu', giver: 'ig_ivo', flag: 'ig_skrivaca',
    start: { x: 6, z: 36 },
    // djeca se skrivaju iza zgrada i drveća; njuh ([F]) pokaže najbliže
    djeca: [
      { x: -41.2, z: -18.5, ime: 'Lana' }, { x: 41.6, z: -21.2, ime: 'Toni' }, { x: -66, z: 50, ime: 'Mia' },
      { x: 78, z: 36, ime: 'Fran' }, { x: -14, z: -64, ime: 'Ema' },
    ],
    // revanš: druga skrovišta i drugo društvo (tests/igrice.test.mjs provjerava da su sva dostupna)
    skrovista: [
      { x: -62.1, z: 7.1 }, { x: 29, z: 54.9 }, { x: -18.1, z: -24.1 }, { x: -83.6, z: 57.8 },
      { x: 5.2, z: -23.9 }, { x: -10.7, z: 52.1 }, { x: 71.8, z: -24.1 }, { x: 88.1, z: 3 }, { x: 72.6, z: 14.5 },
      { x: 26.2, z: -48.9 }, { x: 87.3, z: 69.4 }, { x: 46.9, z: 50.6 },
    ],
    imena: ['Lana', 'Toni', 'Mia', 'Fran', 'Ema', 'Luka', 'Nika', 'Jakov', 'Sara', 'Borna'],
  },
  kovanice: {
    region: 'poloj', icon: '🔴', name: 'Crvene kovanice', giver: 'ig_petra', flag: 'ig_kovanice',
    start: { x: -16, z: -6 }, vrijeme: 45,
    kovanice: [
      { x: -26, z: -18 }, { x: -12, z: -24 }, { x: 4, z: -20 }, { x: 14, z: -8 },
      { x: 7.2, z: 3.6 }, { x: -6, z: 10 }, { x: -24.4, z: 7.6 }, { x: -34, z: -4 },
    ],
    // revanš: svaki put drugi lik od kovanica
    rasporedi: [
      { ime: 'u krug', vrijeme: 30, t: [[-4, -6], [-7.5, 2.5], [-16, 6], [-24.5, 2.5], [-28, -6], [-24.5, -14.5], [-16, -18], [-7.5, -14.5]] },
      { ime: 'kao zmija', vrijeme: 38, t: [[-37, -11], [-31, -1], [-25, -11], [-19, -1], [-13, -11], [-7, -1], [-1, -11], [5, -1]] },
      { ime: 'kao zvijezda', vrijeme: 42, t: [[2, -6], [-11.1, -1.1], [-16, 12], [-20.9, -1], [-34, -6], [-21.4, -10.7], [-16, -24], [-11.1, -11]] },
      { ime: 'kao osmica', vrijeme: 32, t: [[-16, -2.5], [-4, 2.3], [1, -9.5], [-4, -14.3], [-12, -2.5], [-28, 2.3], [-33, -9.5], [-28, -14.3]] },
    ],
  },
  utrka: {
    region: 'ramarin', icon: '🐇', name: 'Utrka sa zecom Brzićem', giver: 'ig_zec', flag: 'ig_utrka',
    start: { x: -72, z: 72 }, zecBrzina: 6.6,
    // obruči redom; posljednji je cilj
    obruci: [
      { x: -46, z: 74 }, { x: -56, z: 90 }, { x: -79.5, z: 90.7 }, { x: -94, z: 80 }, { x: -84, z: 62 }, { x: -66, z: 66 },
    ],
    // revanš: druge staze, a Brzić je nakon svakog poraza malo brži (do zecNajbrzi)
    zecNajbrzi: 7.1,
    staze: [
      { ime: 'uz ogradu', t: [[-60.2, 83], [-48.1, 85.2], [-33.2, 79], [-21.6, 69.1], [-21.5, 56.4], [-22.4, 41.2], [-35.6, 36.2], [-50.1, 34.9]] },
      { ime: 'prema stajama', t: [[-64, 61.4], [-52.8, 48.9], [-48.2, 34.8], [-30.2, 37.1], [-20.3, 50.5], [-21.8, 69.7]] },
      { ime: 'cik-cak', t: [[-57.9, 83.1], [-73.4, 81.3], [-88.7, 70.1], [-93, 56.7], [-78.3, 67.6], [-62.7, 59.2], [-49.6, 58.8], [-39.5, 69.5]] },
    ],
  },
  zabe: {
    region: 'vinogorje', icon: '🐸', name: 'Žablji zbor', giver: 'ig_mira', flag: 'ig_zabe',
    start: { x: 37, z: -46.5 },
    // četiri lopoča na obali ribnjaka; žabe zakrekeću redoslijed, pas ga ponovi
    lopoci: [
      { x: 40, z: -50, boja: 0xff6b6b, ime: 'crveni' }, { x: 45.2, z: -51, boja: 0xffd84a, ime: 'žuti' },
      { x: 50.8, z: -51, boja: 0x6fc3ff, ime: 'plavi' }, { x: 56, z: -50, boja: 0x9be36a, ime: 'zeleni' },
    ],
    runde: [3, 4, 5],
    // revanš: zbor svaki put pjeva drukčije
    pjesme: [
      { ime: 'Pjesma unatrag', runde: [2, 3, 4], unatrag: true, text: 'Ponovi kreket po kreket, ali od zadnjeg prema prvom!' },
      { ime: 'Brza pjesma', runde: [3, 4, 5], korak: 0.48, text: 'Žabe danas pjevaju brzo. Dobro gledaj!' },
      { ime: 'Duga pjesma', runde: [4, 5, 6], text: 'Danas je pjesma dulja nego inače.' },
    ],
  },
  panjevi: {
    region: 'dilj', icon: '⭐', name: 'Panjevi do zvijezde', giver: 'ig_tena', flag: 'ig_panjevi',
    start: { x: -6, z: 70 }, baza: 1.7, // visina tla ispod prvog panja; vrh panja = baza + h
    // panjevi rastu za 40 cm; pas skače ([Skok]) s jednog na drugi
    panjevi: [
      { x: -4, z: 74.5, r: 0.85, h: 0.4 }, { x: -3.2, z: 76.7, r: 0.8, h: 0.8 }, { x: -1.9, z: 78.6, r: 0.8, h: 1.2 },
      { x: 0, z: 79.9, r: 0.8, h: 1.6 }, { x: 2.2, z: 80.5, r: 0.8, h: 2 }, { x: 4.8, z: 80.3, r: 1.1, h: 2.4 },
    ],
  },
};

const look = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });

export const IGRE_NPCS = [
  {
    id: 'ig_ivo', name: 'Mali Ivo', role: 'igra skrivača', kind: 'human', emoji: '🙈', scale: 0.7,
    x: 8.5, z: 38, ry: 3.4, region: 'brod', quest: 'ig_q_skrivaca',
    look: look(0xe06a3b, 0x3a4f7a, 0xe7bb91, 0x7a4a24),
    idle: ['Ja sam najbolji u skrivača u cijelom Brodu! Pa, drugi najbolji.', 'Hoćeš opet igrati? Pritisni [E] kod zastavice s brojem 1.'],
    intro: [
      'Igraš skrivača s nama? Petero mojih prijatelja skriva se po Brodu: Lana, Toni, Mia, Fran i Ema. Pritisni [E] kod zastavice pored mene i krećemo!',
      'Skrivaju se iza zgrada i drveća. Njuši ([F]) pa ćeš vidjeti u kojem je smjeru najbliži. Kad nekog nađeš, priđi i pritisni [E].',
    ],
    thanks: ['Sve si nas {našao|našla}! Ti si pravi prvak skrivača. Sad ti brojiš!'],
    busy: ['Pritisni [E] kod zastavice s brojem 1 pored mene i krećemo! Onda njuši [F] i prati strelicu.'],
  },
  {
    id: 'ig_petra', name: 'Petra', role: 'skuplja crvene kovanice', kind: 'human', emoji: '🔴',
    x: -18.5, z: -3.5, ry: 0.4, region: 'poloj', quest: 'ig_q_kovanice',
    look: look(0xd0403a, 0x2f3a52, 0xd8a179, 0x2a1e18),
    idle: ['Crvene kovanice se pojave samo kad dotakneš crveni krug. I nestanu ako zakasniš!', 'Najbrži pas je skupio svih osam za 21 sekundu.'],
    intro: [
      'Hej! Kad pas uđe u crveni krug pored mene, oko sela se pojavi osam crvenih kovanica.',
      'Skupi svih osam prije nego istekne 45 sekundi. Trči ([Shift]) i prati strelicu do sljedeće!',
    ],
    thanks: ['Svih osam! Evo ti zvjezdica, {zaslužio|zaslužila} si je. Hoćeš probati brže?'],
    busy: ['Uđi u crveni krug pored mene da počneš.'],
  },
  {
    id: 'ig_zec', name: 'Zec Brzić', role: 'najbrži na ranču', kind: 'rabbit', emoji: '🐇',
    x: -74.5, z: 70.5, ry: 2.2, region: 'ramarin', quest: 'ig_q_utrka',
    idle: ['Hop-hop! Još nitko me nije pobijedio. Hop!', 'Želiš revanš? Stani kod zastavice i pritisni [E].'],
    intro: [
      'Hop! Ja sam Brzić, najbrži zec na Ramarinu. Utrkujemo se?',
      'Prođi kroz šest obruča redom i stigni na cilj prije mene. Ja trčim brzo, pa ti trči ([Shift])!',
    ],
    thanks: ['Hop… hop… {pobijedio|pobijedila} si me! Prvi put u životu. Evo ti moja sretna mrkva.'],
    busy: ['Stani kod zastavice pored mene i pritisni [E] za start.'],
  },
  {
    id: 'ig_mira', name: 'Teta Mira', role: 'vodi žablji zbor', kind: 'human', emoji: '🐸',
    x: 34.5, z: -47.5, ry: 1.2, region: 'vinogorje', quest: 'ig_q_zabe',
    look: look(0x5f9a5a, 0x3f3a44, 0xe0b48c, 0xb0a8a0, { hat: 0x4f6b3a }),
    idle: ['Žabe pjevaju svake večeri. Danas su malo nervozne pred nastup.', 'Kre-kre! To znači „dobar dan”. Mislim.'],
    intro: [
      'Moj žablji zbor treba pomoć! Žabe na četiri lopoča zakrekeću jedna za drugom.',
      'Zapamti redoslijed boja, pa stani na lopoče istim redom. Tri runde: tri, četiri i pet kreketa.',
    ],
    thanks: ['Bravo! Zbor nikad nije zvučao ovako lijepo. Kre-kre-kre!'],
    busy: ['Pritisni [E] kod zastavice pored mene i slušaj žabe.'],
  },
  {
    id: 'ig_tena', name: 'Izviđačica Tena', role: 'trenira skokove', kind: 'human', emoji: '⭐',
    x: -9, z: 69, ry: 0.8, region: 'dilj', quest: 'ig_q_panjevi',
    look: look(0x3f7a5a, 0x5a4a3a, 0xe7bb91, 0xc98a4a, { hat: 0x8a3f2a }),
    idle: ['Ako padneš, nema veze. Kreni opet od prvog panja!', 'Zvijezda na vrhu svijetli samo za one koji ne odustaju.'],
    intro: [
      'Vidiš panjeve? Svaki je viši od prethodnog, a na zadnjem svijetli zvijezda.',
      'Skači ([Skok]) s panja na panj. Ako padneš, kreni ispočetka. Kad dodirneš zvijezdu, {uspio|uspjela} si!',
    ],
    thanks: ['{Uspio|Uspjela} si do vrha! {Pravi gorski skakač|Prava gorska skakačica}. Ovo je tvoja zvijezda.'],
    busy: ['Penji se od prvog, najnižeg panja. Drži [Skok] za viši skok.'],
  },
];

const step = (g, how, title) => ({ type: 'flag', flag: g.flag, title, how, x: g.start.x, z: g.start.z, region: g.region });

export const IGRE_QUESTS = [
  {
    id: 'ig_q_skrivaca', region: 'brod', title: 'Skrivača po Brodu', giver: 'ig_ivo', require: { level: 2 },
    text: 'Mali Ivo se igra skrivača. Nađi petero djece skrivene po Brodu.',
    steps: [
      step(IGRE.skrivaca, 'Pritisni [E] kod zastavice pored Ive da počne igra. Onda njuši [F]: strelica pokaže najbliže skriveno dijete. Priđi mu i pritisni [E]. Treba ih naći petero.', 'Nađi petero skrivene djece'),
      { type: 'talk', title: 'Javi se Ivi', npc: 'ig_ivo', how: 'Ivo čeka kod fontane na Trgu pobjede. Pritisni [E].' },
    ],
    reward: { bones: 150, xp: 140, treat: 'zvjezdica', qty: 1 },
    done: 'Djeca s Trga sad te zovu u svaku igru.',
  },
  {
    id: 'ig_q_kovanice', region: 'poloj', title: 'Crvene kovanice', giver: 'ig_petra', require: { level: 2 },
    text: 'Petra je sakrila osam crvenih kovanica oko sela. Skupi ih sve na vrijeme.',
    steps: [
      step(IGRE.kovanice, 'Uđi u crveni krug pored Petre. Onda za 45 sekundi pokupi svih osam crvenih kovanica (trči sa [Shift]).', 'Skupi 8 crvenih kovanica na vrijeme'),
      { type: 'talk', title: 'Pokaži kovanice Petri', npc: 'ig_petra', how: 'Petra stoji u selu Poloj, kod crvenog kruga. Pritisni [E].' },
    ],
    reward: { bones: 160, xp: 150, treat: 'zvjezdica', qty: 1 },
    done: 'Petra je tvoje vrijeme upisala kredom na zid mlina.',
  },
  {
    id: 'ig_q_utrka', region: 'ramarin', title: 'Utrka sa zecom', giver: 'ig_zec', require: { level: 3 },
    text: 'Zec Brzić nikad nije izgubio utrku. Pobijedi ga kroz šest obruča.',
    steps: [
      step(IGRE.utrka, 'Pritisni [E] kod zastavice pored zeca. Prođi kroz obruče redom (strelica pokazuje sljedeći) i stigni prije Brzića. Trči sa [Shift].', 'Pobijedi Brzića u utrci'),
      { type: 'talk', title: 'Čestitaj Brziću', npc: 'ig_zec', how: 'Brzić je na livadi kod ulaza na ranč, kraj startne zastavice. Pritisni [E].' },
    ],
    reward: { bones: 180, xp: 170, treat: 'zvjezdica', qty: 1 },
    done: 'Brzić te svako jutro izaziva na revanš. Hop!',
  },
  {
    id: 'ig_q_zabe', region: 'vinogorje', title: 'Žablji zbor', giver: 'ig_mira', require: { level: 3 },
    text: 'Teta Mira vodi žablji zbor. Ponovi pjesmu žaba stajući na lopoče.',
    steps: [
      step(IGRE.zabe, 'Pritisni [E] kod zastavice. Gledaj koji lopoč zasvijetli, pa stani na lopoče istim redom. Tri runde.', 'Ponovi pjesmu žaba (3 runde)'),
      { type: 'talk', title: 'Javi se teti Miri', npc: 'ig_mira', how: 'Teta Mira je na obali ribnjaka, iza vinograda (prolaz kroz ogradu je kod ribnjaka). Pritisni [E].' },
    ],
    reward: { bones: 170, xp: 160, treat: 'zvjezdica', qty: 1 },
    done: 'Žablji zbor sad svake večeri pjeva tvoju pjesmu.',
  },
  {
    id: 'ig_q_panjevi', region: 'dilj', title: 'Panjevi do zvijezde', giver: 'ig_tena', require: { level: 4 },
    text: 'Izviđačica Tena trenira skokove. Popni se po panjevima do zvijezde.',
    steps: [
      step(IGRE.panjevi, 'Skoči ([Skok]) na prvi, najniži panj, pa redom na sve više. Na zadnjem panju dodirni zvijezdu.', 'Dođi do zvijezde na vrhu panjeva'),
      { type: 'talk', title: 'Javi se Teni', npc: 'ig_tena', how: 'Tena stoji pored panjeva, sjeverno od podnožja Dilja. Pritisni [E].' },
    ],
    reward: { bones: 200, xp: 190, treat: 'zvjezdica', qty: 1 },
    done: 'Tena kaže da skačeš kao gorski kozlić.',
  },
];

export const IGRE_ACHIEVEMENTS = [
  { id: 'igrac', icon: '🎮', name: 'Igrač', desc: 'Pobijedi u prvoj mini-igri.' },
  { id: 'sve_igrice', icon: '🏅', name: 'Prvak igara', desc: 'Pobijedi u svih pet mini-igara.' },
];
