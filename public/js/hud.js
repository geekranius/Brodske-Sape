// Prilagodba sučelja (HUD): veličina, prozirnost, minimapa (veličina, oblik, zoom), questovi,
// chat, obavijesti, što se uopće vidi i gdje stoji. Sprema se u ovom pregledniku (localStorage).
// Tipka V (ili 👁 na mobitelu) sakrije i vrati cijeli HUD.

const LS_KEY = 'bs_hud';
const isCoarse = () => window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;

// dijelovi koje igrač može povući na drugo mjesto
const MOVABLE = [
  { id: 'questTracker', name: 'Tvoj put' },
  { id: 'minimapWrap', name: 'Minimapa' },
  { id: 'chatWrap', name: 'Chat' },
  { id: 'dogBadge', name: 'Pas i razina' },
  { id: 'tipkeHud', name: 'Tipke psa' },
];

function defaults(touch) {
  return {
    scale: touch ? 0.8 : 1,
    opacity: 1,
    mapShape: 'circle', // circle | square | hidden
    mapSize: 0, // 0 = automatski prema ekranu
    mapZoom: 60, // metara od sredine do ruba
    tracker: touch ? 'auto' : 'full', // full | compact | auto | hidden
    collapsed: false,
    chat: touch ? 'short' : 'full', // full | short | hidden
    toasts: touch ? 'compact' : 'full', // full | compact
    show: { online: true, coins: true, help: true, tipke: true, buffs: true },
    pos: {},
    off: false,
  };
}

const PRESETS = {
  zadano: (touch) => ({ ...defaults(touch), pos: {} }),
  kompaktno: () => ({ scale: 0.8, opacity: 0.9, mapSize: 150, tracker: 'auto', chat: 'short', toasts: 'compact', show: { online: false, coins: true, help: false, tipke: true, buffs: true } }),
  minimalno: () => ({ scale: 0.7, opacity: 0.75, mapSize: 110, tracker: 'compact', chat: 'hidden', toasts: 'compact', show: { online: false, coins: false, help: false, tipke: false, buffs: false } }),
};

export class HudSettings {
  constructor(ui) {
    this.ui = ui;
    this.touch = isCoarse();
    this.hud = document.getElementById('hud');
    this.s = this.load();
    this.flashUntil = 0;
    this.flashTimer = null;
    this.editing = false;
    ui.hud = this;
    this.buildTrackerButtons();
    this.buildEditBar();
    this.apply();
    window.addEventListener('resize', () => this.applyPositions());
  }

  load() {
    const d = defaults(this.touch);
    try {
      const raw = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (raw && typeof raw === 'object') return { ...d, ...raw, show: { ...d.show, ...(raw.show || {}) }, pos: { ...(raw.pos || {}) } };
    } catch {
      /* pokvareno ili privatni način */
    }
    return d;
  }

