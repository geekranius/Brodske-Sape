// „Što je novo”: pas koji se vrati nakon stanke jednom vidi nekoliko najvažnijih novosti i put do
// svake. Novi igrač prozor ne vidi, a svatko ga može otvoriti iz izbornika ☰.
// Nova velika stvar u igri = jedan redak u NOVO (tekst neka razumije i dijete od osam godina).
import { NPC_BY_ID } from './content.js';
import { jeBozic, BOR_BROD } from './bozic-podaci.js';
import { DOGADANJA, GRAD_IDS, regijaDog, SVA_DOG } from './dogadanja-podaci.js';
import { PLOCA_BROD } from './gradska-podaci.js';
import { DVT } from './tamnice-divljine-podaci.js';
import { PARCELE } from './divljina-teren.js';
import { POHOD_ULAZ } from './pohod-sadrzaj.js';
import { DUBOKE } from './dungeoni.js';

const STANKA = 2 * 24 * 3600 * 1000; // tko još nema zapis: novosti iz zadnja dva dana igranja lako je propustio
export const NAJVISE = 5;
const ima = (o) => !!o && Object.keys(o).length > 0;
const lik = (id) => ({ tko: NPC_BY_ID[id].name, kraj: NPC_BY_ID[id].region || 'brod', x: NPC_BY_ID[id].x, z: NPC_BY_ID[id].z });

/**
 * od = kad je izašlo; razina = od koje ima smisla; vrijedi() = postoji li danas;
 * treba(p) = može li pas onamo, a prije = što piše dok ne može;
 * probao(p) = pas to već zna; kamo(p, pos) = { tko, kraj, x, z }, korak = što napraviti na mjestu.
 */
