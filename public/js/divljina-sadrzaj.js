// Divljina: zone (s otkrićima), likovi, questovi za početak, postignuća i mjesta za brzo putovanje.
// Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
import { MJESTA, DV_SPAWN } from './divljina-teren.js';

export { DV_SPAWN };
// ulaz iz Broda: vodič Tin na Livadi
export const DV_ULAZ_BROD = { x: 88, z: 46 };
export const DV_POVRATAK_BROD = { x: 86, z: 42, ry: Math.PI };

export const DV_ZONES = [
  { id: 'dv_vatriste', name: 'Vatrište tragača', rect: [-14, -14, 14, 14], color: '#c9a46a',
    fact: 'Psi su ljudima pomagali oko vatre već prije više od 15 000 godina. Čuvali su logor dok su ljudi spavali.' },
  { id: 'dv_vrata', name: 'Kamena vrata', rect: [-8, 24, 8, 36], color: '#9a958c' },
  { id: 'dv_mlin', name: 'Stari mlin', rect: [24, 56, 46, 76], color: '#b08a5a',
    fact: 'Vodenica melje žito snagom vode: potok okreće kolo, a kolo okreće kameni žrvanj.' },
  { id: 'dv_vidikovac', name: 'Vidikovac na Kamenom brijegu', rect: [130, -24, 154, 0], color: '#8d8572',
    fact: 'S vrha brda vidi se dalje jer se Zemlja zakrivljuje: što si više, obzor je dalje.' },
  { id: 'dv_spilja', name: 'Špiljica s rudom', rect: [108, 24, 130, 44], color: '#5f5a52',
    fact: 'Željezna ruda je kamen u kojem ima željeza. Kad se ugrije u vatri, iz nje se dobije metal.' },
  { id: 'dv_kula', name: 'Ruševna kula', rect: [-162, -70, -138, -46], color: '#6a4a8a',
    fact: 'Magla nastaje kad se topao i vlažan zrak ohladi iznad hladne vode ili mokrog tla.' },
  { id: 'dv_otok', name: 'Otočić na jezeru', rect: [20, 140, 40, 160], color: '#d9c58f',
    fact: 'Dabrovi i patke vole male otoke: tu su sigurni od lisica i kuna.' },
  { id: 'dv_jezero', name: 'Jezero Zrcalo', rect: [-70, 100, 92, 190], color: '#4fa3c7',
    fact: 'Mirna voda odbija svjetlo kao zrcalo. Zato se u jezeru vide oblaci i drveće.' },
  { id: 'dv_suma', name: 'Hrastova šuma', rect: [-84, -196, 196, -74], color: '#3f6b34',
    fact: 'Hrast lužnjak može živjeti više od 500 godina. Slavonske hrastove šume poznate su u cijelom svijetu.' },
  { id: 'dv_brijeg', name: 'Kameni brijeg', rect: [86, -150, 196, 150], color: '#8d8572',
    fact: 'Kremen je tvrd kamen koji iskri kad ga udariš. Ljudi su od njega pravili prve alate.' },
  { id: 'dv_mocvara', name: 'Maglene močvare', rect: [-196, -196, -84, 196], color: '#5a6b52',
    fact: 'Močvare su spužve prirode: upiju vodu kad pada kiša i polako je puštaju kad je suho.' },
  { id: 'dv_dol', name: 'Livadski dol', rect: [-84, -74, 86, 100], color: '#7aa64a',
    fact: 'Na jednoj livadi može živjeti više od stotinu vrsta biljaka i tisuće kukaca.' },
  { id: 'divljina', name: 'Divljina', rect: [-200, -200, 200, 200], color: '#7aa64a' },
];

