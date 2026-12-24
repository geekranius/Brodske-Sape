// Tenis u igri: tereni, loptica, reketi, kamera i upravljanje. Pravila su u tenis-logika.js.
// Poruke: { k: 'u', l, o } udarac (gotova loptica) i stanje, { k: 'm', o } nije vraćena, { k: 'b', b } gdje su
// botovi (šalje voditelj). Udarac i promašaj nose redni broj b.
import * as THREE from 'three';
import { TenisIgra, TenisBot, TEREN, RUB, TLO, gdjeLopta, krajLopte, najboljeMjesto, gdjeDocekati, trenutak } from './tenis-logika.js';
import { TENIS_MJESTO } from './sport-tenis-pravila.js';
import { igraliste, podloga, tribina, reflektor, zastava, BOJE } from './sport-modeli.js';
import { SportKamera } from './sport-kamera.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const r2 = (n) => Math.round(n * 100) / 100;
const O = TENIS_MJESTO;
const SPREMAN = 1.6; // toliko sekundi vrijedi pripremljen udarac
const BACANJE = 1.25; // koliko traje bacanje loptice pri servisu
const ZELENO = 0.6; // sredina zelenog na mjeri servisa
const POLOVICA = 7.2; // pola širine jednog terena s rubom

// ------------------------------------------------------------------ tereni
/** Crte jednog terena oko (x, 0). */
function crte(c, x) {
  const { pol, sir1, sir2, servis } = TEREN;
  c.strokeStyle = '#ffffff';
  c.lineWidth = 0.1;
  c.strokeRect(x - sir2, -pol, sir2 * 2, pol * 2);
  c.strokeRect(x - sir1, -pol, sir1 * 2, pol * 2);
  c.strokeRect(x - sir1, -servis, sir1 * 2, servis * 2);
  c.beginPath();
  c.moveTo(x, -servis);
  c.lineTo(x, servis);
  for (const s of [-1, 1]) {
    c.moveTo(x, s * pol);
    c.lineTo(x, s * (pol - 0.3));
  }
  c.stroke();
}
const NASTRANI = [[-27, '#2f6fb0', '#2b6a55'], [27, '#3f8a4a', '#2b5f3a']]; // tvrda podloga i trava
export function tenisSvijet(W) {
  igraliste(W, { id: 'sp_tenis_teren', ...O }, (A) => {
    // glavni teren: zemlja
    podloga(A, POLOVICA * 2 + 4, 37, (c) => {
      c.fillStyle = '#b5532f';
      c.fillRect(-12, -20, 24, 40);
      c.fillStyle = '#c9653c';
      c.fillRect(-TEREN.sir2, -TEREN.pol, TEREN.sir2 * 2, TEREN.pol * 2);
      c.fillStyle = 'rgba(255,220,180,.07)';
      for (let i = -18; i < 18; i += 2) c.fillRect(-12, i, 24, 1); // tragovi mreže za ravnanje
      crte(c, 0);
    }, { m: 50, y: 0.03 });
    for (const [x, boja, okolo] of NASTRANI) {
      podloga(A, 17, 34, (c) => {
        c.fillStyle = okolo;
        c.fillRect(-9, -17, 18, 34);
        c.fillStyle = boja;
        c.fillRect(-TEREN.sir2, -TEREN.pol, TEREN.sir2 * 2, TEREN.pol * 2);
        crte(c, 0);
      }, { m: 40, x, y: 0.03 });
    }
    for (const x of [0, ...NASTRANI.map((n) => n[0])]) mreza(A, x);
    // sudačka stolica i klupe
    const sx = TEREN.sir2 + 1.7;
    for (const [a, b] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) A.valjak(0.04, 0.05, 1.9, BOJE.bijela, sx + a, 0.95, b, 6);
    A.kutija(0.85, 0.1, 0.85, 0x2f5d34, sx, 1.9, 0);
    A.kutija(0.1, 0.8, 0.85, 0x2f5d34, sx + 0.4, 2.3, 0);
    for (let y = 0.4; y < 1.8; y += 0.4) A.kutija(0.05, 0.05, 0.7, BOJE.siva, sx - 0.35, y, 0);
    A.zid(sx, 0, 0.9, 0.9, 2.7);
    for (const z of [-4, 4]) {
      A.kutija(0.6, 0.12, 2.4, 0xa9794a, sx + 0.3, 0.5, z);
      for (const o of [-0.9, 0.9]) A.kutija(0.5, 0.45, 0.1, BOJE.tamna, sx + 0.3, 0.23, z + o);
      A.zid(sx + 0.3, z, 0.6, 2.4, 0.56, 0, { top: true });
    }
    // košara s lopticama
    A.valjak(0.34, 0.26, 0.6, 0x8a6238, -sx, 0.3, 5, 10);
    A.krug(-sx, 5, 0.36, 0.7);
    for (let i = 0; i < 7; i++) A.kugla(0.09, 0xd9f24a, -sx + Math.cos(i * 2.4) * 0.16, 0.64 + (i % 2) * 0.06, 5 + Math.sin(i * 2.4) * 0.16);
    tribina(A, -11.6, 0, 26, -Math.PI / 2, { redova: 4, boja: BOJE.zelena });
    tribina(A, 11.6, 0, 26, Math.PI / 2, { redova: 4, boja: BOJE.zuta });
    for (const x of [-10.4, 10.4]) for (const z of [-17, 17]) reflektor(A, x, z, { x: 0, z: 0 }, 9);
    // ulaz sa strane prijave
    for (const x of [-16, 16]) zastava(A, x, -25, x < 0 ? BOJE.zelena : BOJE.zuta, 6);
  }, { doseg: 300, r: 40 });
}
function mreza(A, x) {
  const w = TEREN.sir2 + 0.9;
  for (const s of [-1, 1]) {
    A.valjak(0.06, 0.07, 1.1, BOJE.tamna, x + s * w, 0.55, 0, 8);
    A.krug(x + s * w, 0, 0.1, 1.1);
  }
  A.kutija(w * 2, 0.08, 0.04, 0xffffff, x, TEREN.mreza, 0);
  A.kutija(0.06, TEREN.mreza, 0.05, 0xffffff, x, TEREN.mreza / 2, 0);
  A.sjaj(new THREE.PlaneGeometry(w * 2, TEREN.mreza - 0.1), 0x16242c, 0.5, x, (TEREN.mreza - 0.1) / 2 + 0.06, 0);
  A.zid(x, 0, w * 2, 0.1, TEREN.mreza);
}
function reketMesh(tim) {
  const g = new THREE.Group();
  const lam = (color) => new THREE.MeshLambertMaterial({ color });
  const okvir = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 20), lam(tim ? 0xd0302a : 0x2f6fd0));
  okvir.scale.y = 1.25;
  okvir.position.y = 0.52;
  const zice = new THREE.Mesh(new THREE.CircleGeometry(0.23, 18), new THREE.MeshBasicMaterial({ color: 0xf6f6e8, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  zice.scale.y = 1.25;
  zice.position.y = 0.52;
  const drska = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.36, 7), lam(0x2a2320));
  drska.position.y = 0.06;
  g.add(okvir, zice, drska);
  return g;
}

