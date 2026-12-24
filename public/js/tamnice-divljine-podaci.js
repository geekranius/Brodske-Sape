// Tamnice u Divljini: podaci (imena, zone, ulazi, nagrade, questovi, istraživač Vid).
// Bez Three.js i bez uvoza content.js, pa ih smiju koristiti content.js, server i testovi.
// Izgled i zagonetke su u tamnice-divljine.js, mehanike u tamnica-mehanike.js,
// a mjesta ulaza na karti u divljina-krajevi.js (ULAZI).
import { ULAZI } from './divljina-krajevi.js';

const ULAZ = Object.fromEntries(ULAZI.map((u) => [u.id, u]));
export const DVT_SPAWN = { x: 0, z: 17, ry: Math.PI };
export const DVT_ZMIN = -70;
export const KLJUC_TREBA = 5; // toliko različitih škrinja otvara Srce Divljine

// p = prefiks zona i zastavica; sobe: tri dvorane; koraci: naslov i uputa za svaku
export const DVT = [
  {
    id: 'dt_krijesnice', ulaz: 'krijesnice', p: 'dkr', icon: '✨', name: 'Krijesnička špilja', loc: 'Krijesničkoj špilji', gdje: 'na sjeveru Hrastove šume', boja: '#26345c',
    sobe: [['lampioni', 'Tri lampiona', '#2c3b66'], ['put', 'Tamni put', '#22304f'], ['zvijezde', 'Zvijezde Velikog psa', '#33406f']],
    cinjenica: 'Krijesnica svijetli trbuhom, a svjetlo je hladno: gotovo ništa se ne pretvori u toplinu.',
    koraci: [
      ['Upali tri lampiona', 'Priđi krijesnici HODOM i ona te prati. Odvedi je do lampiona iste boje. Ako potrčiš, odleti.'],
      ['Prođi tamnim putem', 'Dodirni kamen s okom ([E]) i zapamti svijetla polja. Kad se ugase, prođi istim putem. Njuh ([F]) nakratko pokaže sljedeća polja.'],
      ['Spoji zvijezde i otvori škrinju', 'Dotakni ([E]) kristalne zvijezde od najmanje do najveće, pa otvori škrinju.'],
    ],
    nagrada: { bones: 240, xp: 300, item: 'charm_krijesnica' },
  },
  {
    id: 'dt_medvjed', ulaz: 'medvjed', p: 'dmb', icon: '🐻', name: 'Medvjeđi brlog', loc: 'Medvjeđem brlogu', gdje: 'na sjeveru, gdje šuma prelazi u planinu', boja: '#5a4230',
    sobe: [['medvjed', 'Medvjed koji hrče', '#6a4e38'], ['balvani', 'Kotrljajući balvani', '#5c4634'], ['crtezi', 'Špiljski crteži', '#7a5a40']],
    cinjenica: 'Medvjed zimi drijema i do pet mjeseci, a srce mu tada kuca samo desetak puta u minuti.',
    koraci: [
      ['Skupi tri lonca meda i ne probudi medvjeda', 'Hodaj dok medvjed hrče (💤). Kad se pojavi 👂, stani. Ne trči i ne laj.'],
      ['Prođi kraj balvana', 'Balvani se kotrljaju lijevo i desno. Pričekaj da prođu, pa prijeđi iza njih.'],
      ['Prebroji ribe na zidu i otvori škrinju', 'Na zidovima su nacrtane ribe. Namjesti njihov broj na brojilu ([E]) i povuci polugu. Ptice se ne broje!'],
    ],
    nagrada: { bones: 260, xp: 320, item: 'vest_medvjed' },
  },
  {
    id: 'dt_hrast', ulaz: 'hrast', p: 'dhr', icon: '🌳', name: 'Korijenje starog hrasta', loc: 'Korijenju starog hrasta', gdje: 'u Staroj prašumi na sjeverozapadu', boja: '#4a4a28',
    sobe: [['jezevi', 'Ježeva šetnica', '#55552e'], ['bubnjevi', 'Šuplji panjevi', '#4c4428'], ['gnijezdo', 'Vjeveričino gnijezdo', '#66602f']],
    cinjenica: 'Korijenje velikog hrasta širi se dalje nego njegova krošnja i kroz gljive u tlu razmjenjuje hranu s drugim stablima.',
    koraci: [
      ['Skupi četiri zlatna žira', 'Žirevi su skriveni iza korijenja. Pazi na ježeve: pričekaj da prođu ili ih preskoči ([Skok]).'],
      ['Ponovi pjesmu panjeva', 'Slušaj koji panjevi zasviraju, pa ih zasviraj ([E]) istim redom. Pjesma se svaki put produlji.'],
      ['Popni se do gnijezda i otvori škrinju', 'Doguraj niski i visoki sanduk uz platformu kao stepenice, pa skači ([Skok]) gore.'],
    ],
    nagrada: { bones: 320, xp: 380, item: 'hat_list' },
  },
  {
    id: 'dt_zrcala', ulaz: 'zrcala', p: 'dzr', icon: '💎', name: 'Dvorana zrcala', loc: 'Dvorani zrcala', gdje: 'na Kristalnoj visoravni na sjeveroistoku', boja: '#4a3f78',
    sobe: [['zraka', 'Prva zraka', '#54488a'], ['dvije', 'Dvije zrake', '#4b4180'], ['duga', 'Kristalna duga', '#6a5aa8']],
    cinjenica: 'Kad bijelo svjetlo prođe kroz kristal, razdvoji se na boje duge jer se svaka boja lomi malo drukčije.',
    koraci: [
      ['Dovedi zraku do kristala', 'Okreći zrcala ([E]) dok zraka svjetla ne pogodi ljubičasti kristal. Njuh ([F]) pokaže zrcalo koje treba okrenuti.'],
      ['Dovedi obje zrake', 'Sada su dvije zrake i dva kristala. Prati svaku zraku od izvora.'],
      ['Složi dugu i otvori škrinju', 'Stani na ploče bojama duge: crvena, narančasta, žuta, zelena, plava, ljubičasta.'],
    ],
    nagrada: { bones: 340, xp: 400, item: 'glasses_duga' },
  },
  {
    id: 'dt_rudnik', ulaz: 'rudnik', p: 'drd', icon: '⛏️', name: 'Zaboravljeni rudnik', loc: 'Zaboravljenom rudniku', gdje: 'u Crvenom kanjonu na istoku', boja: '#6a3d28',
    sobe: [['vagoneti', 'Dva vagoneta', '#7a4830'], ['kolica', 'Jureća kolica', '#6c4230'], ['svjetla', 'Rudarske svjetiljke', '#84553a']],
    cinjenica: 'Rudari su nekad u rudnik nosili kanarince: ptica bi prva osjetila loš zrak i tako ih upozorila.',
    koraci: [
      ['Doguraj oba vagoneta na vage', 'Stani iza vagoneta i guraj ga po tračnicama do vage na kraju.'],
      ['Skupi tri plava kristala', 'Kolica jure po tračnicama. Pričekaj da prođu, pa pretrči do kristala.'],
      ['Upali svih pet svjetiljki i otvori škrinju', 'Svaka svjetiljka ([E]) promijeni i dvije susjedne u krugu. Njuh ([F]) kaže koju okrenuti.'],
    ],
    nagrada: { bones: 330, xp: 390, item: 'hat_rudar' },
  },
  {
    id: 'dt_hram', ulaz: 'hram', p: 'dhm', icon: '🌊', name: 'Potopljeni hram', loc: 'Potopljenom hramu', gdje: 'na otoku u Velikom jezeru na jugu (do njega se pliva)', boja: '#2f6a70',
    sobe: [['blokovi', 'Kameni blokovi', '#357880'], ['plima', 'Dvorana plime', '#2c6470'], ['kipovi', 'Četiri kipa', '#418a8c']],
    cinjenica: 'Plimu i oseku stvara Mjesec: svojom privlačnošću dvaput dnevno podiže i spušta more.',
    koraci: [
      ['Pritisni sve tri ploče', 'Doguraj dva kamena bloka na dvije ploče, a na treću stani ti (ili prijatelj).'],
      ['Prijeđi dvoranu plime', 'Kad se voda povuče, trči. Kad počne rasti, skoči ([Skok]) na kameni otok i pričekaj.'],
      ['Okreni kipove prema zdencu i otvori škrinju', 'Svaki kip ([E]) mora gledati u zdenac u sredini. Zlatna strelica pokazuje kamo gleda.'],
    ],
    nagrada: { bones: 360, xp: 420, item: 'collar_skoljka' },
  },
  {
    id: 'dt_kula', ulaz: 'kula', p: 'dku', icon: '🌬️', name: 'Vjetrena kula', loc: 'Vjetrenoj kuli', gdje: 'u Cvjetnim poljima na jugozapadu', boja: '#8a8468',
    sobe: [['vjetar', 'Dvorana vjetra', '#9a9478'], ['vjetrokazi', 'Četiri vjetrokaza', '#8c866c'], ['pera', 'Pera u zraku', '#a8a284']],
    cinjenica: 'Vjetar nosi ime po strani s koje puše: bura i sjever stižu sa sjevera, a jugo s juga.',
    koraci: [
      ['Prođi kroz vjetar', 'Dok puše, stani iza kamenog stupa. Kad se vjetar smiri, trči do sljedećeg.'],
      ['Okreni vjetrokaze na strane svijeta', 'Svaki vjetrokaz ([E]) mora gledati na svoju stranu: S sjever, J jug, I istok, Z zapad. Ulaz je na jugu.'],
      ['Ulovi tri pera i otvori škrinju', 'Ovdje vjetar puše sa strane. Skupi pera između dva naleta.'],
    ],
    nagrada: { bones: 330, xp: 390, item: 'boots_vjetar' },
  },
  {
    id: 'dt_vilinske', ulaz: 'vilinske', p: 'dvi', icon: '🍄', name: 'Vilinske gljive', loc: 'Vilinskim gljivama', gdje: 'u Gljivljoj šumi na zapadu', boja: '#5a3a68',
    sobe: [['mocvara', 'Mekana močvara', '#4a3f58'], ['kolo', 'Vilinsko kolo', '#6a4478'], ['iskre', 'Vilinske iskre', '#7a508a']],
    cinjenica: 'Gljive koje rastu u krugu zovu se vilinsko kolo. Krug se svake godine malo proširi.',
    koraci: [
      ['Prođi kroz močvaru', 'Dodirni kamen s okom ([E]), zapamti čvrsta polja i prođi njima. Ostala su mekana i vraćaju te na početak.'],
      ['Ponovi pjesmu gljiva', 'Slušaj kojim redom gljive zasvijetle, pa ih zasviraj ([E]) istim redom.'],
      ['Odvedi četiri iskre kući i otvori škrinju', 'Vodi iskre HODOM do lampiona iste boje i pazi na ježeve.'],
    ],
    nagrada: { bones: 340, xp: 400, item: 'charm_vila' },
  },
  {
    id: 'dt_ledenica', ulaz: 'ledenica', p: 'dle', icon: '🧊', name: 'Ledenica', loc: 'Ledenici', gdje: 'na Snježnim vrhovima na sjeveru', boja: '#7fb0c8',
    sobe: [['klizi', 'Klizni blok', '#8fc0d8'], ['dva', 'Dva klizna bloka', '#85b6d0'], ['led', 'Zraka kroz led', '#a4d2e6']],
    cinjenica: 'Led je lakši od vode, zato pluta. Da nije tako, jezera bi se zimi smrzavala od dna.',
    koraci: [
      ['Doguraj klizni blok na zvijezdu', 'Gurnut blok klizi dok ne udari u stijenu. Razmisli gdje će stati. Kamen povratka vrati ga na početak.'],
      ['Doguraj oba bloka na zvijezde', 'Jedan blok može poslužiti kao zaustavljač drugome.'],
      ['Otopi led zrakom i otvori škrinju', 'Okreći ledena zrcala ([E]) dok zraka ne pogodi kristal u ledu.'],
    ],
    nagrada: { bones: 380, xp: 440, item: 'boots_led' },
  },
  {
    id: 'dt_srce', ulaz: 'srce', p: 'dsr', icon: '💜', name: 'Srce Divljine', loc: 'Srcu Divljine', gdje: 'u Zlatnim dinama na jugoistoku', boja: '#4a2f6a',
    sobe: [['zrake', 'Zrake srca', '#563a7a'], ['oluja', 'Oluja', '#4a3468'], ['mrak', 'Usamljeni Mrak', '#6a4590']],
    cinjenica: 'Oči pasa u mraku vide mnogo bolje od ljudskih jer imaju sloj koji svjetlo odbije još jednom kroz oko.',
    koraci: [
      ['Dovedi zrake do oba kristala', 'Dva izvora, šest zrcala. Prati jednu po jednu zraku. Njuh ([F]) pomaže.'],
      ['Skupi tri iskre u oluji', 'Između naleta vjetra trči od stupa do stupa i pokupi iskre.'],
      ['Razveseli Mraka i otvori škrinju', 'Mrak je velika sjena koja se boji tame. Odvedi mu pet svjetala u boji do lampiona oko njega.'],
    ],
    nagrada: { bones: 800, xp: 900, item: 'hat_srce' },
  },
];
export const DVT_PO_ID = Object.fromEntries(DVT.map((t) => [t.id, t]));
export const DVT_IDS = DVT.map((t) => t.id);

