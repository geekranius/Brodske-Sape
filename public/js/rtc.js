// WebRTC: server u pregledniku (host) i spajanje prijatelja (gost) preko sobe na Cloudflareu.
// Soba služi samo za upoznavanje; igra zatim ide izravno između preglednika (DataChannel).
import { naMomJeziku } from './poruke.js';

const KOD_ZNAKOVI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function noviKodSobe() {
  const b = crypto.getRandomValues(new Uint8Array(6));
  return [...b].map((x) => KOD_ZNAKOVI[x % KOD_ZNAKOVI.length]).join('');
}

export function cistiKod(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .replace(/O/g, '0')
    .replace(/I/g, '1')
    .slice(0, 6);
}

export function ispravanKod(s) {
  return /^[A-HJ-NP-Z2-9]{6}$/.test(s);
}

function wsUrl(base, path) {
  const u = new URL(path, base);
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.toString();
}

const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
async function iceServers(base) {
  try {
    const r = await fetch(new URL('/api/ice', base), { cache: 'no-store' });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j.iceServers) && j.iceServers.length) return j.iceServers;
    }
  } catch {
    /* koristi javni STUN */
  }
  return STUN;
}

// Veza preko DataChannela u obliku koji razumiju Net i GameHost.
function dcLink(dc, pc) {
  const link = {
    send: (obj) => {
      // puna ili zatvorena veza baca grešku; položaj se ionako šalje ponovno za tren
      if (dc.readyState !== 'open') return;
      if (obj?.t === 'state' && dc.bufferedAmount > 262144) return;
      try {
        dc.send(JSON.stringify(obj));
      } catch {
        /* veza se zatvara */
      }
    },
    close: () => {
      try {
        dc.close();
      } catch {
        /* ignore */
      }
      try {
        pc.close();
      } catch {
        /* ignore */
      }
    },
    onmessage: null,
    onclose: null,
    zaostatak: () => dc.bufferedAmount, // bajtovi koji još čekaju slanje
    tisina: () => Date.now() - lastSeen, // koliko se druga strana ne javlja
  };
  let closed = false;
  let zadnjiOtkucaj = Date.now();
  let lastSeen = Date.now();
  let otherAway = false; // druga strana je javila da je u pozadini (mobitel u drugoj aplikaciji)
  // Kad druga strana naglo zatvori karticu, WebRTC to javi tek nakon pola minute.
  // Zato obje strane svake 2 s pošalju "ping"; 10 s tišine znači da veze više nema.
  // Iznimka: strana koja ode u pozadinu javi "bg" i tada se čeka do dvije minute,
  // a strana koja je sama bila u pozadini po povratku ne broji vrijeme dok je spavala.
  const QUIET_MS = 10000;
  const AWAY_QUIET_MS = 120000;
  const raw = (txt) => {
    try {
      if (dc.readyState === 'open') dc.send(txt);
    } catch {
      /* veza se zatvara */
    }
  };
  const beat = setInterval(() => {
    const spavao = Date.now() - zadnjiOtkucaj > 6000; // uspavano računalo ili zamrznuta kartica
    zadnjiOtkucaj = Date.now();
    if (spavao) lastSeen = Date.now();
    // skrivena kartica se i dalje javlja (domaćin u drugoj kartici), ali tuđu tišinu tada ne broji
    if (typeof document !== 'undefined' && document.hidden) return raw('ping');
    if (Date.now() - lastSeen > (otherAway ? AWAY_QUIET_MS : QUIET_MS)) return fin();
    raw('ping');
  }, 2000);
  const onVis = () => {
    if (closed) return;
    if (document.hidden) raw('bg');
    else {
      lastSeen = Date.now();
      raw('fg');
    }
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis);
  const fin = () => {
    if (closed) return;
    closed = true;
    clearInterval(beat);
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis);
    try {
      pc.close();
    } catch {
      /* ignore */
    }
    link.onclose?.();
  };
  dc.onmessage = (ev) => {
    lastSeen = Date.now();
    if (ev.data === 'ping') return;
    if (ev.data === 'bg' || ev.data === 'fg') {
      otherAway = ev.data === 'bg';
      return;
    }
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    link.onmessage?.(msg);
  };
  dc.onclose = fin;
  pc.addEventListener('connectionstatechange', () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') fin();
  });
  return link;
}

