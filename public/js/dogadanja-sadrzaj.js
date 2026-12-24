// Zajednička događanja: zone i brzo putovanje do igrališta, likovi, zadaci i postignuća.
// Ne uvozi content.js (content.js uvozi divljina-sadrzaj.js, a on ovo).
import { IGRALISTA, TABORI } from './divljina-krajevi.js';
import { DOGADANJA, IGRALISTE, dolazak } from './dogadanja-podaci.js';
import { TRGOVCI_NPCS } from './trgovci-podaci.js';

const TAB = Object.fromEntries(TABORI.map((t) => [t.kraj, t]));

// ploča događanja i Glasnica Vita na Vatrištu
export const VATRISTE_DOG = { ploca: { x: -11, z: 14.5 }, vita: { x: -8, z: 14 } };

const ZANIMLJIVO = {
  snijeg: 'Jeti je biće iz himalajskih priča. Nitko ga nije našao, ali tragove medvjeda u snijegu mnogi zamijene za njegove.',
  prasuma: 'Vatri trebaju tri stvari: gorivo, zrak i toplina. Vatrogasac ugasi požar čim joj oduzme jednu od njih.',
  kristal: 'Zvijezde padalice najbolje se vide u kolovozu, kad Zemlja prolazi kroz prašinu jednog kometa.',
  kanjon: 'Hrtovi su najbrži psi: trče i 70 kilometara na sat, brže od auta u gradu.',
  dine: 'Arheolozi zemlju miču kistom i žličicom, da ne oštete ono što je skriveno.',
  jezero: 'Plastična boca u prirodi traje stotinama godina. U pravoj kanti od nje nastane nova stvar.',
  krijes: 'Krijesovi se u Slavoniji pale na Ivanje, u najkraćoj noći u godini.',
  cvijet: 'Border koliji ovce tjeraju pogledom: sagnu se, gledaju i polako prilaze.',
  gljive: 'Psi čuju ritam! Neki mašu repom baš u taktu glazbe.',
};
export const DOG_ZONE = IGRALISTA.map((a) => ({ id: `dv_${a.id}`, kraj: a.kraj, name: a.name, rect: [a.x - 14, a.z - 14, a.x + 14, a.z + 14], color: '#ffb35c', fact: ZANIMLJIVO[a.v] }));
export const DOG_FAST_TRAVEL = IGRALISTA.map((a) => ({ skupina: 'Događanja', id: `dv_${a.id}`, region: 'divljina', zone: `dv_${a.id}`, name: a.name, icon: a.icon, ...dolazak(a.v) }));

const izgled = (shirt, pants, skin, hair, extra = {}) => ({ shirt, pants, skin, hair, ...extra });
const rub = (v, kut, d = 2.6) => {
  const a = IGRALISTE[v];
  return { x: Math.round((a.x + Math.sin(kut) * (a.r + d)) * 10) / 10, z: Math.round((a.z + Math.cos(kut) * (a.r + d)) * 10) / 10, ry: kut + Math.PI };
};

