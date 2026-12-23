// Zajednička događanja u Brodu, strana igrača: pozornica (postoji samo od poziva do kraja), potezi
// psa i tekst na traci. Pravila su u gradska-podaci.js, a sve zajedničko (nagrada, škrinja, ploča,
// poruke sa servera) u dogadanja.js. `d` je Dogadanja, `P` je pozornica: dijelovi koji se miču.
import * as THREE from 'three';
import { textBoard } from './papuk.js';
import { circleCollider } from './physics.js';
import { BOJE } from './dogadanja-podaci.js';
import {
  KOLO, koloNa, uSvjetlu, BUBNJEVI, BUBANJ, bubnjeviNa, bubanjNa, brojUdarca, VRANE, vrana, vraneNa, SPLAV, rukNa, uzKonop, PLOCA_BROD,
} from './gradska-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjajni = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const dio = (g, geo, mat, x = 0, y = 0, z = 0, rot = null, sjena = true) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  m.castShadow = sjena;
  m.receiveShadow = sjena;
  g.add(m);
  return m;
};
const LEZI = [-Math.PI / 2, 0, 0];
const VESELE = [0xff5a5a, 0xffd23f, 0x4fc45a, 0x4a90ff, 0xff7ac8];

/** Zastavice na uzici od (x1, z1) do (x2, z2), na visini y. */
function zastavice(g, x1, z1, x2, z2, y, n = 9) {
  const geo = new THREE.ConeGeometry(0.2, 0.42, 3);
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    const o = dio(g, geo, VESELE[i % VESELE.length], x1 + (x2 - x1) * k, y - Math.sin(k * Math.PI) * 0.55, z1 + (z2 - z1) * k, [Math.PI, Math.atan2(x2 - x1, z2 - z1), 0], false);
    o.scale.z = 0.25;
  }
}

// ------------------------------------------------------------------ vrana
let vranaDijelovi = null;
/** Vrana gleda prema +z. userData: krila, glava. */
function napraviVranu() {
  vranaDijelovi ??= {
    crno: lam(0x23232c), sivo: lam(0x4a4a58), kljun: lam(0xe8a23a), oko: lam(0xffffff), mrkva: lam(0xff8a2a), list: lam(0x4fae4a),
    tijelo: new THREE.SphereGeometry(0.34, 12, 9), glava: new THREE.SphereGeometry(0.21, 10, 8), kljunG: new THREE.ConeGeometry(0.075, 0.3, 6),
    krilo: new THREE.BoxGeometry(0.62, 0.05, 0.36).translate(0.31, 0, 0), rep: new THREE.BoxGeometry(0.26, 0.05, 0.42), okoG: new THREE.SphereGeometry(0.05, 6, 5),
    mrkvaG: new THREE.ConeGeometry(0.08, 0.36, 7), listG: new THREE.ConeGeometry(0.07, 0.18, 5), prsten: new THREE.RingGeometry(0.75, 0.98, 26), krug: sjajni(0xffe27a, 0.75),
  };
  const V = vranaDijelovi;
  const g = new THREE.Group();
  const ptica = new THREE.Group();
  g.add(ptica);
  dio(ptica, V.tijelo, V.crno, 0, 0.4, 0).scale.set(0.8, 0.85, 1.2);
  dio(ptica, V.rep, V.crno, 0, 0.42, -0.5, [0.25, 0, 0], false);
  const glava = new THREE.Group();
  glava.position.set(0, 0.72, 0.3);
  ptica.add(glava);
  dio(glava, V.glava, V.sivo, 0, 0, 0, null, false);
  dio(glava, V.kljunG, V.kljun, 0, -0.02, 0.28, [Math.PI / 2, 0, 0], false);
  for (const s of [-1, 1]) dio(glava, V.okoG, V.oko, s * 0.13, 0.07, 0.14, null, false);
  dio(glava, V.mrkvaG, V.mrkva, 0.08, -0.05, 0.42, [0, 0, 1.45], false);
  dio(glava, V.listG, V.list, 0.32, -0.02, 0.42, [0, 0, -1.4], false);
  const krila = [1, -1].map((s) => {
    const k = new THREE.Group();
    k.position.set(s * 0.2, 0.52, 0);
    k.scale.x = s;
    dio(k, V.krilo, V.crno, 0, 0, 0, null, false);
    ptica.add(k);
    return k;
  });
  const krug = dio(g, V.prsten, V.krug, 0, 0.12, 0, LEZI, false);
  g.userData = { ptica, glava, krila, krug };
  return g;
}

