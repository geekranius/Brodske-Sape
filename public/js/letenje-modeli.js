// Letenje: izgled aviona i zmaja, aerodrom, zmajišta, mete, kolutovi i stupovi toplog zraka.
// Avion i zmaj su okrenuti prema +z (kao pas), a ishodište im je pod šapama psa koji leti.
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';
import { vozilo } from './cuda-modeli.js';
import { GARAZA, cistoVozilo } from './vozila-podaci.js';
import { spojiNepomicno } from './spoji.js';
import { AEROI, PISTA, BOJE_AVIONA, BOJE_UTRKE, PARKING_Z, ZMAJISTA, METE_ZMAJA, KOLUTOVI, KOLUT_R } from './letenje-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const sjajni = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const dio = (g, geo, mat, x = 0, y = 0, z = 0, rot = null) => {
  const m = new THREE.Mesh(geo, typeof mat === 'number' ? lam(mat) : mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  m.receiveShadow = true;
  g.add(m);
  return m;
};
const stap = (g, a, b, r, boja) => {
  const od = new THREE.Vector3(...a);
  const d = new THREE.Vector3(...b).sub(od);
  const m = dio(g, new THREE.CylinderGeometry(r, r, d.length(), 6), boja);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  m.position.copy(od).addScaledVector(d, 0.5);
  return m;
};

/** Koliko su šape psa iznad kotača dok sjedi u avionu, odnosno iznad tla dok visi pod zmajem. */
export const SJEDALO = 0.98;

