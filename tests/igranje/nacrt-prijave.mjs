// Prijava buga usred sporta: sport završi, prozor se zatvori, stranica se ponovno učita, a napisano ostaje do slanja.
//   NODE_PATH=$(npm root -g) node tests/igranje/nacrt-prijave.mjs [slika.png]
// Slanje je lažno (prijava ne ide na GitHub), pravi save se ne dira.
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
const server = spawn('node', ['server.mjs'], { cwd: korijen, env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'nacrt-')) }, stdio: 'ignore' });
let br;
let lose = 0;
const provjeri = (sto, ok, vise = '') => { if (!ok) lose++; console.log(ok ? '✓' : '✗', sto, ok ? '' : vise); };
try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1280, height: 720 }, locale: 'hr-HR' });
  p.on('pageerror', (e) => { lose++; console.log('🐞', String(e.stack || e).slice(0, 400)); });
  p.on('dialog', (d) => d.accept());
  let poslano = null;
  let pukni = true;
  await p.route('**/*', (r) => {
    const u = r.request().url();
    if (u.endsWith('/api/prijedlozi')) {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      poslano = r.request().postDataJSON();
      return r.fulfill({ status: pukni ? 500 : 200, headers: { 'access-control-allow-origin': '*' }, json: pukni ? { error: 'proba' } : { broj: 1, url: 'https://github.test/1' } });
    }
    return u.startsWith(adresa) || /^(data|blob):/.test(u) ? r.continue() : r.abort();
  });
  await p.addInitScript(() => {
    localStorage.setItem('bs_gfx', 'low');
    window.__brodPause = true;
  });
  const udji = async () => {
    await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
    await p.evaluate(() => window.__brod.net.join('Ana', 'roxy', '', '', null));
    await p.waitForFunction(() => window.__brod.game?.started, null, { timeout: 90000 });
  };
  const polja = () => p.evaluate(() => ({ o: window.__brod.platform.report.isOpen, n: document.getElementById('repTitle')?.value, t: document.getElementById('repText')?.value }));
  const isto = (x, o = true) => x.o === o && x.n === 'Zapeo u veslanju' && x.t === 'Pas je odjednom stao, qekmi 123.';
  await p.goto(`${adresa}/`);
  await udji();
  const s = await p.evaluate(async () => {
    window.__brod.ui.closeAllModals();
    window.tik = (n) => { for (let i = 0; i < n; i++) { window.__brod.game.update(1 / 30, window.__brod.game.time); window.__brod.platform.update(1 / 30); } };
    const { SPORTOVI } = await import('/js/sport-popis.js');
    const v = SPORTOVI.find((x) => x.id === 'veslanje');
    window.__brod.game.travelTo(v.region || 'divljina', { x: v.prijava.x, z: v.prijava.z + 1.5, ry: 0, name: 'proba', icon: '🏅' });
    return { x: v.prijava.x, z: v.prijava.z };
  });
  for (let i = 0; i < 100; i++) {
    await p.waitForTimeout(100);
    if (await p.evaluate((q) => { window.tik(3); const g = window.__brod.game; return !g.traveling && Math.hypot(g.pos.x - q.x, g.pos.z - q.z) < 6; }, s)) break;
  }
  await p.evaluate(() => {
    const S = window.__brod.game.sportovi;
    window.__brod.ui.closeAllModals();
    S.zeljene.veslanje = { nacin: 'botovi', tezina: 0 };
    S.otvori('veslanje');
    document.querySelector('#sportModal [data-sp="otvori"]:not([data-pozovi="1"])').click();
  });
  await p.waitForFunction(() => { window.tik(2); return !!window.__brod.game.sportovi.run; }, null, { timeout: 30000 });
  await p.evaluate(() => document.exitPointerLock?.());

  await p.keyboard.press('F2');
  await p.waitForTimeout(150);
  await p.fill('#repTitle', 'Zapeo u veslanju');
  await p.click('#repText');
  await p.keyboard.type('Pas je odjednom stao, qekmi 123.');
  provjeri('pisanje usred veslanja', isto(await polja()));
  await p.evaluate(() => { window.__brod.game.sportovi.izadi(); window.tik(30); window.__brod.ui.closeAllModals(); window.tik(30); });
  provjeri('veslanje je izašlo, prijava stoji otvorena', isto(await polja()) && await p.evaluate(() => !window.__brod.game.sportovi.run), JSON.stringify(await polja()));
  await p.mouse.click(5, 5);
  provjeri('klik pokraj prozora ga zatvori', !(await polja()).o);
  await p.keyboard.press('F2');
  provjeri('ponovno otvoreno: tekst je tu', isto(await polja()), JSON.stringify(await polja()));
  await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press('i');
  provjeri('tipke igre ne zatvaraju prijavu', isto(await polja()));
  await p.keyboard.press('Escape');
  provjeri('Esc zatvara', !(await polja()).o);

  await p.reload();
  await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
  await p.keyboard.press('F2');
  provjeri('nakon ponovnog učitavanja tekst je tu', isto(await polja()), JSON.stringify(await polja()));
  provjeri('piše da nije poslano', await p.isVisible('.repVraceno'));
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  await p.click('#repSend');
  await p.waitForFunction(() => document.querySelector('#repMsg.bad'));
  provjeri('neuspjelo slanje ne briše tekst', isto(await polja()));
  provjeri('podaci su iz trenutka pisanja', /sport veslanje/.test(poslano?.kontekst?.stanje), JSON.stringify(poslano?.kontekst));
  pukni = false;
  await p.click('#repSend');
  await p.waitForSelector('.repDone');
  provjeri('nakon slanja nacrta više nema', await p.evaluate(() => localStorage.getItem('bs_prijava_nacrt') === null));
  await p.keyboard.press('F2');
  await p.keyboard.press('F2');
  const x = await polja();
  provjeri('nova prijava je prazna', x.o && x.n === '' && x.t === '' && !(await p.isVisible('.repVraceno')), JSON.stringify(x));
  await p.fill('#repText', 'nešto');
  await p.evaluate(() => window.dispatchEvent(new CustomEvent('bs-prijava', { detail: { greska: { vrsta: 'js', mjesto: 'Proba', poruka: 'puklo' } } })));
  await p.fill('#repText', 'radio sam to');
  await p.keyboard.press('F2');
  await p.keyboard.press('F2');
  provjeri('i kratki obrazac pamti tekst', await p.evaluate(() => !!document.querySelector('.repGreska') && document.getElementById('repText').value === 'radio sam to'));
  await p.click('[data-drugo]');
  provjeri('prelazak na običnu prijavu zadrži sve', (await polja()).t === 'nešto\nradio sam to', JSON.stringify(await polja()));
  await p.click('[data-ispocetka]');
  provjeri('Počni ispočetka isprazni', (await polja()).t === '');
} catch (e) {
  lose++;
  console.log('🐞', e);
} finally {
  await br?.close();
  server.kill();
}
console.log(lose ? `${lose} loše` : 'Sve u redu');
process.exit(lose ? 1 : 0);
