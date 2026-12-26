// Zvukovi svijeta: ambijent mjesta, voda u blizini, izvori na karti (fontana, mlin, slap),
// glasovi životinja i likova, koraci po podlozi i glazba po trenutku.
// Sve je sintetizirano Web Audio API-jem; recepti su u zvuk-podaci.js.
import {
  zvukMjesta, IZVORI, prostorno, podloga, cestaNa, jeNoc, odaberiTemu, jePodzemlje,
} from './zvuk-podaci.js';
import { Glazba } from './glazba.js';
import { HOD } from './zvuk-sinteza.js';
import { citac } from './citanje.js';
import { zamorBuffer } from './zamor.js';
import { jeBozic } from './bozic-podaci.js';
import { naDijelove, glasGovora, izgovorPlan } from './govor.js';

const PODLOGE = ['vjetar', 'grad', 'cvrcci', 'lisce', 'spilja', 'stroj', 'kukuruz', 'rijeka', 'jezero', 'kisa', 'zamor'];
const GLASNOCA_GOVORA = 0.5; // potiho, ispod teksta
const MAX_JEDNOKRATNIH = 7; // istovremeno, da se ništa ne nagomila

export class ZvukSvijeta {
  constructor(game) {
    this.g = game;
    this.a = game.audio;
    this.glazba = new Glazba(this.a);
    this.podloge = null;
    this.izvori = new Map(); // id → { nodes, gain, pan }
    this.cekaj = {}; // sljedeće vrijeme za jednokratni zvuk po vrsti
    this.korakDist = 0;
    this.lijevo = false;
    this.uZraku = false;
    this.vodaT = 0;
    this.vodaBlizu = { rijeka: 0, jezero: 0, pan: 0 };
    this.mjestoT = 0;
    this.mjesto = null;
    this.zivotinjeT = 1;
    this.markerT = 2;
    this.aktivni = 0;
    this.glas = null;
  }

  get ctx() {
    return this.a.ctx;
  }

