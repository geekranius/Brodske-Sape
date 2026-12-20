// Server igre bez grafike za `node host.mjs`: isti BrowserHost kao u kartici preglednika
// (IndexedDB + soba s kodom preko Cloudflarea), samo ga pokreće headless Chrome.
// Stanje je u window.konzola, a host.mjs ga čita preko DevTools protokola.
import { BrowserHost } from './browserhost.js';
import { listWorlds, createWorld, importWorld, exportJson, putWorld } from './worldstore.js';

const params = new URLSearchParams(location.search);
const base = (params.get('cloud') || '').replace(/\/$/, '');
const ime = (params.get('svijet') || 'Moj svijet').slice(0, 40);
const verzija = params.get('verzija') || '';

const stanje = (window.konzola = { stanje: 'start', kod: null, svijet: ime, igraci: [], poruka: '' });
const log = (...a) => {
  document.getElementById('log').textContent += a.join(' ') + '\n';
  console.log('[konzola]', ...a);
};

let bh = null;

async function start() {
  const worlds = await listWorlds();
  let w = worlds.find((x) => x.name === ime);
  if (!w) {
    w = await createWorld(ime);
    log('Napravljen novi svijet:', ime);
  }
  bh = new BrowserHost({
    world: w,
    base,
    racunBase: base,
    version: verzija,
    drive: null,
    onStatus: (s, a) => {
      stanje.stanje = s;
      stanje.poruka = a || '';
      log('stanje:', s, a || '');
    },
    onPlayers: (list) => {
      stanje.igraci = list.map((p) => `${p.name || '?'} (${p.dogId || '-'})`);
    },
  });
  stanje.kod = w.room;
  bh.start();
  log('Soba:', w.room);
}

// pozivi iz host.mjs
window.konzolaStop = async () => {
  if (bh) await bh.stop();
  return true;
};
window.konzolaIzvoz = async () => {
  if (!bh) return null;
  await bh.flush();
  return exportJson(bh.world);
};
window.konzolaUvoz = async (text) => {
  const worlds = await listWorlds();
  const w = worlds.find((x) => x.name === ime);
  let n = await importWorld(text, w?.id || null);
  if (n.name !== ime) n = await putWorld({ ...n, name: ime });
  log('Uvezen napredak u svijet:', ime);
  return n.name;
};
window.konzolaStart = () => start();

if (params.get('uvoz') === '1') {
  stanje.stanje = 'ceka_uvoz';
} else {
  start().catch((err) => {
    stanje.stanje = 'greska';
    stanje.poruka = err.message;
    log('greška:', err.message);
  });
}
