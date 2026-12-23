// Brodske Šape - LAN multiplayer server
// Bez vanjskih paketa: Node http + vlastita WebSocket implementacija.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { GameHost, DOG_IDS, progressSummary as summarize, provjeriUlaznicu } from './public/js/hostcore.js';
import { engleski, OTISAK_PRIJEVODA } from './prijevod/rjecnik.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');
const SVIJET_FILE = path.join(DATA_DIR, 'svijet.json');
const BRIDGE_FILE = path.join(DATA_DIR, 'bridge.json');
const GRESKE_FILE = path.join(DATA_DIR, 'greske.log');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

const VERSION = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;
// Opcionalna lozinka servera (za igru preko interneta). Prazno = bez lozinke (LAN).
const GAME_PASSWORD = String(process.env.GAME_PASSWORD || '');
// Korisnički računi igrača (napredak na računu, isti na svakom serveru). Provjera prijave ide
// preko Cloudflarea, pa server treba internet. RACUNI=0 = stari način bez računa (LAN bez interneta).
const RACUNI = process.env.RACUNI !== '0';
const RACUN_URL = String(process.env.RACUN_URL || 'https://brodske-sape.paw-to-paw.com').replace(/\/$/, '');
// Odakle Šapa po šapa (Paw to Paw) smije zvati API igre. Zarezom odvojeni origini.
const BRIDGE_ORIGINS = String(process.env.BRIDGE_ORIGINS || 'https://paw-to-paw.com,https://www.paw-to-paw.com')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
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

