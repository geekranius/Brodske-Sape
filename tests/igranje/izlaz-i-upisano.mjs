// Mini igre i izazovi na mobitelu: gumb ✕ se vidi i radi, vrijeme čeka dok je otvoren prozor, a upisano i složeno ostaje.
//   NODE_PATH=$(npm root -g) node tests/igranje/izlaz-i-upisano.mjs [mapa za slike]
//   SAMO=golf,pecanje = samo te igre
// Traje oko dvije minute. Pravi save i vanjske usluge se ne diraju.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const korijen = join(dirname(fileURLToPath(import.meta.url)), '../..');
const slike = process.argv[2];
const PORT = process.env.PORT || String(18000 + (process.pid % 2000));
const adresa = `http://localhost:${PORT}`;
const server = spawn('node', ['server.mjs'], { cwd: korijen, env: { ...process.env, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'izlaz-')) }, stdio: 'ignore' });
let br;
let lose = 0;
const provjeri = (sto, ok, vise = '') => { if (!ok) lose++; console.log(ok ? '✓' : '✗', sto, ok ? '' : vise); };

/** Igre za jednog psa: kako počnu i gdje im piše koliko je prošlo ili ostalo (za provjeru stanke). */
const IGRE = {
  kovanice: { regija: 'poloj', kreni: (g) => g.igrice.start('kovanice'), sat: (g) => g.igrice.run?.left },
  utrka: { regija: 'ramarin', kreni: (g) => g.igrice.start('utrka'), sat: (g) => g.igrice.run?.countdown + g.igrice.run?.rabbitD },
  skrivaca: { regija: 'brod', kreni: (g) => g.igrice.start('skrivaca'), sat: (g) => g.igrice.run?.t },
  izazov: { regija: 'brod', kreni: (g) => { g.challenges.arm('trk'); g.challenges.run.phase = 'running'; g.challenges.run.t0 = g.time; }, sat: (g) => g.challenges.run && g.time - g.challenges.run.t0 },
  trening: { regija: 'brod', kreni: (g) => { g.progress.lastTraining = 0; g.startTraining(); }, sat: (g) => g.training && g.training.endsAt - g.time },
  loptica: { regija: 'poloj', kreni: (g) => g.startSport('fetch'), sat: (g) => g.activity && g.activity.endsAt - g.time },
  utrka_koza: { regija: 'poloj', kreni: (g) => { g.progress.sportCooldowns = {}; g.startSport('race'); }, sat: (g) => g.activity && g.activity.endsAt - g.time },
  berba: { zabava: 'berba' },
  golf: { regija: 'ramarin', kreni: (g) => g.golf.start(), sat: null },
  kolona: { regija: 'poloj', kreni: (g) => g.startConvoy({ waypoints: [{ x: g.pos.x + 60, z: g.pos.z }] }), sat: null },
  pecanje: { zabava: 'pecanje' },
};

