// Dolina basni: kraj nadahnut piscima iz zapadnog dijela Brodsko-posavske županije.
// - Matija Antun Relković (Davor, 1732.–1798.): Satir i basne koje je preveo. Odabrane su one koje
//   se među njegovima doista spominju: pas i njegova slika u vodi, kopun i zrno bisera, kurjak i
//   ždral, lastavica i druge ptice, ptičar i kos.
// - Grigor Vitez (Kosovac, 1911.–1966.): njegova su djela još zaštićena autorskim pravom (do kraja
//   2036.), pa ovdje NEMA njegovih stihova, likova ni zapleta. Priča o ptici zviždaljci i priča o
//   drveću koje se preselilo napisane su za ovu igru, a njega se spominje samo u zanimljivostima.
// Davor i Kosovac su stvarna mjesta; dolina koja ih spaja je izmišljena.
import { BS } from './basne-teren.js';

export const BS_SPAWN = { x: 25, z: 67.5, ry: -Math.PI / 2 };
export const BS_POVRATAK = { x: -45, z: 20, ry: Math.PI };
export const BS_BUS_BROD = { x: -52.4, z: 14 };

export const BS_ZONES = [
  { id: 'bs_bus', name: 'Stanica bibliobusa', rect: [18, 58, 46, 80], color: '#c0503a',
    fact: 'Bibliobus je knjižnica na kotačima. Vozi knjige u sela koja nemaju svoju knjižnicu.' },
  { id: 'bs_davor', name: 'Davor na Savi', rect: [-24, 32, 18, 80], color: '#b08a5a',
    fact: 'U Davoru, koji se nekad zvao Svinjar, rođen je 1732. godine pisac Matija Antun Relković.' },
  { id: 'bs_gaj', name: 'Satirov gaj', rect: [-88, 28, -46, 64], color: '#5f8a4a',
    fact: 'Relkovićev „Satir” je pjesma u desetercu. U njoj šumsko biće razgovara s ljudima i daje im savjete.' },
  { id: 'bs_brvno', name: 'Brvno na potoku', rect: [-46, 0, -16, 22], color: '#4f8f9a',
    fact: 'Deseterac je stih od deset slogova. Relković je njime napisao cijelu knjigu.' },
  { id: 'bs_kolo', name: 'Kolo basni', rect: [-10, -2, 18, 26], color: '#c9a24a',
    fact: 'Basna je kratka priča u kojoj životinje govore, a na kraju uvijek nešto naučimo.' },
  { id: 'bs_dvor', name: 'Kopunovo dvorište', rect: [42, 28, 76, 60], color: '#c08a4a',
    fact: 'Kopun je domaći pijetao. U Relkovićevoj basni nađe biser, ali draže bi mu bilo zrno.' },
  { id: 'bs_lan', name: 'Polje lana', rect: [40, -16, 78, 20], color: '#6a8fd0',
    fact: 'Lan cvate plavo. Od njegovih se stabljika prede konac, a od konca se tka platno i plete uže.' },
  { id: 'bs_stijena', name: 'Kurjakova stijena', rect: [-90, -30, -54, 6], color: '#8a8490',
    fact: 'Kurjak je stari naziv za vuka. Vukovi zavijaju da se čopor pronađe, a ne da nekoga plaše.' },
  { id: 'bs_bara', name: 'Ždralova bara', rect: [-94, -72, -54, -34], color: '#4f8f8a',
    fact: 'Ždralovi lete u obliku slova V. Mijenjaju se na čelu, da se nitko previše ne umori.' },
  { id: 'bs_hoda', name: 'Gaj koji hoda', rect: [-14, -72, 18, -40], color: '#4f7a3c',
    fact: 'Korijenje drveća pod zemljom je isprepleteno s gljivama. Gljive mu pomažu piti vodu iz tla.' },
  { id: 'bs_loncarnica', name: 'Darina lončarnica', rect: [38, -64, 66, -34], color: '#b8623a',
    fact: 'Glina se peče na oko 1000 stupnjeva. Tek tada lonac više ne omekša u vodi.' },
  { id: 'bs_brdo', name: 'Vjetrovito brdo', rect: [68, -92, 94, -64], color: '#8fa8c0',
    fact: 'U Kosovcu kraj Okučana rođen je 1911. pjesnik Grigor Vitez. Po njemu se zove nagrada za najbolje dječje knjige.' },
  { id: 'basne', name: 'Dolina basni', rect: [-200, -200, 200, 200], color: '#7a9a55' },
];

export const BS_BONES = [
  [14, 72], [-14, 66], [20, 50], [-22, 44], [-48, 58], [-80, 38], [-56, 32], [-44, 18], [-14, 4], [14, 22],
  [30, 16], [38, 34], [72, 52], [74, 36], [78, 10], [46, 16], [-58, -2], [-84, -18], [-60, -58], [-20, -46],
  [14, -34], [-12, -70], [30, -52], [62, -40], [86, -70], [30, -12], [-52, -36],
];

export const BS_MREZE = [{ x: 47, z: -7 }, { x: 68, z: -8 }, { x: 70, z: 12 }, { x: 52, z: 14 }];
export const BS_PTICA = { x: 80, z: -80 };

