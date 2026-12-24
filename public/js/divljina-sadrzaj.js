// Divljina: zone (s otkrićima), likovi, questovi za početak, postignuća i mjesta za brzo putovanje.
// Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
import { SPORT_NPCS, SPORT_QUESTS, SPORT_ACHIEVEMENTS } from './sport-sadrzaj.js';
import { VLAK_NPCS, VLAK_QUESTS, VLAK_ACHIEVEMENTS } from './vlak-sadrzaj.js';
import { MJESTA, DV_SPAWN } from './divljina-teren.js';
import { DVT_ULAZ_ZONE } from './tamnice-divljine-podaci.js';
import { DUB_ZONE } from './dungeoni-sadrzaj.js';
import { KRAJEVI, KRAJ, TABORI, ZNAMENITOSTI, KIPOVI, SPORT_KRAJ, PROSTORI } from './divljina-krajevi.js';
import { NAP_QUESTS, NAP_ACHIEVEMENTS } from './napadaci-podaci.js';
import { CUDA_ZONE, CUDA_FAST_TRAVEL, CUDA_NPCS, CUDA_QUESTS, CUDA_ACHIEVEMENTS } from './cuda-podaci.js';
import { LET_ZONE, LET_FAST_TRAVEL, LET_NPCS, LET_QUESTS, LET_ACHIEVEMENTS } from './letenje-podaci.js';
import { DOG_ZONE, DOG_FAST_TRAVEL, DOG_NPCS, DOG_QUESTS, DOG_ACHIEVEMENTS } from './dogadanja-sadrzaj.js';

export { DV_SPAWN };
// ulaz iz Broda: vodič Tin na Livadi
// podalje od Vesne: početnik koji prati prve šapice ne smije [E] umjesto na nju potrošiti na odlazak iz grada
export const DV_ULAZ_BROD = { x: 100, z: 39 };
export const DV_POVRATAK_BROD = { x: 86, z: 42, ry: Math.PI };

