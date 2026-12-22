// Gajna: zone (otkrića), likovi, sporedni questovi, kosti i ploče. Ne uvozi content.js.
// Stvarno mjesto: zaštićeni poplavni pašnjak uz Savu kod Oprisavaca, istočno od Broda.
import { GJ } from './krajevi-teren.js';

export const GJ_SPAWN = { x: -84, z: 70, ry: Math.PI };
export const GJ_SKELA_POLOJ = { x: 78, z: 64 }; // gdje na Poloju čeka skela
export const GJ_POVRATAK_POLOJ = { x: 76, z: 60, ry: Math.PI };

export const GJ_ZONES = [
  { id: 'gj_skela', name: 'Skela na Savi', rect: [-100, 62, -66, 96], color: '#5f8f9a',
    fact: 'Skela je splav za prijevoz preko rijeke. Prije mostova skelom su se vozili ljudi, kola i stoka.' },
  { id: 'gj_salas', name: 'Pastirski stan', rect: [-74, 20, -34, 60], color: '#b08a5a',
    fact: 'Gajna je zaštićena od 1990. godine. O njoj brine Brodsko ekološko društvo zajedno s ljudima koji ovdje drže stoku.' },
  { id: 'gj_stado', name: 'Pašnjak podolaca', rect: [-20, 26, 28, 68], color: '#8fb257',
    fact: 'Slavonski podolac je staro sivo govedo dugih rogova. Nekad je vuklo plug i kola, a danas ga ima vrlo malo.' },
  { id: 'gj_konji', name: 'Livada posavaca', rect: [44, 28, 90, 60], color: '#9aba5c',
    fact: 'Hrvatski posavac je miran i snažan konj iz Posavine. Bez problema pase i u plitkoj vodi.' },
  { id: 'gj_cardak', name: 'Čardak', rect: [-4, -10, 24, 18], color: '#8a7a5c',
    fact: 'Na Gajni stoji drvena promatračnica koju zovu Čardak. S nje se vidi cijeli pašnjak, a ptice te ne primijete.' },
  { id: 'gj_velika', name: 'Velika bara', rect: [-52, -48, -4, -16], color: '#4f8f9a',
    fact: 'Kad Sava poplavi, voda ostane u udubinama pašnjaka. Tako nastaju bare pune žaba, riba i ptica.' },
  { id: 'gj_zabnjak', name: 'Žabnjak i Otok čaplji', rect: [28, -38, 68, -6], color: '#4f8f7a',
    fact: 'Žabe dišu i kroz kožu, pa im treba čista voda. Gdje se žabe glasaju, voda je zdrava.' },
  { id: 'gj_mrijest', name: 'Riblje mrijestilište', rect: [76, -18, 110, 22], color: '#3f7f8f',
    fact: 'Ribe u poplavljenu travu polažu jaja. Mladim ribama ondje je toplo i ima puno hrane.' },
  { id: 'gj_hrastik', name: 'Hrastik crnih svinja', rect: [-112, -30, -68, 12], color: '#5f7a3c',
    fact: 'Crna slavonska svinja nastala je u 19. stoljeću. Voli hrastov žir i život na otvorenom.' },
  { id: 'gj_ustava', name: 'Ustava na kanalu', rect: [-70, -76, -50, -56], color: '#8a8f94',
    fact: 'Ustava je pregrada s vratima za vodu. Kad se podigne, voda s Dilja teče kanalom prema barama.' },
  { id: 'gj_nasip', name: 'Savski nasip', rect: [-116, -92, 116, -77], color: '#9a8a5a',
    fact: 'Nasip čuva sela od poplave. Gajna je s vanjske strane nasipa, pa je rijeka smije poplaviti.' },
  { id: 'gj_sjenica', name: 'Ptičja sjenica', rect: [66, -64, 94, -42], color: '#7a6a4a',
    fact: 'Rode svake zime odlete u Afriku, a u proljeće se često vrate u isto gnijezdo.' },
  { id: 'gj_ladja', name: 'Nasukana lađa', rect: [72, 62, 108, 86], color: '#7a5a3c',
    fact: 'Savom su nekad plovile drvene lađe pune žita. Uz struju su ih vukli konji i ljudi s obale.' },
  { id: 'gajna', name: 'Gajna', rect: [-200, -200, 200, 200], color: '#6f9a45' },
];

export const GJ_BONES = [
  [-92, 60], [-72, 56], [-34, 52], [-24, 30], [-8, 62], [18, 40], [30, 58], [50, 60], [78, 38], [96, 40], [102, 60],
  [24, -4], [-10, -8], [-50, 4], [-66, -30], [-100, 20], [-104, -36], [-40, -62], [-24, -84], [30, -84], [86, -84], [30, -62],
  [100, -30], [70, 0],
];

