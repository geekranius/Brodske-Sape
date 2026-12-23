// Sportski svijet na serveru: sobe u kojima se skupljaju igrači, tko je u kojoj ekipi, početak i kraj.
// Samu igru računa jedan igrač (voditelj), a server drugima samo prenosi njegove poruke. Ako voditelj
// ode ili mu pukne veza, voditelj postane sljedeći igrač i igra ide dalje. Zato novi sport ovdje ne treba ništa.
import { SPORT } from './sport-popis.js';
import { cistiPostavke, cistiStatse, mjestaZaIgrace, sloziSastav, zapreka } from './sport-logika.js';

const NAJVISE_SOBA = 40;
const PORUKA_MAX = 1800; // znakova u jednoj poruci igre
const ODBROJ = 4000; // ms od „Kreni” do početka
const PRAZNO = 8000; // toliko dugo čekamo igrača kojem je pukla veza

export class SportHost {
  constructor(host, sat = () => Date.now()) {
    this.host = host;
    this.sat = sat;
    this.sobe = new Map();
    this.broj = 0;
  }

  regija(soba) {
    return SPORT[soba.sport].region || 'divljina';
  }
  sobaOd(id) {
    for (const s of this.sobe.values()) if (s.igraci.some((i) => i.id === id)) return s;
    return null;
  }
  klijent(id) {
    for (const c of this.host.clients) if (!c.closed && c.player?.id === id) return c;
    return null;
  }
  svima(soba, msg, osim = null) {
    for (const i of soba.igraci) if (i.id !== osim) this.host.send(this.klijent(i.id), msg);
  }
  /** Kako soba izgleda drugima (bez statsa). */
  opis(s) {
    return { id: s.id, sport: s.sport, faza: s.faza, p: s.p, domacin: s.domacin, igraci: s.igraci.map((i) => ({ id: i.id, ime: i.ime, dogId: i.dogId, ekipa: i.ekipa })), max: mjestaZaIgrace(SPORT[s.sport], s.p) };
  }
  /** Popis soba svima u istom kraju. */
  objavi(regija) {
    const l = [...this.sobe.values()].filter((s) => this.regija(s) === regija).map((s) => this.opis(s));
    for (const c of this.host.clients) if (!c.closed && c.player?.region === regija) this.host.send(c, { t: 'sport', a: 'sobe', l });
  }

