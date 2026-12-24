// Nove zimske igre na Papuku u igri: bob za 1 do 3 psa, snowboard, umjetničko klizanje i hokej.
// Zima (zima.js) vodi start, vrijeme i medalje, a ovdje je ono što je u svakoj igri posebno.
// Zajednička vožnja i utakmica idu istim putem kao Zimske igre (poruke "obj" u kraju papuk):
//  • bob:ID  stanje boba (šalje pilot)          bobu:ID  volan i guranje jednog člana posade
//  • hok:ID  pak i rezultat (šalje domaćin)     hokl:ID  popis igrača     hokp:ID  prijava i radnja
import * as THREE from 'three';
import { bobStaza, bobTocka } from './bob-staza.js';
import { LED, PARK, SNOWPARK } from './papuk-teren.js';
import { STAZA, VELIKA_STAZA, uSvijet } from './staza-daske.js';
import { tisuce } from './daskanje.js';
import { startSporta, ZIMSKI_SPORTOVI } from './papuk-sadrzaj.js';
import {
  BOB_FIZ, noviBob, korakBoba, skreciZajedno,
  POTEZI, program, Nastup, suci, HOKEJ, TIMOVI, HokejIgra,
} from './zima-nove.js';
import { bobMesh } from './zima-sanjke.js';
import { cistoVozilo, mojeVozilo } from './vozila-podaci.js';
import { prozorGaraze, garazaRedak } from './garaza.js';
import { hokejOprema, krugTima, figuraMesh } from './zima-nove-svijet.js';
import { createDog } from './models.js';
import { POKRET_BY_ID } from './pokreti.js';
import { keyText } from './ui.js';
import { nacinIgre, PAD_BROJEVI } from './upute.js';
import { znakPoteza } from './igra-tipke.js';
import { ZAREZ } from './jezik.js';