for (const t of DVT) {
  const u = ULAZ[t.ulaz];
  const nx = Math.sin(u.ry);
  const nz = Math.cos(u.ry);
  t.entrance = { region: 'divljina', x: u.x, z: u.z, ry: u.ry, r: 5.4, out: { x: u.x + nx * 4.6, z: u.z + nz * 4.6, ry: u.ry } };
  t.flags = { enter: `${t.p}_usao`, g1: `${t.p}_g1`, g2: `${t.p}_g2`, chest: `${t.p}_skrinja` };
}

export const DVT_ZONES = Object.fromEntries(DVT.map((t) => [t.id, [
  { id: `${t.p}_ulaz`, name: `${t.name}: ulaz`, rect: [-12.5, 10, 12.5, 25], color: t.boja },
  ...t.sobe.map(([id, name, color], i) => ({ id: `${t.p}_${id}`, name, rect: [-12.5, [-16, -42, -72][i], 12.5, [10, -16, -42][i]], color })),
  { id: t.id, name: t.name, rect: [-120, -120, 120, 120], color: t.boja },
]]));
export const DVT_SPAWNS = Object.fromEntries(DVT.map((t) => [t.id, DVT_SPAWN]));
export const DVT_LIMITS = Object.fromEntries(DVT.map((t) => [t.id, { minX: -15, maxX: 15, minZ: DVT_ZMIN - 3, maxZ: 28 }]));
export const DVT_FLAGS = Object.fromEntries(DVT.map((t) => [t.id, t.flags.enter]));
// „Dobrodošao u …” (akuzativ; loc je „u Krijesničkoj špilji”)
const KAMO = { dt_krijesnice: 'Krijesničku špilju', dt_zrcala: 'Dvoranu zrcala', dt_kula: 'Vjetrenu kulu', dt_ledenica: 'Ledenicu' };
export const DVT_REGION_INFO = Object.fromEntries(DVT.map((t) => [t.id, { name: t.name, short: t.name, loc: t.loc, kamo: KAMO[t.id] || t.name, icon: t.icon, lockHint: `Ulaz je u Divljini, ${t.gdje}.` }]));

