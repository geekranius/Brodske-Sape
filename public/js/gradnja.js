// Divljina u igri: skupljanje sitnica, grebanje izvora šapicama, izrada, gradnja na parceli
// (dijelovi po mreži, katovi, zemlja u kockama, voda), farma, sanduci, noćne sjene i stablo Divljine.
// Gradnja se sprema u napredak psa (progress.divljina) i ide svima preko hosta ('gradnja'),
// pa se dom vidi na svakom serveru. Sjene računa vlasnik parcele i šalje ih drugima ('sjene').
import { ZG_SPAWN } from './zagreb-sadrzaj.js';
import * as THREE from 'three';
import {
  STANICE, RESURSI, SAPICE, IZVORI, RECEPTI, DIJELOVI, MATERIJALI, MAT_IDS, DIO_IDS, GRUPE, KAT, MAX_KAT,
  USJEVI, VODA_UBRZANJE, KOKOS, STIPE_TRGOVINA, NACRTI, SJENE, valSjena, VJESTINE, GRANE, STANICA_DOSEG,
  graditeljRazina, GRANICA_DIJELOVA,
} from './gradnja-podaci.js';
import { NAJVISE_GRADILISTA, cijenaSljedeceg } from './gradilista-podaci.js';
import {
  popraviStanje, ukupno, kapacitetTorbe, istresiSitnice, oduzmi, dodaj, vjestina, VJ, razinaGraditelja, bodoviVjestina,
  mozeUcitiVjestinu, xpDoSljedece, udaraca, UDARAC_S, dobitIzvora, trosiSapice, izdrzeJos, sapiceZa, sapiceZaGrebanje, udioSapica,
  mjesta, cxz, poljeOd, prviSlobodniKat, prvoMiniMjesto, cijenaZa, mozePostaviti,
  sazmi, rasklopi, ocjenaNoci, SMJER, STRANA, POLJA, TRAKA_MJESTA, TRAKA_RED, zakljucanDio, zidIza, rubZida, bezZida,
  svaGradilista, raspakiraj, sazmiDijelove, prebaciGradiliste, napustiGradiliste, slobodnihPrava,
} from './gradnja-logika.js';
import {
  PARCELE, PARCELA, PREDJELI, CELL, MJESTA, visinaParcele, osnovaVrha, parcelaAt, komadIzvora, doba, tama, DAN,
} from './divljina-teren.js';
import {
  citajTlo, razlijVodu, bazaPolja, mokroPolje, stupciPolja, poljeStupca, zapamtiBazu, ocistiBaze, mozeVodu, vodaIzKante, VODA_ISPOD,
} from './tlo-parcele.js';
import { NAJVISE_KATOVA, stojiNa, zastoPada } from './oslonac.js';
import { Kopanje } from './kopanje.js';
import { dioModel, obrisModel, okvirPolja, mat } from './gradnja-modeli.js';
import { BEZ_UKRASA } from './physics.js';
import {
  kutijeParcele, zaliha, potrosi, spremiUSanduke, planiraj, stanjeRecepta, tekstFali, kolikoPuta, izvediPlan, izradiRecept,
  prijedlogIzrade, ZAMAH, uZlatnom, bonusZamaha,
} from './izrada.js';
import { BrzaTraka, brojZaMjesto, kratkoIme } from './brza-traka.js';
import { Sakupljanje } from './sakupljanje.js';
import { keyText } from './ui.js';
import { Napadaci } from './napadaci.js';
import { modelNapadaca, MODELI_IDS } from './napadaci-modeli.js';
import { T, ZAREZ } from './jezik.js';
import { CoporGradnja } from './copor-gradnja.js';

const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const resIme = (id, n = 1) => `${RESURSI[id]?.icon || ''} ${n > 1 ? `${n}× ` : ''}${RESURSI[id]?.name || id}`;
const popisRes = (o) => Object.entries(o).map(([k, v]) => `${RESURSI[k]?.icon || ''} ${v} ${RESURSI[k]?.name || k}`).join(', ');
const VIDIK_GRADNJE = 260; // m
const STRANE_SVIJETA = ['sjeverno', 'sjeveroistočno', 'istočno', 'jugoistočno', 'južno', 'jugozapadno', 'zapadno', 'sjeverozapadno'];
const strana = (dx, dz) => STRANE_SVIJETA[(Math.round(Math.atan2(dx, -dz) / (Math.PI / 4)) + 8) % 8];

// kartice izrade; recept s nepoznatom karticom ide pod „Ostalo”
const TABOVI_IZRADE = [['sapice', '🐾 Šapice'], ['materijali', '🧱 Materijali'], ['hrana', '🥧 Hrana'], ['ostalo', '✨ Ostalo']];
const tabRecepta = (r) => (TABOVI_IZRADE.some(([id]) => id === r.tab) ? r.tab : 'ostalo');

const SJENE_NA_KARTI = 20; // m; toliko ih vidi pas bez vještine Noćne oči

export class Gradnja {
  constructor(game) {
    this.g = game;
    this.w = game.worlds?.divljina || null;
    this.st = popraviStanje(game.progress.divljina);
    game.progress.divljina = this.st;
    this.parcele = new Map(); // id parcele → { id, ja, peer, ime, data, grupa, cols, svjetla, zvona, odbija, plamen, kokosi, zastave }
    this.copor = new CoporGradnja(this); // gradilišta čopora: dok pas gradi ondje, alati rade nad njima
    // oznaka mog gradilišta → parcela koju mu je dao ovaj server (kad je moja zauzeta, dobije drugu)
    this.dodjela = new Map(svaGradilista(this.st).map((k) => [k, k]));
    this.vise = false; // zna li server za više gradilišta po psu (javi se popisom)
    this.kupnja = null; // novo gradilište koje čeka potvrdu servera
    this.sakriveno = new Map(); // tuđa gradnja na parceli na kojoj još crtam svoju
    this.build = null;
    this.grebe = null;
    this.sjene = new Map();
    this.sjenaId = 1;
    this.tudje = new Map();
    this.noc = { n: -1, najava: -1, aktivna: false, ukradeno: 0, otjerano: 0, red: [], spawnT: 0, bilo: 0 };
    this.srusen = new Map(); // moji izgrebeni izvori → do kada rastu natrag (ms)
    this.timers = { farma: 0, zastave: 0, svjetla: 0, sjeneNet: 0, sync: -1, toast: 0, provjera: 0, kradja: 0 };
    this.zadnjiTab = 'izrada';
    this.prozor = null;
    this.svjetlaPool = [];
    this.uiInit();
    this.sakupljanje = new Sakupljanje(this);
    game.trackerProviders?.push(() => (this.uDivljini && !this.build && !this.grebe ? this.sakupljanje.trackerItem() : null));
    if (this.w) {
      this.root = new THREE.Group();
      this.root.name = 'gradnja';
      this.w.root.add(this.root);
      this.w.setVodaParcela(this.vodaFn());
      for (let i = 0; i < 4; i++) {
        const l = new THREE.PointLight(0xffa050, 0, 10, 1.6);
        l.visible = false;
        this.w.root.add(l);
        this.svjetlaPool.push(l);
      }
    }
    this.kopanje = new Kopanje(this); // zemlja u kockama: alat, ciljanje i gumbi (kopanje.js)
    this.nap = new Napadaci(this); // otimači i gosti (napadaci.js)
    const on = (type, fn) => {
      game.net.on?.(type, fn);
      game.netHandlers?.push([type, fn]);
    };
    on('gradnja', (m) => this.primiGradnju(m));
    on('gradnja_ok', (m) => this.potvrda(m));
    on('gradnja_popis', (m) => this.primiPopis(m));
    on('peer_leave', (m) => this.makniPeera(m.id));
    on('sjene', (m) => this.primiSjene(m));
    // izgrebeni izvori su samo moji: drugim psima isto stablo i dalje stoji. Zapis putuje s
    // napretkom, pa ni ponovni ulazak ni drugi server ne vraćaju izvor prije vremena.
    for (const [i, u] of Object.entries(this.st.srusen)) {
      if (!komadIzvora(Number(i))) continue;
      this.srusen.set(Number(i), u);
      this.w?.izvorVidljiv(Number(i), false);
    }
    this.renderSva();
    this.timers.sve = 0.4;
  }

  /** Parcela na kojoj na ovom serveru stoji aktivno gradilište (null = nema mjesta ili nema doma). */
  get mojPlot() {
    if (this.copor?.u != null) return this.copor.u; // alati upravo rade nad zemljom čopora
    return this.st.plot == null ? null : this.dodjela.get(this.st.plot) ?? null;
  }

  get progress() {
    return this.g.progress;
  }
  get level() {
    return this.g.levelInfo?.level || 1;
  }
  get uDivljini() {
    return this.g.region === 'divljina' && !!this.w;
  }
  spremi() {
    this.zalihaT = 0; // nešto se promijenilo: zaliha se računa ponovno
    this.g.saveSoon();
  }

