// Zvukovi generirani WebAudio API-jem; lavež, zavijanje i podloge pod šapama su snimke (snimke.js).
//
// Tri sabirnice idu u glavnu glasnoću:
//   sfx    — kratki zvukovi igre (kost, uspjeh, lavež)
//   svijet — ambijent, koraci, životinje, govor likova
//   glazba — glazba po regiji i trenutku (glazba.js)
// Glasnoće i isključen zvuk pamte se u localStorage ('bs_zvuk').
// Na mobitelu preglednik dopušta zvuk tek nakon dodira: kontekst se stvara
// i budi tek na prvi dodir, klik ili tipku (otkljucajNaDodir).

import { SR, lavez, zavijanje, sapa } from './zvuk-sinteza.js';
import { SNIMKE, glasPsa, izrezi } from './snimke.js';
import { citac } from './citanje.js';
import { RECENICE } from './govor.js';

const LS_KEY = 'bs_zvuk';
const MASTER = 0.62;
// razine za postavke: 0 isključeno, 1 tiho, 2 srednje, 3 glasno
export const RAZINE = [0, 0.35, 0.7, 1];

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    const s = this.ucitaj();
    this.muted = !!s.muted;
    this.razina = { glazba: razina(s.glazba, 2), svijet: razina(s.svijet, 3) };
    this.govor = s.govor === 'citaj' ? 'citaj' : 'mrmljanje';
    this.ksCache = new Map();
    this.duckUntil = 0;
  }

  ucitaj() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  spremi() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ muted: this.muted, glazba: this.razina.glazba, svijet: this.razina.svijet, govor: this.govor }));
    } catch {
      /* privatni način rada */
    }
  }

  init() {
    if (this.ctx) return;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      // mobitel: veći međuspremnik, inače zvuk krcka čim je procesor zauzet slikom (prijava #69)
      const dodir = window.matchMedia?.('(pointer: coarse)').matches;
      this.ctx = new AC({ latencyHint: dodir ? 0.12 : 'interactive' });
    } catch {
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : MASTER;
    // blagi kompresor: ništa ne smije naglo zaglušiti djecu u slušalicama
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    this.master.connect(comp).connect(c.destination);
    this.sfx = c.createGain();
    this.sfx.connect(this.master);
    this.svijet = c.createGain();
    this.svijet.gain.value = RAZINE[this.razina.svijet];
    this.svijet.connect(this.master);
    this.glazbaBus = c.createGain();
    this.glazbaBus.gain.value = RAZINE[this.razina.glazba] * 1.2;
    this.glazbaDuck = c.createGain();
    this.glazbaDuck.connect(this.glazbaBus).connect(this.master);
    this.ucitajSnimke();
    this.ucitajGovor();
    this.noiseBuf = this.makeNoise();
    this.brownBuf = this.makeBrown();
  }

  // na mobitelu i u Safariju zvuk smije krenuti tek nakon dodira
  otkljucajNaDodir() {
    if (typeof window === 'undefined' || this._otkljucaj) return;
    this._otkljucaj = (e) => {
      this.ensure();
      if (this.govor === 'citaj' && e.type !== 'pointerdown') citac.otkljucaj();
    };
    for (const ev of ['pointerdown', 'touchend', 'keydown', 'click']) window.addEventListener(ev, this._otkljucaj, { capture: true, passive: true });
    // skrivena kartica ili zaključan mobitel: zvuk spava
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend?.().catch(() => {});
      else this.ctx.resume?.().catch(() => {});
    });
  }

  ensure() {
    this.init();
    if (this.ctx && (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') && !(typeof document !== 'undefined' && document.hidden)) this.ctx.resume().catch(() => {});
  }

  get spreman() {
    return !!this.ctx && this.ctx.state === 'running' && !this.muted;
  }

  // mekani odjek dvorane: šum koji tamni i tone
  makeOdjek(c = this.ctx) {
    const sr = c.sampleRate;
    const len = Math.floor(sr * 1.3);
    const buf = c.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let y = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        y += (Math.random() * 2 - 1 - y) * (0.5 * Math.exp(-t * 2) + 0.06);
        d[i] = y * Math.exp(-t * 4.5) * Math.min(1, t / 0.012);
      }
    }
    return buf;
  }

  // jedna datoteka → { ime: [isječak, …] }; ctx određuje na koju se frekvenciju dekodira
  async ucitajIsjecke(datoteka, karta, ctx = this.ctx) {
    const res = await fetch(new URL(`../zvuk/${datoteka}`, import.meta.url));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const svi = await ctx.decodeAudioData(await res.arrayBuffer());
    const d = svi.getChannelData(0);
    const gotovo = {};
    for (const [ime, isjecci] of Object.entries(karta)) {
      gotovo[ime] = isjecci.map((x) => {
        const dio = izrezi(d, svi.sampleRate, x);
        const b = this.ctx.createBuffer(1, dio.length, svi.sampleRate);
        b.getChannelData(0).set(dio);
        return b;
      });
    }
    return gotovo;
  }

  // prave snimke laveža i podloga; dok ne stignu (ili bez mreže) vrijede izračunati zvukovi
  async ucitajSnimke() {
    try {
      this.snimke = await this.ucitajIsjecke('pas.mp3', SNIMKE);
    } catch {
      this.snimke = null;
      this.bezSnimki = true;
    }
  }

  // izmišljeni govor likova, glas po glas; dok ne stigne, likovi samo šute.
  // Dekodira se na 22 kHz (toliko snimke i imaju), pa zauzme upola manje memorije.
  async ucitajGovor() {
    this.recenice = {};
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    for (const [skup, znakovi] of Object.entries(RECENICE)) {
      try {
        const karta = Object.fromEntries(Object.entries(znakovi).map(([z, l]) => [z, l.map(([, poc, traj]) => [poc, traj])]));
        this.recenice[skup] = await this.ucitajIsjecke(`glas-${skup}.mp3`, karta, new Offline(1, 1, 22050));
      } catch {
        /* ovaj glas šuti */
      }
    }
  }

  // slučajna snimka te vrste, nikad ista dvaput zaredom; null ako je nema
  snimka(ime) {
    const l = this.snimke?.[ime];
    if (!l) return null;
    this._zadnja ??= {};
    const n = l.length < 2 ? 0 : ((this._zadnja[ime] ?? -1) + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length;
    this._zadnja[ime] = n;
    return l[n];
  }

  // zvuk izračunat u zvuk-sinteza.js: računa se jednom, poslije se samo pušta
  uzorak(kljuc, izracunaj) {
    let b = this.ksCache.get(kljuc);
    if (!b) {
      const d = izracunaj();
      b = this.ctx.createBuffer(1, d.length, SR);
      b.getChannelData(0).set(d);
      this.ksCache.set(kljuc, b);
    }
    return b;
  }

  pusti(buf, { vol = 1, brzina = 1, delay = 0, dest = null, rez = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = brzina;
    const g = c.createGain();
    g.gain.value = vol;
    let kraj = src;
    if (rez) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = rez;
      kraj = src.connect(f);
    }
    kraj.connect(g).connect(dest || this.sfx);
    src.start(c.currentTime + delay);
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  // smeđi šum: dublji, mekši (vjetar, rijeka, žamor)
  makeBrown() {
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    // glatki spoj kraja i početka petlje
    const fade = 2000;
    for (let i = 0; i < fade; i++) {
      const k = i / fade;
      d[len - fade + i] = d[len - fade + i] * (1 - k) + d[i] * k;
    }
    return buf;
  }

  setMuted(m) {
    this.muted = !!m;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : MASTER, this.ctx.currentTime, 0.05);
    if (this.muted) citac.stani();
    this.spremi();
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  setRazina(koja, r) {
    if (!(koja in this.razina)) return;
    this.razina[koja] = razina(r, this.razina[koja]);
    if (this.ctx) {
      const t = this.ctx.currentTime;
      if (koja === 'svijet') this.svijet.gain.setTargetAtTime(RAZINE[this.razina.svijet], t, 0.08);
      else this.glazbaBus.gain.setTargetAtTime(RAZINE[this.razina.glazba] * 1.2, t, 0.08);
    }
    this.spremi();
  }

  setGovor(g) {
    this.govor = g === 'citaj' ? 'citaj' : 'mrmljanje';
    if (this.govor !== 'citaj') citac.stani();
    this.spremi();
  }

  // glazba se stiša dok svira nagrada ili dok netko govori
  duck(sec = 1.2, level = 0.3) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.glazbaDuck.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(level, t, 0.06);
    g.setTargetAtTime(1, t + sec, 0.5);
  }

  // stereo položaj + udaljenost: vraća čvor na koji se spaja izvor
  out(bus = 'sfx', pan = 0, gain = 1) {
    const c = this.ctx;
    const target = bus === 'svijet' ? this.svijet : bus === 'glazba' ? this.glazbaDuck : this.sfx;
    const g = c.createGain();
    g.gain.value = gain;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p).connect(target);
    } else g.connect(target);
    return g;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, glide = 0, dest = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    g.gain.value = 0;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + glide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(dest || this.sfx);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.2, filterFreq = 1200, type = 'bandpass', delay = 0, dest = null, q = 1.2) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loopStart = 0;
    const off = Math.random() * 1.5;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = filterFreq;
    filt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.01, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt).connect(g).connect(dest || this.sfx);
    src.start(t0, off);
    src.stop(t0 + dur + 0.05);
  }

  // Karplus-Strong trzalica (tamburica, gitara, harfa): međuspremnik po visini tona, jednom izračunat
  pluckBuffer(midi, bright = 0.5) {
    const key = `${midi}:${bright}`;
    let buf = this.ksCache.get(key);
    if (buf) return buf;
    const sr = 22050;
    const len = Math.floor(sr * 1.6);
    buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const f = 440 * 2 ** ((midi - 69) / 12);
    const n = Math.max(2, Math.round(sr / f));
    const ring = new Float32Array(n);
    // trzaj: šum malo zaglađen (manje svjetline = mekša žica)
    let prev = 0;
    for (let i = 0; i < n; i++) {
      prev += (Math.random() * 2 - 1 - prev) * (0.35 + bright * 0.65);
      ring[i] = prev;
    }
    const decay = 0.997;
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const a = ring[idx];
      const nx = idx + 1 === n ? 0 : idx + 1;
      d[i] = a;
      ring[idx] = decay * 0.5 * (a + ring[nx]);
      idx = nx;
    }
    let peak = 0;
    for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0) for (let i = 0; i < len; i++) d[i] /= peak;
    this.ksCache.set(key, buf);
    return buf;
  }

  // c = kontekst u kojem svira (glazba se slaže unaprijed u svom, vidi glazba.js)
  pluck(midi, when, vol = 0.2, dest = null, bright = 0.5, dur = 1.5, c = this.ctx) {
    if (!c) return;
    const src = c.createBufferSource();
    src.buffer = this.pluckBuffer(midi, bright);
    const g = c.createGain();
    g.gain.value = 0;
    // kratak ulaz: bez njega prvi uzorak prođe punom glasnoćom i čuje se klik
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.003);
    g.gain.setTargetAtTime(0.0001, when + dur * 0.6, dur * 0.2);
    src.connect(g).connect(dest || this.sfx);
    src.start(when);
    src.stop(when + Math.min(1.6, dur + 0.2));
  }

  // velicina: 1 = srednji pas, manji laje više, veći dublje; rez = daleki lavež gubi visine
  bark(vol = 0.35, velicina = 1, { dest = null, delay = 0, rez = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const v = Math.round(Math.max(0.4, Math.min(1.6, velicina)) * 10) / 10;
    const pas = glasPsa(velicina);
    const prava = this.snimka(pas.ime);
    if (prava) {
      this.pusti(prava, { vol: vol * 1.5, brzina: pas.brzina * (0.97 + Math.random() * 0.06), delay, dest, rez });
      return;
    }
    // nikad dvaput zaredom isti lavež
    this._lavez = ((this._lavez || 0) + 1 + Math.floor(Math.random() * 4)) % 6;
    const n = this._lavez;
    this.pusti(this.uzorak(`lavez:${v}:${n}`, () => lavez(v, n)), { vol: vol * 1.5, brzina: 0.97 + Math.random() * 0.06, delay, dest, rez });
  }

  howl(vol = 0.3, velicina = 1) {
    if (!this.ctx || this.muted) return;
    const v = Math.round(Math.max(0.4, Math.min(1.6, velicina)) * 5) / 5;
    const prava = this.snimka('zavijanje');
    if (prava) {
      this.pusti(prava, { vol, brzina: Math.max(0.8, Math.min(1.25, v ** -0.4)) * (0.97 + Math.random() * 0.06) });
      return;
    }
    const n = Math.floor(Math.random() * 2);
    this.pusti(this.uzorak(`zavijanje:${v}:${n}`, () => zavijanje(v, n)), { vol, brzina: 0.97 + Math.random() * 0.06 });
  }

  // glas ovog psa izračunaj unaprijed, po jedan zvuk kad preglednik nema posla,
  // da prvi lavež ne zaustavi sliku na slabijem mobitelu
  pripremiGlas(velicina = 1) {
    if (!this.ctx || !this.bezSnimki || this._glas === velicina) return; // snimke ne treba računati
    this._glas = velicina;
    const v = Math.round(Math.max(0.4, Math.min(1.6, velicina)) * 10) / 10;
    const vz = Math.round(Math.max(0.4, Math.min(1.6, velicina)) * 5) / 5;
    const red = [];
    for (let n = 0; n < 6; n++) red.push(() => this.uzorak(`lavez:${v}:${n}`, () => lavez(v, n)));
    for (let n = 0; n < 2; n++) red.push(() => this.uzorak(`zavijanje:${vz}:${n}`, () => zavijanje(vz, n)));
    const kad = window.requestIdleCallback ? (f) => window.requestIdleCallback(f, { timeout: 4000 }) : (f) => setTimeout(f, 300);
    const dalje = () => {
      red.shift()();
      if (red.length) kad(dalje);
    };
    kad(dalje);
  }

  sapa(podloga, vol, { dest = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const prava = this.snimka(`sapa_${podloga}`);
    if (prava) {
      this.pusti(prava, { vol, brzina: 0.92 + Math.random() * 0.16, delay, dest });
      return;
    }
    this._sapa = ((this._sapa || 0) + 1 + Math.floor(Math.random() * 5)) % 7;
    const n = this._sapa;
    this.pusti(this.uzorak(`sapa:${podloga}:${n}`, () => sapa(podloga, n)), { vol, brzina: 0.94 + Math.random() * 0.12, delay, dest });
  }

  pickup() {
    this.tone(660, 0.09, 'triangle', 0.18);
    this.tone(990, 0.12, 'triangle', 0.14, 0.07);
  }

  dig() {
    this.noise(0.16, 0.2, 380, 'lowpass');
    this.tone(110, 0.1, 'sine', 0.1, 0.02, -30);
  }

  splash() {
    this.noise(0.4, 0.22, 1400, 'bandpass');
  }

  success() {
    this.duck(1.1);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.24, 'triangle', 0.18, i * 0.09));
  }

  achievement() {
    this.duck(1.6);
    const notes = [783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, i) => this.tone(n, 0.3, 'sine', 0.16, i * 0.1));
    this.tone(392, 0.5, 'sine', 0.1, 0.1);
  }

  levelUp() {
    this.duck(1.4);
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this.tone(n, 0.3, 'triangle', 0.16, i * 0.08));
  }

  ui() {
    this.tone(620, 0.05, 'sine', 0.08);
  }

  error() {
    this.tone(180, 0.18, 'square', 0.12, 0, -60);
  }

  boom() {
    this.noise(0.7, 0.3, 260, 'lowpass');
    this.tone(70, 0.6, 'sine', 0.22, 0, -30);
  }
}

function razina(v, def) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < RAZINE.length ? n : def;
}
