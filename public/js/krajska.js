// Događanja u krajevima, strana igrača: Klarin pašnjak na Gajni, proplanak Domaćih u Šumi
// Striborovoj, Rezikina kaca u Vinogorju i Ježev proplanak na Dilju, i ono što od njih ostaje u
// svijetu (Perkina slika, Toporkovi fenjeri, bačvice soka i ježeve kućice). Pravila su u
// krajska-podaci.js, a zajedničko u dogadanja.js. Oblik objekata je isti kao u gradska.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { pticaBare } from './krajevi-zivotinje.js';
import {
  CAPLJA, capljaNa, pero, peraNa, PERO_OD, DOMACI, domaciNa, domaciZivi, STALAK, FENJERI, PRAG,
  KACA, hrpaGrozda, hrpeNa, zreloOd, JEZEVI, LISCE, hrpaJezica, jezeviNa, BACVICE, JEZEVE_KUCICE, IGRALISTA_KRAJA,
} from './krajska-podaci.js';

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

/** Obruč koji leži na neravnom tlu: svaka točka prati visinu terena. */
function obrucNaTlu(g, W, a, od, do_, mat, dy = 0.17) {
  const geo = new THREE.RingGeometry(od, do_, 120, 1).rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, W.groundHeight(a.x + p.getX(i), a.z + p.getZ(i)) + dy);
  return dio(g, geo, mat, 0, 0, 0, null, false);
}

// ------------------------------------------------------------------ pero
let P = null;
function napraviPero(i) {
  P ??= {
    list: new THREE.SphereGeometry(0.3, 10, 6).scale(0.42, 0.12, 1.25), drska: new THREE.CylinderGeometry(0.018, 0.028, 0.95, 5).rotateX(Math.PI / 2),
    boje: [0xffffff, 0xa9c4dd, 0xffd9a0].map((b) => lam(b, { emissive: b, emissiveIntensity: 0.28 })), drskaM: lam(0xf4ead2),
    prsten: new THREE.RingGeometry(0.62, 0.8, 24), krug: sjajni(0xffffff, 0.7),
  };
  const g = new THREE.Group();
  const o = new THREE.Group();
  g.add(o);
  dio(o, P.list, P.boje[i % 3], 0, 0, 0.1);
  dio(o, P.drska, P.drskaM, 0, 0, -0.32, null, false);
  const krug = dio(g, P.prsten, P.krug, 0, 0.1, 0, LEZI, false);
  g.userData = { o, krug };
  return g;
}

// ------------------------------------------------------------------ Domaći
let D = null;
const PLAMEN = [[0xff5a2a, 0xffb03a], [0xff8a1e, 0xffe06a], [0xe8402a, 0xff8a3a]];
/** Duh ognjišta gleda prema +z: tijelo od plamena, velike oči i kapa koja treperi. */
function napraviDomaceg(i) {
  D ??= {
    tijelo: new THREE.SphereGeometry(0.34, 14, 10), kapa: new THREE.ConeGeometry(0.25, 0.62, 9).translate(0, 0.31, 0), noga: new THREE.SphereGeometry(0.11, 8, 6),
    ruka: new THREE.SphereGeometry(0.09, 8, 6), oko: new THREE.SphereGeometry(0.095, 9, 7), zjena: new THREE.SphereGeometry(0.05, 7, 5), usta: new THREE.TorusGeometry(0.1, 0.022, 5, 10, Math.PI),
    bijelo: new THREE.MeshBasicMaterial({ color: 0xffffff }), crno: new THREE.MeshBasicMaterial({ color: 0x2a1410 }),
    boje: PLAMEN.map(([a, b]) => [lam(a, { emissive: a, emissiveIntensity: 0.55 }), lam(b, { emissive: b, emissiveIntensity: 0.75 })]),
    sjaj: new THREE.CircleGeometry(0.95, 24), sjajM: sjajni(0xffa03a, 0.3),
  };
  const [a, b] = D.boje[i % 3];
  const g = new THREE.Group();
  const o = new THREE.Group();
  g.add(o);
  dio(o, D.tijelo, a, 0, 0.42, 0).scale.set(1, 1.05, 0.92);
  const kapa = dio(o, D.kapa, b, 0, 0.66, -0.03, null, false);
  for (const s of [-1, 1]) {
    dio(o, D.noga, b, s * 0.15, 0.1, 0.05, null, false);
    dio(o, D.ruka, b, s * 0.37, 0.5, 0.06, null, false);
    dio(o, D.oko, D.bijelo, s * 0.13, 0.52, 0.27, null, false);
    dio(o, D.zjena, D.crno, s * 0.13, 0.52, 0.345, null, false);
  }
  dio(o, D.usta, D.crno, 0, 0.38, 0.315, [0, 0, Math.PI], false);
  const sjaj = dio(g, D.sjaj, D.sjajM, 0, 0.1, 0, LEZI, false);
  g.userData = { o, kapa, sjaj };
  return g;
}

