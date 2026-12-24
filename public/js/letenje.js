// Letenje iznad Divljine: avion s Livadskog aerodroma i zmaj sa zmajišta ili iz ruksaka.
// Pravila leta su u letenje-podaci.js, izgled u letenje-modeli.js. Ovdje je ono što pas radi i vidi:
//  • avion    ubrza po pisti, poleti, sleti gdje je ravno, a s [E] se iz njega iskoči sa zmajem
//  • zmaj     vitlo ga povuče uvis, a topli zrak iznad tabora diže ga natrag
//  • kolutovi krug na vrijeme preko Velikog jezera, a mete za zmaja daju zvjezdice
// Drugi psi vide letjelicu preko `obj` id `le_<igrač>`: { v: 'avion' | 'zmaj', b: boja }, bez izmjene protokola.
import * as THREE from 'three';
import {
  VRSTE, zmajZa, noviAvion, korakAviona, noviZmaj, korakZmaja, uzgonNa, najbliziTopli, ZMAJ, ravnoZaSlijetanje,
  AEROI, BOJE_AVIONA, BOJE_UTRKE, PARKING_Z, startPiste, ZMAJISTA, METE_ZMAJA, zvjezdiceMete, KOLUTOVI, krozKolut, medalja, VRIJEME_KOLUTOVA, popraviLetenje,
} from './letenje-podaci.js';
import { GARAZA, cistoVozilo, mojeVozilo } from './vozila-podaci.js';
import { prozorGaraze } from './garaza.js';
import { napraviAvion, napraviZmaj, napraviKolutove, napraviTopli, SJEDALO } from './letenje-modeli.js';
import { vidiVozilo } from './cuda-modeli.js';
import { VODA_Y } from './divljina-teren.js';
import { keyText } from './ui.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';
import { ZAREZ } from './jezik.js';

const PRVI_PUT = { bones: 60, xp: 70 };
const OPET = { bones: 14, xp: 18 };
const MEDALJA = ['', '🥉', '🥈', '🥇'];
const V = new THREE.Vector3();
const sek = (t) => t.toFixed(1).replace('.', ZAREZ);

