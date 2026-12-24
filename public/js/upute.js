// „Kako se igra”: tablica tipki na prozoru sporta i ploča uz igru koja traje. Tekstovi su u upute-podaci.js.
// Ploča je otvorena prvih nekoliko igara, a poslije se otvara tipkom [H] ili dodirom na ❔.
import { varijanta } from './sport-varijante.js';
import { UPUTE, kljucUpute } from './upute-podaci.js';
import { tipke } from './tipke.js';
import { SKOK_U_IGRI } from './uloge-gumba.js';
import { znakPoteza, znakKlika, klikJeSkok } from './igra-tipke.js';

const LS = 'bs_upute';
const OTVORENO_PUTA = 3; // toliko prvih igara ploča na računalu ostaje otvorena
const KOD = { SPACE: 'Space', SHIFT: 'ShiftLeft', E: 'KeyE', F: 'KeyF', B: 'KeyB', GAS: 'KeyW', KOCI: 'KeyS', TURBO: 'ShiftLeft' };
const DODIR = { SPACE: '⤒', SHIFT: '🏃', E: '🐾', F: '👃', B: '📣', GAS: '⏫', KOCI: '⏬', TURBO: '🏃' };
const PAD = { SPACE: 'A', SHIFT: 'RT', E: 'X', F: 'Y', B: 'B', GAS: 'RT', KOCI: 'LT', TURBO: 'L3' };
/** Gumbi kontrolera umjesto brojeva 1–5 u pojedinoj vrsti igre. */
export const PAD_BROJEVI = {
  sport: ['X', 'Y', 'B', 'LB'],
  led: ['RB + A', 'RB + B', 'RB + X', 'RB + Y', 'RB + LB'],
  daska: ['X', 'B', 'Y', 'LB', 'RB'],
};

/** Što piše na pločici: tipka na računalu, gumb na zaslonu ili gumb kontrolera. */
export function znakTipke(t, { nacin = 'tipke', pad = 'sport', id, naziv = (k) => tipke.naziv(k) } = {}) {
  if (t === 'NOS') return nacin === 'tipke' ? `${naziv('ArrowUp')} ${naziv('ArrowDown')}` : '🕹️ ▲ ▼';
  const smjer = { LR: ['KeyA', 'KeyD'], UD: ['KeyW', 'KeyS'], MOVE: ['KeyW', 'KeyA', 'KeyS', 'KeyD'] }[t];
  if (smjer) return nacin === 'tipke' ? smjer.map(naziv).join(' ') : { LR: '🕹️ ◀ ▶', UD: '🕹️ ▲ ▼', MOVE: '🕹️' }[t];
  if (nacin === 'dodir') return (t === 'SPACE' && SKOK_U_IGRI[id]?.ikona) || DODIR[t] || t;
  if (nacin === 'pad') return PAD[t] || PAD_BROJEVI[pad]?.[Number(t) - 1] || t;
  return KOD[t] ? naziv(KOD[t]) : znakPoteza(id, Number(t), { rijeci: true, naziv });
}

/** Pločice jednog retka. Na dodir brojeva nema, pa je ondje slika gumba. */
export function znakovi([oznake, , o = {}], opcije) {
  const l = oznake.split(' ');
  if (opcije.nacin !== 'dodir') {
    const z = l.map((t) => znakTipke(t, opcije));
    if (opcije.nacin !== 'pad' && l.includes('SPACE') && klikJeSkok(opcije.id)) z.push(znakKlika('Mouse0', true));
    return z;
  }
  if (o.dodir) return o.dodir;
  const slova = l.filter((t) => !/\d/.test(t)).map((t) => znakTipke(t, opcije));
  return o.ik && l.some((t) => /\d/.test(t)) ? [...new Set([...slova, o.ik])] : slova;
}

export function nacinIgre(platform) {
  if (typeof document !== 'undefined' && document.body.classList.contains('touchMode')) return 'dodir';
  return platform?.pad?.index != null && !platform.pad.tipke ? 'pad' : 'tipke';
}

