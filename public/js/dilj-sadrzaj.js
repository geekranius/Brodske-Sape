// Dilj gora: zone (otkrića sa zanimljivostima), likovi, questovi, kosti, kamenje sa zagonetkama
// i poučne ploče. Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
import { MJESTA, MOST } from './dilj-teren.js';

export const DILJ_SPAWN = { x: 0, z: 124, ry: Math.PI };
// dolazak iz Vinogorja i povratak
export const DILJ_ULAZ_VINOGORJE = { x: -20, z: -66 }; // planinarska staza na sjeveru Vinogorja
export const DILJ_POVRATAK_VINOGORJE = { x: -16, z: -62, ry: 0 };

// Zone su ujedno otkrića: prvi ulazak daje XP, kosti i zanimljivost o mjestu.
export const DILJ_ZONES = [
  { id: 'dilj_podnozje', name: 'Podnožje Dilja', rect: [-16, 106, 16, 136], color: '#8fb257',
    fact: 'Dilj je najniža slavonska gora (najviši vrh ima oko 470 m), ali šuma se proteže pedesetak kilometara.' },
  { id: 'dilj_klupa', name: 'Klupa s pogledom', rect: [14, 84, 30, 100], color: '#c8b58c',
    fact: 'S južnih padina Dilja vide se Brod, Sava i bosanska brda s druge strane rijeke.' },
  { id: 'dilj_dom', name: 'Planinarski dom „Đuro Pilar”', rect: [-28, 6, 4, 38], color: '#b08a5a',
    fact: 'Đuro Pilar bio je geolog rođen u Brodu. Proučavao je stijene i potrese, pa dom nosi njegovo ime.' },
  { id: 'dilj_jezero', name: 'Ljeskove vode', rect: [28, -14, 70, 28], color: '#2f6f80',
    fact: 'Ljeskove vode su umjetno jezero okruženo s tri brda i gustom šumom. Omiljeno izletište obitelji.' },
  { id: 'dilj_most', name: 'Djevojački most', rect: [1, -48, 17, -32], color: '#b0905a',
    fact: 'Djevojački most je pleteni drveni most preko korita potoka. Ljeti je korito često suho.' },
  { id: 'dilj_izvor', name: 'Izvor Bazovac', rect: [-38, -64, -22, -48], color: '#6fb6c8',
    fact: 'Izvori na Dilju daju hladnu, bistru vodu. Planinari uvijek ostave izvor čišći nego što su ga našli.' },
  { id: 'dilj_cardak', name: 'Vrh Čardak (421 m)', rect: [-74, -108, -50, -84], color: '#8a7a5c',
    fact: 'Na Čardaku su klupe od cijepanih debala. Čardak je stara riječ za stražarnicu ili kulu.' },
  { id: 'dilj_lugarnica', name: 'Lugarnica', rect: [-104, -20, -80, 4], color: '#6d8a3c',
    fact: 'Lugar (šumar) pazi na šumu: broji stabla, sadi nova i pazi da nitko ne lomi i ne pali vatru.' },
  { id: 'dilj_skloniste', name: 'Torbarevo sklonište', rect: [94, -116, 116, -92], color: '#857c6c',
    fact: 'Torbarevo sklonište bilo je planinarsko sklonište na 423 m. Prve sezone 1935. ugostilo je 127 planinara.' },
  { id: 'dilj_bukva', name: 'Stara bukva', rect: [74, -34, 94, -14], color: '#5f8f3c',
    fact: 'Bukva može živjeti i 300 godina. Glatka siva kora je njezin znak raspoznavanja.' },
  { id: 'dilj_cistina', name: 'Srneća čistina', rect: [80, 44, 114, 80], color: '#8fb257',
    fact: 'Srne izlaze na čistine u zoru i sumrak. Ako ih želiš vidjeti, budi tih i ne trči.' },
  { id: 'dilj_pecina', name: 'Hajdučka pećina', rect: [-124, -74, -102, -50], color: '#7d766a',
    fact: 'Priča kaže da su se hajduci skrivali po šumama Dilja. U pećini danas spavaju samo šišmiši.' },
  { id: 'dilj_paprat', name: 'Paprat dolina', rect: [-92, 46, -56, 78], color: '#5e9a3c',
    fact: 'Paprat nema cvijet ni sjemenke. Razmnožava se sitnim sporama ispod listova.' },
  { id: 'dilj_slap', name: 'Slapić na grebenu', rect: [28, -82, 46, -64], color: '#6fb6c8',
    fact: 'Voda stoljećima brusi kamen. Zato su stijene ispod slapa glatke i okrugle.' },
  { id: 'dilj_medas', name: 'Kameni međaš', rect: [38, -98, 50, -86], color: '#b8b0a0',
    fact: 'Dilj je nekad bio dno Panonskog mora. U kamenu se i danas nađu okamenjene školjke.' },
  { id: 'dilj', name: 'Dilj gora', rect: [-200, -200, 200, 200], color: '#3f5f34' },
];

