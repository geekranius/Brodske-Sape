// Natjecanja u letenju: utrka aviona kroz kolutove i zmajem na metu. Sam let vodi letenje.js (game.letenje),
// ovdje su start, botovi, poredak i kraj. Pravila i staze su u sport-letenje-pravila.js.
import * as THREE from 'three';
import { napraviAvion, napraviZmaj, napraviKolutove, SJEDALO } from './letenje-modeli.js';
import { noviAvion, noviZmaj, krozKolut, BOJE_UTRKE, ZMAJ } from './letenje-podaci.js';
import {
  STAZE_LETA, startUtrke, putanja, botAviona, putBota, vrijemeBota, poredakUtrke, medaljaUtrke, sjemeBota,
  KOLA, META_SPORT, startZmaja, bodoviSlijetanja, letoviBota, KOLO_S, LET_S, zvjezdiceZmaja, zbrojLetova, velicinaKoluta, AVIONI, ZMAJEVI,
} from './sport-letenje-pravila.js';
import { voziloBota } from './vozila-podaci.js';
import { pomocZa } from './sport-lakse.js';
import { ZAREZ } from './jezik.js';

const sek = (t) => t.toFixed(1).replace('.', ZAREZ);
const CEKAJ = 45; // toliko sekundi nakon prvog igrača ostali još mogu završiti
const V = new THREE.Vector3();

/** Zajedničko: mjesto na startu, tko je gotov, kraj i povratak na tlo. */
class Let {
  constructor(u, def) {
    this.u = u;
    this.g = u.g;
    this.def = def;
    this.L = this.g.letenje;
    this.w = this.g.worlds.divljina;
    this.tlo = (x, z) => this.w.groundHeight(x, z);
    this.ja = u.sastav.indexOf(u.ja);
    this.model = u.sastav[this.ja]?.vozilo || ''; // avion ili zmaj iz garaže
    this.rez = {}; // id → rezultat igrača (ljudi)
    this.letjelice = new Map();
  }
  get ljudi() {
    return this.u.sastav.filter((n) => !n.bot);
  }
  /** Letjelica bota visi na botu, pa se miče zajedno s njim. */
  letjelica(id, napravi) {
    const b = this.u.psi.get(id);
    if (!b) return null;
    let m = this.letjelice.get(id);
    if (!m) {
      m = napravi();
      b.mesh.add(m);
      b.mesh.rotation.order = 'YXZ';
      this.letjelice.set(id, m);
    }
    return { b, m };
  }
  gotov(d) {
    this.rez[this.u.jaId] = d;
    this.u.posalji({ r: d });
    this.provjeriKraj();
  }
  primi(od, d) {
    if (d.r) {
      this.rez[od] = d.r;
      this.provjeriKraj();
    }
  }
  ponovi(kome) {
    const r = this.rez[this.u.jaId];
    if (r) this.u.posalji({ r }, kome);
  }
  otisao(id) {
    delete this.rez[id];
    this.u.sastav = this.u.sastav.filter((n) => n.id !== id);
    this.provjeriKraj();
  }
  postaoVoditelj() {
    this.provjeriKraj();
  }
  /** Voditelj završava kad su svi igrači gotovi ili kad im istekne vrijeme. */
  provjeriKraj() {
    const { u } = this;
    if (!u.voditelj || u.faza !== 'igra' || u.t < (this.najkrace || 0)) return;
    const gotovi = this.ljudi.filter((n) => this.gotovJe(this.rez[n.id]));
    if (gotovi.length) this.prviGotovAt ??= u.t;
    if (gotovi.length < this.ljudi.length && u.t < this.najdulje && !(gotovi.length && u.t > this.prviGotovAt + CEKAJ)) return;
    u.zavrsi({ svi: this.rezultati() });
  }
  naTlo() {
    const g = this.g;
    this.L.natjecaj = null;
    this.L.prekini();
    if (g.region !== 'divljina' || g.disposed) return;
    const p = this.def.prijava;
    const x = p.x + this.u.uRedu; // psi jedan pokraj drugoga
    g.pos.set(x, this.tlo(x, p.z - 2) + 0.1, p.z - 2);
    g.vel.set(0, 0, 0);
    g.grounded = true;
    g.snapCamera = true;
  }
  ugasi() {
    for (const m of this.letjelice.values()) m.removeFromParent();
    this.letjelice.clear();
    this.naTlo();
  }
}

