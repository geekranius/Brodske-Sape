// Utrke u Sportskom svijetu: auti, motori i bicikli za do osam vozača, ljudi i botova zajedno.
// Pravila i botovi: utrke-pravila.js, staze: utrke-staze.js, izgled: utrke-modeli.js.
// Svaki igrač računa svoje vozilo, a domaćin (prvi živi igrač s popisa) i botove. Drugima ide preko
// poruka "obj" u Divljini, bez izmjene protokola:
//  • utv_ID  moje vozilo        utb_ID  botovi domaćina        ute_ID  događaj (stvar, cilj, izlazak)
import * as THREE from 'three';
import { TRKALISTE, STAZE, STAZA_IDS, staza, tockaStaze, nadjiNaStazi, kut } from './utrke-staze.js';
import { Utrka, VOZILA, STVARI, PR, razinaNaboja, novoVozilo } from './utrke-pravila.js';
import { napraviVozilo, napraviStvari, BOJE_VOZILA } from './utrke-modeli.js';
import { vidiVozilo } from './cuda-modeli.js';
import { createDog } from './models.js';
import { oslobodi } from './spoji.js';
import { keyText } from './ui.js';
import { ZAREZ } from './jezik.js';

const V = new THREE.Vector3();
const V2 = new THREE.Vector3();
const T = {};
const cist = (id) => String(id ?? 'ja').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 30) || 'ja';
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const PSI_BOTOVA = ['balto', 'rexe', 'mo', 'koda', 'roxy'];
export const IMENA_BOTOVA = ['Munjko', 'Strelica', 'Žuja', 'Grom', 'Pjegica', 'Raketa', 'Čupko', 'Šapica'];
const TIHO = 6; // toliko sekundi bez poruke i vozač se smatra izašlim

export const vrijemeTekst = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0').replace('.', ZAREZ)}`;

/** Stanje utrka u napretku: po vrsti { n: odvezeno, w: pobjeda, best: najbolje vrijeme, m: najbolje mjesto }. */
export function popraviUtrke(s) {
  const o = s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  for (const id of STAZA_IDS) {
    const q = o[id] && typeof o[id] === 'object' ? o[id] : {};
    const broj = (x) => (Number.isFinite(x) && x > 0 ? x : 0);
    o[id] = { n: broj(q.n), w: broj(q.w), best: broj(q.best), m: broj(q.m) };
  }
  return o;
}

export class Utrke {
  constructor(game) {
    this.g = game;
    this.st = game.progress.utrke = popraviUtrke(game.progress.utrke);
    this.u = null; // utrka koju vozim: { U, ja, vrsta, … }
    this.prikaz = new Map(); // vozila na stazi: ključ → { m, pas, b, vrsta }
    this.tudi = new Map(); // zadnje poruke drugih: id → { s, t }
    this.tudiBotovi = new Map(); // domaćin → { s, t }
    this.stvari = null;
    this.t = 0;
    this.gradiHud();
    const on = (tip, fn) => {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    };
    on('obj', (m) => m.region === 'divljina' && this.primi(m.id, m.s));
  }

  // ------------------------------------------------------------ pomagala
  get ja() {
    return cist(this.g.selfId);
  }
  get vozi() {
    return !!this.u;
  }
  get poza() {
    return this.u ? 'sit' : null;
  }
  pas(id) {
    for (const [k, r] of this.g.remotes || []) if (cist(k) === id) return r.region === 'divljina' ? r : null;
    return null;
  }
  posalji(id, s) {
    this.g.net?.send?.({ t: 'obj', region: 'divljina', id: `${id}_${this.ja}`.slice(0, 40), s });
  }
  ton(f, d = 0.12, tip = 'triangle', v = 0.12, kad = 0, klizi = 0) {
    this.g.audio?.tone?.(f, d, tip, v, kad, klizi);
  }