export const NOVE_VRSTE = new Set(['bob', 'daska', 'ples', 'hokej']);
export const cist = (id) => String(id ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja';
const r2 = (n) => Math.round(n * 100) / 100;
const r1 = (n) => Math.round(n * 10) / 10;
const SJEDALA = { 1: [0.3], 2: [0.9, -0.7], 3: [1.2, 0, -1.2] };
const CEKANJE = 25; // koliko sekundi bob čeka posadu
const P = {};
// hokej: pet radnji na tipkama 1–5 i koliko sekundi se čeka do iduće
const RADNJE = [
  { id: 'uzmi', icon: '🏒', ime: 'Uzmi', ceka: 0.6 },
  { id: 'dodaj', icon: '🎯', ime: 'Dodaj', ceka: 0.5 },
  { id: 'puc', icon: '🥅', ime: 'Pucaj', ceka: 0.5 },
  { id: 'finta', icon: '💨', ime: 'Finta', ceka: 3 },
  { id: 'juris', icon: '⚡', ime: 'Juriš', ceka: 6 },
];
const PUNI = 0.9; // sekundi držanja do najjačeg udarca
const JURIS = 1.6; // koliko sekundi traje juriš

export class NoveIgre {
  constructor(zima) {
    this.zima = zima;
    this.g = zima.game;
    this.posada = null; // čekanje na startu boba: { host, i: [id], ime, kraj }
    this.bobovi = new Map(); // tuđi bobovi: host → { s, primljeno }
    this.utakmice = new Map(); // tuđe utakmice: host → { s, igraci, primljeno }
    this.tudjiBob = new Map(); // host → mreža boba koju vide ostali
    this.povratak = null; // nakon velike staze: { od, gotova, id }
    this.krugovi = new Map();
    this.figura = figuraMesh();
    zima.world?.root.add(this.figura);
    this.hok = null; // oprema utakmice nastane tek kad zatreba
  }
  get ja() {
    return cist(this.g.selfId);
  }
  posalji(id, s) {
    this.g.net?.send?.({ t: 'obj', region: 'papuk', id, s });
  }
  pas(id) {
    for (const [k, r] of this.g.remotes || []) if (cist(k) === id) return r;
    return null;
  }
  /** Tuđi pas koji je sada na Papuku. */
  tu(id) {
    const r = this.pas(id);
    return r && r.region === 'papuk' ? r : null;
  }
  toast(icon, title, text) {
    this.g.ui.toast({ icon, title, text });
  }

  // ------------------------------------------------------------ poruke drugih pasa
  primi(id, s, m = {}) {
    const [vrsta, host] = String(id).split(':');
    if (!host || host === this.ja) return;
    const t = this.g.time;
    if (vrsta === 'san') this.zima.primiSanjke(host, s);
    else if (vrsta === 'bob') this.primiBob(host, s, t, m.staro);
    else if (vrsta === 'bobu') this.primiVolan(host, s, t);
    else if (vrsta === 'hok' || vrsta === 'hokl') this.primiHokej(vrsta, host, s, t, m.staro);
    else if (vrsta === 'hokp') this.primiIgraca(host, s, t);
  }
  primiBob(host, s, t, staro) {
    const r = this.zima.run;
    const moj = r?.d.kind === 'bob' && r.host === host;
    if (!s) {
      this.bobovi.delete(host);
      if (this.posada?.host === host) {
        this.posada = null;
        this.toast('🛷', 'Bob je otkazan', 'Pilot je izašao. Možeš pozvati svoju posadu.');
      }
      if (moj) this.zima.stopRun(true, 'Pilot je napustio bob.');
      return;
    }
    const prije = this.bobovi.get(host);
    this.bobovi.set(host, { s, primljeno: t });
    if (s.st === 'c') {
      if (!prije && !staro && !this.zima.run && this.g.region === 'papuk') this.toast('🛷', `${s.n} traži posadu za bob!`, 'Dođi na start bob staze. Bobistica Nives u dolini može te odvesti gore.');
      if (this.posada?.host === host) {
        if (!s.i.includes(this.ja) && t - this.posada.od > 3) this.posada = null;
        else this.posada.i = s.i;
      }
      return;
    }
    if (s.st === 'v') {
      if (this.posada?.host === host && s.i.includes(this.ja)) {
        this.posada = null;
        this.zima.arm('bob', null, { host, posada: s.i });
        return;
      }
      if (moj) {
        // tuđe stanje je točnije od mojeg: bob mu se brzo i mekano približi
        r.posada = s.i;
        r.volan = s.r;
        r.cuo = t;
        const b = r.bob;
        const k = Math.abs(s.s - b.s) > 6 ? 1 : 0.35;
        b.s += (s.s - b.s) * k;
        b.v += (s.v - b.v) * k;
        b.u += (s.u - b.u) * k;
        b.w += (s.w - b.w) * k;
        b.t = s.t;
      }
      return;
    }
    if (s.st === 'f' && moj && r.phase !== 'done') this.zima.finish(r, s.t);
  }
  primiVolan(id, s, t) {
    const r = this.zima.run;
    if (this.posada?.host === this.ja) {
      const i = this.posada.i.filter((x) => x !== id);
      if (s?.h === this.ja && i.length < BOB_FIZ.posada) i.push(id);
      if (i.length !== this.posada.i.length) {
        const vise = i.length > this.posada.i.length;
        this.posada.i = i;
        this.objaviPosadu();
        if (vise) this.toast('🐾', `Posada: ${i.length}/${BOB_FIZ.posada}`, i.length === BOB_FIZ.posada ? 'Bob je pun. Krećemo!' : keyText('Pritisni [E] da krenete odmah.'));
        if (i.length === BOB_FIZ.posada) this.posada.kraj = Math.min(this.posada.kraj, t + 2);
      }
      return;
    }
    if (r?.d.kind === 'bob' && r.host === this.ja && r.posada.includes(id)) {
      if (!s) r.ulazi.delete(id);
      else {
        const prije = r.ulazi.get(id)?.g || 0;
        const novo = Math.min(BOB_FIZ.guranja, Number(s.g) || 0);
        if (r.phase === 'go' && novo > prije) r.bob.v += (novo - prije) * BOB_FIZ.guranje;
        r.ulazi.set(id, { u: Math.max(-1, Math.min(1, Number(s.u) || 0)), g: Math.max(prije, novo), t });
      }
    }
  }
  primiHokej(vrsta, host, s, t, staro) {
    const r = this.zima.run;
    const moja = r?.d.kind === 'hokej' && r.host === host;
    if (!s) {
      this.utakmice.delete(host);
      if (moja) this.preuzmi(r);
      return;
    }
    const nova = !this.utakmice.has(host);
    const u = this.utakmice.get(host) || { s: null, igraci: [], primljeno: 0 };
    this.utakmice.set(host, u);
    if (vrsta === 'hokl') {
      u.igraci = Array.isArray(s.i) ? s.i : [];
      if (r?.d.kind === 'hokej' && r.host === this.ja && r.igraci.some(([id]) => id === host)) return this.prepusti(r, host);
      u.ime = String(s.n || 'pas').slice(0, 24);
      if (nova && !staro && !r && this.g.region === 'papuk') this.toast('🏒', `${u.ime} igra hokej!`, 'Dođi u Ledenu arenu i uključi se.');
      if (moja) {
        const mene = u.igraci.find(([id]) => id === this.ja);
        if (mene) r.tim = mene[1];
        r.igraci = u.igraci;
      }
      return;
    }
    if (!Array.isArray(s.k) || !Array.isArray(s.g)) return;
    u.s = s;
    u.primljeno = t;
    if (!moja) return;
    r.cuo = t;
    const h = r.igra;
    if (h.gol[0] + h.gol[1] < s.g[0] + s.g[1]) this.gol(r, s.g[0] > h.gol[0] ? 0 : 1, s.g);
    h.gol = s.g;
    h.t = s.t;
    h.pak = { x: s.k[0], z: s.k[1], vx: s.k[2], vz: s.k[3] };
    h.vratar = s.v;
    h.botovi = (s.b || []).map(([tim, x, z], i) => ({ id: `b${i}`, tim, x, z }));
    h.ima = this.izBroja(r, s.o);
    if (s.e && s.e[0] !== r.dog) {
      r.dog = s.e[0];
      this.dogadaj(r, s.e[1], this.izBroja(r, s.e[2]));
    }
    if (s.st === 'f') this.krajUtakmice(r);
  }
  /** Domaćin je otišao ili mu ne radi veza: utakmicu vodi sljedeći s popisa, svi ga biraju jednako. */
  preuzmi(r) {
    const h = r.igra;
    const bio = r.host;
    r.igraci = r.igraci.filter(([id]) => id !== bio && (id === this.ja || this.tu(id)));
    if (!r.igraci.some(([id]) => id === this.ja)) return this.zima.stopRun(true, 'Domaćin je napustio utakmicu.');
    this.utakmice.delete(bio);
    r.host = r.igraci[0][0];
    r.cuo = this.g.time;
    if (h.ima === bio) h.ima = null;
    const vodim = r.host === this.ja;
    this.toast('🏒', 'Domaćin je izašao', vodim ? 'Utakmica ide dalje, sada je vodiš ti.' : 'Utakmica ide dalje.');
    if (!vodim) return;
    h.botovi = h.botovi.map((b) => ({ vx: 0, vz: 0, ry: b.tim ? -Math.PI / 2 : Math.PI / 2, ceka: 1, ...b, bot: true }));
    h.zadnji = { n: r.dog, k: '', id: null };
    r.udarci = new Map();
    r.slao = -9;
    this.objaviIgrace(r);
    this.posalji(`hokp:${this.ja}`, null);
  }
  /** Dok me nije bilo (pozadina, pukla veza), utakmicu je preuzeo moj suigrač: igram dalje kod njega. */
  prepusti(r, host) {
    r.host = host;
    r.cuo = this.g.time;
    this.posalji(`hokl:${this.ja}`, null);
    this.posalji(`hok:${this.ja}`, null);
    this.posalji(`hokp:${this.ja}`, { h: host, m: r.tim, u: r.udarac });
  }
  /** Tko nosi pak ide mrežom kao broj: igrač po redu, 10+ bot, 20+ vratar, −1 nitko. */
  uBroj(r, id) {
    if (id == null) return -1;
    if (id[0] === 'v' && id.length === 2) return 20 + Number(id[1]);
    const i = r.igraci.findIndex(([x]) => x === id);
    if (i >= 0) return i;
    const b = r.igra.botovi.findIndex((x) => x.id === id);
    return b < 0 ? -1 : 10 + b;
  }
  izBroja(r, n) {
    if (n >= 20) return `v${n - 20}`;
    if (n >= 10) return `b${n - 10}`;
    return r.igraci[n]?.[0] ?? null;
  }
  primiIgraca(id, s, t) {
    const r = this.zima.run;
    if (r?.d.kind !== 'hokej' || r.host !== this.ja) return;
    const i = r.igraci.findIndex(([x]) => x === id);
    if (!s || s.h !== this.ja) {
      if (i >= 0) {
        r.igraci.splice(i, 1);
        this.objaviIgrace(r);
      }
      return;
    }
    if (i < 0) {
      if (r.igraci.length >= HOKEJ.najvise) return;
      const zeli = s.m ? 1 : 0;
      const puna = r.igraci.filter(([, tim]) => tim === zeli).length >= HOKEJ.momcad;
      r.igraci.push([id, puna ? 1 - zeli : zeli]);
      r.udarci.set(id, s.u || 0);
      this.objaviIgrace(r);
      return;
    }
    // nakon preuzimanja domaćin još ne zna koliko je radnji tko poslao: prva koja stigne vrijedi
    if ((s.u || 0) > (r.udarci.get(id) ?? (s.u || 0) - 1) && s.a) {
      r.udarci.set(id, s.u);
      const p = r.igra.psi.find((x) => x.id === id);
      if (p) this.izvedi(r, p, s.a, Number(s.r) || 0, Number(s.p) || 0);
    }
  }

  // ------------------------------------------------------------ [E] na startu
  interactions(out, near) {
    const s = startSporta(ZIMSKI_SPORTOVI.bob);
    const d = near(s.x, s.z, 2.5);
    if (d == null || !this.posada) return;
    if (this.posada.host === this.ja) out.push({ d: 0.05, prompt: `kreni bobom (posada ${this.posada.i.length}/${BOB_FIZ.posada})`, run: () => this.kreniBob() });
    else out.push({ d: 0.05, prompt: 'izađi iz boba', run: () => this.napustiPosadu() });
  }
  /** Start boba ili hokeja prvo pita s kim. Vraća true kad je pitanje postavljeno. */
  pitaj(d) {
    const g = this.g;
    const ui = g.ui;
    const zatvori = { label: 'Kasnije', action: () => ui.closeDialogue() };
    if (d.kind === 'bob') {
      if (this.posada) return true;
      const options = [];
      for (const [host, b] of this.bobovi) {
        if (b.s.st !== 'c' || b.s.i.length >= BOB_FIZ.posada || !this.tu(host)) continue;
        options.push({ label: `Uđi u bob: ${b.s.n} (${b.s.i.length}/${BOB_FIZ.posada})`, primary: !options.length, action: () => { ui.closeDialogue(); this.udjiUBob(host, b.s); } });
        if (options.length === 2) break;
      }
      options.push({ label: 'Vozi bez posade 🛷', primary: !options.length, action: () => { ui.closeDialogue(); this.zima.arm('bob', null, { host: this.ja, posada: [this.ja] }); } });
      options.push({ label: 'Pozovi posadu 🐾', action: () => { ui.closeDialogue(); this.pozoviPosadu(); } });
      const bob = mojeVozilo(g.progress, 'bob').id;
      options.push({ label: `Tvoj bob: ${garazaRedak('bob', bob)} (promijeni)`, action: () => { ui.closeDialogue(); prozorGaraze(g, 'bob', { gumb: 'Vozim ovaj! 🐾', kad: () => this.pitaj(d) }); } });
      options.push(zatvori);
      ui.openDialogue({ npc: { name: 'Bob staza', emoji: '🛷' }, questTag: 'BOB', lines: ['U bob stanu jedan, dva ili tri psa. Svi skreću zajedno: kad se složite, bob sluša još bolje!', keyText('Na startu brzo pritišći [Skok] da pogurate bob. U zavoju skreći prema unutra.')], options });
      return true;
    }
    if (d.kind === 'hokej') {
      const u = [...this.utakmice].find(([host, x]) => x.s?.st === 'i' && x.s.t > 8 && g.time - x.primljeno < 4 && this.tu(host) && x.igraci.length < HOKEJ.najvise);
      if (!u) return false;
      const [host, x] = u;
      const broj = [0, 1].map((tim) => x.igraci.filter(([, t]) => t === tim).length);
      const manja = broj[1] < broj[0] ? 1 : 0; // predloži momčad s manje pasa
      const udji = (tim) => ({ label: `Igraj za ${tim ? 'crvene 🔴' : 'plave 🔵'}`, primary: tim === manja, action: () => { ui.closeDialogue(); this.zima.arm('hokej', null, { host, tim }); } });
      ui.openDialogue({ npc: { name: 'Hokej', emoji: '🏒' }, questTag: 'HOKEJ', lines: [`Utakmica je u tijeku: Plavi ${x.s.g[0]} : ${x.s.g[1]} Crveni.`, 'Uključi se! Za koga igraš?'], options: [udji(manja), udji(1 - manja), zatvori] });
      return true;
    }
    return false;
  }
  pozoviPosadu() {
    this.posada = { host: this.ja, i: [this.ja], kraj: this.g.time + CEKANJE, od: this.g.time };
    this.objaviPosadu();
    this.toast('🛷', 'Čekaš posadu', keyText(`Psi na Papuku su dobili poziv. Bob kreće za ${CEKANJE} sekundi ili kad pritisneš [E].`));
  }
  objaviPosadu() {
    this.posalji(`bob:${this.ja}`, { st: 'c', i: this.posada.i, n: String(this.g.playerName || 'pas').slice(0, 24) });
  }
  udjiUBob(host, s) {
    this.posada = { host, i: [...s.i, this.ja], kraj: this.g.time + CEKANJE + 15, od: this.g.time };
    this.posalji(`bobu:${this.ja}`, { h: host, u: 0, g: 0 });
    this.toast('🛷', `U bobu si: ${s.n}`, 'Ostani na startu. Bob kreće kad pilot bude spreman.');
  }
  napustiPosadu() {
    if (!this.posada) return;
    this.posalji(this.posada.host === this.ja ? `bob:${this.ja}` : `bobu:${this.ja}`, null);
    this.posada = null;
  }
  kreniBob() {
    const i = this.posada.i.filter((id) => id === this.ja || this.tu(id));
    this.posada = null;
    this.zima.arm('bob', null, { host: this.ja, posada: i });
  }

  // ------------------------------------------------------------ početak i kraj igre
  arm(r, opt) {
    const g = this.g;
    const k = r.d.kind;
    if (k !== 'bob') this.napustiPosadu();
    if (k === 'bob') {
      r.host = opt?.host || this.ja;
      r.posada = opt?.posada || [this.ja];
      r.bob = noviBob(r.host === this.ja ? mojeVozilo(g.progress, 'bob').id : cistoVozilo('bob', this.bobovi.get(r.host)?.s.m));
      r.ulazi = new Map();
      r.volan = 0;
      r.gurao = 0;
      r.cuo = g.time;
      r.mreza = bobMesh(r.bob.model);
      this.zima.world?.root.add(r.mreza);
      if (r.host === this.ja && r.posada.length > 1) this.objaviBob(r);
    } else if (k === 'daska') {
      const velika = r.d.staza === 'velika';
      const S = this.zima.world?.naVelikojStazi(velika);
      this.povratak = null;
      if (velika) for (const m of [...S.slova, ...S.snjegovici]) m.visible = true;
      r.bodovi = 0;
      r.vd = g.daska.kreni({
        teren: velika ? VELIKA_STAZA : SNOWPARK,
        uSvijet: velika ? uSvijet : undefined,
        naDogadaj: (q) => {
          if (velika && q.tip === 'slovo') S.slova[q.i].visible = false;
          if (velika && q.tip === 'snjegovic') S.snjegovici[q.i].visible = false;
        },
      });
    } else if (k === 'ples') {
      r.nastup = new Nastup(program(r.olimp ? 104729 * (r.n + 1) : Math.floor(Math.random() * 1e9)));
      this.kamera(r, 0.42, 9.5);
      this.zima.ledS.vx = 0;
      this.zima.ledS.vz = 0;
    } else if (k === 'hokej') {
      r.host = opt?.host || this.ja;
      r.tim = opt?.tim || 0;
      Object.assign(r, { ceka: RADNJE.map(() => 0), puni: null, juris: 0, flash: '', flashDo: 0, dog: 0 });
      // svaka momčad počinje na svojoj strani, a naprijed je protivnički gol
      this.zima.teleport(HOKEJ.x + (r.tim ? 8 : -8), HOKEJ.z + (Math.random() - 0.5) * 8, r.tim ? -Math.PI / 2 : Math.PI / 2);
      this.kamera(r, 0.68, 11.5);
      r.igra = new HokejIgra(Math.floor(Math.random() * 1e9));
      r.igraci = [[this.ja, r.tim]];
      r.udarci = new Map();
      r.udarac = 0;
      r.cuo = g.time;
      this.zima.ledS.vx = 0;
      this.zima.ledS.vz = 0;
      this.oprema().g.visible = true;
      if (r.host === this.ja) this.objaviIgrace(r);
      else {
        r.igraci = this.utakmice.get(r.host)?.igraci || r.igraci;
        this.posalji(`hokp:${this.ja}`, { h: r.host, m: r.tim, u: 0 });
      }
    }
  }
  /** Na ledu kamera gleda malo odozgo, da se vide krugovi, pak i suigrači. Poslije se vrati kako je bila. */
  kamera(r, nagib, daljina) {
    const g = this.g;
    r.kamera = { pitch: 0.32, dist: g.dist };
    g.pitch = nagib;
    g.dist = Math.max(g.dist, daljina);
  }
  /** Zove se kad igra stane, svejedno je li gotova ili prekinuta. */
  ocisti(r, gotova) {
    if (r.kamera) {
      this.g.pitch = r.kamera.pitch;
      this.g.dist = r.kamera.dist;
    }
    if (r.mreza) {
      r.mreza.removeFromParent();
      r.mreza.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    this.figura.visible = false;
    if (r.d.kind === 'daska') {
      this.g.daska.ugasi();
      if (r.d.staza === 'velika') this.povratak = { od: this.g.time, gotova, id: r.d.id, olimp: r.olimp };
    }
    if (r.d.kind === 'bob' && r.posada.length > 1) {
      const moj = r.host === this.ja;
      if (moj && gotova) {
        this.posalji(`bob:${this.ja}`, { st: 'f', t: r2(r.bob.t) });
        // rezultat ostane dovoljno dugo da ga čuje cijela posada
        setTimeout(() => !this.posada && !this.zima.run && this.posalji(`bob:${this.ja}`, null), 4000);
      } else this.posalji(moj ? `bob:${this.ja}` : `bobu:${this.ja}`, null);
    }
    if (r.d.kind === 'hokej') {
      if (this.hok) this.hok.g.visible = false;
      for (const k of this.krugovi.values()) k.removeFromParent();
      this.krugovi.clear();
      if (r.host === this.ja) {
        this.posalji(`hokl:${this.ja}`, null);
        if (!gotova) this.posalji(`hok:${this.ja}`, null);
        else setTimeout(() => this.zima.run?.d.kind !== 'hokej' && this.posalji(`hok:${this.ja}`, null), 4000);
      } else this.posalji(`hokp:${this.ja}`, null);
    }
  }
  dispose() {
    this.napustiPosadu();
    this.figura.removeFromParent();
    this.hok?.g.removeFromParent();
    for (const m of [...this.tudjiBob.values(), ...this.krugovi.values()]) m.removeFromParent();
  }
  napustiKraj() {
    this.napustiPosadu();
    this.povratak = null;
    this.zima.world?.naVelikojStazi(false);
    this.bobovi.clear();
    this.utakmice.clear();
  }

  // ------------------------------------------------------------ kretanje
  get vozi() {
    const r = this.zima.run;
    return r?.d.kind === 'bob' && r.phase !== 'done' && this.g.region === 'papuk';
  }
  /** Bob sam postavlja psa. ix: lijevo-desno s palice ili tipki. */
  vodi(dt, ix) {
    const g = this.g;
    const r = this.zima.run;
    const b = r.bob;
    const korak = Math.min(dt, 0.1);
    const pritisak = g.jumpQueued != null && g.time - g.jumpQueued < 0.2;
    g.jumpQueued = null;
    const volan = Math.max(-1, Math.min(1, -(ix || 0)));
    const pilot = r.host === this.ja;
    if (r.phase === 'go') {
      if (pritisak && b.t < BOB_FIZ.zalet && r.gurao < BOB_FIZ.guranja) {
        r.gurao++;
        g.audio?.tone?.(300 + r.gurao * 60, 0.07, 'triangle', 0.1);
        if (pilot) b.v += BOB_FIZ.guranje;
      }
      if (pilot) {
        const ulazi = [volan];
        for (const u of r.ulazi.values()) if (g.time - u.t < 2) ulazi.push(u.u);
        r.volan = skreciZajedno(ulazi);
      } else if (g.time - (r.slao || 0) > 0.15) {
        r.slao = g.time;
        this.posalji(`bobu:${this.ja}`, { h: r.host, u: r2(volan), g: r.gurao });
      }
      r.moj = volan;
      const udarci = b.udarci;
      const brzina = r.brzina || 1;
      let cilj = false;
      // u malim koracima, da bob i pri malo slika u sekundi vozi isto
      const n = Math.max(1, Math.ceil(korak / 0.017));
      for (let i = 0; i < n && !cilj; i++) cilj = korakBoba(b, r.volan, korak / n, brzina);
      if (b.udarci > udarci && g.time - (r.lupio || -9) > 0.4) {
        r.lupio = g.time;
        g.audio?.noise?.(0.15, 0.12, 500);
      }
      if (b.struze && Math.random() < 0.5) g.effects?.burst?.(new THREE.Vector3(g.pos.x, g.pos.y + 0.2, g.pos.z), 0xeaf8ff, 3, 2);
      r.cilj = cilj;
      if (pilot && r.posada.length > 1 && g.time - (r.slao || 0) > 0.15) this.objaviBob(r);
    }
    this.sjedni(r, dt);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
  }
  objaviBob(r) {
    const b = r.bob;
    r.slao = this.g.time;
    this.posalji(`bob:${this.ja}`, { st: 'v', m: b.model, i: r.posada, s: r2(b.s), v: r2(b.v), u: r2(b.u), w: r2(b.w), t: r2(b.t), r: r2(r.volan) });
  }
  sjedni(r, dt) {
    const g = this.g;
    const b = r.bob;
    const mjesta = SJEDALA[r.posada.length] || SJEDALA[3];
    const i = Math.max(0, r.posada.indexOf(this.ja));
    const s0 = b.s + 2;
    bobTocka(s0 + mjesta[i], b.u, P);
    g.pos.set(P.x, P.y + 0.22, P.z);
    g.ry = P.h;
    const cilj = P.h + Math.PI;
    g.yaw += Math.atan2(Math.sin(cilj - g.yaw), Math.cos(cilj - g.yaw)) * Math.min(1, dt * 6);
    bobTocka(s0, b.u, P);
    r.mreza.position.set(P.x, P.y + 0.06, P.z);
    r.mreza.rotation.set(Math.atan(P.nagib), P.h, Math.atan(0.64 * b.u), 'YXZ');
  }
  /** Prije koraka po ledu: hokej puni i ispaljuje udarac, klizanje malo koči u krugu. */
  prijeLeda(r, dt) {
    const g = this.g;
    if (r.d.kind === 'hokej') {
      // Skok je isto što i Pucaj: kratko je slab udarac, držanje ga pojača
      if (g.jumpQueued != null) {
        if (g.time - g.jumpQueued < 0.2 && !r.puni) this.puniUdarac(r, 'skok');
        g.jumpQueued = null;
      }
      if (r.puni && ((r.puni.cime === 'skok' && !g.keys.has('Space')) || g.time - r.puni.od > PUNI + 0.6)) this.pucaj(r);
      return;
    }
    // dok igrač slaže niz u krugu, pas mirnije klizi, da ne izleti s leda
    if (r.nastup?.u) {
      const k = Math.exp(-1.3 * dt);
      this.zima.ledS.vx *= k;
      this.zima.ledS.vz *= k;
    }
  }
  /** Klizanje i hokej ovise o igraču, a ne o opremi: jako brz pas ima samo malu prednost. */
  brzinaLeda(r, brzina) {
    if (r?.d.kind === 'ples') return Math.min(brzina, 1.2);
    if (r?.d.kind !== 'hokej') return brzina;
    return Math.min(brzina, HOKEJ.brzina) * (r.igra.ima === this.ja ? HOKEJ.nosi : 1) * (r.juris > this.g.time ? HOKEJ.juris : 1);
  }

  // ------------------------------------------------------------ tipke 1–5
  /** Što piše na pet gumba: { icon, ime, sek, udio (čekanje), sad (svijetli), ne, puni (snaga udarca) }. */
  tipke(r) {
    const t = this.g.time;
    if (r.d.kind === 'ples') return POTEZI.map((p, i) => ({ icon: p.icon, ime: p.ime, sek: 0, udio: 0, sad: r.nastup.treba === i, ne: false, puni: 0 }));
    const h = r.igra;
    const mojPak = h.ima === this.ja;
    const mogu = !mojPak && this.mozeUzeti(r);
    return RADNJE.map((a, i) => {
      const sek = Math.max(0, r.ceka[i] - t);
      const treba = i === 0 ? !mojPak : i === 1 || i === 3 ? mojPak : true;
      const sad = i === 0 ? mogu : i === 2 ? mojPak && Math.abs(HOKEJ.gol[1 - r.tim] - this.g.pos.x) < 17 : false;
      return { icon: a.icon, ime: a.ime, sek: a.ceka > 1 ? sek : 0, udio: a.ceka > 1 ? sek / a.ceka : 0, sad, ne: !treba, puni: i === 2 && r.puni ? this.snaga(r) : 0 };
    });
  }
  mozeUzeti(r) {
    const h = r.igra;
    const { x, z } = this.g.pos;
    if (h.ima == null) return Math.hypot(h.pak.x - x, h.pak.z - z) < HOKEJ.uzmi;
    if (h.ima[0] === 'v' && h.ima.length === 2) return false;
    const tim = r.igraci.find(([id]) => id === h.ima)?.[1] ?? h.botovi.find((b) => b.id === h.ima)?.tim;
    return tim === 1 - r.tim && Math.hypot(h.pak.x - x, h.pak.z - z) < HOKEJ.oduzmi;
  }
  tipka(r, i) {
    if (r.d.kind === 'ples') return this.plesi(r, i);
    if (i === 2) return this.puniUdarac(r, 'tipka');
    if (r.ceka[i] > this.g.time) return;
    this.radnja(r, i);
  }
  tipkaGore(r, i) {
    if (r.d.kind === 'hokej' && i === 2 && r.puni?.cime === 'tipka') this.pucaj(r);
  }
  /** Pas izvede kretnju; vide je i drugi psi. */
  izvediPokret(id) {
    this.kretnja = { id, od: this.g.time, do: this.g.time + (POKRET_BY_ID[id].traje || 1) };
  }
  potez(r) {
    void r;
    return this.kretnja && this.g.time < this.kretnja.do ? this.kretnja.id : null;
  }

  // ------------------------------------------------------------ hokej: radnje
  snaga(r) {
    return r.puni ? Math.min(1, (this.g.time - r.puni.od) / PUNI) : 0;
  }
  puniUdarac(r, cime) {
    if (r.puni || r.ceka[2] > this.g.time) return;
    r.puni = { od: this.g.time, cime };
  }
  pucaj(r) {
    const snaga = this.snaga(r);
    r.puni = null;
    this.radnja(r, 2, snaga);
  }
  radnja(r, i, snaga = 0) {
    const g = this.g;
    const a = RADNJE[i];
    const S = this.zima.ledS;
    const mojPak = r.igra.ima === this.ja;
    if ((i === 1 || i === 3) && !mojPak) {
      this.javi(r, 'Prvo uzmi pak!');
      g.moci?.zatresi(i);
      return;
    }
    if (i === 0 && mojPak) return;
    r.ceka[i] = g.time + a.ceka;
    if (i === 0) this.izvediPokret('leduzmi');
    if (i === 1 || i === 2) this.izvediPokret('ledpuc');
    if (i === 3) {
      // skok u stranu: kamo vuče palica, a bez nje na onu stranu gdje ima više leda
      this.izvediPokret('ledfinta');
      const bx = Math.cos(g.ry);
      const bz = -Math.sin(g.ry);
      const m = g.moveDir;
      const strana = m && Math.abs(m.x * bx + m.z * bz) > 0.2 ? Math.sign(m.x * bx + m.z * bz) : Math.sign((HOKEJ.x - g.pos.x) * bx + (HOKEJ.z - g.pos.z) * bz) || 1;
      S.vx += bx * strana * 6;
      S.vz += bz * strana * 6;
      g.audio?.noise?.(0.18, 0.1, 2600);
    }
    if (i === 4) {
      r.juris = g.time + JURIS;
      S.vx += Math.sin(g.ry) * 4;
      S.vz += Math.cos(g.ry) * 4;
      g.audio?.noise?.(0.3, 0.12, 1500);
      g.effects?.burst?.(new THREE.Vector3(g.pos.x, 0.2, g.pos.z), 0xeaf8ff, 14, 3);
      return; // juriš je samo moja brzina, domaćin ga vidi po kretanju
    }
    if (r.host === this.ja) {
      const p = r.igra.psi.find((x) => x.id === this.ja);
      if (p) this.izvedi(r, Object.assign(p, { x: g.pos.x, z: g.pos.z }), a.id, g.ry, snaga);
      return;
    }
    r.udarac++;
    this.posalji(`hokp:${this.ja}`, { h: r.host, m: r.tim, u: r.udarac, a: a.id, r: r2(g.ry), p: r2(snaga) });
  }
  /** Domaćin izvede radnju, svoju ili tuđu. */
  izvedi(r, p, sto, ry, snaga) {
    const h = r.igra;
    if (sto === 'uzmi') h.uzmi(p);
    else if (sto === 'dodaj') h.dodaj(p, ry);
    else if (sto === 'puc') h.puc(p, ry, snaga);
    else if (sto === 'finta') h.finta(p);
  }
  javi(r, tekst) {
    r.flash = tekst;
    r.flashDo = this.g.time + 1.5;
  }
  /** Zvuk i kratka poruka za ono što se dogodilo s pakom. */
  dogadaj(r, k, id) {
    const A = this.g.audio;
    const ja = id === this.ja;
    if (k === 'puc') {
      A?.noise?.(0.09, 0.2, 1700);
      if (ja) this.g.effects?.burst?.(new THREE.Vector3(r.igra.pak.x, 0.25, r.igra.pak.z), 0xffffff, 12, 4);
    } else if (k === 'dodao') A?.noise?.(0.06, 0.12, 2300);
    else if (k === 'obrana') {
      A?.noise?.(0.12, 0.18, 700);
      this.javi(r, id === `v${r.tim}` ? 'Naš vratar brani!' : 'Vratar je obranio!');
      const x = HOKEJ.gol[Number(id?.[1]) || 0];
      this.g.effects?.burst?.(new THREE.Vector3(x, 0.8, r.igra.pak.z), 0xeaf8ff, 12, 3);
    } else if (k === 'oduzeo') {
      A?.noise?.(0.08, 0.16, 1200);
      if (ja) {
        A?.tone?.(760, 0.1, 'triangle', 0.12);
        this.javi(r, '{Oduzeo|Oduzela} si pak!');
      } else if (r.imao) this.javi(r, 'Oduzeli su ti pak!');
    } else if (k === 'uzeo' && ja) {
      A?.tone?.(620, 0.07, 'triangle', 0.09);
      this.javi(r, 'Pak je tvoj!');
    }
    r.imao = r.igra.ima === this.ja;
  }

  // ------------------------------------------------------------ umjetničko klizanje: potezi
  plesi(r, i) {
    const g = this.g;
    if (!g.grounded) return;
    const o = r.nastup.pritisni(i);
    r.bodovi = r.nastup.bodovi;
    const V = new THREE.Vector3(g.pos.x, g.pos.y + 0.6, g.pos.z);
    if (o.vrsta === 'krivo') {
      g.audio?.error?.();
      g.moci?.zatresi(i);
      return;
    }
    this.izvediPokret(POTEZI[i].pokret);
    g.audio?.tone?.(440 * 2 ** ([0, 2, 4, 7, 9][i] / 12), 0.22, 'sine', 0.13);
    g.effects?.burst?.(V, [0x8fd3ff, 0xff7ab3, 0xffd84a, 0x8dff9a, 0xffffff][i], o.vrsta === 'slobodno' ? 5 : 12, 3);
    if (o.vrsta === 'stil') r.stilDo = g.time + 1.2;
    if (o.vrsta === 'gotovo') this.krajFigure(r, o.f, o.b, o.publika);
  }
  krajFigure(r, f, b, publika) {
    const g = this.g;
    const n = r.nastup;
    r.bodovi = n.bodovi;
    if (b) {
      [523, 659, 784].forEach((q, k) => g.audio?.tone?.(q, 0.2, 'triangle', 0.12, 0.08 * k));
      g.effects?.ring?.(new THREE.Vector3(g.pos.x, 0.12, g.pos.z), 0xff7ab3, 3.2, 0.7);
      if (b === 10) g.effects?.confetti?.(new THREE.Vector3(g.pos.x, 1.4, g.pos.z));
    } else g.audio?.error?.();
    const dalje = n.f ? `Sljedeće: ${n.f.ime}.` : 'Naklon publici!';
    this.toast(b ? '⛸️' : '❄️', b ? `${f.ime}: ${b}/10` : `${f.ime}: propušteno`, publika ? `Publika plješće: +1 bod. ${dalje}` : dalje);
    if (n.f) return;
    g.ui.addChat({ sys: true, text: `⛸️ Suci: ${suci(r.bodovi).map((x) => x.toFixed(1).replace('.', ZAREZ)).join(' · ')}` });
    r.kraj = g.time + 1; // zadnji potez se još odigra
  }

  // ------------------------------------------------------------ otkucaj igre
  tick(r, dt) {
    const k = r.d.kind;
    if (k === 'bob') this.tickBob(r);
    else if (k === 'daska') this.tickDaska(r);
    else if (k === 'ples') this.tickPles(r, dt);
    else this.tickHokej(r, dt);
  }
  tickBob(r) {
    if (r.host === this.ja) {
      if (r.cilj) this.zima.finish(r, r.bob.t);
    } else if (this.g.time - r.cuo > 5) this.zima.stopRun(true, 'Veza s pilotom je pukla.');
  }
  tickDaska(r) {
    const v = r.vd;
    this.g.daska.stoji = false;
    r.bodovi = v.b.ukupno;
    // tko cilj prijeđe u zraku, još doskoči i dobije bodove za taj let
    if (v.z >= this.ciljDaske(r) && v.na !== 'zrak') this.zima.finish(r, v.zavrsi());
  }
  ciljDaske(r) {
    return r.d.staza === 'velika' ? STAZA.cilj : PARK.zCilj;
  }
  /** Nakon velike staze: još jednom ili natrag u dolinu. Na cilju se ne može zapeti. */
  poslijeStaze() {
    const g = this.g;
    const p = this.povratak;
    if (!p || this.zima.run || g.traveling) return;
    const proslo = g.time - p.od;
    if (p.gotova && !p.olimp && !p.pitao) {
      if (proslo < 2 || g.ui.modalOpen || g.ui.dialogueOpen) return;
      p.pitao = true;
      const d = ZIMSKI_SPORTOVI[p.id];
      g.ui.openDialogue({
        npc: { name: d.name, emoji: d.icon }, questTag: 'CILJ', lines: ['Kakav spust! Motorne sanjke već čekaju. Kamo sada?'],
        options: [
          { label: 'Još jednom! 🏂', primary: true, action: () => {
            g.ui.closeDialogue();
            this.zima.arm(p.id);
          } },
          { label: 'Natrag u dolinu 🛷', action: () => g.ui.closeDialogue() },
        ],
      });
      return;
    }
    if (g.ui.dialogueOpen || proslo < (p.gotova ? 3 : 0.1)) return;
    this.povratak = null;
    this.zima.world?.naVelikojStazi(false);
    const s = startSporta(ZIMSKI_SPORTOVI[p.id]);
    this.zima.teleport(s.x, s.z, s.ry);
  }
  tickPles(r, dt) {
    const g = this.g;
    const n = r.nastup;
    if (r.kraj) {
      if (g.time >= r.kraj) this.zima.finish(r, n.bodovi);
      return;
    }
    const prije = n.u;
    const propala = n.korak(dt, g.pos.x, g.pos.z);
    if (propala) this.krajFigure(r, propala, 0, 0);
    if (n.u && !prije) {
      g.audio?.tone?.(880, 0.1, 'sine', 0.1);
      g.moci?.osvjeziTraku();
    }
    const f = n.f;
    const F = this.figura;
    F.visible = !!f;
    if (!f) return;
    F.position.set(f.x, 0, f.z);
    F.userData.postavi(n.u ? POTEZI[n.treba].icon : String(n.fi + 1));
    F.userData.krug.material.color.setHex(n.ft <= f.idealno ? 0x1fa34a : n.ft <= f.idealno + 3 ? 0xe08a00 : 0xd0302a);
    F.userData.krug.scale.setScalar(1 + (n.u ? Math.sin(g.time * 9) * 0.04 : 0));
  }
  objaviIgrace(r) {
    this.posalji(`hokl:${this.ja}`, { i: r.igraci, n: String(this.g.playerName || 'pas').slice(0, 24) });
  }
  tickHokej(r, dt) {
    const g = this.g;
    const h = r.igra;
    if (r.host !== this.ja) {
      if (g.time - r.cuo > 5) return this.preuzmi(r);
      // do sljedeće poruke pak klizi dalje sam
      h.t = Math.max(0, h.t - dt);
      h.pak.x = Math.max(LED.x1 + 0.4, Math.min(LED.x2 - 0.4, h.pak.x + h.pak.vx * dt));
      h.pak.z = Math.max(LED.z1 + 0.4, Math.min(LED.z2 - 0.4, h.pak.z + h.pak.vz * dt));
    } else {
      const ostali = r.igraci.filter(([id]) => id === this.ja || this.tu(id));
      if (ostali.length !== r.igraci.length) {
        r.igraci = ostali;
        this.objaviIgrace(r);
      }
      const psi = [];
      for (const [id, tim] of r.igraci) {
        if (id === this.ja) {
          psi.push({ id, tim, x: g.pos.x, z: g.pos.z, vx: this.zima.ledS.vx, vz: this.zima.ledS.vz, ry: g.ry });
          continue;
        }
        const p = this.tu(id);
        const { x, z } = p.mesh.position;
        const q = (p.hokV ||= { x, z, vx: 0, vz: 0 });
        const m = Math.min(1, dt * 8);
        q.vx += ((x - q.x) / Math.max(dt, 0.001) - q.vx) * m;
        q.vz += ((z - q.z) / Math.max(dt, 0.001) - q.vz) * m;
        q.x = x;
        q.z = z;
        psi.push({ id, tim, x, z, vx: Math.max(-12, Math.min(12, q.vx)), vz: Math.max(-12, Math.min(12, q.vz)), ry: p.ry ?? p.mesh.rotation.y });
      }
      const n = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < n; i++) {
        const tko = h.korak(dt / n, psi);
        if (tko != null) this.gol(r, tko, h.gol);
      }
      if (h.zadnji && h.zadnji.n !== r.dog) {
        r.dog = h.zadnji.n;
        this.dogadaj(r, h.zadnji.k, h.zadnji.id);
        if (r.igraci.length > 1) r.slao = -9; // drugi za to moraju čuti odmah
      }
      if (h.t <= 0 || (r.igraci.length > 1 && g.time - (r.slao || 0) > 0.12)) {
        r.slao = g.time;
        if (r.igraci.length > 1 || h.t <= 0) this.objaviUtakmicu(r, h.t <= 0 ? 'f' : 'i');
      } else if (g.time - (r.slao || 0) > 1.5) {
        // dok igra jedan pas, ostali na Papuku trebaju samo znati da utakmica traje
        r.slao = g.time;
        this.objaviUtakmicu(r, 'i');
      }
    }
    this.crtajHokej(r, dt);
    if (h.t <= 0 && r.host === this.ja) this.krajUtakmice(r);
  }
  objaviUtakmicu(r, st) {
    const h = r.igra;
    const k = h.pak;
    this.posalji(`hok:${this.ja}`, { st, t: r2(h.t), k: [r2(k.x), r2(k.z), r2(k.vx), r2(k.vz)], g: h.gol, v: h.vratar.map(r2), b: h.botovi.map((b) => [b.tim, r1(b.x), r1(b.z)]), o: this.uBroj(r, h.ima), ...(h.zadnji ? { e: [h.zadnji.n, h.zadnji.k, this.uBroj(r, h.zadnji.id)] } : {}) });
  }
  gol(r, tim, gol) {
    const g = this.g;
    const moj = tim === r.tim;
    if (moj) {
      g.audio?.success?.();
      g.effects?.confetti?.(new THREE.Vector3(HOKEJ.gol[1 - tim], 1.5, HOKEJ.z));
    } else g.audio?.error?.();
    this.toast('🏒', moj ? 'GOOOL!' : `Gol za ${tim ? 'crvene' : 'plave'}`, `Plavi ${gol[0]} : ${gol[1]} Crveni`);
  }
  krajUtakmice(r) {
    if (this.zima.run !== r) return;
    const [a, b] = r.igra.gol;
    const moj = r.igra.gol[r.tim];
    const tudi = r.igra.gol[1 - r.tim];
    this.g.ui.addChat({ sys: true, text: `🏒 Kraj utakmice: Plavi ${a} : ${b} Crveni. ${moj > tudi ? 'Pobjeda tvoje momčadi!' : moj === tudi ? 'Neriješeno!' : 'Drugi put će ići bolje!'}` });
    this.zima.finish(r, moj);
  }
  oprema() {
    if (this.hok) return this.hok;
    this.hok = hokejOprema((tim) => {
      const p = createDog(tim ? 'rexe' : 'balto', { name: null });
      p.add(krugTima(tim));
      return p;
    });
    this.zima.world?.root.add(this.hok.g);
    return this.hok;
  }
  /** Mreža psa koji nosi pak (ja, drugi igrač, bot ili vratar). */
  mrezaNosaca(r) {
    const id = r.igra.ima;
    if (id == null) return null;
    if (id === this.ja) return this.g.dog;
    if (id[0] === 'v' && id.length === 2) return this.hok.vratari[Number(id[1])] || null;
    return this.tu(id)?.mesh || r.igra.botovi.find((b) => b.id === id)?.mesh || null;
  }
  crtajHokej(r, dt) {
    const g = this.g;
    const h = r.igra;
    const O = this.oprema();
    const meko = Math.min(1, dt * 14);
    // botovi: psi se slože tek kad zatrebaju, po boji momčadi
    const uzeti = [0, 0];
    for (const b of h.botovi) {
      const p = O.bot(b.tim, uzeti[b.tim]++);
      b.mesh = p;
      const nov = !p.visible;
      p.visible = true;
      const dx = b.x - p.position.x;
      const dz = b.z - p.position.z;
      const v = Math.hypot(dx, dz);
      if (v > 0.004) p.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - p.rotation.y), Math.cos(Math.atan2(dx, dz) - p.rotation.y)) * Math.min(1, dt * 9);
      const k = nov || v > 4 ? 1 : meko;
      p.position.set(p.position.x + dx * k, 0.05, p.position.z + dz * k);
      p.userData.update?.(dt, { moving: v > 0.02, running: true, speed: 5 });
    }
    O.sakrij(uzeti);
    O.vratari.forEach((p, tim) => {
      const z = h.vratar[tim];
      const pz = p.position.z || z;
      const v = (z - pz) / Math.max(dt, 0.001);
      p.position.set(HOKEJ.gol[tim] + (tim ? -0.8 : 0.8), 0.05, pz + (z - pz) * (r.host === this.ja ? 1 : meko));
      p.rotation.y = tim ? -Math.PI / 2 : Math.PI / 2;
      // na jak puc se baci u stranu
      p.userData.nagib = (p.userData.nagib || 0) + (Math.max(-1, Math.min(1, v / 4)) * (Math.abs(v) > 3 ? 1 : 0) - (p.userData.nagib || 0)) * Math.min(1, dt * 9);
      p.rotation.z = p.userData.nagib * (tim ? -0.9 : 0.9);
      p.position.y += Math.abs(p.userData.nagib) * 0.45;
      p.userData.update?.(dt, { moving: Math.abs(v) > 0.3, running: false, speed: 2 });
    });
    // pak: nosaču je uvijek točno ispred njuške, slobodan klizi
    const n = this.mrezaNosaca(r);
    let { x, z } = h.pak;
    if (n) {
      const kut = n === g.dog ? g.ry : n.rotation.y;
      x = Math.max(LED.x1 + 0.4, Math.min(LED.x2 - 0.4, n.position.x + Math.sin(kut) * HOKEJ.ispred));
      z = Math.max(LED.z1 + 0.4, Math.min(LED.z2 - 0.4, n.position.z + Math.cos(kut) * HOKEJ.ispred));
    }
    const kp = n ? Math.min(1, dt * 22) : r.host === this.ja ? 1 : Math.min(1, dt * 18);
    O.pak.position.x += (x - O.pak.position.x) * kp;
    O.pak.position.z += (z - O.pak.position.z) * kp;
    const tim = h.ima == null ? -1 : h.ima[0] === 'v' && h.ima.length === 2 ? Number(h.ima[1]) : r.igraci.find(([id]) => id === h.ima)?.[1] ?? h.botovi.find((b) => b.id === h.ima)?.tim ?? -1;
    O.pak.userData.sjaj.material.color.setHex(tim < 0 ? 0xffc83d : TIMOVI[tim].boja);
    O.pak.userData.sjaj.scale.setScalar(tim < 0 ? 1.15 + Math.sin(g.time * 7) * 0.15 : 1);
    // krug i palica u boji momčadi za svakog igrača
    const vidjeni = new Set();
    for (const [id, t] of r.igraci) {
      const m = id === this.ja ? g.dog : this.tu(id)?.mesh;
      if (!m) continue;
      const kljuc = `${id}:${t}`;
      vidjeni.add(kljuc);
      let k = this.krugovi.get(kljuc);
      if (!k) this.krugovi.set(kljuc, (k = krugTima(t)));
      if (k.parent !== m) m.add(k);
    }
    for (const [kljuc, k] of this.krugovi) if (!vidjeni.has(kljuc)) {
      k.removeFromParent();
      this.krugovi.delete(kljuc);
    }
  }

  /** Svaku sliku, i kad pas ne igra: čekanje posade te tuđi bobovi i daske. */
  update(dt) {
    const g = this.g;
    const c = this.posada;
    if (c) {
      const s = startSporta(ZIMSKI_SPORTOVI.bob);
      if (g.region !== 'papuk' || Math.hypot(g.pos.x - s.x, g.pos.z - s.z) > 14) {
        this.napustiPosadu();
        this.toast('🛷', '{Izašao|Izašla} si iz boba', 'Vrati se na start kad budeš {spreman|spremna}.');
      } else if (c.host === this.ja) {
        if (g.time >= c.kraj) this.kreniBob();
      } else if (g.time >= c.kraj || (g.time - c.od > 3 && !this.tu(c.host))) this.napustiPosadu();
    }
    const r = this.zima.run;
    // posada u mojem bobu sjedi točno na svojim mjestima, bez kašnjenja mreže
    if (r?.d.kind === 'bob' && r.posada.length > 1) {
      const mjesta = SJEDALA[r.posada.length] || SJEDALA[3];
      r.posada.forEach((id, i) => {
        const p = id !== this.ja && this.tu(id);
        if (!p?.mesh) return;
        bobTocka(r.bob.s + 2 + mjesta[i], r.bob.u, P);
        p.mesh.position.set(P.x, P.y + 0.22, P.z);
        p.mesh.rotation.y = P.h;
      });
    }
    for (const [host, b] of this.bobovi) {
      const p = this.tu(host);
      const vidi = b.s.st === 'v' && p?.mesh && r?.host !== host && g.time - b.primljeno < 8;
      this.tudji(this.tudjiBob, host, vidi, () => bobMesh(b.s.m), p, (m) => {
        m.position.copy(p.mesh.position);
        m.position.y -= 0.16;
        m.rotation.y = p.mesh.rotation.y;
      });
    }
    for (const [host] of this.tudjiBob) if (!this.bobovi.has(host)) this.tudji(this.tudjiBob, host, false);
    if (g.region !== 'papuk') return;
    this.poslijeStaze();
  }
  tudji(mapa, id, vidi, napravi, p, postavi) {
    let m = mapa.get(id);
    if (!vidi) {
      if (m) {
        m.removeFromParent();
        mapa.delete(id);
      }
      return;
    }
    if (!m) {
      m = napravi();
      this.zima.world?.root.add(m);
      mapa.set(id, m);
    }
    postavi(m);
  }

  // ------------------------------------------------------------ što piše na ekranu
  tocka(r) {
    const k = r.d.kind;
    if (k === 'bob') return bobTocka(bobStaza().duljina);
    if (k === 'daska') return r.d.staza === 'velika' ? uSvijet(0, STAZA.cilj, 0, {}) : { x: PARK.x, z: PARK.zCilj };
    if (k === 'ples') return r.nastup.f;
    // tko nosi pak gleda protivnički gol, ostali pak
    return r.igra.ima === this.ja ? { x: HOKEJ.gol[1 - r.tim], z: HOKEJ.z } : r.igra.pak;
  }
  brojka(r) {
    const k = r.d.kind;
    if (k === 'hokej') return `${r.igra.gol[0]} : ${r.igra.gol[1]}`;
    return `${tisuce(r.bodovi || 0)} bod.`;
  }
  stanje(r) {
    const k = r.d.kind;
    if (k === 'bob') {
      if (r.bob.t < BOB_FIZ.zalet) return keyText('guraj! brzo pritišći [Skok]');
      const strelica = (u) => (u > 0.3 ? '⬅' : u < -0.3 ? '➡' : '•');
      const svi = r.posada.length > 1 ? ` · zajedno ${strelica(r.volan)}` : '';
      return `${Math.round(r.bob.v * 3.6)} km/h · ${Math.round((r.bob.s / bobStaza().duljina) * 100)} %${svi}`;
    }
    if (k === 'daska') return `još ${Math.max(0, Math.round(this.ciljDaske(r) - r.vd.z))} m`;
    if (k === 'ples') {
      const n = r.nastup;
      if (!n.f) return 'Naklon!';
      return `${n.fi + 1}/${n.figure.length} · ${n.f.ime}${r.stilDo > this.g.time ? ' · stil +1' : ''}`;
    }
    const kratko = r.flashDo > this.g.time ? this.g.ui.rod(r.flash) : TIMOVI[r.tim].ime;
    return `još ${Math.ceil(r.igra.t)} s · ${kratko}`;
  }
  /** Dodatni red ispod štoperice: niz poteza u klizanju, snaga udarca u hokeju. */
  dodatak(r) {
    if (r.d.kind === 'ples') {
      const n = r.nastup;
      if (!n.f) return '';
      const pad = nacinIgre(this.g.platform) === 'pad';
      return `<div class="ledNiz${n.u ? ' sad' : ''}">${n.f.niz.map((p, i) => `<i class="${i < n.ki ? 'ok' : n.u && i === n.ki ? 'na' : ''}">${POTEZI[p].icon}<u>${pad ? PAD_BROJEVI.led[p] : znakPoteza('z_ples', p + 1)}</u></i>`).join('')}</div>`;
    }
    if (r.d.kind === 'hokej' && r.puni) {
      const q = Math.round(this.snaga(r) * 20) * 5;
      return `<div class="ledSnaga${q > HOKEJ.presnazno * 100 ? ' puno' : ''}"><i style="width:${q}%"></i></div>`;
    }
    return '';
  }
  korakZaPratnju(r) {
    const k = r.d.kind;
    if (k === 'bob') return `Bob staza ${Math.round((r.bob.s / bobStaza().duljina) * 100)} % · skreći prema unutrašnjosti zavoja`;
    if (k === 'daska') return 'Spajaj trikove u kombinaciju i dočekaj se ravno.';
    if (k === 'ples') return !r.nastup.f ? 'Naklon!' : r.nastup.u ? 'Pritisni gumb koji svijetli!' : 'Dokliži do kruga. Slobodan potez na putu nosi bod za stil.';
    const h = r.igra;
    if (h.ima === this.ja) return r.tim ? 'Kreni prema plavom golu i drži Pucaj. Ciljaj ugao!' : 'Kreni prema crvenom golu i drži Pucaj. Ciljaj ugao!';
    if (h.ima == null) return 'Pak je slobodan! Dođi do njega ili pritisni Uzmi.';
    return this.momcadNosaca(r) === r.tim ? 'Tvoja momčad ima pak. Otvori se za dodavanje!' : 'Priđi psu s pakom i pritisni Uzmi.';
  }
  momcadNosaca(r) {
    const id = r.igra.ima;
    if (id?.[0] === 'v' && id.length === 2) return Number(id[1]);
    return r.igraci.find(([x]) => x === id)?.[1] ?? r.igra.botovi.find((b) => b.id === id)?.tim ?? -1;
  }
  napredak(r) {
    const k = r.d.kind;
    if (k === 'bob') return r.bob.s / bobStaza().duljina;
    if (k === 'daska') return Math.min(1, r.vd.z > 0 ? r.vd.z / this.ciljDaske(r) : 0.5);
    if (k === 'ples') return r.nastup.fi / r.nastup.figure.length;
    return 1 - r.igra.t / HOKEJ.trajanje;
  }
  poruka(d) {
    if (d.kind === 'bob') return keyText('Guraj! Brzo pritišći [Skok], pa skreći prema unutra.');
    if (d.kind === 'daska') return keyText(nacinIgre(this.g.platform) === 'tipke' ? 'Na rubu rampe pritisni [Skok], a u zraku J, K ili klik za trikove!' : 'Na rubu rampe pritisni [Skok], a u zraku gumbe za trikove!');
    if (d.kind === 'ples') return 'Kliži u krug pa pritišći gumbe koji svijetle!';
    return 'Uzmi pak, dodaj suigraču i drži Pucaj za jak udarac!';
  }
  savjet(d) {
    if (d.kind === 'bob') return 'U svakom zavoju skreći prema unutra, da bob ne struže uz rub.';
    if (d.kind === 'daska') return 'Spoji više različitih trikova prije doskoka, a nakon doskoka pritisni Balans i nastavi niz.';
    if (d.kind === 'ples') return 'Dok je krug zelen, figura nosi svih deset bodova. Tri čiste figure zaredom donose pljesak.';
    return 'Vratar brani sredinu. Priđi bliže i ciljaj u ugao gola.';
  }
}
