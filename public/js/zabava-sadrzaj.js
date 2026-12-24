// Mini igre na otvorenom: leteći disk, šarene ploče, pseći nogomet, berba, krtice, parovi
// rukavica i pecanje. Svaka ima lika, quest, zvjezdice (1–3) i rekord koji se može popraviti.
// Samo podaci (bez Three.js): čitaju ih content.js, razmak.js, ui.js i testovi.

export const ZABAVA = {
  disk: {
    region: 'brod', icon: '🥏', name: 'Leteći disk', giver: 'zb_dino', flag: 'zb_disk',
    start: { x: -38, z: 5.2 }, c: { x: -40, z: 16 }, r: 10.5,
    bacanja: 10, zlatna: [4, 9], prag: [8, 14, 20], jed: 'bodova',
    kratko: 'Trči na krug i ulovi disk. Hvat u skoku vrijedi dvostruko.',
  },
  ploce: {
    region: 'brod', icon: '🎨', name: 'Šarene ploče', giver: 'zb_zrinka', flag: 'zb_ploce',
    start: { x: 33, z: 28 }, c: { x: 33, z: 20 }, r: 6, n: 6, a: 2, // 6 × 6 ploča po 2 m
    prag: [4, 6, 8], jed: 'rundi', jedMalo: 'runde',
    kratko: 'Stani na boju koju Zrinka pozove. Ostale ploče propadnu!',
  },
  nogomet: {
    region: 'ramarin', icon: '⚽', name: 'Pseći nogomet', giver: 'zb_vili', flag: 'zb_nogomet',
    start: { x: -32, z: 70.6 }, c: { x: -32, z: 58 }, r: 13,
    w: 14, l: 22, gol: 4.8, vrijeme: 60, prag: [2, 6, 9], jed: 'golova', jedMalo: 'gola',
    kratko: 'Guraj loptu u gol. Zalaj ([B]) uz loptu za jaki udarac!',
  },
  berba: {
    region: 'vinogorje', icon: '🍇', name: 'Čvorci i grožđe', giver: 'zb_manda', flag: 'zb_berba',
    start: { x: 14.4, z: 70.1 }, c: { x: 20, z: 63.5 }, r: 6, kaca: { x: 19, z: 70.7 },
    kosara: 8, vrijeme: 60, prag: [15, 28, 42], jed: 'grozdova', jedMalo: 'grozda',
    kratko: 'Lovi grožđe u košaru i istresi ga u kacu. Lavež ([B]) tjera ose.',
  },
  krtice: {
    region: 'dilj', icon: '🕳️', name: 'Pozdravi krticu', giver: 'zb_jura', flag: 'zb_krtice',
    start: { x: -11.4, z: 97.8 }, c: { x: -14, z: 92 }, r: 4.5, a: 2.5, // 3 × 3 rupe
    vrijeme: 45, prag: [18, 28, 40], jed: 'bodova',
    kratko: 'Dotakni krticu čim proviri. Ježa ne diraj, bode!',
  },
  rukavice: {
    region: 'papuk', icon: '🧤', name: 'Izgubljene rukavice', giver: 'zb_snjezana', flag: 'zb_rukavice',
    start: { x: -46.4, z: 99.2 }, c: { x: -44, z: 94 }, r: 6, a: 2.3, red: 4, // 4 × 3 hrpe snijega
    prag: [99, 15, 11], manje: true, jed: 'pokušaja',
    kratko: 'Otkopaj po dvije hrpe i nađi svih šest parova u što manje pokušaja.',
  },
  pecanje: {
    region: 'poloj', icon: '🎣', name: 'Pecanje na Savi', giver: 'zb_nada', flag: 'zb_pecanje',
    start: { x: 24, z: 69.8 }, c: { x: 24, z: 69.8 }, r: 2.4, plovak: { x: 24, z: 75.4 },
    prag: [3, 6, 10], jed: 'vrsta', jedMalo: 'vrste',
    kratko: 'Kad plovak potone, pritisni [E]. Zatim vuci dok je riba mirna, a pusti je dok se otima.',
  },
};
export const ZABAVA_IDS = Object.keys(ZABAVA);
export const ZVJEZDICA_UKUPNO = ZABAVA_IDS.length * 3;
export const PRVAK_TREBA = 12;