  // ------------------------------------------------------------ početak i kraj
  /**
   * Kreće utrka. popis: [{ id, ime, bot }] istim redom kod svih igrača, stat: brojke mog psa od 0 do 1.
   * kraj(rezultat) se zove jednom, kad vozač završi ili odustane.
   */
  pokreni({ vrsta, popis, tezina = 'srednje', seme = 1, stat = {}, kraj = null }) {
    this.zavrsi(false);
    const g = this.g;
    const ja = this.ja;
    const ljudi = popis.filter((v) => !v.bot);
    // botovi voze otprilike kao prosječan pas, da jači pas osjeti da je jači
    const botStat = { brzina: 0.4, ubrzanje: 0.4, skretanje: 0.4, izdrzljivost: 0.4 };
    const U = new Utrka(vrsta, popis.slice(0, PR.najvise).map((v) => ({ ...v, id: v.bot ? v.id : cist(v.id), moj: !v.bot && cist(v.id) === ja, stat: v.bot ? botStat : cist(v.id) === ja ? stat : {} })), { seme, tezina });
    const v = U.vozac(ja);
    if (!v) return false;
    if (g.suljanje) g.toggleSuljanje?.(false);
    this.u = { U, v, vrsta, vise: ljudi.length > 1, kraj, slao: 0, slaoBot: 0, mjesto: 0, krug: 1, odbroj: 9, ploca: false, fov: g.camera.fov };
    for (const q of U.vozaci) q.cuo = 0;
    g.vault = null;
    g.swimming = false;
    g.grounded = true;
    g.jumpQueued = null;
    vidiVozilo(true);
    document.body.classList.add('utrkaVozi');
    this.stvari ||= napraviStvari();
    this.g.worlds.divljina.root.add(this.stvari.g);
    this.stvari.g.position.set(TRKALISTE.x, TRKALISTE.y, TRKALISTE.z);
    g.yaw = v.b.h + Math.PI;
    this.kamH = v.b.h;
    this.motorUp();
    this.hudMapa();
    this.postaviPsa();
    g.ui.toast({ icon: VOZILA[vrsta].icon, title: STAZE[vrsta].ime, text: keyText(this.uputa(vrsta)), ms: 9000 });
    return true;
  }
  uputa(vrsta) {
    if (vrsta === 'auto') return 'Gas ide sam. Skreći lijevo i desno. U zavoju drži skok ([Skok]) i klizi, pa pusti za turbo. [E]: iskoristi iznenađenje iz kutije.';
    if (vrsta === 'motor') return 'Gas ide sam. Drži skok ([Skok]) za turbo, ali pazi da se motor ne pregrije. U zraku naprijed i natrag namjesti motor za dobar doskok.';
    return 'Pedale idu same. Drži skok ([Skok]) za sprint dok imaš snage. Vozi se odmah iza drugoga: u zavjetrini se snaga brže vraća.';
  }
  /** Pas je sišao s vozila. gotovo = utrka je završena do kraja. */
  zavrsi(gotovo, poruka = '') {
    const u = this.u;
    if (!u) return;
    const g = this.g;
    this.u = null;
    vidiVozilo(false);
    document.body.classList.remove('utrkaVozi');
    this.hud.classList.add('hidden');
    this.ploca.classList.add('hidden');
    this.motorStop();
    g.camera.fov = u.fov;
    g.camera.updateProjectionMatrix();
    g.dog.rotation.set(0, g.ry, 0, 'XYZ');
    if (this.stvari) this.stvari.g.visible = false;
    if (!gotovo && u.vise) this.posalji('ute', { k: 'van' });
    this.posalji('utv', null);
    if (u.slaoBot) this.posalji('utb', null);
    for (const k of [...this.prikaz.keys()]) this.makni(k);
    this.tudi.clear();
    this.tudiBotovi.clear();
    // siđi na travu uz crtu cilja, izvan ceste
    const S = u.U.S;
    const strana = u.vrsta === 'bicikl' ? -1 : 1;
    tockaStaze(S, 6, strana * (S.w / 2 + 3), T);
    g.pos.set(T.x + TRKALISTE.x, T.y + TRKALISTE.y + 0.1, T.z + TRKALISTE.z);
    g.ry = T.h;
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.camDist = null;
    if (poruka) g.ui.toast({ icon: VOZILA[u.vrsta].icon, title: 'Utrka prekinuta', text: poruka });
    if (!gotovo) u.kraj?.({ gotovo: false, vrsta: u.vrsta });
    g.updateTracker?.();
  }
  prekini() {
    this.zavrsi(false);
  }
  onRegion() {
    this.zavrsi(false);
    for (const k of [...this.prikaz.keys()]) this.makni(k);
    this.tudi.clear();
    this.tudiBotovi.clear();
  }
  dispose() {
    this.onRegion();
    this.stvari?.dispose();
    this.hud.remove();
    this.ploca.remove();
  }
  /** Prvi živi igrač s popisa vozi botove. Ako izađe, preuzme ih sljedeći. */
  get domacin() {
    return this.u?.U.vozaci.find((v) => !v.bot && !v.otisao)?.id;
  }

