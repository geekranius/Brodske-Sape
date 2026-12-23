// Pohodi čopora: 3D prikaz zagonetki i čuvara. Samo crta ono što kaže stanje domaćina
// (pohod-logika.js); nijedna odluka se ne donosi ovdje.
//
// prikazZagonetke(soba, grupa, alat) → { osvjezi(c), ugasi?() }
// c = { now, dt, t, s (stanje ili null), trenutna, rijeseno, n, ja:{x,z}, mojId, psi:[{id,x,y,z,boja}], kraj }
// Sve se crta u lokalnim koordinatama sobe (ulaz +z, naprijed -z), osim pasa koji stižu u koordinatama svijeta.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { glyphTexture, spriteOf, rnd } from './tamnica.js';
import { createDog } from './models.js';
import { ZAGONETKE, lokalno, globalno, zakret, lanac, valjakX, VALJAK_R, PLOCICA, plocicaNa, KAMEN_R, HRPA_BOS } from './pohod-logika.js';
import { PRIKAZI_DUBOKE, crtajOtimace, skrinja3d } from './pohod-duboke.js';
import { KLASE } from './klase.js';

const OFF = -50;
export const naPloci = (p, m, r = 1.15) => Math.abs(p.x - m.x) < r && Math.abs(p.z - m.z) < r;
export const psiU = (soba, c) => c.psi.map((p) => ({ ...p, ...lokalno(soba, p.x, p.z), y: p.y - soba.y }));

export function prikazZagonetke(soba, g, A) {
  return (PRIKAZI[soba.tip] || PRIKAZI_DUBOKE[soba.tip])(soba, g, A);
}

