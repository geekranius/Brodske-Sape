// Osam čuda Divljine (podaci: cuda-podaci.js, izgled: cuda-modeli.js):
//  • Divovski klavir      trči po tipkama ili odsviraj pjesmu koju tipke pokazuju
//  • Skakutave gljive     odbijaj se s klobuka na klobuk i skupljaj zvjezdice
//  • Dinkova dolina       jaši dinosaura koji hoda u krug
//  • Vodeni tobogan       mjehur te digne, a niz žlijeb hvataš patkice
//  • Cirkuski top         ciljaj krugom i odleti na jastuk
//  • Leteći tanjur        leti i zrakom kupi kristale
//  • Čarobni kotlić       div, miš, mjehurić ili duga na minutu i pol
//  • Divovski snjegović   kotrljaj grude
// Drugi psi vide tko jaše, leti i kakav je napitak popio: `obj` id `cu_<igrač>`, bez izmjene protokola.
import * as THREE from 'three';
import {
  CUDO, CUDA_IDS, METE, VATRISTE_CUDA, popraviCuda, tipkaNa, TIPKE, frekvencija, PJESME, KLOBUCI, ZVJEZDICE, ODSKOK, TOP, hitac, korakLeta, doskok, metaNa,
  TOBOGAN, stazaTobogana, PATKICE, DINKO, dinkoNa, TANJUR, KRISTALI, NAPITCI, NAPITAK, NAPITAK_S, STOLICI, GRUDE, GRUDA, korakGrude, kakoCudo, dolazak,
} from './cuda-podaci.js';
import { napraviTanjur, vidiVozilo } from './cuda-modeli.js';
import { keyText } from './ui.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';

const PRVI_PUT = { bones: 70, xp: 80 };
const OPET = { bones: 18, xp: 22 };
const DUGA = [0xff5a5a, 0xff9a3d, 0xffd23f, 0x7ddc5a, 0x4aa8ff, 0x8f7bff];
const V = new THREE.Vector3();

