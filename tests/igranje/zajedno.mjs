// Dva ili više botova (do šest), svaki u svom pregledniku na istom serveru, prođu questove za više pasa: predvorje, ekipa, pohodi.
//   NODE_PATH=$(npm root -g) [PSI=roxy,mo] [SAVE=/tmp/x.json] node tests/igranje/zajedno.mjs copor_zov copor_oblaci …
// JEZICI=hr,en: jezik svakog psa redom; na kraju ispiše što je na engleskom ekranu ostalo hrvatsko.
// POMOCNICI=grom,njusko: prvi pas unajmi te pse (tada je dovoljan i jedan pas: PSI=roxy).
// zv_* („Zvijezde Velikog Psa”): psi zajedno rješavaju zvjezdane zadatke.
// brodska_noc („Brod dolazi”): PRIJATELJ=pomaze (zadano), grad (drugi pas je u gradu) ili stoji (drugi pas samo
// stoji kod mosta). Prvi pas u sva tri slučaja mora moći dovršiti quest.
// duboka_led, duboka_oluja…: duboka tamnica od ulaza do bosove škrinje; IZADI=1: izađe na odmorištu i nastavi.
// pohod_tamnica, pohod_oblaci, pohod_vrt: jedan pohod te vrste (barem dva psa ili pomoćnik).
// IZAZOV=15: izazov za duboka_* i pohod_*; RAZINA=50: razina svih pasa; KLASE=tragac,planinar: klasa svakog psa redom; RANG=5: njezin rang.
// NESPRETAN=0.3: toliki dio igara kod čuvara psi namjerno odstoje.
// Pohodi teku u stvarnom vremenu. Nikad ne dira pravi save.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { hrvatskiIzrazi, natrag, ostaciHrvatskog, skupljajTekstove, zaEngleski } from '../pomoc/hrvatski.mjs';
import { satStranice } from './sat.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const ovdje = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || String(18000 + (process.pid % 2000));
const SAVE = process.env.SAVE || '';
const psi = (process.env.PSI || 'roxy,mo').split(',');
const pomocnici = (process.env.POMOCNICI || '').split(',').filter(Boolean);
const jezici = (process.env.JEZICI || '').split(',');
const IZAZOV = Number(process.env.IZAZOV || 0);
const klase = (process.env.KLASE || '').split(',');
const VRSTA = { copor_zov: 'tamnica', copor_oblaci: 'oblaci', copor_vrt: 'vrt', copor_izazov: 'tamnica' };

