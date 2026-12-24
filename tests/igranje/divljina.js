// Bot u Divljini: osam čuda, vlakići i zajednička događanja. Radi samo ono što piše na ekranu,
// istim tipkama i gumbima kao igrač, i reagira tek nakon kratke stanke.
(() => {
  const B = window.__brod;
  const bot = window.__bot;
  const g = () => B.game;
  const da = (x, z) => Math.hypot(x - g().pos.x, z - g().pos.z);
  const TIPKE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'Space', 'ArrowUp', 'ArrowDown'];
  const pusti = () => { for (const k of TIPKE) g().keys.delete(k); };
  const drzi = (k, da_) => (da_ ? g().keys.add(k) : g().keys.delete(k));
  const prema = (x, z, trk = true) => {
    const G = g();
    G.yaw = Math.atan2(-(x - G.pos.x), -(z - G.pos.z));
    drzi('KeyW', true);
    drzi('ShiftLeft', trk);
  };
  const skok = () => { g().jumpQueued = g().time; };
  const uzivo = async (f) => { bot.zivo = true; try { return await f(); } finally { bot.zivo = false; pusti(); } };
  const mod = {};
  const ucitaj = async () => { if (!mod.CUDO) Object.assign(mod, await import('/js/cuda-podaci.js'), { D: await import('/js/dogadanja-podaci.js'), S: await import('/js/dogadanja-sadrzaj.js'), P: await import('/js/vlak-pruga.js'), L: await import('/js/vlak-logika.js') }); return mod; };

  // ---------------------------------------------------------------- čuda
  const cudo = (id, igraj, najvise = 4) => {
    bot.posebno[`dv_cudo_${id}`] = async (q, s, gotov) => {
      const M = await ucitaj();
      const G = g();
      const c = M.CUDO[id];
      const t = G.questTarget(q, false);
      if (G.region !== 'divljina' || da(t.x, t.z) > 40) await bot.kraj('divljina', t);
      if (da(t.x, t.z) > 12) await bot.idi({ x: t.x, z: t.z, label: c.name }, { r: 6 });
      for (let k = 1; k <= najvise && !gotov(); k++) {
        const od = G.time;
        const kako = await igraj(c, gotov, M);
        pusti();
        await bot.tik(20);
        bot.nalaz('čudo', `${id}: pokušaj ${k}, ${(G.time - od).toFixed(0)} s ${kako || ''}`, { info: true });
      }
    };
  };
  const doE = async (x, z, izraz, r = 0.8) => {
    const o = await bot.idi({ x, z, label: String(izraz) }, { r });
    if (!o.ok) bot.nalaz('nedostupno', `${izraz}: ostalo ${o.d?.toFixed(1)} m`, o);
    const e = await bot.e(izraz);
    if (e !== true) bot.nalaz('E ne radi', `${izraz}: ${JSON.stringify(g().interactionCandidates().map((x_) => x_.prompt))}`);
    return e === true;
  };
  const dok = async (uvjet, max, f) => { const od = g().time; while (uvjet() && g().time - od < max) { await f?.(); await bot.tik(1); } pusti(); };

  // ---------------------------------------------------------------- letenje (zadatak „Pas pilot”)
  const leti = (f) => {
    const s = g().letenje.v.s;
    const c = f(s);
    const e0 = Math.atan2(c.x - s.x, c.z - s.z) - s.ry;
    const e = Math.atan2(Math.sin(e0), Math.cos(e0));
    pusti();
    for (const t of (s.naTlu ? ['KeyW'] : [...(e > 0.06 ? ['KeyA'] : e < -0.06 ? ['KeyD'] : []), ...(c.y > s.y + 2 ? ['ArrowUp'] : c.y < s.y - 0.6 ? ['ArrowDown'] : []), ...(g().letenje.v.m === 'avion' ? ['KeyW'] : [])])) drzi(t, true);
  };
  const letZadatak = (izraz, dx, dz, cilj) => async (q, s, gotov) => {
    const L = await import('/js/letenje-podaci.js');
    const tlo = (x, z) => g().world.groundHeight(x, z);
    if (g().region !== 'divljina') await bot.kraj('divljina', L.naAerodromu(dx, dz));
    for (let k = 0; k < 6 && !gotov(); k++) {
      if (!g().letenje.vozi && !(await doE(L.AERO.x + dx, L.AERO.z + dz, izraz, 1.6))) return;
      if (!g().letenje.vozi) { document.querySelector('[data-garaza="kreni"]')?.click(); await bot.tik(2); } // zmaj se prvo bira u garaži
      await dok(() => g().letenje.vozi && !gotov(), 200, () => leti((l) => cilj(L, tlo, l)));
      await bot.kadar(`let_${s.flag}`);
    }
    g().letenje.prekini();
    await bot.tik(40);
  };
  bot.posebno.dv_let_avion = letZadatak(/sjedni u avion/, -13, 6, () => ({ x: 400, z: 420, y: 90 }));
  bot.posebno.dv_let_kolutovi = letZadatak(/sjedni u avion/, -13, 6, (L, tlo) => {
    const k = L.KOLUTOVI[g().letenje.krug?.i || 0];
    return { x: k.x, z: k.z, y: Math.max(0, tlo(k.x, k.z)) + k.h - 1.2 };
  });
  const naMetu = letZadatak(/poleti zmajem/, 24, 8, (L, tlo, s) => {
    const m = L.METE_ZMAJA[0];
    return { x: m.x, z: m.z, y: tlo(m.x, m.z) + Math.hypot(m.x - s.x, m.z - s.z) * 0.16 };
  });
  bot.posebno.dv_let_zmaj = naMetu;
  bot.posebno.dv_let_meta = naMetu;

  cudo('klavir', async (c, gotov, M) => {
    if (!(await doE(c.x, c.z + 6.4, /odsviraj/, 1.6))) return 'bez pjesme';
    const C = g().cuda;
    await bot.kadar('klavir');
    let zadnja = -1; let vidio = 0;
    await dok(() => C.pjesma && !gotov(), 120, () => {
      if (C.pjesma.i !== zadnja) { zadnja = C.pjesma.i; vidio = g().time; }
      if (g().time - vidio < 0.3) { pusti(); return; }
      const x = c.x + M.TIPKE[C.pjesma.note[C.pjesma.i]].x;
      const z = c.z + 2.4;
      if (da(x, z) > 0.5) prema(x, z, da(x, z) > 3); else pusti();
    });
    return `nota ${zadnja + 1}`;
  });

  cudo('gljive', async (c, gotov, M) => {
    const C = g().cuda;
    const K = M.KLOBUCI;
    let na = 0; let padova = 0;
    await bot.idi({ x: c.x + K[0].x * 1.35, z: c.z + K[0].z * 1.35 }, { r: 0.8 });
    await dok(() => !gotov(), 150, () => {
      const G = g();
      const y = G.pos.y - C.tlo('gljive');
      const { x, z } = C.kod('gljive');
      // na kojoj je gljivi upravo odskočio
      const i = K.findIndex((k) => Math.hypot(x - k.x, z - k.z) < k.r + 0.25 && Math.abs(y - k.h) < 0.7);
      if (i >= 0 && G.vy > 0) { const s = K.findIndex((_, n) => !C.zvj.has(n) && n >= 0); na = C.zvj.has(i) ? Math.min(K.length - 1, i + 1) : i; if (s < i && s >= 0) na = Math.max(s, i - 1); }
      if (G.grounded && y < 0.4) { if (na) padova++; na = 0; drzi('Space', true); const k = K[0]; if (Math.hypot(x - k.x, z - k.z) < k.r + 1.6) skok(); prema(c.x + k.x, c.z + k.z, false); return; }
      const k = K[na];
      drzi('Space', true);
      const d = Math.hypot(x - k.x, z - k.z);
      if (d > 0.45) prema(c.x + k.x, c.z + k.z, d > 2.5); else { drzi('KeyW', false); drzi('ShiftLeft', false); }
    });
    await bot.kadar('gljive');
    return `zvjezdica ${C.zvj.size}/${M.ZVJEZDICE.length}, padova ${padova}`;
  });

  cudo('dino', (c, gotov) => uzivo(async () => {
    const C = g().cuda;
    let popeo = false;
    await dok(() => !gotov(), 90, async () => {
      if (C.v) { popeo = true; return; }
      const s = C.sjedalo();
      if (da(s.x, s.z) > 3.6) prema(s.x, s.z); else { pusti(); await bot.e(/popni se na Dinka/); }
    });
    await bot.kadar('dino');
    if (C.v) { await bot.e(/siđi s Dinka/); await bot.tik(40); }
    return popeo ? '' : 'nije se popeo';
  }));

  cudo('tobogan', async (c, gotov, M) => {
    const C = g().cuda;
    if (!(await doE(c.x, c.z - 7.5, /uđi u mjehur/))) return 'bez mjehura';
    let n = 0; let slika = false;
    await dok(() => C.v, 60, async () => {
      const v = C.v;
      n = v.patke.size;
      if (v.faza !== 'dolje') return;
      if (!slika && v.s > 30) { slika = true; await bot.kadar('tobogan'); }
      const p = M.PATKICE.find(([k], i) => !v.patke.has(i) && k * (C.staza.length - 1) > v.s - 1);
      const e = p ? p[1] - v.off : 0;
      drzi('KeyD', e > 0.15); drzi('KeyA', e < -0.15);
    });
    return `patkica ${n}+`;
  });

  cudo('top', async (c, gotov, M) => {
    const C = g().cuda;
    if (!C.v && !(await doE(c.x - 3, c.z, /uđi u top/, 1.2))) return 'nije u topu';
    await bot.kadar('top');
    const m = M.METE[0];
    const zelim = Math.atan2(m.x - c.x, m.z - c.z);
    await dok(() => C.v?.faza === 'cilja', 30, () => {
      const v = C.v;
      const e = Math.atan2(Math.sin(zelim - v.smjer), Math.cos(zelim - v.smjer));
      drzi('KeyD', e < -0.02); drzi('KeyA', e > 0.02);
      const kr = C.cijevPrsten?.position;
      const dalje = kr ? Math.hypot(kr.x - c.x, kr.z - c.z) - Math.hypot(m.x - c.x, m.z - c.z) : 0;
      drzi('KeyW', dalje < -0.8); drzi('KeyS', dalje > 0.8);
      if (v.naMeti && Math.abs(e) < 0.03 && Math.abs(dalje) < 1.5) skok();
    });
    await dok(() => C.v, 15);
    await bot.tik(60);
    return '';
  });

  cudo('tanjur', async (c, gotov) => {
    const C = g().cuda;
    if (!(await doE(c.x, c.z + 3.6, /leteći tanjur/, 0.8))) return 'nije u tanjuru';
    let slika = false; let n = 0;
    await dok(() => C.v && !gotov(), 130, async () => {
      const v = C.v;
      n = v.uzeto.size;
      if (!slika && n === 1) { slika = true; await bot.kadar('tanjur'); }
      let naj = null;
      g().world.cuda.kristali.children.forEach((o, i) => { if (v.uzeto.has(i)) return; const d = da(o.position.x, o.position.z); if (!naj || d < naj.d) naj = { d, o }; });
      if (!naj) return;
      if (naj.d > 2) prema(naj.o.position.x, naj.o.position.z, false); else pusti();
    });
    const t = C.v?.t;
    if (C.v) { await bot.e(/izađi iz tanjura/); await bot.tik(60); }
    return `kristala ${C.v ? n : n + (gotov() ? 1 : 0)}/6${t ? `, let ${t.toFixed(0)} od 120 s` : ''}`;
  });

  cudo('kotlic', async (c, gotov, M) => {
    const s = M.STOLICI.find((x) => x.id === 'duga');
    await doE(c.x + s.x * 1.25, c.z + s.z * 1.25, /popij/, 0.7);
    await bot.kadar('kotlic');
    return '';
  });

  cudo('snjegovic', async (c, gotov) => {
    const C = g().cuda;
    if (!C.gruda || C.gruda.gotov) if (!(await doE(c.x, c.z + 3, /snjegović/, 1))) return 'nije počeo';
    let slika = false; let cilj = null;
    await dok(() => !gotov() && !C.gruda.gotov, 240, async () => {
      const G = C.gruda;
      const { x, z } = C.kod('snjegovic');
      const { s } = G;
      if (G.spremna) cilj = { x: 0, z: 0 };
      else if (!cilj || Math.hypot(cilj.x - s.x, cilj.z - s.z) < 2.5 || !(cilj.x || cilj.z)) { const L = Math.hypot(s.x, s.z) || 1; cilj = { x: (-s.x / L) * 11 + 3, z: (-s.z / L) * 11 - 3 }; }
      if (!slika && G.red === 1 && s.r > 0.8) { slika = true; await bot.kadar('snjegovic'); }
      const dx = cilj.x - s.x; const dz = cilj.z - s.z; const L = Math.hypot(dx, dz) || 1;
      const u = [dx / L, dz / L];
      const iza = (x - s.x) * u[0] + (z - s.z) * u[1]; // < 0: pas je iza grude
      const bok = (x - s.x) * -u[1] + (z - s.z) * u[0];
      const r = s.r + 0.5;
      if (iza < -r * 0.6 && Math.abs(bok) < 0.35) return prema(c.x + s.x + u[0] * 2, c.z + s.z + u[1] * 2, false);
      // obiđi grudu pa stani točno iza nje
      const strana = bok >= 0 ? 1 : -1;
      const t = iza > -r ? [s.x - u[0] * r * 1.2 - u[1] * strana * (r + 1), s.z - u[1] * r * 1.2 + u[0] * strana * (r + 1)] : [s.x - u[0] * (r + 0.9), s.z - u[1] * (r + 0.9)];
      if (Math.hypot(t[0] - x, t[1] - z) < 0.3) return prema(c.x + s.x, c.z + s.z, false);
      prema(c.x + t[0], c.z + t[1], false);
    });
    return `gruda ${C.gruda.gotov ? 'sve tri' : C.gruda.red + 1}`;
  });

  // ---------------------------------------------------------------- vlakić
  const peron = async (gotov) => {
    const P = (await ucitaj()).P.POSTAJA.vatriste.mjestoPerona;
    const V = g().vlak;
    if (g().region !== 'divljina' || da(P.x, P.z) > 60) await bot.kraj('divljina', P);
    await bot.idi({ x: P.x, z: P.z }, { r: 0.8, dok: gotov });
    await bot.tik(40);
    for (let k = 0; k < 4 && !V.sjedim; k++) {
      const l = g().interactionCandidates();
      const t = g().time;
      if (l.some((x) => /vozi vlakić/.test(x.prompt))) { const e = await bot.e(/vozi vlakić/); if (e?.krivo) bot.nalaz('krivi E', `kod vlakića E radi: ${e.krivo}`); } else {
        const z = g().world.vlak.postaje.find((x) => x.id === 'vatriste').zvono;
        await doE(z.x, z.z, /pozvoni/, 1.4);
        await bot.tik(60);
        await bot.idi({ x: P.x, z: P.z }, { r: 0.8 });
      }
      while (!V.sjedim && g().time - t < 5) await bot.tik(1);
    }
    return !!V.sjedim;
  };
  bot.posebno.vlak_vozio = (q, s, gotov) => uzivo(async () => { if (!(await peron(gotov))) bot.nalaz('vlak', 'ne mogu sjesti u vlakić'); await bot.tik(20); await bot.kadar('vlak'); });
  bot.posebno.vlak_trubio = (q, s, gotov) => uzivo(async () => { if (!g().vlak.sjedim) await peron(gotov); g().vlak.onKey('Space'); await bot.tik(10); });
  bot.posebno.vlak_stigao = (q, s, gotov) => uzivo(async () => {
    const V = g().vlak;
    const { L } = await ucitaj();
    if (!V.sjedim) await peron(gotov);
    const od = g().time;
    let klik = -9; let izbora = 0; let zadnji = ''; let slika = false;
    // kao igrač: gas, na skretnici ravno ili prvi ponuđeni smjer, a uz peron stani
    await dok(() => !gotov() && V.sjedim, 420, async () => {
      const v = V.moj; const t = g().time;
      if (t - klik < 0.7) return;
      const iz = L.sljedeciIzbor(v, L.smjerVoznje(v) || 1, 60);
      const kljuc = iz ? iz.izlazi.map((o) => o.strana).join('') : '';
      if (iz && !v.z && kljuc !== zadnji) { zadnji = kljuc; klik = t; izbora++; V.onKey({ L: 'KeyA', R: 'Digit2', D: 'KeyD' }[(iz.izlazi.find((o) => o.strana === 'R') || iz.izlazi[0]).strana]); return; }
      if (!iz) zadnji = '';
      const uz = g().world.vlak.postaje.some((p) => p.id !== 'vatriste' && p.kraj !== 'dol' && da(p.zvono.x, p.zvono.z) < 26);
      if (uz) { if (v.v > 0.3) { klik = t; V.onKey('KeyX'); } else if (t - klik > 6) { klik = t; V.onKey('KeyW'); } return; }
      if (v.v < 8 && t - klik > 1.5) { klik = t; V.onKey('KeyW'); }
      if (!slika && t - od > 15) { slika = true; await bot.kadar('vlak-voznja'); }
    });
    bot.nalaz('vlak', `stigao ${gotov()}, ${(g().time - od).toFixed(0)} s, skretnica ${izbora}`, { info: true });
    if (V.sjedim) { V.onKey('KeyE'); await bot.tik(30); }
  });

  // ---------------------------------------------------------------- događanja
  /** Jedan otkucaj igre na igralištu. m = pamćenje, vraća kad treba [E]. */
  const IGRE = {
    snijeg: async (G, d, m, M) => {
      const p = d.kod(); const r = Math.hypot(p.x, p.z) || 1;
      const f = M.D.jetiNa(d.t);
      if (r > 9.5) { prema(d.A.x, d.A.z); return; }
      pusti();
      if (f.faza === 'slusa' && f.k > 0.08 && G.time - (m.lavez || 0) > 1.05) { m.lavez = G.time; G.bark(); }
      if (f.faza === 'val' && G.grounded && Math.abs(r - (M.D.JETI.r + f.k * (M.D.JETI.doseg - M.D.JETI.r))) < 2.6) { drzi('Space', true); skok(); }
    },
    prasuma: async (G, d) => {
      if (!d.R.nosi) return nosi(d.A.x, d.A.z, 3.2, /napuni/);
      const { x, z } = d.kod();
      const v = window.__dog.VATRE.map((q, i) => ({ ...q, i, d: Math.hypot(q.x - x, q.z - z) })).filter((q) => d.e.hp?.[q.i] > 0).sort((a, b) => a.d - b.d)[0];
      if (v) return nosi(d.A.x + v.x, d.A.z + v.z, 2.4, /izlij/);
    },
    bor: async (G, d) => {
      if (d.R.nosi) return nosi(d.A.x, d.A.z, 3.2, /objesi kuglicu/);
      const q = window.__dog.BOR.kuglice[d.zeli];
      return nosi(d.A.x + q.x, d.A.z + q.z, 1.6, new RegExp(`uzmi ${q.ime}`));
    },
    kristal: async (G, d) => {
      const { x, z } = d.kod();
      const n = [...d.R.zv.values()].map((q) => ({ x: q.x, z: q.z, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d)[0];
      if (n && n.d > 0.8) prema(d.A.x + n.x, d.A.z + n.z, n.d > 2); else pusti();
    },
    kanjon: async (G, d) => {
      if (!d.R.red && d.R.krug) { const l = G.interactionCandidates(); if (l.some((q) => /natrag na start/.test(q.prompt))) { pusti(); await bot.e(/natrag na start/); while (G.traveling) await bot.tik(2); await bot.tik(5); return; } }
      const s = window.__dog.STAZA[d.R.red];
      const nav = G.navFor(G.world)?.findPath(G.pos.x, G.pos.z, s.x, s.z);
      const t = nav?.find(([a, b]) => da(a, b) > 1.2) || [s.x, s.z];
      prema(t[0], t[1]);
    },
    dine: async (G, d) => {
      if (d.kopa) return pusti();
      const { x, z } = d.kod();
      const h = window.__dog.HRPE.map((q, i) => ({ ...q, i, d: Math.hypot(q.x - x, q.z - z) })).filter((q) => !d.iskopano(q.i)).sort((a, b) => a.d - b.d)[0];
      if (h) return nosi(d.A.x + h.x, d.A.z + h.z, 1.7, /^kopaj/);
    },
    jezero: async (G, d) => {
      const { x, z } = d.kod();
      const s = window.__dog.SMECE.map((q, i) => ({ ...q, i, d: Math.hypot(q.x - x, q.z - z) })).filter((q) => d.t >= (d.R.vraca?.[q.i] || 0)).sort((a, b) => a.d - b.d)[0];
      if (d.R.nosi >= 3 || !s) prema(d.A.x + window.__dog.KANTE.x, d.A.z + window.__dog.KANTE.z); else prema(d.A.x + s.x, d.A.z + s.z);
    },
    krijes: async (G, d) => {
      if (d.R.nosi) return nosi(d.A.x, d.A.z, 3.6, /dodaj cjepanicu/);
      const { x, z } = d.kod();
      const h = window.__dog.DRVA.map((q) => ({ ...q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d)[0];
      return nosi(d.A.x + h.x, d.A.z + h.z, 2.4, /uzmi cjepanicu/);
    },
    cvijet: async (G, d, m) => {
      const T = window.__dog.TOR; const vz = T.z + T.d / 2;
      const { x, z } = d.kod();
      const o = d.R.ovce.map((q, i) => ({ q, i })).filter((q) => q.q && !q.q.u);
      if (!o.length) return pusti();
      if (m.o == null || !o.some((q) => q.i === m.o)) m.o = o.sort((a, b) => Math.hypot(a.q.x, a.q.z - vz) - Math.hypot(b.q.x, b.q.z - vz))[0].i;
      const q = d.R.ovce[m.o];
      // stani s druge strane ovce, gledano od vrata, pa je guraj
      const dx = T.x - q.x; const dz = vz + 1 - q.z; const L = Math.hypot(dx, dz) || 1;
      const c = { x: q.x - (dx / L) * 3.2, z: q.z - (dz / L) * 3.2 };
      const dd = Math.hypot(c.x - x, c.z - z);
      const ispred = (x - q.x) * dx + (z - q.z) * dz > 0;
      if (ispred && Math.hypot(x - q.x, z - q.z) < 9) { const st = (x - q.x) * -dz + (z - q.z) * dx >= 0 ? 1 : -1; c.x = q.x + (-dz / L) * st * 7.2 - (dx / L) * 4; c.z = q.z + (dx / L) * st * 7.2 - (dz / L) * 4; }
      if (dd > 0.5) prema(d.A.x + c.x, d.A.z + c.z, dd > 5); else pusti();
    },
    gljive: async (G, d, m, M) => {
      if (!d.R.pod) return;
      const P = M.D.PODIJ; const f = d.t % P.runda;
      const { x, z } = d.kod();
      if (f < 0.6) return pusti(); // čita koja je boja na redu
      if (f > P.gledaj + 0.3) return pusti();
      const h = (P.n * P.polje) / 2;
      const c = d.R.pod.polja.map((b, i) => ({ b, x: (i % P.n + 0.5) * P.polje - h, z: (Math.floor(i / P.n) + 0.5) * P.polje - h })).filter((q) => q.b === d.R.pod.trazi).map((q) => ({ ...q, d: Math.hypot(q.x - x, q.z - z) })).sort((a, b) => a.d - b.d)[0];
      if (c.d > 0.7) prema(d.A.x + c.x, d.A.z + c.z, c.d > 2); else pusti();
    },
    // Gajna, Šuma Striborova, Vinogorje i Dilj (krajska.js); bot ide kamo pokazuje igra
    caplja: async (G, d) => {
      if (d.R.faza !== 'slobodno') return pusti();
      naCilj(d, 0.6);
    },
    domaci: async (G, d) => naCilj(d, 0.4),
    kaca: async (G, d) => {
      const c = naCilj(d, 0.9);
      if (c && c.dd < 1.2 && d.R.kod?.smije && G.grounded) skok();
    },
    jezevi: async (G, d, m) => {
      if (d.R.javili.length) return naCilj(d, 0.4);
      // nitko se ne javlja: zalaj pa prijeđi na drugu stranu proplanka
      if (G.time - (m.lavez || 0) > 1.2) { m.lavez = G.time; m.kut = (m.kut || 0) + 2.2; G.bark(); }
      prema(d.A.x + Math.cos(m.kut) * 6, d.A.z + Math.sin(m.kut) * 6, false);
    },
    // Brod (gradska.js)
    kolo: async (G, d) => {
      const { koloNa, KOLO } = window.__grad;
      const k = koloNa(d.t);
      if (k.hop) { pusti(); if (G.grounded && !d.R.uzeto.has(k.stih)) skok(); return; }
      const { x, z } = d.kod(); const korak = (Math.PI * 2) / KOLO.svjetala;
      const kut = Math.atan2(z, x); const sv = k.kut + Math.round((kut - k.kut) / korak) * korak + k.smjer * 0.15;
      const cx = Math.cos(sv) * KOLO.r; const cz = Math.sin(sv) * KOLO.r;
      if (Math.hypot(cx - x, cz - z) > 0.4) prema(d.A.x + cx, d.A.z + cz, Math.hypot(cx - x, cz - z) > 1.5); else pusti();
    },
    bubnjevi: async (G, d, m) => {
      const { bubnjeviNa, BUBNJEVI } = window.__grad;
      const q = bubnjeviNa(d.R.seme, d.t);
      const b = q.faza === 'ponovi' ? BUBNJEVI[q.niz[d.R.red]] : null;
      const c = b || { x: 0, z: 0 }; // dok sluša i između udaraca čeka u sredini
      const { x, z } = d.kod();
      // do bubnja ide preko sredine, da ne stane na krivi
      const preko = b && Math.hypot(x, z) > 1.6 && Math.hypot(c.x - x, c.z - z) > 2.2 && !m.sredina;
      if (Math.hypot(x, z) < 1.6) m.sredina = true;
      if (m.red !== d.R.red) { m.red = d.R.red; m.sredina = false; }
      const t = preko ? { x: 0, z: 0 } : c;
      if (Math.hypot(t.x - x, t.z - z) > 0.5) prema(d.A.x + t.x, d.A.z + t.z, true); else pusti();
    },
    vrane: async (G, d) => { const c = naCilj(d, 3); if (c && d.R.blizu) G.bark(); },
    splav: async (G, d) => {
      const c = d.grad.cilj(d);
      if (c) return prema(d.A.x + c.x, d.A.z + c.z);
      pusti();
      const q = window.__grad.rukNa(d.t);
      if (q.ruk && !d.R.uzeto.has(q.i)) { const e = await bot.e(/povuci konop/); if (e?.krivo) bot.nalaz('krivi E', `uz konop E nudi „${e.krivo}”`); }
    },
  };
  const naCilj = (d, r) => {
    const c = d.grad.cilj(d);
    if (!c) { pusti(); return null; }
    if (da(d.A.x + c.x, d.A.z + c.z) > r) prema(d.A.x + c.x, d.A.z + c.z, da(d.A.x + c.x, d.A.z + c.z) > 1.4); else pusti();
    return c;
  };
  const nosi = async (x, z, r, izraz) => {
    if (da(x, z) > r) { prema(x, z); return; }
    pusti();
    if (g().time - (bot.zadnjiE || 0) < 0.35) return;
    bot.zadnjiE = g().time;
    const l = g().interactionCandidates();
    if (l[0] && !izraz.test(l[0].prompt)) bot.nalaz('krivi E', `na događanju E nudi „${l[0].prompt}”, a treba ${izraz}`);
    const i = l.find((q) => izraz.test(q.prompt));
    if (i) i.run(); else prema(x, z, false);
  };

  bot.dogadanje = (v, zove = true) => uzivo(async () => {
    const M = await ucitaj();
    window.__dog = M.D;
    const G = g(); const d = G.dogadanja;
    window.__grad ||= await import('/js/gradska-podaci.js');
    const reg = M.D.regijaDog(v);
    const lik = B.NPCS.find((n) => n.id === M.D.DOGADANJA[v].lik);
    const pl = lik || (reg === 'brod' ? window.__grad.PLOCA_BROD : M.S.VATRISTE_DOG.ploca);
    if (G.region !== reg) await bot.kraj(reg, pl); // stanje događanja stiže tek u svom kraju
    if (!zove) while (!d.e || d.e.faza === 'kraj') await bot.tik(10); // čeka novi poziv, ne prošlo događanje
    while (d.e?.faza === 'kraj' || (!d.e && Date.now() < d.odmorDo)) await bot.tik(10);
    if (!d.e) {
      if (G.region !== reg || da(pl.x, pl.z) > 60) await bot.kraj(reg, pl);
      if (lik) {
        if (!(await doE(lik.x, lik.z, new RegExp(lik.name), 1.9))) return false;
        await bot.razgovor((q) => q.options.findIndex((o) => o.label.includes(lik.pocni)));
      } else if (!(await doE(pl.x + (reg === 'brod' ? Math.sin(pl.ry) * 1.6 : 0), pl.z + (reg === 'brod' ? Math.cos(pl.ry) : 1) * 1.6, /ploču događanja|events board/, 0.8))) return false;
      const b = lik ? { click() {} } : document.querySelector(`#dogModal [data-dog="zovi"][data-v="${v}"]`);
      if (!b || b.disabled) { bot.nalaz('ploča', `ne mogu pozvati ${v}`); G.ui.closeAllModals(); return false; }
      b.click();
      for (let k = 0; k < 150 && !d.e; k++) await bot.tik(1);
    }
    if (!d.e) { bot.nalaz('događanje', `poziv za ${v} nije stigao`); return false; }
    v = d.e.v; // već najavljeno: igraj što jest
    G.ui.closeAllModals();
    await bot.tik(30);
    const kreni = document.querySelector('#dogHud [data-dog="kreni"]');
    if (!kreni && !d.naIgralistu(10)) bot.nalaz('kreni', `nema gumba Kreni, na ekranu: „${d.hud.innerText.replace(/\n/g, ' ')}”, ${d.e?.faza}`);
    kreni?.click();
    for (let k = 0; k < 300 && (k < 10 || G.traveling); k++) await bot.tik(1);
    for (let k = 0; k < 300 && !d.e; k++) await bot.tik(1); // nakon skoka igra ponovno pita što se događa
    if (!d.naIgralistu(10)) bot.nalaz('kreni', `gumb Kreni nije doveo na igralište: ${v}`);
    while (d.e?.faza === 'najava') await bot.tik(5);
    const od = G.time; const m = {}; let slika = false; let mj = { x: G.pos.x, z: G.pos.z, t: G.time };
    while (d.e?.faza === 'traje' && G.time - od < 260) {
      if (d.R) await IGRE[v](G, d, m, M);
      if (G.time - mj.t > 1.2) { if (G.keys.has('KeyW') && da(mj.x, mj.z) < 0.4) { m.zapeo = (m.zapeo || 0) + 1; skok(); const y = G.yaw + 1.3; for (let k = 0; k < 14; k++) { G.yaw = y; await bot.tik(1); } } mj = { x: G.pos.x, z: G.pos.z, t: G.time }; }
      if (!slika && G.time - od > 25) { slika = true; await bot.kadar(`dog-${v}`); }
      await bot.tik(1);
    }
    pusti();
    const uspjeh = d.e?.uspjeh;
    bot.nalaz('događanje', `${v}: ${uspjeh ? 'uspjelo' : 'NIJE uspjelo'} ${d.e?.n}/${d.e?.cilj} za ${(G.time - od).toFixed(0)} od ${M.D.DOGADANJA[v].traje} s${m.zapeo ? `, zapeo ${m.zapeo}×` : ''}`, { info: !!uspjeh });
    if (!d.st.ceka) return false;
    const [sx, sz] = d.mjestoSkrinje(); const a = M.D.IGRALISTE[v];
    await bot.idi({ x: a.x + sx, z: a.z + sz, label: 'škrinja' }, { r: 1.8, max: 40 });
    const e = await bot.e(/otvori svoju škrinju/);
    if (e !== true) bot.nalaz('škrinja', `${v}: ${JSON.stringify(e)} ${JSON.stringify(G.interactionCandidates().map((q) => q.prompt))}`);
    await bot.kadar(`dog-${v}-skrinja`);
    await bot.tik(20);
    return !d.st.ceka;
  });
  const REDOM = () => (window.__dogRed || ['krijes', 'gljive', 'snijeg', 'prasuma', 'kristal', 'kanjon', 'dine', 'jezero', 'cvijet']);
  for (const f of ['dv_dog_1', 'dv_dog_3', 'dv_dog_9']) bot.posebno[f] = async (q, s, gotov) => {
    for (let k = 0; k < 14 && !gotov(); k++) {
      const v = REDOM().find((x) => !g().dogadanja.st.vrste[x]);
      if (!v) break;
      await bot.dogadanje(v);
    }
  };
  for (const v of ['prasuma', 'cvijet', 'gljive', 'jezero']) bot.posebno[`dv_dog_${v}`] = async (q, s, gotov) => { for (let k = 0; k < 3 && !gotov(); k++) await bot.dogadanje(v); };

  // štandovi: idi kamo pokazuje strelica, svaki put bi morala voditi do novog trgovca
  for (const f of ['dv_trg_4', 'dv_trg_8']) bot.posebno[f] = async (q, s, gotov) => {
    const bio = new Set();
    for (let k = 0; k < 10 && !gotov(); k++) {
      const t = g().questTarget(q, false);
      const kljuc = `${t.x.toFixed(0)},${t.z.toFixed(0)}`;
      if (bio.has(kljuc)) { bot.nalaz('strelica', `opet vodi do već posjećenog štanda (${t.label})`); return; }
      bio.add(kljuc);
      if (g().region !== 'divljina' || da(t.x, t.z) > 120) await bot.kraj('divljina', t);
      await bot.idi({ x: t.x, z: t.z, label: t.label }, { r: 2.2 });
      const e = await bot.e(/razgovor|štand|trgov/);
      if (e !== true) bot.nalaz('E ne radi', `štand ${t.label}: ${g().interactionCandidates().map((x) => x.prompt).join(' | ')}`);
      await bot.razgovor();
      if (k === 1) await bot.kadar('stand');
      B.ui.closeAllModals();
      await bot.tik(5);
    }
  };
})();