export const DV_FAST_TRAVEL = [
  { id: 'dv_vatriste', region: 'divljina', zone: 'dv_vatriste', name: 'Vatrište tragača', icon: '🔥', x: 0, z: 16, ry: Math.PI },
  { id: 'dv_mlin', region: 'divljina', zone: 'dv_mlin', name: 'Stari mlin', icon: '🌾', x: 34, z: 74, ry: Math.PI },
  { id: 'dv_jezero', region: 'divljina', zone: 'dv_jezero', name: 'Jezero Zrcalo', icon: '🏞️', x: 0, z: 100, ry: 0 },
  { id: 'dv_brijeg', region: 'divljina', zone: 'dv_brijeg', name: 'Podnožje Kamenog brijega', icon: '⛰️', x: 96, z: 0, ry: -Math.PI / 2 },
];

export const DV_REGION_INFO = { name: 'Divljina', short: 'Divljina', loc: 'Divljini', icon: '🌲', lockHint: 'Vodič Tin na Livadi u Brodu vodi u Divljinu. Otvorena je za svakog psa, od prve razine.' };

const look = (shirt, pants, skin, hair, hat, scarf) => ({ shirt, pants, skin, hair, hat, ...(scarf ? { scarf } : {}) });
const TIN_LOOK = look(0x4f7a3a, 0x5a4a32, 0xe0b494, 0x6b4a2e, 0x8a6a3a, 0xd0302a);
const STIPE_LOOK = look(0xe8e0d0, 0x4a5a6a, 0xd9a98a, 0xd9d4cc, 0xf2f2f2);

export const DV_NPCS = [
  {
    id: 'dv_tin_brod', name: 'Vodič Tin', role: 'vodi u Divljinu', kind: 'human', emoji: '🧭',
    x: DV_ULAZ_BROD.x, z: DV_ULAZ_BROD.z, ry: -Math.PI / 2, region: 'brod', travel: 'divljina', gradnja: true,
    look: TIN_LOOK,
    idle: ['Iza Livade počinje Divljina: šume, brijeg, jezero i parcele na kojima psi grade svoje domove.', 'U Divljinu može svaki pas, i najmanji. Treba samo dobar nos i jake šape.'],
  },
  {
    id: 'dv_tin', name: 'Vodič Tin', role: 'tragač i vodič', kind: 'human', emoji: '🧭',
    x: -3, z: 7, ry: Math.PI, region: 'divljina', travel: 'brod', gradnja: true, quest: 'dv_sape', quest2: 'dv_noc',
    look: TIN_LOOK,
    idle: ['Noću iz šume izlaze sjene. Ne ozlijede nikoga, ali kradu sve što ostaviš vani.', 'Kad padne mrak, svjetlo i lavež su ti najbolji prijatelji.', 'Slobodna parcela ima zeleni rub. Stani unutra i dodirni 🏡 Uzmi parcelu!'],
    intro: [
      '{Dobrodošao|Dobrodošla} u Divljinu! Ja sam Tin, tragač. Ovdje sve što ti treba {sam|sama} skupiš i izgradiš.',
      'Prvo šape: skupi grančice i travke koje leže po tlu, pa od njih napravi šapice od pruća. S njima možeš grebati breze.',
    ],
    intro2: [
      'Vidim da imaš dom. Super! Ali kad padne mrak, iz šume izlaze sjene i kradu zalihe iz sanduka.',
      'Postavi baklje oko kuće i sanduk za stvari. Kad sjene dođu, laj na njih ([B]) i pobjeći će.',
    ],
    thanks: ['Sjene su pobjegle prije zore! Pravi si čuvar parcele.'],
    busy: ['Šape, dom, svjetlo. Tim redom. Ja sam tu na Vatrištu.'],
  },
  {
    id: 'dv_stipe', name: 'Mlinar Stipe', role: 'trgovac, sjeme i nacrti', kind: 'human', emoji: '👴',
    x: 35, z: 69.5, ry: Math.PI, region: 'divljina', gradnja: true, gradnjaMeni: true, quest: 'dv_dom', quest2: 'dv_farma',
    look: STIPE_LOOK,
    idle: ['Mlin melje, voda teče, a ja prodajem sjeme. Za kosti, naravno!', 'Nacrti su rijetki. Neke prodajem ja, a neke čuvaju sjene u Ruševnoj kuli.'],
    intro: [
      'Mladi pas sa šapicama! Ja sam Stipe, mlinar. Vidim da znaš grebati.',
      'Vrijeme je za dom. Slobodne parcele imaju zeleni rub i natpis SLOBODNA PARCELA. Stani na jednu i dodirni 🏡 Uzmi parcelu. Onda radni panj, pa zidove.',
    ],
    intro2: [
      'Pas koji ima dom treba i hranu. Napravi gredicu, posadi sjeme mrkve i pričekaj da naraste.',
      'A kad imaš kukuruz, sagradi kokošinjac. Kokoši nesu jaja, a od jaja i mrkve peče se šapin kolač!',
    ],
    thanks: ['Takav dom bi i moj djed volio! Evo ti kosti za trud.'],
    busy: ['Parcela, radni panj, zidovi i vrata. Dijelovi su na traci dolje: dodirni zid i gradi ispred sebe.'],
  },
];

