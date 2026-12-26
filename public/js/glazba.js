// Glazba po regiji i trenutku. Note slaže zvuk-podaci.js (fraza), a ovdje se sviraju
// sintetiziranim instrumentima: tamburica i bugarija (Karplus-Strong trzalica), frula,
// harmonika, zvončići, harfa, bas i mekani pad, a krajevi Divljine
// još marimbu, staklo, saz, klarinet, zvižduk, zbor i udaraljke. Bez ijedne audio datoteke.
//
// Dok pas istražuje, glazba svira frazu ili dvije pa utihne (kao u Minecraftu ili
// Zeldi), da ne dosadi. U izazovima i igrama svira bez prestanka, a promjena teme
// (nova regija, izazov, noć) se pretapa.
import { fraza, temaPo } from './zvuk-podaci.js';

const FADE = 1.6;
const SR = 24000; // dovoljno za glazbu, a upola manje posla i memorije
const REP = 2.2; // sekunde odjeka nakon zadnje note
const U_MEMORIJI = 4; // zadnjih nekoliko složenih fraza

// Cijela fraza se unaprijed složi u jednu snimku (OfflineAudioContext, izvan glavne niti i
// izvan zvučne niti). Dok svira, mobitel samo pušta gotov zvuk, pa ništa ne krcka i ne
// prekida ni kad igra na trenutak zapne (prijava #69).
export class Glazba {
  constructor(audio) {
    this.a = audio;
    this.tema = null; // id teme koja svira ili čeka
    this.svira = null; // { id, bus, src, kraj }
    this.tisinaDo = 0;
    this.fraza = 0; // fraze odsvirane u ovom nizu
    this.brojTeme = new Map(); // redni broj sljedeće fraze po temi (nova tema kreće glavnom melodijom)
    this.slozene = new Map(); // „id:broj” → { buf, doba } ili null dok se slaže
  }

  get ctx() {
    return this.a.ctx;
  }

  // zove se svaki kadar; zeli = id teme, stalno = svira bez pauze (izazovi)
  // blaga = blagdanska glazba: kratke stanke, pa trg nikad nije dugo tih
  update(zeli, stalno = false, blaga = false) {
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
      this.tisinaDo = now + (this.svira ? 0.9 : 0.3);
      if (this.svira) this.stani(FADE);
      this.fraza = 0;
      if (temaPo(zeli)) this.slozi(zeli, this.brojTeme.get(zeli) || 0);
    }
    if (!this.svira) {
      if (now >= this.tisinaDo && zeli && temaPo(zeli)) this.kreni(zeli, now + 0.05);
      return;
    }
    // malo prije kraja: iduća fraza se zakaže točno na kraj ove, bez rupe
    if (now >= this.svira.kraj - 0.4) {
      const { id, kraj } = this.svira;
      this.fraza += 1;
      this.svira = null; // rep fraze odzvoni sam
      const nastavi = stalno || this.fraza % (blaga ? 4 : 2) !== 0; // istraživanje: dvije fraze pa tišina
      if (!nastavi) this.tisinaDo = now + (blaga ? 3 + Math.random() * 4 : 14 + Math.random() * 18);
      else if (!this.kreni(id, Math.max(now, kraj))) this.tisinaDo = kraj;
    }
  }

  // složi frazu u pozadini; vraća gotovu snimku ili null ako još nije spremna
  slozi(id, broj) {
    const kljuc = `${id}:${broj % 4}`; // četiri inačice pa ispočetka
    const ima = this.slozene.get(kljuc);
    if (ima !== undefined) {
      this.slozene.delete(kljuc);
      this.slozene.set(kljuc, ima); // nedavno korištena ostaje
      return ima;
    }
    this.slozene.set(kljuc, null);
    snimiFrazu(this.a, id, broj % 4).then(
      (f) => {
        this.slozene.set(kljuc, f);
        for (const [k, v] of this.slozene) {
          if (this.slozene.size <= U_MEMORIJI) break;
          if (v && k !== kljuc) this.slozene.delete(k);
        }
      },
      () => this.slozene.set(kljuc, false), // ovaj uređaj ne može: bez glazbe, ali igra radi
    );
    return null;
  }

  kreni(id, t0) {
    const broj = this.brojTeme.get(id) || 0;
    const f = this.slozi(id, broj);
    if (!f) return false;
    this.brojTeme.set(id, broj + 1);
    const c = this.ctx;
    const bus = c.createGain();
    bus.connect(this.a.glazbaDuck);
    const src = c.createBufferSource();
    src.buffer = f.buf;
    src.connect(bus);
    src.onended = () => bus.disconnect();
    src.start(t0);
    this.svira = { id, bus, src, kraj: t0 + f.trajanje };
    this.slozi(id, broj + 1); // iduća neka bude spremna na vrijeme
    return true;
  }

  stani(fade = FADE) {
    const s = this.svira;
    if (!s) return;
    const now = this.ctx.currentTime;
    s.bus.gain.setTargetAtTime(0, now, fade / 4);
    s.src.stop(now + fade * 1.5);
    this.svira = null;
  }

  dispose() {
    this.stani(0.3);
    this.tema = null;
    this.slozene.clear();
  }
}

/** Cijela fraza teme kao gotova stereo snimka s odjekom. */
export async function snimiFrazu(audio, id, broj) {
  const { note, doba } = fraza(id, broj);
  const spb = 60 / temaPo(id).tempo;
  const trajanje = doba * spb;
  const c = new OfflineAudioContext(2, Math.ceil((trajanje + REP) * SR), SR);
  const suho = c.createGain();
  suho.connect(c.destination);
  // malo prostora, da ne zvuči kao suha igračka
  const odjek = c.createConvolver();
  odjek.buffer = audio.makeOdjek(c);
  const mokro = c.createGain();
  mokro.gain.value = 0.3;
  suho.connect(odjek).connect(mokro).connect(c.destination);
  const o = new Orkestar(audio, c);
  for (const n of note) o.sviraj(n, n.b * spb + 0.001, n.d * spb, suho);
  return { buf: await c.startRendering(), trajanje };
}

