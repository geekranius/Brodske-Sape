// Glazba po regiji i trenutku. Note slaže zvuk-podaci.js (fraza), a ovdje se sviraju
// sintetiziranim instrumentima: tamburica i bugarija (Karplus-Strong trzalica), frula,
// harmonika, zvončići, harfa, bas i mekani pad. Bez ijedne audio datoteke.
//
// Dok pas istražuje, glazba svira frazu ili dvije pa utihne (kao u Minecraftu ili
// Zeldi), da ne dosadi. U izazovima i igrama svira bez prestanka, a promjena teme
// (nova regija, izazov, noć) se pretapa.
import { fraza, temaPo } from './zvuk-podaci.js';

const FADE = 1.6;

export class Glazba {
  constructor(audio) {
    this.a = audio;
    this.tema = null; // id teme koja svira ili čeka
    this.svira = null; // { id, bus, note, i, t0, spb, kraj, broj }
    this.tisinaDo = 0;
    this.broj = 0;
    this.fraza = 0; // fraze odsvirane u ovom nizu
  }

  get ctx() {
    return this.a.ctx;
  }

  // zove se svaki kadar; zeli = id teme, stalno = svira bez pauze (izazovi)
  update(zeli, stalno = false) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    if (this.a.razina.glazba === 0 || this.a.muted) {
      if (this.svira) this.stani(0.4);
      this.tema = zeli;
      return;
    }
    const now = c.currentTime;
    if (zeli !== this.tema) {
      // nova tema: stara se utiša, nova krene odmah nakon kratke stanke
      this.tema = zeli;
      if (this.svira) this.stani(FADE);
      this.tisinaDo = now + (this.svira ? 0.9 : 0.3);
      this.fraza = 0;
    }
    if (!this.svira) {
      if (now >= this.tisinaDo && zeli && temaPo(zeli)) this.kreni(zeli, now + 0.08);
      return;
    }
    this.rasporedi(now + 0.3);
    if (now >= this.svira.kraj - 0.05) {
      // fraza gotova
      this.fraza += 1;
      const id = this.svira.id;
      const nastavi = stalno || this.fraza % 2 === 1; // istraživanje: dvije fraze pa tišina
      const kraj = this.svira.kraj;
      this.svira.bus.gain.setTargetAtTime(0, kraj + 0.6, 0.5);
      const bus = this.svira.bus;
      setTimeout(() => bus.disconnect(), 4000);
      this.svira = null;
      if (nastavi) this.kreni(id, kraj);
      else this.tisinaDo = now + 22 + Math.random() * 28;
    }
  }

  kreni(id, t0) {
    const c = this.ctx;
    const { note, doba } = fraza(id, this.broj++);
    const tema = temaPo(id);
    const spb = 60 / tema.tempo;
    const bus = c.createGain();
    bus.gain.setValueAtTime(0.0001, Math.max(c.currentTime, t0 - 0.05));
    bus.gain.exponentialRampToValueAtTime(1, t0 + 0.4);
    bus.connect(this.a.glazbaDuck);
    this.svira = { id, bus, note, i: 0, t0, spb, kraj: t0 + doba * spb, broj: this.broj };
  }

  stani(fade = FADE) {
    const s = this.svira;
    if (!s) return;
    const now = this.ctx.currentTime;
    s.bus.gain.cancelScheduledValues(now);
    s.bus.gain.setValueAtTime(s.bus.gain.value, now);
    s.bus.gain.setTargetAtTime(0.0001, now, fade / 4);
    const bus = s.bus;
    setTimeout(() => bus.disconnect(), (fade + 2) * 1000);
    this.svira = null;
  }

  rasporedi(doKad) {
    const s = this.svira;
    while (s.i < s.note.length) {
      const n = s.note[s.i];
      const t = s.t0 + n.b * s.spb;
      if (t > doKad) break;
      s.i += 1;
      if (t < this.ctx.currentTime - 0.05) continue; // kartica je spavala: preskoči propušteno
      this.sviraj(n, Math.max(t, this.ctx.currentTime), n.d * s.spb, s.bus);
    }
  }

  dispose() {
    this.stani(0.3);
    this.tema = null;
  }

  // ---------------------------------------------------------------- instrumenti
  sviraj(n, t, dur, bus) {
    const a = this.a;
    const v = n.v;
    switch (n.ins) {
      case 'tambura':
        a.pluck(n.m, t, 0.2 * v, bus, 0.85, Math.max(0.4, dur));
        // tamburaški tremolo na dugim notama
        if (dur > 0.55) for (let k = 0.12; k < dur - 0.1; k += 0.12) a.pluck(n.m, t + k, 0.045 * v, bus, 0.7, 0.3);
        break;
      case 'pizz':
        a.pluck(n.m, t, 0.2 * v, bus, 0.7, Math.min(0.35, dur));
        break;
      case 'gitara':
        a.pluck(n.m, t, 0.09 * v, bus, 0.35, Math.max(0.25, dur));
        break;
      case 'harfa':
        a.pluck(n.m, t, 0.12 * v, bus, 0.25, Math.max(1, dur));
        break;
      case 'bas':
        a.pluck(n.m, t, 0.26 * v, bus, 0.15, Math.max(0.5, dur));
        break;
      case 'frula':
        this.frula(n.m, t, dur, 0.13 * v, bus);
        break;
      case 'harmonika':
        this.harmonika(n.m, t, dur, 0.075 * v, bus);
        break;
      case 'harmonikaAkord':
        this.harmonika(n.m, t, dur, 0.025 * v, bus);
        break;
      case 'zvoncici':
        this.zvoncic(n.m, t, 0.17 * v, bus);
        break;
      default:
        this.pad(n.m, t, dur, 0.07 * v, bus);
    }
  }

  frula(m, t, dur, vol, bus) {
    const c = this.ctx;
    const f = mtof(m);
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    // vibrato koji se razvije na dužim notama
    const lfo = c.createOscillator();
    lfo.frequency.value = 5.2;
    const lg = c.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.5, dur));
    lfo.connect(lg).connect(o.frequency);
    const o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2, t);
    const g2 = c.createGain();
    g2.gain.value = 0.12;
    const g = c.createGain();
    const end = t + Math.max(0.2, dur * 0.95);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol * 0.85, end - 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, end + 0.12);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(bus);
    // dašak zraka na početku tona
    if (this.a.noiseBuf) {
      const n = c.createBufferSource();
      n.buffer = this.a.noiseBuf;
      const bf = c.createBiquadFilter();
      bf.type = 'bandpass';
      bf.frequency.value = f * 2;
      bf.Q.value = 3;
      const ng = c.createGain();
      ng.gain.setValueAtTime(vol * 0.5, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      n.connect(bf).connect(ng).connect(bus);
      n.start(t, Math.random());
      n.stop(t + 0.15);
    }
    for (const x of [o, o2, lfo]) {
      x.start(t);
      x.stop(end + 0.2);
    }
  }

  harmonika(m, t, dur, vol, bus) {
    const c = this.ctx;
    const f = mtof(m);
    const g = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1900;
    lp.Q.value = 0.7;
    const end = t + Math.max(0.15, dur * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.setValueAtTime(vol, end - 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, end + 0.08);
    lp.connect(g).connect(bus);
    // dvije malo raštimane trske, kao prava harmonika
    for (const det of [-6, 7]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(end + 0.15);
    }
  }

  zvoncic(m, t, vol, bus) {
    const c = this.ctx;
    const f = mtof(m);
    for (const [mul, v, d] of [[1, 1, 1.4], [4, 0.25, 0.35], [2.76, 0.12, 0.5]]) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mul;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + d + 0.05);
    }
  }

  pad(m, t, dur, vol, bus) {
    const c = this.ctx;
    const f = mtof(m);
    const g = c.createGain();
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const end = t + dur;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(1.2, dur / 2));
    g.gain.setValueAtTime(vol, Math.max(t + 0.1, end - 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, end + 0.6);
    lp.connect(g).connect(bus);
    for (const det of [-5, 5]) {
      const o = c.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start(t);
      o.stop(end + 0.7);
    }
  }
}

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
