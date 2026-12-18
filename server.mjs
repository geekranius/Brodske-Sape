// Brodske Šape - LAN multiplayer server
// Bez vanjskih paketa: Node http + vlastita WebSocket implementacija.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { LEVELS, ALL_QUESTS } from './public/js/content.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const BRIDGE_FILE = path.join(DATA_DIR, 'bridge.json');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const VERSION = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
const DOG_IDS = ['roxy', 'mo', 'koda', 'rexe'];
const SPAWN = { x: 0, y: 0, z: 20, ry: Math.PI };
const REGIONS = ['brod', 'poloj', 'ramarin'];
// Opcionalna lozinka servera (za igru preko interneta). Prazno = bez lozinke (LAN).
const GAME_PASSWORD = String(process.env.GAME_PASSWORD || '');
// Odakle Šapa po šapa (Paw to Paw) smije zvati API igre. Zarezom odvojeni origini.
const BRIDGE_ORIGINS = String(process.env.BRIDGE_ORIGINS || 'https://paw-to-paw.com,https://www.paw-to-paw.com')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
// granice po regiji (malo šire od granica svijeta u klijentu)
const LIMITS = {
  brod: { minX: -125, maxX: 125, minZ: -125, maxZ: 160 },
  poloj: { minX: -95, maxX: 95, minZ: -75, maxZ: 80 },
  ramarin: { minX: -105, maxX: 295, minZ: -95, maxZ: 97 },
};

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

// ---------------------------------------------------------------- Šapa po šapa (Paw to Paw) most
// Povezivanje ide preko kratkog koda koji igrač vidi u igri (vrijedi 10 min, jednokratan).
// Aplikacija ga zamijeni za token; token čita napredak samo tog psa i šalje nagrade za šetnje/trening.
// Tokeni se na disku čuvaju samo kao SHA-256 hash.
let bridge = { tokens: {}, rewards: {} };
try {
  bridge = { tokens: {}, rewards: {}, ...JSON.parse(fs.readFileSync(BRIDGE_FILE, 'utf8')) };
} catch {
  /* nova datoteka */
}
let bridgeTimer = null;
function saveBridgeSoon() {
  if (bridgeTimer) return;
  bridgeTimer = setTimeout(async () => {
    bridgeTimer = null;
    const tmp = BRIDGE_FILE + '.tmp';
    try {
      await fsp.writeFile(tmp, JSON.stringify(bridge, null, 2));
      await fsp.rename(tmp, BRIDGE_FILE);
    } catch (err) {
      console.warn('[most] spremanje nije uspjelo:', err.message);
    }
  }, 400);
}

const linkCodes = new Map(); // code -> { dogId, expires }
const LINK_CODE_TTL = 10 * 60 * 1000;
const REWARD_DAILY_BONES = 200;
const REWARD_DAILY_XP = 250;

function sha(s) {
  return crypto.createHash('sha256').update(s).digest('hex');
}

function issueLinkCode(dogId) {
  const now = Date.now();
  for (const [c, v] of linkCodes) {
    if (v.expires < now || v.dogId === dogId) linkCodes.delete(c);
  }
  let code;
  do {
    code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  } while (linkCodes.has(code));
  linkCodes.set(code, { dogId, expires: now + LINK_CODE_TTL });
  return { code, expires: now + LINK_CODE_TTL };
}

function tokenOwner(req) {
  const m = String(req.headers.authorization || '').match(/^Bearer\s+([A-Za-z0-9_-]{20,128})$/);
  if (!m) return null;
  const row = bridge.tokens[sha(m[1])];
  if (!row) return null;
  row.lastUsed = Date.now();
  saveBridgeSoon();
  return { ...row, hash: sha(m[1]) };
}

// jednostavno ograničenje po IP-u
const hits = new Map();
function rateLimited(key, max, windowMs) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.start > windowMs) {
    hits.set(key, { start: now, n: 1 });
    return false;
  }
  h.n += 1;
  return h.n > max;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, h] of hits) if (now - h.start > 15 * 60 * 1000) hits.delete(k);
  for (const [c, v] of linkCodes) if (v.expires < now) linkCodes.delete(c);
}, 60_000).unref();