// mjesta ulaza na karti Divljine: otkriće, zanimljivost i brzo putovanje
export const DVT_ULAZ_ZONE = DVT.map((t) => ({
  id: `${t.p}_mjesto`, ulaz: true, name: `Ulaz: ${t.name}`, color: t.boja, fact: t.cinjenica,
  rect: [t.entrance.x - 9, t.entrance.z - 9, t.entrance.x + 9, t.entrance.z + 9],
}));
export const DVT_FAST_TRAVEL = [
  ...DVT.map((t) => ({ skupina: 'Ulazi u tamnice', id: `${t.p}_mjesto`, region: 'divljina', zone: `${t.p}_mjesto`, name: t.name, icon: t.icon, ...t.entrance.out })),
  ...DVT.map((t) => ({ id: `${t.p}_ulaz`, region: t.id, zone: `${t.p}_ulaz`, name: `${t.name}: ulaz`, icon: t.icon, ...DVT_SPAWN })),
];

const it = (id, slot, rarity, name, icon, desc, attrs, stats, extra = {}) => [id, { id, slot, rarity, name, icon, desc, attrs, stats, ...extra }];
export const DVT_ITEMS = Object.fromEntries([
  it('charm_krijesnica', 'charm', 'rare', 'Krijesnica u staklu', '🏮', 'Njuh +1. Njuh +10%, XP +5%. Iz Krijesničke špilje.', { njuh: 1 }, { sniff: 1.1, xp: 1.05 }),
  it('vest_medvjed', 'vest', 'rare', 'Medvjeđi plišani prsluk', '🧸', 'Snaga +1. +2 mjesta u torbi, lavež +12%. Medvjed ga je zaboravio u brlogu.', { snaga: 1 }, { bag: 2, bark: 1.12 }),
  it('hat_list', 'hat', 'epic', 'Kapa od hrastova lišća', '🍃', 'Njuh +1, Spretnost +1. Njuh +10%, skok +6%. Isplele su je vjeverice.', { njuh: 1, spretnost: 1 }, { sniff: 1.1, jump: 1.06 }),
  it('glasses_duga', 'glasses', 'epic', 'Naočale duginih boja', '🌈', 'Pamet +1, Šarm +1. XP +8%, čitaš rune i skrivene tragove. Iz Dvorane zrcala.', { pamet: 1, sarm: 1 }, { xp: 1.08 }, { flags: ['read'] }),
  it('hat_rudar', 'hat', 'epic', 'Rudarska kaciga', '⛑️', 'Snaga +1, Izdržljivost +1. Kosti +10%, kopanje brže. Iz Zaboravljenog rudnika.', { snaga: 1, izdrzljivost: 1 }, { bones: 1.1 }, { flags: ['fastdig'] }),
  it('collar_skoljka', 'collar', 'epic', 'Ogrlica od školjki', '🐚', 'Izdržljivost +1, Šarm +1. Plivanje +35%, njuh +8%. Iz Potopljenog hrama.', { izdrzljivost: 1, sarm: 1 }, { swim: 1.35, sniff: 1.08 }),
  it('boots_vjetar', 'boots', 'epic', 'Vjetrene čizmice', '🌬️', 'Spretnost +2. Brzina +9%, skok +6%. Iz Vjetrene kule.', { spretnost: 2 }, { speed: 1.09, jump: 1.06 }),
  it('charm_vila', 'charm', 'epic', 'Vilinska kapica', '🍄', 'Šarm +1, Njuh +1. Njuh +5%, dvostruka šansa za rijetke nalaze. Dar vilinskog kola.', { sarm: 1, njuh: 1 }, { sniff: 1.05 }, { flags: ['lucky'] }),
  it('boots_led', 'boots', 'epic', 'Čizmice ledolomca', '❄️', 'Snaga +1, Izdržljivost +1. Skok +12%, blato te ne usporava. Iz Ledenice.', { snaga: 1, izdrzljivost: 1 }, { jump: 1.12 }, { flags: ['mud'] }),
  it('hat_srce', 'hat', 'legendary', 'Kruna Divljine', '👑', 'Sve osobine +1. XP i kosti +10%, njuh +8%. Dar Mraka, koji se više ne boji tame.', { snaga: 1, spretnost: 1, izdrzljivost: 1, njuh: 1, pamet: 1, sarm: 1 }, { xp: 1.1, bones: 1.1, sniff: 1.08 }),
]);