/** Cilj, tipke i savjeti kao HTML. */
export function uputeHtml(id, platform, pravilo = null) {
  const U = UPUTE[id];
  if (!U) return '';
  const opcije = { nacin: nacinIgre(platform), pad: U.pad, id };
  const redak = (r) => `<li><span>${r[2]?.drzi ? '<em>drži</em>' : ''}${znakovi(r, opcije).map((z) => `<kbd>${z}</kbd>`).join('')}</span><b>${r[1]}</b></li>`;
  // zabavno pravilo: samo dopuni cilj, ili ga zamijeni kad se pobjeđuje drukčije
  const cilj = `${pravilo?.cilj ? '' : `<p class="upCilj">🎯 ${U.cilj}</p>`}${pravilo ? `<p class="upCilj upPravilo">${pravilo.icon} ${pravilo.opis}</p>` : ''}`;
  return `${cilj}<ul class="upTipke">${U.tipke.map(redak).join('')}</ul>${U.savjeti && !pravilo?.cilj ? `<ul class="upSavjeti">${U.savjeti.map((s) => `<li>💡 ${s}</li>`).join('')}</ul>` : ''}`;
}

const ucitaj = () => {
  try {
    return JSON.parse(localStorage.getItem(LS) || '{}') || {};
  } catch {
    return {};
  }
};

export class UputeIgre {
  constructor(game) {
    this.g = game;
    this.id = null;
    this.sig = '';
    this.el = document.createElement('div');
    this.el.id = 'uputeIgre';
    this.el.className = 'hidden';
    this.el.innerHTML = '<button type="button" class="upGumb"></button><div class="upTijelo"></div>';
    (document.getElementById('hud') || document.body).append(this.el);
    this.klik = () => this.prebaci();
    this.el.firstElementChild.addEventListener('click', this.klik);
  }
  /** Zove se svaki kadar; crta samo kad se nešto promijeni. */
  update() {
    const id = kljucUpute(this.g);
    const kljuc = UPUTE[id] ? id : null;
    if (kljuc !== this.id) {
      this.id = kljuc;
      if (kljuc) {
        const v = ucitaj();
        const puta = Number(v[kljuc]) || 0;
        this.otvoreno = puta < OTVORENO_PUTA;
        v[kljuc] = puta + 1;
        try {
          localStorage.setItem(LS, JSON.stringify(v));
        } catch {
          /* privatni način: ploča se uvijek otvori */
        }
        this.od = this.g.time;
        this.sam = true;
      }
    }
    // na malom zaslonu ploča prekriva igru: zatvori se sama čim igra krene
    if (this.id && this.sam && this.otvoreno && nacinIgre() === 'dodir' && this.krenulo && this.g.time - this.od > 3) this.otvoreno = false;
    this.crtaj();
  }
  get krenulo() {
    const { sportovi, zima, zabava } = this.g;
    return sportovi?.run ? sportovi.run.faza === 'igra' : zima?.run ? zima.run.phase === 'go' : zabava?.run?.faza !== 'odbrojavanje';
  }
  crtaj() {
    const nacin = nacinIgre(this.g.platform);
    const sig = this.id ? `${this.id}|${this.otvoreno}|${nacin}|${this.pravilo?.id || ''}` : '';
    if (sig === this.sig) return;
    this.sig = sig;
    this.el.classList.toggle('hidden', !this.id);
    this.el.classList.toggle('otvoreno', !!this.otvoreno);
    document.body.classList.toggle('imaUpute', !!this.id && !!this.otvoreno);
    if (!this.id) return;
    const [gumb, tijelo] = this.el.children;
    gumb.innerHTML = `❔ <span>Kako se igra</span>${nacin === 'tipke' ? ` <kbd>${tipke.naziv('KeyH')}</kbd>` : ''}<i>${this.otvoreno ? '▲' : '▼'}</i>`;
    tijelo.innerHTML = this.otvoreno ? uputeHtml(this.id, this.g.platform, this.pravilo) : '';
  }
  /** Zabavno pravilo utakmice koja traje (sport-varijante.js). */
  get pravilo() {
    const r = this.g.sportovi?.run;
    return r ? varijanta(r.def.id, r.p.varijanta, r.p.staza) : null;
  }
  /** [H] ili dodir na naslov. Vraća false kad nijedna igra s uputama ne traje. */
  prebaci() {
    if (!this.id) return false;
    this.otvoreno = !this.otvoreno;
    this.sam = false;
    this.g.audio.ui?.();
    this.crtaj();
    return true;
  }
  dispose() {
    document.body.classList.remove('imaUpute');
    this.el.remove();
  }
}
