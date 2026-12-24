// Stolni tenis u igri: stol, loptica, reketi, kamera i upravljanje. Pravila su u stolni-logika.js.
// Poruke: { k: 'u', l, o } udarac (gotova loptica) i stanje, { k: 'm', o } promašaj, { k: 'x', x } gdje stojim,
// { k: 'b', b } gdje su botovi (šalje voditelj).
import * as THREE from 'three';
import { StolniIgra, StolniBot, STOL, CRTA, RUB_X, gdjeLopta } from './stolni-logika.js';
import { STOL_MJESTO } from './sport-stolni-pravila.js';
import { igraliste, podloga, tribina, reflektor, BOJE } from './sport-modeli.js';
import { SportKamera } from './sport-kamera.js';
import { uz } from './sport-logika.js';

const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const IMENA = { dr: 'Topspin', rez: 'Rezani', smec: 'Smeč', lob: 'Lob' };

export function stolniSvijet(W) {
  igraliste(W, { id: 'sp_stolni', ...STOL_MJESTO }, (A) => {
    podloga(A, 30, 20, (c) => {
      c.fillStyle = '#2b6a55';
      c.fillRect(-15, -10, 30, 20);
      c.strokeStyle = '#e9f5ef';
      for (const x of [-9, 0, 9]) {
        c.fillStyle = '#b8493a';
        c.fillRect(x - 3.6, -5.5, 7.2, 11);
        c.strokeRect(x - 3.6, -5.5, 7.2, 11);
      }
    }, { m: 24 });
    for (const x of [-9, 0, 9]) stol(A, x);
    // niske ograde između stolova
    for (const x of [-4.5, 4.5]) for (const z of [-3, 0, 3]) A.kutija(0.08, 0.7, 2.6, 0x23405a, x, 0.35, z);
    tribina(A, 0, 12, 26, 0, { redova: 3, boja: BOJE.zelena });
    for (const x of [-13.5, 13.5]) reflektor(A, x, -9, { x: 0, z: 0 }, 7);
  }, { doseg: 220, r: 24 });
}
function stol(A, x) {
  A.kutija(STOL.w, 0.07, STOL.d, 0x1f5f9a, x, STOL.h - 0.04, 0);
  for (const s of [-1, 1]) {
    A.kutija(0.04, 0.075, STOL.d, 0xffffff, x + s * (STOL.w / 2 - 0.02), STOL.h - 0.037, 0);
    A.kutija(STOL.w, 0.075, 0.04, 0xffffff, x, STOL.h - 0.037, s * (STOL.d / 2 - 0.02));
    for (const z of [-1, 1]) A.valjak(0.05, 0.05, STOL.h - 0.06, BOJE.tamna, x + s * 0.85, (STOL.h - 0.06) / 2, z * 1.5, 7);
    A.valjak(0.025, 0.025, 0.3, BOJE.tamna, x + s * (STOL.w / 2 + 0.1), STOL.h + 0.1, 0, 6);
  }
  A.kutija(0.02, 0.076, STOL.d, 0xffffff, x, STOL.h - 0.036, 0);
  A.kutija(STOL.w + 0.2, STOL.mreza, 0.02, 0xe8f0f4, x, STOL.h + STOL.mreza / 2, 0);
  A.zid(x, 0, STOL.w, STOL.d, STOL.h);
}
function reketMesh(tim) {
  const g = new THREE.Group();
  const l = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 16), new THREE.MeshLambertMaterial({ color: tim ? 0xd0302a : 0x2f6fd0 }));
  l.rotation.x = Math.PI / 2;
  l.position.y = 0.2;
  const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), new THREE.MeshLambertMaterial({ color: 0xc99a5a }));
  g.add(l, d);
  return g;
}

