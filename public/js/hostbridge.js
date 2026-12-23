// Most za Šapa po šapa kad server igre radi u kartici preglednika.
// Svijet čuva tajnu veze za svakog povezanog psa (world.most[dogId] = { veza, tajna, linked }),
// šalje sažetak napretka na Cloudflare i preuzima nagrade iz stvarnih šetnji i treninga.
// Aplikacija koristi isti API kao kod Node servera (/api/link, /api/progress/:dogId, /api/reward).
import { progressSummary } from './hostcore.js';
import { naMomJeziku } from './poruke.js';

const SYNC_MS = 5 * 60_000; // redovito: svakih 5 minuta
const FAST_MS = 10_000; // nakon izdanog koda: svakih 10 s dok se aplikacija ne poveže
const MIN_GAP_MS = 8_000;

export class HostBridge {
  constructor({ base, world, host, onSave }) {
    this.base = (base || '').replace(/\/$/, '');
    this.world = world;
    this.host = host;
    this.onSave = onSave || (() => {});
    this.pending = {}; // dogId → nagrade koje čekaju potvrdu igrača
    this.lastSync = {}; // dogId → vrijeme
    this.lastSent = {}; // dogId → zadnji poslani sažetak (JSON)
    this.fastUntil = {}; // dogId → do kad često provjeravati
    this.busy = {};
    this.timer = null;
  }

  get available() {
    return !!this.base;
  }

  start() {
    if (!this.available) return;
    this.timer = setInterval(() => this.tick(), 5000);
    setTimeout(() => this.tick(true), 1500);
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  links() {
    return (this.world.most = this.world.most || {});
  }

  isLinked(dogId) {
    return !!this.links()[dogId]?.linked;
  }

  joinExtra(dogId) {
    return { rewards: this.pending[dogId] || [], linked: this.isLinked(dogId) };
  }

  async post(path, body) {
    const r = await fetch(this.base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    let data = {};
    try {
      data = await r.json();
    } catch {}
    if (!r.ok) {
      const e = new Error(naMomJeziku(data.error) || `Greška ${r.status}`);
      e.status = r.status;
      e.data = data;
      throw e;
    }
    return data;
  }

  summary(dogId) {
    const row = this.host.store?.[dogId];
    return row ? progressSummary(dogId, row) : null;
  }

  toDog(dogId, msg) {
    for (const c of this.host.clients) {
      if (c.closed || c.player?.dogId !== dogId) continue;
      this.host.send(c, msg);
    }
  }

  // ---------------------------------------------------------------- poruke igrača
  handle(client, msg) {
    const p = client.player;
    if (!p) return;
    if (msg.t === 'link_code') this.code(client, p.dogId);
    else if (msg.t === 'unlink') this.unlink(client, p.dogId);
    else if (msg.t === 'reward_ack' && Array.isArray(msg.ids)) this.ack(p.dogId, msg.ids);
  }

  async code(client, dogId) {
    if (this.world.proba) return this.host.send(client, { t: 'link_code', error: 'Za povezivanje treba račun. Otvori izbornik ☰ i odaberi „Napravi račun”. Napredak ide s tobom.' });
    if (!this.available) {
      this.host.send(client, { t: 'link_code', error: 'Za povezivanje svijet mora biti otvoren na brodske-sape.paw-to-paw.com (treba internet).' });
      return;
    }
    const cur = this.links()[dogId];
    try {
      const r = await this.post('/api/most/kod', { dogId, veza: cur?.veza, tajna: cur?.tajna, sazetak: this.summary(dogId) });
      if (r.veza && r.tajna) {
        this.links()[dogId] = { veza: r.veza, tajna: r.tajna, linked: false };
        this.onSave();
      } else if (cur) {
        cur.linked = !!r.linked;
      }
      this.fastUntil[dogId] = r.expires || Date.now() + 10 * 60_000;
      this.host.send(client, { t: 'link_code', code: r.code, expires: r.expires, linked: !!r.linked, base: this.base });
    } catch (err) {
      this.host.send(client, { t: 'link_code', error: err.message || 'Povezivanje trenutno ne radi. Pokušaj kasnije.' });
    }
  }

  async unlink(client, dogId) {
    const cur = this.links()[dogId];
    if (cur && this.available) {
      try {
        await this.post('/api/most/prekini', { veza: cur.veza, tajna: cur.tajna });
      } catch {}
    }
    if (cur) cur.linked = false;
    this.pending[dogId] = [];
    this.onSave();
    this.toDog(dogId, { t: 'unlinked' });
  }

  async ack(dogId, ids) {
    const cur = this.links()[dogId];
    const set = new Set(ids.map(String));
    this.pending[dogId] = (this.pending[dogId] || []).filter((r) => !set.has(String(r.id)));
    if (!cur || !this.available) return;
    try {
      await this.post('/api/most/potvrda', { veza: cur.veza, tajna: cur.tajna, ids: [...set].slice(0, 100) });
    } catch {}
  }

  // ---------------------------------------------------------------- redovita sinkronizacija
  async tick(force = false) {
    const now = Date.now();
    for (const [dogId, cur] of Object.entries(this.links())) {
      if (!cur?.veza || this.busy[dogId]) continue;
      const since = now - (this.lastSync[dogId] || 0);
      const fast = (this.fastUntil[dogId] || 0) > now;
      const sum = this.summary(dogId);
      const sumJson = sum ? JSON.stringify(sum) : '';
      const changed = sumJson && sumJson !== this.lastSent[dogId];
      const due = force || since >= SYNC_MS || (fast && since >= FAST_MS);
      if (!due || (!force && since < MIN_GAP_MS)) continue;
      this.busy[dogId] = true;
      this.lastSync[dogId] = now;
      try {
        const r = await this.post('/api/most/sync', { veza: cur.veza, tajna: cur.tajna, sazetak: changed ? sum : undefined });
        if (changed) this.lastSent[dogId] = sumJson;
        const was = !!cur.linked;
        cur.linked = !!r.linked;
        if (cur.linked !== was) {
          this.onSave();
          if (cur.linked) {
            this.fastUntil[dogId] = 0;
            this.toDog(dogId, { t: 'linked' });
          } else this.toDog(dogId, { t: 'unlinked' });
        }
        const list = Array.isArray(r.rewards) ? r.rewards : [];
        const known = new Set((this.pending[dogId] || []).map((x) => String(x.id)));
        const fresh = list.filter((x) => x && x.id && !known.has(String(x.id)));
        this.pending[dogId] = list;
        if (fresh.length) this.toDog(dogId, { t: 'rewards', list: fresh });
      } catch (err) {
        // veza je obrisana na serveru: zaboravi je, igrač može napraviti novu
        if (err.status === 404 && err.data?.nepoznata) {
          delete this.links()[dogId];
          this.onSave();
        }
      } finally {
        this.busy[dogId] = false;
      }
    }
  }
}