export const NOVO = [
  {
    id: 'zagreb', od: '2026-12-26T09:00:00Z', icon: '🏰', ime: 'Božićni Zagreb',
    opis: 'Glavni trg otvorenog svijeta! Pravi zagrebački trgovi, Advent, uspinjača i vrata u sve krajeve Divljine.',
    korak: 'Vodič Tin vodi te ravno na Trg bana Jelačića', probao: (p) => !!p.flags?.visitedZagreb, kamo: () => lik('dv_tin_brod'),
  },
  {
    id: 'docek', od: '2026-12-26T09:00:00Z', icon: '🎆', ime: 'Doček s dronovima', vrijedi: (ms) => jeBozic(ms),
    opis: 'Dronovi crtaju po nebu nad Zagrebom i Brodom, a paket za slavlje čeka svakog psa prije Nove godine.',
    korak: 'Pitaj Meštra Zvonimira kad je sljedeći let', probao: (p) => !!p.docek?.docekao, kamo: () => lik('zg_brod_ivo'),
  },
  {
    id: 'sport_pravila', od: '2026-12-24T12:40:00Z', icon: '🎲', ime: 'Zabavna pravila u sportu',
    opis: 'Lopta s Mjeseca, turbo kosti, skok „bomba”… Svaki dan jedan sport nosi dvostruku nagradu!',
    korak: 'Na ploči sportova klikni Sport dana', probao: (p) => Object.values(p.sport || {}).some((s) => s?.zn?.includes('v')),
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('sp_tena'),
  },
  {
    id: 'tenis', od: '2026-12-24T13:30:00Z', icon: '🎾', ime: 'Tenis',
    opis: 'Pravi teniski teren! Trči za lopticom, serviraj i gađaj u kut, sam ili u paru.',
    korak: 'Na ploči sportova odaberi Tenis', probao: (p) => !!p.sport?.tenis?.i,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('sp_tena'),
  },
  {
    id: 'buggy', od: '2026-12-24T13:00:00Z', icon: '🏜️', ime: 'Buggy reli po dinama',
    opis: 'Najveća staza u igri: skoči s Velike dine, projuri kroz kosti zmaja i pljusni u oazu!',
    korak: 'Prijavi se kod starta', probao: (p) => !!p.sport?.buggy?.i,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => ({ tko: 'Buggy reli', kraj: 'divljina', x: 1357.1, z: 436.3 }),
  },
  {
    id: 'garaza', od: '2026-12-24T12:30:00Z', icon: '🏎️', ime: 'Odaberi svoje vozilo',
    opis: 'Svako se vozi drukčije! U auto stanu dvije moći, a bacaš ih naprijed ili iza sebe.',
    korak: 'Na karti Divljine odaberi Sportski svijet', probao: (p) => Object.keys(p.vozila || {}).length > 0,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('sp_tena'),
  },
  {
    id: 'olimpijski', od: '2026-12-24T01:30:00Z', icon: '🥌', ime: 'Curling i olimpijski sportovi',
    opis: 'Curling, plivanje, skokovi u vodu, veslanje, atletika i stolni tenis. Protiv botova ili s prijateljima!',
    korak: 'Grga te čeka uz led za curling', probao: (p) => ['curling', 'curling_papuk', 'trcanje', 'dalj', 'koplje', 'plivanje', 'skokovi', 'veslanje', 'stolni'].some((id) => p.sport?.[id]?.i),
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('sp_grga'),
  },
  {
    id: 'letenje', od: '2026-12-24T00:31:00Z', icon: '✈️', ime: 'Letenje Divljinom',
    opis: 'Sjedni u avion ili raširi zmaja i leti iznad cijele Divljine. Utrkuj se s drugima!',
    korak: 'Kod pilotkinje Zore sjedni u avion', probao: (p) => (p.letenje?.gotovo?.length || 0) > 0,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('dv_zora'),
  },
  {
    id: 'sport', od: '2026-12-24T00:30:00Z', icon: '🏅', ime: 'Sportski svijet',
    opis: 'Nogomet, košarka, skateboard i utrke auta, motora i bicikala! Igraj s prijateljima ili protiv botova.',
    korak: 'Na karti Divljine odaberi Sportski svijet', probao: (p) => !!p.flags?.sp_igra,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('sp_tena'),
  },
  {
    id: 'ledena', od: '2026-12-23T23:45:00Z', icon: '🏒', ime: 'Novi hokej i klizanje', razina: 6,
    opis: 'Klizalište je dvostruko veće! Otmi pak, dodaj i pucaj, ili izvedi salto na ledu.',
    korak: 'Dora te vodi na led', probao: (p) => !!p.zima?.led,
    treba: (p) => !!p.flags?.visitedPapuk, prije: 'kad te Lana s Dilja odvede na Papuk', kamo: () => lik('papuk_dora'),
  },
  {
    id: 'copori', od: '2026-12-23T23:30:00Z', icon: '🏘️', ime: 'Čopori', razina: 5,
    opis: 'Osnuj čopor s prijateljima! Zajedno gradite, imate svoj štand i okupljate se uz vatru.',
    korak: 'Otvori ☰ i odaberi Moj čopor', probao: (p) => (p.copor?.primljeno?.length || 0) > 0,
    treba: (p) => !!p.flags?.visitedDivljina, prije: 'kad prvi put odeš u Divljinu', kamo: () => lik('dv_tin'),
  },
  {
    id: 'gradilista', od: '2026-12-23T20:24:00Z', icon: '🏗️', ime: 'Više gradilišta',
    opis: 'U Divljini možeš imati više gradilišta i jednim dodirom se teleportirati kući.',
    korak: 'Otvori 🎒 pa Gradilišta', probao: (p) => (p.divljina?.kupljeno || 0) > 0,
    treba: (p) => p.divljina?.plot != null, prije: 'kad u Divljini uzmeš prvu parcelu', kamo: () => lik('dv_tin'),
  },
  {
    id: 'bozic', od: '2026-12-23T01:17:00Z', icon: '🎄', ime: 'Božić u Brodu', vrijedi: jeBozic,
    opis: 'Grad je okićen! Pod velikim borom svaki dan te čeka dar.',
    korak: 'Pod borom uzmi današnji dar', probao: (p) => !!p.bozic?.dar || !!p.bozic?.zvj,
    kamo: () => ({ tko: 'Veliki bor', kraj: 'brod', x: BOR_BROD.x, z: BOR_BROD.z + BOR_BROD.r + 1.5 }),
  },
  {
    id: 'raznovrsnost', od: '2026-12-24T12:50:00Z', icon: '🎩', ime: 'Skrivača na novim mjestima',
    opis: 'Nova skrovišta, nove staze i pjesme. A uz svjetlosne stupove čekaju pačići, šeširi i tamburaš!',
    korak: 'Mali Ivo na Trgu pobjede opet broji do deset', probao: (p) => (p.igrice?.skrivaca?.wins || 0) > 1 || ima(p.events?.v),
    kamo: () => lik('ig_ivo'),
  },
  {
    id: 'basne', od: '2026-12-24T00:30:00Z', icon: '🦊', ime: 'Dolina basni',
    opis: 'Uđi u bibliobus i pomozi životinjama iz basni. Ondje te čekaju kurjak, kopun, ždral i Satir.',
    korak: 'Uđi u Tenin bibliobus', probao: (p) => !!p.flags?.visitedBasne, kamo: () => lik('bs_tena_brod'),
  },
  {
    id: 'ukrasi', od: '2026-12-23T23:45:00Z', icon: '👗', ime: 'Puno novih ukrasa',
    opis: 'Obuci psa! Odjeća, šeširi, naušnice i krila, a mnogima biraš i boju.',
    korak: 'Otvori 🎒 pa Ukrasi', probao: (p) => !!p.ukrasi?.nosi?.tijelo || !!p.ukrasi?.nosi?.usi,
    kamo: () => lik('cico'),
  },
  {
    id: 'duboke', od: '2026-12-23T20:30:00Z', icon: '🕯️', ime: 'Duboke tamnice', razina: 6,
    opis: 'Dug put pod zemlju: otimači, zagonetke, škrinje i bos koji čuva relikviju. Možeš i {sam|sama}!',
    korak: 'Uđi u Ledene dubine', probao: (p) => Object.keys(p.pohodi?.dub || {}).length > 0,
    kamo: () => ({ tko: 'Ledene dubine', kraj: DUBOKE.led.ulaz.region, x: DUBOKE.led.ulaz.out.x, z: DUBOKE.led.ulaz.out.z }),
  },
  {
    id: 'pomocnici', od: '2026-12-23T19:45:00Z', icon: '🐕‍🦺', ime: 'Psi pomoćnici', razina: 2,
    opis: 'U pohod možeš i bez prijatelja! Unajmi psa za kosti i odaberi svoju klasu.',
    korak: 'U Predvorju čopora povedi psa pomoćnika', probao: (p) => Object.keys(p.pohodi?.najam || {}).length > 0,
    kamo: () => ({ tko: 'Portal čopora', kraj: 'brod', x: POHOD_ULAZ.out.x, z: POHOD_ULAZ.out.z }),
  },
  {
    id: 'grad', od: '2026-12-23T08:00:00Z', icon: '🎻', ime: 'Događanja u Brodu',
    opis: 'Zapleši u kolu na Trgu, otjeraj vrane iz Vrta i povuci splav. Možeš i {sam|sama}.',
    korak: 'S ploče na Trgu pozovi događanje', probao: (p) => GRAD_IDS.some((v) => p.dogadanja?.vrste?.[v]),
    kamo: () => ({ tko: 'Ploča događanja', kraj: 'brod', x: PLOCA_BROD.x - 1.6, z: PLOCA_BROD.z + 1.6 }),
  },
  {
    id: 'krajevi', od: '2026-12-23T09:00:00Z', icon: '🪶', ime: 'Čaplja i Domaći',
    opis: 'Na Gajni se igraš tiho kao čaplja, a u Šumi Striborovoj loviš Domaće.',
    korak: 'Razgovaraj i zaigraj', probao: (p) => Object.keys(p.dogadanja?.vrste || {}).some((v) => ['gajna', 'stribor'].includes(DOGADANJA[v] && regijaDog(v))),
    treba: (p) => !!p.flags?.visitedGajna || !!p.flags?.st_otvoren, prije: 'poslije priče „Izgubljene stranice”',
    // tko je već čitao priču iz knjige, ide ravno u šumu; ostale put vodi na Gajnu
    kamo: (p, tu) => lik(p.flags?.st_otvoren && tu.kraj !== 'gajna' ? 'st_toporko' : 'gj_perka'),
  },
  {
    id: 'kaca', od: '2026-12-23T10:00:00Z', icon: '🍇', ime: 'Grožđe i ježići',
    opis: 'U Vinogorju skačeš po grožđu u velikoj kaci, a na Dilju tražiš ježiće u lišću.',
    korak: 'Razgovaraj i zaigraj', probao: (p) => !!p.dogadanja?.vrste?.kaca || !!p.dogadanja?.vrste?.jezevi,
    treba: (p) => !!p.flags?.visitedVinogorje || !!p.flags?.visitedDilj, prije: 'kad prvi put odeš u Vinogorje',
    kamo: (p, tu) => lik(p.flags?.visitedDilj && (tu.kraj === 'dilj' || !p.flags?.visitedVinogorje) ? 'dilj_neda' : 'vino_rezika'),
  },
  {
    id: 'trikovi', od: '2026-12-24T00:00:00Z', icon: '🛹', ime: 'Trikovi na dasci',
    opis: 'Na Papuku te čeka Velika staza za snowboard, a u Sportskom svijetu skate park. Spajaj trikove!',
    korak: 'Maks te vozi na start', probao: (p) => p.zima?.best?.spust != null || !!p.sport?.skate?.i,
    treba: (p) => !!p.flags?.visitedPapuk, prije: 'kad te Lana s Dilja odvede na Papuk', kamo: () => lik('papuk_maks'),
  },
  {
    id: 'zimske', od: '2026-12-23T15:00:00Z', icon: '🏂', ime: 'Nove zimske igre',
    opis: 'Na Papuku vozi bob s prijateljima, skači na snowboardu, pleši na ledu i igraj hokej!',
    korak: 'Nives te vozi na bob stazu', probao: (p) => ['bob', 'daska', 'spust', 'ples', 'hokej'].some((id) => p.zima?.best?.[id] != null),
    treba: (p) => !!p.flags?.visitedPapuk, prije: 'kad te Lana s Dilja odvede na Papuk', kamo: () => lik('papuk_nives'),
  },
  {
    id: 'dogadanja', od: '2026-12-22T23:24:00Z', icon: '📯', ime: 'Zajednička događanja',
    opis: 'U Divljini ugasi vatru, razveseli jetija ili pleši s drugim psima. Možeš i {sam|sama}.',
    korak: 'Glasnica Vita zna što se događa', probao: (p) => Object.keys(p.dogadanja?.vrste || {}).some((v) => SVA_DOG.includes(v) && regijaDog(v) === 'divljina'), kamo: () => lik('dv_vita'),
  },
  {
    id: 'zvijezde', od: '2026-12-23T01:37:00Z', razina: 28, icon: '🌠', ime: 'Zvijezde Velikog Psa',
    opis: 'Velika nova priča: vrati zvijezde na nebo! Za pse od 28. razine.',
    korak: 'Zvjezdana ima zadatak za tebe', probao: (p) => !!p.quests?.zv_mirzam, kamo: () => lik('dv_zvjezdana'),
  },
  {
    id: 'kopanje', od: '2026-12-23T22:00:00Z', icon: '⛏️', ime: 'Kopaj i gradi brda',
    opis: 'Na svojoj parceli kopaš rupe i tunele i slažeš brda, kocku po kocku. Može i bazen!',
    korak: 'Na svojoj parceli dodirni ⛏️ Kopaj zemlju', probao: (p) => !!p.divljina?.gotovo?.kopanje,
    kamo: (p) => {
      const { x, z } = PARCELE[p.divljina?.plot] || PARCELE[0];
      return { tko: 'Parcele za gradnju', kraj: 'divljina', x, z };
    },
  },
  {
    id: 'vlakic', od: '2026-12-22T18:36:00Z', icon: '🚂', ime: 'Vlakić kroz Divljinu',
    opis: 'Sjedni u vlakić i vozi se do svih osam krajeva Divljine.',
    korak: 'Strojovođa Franjo čeka na postaji', probao: (p) => !!p.quests?.dv_vlak, kamo: () => lik('dv_franjo'),
  },
  {
    id: 'sapice', od: '2026-12-22T18:46:00Z', icon: '🐾', ime: 'Šapice se troše',
    opis: 'Šapice kojima grebeš u Divljini s vremenom se raspadnu. Tada napravi nove od onoga što skupiš.',
    korak: 'Vodič Tin zna sve o šapicama', probao: (p) => ima(p.divljina?.sapiceTr) || ima(p.divljina?.slomljene), kamo: () => lik('dv_tin'),
  },
  {
    id: 'trgovci', od: '2026-12-22T23:24:00Z', icon: '🛒', ime: 'Trgovci u Divljini',
    opis: 'U svakom taboru stoji štand. Svaki trgovac prodaje nešto drugo.',
    korak: 'Glasnica Vita zna gdje su štandovi', probao: (p) => !!p.trgovci?.posjeceno?.length, kamo: () => lik('dv_vita'),
  },
  {
    id: 'cuda', od: '2026-12-22T17:33:00Z', icon: '🎪', ime: 'Osam čuda',
    opis: 'Sviraj klavir šapama, poleti iz topa i vozi se u letećem tanjuru.',
    korak: 'Fićo zna gdje su sva čuda', probao: (p) => !!p.cuda?.nadjeno?.length, kamo: () => lik('dv_fico'),
  },
  {
    id: 'tamnice', od: '2026-12-23T03:33:00Z', icon: '🗝️', ime: 'Nove tamnice',
    opis: 'Deset špilja i hramova punih zagonetki. Na kraju svake čeka škrinja.',
    korak: 'Uđi u tamnicu i nađi škrinju', probao: (p) => DVT.some((t) => p.tamnice?.[t.id]?.firstDone),
    kamo: (p, tu, ulazi) => {
      const d = (s) => (tu.kraj === 'divljina' ? Math.hypot(s.x - tu.x, s.z - tu.z) : 0);
      const l = ulazi.filter((s) => !p.tamnice?.[s.id]?.firstDone);
      const { ime, x, z } = (l.length ? l : ulazi).slice().sort((a, b) => d(a) - d(b))[0];
      return { tko: ime, kraj: 'divljina', x, z };
    },
  },
];
export const NAJNOVIJE = Math.max(...NOVO.map((n) => Date.parse(n.od)));

