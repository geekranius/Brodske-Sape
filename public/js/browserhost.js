// Server igre koji radi u ovoj kartici preglednika.
// Napredak se sprema u IndexedDB (i po želji na Google Drive), prijatelji se spajaju kodom sobe.
import { GameHost, provjeriUlaznicu } from './hostcore.js';
import { RoomHost } from './rtc.js';
import { putWorld, worldUpdated, exportJson } from './worldstore.js';
import { HostBridge } from './hostbridge.js';
import { Opterecenje, procijeniOvdje } from './kapacitet.js';
import { IGRACA_NAJVISE } from './javno.js';
import { naMomJeziku } from './poruke.js';

const JAVI_RAZMAK = 16000; // popis javnih servera: promjene najviše jednom u 16 s
const JAVI_OPET = 120000; // i javljanje da server još radi

export class BrowserHost {
  constructor({ world, base, racunBase, lokalniRacun, version, drive, onStatus, onPlayers, samoServer = false, procjena = 0, onJavno }) {
    this.procjena = procjena || procijeniOvdje(samoServer);
    this.onJavno = onJavno || (() => {}); // ('ok' | 'ne' | 'kasnije' | 'privatno', tekst)
    this.world = world;
    this.base = base;
    this.drive = drive;
    this.onStatus = onStatus || (() => {});
    this.onPlayers = onPlayers || (() => {});
    this.driveState = world.drive?.fileId ? 'ok' : '';
    this.host = new GameHost({
      najvise: this.granica(),
      store: world.progress,
      svijet: world.svijet,
      onSvijet: () => this.saveSoon(),
      version,
      onSave: () => this.saveSoon(),
      lobbyExtra: () => ({ serverName: world.name, mode: 'browser', room: world.room, lan: [] }),
      // most za Šapa po šapa preko Cloudflarea (isti API za aplikaciju kao Node server)
      onExtra: (client, msg) => this.bridge.handle(client, msg),
      joinExtra: (dogId) => this.bridge.joinExtra(dogId),
      // korisnički računi: ime i napredak igrača dolaze s računa, server samo provjerava ulaznicu
      verifyTicket: racunBase ? (u) => provjeriUlaznicu(racunBase, u, world.room) : null,
      lokalniRacun,
    });
    this.bridge = new HostBridge({ base, world, host: this.host, onSave: () => this.saveSoon() });
    // obavijesti lobby kad se netko spoji ili ode
    const orig = this.host.broadcastLobby.bind(this.host);
    this.host.broadcastLobby = () => {
      orig();
      this.onPlayers(this.host.joinedPlayers());
      this.javiPopisu();
    };
    this.veze = new Set();
    this.opterecenje = new Opterecenje();
    const takt = this.host.tick.bind(this.host);
    this.host.tick = () => {
      const t = performance.now();
      takt();
      if (!this.host.players.size) return;
      if (this.opterecenje.otkucaj(t, performance.now() - t, () => [...this.veze].map((l) => l.zaostatak?.() || 0))) {
        this.host.pauza = this.opterecenje.puno;
        this.javiPopisu();
      }
    };
    this.room = null;
  }

  /** Najviše igrača: što je domaćin odabrao ili, bez odabira, što ovo računalo može. */
  granica() {
    const n = this.world.najvise || this.procjena;
    return Math.max(2, Math.min(IGRACA_NAJVISE, n));
  }

  get javno() {
    return this.world.javno === true || (this.world.javno === undefined && !!this.stalno);
  }

  /** Promjena postavki servera, i dok radi. */
  async postavi(o) {
    Object.assign(this.world, o);
    this.host.postaviGranicu(this.granica());
    this.host.postaviJavno(this.javno);
    this.javiPopisu(true);
    await this.flush();
  }

  // ---------------------------------------------------------------- popis javnih servera
  javiPopisu(odmah = false) {
    if (!this.room || (!this.javno && !this.naPopisu)) return;
    clearTimeout(this.javiTimer);
    if (!this.javno) {
      this.naPopisu = false;
      this.room.posalji({ t: 'javno', javno: false });
      this.onJavno('privatno');
      return;
    }
    const cekaj = odmah ? 0 : Math.max(0, (this.javljeno || 0) + JAVI_RAZMAK - Date.now());
    this.javiTimer = setTimeout(() => {
      this.javljeno = Date.now();
      this.naPopisu = true;
      const igraca = this.host.players.size;
      this.room?.posalji({ t: 'javno', javno: true, ime: this.world.javnoIme || this.world.name, igraca, najvise: this.host.pauza ? Math.min(igraca, this.host.najvise) : this.host.najvise, verzija: this.host.version });
      this.javiTimer = setTimeout(() => this.javiPopisu(true), JAVI_OPET);
    }, cekaj);
  }

