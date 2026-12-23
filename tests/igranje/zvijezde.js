// Bot za priču „Zvijezde Velikog Psa”: iskra, ples, straža, pratnja i crta. Vidi samo ono što vidi i igrač
// (sliku stanja), sam trči i laje. S dva psa podijele strane.
(() => {
  const bot = window.__bot;
  const g = () => window.__brod.game;
  const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

  bot.zvijezda = async (q, s, gotov, max = 260) => {
    const G = g();
    const Z = G.zvijezde;
    const od = G.time;
    const r = await bot.idi({ x: s.x, z: s.z, label: s.title }, { r: 2.5, dok: () => gotov() || Z.stanje });
    if (!r.ok) { bot.nalaz('nedostupno', `ne stignem do kruga „${s.title}”`, r); return false; }
    let slika = 0;
    let krivo = 0;
    while (!gotov() && G.time - od < max) {
      const st = Z.stanje;
      if (!st) { await bot.idi({ x: s.x, z: s.z }, { r: 2, max: 3 }); await bot.tik(5); continue; }
      const x = st.s;
      if ((s.igra !== 'ples' || x.d >= 0) && !slika++) { await bot.tik(40); await bot.kadar(`${q.id}-${s.igra}`); }
      const i = x.i && { x: x.i[0], z: x.i[1] };
      let cilj = null;
      let dovoljno = 0.5;
      if (s.igra === 'iskra') { cilj = i; dovoljno = 0.4; }
      if (s.igra === 'crta') { cilj = x.c ? s.tocke[s.crte[x.n][1]] : i; dovoljno = 0.8; if (!cilj) { await bot.tik(3); continue; } }
      if (s.igra === 'ples') {
        if (x.d < 0) { if (!bot.red || bot.red.ponovio) bot.red = { l: [], z: -1 }; if (x.l !== bot.red.z) { if (x.l >= 0) bot.red.l.push(x.l); bot.red.z = x.l; } await bot.tik(1); continue; }
        if (bot.red) bot.red.ponovio = true;
        if (!bot.kam) bot.kam = (await import('/js/zvijezde-logika.js')).kamenje;
        const sljed = bot.red?.l[x.d];
        if (sljed == null) {
          // tko zakasni ili nešto propusti, ne zna red: miruje dok ga prijatelji ne otplešu, a sam se poslije namjerno zabuni da ga vidi opet
          if (!krivo++) bot.nalaz('ples', `ne znam red: ${JSON.stringify([bot.red?.l, x])}`);
          await bot.tik(30);
          if (!G.remotes.size) await bot.idi(bot.kam(s)[(x.zd + 1) % bot.kam(s).length], { r: 0.5, max: 4 });
          continue;
        }
        cilj = bot.kam(s)[sljed];
      }
      if (x.s?.length) {
        const p = x.s.map(([, a, b]) => ({ x: a, z: b })).sort((a, b) => (s.igra === 'straza' ? d(a, s) - d(b, s) : 0) || d(a, G.pos) - d(b, G.pos));
        cilj = p[Math.min(p.length - 1, bot.ja || 0)];
        dovoljno = 3.5;
        if (d(cilj, G.pos) < 4.5) { G.bark(); await bot.tik(12); continue; }
      } else if (s.igra === 'straza') { cilj = s; dovoljno = 3; }
      if (s.igra === 'pratnja' && !x.s?.length) { cilj = i; dovoljno = 3; }
      const n = Z.stanje?.kljuc;
      await bot.idi(cilj, { r: dovoljno, max: s.igra === 'ples' ? 4 : 0.35, dok: () => gotov() || Z.stanje?.kljuc !== n });
      await bot.tik(s.igra === 'ples' ? 14 : 2);
    }
    bot.red = null;
    bot.nalaz('zvijezda', `${s.igra}: ${(G.time - od).toFixed(0)} s`, { info: true });
    return gotov();
  };
})();
