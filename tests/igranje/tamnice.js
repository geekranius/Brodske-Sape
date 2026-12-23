// Bot igra tamnice iznutra: hoda, gura, skače i laje stvarnom fizikom igre. Rješenja zagonetki
// računaju isti moduli koje koristi igra (rješavači), a sve ostalo mora odraditi pas.
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  const T = () => g().tamnice.byId[g().region];
  const meh = (vrsta, i = 0) => T().spec.mehanike.filter((q) => q.vrsta === vrsta)[i];
  const mod = {};
  bot.ucitaj = async () => {
    for (const f of ['tamnica-mehanike', 'tamnice-divljine']) mod[f] = await import(`/js/${f}.js`);
  };
  const M = new Proxy({}, { get: (_, k) => mod['tamnica-mehanike'][k] });
  const pusti = () => { for (const k of ['KeyW', 'ShiftLeft', 'Space']) g().keys.delete(k); };
  const da = (x, z) => Math.hypot(x - g().pos.x, z - g().pos.z);

  /** Put po slobodnom podu (A*), svaki put iznova jer se sanduci i vrata miču. */
  const put = (cx, cz, r, izbjegni = []) => {
    const G = g();
    const W = G.world;
    const C = 0.4;
    const y = G.pos.y;
    const kljuc = (i, j) => i * 4096 + j;
    const slob = new Map();
    const free = (i, j) => {
      const k = kljuc(i + 500, j + 500);
      if (!slob.has(k)) {
        const x = i * C; const z = j * C;
        slob.set(k, !W.isBlocked(x, z, 0.5, y) && !(W.isWater?.(x, z)) && !izbjegni.some((q) => Math.abs(q.x - x) < q.r && Math.abs(q.z - z) < q.r));
      }
      return slob.get(k);
    };
    const s = [Math.round(G.pos.x / C), Math.round(G.pos.z / C)];
    const h = (i, j) => Math.max(0, Math.hypot(i * C - cx, j * C - cz) - r);
    const red = [{ i: s[0], j: s[1], f: h(...s), c: 0, p: null }];
    const naj = new Map([[kljuc(s[0] + 500, s[1] + 500), 0]]);
    for (let n = 0; red.length && n < 30000; n++) {
      let b = 0;
      for (let k = 1; k < red.length; k++) if (red[k].f < red[b].f) b = k;
      const a = red.splice(b, 1)[0];
      if (h(a.i, a.j) <= 0.01) { const out = []; for (let q = a; q.p; q = q.p) out.unshift([q.i * C, q.j * C]); return out; }
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const i = a.i + di; const j = a.j + dj;
        if (!free(i, j) || (di && dj && (!free(a.i + di, a.j) || !free(a.i, a.j + dj)))) continue;
        const c = a.c + Math.hypot(di, dj) * C;
        const k = kljuc(i + 500, j + 500);
        if (c >= (naj.get(k) ?? 1e9)) continue;
        naj.set(k, c);
        red.push({ i, j, c, f: c + h(i, j), p: a });
      }
    }
    return null;
  };
  const prema = (x, z, trk) => {
    const G = g();
    G.yaw = Math.atan2(-(x - G.pos.x), -(z - G.pos.z));
    G.keys.add('KeyW');
    if (trk) G.keys.add('ShiftLeft'); else G.keys.delete('ShiftLeft');
  };

  /** Dođi do (x, z) obilazeći prepreke. smije(t): smije li se sad micati. Vraća 'da', 'vracen' ili 'ne'. */
  const idi = bot.unutra = async (x, z, { r = 0.4, trk = true, max = 60, smije = null, ravno = false, izbjegni, dok = null } = {}) => {
    const G = g();
    if (B.ui.dialogueOpen) await bot.razgovor();
    if (B.ui.modalOpen) B.ui.closeAllModals();
    const reg = G.region;
    const od = G.time;
    let p = null; let pAt = -9; let zad = { x: G.pos.x, z: G.pos.z, t: G.time };
    while (G.time - od < max) {
      if (T()?.povratak) { pusti(); await bot.tik(25); return 'vracen'; }
      if (G.region !== reg || dok?.()) { pusti(); return 'da'; }
      if (da(x, z) <= r) { pusti(); await bot.tik(2); return 'da'; }
      if (smije && !smije(G.time)) { pusti(); await bot.tik(1); zad.t = G.time; continue; }
      if (!ravno && G.time - pAt > 0.8) { pAt = G.time; p = put(x, z, Math.max(0.35, r - 0.1), izbjegni); }
      let c = [x, z];
      if (p?.length) { while (p.length > 1 && da(...p[0]) < 0.35) p.shift(); c = p[0]; if (p.length === 1 && da(...c) < 0.3) c = [x, z]; }
      prema(c[0], c[1], trk);
      await bot.tik(1);
      if (G.time - zad.t > 1.5) {
        if (Math.hypot(G.pos.x - zad.x, G.pos.z - zad.z) < 0.3) { bot.nalaz('zapeo', `unutra do (${x.toFixed(1)}, ${z.toFixed(1)}), put ${p ? p.length : 'nema'}`); pusti(); return 'ne'; }
        zad = { x: G.pos.x, z: G.pos.z, t: G.time };
      }
    }
    pusti();
    return 'ne';
  };
  const mora = async (...a) => { const r = await idi(...a); if (r !== 'da') throw new Error(`put do (${a[0]}, ${a[1]}): ${r}`); };
  const cekajDo = async (f, max = 30) => { const od = g().time; pusti(); while (!f() && g().time - od < max) await bot.tik(1); if (!f()) throw new Error(`nije se dogodilo: ${f}`); };
  const E = async (x, z, re, r = 1.45) => {
    await mora(x, z, { r });
    const l = g().interactionCandidates();
    if (!l.length || !re.test(l[0].prompt)) {
      bot.nalaz('krivi E', `kod (${x}, ${z}) očekujem ${re}, a piše: ${l.map((q) => q.prompt).join(' | ') || 'ništa'}`);
      await mora(x, z, { r: 1.1 });
      if (!re.test(g().interactionCandidates()[0]?.prompt || '')) throw new Error(`[E] ne nudi ${re}`);
    }
    g().interact();
    await bot.tik(4);
  };
  const okreni = async (id, v, re) => { const s = T().switches[id]; for (let i = 0; i < 12 && T().sw(id) !== v; i++) await E(s.x, s.z, re, 1.6); };

  /** Guraj teret u smjeru (dx, dz) dok ne vrijedi dokle(col) ili dok ne stane. */
  const guraj = bot.guraj = async (id, dx, dz, dokle = () => false, tereti = null) => {
    const G = g();
    const c = (tereti || T().crates)[id];
    const hs = c.size / 2;
    const iza = () => [c.col.cx - dx * (hs + 0.75), c.col.cz - dz * (hs + 0.75)];
    await mora(...iza(), { r: 0.3 });
    let zad = { x: c.col.cx, z: c.col.cz, t: G.time };
    const od = G.time;
    while (!dokle(c.col) && G.time - od < 90) {
      // drži se sredine stranice
      const bok = dx ? c.col.cz - G.pos.z : c.col.cx - G.pos.x;
      prema(G.pos.x + dx * 2 + (dz ? bok * 1.5 : 0), G.pos.z + dz * 2 + (dx ? bok * 1.5 : 0), false);
      await bot.tik(1);
      if (Math.hypot(c.col.cx - zad.x, c.col.cz - zad.z) > 0.05) zad = { x: c.col.cx, z: c.col.cz, t: G.time };
      else if (G.time - zad.t > 1.2) break;
    }
    pusti();
    await bot.tik(6);
    return { x: +c.col.cx.toFixed(2), z: +c.col.cz.toFixed(2), s: G.time - od };
  };
  /** Trči ravno i skači dok ne prijeđeš točku (stepenice od sanduka, otoci). */
  const skaci = async (x, z, { visina, max = 14 } = {}) => {
    const G = g();
    const od = G.time;
    while (G.time - od < max) {
      if (da(x, z) < 0.6 && G.grounded && G.pos.y >= visina - 0.1) { pusti(); await bot.tik(3); return true; }
      if (T()?.povratak) { pusti(); await bot.tik(25); return false; }
      prema(x, z, false);
      if (G.grounded) { G.keys.add('Space'); G.jumpQueued = G.time; await bot.tik(4); G.keys.delete('Space'); }
      await bot.tik(1);
    }
    pusti();
    return false;
  };
  const skrinja = async () => {
    const C = T().spec.chest;
    await bot.kadar(`${T().id}-skrinja`);
    await E(C.x, C.z, /škrinj/, 1.9);
    await bot.tik(30);
  };
  const proba = async (ime, f, n = 6) => {
    for (let k = 1; k <= n; k++) { if (await f()) { if (k > 1) bot.nalaz('pokušaji', `${ime}: ${k}. put`, { info: true }); return true; } }
    bot.nalaz('preteško', `${ime}: ni nakon ${n} pokušaja`);
    throw new Error(ime);
  };

  const R = {
    zrake: async (i) => {
      const c = meh('zrake', i).cfg;
      for (const id of M.rjesenjeZraka(c, (s) => T().sw(s))) { const z = T().switches[id]; await E(z.x, z.z, /zrcalo/); }
    },
    krijesnice: async () => {
      const m = meh('krijesnice');
      for (let i = 0; i < m.cfg.parovi.length; i++) {
        const k = m.cfg.parovi[i];
        await proba(`krijesnica ${k.boja}`, async () => {
          const set = T().spec.mehanike.find((q) => q.vrsta === 'setaci')?.cfg.setaci || [];
          const smije = (t) => { const p = g().pos; const y = g().yaw; for (let q = 0; q < 0.9; q += 0.1) { const x = p.x - Math.sin(y) * q * 4.3; const z = p.z - Math.cos(y) * q * 4.3; for (const s of set) { const a = M.mjestoSetaca(s, t + q); if (Math.hypot(a.x - x, a.z - z) < 1.3) { const b = M.mjestoSetaca(s, t + 0.3); if (Math.hypot(b.x - p.x, b.z - p.z) > 1.3) return false; } } } return true; };
          if (await idi(k.x, k.z, { r: 1.1, trk: false, smije }) !== 'da') return false;
          await bot.tik(3);
          if (await idi(k.lampion.x, k.lampion.z, { r: 1.7, trk: false, smije }) !== 'da') return false;
          await bot.tik(4);
          return !!T().st.x[`${m.cfg.id}${i}`];
        });
      }
    },
    skupi: async (o = {}) => { for (const s of meh('skupi').cfg.stvari) await mora(s.x, s.z, { r: 0.6, ...o }); },
    put: async () => {
      const m = meh('put');
      const K = m.cfg.kamen;
      await E(K.x, K.z, /put/);
      await bot.kadar(`${T().id}-put`);
      await proba('nevidljivi put', async () => {
        const t = m.tocke(T());
        await mora(t[0].x, m.zona.z2 + 0.7, { r: 0.3, izbjegni: [{ x: 0, z: (m.zona.z1 + m.zona.z2) / 2, r: 0 }] });
        for (const q of t) if (await idi(q.x, q.z, { r: 0.35, trk: false, ravno: true }) !== 'da') return false;
        return await idi(t.at(-1).x, m.zona.z1 - 0.9, { r: 0.4, trk: false, ravno: true }) === 'da';
      });
    },
    melodija: async () => {
      const m = meh('melodija');
      const c = m.cfg;
      await mora(c.kamen.x, c.kamen.z, { r: 1.7 });
      const red = M.redMelodije(c, T());
      for (const n of c.runde) {
        const r0 = Number(T().st.x[`${c.id}R`]) || 0;
        await proba(`melodija ${n}`, async () => {
          const od = g().time;
          await bot.tik(40);
          await cekajDo(() => !T().mh[c.id].svira || g().time - od > 20, 25);
          for (const i of red.slice(0, n)) await E(c.zvona[i].x, c.zvona[i].z, /zasviraj/);
          return (Number(T().st.x[`${c.id}R`]) || 0) > r0;
        });
      }
    },
    // čekaj da je prolaz čist pa pretrči
    setaci: async (zs, x = 0) => {
      const { setaci } = meh('setaci').cfg;
      for (const z of zs) await proba(`prolaz na ${z}`, async () => {
        const vel = 7;
        if (Math.abs(g().pos.x - x) > 0.5 && await idi(x, g().pos.z, { r: 0.35, trk: false, ravno: true }) !== 'da') return false;
        const z0 = g().pos.z;
        const cisto = () => { for (let q = 0; q < Math.abs(z - z0) / vel + 0.5; q += 0.05) { const pz = z0 + Math.sign(z - z0) * Math.min(Math.abs(z - z0), q * vel); for (const s of setaci) { const a = M.mjestoSetaca(s, g().time + q); if (Math.hypot(a.x - x, a.z - pz) < 1.5) return false; } } return true; };
        await cekajDo(cisto, 40);
        return await idi(x, z, { r: 0.5, ravno: true }) === 'da';
      });
    },
    // od zaklona do zaklona, kreni kad se smiri (dijete reagira nakon 0,3 s)
    vjetar: async (cfg, trkovi) => {
      const j = (t) => M.jacinaVjetra(cfg, t);
      for (const tr of trkovi) {
        await cekajDo(() => j(g().time) === 0 && j(g().time - 0.3) === 0 && j(g().time - 0.45) > 0, 12);
        for (const [x, z] of tr) await mora(x, z, { r: 0.45 });
        if (j(g().time) > 0) bot.nalaz('vjetar', `do (${tr[0]}) se ne stiže u jednom zatišju`);
      }
    },
    led: async (i, ciljevi) => {
      const m = meh('led', i);
      const Z = m.cfg.zona;
      const st = new Set(m.cfg.stijene.map((s) => `${s.x},${s.z}`));
      const unutra = (x, z) => x > Z.x1 && x < Z.x2 && z > Z.z1 && z < Z.z2;
      const red = [{ s: m.cfg.blokovi.map((b) => ({ x: T().crates[b].col.cx, z: T().crates[b].col.cz })), p: [] }];
      const bio = new Set();
      let rj = null;
      while (red.length && !rj) {
        const { s, p } = red.shift();
        if (ciljevi.every((c) => s.some((b) => b.x === c.x && b.z === c.z))) { rj = p; break; }
        s.forEach((_, k) => { for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const sl = (x, z) => !st.has(`${x},${z}`) && !s.some((b, q) => q !== k && b.x === x && b.z === z);
          if (!sl(s[k].x - 2 * dx, s[k].z - 2 * dz)) continue;
          const o = M.kliznoOdrediste((x, z) => unutra(x, z) && sl(x, z), s[k].x, s[k].z, dx, dz);
          if (!o.n) continue;
          const ns = s.map((b, q) => (q === k ? { x: o.x, z: o.z } : b));
          const kl = JSON.stringify(ns);
          if (!bio.has(kl)) { bio.add(kl); red.push({ s: ns, p: [...p, [k, dx, dz]] }); }
        } });
      }
      for (const [k, dx, dz] of rj) {
        const c = T().crates[m.cfg.blokovi[k]];
        const x0 = c.col.cx; const z0 = c.col.cz;
        await guraj(m.cfg.blokovi[k], dx, dz, (q) => Math.abs(q.cx - x0) + Math.abs(q.cz - z0) > 0.3);
        await bot.tik(70);
      }
    },
    redom: async (id) => {
      const q = T().seqs[id];
      for (const i of q.order.slice(T().st.seq[id])) {
        const it = q.items[i];
        const ost = q.items.filter((x) => x !== it).map((x) => ({ x: x.x, z: x.z, r: 1.45 }));
        if (q.by === 'touch') await E(it.x, it.z, /dotakni/);
        else if (q.by === 'step') await mora(it.x, it.z, { r: 0.4, trk: false, izbjegni: ost });
        else { await mora(it.x, it.z, { r: 1.5 }); g().bark(); await bot.tik(30); }
        await bot.tik(4);
      }
      if (!T().seqDone(id)) throw new Error(`redoslijed ${id} nije gotov: ${T().st.seq[id]}`);
    },
    vrata: async (id, z) => { await cekajDo(() => T().gateOpen(id), 6); await bot.tik(30); await mora(0, z, { r: 0.6 }); },
    kipovi: async (popis, re) => { for (const [id, , , c] of popis) await okreni(id, c, re); },
    stepenice: async (visoki, niski, cilj) => {
      await guraj(visoki, 1, 0, (c) => c.cx >= -0.05);
      const v = await guraj(visoki, 0, -1);
      await guraj(niski, -1, 0, (c) => c.cx <= 0.05);
      const n = await guraj(niski, 0, -1);
      bot.nalaz('stepenice', `visoki ${JSON.stringify(v)}, niski ${JSON.stringify(n)}`, { info: true });
      await bot.kadar(`${T().id}-stepenice`);
      await mora(0, n.z + 2.2, { r: 0.4 });
      await proba('skok po stepenicama', async () => { if (await skaci(0, cilj.z, { visina: cilj.h })) return true; await mora(0, n.z + 2.2, { r: 0.4 }); return false; }, 4);
    },
  };

  // jedna funkcija po dvorani; ključ je zastavica koraka u questu
  const DV = {
    dkr_g1: async () => { await R.krijesnice(); await R.vrata('g1', -18.6); },
    dkr_g2: async () => { await R.put(); await mora(0, -44, { r: 0.6 }); },
    dkr_skrinja: async () => { await R.redom('zv'); await skrinja(); },
    dmb_g1: async () => {
      const c = meh('medvjed').cfg;
      const smije = (t) => !M.medvjedSlusa(c, t - 0.35); // stane 0,35 s nakon znaka
      await proba('medvjed', async () => { for (const s of meh('skupi').cfg.stvari) if (await idi(s.x, s.z, { r: 0.7, trk: false, smije }) !== 'da') return false; return true; });
      await cekajDo(() => T().gateOpen('g1'), 5);
      await proba('medvjed do vrata', async () => await idi(0, -18.2, { r: 0.6, trk: false, smije }) === 'da');
    },
    dmb_g2: async () => { await R.setaci([-24.5, -29.5, -34.5, -39.5]); await mora(0, -44, { r: 0.6 }); },
    dmb_skrinja: async () => { await okreni('broj', T().ribe.n, /brojilo/); await E(2.5, -59, /polugu/); await skrinja(); },
    dhr_g1: async () => { for (const s of meh('skupi').cfg.stvari) await proba('žir', async () => await idi(s.x, s.z, { r: 0.7 }) === 'da'); await proba('do vrata', async () => { await cekajDo(() => T().gateOpen('g1'), 5); return await idi(0, -18.5, { r: 0.6 }) === 'da'; }); },
    dhr_g2: async () => { await R.melodija(); await R.vrata('g2', -44); },
    dhr_skrinja: async () => { await R.stepenice('visoki', 'niski', { z: -63.4, h: 2.5 }); await skrinja(); },
    dzr_g1: async () => { await R.zrake(0); await R.vrata('g1', -18); },
    dzr_g2: async () => { await R.zrake(1); await R.vrata('g2', -44); },
    dzr_skrinja: async () => { await R.redom('duga'); await skrinja(); },
    drd_g1: async () => { await guraj('V1', 0, -1); await guraj('V2', -1, 0); await R.vrata('g1', -18.2); },
    drd_g2: async () => {
      await R.setaci([-25.8]); await mora(-9, -25.8, { ravno: true }); await mora(0, -25.8, { ravno: true });
      await R.setaci([-32.2]); await mora(9, -32.2, { ravno: true }); await mora(0, -32.2, { ravno: true });
      await R.setaci([-39]); await mora(-4, -39, { ravno: true }); await R.vrata('g2', -44);
    },
    drd_skrinja: async () => { for (const id of mod['tamnice-divljine'].rjesenjeSvjetiljki((s) => T().sw(s))) { const s = T().switches[id]; await E(s.x, s.z, /svjetiljku/); } await skrinja(); },
    dhm_g1: async () => { await guraj('B1', 0, -1, (c) => c.cz <= -10); await guraj('B2', 1, 0, (c) => c.cx >= 7); await guraj('B2', 0, -1, (c) => c.cz <= -10); await mora(0, -12.5); await R.vrata('g1', -18); },
    dhm_g2: async () => {
      const c = meh('plima').cfg;
      const oseka = () => cekajDo(() => { const t = g().time; return M.razinaPlime(c, t) <= -0.25 && M.razinaPlime(c, t - 0.3) > -0.25; }, 14);
      await proba('plima', async () => {
        await mora(0, -18.3, { r: 0.5 });
        await oseka();
        if (await idi(0, -23.6, { r: 0.4, ravno: true }) !== 'da' || !(await skaci(0, -26, { visina: 0.9, max: 5 }))) return false;
        await bot.kadar('dt_hram-plima');
        await oseka();
        if (await idi(3.4, -30, { r: 0.6, ravno: true }) !== 'da' || !(await skaci(6, -33, { visina: 0.9, max: 5 }))) return false;
        await oseka();
        return await idi(2, -40.4, { r: 0.5, ravno: true }) === 'da';
      });
      await mora(0, -44, { r: 0.6 });
    },
    dhm_skrinja: async () => { await R.kipovi(mod['tamnice-divljine'].KIPOVI, /kip/); await skrinja(); },
    dku_g1: async () => { await mora(-4, 7.5); await R.vjetar(meh('vjetar', 0).cfg, [[[-4, 4.4]], [[4, 0.6]], [[-4, -4]], [[3, -8.4]], [[0, -15.8], [0, -18]]]); },
    dku_g2: async () => { await R.kipovi(mod['tamnice-divljine'].VJETROKAZI, /vjetrokaz/); await R.vrata('g2', -43.8); },
    dku_skrinja: async () => { for (const s of meh('skupi').cfg.stvari) await proba('pero', async () => await idi(s.x, s.z, { r: 0.7, max: 20 }) === 'da'); await skrinja(); },
    dvi_g1: async () => { await R.put(); await mora(0, -18, { r: 0.6 }); },
    dvi_g2: async () => { await R.melodija(); await R.vrata('g2', -44); },
    dvi_skrinja: async () => { await R.krijesnice(); await skrinja(); },
    dle_g1: async () => { await R.led(0, mod['tamnice-divljine'].LED_CILJ.A); await R.vrata('g1', -18); },
    dle_g2: async () => { await R.led(1, mod['tamnice-divljine'].LED_CILJ.B); await R.vrata('g2', -44); },
    dle_skrinja: async () => { await R.zrake(0); await skrinja(); },
    dsr_g1: async () => { await R.zrake(0); await R.vrata('g1', -17.7); },
    dsr_g2: async () => { await R.vjetar(meh('vjetar').cfg, [[[-6, -20.1]], [[5, -23]], [[9.5, -25.5], [5, -23]], [[-4, -27]], [[-9, -30], [-4, -27]], [[6, -31]], [[8.8, -36.2], [8.5, -32], [6, -31]], [[-5, -35]], [[-2.5, -36], [0, -41]]]); await R.vrata('g2', -44); },
    dsr_skrinja: async () => { await R.krijesnice(); await skrinja(); },

    loz_g1: async () => { await guraj('V1', 0, -1); await mora(-5, -8); await cekajDo(() => T().gateOpen('g1'), 5); await mora(0, -17, { r: 0.6 }); },
    loz_g2: async () => { await guraj('V2', 0, -1); await E(-10, -23.5, /polug/); await bot.tik(40); await guraj('V2', 1, 0); await R.vrata('g2', -43); },
    loz_g3: async () => { for (const id of ventili()) { const s = T().switches[id]; await E(s.x, s.z, /ventil/i); } await R.vrata('g3', -64); },
    loz_g4: async () => { await guraj('K', 0, -1, (c) => c.cz <= -77.8); await cekajDo(() => T().gateOpen('vatra'), 5); await R.redom('zvizd'); await R.vrata('g4', -87); },
    loz_skrinja: skrinja,
    mar_g1: async () => { for (const id of ['t0', 't1', 't2', 't3']) await okreniPlocicu(id); await R.vrata('g1', -17); },
    mar_g2: async () => { await guraj('B1', -1, 0, (c) => c.cx <= -8); await guraj('B1', 0, -1, (c) => c.cz <= -36); await guraj('B2', 1, 0, (c) => c.cx >= 8); await guraj('B2', 0, 1, (c) => c.cz >= -18.5); await R.vrata('g2', -43); },
    mar_g3: async () => { await R.redom('brojevi'); await R.vrata('g3', -67); },
    mar_g4: async () => { await R.kipovi([['k_vuk', 0, 0, 3], ['k_orao', 0, 0, 1], ['k_pas', 0, 0, 0]], /kip|okreni/); await R.vrata('g4', -89); },
    mar_skrinja: skrinja,
    jel_g1: async () => { for (const [id, v] of [['dotok', 0], ['odvod', 1], ['susjed', 0]]) await okreni(id, v, /ustav/); await R.vrata('g1', -21); },
    jel_tiho: async () => { await mora(0, -47, { r: 0.6, trk: false, max: 60 }); },
    jel_g3: async () => { await okreni('broj', T().herons.n, /brojilo/); await E(3, -52, /polugu/); await R.vrata('g3', -69); },
    jel_skrinja: async () => { await R.stepenice('visoki', 'bala', { z: -83.6, h: g().world.groundHeight(0, -85) }); await skrinja(); },
    led_g1: async () => { await guraj('B1', 0, -1, (c) => c.cz <= -9); await guraj('B2', 0, -1, (c) => c.cz <= -9); await guraj('B2', -1, 0, (c) => c.cx <= 5); await R.vrata('g1', -17); },
    led_g2: async () => { await R.redom('svirale'); await R.vrata('g2', -43); },
    led_g3: async () => { for (const id of ventili()) { const s = T().switches[id]; await E(s.x, s.z, /./); } await R.vrata('g3', -67); },
    led_skrinja: async () => { await R.stepenice('blok', 'gruda', { z: -87.4, h: g().world.groundHeight(0, -88) }); await skrinja(); },
  };
  // Katakombe i labirint imaju svoj pogon (dungeon.js, maze.js)
  const K = () => g().dungeon;
  const L = () => g().maze;
  const KAT = {
    kat_d1: async () => { await guraj('L1', -1, 0, (c) => c.cx <= -6, K().crates); await guraj('L1', 0, -1, (c) => c.cz <= -3, K().crates); await mora(6, -3, { r: 0.5 }); await cekajDo(() => K().st.d1, 5); await bot.tik(30); await mora(0, -12.5, { r: 0.6 }); },
    kat_izbocina: async () => {
      const n = await guraj('H1', 0, -1, () => false, K().crates);
      bot.nalaz('sanduk', JSON.stringify(n), { info: true });
      await bot.kadar('kat-izbocina');
      await proba('skok na izbočinu', async () => { await mora(n.x, n.z + 2.4, { r: 0.4 }); return skaci(n.x, -27.5, { visina: 1.95, max: 6 }); }, 8);
    },
    kat_d3: async () => { for (const i of K().order) { const u = K().urns[i]; await E(u.x, u.z, /dotakni/); } await cekajDo(() => K().st.d3, 5); await bot.tik(40); await mora(0, -53.5, { r: 0.6 }); },
    kat_kanal: async () => { await guraj('L4', -1, 0, (c) => c.cx <= -7, K().crates); await bot.tik(60); await mora(0, -58.5, { r: 0.4 }); await mora(0, -72, { r: 0.5, ravno: true, trk: false }); await E(7.5, -74, /polugu/); },
    kat_skrinja: async () => { await E(0, -88.5, /škrinj/, 1.9); await bot.tik(30); },
    lab_kroz: async () => {
      const G = g();
      const od = G.time;
      let njuh = 0;
      await mora(...ulazLab(), { r: 0.6 });
      while (G.pos.z > -4.6 && G.time - od < 200) {
        G.doSniff(); njuh++; await bot.tik(6);
        for (const p of L().puffs.filter((x) => x.visible).map((x) => [x.position.x, x.position.z])) await mora(p[0], p[1], { r: 0.7, ravno: true });
      }
      bot.nalaz('labirint', `njuh ${njuh}×, ${(G.time - od).toFixed(0)} s`, { info: true });
    },
    lab_g1: async () => { const b = { B: Object.assign(L().bale, { size: 1.4 }) }; await guraj('B', 0, -1, (c) => c.cz <= -10, b); await guraj('B', -1, 0, (c) => c.cx <= -9, b); await mora(9, -10, { r: 0.5 }); await cekajDo(() => L().st.g1, 5); await bot.tik(40); await mora(0, -19.3, { r: 0.6 }); },
    lab_g2: async () => { await E(0, -20.8, /pozvoni/); await cekajDo(() => g().time > L().melody.end + 0.1, 12); for (const i of L().m.song) { const s = L().scarecrows[i]; await mora(s.x, s.z, { r: 1.9 }); g().bark(); await bot.tik(35); } await cekajDo(() => L().st.g2, 5); await bot.tik(40); await mora(0, -35.5, { r: 0.6 }); },
    lab_klip: async () => { const c = g().questTarget(B.QUESTS.find((q) => q.id === 'labirint'), false); await E(c.x, c.z, /klip/, 2.2); await bot.tik(20); },
  };
  const ulazLab = () => { g().doSniff(); const p = L().puffs.filter((x) => x.visible); return [p[0].position.x, p[0].position.z]; };
  Object.assign(DV, KAT);
  // kraj labirinta: strelica vodi do prečaca, a on do Kate
  bot.posebno['labirint:5'] = async (q) => {
    const c = g().questTarget(q);
    if (!/prečac/.test(c.label)) bot.nalaz('strelica', `vodi na ${c.label} (${c.x}, ${c.z}), a ne na prečac`);
    await E(c.x, c.z, /prečac/);
    await bot.lik('kata_lab', q);
  };

  // najkraći niz ventila koji otvori sve (svaki mijenja i povezane)
  const ventili = () => {
    const V = Object.values(T().switches).filter((s) => s.kind === 'valve');
    let naj = null;
    for (let m = 0; m < 1 << V.length; m++) {
      const v = Object.fromEntries(V.map((s) => [s.id, T().sw(s.id)]));
      const ok = V.filter((_, i) => m & (1 << i));
      for (const s of ok) for (const id of [s.id, ...(s.links || [])]) v[id] ^= 1;
      if (Object.values(v).every((x) => x === 1) && (!naj || ok.length < naj.length)) naj = ok;
    }
    return naj.map((s) => s.id);
  };
  const okreniPlocicu = async (id) => { const s = T().switches[id]; for (let i = 0; i < 5 && T().sw(id) !== 0; i++) { await mora(s.x, s.z, { r: 0.4 }); g().interact(); await bot.tik(4); } if (T().sw(id)) throw new Error(`pločica ${id}`); };

  // tamnice u Divljini počnu ulaskom
  bot.ulaz = async (q) => {
    if (!g().tamnice.byId[q.id]?.spec.open) return false;
    const k = q.steps[0];
    if (!(await bot.kraj(k.region, k))) return false;
    const r = await bot.idi(k, { r: 0.8 });
    if (!r.ok) { bot.nalaz('nedostupno', `ne stignem do ulaza: ${q.title}`, r); return false; }
    await bot.kadar(`${q.id}-ulaz`);
    if ((await bot.e(/^uđi: /)) !== true) { bot.nalaz('E ne radi', `ulaz ${q.title}: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`); return false; }
    for (let i = 0; i < 60 && (i < 3 || g().traveling); i++) { await new Promise((f) => setTimeout(f, 100)); await bot.tik(2); }
    await bot.tik(20);
    return true;
  };

  for (const [f, fn] of Object.entries(DV)) bot.posebno[f] = async (q, s, gotov) => {
    if (!mod['tamnice-divljine']) await bot.ucitaj();
    if (g().region !== q.id) await bot.ulaz(q); // nakon ponovnog pokretanja pas je vani
    const od = g().time;
    await bot.kadar(`${f}-pocetak`);
    // tamnica se nakon osvježavanja složi ispočetka, pa ponovi dvorane kojima su vrata opet zatvorena
    for (const k of q.steps.slice(0, q.steps.indexOf(s))) {
      const v = T() && DV[k.flag] && Object.values(T().gates).find((x) => x.flag === k.flag);
      if (!v || (v.kind === 'open' ? g().pos.z < v.z : v.latched)) continue;
      const t = g().questTarget(q, false);
      if (v.kind !== 'open' && t.flag !== k.flag) bot.nalaz('strelica', `vrata „${k.title}” su zatvorena, a strelica vodi na „${t.label}”`);
      try { await DV[k.flag](); } finally { pusti(); }
      await bot.tik(10);
    }
    try { await fn(); } finally { pusti(); }
    await bot.tik(10);
    bot.nalaz('dvorana', `${s.title}: ${(g().time - od).toFixed(0)} s, ${gotov() ? 'gotovo' : 'NIJE gotovo'}`, { info: true });
  };
})();