/** Zapis u napretku: { do: do kojeg su trenutka novosti pokazane }. null = još ništa. */
export const popraviNovosti = (s) => (Number.isFinite(s?.do) ? { do: s.do } : null);

/** Što povratniku pokazati samo od sebe (najviše NAJVISE). zadnjiPut = kad je pas zadnji put igrao. */
export function zaPovratnika(progress, { zadnjiPut = 0, razina = 1, sad = Date.now() } = {}) {
  const st = popraviNovosti(progress.novosti);
  const od = st ? st.do : zadnjiPut - STANKA;
  return NOVO.filter((n) => Date.parse(n.od) > od && (n.vrijedi?.(sad) ?? true) && razina >= (n.razina || 0) && (n.treba?.(progress) ?? true) && !n.probao(progress)).slice(0, NAJVISE);
}
/** Cijeli popis za izbornik. */
export const sveNovosti = (sad = Date.now()) => NOVO.filter((n) => n.vrijedi?.(sad) ?? true);

const OTVORENO = new Set(['brod', 'poloj', 'ramarin', 'vinogorje', 'dilj', 'papuk', 'gajna', 'stribor', 'basne', 'zagreb', 'divljina', 'sklonista']);
const MIRNO_S = 2.5; // pas toliko stoji i ništa ne radi prije nego što se prozor pokaže
const STIGAO_M = 6;