function clientIp(req) {
  return req.socket.remoteAddress || 'x';
}

function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const txt = Buffer.concat(chunks).toString('utf8');
        resolve(txt ? JSON.parse(txt) : {});
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

function corsHeaders(req) {
  const origin = req.headers.origin;
  if (!origin || !BRIDGE_ORIGINS.includes(origin)) return {};
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-max-age': '600',
    vary: 'Origin',
  };
}

function json(req, res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...corsHeaders(req) });
  res.end(JSON.stringify(obj));
}

// Sažetak napretka (bez internih detalja).
const LEVEL_XP = LEVELS.map((l) => l.xp);
const QUEST_TOTAL = ALL_QUESTS.length;
function progressSummary(dogId) {
  const row = progressStore[dogId];
  const d = row?.data || null;
  if (!d) return { dogId, player: null, updated: 0, started: false };
  const quests = Object.values(d.quests || {});
  let level = 1;
  for (let i = 0; i < LEVEL_XP.length; i++) if ((d.xp || 0) >= LEVEL_XP[i]) level = i + 1;
  return {
    dogId,
    player: row.name,
    updated: row.updated,
    started: true,
    level,
    xp: d.xp || 0,
    bones: d.bones || 0,
    questsDone: quests.filter((q) => q.status === 'done').length,
    questsTotal: QUEST_TOTAL,
    levelName: LEVELS[level - 1]?.name || '',
    questsActive: Object.entries(d.quests || {}).filter(([, q]) => q.status === 'active').map(([id]) => id),
    achievements: d.achievements || [],
    skills: d.skills || {},
    equipped: d.equipped || {},
    regions: REGIONS.filter((r) => r === 'brod' || (r === 'poloj' && d.flags?.visitedPoloj) || (r === 'ramarin' && d.flags?.visitedRamarin)),
    lastRegion: d.lastPos?.region || 'brod',
    stats: { barks: d.stats?.barks || 0, sprintMeters: Math.round(d.stats?.sprint || 0), sportWins: d.stats?.sportWins || 0, realWalkKm: d.stats?.realWalkKm || 0 },
  };
}

function rewardBucket(dogId) {
  const b = (bridge.rewards[dogId] = bridge.rewards[dogId] || { pending: [], seen: [], day: '', dayBones: 0, dayXp: 0 });
  const today = new Date().toISOString().slice(0, 10);
  if (b.day !== today) {
    b.day = today;
    b.dayBones = 0;
    b.dayXp = 0;
  }
  return b;
}

// Pretvori stvarnu aktivnost u nagradu u igri. Server računa iznose, aplikacija ih ne može napuhati.
function rewardFor(body) {
  const kind = String(body.kind || '');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
  if (kind === 'walk') {
    const km = clamp(body.km, 0, 30);
    const min = clamp(body.minutes, 0, 300);
    if (km < 0.2 && min < 5) return null;
    return { kind, bones: Math.round(Math.min(60, km * 12 + min * 0.3)), xp: Math.round(Math.min(80, km * 15 + min * 0.4)), km: Math.round(km * 10) / 10, text: `Stvarna šetnja: ${Math.round(km * 10) / 10} km` };
  }
  if (kind === 'training') {
    const reps = clamp(body.reps, 1, 50);
    const skill = String(body.skill || '').slice(0, 40).replace(/[<>]/g, '');
    return { kind, bones: Math.round(Math.min(30, 6 + reps)), xp: Math.round(Math.min(40, 10 + reps * 1.5)), text: `Trening u stvarnosti${skill ? `: ${skill}` : ''}` };
  }
  if (kind === 'achievement') {
    const title = String(body.title || 'Novo postignuće').slice(0, 60).replace(/[<>]/g, '');
    return { kind, bones: 25, xp: 30, text: `Postignuće u Šapa po šapa: ${title}` };
  }
  return null;
}