  save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(this.s));
    } catch {
      /* privatni način */
    }
  }

  set(patch, save = true) {
    Object.assign(this.s, patch);
    if (save) this.save();
    this.apply();
  }

  // ------------------------------------------------------------ primjena
  apply() {
    const s = this.s;
    const h = this.hud;
    if (!h) return;
    const root = document.documentElement.style;
    root.setProperty('--hud-scale', String(s.scale));
    root.setProperty('--hud-op', String(s.opacity));
    if (s.mapSize) root.setProperty('--mm', `${s.mapSize}px`);
    else root.removeProperty('--mm');
    const b = document.body.classList;
    b.toggle('hudOff', !!s.off);
    b.toggle('hudMapSquare', s.mapShape === 'square');
    b.toggle('hudNoMap', s.mapShape === 'hidden');
    for (const m of ['compact', 'auto', 'hidden']) b.toggle(`hudTrk-${m}`, s.tracker === m);
    b.toggle('hudTrkCollapsed', !!s.collapsed && s.tracker !== 'hidden');
    b.toggle('hudChat-short', s.chat === 'short');
    b.toggle('hudChat-hidden', s.chat === 'hidden');
    b.toggle('hudToastsCompact', s.toasts === 'compact');
    b.toggle('hudNoOnline', !s.show.online);
    b.toggle('hudNoCoins', !s.show.coins);
    b.toggle('hudNoHelp', !s.show.help);
    b.toggle('hudNoTipke', !s.show.tipke);
    b.toggle('hudNoBuffs', !s.show.buffs);
    this.ui.hudMap = { shape: s.mapShape === 'square' ? 'square' : 'circle', radius: s.mapZoom };
    const col = document.querySelector('#questTracker [data-trk="collapse"]');
    if (col) {
      col.textContent = s.collapsed ? '▸' : '▾';
      col.title = s.collapsed ? 'Rasklopi' : 'Sklopi';
    }
    this.applyPositions();
    this.ui.refreshTracker?.();
  }

  applyPositions() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    for (const m of MOVABLE) {
      const el = document.getElementById(m.id);
      if (!el) continue;
      const p = this.s.pos[m.id];
      if (!p) {
        for (const k of ['left', 'top', 'right', 'bottom', 'transform', 'position']) el.style[k] = '';
        el.classList.remove('hudMoved');
        continue;
      }
      el.classList.add('hudMoved');
      const r = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(W - Math.min(r.width, W) , p.x * W));
      const y = Math.max(0, Math.min(H - Math.min(r.height, H), p.y * H));
      // pas i razina žive u gornjoj traci: kad se pomaknu, izlaze iz nje
      if (m.id === 'dogBadge') el.style.position = 'fixed';
      // CSS zoom (veličina sučelja) množi i left/top, pa ga ovdje poništavamo
      const z = m.id === 'minimapWrap' ? 1 : this.s.scale || 1;
      el.style.left = `${x / z}px`;
      el.style.top = `${y / z}px`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.transform = 'none';
    }
  }

  toggleAll() {
    this.set({ off: !this.s.off });
    this.ui.toast?.({ icon: '👁️', title: this.s.off ? 'Sučelje sakriveno' : 'Sučelje vraćeno', text: this.s.off ? (this.touch ? 'Dodirni 👁 gore desno da ga vratiš.' : 'Pritisni V da ga vratiš.') : '' , ms: 2600 });
  }

  // ------------------------------------------------------------ Tvoj put (quest tracker)
  buildTrackerButtons() {
    const title = document.querySelector('#questTracker .panelTitle');
    if (!title || title.querySelector('.trkBtns')) return;
    title.classList.add('trackHead');
    title.innerHTML = `<span>Tvoj put</span><span class="trkBtns"><button type="button" data-trk="sort" title="Redoslijed: najbliži gore ili praćeni gore">📏</button><button type="button" data-trk="collapse" title="Sklopi">▾</button><button type="button" data-trk="hide" title="Sakrij (vraća se u ⚙️ Postavke)">✕</button></span>`;
    title.addEventListener('mousedown', (e) => e.stopPropagation());
    title.addEventListener('click', (e) => {
      const b = e.target.closest('[data-trk]');
      if (b?.dataset.trk === 'hide') {
        this.set({ tracker: 'hidden' });
        this.ui.toast?.({ icon: '📜', title: 'Tvoj put je sakriven', text: 'Questove i dalje vidiš na Q (📜). Vrati ga u ⚙️ Postavke → Sučelje.', ms: 5000 });
        return;
      }
      if (b?.dataset.trk === 'sort') {
        const next = this.ui.trackerSort() === 'dist' ? 'sel' : 'dist';
        this.ui.setTrackerSort(next);
        this.ui.toast?.({ icon: next === 'dist' ? '📏' : '🧭', title: next === 'dist' ? 'Najbliži quest je gore' : 'Praćeni quest je gore', text: next === 'dist' ? 'Questovi u blizini poredani su po udaljenosti.' : 'Ostali questovi su ispod, po udaljenosti.', ms: 3500 });
        return;
      }
      if (b?.dataset.trk === 'collapse' || (!b && this.s.collapsed)) this.set({ collapsed: !this.s.collapsed });
    });
  }

  // koliko stavki tracker pokazuje: sve ili samo praćeni quest
  trackerItems(items) {
    const mode = this.s.tracker;
    const compact = mode === 'compact' || (mode === 'auto' && Date.now() > this.flashUntil);
    if (!compact || !items?.length) return { items, foot: true };
    const sel = items.find((i) => i.selected) || items[0];
    // praćeni quest je u drugom kraju: pokaži i što se može raditi ovdje
    const ovdje = sel.far ? items.find((i) => i !== sel && !i.far) : null;
    return { items: ovdje ? [ovdje, sel] : [sel], foot: false };
  }

  // u načinu Auto tracker se nakratko raširi kad se nešto promijeni (novi korak, novi quest)
  trackerChanged() {
    if (this.s.tracker !== 'auto') return;
    this.flashUntil = Date.now() + 8000;
    clearTimeout(this.flashTimer);
    this.flashTimer = setTimeout(() => this.ui.refreshTracker?.(), 8100);
  }

  // ------------------------------------------------------------ premještanje
  buildEditBar() {
    const bar = document.createElement('div');
    bar.id = 'hudEditBar';
    bar.className = 'hidden';
    bar.innerHTML = `<span>✋ Povuci dijelove sučelja kamo želiš.</span>
      <button type="button" class="miniBtn" data-e="reset">↺ Vrati na mjesto</button>
      <button type="button" class="miniBtn main" data-e="done">✓ Gotovo</button>`;
    document.body.appendChild(bar);
    bar.querySelector('[data-e="done"]').addEventListener('click', () => this.edit(false));
    bar.querySelector('[data-e="reset"]').addEventListener('click', () => {
      this.set({ pos: {} });
    });
    for (const m of MOVABLE) {
      const el = document.getElementById(m.id);
      if (!el) continue;
      el.dataset.hudName = m.name;
      let drag = null;
      el.addEventListener('pointerdown', (e) => {
        if (!this.editing) return;
        e.preventDefault();
        e.stopPropagation();
        const r = el.getBoundingClientRect();
        drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
        el.setPointerCapture?.(e.pointerId);
        el.classList.add('dragging');
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        e.preventDefault();
        this.s.pos[m.id] = { x: (e.clientX - drag.dx) / window.innerWidth, y: (e.clientY - drag.dy) / window.innerHeight };
        this.applyPositions();
      });
      const end = (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        el.classList.remove('dragging');
        this.save();
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      // dok se premješta, klik ne smije pokrenuti igru (kamera, quest)
      el.addEventListener('mousedown', (e) => this.editing && e.stopPropagation());
      el.addEventListener('click', (e) => {
        if (!this.editing) return;
        e.stopPropagation();
        e.preventDefault();
      }, true);
    }
  }

  edit(on) {
    this.editing = on;
    if (on && this.s.off) this.set({ off: false });
    document.body.classList.toggle('hudEdit', on);
    document.getElementById('hudEditBar')?.classList.toggle('hidden', !on);
    if (on) {
      this.ui.closeAllModals?.();
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
  }

  // ------------------------------------------------------------ postavke (⚙️ → Sučelje)
  settingsHtml() {
    const s = this.s;
    const seg = (name, val, opts) =>
      `<div class="seg">${opts.map(([v, label]) => `<button type="button" class="${String(val) === String(v) ? 'on' : ''}" data-hud="${name}" data-val="${v}">${label}</button>`).join('')}</div>`;
    const range = (name, val, min, max, step, unit) =>
      `<div class="hudRange"><input type="range" data-hudr="${name}" min="${min}" max="${max}" step="${step}" value="${val}" /><output>${val}${unit}</output></div>`;
    const chip = (key, label) => `<button type="button" class="hudChip ${s.show[key] ? 'on' : ''}" data-show="${key}">${s.show[key] ? '✓' : '✕'} ${label}</button>`;
    const northUp = !!this.ui.northUp;
    return `
      <div class="setGroup">🧩 Sučelje (HUD) <small>· tipka V ${this.touch ? 'ili 👁 ' : ''}sakriva sve</small></div>
      <div class="setRow"><div><b>⚡ Brzi izbor</b><small>Kompaktno i Minimalno ostavljaju više mjesta za igru, posebno na mobitelu.</small></div>${seg('preset', '', [['zadano', 'Zadano'], ['kompaktno', 'Kompaktno'], ['minimalno', 'Minimalno']])}</div>
      <div class="setRow"><div><b>🔍 Veličina sučelja</b><small>Ploče, gumbi i tekst u igri.</small></div>${range('scale', Math.round(s.scale * 100), 55, 140, 5, '%')}</div>
      <div class="setRow"><div><b>👁️ Prozirnost</b><small>Koliko se kroz ploče vidi svijet.</small></div>${range('opacity', Math.round(s.opacity * 100), 25, 100, 5, '%')}</div>
      <div class="setRow"><div><b>🗺️ Minimapa</b><small>Oblik, ili je sakrij.</small></div>${seg('mapShape', s.mapShape, [['circle', '⚪ Krug'], ['square', '⬜ Kvadrat'], ['hidden', 'Sakrij']])}</div>
      <div class="setRow"><div><b>📏 Veličina minimape</b><small>${s.mapSize ? '' : 'Sada: automatski prema ekranu.'}</small></div><div class="hudRangeWrap">${range('mapSize', s.mapSize || (this.touch ? 112 : 220), 80, 320, 10, ' px')}<button type="button" class="ghostBtn small ${s.mapSize ? '' : 'on'}" data-hud="mapSize" data-val="0">Auto</button></div></div>
      <div class="setRow"><div><b>🔭 Zoom minimape</b><small>Koliko svijeta stane na minimapu.</small></div>${seg('mapZoom', s.mapZoom, [[35, 'Blizu'], [60, 'Srednje'], [100, 'Daleko']])}</div>
      <div class="setRow"><div><b>🧭 Okretanje minimape</b><small>Sa psom, ili uvijek sjever gore.</small></div>${seg('northUp', northUp ? 1 : 0, [[0, 'Sa psom'], [1, 'Sjever gore']])}</div>
      <div class="setRow"><div><b>📜 Tvoj put (questovi)</b><small>Auto pokaže sve kad se nešto promijeni, pa se nakon 8 s skupi na praćeni quest.</small></div>${seg('tracker', s.tracker, [['full', 'Svi'], ['auto', 'Auto'], ['compact', 'Samo praćeni'], ['hidden', 'Sakrij']])}</div>
      <div class="setRow"><div><b>💬 Chat</b><small>Kratki pokazuje zadnje tri poruke.</small></div>${seg('chat', s.chat, [['full', 'Cijeli'], ['short', 'Kratki'], ['hidden', 'Sakrij']])}</div>
      <div class="setRow"><div><b>🔔 Obavijesti</b><small>Male obavijesti zauzimaju manje mjesta.</small></div>${seg('toasts', s.toasts, [['full', 'Normalne'], ['compact', 'Male']])}</div>
      <div class="setRow"><div><b>👀 Što se vidi</b><small>Klikni za uključiti ili isključiti.</small></div><div class="hudChips">${chip('coins', 'Kosti i torba')}${chip('online', 'Igrači online')}${chip('buffs', 'Pojačanja')}${document.body.classList.contains('touchMode') ? '' : chip('tipke', 'Tipke psa')}${chip('help', 'Izbornici na dnu')}</div></div>
      <div class="setRow"><div><b>✋ Raspored</b><small>Povuci Tvoj put, minimapu, chat, tipke ili psa na drugo mjesto.</small></div><div class="hudChips"><button type="button" class="ghostBtn" data-hudact="edit">Premjesti dijelove</button><button type="button" class="ghostBtn" data-hudact="resetpos">Vrati na mjesto</button></div></div>`;
  }

  bindSettings(body, rerender) {
    body.querySelectorAll('[data-hud]').forEach((b) =>
      b.addEventListener('click', () => {
        const name = b.dataset.hud;
        const raw = b.dataset.val;
        if (name === 'preset') {
          const p = PRESETS[raw]?.(this.touch);
          if (p) this.set({ ...p, show: { ...this.s.show, ...(p.show || {}) }, off: false });
        } else if (name === 'northUp') {
          this.ui.setNorthUp?.(raw === '1');
        } else if (name === 'mapSize' || name === 'mapZoom') this.set({ [name]: Number(raw) });
        else this.set({ [name]: raw });
        rerender();
      }),
    );
    body.querySelectorAll('[data-hudr]').forEach((inp) => {
      const name = inp.dataset.hudr;
      const out = inp.parentElement.querySelector('output');
      const unit = name === 'mapSize' ? ' px' : '%';
      const val = () => (name === 'mapSize' ? Number(inp.value) : Number(inp.value) / 100);
      inp.addEventListener('input', () => {
        out.textContent = `${inp.value}${unit}`;
        this.set({ [name]: val() }, false);
      });
      inp.addEventListener('change', () => {
        this.set({ [name]: val() });
        if (name === 'mapSize') rerender();
      });
    });
    body.querySelectorAll('[data-show]').forEach((b) =>
      b.addEventListener('click', () => {
        const k = b.dataset.show;
        this.set({ show: { ...this.s.show, [k]: !this.s.show[k] } });
        rerender();
      }),
    );
    body.querySelector('[data-hudact="edit"]')?.addEventListener('click', () => this.edit(true));
    body.querySelector('[data-hudact="resetpos"]')?.addEventListener('click', () => {
      this.set({ pos: {} });
      rerender();
    });
  }
}