export class Novosti {
  constructor(game, { zadnjiPut = 0, ulazi = [] } = {}) {
    this.g = game;
    this.ulazi = ulazi;
    this.cilj = null; // kamo vodi strelica: { id, naslov, korak, tko, kraj, x, z }
    this.mirno = 0;
    const p = game.progress;
    p.novosti = popraviNovosti(p.novosti);
    // novom igraču je sve novo: njega vode questovi
    this.red = game.novak ? [] : zaPovratnika(p, { zadnjiPut, razina: game.levelInfo.level });
    if (!this.red.length) this.zapisi();
    this.modal = document.getElementById('novostiModal');
    this.klik = (e) => {
      const b = e.target.closest?.('[data-novo]');
      if (b) this.vodi(b.dataset.novo);
    };
    this.modal?.addEventListener('click', this.klik);
  }

  dispose() {
    this.modal?.removeEventListener('click', this.klik);
  }

  zapisi() {
    this.g.progress.novosti = { do: Math.max(NAJNOVIJE, this.g.progress.novosti?.do || 0) };
  }

  /** Smije li prozor sada iskočiti: pas stoji na otvorenom, a igrač ni s kim ne razgovara i ništa ne radi. */
  get slobodan() {
    const g = this.g;
    const { ui } = g;
    return g.started && !g.traveling && OTVORENO.has(g.region)
      && !ui.dialogueOpen && !ui.chatOpen && !ui.modalOpen && !g.pokreti?.otvoren
      && !g.moci?.natjecanje() && !g.koraci?.nosi && !g.zvijezde?.moj && !g.dogadanja?.pomaze
      && !g.mounted && !g.vlak?.sjedim && !g.letenje?.vozi && !g.swimming && g.grounded
      && !g.gradnja?.build && !(g.region === 'divljina' && g.gradnja?.noc?.aktivna)
      && !g.keys?.size && Math.hypot(g.vel.x, g.vel.z) < 0.2;
  }

