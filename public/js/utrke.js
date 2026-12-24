// Utrke u Sportskom svijetu: auti, motori i bicikli za do osam vozača, ljudi i botova zajedno.
// Odabir, odbrojavanje, statse i nagradu daje sport.js; vožnja i botovi su u utrke-pravila.js,
// staze u utrke-staze.js, izgled u utrke-modeli.js.
// Svaki igrač računa svoje vozilo, a voditelj i botove. Preko mreže ide:
//  • { v: [...], b: [[...]] }  moje vozilo i (samo voditelj) botovi, osam puta u sekundi
//  • { e: {...} }              događaj: iskorištena stvar, dignuta sapunica ili cilj
// Tko ne vozi, iz poruke "obj" utv_ID zna koje vozilo treba nacrtati pod psom (Gledatelji).
import * as THREE from 'three';
import { TRKALISTE, tockaStaze, nadjiNaStazi, kut, staza } from './utrke-staze.js';
import { Utrka, VOZILA, STVARI, PR, MEDALJE, razinaNaboja, novoVozilo, brojke as brojkeVozila } from './utrke-pravila.js';
import { napraviVozilo, napraviStvari, mjestoPrijave, BOJE_VOZILA } from './utrke-modeli.js';
import { nagibTla } from './utrke-buggy.js';
import { DIONICE, OKO } from './utrke-dine.js';
import { rng } from './sport-logika.js';
import { ZAREZ } from './jezik.js';