// ---------------------------------------------------------------- svijet: gradilišta i čopori
let svijet = {};
try {
  svijet = JSON.parse(fs.readFileSync(SVIJET_FILE, 'utf8')) || {};
} catch (err) {
  // oštećena datoteka se čuva sa strane, da je novo spremanje ne prepiše
  if (err.code !== 'ENOENT') {
    console.warn('[svijet] svijet.json se ne može pročitati:', err.message);
    try {
      fs.renameSync(SVIJET_FILE, `${SVIJET_FILE}.${Date.now()}.ostecen`);
    } catch {
      /* ostaje gdje je */
    }
  }
}
let svijetTimer = null;
function spremiSvijet() {
  if (svijetTimer) return;
  svijetTimer = setTimeout(async () => {
    svijetTimer = null;
    const tmp = SVIJET_FILE + '.tmp';
    try {
      await fsp.writeFile(tmp, JSON.stringify(svijet));
      await fsp.rename(tmp, SVIJET_FILE);
    } catch (err) {
      console.warn('[svijet] spremanje nije uspjelo:', err.message);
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

function progressSummary(dogId) {
  return summarize(dogId, progressStore[dogId]);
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

// XP iz aplikacije (isto kao na Workeru): prvi put jednom uvoz s granicom, poslije razlika uz dnevno ograničenje
const APP_XP_KOSTI = 0.5;
const APP_UVOZ_XP = 3000;
const APP_UVOZ_KOSTI = 1500;
function appXpReward(dogId, ukupno) {
  const total = Math.floor(Number(ukupno));
  if (!Number.isFinite(total) || total < 0 || total > 10000000) return null;
  const b = rewardBucket(dogId);
  let r = null;
  if (b.appXp == null) {
    if (total > 0) r = { id: 'uvoz-' + crypto.randomBytes(6).toString('base64url'), kind: 'uvoz', xp: Math.min(total, APP_UVOZ_XP), bones: Math.min(Math.round(total * APP_XP_KOSTI), APP_UVOZ_KOSTI), appXp: total, text: `Uvoz iz Šapa po šapa: ${total} XP iz aplikacije` };
  } else if (total > b.appXp) {
    const d = total - b.appXp;
    const dx = Math.max(0, Math.min(d, REWARD_DAILY_XP - b.dayXp));
    const dk = Math.max(0, Math.min(Math.round(d * APP_XP_KOSTI), REWARD_DAILY_BONES - b.dayBones));
    b.dayXp += dx;
    b.dayBones += dk;
    if (dx || dk) r = { id: 'xp-' + crypto.randomBytes(6).toString('base64url'), kind: 'xp', xp: dx, bones: dk, appXp: d, text: `Novi XP u Šapa po šapa: +${d}` };
  }
  b.appXp = Math.max(total, b.appXp || 0);
  if (r) {
    r.at = Date.now();
    b.pending.push(r);
    if (b.pending.length > 50) b.pending = b.pending.slice(-50);
  }
  saveBridgeSoon();
  if (r) deliverRewards(dogId);
  return r;
}

function deliverRewards(dogId) {
  if (host.accounts) return; // s računima nagrade iz Šapa po šapa stižu preko računa igrača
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
      mode: 'node',
      racunUrl: RACUNI ? RACUN_URL : '',
    });
  }
  // greške iz igre: onaj tko drži server vidi ih u konzoli i u data/greske.log (jedan JSON po retku)
  if (p === '/api/greske' && req.method === 'POST') {
    if (rateLimited('greske:' + clientIp(req), 30, 60 * 60 * 1000)) return json(req, res, 429, { error: 'Previše grešaka odjednom.' });
    let b;
    try {
      b = await readBody(req, 32 * 1024);
    } catch {
      return json(req, res, 400, { error: 'Neispravan zahtjev.' });
    }
    const s = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, n);
    const redci = (Array.isArray(b?.greske) ? b.greske.slice(0, 10) : [])
      .filter((g) => g?.poruka)
      .map((g) => ({ vrijeme: new Date().toISOString(), verzija: VERSION, mjesto: s(g.mjesto, 60), poruka: s(g.poruka, 240), detalji: s(g.detalji, 240), stog: s(g.stog, 900), uredaj: s(b.kontekst?.uredaj, 200), kraj: s(b.kontekst?.kraj, 60) }));
    for (const g of redci) console.error(`[greška] ${g.mjesto ? g.mjesto + ': ' : ''}${g.poruka}${g.detalji ? ` (${g.detalji})` : ''}`);
    if (redci.length) {
      const st = await fsp.stat(GRESKE_FILE).catch(() => null);
      if (st?.size > 1024 * 1024) await fsp.rename(GRESKE_FILE, GRESKE_FILE + '.stari').catch(() => {});
      await fsp.appendFile(GRESKE_FILE, redci.map((g) => JSON.stringify(g)).join('\n') + '\n').catch((e) => console.error('[greška] zapis nije uspio:', e.message));
    }
    return json(req, res, 200, { ok: true, zapisano: redci.length });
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
    const imported = body.xp != null ? appXpReward(entry.dogId, body.xp) : null;
    return json(req, res, 200, { token, dogId: entry.dogId, summary: progressSummary(entry.dogId), imported, mojPas: false });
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
  if (p === '/api/xp' && req.method === 'POST') {
    if (rateLimited('xp:' + clientIp(req), 20, 60 * 60 * 1000)) return json(req, res, 429, { error: 'Previše zahtjeva.' });
    const owner = tokenOwner(req);
    if (!owner) return json(req, res, 401, { error: 'Nepoznat token.' });
    let body;
    try {
      body = await readBody(req);
    } catch {
      return json(req, res, 400, { error: 'Neispravan zahtjev.' });
    }
    return json(req, res, 200, { ok: true, reward: appXpReward(owner.dogId, body.xp) });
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
// Otisak kaže pregledniku je li se datoteka promijenila, pa istu ne skida ponovno (vidi public/sw.js).
const otisakDatoteke = (stat) => `${stat.size.toString(36)}-${Math.round(stat.mtimeMs).toString(36)}`;
async function popisOtisaka(dir = PUBLIC_DIR, out = {}) {
  for (const e of await fsp.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await popisOtisaka(p, out);
    else {
      const ime = '/' + path.relative(PUBLIC_DIR, p).split(path.sep).join('/');
      out[ime] = otisakDatoteke(await fsp.stat(p));
      if (IMA_ENGLESKI.test(ime)) out['/en' + ime] = `${out[ime]}-${OTISAK_PRIJEVODA}`;
    }
  }
  return out;
}

// Engleska igra je ista igra pod /en/: skripte i stranice prevede prijevod/, a sve ostalo (slike, zvuk,
// stilovi) su iste datoteke.
const IMA_ENGLESKI = /^\/(js\/[^/]+\.js|[^/]+\.html|manifest\.webmanifest)$/;
const engleske = new Map(); // putanja → { otisak, tijelo }
function engleskaDatoteka(putanja, otisak, filePath) {
  let e = engleske.get(putanja);
  if (e?.otisak !== otisak) {
    const js = path.join(PUBLIC_DIR, 'js');
    const sve = () => fs.readdirSync(js).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(js, f), 'utf8')]);
    const tekst = fs.readFileSync(filePath, 'utf8');
    e = { otisak, tijelo: Buffer.from(engleski(putanja, tekst, sve) ?? tekst) };
    engleske.set(putanja, e);
  }
  return e.tijelo;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url);
      return;
    }

    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/en') return res.writeHead(301, { location: '/en/' + url.search }).end();
    const naEngleskom = pathname.startsWith('/en/');
    if (naEngleskom) pathname = pathname.slice(3);
    if (pathname === '/') pathname = '/index.html';
    if (pathname === '/popis.json') return json(req, res, 200, await popisOtisaka());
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
    const prevedi = naEngleskom && IMA_ENGLESKI.test(pathname);
    const otisak = otisakDatoteke(stat) + (prevedi ? `-${OTISAK_PRIJEVODA}` : '');
    const zaglavlja = { 'cache-control': 'no-cache', etag: `"${otisak}"`, 'x-otisak': otisak };
    if ((req.headers['if-none-match'] || '').includes(zaglavlja.etag)) {
      res.writeHead(304, zaglavlja).end();
      return;
    }
    if (prevedi) {
      const tijelo = engleskaDatoteka(pathname, otisak, filePath);
      res.writeHead(200, { ...zaglavlja, 'content-type': MIME[ext] || 'application/octet-stream', 'content-length': tijelo.length }).end(tijelo);
      return;
    }
    res.writeHead(200, { ...zaglavlja, 'content-type': MIME[ext] || 'application/octet-stream', 'content-length': stat.size });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500).end('Server error');
    console.error(err);
  }
});