const server = spawn('node', ['server.mjs'], { cwd: join(ovdje, '../..'), env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --import ${new URL('./sat.mjs', import.meta.url)}`, RACUNI: '0', PORT, DATA_DIR: mkdtempSync(join(tmpdir(), 'bot-')) }, stdio: 'ignore' });
let br;
let lose = 0;
const greske = new Set();
try {
  for (let k = 0; k < 60 && !(await fetch(`http://localhost:${PORT}/`).then(() => true, () => false)); k++) await new Promise((r) => setTimeout(r, 500));
  br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const str = [];
  for (const [i, pas] of psi.entries()) {
    const ctx = await br.newContext({ viewport: { width: 960, height: 540 } });
    await satStranice(ctx);
    const p = await ctx.newPage();
    await p.route('**/*', (r) => (r.request().url().startsWith(`http://localhost:${PORT}`) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
    p.on('pageerror', (e) => greske.add(String(e.stack || e).slice(0, 400)));
    const en = jezici[i] === 'en';
    if (en) await p.addInitScript(skupljajTekstove);
    await p.addInitScript((j) => { window.__brodPause = true; localStorage.setItem('bs_gfx', 'low'); localStorage.setItem('bs_jezik', j); }, en ? 'en' : 'hr');
    await p.goto(`http://localhost:${PORT}/${en ? 'en/' : ''}`, { waitUntil: 'commit', timeout: 120000 });
    await p.waitForFunction(() => window.__brod?.net?.connected, null, { timeout: 120000 });
    await p.evaluate(() => { window.__brodPause = true; });
    await p.evaluate(([ime, d]) => window.__brod.net.join(ime, d, '', '', null), [`Bot${i + 1}`, pas]);
    await p.waitForFunction(() => window.__brod.game, null, { timeout: 60000 });
    if (SAVE && existsSync(SAVE)) await p.evaluate((pr) => { const g = window.__brod.game; Object.assign(g.progress, pr); g.refreshNpcMarkers(); g.refreshQuestVisuals(); g.updateHud(true); }, JSON.parse(readFileSync(SAVE, 'utf8')));
    await p.evaluate(async ({ razina, izazov, kl, rang }) => {
      const g = window.__brod.game;
      if (razina) g.progress.xp = Math.max(g.progress.xp || 0, (await import('/js/content.js')).LEVELS[razina - 1].xp);
      if (izazov) g.pohod.p.izazov = Math.max(g.pohod.p.izazov, izazov);
      if (kl) { g.pohod.p.kl = kl; g.pohod.p.kn = { ...g.pohod.p.kn, [kl]: (await import('/js/klase.js')).RANGOVI[rang - 1] }; }
      g.updateHud(true);
    }, { razina: Number(process.env.RAZINA || 0), izazov: IZAZOV, kl: klase[i] || '', rang: Number(process.env.RANG || 1) });
    if (en) await p.evaluate(hrvatskiIzrazi, natrag());
    for (const f of ['bot.js', 'posebno.js', 'pohod.js', 'zvijezde.js', 'divljina.js']) {
      const s = readFileSync(join(ovdje, f), 'utf8');
      await p.addScriptTag({ content: en ? zaEngleski(s) : s });
    }
    await p.evaluate((n) => { window.__bot.nespretan = n; }, Number(process.env.NESPRETAN || 0));
    str.push(p);
  }
  const svi = (f, a) => Promise.all(str.map((p, i) => p.evaluate(f, { i, ...a })));
  const klik = (p, s) => p.evaluate((q) => window.__bot.klik(q), s);
  // gumb u prozoru ekipe čeka da stigne stanje s domaćina
  const kadGumb = async (p, s) => { for (let k = 0; k < 40; k++) { await p.evaluate(() => { const h = window.__brod.game.pohod; if (!h.otvoren) h.otvori(); h.crtaj(true); }); if (await klik(p, s)) return true; await new Promise((r) => setTimeout(r, 150)); } throw new Error(`nema gumba ${s}: ${await p.evaluate(() => document.getElementById('pohodBody').innerText.slice(0, 300))}`); };
  const ekipa = async () => {
    const [a, ...ostali] = str;
    if (pomocnici.length) await a.evaluate(() => { window.__brod.game.progress.bones += 5000; });
    else await kadGumb(a, '[data-p="stvori"]');
    for (const id of pomocnici) {
      // prvi klik pita „Sigurno?”, drugi plati; bez ekipe je „Povedi” usput i napravi
      await kadGumb(a, `[data-p="povedi"][data-v="${id}"]`);
      await kadGumb(a, `[data-p="povedi"][data-v="${id}"]`);
      await a.evaluate((x) => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.some((c) => c.bot === x), 8), id);
    }
    for (const b of ostali) await kadGumb(b, '[data-p="udi"]');
    await svi(({ n }) => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.length === n, 10), { n: str.length + pomocnici.length });
  };
  // vođa digne izazov prije nego što napravi ekipu ili uđe sam
  const digniIzazov = async (a, koliko) => {
    for (let k = 0; k < koliko; k++) await kadGumb(a, '[data-p="izazov"][data-v="1"]');
  };
  const pohod = async (vrsta, izazov) => {
    const [a] = str;
    const imaju = await a.evaluate(() => !!window.__brod.game.pohod.moja);
    if (!imaju) {
      await ekipa();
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

  const most = async (kako) => {
    // SAVE može već imati gotov quest: kreni od početka, s dovoljno drugih questova
    await svi(({ i, kako: k }) => {
      const G = window.__brod.game;
      window.__bot.zivo = true;
      if (!i || k === 'pomaze') { G.progress.quests.brodska_noc = { status: 'active', step: 0, collected: {} }; G.selectQuest('brodska_noc', true); }
    }, { kako });
    return svi(async ({ i, kako: k }) => {
      const G = window.__brod.game; const bot = window.__bot;
      const Q = window.__brod.QUESTS.find((x) => x.id === 'brodska_noc');
      const st = G.progress.quests.brodska_noc;
      const dok = Date.now() + 150000;
      await bot.kraj('brod', i && k === 'grad' ? null : { x: 70, z: 92 });
      if (i && k !== 'pomaze') {
        if (k === 'stoji') await bot.idi({ x: 70, z: 92 }, { r: 1.2 });
        while (Date.now() < dok - 20000 && !window.__dosta) await bot.tik(5);
        return true;
      }
      while (st.status === 'active' && Date.now() < dok) {
        const s = Q.steps[st.step];
        const m = s.plates?.[i] || s.bells?.[i] || { x: s.x + (i ? 1.5 : -1.5), z: s.z };
        const korak = st.step;
        await bot.idi(m, { r: 0.8, dok: () => st.step !== korak, trk: true });
        for (let n = 0; n < 40 && st.step === korak && st.status === 'active'; n++) { if (s.bells && n % 20 === i * 5) G.bark(); await bot.tik(3); }
      }
      return st.status === 'done';
    }, { kako });
  };

  for (const id of process.argv.slice(2)) {
    const t = Date.now();
    if (id.startsWith('duboka_')) {
      const mjesto = id.slice(7);
      await svi(async ({ m }) => {
        const G = window.__brod.game; const { DUBOKE } = await import('/js/dungeoni.js'); const D = DUBOKE[m];
        G.progress.bones += 5000;
        for (const q of ['dub_prvi', 'dub_kocka']) G.progress.quests[q] = { status: 'active', step: 0, collected: {} };
        G.switchRegion(D.ulaz.region, { pos: { x: D.ulaz.x + Math.sin(D.ulaz.ry) * 3, z: D.ulaz.z + Math.cos(D.ulaz.ry) * 3, ry: D.ulaz.ry, y: 0 }, silent: true });
        await window.__bot.uzivo(() => G.region === D.ulaz.region && !G.traveling, 20);
        await window.__bot.uzivo(() => false, 1.5);
      }, { m: mjesto });
      const [a, ...ostali] = str;
      const e = await a.evaluate(() => { const c = window.__brod.game.interactionCandidates()[0]; window.__brod.game.interact(); return c?.prompt; });
      await digniIzazov(a, IZAZOV);
      const kreni = async () => {
        if (pomocnici.length || ostali.length) {
          if (!pomocnici.length) await kadGumb(a, '[data-p="stvori"]');
          for (const x of pomocnici) {
            await kadGumb(a, `[data-p="povedi"][data-v="${x}"]`);
            if (!(await a.evaluate((q) => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.some((c) => c.bot === q), 2), x))) await kadGumb(a, `[data-p="povedi"][data-v="${x}"]`);
            await a.evaluate((q) => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.some((c) => c.bot === q), 8), x);
          }
          for (const b of ostali) await kadGumb(b, '[data-p="udi"]');
          await a.evaluate((n) => window.__bot.uzivo(() => window.__brod.game.pohod.moja?.clanovi.length === n, 10), str.length + pomocnici.length);
        } else await kadGumb(a, '[data-p="sam"]');
        for (const p of str) await kadGumb(p, '[data-p="spreman"][data-v="1"]').catch(() => {});
      };
      const spremi = async (p, ime) => { if (process.env.SLIKE) { await p.evaluate(() => { window.__brodPause = false; }); await new Promise((r) => setTimeout(r, 1500)); await p.screenshot({ path: `${process.env.SLIKE}-${ime}.png`, timeout: 90000 }).catch(() => {}); await p.evaluate(() => { window.__brodPause = true; }); } };
      await spremi(a, 'prozor');
      await kreni();
      let nastavak = null;
      if (process.env.IZADI) {
        const r1 = await svi(() => window.__bot.pohod(900, 'odmor'));
        const bio = await a.evaluate(async () => { const G = window.__brod.game; const t = { ...G.progress.pohodi.tocka }; G.pohod.klik('predvorje'); await window.__bot.uzivo(() => G.region !== 'pohod' && !G.traveling, 20); G.pohod.klik('izadi'); await window.__bot.uzivo(() => false, 2); return { t, region: G.region }; });
        await a.evaluate((m) => { window.__brod.game.pohod.otvoriDuboku(m); }, mjesto);
        await kadGumb(a, '[data-p="nastavi"]');
        await kadGumb(a, '[data-p="spreman"][data-v="1"]').catch(() => {});
        nastavak = { stao: r1.map((x) => x.stao), ...bio };
      }
      const r = await svi(() => window.__bot.pohod());
      const kraj = await svi(async () => {
        const G = window.__brod.game; const P = G.pohod; const L = await import('/js/pohod-logika.js'); const Z = await import('/js/pohod-zagonetke.js');
        if (!P.kraj) return null;
        const q = L.globalno(P.L.sobe.at(-1), Z.BOS_SKRINJA.x, Z.BOS_SKRINJA.z + 1.6);
        await window.__bot.idi(q, { r: 0.8, max: 20 });
        const c = G.interactionCandidates()[0]?.prompt;
        G.interact();
        await window.__bot.uzivo(() => false, 4);
        const pr = G.progress;
        return { e: c, ceka: pr.pohodi.ceka, dub: pr.pohodi.dub, skr: pr.pohodi.skr, relikvije: pr.inventory.equipment.filter((x) => /rel_/.test(x)), otvoren: P.otvoren, questovi: ['dub_prvi', 'dub_kocka'].map((q) => pr.quests[q].step), znacke: (pr.achievements || []).filter((x) => /^dub_/.test(x)), zastavice: Object.keys(pr.flags).filter((x) => /^dub_/.test(x)) };
      });
      await spremi(a, 'kraj');
      const van = await svi(async () => { const G = window.__brod.game; G.pohod.klik('predvorje'); await window.__bot.uzivo(() => G.region !== 'pohod' && !G.traveling, 20); return [G.region, +G.pos.x.toFixed(0), +G.pos.z.toFixed(0)]; });
      const ok = r.every((x) => x.ok) && kraj.every((x) => x && !x.ceka && x.relikvije.length);
      if (!ok) lose++;
      console.log(`${ok ? '✅' : '❌'} ${id} „${e}” [${((Date.now() - t) / 1000).toFixed(0)} s]${nastavak ? ` nastavak ${JSON.stringify(nastavak)}` : ''}`);
      for (const [i, x] of r.entries()) console.log(`      ${psi[i]} ${JSON.stringify(x)}\n      ${JSON.stringify(kraj[i])} van: ${van[i]}`);
      continue;
    }
    if (id.startsWith('pohod_')) {
      const ok = await pohod(id.slice(6), IZAZOV);
      if (!ok) lose++;
      console.log(`${ok ? '✅' : '❌'} ${id} izazov ${IZAZOV} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
      continue;
    }
    if (id === 'brodska_noc') {
      const kako = process.env.PRIJATELJ || 'pomaze';
      const gotov = most(kako);
      if (kako !== 'pomaze') { await str[0].waitForFunction(() => window.__brod.game.progress.quests.brodska_noc?.status === 'done', null, { timeout: 160000, polling: 500 }).catch(() => {}); await str[1].evaluate(() => { window.__dosta = true; }); }
      const r = await gotov;
      if (!r.every(Boolean)) lose++;
      console.log(`${r.every(Boolean) ? '✅' : '❌'} brodska_noc (${kako}) ${JSON.stringify(r)} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
      for (const [i, p] of str.entries()) for (const l of await p.evaluate(() => window.__bot.log.filter((x) => /Bundaš|Daske|Zvona|sredini|Brod/.test(x)))) console.log(`      ${psi[i]} ${l}`);
      continue;
    }
    if (id.startsWith('dog_')) {
      // zajedničko događanje (dog_caplja, dog_kolo…): prvi pas ga pozove, ostali se pridruže; PSI=mo = sam
      const r = await svi(async ({ i, v }) => {
        const bot = window.__bot; const G = window.__brod.game;
        bot.zivo = true;
        const prije = { xp: G.progress.xp, n: G.dogadanja.st.vrste[v] || 0 };
        const ok = await bot.dogadanje(v, !i);
        await bot.uzivo(() => false, 6); // obavijesti nakon škrinje
        return { ok: ok && (G.dogadanja.st.vrste[v] || 0) === prije.n + 1, xp: G.progress.xp - prije.xp, bio: bot.nalazi.splice(0).map((n) => `${n.info ? '' : '⚠️ '}${n.vrsta}: ${n.tekst}`), log: bot.log.splice(0) };
      }, { v: id.slice(4) });
      if (!r.every((x) => x.ok)) lose++;
      console.log(`${r.every((x) => x.ok) ? '✅' : '❌'} ${id} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
      for (const [i, x] of r.entries()) { console.log(`      ${psi[i]} +${x.xp} XP ${x.bio.join(' ; ')}`); if (!x.ok || process.env.LOG) for (const l of x.log) console.log(`         ${l}`); }
      continue;
    }
    if (id.startsWith('zv_')) {
      // priča „Zvijezde Velikog Psa”: oba psa idu istim questom i zadatke rješavaju zajedno
      const r = await svi(async ({ i, q }) => {
        const bot = window.__bot;
        bot.zivo = true;
        bot.ja = i;
        const Z = window.__brod.game.zvijezde;
        bot.skupa = [];
        const zavrsi = (bot.zavrsi ||= Z.zavrsi.bind(Z));
        Z.zavrsi = (a, k, od, sk) => { bot.skupa.push(`${k.igra}:${sk ? 'zajedno' : 'sam'}`); return zavrsi(a, k, od, sk); };
        const x = await bot.quest_(q);
        return { ...x, skupa: bot.skupa, nalazi: bot.nalazi.splice(0).filter((n) => !n.info).map((n) => `${n.vrsta}: ${n.tekst}`) };
      }, { q: id });
      if (!r.every((x) => x.ok)) lose++;
      console.log(`${r.every((x) => x.ok) ? '✅' : '❌'} ${id} [${((Date.now() - t) / 1000).toFixed(0)} s]`);
      for (const [i, x] of r.entries()) console.log(`      ${psi[i]} ${JSON.stringify(x)}`);
      continue;
    }
    // prihvati i dođi do koraka koji traži ekipu
    const korak = (a) => str[a].evaluate((q) => window.__brod.game.progress.quests[q]?.status === 'done' ? 'gotov' : window.__brod.game.progress.quests[q]?.step ?? 'novi', id);
    let ok = true;
    for (let k = 0; k < 12 && ok; k++) {
      const s = await Promise.all(str.map((_, i) => korak(i)));
      if (s.every((x) => x === 'gotov')) break;
      const treba = await svi(({ id: q }) => {
        const G = window.__brod.game; const st = G.progress.quests[q];
        const f = st?.status === 'active' && window.__brod.QUESTS.find((x) => x.id === q).steps[st.step].flag;
        return f && f !== 'poh_predvorje' ? f : null;
      }, { id });
      if (treba.some(Boolean)) {
        if (treba.every((f) => !f || f === 'poh_ekipa')) { await svi(({ i }) => i); await ekipa(); await svi(() => window.__bot.tik(5)); continue; }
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
    const kraj = await Promise.all(str.map((_, i) => korak(i)));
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
if (jezici.includes('en') && br) {
  for (const [i, p] of (br.contexts().map((c) => c.pages()[0])).entries()) {
    if (jezici[i] !== 'en') continue;
    const l = await p.evaluate(() => [...window.__tekstovi]).catch(() => []);
    console.log(`${psi[i]}: ${l.length} engleskih tekstova na ekranu`);
    for (const t of l) if (ostaciHrvatskog(t).length) console.log(`   🇭🇷 ${t.slice(0, 160)} [${ostaciHrvatskog(t).slice(0, 5)}]`);
  }
}
for (const e of greske) console.log('🐞 ' + e);
console.log(lose ? 'Nije prošlo.' : 'Sve prođeno.');
await br?.close().catch(() => {});
server.kill();
process.exit(lose ? 1 : 0);