// boje ploča: uz boju ide i znak, da igru mogu igrati i oni koji slabije razlikuju boje
export const BOJE = [
  { ime: 'crvena', hex: 0xe5484d, znak: '♥' }, { ime: 'žuta', hex: 0xf2c230, znak: '★' },
  { ime: 'plava', hex: 0x3d8bfd, znak: '●' }, { ime: 'zelena', hex: 0x3fae5a, znak: '▲' },
  { ime: 'ljubičasta', hex: 0x9b5de5, znak: '■' },
];
export const RUKAVICE = [
  { hex: 0xe5484d, znak: '♥' }, { hex: 0xf2c230, znak: '★' }, { hex: 0x3d8bfd, znak: '●' },
  { hex: 0x3fae5a, znak: '▲' }, { hex: 0x9b5de5, znak: '■' }, { hex: 0xff8a3d, znak: '✚' },
];

// tezina 0–1 (koliko se riba otima), cesto = težina izbora, kg = raspon veličine
export const RIBE = [
  { id: 'crvenperka', ime: 'Crvenperka', tezina: 0.05, cesto: 24, kg: [0.1, 0.4], boja: 0xd96a4a },
  { id: 'babuska', ime: 'Babuška', tezina: 0.1, cesto: 22, kg: [0.2, 1.2], boja: 0xb9a56a },
  { id: 'deverika', ime: 'Deverika', tezina: 0.2, cesto: 18, kg: [0.4, 2.8], boja: 0xc9b98a },
  { id: 'klen', ime: 'Klen', tezina: 0.3, cesto: 15, kg: [0.3, 2.5], boja: 0x9aa7a0 },
  { id: 'mrena', ime: 'Mrena', tezina: 0.4, cesto: 12, kg: [0.5, 4], boja: 0xb98f4a },
  { id: 'saran', ime: 'Šaran', tezina: 0.5, cesto: 10, kg: [1.5, 14], boja: 0xc08a3a },
  { id: 'smud', ime: 'Smuđ', tezina: 0.6, cesto: 8, kg: [0.8, 7], boja: 0x8f9a6a },
  { id: 'stuka', ime: 'Štuka', tezina: 0.75, cesto: 6, kg: [1, 11], boja: 0x6f8f4a },
  { id: 'som', ime: 'Som', tezina: 0.9, cesto: 4, kg: [5, 60], boja: 0x5a5f58 },
  { id: 'keciga', ime: 'Kečiga', tezina: 1, cesto: 3, kg: [0.5, 4], boja: 0x8a7f78 },
];

const look = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });

