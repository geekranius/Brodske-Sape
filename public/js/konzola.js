// Server igre bez grafike za `node host.mjs`: isti BrowserHost kao u kartici preglednika
// (IndexedDB + soba s kodom preko Cloudflarea), samo ga pokreće headless Chrome.
// Stanje je u window.konzola, a host.mjs ga čita preko DevTools protokola.
import { BrowserHost } from './browserhost.js';
import { Nadogradnja } from './nadogradnja-host.js';
import { listWorlds, createWorld, importWorld, exportJson, putWorld } from './worldstore.js';

const params = new URLSearchParams(location.search);
const base = (params.get('cloud') || '').replace(/\/$/, '');
const ime = (params.get('svijet') || 'Moj svijet').slice(0, 40);
const verzija = params.get('verzija') || '';
// --javno, --privatno, --ime i --najvise iz host.mjs; bez njih vrijedi ono što je svijet već imao
const postavke = {
  ...(params.has('javno') ? { javno: params.get('javno') === '1' } : {}),
  ...(params.get('ime') ? { javnoIme: params.get('ime').slice(0, 30) } : {}),
  ...(params.has('najvise') ? { najvise: Math.max(0, Math.round(Number(params.get('najvise')) || 0)) } : {}),
};

const stanje = (window.konzola = { stanje: 'start', kod: null, svijet: ime, igraci: [], poruka: '', najvise: 0, popis: '' });
const log = (...a) => {
  document.getElementById('log').textContent += a.join(' ') + '\n';
  console.log('[konzola]', ...a);
};

let bh = null;
let nadogradnja = null;
let igraci = [];

// host.mjs prelazi na novu verziju kad je popis igrača prazan, i prije toga pozove konzolaStop() i čeka
// ga. Zato se popis isprazni kad je nova verzija spremna i nitko nije usred igre, a najava i odbrojavanje idu u konzolaStop().
// Tako prijelaz s igračima radi i na računalima sa starijim host.mjs.
function osvjeziPopis() {
  const prelazi = !!nadogradnja?.spremna && !nadogradnja.zauzeto;
  stanje.igraci = prelazi ? [] : igraci;
  if (prelazi) stanje.popis = `Nova verzija ${nadogradnja.nova} je spremna: server je najavi igračima i prelazi na nju.`;
}

async function start() {
  const worlds = await listWorlds();
  let w = worlds.find((x) => x.name === ime);
  if (!w) {
    w = await createWorld(ime);
    log('Napravljen novi svijet:', ime);
  }
  Object.assign(w, postavke);
  bh = new BrowserHost({
    samoServer: true,
    onJavno: (s, tekst) => {
      if (s === 'kasnije') return;
      stanje.popis = s === 'ok' ? `Server je na popisu javnih servera kao "${tekst}".` : s === 'ne' ? `Server nije na popisu javnih servera: ${tekst}` : 'Server je privatan (ulaz samo s kodom).';
    },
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
      igraci = list.map((p) => `${p.name || '?'} (${p.dogId || '-'})`);
      osvjeziPopis();
    },
  });
  stanje.kod = w.room;
  stanje.najvise = bh.granica();
  bh.start();
  nadogradnja = new Nadogradnja({
    host: bh.host,
    moja: verzija,
    dohvati: async () => (await (await fetch(base + '/api/status?ceka=1', { cache: 'no-store' })).json()).version,
  });
  if (verzija && base) nadogradnja.kreni();
  setInterval(osvjeziPopis, 1000);
  log('Soba:', w.room);
}

// pozivi iz host.mjs
let gasenje = null;
window.konzolaStop = async () => {
  if (!bh) return true;
  await bh.flush(); // ako se računalo gasi, svijet je spremljen i prije odbrojavanja
  await nadogradnja?.prijelaz();
  nadogradnja?.stani();
  gasenje ??= bh.stop();
  await gasenje;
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
