// Platforma: postavke, cijeli zaslon, gamepad (i Steam Deck), dodirne kontrole
// za mobitel i tablet te instalacija igre iz preglednika (PWA).
// Sve tipke idu kroz iste događaje kao tipkovnica, pa dijalozi i prozori rade jednako.

import { UlogeGumba } from './uloge-gumba.js';
import { izborHtml } from './izborjezika.js';
import { postaviSlanje, saljeSe } from './greske.js';
import { HudSettings } from './hud.js';
import { Ukrasi } from './ukrasi.js';
import { tipke, RADNJE } from './tipke.js';
import { PadProzor } from './padprozor.js';
import { krivulja } from './kretanje.js';
import { KVALITETE, nazivGrafike, predloziKvalitetu } from './uredaj.js';
import { Izbornik } from './izbornik.js';
import { TipkeHud } from './tipke-hud.js';
import { citac } from './citanje.js';
import { Automatika, koraciKvalitete } from './automatika.js';
import { izAplikacije, nacin, uputeHtml } from './instalacija.js';

const LS_KEY = 'bs_settings';
const LS_IKONA = 'bs_ikona'; // igra je na ovom uređaju već instalirana, gumb više ne treba
const RAZINA_OPC = [[0, 'Isklj.'], [1, 'Tiho'], [2, 'Srednje'], [3, 'Glasno']];
// „Čitaj mi”: što piše uz postavku kad uređaj ne može čitati hrvatski
const BEZ_GLASA = {
  mreza: 'Ovaj preglednik hrvatski čita samo preko interneta, a igra tekst nikamo ne šalje. Probaj na mobitelu ili u drugom pregledniku.',
  nema: 'Ovaj uređaj nema hrvatski glas. Neka ga netko odrastao doda u postavkama uređaja, pod „pretvaranje teksta u govor” (Android) ili „sadržaj za čitanje” (iPhone), pa ponovno otvori igru.',
};
const isCoarse = () => window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// „fullscreen” vrijedi i kad igrač samo pritisne ⛶ u pregledniku, a to nije instalirana igra
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (!document.fullscreenElement && window.matchMedia?.('(display-mode: fullscreen)').matches) || navigator.standalone === true;

function press(code, key = '') {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, key: key || code, bubbles: true }));
}
function release(code, key = '') {
  window.dispatchEvent(new KeyboardEvent('keyup', { code, key: key || code, bubbles: true }));
}
function tap(code, key) {
  press(code, key);
  setTimeout(() => release(code, key), 60);
}

// Gamepad (standardni raspored: Xbox, PlayStation, Steam Deck)
const PAD_BUTTONS = {
  0: { code: 'Space', key: ' ', hold: true, label: 'A: skok / dalje' },
  1: { code: 'KeyB', key: 'b', label: 'B: laj / zatvori, drži B + palica: pokreti' },
  2: { code: 'KeyE', key: 'e', label: 'X: razgovor, kopanje' },
  3: { code: 'KeyF', key: 'f', label: 'Y: njuškaj' },
  4: { code: 'KeyR', key: 'r', label: 'LB: sljedeći quest' },
  6: { code: 'KeyG', key: 'g', label: 'LT: izrada i gradnja (Divljina)' },
  8: { code: 'KeyM', key: 'm', label: 'View/Select: karta' },
  9: { code: 'KeyO', key: 'o', label: 'Menu/Start: postavke' },
  11: { code: 'KeyX', key: 'x', label: 'R3: napredak i nagrade (u gradnji: sruši dio)' },
  12: { code: 'KeyQ', key: 'q', label: '▲ dnevnik' },
  13: { code: 'KeyI', key: 'i', label: '▼ torba' },
  14: { code: 'KeyK', key: 'k', label: '◀ vještine' },
  15: { code: 'KeyC', key: 'c', label: '▶ lik psa' },
};