// novi krajevi i mjesta u njima: zona = krug oko mjesta (divljina-svijet.js), `rect` služi natpisu na karti
const ZANIMLJIVO = {
  snijeg: 'Snijeg je bijel jer kristalići leda odbijaju sve boje svjetla podjednako.',
  prasuma: 'U staroj šumi trulo deblo hrani više živih bića nego stablo dok je stajalo.',
  kristal: 'Kristali rastu sloj po sloj, uvijek pod istim kutovima. Zato izgledaju kao da ih je netko izbrusio.',
  kanjon: 'Kanjon je djelo rijeke: voda milijunima godina odnosi stijenu, zrno po zrno.',
  dine: 'Hrvatska ima pravi živi pijesak: Đurđevačke pijeske. Vjetar je nekad premještao cijele dine.',
  more: 'Jezero diše: danju se voda grije polako, a noću polako hladi, pa uz obalu uvijek puše povjetarac.',
  cvijet: 'Za jednu žličicu meda pčele posjete nekoliko tisuća cvjetova.',
  gljive: 'Gljive nisu biljke. Pod zemljom imaju mrežu niti kojom stabla razmjenjuju hranu i poruke.',
  tab_snijeg: 'Planinarski domovi otvoreni su i zimi. Tko stigne u oluji, uvijek dobije topli čaj.',
  tab_prasuma: 'Izviđači se u šumi snalaze po suncu, mravinjacima i zvijezdama.',
  tab_kristal: 'Zvjezdarnice se grade visoko i daleko od gradova, jer gradska svjetla skrivaju zvijezde.',
  tab_kanjon: 'Rudari su nekad nosili kanarince: ptica bi prva osjetila loš zrak.',
  tab_dine: 'Karavane su putovale noću, po zvijezdama, a danju odmarale u sjeni.',
  tab_more: 'Ribarske mreže krpaju se drvenom iglom, čvor po čvor.',
  tab_cvijet: 'Pčele plešu: plesom u obliku osmice pokazuju gdje je cvijeće.',
  tab_gljive: 'Najveće živo biće na svijetu je gljiva: jedna mednjača u Oregonu veća je od tisuću igrališta.',
  vrh: 'Svakih 100 metara uspona zrak je hladniji otprilike za pola stupnja.',
  led: 'Led pliva na vodi. Zato jezero zimi zaledi odozgo, a ribe prežive ispod.',
  divhrast: 'Debelo stablo se ne mora sjeći da mu se sazna dob: dovoljno je izmjeriti opseg.',
  krug: 'Ljudi su prije 5000 godina slagali kamene krugove da prate gdje izlazi sunce.',
  siljci: 'Najveći kristali na svijetu, u špilji Naica u Meksiku, dugi su više od 11 metara.',
  krater: 'Zvijezda padalica najčešće je veličine zrna pijeska. Veća ostavi krater.',
  luk: 'Kameni luk nastane kad vjetar i voda probiju rupu u tankom zidu stijene.',
  gnijezdo: 'Orlovi se godinama vraćaju u isto gnijezdo i svake ga godine povećaju.',
  oaza: 'Oaza postoji jer ispod pustinje teče podzemna voda.',
  hram: 'Stari Egipćani su pse poštovali: bog Anubis imao je glavu nalik psu.',
  svjetionik: 'Svaki svjetionik bljeska svojim ritmom, pa pomorci znaju kod kojega su.',
  lada: 'Brodovi su nekad vodili pse da čuvaju teret i prvi jave kopno.',
  vjetrenjaca: 'Vjetrenjače se okreću prema vjetru: mlinar je nekad gurao cijeli krov.',
  kosnica: 'Saće je od šesterokuta jer tako stane najviše meda s najmanje voska.',
  kralj: 'Crvena gljiva s bijelim točkama je muhara. Lijepa je, ali otrovna, pa se samo gleda!',
  bara: 'Mjehurići u bari su plin koji nastaje dok na dnu trune lišće.',
};
// Sportski svijet: svaki sport ima svoju zonu (pravokutnik iz PROSTORI) i zanimljivost
const SPORT_ZANIMLJIVO = {
  trg: 'Na prvim Olimpijskim igrama u staroj Grčkoj bila je samo jedna disciplina: trčanje na 192 metra.',
  nogomet: 'Nogometaš u jednoj utakmici pretrči oko 10 kilometara. Pas bi to pretrčao za pola sata.',
  kosarka: 'Prvi koš bio je košara za breskve s dnom. Poslije svakog pogotka netko se morao popeti po loptu!',
  stolni: 'Loptica za stolni tenis teška je samo 2,7 grama i šuplja je.',
  tenis: 'Teniske loptice su žute od 1972. godine: tako se bolje vide na televiziji.',
  atletika: 'Pas može skočiti u dalj više od 9 metara, dalje od ljudskog svjetskog rekorda.',
  bazeni: 'Olimpijski bazen dug je 50 metara i u njega stane oko 2,5 milijuna litara vode.',
  curling: 'Granit za kamenje za curling vadi se na malom nenaseljenom otoku kraj Škotske.',
  veslanje: 'Veslači sjede leđima prema cilju, pa zadnji metri uvijek budu iznenađenje.',
  skate: 'Skateboard su izmislili surferi koji su htjeli surfati i kad nema valova.',
  utrke: 'Trkaći auto u zavoju drži se ceste i zato što ga zrak gura prema dolje.',
  dine_staza: 'Dina putuje! Vjetar nosi zrnca preko vrha, pa se cijelo pješčano brdo godišnje pomakne i dvadeset metara.',
  aerodrom: 'Krilo je odozgo zaobljeno: zrak ga zbog toga podiže i avion leti.',
};
const pravokutnik = (p) => [p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2];
const SPORT_ZONE = [
  ...PROSTORI.filter((p) => p.name).map((p) => ({ id: `dv_sp_${p.id}`, sport: true, name: p.name, rect: pravokutnik(p), color: '#ffce7a', fact: SPORT_ZANIMLJIVO[p.id] })),
  { id: 'dv_sport', sport: true, name: SPORT_KRAJ.name, rect: [830, -740, 1790, 740], color: SPORT_KRAJ.color, velika: true,
    fact: 'Psi imaju i svoje sportove: agility, skokove u vodu i potezanje saonica.' },
];
const krug = (m, r) => [m.x - r, m.z - r, m.x + r, m.z + r];
const NOVE_ZONE = [
  ...[...TABORI, ...ZNAMENITOSTI].map((m) => ({ id: `dv_${m.id}`, kraj: m.kraj, name: m.name, rect: krug(m, 14), color: '#c9a46a', fact: ZANIMLJIVO[m.id] })),
  ...KRAJEVI.map((k) => ({ id: `dv_${k.id}`, kraj: k.id, name: k.name, rect: krug({ x: k.x, z: k.z + 60 }, 60), color: k.color, fact: ZANIMLJIVO[k.id], velika: true })),
];

export const DV_ZONES = [
  ...DVT_ULAZ_ZONE, // ulazi u tamnice
  ...DUB_ZONE,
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
  ...NOVE_ZONE,
  ...CUDA_ZONE,
  ...LET_ZONE,
  ...DOG_ZONE,
  ...SPORT_ZONE,
  { id: 'divljina', name: 'Divljina', rect: [-800, -800, 800, 800], color: '#7aa64a' },
];