export const DOG_NPCS = [
  {
    id: 'dv_vita', name: 'Glasnica Vita', role: 'javlja što se događa', kind: 'human', emoji: '📯',
    ...VATRISTE_DOG.vita, ry: 2.6, region: 'divljina', quest: 'dv_dog_druzina', quest2: 'dv_trgovci', dogadanja: true,
    look: izgled(0xd0402a, 0x2a3a6a, 0xf0c8a0, 0xc98a4a, { hat: 0xffd23f, scarf: 0x2a3a6a }),
    intro: [
      'Tu-tu-tuuu! Ja sam Vita i javljam što se događa u Divljini. Svakih nekoliko minuta negdje zatreba pomoć: jeti plače, gori šuma, ovce bježe…',
      'Tada dolaze svi psi odjednom. Što nas je više, to je veselije, a na kraju svatko dobije svoju škrinju. Nitko nikome ništa ne uzima!',
    ],
    intro2: [
      'Znaš li da u svakom taboru sada stoji štand? Osam trgovaca, a svaki prodaje nešto drugo.',
      'Obiđi ih! Sa žetonima koje dobiješ na događanjima kupuješ opremu koje nema nigdje drugdje.',
    ],
    idle: ['Na ploči pokraj mene piše što je sljedeće. Možeš i {sam|sama} pozvati sve pse!', 'Kad čuješ trubu, dodirni „Kreni” i odmah si tamo.'],
    busy: ['Pogledaj ploču pokraj mene. Ako se baš ništa ne događa, ti pozovi društvo!'],
    thanks: ['Kakva družina! Uz takve pse Divljina nikad ne spava.'],
  },
  {
    id: 'dv_nela', name: 'Vatrogaskinja Nela', role: 'čuva prašumu od požara', kind: 'human', emoji: '🧯',
    ...rub('prasuma', 0.5), region: 'divljina', quest: 'dv_vjedra',
    look: izgled(0xc8342a, 0x2a2a32, 0xe0b48c, 0x3a2416, { hat: 0xf2d04b }),
    intro: ['Dobro da si tu! Prašuma je suha, a meni pucaju ručke na vjedrima.', 'Donesi mi užad i grančice za nove ručke. A kad zagori, trebat će mi i tvoje šape.'],
    idle: ['Vatra se ne igra, zato se mi igramo vatrogasaca: vjedro, trk, pljus!', 'Najbrži pas u mojoj brigadi? Možda baš ti.'],
    thanks: ['Vjedra su čitava, a šuma zelena. Hvala ti, {kolega|kolegice}!'],
  },
  {
    id: 'dv_dorotea', name: 'Pastirica Dorotea', role: 'broji ovce i opet zaspi', kind: 'human', emoji: '🐑',
    ...rub('cvijet', 0.6), region: 'divljina', quest: 'dv_ovcar',
    look: izgled(0xf2ede0, 0x6a8a4a, 0xf0c8a8, 0xa0522d, { hat: 0xe3c77a, scarf: 0x5a8ad0 }),
    intro: ['Jedna, dvije, tri… Zijev! Kad god ih brojim, zaspim, a one pobjegnu.', 'Donesi im travke da ih namamimo. A onda mi pomozi da ih vratimo u tor.'],
    idle: ['Ovcu ne juriš. Staneš iza nje i ona sama ode kamo treba.', 'Dva psa rade kao vrata: jedan slijeva, jedan zdesna.'],
    thanks: ['Sve su u toru! Sad mogu… zijev… mirno brojati.'],
  },
  {
    id: 'dv_dani', name: 'Plesač Đani', role: 'glavni na podiju', kind: 'human', emoji: '🕺',
    ...rub('gljive', 2.7), region: 'divljina', quest: 'dv_ploca',
    look: izgled(0x8a3ad0, 0x1a1a2a, 0xd8a179, 0x1a1410, { hat: 0xff5aa0 }),
    intro: ['Podij je spreman, svjetla su spremna, a ploča… ostala je u taboru! Bez nje nema glazbe.', 'Donesi je, ali trči: na suncu se savije kao palačinka.'],
    idle: ['Crveno, žuto, zeleno, plavo! Šape same znaju.', 'Tko pogriješi boju, samo pleše dalje.'],
    thanks: ['To je bio ples! Od danas si {kralj|kraljica} podija.'],
  },
  {
    id: 'dv_mila', name: 'Čuvarica jezera Mila', role: 'pazi na ribe i ptice', kind: 'human', emoji: '♻️',
    ...rub('jezero', 2.1, 3), region: 'divljina', quest: 'dv_cisto',
    look: izgled(0x3aa08a, 0xe0d8c0, 0xc68a5a, 0x2a1a12, { hat: 0xf2f2f2 }),
    intro: ['Vidiš li što vjetar nanese u jezero? Vrećice, boce, stare čizme… Ribe se ljute.', 'Donesi mi školjke za ogradu oko gnijezda, pa dođi i na veliko čišćenje.'],
    idle: ['Što ne baciš, ne moraš ni skupljati. Jednostavno, zar ne?', 'Pas može nositi tri komada odjednom. Tri! Ja jedva dva.'],
    thanks: ['Voda se opet vidi do dna. Ribe ti mašu perajama!'],
  },
  // dva psa koji stalno putuju po Divljini (dogadanja.js ih vodi po putevima)
  {
    id: 'dv_ferdo', name: 'Poštar Ferdo', role: 'nosi poštu po Divljini', kind: 'dog', emoji: '📬', x: 0, z: -40, ry: 0, region: 'divljina', skitnica: 0,
    dogDef: { id: 'ferdo', name: 'Ferdo', colors: { coat: 0xe8c890, light: 0xfaf2e0, dark: 0xa8783a, ear: 0xc08a4a, eye: 0x3a2414, nose: 0x2a1d18 }, look: { pattern: 'patch', ears: 'floppy', tail: 'curl', fluff: 1.05, size: 0.95 } },
    idle: ['Vau, pošta! Jučer sam dostavio pismo i vjeverici.', 'Od Vatrišta do svih tabora vode putevi. Ja ih znam napamet, i noću.', 'Zvonko sa svojim kolima svakih je deset minuta negdje drugdje. Pitaj Vitu, ona zna gdje.'],
  },
  {
    id: 'dv_luna', name: 'Skitnica Luna', role: 'vidjela je sve krajeve', kind: 'dog', emoji: '🌙', x: -80, z: 4, ry: 0, region: 'divljina', skitnica: 1,
    dogDef: { id: 'luna', name: 'Luna', colors: { coat: 0x5a6478, light: 0xe8ecf2, dark: 0x2e3442, ear: 0x3e4658, eye: 0x7ab8e0, nose: 0x1a1a20 }, look: { pattern: 'patch', ears: 'pointy', tail: 'saber', fluff: 1.2, size: 1 } },
    idle: ['Ne žurim nikamo, a ipak svuda stignem.', 'Kad je Zvjezdana kiša, legnem na leđa i gledam. Onda ipak potrčim po jednu.', 'U svakom taboru sada je štand. Mene najviše miriše onaj s ribom.'],
  },
  ...TRGOVCI_NPCS,
];

