// Olimpijski sportovi u igri: trčanje, skok u dalj, koplje, plivanje, skokovi u vodu i veslanje.
// Jedna klasa za sve discipline. Svaki igrač računa svoj nastup i svima javi samo rezultat, a botove svi
// izračunaju jednako iz sjemena (olimp-logika.js), pa ih nitko ne šalje. Poruke: { k: 'r', l, g } pokušaji i je
// li gotov, { k: 'o', s, v, y } okreti u skoku u vodu.
import * as THREE from 'three';
import { odigraj, DT, PREPONA, PREPONE, TRCANJE_STAZE, KOST, kostiStaze, s2 } from './olimp-logika.js';
import { DISCIPLINE, MJESTO, PAUZA, ukupno, poredak, metaKoplja } from './sport-olimp-pravila.js';
import { camacMesh, kopljeMesh } from './sport-olimp-svijet.js';
import { SportKamera } from './sport-kamera.js';
import { rng } from './sport-logika.js';
import { ZAREZ } from './jezik.js';
import { pomocZa } from './sport-lakse.js';
import { jedinicaSporta } from './sport-varijante.js';

const br = (n, d = 2) => (n == null ? '–' : n.toFixed(d).replace('.', ZAREZ));
const steg = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const POSLIJE_PRVOG = 40; // toliko sekundi nakon prvog igrača u cilju ostali još mogu stići
const STIL = ['', 'pola salta', 'salto', 'salto i pol', 'dva salta', 'dva i pol salta', 'tri salta', 'tri i pol salta', 'četiri salta'];

