// Ekipe i pohodi kod domaćina (Node server ili kartica preglednika): predvorje, spremnost,
// odbrojavanje i tijek pohoda. Svaka ekipa ima svoj primjerak tamnice, pa ih više može igrati odjednom.
//
// Poruke igrača:  ekipa { a: 'stvori'|'udi'|'izadi'|'spreman'|'postavke'|'kreni'|'izbaci'|'popis', ... }
//                 pohod { a: 'udar', v }
//                 ekipa { a: 'lik', kl, r, at }        klasa mog psa (klase.js)
//                 ekipa { a: 'pomocnik', id, v }       povedi ili ostavi unajmljenog psa (pomocnici.js)
// Poruke domaćina: ekipe { list }, ekipa_info { text }, pohod_start { inst, seed, … }, pohod { s, fx }
import { PohodSim, VRSTE, NAJMANJE, NAJVISE, IZAZOV_MAX, razinaEkipe, najmanjePasa } from './pohod-logika.js';
import { cistiLik } from './klase.js';
import { POMOCNICI, NAJVISE_POMOCNIKA, rangPomocnika, osobinePomocnika } from './pomocnici.js';
import { UmPomocnika } from './pomocnik-um.js';
import { DUBOKE, cistaTocka } from './dungeoni.js';

export const ODBROJ_MS = 5000;
const PRAZAN_MS = 120000; // napušten pohod se zatvori nakon dvije minute
const TIHO_MS = 7000; // pas čija se kartica ne javlja ne koči ekipu

export class Ekipe {
  constructor(host) {
    this.host = host;
    this.map = new Map();
    this.botovi = new Map(); // id → pas pomoćnik (isti oblik kao igrač na serveru, samo bez veze)
    this.br = 0;
    this.zadnji = '';
  }

  ekipaOd(pid) {
    for (const e of this.map.values()) if (e.clanovi.has(pid)) return e;
    return null;
  }

