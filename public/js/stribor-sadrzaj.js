// Šuma Striborova: svijet iz knjige „Priče iz davnine” Ivane Brlić-Mažuranić (Slavonski Brod, 1916.).
// Zone (otkrića), likovi, sporedni questovi i kosti. Glavna priča je u knjiga-sadrzaj.js.
// Likovi su iz priča, a tekstovi i zadaci su napisani za igru.
import { ST } from './krajevi-teren.js';
import { NOVE_ZONE, NOVE_BONES, NOVI_LIKOVI, NOVI_QUESTOVI } from './stribor-nove-sadrzaj.js';

export const ST_SPAWN = { x: 0, z: 80, ry: Math.PI };
export const ST_IZLAZ = { x: 0, z: 88 }; // otvorena knjiga na rubu šume
export const ST_OGNJISTE = { x: -36.5, z: 60.5 };
export const ST_OGANJ = { x: -44, z: -23 };

export const ST_ZONES = [
  { id: 'st_rub', name: 'Rub šume', rect: [-14, 70, 14, 98], color: '#7a6fb0',
    fact: 'Knjigu „Priče iz davnine” napisala je Ivana Brlić-Mažuranić. Živjela je i pisala u Slavonskom Brodu.' },
  { id: 'st_koliba', name: 'Bakina koliba', rect: [-66, 42, -28, 74], color: '#c08a5a',
    fact: 'U priči „Šuma Striborova” baki pomažu Domaći, sićušni duhovi ognjišta. Najmlađi se zove Malik Tintilinić.' },
  { id: 'st_polja', name: 'Zlatna polja', rect: [34, 40, 76, 78], color: '#d9b84a',
    fact: 'Kosjenka je vila iz priče „Regoč”. Leti nad poljima na konju i nosi veo pun bisera.' },
  { id: 'st_rijeka', name: 'Rijeka Zlovoda', rect: [-14, 12, 14, 42], color: '#4a7f9a',
    fact: 'Zlovoda je rijeka iz priče „Regoč”. Kad ljudi iz dva sela ne surađuju, ona poplavi oba.' },
  { id: 'st_hrast', name: 'Striborov hrast', rect: [-16, -30, 16, 4], color: '#5f8a4a',
    fact: 'Stribor je gospodar šume. Njegov dvor je u hrastu, a u njemu su sedam zlatnih dvora i selo od srebra.' },
  { id: 'st_krcevina', name: 'Vjestova krčevina', rect: [-58, -36, -30, -8], color: '#c0683a',
    fact: 'U priči „Kako je Potjeh tražio istinu” djed Vjest i trojica unuka čuvaju sveti oganj na krčevini.' },
  { id: 'st_uvala', name: 'Palunkova uvala', rect: [-104, -26, -62, 14], color: '#3f8fa8',
    fact: 'Ribar Palunko je tražio bogatstvo na dnu mora, a sreća ga je čekala doma.' },
  { id: 'st_zdenac', name: 'Kamenita visoravan', rect: [-76, -90, -40, -52], color: '#9a94a8',
    fact: 'Zdenac je bunar. U pričama voda iz njega pomaže samo onome tko traži nešto za drugoga.' },
  { id: 'st_legen', name: 'Legen-grad', rect: [40, -90, 84, -46], color: '#a8a8b8',
    fact: 'U pustom Legen-gradu živi div Regoč. Brojio je kamenje sve dok nije upoznao Kosjenku.' },
  { id: 'st_jaglac', name: 'Jaglačeva livada', rect: [62, -30, 98, 0], color: '#e0c84a',
    fact: 'Jaglac je žuti proljetni cvijet. Po njemu je ime dobio Jaglenac, mali brat hrabre Rutvice.' },
  ...NOVE_ZONE,
  { id: 'stribor', name: 'Šuma Striborova', rect: [-200, -200, 200, 200], color: '#5a6a9a' },
];