  // ------------------------------------------------------------ mreža
  primi(id, s) {
    const m = /^(utv|utb|ute)_(.+)$/.exec(String(id));
    if (!m || m[2] === this.ja || this.g.region !== 'divljina') return;
    const [, vrsta, tko] = m;
    if (vrsta === 'utv') {
      if (s && Array.isArray(s.p) && s.p.length >= 7 && s.p.every(Number.isFinite) && STAZE[s.v]) this.tudi.set(tko, { s, t: this.t });
      else this.tudi.delete(tko);
    } else if (vrsta === 'utb') {
      if (s && Array.isArray(s.b) && STAZE[s.v]) this.tudiBotovi.set(tko, { s, t: this.t });
      else this.tudiBotovi.delete(tko);
    } else if (s && this.u) this.primiDogadaj(tko, s);
  }
  primiDogadaj(tko, s) {
    const U = this.u.U;
    const izvor = U.vozac(tko);
    if (!izvor || izvor.bot) return;
    if (s.k === 'van') {
      izvor.otisao = true;
      return;
    }
    // događaj bota smije javiti samo domaćin, a svoj samo vozač sam
    const v = s.o ? U.vozac(s.o) : izvor;
    if (!v || (v !== izvor && (!v.bot || tko !== this.domacin))) return;
    if (s.k === 'cilj') {
      if (!v.cilj && Number.isFinite(s.t) && s.t > 20) v.cilj = s.t;
      return;
    }
    if (s.k !== 'x' && !STVARI[s.k]) return;
    if (s.k !== 'x' && !(Number.isFinite(s.s) && Number.isFinite(s.u))) return;
    this.dogadaji(U.izvedi(v, s));
  }
  javi(v, p) {
    if (this.u?.vise) this.posalji('ute', v.id === this.ja ? p : { ...p, o: v.id });
  }
  posaljiStanje() {
    const u = this.u;
    if (this.t - u.slao > 0.12) {
      u.slao = this.t;
      this.posalji('utv', { v: u.vrsta, i: u.U.vozaci.indexOf(u.v), p: this.zapakiraj(u.v.b) });
    }
    const botovi = u.U.vozaci.filter((v) => v.bot);
    if (botovi.length && this.domacin === this.ja && this.t - u.slaoBot > (u.vise ? 0.16 : 0.5)) {
      u.slaoBot = this.t;
      this.posalji('utb', { v: u.vrsta, b: botovi.map((v) => this.zapakiraj(v.b, true)) });
    }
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
    b.nagib = b.zrak ? b.nagib * 0.97 : Math.atan(T.nagib) * Math.cos(b.h - T.h);
  }

