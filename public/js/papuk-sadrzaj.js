// Papuk: zimska planina. Zone (otkrića sa zanimljivostima), likovi, questovi, kosti, poučne ploče,
// zimski sportovi s medaljama i Zimske igre (više pasa se natječe istovremeno).
// Ne uvozi content.js (content.js uvozi ovo), pa nema kružnog uvoza.
import { MJESTA, PISTE, SKOK, ZAPREGA, LED, PARK, CURLING_PAPUK } from './papuk-teren.js';
import { BOB } from './bob-staza.js';

export const PAPUK_SPAWN = { x: -30, z: 116, ry: Math.PI };
// Papuk se otvara s Dilja: spašavateljica Lana čeka kod planinarskog doma
export const PAPUK_ULAZ_DILJ = { x: -1, z: 31 };
export const PAPUK_POVRATAK_DILJ = { x: -2, z: 34, ry: 0 };

export const PAPUK_ZONES = [
  { id: 'papuk_dolazak', name: 'Dolina pod Papukom', rect: [-46, 108, -14, 128], color: '#e8eef5',
    fact: 'Papuk je gora u Slavoniji. Njegov najviši vrh, koji se također zove Papuk, visok je 953 m.' },
  { id: 'papuk_dom', name: 'Skijaški dom', rect: [-22, 90, 4, 114], color: '#b08a5a',
    fact: 'Svaka snježna pahulja ima šest krakova, ali ne postoje dvije potpuno iste.' },
  { id: 'papuk_djeca', name: 'Dječje sanjkalište', rect: [16, 84, 34, 100], color: '#f2f6fa',
    fact: 'Snijeg je pun zraka, pa dobro grije. Zato je u iglu puno toplije nego vani na vjetru.' },
  { id: 'papuk_arena', name: 'Ledena arena', rect: [38, 84, 99, 126], color: '#bfe3f2',
    fact: 'Led je lakši od vode pa pluta. Zato se jezera smrzavaju odozgo, a ribe mirno prezime ispod leda.' },
  { id: 'papuk_spilja', name: 'Ulaz u Ledenu špilju', rect: [-114, 72, -94, 90], color: '#9fc4d8',
    fact: 'U špiljama kapljice vode tisućama godina grade sige: stalaktite odozgo i stalagmite odozdo.' },
  { id: 'papuk_stenara', name: 'Štenara zaprege', rect: [-92, 88, -54, 112], color: '#c9a46a',
    fact: 'Psi zaprege nose ormu, a ne ogrlicu, da ih ništa ne steže dok vuku saonice.' },
  { id: 'papuk_zicara', name: 'Donja stanica žičare', rect: [-14, 70, 6, 90], color: '#8a96a3',
    fact: 'Žičara vozi skijaše uzbrdo, pa im snaga ostaje za spust. Sjedalice vise na čeličnom užetu.' },
  { id: 'papuk_skakaonica', name: 'Skakaonica', rect: [80, -28, 100, 70], color: '#d9e4ee',
    fact: 'Skijaši skakači u zraku drže skije u obliku slova V. Tako ih zrak bolje nosi i dulje lete.' },
  { id: 'papuk_gore', name: 'Gornja stanica žičare', rect: [-16, -112, 6, -90], color: '#8a96a3',
    fact: 'Što je mjesto više, to je zrak hladniji: na svakih sto metara uspona otprilike pola stupnja.' },
  { id: 'papuk_kuca', name: 'Planinarska kuća', rect: [14, -116, 34, -94], color: '#b08a5a',
    fact: 'Planinari na Papuk dolaze gotovo sto godina. Planinarska kuća na Jankovcu primala je goste već 1930-ih.' },
  { id: 'papuk_vrh', name: 'Vrh Papuk (953 m)', rect: [-74, -122, -50, -100], color: '#e8eef5',
    fact: 'Vrh Papuk je najviša točka ove gore. Po vedrom danu odavde se vidi velik dio Slavonije.' },
  { id: 'papuk_jankovac', name: 'Jankovac i slap Skakavac', rect: [82, -110, 112, -76], color: '#a9d6ea',
    fact: 'Dolinu Jankovac otkrio je plemić Josip Janković u 19. stoljeću. Danas je to najposjećeniji dio Parka prirode Papuk.' },
  { id: 'papuk_rupnica', name: 'Rupnica', rect: [-112, -54, -84, -26], color: '#8d8572',
    fact: 'Rupnica ima kamene stupove nastale od ohlađene lave. Bila je prvi zaštićeni geološki spomenik u Hrvatskoj (1948.).' },
  { id: 'papuk_bob', name: 'Bob staza', rect: [99, 96, 114, 122], color: '#bfe3f2',
    fact: 'Bob je izmišljen u Švicarskoj krajem 19. stoljeća. Na olimpijskim igrama voze se bobovi za jednog, dva i četiri natjecatelja.' },
  { id: 'papuk_snowpark', name: 'Snowpark', rect: [-80, -94, -68, 66], color: '#e3d8f2',
    fact: 'Snowboard je nastao kad je jedan tata spojio dvije skije da se njegova kći može voziti stojeći.' },
  { id: 'papuk_stijene', name: 'Stare stijene', rect: [-106, -6, -80, 20], color: '#8d8572',
    fact: 'Papuk je 2007. postao prvi geopark u Hrvatskoj. Neke njegove stijene spadaju među najstarije u Hrvatskoj.' },
  { id: 'papuk_suma', name: 'Zimska šuma', rect: [-112, 30, -80, 62], color: '#5f8a6a',
    fact: 'Zimi puhovi i ježevi spavaju zimski san, a srne strpljivo traže hranu ispod snijega.' },
  { id: 'papuk_piste', name: 'Raskrižje staza', rect: [-64, -22, 72, 2], color: '#f4f8fb',
    fact: 'Skijaške staze imaju boje: zelena je najlakša, plava srednja, crvena teška, a crna najteža.' },
  { id: 'papuk', name: 'Papuk', rect: [-200, -200, 200, 200], color: '#dfe8f0' },
];

export const PAPUK_BONES = [
  [-20, 112], [10, 96], [-40, 100], [30, 86], [-60, 88], [92, 80], [-88, 70], [-96, 40],
  [-70, 20], [-90, -20], [-80, -70], [-30, -80], [0, -60], [30, -40], [-6, -20], [76, -60],
  [100, -60], [50, -100], [-40, -112], [80, 20],
];

// poučne ploče (natpis na ploči, cijeli tekst kad pas pritisne E)
export const PAPUK_PLOCE = [
  { id: 'ploca_staze', x: 9, z: 74, ry: 0.2, natpis: ['BOJE STAZA', 'pročitaj [E]'],
    tekst: ['Zelena staza je najlakša: široka i blaga. Plava je srednja, crvena teška, a crna najteža, uska i strma.', 'Kreni od zelene. Kad osvojiš medalju, otvara se sljedeća staza (i treba ti iskusniji pas).'] },
  { id: 'ploca_geopark', x: -88, z: 6, ry: 1.2, natpis: ['GEOPARK PAPUK', 'pročitaj [E]'],
    tekst: ['Geopark je mjesto gdje se kamenje i tlo čitaju kao knjiga o povijesti Zemlje.', 'Papuk je 2007. postao prvi geopark u Hrvatskoj, a danas je i UNESCO-ov globalni geopark.'] },
  { id: 'ploca_snijeg', x: -36, z: 108, ry: -0.4, natpis: ['ZIMI U PRIRODI', 'pročitaj [E]'],
    tekst: ['Na snijegu se vide tragovi: zec ostavlja dva duga i dva kratka otiska, lisica ravnu crtu, a ptice tri tanka prsta.', 'Psu zimi pomažu gusto krzno i ormica. Šape nakon šetnje treba obrisati od leda i soli.'] },
];