export const ST_BONES = [
  [-12, 74], [14, 70], [-26, 52], [-62, 48], [-56, 72], [28, 70], [66, 74], [72, 56], [22, 44], [-24, 42],
  [-10, 6], [14, 0], [22, -20], [-20, -30], [-60, -28], [-74, 14], [-98, 28], [-72, -36], [-66, -82], [-30, -56],
  [30, -58], [54, -84], [80, -62], [92, -6], [52, 2],
  ...NOVE_BONES,
];

const L = (o) => ({ region: 'stribor', kind: 'human', ...o });
export const ST_NPCS = [
  L({ id: 'st_baka', name: 'Baka', role: 'čuva ognjište', emoji: '🧓', x: -43, z: 61, ry: 0.4, quest: 'st_malik',
    look: { shirt: 0x8a5a6a, pants: 0x4a3a4a, skin: 0xe6bd98, hair: 0xe4e0da, apron: 0xf0e6d2, scarf: 0xb04a4a },
    idle: ['Sjedni uz vatru, šapico. Tko dođe s mirom, tome se nalije čaj.', 'Sin mi je daleko, ali svaku večer čujem kako se smije kad pucne drvo u vatri.'],
    busy: ['Slušaj dobro: Domaći se hihoću kad se skrivaju.'],
    thanks: ['Opet je veselo oko ognjišta. Baš kao nekad.'] }),
  L({ id: 'st_malik', name: 'Malik Tintilinić', role: 'najmlađi Domaći', emoji: '🔥', x: -50, z: 62.5, ry: 0.8, scale: 0.42, markerY: 1.35,
    look: { shirt: 0xd8402a, pants: 0x8a2f22, skin: 0xf0c8a0, hair: 0xe0702a, hat: 0xd8402a },
    idle: ['Ja sam najmanji, ali skačem najviše! Hop! Vidiš? Ne? Bilo je brzo.', 'Tintilinić! Tako zvoni kad skočim s dimnjaka.'],
    busy: ['Hihi! Neću reći gdje su. Ali jedan je iza kuće!'] }),
  L({ id: 'st_liljo', name: 'Liljo', role: 'mudri dječak iz sela', emoji: '🌾', x: 46, z: 50, ry: 0.2, scale: 0.78, markerY: 2.1, quest: 'st_regoc_q',
    look: { shirt: 0xf0e6d2, pants: 0x5a6a8a, skin: 0xe6bd98, hair: 0xc89a4a },
    idle: ['Odrasli se svađaju čija je rijeka. A rijeka teče i ne pita nikoga.', 'Kad ne znam što bih, prvo sjednem i dobro pogledam.'],
    busy: ['Regoč je u Legen-gradu, na sjeveroistoku. Samo slijedi stazu preko mosta.'],
    thanks: ['Oba sela su suha i opet kose zajedno. Eto, moglo se!'] }),
  L({ id: 'st_kosjenka', name: 'Vila Kosjenka', role: 'leti nad poljima', emoji: '🧚', x: 58, z: 66, ry: -2.6, scale: 0.82, markerY: 2.25, quest: 'st_kosjenka_q',
    look: { shirt: 0xf6d6ea, pants: 0xe8b8d8, skin: 0xf6dcc4, hair: 0xf0cf6a },
    idle: ['S visine su polja kao zlatno more. Skoči, možda i ti poletiš!', 'Regoč je najbolji prijatelj. Samo ga nemoj pustiti da kihne.'],
    busy: ['Biser svijetli čak i u travi. Poslušaj svoj nos.'],
    thanks: ['Svaki biser je na svom mjestu. Hvala ti, zlatna šapo!'] }),
  L({ id: 'st_regoc', name: 'Div Regoč', role: 'broji kamenje', emoji: '🗿', x: 58, z: -60, ry: 0.3, scale: 3.1, markerY: 6.6, hideIfFlag: 'st_brana',
    look: { shirt: 0x8a8470, pants: 0x5a5446, skin: 0xd8b08a, hair: 0x4a4034 },
    idle: ['Tisuću… tisuću i jedan… Oh. Tko je to dolje?', 'Kamenje je lijepo društvo. Samo malo šuti.'],
    busy: ['Pričekaj, brojim. Jedan. Dva. Ma, pričaj, svejedno sam zaboravio.'] }),
  L({ id: 'st_regoc_brana', name: 'Div Regoč', role: 'čuva nasip', emoji: '🗿', x: 35, z: 40, ry: 2.6, scale: 3.1, markerY: 6.6, requiresFlag: 'st_brana',
    look: { shirt: 0x8a8470, pants: 0x5a5446, skin: 0xd8b08a, hair: 0x4a4034 },
    idle: ['Ovdje se vidi selo, a djeca mi mašu. Bolje nego kamenje.', 'Sad brojim prijatelje. Taj broj ne zaboravim.'],
    busy: ['Nasip drži. Ja sjedim blizu, za svaki slučaj.'] }),
  L({ id: 'st_vjest', name: 'Djed Vjest', role: 'čuvar oganja', emoji: '🔥', x: -40, z: -17, ry: -0.4, quest: 'st_istina',
    look: { shirt: 0xe8dcc0, pants: 0x6a5a44, skin: 0xd8a880, hair: 0xeeeae2, scarf: 0x8a4a2a },
    idle: ['Oganj se hrani suhim granama i iskrenim riječima.', 'Istina je kao iskra. Mala je, ali grije cijelu krčevinu.'],
    busy: ['Bez oganja je noć duga. Požuri polako.'],
    thanks: ['Oganj gori jasno. Tako gori samo kad nitko oko njega ne laže.'] }),
  L({ id: 'st_potjeh', name: 'Potjeh', role: 'traži istinu', emoji: '🌲', x: -49, z: -17, ry: 0.5, scale: 0.9, markerY: 2.35,
    look: { shirt: 0x5a7a4a, pants: 0x5a4a34, skin: 0xe0b48c, hair: 0x6a4a2c },
    idle: ['Lagao sam jednom, sasvim malo. Bilo je teže nositi nego najveće drvo.', 'Bjesovi šapću baš ono što želiš čuti. Po tome ih poznaš.'],
    busy: ['Zalaj na bjesove! Ne podnose glasnu istinu.'] }),
  L({ id: 'st_palunko', name: 'Ribar Palunko', role: 'lovi zlatnu ribicu', emoji: '🎣', x: -66, z: -3, ry: -1.4, quest: 'st_palunko_q',
    look: { shirt: 0x4a7a9a, pants: 0x3a3833, skin: 0xc99064, hair: 0x3a2a1e, hat: 0xd9b36a },
    idle: ['Tri dana sam lovio sreću na udicu. Našao sam je doma, kuhala je juhu.', 'More je duboko, a ova uvala taman za psa.'],
    busy: ['Ribica se voli skrivati nasred uvale. Skoči i plivaj!'],
    thanks: ['Barka mi je mala, ali svako jutro znam kome se vraćam.'] }),
  L({ id: 'st_rutvica', name: 'Rutvica', role: 'traži brata', emoji: '🌼', x: 76, z: -8, ry: 0.2, scale: 0.8, markerY: 2.15, quest: 'st_jaglac_q',
    look: { shirt: 0xe8b84a, pants: 0x8a5a7a, skin: 0xf0c8a4, hair: 0x8a4a2a },
    idle: ['Moj brat se ničega ne boji, a ja se bojim za njega. Tako smo podijelili.', 'Kad je strašno, zapjevam. Onda se strah posrami.'],
    busy: ['Jaglenac ima male stopice. Slijedi ih, molim te!'],
    thanks: ['Sad ga držim za ruku. I ne puštam do večere!'] }),
  L({ id: 'st_jaglenac', name: 'Jaglenac', role: 'mali brat', emoji: '🌼', x: -54, z: -65, ry: 0.4, scale: 0.6, markerY: 1.75, hideIfFlag: 'st_jaglac_nadjen',
    look: { shirt: 0xf0d84a, pants: 0x5a8a4a, skin: 0xf0c8a4, hair: 0xc88a3a },
    idle: ['Bok, peso! Ja nisam izgubljen. Ja sam ovdje.', 'Zdenac kaže „hej” kad mu kažeš „hej”.'] }),
  L({ id: 'st_jaglenac_doma', name: 'Jaglenac', role: 'mali brat', emoji: '🌼', x: 79.5, z: -7.5, ry: -0.2, scale: 0.6, markerY: 1.75, requiresFlag: 'st_jaglac_nadjen',
    look: { shirt: 0xf0d84a, pants: 0x5a8a4a, skin: 0xf0c8a4, hair: 0xc88a3a },
    idle: ['Seka kaže da ne smijem dalje od tri koraka. Imam jako velike korake!', 'Peso! Hoćeš li opet doći? Reci hej!'] }),
  L({ id: 'st_stribor', name: 'Stribor', role: 'gospodar šume', emoji: '🌳', x: 0, z: -7.5, ry: 0, scale: 1.3, markerY: 3.2, quest: 'st_stribor',
    look: { shirt: 0x3f6a3a, pants: 0x4a3a24, skin: 0xd8b08a, hair: 0xb8c89a, scarf: 0xd9b84a },
    idle: ['Šuma pamti svaki korak. Tvoji su laki i dobri.', 'Čarolija traje dok netko ne poželi istinu više od nje.'],
    busy: ['Šuma još nije mirna. Pomozi onima koji te trebaju, pa se vrati.'],
    lockedLines: ['Dobrodošla, šapo. Moja je priča ostala bez kraja.', 'Vrati Domaće baki, spasi polja i upali oganj na krčevini. Tada ćemo razgovarati.'],
    thanks: ['Vrata šume su ti uvijek otvorena. Samo otvori knjigu.'] }),
  ...NOVI_LIKOVI,
];