export const ZABAVA_NPCS = [
  {
    id: 'zb_dino', name: 'Dino', role: 'baca leteći disk', kind: 'human', emoji: '🥏',
    x: -40, z: 4.2, ry: 0, region: 'brod', quest: 'zb_q_disk',
    look: look(0x2f9e8f, 0x2f3a52, 0xe0b48c, 0x5a3a22, { hat: 0xf2c230 }),
    idle: ['Vjetar je danas taman za disk.', 'Zlatni disk vrijedi najviše. Bacam ga dvaput u igri!'],
    intro: [
      'Voliš loviti? Bacim disk deset puta, a krug na travi pokaže gdje će pasti.',
      'Trči na krug i ulovi ga. Ako ga uhvatiš u skoku ([Skok]), dobiješ dvostruko! Stani na okruglu ploču pored mene i pritisni [E].',
    ],
    thanks: ['Kakav hvat! Skoro si {odletio|odletjela}. Dođi opet po tri zvjezdice.'],
    busy: ['Stani na okruglu ploču pored mene i pritisni [E]. Trebaš osam bodova.'],
  },
  {
    id: 'zb_zrinka', name: 'Zrinka', role: 'vodi šarene ploče', kind: 'human', emoji: '🎨',
    x: 30.4, z: 28.6, ry: 2.8, region: 'brod', quest: 'zb_q_ploce',
    look: look(0x9b5de5, 0x3d3550, 0xf0c8a0, 0xb5482f),
    idle: ['Crvena! Ne, plava! Oprosti, vježbam.', 'Na pločama može igrati cijeli čopor odjednom. Zovi prijatelje!'],
    intro: [
      'Vidiš šareno polje? Kad pozovem boju, stani na nju. Sve ostale ploče propadnu!',
      'Nova igra kreće svakih 48 sekundi i svi igraju zajedno. Samo stani na polje i čekaj početak. Preživi četiri runde!',
    ],
    thanks: ['Tvoje šape znaju boje bolje od mene! Četiri runde, a nisi ni {trepnuo|trepnula}. Probaj izdržati i osam!'],
    busy: ['Stani na šareno polje i pričekaj početak. Trebaš preživjeti četiri runde.'],
  },
  {
    id: 'zb_vili', name: 'Trener Vili', role: 'trenira pseći nogomet', kind: 'human', emoji: '⚽',
    x: -34.6, z: 71.4, ry: 2.6, region: 'ramarin', quest: 'zb_q_nogomet',
    look: look(0xd94f3d, 0xf2f2f2, 0xd8a179, 0x6a6a6a, { hat: 0x2a4f8a }),
    idle: ['Jarac Branko još nikad nije pročitao pravila. Ali brani odlično.', 'Lopta je okrugla, a šapa brza.'],
    intro: [
      'Tražimo napadača! Na golu je jarac Branko, a ti imaš jednu minutu.',
      'Guraj loptu tijelom, a kad si uz nju, zalaj ([B]): lopta poleti kamo gledaš. Dva gola u minuti i {primljen|primljena} si u ekipu! Kreni s okrugle ploče ([E]).',
    ],
    thanks: ['Goool! Branko je pojeo mrežu od muke. {Primljen|Primljena} si u momčad, {majstore|majstorice}.'],
    busy: ['Stani na okruglu ploču i pritisni [E]. Dva gola u minuti i {primljen|primljena} si.'],
  },
  {
    id: 'zb_manda', name: 'Teta Manda', role: 'čuva berbu', kind: 'human', emoji: '🍇',
    x: 16.2, z: 71.7, ry: 2.8, region: 'vinogorje', quest: 'zb_q_berba',
    look: look(0x7a3f7a, 0x4a3a44, 0xe0b48c, 0x9a9088, { hat: 0xe9d8a6 }),
    idle: ['Čvorci misle da je vinograd restoran.', 'Zlatni grozd vrijedi kao tri obična!'],
    intro: [
      'Ajme, čvorci mi kradu grožđe! Ali su nespretni, pa im ispada iz kljuna.',
      'Lovi grozdove u košaru na leđima. Stane ih osam, pa ih istresi u kacu. Ako te ganja osa, zalaj ([B])! Kreni s okrugle ploče ([E]).',
    ],
    thanks: ['Puna kaca! Od ovoga će biti najslađi sok u Vinogorju.'],
    busy: ['Kreni s okrugle ploče ([E]). Treba mi petnaest grozdova u kaci.'],
  },
  {
    id: 'zb_jura', name: 'Vrtlar Jura', role: 'dijeli livadu s krticama', kind: 'human', emoji: '🕳️',
    x: -14, z: 98.6, ry: 2.9, region: 'dilj', quest: 'zb_q_krtice',
    look: look(0x6a8f3a, 0x5a4a3a, 0xc99064, 0x8a8a8a, { hat: 0xb98f4a }),
    idle: ['Krtice su dobri susjedi. Samo malo pretjeruju s ukrasima po travi.', 'Jež ne grize. Ali ga ipak nemoj gurkati nosom.'],
    intro: [
      'Moje krtice su strašno društvene. Provire iz rupe i čekaju da ih netko pozdravi.',
      'Dotrči do krtice prije nego se sakrije. Zlatna vrijedi tri boda, a jež ti oduzme dva jer bode! Kreni s okrugle ploče ([E]).',
    ],
    thanks: ['Sve te obožavaju! Večeras imaju o čemu pričati pod zemljom.'],
    busy: ['Kreni s okrugle ploče ([E]) i skupi osamnaest bodova.'],
  },
  {
    id: 'zb_snjezana', name: 'Snježana', role: 'traži rukavice', kind: 'human', emoji: '🧤',
    x: -43.6, z: 99.6, ry: 3, region: 'papuk', quest: 'zb_q_rukavice',
    look: look(0x3d8bfd, 0x2a2f3a, 0xf0c8a0, 0xd9b26a, { hat: 0xe5484d, scarf: 0xf2f2f2 }),
    idle: ['Imam dvanaest rukavica i nijedan par. Kako?', 'Ako zapamtiš gdje je koja, gotovo si odmah.'],
    intro: [
      'Cijeli razred je izgubio rukavice u snijegu! Šest parova je pod dvanaest hrpa.',
      'Otkopaj dvije hrpe ([E]). Ako su iste, par je spašen. Ako nisu, snijeg ih opet zatrpa, zato pamti! Jednom smiješ i njušiti ([F]): na tren vidiš sve.',
    ],
    thanks: ['Svih šest parova! Šestero djece opet ima tople prste. Hvala ti!'],
    busy: ['Kreni s okrugle ploče ([E]) i nađi svih šest parova.'],
  },
  {
    id: 'zb_nada', name: 'Ribička Nada', role: 'piše knjigu o ribama', kind: 'human', emoji: '🎣',
    x: 26.8, z: 69, ry: 0.2, region: 'poloj', quest: 'zb_q_pecanje',
    look: look(0x4f7f8f, 0x4a4f3a, 0xd8a179, 0x3a2a1e, { hat: 0x6a7a4a }),
    idle: ['Kečiga je rijetka i zaštićena. Zato je samo pozdravimo i pustimo.', 'Som voli duboku vodu i dug spavanac. Kao i ja.'],
    intro: [
      'Pišem knjigu o savskim ribama. Svaku ulovimo, izmjerimo i pustimo natrag. Pomogneš mi?',
      'Sjedni na daske i pritisni [E]. Kad plovak potone, opet [E]! Onda pritišći [E] dok piše VUCI, a stani kad piše PUSTI. Trebam tri različite vrste.',
    ],
    thanks: ['Tri vrste u jednom danu! U Savi ih ima još, a u knjizi ima mjesta za deset.'],
    busy: ['Stani na daske uz vodu i pritisni [E]. Trebam tri različite vrste ribe.'],
  },
];

