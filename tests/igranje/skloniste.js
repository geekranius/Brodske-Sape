// Dodatak botu: sklonište (priđi psu, nahrani, ohrabri, voda, loptica, šetnja) i vještine koje
// quest izričito traži. Radi gumbima na kartici psa, kao igrač.
(() => {
  const bot = window.__bot;
  const g = () => window.__brod.game;
  const S = () => g().sklonista;
  const P = bot.posebno;
  let pas = null;

  const doPsa = async () => {
    if (g().region !== 'sklonista' && !(await bot.kraj('sklonista'))) return false;
    for (let k = 0; k < 100 && !S().stanari.size; k++) { await new Promise((r) => setTimeout(r, 100)); await bot.tik(2); } // popis pasa stiže s poslužitelja
    if (!pas || !S().stanari.has(pas)) {
      const l = [...S().stanari.values()].sort((a, b) => Math.hypot(a.x - g().pos.x, a.z - g().pos.z) - Math.hypot(b.x - g().pos.x, b.z - g().pos.z));
      if (!l.length) { bot.nalaz('sklonište', 'u dvorištu nema nijednog psa'); return false; }
      pas = l[0].pas.id;
    }
    for (let k = 0; k < 8; k++) {
      const a = S().stanari.get(pas);
      await bot.idi(() => a, { r: 6, max: 90 });
      await bot.idi(() => a, { r: 1.8, max: 40, trk: false }); // polako, hodom
      if ((await bot.e(/^upoznaj/)) === true) return true;
      await bot.tik(60);
    }
    bot.nalaz('sklonište', `ne mogu prići psu: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`);
    return false;
  };
  const briga = async (v, ruta = 'aleja') => {
    if (!(await doPsa())) return false;
    if (!(await bot.klik(`[data-sk="briga"][data-v="${v}"]`))) { bot.nalaz('gumb', `na kartici nema gumba: ${v}`); return false; }
    if (v === 'setnja' && !(await bot.klik(`[data-sk="briga"][data-ruta="${ruta}"]`))) { bot.nalaz('gumb', `nema rute: ${ruta}`); return false; }
    const od = g().time;
    while (S().run && g().time - od < 180) {
      const r = S().run;
      if (r.vrsta === 'setnja') await bot.idi(() => (r.njuska != null ? r.a : r.pts[Math.min(r.i, r.pts.length - 1)]), { r: 2, max: 6, trk: false, dok: () => S().run !== r });
      else if (r.vrsta === 'lopta') await bot.idi(() => (r.faza === 'nosi' ? r.a : S().lopta.position), { r: 1, max: 6, dok: () => S().run !== r });
      else await bot.tik(10);
    }
    bot.nalaz('briga', `${v}: ${(g().time - od).toFixed(0)} s`, { info: true });
    await bot.tik(20);
    return true;
  };
  P.sk_upoznao = async () => { await doPsa(); g().ui.closeAllModals(); await bot.tik(5); };
  P.sk_nahranio = () => briga('hrana');
  P.sk_ohrabrio = () => briga('hrabri');
  P.sk_srce = async (q, s, gotov) => { for (const v of ['voda', 'lopta', 'setnja']) if (!gotov()) await briga(v); };
  // jedna briga dnevno: što je pas već dobio danas, drugi pas još nije
  const saDrugim = (v, d) => async (q, s, gotov) => {
    if (gotov()) return;
    const n = S().st.psi || {};
    const drugi = [...S().stanari.values()].find((a) => !n[a.pas.id]?.d?.[v] && a.pas.id !== pas);
    if (d && drugi) pas = drugi.pas.id;
    await briga(v);
  };
  P.sk_setao = saDrugim('setnja', true);
  P.sk_loptao = saDrugim('lopta', false);

  /** Nauči vještinu u stablu: najkraći put od onoga što pas već ima, bod po bod. */
  const nauci = async (cilj) => {
    const { TREE, startNode } = await import('/js/stablo.js');
    const own = new Set([...g().progress.tree.n, startNode(g().dogId)]);
    const od = {}; const red = [...own];
    for (const id of red) for (const n of TREE.adj[id]) if (!own.has(n) && !(n in od) && TREE.nodes[n].kind !== 'soul') { od[n] = id; red.push(n); }
    const put = [];
    for (let id = cilj; id && !own.has(id); id = od[id]) put.unshift(id);
    for (const id of put) g().zanat.treeAlloc(id);
    if (put.length && !g().progress.tree.n.includes(cilj)) bot.nalaz('vještina', `nema dovoljno bodova za ${TREE.nodes[cilj].name} (${put.length})`);
    else bot.nalaz('vještina', `${TREE.nodes[cilj].name}: ${put.length} bodova`, { info: true });
  };

  P['mocvarne_sjenke:0'] = async (q, s, gotov) => {
    const dom = () => g().getStats().bark;
    const prije = dom();
    await nauci('snaga_R1'); // vještina Glas
    bot.nalaz('vještina', `lavež ${prije.toFixed(1)} → ${dom().toFixed(1)} m, treba ${s.minBark}`, { info: true });
    while (!gotov()) {
      const c = g().questTarget(q, false);
      if (g().region !== 'poloj' && !(await bot.kraj('poloj', c))) return;
      if (!(await bot.idi(c, { r: 3.5, dok: gotov, max: 200 })).ok) return;
      const n = g().progress.quests[q.id].collected?.[0]?.filter(Boolean).length || 0;
      g().bark(); await bot.tik(20);
      if (!gotov() && (g().progress.quests[q.id].collected?.[0]?.filter(Boolean).length || 0) === n) { bot.nalaz('lavež', 'sjena ne bježi ni s vještinom'); return; }
    }
  };
})();