// skrivene stvari za snjegovića (quest „Snjegović za Miju”)
const SNJEGOVIC_STVARI = [
  { x: -21, z: 96, label: 'mrkva za nos' },
  { x: 40, z: 80, label: 'ugljen za oči' },
  { x: -50, z: 112, label: 'stari šal' },
  { x: 14, z: 107, label: 'gumbi od šišarki' },
];
export const SNJEGOVIC = { x: 30, z: 95.5 };

// ------------------------------------------------------------------ ZIMSKI SPORTOVI
// Medalje: [bronca, srebro, zlato]. Kod vremena manje je bolje, kod skoka dalje je bolje.
// Vremena su podešena botom u tests/papuk.test.mjs: bronca je za svakog psa koji uredno vozi,
// srebro i zlato traže unaprijeđenog psa (brzina iz Spretnosti, opreme, vještina i poslastica).
const P = Object.fromEntries(PISTE.map((p) => [p.id, p]));
export const ZIMSKI_SPORTOVI = {
  zelena: { id: 'zelena', kind: 'pista', pista: 'zelena', icon: '🛷', name: 'Sanjkanje: Zelena staza', short: 'Zelena', level: 6,
    what: 'Lagani spust sa sanjkama kroz široka vratašca. Za početnike.',
    times: [31, 23.7, 19.2], maxTime: 100, rewards: [{ bones: 60, xp: 80 }, { bones: 90, xp: 120 }, { bones: 140, xp: 180, skillPoint: 1 }] },
  plava: { id: 'plava', kind: 'pista', pista: 'plava', icon: '🛷', name: 'Sanjkanje: Plava staza', short: 'Plava', level: 7, needs: 'zelena',
    what: 'Srednje teška staza s više zavoja i užim vratašcima.',
    times: [33.5, 25.8, 20.8], maxTime: 100, rewards: [{ bones: 80, xp: 100 }, { bones: 120, xp: 150 }, { bones: 170, xp: 210, skillPoint: 1 }] },
  crvena: { id: 'crvena', kind: 'pista', pista: 'crvena', icon: '🛷', name: 'Sanjkanje: Crvena staza', short: 'Crvena', level: 9, needs: 'plava',
    what: 'Teška staza: oštri zavoji, uska vratašca. Pazi na brzinu!',
    times: [44, 33.7, 27.7], maxTime: 130, rewards: [{ bones: 100, xp: 130 }, { bones: 150, xp: 190 }, { bones: 210, xp: 260, skillPoint: 1 }] },
  crna: { id: 'crna', kind: 'pista', pista: 'crna', icon: '🛷', name: 'Sanjkanje: Crna staza', short: 'Crna', level: 11, needs: 'crvena',
    what: 'Najteža staza na Papuku. Samo za iskusne pse s dobrim sanjkama.',
    times: [60, 46.4, 37.7], maxTime: 160, rewards: [{ bones: 130, xp: 170 }, { bones: 190, xp: 240 }, { bones: 280, xp: 340, skillPoint: 1 }] },
  skok: { id: 'skok', kind: 'skok', icon: '🎿', name: 'Skijaški skok', short: 'Skok', level: 6, more: true,
    what: 'Zaleti se niz skakaonicu i na pragu pritisni Skok. Drži Skok u zraku da letiš dalje!',
    times: [16, 21.5, 24.5], maxTime: 40, rewards: [{ bones: 70, xp: 90 }, { bones: 110, xp: 140 }, { bones: 160, xp: 200, skillPoint: 1 }] },
  zaprega: { id: 'zaprega', kind: 'zaprega', icon: '🐕‍🦺', name: 'Utrka zaprega', short: 'Zaprega', level: 6,
    what: 'Vuci saonice s malim Leom kroz šumicu, oko svih zastavica. Izdržljivost čuva snagu za trk.',
    times: [42, 30, 25], maxTime: 120, rewards: [{ bones: 70, xp: 90 }, { bones: 110, xp: 140 }, { bones: 160, xp: 200, skillPoint: 1 }] },
  klizanje: { id: 'klizanje', kind: 'led', icon: '⛸️', name: 'Klizanje: Lov na zvjezdice', short: 'Klizanje', level: 6,
    what: 'Na ledu se kliže! Skupi 10 zvjezdica što brže. Koči tako da se okreneš na drugu stranu.',
    times: [50, 34, 27.5], maxTime: 90, rewards: [{ bones: 60, xp: 80 }, { bones: 90, xp: 120 }, { bones: 140, xp: 180, skillPoint: 1 }] },
  daska: { id: 'daska', kind: 'daska', icon: '🏂', name: 'Snowboard: Snowpark', short: 'Snowpark', level: 7, more: true, jed: 'bod.', boja: 0x7a4ab0,
    what: 'Kratki park za vježbu: pet rampi i četiri ograde. Na rubu pritisni Skok, a u zraku klikni za trik.',
    times: [600, 3000, 9000], maxTime: 90, rewards: [{ bones: 80, xp: 100 }, { bones: 120, xp: 150 }, { bones: 170, xp: 210, skillPoint: 1 }] },
  spust: { id: 'spust', kind: 'daska', staza: 'velika', icon: '🏂', name: 'Snowboard: Velika staza', short: 'Velika staza', level: 7, more: true, jed: 'bod.', boja: 0xff7a2f,
    what: 'Dugi spust s rampama, ogradama, snježnom cijevi i kolibom! Spajaj trikove i skupi slova Š, A, P, A.',
    times: [3000, 12000, 45000], maxTime: 130, rewards: [{ bones: 100, xp: 130 }, { bones: 150, xp: 190 }, { bones: 220, xp: 270, skillPoint: 1 }] },
  bob: { id: 'bob', kind: 'bob', icon: '🛷', name: 'Bob staza', short: 'Bob', level: 6, boja: 0x2f7fc1,
    what: 'Duga ledena staza s tri velika kruga, za jednog, dva ili tri psa.',
    times: [29, 24, 21], maxTime: 90, rewards: [{ bones: 80, xp: 100 }, { bones: 120, xp: 150 }, { bones: 170, xp: 210, skillPoint: 1 }] },
  ples: { id: 'ples', kind: 'ples', icon: '💃', name: 'Umjetničko klizanje', short: 'Ples na ledu', level: 6, more: true, jed: 'bod.', boja: 0xff7ab3,
    what: 'Kliži od kruga do kruga i u svakom odigraj niz poteza. Pritisni gumb koji svijetli: lasta, pirueta, aksel, salto ili pahulja!',
    times: [45, 75, 100], maxTime: 170, rewards: [{ bones: 70, xp: 90 }, { bones: 110, xp: 140 }, { bones: 160, xp: 200, skillPoint: 1 }] },
  hokej: { id: 'hokej', kind: 'hokej', icon: '🏒', name: 'Hokej na ledu', short: 'Hokej', level: 6, more: true, jed: '🥅', boja: 0xf4f4f4,
    what: 'Uzmi pak, dodaj suigraču i pucaj u gol! Drži Pucaj za jači udarac. Drugi psi se mogu uključiti u bilo koju momčad.',
    times: [1, 3, 5], maxTime: 150, rewards: [{ bones: 70, xp: 90 }, { bones: 110, xp: 140 }, { bones: 160, xp: 200, skillPoint: 1 }] },
};
export const ZIMSKI_IDS = Object.keys(ZIMSKI_SPORTOVI);
export const ZVJEZDICE = 10;
// startna mjesta disciplina (krug na tlu: [E] za start)
export function startSporta(d) {
  if (d.kind === 'pista') {
    const p = P[d.pista];
    return { x: p.pts[0][0], z: p.pts[0][1] - 3.5, ry: 0 };
  }
  if (d.kind === 'skok') return { x: SKOK.x, z: SKOK.zVrh - 2.5, ry: 0 };
  if (d.kind === 'zaprega') return { x: ZAPREGA.start.x, z: ZAPREGA.start.z, ry: -Math.PI / 2 };
  if (d.staza === 'velika') return { x: PARK.x - 11, z: PARK.zStart, ry: 0 };
  if (d.kind === 'daska') return { x: PARK.x, z: PARK.zStart, ry: 0 };
  if (d.kind === 'bob') return { x: BOB.x - 4, z: BOB.zStart - 1, ry: 0 };
  if (d.kind === 'ples') return { x: LED.x1 + 12, z: LED.z1 + 3, ry: Math.PI / 2 };
  if (d.kind === 'hokej') return { x: LED.x1 + 12, z: LED.z2 - 3, ry: Math.PI / 2 };
  return { x: LED.x1 + 4, z: (LED.z1 + LED.z2) / 2, ry: Math.PI / 2 };
}
export function medalZaRezultat(d, v) {
  let m = -1;
  d.times.forEach((t, i) => {
    if (d.more ? v >= t : v <= t) m = i;
  });
  return m;
}