// ------------------------------------------------------------------ grožđe i osa
let G = null;
const BOBE = Array.from({ length: 22 }, (_, i) => {
  const kat = i < 11 ? 0 : i < 18 ? 1 : 2;
  const [n, r] = [[11, 0.68], [7, 0.42], [4, 0.17]][kat];
  const a = (i / n) * Math.PI * 2 + kat;
  return [Math.cos(a) * r, 0.17 + kat * 0.24, Math.sin(a) * r];
});
/** Hrpa grožđa: ljubičasta ili zelena, s listom i peteljkom na vrhu. */
function napraviHrpuGrozda(h) {
  G ??= {
    boba: new THREE.SphereGeometry(0.23, 9, 7), list: new THREE.CircleGeometry(0.3, 6), peteljka: new THREE.CylinderGeometry(0.035, 0.05, 0.36, 5),
    boje: [0x7a3aa8, 0x9bc84a, 0x5a2f8f].map((b) => lam(b, { emissive: b, emissiveIntensity: 0.22 })), listM: lam(0x4f8f3a, { side: THREE.DoubleSide }), peteljkaM: lam(0x7a5a34),
    prsten: new THREE.RingGeometry(1.05, 1.25, 28), krug: sjajni(0xffffff, 0.75), cekaj: sjajni(0xff5a3a, 0.8),
    osa: new THREE.SphereGeometry(0.2, 10, 8).scale(0.8, 0.8, 1.35), pruga: new THREE.TorusGeometry(0.16, 0.035, 5, 14), krilo: new THREE.CircleGeometry(0.2, 10).scale(1.3, 0.7, 1),
    osaM: lam(0xffc62a, { emissive: 0xffc62a, emissiveIntensity: 0.35 }), crno: lam(0x241a14), kriloM: sjajni(0xffffff, 0.65),
  };
  const g = new THREE.Group();
  const o = new THREE.Group();
  o.rotation.y = h.kut;
  g.add(o);
  const bobe = new THREE.InstancedMesh(G.boba, G.boje[h.i % 3], BOBE.length);
  const m = new THREE.Matrix4();
  BOBE.forEach(([x, y, z], i) => bobe.setMatrixAt(i, m.makeTranslation(x, y, z)));
  bobe.castShadow = true;
  bobe.frustumCulled = false;
  o.add(bobe);
  dio(o, G.peteljka, G.peteljkaM, 0, 0.98, 0, null, false);
  dio(o, G.list, G.listM, 0.24, 0.92, 0, [-1.1, 0.4, 0], false);
  const krug = dio(g, G.prsten, h.osa ? G.cekaj : G.krug, 0, 0.09, 0, LEZI, false);
  let osa = null;
  if (h.osa) {
    osa = new THREE.Group();
    dio(osa, G.osa, G.osaM, 0, 0, 0, null, false);
    for (const z of [-0.1, 0.06]) dio(osa, G.pruga, G.crno, 0, 0, z, null, false);
    for (const s of [-1, 1]) {
      dio(osa, G.krilo, G.kriloM, s * 0.2, 0.17, 0, [-Math.PI / 2, 0, s * 0.5], false);
      dio(osa, G.boba, G.crno, s * 0.07, 0.05, 0.24, null, false).scale.setScalar(0.17);
    }
    osa.scale.setScalar(1.5);
    g.add(osa);
  }
  g.userData = { o, krug, osa };
  return g;
}

// ------------------------------------------------------------------ jež
let J = null;
/** Jež gleda prema +z. Isti je u lišću i pred svojom kućicom. */
function napraviJeza() {
  J ??= {
    tijelo: new THREE.SphereGeometry(0.34, 14, 10).scale(0.95, 0.8, 1.15), bodlja: new THREE.ConeGeometry(0.045, 0.24, 5).translate(0, 0.1, 0),
    lice: new THREE.ConeGeometry(0.2, 0.38, 10).rotateX(Math.PI / 2), nos: new THREE.SphereGeometry(0.055, 8, 6), oko: new THREE.SphereGeometry(0.04, 7, 5), uho: new THREE.SphereGeometry(0.07, 8, 6), noga: new THREE.SphereGeometry(0.075, 7, 5),
    tamno: lam(0x5a4232), bodljaM: lam(0x7d6048), svijetlo: lam(0xe2bd94), crno: lam(0x1c1412),
  };
  const g = new THREE.Group();
  dio(g, J.tijelo, J.tamno, 0, 0.32, -0.05);
  const n = 70;
  const bodlje = new THREE.InstancedMesh(J.bodlja, J.bodljaM, n);
  const os = new THREE.Vector3(0, 1, 0);
  const smjer = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const jedan = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / n) * 1.15;
    const a = i * 2.39996;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    smjer.set(Math.cos(a) * r, y, Math.sin(a) * r);
    if (smjer.z > 0.55) smjer.set(smjer.x, smjer.y + 0.6, smjer.z - 0.5).normalize(); // lice ostaje golo
    const mj = new THREE.Vector3(smjer.x * 0.31, 0.32 + smjer.y * 0.26, -0.05 + smjer.z * 0.37);
    smjer.z -= 0.45; // bodlje leže prema natrag
    bodlje.setMatrixAt(i, m.compose(mj, q.setFromUnitVectors(os, smjer.normalize()), jedan));
  }
  g.add(bodlje);
  dio(g, J.lice, J.svijetlo, 0, 0.28, 0.42, null, false);
  dio(g, J.nos, J.crno, 0, 0.28, 0.62, null, false);
  for (const s of [-1, 1]) {
    dio(g, J.oko, J.crno, s * 0.1, 0.36, 0.42, null, false);
    dio(g, J.uho, J.svijetlo, s * 0.17, 0.46, 0.26, null, false);
    for (const z of [-0.2, 0.2]) dio(g, J.noga, J.svijetlo, s * 0.18, 0.06, z, null, false);
  }
  return g;
}
const BOJE_LISCA = [0xc8642a, 0xe0a030, 0xa8482a, 0xd8803a];

const BOJA_FAZE = { slobodno: 0x5fd06a, pazi: 0xffd23f, gleda: 0xff4a3a };

