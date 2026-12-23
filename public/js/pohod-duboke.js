// Duboke tamnice: 3D prikaz soba kojih nema u običnim pohodima (otimači, pjesma kamenja, svjetiljke,
// ključevi, skakanje, odmorište). Isto pravilo kao u pohod-zagonetke.js: samo crta stanje domaćina.
import * as THREE from 'three';
import { circleCollider, boxCollider } from './physics.js';
import { glyphTexture, spriteOf } from './tamnica.js';
import { createChest, createBone } from './models.js';
import { modelNapadaca } from './napadaci-modeli.js';
import { lokalno, globalno, zakret, otimacPoz, izlazSobe, NOTA_MS, KAMEN_POLA } from './pohod-logika.js';
import { PROVJERE } from './dungeoni.js';
import { ploca, podnica, psiU, naPloci, kruzniMjerac, stup } from './pohod-zagonetke.js';

const NOTE = [0xff6b6b, 0xffb347, 0xffe45c, 0x7fdc6a, 0x5fc8ff, 0xc58bff];
const MAX_OTIMACA = 8;

/** Otimači i kosti koje brane. osvjezi(l, kosti, ukupno, hrpa, c) */
export function crtajOtimace(g, hrpa) {
  const psi = Array.from({ length: MAX_OTIMACA }, () => ({ tip: '', m: null }));
  const kosti = Array.from({ length: 5 }, (_, i) => {
    const b = createBone();
    b.scale.setScalar(2.1);
    b.position.set(hrpa.x + Math.cos(i * 1.26) * 0.55, 0.12 + (i % 2) * 0.2, hrpa.z + Math.sin(i * 1.26) * 0.55);
    b.rotation.y = i * 1.1;
    g.add(b);
    return b;
  });
  const krug = podnica(g, 0xffce7a, 0.18);
  krug.position.set(hrpa.x, 0.05, hrpa.z);
  krug.scale.setScalar(1.6);
  const znak = Array.from({ length: MAX_OTIMACA }, () => {
    const s = spriteOf(glyphTexture('❗', '#ff6b5c'), 0.8);
    s.visible = false;
    g.add(s);
    return s;
  });
  return (l, k, uk, c, da = true) => {
    krug.visible = da;
    kosti.forEach((b, i) => (b.visible = da && i < k));
    psi.forEach((p, i) => {
      const q = l?.[i];
      if (q && p.tip !== q.v) {
        if (p.m) g.remove(p.m);
        p.tip = q.v;
        p.m = modelNapadaca(q.v);
        p.m.scale.setScalar(1.5);
        g.add(p.m);
      }
      znak[i].visible = false;
      if (!p.m) return;
      p.m.visible = !!q && (q.b || c.now >= q.od - 500);
      if (!p.m.visible) return;
      let x;
      let z;
      let ry;
      if (q.b) {
        const t = Math.min(1, (c.now - q.b) / 1100);
        const d = Math.hypot(q.bx - hrpa.x, q.bz - hrpa.z) || 1;
        x = q.bx + ((q.bx - hrpa.x) / d) * t * 6;
        z = q.bz + ((q.bz - hrpa.z) / d) * t * 6;
        ry = Math.atan2(q.bx - hrpa.x, q.bz - hrpa.z);
        p.m.position.y = Math.abs(Math.sin(t * 9)) * 0.5;
      } else {
        const o = otimacPoz(q, hrpa, c.now);
        x = o.x;
        z = o.z;
        ry = Math.atan2(hrpa.x - q.x, hrpa.z - q.z);
        p.m.position.y = q.v === 'svraka' ? 0.9 + Math.sin(c.t * 5 + i) * 0.15 : 0;
        znak[i].visible = o.t > 0.6;
        znak[i].position.set(x, 2.2, z);
      }
      p.m.position.x = x;
      p.m.position.z = z;
      p.m.rotation.y = ry;
      // tvrdoglavi (traže dva laveža) su veći
      p.m.scale.setScalar(q.h > 1 ? 2 : 1.5);
      p.m.userData.update?.(c.dt, c.t + i, { hoda: 1, stanje: 'juri' });
    });
  };
}

