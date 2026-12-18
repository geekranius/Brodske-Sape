// Zvukovi generirani WebAudio API-jem (bez .mp3 datoteka).
export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.62;
    this.master.connect(this.ctx.destination);
    this.noiseBuf = this.makeNoise();
  }

  ensure() {
    this.init();
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      if (this.master && !this.muted) this.master.gain.value = 0.62;
    }
  }

  makeNoise() {
    const len = this.ctx.sampleRate * 1.2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.62;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, glide = 0) {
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
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.2, filterFreq = 1200, type = 'bandpass', delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = filterFreq;
    filt.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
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
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.24, 'triangle', 0.18, i * 0.09));
  }

  achievement() {
    const notes = [783.99, 987.77, 1318.5, 1567.98];
    notes.forEach((n, i) => this.tone(n, 0.3, 'sine', 0.16, i * 0.1));
    this.tone(392, 0.5, 'sine', 0.1, 0.1);
  }

  levelUp() {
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