// ------------------------------------------------------------------ ZIMSKE IGRE (olimpijada)
// Svake 4 minute nova disciplina, isti raspored za sve pse (računa se iz sata, kao događaji).
// Prijave traju do 70. sekunde, start je na 75., utrka do 195., pa proglašenje pobjednika.
export const IGRE = {
  krug: 240000, prijaveDo: 70000, start: 75000, kraj: 195000,
  // hokej nije u Igrama: ondje se svatko natječe za sebe
  discipline: ['zelena', 'skok', 'klizanje', 'spust', 'plava', 'bob', 'zaprega', 'ples'],
  nagrade: [{ bones: 220, xp: 260 }, { bones: 160, xp: 200 }, { bones: 120, xp: 150 }],
  sudjelovanje: { bones: 50, xp: 70 },
  ploca: { x: 36, z: 110 },
};
export function igreKrug(now = Date.now()) {
  const n = Math.floor(now / IGRE.krug);
  const t = now - n * IGRE.krug;
  const e = IGRE.discipline[n % IGRE.discipline.length];
  const faza = t < IGRE.prijaveDo ? 'prijave' : t < IGRE.start ? 'priprema' : t < IGRE.kraj ? 'utrka' : 'rezultati';
  return { n, t, e, faza, pocetak: n * IGRE.krug };
}
/** Poredak sudionika jednog kruga (isti izračun kod svih pasa). */
export function poredak(d, sudionici) {
  const gotovi = sudionici.filter((s) => s.st === 'f' && Number.isFinite(s.v));
  gotovi.sort((a, b) => (d.more ? b.v - a.v : a.v - b.v) || String(a.name).localeCompare(String(b.name)) || String(a.id).localeCompare(String(b.id)));
  return gotovi;
}