// ------------------------------------------------------------------ dijelovi
const OBL = {
  baza: new THREE.CylinderGeometry(1.25, 1.35, 0.14, 24),
  vrh: new THREE.CylinderGeometry(1.05, 1.05, 0.12, 24),
  krug: new THREE.RingGeometry(1.2, 1.42, 32),
  zraka: new THREE.CylinderGeometry(0.95, 0.95, 5, 20, 1, true),
  disk: new THREE.CircleGeometry(1, 40),
  zvono: new THREE.LatheGeometry([[0, 0.95], [0.16, 0.93], [0.3, 0.8], [0.36, 0.5], [0.44, 0.2], [0.6, 0], [0.54, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 18),
};
for (const o of Object.values(OBL)) o.userData.trajna = true;

/** Ploča na podu: mirna je siva, tražena svijetli, pritisnuta potone. */
export function ploca(g, A, p, { boja = A.boja, ikona = '🐾', plosnata = false } = {}) {
  const o = new THREE.Group();
  o.position.set(p.x, 0, p.z);
  const baza = new THREE.Mesh(OBL.baza, A.M.rub);
  baza.position.y = 0.05;
  const mat = new THREE.MeshLambertMaterial({ color: 0x8a8496 });
  const vrh = new THREE.Mesh(OBL.vrh, mat);
  vrh.position.y = 0.13;
  baza.receiveShadow = vrh.receiveShadow = true;
  const kMat = new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const krug = new THREE.Mesh(OBL.krug, kMat);
  krug.rotation.x = -Math.PI / 2;
  krug.position.y = 0.16;
  const zMat = new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const zraka = new THREE.Mesh(OBL.zraka, zMat);
  zraka.position.y = 2.5;
  const znak = ikona ? spriteOf(glyphTexture(ikona, '#fff3d0'), 0.95) : null;
  if (znak) {
    znak.position.y = plosnata ? 0.95 : 0.85;
    o.add(znak);
  }
  o.add(baza, vrh, krug, zraka);
  g.add(o);
  const c1 = new THREE.Color(0x8a8496);
  const c2 = new THREE.Color();
  return {
    o, znak,
    // ziva: tražena sad; pritisnuta: netko stoji; moja: istakni meni (zraka svjetla)
    stanje(t, { ziva = false, pritisnuta = false, moja = false, novaBoja = null }) {
      const b = novaBoja ?? boja;
      c2.setHex(b);
      mat.color.copy(c1).lerp(c2, pritisnuta ? 1 : ziva ? 0.55 : 0.05);
      mat.emissive.copy(c2).multiplyScalar(pritisnuta ? 0.45 : ziva ? 0.18 : 0);
      kMat.color.setHex(b);
      zMat.color.setHex(b);
      kMat.opacity = pritisnuta ? 0.95 : ziva ? 0.5 + Math.sin(t * 4) * 0.25 : 0;
      zMat.opacity = (moja ? 0.3 : ziva && !pritisnuta ? 0.12 : pritisnuta ? 0.2 : 0) * (0.85 + Math.sin(t * 3) * 0.15);
      vrh.position.y = pritisnuta ? 0.08 : 0.13;
      if (znak) znak.material.opacity = ziva || pritisnuta || plosnata ? 1 : 0.25;
    },
  };
}

function zvono(g, A, p) {
  const o = new THREE.Group();
  o.position.set(p.x, 0, p.z);
  for (const x of [-0.85, 0.85]) {
    const s = new THREE.Mesh(A.G.valjak, A.M.rub);
    s.scale.set(0.1, 2.5, 0.1);
    s.position.set(x, 1.25, 0);
    o.add(s);
  }
  const gr = new THREE.Mesh(A.G.kocka, A.M.rub);
  gr.scale.set(2.1, 0.18, 0.24);
  gr.position.y = 2.5;
  o.add(gr);
  const mat = new THREE.MeshLambertMaterial({ color: 0xd9a441, side: THREE.DoubleSide });
  const z = new THREE.Group();
  const tijelo = new THREE.Mesh(OBL.zvono, mat);
  tijelo.position.y = -1.05;
  tijelo.castShadow = true;
  const bat = new THREE.Mesh(A.G.kugla, A.M.tamno);
  bat.scale.setScalar(0.12);
  bat.position.y = -1.08;
  z.add(tijelo, bat);
  z.position.y = 2.42;
  o.add(z);
  const kMat = new THREE.MeshBasicMaterial({ color: A.boja, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const krug = new THREE.Mesh(new THREE.RingGeometry(2.75, 3, 40), kMat);
  krug.rotation.x = -Math.PI / 2;
  krug.position.y = 0.06;
  const h = A.aureola(0xffd87a, 3, 0);
  h.position.y = 1.8;
  o.add(krug, h);
  g.add(o);
  let nji = 0;
  return {
    o,
    zazvoni: () => (nji = 1),
    stanje(t, dt, { ziva, zvoni }) {
      nji = Math.max(0, nji - dt * 0.6);
      z.rotation.x = Math.sin(t * 14) * 0.55 * nji;
      mat.emissive.setHex(zvoni ? 0xb07a10 : ziva ? 0x4a3000 : 0x000000);
      mat.color.setHex(ziva || zvoni ? 0xf2c14e : 0x8a7a62);
      kMat.opacity = zvoni ? 0.9 : ziva ? 0.35 + Math.sin(t * 4) * 0.2 : 0;
      kMat.color.setHex(zvoni ? 0x7fdc6a : 0xffd27a);
      h.material.opacity = zvoni ? 0.8 : ziva ? 0.3 : 0;
    },
  };
}

function zraka3d(g, boja, r = 0.09) {
  const mat = new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending });
  const geo = new THREE.CylinderGeometry(r, r, 1, 8);
  const m = new THREE.Mesh(geo, mat);
  m.visible = false;
  g.add(m);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const gore = new THREE.Vector3(0, 1, 0);
  return {
    m, mat,
    izmedu(p, q, y1 = 0.9, y2 = 0.9) {
      a.set(p.x, y1, p.z);
      b.set(q.x, y2, q.z);
      const d = b.clone().sub(a);
      const l = d.length() || 0.01;
      m.position.copy(a).addScaledVector(d, 0.5);
      m.scale.set(1, l, 1);
      m.quaternion.setFromUnitVectors(gore, d.divideScalar(l));
      m.visible = true;
    },
  };
}

export function podnica(g, boja, opacity = 0.3) {
  const mat = new THREE.MeshBasicMaterial({ color: boja, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(OBL.disk, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.05;
  g.add(m);
  return m;
}

// promatračnica: mala kula s okom; tko stoji na njoj, vidi više
function promatracnica(g, A, p) {
  const pl = ploca(g, A, p, { boja: 0x6fd3ff, ikona: '👁️', plosnata: true });
  const h = A.aureola(0x6fd3ff, 4, 0.35);
  h.position.set(p.x, 1.2, p.z);
  g.add(h);
  return pl;
}

// ------------------------------------------------------------------ prikazi
const PRIKAZI = {
  ploce(soba, g, A) {
    const m = soba.m;
    const sve = m.krugovi.map((k) => k.map((p) => ploca(g, A, p)));
    const mjerac = kruzniMjerac(g, A);
    return {
      osvjezi(c) {
        const k = c.s ? c.s.k : c.rijeseno ? m.krugovi.length - 1 : 0;
        const psi = c.trenutna ? psiU(soba, c) : [];
        sve.forEach((red, i) => red.forEach((p, j) => {
          const da = i === k && j < c.n;
          p.o.visible = da;
          if (da) p.stanje(c.t, { ziva: c.trenutna, pritisnuta: c.rijeseno || psi.some((d) => naPloci(d, m.krugovi[i][j])) });
        }));
        mjerac(c.s?.h || 0, c.trenutna);
      },
    };
  },

  zvona(soba, g, A) {
    const m = soba.m;
    const z = m.zvona.map((p) => zvono(g, A, p));
    for (const p of m.zvona) for (const x of [-0.85, 0.85]) stup(soba, A, p.x + x, p.z, 0.18);
    let bilo = {};
    return {
      osvjezi(c) {
        const akt = c.s ? m.krugovi[c.s.k].slice(0, c.n) : [];
        z.forEach((q, i) => {
          const u = c.s?.u?.[i];
          if (u && bilo[i] !== u.t) q.zazvoni();
          bilo[i] = u?.t;
          q.stanje(c.t, c.dt, { ziva: akt.includes(i), zvoni: !!u || c.rijeseno });
        });
      },
    };
  },

  lanac(soba, g, A) {
    const m = soba.m;
    const izvor = kristalStup(g, A, m.izvor, 0xffe27a);
    const cilj = m.ciljevi.map((p) => kristalStup(g, A, p, 0x9fd8ff));
    stup(soba, A, m.izvor.x, m.izvor.z, 0.6);
    for (const p of m.ciljevi) stup(soba, A, p.x, p.z, 0.6);
    const zrake = Array.from({ length: 8 }, () => zraka3d(g, 0xffe27a));
    const krugovi = Array.from({ length: 7 }, () => podnica(g, 0xffe27a, 0.1));
    const mjerac = kruzniMjerac(g, A);
    return {
      osvjezi(c) {
        for (const z of zrake) z.m.visible = false;
        for (const k of krugovi) k.visible = false;
        const s = c.s;
        izvor(c.t, 1);
        cilj.forEach((f, i) => f(c.t, c.rijeseno || (s && i < s.k) ? 1 : s && i === s.k ? (s.ok ? 1 : 0.45 + Math.sin(c.t * 4) * 0.2) : 0.08));
        mjerac(s?.h || 0, c.trenutna);
        if (!s || !s.R) return;
        const psi = psiU(soba, c);
        const kraj = m.ciljevi[s.k];
        const put = lanac(m.izvor, kraj, psi, s.R);
        if (put) {
          for (let i = 0; i + 1 < put.length; i++) {
            zrake[i].mat.color.setHex(0xffe27a);
            zrake[i].izmedu(put[i], put[i + 1], i ? 0.9 : 2.2, i + 2 === put.length ? 2.2 : 0.9);
          }
          return;
        }
        // dokle je svjetlo stiglo: od svakog osvijetljenog psa krug dometa
        const svijetli = [m.izvor];
        const ostali = psi.slice();
        let br = 0;
        for (let i = 0; i < svijetli.length; i++) {
          for (let j = ostali.length - 1; j >= 0; j--) {
            if (Math.hypot(svijetli[i].x - ostali[j].x, svijetli[i].z - ostali[j].z) > s.R) continue;
            if (zrake[br]) zrake[br++].izmedu(svijetli[i], ostali[j], i ? 0.9 : 2.2);
            svijetli.push(ostali.splice(j, 1)[0]);
          }
        }
        svijetli.forEach((p, i) => {
          if (!krugovi[i]) return;
          krugovi[i].visible = true;
          krugovi[i].position.set(p.x, 0.05 + i * 0.004, p.z);
          krugovi[i].scale.setScalar(s.R);
          krugovi[i].material.opacity = i === svijetli.length - 1 ? 0.16 : 0.07;
        });
      },
    };
  },

  most(soba, g, A) {
    const m = soba.m;
    const pl = [...m.blizu, ...m.daleko].map((p) => ploca(g, A, p));
    const most = new THREE.Group();
    const [z1, z2] = ZAGONETKE.most.jama;
    const mat = new THREE.MeshLambertMaterial({ color: A.boja, transparent: true, opacity: 0.9, emissive: new THREE.Color(A.boja).multiplyScalar(0.35).getHex() });
    const n = 10;
    const daske = [];
    for (let i = 0; i < n; i++) {
      const d = new THREE.Mesh(A.G.kocka, mat);
      d.scale.set(m.most.w, 0.24, (z2 - z1) / n - 0.08);
      d.position.set(m.most.x, -0.12, z1 + ((i + 0.5) * (z2 - z1)) / n);
      daske.push(d);
      most.add(d);
    }
    g.add(most);
    // rub gdje će most biti: da se zna kamo stati
    for (const z of [z1 - 0.8, z2 + 0.8]) {
      const p = podnica(g, A.boja, 0.35);
      p.scale.set(m.most.w / 2, 0.6, 1);
      p.position.set(m.most.x, 0.06, z);
    }
    let ot = 0;
    return {
      osvjezi(c) {
        const s = c.s;
        const o = c.rijeseno || s?.o;
        ot += ((o ? 1 : 0) - ot) * Math.min(1, c.dt * 9);
        const jos = s && s.o ? s.t - c.now : 9999;
        const treperi = jos < 900 ? 0.45 + 0.4 * Math.sin(c.t * 26) : 0.92; // uskoro nestaje
        mat.opacity = Math.max(0.06, ot * treperi);
        daske.forEach((d, i) => (d.position.y = -0.12 - (1 - ot) * (1.4 + i * 0.2)));
        const psi = c.trenutna ? psiU(soba, c) : [];
        const k = s?.k || (c.n >= 4 ? 2 : 1);
        pl.forEach((p, i) => {
          p.o.visible = i % 2 < k;
          const q = i < 2 ? m.blizu[i] : m.daleko[i - 2];
          p.stanje(c.t, { ziva: c.trenutna, pritisnuta: c.trenutna && psi.some((d) => naPloci(d, q)) });
        });
      },
    };
  },

  straza(soba, g, A) {
    const m = soba.m;
    const pl = [...m.blizu, ...m.daleko].map((p) => ploca(g, A, p));
    const mat = new THREE.MeshBasicMaterial({ color: A.boja, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const zav = new THREE.Mesh(new THREE.PlaneGeometry(soba.s * 2, 4.2, 40, 1), mat);
    zav.position.set(0, 2.1, 0);
    g.add(zav);
    const poz = zav.geometry.attributes.position;
    const p = globalno(soba, 0, 0);
    const col = boxCollider(p.x, p.z, soba.s * 2, 0.5, zakret(soba), OFF, { kind: 'zavjesa' });
    A.colliders.push(col);
    const valjci = m.valjci.map((v) => {
      const o = new THREE.Group();
      const b = new THREE.Mesh(A.G.valjak, A.M.kamen);
      b.scale.set(VALJAK_R, 2, VALJAK_R);
      b.rotation.x = Math.PI / 2;
      b.castShadow = true;
      const k = new THREE.Group();
      k.add(b);
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Mesh(A.G.kocka, A.M.rub);
        const a = (i / 6) * Math.PI * 2;
        s.scale.set(0.2, 0.2, 2.06);
        s.position.set(Math.cos(a) * VALJAK_R, Math.sin(a) * VALJAK_R, 0);
        k.add(s);
      }
      k.position.y = VALJAK_R + 0.05;
      const tr = podnica(g, 0xff5a4a, 0.14);
      tr.geometry = new THREE.PlaneGeometry(1, 1);
      tr.scale.set(soba.s * 2 - 0.4, 2.1, 1);
      tr.position.set(0, 0.045, v.z);
      o.add(k);
      o.position.z = v.z;
      g.add(o);
      return { o, k, v };
    });
    let ot = 0;
    return {
      osvjezi(c) {
        const o = c.rijeseno || c.s?.o ? 1 : 0;
        ot += (o - ot) * Math.min(1, c.dt * 8);
        col.h = c.trenutna && !o ? 60 : OFF;
        zav.visible = ot < 0.97;
        const jos = c.s?.o ? c.s.t - c.now : 9999;
        mat.opacity = (1 - ot) * (0.42 + Math.sin(c.t * 3) * 0.08) + (jos < 900 ? 0.12 * (1 + Math.sin(c.t * 26)) : 0);
        if (jos < 900) zav.visible = true;
        for (let i = 0; i < poz.count; i++) poz.setZ(i, Math.sin(poz.getX(i) * 1.3 + c.t * 3) * 0.16);
        poz.needsUpdate = true;
        for (const q of valjci) {
          const x = c.rijeseno ? -11.5 : valjakX(q.v, c.now);
          q.k.rotation.z = -x / VALJAK_R;
          q.o.position.x = x;
        }
        const psi = c.trenutna ? psiU(soba, c) : [];
        const k = c.s?.k || (c.n >= 4 ? 2 : 1);
        pl.forEach((p2, i) => {
          p2.o.visible = i % 2 < k;
          const q = i < 2 ? m.blizu[i] : m.daleko[i - 2];
          p2.stanje(c.t, { ziva: c.trenutna, pritisnuta: c.trenutna && psi.some((d) => naPloci(d, q)) });
        });
      },
      ugasi: () => {},
    };
  },

  staza(soba, g, A) {
    const m = soba.m;
    const oko = promatracnica(g, A, m.blizu);
    const kraj = ploca(g, A, m.daleko, { ikona: '🏁' });
    const naPutu = new Set(m.put.map(([a, b]) => `${a},${b}`));
    const pl = [];
    for (let r = 0; r < m.redova; r++) {
      for (let s = 0; s < m.stupaca; s++) {
        const p = plocicaNa(s, r);
        const mat = new THREE.MeshLambertMaterial({ color: 0x9a93ae, transparent: true, opacity: 0.55 });
        const o = new THREE.Mesh(A.G.kocka, mat);
        o.scale.set(PLOCICA - 0.18, 0.2, PLOCICA - 0.18);
        o.position.set(p.x, -0.1, p.z);
        g.add(o);
        pl.push({ o, mat, da: naPutu.has(`${s},${r}`), red: r, f: r * 1.7 + s });
      }
    }
    const zelena = new THREE.Color(0x8cff9a);
    const siva = new THREE.Color(0x9a93ae);
    return {
      osvjezi(c) {
        const s = c.s;
        const ja = lokalno(soba, c.ja.x, c.ja.z);
        const vidim = c.trenutna && naPloci(ja, m.blizu, 1.3);
        const svima = c.rijeseno || s?.f || (s?.b || 0) > c.now;
        for (const p of pl) {
          const sj = p.da && (vidim || svima);
          p.mat.color.lerp(sj ? zelena : siva, Math.min(1, c.dt * 10));
          p.mat.emissive.setHex(sj ? 0x1f8a35 : 0x000000);
          p.mat.opacity = sj ? 0.95 : 0.4 + Math.sin(c.t * 1.4 + p.f) * 0.08;
          p.o.position.y = -0.1 + (sj ? 0 : Math.sin(c.t * 1.2 + p.f) * 0.04);
        }
        oko.stanje(c.t, { ziva: c.trenutna && !s?.f, pritisnuta: !!s?.v });
        kraj.stanje(c.t, { ziva: c.trenutna && !s?.f, pritisnuta: c.rijeseno || !!s?.f });
      },
    };
  },

  oko(soba, g, A) {
    const m = soba.m;
    const oko = promatracnica(g, A, m.oko);
    const pl = m.ploce.map((p) => ploca(g, A, p, { ikona: p.ikona, plosnata: true, boja: 0xffd27a }));
    // redoslijed iznad ploča: vidi ga samo pas na promatračnici (ili svi, nakratko, nakon laveža)
    const red = Array.from({ length: 7 }, (_, i) => {
      const s = spriteOf(glyphTexture(String(i + 1), '#1b1430', '#8fe3ff'), 0.8);
      s.visible = false;
      g.add(s);
      return s;
    });
    return {
      osvjezi(c) {
        const s = c.s;
        const slijed = s ? m.slijed[s.k] : [];
        const ja = lokalno(soba, c.ja.x, c.ja.z);
        const vidim = c.trenutna && naPloci(ja, m.oko, 1.3);
        const svi = (s?.b || 0) > c.now;
        const psi = c.trenutna ? psiU(soba, c) : [];
        red.forEach((o, i) => {
          const da = s && i < slijed.length && i >= s.n && (vidim || (svi && i === s.n));
          o.visible = !!da;
          if (da) o.position.set(m.ploce[slijed[i]].x, 2 + Math.sin(c.t * 3 + i) * 0.1, m.ploce[slijed[i]].z);
        });
        pl.forEach((p, i) => {
          const rijeseno = c.rijeseno || (s && slijed.indexOf(i) >= 0 && slijed.indexOf(i) < s.n);
          const iduca = s && slijed[s.n] === i && (vidim || svi);
          p.stanje(c.t, { ziva: !!iduca, moja: !!iduca, pritisnuta: rijeseno || psi.some((d) => naPloci(d, m.ploce[i])), novaBoja: rijeseno ? 0x7fdc6a : 0xffd27a });
        });
        oko.stanje(c.t, { ziva: c.trenutna, pritisnuta: !!s?.v });
      },
    };
  },

  teret(soba, g, A) {
    const m = soba.m;
    const kam = new THREE.Group();
    const b = new THREE.Mesh(A.G.kamen, A.M.kamen);
    b.scale.setScalar(1.95);
    b.castShadow = true;
    kam.add(b);
    const vrtnja = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), A.M.kamen);
    kam.add(vrtnja);
    g.add(kam);
    // staza i rupa
    const st = podnica(g, A.boja, 0.16);
    st.geometry = new THREE.PlaneGeometry(1, 1);
    st.scale.set(3.4, m.od - m.do, 1);
    st.position.set(m.x, 0.04, (m.od + m.do) / 2);
    const rupa = podnica(g, 0x0a0710, 0.95);
    rupa.scale.setScalar(2);
    rupa.position.set(m.x, 0.055, m.do);
    const rub = new THREE.Mesh(new THREE.RingGeometry(2, 2.35, 36), new THREE.MeshBasicMaterial({ color: A.boja, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
    rub.rotation.x = -Math.PI / 2;
    rub.position.set(m.x, 0.06, m.do);
    g.add(rub);
    // mjesta za guranje: toliko šapica koliko treba pasa
    const mj = [0, 1, 2].map(() => {
      const s = spriteOf(glyphTexture('🐾', '#ffffff'), 0.8);
      g.add(s);
      return s;
    });
    const p0 = globalno(soba, m.x, m.od);
    const col = boxCollider(p0.x, p0.z, 3, 3, zakret(soba), OFF, { kind: 'kamen' });
    A.colliders.push(col);
    let z = m.od;
    let pad = 0;
    return {
      osvjezi(c) {
        const s = c.s;
        const cilj = c.rijeseno ? m.do : s ? s.z : m.od;
        const nz = z + (cilj - z) * Math.min(1, c.dt * 8);
        kam.rotation.x += (nz - z) / 1.7;
        z = nz;
        if (c.rijeseno) pad = Math.min(1, pad + c.dt * 1.4);
        kam.position.set(m.x, 1.6 - pad * 2.6, z);
        rub.material.opacity = 0.5 + Math.sin(c.t * 4) * 0.25;
        // sudar prati kamen
        const p = globalno(soba, m.x, z);
        const dx = p.x - col.cx;
        const dz = p.z - col.cz;
        col.cx = p.x;
        col.cz = p.z;
        col.minX += dx;
        col.maxX += dx;
        col.minZ += dz;
        col.maxZ += dz;
        col.h = c.rijeseno ? OFF : 60;
        const treba = s?.t || 2;
        mj.forEach((o, i) => {
          o.visible = c.trenutna && i < treba;
          o.position.set(m.x + (i - (treba - 1) / 2) * 1.35, 0.5, z + 2.5);
          o.material.color.setHex(i < (s?.g || 0) ? 0x7fdc6a : 0xffd27a);
        });
      },
    };
  },

  ples(soba, g, A) {
    const m = soba.m;
    const pl = m.ploce.map((p) => ploca(g, A, p, { ikona: '🎵' }));
    const mjerac = kruzniMjerac(g, A);
    return {
      osvjezi(c) {
        const s = c.s;
        const cija = {};
        if (s?.m && c.now >= s.od - 600) for (const [id, i] of Object.entries(s.m)) cija[i] = id;
        const psi = c.trenutna ? psiU(soba, c) : [];
        pl.forEach((p, i) => {
          const id = cija[i];
          const pas = psi.find((d) => d.id === id);
          p.stanje(c.t, { ziva: !!id, moja: id === c.mojId, pritisnuta: c.rijeseno || !!(pas && naPloci(pas, m.ploce[i], 1.2)), novaBoja: pas?.boja ?? A.boja });
        });
        mjerac(s?.m && c.now > s.od ? Math.max(0, (s.do - c.now) / (s.do - s.od)) : 0, c.trenutna, 0xffd27a);
      },
    };
  },

  cuvar: prikazCuvara,
};

export function stup(soba, A, x, z, r) {
  const p = globalno(soba, x, z);
  A.colliders.push(circleCollider(p.x, p.z, r, soba.y + 4, { kind: 'stup' }));
}

function kristalStup(g, A, p, boja) {
  const o = new THREE.Group();
  o.position.set(p.x, 0, p.z);
  const b = new THREE.Mesh(A.G.valjak, A.M.rub);
  b.scale.set(0.6, 1.3, 0.6);
  b.position.y = 0.65;
  const mat = new THREE.MeshLambertMaterial({ color: boja, emissive: boja, flatShading: true });
  const k = new THREE.Mesh(A.G.kristal, mat);
  k.scale.set(0.5, 0.95, 0.5);
  k.position.y = 2.3;
  const h = A.aureola(boja, 4, 0.7);
  h.position.y = 2.3;
  o.add(b, k, h);
  g.add(o);
  return (t, jako) => {
    mat.emissiveIntensity = 0.1 + jako * 0.75;
    h.material.opacity = jako * 0.75;
    k.rotation.y = t * 0.8;
    k.position.y = 2.3 + Math.sin(t * 2 + p.x) * 0.08;
  };
}

// obruč u sredini sobe koji se puni (koliko još treba držati, ili koliko je vremena ostalo)
export function kruzniMjerac(g, A) {
  const N = 40;
  const mat = new THREE.MeshBasicMaterial({ color: 0x7fdc6a, transparent: true, opacity: 0.9, depthWrite: false });
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.06, 0.5), mat, N);
  const o = new THREE.Object3D();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    o.position.set(Math.sin(a) * 2.2, 0.08, -Math.cos(a) * 2.2);
    o.rotation.y = -a;
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.frustumCulled = false;
  im.count = 0;
  g.add(im);
  return (h, da, boja = 0x7fdc6a) => {
    im.visible = !!da && h > 0.01;
    im.count = Math.max(0, Math.min(N, Math.round(h * N)));
    mat.color.setHex(boja);
  };
}

// ------------------------------------------------------------------ čuvar
// Divovski pas teme: tužan leži, zainteresiran sjedi, sretan se valja.
const CUVARI = {
  opeka: { colors: { coat: 0xa8523a, light: 0xd9a07a, dark: 0x5e2c20, ear: 0x7a3a2a, eye: 0xffc14a, nose: 0x2a1512 }, look: { pattern: 'saddle', ears: 'floppy', tail: 'saber', fluff: 1.3 }, kruna: 'kocka', boja: 0xc46a4a },
  kristal: { colors: { coat: 0x6f5ac8, light: 0xc9b8ff, dark: 0x3a2a80, ear: 0x8f78ea, eye: 0x7ff0ff, nose: 0x1f1648 }, look: { pattern: 'husky', ears: 'erect', tail: 'curl', fluff: 1.2 }, kruna: 'kristal', boja: 0x8fe3ff },
  led: { colors: { coat: 0xbfe3f5, light: 0xffffff, dark: 0x5f9fc4, ear: 0x9acbe6, eye: 0x2f9fff, nose: 0x2f4a5e }, look: { pattern: 'husky', ears: 'erect', tail: 'bushy', fluff: 1.4 }, kruna: 'stozac', boja: 0xe2f8ff },
  korijen: { colors: { coat: 0x6d5232, light: 0xa8c46a, dark: 0x3d2c18, ear: 0x5a8a3a, eye: 0xc6ff6a, nose: 0x1f160c }, look: { pattern: 'patch', ears: 'floppy', tail: 'bushy', fluff: 1.45 }, kruna: 'kugla', boja: 0x6fae45 },
  mramor: { colors: { coat: 0xe2dac8, light: 0xfaf6ea, dark: 0xa89a7a, ear: 0xcdbf9f, eye: 0x2fb6b0, nose: 0x5a5040 }, look: { pattern: 'plain', ears: 'semi', tail: 'saber', fluff: 1.1 }, kruna: 'lovor', boja: 0xe3b84a },
  oblaci: { colors: { coat: 0xdfe8f8, light: 0xffffff, dark: 0x8fa3c8, ear: 0xc4d2ec, eye: 0xffd23f, nose: 0x3a4a6a }, look: { pattern: 'patch', ears: 'floppy', tail: 'curl', fluff: 1.6 }, kruna: 'kugla', boja: 0xffffff },
  vrt: { colors: { coat: 0xb98a5a, light: 0xeed3a4, dark: 0x7a5432, ear: 0x9a6c40, eye: 0x4a7a2a, nose: 0x3a2414 }, look: { pattern: 'patch', ears: 'big', tail: 'short', fluff: 1.5 }, kruna: 'list', boja: 0x63b344 },
};
const VEL = 4.4;
// Bosovi dubokih tamnica: isti rod kao čuvari, ali veći, svojih boja i sa zlatnom krunom.
const BOSOVI = {
  tvrdava: { coat: 0x5c5f68, light: 0xc9a07a, dark: 0x2c2d33, ear: 0x3d3f47, eye: 0xff8a3a },
  led: { coat: 0xf4fbff, light: 0xffffff, dark: 0x6f8fe0, ear: 0xa9c4ff, eye: 0x7a5cff },
  gljive: { coat: 0x3f5a34, light: 0xc9b27a, dark: 0x22331c, ear: 0x8a3a4a, eye: 0xffd23f },
  vrt: { coat: 0xd9b36a, light: 0xfbe9b8, dark: 0x9a6a34, ear: 0x6fae45, eye: 0x3a2414 },
  kristal: { coat: 0x2f2560, light: 0x7ff0ff, dark: 0x1a1240, ear: 0xff8fe0, eye: 0xff8fe0 },
  palaca: { coat: 0xe8c25a, light: 0xfff2c4, dark: 0x8a5a1a, ear: 0xb9862a, eye: 0x2f6fb6 },
  oluja: { coat: 0x5a6484, light: 0xe8ecff, dark: 0x2a3048, ear: 0x3d4668, eye: 0xffe45c },
};

function prikazCuvara(soba, g, A) {
  const m = soba.m;
  const bos = A.L.mjesto;
  const C = bos ? { ...CUVARI[A.L.tema], colors: { ...CUVARI[A.L.tema].colors, ...BOSOVI[bos] } } : CUVARI[A.L.tema];
  const pas = createDog({ id: `cuvar_${bos || A.L.tema}`, name: '', colors: C.colors, look: C.look }, { accent: `#${new THREE.Color(C.boja).getHexString()}` });
  pas.scale.setScalar(bos ? VEL * 1.18 : VEL);
  pas.position.set(m.cuvar.x, 0, m.cuvar.z);
  ukrasiCuvara(pas, C, A);
  if (bos) kruna(pas, A);
  g.add(pas);
  // samo bos: štit od kristala, otimači i velika škrinja kad je sve gotovo
  const crtOt = bos ? crtajOtimace(g, HRPA_BOS) : null;
  const velika = bos ? skrinja3d(soba, g, A, BOS_SKRINJA, { velika: 1.5 }) : null;
  const stit = bos ? Array.from({ length: 6 }, () => stitKristal(g, A)) : [];
  stup(soba, A, m.cuvar.x, m.cuvar.z, 2.6);
  stup(soba, A, m.cuvar.x, m.cuvar.z - 2.6, 2);
  // postolje i svjetlo
  const post = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.1, 40), A.M.rub);
  post.position.set(m.cuvar.x, 0.02, m.cuvar.z);
  post.receiveShadow = true;
  g.add(post);
  const h = A.aureola(A.boja, 13, 0.35);
  h.position.set(m.cuvar.x, 4, m.cuvar.z - 4);
  g.add(h);
  // suze i srca
  const suze = Array.from({ length: 4 }, () => {
    const s = spriteOf(glyphTexture('💧', '#9fd8ff'), 0.7);
    g.add(s);
    return s;
  });
  const srca = Array.from({ length: 6 }, () => {
    const s = spriteOf(glyphTexture('💛', '#ffd23f'), 1);
    s.visible = false;
    g.add(s);
    return s;
  });
  // znakovi igara
  const krug = podnica(g, 0x7fdc6a, 0.35);
  const krugRub = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), new THREE.MeshBasicMaterial({ color: 0x7fdc6a, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
  krugRub.rotation.x = -Math.PI / 2;
  krugRub.position.y = 0.08;
  g.add(krugRub);
  const mjesta = Array.from({ length: 6 }, () => {
    const p = ploca(g, A, { x: 0, z: 0 }, { ikona: '⭐' });
    p.o.scale.setScalar(1.25);
    return p;
  });
  const zv = m.zvona.map((p) => zvono(g, A, p));
  const valG = new THREE.InstancedMesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshLambertMaterial({ color: A.boja, emissive: new THREE.Color(A.boja).multiplyScalar(0.4).getHex() }), 3 * 80);
  valG.frustumCulled = false;
  valG.count = 0;
  g.add(valG);
  const kam = Array.from({ length: 12 }, () => {
    const sj = podnica(g, 0xff4a3a, 0.4);
    const k = new THREE.Mesh(A.G.kamen, A.M.kamen);
    k.scale.setScalar(0.95);
    k.castShadow = true;
    g.add(k);
    return { sj, k };
  });
  const O = new THREE.Object3D();
  let srcaOd = -99;
  let bilo = -1;
  let bilaZvona = {};
  return {
    osvjezi(c) {
      const s = c.s;
      const kraj = !!c.kraj;
      const rad = kraj ? 100 : s?.m || 0;
      if (rad > bilo && bilo >= 0) srcaOd = c.t;
      bilo = rad;
      const poza = kraj ? (c.now - (c.krajOd || c.now) < 3800 ? 'roll' : 'paw') : !s || s.f === 0 || rad < 34 ? 'lie' : c.t - srcaOd < 1.6 ? 'paw' : 'sit';
      pas.userData.update(c.dt, { pose: poza, wag: kraj ? 2.4 : 0.3 + rad / 60 });
      h.material.opacity = 0.2 + rad / 220;
      suze.forEach((o, i) => {
        o.visible = !kraj && rad < 34;
        const f = (c.t * 0.45 + i * 0.25) % 1;
        o.position.set(m.cuvar.x + (i % 2 ? 0.75 : -0.75), 3 - f * 2.6, m.cuvar.z + 3.2 + f * 0.4);
        o.material.opacity = 1 - f;
      });
      srca.forEach((o, i) => {
        const f = kraj ? (c.t * 0.5 + i / 6) % 1 : (c.t - srcaOd) / 1.8 - i * 0.07;
        o.visible = f > 0 && f < 1;
        if (o.visible) {
          o.position.set(m.cuvar.x + Math.sin(i * 2.1 + c.t) * 2.4, 4.4 + f * 3.4, m.cuvar.z + 1.6);
          o.material.opacity = 1 - f * f;
        }
      });
      const e = s?.e;
      if (bos) {
        crtOt(e?.v === 'lopovi' ? e.l : null, e?.v === 'lopovi' ? e.k : 0, 3, c, e?.v === 'lopovi');
        velika(kraj, !!c.otvorene?.has('bos'), c);
        stit.forEach((f, i) => f(e?.v === 'stit' ? e.a[i] : null, c));
      }
      const jos = e ? Math.max(0, (e.do - c.now) / (e.do - e.od)) : 0;
      // krug: svi unutra
      krug.visible = krugRub.visible = e?.v === 'krug';
      if (e?.v === 'krug') {
        const sve = e.n >= c.n;
        const b = sve ? 0x7fdc6a : jos < 0.35 ? 0xff7a5c : 0xffd23f;
        krug.position.set(e.x, 0.055, e.z);
        krugRub.position.set(e.x, 0.08, e.z);
        krug.scale.setScalar(Math.max(0.01, e.r * jos));
        krugRub.scale.setScalar(e.r);
        krug.material.color.setHex(b);
        krugRub.material.color.setHex(b);
      }
      // svatko na svoju zvjezdicu
      const psi = c.trenutna ? psiU(soba, c) : [];
      const parovi = e?.v === 'rasprsi' ? Object.entries(e.m) : [];
      mjesta.forEach((p, i) => {
        const [id, t] = parovi[i] || [];
        p.o.visible = !!id;
        if (!id) return;
        p.o.position.set(t.x, 0, t.z);
        const d = psi.find((q) => q.id === id);
        p.stanje(c.t, { ziva: true, moja: id === c.mojId, pritisnuta: !!d && Math.hypot(d.x - t.x, d.z - t.z) < 1.7, novaBoja: d?.boja ?? A.boja });
      });
      // zvona
      const akt = e?.v === 'zvona' ? e.a.slice(0, c.n) : [];
      zv.forEach((q, i) => {
        q.o.visible = e?.v === 'zvona' && akt.includes(i);
        const u = s?.u?.[i];
        if (u && bilaZvona[i] !== u.t) q.zazvoni();
        bilaZvona[i] = u?.t;
        if (q.o.visible) q.stanje(c.t, c.dt, { ziva: true, zvoni: !!u });
      });
      // valovi: obruč kuglica koji se širi od čuvara
      let br = 0;
      if (e?.v === 'val') {
        for (let k = 0; k < e.br; k++) {
          const r = ((c.now - e.od - k * e.raz) / 1000) * e.br_v;
          if (r < 2.4 || r > 30) continue;
          for (let i = 0; i < 80; i++) {
            const a = (i / 80) * Math.PI * 2;
            const x = m.cuvar.x + Math.sin(a) * r;
            const z = m.cuvar.z + Math.cos(a) * r;
            if (Math.abs(x) > soba.s - 0.4 || Math.abs(z) > soba.s - 0.4) continue;
            O.position.set(x, 0.3, z);
            O.scale.setScalar(0.85 + Math.sin(i * 3 + c.t * 12) * 0.2);
            O.updateMatrix();
            valG.setMatrixAt(br++, O.matrix);
          }
        }
        valG.instanceMatrix.needsUpdate = true;
      }
      valG.count = br;
      // kamenje: crveni krug raste, pa kamen padne
      kam.forEach((q, i) => {
        const k = e?.v === 'kamenje' ? e.k[i] : null;
        const dt = k ? c.now - e.od - k.t : 0;
        const da = !!k && dt > -1300 && dt < 500;
        q.sj.visible = da && dt < 60;
        q.k.visible = da && dt > -650;
        if (!da) return;
        const f = Math.min(1, (dt + 1300) / 1300);
        q.sj.position.set(k.x, 0.06, k.z);
        q.sj.scale.setScalar(KAMEN_R * (0.35 + 0.65 * f));
        q.sj.material.opacity = 0.25 + 0.4 * f;
        const y = dt < 0 ? 0.8 + (-dt / 650) ** 1 * 12 : 0.8 - (dt / 500) * 2;
        q.k.position.set(k.x, y, k.z);
        q.k.rotation.set(c.t * 5, c.t * 3, 0);
      });
    },
  };
}

export const BOS_SKRINJA = { x: 0, z: -4.4 };

function kruna(pas, A) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x6a4a00, flatShading: true });
  const k = new THREE.Group();
  const obruc = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.05, 12, 1, true), mat);
  mat.side = THREE.DoubleSide;
  k.add(obruc);
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(A.G.stozac, mat);
    s.scale.set(0.035, 0.09, 0.035);
    s.position.set(Math.cos(i * 1.047) * 0.11, 0.06, Math.sin(i * 1.047) * 0.11);
    k.add(s);
  }
  k.position.set(0, 0.235, -0.04);
  pas.userData.parts.head.add(k);
}