// ---------------------------------------------------------------- igra (zajednička jezgra)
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

const host = new GameHost({
  najvise: Math.max(0, Math.round(Number(process.env.NAJVISE_IGRACA) || 0)), // 0 = bez granice
  store: progressStore,
  version: VERSION,
  passwordRequired: !!GAME_PASSWORD,
  onSave: () => scheduleSave(),
  svijet,
  onSvijet: () => spremiSvijet(),
  log: (t) => console.log(t),
  lobbyExtra: () => ({ serverName: os.hostname(), lan: lanUrls(), mode: 'node' }),
  verifyTicket: RACUNI ? (u) => provjeriUlaznicu(RACUN_URL, u, '') : null,
  checkPassword: GAME_PASSWORD
    ? (given, client) => {
        if (rateLimited('join:' + client.ip, 12, 5 * 60 * 1000)) return 'Previše pokušaja. Pričekaj par minuta.';
        const a = Buffer.from(sha(given));
        const b = Buffer.from(sha(GAME_PASSWORD));
        return crypto.timingSafeEqual(a, b) ? null : 'Kriva lozinka servera.';
      }
    : null,
  joinExtra: (dogId) => ({
    rewards: bridge.rewards[dogId]?.pending || [],
    linked: Object.values(bridge.tokens).some((t) => t.dogId === dogId),
  }),
  // poruke mosta za Šapa po šapa (samo Node server)
  onExtra: (client, msg) => {
    const p = client.player;
    if (!p) return;
    if (msg.t === 'link_code') {
      if (rateLimited('code:' + p.dogId, 6, 10 * 60 * 1000)) return send(client, { t: 'link_code', error: 'Previše kodova. Pričekaj par minuta.' });
      send(client, { t: 'link_code', ...issueLinkCode(p.dogId), linked: Object.values(bridge.tokens).some((t) => t.dogId === p.dogId) });
    } else if (msg.t === 'unlink') {
      for (const [h, t] of Object.entries(bridge.tokens)) if (t.dogId === p.dogId) delete bridge.tokens[h];
      saveBridgeSoon();
      send(client, { t: 'unlinked' });
    } else if (msg.t === 'reward_ack' && Array.isArray(msg.ids)) {
      const b = bridge.rewards[p.dogId];
      if (!b) return;
      const ids = new Set(msg.ids.map(String));
      b.pending = b.pending.filter((r) => !ids.has(r.id));
      saveBridgeSoon();
    }
  },
});
const clients = host.clients;
const players = host.players;
const send = (client, obj) => host.send(client, obj);

// ---------------------------------------------------------------- websocket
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

  const conn = { socket, buffer: Buffer.alloc(0), alive: true, client: null };
  conn.client = host.connect(
    {
      send: (obj) => socket.write(encodeFrame(0x1, Buffer.from(JSON.stringify(obj)))),
      close: () => socket.destroy(),
    },
    { ip: socket.remoteAddress || 'x' }
  );
  wsConns.add(conn);

  socket.on('data', (chunk) => handleFrames(conn, chunk));
  const bye = () => {
    wsConns.delete(conn);
    host.disconnect(conn.client);
  };
  socket.on('close', bye);
  socket.on('end', bye);
  socket.on('error', bye);
});
const wsConns = new Set();

function handleFrames(conn, chunk) {
  conn.buffer = Buffer.concat([conn.buffer, chunk]);
  while (true) {
    const buf = conn.buffer;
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
      host.disconnect(conn.client);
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
    conn.buffer = buf.subarray(offset + len);
    if (!fin) continue;

    if (opcode === 0x1) {
      let msg;
      try {
        msg = JSON.parse(payload.toString('utf8'));
      } catch {
        continue;
      }
      host.receive(conn.client, msg);
    } else if (opcode === 0x8) {
      host.disconnect(conn.client);
      return;
    } else if (opcode === 0x9) {
      if (!conn.client.closed) conn.socket.write(encodeFrame(0xa, payload));
    } else if (opcode === 0xa) {
      conn.alive = true;
    }
  }
}

setInterval(() => {
  for (const conn of wsConns) {
    if (conn.client.closed) {
      wsConns.delete(conn);
      continue;
    }
    if (!conn.alive) {
      host.disconnect(conn.client);
      wsConns.delete(conn);
      continue;
    }
    conn.alive = false;
    try {
      conn.socket.write(encodeFrame(0x9, Buffer.alloc(0)));
    } catch {
      host.disconnect(conn.client);
    }
  }
}, 20000);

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
  console.log(RACUNI ? `   Računi igrača:     ${RACUN_URL} (napredak je na računu igrača)` : '   Računi igrača:     isključeni (RACUNI=0), napredak je na ovom serveru');
  console.log(GAME_PASSWORD ? '   Lozinka servera: UKLJUČENA' : '   Lozinka servera: nema (za internet postavi GAME_PASSWORD)');
  console.log('   Za kraj pritisni Ctrl+C.');
  console.log('');
});