export class Tenis {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.vozi = true;
    this.kam = new SportKamera();
    this.I = new TenisIgra({ sastav: u.sastav, format: u.p.staza, sjeme: u.sjeme, p: u.p });
    this.mjesta = new Map(u.sastav.map((n) => [n.id, this.I.pocetno(n.id)]));
    this.ry = this.tim ? Math.PI : 0;
    this.vx = this.vz = 0;
    this.botovi = new Map();
    u.sastav.forEach((n, i) => n.bot && this.botovi.set(n.id, new TenisBot(n.id, u.p.tezina, u.sjeme + i * 13)));
    this.gdje = (id) => this.gdjeJe(id);
    this.y0 = this.g.world.groundHeight(O.x + 2, O.z + 3);
    this.root = new THREE.Group();
    this.root.position.set(O.x, this.y0, O.z);
    this.root.userData.razmakIgnore = true;
    const ravno = (geo, color, opacity) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 2;
      this.root.add(m);
      return m;
    };
    this.sjena = ravno(new THREE.CircleGeometry(0.15, 14), 0x1a0e08, 0.5);
    this.znak = ravno(new THREE.RingGeometry(0.75, 0.95, 32), 0x9cff7a, 0.9); // ovdje dočekaj
    this.pad = ravno(new THREE.RingGeometry(0.16, 0.28, 20), 0xffffff, 0.8); // ovdje loptica pada
    this.lopta = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdcf53c }));
    this.rep = Array.from({ length: 5 }, (_, i) => new THREE.Mesh(new THREE.SphereGeometry(0.1 - i * 0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xeaff8a, transparent: true, opacity: 0.4 - i * 0.07, depthWrite: false })));
    this.root.add(this.lopta, ...this.rep);
    this.reketi = new Map(u.sastav.map((n) => {
      const r = reketMesh(n.ekipa);
      this.root.add(r);
      return [n.id, r];
    }));
    this.g.scene.add(this.root);
    this.crtaj(0);
  }
  get tim() {
    return this.u.ja?.ekipa || 0;
  }
  /** Moj pas gleda prema mreži: desno na ekranu je za ekipu 0 smjer −x, a naprijed +z. */
  get strana() {
    return this.tim ? 1 : -1;
  }
  get ja() {
    return this.mjesta.get(this.u.jaId);
  }
  get moja() {
    return this.I.faza === 'let' && this.I.naPotezu === this.u.jaId;
  }
  gdjeJe(id) {
    if (id === this.u.jaId || this.botovi.has(id)) return this.mjesta.get(id);
    const P = this.u.gdje(id);
    return P ? { x: P.x - O.x, z: P.z - O.z } : this.mjesta.get(id);
  }

  // ------------------------------------------------------------ poruke
  primi(od, d) {
    if (!this.u.natjecatelj(od)) return;
    if (d.k === 'b' && od === this.u.voditeljId && Array.isArray(d.b)) {
      for (const [id, x, z] of d.b) {
        const b = this.botovi.get(id);
        if (!b) continue;
        b.x = steg(Number(x) || 0, -RUB.x, RUB.x);
        b.z = steg(Number(z) || 0, -RUB.z, RUB.z);
        this.mjesta.set(id, { x: b.x, z: b.z });
      }
    } else if (d.k === 'u') {
      const l = d.l;
      if (!Array.isArray(l?.p) || l.p.length !== 3 || !l.p.flat().every(Number.isFinite) || !(l.a > 0) || !this.u.natjecatelj(l.za) || !this.novo(d.b)) return;
      this.I.uskladi(d.o);
      this.primiLoptu(l);
    } else if (d.k === 'm' && this.novo(d.b)) {
      this.I.uskladi(d.o);
      this.dogadaj(this.I.promasaj());
    }
  }
  /** Udarci i promašaji idu redom, svaki sa svojim brojem: isti se ne broji dvaput. */
  novo(b) {
    if (Number.isInteger(b) && b <= (this.brUd || 0)) return false;
    this.brUd = Number.isInteger(b) ? b : (this.brUd || 0) + 1;
    return true;
  }
  javi(d) {
    this.zadnjaPoruka = { ...d, o: this.I.stanje(), b: (this.brUd || 0) + 1 };
    this.brUd = this.zadnjaPoruka.b;
    this.u.posalji(this.zadnjaPoruka);
  }
  ponovi(kome) {
    if (this.zadnjaPoruka) this.u.posalji(this.zadnjaPoruka, kome);
  }
  salji(l) {
    l.za ??= this.I.zaKoga(l, this.gdje, (id) => this.botovi.has(id));
    this.javi({ k: 'u', l });
    this.primiLoptu(l);
  }
  promasio() {
    if (this.I.faza !== 'let') return;
    this.javi({ k: 'm' });
    this.dogadaj(this.I.promasaj());
  }
  primiLoptu(l) {
    this.I.primi(l);
    this.odskoka = 0;
    this.zamah = { id: l.id, t: this.g.time };
    this.bacio = null;
    this.docek = null;
    this.g.audio.tone?.(l.v === 'smec' ? 300 : l.v === 'dr' ? 240 : 200, 0.07, 'triangle', 0.22);
    if (l.v === 'smec') this.pisi(`${this.u.natjecatelj(l.id)?.ime}: SMEČ!`, 0.9);
  }
  pisi(x, s = 2) {
    this.tekst = x;
    this.tekstDo = this.g.time + s;
  }
  dogadaj(e) {
    if (!e) return;
    const a = this.g.audio;
    this.sprema = null;
    if (e.t === 'bod') {
      const moj = e.tim === this.tim;
      const zasto = { mreza: 'Mreža!', van: 'Van!', as: 'As!', dvostruka: 'Dvostruka pogreška!', bod: 'Loptica nije vraćena!' }[e.zasto];
      this.pisi(`${zasto} ${e.gem ? 'Gem' : 'Bod'}: ${moj ? 'vi' : 'protivnik'}${e.zlatna ? ' · ZLATNA, vrijedi 2!' : e.duga > 9 ? ` · izmjena ${e.duga}` : ''}`);
      a.tone?.(moj ? 700 : 260, e.gem ? 0.35 : 0.16, 'triangle', 0.13);
    } else if (e.t === 'servis') this.pisi(e.zasto === 'mreza' ? 'Mreža! Drugi servis.' : 'Van! Drugi servis.', 1.6);
    else if (e.t === 'kraj') this.konac = true;
  }
  otisao(id) {
    const P = this.gdjeJe(id); // prije nego što ga zamijeni bot
    this.u.uBota(id);
    const n = this.u.natjecatelj(id);
    if (!n) return;
    this.I.s[id] = n.s;
    const b = Object.assign(new TenisBot(id, this.u.p.tezina, this.u.sjeme + 5), P);
    this.botovi.set(id, b);
    this.mjesta.set(id, { x: b.x, z: b.z });
    this.I.ljudi.delete(id); // pomoć početniku je za igrača, a ne za bota koji ga zamijeni
  }

  // ------------------------------------------------------------ upravljanje
  /** Pritisak na udarac: servis, ili priprema (pas udari kad mu je loptica najbliža). */
  udari(v) {
    const I = this.I;
    if (this.u.faza !== 'igra') return;
    if (I.faza === 'servis') {
      if (I.server !== this.u.jaId || !this.naMjestu) return;
      if (this.bacio == null) {
        this.bacio = this.g.time;
        this.g.audio.tone?.(520, 0.05, 'sine', 0.08);
        return;
      }
      const k = this.mjeraServisa;
      if (k < 0.2) return; // dvostruki pritisak: loptica je tek poletjela
      const q = steg(1 - Math.max(0, Math.abs(k - ZELENO) - 0.03) / 0.34, 0.05);
      const l = I.servis(this.u.jaId, v === 'rez' || v === 'lob' ? 'rez' : 'dr', q, (this.ix || 0) * this.strana);
      if (!l) return;
      this.pisi(q > 0.85 ? 'Savršen servis!' : q > 0.55 ? 'Dobar servis!' : k < ZELENO ? 'Prerano!' : 'Prekasno!', 0.9);
      this.salji(l);
    } else if (I.faza === 'let' && !I.lopta.g) this.sprema = { v, od: this.sprema && this.moja ? this.sprema.od : this.g.time };
  }
  get mjeraServisa() {
    return this.bacio == null ? 0 : (this.g.time - this.bacio) / BACANJE;
  }
  get naMjestu() {
    const P = this.I.pocetno(this.u.jaId);
    return Math.hypot(P.x - this.ja.x, P.z - this.ja.z) < 0.25;
  }
  skok() {
    this.udari('dr');
    return true;
  }
  gumbi() {
    const I = this.I;
    if (I.faza === 'servis' && I.server === this.u.jaId) return [{ id: 'dr', naSkok: true, icon: '🎾', name: this.bacio == null ? 'Baci lopticu' : 'Servis' }, { id: 'rez', icon: '🌀', name: 'Sigurni servis' }];
    const smec = this.moja && I.lopta.v === 'lob';
    return [smec ? { id: 'dr', naSkok: true, icon: '💥', name: 'Smeč' } : { id: 'dr', naSkok: true, icon: '🎾', name: 'Topspin' }, { id: 'rez', icon: '🌀', name: 'Rezani' }, { id: 'skr', icon: '🪶', name: 'Kratka' }, { id: 'lob', icon: '🌈', name: 'Lob' }];
  }
  radnja(id, dolje) {
    if (dolje) this.udari(id);
  }
  vodi(dt, ix, iz) {
    const I = this.I;
    const id = this.u.jaId;
    const P = this.ja;
    this.ix = ix;
    this.iz = iz;
    let brzina = I.brzina(id);
    let vx = ix * this.strana * brzina;
    let vz = -iz * this.strana * brzina;
    const servira = I.faza === 'servis' && I.server === id;
    if (servira || (!ix && !iz)) {
      // bez smjera pas sam krene kamo treba, ali sporije nego kad ga vodiš
      let kamo = I.pocetno(id);
      let k = 1;
      if (I.faza === 'let') {
        if (this.moja) this.docek ||= gdjeDocekati(I.lopta, P.x, P.z, brzina, I.odUdarca);
        kamo = this.moja ? this.docek : I.doma(id);
        k = 0.62;
      }
      const dx = kamo.x - P.x;
      const dz = kamo.z - P.z;
      const d = Math.hypot(dx, dz);
      brzina = Math.min(d * 7, brzina * k);
      vx = d > 0.02 ? (dx / d) * brzina : 0;
      vz = d > 0.02 ? (dz / d) * brzina : 0;
    } else if (this.sprema && this.moja) {
      vx *= 0.75;
      vz *= 0.75;
    }
    const x = steg(P.x + vx * dt, -RUB.x, RUB.x);
    const z = (this.tim ? 1 : -1) * steg((P.z + vz * dt) * (this.tim ? 1 : -1), RUB.mreza, RUB.z);
    this.vx = dt > 0 ? (x - P.x) / dt : 0;
    this.vz = dt > 0 ? (z - P.z) / dt : 0;
    this.mjesta.set(id, { x, z });
    // u trku gleda kamo trči, a inače prema mreži
    const naprijed = this.tim ? Math.PI : 0;
    const ry = Math.hypot(this.vx, this.vz) > 2.5 && !this.sprema ? Math.atan2(this.vx, this.vz) : naprijed;
    this.ry += Math.atan2(Math.sin(ry - this.ry), Math.cos(ry - this.ry)) * (1 - Math.exp(-dt * 12));
  }
  /** Moj udarac: kad je pripremljen, a loptica mi je najbliža. */
  mojUdarac(dt) {
    const I = this.I;
    const g = this.g;
    if (I.istekla) return this.promasio();
    if (!this.sprema || !I.lopta.u) return; // lopticu koja ide van pas pusti
    const t = I.odUdarca;
    const kad = trenutak(I.lopta, this.ja.x, this.ja.z, Math.max(0, t - dt), t, I.dohvat(this.u.jaId));
    if (kad == null) return;
    // bez smjera loptica ide malo prema slobodnoj strani
    const drugi = I.ekipe[1 - this.tim].map((e) => this.gdjeJe(e).x);
    const slobodno = -Math.sign(drugi.reduce((n, x) => n + x, 0)) * 0.3;
    const cx = Math.abs(this.ix || 0) > 0.3 ? this.ix * this.strana * 0.9 : slobodno;
    const trk = steg(Math.hypot(this.vx, this.vz) / this.I.brzina(this.u.jaId));
    const l = I.udarac(this.u.jaId, this.sprema.v, { ...this.ja, t: kad, naboj: g.time - this.sprema.od, trk: trk * 0.8, cx, cz: this.iz || 0 });
    this.sprema = null;
    if (!l) return;
    this.pisi(l.q > 0.85 ? 'Savršeno!' : l.q > 0.6 ? 'Dobro!' : 'Jedva!', 0.7);
    this.salji(l);
  }
  update(dt) {
    const I = this.I;
    const u = this.u;
    const g = this.g;
    if (u.faza === 'igra') {
      const h = Math.min(dt, 0.1);
      for (const e of I.korak(h)) this.dogadaj(e);
      if (this.sprema && (I.faza !== 'let' || g.time - this.sprema.od > SPREMAN + (this.moja ? 1 : 0))) this.sprema = null;
      if (this.moja) this.mojUdarac(h);
      if (I.faza === 'servis' && I.server === u.jaId) {
        if (this.mjeraServisa >= 1) {
          this.bacio = null; // loptica je pala u ruku: smiješ ponovno
          this.pisi('Uhvaćena. Baci ponovno!', 1);
        }
        // servis ne smije čekati zauvijek
        if (I.t - I.servisOd > 15) this.salji(I.servis(u.jaId, 'rez', 0.8, 0));
      } else this.bacio = null;
      if (u.voditelj) {
        for (const [id, b] of this.botovi) {
          const o = b.korak(I, h, this.gdje);
          this.mjesta.set(id, { x: b.x, z: b.z });
          if (o === 'm') this.promasio();
          else if (o) this.salji(o);
        }
        // igrač kojem je igra stala ne smije zaustaviti ostale
        if (I.faza === 'let' && !I.lopta.g && I.odUdarca > krajLopte(I.lopta) + 3) this.promasio();
        if (this.botovi.size && g.time - (this.javioB || 0) > 0.12) {
          this.javioB = g.time;
          u.posalji({ k: 'b', b: [...this.botovi].map(([id, b]) => [id, r2(b.x), r2(b.z)]) });
        }
        if (this.konac) u.zavrsi({ g: I.gem });
      }
    }
    this.crtaj(dt);
  }

  // ------------------------------------------------------------ izgled
  crtaj(dt) {
    const g = this.g;
    const I = this.I;
    for (const n of this.u.sastav) {
      const P = this.gdjeJe(n.id);
      const zs = n.ekipa ? -1 : 1; // kamo gleda
      if (n.id === this.u.jaId) {
        g.pos.set(O.x + P.x, this.y0, O.z + P.z);
        g.vel.set(0, 0, 0);
        g.vy = 0;
        g.ry = this.ry;
      } else if (n.bot) {
        const B = (this.smjer ||= new Map()).get(n.id) || { x: P.x, z: P.z, ry: n.ekipa ? Math.PI : 0 };
        const vx = dt > 0 ? (P.x - B.x) / dt : 0;
        const vz = dt > 0 ? (P.z - B.z) / dt : 0;
        if (dt > 0) B.ry = Math.hypot(vx, vz) > 2.5 ? Math.atan2(vx, vz) : n.ekipa ? Math.PI : 0;
        this.smjer.set(n.id, { x: P.x, z: P.z, ry: B.ry });
        this.u.bot(n.id, O.x + P.x, O.z + P.z, B.ry, { trci: true });
      }
      const r = this.reketi.get(n.id);
      const z = this.zamah?.id === n.id ? steg((g.time - this.zamah.t) / 0.32) : 1;
      const m = Math.sin(z * Math.PI);
      const natrag = n.id === this.u.jaId && this.sprema ? 0.5 : 0;
      r.position.set(P.x + zs * (-0.5 + m * 0.6), 0.7 + m * 0.35, P.z + zs * (0.25 + m * 0.5 - natrag * 0.7));
      r.rotation.set(zs * (m * 0.7 - natrag), zs * m * 1.3, zs * (0.5 - m * 0.9));
    }
    const L = I.lopta;
    let P;
    if (L && (I.faza === 'let' || I.faza === 'poslije')) {
      const t = I.odUdarca;
      P = gdjeLopta(L, t);
      const odskoci = L.p.filter((q, i) => i && t > q[0]).length;
      if (odskoci > (this.odskoka || 0)) {
        this.odskoka = odskoci;
        if (odskoci === 1) g.audio.tone?.(170, 0.05, 'sine', 0.13);
      }
      this.rep.forEach((o, i) => {
        const q = gdjeLopta(L, Math.max(0, t - (i + 1) * 0.022));
        o.position.set(q.x, q.y, q.z);
        o.visible = I.faza === 'let';
      });
    } else {
      const M = this.gdjeJe(I.server);
      const zs = I.servira ? -1 : 1;
      const k = I.server === this.u.jaId ? this.mjeraServisa : 0;
      P = { x: M.x - zs * 0.35, y: 1 + Math.sin(Math.min(1, k) * Math.PI) * 2 + (k ? 0 : Math.abs(Math.sin(g.time * 4)) * 0.15), z: M.z + zs * 0.45 };
      for (const o of this.rep) o.visible = false;
    }
    this.lopta.position.set(P.x, P.y, P.z);
    this.sjena.position.set(P.x, 0.09, P.z);
    this.sjena.scale.setScalar(1 + Math.min(1.2, P.y * 0.2));
    const leti = I.faza === 'let' && !L.g;
    this.pad.visible = leti && I.odUdarca < L.p[1][0];
    if (this.pad.visible) {
      this.pad.position.set(L.p[1][1], 0.1, L.p[1][3]);
      this.pad.material.color.setHex(L.u ? 0xffffff : 0xff3a2a);
    }
    this.znak.visible = this.moja && L.u;
    if (this.znak.visible) {
      const N = najboljeMjesto(L);
      const blizu = Math.hypot(N.x - this.ja.x, N.z - this.ja.z) < I.dohvat(this.u.jaId) * 0.8;
      this.znak.position.set(steg(N.x, -RUB.x, RUB.x), 0.1, steg(N.z, -RUB.z, RUB.z));
      this.znak.material.color.setHex(blizu ? (this.sprema ? 0xffe14a : 0x9cff7a) : 0xffa33a);
    }
  }
  get kret() {
    const v = Math.hypot(this.vx, this.vz);
    return { moving: v > 0.4, running: v > 3, speed: v, anim: v > 3 ? 'run' : v > 0.4 ? 'walk' : 'idle' };
  }
  kamera(cam, dt) {
    const s = this.tim ? 1 : -1;
    const usko = cam.aspect < 0.8;
    const P = this.ja;
    const z = Math.max(TEREN.pol, Math.abs(P.z)) + (usko ? 10.5 : 7.6);
    return this.kam.vodi(cam, dt, { x: O.x + P.x * (usko ? 1 : 0.6), y: this.y0 + (usko ? 9.2 : 6.2), z: O.z + s * z, lx: O.x + P.x * (usko ? 0.95 : 0.35), ly: this.y0 + 0.4, lz: O.z + s * (usko ? 7.5 : 4.5), rez: 1, brzo: 5 });
  }
  hud() {
    const I = this.I;
    if (this.u.faza === 'kraj') return null;
    const T = this.tim;
    const b = `🎾 ${I.ispis(T)} (${I.gem[T]} : ${I.gem[1 - T]})`;
    const servira = I.faza === 'servis' && I.server === this.u.jaId;
    let m;
    if (this.tekst && this.g.time < this.tekstDo) m = this.tekst;
    else if (servira) m = this.bacio == null ? `${I.drugi ? 'Drugi servis' : 'Tvoj servis'}: [Skok] za bacanje loptice` : 'Udari kad je mjera u zelenom!';
    else if (I.faza === 'servis') m = `Servira ${this.u.natjecatelj(I.server)?.ime}`;
    else if (this.moja) m = !I.lopta.u && I.odUdarca < I.lopta.p[1][0] ? 'Pusti je, ide van!' : this.sprema ? 'Spremno! Drži smjer udarca.' : 'Dotrči u krug i pritisni udarac!';
    else if (I.faza === 'let' && I.lopta.tim !== T && I.lopta.za) m = `${this.u.natjecatelj(I.lopta.za)?.ime} uzima lopticu`;
    else m = I.tiebreak ? 'Tie-break: igra se do sedam' : 'Vrati se u sredinu';
    const mjera = servira && this.bacio != null ? { k: steg(this.mjeraServisa), od: ZELENO - 0.09, do: ZELENO + 0.09 } : null;
    return { b, m, mjera };
  }
  ishod(rez) {
    const G = Array.isArray(rez.g) ? rez.g : this.I.gem;
    const T = this.tim;
    return { pobjeda: G[T] > G[1 - T], opis: `Rezultat u gemovima ${G[T]} : ${G[1 - T]}.` };
  }
  ugasi() {
    this.g.scene.remove(this.root);
    this.root.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    if (this.g.region === 'divljina') this.u.naPrijavu();
  }
}