// ---------------------------------------------------------------- host
// Drži sobu otvorenom dok je kartica otvorena i za svakog gosta otvara WebRTC vezu.
export class RoomHost {
  constructor({ base, kod, kljuc, verzija, onPeer, onStatus, onPoruka }) {
    this.verzija = verzija || ''; // sobu ne otvara prestara igra (Worker, NAJMANJI_SERVER)
    this.onPoruka = onPoruka || (() => {}); // popis javnih servera: 'spreman', 'javno_ok', 'javno_ne', 'javno_kasnije'
    this.base = base;
    this.kod = kod;
    this.kljuc = kljuc;
    this.onPeer = onPeer; // (link, peerId) => void
    this.onStatus = onStatus || (() => {});
    this.peers = new Map();
    this.ws = null;
    this.stopped = false;
    this.retry = 0;
    this.ice = null;
  }

  async start() {
    // pristup releju zatraži tek prvi gost (newPeer): tko igra sam, ne treba ga
    this.open();
    this.naMrezu = () => this.provjeriSobu();
    window.addEventListener('online', this.naMrezu);
  }

  open() {
    if (this.stopped) return;
    const ws = new WebSocket(wsUrl(this.base, `/signal/${this.kod}?uloga=host&kljuc=${encodeURIComponent(this.kljuc)}&v=${encodeURIComponent(this.verzija)}`));
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.cuo = Date.now();
      clearInterval(this.ping);
      this.ping = setInterval(() => this.provjeriSobu(ws), 30000);
    };
    ws.onmessage = (ev) => {
      this.cuo = Date.now();
      let m;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (m.t === 'spreman' || String(m.t).startsWith('javno_')) this.onPoruka(m);
      if (m.t === 'spreman') this.onStatus('online');
      else if (m.t === 'greska') {
        this.stopped = true;
        this.onStatus('greska', naMomJeziku(m.razlog));
      } else if (m.t === 'zamijenjen') {
        this.stopped = true;
        this.onStatus('greska', 'Ovaj svijet je otvoren u drugoj kartici ili na drugom računalu.');
      } else if (m.t === 'gost') this.newPeer(m.id, !!m.relej);
      else if (m.t === 'signal') this.signal(m.from, m.data);
      else if (m.t === 'gost_otisao') {
        const p = this.peers.get(m.id);
        if (p && !p.open) this.dropPeer(m.id);
      }
    };
    ws.onclose = () => {
      clearInterval(this.ping);
      if (this.stopped) return;
      this.onStatus('ponovno');
      // nakon nekoliko minuta bez uspjeha sve rjeđe: svaki pokušaj troši kvotu poslužitelja
      const wait = Math.min(this.retry < 10 ? 30000 : 300000, 1000 * 2 ** this.retry++);
      clearTimeout(this.opet);
      this.opet = setTimeout(() => this.open(), wait);
    };
  }

  // Nakon promjene mreže ili buđenja računala veza sa sobom zna ostati „otvorena” a mrtva, pa se nitko
  // novi ne može spojiti. Soba na ping odmah odgovara: bez odgovora se otvara nova veza.
  provjeriSobu(ws = this.ws, cekaj = 8000) {
    if (this.stopped || !ws || ws !== this.ws || ws.readyState !== 1) return;
    const poslano = Date.now();
    ws.send('{"t":"ping"}');
    clearTimeout(this.odgovor);
    this.odgovor = setTimeout(() => {
      if (this.stopped || ws !== this.ws || this.cuo >= poslano) return;
      ws.onclose = ws.onmessage = null;
      ws.close();
      clearInterval(this.ping);
      this.onStatus('ponovno');
      this.open();
    }, cekaj);
  }

  sendSig(to, data) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'signal', to, data }));
  }

  posalji(obj) {
    if (this.ws?.readyState !== 1) return false;
    this.ws.send(JSON.stringify(obj));
    return true;
  }

  // relej: javni server. Veza ide preko Cloudflareova releja, pa igrači i domaćin jedni drugima ne vide IP adresu.
  async newPeer(id, relej = false) {
    // TURN pristupni podaci vrijede nekoliko sati, a server (npr. node host.mjs) radi danima.
    if (Date.now() - (this.iceAt || 0) > 60 * 60 * 1000) {
      this.ice = await iceServers(this.base);
      this.iceAt = Date.now();
    }
    const pc = new RTCPeerConnection({ iceServers: this.ice || STUN, iceTransportPolicy: relej ? 'relay' : 'all' });
    const dc = pc.createDataChannel('igra', { ordered: true });
    const peer = { pc, dc, open: false, pending: [], remoteSet: false };
    this.peers.set(id, peer);
    pc.onicecandidate = (e) => {
      if (e.candidate) this.sendSig(id, { ice: e.candidate.toJSON() });
    };
    dc.onopen = () => {
      peer.open = true;
      clearTimeout(peer.timer);
      const link = dcLink(dc, pc);
      this.onPeer(link, id); // postavlja link.onmessage i link.onclose
      // kad se veza zatvori, makni gosta s popisa
      const userClose = link.onclose;
      link.onclose = () => {
        this.peers.delete(id);
        userClose?.();
      };
    };
    peer.timer = setTimeout(() => {
      if (!peer.open) this.dropPeer(id);
    }, 25000);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    this.sendSig(id, { sdp: pc.localDescription.toJSON() });
  }

  async signal(from, data) {
    const peer = this.peers.get(from);
    if (!peer || !data) return;
    try {
      if (data.sdp && data.sdp.type === 'answer') {
        await peer.pc.setRemoteDescription(data.sdp);
        peer.remoteSet = true;
        for (const c of peer.pending) await peer.pc.addIceCandidate(c).catch(() => {});
        peer.pending = [];
      } else if (data.ice) {
        if (peer.remoteSet) await peer.pc.addIceCandidate(data.ice).catch(() => {});
        else peer.pending.push(data.ice);
      }
    } catch (err) {
      console.warn('[rtc] signal', err);
    }
  }

  dropPeer(id) {
    const p = this.peers.get(id);
    if (!p) return;
    this.peers.delete(id);
    clearTimeout(p.timer);
    try {
      p.pc.close();
    } catch {
      /* ignore */
    }
  }

  stop() {
    this.stopped = true;
    clearInterval(this.ping);
    clearTimeout(this.opet);
    clearTimeout(this.odgovor);
    if (this.naMrezu) window.removeEventListener('online', this.naMrezu);
    try {
      this.ws?.close();
    } catch {
      /* ignore */
    }
    for (const id of [...this.peers.keys()]) this.dropPeer(id);
  }
}