function deliverRewards(dogId) {
  const b = bridge.rewards[dogId];
  if (!b || !b.pending.length) return;
  for (const c of clients) {
    if (c.closed || !c.player || c.player.dogId !== dogId) continue;
    send(c, { t: 'rewards', list: b.pending });
  }
}

async function handleApi(req, res, url) {
  const p = url.pathname;
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders(req));
    res.end();
    return;
  }
  if (p === '/api/status' && req.method === 'GET') {
    return json(req, res, 200, {
      ok: true,
      game: 'brodske-sape',
      version: VERSION,
      players: [...players.values()].map((pl) => ({ name: pl.name, dogId: pl.dogId })),
      dogs: DOG_IDS,
      password: !!GAME_PASSWORD,
    });
  }
  if (p === '/api/link' && req.method === 'POST') {
    if (rateLimited('link:' + clientIp(req), 10, 10 * 60 * 1000)) return json(req, res, 429, { error: 'Previše pokušaja. Pokušaj za 10 minuta.' });
    let body;
    try {
      body = await readBody(req);
    } catch {
      return json(req, res, 400, { error: 'Neispravan zahtjev.' });
    }
    const code = String(body.code || '').replace(/\D/g, '');
    const entry = linkCodes.get(code);
    if (!entry || entry.expires < Date.now()) return json(req, res, 404, { error: 'Kod ne postoji ili je istekao. Zatraži novi u igri.' });
    linkCodes.delete(code);
    const token = crypto.randomBytes(32).toString('base64url');
    bridge.tokens[sha(token)] = { dogId: entry.dogId, created: Date.now(), lastUsed: Date.now(), label: String(body.label || 'Šapa po šapa').slice(0, 40) };
    saveBridgeSoon();
    for (const c of clients) {
      if (!c.closed && c.player?.dogId === entry.dogId) send(c, { t: 'linked' });
    }
    console.log(`[most] povezan pas ${entry.dogId}`);
    return json(req, res, 200, { token, dogId: entry.dogId, summary: progressSummary(entry.dogId) });
  }
  if (p === '/api/link' && req.method === 'DELETE') {
    const owner = tokenOwner(req);
    if (!owner) return json(req, res, 401, { error: 'Nepoznat token.' });
    delete bridge.tokens[owner.hash];
    saveBridgeSoon();
    return json(req, res, 200, { ok: true });
  }
  const prog = p.match(/^\/api\/progress\/([a-z]+)$/);
  if (prog && req.method === 'GET') {
    if (rateLimited('read:' + clientIp(req), 120, 60 * 1000)) return json(req, res, 429, { error: 'Previše zahtjeva.' });
    const owner = tokenOwner(req);
    if (!owner || owner.dogId !== prog[1]) return json(req, res, 401, { error: 'Pas nije povezan s ovom aplikacijom.' });
    return json(req, res, 200, progressSummary(owner.dogId));
  }
  if (p === '/api/reward' && req.method === 'POST') {
    if (rateLimited('reward:' + clientIp(req), 30, 60 * 1000)) return json(req, res, 429, { error: 'Previše zahtjeva.' });
    const owner = tokenOwner(req);
    if (!owner) return json(req, res, 401, { error: 'Nepoznat token.' });
    let body;
    try {
      body = await readBody(req);
    } catch {
      return json(req, res, 400, { error: 'Neispravan zahtjev.' });
    }
    const id = String(body.id || '').slice(0, 80);
    if (!id) return json(req, res, 400, { error: 'Nedostaje id aktivnosti.' });
    const b = rewardBucket(owner.dogId);
    if (b.seen.includes(id)) return json(req, res, 200, { ok: true, duplicate: true });
    const r = rewardFor(body);
    if (!r) return json(req, res, 400, { error: 'Aktivnost je prekratka ili nepoznata.' });
    r.bones = Math.max(0, Math.min(r.bones, REWARD_DAILY_BONES - b.dayBones));
    r.xp = Math.max(0, Math.min(r.xp, REWARD_DAILY_XP - b.dayXp));
    b.dayBones += r.bones;
    b.dayXp += r.xp;
    b.seen.push(id);
    if (b.seen.length > 500) b.seen = b.seen.slice(-500);
    const reward = { id, ...r, at: Date.now() };
    b.pending.push(reward);
    if (b.pending.length > 50) b.pending = b.pending.slice(-50);
    saveBridgeSoon();
    deliverRewards(owner.dogId);
    return json(req, res, 200, { ok: true, reward, dailyCapReached: b.dayBones >= REWARD_DAILY_BONES });
  }
  return json(req, res, 404, { error: 'Nepoznata API putanja.' });
}

