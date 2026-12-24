// Cijela igra s novim psom: bot redom uzima questove koje pas smije uzeti, a napredak čuva sama igra
// na računu (pravi worker.js s bazom u memoriji), kao uživo. Usred questova stranica se ponovno
// učita i usporedi se je li sve ostalo.
//   NODE_PATH=$(npm root -g) [PAS=mo] [SVAKI=6] [BAZA=/tmp/x.json] node tests/igranje/cijela.mjs [quest …]
//   SVAKI=6     svaki šesti quest prekida se nakon prvog koraka; redom: osvježena stranica, srušena
//               kartica i poslužitelj koji ne odgovara
//   BAZA=…      napredak s kojim počinje (ako postoji) i kamo se sprema
//   PRESKOCI_Q=a,b  ove questove ne uzima; copor_* traže prijatelja (zajedno.mjs)
//   DAN=2026-12-24T10:00:00+01:00  igra misli da je taj dan (sat.mjs)
//   JEZIK=en    engleska igra (/en/): na kraju ispiše tekstove s ekrana u kojima je ostalo hrvatskog
//   MAX_MIN=60  nakon toliko minuta stane i spremi
// Traži Playwright i Node 22 (node:sqlite). Nikad ne dira pravi save ni pravi poslužitelj.
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as nodeModule from 'node:module';
import { noviD1 } from '../pomoc/d1.mjs';
import { datoteka } from '../pomoc/datoteke.mjs';
import { hrvatskiIzrazi, natrag, ostaciHrvatskog, skupljajTekstove, zaEngleski } from '../pomoc/hrvatski.mjs';
import { satStranice } from './sat.mjs';

const { chromium } = nodeModule.createRequire(import.meta.url)('playwright');
const ovdje = dirname(fileURLToPath(import.meta.url));
const { JEZIK = 'hr', PAS = 'roxy', BAZA = '', PRESKOCI_Q = '' } = process.env;
const KORIJEN = JEZIK === 'en' ? '/en/' : '/';
const SVAKI = Number(process.env.SVAKI ?? 6);
const rok = Date.now() + Number(process.env.MAX_MIN || 600) * 60_000;
const preskoci = new Set(PRESKOCI_Q.split(',').filter(Boolean));

// ------------------------------------------------------------ poslužitelj
nodeModule.registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : n(s, c)) });
const worker = (await import('../../cloudflare/src/worker.js')).default;
const env = {
  DB: await noviD1(), TAJNA: 'izmisljena-tajna-za-bota',
  SOBE: { idFromName: (k) => k, get: () => ({ fetch: async () => new Response('bez soba', { status: 503 }) }) }, // igra se bez prijatelja
  ASSETS: { fetch: async (q) => datoteka(q.url) },
};
let odmara = false; // Cloudflare s potrošenom kvotom: 429 bez našeg JSON-a
const server = createServer(async (q, o) => {
  const dijelovi = [];
  for await (const d of q) dijelovi.push(d);
  if (odmara && q.url.startsWith('/api/')) { o.writeHead(429, { 'content-type': 'text/html' }); return o.end('error code: 1027'); }
  try {
    const r = await worker.fetch(new Request(`http://localhost:${server.address().port}${q.url}`, { method: q.method, headers: { ...q.headers, 'cf-connecting-ip': '10.0.0.1' }, body: dijelovi.length ? Buffer.concat(dijelovi) : undefined }), env, { waitUntil: (p) => p?.catch?.(() => {}) });
    o.writeHead(r.status, Object.fromEntries(r.headers));
    o.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { o.writeHead(500); o.end(String(e)); }
});
await new Promise((r) => server.listen(0, r));
const ADRESA = `http://localhost:${server.address().port}`;

// ------------------------------------------------------------ preglednik
const greske = new Set();
const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' });
await satStranice(ctx);
await ctx.route('**/*', (r) => (r.request().url().startsWith(ADRESA) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
const novi = await (await fetch(`${ADRESA}/api/racun/novi`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ime: 'Bot Proba', lozinka: 'plavi-bicikl-42', email: 'bot@primjer.hr' }) })).json();
if (!novi.token) throw new Error('račun: ' + JSON.stringify(novi));
if (JEZIK === 'en') await ctx.addInitScript(skupljajTekstove);
await ctx.addInitScript((s) => { localStorage.setItem('bs_gfx', 'low'); if (!localStorage.getItem('bs_racun')) localStorage.setItem('bs_racun', s); }, JSON.stringify({ token: novi.token, id: novi.racun.id, ime: novi.racun.ime }));
await ctx.addInitScript((j) => localStorage.setItem('bs_jezik', j), JEZIK);
let p;
const stranica = async () => {
  p = await ctx.newPage();
  p.setDefaultNavigationTimeout(120000); // kad je stroj zauzet, učitavanje traje
  p.on('pageerror', (e) => greske.add(String(e.stack || e).slice(0, 400)));
  await p.goto(ADRESA + KORIJEN);
};
// bot traži natpise po hrvatskom, a u engleskoj igri ih prije toga vrati na hrvatski
const skripta = (f) => {
  const s = readFileSync(join(ovdje, f), 'utf8');
  return JEZIK === 'en' ? zaEngleski(s) : s;
};
/** Uđi u igru kao igrač: odaberi psa i klikni gumb. */
const udi = async () => {
  await p.waitForFunction(() => window.__brod?.racun?.signedIn && window.__brod.playPanel, null, { timeout: 120000 });
  if (PAS === 'moj') await p.evaluate(async () => { const C = await import(new URL('js/content.js', location.href)); C.DOG_BY_ID.moj.izgled ||= (await import(new URL('js/mojpas.js', location.href))).ZADANI_IZGLED; });
  await p.evaluate((pas) => { window.__brodPause = true; window.__brod.ui.selectDog?.(pas); window.__brod.ui.selectedDog = pas; window.__brod.ui.refreshJoinState(); }, PAS);
  const od = Date.now();
  while (!(await p.evaluate(() => !!window.__brod.game))) {
    await p.evaluate(() => { const b = document.getElementById('joinBtn'); if (!b.disabled && !window.__brod.game) b.click(); });
    await new Promise((r) => setTimeout(r, 1000));
    if (Date.now() - od > 90000) throw new Error('ne mogu ući u igru: ' + (await p.evaluate(() => document.body.innerText.slice(0, 500))));
  }
  if (JEZIK === 'en') await p.evaluate(hrvatskiIzrazi, natrag());
  for (const f of ['bot.js', 'posebno.js', 'igre.js', 'gradnja.js', 'skloniste.js', 'tamnice.js', 'divljina.js', 'zvijezde.js', 'sportovi.js']) await p.addScriptTag({ content: skripta(f) });
  await p.evaluate(async () => { window.__uvjet = (await import(new URL('js/ui.js', location.href))).meetsRequire; });
};
// tekstovi u kojima je ostalo hrvatskog
const vidjeni = new Set();
const pregledajTekstove = async () => {
  if (JEZIK !== 'en') return;
  for (const t of await p.evaluate(() => { const l = [...window.__tekstovi]; window.__tekstovi.clear(); return l; })) {
    if (vidjeni.has(t)) continue;
    vidjeni.add(t);
    const o = ostaciHrvatskog(t);
    if (o.length) console.log(`   🇭🇷 ${t.slice(0, 160)} [${o.slice(0, 5)}]`);
  }
};
const napredak = () => p.evaluate(() => structuredClone(window.__brod.game.progress));