const V = new THREE.Vector3();
const V2 = new THREE.Vector3();
const T = {};
const cist = (id) => String(id ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja';
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const brojke = (p, n) => Array.isArray(p) && p.length >= n && p.every(Number.isFinite);
// na vozilu rade samo kretanje, lavež, chat i postavke
const DOPUSTENE = /^(Key[WASDBUOV]|Arrow\w+|Space|Shift\w+|Enter|Escape)$/;

const nacinVoznje = (b) => VOZILA[b.vrsta].nacin;
export const vrijemeTekst = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ZAREZ)}`;

/** Redoslijed na startu: izmiješan, ali isti kod svih igrača. */
export function startniRed(sastav, sjeme) {
  const r = rng(sjeme + 5);
  const red = [...sastav];
  for (let i = red.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [red[i], red[j]] = [red[j], red[i]];
  }
  return red;
}

export class UtrkaIgra {
  constructor(u) {
    this.u = u;
    const g = (this.g = u.g);
    this.vrsta = u.def.vozila;
    this.vise = u.sastav.some((i) => !i.bot && i.id !== u.jaId);
    this.U = new Utrka(this.vrsta, startniRed(u.sastav, u.sjeme).map((i) => ({ id: i.id, ime: i.ime, bot: i.bot, s: i.s, vozilo: i.vozilo, moj: i.id === u.jaId })), { seme: u.sjeme, tezina: u.p.tezina, t: u.t, krugova: u.p.staza === 'dva' ? 2 : 0, varijanta: u.p.varijanta });
    this.v = this.U.vozac(u.jaId);
    this.nula = performance.now() - u.t * 1000; // trenutak starta po satu, isti za sve
    this.t = 0;
    this.slao = 0;
    this.botAt = 0;
    this.krug = 1;
    this.fov = g.camera.fov;
    this.poruke = new Map(); // zadnje javljeno stanje: id → { p, t }
    this.vozila = new Map();
    this.stvari = napraviStvari();
    this.stvari.g.position.set(TRKALISTE.x, TRKALISTE.y, TRKALISTE.z);
    g.scene.add(this.stvari.g);
    this.U.vozaci.forEach((v, i) => {
      const m = napraviVozilo(this.vrsta, BOJE_VOZILA[i % BOJE_VOZILA.length], v.b.vozilo);
      g.scene.add(m);
      this.vozila.set(v.id, m);
    });
    g.vault = null;
    g.swimming = false;
    g.grounded = true;
    g.jumpQueued = null;
    document.body.classList.add('utrkaVozi');
    this.kamH = this.v.b.h;
    this.motorUp();
    this.gradiHud();
    this.hudMapa();
    g.net?.send?.({ t: 'obj', region: 'divljina', id: `utv_${cist(u.jaId)}`, s: { v: this.vrsta, i: this.U.vozaci.indexOf(this.v), m: this.v.b.vozilo } });
  }
  get vozi() {
    return true;
  }
  get poza() {
    return 'sit';
  }
  ton(f, d = 0.12, tip = 'triangle', v = 0.12, kad = 0, klizi = 0) {
    this.g.audio?.tone?.(f, d, tip, v, kad, klizi);
  }

  // ------------------------------------------------------------ upravljanje
  skok() {
    this.stisak = true;
    return true;
  }
  /** Tipke koje na vozilu nemaju smisla miruju; moći i njihove tipke su u gumbi(). */
  tipka(code) {
    return !DOPUSTENE.test(code) && !/^(Digit|Numpad)/.test(code);
  }
  /** Na ekranu uvijek piše što koja tipka radi, i dok je vozilo prazno. */
  gumbi() {
    const O = VOZILA[this.vrsta];
    const l = [{ id: 'skok', skok: true, icon: O.skok.icon, name: O.skok.ime }];
    if (!O.stvari) return l;
    const [a, b] = this.v.b.stvari;
    const st = a && STVARI[a.id];
    return [
      { id: 'naprijed', n: 1, icon: st ? st.icon : '⬆️', name: st && !st.smjer ? 'Upotrijebi' : 'Naprijed', ugasen: !st },
      { id: 'iza', n: 2, icon: st?.smjer ? st.icon : '⬇️', name: 'Iza sebe', ugasen: !st?.smjer },
      { id: 'zamijeni', n: 3, icon: b ? STVARI[b.id].icon : '🔄', name: 'Zamijeni', ugasen: !b },
      ...l,
    ];
  }
  radnja(id, dolje) {
    if (!dolje || !this.v.b.stvari.length) return;
    if (id === 'zamijeni') this.zamijeni = true;
    else if (id === 'naprijed' || id === 'iza') this.baci = id === 'iza' ? -1 : 1;
  }
  /** Zove game.update umjesto hodanja. ix: lijevo-desno, iz: naprijed-natrag. */
  vodi(dt, ix, iz) {
    const { U, v, u, g } = this;
    const ulaz = {
      volan: Math.max(-1, Math.min(1, -(ix || 0))), koci: Math.max(0, -(iz || 0)), nagni: iz || 0,
      skok: g.keys.has('Space') || !!this.stisak, stisak: !!this.stisak, baci: this.baci || 0, zamijeni: !!this.zamijeni,
    };
    this.stisak = this.zamijeni = false;
    this.baci = 0;
    // voditelj zašutio (igra mu je u pozadini): botove do daljnjega računam sam, da ne stanu
    const mojiBotovi = u.voditelj || U.t - this.botAt > 2;
    for (const q of U.vozaci) if (q.bot) q.moj = mojiBotovi;
    // s drugima vrijeme teče po satu, da spor mobitel ne dobije dulju sekundu
    let jos = this.vise ? (performance.now() - this.nula) / 1000 - U.t : dt;
    if (jos > 1.5 && U.t > 0) {
      U.t += jos - 0.1;
      jos = 0.1;
    }
    const ulazi = new Map([[v.id, ulaz]]);
    // u malim koracima: ista vožnja na brzom računalu i na sporom mobitelu
    const n = Math.ceil(Math.max(0, jos) / 0.017);
    for (let i = 0; i < n; i++) {
      this.dogadaji(U.korak(jos / n, ulazi));
      ulaz.stisak = ulaz.zamijeni = false;
      ulaz.baci = 0;
    }
    if (!n) {
      this.stisak = ulaz.stisak;
      this.baci = ulaz.baci;
      this.zamijeni = ulaz.zamijeni;
    }
    for (const [id, m] of this.poruke) {
      const q = U.vozac(id);
      if (q && !q.moj && !q.otisao) this.raspakiraj(q.b, m.p, this.t - m.t, dt, U.S);
    }
    // pas je na sjedalu; tako ga vide i igrači koji samo gledaju
    this.sjedalo(this.vozila.get(v.id), v.b, g.pos);
    g.ry = v.b.h;
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
    this.saljiStanje();
    if (u.voditelj && u.faza === 'igra' && U.gotova) {
      this.krajAt ??= this.t + 1.5;
      if (this.t > this.krajAt) u.zavrsi({ red: this.red().map((q) => [q.id, r2(q.cilj)]) });
    }
  }
  /** Poredak bez onih koji su izašli. */
  red() {
    return this.U.poredak().filter((q) => !q.otisao);
  }

  // ------------------------------------------------------------ mreža
  saljiStanje() {
    if (!this.vise || this.t - this.slao < 0.125) return;
    this.slao = this.t;
    const d = { v: this.zapakiraj(this.v.b) };
    if (this.u.voditelj) d.b = this.U.vozaci.filter((q) => q.bot).map((q) => this.zapakiraj(q.b, true));
    this.u.posalji(d);
  }
  javi(v, e) {
    if (v === this.v || (v.bot && this.u.voditelj)) this.u.posalji({ e: v === this.v ? e : { ...e, o: v.id } });
  }
  primi(od, d) {
    const { U } = this;
    const izvor = U.vozac(od);
    if (!izvor || izvor.bot || izvor === this.v || !d) return;
    const vodi = od === this.u.voditeljId;
    if (brojke(d.v, 8)) this.poruke.set(od, { p: d.v, t: this.t });
    if (vodi && Array.isArray(d.b)) {
      this.botAt = Math.max(0, U.t);
      U.vozaci.filter((q) => q.bot).forEach((q, i) => brojke(d.b[i], 7) && this.poruke.set(q.id, { p: d.b[i], t: this.t }));
    }
    const e = d.e;
    if (!e) return;
    // događaj bota smije javiti samo voditelj, a svoj samo vozač sam
    const v = e.o ? U.vozac(e.o) : izvor;
    if (!v || (v !== izvor && (!v.bot || !vodi))) return;
    if (e.k === 'cilj') {
      if (Number.isFinite(e.t) && e.t > 20) v.cilj = e.t;
    } else if (e.k === 'x' || (STVARI[e.k] && Number.isFinite(e.s) && Number.isFinite(e.u) && (e.sm == null || Math.abs(e.sm) === 1))) this.dogadaji(U.izvedi(v, e));
  }
  ponovi(kome) {
    for (const v of this.U.vozaci) {
      if (!v.cilj || !(v === this.v || (v.bot && this.u.voditelj))) continue;
      this.u.posalji({ e: { k: 'cilj', t: r2(v.cilj), ...(v === this.v ? {} : { o: v.id }) } }, kome);
    }
  }
  otisao(id) {
    const v = this.U.vozac(id);
    if (v) v.otisao = true;
    this.poruke.delete(id);
  }
  /** [x, z, visina, smjer, brzina, prijeđeni put, zastavice, volan] */
  zapakiraj(b, kratko = false) {
    const z = (b.klizi > 0 ? 1 : 0) | (b.klizi < 0 ? 2 : 0) | (b.turbo > 0 ? 4 : 0) | (b.vrti > 0 ? 8 : 0) | (b.stit > 0 ? 16 : 0) | (b.zrak ? 32 : 0);
    const p = [r1(b.x), r1(b.z), r1(b.y), kratko ? r1(b.h) : r2(b.h), r1(b.v), Math.round(b.put), z];
    if (!kratko) p.push(r1(b.volan));
    return p;
  }
  raspakiraj(b, p, od, dt, S) {
    const [x, z, y, h, v, put, zn, volan = 0] = p;
    const dalje = Math.min(0.5, od) * v; // koliko je otad prešao
    const cx = x + Math.sin(h) * dalje;
    const cz = z + Math.cos(h) * dalje;
    const daleko = Math.hypot(cx - b.x, cz - b.z) > 14;
    const k = daleko ? 1 : Math.min(1, dt * 9);
    b.x += (cx - b.x) * k;
    b.z += (cz - b.z) * k;
    b.h = kut(b.h + kut(h - b.h) * k);
    b.v = v;
    b.put = put + dalje;
    b.volan += (volan - b.volan) * k;
    b.klizi = zn & 1 ? 1 : zn & 2 ? -1 : 0;
    b.turbo = zn & 4 ? 0.3 : 0;
    b.vrti = zn & 8 ? Math.max(0.05, (b.vrti || PR.vrti) - dt) : 0;
    b.stit = zn & 16 ? 5 : 0;
    b.zrak = !!(zn & 32);
    const q = nadjiNaStazi(S, b.x, b.z, put, {}, daleko || b.s == null ? 24 : 12);
    b.s = q.s;
    b.u = q.u;
    tockaStaze(S, b.s, b.u, T);
    const cy = b.zrak ? y : T.y;
    b.y += (cy - b.y) * (daleko ? 1 : Math.min(1, dt * 14));
    if (S.tlo) {
      nagibTla(S, b.x, b.z, b.h, T);
      T.nagib = T.uz;
      T.h = b.h;
      b.bok = b.zrak ? (b.bok || 0) * 0.97 : Math.atan(T.bok);
    }
    b.nagib = b.zrak ? b.nagib * 0.97 : Math.atan(T.nagib) * Math.cos(b.h - T.h);
  }


  // ------------------------------------------------------------ događaji i kraj
  /** Zvuk, iskre i poruke za ono što se dogodilo. */
  dogadaji(ev) {
    const g = this.g;
    for (const [e, v, p] of ev) {
      if (e === 'mreza') {
        this.javi(v, p);
        continue;
      }
      if (e === 'cilj') this.javi(v, { k: 'cilj', t: r2(v.cilj) });
      const moj = v === this.v;
      if (v && !moj && ['vrti', 'stit', 'stvar'].includes(e)) {
        this.kod(v.b, 0.8);
        if (e === 'vrti') g.effects?.burst?.(V, 0xffe27a, 12, 3);
        if (p === 'lavez') g.effects?.ring?.(V, 0xffd23f, 9, 0.7);
      }
      if (e === 'kreni') {
        this.ton(880, 0.5, 'square', 0.1);
        continue;
      }
      if (!moj) continue;
      this.kod(v.b, 0.4);
      if (e === 'nitro') this.ton(260, 0.5, 'sawtooth', 0.07, 0, 460);
      else if (e === 'raketa') {
        g.ui.toast({ icon: '🚀', title: 'Odličan start!', text: 'Gumb pritisnut tik prije starta daje turbo.', usput: true });
        this.ton(300, 0.6, 'sawtooth', 0.08, 0, 500);
      } else if (e === 'turbo' || e === 'ploca') {
        this.ton(420, 0.35, 'sawtooth', 0.07, 0, 520);
        g.effects?.burst?.(V, 0xffa52e, 16, 4);
      } else if (e === 'doskok') {
        this.ton(520, 0.1, 'triangle', 0.14);
        this.ton(780, 0.16, 'triangle', 0.14, 0.08);
        g.effects?.burst?.(V, 0xffd23f, 16, 3);
      } else if (e === 'tlo' || e === 'tezak') g.effects?.dust?.(V.clone());
      else if (e === 'ograda') g.audio?.noise?.(0.14, 0.12, 420);
      else if (e === 'klizi') g.audio?.noise?.(0.2, 0.06, 2200);
      else if (e === 'kutija') {
        [523, 659, 784].forEach((f, i) => this.ton(f, 0.12, 'triangle', 0.12, i * 0.06));
        g.effects?.burst?.(V, 0x4ad6a0, 18, 4);
      } else if (e === 'vrti') {
        this.ton(620, 0.7, 'sine', 0.14, 0, -420);
        g.effects?.burst?.(V, 0xffe27a, 20, 4);
        navigator.vibrate?.(60);
      } else if (e === 'stit') {
        this.ton(900, 0.2, 'sine', 0.14, 0, 300);
        g.effects?.burst?.(V, 0xaee8ff, 26, 4);
      } else if (e === 'zamjena') this.ton(440, 0.09, 'triangle', 0.12, 0, 180);
      else if (e === 'stvar') {
        if (p === 'lavez') {
          g.audio?.bark?.(0.35, g.dogSize());
          g.effects?.ring?.(V, 0xffd23f, 9, 0.7);
        } else this.ton(500, 0.2, 'triangle', 0.12, 0, p === 'kost' ? 500 : 200);
      } else if (e === 'pregrijan') {
        g.audio?.noise?.(0.6, 0.1, 900);
        this.savjet({ icon: '♨️', title: 'Motor se pregrijao!', text: 'Pusti turbo na trenutak, pa se ohladi.', usput: true });
      } else if (e === 'umoran') this.savjet({ icon: '😮‍💨', title: 'Uh, umor!', text: 'Pusti sprint i odmori se iza nekoga.', usput: true });
      else if (e === 'cilj') this.uCilju();
    }
  }
  /** Savjet koji bi se inače ponavljao svakih nekoliko sekundi; stanje ionako piše uz traku. */
  savjet(o) {
    if (this.t < (this.savjetDo || 0)) return;
    this.savjetDo = this.t + 25;
    this.g.ui.toast(o);
  }
  kod(b, dy = 0) {
    return V.set(b.x + TRKALISTE.x, b.y + TRKALISTE.y + dy, b.z + TRKALISTE.z);
  }
  uCilju() {
    [523, 659, 784, 1046].forEach((f, i) => this.ton(f, 0.3, 'triangle', 0.14, i * 0.12));
    if (this.red().indexOf(this.v) < 3) this.g.effects?.confetti?.(this.kod(this.v.b, 1.5).clone());
    this.prikaziPlocu();
  }
  ishod(rez) {
    const red = Array.isArray(rez.red) ? rez.red.filter((x) => Array.isArray(x) && this.U.vozac(x[0])) : [];
    for (const [id, t] of red) if (t > 0) this.U.vozac(id).cilj ||= t;
    this.prikaziPlocu();
    const vrijeme = this.v.cilj ? r2(this.v.cilj) : null;
    const opis = vrijeme ? `Vrijeme: ${vrijemeTekst(vrijeme)}.` : 'Do cilja je ostalo još malo.';
    if (this.U.vozaci.length === 1) return { zvjezdice: vrijeme ? MEDALJE[this.vrsta].filter((m) => vrijeme <= m * (this.U.S.krugova / staza(this.vrsta).krugova)).length : 0, rezultat: vrijeme, opis };
    const mjesto = red.findIndex((x) => x[0] === this.v.id) + 1 || red.length;
    return { mjesto, od: red.length, rezultat: vrijeme, opis };
  }

  // ------------------------------------------------------------ vozila, psi i kamera
  sjedalo(m, b, cilj) {
    const s = m.userData.sjedalo;
    V2.set(0, s.y, s.z).applyEuler(m.rotation);
    return cilj.set(b.x + TRKALISTE.x + V2.x, b.y + TRKALISTE.y + V2.y, b.z + TRKALISTE.z + V2.z);
  }
  update(dt) {
    this.t += dt;
    const { U, u, g } = this;
    for (const v of U.vozaci) {
      const m = this.vozila.get(v.id);
      m.visible = !v.otisao;
      if (v.otisao) continue;
      const h = m.userData.osvjezi(dt, v.b, this.t);
      this.sjedalo(m, v.b, V);
      let pas = v === this.v ? g.dog : g.remotes.get(v.id)?.mesh;
      if (v.bot) {
        u.bot(v.id, V.x, V.z, h, { y: V.y, poza: 'sit', glatko: false });
        pas = u.psi.get(v.id)?.mesh;
      }
      if (!pas) continue;
      // ime vozača tik pred kamerom zaklonilo bi cestu
      const ime = v !== this.v && pas.userData.tag;
      if (ime) ime.visible = V.distanceTo(g.camera.position) > 11;
      pas.position.copy(V);
      pas.rotation.set(-(v.b.nagib || 0), h, m.userData.tijelo.rotation.z * 0.8 + (v.b.bok || 0), 'YXZ');
    }
    this.stvari.osvjezi(U, this.t);
    this.trag(this.v.b, dt);
    this.motorZvuk(this.v.b);
    this.crtajHud();
  }
  ugasi() {
    const g = this.g;
    document.body.classList.remove('utrkaVozi');
    this.ekran.remove();
    this.poredakEl.remove();
    this.motorStop();
    g.camera.fov = this.fov;
    g.camera.updateProjectionMatrix();
    g.dog.rotation.set(0, g.ry, 0, 'XYZ');
    for (const v of this.U.vozaci) {
      const mesh = !v.bot && g.remotes.get(v.id)?.mesh;
      if (!mesh) continue;
      mesh.rotation.set(0, v.b.h, 0, 'XYZ');
      if (mesh.userData.tag) mesh.userData.tag.visible = true;
    }
    for (const m of this.vozila.values()) {
      m.removeFromParent();
      m.userData.dispose();
    }
    this.vozila.clear();
    this.stvari.g.removeFromParent();
    this.stvari.dispose();
    g.net?.send?.({ t: 'obj', region: 'divljina', id: `utv_${cist(this.u.jaId)}`, s: null });
    if (g.region !== 'divljina') return;
    // siđi kod prijave, spreman za novu utrku
    const P = mjestoPrijave(this.U.S);
    const o = this.u.uRedu; // psi jedan pokraj drugoga
    g.pos.set(P.x + TRKALISTE.x + Math.cos(P.ry) * o, TRKALISTE.y, P.z + TRKALISTE.z - Math.sin(P.ry) * o);
    g.ry = P.ry;
    g.yaw = P.ry + Math.PI;
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.camDist = null;
  }
  trag(b, dt) {
    this.dim = (this.dim || 0) - dt;
    if (this.dim > 0 || b.v < 4) return;
    this.dim = 0.05;
    if (nacinVoznje(b) === 'nitro') return this.pijesak(b);
    const n = razinaNaboja(b.naboj);
    this.kod(b, 0.15);
    V.x -= Math.sin(b.h) * 1.1;
    V.z -= Math.cos(b.h) * 1.1;
    if (b.klizi && !b.zrak) this.g.effects?.burst?.(V, [0xe8e4da, 0x5ac8ff, 0xffa52e, 0xff6ad5][n], n ? 4 : 2, 2);
    else if (b.trava && !b.zrak) this.g.effects?.burst?.(V, 0x8fbf5a, 2, 2);
    else if (nacinVoznje(b) === 'turbo' && !b.zrak && Math.random() < 0.6) this.g.effects?.burst?.(V, 0xa87a4c, 2, 2);
  }
  /** Oblak pijeska iza kotača, a u oazi prskanje. */
  pijesak(b) {
    if (b.zrak) return;
    const voda = Math.hypot(b.x - OKO.x, b.z - OKO.z) < OKO.r;
    for (const s of [-0.9, 0.9]) {
      this.kod(b, 0.2);
      V.x += -Math.sin(b.h) * 1.2 + Math.cos(b.h) * s;
      V.z += -Math.cos(b.h) * 1.2 - Math.sin(b.h) * s;
      this.g.effects?.burst?.(V, voda ? 0xbfeaff : 0xe6c484, voda ? 5 : b.trava ? 3 : b.klizi ? 2 : 1, voda ? 4 : 2);
    }
  }
  /** Kamera iza vozila; vraća true kad ju je namjestila. */
  kamera(cam, dt) {
    const b = this.v.b;
    const g = this.g;
    const P = this.kod(b);
    const cilj = b.h + b.klizi * 0.12;
    this.kamH = kut(this.kamH + kut(cilj - this.kamH) * Math.min(1, dt * (b.vrti > 0 ? 1 : 5)));
    this.kamY = Math.abs((this.kamY ?? P.y) - P.y) > 6 ? P.y : (this.kamY ?? P.y) + (P.y - (this.kamY ?? P.y)) * Math.min(1, dt * 8);
    const uspravno = innerHeight > innerWidth;
    const d = VOZILA[this.vrsta].kam[0] + (uspravno ? 1.6 : 0);
    const vis = VOZILA[this.vrsta].kam[1] + (uspravno ? 0.7 : 0);
    // poslije cilja kamera polako kruži oko psa
    if (this.v.cilj) this.krugKam = (this.krugKam || 0) + dt * 0.5;
    const h = this.kamH + (this.krugKam || 0);
    cam.position.set(P.x - Math.sin(h) * d, this.kamY + vis, P.z - Math.cos(h) * d);
    // iza vrha dine kamera ostane iznad pijeska
    if (this.U.S.tlo) for (const k of [1, 0.6]) {
      const tlo = this.U.S.tlo(b.x - Math.sin(h) * d * k, b.z - Math.cos(h) * d * k) + TRKALISTE.y + 1.1;
      cam.position.y = Math.max(cam.position.y, P.y + (tlo - P.y) / k);
    }
    cam.lookAt(P.x + Math.sin(h) * 3.4, this.kamY + 1.05, P.z + Math.cos(h) * 3.4);
    const fov = this.fov + (b.turbo > 0 ? 10 : 0);
    if (Math.abs(cam.fov - fov) > 0.05) {
      cam.fov += (fov - cam.fov) * Math.min(1, dt * 6);
      cam.updateProjectionMatrix();
    }
    g.yaw = h + Math.PI;
    return true;
  }

  // ------------------------------------------------------------ zvuk motora
  motorUp() {
    const a = this.g.audio;
    this.motorStop();
    if (!a?.ctx || !a.sfx || VOZILA[this.vrsta].nacin === 'sprint') return;
    const c = a.ctx;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const gl = c.createGain();
    o.type = 'sawtooth';
    f.type = 'lowpass';
    f.frequency.value = 500;
    gl.gain.value = 0;
    o.connect(f).connect(gl).connect(a.sfx);
    o.start();
    this.motor = { o, f, gl };
  }
  motorZvuk(b) {
    const m = this.motor;
    if (!m) return;
    const c = this.g.audio.ctx;
    const k = Math.max(0, b.v) / brojkeVozila(b).maks;
    m.o.frequency.setTargetAtTime((nacinVoznje(b) === 'turbo' ? 70 : 52) + k * 85 + (b.turbo > 0 ? 28 : 0) + (b.zrak ? 22 : 0), c.currentTime, 0.06);
    m.f.frequency.setTargetAtTime(320 + k * 520, c.currentTime, 0.08);
    m.gl.gain.setTargetAtTime(document.hidden ? 0 : 0.035 + k * 0.03, c.currentTime, 0.1);
  }
  motorStop() {
    const m = this.motor;
    if (!m) return;
    this.motor = null;
    try {
      m.gl.gain.setTargetAtTime(0, this.g.audio.ctx.currentTime, 0.05);
      m.o.stop(this.g.audio.ctx.currentTime + 0.3);
    } catch { /* zvuk je već ugašen */ }
  }

  // ------------------------------------------------------------ ekran
  gradiHud() {
    this.ekran = document.createElement('div');
    this.ekran.id = 'utrkaHud';
    this.ekran.innerHTML = `<div class="utMjesto"><b></b><small></small></div>
      <div class="utSred"><div class="utStvari"><div class="utStvar"></div><div class="utStvar"></div></div><div class="utTraka"><s></s></div><small class="utSto"></small></div>
      <div class="utDesno"><canvas width="220" height="160"></canvas><span class="utVrijeme"></span></div>
      <div class="utVeliko"></div>`;
    this.poredakEl = document.createElement('div');
    this.poredakEl.id = 'utrkaPloca';
    this.poredakEl.className = 'hidden';
    const dom = document.getElementById('hud') || document.body;
    dom.append(this.ekran, this.poredakEl);
    const q = (s) => this.ekran.querySelector(s);
    this.el = { mjesto: q('.utMjesto b'), krug: q('.utMjesto small'), stvari: q('.utStvari'), traka: q('.utTraka'), puni: q('.utTraka s'), sto: q('.utSto'), mapa: q('canvas'), vrijeme: q('.utVrijeme'), veliko: q('.utVeliko') };
    this.zadnji = {};
  }
  pisi(k, txt) {
    if (this.zadnji[k] === txt) return;
    this.zadnji[k] = txt;
    this.el[k].textContent = txt;
  }
  hudMapa() {
    const S = this.U.S;
    const xs = S.pts.map((p) => p.x);
    const zs = S.pts.map((p) => p.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const k = Math.min(200 / (x1 - x0), 140 / (z1 - z0));
    this.mapa = { k, x: 110 - ((x0 + x1) / 2) * k, z: 80 - ((z0 + z1) / 2) * k };
    const p = new Path2D();
    S.pts.forEach((q, i) => i % 3 || p[i ? 'lineTo' : 'moveTo'](q.x * k + this.mapa.x, q.z * k + this.mapa.z));
    p.closePath();
    this.mapa.put = p;
    this.zadnji = {};
    this.ekran.classList.toggle('imaStvari', !!VOZILA[this.vrsta].stvari);
  }
  crtajHud() {
    const { U, v } = this;
    const b = v.b;
    const red = this.red();
    const mjesto = red.indexOf(v) + 1;
    this.pisi('mjesto', `${mjesto}.`);
    const krug = U.krug(v);
    this.pisi('krug', `od ${red.length} · krug ${krug}/${U.S.krugova}`);
    if (krug > this.krug) {
      this.krug = krug;
      this.veliko(krug === U.S.krugova ? 'ZADNJI KRUG!' : `KRUG ${krug}`, 1.6);
      this.ton(660, 0.15, 'triangle', 0.13);
      this.ton(880, 0.2, 'triangle', 0.13, 0.14);
    }
    this.pisi('vrijeme', vrijemeTekst(v.cilj || Math.max(0, U.t)));
    if (b.krivo > 1) this.veliko('KRIVI SMJER!', 0.4);
    if (this.velikoDo && this.t > this.velikoDo) {
      this.velikoDo = 0;
      this.pisi('veliko', '');
    }
    // sredina: stvar iz kutije te naboj klizanja, toplina motora ili snaga
    let puni = 0;
    let boja = '#5ac8ff';
    const { nacin, stvari } = VOZILA[this.vrsta];
    if (stvari) this.crtajStvari(b.stvari);
    if (nacin === 'klizanje') {
      const n = razinaNaboja(b.naboj);
      puni = b.klizi ? Math.min(1, b.naboj / PR.klizanje[2]) : 0;
      boja = ['#e8e4da', '#5ac8ff', '#ffa52e', '#ff6ad5'][n];
      const st = STVARI[b.stvari[0]?.id];
      this.pisi('sto', b.klizi ? (n ? 'Pusti za turbo!' : 'Klizanje…') : st ? `${st.ime}: ${st.opis}` : '');
    } else if (nacin === 'turbo') {
      puni = b.pregrijan ? b.pregrijan / PR.pregrijan : b.vruc;
      boja = b.pregrijan || b.vruc > 0.75 ? '#ff5a4a' : '#ffa52e';
      this.pisi('sto', b.pregrijan ? 'Hladi se…' : 'Toplina motora');
    } else if (nacin === 'sprint') {
      puni = b.snaga;
      boja = b.umoran ? '#ff5a4a' : b.zavjetrina ? '#5ac8ff' : '#3ee06a';
      this.pisi('sto', b.umoran ? 'Odmori se…' : b.zavjetrina ? 'U zavjetrini!' : 'Snaga');
    } else if (nacin === 'nitro') {
      puni = b.nitro || 0;
      boja = puni > 0.95 ? '#ff6ad5' : '#ffa52e';
      this.pisi('sto', b.zrak && b.zrakS > 0.5 ? 'Letiš!' : puni > 0.95 ? 'Nitro je pun!' : 'Nitro');
      // ime dionice kad pas uđe u nju
      const D = DIONICE.findLast(([s]) => b.s >= s);
      if (D && D !== this.dio && U.t > 0 && !v.cilj) this.veliko(D[1], 1.6);
      if (D) this.dio = D;
    }
    const w = `${Math.round(puni * 100)}%`;
    if (this.zadnji.w !== w) this.el.puni.style.width = this.zadnji.w = w;
    if (this.zadnji.boja !== boja) this.el.puni.style.background = this.zadnji.boja = boja;
    if (this.t - (this.mapaT || 0) > 0.1) {
      this.mapaT = this.t;
      const c = this.el.mapa.getContext('2d');
      const M = this.mapa;
      c.clearRect(0, 0, 220, 160);
      c.lineJoin = 'round';
      c.lineWidth = 11;
      c.strokeStyle = 'rgba(10,18,30,.75)';
      c.stroke(M.put);
      c.lineWidth = 6;
      c.strokeStyle = '#f4f0e2';
      c.stroke(M.put);
      for (const q of [...U.vozaci].reverse()) {
        if (q.otisao || q === v) continue;
        this.tockaMape(c, q, U.vozaci.indexOf(q), 5);
      }
      this.tockaMape(c, v, U.vozaci.indexOf(v), 8);
    }
    if (this.plocaT != null && this.t - this.plocaT > 0.5) this.prikaziPlocu();
  }
  /** Dvije moći: prva je odabrana, druga čeka. */
  crtajStvari(l) {
    const k = l.map((x) => x.id + x.n).join('|');
    if (this.zadnji.stvari === k) return;
    this.zadnji.stvari = k;
    [...this.el.stvari.children].forEach((e, i) => {
      const x = l[i];
      e.textContent = x ? `${STVARI[x.id].icon}${x.n > 1 ? `×${x.n}` : ''}` : '';
      e.classList.toggle('puna', !!x);
    });
  }
  tockaMape(c, q, i, r) {
    c.beginPath();
    c.arc(q.b.x * this.mapa.k + this.mapa.x, q.b.z * this.mapa.k + this.mapa.z, r, 0, 7);
    c.fillStyle = `#${BOJE_VOZILA[i % 8].toString(16).padStart(6, '0')}`;
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = r > 6 ? '#ffffff' : '#101820';
    c.stroke();
  }
  veliko(txt, traje) {
    this.pisi('veliko', txt);
    this.velikoDo = this.t + traje;
  }
  prikaziPlocu() {
    this.plocaT = this.t;
    const red = this.red();
    const kljuc = red.map((v) => `${v.id}${v.cilj}`).join('|');
    if (kljuc === this.plocaK) return;
    this.plocaK = kljuc;
    const p = this.poredakEl;
    p.classList.remove('hidden');
    p.replaceChildren();
    const el = (tag, txt, cls = '') => {
      const e = document.createElement(tag);
      e.textContent = txt;
      if (cls) e.className = cls;
      return e;
    };
    const mjesto = red.indexOf(this.v) + 1;
    p.append(el('h3', red.length === 1 ? '🏁 Cilj!' : ['', '🥇 Pobjeda!', '🥈 Drugo mjesto!', '🥉 Treće mjesto!'][mjesto] || `${mjesto}. mjesto, bravo!`));
    const lista = document.createElement('ol');
    for (const v of red) {
      const li = document.createElement('li');
      if (v === this.v) li.className = 'ja';
      li.append(el('i', ''), el('span', v.ime), el('b', v.cilj ? vrijemeTekst(v.cilj) : 'vozi…'));
      li.firstChild.style.background = `#${BOJE_VOZILA[this.U.vozaci.indexOf(v) % 8].toString(16).padStart(6, '0')}`;
      lista.append(li);
    }
    p.append(lista);
  }
}