// kristal štita: na njemu je znak klase koja ga razbija dvaput brže
function stitKristal(g, A) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xc58bff, emissive: 0x6a3ac0, flatShading: true, transparent: true, opacity: 0.9 });
  const k = new THREE.Mesh(A.G.kristal, mat);
  const krug = podnica(g, 0xc58bff, 0.25);
  krug.scale.setScalar(1.9);
  const puni = podnica(g, 0x7fdc6a, 0.5);
  const znakovi = Object.fromEntries(Object.values(KLASE).map((K) => {
    const s = spriteOf(glyphTexture(K.icon, '#ffffff', 'rgba(24,18,40,0.82)'), 1.1);
    s.visible = false;
    g.add(s);
    return [K.id, s];
  }));
  g.add(k);
  return (q, c) => {
    const da = !!q && q.h < 1;
    k.visible = krug.visible = puni.visible = da;
    for (const [id, s] of Object.entries(znakovi)) s.visible = da && id === q.kl;
    if (!da) return;
    const tres = q.h > 0 ? Math.sin(c.t * 40) * 0.06 * q.h : 0;
    k.position.set(q.x + tres, 1.3, q.z);
    k.scale.set(0.55, 1.2 - q.h * 0.4, 0.55);
    k.rotation.y = c.t * 0.7;
    krug.position.set(q.x, 0.05, q.z);
    puni.position.set(q.x, 0.06, q.z);
    puni.scale.setScalar(Math.max(0.01, 1.9 * q.h));
    znakovi[q.kl].position.set(q.x, 3.1, q.z);
  };
}

