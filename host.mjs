#!/usr/bin/env node
// Brodske šape: javni server iz konzole.
// Pokrene istu sobu kao "Napravi svijet" na https://brodske-sape.paw-to-paw.com, ali bez otvorene kartice:
// headless Chrome drži sobu (kod od 6 znakova, WebRTC), a napredak se sprema u profil u data/konzola/.
// Prijatelji se spajaju izvana preko https://brodske-sape.paw-to-paw.com/?soba=KOD, bez tunela i otvaranja portova.
//
//   node host.mjs                         svijet "Moj svijet"
//   node host.mjs --svijet "Kod Vedrana"  drugi svijet (svaki ima svoj stalni kod)
//   node host.mjs --uvoz svijet.json     prije pokretanja uvezi napredak (datoteka iz "Izvezi svijet")
//
// Treba Node 22+ (ugrađeni WebSocket) i Chrome, Chromium, Edge ili Brave. Put do preglednika: CHROME=/put/do/chrome.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, 'public');
const VERSION = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8')).version;

function args() {
  const a = process.argv.slice(2);
  const out = {};
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === '-h' || k === '--help') out.help = true;
    else if (k.startsWith('--')) out[k.slice(2)] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true;
  }
  return out;
}
const opt = args();
if (opt.help) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 13).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
const CLOUD = String(opt.cloud || process.env.CLOUD_URL || 'https://brodske-sape.paw-to-paw.com').replace(/\/$/, '');
const SVIJET = String(opt.svijet || process.env.SVIJET || 'Moj svijet').slice(0, 40);
// Stalni port: IndexedDB (napredak) je vezan uz adresu stranice, pa se mora ponavljati.
const PORT = Number(opt.port || process.env.KONZOLA_PORT || 3077);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const PROFILE = path.join(DATA_DIR, 'konzola', 'preglednik');
const BACKUP_DIR = path.join(DATA_DIR, 'konzola', 'svjetovi');
const safeName = SVIJET.replace(/[^\p{L}\p{N}_-]+/gu, '_');

if (typeof WebSocket !== 'function') {
  console.error('Za server iz konzole treba Node 22 ili noviji (ugrađeni WebSocket). Tvoj je ' + process.version + '.');
  process.exit(1);
}

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const c = {
    linux: ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser', 'brave'],
    darwin: [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    ],
    win32: [
      path.join(process.env['PROGRAMFILES'] || 'C:\\Program Files', 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(process.env['LOCALAPPDATA'] || '', 'Google\\Chrome\\Application\\chrome.exe'),
      path.join(process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)', 'Microsoft\\Edge\\Application\\msedge.exe'),
    ],
  }[process.platform] || [];
  for (const p of c) {
    if (path.isAbsolute(p)) {
      if (fs.existsSync(p)) return p;
      continue;
    }
    for (const dir of (process.env.PATH || '').split(path.delimiter)) {
      const full = path.join(dir, p);
      if (fs.existsSync(full)) return full;
    }
  }
  return null;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

// Mali statični server samo na 127.0.0.1, za stranicu koju otvara headless Chrome.
function serveStatic() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname === '/') pathname = '/konzola.html';
      const filePath = path.join(PUBLIC_DIR, path.normalize(pathname).replace(/^([/\\])+/, ''));
      if (!filePath.startsWith(PUBLIC_DIR)) return res.writeHead(403).end();
      const stat = await fsp.stat(filePath).catch(() => null);
      if (!stat || stat.isDirectory()) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' });
      fs.createReadStream(filePath).pipe(res);
    } catch {
      res.writeHead(500).end();
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', (err) =>
      reject(err.code === 'EADDRINUSE' ? new Error(`Port ${PORT} je zauzet. Je li server već pokrenut? Drugi port: --port 3078 (svijet se tada sprema zasebno).`) : err)
    );
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

// Minimalni klijent za Chrome DevTools protokol.
class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.wait = new Map();
    this.ws.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.wait.has(m.id)) {
        const { resolve, reject } = this.wait.get(m.id);
        this.wait.delete(m.id);
        if (m.error) reject(new Error(m.error.message));
        else resolve(m.result);
      }
    };
    this.ws.onclose = () => {
      for (const { reject } of this.wait.values()) reject(new Error('DevTools veza je zatvorena.'));
      this.wait.clear();
    };
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = () => reject(new Error('DevTools veza nije uspjela.'));
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.wait.set(id, { resolve, reject }));
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function devtoolsPort(proc) {
  const file = path.join(PROFILE, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (proc.exitCode !== null) throw new Error('Preglednik se ugasio odmah nakon pokretanja.');
    const t = await fsp.readFile(file, 'utf8').catch(() => '');
    const port = Number(t.split('\n')[0]);
    if (port) return port;
    await sleep(100);
  }
  throw new Error('Preglednik se nije javio.');
}