// ------------------------------------------------------------------ LIKOVI
const look = (shirt, pants, skin, hair, hat, scarf) => ({ shirt, pants, skin, hair, hat, ...(scarf ? { scarf } : {}) });
export const PAPUK_NPCS = [
  {
    id: 'papuk_lana_dilj', name: 'Spašavateljica Lana', role: 'vodi na Papuk', kind: 'human', emoji: '⛑️',
    x: PAPUK_ULAZ_DILJ.x, z: PAPUK_ULAZ_DILJ.z, ry: -0.6, region: 'dilj', travel: 'papuk', travelFlag: 'papuk_otvoren', quest: 'papuk_poziv', zima: true,
    look: look(0xd0302a, 0x2a2f3a, 0xe6b48f, 0x3a2418, 0xf2f2f2, 0xf2d04b),
    idle: ['Gorska služba spašavanja uvijek ima posla. Ljeti na Dilju, zimi na Papuku.', 'Na Papuku je pao snijeg do koljena. Psi to obožavaju!'],
    intro: [
      'Bok! Ja sam Lana iz Gorske službe spašavanja. Sjeverno od Dilja je Papuk, a tamo je sad prava zima.',
      'Snijeg, skijaške staze, skakaonica, žičara i Ledena arena. A ovaj tjedan su i Zimske igre!',
      'Ali gore se ne ide bez pripreme. Pitaj domara Jozu za zimsku opremu, pa se vrati meni.',
    ],
    thanks: ['Joza kaže da si {spreman|spremna}. Super, kombi je ovdje. Kad god hoćeš, idemo na Papuk!'],
    busy: ['Joza stoji ispred planinarskog doma, odmah do mene.'],
    lockedLines: ['Papuk je zimi zahtjevan. Dođi kad budeš razina 6 i kad se upišeš u planinarsku knjigu doma.'],
  },
  {
    id: 'papuk_lana', name: 'Spašavateljica Lana', role: 'vodi natrag na Dilj', kind: 'human', emoji: '⛑️',
    x: -24.5, z: 121.5, ry: Math.PI + 0.4, region: 'papuk', travel: 'dilj', quest: 'papuk_dobrodoslica', quest2: 'papuk_spasilac', zima: true,
    look: look(0xd0302a, 0x2a2f3a, 0xe6b48f, 0x3a2418, 0xf2f2f2, 0xf2d04b),
    idle: ['Na snijegu se trag vidi jako dobro. Psu nos, a meni oči!', 'Kad budeš {htio|htjela} natrag na Dilj, samo reci.'],
    intro: [
      '{Dobrodošao|Dobrodošla} na Papuk! Vidiš li žičaru? Vozi skroz gore, do vrha staza.',
      'Učitelj sanjkanja Krešo stoji kod donje stanice žičare. On će ti sve pokazati.',
      'Javi se Kreši, provozaj se žičarom i popni se na vrh Papuk. Odande je najljepši pogled!',
    ],
    intro2: [
      'Imamo dojavu: skijaš Bruno pao je negdje na padini i izgubio stvari. Dobro je, ali ne može dalje.',
      'Njuškaj ([F]) po padini oko crvene staze. Nađi njegove stvari, pa nađi i njega.',
    ],
    thanks: ['Bravo! Tako radi pravi pas spasilac.'],
    busy: ['Ne žuri na snijegu. Ako se izgubiš, pritisni [F].'],
  },
  {
    id: 'papuk_kreso', name: 'Učitelj Krešo', role: 'sanjkanje i skijaške staze', kind: 'human', emoji: '🛷',
    x: 4, z: 82, ry: -0.3, region: 'papuk', quest: 'papuk_zelena', quest2: 'papuk_staze', zimaSport: true,
    look: look(0x2f7fc1, 0x232b36, 0xe0b28a, 0x6b3f22, 0xd0302a, 0xf2f2f2),
    idle: ['Na sanjkama upravljaš smjerom, a brzinu ti daje brijeg.', 'Ako ideš prebrzo u zavoj, promašiš vratašca. Drži Skok da zakočiš, pa skreni!', 'Bolji pas, brže sanjke: Spretnost (C), oprema i vještine pomažu.'],
    intro: [
      'Hej! Ja sam Krešo, učitelj sanjkanja. Ovdje psi ne skijaju, ovdje se sanjka. I to brzo!',
      'Gore su četiri staze: zelena, plava, crvena i crna. Svaka je teža od prethodne.',
      'Žičara te vozi do vrha. Na startu staze stani u krug i pritisni [E]. Prolazi kroz vratašca do cilja.',
      'Za početak: osvoji medalju na zelenoj stazi.',
    ],
    intro2: [
      'Zelena ti ide! Sad pravi izazovi: plava, crvena i crna staza.',
      'Plava traži razinu 7, crvena 9, a crna 11. Medalja na svakoj otvara sljedeću.',
    ],
    thanks: ['To je to! Brijeg te voli.'],
    busy: ['Žičara je iza mene. Stani na peron i pritisni [E].'],
  },
  {
    id: 'papuk_mia', name: 'Mia', role: 'gradi snjegovića', kind: 'human', emoji: '⛄', child: true,
    x: 26, z: 92, ry: 0.4, region: 'papuk', quest: 'papuk_snjegovic',
    look: look(0xff7ab3, 0x3a4a8a, 0xf0c8a0, 0xd8a050, 0x7a4ab0, 0x7ad0ff),
    idle: ['Grude! Hoćeš grudu? Šalim se, samo se valjamo po snijegu.', 'Snijeg škripi kad je jako hladno. Slušaj!'],
    intro: [
      'Bok, pse! Ja i brat Leo radimo snjegovića, ali vjetar nam je raznio sve stvari.',
      'Trebaju nam mrkva, ugljen, šal i gumbi. Zakopani su negdje u snijegu oko doma i sela.',
      'Ti imaš najbolji nos. Nanjuši ih ([F]) i donesi mi!',
    ],
    thanks: ['Gle ga, ima nos i šal! Najljepši snjegović na cijelom Papuku!'],
    busy: ['Njuškaj ([F]): plave iskrice pokažu gdje je nešto zakopano.'],
  },
  {
    id: 'papuk_marta', name: 'Sutkinja Marta', role: 'Zimske igre Papuka', kind: 'human', emoji: '🏅',
    x: 35, z: 100, ry: Math.PI / 2, region: 'papuk', quest: 'papuk_igre', zimaIgre: true,
    look: look(0x1d6f5a, 0x232b36, 0xd8a179, 0x2f2118, 0xf2f2f2, 0xffc83d),
    idle: ['Svake četiri minute nova disciplina! Prijavi se na ploči i natječi se s ostalim psima.', 'Na Zimskim igrama se ne gura i ne smeta. Pobjeđuje najbrži, ali pljeskamo svima!'],
    intro: [
      'Dobro došli na Zimske igre Papuka! Ja sam Marta, glavna sutkinja.',
      'Svake četiri minute počinje nova disciplina: sanjkanje, skokovi, snowboard, bob, klizanje ili utrka zaprega.',
      'Prijavi se na ploči pokraj mene ([E]) dok traju prijave. Na startu se svi psi natječu u isto vrijeme!',
      'Prva tri mjesta dobivaju medalje. A svatko tko se natječe dobije nagradu.',
    ],
    thanks: ['Medalja Zimskih igara! Upisujem te u knjigu prvaka.'],
    busy: ['Ploča za prijave je odmah do mene. Gore piše koja je disciplina sljedeća.'],
  },
  {
    id: 'papuk_tin', name: 'Skakač Tin', role: 'trener skijaških skokova', kind: 'human', emoji: '🎿',
    x: 82, z: 72, ry: 0.6, region: 'papuk', quest: 'papuk_skok', zimaSkok: true,
    look: look(0xf2a541, 0x232b36, 0xe6b48f, 0xd8c090, 0x2f7fc1),
    idle: ['Odskok mora biti točno na pragu. Ni prerano, ni prekasno!', 'U zraku drži Skok. Tako dulje letiš.'],
    intro: [
      'Bok! Ja sam Tin, treniram skijaške skokove. Ova skakaonica je mala, baš za pse.',
      'Popni se na vrh zaletišta (mogu te odvesti), stani u krug i pritisni [E].',
      'Kad se spustiš do praga, pritisni Skok. U zraku drži Skok. Skoči barem 16 metara!',
    ],
    thanks: ['Kakav let! Suci daju sve desetke.'],
    busy: ['Vrh zaletišta je iza mene, uzbrdo. Ili reci pa te odvezem motornim sanjkama.'],
  },
  {
    id: 'papuk_ena', name: 'Mušerka Ena', role: 'štenara i zaprege', kind: 'human', emoji: '🐕‍🦺',
    x: -71, z: 97, ry: 0.4, region: 'papuk', quest: 'papuk_zaprega',
    look: look(0x5a3a7a, 0x3a3428, 0xd8a179, 0x1d1d1d, 0x8a5a32, 0xd9a441),
    idle: ['Mušer je onaj tko vozi pseću zapregu. Kažemo „hajk” za naprijed i „vou” za stop.', 'Haskiji su rođeni za snijeg. Ali svaki pas može vući malo saonice!'],
    intro: [
      'Bok! Ja sam Ena, imam zapregu haskija. Moji psi danas spavaju, a mali Leo bi se vozio.',
      'Hoćeš li ti vući saonice? Krug ide kroz šumicu, oko svih zastavica.',
      'Stani u startni krug pokraj štenare i pritisni [E]. Trk troši snagu, a Izdržljivost je čuva.',
    ],
    thanks: ['Leo se smije do ušiju! Ti si pravi pas zaprege.'],
    busy: ['Start je pokraj štenare. Zastavice pokazuju krug.'],
  },
  {
    id: 'papuk_nives', name: 'Bobistica Nives', role: 'bob staza', kind: 'human', emoji: '🛷',
    x: 96.5, z: 80, ry: -0.9, region: 'papuk', quest: 'papuk_bob', zimaIgra: 'bob',
    look: look(0x2f7fc1, 0x1d2430, 0xe0b48c, 0x4a2e1a, 0xf4f4f4, 0xd0302a),
    idle: ['U bobu nitko ne skreće sam. Slušajte se i skrećite zajedno!', 'Bob može voziti više od sto kilometara na sat. Zato svi nose kacigu.'],
    intro: [
      'Bok! Ja sam Nives, vozim bob. Vidiš li ovu dugu ledenu stazu? Kreće skroz gore i ima tri velika kruga!',
      'U bob stane jedan, dva ili tri psa. Na startu ga pogurate, a onda svi zajedno skrećete.',
      'Odvest ću te na start. Stigni do cilja s medaljom!',
    ],
    thanks: ['To je bila vožnja! Imaš mjesto u mojoj posadi kad god hoćeš.'],
    busy: ['Start je gore na grebenu. Reci mi pa te odvezem.'],
  },
  {
    id: 'papuk_maks', name: 'Daskaš Maks', role: 'snowboard', kind: 'human', emoji: '🏂',
    x: -66, z: 74, ry: 0.5, region: 'papuk', quest: 'papuk_daska', zimaIgra: ['spust', 'daska'],
    look: look(0x7a4ab0, 0x2a2f3a, 0xe6b48f, 0x2f2118, 0xffc83d),
    idle: ['Prvo nauči salto. Onda hvat. Pa sve zajedno u jednu kombinaciju!', 'Prije doskoka pusti palicu i daska se sama poravna.', 'Na Velikoj stazi možeš preskočiti cijelu kolibu. Ozbiljno!'],
    intro: [
      'Hej! Ja sam Maks, a ovo je snowpark: pet rampi i četiri ograde za trikove.',
      'Na rubu rampe pritisni [Skok]. U zraku pritisni 1 za salto ili drži 2 za hvat, a lijevo i desno te vrte.',
      'Više trikova prije doskoka je kombinacija i vrijedi puno više. Osvoji barem broncu!',
    ],
    thanks: ['Kakav stil! Sad si {spreman|spremna} za Veliku stazu: 650 metara, cijev i skok preko kolibe.'],
    busy: ['Oba starta su gore, iznad zelene šume. Mogu te odvesti.'],
  },
  {
    id: 'papuk_dora', name: 'Klizačica Dora', role: 'Ledena arena', kind: 'human', emoji: '⛸️',
    x: 43, z: 97, ry: -1.2, region: 'papuk', quest: 'papuk_klizanje',
    look: look(0x7ad0ff, 0x2a2f3a, 0xf0c8a0, 0xa04a2a, 0xffffff, 0xff7ab3),
    idle: ['Na ledu nema kočnice. Okreni se na drugu stranu pa ćeš usporiti.', 'U areni su i krug za ples na ledu i krug za hokej. Probaj oboje!', 'Kad klizaš, ne trči. Lagano, i led te nosi.'],
    intro: [
      'Bok! Ja sam Dora i treniram u Ledenoj areni. Na ledu se kliže kao po maslacu!',
      'Imam igru: na ledu se pojavljuju zvjezdice, jedna po jedna. Skupi svih deset što brže.',
      'Startni krug je na ledu, kod ulaza. Pritisni [E] i kreni!',
    ],
    thanks: ['Pa ti si {rođeni klizač|rođena klizačica}!'],
    busy: ['Na ledu se sporo koči. Planiraj zavoj ranije!'],
  },
  {
    id: 'papuk_tomo', name: 'Curlingaš Tomo', role: 'staza za curling', kind: 'human', emoji: '🥌',
    x: CURLING_PAPUK.prijava.x + 5, z: CURLING_PAPUK.prijava.z - 0.6, ry: Math.PI, region: 'papuk', quest: 'papuk_curling',
    look: look(0xc8322a, 0x2a2f3a, 0xe8bd98, 0x6a6a6a, 0x2a7a9a, 0xffffff),
    idle: ['Kamen uvijek malo zakrene. Zato ciljaj pokraj kuće, ne ravno u nju.', 'Meti kad kamen stane prekratko. Kad ide predugo, samo gledaj i nadaj se.', 'Tko nije osvojio bod, u idućem endu baca zadnji.'],
    intro: [
      'Bok! Ovdje na Papuku igramo curling, kao na Olimpijskim igrama.',
      'Gurneš kamen niz led i pustiš ga prije crvene crte. Ostali metlama trljaju led da ode dalje.',
      'Bod nosi svaki kamen koji je bliži sredini od najboljeg protivničkog. Odigraj jednu utakmicu!',
    ],
    thanks: ['Imaš osjećaj za led! Dođi opet, uvijek nam fali netko na metli.'],
    busy: ['Prijava je odmah tu, uz led. Za početak uzmi lagane botove.'],
  },
  {
    id: 'papuk_petra', name: 'Geologinja Petra', role: 'Geopark Papuk', kind: 'human', emoji: '🪨',
    x: -92.5, z: -34.5, ry: -2.2, region: 'papuk', quest: 'papuk_geopark',
    look: look(0x8a6a3a, 0x3a3428, 0xe0b48c, 0x6b6b6b, 0x2f5a3a),
    idle: ['Ovi stupovi nastali su od lave. Lava se hladila i pucala u šesterokute.', 'Kamenje priča priče, samo ga treba znati čitati.'],
    intro: [
      'Bok! Ja sam Petra, geologinja. Ovo je Rupnica, kamena čuda Papuka.',
      'Snijeg je zatrpao kamenje koje skupljam za izložbu u školi: kvarc, granit, škriljevac i komad stupa od lave.',
      'Nanjuši ih ([F]) po padini oko Rupnice i Starih stijena, pa mi ih donesi.',
    ],
    thanks: ['Svi kamenčići! Izložba će biti predivna. Evo ti nešto za trud.'],
    busy: ['Plave iskrice nakon njuškanja ([F]) pokazuju kamen.'],
  },
  {
    id: 'papuk_ljilja', name: 'Teta Ljilja', role: 'planinarska kuća na vrhu', kind: 'human', emoji: '☕',
    x: 17.5, z: -99, ry: -0.8, region: 'papuk', quest: 'papuk_caj',
    look: look(0xb04a3a, 0x3a3428, 0xe0b28a, 0xd8d0c4, 0x6b3f22, 0x5d7a4a),
    idle: ['Čaj od šipka grije i ruke i srce.', 'Gore na vrhu puše vjetar. Ali pogled je vrijedan toga.'],
    intro: [
      'Joj, smrzla sam se! Ja sam Ljilja i kuham čaj za skijaše u planinarskoj kući.',
      'Ponestalo mi je meda. Pčelar Mato dolje u dolini, kod skijaškog doma, uvijek ima staklenku viška.',
      'Spusti se do njega (sanjkama je najbrže!), pa mi donesi med.',
    ],
    thanks: ['Med! Sad svi dobivaju topli čaj. Hvala ti, dušo.'],
    busy: ['Mato stoji kod skijaškog doma, u dolini. Žičara te vrati gore.'],
  },
  {
    id: 'papuk_mato', name: 'Pčelar Mato', role: 'med i medenjaci', kind: 'human', emoji: '🍯',
    x: -12, z: 104.5, ry: 0.4, region: 'papuk',
    look: look(0xd9a441, 0x3a3428, 0xd8a179, 0x5a4a3a, 0x3a3a3a),
    idle: ['Pčele zimi spavaju zbijene u klupko i griju jedna drugu.', 'Med se ne kvari ni stotinama godina!'],
    busy: ['Lijepo ti je danas na Papuku, zar ne?'],
  },
  {
    id: 'papuk_bruno', name: 'Skijaš Bruno', role: 'čeka pomoć', kind: 'human', emoji: '🎿',
    x: 34, z: -18, ry: 2.6, region: 'papuk',
    look: look(0x2fa05a, 0x232b36, 0xe6b48f, 0xd8a050, 0xf2a541),
    idle: ['Uf, kako je hladno sjediti u snijegu…'],
    busy: ['Lana je dolje, kod kombija. Ona će mi pomoći.'],
  },
  {
    id: 'papuk_nina', name: 'Speleologinja Nina', role: 'vodi u Ledenu špilju', kind: 'human', emoji: '🔦',
    x: -99.5, z: 85, ry: -0.6, region: 'papuk', travel: 'ledena', tamnica: 'ledena', quest: 'ledena',
    look: look(0xf2a541, 0x3a3a3a, 0xe0b48c, 0x2f2118, 0xf2d04b),
    idle: ['Speleolog istražuje špilje. Uvijek s kacigom i svjetiljkom!', 'U špilji je zimi toplije nego vani. Ali ova je posebna: puna leda.'],
    intro: [
      'Bok! Ja sam Nina, speleologinja. Iza mene je Ledena špilja.',
      'Unutra su ledeni blokovi, ledene svirale i topli izvori. Na dnu je smrznuti slap, a iza njega škrinja.',
      'Nema tu ničeg opasnog, samo zagonetke. S prijateljem je lakše, ali i {sam|sama} to možeš.',
    ],
    thanks: ['{Prošao|Prošla} si cijelu Ledenu špilju! Ovaj ledeni kristal je tvoj.'],
    busy: ['Ulaz u špilju je iza mene, u stijeni.'],
    lockedLines: ['Ledena špilja je duboka. Dođi kad budeš razina 8.'],
  },
  {
    id: 'nina_led', name: 'Speleologinja Nina', role: 'čeka na ulazu', kind: 'human', emoji: '🔦',
    x: -5.2, z: 19.5, ry: Math.PI / 2, region: 'ledena', travel: 'papuk', tamnica: 'ledena',
    look: look(0xf2a541, 0x3a3a3a, 0xe0b48c, 0x2f2118, 0xf2d04b),
    idle: [
      'Ledeni blokovi klize. Doguraj ih na ploče da se ledeni zid otopi.',
      'Ledene svirale: zalaj ([B]) kod njih od najduže do najkraće. Duga svira duboko, kratka visoko.',
      'Topli izvori: svaki ventil okrene i susjede. Termometar na zidu pomaže.',
      'Na smrznuti slap se penje kao po stepenicama: niža gruda, pa viši blok leda.',
    ],
    busy: ['Ja ću čekati ovdje sa svjetiljkom.'],
  },
];