export const DV_FAST_TRAVEL = [
  { id: 'dv_vatriste', region: 'divljina', zone: 'dv_vatriste', name: 'Vatrište tragača', icon: '🔥', x: 0, z: 16, ry: Math.PI },
  { id: 'dv_mlin', region: 'divljina', zone: 'dv_mlin', name: 'Stari mlin', icon: '🌾', x: 34, z: 74, ry: Math.PI },
  { id: 'dv_jezero', region: 'divljina', zone: 'dv_jezero', name: 'Jezero Zrcalo', icon: '🏞️', x: -8, z: 98, ry: 0 },
  { id: 'dv_brijeg', region: 'divljina', zone: 'dv_brijeg', name: 'Podnožje Kamenog brijega', icon: '⛰️', x: 96, z: 0, ry: -Math.PI / 2 },
  { id: 'dv_sport', region: 'divljina', zone: 'dv_sp_trg', name: 'Sportski svijet', icon: '🏅', x: 888, z: 8, ry: Math.PI / 2 },
  // tabor se otključa kad ga pas jednom posjeti
  ...TABORI.map((t) => ({ skupina: 'Tabori', id: `dv_${t.id}`, region: 'divljina', zone: `dv_${t.id}`, name: t.name, icon: t.icon, x: t.x, z: t.z + 11, ry: Math.PI })),
  ...CUDA_FAST_TRAVEL,
  ...LET_FAST_TRAVEL,
  ...DOG_FAST_TRAVEL,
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
    idle: ['Šapice se grebanjem troše i jednom se raspadnu. Ništa strašno: skupi grančice i travke pa napravi nove!', 'Noću iz šume izlaze sjene. Ne ozlijede nikoga, ali kradu sve što ostaviš vani.', 'Kad padne mrak, svjetlo i lavež su ti najbolji prijatelji.', 'Slobodna parcela ima zeleni rub. Stani unutra i dodirni 🏡 Uzmi parcelu!'],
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

// ------------------------------------------------------------------ istraživanje velikog svijeta
// Priča: Munja, prva psica tragačica, obišla je svih osam krajeva i u svakom ostavila kamene pse.
// Kartografkinja Mara skuplja njezinu priču, a u svakom taboru netko zna jedan njezin dio.
const M_ = Object.fromEntries([...TABORI, ...ZNAMENITOSTI].map((m) => [m.id, m]));
const uz = (id, dx, dz) => ({ x: M_[id].x + dx, z: M_[id].z + dz });
// kamo pas dođe: ispred velikih predmeta (stablo, toranj), ne u njihovu sredinu
const ISPRED = { vrh: [0, 5], divhrast: [0, 9], siljci: [11, 6], krater: [0, 5], svjetionik: [0, 7], lada: [8, 0], vjetrenjaca: [0, 8], kosnica: [0, 9], kralj: [0, 8], krug: [0, 4] };
const stigni = (id, title, how, r) => ({ type: 'reach', title, x: M_[id].x + (ISPRED[id]?.[0] || 0), z: M_[id].z + (ISPRED[id]?.[1] || 0), r, how });
const kip = (kraj) => {
  const k = KIPOVI.find((q) => q.kraj === kraj);
  return { type: 'flag', title: `Nađi kamenog psa (${KRAJ[kraj].name})`, flag: `dv_kip_${kraj}`, region: 'divljina', x: k.x, z: k.z,
    how: 'Kameni psi su sivi kipovi sa svijetlim očima, dalje od puta. U svakom kraju ih je tri, a dovoljan je jedan. Priđi i pritisni [E].' };
};
// svaki kraj ima i jedan zadatak po kojem se pamti, da priče ne budu samo hodanje od mjesta do mjesta
const TRAG_SNIJEG = [{ x: -112, z: -556.5 }, { x: -98, z: -557 }, { x: -84, z: -557 }, { x: -70, z: -557.5 }, { x: -56, z: -558 }, { x: -42, z: -558.5 }, { x: -28, z: -559 }, { x: -14, z: -560 }, { x: 0, z: -562 }, { x: 13, z: -567 }, { x: 23, z: -576 }, { x: 32, z: -586 }, { x: 40, z: -596 }];
const mjesta = (label, l) => l.map(([x, z]) => ({ x, z, label }));
const LJUDI = [
  {
    posao: 'popni se do zvona, prati zaleđeni trag i nađi kamenog psa.',
    kraj: 'snijeg', id: 'dv_ivka', name: 'Planinarka Ivka', role: 'čuva planinarski dom', emoji: '🧗', look: { shirt: 0xd0402f, pants: 0x2f3f5a, skin: 0xe0b48c, hair: 0x6b3f22, hat: 0xf0f4f8 },
    naslov: 'Zvono na Bijelom vrhu',
    intro: ['{Došao|Došla} si pješice do snijega? Svaka čast! Ja sam Ivka.', 'Na Bijelom vrhu visi zvono. Kažu da ga je Munja, prva psica tragačica, čula iz doline i po njemu našla put kući.'],
    idle: ['Kad puše sa sjevera, zvono se čuje sve do doma.', 'Zaleđeno jezerce je zapadno od puta. Klizi se odlično!'],
    koraci: [stigni('vrh', 'Popni se na Bijeli vrh', 'Od planinarskog doma prati put na sjever. Vrh je na kraju puta, kod zvona.', 10), stigni('led', 'Pogledaj zaleđeno jezerce', 'Jezerce je zapadno od puta prema vrhu, ispod zaleđenog slapa.', 24),
      { type: 'trail', title: 'Prati Munjin zaleđeni trag', label: 'Munjin trag', count: TRAG_SNIJEG.length, points: TRAG_SNIJEG,
        how: 'Stare šapice u ledu kreću od jezerca prema istoku. Idi od otiska do otiska, [F] ih jače osvijetli.' }],
    hvala: ['I zvono i jezerce! Munja je ovdje prespavala prvu zimu. Zapisat ću to za Maru.'],
  },
  {
    posao: 'skupi žireve ispod Div-hrasta, uđi u Kameni krug i nađi kamenog psa.',
    kraj: 'prasuma', id: 'dv_borna', name: 'Izviđač Borna', role: 'vodi izviđački tabor', emoji: '🏕️', look: { shirt: 0x5a7a3a, pants: 0x4a3f2a, skin: 0xc99064, hair: 0x2a1e18, hat: 0x7a5a32 },
    naslov: 'Stablo starije od priče',
    intro: ['Pssst, slušaj! Prašuma stalno nešto šapće. Ja sam Borna.', 'U sredini raste Div-hrast. Pod njim je Munja dijelila hranu sa svim šumskim životinjama.'],
    idle: ['Drži se puta i ne možeš zalutati. Uglavnom.', 'Kameni krug je najtiše mjesto u cijeloj Divljini.'],
    koraci: [stigni('divhrast', 'Nađi Div-hrast', 'Od tabora prati put na sjeverozapad. Div-hrast je deset puta viši od ostalih stabala.', 15), {
      type: 'spots', title: 'Skupi 5 žireva za vjeverice', count: 5, spots: mjesta('žir', [[-551.5, -566.5], [-561, -561], [-569, -568], [-564.5, -577.5], [-554, -577]]),
      how: 'Žirevi su pali oko debla Div-hrasta. Obiđi ga ukrug, priđi svakom žiru i pritisni [E]. I Munja je ovdje dijelila hranu.' }, stigni('krug', 'Uđi u Kameni krug', 'Od Div-hrasta idi istočno i malo na sjever, do kruga od devet velikih kamenova.', 9)],
    hvala: ['Devet kamenova, a deseti je Munjin, nizak, u sredini. Na njemu je spavala!'],
  },
  {
    posao: 'nanjuši komadiće pale zvijezde i nađi kamenog psa.',
    kraj: 'kristal', id: 'dv_zvjezdana', name: 'Astronomka Zvjezdana', role: 'gleda zvijezde', emoji: '🔭', look: { shirt: 0x5a4a9a, pants: 0x2a2a44, skin: 0xe0b48c, hair: 0x2a1e18 },
    naslov: 'Gdje je pala zvijezda',
    intro: ['Tiho, upravo brojim zvijezde! Dobro, {došao|došla} si u pravi čas. Ja sam Zvjezdana.', 'One noći kad je Munja stigla ovamo, s neba je pala zvijezda. Krater se vidi i danas.'],
    idle: ['Kristali noću čuvaju danje svjetlo.', 'Kroz dalekozor vidim čak i Vatrište!'],
    koraci: [stigni('siljci', 'Dođi do Kristalnih šiljaka', 'Od zvjezdarnice prati put na sjeveroistok do najviših kristala.', 14), stigni('krater', 'Siđi u Zvjezdani krater', 'Krater je zapadno od šiljaka. Iz njega se diže stup svjetla.', 9),
      { type: 'hiddenSpots', title: 'Nanjuši 4 komadića zvijezde', count: 4, spots: mjesta('komadić zvijezde', [[453, -659], [449, -657], [447, -661], [452.5, -666.5]]),
        how: 'Komadići su skriveni u prašini kratera. Pritisni [F]: iskrice pokažu gdje su, pa priđi i pritisni [E].' }],
    hvala: ['Zvijezda je još topla? Znači priča je istinita! Hvala ti, njuško.'],
  },
  {
    posao: 'obrani Orlovo gnijezdo od svraka i nađi kamenog psa.',
    kraj: 'kanjon', id: 'dv_rudi', name: 'Rudar Rudi', role: 'kopa i pjeva', emoji: '⛏️', look: { shirt: 0xb5603c, pants: 0x3f3a44, skin: 0xc99064, hair: 0x8a8580, hat: 0xe0b23a },
    naslov: 'Odjek u Crvenom kanjonu',
    intro: ['Hej-ho! Čuješ li odjek? Rudi ovdje, najglasniji rudar.', 'Munja je lajala pod Kamenim lukom i čekala da joj kanjon odgovori. Tako je mjerila koliko je dubok!'],
    idle: ['U stijenama ima rude koliko hoćeš.', 'Orlovo gnijezdo je na istoku. Orlica je dobra, samo voli mir.'],
    koraci: [stigni('luk', 'Prođi ispod Kamenog luka', 'Od rudarskog tabora prati put na sjeveroistok. Luk premošćuje put.', 9), stigni('gnijezdo', 'Pogledaj Orlovo gnijezdo', 'Gnijezdo je daleko na istoku kanjona. Orlica kruži iznad njega, pa ga vidiš izdaleka.', 9),
      { type: 'bark', visual: 'birds', label: 'svrake', title: 'Otjeraj svrake od orličinih jaja', count: 3, targets: [{ x: 679, z: 64 }, { x: 662, z: 66 }, { x: 669, z: 50 }],
        how: 'Tri jata svraka skaču oko gnijezda. Priđi i zalaj ([B]) glasno kao Munja pod lukom!' }],
    hvala: ['Tri jaja? Bit će to tri mala orla! Munja bi se radovala.'],
  },
  {
    posao: 'iskopaj vodu u oazi, dođi do hrama i nađi kamenog psa.',
    kraj: 'dine', id: 'dv_zara', name: 'Trgovkinja Zara', role: 'vodi karavanu', emoji: '🐪', look: { shirt: 0x3a8a9a, pants: 0xb08a5a, skin: 0xb07a50, hair: 0x2a1e18, hat: 0xf0e6d2 },
    naslov: 'Voda ispod pijeska',
    intro: ['Dobro {došao|došla} u hlad! Ja sam Zara. Karavana ide tamo gdje ima vode.', 'Oazu je našla Munja. Kopala je u pijesku dok joj šape nisu bile mokre.'],
    idle: ['Pijesak pamti samo do prvog vjetra.', 'Stupovi hrama vire iz pijeska. Ostalo još nitko nije iskopao.'],
    koraci: [stigni('oaza', 'Nađi oazu', 'Od karavane idi istočno i malo južno. Traži palme i zelenu travu.', 26), {
      type: 'dig', title: 'Iskopaj vodu za karavanu', count: 4, spots: mjesta('mokar pijesak', [[575.5, 436.5], [554.5, 443], [544.5, 423.5], [565.5, 417]]),
      how: 'Uz vodu u oazi su četiri tamne, mokre mrlje. Stani na mrlju i pritisni [E] da kopaš, kao Munja.' }, stigni('hram', 'Dođi do Zatrpanog hrama', 'Od karavane prati put na jugoistok do kamenih stupova i dva kamena čuvara.', 16)],
    hvala: ['Kameni čuvari na ulazu imaju pseće uši, je li? Sad znaš zašto.'],
  },
  {
    posao: 'upali svjetiljke oko svjetionika, nađi lađu i kamenog psa.',
    kraj: 'more', id: 'dv_roko', name: 'Ribar Roko', role: 'zna svaki val', emoji: '🎣', look: { shirt: 0x3f6f9a, pants: 0x2f3a4a, skin: 0xd8a179, hair: 0xd8d0c4, hat: 0xf0f0f0 },
    naslov: 'Svjetlo na Velikom jezeru',
    intro: ['Ahoj! Roko ovdje. Znaš li plivati? Naravno da znaš, pas si!', 'Munja je preplivala jezero po najgorem vjetru. Vodilo ju je svjetlo sa svjetionika.'],
    idle: ['Danas grizu šarani. Sutra griju priče.', 'Do otoka se pliva. Odmori se na svakom!'],
    koraci: [stigni('svjetionik', 'Doplivaj do Svjetionika', 'Svjetionik je crveno-bijeli toranj na otoku, južno od sela. Uđi u vodu i plivaj ravno prema njemu.', 11), {
      type: 'spots', title: 'Upali 3 svjetiljke oko svjetionika', count: 3, spots: mjesta('ugašena svjetiljka', [[-63.5, 532.5], [-75.5, 534], [-71, 523]]), ostaje: 'upaljena svjetiljka',
      how: 'Svjetiljke stoje na otoku, oko tornja. Priđi svakoj i pritisni [E], da brodovi opet vide put.' }, stigni('lada', 'Nađi Nasukanu lađu', 'Od svjetionika plivaj dalje na jug i malo istočno, do otočića sa starim jedrenjakom.', 10)],
    hvala: ['To je lađa moga pradjeda! Munja je s nje spasila cijelu posadu, i mačku.'],
  },
  {
    posao: 'donesi med u vjetrenjaču na vrijeme i nađi kamenog psa.',
    kraj: 'cvijet', id: 'dv_medena', name: 'Pčelarka Medena', role: 'pazi na pčele', emoji: '🐝', look: { shirt: 0xf2c94c, pants: 0x6a4a32, skin: 0xe0b48c, hair: 0xc9a060, hat: 0xfff6e0 },
    naslov: 'Najslađi trag',
    intro: ['Polako, bez trčanja kraj košnica! Ja sam Medena.', 'Munja se ovdje sprijateljila s pčelama. Pokazale su joj Div-košnicu, najstariju na svijetu.'],
    idle: ['Pčela bode samo kad se prepadne. Budi {miran|mirna} i sve je u redu.', 'Stara vjetrenjača još melje, a nitko ne zna za koga.'],
    koraci: [stigni('vjetrenjaca', 'Dođi do Stare vjetrenjače', 'Od pčelinjaka prati put na zapad. Krila vjetrenjače vide se izdaleka.', 13), stigni('kosnica', 'Nađi Div-košnicu', 'Od vjetrenjače idi na jugozapad, tamo kamo lete velike pčele.', 14),
      { type: 'dostava', title: 'Odnesi med u vjetrenjaču prije nego scuri', label: 'saće meda', icon: '🍯', od: { x: -650, z: 619 }, do: { x: -540, z: 448 }, r: 3, vrijeme: 57,
        propalo: 'Med je iscurio!', how: 'Pčele su ti dale saće. Uzmi ga ispred Div-košnice ([E]) i trči ([Shift]) natrag do Stare vjetrenjače.' }],
    hvala: ['Mirišeš na med! Pčele su te primile u obitelj, kao i Munju.'],
  },
  {
    posao: 'obiđi šumu, nađi kamenog psa i odgovori na Mrazekova pitanja.',
    kraj: 'gljive', id: 'dv_mraz', name: 'Travar Mrazek', role: 'zna sve o gljivama', emoji: '🍄', look: { shirt: 0x7a5a9a, pants: 0x3a3428, skin: 0xd8a179, hair: 0xd8d0c4, hat: 0xb03a2f },
    naslov: 'Šapat Kralja gljiva',
    intro: ['Aha, gost! Gljive su mi već javile da dolaziš. Mrazek, travar.', 'Munja se u ovoj šumi izgubila. Kralj gljiva joj je svijetlio dok nije našla put.'],
    idle: ['Ništa ne jedi! Prvo pitaj mene.', 'Crna bara nije zla, samo je blatna.'],
    koraci: [stigni('kralj', 'Pokloni se Kralju gljiva', 'Od kućice na panju prati put na zapad. Kralj je najveća crvena gljiva u šumi.', 14), stigni('bara', 'Prijeđi most na Crnoj bari', 'Bara je jugozapadno od Kralja gljiva. Preko nje vodi drveni most, stani na njega.', 14)],
    naKraju: [{ type: 'riddle', title: 'Odgovori na Mrazekova pitanja', count: 3, how: 'Mrazek čeka kod vatre u taboru „Kućica na panju”. Pritisni [E] i odgovori na tri pitanja o gljivama.', riddles: [
      { q: 'U šumi raste prekrasna crvena gljiva. Što ćeš s njom?', options: ['Pogledati je i ostaviti', 'Probati mali zalogaj', 'Dati je prijatelju'], answer: 0, hint: 'Nepoznatu gljivu nitko ne jede, ni pas ni čovjek.' },
      { q: 'Ima jednu nogu i klobuk, a nikamo ne ide. Što je to?', options: ['Gljiva', 'Strašilo', 'Čaplja'], answer: 0, hint: 'Gledaš ih cijelo vrijeme!' },
      { q: 'Kada gljive najradije rastu?', options: ['Poslije kiše', 'Na najvećoj vrućini', 'Kad zapuše jak vjetar'], answer: 0, hint: 'Vole vlagu i hlad.' },
    ] }],
    hvala: ['Kralj ti je kimnuo klobukom? Meni je trebalo deset godina!'],
  },
];
const MARA_LOOK = { shirt: 0x8a4a6a, pants: 0x3f3a44, skin: 0xe0b48c, hair: 0x6b3f22, hat: 0xd9b36a };
DV_NPCS.push(
  {
    id: 'dv_mara', name: 'Kartografkinja Mara', role: 'crta kartu velike Divljine', kind: 'human', emoji: '🗺️',
    x: 8.5, z: 9, ry: Math.PI, region: 'divljina', quest: 'dv_krajevi', quest2: 'dv_munja', look: MARA_LOOK,
    idle: ['Osam krajeva, osam tabora, a na karti još toliko praznih mjesta!', 'Do tabora vode putevi. Kad jednom stigneš, možeš se vratiti brzim putovanjem s karte.'],
    intro: [
      'Znaš li da Divljina ne završava iza brežuljaka? Ima još osam krajeva: snijeg, prašuma, kristali, kanjon, dine, veliko jezero, cvjetna polja i gljivlja šuma!',
      'Prva ih je obišla psica Munja. Kreni njezinim tragom: nađi tabore i zapiši ih na moju kartu.',
    ],
    intro2: [
      'Svih osam ljudi javilo mi je svoj dio priče. Munja je u svakom kraju ostavila kamene pse, da nitko više ne zaluta.',
      'Dotakni ih barem dvanaest, pa stani u Kameni krug u prašumi. Mislim da nas tamo čeka njezina zadnja poruka.',
    ],
    thanks: ['Karta je potpuna, a Munjina priča ispričana do kraja. Sad si i ti {pravi tragač|prava tragačica}!'],
    busy: ['Prati puteve i gledaj kartu. Svaki tabor ima vatru i zastavu.'],
  },
  ...LJUDI.map((l) => ({
    id: l.id, name: l.name, role: l.role, kind: 'human', emoji: l.emoji, ...uz(`tab_${l.kraj}`, 3.4, 5), ry: 0, region: 'divljina', quest: `dv_q_${l.kraj}`, look: l.look,
    idle: l.idle, intro: l.intro, thanks: l.hvala, busy: ['Vrati se kad obiđeš sve. Na karti ti je označeno kamo.'],
  })),
);

// koraci prva četiri questa su zastavice koje postavlja gradnja.js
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
        how: '🎒 na traci → Gradnja → Farma → Gredica, i gredica ide na traku (treba 2 daske i 2 zemlje, zemlju prodaje Stipe). Pa stani uz gredicu i pritisni [E] da posadiš sjeme (sjeme daju grmovi, a prodaje ga i Stipe).' },
      { type: 'flag', title: 'Uberi prvi urod', flag: 'dv_berba', region: 'divljina', x: 35, z: 69.5,
        how: 'Mrkva raste 6 minuta (uz vodu dvostruko brže). Kad gredica zazeleni i pokaže mrkve, pritisni [E].' },
      { type: 'flag', title: 'Sagradi kokošinjac', flag: 'dv_kokosi', region: 'divljina', x: 35, z: 69.5,
        how: '🎒 na traci → Gradnja → Farma → Kokošinjac (8 dasaka, 6 slame). Kokoši nahrani klipom kukuruza ([E]).' },
    ],
    reward: { bones: 140, xp: 160 },
    done: 'Farma radi! Jaja, mrkve i kolači. Stipe je ponosan.',
  },
  ...NAP_QUESTS,
];

