// Bot koji igra questove kao igrač: hoda i trči stvarnom fizikom, ide samo tamo kamo ga igra
// uputi (tracker, njuška), pritišće E, B i F i bira odgovore u razgovorima. Ne mijenja napredak.
// Učita se u stranicu igre; pokreće ga prodi.mjs.
(() => {
  const B = window.__brod;
  const g = () => B.game;
  const DT = 1 / 30;
  const cekaj = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  const bot = (window.__bot = { log: [], nalazi: [], kadrovi: null });
  const rec = (vrsta, tekst, podaci = {}) => {
    const n = { vrsta, tekst, quest: bot.quest || null, korak: bot.korak ?? null, reg: g().region, x: +g().pos.x.toFixed(1), z: +g().pos.z.toFixed(1), ...podaci };
    bot.nalazi.push(n);
    console.log(`BOT ${vrsta}: ${tekst}`);
    return n;
  };
  bot.nalaz = rec;
  let brojac = 0;
  // bot.zivo: igra teče pravim tempom (događanja i vlakići žive na serveru i ne mogu brže)
  let red = 0;
  const uRitmu = async () => {
    const sad = performance.now();
    if (sad - red > 250) red = sad;
    red += DT * 1000;
    if (red > sad) await cekaj(red - sad);
  };
  const tik = async (n = 1) => {
    for (let i = 0; i < n; i++) {
      if (bot.zivo) await uRitmu();
      g().update(DT, g().time);
      if (brojac % 6 === 0) bot.mobitel?.otkucaj(DT * 6000);
      if (brojac % 30 === 0) g().world?.prijeCrtanja?.(g().camera, 'low'); // svijet oko kamere učita se tek pri crtanju, a bot ne crta
      if (++brojac % 240 === 0) await cekaj();
    }
  };
  bot.tik = tik;

  // sve poruke koje igrač vidi
  const stariToast = B.ui.toast.bind(B.ui);
  B.ui.toast = (o) => {
    bot.log.push(`${g() ? g().time.toFixed(0) : 0}s ${o.icon || ''} ${o.title}: ${o.text || ''}`);
    mobitel?.dodaj(o, g() ? g().time * 1000 : 0);
    return stariToast(o);
  };
  // Isti red kakav bi imao položen mobitel (jedna poruka odjednom), ali po satu igre: što dijete ne bi vidjelo?
  let mobitel = null;
  import('/js/obavijesti.js').then(({ RedObavijesti }) => {
    const vidio = new Map(); // element → kad je izašao, koliko se vidio
    mobitel = new RedObavijesti({
      pokazi: (o) => { const el = { o, s: 0 }; vidio.set(el, o); return el; },
      ukloni: (el) => { vidio.delete(el); if (el.s < 1500 && el.o.kind === 'quest') rec('obavijest', `vidjela se samo ${(el.s / 1000).toFixed(1)} s: ${el.o.title}`); },
      najvise: () => 1,
      skriveno: () => B.ui.dialogueOpen,
    });
    const dodaj = mobitel.dodaj.bind(mobitel);
    mobitel.dodaj = (o, sad) => {
      const prije = mobitel.red.map((r) => r.o);
      dodaj(o, sad);
      const sada = new Set([...mobitel.red, ...mobitel.vidljive].map((r) => r.o));
      for (const x of prije) if (!sada.has(x) && !(o.tema && x.tema === o.tema)) rec('obavijest', `ispala iz reda: ${x.title}`, { tekst2: x.kind || 'obična' });
    };
    bot.mobitel = { otkucaj(dt) { if (!B.ui.dialogueOpen) for (const el of vidio.keys()) el.s += dt; mobitel.otkucaj(g().time * 1000); } };
  });

  const stani = () => { for (const k of ['KeyW', 'ShiftLeft', 'Space']) g().keys.delete(k); };

  /** Trči do točke. Vraća { ok, s (sekunde igre), d }. */
  bot.idi = async (cilj, { r = 1.6, max = 240, dok = null, trk = true } = {}) => {
    const G = g();
    if (B.ui.modalOpen) B.ui.closeAllModals(); // igrač zatvori prozor prije nego krene
    const od = G.time;
    let put = null; let putAt = -9; let zadnji = { x: G.pos.x, z: G.pos.z, t: G.time }; let zapeo = 0; let bezPuta = 0;
    const reg = G.region;
    let sX = 0; let sOd = 0; let odmor = false;
    while (G.time - od < max) {
      if (dok?.()) { stani(); return { ok: true, s: G.time - od }; }
      if (G.region !== reg) { stani(); return { ok: true, s: G.time - od, regija: true }; }
      if (G.traveling) { stani(); await cekaj(100); await tik(2); continue; } // putovanje ide pravim tempom
      if (B.ui.dialogueOpen) { stani(); return { ok: false, razgovor: true, s: G.time - od }; }
      const c = typeof cilj === 'function' ? cilj() : cilj;
      if (!c) { stani(); return { ok: false, s: G.time - od }; }
      const d = Math.hypot(c.x - G.pos.x, c.z - G.pos.z);
      if (d < r) { stani(); await tik(3); return { ok: true, s: G.time - od, d }; }
      if (G.time - putAt > 1.2) {
        putAt = G.time;
        const nav = G.navFor(G.world);
        put = nav ? nav.findPath(G.pos.x, G.pos.z, c.x, c.z, G.vlak?.naPutu()) : null;
        if (nav && !put) bezPuta++;
      }
      let t = c;
      if (put?.length) {
        while (put.length > 1 && Math.hypot(put[0][0] - G.pos.x, put[0][1] - G.pos.z) < 0.7) put.shift();
        t = { x: put[0][0], z: put[0][1] };
      }
      let kut = Math.atan2(-(t.x - G.pos.x), -(t.z - G.pos.z));
      if (G.time < sOd) kut += sX;
      G.yaw = kut;
      G.keys.add('KeyW');
      // umoran pas hoda dok se malo ne odmori (kao igrač koji gleda ⚡)
      const en = G.izdrzljivost;
      if (en?.umoran && !odmor) { odmor = true; bot.umor = (bot.umor || 0) + 1; }
      if (odmor && en.dio > 0.5) odmor = false;
      if (trk && !odmor && d > 1.2) G.keys.add('ShiftLeft'); else G.keys.delete('ShiftLeft');
      await tik(1);
      if (G.time - zadnji.t > 0.7) {
        const pom = Math.hypot(G.pos.x - zadnji.x, G.pos.z - zadnji.z);
        if (pom < 0.5) {
          zapeo++;
          // kao dijete: prvo skoči, pa probaj sa strane
          G.keys.add('Space'); G.jumpQueued = G.time; await tik(8); G.keys.delete('Space');
          if (zapeo % 2 === 0) { sX = (zapeo % 4 ? 1 : -1) * 1.2; sOd = G.time + 0.6; }
          putAt = -9;
          if (zapeo === 6) rec('zapeo', `pas zapinje na putu do ${c.label || ''} (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`, { prozor: [...document.querySelectorAll('.modal:not(.hidden)')].map((m) => m.id).join() || (B.ui.modalOpen ? 'neki' : ''), y: +G.pos.y.toFixed(2), umor: !!en?.umoran });
          if (zapeo > 25) break;
        }
        zadnji = { x: G.pos.x, z: G.pos.z, t: G.time };
      }
    }
    stani();
    const c = typeof cilj === 'function' ? cilj() : cilj;
    return { ok: false, s: G.time - od, bezPuta, d: c ? Math.hypot(c.x - G.pos.x, c.z - G.pos.z) : null };
  };

  /** Pročita razgovor i bira: točan odgovor, prvu odluku ili glavni gumb. */
  bot.razgovor = async (biraj = null) => {
    const tekst = [];
    for (let k = 0; k < 40 && B.ui.dialogueOpen; k++) {
      const d = B.ui.dlg;
      if (!tekst.includes(d.lines.join(' | '))) tekst.push(d.lines.join(' | '));
      while (B.ui.dlg === d && !d.optionsShown && B.ui.dialogueOpen) {
        B.ui.advanceDialogue();
        if (!d.options.length && d.index >= d.lines.length - 1 && !B.ui.typing) { B.ui.advanceDialogue(); break; }
      }
      if (B.ui.dlg !== d) continue;
      if (!d.options.length) { B.ui.closeDialogue(); continue; }
      const i = biraj ? biraj(d) : -1;
      B.ui.chooseOption(i >= 0 ? i : 'primary');
      await tik(1);
      if (B.ui.dlg === d) { rec('razgovor', `odgovor ne zatvara razgovor: ${d.lines[0]}`); B.ui.closeDialogue(); }
    }
    return tekst;
  };

  const korakOd = (q) => { const st = g().progress.quests[q.id]; return st?.status === 'active' ? q.steps[st.step] : null; };
  bot.birajZa = (q) => (d) => {
    const s = korakOd(q);
    if (s?.type === 'izbor') {
      const i = s.opcije.findIndex((o) => o.tocno);
      const lab = s.opcije[i >= 0 ? i : 0].label;
      const nadi = d.options.findIndex((o) => o.label === lab);
      if (nadi >= 0) return nadi;
    }
    if (s?.type === 'riddle') {
      const r = s.riddles.find((x) => x.q === d.lines[d.lines.length - 1] || B.ui.rod(x.q) === d.lines[d.lines.length - 1]);
      if (r) return d.options.findIndex((o) => o.label === r.options[r.answer]);
    }
    return -1;
  };

  /** Pritisni E i provjeri da radi ono što korak traži. */
  bot.e = async (ocekuj = null) => {
    const G = g();
    let l = G.interactionCandidates();
    // otimač se nudi za užinu: počasti ga pa nastavi
    if (l.length && /^podijeli/.test(l[0].prompt) && !ocekuj?.test(l[0].prompt)) { G.interact(); await tik(10); l = G.interactionCandidates(); }
    if (!l.length) return false;
    if (ocekuj && !ocekuj.test(l[0].prompt)) {
      const i = l.findIndex((x) => ocekuj.test(x.prompt));
      if (i > 0) return { krivo: l[0].prompt };
      return false;
    }
    G.interact();
    await tik(2);
    return true;
  };

  /** Nauči vještinu ako ima bodova (kad quest to traži, npr. jači lavež). */
  bot.vjestina = (id) => { const G = g(); G.ui.closeAllModals(); return G.stablo?.nauci?.(id); };

  const PRIJEVOZ = { poloj: [['brod', 'kapetan']], vinogorje: [['brod', 'duro']], dilj: [['vinogorje', 'dilj_sanja_vino']], papuk: [['dilj', 'papuk_lana_dilj']], divljina: [['brod', 'dv_tin_brod']], sklonista: [['brod', 'sk_nika_brod']], gajna: [['poloj', 'gj_blaz_poloj']], basne: [['brod', 'bs_tena_brod']], ramarin: [['poloj', 'dado']] };

  /** Put u drugi kraj: karta ako je otvorena, inače prijevoznik. */
  bot.kraj = async (reg, blizu = null) => {
    const G = g();
    if (G.region === reg && !blizu) return true;
    if (G.regionUnlocked(reg)) {
      const t = G.fastTravelPoints().filter((p) => p.region === reg && p.unlocked);
      if (t.length) {
        if (blizu) t.sort((a, b) => Math.hypot(a.x - blizu.x, a.z - blizu.z) - Math.hypot(b.x - blizu.x, b.z - blizu.z));
        if (G.region === reg && Math.hypot(t[0].x - blizu.x, t[0].z - blizu.z) > Math.hypot(G.pos.x - blizu.x, G.pos.z - blizu.z) - 40) return true;
        await tik(400);
        const why = G.canFastTravel();
        if (why) rec('karta', why);
        G.fastTravel(t[0].id);
        for (let i = 0; i < 60 && (i < 3 || G.traveling); i++) { await cekaj(100); await tik(2); }
        await tik(20);
        if (G.region === reg) return true;
      }
    }
    for (const [iz, npc] of PRIJEVOZ[reg] || []) {
      if (G.region !== iz && !(await bot.kraj(iz))) continue;
      const n = B.NPCS.find((x) => x.id === npc);
      await bot.idi(n, { r: 1.9 });
      if ((await bot.e(new RegExp(n.name))) !== true) { rec('prijevoz', `ne mogu razgovarati: ${n.name}`); return false; }
      await bot.razgovor((d) => d.options.findIndex((o) => /[⛵🚜🏍⛴🥾❄🛷⛰🚌]/u.test(o.label)));
      for (let i = 0; i < 40 && (i < 3 || G.traveling); i++) { await cekaj(100); await tik(2); }
      await tik(20);
      if (G.region === reg) return true;
    }
    rec('put', `ne mogu doći u ${reg}`);
    return false;
  };

  bot.lik = async (id, q) => {
    const G = g();
    const n = B.NPCS.find((x) => x.id === id);
    const reg = n.region || 'brod';
    if (G.region !== reg || Math.hypot(n.x - G.pos.x, n.z - G.pos.z) > 90) if (!(await bot.kraj(reg, n))) return false;
    const r = await bot.idi(n, { r: 1.8 });
    if (!r.ok) { rec('nedostupan', `ne stignem do lika ${n.name}: ostalo ${r.d?.toFixed(1)} m`, r); return false; }
    let e = await bot.e(new RegExp(n.name.replace(/[()]/g, '.')));
    if (e?.krivo) {
      rec('krivi E', `kod lika ${n.name} E radi nešto drugo: ${e.krivo}`);
      await bot.idi(n, { r: 0.9, max: 4 });
      e = await bot.e(new RegExp(n.name));
    }
    if (e !== true) { rec('E ne radi', `kod lika ${n.name}: ${JSON.stringify(g().interactionCandidates().map((x) => x.prompt))}`); return false; }
    if (q) await bot.kadar(`${q.id}-${g().progress.quests[q.id]?.step ?? 'novi'}-${id}`);
    const t = await bot.razgovor(q ? bot.birajZa(q) : null);
    return t;
  };

  bot.njusi = async () => { g().doSniff(); await tik(6); };

  /** Dodatni koraci (flag i slično) za koje quest treba posebnu radnju: bot.posebno[quest:flag] */
  bot.posebno = {};

  bot.napraviKorak = async (q) => {
    const G = g();
    const st = G.progress.quests[q.id];
    const s = q.steps[st.step];
    const i0 = st.step;
    const gotov = () => st.status !== 'active' || st.step !== i0;
    G.selectQuest(q.id, true);
    const cilj = () => G.questTarget(q, false);
    if (B.ui.dialogueOpen) { // razgovor koji je igra sama otvorila
      rec('razgovor', `otvorio se sam: ${B.ui.dlg?.npc?.name}: ${B.ui.dlg?.lines?.[0]}`, { info: true });
      await bot.razgovor(bot.birajZa(q));
      if (gotov()) return true;
    }
    const p = bot.posebno[`${q.id}:${s.flag || st.step}`] || bot.posebno[s.flag];
    if (p) { await p(q, s, gotov); return gotov(); }
    const t0 = cilj();
    if (!t0) { rec('bez cilja', `korak „${s.title}” nema strelicu`); return false; }
    if (G.region !== t0.region || Math.hypot(t0.x - G.pos.x, t0.z - G.pos.z) > 120) if (!(await bot.kraj(t0.region, t0))) return false;
    for (let k = 0; k < 40 && !gotov(); k++) {
      if (s.type === 'talk' || s.type === 'izbor' || s.type === 'riddle' || s.type === 'talkMany' || s.type === 'donesi') {
        let id = s.npc || q.giver;
        if (s.type === 'talkMany') id = s.targets.map((x) => B.NPCS.find((n) => n.id === x)).filter((n) => !(st.talked || []).includes(n.id)).sort((a, b) => (a.region === G.region ? 0 : 1) - (b.region === G.region ? 0 : 1) || Math.hypot(a.x - G.pos.x, a.z - G.pos.z) - Math.hypot(b.x - G.pos.x, b.z - G.pos.z))[0].id;
        if (s.type === 'donesi') { const f = G.koraci.fali(s); if (f.length) { if (!(await (f[0].kind === 'dv' ? bot.skupi(q, s) : bot.kupi(s, f)))) return false; continue; } }
        if (!(await bot.lik(id, q))) return false;
        if (k > 6) { rec('petlja', `razgovor ne pomiče korak „${s.title}”`); return false; }
      } else if (s.type === 'spots' || s.type === 'dig' || s.type === 'hiddenSpots') {
        const c = s.ordered ? (() => { const a = st.collected?.[i0] || []; const gr = (s.orderGroups || s.spots.map((_, i) => [i])).find((x) => x.some((i) => !a[i])); return s.spots[gr.find((i) => !a[i])]; })() : cilj();
        if (window.__slikaj) { // slika malo prije mjesta, da pas ne zakloni predmet
          await bot.idi({ x: c.x, z: c.z, label: c.label }, { r: 2.6 });
          if (s.type === 'hiddenSpots') await bot.njusi();
          await bot.kadar(`${q.id}-${i0}-prilaz-${c.label}`);
        }
        const r = await bot.idi({ x: c.x, z: c.z, label: c.label }, { r: 1.3 });
        if (!r.ok) { rec('nedostupno', `ne stignem do „${c.label}” (${c.x}, ${c.z}), ostalo ${r.d?.toFixed(1)} m`, r); return false; }
        if (s.type === 'hiddenSpots') await bot.njusi();
        await bot.kadar(`${q.id}-${i0}-${c.label}`);
        const e = await bot.e(/pretraži|iskopaj/);
        if (e?.krivo) {
          rec('krivi E', `kod „${c.label}” E radi nešto drugo: ${e.krivo}`);
          await bot.idi({ x: c.x, z: c.z }, { r: 0.3, max: 4 });
          if ((await bot.e(/pretraži|iskopaj/)) !== true) return false;
        } else if (!e) { rec('E ne radi', `kod „${c.label}” (${c.x}, ${c.z}): ${JSON.stringify(G.interactionCandidates().map((x) => x.prompt))}`); return false; }
        await tik(20);
        if (B.ui.dialogueOpen) await bot.razgovor();
      } else if (s.type === 'trail' || s.type === 'reach') {
        const r = await bot.idi(s.type === 'reach' ? () => G.questTarget(q) : cilj, { r: 0.4, dok: gotov, max: 120 });
        if (!r.ok && !gotov()) { rec('nedostupno', `ne stignem do „${s.label || s.title}”, ostalo ${r.d?.toFixed(1)} m`, r); return false; }
        await tik(10);
      } else if (s.type === 'bark') {
        const r = await bot.idi(cilj, { r: 3.5, dok: gotov });
        if (!r.ok) { rec('nedostupno', `ne stignem do „${s.label}”`, r); return false; }
        await bot.kadar(`${q.id}-${i0}-lavez`);
        const prije = (st.collected?.[i0] || []).filter(Boolean).length;
        G.bark(); await tik(15);
        if (!gotov() && (st.collected?.[i0] || []).filter(Boolean).length === prije) { rec('lavež', `lavež ne tjera „${s.label || 'sjenu'}” s 3,5 m`); if (k > 5) return false; await bot.idi(cilj, { r: 1, max: 5 }); G.bark(); await tik(15); }
      } else if (s.type === 'zvijezda') {
        if (!(await bot.zvijezda(q, s, gotov))) return false;
      } else if (s.type === 'dostava') {
        await bot.idi(s.od, { r: 1.6 });
        await bot.kadar(`${q.id}-${i0}-paket`);
        const e = await bot.e(/uzmi · /);
        if (e !== true) { rec('E ne radi', `ne mogu uzeti paket: ${JSON.stringify(e)}`); return false; }
        const r = await bot.idi(s.do, { r: 0.3, dok: () => gotov() || !G.koraci.nosi, max: 90 });
        rec('dostava', `${gotov() ? 'stiglo' : 'NIJE stiglo'}: ${r.s.toFixed(1)} s od ${s.vrijeme} s`, { info: true });
        if (!gotov() && k > 2) return false;
      } else if (s.type === 'flag') {
        const t = cilj();
        const r = await bot.idi(t, { r: 1.4, dok: gotov });
        if (gotov()) break;
        if (!r.ok) { rec('nedostupno', `ne stignem do „${s.title}”`, r); return false; }
        const dalje = cilj();
        if (dalje && t && Math.hypot(dalje.x - t.x, dalje.z - t.z) > 5 && k < 12) continue; // strelica već vodi na iduće mjesto
        const l = G.interactionCandidates();
        if (window.__preskoci && (!l.length || k > 1)) {
          // sama igra se ne igra: provjeri se put do nje, uputa i ostatak questa
          rec('preskočeno', `igra „${s.title}” (${s.flag}); do mjesta se dolazi`, { info: true });
          G.setFlag(s.flag); G.checkFlagSteps(); await tik(5);
          continue;
        }
        if (!l.length || k > 3) { rec('flag', `na cilju koraka „${s.title}” ne znam dalje: ${JSON.stringify(l.map((x) => x.prompt))}`); return false; }
        G.interact(); await tik(5);
        await bot.razgovor((d) => d.options.findIndex((o) => /plovi|kreni|uđi|vozi|siđi/i.test(o.label)));
        for (let i = 0; i < 40 && (i < 3 || G.traveling); i++) { await cekaj(100); await tik(2); }
        await tik(20);
      } else { rec('nepodržano', `vrsta koraka ${s.type}: ${s.title}`); return false; }
    }
    return gotov();
  };

  bot.kupi = async (s, f) => {
    const G = g();
    if (f[0].kind !== 'roba' && !s.izvor) { rec('kupnja', `ne znam nabaviti ${f[0].id}`); return false; }
    if (!(await bot.lik(s.izvor))) return false;
    await tik(5);
    const pr = [...document.querySelectorAll('#trzModal button, .trz button, [data-kupi]')].map((b) => b.outerHTML.slice(0, 200));
    if (!bot.kupnja) { rec('kupnja', 'prozor', { pr: pr.slice(0, 20) }); return false; }
    return bot.kupnja(s, f);
  };

  /** Slika onoga što igrač vidi na mjestu (kad je zadano SLIKE=mapa). */
  bot.kadar = async (ime) => {
    if (!window.__slikaj) return;
    const G = g();
    await tik(25);
    B.crtaj();
    await window.__slikaj(ime, B.renderer.domElement.toDataURL('image/jpeg', 0.8));
  };

  bot.quest_ = async (id) => {
    const G = g();
    const q = B.QUESTS.find((x) => x.id === id);
    bot.quest = id; bot.korak = null;
    const t0 = G.time;
    const st = () => G.progress.quests[id];
    if (st()?.status === 'done') return { id, ok: true, vec: true };
    if (!st() && bot.ulaz && (await bot.ulaz(q))) { /* quest počne ulaskom, bez razgovora */ }
    if (!st()) {
      if (!(await bot.lik(q.giver, q))) return { id, ok: false, gdje: 'davatelj' };
      if (!st()) {
        const t = await bot.lik(q.giver, q);
        if (!st()) { rec('ne prihvaća', `${q.giver} ne nudi quest`, { tekst: t }); return { id, ok: false, gdje: 'prihvat' }; }
      }
    }
    const koraci = [];
    bot.umor = 0;
    while (st().status === 'active') {
      const i = st().step;
      bot.korak = i;
      const a = G.time;
      let ok = false;
      try { ok = await bot.napraviKorak(q); } catch (e) { rec('greška', String(e.stack || e)); }
      stani();
      koraci.push(`${i}:${q.steps[i].type} ${(G.time - a).toFixed(0)}s`);
      if (!ok) return { id, ok: false, gdje: i, koraci };
    }
    await tik(30);
    if (B.ui.dialogueOpen) await bot.razgovor();
    bot.quest = null; bot.korak = null;
    return { id, ok: true, s: Math.round(G.time - t0), lvl: G.levelInfo.level, kosti: G.progress.bones, umor: bot.umor, koraci };
  };
})();
