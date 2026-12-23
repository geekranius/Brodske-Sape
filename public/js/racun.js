// Korisnički račun igrača: prijava, napredak psa na računu i veza sa Šapa po šapa.
// Napredak se sprema na Cloudflare (D1), pa igrač ima svoj napredak na bilo kojem serveru.
// Server igre od igrača dobiva samo kratku potpisanu ulaznicu, nikad token ni lozinku.
import { DOG_IDS, progressSummary } from './hostcore.js';

const KEY = 'bs_racun';
// napredak koji još nije stigao na server (zatvorena kartica, bez interneta); svaki pas svakog računa ima svoju kopiju
const PENDING = 'bs_racun_cekanje';
const kljucKopije = (racun, dogId) => `${PENDING}:${racun}:${dogId}`;
const SAVE_IDLE = 4000;
const SAVE_MAX = 20000;
const SYNC_MS = 120_000;
const FAST_MS = 10_000;

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
}
function store(key, v) {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* privatni način ili puna memorija */
  }
}

/**
 * Je li kopija s uređaja novija od napretka na računu? Sat uređaja zna biti krivo namješten, pa
 * odlučuje račun: kopija vrijedi ako je iz zadnje igre s tim psom ili ako otad nitko nije spremao.
 */
function kopijaVrijedi(p, r) {
  if (!p?.data) return false;
  if (!p.igra) return p.t > (r.azurirano || 0); // kopija iz verzije prije 1.55.1
  return p.igra === r.zadnjaIgra || p.osnova === (r.azurirano || 0);
}

function uredaj() {
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'uređaj';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'preglednik';
  return `${br} · ${os}`;
}

export class Racun {
  constructor(base) {
    this.base = (base || '').replace(/\/$/, '');
    this.state = load(KEY); // { token, id, ime }
    this.game = null; // { dogId, igra, dirty, data }
    this.listeners = new Set();
    this.net = null;
    this.saveTimer = null;
    this.firstDirty = 0;
    this.saving = null;
    this.bridge = { timer: null, fastUntil: 0, last: 0, linked: false, pending: [] };
    window.addEventListener('pagehide', () => this.flush(true));
  }

  get available() {
    return !!this.base;
  }
  get signedIn() {
    return !!this.state?.token;
  }
  get ime() {
    return this.state?.ime || '';
  }

  onChange(fn) {
    this.listeners.add(fn);
  }
  changed() {
    for (const fn of this.listeners) fn(this.state);
  }

  async api(path, body, method = body ? 'POST' : 'GET', opts = {}) {
    const headers = { 'content-type': 'application/json' };
    if (this.state?.token) headers.authorization = `Bearer ${this.state.token}`;
    let r;
    try {
      r = await fetch(this.base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', keepalive: !!opts.keepalive });
    } catch {
      throw new Error('Nema veze s poslužiteljem računa. Provjeri internet.');
    }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && j.odjava) {
      this.state = null;
      store(KEY, null);
      this.changed();
    }
    if (!r.ok) {
      const e = new Error(j.error || `Greška ${r.status}`);
      e.status = r.status;
      e.data = j;
      throw e;
    }
    return j;
  }

  // ------------------------------------------------------------ prijava
  async register(ime, lozinka, email, opts = {}) {
    const r = await this.api('/api/racun/novi', { ime, lozinka, email, tjedno: opts.tjedno !== false, zajednica: !!opts.zajednica, odrasla: !!opts.odrasla, uredaj: uredaj() });
    this.setSession(r);
    return r;
  }
  async login(ime, lozinka) {
    const r = await this.api('/api/racun/prijava', { ime, lozinka, uredaj: uredaj() });
    this.setSession(r);
    return r;
  }
  setSession(r) {
    this.state = { token: r.token, id: r.racun.id, ime: r.racun.ime };
    store(KEY, this.state);
    this.changed();
  }
  async logout(svugdje = false) {
    await this.flush();
    try {
      await this.api('/api/racun/odjava', { svugdje });
    } catch {
      /* odjava i bez veze */
    }
    this.state = null;
    store(KEY, null);
    this.changed();
  }
  async forgotPassword(ime) {
    return this.api('/api/racun/zaboravljena', { ime });
  }
  async setCommunity(da, odrasla) {
    return this.api('/api/racun/zajednica', { da, odrasla });
  }
  // kod za Šapa po šapa iz lobbyja (bez ulaska u igru)
  async linkCodeFor(dogId) {
    return this.api('/api/racun/most', { dogId, radnja: 'kod' });
  }
  // „Moj pas”: izgled na računu i prepoznavanje psa s fotografija (Workers AI)
  async mojPas() {
    return (await this.api('/api/racun/mojpas')).izgled || null;
  }
  async spremiMojPas(izgled) {
    return (await this.api('/api/racun/mojpas', { izgled })).izgled;
  }
  async prepoznajPsa(slike) {
    return this.api('/api/racun/mojpas/analiza', { slike });
  }
  async setWeekly(da) {
    return this.api('/api/racun/tjedno', { da });
  }
  async exportAll() {
    return this.api('/api/racun/izvoz');
  }
  async setEmail(email, lozinka) {
    return this.api('/api/racun/email', { email, lozinka });
  }
  async changePassword(stara, nova) {
    return this.api('/api/racun/lozinka', { stara, nova });
  }
  async deleteAccount(lozinka) {
    await this.api('/api/racun', { lozinka }, 'DELETE');
    for (const dogId of DOG_IDS) store(kljucKopije(this.state?.id, dogId), null);
    this.state = null;
    store(KEY, null);
    this.changed();
  }
  // napredak svih pasa na računu (sažeci za lobby)
  async me() {
    const r = await this.api('/api/racun/ja');
    if (r.racun?.ime && r.racun.ime !== this.state?.ime) {
      this.state.ime = r.racun.ime;
      store(KEY, this.state);
    }
    return r;
  }