  receive(client, msg) {
    const p = client.player;
    if (!p) return;
    const ne = (razlog) => this.host.send(client, { t: 'sport', a: 'ne', razlog });
    const moja = this.sobaOd(p.id);
    switch (msg.a) {
      case 'stanje':
        return this.host.send(client, { t: 'sport', a: 'sobe', l: [...this.sobe.values()].filter((s) => this.regija(s) === p.region).map((s) => this.opis(s)) });
      case 'otvori': {
        const def = Object.hasOwn(SPORT, String(msg.sport)) ? SPORT[msg.sport] : null;
        if (!def || (def.region || 'divljina') !== p.region) return;
        if (moja) this.izasao(p.id);
        if (this.sobe.size >= NAJVISE_SOBA) return ne('Trenutno se igra previše utakmica. Pokušaj za minutu.');
        const s = { id: `sp${(++this.broj).toString(36)}`, sport: def.id, faza: 'ceka', p: cistiPostavke(def, msg.p), domacin: p.id, igraci: [this.igrac(p, msg, 0)] };
        this.sobe.set(s.id, s);
        return this.objavi(p.region);
      }
      case 'udji': {
        const s = this.sobe.get(String(msg.id));
        if (!s || this.regija(s) !== p.region) return ne('Ta igra više ne postoji.');
        if (s === moja) return;
        if (s.faza !== 'ceka') return ne('Ova igra je već počela. Pričekaj sljedeću ili otvori svoju.');
        if (s.igraci.length >= mjestaZaIgrace(SPORT[s.sport], s.p)) return ne('Ekipe su pune.');
        if (moja) this.izasao(p.id);
        s.igraci.push(this.igrac(p, msg, this.praznija(s)));
        return this.objavi(p.region);
      }
      case 'ekipa': {
        const i = moja?.faza === 'ceka' && moja.igraci.find((x) => x.id === p.id);
        if (!i || SPORT[moja.sport].ekipe !== 2 || moja.p.nacin !== 'igraci') return;
        const e = msg.ekipa === 1 ? 1 : 0;
        if (moja.igraci.filter((x) => x.ekipa === e && x !== i).length >= moja.p.po) return ne('Ta ekipa je puna.');
        i.ekipa = e;
        return this.objavi(p.region);
      }
      case 'postavke': {
        if (!moja || moja.faza !== 'ceka' || moja.domacin !== p.id) return;
        const def = SPORT[moja.sport];
        const novo = cistiPostavke(def, { ...moja.p, ...(msg.p && typeof msg.p === 'object' ? msg.p : {}) });
        if (mjestaZaIgrace(def, novo) < moja.igraci.length) return ne('Već vas je više nego što bi stalo.');
        moja.p = novo;
        this.razvrstaj(moja);
        return this.objavi(p.region);
      }
      case 'kreni': {
        if (!moja || moja.faza !== 'ceka' || moja.domacin !== p.id) return;
        const def = SPORT[moja.sport];
        const z = zapreka(def, moja.p, moja.igraci);
        if (z) return ne(z);
        moja.faza = 'igra';
        moja.sjeme = Math.floor(Math.random() * 1e9);
        moja.voditelj = p.id;
        moja.pocinje = this.sat() + ODBROJ;
        moja.sastav = sloziSastav(def, moja.p, moja.igraci, moja.sjeme);
        this.svima(moja, { t: 'sport', a: 'pocni', id: moja.id, sport: moja.sport, p: moja.p, sjeme: moja.sjeme, sastav: moja.sastav, voditelj: moja.voditelj, za: ODBROJ });
        return this.objavi(p.region);
      }
      case 'd': {
        // poruka igre: svima u sobi, ili samo jednom (kome). Server je ne čita.
        if (!moja || moja.faza !== 'igra' || msg.d == null || typeof msg.d !== 'object') return;
        if (JSON.stringify(msg.d).length > PORUKA_MAX) return;
        const out = { t: 'sport', a: 'd', od: p.id, d: msg.d };
        if (msg.kome) return moja.igraci.some((i) => i.id === msg.kome) ? this.host.send(this.klijent(msg.kome), out) : undefined;
        return this.svima(moja, out, p.id);
      }
      case 'kraj': {
        if (!moja || moja.faza !== 'igra' || moja.voditelj !== p.id) return;
        const rez = msg.rez && typeof msg.rez === 'object' && JSON.stringify(msg.rez).length <= PORUKA_MAX ? msg.rez : {};
        this.svima(moja, { t: 'sport', a: 'kraj', id: moja.id, rez });
        // ostaju zajedno: domaćin može odmah pokrenuti novu
        moja.faza = 'ceka';
        moja.sastav = null;
        return this.objavi(p.region);
      }
      case 'izadi':
        this.izasao(p.id);
        break;
      default:
    }
  }

  igrac(p, msg, ekipa) {
    return { id: p.id, ime: p.name, dogId: p.dogId, ekipa, s: cistiStatse(msg.s) };
  }
  praznija(s) {
    if (SPORT[s.sport].ekipe !== 2 || s.p.nacin !== 'igraci') return 0;
    const n = (e) => s.igraci.filter((i) => i.ekipa === e).length;
    return n(1) < n(0) ? 1 : 0;
  }
  /** Nakon promjene postavki nitko ne smije ostati u prepunoj ekipi. */
  razvrstaj(s) {
    const svi = s.igraci;
    if (SPORT[s.sport].ekipe !== 2 || s.p.nacin !== 'igraci') for (const i of svi) i.ekipa = 0;
    else for (const e of [0, 1]) {
      const u = svi.filter((i) => i.ekipa === e);
      for (const i of u.slice(s.p.po)) i.ekipa = 1 - e;
    }
  }

  /** Igrač je izašao iz sobe, iz kraja ili s servera. */
  izasao(id) {
    const s = this.sobaOd(id);
    if (!s) return;
    s.igraci = s.igraci.filter((i) => i.id !== id);
    this.host.send(this.klijent(id), { t: 'sport', a: 'van', id: s.id });
    if (!s.igraci.length) this.sobe.delete(s.id);
    else {
      if (s.domacin === id) s.domacin = s.igraci[0].id;
      if (s.faza === 'igra') {
        if (s.voditelj === id) s.voditelj = s.igraci[0].id;
        this.svima(s, { t: 'sport', a: 'otisao', id, voditelj: s.voditelj });
      }
    }
    this.objavi(this.regija(s));
  }

  tik() {
    const sad = this.sat();
    for (const s of [...this.sobe.values()]) {
      for (const i of [...s.igraci]) {
        const p = [...this.host.players.values()].find((x) => x.id === i.id);
        if (!p || p.region !== this.regija(s) || (p.away && sad - (p.awayFrom || sad) > PRAZNO)) this.izasao(i.id);
      }
    }
  }
}