export const DVT_ACHIEVEMENTS = [
  ...DVT.map((t) => ({ id: t.id, icon: t.icon, name: t.name, desc: `Otvori škrinju: ${t.name}.` })),
  { id: 'dt_sve', icon: '🗺️', name: 'Istraživač podzemlja', desc: 'Otvori škrinje svih deset tamnica u Divljini.' },
];

const VID_LOOK = { shirt: 0x8a5a2a, pants: 0x3a3f4a, skin: 0xd9a97e, hair: 0x3a2a1e, hat: 0xd9b45a, scarf: 0x3f8a8a };
export const DVT_NPCS = [
  {
    id: 'dv_vid', name: 'Istraživač Vid', role: 'crta kartu podzemlja', kind: 'human', emoji: '🔦',
    x: -8.5, z: 7, ry: Math.PI - 0.9, region: 'divljina', quest: 'dt_karta', look: VID_LOOK,
    idle: ['Divljina je šuplja kao sir! Deset ulaza sam našao, a unutra sam zapeo već na prvom.', 'U tamnicama nema čudovišta, samo zagonetke. Tko pogriješi, krene ispočetka i nikom ništa.', 'Škrinje se svaki dan ponovno napune, a zagonetke se malo promijene.'],
    intro: [
      'Hej, njuško! Ja sam Vid. Crtam kartu podzemlja Divljine i treba mi netko s dobrim šapama.',
      'Deset je tamnica: neke su blizu, u šumi na sjeveru, a neke na samom kraju svijeta. Uđi u koju god želiš, sve su otvorene.',
      'Samo jedna je zaključana: Srce Divljine. Kažu da se otvori psu koji donese svjetlo iz pet drugih.',
    ],
    thanks: ['Srce Divljine kuca! A Mrak se više ne boji tame. Ovu kartu potpisujemo zajedno.'],
    busy: ['Najbliže su Krijesnička špilja i Medvjeđi brlog, obje na sjeveru.'],
    // koristi se samo dok je zadnja tamnica zaključana
    lockedLines: ['Srce Divljine traži svjetlo iz pet škrinja. Otvori još koju!'],
  },
];