const L = (o) => ({ region: 'basne', kind: 'human', ...o });
const Z = (o) => ({ region: 'basne', kind: 'basna', ...o });
export const BS_NPCS = [
  L({ id: 'bs_tena_brod', name: 'Tena', role: 'vozi bibliobus u Dolinu basni', emoji: '🚌', region: 'brod', x: -53.5, z: 19.4, ry: 0.1,
    travel: 'basne', krajevi: true, quest: 'bs_dolazak',
    look: { shirt: 0xd8a03a, pants: 0x3a4a6a, skin: 0xe0b48c, hair: 0x8a3a2a, scarf: 0x4a8a7a },
    idle: ['Bibliobus ima četiri kotača, tisuću knjiga i jednu trubu. Hoćeš čuti trubu? TUU!', 'U knjizi basni životinje govore. Ne znam zašto se ljudi tome čude.'],
    busy: ['Skoči u bibliobus! Sjedalo uz prozor je tvoje.'],
    thanks: ['Knjiga koju nitko ne čita samo je jako težak jastuk.'] }),
  L({ id: 'bs_tena', name: 'Tena', role: 'vozi bibliobus', emoji: '🚌', x: 27.5, z: 63.4, ry: -0.5,
    travel: 'brod', krajevi: true, quest: 'bs_vecer',
    look: { shirt: 0xd8a03a, pants: 0x3a4a6a, skin: 0xe0b48c, hair: 0x8a3a2a, scarf: 0x4a8a7a },
    idle: ['Sutra vozim slikovnice, prekosutra stripove. Danas malo svega.', 'Ovdje svaka životinja ima svoju priču. I svaka misli da je najvažnija.'],
    busy: ['Pozovi goste, pa idemo na pitanja!'],
    lockedLines: ['Voljela bih ovdje prirediti Večer basni, ali basne su se sve pobrkale.', 'Pomozi učiteljici Mari, Žući, Kreši, Zori, Lasti, lončarici Dari i lugaru Stipi. Onda slavimo!'],
    thanks: ['Ovu večer pamtit će i ptice i potok.'] }),
  L({ id: 'bs_mara', name: 'Učiteljica Mara', role: 'uči djecu u Davoru', emoji: '👩‍🏫', x: -13, z: 47, ry: 0.2, quest: 'bs_zdenac',
    look: { shirt: 0x5a7aa8, pants: 0x4a3a4a, skin: 0xe6bd98, hair: 0x6a4a34 },
    idle: ['Relković je pisao da djecu treba slati u školu. Djeca kažu da bi mu oprostila sve osim toga.', 'Najbolje pitanje na svijetu je „a zašto?”. Drugo najbolje je „ima li kolača?”.'],
    busy: ['Satir živi u gaju, preko mosta na zapadu. Viče u stihovima, ne možeš ga promašiti.'],
    thanks: ['Voda! Bistra kao staklo. Djeca su već u redu s čašama.', 'Znaš li što je Satir rekao kad je čuo? Ništa! Prvi put ništa. To je njegova pohvala.'] }),
  Z({ id: 'bs_satir', vrsta: 'satir', name: 'Satir', role: 'divlji čovjek iz gaja', emoji: '🐐', x: -66, z: 42, ry: 0.9, markerY: 2.6,
    look: { fur: 0x6a4a2c, skin: 0xe0ae80, hair: 0x4a3420 },
    idle: ['Gledaj mrava, malen je k\'o zrno, / a na leđa digne cijelo brdo!', 'Pčela radi, pa se medom sladi. / Tko sve čeka, čekat će do sutra.', 'Tko sve znade, ništa i ne pita. / Tko sve pita, taj već puno znade.'],
    busy: ['Dosta priče, u šape se uzdaj! / Zdenac čeka, a voda je žedna.'] }),
  { id: 'bs_zuco', name: 'Žućo', role: 'pas s brvna', kind: 'dog', emoji: '🐕', region: 'basne', x: -17.5, z: 14.5, ry: -1.2, quest: 'bs_slika',
    dogDef: { id: 'zuco', name: 'Žućo', colors: { coat: 0xe0a848, light: 0xf6e2b0, dark: 0xb07a2a, ear: 0xc08a34, eye: 0x4a2f1c, nose: 0x1a1512 }, look: { pattern: 'patch', ears: 'floppy', tail: 'curl', fluff: 1, size: 0.85 } },
    idle: ['Vau. Onaj pas iz potoka opet radi sve što i ja. Baš je uporan.', 'Vau! Znaš li da voda uvijek pokazuje psa, a nikad mačku? Osim kad dođe mačka.'],
    busy: ['Kobasica plovi nizvodno, prema jugu. Miriši! Barem mirišem ja.'] },
  Z({ id: 'bs_kreso', vrsta: 'kopun', name: 'Kopun Krešo', role: 'gospodar dvorišta', emoji: '🐓', x: 56, z: 42, ry: -0.6, markerY: 1.9, quest: 'bs_biser',
    look: { fur: 0xb8482a, light: 0xe8a83a, dark: 0x2a4a3a },
    idle: ['Ku-ku-ri-ku! Jesam li te probudio? Ne? Onda ću jače.', 'Sunce izađe jer ga ja pozovem. Jednom sam zakasnio, pa je i ono.'],
    busy: ['Zrno bih, zrno! Biser hrska, ali ne hrani.'] }),
  Z({ id: 'bs_zora', vrsta: 'zdral', name: 'Ždralica Zora', role: 'ima dug i strpljiv kljun', emoji: '🦢', x: -63.5, z: -45.5, ry: 0.7, markerY: 2.7, quest: 'bs_kost',
    idle: ['Ždralovi plešu kad su sretni. A i kad nisu, pa onda postanu.', 'Dug vrat je praktičan. Vidiš i juče i sutra.'],
    busy: ['Kurjak je na svojoj stijeni, južno odavde. Polako s njim, boji se.'],
    thanks: ['Rekao je hvala? Kurjak? Naglas?!', 'U staroj basni to nikad nije rekao. Vidiš, i priča može nešto naučiti.'] }),
  Z({ id: 'bs_kurjak', vrsta: 'kurjak', name: 'Kurjak Sivko', role: 'čuva svoju stijenu', emoji: '🐺', x: -70, z: -9, ry: 0.8, markerY: 1.95,
    look: { fur: 0x7a7f88, light: 0xd8d8d4, dark: 0x4a4e56 },
    idle: ['Auuu. To je bilo „dobra večer”. Zavijanje je samo jako dugačak pozdrav.', 'Svi misle da sam zao. Ja samo imam ozbiljno lice.'],
    busy: ['Mmmf. Mmmf-mmmf!'] }),
  Z({ id: 'bs_lasta', vrsta: 'ptica', name: 'Lastavica Lasta', role: 'sve vidi iz zraka', emoji: '🐦', x: 48, z: 6.5, ry: -1, markerY: 2.5, quest: 'bs_mreze',
    look: { fur: 0x22386a, light: 0xf4ece0, dark: 0x16244a, grudi: 0xc8502a, rep: true },
    idle: ['Od Afrike do Davora ima šest tisuća kilometara. Na pola puta uvijek zaboravim zašto sam krenula.', 'Dobar savjet je kao mušica: treba ga uhvatiti u letu.'],
    busy: ['Kos je na sjeveru polja, a vrabac na istoku. Meni ne vjeruju, možda hoće tebi.'],
    thanks: ['Poslušali su! Sljedeći put ću ih upozoriti i na kišu.', 'Stara lastavica iz basne bila bi ponosna. Nju nitko nije slušao.'] }),
  Z({ id: 'bs_kos', vrsta: 'ptica', name: 'Kos Crnko', role: 'najbolji pjevač u dolini', emoji: '🐦‍⬛', x: 58, z: -13, ry: 0.4, markerY: 2.5,
    look: { fur: 0x1a1a1e, light: 0x2a2a30, dark: 0x101014, kljun: 0xf0a020 },
    idle: ['Tko lijepo pjeva, tome ne treba mikrofon.', 'Netko mi zviždi iz grma baš kao kos. Ali nikad ne zna drugi dio pjesme!'],
    busy: ['La, la, la… Oprosti, vježbam.'] }),
  Z({ id: 'bs_vrabac', vrsta: 'ptica', name: 'Vrabac Živko', role: 'zna sve novosti', emoji: '🐤', x: 74, z: 3, ry: -1.4, markerY: 2.5,
    look: { fur: 0x9a6a3c, light: 0xe0d0b4, dark: 0x5a3a20 },
    idle: ['Živ! Živ! Jesi li {čuo|čula}? Ne? Ni ja, ali zvuči važno!', 'U mom jatu nas je četrdeset. Svi pričamo, nitko ne sluša. Prekrasno je!'],
    busy: ['Živ! Imam jedanaest novosti i nijedna nije točna!'] }),
  L({ id: 'bs_pticar', name: 'Ptičar Grga', role: 'zviždi kao kos', emoji: '🪤', x: 61, z: 17.5, ry: 3, hideIfFlag: 'bs_foto',
    look: { shirt: 0x6a6a3a, pants: 0x4a4030, skin: 0xc99064, hair: 0x6a5a4a, hat: 0x5a4a2a },
    idle: ['Fiju-fiju! Zvučim li kao kos? Vježbam već mjesec dana.'],
    busy: ['Psst. Čekam ptice. Pjevaju tako lijepo da bih ih htio imati doma.'] }),
  L({ id: 'bs_pticar_foto', name: 'Ptičar Grga', role: 'slika ptice', emoji: '📷', x: 57.5, z: 18.5, ry: 3, requiresFlag: 'bs_foto',
    look: { shirt: 0x5a8a6a, pants: 0x4a4030, skin: 0xc99064, hair: 0x6a5a4a, hat: 0xd9b36a },
    idle: ['Danas sam slikao kosa kako slika mene. Barem je tako izgledalo.', 'Kad ptica dođe sama, pjeva dvaput ljepše.'],
    busy: ['Klik! Oprosti, bila je to rijetka vrana. Ili tvoj rep.'] }),
  L({ id: 'bs_dara', name: 'Lončarica Dara', role: 'pravi lonce i zviždaljke', emoji: '🏺', x: 47, z: -40.5, ry: -0.3, quest: 'bs_ptica',
    look: { shirt: 0xb8623a, pants: 0x5a4a3a, skin: 0xd8a880, hair: 0x3a2a22, apron: 0xe8dcc0 },
    idle: ['Glina pamti prste. Zato svaki moj lonac ima malo mene.', 'Najdraži mi je lonac onaj krivi. Nitko ne može napraviti isti.'],
    busy: ['Glina je uz potok, a boje su u cvijeću. Ja u međuvremenu ložim peć.'],
    lockedLines: ['Radim nešto posebno, ali mi nedostaje oko. Malo, okruglo i sjajno.', 'Kopun Krešo s dvorišta na jugu uvijek nešto iskopa. Pomozi njemu, možda pomogne i meni.'] }),
  L({ id: 'bs_stipe', name: 'Lugar Stipe', role: 'broji drveće', emoji: '🌳', x: 8, z: -46, ry: 0.3, quest: 'bs_drvece',
    look: { shirt: 0x4a6a3a, pants: 0x4a3a28, skin: 0xc99064, hair: 0xb0a898, hat: 0x3a4a2a },
    idle: ['Drvo se broji jednostavno: staneš, zagrliš i kažeš broj.', 'Šuma nikad ne žuri, a sve stigne.'],
    busy: ['Tragovi korijena vode iz gaja. Dva i dva su četiri, a tri mi drveta fale.'] }),
  ...[
    { id: 'bs_vrba', name: 'Vrba Zlata', emoji: '🌿', look: { deblo: 0x7a6a4a, krosnja: 0xa8b84a, vrsta: 'vrba' }, van: { x: -20, z: 30, ry: 0.4 }, gaj: { x: -7, z: -62, ry: 0.4 },
      idle: ['Šššš… Voda pod korijenom škaklja. Zato vrbe uvijek izgledaju kao da se smiju.', 'Sto godina sam gledala isto brdo. Lijepo brdo. Ali sto godina!'] },
    { id: 'bs_breza', name: 'Breza Bijelka', emoji: '🌳', look: { deblo: 0xeeeae0, krosnja: 0x8fc25a, vrsta: 'breza' }, van: { x: -2, z: 38, ry: 0.2 }, gaj: { x: 12, z: -61, ry: -0.3 },
      idle: ['Slova na mojoj kori nitko ne zna pročitati. Djeca kažu da piše „dobar dan”.', 'Školsko zvono! Moj najdraži zvuk poslije kiše.'] },
    { id: 'bs_jasen', name: 'Jasen Jakša', emoji: '🌲', look: { deblo: 0x6a5a44, krosnja: 0x4f8a44, vrsta: 'jasen' }, van: { x: 34, z: -4, ry: -0.6 }, gaj: { x: 2, z: -67, ry: 0 },
      idle: ['Na mojoj trećoj grani spava vrabac. Zato ne kišem.', 'Hodao sam cijelu noć i prešao osamdeset metara. Rekord!'] },
  ].flatMap(({ id, van, gaj, ...o }) => [
    Z({ id, vrsta: 'stablo', role: 'drvo na putu', markerY: 5.4, ...van, hideIfFlag: 'bs_drvece_doma', busy: ['Šššš… Polako. Drvo prvo razmisli, pa onda kaže.'], ...o }),
    Z({ id: `${id}_doma`, vrsta: 'stablo', role: 'drvo koje se vratilo', markerY: 5.4, ...gaj, requiresFlag: 'bs_drvece_doma', ...o }),
  ]),
];

