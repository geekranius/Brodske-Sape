// Zajednička događanja u Divljini, u Brodu (gradska.js) i u krajevima (krajska.js) (podaci: dogadanja-podaci.js, server: dogadanja-host.js, izgled:
// dogadanja-modeli.js). Server javlja što traje i koliko je zajedno skupljeno. Zvjezdice, hrpe, smeće
// i škrinja su svakom psu njegovi: nitko nikome ništa ne može uzeti ispred nosa.
import * as THREE from 'three';
import {
  DOGADANJA, DOG_IDS, GRAD_IDS, DOG_REGIJE, regijaDog, dogadanjaSada, BOR, IGRALISTE, KRAJ_MS, MIN_TRUD, JETI, jetiNa, VATRE, KISA, zvjezdica, zvjezdiceNa, STAZA, VRATA_R, HRPE, SMECE, KANTE,
  NOSI_NAJVISE, DRVA, PODIJ, BOJE, podij, poljeNa, sjemeOd, dolazak, SKRINJA, skrinjaUtrke, nagradaZa, popraviDogadanja, popisDaje,
} from './dogadanja-podaci.js';
import { VATRISTE_DOG, skitnicaNa } from './dogadanja-sadrzaj.js';
import { napraviOvcu, napraviVatru, napraviZvjezdicu, napraviHrpu, napraviSmece, napraviTeret, napraviVrata } from './dogadanja-modeli.js';
import { GRAD } from './gradska.js';
import { KRAJ, prikaziZbirku } from './krajska.js';
import { KRAJSKA, ZBIRKA, PRAG, CIJELA_ZBIRKA, koliko, josDo } from './krajska-podaci.js';
import { PLOCA_BROD } from './gradska-podaci.js';
import { RESURSI } from './gradnja-podaci.js';
import { dodaj } from './gradnja-logika.js';
import { createChest } from './models.js';
import { kojaKuglica } from './bozic-podaci.js';
import { napraviKuglicu } from './bozic-modeli.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela, danasnjiDan } from './nagrade.js';
import { keyText } from './ui.js';
import { TREATS } from './content.js';