class Orkestar {
  constructor(audio, ctx) {
    this.a = audio;
    this.ctx = ctx;
  }

  // ---------------------------------------------------------------- instrumenti
  sviraj(n, t, dur, bus) {
    const a = { pluck: (...x) => this.a.pluck(...x, this.ctx) };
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
      case 'saz':
        // oštrija žica s kratkim predudarom
        a.pluck(n.m + 12, t, 0.05 * v, bus, 1, 0.2);
        a.pluck(n.m, t + 0.03, 0.22 * v, bus, 0.95, Math.max(0.5, dur));
        break;
      case 'marimba':
        this.stap(n.m, t, 0.26 * v, bus, [[1, 1, 0.45], [3.93, 0.28, 0.12], [9.2, 0.08, 0.05]]);
        break;
      case 'staklo':
        this.stap(n.m, t, 0.13 * v, bus, [[1, 1, Math.max(1.4, dur * 1.3)], [2.01, 0.3, 1.1], [3.02, 0.1, 0.7]], 0.03);
        break;
      case 'klarinet':
        this.puhac(n.m, t, dur, 0.075 * v, bus, 'square', 1500);
        break;
      case 'zvizduk':
        this.puhac(n.m + 12, t, dur, 0.07 * v, bus, 'sine', 4000, 0.02);
        break;
      case 'zbor':
        this.puhac(n.m, t, dur, 0.05 * v, bus, 'sawtooth', 700, 0.008, Math.min(0.5, dur / 3));
        break;
      case 'bubanj':
        this.udar(t, 0.3 * v, bus, 92, 0.22);
        break;
      case 'def':
        this.udar(t, 0.1 * v, bus, 230, 0.09);
        this.sum(t, 0.05 * v, bus, 2400, 0.06);
        break;
      case 'zvecka':
        this.sum(t, 0.05 * v, bus, 5200, 0.05);
        break;
      case 'drvce':
        this.stap(79, t, 0.1 * v, bus, [[1, 1, 0.06], [2.6, 0.4, 0.03]]);
        break;
      case 'praporci':
        for (let k = 0; k < 3; k++) this.stap(100 + k * 3, t + k * 0.035, 0.03 * v, bus, [[1, 1, 0.25], [1.47, 0.5, 0.15]]);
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
    lg.gain.value = 0;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.min(0.5, dur));
    lfo.connect(lg).connect(o.frequency);
    const o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2, t);
    const g2 = c.createGain();
    g2.gain.value = 0.12;
    const g = c.createGain();
    g.gain.value = 0;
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
      ng.gain.value = 0;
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

  // udareni štapić, staklo ili zvono: zbroj čistih tonova [omjer, jačina, trajanje]
  stap(m, t, vol, bus, tonovi, napad = 0.004) {
    const c = this.ctx;
    const f = mtof(m);
    for (const [mul, v, d] of tonovi) {
      if (f * mul > 12000) continue;
      const o = c.createOscillator();
      o.frequency.value = f * mul;
      const g = c.createGain();
      g.gain.value = 0;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * v, t + napad);
      g.gain.exponentialRampToValueAtTime(0.0001, t + napad + d);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + napad + d + 0.05);
    }
  }

  // puhaće glazbalo ili glas: ton kroz niskopropusni filtar, vibrato se razvije
  puhac(m, t, dur, vol, bus, oblik, rez, vibrato = 0.006, napad = 0.045) {
    const c = this.ctx;
    const f = mtof(m);
    const end = t + Math.max(napad + 0.08, dur * 0.93);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.max(rez, f * 1.2);
    lp.Q.value = 0.6;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + napad);
    g.gain.setValueAtTime(vol * 0.9, Math.max(t + napad, end - 0.06));
    g.gain.exponentialRampToValueAtTime(0.0001, end + napad);
    lp.connect(g).connect(bus);
    const lfo = c.createOscillator();
    lfo.frequency.value = 5;
    const lg = c.createGain();
    lg.gain.value = 0;
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(f * vibrato, t + Math.min(0.45, dur));
    lfo.connect(lg);
    const svi = [lfo];
    for (const det of oblik === 'sawtooth' ? [-9, 8] : [0]) {
      const o = c.createOscillator();
      o.type = oblik;
      o.frequency.value = f;
      o.detune.value = det;
      lg.connect(o.frequency);
      o.connect(lp);
      svi.push(o);
    }
    for (const o of svi) {
      o.start(t);
      o.stop(end + napad + 0.05);
    }
  }

  // mekani bubanj: ton koji padne
  udar(t, vol, bus, f, d) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.frequency.setValueAtTime(f * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  sum(t, vol, bus, f, d) {
    const c = this.ctx;
    const n = c.createBufferSource();
    n.buffer = this.a.noiseBuf;
    const b = c.createBiquadFilter();
    b.type = 'bandpass';
    b.frequency.value = f;
    b.Q.value = 0.9;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    n.connect(b).connect(g).connect(bus);
    n.start(t, Math.random() * 1.5);
    n.stop(t + d + 0.05);
  }

  zvoncic(m, t, vol, bus) {
    const c = this.ctx;
    const f = mtof(m);
    for (const [mul, v, d] of [[1, 1, 1.4], [4, 0.25, 0.35], [2.76, 0.12, 0.5]]) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mul;
      const g = c.createGain();
      g.gain.value = 0;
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
    g.gain.value = 0;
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