export class Cuda {
  constructor(game) {
    this.g = game;
    this.st = game.progress.cuda = popraviCuda(game.progress.cuda);
    this.v = null; // vožnja: pas ne hoda sam ({ m: 'top' | 'tobogan' | 'dino' | 'tanjur', … })
    this.napitak = null; // { id, do }
    this.skala = 1;
    this.meko = false; // odskok s gljive: isti let bez obzira drži li se skok
    this.cilj = null; // „Vodi me” s ploče
    this.pjesma = null;
    this.gruda = null;
    this.zvj = new Set();
    this.natrag = null; // nakon pucnja: [E] vraća u top
    this.drugi = new Map(); // drugi igrači: id → { v, n, do }
    this.tude = new Map(); // tuđi leteći tanjuri
    this.zadnjeTipke = new Map();
    this.staza = null;
    this.t = 0;
    this.hud = document.createElement('div');
    this.hud.id = 'cudaHud';
    this.hud.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.hud);
    this.hudTxt = '';
    this.modal = document.getElementById('cudaModal');
    this.onKlik = (e) => {
      const b = e.target.closest?.('[data-cudo]');
      if (b) this.vodi_me(b.dataset.cudo);
    };
    this.modal?.addEventListener('click', this.onKlik);
    const on = (tip, fn) => {
      game.net?.on?.(tip, fn);
      game.netHandlers?.push([tip, fn]);
    };
    on('obj', (m) => m.region === 'divljina' && this.primi(m.id, m.s, true));
    on('objs', (m) => {
      if (m.region !== 'divljina' || !Array.isArray(m.list)) return;
      this.drugi.clear();
      for (const [id, s] of m.list) this.primi(id, s, false);
    });
  }

  // ------------------------------------------------------------ pomagala
  get ovdje() {
    return this.g.region === 'divljina';
  }
  get w() {
    return this.g.worlds.divljina;
  }
  /** Dijelovi čuda koje se miče, ili null dok nije nacrtano. */
  R(id) {
    const r = this.w?.cuda?.[id];
    return r?.g ? r : null;
  }
  tlo(id) {
    const c = CUDO[id];
    return this.w.groundHeight(c.x, c.z);
  }
  /** Položaj psa prema sredini čuda. */
  kod(id) {
    const c = CUDO[id];
    return { x: this.g.pos.x - c.x, z: this.g.pos.z - c.z };
  }
  ton(f, d = 0.15, tip = 'triangle', v = 0.12, kad = 0, klizi = 0) {
    this.g.audio.tone?.(f, d, tip, v, kad, klizi);
  }
  boing(jako) {
    this.ton(jako ? 240 : 190, 0.3, 'sine', 0.2, 0, jako ? 520 : 340);
  }
  rika() {
    this.ton(150, 0.9, 'sawtooth', 0.12, 0, -70);
    this.ton(226, 0.7, 'triangle', 0.12, 0.05, -110);
    this.g.audio.noise?.(0.7, 0.08, 380);
  }
  prasak(x, y, z, boja, n = 16, brzina = 3) {
    this.g.effects.burst(V.set(x, y, z), boja, n, brzina, { floor: y - 3 });
  }
  toast(icon, title, text, ms = 6000) {
    this.g.ui.toast({ icon, title, text: keyText(text), ms });
  }
  smeta() {
    const g = this.g;
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.gradnja?.build) return 'Prvo završi gradnju.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlaka.';
    if (g.letenje?.vozi) return 'Prvo sleti.';
    return '';
  }

  // ------------------------------------------------------------ nagrade
  zavrsi(id, title, text, bonus = 0) {
    const g = this.g;
    const c = CUDO[id];
    const prvi = !this.st.nadjeno.includes(id);
    if (prvi) {
      this.st.nadjeno.push(id);
      const k = this.st.nadjeno.length;
      g.rewardSimple({ ...PRVI_PUT, icon: c.icon, title: `${title} Čudo ${k}/${CUDA_IDS.length}`, text });
      g.setFlag(`dv_cudo_${id}`);
      g.unlock('cudo_prvo');
      if (k === CUDA_IDS.length) {
        g.unlock('cuda_sva');
        g.oprema?.nagradi('medalja', { min: 'rare' });
        this.vatromet(g.pos);
      }
      if (this.cilj === id) this.cilj = null;
    } else {
      const udio = udioZaDanas(g.progress, `cudo_${id}`);
      g.rewardSimple({ bones: Math.round(OPET.bones * (1 + bonus) * udio), xp: Math.round(OPET.xp * (1 + bonus) * udio * rastSRazinom(g.levelInfo.level)), icon: c.icon, title, text: `${text}${napomenaUdjela(udio)}` });
    }
    g.updateTracker();
    g.saveSoon();
  }

  // ------------------------------------------------------------ mreža
  javi() {
    const g = this.g;
    if (!this.ovdje || !g.selfId) return;
    const v = this.v && this.v.m !== 'top' && this.v.m !== 'tobogan' ? this.v.m : '';
    const n = this.napitak?.id || '';
    const kljuc = `${v}|${n}|${this.napitak?.do || 0}`;
    if (kljuc === this.javljeno) return;
    this.javljeno = kljuc;
    g.net?.send?.({ t: 'obj', region: 'divljina', id: `cu_${g.selfId}`.slice(0, 40), s: v || n ? { v, n, s: this.napitak ? Math.ceil((this.napitak.do - Date.now()) / 1000) : 0 } : null });
  }
  primi(id, s, uzivo) {
    if (typeof id !== 'string' || !id.startsWith('cu_')) return;
    if (id === 'cu_vatromet') {
      if (uzivo && this.ovdje) this.vatromet(VATRISTE_CUDA.vatromet);
      return;
    }
    const tko = id.slice(3);
    if (!s) this.drugi.delete(tko);
    // satovi igrača nisu isti, pa se šalje koliko još traje, a ne do kada
    else this.drugi.set(tko, { v: s.v === 'dino' || s.v === 'tanjur' ? s.v : '', n: NAPITAK[s.n] ? s.n : '', do: Date.now() + Math.min(NAPITAK_S, Number(s.s) || 0) * 1000 });
  }
  onRegion(prije, region) {
    this.prekini();
    this.skini();
    this.javljeno = null;
    this.drugi.clear();
    this.natrag = null;
    this.pjesma = null;
    this.gruda = null;
    this.cilj = region === 'divljina' ? this.cilj : null;
    for (const t of this.tude.values()) t.removeFromParent();
    this.tude.clear();
  }
  dispose() {
    this.prekini();
    this.skini();
    for (const t of this.tude.values()) t.removeFromParent();
    this.hud.remove();
    document.body.classList.remove('cudoHud');
    this.modal?.removeEventListener('click', this.onKlik);
  }

  // ------------------------------------------------------------ kuke iz game.update
  get vozi() {
    return !!this.v;
  }
  /** Koliko puta slabije vuče teža (Mjehurić-napitak). */
  get tezina() {
    return NAPITAK[this.napitak?.id]?.tezina || 1;
  }
  /** Koliko više gleda kamera: divovski pas, dinosaur, tanjur. */
  get kamera() {
    if (this.v?.m === 'dino') return 1.6;
    if (this.v?.m === 'tanjur') return 2.2;
    if (this.v?.m === 'top') return 1.2;
    return Math.max(0, (this.skala - 1) * 1.5);
  }
  get poza() {
    const m = this.v?.m;
    if (!m) return null;
    return m === 'top' && this.v.faza === 'leti' ? 'jump' : 'sit';
  }
  /** Vožnja postavlja psa. ix, iz: lijevo-desno i naprijed-natrag; dx, dz: isti smjer u svijetu. */
  vodi(dt, ix, iz, dx, dz) {
    const g = this.g;
    const skok = g.jumpQueued != null && g.time - g.jumpQueued < 0.2;
    g.jumpQueued = null;
    const v = this.v;
    v.t += dt;
    this[`vozi_${v.m}`](v, Math.min(dt, 0.1), { ix, iz, dx, dz, skok });
    g.vel.set(0, 0, 0);
    if (this.v) {
      g.vy = 0;
      g.grounded = true;
    }
  }
  prekini() {
    const v = this.v;
    if (!v) return;
    this.v = null;
    vidiVozilo(false);
    document.body.classList.remove('cudoVozi');
    this.g.dog.rotation.x = 0;
    this.g.vy = 0;
    if (v.m === 'tanjur') this.vratiTanjur();
    const m = this.w?.cuda?.tobogan?.mjehur;
    if (m) m.visible = false;
    if (this.cijevPrsten) this.cijevPrsten.visible = false;
    this.javi();
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    if (!this.ovdje) return [];
    const g = this.g;
    const v = this.v;
    if (v) {
      if (v.m === 'top') return v.faza === 'cilja' ? [{ d: 0, prompt: 'PALI!', run: () => this.pali() }] : [];
      if (v.m === 'dino') return [{ d: 0, prompt: 'siđi s Dinka', run: () => this.sidjiDinko() }];
      if (v.m === 'tanjur') return [{ d: 0, prompt: 'izađi iz tanjura', run: () => this.sidjiTanjur('Tanjur se sam vraća Zukiju.') }];
      return [];
    }
    if (g.mounted || g.gradnja?.build) return [];
    const out = [];
    const blizu = (x, z, r) => {
      const d = Math.hypot(g.pos.x - x, g.pos.z - z);
      return d < r ? d : null;
    };
    const dodaj = (d, prompt, run) => d != null && out.push({ d, prompt, run });
    dodaj(blizu(VATRISTE_CUDA.ploca.x, VATRISTE_CUDA.ploca.z, 2.8), 'pogledaj ploču čuda', () => this.otvoriPlocu());
    dodaj(blizu(VATRISTE_CUDA.vatromet.x, VATRISTE_CUDA.vatromet.z, 2.8), 'pali vatromet!', () => this.paliVatromet());
    if (this.natrag && g.time < this.natrag && Math.hypot(g.pos.x - CUDO.top.x, g.pos.z - CUDO.top.z) < 160) out.push({ d: 9, prompt: 'natrag u top', run: () => this.udjiTop() });
    const c = CUDA_IDS.find((id) => Math.hypot(g.pos.x - CUDO[id].x, g.pos.z - CUDO[id].z) < CUDO[id].r + 4);
    if (!c) return out;
    const { x, z } = this.kod(c);
    const lok = (lx, lz, r) => {
      const d = Math.hypot(x - lx, z - lz);
      return d < r ? d : null;
    };
    if (c === 'klavir') {
      if (!this.pjesma) dodaj(lok(0, 6.4, 2.6), `odsviraj: ${PJESME[this.st.pjesma % PJESME.length].ime}`, () => this.pocniPjesmu());
      else dodaj(lok(0, 6.4, 2.6), 'prekini pjesmu', () => this.krajPjesme());
    } else if (c === 'dino') {
      const D = dinkoNa(Date.now());
      dodaj(lok(D.x, D.z, 4.6), 'popni se na Dinka', () => this.udjiDinko());
    } else if (c === 'tobogan') dodaj(lok(0, -7.5, 2.4), 'uđi u mjehur i poleti na vrh', () => this.udjiTobogan());
    else if (c === 'top') dodaj(lok(0, 0, 4), 'uđi u top', () => this.udjiTop());
    else if (c === 'tanjur') dodaj(lok(0, 0, 4.4), 'sjedni u leteći tanjur', () => this.udjiTanjur());
    else if (c === 'kotlic') for (const s of STOLICI) dodaj(lok(s.x, s.z, 2.2), `popij: ${NAPITAK[s.id].icon} ${NAPITAK[s.id].ime}`, () => this.popij(s.id));
    else if (c === 'snjegovic' && (!this.gruda || this.gruda.gotov)) dodaj(lok(0, 0, 4.2), this.gruda ? 'napravi novog snjegovića' : 'počni snjegovića', () => this.novaGruda(0));
    return out;
  }
  smije() {
    const s = this.smeta();
    if (s) this.toast('🎪', 'Još malo', s);
    return !s;
  }
  kreni(m, vise) {
    const g = this.g;
    if (g.suljanje) g.toggleSuljanje?.(false);
    this.v = { m, t: 0, ...vise };
    this.natrag = null;
    g.vault = null;
    g.swimming = false;
    g.grounded = true;
    vidiVozilo(true);
    document.body.classList.add('cudoVozi');
    this.javi();
  }

  // ------------------------------------------------------------ klavir
  pocniPjesmu() {
    const i = this.st.pjesma % PJESME.length;
    this.st.pjesma = (i + 1) % PJESME.length;
    this.pjesma = { ...PJESME[i], i: 0, stoji: 0 };
    this.toast('🎹', PJESME[i].ime, 'Trči na tipku koja svijetli i skače. Ako ista tipka zasvijetli opet, samo ostani na njoj.');
  }
  krajPjesme() {
    this.pjesma = null;
  }
  svirajTipku(i, glasno = 1) {
    const f = frekvencija(TIPKE[i].p);
    this.ton(f, 0.7, 'triangle', 0.2 * glasno);
    this.ton(f * 2, 0.35, 'sine', 0.07 * glasno);
    const m = this.R('klavir')?.tipke[i];
    if (m) m.userData.pritisak = 1;
  }
  tickKlavir(dt) {
    const g = this.g;
    const R = this.R('klavir');
    if (!R || !R.g.visible) return;
    const c = CUDO.klavir;
    const y = this.tlo('klavir');
    const trazi = this.pjesma ? this.pjesma.note[this.pjesma.i] : -1;
    // moj pas i svi drugi psi sviraju
    const psi = [['ja', g.pos, g.grounded]];
    for (const r of g.remotes.values()) if (r.region === 'divljina') psi.push([r.id, r.mesh.position, r.mesh.position.y < y + 0.5]);
    for (const [id, p, naTlu] of psi) {
      const k = naTlu ? tipkaNa(p.x - c.x, p.z - c.z) : -1;
      const prije = this.zadnjeTipke.get(id) ?? -1;
      this.zadnjeTipke.set(id, k);
      if (id === 'ja' && this.pjesma) {
        // u pjesmi se čuju samo prave tipke, pa svaki klinac odsvira pravu melodiju
        this.pjesma.stoji = k === trazi ? this.pjesma.stoji + dt : 0;
        if (k !== trazi || k < 0 || (k === prije && this.pjesma.stoji < 0.42)) continue;
        this.pjesma.stoji = 0;
        this.svirajTipku(k);
        this.prasak(c.x + TIPKE[k].x, y + 0.6, g.pos.z, R.tipke[k].userData.sjaj.getHex(), 10, 2.4);
        this.pjesma.i++;
        if (this.pjesma.i >= this.pjesma.note.length) {
          const ime = this.pjesma.ime;
          this.pjesma = null;
          [0, 4, 7, 12].forEach((p2, q) => this.ton(frekvencija(p2 + 12), 0.5, 'triangle', 0.14, 0.35 + q * 0.12));
          g.effects.confetti(V.set(g.pos.x, y + 1.5, g.pos.z).clone());
          this.zavrsi('klavir', 'Bravo, maestro!', `{Odsvirao|Odsvirala} si pjesmu „${ime}”.`);
        }
        continue;
      }
      if (k >= 0 && k !== prije) this.svirajTipku(k, id === 'ja' ? 1 : 0.6);
    }
    const puls = 0.55 + 0.45 * Math.sin(this.t * 7);
    R.tipke.forEach((m, i) => {
      const u = m.userData;
      u.pritisak = Math.max(0, (u.pritisak || 0) - dt * 2.4);
      const jako = i === trazi ? puls : u.pritisak;
      m.material.color.copy(u.boja0).lerp(u.sjaj, jako);
      m.position.y = u.y0 - u.pritisak * 0.05 + (i === trazi ? 0.04 + puls * 0.05 : 0);
    });
  }

  // ------------------------------------------------------------ skakutave gljive
  tickGljive(dt) {
    const g = this.g;
    if (g.grounded && this.meko) this.meko = false;
    const { x, z } = this.kod('gljive');
    const R = this.R('gljive');
    if (Math.hypot(x, z) < 26) {
      const y = g.pos.y - this.tlo('gljive');
      if (g.grounded && !g.swimming && !this.v) {
        const i = KLOBUCI.findIndex((k) => Math.abs(y - k.h) < 0.12 && Math.hypot(x - k.x, z - k.z) < k.r + 0.25);
        if (i >= 0) {
          const jaki = g.keys.has('Space');
          g.vy = (jaki ? ODSKOK.jaki : ODSKOK.obican) * (this.tezina < 1 ? 0.6 : 1);
          g.grounded = false;
          g.lastGrounded = -1;
          g.jumpQueued = null;
          this.meko = true;
          this.boing(jaki);
          if (R) R.klobuci[i].userData.boing = 1;
          this.prasak(g.pos.x, g.pos.y + 0.1, g.pos.z, 0xfff3dc, 8, 2);
        }
      }
      ZVJEZDICE.forEach((s, i) => {
        if (this.zvj.has(i) || Math.hypot(x - s.x, z - s.z) > 1.9 || Math.abs(y + 0.5 - s.y) > 1.7) return;
        this.zvj.add(i);
        this.ton(660 * 2 ** (this.zvj.size / 12), 0.25, 'triangle', 0.18);
        this.prasak(g.pos.x, g.pos.y + 0.6, g.pos.z, 0xffd23f, 20, 4);
        if (this.zvj.size === ZVJEZDICE.length) {
          this.zvjOpet = this.t + 12;
          this.zavrsi('gljive', 'Sve zvjezdice!', '{Doskakutao|Doskakutala} si do najviše gljive.');
        }
      });
    }
    if (this.zvjOpet && this.t > this.zvjOpet) {
      this.zvjOpet = 0;
      this.zvj.clear();
    }
    if (!R?.g.visible) return;
    R.zvjezdice.forEach((m, i) => {
      m.visible = !this.zvj.has(i);
      m.rotation.y = this.t * 2 + i;
      m.position.y = ZVJEZDICE[i].y + Math.sin(this.t * 2 + i) * 0.15;
    });
    for (const k of R.klobuci) {
      const b = (k.userData.boing = Math.max(0, (k.userData.boing || 0) - dt * 1.8));
      const s = Math.sin(b * 16) * b * 0.28;
      k.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    }
  }

  // ------------------------------------------------------------ dinosaur
  udjiDinko() {
    if (!this.smije()) return;
    this.kreni('dino', { nagrada: false });
    this.g.yaw = dinkoNa(Date.now()).ry + Math.PI;
    this.ton(330, 0.2, 'triangle', 0.14);
    this.ton(440, 0.25, 'triangle', 0.14, 0.12);
    this.toast('🦕', 'Drži se!', 'Dinko te nosi oko jezerca. Skok ([Skok]): Dinko se propne i zariče. [E]: siđi.');
  }
  /** Sjedalo na Dinku u svijetu; svaki pas sjedi malo iza prethodnog. */
  sjedalo(red = 0) {
    const D = dinkoNa(Date.now());
    const p = this.R('dino')?.dinko.userData.nagib || 0;
    const iza = 0.1 + red * 0.75;
    return { x: CUDO.dino.x + D.x - Math.sin(D.ry) * iza, y: this.tlo('dino') + DINKO.sjedalo + p * 0.7 - (red ? 0.25 : 0), z: CUDO.dino.z + D.z - Math.cos(D.ry) * iza, ry: D.ry };
  }
  vozi_dino(v, dt, u) {
    const g = this.g;
    const s = this.sjedalo();
    // kamera se okreće zajedno s Dinkom, a igrač je i dalje može okrenuti
    if (v.ry != null) g.yaw += Math.atan2(Math.sin(s.ry - v.ry), Math.cos(s.ry - v.ry));
    v.ry = s.ry;
    g.pos.set(s.x, s.y, s.z);
    g.ry = s.ry;
    if (u.skok && !(this.R('dino')?.dinko.userData.nagib > 0)) {
      this.R('dino')?.dinko.userData.propni();
      this.rika();
    }
    if (!v.nagrada && v.t > 14) {
      v.nagrada = true;
      this.zavrsi('dino', 'Jahač dinosaura!', 'Dinko kaže da si {lagan|lagana} kao list paprati.');
    }
  }
  sidjiDinko() {
    const g = this.g;
    const s = this.sjedalo();
    this.prekini();
    // siđi na vanjsku stranu, dalje od nogu
    g.pos.set(s.x - Math.cos(s.ry) * 2.8, this.tlo('dino') + 2, s.z + Math.sin(s.ry) * 2.8);
    g.grounded = false;
    this.meko = true;
  }
  tickDino(dt) {
    const R = this.R('dino');
    if (!R?.g.visible) return;
    const g = this.g;
    const D = dinkoNa(Date.now());
    R.dinko.position.set(D.x, 0, D.z);
    R.dinko.rotation.y = D.ry;
    R.dinko.userData.update(dt, this.t);
    // mala Dina trči za psom koji je u dolini
    const { x, z } = this.kod('dino');
    const d = R.dina;
    const u = !this.v && Math.hypot(x, z) < 26;
    const cx = u ? x : -3;
    const cz = u ? z : 11.5;
    const dx = cx - d.position.x;
    const dz = cz - d.position.z;
    const L = Math.hypot(dx, dz);
    const hoda = L > (u ? 2.2 : 0.5);
    if (hoda) {
      const v = Math.min(L * 1.6, 6) * dt;
      d.position.x += (dx / L) * v;
      d.position.z += (dz / L) * v;
      const kut = Math.atan2(dx, dz) - d.rotation.y;
      d.rotation.y += Math.atan2(Math.sin(kut), Math.cos(kut)) * Math.min(1, dt * 7);
    }
    d.userData.update(dt, this.t, hoda, 3);
  }

  // ------------------------------------------------------------ vodeni tobogan
  udjiTobogan() {
    if (!this.smije()) return;
    this.staza ||= stazaTobogana();
    this.kreni('tobogan', { faza: 'gore', s: 0, brzina: 5, off: 0, patke: new Set() });
    this.ton(300, 1.8, 'sine', 0.1, 0, 500);
  }
  vozi_tobogan(v, dt, u) {
    const g = this.g;
    const c = CUDO.tobogan;
    const y0 = this.tlo('tobogan');
    const R = this.R('tobogan');
    if (v.faza === 'gore') {
      const k = Math.min(1, v.t / 2.6);
      const e = k * k * (3 - 2 * k);
      g.pos.set(c.x, y0 + 0.3 + (TOBOGAN.vrh + 0.4) * e, c.z - 7.5 + 1.5 * e * e);
      g.ry = Math.PI / 2;
      g.yaw += Math.atan2(Math.sin(-Math.PI / 2 - g.yaw), Math.cos(-Math.PI / 2 - g.yaw)) * Math.min(1, dt * 3);
      if (R) {
        R.mjehur.visible = true;
        R.mjehur.position.set(g.pos.x - c.x, g.pos.y - y0 + 0.6, g.pos.z - c.z);
      }
      if (k >= 1) {
        v.faza = 'dolje';
        if (R) R.mjehur.visible = false;
        this.prasak(g.pos.x, g.pos.y + 0.6, g.pos.z, 0xb8f0ff, 24, 3);
        this.ton(900, 0.12, 'sine', 0.16, 0, 500);
        this.g.audio.noise?.(1.2, 0.1, 900);
      }
      return;
    }
    const st = this.staza;
    const i = Math.min(st.length - 2, Math.floor(v.s));
    const f = Math.min(1, v.s - i);
    const [a, b] = [st[i], st[i + 1]];
    const tx = b[0] - a[0];
    const tz = b[2] - a[2];
    const L = Math.hypot(tx, tz) || 1;
    v.brzina += ((13 + u.iz * 2.5) - v.brzina) * Math.min(1, dt * 0.9);
    v.s += (v.brzina * dt) / TOBOGAN.korak;
    // pas naginje lijevo-desno; bez tipke ga žlijeb vraća u sredinu
    v.off += ((u.ix || 0) * 1.05 - v.off) * Math.min(1, dt * 4.2);
    const w = Math.max(-1, Math.min(1, v.off)) * TOBOGAN.sirina;
    g.pos.set(c.x + a[0] + tx * f - (tz / L) * w, y0 + a[1] + (b[1] - a[1]) * f + v.off * v.off * 0.45 + 0.02, c.z + a[2] + tz * f + (tx / L) * w);
    g.ry = Math.atan2(tx, tz);
    const cilj = g.ry + Math.PI;
    g.yaw += Math.atan2(Math.sin(cilj - g.yaw), Math.cos(cilj - g.yaw)) * Math.min(1, dt * 4.5);
    if ((v.kap = (v.kap || 0) - dt) < 0) {
      v.kap = 0.07;
      g.effects.burst(V.copy(g.pos), 0xdff6ff, 3, 2, { up: 0.7, life: 0.5, size: 0.12, floor: g.pos.y - 2 });
      if (Math.random() < 0.35) g.audio.noise?.(0.3, 0.05, 1400);
    }
    PATKICE.forEach(([k, off], n) => {
      if (v.patke.has(n) || Math.abs(v.s - k * (st.length - 1)) > 2.4 || Math.abs(off - v.off) > 0.62) return;
      v.patke.add(n);
      this.ton(700 + v.patke.size * 60, 0.09, 'square', 0.08, 0, 260);
      this.ton(620 + v.patke.size * 60, 0.1, 'square', 0.07, 0.1, 220);
      this.prasak(g.pos.x, g.pos.y + 0.5, g.pos.z, 0xffd62e, 12, 3);
    });
    if (v.s >= st.length - 1.2) {
      const n = v.patke.size;
      const dir = { x: tx / L, z: tz / L };
      this.prekini();
      g.pos.x += dir.x * 2.4;
      g.pos.z += dir.z * 2.4;
      g.effects.splash(V.set(g.pos.x, 0.05, g.pos.z).clone());
      this.prasak(g.pos.x, 0.4, g.pos.z, 0xdff6ff, 50, 6);
      if (n === PATKICE.length) g.unlock('cudo_patkice');
      this.zavrsi('tobogan', 'Pljuuus!', `Patkica: ${n}/${PATKICE.length}.${n < PATKICE.length ? ' Skreći lijevo i desno pa ih uhvati sve!' : ' Sve na broju!'}`, n / PATKICE.length);
    }
  }
  tickTobogan() {
    const R = this.R('tobogan');
    if (!R?.g.visible) return;
    const p = this.v?.m === 'tobogan' ? this.v.patke : null;
    R.patkice.forEach((m, i) => {
      m.visible = !p?.has(i);
      m.rotation.z = Math.sin(this.t * 3 + i) * 0.14;
    });
  }

  // ------------------------------------------------------------ cirkuski top
  udjiTop() {
    if (!this.smije()) return;
    const c = CUDO.top;
    const m = METE[0];
    this.kreni('top', { faza: 'cilja', smjer: Math.atan2(m.x - c.x, m.z - c.z) + 0.5, snaga: 27 });
    this.g.yaw = this.v.smjer + Math.PI;
    this.ton(200, 0.3, 'triangle', 0.14, 0, 200);
    this.toast('🎪', 'U topu si!', 'Lijevo i desno okreće top, naprijed i natrag mijenja snagu. Namjesti krug na jastuk i pritisni skok ([Skok])!', 7000);
  }
  usta(v) {
    const c = CUDO.top;
    const n = Math.cos(TOP.nagib) * 1.6;
    return { x: c.x + Math.sin(v.smjer) * n, y: this.tlo('top') + TOP.usta, z: c.z + Math.cos(v.smjer) * n };
  }
  vozi_top(v, dt, u) {
    const g = this.g;
    if (v.faza === 'cilja') {
      const kut = -(u.ix || 0) * dt * 0.75;
      v.smjer += kut;
      g.yaw += kut;
      const s0 = v.snaga;
      v.snaga = Math.max(TOP.min, Math.min(TOP.max, v.snaga + (u.iz || 0) * dt * 7));
      if (kut || v.snaga !== s0) {
        if ((v.klik = (v.klik || 0) - dt) < 0) {
          v.klik = 0.13;
          this.ton(130, 0.04, 'square', 0.04);
        }
      }
      const p = this.usta(v);
      g.pos.set(p.x, p.y + 0.7, p.z); // pas viri iz cijevi
      g.ry = v.smjer;
      this.prsten(v, p);
      if (u.skok) this.pali();
      return;
    }
    korakLeta(v.let, dt);
    g.pos.set(v.let.x, v.let.y, v.let.z);
    g.dog.rotation.x = v.t * 5; // salto u letu
    const b = this.w.bounds;
    g.pos.x = Math.max(b.minX, Math.min(b.maxX, g.pos.x));
    g.pos.z = Math.max(b.minZ, Math.min(b.maxZ, g.pos.z));
    if ((v.dim = (v.dim || 0) - dt) < 0) {
      v.dim = 0.05;
      g.effects.burst(V.copy(g.pos), DUGA[Math.floor(v.t * 12) % 6], 3, 0.6, { gravity: 0.6, life: 1.1, up: 0.1, floor: -9 });
    }
    const tlo = this.w.groundHeight(g.pos.x, g.pos.z);
    const m = metaNa(g.pos.x, g.pos.z);
    if (v.let.vy < 0 && g.pos.y <= tlo + (m ? 0.55 : 0.05)) {
      this.prekini();
      g.pos.y = Math.max(tlo, g.pos.y);
      this.natrag = g.time + 14;
      if (m) {
        g.vy = 10;
        g.grounded = false;
        this.meko = true;
        this.boing(true);
        const i = METE.indexOf(m);
        if (i === METE.length - 1) g.unlock('cudo_meta');
        g.effects.confetti(V.set(g.pos.x, tlo + 1, g.pos.z).clone());
        this.zavrsi('top', 'Pun pogodak!', `${['Najbliži', 'Srednji', 'Najdalji'][i]} jastuk je tvoj.`, i * 0.5);
      } else {
        g.effects.dust(V.set(g.pos.x, tlo + 0.1, g.pos.z).clone());
        this.ton(120, 0.25, 'sine', 0.2, 0, -50);
        const d = Math.min(...METE.map((q) => Math.hypot(q.x - g.pos.x, q.z - g.pos.z) - q.r));
        this.toast('🎪', 'Kakav let!', `Do jastuka je falilo ${Math.max(1, Math.round(d))} m. [E]: natrag u top.`);
      }
    }
  }
  /** Krug na tlu gdje će pas pasti. */
  prsten(v, p) {
    if (!this.cijevPrsten) {
      const o = new THREE.Group();
      for (const [a, b, boja] of [[1.5, 2, 0xffffff], [0, 0.6, 0xff3a5a]]) {
        const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.95, depthTest: false, side: THREE.DoubleSide }));
        m.renderOrder = 20;
        o.add(m);
      }
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 12, 8).translate(0, 6, 0), new THREE.MeshBasicMaterial({ color: 0xff3a5a, transparent: true, opacity: 0.55, depthWrite: false }));
      o.add(st);
      o.userData.razmakIgnore = true;
      this.w.root.add(o);
      this.cijevPrsten = o;
    }
    const s = hitac(p.x, p.y, p.z, v.smjer, v.snaga);
    const d = doskok(s, (x, z) => this.w.groundHeight(x, z));
    const m = metaNa(d.x, d.z);
    this.cijevPrsten.visible = true;
    this.cijevPrsten.position.set(d.x, this.w.groundHeight(d.x, d.z) + (m ? 0.9 : 0.15), d.z);
    v.naMeti = !!m;
    this.cijevPrsten.children[1].material.color.setHex(m ? 0x3ee06a : 0xff3a5a);
    this.cijevPrsten.children[2].material.color.setHex(m ? 0x3ee06a : 0xff3a5a);
  }
  pali() {
    const v = this.v;
    if (v?.m !== 'top' || v.faza !== 'cilja') return;
    const p = this.usta(v);
    v.faza = 'leti';
    v.t = 0;
    v.let = hitac(p.x, p.y, p.z, v.smjer, v.snaga);
    this.cijevPrsten.visible = false;
    this.ton(90, 0.5, 'square', 0.22, 0, -55);
    this.g.audio.noise?.(0.5, 0.3, 500);
    this.ton(500, 1.2, 'sine', 0.1, 0.1, 700);
    this.prasak(p.x, p.y + 0.3, p.z, 0xffffff, 40, 5);
    this.prasak(p.x, p.y + 0.3, p.z, 0xffa53a, 24, 6);
  }
  tickTop(dt) {
    const R = this.R('top');
    if (!R?.g.visible) return;
    const v = this.v?.m === 'top' ? this.v : null;
    if (v) R.top.rotation.y = v.smjer;
    const trzaj = v?.faza === 'leti' ? Math.max(0, 0.5 - v.t) : 0;
    R.cijev.position.z = -0.2 - trzaj;
  }

  // ------------------------------------------------------------ leteći tanjur
  udjiTanjur() {
    if (!this.smije()) return;
    const R = this.R('tanjur');
    if (!R) return;
    this.kreni('tanjur', { visina: 3, uzeto: new Set(), x: CUDO.tanjur.x, z: CUDO.tanjur.z, vx: 0, vz: 0, y: this.tlo('tanjur') + 1.9 });
    this.w.cuda.kristali.visible = true;
    this.w.cuda.kristali.children.forEach((k) => {
      k.visible = true;
      k.children[0].position.y = 1.6;
      k.children[1].visible = true;
    });
    for (const [f, d] of [[300, 0], [450, 0.15], [600, 0.3], [900, 0.45]]) this.ton(f, 0.2, 'sine', 0.12, d, 80);
    this.toast('🛸', 'Polijećemo!', `Voziš kao i inače, a dok držiš skok ([Skok]), dižeš se. Kad si nisko nad kristalom, zraka ga pokupi. Ima ih ${KRISTALI.length}.`, 8000);
  }
  vozi_tanjur(v, dt, u) {
    const g = this.g;
    const T = TANJUR;
    const c = CUDO.tanjur;
    const k = 1 - Math.exp(-dt * 2.6);
    v.vx += (u.dx * T.brzina * (u.ix || u.iz ? 1 : 0) - v.vx) * k;
    v.vz += (u.dz * T.brzina * (u.ix || u.iz ? 1 : 0) - v.vz) * k;
    v.x += v.vx * dt;
    v.z += v.vz * dt;
    // nevidljivi rub: Zuki ne da dalje
    const d = Math.hypot(v.x - c.x, v.z - c.z);
    if (d > T.doseg) {
      v.x = c.x + ((v.x - c.x) / d) * T.doseg;
      v.z = c.z + ((v.z - c.z) / d) * T.doseg;
    }
    v.visina = Math.max(T.najnize, Math.min(T.najvise, v.visina + (g.keys.has('Space') ? 9 : -5) * dt));
    const tlo = Math.max(0, this.w.groundHeight(v.x, v.z), this.w.groundHeight(v.x + v.vx * 0.35, v.z + v.vz * 0.35));
    v.y += (tlo + v.visina - v.y) * (1 - Math.exp(-dt * 3.2));
    g.pos.set(v.x, v.y, v.z);
    if (Math.hypot(v.vx, v.vz) > 1) g.ry = Math.atan2(v.vx, v.vz);
    const R = this.R('tanjur');
    let zraka = false;
    KRISTALI.forEach((q, i) => {
      if (v.uzeto.has(i)) return;
      const o = this.w.cuda.kristali.children[i];
      const kr = o.children[0];
      const bliz = Math.hypot(o.position.x - v.x, o.position.z - v.z) < T.zraka && v.y - o.position.y < T.zrakaVisina;
      if (bliz) {
        zraka = true;
        kr.position.y += dt * 6;
        kr.rotation.y += dt * 9;
        if (o.position.y + kr.position.y > v.y - 1.2) {
          v.uzeto.add(i);
          o.visible = false;
          this.ton(520 + v.uzeto.size * 90, 0.3, 'sine', 0.16, 0, 420);
          this.prasak(v.x, v.y, v.z, 0xff8ae0, 26, 4);
        }
      } else {
        kr.position.y = Math.max(1.6, kr.position.y - dt * 8);
        kr.rotation.y += dt * 1.5;
      }
    });
    if (R) {
      R.tanjur.position.set(v.x - c.x, v.y - this.tlo('tanjur') + 0.05, v.z - c.z);
      R.tanjur.rotation.set(THREE.MathUtils.clamp(v.vz * 0.016, -0.25, 0.25), 0, THREE.MathUtils.clamp(-v.vx * 0.016, -0.25, 0.25));
      R.tanjur.userData.zraka.visible = zraka;
    }
    if ((v.zuj = (v.zuj || 0) - dt) < 0) {
      v.zuj = 0.42;
      const f = 150 + v.visina * 5 + Math.hypot(v.vx, v.vz) * 5;
      this.ton(f, 0.5, 'sine', 0.05, 0, zraka ? 160 : 24);
      this.ton(f * 1.5, 0.5, 'sine', 0.025, 0, -20);
    }
    if (v.uzeto.size === KRISTALI.length && !v.gotovo) {
      v.gotovo = true;
      this.zavrsi('tanjur', 'Svemirski as!', 'Zuki ima gorivo za put kući. Možeš letjeti dok ne istekne vrijeme.');
    }
    if (v.t > T.vrijeme) this.sidjiTanjur(v.gotovo ? 'Bio je to pravi svemirski let!' : `Kristala: ${v.uzeto.size}/${KRISTALI.length}. Sjedni opet pa pokupi sve!`);
  }
  sidjiTanjur(text) {
    const g = this.g;
    this.prekini();
    // zraka spusti psa na tlo ispod tanjura
    g.pos.y = Math.max(this.w.groundHeight(g.pos.x, g.pos.z), Math.min(g.pos.y, this.w.groundHeight(g.pos.x, g.pos.z) + 3));
    g.grounded = false;
    this.meko = true;
    this.ton(800, 0.6, 'sine', 0.12, 0, -500);
    if (text) this.toast('🛸', 'Slijetanje', text);
  }
  vratiTanjur() {
    if (this.w?.cuda) this.w.cuda.kristali.visible = false;
    const R = this.R('tanjur');
    if (!R) return;
    R.tanjur.userData.zraka.visible = false;
    R.tanjur.rotation.set(0, 0, 0);
    R.povratak = 1;
  }
  tickTanjur(dt) {
    const R = this.R('tanjur');
    if (!R?.g.visible) return;
    R.tanjur.userData.update(dt, this.t);
    if (this.v?.m === 'tanjur') return;
    const y = 1.9 + Math.sin(this.t * 1.6) * 0.12;
    const p = R.tanjur.position;
    if (R.povratak) {
      // prazan tanjur odleti natrag na postolje
      const L = Math.hypot(p.x, p.z);
      const k = Math.min(1, (dt * Math.max(8, L * 1.5)) / Math.max(L, 0.01));
      p.x -= p.x * k;
      p.z -= p.z * k;
      p.y += (y + Math.min(14, L * 0.6) - p.y) * Math.min(1, dt * 3);
      if (L < 0.1 && Math.abs(p.y - y) < 0.4) R.povratak = 0;
    } else p.set(0, y, 0);
  }

  // ------------------------------------------------------------ čarobni kotlić
  popij(id) {
    const n = NAPITAK[id];
    if (!this.smije()) return;
    const g = this.g;
    this.napitak = { id, do: Date.now() + NAPITAK_S * 1000 };
    if (!this.st.napitci.includes(id)) this.st.napitci.push(id);
    if (this.st.napitci.length === NAPITCI.length) g.unlock('cudo_napitci');
    for (let i = 0; i < 5; i++) this.ton(300 + i * 90, 0.12, 'sine', 0.14, i * 0.09, 120);
    this.prasak(g.pos.x, g.pos.y + 0.6, g.pos.z, n.boja, 40, 4);
    this.javi();
    this.zavrsi('kotlic', `${n.ime}!`, n.opis);
  }
  skini() {
    this.napitak = null;
    if (this.skala !== 1) {
      this.skala = 1;
      this.g.dog.scale.setScalar(1);
    }
  }
  tickNapitak(dt) {
    const g = this.g;
    if (this.napitak && Date.now() > this.napitak.do) {
      this.napitak = null;
      this.prasak(g.pos.x, g.pos.y + 0.6, g.pos.z, 0xffffff, 30, 3);
      this.ton(700, 0.4, 'sine', 0.12, 0, -400);
      this.toast('🧪', 'Čarolija je prošla', 'Opet si {onaj stari|ona stara}. Kod kotlića uvijek ima još!');
      this.javi();
    }
    const cilj = NAPITAK[this.napitak?.id]?.skala || 1;
    if (this.skala !== cilj) {
      this.skala += (cilj - this.skala) * Math.min(1, dt * 4);
      if (Math.abs(this.skala - cilj) < 0.01) this.skala = cilj;
      g.dog.scale.setScalar(this.skala);
    }
    const ide = Math.hypot(g.vel.x, g.vel.z) > 1.5 || this.v?.m === 'dino';
    if (this.napitak?.id === 'duga' && ide) this.duga(g.pos, g.ry, dt, this);
    // divovski koraci
    if (this.napitak?.id === 'div' && ide && g.grounded && (this.korak = (this.korak || 0) - dt) < 0) {
      this.korak = 0.42;
      this.ton(58, 0.18, 'sine', 0.24, 0, -20);
      g.effects.ring(V.copy(g.pos), 0xe8d8b8, 1.2, 0.4);
    }
  }
  /** Duga iza psa: šest traka boje. */
  duga(p, ry, dt, tko) {
    tko.dugaT = (tko.dugaT || 0) - dt;
    if (tko.dugaT > 0) return;
    tko.dugaT = 0.05;
    DUGA.forEach((b, i) => {
      const s = (i - 2.5) * 0.2;
      this.g.effects.burst(V.set(p.x - Math.sin(ry) * 0.7 + Math.cos(ry) * s, p.y + 0.35, p.z - Math.cos(ry) * 0.7 - Math.sin(ry) * s), b, 1, 0.05, { up: -0.7, gravity: 0, life: 1.3, size: 0.2, floor: -9 });
    });
  }

  // ------------------------------------------------------------ divovski snjegović
  novaGruda(red) {
    if (red === 0 && !this.smije()) return;
    const a = [0.9, 2.9, 5][red];
    if (red === 0) {
      this.gruda = { red: 0, gotov: false };
      this.toast('⛄', 'Gradimo snjegovića!', 'Guraj grudu njuškom. Dok se kotrlja, raste. Kad strelica pozeleni, doguraj je u krug u sredini.', 7000);
    }
    Object.assign(this.gruda, { red, s: { x: Math.cos(a) * 9, z: Math.sin(a) * 9, vx: 0, vz: 0, r: GRUDA.pocetak }, spremna: false });
  }
  tickSnjegovic(dt) {
    const g = this.g;
    const R = this.R('snjegovic');
    const G = this.gruda;
    const { x, z } = this.kod('snjegovic');
    if (!R) return;
    const red = G ? (G.gotov ? 3 : G.red) : 0;
    R.dijelovi.forEach((m, i) => (m.visible = i < red));
    R.ukrasi.visible = red === 3;
    const vidi = !!G && !G.gotov;
    R.gruda.visible = R.strelica.visible = vidi;
    R.krug.visible = red < 3;
    if (!R.g.visible) return;
    if (red > 0 && !this.v) {
      // snjegović je čvrst
      const L = Math.hypot(x, z) || 1e-3;
      const r = 1.95;
      if (L < r && g.pos.y < this.tlo('snjegovic') + 4) {
        g.pos.x += (x / L) * (r - L);
        g.pos.z += (z / L) * (r - L);
      }
    }
    if (vidi && Math.hypot(x, z) < 24) {
      const s = G.s;
      const treba = GRUDE[G.red].r;
      const prije = [s.x, s.z];
      const put = korakGrude(s, { x, z, vx: g.vel.x, vz: g.vel.z }, treba, dt);
      if (put > 0.002) {
        const os = V.set(s.z - prije[1], 0, -(s.x - prije[0])).normalize();
        R.gruda.rotateOnWorldAxis(os, put / s.r);
        if ((G.skrip = (G.skrip || 0) - put) < 0) {
          G.skrip = 0.8;
          g.audio.noise?.(0.12, 0.09, 700 - s.r * 220);
        }
      }
      const spremna = s.r >= treba - 0.001;
      if (spremna && !G.spremna) {
        G.spremna = true;
        this.ton(660, 0.15, 'triangle', 0.16);
        this.ton(880, 0.25, 'triangle', 0.16, 0.12);
        this.toast('⛄', 'Dovoljno je velika!', 'Sad je doguraj u zeleni krug u sredini.', 4000);
      }
      if (spremna && Math.hypot(s.x, s.z) < GRUDA.krug + (G.red ? 0.9 : 0)) {
        this.ton(200 + G.red * 90, 0.25, 'sine', 0.24, 0, 160);
        this.prasak(CUDO.snjegovic.x, this.tlo('snjegovic') + 1 + G.red * 1.8, CUDO.snjegovic.z, 0xffffff, 50, 5);
        if (G.red < 2) this.novaGruda(G.red + 1);
        else {
          G.gotov = true;
          G.od = this.t;
          [0, 4, 7, 12, 7, 12].forEach((p, i) => this.ton(frekvencija(p), 0.3, 'triangle', 0.16, i * 0.14));
          this.zavrsi('snjegovic', 'Snjegović je oživio!', 'Pleše samo za tebe. Zaplešite zajedno!');
        }
      }
    }
    if (vidi) {
      const s = G.s;
      R.gruda.position.set(s.x, s.r, s.z);
      R.gruda.scale.setScalar(s.r);
      R.strelica.position.set(s.x, s.r * 2 + 1.1 + Math.sin(this.t * 4) * 0.18, s.z);
      R.strelica.rotation.y = this.t * 2;
      R.strelica.material.color.setHex(G.spremna ? 0x3ee06a : 0xffd23f);
    }
    R.krug.material.color.setHex(G?.spremna && !G.gotov ? 0x3ee06a : 0xff6a6a);
    // ples
    const p = red === 3 ? this.t : 0;
    const nj = Math.sin(p * 3.2);
    R.ukrasi.position.x = 0;
    R.dijelovi.forEach((m, i) => (m.position.x = nj * [0, 0.1, 0.24][i]));
    R.glava.position.x = nj * 0.24;
    R.glava.rotation.set(0, Math.sin(p * 1.6) * 0.5, -nj * 0.12);
    R.ruke.forEach((r, i) => (r.rotation.z = Math.sin(p * 6.4 + i * 1.5) * 0.35));
    if (red === 3 && (G.pahulja = (G.pahulja || 0) - dt) < 0) {
      G.pahulja = 0.35;
      this.prasak(CUDO.snjegovic.x, this.tlo('snjegovic') + 6.6, CUDO.snjegovic.z, 0xffffff, 5, 2.5);
    }
  }

  // ------------------------------------------------------------ Vatrište: ploča i vatromet
  otvoriPlocu() {
    if (!this.modal) return;
    const g = this.g;
    g.ui.closeAllModals();
    const n = this.st.nadjeno.length;
    this.modal.querySelector('#cudaBody').innerHTML = `<p class="cudaUvod">${n >= CUDA_IDS.length ? 'Sva čuda su isprobana. Dođi opet kad god ti se igra!' : `Isprobano: ${n} od ${CUDA_IDS.length}. Dodirni čudo i strelica će te voditi do njega.`}</p>${CUDA_IDS.map((id) => {
      const c = CUDO[id];
      const ima = this.st.nadjeno.includes(id);
      const d = Math.round(Math.hypot(c.x - g.pos.x, c.z - g.pos.z) / 10) * 10;
      return `<button type="button" class="cudaRed${ima ? ' ima' : ''}" data-cudo="${id}"><span class="cudaIk">${c.icon}</span><span class="cudaTxt"><b>${c.name}</b><small>${g.ui.rod(keyText(kakoCudo(id)[1]))}</small></span><span class="cudaDesno">${ima ? '✓' : ''} ${d} m<em>Vodi me</em></span></button>`;
    }).join('')}`;
    g.ui.showModal('cudaModal');
  }
  vodi_me(id) {
    if (!CUDO[id]) return;
    const g = this.g;
    this.cilj = id;
    g.ui.closeModal('cudaModal');
    g.updateTracker();
    const p = g.progress.visited?.includes(`dv_cudo_${id}`);
    this.toast(CUDO[id].icon, CUDO[id].name, p ? 'Slijedi zlatnu zvijezdu na maloj karti, ili skoči tamo brzim putovanjem ([M]).' : 'Slijedi zlatnu zvijezdu na maloj karti. Njuškaj [F] i strelica pokaže put.');
  }
  /** Cilj za kartu i njuh dok pas ide do čuda s ploče (game.selectedTarget). */
  odabraniCilj() {
    if (!this.cilj || !this.ovdje) return null;
    const c = dolazak(this.cilj);
    if (Math.hypot(c.x - this.g.pos.x, c.z - this.g.pos.z) < 14) {
      this.cilj = null;
      return null;
    }
    return { x: c.x, z: c.z, region: 'divljina', label: CUDO[this.cilj].name, questTitle: 'Čudo' };
  }
  trackerItem() {
    if (!this.ovdje) return null;
    if (this.cilj) {
      const c = CUDO[this.cilj];
      return { title: `${c.icon} ${c.name}`, step: `Još ${Math.round(Math.hypot(c.x - this.g.pos.x, c.z - this.g.pos.z))} m. Slijedi zlatnu zvijezdu na karti.`, progress: 0 };
    }
    return null;
  }
  paliVatromet() {
    const g = this.g;
    if (g.time < (this.vatrometOd || 0)) {
      this.toast('🎆', 'Rakete se pune', 'Još malo pa opet!', 2500);
      return;
    }
    this.vatrometOd = g.time + 7;
    this.vatromet(VATRISTE_CUDA.vatromet);
    g.net?.send?.({ t: 'obj', region: 'divljina', id: 'cu_vatromet', s: { n: Math.floor(Math.random() * 1e6) } });
  }
  vatromet(p) {
    const g = this.g;
    const y = this.w.groundHeight(p.x, p.z);
    const d = Math.hypot(p.x - g.pos.x, p.z - g.pos.z);
    if (d > 260) return;
    const glas = Math.max(0.15, 1 - d / 200);
    for (let i = 0; i < 9; i++) {
      const kad = i * 0.45;
      const x = p.x + Math.sin(i * 2.4) * 9;
      const z = p.z + Math.cos(i * 2.4) * 9;
      const h = y + 13 + (i % 3) * 3.5;
      this.ton(500, 0.5, 'sine', 0.06 * glas, kad, 900);
      this.ton(70, 0.4, 'square', 0.12 * glas, kad + 0.55, -30);
      g.effects.queue.push({ delay: kad, fn: () => g.effects.burst(new THREE.Vector3(p.x, y + 1.2, p.z), 0xffe9a8, 12, 1.4, { up: 9, gravity: 5, life: 0.6 }) });
      g.effects.queue.push({ delay: kad + 0.55, fn: () => {
        g.effects.burst(new THREE.Vector3(x, h, z), DUGA[i % 6], 70, 9, { up: 1, gravity: 3.2, life: 1.8, size: 0.26, floor: y });
        g.effects.burst(new THREE.Vector3(x, h, z), DUGA[(i + 3) % 6], 34, 4.5, { up: 1, gravity: 2.6, life: 1.6, size: 0.24, floor: y });
      } });
    }
  }

  // ------------------------------------------------------------ drugi psi
  tickDrugi(dt) {
    const g = this.g;
    let red = this.v?.m === 'dino' ? 1 : 0;
    for (const r of g.remotes.values()) {
      const s = r.region === 'divljina' ? this.drugi.get(r.id) : null;
      const n = s?.n && Date.now() < s.do ? NAPITAK[s.n] : null;
      const cilj = n?.skala || 1;
      const sad = r.mesh.scale.x;
      if (Math.abs(sad - cilj) > 0.001) r.mesh.scale.setScalar(Math.abs(sad - cilj) < 0.01 ? cilj : sad + (cilj - sad) * Math.min(1, dt * 4));
      if (n?.id === 'duga' && r.mesh.visible && (r.target.anim === 'run' || r.target.anim === 'walk')) this.duga(r.mesh.position, r.ry, dt, s);
      if (s?.v === 'dino' && r.mesh.visible) {
        const p = this.sjedalo(red++);
        r.mesh.position.set(p.x, p.y, p.z);
        r.ry = r.mesh.rotation.y = p.ry;
      }
      let t = this.tude.get(r.id);
      if (s?.v === 'tanjur' && r.mesh.visible) {
        if (!t) {
          t = napraviTanjur();
          this.w.root.add(t);
          this.tude.set(r.id, t);
        }
        t.position.copy(r.mesh.position);
        t.userData.update(dt, this.t);
      } else if (t) {
        t.removeFromParent();
        this.tude.delete(r.id);
      }
    }
    for (const [id, t] of this.tude) if (!g.remotes.has(id)) {
      t.removeFromParent();
      this.tude.delete(id);
    }
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    if (!this.ovdje || !this.w?.cuda) {
      this.crtajHud(null);
      return;
    }
    this.t += dt;
    if (this.pjesma && Math.hypot(this.kod('klavir').x, this.kod('klavir').z) > 24) this.pjesma = null;
    if (this.gruda && !this.gruda.gotov && Math.hypot(this.kod('snjegovic').x, this.kod('snjegovic').z) > 60) this.gruda = null;
    this.tickNapitak(dt);
    this.tickKlavir(dt);
    this.tickGljive(dt);
    this.tickDino(dt);
    this.tickTobogan();
    this.tickTop(dt);
    this.tickTanjur(dt);
    this.tickSnjegovic(dt);
    this.tickDrugi(dt);
    this.crtajHud(this.hudPodaci());
  }

  hudPodaci() {
    const v = this.v;
    const traka = (k) => ({ traka: Math.max(0, Math.min(1, k)) });
    if (v?.m === 'top') return v.faza === 'cilja' ? { b: '🎪 Snaga', ...traka((v.snaga - TOP.min) / (TOP.max - TOP.min)), m: v.naMeti ? 'Na jastuku si! Pali: [Skok]' : '◀ ▶ okreni, ▲ ▼ snaga', ok: v.naMeti } : { b: 'Juhuuu!', m: `${Math.round(v.let.y - this.w.groundHeight(v.let.x, v.let.z))} m iznad tla` };
    if (v?.m === 'tobogan') return { b: `🦆 ${v.patke.size}/${PATKICE.length}`, m: v.faza === 'gore' ? 'Mjehur te diže na vrh…' : '◀ ▶ skreći po patkice' };
    if (v?.m === 'tanjur') return { b: `💎 ${v.uzeto.size}/${KRISTALI.length} · ${Math.ceil(TANJUR.vrijeme - v.t)} s`, m: 'gore: drži [Skok]' };
    if (v?.m === 'dino') return { b: '🦕 Dinko', m: '[Skok]: Dinko se propne' };
    if (this.pjesma) return { b: `🎹 ${this.pjesma.i}/${this.pjesma.note.length}`, ...traka(this.pjesma.i / this.pjesma.note.length), m: this.pjesma.ime };
    const uz = (id) => Math.hypot(this.kod(id).x, this.kod(id).z) < CUDO[id].r + 3;
    if (this.gruda && !this.gruda.gotov && uz('snjegovic')) {
      const G = this.gruda;
      return { b: `⛄ Gruda ${G.red + 1}/3`, ...traka((G.s.r - GRUDA.pocetak) / (GRUDE[G.red].r - GRUDA.pocetak)), m: G.spremna ? 'Doguraj je u zeleni krug!' : 'Guraj je da naraste', ok: G.spremna };
    }
    if (this.zvj.size && !this.zvjOpet && uz('gljive')) return { b: `⭐ ${this.zvj.size}/${ZVJEZDICE.length}`, m: 'viši odskok: drži [Skok]' };
    if (this.napitak) {
      const s = Math.max(0, Math.ceil((this.napitak.do - Date.now()) / 1000));
      const n = NAPITAK[this.napitak.id];
      return { b: `${n.icon} ${s} s`, ...traka(s / NAPITAK_S) };
    }
    return null;
  }
  crtajHud(h) {
    const txt = h ? `<b>${h.b}</b>${h.traka != null ? `<div class="cuTraka${h.ok ? ' ok' : ''}"><s style="width:${Math.round(h.traka * 100)}%"></s></div>` : ''}${h.m ? `<small>${keyText(h.m)}</small>` : ''}` : '';
    if (txt === this.hudTxt) return;
    this.hudTxt = txt;
    this.hud.innerHTML = txt;
    this.hud.classList.toggle('hidden', !txt);
    document.body.classList.toggle('cudoHud', !!txt); // sat Divljine se dotle makne
  }
}