export class Olimpijska {
  constructor(u) {
    this.u = u;
    this.g = u.g;
    this.id = u.def.id;
    this.D = DISCIPLINE[this.id];
    this.vozi = true;
    this.kam = new SportKamera();
    this.red = u.sastav.map((n) => n.id);
    this.mojRed = Math.max(0, this.red.indexOf(u.jaId));
    this.l = new Map(u.sastav.map((n) => [n.id, { l: [], g: false }])); // rezultati pokušaja
    this.stvari = new Map(); // čamci i koplja
    this.meta = this.id === 'koplje' && u.p.varijanta === 'meta'; // sjeme mete je svima isto
    this.jed = jedinicaSporta(u.def, u.p);
    this.botovi = [];
    u.sastav.forEach((n, i) => n.bot && this.botovi.push(this.bot(n, i)));
    this.pokusaj = 0;
    this.novi();
    if (this.id === 'trcanje' && u.p.staza === 'prepone') this.postaviPrepone();
    if (this.n.kosti?.length) this.postaviKosti();
    this.crtaj(0);
  }
  /** Prepone stoje samo dok traje utrka s preponama. */
  postaviPrepone() {
    this.prepone = new THREE.Group();
    this.prepone.userData.razmakIgnore = true;
    const letva = new THREE.BoxGeometry(0.06, 0.12, 1.1);
    const noga = new THREE.BoxGeometry(0.06, PREPONA.visina, 0.06);
    const bijela = new THREE.MeshLambertMaterial({ color: 0xf6f6f0 });
    const crvena = new THREE.MeshLambertMaterial({ color: 0xe0483c });
    this.red.forEach((id, i) => PREPONE.forEach((x, j) => {
      const p = MJESTO.trcanje(i, this.red.length, x, 0, TRCANJE_STAZE.prepone);
      const h = new THREE.Group();
      const a = new THREE.Mesh(letva, (i + j) % 2 ? crvena : bijela);
      a.position.y = PREPONA.visina;
      h.add(a);
      for (const s of [-0.5, 0.5]) {
        const n = new THREE.Mesh(noga, bijela);
        n.position.set(0, PREPONA.visina / 2, s);
        h.add(n);
      }
      h.position.set(p.x, p.y, p.z);
      h.name = `${i}:${j}`;
      this.prepone.add(h);
    }));
    this.g.scene.add(this.prepone);
  }
  /** „U metu”: krugovi na travnjaku, svako bacanje drugdje. */
  postaviMetu() {
    if (!this.meta) return;
    if (!this.metaMesh) {
      this.metaMesh = new THREE.Group();
      this.metaMesh.userData.razmakIgnore = true;
      [[7, 0xf6f6f0], [4.6, 0x3f8cff], [2.6, 0xffd23f], [1, 0xe0483c]].forEach(([r, color], i) => {
        const k = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
        k.rotation.x = -Math.PI / 2;
        k.position.y = 0.05 + i * 0.015;
        k.renderOrder = 2 + i;
        this.metaMesh.add(k);
      });
      this.g.scene.add(this.metaMesh);
    }
    const p = this.mjesto(this.mojRed, this.n.Z.zalet + metaKoplja(this.u.sjeme, this.pokusaj), 0);
    this.metaMesh.position.set(p.x, p.y, p.z);
  }
  /** „Turbo kosti”: iznad moje i svake druge staze visi po jedna kost na istim mjestima. */
  postaviKosti() {
    const S = TRCANJE_STAZE[this.u.p.staza];
    this.kosti = new THREE.Group();
    this.kosti.userData.razmakIgnore = true;
    const mat = new THREE.MeshLambertMaterial({ color: 0xfff1c9, emissive: 0x6b4a10 });
    const drska = new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8).rotateZ(Math.PI / 2);
    const kugla = new THREE.SphereGeometry(0.12, 8, 6);
    this.red.forEach((id, i) => kostiStaze(S.m).forEach((x, j) => {
      const p = MJESTO.trcanje(i, this.red.length, x, 0, S);
      const h = new THREE.Group();
      h.add(new THREE.Mesh(drska, mat));
      for (const a of [-0.22, 0.22]) for (const b of [-0.08, 0.08]) {
        const k = new THREE.Mesh(kugla, mat);
        k.position.set(a, b, 0);
        h.add(k);
      }
      h.position.set(p.x, p.y + 1.35, p.z);
      h.name = `${i}:${j}`;
      this.kosti.add(h);
    }));
    this.g.scene.add(this.kosti);
  }
  bot(n, i) {
    const p = [];
    let od = 0;
    for (let j = 0; j < this.D.pokusaja; j++) {
      const r = rng(this.u.sjeme + i * 971 + j * 77);
      const o = odigraj(this.D.ruka, this.D.novi(n.s, this.u.p.staza, this.u.sjeme + (this.meta ? 0 : i), this.u.p.varijanta, j), this.u.p.tezina, r);
      if (o.n.ocijeni) o.rezultat = o.n.ocijeni(r);
      p.push({ ...o, od, do: od + o.traje });
      od += o.traje + PAUZA;
    }
    return { n, i, p };
  }
  novi() {
    this.n = this.D.novi(this.u.ja.s, this.u.p.staza, this.u.sjeme + (this.meta ? 0 : this.mojRed), this.u.p.varijanta, this.pokusaj);
    this.n.pomoc = pomocZa(this.u.p);
    this.postaviMetu();
    this.gotovAt = null;
    this.pustio = false;
    this.rez = `${this.pokusaj}`;
  }
  get S() {
    return this.id === 'skokovi' ? this.u.p.staza : this.n.S;
  }
  get v() {
    return this.id === 'plivanje' || this.id === 'veslanje' ? this.n.v : this.n.faza === 'let' ? 0 : this.n.v || 0;
  }

  // ------------------------------------------------------------ poruke i kraj
  javi(kome = '') {
    const m = this.l.get(this.u.jaId);
    this.u.posalji({ k: 'r', l: m.l, g: m.g }, kome);
  }
  primi(od, d) {
    const m = this.l.get(od);
    if (!m) return;
    if (d.k === 'r') {
      m.l = (Array.isArray(d.l) ? d.l : []).slice(0, this.D.pokusaja).map(Number).filter((x) => Number.isFinite(x) && x >= 0);
      m.g = !!d.g;
    } else if (d.k === 'o') m.okret = { s: Number(d.s) || 0, v: Number(d.v) || 0 };
  }
  ponovi(kome) {
    if (this.l.get(this.u.jaId)?.l.length) this.javi(kome);
  }
  otisao(id) {
    this.l.delete(id);
  }
  sviRezultati() {
    const r = {};
    for (const n of this.u.sastav) {
      const b = this.botovi.find((x) => x.n === n);
      if (b) r[n.id] = ukupno(this.id, b.p.map((p) => p.rezultat ?? 0).filter((v) => v || !this.u.def.manje));
      else if (this.l.has(n.id)) r[n.id] = this.l.get(n.id).g ? ukupno(this.id, this.l.get(n.id).l) : null;
    }
    return r;
  }
  provjeriKraj() {
    const ljudi = this.u.sastav.filter((n) => !n.bot && this.l.has(n.id));
    const svi = ljudi.every((n) => this.l.get(n.id).g);
    if (svi) this.sviAt ??= this.g.time;
    // tko stoji ili je izgubio vezu ne smije zadržati ostale
    if (this.D.pokusaja === 1 && ljudi.some((n) => this.l.get(n.id).g)) this.prviAt ??= this.u.t;
    const najdulje = this.D.pokusaja > 1 ? 170 : Math.min(150, (this.prviAt ?? 150) + POSLIJE_PRVOG);
    if ((svi && this.g.time - this.sviAt > 2.2) || this.u.t > najdulje) this.u.zavrsi({ r: this.sviRezultati() });
  }
  zapisi() {
    const n = this.n;
    const m = this.l.get(this.u.jaId);
    if (n.ocijeni) n.ocijeni(Math.random);
    m.l.push(n.rezultat || 0);
    this.gotovAt = this.g.time;
    this.pokusaj++;
    m.g = this.pokusaj >= this.D.pokusaja;
    this.javi();
    const a = this.g.audio;
    if (this.id === 'skokovi') {
      const tuseva = 0.12 + n.prskanje * 0.3;
      a.noise?.(tuseva, 0.3, 700);
      this.pljus(n.prskanje);
      this.ispis = `${this.imeSkoka(n)} · ×${br(n.dd, 1)} · ${n.bomba ? (n.prskanje > 0.75 ? 'KAKVA BOMBA!' : n.prskanje > 0.45 ? 'Dobar pljusak!' : 'Premalo pljuska: padni na trbuh.') : n.prskanje < 0.25 ? 'Savršen ulaz!' : n.nagib > 1 ? 'Au, trbuhom!' : 'Dobar ulaz.'}`;
    } else if (n.prijestup) this.ispis = this.id === 'koplje' ? 'Prijestup! Preko crte.' : 'Prijestup! Preko crte odraza.';
    else if (this.meta) this.ispis = n.rezultat >= 95 ? 'Točno u sredinu!' : `Meta je bila na ${n.meta} m, a koplje je palo na ${br(n.odraz + n.duljina - n.Z.zalet, 1)} m.`;
    else if (this.D.pokusaja > 1) this.ispis = n.zaboravio ? 'Sljedeći put drži [Skok] pred crtom i pusti u zelenom: letjet ćeš dalje.' : `${br(n.rezultat)} m · kut ${Math.round(n.kut)}°`;
    if (n.rezultat && !n.prijestup) a.success?.();
    else a.ui?.();
  }
  imeSkoka(n) {
    const v = n.polaVijaka ? ` + ${n.polaVijaka === 1 ? 'pola vijka' : n.polaVijaka === 2 ? 'vijak' : `${br(n.polaVijaka / 2, 1)} vijka`}` : '';
    return (STIL[Math.min(8, n.polaSalta)] || 'Ravan skok') + v;
  }

  // ------------------------------------------------------------ upravljanje
  noga(n) {
    if (this.u.faza === 'kraj' || this.n.gotov || !this.n.noga) return;
    if (this.u.faza === 'start') return this.prerano();
    if (this.n.faza && this.n.faza !== 'zalet') return;
    const ok = this.n.noga(n);
    this.noga_ = n;
    this.g.audio.tone?.(ok ? (n < 0 ? 150 : 175) : 90, 0.05, 'triangle', 0.09);
  }
  /** Radnja prije znaka: na startu utrke to je krivi start. */
  prerano() {
    if (this.D.start && this.u.t > -1.2 && !this.krivi) {
      this.krivi = true;
      this.g.audio.tone?.(110, 0.3, 'square', 0.1);
    }
  }
  /** Glavni gumb: [Skok] ili gumb na ekranu. */
  glavni(dolje) {
    const n = this.n;
    this.drzi = dolje;
    if (this.u.faza === 'start') return dolje && this.prerano();
    if (this.u.faza !== 'igra' || n.gotov) return;
    const a = this.g.audio;
    if (this.id === 'trcanje') {
      if (dolje && n.skok()) a.tone?.(420, 0.12, 'triangle', 0.1, 0, 200);
    } else if (this.id === 'dalj' || this.id === 'koplje') {
      if (dolje) n.drzi();
      else if (n.pusti()) a.noise?.(0.14, 0.14, this.id === 'koplje' ? 2400 : 900);
    } else if (this.id === 'plivanje') {
      if (!dolje) return;
      const q = n.zaveslaj();
      a.noise?.(0.1, 0.08 + q * 0.1, 800 + q * 700);
      if (n.zadnji != null) this.ocjena(q);
    } else if (this.id === 'veslanje') {
      if (dolje) n.povuci();
      else n.pusti();
    } else if (dolje && n.faza === 'daska') {
      n.odraz();
      a.tone?.(240, 0.16, 'triangle', 0.14, 0, 160);
      this.cekaPustanje = true; // isti pritisak još nije salto
    } else if (dolje) n.drziSalto = true;
    else {
      n.drziSalto = false;
      this.cekaPustanje = false;
    }
  }
  ocjena(q, kasno = false) {
    const niz = this.n.ritam && this.n.zaredom > 1 ? `Savršeno! ×${this.n.zaredom} 🥁` : 'Savršeno!';
    this.bljesak = { t: this.g.time, x: q === 1 ? niz : kasno ? 'Prekasno: pusti u zelenom' : q > 0.5 ? 'Dobro' : 'Prerano' };
  }
  skok() {
    this.tipkaDolje = true;
    this.glavni(true);
    return true;
  }
  gumbi() {
    const n = this.n;
    const L = { id: 'l', icon: '🐾', name: 'Lijeva' };
    const R = { id: 'd', icon: '🐾', name: 'Desna' };
    if (this.id === 'trcanje') return this.u.p.staza === 'prepone' || this.n.kosti.length ? [L, R, { id: 'g', naSkok: true, icon: '⬆️', name: 'Skoči' }] : [L, R];
    if (this.id === 'dalj') return [L, R, { id: 'g', naSkok: true, icon: '🦘', name: 'Odraz' }];
    if (this.id === 'koplje') return [L, R, { id: 'g', naSkok: true, icon: '🎯', name: 'Baci' }];
    if (this.id === 'plivanje') return [{ id: 'g', naSkok: true, icon: '🏊', name: n.faza === 'blok' ? 'Skoči' : n.trebaOkret ? 'Okret' : 'Zaveslaj' }, { id: 'b', icon: '💨', name: 'Udahni', ugasen: n.zrak > 0.85 }];
    if (this.id === 'veslanje') return [{ id: 'g', naSkok: true, icon: '🚣', name: 'Vuci', drzi: true }];
    return [{ id: 'g', naSkok: true, icon: '🤸', name: n.faza === 'daska' ? 'Odraz' : 'Salto', drzi: true }, { id: 'b', icon: '🌀', name: 'Vijak', drzi: true, ugasen: n.faza === 'daska' }];
  }
  radnja(id, dolje) {
    if (id === 'g') this.glavni(dolje);
    else if (id === 'b') {
      if (this.id === 'skokovi') this.n.drziVijak = dolje && this.n.faza === 'let';
      else if (dolje && this.n.udah?.()) this.g.audio.noise?.(0.2, 0.08, 1800);
    } else if (dolje) this.noga(id === 'l' ? -1 : 1);
  }
  kreni() {
    if (this.krivi) this.n.prerano?.();
    if (this.drzi && this.id === 'veslanje') this.n.povuci(); // tko je gumb držao već prije znaka, vuče odmah
  }
  vodi(dt, ix) {
    // palica ili A/D: svaki novi smjer je jedan korak
    const s = Math.abs(ix) > 0.45 ? Math.sign(ix) : 0;
    if (s && s !== this.smjer) this.noga(s);
    this.smjer = s;
    this.ix = ix;
    if (this.tipkaDolje && !this.g.keys.has('Space')) {
      this.tipkaDolje = false;
      this.glavni(false);
    }
  }
  update(dt) {
    const n = this.n;
    const u = this.u;
    if (u.faza === 'igra') {
      if (!n.gotov) {
        // cijelo proteklo vrijeme u malim koracima: botovi idu po satu, pa ni spor mobitel ne smije kasniti za njima
        let jos = u.vise ? u.t - (this.bioT ?? u.t - dt) : dt;
        if (jos > 1) { // igra je bila u pozadini: pas je stajao, a štoperica nije
          if (u.def.manje) n.t += jos - dt;
          jos = dt;
        }
        for (; jos > 1e-4 && !n.gotov; jos -= 0.05) n.korak(Math.min(jos, 0.05), this.ix || 0);
        // zaveslaj je gotov kad igrač pusti, ali i sam od sebe kad predugo vuče
        if (this.id === 'veslanje' && n.zaveslaja > (this.bioZaveslaj || 0)) {
          this.bioZaveslaj = n.zaveslaja;
          this.g.audio.noise?.(0.16, 0.08 + n.zadnji * 0.12, 600);
          this.ocjena(n.zadnji, n.kasno);
        }
        if (n.uzeo && n.uzeo !== this.bioUzeo) {
          this.bioUzeo = n.uzeo;
          this.g.audio.tone?.(660, 0.18, 'triangle', 0.14, 0, 520);
          this.g.effects?.burst?.(this.g.pos.clone().setY(this.g.pos.y + 1), 0xffd76a, 12, 2);
        }
        if (n.srusio && n.srusio !== this.bioSrusio) {
          this.bioSrusio = n.srusio;
          this.g.audio.noise?.(0.12, 0.25, 500);
        }
        if (n.gotov) this.zapisi();
      } else if (!this.l.get(u.jaId).g && this.g.time - this.gotovAt > PAUZA) this.novi();
      if (u.voditelj) this.provjeriKraj();
    }
    this.bioT = u.t;
    this.crtaj(dt);
  }

  // ------------------------------------------------------------ izgled
  mjesto(i, x, y) {
    return MJESTO[this.id](i, this.red.length, x, y, this.S);
  }
  crtaj(dt) {
    const g = this.g;
    const u = this.u;
    const n = this.n;
    const t = Math.max(0, u.t);
    // moj pas: iza cilja još malo istrči
    if (n.gotov && this.gotovAt != null && this.id === 'trcanje') this.iza = Math.min(9, (this.iza || 0) + n.v * dt * Math.max(0, 1 - (this.iza || 0) / 9));
    const M = this.stanjePsa(n, this.mojRed, n.x + (this.iza || 0));
    g.pos.set(M.x, M.y, M.z);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.ry = M.ry;
    g.dog.position.copy(g.pos);
    g.dog.rotation.y = M.ry;
    if (this.id === 'skokovi') {
      this.okreni(g.dog, n.faza === 'let' && !n.gotov ? n.salto : 0, n.vijak, M);
      if (n.faza === 'let' && g.time - (this.javioOkret || 0) > 0.12) {
        this.javioOkret = g.time;
        u.posalji({ k: 'o', s: n.gotov ? 0 : s2(n.salto), v: s2(n.vijak) });
      }
    }
    // botovi: isti nastup po satu utakmice
    for (const b of this.botovi) {
      const P = b.p.find((q) => t <= q.do + PAUZA) || b.p.at(-1);
      const k = steg((t - P.od) / DT, 0, P.put.length - 1);
      const j = Math.floor(k);
      const [x0, y0] = P.put[j];
      const [x1, y1] = P.put[Math.min(j + 1, P.put.length - 1)];
      const v = t > P.od && t < P.do ? (x1 - x0) / DT : 0;
      let x = x0 + (x1 - x0) * (k - j);
      if (this.id === 'trcanje' && t > P.do) x += 9 * (1 - Math.exp(-(t - P.do)));
      const S = this.kaoStanje(P, x, y0 + (y1 - y0) * (k - j), v, t);
      const B = this.stanjePsa(S, b.i, x);
      u.bot(b.n.id, B.x, B.z, B.ry, { y: B.y, trci: v > 4, glatko: false, poza: this.id === 'veslanje' ? 'sit' : null });
      const q = u.psi.get(b.n.id);
      if (q) q.vx = v; // hod nogu bota prati stvarnu brzinu
      b.B = B;
      b.S = S;
      b.brz = v;
    }
    this.crtajStvari(dt);
  }
  /** Bot u trenutku t izgleda kao nastup igrača. */
  kaoStanje(P, x, y, v, t) {
    const leti = this.id === 'dalj' || this.id === 'koplje' ? t > P.do - P.n.trajeLet : false;
    return {
      x, y, v, visina: this.id === 'trcanje' ? y : 0, gotov: t >= P.do, faza: this.id === 'skokovi' ? (x > 0.02 ? 'let' : 'daska') : leti ? 'let' : 'zalet',
      tLet: leti ? Math.min(P.n.trajeLet, t - (P.do - P.n.trajeLet)) : 0, trajeLet: P.n.trajeLet, duljina: P.n.duljina, odraz: P.n.odraz, prijestup: P.n.prijestup, visinaU: (k) => P.n.visinaU(k),
      salto: P.n.salto ? (P.n.salto * Math.max(0, t - P.do + P.traje)) / P.traje : 0, k: 0, zaveslaj: t * 1.1,
    };
  }
  /** Gdje i kako je pas u svijetu. */
  stanjePsa(n, i, x) {
    if (this.id === 'trcanje') return this.mjesto(i, x, n.visina);
    if (this.id === 'dalj') {
      if (n.faza !== 'let' || !n.trajeLet) return this.mjesto(i, x, 0);
      const k = steg(n.tLet / n.trajeLet);
      return this.mjesto(i, n.odraz + n.duljina * k, n.visinaU(k));
    }
    if (this.id === 'koplje') return this.mjesto(i, Math.min(x, 28 + (n.prijestup ? 1 : 0)), 0);
    if (this.id === 'plivanje') return this.mjesto(i, x, n.faza === 'blok' ? 0.75 : n.faza === 'let' ? 0.75 + 2.2 * n.tLet * (0.75 - n.tLet) - n.tLet * 1.55 : x < 0.05 ? 0.75 : -0.42);
    if (this.id === 'veslanje') return this.mjesto(i, x, n.y || 0);
    return n.gotov ? this.mjesto(i, n.x, -0.45) : this.mjesto(i, n.x, n.y);
  }
  /** Okret oko sredine tijela, a ne oko šapa. */
  okreni(mesh, salto, vijak, M) {
    mesh.rotation.order = 'YXZ';
    mesh.rotation.set(salto, M.ry, salto ? vijak : 0);
    if (!salto) return;
    const h = 0.5;
    const c = Math.cos(salto);
    const s = Math.sin(salto);
    mesh.position.set(M.x - Math.sin(M.ry) * s * h, M.y + h - c * h, M.z - Math.cos(M.ry) * s * h);
  }
  stvar(id, napravi) {
    let o = this.stvari.get(id);
    if (!o) {
      o = napravi();
      this.g.scene.add(o);
      this.stvari.set(id, o);
    }
    return o;
  }
  crtajStvari(dt) {
    const g = this.g;
    if (this.id === 'veslanje') {
      for (const [i, id] of this.red.entries()) {
        const P = this.u.gdje(id);
        const o = this.stvar(id, () => camacMesh(i));
        o.visible = !!P;
        if (!P) continue;
        const b = this.botovi.find((x) => x.n.id === id);
        const kurs = id === this.u.jaId ? this.n.kurs : 0;
        o.position.set(P.x, 0.02 + Math.sin(g.time * 1.7 + i) * 0.03, P.z);
        o.rotation.y = Math.PI / 2 + kurs;
        // vesla: moja prate gumb, tuđa se miču u ritmu vožnje
        const k = id === this.u.jaId ? (this.n.vuce ? this.n.k : 1 - this.n.odmor / 0.55 <= 0 ? 1 : this.n.odmor / 0.55) : b && !b.brz ? 0 : 0.5 + 0.5 * Math.sin(g.time * 4 + i);
        o.userData.vesla.forEach((v, j) => (v.rotation.y = (j ? -1 : 1) * (0.55 - k * 1.1)));
      }
    } else if (this.id === 'koplje') {
      const crtajK = (id, i, n) => {
        const o = this.stvar(id, kopljeMesh);
        const k = n.faza === 'let' ? steg(n.tLet / n.trajeLet) : 0;
        const x = n.faza === 'let' ? n.odraz + n.duljina * k : n.x + (n.gotov && n.duljina ? n.duljina : 0.3);
        const p = this.mjesto(i, x, n.faza === 'let' ? n.visinaU(k) : 0.85);
        o.position.set(p.x, p.y, p.z);
        const nagib = n.faza === 'let' ? Math.atan(((4 * n.duljina * Math.tan((n.kut ?? 36) * 0.01745)) / 4 / Math.max(1, n.duljina)) * (1 - 2 * k)) : 0.2;
        o.rotation.set(-nagib, Math.PI / 2, 0, 'YXZ');
      };
      crtajK(this.u.jaId, this.mojRed, this.n);
      for (const b of this.botovi) crtajK(b.n.id, b.i, { ...b.S, kut: 36 });
    } else if (this.id === 'skokovi') {
      for (const n of this.u.sastav) {
        const m = this.l.get(n.id)?.okret;
        const r = !n.bot && n.id !== this.u.jaId && g.remotes.get(n.id);
        if (r && m) {
          r.mesh.rotation.order = 'YXZ';
          r.mesh.rotation.x = m.s;
          r.mesh.rotation.z = m.s ? m.v : 0;
        }
      }
      for (const b of this.botovi) {
        const q = this.u.psi.get(b.n.id);
        if (!q) continue;
        q.mesh.rotation.order = 'YXZ';
        q.mesh.rotation.x = b.S.faza === 'let' && !b.S.gotov ? b.S.salto : 0;
      }
    }
    if (this.kosti) for (const h of this.kosti.children) {
      const [i, j] = h.name.split(':').map(Number);
      const b = i === this.mojRed ? null : this.botovi.find((q) => q.i === i);
      h.visible = i === this.mojRed ? !this.n.uzete.includes(j) : !(b && b.p[0].n.uzete.includes(j) && b.S?.x > KOST.prva + j * KOST.razmak);
      h.rotation.y = g.time * 2.4 + j;
    }
    if (this.prepone) for (const h of this.prepone.children) {
      const [i, j] = h.name.split(':').map(Number);
      const srusena = i === this.mojRed ? this.n.srusene.includes(j) : this.botovi.some((b) => b.i === i && b.p[0].n.srusene.includes(j) && b.S?.x > PREPONE[j]);
      h.rotation.z += ((srusena ? -1.45 : 0) - h.rotation.z) * Math.min(1, dt * 14);
    }
    // pjena i pijesak
    if (this.id === 'plivanje' && dt && Math.random() < 0.35) {
      const P = this.u.gdje(this.red[Math.floor(Math.random() * this.red.length)]);
      if (P && P.y < 1.2 && this.u.faza === 'igra') g.effects?.burst?.(new THREE.Vector3(P.x, 1.36, P.z), 0xf2fbff, 3, 1);
    }
    if (this.id === 'dalj' && this.n.gotov && this.n.duljina && this.pijesak !== this.pokusaj) {
      this.pijesak = this.pokusaj;
      g.effects?.burst?.(g.pos.clone(), 0xe8cf94, 16, 2);
    }
  }
  pljus(q) {
    const p = this.mjesto(this.mojRed, this.n.x, 0.1);
    this.g.effects?.burst?.(new THREE.Vector3(p.x, p.y, p.z), 0xe4f6ff, Math.round(8 + q * 40), 2 + q * 3);
  }
  get poza() {
    return this.id === 'veslanje' ? 'sit' : null;
  }
  get kret() {
    const n = this.n;
    const v = this.id === 'veslanje' ? 0 : this.v;
    const leti = (n.let || 0) > 0 || ((this.id === 'dalj' || this.id === 'skokovi' || this.id === 'plivanje') && n.faza === 'let' && !n.gotov);
    const pliva = (this.id === 'plivanje' && n.faza === 'voda') || (this.id === 'skokovi' && n.gotov);
    if (this.id === 'veslanje') return { moving: false, running: false, speed: 0, anim: 'sit' };
    return { moving: v > 0.4 && !leti, running: v > 4 && !pliva, speed: v, airborne: leti, swimming: pliva, anim: pliva ? 'swim' : leti ? 'jump' : v > 4 ? 'run' : v > 0.4 ? 'walk' : 'idle' };
  }
  kamera(cam, dt) {
    const p = this.g.pos;
    const s = Math.sin(this.g.ry);
    const c = Math.cos(this.g.ry);
    // iza psa (nazad), sa strane (desno) i iznad; gleda malo naprijed
    const k = (nazad, desno, gore, naprijed, visina, brzo, sad = p) => this.kam.vodi(cam, dt, {
      x: sad.x - s * nazad - c * desno, y: sad.y + gore, z: sad.z - c * nazad + s * desno, lx: sad.x + s * naprijed, ly: sad.y + visina, lz: sad.z + c * naprijed, rez: this.rez, brzo,
    });
    const usko = cam.aspect < 0.8 ? 1.25 : 1;
    if (this.id === 'trcanje') return k(5.6 * usko, 0.9, 3.5, 5, 0.4, 12);
    if (this.id === 'dalj') return k(5 * usko, 1.6, 3, 4, 0.5, 12);
    if (this.id === 'koplje') {
      const o = this.stvari.get(this.u.jaId);
      if (this.n.faza === 'let' && o) return k(9, 5, 4, 5, 0, 7, o.position); // kamera prati koplje
      return k(5.4 * usko, 1.4, 3, 6, 0.6, 12);
    }
    if (this.id === 'plivanje') return this.kam.vodi(cam, dt, { ...this.uzBazen(p, usko), rez: `${this.rez}${this.n.duzina}`, brzo: 8 });
    if (this.id === 'veslanje') return k(7.5 * usko, 1.5, 4.2, 9, 0, 7);
    // skok u vodu: sa strane, cijeli let u kadru
    const y0 = 1.3;
    return this.kam.vodi(cam, dt, { x: p.x + s * 4.5 - c * 9.5 * usko, y: Math.max(y0 + 1.6, p.y + 0.8), z: p.z + c * 4.5 + s * 9.5 * usko, lx: p.x, ly: Math.max(y0, p.y), lz: p.z, rez: this.rez, brzo: 14 });
  }
  uzBazen(p, usko) {
    const s = Math.sign(Math.sin(this.g.ry)) || 1;
    return { x: p.x - s * 6 * usko, y: 1.3 + 4.4 * usko, z: p.z + 1.4, lx: p.x + s * 4.5, ly: 1.2, lz: p.z - 0.6 };
  }

  // ------------------------------------------------------------ ploča
  mojeMjesto() {
    const P = this.n;
    let m = 1;
    for (const b of this.botovi) if ((b.S?.x || 0) > P.x || (P.gotov && b.p[0].rezultat < P.rezultat)) m++;
    for (const n of this.u.sastav) {
      if (n.bot || n.id === this.u.jaId || !this.l.has(n.id)) continue;
      const Q = this.u.gdje(n.id);
      const S = this.id === 'plivanje' && this.S.m > 50 ? null : Q;
      if (S && (S.x - this.g.pos.x) > 0.3) m++;
    }
    return m;
  }
  /** Mjera ritma šapa: zeleno je tempo pune brzine, a uz pomoć je bliži. */
  mjeraTempa(umor = false) {
    const puno = this.n.pomoc.tempo * 1.2;
    return { k: steg(this.n.tempo / puno), od: umor ? 0.66 : 0.76, do: umor ? 0.82 : 1, sad: false };
  }
  hud() {
    const u = this.u;
    const n = this.n;
    if (u.faza === 'kraj') return null;
    const mojL = this.l.get(u.jaId).l;
    if (n.gotov) {
      if (this.D.pokusaja === 1) return { b: `${br(n.rezultat)} s`, m: 'Cilj! Čekamo ostale.' };
      return { b: this.id === 'skokovi' ? `${br(n.rezultat, 1)} bodova` : this.meta && !n.prijestup ? `${n.rezultat} bodova` : n.prijestup ? 'Ne vrijedi' : `${br(n.rezultat)} m`, m: `${this.ispis}${n.ocjene ? ` · Suci: ${n.ocjene.map((x) => br(x, 1)).join('  ')}` : ''}` };
    }
    const bl = this.bljesak && this.g.time - this.bljesak.t < 0.5 ? this.bljesak.x : '';
    if (this.id === 'trcanje') {
      const m = this.kriviTekst() || (n.turbo > 0 ? 'Turbo kost!' : n.kosti.length ? 'Lijeva pa desna šapa, a ispod kosti: [Skok]' : n.S.prepone ? 'Lijeva pa desna šapa, preko prepone: [Skok]' : 'Lijeva pa desna šapa, što ravnomjernije!');
      return { b: `${br(u.t, 1)} s · ${this.mojeMjesto()}. mjesto`, m, k: n.x / n.S.m, mjera: this.mjeraTempa(n.umor) };
    }
    if (this.id === 'dalj' || this.id === 'koplje') {
      const [a, b] = n.zeleno;
      const kut = n.faza !== 'zalet';
      const naj = ukupno(this.id, mojL);
      return {
        b: `Pokušaj ${this.pokusaj + 1}/${this.D.pokusaja}${this.meta ? ` · meta ${n.meta} m` : ''}${naj ? ` · ${this.meta ? `${naj} bodova` : `${br(naj)} m`}` : ''}`,
        m: kut ? `Kut ${Math.round(n.kut)}°, pusti u zelenom!` : n.doCrte > 9 ? 'Zalet: lijeva pa desna šapa' : `Do crte ${Math.max(0, n.doCrte).toFixed(0)} m. Drži [Skok]!`,
        mjera: kut ? { k: n.kut / n.Z.najKut, od: a / n.Z.najKut, do: b / n.Z.najKut } : this.mjeraTempa(),
      };
    }
    if (this.id === 'plivanje') {
      const [a, b] = n.zeleno;
      const m = this.kriviTekst() || bl || (n.faza === 'blok' ? 'Skoči: [Skok]' : n.zrak < 0.2 ? 'Udahni!' : n.trebaOkret && !n.okrenuo ? 'Okret: [Skok]' : 'Zaveslaj u zelenom: [Skok]');
      return { b: `${br(u.t, 1)} s · ${this.mojeMjesto()}. mjesto`, m: `${m} · zrak ${Math.round(n.zrak * 100)} %`, k: n.x / n.S.m, mjera: n.faza === 'voda' ? { k: steg(n.fi / 1.2), od: a / 1.2, do: b / 1.2 } : null };
    }
    if (this.id === 'veslanje') {
      const [a, b] = n.zeleno;
      const m = this.kriviTekst() || (n.udario && n.t - n.udario < 1.2 ? 'Bova! Kormilari lijevo i desno' : bl || (n.dah < 0.2 ? 'Umor! Veslaj polako.' : n.vuce ? 'Pusti u zelenom!' : n.odmor > 0 ? 'Vesla se vraćaju…' : 'Drži [Skok] i povuci'));
      return { b: `${br(u.t, 1)} s · ${this.mojeMjesto()}. mjesto`, m, k: n.x / n.S.m, mjera: { k: steg(n.k / 1.15), od: a / 1.15, do: b / 1.15 } };
    }
    const [a, b] = n.zeleno;
    const zbroj = ukupno(this.id, mojL);
    // kako bi pas ušao u vodu da sada pusti salto: sredina mjere je ravno, a krajevi su na trbuh ili leđa
    const ulaz = n.faza === 'daska' ? 0 : (((n.ulazAko / Math.PI + 0.5) % 1) + 1) % 1;
    const pusti = ulaz > 0.4 && ulaz < 0.6;
    return {
      b: `Skok ${this.pokusaj + 1}/${this.D.pokusaja}${zbroj ? ` · ${br(zbroj, 1)}` : ''}`,
      m: n.faza === 'daska' ? 'Odraz u zelenom: [Skok]' : n.bomba ? 'Bomba! Vrti salto pa padni na trbuh.' : n.drziSalto && pusti ? 'Pusti sada!' : `Salto: drži [Skok] · vijak: drži 🌀`,
      mjera: n.faza === 'daska' ? { k: n.mjera, od: a, do: b } : { k: ulaz, od: n.bomba ? 0.86 : 0.4, do: n.bomba ? 1 : 0.6 },
    };
  }
  kriviTekst() {
    return this.krivi && this.n.kazna > 0 ? 'Krivi start! Čekaj trenutak.' : '';
  }
  ishod(rez) {
    const r = rez.r || {};
    const moj = r[this.u.jaId] ?? null;
    const l = poredak(this.u.def, r);
    const jed = this.jed;
    const ispis = (v) => (v == null ? 'bez rezultata' : `${this.meta ? v : br(v)} ${jed}`);
    if (this.u.p.nacin === 'sam') {
      const M = this.D.medalje[this.u.p.varijanta] || this.D.medalje[this.u.p.staza] || Object.values(this.D.medalje)[0];
      const z = moj ? M.filter((x) => (this.u.def.manje ? moj <= x : moj >= x)).length : 0;
      return { zvjezdice: z, ...(moj ? { rezultat: moj } : {}), opis: `Rezultat: ${ispis(moj)}.` };
    }
    const prvi = l[0];
    const ime = this.u.natjecatelj(prvi?.id)?.ime || '';
    const mjesto = l.findIndex((x) => x.id === this.u.jaId) + 1 || l.length;
    return { mjesto: moj ? mjesto : l.length, od: l.length, ...(moj ? { rezultat: moj } : {}), opis: `Rezultat: ${ispis(moj)}.${prvi && prvi.id !== this.u.jaId ? ` Prvi: ${ime}, ${ispis(prvi.v)}.` : ''}` };
  }
  ugasi() {
    for (const o of this.stvari.values()) this.g.scene.remove(o);
    for (const o of [this.prepone, this.kosti, this.metaMesh]) if (o) this.g.scene.remove(o);
    const okrenuti = [this.g.dog, ...[...this.g.remotes.values()].map((r) => r.mesh)];
    for (const m of okrenuti) m.rotation.set(0, m.rotation.y, 0, 'XYZ');
    if (this.g.region === 'divljina') this.u.naPrijavu();
  }
}