export const DILJ_BONES = [
  [6, 112], [-6, 96], [-14, 62], [-4, 44], [-30, 16], [-62, 6], [-78, -2], [-2, -12], [4, -28],
  [-14, -50], [-44, -72], [-54, -84], [20, 18], [62, 22], [80, 40], [70, -10], [22, -48], [38, -80],
  [70, -98], [-100, -36], [-40, 88], [-58, 66], [14, 98], [110, 64],
];

// kamenje sa zagonetkama starog Torbara (quest „Zagonetke starog Torbara”)
export const DILJ_KAMENJE = [
  {
    id: 'kamen1', flag: 'dilj_kamen1', znak: 'I', x: -38.6, z: -73.2, ry: 0.8,
    q: 'Stoji na jednoj nozi, ima tisuću ruku, ljeti zeleno, zimi golo. Što je to?',
    options: ['Stablo', 'Roda', 'Strašilo'], answer: 0, hint: 'Oko tebe ih je cijela šuma.',
    clue: 'Kamen kaže: „Gdje se gora s nebom ljubi, tamo čeka drugi kamen.” To je vrh Čardak, na kraju ove staze.',
  },
  {
    id: 'kamen2', flag: 'dilj_kamen2', znak: 'II', x: -56.4, z: -100.6, ry: -0.6,
    q: 'Što ima korito, a nije krevet, ima ušće, a nema usta?',
    options: ['Potok', 'Krava', 'Kolijevka'], answer: 0, hint: 'Teče od izvora prema jezeru.',
    clue: 'Kamen kaže: „Idi preko potoka i Djevojačkog mosta, pa istočno. Treći kamen čeka uz stazu bez markacija.”',
  },
  {
    id: 'kamen3', flag: 'dilj_kamen3', znak: 'III', x: 30.6, z: -56.6, ry: 2.2,
    q: 'Pas ga prati, planinar ga čita, a nitko ga ne vidi kad je mrak. Što je to?',
    options: ['Trag', 'Mjesec', 'Vjetar'], answer: 0, hint: 'Ostavljaš ga na blatnjavoj stazi.',
    clue: 'Kamen kaže: „Prati zaraslu stazu uz slap i preko grebena. Gdje staza nestaje, tamo je Torbar spavao.”',
  },
];

// Torbarova škrinja u ruševini skloništa
export const DILJ_SKRINJA = { x: MJESTA.skloniste.x + 0.8, z: MJESTA.skloniste.z - 2.8 };

// poučne ploče: kratak natpis na ploči, cijeli tekst kad pas pritisne E
export const DILJ_PLOCE = [
  { id: 'ploca_markacije', x: 6.5, z: 113, ry: 0.3, natpis: ['MARKACIJE', 'pročitaj [E]'],
    tekst: ['Markacija je planinarski znak: bijeli krug u crvenom prstenu, nacrtan na stablu ili kamenu.', 'Dok vidiš markacije, na pravom si putu. Ako ih više ne vidiš, vrati se do zadnje.'] },
  { id: 'ploca_suma', x: -38, z: 22, ry: 1.2, natpis: ['ŠUMA DILJA', 'pročitaj [E]'],
    tekst: ['U šumi Dilja rastu hrast, bukva i grab, a na vrhovima ponegdje i smreka.', 'Tu žive srne, lisice, jazavci, ježevi, djetlići i sove. Najbolje ih vidiš kad si tih.'] },
  { id: 'ploca_voda', x: 24, z: 26, ry: -0.8, natpis: ['VODA U ŠUMI', 'pročitaj [E]'],
    tekst: ['Potoci s Dilja teku prema Savi. Šuma upija kišu kao spužva i polako je pušta u izvore.', 'Zato šuma i izvori trebaju jedno drugo.'] },
  { id: 'ploca_more', x: 51, z: -84.5, ry: 0.4, natpis: ['PANONSKO MORE', 'pročitaj [E]'],
    tekst: ['Prije više milijuna godina ovdje je bilo more. Kad se povuklo, ostali su pijesak, glina i okamenjene školjke.', 'Đuro Pilar, geolog iz Broda, proučavao je upravo takve stijene.'] },
];

