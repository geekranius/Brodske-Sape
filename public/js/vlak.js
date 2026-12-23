// Vlakići u Divljini na strani igrača: vožnja, putnici, kamere, ploča s gumbima, zvuk i postignuća.
// Gdje je koji vlakić određuje server (vlak-host.js). Ovdje se ista vožnja računa između dviju
// poruka, pa se vlakić miče glatko, a mala razlika se neprimjetno ispravi.
import * as THREE from 'three';
import { VLAKICI, STUPNJEVI, STOJ, VLAK_D, izZapisa, korak, oslobodiZone, smjerPrema, smjerVoznje, sljedeciIzbor, tockaVlaka } from './vlak-logika.js';
import { POSTAJA, najblizaPruga, natpisIzlaza } from './vlak-pruga.js';
import { KRAJ } from './divljina-krajevi.js';
import { tipke } from './tipke.js';
import { napraviVlak, VOZILA, SJEDALA } from './vlak-model.js';
import { T } from './jezik.js';

const MOJE_MS = 450; // toliko dugo vrijedi moj zadnji pritisak prije nego što ga server potvrdi
const KAMERE = ['iza', 'kabina', 'bok', 'zrak'];
const KAMERA_IME = { iza: 'iza vlakića', kabina: 'iz lokomotive', bok: 'sa strane', zrak: 'iz zraka' };
const SMJER_IME = { L: 'lijevo', R: 'ravno', D: 'desno' };
const SMJER_ZNAK = { L: '⬅', R: '⬆', D: '➡' };
// što pritisnuti za koji gumb: [tipka na tipkovnici, gumb kontrolera]
const TIPKE = {
  brze: ['KeyW', 'palica ▲'], sporije: ['KeyS', 'palica ▼'], stoj: ['KeyX', 'R3'], truba: ['Space', 'A'], kamera: ['KeyC', '▶'], auto: ['KeyR', 'LB'], sidji: ['KeyE', 'X'], L: ['KeyA', 'palica ◀'], R: ['Digit2', 'palica ▲'], D: ['KeyD', 'palica ▶'],
};
export const DOHVAT_VLAKA = 2.9; // s perona dovoljno: sredina perona je 2,7 m od vlakića na sporednom kolosijeku
const VIDI_SE = 260;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kut = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export class Vlak {
  constructor(game) {
    this.g = game;
    this.vlakovi = [];
    this.rez = new Map();
    this.modeli = new Map();
    this.sjedim = null; // { v: broj vlakića, m: sjedalo } ili null
    this.kamera_ = 'iza';
    this.mojeDo = 0;
    this.p = {};
    this.q = {};
    this.sj = new THREE.Vector3();
    this.zvukT = 0;
    this.odZveketa = 0;
    this.skupljeno = 0;
    this.unatrag = 0;
    this.naMostu = 0;
    const na = (t, fn) => {
      game.net.on(t, fn);
      this.odjave.push([t, fn]);
    };
    this.odjave = [];
    na('vlak', (m) => this.primi(m));
    na('vlak_ne', (m) => {
      this.zelim = 0;
      game.ui.toast({ icon: '🚂', title: 'Ne ide', text: String(m.razlog || '').slice(0, 120) });
    });
    na('vlak_zvizdi', (m) => m.id !== game.selfId && this.ovdje && this.truba(this.vlakovi[m.i]));
    na('vlak_hop', (m) => this.hop(m));
    na('vlak_stigao', (m) => {
      if (this.sjedim?.v === m.i && POSTAJA[m.p]) game.ui.toast({ icon: '🚉', title: `Stigli smo: ${POSTAJA[m.p].ime}`, text: `${this.uputaZa('sidji', '🐾')} da siđeš ili vozi dalje.` });
    });
    this.hud = document.createElement('div');
    this.hud.id = 'vlakHud';
    this.hud.className = 'hidden';
    document.body.appendChild(this.hud);
    this.onHud = (e) => {
      const b = e.target.closest?.('button');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      this.naredba(b.dataset.v, b.dataset.x);
    };
    this.hud.addEventListener('pointerdown', this.onHud);
    // zadnje je korištena tipkovnica ili kontroler? Po tome se pišu tipke na gumbima
    this.onTipka = (e) => {
      if (e.isTrusted) this.tipkaU = performance.now();
    };
    window.addEventListener('keydown', this.onTipka, true);
    if (game.region === 'divljina') this.onRegion(null, 'divljina');
  }

  /** 'dodir', 'pad' ili 'tipke'. */
  get cime() {
    if ((this.g.platform?.pad?.kad || 0) > (this.tipkaU || 0)) return 'pad';
    return document.body.classList.contains?.('touchMode') ? 'dodir' : 'tipke';
  }
  /** Ime tipke za radnju, ili prazno na dodirnom ekranu (ondje je gumb dovoljan). */
  tipkaZa(k) {
    const c = this.cime;
    return c === 'dodir' ? '' : c === 'pad' ? TIPKE[k][1] : tipke.naziv(TIPKE[k][0]).replace('Digit', '');
  }

  get ovdje() {
    return this.g.region === 'divljina';
  }

  /** Napredak vožnje: metri kao strojovođa (m) i posjećene postaje. */
  get st() {
    const p = this.g.progress;
    const s = (p.vlak ||= {});
    s.m ||= 0;
    s.putnik ||= 0;
    s.prijatelj ||= 0;
    s.noc ||= 0;
    s.truba ||= 0;
    s.postaje ||= [];
    return s;
  }

  dispose() {
    for (const [t, fn] of this.odjave) this.g.net.off(t, fn);
    for (const M of this.modeli.values()) M.dispose();
    this.modeli.clear();
    this.hud.remove();
    window.removeEventListener('keydown', this.onTipka, true);
    document.body.classList.remove('uVlaku');
  }

  onRegion(_, region) {
    if (region === 'divljina') return this.g.net.send({ t: 'vlak', a: 'stanje' });
    if (this.sjedim) this.sidji(true);
    for (const M of this.modeli.values()) for (const o of M.vozila) o.visible = false;
    this.vlakovi = [];
    this.rez.clear();
  }

  salji(a, o = {}) {
    this.g.net.send({ t: 'vlak', a, ...o });
  }

  // ---------------------------------------------------------------- stanje sa servera
  primi(m) {
    if (!this.ovdje || !Array.isArray(m.l)) return;
    this.zadnjaPoruka = performance.now();
    const ja = this.g.selfId;
    for (const z of m.l) {
      const n = izZapisa(z);
      if (!n) continue;
      const s = this.vlakovi[n.i];
      if (!s) {
        this.vlakovi[n.i] = { ...n, ox: 0, oy: 0, oz: 0 };
        continue;
      }
      const moj = n.o === ja && performance.now() < this.mojeDo;
      const skok = n.k !== s.k;
      if (skok && this.blizu(s) < VIDI_SE) this.para(s);
      // mala razlika na istom putu: ostani gdje jesi i polako se približi
      const isti = !skok && s.put.length === n.put.length && s.put.every((x, i) => x[0] === n.put[i][0] && x[1] === n.put[i][1]);
      const dh = n.h - s.h;
      if (isti && Math.abs(dh) < 1.5 + Math.abs(n.v) * 0.3) {
        s.h += dh * 0.12;
        if (Math.abs(n.v - s.v) > 2.5) s.v = n.v;
      } else {
        tockaVlaka(s, VLAK_D / 2, this.p);
        s.put = n.put;
        s.h = n.h;
        s.v = n.v;
        tockaVlaka(s, VLAK_D / 2, this.q);
        const d = Math.hypot(this.p.x - this.q.x, this.p.z - this.q.z);
        const vuci = !skok && d < 70;
        s.ox = vuci ? s.ox + this.p.x - this.q.x : 0;
        s.oy = vuci ? s.oy + this.p.y - this.q.y : 0;
        s.oz = vuci ? s.oz + this.p.z - this.q.z : 0;
        if (skok && this.blizu(s) < VIDI_SE) this.para(s);
      }
      s.zauz = null;
      s.o = n.o;
      s.u = n.u;
      s.k = n.k;
      s.c = n.c;
      s.b = n.b;
      if (!moj) Object.assign(s, { g: n.g, z: n.z, a: n.a, r: n.r });
    }
    this.provjeriMjesto();
  }

  provjeriMjesto() {
    const ja = this.g.selfId;
    const v = this.vlakovi.find((x) => x && (x.o === ja || x.u.includes(ja)));
    if (!v) {
      if (this.sjedim && performance.now() > (this.cekam || 0)) this.ustani();
      return;
    }
    const m = v.o === ja ? 0 : v.u.indexOf(ja) + 1;
    if (performance.now() < (this.silazimDo || 0)) return;
    const prije = this.sjedim;
    if (prije && prije.v === v.i && prije.m === m) return;
    this.sjedim = { v: v.i, m };
    this.crtano = '';
    if (!prije) this.sjeo(v);
    if (m === 0 && (!prije || prije.m)) {
      this.g.setFlag('vlak_vozio');
      this.g.unlock('vlak_prvi');
      if (prije) this.g.ui.toast({ icon: '🎉', title: 'Sad ti voziš!', text: 'Strojovođa je sišao, pa je upravljač tvoj.' });
    }
  }

  sjeo(v) {
    const g = this.g;
    if (g.mounted) g.dismountHorse(true);
    g.ui.closeAllModals?.();
    g.emote = null;
    this.zelim = 0;
    this.kutVlaka = null;
    this.prevezeno = 0;
    document.body.classList.add('uVlaku');
    this.hud.classList.remove('hidden');
    g.audio.ui();
    if (!this.st.uputa) {
      this.st.uputa = 1;
      g.ui.toast({ icon: '🚂', title: `Vlakić ${VLAKICI[v.i].ime}`, text: v.o === g.selfId ? this.uputaVozacu() : 'Uživaj u vožnji! 📯 trubi, a 🎥 mijenja pogled.' });
    }
  }

  uputaZa(k, znak) {
    const t = this.tipkaZa(k);
    if (t.startsWith('palica')) return `Pomakni palicu ${t.slice(7)}`;
    return t ? `Pritisni ${t}` : `Dodirni ${znak}`;
  }
  uputaVozacu() {
    if (this.cime === 'dodir') return '▲ kreni, ▼ uspori, a na skretnici dodirni smjer.';
    if (this.cime === 'pad') return 'Palica gore: kreni. Dolje: uspori. Na skretnici palicom odaberi smjer.';
    return `${this.tipkaZa('brze')} kreni, ${this.tipkaZa('sporije')} uspori, a na skretnici ${this.tipkaZa('L')} lijevo, ${this.tipkaZa('R')} ravno i ${this.tipkaZa('D')} desno.`;
  }

  // ---------------------------------------------------------------- naredbe (gumbi, tipke, kontroler)
  get moj() {
    return this.sjedim ? this.vlakovi[this.sjedim.v] : null;
  }

  get vozim() {
    return !!this.sjedim && this.sjedim.m === 0;
  }

  naredba(k, x) {
    const v = this.moj;
    if (!v) return;
    const g = this.g;
    g.audio.ensure?.();
    if (k === 'sidji') return this.sidji();
    if (k === 'truba') return this.zatrubi();
    if (k === 'kamera') {
      this.kamera_ = KAMERE[(KAMERE.indexOf(this.kamera_) + 1) % KAMERE.length];
      this.pogled = 0;
      this.crtano = '';
      this.kamTvrdo = true;
      return g.ui.toast({ icon: '🎥', title: `Pogled ${KAMERA_IME[this.kamera_]}` });
    }
    if (!this.vozim) return;
    if (k === 'auto') {
      if (v.a) return this.posaljiAuto('');
      this.biram = !this.biram;
      this.oznaka = 0;
      this.crtano = '';
      return;
    }
    if (k === 'kamo') {
      this.biram = false;
      return this.posaljiAuto(x);
    }
    if (k === 'brze' || k === 'sporije' || k === 'stoj') {
      // stani za izbor smjera i pritisnuto ▲: nastavi ravno ako se može
      const iz = k === 'brze' && v.c === 'izbor' && !v.z && sljedeciIzbor(v, smjerVoznje(v))?.izlazi.find((o) => o.strana === 'R');
      if (iz) return this.smjer('R');
      const bio = v.a ? (v.v > 0.5 ? 3 : v.v < -0.5 ? 0 : STOJ) : v.g;
      const n = k === 'stoj' ? STOJ : Math.max(0, Math.min(STUPNJEVI.length - 1, bio + (k === 'brze' ? 1 : -1)));
      if (n === v.g && !v.a) return;
      v.g = n;
      v.a = '';
      this.mojeDo = performance.now() + MOJE_MS;
      this.salji('g', { g: n });
      g.audio.tone(k === 'brze' ? 520 : 380, 0.06, 'square', 0.04);
      return;
    }
    if (k === 'smjer') this.smjer(x);
  }

  smjer(x) {
    const v = this.moj;
    if (!v || !this.vozim) return;
    const iz = sljedeciIzbor(v, smjerVoznje(v) || 1, 400);
    if (!iz?.izlazi.some((o) => o.strana === x)) return;
    v.z = x;
    v.a = '';
    this.mojeDo = performance.now() + MOJE_MS;
    this.salji('z', { z: x });
    this.g.audio.tone(660, 0.07, 'triangle', 0.08);
    // vlakić koji stoji pred skretnicom i nema gasa treba krenuti: izbor smjera je i znak za polazak
    if (v.g === STOJ) this.naredba('brze');
  }

  posaljiAuto(p) {
    const v = this.moj;
    v.a = p;
    v.z = '';
    v.g = STOJ;
    if (p) v.r = smjerPrema(v, p);
    this.mojeDo = performance.now() + MOJE_MS;
    this.crtano = '';
    this.salji('auto', { p });
    if (p) this.g.ui.toast({ icon: '🤖', title: `Vlakić sam vozi: ${POSTAJA[p].ime}`, text: `Opusti se i gledaj. ${this.uputaZa('brze', '▲')} kad želiš opet voziti ti.` });
  }

  zatrubi() {
    const v = this.moj;
    const sad = performance.now();
    if (!v || sad - (this.trubioU || 0) < 500) return;
    this.trubioU = sad;
    this.truba(v);
    this.salji('zvizdi');
    this.g.setFlag('vlak_trubio');
    this.st.truba += 1;
    if (this.st.truba >= 20) this.g.unlock('vlak_truba');
  }

  /** Tipka dok pas sjedi u vlakiću. true = potrošena. */
  onKey(code) {
    if (!this.sjedim) return false;
    if (this.biram) return this.tipkaUPopisu(code);
    const T = {
      KeyW: 'brze', ArrowUp: 'brze', KeyS: 'sporije', ArrowDown: 'sporije', KeyE: 'sidji', Space: 'truba', KeyC: 'kamera', KeyV: 'kamera', KeyR: 'auto', KeyX: 'stoj',
    };
    const S = { KeyA: 'L', ArrowLeft: 'L', KeyD: 'D', ArrowRight: 'D', Digit1: 'L', Digit2: 'R', Digit3: 'D' };
    if (T[code]) this.naredba(T[code]);
    else if (S[code]) this.smjer(S[code]);
    else return /^(Digit|Numpad)/.test(code) || ['KeyG', 'CapsLock', 'KeyL', 'KeyF'].includes(code);
    return true;
  }

  /** Popis postaja bez miša (miš je u igri zaključan): strelice, WASD, križić ili palica biraju, E potvrdi. */
  tipkaUPopisu(code) {
    const S = {
      KeyW: 'g', ArrowUp: 'g', KeyQ: 'g', KeyS: 'd', ArrowDown: 'd', KeyI: 'd', KeyA: 'l', ArrowLeft: 'l', KeyK: 'l', KeyD: 'r', ArrowRight: 'r', KeyC: 'r',
    };
    if (S[code]) this.pomakniOznaku(S[code]);
    else if (['KeyE', 'Enter', 'NumpadEnter', 'Space'].includes(code)) this.naredba('kamo', Object.keys(POSTAJA)[this.oznaka]);
    else if (['Escape', 'KeyR', 'KeyB'].includes(code)) {
      this.biram = false;
      this.crtano = '';
    }
    return true;
  }
  pomakniOznaku(kamo) {
    const l = [...this.hud.querySelectorAll('.vlLista button')];
    if (!l.length) return;
    const red = l.filter((b) => b.offsetTop === l[0].offsetTop).length || 1;
    const n = this.oznaka + { g: -red, d: red, l: -1, r: 1 }[kamo];
    if (n < 0 || n >= l.length) return;
    this.oznaka = n;
    l.forEach((b, i) => b.classList.toggle('sel', i === n));
    l[n].scrollIntoView({ block: 'nearest' });
    this.g.audio.tone(560, 0.04, 'square', 0.03);
  }

  // palica: gore i dolje je gas, lijevo i desno smjer
  palica() {
    const a = this.g.analog;
    const y = a ? a.z : 0;
    const x = a ? a.x : 0;
    const k = Math.abs(y) > 0.6 && Math.abs(y) > Math.abs(x) ? (y > 0 ? 'brze' : 'sporije') : Math.abs(x) > 0.6 ? (x > 0 ? 'D' : 'L') : '';
    if (k && k !== this.palicaBila) {
      if (this.biram) this.pomakniOznaku({ brze: 'g', sporije: 'd', L: 'l', D: 'r' }[k]);
      else if (k === 'L' || k === 'D') this.smjer(k);
      else this.naredba(k);
    }
    if (k || Math.hypot(x, y) < 0.3) this.palicaBila = k;
  }

  // ---------------------------------------------------------------- ulazak i silazak
  blizu(v) {
    tockaVlaka(v, VLAK_D / 2, this.q);
    return Math.hypot(this.q.x - this.g.pos.x, this.q.z - this.g.pos.z);
  }

  interactions() {
    if (!this.ovdje || this.sjedim || this.g.mounted) return [];
    const { pos } = this.g;
    const out = [];
    for (const v of this.vlakovi) {
      if (!v || Math.abs(v.v) > 3 || this.blizu(v) > 14) continue;
      VOZILA.forEach((z, i) => {
        tockaVlaka(v, z.iza, this.p);
        const dx = pos.x - this.p.x;
        const dz = pos.z - this.p.z;
        const uz = Math.max(0, Math.abs(dx * this.p.sx + dz * this.p.sz) - z.duljina / 2);
        const bok = Math.max(0, Math.abs(dx * this.p.sz - dz * this.p.sx) - 0.9);
        const d = Math.hypot(uz, bok);
        if (d > DOHVAT_VLAKA || Math.abs(pos.y - this.p.y) > 2.2) return;
        const ime = VLAKICI[v.i].ime;
        if (!v.o) out.push({ slobodan: true, d: d + (i ? 0.3 : 0) - 0.4, prompt: `🚂 vozi vlakić ${ime}`, run: () => this.sjedni(v, 'vozi') });
        else out.push({ d: d - 0.4, prompt: `🎫 sjedni u vagon · ${ime}`, run: () => this.sjedni(v, 'sjedni') });
      });
    }
    out.sort((a, b) => a.d - b.d);
    out.length = Math.min(out.length, 1);
    const vozi = out[0]?.slobodan; // slobodan vlakić je već tu, zvono ne treba
    for (const P of this.g.world.vlak?.postaje || []) {
      const d = Math.hypot(P.zvono.x - pos.x, P.zvono.z - pos.z);
      if (d < 2.2 && !vozi) out.push({ d, prompt: '🔔 pozvoni i pozovi vlakić', run: () => this.pozovi(P) });
    }
    return out;
  }

  sjedni(v, a) {
    this.silazimDo = 0;
    this.salji(a, { i: v.i });
  }

  pozovi(P) {
    const g = this.g;
    for (let i = 0; i < 3; i++) g.audio.tone(1320, 0.5, 'sine', 0.16, i * 0.28);
    this.salji('zovi', { p: P.id });
  }

  sidji(tiho = false) {
    const v = this.moj;
    if (!v) return;
    this.silazimDo = performance.now() + 700;
    this.salji('sidji');
    if (v.o === this.g.selfId) Object.assign(v, { o: null, v: 0, g: STOJ, a: '' });
    v.u = v.u.filter((x) => x !== this.g.selfId);
    if (!tiho) this.postaviUz(v);
    this.ustani(true);
  }

  ustani(postavljen = false) {
    const v = this.moj;
    if (!postavljen && v && this.ovdje) this.postaviUz(v);
    this.sjedim = null;
    this.biram = false;
    this.unatrag = 0;
    this.hud.classList.add('hidden');
    document.body.classList.remove('uVlaku');
    this.g.snapCamera = this.kamera_ !== 'iza';
    if (this.g.pitch > this.g.maxPitch()) this.g.pitch = 0.26;
  }

  /** Mjesto za silazak: peron ili tlo uz vagon, a na mostu daske iza ili ispred vlakića. */
  postaviUz(v) {
    const g = this.g;
    const w = g.world;
    const [voz] = SJEDALA[this.sjedim?.m || 0];
    const p = this.p;
    const probe = [];
    for (const b of [2.05, -2.05, 2.7, -2.7]) for (const u of [0, 1.5, -1.5]) probe.push([VOZILA[voz].iza + u, b]);
    const kandidati = probe.map(([iza, bok]) => {
      tockaVlaka(v, iza, p);
      return { x: p.x + p.sz * bok, z: p.z - p.sx * bok, y: p.y };
    });
    for (const m of [VLAK_D + 1.4, -1.4, VLAK_D + 3, -3]) {
      // tockaVlaka ne ide izvan puta, pa se kraj produlji po smjeru
      const rub = m < 0 ? 0 : VLAK_D;
      tockaVlaka(v, rub, p);
      kandidati.push({ x: p.x - p.sx * (m - rub), z: p.z - p.sz * (m - rub), y: p.y });
    }
    // peron ima prednost pred travom
    const ocjena = (k) => {
      const s = w.supportAt(k.x, k.z, k.y + 0.25, 0.42);
      const t = Math.max(w.groundHeight(k.x, k.z), s);
      if (w.isBlocked(k.x, k.z, 0.42, t)) return -1;
      if (s === -Infinity && w.isWater(k.x, k.z)) return -1;
      if (k.y - t > 1.4 || t - k.y > 1.6) return -1;
      k.y = t;
      return s > -Infinity ? 2 : 1;
    };
    let naj = null;
    let max = 0;
    for (const k of kandidati) {
      const o = ocjena(k);
      if (o > max) {
        max = o;
        naj = k;
      }
    }
    if (!naj) {
      tockaVlaka(v, VLAK_D, p);
      naj = { x: p.x - p.sx * 1.5, z: p.z - p.sz * 1.5, y: p.y };
    }
    g.pos.set(naj.x, naj.y + 0.02, naj.z);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
    g.swimming = false;
  }

  // ---------------------------------------------------------------- svaki kadar
  /** Prije fizike psa: pomakni sve vlakiće. */
  vozi(dt) {
    if (!this.ovdje || !this.vlakovi.length) return;
    // bez servera (prekid veze) vlakići stoje
    if (performance.now() - (this.zadnjaPoruka || 0) < 5000) {
      const svi = this.vlakovi.filter(Boolean);
      // stvarno vrijeme, a ne dt: na sporom uređaju igra uspori, a vlakić na serveru ne
      const sad = performance.now();
      const proslo = Math.min(0.6, (sad - (this.voznjaU || sad)) / 1000);
      this.voznjaU = sad;
      for (let t = proslo; t > 0.0005; t -= 0.05) {
        const h = Math.min(0.05, t);
        for (const v of svi) v.pomak = (v.pomak || 0) + korak(v, h, svi, this.rez);
        oslobodiZone(svi, this.rez);
      }
    }
    const gasi = Math.exp(-dt * 4.5);
    for (const v of this.vlakovi) {
      if (!v) continue;
      v.ox *= gasi;
      v.oy *= gasi;
      v.oz *= gasi;
      if (v.hop > 0) v.hop = Math.max(0, v.hop - dt / 1.1);
    }
    if (this.sjedim && !this.g.ui.modalOpen && !this.g.ui.chatOpen) this.palica();
  }

  /** Položaj vozila `n` vlakića v s ispravkom i skokom: piše u this.p. */
  polozaj(v, iza) {
    const p = tockaVlaka(v, iza, this.p);
    p.x += v.ox;
    p.y += v.oy + (v.hop > 0 ? Math.sin(Math.PI * v.hop) * 4.6 : 0);
    p.z += v.oz;
    return p;
  }

  /** Nakon fizike: pas sjedi na svom mjestu. */
  posadi() {
    const v = this.moj;
    const g = this.g;
    if (!v) return;
    const kutV = this.sjedalo(v, this.sjedim.m, g.pos);
    g.ry = kutV;
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.grounded = true;
    g.swimming = false;
    g.vault = null;
    // kamera se okreće zajedno s vlakićem, a mišem ili prstom gledaš kamo želiš
    if (this.kutVlaka != null) g.yaw += kut(this.kutVlaka, kutV);
    else g.yaw = kutV + Math.PI;
    this.kutVlaka = kutV;
  }

  sjedalo(v, m, out) {
    const [voz, uz, vis] = SJEDALA[Math.min(m, SJEDALA.length - 1)];
    const Z = VOZILA[voz];
    const a = this.polozaj(v, Z.iza - Z.os);
    const [ax, ay, az] = [a.x, a.y, a.z];
    const b = this.polozaj(v, Z.iza + Z.os);
    const u = 0.5 - uz / (2 * Z.os);
    out.set(ax + (b.x - ax) * u, ay + (b.y - ay) * u + vis, az + (b.z - az) * u);
    return Math.atan2(ax - b.x, az - b.z);
  }

  /** Drugi igrač koji se vozi: pas mu sjedi točno na svom mjestu u vlakiću. */
  postaviPutnika(r) {
    if (!this.ovdje || !r.mesh.visible) return false;
    for (const v of this.vlakovi) {
      if (!v) continue;
      const m = v.o === r.id ? 0 : v.u.indexOf(r.id) + 1;
      if (m === 0 && v.o !== r.id) continue;
      r.ry = this.sjedalo(v, m, r.mesh.position);
      r.mesh.rotation.y = r.ry;
      return true;
    }
    return false;
  }

  update(dt) {
    if (!this.ovdje) return;
    const g = this.g;
    const noc = g.world.noc || 0;
    let naj = null;
    let min = 95;
    for (const v of this.vlakovi) {
      if (!v) continue;
      const d = this.blizu(v);
      let M = this.modeli.get(v.i);
      if (d < VIDI_SE && !M) {
        M = napraviVlak(VLAKICI[v.i]);
        this.modeli.set(v.i, M);
        for (const o of M.vozila) g.scene.add(o);
      }
      if (M) this.crtaj(v, M, d < VIDI_SE, dt, noc);
      if (d < min) {
        min = d;
        naj = v;
      }
      v.udaljen = d;
    }
    if (naj) this.zvuk(naj, min, dt);
    if (this.sjedim) {
      this.biljezi(dt);
      this.crtajHud();
    } else {
      this.guraj();
      this.pozoviNovog(dt);
    }
  }

  /** Tko još nije vozio, jednom čuje kako ga vlakić s Vatrišta zove: postaja mu je pri dolasku iza leđa. */
  pozoviNovog(dt) {
    const g = this.g;
    const { flags = {}, quests = {} } = g.progress;
    if (g.progress.vlak?.zvao || flags.vlak_vozio || quests.dv_vlak || g.novak) return;
    const P = POSTAJA.vatriste.mjestoPerona;
    const mir = !g.ui.modalOpen && !g.ui.dialogueOpen && !g.traveling && !g.mounted && !g.dogadanja?.pomaze && Math.hypot(g.pos.x - P.x, g.pos.z - P.z) < 80;
    this.tuJe = mir ? (this.tuJe || 0) + dt : 0;
    if (this.tuJe < 25) return;
    const v = this.vlakovi.find((x) => x && !x.o && Math.hypot(tockaVlaka(x, 2, this.q).x - P.x, this.q.z - P.z) < 30);
    if (!v) return;
    this.st.zvao = 1;
    g.saveSoon();
    this.truba(v);
    g.ui.toast({ icon: '🚂', title: `Tu-tuuu! ${VLAKICI[v.i].ime} te zove`, text: 'Vlakić čeka na postaji, na maloj karti je 🚂. Vozi ga tko god želi, pa i ti!', ms: 8000 });
  }

  crtaj(v, M, vidi, dt, noc) {
    const p = v.pomak || 0;
    v.pomak = 0;
    VOZILA.forEach((Z, i) => {
      const o = M.vozila[i];
      o.visible = vidi;
      if (!vidi) return;
      const a = this.polozaj(v, Z.iza - Z.os);
      const [ax, ay, az] = [a.x, a.y, a.z];
      const b = this.polozaj(v, Z.iza + Z.os);
      const s = Math.hypot(ax - b.x, az - b.z);
      o.position.set((ax + b.x) / 2, (ay + b.y) / 2, (az + b.z) / 2);
      o.rotation.set(-Math.atan2(ay - b.y, s), Math.atan2(ax - b.x, az - b.z), 0, 'YXZ');
      // lagano ljuljanje u vožnji
      o.rotation.z = Math.sin(this.g.time * 5 + i * 1.7) * Math.min(0.012, Math.abs(v.v) * 0.0009);
    });
    if (!vidi) return;
    M.okreni(p);
    M.izgled({ mrak: noc > 0.45, bezKrova: this.kamera_ === 'kabina' && this.sjedim?.v === v.i });
    // dim iz dimnjaka
    v.dim = (v.dim || 0) - dt * (0.6 + Math.abs(v.v) * 0.22) * (v.o ? 1 : 0.25);
    if (v.dim <= 0 && v.udaljen < 130) {
      v.dim = 1;
      const t = this.polozaj(v, 0.88);
      this.g.effects.burst(new THREE.Vector3(t.x, t.y + 2.75, t.z), noc > 0.5 ? 0x9aa0b0 : 0xf2f0ec, 3, 0.5, { up: 1.2, gravity: -0.6, life: 1.5, size: 0.42, floor: -99 });
    }
  }

  para(v) {
    for (const iza of [1, 5, 9, 13]) {
      const t = this.polozaj(v, iza);
      this.g.effects.burst(new THREE.Vector3(t.x, t.y + 1.2, t.z), 0xffffff, 14, 2.4, { up: 1, gravity: 0.4, life: 1.2, size: 0.36, floor: -99 });
    }
  }

  hop(m) {
    const v = this.vlakovi[m.i];
    if (!v || !this.ovdje) return;
    v.hop = 1;
    if (this.blizu(v) < VIDI_SE) {
      this.para(v);
      this.g.audio.tone(300, 0.5, 'sine', 0.14, 0, 500);
    }
    if (this.sjedim && (this.sjedim.v === m.i || this.sjedim.v === m.b)) {
      this.g.unlock('vlak_hop');
      this.g.ui.toast({ icon: '🐸', title: 'Hop, preko!', text: this.sjedim.v === m.i ? 'Tvoj vlakić je preskočio onoga na putu.' : 'Drugi vlakić te upravo preskočio.' });
    }
  }

  /** Vlakići koji stoje: kroz njih pas ne može, pa ih njuška i strelica zaobilaze. */
  naPutu() {
    if (!this.ovdje || this.sjedim) return [];
    const out = [];
    for (const v of this.vlakovi) {
      if (!v || Math.abs(v.v) > 0.5 || this.blizu(v) > 170) continue;
      for (const Z of VOZILA) {
        const p = tockaVlaka(v, Z.iza, this.p);
        out.push({ x: p.x, z: p.z, sx: p.sx, sz: p.sz, uz: Z.duljina / 2 + 0.6, bok: 1.8 });
      }
    }
    return out;
  }

  /** Pas na pruzi: vlakić ga nježno odgurne u stranu. */
  guraj() {
    const { pos, vel } = this.g;
    for (const v of this.vlakovi) {
      if (!v || v.udaljen > 12 || v.hop > 0) continue;
      for (const Z of VOZILA) {
        const p = this.polozaj(v, Z.iza);
        if (pos.y > p.y + 2.6 || pos.y < p.y - 1.4) continue;
        const dx = pos.x - p.x;
        const dz = pos.z - p.z;
        const uz = dx * p.sx + dz * p.sz;
        const bok = dx * p.sz - dz * p.sx;
        if (Math.abs(uz) > Z.duljina / 2 + 0.35 || Math.abs(bok) > 1.32) continue;
        const na = bok >= 0 ? 1.34 : -1.34;
        pos.x += p.sz * (na - bok);
        pos.z -= p.sx * (na - bok);
        if (Math.abs(v.v) > 2) {
          vel.x += p.sz * Math.sign(na) * 5;
          vel.z -= p.sx * Math.sign(na) * 5;
        }
        this.g.dog.position.copy(pos);
        return;
      }
    }
  }

  // ---------------------------------------------------------------- postignuća i postaje
  biljezi(dt) {
    const v = this.moj;
    if (!v) return;
    const g = this.g;
    const st = this.st;
    const m = Math.abs(v.v) * dt;
    this.prevezeno += m;
    if (this.vozim) {
      st.m += m;
      if (v.u.length) st.prijatelj += m;
      this.unatrag = v.v < -0.5 ? this.unatrag + m : 0;
    } else st.putnik += m;
    if ((g.world.noc || 0) > 0.5) st.noc += m;
    const p = this.polozaj(v, VLAK_D / 2);
    // vijadukt preko Velikog jezera
    this.naMostu = najblizaPruga(p.x, p.z)?.most && g.world.isWater(p.x, p.z) ? this.naMostu + m : m ? 0 : this.naMostu;
    if (this.naMostu > 120) g.unlock('vlak_jezero');
    this.provjera = (this.provjera || 0) - dt;
    if (this.provjera > 0) return;
    this.provjera = 0.5;
    if (st.m >= 5000) g.unlock('vlak_5km');
    if (st.m >= 25000) g.unlock('vlak_25km');
    if (st.putnik >= 500) g.unlock('vlak_putnik');
    if (st.prijatelj >= 500) g.unlock('vlak_prijatelj');
    if (st.noc >= 1000) g.unlock('vlak_noc');
    if (this.unatrag >= 200) g.unlock('vlak_natrag');
    if (Math.abs(v.v) > 0.4 || this.prevezeno < 60) return;
    for (const P of Object.values(POSTAJA)) {
      if (Math.hypot(P.mjestoPerona.x - p.x, P.mjestoPerona.z - p.z) > 15) continue;
      if (P.kraj !== 'dol') g.setFlag('vlak_stigao');
      if (st.postaje.includes(P.id)) break;
      st.postaje.push(P.id);
      const svi = Object.keys(POSTAJA).length;
      g.rewardSimple({ bones: 15, xp: 25, icon: '🚉', title: `Postaja ${P.ime} (${st.postaje.length}/${svi})`, text: 'Prvi put si {stigao|stigla} ovamo vlakićem.' });
      if (st.postaje.length >= svi) g.unlock('vlak_postaje');
      break;
    }
  }

  minimapDots() {
    if (!this.ovdje) return [];
    return this.vlakovi.filter((v) => v && v !== this.moj).map((v) => {
      const p = tockaVlaka(v, VLAK_D / 2, {});
      return { x: p.x, z: p.z, kind: 'vlak' };
    });
  }

  // ---------------------------------------------------------------- zvuk
  zvuk(v, d, dt) {
    const a = this.g.audio;
    if (!a.spreman) return;
    const brz = Math.abs(v.v);
    const blizina = this.sjedim ? 1 : Math.max(0, 1 - d / 95) ** 2;
    if (blizina < 0.02) return;
    const p = this.polozaj(v, 1);
    const k = this.g.yaw;
    const pan = this.sjedim ? 0 : THREE.MathUtils.clamp(((p.x - this.g.pos.x) * Math.cos(k) - (p.z - this.g.pos.z) * Math.sin(k)) / 30, -0.8, 0.8);
    // ćuf-ćuf: četiri udarca po krugu, prvi je najjači
    this.zvukT -= dt * (brz > 0.3 ? 1.2 + brz * 0.36 : v.o ? 0.35 : 0);
    if (this.zvukT <= 0) {
      this.zvukT = 1;
      this.takt = ((this.takt || 0) + 1) % 4;
      const o = a.out('svijet', pan, blizina);
      if (brz > 0.3) a.noise(Math.max(0.07, 0.24 - brz * 0.006), this.takt ? 0.17 : 0.26, 420 + brz * 24 + this.takt * 60, 'bandpass', 0, o, 0.8);
      else a.noise(0.5, 0.05, 2600, 'highpass', 0, o);
    }
    // tu-dum preko spojeva šina
    this.odZveketa += brz * dt;
    if (this.odZveketa > 9) {
      this.odZveketa = 0;
      const o = a.out('svijet', pan, blizina * 0.8);
      const r = Math.max(0.06, 1.5 / brz);
      for (const t of [0, r]) {
        a.noise(0.05, 0.12, 190, 'lowpass', t, o);
        a.tone(1500, 0.03, 'square', 0.012, t, 0, o);
      }
    }
    // cviljenje kočnica pri zaustavljanju
    if (brz < 3 && brz > 0.4 && (v.bila || 0) > brz + dt * 4 && !(this.kocio > this.g.time)) {
      this.kocio = this.g.time + 3;
      a.tone(1900, 0.7, 'sine', 0.035, 0, -500, a.out('svijet', pan, blizina));
    }
    v.bila = brz;
  }

  truba(v) {
    if (!v) return;
    const a = this.g.audio;
    if (!a.spreman) return;
    const d = this.sjedim?.v === v.i ? 0 : this.blizu(v);
    if (d > 220) return;
    const jak = (1 - d / 240) ** 2;
    const o = a.out('svijet', 0, jak);
    const t0 = [392, 440, 370, 330, 466, 415][v.i] || 392; // svaki vlakić ima svoj glas
    for (const [od, tr] of [[0, 0.22], [0.3, 0.75]]) {
      for (const [f, g] of [[1, 0.16], [1.26, 0.12], [1.5, 0.1]]) a.tone(t0 * f, tr, 'triangle', g, od, -14, o);
      a.noise(tr, 0.05, 2400, 'bandpass', od, o, 0.7);
    }
    if (d < 120) {
      const p = this.polozaj(v, 1.9);
      this.g.effects.burst(new THREE.Vector3(p.x, p.y + 2.6, p.z), 0xffffff, 12, 1, { up: 1.8, gravity: -0.4, life: 1, size: 0.3, floor: -99 });
    }
  }

  // ---------------------------------------------------------------- kamera
  /** { x, y, z, lx, ly, lz, brzo } za vožnju ili null. */
  kadar() {
    const v = this.moj;
    if (!v) return null;
    const g = this.g;
    const { yaw } = g;
    const pitch = Math.max(-0.4, Math.min(1.2, g.pitch));
    const tlo = (x, z, y) => Math.max(y, g.world.groundHeight(x, z) + 0.8);
    if (this.kamera_ === 'kabina') {
      // tik iza psa i iznad kotla: vide se i pas i pruga pred vlakićem (krov se za to vrijeme makne)
      const kp = Math.max(0.05, Math.min(1.1, 0.34 + (pitch - 0.26) * 0.8));
      const r = 2.7;
      const x = g.pos.x + Math.sin(yaw) * Math.cos(kp) * r;
      const z = g.pos.z + Math.cos(yaw) * Math.cos(kp) * r;
      const y = g.pos.y + 1.3 + Math.sin(kp) * r;
      const p = kp - 0.06;
      return { x, y, z, lx: x - Math.sin(yaw) * Math.cos(p) * 8, ly: y - Math.sin(p) * 8, lz: z - Math.cos(yaw) * Math.cos(p) * 8, brzo: true };
    }
    const c = this.polozaj(v, VLAK_D / 2);
    const [cx, cy, cz] = [c.x, c.y + 1.5, c.z];
    let r = Math.max(9, g.dist + 7);
    let ky = yaw;
    let kp = Math.max(0.12, pitch);
    if (this.kamera_ === 'bok') {
      ky = yaw + 1.45;
      kp = Math.max(0.1, pitch * 0.5);
      r = 13;
    } else if (this.kamera_ === 'zrak') {
      kp = 0.95;
      r = 34;
    }
    const x = cx + Math.sin(ky) * Math.cos(kp) * r;
    const z = cz + Math.cos(ky) * Math.cos(kp) * r;
    let y = tlo(x, z, cy + Math.sin(kp) * r);
    // brijeg između kamere i vlakića
    for (const u of [0.35, 0.65]) y = Math.max(y, cy + (g.world.groundHeight(cx + (x - cx) * u, cz + (z - cz) * u) + 0.5 - cy) / u);
    return { x, y: Math.min(y, cy + r * 1.3), z, lx: cx, ly: cy, lz: cz, brzo: false };
  }

  kamera(cam, dt) {
    const k = this.kadar();
    if (!k) return false;
    if (k.brzo || this.kamTvrdo || this.g.snapCamera) {
      cam.position.set(k.x, k.y, k.z);
      this.kamTvrdo = false;
      this.g.snapCamera = false;
    } else {
      // kamera ide s vlakićem, a zaglađuje se samo njezin položaj oko njega
      if (this.kamBila) cam.position.add(new THREE.Vector3(k.lx, k.ly, k.lz).sub(this.kamBila));
      cam.position.lerp(new THREE.Vector3(k.x, k.y, k.z), 1 - Math.exp(-dt * 6));
    }
    (this.kamBila ||= new THREE.Vector3()).set(k.lx, k.ly, k.lz);
    cam.lookAt(k.lx, k.ly, k.lz);
    return true;
  }

  // ---------------------------------------------------------------- ploča s gumbima
  crtajHud() {
    const v = this.moj;
    if (!v) return;
    const V = VLAKICI[v.i];
    const vozim = this.vozim;
    const dir = smjerVoznje(v) || 1;
    const izbor = vozim && !v.a ? sljedeciIzbor(v, dir, v.g === STOJ && !v.v ? 30 : 60 + Math.abs(v.v) * 6) : null;
    const kmh = Math.round(Math.abs(v.v) * 3.6);
    const drugi = v.b >= 0 ? VLAKICI[v.b]?.ime : '';
    const poruka = v.c === 'izbor' ? '<b>Kamo dalje?</b> Odaberi smjer.'
      : v.c === 'vlak' ? `⛔ Čekamo: ${esc(drugi || 'drugi vlakić')} je na pruzi`
        : v.c === 'kraj' ? 'Kraj kolosijeka. Vozi na drugu stranu.'
          : v.a ? `🤖 vozi sam: <b>${POSTAJA[v.a].icon} ${POSTAJA[v.a].ime}</b>`
            : !vozim ? '🎫 Ti si putnik'
              : v.g === STOJ && !v.v ? `${this.uputaZa('brze', '▲')} i kreni!` : v.v < 0 ? '⏪ vozimo natrag' : '';
    const kljuc = [v.i, vozim, v.g, v.z, v.a, v.c, v.b, this.biram, this.cime, this.kamera_, izbor?.izlazi.map((o) => o.strana + o.d).join(), v.v < 0].join('|');
    if (kljuc !== this.crtano) {
      this.crtano = kljuc;
      const tipka = (k) => (this.tipkaZa(k) ? `<kbd>${esc(this.tipkaZa(k))}</kbd>` : '');
      const gumb = (k, znak, ime, o = '') => `<button type="button" data-v="${k}" ${o}>${znak}<small>${ime}</small>${tipka(k)}</button>`;
      const smjerovi = izbor
        ? `<div class="vlSmjer${v.c === 'izbor' ? ' ceka' : ''}">${['L', 'R', 'D'].map((s) => {
          const o = izbor.izlazi.find((x) => x.strana === s);
          if (!o) return '';
          const n = natpisIzlaza(o);
          return `<button type="button" data-v="smjer" data-x="${s}" class="${v.z === s ? 'sel' : ''}"><i>${SMJER_ZNAK[s]}</i><span>${n.icon} ${esc(n.ime)}</span><small>${SMJER_IME[s]}</small>${tipka(s)}</button>`;
        }).join('')}</div>`
        : '';
      const kamo = this.biram
        ? `<div class="vlKamo"><div>Kamo da vlakić sam vozi?${this.cime === 'dodir' ? '' : `<small>${this.cime === 'pad' ? 'Palica bira, A potvrdi, B zatvori' : 'Strelice biraju, Enter potvrdi, R zatvori'}</small>`}</div><div class="vlLista">${Object.values(POSTAJA).map((P, i) => `<button type="button" data-v="kamo" data-x="${P.id}" class="${i === this.oznaka && this.cime !== 'dodir' ? 'sel' : ''}">${P.icon} ${esc(P.ime)}<small>${esc(KRAJ[P.kraj]?.name || 'Livadski dol')}</small></button>`).join('')}</div></div>`
        : '';
      this.hud.innerHTML = `${kamo}${smjerovi}
        <div class="vlStanje"><b>🚂 ${V.ime}</b><span class="vlKmh"></span><span class="vlPoruka">${poruka}</span></div>
        <div class="vlRed">
          ${vozim ? `${gumb('sporije', '▼', T('sporije'))}
          <div class="vlGas" aria-hidden="true">${STUPNJEVI.map((_, i) => `<i class="${i === v.g && !v.a ? 'sel' : ''} ${i === 0 ? 'natrag' : i === STOJ ? 'stoj' : ''}"></i>`).join('')}<small>${v.a ? 'sam' : [T('natrag'), T('stoj'), T('polako'), T('brzo'), T('najbrže')][v.g]}</small></div>
          ${gumb('brze', '▲', 'brže', 'class="gGo"')}
          ${gumb('stoj', '🛑', 'stani')}` : ''}
          ${gumb('truba', '📯', 'zatrubi')}
          ${gumb('kamera', '🎥', 'pogled')}
          ${vozim ? gumb('auto', '🤖', v.a ? 'vozim ja' : 'vozi sam', v.a || this.biram ? 'class="sel"' : '') : ''}
          ${gumb('sidji', '🐾', 'siđi')}
        </div>`;
      this.kmhEl = this.hud.querySelector('.vlKmh');
      this.kmh = -1;
    }
    if (kmh !== this.kmh) {
      this.kmh = kmh;
      this.kmhEl.textContent = `${kmh} km/h`;
    }
  }
}