try {
  await new Promise((r) => setTimeout(r, 900));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await br.newContext({ viewport: { width: 904, height: 407 }, hasTouch: true, isMobile: true, locale: 'hr-HR' });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => { lose++; console.log('🐞', String(e.stack || e).slice(0, 500)); });
  p.on('dialog', (d) => d.accept());
  await p.route('**/*', (r) => (r.request().url().startsWith(adresa) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
  await p.addInitScript(() => {
    localStorage.setItem('bs_gfx', 'low');
    window.__brodPause = true;
    window.tik = (n) => { for (let i = 0; i < n; i++) { window.__brod.game.update(1 / 30, window.__brod.game.time); window.__brod.platform.update(1 / 30); } };
  });
  await p.goto(`${adresa}/`);
  await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });

  // „Moj pas” na naslovnici: ✕ ne briše, „Odustani” briše
  const mp = await p.evaluate(async () => {
    const { MojPasPanel } = await import('/js/mojpaspanel.js');
    const m = new MojPasPanel({ racun: null });
    m.open();
    const ime = m.el.querySelector('[data-f="ime"]');
    ime.value = 'Bobi';
    ime.dispatchEvent(new Event('input'));
    m.el.querySelector('.closeBtn').click();
    m.open();
    const nakonX = m.el.querySelector('[data-f="ime"]').value;
    m.el.querySelector('[data-odustani]').click();
    m.open();
    const nakonOdustani = m.el.querySelector('[data-f="ime"]').value;
    m.close();
    m.el.remove();
    return { nakonX, nakonOdustani };
  });
  provjeri('Moj pas ostaje nakon ✕', mp.nakonX === 'Bobi', JSON.stringify(mp));
  provjeri('Moj pas se odbacuje tek na „Odustani”', mp.nakonOdustani !== 'Bobi', JSON.stringify(mp));

  await p.evaluate(() => window.__brod.net.join('Ana', 'roxy', '', '', null));
  await p.waitForFunction(() => window.__brod.game?.started, null, { timeout: 90000 });
  await p.evaluate(() => { window.__brod.ui.closeAllModals(); window.tik(20); });

  const uKraj = async (regija, c) => {
    await p.evaluate(({ regija, c }) => window.__brod.game.travelTo(regija, { x: c.x, z: c.z, ry: 0, name: 'proba', icon: '🎮' }), { regija, c });
    await p.waitForFunction(({ regija, c }) => { window.tik(3); const g = window.__brod.game; return !g.traveling && g.region === regija && Math.hypot(g.pos.x - c.x, g.pos.z - c.z) < 8; }, { regija, c }, { timeout: 60000, polling: 100 });
    await p.evaluate(() => { window.__brod.ui.closeDialogue?.(); window.__brod.ui.closeAllModals(); window.tik(10); });
  };
  for (const [ime, I] of Object.entries(IGRE).filter(([k]) => !process.env.SAMO || process.env.SAMO.split(',').includes(k))) {
    const c = await p.evaluate(async ({ ime, I }) => {
      const { ZABAVA } = await import('/js/zabava-sadrzaj.js');
      const { IGRE: IG } = await import('/js/igrice-sadrzaj.js');
      const { CHALLENGES } = await import('/js/content.js');
      if (I.zabava) return { regija: ZABAVA[I.zabava].region, ...ZABAVA[I.zabava].start };
      const g = window.__brod.game;
      const s = IG[ime]?.start || (ime === 'golf' ? g.worlds.ramarin.golf.start : ime === 'izazov' ? CHALLENGES.trk.start : I.regija === g.region ? g.pos : g.worlds[I.regija].spawn || { x: 0, z: 0 });
      return { regija: I.regija, x: s.x, z: s.z };
    }, { ime, I: { regija: I.regija, zabava: I.zabava } });
    for (const [vw, vh] of [[904, 407], [407, 860]]) {
      await p.setViewportSize({ width: vw, height: vh });
      await uKraj(c.regija, c);
      const kreni = I.zabava ? `(g) => g.zabava.start('${I.zabava}')` : String(I.kreni);
      const sat = I.zabava ? '(g) => g.zabava.run?.t' : String(I.sat);
      const o = await p.evaluate(({ kreni, sat }) => {
        const g = window.__brod.game;
        (0, eval)(kreni)(g);
        window.tik(130); // i odbrojavanje
        const S = (0, eval)(sat) || (() => 0);
        const b = document.getElementById('sportIzlaz');
        const r = b.getBoundingClientRect();
        const gore = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        const pokriva = [];
        for (const e of document.querySelectorAll('#hud *, #touchUI button')) {
          if (e === b || b.contains(e) || e.contains(b) || !e.textContent.trim() || ['topbar', 'toasts'].includes(e.id) || e.closest('.toast')) continue; // poruke same nestanu
          const q = e.getBoundingClientRect();
          if (!q.width || getComputedStyle(e).visibility === 'hidden' || !e.checkVisibility?.({ opacityProperty: true })) continue;
          if (q.x < r.right - 2 && q.right > r.x + 2 && q.y < r.bottom - 2 && q.bottom > r.y + 2) pokriva.push(e.id || e.className || e.tagName);
        }
        const prije = S(g);
        window.__brod.ui.showModal('questModal');
        const otvoreno = window.__brod.ui.modalOpen;
        window.tik(60);
        const poslije = S(g);
        window.__brod.ui.closeAllModals();
        window.tik(5);
        const ide = S(g);
        return { vidi: !!r.width && (gore === b || b.contains(gore)), gore: gore?.id || gore?.className, r: [r.x, r.y, r.width, r.height].map(Math.round), pokriva: [...new Set(pokriva)], prije, poslije, ide, otvoreno, igra: !!g.moci.natjecanje(), skok: document.querySelector('.tJump small')?.textContent };
      }, { kreni, sat });
      if (slike) { await p.evaluate(() => window.__brod.crtaj?.()); await p.screenshot({ path: join(slike, `${ime}-${vw}.png`) }); }
      provjeri(`${ime} ${vw}: ✕ se vidi`, o.vidi && !o.pokriva.length, JSON.stringify(o));
      provjeri(`${ime} ${vw}: vrijeme čeka uz prozor`, o.igra && o.otvoreno && Math.abs(o.prije - o.poslije) < 0.01 && (o.ide !== o.poslije || sat === 'null'), JSON.stringify(o));
      if (o.vidi) {
        await p.tap('#sportIzlaz');
        const ostaje = await p.evaluate(() => { window.tik(3); return !!window.__brod.game.moci.natjecanje(); });
        await p.tap('#izlazIgre [data-izlaz="da"]');
        const kraj = await p.evaluate(() => { window.tik(3); return !window.__brod.game.moci.natjecanje() && document.getElementById('sportIzlaz').classList.contains('hidden'); });
        provjeri(`${ime} ${vw}: prvo pita, pa izađe`, ostaje && kraj, JSON.stringify({ ostaje, kraj }));
      }
      await p.evaluate(() => { const g = window.__brod.game; if (g.moci.natjecanje()) window.__brod.game.izlazIgre.prekid?.(); window.tik(2); });
    }
  }

  // prozori: primatelj poklona, isprobani ukrasi, obrazac Zajednice, račun
  const pr = await p.evaluate(async () => {
    const { game: g, ui } = window.__brod;
    const o = {};
    g.progress.inventory.treats.keks = 0;
    const [slastica] = Object.keys((await import('/js/content.js')).TREATS);
    g.progress.inventory.treats[slastica] = 3;
    const pravi = g.drugiIgraci;
    g.drugiIgraci = () => [{ id: 'a', name: 'Prvi', dogId: 'roxy' }, { id: 'b', name: 'Drugi', dogId: 'roxy' }];
    const R = g.radionica || g.zanat;
    R.open('stvari');
    R.sel = { kind: 'treat', id: slastica };
    R.render();
    const s = R.body.querySelector('.zGiftTo');
    s.value = 'b';
    s.dispatchEvent(new Event('change'));
    R.render();
    o.poklon = R.body.querySelector('.zGiftTo').value;
    g.drugiIgraci = pravi;
    g.ukrasi.otvori('pas');
    document.querySelector('#ukrasiModal [data-u="kocka"]').click();
    const proba = JSON.stringify(g.ukrasi.proba);
    ui.closeAllModals();
    g.ukrasi.otvori();
    o.ukrasi = proba.length > 10 && JSON.stringify(g.ukrasi.proba) === proba;
    ui.closeAllModals();
    const { RacunPanel } = await import('/js/racunpanel.js');
    const lazni = Object.assign(Object.create(RacunPanel.prototype), { psi: {}, email: 'x@y.hr', zajednica: 0, drive: { available: false }, racun: { ime: 'Proba', signedIn: true, state: { id: 1 }, setCommunity: async () => ({ zajednica: 1 }) }, refresh: async () => new Promise((r) => setTimeout(r, 50)) });
    const cekam = lazni.openModal();
    document.getElementById('racunNoviEmail').value = 'novi@mail.hr';
    document.getElementById('racunUvozLista').innerHTML = '<button>svijet</button>';
    await cekam;
    await lazni.setCommunity(true, true);
    o.racun = document.getElementById('racunNoviEmail').value;
    o.uvoz = document.getElementById('racunUvozLista').childElementCount;
    document.getElementById('racunModal').classList.add('hidden');
    const M = Object.values(await import('/js/community.js')).find((x) => x?.prototype?.render && x.prototype.report);
    const Z = Object.assign(Object.create(M.prototype), { state: null, ui, base: '' });
    Z.render();
    document.getElementById('zjEmail').value = 'ana@mail.hr';
    document.getElementById('zjPrijava').click();
    o.zajednica = document.getElementById('zjEmail').value;
    return o;
  });
  provjeri('poklon ide odabranom igraču', pr.poklon === 'b', JSON.stringify(pr));
  provjeri('isprobani ukrasi čekaju', pr.ukrasi, JSON.stringify(pr));
  provjeri('upisano u računu i popis za prijenos ostaju', pr.racun === 'novi@mail.hr' && pr.uvoz === 1, JSON.stringify(pr));
  provjeri('obrazac Zajednice ostaje nakon poruke o grešci', pr.zajednica === 'ana@mail.hr', JSON.stringify(pr));

  // „Na početnu” iz ☰, pa natrag u igru: i kad je igrač usred igre
  for (let i = 0; i < 2; i++) {
    const van = await p.evaluate(async (usred) => {
      const b = window.__brod;
      if (usred) b.game.startTraining();
      b.platform.naPocetnu();
      await new Promise((r) => setTimeout(r, 600));
      return { igra: !!b.game, lobi: !document.getElementById('lobby').classList.contains('hidden') };
    }, i);
    provjeri(`na početnu, ${i + 1}. put`, !van.igra && van.lobi, JSON.stringify(van));
    await p.waitForFunction(() => window.__brod.net.connected, null, { timeout: 30000 });
    await p.evaluate(() => window.__brod.net.join('Ana', 'roxy', '', '', null));
    await p.waitForFunction(() => window.__brod.game?.started, null, { timeout: 60000 });
    provjeri('i natrag u igru', await p.evaluate(() => { window.tik(30); return window.__brod.game.started; }));
  }
} catch (e) {
  lose++;
  console.log('✗', e);
} finally {
  await br?.close();
  server.kill();
}
console.log(lose ? `NIJE DOBRO: ${lose}` : 'Sve radi.');
process.exit(lose ? 1 : 0);