// ------------------------------------------------------------------ LIKOVI
const D = MJESTA;
export const DILJ_NPCS = [
  {
    id: 'dilj_sanja_vino', name: 'Planinarka Sanja', role: 'vodi na Dilj goru', kind: 'human', emoji: '🥾',
    x: -16.5, z: -68.5, ry: 0.4, region: 'vinogorje', travel: 'dilj', travelFlag: 'dilj_otvoren', quest: 'dilj_poziv', divljina: true,
    look: { shirt: 0xd0402f, pants: 0x3a4a5a, skin: 0xe0b48c, hair: 0x6b3f22, hat: 0x2f5a3a },
    idle: ['Iznad Vinogorja počinje Dilj gora. Šuma, brda i puteljci, kilometrima.', 'Planinar nikad ne bere cvijeće uz stazu. Ostavi ga sljedećem.'],
    intro: [
      'Bok! Ja sam Sanja, planinarka. Iza ovih vinograda počinje Dilj gora: brda, šume i puteljci na kojima se lako zaluta.',
      'Trebam pametan nos, ali prvo mi treba netko tko poznaje ovaj kraj. Tartufarka Mara zna stari šumski put.',
      'Pitaj Maru za stari put, pa se vrati meni. Onda idemo gore!',
    ],
    thanks: ['Mara kaže da si {spreman|spremna}? Onda je dogovoreno. Kad god želiš, idemo na Dilj!'],
    busy: ['Mara je na rubu hrastove šume, sjeverozapadno od klijeti.'],
  },
  {
    id: 'dilj_sanja', name: 'Planinarka Sanja', role: 'vodi natrag u Vinogorje', kind: 'human', emoji: '🥾',
    x: 4.5, z: 117.5, ry: Math.PI, region: 'dilj', travel: 'vinogorje', quest: 'dilj_markacije', quest2: 'dilj_izvidac', divljina: true,
    look: { shirt: 0xd0402f, pants: 0x3a4a5a, skin: 0xe0b48c, hair: 0x6b3f22, hat: 0x2f5a3a },
    idle: ['Na Dilju se ne žuri. Svaki puteljak nekamo vodi, samo treba čitati znakove.', 'Kad budeš {htio|htjela} natrag u Vinogorje, samo reci.'],
    intro: [
      'Evo nas na Dilju! Vidiš li onaj crveno-bijeli krug na stablu? To je markacija, planinarski znak.',
      'Markacije vode uzbrdo do planinarskog doma „Đuro Pilar”. Tamo domar Joza zna sve što se događa na gori.',
      'Prati markacije do doma i javi se Jozi. Ja čekam ovdje, na podnožju.',
    ],
    intro2: [
      'Joj, dobro da si tu! Izviđač Filip skupljao je lišće za herbarij i nije se vratio.',
      'Zadnji put je viđen na stazi prema Paprat dolini, zapadno odavde. Ostavlja stvari za sobom kao Ivica i Marica.',
      'Nanjuši njegove stvari ([F]) i nađi ga. Pa mi javi da je dobro!',
    ],
    thanks: ['Bravo! Takav nos treba svaki planinarski spasilac.'],
    busy: ['Prati znakove i ne žuri. Gora nikamo ne bježi.'],
  },
  {
    id: 'dilj_joza', name: 'Domar Joza', role: 'planinarski dom', kind: 'human', emoji: '🏠',
    x: -15, z: 27.5, ry: 0.2, region: 'dilj', quest: 'dilj_izvor', quest2: 'dilj_torbar',
    look: { shirt: 0x4f6b3a, pants: 0x3a3428, skin: 0xd8a179, hair: 0xd8d0c4, hat: 0x6b3f22 },
    idle: ['U domu uvijek ima čaja od šipka. I vode, kad izvor radi.', 'Ova gora ima više tajni nego stabala. A stabala ima puno.'],
    intro: [
      '{Dobrodošao|Dobrodošla} u dom „Đuro Pilar”! Ali imamo nevolju: izvor Bazovac je presušio. Bez njega nema vode u domu.',
      'Nitko ne zna zašto. Lugar Stanko zna svaku stazu na Dilju. Nađi ga u lugarnici, zapadno od doma (prati putokaz).',
      'Pitaj ga što se dogodilo, pa idi kamo te on uputi.',
    ],
    intro2: [
      'Voda opet teče, a meni se vratila jedna stara priča. Godine 1935. planinari su imali Torbarevo sklonište, negdje duboko u šumi.',
      'Danas ga nitko ne zna naći. Stari Torbar ostavio je tri kamena sa zagonetkama. Tko ih riješi, nađe put.',
      'Prvi kamen je uz stazu od izvora prema vrhu Čardak. Svaki kamen kaže gdje je sljedeći.',
    ],
    thanks: ['Svaka čast! Upisat ću te u planinarsku knjigu doma.'],
    busy: ['Ako zapneš, pritisni [F]. Nos zna put bolje od karte.'],
  },
  {
    id: 'dilj_stanko', name: 'Lugar Stanko', role: 'čuva šumu', kind: 'human', emoji: '🌲',
    x: -93, z: -3.5, ry: 0.4, region: 'dilj', quest: 'dilj_pecina',
    look: { shirt: 0x3f5a35, pants: 0x3a3428, skin: 0xc99064, hair: 0x3a2a1e, hat: 0x3f5a35 },
    idle: ['Šuma je kao knjiga. Tko zna čitati tragove, nikad nije sam.', 'Vatru u šumi ne pališ. Nikad. Ni malu.'],
    intro: [
      'Izvor si {riješio|riješila}, a sad imam ja nešto za tebe. Lisica mi svaku noć odnese nešto iz lugarnice.',
      'Trag joj vodi na sjever, prema Hajdučkoj pećini. Prati lisičji trag, a kod pećine njuši i kopaj.',
      'Priča kaže da su hajduci tamo zakopali stare novčiće. Možda je lisica pametnija od nas.',
    ],
    thanks: ['Stari novčići! Odnijet ću ih u muzej u Brodu. Lisici ostavljam koricu kruha, neka i ona ima nešto.'],
    busy: ['Lisičji trag ide od lugarnice na sjever, uz stazu prema pećini.'],
  },
  {
    id: 'dilj_cuk', name: 'Ćuk Mudrić', role: 'sve vidi s bukve', kind: 'owl', emoji: '🦉',
    x: 84, z: -21.6, ry: 0, region: 'dilj',
    idle: ['Huuu. Noću vidim svaki puteljak.', 'Huuu. Tko je tih, taj sve čuje.'],
  },
  {
    id: 'dilj_mijo', name: 'Ribič Mijo', role: 'Ljeskove vode', kind: 'human', emoji: '🎣',
    x: 32.5, z: 18.5, ry: 2.0, region: 'dilj', quest: 'dilj_plovci', quest2: 'dilj_legenda',
    look: { shirt: 0x5f8fa8, pants: 0x3a3428, skin: 0xd8a179, hair: 0x8a8580, hat: 0x2f4f6a },
    idle: ['Riba grize kad je jezero mirno. A jezero je mirno kad nema lajanja.', 'Ljeskove vode su ime dobile po lijeski koja raste oko obale.'],
    intro: [
      'Vjetar mi je otpuhao tri plovka u jezero. Ja ne plivam, a ti, vidim, imaš šape za to.',
      'Plovci su crveno-bijeli i plutaju po vodi. Doplivaj do njih i pokupi ih.',
    ],
    intro2: [
      'Znaš li zašto se most iznad potoka zove Djevojački? Priča kaže da je jedna djevojka svako jutro nosila vodu s izvora preko potoka.',
      'Potok je bio širok, pa je od vrbovog pruća isplela most, da i drugi mogu prijeći. Most se i danas plete od pruća.',
      'Pleter se olabavio. Donesi mi tri snopa vrbovog pruća s obale jezera, pa ga odnesi na most.',
    ],
    thanks: ['E, ovo je pravi planinarski pas! Hvala ti.'],
    busy: ['Jezero je mirno, samo ti polako.'],
  },
  {
    id: 'dilj_lea', name: 'Fotografkinja Lea', role: 'snima divlje životinje', kind: 'human', emoji: '📷',
    x: 92, z: 67, ry: 2.6, region: 'dilj', quest: 'dilj_foto',
    look: { shirt: 0xe2b33d, pants: 0x3f3a44, skin: 0xe0b48c, hair: 0x2a1e18, hat: 0x4f6b3a },
    idle: ['Psst. Srne imaju bolji sluh od tebe. Skoro.', 'Najbolja fotka je ona na kojoj životinja ne zna da je snimaš.'],
    intro: [
      'Bok! Snimam knjigu o životinjama Dilja i fale mi još četiri fotke: srna, lisica, jež i djetlić.',
      'Tvoja njuška ih nađe brže od mene. Kad priđeš životinji, pritisni [E] i fotoaparat sam snimi.',
      'Samo polako. Ne laj i ne trči do njih, inače pobjegnu iz kadra!',
    ],
    thanks: ['Pogledaj ovu srnu! Ova ide na naslovnicu. Hvala ti, {kolega fotograf|kolegice fotografkinjo}!'],
    busy: ['Srna je ovdje na čistini, lisica kod zapadne staze, jež u papratima, a djetlić kuca na suhom deblu kod grebena.'],
  },
  {
    id: 'dilj_bara', name: 'Teta Bara', role: 'gljivarica', kind: 'human', emoji: '🍄',
    x: -71, z: 59.5, ry: 0.6, region: 'dilj', quest: 'dilj_gljive',
    look: { shirt: 0x8a3f4a, pants: 0x3f3a44, skin: 0xe0b48c, hair: 0x8a8580, apron: 0xf0e6d2 },
    idle: ['Gljive su kao ljudi: najljepše nisu uvijek najbolje.', 'Košaru nosim od vrbe. Plastična vrećica gljive pokvari.'],
    intro: [
      'Dođi, dođi! Gljivarenje je ozbiljna stvar, pa te prvo moram nešto pitati.',
      'Odgovori mi na tri pitanja, a onda mi pomozi nanjušiti tri vrganja ovdje u dolini.',
    ],
    thanks: ['Tri lijepa vrganja! I zapamti: gljive bere i jede samo odrasla osoba koja ih sigurno poznaje.'],
    busy: ['Vrganji rastu u hladu, uz rub doline. Njuši ([F]).'],
  },
  {
    id: 'dilj_filip', name: 'Izviđač Filip', role: 'skuplja lišće', kind: 'human', emoji: '🧭',
    x: -96, z: 82, ry: 1.4, region: 'dilj', showIf: { quest: 'dilj_izvidac', fromStep: 1 }, hideIfFlag: 'dilj_filip_doma',
    look: { shirt: 0x3f6f9a, pants: 0x5a4a32, skin: 0xe0b48c, hair: 0xc9a060, hat: 0x3f6f9a },
    idle: ['Znaš li razliku između hrastovog i bukovog lista? Hrastov ima valoviti rub!'],
  },
];