const DVORANE_Z = [-12, -38, -64]; // vrata prve i druge dvorane, škrinja
/** Najbliža tamnica čija škrinja još nije otvorena (Srce tek kad ima ključ). */
export function sljedecaTamnica(progress, pos = null) {
  const ima = (t) => progress.tamnice?.[t.id]?.firstDone || (t.id === 'dt_srce' && !progress.flags?.dt_kljuc);
  const d = (t) => (pos ? Math.hypot(t.entrance.x - pos.x, t.entrance.z - pos.z) : DVT.indexOf(t));
  return DVT.filter((t) => !ima(t)).sort((a, b) => d(a) - d(b))[0] || null;
}

/** Pas je u tamnici čija škrinja još čeka: sljedeća zatvorena vrata ili škrinja, umjesto puta natrag van. */
export function daljeUTamnici(progress, regija, zatvorena) {
  const t = DVT.find((x) => x.id === regija);
  if (!t || progress.tamnice?.[t.id]?.firstDone) return null;
  const k = zatvorena(t.flags.g1) ? 0 : zatvorena(t.flags.g2) ? 1 : 2;
  return { x: 0, z: DVORANE_Z[k], label: t.koraci[k][0], region: t.id };
}

const quest = (t, i) => ({
  id: t.id, region: 'divljina', title: t.name, giver: 'dv_vid', coop: true, soloOk: true,
  require: t.id === 'dt_srce' ? { anyFlag: ['dt_kljuc'] } : { quest: i ? DVT[i - 1].id : 'dv_sape' },
  text: `Tamnica „${t.name}” je ${t.gdje}. Tri dvorane i škrinja na kraju. Bez borbe, a možeš i bez društva.`,
  intro: [`Sljedeća na mojoj karti je tamnica „${t.name}”, ${t.gdje}.`, 'Tri dvorane sa zagonetkama i škrinja na kraju. Ideš li pogledati?'],
  lockedLines: [t.id === 'dt_srce' ? 'Srce Divljine traži svjetlo iz pet škrinja. Otvori još koju tamnicu, pa se vrati.'
    : i ? `Na mojoj karti prvo je na redu tamnica „${DVT[i - 1].name}”.` : 'Prvo pomozi mlinaru Stipi i napravi šapice od pruća, pa se vrati.'],
  steps: [
    { type: 'flag', title: `Uđi: ${t.name}`, flag: t.flags.enter, region: 'divljina', x: t.entrance.out.x, z: t.entrance.out.z, how: `Ulaz je ${t.gdje}. Oznaka ${t.icon} lebdi iznad njega. Stani pred ulaz i pritisni [E].` },
    ...t.koraci.map(([title, how], k) => ({ type: 'flag', title, how, flag: [t.flags.g1, t.flags.g2, t.flags.chest][k], region: t.id, x: 0, z: DVORANE_Z[k] })),
  ],
  reward: t.id === 'dt_srce' ? { bones: 400, xp: 500, skillPoint: 2 } : { bones: 120, xp: 150 },
  done: t.id === 'dt_srce' ? 'Mrak ima svoje svjetlo, a Divljina opet kuca.' : `Tamnica „${t.name}” je na Vidovoj karti!`,
});

