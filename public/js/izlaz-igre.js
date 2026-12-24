// Izlaz iz sporta ili igre na ledu: Esc (ili 9, ili gumb ✕) uvijek otvori mali izbor, a miš se oslobodi.
// Igra ispod se ne zaustavlja jer u njoj mogu biti i drugi igrači.
import { nacinIgre } from './upute.js';

export class IzlazIgre {
  constructor(game) {
    this.g = game;
    this.otvoreno = false;
    this.od = 0;
    this.gumb = document.createElement('button');
    this.gumb.type = 'button';
    this.gumb.id = 'sportIzlaz';
    this.gumb.className = 'hidden';
    this.gumb.innerHTML = '✕ <span>Izađi</span> <kbd>Esc</kbd>';
    this.el = document.createElement('div');
    this.el.id = 'izlazIgre';
    this.el.className = 'hidden';
    this.el.innerHTML = '<b>Izaći iz igre?</b><div><button type="button" class="dogGumb" data-izlaz="ne">Nastavi igrati</button><button type="button" class="dogGumb spSivo" data-izlaz="da">Izađi</button></div>';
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
  /** Što prekida igru koja traje, ili null. */
  get prekid() {
    const { sportovi, zima } = this.g;
    if (sportovi?.run) return () => sportovi.izadi();
    return zima?.imaPoteze ? () => zima.odustani() : null;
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
    if (this.otvoreno || !document.hasFocus() || ui.modalOpen || ui.dialogueOpen || ui.chatOpen) return;
    this.pitaj();
  }
  naTipku(code) {
    if (!this.prekid) return false;
    if (code === 'Digit9' || code === 'Numpad9') this.pitaj();
    else if (code === 'Escape') {
      if (!this.otvoreno) this.pitaj();
      else if (performance.now() - this.od > 300) this.nastavi(); // isti Esc ne smije i otvoriti i zatvoriti
    } else if (code === 'Enter' && this.otvoreno) this.izadi();
    else return false;
    return true;
  }
  postavi(da) {
    this.otvoreno = da;
    this.el.classList.toggle('hidden', !da);
  }
  update() {
    const ima = !!this.prekid;
    if (ima !== this.ima) {
      this.ima = ima;
      this.gumb.classList.toggle('hidden', !ima);
    }
    if (!ima && this.otvoreno) this.postavi(false);
  }
  dispose() {
    this.gumb.remove();
    this.el.remove();
  }
}
