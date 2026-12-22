// Ekipe i pohodi kod domaćina (Node server ili kartica preglednika): predvorje, spremnost,
// odbrojavanje i tijek pohoda. Svaka ekipa ima svoj primjerak tamnice, pa ih više može igrati odjednom.
//
// Poruke igrača:  ekipa { a: 'stvori'|'udi'|'izadi'|'spreman'|'postavke'|'kreni'|'izbaci'|'popis', ... }
//                 pohod { a: 'udar', v }
// Poruke domaćina: ekipe { list }, ekipa_info { text }, pohod_start { inst, seed, … }, pohod { s, fx }
import { PohodSim, VRSTE, NAJMANJE, NAJVISE, IZAZOV_MAX, razinaEkipe } from './pohod-logika.js';

export const ODBROJ_MS = 5000;
const PRAZAN_MS = 120000; // napušten pohod se zatvori nakon dvije minute
const TIHO_MS = 7000; // pas čija se kartica ne javlja ne koči ekipu

export class Ekipe {
  constructor(host) {
    this.host = host;
    this.map = new Map();
    this.br = 0;
    this.zadnji = '';
  }

  ekipaOd(pid) {
    for (const e of this.map.values()) if (e.clanovi.has(pid)) return e;
    return null;
  }

  igrac(pid) {
    for (const p of this.host.players.values()) if (p.id === pid) return p;
    return null;
  }

  klijent(pid) {
    for (const c of this.host.clients) if (!c.closed && c.player?.id === pid) return c;
    return null;
  }

  info(client, text) {
    this.host.send(client, { t: 'ekipa_info', text });
  }

  javno(e) {
    return {
      id: e.id, vrsta: e.vrsta, izazov: e.izazov, zeli: e.zeli, vodja: e.vodja, stanje: e.stanje, razina: this.razina(e), kad: e.kad || 0,
      clanovi: [...e.clanovi].map(([id, c]) => {
        const p = this.igrac(id);
        return { id, ime: p?.name || '?', dogId: p?.dogId || '', lv: p?.lv || 1, spreman: c.spreman, boja: c.boja, ...(p?.away ? { away: 1 } : {}) };
      }),
    };
  }

  razina(e) {
    return razinaEkipe([...e.clanovi.keys()].map((id) => this.igrac(id)?.lv || 1));
  }

  objavi(client = null) {
    const msg = { t: 'ekipe', ts: Date.now(), list: [...this.map.values()].map((e) => this.javno(e)) };
    if (client) this.host.send(client, msg);
    else {
      const sig = JSON.stringify(msg.list);
      if (sig === this.zadnji) return;
      this.zadnji = sig;
      this.host.broadcast(msg);
    }
  }

  receive(client, msg) {
    const p = client.player;
    if (!p) return;
    if (msg.t === 'pohod') {
      const e = this.ekipaOd(p.id);
      // zaštita od poplave: jedan udarac u pola sekunde
      if (e?.sim && msg.a === 'udar' && Date.now() - (p.udarac || 0) > 500) {
        p.udarac = Date.now();
        e.sim.udarac(String(msg.v || ''));
      }
      return;
    }
    const e = this.ekipaOd(p.id);
    switch (msg.a) {
      case 'popis':
        this.objavi(client);
        return;
      case 'stvori': {
        if (e) return this.info(client, 'Već si u ekipi. Prvo izađi iz nje.');
        const id = `e${++this.br}`;
        const n = { id, vrsta: 'tamnica', izazov: 0, zeli: NAJMANJE, vodja: p.id, stanje: 'ceka', clanovi: new Map([[p.id, { spreman: true, boja: 0 }]]), sim: null };
        this.postavke(n, msg);
        this.map.set(id, n);
        break;
      }
      case 'udi': {
        if (e) return this.info(client, 'Već si u ekipi. Prvo izađi iz nje.');
        const n = this.map.get(String(msg.id));
        if (!n) return this.info(client, 'Te ekipe više nema.');
        if (n.clanovi.size >= NAJVISE) return this.info(client, `Ekipa je puna (najviše ${NAJVISE}).`);
        const zauzete = [...n.clanovi.values()].map((c) => c.boja);
        n.clanovi.set(p.id, { spreman: false, boja: [0, 1, 2, 3, 4, 5].find((b) => !zauzete.includes(b)) });
        if (n.zeli < n.clanovi.size) n.zeli = n.clanovi.size;
        if (n.stanje === 'odbrojava') this.prekini(n);
        if (n.stanje === 'igra') this.posaljiStart(n, client); // pohod već traje: pridruži se u sobi gdje je ekipa
        break;
      }
      case 'izadi':
        if (e) this.izadi(p.id);
        break;
      case 'spreman':
        if (!e || e.stanje === 'igra') return;
        e.clanovi.get(p.id).spreman = !!msg.v;
        if (!msg.v && e.stanje === 'odbrojava') this.prekini(e);
        break;
      case 'postavke':
        if (!e || e.vodja !== p.id || e.stanje === 'igra') return;
        this.postavke(e, msg);
        // promijenjena pravila: neka svi ponovno potvrde
        for (const [id, c] of e.clanovi) if (id !== e.vodja) c.spreman = false;
        this.prekini(e);
        break;
      case 'kreni':
        if (!e || e.vodja !== p.id || e.stanje !== 'ceka') return;
        if (e.clanovi.size < NAJMANJE) return this.info(client, 'Treba barem još jedan pas. Pohod se ne može prijeći sam.');
        if (![...e.clanovi.values()].every((c) => c.spreman)) return this.info(client, 'Još nisu svi spremni.');
        this.odbrojavaj(e);
        break;
      case 'izbaci':
        if (!e || e.vodja !== p.id || msg.id === p.id || !e.clanovi.has(msg.id)) return;
        {
          const k = this.klijent(msg.id);
          this.izadi(msg.id);
          if (k) this.info(k, 'Vođa te maknuo iz ekipe.');
        }
        break;
      default:
        return;
    }
    this.objavi();
  }