export const KRAJ = {
  // ================================================================ Tiho, čaplja gleda!
  caplja: {
    gradi(g, W, a) {
      const Q = {};
      Q.krug = sjajni(BOJA_FAZE.slobodno, 0.85);
      obrucNaTlu(g, W, a, 11.4, 11.8, Q.krug);
      const y = W.groundHeight(a.x, a.z);
      const s = new THREE.Group();
      s.position.y = y;
      g.add(s);
      dio(s, new THREE.CylinderGeometry(0.8, 1, 0.7, 12), 0x8a6a46, 0, 0.35, 0);
      dio(s, new THREE.CylinderGeometry(0.74, 0.74, 0.03, 12), 0xd8b98a, 0, 0.715, 0, null, false);
      const c = (Q.klara = pticaBare('siva', 0));
      c.position.y = 0.72;
      c.scale.setScalar(2.5);
      s.add(c);
      // mašna, da se zna da je Klara posebna
      const vrat = (Q.vrat = c.userData.vrat);
      for (const k of [-1, 1]) dio(vrat, new THREE.ConeGeometry(0.06, 0.13, 6), 0xd0402a, k * 0.075, 0.12, 0.08, [0, 0, (k * Math.PI) / 2], false);
      Q.znak = new THREE.Group();
      Q.znak.position.y = 5.3;
      const zm = (Q.znakM = new THREE.MeshBasicMaterial({ color: BOJA_FAZE.pazi }));
      dio(Q.znak, new THREE.CapsuleGeometry(0.17, 0.62, 3, 10), zm, 0, 0.35, 0, null, false);
      dio(Q.znak, new THREE.SphereGeometry(0.2, 10, 8), zm, 0, -0.32, 0, null, false);
      s.add(Q.znak);
      return Q;
    },
    slika(d, Q, t, dt) {
      const q = d.e.faza === 'traje' ? capljaNa(t) : { faza: 'slobodno', f: 0 };
      Q.krug.color.setHex(BOJA_FAZE[q.faza]);
      Q.krug.opacity = q.faza === 'slobodno' ? 0.6 : 0.8 + Math.sin(t * 14) * 0.2;
      // dok kljuca, gleda u travu; kad gleda, okreće se za psom
      const sagnuta = q.faza === 'slobodno' ? 1.5 + Math.sin(t * 3.2) * 0.22 : q.faza === 'pazi' ? 1.2 * (1 - q.f / CAPLJA.upozori) : -0.08;
      Q.vrat.rotation.x += (sagnuta - Q.vrat.rotation.x) * Math.min(1, dt * 9);
      const p = d.kod();
      const kamo = q.faza === 'slobodno' ? Math.sin(t * 0.25) * 2.4 : Math.atan2(p.x, p.z);
      const r = kamo - Q.klara.rotation.y;
      Q.klara.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * (q.faza === 'gleda' ? 6 : 2));
      Q.znak.visible = q.faza !== 'slobodno';
      Q.znakM.color.setHex(BOJA_FAZE[q.faza]);
      Q.znak.scale.setScalar(1 + Math.sin(t * 12) * 0.12);
    },
    stvori(d) {
      d.R.pera = new Map();
    },
    tick(d, dt, t) {
      const R = d.R;
      const g = d.g;
      const a = d.A;
      const p = d.kod();
      const q = capljaNa(t);
      const tu = d.naIgralistu(0);
      if (R.faza !== q.faza) {
        R.faza = q.faza;
        if (d.naIgralistu(6)) {
          if (q.faza === 'pazi') [0, 0.42, 0.84].forEach((k) => d.ton(880, 0.1, 'triangle', 0.13, k));
          else if (q.faza === 'gleda') d.ton(210, 0.4, 'sawtooth', 0.05, 0, -60);
          else [523, 659].forEach((f, i) => d.ton(f, 0.14, 'triangle', 0.1, i * 0.1));
        }
      }
      if (q.faza === 'gleda' && tu) {
        if (q.f > CAPLJA.popust && R.mrdnuo !== q.i && (!g.grounded || Math.hypot(g.vel.x, g.vel.z) > CAPLJA.brzina)) {
          R.mrdnuo = q.i;
          for (const k of [0, 0.18]) d.ton(330, 0.15, 'sawtooth', 0.07, k, -120);
          d.prasak(a.x, d.tlo() + 3, a.z, 0xa9c4dd, 14, 3);
          if (!R.savjet) d.toast('🪶', 'Klara te vidjela!', 'Ništa strašno. Kad krug požuti, pusti sve tipke i pričekaj da opet pozeleni.', 4500);
          R.savjet = true;
        }
        if (q.f > CAPLJA.gleda * 0.72 && R.mrdnuo !== q.i && !R.uzeto.has(q.i) && d.posao(q.i)) {
          R.uzeto.add(q.i);
          d.ton(1046, 0.25, 'triangle', 0.12);
          d.prasak(g.pos.x, g.pos.y + 0.9, g.pos.z, 0x7dff8a, 16, 2.6);
        }
      }
      const sada = new Set(peraNa(t));
      for (const [i, w] of R.pera) {
        if (sada.has(i)) continue;
        w.o.removeFromParent();
        R.pera.delete(i);
      }
      for (const i of sada) {
        if (R.pera.has(i) || R.uzeto.has(PERO_OD + i)) continue;
        const w = { ...pero(R.seme, i), o: napraviPero(i) };
        w.o.position.set(a.x + w.x, d.tlo(w.x, w.z), a.z + w.z);
        d.grupa.add(w.o);
        R.pera.set(i, w);
      }
      for (const [i, w] of R.pera) {
        const s = t - w.t;
        const zrak = s < CAPLJA.pada;
        const { o, krug } = w.o.userData;
        const k = zrak ? 1 - s / CAPLJA.pada : 0;
        o.position.set(Math.sin(s * 4) * k * 1.4, 0.34 + k * 5 + (zrak ? 0 : Math.sin(t * 2.4 + i) * 0.06), 0);
        o.rotation.set(-0.35 + Math.sin(s * 4) * k * 0.6, w.kut + t * (zrak ? 1.5 : 0.35), 0);
        krug.visible = !zrak;
        // zadnje dvije sekunde trepće
        o.visible = CAPLJA.pada + CAPLJA.lezi - s > 2 || Math.sin(t * 16) > -0.3;
        if (zrak || q.faza === 'gleda' || Math.hypot(p.x - w.x, p.z - w.z) > CAPLJA.doseg || !d.posao(PERO_OD + i)) continue;
        R.uzeto.add(PERO_OD + i);
        w.o.removeFromParent();
        R.pera.delete(i);
        g.audio.pickup();
        d.ton(587 + (R.uzeto.size % 6) * 60, 0.16, 'sine', 0.1, 0.04);
        d.prasak(a.x + w.x, d.tlo(w.x, w.z) + 0.6, a.z + w.z, 0xffffff, 12, 2.2);
      }
    },
    hud(d, t) {
      const q = capljaNa(t);
      if (q.faza === 'pazi') return { b: '🤫 Psst… stani!' };
      if (q.faza === 'gleda') return d.R.mrdnuo === q.i ? { b: 'Ups! Klara te vidjela 👀' } : { b: '👀 Ne miči se!', ok: true };
      return { m: 'Skupljaj pera s trave' };
    },
    cilj(d) {
      if (d.R.faza !== 'slobodno') return null;
      return najblizi(d, [...(d.R.pera?.values() || [])].filter((w) => d.t - w.t > CAPLJA.pada * 0.6), 'pero');
    },
  },

  // ================================================================ Lovice s Domaćima
  domaci: {
    gradi(g, W, a) {
      const Q = { iskre: [] };
      obrucNaTlu(g, W, a, 11, 11.35, sjajni(0xffa03a, 0.75));
      // vijenac plamičaka uz rub: vidi se dokle se igra
      const geo = new THREE.ConeGeometry(0.16, 0.6, 7).translate(0, 0.3, 0);
      const mat = [0xff7a2a, 0xffc04a].map((b) => new THREE.MeshBasicMaterial({ color: b }));
      for (let i = 0; i < 20; i++) {
        const k = (i / 20) * Math.PI * 2;
        const x = Math.cos(k) * 11.2;
        const z = Math.sin(k) * 11.2;
        Q.iskre.push(dio(g, geo, mat[i % 2], x, W.groundHeight(a.x + x, a.z + z) + 0.05, z, null, false));
      }
      return Q;
    },
    slika(d, Q, t) {
      const v = d.g.time;
      Q.iskre.forEach((o, i) => o.scale.set(1, 0.8 + Math.sin(v * 9 + i * 1.7) * 0.3, 1));
    },
    stvori(d) {
      d.R.zivi = new Map();
    },
    tick(d, dt, t) {
      const R = d.R;
      const a = d.A;
      const g = d.g;
      const p = d.kod();
      const tu = d.naIgralistu(4);
      const sada = new Set(domaciZivi(t));
      for (const [i, w] of R.zivi) {
        if (sada.has(i)) continue;
        d.prasak(w.o.position.x, w.o.position.y + 0.5, w.o.position.z, 0xffa03a, 8, 1.8);
        w.o.removeFromParent();
        R.zivi.delete(i);
      }
      for (const i of sada) {
        if (R.zivi.has(i) || R.uzeto.has(i)) continue;
        const w = { i, o: napraviDomaceg(i) };
        d.grupa.add(w.o);
        R.zivi.set(i, w);
      }
      for (const [i, w] of R.zivi) {
        const m = domaciNa(R.seme, i, t);
        const { o, kapa, sjaj } = w.o.userData;
        const s = t - i * DOMACI.razmak;
        const naraste = Math.min(1, s * 3);
        w.x = m.x;
        w.z = m.z;
        w.o.position.set(a.x + m.x, d.tlo(m.x, m.z), a.z + m.z);
        o.position.y = m.y;
        const r = m.ry - o.rotation.y;
        o.rotation.y += Math.atan2(Math.sin(r), Math.cos(r)) * Math.min(1, dt * 12);
        // prije skoka se skupi, u zraku izduži
        const stisni = m.k ? 1.1 : 1 - Math.max(0, Math.sin(t * 7 + i)) * 0.14;
        o.scale.set(naraste * (2 - stisni) * 1.25, naraste * stisni * 1.25, naraste * (2 - stisni) * 1.25);
        kapa.scale.y = 1 + Math.sin(t * 13 + i) * 0.22;
        kapa.rotation.z = Math.sin(t * 6 + i) * 0.16;
        sjaj.scale.setScalar(1.1 - m.y * 0.35);
        w.o.visible = DOMACI.zivi - s > 2 || Math.sin(t * 18) > -0.4;
        if (Math.hypot(p.x - m.x, p.z - m.z) > DOMACI.doseg || !d.posao(i)) continue;
        R.uzeto.add(i);
        w.o.removeFromParent();
        R.zivi.delete(i);
        g.audio.pickup();
        [880, 1108, 1318].forEach((f, k) => d.ton(f, 0.1, 'triangle', 0.1, k * 0.07)); // „hihihi”
        d.prasak(a.x + m.x, d.tlo(m.x, m.z) + 0.7 + m.y, a.z + m.z, 0xffc04a, 22, 3.4);
      }
      if (tu && t > (R.hihot || 0) && R.zivi.size) {
        R.hihot = t + 2.5 + Math.random() * 3;
        const f = 900 + Math.random() * 300;
        for (let k = 0; k < 4; k++) d.ton(f - k * 60, 0.07, 'triangle', 0.045, k * 0.09);
      }
    },
    hud: () => ({ m: 'Dotrči do Domaćih i dotakni ih' }),
    cilj: (d) => najblizi(d, [...(d.R.zivi?.values() || [])].filter((w) => w.x != null), 'Domaći'),
  },

  // ================================================================ Skok u grožđe!
  kaca: {
    gradi(g, W, a) {
      const y = W.groundHeight(a.x, a.z);
      const Q = { sok: sjajni(0x8a2fa0, 0.5) };
      dio(g, new THREE.CircleGeometry(9.9, 48), Q.sok, 0, y + 0.08, 0, LEZI, false);
      return Q;
    },
    slika(d, Q, t) {
      // što je više soka, to je kaca ljubičastija
      const k = d.e.cilj ? Math.min(1, d.e.n / d.e.cilj) : 0;
      Q.sok.opacity = 0.12 + k * 0.6 + Math.sin(t * 2) * 0.03;
    },
    stvori(d) {
      d.R.hrpe = new Map();
      d.R.visina = 0;
    },
    tick(d, dt, t) {
      const R = d.R;
      const g = d.g;
      const a = d.A;
      const p = d.kod();
      const sada = new Set(hrpeNa(t));
      for (const [i, w] of R.hrpe) {
        if (sada.has(i)) continue;
        w.o.removeFromParent();
        R.hrpe.delete(i);
      }
      for (const i of sada) {
        if (R.hrpe.has(i) || R.uzeto.has(i)) continue;
        const h = hrpaGrozda(R.seme, i);
        const w = { ...h, zrelo: zreloOd(h), o: napraviHrpuGrozda(h) };
        w.o.position.set(a.x + w.x, d.tlo(w.x, w.z), a.z + w.z);
        d.grupa.add(w.o);
        R.hrpe.set(i, w);
      }
      let kod = null;
      for (const [i, w] of R.hrpe) {
        const { o, krug, osa } = w.o.userData;
        const s = t - w.t;
        const naraste = Math.min(1, s / KACA.raste);
        const titraj = Math.sin(t * 5 + i) * 0.04;
        o.scale.set(naraste * (1 - titraj), naraste * (1 + titraj), naraste * (1 - titraj));
        const smije = t >= w.zrelo;
        if (osa) {
          if (smije) krug.material = G.krug;
          const bijeg = Math.max(0, t - w.zrelo);
          osa.visible = bijeg < 1.6;
          osa.position.set(Math.sin(t * 2.3 + i) * 0.35 + bijeg * 3, 1.45 + Math.sin(t * 9) * 0.08 + bijeg * bijeg * 2.6, Math.cos(t * 1.9 + i) * 0.35);
          osa.rotation.y = bijeg ? Math.PI / 2 : t * 1.3;
          osa.children.forEach((k) => k.material === G.kriloM && (k.rotation.y = Math.sin(t * 60) * 0.5));
        }
        krug.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.05);
        w.o.visible = KACA.zivi - s > 2 || Math.sin(t * 16) > -0.3;
        const dd = Math.hypot(p.x - w.x, p.z - w.z);
        if (dd < KACA.doseg && (!kod || (smije && !kod.smije) || (smije === kod.smije && dd < kod.dd))) kod = { i, w, dd, smije };
      }
      R.kod = kod;
      // broji se samo doskok: pas je bio u zraku i opet je na tlu
      if (!g.grounded) {
        R.visina = Math.max(R.visina, g.pos.y - d.tlo(p.x, p.z));
        return;
      }
      const skocio = R.visina > KACA.skok;
      R.visina = 0;
      if (!skocio || !d.naIgralistu(0)) return;
      if (!kod?.smije) {
        d.prasak(g.pos.x, g.pos.y + 0.15, g.pos.z, 0xb06ad0, 6, 1.8);
        if (kod) d.ton(240, 0.3, 'sawtooth', 0.05, 0, 40); // bzzz
        if (kod && !R.savjet) d.toast('🐝', 'Bzz! Zauzeto je', 'Kad osa odleti, krug pobijeli. Dotad skači po drugim hrpama.', 4500);
        if (kod) R.savjet = true;
        return;
      }
      if (!d.posao(kod.i)) return;
      R.uzeto.add(kod.i);
      R.hrpe.delete(kod.i);
      kod.w.o.removeFromParent();
      g.audio.splash();
      [330, 440, 554].forEach((f, k) => d.ton(f + (R.uzeto.size % 5) * 30, 0.12, 'triangle', 0.1, k * 0.05));
      const y = d.tlo(kod.w.x, kod.w.z);
      d.prasak(a.x + kod.w.x, y + 0.4, a.z + kod.w.z, [0xa050d0, 0xb8e060, 0x7a40c0][kod.i % 3], 30, 4.4);
      d.prasak(a.x + kod.w.x, y + 0.2, a.z + kod.w.z, 0xe0a0ff, 14, 2.4);
    },
    hud(d) {
      const k = d.R.kod;
      if (k && !k.smije) return { b: '🐝 Pričekaj da osa odleti' };
      return k ? { m: 'Sad skoči! [Skok]', ok: true } : { m: 'Dotrči do grožđa i skoči na njega' };
    },
    cilj: (d) => najblizi(d, [...(d.R.hrpe?.values() || [])].filter((w) => d.t > w.zrelo - 0.6), 'grožđe'),
  },

  // ================================================================ Skrivača s ježićima
  jezevi: {
    gradi(g, W, a) {
      obrucNaTlu(g, W, a, 11, 11.3, sjajni(0xe0a030, 0.6));
      const Q = { hrpe: [] };
      const list = new THREE.CircleGeometry(0.3, 5).scale(1.25, 0.8, 1);
      const mat = lam(0xffffff, { side: THREE.DoubleSide });
      const hrpa = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      const o = new THREE.Object3D();
      const boja = new THREE.Color();
      LISCE.forEach((m, i) => {
        const h = new THREE.Group();
        h.position.set(m.x, W.groundHeight(a.x + m.x, a.z + m.z), m.z);
        h.rotation.y = i * 1.7;
        const gore = new THREE.Group();
        h.add(gore);
        dio(gore, hrpa, lam(BOJE_LISCA[i % 4]), 0, -0.04, 0).scale.set(1.02, 0.6, 1.02);
        const l = new THREE.InstancedMesh(list, mat, 46);
        for (let k = 0; k < 46; k++) {
          const f = k * 2.39996;
          const v = 1 - (k / 46) * 0.98;
          const r = Math.sqrt(1 - v * v) * 1.08;
          o.position.set(Math.cos(f) * r, v * 0.62, Math.sin(f) * r);
          o.rotation.set(-1.2 + Math.sin(k * 3.1) * 0.7, f, Math.sin(k * 1.7));
          o.updateMatrix();
          l.setMatrixAt(k, o.matrix);
          l.setColorAt(k, boja.setHex(BOJE_LISCA[(k + i) % 4]));
        }
        l.castShadow = true;
        gore.add(l);
        const sjaj = dio(h, new THREE.RingGeometry(1.2, 1.45, 30), sjajni(0xffe27a, 0.9), 0, 0.12, 0, LEZI, false);
        const zraka = dio(h, new THREE.CylinderGeometry(0.5, 0.9, 3.2, 16, 1, true), sjajni(0xffe27a, 0.28), 0, 1.6, 0, null, false);
        sjaj.visible = zraka.visible = false;
        g.add(h);
        Q.hrpe.push({ gore, sjaj, zraka, x: m.x, z: m.z, y: h.position.y, trese: 0 });
      });
      return Q;
    },
    slika(d, Q, t, dt) {
      const p = d.kod();
      const javio = new Map((d.R?.javili || []).map((w) => [w.h, w.do]));
      Q.hrpe.forEach((h, i) => {
        const zove = javio.get(i) > t;
        // i prazna hrpa zašušti kad pas protrči kroz nju
        if (Math.hypot(p.x - h.x, p.z - h.z) < 1.3) h.trese = 0.5;
        h.trese = Math.max(0, h.trese - dt);
        const k = zove ? 1 : h.trese;
        h.gore.rotation.z = Math.sin(t * 26 + i) * 0.13 * k;
        h.gore.scale.y = 1 + Math.sin(t * 19 + i) * 0.16 * k;
        h.sjaj.visible = h.zraka.visible = zove;
        if (zove) h.sjaj.scale.setScalar(1 + Math.sin(t * 9) * 0.08);
      });
    },
    stvori(d) {
      d.R.javili = [];
      d.R.nadeni = [];
    },
    tick(d, dt, t) {
      const R = d.R;
      const g = d.g;
      const a = d.A;
      const p = d.kod();
      const zivi = new Set(jezeviNa(t));
      R.javili = R.javili.filter((w) => w.do > t && zivi.has(w.i) && !R.uzeto.has(w.i));
      for (const w of R.javili) {
        const m = LISCE[w.h];
        if (Math.hypot(p.x - m.x, p.z - m.z) > JEZEVI.doseg || !d.posao(w.i)) continue;
        R.uzeto.add(w.i);
        const o = napraviJeza();
        o.position.set(a.x + m.x, d.tlo(m.x, m.z), a.z + m.z);
        d.grupa.add(o);
        R.nadeni.push({ o, od: t, y: o.position.y, kut: Math.atan2(m.x, m.z) });
        g.audio.pickup();
        [988, 1318, 1568].forEach((f, k) => d.ton(f, 0.09, 'triangle', 0.1, k * 0.07));
        for (const b of [0xe0a030, 0xc8642a]) d.prasak(o.position.x, o.position.y + 0.6, o.position.z, b, 16, 3.4);
      }
      // nađeni ježić iskoči, okrene se i odgega prema rubu šume
      R.nadeni = R.nadeni.filter((w) => {
        const s = t - w.od;
        if (s > 3.4) return void w.o.removeFromParent();
        const skok = Math.min(1, s / 0.8);
        const hod = Math.max(0, s - 0.9);
        w.o.rotation.y = s < 0.9 ? w.kut + (1 - skok) * Math.PI * 2 : w.kut;
        const x = w.o.position.x + Math.sin(w.kut) * dt * (hod ? 2 : 0);
        const z = w.o.position.z + Math.cos(w.kut) * dt * (hod ? 2 : 0);
        w.o.position.set(x, d.w.groundHeight(x, z) + Math.sin(skok * Math.PI) * 1.3 + (hod ? Math.abs(Math.sin(s * 14)) * 0.06 : 0), z);
        w.o.scale.setScalar(1.35 * Math.min(1, (3.4 - s) * 3));
        return true;
      });
    },
    laj(d) {
      const R = d.R;
      const t = d.t;
      if (!R.javili || !d.naIgralistu(2) || t < (R.lajao || 0)) return;
      R.lajao = t + 0.8;
      const p = d.kod();
      const blizu = jezeviNa(t).filter((i) => !R.uzeto.has(i) && !R.javili.some((w) => w.i === i) && i * JEZEVI.razmak + JEZEVI.zivi - t > 1.5)
        .map((i) => ({ i, h: hrpaJezica(R.seme, i) })).map((w) => ({ ...w, dd: Math.hypot(p.x - LISCE[w.h].x, p.z - LISCE[w.h].z) }))
        .filter((w) => w.dd < JEZEVI.cuje).sort((x, y) => x.dd - y.dd).slice(0, JEZEVI.javi);
      for (const [k, w] of blizu.entries()) {
        R.javili.push({ i: w.i, h: w.h, x: LISCE[w.h].x, z: LISCE[w.h].z, do: t + JEZEVI.odgovor });
        [1500, 1750, 1500].forEach((f, j) => d.ton(f + k * 180, 0.06, 'sine', 0.08, 0.25 + k * 0.2 + j * 0.08)); // „cvrk-cvrk”
        d.prasak(d.A.x + LISCE[w.h].x, d.tlo(LISCE[w.h].x, LISCE[w.h].z) + 0.6, d.A.z + LISCE[w.h].z, BOJE_LISCA[k], 10, 2.2);
      }
      R.tiho = blizu.length || R.javili.length ? 0 : t + 2.5;
    },
    hud(d, t) {
      if (d.R.javili?.length) return { m: 'Ježić se javio! Trči do svjetla', ok: true };
      if (d.R.tiho > t) return { b: 'Tišina… zalaj malo dalje' };
      return { m: 'Zalaj! [B] Ježići će se javiti' };
    },
    cilj: (d) => najblizi(d, d.R.javili || [], 'ježić'),
  },
};