export class StolniTenis {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.vozi = true;
    this.kam = new SportKamera();
    this.I = new StolniIgra({ sastav: u.sastav, format: u.p.staza, sjeme: u.sjeme, p: u.p });
    this.x = 0;
    this.gdjeSu = new Map(u.sastav.map((n) => [n.id, { x: 0, z: 0 }]));
    this.botovi = new Map();
    u.sastav.forEach((n, i) => n.bot && this.botovi.set(n.id, new StolniBot(n.id, u.p.tezina, u.sjeme + i * 13)));
    this.root = new THREE.Group();
    this.root.position.set(STOL_MJESTO.x, 0, STOL_MJESTO.z);
    this.y0 = this.g.world.groundHeight(STOL_MJESTO.x + 3, STOL_MJESTO.z);
    this.root.position.y = this.y0;
    this.root.userData.razmakIgnore = true;
    this.lopta = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
    this.sjena = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), new THREE.MeshBasicMaterial({ color: 0x0a1420, transparent: true, opacity: 0.45, depthWrite: false }));
    this.sjena.rotation.x = -Math.PI / 2;
    // krug na podu pokazuje kamo loptica stiže
    this.znak = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 28), new THREE.MeshBasicMaterial({ color: 0x9cff7a, transparent: true, opacity: 0.85, depthWrite: false }));
    this.znak.rotation.x = -Math.PI / 2;
    this.root.add(this.lopta, this.sjena, this.znak);
    this.reketi = new Map(u.sastav.map((n) => {
      const r = reketMesh(n.ekipa);
      this.root.add(r);
      return [n.id, r];
    }));
    this.g.scene.add(this.root);
    this.crtaj();
  }
  get tim() {
    return this.u.ja?.ekipa || 0;
  }
  /** Moj pas gleda prema mreži: desno na ekranu je za ekipu 0 smjer −x. */
  get strana() {
    return this.tim ? 1 : -1;
  }

  // ------------------------------------------------------------ poruke
  primi(od, d) {
    const n = this.u.natjecatelj(od);
    if (!n) return;
    if (d.k === 'b' && od === this.u.voditeljId && Array.isArray(d.b)) {
      for (const [id, x] of d.b) {
        const p = this.gdjeSu.get(id);
        if (p && this.botovi.has(id)) this.botovi.get(id).x = p.x = steg(Number(x) || 0, -RUB_X, RUB_X);
      }
    } else if (d.k === 'x') {
      const p = this.gdjeSu.get(od);
      if (p) p.x = steg(Number(d.x) || 0, -RUB_X, RUB_X);
    } else if ((d.k === 'u' || d.k === 'm') && !this.novo(d.b)) return; // već stiglo prije pukle veze
    else if (d.k === 'u' && d.l && Array.isArray(d.l.p) && d.l.p.length > 1) {
      this.I.uskladi(d.o);
      this.primiLoptu(d.l);
    } else if (d.k === 'm') {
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
  javiUdarac(d) {
    this.zadnjaPoruka = { ...d, o: this.I.stanje(), b: (this.brUd || 0) + 1 };
    this.brUd = this.zadnjaPoruka.b;
    this.u.posalji(this.zadnjaPoruka);
  }
  ponovi(kome) {
    if (this.zadnjaPoruka) this.u.posalji(this.zadnjaPoruka, kome);
  }
  salji(l) {
    this.javiUdarac({ k: 'u', l });
    this.primiLoptu(l);
  }
  promasio() {
    this.javiUdarac({ k: 'm' });
    this.dogadaj(this.I.promasaj());
  }
  primiLoptu(l) {
    this.I.primi(l);
    this.odskoka = 0;
    this.zamah = { id: l.id, t: this.g.time };
    const a = this.g.audio;
    a.tone?.(l.v === 'smec' ? 980 : l.v === 'rez' ? 620 : 780, 0.05, 'square', 0.09);
    if (l.v === 'smec') this.pisi(`${this.u.natjecatelj(l.id)?.ime}: SMEČ!`, 0.9);
  }
  pisi(x, s = 1.6) {
    this.tekst = x;
    this.tekstDo = this.g.time + s;
  }
  dogadaj(e) {
    if (!e) return;
    const a = this.g.audio;
    if (e.t === 'bod') {
      const moj = e.tim === this.tim;
      const zasto = { mreza: 'Mreža!', van: 'Van stola!', as: 'Promašaj!' }[e.zasto];
      this.pisi(`${zasto} Bod: ${moj ? 'vi' : 'protivnik'}${e.zlatna ? ' · ZLATNA, vrijedi 2!' : e.duga > 7 ? ` · izmjena ${e.duga}` : ''}${e.set ? ' · SET!' : ''}`);
      a.tone?.(moj ? 700 : 260, 0.16, 'triangle', 0.13);
    } else if (e.t === 'kraj') this.konac = true;
  }
  otisao(id) {
    this.u.uBota(id);
    const n = this.u.natjecatelj(id);
    if (!n) return;
    this.I.s[id] = n.s;
    const b = new StolniBot(id, this.u.p.tezina, this.u.sjeme + 5);
    b.x = this.gdjeSu.get(id)?.x || 0;
    this.botovi.set(id, b);
    this.I.ljudi.delete(id);
  }

  // ------------------------------------------------------------ upravljanje
  udari(v) {
    if (this.u.faza !== 'igra' || this.I.naPotezu !== this.u.jaId) return;
    if (this.I.faza === 'let' && this.I.lopta.g) return;
    const cilj = Math.abs(this.ix || 0) > 0.3 ? Math.sign(this.ix) * this.strana : steg(-this.x * 0.3, -0.3, 0.3);
    const prije = this.I.doUdarca;
    const l = this.I.udarac(this.u.jaId, v, this.x, cilj * 0.9);
    if (l) {
      this.pisi(l.q > 0.88 ? 'Savršeno!' : l.q > 0.6 ? 'Dobro!' : 'Jedva!', 0.7);
      this.salji(l);
    } else if (this.I.faza === 'let') {
      if (prije < 0.7) this.zamah = { id: this.u.jaId, t: this.g.time };
      this.pisi(prije > 0 ? 'Prerano! Čekaj zeleno.' : 'Prekasno!', 0.7);
    }
  }
  skok() {
    this.udari('dr');
    return true;
  }
  gumbi() {
    if (this.I.faza === 'servis' && this.I.naPotezu === this.u.jaId) return [{ id: 'dr', naSkok: true, icon: '🏓', name: 'Servis' }, { id: 'rez', icon: '🌀', name: 'Rezani' }];
    const v = this.I.visoka && this.I.naPotezu === this.u.jaId;
    return [{ id: 'dr', naSkok: true, icon: '🏓', name: IMENA.dr }, { id: 'rez', icon: '🌀', name: IMENA.rez }, { id: 'smec', icon: '💥', name: IMENA.smec, ugasen: !v }, { id: 'lob', icon: '🌈', name: IMENA.lob }];
  }
  radnja(id, dolje) {
    if (dolje) this.udari(id);
  }
  vodi(dt, ix) {
    this.ix = ix;
    const I = this.I;
    const s = this.u.ja.s;
    let v = ix * this.strana * 3.6 * uz(s.brzina, 0.4);
    // kad igrač ne pritišće ništa, pas sam krene prema loptici, ali sporije
    const moja = I.faza === 'let' && I.naPotezu === this.u.jaId && !I.lopta.g;
    if (!ix) {
      const d = (moja ? I.lopta.x : 0) - this.x;
      v = Math.sign(d) * Math.min(Math.abs(d) * 6, 1.7 * uz(s.okretnost, 0.4) * I.sire(this.u.jaId));
    }
    this.v = v;
    this.x = steg(this.x + v * dt, -RUB_X, RUB_X);
    if (this.g.time - (this.javio || 0) > 0.12) {
      this.javio = this.g.time;
      this.u.posalji({ k: 'x', x: Math.round(this.x * 100) / 100 });
    }
  }
  update(dt) {
    const I = this.I;
    const u = this.u;
    if (u.faza === 'igra') {
      for (const e of I.korak(Math.min(dt, 0.1))) this.dogadaj(e);
      if (I.naPotezu === u.jaId && I.faza === 'let' && !I.lopta.g && I.doUdarca < -I.prozor(u.jaId)) this.promasio();
      // servis ne smije čekati zauvijek
      if (I.naPotezu === u.jaId && I.faza === 'servis' && I.t - (I.servisOd || 0) > 12) this.udari('dr');
      for (const [id, b] of this.botovi) {
        const p = this.gdjeSu.get(id);
        if (!u.voditelj) continue;
        const o = b.korak(I, dt);
        p.x = b.x;
        if (o === 'm') this.promasio();
        else if (o) this.salji(o);
      }
      if (u.voditelj && this.botovi.size && this.g.time - (this.javioB || 0) > 0.15) {
        this.javioB = this.g.time;
        u.posalji({ k: 'b', b: [...this.botovi].map(([id, b]) => [id, Math.round(b.x * 100) / 100]) });
      }
      if (this.konac && u.voditelj) u.zavrsi({ s: I.set, z: I.zadnjiSet });
    }
    this.crtaj();
  }

  // ------------------------------------------------------------ izgled
  /** Mjesto psa: u paru onaj tko nije na redu stoji sa strane i iza. */
  mjesto(id) {
    const I = this.I;
    const tim = I.timOd(id);
    const p = this.gdjeSu.get(id);
    const par = I.ekipe[tim].length > 1;
    const naRedu = !par || I.igrac(tim) === id;
    const strana = I.ekipe[tim].indexOf(id) ? 1 : -1;
    const x = id === this.u.jaId ? this.x : p.x;
    const cx = naRedu ? x : strana * 1.5;
    const cz = (tim ? 1 : -1) * (CRTA + (naRedu ? 0.35 : 1.5));
    p.cx = p.cx == null ? cx : p.cx + (cx - p.cx) * 0.2;
    p.cz = p.cz == null ? cz : p.cz + (cz - p.cz) * 0.12;
    return { x: STOL_MJESTO.x + (par ? p.cx : cx), z: STOL_MJESTO.z + (par ? p.cz : cz), ry: tim ? Math.PI : 0 };
  }
  crtaj() {
    const g = this.g;
    const I = this.I;
    for (const n of this.u.sastav) {
      const M = this.mjesto(n.id);
      if (n.id === this.u.jaId) {
        g.pos.set(M.x, this.y0, M.z);
        g.vel.set(0, 0, 0);
        g.vy = 0;
        g.ry = M.ry;
      } else if (n.bot) this.u.bot(n.id, M.x, M.z, M.ry, { trci: true });
      const r = this.reketi.get(n.id);
      const z = this.zamah?.id === n.id ? steg((g.time - this.zamah.t) / 0.28) : 1;
      const s = n.ekipa ? -1 : 1;
      r.position.set(M.x - STOL_MJESTO.x + s * (0.34 - Math.sin(z * Math.PI) * 0.5), 0.72 + Math.sin(z * Math.PI) * 0.16, M.z - STOL_MJESTO.z + s * (0.42 + Math.sin(z * Math.PI) * 0.22));
      r.rotation.set(0, s * (0.5 - Math.sin(z * Math.PI) * 1.2), s * -0.5);
    }
    // loptica
    const L = I.lopta;
    let P;
    if (L && (I.faza === 'let' || I.faza === 'poslije')) {
      const t = I.t - L.t0;
      P = gdjeLopta(L, Math.min(t, L.p.at(-1)[0] + 0.7));
      const odskoci = L.p.filter((q, i) => i && i < L.p.length - 1 && t > q[0]).length;
      if (odskoci > (this.odskoka || 0)) {
        this.odskoka = odskoci;
        g.audio.tone?.(1250, 0.035, 'square', 0.05);
      }
    } else {
      const M = this.mjesto(I.igrac(I.servira));
      const s = I.servira ? -1 : 1;
      P = { x: M.x - STOL_MJESTO.x, y: 1 + Math.abs(Math.sin(g.time * 3)) * 0.12, z: M.z - STOL_MJESTO.z + s * 0.5 };
    }
    this.lopta.position.set(P.x, P.y, P.z);
    const nadStolom = Math.abs(P.x) < STOL.w / 2 && Math.abs(P.z) < STOL.d / 2;
    this.sjena.position.set(P.x, nadStolom ? STOL.h + 0.006 : 0.07, P.z);
    const mojaL = I.faza === 'let' && I.naPotezu === this.u.jaId && !L.g;
    this.znak.visible = mojaL;
    if (mojaL) {
      this.znak.position.set(L.x, 0.09, (this.tim ? 1 : -1) * (CRTA + 0.35));
      this.znak.material.color.setHex(Math.abs(L.x - this.x) < I.doseg(this.u.jaId) ? 0x9cff7a : 0xffa33a);
    }
  }
  get kret() {
    const v = Math.abs(this.v || 0);
    return { moving: v > 0.4, running: false, speed: v, anim: v > 0.4 ? 'walk' : 'idle' };
  }
  kamera(cam, dt) {
    const s = this.tim ? 1 : -1;
    const usko = cam.aspect < 0.8;
    const O = STOL_MJESTO;
    return this.kam.vodi(cam, dt, { x: O.x + this.x * 0.45, y: this.y0 + (usko ? 4.1 : 3), z: O.z + s * (CRTA + (usko ? 5 : 3.6)), lx: O.x + this.x * 0.2, ly: this.y0 + 0.55, lz: O.z - s * 0.3, rez: 1, brzo: 6 });
  }
  hud() {
    const I = this.I;
    if (this.u.faza === 'kraj') return null;
    const [a, b] = [I.bod[this.tim], I.bod[1 - this.tim]];
    const setovi = I.f.setova > 1 ? ` (${I.set[this.tim]} : ${I.set[1 - this.tim]})` : '';
    const moj = I.naPotezu === this.u.jaId;
    const sad = moj && I.faza === 'let' && !I.lopta.g && Math.abs(I.doUdarca) < I.prozor(this.u.jaId) * 0.5;
    const m = this.tekst && this.g.time < this.tekstDo ? this.tekst
      : I.faza === 'servis' ? (moj ? 'Tvoj servis: [Skok]' : `Servira ${this.u.natjecatelj(I.naPotezu)?.ime}`)
        : I.visoka && moj && !sad ? 'Visoka loptica: spremi smeč!' : sad ? 'SAD! Udari!' : moj ? 'Čekaj da mjera dođe u zeleno…' : 'Vrati se u sredinu';
    let mjera = null;
    if (moj && I.faza === 'let' && !I.lopta.g) {
      const w = I.prozor(this.u.jaId);
      const T = I.lopta.T;
      // zeleno je uži dio prozora u kojem je udarac dobar
      mjera = { k: steg((T - I.doUdarca) / (T + w)), od: (T - w * 0.5) / (T + w), do: Math.min(1, (T + w * 0.5) / (T + w)) };
    }
    return { b: `🏓 ${a} : ${b}${setovi}`, m, mjera };
  }
  ishod(rez) {
    const s = rez.s || this.I.set;
    const z = rez.z || this.I.zadnjiSet || this.I.bod;
    const T = this.tim;
    const rezultat = this.I.f.setova > 1 ? s : z;
    return { pobjeda: s[T] > s[1 - T], opis: `Rezultat ${rezultat[T]} : ${rezultat[1 - T]}.` };
  }
  ugasi() {
    this.g.scene.remove(this.root);
    if (this.g.region === 'divljina') this.u.naPrijavu();
  }
}