/** Za one koji ne voze: pod psom koji je u utrci nacrtaj njegovo vozilo. */
export class Gledatelji {
  constructor(game) {
    this.g = game;
    this.t = 0;
    this.tko = new Map(); // id → { v, i, m, b }
    const primi = (m) => {
      const id = m.region === 'divljina' && /^utv_(.+)$/.exec(String(m.id))?.[1];
      if (!id || id === cist(game.selfId)) return;
      this.makni(id);
      if (m.s && VOZILA[m.s.v]) this.tko.set(id, { v: m.s.v, i: Number(m.s.i) || 0, vozilo: String(m.s.m || '') });
    };
    // tko u Divljinu dođe usred utrke, sva vozila dobije odjednom
    const sve = (m) => {
      if (m.region !== 'divljina' || !Array.isArray(m.list)) return;
      this.onRegion();
      for (const [id, st] of m.list) primi({ region: m.region, id, s: st });
    };
    for (const [tip, fn] of [['obj', primi], ['objs', sve]]) {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    }
  }
  makni(id) {
    const q = this.tko.get(id);
    q?.m?.removeFromParent();
    q?.m?.userData.dispose();
    this.tko.delete(id);
  }
  update(dt) {
    if (!this.tko.size) return;
    this.t += dt;
    const g = this.g;
    const u = g.sportovi?.run;
    for (const [id, q] of this.tko) {
      let r = null;
      for (const [k, x] of g.remotes) if (cist(k) === id) r = x;
      const P = r?.mesh.position;
      const vidi = r && r.region === g.region && g.region === 'divljina' && r.target.anim === 'sit' && !u?.natjecatelj(r.id ?? id) && Math.hypot(P.x - g.pos.x, P.z - g.pos.z) < 300;
      if (q.m) q.m.visible = !!vidi;
      if (!vidi) continue;
      if (!q.m) {
        q.m = napraviVozilo(q.v, BOJE_VOZILA[q.i % BOJE_VOZILA.length], q.vozilo);
        q.b = { ...novoVozilo(q.v, staza(q.v), 0, q.vozilo) };
        g.scene.add(q.m);
        q.x = P.x;
        q.z = P.z;
      }
      const s = q.m.userData.sjedalo;
      if (dt > 0) q.b.v += (Math.hypot(P.x - q.x, P.z - q.z) / dt - q.b.v) * Math.min(1, dt * 5);
      q.x = P.x;
      q.z = P.z;
      Object.assign(q.b, { x: P.x - Math.sin(r.ry) * s.z - TRKALISTE.x, z: P.z - Math.cos(r.ry) * s.z - TRKALISTE.z, y: P.y - s.y - TRKALISTE.y, h: r.ry });
      q.m.userData.osvjezi(dt, q.b, this.t);
    }
  }
  onRegion() {
    for (const id of [...this.tko.keys()]) this.makni(id);
  }
}
