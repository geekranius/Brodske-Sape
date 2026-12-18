// WebSocket klijent.
export class Net {
  constructor() {
    this.ws = null;
    this.handlers = new Map();
    this.connected = false;
    this.wantClose = false;
  }

  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, []);
    this.handlers.get(type).push(fn);
    return this;
  }

  emit(type, data) {
    const list = this.handlers.get(type);
    if (list) for (const fn of list) fn(data);
  }

  connect() {
    return new Promise((resolve, reject) => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws';
      const ws = new WebSocket(`${proto}://${location.host}/ws`);
      this.ws = ws;
      let settled = false;
      ws.onopen = () => {
        this.connected = true;
        this.send({ t: 'hello' });
        resolve();
      };
      ws.onmessage = (ev) => {
        let msg;
        try {
          msg = JSON.parse(ev.data);
        } catch {
          return;
        }
        this.emit(msg.t, msg);
      };
      ws.onclose = () => {
        this.connected = false;
        this.emit('disconnected', {});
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
        if (!settled && !this.connected) {
          settled = true;
          reject(new Error('Server ne odgovara.'));
        }
      }, 6000);
    });
  }

  send(obj) {
    if (this.ws && this.ws.readyState === 1) {
      this.ws.send(JSON.stringify(obj));
    }
  }

  join(name, dogId, password = '') {
    this.send({ t: 'join', name, dogId, password });
  }

  state(x, y, z, ry, anim, region = 'brod', eq = '') {
    this.send({ t: 'state', x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, z: Math.round(z * 100) / 100, ry: Math.round(ry * 1000) / 1000, anim, region, eq });
  }

  linkCode() {
    this.send({ t: 'link_code' });
  }

  unlink() {
    this.send({ t: 'unlink' });
  }

  rewardAck(ids) {
    this.send({ t: 'reward_ack', ids });
  }

  chat(text) {
    this.send({ t: 'chat', text });
  }

  emote(kind) {
    this.send({ t: 'emote', kind });
  }

  saveProgress(data) {
    this.send({ t: 'progress', data });
  }

  leave() {
    this.send({ t: 'leave' });
  }
}
