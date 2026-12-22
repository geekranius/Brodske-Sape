// Zapis grešaka: sve što igraču pukne pamti se ovdje, šalje autoru igre na server
// (/api/greske, bez osobnih podataka) i može se jednim gumbom prijaviti na GitHub.
// Poruke koje igrač vidi: uzPoruku(element, …) uz njih doda gumb „🐞 Prijavi grešku”.

// Osobni podaci ne idu nikamo: mail i brojevi telefona se skrivaju već u igri (i još jednom na serveru).
export function redact(s) {
  return String(s || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[mail skriven]')
    .replace(/(?:\+|00)?\d[\d\s/().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '[broj skriven]' : m));
}

// adrese skripti skraćene na ime datoteke, ostale adrese bez upita (kodovi, tokeni)
const skrati = (s) => String(s || '')
  .replace(/https?:\/\/[^\s)]+\/(?=[^/\s)]+\.m?js)/g, '')
  .replace(/(https?:\/\/[^\s?#)]+)[?#][^\s)]*/g, '$1');
export const ocistiPoruku = (s, max = 240) => redact(skrati(s)).replace(/\s+/g, ' ').trim().slice(0, max);

export function ocistiStog(err) {
  const st = typeof err?.stack === 'string' ? err.stack : '';
  return redact(skrati(st)).split('\n').map((l) => l.trim()).filter((l) => l && !/^\w*Error\b/.test(l)).slice(0, 8).join('\n').slice(0, 900);
}

// Stvari koje nisu greške igre: dodaci preglednika, prekinuti zahtjevi, zvuk prije prvog dodira.
export function sum(poruka, izvor = '') {
  return /ResizeObserver loop|^Script error\.?$|AbortError|The play\(\) request|pointer ?lock|user gesture|user activation/i.test(poruka) || /(?:chrome|moz|safari|safari-web)-extension:/.test(izvor);
}

// Neuspjela prijava, zauzeto ime, krivi kod…: server je uredno odgovorio, pa to nije kvar.
export const ocekivana = (err) => err?.status >= 400 && err?.status < 500;

export function uredaj() {
  const ua = navigator.userAgent || '';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iOS/iPadOS' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? (/SteamOS|Steam Deck/i.test(ua) ? 'SteamOS' : 'Linux') : 'nepoznato';
  const br = /DuckDuckGo|Ddg\//.test(ua) ? 'DuckDuckGo' : /SamsungBrowser\//.test(ua) ? 'Samsung Internet' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'nepoznat';
  const ver = (ua.match(/(?:Edg|OPR|Firefox|Chrome|Version)\/(\d+)/) || [])[1] || '';
  return `${br} ${ver} · ${os} · ekran ${screen.width}×${screen.height} @${(devicePixelRatio || 1).toFixed(2)}x · prozor ${innerWidth}×${innerHeight}`;
}

// ------------------------------------------------------------ zapis
const LOG = []; // zadnjih 12, ide i uz običnu prijavu buga
const RED = new Map(); // čeka slanje
const poslano = new Set();
const NAJVISE = 25; // različitih grešaka po otvaranju igre
let slanje = { baze: [], kontekst: () => ({}) };
let timer = null;

export const saljeSe = () => {
  try {
    return localStorage.getItem('bs_greske') !== '0';
  } catch {
    return true;
  }
};
export function postaviSlanje(da) {
  try {
    localStorage.setItem('bs_greske', da ? '1' : '0');
  } catch {
    /* privatni način rada */
  }
  if (!da) RED.clear();
}

// vrsta: 'js' (neuhvaćena), 'konzola', 'poruka' (igrač ju je vidio na ekranu)
export function zapisi(vrsta, poruka, { mjesto = '', detalji = '', err = null, izvor = '' } = {}) {
  const t = ocistiPoruku(poruka);
  if (!t || sum(t, izvor)) return null;
  const zadnja = LOG[LOG.length - 1];
  let g = zadnja && zadnja.poruka === t && zadnja.mjesto === mjesto ? zadnja : null;
  if (g) g.n++;
  else {
    const d = new Date();
    g = { vrsta, mjesto, poruka: t, detalji: ocistiPoruku(detalji || err?.detalji), stog: ocistiStog(err), n: 1, kad: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
    LOG.push(g);
    if (LOG.length > 12) LOG.shift();
  }
  const k = `${mjesto}|${t}`;
  if (saljeSe() && !poslano.has(k) && poslano.size + RED.size < NAJVISE) {
    RED.set(k, g);
    timer ||= setTimeout(posalji, 3000);
  }
  return g;
}

export const zadnje = () => LOG.slice();
export function zadnjeGreske() {
  return LOG.map((l) => `[${l.kad}] ${l.mjesto ? `${l.mjesto}: ` : ''}${l.poruka}${l.detalji ? ` (${l.detalji})` : ''}${l.n > 1 ? ` (×${l.n})` : ''}`).join(' | ').slice(-1500);
}

export function ukljuciSlanje(o) {
  slanje = { ...slanje, ...o };
  if (RED.size) timer ||= setTimeout(posalji, 1000);
}

function posalji() {
  timer = null;
  if (!RED.size || !slanje.baze.length) return;
  const greske = [...RED.values()].slice(0, 10).map(({ vrsta, mjesto, poruka, detalji, stog, n }) => ({ vrsta, mjesto, poruka, detalji, stog, n }));
  for (const k of [...RED.keys()].slice(0, 10)) {
    RED.delete(k);
    poslano.add(k);
  }
  let k = {};
  try {
    k = slanje.kontekst() || {};
  } catch {
    /* igra je možda upravo pukla: šalji bez konteksta */
  }
  const body = JSON.stringify({ greske, verzija: k.verzija, kontekst: k });
  // tiho: neuspjelo slanje greške ne smije napraviti novu grešku
  for (const b of slanje.baze) fetch(`${b}/api/greske`, { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  if (RED.size) timer = setTimeout(posalji, 3000);
}

// ------------------------------------------------------------ prijava igrača
export function otvoriPrijavu(greska) {
  window.dispatchEvent(new CustomEvent('bs-prijava', { detail: { greska } }));
}

function gumb(g) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'prijaviGresku';
  b.textContent = '🐞 Prijavi grešku';
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    otvoriPrijavu(g);
  });
  return b;
}

// Zapiši grešku koju igrač vidi u elementu i dodaj gumb za prijavu iza teksta.
export function uzPoruku(el, mjesto, err, detalji = '') {
  if (!el || ocekivana(err)) return;
  const g = zapisi('poruka', el.textContent || err?.message, { mjesto, detalji, err });
  if (g) el.append(' ', gumb(g));
}

if (typeof window !== 'undefined' && !window.__bsLog) {
  window.__bsLog = LOG;
  const neuhvacena = (poruka, o) => {
    const g = zapisi('js', poruka, o);
    if (g && g.n === 1) window.dispatchEvent(new CustomEvent('bs-greska', { detail: { greska: g } }));
  };
  window.addEventListener('error', (e) => {
    if (!e.message && !e.error) return; // slika ili skripta koja se nije učitala
    neuhvacena(`${e.message || e.error?.message}${e.filename ? ` (${e.filename.split('/').pop()}:${e.lineno})` : ''}`, { err: e.error, izvor: e.filename || '' });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    if (r?.name === 'AbortError' || r?.name === 'NotAllowedError') return;
    neuhvacena(r?.message || r, { err: r, izvor: r?.stack || '' });
  });
  const orig = console.error.bind(console);
  console.error = (...a) => {
    try {
      zapisi('konzola', a.map((x) => (x instanceof Error ? x.message : typeof x === 'string' ? x : '')).join(' '), { err: a.find((x) => x instanceof Error) });
    } catch {
      /* zapis nikad ne smije srušiti igru */
    }
    orig(...a);
  };
  // greške iz vremena dok se igra tek učitavala (rana skripta u index.html)
  for (const r of window.__bsRane?.splice(0) || []) zapisi('js', r.poruka, { err: r.err, izvor: r.izvor, mjesto: 'učitavanje' });
  window.addEventListener('pagehide', posalji);
}