/** Škrinja koju svaki pas otvara za sebe. */
export function skrinja3d(soba, g, A, p, { velika = 1, boja = 0xffce7a } = {}) {
  const o = createChest();
  o.position.set(p.x, 0, p.z);
  o.scale.setScalar(1.6 * velika);
  o.rotation.y = p.x > 1 ? -Math.PI / 2 : p.x < -1 ? Math.PI / 2 : 0;
  g.add(o);
  const h = A.aureola(boja, 4.5 * velika, 0.5);
  h.position.set(p.x, 1.2, p.z);
  g.add(h);
  const gp = globalno(soba, p.x, p.z);
  const col = circleCollider(gp.x, gp.z, 0.8 * velika, soba.y + 1.3, { kind: 'skrinja' });
  A.colliders.push(col);
  let ot = 0;
  return (da, otvorena, c) => {
    o.visible = da;
    h.visible = da && !otvorena;
    col.h = da ? soba.y + 1.3 : -50;
    if (!da) return;
    ot += ((otvorena ? 1 : 0) - ot) * Math.min(1, c.dt * 5);
    o.userData.lid.rotation.x = -ot * 1.9;
    o.userData.glow.visible = !otvorena;
    h.material.opacity = 0.4 + Math.sin(c.t * 3) * 0.15;
  };
}