export const GJ_PLOCE = [
  { id: 'gj_p1', x: -76, z: 66, ry: 0.5, natpis: ['GAJNA', 'pročitaj [E]'],
    tekst: ['Dobro došli na Gajnu, poplavni pašnjak između Save i nasipa.', 'Ovdje nitko ne kosi travu strojem. To rade krave, konji, ovce i svinje, već stotinama godina.'] },
  { id: 'gj_p2', x: 12, z: -44, ry: 0, natpis: ['TKO ŽIVI U BARI?', 'pročitaj [E]'],
    tekst: ['U bari žive žabe, vodenjaci, vretenca, barske kornjače i mlade ribe.', 'Ako bara presuši, svi oni moraju dalje. Zato je voda ovdje najvažnija.'] },
  { id: 'gj_p3', x: 44, z: 34, ry: -0.6, natpis: ['KAKO PRIĆI KONJU', 'pročitaj [E]'],
    tekst: ['Konju se prilazi sa strane i polako, nikad ravno odostraga, jer te tamo ne vidi.', 'I ne laje se! Osim ako te konj prvi pozdravi.'] },
];

// kotači na ustavi (pravi red: crveni, bijeli, plavi)
export const GJ_KOTACI = [{ x: -64.2, z: -62.4, boja: 0xd0402f }, { x: -60, z: -62.4, boja: 0xf4f0e6 }, { x: -55.8, z: -62.4, boja: 0x2f6fc0 }];
export const GJ_GNIJEZDO = { x: -42, z: 34 };

export const GARO_DOG = {
  id: 'garo', name: 'Garo',
  colors: { coat: 0x26241f, light: 0x4a443c, dark: 0x141210, ear: 0x1c1916, eye: 0x5a3a1c, nose: 0x0e0c0a },
  look: { pattern: 'patch', ears: 'erect', tail: 'curl', fluff: 1.15, size: 0.8 },
};

