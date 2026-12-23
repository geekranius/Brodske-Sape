// Prijave iz igre: slika ekrana ostaje kod autora, granice broja prijava, skrivanje imena na slici.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { noviD1 } from './pomoc/d1.mjs';
import { skrivac } from '../public/js/snimka.js';

const imaSqlite = await import('node:sqlite').then(() => true, () => false);
const opt = { skip: !imaSqlite || !nodeModule.registerHooks ? 'treba noviji Node 22' : false };
if (!opt.skip) {
  const lazni = 'data:text/javascript,export class DurableObject{}';
  nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: lazni, shortCircuit: true } : n(s, c)) });
}
const worker = opt.skip ? null : (await import('../cloudflare/src/worker.js')).default;
const JPEG = `data:image/jpeg;base64,/9j/${'A'.repeat(400)}`;

async function server() {
  const env = { DB: await noviD1(), TAJNA: 'izmisljena', ADMIN_KLJUC: 'izmisljeni-kljuc', GITHUB_TOKEN: 'x', GITHUB_API: 'https://github.test' };
  const issuei = [];
  globalThis.fetch = async (url, o) => {
    issuei.push(JSON.parse(o.body));
    return Response.json({ number: issuei.length, html_url: `https://github.test/${issuei.length}` });
  };
  const zovi = (put, { ip = '1.1.1.1', kljuc, tijelo, method = tijelo ? 'POST' : 'GET' } = {}) =>
    worker.fetch(new Request(`https://igra.test${put}`, { method, headers: { 'cf-connecting-ip': ip, ...(kljuc && { authorization: `Bearer ${kljuc}` }) }, body: tijelo && JSON.stringify(tijelo) }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
  const prijavi = (dodaj = {}, ip) => zovi('/api/prijedlozi', { ip, tijelo: { vrsta: 'bug', naslov: 'Pas propada', opis: 'Propao sam kroz most.', ...dodaj } });
  return { env, issuei, zovi, prijavi };
}

test('slika ekrana: na GitHub ide samo poveznica, sliku otvara samo autor', opt, async () => {
  const s = await server();
  const j = await (await s.prijavi({ slika: JPEG })).json();
  assert.equal(j.slika, true);
  assert.match(s.issuei[0].body, new RegExp(`greske\\.html#slika=${j.id}`));
  assert.ok(!s.issuei[0].body.includes('base64'));
  assert.equal((await s.zovi(`/api/admin/slike/${j.id}`)).status, 401);
  assert.equal((await s.zovi('/api/admin/slike', { kljuc: 'krivi' })).status, 401);
  const kljuc = s.env.ADMIN_KLJUC;
  const r = await s.zovi(`/api/admin/slike/${j.id}`, { kljuc });
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
  assert.match(r.headers.get('cache-control'), /no-store/);
  assert.equal(new Uint8Array(await r.arrayBuffer())[0], 0xff);
  assert.equal((await (await s.zovi('/api/admin/slike', { kljuc })).json()).slike[0].issue_broj, 1);
  await s.zovi(`/api/admin/slike/${j.id}`, { kljuc, method: 'DELETE' });
  assert.equal((await s.zovi(`/api/admin/slike/${j.id}`, { kljuc })).status, 404);
});

test('bez slike nema poveznice, a neispravna slika ne ruši prijavu', opt, async () => {
  const s = await server();
  assert.equal((await (await s.prijavi()).json()).slika, undefined);
  const j = await (await s.prijavi({ slika: 'data:image/svg+xml;base64,PHN2Zz4=' })).json();
  assert.equal(j.slika, false);
  assert.ok(j.url);
  assert.ok(!s.issuei.some((i) => i.body.includes('#slika=')));
});

test('jedan igrač može poslati 30 prijava na sat, drugi i dalje šalje', opt, async () => {
  const s = await server();
  for (let i = 0; i < 30; i++) assert.equal((await s.prijavi()).status, 200, `prijava ${i + 1}`);
  assert.equal((await s.prijavi()).status, 429);
  assert.equal((await s.prijavi({}, '2.2.2.2')).status, 200);
});

test('slike starije od 60 dana se brišu', opt, async () => {
  const s = await server();
  const j = await (await s.prijavi({ slika: JPEG })).json();
  const nova = await (await s.prijavi({ slika: JPEG })).json();
  await s.env.DB.prepare('UPDATE prijave_slike SET kreirano = ? WHERE prijedlog = ?').bind(Date.now() - 61 * 86400000, j.id).run();
  await worker.scheduled({ cron: '17 3 * * *' }, s.env);
  const { results } = await s.env.DB.prepare('SELECT prijedlog FROM prijave_slike').all();
  assert.deepEqual(results.map((r) => r.prijedlog), [nova.id]);
});

test('na slici nema imena igrača, maila ni kodova', () => {
  const t = skrivac(['Ana', 'Žac', 'A.B', '']);
  assert.equal(t('Ana · Roxy i Anakonda'), '••• · Roxy i Anakonda');
  assert.equal(t('ŽAC, žac! Ana Ana'), '•••, •••! ••• •••');
  assert.equal(t('A.B i AxB'), '••• i AxB');
  assert.equal(t('ana@primjer.hr SAPA-ABC123'), '[mail skriven] •••');
  assert.equal(skrivac([])('Trg\u0001 pobjede'), 'Trg pobjede');
});

test('izmišljen ključ developera ne diže granicu, a developerove prijave ne troše tuđi dnevni broj', opt, async () => {
  const s = await server();
  for (let i = 0; i < 30; i++) await s.prijavi({ dev: 'a'.repeat(64) });
  assert.equal((await s.prijavi({ dev: 'a'.repeat(64) })).status, 429);
  const st = s.env.DB.prepare("INSERT INTO prijedlozi (id, vrsta, naslov, opis, kreirano, ip_hash) VALUES (?, 'bug', 'n', 'o', ?, 'dev')");
  for (let i = 0; i < 600; i++) await st.bind(`d${i}`, Date.now()).run();
  assert.equal((await s.prijavi({}, '2.2.2.2')).status, 200);
});