export const BS_QUESTS = [
  {
    id: 'bs_dolazak', region: 'brod', title: 'Knjižnica na kotačima', giver: 'bs_tena_brod',
    intro: ['Tuu-tuu! Bibliobus kreće u Dolinu basni, na zapad, prema Davoru i Kosovcu.', 'Tamo su rođena dva velika pisca, Matija Antun Relković i Grigor Vitez. Ali u dolini se nešto čudno događa.', 'Učiteljica Mara javlja da životinje iz basni traže pomoć. Psa bi možda poslušale!'],
    text: 'Bibliobusom otputuj u Dolinu basni i javi se učiteljici Mari u Davoru.',
    steps: [
      { type: 'flag', title: 'Otputuj bibliobusom u Dolinu basni', flag: 'visitedBasne', region: 'brod', x: -53.5, z: 19.4, how: 'Razgovaraj s Tenom kraj bibliobusa ([E]) i odaberi „Vozimo se u Dolinu basni 🚌”.' },
      { type: 'talk', title: 'Javi se učiteljici Mari', npc: 'bs_mara', region: 'basne', option: 'Tu sam!', how: 'Mara je ispred škole u Davoru, zapadno od stanice bibliobusa. Pritisni [E].',
        lines: { bs_mara: ['Pas iz bibliobusa! Baš na vrijeme.', 'U ovoj dolini žive priče koje su ljudi pričali prije tri stotine godina. Pas, kopun, kurjak, lastavica…', 'Samo što se svaka zaplela. Obiđi ih kojim redom želiš. A ja prva trebam pomoć!'] } },
    ],
    reward: { bones: 120, xp: 160, treat: 'kolacic', qty: 1 },
    done: 'Stigao je bibliobus, a s njim i ti. Dolina basni je otvorena!',
  },
  {
    id: 'bs_zdenac', region: 'basne', title: 'Zdenac i vika u stihovima', giver: 'bs_mara',
    intro: ['Naš seoski zdenac je zarastao. Svatko misli da će ga očistiti netko drugi.', 'A otkad je zarastao, iz gaja netko viče na nas. I to u stihovima! Djeca kažu da ima rogove.', 'To ti je sigurno Satir. O njemu je pisao Relković. Pitaj ga što hoće, molim te.'],
    text: 'Saznaj zašto Satir viče na selo, očisti zapušteni zdenac i odgovori mu na pitanje.',
    steps: [
      { type: 'talk', title: 'Pitaj Satira zašto viče', npc: 'bs_satir', option: 'Očistit ću ga!', how: 'Satir je u gaju na zapadu. Idi stazom iz Davora preko mosta i pritisni [E].',
        lines: { bs_satir: ['Oj, Davore, što ti zdenac šuti? / U njem lišće, a voda se muti!', 'Svatko prođe i svatko ga gleda, / a nitko se posla primit ne da.', 'Ti si malen, al\' imaš četiri šape. To je dvostruko više nego oni. (Ovo nije bio stih. Naljutio sam se.)'] } },
      { type: 'spots', title: 'Očisti zdenac u Davoru', count: 3, setFlag: 'bs_zdenac', how: 'Zdenac je usred Davora, između škole i Save. Kod svakog žutog kruga oko njega pritisni [E].',
        spots: [{ x: -9.2, z: 56.4, label: 'zahrđalo vedro' }, { x: -2.6, z: 56, label: 'hrpa lišća' }, { x: -6.5, z: 50.6, label: 'komad užeta' }] },
      { type: 'izbor', title: 'Odgovori Satiru čiji je zdenac', npc: 'bs_satir', how: 'Vrati se Satiru u gaj na zapadu i razgovaraj s njim ([E]).',
        lines: ['Čujem kapi, voda opet zvoni! / Sad mi reci, pa ću biti miran:', 'Čiji to je zdenac nasred sela?'],
        opcije: [
          { label: 'Učiteljičin', krivo: 'Ako je njezin, tko će piti kad je ona na odmoru? Razmisli još malo.' },
          { label: 'Ničiji', krivo: 'Ničiji je i bio. Zato je i zarastao! Probaj opet.' },
          { label: 'Svačiji', tocno: true, odgovor: ['Svačiji je, i svatko ga čuva! / To sam htio čuti sve te dane.', 'Idi reci selu. A ja idem vikati na one koji ne peru uši.'] },
        ] },
      { type: 'talk', title: 'Javi Mari da ima vode', npc: 'bs_mara', how: 'Mara je ispred škole u Davoru. Pritisni [E].' },
    ],
    reward: { bones: 260, xp: 300, treat: 'kolacic', qty: 1 },
    done: 'Zdenac je bistar, a na njemu sada visi popis: svaki dan ga čisti netko drugi.',
  },
  {
    id: 'bs_slika', region: 'basne', title: 'Pas iz potoka', giver: 'bs_zuco',
    intro: ['Vau! Nećeš vjerovati. Nosim ja kobasicu preko brvna, pogledam dolje, a tamo pas. I on ima kobasicu!', 'Njegova je bila veća. Pa sam zinuo da uzmem i nju… i pljus!', 'Sad nemam nijednu. A nema je ni on! Voda ju je odnijela. Pomozi, tebi nos bolje radi.'],
    text: 'Žući je kobasica pala u potok kad je htio uzeti još jednu. Nađi je nizvodno i otkrij tko je drugi pas.',
    steps: [
      { type: 'trail', title: 'Prati miris kobasice niz potok', label: 'miris kobasice', count: 4, how: 'Trag kreće od brvna i ide istočnom obalom potoka prema jugu. Hodaj po svjetlećim tragovima.',
        points: [{ x: -21, z: 16 }, { x: -25, z: 22 }, { x: -28, z: 32 }, { x: -25, z: 42 }] },
      { type: 'spots', title: 'Izvuci kobasicu iz potoka', count: 1, how: 'Kobasica se zaustavila u potoku kraj južnog mosta. Uđi u vodu do žutog kruga i pritisni [E].', spots: [{ x: -34, z: 44.5, label: 'kobasica' }] },
      { type: 'izbor', title: 'Reci Žući tko je pas iz vode', npc: 'bs_zuco', how: 'Žućo čeka kraj brvna, zapadno od Kola basni. Razgovaraj ([E]).',
        lines: ['Moja kobasica! Vau! Ali čekaj, onaj pas je opet dolje. I opet ima kobasicu!', 'Tko je on? Ti si {pametan|pametna}, reci mi.'],
        opcije: [
          { label: 'Riba u psećem kostimu', krivo: 'Riba? Hm. Mahne repom kad i ja. Ribe to ne rade. Pogledaj još jednom!' },
          { label: 'To si ti! Voda je kao ogledalo', tocno: true, odgovor: ['Ja? Podići ću šapu… I on je digao! Nakrivit ću glavu… Vau. Baš sam zgodan.', 'Znači, ispustio sam pravu kobasicu zbog naslikane!'] },
          { label: 'Tvoj izgubljeni brat', krivo: 'Imam brata, ali on živi u Okučanima i ne voli kupanje. Nije on.' },
        ] },
      { type: 'izbor', title: 'Odluči što će biti s kobasicom', npc: 'bs_zuco', how: 'Razgovaraj sa Žućom još jednom ([E]).',
        lines: ['Htio sam dvije, a skoro ostao bez jedne. E, sad znam!', 'Ti si je {našao|našla}. Što ćemo s njom?'],
        opcije: [
          { label: 'Pola tebi, pola meni', setFlag: 'izb_kob_pola', odgovor: ['Pola kobasice s prijateljem veće je od cijele kobasice bez njega.', 'Ne znam kako to radi, ali radi. Njam!'], nagrada: { xp: 60 } },
          { label: 'Pojedi je, tvoja je', setFlag: 'izb_kob_tvoja', odgovor: ['Cijelu? Meni? Ti si dobar pas. Najbolji s ove strane vode.', 'S one strane si isto dobar pas. Vidim te dolje.'], nagrada: { bones: 60 } },
        ] },
    ],
    reward: { bones: 250, xp: 290, treat: 'suseno', qty: 2 },
    done: 'Žućo opet ima večeru, a u potoku ima prijatelja koji mu uvijek odmahne.',
  },
  {
    id: 'bs_biser', region: 'basne', title: 'Zrno koje se ne jede', giver: 'bs_kreso',
    intro: ['Ku-ku-ri-ku i jao! Kopam ja za doručak i nađem zrno. Bijelo, okruglo, sjajno. Kljucnem, a ono TVRDO!', 'Kažu da je to biser i da vrijedi čitavo dvorište. Ali meni kruli u trbuhu, a biser ne krulji natrag.', 'Od ljutnje sam ga opet zakopao. Iskopaj ga i nađi nekoga kome treba više nego meni. Ja bih samo malo žita.'],
    text: 'Iskopaj Krešin biser, nađi kome treba i donesi mu za njega žito.',
    steps: [
      { type: 'dig', title: 'Iskopaj biser u dvorištu', count: 1, how: 'Stani na smeđi krug iza Krešina kokošinjca i pritisni [E] da kopaš.', spots: [{ x: 66, z: 38, label: 'zrno bisera' }] },
      { type: 'talk', title: 'Odnesi biser lončarici Dari', npc: 'bs_dara', option: 'Zamijenimo se!', how: 'Dara je u lončarnici na sjeveroistoku. Od Kola basni idi stazom na sjever, pa desno. Pritisni [E].',
        lines: { bs_dara: ['Pa to je baš ono što tražim! Pravim pticu, a nema oko.', 'Krešo bi žito? Imam punu vreću, a ja glinu ne kuham s brašnom. Evo je, uz peć!', 'Vidiš, nitko nije prevaren. Njemu žito, meni biser, a tebi šetnja.'] } },
      { type: 'dostava', title: 'Odnesi vreću žita dok se ne rasipa', label: 'vreća žita', icon: '🌾', od: { x: 43.5, z: -38 }, do: { x: 55, z: 38.6 }, r: 3, vrijeme: 18,
        propalo: 'Vreća ima rupu i sve se rasulo!', how: 'Vreća stoji ispred lončarnice. Uzmi je ([E]) i trči ([Shift]) na jug do Kopunova dvorišta. Vreća ima malu rupu, pa ne stani!' },
      { type: 'talk', title: 'Razgovaraj s Krešom', npc: 'bs_kreso', how: 'Krešo je usred svog dvorišta na jugoistoku. Pritisni [E].',
        lines: { bs_kreso: ['ŽITO! Ku-ku-ri-KU! Najljepši dragulji na svijetu, i to cijela vreća!', 'A Dara je sretna s onom mojom bijelom tvrdom mrvicom? Čudan svijet.', 'Znači, stvar vrijedi onoliko koliko nekome treba. To ću sutra kukurikati.'] } },
    ],
    reward: { bones: 280, xp: 320, treat: 'kolacic', qty: 2 },
    done: 'Krešo ima doručak do proljeća, a Darina ptica ima oko od bisera.',
  },
  {
    id: 'bs_kost', region: 'basne', title: 'Kurjak koji je zašutio', giver: 'bs_zora',
    intro: ['Čuješ li? Ne čuješ. To je ono što me brine. Kurjak Sivko nije zavijao već tri noći.', 'Vidjela sam ga izdaleka. Drži šapu na grlu i ne jede. Mislim da mu je zapela kost.', 'Moj kljun bi je dohvatio, ali kad priđem, on skoči. Smiri ga ti, pa ću ja obaviti ostalo.'],
    text: 'Kurjaku je zapela kost u grlu. Naberi kamilicu, smiri ga da Zora pomogne i nauči ga jednu važnu riječ.',
    steps: [
      { type: 'spots', title: 'Naberi kamilicu za mirno grlo', count: 3, how: 'Kamilica raste uz stazu između Ždralove bare i Kurjakove stijene. Kod žutih krugova pritisni [E].',
        spots: [{ x: -60, z: -36, label: 'kamilica' }, { x: -69, z: -31, label: 'kamilica' }, { x: -60, z: -24, label: 'kamilica' }] },
      { type: 'izbor', title: 'Smiri kurjaka Sivka', npc: 'bs_kurjak', setFlag: 'bs_kost_van', how: 'Sivko je na Kurjakovoj stijeni na zapadu. Priđi mu polako i razgovaraj ([E]).',
        lines: ['Mmmf! Mmmf-mmmf. (Kurjak drži šapu na grlu i uzmiče.)', 'Boji se. Kako ćeš mu pomoći?'],
        opcije: [
          { label: 'Zalajat ću da se ne miče', krivo: 'Sivko je skočio još korak natrag. Kad se netko boji, vika ne pomaže.' },
          { label: 'Reći ću mu što ćemo raditi', tocno: true, odgovor: ['(Prvo malo kamilice. Onda zineš. Zora broji do tri. Sivko kimne i zine.)', 'Jedan, dva… HOP! Kost je vani! AUUUU! Joj, kako sam se uželio svog glasa!'] },
          { label: 'Brzo ću povući kost', krivo: 'Bez pitanja? Sivko je stisnuo zube. Nitko ne voli iznenađenja u grlu.' },
        ] },
      { type: 'izbor', title: 'Nauči Sivka što se kaže', npc: 'bs_kurjak', how: 'Razgovaraj sa Sivkom još jednom ([E]).',
        lines: ['Zora mi je stavila cijelu glavu među zube. I nije se bojala.', 'Moj djed bi rekao: „Budi sretna što te nisam pojeo.” Što ću ja reći?'],
        opcije: [
          { label: 'Isto što i djed', krivo: 'Hm. Zamislio sam da to netko kaže meni. Nije bilo lijepo.' },
          { label: 'Ništa, neka sama shvati', krivo: 'Ali kako će znati? Meni nitko ne čita misli, pa ni ja drugima.' },
          { label: 'Hvala', tocno: true, odgovor: ['Hva… hvaaa… HVALAAAUUU!', 'Uh. Kratka riječ, a skroz me zagrijala. Reci joj da ću sutra doći i reći još jednom.'] },
        ] },
      { type: 'talk', title: 'Javi Zori da je Sivko dobro', npc: 'bs_zora', how: 'Zora stoji uz Ždralovu baru na sjeverozapadu. Pritisni [E].' },
    ],
    reward: { bones: 300, xp: 340, treat: 'suseno', qty: 2 },
    done: 'Kurjak opet zavija, a na kraju svake pjesme doda jedno dugačko „hvalaaauuu”.',
  },
  {
    id: 'bs_mreze', region: 'basne', title: 'Lastavica ima pravo', giver: 'bs_lasta',
    intro: ['Vidiš ovaj plavi lan? Od njega se prede konac, od konca se pletu mreže. A mreže hvataju ptice!', 'Govorila sam to svima još kad je lan bio malen. Smijali su se. Sad su mreže tu, razapete oko polja.', 'Reci kosu i vrapcu, tebi će vjerovati. I odveži mreže prije nego što netko zapne!'],
    text: 'Upozori ptice, odveži četiri mreže oko polja lana i nagovori ptičara da ptice pusti na miru.',
    steps: [
      { type: 'talkMany', title: 'Upozori kosa i vrapca', targets: ['bs_kos', 'bs_vrabac'], count: 2, how: 'Kos Crnko sjedi na sjevernom, a vrabac Živko na istočnom rubu polja lana. Kod svakog pritisni [E].',
        lines: { bs_kos: ['Mreže? Zato mi stalno netko zviždi iz grma! I zna samo prvi dio pjesme.', 'Lijepa pjesma nije uvijek lijep poziv. Zapamtit ću.'], bs_vrabac: ['Živ! Znači, Lasta je imala PRAVO? To je dvanaesta novost danas i prva točna!', 'Zovem svih četrdeset, idemo na visoku granu!'] } },
      { type: 'spots', title: 'Odveži četiri mreže', count: 4, setFlag: 'bs_mreze_van', how: 'Mreže su razapete na motkama oko polja lana. Kod svakog žutog kruga pritisni [E].',
        spots: BS_MREZE.map((m) => ({ x: m.x, z: m.z, label: 'mreža' })) },
      { type: 'izbor', title: 'Nagovori ptičara Grgu', npc: 'bs_pticar', setFlag: 'bs_foto', how: 'Grga stoji na južnom rubu polja lana. Razgovaraj s njim ([E]).',
        lines: ['Tko mi je odvezao mreže?! …Pas? Slušaj, ja ptice ne diram. Samo volim kako pjevaju.', 'Doma mi je tiho. Mislio sam, ako ih stavim u krletku, bit će veselije.'],
        opcije: [
          { label: 'Uzmi samo jednu', krivo: 'Jednu sam već imao. Nije htjela pjevati. Samo je gledala kroz prozor…' },
          { label: 'Stavi hranilicu na prozor, doći će same', tocno: true, odgovor: ['Same? Zato što žele, a ne zato što moraju? Na to nisam mislio.', 'Od mreža ću isplesti ljuljačku, a ptice ću slikati. Imam negdje stari fotoaparat!'] },
          { label: 'Kupi glasniji sat', krivo: 'Imam sat s kukavicom. Zakasni svaki dan. Nije to isto.' },
        ] },
      { type: 'talk', title: 'Reci Lasti da su ptice sigurne', npc: 'bs_lasta', how: 'Lasta sjedi na stupu na zapadnom rubu polja lana. Pritisni [E].' },
    ],
    reward: { bones: 300, xp: 340, treat: 'zvjezdica', qty: 1 },
    done: 'Mreža više nema, a na Grginu prozoru svako jutro pjeva netko drugi.',
  },
  {
    id: 'bs_ptica', region: 'basne', title: 'Ptica koja čeka vjetar', giver: 'bs_dara', require: { quest: 'bs_biser' },
    intro: ['Oko od bisera je tu, sad mi treba sve ostalo! Pravim glinenu pticu, zviždaljku. Kad u nju puhneš, zapjeva.', 'Moja baka je takve pravila za svako dijete u selu. Ja ovu pravim za cijelu dolinu.', 'Trebam tri grumena gline i tri boje iz cvijeća: plavu, crvenu i žutu. Hoćeš li mi biti {šegrt|šegrtica}?'],
    text: 'Pomozi Dari napraviti glinenu pticu zviždaljku i odnesi je na Vjetrovito brdo da je vjetar nauči pjevati.',
    steps: [
      { type: 'dig', title: 'Iskopaj glinu uz potok', count: 3, how: 'Glina je na istočnoj obali potoka, zapadno od Gaja koji hoda. Stani na smeđe krugove i pritisni [E].',
        spots: [{ x: -23, z: -60, label: 'grumen gline' }, { x: -20, z: -34, label: 'grumen gline' }, { x: -19, z: -24, label: 'grumen gline' }] },
      { type: 'spots', title: 'Skupi tri boje iz cvijeća', count: 3, how: 'Plavi lan je na polju lana, crveni mak sjeverno od Kola basni, a žuti maslačak uz stazu prema lončarnici. Pritisni [E].',
        spots: [{ x: 58, z: 3, label: 'plavi lan' }, { x: 12, z: -8, label: 'crveni mak' }, { x: 26, z: -36, label: 'žuti maslačak' }] },
      { type: 'dostava', title: 'Odnesi pticu na Vjetrovito brdo dok puše', label: 'glinena ptica', icon: '🐦', od: { x: 40.2, z: -40 }, do: { x: 80, z: -76 }, r: 3, vrijeme: 14, setFlag: 'bs_ptica_gore',
        propalo: 'Vjetar je stao! Pričekaj novi nalet.', how: 'Ptica je pečena i čeka ispred lončarnice. Uzmi je ([E]) i trči ([Shift]) stazom na vrh Vjetrovitog brda na sjeveroistoku.' },
      { type: 'izbor', title: 'Reci Dari o čemu ptica pjeva', npc: 'bs_dara', how: 'Vrati se Dari u lončarnicu, južno od brda, i razgovaraj ([E]).',
        lines: ['Čujem je odavde! Fiju-fiju! A bila je blato u mom dvorištu.', 'Ti si {bio|bila} uz nju kad je prvi put zapjevala. O čemu pjeva?'],
        opcije: [
          { label: 'O šumi i dalekim putovima', setFlag: 'izb_ptica_put', odgovor: ['Naravno. Ima krila koja ne lete, pa leti pjesmom.', 'Naslikat ću joj oblak na leđa.'], nagrada: { xp: 70 } },
          { label: 'O rukama koje su je napravile', setFlag: 'izb_ptica_ruke', odgovor: ['Ma daj… Sad mi je nešto upalo u oko. Vjerojatno glina.', 'Idem je pokazati baki. Neka i ona čuje.'], nagrada: { xp: 70 } },
          { label: 'O tome da je gladna', setFlag: 'izb_ptica_glad', odgovor: ['Ha! Ti si pravi pas. Onda ću joj uz noge staviti i glineno zrno.', 'Krešo će biti ljubomoran.'], nagrada: { bones: 70 } },
        ] },
    ],
    reward: { bones: 340, xp: 400, treat: 'medenjak', qty: 2 },
    done: 'Na Vjetrovitom brdu stoji glinena ptica. Kad god zapuše vjetar, dolina dobije novu pjesmu.',
  },
  {
    id: 'bs_drvece', region: 'basne', title: 'Tri drveta na izletu', giver: 'bs_stipe',
    intro: ['Brojim ja drveće. Jučer sto dvadeset i tri. Danas sto dvadeset. A nigdje ni pile ni sjekire!', 'Pogledaj zemlju. To nisu rupe, to su STOPE. Drveće mi je otišlo!', 'Pođi za tragom i pitaj ih zašto. Ali pristojno. Tko se jednom iščupa da ode, taj ima dobar razlog.'],
    text: 'Tri su drveta noću otišla iz gaja. Prati trag korijena, pitaj svako zašto i odluči s lugarom gdje će rasti.',
    steps: [
      { type: 'trail', title: 'Prati trag korijena', label: 'trag korijena', count: 5, how: 'Trag kreće iz Gaja koji hoda i ide stazom na jug, prema Kolu basni. Hodaj po svjetlećim tragovima.',
        points: [{ x: 1, z: -48 }, { x: 5, z: -36 }, { x: 2, z: -22 }, { x: 10, z: -4 }, { x: 14, z: 8 }] },
      { type: 'talkMany', title: 'Pitaj tri drveta zašto su otišla', targets: ['bs_jasen', 'bs_breza', 'bs_vrba'], count: 3, how: 'Jasen je kraj staze prema polju lana, breza ispred škole u Davoru, a vrba uz potok južno od brvna. Kod svakog pritisni [E].',
        lines: {
          bs_jasen: ['Vrapci s polja nemaju gdje spavati. Mreže, motke, a nijedna grana!', 'Imam ih trideset i dvije. Bilo bi sebično držati ih samo za sebe.'],
          bs_breza: ['Djeca uče vani, a sunce peče. Učiteljica Mara drži knjigu na glavi.', 'Pa sam im došla napraviti hlad. Usput sam naučila slovo Š. Kao šuma!'],
          bs_vrba: ['Cijeli život slušam o potoku od kiše. Kiša puno priča.', 'Htjela sam ga jednom vidjeti. I znaš što? Ljepši je nego što je rekla.'],
        } },
      { type: 'izbor', title: 'Odluči s lugarom gdje će rasti', npc: 'bs_stipe', how: 'Stipe je u Gaju koji hoda na sjeveru. Razgovaraj ([E]) i odluči.',
        lines: ['Hlad za djecu, grane za vrapce, a vrba je htjela vidjeti potok… A ja sam mislio da su mi drveće ukrali.', 'Što ću sad napisati u popis?'],
        opcije: [
          { label: 'Neka ostanu ondje gdje trebaju', setFlag: 'izb_drvece_ostaje', odgovor: ['Pišem: „Tri drveta, na poslu.” Tako.', 'A ovdje ću posaditi tri mlada. Neka i ona imaju odakle otići.'], nagrada: { xp: 80 } },
          { label: 'Neka dođu doma i pričaju što su vidjela', setFlag: 'bs_drvece_doma', odgovor: ['Pišem: „Tri drveta, vratila se s izleta.” Šuma već šušti od pitanja!', 'A za školu ću napraviti sjenicu, a za vrapce kućice. Obećajem.'], nagrada: { bones: 80 } },
        ] },
    ],
    reward: { bones: 320, xp: 360, treat: 'medenjak', qty: 2 },
    done: 'Lugar Stipe otad drveće ne samo broji nego ga ujutro i pita kako je.',
  },
  {
    id: 'bs_vecer', region: 'basne', title: 'Večer basni', giver: 'bs_tena', require: { allQuests: ['bs_zdenac', 'bs_slika', 'bs_biser', 'bs_kost', 'bs_mreze', 'bs_ptica', 'bs_drvece'] },
    intro: ['Zdenac žubori, kurjak zahvaljuje, a s brda pjeva glinena ptica. Znaš što to znači? Predstava!', 'U Kolu basni, na sredini doline. Kameni likovi su već tu, svaki za jednu priču koju si {raspetljao|raspetljala}.', 'Pozovi goste, a ja donosim fenjere. I pitanja! Bez pitanja nema basne.'],
    text: 'Pozovi goste na Večer basni, odgovori na Tenina pitanja i odaberi koju će basnu prvu odigrati.',
    steps: [
      { type: 'talkMany', title: 'Pozovi goste na Večer basni', targets: ['bs_mara', 'bs_satir', 'bs_kurjak'], count: 3, how: 'Učiteljica Mara je pred školom u Davoru, Satir u gaju na zapadu, a kurjak Sivko na svojoj stijeni. Kod svakog pritisni [E].',
        lines: {
          bs_mara: ['Predstava! Djeca će biti drveće. Samo da poslije ne odu nekamo.'],
          bs_satir: ['Dolazim ja, i rogove češljam! / Al\' da znate: hoću prvu klupu!'],
          bs_kurjak: ['Mene netko zove na zabavu? Mene? Hvala! …Vidiš, sad mi izlazi samo od sebe.'],
        } },
      { type: 'riddle', title: 'Odgovori na pitanja iz basni', count: 4, setFlag: 'bs_predstava', how: 'Vrati se Teni kod bibliobusa i odgovaraj ([E]). Sjeti se što su životinje naučile.',
        riddles: [
          { q: 'Zašto je Žućo ostao bez kobasice?', options: ['Pojela ju je riba', 'Htio je i onu iz vode', 'Bila je prevruća'], answer: 1, hint: 'Gledao je u potok kao u ogledalo.' },
          { q: 'Zašto je Krešo dao biser za žito?', options: ['Žito mu je više trebalo', 'Biser je bio lažan', 'Nije volio bijelu boju'], answer: 0, hint: 'Krulilo mu je u trbuhu.' },
          { q: 'Tko je prvi upozoravao na mreže?', options: ['Kurjak', 'Vrba', 'Lastavica'], answer: 2, hint: 'Vidi sve iz zraka, a nitko je nije slušao.' },
          { q: 'Tko je u Davoru napisao „Satira”?', options: ['Lončarica Dara', 'Matija Antun Relković', 'Kopun Krešo'], answer: 1, hint: 'Pisac rođen 1732. godine.' },
        ] },
      { type: 'izbor', title: 'Odaberi prvu basnu', npc: 'bs_tena', how: 'Razgovaraj s Tenom još jednom ([E]) i odaberi.',
        lines: ['Fenjeri gore, svi sjede. Žućo je već pojeo svoju ulaznicu.', 'Koju basnu igramo prvu?'],
        opcije: [
          { label: '„Pas i njegova slika”', setFlag: 'izb_basna_pas', odgovor: ['Žućo glumi psa, a Žućo glumi i sliku. Kaže da mu je to uloga života!', 'A ovo je za tebe: glineno pero s Darine peći. Tko ga nosi, tome priče same dođu.'], nagrada: { xp: 80 } },
          { label: '„Kurjak i ždral”', setFlag: 'izb_basna_kurjak', odgovor: ['Sivko je na kraju rekao „hvala” sedam puta. U knjizi ga nema nijednom, ali nitko se nije bunio.', 'A ovo je za tebe: glineno pero s Darine peći. Tko ga nosi, tome priče same dođu.'], nagrada: { xp: 80 } },
          { label: 'Novu, o psu koji je pomogao svima', setFlag: 'izb_basna_nova', odgovor: ['Tu još nitko nije napisao! Zato svi gledaju u tebe. Samo se nakloni, ide ti odlično.', 'A ovo je za tebe: glineno pero s Darine peći. Tko ga nosi, tome priče same dođu.'], nagrada: { xp: 80 } },
        ] },
    ],
    reward: { bones: 500, xp: 600, item: 'charm_pero', treat: 'buhtla', qty: 3 },
    done: 'Kolo basni svijetli, a dolina ima novu priču: onu o psu koji je slušao sve ostale.',
  },
];

