// Brodske Šape - LAN multiplayer server
// Bez vanjskih paketa: Node http + vlastita WebSocket implementacija.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const DOG_IDS = ['roxy', 'mo', 'koda', 'rexe'];
const SPAWN = { x: 0, y: 0, z: 20, ry: Math.PI };
const LIMIT = { minX: -125, maxX: 125, minZ: -125, maxZ: 160 };

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

// ---------------------------------------------------------------- progress
fs.mkdirSync(DATA_DIR, { recursive: true });
let progressStore = {};
try {
  progressStore = JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'));
} catch {
  progressStore = {};
}
let saveTimer = null;
function scheduleSave() {
  if (saveTimer) return;
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    const tmp = PROGRESS_FILE + '.tmp';
    try {
      await fsp.writeFile(tmp, JSON.stringify(progressStore, null, 2));
      await fsp.rename(tmp, PROGRESS_FILE);
    } catch (err) {
      console.warn('[progress] spremanje nije uspjelo:', err.message);
    }
  }, 600);
}

// ---------------------------------------------------------------- http
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/status') {
      const body = JSON.stringify({
        ok: true,
        players: [...players.values()].map((p) => ({ name: p.name, dogId: p.dogId })),
        dogs: DOG_IDS,
      });
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
      res.end(body);
      return;
    }
    /* Napredak psa za Paw to Paw (samo citanje, javno kao i /api/status): /api/progress/<dogId> */
    const prog = url.pathname.match(/^\/api\/progress\/([a-z]+)$/);
    if (prog) {
      const dogId = prog[1];
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' });
      if (!DOG_IDS.includes(dogId)) return res.end(JSON.stringify({ error: 'unknown dog' }));
      const row = progressStore[dogId];
      return res.end(JSON.stringify(row ? { dogId, name: row.name, data: row.data, updated: row.updated } : { dogId, name: null, data: null, updated: 0 }));
    }

    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    const filePath = path.join(PUBLIC_DIR, path.normalize(pathname).replace(/^([/\\])+/, ''));
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    const stat = await fsp.stat(filePath).catch(() => null);
    if (!stat || stat.isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Nema te datoteke.');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'content-type': MIME[ext] || 'application/octet-stream',
      'content-length': stat.size,
      'cache-control': ext === '.html' ? 'no-cache' : 'no-cache',
    });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500).end('Server error');
    console.error(err);
  }
});

// ---------------------------------------------------------------- websocket
const clients = new Set();
const players = new Map();

function encodeFrame(opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[1] = 127;
    header.writeUInt32BE(Math.floor(len / 4294967296), 2);
    header.writeUInt32BE(len % 4294967296, 6);
  }
  header[0] = 0x80 | opcode;
  return Buffer.concat([header, payload]);
}

function send(client, obj) {
  if (!client || client.closed) return;
  try {
    client.socket.write(encodeFrame(0x1, Buffer.from(JSON.stringify(obj))));
  } catch {
    /* ignore */
  }
}

function broadcast(obj, excludeId = null) {
  const raw = Buffer.from(JSON.stringify(obj));
  for (const c of clients) {
    if (c.closed || !c.player || c.id === excludeId) continue;
    try {
      c.socket.write(encodeFrame(0x1, raw));
    } catch {
      /* ignore */
    }
  }
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, dogId: p.dogId, x: p.x, y: p.y, z: p.z, ry: p.ry, anim: p.anim, region: p.region || 'brod' };
}

function joinedPlayers() {
  return [...players.values()].map(publicPlayer);
}

function serverMessage(text) {
  broadcast({ t: 'sys', text });
}

function lanUrls() {
  const nets = os.networkInterfaces();
  const addrs = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) addrs.push(net.address);
    }
  }
  return addrs.map((a) => `http://${a}:${PORT}`);
}

function broadcastLobby() {
  const payload = {
    t: 'lobby',
    dogs: DOG_IDS,
    players: joinedPlayers(),
    serverName: os.hostname(),
    lan: lanUrls(),
  };
  for (const c of clients) {
    if (c.closed) continue;
    send(c, payload);
  }
}