export const DVT_QUESTS = [
  {
    id: 'dt_karta', region: 'divljina', title: 'Karta podzemlja', giver: 'dv_vid', coop: true, soloOk: true,
    text: 'Istraživač Vid crta kartu tamnica u Divljini. Otvori škrinje, skupi svjetlo iz pet njih i otključaj Srce Divljine.',
    steps: [
      { type: 'flag', title: 'Otvori prvu škrinju', flag: 'dt_prva', cilj: 'tamnica', region: 'divljina', x: DVT[0].entrance.out.x, z: DVT[0].entrance.out.z, how: 'Najbliža je Krijesnička špilja na sjeveru Hrastove šume, ali vrijedi bilo koja tamnica u Divljini.' },
      { type: 'flag', title: 'Otvori škrinje triju tamnica', flag: 'dt_tri', cilj: 'tamnica', region: 'divljina', x: DVT[1].entrance.out.x, z: DVT[1].entrance.out.z, how: 'Strelica vodi do najbliže tamnice čiju škrinju još nisi {otvorio|otvorila}. Ulaze pokazuje i karta (T).' },
      { type: 'flag', title: 'Otvori škrinje pet tamnica', flag: 'dt_kljuc', cilj: 'tamnica', region: 'divljina', x: DVT[8].entrance.out.x, z: DVT[8].entrance.out.z, how: 'Strelica vodi do najbliže neotvorene škrinje. U svakom kraju Divljine je barem jedna tamnica.' },
      { type: 'flag', title: 'Otvori škrinju u Srcu Divljine', flag: 'dsr_skrinja', region: 'divljina', x: DVT[9].entrance.out.x, z: DVT[9].entrance.out.z, how: 'Srce Divljine je u Zlatnim dinama na jugoistoku. Pet svjetala iz škrinja otvara njegova vrata.' },
      { type: 'talk', title: 'Javi se Vidu', npc: 'dv_vid' },
    ],
    reward: { bones: 600, xp: 700, skillPoint: 1 },
    done: 'Karta podzemlja je gotova, a na njoj je i otisak tvoje šape.',
  },
  ...DVT.map(quest),
];

/** Koliko je različitih tamnica Divljine pas prošao. */
export const brojSkrinja = (progress) => DVT_IDS.filter((id) => progress?.tamnice?.[id]?.firstDone).length;