  // ------------------------------------------------------------ vožnja
  onKey(code) {
    if (!this.u) return false;
    if (code === 'KeyX') {
      this.izadji();
      return true;
    }
    // na vozilu nema njuškanja, gradnje, moći ni jahanja
    return ['KeyF', 'KeyG', 'KeyR', 'KeyT', 'KeyC', 'KeyL', 'KeyB', 'KeyH', 'CapsLock'].includes(code) || /^Digit\d$/.test(code);
  }
  /** Prvi pritisak pita, drugi (u tri sekunde) izlazi. Poslije cilja izlazi odmah. */
  izadji() {
    const u = this.u;
    if (!u) return;
    if (u.v.cilj) return this.gotovo();
    if (u.pita && this.t - u.pita < 3) return this.zavrsi(false, 'Vrati se kad god želiš.');
    u.pita = this.t;
    this.g.ui.toast({ icon: '🛑', title: 'Izaći iz utrke?', text: this.g.isTouch?.() ? 'Dodirni ✕ još jednom.' : 'Pritisni X još jednom.', ms: 3000 });
  }
  interactions() {
    const u = this.u;
    if (!u) return [];
    if (u.v.cilj) return [{ d: -9, prompt: 'završi utrku', run: () => this.gotovo() }];
    const st = STVARI[u.v.b.stvar];
    return st ? [{ d: -9, prompt: `${st.icon} ${st.ime}`, run: () => (u.baci = true) }] : [];
  }
  /** Zove game.update umjesto hodanja. ix: lijevo-desno, iz: naprijed-natrag. */
  vodi(dt, ix, iz) {
    const g = this.g;
    const u = this.u;
    const skok = g.jumpQueued != null && g.time - g.jumpQueued < 0.25;
    g.jumpQueued = null;
    const ulaz = { volan: Math.max(-1, Math.min(1, -(ix || 0))), koci: Math.max(0, -(iz || 0)), nagni: iz || 0, skok: g.keys.has('Space') || skok, stisak: skok, baci: !!u.baci };
    u.baci = false;
    const U = u.U;
    const dom = this.domacin === this.ja;
    for (const v of U.vozaci) if (v.bot) v.moj = dom;
    const ulazi = new Map([[u.v.id, ulaz]]);
    // u malim koracima: ista vožnja na brzom računalu i na sporom mobitelu
    const n = Math.max(1, Math.ceil(Math.min(dt, 0.2) / 0.017));
    const h = Math.min(dt, 0.2) / n;
    for (let i = 0; i < n; i++) {
      this.dogadaji(U.korak(h, ulazi));
      ulaz.stisak = false;
      ulaz.baci = false;
    }
    this.slusajDruge(dt);
    this.postaviPsa();
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
    if (u.vise || this.g.remotes?.size) this.posaljiStanje();
    if (U.gotova && !u.zatvoreno) {
      u.zatvoreno = this.t;
      this.prikaziPlocu();
    }
  }
  slusajDruge(dt) {
    const { U } = this.u;
    for (const v of U.vozaci) {
      if (v.bot || v.id === this.ja || v.otisao) continue;
      const m = this.tudi.get(v.id);
      if (m) {
        v.cuo = U.t;
        this.raspakiraj(v.b, m.s.p, this.t - m.t, dt, U.S);
      }
      if (!v.cilj && U.t > TIHO && (!this.pas(v.id) || U.t - Math.max(0, v.cuo) > TIHO || (m && this.t - m.t > TIHO))) v.otisao = true;
    }
    if (this.domacin !== this.ja) {
      const m = this.tudiBotovi.get(this.domacin);
      if (m) U.vozaci.filter((v) => v.bot).forEach((v, i) => m.s.b[i] && this.raspakiraj(v.b, m.s.b[i], this.t - m.t, dt, U.S));
    }
  }
  /** Zvuk, iskre i poruke za ono što se dogodilo. */
  dogadaji(ev) {
    const u = this.u;
    if (!u) return;
    const g = this.g;
    for (const [e, v, p] of ev) {
      if (e === 'mreza') {
        this.javi(v, p);
        continue;
      }
      if (e === 'cilj') this.javi(v, { k: 'cilj', t: r2(v.cilj) });
      const moj = v === u.v;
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
      if (e === 'raketa') {
        g.ui.toast({ icon: '🚀', title: 'Odličan start!', text: 'Skok u pravom trenutku daje turbo.', usput: true });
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
      } else if (e === 'stvar') {
        if (p === 'lavez') {
          g.audio?.bark?.(g.dogId);
          g.effects?.ring?.(V, 0xffd23f, 9, 0.7);
        } else this.ton(500, 0.2, 'triangle', 0.12, 0, p === 'kost' ? 500 : 200);
      } else if (e === 'pregrijan') {
        g.audio?.noise?.(0.6, 0.1, 900);
        g.ui.toast({ icon: '♨️', title: 'Motor se pregrijao!', text: 'Pusti skok na trenutak, pa se ohladi.', usput: true });
      } else if (e === 'umoran') g.ui.toast({ icon: '😮‍💨', title: 'Uh, umor!', text: 'Pusti sprint i odmori se iza nekoga.', usput: true });
      else if (e === 'cilj') this.uCilju();
    }
  }
  kod(b, dy = 0) {
    return V.set(b.x + TRKALISTE.x, b.y + TRKALISTE.y + dy, b.z + TRKALISTE.z);
  }
  uCilju() {
    const u = this.u;
    const g = this.g;
    const mjesto = u.U.poredak().indexOf(u.v) + 1;
    [523, 659, 784, 1046].forEach((f, i) => this.ton(f, 0.3, 'triangle', 0.14, i * 0.12));
    if (mjesto <= 3) g.effects?.confetti?.(this.kod(u.v.b, 1.5).clone());
    this.prikaziPlocu();
  }
  /** Kraj: nagrada i rezultat za onoga tko je utrku pokrenuo. */
  gotovo() {
    const u = this.u;
    if (!u?.v.cilj) return;
    const red = u.U.poredak();
    const mjesto = red.indexOf(u.v) + 1;
    const st = this.st[u.vrsta];
    const vrijeme = r2(u.v.cilj);
    const rekord = !st.best || vrijeme < st.best;
    st.n++;
    if (mjesto === 1 && red.length > 1) st.w++;
    if (rekord) st.best = vrijeme;
    st.m = st.m ? Math.min(st.m, mjesto) : mjesto;
    const rezultat = { gotovo: true, vrsta: u.vrsta, mjesto, od: red.length, vrijeme, rekord, tezina: u.U.tezina, red: red.map((v) => ({ id: v.id, ime: v.ime, bot: !!v.bot, vrijeme: v.cilj || 0 })) };
    const { kraj } = u;
    this.zavrsi(true);
    kraj?.(rezultat);
    this.g.saveSoon?.();
  }