// ------------------------------------------------------------------ avioni
const DRVO = 0x9a6a3a;
const LEZI = [Math.PI / 2, 0, 0]; // valjak uz os aviona
const BOK = [0, 0, Math.PI / 2]; // valjak poprijeko
const GUMA = 0x26262b;
/** Kabina bez krova: pas viri van. sirina je širina trupa. */
function kabina(t, boja, pruga, sirina = 1.14) {
  dio(t, new THREE.BoxGeometry(sirina, 0.7, 2.1), boja, 0, -0.2, 0.05);
  for (const s of [-1, 1]) {
    dio(t, new THREE.BoxGeometry(0.12, 0.42, 1.9), boja, s * (sirina / 2 - 0.04), 0.3, 0.02);
    dio(t, new THREE.BoxGeometry(0.02, 0.16, 2.1), pruga, s * (sirina / 2 + 0.015), -0.02, 0.05);
  }
  dio(t, new THREE.BoxGeometry(sirina, 0.46, 0.14), boja, 0, 0.3, 0.98);
  dio(t, new THREE.BoxGeometry(sirina, 0.62, 0.14), 0x6b4a2e, 0, 0.38, -0.98);
}
/** Kotači stoje točno SJEDALO ispod šapa. */
function kotaci(t, pruga, { x = 1, z = 1.2, r = 0.34, rep = -3.75 } = {}) {
  for (const s of [-1, 1]) {
    stap(t, [s * 0.45, -0.45, z - 0.1], [s * (x - 0.05), -SJEDALO + r, z], 0.05, DRVO);
    dio(t, new THREE.CylinderGeometry(r, r, 0.2, 16), GUMA, s * x, -SJEDALO + r, z, BOK);
    dio(t, new THREE.CylinderGeometry(r * 0.44, r * 0.44, 0.22, 10), pruga, s * x, -SJEDALO + r, z, BOK);
  }
  stap(t, [0, -0.02, rep + 0.25], [0, -SJEDALO + 0.12, rep], 0.05, GUMA);
  dio(t, new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), GUMA, 0, -SJEDALO + 0.12, rep, BOK);
}
// Svaki avion iz garaže gradi trup u `t` i vraća { z: gdje je elisa, d: njezin promjer }.
const AVION_IZGLED = {
  /** Dvokrilac s otvorenom kabinom. */
  lasta(t, boja, pruga) {
    dio(t, new THREE.CylinderGeometry(0.62, 0.52, 1.5, 16), boja, 0, 0.05, 1.75, LEZI);
    dio(t, new THREE.CylinderGeometry(0.64, 0.64, 0.28, 16), pruga, 0, 0.05, 2.35, LEZI);
    kabina(t, boja, pruga);
    dio(t, new THREE.CylinderGeometry(0.17, 0.52, 3, 12), boja, 0, 0.1, -2.45, [-Math.PI / 2, 0, 0]);
    // krila, podupirači i žice
    for (const [y, w, z] of [[-0.32, 7.4, 0.75], [1.62, 8.4, 0.95]]) {
      dio(t, new THREE.BoxGeometry(w, 0.1, 1.35), boja, 0, y, z);
      for (const s of [-1, 1]) {
        dio(t, new THREE.CylinderGeometry(0.685, 0.685, 0.116, 14), pruga, (s * w) / 2, y, z);
        dio(t, new THREE.BoxGeometry(0.5, 0.132, 1.39), pruga, s * w * 0.36, y, z);
      }
    }
    for (const s of [-1, 1]) {
      for (const z of [0.4, 1.3]) stap(t, [s * 2.9, -0.3, z - 0.1], [s * 3.1, 1.6, z + 0.1], 0.05, DRVO);
      stap(t, [s * 0.5, 0.4, 1.25], [s * 0.75, 1.6, 1.3], 0.05, DRVO);
      stap(t, [s * 0.6, -0.25, 0.85], [s * 3, 1.58, 0.95], 0.018, 0xd8dde2);
    }
    // rep
    dio(t, new THREE.BoxGeometry(2.7, 0.08, 0.85), boja, 0, 0.22, -3.65);
    dio(t, new THREE.BoxGeometry(2.72, 0.1, 0.24), pruga, 0, 0.22, -4.0);
    dio(t, new THREE.CylinderGeometry(0.62, 0.62, 0.09, 16), boja, 0, 0.75, -3.75, BOK);
    dio(t, new THREE.CylinderGeometry(0.34, 0.34, 0.12, 14), pruga, 0, 0.8, -3.75, BOK);
    kotaci(t, pruga);
    return { z: 2.62, d: 2.1 };
  },
  /** Jednokrilac: dug i tanak, krila povijena unatrag, visok šiljast rep. */
  strijela(t, boja, pruga) {
    dio(t, new THREE.CylinderGeometry(0.3, 0.54, 2.6, 16), boja, 0, 0.02, 2.3, LEZI);
    dio(t, new THREE.CylinderGeometry(0.43, 0.47, 0.34, 16), pruga, 0, 0.02, 2.2, LEZI);
    kabina(t, boja, pruga, 1.02);
    dio(t, new THREE.CylinderGeometry(0.1, 0.5, 3.4, 12), boja, 0, 0.12, -2.65, [-Math.PI / 2, 0, 0]);
    dio(t, new THREE.SphereGeometry(0.5, 16, 10), boja, 0, 0.36, -1.35).scale.set(0.72, 0.8, 1.7);
    const krilo = (vrh, naprijed, natrag, sirinaVrha, debljina, mat, x, y, z, s) => {
      const o = new THREE.Shape();
      o.moveTo(0, naprijed);
      o.lineTo(vrh, natrag + sirinaVrha);
      o.lineTo(vrh, natrag);
      o.lineTo(0, naprijed - (sirinaVrha + 1.05));
      const g = new THREE.ExtrudeGeometry(o, { depth: debljina, bevelEnabled: false });
      const m = dio(t, g, mat, x, y, z, [Math.PI / 2, 0, 0]);
      m.material.side = THREE.DoubleSide;
      m.scale.x = s;
    };
    for (const s of [-1, 1]) {
      krilo(3.7, 1.35, -1.25, 0.6, 0.12, boja, s * 0.42, -0.24, 0.5, s);
      dio(t, new THREE.BoxGeometry(0.1, 0.55, 1.05), pruga, s * 4.12, -0.12, -0.45);
      dio(t, new THREE.BoxGeometry(0.6, 0.15, 0.95), pruga, s * 2.6, -0.3, 0.12, [0, s * 0.45, 0]);
      krilo(1.35, 0.75, -0.55, 0.3, 0.08, boja, s * 0.08, 0.24, -3.75, s);
    }
    const rep = new THREE.Shape();
    rep.moveTo(0, 0);
    rep.lineTo(1.5, 0);
    rep.lineTo(0.35, 1.45);
    rep.lineTo(-0.2, 1.45);
    dio(t, new THREE.ExtrudeGeometry(rep, { depth: 0.1, bevelEnabled: false }), pruga, 0.05, 0.16, -4.2, [0, -Math.PI / 2, 0]);
    kotaci(t, pruga, { x: 0.85, z: 1.35, r: 0.3, rep: -3.9 });
    return { z: 3.62, d: 1.7, kapa: 0.3 };
  },
  /** Bumbar: okrugao, s crnim prugama, očima i dva para širokih zaobljenih krila. */
  bumbar(t, boja, pruga) {
    const crna = 0x2b2b30;
    dio(t, new THREE.SphereGeometry(0.86, 20, 14), boja, 0, 0.02, 1.55).scale.set(1, 0.94, 1.1);
    dio(t, new THREE.TorusGeometry(0.8, 0.09, 8, 24), crna, 0, 0.02, 1.35).scale.set(1.02, 0.96, 1);
    kabina(t, boja, crna, 1.4);
    dio(t, new THREE.SphereGeometry(0.8, 18, 12), boja, 0, 0.02, -1.7).scale.set(0.9, 0.86, 1.65);
    for (const [z, r] of [[-1.35, 0.7], [-2, 0.67], [-2.6, 0.45]]) dio(t, new THREE.CylinderGeometry(r, r + 0.02, 0.26, 18), crna, 0, 0.02, z, [-Math.PI / 2, 0, 0]);
    dio(t, new THREE.CylinderGeometry(0.1, 0.36, 1.3, 10), boja, 0, 0.12, -3.2, [-Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) {
      // oči i ticala
      dio(t, new THREE.SphereGeometry(0.24, 14, 10), 0xffffff, s * 0.4, 0.5, 2.1);
      dio(t, new THREE.SphereGeometry(0.13, 12, 8), crna, s * 0.43, 0.56, 2.28);
      stap(t, [s * 0.2, 0.78, 1.85], [s * 0.42, 1.25, 2.2], 0.025, crna);
      dio(t, new THREE.SphereGeometry(0.08, 10, 8), pruga, s * 0.42, 1.27, 2.22);
      // krila
      for (const [y, x, w, z] of [[-0.34, 2.5, 2.1, 0.6], [1.66, 2.35, 2.5, 0.75]]) {
        dio(t, new THREE.SphereGeometry(1, 22, 10), y > 0 ? 0xdff1fb : boja, s * x, y, z).scale.set(w, 0.075, 1.05);
        dio(t, new THREE.SphereGeometry(1, 18, 8), y > 0 ? boja : pruga, s * (x + w * 0.45), y, z).scale.set(w * 0.42, 0.095, 0.66);
      }
      for (const z of [0.3, 1.1]) stap(t, [s * 2.3, -0.3, z], [s * 2.5, 1.62, z], 0.06, crna);
      stap(t, [s * 0.6, 0.4, 1.1], [s * 0.8, 1.64, 0.9], 0.06, crna);
    }
    dio(t, new THREE.BoxGeometry(1.2, 0.1, 1.1), boja, 0, 1.66, 0.75);
    dio(t, new THREE.SphereGeometry(1, 18, 8), boja, 0, 0.24, -3.55).scale.set(1.5, 0.07, 0.55);
    dio(t, new THREE.CylinderGeometry(0.6, 0.6, 0.12, 18), pruga, 0, 0.76, -3.6, BOK);
    kotaci(t, pruga, { x: 1.05, z: 1.15, r: 0.4, rep: -3.55 });
    return { z: 2.6, d: 1.9 };
  },
};
/** Avion u boji igrača i po modelu iz garaže. stoji = za parkiralište, bez pokretnih dijelova. */
export function napraviAvion(i = 0, stoji = false, model = '') {
  const { boja, pruga } = BOJE_UTRKE[i] || BOJE_UTRKE[0];
  const root = new THREE.Group();
  root.name = 'avion';
  const t = new THREE.Group();
  root.add(t);
  const E = AVION_IZGLED[cistoVozilo('avion', model)](t, boja, pruga);
  const staklo = dio(t, new THREE.CylinderGeometry(0.56, 0.62, 0.4, 14, 1, true, -1.1, 2.2), sjajni(0xbfe6ff, 0.5), 0, 0.7, 0.5);
  staklo.castShadow = false;
  const elisa = new THREE.Group();
  elisa.userData.giba = true;
  elisa.position.set(0, 0.05, E.z);
  dio(elisa, new THREE.BoxGeometry(E.d, 0.2, 0.07), DRVO);
  if (E.kapa) dio(elisa, new THREE.ConeGeometry(E.kapa, 0.75, 16), pruga, 0, 0, 0.3, LEZI);
  else dio(elisa, new THREE.SphereGeometry(0.2, 12, 8), pruga, 0, 0, 0.06);
  const krug = dio(elisa, new THREE.CircleGeometry(E.d / 2, 24), sjajni(0xe8eef4, 0.22), 0, 0, 0.02);
  krug.castShadow = false;
  krug.visible = false;
  t.add(elisa);
  if (stoji) return root; // avion na parkingu peče se zajedno s aerodromom
  spojiNepomicno(t);
  root.userData.update = (dt, v = 0) => {
    elisa.rotation.z += dt * (6 + v * 2.2);
    krug.visible = v > 6;
  };
  return vozilo(root);
}

// ------------------------------------------------------------------ zmajevi: krilo iznad psa
const BOJE_ZMAJA = [[0xff5a5a, 0xffd23f], [0x4aa8ff, 0xffd23f], [0x7ddc5a, 0xff9a3d], [0x8f7bff, 0xff8ad0]];
const CIJEV = 0xd8dde2;
function platno(root, boja, ...trokuti) {
  for (const tocke of trokuti) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(tocke.flat(), 3));
    g.computeVertexNormals();
    dio(root, g, lam(boja, { side: THREE.DoubleSide }));
  }
}
// Svako krilo iz garaže: platno i kostur. Trapez koji pas drži zajednički je svima.
const ZMAJ_IZGLED = {
  /** Trokutasto krilo, svaka strana u dvije boje, blago podignuta prema vrhu. */
  leptir(root, b1, b2) {
    const nos = [0, 2.0, 1.9];
    const rep = [0, 1.95, -1.2];
    for (const s of [-1, 1]) {
      const vrh = [s * 4.1, 2.25, -0.9];
      const pol = [s * 2.05, 2.1, 0.5];
      const polR = [s * 2.0, 1.9, -1.0];
      platno(root, b1, [nos, pol, rep], [pol, polR, rep]);
      platno(root, b2, [pol, vrh, polR]);
      stap(root, nos, vrh, 0.045, CIJEV);
      stap(root, [0, 1.98, 0.3], [s * 2.4, 2.1, 0.15], 0.03, CIJEV);
    }
    stap(root, nos, rep, 0.045, CIJEV);
  },
  /** Ptičja krila povijena unatrag, s perima na rubu i repom. */
  sokol(root, b1, b2) {
    const nos = [0, 2.02, 2.1];
    const rep = [0, 1.95, -0.7];
    for (const s of [-1, 1]) {
      const lakat = [s * 1.7, 2.3, 1.15];
      const vrh = [s * 3.9, 2.05, -1.9];
      const u = [s * 1.5, 2.0, -0.45];
      platno(root, b1, [nos, lakat, rep], [lakat, u, rep]);
      // pera: četiri uska trokuta od lakta do vrha
      let prije = u;
      for (let k = 1; k <= 4; k++) {
        const f = k / 4;
        const rub = [s * (1.7 + 2.2 * f), 2.3 - 0.25 * f, 1.15 - 3.05 * f];
        const p = [s * (1.5 + 2.2 * f), 1.98, -0.75 - 1.5 * f];
        const od = [s * (1.7 + 2.2 * (f - 0.25)), 2.3 - 0.25 * (f - 0.25), 1.15 - 3.05 * (f - 0.25)];
        platno(root, k % 2 ? b2 : b1, [od, rub, p], [od, p, prije]);
        prije = rub;
      }
      platno(root, b2, [[0, 1.95, -0.6], [s * 0.75, 1.98, -1.9], [0, 1.95, -1.55]]);
      stap(root, nos, lakat, 0.045, CIJEV);
      stap(root, lakat, vrh, 0.04, CIJEV);
      stap(root, [0, 1.98, 0.4], lakat, 0.03, CIJEV);
    }
    stap(root, nos, [0, 1.95, -1.5], 0.045, CIJEV);
    // glava s kljunom
    dio(root, new THREE.SphereGeometry(0.24, 14, 10), b1, 0, 2.06, 2.15);
    dio(root, new THREE.ConeGeometry(0.11, 0.42, 8), 0xffb02e, 0, 2.02, 2.48, [Math.PI / 2, 0, 0]);
    for (const s of [-1, 1]) dio(root, new THREE.SphereGeometry(0.05, 8, 6), 0x1d1d22, s * 0.16, 2.14, 2.3);
  },
  /** Dva sloja platna, široka i zaobljena kao oblak. */
  oblak(root, b1, b2) {
    const N = 6;
    const bijela = 0xf7fbff;
    for (const [y, w, d, a, b] of [[2.0, 4.5, 1.35, b1, bijela], [2.95, 5.1, 1.5, bijela, b2]]) {
      const gore = (x) => y + 0.55 * (1 - (x / w) ** 2);
      for (let k = -N; k < N; k++) {
        const [x1, x2] = [(k / N) * w, ((k + 1) / N) * w];
        const dub = (x) => d * Math.sqrt(1 - 0.72 * (x / w) ** 2);
        const [p1, p2] = [[x1, gore(x1), dub(x1)], [x2, gore(x2), dub(x2)]];
        const [r1, r2] = [[x1, gore(x1) - 0.12, -dub(x1)], [x2, gore(x2) - 0.12, -dub(x2)]];
        platno(root, k & 1 ? a : b, [p1, p2, r2], [p1, r2, r1]);
        // valoviti stražnji rub
        dio(root, new THREE.SphereGeometry(1, 10, 6), k & 1 ? a : b, (x1 + x2) / 2, (r1[1] + r2[1]) / 2, (r1[2] + r2[2]) / 2).scale.set(w / N / 2, 0.06, 0.32);
      }
    }
    for (const s of [-1, 1]) {
      for (const x of [1.3, 3.4]) stap(root, [s * x, 2.45 - x * 0.05, 0.2], [s * x, 3.42 - x * 0.05, 0.2], 0.035, CIJEV);
      stap(root, [0, 2.45, 0.35], [s * 4.3, 2.05, 0.25], 0.035, CIJEV);
    }
    stap(root, [0, 2.4, 1.3], [0, 2.3, -1.3], 0.045, CIJEV);
  },
};
export function napraviZmaj(i = 0, model = '') {
  const root = new THREE.Group();
  root.name = 'zmaj';
  const id = cistoVozilo('zmaj', model);
  ZMAJ_IZGLED[id](root, ...BOJE_ZMAJA[i % BOJE_ZMAJA.length]);
  const y = id === 'oblak' ? 2.4 : 1.95;
  for (const s of [-1, 1]) {
    stap(root, [0, y, 0.35], [s * 0.62, 0.35, 0.75], 0.03, CIJEV);
    stap(root, [s * 0.18, y, -0.1], [s * 0.2, 0.55, -0.15], 0.018, 0x3a3a45);
  }
  stap(root, [-0.62, 0.35, 0.75], [0.62, 0.35, 0.75], 0.035, 0x3a3a45);
  root.userData.update = () => {};
  return vozilo(root);
}