DV_NPCS.push(...CUDA_NPCS);

DV_QUESTS.push(
  ...CUDA_QUESTS,
  {
    id: 'dv_krajevi', region: 'divljina', title: 'Karta osam krajeva', giver: 'dv_mara',
    text: 'Obiđi tabore u svim krajevima velike Divljine.',
    steps: [
      { type: 'flag', title: 'Nađi prva 3 tabora', flag: 'dv_tabora_3', region: 'divljina', cilj: 'tabor', x: M_.tab_kanjon.x, z: M_.tab_kanjon.z,
        how: 'Od Vatrišta idu utabani putevi. Najbliži su Rudarski tabor na istoku i Kućica na panju na zapadu, a Planinarski dom je na sjeveru. Redoslijed biraš ti.' },
      { type: 'flag', title: 'Nađi svih 8 tabora', flag: 'dv_tabora_8', region: 'divljina', cilj: 'tabor', x: M_.tab_more.x, z: M_.tab_more.z,
        how: 'Još neotkrivene tabore na velikoj karti ([M]) vidiš kao 🔒. Svaki tabor ima vatru, zastavu i lika koji zna dio Munjine priče.' },
      { type: 'talk', title: 'Javi se Mari na Vatrištu', npc: 'dv_mara', how: 'Mara stoji kod Vatrišta. Najbrže je brzim putovanjem s karte ([M]).' },
    ],
    reward: { bones: 220, xp: 260 },
    done: 'Osam tabora na karti! U svaki se sada možeš vratiti brzim putovanjem.',
  },
  ...LJUDI.map((l) => ({
    id: `dv_q_${l.kraj}`, region: 'divljina', title: l.naslov, giver: l.id,
    text: `${KRAJ[l.kraj].name}: ${l.posao}`,
    steps: [...l.koraci, kip(l.kraj), ...(l.naKraju || []), { type: 'talk', title: `Vrati se u tabor (${l.name})`, npc: l.id, how: `${l.name} čeka kod vatre u taboru „${M_[`tab_${l.kraj}`].name}”.` }],
    reward: { bones: 110, xp: 130 },
    done: `${KRAJ[l.kraj].name}: još jedan dio Munjine priče je zapisan.`,
  })),
  {
    id: 'dv_munja', region: 'divljina', title: 'Munjina zadnja poruka', giver: 'dv_mara',
    require: { allQuests: ['dv_krajevi', ...LJUDI.map((l) => `dv_q_${l.kraj}`)] },
    text: 'Dotakni 12 kamenih pasa i stani u Kameni krug.',
    steps: [
      { type: 'flag', title: 'Dotakni 12 kamenih pasa', flag: 'dv_kipova_12', region: 'divljina', x: KIPOVI[1].x, z: KIPOVI[1].z,
        how: 'U svakom kraju su tri kamena psa. Koliko si ih {našao|našla} piše gore uz zadatke, a njuh [F] pokaže najbližega na maloj karti.' },
      stigni('krug', 'Stani u Kameni krug', 'Kameni krug je u Staroj prašumi, istočno od Div-hrasta.', 9),
      { type: 'talk', title: 'Ispričaj Mari što si {pronašao|pronašla}', npc: 'dv_mara', how: 'Mara stoji kod Vatrišta, u sredini Divljine.' },
    ],
    reward: { bones: 400, xp: 450 },
    done: 'U krugu piše: „Tko je došao dovde, nikad više nije izgubljen. Munja.” Priča je potpuna!',
  },
);