const korak = (g, how, title) => ({ type: 'flag', flag: g.flag, title, how, x: g.start.x, z: g.start.z, region: g.region });
const quest = (id, level, title, text, stepTitle, how, npcHow, reward, done) => {
  const g = ZABAVA[id];
  return {
    id: `zb_q_${id}`, region: g.region, title, giver: g.giver, require: { level }, text,
    steps: [korak(g, how, stepTitle), { type: 'talk', title: 'Javi se po nagradu', npc: g.giver, how: npcHow }],
    reward: { treat: 'zvjezdica', qty: 1, ...reward }, done,
  };
};

export const ZABAVA_QUESTS = [
  quest('disk', 1, 'Leteći disk', 'Dino baca disk na travi zapadno od Trga. Ulovi ga dovoljno puta.', 'Skupi 8 bodova s diskom',
    'Stani na okruglu ploču pored Dina i pritisni [E]. Trči na krug gdje disk pada. Hvat u skoku ([Skok]) vrijedi 2 boda.', 'Dino stoji na travi zapadno od Trga pobjede. Pritisni [E].', { bones: 120, xp: 120 }, 'Dino je disk nazvao po tebi.'),
  quest('ploce', 1, 'Šarene ploče', 'Zrinka vodi igru boja istočno od Trga. Ostani na pločama što dulje.', 'Preživi 4 runde na pločama',
    'Stani na šareno polje i pričekaj početak (najviše 48 sekundi). Kad se pozove boja, brzo stani na ploču te boje.', 'Zrinka stoji uz šareno polje istočno od Trga pobjede. Pritisni [E].', { bones: 120, xp: 120 }, 'Zrinka je tvoje šape otisnula u boji na plakat.'),
  quest('nogomet', 2, 'Napadač na četiri šape', 'Trener Vili traži napadača koji može zabiti jarcu Branku.', 'Zabij 2 gola u minuti',
    'Stani na okruglu ploču i pritisni [E]. Guraj loptu prema golu i zalaj ([B]) uz nju za jaki udarac. Imaš 60 sekundi.', 'Vili stoji uz igralište kod ulaza u Ramarin. Pritisni [E].', { bones: 160, xp: 150 }, 'Branko te sad pozdravlja klimanjem rogova.'),
  quest('berba', 3, 'Čvorci i grožđe', 'Čvorci kradu grožđe teti Mandi. Ulovi što im ispadne.', 'Istresi 15 grozdova u kacu',
    'Pritisni [E] na okrugloj ploči. Stani ispod grozdova koji padaju, a punu košaru istresi u kacu. Ose tjeraj lavežom ([B]).', 'Teta Manda je kraj drvene kace blizu ulaza u Vinogorje. Pritisni [E].', { bones: 170, xp: 160 }, 'Teta Manda ti čuva prvu čašu soka.'),
  quest('krtice', 4, 'Pozdravi krticu', 'Krtice na Dilju žele društvo. Pozdravi ih dok vire iz rupa.', 'Skupi 18 bodova s krticama',
    'Pritisni [E] na okrugloj ploči. Dotrči do svake krtice koja proviri. Ježa preskoči ili zaobiđi.', 'Jura je uz livadu s krtičnjacima, blizu podnožja Dilja. Pritisni [E].', { bones: 180, xp: 170 }, 'Krtice su ti iskopale tunel u obliku šape.'),
  quest('rukavice', 4, 'Šest pari rukavica', 'Pod snijegom na Papuku je dvanaest rukavica. Spoji ih u parove.', 'Nađi svih 6 parova rukavica',
    'Pritisni [E] na okrugloj ploči, pa otkapaj hrpe snijega ([E]) po dvije. Zapamti gdje je koja rukavica.', 'Snježana stoji uz hrpe snijega, blizu dolaska na Papuk. Pritisni [E].', { bones: 180, xp: 170 }, 'Cijeli razred opet može grudati.'),
  quest('pecanje', 2, 'Knjiga o ribama', 'Ribička Nada piše knjigu o savskim ribama. Pomozi joj upoznati tri vrste.', 'Upoznaj 3 različite ribe',
    'Stani na daske uz vodu i pritisni [E]. Kad plovak potone, opet [E]. Zatim pritišći [E] dok piše VUCI, a stani kad piše PUSTI.', 'Nada je na obali, istočno od pristaništa. Pritisni [E].', { bones: 160, xp: 150 }, 'Na prvoj stranici knjige piše: „Uz pomoć jednog mokrog psa”.'),
  {
    id: 'zb_q_prvak', region: 'brod', title: 'Prvak svih igara', giver: 'zb_zrinka', require: { level: 5, quest: 'zb_q_ploce' },
    text: 'Svaka mini igra daje do tri zvjezdice. Zrinka želi vidjeti pravog prvaka.',
    intro: ['Ploče ti idu odlično! A što je s ostalim igrama?', 'Svaka mini igra daje do tri zvjezdice. Skupi ih dovoljno i napisat ću tvoje ime u svim bojama.'],
    steps: [
      { type: 'flag', flag: 'zb_prvak', cilj: 'igra', title: `Skupi ${PRVAK_TREBA} zvjezdica u mini igrama`, how: 'Igraj mini igre po Brodu, Poloju, Ramarinu, Vinogorju, Dilju i Papuku. Popis igara, zvjezdica i rekorda je u dnevniku (tipka Q ili 📜), dio „Mini igre”.', x: ZABAVA.ploce.start.x, z: ZABAVA.ploce.start.z, region: 'brod' },
      { type: 'talk', title: 'Pokaži zvjezdice Zrinki', npc: 'zb_zrinka', how: 'Zrinka stoji uz šareno polje istočno od Trga pobjede. Pritisni [E].' },
    ],
    reward: { bones: 600, xp: 600, treat: 'zvjezdica', qty: 3 },
    done: 'Zrinka je tvoje ime napisala u svim bojama.',
  },
];

export const ZABAVA_ACHIEVEMENTS = [
  { id: 'zb_prvak', icon: '🌟', name: 'Prvak svih igara', desc: `Skupi ${PRVAK_TREBA} zvjezdica u mini igrama na otvorenom.` },
  { id: 'zb_ribar', icon: '🐟', name: 'Savska knjiga', desc: 'Upoznaj svih deset riba na Savi.' },
];
