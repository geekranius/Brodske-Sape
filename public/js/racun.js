// Korisnički račun igrača: prijava, napredak psa na računu i veza sa Šapa po šapa.
// Napredak se sprema na Cloudflare (D1), pa igrač ima svoj napredak na bilo kojem serveru.
// Server igre od igrača dobiva samo kratku potpisanu ulaznicu, nikad token ni lozinku.
import { DOG_BY_ID } from './content.js';
import { DOG_IDS, progressSummary } from './hostcore.js';
import { naMomJeziku } from './poruke.js';

const KEY = 'bs_racun';
// Zadnji napredak na ovom uređaju; svaki pas svakog računa ima svoju kopiju. `ceka` = račun ga još nije
// primio. Kopija koju je račun primio ostaje, da se može igrati i kad poslužitelj ne odgovara.
const PENDING = 'bs_racun_cekanje';
const kljucKopije = (racun, dogId) => `${PENDING}:${racun}:${dogId}`;
// Na uređaj se sprema često, na račun rijetko: svaki zahtjev troši dnevnu kvotu poslužitelja. Pri
// zatvaranju, odlasku u pozadinu, izlasku iz igre i razmjeni na račun ide odmah. Dok se igra, spremanje
// se traži barem svake minute (vrijeme.js, SPREMI_SEC), pa SAVE_IDLE znači da je igrač otišao od ekrana.
const KOPIJA_MS = 3000;
const SAVE_IDLE = 90_000;
const SAVE_MAX = 5 * 60_000;
const SAVE_BEZ_KOPIJE = 40_000; // preglednik ne da spremati na uređaj: jedina kopija je na računu
const PONOVI_MS = 8000; // nakon neuspjeha 8, 16, 32… s, najviše 5 min
const PONOVI_MAX = 5 * 60_000;
const ROK_MS = 15000; // toliko se čeka odgovor
const SYNC_MS = 5 * 60_000;
const SYNC_NEPOVEZAN_MS = 30 * 60_000; // pas bez veze sa Šapa po šapa nema što preuzeti
const SYNC_POVRATAK_MS = 30_000; // igrač se vratio u igru, možda baš iz aplikacije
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
    return true;
  } catch {
    return false; // privatni način ili puna memorija
  }
}
function kljuceviKopija() {
  try {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k) => k?.startsWith(PENDING + ':'));
  } catch {
    return [];
  }
}
const ceka = (p) => !!p?.data && p.ceka !== false; // kopije iz 1.55.1 nemaju oznaku, a sve su čekale

/**
 * Je li kopija s uređaja novija od napretka na računu? Sat uređaja zna biti krivo namješten, pa
 * odlučuje račun: kopija vrijedi ako je iz zadnje igre s tim psom ili ako otad nitko nije spremao.
 */
function kopijaVrijedi(p, r) {
  if (!ceka(p)) return false;
  if (!p.igra) return p.t > (r.azurirano || 0); // kopija iz verzije prije 1.55.1
  return p.igra === r.zadnjaIgra || p.osnova === (r.azurirano || 0);
}

function uredaj() {
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'uređaj';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'preglednik';
  return `${br} · ${os}`;
}

