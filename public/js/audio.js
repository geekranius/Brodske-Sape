// Zvukovi generirani WebAudio API-jem (bez .mp3 datoteka).
//
// Tri sabirnice idu u glavnu glasnoću:
//   sfx    — kratki zvukovi igre (kost, uspjeh, lavež)
//   svijet — ambijent, koraci, životinje, govor likova
//   glazba — glazba po regiji i trenutku (glazba.js)
// Glasnoće i isključen zvuk pamte se u localStorage ('bs_zvuk').
// Na mobitelu preglednik dopušta zvuk tek nakon dodira: kontekst se stvara
// i budi tek na prvi dodir, klik ili tipku (otkljucajNaDodir).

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
      this.ctx = new AC();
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
    this.noiseBuf = this.makeNoise();
    this.brownBuf = this.makeBrown();
  }

  // na mobitelu i u Safariju zvuk smije krenuti tek nakon dodira
  otkljucajNaDodir() {
    if (typeof window === 'undefined' || this._otkljucaj) return;
    this._otkljucaj = () => this.ensure();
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
    if (this.ctx && this.ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) this.ctx.resume().catch(() => {});
  }

  get spreman() {
    return !!this.ctx && this.ctx.state === 'running' && !this.muted;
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
    if (this.muted && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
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
    if (this.govor !== 'citaj' && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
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

  pluck(midi, when, vol = 0.2, dest = null, bright = 0.5, dur = 1.5) {
    if (!this.ctx) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pluckBuffer(midi, bright);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, when);
    g.gain.setTargetAtTime(0.0001, when + dur * 0.6, dur * 0.2);
    src.connect(g).connect(dest || this.sfx);
    src.start(when);
    src.stop(when + Math.min(1.6, dur + 0.2));
  }

  bark(vol = 0.35) {
    this.noise(0.12, vol, 900, 'bandpass');
    this.tone(210, 0.09, 'sawtooth', vol * 0.5, 0, -90);
    this.tone(140, 0.16, 'sine', vol * 0.35, 0.05, -50);
  }

  howl() {
    this.tone(320, 0.9, 'sine', 0.16, 0, 180);
    this.tone(240, 1.1, 'triangle', 0.1, 0.05, 140);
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