// ------------------------------------------------------------ usporedba
const MIJENJA_SE = /^(lastPos$|put\.vidjen)/; // zapis o zadnjem dolasku
const razlike = (a, b, put = '', out = []) => {
  if (put && MIJENJA_SE.test(put)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) razlike(a[k], b[k], put ? `${put}.${k}` : k, out);
  else if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${put}: ${JSON.stringify(a)?.slice(0, 80)} → ${JSON.stringify(b)?.slice(0, 80)}`);
  return out;
};
const cekaj = (ms) => new Promise((r) => setTimeout(r, ms));
const NACINI = ['osvježi', 'sruši', 'odmara'];
let prekida = Math.max(0, NACINI.indexOf(process.env.NACIN)); // NACIN=sruši: počni od tog prekida
let izgubljeno = 0;
const prekini = async (id) => {
  const kako = NACINI[prekida++ % 3];
  if (kako === 'odmara') odmara = true;
  if (kako === 'sruši') await cekaj(5000); // kopija na uređaj ide svake 3 s
  const prije = await napredak();
  if (kako === 'sruši') { // kartica nestane bez pozdrava
    await p.evaluate(() => { Storage.prototype.setItem = () => {}; window.fetch = () => new Promise(() => {}); });
    await p.close();
    await stranica();
  } else await p.reload();
  await udi();
  const poslije = await napredak();
  odmara = false;
  const r = razlike(prije, poslije);
  if (r.length) izgubljeno++;
  console.log(`   💾 ${id}: ${kako}, korak ${prije.quests[id]?.step} → ${poslije.quests[id]?.step}, XP ${prije.xp} → ${poslije.xp}${r.length ? ' ⚠️ ' + r.slice(0, 12).join(' ; ') : ''}`);
};

// ------------------------------------------------------------ igra
const lose = new Map(); // quest → { n, od }: što ne prođe, pokuša se opet kad pas ojača ili otvori put
const zeljeni = process.argv.slice(2);
let gotovih = 0;
const od = Date.now();
try {
  await stranica();
  await udi();
  if (BAZA && existsSync(BAZA)) {
    await p.evaluate((s) => { const g = window.__brod.game; Object.assign(g.progress, s); g.saveSoon(); }, JSON.parse(readFileSync(BAZA, 'utf8')));
    await cekaj(5000);
    await p.reload();
    await udi();
  }
  while (Date.now() < rok) {
    const izbor = await p.evaluate(({ zeljeni: z, bez, kasnije }) => {
      const B = window.__brod; const g = B.game; const pr = g.progress;
      const ostalo = B.QUESTS.filter((q) => pr.quests[q.id]?.status !== 'done' && !bez.includes(q.id) && !/^copor_/.test(q.id) && (!z.length || z.includes(q.id)));
      const smije = ostalo.filter((q) => pr.quests[q.id] || window.__uvjet(q, pr));
      // kao igrač: prvo ono započeto, pa u istom kraju, pa redom
      smije.sort((a, b) => kasnije.includes(a.id) - kasnije.includes(b.id) || (pr.quests[b.id] ? 1 : 0) - (pr.quests[a.id] ? 1 : 0) || ((b.region || 'brod') === g.region ? 1 : 0) - ((a.region || 'brod') === g.region ? 1 : 0));
      return { id: smije[0]?.id, ostalo: ostalo.map((q) => q.id), razina: g.levelInfo.level, cekaRazinu: ostalo.map((q) => q.require?.level || 0).filter((l) => l > g.levelInfo.level).sort((a, b) => a - b)[0] };
    }, { zeljeni, bez: [...preskoci, ...[...lose].filter(([, l]) => l.n >= 5 || l.uzastopno).map(([id]) => id)], kasnije: [...lose].filter(([, l]) => l.od > gotovih).map(([id]) => id) });
    if (!izbor.id) {
      if (!izbor.cekaRazinu) { if (izbor.ostalo.length) console.log(`nedostupno: ${izbor.ostalo.join(', ')}`); break; }
      // igrač bi ovdje ponavljao tamnice i igre; bot samo dobije XP do sljedeće priče
      console.log(`📈 razina ${izbor.razina} → ${izbor.cekaRazinu} (preskočeno skupljanje XP-a)`);
      await p.evaluate(async (l) => { const g = window.__brod.game; const { LEVELS } = await import(new URL('js/content.js', location.href)); g.addXp(LEVELS[l - 1].xp - g.progress.xp); }, izbor.cekaRazinu);
      continue;
    }
    const { id } = izbor;
    const t = Date.now();
    const prekid = SVAKI && gotovih % SVAKI === SVAKI - 1 && !lose.has(id);
    if (prekid) {
      // odigraj prvi korak pa prekini
      await p.evaluate(() => { const b = window.__bot; b.stariKorak ||= b.napraviKorak; let n = 0; b.napraviKorak = async (q) => { if (n++) throw new Error('prekid'); return b.stariKorak(q); }; });
      await p.evaluate((q) => window.__bot.quest_(q), id);
      await prekini(id);
    }
    const r = await p.evaluate((q) => window.__bot.quest_(q), id);
    gotovih++;
    const { nalazi, log } = await p.evaluate(() => ({ nalazi: window.__bot.nalazi.splice(0), log: window.__bot.log.splice(0) }));
    if (r.ok) { lose.delete(id); for (const l of lose.values()) l.uzastopno = false; } else {
      const l = lose.get(id) || { n: 0, od: 0 };
      // drugi put zaredom bez ijednog gotovog questa između: sad nema smisla
      lose.set(id, { n: l.n + 1, od: gotovih + (r.gdje === 'davatelj' ? 5 : 20), uzastopno: l.od > gotovih });
    }
    console.log(`${r.ok ? '✅' : '❌'} ${id} ${r.ok ? `r${r.lvl} ${r.s}s` : JSON.stringify(r)} [${((Date.now() - t) / 1000).toFixed(0)} s, ukupno ${((Date.now() - od) / 60000).toFixed(0)} min]`);
    for (const n of nalazi) if (!n.info) console.log(`   ⚠️ ${n.vrsta} @${n.korak} (${n.reg} ${n.x}, ${n.z}): ${n.tekst} ${JSON.stringify({ d: n.d, s: n.s, bezPuta: n.bezPuta, tekst: n.tekst2, prozor: n.prozor, umor: n.umor })}`);
    if (!r.ok) for (const l of log.slice(-8)) console.log('      ' + l);
    await pregledajTekstove();
    if (BAZA) writeFileSync(BAZA, JSON.stringify(await napredak()));
  }
} catch (e) {
  console.error(e);
  lose.set('skripta', { n: 1 });
}
if (JEZIK === 'en') console.log(`Različitih tekstova na ekranu: ${vidjeni.size}`);
for (const e of greske) console.log('🐞 ' + e);
console.log(`Kraj: ${gotovih} questova, prekida ${prekida}, s razlikom ${izgubljeno}, nije prošlo: ${[...lose.keys()].join(', ') || 'ništa'}`);
await br.close().catch(() => {});
process.exit(lose.size || izgubljeno ? 1 : 0);