// ------------------------------------------------------------------ mjesta u svijetu
function natpis(A, x, z, linije, bg, ry = 0) {
  A.valjak(0.09, 0.11, 1.6, 0x6b4a2e, x, 0.8, z, 7);
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  A.kutija(3.3, 1.05, 0.1, 0x6b4a2e, x, 2.1, z, ry);
  A.ploca(linije, x + s * 0.07, 2.1, z + c * 0.07, ry, 3.1, 0.9, bg);
  A.ploca(linije, x - s * 0.07, 2.1, z - c * 0.07, ry + Math.PI, 3.1, 0.9, bg);
  A.krug(x, z, 0.2, 2.6);
}
const plosno = (A, w, d, b, x, y, z) => {
  const o = A.mesh(new THREE.PlaneGeometry(w, d), lam(b, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), x, y, z, [-Math.PI / 2, 0, 0], false);
  o.userData.razmakIgnore = true;
  return o;
};

function aerodrom(a, W) {
  const A = alat(a, W);
  const pola = a.pista / 2;
  // pista: utabana zemlja, bijela crta po sredini, pragovi i stožci uz rub
  plosno(A, a.pista, PISTA.sirina, 0x8d8a84, 0, 0.03, PISTA.z);
  for (let x = 12 - pola; x <= pola - 12; x += 8) plosno(A, 4, 0.35, 0xffffff, x, 0.045, PISTA.z);
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) plosno(A, 3.4, 0.7, 0xffffff, s * (pola - 3.2), 0.045, PISTA.z + i * 1.45);
  for (let x = 2 - pola; x <= pola - 2; x += 12) for (const s of [-1, 1]) A.stozac(0.22, 0.5, 0xff8a2a, x, 0.25, PISTA.z + s * (PISTA.sirina / 2 + 0.7), 8);
  plosno(A, 62, 11, 0xa39a8a, -6, 0.03, PARKING_Z);
  // tri aviona za posudbu
  for (const b of BOJE_AVIONA) {
    const o = napraviAvion(b.id, true, GARAZA.avion[b.id].id);
    o.name = '';
    o.position.set(b.x, SJEDALO, PARKING_Z);
    o.rotation.y = Math.PI;
    A.g.add(o);
    A.zid(b.x, PARKING_Z - 1.4, 1.5, 2.6, 1.6);
    A.zid(b.x, PARKING_Z + 2.2, 0.8, 4, 1.3);
  }
  // hangar
  {
    const x = -46;
    const z = 9;
    for (const s of [-1, 1]) {
      A.kutija(0.3, 4.2, 9, 0xb8c4cc, x + s * 6, 2.1, z);
      A.zid(x + s * 6, z, 0.4, 9, 6);
    }
    A.kutija(12, 4.2, 0.3, 0xb8c4cc, x, 2.1, z + 4.5);
    A.zid(x, z + 4.5, 12, 0.4, 6);
    A.mesh(new THREE.CylinderGeometry(6.2, 6.2, 9.4, 24, 1, true, Math.PI / 2, Math.PI), lam(0xd9574a, { side: THREE.DoubleSide }), x, 4.1, z, [Math.PI / 2, 0, Math.PI]).scale.set(1, 1, 0.42);
    A.mesh(new THREE.CircleGeometry(6.1, 24, 0, Math.PI), lam(0xb8c4cc, { side: THREE.DoubleSide }), x, 4.1, z + 4.5).scale.y = 0.42;
    A.ploca([a.natpis], x, 3.9, z - 4.62, Math.PI, 7, 0.8, '#1f3f66');
    A.kutija(11.7, 0.9, 0.16, 0x9fb0ba, x, 3.9, z - 4.5);
    for (const [dx, dz, b] of [[-4.4, 2.6, 0x8a6238], [-3.2, 2.9, 0xb08a5a], [4.2, 2.8, 0x5a7a8a]]) {
      A.kutija(1, 1, 1, b, x + dx, 0.5, z + dz, dx);
      A.krug(x + dx, z + dz, 0.6, 1);
    }
  }
  // vjetrulja
  A.valjak(0.07, 0.1, 5.4, 0xf2f2f2, 40, 2.7, 13, 7);
  A.krug(40, 13, 0.2, 5.4);
  const v = new THREE.Group();
  v.position.set(40, 5.2, 13);
  for (let i = 0; i < 4; i++) dio(v, new THREE.CylinderGeometry(0.34 - i * 0.05, 0.38 - i * 0.05, 0.6, 10, 1, true), lam(i % 2 ? 0xffffff : 0xff6a3a, { side: THREE.DoubleSide }), 0, -i * 0.05, 0.4 + i * 0.6, [Math.PI / 2, 0, 0]);
  A.g.add(v);
  A.mice(v, (o, dt, t) => o.rotation.set(Math.sin(t * 2.3) * 0.1 + 0.08, 1 + Math.sin(t * 0.5) * 0.4, 0));
  natpis(A, 6, 3, ['✈️ AVIONI', 'priđi i pritisni E'], '#1f3f66', Math.PI);
  return A;
}