function closeClient(client) {
  if (client.closed) return;
  client.closed = true;
  clients.delete(client);
  const p = players.get(client.id);
  if (p) {
    players.delete(client.id);
    broadcast({ t: 'peer_leave', id: p.id, name: p.name, dogId: p.dogId });
    broadcast({ t: 'sys', text: `${p.name} (${p.dogId}) je napustio/la igru.` });
    broadcastLobby();
    console.log(`[igra] odspojen: ${p.name} [${p.dogId}]`);
  }
  try {
    client.socket.destroy();
  } catch {
    /* ignore */
  }
}

function onMessage(client, text) {
  let msg;
  try {
    msg = JSON.parse(text);
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object') return;
  // osnovna zaštita od poplave poruka
  const now = Date.now();
  client.msgCount = (client.msgCount || 0) + 1;
  if (now - (client.msgWindow || 0) > 1000) {
    client.msgWindow = now;
    client.msgCount = 1;
  } else if (client.msgCount > 90) {
    return;
  }

  switch (msg.t) {
    case 'hello': {
      send(client, { t: 'lobby', dogs: DOG_IDS, players: joinedPlayers(), serverName: os.hostname(), lan: lanUrls() });
      break;
    }
    case 'join': {
      if (client.player) return;
      const name = String(msg.name || '').replace(/[<>&\n\r\t]/g, '').trim().slice(0, 16);
      const dogId = String(msg.dogId || '');
      if (!name) return send(client, { t: 'join_error', reason: 'Upiši svoje ime.' });
      if (!DOG_IDS.includes(dogId)) return send(client, { t: 'join_error', reason: 'Nepoznat pas.' });
      const taken = [...players.values()].find((p) => p.dogId === dogId);
      if (taken) return send(client, { t: 'join_error', reason: `${taken.name} već igra s tim psom. Odaberi drugog psa.` });
      const p = {
        id: client.id,
        name,
        dogId,
        x: SPAWN.x + (Math.random() - 0.5) * 1.8,
        y: SPAWN.y,
        z: SPAWN.z + (Math.random() - 0.5) * 1.8,
        ry: SPAWN.ry,
        anim: 'idle',
        region: 'brod',
        joined: now,
      };
      players.set(client.id, p);
      client.player = p;
      const stored = progressStore[dogId] || null;
      send(client, {
        t: 'joined',
        you: publicPlayer(p),
        players: joinedPlayers().filter((o) => o.id !== p.id),
        progress: stored && stored.data ? stored.data : null,
      });
      broadcast({ t: 'peer_join', player: publicPlayer(p) }, client.id);
      broadcast({ t: 'sys', text: `${name} je ušao/la u Brod kao ${dogId}.` }, client.id);
      broadcastLobby();
      console.log(`[igra] pridružen: ${name} [${dogId}] (${players.size} ukupno)`);
      break;
    }
    case 'state': {
      const p = client.player;
      if (!p) return;
      const x = Number(msg.x);
      const y = Number(msg.y);
      const z = Number(msg.z);
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
      p.x = Math.max(LIMIT.minX, Math.min(LIMIT.maxX, x));
      p.y = Math.max(0, Math.min(40, y));
      p.z = Math.max(LIMIT.minZ, Math.min(LIMIT.maxZ, z));
      p.ry = Number.isFinite(Number(msg.ry)) ? Number(msg.ry) : p.ry;
      p.anim = ['idle', 'walk', 'run', 'jump'].includes(msg.anim) ? msg.anim : 'idle';
      p.region = ['brod', 'poloj', 'ramarin'].includes(msg.region) ? msg.region : 'brod';
      break;
    }
    case 'chat': {
      const p = client.player;
      if (!p) return;
      const txt = String(msg.text || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 180);
      if (!txt) return;
      broadcast({ t: 'chat', id: p.id, name: p.name, dogId: p.dogId, text: txt });
      break;
    }
    case 'emote': {
      const p = client.player;
      if (!p) return;
      const kind = ['bark', 'jump', 'howl', 'wag'].includes(msg.kind) ? msg.kind : 'bark';
      broadcast({ t: 'emote', id: p.id, name: p.name, kind }, client.id);
      break;
    }
    case 'progress': {
      const p = client.player;
      if (!p) return;
      const data = msg.data;
      if (!data || typeof data !== 'object') return;
      const json = JSON.stringify(data);
      if (json.length > 200000) return;
      progressStore[p.dogId] = { name: p.name, data, updated: now };
      scheduleSave();
      break;
    }
    case 'leave': {
      closeClient(client);
      break;
    }
    default:
      break;
  }
}

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }
  let pathname = '/';
  try {
    pathname = new URL(req.url, 'http://localhost').pathname;
  } catch {
    /* ignore */
  }
  if (pathname !== '/ws') {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  socket.setNoDelay(true);

  const client = {
    id: crypto.randomUUID(),
    socket,
    buffer: Buffer.alloc(0),
    closed: false,
    alive: true,
    player: null,
  };
  clients.add(client);

  socket.on('data', (chunk) => handleFrames(client, chunk));
  const bye = () => closeClient(client);
  socket.on('close', bye);
  socket.on('end', bye);
  socket.on('error', bye);
});

