// Isti Worker, ali datoteke igre su ugrađene u kod (umjesto Workers Static Assets).
import worker, { Soba } from './worker.js';
import DATOTEKE, { OTISCI } from './datoteke.gen.js';

export { Soba };

const MIME = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  webmanifest: 'application/manifest+json; charset=utf-8',
  jpg: 'image/jpeg',
  mp3: 'audio/mpeg',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  txt: 'text/plain; charset=utf-8',
};
const cache = new Map();
function bytes(p) {
  if (!cache.has(p)) cache.set(p, Uint8Array.from(atob(DATOTEKE[p]), (c) => c.charCodeAt(0)));
  return cache.get(p);
}

const ASSETS = {
  async fetch(req) {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.endsWith('/')) p += 'index.html';
    // popis otisaka za sw.js: jednim zahtjevom sazna što se od zadnjeg puta promijenilo
    if (p === '/popis.json') return Response.json(OTISCI, { headers: { 'cache-control': 'no-store' } });
    if (!DATOTEKE[p] && DATOTEKE[p + '.html']) p += '.html';
    if (!DATOTEKE[p]) return new Response('Nema te datoteke.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    const ext = p.split('.').pop();
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      // JS/CSS se ne smiju miješati između verzija; Three.js je velik i ne mijenja se
      'cache-control': p.startsWith('/vendor/') ? 'public, max-age=86400' : 'no-cache',
      etag: `"${OTISCI[p]}"`,
      'x-otisak': OTISCI[p], // Cloudflare etag pri sažimanju mijenja u W/"…"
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
