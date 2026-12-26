// Zaobljeni likovi: ljudi i konji. Isti raspored dijelova i isti obris kao prije
// (visina, mjesto glave i nogu), pa oznake iznad glave, jahanje i sudari ostaju isti.
import * as THREE from 'three';
import { povrsina } from './povrsine.js';

const mats = new Map();
function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts);
  if (!mats.has(k)) mats.set(k, new THREE.MeshLambertMaterial({ color, ...opts }));
  return mats.get(k);
}
const crno = new THREE.MeshBasicMaterial({ color: 0x1d1612 });
const bijelo = new THREE.MeshBasicMaterial({ color: 0xffffff });

const kugla = new THREE.SphereGeometry(1, 20, 14);
const kapa = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
const osmijeh = new THREE.TorusGeometry(0.055, 0.009, 5, 12, Math.PI * 0.8);
const obli = new Map();
// kvadar zaobljenih bridova; r = polumjer zaobljenja
export function obliKvadar(w, h, d, r = Math.min(w, h, d) * 0.3) {
  const k = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r.toFixed(3)}`;
  if (obli.has(k)) return obli.get(k);
  const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new THREE.Vector3();
  const u = new THREE.Vector3();
  const s = (x, pola) => {
    // točke mreže se zgusnu prema rubu, da je zaobljenje glatko i s malo trokuta
    const t = x / pola;
    const a = Math.abs(t);
    return Math.sign(t) * (a > 0.4 && a < 0.6 ? pola - r * 0.7 : a <= 0.4 ? 0 : pola);
  };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.set(s(v.x, w / 2), s(v.y, h / 2), s(v.z, d / 2));
    u.set(THREE.MathUtils.clamp(v.x, -w / 2 + r, w / 2 - r), THREE.MathUtils.clamp(v.y, -h / 2 + r, h / 2 - r), THREE.MathUtils.clamp(v.z, -d / 2 + r, d / 2 - r));
    v.sub(u);
    if (v.lengthSq() < 1e-9) v.fromBufferAttribute(n, i);
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    p.setXYZ(i, u.x + v.x * r, u.y + v.y * r, u.z + v.z * r);
  }
  obli.set(k, g);
  return g;
}
const kapsule = new Map();
function kapsula(r, l) {
  const k = `${r}|${l}`;
  if (!kapsule.has(k)) kapsule.set(k, new THREE.CapsuleGeometry(r, l, 5, 12));
  return kapsule.get(k);
}
function dio(geo, m, x, y, z, sx = 1, sy = 1, sz = 1, sjena = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = sjena;
  return o;
}

// trup: tijelo okretanja (ramena, struk, bokovi), spljošteno po dubini
const trup = new THREE.LatheGeometry([[0, 0.72], [0.17, 0.725], [0.215, 0.78], [0.205, 0.92], [0.215, 1.1], [0.235, 1.24], [0.215, 1.34], [0.12, 1.41], [0, 1.42]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
const pregaca = new THREE.CylinderGeometry(0.228, 0.24, 0.66, 14, 1, true, -0.85, 1.7);
const sal = new THREE.TorusGeometry(0.135, 0.055, 8, 18);
const rubKape = new THREE.TorusGeometry(0.205, 0.052, 8, 22);
const DUGA_KOSA = /^(ruza|baka_jelka|rea|anja|vesna|mara|dragica|iva|ana|kata|nada|dilj_sanja|dilj_lea|dilj_bara|papuk_(lana|mia|marta|ena|dora|petra|ljilja|nina)|nina|ig_(petra|mira|tena))/;

export function createHuman(npc) {
  const l = npc.look || {};
  const id = npc.id || 'x';
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const koza = mat(l.skin || 0xd8a179);
  const majica = mat(l.shirt || 0x5a7d9a);
  const hlace = mat(l.pants || 0x3a3833);
  const kosa = mat(l.hair || 0x3a2a1e);
  const cipele = mat(0x4a382c);
  // ultra: tkanje na odjeći, a koža bez teksture
  for (const m of [majica, hlace]) povrsina(m, 'tkanina');
  povrsina(koza, 'koza');
  povrsina(kosa, 'koza');
  body.scale.setScalar(0.95 + (id.length % 4) * 0.03);

  for (const x of [-0.105, 0.105]) {
    body.add(dio(kapsula(0.088, 0.54), hlace, x, 0.44, 0));
    body.add(dio(kugla, cipele, x, 0.065, 0.05, 0.1, 0.075, 0.165));
  }
  body.add(dio(trup, majica, 0, 0, 0, 1.06, 1, 0.78));
  body.add(dio(kugla, hlace, 0, 0.76, 0, 0.215, 0.12, 0.165));
  // vrat
  body.add(dio(kapsula(0.07, 0.1), koza, 0, 1.42, 0, 1, 1, 1, false));
  if (l.apron) body.add(dio(pregaca, mat(l.apron, { side: THREE.DoubleSide }), 0, 0.98, 0.012, 1.02, 1, 0.82));
  if (l.scarf) {
    const s = dio(sal, mat(l.scarf), 0, 1.4, 0.01);
    s.rotation.x = Math.PI / 2;
    body.add(s);
    const kraj = dio(obliKvadar(0.1, 0.3, 0.05, 0.022), mat(l.scarf), 0.08, 1.24, 0.185);
    kraj.rotation.set(-0.12, 0, 0.1);
    body.add(kraj);
  }
  if (l.bag) {
    body.add(dio(obliKvadar(0.17, 0.27, 0.3, 0.05), mat(l.bag), 0.31, 0.86, 0.02));
    const remen = dio(obliKvadar(0.05, 0.78, 0.02, 0.009), mat(l.bag), 0.03, 1.13, 0.185);
    remen.rotation.z = 0.62;
    body.add(remen);
  }

  const ruka = (x) => {
    const g = new THREE.Group();
    g.position.set(x, 1.29, 0);
    g.rotation.z = x > 0 ? 0.13 : -0.13;
    g.add(dio(kapsula(0.062, 0.4), majica, 0, -0.23, 0));
    g.add(dio(kugla, koza, 0, -0.52, 0.01, 0.066, 0.078, 0.066));
    return g;
  };
  const armL = ruka(-0.265);
  const armR = ruka(0.265);
  body.add(armL, armR);

  // glava: malo veća nego u stvarnosti, da se izraz lica vidi i izdaleka
  const head = new THREE.Group();
  head.position.set(0, 1.62, 0);
  body.add(head);
  head.add(dio(kugla, koza, 0, 0.02, 0, 0.215, 0.23, 0.21));
  for (const x of [-0.212, 0.212]) head.add(dio(kugla, koza, x, 0.005, -0.005, 0.03, 0.05, 0.038, false));
  const oci = [];
  for (const x of [-0.077, 0.077]) {
    const o = new THREE.Group();
    o.position.set(x, 0.035, 0.188);
    o.rotation.y = x * 2.6;
    o.add(dio(kugla, crno, 0, 0, 0, 0.027, 0.04, 0.018, false));
    o.add(dio(kugla, bijelo, 0.008, 0.015, 0.014, 0.009, 0.011, 0.007, false));
    head.add(o);
    oci.push(o);
    const obrva = dio(kapsula(0.0095, 0.045), kosa, x, 0.108, 0.192, 1, 1, 1, false);
    obrva.rotation.set(0, x * 2.6, Math.PI / 2 - x * 2.2);
    head.add(obrva);
    // rumeni obrazi
    head.add(dio(kugla, mat(new THREE.Color(l.skin || 0xd8a179).lerp(new THREE.Color(0xe8606a), 0.3).getHex()), x * 1.65, -0.04, 0.158, 0.034, 0.024, 0.018, false));
  }
  head.add(dio(kugla, koza, 0, -0.012, 0.212, 0.03, 0.028, 0.03, false));
  const usta = dio(osmijeh, mat(0x9a4a42), 0, -0.052, 0.196, 1, 1, 1, false);
  usta.rotation.set(-0.12, 0, Math.PI + Math.PI * 0.1);
  head.add(usta);

  // kosa: kapa od kose, a uz dugu kosu i pramen straga ili punđa
  const duga = DUGA_KOSA.test(id);
  const k1 = dio(kapa, kosa, 0, 0.045, -0.012, 0.232, 0.225, 0.226);
  k1.rotation.x = -0.32;
  head.add(k1);
  if (duga) {
    if (/ruza|baka|bara|ljilja|dragica|mira|marta|vesna/.test(id) && !l.hat) head.add(dio(kugla, kosa, 0, 0.2, -0.14, 0.095, 0.09, 0.095));
    else {
      head.add(dio(kugla, kosa, 0, -0.08, -0.13, 0.185, 0.22, 0.1));
      for (const x of [-0.18, 0.18]) head.add(dio(kapsula(0.042, 0.17), kosa, x, -0.07, -0.045));
    }
  } else {
    head.add(dio(kugla, kosa, 0, -0.02, -0.085, 0.2, 0.15, 0.145));
    if (/luka$|jozo|duro|stipo|stipe|stanko|joza|roko|kapetan/.test(id)) {
      // brkovi
      for (const x of [-0.036, 0.036]) {
        const b = dio(kugla, kosa, x, -0.052, 0.208, 0.045, 0.017, 0.02, false);
        b.rotation.z = x > 0 ? -0.35 : 0.35;
        head.add(b);
      }
    }
  }
  if (l.bozicna) {
    // crvena (ili vilenjačka zelena) kapa s bijelim rubom i cofom koji pada u stranu
    const c = mat(l.bozicna);
    const b = mat(0xf8f6f0);
    const rub = dio(rubKape, b, 0, 0.115, -0.012);
    rub.rotation.x = Math.PI / 2 - 0.1;
    head.add(rub);
    head.add(dio(new THREE.ConeGeometry(0.222, 0.3, 18), c, 0, 0.26, -0.03));
    const vrh = dio(new THREE.ConeGeometry(0.1, 0.24, 12), c, 0.1, 0.34, -0.04);
    vrh.rotation.z = -1.9;
    head.add(vrh);
    head.add(dio(kugla, b, 0.215, 0.295, -0.04, 0.062, 0.062, 0.062));
  } else if (l.hat) {
    const m = mat(l.hat);
    const obod = dio(new THREE.CylinderGeometry(0.3, 0.32, 0.026, 24), m, 0, 0.155, 0);
    obod.rotation.x = -0.07;
    head.add(obod);
    head.add(dio(new THREE.CylinderGeometry(0.165, 0.222, 0.18, 20), m, 0, 0.245, -0.004));
    head.add(dio(kugla, m, 0, 0.33, -0.004, 0.166, 0.035, 0.166));
    const traka = new THREE.Color(l.hat);
    head.add(dio(new THREE.CylinderGeometry(0.217, 0.227, 0.045, 20), mat(traka.multiplyScalar(0.5).getHex()), 0, 0.19, -0.004, 1, 1, 1, false));
  }

  root.userData.parts = { body, head, armL, armR, oci };
  root.userData.covjek = npc; // ultra grafika po ovome slaže pravo tijelo (ljudi.js)
  // game.js svaki okvir upiše kut prema psu (gledaj) kad je pas blizu
  root.userData.gledaj = null;
  let trep = 1 + (id.length % 5);
  let mahanje = 0;
  let bioBlizu = false;
  const faza = id.length * 1.7;
  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.4 + faza) * 0.008;
    body.rotation.z = Math.sin(t * 0.7 + faza) * 0.012;
    const g = root.userData.gledaj;
    // kad pas dođe, lik mu jednom mahne
    if (g != null && !bioBlizu) mahanje = 1.8;
    bioBlizu = g != null;
    mahanje = Math.max(0, mahanje - dt);
    const m = Math.min(1, mahanje * 3, (1.8 - mahanje) * 4);
    const k = Math.min(1, dt * 6);
    armL.rotation.x = Math.sin(t * 1.1) * 0.06;
    armR.rotation.x = Math.sin(t * 1.1 + 1) * 0.05 * (1 - m);
    armR.rotation.z = 0.13 + m * (2.35 + Math.sin(t * 11) * 0.28);
    const cilj = g != null ? Math.max(-1.05, Math.min(1.05, g)) : Math.sin(t * 0.6 + faza) * 0.18;
    head.rotation.y += (cilj - head.rotation.y) * k;
    head.rotation.x += ((g != null ? 0.2 : 0) - head.rotation.x) * k;
    trep -= dt;
    for (const o of oci) o.scale.y = trep < 0.11 ? 0.12 : 1;
    root.userData.ljudski?.pokret(dt, t, m, trep < 0.11, cilj - head.rotation.y);
    if (trep < 0) trep = 2.2 + ((faza * 13 + t) % 3);
  };
  return root;
}

export function createHorse(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const dlaka = mat(l.body || 0x6b4b33);
  const griva = mat(l.mane || 0x2b211a);
  const njuska = mat(l.muzzle || 0xc9a583);

  const tijelo = dio(kapsula(0.36, 0.86), dlaka, 0, 1.3, 0, 1, 1, 1.02);
  tijelo.rotation.x = Math.PI / 2;
  body.add(tijelo);
  body.add(dio(kugla, dlaka, 0, 1.33, 0.56, 0.36, 0.4, 0.34));
  body.add(dio(kugla, dlaka, 0, 1.36, -0.56, 0.385, 0.4, 0.4));
  const vrat = dio(kapsula(0.185, 0.62), dlaka, 0, 1.76, 0.88, 0.86, 1, 1.3);
  vrat.rotation.x = 0.5;
  body.add(vrat);

  const headG = new THREE.Group();
  headG.position.set(0, 2.1, 1.16);
  body.add(headG);
  headG.add(dio(kugla, dlaka, 0, 0.02, -0.02, 0.165, 0.18, 0.21));
  const nos = dio(kapsula(0.115, 0.34), dlaka, 0, -0.07, 0.24, 1, 1, 1);
  nos.rotation.x = 1.86;
  headG.add(nos);
  headG.add(dio(kugla, njuska, 0, -0.14, 0.47, 0.128, 0.118, 0.14));
  for (const x of [-0.05, 0.05]) headG.add(dio(kugla, crno, x, -0.11, 0.597, 0.017, 0.022, 0.012, false));
  const uha = [];
  for (const x of [-0.09, 0.09]) {
    const uho = dio(new THREE.ConeGeometry(0.055, 0.2, 10), dlaka, x, 0.22, -0.05, 1, 1, 0.6);
    uho.rotation.z = -x * 2;
    headG.add(uho);
    uha.push(uho);
    headG.add(dio(kugla, crno, x * 1.6, 0.05, 0.1, 0.028, 0.038, 0.036, false));
    headG.add(dio(kugla, bijelo, x * 1.76, 0.066, 0.118, 0.009, 0.01, 0.01, false));
  }
  // griva: preklopljeni pramenovi niz vrat i čuperak na čelu
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const p = dio(kugla, griva, i % 2 ? 0.045 : -0.045, 2.26 - t * 0.68, 0.98 - t * 0.44, 0.075, 0.17, 0.105);
    p.rotation.x = 0.5;
    p.rotation.z = i % 2 ? -0.35 : 0.35;
    body.add(p);
  }
  headG.add(dio(kugla, griva, 0, 0.17, 0.05, 0.06, 0.09, 0.07));
  const tail = new THREE.Group();
  tail.position.set(0, 1.6, -0.92);
  const r1 = dio(kapsula(0.075, 0.36), griva, 0, -0.18, -0.05);
  r1.rotation.x = 0.32;
  tail.add(r1);
  tail.add(dio(kugla, griva, 0, -0.55, -0.13, 0.105, 0.34, 0.105));
  body.add(tail);

  const legs = [];
  for (const [x, z] of [[-0.22, 0.6], [0.22, 0.6], [-0.22, -0.62], [0.22, -0.62]]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.05, z);
    pivot.add(dio(kugla, dlaka, 0, -0.03, 0, 0.145, 0.3, z < 0 ? 0.2 : 0.16));
    pivot.add(dio(kapsula(0.078, 0.62), dlaka, 0, -0.5, 0));
    pivot.add(dio(kugla, dlaka, 0, -0.5, 0.01, 0.092, 0.1, 0.095, false));
    pivot.add(dio(new THREE.CylinderGeometry(0.085, 0.112, 0.13, 14), griva, 0, -0.985, 0.012));
    body.add(pivot);
    legs.push(pivot);
  }

  const faza = (l.body || 1) % 7;
  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.2 + faza) * 0.012;
    headG.rotation.x = Math.sin(t * 0.9 + faza) * 0.06;
    headG.rotation.y = Math.sin(t * 0.4 + faza) * 0.1;
    tail.rotation.x = Math.sin(t * 1.1) * 0.1;
    tail.rotation.z = Math.sin(t * 1.7 + faza) * 0.16;
    uha[0].rotation.x = Math.max(0, Math.sin(t * 0.8 + faza) - 0.92) * 5;
    legs[0].rotation.x = Math.sin(t * 0.9) * 0.03;
    legs[3].rotation.x = Math.sin(t * 0.9 + 1) * 0.03;
  };
  root.userData.noge = legs;
  return root;
}