export const ST_QUESTS = [
  {
    id: 'st_kosjenka_q', region: 'stribor', title: 'Biseri vile Kosjenke', giver: 'st_kosjenka',
    intro: ['Joj! Letjela sam prenisko, veo mi je zapeo za granu i četiri bisera su otišla svojim putem.', 'Jedan je pao blizu polja, jedan kod istočnog mosta, a druga dva s one strane rijeke, uz stazu prema Jaglačevoj livadi.', 'Tvoj nos je bolji od mojih krila. Pomozi mi!'],
    text: 'Nanjuši četiri Kosjenkina bisera od Zlatnih polja do Jaglačeve livade i vrati joj ih.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši Kosjenkine bisere', count: 4, how: 'Pritisni [F] kod ruba polja, kod istočnog mosta i na stazi prema Jaglačevoj livadi. Na plavom krugu pritisni [E].',
        spots: [{ x: 30, z: 63 }, { x: 80, z: 27 }, { x: 28, z: -8 }, { x: 52, z: -15 }].map((p) => ({ ...p, label: 'biser' })) },
      { type: 'talk', title: 'Vrati bisere Kosjenki', npc: 'st_kosjenka', how: 'Kosjenka lebdi na južnom dijelu Zlatnih polja. Pritisni [E].' },
    ],
    reward: { bones: 280, xp: 320, treat: 'zvjezdica', qty: 1 },
    done: 'Kosjenkin veo opet svijetli. Jedan mali biser ostavila je na tvojoj ogrlici.',
  },
  {
    id: 'st_palunko_q', region: 'stribor', title: 'Zlatna ribica', giver: 'st_palunko',
    intro: ['Psst! U ovoj uvali živi zlatna ribica koja ispunjava želje. Ali mene čuje čim zaškripi barka.', 'Ti plivaš tiho. Doplivaj do triju svjetlucavih mjesta, jedno je sigurno ona.', 'A onda ćemo smisliti što da poželim. To je teži dio.'],
    text: 'Doplivaj do tri svjetlucava mjesta u uvali i pomozi Palunku odabrati želju.',
    steps: [
      { type: 'spots', title: 'Doplivaj do svjetlucavih mjesta', count: 3, how: 'Uđi u vodu Palunkove uvale i plivaj do žutih krugova. Kod svakog pritisni [E].',
        spots: [{ x: -84, z: -1, label: 'mjehurići' }, { x: -91, z: -6, label: 'zlatna ljuska' }, { x: -85, z: -12, label: 'zlatna ribica' }] },
      { type: 'izbor', title: 'Pomozi Palunku odabrati želju', npc: 'st_palunko', how: 'Vrati se Palunku na istočnu obalu uvale i razgovaraj ([E]).',
        lines: ['Ribica kaže: jedna želja. Mogao bih imati palaču od školjaka!', 'A mogao bih i zakrpati barku i stići doma na večeru. Što bi ti?'],
        opcije: [
          { label: 'Zakrpaj barku i idi doma', setFlag: 'izb_palunko_dom', odgovor: ['Večera se ne može poželjeti, na nju se mora stići. Imaš pravo.', 'Ribica se nasmijala. Kaže da je to najbolja želja u sto godina.'], nagrada: { xp: 60 } },
          { label: 'Pusti ribicu, neka bude slobodna', setFlag: 'izb_palunko_sloboda', odgovor: ['Bez ikakve želje? Hm… Gle kako skače!', 'Znaš, kad je sretna ona, nekako sam i ja.'], nagrada: { bones: 60 } },
        ] },
    ],
    reward: { bones: 260, xp: 300, treat: 'riblja', qty: 3 },
    done: 'Palunko je stigao doma na toplu juhu. A ribica se i dalje smije.',
  },
  {
    id: 'st_jaglac_q', region: 'stribor', title: 'Gdje je Jaglenac?', giver: 'st_rutvica',
    intro: ['Okrenula sam se samo da uberem cvijet, a mog brata nema! Star je tri godine i ide ravno za nosom.', 'Njegove stopice vode na zapad, pokraj velikog hrasta. Ja moram ostati ovdje ako se sam vrati.', 'Molim te, nađi ga. On se neće bojati, ali ja hoću.'],
    text: 'Prati Jaglenčeve stopice od livade do zdenca na Kamenitoj visoravni.',
    steps: [
      { type: 'trail', title: 'Prati male stopice', label: 'stopice', count: 6, how: 'Stopice kreću na zapad od livade i idu stazom pokraj Striborova hrasta, pa gore na visoravan.',
        points: [{ x: 62, z: -12 }, { x: 36, z: -12 }, { x: 15, z: -12 }, { x: -20, z: -17 }, { x: -48, z: -38 }, { x: -54, z: -56 }] },
      { type: 'talk', title: 'Razgovaraj s Jaglencem', npc: 'st_jaglenac', setFlag: 'st_jaglac_nadjen', option: 'Idemo doma!', how: 'Jaglenac stoji kraj zdenca na Kamenitoj visoravni. Pritisni [E].',
        lines: { st_jaglenac: ['Peso! Tražio sam ti društvo i eto te. Vidiš da radi?', 'Seka me traži? Onda idem. Ali ja prvi!'] } },
      { type: 'talk', title: 'Javi Rutvici da brat dolazi', npc: 'st_rutvica', how: 'Rutvica čeka na Jaglačevoj livadi na istoku. Pritisni [E].' },
    ],
    reward: { bones: 280, xp: 320, treat: 'medenjak', qty: 2 },
    done: 'Jaglenac je stigao prije tebe i sad tvrdi da je on našao psa.',
  },
  ...NOVI_QUESTOVI,
];

export const ST_TOCKE = ST;
