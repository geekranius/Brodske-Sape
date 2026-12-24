// Dodatak botu: pohodi čopora. Dva preglednika igraju zajedno (zajedno.mjs), svaki vidi samo
// ono što vidi i igrač: stanje zagonetke od domaćina i drugog psa. Igra se u stvarnom vremenu,
// jer zagonetke vodi server.
(() => {
  const bot = window.__bot;
  const g = () => window.__brod.game;
  const H = () => g().pohod;
  const cekaj = (ms) => new Promise((r) => setTimeout(r, ms));
  let L_ = null;
  const pusti = () => { for (const k of ['KeyW', 'ShiftLeft', 'Space']) g().keys.delete(k); };

  /** Otkucaj u stvarnom vremenu. */
  let zad = 0;
  const tik = async () => {
    await cekaj(25);
    const n = performance.now();
    let dt = Math.min(0.25, (n - (zad || n - 25)) / 1000);
    zad = n;
    for (; dt > 0; dt -= 1 / 30) g().update(Math.min(dt, 1 / 30), g().time);
  };
  bot.uzivo = async (dok, max = 60) => { const od = performance.now(); while (!dok() && performance.now() - od < max * 1000) await tik(); return !!dok(); };

  const kreni = (x, z, r = 0.5, trk = true) => {
    const G = g();
    const d = Math.hypot(x - G.pos.x, z - G.pos.z);
    if (d < r) { pusti(); return true; }
    G.yaw = Math.atan2(-(x - G.pos.x), -(z - G.pos.z));
    G.keys.add('KeyW');
    if (trk && d > 1.5) G.keys.add('ShiftLeft'); else G.keys.delete('ShiftLeft');
    return false;
  };
  const u = (soba, x, z, r, trk) => { const q = L_.globalno(soba, x, z); return kreni(q.x, q.z, r, trk); };

  /** Jedan otkucaj odluke: kamo sada. ja = redni broj u ekipi (0–5). */
  const misli = (m) => {
    const G = g(); const P = H(); const L = P.L; const st = P.st;
    const soba = L.sobe[st.i];
    const moja = L_.sobaNa(L, G.pos.x, G.pos.z);
    const ja = P.moja.clanovi.findIndex((c) => c.id === G.selfId);
    const p = L_.lokalno(soba, G.pos.x, G.pos.z);
    const s = st.s;
    const now = P.sada();
    const n = P.moja.clanovi.length;
    const redom = P.moja.clanovi.map((c) => P.psi().find((q) => q.id === c.id)).map((q) => q && L_.lokalno(soba, q.x, q.z));
    const svi = (f) => redom.every((q, i) => i === ja || (q && f(q, i))); // vrijedi li za sve ostale pse
    const uzZvono = (zv, a) => svi((q, i) => Math.hypot(q.x - zv[a[i]].x, q.z - zv[a[i]].z) < 2.6);
    const red = (ja - (n - 1) / 2) * Math.min(2, 5 / n); // mjesto u redu, da psi ne stoje jedan u drugome
    const laj = (raz = 900) => { if (now - (m.lav || 0) > raz) { m.lav = now; G.bark(); } };
    // put do sobe u kojoj je zagonetka
    if (moja !== soba || p.z > soba.s - 1) {
      if (moja && moja.i < st.i) {
        const h = L.hodnici[moja.i];
        const q = L_.lokalno(moja, G.pos.x, G.pos.z);
        const c = L_.lokalno(moja, h.a.x, h.a.z);
        // iz sobe s ponorom prvo prijeđi na drugu stranu (oboje su već preko)
        const uz = Math.abs(q.x - c.x) < 1.2 || Math.abs(q.z - c.z) < 1.2;
        const blizu = Math.hypot(q.x - c.x, q.z - c.z) < 3;
        const k = { x: c.x * 0.8, z: c.z * 0.8 };
        if (!blizu && !uz && Math.hypot(q.x - k.x, q.z - k.z) > 1) return u(moja, k.x, k.z, 0.5);
        return kreni(h.b.x, h.b.z, 0.3);
      }
      return u(soba, 0, soba.s - 2.5, 0.8);
    }
    const D = soba.m;
    const preko = (rub, otvoreno) => {
      // prva k psa drže s bliže strane, ostali prijeđu, sljedeća k drže s daleke, pa prelaze i prvi
      const k = n >= 4 ? 2 : 1;
      const presli = redom.every((q, i) => i < k || (q && q.z < -rub));
      if (ja < k && !presli) return u(soba, D.blizu[ja].x, D.blizu[ja].z, 0.4);
      if (p.z > -rub - 0.5) {
        if (otvoreno()) return m.prelaz(p);
        return u(soba, m.vrata + red * 0.4, rub + 1.6, 0.5);
      }
      if (ja >= k && ja < 2 * k && !redom.every((q) => q && q.z < -rub)) return u(soba, D.daleko[ja - k].x, D.daleko[ja - k].z, 0.4);
      return u(soba, red, -rub - 3, 1);
    };
    // goni najbližeg otimača i laje kad je u dometu
    const goni = (l, hrpa) => {
      const c = l.filter((q) => !q.b && now > q.od).map((q) => L_.otimacPoz(q, hrpa, now)).sort((a, b) => b.t - a.t);
      const o = c[ja % Math.max(1, c.length)];
      if (!o) return u(soba, hrpa.x + red, hrpa.z + 1.6, 0.6);
      if (Math.hypot(o.x - p.x, o.z - p.z) < L_.LAV_DOMET - 1) laj(700);
      return u(soba, o.x, o.z, 1);
    };
    // sam: stane na ploču, pa trči preko dok je otvoreno
    const sam = () => {
      if (s.p?.[0]) m.trci = true; else if (!s.o) m.trci = false;
      if (p.z < -5.3) return u(soba, p.x, -8, 0.5);
      if (p.z < 5.3 || m.trci) return m.prelaz(p);
      return u(soba, D.blizu[0].x, D.blizu[0].z, 0.4);
    };
    switch (soba.tip) {
      case 'otimaci': return goni(s.l, D.hrpa);
      case 'pamti': {
        const niz = D.slijed[s.k].slice(0, D.dulj[s.k]);
        const q = D.kamenje[niz[s.n]];
        return ja || !s.od || now < s.od + niz.length * L_.NOTA_MS || !q ? u(soba, red, 0, 0.6) : u(soba, q.x, q.z, 0.3);
      }
      case 'svjetiljke': {
        const i = s.l ? L_.rijesiLampe(s.l)[0] : null;
        const g0 = s.g[G.selfId];
        if (ja || i == null || (g0?.i === i && g0.ok)) return u(soba, red, 0, 0.8);
        return u(soba, D.lampe[i].x, D.lampe[i].z, 0.3);
      }
      case 'kljucevi': { const jos = D.kljucevi.filter((_, i) => !s.n.includes(i)); const q = jos[ja % Math.max(1, jos.length)]; return q ? u(soba, q.x, q.z, 0.5) : pusti(); }
      case 'skokovi': {
        const put = [{ x: D.kam[0].x, z: 7.6 }, ...D.kam, { x: D.kam[3].x, z: -8.4 }];
        if (p.z > 6.6 && G.grounded) m.kam = m.kam === 1 && Math.abs(p.x - put[0].x) < 0.3 ? 1 : 0;
        else if (G.grounded) { const i = put.findIndex((q, k) => k && Math.hypot(q.x - p.x, q.z - p.z) < 0.9); if (i > 0) m.kam = i + 1; }
        const c = put[m.kam || 0];
        if (!c) return u(soba, red, -9, 1);
        if (!m.kam) { if (u(soba, c.x, c.z, 0.25, false)) m.kam = 1; return; }
        // s ruba skoči; trči samo u zraku i u zaletu
        const od = put[m.kam - 1];
        const rub = m.kam === 1 ? p.z < 7 : Math.hypot(p.x - od.x, p.z - od.z) > L_.KAMEN_POLA - 0.55;
        if (rub && G.grounded) { G.jumpQueued = G.time; G.keys.add('Space'); m.skok = (m.skok || 0) + 1; }
        return u(soba, c.x, c.z, 0.2, true);
      }
      case 'odmor': {
        const iz = L_.izlazSobe(soba);
        const otv = P.otvorene;
        const E = (rx) => { const c = G.interactionCandidates()[0]; if (c && rx.test(c.prompt)) { G.interact(); return true; } return false; };
        if (!otv.has(`${st.i}`)) { if (u(soba, D.skrinja.x - Math.sign(D.skrinja.x) * 1.5, D.skrinja.z, 0.6)) E(/škrinj/); return; }
        if (!s.ok && !s.b[G.selfId]) { if (u(soba, D.provjera.x, D.provjera.z, 0.6)) { m.e = (m.e || 0) + 1; if (m.e % 40 === 1) E(/šansa/); } return; }
        if (s.ok && !otv.has(`${st.i}+`)) { if (u(soba, D.dodatna.x - Math.sign(D.dodatna.x) * 1.5, D.dodatna.z, 0.6)) E(/dodatnu/); return; }
        return u(soba, iz.x * 0.93, iz.z * 0.93 + 0, 0.8);
      }
      case 'start': return u(soba, red * 2, 0, 1);
      case 'ploce': { const q = D.krugovi[s.k][ja]; return u(soba, q.x, q.z, 0.4); }
      case 'zvona': {
        const a = D.krugovi[s.k]; const q = D.zvona[a[ja]];
        if (u(soba, q.x, q.z, 1.6) && uzZvono(D.zvona, a)) laj();
        return;
      }
      case 'lanac': { const c = D.ciljevi[s.k]; const t = (ja + 1) / (n + 1); return u(soba, D.izvor.x + (c.x - D.izvor.x) * t, D.izvor.z + (c.z - D.izvor.z) * t, 0.35); }
      case 'most':
        if (n === 1) { m.prelaz = (q) => (Math.abs(q.x - D.most.x) > 0.6 && q.z > 5.3 ? u(soba, D.most.x, 6.6, 0.4) : u(soba, D.most.x, -7, 0.4)); return sam(); }
        m.vrata = D.most.x;
        m.prelaz = (q) => (q.z > 6.3 && Math.abs(q.x - D.most.x) > 0.6 ? u(soba, D.most.x, 6.8, 0.4) : s.o || q.z < 5 ? u(soba, D.most.x, -7, 0.4) : u(soba, D.most.x, 6.2, 0.4));
        return preko(5.3, () => s.o);
      case 'straza':
        m.vrata = 0;
        m.prelaz = (q) => {
          // stani metar i pol prije valjka dok ne prođe
          const v = D.valjci.filter((x) => x.z < q.z).sort((a, b) => b.z - a.z)[0];
          if (!s.o && q.z > 0 && q.z < 1.4) return pusti();
          if (v && q.z - v.z < 3.2 && q.z - v.z > 1.4) {
            for (let k = 0; k <= 10; k++) if (Math.abs(L_.valjakX(v, now + k * 80) - q.x) < 1.9) return u(soba, q.x, v.z + 2, 0.3);
          }
          return u(soba, 0 + (Math.abs(q.x) > 2 ? 0 : q.x), q.z - 3, 0.2);
        };
        if (n === 1) return sam();
        return preko(5.3, () => s.o);
      case 'staza': {
        const put = D.put.map(([c, r]) => L_.plocicaNa(c, r));
        const slijedi = () => {
          if (p.z > 6.6) { m.pl = 0; if (Math.abs(p.x - put[0].x) > 0.4) return u(soba, put[0].x, 7.4, 0.3); }
          m.pl ??= 0;
          while (m.pl < put.length && Math.hypot(put[m.pl].x - p.x, put[m.pl].z - p.z) < 0.6) m.pl++;
          if (m.pl < put.length) return u(soba, put[m.pl].x, put[m.pl].z, 0.3, false);
          return u(soba, put.at(-1).x, -8, 0.3, false);
        };
        if (n === 1 && s.v) m.vidio = true;
        if (ja === 0 && !s.f && !m.vidio) { if (u(soba, D.blizu.x, D.blizu.z, 0.4)) laj(1500); return; }
        if (p.z > -6.9) return slijedi();
        if (!s.f) return u(soba, D.daleko.x, D.daleko.z, 0.4);
        return u(soba, red, -9, 1);
      }
      case 'oko': {
        if (n === 1 && s.vd) m.gazi = true;
        if (ja === 0 && !(n === 1 && s.vd)) return u(soba, D.oko.x, D.oko.z, 0.4);
        if (ja > 1) return u(soba, -Math.sign(D.oko.x) * (6 + ja), 8, 0.6); // jedan gazi, ostali se maknu s ploča
        const q = D.ploce[D.slijed[s.k][s.n]];
        return q ? u(soba, q.x, q.z, 0.3) : pusti();
      }
      case 'teret': {
        if (ja > 2) return u(soba, D.x + red, 9.5, 0.6);
        const x = D.x + (Math.min(n, 3) === 3 ? (ja - 1) * 1.3 : ja ? 0.8 : -0.8);
        const z = s.z + D.pola + 0.9;
        if (Math.abs(p.x - x) > 0.4 || p.z < z - 0.4) return u(soba, x, z + 0.3, 0.2, false);
        return u(soba, x, p.z - 3, 0.2, false);
      }
      case 'ples': { const i = s.m?.[G.selfId]; return i == null ? pusti() : u(soba, D.ploce[i].x, D.ploce[i].z, 0.4); }
      case 'cuvar': {
        const e = s.e;
        if (!e) return u(soba, red * 3, 5, 1);
        // nespretan pas (NESPRETAN=0.3): dio igara čuvara odstoji, da se vidi što donose srca i oprost
        if (m.igra !== e.od) { m.igra = e.od; m.stoji = Math.random() < (bot.nespretan || 0); }
        if (m.stoji) return pusti();
        if (e.v === 'lopovi') return goni(e.l, L_.HRPA_BOS);
        if (e.v === 'stit') { const jos = e.a.filter((q) => q.h < 1); const q = jos[ja % Math.max(1, jos.length)]; return q ? u(soba, q.x, q.z, 0.5) : pusti(); }
        if (e.v === 'krug') return u(soba, e.x + red * 0.6, e.z, 0.4);
        if (e.v === 'rasprsi') return u(soba, e.m[G.selfId].x, e.m[G.selfId].z, 0.5);
        if (e.v === 'zvona') { const q = D.zvona[e.a[ja]]; if (u(soba, q.x, q.z, 1.6) && uzZvono(D.zvona, e.a)) laj(); return; }
        if (e.v === 'val') {
          pusti();
          const d = Math.hypot(p.x - D.cuvar.x, p.z - D.cuvar.z);
          for (let k = 0; k < e.br; k++) { const r = ((now - e.od - k * e.raz) / 1000) * e.br_v; if (d - r > 0 && (d - r) / e.br_v < 0.26 && G.grounded) { G.jumpQueued = G.time; G.keys.add('Space'); } }
          return;
        }
        // kamenje: makni se iz kruga koji pada sljedeći
        const pada = e.k.filter((q) => { const t = now - e.od - q.t; return t < 150 && t > -1700 && Math.hypot(q.x - p.x, q.z - p.z) < 2.6; });
        if (!pada.length) return pusti();
        for (const r of [3, 5, 7]) for (let a = 0; a < 12; a++) {
          const q = { x: p.x + Math.cos(a / 6 * Math.PI) * r, z: p.z + Math.sin(a / 6 * Math.PI) * r };
          if (Math.abs(q.x) > 12 || q.z > 11 || q.z < -5) continue;
          if (e.k.every((k) => now - e.od - k.t > 200 || Math.hypot(k.x - q.x, k.z - q.z) > 2.7)) return u(soba, q.x, q.z, 0.3);
        }
      }
    }
  };

  /** Igraj pohod do kraja. Vraća { ok, sobe: [[tip, sekunde]], greske, zvj }. */
  bot.pohod = async (max = 1500, stani = null) => {
    L_ ??= await import('/js/pohod-logika.js');
    if (!(await bot.uzivo(() => H().uPohodu && H().st && !H().kraj, 30))) return { ok: false, gdje: 'polazak' };
    // što se događalo: koje su igre čuvara pošle krivo, koliko je puta Mudrac oprostio, koliko je bilo padova
    const bilo = { tuzan: {}, veseo: 0, iznova: 0, oprost: 0, udarci: {}, srca: 0 };
    const P0 = H();
    if (!P0.botBroji) {
      P0.botBroji = true;
      const dog = P0.dogadjaj.bind(P0); const ud = P0.g.net.send.bind(P0.g.net);
      let igra = null;
      const pr = P0.primi.bind(P0);
      P0.primi = (s) => { if (s.s?.e) igra = s.s.e.v; if (s.s?.H) bot.bilo.srca = s.s.H; return pr(s); };
      P0.dogadjaj = (f) => { const B = bot.bilo; if (f.v === 'tuzan') B.tuzan[igra] = (B.tuzan[igra] || 0) + 1; else if (f.v in B && typeof B[f.v] === 'number') B[f.v]++; return dog(f); };
      P0.g.net.send = (m) => { if (m.t === 'pohod' && m.a === 'udar') bot.bilo.udarci[m.v] = (bot.bilo.udarci[m.v] || 0) + 1; return ud(m); };
    }
    bot.bilo = bilo;
    const od = performance.now();
    const sobe = []; let i = -1; let m = {}; let sOd = od; let z = { n: 0, x: 0, z: 0, do: 0 };
    while (!H().kraj && performance.now() - od < max * 1000) {
      if (!H().uPohodu || !H().st) return { ok: false, gdje: 'izbačen', sobe };
      if (H().st.i !== i) { if (i >= 0) sobe.push([H().L.sobe[i].tip, Math.round((performance.now() - sOd) / 1000)]); i = H().st.i; sOd = performance.now(); m = {}; }
      if (performance.now() - sOd > 200000) {
        const p = L_.lokalno(H().L.sobe[i], g().pos.x, g().pos.z);
        const u_ = L_.sobaNa(H().L, g().pos.x, g().pos.z);
        const q = u_ && L_.lokalno(u_, g().pos.x, g().pos.z);
        return { ok: false, gdje: H().L.sobe[i].tip, u: u_ ? [u_.tip, +q.x.toFixed(1), +q.z.toFixed(1), u_.m] : 'hodnik', sobe, ja: [+p.x.toFixed(1), +p.z.toFixed(1)], s: H().st.s, m: H().L.sobe[i].m };
      }
      if (stani && H().L.sobe[i].tip === stani) { pusti(); return { ok: true, stao: i, sobe }; }
      misli(m);
      // zapne li na zvonu ili stupu, zaobiđe ga
      const G = g();
      if (G.keys.has('KeyW')) {
        z.t ??= G.time;
        if (G.time - z.t > 0.6) {
          if (Math.hypot(G.pos.x - z.x, G.pos.z - z.z) < 0.35 && (H().L.sobe[i].tip !== 'teret' || L_.sobaNa(H().L, G.pos.x, G.pos.z) !== H().L.sobe[i])) { z.kos = (++z.n % 4 < 2 ? 1 : -1) * 1.3; z.do = G.time + 0.7; }
          z = { ...z, t: G.time, x: G.pos.x, z: G.pos.z };
        }
        if (G.time < z.do) G.yaw += z.kos;
      } else z.t = null;
      await tik();
    }
    pusti();
    const L = H().L;
    return { ok: !!H().kraj, tema: L.tema, izazov: L.izazov, mijene: L.mijene, d: +L.P.d.toFixed(2), sobe: [...sobe, [L.sobe[i].tip, Math.round((performance.now() - sOd) / 1000)]], greske: H().st.g, zvj: H().st.kraj?.zvj, rok: L.rok / 1000, klase: H().st.kraj?.tim, bilo };
  };
})();