  update(dt) {
    if (this.red.length) {
      this.mirno = this.slobodan ? this.mirno + dt : 0;
      if (this.mirno >= MIRNO_S) {
        const popis = this.red;
        this.red = [];
        this.zapisi();
        this.g.saveSoon();
        this.crtaj(popis, true);
      }
    }
    const c = this.cilj;
    if (!c) return;
    const { putokaz, region, pos } = this.g;
    if (putokaz !== `novo:${c.id}`) this.cilj = null;
    else if (region === c.kraj && Math.hypot(c.x - pos.x, c.z - pos.z) < STIGAO_M) this.stigao();
  }

  stigao() {
    const { g, cilj } = this;
    this.cilj = null;
    g.putokaz = null;
    g.sniff = null;
    g.updateTracker();
    g.ui.toast({ icon: '🎉', title: `Tu smo: ${cilj.tko}!`, text: cilj.korak });
  }

  /** Iz izbornika: cijeli popis. */
  otvori() {
    if (this.red.length) {
      this.red = [];
      this.zapisi();
      this.g.saveSoon();
    }
    this.crtaj(sveNovosti(), false);
  }

  crtaj(popis, povratak) {
    const { g } = this;
    if (!this.modal) return;
    const red = (n) => {
      const rano = g.levelInfo.level < (n.razina || 0) ? `od ${n.razina}. razine` : n.treba?.(g.progress) === false ? n.prije : '';
      const zna = n.probao(g.progress);
      return `<li class="novoRed"><i>${n.icon}</i><div><b>${n.ime}${zna ? ' <em>✓ već znaš</em>' : ''}</b><span>${n.opis}</span></div>${rano ? `<small>${rano}</small>` : `<button type="button" class="miniBtn main" data-novo="${n.id}" aria-label="Vodi me: ${n.ime}">🐽 Vodi me</button>`}</li>`;
    };
    this.modal.querySelector('#novostiBody').innerHTML = g.ui.rod(`<p class="novoUvod">${povratak ? 'Dok te nije bilo, u igri se pojavilo svašta novo. Odaberi što želiš prvo vidjeti!' : 'Odaberi što želiš vidjeti, a njuška će te odvesti.'}</p><ul class="novoPopis">${popis.map(red).join('')}</ul>${povratak ? '<p class="novoDno">Ovo poslije nađeš u izborniku ☰ pod „Što je novo”.</p>' : ''}`);
    this.modal.querySelector('.modalCard').scrollTop = 0;
    g.ui.showModal('novostiModal');
  }

  vodi(id) {
    const n = NOVO.find((x) => x.id === id);
    if (!n) return;
    const { g } = this;
    this.cilj = { id, naslov: n.ime, korak: n.korak, ...n.kamo(g.progress, { kraj: g.region, x: g.pos.x, z: g.pos.z }, this.ulazi) };
    g.ui.closeModal('novostiModal');
    const { kraj, x, z } = this.cilj;
    g.putokaz = `novo:${id}`;
    if (g.region === kraj && Math.hypot(x - g.pos.x, z - g.pos.z) < STIGAO_M) this.stigao();
    else g.vodiMe(g.putokaz);
  }

  /** Za vodič „Što sada?” (game.vodicCilj). */
  vodic() {
    return this.cilj && { cilj: true, ...this.cilj };
  }
}