  // ------------------------------------------------------------ zaliha: torba + sanduci na mojoj parceli
  naMojojParceli(plot = this.mojPlot) {
    if (plot == null || !this.uDivljini) return false;
    const p = this.zemlja(plot);
    const { x, z } = this.g.pos;
    return x > p.x0 - 4 && x < p.x0 + PARCELA.size + 4 && z > p.z0 - 4 && z < p.z0 + PARCELA.size + 4;
  }
  /** Stoji li pas na nekom gradilištu na kojem smije graditi. */
  get naGradilistu() {
    for (const plot of this.dodjela.values()) if (this.naMojojParceli(plot)) return true;
    const c = this.copor?.tu?.(); // gradilište čopora (copor-gradnja.js)
    return !!c && c.cop === this.g.copori?.moj?.id;
  }
  /** Koja je traka dolje: za gradnju dok se gradi i na gradilištu, inače šapice, moći i hrana. */
  get trakaGradnje() {
    return !!this.build || (this.naGradilistu && !this.obicnaDoma);
  }
  /** S dijelova na šapice, moći i hranu (i kraj gradnje), a na gradilištu i natrag. */
  zamijeniTraku() {
    if (!this.naGradilistu && !this.build) return;
    this.obicnaDoma = this.trakaGradnje;
    this.izlazIzGradnje();
    this.g.audio.ui?.();
    this.osvjeziTraku(true);
  }
  /** { res, kutije, ctx, puta, plan }: vrijedi pola sekunde ili do sljedeće promjene. */
  zal() {
    const now = performance.now();
    if (this.zalihaC && now < this.zalihaT) return this.zalihaC;
    this.zalihaT = now + 500;
    const kutije = this.naMojojParceli() ? kutijeParcele(this.st) : [];
    const res = zaliha(this.st, kutije);
    const ctx = { level: this.level, stanice: this.staniceBlizu() };
    const planovi = new Map();
    const puta = new Map();
    this.zalihaC = {
      res,
      kutije,
      ctx,
      kljuc: `${JSON.stringify(res)}|${[...ctx.stanice].join()}`,
      plan: (cijena) => {
        const k = JSON.stringify(cijena);
        if (!planovi.has(k)) planovi.set(k, planiraj(this.st, res, cijena, ctx));
        return planovi.get(k);
      },
      puta: (cijena) => {
        const k = JSON.stringify(cijena);
        if (!puta.has(k)) puta.set(k, kolikoPuta(this.st, res, cijena, ctx));
        return puta.get(k);
      },
    };
    return this.zalihaC;
  }
  /** Koliko komada dijela može odmah (i od sirovina); null = besplatno. */
  kolikoKomada(id, m) {
    const D = DIJELOVI[id];
    const c = D.teren || D.voda ? D.cijena || {} : cijenaZa(this.st, id, m) || {};
    return Object.keys(c).length ? this.zal().puta(c) : null;
  }
  /** Plati cijenu iz torbe i sanduka; ono čega nema prvo se izradi. */
  plati(cijena) {
    const z = this.zal();
    const plan = z.plan(cijena);
    if (!plan.ok) return false;
    const { izradeno, puta } = izvediPlan(this.st, plan, z.kutije);
    potrosi(this.st, cijena, z.kutije);
    for (const [k, n] of Object.entries(izradeno)) this.sakupljanje.dobit(k, n);
    if (puta) this.dodajXp(puta);
    this.zalihaT = 0;
    return true;
  }
  najblizaStanica(id) {
    const { pos } = this.g;
    const out = [];
    if (this.w.javna[id]) out.push({ ...this.w.javna[id], tekst: 'Vatrište tragača' });
    for (const P of this.svojeParcele()) {
      for (const d of P.data.dijelovi) if (DIJELOVI[d.id].stanica === id) out.push({ ...this.poljeSvijet(P.id, d.c), tekst: 'na tvojoj parceli' });
    }
    return out.sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z))[0] || null;
  }
  /** Što još fali za ono što pas traži: { fali, stanice } ili null kad se više ne traži. */
  stanjePotrage(p) {
    const z = this.zal();
    if (p.d) return z.plan(cijenaZa(this.st, p.d, p.m) || {});
    const r = RECEPTI.find((x) => x.id === p.r);
    return r ? stanjeRecepta(this.st, r, z.ctx, z.kutije, z.res).plan : null;
  }

  // ------------------------------------------------------------ regija
  onRegion(prev, region) {
    this.nap.onRegion(prev, region);
    if (prev === 'divljina' && region !== 'divljina') {
      this.brza.zatvori();
      this.prekiniGrebanje();
      this.izlazIzGradnje();
      this.krajNoci(false);
      this.vratiNebo();
      this.sakupljanje.onRegion(false);
      this.satEl.classList.add('hidden');
      this.dno.classList.add('hidden');
      document.body.classList.remove('uDivljini');
    }
    if (region === 'divljina') {
      const g = this.g;
      g.copori?.salji('gradilista');
      if (!this.progress.flags?.visitedDivljina) g.setFlag('visitedDivljina');
      g.unlock('dv_dosao');
      this.satEl.classList.remove('hidden');
      this.dno.classList.remove('hidden');
      this.trakaKey = '';
      document.body.classList.add('uDivljini');
      this.sakupljanje.onRegion(true);
      if (!this.st.gotovo.uvod) {
        this.st.gotovo.uvod = true;
        setTimeout(() => {
          if (g.disposed) return;
          g.ui.toast({ icon: '🌲', title: 'Divljina', text: 'Sve što ti treba skupiš sam. Grančice i travke leže po tlu, a Vodič Tin na Vatrištu ima prvi zadatak. Dolje je traka sa šapicama, moćima i hranom, a 🎒 je izrada. Na tvom gradilištu na njoj su dijelovi za gradnju.', kind: 'quest', ms: 10000 });
        }, 1600);
      }
    }
  }

  travelDialogue(npc) {
    const g = this.g;
    const u = npc.id === 'dv_tin_brod';
    const options = [
      ...(u ? [{ label: 'Vodi me na glavni trg, u Zagreb 🏰', primary: !g.novak, action: () => { g.ui.closeDialogue(); g.travelTo('zagreb', { ...ZG_SPAWN, text: 'Kroz kamena vrata, pa ravno na glavni trg otvorenog svijeta…', icon: '🏰' }); } }] : []),
      { label: u ? 'Ravno u Divljinu, na Vatrište 🌲' : 'Natrag u Brod 🏙️', primary: true, action: () => { g.ui.closeDialogue(); u ? g.travelTo('divljina', { x: 0, z: 22, ry: Math.PI, text: 'Kroz kamena vrata u Divljinu…', icon: '🌲' }) : g.travelTo('brod', { x: 86, z: 42, ry: Math.PI, text: 'Natrag na Livadu u Brodu…', icon: '🏙️' }); } },
    ];
    // glavni trg je uvijek prvi i zadan, i na putu natrag
    if (!u) options.unshift({ label: 'U Zagreb, na glavni trg 🏰', primary: true, action: () => { g.ui.closeDialogue(); g.travelTo('zagreb', { ...ZG_SPAWN, text: 'Kroz teleporter ravno na Trg bana Jelačića…', icon: '🏰' }); } });
    if (!u) options.push({ label: 'Savjet 💡', action: () => { g.ui.closeDialogue(); g.ui.toast({ icon: '💡', title: 'Tin savjetuje', text: this.savjet(), ms: 9000 }); } });
    options[1].primary = false;
    // tko još nije riješio nijedan zadatak, prvo neka upozna grad: [E] ga ne vodi u Divljinu, ali smije i on
    const prvoVesna = u && g.novak;
    if (prvoVesna) {
      for (const o of options) o.primary = false;
      options.unshift({ label: 'Prvo ću pomoći Vesni 🧡', primary: true, action: () => g.ui.closeDialogue() });
    } else options.push({ label: 'Kasnije', action: () => g.ui.closeDialogue() });
    g.ui.openDialogue({
      npc,
      questTag: 'DIVLJINA',
      lines: prvoVesna
        ? ['Iza Livade je Divljina: tamo psi grebu drvo i kamen i grade svoje domove.', 'Ali Vesna traži psa s dobrim nosom. Pomozi prvo njoj, a ja te čekam ovdje.']
        : u
        ? ['Otvoreni svijet počinje u Zagrebu, na glavnom trgu. Ondje su veseli psi i teleporteri u sve krajeve Divljine.', 'U Divljini psi grebu drvo i kamen, rade šapice i grade svoje domove. Ulaz je otvoren svakom psu!']
        : [npc.idle[Math.floor(Math.random() * npc.idle.length)], 'Želiš natrag u Brod? Kamena vrata su odmah tu.'],
      options,
    });
    return true;
  }

  // Mlinar Stipe: trgovina sjemenom, zemljom i nacrtima
  npcDialogue(npc, actives = []) {
    if (!npc.gradnjaMeni) return false;
    const g = this.g;
    const own = actives.find((q) => q.giver === npc.id);
    const lines = [npc.idle[Math.floor(Math.random() * npc.idle.length)]];
    if (own) lines.push('Kad završiš ono što smo se dogovorili, javi mi se.');
    g.ui.openDialogue({
      npc,
      questTag: 'MLIN',
      lines,
      options: [
        { label: 'Trgovina 🌱', primary: true, action: () => { g.ui.closeDialogue(); this.otvori('stipe'); } },
        { label: 'Savjet 💡', action: () => { g.ui.closeDialogue(); g.ui.toast({ icon: '💡', title: 'Stipe savjetuje', text: this.savjet(), ms: 9000 }); } },
        { label: 'Kasnije', action: () => g.ui.closeDialogue() },
      ],
    });
    return true;
  }

  savjet() {
    return keyText(this.savjetTekst());
  }
  savjetTekst() {
    const st = this.st;
    if (!Object.keys(st.imaSapice).some((id) => id !== 'bose')) return 'Skupi 6 grančica i 4 travke s tla pa u izradi (🎒 dolje na traci) napravi šapice od pruća.';
    if (st.plot == null) return 'Nađi slobodnu parcelu (zeleni rub i natpis SLOBODNA PARCELA), stani unutra i dodirni 🏡 Uzmi parcelu.';
    if (!this.imaDio('zid')) return 'Na svojoj parceli dolje na traci dodirni 🧱 Zid i gradi ga ispred psa (✅ ili E). 🐾 na traci vraća običnu šapu.';
    if (!this.imaDio('panj')) return 'Sagradi radni panj na svojoj parceli. Na njemu radiš daske i slamnate blokove.';
    if (!this.imaDio('baklja') && !this.imaDio('lanterna')) return 'Prije mraka postavi baklje. Sjenice ne ulaze u svjetlo.';
    if (!this.imaDio('gredica')) return 'Gredica daje hranu. Uz vodu raste dvostruko brže: iskopaj rupu (⛏️) i ulij vodu iz kante.';
    if (this.level < 4) return 'Na razini 4 možeš izraditi kožnate šapice za hrastove u Hrastovoj šumi.';
    if (this.level < 7) return 'Na razini 7 dolaze kremene šapice za stijene na Kamenom brijegu. Kamen je jači od drva!';
    return 'Nacrte za željezne kandže i kristalne šapice prodajem ja. Kristali su u žilama rude kod špiljice.';
  }

  // ------------------------------------------------------------ parcele: crtanje
  // ima li pas ukras za dom (ukrasi.js)
  imaUkras = (id) => !!this.g.ukrasi?.ima(id);
  imaDio(id) {
    return this.st.dijelovi.some((d) => d.id === id) || this.st.druga.some((z) => `;${z.dijelovi.d}`.includes(`;${id},`));
  }
  /** Moja gradilišta koja stoje na ovom serveru. */
  svojeParcele() {
    return [...this.dodjela.values()].map((n) => this.parcele.get(n)).filter((P) => P?.ja);
  }
  /** Smije li moj pas graditi i rušiti na toj parceli (isto pravilo vrijedi i na serveru). */
  smijeGraditi(plot) {
    const P = plot == null ? null : this.parcele.get(plot);
    return !!P && (P.cop ? P.cop === this.g.copori?.moj?.id : !!P.ja);
  }
  /** Moja parcela ili zemlja čopora: { x0, z0, x, z }. */
  zemlja(id) {
    return PARCELE[id] || this.copor.zemlja(id);
  }
  plotInfo(id) {
    return PARCELE[id] || null;
  }
  /** Zemlja na parceli: { h, baze, mokro } ili null dok je ravna. */
  tlo(id) {
    const d = id === this.mojPlot && this.st.plot != null ? this.st : this.parcele.get(id)?.data;
    if (!d?.tlo) return null;
    const k = `${d.tlo}|${d.voda}`;
    this.tloC ||= new Map();
    let t = this.tloC.get(id);
    if (t?.k !== k) {
      const h = citajTlo(d.tlo);
      t = { k, h, mokro: razlijVodu(h, d.voda) };
      this.tloC.set(id, t);
    }
    t.baze = d.baze;
    return t;
  }
  // središte polja c parcele i visina dna kata 0 (najviši stupac u polju, ili visina na kojoj gradnja već stoji)
  poljeSvijet(P, c) {
    const p = this.zemlja(P);
    const [cx, cz] = cxz(c);
    const x = p.x0 + cx * CELL + CELL / 2;
    const z = p.z0 + cz * CELL + CELL / 2;
    if (!PARCELE[P]) return { x, z, y: this.copor.visinaTla(p, x, z) };
    const t = this.tlo(P);
    return { x, z, y: visinaParcele(p) + (t ? bazaPolja(t.h, t.baze, t.mokro, c) : 0) };
  }
  // faze za mrežu i modele (rast usjeva, nahranjene kokoši)
  faze(z = this.st, plot = this.mojPlot) {
    const out = {};
    const now = Date.now();
    for (const d of z.dijelovi) {
      if (d.id === 'gredica' && d.e?.s) {
        const idx = Object.keys(USJEVI).indexOf(d.e.s);
        out[`${d.c}:${d.l}`] = this.fazaUsjeva(d, now, z, plot) + 4 * Math.max(0, idx);
      }
      if (d.id === 'kokosinjac' && d.e?.h > now) out[`${d.c}:${d.l}`] = 1;
    }
    return out;
  }
  renderMoj(k = this.st.plot) {
    const plot = k == null ? null : this.dodjela.get(k) ?? null;
    const z = this.zapisOd(k);
    if (plot == null || !z) return;
    const ime = this.g.playerName || this.progress.name || 'Ja';
    this.postaviParcelu(plot, { ja: true, ime, data: { dijelovi: z.dijelovi, tlo: z.tlo, baze: z.baze, voda: z.voda, faze: this.faze(z, plot) } });
  }
  renderSva() {
    for (const k of svaGradilista(this.st)) this.renderMoj(k);
  }
  /** Polja jednog mog gradilišta (aktivno je samo stanje). */
  zapisOd(k) {
    if (k === this.st.plot) return this.st;
    const z = this.st.druga.find((x) => x.plot === k);
    return z ? raspakiraj(z) : null;
  }
  postaviParcelu(id, info) {
    if (!this.w || id == null || !this.zemlja(id)) return;
    const prev = this.parcele.get(id);
    if (prev) this.ocistiParcelu(prev, true);
    const P = { id, ...info, grupa: new THREE.Group(), cols: [], svjetla: [], zvona: [], odbija: [], plamen: [], kokosi: [], zastave: [], vrhovi: [] };
    P.grupa.name = `parcela${id}`;
    this.parcele.set(id, P);
    this.copor.pripremiTlo(P);
    this.osvjeziTlo(id);
    const t = this.tlo(id);
    // dijelovi
    const pod = new Set(P.data.dijelovi.filter((d) => d.id === 'pod' || d.id === 'krov_ravni').map((d) => `${d.c}:${d.l}`));
    for (const d of P.data.dijelovi) {
      const s = this.poljeSvijet(id, d.c);
      const y = s.y + d.l * KAT;
      const naPodu = d.id !== 'pod' && mjesta(d.id, d.r).some((m) => m === 'f' || m === 't') && d.id !== 'blok' && pod.has(`${d.c}:${d.l}`);
      const m = dioModel(d, { x: s.x, z: s.z, y }, { prizemlje: d.l === 0 && !(t && this.praznoIspod(t, d.c)), naPodu, faza: P.data.faze?.[`${d.c}:${d.l}`] || 0, boja: P.ja ? 0xd0302a : 0x3a7ad0, copor: P.izgled, uSusjeda: DIJELOVI[d.id].zidni && zidIza(P.data.dijelovi, d.c, d.l, d.r) === 'susjed', portret: () => this.g.ukrasi?.portret(P.ja ? this.g.selfId : P.peer) });
      m.group.userData.dio = d;
      P.grupa.add(m.group);
      const izd = MATERIJALI[d.m]?.izd ?? 6;
      for (const c of m.cols) {
        c.gradnja = id;
        c.izd = izd;
        c.dioKind = d.id;
        c.ukras = !!DIJELOVI[d.id].ukras; // sjene prolaze kroz ukrase
        this.w.colliders.push(c);
        P.cols.push(c);
      }
      const wx = s.x;
      const wz = s.z;
      if (m.svjetlo) P.svjetla.push({ x: wx, z: wz, y: y + 1.6, r: m.svjetlo });
      if (m.plamen) P.plamen.push(m.plamen);
      if (m.zvono) P.zvona.push({ x: wx, z: wz, r: m.zvono, mesh: m.zvonoMesh, t: -99, k: 0 });
      if (d.id === 'strasilo') P.odbija.push({ x: wx, z: wz, r: DIJELOVI.strasilo.odbija });
      if (m.kokosi) for (const k of m.kokosi) P.kokosi.push(k);
      if (m.zastava) P.zastave.push(m.zastava);
    }
    this.root.add(P.grupa);
    this.w.oznaciParcelu(id, P.ime, !!P.ja);
  }
  /** Je li ispod gradnje iskopano (podrum, bazen): tada nema temelja. */
  praznoIspod(t, c) {
    const baza = bazaPolja(t.h, t.baze, t.mokro, c);
    return stupciPolja(c).some((i) => t.h[i] < baza);
  }
  ocistiParcelu(P, opet = false) {
    this.root?.remove(P.grupa);
    const set = new Set(P.cols);
    const list = this.w.colliders;
    for (let i = list.length - 1; i >= 0; i--) if (set.has(list[i])) list.splice(i, 1);
    for (const [ix, iz] of P.vrhovi) this.w.postaviVrh(ix, iz, osnovaVrha(ix, iz));
    for (const i of P.izvori || []) if (!this.srusen.has(i)) this.w.izvorVidljiv(i, true);
    if (opet) return; // odmah se crta iznova
    this.w.postaviTlo(P.id, null, null);
    this.tloC?.delete(P.id);
    this.w.oznaciParcelu(P.id, null);
    this.parcele.delete(P.id);
  }
  /** Zemlja i voda parcele u svijetu (dijelovi ostaju kakvi jesu). */
  osvjeziTlo(id) {
    // zapis za crtanje prati stanje, da iskopano ostane i kad pas ode na drugo svoje gradilište
    const P = id === this.mojPlot && this.parcele.get(id);
    if (P?.data) Object.assign(P.data, { tlo: this.st.tlo, baze: this.st.baze, voda: this.st.voda });
    const t = this.tlo(id);
    this.w.postaviTlo(id, t?.k, t?.h || null, t?.mokro);
  }
  vodaFn() {
    const stupac = (x, z) => {
      const p = parcelaAt(x, z);
      const t = p && this.tlo(p.id);
      return t ? t.mokro[Math.floor(z - p.z0) * PARCELA.size + Math.floor(x - p.x0)] === 1 : false;
    };
    stupac.razina = (x, z) => {
      const p = parcelaAt(x, z);
      return p ? visinaParcele(p) - VODA_ISPOD : 0;
    };
    return stupac;
  }

  // ------------------------------------------------------------ mreža
  posalji(k = this.st.plot) {
    const g = this.g;
    if (k == null) {
      g.net.send?.({ t: 'gradnja', g: null });
      return;
    }
    const z = this.zapisOd(k);
    if (!z) return;
    const p0 = PARCELE[k];
    const moje = new Set(svaGradilista(this.st));
    const alt = PARCELE.map((p) => p.id).filter((i) => !moje.has(i)).sort((a, b) => Math.hypot(PARCELE[a].x - p0.x, PARCELE[a].z - p0.z) - Math.hypot(PARCELE[b].x - p0.x, PARCELE[b].z - p0.z));
    g.net.send?.({ t: 'gradnja', plot: k, k, ...(k === this.st.glavno ? {} : { d: 1 }), alt, g: sazmi(z, this.faze(z, this.dodjela.get(k) ?? k)) });
  }
  /** Nakon ulaska ili vraćene veze: sva moja gradilišta. Stariji server zna samo za jedno. */
  posaljiSve() {
    this.poslanoSve = true;
    const sva = svaGradilista(this.st);
    if (!this.vise) {
      for (const k of sva) if (k !== this.st.plot) this.makniDodjelu(k);
      if (sva.length) this.posalji();
      return;
    }
    this.g.net.send?.({ t: 'gradnja', popis: sva });
    // prvo dom, da na punom serveru on dobije mjesto
    for (const k of sva.sort((a, b) => (b === this.st.glavno) - (a === this.st.glavno))) this.posalji(k);
  }
  posaljiUskoro() {
    this.timers.sync = 0.35;
  }
  makniDodjelu(k) {
    const plot = this.dodjela.get(k);
    this.dodjela.delete(k);
    const P = this.parcele.get(plot);
    if (P?.ja) this.ocistiParcelu(P);
    const m = this.sakriveno.get(plot);
    this.sakriveno.delete(plot);
    if (m) this.primiGradnju(m); // na toj parceli je tuđa kuća, sad je red na nju
  }
  potvrda(m) {
    const g = this.g;
    const k = m.k ?? this.st.plot;
    if (this.kupnja && m.k === this.kupnja.k) return this.zavrsiKupnju(m.plot);
    if (!svaGradilista(this.st).includes(k)) return;
    if (m.plot == null) {
      const imao = this.dodjela.has(k);
      this.makniDodjelu(k);
      if (!imao) return;
      if (k === this.st.glavno) g.ui.toast({ icon: '🏡', title: 'Nema slobodne parcele', text: 'Na ovom serveru su sve parcele zauzete. Tvoj dom je spremljen i vratit će se čim se parcela oslobodi.' });
      else g.ui.toast({ icon: '🏗️', title: 'Jedno gradilište čeka mjesto', text: 'Na ovom serveru sada nema mjesta za sva tvoja gradilišta. Sve što si {sagradio|sagradila} je spremljeno.' });
      return;
    }
    if (m.plot === this.dodjela.get(k) && this.parcele.get(m.plot)?.ja) return;
    this.makniDodjelu(k);
    this.dodjela.set(k, m.plot);
    if (m.plot !== k) g.ui.toast({ icon: '🏡', title: 'Dom je na drugoj parceli', text: `Tvoja parcela ${k + 1} je ovdje zauzeta, pa je tvoj dom sada na parceli ${m.plot + 1}.`, ms: 8000 });
    this.renderMoj(k);
  }
  // server koji zna za više gradilišta prvo pošalje popis tuđih, pa svako posebno
  primiPopis(m) {
    this.vise = true;
    const tu = new Set(Array.isArray(m.l) ? m.l : []);
    for (const P of [...this.parcele.values()]) if (!P.ja && !P.cop && !tu.has(P.id)) this.ocistiParcelu(P);
    this.sakriveno.clear();
    if (this.poslanoSve) this.timers.sve = 0.2;
  }
  primiGradnju(m) {
    if (!m) return;
    if (m.makni) {
      this.sakriveno.delete(m.plot);
      const P = this.parcele.get(m.plot);
      if (P && !P.ja) this.ocistiParcelu(P);
      return;
    }
    if (!this.vise) {
      if (!m.id) return;
      // isti pas može prijeći na drugu parcelu: makni staru
      for (const P of [...this.parcele.values()]) if (P.peer === m.id && P.id !== m.plot) this.ocistiParcelu(P);
    }
    if (m.plot == null || !PARCELE[m.plot] || this.copor.mjesta.has(m.plot)) return;
    if (this.parcele.get(m.plot)?.ja) {
      this.sakriveno.set(m.plot, m);
      return;
    }
    this.postaviParcelu(m.plot, { ja: false, peer: m.id || null, ime: String(m.name || '').slice(0, 16), data: rasklopi(m.g) });
  }
  makniPeera(id) {
    // kuća ostaje i kad vlasnik izađe; stariji server je tada briše
    for (const P of [...this.parcele.values()]) {
      if (P.peer !== id) continue;
      if (this.vise) P.peer = null;
      else this.ocistiParcelu(P);
    }
    for (const [k, s] of [...this.tudje]) {
      if (s.from === id) {
        s.mesh.removeFromParent();
        this.tudje.delete(k);
      }
    }
  }
  // nakon pukle veze: tko je u međuvremenu otišao, odlazi i njegov dom; novi server još ne zna za moj
  povratak(m) {
    const tu = new Set((m.players || []).map((p) => p.id));
    for (const P of [...this.parcele.values()]) if (P.peer && !tu.has(P.peer)) this.makniPeera(P.peer);
    if (m.resumed) return;
    this.vise = false; // novi server se javi sam
    for (const k of svaGradilista(this.st)) {
      if (this.dodjela.has(k)) continue;
      if (this.parcele.has(k)) continue;
      this.dodjela.set(k, k);
      this.renderMoj(k);
    }
    this.timers.sve = 0.4;
  }

  // ------------------------------------------------------------ više gradilišta
  imeGradilista(k) {
    const p = PARCELE[this.dodjela.get(k) ?? k];
    return `${PREDJELI.find((x) => x.id === p.p)?.name || 'Divljina'}, parcela ${p.id + 1}`;
  }
  /** Pas je došao na drugo svoje gradilište: od sada se gradi, sprema i brani ovo. */
  aktiviraj(k) {
    if (k === this.st.plot || !this.dodjela.has(k)) return;
    this.kopanje.prekini();
    if (this.timers.sync >= 0) {
      this.timers.sync = -1;
      this.posalji();
    }
    // lopovi i sjene s prošlog gradilišta vrate što nose i odu
    for (const s of [...this.sjene.values()]) {
      if (s.nosi) {
        const box = (this.st.spremista[s.nosi.key] = this.st.spremista[s.nosi.key] || {});
        for (const [id, n] of Object.entries(s.nosi.res)) box[id] = (box[id] || 0) + n;
      }
      this.makniSjenu(s);
    }
    this.nap.raspustiGoste();
    this.povijest = [];
    if (this.build) Object.assign(this.build, { pin: null, oznacen: null, kat: null });
    this.oznaci(null);
    if (this.spremisteKey) this.zatvoriProzor();
    prebaciGradiliste(this.st, k);
    this.renderMoj();
    this.trakaKey = '';
    this.spremi();
  }
  // pas stoji na drugom svom gradilištu (susjedna se rubom dodiruju, pa aktivno ima prednost)
  provjeriAktivno() {
    if (this.grebe || this.vuce || this.kopanje.potez || this.dodjela.size < 2 || this.naMojojParceli()) return;
    for (const [k, plot] of this.dodjela) if (k !== this.st.plot && this.naMojojParceli(plot)) return this.aktiviraj(k);
  }
  /** Zašto se novo gradilište na toj parceli ne može uzeti (ili ''). */
  zaprekaNovog(id) {
    const P = this.parcele.get(id);
    if (!PARCELE[id]) return 'Stani na slobodnu parcelu (zeleni rub).';
    if (P) return P.ja ? 'Ovo je već tvoje gradilište.' : `Ovu parcelu već ima ${P.ime}. Potraži zeleni rub i natpis SLOBODNA PARCELA.`;
    if (svaGradilista(this.st).includes(id)) return 'Ovo mjesto pripada tvom gradilištu koje je na ovom serveru dobilo drugu parcelu. Odaberi neku drugu.';
    if (!this.vise) return 'Domaćin ima stariju verziju igre, pa na njegovom serveru možeš imati jedno gradilište.';
    if (slobodnihPrava(this.st) > 0) return '';
    const cijena = cijenaSljedeceg(this.st.kupljeno);
    if (cijena == null) return `Imaš najviše što jedan pas može: ${NAJVISE_GRADILISTA}.`;
    const kosti = this.progress.bones || 0;
    return kosti < cijena ? `Treba ti još ${cijena - kosti} 🦴.` : '';
  }
  /** Novo gradilište: server potvrdi mjesto, a kosti se plate tek tada. */
  novo(id) {
    const g = this.g;
    if (this.kupnja) return;
    const zasto = this.zaprekaNovog(id);
    if (zasto) {
      g.audio.error?.();
      g.ui.toast({ icon: '🏗️', title: 'Ne može ovdje', text: zasto });
      return;
    }
    const kamen = this.kamenZa(id);
    const cijena = slobodnihPrava(this.st) > 0 ? 0 : cijenaSljedeceg(this.st.kupljeno);
    this.kupnja = { k: id, cijena, kamen, do: performance.now() + 6000 };
    g.net.send?.({ t: 'gradnja', plot: id, k: id, d: 1, alt: [], g: sazmi({ dijelovi: [kamen], tlo: '', baze: {}, voda: [] }) });
  }
  zavrsiKupnju(plot) {
    const g = this.g;
    const { k, cijena, kamen } = this.kupnja;
    this.kupnja = null;
    if (plot == null) {
      g.audio.error?.();
      g.ui.toast({ icon: '🏗️', title: 'Ovdje se više ne može', text: 'Parcela je upravo zauzeta, ili su zadnje slobodne parcele sačuvane za pse koji još nemaju dom. Kosti nisu potrošene.', ms: 8000 });
      return;
    }
    if ((this.progress.bones || 0) < cijena) {
      g.net.send?.({ t: 'gradnja', k, g: null });
      return;
    }
    this.progress.bones -= cijena;
    if (cijena) this.st.kupljeno++;
    // aktiviraj() uredno zatvori staro gradilište, a novo je dotad samo zapis s Kamenom doma
    this.st.druga.push({ plot: k, dijelovi: sazmiDijelove([kamen]), tlo: '', baze: {}, voda: [], spremista: {} });
    this.dodjela.set(k, plot);
    this.aktiviraj(k);
    g.updateHud?.(true);
    this.slaviParcelu(plot, kamen.c, cijena ? `Drugi psi vide što gradiš, a graditi i rušiti ovdje možeš samo ti. Plaćeno: ${cijena} 🦴.` : 'Drugi psi vide što gradiš, a graditi i rušiti ovdje možeš samo ti.');
  }
  slaviParcelu(plot, c, text) {
    const g = this.g;
    g.audio.success?.();
    const s = this.poljeSvijet(plot, c);
    g.effects.burst(new THREE.Vector3(s.x, s.y + 0.8, s.z), 0xffe08a, 18, 3, { up: 2.5 });
    g.ui.toast({ icon: '🏡', title: `Parcela ${plot + 1} je tvoja!`, text, kind: 'quest', ms: 9000 });
    this.osvjeziUzmi(true);
    if (this.otvoren) this.osvjeziProzor();
  }
  // Kamen doma sjedne na sjeverni rub parcele, a ne psu na glavu
  kamenZa(id) {
    const { pos } = this.g;
    const p = PARCELE[id];
    const pcx = Math.floor((pos.x - p.x0) / CELL);
    const pcz = Math.floor((pos.z - p.z0) / CELL);
    return { id: 'kamen_doma', c: poljeOd(pcx === 7 && pcz === 0 ? 8 : 7, 0), l: 0, r: 2 };
  }
  /** Mjesto tik izvan ruba parcele, kod Kamena doma, okrenuto prema kući. */
  ulazNa(k) {
    const plot = this.dodjela.get(k);
    if (plot == null) return null;
    const p = PARCELE[plot];
    const kamen = this.zapisOd(k)?.dijelovi.find((d) => d.id === 'kamen_doma');
    const [cx, cz] = cxz(kamen?.c ?? 7);
    const x = p.x0 + cx * CELL + CELL / 2;
    const z = p.z0 + cz * CELL + CELL / 2;
    const S = PARCELA.size;
    // kroz najbliži rub od Kamena doma prema van
    const [van] = [
      { d: z - p.z0, x, z: p.z0 - 2, ry: 0 },
      { d: p.z0 + S - z, x, z: p.z0 + S + 2, ry: Math.PI },
      { d: x - p.x0, x: p.x0 - 2, z, ry: Math.PI / 2 },
      { d: p.x0 + S - x, x: p.x0 + S + 2, z, ry: -Math.PI / 2 },
    ].sort((a, b) => a.d - b.d);
    return { x: van.x, z: van.z, ry: van.ry };
  }
  teleport(k) {
    const g = this.g;
    const cilj = this.ulazNa(k);
    if (!cilj) return g.ui.toast({ icon: '🏗️', title: 'Gradilište čeka mjesto', text: 'Na ovom serveru za njega sada nema slobodne parcele. Sve što si {sagradio|sagradila} je spremljeno.' });
    const why = g.igraci?.zapreka() || g.canFastTravel();
    if (why) return g.ui.toast({ icon: '⏳', title: 'Ne može sada', text: why });
    if (g.igraci) g.igraci.zadnji = g.time;
    g.lastFastTravel = g.time;
    this.prekiniGrebanje();
    this.izlazIzGradnje();
    this.aktiviraj(k);
    g.travelTo('divljina', { ...cilj, text: 'Trčimo kući…', icon: '🏡', name: this.imeGradilista(k) });
    return true;
  }
  /** Moja gradilišta kao mjesta za brzo putovanje na velikoj karti. */
  zaKartu() {
    const { g } = this;
    return [...this.dodjela.keys()].map((k) => {
      const c = this.ulazNa(k);
      const plot = this.dodjela.get(k);
      return { skupina: 'Moja gradilišta', id: `dom:${k}`, region: 'divljina', zone: '', name: k === this.st.glavno ? `Moj dom (parcela ${plot + 1})` : `Gradilište (parcela ${plot + 1})`, icon: k === this.st.glavno ? '🏡' : '🏗️', ...c, unlocked: true, here: g.region === 'divljina' && Math.hypot(c.x - g.pos.x, c.z - g.pos.z) < 6 };
    });
  }
  htmlGradilista() {
    const { g, st } = this;
    const sva = svaGradilista(st);
    let out = '<p class="dvNote">Na svojim gradilištima gradiš i rušiš samo ti. Drugi psi ih vide i mogu ih razgledati, i kad nisi u igri.</p>';
    if (sva.length) out += '<div class="dvGrid">';
    for (const k of sva) {
      const plot = this.dodjela.get(k);
      const c = plot != null ? PARCELE[plot] : null;
      const tu = this.naMojojParceli(plot);
      const n = k === st.plot ? st.dijelovi.length : (st.druga.find((z) => z.plot === k).dijelovi.d.split(';').length);
      const gumb = !c ? '<span class="gChip no">čeka slobodno mjesto</span>' : tu ? '<span class="gChip ok">ovdje si</span>' : `<button type="button" class="dvGo" data-a="kuci" data-v="${k}">🐾 Teleport</button>`;
      const daleko = c && !tu && this.uDivljini ? ` · ${Math.round(Math.hypot(c.x - g.pos.x, c.z - g.pos.z))} m` : '';
      out += `<div class="dvCard"><b>${k === st.glavno ? '🏡' : '🏗️'} ${ESC(this.imeGradilista(k))}</b><small>Dijelova: ${n}/${GRANICA_DIJELOVA}${daleko}</small><div class="dvBtns">${gumb}</div></div>`;
    }
    if (sva.length) out += '</div>';
    out += `<h3>➕ Novo gradilište (${sva.length}/${NAJVISE_GRADILISTA})</h3>`;
    const cijena = cijenaSljedeceg(st.kupljeno);
    const besplatno = slobodnihPrava(st) > 0;
    if (!besplatno && cijena == null) return `${out}<p class="dvNote">Imaš najviše što jedan pas može.</p>`;
    out += `<p class="dvNote">${besplatno ? 'Sljedeće mjesto uzimaš besplatno.' : `Sljedeće košta <b>${cijena} 🦴</b>, a svako iduće više. Ako ga kasnije srušiš, novo mjesto uzimaš besplatno.`}</p>`;
    const p = this.uDivljini ? parcelaAt(g.pos.x, g.pos.z) : null;
    if (p && !this.parcele.has(p.id)) {
      const zasto = this.zaprekaNovog(p.id);
      return `${out}<div class="dvBtns"><button type="button" class="dvGo" data-a="novo" data-v="${p.id}" ${zasto ? 'disabled' : ''}>🏗️ Uzmi parcelu ${p.id + 1}${besplatno ? '' : ` za ${cijena} 🦴`}</button></div>${zasto ? `<p class="dvNote">${ESC(zasto)}</p>` : ''}`;
    }
    const blizu = PARCELE.filter((x) => !this.parcele.has(x.id)).map((x) => ({ x, d: Math.hypot(x.x - g.pos.x, x.z - g.pos.z) })).sort((a, b) => a.d - b.d)[0];
    return `${out}<p class="dvNote">Stani na slobodnu parcelu (zeleni rub).${blizu ? ` Najbliža je parcela ${blizu.x.id + 1}, ${Math.round(blizu.d)} m ${strana(blizu.x.x - g.pos.x, blizu.x.z - g.pos.z)}.` : ' Trenutno su sve zauzete.'}</p>`;
  }

  // ------------------------------------------------------------ sučelje (gumbi, sat, traka gradnje, prozor)
  uiInit() {
    const hud = document.getElementById('hud') || document.body;
    this.satEl = document.createElement('div');
    this.satEl.id = 'dvSat';
    this.satEl.className = 'hidden';
    hud.appendChild(this.satEl);
    // gradnja kao u Minecraftu: traka s dijelovima je dolje na gradilištu i dok se gradi; dodir na dio = gradiš, 🐾 = obična šapa
    const stani = (el) => {
      for (const ev of ['touchstart', 'pointerdown', 'mousedown']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    };
    this.dno = document.createElement('div');
    this.dno.id = 'dvDno';
    this.dno.className = 'hidden';
    this.dno.innerHTML = '<button type="button" id="dvIzlaz" class="hidden"></button><button type="button" id="dvUzmi" class="hidden"></button><button type="button" id="dvBrzo" class="hidden"></button><button type="button" id="dvKopaj" class="hidden"></button><button type="button" id="dvKuci" class="hidden">🏡 Moja gradilišta</button><div id="gradnjaBar" class="hidden"></div><div id="dvAkcije" class="hidden"></div><div id="dvMeni" class="hidden"></div><div id="dvTraka"></div>';
    document.body.appendChild(this.dno);
    stani(this.dno);
    this.bar = this.dno.querySelector('#gradnjaBar');
    this.akc = this.dno.querySelector('#dvAkcije');
    this.trakaEl = this.dno.querySelector('#dvTraka');
    this.uzmiBtn = this.dno.querySelector('#dvUzmi');
    this.akc.innerHTML = `
      <button type="button" data-g="kopaj" class="gTlo" title="R: kopaj">⛏️<small>kopaj</small></button>
      <button type="button" data-g="dodaj" class="gTlo" title="R: dodaj">⛰️<small>dodaj</small></button>
      <button type="button" data-g="velicina" class="gTlo gVel" title="Q: veličina"></button>
      <button type="button" data-g="odozgo" class="gOdozgo" title="V: pogled odozgo">🔭<small>odozgo</small></button>
      <button type="button" data-g="gore" class="gDio" title="Q: više">▲<small>više</small></button>
      <button type="button" data-g="dolje" class="gDio" title="Z: niže">▼<small>niže</small></button>
      <button type="button" data-g="okreni" class="gDio" title="R: okreni">🔄<small>okreni</small></button>
      <button type="button" data-g="vrati" title="U: vrati zadnje">↩️<small>vrati</small></button>
      <button type="button" data-g="rusenje" class="gRus gDio" title="X: sruši">🧹<small>ruši</small></button>
      <button type="button" data-g="postavi" class="gGo" title="E: postavi">✅<small>postavi</small></button>`;
    this.dno.addEventListener('click', (e) => {
      const b = e.target.closest('[data-g]');
      if (!b) return;
      e.preventDefault();
      this.barAkcija(b.dataset.g, b.dataset.v);
    });
    this.uzmiBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (this.uzmiId != null) this.uzmiParcelu(this.uzmiId);
    });
    this.kuciBtn = this.dno.querySelector('#dvKuci');
    this.kuciBtn.addEventListener('click', (e) => {
      e.preventDefault();
      this.otvori('gradilista');
    });
    this.brzoBtn = this.dno.querySelector('#dvBrzo');
    this.brzoBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (this.brzo) this.izradiKomada(this.brzo, 1);
    });
    this.dno.querySelector('#dvIzlaz').addEventListener('click', (e) => {
      e.preventDefault();
      this.kopanje.vanIzRupe();
    });
    this.dno.querySelector('#dvKopaj').addEventListener('click', (e) => {
      e.preventDefault();
      this.kopanje.udji(-1);
    });
    this.slot = 0;
    this.brza = new BrzaTraka(this); // dodir, držanje i mali izbornik (šapice, hrana)
    this.kriz = document.createElement('div');
    this.kriz.id = 'dvKriz';
    document.body.appendChild(this.kriz);
    // precizno ciljanje: kratki dodir na scenu (ili klik mišem bez uhvaćenog pokazivača) odabere točno mjesto gradnje
    const cv = this.g.canvas;
    // kao u Minecraftu na mobitelu: kratki dodir gradi tamo, dug pritisak na dio ga ruši
    const zrakaIz = (x, y) => {
      const r = cv.getBoundingClientRect();
      return this.zrakaEkrana(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    };
    // obris je blizu prsta (pa ga prst vuče umjesto da okreće kameru)
    const blizuObrisa = (p) => {
      const b = this.build;
      const t = b?.cilj;
      if (!p || !t || t.c == null || t.plotId == null || !b.obris?.group.visible) return false;
      const s = this.poljeSvijet(t.plotId, t.c);
      return Math.hypot(p.x - s.x, p.z - s.z) < 2.2;
    };
    this.onTapDown = (e) => {
      if (e.target !== cv || !this.build) return;
      // drugi prst (zumiranje ili okretanje s dva prsta) prekida vučenje i dodir
      if (this.tap && this.tap.id !== e.pointerId) {
        clearTimeout(this.tap.timer);
        this.tap.gotov = true;
        this.vuce = null;
        this.kopanje.prekini();
        return;
      }
      clearTimeout(this.tap?.timer);
      const t = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      const b = this.build;
      if (this.kopanje.radi) {
        this.tap = t;
        if (document.pointerLockElement !== cv) this.kopanje.dodir(t, zrakaIz, e.pointerType === 'mouse');
        return;
      }
      if (document.pointerLockElement !== cv) {
        const z = zrakaIz(t.x, t.y);
        const p = z && this.pogodak(z);
        // vuci obris: u pogledu odozgo svaki prst, inače prst koji krene s obrisa
        if (!b.rusenje && p && (this.odozgo || blizuObrisa(p))) {
          t.vuci = true;
          this.vuce = e.pointerId;
          if (this.odozgo) {
            b.pin = { z, sx: t.x, sy: t.y, px: this.g.pos.x, pz: this.g.pos.z };
            b.skrij = false;
          }
        }
        t.timer = setTimeout(() => {
          if (this.tap !== t || !this.build) return;
          const p2 = this.pogodak(zrakaIz(t.x, t.y));
          if (p2?.dio && this.mozeRusiti(p2.dio)) {
            t.gotov = true;
            this.vuce = null;
            navigator.vibrate?.(35);
            this.srusiDio(p2.dio);
          }
        }, 520);
      }
      this.tap = t;
    };
    this.onTapMove = (e) => {
      const t = this.tap;
      if (!t || t.id !== e.pointerId || t.gotov) return;
      if (this.kopanje.radi) {
        this.kopanje.povuci(t, e);
        return;
      }
      const pomak = Math.hypot(e.clientX - t.x, e.clientY - t.y);
      if (pomak > 10) {
        clearTimeout(t.timer);
        t.pomak = true;
      }
      if (t.vuci && t.pomak && this.build) {
        // obris klizi za prstom i hvata se za polja
        const z = zrakaIz(e.clientX, e.clientY);
        if (z) this.build.pin = { z, sx: e.clientX, sy: e.clientY, px: this.g.pos.x, pz: this.g.pos.z };
        this.build.skrij = false;
      }
    };
    this.onTapUp = (e) => {
      const t = this.tap;
      this.tap = null;
      if (t) clearTimeout(t.timer);
      if (t?.id === e.pointerId) this.vuce = null;
      if (this.kopanje.radi) {
        if (t?.id === e.pointerId) this.kopanje.pusti(t, e.target === cv && document.pointerLockElement !== cv);
        return;
      }
      if (!t || t.gotov || t.id !== e.pointerId || !this.build) return;
      if (document.pointerLockElement === cv) return; // s uhvaćenim mišem cilja se križićem
      const b = this.build;
      // pušten obris koji si vukao: dio se sagradi tamo
      if (t.vuci && t.pomak) {
        this.postavi();
        return;
      }
      if (t.pomak || e.target !== cv) return; // to je bilo okretanje kamere
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 14 || performance.now() - t.t > 450) return;
      const z = zrakaIz(e.clientX, e.clientY);
      const p = z && this.pogodak(z);
      if (!p) return;
      if (b.rusenje) {
        if (p.dio && this.mozeRusiti(p.dio)) this.srusiDio(p.dio);
        else this.g.ui.toast({ icon: '🧹', title: 'Tu nema dijela', text: 'Dodirni dio koji želiš srušiti.' });
        return;
      }
      b.pin = { z, sx: e.clientX, sy: e.clientY, px: this.g.pos.x, pz: this.g.pos.z };
      this.postavi();
    };
    // prekinut dodir (npr. povučena traka obavijesti na mobitelu) ne smije zaključati cilj
    this.onTapOdustani = () => {
      this.tap = null;
      this.vuce = null;
      this.kopanje.prekini();
      if (this.build) this.build.pin = null;
    };
    this.onTapCancel = () => {
      clearTimeout(this.tap?.timer);
      this.tap = null;
      this.vuce = null;
      this.kopanje.prekini();
    };
    if (cv) {
      cv.addEventListener('pointerdown', this.onTapDown);
      cv.addEventListener('pointerup', this.onTapUp);
      cv.addEventListener('pointermove', this.onTapMove);
      cv.addEventListener('pointercancel', this.onTapCancel);
    }
    document.addEventListener('visibilitychange', this.onTapOdustani);
    window.addEventListener('blur', this.onTapOdustani);
    this.modal = document.getElementById('gradnjaModal');
    this.body = document.getElementById('gradnjaBody');
    this.modal?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (!b || b.disabled) return;
      e.preventDefault();
      this.akcija(b.dataset.a, b.dataset.v, b.dataset.w);
    });
  }
  dispose() {
    this.nap.dispose();
    this.prekiniGrebanje();
    this.izlazIzGradnje();
    this.vratiNebo();
    for (const P of [...this.parcele.values()]) this.ocistiParcelu(P);
    for (const s of this.sjene.values()) s.mesh.removeFromParent();
    for (const s of this.tudje.values()) s.mesh.removeFromParent();
    this.sakupljanje.dispose();
    this.root?.removeFromParent();
    for (const l of this.svjetlaPool) l.removeFromParent();
    this.w?.setVodaParcela(null);
    for (const [i] of this.srusen) this.w?.izvorVidljiv(i, true);
    this.brza.zatvori();
    this.brza.dispose();
    this.satEl.remove();
    this.dno.remove();
    this.kriz.remove();
    this.g.canvas?.removeEventListener('pointerdown', this.onTapDown);
    this.g.canvas?.removeEventListener('pointerup', this.onTapUp);
    this.g.canvas?.removeEventListener('pointermove', this.onTapMove);
    this.g.canvas?.removeEventListener('pointercancel', this.onTapCancel);
    document.removeEventListener('visibilitychange', this.onTapOdustani);
    window.removeEventListener('blur', this.onTapOdustani);
    this.g.ui.closeModal?.('gradnjaModal');
    document.body.classList.remove('uDivljini', 'gradim');
  }

  // ------------------------------------------------------------ interakcije (E)
  interactions() {
    const g = this.g;
    if (!this.uDivljini || this.build || g.mounted) return [];
    if (this.grebe) return [{ d: -1, prompt: '🐾 jači zamah', run: () => this.zamahni() }];
    const out = [...this.nap.interactions(), ...this.copor.interactions()];
    const px = g.pos.x;
    const pz = g.pos.z;
    if (this.uzmiId != null && !this.uzmiPlaca) {
      const id = this.uzmiId;
      out.push({ d: 0.05, prompt: `🏡 uzmi parcelu ${id + 1}`, run: () => this.uzmiParcelu(id) });
    }
    const best = this.najbliziIzvor();
    if (best) {
      const iz = IZVORI[best.s.tip];
      const sap = sapiceZaGrebanje(this.st, best.s.tip);
      const zasto = sap ? '' : sapiceZa(this.st, best.s.tip) ? 'odaberi jače šapice' : `treba ${SAPICE[SAPICE_ZA[iz.razina]].name.toLowerCase()}`;
      const zadnji = sap && izdrzeJos(this.st, sap, best.s.tip) === 1 ? ' <span style="color:#ffb29e">(šapice pucaju!)</span>' : '';
      out.push({ d: best.d, prompt: `grebi · ${iz.name}${zasto ? ` <span style="opacity:.7">(${zasto})</span>` : ''}${zadnji}`, run: () => this.pocniGrebanje(best.s.i) });
    }
    // kanta vode
    if (!this.st.kanta && (g.swimming || this.w.isWater(px + Math.sin(g.ry) * 1.4, pz + Math.cos(g.ry) * 1.4))) {
      // tko stoji uz lika na obali (mlinar Stipe), prvo želi razgovarati; za vodu se malo odmakne
      out.push({ d: g.nearestNpc?.() ? 3.9 : 0.5, prompt: 'napuni kantu vodom 💧', run: () => this.napuniKantu() });
    }
    // zajednička radna mjesta na Vatrištu
    for (const [k, p] of Object.entries(this.w.javna)) {
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < 2.4) out.push({ d, prompt: `radi · ${DIJELOVI[k].name}`, run: () => this.otvori('izrada') });
    }
    // moja parcela
    const P = this.parcele.get(this.mojPlot);
    if (P?.ja) {
      for (const d of this.st.dijelovi) {
        const D = DIJELOVI[d.id];
        if (!(D.stanica || D.spremiste || D.gredica || D.zivotinja || D.krevet || D.dom)) continue;
        const s = this.poljeSvijet(this.mojPlot, d.c);
        const y = s.y + d.l * KAT;
        if (Math.abs(g.pos.y - y) > 1.6) continue;
        const dist = Math.hypot(s.x - px, s.z - pz);
        if (dist > 2.2) continue;
        const it = this.radnjaDijela(d);
        if (it) out.push({ d: dist, ...it });
      }
    }
    return out;
  }
  /** Stablo, grm ili stijena na dohvat šape: { s, d } ili null. */
  najbliziIzvor() {
    const { x: px, z: pz } = this.g.pos;
    let best = null;
    for (const s of this.w.izvoriBlizu(px, pz, 4)) {
      if (!s.vidljiv) continue;
      const dx = s.x - px;
      const dz = s.z - pz;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
      const d = Math.hypot(dx, dz) - s.rad * s.s;
      if (d < 1.5 && (!best || d < best.d)) best = { s, d };
    }
    return best;
  }
  /** Navuci šapice koje je igrač odabrao; null = pas opet sam bira najbolje. */
  odaberiSapice(id) {
    const { st } = this;
    if (id && !st.imaSapice[id]) return;
    this.prekiniGrebanje();
    this.izlazIzGradnje();
    st.sapNacin = id ? 'rucno' : 'auto';
    if (id) {
      st.sapice = id;
      delete st.sapSkrivene[id];
    }
    this.g.audio.ui?.();
    this.spremi();
    this.osvjeziTraku(true);
  }
  radnjaDijela(d) {
    const D = DIJELOVI[d.id];
    if (D.stanica) return { prompt: `radi · ${D.name}`, run: () => this.otvori('izrada') };
    if (D.spremiste) return { prompt: `otvori · ${D.name.toLowerCase()}`, run: () => this.otvoriSpremiste(d) };
    if (D.dom) return { prompt: 'Kamen doma · izbornik', run: () => this.otvori('gradilista') };
    if (D.krevet) return { prompt: 'odmori se · krevet', run: () => { this.st.gotovo.krevet = { c: d.c }; this.g.izdrzljivost?.napuni(); this.g.ui.toast({ icon: '🛏️', title: 'Krevet', text: 'Pas se odmorio i pun je energije. Kad dođeš u Divljinu, budit ćeš se ovdje.' }); this.spremi(); } };
    if (D.gredica) return this.radnjaGredice(d);
    if (D.zivotinja) return this.radnjaKokosi(d);
    return null;
  }

  // ------------------------------------------------------------ grebanje
  pocniGrebanje(i) {
    const g = this.g;
    const s = this.w.izvor(i);
    if (!s?.vidljiv) return;
    const iz = IZVORI[s.tip];
    const sap = sapiceZaGrebanje(this.st, s.tip);
    if (!sap && sapiceZa(this.st, s.tip)) {
      // ima dovoljno jake šapice, samo nisu odabrane: odmah ponudi izbor
      g.audio.error?.();
      this.brza.otvoriZa(0);
      return;
    }
    if (!sap) {
      const treba = SAPICE[SAPICE_ZA[iz.razina]];
      g.audio.error?.();
      g.ui.toast({ icon: '🐾', title: `Za ${iz.name} trebaš jače šapice`, text: `${treba.icon} ${treba.name} (razina psa ${treba.level}). Izradi ih u izradi (🎒 na traci → Šapice).` });
      return;
    }
    if (this.st.plot == null && ukupno(this.st.res) >= kapacitetTorbe(this.st)) {
      // bez parcele nema sanduka: pas istrese višak sitnica da prvo drvo uopće stane
      const van = istresiSitnice(this.st, Object.keys(this.sakupljanje.mreze));
      if (Object.keys(van).length) g.ui.toast({ icon: '🎒', title: 'Pas je napravio mjesta u torbi', text: `Višak je ostavio na tlu: ${popisRes(van)}` });
    }
    if (ukupno(this.st.res) >= kapacitetTorbe(this.st)) {
      g.ui.toast({ icon: '🎒', title: 'Torba je puna', text: 'Spremi stvari u sanduk na svojoj parceli ili ih iskoristi za gradnju.' });
      return;
    }
    if (sap !== this.st.sapice) this.st.sapice = sap;
    this.brza.zatvori();
    const ukupnoUd = udaraca(s.tip, sap, this.st, Math.max(0, (g.getStats().dig || 1) - 1));
    this.w.izvorVidljiv(i, false);
    const kopija = this.w.izvorKopija(i);
    this.w.root.add(kopija);
    this.grebe = { i, s, ukupno: ukupnoUd, ostalo: ukupnoUd, t: 0.15, kopija, sap, tres: 0, faza: 0, krug: -1, dobrih: 0 };
    g.vel.set(0, 0, 0);
    g.emote = null;
  }
  /** Pritisak u zlatnom polju: dvostruki zamah i malo više resursa. Promašaj ne kažnjava. */
  zamahni() {
    const gr = this.grebe;
    if (!gr) return;
    const krug = Math.floor(gr.faza / ZAMAH.krug);
    if (gr.krug === krug) return; // jedan pokušaj po krugu
    gr.krug = krug;
    if (!uZlatnom(gr.faza)) {
      this.g.audio.ui?.();
      return;
    }
    gr.dobrih++;
    gr.ostalo = Math.max(0, gr.ostalo - 2);
    gr.tres = 1.6;
    gr.t = Math.min(gr.t, 0.12);
    navigator.vibrate?.(20);
    this.g.audio.pickup?.();
    this.g.effects.burst(new THREE.Vector3(gr.s.x + (this.g.pos.x - gr.s.x) * 0.3, gr.s.y + 1, gr.s.z + (this.g.pos.z - gr.s.z) * 0.3), 0xffd24a, 16, 3.6, { up: 2.6 });
  }
  prekiniGrebanje() {
    const gr = this.grebe;
    if (!gr) return;
    this.grebe = null;
    this.sakupljanje.prikaziZamah(null);
    gr.kopija.removeFromParent();
    if (!this.srusen.has(gr.i)) this.w.izvorVidljiv(gr.i, true);
  }
  updateGrebanje(dt) {
    const gr = this.grebe;
    if (!gr) return;
    const g = this.g;
    const moving = g.hodaTipkama || g.keys.has('Space') || (g.analog && Math.hypot(g.analog.x, g.analog.z) > 0.3);
    // skok kartom ili na događanje odvede psa daleko od stabla koje je grebao
    const daleko = Math.hypot(gr.s.x - g.pos.x, gr.s.z - g.pos.z) > 8;
    if (moving || daleko || g.traveling || g.region !== 'divljina') {
      this.prekiniGrebanje();
      return;
    }
    g.ry = Math.atan2(gr.s.x - g.pos.x, gr.s.z - g.pos.z);
    gr.tres = Math.max(0, gr.tres - dt * 4);
    gr.kopija.rotation.z = Math.sin(g.time * 40) * 0.04 * gr.tres;
    gr.kopija.rotation.x = Math.cos(g.time * 33) * 0.03 * gr.tres;
    gr.faza += dt;
    this.sakupljanje.prikaziZamah(gr);
    gr.t -= dt;
    if (gr.t > 0) return;
    gr.t = UDARAC_S * (g.izdrzljivost?.tempo ?? 1); // umoran pas grebe sporije, ali uvijek može
    g.izdrzljivost?.trosi?.('udarac');
    gr.ostalo -= 1;
    gr.tres = 1;
    const boja = { grm: 0x5f9a3a, pamuk: 0xffffff, breza: 0xe8e0d0, hrast: 0x7a5636, stijena: 0x9a958c, ruda: 0xd9822b, glina: 0xa0623c, mahovina: 0x6a8a3a }[gr.s.tip];
    g.effects.burst(new THREE.Vector3(gr.s.x + (g.pos.x - gr.s.x) * 0.3, gr.s.y + 0.8, gr.s.z + (g.pos.z - gr.s.z) * 0.3), boja, 8, 2.6, { up: 2.2 });
    if (Math.random() < 0.7) g.audio.dig?.();
    if (gr.ostalo <= 0) this.zavrsiGrebanje();
  }
  zavrsiGrebanje() {
    const gr = this.grebe;
    if (!gr) return;
    this.grebe = null;
    this.sakupljanje.prikaziZamah(null);
    const g = this.g;
    const s = gr.s;
    const iz = IZVORI[s.tip];
    // stablo pada od psa, ostalo se smanji i nestane
    const k = gr.kopija;
    const smjer = Math.atan2(s.x - g.pos.x, s.z - g.pos.z);
    const t0 = g.time;
    const pada = !!iz.pada;
    const anim = () => {
      if (g.disposed) return;
      const t = g.time - t0;
      if (pada) {
        k.rotation.set(Math.cos(smjer) * Math.min(1, t * t * 1.6) * 1.45, 0, -Math.sin(smjer) * Math.min(1, t * t * 1.6) * 1.45);
        if (t > 0.85) k.scale.setScalar(Math.max(0.01, 1 - (t - 0.85) * 2.2));
        if (t > 1.3) {
          k.removeFromParent();
          g.effects.burst(new THREE.Vector3(s.x + Math.sin(smjer) * 3, s.y + 0.6, s.z + Math.cos(smjer) * 3), 0x6fa83f, 26, 4, { up: 2 });
          return;
        }
      } else {
        k.scale.setScalar(Math.max(0.01, 1 - t * 2.5));
        if (t > 0.4) {
          k.removeFromParent();
          return;
        }
      }
      requestAnimationFrame(anim);
    };
    requestAnimationFrame(anim);
    if (pada) g.audio.boom?.();
    const until = Date.now() + iz.raste * 1000;
    this.srusen.set(s.i, until);
    this.st.srusen[s.i] = until;
    const dobit = dobitIzvora(s.tip, gr.sap, this.st, Math.random, bonusZamaha(gr.dobrih));
    const stalo = {};
    let palo = 0;
    for (const [id, n] of Object.entries(dobit)) {
      const k2 = dodaj(this.st, id, n);
      if (k2) stalo[id] = k2;
      palo += n - k2;
    }
    const raspale = trosiSapice(this.st, s.tip, gr.sap);
    this.dodajXp(iz.xp);
    g.addXp(1);
    g.audio.pickup?.();
    this.sakupljanje.poletiIz(s, stalo);
    if (palo) g.ui.toast({ icon: '🎒', title: 'Torba je puna', text: `${palo} je ostalo na tlu. Na svojoj parceli otvori 🎒 → Torba → Spremi sve u sanduke.` });
    this.javiHabanje(gr.sap, s, raspale);
    if (s.tip === 'breza') this.st.gotovo.breza = true;
    if (pada) g.unlock('dv_drvosjeca');
    this.provjeri();
    this.spremi();
  }

  /** Raspale su se ili će uskoro: igrač to mora saznati na vrijeme. */
  javiHabanje(id, izvor, raspale) {
    const g = this.g;
    const S = SAPICE[id];
    if (raspale) {
      const r = RECEPTI.find((x) => x.sapice === id);
      g.audio.boom?.();
      navigator.vibrate?.([40, 40, 80]);
      g.effects.burst(new THREE.Vector3(g.pos.x, g.pos.y + 0.4, g.pos.z), 0xd9b45a, 22, 3.4, { up: 2.4 });
      g.ui.toast({ icon: '💥', title: `${S.name} su se raspale`, text: `Izradi nove (🎒 na traci): ${popisRes(r.iz)}. Dotad nosiš: ${SAPICE[this.st.sapice].name}.`, ms: 9000 });
      this.osvjeziTraku(true);
      return;
    }
    const jos = izdrzeJos(this.st, id, izvor.tip);
    if (jos !== 3 && jos !== 1) return;
    g.ui.toast({ icon: '🧺', title: jos === 1 ? 'Šapice će se raspasti!' : 'Šapice su skoro istrošene', text: `${S.name} izdrže još ${jos}× ${IZVORI[izvor.tip].name}. Popravi ih u izradi (🎒 → Šapice), jeftinije je od novih.` });
  }

  onSniff() {
    if (!this.uDivljini) return;
    this.sjajDo = this.g.time + 6;
  }

  // ------------------------------------------------------------ kanta, Graditelj XP
  napuniKantu() {
    this.st.kanta = true;
    this.g.audio.splash?.();
    this.g.ui.toast({ icon: '💧', title: 'Kanta je puna', text: '🎒 na traci → Gradnja → Teren → Kanta vode, i izlij je (✅) u iskopanu rupu (⛏️) na svojoj parceli. Voda se razlije po cijeloj rupi.' });
    this.spremi();
  }
  dodajXp(n) {
    const prije = razinaGraditelja(this.st);
    this.st.xp += n;
    const poslije = razinaGraditelja(this.st);
    if (poslije > prije) {
      this.g.audio.levelUp?.();
      this.g.ui.toast({ icon: '🔨', title: `Graditelj razine ${poslije}!`, text: '{Dobio|Dobila} si bod za stablo Divljine (🎒 na traci → Vještine).', kind: 'quest' });
    }
  }

  // ------------------------------------------------------------ provjera zastavica za questove
  provjeri() {
    const g = this.g;
    const st = this.st;
    const f = (flag, ok) => ok && !this.progress.flags?.[flag] && g.setFlag(flag);
    const n = (id) => st.dijelovi.filter((d) => d.id === id).length;
    f('dv_sitnice', ((st.res.grancica || 0) >= 6 && (st.res.travka || 0) >= 4) || !!st.gotovo.sapice);
    f('dv_sapice', !!st.gotovo.sapice);
    f('dv_breza', !!st.gotovo.breza);
    f('dv_dom', st.plot != null && n('kamen_doma') > 0);
    f('dv_panj', n('panj') > 0);
    f('dv_kucica', n('zid') + n('prozor') >= 4 && n('vrata') >= 1);
    f('dv_baklje', n('baklja') + n('lanterna') >= 2);
    f('dv_sanduk', st.dijelovi.some((d) => DIJELOVI[d.id].spremiste && ukupno(st.spremista[`${d.c}:${d.l}`]) > 0));
    f('dv_prva_noc', !!st.gotovo.noc);
    f('dv_sadnja', !!st.gotovo.sadnja);
    f('dv_berba', !!st.gotovo.berba);
    f('dv_kokosi', n('kokosinjac') > 0);
    if (st.dijelovi.length >= 50) g.unlock('dv_graditelj');
    if (st.plot != null && n('kamen_doma')) g.unlock('dv_dom');
    if (st.dijelovi.some((d) => d.id === 'pod' && d.l >= 1) && st.dijelovi.some((d) => DIJELOVI[d.id]?.stube)) g.unlock('dv_kat');
  }

  // ------------------------------------------------------------ farma
  fazaUsjeva(d, now = Date.now(), z = this.st, plot = this.mojPlot) {
    if (!d.e?.s) return 0;
    const U = USJEVI[d.e.s];
    if (!U) return 0;
    const k = (now - d.e.t) / (this.vrijemeRasta(d, z, plot) * 1000);
    return k >= 1 ? 3 : k >= 0.4 ? 2 : 1;
  }
  vrijemeRasta(d, z = this.st, plot = this.mojPlot) {
    const U = USJEVI[d.e.s];
    const palac = 1 + vjestina(this.st, 'zeleni_palac') * VJ.zeleni_palac.po;
    return U.raste / palac / (this.uzVodu(d.c, z.voda, plot) ? VODA_UBRZANJE : 1);
  }
  uzVodu(c, voda = this.st.voda, plot = this.mojPlot) {
    const [cx, cz] = cxz(c);
    const t = voda.length ? this.tlo(plot) : null;
    if (t) for (let b = cz - 2; b <= cz + 2; b++) for (let a = cx - 2; a <= cx + 2; a++) if (poljeOd(a, b) >= 0 && mokroPolje(t.mokro, poljeOd(a, b))) return true;
    if (plot == null || !this.w) return false;
    const s = this.poljeSvijet(plot, c);
    for (let a = 0; a < 8; a++) if (this.w.isWater(s.x + Math.cos(a * 0.785) * 4, s.z + Math.sin(a * 0.785) * 4)) return true;
    return false;
  }
  radnjaGredice(d) {
    const g = this.g;
    if (!d.e?.s) {
      const sjeme = Object.keys(USJEVI).find((k) => (this.st.res[k] || 0) > 0 && this.level >= USJEVI[k].level);
      if (!sjeme) return { prompt: 'gredica · nemaš sjemena', run: () => g.ui.toast({ icon: '🌱', title: 'Nemaš sjemena', text: 'Sjeme mrkve daju grmovi kad ih grebeš, a Mlinar Stipe prodaje sjeme kukuruza i bundeve.' }) };
      return {
        prompt: `posadi · ${USJEVI[sjeme].name}`,
        run: () => {
          oduzmi(this.st.res, { [sjeme]: 1 });
          d.e = { s: sjeme, t: Date.now() };
          this.st.gotovo.sadnja = true;
          g.audio.dig?.();
          g.ui.toast({ icon: '🌱', title: `Posađeno: ${USJEVI[sjeme].name}`, text: `Raste ${Math.round(this.vrijemeRasta(d) / 60)} min${this.uzVodu(d.c) ? ' (uz vodu, brže)' : '. Uz vodu bi rasla dvostruko brže'}.` });
          this.dodajXp(2);
          this.promjena();
        },
      };
    }
    const U = USJEVI[d.e.s];
    const k = (Date.now() - d.e.t) / (this.vrijemeRasta(d) * 1000);
    if (k < 1) return { prompt: `${U.name} raste · ${Math.floor(k * 100)} %`, run: () => g.ui.toast({ icon: '🌱', title: `${U.name} raste`, text: `Još oko ${fmt(Math.max(0, (1 - k) * this.vrijemeRasta(d)))}.` }) };
    return {
      prompt: `uberi · ${U.name}`,
      run: () => {
        const n = U.n[0] + Math.floor(Math.random() * (U.n[1] - U.n[0] + 1));
        const k2 = dodaj(this.st, U.daje, n);
        if (!k2) {
          g.ui.toast({ icon: '🎒', title: 'Torba je puna', text: 'Napravi mjesta pa uberi.' });
          return;
        }
        if (Math.random() < 0.5) dodaj(this.st, d.e.s, 1);
        d.e = null;
        this.st.gotovo.berba = true;
        g.audio.success?.();
        g.ui.toast({ icon: RESURSI[U.daje].icon, title: 'Ubrano!', text: `+${k2} ${RESURSI[U.daje].name}` });
        this.dodajXp(4);
        this.promjena();
      },
    };
  }
  kokosiTick(d, now) {
    d.e = d.e || { h: 0, n: 0, t: now };
    const C = KOKOS.ciklus * 1000;
    if (d.e.h > d.e.t) {
      const kraj = Math.min(now, d.e.h);
      const k = Math.floor((kraj - d.e.t) / C);
      if (k > 0) {
        d.e.n = Math.min(KOKOS.max, (d.e.n || 0) + k);
        d.e.t += k * C;
      }
    }
    if (now >= d.e.h) d.e.t = Math.max(d.e.t, Math.min(now, d.e.h || now));
  }
  radnjaKokosi(d) {
    const g = this.g;
    const now = Date.now();
    this.kokosiTick(d, now);
    if (d.e.n > 0) {
      return {
        prompt: `pokupi jaja · ${d.e.n}`,
        run: () => {
          let got = {};
          for (let i = 0; i < d.e.n; i++) for (const [id, a, b] of KOKOS.daje) {
            const n = a + Math.floor(Math.random() * (b - a + 1));
            if (n > 0) got[id] = (got[id] || 0) + dodaj(this.st, id, n);
          }
          got = Object.fromEntries(Object.entries(got).filter(([, v]) => v > 0));
          d.e.n = 0;
          g.audio.pickup?.();
          g.ui.toast({ icon: '🥚', title: 'Kokoši su snesle', text: popisRes(got) || 'Torba je puna.' });
          this.dodajXp(3);
          this.promjena();
        },
      };
    }
    if (d.e.h > now) return { prompt: 'kokoši su site 🐔', run: () => g.ui.toast({ icon: '🐔', title: 'Kokoši su site', text: `Sljedeće jaje za oko ${fmt(Math.max(0, (d.e.t + KOKOS.ciklus * 1000 - now) / 1000))}.` }) };
    if ((this.st.res.klip || 0) < 1) return { prompt: 'kokoši su gladne', run: () => g.ui.toast({ icon: '🌽', title: 'Kokoši su gladne', text: 'Treba im klip kukuruza. Posadi sjeme kukuruza u gredicu (sjeme prodaje Mlinar Stipe).' }) };
    return {
      prompt: 'nahrani kokoši · 🌽 klip',
      run: () => {
        oduzmi(this.st.res, { klip: 1 });
        d.e.h = now + KOKOS.ciklus * 3 * 1000;
        d.e.t = now;
        g.audio.success?.();
        g.ui.toast({ icon: '🐔', title: 'Kokoši jedu', text: `Site su ${Math.round((KOKOS.ciklus * 3) / 60)} min i nesu jaja svakih ${Math.round(KOKOS.ciklus / 60)} min.` });
        this.promjena();
      },
    };
  }
  updateFarma(dt) {
    this.timers.farma -= dt;
    if (this.timers.farma > 0) return;
    this.timers.farma = 3;
    this.osvjeziDrugaPolja();
    if (this.mojPlot == null) return;
    const now = Date.now();
    const f = this.faze();
    const P = this.parcele.get(this.mojPlot);
    if (!P?.ja) return;
    for (const d of this.st.dijelovi) if (d.id === 'kokosinjac') this.kokosiTick(d, now);
    const old = JSON.stringify(P.data.faze || {});
    if (JSON.stringify(f) !== old) {
      this.renderMoj();
      this.posaljiUskoro();
    }
  }
  // na gradilištima na kojima pas nije usjevi također rastu
  osvjeziDrugaPolja() {
    for (const [k, plot] of this.dodjela) {
      const P = this.parcele.get(plot);
      if (k === this.st.plot || !P?.ja || !P.data.dijelovi.some((d) => d.e)) continue;
      if (JSON.stringify(this.faze(P.data, plot)) === JSON.stringify(P.data.faze || {})) continue;
      this.renderMoj(k);
      if (this.vise) this.posalji(k);
    }
  }
  promjena() {
    this.renderMoj();
    this.posaljiUskoro();
    this.provjeri();
    this.spremi();
    if (this.otvoren) this.osvjeziProzor();
  }

  // ------------------------------------------------------------ spremišta
  otvoriSpremiste(d) {
    this.spremisteKey = `${d.c}:${d.l}`;
    this.spremisteDio = d;
    this.otvori('spremiste');
  }
  premjesti(id, smjer, sve = false) {
    const key = this.spremisteKey;
    const D = DIJELOVI[this.spremisteDio?.id];
    if (!key || !D) return;
    const box = (this.st.spremista[key] = this.st.spremista[key] || {});
    const ids = id ? [id] : Object.keys(smjer > 0 ? this.st.res : box);
    for (const k of ids) {
      if (smjer > 0) {
        const mjesto = D.spremiste - ukupno(box);
        const n = Math.min(this.st.res[k] || 0, sve ? Infinity : 10, mjesto);
        if (n <= 0) continue;
        oduzmi(this.st.res, { [k]: n });
        box[k] = (box[k] || 0) + n;
      } else {
        const n = Math.min(box[k] || 0, sve ? Infinity : 10);
        if (n <= 0) continue;
        const k2 = dodaj(this.st, k, n);
        box[k] -= k2;
        if (box[k] <= 0) delete box[k];
      }
    }
    this.provjeri();
    this.spremi();
    this.osvjeziProzor();
  }

  // ------------------------------------------------------------ način gradnje
  udjiUGradnju(dio, mat0, uTraku = false) {
    const g = this.g;
    if (!this.uDivljini) {
      g.ui.toast({ icon: '🌲', title: 'Gradi se u Divljini', text: 'Vodič Tin na Livadi u Brodu vodi u Divljinu.' });
      return;
    }
    const D = DIJELOVI[dio] ? dio : 'zid';
    this.kopanje.prekini();
    const zak = zakljucanDio(this.st, D, this.level, this.imaUkras);
    if (zak) {
      g.ui.toast({ icon: '🔒', title: DIJELOVI[D].name, text: zak });
      return;
    }
    // dio ide na traku: ako ga nema, sjedne na odabrano mjesto (ili zadnje)
    const traka = this.st.traka;
    let i = traka.findIndex((x) => x.d === D);
    const cilj = this.otvoren && this.ciljMjesto ? this.ciljMjesto - 1 : -1;
    if (cilj >= 0 && i >= 0 && i !== cilj) {
      [traka[i], traka[cilj]] = [traka[cilj], traka[i]]; // dio je već na traci: zamijeni mjesta
      i = cilj;
      this.spremi();
    }
    if (i < 0) {
      i = cilj >= 0 ? cilj : this.slot > 0 ? this.slot - 1 : TRAKA_MJESTA - 1;
      traka[i] = { d: D };
      this.spremi();
    }
    if (mat0 && MATERIJALI[mat0] && DIJELOVI[D].mat && this.level >= MATERIJALI[mat0].level) traka[i].m = mat0;
    this.slot = i + 1;
    this.pokreniGradnju(D, traka[i].m, uTraku);
  }
  /** Uđi u gradnju s dijelom D (kopanje ulazi ovuda bez mjesta na traci). */
  pokreniGradnju(D, m, uTraku = false) {
    const { g } = this;
    const mt = DIJELOVI[D].mat ? (m && this.level >= MATERIJALI[m].level ? m : this.najboljiMat()) : this.najboljiMat();
    const stari = this.build;
    this.build = { dio: D, mat: mt, rot: stari && stari.dio === D ? stari.rot : 0, kat: null, cilj: null, razlog: '', obris: stari?.obris || null, kljuc: stari?.kljuc || '', pin: stari?.pin || null };
    this.obicnaDoma = false; // tko gradi, i poslije treba dijelove
    this.prekiniGrebanje();
    if (uTraku || !stari) g.ui.closeAllModals();
    this.bar.classList.remove('hidden');
    this.akc.classList.remove('hidden');
    this.akc.classList.remove('rusim');
    document.body.classList.add('gradim');
    this.kopanje.uGradnji();
    this.osvjeziBar(true);
  }
  izlazIzGradnje() {
    this.kopanje.izlaz();
    this.slot = 0;
    this.postaviOdozgo(false);
    this.oznaci(null);
    this.trakaKey = '';
    if (!this.build) return;
    this.build.obris?.group.removeFromParent();
    this.build = null;
    this.bar.classList.add('hidden');
    this.akc.classList.add('hidden');
    this.akc.classList.remove('rusim');
    document.body.classList.remove('gradim');
    this.osvjeziTraku();
  }
  // dodir na mjesto trake: 0 = bez gradnje, 1..18 = dio; ponovni dodir na isti dio mijenja materijal
  odaberiSlot(i) {
    if (!this.uDivljini) return;
    if (i <= 0) {
      this.izlazIzGradnje();
      return;
    }
    const t = this.st.traka[i - 1];
    if (!t?.d) return;
    if (this.build && this.slot === i) {
      if (DIJELOVI[t.d].mat) this.sljedeciMat();
      return;
    }
    this.slot = i;
    this.udjiUGradnju(t.d, t.m);
  }
  sljedeciMat() {
    const b = this.build;
    if (!b || !DIJELOVI[b.dio].mat) return;
    const dostupni = MAT_IDS.filter((m) => this.level >= MATERIJALI[m].level);
    b.mat = dostupni[(dostupni.indexOf(b.mat) + 1) % dostupni.length] || 'slama';
    this.odabraniMat = b.mat;
    const t = this.st.traka[this.slot - 1];
    if (t && t.d === b.dio) t.m = b.mat;
    this.spremi();
    this.osvjeziBar(true);
  }
  // uzmi parcelu jednim dodirom; dodatno gradilište se plaća, pa se prvo potvrdi u prozoru
  uzmiParcelu(id) {
    const g = this.g;
    if (!PARCELE[id]) return;
    if (this.st.plot != null) {
      if (slobodnihPrava(this.st) > 0) this.novo(id);
      else this.otvori('gradilista');
      return;
    }
    const P = this.parcele.get(id);
    if (P && !P.ja) {
      g.ui.toast({ icon: '🏠', title: 'Parcela je zauzeta', text: `Ovu parcelu već ima ${P.ime}. Potraži zeleni rub i natpis SLOBODNA PARCELA.` });
      return;
    }
    const kamen = this.kamenZa(id);
    this.uzmiPrvo(id);
    this.st.dijelovi.push(kamen);
    this.dodajXp(2);
    this.posalji();
    this.promjena();
    this.slaviParcelu(id, kamen.c, 'Rub je sad zlatan. Na traci dodirni 🧱 Zid i gradi, ili ⛏️ Kopaj pa napravi rupu ili brdašce. Dom putuje s tobom na svaki server.');
  }
  uzmiPrvo(id) {
    this.st.plot = id;
    this.st.glavno = id;
    this.dodjela.set(id, id);
  }
  osvjeziUzmi(force = false) {
    this.kopanje.osvjeziGumb();
    const g = this.g;
    let id = null;
    const placa = this.st.plot != null && slobodnihPrava(this.st) < 1;
    const smije = !placa || (!g.pocetnik && cijenaSljedeceg(this.st.kupljeno) != null);
    if (this.uDivljini && smije && !g.mounted && !this.build && (this.st.plot == null || this.vise)) {
      const p = parcelaAt(g.pos.x, g.pos.z);
      if (p && !this.parcele.has(p.id)) id = p.id;
    }
    const kuci = this.uDivljini && id == null && !this.build && !g.mounted && this.dodjela.size > 0 && !this.naMojojParceli();
    this.kuciBtn.classList.toggle('hidden', !kuci);
    const key = `${id}|${placa}`;
    if (key === this.uzmiKey && !force) return;
    this.uzmiKey = key;
    this.uzmiId = id;
    this.uzmiPlaca = placa;
    this.uzmiBtn.classList.toggle('hidden', id == null);
    this.uzmiBtn.classList.toggle('placa', placa);
    if (id == null) return;
    this.uzmiBtn.innerHTML = placa
      ? `🏗️ Novo gradilište<small>parcela ${id + 1} · ${cijenaSljedeceg(this.st.kupljeno)} 🦴</small>`
      : `🏡 Uzmi parcelu ${id + 1}${document.body.classList.contains('touchMode') ? '' : ' (E)'}<small>ovdje gradiš svoj dom</small>`;
  }
  // nove bolje šapice (ili popravak starih) jednim dodirom, bez otvaranja izrade
  osvjeziBrzo() {
    const z = this.zal();
    const p = this.build || this.grebe || this.uzmiId != null ? null : prijedlogIzrade(this.st, z.ctx, z.kutije);
    const key = p ? `${p.r.id}|${p.popravak}` : '';
    if (key === this.brzoKey) return;
    this.brzoKey = key;
    this.brzo = p?.r || null;
    this.brzoBtn.classList.toggle('hidden', !p);
    if (p) this.brzoBtn.innerHTML = `${SAPICE[p.r.sapice].icon} ${p.popravak ? 'Popravi' : 'Izradi'}: ${ESC(SAPICE[p.r.sapice].name)}<small>imaš sve što treba</small>`;
  }
  najboljiMat() {
    if (this.odabraniMat && this.level >= MATERIJALI[this.odabraniMat].level) return this.odabraniMat;
    let best = 'slama';
    for (const m of MAT_IDS) if (this.level >= MATERIJALI[m].level && this.zal().plan(cijenaZa(this.st, 'zid', m)).ok) best = m;
    return best;
  }
  dijeloviGrupe(grupa) {
    return DIO_IDS.filter((id) => DIJELOVI[id].grupa === grupa);
  }
  // tipke u Divljini (vrati true ako je tipka potrošena); brojevi idu redom kako stoji traka (brza-traka.js)
  onKey(code) {
    if (!this.uDivljini) return false;
    if (this.kopanje.onKey(code)) return true;
    if (this.brza.onKey(code)) return true;
    if (!this.build) return false;
    const b = this.build;
    switch (code) {
      case 'KeyE':
      case 'KeyJ': // J i K svugdje su lijevi i desni klik (igra-tipke.js)
      case 'Enter':
        this.postavi();
        return true;
      case 'KeyX':
      case 'KeyK':
      case 'Delete':
      case 'Backspace':
        this.srusi();
        return true;
      case 'KeyR':
        b.rot = (b.rot + 1) % 4;
        b.skrij = false;
        break;
      case 'KeyL':
      case 'KeyC':
      case 'BracketRight':
        this.odaberiSlot((this.slot + 1) % (TRAKA_MJESTA + 1));
        return true;
      case 'BracketLeft':
        this.odaberiSlot((this.slot + TRAKA_MJESTA) % (TRAKA_MJESTA + 1));
        return true;
      case 'KeyQ':
      case 'PageUp':
        if (DIJELOVI[b.dio].mini) b.kat = Math.min(NAJVISE_KATOVA * 4 - 1, (b.kat ?? this.miniVisina()) + 1);
        else b.kat = Math.min(NAJVISE_KATOVA - 1, (b.kat ?? b.cilj?.l ?? 0) + 1);
        b.skrij = false;
        break;
      case 'KeyZ':
      case 'KeyI':
      case 'PageDown':
        if (DIJELOVI[b.dio].mini) b.kat = b.kat == null ? Math.max(0, this.miniVisina() - 1) : b.kat <= 0 ? null : b.kat - 1;
        else b.kat = b.kat == null ? Math.max(0, (b.cilj?.l ?? 0) - 1) : b.kat <= 0 ? null : b.kat - 1;
        b.skrij = false;
        break;
      case 'KeyM':
        this.sljedeciMat();
        return true;
      case 'KeyU':
        this.vratiZadnje();
        return true;
      case 'KeyV':
        this.postaviOdozgo(!this.odozgo);
        return true;
      case 'Escape':
        this.izlazIzGradnje();
        return true;
      case 'KeyG':
      case 'KeyH':
        this.otvori('gradnja');
        return true;
      default:
        return false;
    }
    this.osvjeziBar(true);
    return true;
  }
  // četvrtina polja c ispred psa (za rušenje sitnih kocki)
  miniCetvrtina(plotId, c) {
    const g = this.g;
    const p = this.zemlja(plotId);
    const [cx, cz] = cxz(c);
    const tocka = this.build ? this.ciljTocka() : null;
    const tx = tocka ? tocka.x : g.pos.x + Math.sin(g.ry) * 1.5;
    const tz = tocka ? tocka.z : g.pos.z + Math.cos(g.ry) * 1.5;
    return (tx - p.x0 - cx * CELL >= CELL / 2 ? 1 : 0) + (tz - p.z0 - cz * CELL >= CELL / 2 ? 2 : 0);
  }
  // visina sitnog dijela u pola metra od dna parcele (za ručno ▲▼)
  miniVisina() {
    const t = this.build?.cilj;
    return t && t.l != null ? t.l * 4 + ((t.s || 0) >> 2) : 0;
  }
  barAkcija(a) {
    if (this.kopanje.akcija(a)) return true;
    const map = { postavi: 'KeyE', srusi: 'KeyX', okreni: 'KeyR', gore: 'KeyQ', dolje: 'KeyZ', mat: 'KeyM', vrati: 'KeyU' };
    if (map[a]) return this.onKey(map[a]);
    if (a === 'rusenje' && this.build) {
      // na mobitelu 🧹 pali način rušenja: svaki dodir ruši dio (kao alat za rušenje u Fortniteu)
      if (!document.body.classList.contains('touchMode')) return this.onKey('KeyX');
      this.build.rusenje = !this.build.rusenje;
      this.akc.classList.toggle('rusim', this.build.rusenje);
      this.osvjeziBar(true);
    }
    if (a === 'odozgo' && this.build) {
      this.postaviOdozgo(!this.odozgo);
      return true;
    }
    if (a === 'auto' && this.build) {
      this.build.kat = null;
      this.osvjeziBar(true);
    }
    return true;
  }
  // 🔭 pogled odozgo: kamera se odmakne i digne iznad parcele, a prst vuče obris (kao u igrama gradnje na mobitelu)
  postaviOdozgo(da) {
    const g = this.g;
    if (!!da === !!this.odozgo) return;
    this.odozgo = !!da;
    this.akc?.classList.toggle('odozgo', this.odozgo);
    if (this.odozgo) {
      this.prijeOdozgo = { dist: g.dist, pitch: g.pitch };
      g.dist = 24;
      g.pitchCilj = 1.18;
      if (this.build) {
        this.build.pin = null;
        this.build.skrij = true;
      }
      g.ui.toast({ icon: '🔭', title: 'Pogled odozgo', text: 'Dodirni ili povuci prstom gdje želiš graditi, pusti i dio je tu. Dva prsta: zumiraj i okreći. 🔭 opet za povratak.' });
    } else {
      const p = this.prijeOdozgo || { dist: 7.4, pitch: 0.26 };
      g.dist = Math.min(p.dist, 13);
      g.pitchCilj = Math.min(p.pitch, 0.95);
    }
    this.osvjeziBar(true);
  }
  // granice kamere: u gradnji se može jako odmaknuti i gledati skoro ravno dolje
  maxDist() {
    return this.build ? 36 : 13;
  }
  maxPitch() {
    return this.build ? 1.42 : 0.95;
  }
  // zraka iz kamere kroz točku ekrana (nx, ny u -1..1), u svjetskim koordinatama
  zrakaEkrana(nx, ny) {
    const g = this.g;
    if (!g.camera) return null;
    this.rc = this.rc || new THREE.Raycaster();
    this.rc.setFromCamera(new THREE.Vector2(nx, ny), g.camera);
    return { o: this.rc.ray.origin.clone(), d: this.rc.ray.direction.clone() };
  }
  // gdje zraka pogodi: prvo dijelove moje parcele (kao u Fortniteu i Valheimu ciljaš postojeći dio),
  // a inače ravninu tla (ili ručno odabranog kata)
  pogodak(z) {
    const g = this.g;
    const b = this.build;
    if (!z || !b) return null;
    const naCoporu = this.copor.umjesto('pogodak', [z], z);
    if (naCoporu) return naCoporu.v;
    const plotId = this.mojPlot ?? parcelaAt(g.pos.x, g.pos.z)?.id;
    const y0 = plotId != null ? (PARCELE[plotId] ? visinaParcele(PARCELE[plotId]) : this.copor.razina(plotId)) : g.pos.y;
    const D = DIJELOVI[b.dio];
    const P = this.mojPlot != null ? this.parcele.get(this.mojPlot) : null;
    this.rc = this.rc || new THREE.Raycaster();
    let hit = null;
    if (P?.ja || (P && this.copor.u != null)) {
      this.rc.ray.origin.copy(z.o);
      this.rc.ray.direction.copy(z.d);
      this.rc.far = 40;
      for (const h of this.rc.intersectObject(P.grupa, true)) {
        let ob = h.object;
        while (ob && !ob.userData.dio && ob !== P.grupa) ob = ob.parent;
        if (ob?.userData.dio) {
          hit = { h, dio: ob.userData.dio };
          break;
        }
      }
    }
    // dodir u prazno gađa kat na kojem pas stoji (gore u kući gradiš na svom katu, kao u Fortniteu)
    const naMojoj = this.copor.u != null || (this.mojPlot != null && parcelaAt(g.pos.x, g.pos.z)?.id === this.mojPlot);
    // na brdu ili u rupi se katovi broje od tla tog polja, a ne od ruba parcele
    const temelj = (x, zz) => {
      const p = plotId != null && PARCELE[plotId];
      const c = p ? poljeOd(Math.floor((x - p.x0) / CELL), Math.floor((zz - p.z0) / CELL)) : -1;
      return c >= 0 ? this.poljeSvijet(plotId, c).y : y0;
    };
    const katPsa0 = naMojoj ? Math.max(0, Math.min(MAX_KAT - 1, Math.floor((g.pos.y - y0 + 0.4) / KAT))) : 0;
    const zemlja = b.kat == null ? this.kopanje.naZemlji(z) : null;
    if (zemlja && !(hit && hit.h.distance < zemlja.t)) {
      // zraka pogađa kopano tlo: dio ide baš na tu kocku
      const t = this.poljeSvijet(plotId, poljeStupca(zemlja.i)).y;
      const kat = D.mini ? 0 : Math.max(0, Math.min(MAX_KAT - 1, Math.floor((zemlja.y - t + 0.4) / KAT)));
      const out = { x: zemlja.x, z: zemlja.z, y0: t, od: kat, odU: kat * 4 };
      return Math.hypot(out.x - g.pos.x, out.z - g.pos.z) > 16 ? null : out;
    }
    const katPsa = zemlja ? 0 : katPsa0;
    const yk = b.kat != null ? y0 + (D.mini ? b.kat * 0.5 : b.kat * KAT) : y0 + katPsa * KAT;
    const tlo = this.presjek(z, yk);
    let out;
    if (hit && (!tlo || hit.h.distance < tlo.t + 0.01)) {
      const n = hit.h.face ? hit.h.face.normal.clone().transformDirection(hit.h.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
      const q = hit.h.point.clone().addScaledVector(n, 0.3);
      const vis = Math.max(0, q.y - temelj(q.x, q.z));
      out = { x: q.x, z: q.z, od: Math.min(MAX_KAT - 1, Math.floor(vis / KAT)), odU: Math.min(MAX_KAT * 4 - 1, Math.floor(vis / 0.5)), dio: hit.dio, y0 };
    } else if (tlo) out = { x: tlo.x, z: tlo.z, y0, ravnina: true, od: b.kat == null ? katPsa : undefined, odU: b.kat == null ? katPsa * 4 : undefined };
    else return null;
    if (Math.hypot(out.x - g.pos.x, out.z - g.pos.z) > 16) return null;
    return out;
  }
  presjek(z, y) {
    if (!z || z.d.y > -0.02) return null;
    const t = (y - z.o.y) / z.d.y;
    return t > 0 ? { t, x: z.o.x + z.d.x * t, z: z.o.z + z.d.z * t } : null;
  }
  // točka koju je igrač odabrao (dodir) ili na koju pokazuje križić (uhvaćeni miš); inače null = ispred psa
  ciljTocka() {
    const b = this.build;
    const g = this.g;
    if (document.pointerLockElement === g.canvas) {
      b.pin = null;
      this.zadnjaZraka = this.zrakaEkrana(0, 0);
    } else {
      // kad pas krene hodati (više od 2,5 m od mjesta gdje je bio pri dodiru), obris opet prati psa
      if (b.pin && Math.hypot(b.pin.px - g.pos.x, b.pin.pz - g.pos.z) > 2.5) b.pin = null;
      this.zadnjaZraka = b.pin?.z || null;
    }
    const t = this.zadnjaZraka ? this.pogodak(this.zadnjaZraka) : null;
    b.oznacen = t?.dio || null;
    return t;
  }
  // cilj: odabrana točka ili polje ispred psa na njegovoj parceli
  cilj() {
    const b = this.build;
    const tocka = this.ciljTocka();
    let t = this.ciljOd(tocka);
    // dodir na tlo, a dio ide na viši kat: točku uzmi na visini tog kata, da obris bude točno ispod prsta
    if (tocka?.ravnina && b.kat == null && !DIJELOVI[b.dio].mini && t.l > 0 && !t.razlog) {
      const v = this.presjek(this.zadnjaZraka, tocka.y0 + t.l * KAT);
      if (v) {
        const t2 = this.ciljOd({ ...tocka, x: v.x, z: v.z, od: t.l });
        if (!t2.razlog && t2.c != null) t = t2;
      }
    }
    // pas je gore, a dodirnuto je mjesto kraj kuće: ondje se kreće od tla, a ne u zraku
    if (tocka?.ravnina && b.kat == null && tocka.od > 0 && this.uZraku(t)) {
      const v = this.presjek(this.zadnjaZraka, tocka.y0);
      const t2 = v && this.ciljOd({ ...tocka, x: v.x, z: v.z, od: 0, odU: 0 });
      if (t2 && t2.c != null && !this.uZraku(t2)) t = t2;
    }
    return t;
  }
  /** Gradilište na kojem se gradi (i zemlja spojena s njim) za pravila oslonca. */
  mjestaOslonca() {
    return this.copor.zaOslonac() || [{ dijelovi: this.st.plot == null ? [] : this.st.dijelovi, t: this.tlo(this.mojPlot) }];
  }
  uZraku(t) {
    const { dio } = this.build;
    return !!t.razlog || t.c == null || !!zastoPada(this.mjestaOslonca(), { id: dio, c: t.c, l: t.l, r: t.r, s: t.s || 0 });
  }
  /** Drži li dio d nešto što bi bez njega ostalo u zraku? Tada to kaže igraču. */
  nosiJos(d, mjesta) {
    const [gore] = stojiNa(mjesta, d);
    if (!gore) return false;
    this.g.audio.error?.();
    this.g.ui.toast({ icon: '🏗️', title: 'Ovo drži gradnju', text: `Na tome stoji: ${DIJELOVI[gore.id].name} (${gore.l + 1}. kat). Prvo sruši ono gore ili dodaj drugi zid ili stup.` });
    return true;
  }
  ciljOd(tocka) {
    const g = this.g;
    const b = this.build;
    const D = DIJELOVI[b.dio];
    const ahead = D.mini ? 1.5 : 2.2; // sitne kocke se slažu bliže psu
    const tx = tocka ? tocka.x : g.pos.x + Math.sin(g.ry) * ahead;
    const tz = tocka ? tocka.z : g.pos.z + Math.cos(g.ry) * ahead;
    let plotId = this.mojPlot;
    if (D.dom && this.st.plot == null) {
      const p = parcelaAt(tx, tz);
      plotId = p ? p.id : null;
    }
    const cop = this.copor.u == null ? this.copor.tu() : null;
    if (cop && cop.cop !== this.g.copori?.moj?.id) return { razlog: 'Ovo je gradilište drugog čopora. Možeš razgledati i kupovati na štandu, ali ne i graditi.', plotId };
    if (plotId == null) return { razlog: D.dom ? 'Stani na slobodnu parcelu (zeleni rub).' : 'Prvo uzmi parcelu: stani na slobodnu (zeleni rub, natpis SLOBODNA PARCELA) i dodirni 🏡 Uzmi parcelu.' };
    const p = this.zemlja(plotId);
    let cx = Math.floor((tx - p.x0) / CELL);
    let cz = Math.floor((tz - p.z0) / CELL);
    let c = poljeOd(cx, cz);
    if (c < 0) {
      if (this.copor.u != null) return { razlog: 'Okreni se prema gradilištu čopora (rub u boji čopora).', plotId };
      if (this.st.plot == null) return { razlog: 'Stani na slobodnu parcelu i gledaj prema njoj.', plotId };
      const tu = this.parcele.get(parcelaAt(g.pos.x, g.pos.z)?.id);
      if (tu && !tu.ja) return { razlog: `Ovo je gradilište igrača ${tu.ime}. Ovdje možeš razgledati, ali ne i graditi.`, plotId };
      const dalj = Math.round(Math.hypot(p.x - g.pos.x, p.z - g.pos.z));
      return { razlog: dalj > 24 ? `Gradiš samo na svojoj parceli ${plotId + 1} (zlatni rub), ${dalj} m odavde.` : `Okreni se prema svojoj parceli ${plotId + 1} (zlatni rub).`, plotId };
    }
    // smjer zida: kamo pas gleda, plus okretanje (R)
    const fx = Math.sin(g.ry);
    const fz = Math.cos(g.ry);
    let r0 = 0;
    let best = -2;
    SMJER.forEach(([dx, dz], i) => {
      const dot = dx * fx + dz * fz;
      if (dot > best) {
        best = dot;
        r0 = i;
      }
    });
    let rubni = false;
    if (tocka) {
      // zid ide na rub polja najbliži dodiru
      const lx = (tx - p.x0) / CELL - cx - 0.5;
      const lz = (tz - p.z0) / CELL - cz - 0.5;
      r0 = Math.abs(lx) > Math.abs(lz) ? (lx > 0 ? 1 : 3) : lz > 0 ? 2 : 0;
      // 🔄 za zid: zid se okrene oko kuta najbližeg prstu (na drugi najbliži rub), ne skače na suprotnu stranu polja
      rubni = !!mjesta(b.dio, r0)[0]?.startsWith('e');
      if (D.zidni) {
        const rz = rubZida(tocka.dio, c); // slika ide točno na dodirnuti zid
        if (rz >= 0) r0 = rz;
      }
      if (rubni && b.rot % 2) r0 = Math.abs(lx) > Math.abs(lz) ? (lz > 0 ? 2 : 0) : lx > 0 ? 1 : 3;
      // kut krova gleda u četvrtinu polja koju si dodirnuo (SZ 0, SI 1, JI 2, JZ 3)
      if (D.kut) r0 = lz < 0 ? (lx < 0 ? 0 : 1) : lx < 0 ? 3 : 2;
      // stepenice se penju od psa prema mjestu koje si dodirnuo
      if (D.stube) {
        const vx = tx - g.pos.x;
        const vz = tz - g.pos.z;
        r0 = Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 1 : 3) : vz > 0 ? 2 : 0;
      }
      // pametno hvatanje: rub dijele dva polja; zid sjedne na onu stranu na kojoj se nastavlja postojeći zid
      if (rubni) {
        const [dx, dz] = SMJER[r0];
        const c2 = poljeOd(cx + dx, cz + dz);
        if (c2 >= 0) {
          const r2 = (r0 + 2) % 4;
          const red = (x, z, r) => {
            const [px, pz] = SMJER[(r + 1) % 4];
            const susjedi = new Set([poljeOd(x + px, z + pz), poljeOd(x - px, z - pz)].filter((k) => k >= 0));
            let n = 0;
            for (const d of this.st.dijelovi) if (d.r === r && susjedi.has(d.c) && mjesta(d.id, d.r)[0]?.startsWith('e')) n++;
            return n;
          };
          const zauzetDrugi = this.st.dijelovi.some((d) => d.c === c && d.r === r0 && mjesta(d.id, d.r)[0]?.startsWith('e'));
          if (red(cx + dx, cz + dz, r2) > red(cx, cz, r0) || (zauzetDrugi && !this.st.dijelovi.some((d) => d.c === c2 && d.r === r2 && mjesta(d.id, d.r)[0]?.startsWith('e')))) {
            cx += dx;
            cz += dz;
            c = c2;
            r0 = r2;
          }
        }
      }
    }
    const r = rubni || (D.zidni && tocka) ? r0 : (r0 + b.rot) % 4;
    if (D.voda) return { plotId, c, r, l: 0, teren: true };
    if (D.mini) {
      // četvrtina polja u kojoj je točka ispred psa
      const q = (tx - p.x0 - cx * CELL >= CELL / 2 ? 1 : 0) + (tz - p.z0 - cz * CELL >= CELL / 2 ? 2 : 0);
      const dijelovi = this.st.plot == null ? [] : this.st.dijelovi;
      if (b.kat != null) {
        const u = Math.min(b.kat, MAX_KAT * 4 - D.mini);
        return { plotId, c, r: 0, l: u >> 2, s: q + 4 * (u & 3), q };
      }
      const m = prvoMiniMjesto(dijelovi, b.dio, c, q, tocka?.odU || 0);
      if (!m) return { plotId, c, r: 0, l: MAX_KAT - 1, s: q, q, razlog: 'Tu više nema mjesta u visinu.' };
      return { plotId, c, r: 0, l: m.l, s: m.s, q };
    }
    let l = b.kat;
    if (l == null) l = prviSlobodniKat(this.st.plot == null ? [] : this.st.dijelovi, b.dio, c, r, tocka?.od || 0);
    if (l < 0) return { plotId, c, r, l: MAX_KAT - 1, razlog: 'U tom polju više nema mjesta.' };
    return { plotId, c, r, l };
  }
  // donja traka: za gradnju ili obična (šapice, moći, hrana)
  osvjeziTraku(force = false) {
    // dok je prst na gumbu, gumb mora ostati isti: inače dodir propadne
    if (!this.trakaEl || this.brza.drzi) return;
    const st = this.st;
    this.brza.osvjezi();
    if (!this.naGradilistu) this.obicnaDoma = false;
    const gradi = this.trakaGradnje;
    const doma = this.naGradilistu;
    const moci = gradi ? '' : st.brza.map((x) => (x?.p == null ? '' : Object.values(this.brza.prikazMoci(x.p)).join())).join(';');
    const jela = (gradi ? [] : st.brza.map((x) => x?.h)).map((k) => (k ? this.brza.prikaz(k) : 0));
    const key = `${gradi}|${doma}|${moci}|${gradi ? '' : JSON.stringify(st.brza)}|${st.sapice}|${st.sapNacin}|${udioSapica(st, st.sapice).toFixed(2)}|${JSON.stringify(jela)}|${this.slot}|${this.build?.mat}|${this.level}|${JSON.stringify(st.traka)}|${this.zal().kljuc}|${this.odabraniMat}`;
    if (!force && key === this.trakaKey) {
      if (!gradi) this.brza.osvjeziMoci();
      return;
    }
    this.trakaKey = key;
    this.trakaEl.classList.toggle('doma', doma && !gradi);
    this.trakaEl.classList.toggle('dvaReda', gradi);
    document.body.classList.toggle('dvaReda', gradi);
    const touch = document.body.classList.contains('touchMode');
    const mjesto = (i, ikona, ime, extra = '', cls = '', p = null) => `<button type="button" data-t="${i}"${p == null ? '' : ` data-p="${p}"`} class="${this.slot === i ? 'sel' : ''} ${cls}">${ikona}<small>${ESC(ime)}</small>${extra}${touch ? '' : `<i>${brojZaMjesto(i)}</i>`}</button>`;
    const crtaUdjela = (u, boja) => `<span class="dvMatCrta" style="background:${boja};right:auto;width:calc((100% - 16px) * ${u})"></span>`;
    const hrana = (i, k) => {
      const j = this.brza.prikaz(k);
      return mjesto(i, j.icon, j.ime, (j.n == null ? '' : `<b class="${j.n > 0 ? '' : 'nula'}">${j.n > 99 ? '99+' : j.n}</b>`) + (j.traje ? crtaUdjela(j.traje, '#7ac77d') : ''), `dvHrana${j.n ? '' : ' prazno'}`);
    };
    const S = SAPICE[st.sapice];
    const trosi = udioSapica(st, st.sapice);
    const puca = trosi < 0.25 ? ' puca' : '';
    const sapa = () => mjesto(0, '🐾', st.sapNacin === 'auto' ? 'Auto' : SAPICE_KRATKO[st.sapice], `${st.sapice === 'bose' ? '' : `<em>${S.icon}</em>`}${st.sapNacin === 'auto' ? `<b class="dvAuto">${touch ? 'Auto' : '✨'}</b>` : ''}${Number.isFinite(S.trajanje) ? crtaUdjela(trosi, trosi < 0.25 ? '#ff6a4a' : trosi < 0.5 ? '#ffd24a' : '#7ac77d') : ''}`, `dvSapa${puca}`);
    const meni = gradi ? mjesto('meni', '➕', T('dijelovi'), '', 'dvTMeni') : mjesto('meni', '🎒', T('izrada'), '', 'dvTMeni');
    const mijenja = `<button type="button" data-t="mijenja" class="dvMijenja" title="${gradi ? 'Šapice, moći i hrana' : 'Dijelovi za gradnju'}">${gradi ? '🐾' : '🧱'}<small>${gradi ? T('gotovo') : '⇄'}</small>${touch ? '' : `<i>${ESC(this.brza.tipkaMijenja)}</i>`}</button>`;
    let html = gradi ? '' : sapa();
    if (gradi) st.traka.forEach((t, k) => {
      if (k === TRAKA_RED) html += meni; // desni stupac: gore svi dijelovi, dolje kraj gradnje
      const D = DIJELOVI[t.d];
      const i = k + 1;
      const lock = !!zakljucanDio(st, t.d, this.level, this.imaUkras);
      const m = D.mat ? (this.slot === i && this.build ? this.build.mat : t.m && this.level >= MATERIJALI[t.m].level ? t.m : this.najboljiMat()) : null;
      const n = lock ? null : this.kolikoKomada(t.d, m);
      const broj = lock ? `<b class="lock">🔒${this.level < D.level ? D.level : ''}</b>` : n == null ? '' : `<b class="${n > 0 ? '' : 'nula'}">${n > 99 ? '99+' : n}</b>`;
      const crta = m ? `<span class="dvMatCrta" style="background:#${MATERIJALI[m].boja.toString(16).padStart(6, '0')}"></span>` : '';
      const kratko = kratkoIme(t.d);
      html += mjesto(i, D.icon, kratko, broj + crta, lock ? 'lock' : '');
    });
    else st.brza.forEach((x, k) => {
      const i = `b${k}`;
      if (x?.h) html += hrana(i, x.h);
      else if (x) {
        const m = this.brza.prikazMoci(x.p);
        html += mjesto(i, m.icon, m.ime, `${m.znak ? `<b class="lock">${m.znak}</b>` : ''}<span class="dvSek"></span>`, m.cls, x.p);
      } else html += mjesto(i, '＋', T('prazno'), '', 'prazno');
    });
    if (!gradi) html += meni;
    if (gradi || doma) html += mijenja;
    this.trakaEl.innerHTML = html;
    if (!gradi) this.brza.osvjeziMoci();
  }
  // red iznad trake dok gradiš: što je odabrano, materijal, cijena i zašto (ne) može
  osvjeziBar(force = false) {
    const b = this.build;
    this.osvjeziTraku(force);
    if (!b) return;
    const D = DIJELOVI[b.dio];
    const cijena = D.teren || D.voda ? (D.cijena || {}) : cijenaZa(this.st, b.dio, b.mat);
    const key = `${b.dio}|${b.mat}|${b.kat}|${b.razlog}|${this.zal().kljuc}|${b.cilj?.l}|${b.cilj?.s}|${!!b.pin}|${!!b.rusenje}|${this.kopanje.velicina}|${this.odozgo}|${b.oznacen ? `${b.oznacen.id}:${b.oznacen.c}:${b.oznacen.l}` : ''}`;
    if (!force && key === this.barKey) return;
    this.barKey = key;
    const z = this.zal();
    const chip = (id, n) => {
      const imam = z.res[id] || 0;
      const usput = imam < n && z.plan({ [id]: n }).ok; // napravi se samo od sirovina
      return `<span class="gChip ${imam >= n || usput ? 'ok' : 'no'}" title="${ESC(RESURSI[id]?.g || '')}">${RESURSI[id]?.icon || ''} ${n} <small>${usput ? '🛠️' : `(${imam})`}</small></span>`;
    };
    if (this.kopanje.radi) {
      this.bar.innerHTML = this.kopanje.barHtml();
      return;
    }
    const visina = D.voda ? '' : D.mini
      ? `${String(((b.kat ?? this.miniVisina()) * 0.5).toFixed(1)).replace('.', ZAREZ)} m`
      : `${(b.kat ?? b.cilj?.l ?? 0) + 1}. kat`;
    if (b.rusenje) {
      this.bar.innerHTML = `<div class="gSel"><b>🧹 Rušenje</b></div><div class="gRazlog no">Dodirni dio koji želiš srušiti (dobiješ sav materijal natrag). 🧹 opet za gradnju.</div>`;
      return;
    }
    this.bar.innerHTML = `
      <div class="gSel"><b>${D.icon} ${ESC(D.name)}</b>${D.mat ? ` <button type="button" data-g="mat" class="gMat" title="M ili ponovni dodir na dio">${ESC(MATERIJALI[b.mat].name)} ⟳</button>` : ''}${visina ? ` <span class="gKat">${visina}${b.kat != null ? ' <button type="button" data-g="auto">auto</button>' : ''}</span>` : ''}
        <span class="gCijena">${Object.entries(cijena).map(([k, v]) => chip(k, v)).join('')}${D.voda ? `<span class="gChip ${this.st.kanta ? 'ok' : 'no'}">💧 ${this.st.kanta ? 'puna' : 'prazna'}</span>` : ''}</span></div>
      <div class="gRazlog ${b.razlog ? 'no' : 'ok'}">${b.razlog ? `⚠️ ${ESC(this.g.ui.rod(b.razlog))}` : (document.body.classList.contains('touchMode') ? (this.odozgo ? '🔭 Povuci prstom gdje želiš i pusti · dva prsta zumiraju i okreću' : '👆 Dodir gradi · povuci zeleni obris prstom · drži prst na dijelu = sruši · 🔭 pogled odozgo') : '✅ Može! Klik ili J postavi, desni klik ili K sruši.')}</div>${b.oznacen ? `<div class="gOzn">🧹 ruši: ${ESC(DIJELOVI[b.oznacen.id].name)} (${b.oznacen.l + 1}. kat, crveni okvir)</div>` : ''}`;
  }
  /** Radno mjesto koje pas već ima, a predaleko je, ne treba graditi drugi put. */
  razlogStanice(stanice) {
    const ime = (l) => l.map((x) => STANICE[x].name.toLowerCase()).join(', ');
    const nema = stanice.filter((x) => !this.najblizaStanica(x));
    return nema.length ? `Prvo treba radno mjesto: ${ime(nema)}. Sagradi ga na parceli.` : `Predaleko je radno mjesto: ${ime(stanice)}. Vrati se na svoju parcelu ili mu priđi.`;
  }
  updateGradnja() {
    const b = this.build;
    if (!b || this.copor.umjesto('updateGradnja')) return;
    if (this.kopanje.radi) {
      this.oznaci(null);
      this.kopanje.update();
      this.osvjeziBar();
      return;
    }
    const g = this.g;
    // kat (cijeli katovi) i visina sitnih kocki (pola metra) se ne miješaju
    if (!!DIJELOVI[b.dio].mini !== !!b.bioMini) {
      b.bioMini = !!DIJELOVI[b.dio].mini;
      b.kat = null;
    }
    const t = this.cilj();
    b.cilj = t;
    this.oznaci(b.oznacen);
    const D = DIJELOVI[b.dio];
    let razlog = t.razlog || this.copor.razlog(b.dio, t);
    if (!razlog && t.c != null) {
      if (D.voda) razlog = mozeVodu(this.st, t.c) || '';
      else {
        if (D.dom && this.st.plot == null) {
          const zauzeta = this.parcele.get(t.plotId);
          if (zauzeta && !zauzeta.ja) razlog = `Parcelu ${t.plotId + 1} već ima ${zauzeta.ime}. Nađi slobodnu (žuti kočići i ploča „slobodna”).`;
        }
        if (!razlog) {
          // zaliha je torba + sanduci, a što se može izraditi usput računa se kao da je već tu
          const z = this.zal();
          const cijena = cijenaZa(this.st, b.dio, b.mat) || {};
          const plan = z.plan(cijena);
          const st = { ...this.st, res: plan.ok ? { ...z.res, ...cijena } : z.res };
          if (this.st.plot == null) st.dijelovi = [];
          const r = mozePostaviti(st, { id: b.dio, c: t.c, l: t.l, r: t.r, m: b.mat, s: t.s || 0 }, { level: this.level, imaUkras: this.imaUkras, copor: this.copor.u != null, mjesta: this.mjestaOslonca() });
          if (r === 'nema') {
            const f = Object.keys(plan.fali)[0];
            razlog = f ? `${tekstFali(plan.fali)} ${RESURSI[f]?.g || ''}` : this.razlogStanice(plan.stanice);
          } else if (r) razlog = r;
          else if (this.psaNaPolju(t)) razlog = 'Na tom mjestu stoji pas. Pomakni se.';
        }
      }
    }
    b.razlog = razlog;
    // obris
    const kljuc = `${b.dio}|${b.mat}|${t.r}|${D.voda ? 't' : ''}|${D.mini ? t.s : ''}`;
    if (kljuc !== b.kljuc) {
      b.obris?.group.removeFromParent();
      b.kljuc = kljuc;
      b.obris = D.voda ? okvirPolja() : obrisModel({ id: b.dio, r: t.r ?? 0, m: b.mat, s: t.s || 0 }, { x: 0, z: 0, y: 0 });
      this.w.root.add(b.obris.group);
    }
    if (t.c != null && t.plotId != null) {
      const s = this.poljeSvijet(t.plotId, t.c);
      const y = s.y + (t.l || 0) * KAT;
      b.obris.zid?.(zidIza(this.st.dijelovi, t.c, t.l, t.r) === 'susjed');
      if (D.voda) {
        b.obris.group.position.set(s.x, s.y + 0.02, s.z);
        b.obris.group.rotation.set(0, 0, 0);
        b.obris.strelica.rotation.x = Math.PI;
        b.obris.strelica.position.y = 1.0 + Math.sin(g.time * 4) * 0.15;
      } else {
        // obris se gradi u (0,0,0) pa se pomakne; okretanje je već u modelu
        b.obris.group.position.set(s.x, y, s.z);
      }
      b.obris.group.visible = true;
    } else b.obris.group.visible = false;
    b.obris.set(!razlog);
    const touch = document.body.classList.contains('touchMode');
    if (b.rusenje || (touch && b.skrij && !this.vuce) || (this.odozgo && !b.pin)) {
      b.obris.group.visible = false;
      b.razlog = '';
    }
    this.osvjeziBar();
  }
  // crveni okvir oko dijela na koji igrač cilja (njega ruši 🧹)
  oznaci(d) {
    const P = this.mojPlot != null ? this.parcele.get(this.mojPlot) : null;
    const grp = d && P ? P.grupa.children.find((ch) => ch.userData.dio === d) || null : null;
    if (grp === this.oznGrupa) return;
    if (this.oznOkvir) {
      this.oznOkvir.removeFromParent();
      this.oznOkvir.geometry.dispose();
      this.oznOkvir.material.dispose();
    }
    this.oznOkvir = null;
    this.oznGrupa = grp;
    if (grp && this.w) {
      this.oznOkvir = new THREE.BoxHelper(grp, 0xff5a3a);
      this.oznOkvir.material.depthTest = false;
      this.oznOkvir.renderOrder = 10;
      this.oznOkvir.userData.razmakIgnore = true;
      this.w.root.add(this.oznOkvir);
    }
  }
  psaNaPolju(t) {
    const s = this.poljeSvijet(t.plotId, t.c);
    const y = s.y + (t.l || 0) * KAT;
    const D = DIJELOVI[this.build?.dio] || {};
    const pas = [this.g.pos, ...[...this.g.remotes.values()].filter((r) => r.region === 'divljina').map((r) => r.mesh.position)];
    for (const p of pas) {
      if (D.mini) {
        const lx = s.x + (t.s & 1 ? 0.5 : -0.5);
        const lz = s.z + (t.s & 2 ? 0.5 : -0.5);
        const dno = y + (t.s >> 2) * 0.5;
        if (Math.abs(p.x - lx) < 0.8 && Math.abs(p.z - lz) < 0.8 && p.y + 0.9 > dno && p.y < dno + D.mini * 0.5 - 0.05) return true;
        continue;
      }
      if (Math.abs(p.x - s.x) > 1.25 || Math.abs(p.z - s.z) > 1.25) continue;
      if (D.zidni || D.tepih) return false;
      if (p.y + 0.9 < y || p.y > y + KAT - 0.2) continue;
      if (['pod', 'jazbina', 'gredica', 'cvijece'].includes(this.build?.dio)) continue;
      // zid na rubu: pas uz rub smeta samo ako je baš na liniji zida
      if (mjesta(this.build.dio, t.r).some((m) => m.startsWith('e')) && !D.zivotinja) {
        const [dx, dz] = SMJER[t.r];
        const ex = s.x + dx * 0.875;
        const ez = s.z + dz * 0.875;
        if (Math.abs((p.x - ex) * dx + (p.z - ez) * dz) > 0.55) continue;
      }
      return true;
    }
    return false;
  }
  postavi() {
    const g = this.g;
    const b = this.build;
    if (!b || this.copor.umjesto('postavi')) return;
    if (this.kopanje.radi) {
      this.kopanje.jednom(1);
      return;
    }
    this.updateGradnja();
    const t = b.cilj;
    if (b.razlog || !t || t.c == null) {
      g.audio.error?.();
      if (b.razlog) g.ui.toast({ icon: '🚧', title: 'Ne može ovdje', text: b.razlog });
      return;
    }
    const D = DIJELOVI[b.dio];
    if (D.voda) {
      const ulio = vodaIzKante(this.st, t.c);
      g.audio.splash?.();
      if (this.copor.u != null) {
        this.copor.voda(t.c, ulio);
        return;
      }
      this.dodajXp(1);
      this.promjena();
      return;
    }
    if (D.dom && this.st.plot == null) {
      this.uzmiPrvo(t.plotId);
    }
    const cijena = cijenaZa(this.st, b.dio, b.mat);
    if (!this.plati(cijena)) return;
    if (D.mini && b.kat != null) b.kat = Math.min(MAX_KAT * 4 - D.mini, b.kat + D.mini); // ručna visina ide gore s kockama
    const d = { id: b.dio, c: t.c, l: t.l, r: t.r };
    if (D.mat) d.m = b.mat;
    if (D.mini) d.s = t.s;
    const uCoporu = this.copor.u != null;
    if (uCoporu) this.copor.gradi(d, cijena);
    else {
      zapamtiBazu(this.st, t.c);
      this.st.dijelovi.push(d);
      this.povijest = [...(this.povijest || []).slice(-29), d];
    }
    b.skrij = true; // na mobitelu obris nestane dok opet ne dodirneš (ne visi iznad novog dijela)
    if (D.spremiste) this.st.spremista[`${d.c}:${d.l}`] = this.st.spremista[`${d.c}:${d.l}`] || {};
    if (D.dom) {
      g.ui.toast({ icon: '🏡', title: `Parcela ${t.plotId + 1} je tvoja!`, text: 'Sad gradi: radni panj, zidovi, vrata. Dom putuje s tobom na svaki server.', kind: 'quest' });
    }
    g.audio.pickup?.();
    const s = this.poljeSvijet(t.plotId, t.c);
    g.effects.burst(new THREE.Vector3(s.x, s.y + t.l * KAT + (D.mini ? (t.s >> 2) * 0.5 : 0) + 0.6, s.z), 0xffe08a, 10, 2.2, { up: 2 });
    if (!D.ukras) this.dodajXp(D.mat ? Math.max(1, Math.round((DIJELOVI[b.dio].vel || 1) * (MAT_IDS.indexOf(b.mat) + 1))) : 2);
    if (D.dom) this.posalji();
    this.osvjeziBar(true);
    if (uCoporu) this.spremi();
    else this.promjena();
  }
  /** Dio koji se vidi i smije pokušati srušiti: moj, ili na zemlji čopora. */
  mozeRusiti(d) {
    return this.st.dijelovi.includes(d) || this.copor.imaDio(d);
  }
  srusi() {
    if (this.copor.umjesto('srusi')) return;
    const b = this.build;
    // kao u Fortniteu: ruši se točno dio na koji ciljaš (crveni okvir)
    if (b && !this.kopanje.radi) this.cilj();
    if (b?.oznacen && this.st.plot != null && this.st.dijelovi.includes(b.oznacen)) {
      this.srusiDio(b.oznacen);
      return;
    }
    if (this.kopanje.radi) {
      this.kopanje.jednom(-1);
      return;
    }
    const g = this.g;
    const t = this.cilj();
    if (t.c == null || t.plotId !== this.mojPlot || this.st.plot == null) {
      g.ui.toast({ icon: '🧹', title: 'Ništa za srušiti', text: 'Ruši se samo na tvojoj parceli: okreni se prema polju s dijelom.' });
      return;
    }
    const u = this.st.dijelovi.filter((d) => d.c === t.c);
    if (!u.length) {
      g.ui.toast({ icon: '🧹', title: 'Polje je prazno', text: 'Ispred tebe nema ničega za srušiti.' });
      return;
    }
    // sitne kocke: najviša u četvrtini ispred psa
    const miniQ = this.miniCetvrtina(t.plotId, t.c);
    const mini = u.filter((d) => DIJELOVI[d.id].mini && (d.s & 3) === miniQ).sort((a, c) => (c.l * 4 + (c.s >> 2)) - (a.l * 4 + (a.s >> 2)))[0];
    if (mini && !(b && !DIJELOVI[b.dio].mini && u.some((d) => !DIJELOVI[d.id].mini && d.l > mini.l))) {
      u.length = 0;
      u.push(mini);
    }
    // najviši kat; na istom katu prvo rub u smjeru pogleda, pa predmet, pa pod
    const kat = b?.kat != null && u.some((d) => d.l === b.kat) ? b.kat : Math.max(...u.map((d) => d.l));
    const naKatu = u.filter((d) => d.l === kat);
    const red = (d) => (d.r === t.r && mjesta(d.id, d.r)[0].startsWith('e') ? 0 : mjesta(d.id, d.r)[0].startsWith('e') ? 1 : d.id === 'pod' ? 3 : 2);
    naKatu.sort((a, c) => red(a) - red(c));
    this.srusiDio(naKatu[0]);
  }
  // ↩️ vrati zadnje postavljeno (brzo ispravljanje greške)
  vratiZadnje() {
    if (this.copor.odaberi() != null) {
      this.copor.vratiZadnje();
      return;
    }
    const pov = this.povijest || [];
    while (pov.length) {
      const d = pov.pop();
      if (d.tlo != null) {
        this.kopanje.vrati(d);
        return;
      }
      if (this.st.dijelovi.includes(d) && !DIJELOVI[d.id].dom) {
        this.srusiDio(d);
        return;
      }
    }
    this.g.ui.toast({ icon: '↩️', title: 'Nema što vratiti', text: 'Vraćaš samo ono što si upravo {sagradio|sagradila}.' });
  }
  srusiDio(d) {
    if (this.copor.srusi(d)) return;
    const g = this.g;
    const t = { plotId: this.mojPlot, c: d.c };
    const D = DIJELOVI[d.id];
    if (D.dom && this.st.dijelovi.length > 1) {
      g.ui.toast({ icon: '🗿', title: 'Kamen doma ostaje', text: 'Kamen doma se miče zadnji: prvo sruši sve ostalo na parceli (tako parcelu vraćaš slobodnom).' });
      return;
    }
    if (this.nosiJos(d, [{ dijelovi: this.st.dijelovi, t: this.tlo(this.mojPlot) }])) return;
    const cijena = cijenaZa(this.st, d.id, d.m) || {};
    for (const [k, v] of Object.entries(cijena)) this.st.res[k] = (this.st.res[k] || 0) + v;
    const key = `${d.c}:${d.l}`;
    if (D.spremiste && this.st.spremista[key]) {
      for (const [k, v] of Object.entries(this.st.spremista[key])) this.st.res[k] = (this.st.res[k] || 0) + v;
      delete this.st.spremista[key];
    }
    this.st.dijelovi.splice(this.st.dijelovi.indexOf(d), 1);
    // slike s tog zida se skinu zajedno s njim (besplatno ih vratiš na drugi zid)
    const pale = bezZida(this.st.dijelovi);
    if (pale.length) this.st.dijelovi = this.st.dijelovi.filter((x) => !pale.includes(x));
    ocistiBaze(this.st);
    if (D.dom) {
      const k = this.st.plot;
      this.timers.sync = -1;
      this.makniDodjelu(k);
      g.net.send?.({ t: 'gradnja', ...(this.vise ? { k } : {}), g: null });
      napustiGradiliste(this.st);
      this.povijest = [];
      g.ui.toast({ icon: '🗿', title: 'Parcela je opet slobodna', text: 'Stani na parcelu koja ti se više sviđa (zeleni rub) i dodirni 🏡 Uzmi parcelu.' });
    }
    g.audio.dig?.();
    const s = this.poljeSvijet(t.plotId, t.c);
    g.effects.burst(new THREE.Vector3(s.x, s.y + d.l * KAT + (DIJELOVI[d.id].mini ? (d.s >> 2) * 0.5 : 0.8), s.z), 0xb08a5a, 14, 3, { up: 2 });
    this.promjena();
  }

  // ------------------------------------------------------------ noć i sjene
  // boje neba, sunce i magla su u nebo.js; ovdje se samo zadaje koliko je mračno
  nebo(k) {
    this.nebom = true;
    this.g.skyRig?.setTama(Math.max(k, this.g.zvijezde?.tama || 0));
    this.w.noc = k;
  }
  vratiNebo() {
    if (!this.nebom) return;
    this.nebom = false;
    // natrag na doba dana po satu
    const rig = this.g.skyRig;
    if (rig) {
      rig.zadanaTama = null;
      rig.osvjezi(true);
    }
    for (const l of this.svjetlaPool) l.visible = false;
  }
  sviIzvoriSvjetla() {
    const out = [{ x: MJESTA.vatriste.x, z: MJESTA.vatriste.z, y: 1.5, r: 6 }];
    for (const P of this.parcele.values()) out.push(...P.svjetla);
    return out;
  }
  updateNoc(dt) {
    const g = this.g;
    const now = Date.now();
    const D = doba(now);
    const k = tama(now);
    this.nebo(Math.round(k * 50) / 50);
    // sat
    const ikona = D.faza === 'dan' ? '☀️' : D.faza === 'sumrak' ? '🌆' : '🌙';
    const tekst = D.faza === 'dan' ? `Dan · mrak za ${fmt(D.doNoci)}` : D.faza === 'sumrak' ? `Sumrak · sjene za ${fmt(D.doNoci)}` : `Noć · zora za ${fmt(D.doJutra)}`;
    const satHtml = `${ikona} ${tekst}${this.noc.aktivna ? ` · 👻 ${this.sjene.size} · ukradeno ${this.noc.ukradeno}` : ''}`;
    if (satHtml !== this.satHtml) {
      this.satHtml = satHtml;
      this.satEl.innerHTML = satHtml;
      this.satEl.classList.toggle('noc', D.faza !== 'dan');
    }
    // svjetla: 4 točkasta svjetla idu najbližim bakljama
    this.timers.svjetla -= dt;
    if (this.timers.svjetla <= 0) {
      this.timers.svjetla = 0.8;
      const izv = k > 0.15 ? this.sviIzvoriSvjetla().map((s) => ({ ...s, d: Math.hypot(s.x - g.pos.x, s.z - g.pos.z) })).filter((s) => s.d < 45).sort((a, b) => a.d - b.d).slice(0, this.svjetlaPool.length) : [];
      this.svjetlaPool.forEach((l, i) => {
        const s = izv[i];
        l.visible = !!s;
        if (s) {
          l.position.set(s.x, s.y + 0.4, s.z);
          l.distance = s.r * 2.6;
          l.intensity = 2.2 * k;
        }
      });
    }
    for (const P of this.parcele.values()) for (const f of P.plamen) f.scale.setScalar(1 + Math.sin(g.time * 12 + f.id) * 0.1);
    // najava sumraka
    if (D.faza === 'sumrak' && this.noc.najava !== D.noc && this.mojPlot != null) {
      this.noc.najava = D.noc;
      g.ui.toast({ icon: '🌆', title: 'Pada mrak!', text: 'Za minutu iz šume izlaze sjene. Spremi zalihe u škrinju ili jazbinu, upali baklje i budi blizu svoje parcele.', kind: 'quest', ms: 9000 });
      g.audio.tone?.(330, 0.5, 'triangle', 0.15);
      g.audio.tone?.(262, 0.7, 'triangle', 0.15, 0.4);
    }
    // početak noći: val sjena prema mojoj parceli
    if (D.faza === 'noc' && this.noc.n !== D.noc) {
      this.noc = { n: D.noc, najava: this.noc.najava, aktivna: this.mojPlot != null, ukradeno: 0, otjerano: 0, red: [], spawnT: 2, bilo: 0 };
      if (this.noc.aktivna) this.noc.red = valSjena(this.st.dijelovi.filter((d) => !DIJELOVI[d.id].ukras).length, this.level, D.noc % 97);
    }
    if (D.faza !== 'noc' && this.noc.aktivna) this.krajNoci(true);
    if (this.noc.aktivna) {
      const mir = this.mirNaParceli();
      if (!mir) this.noc.spawnT -= dt;
      if (this.noc.spawnT <= 0 && this.noc.red.length) {
        this.noc.spawnT = 9 + Math.random() * 5;
        this.stvoriSjenu(this.noc.red.shift());
      }
      for (const s of [...this.sjene.values()]) this.korakSjene(s, dt);
      this.updateZvona(dt);
    }
    // sjene prijatelja (njihove parcele)
    for (const s of this.tudje.values()) {
      s.mesh.position.x += (s.tx - s.mesh.position.x) * Math.min(1, dt * 6);
      s.mesh.position.z += (s.tz - s.mesh.position.z) * Math.min(1, dt * 6);
      if (s.tip) {
        // otimač ili gost prijatelja
        const hoda = Math.hypot(s.tx - s.mesh.position.x, s.tz - s.mesh.position.z) > 0.12;
        if (hoda) s.mesh.rotation.y = Math.atan2(s.tx - s.mesh.position.x, s.tz - s.mesh.position.z);
        s.mesh.position.y = this.w.groundHeight(s.mesh.position.x, s.mesh.position.z) + s.y;
        s.mesh.userData.update?.(dt, g.time, { hoda, stanje: hoda ? 'prilazi' : '', k: 0 });
        continue;
      }
      s.mesh.position.y = this.w.groundHeight(s.mesh.position.x, s.mesh.position.z) + 0.6 + Math.sin(g.time * 3 + s.k) * 0.1;
    }
    this.timers.sjeneNet -= dt;
    if (this.timers.sjeneNet <= 0) {
      this.timers.sjeneNet = 0.25;
      const nap = this.nap.mreza();
      if (this.sjene.size || nap.length || this.slaoSjene) {
        const l = [...this.sjene.values()].map((s) => [s.id, Math.round(s.x * 10) / 10, Math.round(s.z * 10) / 10, s.nosi ? 1 : 0]).concat(nap);
        g.net.send?.({ t: 'sjene', l });
        this.slaoSjene = l.length > 0;
      }
    }
  }
  /** Dok pas pomaže na zajedničkom događanju, nitko ne dira njegovu parcelu: ne može biti na dva mjesta. */
  mirNaParceli() {
    if (!this.g.dogadanja?.pomaze && !this.g.zvijezde?.radim) return false;
    // sjene koje su već krenule okrenu se, a ono što su odnijele prije toga ostaje njima
    for (const s of this.sjene.values()) if (!s.nosi) s.stanje = 'bjezi';
    if (this.noc.aktivna && !this.noc.receno) {
      this.noc.receno = true;
      this.g.ui.toast({ icon: '🏡', title: 'Parcela je na sigurnom', text: 'Dok pomažeš na događanju, sjene čekaju. Kad se vratiš, noć ide dalje.' });
    }
    return true;
  }
  sjenaMesh(tip) {
    const T = SJENE[tip] || SJENE.sjenica;
    const g = new THREE.Group();
    const tijelo = new THREE.Mesh(new THREE.SphereGeometry(0.55 * T.vel, 12, 10), new THREE.MeshLambertMaterial({ color: T.boja, transparent: true, opacity: 0.8, emissive: 0x1a0830 }));
    tijelo.scale.set(1, 1.25, 1);
    g.add(tijelo);
    const rep = new THREE.Mesh(new THREE.ConeGeometry(0.4 * T.vel, 0.9, 8), tijelo.material);
    rep.position.y = -0.6 * T.vel;
    rep.rotation.x = Math.PI;
    g.add(rep);
    const oko = new THREE.MeshBasicMaterial({ color: 0xc89bff });
    for (const x of [-0.16, 0.16]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.07 * T.vel, 6, 5), oko);
      e.position.set(x * T.vel, 0.18 * T.vel, 0.46 * T.vel);
      g.add(e);
    }
    const plijen = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.3), mat(0x9a6a3a));
    plijen.position.set(0, -0.1, 0.55 * T.vel);
    plijen.visible = false;
    g.add(plijen);
    g.userData.plijen = plijen;
    g.userData.razmakIgnore = true;
    return g;
  }
  stvoriSjenu(tip) {
    const P = this.parcele.get(this.mojPlot);
    if (!P) return;
    const p = PARCELE[this.mojPlot];
    const izvori = [MJESTA.kula, { x: p.x, z: -175 }, { x: -175, z: p.z }];
    izvori.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const iz = izvori[0];
    const a = Math.atan2(iz.z - p.z, iz.x - p.x) + (Math.random() - 0.5) * 1.2;
    let x = p.x + Math.cos(a) * 34;
    let z = p.z + Math.sin(a) * 34;
    for (let i = 0; i < 6 && (this.w.isWater(x, z) || this.w.isBlocked(x, z, 0.4, this.w.groundHeight(x, z))); i++) {
      x += (Math.random() - 0.5) * 6;
      z += (Math.random() - 0.5) * 6;
    }
    const s = { id: this.sjenaId++, tip, x, z, sx: x, sz: z, stanje: 'ide', t: 0, zapeo: 0, kroz: 0, nosi: null, plasi: 0, ukupnoZapeo: 0, cilj: null, k: Math.random() * 6 };
    s.mesh = this.sjenaMesh(tip);
    s.mesh.position.set(x, this.w.groundHeight(x, z) + 0.6, z);
    this.w.root.add(s.mesh);
    this.sjene.set(s.id, s);
    this.noc.bilo++;
    this.g.effects.burst(new THREE.Vector3(x, s.mesh.position.y, z), 0x5a2a8a, 16, 2, { up: 1 });
    if (this.noc.bilo === 1) this.g.ui.toast({ icon: '👻', title: 'Sjene dolaze!', text: 'Idu prema tvojim sanducima. Laj na njih (B) da pobjegnu. Sjenice ne ulaze u svjetlo baklji.', ms: 7000 });
  }
  /** Sjene na kartama: svaki pas ih vidi do 20 m, a vještina Noćne oči dalje. */
  sjeneNaKarti() {
    const doseg = SJENE_NA_KARTI + vjestina(this.st, 'nocne_oci') * VJ.nocne_oci.po;
    const { x, z } = this.g.pos;
    return [...this.sjene.values()].filter((s) => Math.hypot(s.x - x, s.z - z) <= doseg).map((s) => ({ x: s.x, z: s.z, kind: 'sjena' }));
  }
  ciljSjene(s) {
    const p = PARCELE[this.mojPlot];
    let best = null;
    for (const d of this.st.dijelovi) {
      const D = DIJELOVI[d.id];
      if (!D.spremiste || D.zakljucano || D.skriveno) continue;
      if (ukupno(this.st.spremista[`${d.c}:${d.l}`]) <= 0) continue;
      const w = this.poljeSvijet(this.mojPlot, d.c);
      const dist = Math.hypot(w.x - s.x, w.z - s.z);
      if (!best || dist < best.dist) best = { x: w.x, z: w.z, key: `${d.c}:${d.l}`, dist };
    }
    if (best) return best;
    // nema što ukrasti: njuška oko parcele pa ode
    return { x: p.x + (Math.random() - 0.5) * 12, z: p.z + (Math.random() - 0.5) * 12, key: null };
  }
  korakSjene(s, dt) {
    const g = this.g;
    const T = SJENE[s.tip] || SJENE.sjenica;
    const p = PARCELE[this.mojPlot];
    if (!p) return;
    s.t += dt;
    s.kroz = Math.max(0, s.kroz - dt);
    s.plasi = Math.max(0, s.plasi - dt);
    let tx;
    let tz;
    if (s.stanje === 'bjezi' || s.plasi > 0) {
      const a = Math.atan2(s.z - p.z, s.x - p.x);
      tx = s.x + Math.cos(a) * 10;
      tz = s.z + Math.sin(a) * 10;
    } else {
      if (!s.cilj || (s.cilj.key && ukupno(this.st.spremista[s.cilj.key]) <= 0) || (!s.cilj.key && s.t > 4 && Math.random() < dt * 0.3)) s.cilj = this.ciljSjene(s);
      tx = s.cilj.x;
      tz = s.cilj.z;
      if (!s.cilj.key && s.t > 25) s.stanje = 'bjezi';
    }
    let dx = tx - s.x;
    let dz = tz - s.z;
    const L = Math.hypot(dx, dz) || 1;
    dx /= L;
    dz /= L;
    let speed = T.brzina * (s.stanje === 'bjezi' ? 1.25 : 1);
    // svjetlo i strašila: sjenice ga obilaze, kradljive sjene u njemu usporavaju
    const svjetla = this.parcele.get(this.mojPlot)?.svjetla || [];
    const odbija = this.parcele.get(this.mojPlot)?.odbija || [];
    if (s.stanje !== 'bjezi') {
      for (const o of [...(T.svjetloStop ? svjetla : []), ...odbija]) {
        const ox = s.x + dx * 0.8 - o.x;
        const oz = s.z + dz * 0.8 - o.z;
        const od = Math.hypot(ox, oz);
        if (od < o.r) {
          // skreni tangencijalno oko kruga svjetla
          const sgn = (ox * dz - oz * dx) >= 0 ? 1 : -1;
          const nx = ox / (od || 1);
          const nz = oz / (od || 1);
          dx = -nz * sgn * 0.9 + nx * 0.6;
          dz = nx * sgn * 0.9 + nz * 0.6;
          const L2 = Math.hypot(dx, dz) || 1;
          dx /= L2;
          dz /= L2;
          s.uSvjetlu = (s.uSvjetlu || 0) + dt;
        }
      }
      if (!T.svjetloStop) for (const o of svjetla) if (Math.hypot(s.x - o.x, s.z - o.z) < o.r) speed *= T.svjetloSporo || 1;
      // predugo kruži oko svjetla: odustaje
      if ((s.uSvjetlu || 0) > 22) s.stanje = 'bjezi';
    }
    const step = speed * dt;
    const nx = s.x + dx * step;
    const nz = s.z + dz * step;
    const fy = this.w.groundHeight(s.x, s.z);
    const blok = s.kroz > 0 ? null : this.w.isBlocked(nx, nz, 0.35, fy, BEZ_UKRASA);
    if (!blok) {
      s.x = nx;
      s.z = nz;
      s.zapeo = 0;
    } else {
      // klizi uz zid
      const alt = [[-dz, dx], [dz, -dx]];
      let moved = false;
      for (const [ax, az] of alt) {
        if (!this.w.isBlocked(s.x + ax * step, s.z + az * step, 0.35, fy, BEZ_UKRASA)) {
          s.x += ax * step;
          s.z += az * step;
          moved = true;
          break;
        }
      }
      if (!moved) {
        s.zapeo += dt;
        s.ukupnoZapeo += dt;
        const izd = (blok.izd ?? 6) * (1 + vjestina(this.st, 'cvrsti_zidovi') * VJ.cvrsti_zidovi.po) * (T.kopa && (blok.izd ?? 99) <= 10 ? 0.4 : 1);
        if (Number.isFinite(izd) && s.zapeo > izd) {
          s.kroz = 1.6;
          s.zapeo = 0;
        }
        if (s.ukupnoZapeo > 30) s.stanje = 'bjezi';
      }
    }
    s.mesh.position.set(s.x, this.w.groundHeight(s.x, s.z) + 0.6 + Math.sin(g.time * 3 + s.k) * 0.12, s.z);
    s.mesh.rotation.y = Math.atan2(dx, dz);
    s.mesh.children[0].material.opacity = s.kroz > 0 ? 0.4 : 0.8;
    s.mesh.userData.plijen.visible = !!s.nosi;
    // krađa
    if (s.stanje === 'ide' && s.cilj?.key && Math.hypot(s.cilj.x - s.x, s.cilj.z - s.z) < 1.5) {
      const box = this.st.spremista[s.cilj.key];
      const uzeto = {};
      let n = T.nosi;
      const ids = Object.keys(box || {});
      while (n > 0 && ids.length) {
        const id = ids[Math.floor(Math.random() * ids.length)];
        box[id] -= 1;
        uzeto[id] = (uzeto[id] || 0) + 1;
        if (box[id] <= 0) {
          delete box[id];
          ids.splice(ids.indexOf(id), 1);
        }
        n--;
      }
      s.nosi = { key: s.cilj.key, res: uzeto };
      s.stanje = 'bjezi';
      if (g.time - this.timers.kradja > 6) {
        this.timers.kradja = g.time;
        g.ui.toast({ icon: '👻', title: 'Sjena krade!', text: `Nosi ${popisRes(uzeto)}. Stigni je i zalaj (B) prije nego pobjegne u šumu!` });
      }
      g.audio.tone?.(180, 0.3, 'sawtooth', 0.08);
      this.spremi();
    }
    // pobjegla
    if (s.stanje === 'bjezi' && Math.hypot(s.x - p.x, s.z - p.z) > 42) {
      if (s.nosi) {
        const n = ukupno(s.nosi.res);
        this.noc.ukradeno += n;
        g.ui.toast({ icon: '🌑', title: 'Sjena je pobjegla', text: `Odnijela je ${popisRes(s.nosi.res)}. Sljedeći put stavi zalihe u škrinju ili jazbinu.` });
      }
      this.makniSjenu(s);
    }
  }
  updateZvona(dt) {
    const P = this.parcele.get(this.mojPlot);
    if (!P) return;
    const g = this.g;
    const svi = [...this.sjene.values(), ...this.nap.gosti];
    for (const z of P.zvona) {
      z.k = Math.max(0, z.k - dt * 1.5);
      if (z.mesh) z.mesh.rotation.z = Math.sin(g.time * 18) * 0.5 * z.k;
      if (g.time - z.t < 12) continue;
      const blizu = svi.some((s) => Math.hypot(s.x - z.x, s.z - z.z) < 2.6);
      if (!blizu) continue;
      z.t = g.time;
      z.k = 1;
      g.audio.tone?.(880, 0.8, 'sine', 0.2);
      g.audio.tone?.(1320, 0.6, 'sine', 0.12, 0.05);
      for (const s of svi) if (Math.hypot(s.x - z.x, s.z - z.z) < z.r) s.plasi = 5;
      g.effects.ring(new THREE.Vector3(z.x, this.w.groundHeight(z.x, z.z) + 0.2, z.z), 0xffe08a, z.r, 0.8);
    }
  }
  // lavež: moj (bark) ili prijateljev (emote)
  onBark(x, z, radius, moj = true) {
    if (!this.uDivljini) return;
    const r = radius + (moj ? vjestina(this.st, 'snazan_lavez') * VJ.snazan_lavez.po : 0);
    this.nap.onBark(x, z, r, moj);
    for (const s of [...this.sjene.values()]) {
      if (Math.hypot(s.x - x, s.z - z) > r) continue;
      this.otjeraj(s, moj);
    }
  }
  otjeraj(s, moj) {
    const g = this.g;
    if (s.nosi) {
      const box = this.st.spremista[s.nosi.key];
      if (box && this.st.dijelovi.some((d) => `${d.c}:${d.l}` === s.nosi.key)) {
        for (const [k, v] of Object.entries(s.nosi.res)) box[k] = (box[k] || 0) + v;
      } else for (const [k, v] of Object.entries(s.nosi.res)) this.st.res[k] = (this.st.res[k] || 0) + v;
      g.ui.toast({ icon: '🐾', title: '{Vratio|Vratila} si plijen!', text: `${popisRes(s.nosi.res)} je opet na sigurnom.` });
    }
    this.noc.otjerano++;
    const pos = s.mesh.position.clone();
    g.effects.burst(pos, 0x8a4bff, 30, 5, { up: 2, gravity: 2 });
    g.effects.burst(pos, 0x14101a, 20, 3, { up: 1.5, gravity: 1 });
    if (moj) {
      dodaj(this.st, 'krhotina', 1);
      this.dodajXp(3);
    }
    this.makniSjenu(s);
    this.spremi();
  }
  makniSjenu(s) {
    s.mesh.removeFromParent();
    this.sjene.delete(s.id);
  }
  krajNoci(ocijeni) {
    const g = this.g;
    const bilo = this.noc.bilo;
    for (const s of [...this.sjene.values()]) {
      // zora: sjene se rasprše, a plijen koji nose ostaje kod njih
      if (s.nosi && ocijeni) this.noc.ukradeno += ukupno(s.nosi.res);
      this.makniSjenu(s);
    }
    const aktivna = this.noc.aktivna;
    this.noc.aktivna = false;
    this.noc.red = [];
    if (!ocijeni || !aktivna || !bilo) return;
    const o = ocjenaNoci(this.noc.ukradeno, this.noc.otjerano);
    const nagrada = o === 'zlatna' ? { krhotina: 5, xp: 40, kosti: 30 } : o === 'srebrna' ? { krhotina: 3, xp: 20, kosti: 15 } : { krhotina: 1, xp: 8, kosti: 5 };
    dodaj(this.st, 'krhotina', nagrada.krhotina);
    this.dodajXp(nagrada.xp);
    this.progress.bones = (this.progress.bones || 0) + nagrada.kosti;
    this.st.gotovo.noc = true;
    this.st.noc = { zadnja: this.noc.n, ukradeno: this.noc.ukradeno, ocjena: o };
    if (o === 'zlatna') g.unlock('dv_zlatna_noc');
    g.audio.success?.();
    g.ui.toast({ icon: o === 'zlatna' ? '🥇' : o === 'srebrna' ? '🥈' : '🥉', title: `Svanulo je! ${{ zlatna: 'Zlatna', srebrna: 'Srebrna', broncana: 'Brončana' }[o]} noć`, text: `Otjerano sjena: ${this.noc.otjerano}, ukradeno: ${this.noc.ukradeno}. Nagrada: ${nagrada.krhotina} 🌑, ${nagrada.kosti} 🦴.`, kind: 'quest', ms: 9000 });
    g.updateHud?.(true);
    this.provjeri();
    this.spremi();
  }
  primiSjene(m) {
    if (!Array.isArray(m.l) || !this.w) return;
    const vidjeno = new Set();
    for (const a of m.l.slice(0, 20)) {
      if (!Array.isArray(a)) continue;
      const key = `${m.from}:${a[0]}`;
      vidjeno.add(key);
      let s = this.tudje.get(key);
      const x = Number(a[1]);
      const z = Number(a[2]);
      if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
      if (!s) {
        const tip = MODELI_IDS.includes(a[4]) ? a[4] : null;
        s = { from: m.from, tip, y: 0, mesh: tip ? modelNapadaca(tip) : this.sjenaMesh('sjenica'), tx: x, tz: z, k: Math.random() * 6 };
        s.mesh.position.set(x, this.w.groundHeight(x, z) + 0.6, z);
        this.w.root.add(s.mesh);
        this.tudje.set(key, s);
      }
      s.tx = x;
      s.tz = z;
      s.y = Math.max(0, Math.min(10, Number(a[5]) || 0));
      s.mesh.userData.plijen.visible = !!a[3];
    }
    for (const [key, s] of [...this.tudje]) {
      if (s.from === m.from && !vidjeno.has(key)) {
        this.g.effects.burst(s.mesh.position.clone(), 0x8a4bff, 14, 3, { up: 1.5 });
        s.mesh.removeFromParent();
        this.tudje.delete(key);
      }
    }
  }

  // ------------------------------------------------------------ glavna petlja
  update(dt) {
    const g = this.g;
    if (!this.w) return;
    // srušeni izvori rastu natrag
    this.timers.provjera -= dt;
    if (this.timers.provjera <= 0) {
      this.timers.provjera = 1;
      const now = Date.now();
      for (const [i, u] of [...this.srusen]) {
        if (now < u || this.grebe?.i === i) continue;
        this.srusen.delete(i);
        if (!this.copor.naKomadu(i)) this.w.izvorVidljiv(i, true);
        delete this.st.srusen[i];
      }
    }
    if (this.timers.sve > 0) {
      this.timers.sve -= dt;
      if (this.timers.sve <= 0) this.posaljiSve();
    }
    if (this.kupnja && performance.now() > this.kupnja.do) {
      const { k } = this.kupnja;
      this.kupnja = null;
      g.net.send?.({ t: 'gradnja', k, g: null });
      g.ui.toast({ icon: '⏳', title: 'Server ne odgovara', text: 'Novo gradilište nije uzeto i kosti nisu potrošene. Pokušaj ponovno.' });
    }
    if (this.timers.sync >= 0) {
      this.timers.sync -= dt;
      if (this.timers.sync < 0) this.posalji();
    }
    this.copor.update();
    this.updateFarma(dt);
    for (const P of this.parcele.values()) {
      for (const k of P.kokosi) {
        k.rotation.y += Math.sin(g.time * 1.3 + k.id) * dt;
        k.position.y = Math.abs(Math.sin(g.time * 5 + k.id)) * 0.04;
      }
      for (const z of P.zastave) z.rotation.y = Math.sin(g.time * 2.4 + z.id) * 0.3;
    }
    if (!this.uDivljini) return;
    this.updateGrebanje(dt);
    this.sakupljanje.update(dt);
    this.updateGradnja();
    this.timers.traka = (this.timers.traka || 0) - dt;
    if (this.timers.traka <= 0) {
      this.timers.traka = 0.3;
      this.provjeriAktivno();
      this.vidljivaGradilista();
      this.osvjeziTraku();
      this.osvjeziUzmi();
      this.osvjeziBrzo();
    }
    this.updateNoc(dt);
    this.nap.update(dt);
    if (this.nap.gosti.length && !this.noc.aktivna) this.updateZvona(dt);
    // brze noge: noću malo brže (game.js množi brzinu s ovim)
  }
  // daleke kuće se ne crtaju: s više gradilišta po psu ih na serveru može biti puno
  vidljivaGradilista() {
    const { x, z } = this.g.pos;
    for (const P of this.parcele.values()) {
      const p = this.zemlja(P.id);
      P.grupa.visible = !p || Math.hypot(p.x - x, p.z - z) < VIDIK_GRADNJE;
    }
  }
  brzinaMul() {
    if (!this.uDivljini || !this.w.noc) return 1;
    return 1 + vjestina(this.st, 'brze_noge') * VJ.brze_noge.po * this.w.noc;
  }
  get zauzet() {
    return !!this.grebe;
  }

  trackerItem() {
    if (!this.uDivljini) return null;
    if (this.kopanje.radi) return this.kopanje.trackerItem();
    if (this.build) return { title: `🔨 Gradnja: ${DIJELOVI[this.build.dio].name}`, step: this.build.razlog || (document.body.classList.contains('touchMode') ? '👆 dodir gradi · drži prst na dijelu = sruši · ↩️ vrati · 🔄 okreni · 🐾 gotovo' : 'križić cilja · klik ili J postavi · desni klik ili K sruši · R okreni · Q/Z visina · 1–9 dijelovi · Shift + broj drugi red · - gotovo'), progress: Math.min(1, this.st.dijelovi.length / GRANICA_DIJELOVA) };
    if (this.grebe) return { title: `🐾 Grebeš: ${IZVORI[this.grebe.s.tip].name}`, step: `${this.grebe.ukupno - this.grebe.ostalo}/${this.grebe.ukupno} · pomakni se za prekid`, progress: 1 - this.grebe.ostalo / this.grebe.ukupno };
    if (this.noc.aktivna) return { title: '🌙 Noć u Divljini', step: `Sjene: ${this.sjene.size} · otjerano ${this.noc.otjerano} · ukradeno ${this.noc.ukradeno}. Laj (B) na sjene!`, progress: doba().t };
    return { title: `🌲 Divljina · torba ${ukupno(this.st.res)}/${kapacitetTorbe(this.st)}`, step: this.savjet(), progress: Math.min(1, ukupno(this.st.res) / kapacitetTorbe(this.st)) };
  }

  // ------------------------------------------------------------ prozor Divljine (G)
  tipkaG() {
    if (!this.uDivljini) {
      this.g.ui.toast({ icon: '🌲', title: 'Izrada i gradnja su u Divljini', text: 'Vodič Tin stoji na Livadi u Brodu, kod kamenih vrata. Razgovaraj s njim (E) i odvest će te u Divljinu.' });
      return;
    }
    this.otvori(this.build ? 'gradnja' : undefined);
  }
  /** mjesto = mjesto trake (1–18) na koje ide dio odabran u ovom prozoru. */
  otvori(tab, mjesto = null) {
    const g = this.g;
    if (!this.modal) return;
    this.brza.zatvori();
    this.ciljMjesto = mjesto;
    if (tab) this.zadnjiTab = tab;
    if (this.zadnjiTab === 'spremiste' && !this.spremisteKey) this.zadnjiTab = 'izrada';
    this.prozor = true;
    g.ui.showModal('gradnjaModal');
    this.osvjeziProzor();
  }
  get otvoren() {
    return !!this.modal && !this.modal.classList.contains('hidden');
  }
  zatvoriProzor() {
    this.prozor = null;
    this.spremisteKey = null;
    this.g.ui.closeModal('gradnjaModal');
  }
  staniceBlizu() {
    const g = this.g;
    const set = new Set(['torba']);
    if (!this.w) return set;
    for (const [k, p] of Object.entries(this.w.javna)) if (Math.hypot(p.x - g.pos.x, p.z - g.pos.z) < STANICA_DOSEG) set.add(k);
    if (this.mojPlot != null) {
      const moja = this.naMojojParceli();
      for (const d of this.st.dijelovi) {
        const S = DIJELOVI[d.id].stanica;
        if (!S) continue;
        const s = this.poljeSvijet(this.mojPlot, d.c);
        // na svojoj parceli radno mjesto vrijedi s cijele parcele
        if (moja || Math.hypot(s.x - g.pos.x, s.z - g.pos.z) < STANICA_DOSEG) set.add(S);
      }
    }
    this.copor.stanice(set);
    return set;
  }
  osvjeziProzor() {
    if (!this.body) return;
    const st = this.st;
    const tab = this.zadnjiTab;
    const bod = bodoviVjestina(st);
    const xp = xpDoSljedece(st);
    const tabs = [['izrada', '🛠️ Izrada'], ['gradnja', '🏗️ Gradnja'], ['gradilista', '🏡 Gradilišta'], ['torba', '🎒 Torba'], ['vjestine', `🌟 Vještine${bod.slobodno ? ` (${bod.slobodno})` : ''}`], ['lopovi', '🦊 Lopovi'], ['pomoc', '❓ Pomoć']];
    if (this.spremisteKey) tabs.splice(1, 0, ['spremiste', `${DIJELOVI[this.spremisteDio.id].icon} ${DIJELOVI[this.spremisteDio.id].name}`]);
    if (tab === 'stipe') tabs.unshift(['stipe', '🌾 Mlinar Stipe']);
    const head = `
      <div class="dvHead">
        <span>🎒 ${ukupno(st.res)}/${kapacitetTorbe(st)}</span>
        <span>${SAPICE[st.sapice].icon} ${ESC(SAPICE[st.sapice].name)}</span>
        <span>🔨 Graditelj ${razinaGraditelja(st)}${xp ? ` <i class="dvXp"><b style="width:${Math.round(((xp.ima - xp.od) / (xp.do - xp.od)) * 100)}%"></b></i>` : ''}</span>
        <span>🦴 ${this.progress.bones || 0}</span>
      </div>
      <div class="dvTabs">${tabs.map(([id, n]) => `<button type="button" data-a="tab" data-v="${id}" class="${id === tab ? 'sel' : ''}">${n}</button>`).join('')}</div>`;
    let html = '';
    if (tab === 'izrada') html = this.htmlIzrada();
    else if (tab === 'gradnja') html = this.htmlGradnja();
    else if (tab === 'gradilista') html = this.g.ui.rod ? this.g.ui.rod(this.htmlGradilista()) : this.htmlGradilista();
    else if (tab === 'torba') html = this.htmlTorba();
    else if (tab === 'vjestine') html = this.htmlVjestine();
    else if (tab === 'spremiste') html = this.htmlSpremiste();
    else if (tab === 'stipe') html = this.htmlStipe();
    else if (tab === 'lopovi') html = this.nap.html();
    else html = this.g.ui.rod ? this.g.ui.rod(this.htmlPomoc()) : this.htmlPomoc();
    this.body.innerHTML = head + `<div class="dvBody">${html}</div>`;
  }
  chip(id, n) {
    const imam = this.zal().res[id] || 0;
    return `<span class="gChip ${imam >= n ? 'ok' : 'no'}" title="${ESC(RESURSI[id]?.g || '')}">${RESURSI[id]?.icon || ''} ${n} ${ESC(RESURSI[id]?.name || id)} <small>(${imam})</small></span>`;
  }
  htmlIzrada() {
    const z = this.zal();
    const { ctx } = z;
    const filtar = this.filtarIzrade || 'sve';
    const svi = RECEPTI.map((r) => ({ r, s: stanjeRecepta(this.st, r, ctx, z.kutije, z.res) }));
    const tabovi = TABOVI_IZRADE.filter(([id]) => RECEPTI.some((r) => tabRecepta(r) === id));
    let out = `<div class="dvMat">${[['sve', 'Sve'], ...tabovi].map(([id, ime]) => `<button type="button" data-a="filtar" data-v="${id}" class="${id === filtar ? 'sel' : ''}">${ime}</button>`).join('')}</div>
      <p class="dvNote">Radna mjesta: ${[...ctx.stanice].map((s) => `${STANICE[s].icon} ${STANICE[s].name.toLowerCase()}`).join(', ')}.${z.kutije.length ? ' 📦 Troši se i iz tvojih sanduka.' : ''} Što fali, a možeš napraviti, napravi se samo.</p>`;
    const vidljivi = svi.filter(({ r }) => filtar === 'sve' || tabRecepta(r) === filtar);
    const skupine = [
      ['✅ Možeš odmah', ['moze']],
      ['📍 Imaš sve, priđi radnom mjestu', ['mjesto']],
      ['🔍 Još malo fali', ['fali']],
      ['✔️ Već imaš', ['ima']],
      ['🔒 Kasnije', ['zakljucano']],
    ];
    for (const [ime, stanja] of skupine) {
      const list = vidljivi.filter(({ s }) => stanja.includes(s.stanje));
      if (list.length) out += `<h3>${ime}</h3><div class="dvGrid">${list.map(({ r, s }) => this.karticaRecepta(r, s, z)).join('')}</div>`;
    }
    return out;
  }
  karticaRecepta(r, s, z) {
    const prvi = r.sapice ? null : Object.entries(r.daje)[0];
    const S = r.sapice ? SAPICE[r.sapice] : null;
    const ikona = S ? S.icon : RESURSI[prvi[0]].icon;
    const naslov = S ? `${s.popravak && s.stanje !== 'ima' ? 'Popravi: ' : ''}${S.name}` : `${prvi[1] > 1 ? `${prvi[1]}× ` : ''}${RESURSI[prvi[0]].name}`;
    const opis = S ? `Grebe: ${S.opis}. Brzina ×${S.brzina}.` : `imaš ${z.res[prvi[0]] || 0}`;
    const mjesto = `${STANICE[r.st].icon} ${STANICE[r.st].name.toLowerCase()}`;
    if (s.stanje === 'zakljucano' || s.stanje === 'ima') return `<div class="dvCard ${s.stanje === 'ima' ? '' : 'lock'}"><b><span class="dvIk">${ikona}</span> ${ESC(naslov)}</b><small>${ESC(opis)}</small><em>${ESC(s.razlog)}</em></div>`;
    const usput = {};
    for (const k of s.plan.koraci) for (const [id, v] of Object.entries(k.r.daje)) usput[id] = (usput[id] || 0) + v * k.n;
    let gumbi;
    if (s.stanje === 'moze') {
      const n = r.sapice ? 1 : z.puta(s.cijena);
      const g = (k, t) => `<button type="button" class="dvGo" data-a="izradi" data-v="${r.id}" data-w="${k}">${t}</button>`;
      gumbi = g(1, s.popravak ? '🛠️ Popravi' : '🛠️ Izradi') + (n >= 5 ? g(5, '×5') : '') + (n > 1 && n !== 5 ? g(n, `Sve (${n})`) : '');
    } else if (s.stanje === 'mjesto') gumbi = `<button type="button" data-a="trazi" data-v="st" data-w="${s.plan.stanice[0]}">📍 Pokaži put</button>`;
    else gumbi = this.gumbTrazi('r', r.id);
    return `<div class="dvCard ${s.stanje}"><b><span class="dvIk">${ikona}</span> ${ESC(naslov)}</b><small>${ESC(opis)} · ${mjesto}</small>
      <div class="dvChips">${Object.entries(s.cijena).map(([k, v]) => this.chip(k, v)).join('')}</div>
      ${Object.keys(usput).length && s.stanje !== 'fali' ? `<small>🛠️ usput: ${ESC(popisRes(usput))}</small>` : ''}
      <div class="dvBtns">${gumbi}</div>${s.razlog ? `<em>${ESC(s.razlog)}</em>` : ''}</div>`;
  }
  gumbTrazi(vrsta, id, m = '') {
    const p = this.sakupljanje.potraga;
    const on = p && p[vrsta] === id && (p.m || '') === m;
    return `<button type="button" data-a="trazi" data-v="${on ? 'stop' : vrsta}" data-w="${id}${m ? `|${m}` : ''}">${on ? '✖ Prestani tražiti' : '🔍 Pokaži gdje'}</button>`;
  }
  /** Izradi recept do n puta (usput i međumaterijale). */
  izradiKomada(r, n) {
    const g = this.g;
    const st = this.st;
    const z = this.zal();
    const sve = {};
    let puta = 0;
    let xp = 0;
    for (let i = 0; i < n; i++) {
      const o = izradiRecept(st, r, z.ctx, z.kutije);
      if (!o) break;
      puta++;
      xp += o.puta;
      for (const [k, v] of Object.entries(o.izradeno)) sve[k] = (sve[k] || 0) + v;
      if (!o.sapice) continue;
      const S = SAPICE[o.sapice];
      xp += o.popravak ? 2 : 8;
      st.gotovo.sapice = true;
      g.ui.toast({ icon: S.icon, title: o.popravak ? `Popravljeno: ${S.name}` : `${S.name}!`, text: `Možeš grebati: ${S.opis}.`, kind: 'quest' });
    }
    this.zalihaT = 0;
    if (!puta) {
      g.audio.error?.();
      return;
    }
    for (const [k, v] of Object.entries(sve)) if (r.daje?.[k]) this.sakupljanje.dobit(k, v);
    this.dodajXp(xp);
    g.audio.success?.();
    this.brzoKey = null;
    this.provjeri();
    this.spremi();
  }
  htmlGradnja() {
    const mt = this.build?.mat || this.najboljiMat();
    let out = `<p class="dvNote">Dodirni dio i on ide na traku dolje. Onda ga gradiš ispred psa (✅ ili E). Gradi se na tvojoj parceli${this.st.plot == null ? ', a prvo je uzmi: stani na slobodnu parcelu i dodirni 🏡 Uzmi parcelu' : ` (parcela ${(this.mojPlot ?? this.st.plot) + 1})`}. Dijelova: ${this.st.dijelovi.length}/${GRANICA_DIJELOVA}.</p>`;
    out += `<div class="dvMat">Materijal: ${MAT_IDS.map((m) => `<button type="button" data-a="mat" data-v="${m}" class="${m === mt ? 'sel' : ''}" ${this.level < MATERIJALI[m].level ? 'disabled' : ''} title="razina ${MATERIJALI[m].level}"><i style="background:#${MATERIJALI[m].boja.toString(16).padStart(6, '0')}"></i>${ESC(MATERIJALI[m].name)}${this.level < MATERIJALI[m].level ? ` 🔒${MATERIJALI[m].level}` : ''}</button>`).join('')}</div>`;
    for (const gr of GRUPE) {
      if (gr.id === 'copor' && !this.g.copori?.moj) continue;
      out += `<h3>${gr.icon} ${gr.name}</h3><div class="dvGrid">`;
      for (const id of this.dijeloviGrupe(gr.id)) {
        if (DIJELOVI[id].ukras && !this.imaUkras(id)) continue; // ostali se biraju u prozoru Ukrasi
        const D = DIJELOVI[id];
        const c = D.teren || D.voda ? (D.cijena || {}) : cijenaZa(this.st, id, mt);
        const zak = zakljucanDio(this.st, id, this.level, this.imaUkras);
        const lock = !!zak;
        out += `<div class="dvCard ${lock ? 'lock' : ''}"><b>${D.icon} ${ESC(D.name)}</b><small>${ESC(D.opis)}</small>${zak ? `<em>🔒 ${ESC(zak)}</em>` : ''}
          <div class="dvChips">${Object.entries(c).map(([k, v]) => this.chip(k, v)).join('') || '<span class="gChip ok">besplatno</span>'}</div>
          <div class="dvBtns"><button type="button" data-a="gradi" data-v="${id}" data-w="${D.mat ? mt : ''}" ${lock ? 'disabled' : ''}>${lock ? '🔒 zaključano' : D.teren && !this.ciljMjesto ? `${D.icon} Kreni` : this.st.traka.some((x) => x.d === id) ? '✋ Uzmi (već na traci)' : '✋ Stavi na traku'}</button>${lock || Object.keys(this.zal().plan(c).fali).length === 0 ? '' : this.gumbTrazi('d', id, D.mat ? mt : '')}</div></div>`;
      }
      out += '</div>';
      if (gr.id === 'uredenje') out += '<div class="dvBtns"><button type="button" data-a="ukrasi">🎨 Svi ukrasi za dom</button></div>';
    }
    return out;
  }
  htmlTorba() {
    const st = this.st;
    const res = Object.entries(st.res).sort((a, b) => b[1] - a[1]);
    const auto = st.sapNacin === 'auto';
    let out = `<h3>🐾 Šapice</h3><p class="dvNote">Drži 🐾 na traci i odaberi čime grebeš. Ovdje biraš koje se šapice tamo nude.</p><div class="dvBtns"><button type="button" data-a="sapice" data-v="" ${auto ? 'disabled' : ''}>✨ ${auto ? 'Pas sam bira i čuva skuplje šapice' : 'Neka pas sam bira'}</button></div><div class="dvGrid">`;
    for (const id of Object.keys(SAPICE)) {
      const S = SAPICE[id];
      const imam = !!st.imaSapice[id];
      const tr = Math.round(udioSapica(st, id) * 100);
      const jos = imam && Number.isFinite(S.trajanje) ? IZVOR_IDS.filter((t) => IZVORI[t].razina && IZVORI[t].razina <= S.razina).slice(-3).map((t) => `${ESC(IZVORI[t].name)} ×${izdrzeJos(st, id, t)}`).join(' · ') : '';
      out += `<div class="dvCard ${imam ? '' : 'lock'}"><b>${S.icon} ${ESC(S.name)}</b><small>Grebe: ${ESC(S.opis)} · brzina ×${S.brzina}</small>
        ${imam && Number.isFinite(S.trajanje) ? `<i class="dvXp"><b style="width:${tr}%"></b></i><small>Izdrže još: ${jos}</small>` : ''}
        <div class="dvBtns">${imam ? (`${st.sapice === id ? '<span class="gChip ok">na šapama</span>' : ''}${st.sapice === id && !auto ? '' : `<button type="button" data-a="sapice" data-v="${id}">Navuci</button>`}${id === 'bose' ? '' : `<button type="button" data-a="sapTraka" data-v="${id}">${st.sapSkrivene[id] ? '➕ Stavi na traku' : '✓ Na traci'}</button>`}`) : `<span class="gChip no">izradi (razina ${S.level})</span>`}</div></div>`;
    }
    out += `</div><h3>🎒 Resursi (${ukupno(st.res)}/${kapacitetTorbe(st)})</h3>`;
    if (res.length && kutijeParcele(st).length) out += `<div class="dvBtns"><button type="button" data-a="uSanduke" ${this.naMojojParceli() ? '' : 'disabled'}>📦 Spremi sve u sanduke${this.naMojojParceli() ? '' : ' (na svojoj parceli)'}</button></div>`;
    out += res.length ? `<div class="dvRes">${res.map(([k, v]) => `<span title="${ESC(RESURSI[k]?.g || '')}">${RESURSI[k]?.icon || ''} <b>${v}</b> ${ESC(RESURSI[k]?.name || k)}</span>`).join('')}</div>` : '<p class="dvNote">Torba je prazna. Skupljaj sitnice po tlu i grebi stabla, grmlje i kamen.</p>';
    out += `<h3>🧰 Ostalo</h3><div class="dvRes"><span>💧 kanta: <b>${st.kanta ? 'puna' : 'prazna'}</b></span>${Object.keys(NACRTI).map((n) => `<span>${NACRTI[n].icon} ${ESC(NACRTI[n].name)}: <b>${st.nacrti[n] ? 'imaš' : 'nemaš'}</b></span>`).join('')}<span>🏡 parcela: <b>${this.mojPlot != null ? this.mojPlot + 1 : 'nemaš'}</b></span>${st.noc.ocjena ? `<span>🌙 zadnja noć: <b>${st.noc.ocjena}</b></span>` : ''}</div>`;
    return out;
  }
  htmlVjestine() {
    const st = this.st;
    const b = bodoviVjestina(st);
    let out = `<p class="dvNote">Graditelj razine ${razinaGraditelja(st)} · slobodnih bodova: <b>${b.slobodno}</b>. Bod dobiješ sa svakom razinom Graditelja (grebanje, izrada, gradnja i obrana noću daju XP).</p><div class="dvGrane">`;
    for (const gr of GRANE) {
      out += `<div class="dvGrana"><h3>${gr.icon} ${gr.name}</h3>`;
      for (const v of VJESTINE.filter((x) => x.grana === gr.id)) {
        const n = vjestina(st, v.id);
        const why = mozeUcitiVjestinu(st, v.id);
        out += `<div class="dvVj"><b>${v.icon} ${ESC(v.name)}</b> <span class="dvDots">${'●'.repeat(n)}${'○'.repeat(v.max - n)}</span><small>${ESC(v.opis)}</small><button type="button" data-a="vj" data-v="${v.id}" ${why ? `disabled title="${ESC(why)}"` : ''}>+</button></div>`;
      }
      out += '</div>';
    }
    return out + '</div>';
  }
  htmlSpremiste() {
    const D = DIJELOVI[this.spremisteDio.id];
    const box = this.st.spremista[this.spremisteKey] || {};
    const ids = [...new Set([...Object.keys(this.st.res), ...Object.keys(box)])].sort();
    let out = `<p class="dvNote">${ESC(D.opis)}. U spremištu: ${ukupno(box)}/${D.spremiste}. U torbi: ${ukupno(this.st.res)}/${kapacitetTorbe(this.st)}.</p>
      <div class="dvBtns"><button type="button" data-a="spremiSve">⬇ Spremi sve iz torbe</button><button type="button" data-a="uzmiSve">⬆ Uzmi sve u torbu</button></div><div class="dvSpr">`;
    for (const id of ids) {
      out += `<div class="dvSprRow"><span>${RESURSI[id]?.icon || ''} ${ESC(RESURSI[id]?.name || id)}</span><span>torba <b>${this.st.res[id] || 0}</b></span>
        <button type="button" data-a="spremi" data-v="${id}" ${this.st.res[id] ? '' : 'disabled'}>➡ 10</button><button type="button" data-a="uzmi" data-v="${id}" ${box[id] ? '' : 'disabled'}>⬅ 10</button>
        <span>spremište <b>${box[id] || 0}</b></span></div>`;
    }
    return out + '</div>';
  }
  htmlStipe() {
    let out = '<p class="dvNote">Mlinar Stipe prodaje za kosti 🦴 (kosti skupljaš po cijeloj igri).</p><h3>🌱 Trgovina</h3><div class="dvGrid">';
    for (const t of STIPE_TRGOVINA) {
      out += `<div class="dvCard"><b>${RESURSI[t.id].icon} ${t.n}× ${ESC(RESURSI[t.id].name)}</b><div class="dvBtns"><button type="button" data-a="kupi" data-v="${t.id}" ${(this.progress.bones || 0) >= t.cijena ? '' : 'disabled'}>🦴 ${t.cijena}</button></div></div>`;
    }
    out += '</div><h3>📜 Nacrti</h3><div class="dvGrid">';
    for (const [id, n] of Object.entries(NACRTI)) {
      const imam = !!this.st.nacrti[id];
      const lock = this.level < n.level;
      out += `<div class="dvCard ${lock ? 'lock' : ''}"><b>${n.icon} ${ESC(n.name)}</b><small>Treba razina psa ${n.level}.</small><div class="dvBtns">${imam ? '<span class="gChip ok">imaš</span>' : `<button type="button" data-a="nacrt" data-v="${id}" ${(this.progress.bones || 0) >= n.cijena && !lock ? '' : 'disabled'}>🦴 ${n.cijena}</button>`}</div></div>`;
    }
    return out + '</div>';
  }
  htmlPomoc() {
    return `<div class="dvPomoc">
      <p><b>Skupljanje:</b> grančice, travke, kamenčići i ostale sitnice leže po tlu i svijetle. Priđi im i same dolete u torbu. Grančica je najviše oko stabala, a hrpa sa zlatnim krugom daje ih 4. Njuh (<b>F</b>) ih jače obasja.</p>
      <p><b>Grebanje:</b> stani uz grm, stablo ili stijenu i pritisni <b>E</b>. Pas grebe {sam|sama}, a kad biljeg uđe u zlatno polje, pritisni <b>E</b> (ili dodirni traku): zamah je jači i dobiješ više. Jači izvori traže jače šapice: pruće → kožnate (razina 4) → kremene (7) → željezne kandže (12). </p>
      <p><b>Šapice se troše</b> i na kraju se raspadnu, pa ih moraš ponovno izraditi. Meko drvo i glina troše ih malo, hrast više, a stijene i ruda najviše. Šapice jače od potrebnih troše se sporije. Crta na 🐾 pokazuje koliko ih je ostalo: žuta je pola, crvena znači da uskoro pucaju. Popravi ih prije toga (🎒 → Šapice), jeftinije je od novih. Bose šape ne troše se nikad.</p>
      <p><b>Izbor šapica:</b> pas {sam|sama} uzima najslabije šapice koje su dovoljne, da skuplje traju dulje (✨). Ako želiš birati, npr. kristalne za više resursa, <b>drži 🐾</b> na traci (ili desni klik, ili tipka <b>1</b>) i odaberi. U 🎒 → Torba biraš koje se tamo nude.</p>
      <p><b>Moći i hrana na traci:</b> na mjestima <b>2–9</b> su moći tvog psa i hrana. Dodir ili tipka s tim brojem upali moć ili pojede jelo. <b>Drži mjesto</b> i odaberi što ide na njega. Zelena crta pokazuje koliko učinak hrane još traje.</p>
      <p><b>Dvije trake:</b> na tvom gradilištu i dok gradiš dolje su samo dijelovi za gradnju, u dva reda. Kad odeš, vrate se šapice, moći i hrana. Na gradilištu ih vratiš gumbom <b>🐾 gotovo</b> desno na traci.</p>
      <p><b>Izrada:</b> dodirni 🎒. Na vrhu je ono što možeš odmah. Ako nešto fali, <b>🔍 Pokaži gdje</b> vodi te stupom svjetla do najbližeg mjesta. Daske, užad i blokovi naprave se usput kad ih nešto treba, i dok gradiš. Na svojoj parceli troši se i iz sanduka, a radni panj, peć i klupa vrijede s cijele parcele.</p>
      <p><b>Parcela:</b> slobodne parcele imaju zeleni rub i natpis SLOBODNA PARCELA. Stani unutra i dodirni <b>🏡 Uzmi parcelu</b>. Tvoja parcela ima zlatni rub.</p>
      <p><b>Više gradilišta:</b> prvo je besplatno, a sljedeća se plaćaju kostima, svako više od prošlog. Najviše ih je ${NAJVISE_GRADILISTA}. Stani na slobodnu parcelu i dodirni <b>🏗️ Novo gradilište</b>. U 🎒 → Gradilišta (ili na velikoj karti) jednim dodirom se teleportiraš na bilo koje svoje. Tuđa možeš razgledati, ali na njima ne možeš graditi ni rušiti.</p>
      <p><b>Gradnja kao u Minecraftu:</b> na svojoj parceli dolje imaš traku s dijelovima. Odaberi dio (tipke <b>1–9</b>, a za drugi red <b>Shift</b> i broj) i <b>dodirni mjesto: dio se odmah sagradi tamo</b>. Dodirni vrh zida i krov ili kat sjedne na njega; kad si gore u kući, dodir u prazno gradi na tvom katu. <b>Drži prst na dijelu</b> i on se sruši (dobiješ materijal natrag). <b>↩️</b> vraća zadnje sagrađeno, a <b>🧹</b> pali rušenje u kojem svaki dodir ruši. Zeleni obris pokazuje gdje bi dio stao ispred psa, a <b>✅</b> ga tamo postavi. Na računalu: križić cilja, lijevi klik ili <b>J</b> gradi, desni klik ili <b>K</b> ruši, <b>U</b> vraća. <b>🔄</b>/<b>R</b> okreće, <b>▲▼</b>/<b>Q</b>/<b>Z</b> ručno mijenja kat, ponovni dodir na dio na traci mijenja materijal, a <b>držanje</b> stavlja drugi dio na to mjesto. <b>➕</b> otvara sve dijelove, <b>🐾</b> završava gradnju.</p>
      <p><b>Oslonac:</b> gradnja ne može lebdjeti. Dio stoji na tlu, na zidu ili stupu, ili se drži susjednog dijela i smije stršati najviše tri polja. Gradi se do ${NAJVISE_KATOVA} katova. Dio koji nosi nešto iznad sebe ruši se tek kad makneš ono gore.</p>
      <p><b>🔭 Pogled odozgo</b> (ili <b>V</b>): kamera se digne iznad parcele. Dodirni ili povuci prstom gdje želiš graditi i pusti, dio je tu. Dva prsta zumiraju i okreću pogled. I bez toga zeleni obris možeš uhvatiti prstom i odvući. <b>🔄</b> zid okreće oko kuta najbližeg prstu.</p>
      <p><b>Krovovi i stepenice:</b> kosi i strmi krov, vanjski i unutarnji kut (okreće se prema četvrtini polja koju dodirneš), sljeme, ravni krov (terasa) i krov kule. Stepenice: obične, niske (pola kata), rampa i zavojite. Stepenice se penju od psa prema mjestu koje dodirneš. Zidovi: pola zida, zabat i luk.</p>
      <p><b>Otključavanje:</b> novi dijelovi dolaze s razinom psa, vještinom 📐 Arhitekt (stablo Divljine → Graditelj) i nacrtom Kula kod mlinara Stipe. U 🎒 → Gradnja piše što kojem dijelu treba.</p>
      <p><b>Kocke:</b> skupina Kocke ima malu kocku (1 × 1 × 1 m) i ploču (pola kocke). Stavljaš ih u četvrtinu polja ispred psa i slažeš jednu na drugu. <b>Q</b>/<b>Z</b> mijenja visinu po pola metra, a na ploču pas može skočiti kao na stepenicu.</p>
      <p><b>⛏️ Kopanje i brda:</b> na svojoj parceli dodirni <b>⛏️ Kopaj</b> (ili tipku <b>T</b>). Dodir makne kocku zemlje, a <b>⛰️ dodaj</b> je stavi. <b>Drži prst</b> i vuci pa kopaš bez prestanka. <b>1×1 / 3×3</b> mijenja veličinu. Zemlja se ne troši: do 10 m u dubinu i 15 m u visinu. Na računalu: lijevi klik ili <b>J</b> kopa, desni klik ili <b>K</b> dodaje, <b>R</b> to zamijeni, <b>Q</b> mijenja veličinu. Iz rupe izađeš tako da hodaš prema stijenci.</p>
      <p><b>Podrum i bazen:</b> smiješ kopati i ispod kuće, ona ostaje gdje je. Bazen: napuni kantu u jezeru (E), pa je izlij u rupu (🎒 → Gradnja → Teren) i voda se razlije po cijeloj rupi.</p>
      <p><b>Noć:</b> svakih 16 minuta padne 4 minute mraka. Sjene kradu iz sanduka. Laj (<b>B</b>), postavi baklje, zvono i strašila, a vrijedne stvari spremi u željeznu škrinju ili jazbinu.</p>
      <p><b>Lopovi:</b> izvan Vatrišta i parcela psa mogu presresti lisac, svraka, vepar i drugi. Na vrhu ekrana piše kako se od koga brani. Uvijek pomaže bijeg trkom do parcele ili Vatrišta. Ukradeno te čeka u skrovištu, a sve o njima je u kartici 🦊 Lopovi.</p>
      <p><b>Kontroler:</b> LT otvara izradu i dijelove, X postavi, R3 sruši, RB sljedeći dio na traci, križić lijevo/desno mijenja dio, gore/dolje visinu.</p>
    </div>`;
  }
  akcija(a, v, w) {
    const g = this.g;
    const st = this.st;
    switch (a) {
      case 'tab':
        this.zadnjiTab = v;
        break;
      case 'izradi': {
        const r = RECEPTI.find((x) => x.id === v);
        if (r) this.izradiKomada(r, Math.max(1, Math.min(99, Number(w) || 1)));
        break;
      }
      case 'filtar':
        this.filtarIzrade = v;
        break;
      case 'trazi': {
        if (v === 'stop') {
          this.sakupljanje.trazi(null);
          break;
        }
        const [id, m] = String(w).split('|');
        this.zatvoriProzor();
        this.izlazIzGradnje();
        this.sakupljanje.trazi(v === 'd' ? { d: id, m: m || '' } : { [v]: id });
        g.updateTracker?.();
        return;
      }
      case 'uSanduke': {
        const n = this.naMojojParceli() ? spremiUSanduke(st, kutijeParcele(st)) : 0;
        g.ui.toast({ icon: '📦', title: n ? `Spremljeno u sanduke: ${n}` : 'Sanduci su puni', text: ukupno(st.res) ? `U torbi je ostalo ${ukupno(st.res)}. Sagradi još jedan sanduk.` : 'Torba je prazna i spremna za nove stvari.' });
        this.provjeri();
        this.spremi();
        break;
      }
      case 'kuci':
        this.zatvoriProzor();
        this.teleport(Number(v));
        return;
      case 'novo':
        this.novo(Number(v));
        break;
      case 'gradi':
        if (DIJELOVI[v]?.teren && !this.ciljMjesto) {
          this.zatvoriProzor();
          this.kopanje.udji(DIJELOVI[v].teren);
          return;
        }
        this.udjiUGradnju(v, w, true);
        this.zatvoriProzor();
        return;
      case 'ukrasi':
        this.zatvoriProzor();
        g.ukrasi?.otvori('kuca');
        return;
      case 'mat':
        if (!MATERIJALI[v] || this.level < MATERIJALI[v].level) break;
        this.odabraniMat = v; // pamti se i za sljedeći ulazak u gradnju
        if (this.build) this.build.mat = v;
        break;
      case 'sapice':
        this.odaberiSapice(v || null);
        break;
      case 'sapTraka':
        if (st.sapSkrivene[v]) delete st.sapSkrivene[v];
        else st.sapSkrivene[v] = true;
        this.spremi();
        break;
      case 'vj':
        if (!mozeUcitiVjestinu(st, v)) {
          st.vj[v] = vjestina(st, v) + 1;
          g.audio.levelUp?.();
          this.spremi();
        }
        break;
      case 'spremi':
        this.premjesti(v, 1);
        return;
      case 'uzmi':
        this.premjesti(v, -1);
        return;
      case 'spremiSve':
        this.premjesti(null, 1, true);
        return;
      case 'uzmiSve':
        this.premjesti(null, -1, true);
        return;
      case 'kupi': {
        const t = STIPE_TRGOVINA.find((x) => x.id === v);
        if (!t || (this.progress.bones || 0) < t.cijena) break;
        this.progress.bones -= t.cijena;
        st.res[t.id] = (st.res[t.id] || 0) + t.n;
        g.audio.pickup?.();
        g.updateHud?.(true);
        this.spremi();
        break;
      }
      case 'nacrt': {
        const n = NACRTI[v];
        if (!n || st.nacrti[v] || (this.progress.bones || 0) < n.cijena || this.level < n.level) break;
        this.progress.bones -= n.cijena;
        st.nacrti[v] = true;
        g.audio.success?.();
        g.ui.toast({ icon: '📜', title: n.name, text: n.gradnja ? 'Novi dijelovi su u gradnji (🎒 na traci → Gradnja).' : 'Novi recept je u izradi (🎒 na traci → Izrada).', kind: 'quest' });
        g.updateHud?.(true);
        this.spremi();
        break;
      }
      default:
        break;
    }
    this.osvjeziProzor();
  }
}

// šapice koje trebaju za razinu izvora
const SAPICE_KRATKO = { bose: 'šapa', pruce: 'pruće', koza: 'kožne', kremen: 'kremen', kandze: 'kandže', kristal: 'kristal' };
const IZVOR_IDS = Object.keys(IZVORI);
const SAPICE_ZA = ['bose', 'pruce', 'koza', 'kremen', 'kandze'];
