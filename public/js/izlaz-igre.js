// Izlaz iz sporta ili igre na ledu: Esc (ili 9, ili gumb ✕) uvijek otvori mali izbor, a miš se oslobodi.
// Sport ispod se ne zaustavlja jer u njemu mogu biti i drugi igrači. Mini igre, izazove i treninge igra jedan pas,
// pa oni dok je izbor otvoren stoje (game.stanka); kod njih izbor otvara samo gumb ✕ ili View, a Esc ostaje izbornik.
import { nacinIgre } from './upute.js';

// čime se otvara izbor, čime se izlazi i čime se igra nastavlja
const ZNAK = { tipke: ['Esc', 'Enter', 'Esc'], pad: ['View', 'View', 'B'], dodir: ['', '', ''] };

export class IzlazIgre {
  constructor(game) {
    this.g = game;
    this.otvoreno = false;
    this.od = 0;
    this.gumb = document.createElement('button');
    this.gumb.type = 'button';
    this.gumb.id = 'sportIzlaz';
    this.gumb.className = 'hidden';
    this.gumb.innerHTML = '✕ <span>Izađi</span> <kbd></kbd>';
    this.el = document.createElement('div');
    this.el.id = 'izlazIgre';
    this.el.className = 'hidden';
    this.el.innerHTML = '<b>Izaći iz igre?</b><div><button type="button" class="dogGumb" data-izlaz="ne">Nastavi igrati <kbd></kbd></button><button type="button" class="dogGumb spSivo" data-izlaz="da">Izađi <kbd></kbd></button></div>';
    (document.getElementById('hud') || document.body).append(this.gumb, this.el);
    this.gumb.addEventListener('click', () => {
      this.gumb.blur(); // inače bi ga razmaknica u igri ponovno pritisnula
      this.pitaj();
    });
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-izlaz]');
      if (b?.dataset.izlaz === 'da') this.izadi();
      else if (b) this.nastavi();
    });
  }
  /** Izlaz iz sporta ili igre na ledu, ili null. Njihove su i tipke Esc i 9. */
  get sport() {
    const { sportovi, zima } = this.g;
    if (sportovi?.run) return () => sportovi.izadi();
    return zima?.imaPoteze ? () => zima.odustani() : null;
  }
  /** Izlaz iz mini igre, izazova, treninga ili igre na Poloju, ili null. */
  get mala() {
    const g = this.g;
    if (g.zabava?.run) return () => g.zabava.prekini();
    if (g.igrice?.run) return () => g.igrice.stop('Igra je prekinuta. Možeš je opet pokrenuti kad želiš.');
    if (g.challenges?.run) return () => g.challenges.cancel();
    if (g.training) return () => g.cancelTraining(true);
    if (g.activity) return () => g.cancelActivity(true);
    if (g.golf?.active) return () => g.golf.stop('Pas-golf je prekinut.');
    return g.convoy ? () => g.cancelConvoy(true) : null;
  }
  /** Što prekida igru koja traje, ili null. */
  get prekid() {
    return this.sport || this.mala;
  }
  /** Prvi poziv otvori izbor, drugi izlazi. */
  pitaj() {
    if (!this.prekid) return;
    if (this.otvoreno) return this.izadi();
    this.postavi(true);
    this.od = performance.now();
    if (document.pointerLockElement) document.exitPointerLock?.();
  }
  izadi() {
    const f = this.prekid;
    this.postavi(false);
    f?.();
  }
  nastavi() {
    this.postavi(false);
    this.uhvatiMis();
  }
  uhvatiMis() {
    if (nacinIgre(this.g.platform) === 'dodir') return;
    try {
      this.g.canvas.requestPointerLock?.()?.catch?.(() => {});
    } catch { /* bez hvatanja miša igra i dalje radi */ }
  }
  /** Esc dok je miš uhvaćen preglednik zadrži za sebe: igra vidi samo da je miš pušten. */
  misPusten() {
    const { ui } = this.g;
    if (!this.sport || this.otvoreno || !document.hasFocus() || ui.modalOpen || ui.dialogueOpen || ui.chatOpen) return;
    this.pitaj();
  }
  naTipku(code) {
    if (!this.sport && !(this.otvoreno && this.prekid && (code === 'Escape' || code === 'Enter'))) return false;
    if (code === 'Digit9' || code === 'Numpad9') this.pitaj();
    else if (code === 'Escape') {
      if (!this.otvoreno) this.pitaj();
      else if (performance.now() - this.od > 300) this.nastavi(); // isti Esc ne smije i otvoriti i zatvoriti
    } else if (code === 'Enter' && this.otvoreno) this.izadi();
    else return false;
    return true;
  }
  /** Kontroler: View otvori izbor, View opet izlazi, B nastavlja. A ostaje igri (skok), da nitko ne izađe slučajno. */
  naGumb(i, dolje) {
    if (!this.prekid || (i !== 8 && !(i === 1 && this.otvoreno))) return false;
    if (dolje) i === 8 ? this.pitaj() : this.nastavi();
    return true;
  }
  znakovi() {
    const nacin = nacinIgre(this.g.platform);
    const bezEsc = nacin === 'tipke' && !this.sport;
    if (nacin === this.nacin && bezEsc === this.bezEsc) return;
    this.nacin = nacin;
    this.bezEsc = bezEsc;
    const [otvori, da, ne] = bezEsc ? ['', ZNAK.tipke[1], ZNAK.tipke[2]] : ZNAK[nacin];
    for (const [q, z] of [[this.gumb, otvori], [this.el.querySelector('[data-izlaz="da"]'), da], [this.el.querySelector('[data-izlaz="ne"]'), ne]]) {
      const k = q.querySelector('kbd');
      k.textContent = z;
      k.hidden = !z;
    }
  }
  postavi(da) {
    this.otvoreno = da;
    this.el.classList.toggle('hidden', !da);
  }
  update() {
    const ima = !!this.prekid;
    const mala = ima && !this.sport;
    if (mala !== this.jeMala) {
      this.jeMala = mala;
      this.gumb.classList.toggle('mala', mala);
    }
    if (ima !== this.ima) {
      this.ima = ima;
      this.gumb.classList.toggle('hidden', !ima);
    }
    if (!ima && this.otvoreno) this.postavi(false);
    if (ima) this.znakovi();
  }
  dispose() {
    this.gumb.remove();
    this.el.remove();
  }
}