function najblizi(d, l, label) {
  const p = d.kod();
  let naj = null;
  for (const w of l) {
    const dd = Math.hypot(p.x - w.x, p.z - w.z);
    if (!naj || dd < naj.dd) naj = { x: w.x, z: w.z, dd, label };
  }
  return naj;
}

// ------------------------------------------------------------------ što ostaje u svijetu
const PTICE = ['roda', 'bijela', 'siva', 'zlicarka', 'patka'];
const FENJER = [0xff5a4a, 0xffd23f, 0x5fe06a, 0x5aa8ff, 0xc88aff];

/** Perkin stalak sa slikom: na njoj je onoliko ptica koliko je pas pomogao naslikati. */
function stalak(w) {
  const { x, z, ry } = STALAK;
  const g = new THREE.Group();
  g.name = 'perkina_slika';
  g.position.set(x, w.groundHeight(x, z), z);
  g.rotation.y = ry;
  for (const s of [-1, 1]) dio(g, new THREE.CylinderGeometry(0.05, 0.06, 2.9, 7), 0x8a6238, s * 0.85, 1.4, -0.12, [-0.12, 0, s * -0.08]);
  dio(g, new THREE.CylinderGeometry(0.05, 0.06, 2.8, 7), 0x8a6238, 0, 1.3, -0.62, [0.3, 0, 0]);
  dio(g, new THREE.BoxGeometry(2.7, 0.1, 0.24), 0x8a6238, 0, 0.72, 0.06);
  const slika = new THREE.Group();
  slika.position.set(0, 1.62, 0.04);
  slika.rotation.x = -0.1;
  g.add(slika);
  dio(slika, new THREE.BoxGeometry(2.7, 1.7, 0.08), 0xd9b36a);
  const platno = (boja, sx, sy, px, py, pz) => (dio(slika, new THREE.PlaneGeometry(sx, sy), boja, px, py, pz, null, false).receiveShadow = false);
  platno(0xcfe8f4, 2.5, 1.5, 0, 0, 0.045);
  platno(0x7fb0c4, 2.5, 0.34, 0, -0.34, 0.048);
  platno(0x9cc46a, 2.5, 0.26, 0, -0.62, 0.05);
  dio(slika, new THREE.CircleGeometry(0.15, 20), 0xffd87a, 0.95, 0.5, 0.05, null, false);
  const mjesta = PTICE.map((vrsta, i) => {
    const px = -0.98 + i * 0.48;
    const skica = dio(slika, new THREE.RingGeometry(0.15, 0.165, 22), 0x8a9aa4, px, -0.14, 0.055, null, false);
    const p = pticaBare(vrsta, i);
    p.userData.update = null; // naslikana ptica miruje
    p.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2;
    const plosnato = new THREE.Group();
    plosnato.add(p);
    plosnato.position.set(px, vrsta === 'patka' ? -0.4 : -0.6, 0.06);
    plosnato.scale.set(0.62, 0.72, 0.06);
    slika.add(plosnato);
    return [skica, plosnato];
  });
  // kutija s bojama uz stalak
  dio(g, new THREE.CylinderGeometry(0.14, 0.12, 0.3, 10), 0x4a7f9a, 1.05, 0.93, 0.08);
  for (const k of [-1, 0, 1]) dio(g, new THREE.ConeGeometry(0.035, 0.42, 5), [0xffffff, 0xa9c4dd, 0xffd9a0][k + 1], 1.05 + k * 0.05, 1.22, 0.08, [0, 0, -k * 0.2], false);
  w.root.add(g);
  w.colliders.push(circleCollider(x, z, 0.95, 2.6));
  return (n) => mjesta.forEach(([skica, ptica], i) => {
    ptica.visible = i < n;
    skica.visible = i >= n;
  });
}

