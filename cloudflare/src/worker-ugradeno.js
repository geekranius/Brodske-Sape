// Isti Worker, ali datoteke igre su ugrađene u kod (umjesto Workers Static Assets).
import worker, { Soba } from './worker.js';
import DATOTEKE, { OTISCI, PAKET, IZMJENE_EN, SVE, SVE_OTISCI } from './datoteke.gen.js';

export { Soba };

const MIME = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  webp: 'image/webp',
  webmanifest: 'application/manifest+json; charset=utf-8',
  jpg: 'image/jpeg',
  mp3: 'audio/mpeg',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  txt: 'text/plain; charset=utf-8',
};
// tekstovi su u paketu (prvi red: [putanja, duljina, otisak]), slike i zvuk u DATOTEKE
const TEKST = new Map();
{
  let od = PAKET.indexOf('\n') + 1;
  for (const [p, duljina] of JSON.parse(PAKET.slice(0, od))) TEKST.set(p, [od, (od += duljina)]);
}
// engleske izmjene hrvatskih datoteka (prvi red: [putanja, duljina, …]); zapis opisuje zbijeno() u prijevod/rjecnik.mjs
const NA_EN = new Map();
{
  let od = IZMJENE_EN.indexOf('\n') + 1;
  for (const [p, duljina] of JSON.parse(IZMJENE_EN.slice(0, od))) NA_EN.set(p, [od, (od += duljina)]);
}
function engleski(p) {
  const tekst = PAKET.slice(...TEKST.get(p));
  const l = JSON.parse(IZMJENE_EN.slice(...NA_EN.get(p)));
  let van = '';
  let a = 0;
  for (let i = 0; i < l.length; i += 3) {
    van += tekst.slice(a, a + l[i]) + l[i + 2];
    a += l[i] + l[i + 1];
  }
  return van + tekst.slice(a);
}
const cache = new Map();
function bytes(p) {
  if (SVE[p]) return SVE[p];
  if (p === '/paket.txt') return PAKET;
  if (p === '/en/izmjene.txt') return IZMJENE_EN;
  if (p.startsWith('/en/') && NA_EN.has(p.slice(3))) return engleski(p.slice(3));
  if (TEKST.has(p)) return PAKET.slice(...TEKST.get(p));
  if (!cache.has(p)) cache.set(p, Uint8Array.from(atob(DATOTEKE[p]), (c) => c.charCodeAt(0)));
  return cache.get(p);
}

const ASSETS = {
  async fetch(req) {
    const url = new URL(req.url);
    let p = decodeURIComponent(url.pathname);
    if (p === '/en') return new Response(null, { status: 301, headers: { location: '/en/' + url.search } });
    if (p.endsWith('/')) p += 'index.html';
    // popis otisaka za sw.js: jednim zahtjevom sazna što se od zadnjeg puta promijenilo
    if (p === '/popis.json') return Response.json(OTISCI, { headers: { 'cache-control': 'no-store' } });
    if (!OTISCI[p] && OTISCI[p + '.html']) p += '.html';
    // slike, zvuk, stilovi i neprevedene skripte engleske igre su iste datoteke iz korijena
    if (!OTISCI[p] && !SVE[p] && p.startsWith('/en/')) p = OTISCI[p.slice(3) + '.html'] ? p.slice(3) + '.html' : p.slice(3);
    const otisak = OTISCI[p] || SVE_OTISCI[p]; // js/sve.js nije u popisu: service worker je ne treba
    if (!otisak) return new Response('Nema te datoteke.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const ext = p.split('.').pop();
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      // JS/CSS se ne smiju miješati između verzija; Three.js je velik i ne mijenja se
      'cache-control': p.startsWith('/vendor/') ? 'public, max-age=86400' : 'no-cache',
      etag: `"${otisak}"`,
      'x-otisak': otisak, // Cloudflare etag pri sažimanju mijenja u W/"…"
    };
    if ((req.headers.get('if-none-match') || '').includes(headers.etag)) return new Response(null, { status: 304, headers });
    return new Response(req.method === 'HEAD' ? null : bytes(p), { headers });
  },
};

export default {
  fetch(req, env, ctx) {
    return worker.fetch(req, { ...env, ASSETS }, ctx);
  },
  scheduled(event, env, ctx) {
    return worker.scheduled(event, env, ctx);
  },
};