export const GRAD = {
  // ================================================================ Brodsko kolo
  kolo: {
    gradi(g) {
      const P = { svjetla: [], note: [] };
      dio(g, new THREE.RingGeometry(KOLO.od, KOLO.do, 72), sjajni(0x7a3a2a, 0.3), 0, 0.1, 0, LEZI, false);
      for (const r of [KOLO.od, KOLO.do]) dio(g, new THREE.RingGeometry(r - 0.07, r + 0.07, 72), sjajni(0xffe2a0, 0.9), 0, 0.115, 0, LEZI, false);
      P.luk = sjajni(0xffd23f, 0.5);
      for (let i = 0; i < KOLO.svjetala; i++) {
        const o = new THREE.Group();
        dio(o, new THREE.RingGeometry(KOLO.od, KOLO.do, 20, 1, -KOLO.luk, KOLO.luk * 2), P.luk, 0, 0.13, 0, LEZI, false);
        // strelica pokazuje kamo kolo ide
        const s = dio(o, new THREE.ConeGeometry(0.42, 0.95, 3), sjajni(0xffffff, 0.9), KOLO.r, 0.18, 0, [Math.PI / 2, 0, 0], false);
        s.scale.z = 0.12;
        const n = dio(o, new THREE.OctahedronGeometry(0.3), lam(VESELE[i], { emissive: VESELE[i], emissiveIntensity: 0.45 }), KOLO.r, 3, 0, null, false);
        P.note.push(n);
        P.svjetla.push({ o, s });
        g.add(o);
      }
      // četiri stupa sa zastavicama uz rub, izvan staze
      const kut = [0.75, 2.4, 3.9, 5.5].map((a) => [Math.cos(a) * 9.4, Math.sin(a) * 9.4]);
      kut.forEach(([x, z]) => dio(g, new THREE.CylinderGeometry(0.07, 0.09, 4.4, 7), 0xf7efe2, x, 2.2, z));
      kut.forEach(([x, z], i) => zastavice(g, x, z, ...kut[(i + 1) % 4], 4.3));
      return P;
    },
    slika(d, P, t) {
      const k = koloNa(t);
      const korak = (Math.PI * 2) / KOLO.svjetala;
      P.svjetla.forEach(({ o, s }, i) => {
        o.rotation.y = -(k.kut + i * korak);
        s.visible = !k.hop;
        s.rotation.x = (k.smjer * Math.PI) / 2;
      });
      P.luk.color.setHex(k.hop ? 0x6dff8a : 0xffd23f);
      P.luk.opacity = 0.42 + Math.abs(Math.sin(t * Math.PI * 1.25)) * 0.25;
      P.note.forEach((n, i) => {
        n.position.y = 2.7 + Math.abs(Math.sin(t * Math.PI * 1.25 + i)) * (k.hop ? 1.1 : 0.45);
        n.rotation.y = t * 3;
      });
    },
    tick(d, dt, t) {
      const R = d.R;
      const g = d.g;
      const k = koloNa(t);
      const p = d.kod();
      if (d.naIgralistu(8)) {
        const takt = Math.floor(t / 0.4);
        if (takt !== R.takt) {
          R.takt = takt;
          if (!k.hop) {
            d.ton([392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784, 659, 587, 494, 440][(takt + k.stih * 4) % 16], 0.17, 'triangle', 0.075);
            if (takt % 2 === 0) d.ton(98, 0.12, 'sine', 0.14, 0, -40);
          }
        }
        if (k.hop && R.stanka !== k.stih) {
          R.stanka = k.stih;
          [523, 659, 784].forEach((f, i) => d.ton(f, 0.16, 'square', 0.05, i * 0.07));
        }
      }
      const r = Math.hypot(p.x, p.z);
      if (k.hop) {
        // skok se pamti: zadnji korak u kolu mogao je biti trenutak prije stanke
        if (!g.grounded && r < KOLO.do + 1) R.skocio = k.stih;
        if (R.skocio === k.stih && !R.uzeto.has(k.stih) && d.posao(1 + k.stih)) {
          R.uzeto.add(k.stih);
          d.prasak(g.pos.x, g.pos.y + 0.8, g.pos.z, 0x6dff8a, 20, 3.4);
          d.ton(1046, 0.25, 'triangle', 0.13);
        }
        return;
      }
      R.usvjetlu = uSvjetlu(p.x, p.z, t);
      // korak se prizna kad pas pola sekunde pleše u svjetlu, a ne kad samo protrči kroz njega
      R.plese = R.usvjetlu ? (R.plese || 0) + dt : 0;
      if (R.plese > 0.5 && d.posao(0)) {
        d.ton(784, 0.12, 'triangle', 0.1);
        d.prasak(g.pos.x, g.pos.y + 0.4, g.pos.z, 0xffd23f, 9, 2.2);
      }
    },
    hud(d, t) {
      const k = koloNa(t);
      if (k.hop) return { b: d.R.uzeto.has(k.stih) ? 'Hop! 🎶' : 'SKOČI! [Skok]', ok: true };
      return { m: d.R.usvjetlu ? 'Plešeš! Ostani u svjetlu' : 'Stani u svjetlo i trči s njim', ok: d.R.usvjetlu };
    },
  },

  // ================================================================ Bubnjevi Tvrđave
  bubnjevi: {
    gradi(g) {
      const P = { bubnjevi: [] };
      dio(g, new THREE.RingGeometry(8.2, 8.5, 64), sjajni(0xffe2a0, 0.85), 0, 0.1, 0, LEZI, false);
      BUBNJEVI.forEach((b, i) => {
        const o = new THREE.Group();
        o.position.set(b.x, 0, b.z);
        const koza = lam(0xfff3da, { emissive: BOJE[i].hex, emissiveIntensity: 0.12 });
        dio(o, new THREE.CylinderGeometry(BUBANJ.r - 0.1, BUBANJ.r - 0.25, 0.26, 28), BOJE[i].hex, 0, 0.13, 0);
        const lice = dio(o, new THREE.CylinderGeometry(BUBANJ.r - 0.32, BUBANJ.r - 0.32, 0.03, 28), koza, 0, 0.275, 0, null, false);
        dio(o, new THREE.TorusGeometry(BUBANJ.r - 0.2, 0.07, 6, 30), 0xe0b04a, 0, 0.26, 0, [Math.PI / 2, 0, 0], false);
        dio(o, new THREE.CircleGeometry(0.62, 24), sjajni(BOJE[i].hex, 0.95), 0, 0.3, 0, LEZI, false);
        const stup = dio(o, new THREE.CylinderGeometry(1.15, 1.35, 7, 20, 1, true), sjajni(BOJE[i].hex, 0), 0, 3.7, 0, null, false);
        g.add(o);
        P.bubnjevi.push({ o, koza, lice, stup, udar: 0 });
      });
      for (const s of [-1, 1]) {
        dio(g, new THREE.CylinderGeometry(0.06, 0.08, 4, 7), 0x6b4a30, s * 6.6, 2, -7);
        for (const y of [0, 1]) dio(g, new THREE.BoxGeometry(1.5, 0.55, 0.05), y ? 0xf7efe2 : 0xb3372c, s * 6.6 + 0.78, 3.6 - y * 0.55, -7, null, false);
      }
      return P;
    },
    slika(d, P, t, dt) {
      const R = d.R;
      const q = R && bubnjeviNa(R.seme, t);
      P.bubnjevi.forEach((b, i) => {
        // tko zapne, nakon tri sekunde vidi koji je bubanj na redu
        const pomoc = q?.faza === 'ponovi' && R.red < q.niz.length && t - (R.zadnjiUdar || 0) > 3 && q.niz[R.red] === i ? 0.35 + Math.sin(t * 7) * 0.2 : 0;
        const cilj = Math.max(q?.svijetli === i ? 1 : 0, pomoc, b.udar);
        b.udar = Math.max(0, b.udar - dt * 2.5);
        b.koza.emissiveIntensity = 0.12 + cilj * 0.9;
        b.stup.material.opacity = cilj * 0.42;
        b.stup.visible = cilj > 0.02;
        b.o.scale.y = 1 - b.udar * 0.3;
      });
    },
    tick(d, dt, t) {
      const R = d.R;
      const q = bubnjeviNa(R.seme, t);
      const p = d.kod();
      if (R.runda !== q.runda) {
        R.runda = q.runda;
        R.red = 0;
        // zakasnio ili se vratio usred runde: nastavlja od zadnjeg priznatog udarca
        while (R.red < q.niz.length && R.uzeto.has(brojUdarca(q.runda, R.red))) R.red++;
        R.zadnjiUdar = t;
      }
      const tu = d.naIgralistu(6);
      if (q.svijetli !== R.svijetli) {
        R.svijetli = q.svijetli;
        if (q.svijetli >= 0 && tu) this.zvuk(d, q.svijetli);
      }
      if (q.faza !== R.faza) {
        R.faza = q.faza;
        R.zadnjiUdar = t;
        if (q.faza === 'ponovi') R.na = -1; // tko već stoji na pravom bubnju, odmah je udario
      }
      if (q.faza !== 'ponovi' || !d.g.grounded) return;
      const na = bubanjNa(p.x, p.z);
      if (na !== R.na) {
        R.na = na;
        if (na < 0 || R.red >= q.niz.length) return;
        d.poz.P.bubnjevi[na].udar = 1;
        R.zadnjiUdar = t;
        if (na !== q.niz[R.red]) {
          d.ton(150, 0.3, 'square', 0.07, 0, -60);
          return;
        }
        R.salji = brojUdarca(q.runda, R.red);
        R.red++;
        this.zvuk(d, na);
        d.prasak(d.g.pos.x, d.g.pos.y + 0.6, d.g.pos.z, BOJE[na].hex, 14, 3);
        if (R.red === q.niz.length) [523, 659, 784, 1046].forEach((f, i) => d.ton(f, 0.16, 'triangle', 0.12, 0.15 + i * 0.08));
      }
      if (R.salji != null && d.posao(R.salji)) {
        R.uzeto.add(R.salji);
        R.salji = null;
      }
    },
    zvuk(d, i) {
      d.ton([110, 147, 196, 262][i], 0.35, 'sine', 0.26, 0, -30);
      d.ton([330, 440, 587, 784][i], 0.28, 'triangle', 0.1);
    },
    hud(d, t) {
      const R = d.R;
      const q = bubnjeviNa(R.seme, t);
      if (q.faza === 'slusaj') return { b: `👀 Gledaj i pamti${q.svijetli >= 0 ? ` ${BOJE[q.svijetli].icon}` : '…'}` };
      if (R.red >= q.niz.length) return { b: 'Bravo! 🥁 Slijedi nova pjesma', ok: true };
      return { b: `Tvoj red: ${q.niz.map((n, i) => (i < R.red ? BOJE[n].icon : '⚪')).join(' ')}`, m: 'Stani na bubnjeve istim redom' };
    },
  },

  // ================================================================ Vrane u Vrtu
  vrane: {
    gradi: () => ({}),
    slika() {},
    stvori(d) {
      d.R.vrane = new Map();
    },
    tick(d, dt, t) {
      const R = d.R;
      const a = d.A;
      const p = d.kod();
      const sada = new Set(vraneNa(t));
      for (const [i, q] of R.vrane) {
        if (q.bjezi == null && sada.has(i)) continue;
        q.bjezi ??= t;
        if (t - q.bjezi < 1.8) continue;
        q.o.removeFromParent();
        R.vrane.delete(i);
      }
      for (const i of sada) {
        if (R.vrane.has(i) || R.uzeto.has(i)) continue;
        const q = { ...vrana(R.seme, i), o: napraviVranu() };
        d.grupa.add(q.o);
        R.vrane.set(i, q);
      }
      let naj = null;
      for (const q of R.vrane.values()) {
        const u = q.o.userData;
        const s = t - q.t;
        const leti = s < VRANE.leti;
        const bjezi = q.bjezi != null;
        const k = bjezi ? (t - q.bjezi) / 1.8 : leti ? 1 - s / VRANE.leti : 0;
        const dalje = k * 16;
        const smjer = q.kut + (bjezi ? 0 : Math.PI);
        q.o.position.set(a.x + q.x + Math.sin(smjer) * dalje, d.tlo(q.x, q.z), a.z + q.z + Math.cos(smjer) * dalje);
        q.o.rotation.y = bjezi || leti ? q.kut : q.kut + Math.sin(t * 0.7 + q.i) * 0.6;
        const zrak = bjezi || leti;
        u.ptica.position.y = k * 8;
        u.krila.forEach((o) => (o.rotation.z = (o.scale.x > 0 ? 1 : -1) * (zrak ? Math.sin(t * 22) * 0.9 : -1.25)));
        u.glava.rotation.x = zrak ? 0 : Math.max(0, Math.sin(t * 5 + q.i * 2)) * 0.9;
        const dd = Math.hypot(p.x - q.x, p.z - q.z);
        const dohvat = !zrak && dd < VRANE.doseg;
        u.krug.visible = !zrak;
        u.krug.scale.setScalar(dohvat ? 1.15 + Math.sin(t * 12) * 0.12 : 0.8);
        if (dohvat && (!naj || dd < naj.dd)) naj = { q, dd };
      }
      R.blizu = naj?.q || null;
      if (R.blizu && t > (R.grakce || 0)) {
        R.grakce = t + 3.5;
        for (const i of [0, 1]) d.ton(520, 0.13, 'sawtooth', 0.03, i * 0.2, -180);
      }
    },
    laj(d) {
      const R = d.R;
      const q = R.blizu;
      if (!q || q.bjezi != null || !d.posao(q.i)) return;
      R.uzeto.add(q.i);
      R.blizu = null;
      q.bjezi = d.t;
      // odleti od psa, a ne preko njega
      q.kut = Math.atan2(q.x - d.kod().x, q.z - d.kod().z);
      d.ton(620, 0.12, 'sawtooth', 0.05, 0.05, -240);
      d.ton(880, 0.2, 'triangle', 0.1, 0.12);
      d.prasak(d.A.x + q.x, d.tlo(q.x, q.z) + 0.7, d.A.z + q.z, 0x3a3a48, 12, 2.6);
    },
    hud: (d) => (d.R.blizu ? { m: 'Sad zalaj! [B]', ok: true } : { m: 'Dotrči do vrane' }),
    cilj(d) {
      const p = d.kod();
      let naj = null;
      for (const q of d.R.vrane?.values() || []) {
        if (q.bjezi != null || d.t - q.t < VRANE.leti) continue;
        const dd = Math.hypot(p.x - q.x, p.z - q.z);
        if (!naj || dd < naj.dd) naj = { x: q.x, z: q.z, dd, label: 'vrana' };
      }
      return naj;
    },
  },

  // ================================================================ Povuci splav
  splav: {
    gradi(g, W, a) {
      const voda = W.waterSurfaceAt(a.x, a.z + 12);
      const P = { voda, z: SPLAV.od };
      const splav = new THREE.Group();
      for (let i = -3; i <= 3; i++) dio(splav, new THREE.CylinderGeometry(0.38, 0.38, 6.4, 10), i % 2 ? 0x8a6238 : 0x9c7244, i * 0.78, 0.1, 0, [Math.PI / 2, 0, 0]);
      for (const z of [-2.3, 2.3]) dio(splav, new THREE.BoxGeometry(5.6, 0.16, 0.36), 0x6b4a30, 0, 0.52, z);
      const bundeva = new THREE.SphereGeometry(0.62, 12, 8);
      [[-1.5, -1], [0.1, -1.3], [1.6, -0.7], [-0.9, 0.4], [0.9, 0.6], [-1.7, 1.6], [0, 1.7], [1.7, 1.8]].forEach(([x, z], i) => {
        const b = dio(splav, bundeva, i % 3 ? 0xf08a2a : 0xe06a1a, x, 0.98, z);
        b.scale.set(1, 0.76, 1);
        dio(splav, new THREE.CylinderGeometry(0.06, 0.09, 0.26, 6), 0x5a7a3a, x, 1.5, z, null, false);
      });
      dio(splav, new THREE.CylinderGeometry(0.07, 0.09, 3.6, 7), 0x6b4a30, 2.3, 2.2, 2.4);
      dio(splav, new THREE.BoxGeometry(1.3, 0.8, 0.05), 0xc4553f, 1.6, 3.5, 2.4, null, false);
      g.add(splav);
      P.splav = splav;
      dio(g, new THREE.CylinderGeometry(0.22, 0.28, 1.5, 10), 0x6b4a30, 0, 0.75, SPLAV.stup);
      dio(g, new THREE.TorusGeometry(0.27, 0.07, 6, 16), 0xd8b87a, 0, 0.9, SPLAV.stup, [Math.PI / 2, 0, 0], false);
      P.uzeMat = lam(0xd8b87a, { emissive: 0x3ee06a, emissiveIntensity: 0 });
      P.uze = dio(g, new THREE.CylinderGeometry(0.075, 0.075, 1, 7).rotateX(Math.PI / 2), P.uzeMat);
      P.staza = sjajni(0xffd23f, 0.22);
      dio(g, new THREE.PlaneGeometry(SPLAV.konop * 2, 11.6), P.staza, 0, 0.1, 0.4, LEZI, false);
      P.krug = dio(g, new THREE.RingGeometry(0.86, 1, 40), sjajni(0xffffff, 0.8), 0, 0.14, 1, LEZI, false);
      return P;
    },
    slika(d, P, t, dt) {
      const e = d.e;
      const cilj = SPLAV.od + (SPLAV.do - SPLAV.od) * (e.faza === 'najava' ? 0 : Math.min(1, e.n / e.cilj));
      P.z += (cilj - P.z) * Math.min(1, dt * 2.2);
      P.splav.position.set(0, P.voda - 0.05 + Math.sin(d.g.time * 1.3) * 0.07, P.z);
      P.splav.rotation.z = Math.sin(d.g.time * 0.9) * 0.03;
      const q = e.faza === 'traje' ? rukNa(t) : { ruk: false, k: 0 };
      // uže ide od stupa do splavi i zategne se na RUK
      const z1 = SPLAV.stup;
      const z2 = P.z - 3.1;
      const y1 = 0.9;
      const y2 = P.voda + 0.6;
      P.uze.position.set(q.ruk ? Math.sin(t * 60) * 0.04 : 0, (y1 + y2) / 2, (z1 + z2) / 2);
      P.uze.scale.z = Math.hypot(z2 - z1, y2 - y1);
      P.uze.rotation.x = Math.atan2(y1 - y2, z2 - z1);
      P.uzeMat.emissiveIntensity = q.ruk ? 1 : 0;
      P.staza.color.setHex(q.ruk ? 0x3ee06a : 0xffd23f);
      P.staza.opacity = q.ruk ? 0.5 : 0.2;
      P.krug.scale.setScalar(q.ruk ? 1 : 1 + (1 - q.k) * 1.7);
      P.krug.material.color.setHex(q.ruk ? 0x3ee06a : 0xffffff);
      P.krug.visible = e.faza === 'traje';
    },
    tick(d, dt, t) {
      const R = d.R;
      const q = rukNa(t);
      const p = d.kod();
      R.uz = uzKonop(p.x, p.z);
      if (d.naIgralistu(6)) {
        if (R.zamah !== q.i) {
          R.zamah = q.i;
          d.ton(196, 0.45, 'sawtooth', 0.035, 0, 90); // „Heeej…”
        }
        if (q.ruk && R.cuo !== q.i) {
          R.cuo = q.i;
          d.ton(392, 0.22, 'square', 0.08);
          d.ton(98, 0.2, 'sine', 0.2);
        }
      }
    },
    povuci(d) {
      const R = d.R;
      const q = rukNa(d.t);
      if (R.uzeto.has(q.i)) return;
      if (!q.ruk) {
        // prerano povučeno: taj zamah propada, da se ne isplati samo lupati po tipki
        if (R.rano === q.i) return;
        R.rano = q.i;
        d.ton(170, 0.2, 'triangle', 0.1, 0, -50);
        if (!R.savjet) d.toast('🛶', 'Prerano!', 'Pričekaj da konop pozeleni i čuješ RUK. Tek tada povuci.', 3500);
        R.savjet = true;
        return;
      }
      if (R.rano === q.i || !d.posao(q.i)) return;
      R.uzeto.add(q.i);
      d.g.audio.pickup();
      d.prasak(d.g.pos.x, d.g.pos.y + 0.5, d.g.pos.z, 0x6dff8a, 14, 2.8);
      // pas se od napora pomakne korak unatrag, od rijeke
      d.g.vel.z -= 2.4;
    },
    radnje(d) {
      return d.R.uz ? [{ d: 0.6, prompt: 'povuci konop', run: () => this.povuci(d) }] : [];
    },
    hud(d, t) {
      const R = d.R;
      if (!R.uz) return { m: 'Stani uz konop' };
      const q = rukNa(t);
      if (R.uzeto.has(q.i)) return { m: 'Tako je! Čekaj idući RUK' };
      if (R.rano === q.i) return { m: 'Prerano. Čekaj idući RUK' };
      return q.ruk ? { b: 'RUUUK! [E]', ok: true } : { m: 'Heeej… pripremi se' };
    },
    cilj: (d) => (d.R.uz ? null : { x: 0, z: 1, label: 'konop' }),
  },
};