export class Letenje {
  constructor(game) {
    this.g = game;
    this.st = game.progress.letenje = popraviLetenje(game.progress.letenje);
    for (const id of this.st.gotovo) (game.progress.flags ||= {})[`dv_let_${id}`] = true;
    this.v = null; // let u tijeku: { m: 'avion' | 'zmaj', s: stanje, boja, … }
    this.mesh = null;
    this.meko = false; // skok iz letjelice: pas pada mekano
    this.parkiran = null; // avion iz kojeg je pas izašao: { s, boja, mesh }
    this.drugi = new Map(); // drugi igrači: id → { v, b }
    this.tude = new Map(); // id → { v, b, mesh, ry, y, nagib, kut }
    this.natjecaj = null; // utrka aviona ili zmajeva (sport-letenje.js): { ceka, hud(), zmajSletio(sto, s) }
    this.krug = null; // let kroz kolutove: { i, t }
    this.topli = [];
    this.t = 0;
    this.hud = document.createElement('div');
    this.hud.id = 'letHud';
    this.hud.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.hud);
    this.hudTxt = '';
    const on = (tip, fn) => {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    };
    on('obj', (m) => m.region === 'divljina' && this.primi(m.id, m.s));
    on('objs', (m) => {
      if (m.region !== 'divljina' || !Array.isArray(m.list)) return;
      this.drugi.clear();
      for (const [id, s] of m.list) this.primi(id, s);
    });
    // svijet kakvim ga vidi letjelica
    this.W = {
      tlo: (x, z) => this.w.groundHeight(x, z),
      voda: (x, z) => this.w.isWater(x, z),
      zapreka: (x, z, y) => this.w.isBlocked(x, z, 1.1, y)?.h || 0,
      uzgon: uzgonNa,
      get granice() {
        return game.worlds.divljina.bounds;
      },
    };
  }

  // ------------------------------------------------------------ pomagala
  get ovdje() {
    return this.g.region === 'divljina';
  }
  get w() {
    return this.g.worlds.divljina;
  }
  get vozi() {
    return !!this.v;
  }
  /** Koliko je pas iznad tla (0 kad ne leti). */
  get visina() {
    return this.v ? this.v.s.y - this.w.groundHeight(this.v.s.x, this.v.s.z) : 0;
  }
  get visoko() {
    return this.visina > 25;
  }
  get kamera() {
    return this.v ? (this.v.m === 'avion' ? 2.3 : 1.9) : 0;
  }
  get poza() {
    return this.v ? (this.v.m === 'avion' ? 'sit' : 'jump') : null;
  }
  pilot() {
    return this.g.sportovi.statsi();
  }
  ton(f, d = 0.15, tip = 'triangle', v = 0.12, kad = 0, klizi = 0) {
    this.g.audio.tone?.(f, d, tip, v, kad, klizi);
  }
  toast(icon, title, text, ms = 6000) {
    this.g.ui.toast({ icon, title, text: keyText(text), ms });
  }
  smeta() {
    const g = this.g;
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.gradnja?.build) return 'Prvo završi gradnju.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlaka.';
    if (g.cuda?.vozi || g.sportovi?.run || g.dogadanja?.pomaze || g.zabava?.run) return 'Prvo završi igru koju već igraš.';
    return '';
  }

  // ------------------------------------------------------------ nagrade
  zavrsi(id, icon, title, text, bonus = 0) {
    const g = this.g;
    if (!this.st.gotovo.includes(id)) {
      this.st.gotovo.push(id);
      g.rewardSimple({ ...PRVI_PUT, icon, title, text });
      g.setFlag(`dv_let_${id}`);
    } else {
      const udio = udioZaDanas(g.progress, `let_${id}`);
      g.rewardSimple({ bones: Math.round(OPET.bones * (1 + bonus) * udio), xp: Math.round(OPET.xp * (1 + bonus) * udio * rastSRazinom(g.levelInfo.level)), icon, title, text: `${text}${napomenaUdjela(udio)}` });
    }
    g.updateTracker();
    g.saveSoon();
  }

  // ------------------------------------------------------------ mreža
  javi() {
    const g = this.g;
    if (!this.ovdje || !g.selfId) return;
    const s = this.v ? { v: this.v.m, b: this.v.boja, m: this.v.s.model } : null;
    const kljuc = JSON.stringify(s);
    if (kljuc === (this.javljeno ?? 'null')) return;
    this.javljeno = kljuc;
    g.net?.send?.({ t: 'obj', region: 'divljina', id: `le_${g.selfId}`.slice(0, 40), s });
  }
  primi(id, s) {
    if (typeof id !== 'string' || !id.startsWith('le_')) return;
    const tko = id.slice(3);
    if (s && VRSTE.includes(s.v)) this.drugi.set(tko, { v: s.v, b: Math.max(0, Math.min(BOJE_UTRKE.length - 1, s.b | 0)), m: cistoVozilo(s.v, s.m) });
    else this.drugi.delete(tko);
  }
  onRegion() {
    this.prekini();
    this.javljeno = undefined;
    this.drugi.clear();
    this.makniParkiran();
    for (const t of this.tude.values()) t.mesh.removeFromParent();
    this.tude.clear();
  }
  dispose() {
    this.prekini();
    this.makniParkiran();
    for (const t of this.tude.values()) t.mesh.removeFromParent();
    for (const T of this.topli) T.removeFromParent();
    this.w?.letenje?.kolutovi?.removeFromParent();
    if (this.w?.letenje) this.w.letenje.kolutovi = null;
    this.hud.remove();
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    if (!this.ovdje) return [];
    const g = this.g;
    const v = this.v;
    if (this.natjecaj) return [];
    if (v?.m === 'avion') {
      if (!v.s.naTlu) return [{ d: 0, prompt: 'iskoči sa zmajem', run: () => this.iskoci() }];
      return v.s.v < 4 ? [{ d: 0, prompt: 'izađi iz aviona', run: () => this.izadji() }] : [];
    }
    if (v || g.mounted || g.gradnja?.build) return [];
    const { x, z } = g.pos;
    const out = [];
    const visoko = g.pos.y - this.w.groundHeight(x, z) > 4;
    const dodaj = (px, pz, r, prompt, run) => {
      if (visoko) return; // u skoku iznad aviona nudi se samo sklopivi zmaj
      const d = Math.hypot(x - px, z - pz);
      if (d < r) out.push({ d, prompt, run });
    };
    for (const a of AEROI) {
      if (Math.abs(x - a.x) > a.w || Math.abs(z - a.z) > a.d) continue;
      for (const b of BOJE_AVIONA) dodaj(a.x + b.x, a.z + PARKING_Z - 1, 4.2, `sjedni u avion · ${GARAZA.avion[b.id].ime}`, () => this.udjiAvion(b.id, a));
    }
    ZMAJISTA.forEach((q, i) => dodaj(q.x, q.z, 3.4, 'poleti zmajem', () => this.smije() && prozorGaraze(g, 'zmaj', { gumb: 'Poleti! 🪁', kad: () => this.saZmajista(q, i) })));
    if (this.parkiran) dodaj(this.parkiran.s.x, this.parkiran.s.z, 4.5, 'sjedni natrag u avion', () => this.natragUAvion());
    // sklopivi zmaj: nagrada pilotkinje Zore, radi u svakom skoku s visine
    if (!out.length && !g.grounded && !g.swimming && g.progress.quests?.dv_pilot?.status === 'done' && g.pos.y - this.w.groundHeight(x, z) > 5) {
      out.push({ d: 0, prompt: 'raširi zmaja', run: () => this.rasiri(0, 0.5) });
    }
    return out;
  }
  smije() {
    const s = this.smeta();
    if (s) this.toast('✈️', 'Još malo', s);
    return !s;
  }

  // ------------------------------------------------------------ početak i kraj leta
  kreni(m, s, boja) {
    const g = this.g;
    if (g.suljanje) g.toggleSuljanje?.(false);
    this.makni();
    this.v = { m, s, boja, zvuk: 0, uputa: 0 };
    this.mesh = m === 'avion' ? napraviAvion(boja, false, s.model) : napraviZmaj(boja, s.model);
    this.mesh.rotation.order = 'YXZ';
    this.w.root.add(this.mesh);
    this.meko = false;
    g.vault = null;
    g.emote = null;
    g.swimming = false;
    g.dog.rotation.order = 'YXZ';
    g.yaw = s.ry + Math.PI;
    g.gledaoAt = undefined;
    vidiVozilo(true);
    document.body.classList.add('uLetu');
    document.body.classList.toggle('uZmaju', m === 'zmaj');
    this.natpisi(m);
    this.postavi();
    this.javi();
  }
  /** U letu gumbi za skok i trk rade nešto drugo, pa im se promijeni i ime. */
  natpisi(m) {
    const skok = m === 'avion' ? 'gore' : m ? 'zamah' : 'skok';
    const trk = m ? 'turbo' : 'trk';
    for (const e of document.querySelectorAll('.tJump small, [data-tipka="gore"] small')) e.textContent = skok;
    for (const e of document.querySelectorAll('.tRun small, [data-tipka="brzo"] small')) e.textContent = trk;
  }
  makni() {
    this.mesh?.removeFromParent();
    this.mesh = null;
  }
  /** Kraj leta bez obzira na razlog (slijetanje, odlazak iz kraja, izlazak iz igre). */
  prekini() {
    if (!this.v) return;
    const g = this.g;
    this.v = null;
    this.makni();
    this.krug = null;
    vidiVozilo(false);
    document.body.classList.remove('uLetu', 'uZmaju');
    this.natpisi(null);
    g.dog.rotation.set(0, g.ry, 0, 'XYZ');
    g.vy = 0;
    if (this.w?.letenje?.kolutovi) this.w.letenje.kolutovi.visible = false;
    for (const T of this.topli) T.visible = false;
    this.javi();
  }
  udjiAvion(boja, a) {
    if (!this.smije()) return;
    const p = startPiste(boja, a);
    this.makniParkiran();
    this.kreni('avion', noviAvion(p.x, p.z, p.ry, this.w.groundHeight(p.x, p.z), GARAZA.avion[boja].id), boja);
    this.g.snapCamera = true;
    this.paliMotor();
    this.kolutoviVidljivi();
    this.toast('✈️', 'Kapetane, pista je slobodna!', `${GARAZA.avion[boja].ime}: ➕ ${GARAZA.avion[boja].plus}. ➖ ${GARAZA.avion[boja].minus}. Drži [Gas]: avion ubrza i poleti. [Kocnica] ga uspori. Gore i dolje: [Nos], a lijevo i desno skrećeš. Trk ([Shift]) je turbo.`, 9000);
  }
  natragUAvion() {
    if (!this.parkiran || !this.smije()) return;
    const { s, boja } = this.parkiran;
    this.makniParkiran();
    this.kreni('avion', noviAvion(s.x, s.z, s.ry, s.y, s.model), boja);
    this.paliMotor();
    this.kolutoviVidljivi();
  }
  paliMotor() {
    this.g.audio.ensure?.();
    for (let i = 0; i < 6; i++) this.ton(60 + i * 9, 0.12, 'sawtooth', 0.09, i * 0.13, 20);
  }
  kolutoviVidljivi() {
    const vis = this.w.letenje;
    if (!vis.kolutovi) {
      vis.kolutovi = napraviKolutove((x, z) => this.w.groundHeight(x, z));
      this.w.root.add(vis.kolutovi);
    }
    vis.kolutovi.visible = true;
    this.bojeKolutova(0);
  }
  /** Izlazak na tlu: avion ostane gdje je dok pas ne ode daleko. */
  izadji() {
    const g = this.g;
    const { s, boja } = this.v;
    const mesh = this.mesh;
    this.mesh = null;
    this.prekini();
    mesh.rotation.set(0, s.ry, 0);
    mesh.position.set(s.x, s.y + SJEDALO, s.z);
    this.parkiran = { s, boja, mesh };
    // pas iskoči na lijevu stranu, ispred krila; ako je tamo zapreka, na desnu
    for (const k of [1, -1]) {
      const x = s.x + Math.cos(s.ry) * 2.2 * k;
      const z = s.z - Math.sin(s.ry) * 2.2 * k;
      g.pos.set(x, this.w.groundHeight(x, z) + 0.4, z);
      if (!this.w.isBlocked(x, z, 0.42, g.pos.y)) break;
    }
    g.grounded = false;
  }
  makniParkiran() {
    this.parkiran?.mesh.removeFromParent();
    this.parkiran = null;
  }
  iskoci() {
    const { x, y, z, ry } = this.v.s;
    this.krug = null;
    this.prekini();
    this.g.pos.set(x, y + 1, z);
    this.g.ry = ry;
    this.rasiri(1, 0.7);
    this.toast('🪁', 'Juhuuu!', 'Zmaj te nosi, a avion se sam vraća kući. [Gas] ubrzava, [Kocnica] usporava.');
  }
  saZmajista(q, i) {
    if (!this.smije()) return;
    const g = this.g;
    g.pos.set(q.x, this.w.groundHeight(q.x, q.z) + 0.3, q.z);
    g.ry = q.ry;
    this.rasiri(i, ZMAJ.vitlo);
    this.v.zmajiste = q.id;
    g.snapCamera = true;
    this.toast('🪁', 'Vitlo vuče!', '[Gas] ubrzava, [Kocnica] usporava. Gore i dolje: [Nos]. Skok ([Skok]) je zamah krilima. Iznad tabora te diže topli zrak. Sleti na šarenu metu!', 9000);
  }
  rasiri(boja, vitlo) {
    if (!this.smije()) return;
    const g = this.g;
    const { x, y, z } = g.pos;
    this.kreni('zmaj', noviZmaj(x, z, g.ry, y, this.pilot(), vitlo, mojeVozilo(g.progress, 'zmaj').id), boja);
    g.audio.noise?.(0.5, 0.16, 900);
    if (!this.st.gotovo.includes('zmaj')) this.zavrsi('zmaj', '🪁', 'Letiš zmajem!', 'Zmaj nema motor: nosi te samo zrak. Topli zrak iznad vatre diže te uvis.');
  }

  // ------------------------------------------------------------ let
  /**
   * Što igrač traži od letjelice. Raspored je kao u Battlefieldu: W gas, S kočnica, A i D skretanje, strelice
   * nos i skretanje, Shift turbo. U avionu i razmaknica diže nos, a zmaju je ona zamah. Na dodir i kontroleru
   * palica drži nos i skretanje, a gas i kočnica su gumbi (RT i LT).
   */
  upravljanje() {
    const g = this.g;
    const os = (a, b) => (g.keys.has(a) ? 1 : 0) - (g.keys.has(b) ? 1 : 0);
    const stegni = (v) => THREE.MathUtils.clamp(v, -1, 1);
    const pad = g.platform?.pad;
    const gore = this.v.m === 'avion' && g.keys.has('Space') ? 1 : 0;
    return {
      ix: stegni(os('KeyD', 'KeyA') + os('ArrowRight', 'ArrowLeft') + (g.analog?.x || 0)),
      iz: stegni(os('ArrowUp', 'ArrowDown') + gore + (g.analog?.z || 0)),
      gas: stegni(os('KeyW', 'KeyS') + (pad?.gas || 0)),
      turbo: g.keys.has('ShiftLeft') || g.keys.has('ShiftRight') || !!pad?.sprint,
    };
  }
  /** Zove game.update umjesto hoda. miruj = otvoren je prozor, razgovor ili chat. */
  vodi(dt, miruj = false) {
    const g = this.g;
    // odbrojavanje: motori rade, nitko ne kreće
    const kom = miruj || this.natjecaj?.ceka ? { ix: 0, iz: 0, gas: 0, turbo: false } : this.upravljanje();
    const v = this.v;
    v.gas = kom.gas;
    const zamah = g.jumpQueued != null && g.time - g.jumpQueued < 0.2;
    g.jumpQueued = null;
    const p = this.pilot();
    let sto = '';
    // mali koraci, da ni pri niskom broju slika avion ne prođe kroz brijeg
    const n = Math.max(1, Math.ceil(dt / 0.034));
    for (let i = 0; i < n && !sto; i++) {
      const u = { ...kom, zamah: zamah && i === 0 };
      sto = v.m === 'avion' ? korakAviona(v.s, u, p, this.W, dt / n) : korakZmaja(v.s, u, p, this.W, dt / n);
    }
    g.ry = v.s.ry;
    g.vel.set(0, 0, 0);
    g.vy = 0;
    this.postavi();
    if (v.m === 'avion') this.dogodiloAvion(sto, dt);
    else this.dogodiloZmaj(sto);
    if (this.v) this.zvuci(dt);
    if (!this.v) return;
    g.grounded = v.m === 'avion';
    // kamera se vrati iza letjelice, osim dok igrač sam gleda oko sebe
    if (g.time - (g.gledaoAt ?? -9) > 1.4) {
      const d = v.s.ry + Math.PI - g.yaw;
      g.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-dt * 3.2));
    }
  }
  postavi() {
    const { m, s } = this.v;
    this.g.pos.set(s.x, s.y + (m === 'avion' ? SJEDALO : 0), s.z);
    const kut = m === 'avion' ? (s.naTlu ? 0 : THREE.MathUtils.clamp(-s.vy * 0.032, -0.42, 0.42)) : THREE.MathUtils.clamp(-s.vy * 0.045, -0.4, 0.5);
    this.v.kut = THREE.MathUtils.lerp(this.v.kut ?? kut, kut, 0.15);
    this.v.bok = s.nagib * (m === 'avion' ? 0.75 : 0.6);
    this.mesh?.position.copy(this.g.pos);
    this.mesh?.rotation.set(this.v.kut, s.ry, this.v.bok);
  }
  /** Pas se naginje zajedno s letjelicom. */
  nagniPsa(pas) {
    if (!this.v) return;
    pas.rotation.x = this.v.kut || 0;
    pas.rotation.z = this.v.bok || 0;
  }

  dogodiloAvion(sto, dt) {
    const g = this.g;
    const { s } = this.v;
    if (sto === 'poletio') {
      this.ton(300, 0.5, 'triangle', 0.12, 0, 260);
      g.unlock('let_prvi');
    } else if (sto === 'sletio') {
      g.audio.noise?.(0.25, 0.2, 500);
      g.effects.dust(V.set(s.x, s.y + 0.1, s.z), 0xc7b299);
      if (s.najvisa > 15) this.toast('🛬', 'Meko slijetanje!', `Put: ${Math.round(s.put)} m. Najviše: ${Math.round(s.najvisa)} m iznad tla. Drži [Kocnica] da staneš.`);
      s.put = 0;
      s.najvisa = 0;
    } else if (sto === 'odskok' || sto === 'voda') {
      if (sto === 'voda') g.effects.splash(V.set(s.x, VODA_Y, s.z));
      else g.effects.burst(V.set(s.x, s.y, s.z), 0xffffff, 12, 4);
      this.ton(170, 0.25, 'sine', 0.2, 0, 220);
    } else if (sto === 'zapeo') {
      this.toast('✋', 'Stani malo', 'Ovdje dalje ne može. Okreni se lijevo ili desno pa opet daj gas.');
      this.ton(150, 0.2, 'square', 0.08, 0, -40);
    }
    if (!this.natjecaj && !s.naTlu && s.najvisa >= 40 && !this.st.gotovo.includes('avion')) this.zavrsi('avion', '✈️', 'Iznad oblaka!', '{Popeo|Popela} si se na 40 metara. Odavde se vidi pola Divljine.');
    if (!s.naTlu && !this.natjecaj) this.tickKolutovi(dt);
  }

  dogodiloZmaj(sto) {
    const g = this.g;
    const { s } = this.v;
    if (sto === 'zamah') {
      g.effects.ring(V.set(s.x, s.y + 0.4, s.z), 0xffffff, 1.6, 0.4);
      g.audio.noise?.(0.3, 0.16, 700);
      return;
    }
    if (sto === 'pun') return this.ton(880, 0.12, 'sine', 0.1, 0, 200);
    if (s.put > 1000 && !this.v.daleko) {
      this.v.daleko = true;
      g.unlock('let_daleko');
    }
    if (!sto) return;
    // kraj leta
    const { zmajiste } = this.v;
    this.prekini();
    if (this.natjecaj) return this.natjecaj.zmajSletio(sto, s);
    if (sto === 'voda') {
      g.pos.y = VODA_Y + 0.2;
      this.meko = true;
      return;
    }
    if (sto === 'zapeo') {
      g.grounded = false;
      this.meko = true;
      this.toast('🌳', 'Ups, krošnja!', 'Zmaj je zapeo, a ti polako skačeš dolje.');
      return;
    }
    g.pos.y = this.w.groundHeight(g.pos.x, g.pos.z);
    g.grounded = true;
    g.effects.dust(V.copy(g.pos), 0xc7b299);
    this.naMetu(zmajiste, s);
  }

  // ------------------------------------------------------------ mete za zmaja
  naMetu(zmajiste, s) {
    const g = this.g;
    let naj = null;
    for (const m of METE_ZMAJA) {
      const d = Math.hypot(s.x - m.x, s.z - m.z);
      if (!naj || d < naj.d) naj = { m, d };
    }
    const n = zvjezdiceMete(naj.d);
    if (!n) return;
    // bodovi idu zmajištu čija je to meta, i kad je pas do nje doletio drugim putem
    const z = ZMAJISTA.find((q) => q.id === zmajiste && q.meta === naj.m.id) || ZMAJISTA.find((q) => q.meta === naj.m.id);
    this.st.zv[z.id] = Math.max(this.st.zv[z.id] || 0, n);
    if (n === 3) g.effects.confetti(V.set(g.pos.x, g.pos.y + 1, g.pos.z));
    this.zavrsi('meta', '🎯', `${'⭐'.repeat(n)} Pogodak!`, `{Sletio|Sletjela} si ${sek(naj.d)} m od sredine mete.`, (n - 1) * 0.5);
    if (ZMAJISTA.every((q) => this.st.zv[q.id])) g.unlock('let_mete');
  }

  // ------------------------------------------------------------ kolutovi
  bojeKolutova(iduci) {
    this.w.letenje.kolutovi?.children.forEach((o, i) => {
      const [prsten, sjaj] = o.children;
      o.visible = i >= iduci;
      prsten.material.color.setHex(i === iduci ? 0xffc21f : 0xffffff);
      sjaj.visible = i === iduci;
      o.scale.setScalar(1);
    });
  }
  tickKolutovi(dt) {
    const g = this.g;
    const { s } = this.v;
    const lista = this.w.letenje.kolutovi?.children;
    if (!lista) return;
    if (this.krug) this.krug.t += dt;
    const i = this.krug?.i || 0;
    const o = lista[i];
    if (!o) return;
    o.scale.setScalar(1 + Math.sin(this.t * 5) * 0.035);
    if (!krozKolut(s, KOLUTOVI[i], o.position.y)) {
      // tko odustane od kruga, za minutu i pol može opet krenuti od prvoga
      if (this.krug && this.krug.t > 150) {
        this.krug = null;
        this.bojeKolutova(0);
        this.toast('⭕', 'Krug je istekao', 'Kreni opet od prvog koluta kod aerodroma.');
      }
      return;
    }
    this.krug ||= { i: 0, t: 0 };
    this.krug.i++;
    this.ton(440 * 2 ** ((this.krug.i * 2) / 12), 0.25, 'triangle', 0.16);
    this.ton(660 * 2 ** ((this.krug.i * 2) / 12), 0.25, 'sine', 0.1, 0.08);
    g.effects.burst(V.set(s.x, s.y + 1, s.z), 0xffd23f, 18, 6);
    if (this.krug.i < KOLUTOVI.length) return this.bojeKolutova(this.krug.i);
    const t = this.krug.t;
    const m = medalja(t);
    this.krug = null;
    this.bojeKolutova(0);
    const rekord = !this.st.najbolje || t < this.st.najbolje;
    if (rekord) this.st.najbolje = Math.round(t * 100) / 100;
    if (m === 3) g.unlock('let_zlato');
    const dalje = m === 3 ? 'Brže od ovoga jedva da ide!' : `Za ${['broncu', 'srebro', 'zlato'][m]} treba ${[VRIJEME_KOLUTOVA.bronca, VRIJEME_KOLUTOVA.srebro, VRIJEME_KOLUTOVA.zlato][m]} s.`;
    this.zavrsi('kolutovi', MEDALJA[m] || '⭕', rekord ? `Svi kolutovi: ${sek(t)} s, tvoj rekord!` : `Svi kolutovi: ${sek(t)} s`, dalje, m * 0.5);
  }
  /** Strelica na zaslonu vodi do sljedećeg koluta, a zmaja do njegove mete. */
  cilj() {
    if (!this.v || this.natjecaj) return null;
    if (this.v.m === 'avion') {
      const q = this.g.progress.quests?.dv_pilot;
      if (!this.krug && !(q?.status === 'active' && !this.st.gotovo.includes('kolutovi'))) return null;
      const k = KOLUTOVI[this.krug?.i || 0];
      return { x: k.x, z: k.z, region: 'divljina', label: `kolut ${(this.krug?.i || 0) + 1}/${KOLUTOVI.length}`, questTitle: 'Kolutovi' };
    }
    const z = ZMAJISTA.find((q) => q.id === this.v.zmajiste);
    const m = z && METE_ZMAJA.find((q) => q.id === z.meta);
    return m ? { x: m.x, z: m.z, region: 'divljina', label: 'meta', questTitle: 'Letenje zmajem' } : null;
  }

  // ------------------------------------------------------------ zvuk
  zvuci(dt) {
    const { v } = this;
    if ((v.zvuk -= dt) > 0) return;
    const { s } = v;
    if (v.m === 'avion') {
      v.zvuk = 0.16;
      const f = 48 + s.v * 1.7 + (s.gura ? 14 : 0);
      this.ton(f, 0.24, 'sawtooth', 0.035);
      this.ton(f * 2.02, 0.2, 'triangle', 0.03);
    } else {
      v.zvuk = 0.34;
      this.g.audio.noise?.(0.6, 0.02 + s.v * 0.0025, 380 + s.v * 34, 'bandpass');
    }
  }

  // ------------------------------------------------------------ drugi psi
  tickDrugi(dt) {
    const g = this.g;
    for (const r of g.remotes.values()) {
      const d = r.region === 'divljina' && r.mesh.visible ? this.drugi.get(r.id) : null;
      let t = this.tude.get(r.id);
      if (t && (!d || d.v !== t.v || d.b !== t.b || d.m !== t.m)) {
        t.mesh.removeFromParent();
        this.tude.delete(r.id);
        r.mesh.rotation.set(0, r.ry, 0, 'XYZ');
        t = null;
      }
      if (!d) continue;
      if (!t) {
        t = { ...d, mesh: d.v === 'avion' ? napraviAvion(d.b, false, d.m) : napraviZmaj(d.b, d.m), ry: r.ry, y: r.mesh.position.y, nagib: 0, kut: 0 };
        t.mesh.rotation.order = 'YXZ';
        r.mesh.rotation.order = 'YXZ';
        this.w.root.add(t.mesh);
        this.tude.set(r.id, t);
      }
      const p = r.mesh.position;
      if (dt > 0) {
        const k = 1 - Math.exp(-dt * 5);
        const skrece = Math.atan2(Math.sin(r.ry - t.ry), Math.cos(r.ry - t.ry)) / dt;
        t.nagib += (THREE.MathUtils.clamp(-skrece * 0.6, -0.75, 0.75) - t.nagib) * k;
        t.kut += (THREE.MathUtils.clamp(-((p.y - t.y) / dt) * 0.035, -0.42, 0.42) - t.kut) * k;
      }
      t.ry = r.ry;
      t.y = p.y;
      t.mesh.position.copy(p);
      t.mesh.rotation.set(t.kut, r.ry, t.nagib);
      r.mesh.rotation.x = t.kut;
      r.mesh.rotation.z = t.nagib;
      t.mesh.userData.update(dt, 20);
    }
    for (const [id, t] of this.tude) if (!g.remotes.has(id)) {
      t.mesh.removeFromParent();
      this.tude.delete(id);
    }
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    if (!this.ovdje || !this.w?.letenje) {
      this.crtajHud(null);
      return;
    }
    const g = this.g;
    this.t += dt;
    if (this.meko && (g.grounded || g.swimming)) this.meko = false;
    const { v } = this;
    if (v) {
      v.uputa += dt;
      this.mesh?.userData.update(dt, v.s.v);
    }
    if (this.parkiran) {
      const { s } = this.parkiran;
      if (Math.hypot(g.pos.x - s.x, g.pos.z - s.z) > 90) this.makniParkiran();
    }
    this.tickTopli();
    this.tickDrugi(dt);
    this.crtajHud(v ? this.hudPodaci() : null);
  }
  /** Najbliži stup toplog zraka vidi se samo dok pas leti zmajem. */
  tickTopli() {
    if (this.v?.m !== 'zmaj') return;
    if (!this.topli.length) {
      this.topli.push(napraviTopli(24, ZMAJ.uzgonDo));
      this.w.root.add(this.topli[0]);
    }
    const [T] = this.topli;
    const { s } = this.v;
    const n = najbliziTopli(s.x, s.z);
    T.position.set(n.x, this.w.groundHeight(n.x, n.z), n.z);
    T.visible = true;
    T.userData.update(this.t);
  }

  hudPodaci() {
    if (this.natjecaj?.ceka) return null;
    const { m, s, uputa, gas } = this.v;
    const kmh = Math.round(s.v * 3.6);
    const vis = Math.max(0, Math.round(this.visina));
    const b = `${m === 'avion' ? '✈️' : '🪁'} ${kmh} km/h${gas > 0.1 || s.gura ? ' ▲' : gas < -0.1 ? ' ▼' : ''} · ⬆ ${vis} m`;
    const N = this.natjecaj?.hud();
    if (m === 'avion') {
      if (N) return { b, i: N, traka: s.turbo, u: uputa < 9 ? 'gas [Gas] · koči [Kocnica] · turbo [Shift]' : '' };
      const i = this.krug ? `⭕ ${this.krug.i}/${KOLUTOVI.length} · ${sek(this.krug.t)} s` : '';
      let u = '';
      if (s.naTlu) u = s.v > 1 && s.put < 1 ? '' : 'drži [Gas] i poleti';
      else if (uputa < 14) u = 'gas [Gas] · koči [Kocnica] · gore i dolje [Nos]';
      else if (vis < 25 && !this.krug) u = ravnoZaSlijetanje(this.W, s.x, s.z) ? 'drži [Kocnica] i sletjet ćeš' : 'ovdje se ne može sletjeti';
      return { b, i, traka: s.turbo, u };
    }
    return { b, i: `${N ? `${N} · ` : ''}💨 ${'●'.repeat(s.zamaha)}${'○'.repeat(Math.max(0, zmajZa(this.pilot(), s.model).zamaha - s.zamaha))}`, u: s.uzgon > 1 ? 'Topli zrak te diže! Kruži ovdje.' : uputa < 14 ? 'brže [Gas] · sporije [Kocnica] · nos [Nos] · zamah [Skok]' : '' };
  }
  crtajHud(h) {
    const txt = h ? `<b>${h.b}</b>${h.traka != null ? `<div class="letTraka"><s style="width:${Math.round(h.traka * 100)}%"></s></div>` : ''}${h.i ? `<i>${h.i}</i>` : ''}${h.u ? `<small>${keyText(h.u)}</small>` : ''}` : '';
    if (txt === this.hudTxt) return;
    this.hudTxt = txt;
    this.hud.innerHTML = txt;
    this.hud.classList.toggle('hidden', !txt);
  }
}
