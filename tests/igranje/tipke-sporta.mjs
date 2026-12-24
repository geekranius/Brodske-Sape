// Pravim tipkama i mišem provjeri svaki sport: brojevi, klikovi, E i Q moraju doći do sporta, a ne do trake moći u Divljini.
//   NODE_PATH=$(npm root -g) node tests/igranje/tipke-sporta.mjs [stolni nogomet …]
// Bot (sportovi.js) sport igra izravno, pa ovakvu grešku ne vidi. Traži Playwright; pravi save se ne dira.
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
const server = spawn('node', ['server.mjs'], { cwd: korijen, env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'tipke-')) }, stdio: 'ignore' });
let br;
let lose = 0;
try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1280, height: 720 }, locale: 'hr-HR' });
  p.on('pageerror', (e) => { lose++; console.log('🐞', String(e.stack || e).slice(0, 400)); });
  await p.route('**/*', (r) => (r.request().url().startsWith(adresa) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  await p.addInitScript(() => { localStorage.setItem('bs_gfx', 'low'); window.__brodPause = true; });
  await p.goto(`${adresa}/`);
  await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
  await p.evaluate(() => window.__brod.net.join('Tipke', 'roxy', '', '', null));
  await p.waitForFunction(() => window.__brod.game?.started, null, { timeout: 90000 });
  const sportovi = await p.evaluate(async () => {
    const { SPORTOVI } = await import('/js/sport-popis.js');
    const B = window.__brod;
    B.ui.closeAllModals();
    window.tik = (n) => { for (let i = 0; i < n; i++) B.game.update(1 / 30, B.game.time); };
    window.poruke = [];
    const toast = B.ui.toast.bind(B.ui);
    B.ui.toast = (o) => { window.poruke.push(o.title); return toast(o); };
    window.pustenMis = 0;
    const pusti = document.exitPointerLock.bind(document);
    document.exitPointerLock = () => { window.pustenMis++; pusti(); };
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
    await p.evaluate((id) => {
      const S = window.__brod.game.sportovi;
      window.__brod.ui.closeAllModals();
      S.otvori(id);
      S.zeljene[id] = { nacin: 'botovi', tezina: 0 };
      S.crtajProzor();
      document.querySelector('#sportModal [data-sp="otvori"]:not([data-pozovi="1"])')?.click();
    }, s.id);
    const krenulo = await (async () => {
      for (let i = 0; i < 80; i++) {
        if (await p.evaluate(() => { window.tik(6); return window.__brod.game.sportovi.run?.faza === 'igra'; })) return true;
        await p.waitForTimeout(50);
      }
      return false;
    })();
    if (!krenulo) { lose++; console.log(`❌ ${s.id}: igra nije počela`); continue; }
    const gumbi = await p.evaluate(() => {
      const u = window.__brod.game.sportovi.run;
      window.stiglo = [];
      const r = u.igra.radnja?.bind(u.igra);
      if (r) u.igra.radnja = (id, dolje) => { window.stiglo.push(`${id}${dolje ? '+' : '-'}`); return r(id, dolje); };
      window.poruke.length = 0;
      window.pustenMis = 0;
      const d = window.__brod.game.daska;
      if (d?.vozi) { const t = d.tipka.bind(d); d.tipka = (i) => { window.stiglo.push(`d${i}+`); return t(i); }; window.vratiDasku = () => { delete d.tipka; }; }
      return { n: u.igra.gumbi?.().filter((b) => !b.skok).length || 0, daska: !!d?.vozi };
    });
    for (const k of ['1', '2', '3', '4']) {
      await p.keyboard.press(k, { delay: 40 });
      await p.evaluate(() => window.tik(2));
    }
    const odBrojeva = await p.evaluate(() => window.stiglo.splice(0));
    await p.mouse.move(640, 330);
    for (const k of ['right', 'left', 'e', 'q', 'f', 'r']) {
      if (k.length > 1) await p.mouse.click(640, 330, { button: k, delay: 40 });
      else await p.keyboard.press(k, { delay: 40 });
      await p.evaluate(() => window.tik(2));
    }
    const o = await p.evaluate(() => {
      return { stiglo: window.stiglo, poruke: window.poruke, mis: window.pustenMis, meni: document.body.classList.contains('dvMeniOtv'), prozor: window.__brod.ui.modalOpen, igra: !!window.__brod.game.sportovi.run };
    });
    // isto bez miša: J i K umjesto klikova, L i I za ostalo, a u utrkama je treća moć na F (O otvara postavke)
    const bezMisa = await (async () => {
      await p.evaluate(() => { window.stiglo.length = 0; });
      for (const k of ['k', 'j', 'l', 'i', 'f']) {
        await p.keyboard.press(k, { delay: 40 });
        await p.evaluate(() => window.tik(2));
      }
      return p.evaluate(() => window.stiglo);
    })();
    const [prva, druga] = s.id.length % 2 ? ['9', '9'] : ['Escape', 'Enter'];
    await p.evaluate(() => { window.vratiDasku?.(); window.vratiDasku = null; });
    await p.keyboard.press(prva);
    await p.keyboard.press(druga);
    const izasao = await p.evaluate(() => { window.tik(2); const g = window.__brod.game; const van = !g.sportovi.run; if (!van) g.sportovi.izadi(); window.__brod.ui.closeAllModals(); g.gradnja.brza.zatvori(); return van; });
    const treba = gumbi.daska ? 4 : gumbi.n;
    const plus = (l) => new Set(l.filter((x) => x.endsWith('+'))).size;
    const dobro = plus(odBrojeva) >= Math.min(treba, 1) && plus(o.stiglo) >= plus(odBrojeva) && (plus(bezMisa) >= plus(odBrojeva) || /curling/.test(s.id)) && o.stiglo.filter((x) => x.endsWith('+')).length >= Math.min(treba, 1) && !o.mis && !o.meni && !o.prozor && !o.poruke.some((x) => /ne radi|zaključano/.test(x)) && izasao;
    if (!dobro) lose++;
    console.log(`${dobro ? '✅' : '❌'} ${s.id}: gumba ${gumbi.n}, brojevi ${odBrojeva.join(' ') || 'ništa'}, miš i slova ${o.stiglo.join(' ') || 'ništa'}, bez miša ${bezMisa.join(' ') || 'ništa'}, pušten miš ${o.mis}×, izbornik ${o.meni}, ${prva} izlazi ${izasao}${o.poruke.length ? `, poruke: ${o.poruke.join(' | ')}` : ''}`);
  }
} catch (e) {
  lose++;
  console.error(e);
}
await br?.close().catch(() => {});
server.kill();
console.log(lose ? `Nije prošlo: ${lose}` : 'Sve tipke rade.');
process.exit(lose ? 1 : 0);