// ------------------------------------------------------------------ QUESTOVI
const zs = (id, m = 0) => `zs_${id}_${m}`;
export const PAPUK_QUESTS = [
  {
    id: 'papuk_poziv', region: 'dilj', title: 'Zima na Papuku', giver: 'papuk_lana_dilj',
    require: { quest: 'dilj_markacije', level: 6 },
    text: 'Spašavateljica Lana vodi na Papuk, ali prvo pitaj domara Jozu za zimsku opremu.',
    lockedLines: ['Papuk je zimi zahtjevan. Dođi kad budeš razina 6 i kad se upišeš u planinarsku knjigu doma.'],
    steps: [
      { type: 'talk', title: 'Pitaj Jozu za zimsku opremu', npc: 'dilj_joza',
        how: 'Joza stoji ispred planinarskog doma, lijevo od Lane. Priđi mu i pritisni [E].',
        lines: { dilj_joza: ['Na Papuk? E, tamo je sad snijeg do koljena! Uzmi ovu toplu ormicu i dekicu za sanjke.', 'Reci Lani da si {spreman|spremna}. I pazi da ne pojedeš sav snijeg!'] } },
      { type: 'talk', title: 'Javi se Lani', npc: 'papuk_lana_dilj', setFlag: 'papuk_otvoren',
        how: 'Lana čeka uz kombi pokraj planinarskog doma. Pritisni [E] kod nje.' },
      { type: 'flag', title: 'Kreni s Lanom na Papuk', flag: 'visitedPapuk', region: 'dilj', x: PAPUK_ULAZ_DILJ.x, z: PAPUK_ULAZ_DILJ.z,
        how: 'Razgovaraj s Lanom ([E]) i odaberi „Kreni na Papuk ❄️”.' },
    ],
    reward: { bones: 140, xp: 160 },
    done: 'Stigli ste na Papuk. Lana te čeka kod kombija s prvim zadatkom.',
  },
  {
    id: 'papuk_dobrodoslica', region: 'papuk', title: 'Prvi dan na snijegu', giver: 'papuk_lana',
    require: { quest: 'papuk_poziv' },
    text: 'Upoznaj učitelja Krešu, provozaj se žičarom i popni se na vrh Papuk.',
    steps: [
      { type: 'talk', title: 'Javi se učitelju Kreši', npc: 'papuk_kreso',
        how: 'Krešo stoji kod donje stanice žičare, sjeverno od skijaškog doma (velika drvena kuća). Pritisni [E].',
        lines: { papuk_kreso: ['Novi pas na snijegu! Odlično. Prvo se provozaj žičarom do vrha, da vidiš staze odozgo.', 'Na peronu žičare pritisni [E]. Sjedalica te sama odveze.'] } },
      { type: 'flag', title: 'Provozaj se žičarom', flag: 'papuk_zicara', region: 'papuk', x: -5, z: 80,
        how: 'Peron žičare je iza Kreše (plavi krug na tlu). Stani na njega i pritisni [E].' },
      { type: 'reach', title: 'Popni se na vrh Papuk (953 m)', region: 'papuk', x: -62, z: -108, r: 6,
        how: 'Od gornje stanice žičare idi utabanom stazom na zapad (lijevo), uz putokaz „Vrh Papuk”, do križa i zastave na vrhu.' },
    ],
    reward: { bones: 160, xp: 180, treat: 'medenjak', qty: 2 },
    done: '{Vidio|Vidjela} si cijeli Papuk odozgo: staze, skakaonicu i Ledenu arenu.',
  },
  {
    id: 'papuk_zelena', region: 'papuk', title: 'Prvi spust', giver: 'papuk_kreso',
    require: { quest: 'papuk_dobrodoslica' },
    text: 'Osvoji medalju na Zelenoj stazi.',
    steps: [
      { type: 'flag', title: 'Osvoji medalju na Zelenoj stazi', flag: zs('zelena'), region: 'papuk', x: -40, z: -93,
        how: 'Žičarom gore, pa lijevo do zelenog starta. Stani u krug i pritisni [E]. Prolazi kroz zelena vratašca do cilja dolje. Upravljaš smjerom, a brijeg daje brzinu.' },
      { type: 'talk', title: 'Javi se Kreši', npc: 'papuk_kreso', how: 'Krešo je kod donje stanice žičare, odmah ispod cilja staza. Pritisni [E].' },
    ],
    reward: { bones: 150, xp: 170 },
    done: 'Prvi spust je iza tebe. Brijeg te voli!',
  },
  {
    id: 'papuk_staze', region: 'papuk', title: 'Sve boje staza', giver: 'papuk_kreso',
    require: { quest: 'papuk_zelena', level: 7 },
    text: 'Osvoji medalju na plavoj, crvenoj i crnoj stazi.',
    lockedLines: ['Plava staza traži razinu 7. Vježbaj na zelenoj dok ne narasteš!'],
    steps: [
      { type: 'flag', title: 'Medalja na Plavoj stazi', flag: zs('plava'), region: 'papuk', x: -20, z: -93,
        how: 'Plavi start je gore, desno od zelenog. Uža vratašca: prije zavoja drži [Skok] da zakočiš.' },
      { type: 'flag', title: 'Medalja na Crvenoj stazi (razina 9)', flag: zs('crvena'), region: 'papuk', x: 10, z: -93,
        how: 'Crveni start je desno od žičare. Treba razina 9. Bolji pas (Spretnost, oprema) brže vozi.' },
      { type: 'flag', title: 'Medalja na Crnoj stazi (razina 11)', flag: zs('crna'), region: 'papuk', x: 42, z: -93,
        how: 'Crni start je skroz desno gore. Treba razina 11. Najuža vratašca: drži [Skok] da zakočiš, pa skreni.' },
    ],
    reward: { bones: 600, xp: 700, item: 'boots_dereze', skillPoint: 1 },
    done: 'Sve četiri boje! Krešo kaže da takvog psa nije vidio cijelu zimu.',
  },
  {
    id: 'papuk_snjegovic', region: 'papuk', title: 'Snjegović za Miju', giver: 'papuk_mia',
    require: { quest: 'papuk_poziv' },
    text: 'Nanjuši stvari za snjegovića i donesi ih Miji.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši četiri stvari za snjegovića', count: 4, spots: SNJEGOVIC_STVARI,
        how: 'Stvari su zakopane u snijegu oko skijaškog doma i sela u dolini. Pritisni [F]: plave iskrice pokažu stvar, priđi i pritisni [E].' },
      { type: 'talk', title: 'Odnesi stvari Miji', npc: 'papuk_mia', setFlag: 'papuk_snjegovic',
        how: 'Mia je kod dječjeg sanjkališta, istočno od skijaškog doma. Pritisni [E].' },
    ],
    reward: { bones: 180, xp: 200, treat: 'kolacic', qty: 2 },
    done: 'Snjegović stoji kod sanjkališta, s mrkvom, šalom i gumbima.',
  },
  {
    id: 'papuk_skok', region: 'papuk', title: 'Let sa skakaonice', giver: 'papuk_tin',
    require: { quest: 'papuk_poziv' },
    text: 'Skoči barem 16 metara sa skakaonice.',
    steps: [
      { type: 'flag', title: 'Skoči barem 16 m (bronca)', flag: zs('skok'), region: 'papuk', x: SKOK.x, z: SKOK.zVrh - 3,
        how: 'Razgovaraj s Tinom ([E]) da te odveze na vrh zaletišta, ili se popni sam. U krugu pritisni [E]. Na pragu pritisni Skok, a u zraku ga drži.' },
    ],
    reward: { bones: 160, xp: 180 },
    done: '{Letio si kao pravi skakač|Letjela si kao prava skakačica}!',
  },
  {
    id: 'papuk_zaprega', region: 'papuk', title: 'Pas zaprege', giver: 'papuk_ena',
    require: { quest: 'papuk_poziv' },
    text: 'Provezi malog Lea saonicama oko cijelog kruga.',
    steps: [
      { type: 'flag', title: 'Završi utrku zaprega s medaljom', flag: zs('zaprega'), region: 'papuk', x: ZAPREGA.start.x, z: ZAPREGA.start.z,
        how: 'Startni krug je pokraj štenare. Pritisni [E]. Prođi kroz sve zastavice redom (strelice pokazuju kamo) i vrati se na cilj. Trči samo kad treba: trk troši snagu.' },
    ],
    reward: { bones: 160, xp: 180, treat: 'suseno', qty: 2 },
    done: 'Leo se vozio kao u bajci.',
  },
  {
    id: 'papuk_bob', region: 'papuk', title: 'Prva vožnja bobom', giver: 'papuk_nives',
    require: { quest: 'papuk_poziv' },
    text: 'Odvezi bob niz cijelu stazu i osvoji medalju.',
    steps: [
      { type: 'flag', title: 'Osvoji medalju na bob stazi', flag: zs('bob'), region: 'papuk', x: BOB.x - 4, z: BOB.zStart - 1,
        how: 'Start je na istočnom grebenu. Bobistica Nives te može odvesti. Pritisni [E], na početku brzo pritišći [Skok] da poguraš bob, a u zavojima skreći prema unutra.' },
    ],
    reward: { bones: 180, xp: 200 },
    done: 'Nives je tvoje ime napisala na bob.',
  },
  {
    id: 'papuk_daska', region: 'papuk', title: 'Prvi trikovi', giver: 'papuk_maks',
    require: { quest: 'papuk_poziv', level: 7 },
    lockedLines: ['Rampe su visoke. Dođi kad budeš razina 7.'],
    text: 'Osvoji broncu na snowboardu u snowparku.',
    steps: [
      { type: 'flag', title: 'Osvoji broncu u snowparku', flag: zs('daska'), region: 'papuk', x: PARK.x, z: PARK.zStart,
        how: 'Start snowparka je zapadno od zelene staze. Daskaš Maks te može odvesti. Pritisni [E], vozi na rampe i na rubu pritisni [Skok]. U zraku pritisni 1 za salto ili drži 2 za hvat.' },
    ],
    reward: { bones: 180, xp: 200 },
    done: 'Maks ti je poklonio naljepnicu za dasku.',
  },
  {
    id: 'papuk_klizanje', region: 'papuk', title: 'Zvjezdice na ledu', giver: 'papuk_dora',
    require: { quest: 'papuk_poziv' },
    text: 'Skupi deset zvjezdica na ledu Ledene arene.',
    steps: [
      { type: 'flag', title: 'Skupi 10 zvjezdica (bronca)', flag: zs('klizanje'), region: 'papuk', x: LED.x1 + 4, z: (LED.z1 + LED.z2) / 2,
        how: 'Startni krug je na ledu, kod zapadnog ulaza u arenu. Pritisni [E]. Zvjezdice se pojavljuju jedna po jedna. Na ledu se kliže: skreći ranije!' },
    ],
    reward: { bones: 150, xp: 170 },
    done: 'Dora kaže da te led sluša.',
  },
  {
    id: 'papuk_curling', region: 'papuk', title: 'Kamen u kući', giver: 'papuk_tomo',
    require: { quest: 'papuk_poziv' },
    text: 'Odigraj utakmicu curlinga na Papuku.',
    steps: [
      { type: 'flag', title: 'Odigraj curling', flag: 'sp_curling_papuk', region: 'papuk', x: CURLING_PAPUK.prijava.x, z: CURLING_PAPUK.prijava.z,
        how: 'Pritisni [E] kod prijave uz led i odaberi protivnike. Namjesti metlu i snagu, pritisni [Skok] i pusti kamen prije crvene crte.' },
    ],
    reward: { bones: 150, xp: 170 },
    done: 'Tomo kaže da imaš miran korak i dobro oko.',
  },
  {
    id: 'papuk_geopark', region: 'papuk', title: 'Kamenje Geoparka', giver: 'papuk_petra',
    require: { quest: 'papuk_dobrodoslica' },
    text: 'Nanjuši četiri kamena za Petrinu izložbu.',
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši četiri kamena', count: 4,
        how: 'Kamenje je u snijegu oko Rupnice (kameni stupovi) i Starih stijena južno od nje. Pritisni [F], pa priđi iskricama i pritisni [E].',
        spots: [
          { x: -104, z: -46, label: 'stup od lave' }, { x: -86, z: -48, label: 'kvarc' },
          { x: -96, z: 10, label: 'granit' }, { x: -84, z: -2, label: 'škriljevac' },
        ] },
      { type: 'talk', title: 'Donesi kamenje Petri', npc: 'papuk_petra', how: 'Petra stoji kod kamenih stupova Rupnice, na zapadnoj padini. Pritisni [E].' },
    ],
    reward: { bones: 260, xp: 280, skillPoint: 1 },
    done: 'Petrina izložba o Geoparku Papuk bit će najbolja u školi.',
  },
  {
    id: 'papuk_caj', region: 'papuk', title: 'Med za topli čaj', giver: 'papuk_ljilja',
    require: { quest: 'papuk_dobrodoslica' },
    text: 'Donesi teti Ljilji med od pčelara Mate iz doline.',
    steps: [
      { type: 'talk', title: 'Uzmi med od pčelara Mate', npc: 'papuk_mato',
        how: 'Mato stoji uz skijaški dom u dolini. Najbrže se dolje spustiš sanjkama (zelena staza), ili pješice niz padinu. Pritisni [E] kod njega.',
        lines: { papuk_mato: ['Ljilja treba med? Evo, staklenka bagremova meda. Nosi je pažljivo!', 'Žičara te vrati gore za čas.'] } },
      { type: 'talk', title: 'Odnesi med teti Ljilji', npc: 'papuk_ljilja',
        how: 'Vrati se žičarom gore i idi desno, do planinarske kuće s dimnjakom. Pritisni [E] kod Ljilje.' },
    ],
    reward: { bones: 200, xp: 220, item: 'hat_vunena' },
    done: 'Svi skijaši na vrhu piju topli čaj s medom.',
  },
  {
    id: 'papuk_spasilac', region: 'papuk', title: 'Pas spasilac', giver: 'papuk_lana',
    require: { quest: 'papuk_dobrodoslica', level: 7 },
    text: 'Nađi stvari palog skijaša Brune, pa nađi i njega.',
    lockedLines: ['Spašavanje je ozbiljan posao. Dođi kad budeš razina 7.'],
    steps: [
      { type: 'hiddenSpots', title: 'Nanjuši Brunine stvari', count: 3,
        how: 'Stvari su na padini oko crvene staze, između vrha i sredine brijega. Žičarom gore, pa njuškaj ([F]) niz padinu i pritisni [E] kod iskrica.',
        spots: [{ x: 18, z: -64, label: 'rukavica' }, { x: 32, z: -44, label: 'kapa' }, { x: 16, z: -32, label: 'skijaški štap' }] },
      { type: 'talk', title: 'Nađi Brunu', npc: 'papuk_bruno',
        how: 'Bruno sjedi u snijegu istočno od crvene staze, malo niže od sredine brijega. Prati trag ([F]) i pritisni [E] kod njega.',
        lines: { papuk_bruno: ['Pas! Pas spasilac! Hvala ti, {našao|našla} si mi i rukavicu i kapu!', 'Reci Lani gdje sam. Ja ću polako sići uz stazu.'] } },
      { type: 'talk', title: 'Javi Lani gdje je Bruno', npc: 'papuk_lana', how: 'Lana je dolje u dolini, kod kombija. Spusti se sanjkama ili pješice i pritisni [E].' },
    ],
    reward: { bones: 320, xp: 360, skillPoint: 1 },
    done: 'Bruno je na sigurnom. Gorska služba spašavanja dobila je novog člana.',
  },
  {
    id: 'papuk_igre', region: 'papuk', title: 'Zimske igre Papuka', giver: 'papuk_marta',
    require: { quest: 'papuk_dobrodoslica' },
    text: 'Natječi se na Zimskim igrama i osvoji medalju.',
    steps: [
      { type: 'flag', title: 'Prijavi se i natječi na Zimskim igrama', flag: 'zi_sudjelovao', region: 'papuk', x: IGRE.ploca.x, z: IGRE.ploca.z,
        how: 'Ploča za prijave je u Ledenoj areni, pokraj Marte. Dok traju prijave pritisni [E] na ploči. Na startu te igre same odvedu na mjesto natjecanja.' },
      { type: 'flag', title: 'Osvoji medalju na Zimskim igrama', flag: 'zi_medalja', region: 'papuk', x: IGRE.ploca.x, z: IGRE.ploca.z,
        how: 'Budi među prva tri psa u disciplini. Kad se natječeš {sam|sama}, dovoljno je stići do cilja s vremenom za medalju.' },
      { type: 'talk', title: 'Javi se Marti', npc: 'papuk_marta', how: 'Marta stoji na zapadnom ulazu u Ledenu arenu. Pritisni [E].' },
    ],
    reward: { bones: 400, xp: 450, item: 'collar_olimp' },
    done: 'Tvoje ime je upisano u knjigu prvaka Zimskih igara Papuka.',
  },
  {
    id: 'ledena', region: 'papuk', title: 'Ledena špilja', giver: 'papuk_nina', coop: true, soloOk: true,
    require: { quest: 'papuk_dobrodoslica', level: 8 },
    text: 'Prođi Ledenu špilju: ledeni blokovi, ledene svirale, topli izvori i smrznuti slap.',
    lockedLines: ['Ledena špilja je duboka. Dođi kad budeš razina 8.'],
    steps: [
      { type: 'flag', title: 'Uđi u Ledenu špilju', flag: 'led_usao', region: 'papuk', x: -104, z: 83,
        how: 'Ulaz u špilju je u stijeni iza Nine, na zapadu doline. Stani pred njega i pritisni [E].' },
      { type: 'flag', title: 'Otopi ledeni zid', flag: 'led_g1', region: 'ledena', x: 0, z: -8,
        how: 'Doguraj oba ledena bloka na dvije ploče na podu (stani iza bloka i guraj). Kad su obje ploče pritisnute, zid se otopi.' },
      { type: 'flag', title: 'Zasviraj ledene svirale', flag: 'led_g2', region: 'ledena', x: 0, z: -27,
        how: 'Zalaj ([B]) kod svake ledene svirale, od najduže do najkraće. Ako pogriješiš, kreni ispočetka. Njuh ([F]) pokazuje redoslijed.' },
      { type: 'flag', title: 'Pokreni tople izvore', flag: 'led_g3', region: 'ledena', x: 0, z: -51,
        how: 'Okreni ventile ([E]) dok sva četiri ne puštaju toplu vodu (zeleno). Svaki ventil okrene i susjede. Termometar na zidu pomaže.' },
      { type: 'flag', title: 'Popni se na smrznuti slap', flag: 'led_skrinja', region: 'ledena', x: 0, z: -86,
        how: 'Doguraj nisku grudu i visoki blok leda uz slap kao stepenice. Skoči ([Skok]) na grudu, pa na blok, pa gore i otvori škrinju ([E]).' },
    ],
    thanks: ['{Prošao|Prošla} si cijelu Ledenu špilju! Ovaj ledeni kristal je tvoj.'],
    reward: { bones: 300, xp: 320 },
    done: 'Ledena špilja je osvojena. Nina je nacrtala kartu i tvoje ime stavila na nju.',
  },
];

