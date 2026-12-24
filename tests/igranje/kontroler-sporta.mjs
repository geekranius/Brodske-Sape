// Svaki sport od prozora do izlaza samo kontrolerom: križić i A u prozoru, palica, X, Y, B, LB i A u igri, View za izlaz.
//   NODE_PATH=$(npm root -g) node tests/igranje/kontroler-sporta.mjs [stolni nogomet …]
// Kontroler je lažan (navigator.getGamepads), ali prolazi kroz pravi platform.js. Traži Playwright; pravi save se ne dira.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const korijen = join(dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = process.env.PORT || String(18000 + (process.pid % 2000));
const adresa = `http://localhost:${PORT}`;
const server = spawn('node', ['server.mjs'], { cwd: korijen, env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'pad-')) }, stdio: 'ignore' });
let br;
let lose = 0;
try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1280, height: 720 }, locale: 'hr-HR' });
  p.on('pageerror', (e) => { lose++; console.log('🐞', String(e.stack || e).slice(0, 400)); });
  await p.route('**/*', (r) => (r.request().url().startsWith(adresa) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  await p.addInitScript(() => {
    localStorage.setItem('bs_gfx', 'low');
    window.__brodPause = true;
    window.pad = { index: 0, id: 'Proba', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.pad];
  });
  await p.goto(`${adresa}/`);
  await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
  await p.evaluate(() => window.__brod.net.join('Pad', 'roxy', '', '', null));
  await p.waitForFunction(() => window.__brod.game?.started, null, { timeout: 90000 });
  const sportovi = await p.evaluate(async () => {
    const { SPORTOVI } = await import('/js/sport-popis.js');
    const B = window.__brod;
    B.ui.closeAllModals();
    window.tik = (n) => { for (let i = 0; i < n; i++) { B.game.update(1 / 30, B.game.time); B.platform.update(1 / 30); } };
    window.gumb = (i, n = 2) => {
      window.pad.buttons[i] = { pressed: true, value: 1 };
      window.tik(n);
      window.pad.buttons[i] = { pressed: false, value: 0 };
      window.tik(2);
    };
    return SPORTOVI.map((s) => ({ id: s.id, region: s.region || 'divljina', x: s.prijava.x, z: s.prijava.z }));
  });
  const trazeni = process.argv.slice(2);
  for (const s of sportovi) {
    if (trazeni.length && !trazeni.includes(s.id)) continue;
    await p.evaluate((q) => window.__brod.game.travelTo(q.region, { x: q.x, z: q.z + 1.5, ry: 0, name: 'proba', icon: '🏅' }), s);
    for (let i = 0; i < 100; i++) {
      await p.waitForTimeout(100);
      if (await p.evaluate((q) => { window.tik(3); const g = window.__brod.game; return !g.traveling && g.region === q.region && Math.hypot(g.pos.x - q.x, g.pos.z - q.z) < 6; }, s)) break;
    }
    // X uz prijavu, pa križićem do gumba za početak
    const kako = await p.evaluate((id) => {
      const S = window.__brod.game.sportovi;
      window.__brod.ui.closeAllModals();
      S.zeljene[id] = { nacin: 'botovi', tezina: 0 };
      window.gumb(2);
      window.gumb(0);
      const samX = window.__brod.ui.modalOpen;
      if (!samX) S.otvori(id);
      window.tik(2);
      return samX ? 'X' : 'prozor otvoren izravno';
    }, s.id);
    let pritisaka = 0;
    for (; pritisaka < 30; pritisaka++) {
      const r = await p.evaluate(() => {
        const cilj = document.querySelector('#sportModal [data-sp="otvori"]:not([data-pozovi="1"])');
        const f = document.querySelector('.padFokus');
        if (!cilj) return 'nema';
        if (f === cilj) { window.gumb(0); return 'gotovo'; }
        if (!f) { window.gumb(13); return ''; }
        const a = f.getBoundingClientRect();
        const c = cilj.getBoundingClientRect();
        const dy = c.top + c.height / 2 - a.top - a.height / 2;
        window.gumb(Math.abs(dy) > 14 ? (dy > 0 ? 13 : 12) : c.left > a.left ? 15 : 14);
        return '';
      });
      if (r) break;
    }
    const krenulo = await (async () => {
      for (let i = 0; i < 80; i++) {
        if (await p.evaluate(() => { window.tik(6); return window.__brod.game.sportovi.run?.faza === 'igra'; })) return true;
        await p.waitForTimeout(50);
      }
      return false;
    })();
    if (!krenulo) { lose++; console.log(`❌ ${s.id}: igra nije počela (${kako}, ${pritisaka} pritisaka)`); await p.evaluate(() => window.__brod.ui.closeAllModals()); continue; }
    const o = await p.evaluate(() => {
      const g = window.__brod.game;
      const u = g.sportovi.run;
      const stiglo = [];
      const r = u.igra.radnja?.bind(u.igra);
      if (r) u.igra.radnja = (id, dolje) => { if (dolje) stiglo.push(id); return r(id, dolje); };
      const d = g.daska;
      if (d?.vozi) { const t = d.tipka.bind(d); d.tipka = (i) => { stiglo.push(`d${i}`); return t(i); }; }
      const gumba = d?.vozi ? 5 : (u.igra.gumbi?.() || []).filter((b) => !b.skok).length;
      const natpisi = [...document.querySelectorAll('[data-radnja] kbd, .spSkok kbd')].map((k) => k.textContent).join(' ');
      for (const i of d?.vozi ? [2, 1, 3, 4, 5] : [2, 3, 1, 4]) window.gumb(i);
      const potezi = new Set(stiglo).size;
      // palica: lijevo pa desno mora dati različit ulaz ili pomak
      const vidjeno = {};
      const vodi = u.igra.vodi?.bind(u.igra);
      let ulaz = 0;
      if (vodi) u.igra.vodi = (dt, ix, iz) => { ulaz = Math.max(ulaz, Math.abs(ix)); return vodi(dt, ix, iz); };
      if (g.letenje?.vozi) window.pad.buttons[7] = { pressed: true, value: 1 }; // gas
      const od = { x: g.pos.x, z: g.pos.z };
      window.pad.axes[0] = -1;
      window.tik(20);
      vidjeno.l = Math.hypot(g.pos.x - od.x, g.pos.z - od.z);
      window.pad.axes[0] = 1;
      window.tik(10);
      window.pad.axes[0] = 0;
      window.pad.buttons[0] = { pressed: true, value: 1 };
      window.tik(1);
      window.pad.buttons[7] = { pressed: false, value: 0 };
      const skok = g.keys.has('Space');
      window.pad.buttons[0] = { pressed: false, value: 0 };
      window.tik(1);
      if (d) delete d.tipka;
      return { gumba, natpisi, potezi, stiglo: stiglo.join(' '), ulaz: vodi ? ulaz : vidjeno.l, skok, prozor: window.__brod.ui.modalOpen };
    });
    const izasao = await p.evaluate(() => {
      const g = window.__brod.game;
      // View otvori izbor, B nastavi, a A u izboru ne smije izbaciti iz igre
      window.gumb(8);
      window.gumb(0);
      const jos = !!g.sportovi.run && g.izlazIgre.otvoreno;
      window.gumb(1);
      if (!jos || !g.sportovi.run || g.izlazIgre.otvoreno) return false;
      window.gumb(8);
      window.gumb(8);
      const van = !g.sportovi.run;
      if (!van) g.sportovi.izadi();
      window.__brod.ui.closeAllModals();
      window.tik(3);
      return van;
    });
    const dobro = o.potezi >= Math.min(o.gumba, 1) && !o.prozor && izasao && pritisaka < 30 && o.ulaz > 0.3;
    if (!dobro) lose++;
    console.log(`${dobro ? '✅' : '❌'} ${s.id}: otvara ${kako}, početak ${pritisaka} pritisaka, gumba ${o.gumba} (${o.natpisi}), stiglo ${o.stiglo || 'ništa'}, palica ${o.ulaz.toFixed(1)}, skok ${o.skok}, prozor ${o.prozor}, izlaz ${izasao}`);
  }
} catch (e) {
  lose++;
  console.error(e);
}
await br?.close().catch(() => {});
server.kill();
console.log(lose ? `Nije prošlo: ${lose}` : 'Kontroler radi u svim sportovima.');
process.exit(lose ? 1 : 0);
