// Mailovi i stranice Workera na jeziku igrača: pravi worker.js na bazi u memoriji, slanje je presretnuto.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as nodeModule from 'node:module';
import { noviD1 } from './pomoc/d1.mjs';
import { ostaciHrvatskog } from './pomoc/hrvatski.mjs';

const imaSqlite = await import('node:sqlite').then(() => true, () => false);
const opt = { skip: !imaSqlite || !nodeModule.registerHooks ? 'treba noviji Node 22' : false };
if (!opt.skip) nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : n(s, c)) });
const worker = opt.skip ? null : (await import('../cloudflare/src/worker.js')).default;

const ADRESA = 'https://igra.test';
async function svijet() {
  const mailovi = [];
  globalThis.fetch = async (url, o) => {
    assert.equal(String(url), 'https://mail.test/');
    mailovi.push(JSON.parse(o.body));
    return Response.json({ ok: true });
  };
  const env = { DB: await noviD1(), TAJNA: 'izmisljena-tajna-za-test', JAVNI_URL: ADRESA, APPS_SCRIPT_URL: 'https://mail.test/', APPS_SCRIPT_KLJUC: 'x' };
  const cekaju = [];
  const uzmi = async (put, { jezik, tijelo, token } = {}) => {
    const r = await worker.fetch(new Request(ADRESA + put, {
      method: tijelo ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '10.0.0.1', ...(jezik && { cookie: `a=b; bs_jezik=${jezik}` }), ...(token && { authorization: `Bearer ${token}` }) },
      body: tijelo && JSON.stringify(tijelo),
    }), env, { waitUntil: (p) => cekaju.push(p) });
    await Promise.all(cekaju.splice(0));
    return r;
  };
  return { env, mailovi, uzmi };
}
const tekst = (h) => h.replace(/<(style|script)[^]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/https?:\S+/g, ' ');
const bezHrvatskog = (t, sto) => assert.deepEqual(ostaciHrvatskog(tekst(t)), [], `${sto}: ${tekst(t).replace(/\s+/g, ' ')}`);

test('igrač engleske igre dobije engleske mailove i stranice, a hrvatski hrvatske', opt, async () => {
  const s = await svijet();
  const zajednica = { odrasla: true, privola: true, zajednica: true, pas: 'roxy' };
  await s.uzmi('/api/racun/novi', { jezik: 'en', tijelo: { ime: 'Rex Tester', lozinka: 'plavi-bicikl-42', email: 'rex@example.com' } });
  await s.uzmi('/api/racun/novi', { jezik: 'en', tijelo: { ime: 'Max Tester', lozinka: 'plavi-bicikl-42', email: 'max@example.com', ...zajednica } });
  await s.uzmi('/api/racun/zaboravljena', { jezik: 'en', tijelo: { ime: 'rex@example.com' } });
  // tjedni pregled: jezik je zapamćen na računu
  const [{ id }] = (await s.env.DB.prepare('SELECT id FROM racuni WHERE email = ?').bind('rex@example.com').all()).results;
  const sazetak = JSON.stringify({ started: true, level: 7, levelName: 'Good dog', questsDone: 9, questsTotal: 100, bones: 40, achievements: ['a'] });
  await s.env.DB.prepare('INSERT INTO racun_psi (racun, dog_id, data, sazetak, azurirano) VALUES (?, ?, ?, ?, ?)').bind(id, 'roxy', '{}', sazetak, Date.now()).run();
  await s.env.DB.prepare('UPDATE racuni SET tjedno_u = 0, tjedno_sazetak = ? WHERE id = ?').bind(JSON.stringify({ roxy: { level: 5, quests: 6, bones: 10, ach: 0 } }), id).run();
  await worker.scheduled({ cron: '0 6 * * *' }, s.env);
  assert.equal(s.mailovi.length, 4);
  for (const m of s.mailovi) {
    bezHrvatskog(m.subject, 'naslov');
    bezHrvatskog(m.html, 'html');
    bezHrvatskog(m.text, 'tekst');
    const linkovi = [...new Set(`${m.html} ${m.text}`.replaceAll('&amp;', '&').match(/https:\/\/igra\.test\/[^\s"<]*/g))];
    assert.ok(linkovi.length, m.subject);
    for (const l of linkovi) {
      assert.match(l, /\/en\/|[?&]j=en/, l);
      if (l.includes('/en/')) continue;
      const r = await s.uzmi(l.slice(ADRESA.length));
      assert.ok(r.status < 400, `${r.status} ${l}`);
      const h = await r.text();
      assert.match(h, /<html lang="en">/);
      bezHrvatskog(h, l);
    }
  }
  s.mailovi.length = 0;
  await s.uzmi('/api/racun/novi', { jezik: 'hr', tijelo: { ime: 'Ivo Tester', lozinka: 'plavi-bicikl-42', email: 'ivo@example.com' } });
  assert.ok(ostaciHrvatskog(tekst(s.mailovi[0].html)).length > 5);
  assert.doesNotMatch(s.mailovi[0].html, /j=en|\/en\//);
});