// ------------------------------------------------------------------ QUESTOVI
export const DILJ_QUESTS = [
  {
    id: 'dilj_poziv', region: 'vinogorje', title: 'Poziv na Dilj', giver: 'dilj_sanja_vino',
    require: { quest: 'vino_dobrodoslica', level: 4 },
    text: 'Planinarka Sanja vodi na Dilj goru, ali prvo pitaj tartufarku Maru za stari šumski put.',
    lockedLines: ['Dilj gora je velika, a puteljci dugi. Dođi kad budeš razina 4, pa idemo zajedno gore!', 'Do tada pomozi ljudima u Vinogorju i Brodu.'],
    steps: [
      { type: 'talk', title: 'Pitaj Maru za stari put', npc: 'mara',
        how: 'Mara stoji na rubu hrastove šume, sjeverozapadno od klijeti. Priđi joj i pritisni [E].',
        lines: { mara: ['Stari put na Dilj? Ide sjeverno, iza vidikovca, kroz šumu sve do podnožja gore.', 'Tamo su markacije, crveno-bijeli krugovi na stablima. Dok ih vidiš, ne možeš se izgubiti. Reci Sanji da si {spreman|spremna}.'] } },
      { type: 'talk', title: 'Javi se Sanji', npc: 'dilj_sanja_vino', setFlag: 'dilj_otvoren',
        how: 'Sanja čeka na početku planinarske staze, sjeverozapadno od vidikovca. Pritisni [E] kod nje.' },
      { type: 'flag', title: 'Kreni sa Sanjom na Dilj', flag: 'visitedDilj', region: 'vinogorje', x: -16.5, z: -68.5,
        how: 'Razgovaraj sa Sanjom ([E]) i odaberi „Kreni na Dilj 🥾”.' },
    ],
    reward: { bones: 120, xp: 140 },
    done: 'Stigli ste na Dilj goru. Sanja te čeka na podnožju s prvim zadatkom.',
  },
  {
    id: 'dilj_markacije', region: 'dilj', title: 'Prati markacije', giver: 'dilj_sanja',
    require: { quest: 'dilj_poziv' },
    text: 'Prati crveno-bijele markacije uzbrdo do planinarskog doma i javi se domaru Jozi.',
    steps: [
      { type: 'trail', title: 'Prati markacije do doma', label: 'markacija',
        how: 'Markacija je crveno-bijeli krug na stablu uz stazu. Prati zlatne tragove šapa uzbrdo, od jedne markacije do druge.',
        points: [{ x: 1.5, z: 104 }, { x: -3.5, z: 89 }, { x: -9, z: 74 }, { x: -9, z: 59 }, { x: -11, z: 46 }, { x: -11.5, z: 35 }], count: 6 },
      { type: 'talk', title: 'Javi se domaru Jozi', npc: 'dilj_joza',
        how: 'Joza stoji ispred planinarskog doma (drvena kuća s crvenim krovom i zastavom). Pritisni [E].',
        lines: { dilj_joza: ['Gle, novi planinar! I to s njuškom. Sanja te poslala? Dobro je napravila.', 'Upiši se u planinarsku knjigu, a onda dođi k meni, imam muku s izvorom.'] } },
    ],
    reward: { bones: 180, xp: 150, treat: 'kolacic', qty: 2 },
    done: 'Upisan si u planinarsku knjigu doma „Đuro Pilar”. Gora te prihvatila.',
  },
  {
    id: 'dilj_izvor', region: 'dilj', title: 'Presušeni izvor', giver: 'dilj_joza',
    require: { quest: 'dilj_markacije' },
    text: 'Izvor Bazovac je presušio. Raspitaj se kod lugara i ćuka, nađi izvor i raščisti ga.',
    steps: [
      { type: 'talk', title: 'Pitaj lugara Stanka', npc: 'dilj_stanko',
        how: 'Lugarnica je zapadno od doma. Prati putokaz „Lugarnica” i stazu kroz šumu, pa pritisni [E] kod Stanka.',
        lines: { dilj_stanko: ['Izvor presušio? Hm. Ja sam cijeli tjedan sadio mlade bukve na jugu, nisam bio gore.', 'Ali ćuk Mudrić živi na staroj bukvi istočno od jezera. On noću sve vidi. Pitaj njega.'] } },
      { type: 'talk', title: 'Pitaj ćuka na staroj bukvi', npc: 'dilj_cuk',
        how: 'Stara bukva je golemo stablo istočno od jezera Ljeskove vode. Od jezera idi stazom prema istoku. Ćuk sjedi pod bukvom: pritisni [E].',
        lines: { dilj_cuk: ['Huuu. Vidio sam, vidio. U oluji je veliko granje palo u izvor i zatrpalo ga.', 'Idi stazom na sjever od doma, preko Djevojačkog mosta i uzbrdo. Izvor je kameni zid s cijevi.'] } },
      { type: 'reach', title: 'Prijeđi Djevojački most', x: MOST.x, z: MOST.z, r: 3,
        how: 'Od doma idi stazom na sjever (putokaz „Izvor Bazovac”). Most je pleten od pruća i vodi preko suhog korita potoka.' },
      { type: 'spots', title: 'Raščisti granje s izvora', count: 4,
        how: 'Izvor je kameni zid s cijevi na kraju staze iza mosta. Priđi svakoj grani oko njega i pritisni [E].',
        spots: [{ x: -35, z: -55 }, { x: -27, z: -59 }, { x: -28.5, z: -52 }, { x: -34.5, z: -60 }].map((p) => ({ ...p, label: 'granje' })),
        setFlag: 'dilj_izvor_ociscen' },
      { type: 'talk', title: 'Javi Jozi da voda teče', npc: 'dilj_joza',
        how: 'Vrati se istom stazom preko mosta do planinarskog doma i pritisni [E] kod Joze.' },
    ],
    thanks: ['Čujem vodu u cijevi! Potok opet teče ispod Djevojačkog mosta, prvi put ovog ljeta.', 'Ti nisi samo pas, ti si planinarski spasilac. Evo ti nešto za put.'],
    reward: { bones: 300, xp: 260, skillPoint: 1 },
    done: 'Izvor Bazovac opet teče, a potok žubori ispod Djevojačkog mosta sve do jezera.',
  },
  {
    id: 'dilj_torbar', region: 'dilj', title: 'Zagonetke starog Torbara', giver: 'dilj_joza',
    require: { quest: 'dilj_izvor' },
    text: 'Riješi tri kamena sa zagonetkama i nađi zaboravljeno Torbarevo sklonište iz 1935.',
    steps: [
      { type: 'flag', title: 'Riješi prvi kamen (staza prema Čardaku)', flag: 'dilj_kamen1', x: -38.6, z: -73.2,
        how: 'Od izvora Bazovac idi stazom uzbrdo prema vrhu Čardak. Kamen s brojem I stoji uz stazu. Priđi i pritisni [E].' },
      { type: 'flag', title: 'Riješi drugi kamen (vrh Čardak)', flag: 'dilj_kamen2', x: -56.4, z: -100.6,
        how: 'Popni se do kraja staze na vrh Čardak (kameni stup s natpisom 421 m). Kamen s brojem II je iza stupa. Pritisni [E].' },
      { type: 'flag', title: 'Riješi treći kamen (staza bez markacija)', flag: 'dilj_kamen3', x: 30.6, z: -56.6,
        how: 'Siđi do Djevojačkog mosta. S istočne strane mosta kreće zarasla staza bez markacija. Kamen s brojem III je uz nju. Pritisni [E].' },
      { type: 'reach', title: 'Nađi Torbarevo sklonište', x: MJESTA.skloniste.x, z: MJESTA.skloniste.z + 1, r: 5,
        how: 'Prati zaraslu stazu: pokraj slapića, uz kameni međaš i preko grebena na istok. Gdje staza završi, u šumi je kamena ruševina.' },
      { type: 'flag', title: 'Otvori Torbarovu škrinju', flag: 'dilj_skrinja', x: MJESTA.skloniste.x + 0.8, z: MJESTA.skloniste.z - 2.8,
        how: 'Škrinja je unutar ruševine skloništa. Priđi joj i pritisni [E].' },
      { type: 'talk', title: 'Ispričaj Jozi o skloništu', npc: 'dilj_joza',
        how: 'Vrati se u planinarski dom. Brzo putovanje ([T]) do doma štedi šape.' },
    ],
    thanks: ['Torbarevo sklonište! Stara planinarska knjiga iz 1935. i značka? Ovo ide u vitrinu doma.', 'Od danas si {počasni član|počasna članica} planinarskog društva. Evo ti Torbarov kompas.'],
    reward: { bones: 450, xp: 380, skillPoint: 1, item: 'charm_torbar' },
    done: 'Torbarevo sklonište je ponovno pronađeno. Planinarska knjiga iz 1935. stoji u vitrini doma.',
  },
  {
    id: 'dilj_izvidac', region: 'dilj', title: 'Izgubljeni izviđač', giver: 'dilj_sanja',
    require: { quest: 'dilj_markacije' },
    text: 'Izviđač Filip se izgubio kod Paprat doline. Nanjuši njegove stvari, nađi ga i javi Sanji.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši Filipove stvari', count: 3,
        how: 'Od podnožja idi stazom prema Paprat dolini (zapad). Pritisni [F]: Filipove stvari zasvijetle plavo. Priđi i pritisni [E].',
        spots: [{ x: -26, z: 101, label: 'Filipova kapa' }, { x: -52, z: 82, label: 'list iz herbarija' }, { x: -84, z: 74, label: 'Filipova rukavica' }] },
      { type: 'talk', title: 'Nađi Filipa', npc: 'dilj_filip', setFlag: 'dilj_filip_doma',
        how: 'Filip je duboko u papratima, jugozapadno od Paprat doline. Pritisni [F] da te njuška odvede.',
        lines: { dilj_filip: ['Pas! Pas me {našao|našla}! Toliko sam se zanio lišćem da sam zaboravio gledati markacije.', 'Sanja mi je rekla: ako se izgubiš, stani i čekaj. I jesam, čekao sam. Idem odmah natrag na podnožje!'] } },
      { type: 'talk', title: 'Javi Sanji da je Filip dobro', npc: 'dilj_sanja',
        how: 'Sanja je na podnožju Dilja, kod natpisa DILJ GORA. Pritisni [E].' },
    ],
    thanks: ['Filip je stigao, sav u lišću, ali sretan. Hvala ti!', 'Zapamti i ti: tko se izgubi, stane i čeka. Spasilac uvijek dođe.'],
    reward: { bones: 260, xp: 200, treat: 'medenjak', qty: 2 },
    done: 'Filip je na sigurnom, a herbarij ima 40 vrsta lišća.',
  },
  {
    id: 'dilj_gljive', region: 'dilj', title: 'Gljivarska škola', giver: 'dilj_bara',
    require: { quest: 'dilj_markacije' },
    text: 'Teta Bara uči o gljivama: odgovori na tri pitanja i nanjuši tri vrganja u Paprat dolini.',
    steps: [
      { type: 'riddle', title: 'Odgovori teti Bari', count: 3,
        how: 'Razgovaraj s tetom Barom ([E]) i odaberi točan odgovor.',
        riddles: [
          { q: 'Koju gljivu nikad ne diramo? Crvenu s bijelim točkicama.', options: ['Muharu', 'Vrganj', 'Lisičarku'], answer: 0, hint: 'Iz bajki je poznajemo, ali je otrovna.' },
          { q: 'Tko smije brati i jesti gljive iz šume?', options: ['Samo odrasla osoba koja ih sigurno zna', 'Svatko tko je gladan', 'Pas'], answer: 0, hint: 'Sigurnost je na prvom mjestu.' },
          { q: 'U što se stavljaju ubrane gljive?', options: ['U pletenu košaru', 'U plastičnu vrećicu', 'U džep'], answer: 0, hint: 'Gljive moraju disati.' },
        ] },
      { type: 'hiddenSpots', title: 'Nanjuši tri vrganja', count: 3,
        how: 'Vrganji su skriveni u hladu oko Paprat doline. Pritisni [F] da zasvijetle plavo, pa priđi i pritisni [E].',
        spots: [{ x: -84, z: 54 }, { x: -64, z: 70 }, { x: -79, z: 66 }].map((p) => ({ ...p, label: 'vrganj' })) },
      { type: 'talk', title: 'Odnesi vrganje teti Bari', npc: 'dilj_bara',
        how: 'Teta Bara je u sredini Paprat doline. Pritisni [E].' },
    ],
    reward: { bones: 220, xp: 190, treat: 'sapica', qty: 1 },
    done: 'Teta Bara ti je dala diplomu male gljivarske škole. Pravo pravilo: gljive bira odrasla osoba!',
  },
  {
    id: 'dilj_foto', region: 'dilj', title: 'Fotosafari na Dilju', giver: 'dilj_lea',
    require: { quest: 'dilj_markacije' },
    text: 'Fotografkinja Lea treba četiri fotke: srnu, lisicu, ježa i djetlića. Priđi im tiho.',
    steps: [
      { type: 'spots', title: 'Snimi četiri životinje', count: 4,
        how: 'Priđi životinji polako i pritisni [E]. Srna je na Srnećoj čistini, lisica uz zapadnu stazu iza doma, jež u Paprat dolini, a djetlić na suhom deblu kod slapića.',
        spots: [
          { x: 100.5, z: 58.5, label: 'fotka srne' }, { x: -61.6, z: 32.2, label: 'fotka lisice' },
          { x: -80.4, z: 47.6, label: 'fotka ježa' }, { x: 58, z: -58.2, label: 'fotka djetlića' },
        ] },
      { type: 'talk', title: 'Pokaži fotke Lei', npc: 'dilj_lea',
        how: 'Lea čeka na Srnećoj čistini, istočno od jezera. Pritisni [E].' },
    ],
    reward: { bones: 260, xp: 210, treat: 'zvjezdica', qty: 1 },
    done: 'Leina knjiga „Životinje Dilja” ima četiri nove fotke, a na zadnjoj stranici piše tvoje ime.',
  },
  {
    id: 'dilj_plovci', region: 'dilj', title: 'Mijini plovci', giver: 'dilj_mijo',
    require: { quest: 'dilj_markacije' },
    text: 'Vjetar je otpuhao Mijine plovke u jezero. Doplivaj do njih i pokupi ih.',
    steps: [
      { type: 'spots', title: 'Pokupi plovke u jezeru', count: 3,
        how: 'Uđi u jezero Ljeskove vode i plivaj do crveno-bijelih plovaka. Kod svakoga pritisni [E].',
        spots: [{ x: 44, z: 2 }, { x: 57, z: 12 }, { x: 51, z: -5 }].map((p) => ({ ...p, label: 'plovak' })) },
      { type: 'talk', title: 'Vrati plovke Miji', npc: 'dilj_mijo',
        how: 'Mijo stoji kod drvenog mola na zapadnoj obali jezera. Pritisni [E].' },
    ],
    reward: { bones: 200, xp: 160, treat: 'riblja', qty: 2 },
    done: 'Mijo opet peca, a ti imaš ribu za dvije večere.',
  },
  {
    id: 'dilj_legenda', region: 'dilj', title: 'Legenda o Djevojačkom mostu', giver: 'dilj_mijo',
    require: { quest: 'dilj_plovci' },
    text: 'Skupi tri snopa vrbovog pruća uz jezero i odnesi ih na Djevojački most da se pleter popravi.',
    steps: [
      { type: 'spots', title: 'Skupi vrbovo pruće uz obalu', count: 3,
        how: 'Vrbe rastu uz obalu jezera. Snopovi pruća leže na travi uz vodu. Priđi i pritisni [E].',
        spots: [{ x: 68.5, z: 10 }, { x: 62, z: -11 }, { x: 40, z: 27 }].map((p) => ({ ...p, label: 'vrbovo pruće' })) },
      { type: 'reach', title: 'Odnesi pruće na Djevojački most', x: MOST.x, z: MOST.z, r: 2.6,
        how: 'Od doma idi stazom na sjever do mosta od pruća i stani na njega.' },
      { type: 'talk', title: 'Javi Miji', npc: 'dilj_mijo',
        how: 'Vrati se do jezera, Mijo je kod mola. Pritisni [E].' },
    ],
    thanks: ['Most je opet čvrst! Djevojka iz priče bi bila ponosna.', 'Kažu da tko prijeđe Djevojački most, taj se uvijek vrati na Dilj. Vidimo se!'],
    reward: { bones: 240, xp: 190 },
    done: 'Djevojački most je opet ispleten, a ti znaš njegovu legendu.',
  },
  {
    id: 'dilj_pecina', region: 'dilj', title: 'Lisičji trag do pećine', giver: 'dilj_stanko',
    require: { quest: 'dilj_izvor' },
    text: 'Prati lisičji trag od lugarnice do Hajdučke pećine i iskopaj ono što je lisica sakrila.',
    steps: [
      { type: 'trail', title: 'Prati lisičji trag', label: 'lisičji trag',
        how: 'Trag kreće iza lugarnice i ide stazom na sjever. Prati zlatne tragove šapa jedan po jedan.',
        points: [{ x: -96, z: -24 }, { x: -100, z: -36 }, { x: -103.5, z: -45 }, { x: -107, z: -53 }], count: 4 },
      { type: 'dig', title: 'Iskopaj što je lisica sakrila', count: 2,
        how: 'Ispred ulaza u pećinu su dvije rupe. Stani na rupu i pritisni [E] da kopaš.',
        spots: [{ x: -106, z: -60 }, { x: -110.5, z: -56.5 }].map((p) => ({ ...p, label: 'stari novčić' })) },
      { type: 'talk', title: 'Odnesi novčiće lugaru Stanku', npc: 'dilj_stanko',
        how: 'Vrati se stazom na jug do lugarnice i pritisni [E] kod Stanka.' },
    ],
    reward: { bones: 300, xp: 230, treat: 'suseno', qty: 2 },
    done: 'Stari novčići idu u muzej u Brodu, a lisica dobiva koricu kruha.',
  },
];

