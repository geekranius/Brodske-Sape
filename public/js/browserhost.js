// Server igre koji radi u ovoj kartici preglednika.
// Napredak se sprema u IndexedDB (i po želji na Google Drive), prijatelji se spajaju kodom sobe.
import { GameHost, provjeriUlaznicu } from './hostcore.js';
import { RoomHost } from './rtc.js';
import { putWorld, worldUpdated, exportJson } from './worldstore.js';
import { HostBridge } from './hostbridge.js';

export class BrowserHost {
  constructor({ world, base, racunBase, lokalniRacun, version, drive, onStatus, onPlayers }) {
    this.world = world;
    this.base = base;
    this.drive = drive;
    this.onStatus = onStatus || (() => {});
    this.onPlayers = onPlayers || (() => {});
    this.driveState = world.drive?.fileId ? 'ok' : '';
    this.host = new GameHost({
      store: world.progress,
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
    };
    this.room = null;
  }

  start() {
    if (this.base) {
      this.room = new RoomHost({
        base: this.base,
        kod: this.world.room,
        kljuc: this.world.hostKey,
        onPeer: (link, peerId) => this.addPeer(link, peerId),
        onStatus: (s, text) => this.onStatus(s, text),
      });
      this.room.start().catch((err) => this.onStatus('greska', err.message));
    } else {
      this.onStatus('lokalno');
    }
    // stari most po svijetu treba samo bez računa (s računima je veza sa Šapa po šapa na računu igrača)
    if (!this.host.accounts) this.bridge.start();
    this.onUnload = () => this.flush();
    window.addEventListener('pagehide', this.onUnload);
  }

  addPeer(link, peerId) {
    const client = this.host.connect(link, { ip: 'rtc:' + peerId });
    link.onmessage = (msg) => this.host.receive(client, msg);
    link.onclose = () => this.host.disconnect(client);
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
    this.room?.stop();
    this.bridge.stop();
    this.host.stop();
    await this.flush();
    await this.syncDrive().catch(() => {});
  }
}