  igrac(pid) {
    for (const p of this.host.players.values()) if (p.id === pid) return p;
    return this.botovi.get(pid) || null;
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
      id: e.id, vrsta: e.vrsta, ...(e.vrsta === 'duboka' ? { mjesto: e.mjesto } : {}), ...(e.tocka ? { nastavak: 1 } : {}), izazov: e.izazov, zeli: e.zeli, vodja: e.vodja, stanje: e.stanje, razina: this.razina(e), kad: e.kad || 0,
      clanovi: [...e.clanovi].map(([id, c]) => {
        const p = this.igrac(id);
        return { id, ime: p?.name || '?', dogId: p?.dogId || '', lv: p?.lv || 1, spreman: c.spreman, boja: c.boja, kl: p?.kl || '', ...(p?.kl2 ? { kl2: p.kl2 } : {}), r: p?.r || 1, ...(p?.bot ? { bot: p.bot, vlasnik: p.vlasnik } : {}), ...(p?.away ? { away: 1 } : {}) };
      }),
    };
  }

  razina(e) {
    return razinaEkipe([...e.clanovi.keys()].map((id) => this.igrac(id)?.lv || 1));
  }

  objavi(client = null) {
    const msg = { t: 'ekipe', ts: Date.now(), duboke: 1, list: [...this.map.values()].map((e) => this.javno(e)) };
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
    // klasa stiže uz svaku poruku ekipe koja je zna, pa vrijedi i za onoga tko se tek pridružio
    if (msg.kl) Object.assign(p, cistiLik(msg));
    switch (msg.a) {
      case 'lik':
        break;
      case 'pomocnik':
        if (!e) return;
        this.pomocnik(e, p, client, msg);
        break;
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
        for (const [id, c] of e.clanovi) if (id !== e.vodja && !this.botovi.has(id)) c.spreman = false;
        this.prekini(e);
        break;
      case 'kreni':
        if (!e || e.vodja !== p.id || e.stanje !== 'ceka') return;
        if (e.clanovi.size < najmanjePasa(e.vrsta, e.mjesto)) return this.info(client, 'Treba barem još jedan pas. Pozovi prijatelja ili povedi psa pomoćnika.');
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
    if (Object.hasOwn(VRSTE, String(msg.vrsta))) e.vrsta = msg.vrsta;
    if (Object.hasOwn(DUBOKE, String(msg.mjesto))) e.mjesto = msg.mjesto;
    if (e.vrsta === 'duboka') e.mjesto ||= Object.keys(DUBOKE)[0];
    // nastavak od odmorišta vrijedi samo dok vođa ne promijeni pravila
    const t = e.vrsta === 'duboka' ? cistaTocka(msg.tocka) : null;
    e.tocka = t && t.mjesto === e.mjesto ? t : null;
    if (Number.isInteger(msg.izazov)) e.izazov = Math.max(0, Math.min(IZAZOV_MAX, msg.izazov));
    if (Number.isInteger(msg.zeli)) {
      e.zeli = msg.zeli;
      e.igrali = false;
    }
    if (e.tocka) e.izazov = e.tocka.izazov;
    e.zeli = Math.max(najmanjePasa(e.vrsta, e.mjesto), e.clanovi.size, Math.min(NAJVISE, e.zeli));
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
    // pomoćnik ide za onim tko ga je unajmio
    this.botovi.delete(pid);
    for (const [id, b] of this.botovi) if (b.vlasnik === pid && e.clanovi.delete(id)) this.botovi.delete(id);
    this.prekini(e);
    // ekipa koja je već igrala ne čeka zamjenu za psa koji je otišao: ostali kreću čim su spremni.
    // Tko ostane sam, sam i odlučuje (inače bi mu duboka tamnica krenula bez pitanja).
    if (e.igrali && e.clanovi.size > 1) e.zeli = Math.max(najmanjePasa(e.vrsta, e.mjesto), e.clanovi.size);
    if (!e.clanovi.size) this.map.delete(e.id);
    else if (e.vodja === pid) {
      e.vodja = [...e.clanovi.keys()].find((id) => !this.botovi.has(id));
      e.clanovi.get(e.vodja).spreman = true;
    }
    this.objavi();
  }

  pomocnik(e, p, client, msg) {
    const P = Object.hasOwn(POMOCNICI, String(msg.id)) ? POMOCNICI[msg.id] : null;
    if (!P || e.stanje === 'igra') return;
    const id = `pom-${e.id}-${P.id}`;
    const ima = this.botovi.get(id);
    if (!msg.v) {
      if (ima && (ima.vlasnik === p.id || e.vodja === p.id)) this.izadi(id);
      return;
    }
    if (ima) return this.info(client, `${P.ime} već ide s vašom ekipom.`);
    if (e.clanovi.size >= NAJVISE) return this.info(client, `Ekipa je puna (najviše ${NAJVISE}).`);
    if ([...this.botovi.values()].filter((b) => b.vlasnik === p.id).length >= NAJVISE_POMOCNIKA) return this.info(client, `Možeš povesti najviše ${NAJVISE_POMOCNIKA} pomoćnika.`);
    const lv = p.lv || 1;
    this.botovi.set(id, {
      id, bot: P.id, vlasnik: p.id, name: P.ime, dogId: 'moj', eq: P.eq || '', lv, x: 0, y: 0, z: 0, ry: 0, anim: 'idle', region: 'pohod', inst: '',
      kl: P.kl[0], kl2: P.kl[1] || '', r: rangPomocnika(lv), at: osobinePomocnika(P.id, lv),
    });
    const zauzete = [...e.clanovi.values()].map((c) => c.boja);
    e.clanovi.set(id, { spreman: true, boja: [0, 1, 2, 3, 4, 5].find((b) => !zauzete.includes(b)) });
    if (e.zeli < e.clanovi.size) e.zeli = e.clanovi.size;
    // novi pas u ekipi: igrač sam kaže kad kreće
    this.prekini(e);
    e.clanovi.get(p.id).spreman = false;
  }

  /** Pomoćnici koji su upravo u nekom pohodu (samo oni se vide u svijetu). */
  uSvijetu() {
    return [...this.botovi.values()].filter((b) => b.inst);
  }

  laj(pid) {
    this.ekipaOd(pid)?.sim?.laj(pid);
  }

  pokreni(e, now) {
    e.stanje = 'igra';
    e.igrali = true;
    e.kad = 0;
    e.inst = `${e.id}-${++this.br}`;
    const t = e.tocka;
    e.tocka = null;
    e.start = { seed: t ? t.seed : Math.floor(Math.random() * 4294967296), vrsta: e.vrsta, ...(e.vrsta === 'duboka' ? { mjesto: e.mjesto } : {}), razina: t ? t.razina : this.razina(e), izazov: t ? t.izazov : e.izazov };
    e.sim = new PohodSim({ ...e.start, ekipa: e.clanovi.size, ...(t ? { od: t.i, v: t.v, g: t.g } : {}) }, now);
    e.zivo = now;
    e.sig = '';
    e.um = new UmPomocnika(e.sim.L);
    e.umT = now;
    let mj = 1;
    for (const id of e.clanovi.keys()) {
      const b = this.botovi.get(id);
      if (!b) continue;
      b.inst = e.inst;
      e.um.postavi(b, e.sim.i, mj++);
    }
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

  // Pomoćnici se miču samo dok je u pohodu barem jedan pravi igrač. Vraća sve pse za zagonetku.
  vodiPomocnike(e, ljudi, now) {
    const botovi = [...e.clanovi.keys()].map((id) => this.botovi.get(id)).filter(Boolean);
    if (!botovi.length || !ljudi.length) return ljudi;
    const dt = (now - e.umT) / 1000;
    e.umT = now;
    for (const id of e.um.korak(e.sim, botovi, ljudi, dt, now)) {
      e.sim.laj(id);
      for (const m of e.clanovi.keys()) this.host.send(this.klijent(m), { t: 'emote', id, name: this.botovi.get(id).name, kind: 'bark' });
    }
    return [...ljudi, ...botovi];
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
      const psi = this.vodiPomocnike(e, unutra, now);
      if (unutra.length) e.zivo = now;
      else if (now - e.zivo > PRAZAN_MS || (e.sim.kraj && now - e.zivo > 3000)) {
        if (e.stanje === 'igra') {
          e.stanje = 'ceka';
          for (const [id, c] of e.clanovi) c.spreman = id === e.vodja || this.botovi.has(id);
        }
        e.sim = null;
        for (const id of e.clanovi.keys()) if (this.botovi.has(id)) this.botovi.get(id).inst = '';
        continue;
      }
      const bilo = !!e.sim.kraj;
      e.sim.tik(now, psi);
      if (e.sim.kraj && !bilo) {
        // gotovo: ekipa ostaje zajedno i može odmah po novu tamnicu
        e.stanje = 'ceka';
        for (const [id, c] of e.clanovi) c.spreman = this.botovi.has(id);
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
