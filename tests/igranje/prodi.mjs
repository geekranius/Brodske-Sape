// Pokreće igru u pravom pregledniku i pusti bota (bot.js) da prođe questove od početka do kraja.
//   node tests/igranje/prodi.mjs trz_prvi trz_srca …      (zadani redoslijed)
//   SLIKE=/tmp/slike  spremi sliku svakog mjesta i razgovora
//   PRESKOCI=1        igre i gradnju koje bot ne zna igrati označi kao gotove (piše „preskočeno”)
//   UZIVO=1  odmah ispisuje što bot nađe (korisno kod dugih questova)
//   DOG=krijes,jezero  kojim redom zove događanja u Divljini (idu pravim tempom, po 2–4 min)
//   SAVE=/tmp/x.json  učita i spremi napredak bota (nastavak gdje je stao), PAS=roxy
// Traži Playwright (nije ovisnost igre): NODE_PATH=$(npm root -g). Nikad ne dira pravi save.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ovdje = dirname(fileURLToPath(import.meta.url));
const korijen = join(ovdje, '../..');
const PORT = process.env.PORT || String(18000 + (process.pid % 2000));
const SAVE = process.env.SAVE || '';
const questovi = process.argv.slice(2);

const server = spawn('node', ['server.mjs'], { cwd: korijen, env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'bot-')) }, stdio: 'ignore' });
let gasim = false;
const kraj = async (kod) => { gasim = true; await br?.close().catch(() => {}); server.kill(); process.exit(kod); };
let br;
try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 960, height: 540 } });
  await p.route('**/*', (r) => (r.request().url().startsWith(`http://localhost:${PORT}`) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  const greske = [];
  p.on('pageerror', (e) => greske.push(String(e.stack || e).slice(0, 400)));
  if (process.env.UZIVO) p.on('console', (m) => { if (m.text().startsWith('BOT ')) console.log(m.text()); });
  server.on('exit', (kod, znak) => { if (!gasim) console.log(`server je stao: ${kod} ${znak}`); });
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) greske.push(m.text().slice(0, 300)); });
  await p.addInitScript(() => { localStorage.setItem('bs_gfx', 'low'); window.__brodPause = true; }); // bez crtanja od početka: spor stroj inače propusti odgovor servera
  await p.goto(`http://localhost:${PORT}/`);
  await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
  await p.evaluate(() => { window.__brodPause = true; });
  await p.evaluate((pas) => window.__brod.net.join('Bot', pas, '', '', null), process.env.PAS || 'roxy');
  await p.waitForFunction(() => window.__brod.game?.started || window.__brod.game, null, { timeout: 60000 });
  if (SAVE && existsSync(SAVE)) {
    const s = JSON.parse(readFileSync(SAVE, 'utf8'));
    await p.evaluate((pr) => { const g = window.__brod.game; Object.assign(g.progress, pr); g.restoreLastPosition(); g.refreshNpcMarkers(); g.refreshQuestVisuals(); g.updateHud(true); }, s);
  }
  // slike moraju postojati prije bota
  if (process.env.SLIKE) mkdirSync(process.env.SLIKE, { recursive: true });
  for (const f of ['bot.js', 'posebno.js', 'igre.js', 'gradnja.js', 'skloniste.js', 'tamnice.js', 'divljina.js', 'zvijezde.js', 'sportovi.js']) if (existsSync(join(ovdje, f))) await p.addScriptTag({ path: join(ovdje, f) });
  if (process.env.DOG) await p.evaluate((l) => { window.__dogRed = l.split(','); }, process.env.DOG);
  if (process.env.PRESKOCI) await p.evaluate(() => { window.__preskoci = true; });
  if (process.env.SLIKE) {
    let n = 0;
    await p.exposeFunction('__slikaj', (ime, url) => writeFileSync(join(process.env.SLIKE, `${String(++n).padStart(3, '0')}-${ime.replace(/[^\p{L}\d-]+/gu, '_')}.jpg`), Buffer.from(url.split(',')[1], 'base64')));
  }
  let lose = 0;
  for (const id of questovi) {
    const t = Date.now();
    const r = await p.evaluate((q) => window.__bot.quest_(q), id);
    if (!r.ok) lose++;
    const { nalazi, log } = await p.evaluate(() => ({ nalazi: window.__bot.nalazi.splice(0), log: window.__bot.log.splice(0) }));
    console.log(`${r.ok ? '✅' : '❌'} ${id} ${JSON.stringify(r)} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
    for (const n of nalazi) console.log(`   ${n.info ? 'ℹ️' : '⚠️'} ${n.vrsta} @${n.korak} (${n.reg} ${n.x}, ${n.z}): ${n.tekst}${n.pr ? JSON.stringify(n.pr) : ''}${n.info ? '' : ' ' + JSON.stringify({ d: n.d, s: n.s, bezPuta: n.bezPuta, tekst: n.tekst2 })}`);
    if (process.env.LOG || !r.ok) for (const l of log.slice(-(process.env.LOG ? 99 : 8))) console.log('      ' + l);
    if (SAVE) writeFileSync(SAVE, JSON.stringify(await p.evaluate(() => { window.__brod.game.rememberPosition(true); return window.__brod.game.progress; })));
  }
  for (const e of new Set(greske)) console.log('🐞 ' + e);
  console.log(lose ? `Nije prošlo: ${lose}` : 'Sve prođeno.');
  await kraj(lose ? 1 : 0);
} catch (e) {
  console.error(e);
  await kraj(2);
}