  // ------------------------------------------------------------ pas, vozila i kamera
  makni(k) {
    const p = this.prikaz.get(k);
    if (!p) return;
    p.m.userData.dispose();
    if (p.pas) {
      oslobodi(p.pas);
      p.pas.removeFromParent();
    }
    this.prikaz.delete(k);
  }
  /** Vozilo (i pas za bota) za jednog vozača; napravi ga kad prvi put zatreba. */
  vozilo(k, vrsta, i, bot) {
    let p = this.prikaz.get(k);
    if (p && p.vrsta !== vrsta) {
      this.makni(k);
      p = null;
    }
    if (!p) {
      const root = this.g.worlds.divljina.root;
      p = { vrsta, m: napraviVozilo(vrsta, BOJE_VOZILA[i % BOJE_VOZILA.length]), pas: null };
      root.add(p.m);
      if (bot) {
        p.pas = createDog(PSI_BOTOVA[i % PSI_BOTOVA.length], { name: null });
        p.pas.rotation.order = 'YXZ';
        root.add(p.pas);
      }
      this.prikaz.set(k, p);
    }
    p.vidjen = this.t;
    return p;
  }
  /** Namjesti vozilo i psa na njemu. pas: mreža psa koji vozi. */
  posadi(p, b, pas, dt) {
    const s = p.m.userData.sjedalo;
    const h = p.m.userData.osvjezi(dt, b, this.t);
    if (!pas) return h;
    const k = pas.scale?.x || 1;
    V2.set(0, s.y, s.z * Math.min(1.2, k)).applyEuler(p.m.rotation);
    pas.position.copy(p.m.position).add(V2);
    pas.rotation.set(-(b.nagib || 0), h, p.m.userData.tijelo.rotation.z * 0.8, 'YXZ');
    return h;
  }
  postaviPsa() {
    const g = this.g;
    const { v } = this.u;
    const p = this.kod(v.b);
    const s = VOZILA[v.b.vrsta];
    void s;
    g.pos.copy(p);
    g.ry = v.b.h;
  }
  update(dt) {
    this.t += dt;
    const g = this.g;
    if (g.region !== 'divljina') return;
    const u = this.u;
    if (u) {
      u.U.vozaci.forEach((v, i) => {
        if (v.otisao) return this.makni(v.id);
        const p = this.vozilo(v.id, u.vrsta, i, v.bot);
        const pas = v === u.v ? g.dog : v.bot ? p.pas : this.pas(v.id)?.mesh;
        this.posadi(p, v.b, pas, dt);
        if (v.bot) p.pas.userData.update?.(dt, { moving: false, pose: 'sit', speed: 0 });
      });
      this.stvari.osvjezi(u.U, this.t);
      this.trag(u.v.b, dt);
      this.motorZvuk(u.v.b, dt);
      this.crtajHud();
    } else this.gledatelji(dt);
    for (const [k, p] of this.prikaz) if (p.vidjen < this.t - 1) this.makni(k);
  }
  /** Tko ne vozi, a blizu je, vidi tuđu utrku. */
  gledatelji(dt) {
    if (!this.tudi.size && !this.tudiBotovi.size) return;
    const g = this.g;
    const blizu = Math.hypot(g.pos.x - TRKALISTE.x, g.pos.z - TRKALISTE.z) < 420;
    const jedan = (k, vrsta, i, poruka, od, pas) => {
      const p = this.vozilo(k, vrsta, i, !pas);
      p.b ||= { ...novoVozilo(vrsta, staza(vrsta), 0), x: 1e4 };
      this.raspakiraj(p.b, poruka, od, dt, staza(vrsta));
      this.posadi(p, p.b, pas || p.pas, dt);
      if (!pas) p.pas.userData.update?.(dt, { moving: false, pose: 'sit', speed: 0 });
    };
    for (const [id, m] of this.tudi) {
      const od = this.t - m.t;
      const r = this.pas(id);
      if (od > TIHO || !r) this.tudi.delete(id);
      else if (blizu) jedan(id, m.s.v, Number(m.s.i) || 0, m.s.p, od, r.mesh);
    }
    for (const [id, m] of this.tudiBotovi) {
      const od = this.t - m.t;
      if (od > TIHO || !this.pas(id)) this.tudiBotovi.delete(id);
      else if (blizu) m.s.b.slice(0, PR.najvise).forEach((p, i) => Array.isArray(p) && p.length >= 7 && p.every(Number.isFinite) && jedan(`${id}:${i}`, m.s.v, i + 1, p, od, null));
    }
  }
  trag(b, dt) {
    this.dim = (this.dim || 0) - dt;
    if (this.dim > 0 || b.v < 4) return;
    this.dim = 0.05;
    const n = razinaNaboja(b.naboj);
    this.kod(b, 0.15);
    V.x -= Math.sin(b.h) * 1.1;
    V.z -= Math.cos(b.h) * 1.1;
    if (b.klizi && !b.zrak) this.g.effects?.burst?.(V, [0xe8e4da, 0x5ac8ff, 0xffa52e, 0xff6ad5][n], n ? 4 : 2, 2);
    else if (b.trava && !b.zrak) this.g.effects?.burst?.(V, 0x8fbf5a, 2, 2);
    else if (b.vrsta === 'motor' && !b.zrak && Math.random() < 0.6) this.g.effects?.burst?.(V, 0xa87a4c, 2, 2);
  }
  /** Kamera iza vozila; vraća true kad ju je namjestila. */
  kamera(cam, dt) {
    const u = this.u;
    if (!u) return false;
    const b = u.v.b;
    const g = this.g;
    const P = this.kod(b);
    const cilj = b.h + b.klizi * 0.12;
    this.kamH = kut(this.kamH + kut(cilj - this.kamH) * Math.min(1, dt * (b.vrti > 0 ? 1 : 5)));
    this.kamY = Math.abs((this.kamY ?? P.y) - P.y) > 6 ? P.y : (this.kamY ?? P.y) + (P.y - (this.kamY ?? P.y)) * Math.min(1, dt * 8);
    const uspravno = innerHeight > innerWidth;
    const d = (u.vrsta === 'auto' ? 6 : 5.2) + (uspravno ? 1.6 : 0);
    const vis = (u.vrsta === 'auto' ? 2.7 : 2.9) + (uspravno ? 0.7 : 0);
    // poslije cilja kamera polako kruži oko psa
    if (u.v.cilj) u.krugKam = (u.krugKam || 0) + dt * 0.5;
    const h = this.kamH + (u.krugKam || 0);
    cam.position.set(P.x - Math.sin(h) * d, this.kamY + vis, P.z - Math.cos(h) * d);
    cam.lookAt(P.x + Math.sin(h) * 3.4, this.kamY + 1.05, P.z + Math.cos(h) * 3.4);
    const fov = u.fov + (b.turbo > 0 ? 10 : 0);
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
    if (!a?.ctx || !a.sfx || this.u.vrsta === 'bicikl') return;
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
    const k = Math.max(0, b.v) / VOZILA[b.vrsta].maks;
    m.o.frequency.setTargetAtTime((b.vrsta === 'motor' ? 70 : 52) + k * 85 + (b.turbo > 0 ? 28 : 0) + (b.zrak ? 22 : 0), c.currentTime, 0.06);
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
    this.hud = document.createElement('div');
    this.hud.id = 'utrkaHud';
    this.hud.className = 'hidden';
    this.hud.innerHTML = `<div class="utMjesto"><b></b><small></small></div>
      <div class="utSred"><div class="utStvar"></div><div class="utTraka"><s></s></div><small class="utSto"></small></div>
      <div class="utDesno"><button type="button" class="utX" title="Izađi iz utrke">✕</button><canvas width="220" height="160"></canvas><span class="utVrijeme"></span></div>
      <div class="utVeliko"></div>`;
    this.ploca = document.createElement('div');
    this.ploca.id = 'utrkaPloca';
    this.ploca.className = 'hidden';
    const dom = document.getElementById('hud') || document.body;
    dom.append(this.hud, this.ploca);
    const q = (s) => this.hud.querySelector(s);
    this.el = { mjesto: q('.utMjesto b'), krug: q('.utMjesto small'), stvar: q('.utStvar'), traka: q('.utTraka'), puni: q('.utTraka s'), sto: q('.utSto'), mapa: q('canvas'), vrijeme: q('.utVrijeme'), veliko: q('.utVeliko') };
    this.zadnji = {};
    q('.utX').addEventListener('click', () => this.izadji());
    this.ploca.addEventListener('click', (e) => e.target.closest('button') && this.gotovo());
  }
  pisi(k, txt) {
    if (this.zadnji[k] === txt) return;
    this.zadnji[k] = txt;
    this.el[k].textContent = txt;
  }
  hudMapa() {
    const S = this.u.U.S;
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
    this.hud.classList.remove('hidden');
    this.hud.dataset.vrsta = this.u.vrsta;
  }
  crtajHud() {
    const u = this.u;
    const { U, v } = u;
    const b = v.b;
    const red = U.poredak().filter((q) => !q.otisao);
    const mjesto = red.indexOf(v) + 1;
    this.pisi('mjesto', `${mjesto}.`);
    const krug = U.krug(v);
    this.pisi('krug', `od ${red.length} · krug ${krug}/${U.S.krugova}`);
    if (krug > u.krug) {
      u.krug = krug;
      this.veliko(krug === U.S.krugova ? 'ZADNJI KRUG!' : `KRUG ${krug}`, 1.6);
      this.ton(660, 0.15, 'triangle', 0.13);
      this.ton(880, 0.2, 'triangle', 0.13, 0.14);
    }
    this.pisi('vrijeme', vrijemeTekst(v.cilj || Math.max(0, U.t)));
    // odbrojavanje: 3, 2, 1, kreni
    const o = Math.ceil(-U.t);
    if (o !== u.odbroj) {
      if (U.t < 0 && o <= 3 && o > 0) {
        this.veliko(String(o), 0.9);
        this.ton(440, 0.25, 'square', 0.1);
      } else if (u.odbroj === 1) this.veliko('KRENI!', 1);
      u.odbroj = U.t < 0 ? o : 0;
    }
    if (b.krivo > 1) this.veliko('KRIVI SMJER!', 0.4);
    if (u.velikoDo && this.t > u.velikoDo) {
      u.velikoDo = 0;
      this.pisi('veliko', '');
    }
    // sredina: stvar iz kutije te naboj klizanja, toplina motora ili snaga
    let puni = 0;
    let boja = '#5ac8ff';
    if (u.vrsta === 'auto') {
      this.pisi('stvar', b.stvar ? (b.stvar === 'trokost' ? '🍖'.repeat(b.komada) : STVARI[b.stvar].icon) : '');
      const n = razinaNaboja(b.naboj);
      puni = b.klizi ? Math.min(1, b.naboj / PR.klizanje[2]) : 0;
      boja = ['#e8e4da', '#5ac8ff', '#ffa52e', '#ff6ad5'][n];
      this.pisi('sto', b.klizi ? (n ? 'Pusti za turbo!' : 'Klizanje…') : b.stvar ? STVARI[b.stvar].ime : '');
    } else if (u.vrsta === 'motor') {
      puni = b.pregrijan ? b.pregrijan / PR.pregrijan : b.vruc;
      boja = b.pregrijan || b.vruc > 0.75 ? '#ff5a4a' : '#ffa52e';
      this.pisi('sto', b.pregrijan ? 'Hladi se…' : 'Toplina motora');
    } else {
      puni = b.snaga;
      boja = b.umoran ? '#ff5a4a' : b.zavjetrina ? '#5ac8ff' : '#3ee06a';
      this.pisi('sto', b.umoran ? 'Odmori se…' : b.zavjetrina ? 'U zavjetrini!' : 'Snaga');
    }
    const w = `${Math.round(puni * 100)}%`;
    if (this.zadnji.w !== w) this.el.puni.style.width = this.zadnji.w = w;
    if (this.zadnji.boja !== boja) this.el.puni.style.background = this.zadnji.boja = boja;
    if (this.t - (u.mapaT || 0) > 0.1) {
      u.mapaT = this.t;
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
    if (u.ploca && this.t - (u.plocaT || 0) > 0.5) this.prikaziPlocu();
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
    this.u.velikoDo = this.t + traje;
  }
  prikaziPlocu() {
    const u = this.u;
    u.ploca = true;
    u.plocaT = this.t;
    const red = u.U.poredak();
    const kljuc = red.map((v) => `${v.id}${v.cilj}${v.otisao}`).join('|') + u.U.gotova;
    if (kljuc === u.plocaK) return;
    u.plocaK = kljuc;
    const p = this.ploca;
    p.classList.remove('hidden');
    p.replaceChildren();
    const el = (tag, txt, cls = '') => {
      const e = document.createElement(tag);
      e.textContent = txt;
      if (cls) e.className = cls;
      return e;
    };
    const mjesto = red.indexOf(u.v) + 1;
    p.append(el('h3', ['', '🥇 Pobjeda!', '🥈 Drugo mjesto!', '🥉 Treće mjesto!'][mjesto] || `${mjesto}. mjesto, bravo!`));
    const lista = document.createElement('ol');
    for (const v of red) {
      const li = document.createElement('li');
      if (v === u.v) li.className = 'ja';
      li.append(el('i', ''), el('span', v.ime), el('b', v.cilj ? vrijemeTekst(v.cilj) : v.otisao ? 'izlazak' : 'vozi…'));
      li.firstChild.style.background = `#${BOJE_VOZILA[u.U.vozaci.indexOf(v) % 8].toString(16).padStart(6, '0')}`;
      lista.append(li);
    }
    const gumb = el('button', this.g.isTouch?.() ? 'Dalje' : keyText('Dalje [E]'));
    gumb.type = 'button';
    p.append(lista, gumb);
  }
}