  postavke(e, msg) {
    if (VRSTE[msg.vrsta]) e.vrsta = msg.vrsta;
    if (Number.isInteger(msg.izazov)) e.izazov = Math.max(0, Math.min(IZAZOV_MAX, msg.izazov));
    if (Number.isInteger(msg.zeli)) e.zeli = Math.max(NAJMANJE, e.clanovi.size, Math.min(NAJVISE, msg.zeli));
  }

  odbrojavaj(e) {
    e.stanje = 'odbrojava';
    e.kad = Date.now() + ODBROJ_MS;
  }

  prekini(e) {
    if (e.stanje !== 'odbrojava') return;
    e.stanje = 'ceka';
    e.kad = 0;
  }

  izadi(pid) {
    const e = this.ekipaOd(pid);
    if (!e) return;
    e.clanovi.delete(pid);
    const p = this.igrac(pid);
    if (p) p.inst = '';
    this.prekini(e);
    if (!e.clanovi.size) this.map.delete(e.id);
    else if (e.vodja === pid) {
      e.vodja = e.clanovi.keys().next().value;
      e.clanovi.get(e.vodja).spreman = true;
    }
    this.objavi();
  }

  laj(pid) {
    this.ekipaOd(pid)?.sim?.laj(pid);
  }

  pokreni(e, now) {
    e.stanje = 'igra';
    e.kad = 0;
    e.inst = `${e.id}-${++this.br}`;
    e.start = { seed: Math.floor(Math.random() * 4294967296), vrsta: e.vrsta, razina: this.razina(e), izazov: e.izazov };
    e.sim = new PohodSim({ ...e.start, ekipa: e.clanovi.size }, now);
    e.zivo = now;
    e.sig = '';
    for (const id of e.clanovi.keys()) {
      const k = this.klijent(id);
      if (k) this.posaljiStart(e, k);
    }
  }

  posaljiStart(e, client) {
    if (client.player) client.player.inst = e.inst;
    this.host.send(client, { t: 'pohod_start', inst: e.inst, ts: Date.now(), ...e.start, s: e.sim.stanje() });
  }

  // nakon povratka pukle veze
  nastavi(client) {
    this.objavi(client);
    const e = this.ekipaOd(client.player.id);
    if (e?.sim && !e.sim.kraj) this.posaljiStart(e, client);
  }

  tik(now = Date.now()) {
    for (const e of [...this.map.values()]) {
      if (e.stanje === 'ceka' && e.clanovi.size >= e.zeli && [...e.clanovi.values()].every((c) => c.spreman) && (!e.sim || e.sim.kraj)) this.odbrojavaj(e);
      if (e.stanje === 'odbrojava' && now >= e.kad) this.pokreni(e, now);
      if (!e.sim) continue;
      const unutra = [];
      for (const id of e.clanovi.keys()) {
        const p = this.igrac(id);
        if (p && !p.away && p.region === 'pohod' && p.inst === e.inst && now - (p.vidjen || 0) < TIHO_MS) unutra.push(p);
      }
      if (unutra.length) e.zivo = now;
      else if (now - e.zivo > PRAZAN_MS || (e.sim.kraj && now - e.zivo > 3000)) {
        if (e.stanje === 'igra') {
          e.stanje = 'ceka';
          for (const [id, c] of e.clanovi) c.spreman = id === e.vodja;
        }
        e.sim = null;
        continue;
      }
      const bilo = !!e.sim.kraj;
      e.sim.tik(now, unutra);
      if (e.sim.kraj && !bilo) {
        // gotovo: ekipa ostaje zajedno i može odmah po novu tamnicu
        e.stanje = 'ceka';
        for (const c of e.clanovi.values()) c.spreman = false;
      }
      const s = e.sim.stanje();
      const sig = JSON.stringify(s);
      if (sig === e.sig && !e.sim.fx.length && now - (e.poslano || 0) < 2000) continue;
      e.sig = sig;
      e.poslano = now;
      const out = { t: 'pohod', inst: e.inst, ts: now, s, ...(e.sim.fx.length ? { fx: e.sim.fx } : {}) };
      for (const id of e.clanovi.keys()) {
        const k = this.klijent(id);
        if (k?.player?.region === 'pohod') this.host.send(k, out);
      }
    }
    this.objavi();
  }
}