// postignuća Dilja i događaja u svijetu
export const DILJ_ACHIEVEMENTS = [
  { id: 'gorstak', icon: '🥾', name: 'Gorštak', desc: 'Dođi na Dilj goru.' },
  { id: 'dilj_sve', icon: '🗺️', name: 'Istraživač Dilja', desc: 'Otkrij sva mjesta na Dilj gori.' },
  { id: 'torbar', icon: '🧭', name: 'Torbarov nasljednik', desc: 'Nađi Torbarevo sklonište.' },
  { id: 'svjedok', icon: '🌟', name: 'Svjedok čuda', desc: 'Sudjeluj u događaju u svijetu.' },
  { id: 'lovac_dogadaja', icon: '🎪', name: 'Lovac na događaje', desc: 'Sudjeluj u 10 događaja u svijetu.' },
  { id: 'svi_dogadaji', icon: '🎡', name: 'Svega je bilo', desc: 'Riješi 12 različitih vrsta događaja u svijetu.' },
];

// novi predmet: nagrada za Torbarevo sklonište
export const DILJ_ITEMS = {
  charm_torbar: { id: 'charm_torbar', slot: 'charm', rarity: 'epic', name: 'Torbarov kompas', icon: '🧭', desc: 'Pamet +1, Njuh +1. Njuh +15%. Kompas iz Torbareva skloništa (1935.).', attrs: { pamet: 1, njuh: 1 }, stats: { sniff: 1.15 } },
};