/** Ploča događanja na Trgu: jedina stvar koja u gradu stoji stalno. */
export function addGradskaPloca(w) {
  const { x, z, ry } = PLOCA_BROD;
  const g = new THREE.Group();
  g.name = 'ploca_dogadanja_brod';
  g.position.set(x, w.groundHeight(x, z), z);
  g.rotation.y = ry;
  for (const s of [-1, 1]) dio(g, new THREE.CylinderGeometry(0.09, 0.12, 2.7, 7), 0x6b4a2e, s * 1.15, 1.35, 0);
  dio(g, new THREE.BoxGeometry(2.7, 1.5, 0.12), 0x6b4a2e, 0, 1.7, 0);
  const lice = dio(g, new THREE.PlaneGeometry(2.5, 1.3), textBoard(['📯 ŠTO SE DOGAĐA?', '🎻 🥁 🥕 🛶'], { w: 2.5, h: 1.3, bg: '#1f5a6a' }), 0, 1.7, 0.07, null, false);
  lice.receiveShadow = false;
  dio(g, new THREE.BoxGeometry(3.1, 0.12, 0.6), 0xd0402a, 0, 2.75, 0);
  w.root.add(g);
  for (const s of [-1.1, 0, 1.1]) w.colliders.push(circleCollider(x + Math.cos(ry) * s, z - Math.sin(ry) * s, 0.35, 2.7));
}