export const PRIKAZI_DUBOKE = {
  otimaci(soba, g) {
    const crt = crtajOtimace(g, soba.m.hrpa);
    return { osvjezi: (c) => crt(c.s?.l, c.s ? c.s.k : 5, 5, c) };
  },

  pamti(soba, g, A) {
    const m = soba.m;
    const kam = m.kamenje.map((p, i) => {
      const mat = new THREE.MeshLambertMaterial({ color: NOTE[i], emissive: NOTE[i], emissiveIntensity: 0.1 });
      const o = new THREE.Mesh(A.G.valjak, mat);
      o.scale.set(1.15, 0.3, 1.15);
      o.position.set(p.x, 0.1, p.z);
      o.receiveShadow = true;
      const h = A.aureola(NOTE[i], 5, 0);
      h.position.set(p.x, 1, p.z);
      const s = spriteOf(glyphTexture('♪', '#ffffff'), 0.8);
      s.position.set(p.x, 1.3, p.z);
      g.add(o, h, s);
      return { o, mat, h, s, j: 0 };
    });
    const mjerac = kruzniMjerac(g, A);
    return {
      osvjezi(c) {
        const s = c.s;
        const slijed = s ? m.slijed[s.k].slice(0, m.dulj[s.k]) : [];
        const t = s?.od ? c.now - s.od : -1;
        const svira = t >= 0 && t < slijed.length * NOTA_MS ? slijed[Math.floor(t / NOTA_MS)] : -1;
        const psi = c.trenutna ? psiU(soba, c) : [];
        kam.forEach((k, i) => {
          const cilj = c.rijeseno ? 0.7 : i === svira && t % NOTA_MS < NOTA_MS * 0.72 ? 1 : slijed.indexOf(i) >= 0 && slijed.indexOf(i) < (s?.n || 0) ? 0.55 : 0;
          k.j += (cilj - k.j) * Math.min(1, c.dt * 14);
          const pr = psi.some((d) => naPloci(d, m.kamenje[i], 1.2));
          k.mat.emissiveIntensity = 0.08 + k.j * 0.9 + (pr ? 0.15 : 0);
          k.h.material.opacity = k.j * 0.85;
          k.o.position.y = pr ? 0.04 : 0.1;
          k.s.position.y = 1.3 + k.j * 0.7;
          k.s.material.opacity = 0.4 + k.j * 0.6;
        });
        mjerac(slijed.length ? (s.n || 0) / slijed.length : 0, c.trenutna);
      },
    };
  },

  svjetiljke(soba, g, A) {
    const m = soba.m;
    const pl = m.lampe.map((p) => ploca(g, A, p, { ikona: '🏮', plosnata: true, boja: 0xffc14a }));
    const sv = m.lampe.map((p) => {
      const h = A.aureola(0xffc14a, 5, 0);
      h.position.set(p.x, 1.2, p.z);
      g.add(h);
      return h;
    });
    return {
      osvjezi(c) {
        const l = c.rijeseno ? [1, 1, 1, 1, 1] : c.s?.l || m.poc;
        const savjet = c.s && c.s.b > c.now ? c.s.i : -1;
        pl.forEach((p, i) => {
          p.stanje(c.t, { ziva: i === savjet, moja: i === savjet, pritisnuta: !!l[i], novaBoja: i === savjet ? 0x7fdc6a : 0xffc14a });
          p.znak.material.opacity = l[i] ? 1 : 0.3;
          sv[i].material.opacity += ((l[i] ? 0.75 : 0) - sv[i].material.opacity) * Math.min(1, c.dt * 8);
        });
      },
    };
  },

  kljucevi(soba, g, A) {
    const m = soba.m;
    const kl = m.kljucevi.map((p) => {
      const s = spriteOf(glyphTexture('🗝️', '#ffd23f'), 1.4);
      s.position.set(p.x, 1.4, p.z);
      s.visible = false;
      const hum = new THREE.Mesh(A.G.kugla, A.M.tamno);
      hum.scale.set(0.9, 0.25, 0.9);
      hum.position.set(p.x, 0, p.z);
      hum.visible = false;
      g.add(s, hum);
      return { s, hum };
    });
    const mjerac = kruzniMjerac(g, A);
    const krug = podnica(g, 0xff7a5c, 0);
    return {
      osvjezi(c) {
        const s = c.s;
        kl.forEach((k, i) => {
          const da = c.rijeseno || s?.n.includes(i);
          k.hum.visible = !!da || !!s?.h[i];
          k.hum.scale.y = da ? 0.12 : 0.1 + (s?.h[i] || 0) * 0.3;
          k.s.visible = !!da;
          k.s.position.y = 1.4 + Math.sin(c.t * 2 + i) * 0.1;
        });
        const u = s ? Object.values(s.h)[0] || 0 : 0;
        mjerac(u, c.trenutna, 0xffd27a);
        // krug ispod psa: plavo hladno, crveno vruće
        const jos = s ? m.kljucevi.filter((_, i) => !s.n.includes(i)) : [];
        krug.visible = c.trenutna && jos.length > 0;
        if (!krug.visible) return;
        const ja = lokalno(soba, c.ja.x, c.ja.z);
        const v = toplina(jos, ja);
        krug.position.set(ja.x, 0.05, ja.z);
        krug.scale.setScalar(1.3 + v * 0.6 + Math.sin(c.t * (3 + v * 9)) * 0.12 * (0.4 + v));
        krug.material.color.setHSL(0.6 * (1 - v), 0.9, 0.55);
        krug.material.opacity = 0.25 + v * 0.3;
      },
    };
  },

  skokovi(soba, g, A) {
    for (const [i, q] of soba.m.kam.entries()) {
      const o = new THREE.Mesh(A.G.kocka, A.M.kamen);
      o.scale.set(KAMEN_POLA * 2, 5, KAMEN_POLA * 2);
      o.position.set(q.x, -2.5, q.z);
      o.castShadow = o.receiveShadow = true;
      const rub = new THREE.Mesh(A.G.kocka, A.M.rub);
      rub.scale.set(KAMEN_POLA * 2 + 0.12, 0.22, KAMEN_POLA * 2 + 0.12);
      rub.position.set(q.x, -0.1, q.z);
      rub.receiveShadow = true;
      const s = spriteOf(glyphTexture('🐾', '#fff3d0'), 0.8);
      s.position.set(q.x, 0.7, q.z);
      s.material.opacity = 0.55;
      o.name = `kamen${i}`;
      g.add(o, rub, s);
    }
    return { osvjezi: () => {} };
  },

  odmor(soba, g, A) {
    const m = soba.m;
    const iz = izlazSobe(soba);
    // vatra
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(A.G.valjak, A.M.drvo);
      b.scale.set(0.12, 1.3, 0.12);
      b.position.set(m.vatra.x + Math.sin(i * 1.26) * 0.3, 0.22, m.vatra.z + Math.cos(i * 1.26) * 0.3);
      b.rotation.set(1.15, i * 1.26, 0, 'YXZ');
      g.add(b);
    }
    const plam = [0xff8a2a, 0xffd23f].map((boja, i) => {
      const f = new THREE.Mesh(A.G.stozac, new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.85 }));
      f.position.set(m.vatra.x, 0.8 - i * 0.15, m.vatra.z);
      g.add(f);
      return f;
    });
    const h = A.aureola(0xff9a3a, 8, 0.6);
    h.position.set(m.vatra.x, 1.2, m.vatra.z);
    g.add(h);
    stup(soba, A, m.vatra.x, m.vatra.z, 0.7);
    const sk = skrinja3d(soba, g, A, m.skrinja);
    const dod = skrinja3d(soba, g, A, m.dodatna, { boja: 0xc58bff });
    // rešetka pred dodatnom škrinjom: makne je uspjela provjera
    const res = new THREE.Group();
    for (let i = -3; i <= 3; i++) {
      const s = new THREE.Mesh(A.G.valjak, A.M.rub);
      s.scale.set(0.09, 2.4, 0.09);
      s.position.set(0, 1.2, i * 0.42);
      res.add(s);
    }
    const strana = Math.sign(m.dodatna.x);
    res.position.set(m.dodatna.x - strana * 1.5, 0, m.dodatna.z);
    g.add(res);
    const gp = globalno(soba, res.position.x, res.position.z);
    const col = boxCollider(gp.x, gp.z, 0.5, 3, zakret(soba), soba.y + 3, { kind: 'resetka' });
    A.colliders.push(col);
    const [ikona] = PROVJERE[m.attr][m.var];
    const pl = ploca(g, A, m.provjera, { ikona, plosnata: true, boja: 0xc58bff });
    const van = ploca(g, A, iz, { ikona: '🐾', plosnata: true, boja: 0x7fdc6a });
    let dolje = 0;
    return {
      osvjezi(c) {
        const s = c.s;
        const ok = s?.ok || c.dodatna?.[soba.i];
        plam.forEach((f, i) => f.scale.set(0.42 - i * 0.14, 1.2 + Math.sin(c.t * 9 + i * 2) * 0.2 - i * 0.35, 0.42 - i * 0.14));
        h.material.opacity = 0.5 + Math.sin(c.t * 7) * 0.08;
        sk(true, c.otvorene?.has(`${soba.i}`), c);
        dod(true, c.otvorene?.has(`${soba.i}+`), c);
        dolje += ((ok ? 1 : 0) - dolje) * Math.min(1, c.dt * 3);
        res.position.y = -2.7 * dolje;
        col.h = ok ? -50 : soba.y + 3;
        const psi = c.trenutna ? psiU(soba, c) : [];
        pl.stanje(c.t, { ziva: c.trenutna && !ok && !s?.b[c.mojId], pritisnuta: psi.some((d) => naPloci(d, m.provjera)), novaBoja: ok ? 0x7fdc6a : 0xc58bff });
        van.stanje(c.t, { ziva: c.trenutna, moja: c.trenutna && s?.h > 0, pritisnuta: c.rijeseno || (s?.h || 0) > 0 });
      },
    };
  },
};

/** 0 = hladno, 1 = točno iznad ključa. */
export function toplina(kljucevi, p) {
  const d = Math.min(...kljucevi.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
  return Math.max(0, Math.min(1, 1 - (d - 1.2) / 9));
}