// ---------------------------------------------------------------- gost
// Spoji se na server po kodu sobe. Vraća vezu za Net.attach(). javni: s popisa, pa poruke ne spominju prijatelja.
export async function spojiNaSobu(base, kod, timeoutMs = 20000, javni = false) {
  const ice = await iceServers(base);
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl(base, `/signal/${kod}?uloga=gost`));
    let pc = null;
    let done = false;
    let remoteSet = false;
    let relej = false;
    const pending = [];
    const fail = (msg) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      try {
        pc?.close();
      } catch {
        /* ignore */
      }
      reject(new Error(msg));
    };
    const timer = setTimeout(
      () => fail(javni ? 'Javni server se ne javlja. Odaberi drugi ili igraj na svom.' : 'Veza s prijateljevim serverom nije uspjela. Možda vaša mreža blokira izravne veze; probajte s druge mreže ili mobilnog interneta.'),
      timeoutMs
    );
    const sendSig = (data) => ws.readyState === 1 && ws.send(JSON.stringify({ t: 'signal', data }));
    ws.onmessage = async (ev) => {
      let m;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (m.t === 'dobrodosao') relej = !!m.relej;
      if (javni && (m.t === 'nema_hosta' || m.t === 'host_otisao')) return fail('Ovaj server se upravo ugasio. Odaberi drugi ili igraj na svom.');
      if (m.t === 'nema_hosta' || m.t === 'greska') return fail(naMomJeziku(m.razlog) || 'Soba nije dostupna.');
      if (m.t === 'host_otisao') return fail('Prijatelj je ugasio server.');
      if (m.t !== 'signal' || !m.data) return;
      try {
        if (m.data.sdp && m.data.sdp.type === 'offer') {
          pc = new RTCPeerConnection({ iceServers: ice, iceTransportPolicy: relej ? 'relay' : 'all' });
          pc.onicecandidate = (e) => {
            if (e.candidate) sendSig({ ice: e.candidate.toJSON() });
          };
          pc.ondatachannel = (e) => {
            const dc = e.channel;
            const ready = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              const link = dcLink(dc, pc);
              // soba više ne treba; veza ide izravno
              setTimeout(() => ws.close(), 1000);
              resolve(link);
            };
            if (dc.readyState === 'open') ready();
            else dc.onopen = ready;
          };
          await pc.setRemoteDescription(m.data.sdp);
          remoteSet = true;
          for (const c of pending) await pc.addIceCandidate(c).catch(() => {});
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendSig({ sdp: pc.localDescription.toJSON() });
        } else if (m.data.ice) {
          if (remoteSet && pc) await pc.addIceCandidate(m.data.ice).catch(() => {});
          else pending.push(m.data.ice);
        }
      } catch (err) {
        fail('Greška pri spajanju: ' + err.message);
      }
    };
    ws.onerror = () => fail('Ne mogu doći do sobe. Provjeri internetsku vezu.');
    ws.onclose = () => {
      if (!done) fail('Soba je zatvorila vezu.');
    };
  });
}
