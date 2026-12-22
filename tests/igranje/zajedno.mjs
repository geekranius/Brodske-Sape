// Dva bota u dva preglednika na istom serveru prođu questove za više pasa: predvorje, ekipa, pohodi.
//   NODE_PATH=$(npm root -g) [PSI=roxy,mo] [SAVE=/tmp/x.json] node tests/igranje/zajedno.mjs copor_zov copor_oblaci …
// Pohodi teku u stvarnom vremenu. Nikad ne dira pravi save.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const ovdje = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || String(18000 + (process.pid % 2000));
const SAVE = process.env.SAVE || '';
const psi = (process.env.PSI || 'roxy,mo').split(',');
const VRSTA = { copor_zov: 'tamnica', copor_oblaci: 'oblaci', copor_vrt: 'vrt', copor_izazov: 'tamnica' };

const server = spawn('node', ['server.mjs'], { cwd: join(ovdje, '../..'), env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'bot-')) }, stdio: 'ignore' });
let br;
let lose = 0;
const greske = new Set();
try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const str = [];
  for (const [i, pas] of psi.entries()) {
    const p = await (await br.newContext({ viewport: { width: 960, height: 540 } })).newPage();
    await p.route('**/*', (r) => (r.request().url().startsWith(`http://localhost:${PORT}`) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
    p.on('pageerror', (e) => greske.add(String(e.stack || e).slice(0, 400)));
    await p.addInitScript(() => { localStorage.setItem('bs_gfx', 'low'); });
    await p.goto(`http://localhost:${PORT}/`);
    await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
    await p.evaluate(() => { window.__brodPause = true; });
    await p.evaluate(([ime, d]) => window.__brod.net.join(ime, d, '', '', null), [`Bot${i + 1}`, pas]);
    await p.waitForFunction(() => window.__brod.game, null, { timeout: 60000 });
    if (SAVE && existsSync(SAVE)) await p.evaluate((pr) => { const g = window.__brod.game; Object.assign(g.progress, pr); g.refreshNpcMarkers(); g.refreshQuestVisuals(); g.updateHud(true); }, JSON.parse(readFileSync(SAVE, 'utf8')));
    for (const f of ['bot.js', 'posebno.js', 'pohod.js']) await p.addScriptTag({ path: join(ovdje, f) });
    str.push(p);
  }
  const svi = (f, a) => Promise.all(str.map((p, i) => p.evaluate(f, { i, ...a })));
  const klik = (p, s) => p.evaluate((q) => window.__bot.klik(q), s);
  // gumb u prozoru ekipe čeka da stigne stanje s domaćina
  const kadGumb = async (p, s) => { for (let k = 0; k < 40; k++) { await p.evaluate(() => { const h = window.__brod.game.pohod; if (!h.otvoren) h.otvori(); h.crtaj(true); }); if (await klik(p, s)) return true; await new Promise((r) => setTimeout(r, 150)); } throw new Error(`nema gumba ${s}: ${await p.evaluate(() => document.getElementById('pohodBody').innerText.slice(0, 300))}`); };
  const pohod = async (vrsta, izazov) => {
    const [a, b] = str;
    const imaju = await a.evaluate(() => !!window.__brod.game.pohod.moja);
    if (!imaju) {
      await kadGumb(a, '[data-p="stvori"]');
      await kadGumb(b, '[data-p="udi"]');
    }
    await kadGumb(a, `[data-p="vrsta"][data-v="${vrsta}"]`);
    for (let k = 0; k < izazov; k++) { const sad = await a.evaluate(() => window.__brod.game.pohod.moja.izazov); if (sad >= izazov) break; await kadGumb(a, '[data-p="izazov"][data-v="1"]'); await new Promise((r) => setTimeout(r, 200)); }
    await new Promise((r) => setTimeout(r, 400));
    for (const p of str) if (!(await p.evaluate(() => { const g = window.__brod.game; return g.pohod.moja?.clanovi.find((c) => c.id === g.selfId)?.spreman; }))) await kadGumb(p, '[data-p="spreman"][data-v="1"]');
    const r = await svi(() => window.__bot.pohod());
    for (const [i, x] of r.entries()) console.log(`   ${x.ok ? '🌀' : '❌'} ${psi[i]} ${JSON.stringify(x)}`);
    await svi(() => window.__bot.uzivo(() => window.__brod.game.pohod.otvoren && window.__brod.game.pohod.moja?.stanje !== 'igra', 12));
    return r.every((x) => x.ok);
  };

  for (const id of process.argv.slice(2)) {
    const t = Date.now();
    // prihvati i dođi do koraka koji traži ekipu
    const korak = (a) => str[a].evaluate((q) => window.__brod.game.progress.quests[q]?.status === 'done' ? 'gotov' : window.__brod.game.progress.quests[q]?.step ?? 'novi', id);
    let ok = true;
    for (let k = 0; k < 12 && ok; k++) {
      const s = [await korak(0), await korak(1)];
      if (s.every((x) => x === 'gotov')) break;
      const treba = await svi(({ id: q }) => {
        const G = window.__brod.game; const st = G.progress.quests[q];
        const f = st?.status === 'active' && window.__brod.QUESTS.find((x) => x.id === q).steps[st.step].flag;
        return f && f !== 'poh_predvorje' ? f : null;
      }, { id });
      if (treba.some(Boolean)) {
        if (treba.every((f) => !f || f === 'poh_ekipa')) { await svi(({ i }) => i); await kadGumb(str[0], '[data-p="stvori"]'); await kadGumb(str[1], '[data-p="udi"]'); await svi(() => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.length > 1, 10)); await svi(() => window.__bot.tik(5)); continue; }
        const iz = treba.includes('poh_izazov3') ? Math.min(3, ...(await svi(() => window.__brod.game.pohod.p.izazov))) : 0;
        ok = await pohod(VRSTA[id], iz);
        await svi(() => { window.__brod.game.ui.closeAllModals(); });
      } else {
        // sve što ide bez ekipe: davatelj, portal, javljanje Buri
        const r = await svi(async ({ id: q }) => {
          const G = window.__brod.game; const B = window.__bot; const Q = window.__brod.QUESTS.find((x) => x.id === q);
          if (G.region === 'pohod') { G.pohod.klik('predvorje'); await B.uzivo(() => G.region === 'predvorje' && !G.traveling, 20); }
          const st = () => G.progress.quests[q];
          if (st()?.status === 'done') return true;
          if (!st()) { await B.lik(Q.giver, Q); if (!st()) await B.lik(Q.giver, Q); return !!st(); }
          return B.napraviKorak(Q);
        }, { id });
        ok = r.every(Boolean);
      }
    }
    const kraj = [await korak(0), await korak(1)];
    ok = ok && kraj.every((x) => x === 'gotov');
    if (!ok) lose++;
    console.log(`${ok ? '✅' : '❌'} ${id} ${JSON.stringify(kraj)} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
    for (const [i, p] of str.entries()) {
      const { nalazi, log } = await p.evaluate(() => ({ nalazi: window.__bot.nalazi.splice(0), log: window.__bot.log.splice(0) }));
      for (const n of nalazi) console.log(`   ${n.info ? 'ℹ️' : '⚠️'} ${psi[i]} ${n.vrsta}: ${n.tekst}`);
      if (!ok || process.env.LOG) for (const l of log.slice(-10)) console.log(`      ${psi[i]} ${l}`);
    }
    if (SAVE) writeFileSync(SAVE, JSON.stringify(await str[0].evaluate(() => window.__brod.game.progress)));
    if (!ok) break;
  }
} catch (e) {
  console.error(e);
  lose = 1;
}
for (const e of greske) console.log('🐞 ' + e);
console.log(lose ? 'Nije prošlo.' : 'Sve prođeno.');
await br?.close().catch(() => {});
server.kill();
process.exit(lose ? 1 : 0);