  porukaPopisa(m) {
    if (m.t === 'spreman') {
      // server koji je autor igre stavio na naslovnicu javan je i bez odabira
      this.stalno = !!m.stalno;
      this.host.postaviJavno(this.javno);
      this.naPopisu = this.stalno;
      this.javiPopisu(true);
    } else if (m.t === 'javno_ok') this.onJavno('ok', m.ime);
    else if (m.t === 'javno_kasnije') {
      this.onJavno('kasnije');
      this.javiPopisu();
    } else if (m.t === 'javno_ne') {
      // nije na popisu: server radi dalje kao privatan, dok domaćin ne promijeni postavke
      clearTimeout(this.javiTimer);
      this.naPopisu = false;
      this.world.javno = false;
      this.host.postaviJavno(false);
      this.onJavno('ne', naMomJeziku(m.razlog));
    }
  }

  start() {
    if (this.base) {
      this.room = new RoomHost({
        base: this.base,
        kod: this.world.room,
        kljuc: this.world.hostKey,
        verzija: this.host.version,
        onPeer: (link, peerId) => this.addPeer(link, peerId),
        onStatus: (s, text) => this.onStatus(s, text),
        onPoruka: (m) => this.porukaPopisa(m),
      });
      this.room.start().catch((err) => this.onStatus('greska', err.message));
    } else {
      this.onStatus('lokalno');
    }
    // stari most po svijetu treba samo bez računa (s računima je veza sa Šapa po šapa na računu igrača)
    if (!this.host.accounts) this.bridge.start();
    this.onUnload = () => this.flush();
    window.addEventListener('pagehide', this.onUnload);
    // zauzet preglednik zna preskočiti pagehide; prije toga još stigne zadnje što je igra poslala
    this.onBeforeunload = () => setTimeout(this.onUnload);
    window.addEventListener('beforeunload', this.onBeforeunload);
  }

  addPeer(link, peerId) {
    const client = this.host.connect(link, { ip: 'rtc:' + peerId });
    link.onmessage = (msg) => this.host.receive(client, msg);
    this.veze.add(link);
    link.onclose = () => {
      this.veze.delete(link);
      this.host.disconnect(client);
    };
  }

  // Veza za igrača koji sjedi za ovim računalom (bez mreže).
  localLink() {
    const clone = (o) => JSON.parse(JSON.stringify(o));
    let client = null;
    const link = {
      send: (obj) => {
        const c = clone(obj);
        queueMicrotask(() => client && this.host.receive(client, c));
      },
      close: () => {
        if (client) this.host.disconnect(client);
      },
      onmessage: null,
      onclose: null,
    };
    let closed = false;
    client = this.host.connect(
      {
        send: (obj) => {
          const c = clone(obj);
          queueMicrotask(() => !closed && link.onmessage?.(c));
        },
        close: () => {
          if (closed) return;
          closed = true;
          queueMicrotask(() => link.onclose?.());
        },
      },
      { local: true, ip: 'lokalno' }
    );
    return link;
  }

  get guestCount() {
    return this.host.players.size;
  }

  saveSoon() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 1500);
    clearTimeout(this.driveTimer);
    this.driveTimer = setTimeout(() => this.syncDrive().catch(() => {}), 60000);
  }

  async flush() {
    clearTimeout(this.saveTimer);
    this.world.updated = worldUpdated(this.world.progress);
    try {
      await putWorld(this.world);
    } catch (err) {
      console.warn('[svijet] spremanje nije uspjelo', err);
    }
  }

  // Pošalji svijet na Google Drive ako je igrač prijavljen.
  async syncDrive() {
    if (!this.drive?.available || !this.world.drive?.enabled) return false;
    if (!this.drive.signedIn) {
      this.driveState = 'prijava';
      this.onStatus('drive', 'prijava');
      return false;
    }
    await this.flush();
    try {
      const id = await this.drive.upload(this.world.name, exportJson(this.world), this.world.drive.fileId);
      this.world.drive = { ...this.world.drive, fileId: id, synced: Date.now() };
      await putWorld(this.world);
      this.driveState = 'ok';
      this.onStatus('drive', 'ok');
      return true;
    } catch (err) {
      this.driveState = 'greska';
      this.onStatus('drive', 'greska', err.message);
      return false;
    }
  }

  async stop() {
    window.removeEventListener('pagehide', this.onUnload);
    window.removeEventListener('beforeunload', this.onBeforeunload);
    clearTimeout(this.javiTimer);
    this.room?.stop();
    this.room = null;
    this.bridge.stop();
    this.host.stop();
    await this.flush();
    await this.syncDrive().catch(() => {});
  }
}