// vlakići kroz svih osam krajeva
DV_NPCS.push(...VLAK_NPCS);
DV_QUESTS.push(...VLAK_QUESTS);
// letenje avionom i zmajem
DV_NPCS.push(...LET_NPCS);
DV_QUESTS.push(...LET_QUESTS);
// zajednička događanja, štandovi u taborima i skitnice
DV_NPCS.push(...DOG_NPCS);
DV_QUESTS.push(...DOG_QUESTS);
// Sportski svijet
DV_NPCS.push(...SPORT_NPCS);
DV_QUESTS.push(...SPORT_QUESTS);

export const DV_ACHIEVEMENTS = [
  { id: 'dv_krajevi', icon: '🗺️', name: 'Osam krajeva', desc: 'Nađi tabore u svih osam krajeva Divljine.' },
  { id: 'dv_kipovi', icon: '🗿', name: 'Munjin trag', desc: 'Dotakni sva 24 kamena psa.' },
  { id: 'dv_skrinje', icon: '🧰', name: 'Njuška za blago', desc: 'Otvori svih 16 tragačkih škrinja u Divljini.' },
  { id: 'dv_sve', icon: '🌍', name: 'Nema više bijelih mjesta', desc: 'Otkrij sva zanimljiva mjesta u Divljini.' },
  { id: 'dv_dosao', icon: '🌲', name: 'U divljini', desc: 'Dođi u Divljinu.' },
  { id: 'dv_drvosjeca', icon: '🌳', name: 'Šapa drvosječa', desc: 'Sruši prvo stablo grebanjem.' },
  { id: 'dv_dom', icon: '🏡', name: 'Moj dom', desc: 'Uzmi svoju parcelu u Divljini.' },
  { id: 'dv_graditelj', icon: '🔨', name: 'Graditelj', desc: 'Postavi 50 dijelova na svojoj parceli.' },
  { id: 'dv_zlatna_noc', icon: '🌙', name: 'Zlatna noć', desc: 'Sačuvaj sve zalihe kroz noć i otjeraj barem jednu sjenu.' },
  { id: 'dv_kat', icon: '🏰', name: 'Na katu', desc: 'Sagradi pod na drugom katu i popni se stepenicama.' },
  ...NAP_ACHIEVEMENTS,
  ...CUDA_ACHIEVEMENTS,
  ...VLAK_ACHIEVEMENTS,
  ...LET_ACHIEVEMENTS,
  ...DOG_ACHIEVEMENTS,
  ...SPORT_ACHIEVEMENTS,
];