/** Pet fenjera oko proplanka: neupaljen je siv, a upaljen svijetli svojom bojom. */
function fenjeri(w) {
  const ugasen = lam(0x5a5a62);
  const l = FENJERI.map(({ x, z }, i) => {
    const g = new THREE.Group();
    g.name = 'toporkov_fenjer';
    g.position.set(x, w.groundHeight(x, z), z);
    g.rotation.y = Math.atan2(-27 - x, 78 - z);
    dio(g, new THREE.CylinderGeometry(0.08, 0.13, 3, 7), 0x6b4a30, 0, 1.5, 0);
    dio(g, new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), 0x6b4a30, 0, 2.85, 0.38, [Math.PI / 2, 0, 0]);
    const upaljen = lam(FENJER[i], { emissive: FENJER[i], emissiveIntensity: 0.85 });
    const tijelo = dio(g, new THREE.SphereGeometry(0.34, 14, 10), ugasen, 0, 2.36, 0.75);
    tijelo.scale.y = 1.15;
    for (const y of [2.02, 2.72]) dio(g, new THREE.CylinderGeometry(0.17, 0.17, 0.08, 10), 0x3a2a20, 0, y, 0.75, null, false);
    const sjaj = dio(g, new THREE.CircleGeometry(1.7, 28), sjajni(FENJER[i], 0.26), 0, 0.12, 0.75, LEZI, false);
    const aura = dio(g, new THREE.SphereGeometry(0.62, 14, 10), sjajni(FENJER[i], 0.2), 0, 2.36, 0.75, null, false);
    w.root.add(g);
    w.colliders.push(circleCollider(x, z, 0.22, 3));
    return { tijelo, upaljen, sjaj, aura };
  });
  return (n) => l.forEach((f, i) => {
    f.tijelo.material = i < n ? f.upaljen : ugasen;
    f.sjaj.visible = f.aura.visible = i < n;
  });
}

