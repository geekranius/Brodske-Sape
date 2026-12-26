// Mrežni klijent igre. Ista pravila poruka za tri vrste veze:
//  • WebSocket do Node servera (LAN / vlastiti server)
//  • lokalna veza do servera u ovoj kartici (host u pregledniku)
//  • WebRTC kanal do prijateljevog preglednika (spajanje kodom sobe)
import { cuvar } from './sigurno.js';
import { naMomJeziku } from './poruke.js';
import { imaPsovku, imeUredu, ocistiImena, zabranjeno } from './filter.js';
import { devSpremi } from './developer.js';

/** Poruke domaćina stižu na hrvatskom; `izvorno` ostaje za prepoznavanje razloga. */
function prevediPoruku(msg) {
  for (const k of ['text', 'reason']) {
    if (typeof msg[k] !== 'string' || !msg[k]) continue;
    msg.izvorno = msg[k];
    msg[k] = naMomJeziku(msg[k]);
  }
  return msg;
}

/** Zadnja provjera kod primatelja: stariji ili tuđi server možda ne provjerava ništa. */
function smijeSePokazati(msg) {
  if (msg.t === 'chat') {
    if (!imeUredu(msg.name)) msg.name = 'Igrač';
    return !zabranjeno(msg.text);
  }
  if (msg.t === 'sys') return !imaPsovku(msg.text);
  // napredak je igračev vlastiti i velik
  for (const k in msg) if (k !== 'progress' && k !== 'stari') ocistiImena(msg[k], 1, k === 'moj' ? 'Pas' : 'Igrač');
  if (typeof msg.name === 'string' && !imeUredu(msg.name)) msg.name = 'Igrač';
  return true;
}

export class Net {
  constructor() {
    this.link = null;
    this.handlers = new Map();
    this.connected = false;
    this.kind = '';
    // korisnički račun (racun.js): kad je igra pokrenuta s računom, napredak i Šapa po šapa idu na račun
    this.racun = null;
  }

  get viaRacun() {
    return !!this.racun?.game;
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type).push(fn);
    return this;
  }

  off(type, fn) {
    const list = this.handlers.get(type);
    if (!list) return this;
    const i = list.indexOf(fn);
    if (i >= 0) list.splice(i, 1);
    return this;
  }

  emit(type, data) {
    const list = this.handlers.get(type);
    // greška u jednom slušatelju ne smije progutati poruku ostalima
    if (list) for (const fn of [...list]) cuvar.korak(`poruka ${type}`, () => fn(data));
  }

  // Spoji gotovu vezu: { send(obj), close(), onmessage(obj), onclose() }.
  attach(link, kind) {
    this.link = link;
    this.kind = kind;
    this.connected = true;
    link.onmessage = (msg) => {
      if (this.link === link && msg && typeof msg.t === 'string' && smijeSePokazati(msg)) this.emit(msg.t, msg.t === 'chat' && !msg.poziv ? msg : prevediPoruku(msg));
    };
    link.onclose = () => {
      if (this.link !== link) return;
      this.connected = false;
      this.link = null;
      this.emit('disconnected', { kind });
    };
    this.send({ t: 'hello' });
  }

  // Prekini vezu bez poruke "veza prekinuta" (npr. kad igrač sam promijeni server).
  detach() {
    const l = this.link;
    this.link = null;
    this.connected = false;
    try {
      l?.close();
    } catch {
      /* ignore */
    }
  }

  connect(url) {
    return new Promise((resolve, reject) => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(url || `${proto}://${location.host}/ws`);
      let settled = false;
      const link = {
        send: (obj) => ws.readyState === 1 && ws.send(JSON.stringify(obj)),
        close: () => ws.close(),
        onmessage: null,
        onclose: null,
      };
      ws.onopen = () => {
        settled = true;
        this.attach(link, 'ws');
        resolve();
      };
      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        link.onmessage?.(msg);
      };
      ws.onclose = () => {
        link.onclose?.();
        if (!settled) {
          settled = true;
          reject(new Error('Veza sa serverom nije uspostavljena.'));
        }
      };
      ws.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error('Ne mogu se spojiti na server.'));
        }
      };
      setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            ws.close();
          } catch {
            /* ignore */
          }
          reject(new Error('Server ne odgovara.'));
        }
      }, 6000);
    });
  }

  send(obj) {
    if (this.link && this.connected) this.link.send(obj);
  }

  // nastavak: ključ koji je server dao kod zadnjeg ulaska; s njim se nakon pukle veze vraća isti pas
  join(name, dogId, password = '', ulaznica = '', moj = null, nastavak = '') {
    this.send({ t: 'join', name, dogId, password, ulaznica, ...(moj ? { moj } : {}), ...(nastavak ? { nastavak } : {}), v: this.verzija || '?', potvrde: 1, dio: 1 });
  }

  state(x, y, z, ry, anim, region = 'brod', eq = '', pet = '', lv = 0, sl = 0, uk = '') {
    this.send({ t: 'state', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(z * 100) / 100, ry: Math.round(ry * 1000) / 1000, anim, region, eq, pet, lv, sl, uk });
  }

  linkCode() {
    if (this.viaRacun) this.racun.linkCode();
    else this.send({ t: 'link_code' });
  }

  unlink() {
    if (this.viaRacun) this.racun.unlink();
    else this.send({ t: 'unlink' });
  }

  rewardAck(ids) {
    if (this.viaRacun) this.racun.rewardAck(ids);
    else this.send({ t: 'reward_ack', ids });
  }

  chat(text) {
    this.send({ t: 'chat', text });
  }

  /** Gotova poruka (javno.js); na javnom serveru drugih nema. */
  fraza(id) {
    this.send({ t: 'chat', fraza: id });
  }

  /** Domaćin izbacuje igrača sa svog servera. */
  izbaci(id) {
    this.send({ t: 'izbaci', id });
  }

  emote(kind) {
    this.send({ t: 'emote', kind });
  }

  // moć psa: bljesak vide svi u regiji, a pjesma (m, sec, r) pomaže čoporu
  moc(o) {
    this.send({ t: 'moc', ...o });
  }

  /** Zvjezdani zadatak koji vodi ovaj pas (s = null: više ga ne vodi). */
  zvijezde(k, s) {
    this.send({ t: 'zvj', k, s });
  }

  saveProgress(data) {
    // developerski napredak na maksimumu nikad ne ide na račun ni na server
    if (data?.dev) return devSpremi(data);
    if (this.viaRacun) this.racun.save(data);
    else this.send({ t: 'progress', data });
  }

  leave() {
    this.send({ t: 'leave' });
  }

  /** Igrač sam izlazi: server odmah oslobodi psa, a poruke „veza prekinuta” nema. */
  odlazak() {
    this.leave();
    const l = this.link;
    this.link = null;
    this.connected = false;
    // server zatvori vezu čim primi poruku; ako ne stigne, zatvori je igra
    if (l) setTimeout(() => l.close(), 1500);
  }
}