/** Na adresi koja nije službena računa nema, pa ni prijava iz starije verzije ne smije ostati. */
export const zaboraviPrijavu = () => store(KEY, null);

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
    this.kopijaTimer = null;
    this.neuspjeha = 0;
    this.opetOd = 0; // prije toga se poslužitelj ne pita ponovno
    this.pitaj = null; // ({ dogId, ovdje, racun }) => bool: zadržati napredak s uređaja umjesto onog na računu?
    // odlazak sa stranice javlja igra (spremiNaOdlasku u game.js), kad upiše i gdje je pas stao
    window.addEventListener('online', () => {
      this.opetOd = 0;
      this.flush();
    });
    globalThis.document?.addEventListener?.('visibilitychange', () => {
      if (document.hidden || !this.bridge.timer || !this.bridge.linked || Date.now() - this.bridge.last < SYNC_POVRATAK_MS) return;
      this.bridge.last = 0;
      this.bridgeTick();
    });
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
    let j;
    const prekid = new AbortController();
    const rok = opts.keepalive ? null : setTimeout(() => prekid.abort(), ROK_MS);
    try {
      r = await fetch(this.base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store', keepalive: !!opts.keepalive, signal: prekid.signal });
      j = await r.json().catch(() => ({}));
    } catch {
      throw Object.assign(new Error('Nema veze s poslužiteljem računa. Provjeri internet ili pokušaj malo kasnije.'), { nedostupan: true });
    } finally {
      clearTimeout(rok);
    }
    // 5xx, ili 429 koji nije naš nego Cloudflareov (potrošena dnevna kvota, greška 1027)
    if (r.status >= 500 || (r.status === 429 && !j.error)) {
      throw Object.assign(new Error('Poslužitelj računa se odmara. Pokušaj malo kasnije.'), { status: r.status, data: j, nedostupan: true });
    }
    if (r.status === 401 && j.odjava) {
      this.state = null;
      store(KEY, null);
      this.changed();
    }
    if (!r.ok) {
      const e = new Error(naMomJeziku(j.error) || `Greška ${r.status}`);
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
    this.uspjelo();
    this.posaljiZaostale();
    return r;
  }

  // ------------------------------------------------------------ igra
  // Prije ulaska: preuzmi napredak psa s računa i ulaznicu za server (soba = kod sobe ili '').
  async startGame(dogId, soba) {
    await this.flush();
    this.stopBridge();
    const racun = this.state.id;
    const kljuc = kljucKopije(racun, dogId);
    let p = load(kljuc);
    let stara = load(PENDING); // jedina kopija iz verzije prije 1.55.1
    if (stara?.racun !== racun || stara.dogId !== dogId) stara = null;
    let r;
    try {
      r = await this.api('/api/racun/igra', { dogId, soba: soba || '' });
    } catch (err) {
      if (!err.nedostupan) throw err;
      return this.igrajSKopijom(racun, dogId, p);
    }
    if (stara) store(PENDING, null);
    if (stara && !ceka(p)) p = stara;
    // napredak koji prošli put nije stigao na server (zatvorena kartica, poslužitelj nije odgovarao)
    let izKopije = kopijaVrijedi(p, r);
    // u međuvremenu je drugi uređaj spremio svoje, a ovdje je pas dogurao dalje: odlučuje igrač
    if (!izKopije && ceka(p) && p.igra && (p.data.xp || 0) > (r.data?.xp || 0)) izKopije = !!(await this.pitaj?.({ dogId, ovdje: p.data, racun: r.data }));
    const data = izKopije ? p.data : r.data || null;
    this.game = { racun, dogId, igra: r.igra, osnova: r.azurirano || 0, data, dirty: izKopije };
    this.ostaviKopiju(this.game, izKopije);
    this.uspjelo();
    this.primiMost(r.most);
    if (this.game.dirty) this.saveSoon();
    return { data, ulaznica: r.ulaznica, ime: r.ime };
  }

  // Poslužitelj ne odgovara: igra se s kopijom na uređaju, a na račun odlazi kad se poslužitelj vrati.
  // Igra zadržava staru oznaku, pa je račun primi samo ako otad nitko drugi nije ušao s tim psom.
  igrajSKopijom(racun, dogId, p) {
    if (!p?.igra) {
      const imam = this.psiNaUredaju().filter((id) => id !== dogId).map((id) => DOG_BY_ID[id]?.name || id);
      throw Object.assign(new Error('Poslužitelj se odmara, a napredak ovog psa nije na ovom uređaju. Na računu je siguran. ' + (imam.length ? `Dotad možeš igrati s: ${imam.join(', ')}.` : 'Pokušaj malo kasnije.')), { nedostupan: true });
    }
    this.game = { racun, dogId, igra: p.igra, osnova: p.osnova || 0, data: p.data || null, dirty: ceka(p) };
    this.primiMost(null);
    this.javljeno = true; // poruku pokaže ulazak u igru
    this.nijeUspjelo();
    this.saveSoon();
    return { data: this.game.data, ulaznica: '', ime: this.ime, bezPosluzitelja: true };
  }

  /** Psi čiji je napredak na ovom uređaju, pa se s njima može igrati i bez poslužitelja. */
  psiNaUredaju() {
    return DOG_IDS.filter((id) => load(kljucKopije(this.state?.id, id))?.igra);
  }
  sazeciSUredaja() {
    const out = {};
    for (const id of this.psiNaUredaju()) {
      const p = load(kljucKopije(this.state.id, id));
      if (p.data) out[id] = progressSummary(id, { name: this.ime, data: p.data, updated: p.t });
    }
    return out;
  }

  ostaviKopiju(g, cekaRacun) {
    clearTimeout(this.kopijaTimer);
    this.kopijaTimer = null;
    const kljuc = kljucKopije(g.racun, g.dogId);
    const v = { data: g.data, igra: g.igra, osnova: g.osnova, t: Date.now(), ceka: cekaRacun };
    this.imaKopiju = true;
    if (store(kljuc, v)) return;
    // puna memorija: prvo ispadaju kopije koje račun već ima
    for (const k of kljuceviKopija()) if (k !== kljuc && !ceka(load(k))) store(k, null);
    if (store(kljuc, v)) return;
    this.imaKopiju = false;
    store(kljuc, null); // stara kopija ne smije ostati kao da je zadnja
  }

  uspjelo() {
    this.neuspjeha = 0;
    this.opetOd = 0;
    this.javljeno = false;
  }
  nijeUspjelo() {
    this.neuspjeha++;
    this.opetOd = Date.now() + Math.min(PONOVI_MAX, PONOVI_MS * 2 ** (this.neuspjeha - 1));
  }

  // Napredak drugih pasa koji je ostao na uređaju: pošalji ga čim poslužitelj opet odgovara.
  async posaljiZaostale() {
    const racun = this.state?.id;
    if (!racun || this.salje) return;
    this.salje = true;
    try {
      for (const dogId of DOG_IDS) {
        const kljuc = kljucKopije(racun, dogId);
        const p = load(kljuc);
        if (!ceka(p) || !p.igra || this.game?.dogId === dogId) continue;
        try {
          const r = await this.api('/api/racun/napredak', { dogId, igra: p.igra, data: p.data, sazetak: progressSummary(dogId, { name: this.ime, data: p.data, updated: p.t }) });
          if (load(kljuc)?.t === p.t) store(kljuc, { ...p, osnova: r.azurirano, ceka: false });
        } catch (err) {
          if (err.nedostupan) return;
          // 409: s tim psom se u međuvremenu igralo drugdje, odluka pada pri idućem ulasku
        }
      }
    } finally {
      this.salje = false;
    }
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
    this.kopijaTimer ||= setTimeout(() => this.game && this.ostaviKopiju(this.game, true), KOPIJA_MS);
    if (!this.game.lost) this.saveSoon();
  }

  /** Odmah zapiši kopiju na uređaj (račun je i dalje čeka). */
  kopijaSada() {
    if (this.game?.dirty) this.ostaviKopiju(this.game, true);
  }

  saveSoon() {
    clearTimeout(this.saveTimer);
    const sada = Date.now();
    const wait = Math.max(0, this.opetOd - sada, Math.min(SAVE_IDLE, (this.firstDirty || sada) + (this.imaKopiju === false ? SAVE_BEZ_KOPIJE : SAVE_MAX) - sada));
    this.saveTimer = setTimeout(() => this.flush(), wait);
  }

  async flush(closing = false) {
    clearTimeout(this.saveTimer);
    const g = this.game;
    if (!g || !g.dirty) return;
    if (g.lost || (closing && Date.now() < this.opetOd)) return this.ostaviKopiju(g, true);
    // Zatvaranje kartice javi se dva do tri puta zaredom: isti napredak ne šalji ponovno.
    const tekst = JSON.stringify(g.data);
    if (closing && tekst === g.poslanTekst) {
      g.dirty = false;
      this.firstDirty = 0;
      return this.ostaviKopiju(g, !!this.saving);
    }
    if (this.saving && !closing) {
      await this.saving.catch(() => {});
      return this.flush();
    }
    g.dirty = false;
    g.poslanTekst = tekst;
    this.firstDirty = 0;
    const data = g.data;
    // za svaki slučaj ostavi kopiju dok server ne potvrdi
    this.ostaviKopiju(g, true);
    const broj = (g.poslano = (g.poslano || 0) + 1);
    const body = { dogId: g.dogId, igra: g.igra, data, sazetak: progressSummary(g.dogId, { name: this.ime, data, updated: Date.now() }), ...(g.prijenos ? { prijenos: true } : {}) };
    const small = JSON.stringify(body).length < 60000;
    const slanje = this.api('/api/racun/napredak', body, 'POST', { keepalive: closing && small })
      .then((r) => {
        g.osnova = r?.azurirano || g.osnova;
        g.prijenos = false;
        // samo je potvrda zadnjeg slanja potvrda kopije (pri zatvaranju dva slanja mogu ići usporedno)
        if (!g.dirty && broj === g.poslano) this.ostaviKopiju(g, false);
        const bilo = this.neuspjeha > 0;
        if (this.javljeno) this.net?.emit('racun_opet', {});
        this.uspjelo();
        if (bilo) this.posaljiZaostale();
        this.onSaved?.();
      })
      .catch((err) => {
        g.dirty = true;
        g.poslanTekst = '';
        if (err.status === 409 && err.data?.drugdje) {
          // kopija ostaje na uređaju: ako je ovdje pas dogurao dalje, igrač pri idućem ulasku bira
          g.lost = true;
          this.net?.emit('racun_drugdje', { text: err.message });
          return;
        }
        // (i kad je igra samo otišla u pozadinu: po povratku se šalje opet)
        if (!this.firstDirty) this.firstDirty = Date.now();
        this.nijeUspjelo();
        if (err.data?.granica) {
          // napredak ostaje na uređaju i šalje se opet: granica raste s vremenom
          if (!this.javljeno) this.net?.emit('racun_granica', { text: err.message });
          this.javljeno = true;
        } else if (this.neuspjeha >= 2 && !this.javljeno) {
          this.javljeno = true;
          this.net?.emit('racun_ceka', {});
        }
        if (this.game === g) this.saveSoon();
      })
      .finally(() => {
        // pri zatvaranju dva slanja idu usporedno: kraj starijeg ne znači da je i novije stiglo
        if (this.saving === slanje) this.saving = null;
      });
    this.saving = slanje;
    return slanje;
  }

  // spremi bez čekanja; true samo ako je račun stvarno primio najnoviji napredak
  async spremiSada(ms = 8000) {
    const g = this.game;
    if (!g) return false;
    await Promise.race([this.flush(), new Promise((ok) => setTimeout(ok, ms))]);
    return !g.dirty && !g.lost && !this.saving;
  }

  async endGame() {
    const g = this.game;
    const had = !!g;
    await this.flush();
    if (this.game !== g) return; // igrač je u međuvremenu već ušao s drugim psom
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
  // (prvo stanje stigne s napretkom, u startGame)
  startBridge() {
    this.stopBridge();
    this.bridge.timer = setInterval(() => this.bridgeTick(), 5000);
  }
  stopBridge() {
    clearInterval(this.bridge.timer);
    this.bridge.timer = null;
  }
  async bridgeTick() {
    const g = this.game;
    const now = Date.now();
    if (!g || g.lost || this.bridge.busy || now < this.opetOd) return;
    if (now - this.bridge.last < (this.bridge.fastUntil > now ? FAST_MS : this.bridge.linked ? SYNC_MS : SYNC_NEPOVEZAN_MS)) return;
    this.bridge.busy = true;
    this.bridge.last = now;
    try {
      const r = await this.api('/api/racun/most', { dogId: g.dogId, radnja: 'sync' });
      if (this.game !== g) return;
      const was = this.bridge.linked;
      this.bridge.linked = !!r.linked;
      if (this.bridge.linked !== was) this.net?.emit(this.bridge.linked ? 'linked' : 'unlinked', {});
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
  // stanje pri ulasku: je li pas povezan i čekaju li nagrade
  primiMost(most) {
    this.bridge.linked = !!most?.linked;
    this.bridge.pending = Array.isArray(most?.rewards) ? most.rewards : [];
    this.bridge.last = Date.now();
  }
}