export const GJ_NPCS = [
  {
    id: 'gj_blaz_poloj', name: 'Skelar Blaž', role: 'vozi skelom na Gajnu', kind: 'human', emoji: '⛴️',
    x: 78, z: 64, ry: Math.PI + 0.4, region: 'poloj', travel: 'gajna', travelFlag: 'gajna_otvorena', krajevi: true, quest: 'kn_skela',
    look: { shirt: 0x3f6f8a, pants: 0x3a3833, skin: 0xc99064, hair: 0x8a8580, hat: 0x2f4a5a },
    idle: ['Skela ide sporo. Tko se žuri, neka pliva.', 'Nizvodno je Gajna. Trava do koljena, a rode hodaju kao da je njihovo.'],
    busy: ['Polako. Skela se ne popravlja vikanjem.'],
    thanks: ['Skela opet plovi! Kad god hoćeš na Gajnu, samo reci.'],
  },
  {
    id: 'gj_blaz', name: 'Skelar Blaž', role: 'vozi natrag na Poloj', kind: 'human', emoji: '⛴️',
    x: -78.5, z: 75, ry: -2.2, region: 'gajna', travel: 'poloj', krajevi: true, quest: 'gj_zvono',
    look: { shirt: 0x3f6f8a, pants: 0x3a3833, skin: 0xc99064, hair: 0x8a8580, hat: 0x2f4a5a },
    idle: ['Sava danas mirno teče. Sutra tko zna.', 'Moj pradjed je bio skelar. I njegov pas također.'],
    busy: ['Lađa je na istočnom kraju obale. Ne možeš je promašiti, veća je od moje skele.'],
    thanks: ['Dobar posao. Rijeka ništa ne zaboravi, a ni ja.'],
  },
  {
    id: 'gj_jagoda', name: 'Čuvarica Jagoda', role: 'brine o Gajni', kind: 'human', emoji: '🌾',
    x: -48, z: 40, ry: 0.6, region: 'gajna', quest: 'kn_gajna',
    look: { shirt: 0x4f7a3a, pants: 0x5a4a32, skin: 0xe0b48c, hair: 0x7a4a2a, hat: 0xd9b36a },
    idle: ['Pašnjak bez stoke zaraste u šikaru. Krave su ovdje glavni čuvari prirode.', 'Kad čuješ žabe, znaš da je sve u redu.'],
    busy: ['Mato je kod stada, a Ljubo u hrastiku. Pitaj obojicu.'],
    thanks: ['Čuješ li žabe? To je najljepše hvala na svijetu.'],
  },
  {
    id: 'gj_mato', name: 'Pastir Mato', role: 'čuva podolce', kind: 'human', emoji: '🐂',
    x: -12, z: 44, ry: 1.2, region: 'gajna', quest: 'gj_sarulja',
    look: { shirt: 0xe8dcc0, pants: 0x4a3a2a, skin: 0xc99064, hair: 0x3a2a1e, hat: 0x6b4a2a },
    idle: ['Podolac ima rogove kao kormilo bicikla, a dušu kao janje.', 'Prebrojim krave ujutro, prebrojim ih navečer. Između spavam.'],
    busy: ['Zvono se ne može sakriti od psa. Samo prati trag.'],
    thanks: ['Čuješ? Klinc, klanc. Sad opet svi znaju gdje je Šarulja.'],
  },
  {
    id: 'gj_tunjo', name: 'Konjar Tunjo', role: 'čuva posavce', kind: 'human', emoji: '🐎',
    x: 54, z: 40, ry: 0.8, region: 'gajna',
    look: { shirt: 0x8a3f3a, pants: 0x3a3833, skin: 0xd8a179, hair: 0x2a1e18, hat: 0x3a2a1e },
    idle: ['Posavac se ne uplaši ni groma. Samo digne glavu i dalje žvače.', 'Rea s Ramarina zna doći po savjet. I ja po njezin.'],
    busy: ['Konji su na livadi. Priđi im sa strane, polako.'],
  },
  {
    id: 'gj_ljubo', name: 'Svinjar Ljubo', role: 'čuva crne svinje', kind: 'human', emoji: '🐖',
    x: -82, z: 5, ry: 0.8, region: 'gajna', quest: 'gj_zir',
    look: { shirt: 0x6b5a3a, pants: 0x3a3428, skin: 0xd8a179, hair: 0x5a3a24, hat: 0x4a5a32 },
    idle: ['Svinja je pametnija od pola ljudi koje znam. Nemoj im reći.', 'Garo je ovčar, ali ovaca nemamo. Pa čuva svinje i pravi se da su ovce.'],
    busy: ['Žir je pod lišćem. Bez dobrog nosa ga nema.'],
    thanks: ['Slušaj to zadovoljno roktanje! Najljepša glazba.'],
  },
  {
    id: 'gj_garo', name: 'Garo', role: 'hrvatski ovčar', kind: 'dog', emoji: '🐕', dogDef: GARO_DOG,
    x: -78, z: -2, ry: 0.4, region: 'gajna',
    idle: ['Vau! Brojim svinje. Dvanaest. Ili ista svinja dvanaest puta.', 'Vau. Ti si iz grada? Ovdje je trava mekša.'],
  },
  {
    id: 'gj_nera', name: 'Ornitologinja Nera', role: 'broji ptice', kind: 'human', emoji: '🔭',
    x: 74, z: -46.5, ry: 0.4, region: 'gajna', quest: 'gj_ptice',
    look: { shirt: 0x5f7a5a, pants: 0x4a4a3a, skin: 0xe0b48c, hair: 0x2a1e18, hat: 0x7a8a5a },
    idle: ['Psst. Čaplja može stajati bez pokreta pola sata. Možeš li ti?', 'Žličarka ima kljun kao kuhača. Kuha juhu od bare.'],
    busy: ['Ne trči kroz vodu, ptice to ne vole. Polako i tiho.'],
    thanks: ['Sve zapisano! Ovo je najbolji popis ptica ove godine.'],
  },
];