// koji kameni lik u Kolu basni pripada kojem questu (redom u krugu)
export const BS_KIPOVI = [
  ['bs_zdenac', 'ZDENAC'], ['bs_slika', 'PAS I SLIKA'], ['bs_biser', 'KOPUN I BISER'], ['bs_kost', 'KURJAK I ŽDRAL'],
  ['bs_mreze', 'LASTAVICA'], ['bs_ptica', 'GLINENA PTICA'], ['bs_drvece', 'TRI DRVETA'],
].map(([quest, natpis], i) => {
  const a = -2.62 + i * 0.6; // otvor kola je prema jugu, prema Davoru
  return { quest, natpis, x: BS.kolo.x + Math.cos(a) * 9, z: BS.kolo.z + Math.sin(a) * 9, ry: Math.PI / 2 - a + Math.PI };
});

export const BS_ITEMS = {
  charm_pero: { id: 'charm_pero', slot: 'charm', rarity: 'epic', name: 'Glineno pero', icon: '🪶', desc: 'Pamet +2. Više XP-a (+8%). Dar s Večeri basni u Dolini basni.', attrs: { pamet: 2 }, stats: { xp: 1.08 } },
};

export const BS_ACHIEVEMENTS = [
  { id: 'basne_gost', icon: '🚌', name: 'Putnik bibliobusa', desc: 'Stigni bibliobusom u Dolinu basni.' },
  { id: 'basne_sve', icon: '🦊', name: 'Poznavatelj doline', desc: 'Otkrij sva mjesta u Dolini basni.' },
  { id: 'basne_vecer', icon: '🎭', name: 'Gost Večeri basni', desc: 'Raspetljaj sve basne i priredi predstavu.' },
];