export class Platform {
  constructor({ renderer, ui, slika = null, ultra = null, skyRig = null }) {
    this.renderer = renderer;
    this.slika = slika;
    this.ultra = ultra;
    this.skyRig = skyRig;
    this.slojSlike = false;
    citac.naPromjenu(() => this.renderSettings()); // glasovi se učitaju malo poslije igre
    this.brzina = { n: 0, od: 0, zadnje: 0, rad: 0, kraj: null }; // mjerenje slika u sekundi
    this.ui = ui;
    this.game = null;
    this.settings = { gfx: isCoarse() ? 'medium' : 'high', touch: 'auto', sens: 1, invertY: false, prati: 'auto', gumbi: 1, ruka: 'desna', vibra: true, gfxAuto: true, ostrina: 1, doba: 'mijenja', ...this.load() };
    this.grafika = nazivGrafike(renderer.getContext());
    this.predlog = predloziKvalitetu({ grafika: this.grafika, dodir: isCoarse(), memorija: navigator.deviceMemory });
    this.automatika = new Automatika(koraciKvalitete(this.settings.gfx, window.devicePixelRatio || 1));
    this.installEvt = null;
    this.padProzor = new PadProzor();
    this.pad = { index: null, prev: [], sprint: false, toast: false, gas: 0 };
    this.touch = { stick: null, look: null, active: false };

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.installEvt = e;
      this.zapamtiIkonu(false); // preglednik nudi instalaciju samo dok igra nije instalirana
      this.osvjeziUpute();
    });
    window.addEventListener('appinstalled', () => {
      this.installEvt = null;
      this.zapamtiIkonu(true);
      this.ui.closeModal('instalModal');
      this.ui.toast({ icon: '📲', title: 'Igra je instalirana', text: 'Pokreni je iz ikone Brodske šape.' });
    });
    window.addEventListener('gamepadconnected', (e) => {
      this.pad.index = e.gamepad.index;
      this.game?.ui.toast({ icon: '🎮', title: 'Kontroler spojen', text: 'Lijeva palica: hodanje · desna: kamera · A skok · X razgovor · Y njuh · B laj.' });
      this.renderSettings();
    });
    window.addEventListener('gamepaddisconnected', () => {
      this.pad.index = null;
      this.cimeIgra(false);
      if (this.game) this.game.analog = null;
      this.renderSettings();
    });
    // uz spojen kontroler, tko se vrati tipkovnici opet vidi tipke (press() ispod nije isTrusted)
    window.addEventListener('keydown', (e) => { if (e.isTrusted) this.cimeIgra(false); }, true);
    document.addEventListener('fullscreenchange', () => this.refreshFullscreenButtons());

    // service worker za instalaciju (i rad bez interneta za već učitane dijelove)
    if ('serviceWorker' in navigator && location.protocol !== 'file:' && !/^\d+\.\d+\.\d+\.\d+$/.test(location.hostname)) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    this.hud = new HudSettings(ui);
    this.buildTouchUI();
    this.buildHudButtons();
    this.bindLobbyButtons();
    this.applyTouchVisibility();
    this.applyGfx();
  }

  load() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    } catch {
      return {};
    }
  }

  save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.settings));
    } catch {
      /* privatni način */
    }
  }

  attach(game) {
    this.game = game;
    game.platform = this;
    this.applyGfx();
    this.applyTouchVisibility();
    this.ponudiUltru();
  }

  // jače računalo: jednom javi da postoji ljepša slika (sami je ne palimo)
  ponudiUltru() {
    if (this.predlog !== 'ultra' || this.settings.gfx === 'ultra' || this.settings.ultraPonuda) return;
    this.settings.ultraPonuda = true;
    this.save();
    setTimeout(() => this.game?.ui.toast({ icon: '✨', title: 'Tvoje računalo može više', text: `Otvori postavke (${tipke.naziv('KeyO')}) i za kvalitetu slike odaberi Ultra.`, ms: 9000 }), 12000);
  }

  savjetGrafike() {
    const ime = KVALITETE.find((k) => k[0] === this.predlog)?.[1];
    if (this.settings.gfx === 'ultra' && this.gfx && this.gfx !== 'ultra') return '⚠️ Ultra je ovdje presporo radila, pa je slika sada niža. Klikni Ultra za novi pokušaj.';
    return `⭐ Prijedlog za ovaj uređaj: <b>${ime}</b>${this.grafika ? ` (${escapeHtml(this.grafika.slice(0, 40))})` : ''}`;
  }

  detach() {
    if (this.game) this.game.analog = null;
    this.game = null;
    this.applyTouchVisibility();
  }

  // ------------------------------------------------------------ grafika
  applyGfx() {
    const k = this.settings.gfxAuto ? this.automatika.korak : koraciKvalitete(this.settings.gfx, window.devicePixelRatio || 1)[0];
    const g = k.gfx;
    const pr = k.ostrina * (this.settings.ostrina || 1);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    // sloj slike (blještanje, meke sjene u kutovima) samo na visokoj grafici
    this.slojSlike = (g === 'high' || g === 'ultra') && !!this.slika;
    this.ultra?.postavi(this.slojSlike ? (g === 'ultra' ? 2 : 1) : 0);
    if (this.slika) {
      this.slika.ultra = !!this.ultra?.radi;
      this.slika.ao = !k.bezAo;
      if (!this.slojSlike) this.slika.oslobodi();
    }
    // stvarna razina (automatika ili uređaj je mogu spustiti ispod odabrane)
    this.gfx = g === 'ultra' && !this.ultra?.radi ? 'high' : g;
    if (this.ultra) this.ultra.kvaliteta = this.gfx;
    const game = this.game;
    const rig = this.skyRig || game?.skyRig;
    if (rig && rig.nacin !== this.settings.doba) {
      rig.nacin = this.settings.doba;
      rig.osvjezi?.(true);
    }
    const sun = rig?.sun;
    if (sun) {
      const size = this.gfx === 'ultra' ? 4096 : g === 'high' ? 2048 : 1024;
      sun.castShadow = g !== 'low';
      if (sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
    }
    game?.ambient?.setQuality?.(this.gfx);
    game?.oborine?.setQuality?.(this.gfx);
    game?.ambient?.setEnabled?.(g !== 'low');
  }

  // Dok traje zastor putovanja, grafika već prevodi materijale novog kraja, da prva slika ne zastane.
  pripremiKraj(svijet) {
    if (!svijet?.root || !this.game) return;
    const { scene, camera } = this.game;
    this.renderer.compile(svijet.root, camera, scene);
  }

  // Svake 2,5 s izmjeri koliko igra teče glatko; što s tim, odlučuje automatika.js.
  // rad = koliko je milisekundi procesor potrošio na ovu sliku
  mjeriBrzinu(now, rad = 0) {
    const B = this.brzina;
    if (!this.settings.gfxAuto || !this.game || document.hidden) {
      B.od = 0;
      return;
    }
    if (B.kraj !== this.game.region) {
      // novi kraj: prve sekunde se učitava, pa se ne mjere
      B.kraj = this.game.region;
      B.cekaj = now + 4000;
      this.automatika.noviKraj();
    }
    if (now < B.cekaj || !B.od || now - B.zadnje > 400) {
      // početak mjerenja ili stanka (druga kartica, učitavanje)
      B.od = B.zadnje = now;
      B.n = B.rad = 0;
      return;
    }
    B.zadnje = now;
    B.n++;
    B.rad += rad;
    const trajalo = now - B.od;
    if (trajalo < 2500) return;
    B.fps = (B.n * 1000) / trajalo;
    B.udio = B.rad / trajalo;
    B.od = now;
    B.n = B.rad = 0;
    if (this.automatika.mjera(B.fps, B.udio)) this.applyGfx();
    // javi tek kad je sigurno da je niža slika pomogla i da ostaje
    if (this.settings.gfx === 'ultra' && this.gfx !== 'ultra' && !this.automatika.proba && !B.javljeno) {
      B.javljeno = true;
      this.game.ui.toast({ icon: '🌿', title: 'Slika je sada na Visokoj', text: 'Ultra je na ovom uređaju zapinjala.' });
    }
  }

  // ------------------------------------------------------------ cijeli zaslon
  get fullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  async toggleFullscreen() {
    try {
      if (this.fullscreen) {
        await (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
      } else {
        const el = document.documentElement;
        await (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el, { navigationUI: 'hide' });
        if (isCoarse()) screen.orientation?.lock?.('landscape').catch(() => {});
      }
    } catch {
      this.game?.ui.toast({ icon: '⛶', title: 'Cijeli zaslon nije dostupan', text: isIOS() ? 'Na iPhoneu instaliraj igru: Podijeli → Dodaj na početni zaslon.' : 'Pritisni F11 na tipkovnici.' });
    }
    this.refreshFullscreenButtons();
  }

  refreshFullscreenButtons() {
    document.querySelectorAll('[data-fs]').forEach((b) => {
      b.textContent = this.fullscreen ? '🗗' : '⛶';
      b.title = this.fullscreen ? 'Izađi iz cijelog zaslona' : 'Cijeli zaslon';
    });
    this.renderSettings();
  }

  // ------------------------------------------------------------ instalacija (PWA)
  /** Na početnom ekranu gumb stoji dok igrač nema ikonu; u postavkama uvijek, osim u instaliranoj igri. */
  get imaIkonu() {
    try {
      return localStorage.getItem(LS_IKONA) === '1';
    } catch {
      return false;
    }
  }

  zapamtiIkonu(ima) {
    try {
      if (ima) localStorage.setItem(LS_IKONA, '1');
      else localStorage.removeItem(LS_IKONA);
    } catch {
      /* privatni način */
    }
    this.refreshInstallButtons();
  }

  async install() {
    const e = this.installEvt;
    if (!e) return this.otvoriUpute();
    this.installEvt = null; // isti poziv preglednik prihvaća samo jednom
    try {
      await e.prompt();
      await e.userChoice;
    } catch {
      this.otvoriUpute(); // preglednik je odbio pokazati svoj prozor
    }
  }

  otvoriUpute() {
    if (this.game) this.ui.closeAllModals();
    this.ui.showModal('instalModal');
    this.osvjeziUpute();
  }

  osvjeziUpute() {
    const modal = document.getElementById('instalModal');
    if (!modal || modal.classList.contains('hidden')) return;
    const put = nacin({ ua: navigator.userAgent, platforma: navigator.platform, dodira: navigator.maxTouchPoints });
    const body = document.getElementById('instalBody');
    body.innerHTML = uputeHtml(put, { jednim: !!this.installEvt, izlaz: izAplikacije(put, location.href) });
    const na = (sto, f) => body.querySelector(`[data-ins="${sto}"]`)?.addEventListener('click', f);
    na('odmah', () => {
      this.ui.closeModal('instalModal');
      this.install();
    });
    na('imam', () => {
      this.ui.closeModal('instalModal');
      this.zapamtiIkonu(true);
    });
    na('kopiraj', async (e) => {
      const adresa = location.origin + location.pathname;
      const b = e.currentTarget;
      try {
        await navigator.clipboard.writeText(adresa);
        b.textContent = '✓ Adresa je kopirana';
      } catch {
        b.textContent = adresa;
      }
    });
  }

  refreshInstallButtons() {
    document.querySelectorAll('[data-install]').forEach((b) => b.classList.toggle('hidden', isStandalone() || this.imaIkonu));
    this.renderSettings();
  }

  bindLobbyButtons() {
    const row = document.createElement('div');
    row.className = 'lobbyTools';
    row.innerHTML = `${izborHtml()}<button type="button" class="ghostBtn" data-fs>⛶</button>
      <button type="button" class="ghostBtn insGumb hidden" data-install><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v9M8 9.500l4 4 4-4M4 16v4h16v-4"/></svg><span>Instaliraj igru</span></button>
      <button type="button" class="ghostBtn" data-report title="Prijavi bug ili pošalji ideju">🐞 Bug ili ideja</button>`;
    document.getElementById('lobby')?.appendChild(row);
    row.querySelector('[data-fs]').addEventListener('click', () => this.toggleFullscreen());
    row.querySelector('[data-install]').addEventListener('click', () => this.install());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && !this.game) this.ui.closeModal('instalModal');
    });
    row.querySelector('[data-report]').addEventListener('click', () => this.report?.open());
    this.refreshInstallButtons();
    this.refreshFullscreenButtons();
  }

  buildHudButtons() {
    this.izbornik = new Izbornik({ ui: this.ui, tap, platform: this });
    this.tipkeHud = new TipkeHud({ platform: this, press, release, tap });
    const cur = document.getElementById('currency');
    if (!cur) return;
    const wrap = document.createElement('div');
    wrap.className = 'hudBtns';
    wrap.innerHTML = `<button type="button" class="hudBtn" data-bug title="Prijavi grešku ili pošalji ideju (F2)">🐞</button>
      <button type="button" class="hudBtn" data-settings title="Postavke (O)">⚙️</button>
      <button type="button" class="hudBtn hudSve" title="Izbornik">☰</button>`;
    cur.appendChild(wrap);
    wrap.querySelector('[data-bug]').addEventListener('click', () => this.report?.open());
    wrap.querySelector('[data-settings]').addEventListener('click', () => this.openSettings());
    wrap.querySelector('.hudSve').addEventListener('click', (e) => {
      e.currentTarget.blur();
      this.izbornik.otvori();
    });
  }

  // ------------------------------------------------------------ postavke
  openSettings(force = false) {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    if (!force && !modal.classList.contains('hidden')) {
      this.ui.closeModal('settingsModal');
      return;
    }
    this.ui.closeAllModals();
    this.renderSettings(true);
    this.ui.showModal('settingsModal');
  }

  renderSettings(force = false) {
    const body = document.getElementById('settingsBody');
    const modal = document.getElementById('settingsModal');
    if (!body || (!force && modal?.classList.contains('hidden'))) return;
    const s = this.settings;
    const au = this.game?.audio;
    const muted = au?.muted;
    const seg = (name, val, opts) =>
      `<div class="seg">${opts.map(([v, label]) => `<button type="button" class="${String(val) === String(v) ? 'on' : ''}" data-set="${name}" data-val="${v}">${label}</button>`).join('')}</div>`;
    const padName = this.pad.index != null ? navigator.getGamepads?.()[this.pad.index]?.id || 'spojen' : null;
    body.innerHTML = `
      <div class="setRow"><div><b>🌐 Jezik · Language</b><small>Igra se ponovno otvori na odabranom jeziku. Napredak ostaje.</small></div>${izborHtml()}</div>
      <div class="setRow"><div><b>🔊 Zvuk</b><small>Tipka U uključuje i isključuje zvuk.</small></div>${seg('mute', muted ? 1 : 0, [[0, 'Uključen'], [1, 'Isključen']])}</div>
      <div class="setRow"><div><b>🎵 Glazba</b><small>Svaka regija ima svoju melodiju; u izazovima svira kolo.</small></div>${seg('glazba', au?.razina.glazba ?? 2, RAZINA_OPC)}</div>
      <div class="setRow"><div><b>🌳 Zvukovi svijeta</b><small>Ptice, voda, koraci, životinje i govor likova.</small></div>${seg('svijet', au?.razina.svijet ?? 3, RAZINA_OPC)}</div>
      <div class="setRow"><div><b>🔊 Čitaj mi razgovore</b><small>${BEZ_GLASA[citac.stanje] || 'Hrvatski glas uređaja sam pročita što lik kaže. Za jedan razgovor ili quest dovoljan je gumb „Čitaj mi”.'}</small></div>${citac.ima ? seg('govor', au?.govor || 'mrmljanje', [['mrmljanje', 'Ne'], ['citaj', 'Da']]) : '<span class="padState">nema glasa</span>'}</div>
      <div class="setRow"><div><b>⛶ Cijeli zaslon</b><small>Igra preko cijelog ekrana, bez trake preglednika.</small></div><button type="button" class="ghostBtn" data-act="fs">${this.fullscreen ? 'Izađi' : 'Uključi'}</button></div>
      <div class="setRow setGfx"><div><b>🌿 Kvaliteta slike</b><small>${KVALITETE.find((k) => k[0] === s.gfx)?.[2] || ''}<br>${this.savjetGrafike()}</small></div>${seg('gfx', s.gfx, KVALITETE.map(([k, ime]) => [k, k === this.predlog ? `${ime} ⭐` : ime]))}</div>
      <div class="setRow"><div><b>🔍 Oštrina slike</b><small>Manja oštrina ubrzava igru, a izgled ostaje isti. Pomaže na velikim i 4K zaslonima.</small></div>${seg('ostrina', s.ostrina, [[0.65, 'Manja'], [0.82, 'Srednja'], [1, 'Puna']])}</div>
      <div class="setRow"><div><b>⚡ Automatska brzina</b><small>Ako igra zapinje, grafika se sama malo smanji.</small></div>${seg('gfxAuto', s.gfxAuto ? 1 : 0, [[1, 'Da'], [0, 'Ne']])}</div>
      <div class="setRow"><div><b>🌗 Doba dana</b><small>Dan, zalazak i noć se izmjenjuju ili je uvijek dan. U Divljini noć uvijek dolazi.</small></div>${seg('doba', s.doba, [['mijenja', 'Mijenja se'], ['dan', 'Uvijek dan']])}</div>
      <div class="setRow"><div><b>👆 Dodirne kontrole</b><small>Palica i gumbi na ekranu za mobitel i tablet.</small></div>${seg('touch', s.touch, [['auto', 'Auto'], ['on', 'Uvijek'], ['off', 'Nikad']])}</div>
      ${this.touchEnabled() ? `<div class="setRow"><div><b>🔘 Veličina gumba</b><small>Skok, radnja, njuh, laj i trk na ekranu.</small></div>${seg('gumbi', s.gumbi, [[0.85, 'Mali'], [1, 'Srednji'], [1.2, 'Veliki']])}</div>
      <div class="setRow"><div><b>✋ Palica za hodanje</b><small>Za ljevoruke: palica desno, a gumbi lijevo.</small></div>${seg('ruka', s.ruka, [['desna', 'Lijevo'], ['lijeva', 'Desno']])}</div>
      <div class="setRow"><div><b>📳 Vibracija</b><small>Kratko zavibrira kad dodirneš gumb.</small></div>${seg('vibra', s.vibra ? 1 : 0, [[1, 'Da'], [0, 'Ne']])}</div>` : ''}
      <div class="setRow"><div><b>🐕 Kamera prati psa</b><small>Dok hodaš palicom, kamera sama dođe iza psa.</small></div>${seg('prati', s.prati, [['auto', 'Da'], ['ne', 'Ne']])}</div>
      <div class="setRow"><div><b>🎥 Osjetljivost kamere</b><small>Za miš, palicu i dodir.</small></div>${seg('sens', s.sens, [[0.6, 'Sporo'], [1, 'Normalno'], [1.5, 'Brzo']])}</div>
      <div class="setRow"><div><b>↕️ Okreni kameru gore-dolje</b><small>Za one koji su navikli na avione.</small></div>${seg('invertY', s.invertY ? 1 : 0, [[0, 'Ne'], [1, 'Da']])}</div>
      <div class="setRow"><div><b>🎮 Kontroler</b><small>${padName ? `Spojen: ${escapeHtml(padName.slice(0, 48))}` : 'Spoji Xbox/PlayStation kontroler ili igraj na Steam Decku i pritisni bilo koju tipku.'}</small></div><span class="padState ${padName ? 'on' : ''}">${padName ? 'spojen' : 'nije spojen'}</span></div>
      ${padName ? `<div class="padMap">${Object.values(PAD_BUTTONS).map((b) => `<span>${b.label}</span>`).join('')}<span>RB: ljubimac · drži RB + A/B/X/Y: moći 1–4, RB + LB: velika moć</span><span>Lijeva palica: hod · RT: trk · L3: hod → trk → šuljanje</span><span>Desna palica: kamera · uz RB: zum</span><span>U prozorima: križić bira, A potvrdi, B zatvori</span></div>` : ''}
      <div class="setRow ${isStandalone() ? 'hidden' : ''}"><div><b>📲 Instaliraj igru</b><small>Ikona na računalu, mobitelu ili tabletu; igra se otvara preko cijelog ekrana.</small></div><button type="button" class="ghostBtn" data-act="install">Instaliraj</button></div>
      <div class="setRow"><div><b>🐞 Bug ili ideja?</b><small>Pošalji prijavu, prijedlog ili ideju za novi svijet. Tipka F2 radi bilo gdje.</small></div><button type="button" class="ghostBtn" data-act="report">Pošalji</button></div>
      <div class="setRow"><div><b>📡 Greške šalji autoru</b><small>Kad nešto pukne, igra sama javi što je puklo, bez imena i osobnih podataka.</small></div>${seg('greske', saljeSe() ? 1 : 0, [[1, 'Da'], [0, 'Ne']])}</div>
      ${this.game?.ukrasi?.ponuda?.ukljuceno ? `<div class="setRow"><div><b>💛 Kartica „Podrži igru”</b><small>U prozoru Ukrasi. Za odrasle koji žele pomoći platiti održavanje igre.</small></div>${seg('podrska', Ukrasi.sakriveno ? 0 : 1, [[1, 'Prikaži'], [0, 'Sakrij']])}</div>` : ''}
      ${this.game ? '<div class="setRow"><div><b>🆘 Pas je zapeo?</b><small>Vrati psa na ulaz u ovaj kraj. Ništa ne gubiš.</small></div><button type="button" class="ghostBtn" data-act="izvuci">Izvuci psa</button></div>' : ''}
      ${this.game ? '<div class="setRow"><div><b>🚪 Početni ekran</b><small>Drugi pas, drugi server ili račun. Napredak se sam spremi.</small></div><button type="button" class="ghostBtn" data-act="pocetna">Izađi iz igre</button></div>' : ''}
      ${this.touchEnabled() ? '' : this.tipkeHtml()}
      ${this.hud.settingsHtml()}`;
    this.bindTipke(body);
    this.hud.bindSettings(body, () => this.renderSettings(true));
    body.querySelectorAll('[data-set]').forEach((b) =>
      b.addEventListener('click', () => {
        const name = b.dataset.set;
        const raw = b.dataset.val;
        if (name === 'mute') {
          const want = raw === '1';
          if (this.game && this.game.audio.muted !== want) this.game.audio.toggleMute();
        } else if (name === 'glazba' || name === 'svijet') {
          this.game?.audio.setRazina(name, Number(raw));
          this.game?.audio.ensure();
        } else if (name === 'govor') {
          this.game?.audio.setGovor(raw);
          if (raw === 'citaj') citac.citaj('Od sada ti čitam razgovore.');
        } else if (name === 'greske') {
          postaviSlanje(raw === '1');
          this.renderSettings(true);
          return;
        } else if (name === 'podrska') {
          Ukrasi.sakrij(raw === '0');
          this.renderSettings(true);
          return;
        } else if (name === 'sens' || name === 'gumbi' || name === 'ostrina') this.settings[name] = Number(raw);
        else if (name === 'vibra') this.settings.vibra = raw === '1';
        else if (name === 'invertY') this.settings.invertY = raw === '1';
        else if (name === 'gfxAuto') this.settings.gfxAuto = raw === '1';
        else if (name === 'gfx') {
          // igrač je sam birao: automatika kreće ispočetka
          this.settings.gfx = raw;
          this.automatika.postavi(koraciKvalitete(raw, window.devicePixelRatio || 1));
          this.brzina.javljeno = false;
        }
        else this.settings[name] = raw;
        this.save();
        if (name === 'gfx' || name === 'gfxAuto' || name === 'ostrina' || name === 'doba') this.applyGfx();
        if (name === 'touch' || name === 'gumbi' || name === 'ruka') this.applyTouchVisibility();
        this.renderSettings(true);
      }),
    );
    body.querySelector('[data-act="fs"]')?.addEventListener('click', () => this.toggleFullscreen());
    body.querySelector('[data-act="install"]')?.addEventListener('click', () => this.install());
    body.querySelector('[data-act="izvuci"]')?.addEventListener('click', () => {
      const g = this.game;
      if (!g) return;
      const zasto = g.izvuci();
      if (!zasto) this.ui.closeModal('settingsModal');
      g.ui.toast({ icon: '🆘', title: zasto ? 'Sada ne može' : 'Pas je izvučen', text: zasto || 'Opet je na ulazu u ovaj kraj.' });
    });
    body.querySelector('[data-act="pocetna"]')?.addEventListener('click', () => this.naPocetnu?.());
    body.querySelector('[data-act="report"]')?.addEventListener('click', () => this.report?.open());
  }

  // ------------------------------------------------------------ tipke na tipkovnici
  tipkeHtml() {
    const ima = Object.keys(tipke.veze).length;
    return `<div class="setGroup">⌨️ Tipke <small>· klikni radnju pa pritisni novu tipku (Esc odustaje)</small></div>
      <div class="tipkeInfo" id="tipkeInfo"></div>
      <div class="tipkeMreza">${RADNJE.map(([k, ime]) => `<button type="button" data-tipka="${k}" class="${tipke.veze[k] ? 'novo' : ''}"><span>${ime}</span><b>${escapeHtml(tipke.naziv(k))}</b></button>`).join('')}</div>
      ${ima ? '<button type="button" class="ghostBtn" data-tipke-vrati>↺ Vrati zadane tipke</button>' : ''}`;
  }

  bindTipke(body) {
    tipke.odustani();
    const info = (t) => {
      const el = document.getElementById('tipkeInfo');
      if (el) el.textContent = t;
    };
    body.querySelectorAll('[data-tipka]').forEach((b) =>
      b.addEventListener('click', () => {
        body.querySelector('.tipkeMreza .ceka')?.classList.remove('ceka');
        b.classList.add('ceka');
        b.blur();
        b.querySelector('b').textContent = '…';
        info('Pritisni tipku koju želiš.');
        tipke.postavi(b.dataset.tipka, (poruka) => (poruka ? info(poruka) : this.renderSettings(true)));
      }),
    );
    body.querySelector('[data-tipke-vrati]')?.addEventListener('click', () => {
      tipke.vrati();
      this.renderSettings(true);
    });
  }

  // ------------------------------------------------------------ dodirne kontrole
  touchEnabled() {
    return this.settings.touch === 'on' || (this.settings.touch === 'auto' && isCoarse());
  }

  applyTouchVisibility() {
    const on = this.touchEnabled() && !!this.game;
    this.touch.active = on;
    document.body.classList.toggle('touchMode', this.touchEnabled());
    this.touchEl?.classList.toggle('hidden', !on);
    if (!on) this.pustiPalicu();
    document.body.classList.toggle('ljevoruk', this.settings.ruka === 'lijeva');
    document.documentElement.style.setProperty('--tb', String(this.settings.gumbi || 1));
  }

  // kamera sama ide za psom: „auto” znači samo dok se hoda palicom (dodir ili kontroler)
  kameraPrati() {
    return this.settings.prati !== 'ne';
  }

  // palac je otišao s ekrana, a preglednik to nije javio (razgovor, druga aplikacija)
  pustiPalicu() {
    const t = this.touch;
    if (!t) return;
    t.stick = null;
    t.look = null;
    t.pinch?.clear();
    t.pinchD = null;
    t.pinchA = null;
    const st = this.touchEl?.querySelector('.tStick');
    st?.classList.remove('on');
    const k = st?.querySelector('.tKnob');
    if (k) k.style.transform = 'translate(0px, 0px)';
    if (this.game) this.game.analog = null;
  }

  buildTouchUI() {
    const el = document.createElement('div');
    el.id = 'touchUI';
    el.className = 'hidden';
    el.innerHTML = `
      <div class="tStickZone"><div class="tStick"><div class="tKnob"></div></div></div>
      <div class="tBtns">
        <button type="button" class="tBtn tJump" data-code="Space" data-hold="1"><i>⤒</i><small>skok</small></button>
        <button type="button" class="tBtn tAct" data-code="KeyE">🐾<small>radnja</small></button>
        <button type="button" class="tBtn tSniff" data-code="KeyF">👃<small>njuh</small></button>
        <button type="button" class="tBtn tBark" data-code="KeyB">📣<small>laj</small></button>
        <button type="button" class="tBtn tPokret" data-pokreti title="Pokreti psa">🎭<small>pokreti</small></button>
        <button type="button" class="tBtn tRun" data-code="ShiftLeft" data-toggle="1"><i>🏃</i><small>trk</small></button>
        <button type="button" class="tBtn tGas" data-code="KeyW" data-hold="1">⏫<small>gas</small></button>
        <button type="button" class="tBtn tKoci" data-code="KeyS" data-hold="1">⏬<small>koči</small></button>
        <button type="button" class="tBtn tSulj" data-code="CapsLock">🐢<small>šuljaj</small></button>
      </div>
      <div class="tMenu">
        <button type="button" data-code="KeyG" title="Divljina: izrada i gradnja" class="tDv">🏗️</button>
        <button type="button" data-code="KeyI" title="Torba">🎒</button>
        <button type="button" data-code="KeyQ" title="Questovi">📜</button>
        <button type="button" data-code="KeyM" title="Karta">🗺️</button>
        <button type="button" data-code="KeyX" title="Napredak i moći" class="tNap">⚡</button>
        <button type="button" data-code="Enter" title="Chat" class="tChat">💬</button>
        <button type="button" data-izbornik title="Izbornik">☰</button>
        <button type="button" data-code="KeyV" title="Vrati sučelje" class="tVrati">👁</button>
      </div>`;
    document.body.appendChild(el);
    this.touchEl = el;

    // kratka vibracija pod prstom (gdje je uređaj ima)
    el.addEventListener('pointerdown', (e) => {
      if (this.settings.vibra && e.target.closest('.tBtn')) navigator.vibrate?.(12);
    });
    // i sam natpis radnje („razgovor · Vesna”) može se dodirnuti
    document.getElementById('interactPrompt')?.addEventListener('pointerdown', (e) => {
      if (!this.touch.active) return;
      e.preventDefault();
      tap('KeyE', 'e');
    });

    // gumbi
    el.querySelectorAll('.tBtn, .tMenu button').forEach((b) => {
      if ('izbornik' in b.dataset) {
        b.addEventListener('click', () => this.izbornik.otvori());
        return;
      }
      if ('pokreti' in b.dataset) {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          this.game?.pokreti?.otvori();
        });
        return;
      }
      const code = b.dataset.code;
      const key = code === 'Space' ? ' ' : code === 'Enter' ? 'Enter' : code.replace('Key', '').toLowerCase();
      if (b.dataset.toggle) {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          // stanje uzmi iz igre, ne iz gumba: nova igra kreće bez trka pa gumb ne smije ostati „upaljen”
          const on = !this.game?.keys.has(code);
          b.classList.toggle('on', on);
          if (on) this.game?.keys.add(code);
          else this.game?.keys.delete(code);
        });
        return;
      }
      if (b.dataset.hold) {
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          b.classList.add('down');
          press(code, key);
        });
        const up = () => {
          b.classList.remove('down');
          release(code, key);
        };
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
        b.addEventListener('pointerleave', up);
        return;
      }
      if (b.closest('.tMenu')) {
        b.addEventListener('click', () => this.izbornik.pokreni(code));
        return;
      }
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.classList.add('down');
        tap(code, key);
        setTimeout(() => b.classList.remove('down'), 140);
      });
    });

    // palica za hodanje
    const zone = el.querySelector('.tStickZone');
    const stick = el.querySelector('.tStick');
    const knob = el.querySelector('.tKnob');
    const R = 52;
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      zone.setPointerCapture(e.pointerId);
      const rect = zone.getBoundingClientRect();
      // palica se pojavi tamo gdje je palac dotaknuo ekran
      const cx = Math.min(Math.max(e.clientX - rect.left, R + 8), rect.width - R - 8);
      const cy = Math.min(Math.max(e.clientY - rect.top, R + 8), rect.height - R - 8);
      stick.style.left = `${cx - R}px`;
      stick.style.top = `${cy - R}px`;
      stick.classList.add('on');
      this.touch.stick = { id: e.pointerId, cx: rect.left + cx, cy: rect.top + cy, rect, el: stick };
      this.moveStick(e, knob, R);
    });
    zone.addEventListener('pointermove', (e) => {
      if (this.touch.stick?.id === e.pointerId) this.moveStick(e, knob, R);
    });
    const endStick = (e) => {
      if (this.touch.stick?.id !== e.pointerId) return;
      this.touch.stick = null;
      knob.style.transform = 'translate(0px, 0px)';
      stick.classList.remove('on');
      if (this.game) this.game.analog = null;
    };
    zone.addEventListener('pointerup', endStick);
    zone.addEventListener('pointercancel', endStick);
    zone.addEventListener('lostpointercapture', endStick);

    // kamera: povuci prstom bilo gdje po sceni
    const canvas = document.getElementById('scene');
    canvas.addEventListener(
      'touchstart',
      (e) => {
        if (this.touch.active) e.preventDefault();
      },
      { passive: false },
    );
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.touch.active || e.pointerType === 'mouse') return;
      this.touch.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.touch.pinch = this.touch.pinch || new Map();
      this.touch.pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.touch.active || !this.game || e.pointerType === 'mouse') return;
      const pm = this.touch.pinch;
      if (pm?.has(e.pointerId)) pm.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // dva prsta: zumiranje kamere
      if (pm && pm.size >= 2) {
        const [a, b] = [...pm.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        // u gradnji se može odmaknuti puno dalje (zum brži kad si daleko)
        const md = this.game.maxDist?.() ?? 13;
        if (this.touch.pinchD) this.game.dist = Math.min(md, Math.max(4.2, this.game.dist - (d - this.touch.pinchD) * (this.game.dist > 13 ? 0.06 : 0.02)));
        this.touch.pinchD = d;
        // u gradnji dva prsta i okreću pogled (kao na karti)
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        if (this.game.gradnja?.build && this.touch.pinchA != null) {
          let da = ang - this.touch.pinchA;
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          this.game.yaw -= da;
        }
        this.touch.pinchA = ang;
        return;
      }
      const l = this.touch.look;
      if (!l || l.id !== e.pointerId) return;
      // prst vuče obris gradnje: kamera stoji
      if (this.game.gradnja?.vuce === e.pointerId) {
        l.x = e.clientX;
        l.y = e.clientY;
        return;
      }
      const dx = e.clientX - l.x;
      const dy = e.clientY - l.y;
      l.x = e.clientX;
      l.y = e.clientY;
      const s = this.settings.sens;
      this.game.gledaoAt = this.game.time;
      this.game.yaw -= dx * 0.0062 * s;
      this.game.pitch = Math.min(this.game.maxPitch?.() ?? 0.95, Math.max(-0.06, this.game.pitch + dy * 0.0048 * s * (this.settings.invertY ? -1 : 1)));
    });
    const endLook = (e) => {
      this.touch.pinch?.delete(e.pointerId);
      if ((this.touch.pinch?.size || 0) < 2) {
        this.touch.pinchD = null;
        this.touch.pinchA = null;
      }
      if (this.touch.look?.id === e.pointerId) this.touch.look = null;
    };
    canvas.addEventListener('pointerup', endLook);
    canvas.addEventListener('pointercancel', endLook);
  }

  moveStick(e, knob, R) {
    const st = this.touch.stick;
    let dx = e.clientX - st.cx;
    let dy = e.clientY - st.cy;
    let d = Math.hypot(dx, dy);
    // palac je otišao daleko: palica klizi za njim, pa se smjer promijeni odmah, bez vraćanja prsta
    const visak = d - R * 1.3;
    if (visak > 0) {
      const r = st.rect;
      st.cx = Math.min(Math.max(st.cx + (dx / d) * visak, r.left + R + 8), r.right - R - 8);
      st.cy = Math.min(Math.max(st.cy + (dy / d) * visak, r.top + R + 8), r.bottom - R - 8);
      st.el.style.left = `${st.cx - r.left - R}px`;
      st.el.style.top = `${st.cy - r.top - R}px`;
      dx = e.clientX - st.cx;
      dy = e.clientY - st.cy;
      d = Math.hypot(dx, dy);
    }
    if (d > R) {
      dx = (dx / d) * R;
      dy = (dy / d) * R;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (this.game) {
      const m = Math.min(1, d / R);
      // trk samo gumbom 🏃 (ili Shift): palica do kraja je i dalje hod, inače se hod i trk ne razlikuju
      this.game.analog = m < 0.15 ? null : { x: dx / R, z: -dy / R, run: false };
    }
  }

  // ------------------------------------------------------------ gamepad
  /** Tekstovi i pločice pišu gumbe onoga čime se zadnje igralo. */
  cimeIgra(pad) {
    if (this.pad.tipke === !pad) return;
    this.pad.tipke = !pad;
    document.body.classList.toggle('padMode', pad);
    this.game?.updateHud?.(true);
  }
  update(dt) {
    const game = this.game;
    if (game) (this.uloge ||= new UlogeGumba()).update(game); // što sada rade skok i trk
    // gumb 🏃 uvijek pokazuje stvarno stanje trka
    if (game && this.touchEl) {
      const rb = this._runBtn || (this._runBtn = this.touchEl.querySelector('.tRun'));
      if (rb) rb.classList.toggle('on', game.keys.has('ShiftLeft'));
      const sb = this._suljBtn || (this._suljBtn = this.touchEl.querySelector('.tSulj'));
      if (sb) sb.classList.toggle('on', !!game.suljanje);
    }
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    let pad = this.pad.index != null ? pads[this.pad.index] : null;
    if (!pad) {
      for (const p of pads) if (p && p.connected) pad = p;
      if (!pad) return;
      this.pad.index = pad.index;
    }
    const dz = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
    const lx = dz(pad.axes[0] || 0);
    const ly = dz(pad.axes[1] || 0);
    const rx = dz(pad.axes[2] || 0);
    const ry = dz(pad.axes[3] || 0);
    const b = (i) => !!pad.buttons[i]?.pressed;
    const rt = (pad.buttons[7]?.value || 0) > 0.4;
    const m = Math.hypot(lx, ly);
    if (lx || ly || rx || ry || pad.buttons.some((x) => x.pressed)) {
      this.pad.kad = performance.now(); // vlak.js: čime se zadnje igralo
      if (Math.max(m, Math.hypot(rx, ry)) > 0.25 || pad.buttons.some((x) => x.pressed)) this.cimeIgra(true); // palica koja sama malo bježi se ne broji
    }
    // u razgovoru palica i križić biraju odgovor, a na početku je odabran istaknuti
    const odgovori = game?.ui.dialogueOpen && game.ui.dlg?.optionsShown ? game.ui.el.dlgActions : null;
    if (odgovori && !this.pad.tipke && this.odgovor !== odgovori.firstChild) {
      this.padProzor.zatvori();
      this.padProzor.root = odgovori;
      this.padProzor.pomakni(odgovori, 0, 1);
    }
    this.odgovor = this.pad.tipke ? null : odgovori?.firstChild;
    const prozor = odgovori || (game?.ui.dialogueOpen || game?.ui.chatOpen ? null : this.padProzor.korijen());
    if (prozor) {
      if (game?.analog?.pad) game.analog = null;
      const prerano = odgovori && performance.now() - game.ui.dlg.optionsAt < (game.ui.dlg.odluka ? 900 : 300); // isti A je maloprije ubrzao rečenicu
      this.padProzor.update(prozor, { gumb: (i) => b(i) && !(prerano && i === 0), prije: (i) => !!this.pad.prev[i], lx, ly, ry, dt });
      if (b(1) && !this.pad.prev[1]) press('Escape', 'Escape');
      if (b(9) && !this.pad.prev[9] && game && !odgovori) press('KeyO', 'o');
      // gumb pritisnut prije otvaranja prozora ne smije ostati „držan”
      for (const [i, map] of Object.entries(PAD_BUTTONS)) if (!b(Number(i)) && this.pad.prev[i]) release(map.code, map.key);
      this.pad.prev = pad.buttons.map((x) => x.pressed);
      return;
    }
    this.padProzor.zatvori();
    if (!game) {
      this.pad.prev = pad.buttons.map((x) => x.pressed);
      return;
    }
    // u prozorima i dijalogu palica ne pomiče psa
    const kotac = !!game.pokreti?.otvoren;
    const busy = game.ui.dialogueOpen || game.ui.modalOpen || game.ui.chatOpen || kotac;
    // držan B: bilo koja palica bira pokret na kotačiću
    if (kotac && (lx || ly || rx || ry)) game.pokreti.smjer(rx || ry ? rx : lx, rx || ry ? ry : ly, 0.3);
    // u letu su okidači gas i kočnica, a turbo je L3
    const leti = !!game.letenje?.vozi;
    this.pad.gas = leti && !busy ? (pad.buttons[7]?.value || 0) - (pad.buttons[6]?.value || 0) : 0;
    if (!busy && m > 0) game.analog = { x: lx, z: -ly, run: rt || this.pad.sprint, pad: true };
    else if (game.analog?.pad) game.analog = null;
    if (!busy && (rx || ry)) {
      const s = this.settings.sens;
      // RB + desna palica gore-dolje: zum
      if (b(5) && Math.abs(ry) > Math.abs(rx)) {
        this.pad.combo = true;
        game.dist = Math.min(game.maxDist?.() ?? 13, Math.max(4.2, game.dist + ry * dt * 9));
      } else {
      game.gledaoAt = game.time;
      game.yaw -= krivulja(rx) * dt * 3.2 * s;
      game.pitch = Math.min(game.maxPitch?.() ?? 0.95, Math.max(-0.06, game.pitch + krivulja(ry) * dt * 2.1 * s * (this.settings.invertY ? -1 : 1)));
      }
    }
    // L3 mijenja hod → trk → šuljanje → hod
    if (b(10) && !this.pad.prev[10]) {
      if (leti) this.pad.sprint = !this.pad.sprint;
      else if (game.suljanje) game.toggleSuljanje(false);
      else if (this.pad.sprint) {
        this.pad.sprint = false;
        game.toggleSuljanje(true);
      } else this.pad.sprint = true;
    }
    // RB kratko = ljubimac; držan RB + A/B/X/Y ili LB = moći
    const rb = b(5) && !busy;
    if (rb && !this.pad.prev[5]) this.pad.combo = false;
    const vozi = game.daska?.vozi;
    if (!b(5) && this.pad.prev[5] && !vozi && this.pad.combo === false && !busy) tap('KeyL', 'l');
    // gumbi -> iste tipke kao na tipkovnici
    if (vozi && b(5) !== !!this.pad.prev[5]) game.daska.gumb(5, b(5));
    for (const [i, map] of Object.entries(PAD_BUTTONS)) {
      const now = b(Number(i));
      const was = !!this.pad.prev[i];
      if (leti && Number(i) === 6) continue;
      if (now !== was && !busy && game.izlazIgre?.naGumb(Number(i), now)) continue;
      if (vozi && now !== was && game.daska.gumb(Number(i), now)) continue;
      if (now !== was && !vozi && !busy && game.sportovi?.padGumb(Number(i), now)) continue;
      if (now && !was && rb && Number(i) <= 4) {
        this.pad.combo = true;
        game.moci?.koristi(Number(i));
      } else if (now && !was) {
        // B u prozoru zatvara prozor (kao Esc)
        if (Number(i) === 1 && (game.ui.modalOpen || game.ui.dialogueOpen || game.ui.chatOpen)) press('Escape', 'Escape');
        else if (Number(i) === 0 && game.ui.dialogueOpen) press('KeyE', 'e');
        else press(map.code, map.key);
      } else if (!now && was) {
        if (Number(i) <= 4) game.moci?.pusti(Number(i));
        release(map.code, map.key);
      }
    }
    this.pad.prev = pad.buttons.map((x) => x.pressed);
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