const V = new THREE.Vector3();
const POZORNICE = { ...GRAD, ...KRAJ }; // događanja koja sama donose svoje igralište
const POZIV_STOJI = 20000; // koliko dugo poziv stoji na vrhu ekrana
const PRVI = { bones: 60, xp: 70 }; // dodatno kad se neko događanje isproba prvi put
const uzvik = (ime) => (/[!?]$/.test(ime) ? ime : `${ime}!`); // „Skok u grožđe!” već ima uskličnik
const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export class Dogadanja {
  constructor(game) {
    this.g = game;
    this.st = game.progress.dogadanja = popraviDogadanja(game.progress.dogadanja);
    this.e = null; // stanje sa servera, uz `do` i `od` po satu ovog uređaja
    this.sl = null;
    this.odmorDo = 0;
    this.R = null; // moj dio posla u događanju koje traje
    this.prosli = null; // što sam već pokupio, ako pas ode pa se vrati dok događanje još traje
    this.grupa = null; // stvari koje postoje samo dok traje
    this.poz = null; // pozornica događanja u gradu: { g, P }, stoji od poziva do kraja
    this.skr = null;
    this.teret = null;
    this.kopa = null;
    this.trazeno = -1e9;
    this.osamucen = 0;
    this.hudTxt = '';
    this.osvjeziZbirke();
    this.hud = document.createElement('div');
    this.hud.id = 'dogHud';
    this.hud.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.hud);
    this.modal = document.getElementById('dogModal');
    this.klik = (ev) => {
      const b = ev.target.closest?.('[data-dog]');
      if (!b) return;
      ev.preventDefault();
      if (b.dataset.dog === 'kreni') this.kreni();
      else if (b.dataset.dog === 'skrij') this.skrijPoziv();
      else if (b.dataset.dog === 'zovi') this.pozovi(b.dataset.v);
    };
    this.hud.addEventListener('click', this.klik);
    this.modal?.addEventListener('click', this.klik);
    const na = (tip, fn) => {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    };
    na('dog', (m) => this.primi(m));
    na('dog_ne', (m) => this.toast('📯', 'Pričekaj malo', String(m.razlog || '').slice(0, 160)));
    na('dog_zove', (m) => DOGADANJA[m.v] && this.g.ui.addChat({ sys: true, text: `📯 ${String(m.tko || 'Netko').slice(0, 24)} zove: ${uzvik(DOGADANJA[m.v].name)}` }));
    na('dog_ovce', (m) => this.primiOvce(m));
  }

  // ------------------------------------------------------------ pomagala
  get ovdje() {
    return DOG_REGIJE.includes(this.g.region);
  }
  get uGradu() {
    return this.g.region === 'brod';
  }
  get uDivljini() {
    return this.g.region === 'divljina';
  }
  get w() {
    return this.g.worlds[this.g.region];
  }
  get A() {
    return IGRALISTE[this.e?.v];
  }
  /** Pravila i izgled događanja u gradu i krajevima; u Divljini ih nema. */
  get grad() {
    return POZORNICE[this.e?.v];
  }
  /** Sekunde od početka događanja. */
  get t() {
    return (Date.now() - this.e.od) / 1000;
  }
  get moje() {
    return this.e?.s?.[this.g.selfId] || 0;
  }
  /** Radi li pas upravo na događanju: tada ga umor ne smije zaustaviti (energija.js). */
  get radi() {
    return !!this.R && this.naIgralistu(30);
  }
  /** Pas je na igralištu i čeka početak ili pomaže: za to vrijeme nitko ne dira njega ni njegovu parcelu. */
  get pomaze() {
    return !!this.e && this.e.faza !== 'kraj' && (this.radi || this.naIgralistu(10));
  }
  naIgralistu(vise = 4) {
    const a = this.A;
    if (!a || !this.ovdje) return false;
    const { x, z } = this.g.pos;
    if (Math.hypot(x - a.x, z - a.z) < a.r + vise + (this.e.v === 'jezero' ? 42 : 0)) return true;
    return this.e.v === 'kanjon' && STAZA.some((s) => Math.hypot(x - s.x, z - s.z) < 45);
  }
  kod() {
    const a = this.A;
    return { x: this.g.pos.x - a.x, z: this.g.pos.z - a.z };
  }
  tlo(x = 0, z = 0) {
    return this.w.groundHeight(this.A.x + x, this.A.z + z);
  }
  ton(f, d = 0.15, tip = 'triangle', v = 0.12, kad = 0, klizi = 0) {
    this.g.audio.tone?.(f, d, tip, v, kad, klizi);
  }
  truba() {
    [392, 392, 523, 659, 784].forEach((f, i) => this.ton(f, i === 4 ? 0.5 : 0.16, 'sawtooth', 0.07, i * 0.17));
  }
  prasak(x, y, z, boja, n = 14, v = 3) {
    this.g.effects.burst(V.set(x, y, z), boja, n, v, { floor: y - 3 });
  }
  toast(icon, title, text, ms = 6000) {
    this.g.ui.toast({ icon, title, text: this.g.ui.rod ? this.g.ui.rod(keyText(text)) : keyText(text), ms });
  }
  salji(m) {
    this.g.net?.send?.({ t: 'dog', ...m });
  }

  // ------------------------------------------------------------ poruke sa servera
  primi(m) {
    // poruka iz prošlog kraja zna stići tek nakon puta
    if (!this.ovdje || (m.e && DOGADANJA[m.e.v] && regijaDog(m.e.v) !== this.g.region)) return;
    const now = Date.now();
    const prije = this.e;
    this.sl = m.sl && DOGADANJA[m.sl.v] ? { v: m.sl.v, kad: now + (Number(m.sl.jos) || 0) } : null;
    this.odmorDo = now + (Number(m.odmor) || 0);
    if (!m.e || !DOGADANJA[m.e.v]) {
      this.e = null;
      if (prije) this.pocisti();
      return this.osvjeziPlocu();
    }
    const D = DOGADANJA[m.e.v];
    const e = { ...m.e, s: m.e.s || {}, do: now + (Number(m.e.jos) || 0) };
    const isto = prije?.id === e.id;
    if (e.faza === 'traje') {
      // početak se ne pomiče pri svakoj poruci, da ritam (jeti, ples) ne poskakuje
      const od = e.do - D.traje * 1000;
      e.od = isto && prije.od && Math.abs(prije.od - od) < 350 ? prije.od : od;
    }
    this.e = e;
    if (!isto) {
      this.najavaOd = now;
      this.pocisti();
      if (e.faza === 'najava') this.najava(e, D);
    }
    if (this.grad && e.faza !== 'kraj') this.postavi(e.v);
    if (e.faza === 'traje' && !this.R) this.pocetak(e, D, isto && prije.faza === 'najava');
    if (e.faza === 'kraj' && !(isto && prije.faza === 'kraj')) this.zavrsetak(e, D, isto && prije.faza === 'traje');
    if (e.hp && prije?.hp && isto) e.hp.forEach((h, i) => h < prije.hp[i] && this.ugaseno(i, h));
    this.osvjeziPlocu();
    this.g.updateTracker();
  }

  najava(e, D) {
    if (this.g.traveling || this.najavljeno === e.id) return;
    if (this.uGradu && this.g.pocetnik) return; // prvo prva tri zadatka, a na ploči ionako piše što traje
    this.najavljeno = e.id; // skok na igralište ponovno traži stanje, a truba se čuje samo jednom
    this.truba();
    this.toast(D.icon, uzvik(D.name), `${D.poziv} Počinje za ${Math.ceil((e.do - Date.now()) / 1000)} s ${this.naIgralistu(10) ? 'baš ovdje' : `${D.gdje}. ${this.naDodir() ? 'Dodirni „Kreni” na vrhu ekrana' : 'Pritisni N'} i odmah si tamo`}.`, 8000);
    this.g.ui.addChat({ sys: true, text: `📯 ${D.name} počinje ${D.gdje}. Dođite svi!` });
  }

  pocetak(e, D, uzivo) {
    this.R = { id: e.id, seme: sjemeOd(e.id), uzeto: new Set(), nosi: 0, red: 0, krug: 0, val: 0, ciklus: -1, runda: -1, ocijenjeno: -1, zadnji: 0 };
    // server pamti što je pas već iskopao i pokupio, pa i igra mora nastaviti od istog mjesta
    if (this.prosli?.id === e.id) Object.assign(this.R, this.prosli);
    this.stvori(e.v);
    if (uzivo && this.naIgralistu()) {
      this.ton(523, 0.12, 'square', 0.08);
      this.ton(784, 0.35, 'square', 0.08, 0.14);
      this.toast(D.icon, 'Kreće!', D.kako, 9000);
    }
  }

  zavrsetak(e, D, uzivo) {
    const moje = this.moje;
    if (this.grupa) this.pocisti(true);
    if (moje >= MIN_TRUD && !this.st.uzeto.includes(e.id)) {
      // škrinja se zapiše odmah: i ako se igra sad zatvori, čeka pri idućem ulasku
      this.st.ceka = { id: e.id, v: e.v, uspjeh: !!e.uspjeh, moje };
      this.g.saveSoon();
    }
    if (!uzivo) return;
    if (e.uspjeh && this.naIgralistu(20)) {
      const a = this.A;
      const y = this.tlo();
      this.g.audio.success();
      for (let i = 0; i < 4; i++) this.g.effects.poslije?.(i * 0.45, () => this.g.effects.fireworks?.(new THREE.Vector3(a.x + (i - 1.5) * 4, y + 4 + (i % 2), a.z)));
    }
    const tko = Object.keys(e.s).length;
    if (this.st.ceka?.id === e.id) this.toast('🎁', e.uspjeh ? (tko > 1 ? 'Uspjeli ste!' : 'Uspjelo je!') : 'Vrijeme je isteklo', `${e.uspjeh ? (tko > 1 ? `Pomagalo je ${tko} pasa.` : 'Cijeli posao na tvojim šapama!') : 'Skoro! I za trud ide nagrada.'} Tvoja škrinja čeka na igralištu, a ostali imaju svoju.`, 8000);
    else if (this.naIgralistu(20)) this.toast(D.icon, e.uspjeh ? 'Gotovo!' : 'Vrijeme je isteklo', `Za škrinju pomozi barem ${MIN_TRUD} puta. Sljedeće događanje počinje za koju minutu.`);
  }

  // ------------------------------------------------------------ stvari na igralištu
  /** Pozornica u gradu: svi je vide već od poziva, da se zna gdje se skupljaju. */
  postavi(v) {
    if (this.poz || !this.w?.root) return;
    const a = IGRALISTE[v];
    const g = new THREE.Group();
    g.name = 'dogadanje_grad';
    g.userData.razmakIgnore = true;
    g.position.set(a.x, 0, a.z);
    const P = POZORNICE[v].gradi(g, this.w, a);
    this.w.root.add(g);
    this.poz = { g, P };
  }
  makniPozornicu() {
    const g = this.poz?.g;
    this.poz = null;
    if (!g) return;
    g.removeFromParent();
    g.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
  }
  stvori(v) {
    const w = this.w;
    const a = IGRALISTE[v];
    if (!w?.root) return;
    const g = (this.grupa = new THREE.Group());
    g.name = 'dogadanje';
    g.userData.razmakIgnore = true;
    const R = this.R;
    const stavi = (o, x, z, y = 0) => {
      o.position.set(a.x + x, w.groundHeight(a.x + x, a.z + z) + y, a.z + z);
      g.add(o);
      return o;
    };
    R.stvari = [];
    if (v === 'prasuma') R.stvari = VATRE.map((p) => stavi(napraviVatru(), p.x, p.z));
    else if (v === 'dine') R.stvari = HRPE.map((p, i) => stavi(napraviHrpu(i), p.x, p.z));
    else if (v === 'jezero') {
      R.stvari = SMECE.map((p, i) => {
        const o = napraviSmece(i);
        o.position.set(a.x + p.x, w.waterSurfaceAt(a.x + p.x, a.z + p.z), a.z + p.z);
        g.add(o);
        return o;
      });
    } else if (v === 'kanjon') {
      R.stvari = STAZA.map((p, i) => {
        const o = napraviVrata(i, i === STAZA.length - 1);
        const q = STAZA[i + 1] || p;
        const r = STAZA[i - 1] || a;
        o.position.set(p.x, w.groundHeight(p.x, p.z), p.z);
        o.rotation.y = Math.atan2(q.x - r.x, q.z - r.z);
        g.add(o);
        return o;
      });
    } else if (v === 'kristal') R.zv = new Map();
    else if (v === 'cvijet') R.ovce = [];
    POZORNICE[v]?.stvori?.(this);
    w.root.add(g);
  }

  pocisti(zadrziE = false) {
    this.grupa?.removeFromParent();
    this.grupa = null;
    this.makniPozornicu();
    if (this.R) this.prosli = { id: this.R.id, uzeto: this.R.uzeto, val: this.R.val, krug: this.R.krug };
    this.R = null;
    this.kopa = null;
    this.ispusti();
    if (!zadrziE) {
      this.skr?.removeFromParent();
      this.skr = null;
    }
    const pl = this.w?.dogadanja?.krijes?.plamen;
    if (pl) pl.visible = false;
    this.g.bozic?.bor2?.kiti(1);
    const j = this.w?.dogadanja?.snijeg?.jeti;
    if (j) this.jetiSpava(j);
  }

  uzmiTeret(sto) {
    this.ispusti();
    this.teret = typeof sto === 'number' ? napraviKuglicu(sto) : napraviTeret(sto);
    this.g.scene.add(this.teret);
    this.g.audio.pickup();
  }
  ispusti() {
    this.teret?.removeFromParent();
    this.teret = null;
    if (this.R) this.R.nosi = 0;
  }

  /** Potez koji ide u zajednički cilj. Server ga provjeri i svima javi novi broj. */
  posao(i = 0, vise = {}) {
    const now = this.g.time;
    if (now - this.R.zadnji < DOGADANJA[this.e.v].razmak) return false;
    this.R.zadnji = now;
    this.salji({ a: 'korak', e: this.e.id, i, ...vise });
    return true;
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    if (!this.ovdje) return [];
    const g = this.g;
    if (g.mounted || g.gradnja?.build || g.cuda?.vozi || g.letenje?.vozi || g.vlak?.sjedim) return [];
    const out = [];
    const { x, z } = g.pos;
    const ploca = this.uGradu ? PLOCA_BROD : this.uDivljini ? VATRISTE_DOG.ploca : null;
    const dp = ploca ? Math.hypot(x - ploca.x, z - ploca.z) : Infinity;
    if (dp < 2.8) out.push({ d: dp, prompt: 'pogledaj ploču događanja', run: () => this.otvoriPlocu() });
    if (!this.e) return out;
    const p = this.kod();
    const do_ = (lx, lz) => Math.hypot(p.x - lx, p.z - lz);
    if (this.e.faza === 'kraj' && this.st.ceka?.id === this.e.id) {
      const [sx, sz] = this.mjestoSkrinje();
      const d = do_(sx, sz);
      if (d < 3) out.push({ d: d - 1, prompt: 'otvori svoju škrinju', run: () => this.otvori() });
    }
    const R = this.R;
    if (!R || this.kopa) return out;
    if (this.grad) out.push(...(this.grad.radnje?.(this) || []));
    else if (this.e.v === 'prasuma') {
      const d = do_(0, 0);
      if (!R.nosi && d < 4) out.push({ d, prompt: 'napuni vjedro', run: () => this.napuni() });
      VATRE.forEach((q, i) => {
        const dv = do_(q.x, q.z);
        if (dv < 3 && this.e.hp?.[i] > 0) out.push({ d: dv, prompt: R.nosi ? 'izlij vodu na vatru' : 'treba ti voda iz korita', run: () => this.izlij(i, q) });
      });
    } else if (this.e.v === 'krijes') {
      const d = do_(0, 0);
      if (R.nosi && d < 4.2) out.push({ d, prompt: 'dodaj cjepanicu na krijes', run: () => this.naKrijes() });
      if (!R.nosi) DRVA.forEach((q) => {
        const dd = do_(q.x, q.z);
        if (dd < 2.9) out.push({ d: dd, prompt: 'uzmi cjepanicu', run: () => { this.uzmiTeret('cjepanica'); R.nosi = 1; } });
      });
    } else if (this.e.v === 'bor') {
      const d = do_(0, 0);
      if (R.nosi && d < BOR.r) out.push({ d: d - 1.5, prompt: 'objesi kuglicu na bor', run: () => this.naBor() });
      if (!R.nosi) BOR.kuglice.forEach((q, i) => {
        const dd = do_(q.x, q.z);
        if (dd < BOR.sanduk) out.push({ d: dd - 0.5, prompt: `uzmi ${q.ime} kuglicu`, run: () => this.uzmiKuglicu(i) });
      });
    } else if (this.e.v === 'dine') {
      HRPE.forEach((q, i) => {
        const dd = do_(q.x, q.z);
        if (dd < 2.2 && !this.iskopano(i)) out.push({ d: dd, prompt: 'kopaj', run: () => { this.kopa = { i, do: g.time + 1.15, x, z }; g.audio.dig(); } });
      });
    } else if (this.e.v === 'kanjon' && R.krug && !R.red && Math.hypot(x - STAZA.at(-1).x, z - STAZA.at(-1).z) < 16) {
      out.push({ d: 2, prompt: 'natrag na start, još jedan krug', run: () => this.skok('kanjon', 'Natrag na start utrke…') });
    }
    return out;
  }

  napuni() {
    this.uzmiTeret('vjedro');
    this.R.nosi = 1;
    this.g.audio.splash();
  }
  izlij(i, q) {
    if (!this.R.nosi) return this.toast('🪣', 'Vjedro je prazno', 'Korito s vodom je u sredini čistine. Tamo pritisni [E].');
    if (!this.posao(i)) return;
    const a = this.A;
    this.ispusti();
    this.g.audio.splash();
    this.g.effects.splash(new THREE.Vector3(a.x + q.x, this.tlo(q.x, q.z) + 0.6, a.z + q.z));
  }
  ugaseno(i, hp) {
    const a = this.A;
    const q = VATRE[i];
    const y = this.tlo(q.x, q.z);
    this.g.effects.dim?.(V.set(a.x + q.x, y + 0.8, a.z + q.z), 0xd8dce0, hp ? 6 : 14);
    if (!hp && this.naIgralistu()) this.ton(880, 0.2, 'sine', 0.1);
  }
  naKrijes() {
    if (!this.posao()) return;
    this.ispusti();
    this.g.audio.pickup();
    this.prasak(this.A.x, this.tlo() + 2, this.A.z, 0xffa53a, 18, 3.4);
  }
  /** Koju kuglicu bor sada želi od mene (svaki pas ima svoj redoslijed). */
  get zeli() {
    return kojaKuglica(this.R.seme + (Number(sjemeOd(this.g.selfId || '')) % 997), this.R.red);
  }
  uzmiKuglicu(i) {
    const b = BOR.kuglice;
    if (i !== this.zeli) {
      this.ton(220, 0.2, 'triangle', 0.1, 0, -50);
      return this.toast(b[this.zeli].icon, `Bor želi ${b[this.zeli].ime} kuglicu`, 'Potraži sanduk te boje. Iznad njega je velika kugla.', 3000);
    }
    this.uzmiTeret(b[i].hex);
    this.R.nosi = 1;
  }
  naBor() {
    if (!this.posao()) return;
    const b = BOR.kuglice[this.zeli];
    this.ispusti();
    this.R.red++;
    [659, 784, 1046].forEach((f, i) => this.ton(f, 0.18, 'triangle', 0.12, i * 0.08));
    this.prasak(this.A.x, this.tlo() + 2.6, this.A.z, b.hex, 20, 3.2);
  }
  iskopano(i) {
    return this.R.uzeto.has(this.R.val * HRPE.length + i);
  }

  // ------------------------------------------------------------ lavež
  onBark() {
    if (this.R && this.grad) return this.grad.laj?.(this);
    if (!this.R || this.e.v !== 'snijeg' || !this.ovdje) return;
    const g = this.g;
    const p = this.kod();
    const d = Math.hypot(p.x, p.z);
    if (d > JETI.doseg) return;
    if (g.time < this.osamucen) return;
    if (jetiNa(this.t).faza !== 'slusa') {
      if (g.time - (this.R.savjet || -99) > 8) {
        this.R.savjet = g.time;
        this.toast('🦶', 'Jura sad ne sluša', 'Pričekaj da spusti nogu i podigne ruke. Tada laj ([B]).', 3500);
      }
      return;
    }
    if (!this.posao()) return;
    this.R.smijeh = 0.7;
    const a = this.A;
    this.prasak(a.x, this.tlo() + 3.9, a.z, [0xff7ac8, 0xffd23f, 0x7dff8a][Math.floor(Math.random() * 3)], 12, 2.6);
    [330, 392, 330].forEach((f, i) => this.ton(f * 0.6, 0.12, 'triangle', 0.13, 0.12 + i * 0.12, 40));
  }

  // ------------------------------------------------------------ škrinja
  otvori(poslano = false) {
    const c = this.st.ceka;
    if (!c) return;
    this.st.ceka = null;
    if (this.st.uzeto.includes(c.id)) return;
    this.st.uzeto.push(c.id);
    if (this.st.uzeto.length > 60) this.st.uzeto.splice(0, this.st.uzeto.length - 60);
    const g = this.g;
    const D = DOGADANJA[c.v];
    const udio = udioZaDanas(g.progress, `dog_${c.v}`);
    const n = nagradaZa(c.v, { uspjeh: c.uspjeh, moje: c.moje, udio });
    const prvi = !this.st.vrste[c.v];
    this.st.vrste[c.v] = (this.st.vrste[c.v] || 0) + 1;
    this.st.ukupno++;
    this.st.zetoni += n.zetoni;
    if (c.uspjeh) g.dailyEvent?.('quest');
    const dobio = [`+${n.zetoni} 🎟️`];
    let puno = false;
    for (const [id, k] of Object.entries(n.res)) {
      const stalo = g.gradnja ? dodaj(g.gradnja.st, id, k) : 0;
      if (stalo) dobio.push(`${RESURSI[id].icon} ${RESURSI[id].name} ×${stalo}`);
      if (stalo < k) puno = true;
    }
    if (Object.keys(n.res).length) g.gradnja?.spremi();
    if (n.slastica && g.addTreat(n.slastica)) dobio.push(`${TREATS[n.slastica].icon} ${TREATS[n.slastica].name}`);
    g.rewardSimple({
      bones: n.bones + (prvi ? PRVI.bones : 0), xp: Math.round(n.xp * rastSRazinom(g.levelInfo.level)) + (prvi ? PRVI.xp : 0), icon: '🎁', title: poslano ? 'Škrinja je stigla za tobom' : `Tvoja škrinja: ${D.name}`,
      text: g.ui.rod?.(`${dobio.join(', ')}${puno ? '. Šapna torba je puna, pa nije sve stalo' : ''}${napomenaUdjela(udio) ? `.${napomenaUdjela(udio)}` : ''}`) ?? dobio.join(', '),
    });
    if (prvi || (c.uspjeh && udio >= 1 && Math.random() < 0.35)) g.oprema?.nagradi('skrinja');
    if (this.skr) {
      this.skr.userData.lid.rotation.x = -1.9;
      this.skr.userData.otvorena = true;
      this.prasak(this.skr.position.x, this.skr.position.y + 1, this.skr.position.z, 0xffce7a, 26, 3.2);
    }
    if (c.v === 'bor') g.bozic?.okitio();
    const razl = DOG_IDS.filter((v) => this.st.vrste[v]).length;
    if (regijaDog(c.v) === 'divljina') {
      g.setFlag(`dv_dog_${c.v}`);
      g.setFlag('dv_dog_1');
    } else if (ZBIRKA[c.v]) this.uZbirku(c.v);
    else if (GRAD_IDS.every((v) => this.st.vrste[v])) g.unlock('dog_grad');
    g.unlock('dog_prvo');
    if (razl >= 3) g.setFlag('dv_dog_3');
    if (razl >= DOG_IDS.length) {
      g.setFlag('dv_dog_9');
      g.unlock('dog_sva');
    }
    if (this.st.ukupno >= 25) g.unlock('dog_25');
    g.updateTracker();
    g.saveSoon();
  }

  // ------------------------------------------------------------ Gajna i Šuma Striborova
  /** Slika i fenjeri pokazuju koliko je puta ovaj pas pomogao. */
  osvjeziZbirke() {
    for (const [v, D] of Object.entries(KRAJSKA)) prikaziZbirku(this.g.worlds[D.region], v, koliko(this.st.vrste[v] || 0));
  }
  /** Nakon škrinje: je li na slici nova ptica, odnosno na proplanku novi fenjer? */
  uZbirku(v) {
    const Z = ZBIRKA[v];
    const n = this.st.vrste[v];
    const k = koliko(n);
    this.osvjeziZbirke();
    if (k === koliko(n - 1)) return;
    const puna = k === PRAG.length;
    if (!puna) return this.toast(Z.icon, Z.naslov, `${Z.sto[k - 1][0].toUpperCase()}${Z.sto[k - 1].slice(1)}, ${k} od ${PRAG.length}.`, 7000);
    this.g.unlock(Z.znacka);
    this.g.rewardSimple({ ...CIJELA_ZBIRKA, icon: Z.icon, title: `${Z.kraj}!`, text: 'Ostaje ovdje zauvijek, zahvaljujući tebi' });
  }
  /** Perka i Toporko: zašto su ovdje, koliko im još fali i poziv na igru. */
  razgovor(npc) {
    const ui = this.g.ui;
    const D = DOGADANJA[npc.zove];
    const Z = ZBIRKA[npc.zove];
    const n = this.st.vrste[npc.zove] || 0;
    const k = koliko(n);
    const jos = josDo(n);
    const lines = n ? [(jos ? npc.idle : npc.gotovo)[n % (jos ? npc.idle : npc.gotovo).length]] : [...npc.idle.slice(0, 2)];
    if (jos) lines.push(n ? `${Z.ima}: ${Z.sto.slice(0, k).join(', ')}. ${jos === 1 ? 'Još jedna igra i stiže' : `Još ${jos} igre i stiže`} ${Z.sto[k]}!` : D.kako);
    const e = this.e;
    const ceka = Date.now() < this.odmorDo;
    if (!e && ceka) lines.push('Samo da malo predahnemo, pa možemo opet.');
    ui.openDialogue({
      npc,
      questTag: D.name.toUpperCase(),
      lines: lines.map((l) => keyText(l)),
      options: [
        ...(e || ceka ? [] : [{ label: `${D.icon} ${npc.pocni}`, primary: true, action: () => { ui.closeDialogue(); this.pozovi(npc.zove); } }]),
        { label: e || ceka ? 'Dobro!' : 'Poslije', action: () => ui.closeDialogue() },
      ],
    });
  }

  // ------------------------------------------------------------ putovanje i ploča
  smeta() {
    const g = this.g;
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.gradnja?.build) return 'Prvo završi gradnju.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlaka.';
    if (g.cuda?.vozi || g.letenje?.vozi) return 'Prvo završi vožnju.';
    if (g.koraci?.nosi) return 'Prvo dostavi paket koji nosiš.';
    if (g.moci?.natjecanje?.()) return 'Prvo završi igru koju igraš.';
    return '';
  }
  skok(v, text) {
    const s = this.smeta();
    if (s) return this.toast('📯', 'Još malo', s);
    this.g.travelTo(regijaDog(v), { ...dolazak(v), name: IGRALISTE[v].name, icon: IGRALISTE[v].icon, text });
  }
  kreni() {
    if (!this.e || this.g.traveling) return;
    this.skok(this.e.v, `Trčiš na događanje: ${DOGADANJA[this.e.v].name}…`);
  }
  naDodir() {
    return !!document.body.classList.contains?.('touchMode');
  }
  /** Tipka N: kreni na događanje koje je najavljeno ili traje. Inače N otvara kartu. */
  tipka() {
    if (!this.ovdje || !this.e || this.e.faza === 'kraj' || this.naIgralistu(10)) return false;
    this.kreni();
    return true;
  }
  pozovi(v) {
    if (!DOGADANJA[v] || this.e) return;
    this.salji({ a: 'zovi', v });
    this.g.unlock('dog_poziv');
    this.g.ui.closeModal('dogModal');
  }
  otvoriPlocu() {
    if (!this.modal) return;
    this.g.ui.closeAllModals();
    this.crtajPlocu();
    this.g.ui.showModal('dogModal');
  }
  osvjeziPlocu() {
    if (this.modal && !this.modal.classList.contains('hidden')) this.crtajPlocu();
  }
  crtajPlocu() {
    const g = this.g;
    const now = Date.now();
    const e = this.e;
    const ceka = !e && now < this.odmorDo;
    const D = e && DOGADANJA[e.v];
    const gore = e
      ? `<div class="dogSad"><span class="dogIk">${D.icon}</span><span class="dogTxt"><b>${e.faza === 'najava' ? 'Uskoro' : e.faza === 'traje' ? 'Upravo traje' : 'Završava'}: ${D.name}</b><small>${D.poziv}</small></span>${e.faza === 'kraj' ? '' : '<button type="button" class="dogGumb" data-dog="kreni">Kreni 🐾</button>'}</div>`
      : `<p class="dogUvod">${this.sl ? `Sljedeće: <b>${DOGADANJA[this.sl.v].icon} ${DOGADANJA[this.sl.v].name}</b> za ${mmss(this.sl.kad - now)}. ` : ''}Ne čeka ti se? Pozovi sve pse na ono što ti želiš!</p>`;
    const kartice = dogadanjaSada(now, g.region).map((v) => {
      const d = DOGADANJA[v];
      const n = this.st.vrste[v] || 0;
      return `<div class="dogRed${n ? ' ima' : ''}"><span class="dogIk">${d.icon}</span><span class="dogTxt"><b>${d.name}${n ? ' ✓' : ''}</b><small>${keyText(d.kako)}</small><small class="dogDaje">Škrinja: 🦴 ⭐ 🎟️ ${popisDaje(v)}${n ? ` · ${n}×` : ''}</small></span><button type="button" class="dogGumb" data-dog="zovi" data-v="${v}" ${e || ceka ? 'disabled' : ''}>Pozovi</button></div>`;
    }).join('');
    this.modal.querySelector('#dogBody').innerHTML = g.ui.rod?.(`${gore}<p class="dogZet">🎟️ Imaš <b>${this.st.zetoni}</b> žetona. Za njih trgovci u ${this.uGradu ? 'Divljini' : 'taborima'} daju opremu koje nema nigdje drugdje.</p>${kartice}${this.uGradu ? '' : g.trgovci?.popisHtml() || ''}`) ?? '';
  }

  // ------------------------------------------------------------ regija, veza, kraj
  onRegion(prije, region) {
    if (this.st.ceka) this.otvori(true);
    this.pocisti();
    this.e = null;
    this.sl = null;
    this.trazeno = -1e9;
    if (!DOG_REGIJE.includes(region)) this.crtajHud(null);
    this.osvjeziZbirke();
  }
  povratak() {
    this.trazeno = -1e9;
  }
  dispose() {
    this.pocisti();
    this.hud.remove();
    this.modal?.removeEventListener('click', this.klik);
    document.body.classList.remove('dogHudOn');
  }

  /**
   * Gdje čeka škrinja, prema sredini igrališta. Utrka kroz kanjon duga je 270 m, pa škrinja čeka kod
   * vrata koja su psu bila najbliža kad je utrka završila.
   */
  mjestoSkrinje() {
    if (this.e.v !== 'kanjon') return SKRINJA[this.e.v];
    if (this.skrMjesto?.id !== this.e.id) this.skrMjesto = { id: this.e.id, m: skrinjaUtrke(this.g.pos) };
    return this.skrMjesto.m;
  }

  /** Kamo vode strelica i zvijezda na karti: iduća vrata utrke, vatra, kante… */
  cilj() {
    if (this.e?.faza === 'kraj' && this.st.ceka?.id === this.e.id && this.naIgralistu(20)) {
      const [x, z] = this.mjestoSkrinje();
      return { x: this.A.x + x, z: this.A.z + z, region: this.g.region, label: 'tvoja škrinja', questTitle: DOGADANJA[this.e.v].name };
    }
    if (!this.R || !this.naIgralistu(10)) return null;
    const a = this.A;
    const na = (x, z, label) => ({ x: a.x + x, z: a.z + z, region: this.g.region, label, questTitle: DOGADANJA[this.e.v].name });
    const c = this.grad?.cilj?.(this);
    if (c) return na(c.x, c.z, c.label);
    if (this.e.v === 'kanjon') return { ...STAZA[this.R.red], region: 'divljina', label: `vrata ${this.R.red + 1}/${STAZA.length}`, questTitle: 'Kanjonska utrka' };
    if (this.e.v === 'bor') {
      const q = BOR.kuglice[this.zeli];
      return this.R.nosi ? na(0, 0, 'bor') : na(q.x, q.z, `uzmi ${q.ime} kuglicu`);
    }
    if (this.e.v === 'jezero' && this.R.nosi >= NOSI_NAJVISE) return na(KANTE.x, KANTE.z, 'kante');
    return null;
  }
  minimapDots() {
    if (!this.ovdje) return [];
    const out = this.uGradu ? [{ x: PLOCA_BROD.x, z: PLOCA_BROD.z, kind: 'dog', icon: '📯' }] : [];
    if (!this.e) return out;
    const a = this.A;
    out.push({ x: a.x, z: a.z, kind: 'dog', icon: DOGADANJA[this.e.v].icon });
    if (this.R?.ovce) for (const o of this.R.ovce) if (!o.u) out.push({ x: a.x + o.x, z: a.z + o.z, kind: 'lost' });
    return out;
  }
  trackerItem() {
    if (!this.ovdje || !this.e || this.e.faza === 'kraj' || (!this.uDivljini && !this.naIgralistu(10))) return null;
    const D = DOGADANJA[this.e.v];
    if (this.e.faza === 'najava') return { usput: true, title: `📯 ${D.name}`, step: `Počinje za ${mmss(this.e.do - Date.now())} ${D.gdje}`, progress: 0 };
    // tko samo protrči kroz krug ne gubi svoj zadatak s vrha popisa
    return { usput: this.moje < 3, title: `${D.icon} ${D.name}`, step: `Zajedno ${this.e.n}/${this.e.cilj} · ti ${this.moje} · još ${mmss(this.e.do - Date.now())}`, progress: Math.min(1, this.e.n / this.e.cilj) };
  }

  // ------------------------------------------------------------ svaka slika
  update(dt) {
    const g = this.g;
    if (!this.ovdje || (this.uDivljini && !this.w?.dogadanja)) return;
    if (g.time - this.trazeno > 20) {
      this.trazeno = g.time;
      this.salji({ a: 'stanje' });
    }
    if (this.uDivljini) this.vodiSkitnice(dt);
    // škrinja iz prošle igre ili ona po koju pas nije došao: stigne za njim
    const c = this.st.ceka;
    if (c && !g.traveling && (this.e?.id !== c.id || (this.e.faza === 'kraj' && (this.e.do - Date.now() < 3000 || (!this.naIgralistu(40) && this.e.do - Date.now() < KRAJ_MS - 5000))))) this.otvori(true);
    this.tickSkrinja();
    if (this.R && this.grupa) {
      this.grupa.visible = this.e.v === 'kanjon' || this.naIgralistu(160);
      if (this.kopa) this.tickKopanje();
      if (this.grad) this.grad.tick(this, dt, this.t);
      else this[`tick_${this.e.v}`]?.(dt, this.t);
    }
    if (this.poz && this.grad) this.grad.slika(this, this.poz.P, this.e.faza === 'traje' ? this.t : 0, dt);
    if (this.teret) {
      const s = g.dogSize?.() || 1;
      this.teret.position.set(g.pos.x + Math.sin(g.ry) * 0.75 * s, g.pos.y + 0.78 * s, g.pos.z + Math.cos(g.ry) * 0.75 * s);
      this.teret.rotation.y = g.ry;
      if (g.mounted || g.vlak?.sjedim) this.ispusti();
    }
    this.crtajHud(this.hudPodaci());
  }

  tickSkrinja() {
    const treba = this.e?.faza === 'kraj' && (this.st.ceka?.id === this.e.id || this.skr);
    if (!treba) {
      this.skr?.removeFromParent();
      this.skr = null;
      return;
    }
    if (!this.skr) {
      const [x, z] = this.mjestoSkrinje();
      this.skr = createChest();
      this.skr.position.set(this.A.x + x, this.tlo(x, z), this.A.z + z);
      this.skr.userData.razmakIgnore = true;
      this.w.root.add(this.skr);
      this.g.effects.stup?.(this.skr.position.clone(), 0xffce7a, { life: 2.2 });
    }
    if (!this.skr.userData.otvorena) this.skr.scale.setScalar(1 + Math.sin(this.g.time * 4) * 0.04);
  }

  tickKopanje() {
    const g = this.g;
    const k = this.kopa;
    if (Math.hypot(g.pos.x - k.x, g.pos.z - k.z) > 1.2) {
      this.kopa = null;
      return;
    }
    if (g.time < k.do) return;
    this.kopa = null;
    const q = HRPE[k.i];
    if (!this.posao(this.R.val * HRPE.length + k.i)) return;
    this.R.uzeto.add(this.R.val * HRPE.length + k.i);
    g.audio.pickup();
    this.prasak(this.A.x + q.x, this.tlo(q.x, q.z) + 0.7, this.A.z + q.z, 0xffe27a, 20, 3);
    if (HRPE.every((_, i) => this.iskopano(i))) this.R.val++; // vjetar nanese nove
  }

  jetiSpava(j) {
    const u = j.userData;
    u.tijelo.position.y = -0.35;
    u.tijelo.rotation.x = 0.12;
    u.ruke.forEach((r, i) => r.rotation.set(-0.3, 0, (i ? 1 : -1) * 0.2));
    u.noge.forEach((n) => n.rotation.set(-1.1, 0, 0));
    u.glava.rotation.set(0.35, 0, 0.12);
    u.usta.rotation.z = 0;
  }
  tick_snijeg(dt, t) {
    const R = this.R;
    const j = this.w.dogadanja.snijeg?.jeti;
    const f = jetiNa(t);
    const g = this.g;
    if (j) {
      const u = j.userData;
      R.smijeh = Math.max(0, (R.smijeh || 0) - dt);
      const slusa = f.faza === 'slusa';
      u.tijelo.rotation.x = 0;
      u.tijelo.position.y = slusa ? Math.abs(Math.sin(t * (R.smijeh ? 11 : 3))) * (R.smijeh ? 0.22 : 0.05) : f.faza === 'noga' ? f.k * 0.12 : 0;
      u.ruke.forEach((r, i) => r.rotation.set(0, 0, (i ? 1 : -1) * (slusa ? 2.45 + Math.sin(t * 6 + i) * 0.2 : 0.7)));
      u.noge[0].rotation.set(f.faza === 'noga' ? -1.25 * f.k : 0, 0, 0);
      u.noge[1].rotation.set(0, 0, 0);
      u.glava.rotation.set(slusa ? -0.12 : 0.12, Math.sin(t * 1.3) * 0.35, Math.sin(t * 2.2) * 0.08);
      // osmijeh raste sa zajedničkim brojem
      u.usta.rotation.z = this.e.n / this.e.cilj > 0.35 ? Math.PI : 0;
    }
    const ciklus = Math.floor(t / JETI.krug);
    if (f.faza === 'val') {
      const a = this.A;
      if (R.ciklus !== ciklus) {
        R.ciklus = ciklus;
        R.pogoden = false;
        if (this.naIgralistu(20)) {
          g.audio.boom?.();
          g.effects.ring(V.set(a.x, this.tlo() + 0.3, a.z), 0xffffff, JETI.doseg, JETI.val);
        }
      }
      const p = this.kod();
      const d = Math.hypot(p.x, p.z);
      const front = JETI.r + f.k * (JETI.doseg - JETI.r);
      if (!R.pogoden && f.k < 1 && Math.abs(d - front) < 0.9 && g.pos.y < this.tlo(p.x, p.z) + 0.45) {
        R.pogoden = true;
        this.osamucen = g.time + 1.6;
        g.vel.x += (p.x / (d || 1)) * 7;
        g.vel.z += (p.z / (d || 1)) * 7;
        this.prasak(g.pos.x, g.pos.y + 0.6, g.pos.z, 0xffffff, 22, 3);
        if (!R.receno) {
          R.receno = true;
          this.toast('❄️', 'Puf! Snježni val', 'Kad Jura digne nogu, skoči ([Skok]) ili se odmakni. Ništa ne boli, samo si {snježan|snježna}.', 5000);
        }
      }
    }
  }

  tick_prasuma(dt, t) {
    const hp = this.e.hp || [];
    this.R.stvari.forEach((o, i) => {
      const cilj = hp[i] > 0 ? 0.6 + hp[i] * 0.25 : 0;
      const u = o.userData;
      u.s = (u.s ?? cilj) + (cilj - (u.s ?? cilj)) * Math.min(1, dt * 5);
      u.plamen.forEach((p, k) => {
        p.visible = u.s > 0.03;
        p.scale.set(u.s * (1 + Math.sin(t * 9 + k + i) * 0.1), u.s * (1 + Math.sin(t * 12 + k * 2 + i) * 0.16), u.s);
      });
      u.krug.visible = hp[i] > 0;
    });
  }

  tick_krijes(dt, t) {
    const pl = this.w.dogadanja.krijes?.plamen;
    if (!pl) return;
    const k = Math.min(1, this.e.n / this.e.cilj);
    pl.visible = k > 0.02;
    pl.scale.setScalar(0.35 + k * 0.85);
    pl.userData.plamen.forEach((p, i) => p.scale.set(1 + Math.sin(t * 8 + i) * 0.1, 1 + Math.sin(t * 11 + i * 2) * 0.15, 1));
  }

  tick_bor() {
    const k = Math.min(1, this.e.n / this.e.cilj);
    this.g.bozic?.bor2?.kiti(k);
    this.g.bozic?.sanduci?.forEach((o, i) => o.userData.znak.scale.setScalar(!this.R.nosi && i === this.zeli ? 1.5 + Math.sin(this.g.time * 6) * 0.25 : 1));
  }

  tick_kristal(dt, t) {
    const R = this.R;
    const a = this.A;
    const g = this.g;
    const zive = new Set(zvjezdiceNa(t));
    for (const i of zive) {
      if (R.uzeto.has(i) || R.zv.has(i)) continue;
      const z = zvjezdica(R.seme, i);
      const o = napraviZvjezdicu();
      o.position.set(a.x + z.x, this.tlo(z.x, z.z), a.z + z.z);
      this.grupa.add(o);
      R.zv.set(i, { ...z, o });
    }
    const p = this.kod();
    for (const [i, z] of R.zv) {
      if (!zive.has(i)) {
        z.o.removeFromParent();
        R.zv.delete(i);
        continue;
      }
      const s = t - z.t;
      const pada = s < KISA.pada;
      const { zv, rep, krug } = z.o.userData;
      const y = pada ? 0.8 + (1 - s / KISA.pada) * 24 : 0.85 + Math.sin(t * 3 + i) * 0.12;
      zv.position.y = y;
      zv.rotation.y = t * 2.4 + i;
      rep.visible = pada;
      rep.position.y = y;
      krug.scale.setScalar(pada ? 1.7 - (s / KISA.pada) * 0.7 : 1);
      // zadnje tri sekunde trepće
      zv.visible = pada || KISA.pada + KISA.traje - s > 3 || Math.sin(t * 16) > -0.3;
      if (!pada && Math.hypot(p.x - z.x, p.z - z.z) < 1.6 && this.posao(i)) {
        R.uzeto.add(i);
        z.o.removeFromParent();
        R.zv.delete(i);
        g.audio.pickup();
        this.ton(660 + (R.uzeto.size % 8) * 70, 0.18, 'sine', 0.12, 0.05);
        this.prasak(a.x + z.x, this.tlo(z.x, z.z) + 0.9, a.z + z.z, 0xffe27a, 16, 3);
      }
    }
  }

  tick_kanjon(dt, t) {
    const R = this.R;
    const g = this.g;
    R.stvari.forEach((o, i) => {
      const u = o.userData.stup;
      u.visible = i === R.red;
      if (i === R.red) u.material.opacity = 0.16 + Math.sin(t * 4) * 0.07;
    });
    const s = STAZA[R.red];
    if (Math.hypot(g.pos.x - s.x, g.pos.z - s.z) > VRATA_R - 1.5 || !this.posao(R.red)) return;
    if (R.red === 0) R.krugOd = g.time;
    R.red++;
    g.audio.pickup();
    this.ton(523 + R.red * 40, 0.14, 'square', 0.06);
    this.prasak(s.x, g.pos.y + 1.5, s.z, 0xffe27a, 16, 3);
    if (R.red < STAZA.length) return;
    R.red = 0;
    R.krug++;
    const v = Math.round((g.time - R.krugOd) * 10) / 10;
    const rekord = !this.st.utrka || v < this.st.utrka;
    if (rekord) this.st.utrka = v;
    g.effects.confetti(V.set(s.x, g.pos.y + 1.2, s.z));
    g.audio.success();
    this.toast('🏁', `Cilj! ${v.toFixed(1)} s`, `${rekord ? 'To je tvoj najbolji krug! ' : `Najbolji krug ti je ${this.st.utrka.toFixed(1)} s. `}Pritisni [E] i vraćaš se na start.`, 6000);
  }

  tick_dine(dt, t) {
    this.R.stvari.forEach((o, i) => {
      const ima = !this.iskopano(i);
      const u = o.userData;
      u.s = (u.s ?? 1) + ((ima ? 1 : 0.02) - (u.s ?? 1)) * Math.min(1, dt * 6);
      o.scale.setScalar(u.s);
      o.visible = u.s > 0.05;
      u.sjaj.material.opacity = 0.4 + Math.sin(t * 3 + i) * 0.2;
    });
  }

  tick_jezero(dt, t) {
    const R = this.R;
    const g = this.g;
    const a = this.A;
    const p = this.kod();
    R.vraca ??= SMECE.map(() => 0);
    R.stvari.forEach((o, i) => {
      const ima = t >= R.vraca[i];
      o.visible = ima;
      if (!ima) return;
      const q = SMECE[i];
      o.position.y = this.w.waterSurfaceAt(a.x + q.x, a.z + q.z) + Math.sin(t * 1.6 + i) * 0.07;
      o.rotation.y = t * 0.2 + i;
      if (R.nosi < NOSI_NAJVISE && Math.hypot(p.x - q.x, p.z - q.z) < 1.9) {
        const n = R.nosi + 1;
        R.vraca[i] = t + 26; // vjetar kasnije donese novi komad
        this.uzmiTeret('smece');
        R.nosi = n;
        this.teret.scale.setScalar(0.8 + n * 0.25);
        g.effects.splash(new THREE.Vector3(a.x + q.x, o.position.y, a.z + q.z));
        if (n === NOSI_NAJVISE) this.toast('♻️', 'Puna usta!', 'Odnesi smeće u kante na obali. Zlatna zvijezda na maloj karti pokazuje put.', 4000);
      }
    });
    if (R.nosi && Math.hypot(p.x - KANTE.x, p.z - KANTE.z) < KANTE.r) {
      const n = R.nosi;
      if (!this.posao(0, { n })) return;
      this.ispusti();
      g.audio.success();
      this.prasak(a.x + KANTE.x, this.tlo(KANTE.x, KANTE.z) + 1.6, a.z + KANTE.z, 0x7dff8a, 10 + n * 6, 3);
    }
  }

  primiOvce(m) {
    const R = this.R;
    if (!R?.ovce || m.e !== this.e?.id || !this.grupa || !Array.isArray(m.o)) return;
    m.o.slice(0, 40).forEach(([x, z, ry, u], i) => {
      let o = R.ovce[i];
      if (!o) {
        o = R.ovce[i] = { o: napraviOvcu(i), x: x / 20, z: z / 20, ry: ry / 20, u: 0 };
        this.grupa.add(o.o);
        o.o.position.set(this.A.x + o.x, this.tlo(o.x, o.z), this.A.z + o.z);
      }
      if (u && !o.u && this.naIgralistu()) {
        this.ton(620, 0.12, 'triangle', 0.12);
        this.ton(830, 0.2, 'triangle', 0.12, 0.12);
        this.prasak(this.A.x + x / 20, this.tlo() + 1, this.A.z + z / 20, 0x7dff8a, 14, 2.6);
      }
      Object.assign(o, { x: x / 20, z: z / 20, ry: ry / 20, u });
    });
  }
  tick_cvijet(dt, t) {
    const k = 1 - Math.exp(-dt * 7);
    const a = this.A;
    this.R.ovce.forEach((s, i) => {
      const p = s.o.position;
      const dx = a.x + s.x - p.x;
      const dz = a.z + s.z - p.z;
      p.x += dx * k;
      p.z += dz * k;
      const ide = Math.hypot(dx, dz) > 0.05;
      p.y = this.w.groundHeight(p.x, p.z) + (ide ? Math.abs(Math.sin(t * 9 + i)) * 0.09 : 0);
      const r = s.ry - s.o.rotation.y;
      s.o.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * k;
    });
    if (this.naIgralistu() && this.g.time > (this.R.bleji || 0)) {
      this.R.bleji = this.g.time + 3 + Math.random() * 5;
      for (let i = 0; i < 4; i++) this.ton(330 + (i % 2) * 30, 0.1, 'sawtooth', 0.025, i * 0.09);
    }
  }

  tick_gljive(dt, t) {
    const R = this.R;
    const polja = this.w.dogadanja.gljive?.polja;
    const runda = Math.floor(t / PODIJ.runda);
    const f = t - runda * PODIJ.runda;
    if (R.runda !== runda) {
      R.runda = runda;
      R.pod = podij(R.seme, runda);
      R.takt = -1;
      polja?.forEach((o, i) => {
        const b = BOJE[R.pod.polja[i]].hex;
        o.material.color.setHex(b);
        o.material.emissive.setHex(b);
        o.position.y = 0.08;
      });
    }
    const p = this.kod();
    const ja = poljeNa(p.x, p.z);
    const kraj = f >= PODIJ.gledaj;
    polja?.forEach((o, i) => {
      const dobro = R.pod.polja[i] === R.pod.trazi;
      o.position.y += ((kraj && !dobro ? 0.0 : 0.08) - o.position.y) * Math.min(1, dt * 8);
      o.material.emissiveIntensity = kraj ? (dobro ? 0.75 : 0.02) : i === ja ? 0.55 : 0.18 + Math.max(0, Math.sin(t * 6.28)) * 0.1;
    });
    // jednostavan ritam: bubanj i melodija, brži pred kraj runde
    if (this.naIgralistu(12)) {
      const takt = Math.floor(f / (f > 3 ? 0.25 : 0.5));
      if (takt !== R.takt && !kraj) {
        R.takt = takt;
        this.ton([262, 330, 392, 330, 294, 349, 440, 349][takt % 8], 0.16, 'square', 0.035);
        if (takt % 2 === 0) this.ton(95, 0.12, 'sine', 0.16, 0, -45);
      }
    }
    if (kraj && R.ocijenjeno !== runda && this.naIgralistu()) {
      R.ocijenjeno = runda;
      if (ja < 0) return;
      const a = this.A;
      if (R.pod.polja[ja] === R.pod.trazi && this.posao(runda)) {
        this.ton(784, 0.2, 'triangle', 0.14);
        this.ton(1046, 0.3, 'triangle', 0.14, 0.1);
        this.prasak(this.g.pos.x, this.g.pos.y + 1, this.g.pos.z, BOJE[R.pod.trazi].hex, 22, 3.4);
      } else {
        this.ton(220, 0.25, 'triangle', 0.1, 0, -60);
        this.g.effects.dim?.(V.set(a.x + p.x, this.g.pos.y + 0.4, a.z + p.z), 0xb8a8d8, 5);
      }
    }
  }

  // ------------------------------------------------------------ skitnice (Ferdo i Luna)
  vodiSkitnice(dt) {
    const g = this.g;
    this.skitnice ??= (g.npcs || []).filter((n) => n.npc.skitnica != null).map((n) => {
      const s = { n, kasni: 0, hoda: false, visina: n.baseY - n.mesh.position.y };
      const pas = n.mesh.userData.update;
      n.mesh.userData.update = (d) => pas?.(d, { moving: s.hoda, running: false, speed: s.hoda ? 2 : 0, airborne: false, pose: s.hoda ? null : 'sit', zivo: true });
      return s;
    });
    for (const s of this.skitnice) {
      const p = s.n.mesh.position;
      const blizu = Math.hypot(p.x - g.pos.x, p.z - g.pos.z) < 3.6;
      // stane i sjedne kad mu priđeš, a poslije malo požuri da stigne svoj red
      if (blizu) s.kasni += dt * 1000;
      else if (s.kasni > 0) s.kasni = Math.max(0, s.kasni - dt * 600);
      s.hoda = !blizu;
      const q = skitnicaNa(s.n.npc.skitnica, Date.now() - s.kasni);
      p.set(q.x, this.w.groundHeight(q.x, q.z), q.z);
      s.n.npc.x = q.x;
      s.n.npc.z = q.z;
      s.n.wrap.position.x = q.x;
      s.n.wrap.position.z = q.z;
      s.n.baseY = p.y + s.visina;
      const r = (blizu ? Math.atan2(g.pos.x - q.x, g.pos.z - q.z) : q.ry) - s.n.mesh.rotation.y;
      s.n.mesh.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 6);
    }
  }
  /** Prvi susret sa skitnicom svaki dan donosi mali dar. Vrati true ako je razgovor preuzet. */
  skitnica(npc) {
    const dan = danasnjiDan();
    if (this.st.susret[npc.id] === dan) return false;
    this.st.susret[npc.id] = dan;
    this.st.zetoni += 1;
    this.g.ui.openDialogue({ npc, questTag: 'DANAŠNJI SUSRET', lines: [npc.id === 'dv_ferdo' ? 'Stani! Imam pismo za tebe. Piše: „Najboljem psu na putu.” Unutra je i nešto sitno.' : 'Opet se srećemo! Na putu sam našla ovo i odmah sam pomislila na tebe.', npc.idle[Math.floor(Math.random() * npc.idle.length)]] });
    this.g.rewardSimple({ bones: 12, xp: 15, icon: npc.emoji, title: `Dar: ${npc.name}`, text: '+1 🎟️ žeton. Sutra opet!' });
    return true;
  }

  // ------------------------------------------------------------ traka na vrhu
  /** Poziv na događanje stoji najviše 20 sekundi ili dok ga igrač ne zatvori. Poslije ga pamti ploča. */
  pozivVidljiv(id, sad = Date.now()) {
    if (this.poziv?.id !== id) this.poziv = { id, od: sad, skriven: false };
    if (sad - this.poziv.od >= POZIV_STOJI) this.poziv.skriven = true;
    return !this.poziv.skriven;
  }
  skrijPoziv() {
    if (this.poziv) this.poziv.skriven = true;
    this.crtajHud(this.hudPodaci());
  }
  hudPodaci() {
    const g = this.g;
    const e = this.e;
    if (!e || this.g.traveling) return null;
    const D = DOGADANJA[e.v];
    const tu = this.naIgralistu(e.v === 'jezero' ? 6 : 10);
    const jos = mmss(e.do - Date.now());
    if (e.faza === 'kraj') return this.st.ceka?.id === e.id ? { b: '🎁 Otvori svoju škrinju', m: `[E] · još ${jos}` } : null;
    // u gradu ima i drugog posla: poziv stoji dok se skuplja društvo, a poslije ga pamti ploča
    if (!tu && !this.uDivljini && (g.pocetnik || g.moci?.natjecanje() || (e.faza === 'traje' && this.t > 30))) return null;
    if (!tu && !this.pozivVidljiv(e.id)) return null;
    if (!tu) return { b: `${D.icon} ${D.name}`, m: e.faza === 'najava' ? `počinje za ${jos}` : `traje još ${jos} · ${e.n}/${e.cilj}`, gumb: true };
    if (e.faza === 'najava') return { b: `${D.icon} ${D.name}`, m: `Počinje za ${jos}. ${D.kako}`, k: (Date.now() - this.najavaOd) / Math.max(1, e.do - this.najavaOd) };
    const R = this.R;
    let m = '';
    let ok = false;
    if (this.grad && R) {
      const h = this.grad.hud(this, this.t);
      if (h.b) return { b: h.b, m: `${h.m ? `${h.m} · ` : ''}zajedno ${e.n}/${e.cilj} · ti: ${this.moje} · ${jos}`, k: e.n / e.cilj, ok: !!h.ok };
      m = h.m;
      ok = !!h.ok;
    } else if (e.v === 'snijeg') {
      ok = jetiNa(this.t).faza === 'slusa';
      m = ok ? 'Jura sluša: laj! [B]' : 'Pazi, udara nogom! Skoči: [Skok]';
    } else if (e.v === 'prasuma') m = R?.nosi ? 'Trči do vatre i izlij vodu: [E]' : 'Napuni vjedro u sredini: [E]';
    else if (e.v === 'kristal') m = 'Trči do svijetlih krugova';
    else if (e.v === 'kanjon') m = `Vrata ${(R?.red || 0) + 1}/${STAZA.length}${R?.red ? ` · ${(this.g.time - R.krugOd).toFixed(0)} s` : ''}`;
    else if (e.v === 'dine') m = this.kopa ? 'Kopaš…' : 'Kopaj svoje hrpe: [E]';
    else if (e.v === 'jezero') m = R?.nosi ? `Nosiš ${R.nosi}/${NOSI_NAJVISE}. Kante su na obali` : 'Doplivaj do smeća';
    else if (e.v === 'krijes') m = R?.nosi ? 'Dodaj na krijes u sredini: [E]' : 'Uzmi cjepanicu s hrpe: [E]';
    else if (e.v === 'bor' && R) {
      const q = BOR.kuglice[this.zeli];
      m = R.nosi ? 'Objesi kuglicu na bor: [E]' : `Bor želi ${q.icon} ${q.ime} kuglicu`;
    } else if (e.v === 'cvijet') m = 'Stani iza ovce i guraj je u tor';
    else if (e.v === 'gljive' && R?.pod) {
      const f = this.t % PODIJ.runda;
      const b = BOJE[R.pod.trazi];
      const p = this.kod();
      ok = R.pod.polja[poljeNa(p.x, p.z)] === R.pod.trazi;
      return { b: f < PODIJ.gledaj ? `${b.icon} Stani na ${b.ime}! ${Math.ceil(PODIJ.gledaj - f)}` : ok ? 'Bravo! 🎶' : 'Sljedeća boja…', m: `Zajedno ${e.n}/${e.cilj} · ti ${this.moje} · ${jos}`, k: e.n / e.cilj, ok };
    }
    return { b: `${D.icon} ${e.n}/${e.cilj} · ${jos}`, m: `${m} · ti: ${this.moje}`, k: e.n / e.cilj, ok };
  }
  crtajHud(h) {
    // čuda i mini igre imaju svoju traku na istom mjestu
    if (h && document.body.classList.contains?.('cudoHud')) h = null;
    const txt = h ? `<b>${h.b}</b>${h.k != null ? `<div class="dogTraka${h.ok ? ' ok' : ''}"><s style="width:${Math.round(Math.max(0, Math.min(1, h.k)) * 100)}%"></s></div>` : ''}${h.m ? `<small>${keyText(h.m)}</small>` : ''}${h.gumb ? `<button type="button" class="dogGumb" data-dog="kreni">Kreni 🐾${this.naDodir() ? '' : ' (N)'}</button><button type="button" class="dogZatvori" data-dog="skrij" aria-label="Zatvori poziv">✕</button>` : ''}` : '';
    if (txt === this.hudTxt) return;
    this.hudTxt = txt;
    this.hud.innerHTML = txt;
    this.hud.classList.toggle('hidden', !txt);
    document.body.classList.toggle('dogHudOn', !!txt);
  }
}