// ---------------------------------------------------------------- http
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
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
  return { id: p.id, name: p.name, dogId: p.dogId, x: p.x, y: p.y, z: p.z, ry: p.ry, anim: p.anim, region: p.region || 'brod', eq: p.eq || '' };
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
    password: !!GAME_PASSWORD,
    version: VERSION,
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
      send(client, { t: 'lobby', dogs: DOG_IDS, players: joinedPlayers(), serverName: os.hostname(), lan: lanUrls(), password: !!GAME_PASSWORD, version: VERSION });
      break;
    }
    case 'join': {
      if (client.player) return;
      const name = String(msg.name || '').replace(/[<>&\n\r\t]/g, '').trim().slice(0, 16);
      const dogId = String(msg.dogId || '');
      if (!name) return send(client, { t: 'join_error', reason: 'Upiši svoje ime.' });
      if (GAME_PASSWORD) {
        if (rateLimited('join:' + client.ip, 12, 5 * 60 * 1000)) return send(client, { t: 'join_error', reason: 'Previše pokušaja. Pričekaj par minuta.' });
        const given = Buffer.from(sha(String(msg.password || '')));
        const want = Buffer.from(sha(GAME_PASSWORD));
        if (!crypto.timingSafeEqual(given, want)) return send(client, { t: 'join_error', reason: 'Kriva lozinka servera.', password: true });
      }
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
        rewards: bridge.rewards[dogId]?.pending || [],
        linked: Object.values(bridge.tokens).some((t) => t.dogId === dogId),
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
      p.region = REGIONS.includes(msg.region) ? msg.region : 'brod';
      const L = LIMITS[p.region];
      p.x = Math.max(L.minX, Math.min(L.maxX, x));
      p.y = Math.max(-2, Math.min(40, y));
      p.z = Math.max(L.minZ, Math.min(L.maxZ, z));
      p.ry = Number.isFinite(Number(msg.ry)) ? Number(msg.ry) : p.ry;
      p.anim = ['idle', 'walk', 'run', 'jump', 'swim', 'ride'].includes(msg.anim) ? msg.anim : 'idle';
      if (typeof msg.eq === 'string') p.eq = msg.eq.slice(0, 160);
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
    case 'link_code': {
      const p = client.player;
      if (!p) return;
      if (rateLimited('code:' + p.dogId, 6, 10 * 60 * 1000)) return send(client, { t: 'link_code', error: 'Previše kodova. Pričekaj par minuta.' });
      send(client, { t: 'link_code', ...issueLinkCode(p.dogId), linked: Object.values(bridge.tokens).some((t) => t.dogId === p.dogId) });
      break;
    }
    case 'unlink': {
      const p = client.player;
      if (!p) return;
      for (const [h, t] of Object.entries(bridge.tokens)) if (t.dogId === p.dogId) delete bridge.tokens[h];
      saveBridgeSoon();
      send(client, { t: 'unlinked' });
      break;
    }
    case 'reward_ack': {
      const p = client.player;
      if (!p || !Array.isArray(msg.ids)) return;
      const b = bridge.rewards[p.dogId];
      if (!b) return;
      const ids = new Set(msg.ids.map(String));
      b.pending = b.pending.filter((r) => !ids.has(r.id));
      saveBridgeSoon();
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
    ip: socket.remoteAddress || 'x',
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
  console.log(GAME_PASSWORD ? '   Lozinka servera: UKLJUČENA' : '   Lozinka servera: nema (za internet postavi GAME_PASSWORD)');
  console.log('   Za kraj pritisni Ctrl+C.');
  console.log('');
});