// slike na dnu bačvica: oblik se crta jednom i izreže kao pločica
const lik2d = (tocke) => new THREE.ShapeGeometry(new THREE.Shape(tocke.map(([x, y]) => new THREE.Vector2(x, y))));
const zvjezdasti = (n, van, unutra) => lik2d(Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
  const r = i % 2 ? unutra : van;
  return [Math.cos(a) * r, Math.sin(a) * r];
}));
const srce = () => lik2d(Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2;
  return [Math.sin(a) ** 3 * 0.28, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.0175];
}));
const krugovi = (g, l, boja) => dio(g, new THREE.ShapeGeometry(l.map(([x, y, r]) => new THREE.Shape().absarc(x, y, r, 0, Math.PI * 2)), 9), new THREE.MeshBasicMaterial({ color: boja }), 0, 0, 0, null, false);
const SLIKE_BACVICA = [
  (g) => { dio(g, zvjezdasti(12, 0.33, 0.21), new THREE.MeshBasicMaterial({ color: 0xffa52a }), 0, 0, 0, null, false); dio(g, new THREE.CircleGeometry(0.17, 20), new THREE.MeshBasicMaterial({ color: 0xffe05a }), 0, 0, 0.006, null, false); },
  (g) => dio(g, srce(), new THREE.MeshBasicMaterial({ color: 0xe8404a }), 0, 0, 0, null, false),
  (g) => dio(g, zvjezdasti(5, 0.33, 0.14), new THREE.MeshBasicMaterial({ color: 0x4aa8ff }), 0, 0, 0, null, false),
  (g) => { krugovi(g, [[-0.17, 0.1, 0.1], [0, 0.1, 0.1], [0.17, 0.1, 0.1], [-0.09, -0.05, 0.1], [0.09, -0.05, 0.1], [0, -0.2, 0.1]], 0x8a3ac0); dio(g, new THREE.CircleGeometry(0.1, 5), new THREE.MeshBasicMaterial({ color: 0x4fa03a }), 0.05, 0.26, 0.004, null, false); },
  (g) => krugovi(g, [[0, -0.08, 0.15], [-0.21, 0.08, 0.07], [-0.08, 0.19, 0.075], [0.08, 0.19, 0.075], [0.21, 0.08, 0.07]], 0x6b3a1e),
];

