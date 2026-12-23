// Nove zimske igre na Papuku u igri: bob za 1 do 3 psa, snowboard, umjetničko klizanje i hokej.
// Zima (zima.js) vodi start, vrijeme i medalje, a ovdje je ono što je u svakoj igri posebno.
// Zajednička vožnja i utakmica idu istim putem kao Zimske igre (poruke "obj" u kraju papuk):
//  • bob:ID  stanje boba (šalje pilot)          bobu:ID  volan i guranje jednog člana posade
//  • hok:ID  pak i rezultat (šalje domaćin)     hokl:ID  popis igrača     hokp:ID  prijava i udarac
import * as THREE from 'three';
import { bobStaza, bobTocka } from './bob-staza.js';
import { PARK, LED, uParku } from './papuk-teren.js';
import { startSporta, ZIMSKI_SPORTOVI } from './papuk-sadrzaj.js';
import { korakSanjki } from './zima-fizika.js';
import {
  BOB_FIZ, noviBob, korakBoba, skreciZajedno, DASKA, okretUZraku, ocijeniTrik, bodoviVremena,
  PLES, FIGURE, program, ocjenaFigure, suci, HOKEJ, TIMOVI, HokejIgra,
} from './zima-nove.js';
import { bobMesh, daskaMesh, hokejOprema, krugTima, figuraMesh } from './zima-nove-svijet.js';
import { createDog } from './models.js';
import { keyText } from './ui.js';
import { ZAREZ } from './jezik.js';