function zmajiste(z, i, W) {
  const A = alat({ ...z, r: 4 }, W);
  A.g.rotation.y = z.ry;
  // zmaj na niskom stalku, okrenut prema meti
  const o = napraviZmaj(i, GARAZA.zmaj[i % GARAZA.zmaj.length].id);
  o.name = '';
  o.position.y = 0.15;
  A.g.add(o);
  for (const s of [-1, 1]) stap(A.g, [s * 0.9, 0, -1.4], [s * 0.3, 2, -0.9], 0.05, 0x8a5a32);
  const kut = 2.3;
  A.valjak(0.08, 0.1, 1.36, 0x6b4a2e, kut, 0.68, -2, 7);
  A.kutija(2, 0.72, 0.08, 0x6b4a2e, kut, 1.7, -2);
  A.ploca(['🪁 ZMAJ', 'pogodi metu'], kut, 1.7, -2.06, Math.PI, 1.85, 0.6, '#7a3a8a');
  return A;
}

/** Obojeni krug koji prati oblik livade. */
function meta(m, W) {
  const A = alat(m, W);
  const prsten = (a, b, boja, y) => {
    const g = new THREE.RingGeometry(a, b, 36, 4).rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, A.tlo(p.getX(i), p.getZ(i)) + y);
    g.computeVertexNormals();
    const o = new THREE.Mesh(g, lam(boja, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    o.receiveShadow = true;
    o.userData.razmakIgnore = true;
    A.g.add(o);
  };
  prsten(5, 8.8, 0xff5a5a, 0.07);
  prsten(2.5, 5, 0xffffff, 0.08);
  prsten(0, 2.5, 0xffd23f, 0.09);
  return A;
}

/** Prijavi aerodrom, zmajišta i mete svijetu Divljine. Vraća { kolutovi, topli } koje pali letenje.js. */
export function dodajLetenje(W) {
  const giba = [];
  const uzmi = (A) => {
    for (const [o, fn] of A.giba) giba.push([A.g, o, fn]);
    return A.g;
  };
  for (const a of AEROI) W.mjesto(a.x, a.z, () => uzmi(aerodrom(a, W)), { doseg: 520, r: a.w / 2, spoji: true });
  ZMAJISTA.forEach((z, i) => W.mjesto(z.x, z.z, () => uzmi(zmajiste(z, i, W)), { doseg: 260, r: 5, spoji: true }));
  for (const m of METE_ZMAJA) W.mjesto(m.x, m.z, () => uzmi(meta(m, W)), { doseg: 420, r: m.r, spoji: true });
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of giba) if (g.visible) fn(o, dt, t);
  });
  return { root: W.root, kolutovi: null, topli: null };
}

