// Bot u Divljini: skuplja i grebe ono što mu igra pokaže („Pokaži gdje”), izrađuje i gradi preko
// istih gumba kao igrač, čuva parcelu kroz noć i brani se od otimača onako kako piše na ekranu.
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  const D = () => g().gradnja;
  const da = (p) => Math.hypot(p.x - g().pos.x, p.z - g().pos.z);
  const kosnica = {};
  const mod = async () => Object.assign(kosnica, await import('/js/izrada.js'), await import('/js/divljina-teren.js'), await import('/js/gradnja-logika.js'));
  const pusti = () => { for (const k of ['KeyW', 'KeyS', 'ShiftLeft', 'Space']) g().keys.delete(k); };
  const prema = (p, trk = true) => {
    const G = g();
    G.yaw = Math.atan2(-(p.x - G.pos.x), -(p.z - G.pos.z));
    G.keys.add('KeyW');
    if (trk) G.keys.add('ShiftLeft'); else G.keys.delete('ShiftLeft');
  };
  // rast usjeva i noć idu po pravom satu, a bot igra brže od njega
  let sat = null;
  const poSatuBota = () => {
    if (sat) return;
    const pravi = Date.now.bind(Date);
    let zad = g().time; let pomak = 0;
    sat = true;
    Date.now = () => { const t = g().time; pomak += Math.max(0, t - zad) * 1000; zad = t; return Math.round(pravi() * 0 + sat0 + pomak); };
    const sat0 = pravi();
  };
  const otimac = async () => {
    const N = D().nap;
    const s = N.susret;
    if (!s || ['odlazi', 'jede', 'dar'].includes(s.stanje)) return false;
    const G = g();
    const od = G.time;
    const prije = JSON.stringify(N.n.obrana);
    const kosti = G.progress.bones;
    let lav = 0;
    while (N.susret === s && !['odlazi', 'jede', 'dar'].includes(s.stanje) && G.time - od < 60) {
      if (D().grebe) D().prekiniGrebanje();
      const laj = (r = 1) => { if (G.time - lav > r) { lav = G.time; G.bark(); } };
      const gledaj = () => { pusti(); G.yaw = Math.atan2(-(s.x - G.pos.x), -(s.z - G.pos.z)); G.ry = Math.atan2(s.x - G.pos.x, s.z - G.pos.z); };
      if (s.stanje === 'bjezi') { prema(s); if (da(s) < 5) laj(); } else if (s.tip === 'lisac') gledaj();
      else if (s.tip === 'svraka' || s.tip === 'gusak') { gledaj(); if (da(s) < 6) laj(); }
      else if (s.tip === 'vepar') { if (s.stanje === 'juris') prema({ x: G.pos.x + Math.cos(s.ry) * 5, z: G.pos.z - Math.sin(s.ry) * 5 }); else gledaj(); }
      else if (s.tip === 'blatko') { gledaj(); if (da(s) < 3 && G.grounded) { G.jumpQueued = G.time; } }
      else if (s.tip === 'grudvas') prema(s);
      else pusti(); // Vihorko, Pješčanko: stani
      await bot.tik(1);
    }
    pusti();
    bot.nalaz('otimač', `${s.tip}: ${(G.time - od).toFixed(0)} s, ${prije !== JSON.stringify(N.n.obrana) ? 'obranjen' : `nije obranjen (${s.stanje})`}, kosti ${G.progress.bones - kosti}`, { info: true });
    return true;
  };
  bot.otimac = otimac;

  /** Kao gumb „🔍 Pokaži gdje”: idi za znakom i skupljaj ili grebi dok ne bude svega. */
  let popravljam = false;
  const nabavi = async (cilj, max = 900) => {
    const G = g();
    const S = D().sakupljanje;
    B.ui.closeAllModals();
    D().izlazIzGradnje();
    S.trazi(cilj);
    const od = G.time;
    let stoji = 0;
    while (S.potraga && !S.potraga.st && G.time - od < max) {
      if (await otimac()) continue;
      const m = S.potraga.meta;
      if (!m) { await bot.tik(5); continue; }
      if (m.x == null && /trebaš jače šapice/.test(m.tekst) && !popravljam) {
        // šapice su se istrošile: igra ponudi gumb za nove čim su sastojci u torbi
        popravljam = true;
        const ok = (await bot.klik('#dvBrzo:not(.hidden)')) || ((await nabavi({ r: 'sap_pruce' }, 200)) && (await bot.tik(20), await bot.klik('#dvBrzo:not(.hidden)')));
        popravljam = false;
        await bot.tik(60);
        if (!ok) { bot.nalaz('šapice', 'istrošene su, a igra ne nudi nove'); return false; }
        S.trazi(cilj);
        await bot.tik(5);
        continue;
      }
      if (m.x == null) { bot.nalaz('potraga', `igra ne pokazuje mjesto: ${m.tekst}`); return false; }
      if (/kupi kod/.test(m.tekst)) { if (!(await kupi(Object.keys(S.potraga.fali)))) return false; continue; }
      const n0 = JSON.stringify(D().st.res);
      const lezi = /leži na tlu/.test(m.tekst);
      await bot.idi({ x: m.x, z: m.z }, { r: lezi ? 0.7 : 1.3, max: 90, dok: () => !!D().nap.susret && !['odlazi', 'jede', 'dar'].includes(D().nap.susret.stanje) || (!lezi && G.interactionCandidates()[0]?.prompt.startsWith('grebi')) });
      if (!lezi && !D().nap.susret) await grebi();
      await bot.tik(25);
      if (JSON.stringify(D().st.res) === n0) { if (++stoji > 12) { bot.nalaz('potraga', `ne napreduje: ${m.tekst}; [E]: ${G.interactionCandidates().map((x) => x.prompt).join(' | ')}`); return false; } await bot.idi({ x: G.pos.x + Math.sin(stoji) * 5, z: G.pos.z + Math.cos(stoji) * 5 }, { r: 1, max: 4 }); } else stoji = 0;
    }
    S.trazi(null);
    bot.nalaz('skupljanje', `${JSON.stringify(cilj)}: ${(G.time - od).toFixed(0)} s`, { info: true });
    return G.time - od < max;
  };
  const grebi = async () => {
    const G = g();
    pusti();
    await bot.tik(6);
    const i = G.interactionCandidates();
    if (!i[0]?.prompt.startsWith('grebi')) return false;
    G.interact();
    for (let k = 0; k < 900 && D().grebe; k++) {
      const s = D().nap.susret;
      if (s && !['odlazi', 'jede', 'dar'].includes(s.stanje) && da(s) < 8) return false;
      if (kosnica.uZlatnom(D().grebe.faza - 0.12) && D().grebe.krug !== Math.floor(D().grebe.faza / kosnica.ZAMAH.krug)) G.interact();
      await bot.tik(1);
    }
    return true;
  };
  const kupi = async (id) => {
    await bot.lik('dv_stipe');
    await bot.razgovor();
    await bot.tik(3);
    const treba = id.filter((x) => document.querySelector(`#gradnjaModal [data-a="kupi"][data-v="${x}"]`));
    if (!D().otvoren || !treba.length) { bot.nalaz('trgovina', `kod Stipe nema: ${id}`); return false; }
    for (const x of treba) if (!(await bot.klik(`#gradnjaModal [data-a="kupi"][data-v="${x}"]`))) { bot.nalaz('trgovina', `ne mogu kupiti ${x}`); return false; }
    B.ui.closeAllModals();
    await bot.tik(3);
    return true;
  };
  const uParcelu = async (dx = 0, dz = 0) => { const p = kosnica.PARCELE[D().mojPlot]; return bot.idi({ x: p.x + dx, z: p.z + dz }, { r: 1, max: 200 }); };
  const naParceli = () => D().mojPlot != null && D().naMojojParceli();

  /** Izaberi dio u izborniku i postavi ga na slobodno polje oko psa. */
  const sagradi = async (dio, n = 1, mjesta = null) => {
    const G = g();
    for (let i = 0; i < n; i++) {
      const imao = D().st.dijelovi.length;
      let ok = false;
      for (let k = 0; k < 4 && !ok; k++) {
        const c = D().zal();
        const m = D().najboljiMat();
        if (!c.plan(kosnica.cijenaZa(D().st, dio, m) || {}).ok) { if (!(await nabavi({ d: dio, m: '' }))) return false; }
        D().zalihaC = null; // zaliha se pamti pola stvarne sekunde, a bot u toj sekundi prijeđe pola karte
        const p = mjesta ? mjesta[i] : [((D().st.dijelovi.length * 3) % 9) - 4, ((D().st.dijelovi.length * 5) % 9) - 4];
        await uParcelu(p[0] + k, p[1]);
        while (await otimac());
        G.ry = (p[2] ?? 0);
        D().otvori('gradnja');
        D().zalihaC = null;
        await bot.tik(2);
        if (!(await bot.klik(`#gradnjaModal [data-a="gradi"][data-v="${dio}"]`))) { bot.nalaz('gradnja', `u izborniku nema gumba za ${dio}`); return false; }
        for (let q = 0; q < 8 && !ok; q++) {
          D().zalihaC = null;
          await bot.tik(2);
          if (!D().build.razlog) { G.gradnja.onKey('KeyE'); await bot.tik(2); ok = D().st.dijelovi.length > imao; } else if (q === 7) bot.nalaz('gradnja', `${dio}: ${D().build.razlog}`, { info: k < 3 });
          else G.ry += 0.8;
        }
        await bot.kadar(`gradnja-${dio}-${i}`);
        D().izlazIzGradnje();
      }
      if (!ok) { bot.nalaz('gradnja', `ne mogu postaviti ${dio}`); return false; }
    }
    return true;
  };
  bot.sagradi = sagradi;

  /** Skupi ono što lik traži, idući za strelicom questa kao igrač. */
  bot.skupi = async (q, s) => {
    await uDiv();
    const G = g();
    const od = G.time;
    let stoji = 0;
    while (G.koraci.fali(s).length && G.time - od < 900) {
      if (await otimac()) continue;
      const f = G.koraci.fali(s)[0];
      const t = G.questTarget(q, false);
      if (!t.questId || /^(razgovor|Vatrog|Pastir|Čuvar)/.test(t.label)) {
        if (!(await nabavi({ r: f.id }, 200))) return false; // sastojci su tu: izradi u torbi
        D().otvori('izrada');
        await bot.tik(3);
        await bot.klik(`#gradnjaModal [data-a="izradi"][data-v="${f.id}"]`);
        await bot.tik(60);
        B.ui.closeAllModals();
        if (++stoji > 6) { bot.nalaz('izrada', `ne mogu izraditi ${f.id}`); return false; }
        continue;
      }
      const n0 = JSON.stringify(D().st.res);
      const lezi = /leži na tlu/.test(t.label);
      await bot.idi({ x: t.x, z: t.z }, { r: lezi ? 0.7 : 1.3, max: 90, dok: () => !lezi && G.interactionCandidates()[0]?.prompt.startsWith('grebi') });
      if (!lezi) await grebi();
      await bot.tik(50);
      if (JSON.stringify(D().st.res) === n0 && ++stoji > 12) { bot.nalaz('skupljanje', `strelica vodi na „${t.label}”, a ništa se ne skupi`); return false; }
    }
    bot.nalaz('skupljanje', `${s.title}: ${(G.time - od).toFixed(0)} s`, { info: true });
    return !G.koraci.fali(s).length;
  };

  const uDiv = async () => { await mod(); if (g().region !== 'divljina') await bot.kraj('divljina', { x: 0, z: 0 }); };
  const P = bot.posebno;
  P.dv_sitnice = async (q, s, gotov) => { await uDiv(); const od = g().time; while (!gotov() && g().time - od < 400) { await nabavi({ r: 'sap_pruce' }, 200); await bot.tik(10); } bot.nalaz('igra', `grančice i travke: ${(g().time - od).toFixed(0)} s`, { info: true }); };
  P.dv_sapice = async (q, s, gotov) => {
    await uDiv();
    for (let k = 0; k < 5 && !gotov(); k++) {
      await bot.tik(20);
      if (!(await bot.klik('#dvBrzo:not(.hidden)'))) { bot.nalaz('gumb', 'gumba „Izradi: Šapice” nema iako korak kaže da se pojavi'); await nabavi({ r: 'sap_pruce' }); D().otvori('izrada'); await bot.klik('[data-a="izradi"][data-v="sap_pruce"]'); B.ui.closeAllModals(); }
      await bot.tik(5);
    }
  };
  P.dv_breza = async (q, s, gotov) => { await uDiv(); for (let k = 0; k < 6 && !gotov(); k++) await nabavi({ d: 'panj' }, 240); };
  P.dv_dom = async (q, s, gotov) => {
    await uDiv();
    await bot.idi(g().questTarget(q, false), { r: 1.5 });
    await bot.tik(5);
    if (!(await bot.klik('#dvUzmi:not(.hidden)'))) bot.nalaz('gumb', `nema gumba „Uzmi parcelu”: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`);
    await bot.tik(10);
  };
  P.dv_panj = async () => { await uDiv(); await sagradi('panj'); };
  P.dv_kucica = async (q, s, gotov) => {
    await uDiv();
    const od = g().time;
    if (await sagradi('zid', 4, [[-6, -6, 0], [-4, -6, 0], [-2, -6, 0], [0, -6, 0]])) await sagradi('vrata', 1, [[2, -6, 0]]);
    bot.nalaz('igra', `kućica: ${(g().time - od).toFixed(0)} s, gotovo ${gotov()}`, { info: true });
  };
  P.dv_baklje = async () => { await uDiv(); await sagradi('baklja', 2); };
  P.dv_sanduk = async (q, s, gotov) => {
    await uDiv();
    if (!D().st.dijelovi.some((d) => d.id === 'sanduk')) await sagradi('sanduk');
    const d = D().st.dijelovi.find((x) => x.id === 'sanduk');
    const p = D().poljeSvijet(D().mojPlot, d.c);
    if (!Object.keys(D().st.res).length) await nabavi({ r: 'uze' });
    await bot.idi(p, { r: 1.4 });
    if ((await bot.e(/sanduk/)) !== true) { bot.nalaz('E ne radi', `sanduk: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`); return; }
    await bot.klik('#gradnjaModal [data-a="spremiSve"]');
    await bot.tik(5);
    B.ui.closeAllModals();
  };
  P.dv_prva_noc = async (q, s, gotov) => {
    await uDiv();
    poSatuBota();
    const G = g();
    const od = G.time;
    await uParcelu();
    let laj = 0;
    let slika = false;
    while (!gotov() && G.time - od < 2100) {
      const l = [...D().sjene.values()].sort((a, b) => da(a) - da(b))[0];
      if (await otimac()) continue;
      if (l) {
        if (da(l) > 4) prema(l); else pusti();
        if (da(l) < 6 && G.time - laj > 1.2) { laj = G.time; G.bark(); }
        if (!slika) { slika = true; await bot.kadar('noc-sjene'); }
      } else if (naParceli()) pusti(); else await uParcelu();
      await bot.tik(1);
    }
    pusti();
    bot.nalaz('igra', `noć: čekanje i obrana ${(G.time - od).toFixed(0)} s, ${JSON.stringify(D().st.noc)}`, { info: true });
  };
  P.dv_sadnja = async (q, s, gotov) => {
    await uDiv();
    if (!D().st.dijelovi.some((d) => d.id === 'gredica') && !(await sagradi('gredica'))) return;
    if (!(D().st.res.sjeme > 0)) await kupi(['sjeme']);
    const d = D().st.dijelovi.find((x) => x.id === 'gredica');
    await bot.idi(D().poljeSvijet(D().mojPlot, d.c), { r: 0.5, max: 60 });
    if ((await bot.e(/posadi/)) !== true) bot.nalaz('E ne radi', `gredica: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`);
  };
  P.dv_berba = async (q, s, gotov) => {
    await uDiv();
    poSatuBota();
    const od = g().time;
    const d = D().st.dijelovi.find((x) => x.id === 'gredica');
    while (!gotov() && g().time - od < 700) {
      await bot.idi(D().poljeSvijet(D().mojPlot, d.c), { r: 0.5, max: 60 });
      if ((await bot.e(/uberi/)) === true) break;
      if (!d.e?.s) { bot.nalaz('farma', `usjev je nestao prije berbe nakon ${(g().time - od).toFixed(0)} s: ${JSON.stringify(d.e)}, ${bot.log.slice(-3).join(' / ')}`); await P.dv_sadnja(q, s, gotov); }
      await bot.tik(150);
    }
    bot.nalaz('igra', `berba: ${(g().time - od).toFixed(0)} s`, { info: true });
  };
  P.dv_kokosi = async () => { await uDiv(); await sagradi('kokosinjac'); };

  const lovi = (kamo) => async (q, s, gotov) => {
    await uDiv();
    const G = g();
    const od = G.time;
    let i = 0;
    while (!gotov() && G.time - od < 1500) {
      if (await otimac()) continue;
      const c = kamo[i++ % kamo.length];
      await bot.idi(c, { r: 3, max: 60, dok: () => gotov() || (D().nap.susret && !['odlazi', 'jede', 'dar'].includes(D().nap.susret.stanje)) });
    }
    bot.nalaz('igra', `${s.flag}: ${(G.time - od).toFixed(0)} s, obrane ${JSON.stringify(D().nap.n.obrana)}`, { info: true });
  };
  P.dv_obrana1 = lovi([{ x: 6, z: 44 }, { x: 12, z: -78 }, { x: -20, z: -78 }]);
  P.dv_obrana3 = lovi([{ x: 0, z: -84 }, { x: -20, z: -130 }, { x: 40, z: -130 }, { x: 130, z: -20 }, { x: 40, z: 120 }]);
  P.dv_uzina = async (q, s, gotov) => {
    await uDiv();
    const G = g();
    const od = G.time;
    for (let k = 0; k < 8 && !gotov() && !(D().st.res.bobice > 0); k++) { const m = D().sakupljanje.nadji('bobice'); if (m?.x == null) break; await bot.idi(m, { r: 1.3, max: 60 }); await grebi(); await bot.tik(15); }
    let i = 0;
    while (!gotov() && G.time - od < 1500) {
      const x = D().nap.susret;
      if (x && !['odlazi', 'jede', 'dar'].includes(x.stanje)) {
        pusti();
        const c = G.interactionCandidates().find((y) => /podijeli/.test(y.prompt));
        if (c) { G.interact(); await bot.tik(120); continue; }
        if (da(x) < 2.5) { await otimac(); continue; }
        await bot.tik(1);
      } else await bot.idi([{ x: 0, z: 44 }, { x: 0, z: -84 }, { x: 40, z: -130 }][i++ % 3], { r: 3, max: 60, dok: () => D().nap.susret && !['odlazi', 'jede', 'dar'].includes(D().nap.susret.stanje) });
    }
    bot.nalaz('igra', `užina: ${(G.time - od).toFixed(0)} s`, { info: true });
  };

  // Munjini kameni psi: od najbližeg do najbližeg, daleke krajeve preko karte
  P.dv_kipova_12 = async (q, s, gotov) => {
    const { KIPOVI } = await import('/js/divljina-krajevi.js');
    await uDiv();
    const bio = new Set();
    while (!gotov()) {
      const p = g().pos;
      const k = KIPOVI.filter((x) => !bio.has(x.id)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (!k) return;
      bio.add(k.id);
      if (Math.hypot(k.x - p.x, k.z - p.z) > 150) await bot.kraj('divljina', k);
      const r = await bot.idi(k, { r: 2.4, max: 200 });
      if (!r.ok) { bot.nalaz('nedostupno', `kameni pas ${k.id}: ostalo ${r.d?.toFixed(1)} m`, r); continue; }
      await bot.e(/kamen|pas|dotakni/i);
      await bot.tik(5);
    }
  };
})();
