// Datoteke igre za probne poslužitelje: public/ onakav kakav jest, a pod /en/ na engleskom.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import { engleski } from '../../prijevod/rjecnik.mjs';

const javno = fileURLToPath(new URL('../../public', import.meta.url));
const VRSTE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
export const sveSkripte = () => readdirSync(join(javno, 'js')).filter((f) => f.endsWith('.js')).map((f) => [f, readFileSync(join(javno, 'js', f), 'utf8')]);
const gotove = new Map();

export function datoteka(url) {
  let put = normalize(decodeURIComponent(new URL(url, 'http://x').pathname)).replace(/\/$/, '/index.html');
  const en = put.startsWith('/en/');
  if (en) put = put.slice(3);
  const p = join(javno, put);
  if (!p.startsWith(javno) || !existsSync(p)) return new Response('nema', { status: 404 });
  let tijelo;
  if (en && /\.(js|html|webmanifest)$/.test(put) && !put.startsWith('/vendor')) {
    if (!gotove.has(put)) gotove.set(put, engleski(put, readFileSync(p, 'utf8'), sveSkripte) ?? readFileSync(p));
    tijelo = gotove.get(put);
  } else tijelo = readFileSync(p);
  return new Response(tijelo, { headers: { 'content-type': VRSTE[extname(put)] || 'application/octet-stream' } });
}