async function main() {
  const chrome = findChrome();
  if (!chrome) {
    console.error('Nije pronađen Chrome, Chromium, Edge ni Brave. Instaliraj jedan ili postavi CHROME=/put/do/preglednika.');
    process.exit(1);
  }
  await fsp.mkdir(PROFILE, { recursive: true });
  await fsp.mkdir(BACKUP_DIR, { recursive: true });
  await fsp.rm(path.join(PROFILE, 'DevToolsActivePort'), { force: true });
  const uvozText = opt.uvoz ? await fsp.readFile(path.resolve(String(opt.uvoz)), 'utf8') : null;

  const server = await serveStatic();
  const q = new URLSearchParams({ cloud: CLOUD, svijet: SVIJET, verzija: VERSION });
  if (uvozText) q.set('uvoz', '1');
  const pageUrl = `http://127.0.0.1:${PORT}/konzola.html?${q}`;

  const proc = spawn(
    chrome,
    [
      '--headless=new',
      `--user-data-dir=${PROFILE}`,
      '--remote-debugging-port=0',
      '--remote-allow-origins=*',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--mute-audio',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-extensions',
      pageUrl,
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] }
  );
  let chromeErr = '';
  proc.stderr.on('data', (d) => (chromeErr = (chromeErr + d).slice(-2000)));

  const dport = await devtoolsPort(proc);
  let target = null;
  for (let i = 0; i < 50 && !target; i++) {
    const list = await fetch(`http://127.0.0.1:${dport}/json/list`).then((r) => r.json()).catch(() => []);
    target = list.find((t) => t.type === 'page' && t.url.startsWith(`http://127.0.0.1:${PORT}/`));
    if (!target) await sleep(200);
  }
  if (!target) throw new Error('Stranica servera se nije otvorila.');
  const cdp = new Cdp(target.webSocketDebuggerUrl);
  await cdp.ready;

  // čekaj da se stranica učita
  for (let i = 0; i < 100; i++) {
    if (await cdp.eval('!!window.konzola').catch(() => false)) break;
    await sleep(100);
  }
  if (uvozText) {
    const ime = await cdp.eval(`window.konzolaUvoz(${JSON.stringify(uvozText)})`);
    console.log(`Uvezen napredak u svijet "${ime}".`);
    await cdp.eval('window.konzolaStart()');
  }

  const backupFile = path.join(BACKUP_DIR, `${safeName}.json`);
  async function backup() {
    const json = await cdp.eval('window.konzolaIzvoz()').catch(() => null);
    if (json) await fsp.writeFile(backupFile, json);
  }

  let gasi = false;
  async function shutdown(code = 0) {
    if (gasi) return;
    gasi = true;
    console.log('\nGasim server i spremam svijet…');
    await Promise.race([backup().catch(() => {}), sleep(5000)]);
    await Promise.race([cdp.eval('window.konzolaStop()').catch(() => {}), sleep(5000)]);
    proc.kill();
    server.close();
    console.log(`Spremljeno. Kopija svijeta: ${backupFile}`);
    process.exit(code);
  }
  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));
  proc.on('exit', () => {
    if (!gasi) {
      console.error('Preglednik se neočekivano ugasio.', chromeErr.trim().split('\n').slice(-3).join('\n'));
      process.exit(1);
    }
  });

  let zadnje = '';
  let zadnjiIgraci = '';
  let ispisanKod = false;
  let zadnjaKopija = Date.now();
  for (;;) {
    const s = await cdp.eval('window.konzola').catch(() => null);
    if (s) {
      if (s.stanje === 'online' && !ispisanKod) {
        ispisanKod = true;
        const link = `${CLOUD}/?soba=${s.kod}`;
        console.log('');
        console.log(`  Brodske šape ${VERSION}: server radi (svijet "${s.svijet}")`);
        console.log('');
        console.log(`  Kod sobe:  ${s.kod}`);
        console.log(`  Poveznica: ${link}`);
        console.log('');
        console.log('  Prijatelji otvore poveznicu (ili upišu kod na stranici igre) i spoje se izvana.');
        console.log('  Za gašenje pritisni Ctrl+C.');
        console.log('');
        await fsp.writeFile(path.join(DATA_DIR, 'konzola', 'kod.txt'), `${s.kod}\n${link}\n`).catch(() => {});
      } else if (s.stanje !== zadnje) {
        if (s.stanje === 'greska') console.error(`Soba nije dostupna: ${s.poruka}`);
        else if (s.stanje === 'ponovno') console.log('Veza sa sobom je prekinuta, ponovno se spajam…');
        else if (s.stanje === 'online' && zadnje === 'ponovno') console.log('Soba je opet online.');
      }
      zadnje = s.stanje;
      const ig = s.igraci.join(', ');
      if (ig !== zadnjiIgraci) {
        console.log(`[${new Date().toLocaleTimeString('hr-HR')}] Igrači (${s.igraci.length}): ${ig || 'nitko'}`);
        zadnjiIgraci = ig;
      }
    }
    if (Date.now() - zadnjaKopija > 5 * 60_000) {
      zadnjaKopija = Date.now();
      backup().catch(() => {});
    }
    await sleep(2000);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
