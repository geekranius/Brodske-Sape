// Izbornik ☰ i donja traka: sve što se u igri može otvoriti, s imenom i tipkom.
// Novi prozor u igri = jedan redak u STAVKE.
import { tipke } from './tipke.js';

// dok = stoji i u donjoj traci na računalu · samo = klasa na body bez koje se stavka ne vidi
// kratko = ime u donjoj traci, gdje je mjesta malo
// kasnije = novom igraču (body.pocetnik, prva tri questa) stoji iza gumba „Pokaži sve”
const ZNAK = (ime) => `<img class="znak" src="icons/${ime}.svg" alt="">`;
const STAVKE = [
  { kod: 'KeyI', ikona: '🎒', ime: 'Torba', dok: true },
  { kod: 'KeyQ', ikona: '📜', ime: 'Questovi', dok: true },
  { kod: 'KeyM', ikona: ZNAK('karta'), ime: 'Karta', dok: true },
  { kod: 'KeyC', ikona: '🐕', ime: 'Lik psa', kasnije: true, dok: true },
  { kod: 'KeyK', ikona: '🌟', ime: 'Vještine', kasnije: true, dok: true },
  { kod: 'KeyX', ikona: '⚡', ime: 'Napredak i moći', kratko: 'Napredak', dok: true },
  { kod: 'KeyJ', ikona: '🔨', ime: 'Radionica', kasnije: true, dok: true },
  { kod: 'Comma', ikona: '🎨', ime: 'Ukrasi', dok: true },
  { kod: 'KeyG', ikona: '🏗️', ime: 'Gradnja', samo: 'uDivljini' },
  { kod: 'Tab', ikona: '🏅', ime: 'Postignuća', kasnije: true },
  { kod: 'KeyY', ikona: ZNAK('prijatelji'), ime: 'Igrači', dok: true },
  { kod: 'Period', ikona: '🏘️', ime: 'Moj čopor', kasnije: true },
  { kod: 'KeyZ', ikona: '🐾', ime: 'Pohodi čopora', kasnije: true, samo: 'imaPohode' },
  { kod: 'Enter', ikona: '💬', ime: 'Chat', dok: true },
  { kod: 'KeyL', ikona: '🐶', ime: 'Ljubimac', kasnije: true },
  { kod: 'KeyP', ikona: '📱', ime: 'Šapa po šapa', kasnije: true },
  { kod: 'KeyH', ikona: '❓', ime: 'Pomoć i tipke', kratko: 'Pomoć', dok: true },
];
const ZNAK_TIPKE = { Comma: ',', Period: '.' };
const nazivTipke = (kod) => (ZNAK_TIPKE[kod] && tipke.naziv(kod) === kod ? ZNAK_TIPKE[kod] : tipke.naziv(kod));
const slovo = (kod) => (kod.startsWith('Key') ? kod.slice(3).toLowerCase() : kod);