  // ------------------------------------------------------------ igra
  // Prije ulaska: preuzmi napredak psa s računa i ulaznicu za server (soba = kod sobe ili '').
  async startGame(dogId, soba) {
    await this.flush();
    this.stopBridge();
    const r = await this.api('/api/racun/igra', { dogId, soba: soba || '' });
    let data = r.data || null;
    // napredak koji prošli put nije stigao na server (zatvorena kartica bez interneta)
    const kljuc = kljucKopije(this.state.id, dogId);
    let p = load(kljuc);
    const stara = load(PENDING);
    if (stara && stara.racun === this.state.id && stara.dogId === dogId) {
      p ??= stara;
      store(PENDING, null);
    }
    const izKopije = kopijaVrijedi(p, r);
    if (izKopije) data = p.data;
    this.game = { dogId, igra: r.igra, osnova: r.azurirano || 0, data, dirty: izKopije };
    // kopija ostaje, sada kao dio ove igre, dok je račun ne primi
    if (izKopije) this.ostaviKopiju(this.game);
    else store(kljuc, null);
    if (this.game.dirty) this.saveSoon();
    return { data, ulaznica: r.ulaznica, ime: r.ime };
  }

  ostaviKopiju(g) {
    if (this.state) store(kljucKopije(this.state.id, g.dogId), { data: g.data, igra: g.igra, osnova: g.osnova, t: Date.now() });
  }

  async ticket(soba) {
    const r = await this.api('/api/racun/ulaznica', { soba: soba || '' });
    return r.ulaznica;
  }

  // poziva se iz igre umjesto slanja napretka serveru
  save(data) {
    if (!this.game || !data) return;
    this.game.data = data;
    this.game.dirty = true;
    if (!this.firstDirty) this.firstDirty = Date.now();
    this.saveSoon();
  }

  saveSoon() {
    clearTimeout(this.saveTimer);
    const wait = Math.max(0, Math.min(SAVE_IDLE, this.firstDirty + SAVE_MAX - Date.now()));
    this.saveTimer = setTimeout(() => this.flush(), wait);
  }

  async flush(closing = false) {
    clearTimeout(this.saveTimer);
    const g = this.game;
    if (!g || !g.dirty || g.lost) return;
    if (this.saving && !closing) {
      await this.saving.catch(() => {});
      return this.flush();
    }
    g.dirty = false;
    this.firstDirty = 0;
    const data = g.data;
    // za svaki slučaj ostavi kopiju dok server ne potvrdi
    this.ostaviKopiju(g);
    const kljuc = kljucKopije(this.state?.id, g.dogId);
    const broj = (g.poslano = (g.poslano || 0) + 1);
    const body = { dogId: g.dogId, igra: g.igra, data, sazetak: progressSummary(g.dogId, { name: this.ime, data, updated: Date.now() }) };
    const small = JSON.stringify(body).length < 60000;
    this.saving = this.api('/api/racun/napredak', body, 'POST', { keepalive: closing && small })
      .then((r) => {
        g.osnova = r?.azurirano || g.osnova;
        // samo potvrda zadnjeg slanja briše kopiju (pri zatvaranju dva slanja mogu ići usporedno)
        if (!g.dirty && broj === g.poslano) store(kljuc, null);
        this.onSaved?.();
      })
      .catch((err) => {
        if (err.status === 409 && err.data?.drugdje) {
          g.lost = true;
          store(kljuc, null);
          this.net?.emit('racun_drugdje', { text: err.message });
        } else {
          // (i kad je igra samo otišla u pozadinu: po povratku se šalje opet)
          // bez interneta: pokušaj ponovno
          g.dirty = true;
          if (!this.firstDirty) this.firstDirty = Date.now();
          clearTimeout(this.saveTimer);
          this.saveTimer = setTimeout(() => this.flush(), 8000);
        }
      })
      .finally(() => {
        this.saving = null;
      });
    return this.saving;
  }