function ukrasiCuvara(pas, C, A) {
  const P = pas.userData.parts;
  const mat = new THREE.MeshLambertMaterial({ color: C.boja, emissive: new THREE.Color(C.boja).multiplyScalar(0.25).getHex(), flatShading: true });
  const r = rnd(7);
  const dodaj = (geo, na, x, y, z, sx, sy = sx, sz = sx, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    o.rotation.set(rx, 0, rz);
    o.castShadow = true;
    na.add(o);
  };
  if (C.kruna === 'lovor') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      dodaj(A.G.kugla, P.head, Math.cos(a) * 0.17, 0.13 + Math.sin(a) * 0.02, Math.sin(a) * 0.15 - 0.01, 0.045, 0.02, 0.03);
    }
    return;
  }
  if (C.kruna === 'list') {
    for (let i = 0; i < 5; i++) dodaj(A.G.stozac, P.head, (i - 2) * 0.035, 0.26, -0.02, 0.035, 0.28, 0.02, 0, (2 - i) * 0.32);
    for (let i = 0; i < 5; i++) dodaj(A.G.kugla, P.body, (r() - 0.5) * 0.3, 0.86, -0.35 + i * 0.13, 0.05, 0.03, 0.07);
    return;
  }
  const geo = A.G[C.kruna];
  for (let i = 0; i < 9; i++) {
    const z = 0.22 - i * 0.075;
    const v = C.kruna === 'kugla' ? 0.09 + r() * 0.05 : C.kruna === 'kocka' ? 0.12 : 0.06 + r() * 0.03;
    const vis = C.kruna === 'kugla' || C.kruna === 'kocka' ? v * 0.8 : v * 3.2;
    dodaj(geo, P.body, (r() - 0.5) * 0.16, 0.9, z, v, vis, v, (r() - 0.5) * 0.5, (r() - 0.5) * 0.6);
  }
  for (const x of [-0.07, 0, 0.07]) dodaj(geo, P.head, x, 0.2, -0.03, 0.035, C.kruna === 'kugla' ? 0.035 : 0.1, 0.035, 0, -x * 3);
}
