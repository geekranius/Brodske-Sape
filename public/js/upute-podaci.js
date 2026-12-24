// Upute „Kako se igra” za svaku igru s vlastitim tipkama: cilj, tipke i nekoliko savjeta. Samo podaci.
// Pokazuju se na prozoru sporta i na ploči uz igru (upute.js). Svaki novi sport mora imati zapis (tests/upute.test.mjs).
//
// tipke: [oznake, što radi, { drzi, ik }]
//   oznake  razmakom odvojene, vrijedi bilo koja: LR (lijevo-desno), UD (naprijed-natrag), MOVE (sve strane),
//           SPACE, SHIFT, E, F, B ili redni broj poteza 1–5 (tipka za njega je u igra-tipke.js).
//           Nisu riječi, da ih prijevod ne promijeni.
//   drzi    tipka se drži
//   ik      slika gumba na zaslonu, za mobitel (uz brojeve)
// pad: koji gumbi kontrolera zamjenjuju brojeve ('sport', 'led' ili 'daska')
const DASKA = [
  ['LR', 'skreći, a u zraku vrti psa'],
  ['1', 'skoči i napravi trik; sa smjerom biraš koji', { ik: '🌀' }],
  ['2', 'skoči i uhvati dasku', { ik: '🐾', drzi: true }],
  ['3', 'skoči na ogradu ispred sebe i kliži', { ik: '🛤️' }],
  ['4', 'balans odmah nakon doskoka: spaja trikove', { ik: '⚖️' }],
  ['5', 'posebni trik, kad se napuni zvijezda', { ik: '⭐' }],
  ['SPACE', 'običan skok; na rubu rampe leti najviše'],
];
const CURLING = {
  cilj: 'Zaustavi kamen što bliže sredini kuće. Bod nosi svaki kamen bliži od najboljeg protivničkog.',
  tipke: [
    ['LR', 'kamo kamen ide'],
    ['UD', 'koliko jako'],
    ['1', 'u koju se stranu kamen vrti', { ik: '↻' }],
    ['SPACE', 'kreni, pa pusti kamen kad je igla u zelenom', { dodir: ['KRENI', 'PUSTI'] }],
    ['SPACE', 'dok kamen klizi: metenje, ide dalje i ravnije', { drzi: true, dodir: ['METI'] }],
  ],
  savjeti: ['Kamen pusti prije crvene crte.', 'Kad je kružić na karti zelen, prestani mesti.'],
};
const SANJKE = {
  cilj: 'Prođi kroz sva vratašca i stigni dolje što brže.',
  tipke: [['LR', 'skreći'], ['SPACE', 'koči', { drzi: true }]],
  savjeti: ['Prikoči prije zavoja, ne u njemu.', 'Promašena vratašca koštaju 3 sekunde.'],
};