// putevi skitnica: šeću naprijed i natrag (isti sat za sve igrače)
export const SKITNICE = [
  { v: 1.5, tocke: [[1.5, -30], [1.5, -76], [-8, -86], [-10, -130], [-4, -200], [-14, -268]] },
  { v: 1.3, tocke: [[-30, 3], [-80, 3], [-136, -6], [-136, 20], [-160, 24], [-220, 16], [-270, 13.5]] },
];
const PUTOVI = SKITNICE.map(({ v, tocke }) => {
  const l = tocke.slice(1).map((b, i) => Math.hypot(b[0] - tocke[i][0], b[1] - tocke[i][1]));
  return { v, tocke, l, L: l.reduce((a, b) => a + b, 0) };
});
/** Gdje je skitnica u trenutku ms: { x, z, ry }. */
export function skitnicaNa(i, ms) {
  const P = PUTOVI[i];
  const s = ((ms / 1000) * P.v) % (2 * P.L);
  const natrag = s > P.L;
  let d = natrag ? 2 * P.L - s : s;
  let k = 0;
  while (k < P.l.length - 1 && d > P.l[k]) d -= P.l[k++];
  const [ax, az] = P.tocke[k];
  const [bx, bz] = P.tocke[k + 1];
  const q = Math.min(1, d / P.l[k]);
  return { x: ax + (bx - ax) * q, z: az + (bz - az) * q, ry: Math.atan2(bx - ax, bz - az) + (natrag ? Math.PI : 0) };
}