// ------------------------------------------------------------------ utrka aviona
export class UtrkaAviona extends Let {
  constructor(u) {
    super(u, AVIONI);
    this.staza = STAZE_LETA[u.p.staza] || STAZE_LETA.krug;
    this.najdulje = this.staza.bronca + 60;
    this.k = 0; // sljedeći kolut
    this.kolutova = {}; // drugi igrači: koliko su ih prošli
    this.kol = napraviKolutove(this.tlo, this.staza.kolutovi);
    this.kol.visible = true;
    this.puta = velicinaKoluta(pomocZa(u.p).sire, u.p.varijanta);
    for (const o of this.kol.children) o.scale.setScalar(this.puta);
    this.w.root.add(this.kol);
    this.boje();
    this.moja = putanja(this.staza, this.ja, this.tlo);
    this.botovi = u.sastav.flatMap((n, i) => {
      if (!n.bot) return [];
      const B = botAviona(n.s, u.p.tezina, sjemeBota(u.sjeme, i));
      const P = putanja(this.staza, i, this.tlo);
      return [{ id: n.id, i, vozilo: voziloBota('avion', u.sjeme, i), B, P, t: vrijemeBota(B, P.duljina), nagib: 0, y: null }];
    });
    this.L.natjecaj = { ceka: true, hud: () => this.stanje(), zmajSletio() {} };
    const S = startUtrke(this.ja);
    this.L.kreni('avion', noviAvion(S.x, S.z, S.ry, this.tlo(S.x, S.z), this.model), this.ja % BOJE_UTRKE.length);
    this.L.paliMotor();
    this.g.snapCamera = true;
    this.crtajBotove(0);
  }
  kreni() {
    this.L.natjecaj.ceka = false;
    this.L.v && (this.L.v.uputa = 0);
  }
  boje() {
    this.kol.children.forEach((o, i) => {
      const [prsten, sjaj] = o.children;
      o.visible = i >= this.k && i < this.k + 5;
      prsten.material.color.setHex(i === this.k ? 0xffc21f : 0xffffff);
      sjaj.visible = i === this.k;
    });
  }
  gotovJe(r) {
    return r?.t != null;
  }
  update(dt) {
    const { u, L } = this;
    this.crtajBotove(dt);
    if (u.faza === 'igra') {
      // tko je nekako ostao bez aviona (brzo putovanje), nastavlja od zadnjeg koluta
      if (!L.vozi) this.vratiUZrak();
      // tko sleti ili zapne usred utrke, ne mora tražiti pistu: avion se opet digne kod zadnjeg koluta
      const { naTlu } = L.v.s;
      this.bioGore ||= !naTlu;
      this.naTluS = naTlu ? (this.naTluS || 0) + dt : 0;
      if (this.naTluS > (this.bioGore ? 3 : 15)) {
        this.naTluS = 0;
        this.vratiUZrak();
        L.toast('🛩️', 'Opet si u zraku!', 'Drži [Gas] i prati zlatni kolut.', 3500);
      }
      this.tickKolut();
      this.provjeriKraj();
    }
  }
  vratiUZrak() {
    const l = this.staza.kolutovi;
    const b = l[Math.min(this.k, l.length - 1)];
    const a = this.k ? l[Math.min(this.k, l.length - 1) - 1] : { ...startUtrke(this.ja), h: b.h };
    const s = noviAvion(a.x, a.z, Math.atan2(b.x - a.x, b.z - a.z), Math.max(0, this.tlo(a.x, a.z)) + a.h, this.model);
    this.L.kreni('avion', Object.assign(s, { naTlu: false, v: 27 }), this.ja % BOJE_UTRKE.length);
    this.g.snapCamera = true;
  }
  tickKolut() {
    const { u, g } = this;
    const l = this.staza.kolutovi;
    if (this.k >= l.length || !this.L.v) return;
    const o = this.kol.children[this.k];
    const { s } = this.L.v;
    o.scale.setScalar(this.puta * (1 + Math.sin(g.time * 5) * 0.035));
    if (s.naTlu || !krozKolut(s, l[this.k], o.position.y, this.puta)) return;
    this.k++;
    this.boje();
    this.L.ton(440 * 2 ** ((this.k % 12) / 12), 0.25, 'triangle', 0.16);
    this.L.ton(660 * 2 ** ((this.k % 12) / 12), 0.25, 'sine', 0.1, 0.08);
    g.effects.burst(V.set(s.x, s.y + 1, s.z), 0xffd23f, 18, 6);
    if (this.k < l.length) {
      u.posalji({ k: this.k });
      return;
    }
    g.effects.confetti(V.set(s.x, s.y + 1, s.z));
    const t = Math.round(u.t * 100) / 100;
    this.vrijeme = t;
    this.gotov({ t, k: this.k });
  }
  primi(od, d) {
    if (d.k) this.kolutova[od] = d.k;
    super.primi(od, d);
  }
  crtajBotove(dt) {
    const { u } = this;
    const t = Math.max(0, u.t);
    for (const b of this.botovi) {
      const put = putBota(b.B, t);
      const p = b.P.na(Math.min(put, b.P.duljina));
      if (put > b.P.duljina) {
        // iza cilja leti ravno i diže se, da ne visi u zraku
        const vise = Math.min(400, put - b.P.duljina);
        p.x += Math.sin(p.ry) * vise;
        p.z += Math.cos(p.ry) * vise;
        p.y += vise * 0.22;
      }
      const zrak = put > 28;
      u.bot(b.id, p.x, p.z, p.ry, { y: p.y + SJEDALO, poza: 'sit', glatko: dt > 0 });
      const q = this.letjelica(b.id, () => napraviAvion(b.i % BOJE_UTRKE.length, false, b.vozilo));
      if (!q) continue;
      const k = 1 - Math.exp(-dt * 4);
      b.nagib += ((zrak ? THREE.MathUtils.clamp(-p.zavoj * 5, -0.7, 0.7) : 0) - b.nagib) * k;
      const penje = b.y == null || dt <= 0 ? 0 : (p.y - b.y) / dt;
      b.y = p.y;
      b.kut = (b.kut || 0) + (THREE.MathUtils.clamp(-penje * 0.03, -0.35, 0.35) - (b.kut || 0)) * k;
      q.b.mesh.rotation.x = b.kut;
      q.b.mesh.rotation.z = b.nagib;
      q.m.userData.update(dt, u.faza === 'start' ? 4 : 25);
    }
  }
  /** Koliko je natjecatelj prešao, u metrima moje staze. */
  napredak(k, P) {
    const d = this.moja.doKoluta;
    if (k >= d.length) return 1e6;
    const c = this.staza.kolutovi[k];
    return Math.max(k ? d[k - 1] : 0, d[k] - Math.hypot(P.x - c.x, P.z - c.z));
  }
  mjestoSad() {
    if (this.vrijeme != null) {
      const brzi = this.botovi.filter((b) => b.t < this.vrijeme).length + this.ljudi.filter((n) => n.id !== this.u.jaId && this.rez[n.id]?.t < this.vrijeme).length;
      return brzi + 1;
    }
    const ja = this.napredak(this.k, this.g.pos);
    let n = 1;
    for (const b of this.botovi) if ((putBota(b.B, Math.max(0, this.u.t)) / b.P.duljina) * this.moja.duljina > ja) n++;
    for (const i of this.ljudi) {
      if (i.id === this.u.jaId) continue;
      const P = this.u.gdje(i.id);
      if (this.rez[i.id]?.t != null || (P && this.napredak(this.kolutova[i.id] || 0, P) > ja)) n++;
    }
    return n;
  }
  stanje() {
    const { u } = this;
    const od = u.sastav.length;
    if (this.vrijeme != null) {
      const mj = od > 1 ? ` · ${this.mjestoSad()}. mjesto` : '';
      return `🏁 ${sek(this.vrijeme)} s${mj}`;
    }
    return `${od > 1 ? `${this.mjestoSad()}/${od} · ` : ''}⭕ ${this.k}/${this.staza.kolutovi.length} · ${sek(Math.max(0, u.t))} s`;
  }
  hud() {
    return null; // sve piše na mjeraču leta
  }
  cilj() {
    const c = this.staza.kolutovi[this.k];
    return c ? { x: c.x, z: c.z, label: `kolut ${this.k + 1}/${this.staza.kolutovi.length}` } : null;
  }
  rezultati() {
    const svi = {};
    for (const n of this.ljudi) svi[n.id] = this.rez[n.id] || { t: null, k: n.id === this.u.jaId ? this.k : this.kolutova[n.id] || 0 };
    for (const b of this.botovi) svi[b.id] = { t: Math.round(b.t * 100) / 100, k: this.staza.kolutovi.length };
    return svi;
  }
  ishod(rez) {
    const svi = rez.svi || {};
    const moj = svi[this.u.jaId] || {};
    const opis = moj.t != null ? `Tvoje vrijeme: ${sek(moj.t)} s.` : `Kolutova: ${moj.k || 0} od ${this.staza.kolutovi.length}.`;
    const o = { opis, ...(moj.t != null ? { rezultat: moj.t } : {}) };
    if (this.u.p.nacin === 'sam') return { ...o, zvjezdice: medaljaUtrke(this.staza, moj.t) };
    const l = poredakUtrke(svi);
    return { ...o, mjesto: l.indexOf(this.u.jaId) + 1 || l.length, od: l.length };
  }
  ugasi() {
    this.kol.removeFromParent();
    super.ugasi();
  }
}

