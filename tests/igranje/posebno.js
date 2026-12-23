// Radnje koje nisu običan hod, razgovor ili [E]: trgovina, pamćenje svjetiljki, igre…
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  const klik = async (sel) => { const b = document.querySelector(sel); if (!b || b.disabled) return false; b.click(); await bot.tik(2); return true; };
  bot.klik = klik;

  const trgovina = async (npc, kart, dugme) => {
    if (!(await bot.lik(npc))) return false;
    await bot.tik(3);
    if (kart) await klik(`[data-t="tab"][data-id="${kart}"]`);
    const ok = await klik(dugme);
    if (!ok) bot.nalaz('trgovina', `gumb ${dugme} kod ${npc} ne postoji ili je zaključan`, { pr: [...document.querySelectorAll('[data-t]')].map((b) => `${b.dataset.t}:${b.dataset.id || ''}${b.disabled ? '×' : ''} ${b.textContent.trim().slice(0, 30)}`) });
    B.ui.closeAllModals();
    await bot.tik(3);
    return ok;
  };

  bot.kupnja = async (s, f) => {
    for (const t of f) {
      for (let k = 0; k < 8 && g().koraci.fali(s).some((x) => x.id === t.id); k++) {
        const ok = t.kind === 'roba' ? await trgovina(s.izvor, 'roba', `[data-t="rkup"][data-id="${t.id}"]`) : await trgovina(s.izvor, 'kupi', `[data-t="kup"][data-id="${t.kind}:${t.id}"]`);
        if (!ok) return false;
      }
    }
    return true;
  };

  bot.posebno.trz_kupnja = () => trgovina('trz_manda', 'roba', '[data-t="rkup"][data-id="licitar"]');
  bot.posebno['splav:1'] = async (q, s, gotov) => {
    await bot.lik(q.giver, q);
    for (let i = 0; i < 40 && B.ui.memory?.locked; i++) await new Promise((r) => setTimeout(r, 200));
    for (const x of [...B.ui.memory.sequence]) B.ui.memoryClick(x);
    await new Promise((r) => setTimeout(r, 1000));
    await bot.tik(5);
  };
})();
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;

  // tjeranje stada: stani iza životinje (na suprotnu stranu od vrata) i gurni je
  const tjeraj = (stado) => async (q, s, gotov) => {
    const G = g();
    const f = G[stado];
    const od = G.time;
    if (!(await bot.kraj(f.o.region, f.gateFront()))) return;
    while (!gotov() && G.time - od < 400) {
      const v = f.gateFront();
      const a = f.animals.filter((x) => !x.pen).sort((x, y) => Math.hypot(x.x - v.x, x.z - v.z) - Math.hypot(y.x - v.x, y.z - v.z))[0];
      if (!a) { await bot.tik(10); continue; }
      const iza = () => { const t = f.entryTarget(a, f.gateInfo()); const l = Math.hypot(a.x - t.x, a.z - t.z) || 1; return { x: a.x + ((a.x - t.x) / l) * 3, z: a.z + ((a.z - t.z) / l) * 3 }; };
      await bot.idi(iza, { r: 1.2, max: 12 });
      const kraj = G.time + 2.5;
      await bot.idi(() => ({ x: a.x, z: a.z }), { r: 0.6, max: 2.5, trk: false, dok: () => a.pen || gotov() || G.time > kraj });
    }
    bot.nalaz('stado', `${(G.time - od).toFixed(0)} s`, { info: true });
  };
  bot.posebno['kokosi:0'] = tjeraj('chickens');
  bot.posebno['koze:0'] = tjeraj('goatFlock');

  bot.posebno['bikerska_kolona:0'] = async (q, s, gotov) => {
    const od = g().time;
    while (!gotov() && g().time - od < 400) {
      const m = g().convoy?.bikers[0].mesh.position;
      if (!m) { bot.nalaz('kolona', 'nema kolone'); return; }
      await bot.idi(() => { const p = g().convoy?.bikers[2].mesh.position; return p && { x: p.x, z: p.z }; }, { r: 4, max: 20, dok: gotov });
      await bot.tik(10);
    }
    for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 100)); await bot.tik(2); }
    bot.nalaz('kolona', `${(g().time - od).toFixed(0)} s, sad u: ${g().region}`, { info: true });
  };

  bot.posebno['olimpijada:0'] = async (q, s, gotov) => {
    const G = g();
    for (const t of s.targets) {
      for (let k = 0; k < 3 && !gotov() && !(G.progress.quests.olimpijada.sportsDone || []).includes(t); k++) {
        await bot.lik('rudi');
        const n = B.NPCS.find((x) => x.id === 'rudi');
        await bot.idi(n, { r: 1.8 });
        G.interact();
        const ime = { fetch: /loptic|donesi|ball|fetch/i, race: /utrk|race/i, swim: /pliv|swim/i }[t];
        await bot.razgovor((d) => { const i = d.options.findIndex((o) => ime.test(o.label)); return i >= 0 ? i : d.options.length - 1; });
        if (!G.activity) { bot.nalaz('sport', `${t} nije krenuo`); await new Promise((r) => setTimeout(r, 13000)); continue; }
        const od = G.time;
        const a = G.activity;
        while (G.activity === a) {
          const c = G.sportTarget(a);
          if (!c) { await bot.tik(3); continue; }
          await bot.idi(() => (G.activity === a ? G.sportTarget(a) : null), { r: 0.8, max: 3, dok: () => G.activity !== a });
        }
        bot.nalaz('sport', `${t}: ${(G.time - od).toFixed(0)} s, ostalo ${(a.endsAt - G.time).toFixed(0)} s`, { info: true });
      }
    }
  };

  bot.posebno['jahanje:0'] = async (q, s, gotov) => {
    const G = g();
    for (let k = 0; k < 12 && !gotov(); k++) {
      const c = () => G.questTarget(q, false);
      const r = await bot.idi(c, { r: G.mounted ? 2 : 1.6, dok: gotov });
      if (!G.mounted && !gotov()) { const e = await bot.e(/jahanje/); if (e !== true) bot.nalaz('konj', JSON.stringify(G.interactionCandidates().map((x) => x.prompt))); }
      else if (!r.ok && !gotov()) { bot.nalaz('nedostupno', 'jahanje: točka', r); return; }
    }
    if (G.mounted) { G.interact(); await bot.tik(5); }
  };
})();
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  // sam na mostu: pomaže stari Bundaš
  const most = async (q, s, gotov) => {
    const od = g().time;
    const c = g().questTarget(q, false);
    await bot.idi(c, { r: 0.6, dok: gotov });
    while (!gotov() && g().time - od < 90) { if (s.type === 'coopBark') g().bark(); await bot.tik(20); }
    bot.nalaz('most', `${s.type} ${(g().time - od).toFixed(0)} s`, { info: true });
    await bot.tik(30);
  };
  for (const i of [0, 1, 2]) bot.posebno[`brodska_noc:${i}`] = most;
})();
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;

  // igra sa strelicom: dođi na start, [E], pa prati ciljeve koje igra sama pokazuje
  const strelica = (cilj, traje, pokusaja = 4) => async (q, s, gotov) => {
    const G = g();
    const t = G.questTarget(q, false);
    if (G.region !== t.region || Math.hypot(t.x - G.pos.x, t.z - G.pos.z) > 120) await bot.kraj(t.region, t);
    for (let k = 0; k < pokusaja && !gotov(); k++) {
      await bot.idi({ x: s.x ?? t.x, z: s.z ?? t.z }, { r: 0.7, dok: () => gotov() || !!cilj(G) });
      if (!cilj(G)) { G.interact(); await bot.tik(5); }
      const od = G.time;
      while (!gotov() && cilj(G) && G.time - od < traje) {
        const r = await bot.idi(() => cilj(G), { r: 0.5, max: 25, dok: gotov });
        if (!r.ok && !cilj(G)) break;
        if (G.interactionCandidates().some((x) => /pronađi/i.test(x.prompt))) G.interact();
        await bot.tik(3);
      }
      bot.nalaz('igra', `${s.flag}: pokušaj ${k + 1}, ${(G.time - od).toFixed(1)} s, ${gotov() ? 'uspjelo' : 'nije'}`, { info: true });
      await bot.tik(40);
      if (B.ui.dialogueOpen) await bot.razgovor();
    }
  };
  const izazov = strelica((G) => G.challenges.run && G.challenges.nextPoint(), 90, 1);
  for (const f of ['iz_plivanje_bronca', 'iz_plivanje_srebro']) bot.posebno[f] = izazov;
  for (const f of ['ig_kovanice', 'ig_utrka', 'ig_skrivaca']) bot.posebno[f] = strelica((G) => G.igrice.run && G.igrice.cilj(), 150);
})();
