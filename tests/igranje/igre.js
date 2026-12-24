// Bot igra mini igre, izazove i zimske sportove. Igra kao dijete: ide ravno na cilj koji vidi,
// reagira tek nakon kratke stanke i ne zna ništa što igra ne pokaže.
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  const da = (p) => Math.hypot(p.x - g().pos.x, p.z - g().pos.z);
  const pusti = () => { for (const k of ['KeyW', 'KeyS', 'ShiftLeft', 'Space']) g().keys.delete(k); };
  const prema = (p, trk = true) => {
    const G = g();
    G.yaw = Math.atan2(-(p.x - G.pos.x), -(p.z - G.pos.z));
    G.keys.add('KeyW');
    if (trk) G.keys.add('ShiftLeft'); else G.keys.delete('ShiftLeft');
  };
  const skoci = async (drzi = 8) => { const G = g(); G.keys.add('Space'); G.jumpQueued = G.time; await bot.tik(drzi); G.keys.delete('Space'); };

  // igre koje idu po pravom satu (ploče, Zimske igre) moraju pratiti vrijeme bota, ne zidni sat
  const pravi = Date.now.bind(Date);
  const poSatuBota = async (f) => {
    const t0 = pravi(); const g0 = g().time;
    const drzi = bot.pomakSata || 0;
    Date.now = () => Math.round(t0 + drzi + (g().time - g0) * 1000);
    try { return await f(); } finally { bot.pomakSata = Date.now() - pravi(); Date.now = () => pravi() + bot.pomakSata; }
  };

  const doMjesta = async (q, r = 0.6) => {
    const G = g();
    const t = G.questTarget(q, false);
    if (G.region !== t.region || da(t) > 120) await bot.kraj(t.region, t);
    const o = await bot.idi({ x: t.x, z: t.z }, { r });
    if (!o.ok) bot.nalaz('nedostupno', `start igre, ostalo ${o.d?.toFixed(1)} m`, o);
    return t;
  };

  /** Igra iz zabava.js: start na ploči, pa korak(r) dok traje. */
  const zabava = (id, korak, pokusaja = 5) => async (q, s, gotov) => {
    const G = g();
    for (let k = 1; k <= pokusaja && !gotov(); k++) {
      await doMjesta(q);
      if ((await bot.e(/igraj|još jednom/)) !== true) { bot.nalaz('E ne radi', `${id}: ${JSON.stringify(G.interactionCandidates().map((x) => x.prompt))}`); return; }
      const r = G.zabava.run;
      const od = G.time;
      const mem = {};
      let slika = false;
      while (G.zabava.run === r && G.time - od < 400 && !gotov()) {
        if (r.faza !== 'odbrojavanje') await korak(r, mem, G);
        if (!slika && r.t > 6) { slika = true; await bot.kadar(`${id}-igra`); }
        await bot.tik(1);
      }
      pusti();
      bot.nalaz('igra', `${id}: pokušaj ${k}, rezultat ${r.v} ${r.def.jed}, zvjezdice ${G.zabava.stanje(id).m}, ${(G.time - od).toFixed(0)} s`, { info: true });
      if (G.zabava.run) G.zabava.stop('');
      await bot.tik(30);
    }
  };

  bot.posebno.zb_disk = zabava('disk', async (r, m, G) => {
    const d = r.disk;
    if (!d || d.t < -0.3) { pusti(); return; }
    if (da(d) > 0.5) { prema(d); return; }
    pusti();
    const y = d.mesh.position.y - G.pos.y;
    if (G.grounded && y < 2.9 && d.t / d.traje > 0.6 && m.skok !== r.i) { m.skok = r.i; if (r.i % 2) await skoci(6); }
  });
  bot.posebno.zb_nogomet = zabava('nogomet', async (r, m, G) => {
    const b = r.lopta;
    const def = r.def;
    const gol = { x: def.c.x + (r.branko.x > def.c.x ? -1 : 1) * 1.4, z: def.c.z - def.l / 2 };
    const l = Math.hypot(b.x - gol.x, b.z - gol.z) || 1;
    const iza = { x: b.x + ((b.x - gol.x) / l) * 1.6, z: b.z + ((b.z - gol.z) / l) * 1.6 };
    if (m.gura) {
      prema(b);
      if (da(b) < 1.1 && b.z - gol.z < 6.5 && G.time - (m.lav || 0) > 1.2) { m.lav = G.time; G.bark(); m.gura = false; }
      if (da(b) > 3) m.gura = false;
    } else if (da(iza) < 0.7) m.gura = true;
    else if (G.pos.z < b.z && Math.abs(G.pos.x - b.x) < 1.6) prema({ x: b.x + (G.pos.x > b.x ? 2 : -2), z: G.pos.z + 2 }); // obiđi loptu
    else prema(iza, da(iza) > 1.5);
  });
  bot.posebno.zb_berba = zabava('berba', async (r, m, G) => {
    const osa = r.ose.find((o) => !(o.bjezi > 0) && Math.hypot(o.x - G.pos.x, o.z - G.pos.z) < 3);
    if (osa && G.time - (m.lav || 0) > 1.5) { m.lav = G.time; G.bark(); }
    if (r.kos.length >= r.def.kosara || (r.kos.length && r.def.vrijeme - r.t < 7)) { prema(r.def.kaca); return; }
    const c = r.padaju.filter((p) => da(p) / 8 < p.y / p.v + 0.1).sort((a, b) => da(a) - da(b))[0];
    if (c && da(c) > 0.4) prema(c); else pusti();
  });
  bot.posebno.zb_krtice = zabava('krtice', async (r, m, G) => {
    const R = G.zabava.ref('krtice').rupe;
    const c = [...r.vani].filter(([, k]) => k.vrsta !== 'jez' && k.t > 0.3).map(([i]) => R[i]).sort((a, b) => da(a) - da(b))[0];
    if (c) prema(c); else pusti();
  });
  bot.posebno.zb_rukavice = zabava('rukavice', async (r, m, G) => {
    if (r.gotovo > 0 || r.svi > 0) return;
    m.znam ??= new Map(); // što je pas vidio (pamti zadnjih šest hrpa, kao dijete)
    if (r.zatvori > 0) { await bot.tik(50); return; }
    const H = G.zabava.ref('rukavice').hrpe;
    const zatv = H.map((_, i) => i).filter((i) => !r.nadeni.has(i) && !r.otvorene.includes(i));
    let i = -1;
    if (r.otvorene.length) i = zatv.find((x) => m.znam.get(x) === r.karte[r.otvorene[0]]) ?? -1;
    else i = zatv.find((x) => m.znam.has(x) && zatv.some((y) => y !== x && m.znam.get(y) === m.znam.get(x))) ?? -1;
    if (i < 0) i = zatv.filter((x) => !m.znam.has(x)).sort((a, b) => da(H[a]) - da(H[b]))[0] ?? zatv[0];
    await bot.idi(H[i], { r: 1, max: 8 });
    const n = r.otvorene.length + r.nadeni.size;
    G.interact();
    await bot.tik(3);
    if (r.otvorene.length + r.nadeni.size === n) { m.ne = (m.ne || 0) + 1; if (m.ne === 3) bot.nalaz('krivi E', `hrpa ${i}: ${JSON.stringify(G.interactionCandidates().map((x) => x.prompt))}`); await bot.idi(H[i], { r: 0.5, max: 3 }); return; }
    for (const x of r.otvorene) { m.znam.delete(x); m.znam.set(x, r.karte[x]); }
    while (m.znam.size > 6) m.znam.delete(m.znam.keys().next().value);
  });
  bot.posebno.zb_pecanje = zabava('pecanje', async (r, m, G) => {
    if (r.faza === 'grize' && r.f > 0.35) G.interact();
    if (r.faza === 'borba') { if (r.borba.vuci) G.interact(); }
  });

  bot.posebno.zb_ploce = async (q, s, gotov) => poSatuBota(async () => {
    const G = g();
    const { plocaSredina } = await import('/js/zabava-logika.js');
    const { ZABAVA } = await import('/js/zabava-sadrzaj.js');
    for (let k = 1; k <= 5 && !gotov(); k++) {
      const c = ZABAVA.ploce.c;
      if (G.region !== 'brod') await bot.kraj('brod', c);
      await bot.idi(c, { r: 1 });
      const od = G.time;
      while (!G.zabava.run && G.time - od < 60) await bot.tik(1);
      const ceka = G.time - od;
      const r = G.zabava.run;
      if (!r) { bot.nalaz('ploče', 'igra nije krenula dok pas stoji na polju'); return; }
      while (G.zabava.run === r) {
        const P = G.zabava.ploca;
        if (P.K?.faza === 'boja' && P.K.od - P.K.jos > 450) {
          const t = P.raspored.boje.map((b, i) => [b, plocaSredina(i)]).filter(([b]) => b === P.raspored.cilj).map(([, p]) => p).sort((a, b) => da(a) - da(b))[0];
          if (da(t) > 0.35) prema(t, da(t) > 1.5); else pusti();
        } else pusti();
        await bot.tik(1);
      }
      pusti();
      bot.nalaz('igra', `ploče: pokušaj ${k}, rundi ${r.v}, čekao ${ceka.toFixed(0)} s, traje ${(G.time - od - ceka).toFixed(0)} s`, { info: true });
      await bot.tik(30);
    }
  });

  // Prvak svih igara: strelica vodi od igre do igre dok ne bude 12 zvjezdica
  bot.posebno.zb_prvak = async (q, s, gotov) => {
    const { ZABAVA } = await import('/js/zabava-sadrzaj.js');
    const ukupno = () => Object.keys(ZABAVA).reduce((n, i) => n + g().zabava.stanje(i).m, 0);
    for (let k = 0; k < 20 && !gotov(); k++) {
      const t = g().questTarget(q, false);
      const id = Object.keys(ZABAVA).find((i) => ZABAVA[i].region === t.region && ZABAVA[i].start.x === t.x && ZABAVA[i].start.z === t.z);
      if (!id) { bot.nalaz('strelica', `ne vodi ni do jedne igre: ${JSON.stringify(t)}`); return; }
      const prije = ukupno();
      await bot.posebno[`zb_${id}`](q, s, () => gotov() || ukupno() > prije);
      if (ukupno() === prije) { bot.nalaz('igra', `${id}: bot ne može do sljedeće zvjezdice, ukupno ${prije}`); return; }
    }
  };

  bot.posebno.ig_zabe = async (q, s, gotov) => {
    const G = g();
    await doMjesta(q, 1.2);
    if ((await bot.e(/kreni/)) !== true) { bot.nalaz('E ne radi', 'žabe'); return; }
    let krivo = 0; const od = G.time;
    while (!gotov() && G.time - od < 240) {
      const r = G.igrice.run;
      if (!r) break;
      if (r.phase !== 'input') { await bot.tik(5); continue; }
      const p = r.def.lopoci[r.seq[r.input.length]];
      const runda = r.round;
      await bot.idi(p, { r: 0.6, max: 15, trk: false, dok: () => gotov() || r.phase !== 'input' });
      if (r.phase === 'show' && r.round === runda) krivo++;
    }
    bot.nalaz('igra', `žabe: ${(G.time - od).toFixed(0)} s, krivih lopoča ${krivo} iako pas zna redoslijed`, { info: true });
  };

  /** Skoči s ruba na sljedeću stepenicu; tijekom leta drži smjer prema sredini. */
  const naStepenicu = async (p, visina, { zalet = 0.9 } = {}) => {
    const G = g();
    const od = G.time;
    let skok = false;
    while (G.time - od < 4) {
      if (G.grounded && G.pos.y >= visina - 0.12 && da(p) < 0.75) { pusti(); await bot.tik(4); return true; }
      if (da(p) > 0.3) prema(p, false); else G.keys.delete('KeyW');
      if (!skok && G.grounded && G.time - od > zalet * 0.1) { skok = true; G.keys.add('Space'); G.jumpQueued = G.time; }
      if (skok && !G.grounded && G.vy < 0.5 && G.getStats().flags.has('doublejump') && G.pos.y < visina + 0.2) { G.keys.delete('Space'); G.jumpQueued = G.time; }
      await bot.tik(1);
      if (skok && G.grounded && G.time - od > 1) break;
    }
    pusti();
    await bot.tik(4);
    return G.pos.y >= visina - 0.12;
  };
  const penjanje = (ime, mjesta) => async (q, s, gotov) => {
    const G = g();
    const od = G.time;
    let padova = 0;
    const naj = [];
    for (let k = 0; k < 4 && !gotov(); k++) {
      const M = mjesta(s);
      const t = await (async () => { const c = G.questTarget(q, false); if (G.region !== c.region || da(c) > 120) await bot.kraj(c.region, c); return M[0]; })();
      const smjer = { x: M[0].x - (M[1].x - M[0].x) * 0.8, z: M[0].z - (M[1].z - M[0].z) * 0.8 };
      await bot.idi(smjer, { r: 0.8, max: 60 });
      let i = 0;
      for (; i < M.length && !gotov(); i++) if (!(await naStepenicu(M[i], M[i].y))) break;
      naj.push(i);
      if (!gotov()) padova++;
      await bot.tik(20);
    }
    await bot.kadar(`${ime}-kraj`);
    bot.nalaz(gotov() ? 'igra' : 'preteško', `${ime}: ${(G.time - od).toFixed(0)} s, padova ${padova}, dosegnuto ${naj.join(',')}, skok ${G.getStats().jump.toFixed(2)}`, { info: gotov() });
  };
  bot.posebno.ig_panjevi = async (q, s, gotov) => { const m = await import('/js/igrice-sadrzaj.js'); const d = m.IGRE.panjevi; return penjanje('panjevi', () => d.panjevi.map((p) => ({ x: p.x, z: p.z, y: d.baza + p.h })))(q, s, gotov); };
  for (const [f, n] of [['iz_skok_bronca', 3], ['iz_skok_srebro', 4]]) bot.posebno[f] = async (q, s, gotov) => { const m = await import('/js/content.js'); return penjanje(f, () => m.CHALLENGES.skok.platforms.slice(0, n).map((p) => ({ x: p.x, z: p.z, y: p.h })))(q, s, gotov); };

  // sprint se trči bez stajanja: ravno kroz obruče do cilja
  const sprint = async (q) => {
    const G = g();
    const s = q.steps[G.progress.quests[q.id].step];
    await doMjesta(q, 0.7);
    if ((await bot.e(/kreni/)) !== true) { bot.nalaz('E ne radi', 'sprint'); return; }
    const r = G.challenges.run;
    while (G.challenges.run === r) { prema(G.challenges.nextPoint()); await bot.tik(1); }
    pusti();
    const c = G.challenges.rec('trk');
    bot.nalaz('igra', `${s.flag}: najbolje ${c.best} s, medalja ${c.medal ?? 'ništa'}, brzina ${G.getStats().speed.toFixed(2)}`, { info: true });
    await bot.tik(40);
  };
  bot.posebno.iz_trk_bronca = sprint;
  bot.posebno.iz_trk_srebro = sprint;

  /** Potroši jedan bod osobine, kao što savjet igre kaže. */
  bot.osobina = async (id, n = 1) => { const G = g(); const prije = G.progress.attrs?.[id] || 0; for (let i = 0; i < n; i++) G.spendAttr(id); await bot.tik(2); return (G.progress.attrs?.[id] || 0) - prije; };
  // izazov ne ide od prve: potroši bodove koje savjet spominje pa probaj opet
  const uzBodove = (f, id) => { const igra = bot.posebno[f]; bot.posebno[f] = async (q, s, gotov) => { let n = 0; for (let k = 0; k < 25 && !gotov(); k++) { await igra(q, s, gotov); if (!gotov()) { const d = await bot.osobina(id); if (!d) break; n += d; } } bot.nalaz('bodovi', `${f}: ${id} +${n}`, { info: true }); }; };
  for (const v of ['bronca', 'srebro']) { uzBodove(`iz_skok_${v}`, 'spretnost'); uzBodove(`iz_plivanje_${v}`, 'izdrzljivost'); uzBodove(`iz_trk_${v}`, 'spretnost'); }

  // ------------------------------------------------------------ zimski sportovi
  const vozi = async (Z, r) => {
    const G = g();
    const d = r.d;
    let zadnjiSkok = false;
    while (Z.run === r) {
      if (r.phase !== 'go') { pusti(); await bot.tik(1); continue; }
      const c = Z.nextPoint();
      if (d.kind === 'pista') {
        prema(c, false);
        const kut = Math.abs(Math.atan2(Math.sin(Math.atan2(c.x - G.pos.x, c.z - G.pos.z) - r.s.h), Math.cos(Math.atan2(c.x - G.pos.x, c.z - G.pos.z) - r.s.h)));
        if (kut > 0.5 && r.s.v > 7) G.keys.add('Space'); else G.keys.delete('Space');
      } else if (d.kind === 'skok') {
        prema({ x: G.pos.x, z: G.pos.z + 5 }, false);
        const { SKOK } = await import('/js/papuk-teren.js');
        if (!zadnjiSkok && SKOK.zPrag - G.pos.z < r.s.v * 0.25) { zadnjiSkok = true; G.jumpQueued = G.time; G.keys.add('Space'); }
      } else if (d.kind === 'daska') {
        // od rampe do rampe; u zraku salto, a na ogradi i u balansu drži ravnotežu
        const D = G.daska;
        const v = D.v;
        for (const t of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) G.keys.delete(t);
        if (v && D.slobodan) {
          const { PARK } = await import('/js/papuk-teren.js');
          const { RAMPE } = await import('/js/staza-daske.js');
          const rampa = (d.staza ? RAMPE : PARK.skokovi).find((k) => k.z > v.z + 2);
          const njise = v.balans || v.sina;
          let ix = 0;
          if (njise) ix = -(njise.b + njise.w * 0.4) * 3;
          else if (v.na === 'tlo') {
            ix = v.h * 4 - ((rampa ? rampa.x : d.staza ? 0 : PARK.x) - v.x) * 0.7;
            if (rampa && rampa.z - v.z < v.v * 0.25 + 1) G.jumpQueued = G.time;
          } else if (v.na === 'zrak' && v.vy > 1 && v.zrakT > 0.05 && !v.trik && !v.uZraku.length) D.tipka(0);
          if (Math.abs(ix) > 0.4) G.keys.add(ix > 0 ? 'KeyD' : 'KeyA');
        }
      } else if (d.kind === 'zaprega') prema(c, r.snaga > 0.3);
      else {
        // led: ciljaj malo ispred, protiv smjera kojim ga nosi
        const v = Z.ledS;
        prema({ x: c.x - v.vx * 0.7, z: c.z - v.vz * 0.7 }, false);
      }
      await bot.tik(1);
      if (!r.slika && r.t > 7) { r.slika = true; await bot.kadar(`papuk-${d.id}`); }
    }
    pusti();
  };
  const zimski = (id) => async (q, s, gotov) => {
    const G = g();
    const Z = G.zima;
    for (let k = 1; k <= 5 && !gotov(); k++) {
      if (id === 'skok') { // kako uputa kaže: Tino odveze na vrh
        await bot.lik('papuk_tin');
        await bot.razgovor();
        if (da({ x: 90, z: -24 }) > 6) await bot.lik('papuk_tin');
        for (let i = 0; i < 40 && (i < 3 || G.traveling); i++) { await new Promise((r) => setTimeout(r, 100)); await bot.tik(2); }
      }
      await doMjesta(q, 1.2);
      await bot.kadar(`papuk-${id}-start`);
      if ((await bot.e(/start/)) !== true) { bot.nalaz('E ne radi', `${id}: ${JSON.stringify(G.interactionCandidates().map((x) => x.prompt))}`); return; }
      // sanjke i skakaonica prvo otvore garažu: ostavi odabrano vozilo i kreni
      const garaza = document.getElementById('garazaModal');
      if (garaza && !garaza.classList.contains('hidden')) { garaza.querySelector('[data-garaza="kreni"]').click(); await bot.tik(2); }
      const r = Z.run;
      if (!r) { bot.nalaz('zaključano', `${id}: ${Z.zakljucano((await import('/js/papuk-sadrzaj.js')).ZIMSKI_SPORTOVI[id])}`); return; }
      await vozi(Z, r);
      bot.nalaz('igra', `${id}: pokušaj ${k}, ${r.t.toFixed(1)} s + ${r.pen} s, promašeno ${r.miss}, medalja ${Z.rec().medals[id] ?? 'ništa'}, najbolje ${Z.rec().best[id] ?? '-'}, brzina ${G.getStats().speed.toFixed(2)}`, { info: true });
      await bot.tik(40);
    }
  };
  for (const id of ['zelena', 'plava', 'crvena', 'crna', 'skok', 'zaprega', 'klizanje', 'daska', 'spust']) bot.posebno[`zs_${id}_0`] = zimski(id);

  const naIgrama = async (q, s, gotov) => poSatuBota(async () => {
    const G = g();
    const Z = G.zima;
    const { igreKrug } = await import('/js/papuk-sadrzaj.js');
    for (let k = 1; k <= 6 && !gotov(); k++) {
      await doMjesta(q, 1.8);
      const od = G.time;
      while ((igreKrug().faza !== 'prijave' || igreKrug().t > 40000) && G.time - od < 260) await bot.tik(10);
      const ceka = G.time - od;
      if (!Z.prijavljen()) { if ((await bot.e(/ploča/)) !== true) { bot.nalaz('E ne radi', 'ploča Zimskih igara'); return; } await bot.razgovor((d) => d.options.findIndex((o) => /Prijavi/.test(o.label))); }
      if (!Z.prijavljen()) { bot.nalaz('igre', 'prijava nije uspjela'); return; }
      if (gotov()) { bot.nalaz('igre', `prijava, čekanje ${ceka.toFixed(0)} s`, { info: true }); return; }
      const K = igreKrug();
      while (!Z.run?.olimp && igreKrug().n === K.n) await bot.tik(5);
      const r = Z.run;
      if (r) await vozi(Z, r);
      while (igreKrug().n === K.n && igreKrug().faza !== 'rezultati') await bot.tik(10);
      await bot.tik(30);
      bot.nalaz('igre', `${K.e}: čekao prijave ${ceka.toFixed(0)} s, rezultat ${Z.olimp.ja?.v ?? 'bez'}, medalje ${JSON.stringify(Z.rec().igre.medalje)}, ukupno ${(G.time - od).toFixed(0)} s`, { info: true });
    }
  });
  bot.posebno.zi_sudjelovao = naIgrama;
  bot.posebno.zi_medalja = naIgrama;
})();