export const BS_REGION_INFO = { name: 'Dolina basni', short: 'Dolina basni', loc: 'Dolini basni', icon: '🦊', kamo: 'Dolinu basni', lockHint: 'Tena kraj Ivanina vrta u Brodu vozi onamo bibliobusom.' };

export const BS_FAST_TRAVEL = [
  { id: 'bs_bus', region: 'basne', zone: 'bs_bus', name: 'Stanica bibliobusa', icon: '🚌', x: 23, z: 65.6, ry: -Math.PI / 2 },
  { id: 'bs_kolo', region: 'basne', zone: 'bs_kolo', name: 'Kolo basni', icon: '🗿', x: 6.5, z: 21, ry: Math.PI },
  { id: 'bs_loncarnica', region: 'basne', zone: 'bs_loncarnica', name: 'Darina lončarnica', icon: '🏺', x: 41, z: -43, ry: -Math.PI / 2 },
];

export const BS_PAMTI = {
  bs_zuco: [['izb_kob_pola', 'Čuvam ti pola svake kobasice. U mislima. Prave pojedem.'], ['izb_kob_tvoja', 'Onu kobasicu sam pojeo u tvoju čast. Pas iz vode kaže da je bila fina.']],
  bs_dara: [['izb_ptica_put', 'Oblak na ptičinim leđima već se malo oguljio. Kaže da je od putovanja.'], ['izb_ptica_ruke', 'Svaki put kad ptica zapjeva, pogledam svoje ruke. Ti si {kriv|kriva}!'], ['izb_ptica_glad', 'Glineno zrno je još tu. Krešo ga je triput provjerio.']],
  bs_stipe: [['izb_drvece_ostaje', 'Tri mlada stabla su se primila. Već gledaju prema stazi…'], ['bs_drvece_doma', 'Jasen svaku večer priča o vrapcima. Cijeli gaj zna napamet.']],
  bs_mara: [['izb_drvece_ostaje', 'Breza je i dalje pred školom. Ima najbolju ocjenu iz mirovanja.']],
};