/** Rezikina kaca stoji uvijek: dno i niske daske s obručima. Nema sudara, pas ih prekorači. */
function kaca(w) {
  const a = IGRALISTA_KRAJA.find((q) => q.v === 'kaca');
  const g = new THREE.Group();
  g.name = 'rezikina_kaca';
  g.userData.razmakIgnore = true;
  g.position.set(a.x, w.groundHeight(a.x, a.z), a.z);
  dio(g, new THREE.CircleGeometry(10.3, 48), 0xb98a56, 0, 0.05, 0, LEZI, false).receiveShadow = true;
  const daske = new THREE.InstancedMesh(new THREE.BoxGeometry(0.95, 0.62, 0.12), lam(0xffffff), 68);
  const o = new THREE.Object3D();
  const boja = new THREE.Color();
  for (let i = 0; i < 68; i++) {
    const k = (i / 68) * Math.PI * 2;
    o.position.set(Math.cos(k) * 10.3, 0.29, Math.sin(k) * 10.3);
    o.rotation.set(0, -k + Math.PI / 2, 0);
    o.updateMatrix();
    daske.setMatrixAt(i, o.matrix);
    daske.setColorAt(i, boja.setHex([0xa8713f, 0xb8824c, 0x986236][i % 3]));
  }
  daske.castShadow = daske.receiveShadow = true;
  g.add(daske);
  // utori između dasaka na dnu
  for (let i = -6; i <= 6; i++) dio(g, new THREE.PlaneGeometry(0.06, 2 * Math.sqrt(10.2 ** 2 - (i * 1.5) ** 2)), 0x8f6538, i * 1.5, 0.06, 0, LEZI, false);
  for (const y of [0.16, 0.46]) dio(g, new THREE.TorusGeometry(10.38, 0.045, 5, 80), 0x4a4a52, 0, y, 0, LEZI, false);
  w.root.add(g);
  // ondje ne raste trava i ne kopa se: krug od sedam pruga
  w.noDig = [...(w.noDig || []), ...Array.from({ length: 7 }, (_, i) => ({ x: a.x, z: a.z + (i - 3) * 3, w: 2 * Math.sqrt(10.6 ** 2 - Math.max(0, Math.abs(i - 3) * 3 - 1.5) ** 2), d: 3 }))];
}