export const UPUTE = {
  // ---------------- Sportski svijet
  nogomet: {
    cilj: 'Zabij više golova od protivnika. Igra traje 3 minute.', pad: 'sport',
    tipke: [
      ['MOVE', 'trči; kad dođeš do lopte, pas je sam vodi'],
      ['SHIFT', 'brži trk'],
      ['1', 'uzmi loptu protivniku', { ik: '🐾' }],
      ['2', 'dodaj suigraču, a bez lopte: traži je', { ik: '🤝' }],
      ['3', 'pucaj: dulje držiš, jače ide', { ik: '⚽', drzi: true }],
      ['4', 'finta: protivnik ostane iza tebe', { ik: '🌀' }],
    ],
    savjeti: ['Lopta ide kamo pas gleda, zato se prvo okreni prema golu.'],
  },
  kosarka: {
    cilj: 'Ubaci loptu u koš više puta od protivnika. Igra traje 3 minute.', pad: 'sport',
    tipke: [
      ['MOVE', 'trči; lopta ide s tobom'],
      ['3', 'pucaj: pusti kad je mjera u zelenom', { ik: '🏀', drzi: true }],
      ['1', 'uzmi loptu protivniku', { ik: '🐾' }],
      ['2', 'dodaj suigraču, a bez lopte: traži je', { ik: '🤝' }],
      ['4', 'lažnjak: protivnik ostane iza tebe', { ik: '🌀' }],
      ['SPACE', 'skok, a bez lopte i blok'],
    ],
    savjeti: ['Pas sam cilja prema košu. U zelenom uvijek pogodi.', 'Tik do koša pucaj odmah: pas zakucava!'],
  },
  curling: { ...CURLING, pad: 'sport' },
  curling_papuk: { ...CURLING, pad: 'sport' },
  skate: {
    cilj: 'Skupi što više bodova trikovima prije isteka vremena.', pad: 'daska', tipke: DASKA,
    savjeti: ['Različiti trikovi u nizu vrijede više od istih.', 'Na rampi trik pritisni ranije: pas sam pričeka rub.', 'Prije doskoka pusti sve tipke, pa se daska sama poravna.'],
  },
  auti: {
    cilj: 'Prođi tri kruga prije ostalih.', pad: 'sport',
    tipke: [['LR', 'skreći; gas ide sam'], ['SPACE', 'klizi kroz zavoj, pa pusti za turbo', { drzi: true }], ['1', 'baci moć naprijed (ili je upotrijebi)', { ik: '⬆️' }], ['2', 'baci moć iza sebe', { ik: '⬇️' }], ['3', 'zamijeni: odaberi drugu moć', { ik: '🔄' }]],
    savjeti: ['Iz šarenih kutija stanu dvije moći. Žuto je uokvirena ona koju koristiš.', 'Stisni klizanje tik prije „Kreni!” za brzi start.'],
  },
  motori: {
    cilj: 'Prođi tri kruga prije ostalih.',
    tipke: [['LR', 'skreći; gas ide sam'], ['SPACE', 'turbo, ali pusti prije nego se motor pregrije', { drzi: true }], ['UD', 'u zraku poravnaj motor s tlom']],
    savjeti: ['Dobar doskok daje turbo.', 'Stisni turbo tik prije „Kreni!” za brzi start.'],
  },
  bicikli: {
    cilj: 'Prođi dva kruga prije ostalih.',
    tipke: [['LR', 'skreći; pedale idu same'], ['SPACE', 'sprint dok imaš snage', { drzi: true }]],
    savjeti: ['Vozi odmah iza drugoga: tamo se snaga brže vraća.', 'Čuvaj snagu za uzbrdicu i cilj.'],
  },
  buggy: {
    cilj: 'Prođi veliki krug po dinama prije ostalih.', pad: 'sport',
    tipke: [['LR', 'skreći; gas ide sam'], ['SPACE', 'nitro, dok ga ima u mjeraču', { drzi: true }], ['UD', 'u zraku poravnaj buggy s dinom'], ['1', 'baci moć naprijed (ili je upotrijebi)', { ik: '⬆️' }], ['2', 'baci moć iza sebe', { ik: '⬇️' }], ['3', 'zamijeni: odaberi drugu moć', { ik: '🔄' }]],
    savjeti: ['Skokovi i dobar doskok pune nitro.', 'Preko mekog pijeska smiješ sjeći zavoj, ali sporije.', 'Stisni nitro tik prije „Kreni!” za brzi start.'],
  },
  trcanje: {
    cilj: 'Stigni do cilja prije ostalih.', pad: 'sport',
    tipke: [['LR', 'lijeva pa desna šapa, naizmjence i brzo'], ['1 2', 'isto to: prva tipka lijeva, druga desna šapa', { ik: '🐾🐾' }], ['SPACE', 'skok preko prepone']],
    savjeti: ['Čekaj znak za start. Tko krene prerano, gubi vrijeme.', 'Ravnomjeran ritam brži je od divljeg lupanja.'],
  },
  dalj: {
    cilj: 'Skoči što dalje u pijesak. Imaš tri pokušaja.', pad: 'sport',
    tipke: [['LR', 'zalet: lijeva pa desna šapa, naizmjence'], ['1 2', 'isto to: prva tipka lijeva, druga desna šapa', { ik: '🐾🐾' }], ['SPACE', 'pred crtom drži, pa pusti kad je kut u zelenom', { drzi: true }]],
    savjeti: ['Tko prijeđe bijelu crtu, tom pokušaj ne vrijedi.'],
  },
  koplje: {
    cilj: 'Baci koplje što dalje. Imaš tri pokušaja.', pad: 'sport',
    tipke: [['LR', 'zalet: lijeva pa desna šapa, naizmjence'], ['1 2', 'isto to: prva tipka lijeva, druga desna šapa', { ik: '🐾🐾' }], ['SPACE', 'pred crtom drži, pa pusti kad je kut u zelenom', { drzi: true }]],
    savjeti: ['Bacanje preko crte ne vrijedi.'],
  },
  plivanje: {
    cilj: 'Otplivaj stazu prije ostalih.', pad: 'sport',
    tipke: [['SPACE 1', 'skok s bloka, a zatim zaveslaj kad je mjera u zelenom', { ik: '🏊' }], ['2', 'udahni kad ponestane zraka', { ik: '💨' }]],
    savjeti: ['Na 100 metara pritisni skok blizu zida: pas se okrene.'],
  },
  skokovi: {
    cilj: 'Izvedi lijep skok i uđi ravno u vodu. Ocjenjuje sedam sudaca.', pad: 'sport',
    tipke: [['SPACE 1', 'odraz kad je mjera u zelenom', { ik: '🤸' }], ['SPACE 1', 'u zraku: salto', { ik: '🤸', drzi: true }], ['2', 'u zraku: vijak', { ik: '🌀', drzi: true }]],
    savjeti: ['Pusti tipku na vrijeme, da pas uđe ravno, na glavu ili na šape.'],
  },
  veslanje: {
    cilj: 'Doveslaj do cilja prije ostalih.', pad: 'sport',
    tipke: [['SPACE 1', 'povuci vesla, a pusti u zelenom', { ik: '🚣', drzi: true }], ['LR', 'kormilari: ostani među bovama']],
    savjeti: ['Vesla se poslije svakog zaveslaja vrate sama. Ako gumb držiš, odmah vučeš dalje.', 'Čamac koji dotakne bovu uspori, pa kormilari natrag prema sredini.'],
  },
  stolni: {
    cilj: 'Vrati lopticu na protivnikovu stranu stola. Bod dobiješ kad je on ne vrati.', pad: 'sport',
    tipke: [
      ['LR', 'pomiči psa do zelenog kruga na podu'],
      ['SPACE 1', 'servis i obični udarac', { ik: '🏓' }],
      ['2', 'rezani: sporija loptica, teže se vraća', { ik: '🌀' }],
      ['3', 'smeč: samo na visoku lopticu', { ik: '💥' }],
      ['4', 'lob: visoko i sporo, spas od smeča', { ik: '🌈' }],
    ],
    savjeti: ['Gledaj mjeru iznad gumba: udari kad je u zelenom.', 'Dok udaraš, drži lijevo ili desno i loptica ide na tu stranu.'],
  },
  tenis: {
    cilj: 'Vrati lopticu preko mreže u protivnikovo polje. Gem dobiješ s četiri boda: 15, 30, 40, gem.', pad: 'sport',
    tipke: [
      ['MOVE', 'trči do zelenog kruga, a dok udaraš, biraj kamo loptica ide'],
      ['SPACE 1', 'topspin: brz i siguran udarac, a visoku lopticu pas smečira', { ik: '🎾' }],
      ['2', 'rezani: sporiji udarac, loptica nisko odskoči', { ik: '🌀' }],
      ['3', 'kratka: padne odmah iza mreže', { ik: '🪶' }],
      ['4', 'lob: visoko, preko protivnika uz mrežu', { ik: '🌈' }],
      ['SPACE 1', 'servis: baci lopticu, pa je udari kad je mjera u zelenom', { ik: '🎾' }],
    ],
    savjeti: ['Pritisni udarac malo ranije: pas zamahne sam kad mu je loptica najbliža.', 'Crveni krug znači da loptica ide van. Pusti je.', 'Najtočniji je udarac kad pas stigne na mjesto i stane.'],
  },
  avioni: {
    cilj: 'Proleti kroz sve kolutove prije ostalih.',
    tipke: [['GAS', 'gas: ubrzaj i poleti', { drzi: true }], ['KOCI', 'kočnica: uspori, a nisko i sleti', { drzi: true }], ['LR', 'skreći'], ['NOS', 'nos gore i dolje'], ['TURBO', 'turbo, sam se puni']],
    savjeti: ['Prati zlatni kolut i strelicu.', 'Prije oštrog zavoja uspori: sporiji avion oštrije skreće.'],
  },
  zmajevi: {
    cilj: 'Sleti što bliže sredini žutog kruga. Imaš tri leta.',
    tipke: [['GAS', 'brže, ali strmije'], ['KOCI', 'sporije'], ['LR', 'skreći'], ['NOS', 'poniri ili se digni'], ['SPACE', 'zamah krilima']],
    savjeti: ['Pred krugom uspori, da ga ne preletiš.'],
  },
  // ---------------- zimske igre na Papuku (ključ je vrsta igre u papuk-sadrzaj.js)
  z_pista: SANJKE,
  z_skok: {
    cilj: 'Odskoči na pragu i doleti što dalje.',
    tipke: [['SPACE', 'odraz na pragu'], ['SPACE', 'u zraku: letiš dalje', { drzi: true }]],
    savjeti: ['Pritisni tik prije ruba, ne ranije.'],
  },
  z_zaprega: {
    cilj: 'Vuci saonice oko svih zastavica: 1, 2, 3… pa na cilj.',
    tipke: [['MOVE', 'vodi psa'], ['SHIFT', 'trk dok ima snage']],
    savjeti: ['Čuvaj snagu za ravni dio staze.'],
  },
  z_led: {
    cilj: 'Skupi svih deset zvjezdica što brže.',
    tipke: [['MOVE', 'kliži']],
    savjeti: ['Koči tako da se okreneš na drugu stranu.'],
  },
  z_daska: {
    cilj: 'Spusti se do cilja i skupi bodove trikovima.', pad: 'daska', tipke: DASKA,
    savjeti: ['Različiti trikovi u nizu vrijede više od istih.', 'Na rampi trik pritisni ranije: pas sam pričeka rub.', 'Prije doskoka pusti sve tipke, pa se daska sama poravna.'],
  },
  z_bob: {
    cilj: 'Spusti bob do cilja što brže.',
    tipke: [['SPACE', 'na startu pritišći brzo: guraš bob'], ['LR', 'u zavoju skreći prema unutra']],
    savjeti: ['Bob koji struže uz rub gubi brzinu.'],
  },
  z_ples: {
    cilj: 'Kliži od kruga do kruga i u svakom ponovi niz poteza.', pad: 'led',
    tipke: [['MOVE', 'kliži do kruga'], ['1 2 3 4 5', 'pritisni potez koji svijetli', { ik: '🕊️🌀💫🤸❄️' }]],
    savjeti: ['Dok je krug zelen, figura nosi svih deset bodova.'],
  },
  z_hokej: {
    cilj: 'Zabij više golova od protivnika.', pad: 'led',
    tipke: [
      ['MOVE', 'kliži'],
      ['1', 'uzmi pak', { ik: '🏒' }],
      ['2', 'dodaj suigraču', { ik: '🎯' }],
      ['3', 'pucaj: dulje držiš, jače ide', { ik: '🥅', drzi: true }],
      ['4', 'finta: prođi pokraj protivnika', { ik: '💨' }],
      ['5', 'juriš: kratko ubrzanje', { ik: '⚡' }],
    ],
    savjeti: ['Vratar brani sredinu. Priđi bliže i ciljaj u ugao gola.'],
  },
  // ---------------- mini igre na otvorenom (ključ je id igre u zabava-sadrzaj.js)
  m_disk: { cilj: 'Ulovi disk prije nego padne.', tipke: [['MOVE', 'trči na krug gdje disk pada'], ['SHIFT', 'brži trk'], ['SPACE', 'hvat u skoku vrijedi dvostruko']] },
  m_ploce: { cilj: 'Stani na boju koju Zrinka pozove. Ostale ploče propadnu!', tipke: [['MOVE', 'trči na pravu boju'], ['SHIFT', 'brži trk']] },
  m_nogomet: { cilj: 'Zabij što više golova u minuti.', tipke: [['MOVE', 'guraj loptu tijelom'], ['B', 'zalaj uz loptu: jaki udarac kamo gledaš']] },
  m_berba: { cilj: 'Lovi grožđe u košaru i istresi ga u kacu.', tipke: [['MOVE', 'stani ispod grozda, pa pretrči do kace'], ['B', 'zalaj: otjeraj osu']], savjeti: ['U košaru stane osam grozdova.'] },
  m_krtice: { cilj: 'Dotakni krticu čim proviri.', tipke: [['MOVE', 'dotrči do krtice'], ['SHIFT', 'brži trk'], ['SPACE', 'preskoči ježa']], savjeti: ['Zlatna krtica vrijedi tri boda, a jež ti oduzme dva.'] },
  m_rukavice: { cilj: 'Nađi svih šest parova rukavica u što manje pokušaja.', tipke: [['E', 'otkopaj hrpu snijega'], ['F', 'njuh: jednom na tren pokaže sve']], savjeti: ['Otkopaj po dvije hrpe i zapamti gdje je što.'] },
  m_pecanje: { cilj: 'Ulovi što više različitih vrsta riba.', tipke: [['E', 'kad plovak potone: zakvači ribu'], ['E', 'pritišći dok piše VUCI, a stani kad piše PUSTI']] },
};

/** Ključ uputa za igru koja sada traje, ili null. */
export function kljucUpute(g) {
  const s = g.sportovi?.run;
  if (s) return s.faza === 'kraj' ? null : s.def.id;
  const z = g.zima?.run;
  if (z) return z.phase === 'done' ? null : `z_${z.d.kind}`;
  const m = g.zabava?.run;
  return m ? `m_${m.id}` : null;
}