  // spremi bez čekanja; true samo ako je račun stvarno primio najnoviji napredak
  async spremiSada(ms = 8000) {
    const g = this.game;
    if (!g) return false;
    await Promise.race([this.flush(), new Promise((ok) => setTimeout(ok, ms))]);
    return !g.dirty && !g.lost && !this.saving;
  }

  async endGame() {
    const had = !!this.game;
    await this.flush();
    this.stopBridge();
    this.game = null;
    if (had) this.onGameEnd?.();
  }

  // prenesi stari napredak (iz datoteke ili sa starog servera) na račun
  async importDog(dogId, data) {
    const sazetak = progressSummary(dogId, { name: this.ime, data, updated: Date.now() });
    return this.api('/api/racun/napredak', { dogId, data, sazetak, uvoz: true });
  }

  // ------------------------------------------------------------ Šapa po šapa (veza na računu)
  startBridge() {
    this.stopBridge();
    this.bridge.timer = setInterval(() => this.bridgeTick(), 5000);
    setTimeout(() => this.bridgeTick(true), 1500);
  }
  stopBridge() {
    clearInterval(this.bridge.timer);
    this.bridge.timer = null;
  }
  async bridgeTick(force = false) {
    const g = this.game;
    if (!g || g.lost || this.bridge.busy) return;
    const now = Date.now();
    const since = now - this.bridge.last;
    if (!force && since < (this.bridge.fastUntil > now ? FAST_MS : SYNC_MS)) return;
    this.bridge.busy = true;
    this.bridge.last = now;
    try {
      const r = await this.api('/api/racun/most', { dogId: g.dogId, radnja: 'sync' });
      if (this.game !== g) return;
      const was = this.bridge.linked;
      this.bridge.linked = !!r.linked;
      if (this.bridge.linked !== was && !force) this.net?.emit(this.bridge.linked ? 'linked' : 'unlinked', {});
      if (this.bridge.linked) this.bridge.fastUntil = 0;
      const known = new Set(this.bridge.pending.map((x) => String(x.id)));
      const list = Array.isArray(r.rewards) ? r.rewards : [];
      const fresh = list.filter((x) => x && x.id && !known.has(String(x.id)));
      this.bridge.pending = list;
      if (fresh.length) this.net?.emit('rewards', { list: fresh });
    } catch {
      /* pokušaj kasnije */
    } finally {
      this.bridge.busy = false;
    }
  }
  async linkCode() {
    const g = this.game;
    if (!g) return;
    try {
      const r = await this.api('/api/racun/most', { dogId: g.dogId, radnja: 'kod' });
      this.bridge.fastUntil = r.expires || Date.now() + 10 * 60_000;
      this.net?.emit('link_code', { code: r.code, expires: r.expires, linked: !!r.linked, base: this.base, racun: true });
    } catch (err) {
      this.net?.emit('link_code', { error: err.message || 'Povezivanje trenutno ne radi. Pokušaj kasnije.' });
    }
  }
  async unlink() {
    const g = this.game;
    if (!g) return;
    try {
      await this.api('/api/racun/most', { dogId: g.dogId, radnja: 'prekini' });
    } catch {}
    this.bridge.linked = false;
    this.bridge.pending = [];
    this.net?.emit('unlinked', {});
  }
  async rewardAck(ids) {
    const g = this.game;
    if (!g || !ids?.length) return;
    const set = new Set(ids.map(String));
    this.bridge.pending = this.bridge.pending.filter((r) => !set.has(String(r.id)));
    try {
      await this.api('/api/racun/most', { dogId: g.dogId, radnja: 'potvrda', ids: [...set].slice(0, 100) });
    } catch {}
  }
  // prvi sync prije ulaska: je li pas povezan i čekaju li nagrade
  async bridgeState(dogId) {
    try {
      const r = await this.api('/api/racun/most', { dogId, radnja: 'sync' });
      this.bridge.linked = !!r.linked;
      this.bridge.pending = Array.isArray(r.rewards) ? r.rewards : [];
    } catch {
      this.bridge.linked = false;
      this.bridge.pending = [];
    }
    this.bridge.last = Date.now();
    return { linked: this.bridge.linked, rewards: this.bridge.pending };
  }
}