// ------------------------------------------------------------------ zadaci
const POZOVI = 'Ako se to upravo ne događa, pozovi ga s ploče događanja na Vatrištu (pokraj Glasnice Vite).';
const sudjeluj = (v, title) => ({ type: 'flag', title, flag: `dv_dog_${v}`, region: 'divljina', x: dolazak(v).x, z: dolazak(v).z, how: `${DOGADANJA[v].kako} ${POZOVI}` });
const vrati = (npc, ime, gdje) => ({ type: 'talk', title: `Javi se: ${ime}`, npc, how: gdje });
export const DOG_QUESTS = [
  {
    id: 'dv_dog_druzina', region: 'divljina', title: 'Svi na okup!', giver: 'dv_vita',
    text: 'Pomozi na zajedničkim događanjima u Divljini.',
    steps: [
      { type: 'flag', title: 'Pomozi na jednom događanju', flag: 'dv_dog_1', region: 'divljina', x: VATRISTE_DOG.ploca.x, z: VATRISTE_DOG.ploca.z + 1.8,
        how: 'Kad se začuje truba, dodirni „Kreni” na vrhu ekrana (na računalu tipka N). Ne čeka ti se? Pozovi događanje {sam|sama} s ploče na Vatrištu. Pomozi barem dvaput i na kraju otvori svoju škrinju.' },
      { type: 'flag', title: 'Pomozi na tri različita događanja', flag: 'dv_dog_3', region: 'divljina', x: VATRISTE_DOG.ploca.x, z: VATRISTE_DOG.ploca.z + 1.8,
        how: 'Na ploči događanja kvačica stoji uz ona na kojima si već {pomogao|pomogla}. Odaberi neko novo.' },
      vrati('dv_vita', 'Glasnica Vita', 'Vita stoji pokraj ploče događanja na Vatrištu, u sredini Divljine. Najbrže je kartom ([M]).'),
    ],
    reward: { bones: 180, xp: 220 },
    done: 'Tri događanja, jedna družina! Vita ti je zatrubila u čast.',
  },
  {
    id: 'dv_trgovci', region: 'divljina', title: 'Osam štandova', giver: 'dv_vita',
    text: 'Obiđi štandove u taborima Divljine.',
    steps: [
      { type: 'flag', title: 'Pogledaj robu na četiri štanda', flag: 'dv_trg_4', cilj: 'stand', region: 'divljina', x: TAB.kanjon.x, z: TAB.kanjon.z + 11,
        how: 'U svakom taboru štand je na rubu, blizu putokaza. Priđi trgovcu i pritisni [E]. Strelica te vodi do najbližeg štanda na kojem još nisi {bio|bila}.' },
      { type: 'flag', title: 'Pogledaj robu na svih osam štandova', flag: 'dv_trg_8', cilj: 'stand', region: 'divljina', x: TAB.snijeg.x, z: TAB.snijeg.z + 11,
        how: 'Tabore vidiš na velikoj karti ([M]), a do njih vozi i vlakić. Na ploči događanja piše koje si štandove već {obišao|obišla}.' },
      vrati('dv_vita', 'Glasnica Vita', 'Vita stoji pokraj ploče događanja na Vatrištu.'),
    ],
    thanks: ['Svih osam štandova? Sad znaš robu bolje od samih trgovaca!'],
    reward: { bones: 220, xp: 240 },
    done: 'Sad znaš gdje se što kupuje i mijenja u cijeloj Divljini.',
  },
  {
    id: 'dv_dog_sva', region: 'divljina', title: 'Duša družine', giver: 'dv_vita', require: { quest: 'dv_dog_druzina' },
    intro: ['Tri događanja su ti bila malo, je li? Ima ih devet!', 'Pomozi na svakom barem jednom. Onaj tko to uspije, zove se duša družine.'],
    text: 'Pomozi na svih devet zajedničkih događanja.',
    steps: [
      { type: 'flag', title: 'Pomozi na svih devet događanja', flag: 'dv_dog_9', region: 'divljina', x: VATRISTE_DOG.ploca.x, z: VATRISTE_DOG.ploca.z + 1.8,
        how: 'Ploča na Vatrištu pokazuje koja ti još fale. Bilo koje možeš pozvati {sam|sama}, čim prošlo završi.' },
      vrati('dv_vita', 'Glasnica Vita', 'Vita stoji pokraj ploče događanja na Vatrištu.'),
    ],
    thanks: ['Snijeg, vatra, ovce, ples… i svugdje si {pomogao|pomogla}!', 'Ovako dugo trubila sam samo jednom u životu. Tebi u čast.'],
    reward: { bones: 420, xp: 480 },
    done: 'Devet od devet! Ti si duša družine.',
  },
  {
    id: 'dv_vjedra', region: 'divljina', title: 'Vjedra za brigadu', giver: 'dv_nela',
    text: 'Donesi Neli materijal za vjedra i ugasi vatru u prašumi.',
    steps: [
      { type: 'donesi', title: 'Donesi Neli dva užeta i osam grančica', npc: 'dv_nela', treba: [{ kind: 'dv', id: 'uze', n: 2 }, { kind: 'dv', id: 'grancica', n: 8 }],
        lines: ['Čvrsta užad i ravne grančice, baš kako treba!', 'Sad samo čekamo da netko zatrubi. Budi {spreman|spremna}!'],
        how: 'Uže napraviš od travki u torbi (🎒 na traci). Grančice leže oko stabala. Onda razgovaraj s Nelom na rubu Vatrogasne čistine.' },
      sudjeluj('prasuma', 'Pomozi ugasiti vatru u prašumi'),
      vrati('dv_nela', 'Vatrogaskinja Nela', 'Nela stoji na rubu Vatrogasne čistine u Staroj prašumi.'),
    ],
    reward: { bones: 160, xp: 190, treat: 'suseno' },
    done: 'Prašuma je spašena, a ti si {član|članica} vatrogasne brigade.',
  },
  {
    id: 'dv_ovcar', region: 'divljina', title: 'Ovčarska škola', giver: 'dv_dorotea',
    text: 'Donesi travke i vrati ovce u tor.',
    steps: [
      { type: 'donesi', title: 'Donesi Dorotei dvanaest travki', npc: 'dv_dorotea', treba: [{ kind: 'dv', id: 'travka', n: 12 }],
        lines: ['Mmm, svježe! Ovce već mirišu kroz ogradu.', 'Kad opet pobjegnu, a hoće, pokazat ću ti kako se to radi.'],
        how: 'Travke leže po livadi, a daju ih i grmlje i visoka trava kad ih grebeš ([E]). Dorotea stoji na rubu Ovčjeg pašnjaka na Cvjetnim poljima.' },
      sudjeluj('cvijet', 'Pomozi vratiti ovce u tor'),
      vrati('dv_dorotea', 'Pastirica Dorotea', 'Dorotea stoji na rubu Ovčjeg pašnjaka na Cvjetnim poljima.'),
    ],
    reward: { bones: 160, xp: 190, treat: 'buhtla' },
    done: 'Diploma ovčarske škole je tvoja!',
  },
  {
    id: 'dv_ploca', region: 'divljina', title: 'Ploča za ples', giver: 'dv_dani',
    text: 'Donesi gramofonsku ploču iz tabora i zapleši.',
    steps: [
      { type: 'dostava', title: 'Donesi ploču iz tabora na podij', label: 'gramofonska ploča', icon: '💿', od: { x: -322, z: 24 }, do: { x: IGRALISTE.gljive.x, z: IGRALISTE.gljive.z + 13 }, r: 3.5, vrijeme: 40, propalo: 'Ploča se savila na suncu',
        how: 'Ploča je u taboru „Kućica na panju”, zapadno od podija. Uzmi je ([E]) i trči na podij do zelenog svjetla.' },
      sudjeluj('gljive', 'Zapleši na bojama'),
      vrati('dv_dani', 'Plesač Đani', 'Đani stoji na rubu Plesnog podija u Gljivljoj šumi.'),
    ],
    reward: { bones: 160, xp: 190, treat: 'medenjak' },
    done: 'Podij je tvoj! Cijela šuma još pleše.',
  },
  {
    id: 'dv_cisto', region: 'divljina', title: 'Čisto kao suza', giver: 'dv_mila',
    text: 'Donesi školjke i pomozi očistiti jezero.',
    steps: [
      { type: 'donesi', title: 'Donesi Mili šest školjki', npc: 'dv_mila', treba: [{ kind: 'dv', id: 'skoljka', n: 6 }],
        lines: ['Prekrasne su! Gnijezda će imati najljepšu ogradu.', 'A sad jezero. Kad vjetar opet nanese smeće, svi u vodu!'],
        how: 'Školjke leže uz obalu Jezera Zrcalo, južno od Vatrišta. Možeš ih kupiti i kod Ribarice Tonke u Ribarskom selu. Mila stoji na Čistoj obali.' },
      sudjeluj('jezero', 'Pomozi očistiti jezero'),
      vrati('dv_mila', 'Čuvarica jezera Mila', 'Mila stoji na Čistoj obali, južno od Ribarskog sela.'),
    ],
    reward: { bones: 160, xp: 190, treat: 'riblja' },
    done: 'Jezero je čisto, a ribe su ti zahvalne.',
  },
];

