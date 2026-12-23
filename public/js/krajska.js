// Događanja u krajevima, strana igrača: Klarin pašnjak na Gajni i proplanak Domaćih u Šumi
// Striborovoj, i ono što od njih ostaje u svijetu (Perkina slika i Toporkovi fenjeri). Pravila su u
// krajska-podaci.js, a zajedničko u dogadanja.js. Oblik objekata je isti kao u gradska.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { pticaBare } from './krajevi-zivotinje.js';
import { CAPLJA, capljaNa, pero, peraNa, PERO_OD, DOMACI, domaciNa, domaciZivi, STALAK, FENJERI, PRAG } from './krajska-podaci.js';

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

/** Stalne stvari u krajevima. Dok se napredak ne učita, zbirka je prazna. */
export function addKrajskaMjesta({ gajna, stribor }) {
  gajna.zbirka = { caplja: stalak(gajna) };
  stribor.zbirka = { domaci: fenjeri(stribor) };
  for (const w of [gajna, stribor]) for (const f of Object.values(w.zbirka)) f(0);
}
export function prikaziZbirku(w, v, n) {
  w?.zbirka?.[v]?.(Math.min(PRAG.length, n));
}