function handleFrames(client, chunk) {
  client.buffer = Buffer.concat([client.buffer, chunk]);
  while (true) {
    const buf = client.buffer;
    if (buf.length < 2) return;
    const fin = (buf[0] & 0x80) !== 0;
    const opcode = buf[0] & 0x0f;
    const masked = (buf[1] & 0x80) !== 0;
    let len = buf[1] & 0x7f;
    let offset = 2;
    if (len === 126) {
      if (buf.length < 4) return;
      len = buf.readUInt16BE(2);
      offset = 4;
    } else if (len === 127) {
      if (buf.length < 10) return;
      const hi = buf.readUInt32BE(2);
      const lo = buf.readUInt32BE(6);
      len = hi * 4294967296 + lo;
      offset = 10;
    }
    if (len > 1_000_000) {
      closeClient(client);
      return;
    }
    const maskLen = masked ? 4 : 0;
    if (buf.length < offset + maskLen + len) return;
    const mask = masked ? buf.subarray(offset, offset + 4) : null;
    offset += maskLen;
    const payload = Buffer.from(buf.subarray(offset, offset + len));
    if (mask) {
      for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
    }
    client.buffer = buf.subarray(offset + len);
    if (!fin) continue;

    if (opcode === 0x1) onMessage(client, payload.toString('utf8'));
    else if (opcode === 0x8) {
      closeClient(client);
      return;
    } else if (opcode === 0x9) {
      if (!client.closed) client.socket.write(encodeFrame(0xa, payload));
    } else if (opcode === 0xa) {
      client.alive = true;
    }
  }
}

setInterval(() => {
  for (const c of clients) {
    if (c.closed) continue;
    if (!c.alive) {
      closeClient(c);
      continue;
    }
    c.alive = false;
    try {
      c.socket.write(encodeFrame(0x9, Buffer.alloc(0)));
    } catch {
      closeClient(c);
    }
  }
}, 20000);

// 15 Hz sinkronizacija pozicija
setInterval(() => {
  if (players.size === 0) return;
  broadcast({ t: 'state', players: joinedPlayers(), ts: Date.now() });
}, 66);

server.listen(PORT, HOST, () => {
  const nets = os.networkInterfaces();
  const addrs = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) addrs.push(net.address);
    }
  }
  console.log('');
  console.log('  ===============================================');
  console.log('   B R O D S K E   Š A P E   -   server radi');
  console.log('  ===============================================');
  console.log(`   Na ovom računalu:  http://localhost:${PORT}`);
  for (const a of addrs) console.log(`   U lokalnoj mreži:  http://${a}:${PORT}`);
  console.log('');
  console.log(`   Igre spremljene u: ${PROGRESS_FILE}`);
  console.log('   Za kraj pritisni Ctrl+C.');
  console.log('');
});
