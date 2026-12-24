// Bot u Sportskom svijetu i na curlingu na Papuku: na prozoru sporta odabere igru i odigra je istim
// radnjama kao igrač (tipke, gumbi, trčanje za loptom). Učita se poslije bot.js.
(() => {
  const bot = window.__bot;
  const B = window.__brod;
  const g = () => B.game;
  const cekaj = (ms) => new Promise((r) => setTimeout(r, ms));
  const klik = (sel) => {
    const b = document.querySelector(`#sportModal ${sel}`);
    if (!b || b.disabled) return false;
    b.click();
    return true;
  };

  // ------------------------------------------------------------ kako se koji sport igra
  const curling = (u) => {
    const X = u.igra;
    const I = X.igra;
    if (!X.mojRed) return;
    if (I.faza === 'cilj' && I.t > 0.8) X.skok();
    else if (I.faza === 'zalet' && I.t > 0.4 && Math.abs(X.igla) < 0.2) X.skok();
  };
  const zaLoptom = (domet, sut) => async (u, dok) => {
    const X = u.igra;
    const G = g();
    const kraj = () => dok() || G.sportovi.run !== u || u.faza === 'kraj';
    while (!kraj()) {
      if (u.faza === 'start' || !X.cilj()) { await bot.tik(3); continue; }
      const imao = X.imam;
      await bot.idi(() => X.cilj(), { r: imao ? domet : 0.4, max: 6, dok: () => kraj() || X.imam !== imao });
      if (X.imam && imao && !kraj()) await sut(X);
      await bot.tik(3);
    }
  };
  const IGRAJ = {
    curling,
    curling_papuk: curling,
    plivanje: (u) => {
      const n = u.igra.n;
      if (n.faza === 'blok' || (n.trebaOkret && !n.okrenuo && n.doZida < 1.3)) u.igra.radnja('g', true);
      else if (n.zrak < 0.3) u.igra.radnja('b', true);
      else if (n.faza === 'voda' && n.fi >= n.zeleno[0] + 0.05) u.igra.radnja('g', true);
    },
    dalj: (u, k) => {
      const n = u.igra.n;
      if (n.faza === 'zalet') {
        if (n.doCrte < n.v * 0.36 + 0.7) u.igra.radnja('g', true);
        else if (k % 4 === 0) u.igra.radnja(k % 8 ? 'l' : 'd', true);
      } else if (n.faza === 'kut' && n.kut >= 21) u.igra.radnja('g', false);
    },
  };
  const LOPTA = {
    nogomet: zaLoptom(11, async (X) => { X.radnja('sut', true); await bot.tik(17); X.radnja('sut', false); }),
    kosarka: zaLoptom(1.2, async (X) => { X.radnja('sut', true); await bot.tik(4); X.radnja('sut', false); }),
  };

  /** Prozor sporta je otvoren: odaberi postavke, pritisni Igraj i igraj do kraja ili dok nije dok(). */
  bot.sport = async (id, postavke, dok = () => false) => {
    const G = g();
    for (const [k, v] of Object.entries(postavke)) if (k !== 'po' || document.querySelector(`#sportModal [data-k="po"][data-v="${v}"]`)) if (document.querySelector(`#sportModal [data-k="${k}"]`) && !klik(`[data-k="${k}"][data-v="${v}"]`)) bot.nalaz('sport', `${id}: na prozoru nema izbora ${k} = ${v}`);
    if (!klik('[data-sp="otvori"]')) { bot.nalaz('sport', `${id}: gumb „Igraj” ne radi`); return false; }
    for (let i = 0; i < 60 && !G.sportovi.run; i++) { await cekaj(100); await bot.tik(3); }
    const u = G.sportovi.run;
    if (!u) { bot.nalaz('sport', `${id}: igra nije počela`); return false; }
    const od = G.time;
    if (LOPTA[id]) await LOPTA[id](u, dok);
    for (let k = 0; G.sportovi.run === u && G.time - od < 700; k++) {
      if (u.faza === 'igra') IGRAJ[id]?.(u, k);
      await bot.tik(1);
      if (u.zavrseno || (u.faza !== 'kraj' && k % 90 === 0)) await cekaj(5); // kraj javlja server
      if (LOPTA[id] && dok()) { G.sportovi.pitajIzlaz(); G.sportovi.pitajIzlaz(); break; }
    }
    if (G.sportovi.run === u) bot.nalaz('sport', `${id}: igra ne završava, faza ${u.faza}, ${JSON.stringify(u.igra.igra || u.igra.n || {}).slice(0, 700)}`);
    const o = G.progress.sport?.[id];
    bot.nalaz('sport', `${id}: ${(G.time - od).toFixed(0)} s, odigrano ${o?.i || 0}, pobjeda ${o?.w || 0}, zvjezdice ${o?.m || 0}`, { info: true });
    B.ui.closeAllModals();
    return true;
  };

  /** Dođi strelicom do prijave, otvori prozor i igraj; s ploče na trgu prvo odaberi sport. */
  const odigraj = (id, postavke = { nacin: 'botovi', tezina: 0, po: 1 }) => async (q, s, gotov) => {
    const G = g();
    for (let k = 0; k < 5 && !gotov(); k++) {
      const t = G.questTarget(q, false);
      if (!t) return bot.nalaz('bez cilja', `korak „${s.title}” nema strelicu`);
      if (G.region !== t.region || Math.hypot(t.x - G.pos.x, t.z - G.pos.z) > 120) if (!(await bot.kraj(t.region, t))) return;
      const r = await bot.idi(t, { r: 1.4 });
      if (!r.ok) return bot.nalaz('nedostupno', `ne stignem do „${s.title}”`, r);
      if ((await bot.e(/igraj|sport/i)) !== true) return bot.nalaz('E ne radi', `kod prijave za ${id}: ${JSON.stringify(G.interactionCandidates().map((x) => x.prompt))}`);
      if (!document.querySelector('#sportModal [data-sp="otvori"]')) klik(`[data-id="${id}"]`);
      if (document.querySelector('#sportModal [data-sp="put"]')) { // prijava je daleko od ploče
        klik('[data-sp="put"]');
        for (let i = 0; i < 40 && (i < 3 || G.traveling); i++) { await cekaj(100); await bot.tik(2); }
        G.sportovi.otvori(id);
      }
      if (!(await bot.sport(id, postavke, gotov))) return;
      await bot.tik(10);
    }
  };
  Object.assign(bot.posebno, {
    sp_curling_papuk: odigraj('curling_papuk'),
    sp_curling: odigraj('curling'),
    sp_igra: odigraj('plivanje'),
    sp_pobjeda: odigraj('plivanje'),
    sp_plivanje: odigraj('plivanje'),
    sp_dalj: odigraj('dalj'),
    sp_gol: odigraj('nogomet'),
    sp_zakucao: odigraj('kosarka', { nacin: 'sam' }),
  });
})();