export const PAPUK_ACHIEVEMENTS = [
  { id: 'papucar', icon: '❄️', name: 'Zimski pas', desc: 'Dođi na Papuk.' },
  { id: 'papuk_sve', icon: '🗺️', name: 'Istraživač Papuka', desc: 'Otkrij sva mjesta na Papuku.' },
  { id: 'sanjkas', icon: '🛷', name: 'Sanjkaš', desc: 'Osvoji medalju na sve četiri skijaške staze.' },
  { id: 'zlatne_staze', icon: '🥇', name: 'Kralj brijega', desc: 'Osvoji zlato na crnoj stazi.' },
  { id: 'skakac', icon: '🎿', name: 'Orao Papuka', desc: 'Osvoji zlato na skakaonici.' },
  { id: 'zimske_igre', icon: '🏟️', name: 'Olimpijac', desc: 'Natječi se na Zimskim igrama Papuka.' },
  { id: 'igre_zlato', icon: '🏅', name: 'Prvak Zimskih igara', desc: 'Pobijedi u disciplini Zimskih igara.' },
  { id: 'igre_trojac', icon: '🎖️', name: 'Svestrani olimpijac', desc: 'Osvoji medalje Zimskih igara u tri različite discipline.' },
  { id: 'ledena', icon: '🧊', name: 'Ledeni istraživač', desc: 'Otvori škrinju na dnu Ledene špilje.' },
];