/** Kolutovi se naprave tek kad pas prvi put sjedne u avion ili krene utrka. */
export function napraviKolutove(gy, lista = KOLUTOVI) {
  const root = new THREE.Group();
  root.name = 'kolutovi';
  root.userData.razmakIgnore = true;
  root.visible = false;
  const geo = new THREE.TorusGeometry(KOLUT_R, 0.42, 8, 32);
  const sj = new THREE.CircleGeometry(KOLUT_R - 0.3, 28);
  lista.forEach((k, i) => {
    const o = new THREE.Group();
    const prije = lista[i ? i - 1 : 0];
    const posl = lista[Math.min(lista.length - 1, i + 1)];
    o.position.set(k.x, Math.max(0, gy(k.x, k.z)) + k.h, k.z);
    o.rotation.y = Math.atan2(posl.x - prije.x, posl.z - prije.z);
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const s = new THREE.Mesh(sj, sjajni(0xffd23f, 0.22));
    for (const q of [p, s]) {
      q.userData.razmakIgnore = true;
      o.add(q);
    }
    root.add(o);
  });
  return root;
}

/** Stup toplog zraka: prozirni plašt i prstenovi koji se dižu. */
export function napraviTopli(r, h) {
  const root = new THREE.Group();
  root.name = 'topli zrak';
  root.visible = false;
  const plast = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.55, h, 24, 1, true), sjajni(0xffd9a0, 0.1));
  plast.position.y = h / 2;
  root.add(plast);
  const prsteni = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 5, 28).rotateX(Math.PI / 2), sjajni(0xfff0c8, 0.6));
    root.add(p);
    prsteni.push(p);
  }
  root.traverse((o) => (o.userData.razmakIgnore = true));
  root.userData.update = (t) => prsteni.forEach((p, i) => {
    const f = (t * 0.09 + i / prsteni.length) % 1;
    p.position.y = f * h;
    p.scale.setScalar(r * (0.55 + 0.45 * f));
    p.material.opacity = 0.6 * Math.sin(f * Math.PI);
  });
  return root;
}