/** Pet bačvica na kladama: prazna je siva, a puna ima oslikano dno i kap soka na pipi. */
function bacvice(w) {
  const prazna = lam(0x9a9488);
  const puna = lam(0xb5763c);
  const dno = lam(0xf2dfb8, { emissive: 0xf2dfb8, emissiveIntensity: 0.35 });
  const bure = new THREE.LatheGeometry([[0, -0.55], [0.4, -0.55], [0.49, -0.25], [0.52, 0], [0.49, 0.25], [0.4, 0.55], [0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y)), 18).rotateX(Math.PI / 2);
  const l = BACVICE.map(({ x, z, ry }, i) => {
    const g = new THREE.Group();
    g.name = 'rezikina_bacvica';
    g.position.set(x, w.groundHeight(x, z), z);
    g.rotation.y = ry;
    for (const s of [-0.3, 0.3]) dio(g, new THREE.BoxGeometry(1, 0.26, 0.16), 0x6b4a30, 0, 0.13, s);
    const tijelo = dio(g, bure, prazna, 0, 0.74, 0);
    for (const s of [-0.4, 0.4]) dio(g, new THREE.TorusGeometry(0.46, 0.028, 5, 22), 0x3f3f46, 0, 0.74, s, null, false);
    const slika = new THREE.Group();
    slika.position.set(0, 0.74, 0.56);
    g.add(slika);
    dio(slika, new THREE.CircleGeometry(0.38, 26), dno, 0, 0, 0, null, false);
    const crtez = new THREE.Group();
    crtez.position.z = 0.008;
    SLIKE_BACVICA[i](crtez);
    slika.add(crtez);
    dio(g, new THREE.CylinderGeometry(0.035, 0.035, 0.2, 7), 0xc8a24a, 0, 0.4, 0.64, [Math.PI / 2, 0, 0], false);
    w.root.add(g);
    w.colliders.push(circleCollider(x, z, 0.6, 1.25, { top: true }));
    return { tijelo, slika };
  });
  return (n) => l.forEach((b, i) => {
    b.tijelo.material = i < n ? puna : prazna;
    b.slika.visible = i < n;
  });
}

/** Pet ježevih kućica: prazna ima tamna vrata, a u punoj gori svjetlo i jež spava na pragu. */
function jezeveKucice(w) {
  const KROV = [0xd0503a, 0xe0a030, 0x5a9a4a, 0x4a86c0, 0x9a5ac0];
  const tama = new THREE.MeshBasicMaterial({ color: 0x2a201a });
  const svjetlo = new THREE.MeshBasicMaterial({ color: 0xffcf6a });
  const l = JEZEVE_KUCICE.map(({ x, z, ry }, i) => {
    const g = new THREE.Group();
    g.name = 'jezeva_kucica';
    g.position.set(x, w.groundHeight(x, z), z);
    g.rotation.y = ry;
    dio(g, new THREE.BoxGeometry(1.5, 0.12, 1.9), 0x7a5c3c, 0, 0.06, 0.2);
    dio(g, new THREE.BoxGeometry(1.2, 0.75, 1), 0xc89a62, 0, 0.48, -0.2);
    for (const s of [-1, 1]) dio(g, new THREE.BoxGeometry(0.95, 0.09, 1.3), KROV[i], s * 0.36, 1.08, -0.18, [0, 0, -s * 0.72]);
    dio(g, new THREE.CylinderGeometry(0.02, 0.62, 0.5, 3).scale(1, 1, 0.02), 0xc89a62, 0, 1.08, 0.3, [0, Math.PI, 0], false);
    const vrata = dio(g, new THREE.CircleGeometry(0.29, 22), tama, 0, 0.44, 0.306, null, false);
    const jez = napraviJeza();
    jez.position.set(0, 0.12, 0.72);
    jez.scale.setScalar(0.85);
    g.add(jez);
    const sjaj = dio(g, new THREE.CircleGeometry(1.1, 24), sjajni(0xffcf6a, 0.22), 0, 0.135, 0.75, LEZI, false);
    sjaj.scale.set(0.65, 0.6, 1);
    w.root.add(g);
    w.colliders.push(circleCollider(x, z, 0.85, 1.4));
    return { vrata, jez, sjaj };
  });
  return (n) => l.forEach((k, i) => {
    k.vrata.material = i < n ? svjetlo : tama;
    k.jez.visible = k.sjaj.visible = i < n;
  });
}

/** Stalne stvari u krajevima. Dok se napredak ne učita, zbirka je prazna. */
export function addKrajskaMjesta({ gajna, stribor, vinogorje, dilj }) {
  gajna.zbirka = { caplja: stalak(gajna) };
  stribor.zbirka = { domaci: fenjeri(stribor) };
  kaca(vinogorje);
  vinogorje.zbirka = { kaca: bacvice(vinogorje) };
  dilj.zbirka = { jezevi: jezeveKucice(dilj) };
  for (const w of [gajna, stribor, vinogorje, dilj]) for (const f of Object.values(w.zbirka)) f(0);
}
export function prikaziZbirku(w, v, n) {
  w?.zbirka?.[v]?.(Math.min(PRAG.length, n));
}