export const PAPUK_ITEMS = {
  boots_dereze: { id: 'boots_dereze', slot: 'boots', rarity: 'epic', name: 'Snježne dereze', icon: '🥾', desc: 'Spretnost +1, Snaga +1. Brzina +6%, skok +10%. Za sve boje staza.', attrs: { spretnost: 1, snaga: 1 }, stats: { speed: 1.06, jump: 1.1 } },
  hat_vunena: { id: 'hat_vunena', slot: 'hat', rarity: 'rare', name: 'Vunena kapa s pomponom', icon: '🧶', desc: 'Izdržljivost +1, Šarm +1. XP +5%. Teta Ljilja ju je isplela.', attrs: { izdrzljivost: 1, sarm: 1 }, stats: { xp: 1.05 } },
  collar_olimp: { id: 'collar_olimp', slot: 'collar', rarity: 'legendary', name: 'Ogrlica prvaka Zimskih igara', icon: '🏅', desc: 'Spretnost +2, Izdržljivost +1. Brzina +8%, XP +8%.', attrs: { spretnost: 2, izdrzljivost: 1 }, stats: { speed: 1.08, xp: 1.08 } },
  charm_ledeni: { id: 'charm_ledeni', slot: 'charm', rarity: 'epic', name: 'Ledeni kristal', icon: '💎', desc: 'Pamet +1, Njuh +1. Njuh +10%, kosti +10%. Sa dna Ledene špilje.', attrs: { pamet: 1, njuh: 1 }, stats: { sniff: 1.1, bones: 1.1 } },
};