// ------------------------------------------------------------------ zmajem na metu
export class ZmajNaMetu extends Let {
  constructor(u) {
    super(u, ZMAJEVI);
    this.najdulje = 200;
    this.bodovi = [];
    this.S = startZmaja(this.ja);
    this.botovi = u.sastav.flatMap((n, i) => (n.bot ? [{ id: n.id, i, vozilo: voziloBota('zmaj', u.sjeme, i), S: startZmaja(i), letovi: letoviBota(n.s, u.p.tezina, sjemeBota(u.sjeme, i)) }] : []));
    this.najkrace = this.botovi.length ? KOLO_S * (KOLA - 1) + LET_S + u.sastav.length * 0.8 : 0; // i botovi odlete svoje
    this.L.natjecaj = { ceka: false, hud: () => this.stanje(), zmajSletio: (sto, s) => this.sletio(sto, s) };
    this.naStart();
    this.crtajBotove(0);
  }
  naStart() {
    const g = this.g;
    g.pos.set(this.S.x, this.tlo(this.S.x, this.S.z), this.S.z);
    g.vel.set(0, 0, 0);
    g.ry = this.S.ry;
    g.yaw = g.ry + Math.PI;
    g.grounded = true;
    g.snapCamera = true;
  }
  kreni() {
    this.poleti();
  }
  poleti() {
    this.naStart();
    this.L.kreni('zmaj', noviZmaj(this.S.x, this.S.z, this.S.ry, this.g.pos.y, this.L.pilot(), ZMAJ.vitlo, this.model), this.ja % 4);
    this.g.audio.noise?.(0.5, 0.16, 900);
    this.opetAt = null;
  }
  sletio(sto, s) {
    const { g, u } = this;
    const d = Math.hypot(s.x - META_SPORT.x, s.z - META_SPORT.z);
    const b = bodoviSlijetanja(d, this.L.pilot().preciznost, pomocZa(u.p).sire);
    g.pos.y = this.tlo(g.pos.x, g.pos.z);
    g.grounded = true;
    if (u.faza !== 'igra') return;
    this.bodovi.push(b);
    if (b >= 85) g.effects.confetti(V.set(g.pos.x, g.pos.y + 1, g.pos.z));
    this.L.ton(b >= 60 ? 780 : 330, 0.3, 'triangle', 0.16);
    this.L.toast('🎯', `${b} bodova`, `${sek(d)} m od sredine.`, 2600);
    if (this.bodovi.length < KOLA) {
      this.opetAt = u.t + 2.6;
      u.posalji({ r: { b: this.zbroj, n: this.bodovi.length } });
      this.rez[u.jaId] = { b: this.zbroj, n: this.bodovi.length };
    } else this.gotov({ b: this.zbroj, n: KOLA });
  }
  get zbroj() {
    return zbrojLetova(this.bodovi, this.u.p.varijanta);
  }
  gotovJe(r) {
    return r?.n >= KOLA;
  }
  update(dt) {
    const { u } = this;
    this.crtajBotove(dt);
    if (u.faza !== 'igra') return;
    if (this.opetAt != null && u.t >= this.opetAt) this.poleti();
    else if (this.opetAt == null && this.bodovi.length < KOLA && !this.L.vozi) this.poleti(); // brzo putovanje usred leta
    this.provjeriKraj();
  }
  brzina() {
    return this.opetAt != null ? 0.6 : 1;
  }
  crtajBotove(dt) {
    const { u } = this;
    for (const b of this.botovi) {
      const t = u.t - b.i * 0.8;
      const kolo = Math.floor(t / KOLO_S);
      const f = t < 0 || kolo >= KOLA ? (t < 0 ? 0 : 1) : Math.min(1, (t - kolo * KOLO_S) / LET_S);
      const c = b.letovi[Math.max(0, Math.min(KOLA - 1, kolo))];
      const leti = f > 0 && f < 1;
      const x = b.S.x + (c.x - b.S.x) * f;
      const z = b.S.z + (c.z - b.S.z) * f;
      const h = leti ? 30 * Math.min(1, f * 6) ** 0.8 * (1 - f ** 1.6) : 0;
      u.bot(b.id, x, z, b.S.ry, { y: leti ? this.tlo(x, z) + h : null, poza: leti ? 'jump' : f >= 1 ? 'sit' : null, glatko: dt > 0 && b.kolo === kolo });
      b.kolo = kolo;
      const q = this.letjelica(b.id, () => napraviZmaj(b.i, b.vozilo));
      if (!q) continue;
      q.m.visible = leti || t < 0;
      q.b.mesh.rotation.z = leti ? Math.sin(t * 1.3 + b.i) * 0.12 : 0;
    }
  }
  /** Bodovi koje je bot do sada skupio. */
  bodoviBota(b, svi = false) {
    const n = svi ? KOLA : Math.max(0, Math.min(KOLA, Math.floor((this.u.t - b.i * 0.8 - LET_S) / KOLO_S) + 1));
    return zbrojLetova(b.letovi.slice(0, n).map((l) => l.b), this.u.p.varijanta);
  }
  stanje() {
    return `🎯 ${Math.min(KOLA, this.bodovi.length + 1)}/${KOLA} · ${this.zbroj}`;
  }
  hud() {
    if (this.L.vozi) return null;
    const drugi = [...this.botovi.map((b) => [this.u.natjecatelj(b.id)?.ime, this.bodoviBota(b)]), ...this.ljudi.filter((n) => n.id !== this.u.jaId).map((n) => [n.ime, this.rez[n.id]?.b || 0])];
    return { b: `🎯 ${this.zbroj}`, m: drugi.sort((a, b) => b[1] - a[1]).map(([ime, n]) => `${ime} ${n}`).join(' · ') };
  }
  cilj() {
    return this.L.v ? { x: META_SPORT.x, z: META_SPORT.z, label: 'meta' } : null;
  }
  rezultati() {
    const svi = {};
    for (const n of this.ljudi) svi[n.id] = this.rez[n.id] || { b: 0, n: 0 };
    for (const b of this.botovi) svi[b.id] = { b: this.bodoviBota(b, true), n: KOLA };
    return svi;
  }
  ishod(rez) {
    const svi = rez.svi || {};
    const b = svi[this.u.jaId]?.b || 0;
    const o = { rezultat: b, opis: `Ukupno ${b} od ${zbrojLetova(Array(KOLA).fill(100), this.u.p.varijanta)} bodova.` };
    if (this.u.p.nacin === 'sam') return { ...o, zvjezdice: zvjezdiceZmaja(b) };
    const l = Object.values(svi);
    return { ...o, mjesto: 1 + l.filter((r) => (r.b || 0) > b).length, od: l.length };
  }
}