// koraci questova su zastavice koje postavlja gradnja.js
export const DV_QUESTS = [
  {
    id: 'dv_sape', region: 'divljina', title: 'Šape u divljini', giver: 'dv_tin',
    text: 'Skupi grančice i travke, izradi šapice od pruća i izgrebi prvu brezu.',
    steps: [
      { type: 'flag', title: 'Skupi 6 grančica i 4 travke', flag: 'dv_sitnice', region: 'divljina', x: 6, z: 22,
        how: 'Grančice i travke leže po tlu oko Vatrišta i svijetle. Samo im priđi i same dolete u torbu. Najviše grančica je oko stabala, a njuh [F] ih jače obasja.' },
      { type: 'flag', title: 'Izradi šapice od pruća', flag: 'dv_sapice', region: 'divljina', x: -3, z: 7,
        how: 'Kad skupiš sve, na dnu se pojavi gumb „Izradi: Šapice od pruća”: dodirni ga. Možeš i preko 🎒 na traci dolje.' },
      { type: 'flag', title: 'Izgrebi brezu do kraja', flag: 'dv_breza', region: 'divljina', x: 22, z: 30,
        how: 'Breze su bijela stabla sa svijetlozelenim krošnjama u Livadskom dolu. Stani uz brezu i pritisni [E]: pas grebe dok se stablo ne sruši. Pritisni [E] kad je biljeg u zlatnom polju i zamah je jači.' },
      { type: 'talk', title: 'Javi se Mlinaru Stipi', npc: 'dv_stipe',
        how: 'Stari mlin je južno od Vatrišta, uz potok (veliko kolo koje se okreće). Pritisni [E] kod Stipe.' },
    ],
    reward: { bones: 60, xp: 80 },
    done: 'Imaš šapice i prvo drvo. Divljina je tvoja!',
  },
  {
    id: 'dv_dom', region: 'divljina', title: 'Moj dom', giver: 'dv_stipe',
    require: { quest: 'dv_sape' },
    text: 'Uzmi parcelu Kamenom doma, sagradi radni panj i kućicu sa zidovima i vratima.',
    steps: [
      { type: 'flag', title: 'Uzmi slobodnu parcelu', flag: 'dv_dom', region: 'divljina', x: -48, z: 22,
        how: 'Slobodne parcele imaju zeleni rub i natpis SLOBODNA PARCELA. Stani unutra i dodirni veliki gumb 🏡 Uzmi parcelu.' },
      { type: 'flag', title: 'Sagradi radni panj', flag: 'dv_panj', region: 'divljina', x: -48, z: 22,
        how: 'Dodirni 🎒 na traci dolje, u dijelovima (Gradnja → Korisno) odaberi Radni panj i on ide na traku. Treba 8 grančica i 4 brezova drva. Postavi ga s ✅ ([E]).' },
      { type: 'flag', title: 'Sagradi 4 zida i vrata', flag: 'dv_kucica', region: 'divljina', x: -48, z: 22,
        how: 'Slamnati blokovi i daske naprave se sami od slame i drva kad ih zid treba. Na traci dolje dodirni 🧱 Zid, pa 🚪 Vrata. 🔄 okreće zid, ▲▼ mijenja kat.' },
    ],
    reward: { bones: 120, xp: 140 },
    done: 'Prava kućica na tvojoj parceli! Dom putuje s tobom: vidjet ćeš ga na svakom serveru.',
  },
  {
    id: 'dv_noc', region: 'divljina', title: 'Čuvar parcele', giver: 'dv_tin',
    require: { quest: 'dv_dom' },
    text: 'Postavi baklje i sanduk, pa sačuvaj zalihe tijekom noći.',
    steps: [
      { type: 'flag', title: 'Postavi 2 baklje', flag: 'dv_baklje', region: 'divljina', x: -3, z: 7,
        how: '🎒 na traci → Gradnja → Obrana → Baklja, i baklja ide na traku. Treba 2 grančice i smolu (smola ponekad padne s breze i hrasta, ili je kupi kod Stipe).' },
      { type: 'flag', title: 'Postavi sanduk i spremi nešto u njega', flag: 'dv_sanduk', region: 'divljina', x: -3, z: 7,
        how: 'Sanduk je već na traci dolje (4 daske). Priđi sanduku i pritisni [E] da spremiš stvari.' },
      { type: 'flag', title: 'Sačuvaj parcelu kroz noć', flag: 'dv_prva_noc', region: 'divljina', x: -3, z: 7,
        how: 'Kad padne mrak (sat na vrhu ekrana), budi na svojoj parceli. Sjene idu prema sanducima. Laj na njih ([B]) da pobjegnu.' },
    ],
    reward: { bones: 160, xp: 180 },
    done: 'Sjene su naučile da tvoja parcela ima čuvara.',
  },
  {
    id: 'dv_farma', region: 'divljina', title: 'Mala farma', giver: 'dv_stipe',
    require: { quest: 'dv_dom' },
    text: 'Napravi gredicu, uberi mrkvu i sagradi kokošinjac.',
    steps: [
      { type: 'flag', title: 'Posadi sjeme u gredicu', flag: 'dv_sadnja', region: 'divljina', x: 35, z: 69.5,
        how: '🎒 na traci → Gradnja → Farma → Gredica, i gredica ide na traku. Pa stani uz gredicu i pritisni [E] da posadiš sjeme (sjeme daju grmovi, a prodaje ga i Stipe).' },
      { type: 'flag', title: 'Uberi prvi urod', flag: 'dv_berba', region: 'divljina', x: 35, z: 69.5,
        how: 'Mrkva raste 6 minuta (uz vodu dvostruko brže). Kad gredica zazeleni i pokaže mrkve, pritisni [E].' },
      { type: 'flag', title: 'Sagradi kokošinjac', flag: 'dv_kokosi', region: 'divljina', x: 35, z: 69.5,
        how: '🎒 na traci → Gradnja → Farma → Kokošinjac (8 dasaka, 6 slame). Kokoši nahrani klipom kukuruza ([E]).' },
    ],
    reward: { bones: 140, xp: 160 },
    done: 'Farma radi! Jaja, mrkve i kolači. Stipe je ponosan.',
  },
];

export const DV_ACHIEVEMENTS = [
  { id: 'dv_dosao', icon: '🌲', name: 'U divljini', desc: 'Dođi u Divljinu.' },
  { id: 'dv_drvosjeca', icon: '🌳', name: 'Šapa drvosječa', desc: 'Sruši prvo stablo grebanjem.' },
  { id: 'dv_dom', icon: '🏡', name: 'Moj dom', desc: 'Uzmi svoju parcelu u Divljini.' },
  { id: 'dv_graditelj', icon: '🔨', name: 'Graditelj', desc: 'Postavi 50 dijelova na svojoj parceli.' },
  { id: 'dv_zlatna_noc', icon: '🌙', name: 'Zlatna noć', desc: 'Sačuvaj sve zalihe kroz noć i otjeraj barem jednu sjenu.' },
  { id: 'dv_kat', icon: '🏰', name: 'Na katu', desc: 'Sagradi pod na drugom katu i popni se stepenicama.' },
];