export class Izbornik {
  constructor({ ui, tap, platform }) {
    this.ui = ui;
    this.tap = tap;
    this.platform = platform;
    this.el = document.createElement('div');
    this.el.id = 'izbornikModal';
    this.el.className = 'modal hidden';
    this.el.innerHTML = `<div class="modalCard izbCard">
      <div class="modalHead"><h2>Izbornik</h2><button type="button" class="closeBtn" data-zatvori title="Zatvori">✕</button></div>
      <button type="button" class="miniBtn main izbRacun" data-izb="racun">👤 Napravi račun i sačuvaj napredak</button>
      <div class="izbMreza"></div>
      <div class="izbDno">
        <button type="button" class="miniBtn" data-izb="novosti">✨ Što je novo</button>
        <button type="button" class="miniBtn" data-izb="postavke">⚙️ Postavke</button>
        <button type="button" class="miniBtn" data-izb="zaslon">⛶ Cijeli zaslon</button>
        <button type="button" class="miniBtn" data-izb="sakrij">👁 Sakrij sučelje</button>
        <button type="button" class="miniBtn" data-izb="greska">🐞 Bug ili ideja</button>
      </div>
      <button type="button" class="miniBtn izbIzlaz" data-izb="pocetna">🚪 Izađi na početni ekran<small>Napredak se sam spremi.</small></button></div>`;
    document.body.appendChild(this.el);
    this.el.addEventListener('mousedown', (e) => e.target === this.el && this.zatvori());
    this.el.addEventListener('click', (e) => {
      if (e.target.closest('[data-zatvori]')) return this.zatvori();
      const kod = e.target.closest('[data-kod]')?.dataset.kod;
      const radnja = e.target.closest('[data-izb]')?.dataset.izb;
      if (!kod && !radnja) return undefined;
      if (radnja === 'sve') return this.crtaj(false);
      this.zatvori();
      if (kod) this.pokreni(kod);
      else if (radnja === 'novosti') platform.game?.novosti?.otvori();
      else if (radnja === 'racun') platform.uRacun?.();
      else if (radnja === 'pocetna') platform.naPocetnu?.();
      else if (radnja === 'postavke') platform.openSettings();
      else if (radnja === 'zaslon') platform.toggleFullscreen();
      else if (radnja === 'sakrij') platform.hud.toggleAll();
      else platform.report?.open();
      return undefined;
    });
    this.traka();
  }

  // izravno, ne preko tipke: u gradnji i u vlakiću ista tipka znači nešto drugo
  pokreni(kod) {
    if (!this.platform.game?.otvori(kod)) this.tap(kod, slovo(kod));
  }

  zatvori() {
    this.ui.closeModal('izbornikModal');
  }

  otvori() {
    if (!this.el.classList.contains('hidden')) return this.zatvori();
    this.ui.closeAllModals();
    this.crtaj(document.body.classList.contains('pocetnik'));
    this.ui.showModal('izbornikModal');
    return undefined;
  }

  crtaj(kratko) {
    const sve = STAVKE.filter((s) => !s.samo || document.body.classList.contains(s.samo));
    const stavke = kratko ? sve.filter((s) => !s.kasnije) : sve;
    this.el.querySelector('.izbMreza').innerHTML = stavke
      .map((s) => `<button type="button" class="izbKut" data-kod="${s.kod}"><i>${s.ikona}</i>${s.ime}<kbd></kbd></button>`)
      .join('') + (kratko ? `<button type="button" class="izbKut izbSve" data-izb="sve"><i>➕</i>Pokaži sve</button>` : '');
    this.el.querySelectorAll('.izbKut[data-kod]').forEach((b) => (b.querySelector('kbd').textContent = nazivTipke(b.dataset.kod)));
  }

  // donja traka na računalu (nekad popis tipki): klik radi isto što i tipka
  traka() {
    const el = document.getElementById('helpHint');
    if (!el) return;
    const crtaj = () => {
      el.innerHTML = STAVKE.filter((s) => s.dok).map((s) => `<button type="button" class="dockBtn${s.kasnije ? ' kasnije' : ''}" data-kod="${s.kod}" aria-label="${s.ime}">${s.ikona}<b></b><span>${s.kratko || s.ime}</span></button>`).join('')
        + '<button type="button" class="dockBtn" data-sve aria-label="Izbornik">☰<span>Ostalo</span></button>';
      el.querySelectorAll('[data-kod]').forEach((b) => (b.querySelector('b').textContent = nazivTipke(b.dataset.kod)));
    };
    crtaj();
    // igrač je možda promijenio tipke u postavkama
    el.addEventListener('pointerenter', () => {
      if ([...el.querySelectorAll('[data-kod]')].some((b) => b.querySelector('b').textContent !== nazivTipke(b.dataset.kod))) crtaj();
    });
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      const b = e.target.closest('.dockBtn');
      if (!b) return;
      b.blur(); // inače bi razmaknica (skok) opet pritisnula gumb
      if ('sve' in b.dataset) this.otvori();
      else this.pokreni(b.dataset.kod);
    });
  }
}