export const NOVE_VRSTE = new Set(['bob', 'daska', 'ples', 'hokej']);
const cist = (id) => String(id ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja';
const r2 = (n) => Math.round(n * 100) / 100;
const SJEDALA = { 1: [0.3], 2: [0.9, -0.7], 3: [1.2, 0, -1.2] };
const CEKANJE = 25; // koliko sekundi bob čeka posadu
const P = {};

export class NoveIgre {
  constructor(zima) {
    this.zima = zima;
    this.g = zima.game;
    this.posada = null; // čekanje na startu boba: { host, i: [id], ime, kraj }
    this.bobovi = new Map(); // tuđi bobovi: host → { s, primljeno }
    this.utakmice = new Map(); // tuđe utakmice: host → { s, igraci, primljeno }
    this.tudjiBob = new Map(); // host → mreža boba koju vide ostali
    this.daske = new Map();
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
    if (vrsta === 'bob') this.primiBob(host, s, t, m.staro);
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
      if (moja) this.zima.stopRun(true, 'Domaćin je napustio utakmicu.');
      return;
    }
    const nova = !this.utakmice.has(host);
    const u = this.utakmice.get(host) || { s: null, igraci: [], primljeno: 0 };
    this.utakmice.set(host, u);
    if (vrsta === 'hokl') {
      u.igraci = Array.isArray(s.i) ? s.i : [];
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
    h.botovi = (s.b || []).map(([tim, x, z]) => ({ tim, x, z }));
    if (s.st === 'f') this.krajUtakmice(r);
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
      r.igraci.push([id, s.m ? 1 : 0]);
      r.udarci.set(id, s.u || 0);
      this.objaviIgrace(r);
      return;
    }
    if ((s.u || 0) > (r.udarci.get(id) || 0)) {
      r.udarci.set(id, s.u);
      const p = this.tu(id);
      if (p) r.igra.udari({ x: p.mesh.position.x, z: p.mesh.position.z, tim: r.igraci[i][1] }, Number(s.r) || 0);
    }
    void t;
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
      options.push(zatvori);
      ui.openDialogue({ npc: { name: 'Bob staza', emoji: '🛷' }, questTag: 'BOB', lines: ['U bob stanu jedan, dva ili tri psa. Svi skreću zajedno: kad se složite, bob sluša još bolje!', keyText('Na startu brzo pritišći [Skok] da pogurate bob. U zavoju skreći prema unutra.')], options });
      return true;
    }
    if (d.kind === 'hokej') {
      const u = [...this.utakmice].find(([host, x]) => x.s?.st === 'i' && x.s.t > 8 && g.time - x.primljeno < 4 && this.tu(host) && x.igraci.length < HOKEJ.najvise);
      if (!u) return false;
      const [host, x] = u;
      const udji = (tim) => ({ label: `Igraj za ${tim ? 'crvene 🔴' : 'plave 🔵'}`, primary: !tim, action: () => { ui.closeDialogue(); this.zima.arm('hokej', null, { host, tim }); } });
      ui.openDialogue({ npc: { name: 'Hokej', emoji: '🏒' }, questTag: 'HOKEJ', lines: [`Utakmica je u tijeku: Plavi ${x.s.g[0]} : ${x.s.g[1]} Crveni.`, 'Uključi se! Za koga igraš?'], options: [udji(0), udji(1), zatvori] });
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
      r.bob = noviBob();
      r.ulazi = new Map();
      r.volan = 0;
      r.gurao = 0;
      r.cuo = g.time;
      r.mreza = bobMesh();
      this.zima.world?.root.add(r.mreza);
      if (r.host === this.ja && r.posada.length > 1) this.objaviBob(r);
    } else if (k === 'daska') {
      Object.assign(r, { s: { v: 0, h: 0 }, bodovi: 0, trikovi: [], si: 0, leti: false, kut: 0, hvat: 0 });
      r.mreza = daskaMesh();
      r.mreza.scale.setScalar(1 / Math.max(0.6, g.dog.scale?.x || 1));
      g.dog.add(r.mreza);
    } else if (k === 'ples') {
      Object.assign(r, { figure: program(r.olimp ? 104729 * (r.n + 1) : Math.floor(Math.random() * 1e9)), fi: 0, ft: 0, bodovi: 0, mirno: 0, vrti: 0 });
      this.zima.ledS.vx = 0;
      this.zima.ledS.vz = 0;
    } else if (k === 'hokej') {
      r.host = opt?.host || this.ja;
      r.tim = opt?.tim || 0;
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
  /** Zove se kad igra stane, svejedno je li gotova ili prekinuta. */
  ocisti(r, gotova) {
    if (r.mreza) {
      r.mreza.removeFromParent();
      r.mreza.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    this.figura.visible = false;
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
    for (const m of [...this.tudjiBob.values(), ...this.daske.values(), ...this.krugovi.values()]) m.removeFromParent();
  }
  napustiKraj() {
    this.napustiPosadu();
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
    this.posalji(`bob:${this.ja}`, { st: 'v', i: r.posada, s: r2(b.s), v: r2(b.v), u: r2(b.u), w: r2(b.w), t: r2(b.t), r: r2(r.volan) });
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
  /** Snowboard: vožnja po snijegu, odraz s rampe i let. */
  rideDaska(r, dt, ulaz, stats) {
    const g = this.g;
    const brzina = stats?.speed || 1;
    if (g.jumpQueued != null) {
      if (g.time - g.jumpQueued < 0.3) r.skokT = g.jumpQueued;
      g.jumpQueued = null;
    }
    if (r.leti) {
      const h = r.s.h;
      const desno = ulaz ? -ulaz.x * Math.cos(h) + ulaz.z * Math.sin(h) : 0;
      r.kut = okretUZraku(r.kut, -desno, dt);
      if (g.keys.has('Space')) r.hvat += dt;
      return { vx: Math.sin(h) * r.s.v, vz: Math.cos(h) * r.s.v };
    }
    const v = korakSanjki(r.s, g.pos.x, g.pos.z, ulaz, dt, (x, z) => this.zima.gy(x, z), brzina, { polako: !!g.suljanje });
    if (!ulaz && r.s.v > 0.5) g.ry = r.s.h;
    const zN = g.pos.z + v.vz * dt;
    const k = PARK.skokovi.find((q) => g.pos.z < q.z && zN >= q.z && Math.abs(g.pos.x - q.x) < PARK.sir / 2);
    if (k) {
      const naVrijeme = r.skokT != null && g.time - r.skokT < 0.5;
      g.vy = r.s.v * DASKA.odraz + (naVrijeme ? DASKA.naVrijeme : DASKA.bezveze);
      g.grounded = false;
      g.lastGrounded = -1;
      Object.assign(r, { leti: true, letT: 0, kut: 0, hvat: 0, si: PARK.skokovi.indexOf(k) + 1, skokT: null });
      g.audio?.ui?.();
    }
    return v;
  }
  /** Hokej: Skok je udarac. */
  prijeLeda(r, dt) {
    const g = this.g;
    if (r.d.kind === 'hokej' && g.jumpQueued != null) {
      if (g.time - g.jumpQueued < 0.2 && g.time - (r.udarioAt || -9) > 0.35) {
        r.udarioAt = g.time;
        r.udarac++;
        g.audio?.noise?.(0.08, 0.14, 1800);
        if (r.host === this.ja) r.igra.udari({ x: g.pos.x, z: g.pos.z, tim: r.tim }, g.ry);
        else this.posalji(`hokp:${this.ja}`, { h: r.host, m: r.tim, u: r.udarac, r: r2(g.ry) });
      }
      g.jumpQueued = null;
    }
    // u krugu za piruetu led malo koči, inače bi je teško bilo pogoditi
    const f = r.d.kind === 'ples' && r.figure[r.fi];
    if (f?.v === 'pirueta' && Math.hypot(g.pos.x - f.x, g.pos.z - f.z) < PLES.r) {
      const k = Math.exp(-2.6 * dt);
      this.zima.ledS.vx *= k;
      this.zima.ledS.vz *= k;
    }
  }

  // ------------------------------------------------------------ otkucaj igre
  tick(r, dt) {
    const k = r.d.kind;
    if (k === 'bob') this.tickBob(r);
    else if (k === 'daska') this.tickDaska(r, dt);
    else if (k === 'ples') this.tickPles(r, dt);
    else this.tickHokej(r, dt);
  }
  tickBob(r) {
    if (r.host === this.ja) {
      if (r.cilj) this.zima.finish(r, r.bob.t);
    } else if (this.g.time - r.cuo > 5) this.zima.stopRun(true, 'Veza s pilotom je pukla.');
  }
  tickDaska(r, dt) {
    const g = this.g;
    if (r.leti) {
      r.letT += dt;
      g.dog.rotation.y = r.s.h + r.kut;
      if (r.letT > 0.15 && g.grounded) {
        r.leti = false;
        const o = ocijeniTrik(r.kut, r.hvat, r.trikovi);
        r.trikovi.push(o.ime);
        r.bodovi += o.bodovi;
        const V = new THREE.Vector3(g.pos.x, g.pos.y + 0.2, g.pos.z);
        g.effects?.burst?.(V, 0xffffff, o.ok ? 18 : 30, 4);
        if (o.ok) {
          g.audio?.tone?.(620 + o.bodovi * 14, 0.12, 'triangle', 0.12);
          this.toast('🏂', `${o.ime}: +${o.bodovi}`, `Ukupno ${r.bodovi} bod.`);
        } else {
          r.s.v *= 0.35;
          g.audio?.error?.();
          this.toast('❄️', 'Pad u snijeg!', 'Prije doskoka pusti palicu, pa se daska sama poravna.');
        }
      }
      return;
    }
    if (g.pos.z >= PARK.zCilj) return this.zima.finish(r, r.bodovi + bodoviVremena(r.t));
    if (Math.abs(g.pos.x - PARK.x) > PARK.w / 2 + 14) this.zima.stopRun(true, '{Izletio|Izletjela} si iz snowparka. Vrati se na start.');
  }
  tickPles(r, dt) {
    const g = this.g;
    const f = r.figure[r.fi];
    if (!f) return;
    r.ft += dt;
    const F = this.figura;
    F.visible = true;
    F.position.set(f.x, 0, f.z);
    F.userData.postavi(FIGURE[f.v].icon);
    F.userData.krug.material.color.setHex(r.ft <= f.idealno ? 0x1fa34a : r.ft <= f.idealno + 3 ? 0xe08a00 : 0xd0302a);
    const blizu = Math.hypot(g.pos.x - f.x, g.pos.z - f.z) < PLES.r;
    let gotovo = false;
    if (f.v === 'luk') gotovo = blizu;
    else if (f.v === 'skok') gotovo = blizu && !g.grounded;
    else if (blizu && Math.hypot(this.zima.ledS.vx, this.zima.ledS.vz) < PLES.mirno) {
      r.mirno += dt;
      r.vrti += dt * 15;
      g.dog.rotation.y = g.ry + r.vrti;
      gotovo = r.mirno >= PLES.vrti;
    }
    const kasno = r.ft > f.idealno + PLES.rok;
    if (!gotovo && !kasno) return;
    const b = gotovo ? ocjenaFigure(f, r.ft) : 0;
    r.bodovi += b;
    r.fi++;
    r.ft = 0;
    r.mirno = 0;
    r.vrti = 0;
    if (b) {
      g.audio?.tone?.(520 + r.fi * 45, 0.16, 'sine', 0.12);
      g.effects?.burst?.(new THREE.Vector3(f.x, 1, f.z), 0xff7ab3, 14, 3);
    } else g.audio?.error?.();
    this.toast(FIGURE[f.v].icon, b ? `${FIGURE[f.v].ime}: ${b}/10` : `${FIGURE[f.v].ime}: propušteno`, r.fi < r.figure.length ? `Sljedeće: ${FIGURE[r.figure[r.fi].v].ime}. ${FIGURE[r.figure[r.fi].v].kako}` : 'Naklon publici!');
    if (r.fi >= r.figure.length) {
      g.ui.addChat({ sys: true, text: `⛸️ Suci: ${suci(r.bodovi).map((x) => x.toFixed(1).replace('.', ZAREZ)).join(' · ')}` });
      this.zima.finish(r, r.bodovi);
    }
  }
  objaviIgrace(r) {
    this.posalji(`hokl:${this.ja}`, { i: r.igraci, n: String(this.g.playerName || 'pas').slice(0, 24) });
  }
  tickHokej(r, dt) {
    const g = this.g;
    const h = r.igra;
    if (r.host !== this.ja) {
      if (g.time - r.cuo > 5) return this.zima.stopRun(true, 'Veza s domaćinom utakmice je pukla.');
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
          psi.push({ tim, x: g.pos.x, z: g.pos.z, vx: this.zima.ledS.vx, vz: this.zima.ledS.vz });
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
        psi.push({ tim, x, z, vx: Math.max(-12, Math.min(12, q.vx)), vz: Math.max(-12, Math.min(12, q.vz)) });
      }
      const n = Math.max(1, Math.ceil(dt / 0.017));
      for (let i = 0; i < n; i++) {
        const tko = h.korak(dt / n, psi);
        if (tko != null) this.gol(r, tko, h.gol);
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
    this.posalji(`hok:${this.ja}`, { st, t: r2(h.t), k: [r2(k.x), r2(k.z), r2(k.vx), r2(k.vz)], g: h.gol, v: h.vratar.map(r2), b: h.botovi.map((b) => [b.tim, r2(b.x), r2(b.z)]) });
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
  crtajHokej(r, dt) {
    const g = this.g;
    const h = r.igra;
    const O = this.oprema();
    const meko = Math.min(1, dt * 14);
    O.pak.position.x += (h.pak.x - O.pak.position.x) * (r.host === this.ja ? 1 : meko);
    O.pak.position.z += (h.pak.z - O.pak.position.z) * (r.host === this.ja ? 1 : meko);
    O.psi.forEach((p, tim) => {
      p.vratar.position.set(HOKEJ.gol[tim] + (tim ? -0.8 : 0.8), 0.05, h.vratar[tim]);
      p.vratar.rotation.y = tim ? -Math.PI / 2 : Math.PI / 2;
      p.vratar.userData.update?.(dt, { moving: false, pose: null });
      const b = h.botovi.find((q) => q.tim === tim);
      p.bot.visible = !!b;
      if (!b) return;
      const dx = b.x - p.bot.position.x;
      const dz = b.z - p.bot.position.z;
      const v = Math.hypot(dx, dz);
      if (v > 0.004) p.bot.rotation.y = Math.atan2(dx, dz);
      const k = v > 4 ? 1 : meko;
      p.bot.position.set(p.bot.position.x + dx * k, 0.05, p.bot.position.z + dz * k);
      p.bot.userData.update?.(dt, { moving: v > 0.01, running: true, speed: 5 });
    });
    // krug u boji momčadi ispod svakog igrača
    const vidjeni = new Set();
    for (const [id, tim] of r.igraci) {
      const m = id === this.ja ? g.dog : this.tu(id)?.mesh;
      if (!m) continue;
      const kljuc = `${id}:${tim}`;
      vidjeni.add(kljuc);
      let k = this.krugovi.get(kljuc);
      if (!k) this.krugovi.set(kljuc, (k = krugTima(tim)));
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
      this.tudji(this.tudjiBob, host, vidi, bobMesh, p, (m) => {
        m.position.copy(p.mesh.position);
        m.position.y -= 0.16;
        m.rotation.y = p.mesh.rotation.y;
      });
    }
    for (const [host] of this.tudjiBob) if (!this.bobovi.has(host)) this.tudji(this.tudjiBob, host, false);
    if (g.region !== 'papuk') return;
    for (const [id, p] of g.remotes || []) {
      if (!p.mesh) continue;
      const { x, z } = p.mesh.position;
      const v = Math.hypot(x - (p.daskaX ?? x), z - (p.daskaZ ?? z)) / Math.max(dt, 0.001);
      p.daskaX = x;
      p.daskaZ = z;
      p.daskaV = (p.daskaV || 0) + (v - (p.daskaV || 0)) * Math.min(1, dt * 4);
      const na = p.region === 'papuk' && uParku(x, z, -0.5) && p.target?.anim !== 'run' && p.daskaV > (this.daske.has(id) ? 2.5 : 5.5);
      this.tudji(this.daske, id, na, daskaMesh, p, (m) => {
        m.position.copy(p.mesh.position);
        m.rotation.y = p.mesh.rotation.y;
      });
    }
    for (const id of this.daske.keys()) if (!g.remotes.has(id)) this.tudji(this.daske, id, false);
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
    if (k === 'daska') return PARK.skokovi[r.si] || { x: PARK.x, z: PARK.zCilj };
    if (k === 'ples') return r.figure[r.fi] || null;
    return r.igra.pak;
  }
  brojka(r) {
    const k = r.d.kind;
    if (k === 'hokej') return `${r.igra.gol[0]} : ${r.igra.gol[1]}`;
    return `${r.bodovi} bod.`;
  }
  stanje(r) {
    const k = r.d.kind;
    if (k === 'bob') {
      if (r.bob.t < BOB_FIZ.zalet) return keyText('guraj! brzo pritišći [Skok]');
      const strelica = (u) => (u > 0.3 ? '⬅' : u < -0.3 ? '➡' : '•');
      const svi = r.posada.length > 1 ? ` · zajedno ${strelica(r.volan)}` : '';
      return `${Math.round(r.bob.v * 3.6)} km/h · ${Math.round((r.bob.s / bobStaza().duljina) * 100)} %${svi}`;
    }
    if (k === 'daska') return r.leti ? keyText('lijevo ili desno: okret · drži [Skok]: hvat') : `rampa ${Math.min(r.si + 1, PARK.skokovi.length)}/${PARK.skokovi.length}`;
    if (k === 'ples') {
      const f = r.figure[r.fi];
      return f ? `${r.fi + 1}/${r.figure.length} · ${FIGURE[f.v].icon} ${FIGURE[f.v].ime}` : '';
    }
    return `${TIMOVI[r.tim].ime} · još ${Math.ceil(r.igra.t)} s`;
  }
  korakZaPratnju(r) {
    const k = r.d.kind;
    if (k === 'bob') return `Bob staza ${Math.round((r.bob.s / bobStaza().duljina) * 100)} % · skreći prema unutrašnjosti zavoja`;
    if (k === 'daska') return keyText('Na rubu rampe pritisni [Skok]. U zraku se okreni i dočekaj se ravno.');
    if (k === 'ples') return r.figure[r.fi] ? `${FIGURE[r.figure[r.fi].v].ime}: ${FIGURE[r.figure[r.fi].v].kako}` : 'Naklon!';
    return keyText(`Guraj pak u ${r.tim ? 'plavi' : 'crveni'} gol. Udarac: [Skok].`);
  }
  napredak(r) {
    const k = r.d.kind;
    if (k === 'bob') return r.bob.s / bobStaza().duljina;
    if (k === 'daska') return r.si / PARK.skokovi.length;
    if (k === 'ples') return r.fi / r.figure.length;
    return 1 - r.igra.t / HOKEJ.trajanje;
  }
  poruka(d) {
    if (d.kind === 'bob') return keyText('Guraj! Brzo pritišći [Skok], pa skreći prema unutra.');
    if (d.kind === 'daska') return keyText('Vozi na rampe i na rubu pritisni [Skok]!');
    if (d.kind === 'ples') return 'Kreni u prvi krug i prati figure!';
    return keyText('Guraj pak u protivnički gol! Udarac: [Skok].');
  }
  savjet(d) {
    if (d.kind === 'bob') return 'U svakom zavoju skreći prema unutra, da bob ne struže uz rub.';
    if (d.kind === 'daska') return 'Svaki put probaj drugi trik, jer isti trik vrijedi manje.';
    if (d.kind === 'ples') return 'Dok je krug zelen, figura nosi svih deset bodova.';
    return keyText('Priđi paku, okreni se prema golu i pritisni [Skok].');
  }
}