export const GJ_QUESTS = [
  {
    id: 'gj_ptice', region: 'gajna', title: 'Popis ptica', giver: 'gj_nera', require: { quest: 'kn_gajna' },
    intro: ['Voda se vratila, a s njom i ptice! Moram ih sve popisati, ali kad se ja približim, one odlete.', 'Psa se ne boje, pogotovo ako hoda polako. Priđi peterim pticama i dobro ih pogledaj.', 'Jedna je na Otoku čaplji. Do nje moraš plivati.'],
    lockedLines: ['Bez vode nema ptica. Evo, stranica mi je prazna već tri tjedna.', 'Čuvarica Jagoda traži nekoga tko će otkriti zašto bare presušuju.'],
    text: 'Nera popisuje ptice koje su se vratile na bare. Priđi peterim pticama, pa odgovori na pitanja.',
    steps: [
      { type: 'spots', title: 'Priđi pticama na barama', count: 5,
        how: 'Dvije ptice su uz Veliku baru, jedna na Otoku čaplji (doplivaj), dvije uz mrijestilište na istoku. Priđi i pritisni [E].',
        spots: [{ x: -44, z: -18, label: 'roda' }, { x: -8, z: -43, label: 'bijela čaplja' }, { x: 46, z: -22, label: 'siva čaplja' }, { x: 74, z: 8, label: 'žličarka' }, { x: 94, z: 26, label: 'divlja patka' }] },
      { type: 'riddle', title: 'Pomozi Neri dovršiti popis', count: 3, how: 'Vrati se Neri u Ptičju sjenicu na sjeveroistoku i odgovori na pitanja ([E]).',
        riddles: [
          { q: 'Kamo rode odlete na zimu?', options: ['U Afriku', 'Na Papuk', 'U podrum'], answer: 0, hint: 'Tamo gdje je i zimi toplo.' },
          { q: 'Koja ptica ima kljun kao kuhača?', options: ['Žličarka', 'Djetlić', 'Vrabac'], answer: 0, hint: 'Ime joj počinje kao žlica.' },
          { q: 'Zašto su bare važne za ptice?', options: ['U njima nađu hranu', 'U njima se vide kao u zrcalu', 'Jer su duboke kao more'], answer: 0, hint: 'Što živi u bari? Žabe, ribe, kukci…' },
        ] },
    ],
    reward: { bones: 320, xp: 340, treat: 'riblja', qty: 2 },
    done: 'Nerin popis je pun, a na zadnjem retku piše: „i jedan jako tih pas”.',
  },
  {
    id: 'gj_zir', region: 'gajna', title: 'Žir za crne svinje', giver: 'gj_ljubo',
    intro: ['Moje crne svinje obožavaju žir, ali vjetar ga je zatrpao lišćem.', 'One bi ga našle same, ali su danas lijene. Ti imaš nos, i valjda nisi {lijen|lijena}?', 'Nanjuši četiri hrpe žira po hrastiku, pa javi Gari da može dovesti stado.'],
    text: 'Nanjuši četiri hrpe žira u hrastiku i javi psu Gari da dovede svinje.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši hrpe žira', count: 4, how: 'Hodaj po hrastiku i pritisni [F]. Kad se pojave plavi krugovi, priđi i pritisni [E].',
        spots: [{ x: -98, z: 2 }, { x: -101, z: -14 }, { x: -88, z: -24 }, { x: -73, z: -14 }].map((p) => ({ ...p, label: 'žir' })) },
      { type: 'talk', title: 'Javi se Gari', npc: 'gj_garo', option: 'Vau!', how: 'Garo je crni pas na istočnom rubu hrastika. Priđi mu i pritisni [E].',
        lines: { gj_garo: ['Vau! Četiri hrpe? Odlično. Svinje, za mnom! Red, red!', 'Jedna… dvije… opet ova prva… Dobro, idemo.'] } },
      { type: 'talk', title: 'Vrati se Ljubi', npc: 'gj_ljubo', how: 'Ljubo stoji na ulazu u hrastik, kraj staze prema Pastirskom stanu. Pritisni [E].' },
    ],
    reward: { bones: 220, xp: 240, treat: 'suseno', qty: 2 },
    done: 'Svinje su site, a Garo je napokon izbrojio svih dvanaest.',
  },
  {
    id: 'gj_sarulja', region: 'gajna', title: 'Šaruljino zvono', giver: 'gj_mato',
    intro: ['Šarulja je najstarija krava i sve druge idu za njezinim zvonom. A zvono je nestalo!', 'Bez njega stado luta svako na svoju stranu. Jutros je pila vodu na sjeveru, tamo joj je sigurno otpalo.', 'Prati njezine tragove i iskopaj zvono. Blato ga je valjda progutalo.'],
    text: 'Prati Šaruljine tragove od pašnjaka na sjever i iskopaj njezino zvono.',
    steps: [
      { type: 'trail', title: 'Prati Šaruljine tragove', label: 'trag krave', count: 6, how: 'Trag kreće s pašnjaka i ide pokraj Čardaka prema sjeveru. Hodaj po svjetlećim tragovima.',
        points: [{ x: 0, z: 32 }, { x: -4, z: 22 }, { x: 0, z: 12 }, { x: 2, z: -4 }, { x: 8, z: -18 }, { x: 5, z: -48 }] },
      { type: 'dig', title: 'Iskopaj zvono', count: 1, how: 'Stani na smeđi krug kraj staze i pritisni [E] da kopaš.', spots: [{ x: -2, z: -56, label: 'zvonce' }] },
      { type: 'talk', title: 'Odnesi zvono Mati', npc: 'gj_mato', how: 'Mato je na pašnjaku podolaca, južno od Čardaka. Pritisni [E].' },
    ],
    reward: { bones: 240, xp: 260, treat: 'medenjak', qty: 1 },
    done: 'Klinc, klanc! Stado opet ide za Šaruljom.',
  },
  {
    id: 'gj_zvono', region: 'gajna', title: 'Tajna nasukane lađe', giver: 'gj_blaz', require: { quest: 'kn_gajna' },
    intro: ['Vidiš onu trulu lađu na istoku? Moj pradjed je pričao da je vozila žito u Brod i nasukala se u magli.', 'Na njoj je bilo brodsko zvono. Kad bi zazvonilo, cijela je obala znala da stiže kruh.', 'Pretraži lađu. Ako nađeš zvono, zajedno ćemo odlučiti što s njim.'],
    lockedLines: ['Imam ja priču za tebe, ali prvo pomozi Jagodi s vodom. Bez vode ni skelar nema posla.'],
    text: 'Pretraži nasukanu lađu na istočnoj obali, nađi brodsko zvono i odluči gdje će visjeti.',
    steps: [
      { type: 'spots', title: 'Pretraži nasukanu lađu', count: 3, how: 'Lađa leži na istočnom kraju obale, južno od livade posavaca. Priđi žutim krugovima i pritisni [E].',
        spots: [{ x: 80, z: 74, label: 'stara vreća žita' }, { x: 90, z: 67, label: 'komad užeta' }, { x: 97, z: 73, label: 'zvonce' }] },
      { type: 'izbor', title: 'Odluči s Blažom gdje će zvono visjeti', npc: 'gj_blaz', how: 'Blaž je kod skele na zapadnom kraju obale. Razgovaraj ([E]) i odluči.',
        lines: ['To je ono! Slušaj kako zvoni, nakon toliko godina.', 'Gdje da ga objesimo?'],
        opcije: [
          { label: 'Na skelu, neka opet plovi', setFlag: 'izb_zvono_skela', odgovor: ['Tako je! Zvono je za rijeku, ne za policu.', 'Kad čuješ dva udarca, skela kreće.'], nagrada: { xp: 60 } },
          { label: 'U muzej u Brodu, da ga svi vide', setFlag: 'izb_zvono_muzej', odgovor: ['Pametno. Tamo će djeca čuti priču o lađi.', 'A ja ću im je ispričati, ako me puste u čizmama.'], nagrada: { bones: 60 } },
        ] },
    ],
    reward: { bones: 280, xp: 300 },
    done: 'Zvono sa stare lađe opet se čuje.',
  },
  {
    id: 'gj_rea', region: 'ramarin', title: 'Pozdrav posavcima', giver: 'rea', require: { anyFlag: ['visitedGajna'] },
    intro: ['Čujem da si {bio|bila} na Gajni! Tamo žive posavci, najmirniji konji koje znam.', 'Moj prijatelj Tunjo ih čuva. Odnesi mu pozdrav i pogledaj jesu li konji dobro.', 'Zapamti: konju prilaziš sa strane, polako.'],
    text: 'Posjeti konjara Tunju na Gajni, pregledaj tri posavca i javi Rei kako su.',
    steps: [
      { type: 'talk', title: 'Pozdravi Tunju na Gajni', npc: 'gj_tunjo', region: 'gajna', how: 'Na Gajnu voze skelar Blaž s Poloja i brzo putovanje ([T] ili karta). Tunjo je na livadi posavaca, na istoku Gajne.',
        lines: { gj_tunjo: ['Rea me pozdravlja? Lijepo! Reci joj da je njezina četka i dalje najbolja.', 'Hajde, priđi trojici konja. Ako ti dopuste da ih onjušiš, sve je u redu.'] } },
      { type: 'spots', title: 'Pregledaj tri posavca', count: 3, region: 'gajna', how: 'Konji pasu na livadi oko Tunje. Priđi žutom krugu kraj svakog i pritisni [E].',
        spots: [{ x: 66, z: 37.5, label: 'posavac Vidra' }, { x: 74, z: 48, label: 'posavac Jarac' }, { x: 62, z: 52.5, label: 'posavac Dunja' }] },
      { type: 'talk', title: 'Javi Rei kako su konji', npc: 'rea', region: 'ramarin', how: 'Rea je kod staja na Ramarinu. Pritisni [E].',
        lines: { rea: ['Sva trojica su te pustila blizu? To znači da su mirni i zdravi.', 'Hvala ti! Konji pamte prijatelje. I ja.'] } },
    ],
    reward: { bones: 280, xp: 300, treat: 'kolacic', qty: 2 },
    done: 'Vidra, Jarac i Dunja su dobro, a Rea i Tunjo opet si šalju pozdrave.',
  },
];

export const GJ_TOCKE = GJ;