export const DOG_ACHIEVEMENTS = [
  { id: 'dog_prvo', icon: '📯', name: 'Zajedno smo jači', desc: 'Pomozi na jednom zajedničkom događanju.' },
  { id: 'dog_sva', icon: '🎊', name: 'Duša družine', desc: 'Pomozi na svih devet zajedničkih događanja u Divljini.' },
  { id: 'dog_grad', icon: '🎻', name: 'Gradska družina', desc: 'Pomozi na sva četiri zajednička događanja u Brodu.' },
  { id: 'dog_slika', icon: '🎨', name: 'Sve ptice Gajne', desc: 'Pomozi Perki dovršiti sliku s pet ptica.' },
  { id: 'dog_fenjeri', icon: '🏮', name: 'Svjetlo koje ne peče', desc: 'Upali svih pet fenjera na Toporkovu proplanku.' },
  { id: 'dog_bacvice', icon: '🧃', name: 'Sok za cijelu školu', desc: 'Pomozi Reziki napuniti svih pet bačvica.' },
  { id: 'dog_jezevi', icon: '🦔', name: 'Laku noć, ježići', desc: 'Pomozi Nedi smjestiti svih pet ježića u kućice.' },
  { id: 'dog_25', icon: '🎟️', name: 'Uvijek pri šapi', desc: 'Pomozi na 25 zajedničkih događanja.' },
  { id: 'dog_poziv', icon: '📣', name: 'Svi ovamo!', desc: 'Pozovi pse na događanje s ploče događanja.' },
  { id: 'trg_svi', icon: '🛒', name: 'Osam štandova', desc: 'Obiđi štandove u svih osam tabora Divljine.' },
  { id: 'trg_zeton', icon: '🧥', name: 'Zaslužena oprema', desc: 'Kupi komad opreme za žetone s događanja.' },
];