  // ---------------------------------------------------------------- glavna petlja
  update(dt) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || this.g.disposed) return;
    if (!this.podloge) this.napraviPodloge();
    const g = this.g;
    this.a.pripremiGlas(g.dogSize?.() || 1);
    const t = g.time;
    const noc = jeNoc(new Date().getHours());

    // recept mjesta: dvaput u sekundi je dovoljno
    this.mjestoT -= dt;
    if (this.mjestoT <= 0) {
      this.mjestoT = 0.5;
      const zone = g.world.zoneAt?.(g.pos.x, g.pos.z);
      this.zoneId = zone?.id || '';
      this.kraj = g.world.predjelAt?.(g.pos.x, g.pos.z) || '';
      this.blagdan = jeBozic() && (g.region === 'zagreb' || g.region === 'brod');
      this.mjesto = zvukMjesta(g.region, this.zoneId, noc, this.kraj, this.blagdan);
      // glazba se mijenja tek kad je pas nekoliko sekundi u novom kraju (ne na samoj granici)
      if (this.region !== g.region) {
        this.region = g.region;
        this.glazbaKraj = this.kraj;
        this.krajT = 0;
      } else if (this.kraj !== this.glazbaKraj) {
        this.krajT = (this.krajT || 0) + 0.5;
        if (this.krajT >= 3) {
          this.glazbaKraj = this.kraj;
          this.krajT = 0;
        }
      } else this.krajT = 0;
      this.provjeriVodu();
      this.postaviPodloge();
      this.postaviIzvore();
    }

    this.jednokratni(dt);
    this.zivotinje(dt);
    this.koraci(dt);

    // glazba: izazov ili igra > mjesto i doba dana
    const akcija = !!(g.activity || g.training || g.convoy || g.golf?.active || g.challenges?.run?.phase === 'running');
    const tema = odaberiTemu({ region: g.region, akcija, noc, kraj: this.glazbaKraj, blagdan: this.blagdan, predstava: g.docek?.tema });
    this.glazba.update(tema, akcija || !!g.docek?.tema, this.blagdan);
    // dok lik govori, glazba je tiša
    if ((g.ui.dialogueOpen || citac.cita) && t > (this._duckDo || 0)) {
      this._duckDo = t + 0.5;
      this.a.duck(0.7, citac.cita ? 0.15 : 0.45);
    }
  }

  // ---------------------------------------------------------------- stalne podloge
  napraviPodloge() {
    const c = this.ctx;
    const a = this.a;
    const p = {};
    const petlja = (buf, rate = 1) => {
      const s = c.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.playbackRate.value = rate;
      s.start(c.currentTime, Math.random() * 1.5);
      return s;
    };
    const filtar = (type, f, q = 0.8) => {
      const b = c.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      return b;
    };
    const lfo = (rate, depth, target) => {
      const o = c.createOscillator();
      o.frequency.value = rate;
      const g = c.createGain();
      g.gain.value = depth;
      o.connect(g).connect(target);
      o.start();
      return o;
    };
    const izlaz = (pan = 0) => {
      const g = c.createGain();
      g.gain.value = 0;
      let node = g;
      let panNode = null;
      if (c.createStereoPanner) {
        panNode = c.createStereoPanner();
        panNode.pan.value = pan;
        g.connect(panNode);
        node = panNode;
      }
      node.connect(a.svijet);
      return { g, panNode };
    };
    const izvori = [];
    // vjetar: smeđi šum, valovi naleta
    {
      const o = izlaz();
      const f = filtar('lowpass', 420);
      const sw = c.createGain();
      sw.gain.value = 0.7;
      lfo(0.09, 0.3, sw.gain);
      lfo(0.13, 160, f.frequency);
      izvori.push(petlja(a.brownBuf).connect(f).connect(sw).connect(o.g) && null);
      p.vjetar = { ...o, max: 0.5 };
    }
    // gradski žamor: pojasni šum s lakim titrajem
    {
      const o = izlaz();
      const f = filtar('bandpass', 520, 0.6);
      const f2 = filtar('lowpass', 1400);
      const sw = c.createGain();
      sw.gain.value = 0.8;
      lfo(0.6, 0.12, sw.gain);
      petlja(a.brownBuf, 1.6).connect(f).connect(f2).connect(sw).connect(o.g);
      p.grad = { ...o, max: 0.45 };
    }
    // žamor ljudi na Adventu: snimka se složi tek kad prvi put zatreba
    {
      const o = izlaz();
      const f = filtar('lowpass', 1500, 0.4);
      const f2 = filtar('highpass', 160, 0.4);
      const sw = c.createGain();
      sw.gain.value = 0.8;
      lfo(0.11, 0.16, sw.gain);
      f.connect(f2).connect(sw).connect(o.g);
      p.zamor = {
        ...o, max: 0.2,
        kreni: () => {
          const b = zamorBuffer(c);
          petlja(b).connect(f);
          petlja(b, 0.87).connect(f);
        },
      };
    }
    // cvrčci: visoki ton s brzim titrajem amplitude (cvrč-cvrč)
    {
      const o = izlaz(0.2);
      const osc = c.createOscillator();
      osc.frequency.value = 4400;
      const am = c.createGain();
      am.gain.value = 0;
      const chirp = c.createOscillator();
      chirp.type = 'square';
      chirp.frequency.value = 28;
      const chg = c.createGain();
      chg.gain.value = 0.5;
      chirp.connect(chg).connect(am.gain);
      const slow = c.createOscillator();
      slow.type = 'square';
      slow.frequency.value = 1.7;
      const slg = c.createGain();
      slg.gain.value = 0.5;
      const mix = c.createGain();
      mix.gain.value = 0.5;
      slow.connect(slg).connect(mix.gain);
      osc.connect(am).connect(mix).connect(o.g);
      const osc2 = c.createOscillator();
      osc2.frequency.value = 4750;
      const am2 = c.createGain();
      am2.gain.value = 0;
      const ch2 = c.createOscillator();
      ch2.type = 'square';
      ch2.frequency.value = 31;
      const chg2 = c.createGain();
      chg2.gain.value = 0.5;
      ch2.connect(chg2).connect(am2.gain);
      osc2.connect(am2).connect(o.g);
      for (const x of [osc, chirp, slow, osc2, ch2]) x.start();
      p.cvrcci = { ...o, max: 0.035 };
    }
    // lišće: visoki šum s naletima
    {
      const o = izlaz(-0.2);
      const f = filtar('highpass', 2600);
      const sw = c.createGain();
      sw.gain.value = 0.6;
      lfo(0.23, 0.4, sw.gain);
      petlja(a.noiseBuf, 0.7).connect(f).connect(sw).connect(o.g);
      p.lisce = { ...o, max: 0.07 };
    }
    // špilja: tihi duboki šum zraka + odjek
    {
      const o = izlaz();
      const f = filtar('lowpass', 180);
      petlja(a.brownBuf, 0.6).connect(f).connect(o.g);
      p.spilja = { ...o, max: 0.5 };
      // odjek za kapljice i korake u podzemlju
      const d = c.createDelay(1);
      d.delayTime.value = 0.23;
      const fb = c.createGain();
      fb.gain.value = 0.38;
      const lp = filtar('lowpass', 1800);
      const ul = c.createGain();
      ul.gain.value = 0;
      ul.connect(d);
      d.connect(lp).connect(fb).connect(d);
      lp.connect(a.svijet);
      this.odjek = ul;
    }
    // stroj (ložionica): dubok brujeći ton i ritmično dahtanje
    {
      const o = izlaz();
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      const f = filtar('lowpass', 220);
      const pump = c.createGain();
      pump.gain.value = 0.6;
      lfo(1.1, 0.35, pump.gain);
      osc.connect(f).connect(pump).connect(o.g);
      osc.start();
      p.stroj = { ...o, max: 0.12 };
    }
    // suhi kukuruz: šuštanje srednjih tonova
    {
      const o = izlaz(0.15);
      const f = filtar('bandpass', 3200, 0.7);
      const sw = c.createGain();
      sw.gain.value = 0.6;
      lfo(0.31, 0.45, sw.gain);
      petlja(a.noiseBuf, 0.9).connect(f).connect(sw).connect(o.g);
      p.kukuruz = { ...o, max: 0.09 };
    }
    // rijeka: tekuća voda (Sava) — šum s pojasom i žuborom
    {
      const o = izlaz();
      const f = filtar('bandpass', 750, 0.5);
      const f2 = filtar('lowpass', 2400);
      const sw = c.createGain();
      sw.gain.value = 0.8;
      lfo(0.4, 0.15, sw.gain);
      lfo(0.7, 120, f.frequency);
      petlja(a.noiseBuf, 0.5).connect(f).connect(f2).connect(sw).connect(o.g);
      p.rijeka = { ...o, max: 0.22 };
    }
    // jezero/ribnjak: mekano zapljuskivanje
    {
      const o = izlaz();
      const f = filtar('lowpass', 520);
      const sw = c.createGain();
      sw.gain.value = 0.5;
      lfo(0.33, 0.45, sw.gain);
      petlja(a.brownBuf, 1.2).connect(f).connect(sw).connect(o.g);
      p.jezero = { ...o, max: 0.35 };
    }
    // kiša: ujednačeno šuštanje kapi po lišću i krovovima
    {
      const o = izlaz();
      const f = filtar('bandpass', 2600, 0.35);
      const sw = c.createGain();
      sw.gain.value = 0.85;
      lfo(0.17, 0.12, sw.gain);
      petlja(a.noiseBuf, 0.8).connect(f).connect(sw).connect(o.g);
      p.kisa = { ...o, max: 0.13 };
    }
    this.podloge = p;
  }

  postaviPodloge() {
    const c = this.ctx;
    const now = c.currentTime;
    const want = { ...this.mjesto.podloge, rijeka: this.vodaBlizu.rijeka, jezero: this.vodaBlizu.jezero, kisa: this.g.oborine?.jako || 0 };
    for (const k of PODLOGE) {
      const b = this.podloge[k];
      if (!b) continue;
      const v = Math.min(1, want[k] || 0) * b.max;
      // sloj koji se ne čuje odspoji se nakon stišavanja: ne troši procesor (mobitel)
      const izlaz = b.panNode || b.g;
      if (v > 0) {
        b.kreni?.();
        b.kreni = null;
        if (b.spava) izlaz.connect(this.a.svijet);
        b.spava = false;
        b.tihoOd = null;
      } else {
        b.tihoOd ??= now;
        if (!b.spava && now - b.tihoOd > 6) {
          izlaz.disconnect();
          b.spava = true;
        }
      }
      b.g.gain.setTargetAtTime(v, now, 1.2);
      if ((k === 'rijeka' || k === 'jezero') && b.panNode) b.panNode.pan.setTargetAtTime(this.vodaBlizu.pan, now, 0.4);
    }
    if (this.odjek) this.odjek.gain.setTargetAtTime(jePodzemlje(this.g.region) || this.zoneId === 'dilj_pecina' ? 1 : 0, now, 0.5);
  }

  // koliko je voda blizu i s koje strane: uzorci u krugu oko psa
  provjeriVodu() {
    const g = this.g;
    const w = g.world;
    let najbliza = Infinity;
    let sx = 0;
    let sz = 0;
    if (w.isWater && !jePodzemlje(g.region)) {
      for (const r of [3, 7, 12, 19, 28]) {
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2 + r;
          const x = g.pos.x + Math.cos(ang) * r;
          const z = g.pos.z + Math.sin(ang) * r;
          if (w.isWater(x, z)) {
            if (r < najbliza) najbliza = r;
            sx += (x - g.pos.x) / r;
            sz += (z - g.pos.z) / r;
          }
        }
        if (najbliza < Infinity && r > najbliza + 5) break;
      }
    }
    if (g.swimming) najbliza = 0;
    const k = najbliza === Infinity ? 0 : Math.max(0, 1 - najbliza / 30);
    const tekuca = g.region === 'brod' || g.region === 'poloj' || (g.region === 'dilj' && this.zoneId !== 'dilj_jezero');
    const len = Math.hypot(sx, sz);
    const pan = len > 0.01 && !g.swimming ? ((sx * Math.cos(g.yaw) - sz * Math.sin(g.yaw)) / len) * 0.7 : 0;
    this.vodaBlizu = { rijeka: tekuca ? k : 0, jezero: tekuca ? k * 0.25 : k, pan };
  }

  // ---------------------------------------------------------------- izvori na karti
  postaviIzvore() {
    const g = this.g;
    const list = IZVORI[g.region] || [];
    const now = this.ctx.currentTime;
    const zive = new Set();
    for (const iz of list) {
      const key = `${g.region}:${iz.id}`;
      const p = prostorno(iz.x, iz.z, g.pos.x, g.pos.z, g.yaw, iz.r);
      if (p.vol <= 0 && !this.izvori.has(key)) continue;
      zive.add(key);
      let e = this.izvori.get(key);
      if (!e) {
        e = this.napraviIzvor(iz);
        this.izvori.set(key, e);
      }
      e.g.gain.setTargetAtTime(p.vol * iz.vol, now, 0.3);
      e.pan?.pan.setTargetAtTime(p.pan, now, 0.2);
      e.d = p.d;
      e.iz = iz;
    }
    for (const [key, e] of this.izvori) {
      if (zive.has(key) && e.d < e.iz.r + 5) continue;
      e.g.gain.setTargetAtTime(0, now, 0.2);
      setTimeout(() => e.stop(), 1500);
      this.izvori.delete(key);
    }
  }

  napraviIzvor(iz) {
    const c = this.ctx;
    const a = this.a;
    const g = c.createGain();
    g.gain.value = 0;
    let pan = null;
    if (c.createStereoPanner) {
      pan = c.createStereoPanner();
      g.connect(pan).connect(a.svijet);
    } else g.connect(a.svijet);
    const nodes = [];
    const sum = (buf, type, f, q, vol, rate = 1, lfoRate = 0) => {
      const s = c.createBufferSource();
      s.buffer = buf;
      s.loop = true;
      s.playbackRate.value = rate;
      const b = c.createBiquadFilter();
      b.type = type;
      b.frequency.value = f;
      b.Q.value = q;
      const v = c.createGain();
      v.gain.value = vol;
      if (lfoRate) {
        const o = c.createOscillator();
        o.frequency.value = lfoRate;
        const og = c.createGain();
        og.gain.value = vol * 0.4;
        o.connect(og).connect(v.gain);
        o.start();
        nodes.push(o);
      }
      s.connect(b).connect(v).connect(g);
      s.start(c.currentTime, Math.random());
      nodes.push(s);
    };
    if (iz.id === 'fontana') {
      sum(a.noiseBuf, 'bandpass', 2600, 0.6, 0.35, 1, 3.1);
      sum(a.noiseBuf, 'bandpass', 900, 0.9, 0.18, 0.8, 1.7);
    } else if (iz.id === 'slap') {
      sum(a.noiseBuf, 'lowpass', 1600, 0.5, 0.6);
      sum(a.brownBuf, 'lowpass', 300, 0.7, 0.5);
    } else if (iz.id === 'izvor') {
      sum(a.noiseBuf, 'bandpass', 3400, 1.5, 0.3, 1, 5.3);
    } else if (iz.id === 'mlin') {
      sum(a.noiseBuf, 'bandpass', 1200, 0.7, 0.35, 1, 0.42);
      sum(a.brownBuf, 'lowpass', 220, 0.8, 0.35);
    } else if (iz.id === 'lokomotiva') {
      sum(a.noiseBuf, 'highpass', 3500, 0.7, 0.12, 1, 0.5);
    } else if (iz.id === 'kokosinjac') {
      // kokošinjac: tiho kokodakanje dolazi kao jednokratni zvukovi; ovdje samo slama i perje
      sum(a.noiseBuf, 'bandpass', 2000, 1, 0.05, 1, 0.8);
    }
    return { g, pan, d: 0, iz, stop: () => { for (const n of nodes) try { n.stop(); } catch { /* već stao */ } g.disconnect(); } };
  }

  // ---------------------------------------------------------------- jednokratni zvukovi mjesta
  jednokratni(dt) {
    const z = this.mjesto?.zvukovi;
    if (!z) return;
    const now = this.g.time;
    for (const [vrsta, poMin] of Object.entries(z)) {
      if (!poMin) continue;
      if (this.cekaj[vrsta] == null) this.cekaj[vrsta] = now + Math.random() * (60 / poMin);
      if (now < this.cekaj[vrsta]) continue;
      // Poissonov razmak: nepredvidivo, ali u prosjeku poMin puta u minuti
      this.cekaj[vrsta] = now + Math.max(1.2, -Math.log(1 - Math.random() * 0.98) * (60 / poMin));
      const pan = Math.random() * 1.6 - 0.8;
      const dalj = 0.35 + Math.random() * 0.65;
      this.zvuk(vrsta, pan, dalj);
    }
    for (const k of Object.keys(this.cekaj)) if (!(k in z)) delete this.cekaj[k];
  }

  // pojedinačni zvuk po imenu; pan -1..1, glas 0..1 (blizina)
  zvuk(vrsta, pan = 0, glas = 1) {
    const a = this.a;
    const c = this.ctx;
    if (!c || this.aktivni >= MAX_JEDNOKRATNIH) return;
    this.aktivni += 1;
    setTimeout(() => (this.aktivni -= 1), 1500);
    const out = a.out('svijet', pan, glas);
    setTimeout(() => out.disconnect(), 6000);
    const T = (f, d, type, v, delay = 0, glide = 0) => a.tone(f, d, type, v, delay, glide, out);
    const N = (d, v, f, type = 'bandpass', delay = 0, q = 1.2) => a.noise(d, v, f, type, delay, out, q);
    const r = Math.random;
    switch (vrsta) {
      case 'ptica': {
        // pjev: niz brzih zviždaja koji klize gore-dolje
        const base = 2600 + r() * 1800;
        const n = 2 + Math.floor(r() * 5);
        const tip = Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          const d = 0.05 + r() * 0.07;
          const f = base * (tip === 0 ? 1 + (i % 2) * 0.25 : tip === 1 ? 1 - i * 0.05 : 1 + r() * 0.3);
          T(f, d, 'sine', 0.05, i * (d + 0.03), (r() - 0.3) * 900);
        }
        break;
      }
      case 'golub':
        for (const [d, k] of [[0, 1], [0.32, 1.1], [0.55, 0.95]]) {
          T(320 * k, 0.22, 'sine', 0.07, d, -60);
          T(640 * k, 0.18, 'sine', 0.015, d, -80);
        }
        break;
      case 'galeb':
        for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
          T(1300, 0.22, 'sawtooth', 0.018, i * 0.28, 700);
          T(1900, 0.18, 'triangle', 0.025, i * 0.28 + 0.03, -500);
        }
        break;
      case 'zvono': {
        // crkveno zvono: neharmonični parcijali koji dugo zvone
        const f = 392;
        const n = 2 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          for (const [m, v, d] of [[0.5, 0.06, 4], [1, 0.07, 3.5], [1.19, 0.04, 2.5], [1.5, 0.03, 2], [2, 0.03, 2], [2.74, 0.015, 1.4]]) T(f * m, d, 'sine', v, i * 1.4);
        }
        break;
      }
      case 'pasDaleko':
        // daleki lavež gubi visine; isti pas zalaje jednom do tri puta
        {
          const vel = 0.7 + r() * 0.7;
          const koliko = 1 + Math.floor(r() * 3);
          for (let i = 0; i < koliko; i++) a.bark(0.07, vel, { dest: out, delay: i * (0.34 + r() * 0.12), rez: 1300 });
        }
        break;
      case 'psiRazgovor':
        // dva psa se tiho dozivaju s dviju strana trga: prvi pita, drugi odgovara
        {
          const lijevi = a.out('svijet', -0.7, glas * 0.8);
          const desni = a.out('svijet', 0.7, glas * 0.8);
          setTimeout(() => { lijevi.disconnect(); desni.disconnect(); }, 7000);
          const [mali, veliki] = [0.55 + r() * 0.3, 1.15 + r() * 0.4];
          let kad = 0;
          for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
            for (let k = 0; k < 1 + Math.floor(r() * 2); k++) {
              a.bark(0.045, i % 2 ? veliki : mali, { dest: i % 2 ? desni : lijevi, delay: kad, rez: 1500 });
              kad += 0.26 + r() * 0.1;
            }
            kad += 0.4 + r() * 0.45;
          }
        }
        break;
      case 'praporci':
        for (let i = 0; i < 9; i++) T(2300 + (i % 3) * 420, 0.12, 'triangle', 0.012, i * 0.17);
        break;
      case 'bicikl':
        T(2300, 0.5, 'sine', 0.035);
        T(2300, 0.5, 'sine', 0.035, 0.18);
        break;
      case 'zaba': {
        // kre-kre: pilasti ton kroz pojasni filtar, isprekidano
        const f = 120 + r() * 80;
        const n = 2 + Math.floor(r() * 3);
        for (let i = 0; i < n; i++) {
          T(f, 0.09, 'sawtooth', 0.05, i * 0.16, 30);
          N(0.08, 0.04, 900, 'bandpass', i * 0.16, 3);
        }
        break;
      }
      case 'patka':
        for (let i = 0; i < 2 + Math.floor(r() * 3); i++) {
          T(520, 0.11, 'sawtooth', 0.025, i * 0.17, -200);
          N(0.1, 0.03, 1100, 'bandpass', i * 0.17, 4);
        }
        break;
      case 'riba':
        N(0.18, 0.08, 1600, 'bandpass');
        T(600, 0.08, 'sine', 0.04, 0.02, 500);
        break;
      case 'djetlic':
        for (let i = 0; i < 10 + Math.floor(r() * 8); i++) N(0.02, 0.08, 1500, 'bandpass', i * 0.055, 4);
        break;
      case 'kukavica':
        for (let k = 0; k < 2; k++) {
          T(660, 0.22, 'sine', 0.07, k * 0.8);
          T(550, 0.35, 'sine', 0.07, k * 0.8 + 0.28);
        }
        break;
      case 'sova':
        T(380, 0.3, 'sine', 0.06, 0, -20);
        T(380, 0.6, 'sine', 0.06, 0.45, -40);
        break;
      case 'sokol':
        T(2400, 0.6, 'sawtooth', 0.015, 0, -900);
        T(2800, 0.5, 'sine', 0.04, 0.05, -1000);
        break;
      case 'vrana':
        for (let i = 0; i < 1 + Math.floor(r() * 3); i++) {
          T(480, 0.2, 'sawtooth', 0.03, i * 0.35, -120);
          N(0.18, 0.04, 1200, 'bandpass', i * 0.35, 2);
        }
        break;
      case 'caplja':
        for (let i = 0; i < 8; i++) N(0.03, 0.06, 900, 'bandpass', i * 0.07, 3);
        T(300, 0.3, 'sawtooth', 0.02, 0.6, -80);
        break;
      case 'bumbar': {
        const o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = 150 + r() * 40;
        const lf = c.createOscillator();
        lf.frequency.value = 7;
        const lg = c.createGain();
        lg.gain.value = 12;
        lf.connect(lg).connect(o.frequency);
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 700;
        const gg = c.createGain();
        gg.gain.value = 0;
        const t0 = c.currentTime;
        gg.gain.setValueAtTime(0.0001, t0);
        gg.gain.exponentialRampToValueAtTime(0.03, t0 + 0.6);
        gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
        o.connect(f).connect(gg).connect(out);
        o.start(t0);
        lf.start(t0);
        o.stop(t0 + 2.3);
        lf.stop(t0 + 2.3);
        break;
      }
      case 'brodSirena':
        T(110, 1.8, 'sawtooth', 0.03);
        T(138.6, 1.8, 'sawtooth', 0.025);
        break;
      case 'avion': {
        // avion u prolazu: šum koji naraste i utihne
        const s = c.createBufferSource();
        s.buffer = a.brownBuf;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 400;
        const gg = c.createGain();
        gg.gain.value = 0;
        const t0 = c.currentTime;
        gg.gain.setValueAtTime(0.0001, t0);
        gg.gain.exponentialRampToValueAtTime(0.4, t0 + 3);
        gg.gain.exponentialRampToValueAtTime(0.0001, t0 + 6);
        f.frequency.linearRampToValueAtTime(700, t0 + 3);
        f.frequency.linearRampToValueAtTime(300, t0 + 6);
        s.connect(f).connect(gg).connect(out);
        s.start(t0);
        s.stop(t0 + 6.1);
        break;
      }
      case 'traktor':
        for (let i = 0; i < 14; i++) T(60, 0.09, 'square', 0.025, i * 0.14);
        break;
      case 'kokos':
        for (let i = 0; i < 3 + Math.floor(r() * 4); i++) T(700 + r() * 200, 0.06, 'square', 0.012, i * 0.13, -150);
        if (r() < 0.3) T(900, 0.35, 'sawtooth', 0.012, 0.6, -300);
        break;
      case 'koza':
        this.meket(out, 1);
        break;
      case 'konjDaleko':
      case 'konj':
        this.rzanje(out, vrsta === 'konj' ? 1 : 0.6);
        break;
      case 'kapljica':
        T(1200 + r() * 900, 0.12, 'sine', 0.06, 0, -700);
        this.odjek && out.connect(this.odjek);
        break;
      case 'kamencic':
        for (let i = 0; i < 3; i++) N(0.04, 0.05, 2200, 'bandpass', i * 0.11 + r() * 0.05, 3);
        this.odjek && out.connect(this.odjek);
        break;
      case 'para':
        N(1.1, 0.06, 4500, 'highpass');
        break;
      case 'zvizdaljka':
        T(740, 1.2, 'square', 0.012);
        T(880, 1.2, 'square', 0.01);
        this.odjek && out.connect(this.odjek);
        break;
      case 'metal':
        T(1800 + r() * 500, 0.4, 'sine', 0.03);
        T(2700, 0.25, 'sine', 0.015);
        this.odjek && out.connect(this.odjek);
        break;
      case 'macka':
        T(700, 0.45, 'sawtooth', 0.02, 0, 250);
        T(950, 0.4, 'sine', 0.04, 0.05, -350);
        break;
      case 'papiga':
        for (let i = 0; i < 2; i++) T(1500, 0.14, 'sawtooth', 0.02, i * 0.18, -600);
        break;
      case 'lavez':
        a.bark(0.2, 0.7 + r() * 0.6, { dest: out });
        break;
      case 'twinkle':
        // lik koji ima quest za tebe: blagi zvončić
        [1568, 2093, 2637].forEach((f, i) => T(f, 0.25, 'sine', 0.025, i * 0.07));
        break;
      default:
        break;
    }
  }

  meket(out, glas) {
    const c = this.ctx;
    const t0 = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(420 + Math.random() * 80, t0);
    o.frequency.linearRampToValueAtTime(380, t0 + 0.5);
    const lf = c.createOscillator();
    lf.frequency.value = 11;
    const lg = c.createGain();
    lg.gain.value = 30;
    lf.connect(lg).connect(o.frequency);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1100;
    f.Q.value = 2;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.12 * glas, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
    o.connect(f).connect(g).connect(out);
    for (const x of [o, lf]) {
      x.start(t0);
      x.stop(t0 + 0.6);
    }
  }

  rzanje(out, glas) {
    const c = this.ctx;
    const t0 = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(900, t0);
    o.frequency.exponentialRampToValueAtTime(1300, t0 + 0.2);
    o.frequency.exponentialRampToValueAtTime(500, t0 + 1.1);
    const lf = c.createOscillator();
    lf.frequency.value = 17;
    const lg = c.createGain();
    lg.gain.value = 90;
    lf.connect(lg).connect(o.frequency);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1500;
    f.Q.value = 1.4;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.06 * glas, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
    o.connect(f).connect(g).connect(out);
    for (const x of [o, lf]) {
      x.start(t0);
      x.stop(t0 + 1.25);
    }
    // frktanje na kraju
    this.a.noise(0.25, 0.05 * glas, 500, 'lowpass', 1.15, out);
  }

  // ---------------------------------------------------------------- životinje i likovi u blizini
  zivotinje(dt) {
    const g = this.g;
    this.zivotinjeT -= dt;
    this.markerT -= dt;
    if (this.zivotinjeT > 0) return;
    this.zivotinjeT = 0.8;
    const cands = [];
    const add = (x, z, vrsta, r, sansa) => {
      const p = prostorno(x, z, g.pos.x, g.pos.z, g.yaw, r);
      if (p.vol > 0) cands.push({ ...p, vrsta, sansa });
    };
    if (g.region === 'ramarin') {
      for (const h of g.horses || []) if (h.mesh?.visible) add(h.mesh.position.x, h.mesh.position.z, 'konj', 30, 0.03);
    }
    for (const fl of [g.goatFlock, g.chickens]) {
      if (!fl || fl.o?.region !== g.region) continue;
      const vrsta = fl.o.id === 'koze' ? 'koza' : 'kokos';
      for (const an of fl.animals) add(an.x, an.z, vrsta, 24, vrsta === 'kokos' ? 0.025 : 0.02);
    }
    let twinkle = null;
    for (const e of g.npcs || []) {
      if (!e.mesh.visible) continue;
      const k = e.npc.kind;
      const x = e.wrap?.position.x ?? e.npc.x;
      const z = e.wrap?.position.z ?? e.npc.z;
      if (k === 'cat') add(x, z, 'macka', 18, 0.04);
      else if (k === 'parrot') add(x, z, 'papiga', 20, 0.06);
      else if (k === 'owl') add(x, z, 'sova', 22, 0.04);
      else if (k === 'horse') add(x, z, 'konj', 26, 0.03);
      else if (k === 'dog') add(x, z, 'lavez', 20, 0.025);
      // lik s novim questom ili s pitanjem za tebe: zvončić kad prođeš blizu
      if (e.markerKind && this.markerT <= 0) {
        const p = prostorno(x, z, g.pos.x, g.pos.z, g.yaw, 14);
        if (p.vol > 0 && p.d > 2.5 && (!twinkle || p.d < twinkle.d)) twinkle = p;
      }
    }
    if (twinkle) {
      this.markerT = 7;
      this.zvuk('twinkle', twinkle.pan, Math.max(0.3, twinkle.vol));
    }
    for (const cnd of cands) if (Math.random() < cnd.sansa) this.zvuk(cnd.vrsta, cnd.pan, Math.max(0.15, cnd.vol));
  }

  // ---------------------------------------------------------------- koraci
  koraci(dt) {
    const g = this.g;
    const anim = g.anim;
    // doskok
    const zrak = anim === 'jump';
    if (this.uZraku && !zrak && g.grounded) this.korak(true);
    this.uZraku = zrak;
    if (g.swimming) {
      this.vodaT -= dt;
      const mv = Math.hypot(g.vel.x, g.vel.z) > 0.5;
      if (mv && this.vodaT <= 0) {
        this.vodaT = 0.42 + Math.random() * 0.1;
        this.zvukKoraka('voda', 0, 0.7);
      }
      return;
    }
    if (!g.grounded || (anim !== 'walk' && anim !== 'run' && anim !== 'ride')) {
      this.korakDist = Math.min(this.korakDist, 0.2);
      return;
    }
    const v = Math.hypot(g.vel.x, g.vel.z);
    this.korakDist += v * dt;
    const size = g.dogSize?.() || 1;
    // brz pas produži korak, ne kucka šapama kao šivaća mašina
    const trk = anim === 'run';
    const stride = g.mounted ? 1.25 : Math.max((trk ? 1.3 : 0.75) * Math.max(0.6, size), v / (trk ? 2.9 : 2.5));
    if (this.korakDist >= stride) {
      this.korakDist = 0;
      this.korak(false, stride / Math.max(1, v));
    }
  }

  // trajanje = koliko sekundi traje korak; u njemu dodirne više šapa (HOD)
  korak(doskok, trajanje = 0.4) {
    const g = this.g;
    const w = g.world;
    const pod = podloga({
      region: g.region,
      zoneId: this.zoneId,
      cesta: cestaNa(w.roads, g.pos.x, g.pos.z),
      kraj: this.kraj,
      blato: !!w.isMud?.(g.pos.x, g.pos.z),
      daske: !!(w.supportAt && w.supportAt(g.pos.x, g.pos.z, g.pos.y, 0.4) > -Infinity && g.region !== 'brod'),
    });
    this.lijevo = !this.lijevo;
    const pan = this.lijevo ? -0.12 : 0.12;
    if (g.mounted) this.kopito(pod, pan);
    else if (doskok) {
      this.zvukKoraka(pod, -0.1, 1.3);
      this.zvukKoraka(pod, 0.1, 1.1, 0.045);
    } else {
      const trk = g.anim === 'run';
      HOD[trk ? 'run' : 'walk'].forEach(([kad, jac], i) => {
        this.zvukKoraka(pod, i % 2 ? -pan : pan, jac * (trk ? 1 : 0.75), kad * trajanje * (0.94 + Math.random() * 0.12));
      });
    }
  }

  zvukKoraka(pod, pan, jac, delay = 0) {
    const a = this.a;
    const out = a.out('svijet', pan, 1);
    setTimeout(() => out.disconnect(), 1500);
    a.sapa(pod, 0.2 * jac * (0.8 + Math.random() * 0.4), { dest: out, delay });
    if (pod === 'spilja' && this.odjek) out.connect(this.odjek);
  }

  kopito(pod, pan) {
    const a = this.a;
    const out = a.out('svijet', pan, 1);
    setTimeout(() => out.disconnect(), 1500);
    const tvrdo = pod === 'kamen' || pod === 'drvo' || pod === 'staza';
    for (const d of [0, 0.09]) {
      if (tvrdo) {
        a.tone(900 + Math.random() * 200, 0.05, 'triangle', 0.06, d, -300, out);
        a.noise(0.03, 0.05, 2500, 'bandpass', d, out, 2);
      } else {
        a.tone(110, 0.08, 'sine', 0.09, d, -30, out);
        a.noise(0.06, 0.04, 600, 'lowpass', d, out);
      }
    }
  }

  // ---------------------------------------------------------------- govor likova
  // Šapski, izmišljeni jezik (govor.js): potiho govorenje koje prati tekst na ekranu.
  // „Čitaj mi” (citanje.js): uz postavku ili gumb u razgovoru rečenicu pročita hrvatski glas
  // uređaja, a šapski tada šuti. `citaj` je izbor gumbom (true/false), inače vrijedi postavka;
  // `naglas` je tekst za čitanje kad uz rečenicu ima i ponuđene odgovore.
  govori(npc, text, { jacina = 1, citaj = null, naglas = text } = {}) {
    const a = this.a;
    this.utisajGovor();
    if ((citaj ?? (a.govor === 'citaj' && !a.muted)) && this.citaj(npc, naglas)) return;
    if (!a.ctx || a.muted || a.razina.svijet === 0) return;
    const dijelovi = naDijelove(text);
    const glas = glasGovora(npc);
    const snimke = a.recenice?.[glas.skup];
    if (!dijelovi.length || !snimke) return;
    const c = a.ctx;
    // životinje prvo kažu nešto svoje, pa nastave na šapskom
    const ZIV = { cat: 'macka', parrot: 'papiga', owl: 'sova', horse: 'konj', dog: 'lavez' };
    const ziv = ZIV[npc?.kind];
    if (ziv) this.zvuk(ziv, 0, 0.7);
    const plan = izgovorPlan(dijelovi, glas);
    const out = a.out('svijet', 0, GLASNOCA_GOVORA * jacina);
    // povišen glas nosi i oštre visine: zaobli ih, da ostane mekan
    const mek = c.createBiquadFilter();
    mek.type = 'lowpass';
    mek.frequency.value = 6000;
    mek.Q.value = 0.5;
    mek.connect(out);
    const g = { out, izvori: [] };
    this.govornik = g;
    const t0 = c.currentTime + (ziv ? 0.4 : 0.06);
    for (const { znak, n, t, brzina } of plan) {
      const src = c.createBufferSource();
      src.buffer = snimke[znak][n];
      src.playbackRate.value = brzina;
      src.connect(mek);
      src.start(t0 + t);
      g.izvori.push(src);
    }
    g.izvori.at(-1).onended = () => {
      if (this.govornik === g) this.govornik = null;
      out.disconnect();
    };
  }

  // sljedeća rečenica ili kraj razgovora: lik utihne usred riječi, ali meko
  usuti() {
    const g = this.govornik;
    if (!g) return;
    this.govornik = null;
    const now = this.ctx.currentTime;
    g.out.gain.setTargetAtTime(0, now, 0.03);
    for (const s of g.izvori) {
      try {
        s.stop(now + 0.2);
      } catch {
        /* već gotov */
      }
    }
    setTimeout(() => g.out.disconnect(), 400);
  }

  // quest prihvaćen: lik se kratko i veselo zahvali
  zahvali(npc) {
    if (npc && this.a.govor !== 'citaj' && !citac.cita) this.govori(npc, 'Hvala ti, sretno!', { jacina: 1.1 });
  }

  citaj(npc, text) {
    return citac.citaj(text, {
      izvor: 'razgovor',
      // blaga razlika među likovima; prava visina iz govora na šapskom tu bi samo smetala razumijevanju
      visina: Math.max(0.85, Math.min(1.25, glasGovora(npc).visina / 1.3)),
    });
  }

  utisajGovor() {
    this.usuti();
    citac.stani('razgovor');
  }

  // ---------------------------------------------------------------- kraj igre
  dispose() {
    this.utisajGovor();
    this.glazba.dispose();
    for (const e of this.izvori.values()) e.stop();
    this.izvori.clear();
    if (this.podloge) {
      const now = this.ctx?.currentTime || 0;
      for (const b of Object.values(this.podloge)) b.g.gain.setTargetAtTime(0, now, 0.2);
      const p = this.podloge;
      setTimeout(() => {
        for (const b of Object.values(p)) (b.panNode || b.g).disconnect();
      }, 1200);
    }
    this.odjek?.disconnect();
    this.podloge = null;
  }
}
