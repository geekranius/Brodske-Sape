// Izgled Božića: okićeni bor, lampice po gradu, kutije s kuglicama, pokloni i snijeg koji pada.
// Sve je spojeno u malo mreža jer se igra i na mobitelu: bor je pet poziva crtanja, sve lampice
// u gradu tri. Bez novih svjetala, jer bi zbog njih zastala slika dok se sve ponovno priprema.
import * as THREE from 'three';
import { spojiNepomicno } from './spoji.js';
import { KUGLICE } from './bozic-podaci.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const BOJE = [0xff4a3a, 0xffd23f, 0x4fd06a, 0x4aa0ff, 0xff7ac8];
const nista = new THREE.Object3D();
const dio = (g, geo, boja, x = 0, y = 0, z = 0, rot = null) => {
  const m = new THREE.Mesh(geo, typeof boja === 'number' ? lam(boja) : boja);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  m.castShadow = true;
  g.add(m);
  return m;
};
const tiho = (o) => {
  o.userData.razmakIgnore = true;
  o.castShadow = false;
  return o;
};

let sjajT = null;
function sjajSlika() {
  if (sjajT) return sjajT;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return (sjajT = new THREE.CanvasTexture(c));
}

/** Kat bora: stožac s nazubljenim rubom, da izgleda kao grane, a ne kao čunj. */
function katGeo(r, h, zubi, dubina) {
  const n = zubi * 2;
  const g = new THREE.ConeGeometry(r, h, n, 1, true);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) continue;
    const k = i % 2 ? 0.8 : 1;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) - (i % 2 ? 0 : dubina), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function zvijezdaGeo(r) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const q = i % 2 ? r * 0.45 : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  const d = r * 0.3;
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
}

/** Zamotan poklon stranice oko 1 × s, jedna mreža. */
export function napraviPoklon(boja, vrpca, s = 1, visina = 0.8) {
  const g = new THREE.Group();
  const h = visina;
  dio(g, new THREE.BoxGeometry(1, h, 1), boja, 0, h / 2, 0);
  dio(g, new THREE.BoxGeometry(1.08, 0.14, 1.08), boja, 0, h, 0);
  dio(g, new THREE.BoxGeometry(0.2, h + 0.1, 1.11), vrpca, 0, h / 2 + 0.03, 0);
  dio(g, new THREE.BoxGeometry(1.11, h + 0.1, 0.2), vrpca, 0, h / 2 + 0.03, 0);
  for (const k of [-1, 1]) dio(g, new THREE.TorusGeometry(0.17, 0.055, 5, 10), vrpca, k * 0.16, h + 0.2, 0, [0, k * 0.5, k * 0.5]);
  spojiNepomicno(g);
  g.scale.setScalar(s);
  return g;
}
const PAROVI = [[0xd8302c, 0xffe27a], [0x2f8a46, 0xffffff], [0x3a6ad0, 0xffd23f], [0x9a4ad0, 0xffffff], [0xffb52e, 0xd8302c], [0xf4f4f4, 0xd8302c]];
export const poklonPoRedu = (i, s, h) => napraviPoklon(...PAROVI[i % PAROVI.length], s, h);

/**
 * Okićeni bor. kiti(k) = koliko je okićen (0–1); odozdo prema gore. update(t) = treptanje i zvijezda.
 * pokloni = koliko poklona leži ispod njega.
 */
export function napraviBor({ h = 8, pokloni = 0 } = {}) {
  const root = new THREE.Group();
  root.name = 'bozicniBor';
  const R = h * 0.31;
  const tijelo = new THREE.Group();
  root.add(tijelo);
  dio(tijelo, new THREE.CylinderGeometry(h * 0.03, h * 0.045, h * 0.22, 9), 0x6b4a2e, 0, h * 0.1, 0);
  const KATOVA = 5;
  for (let i = 0; i < KATOVA; i++) {
    const u = i / (KATOVA - 1);
    const r = R * (1 - u * 0.72);
    const v = h * (0.3 - u * 0.06);
    const y = h * (0.14 + u * 0.6) + v / 2;
    dio(tijelo, katGeo(r, v, 11 - i, h * 0.025), i % 2 ? 0x2c7340 : 0x25653a, 0, y, 0, [0, i * 0.7, 0]);
    // snijeg na granama: tanji bijeli kat koji viri iznad zelenog
    dio(tijelo, katGeo(r * 0.62, v * 0.64, 11 - i, h * 0.02), 0xf2f7fc, 0, y + v * 0.245, 0, [0, i * 0.7, 0]);
  }
  // nanos snijega oko debla
  const nanos = dio(tijelo, new THREE.SphereGeometry(1, 20, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xf2f7fc);
  nanos.scale.set(R * 1.12, 0.16, R * 1.12);
  spojiNepomicno(tijelo);

  // kuglice i lampice idu spiralom od dna do vrha, na rubu grana
  const naGrani = (u, a, van) => {
    const kat = Math.min(KATOVA - 1, Math.floor(u * KATOVA));
    const f = u * KATOVA - kat; // 0 = dno kata
    const uk = kat / (KATOVA - 1);
    const r = R * (1 - uk * 0.72);
    const v = h * (0.3 - uk * 0.06);
    const y = h * (0.14 + uk * 0.6) + f * v * 0.5;
    const q = r * (1 - f * 0.5) * 0.9 + van;
    return [Math.sin(a) * q, y, Math.cos(a) * q];
  };
  const KUGLI = 54;
  const kugle = tiho(new THREE.InstancedMesh(new THREE.SphereGeometry(h * 0.024, 9, 7), new THREE.MeshLambertMaterial({ emissive: 0x3a3a3a }), KUGLI));
  const c = new THREE.Color();
  for (let i = 0; i < KUGLI; i++) {
    nista.position.set(...naGrani(i / KUGLI, i * 2.4, h * 0.012));
    nista.scale.setScalar(1);
    nista.updateMatrix();
    kugle.setMatrixAt(i, nista.matrix);
    kugle.setColorAt(i, c.setHex(KUGLICE[i % 4].hex));
  }
  root.add(kugle);
  const LAMPI = 60;
  const lampice = [0, 1].map((s) => {
    const m = tiho(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(h * 0.011, 1), new THREE.MeshBasicMaterial(), LAMPI));
    for (let i = 0; i < LAMPI; i++) {
      const u = (i + s * 0.5) / LAMPI;
      nista.position.set(...naGrani(u, u * 46 + s * 0.2, h * 0.016));
      nista.updateMatrix();
      m.setMatrixAt(i, nista.matrix);
      m.setColorAt(i, c.setHex(s ? 0xffe9b0 : BOJE[i % BOJE.length]));
    }
    root.add(m);
    return m;
  });
  const zlato = new THREE.MeshLambertMaterial({ color: 0xffd84a, emissive: 0xb07a10 });
  const zvijezda = tiho(new THREE.Mesh(zvijezdaGeo(h * 0.07), zlato));
  zvijezda.name = 'zvijezda';
  zvijezda.position.y = h * 1.02;
  root.add(zvijezda);
  const sjaj = tiho(new THREE.Sprite(new THREE.SpriteMaterial({ map: sjajSlika(), color: 0xffd98a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })));
  sjaj.position.y = h * 1.02;
  root.add(sjaj);
  for (let i = 0; i < pokloni; i++) {
    const a = -0.75 + (i / Math.max(1, pokloni - 1)) * 1.5;
    const p = poklonPoRedu(i, 0.62 + (i % 3) * 0.16, 0.6 + (i % 2) * 0.35);
    p.position.set(Math.sin(a) * R * (0.98 + (i % 2) * 0.14), 0.04, Math.cos(a) * R * (0.98 + (i % 2) * 0.14));
    p.rotation.y = i * 1.3;
    root.add(p);
  }
  let k = 1;
  return {
    root,
    kiti(n) {
      k = Math.max(0, Math.min(1, n));
      kugle.count = Math.round(KUGLI * k);
      for (const l of lampice) l.count = Math.round(LAMPI * k);
      zlato.emissive.setHex(k >= 1 ? 0xb07a10 : 0x2a1c04);
      sjaj.visible = k >= 1;
    },
    get okicen() {
      return k;
    },
    update(t) {
      zvijezda.rotation.y = t * 0.7;
      sjaj.scale.setScalar(h * (0.34 + Math.sin(t * 2.1) * 0.04));
      lampice[0].material.color.setScalar(0.72 + Math.sin(t * 2.6) * 0.28);
      lampice[1].material.color.setScalar(0.72 - Math.sin(t * 2.6) * 0.28);
    },
  };
}

/** Nizovi lampica: svaki je [ax, ay, az, bx, by, bz, provjes]. Žica i dvije skupine koje trepću naizmjence. */
export function napraviLampice(nizovi, razmak = 0.95) {
  const root = new THREE.Group();
  root.name = 'bozicneLampice';
  const zica = [];
  const tocke = [];
  for (const [ax, ay, az, bx, by, bz, pro = 0.8] of nizovi) {
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay, bz - az) / razmak));
    let pr = null;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = [ax + (bx - ax) * u, ay + (by - ay) * u - Math.sin(u * Math.PI) * pro, az + (bz - az) * u];
      if (pr) zica.push(...pr, ...p);
      if (i && i < n) tocke.push(p);
      pr = p;
    }
  }
  const zg = new THREE.BufferGeometry();
  zg.setAttribute('position', new THREE.Float32BufferAttribute(zica, 3));
  root.add(tiho(new THREE.LineSegments(zg, new THREE.LineBasicMaterial({ color: 0x24402c }))));
  const geo = new THREE.IcosahedronGeometry(0.085, 1);
  const c = new THREE.Color();
  const grupe = [0, 1].map((s) => {
    const l = tocke.filter((_, i) => i % 2 === s);
    const m = tiho(new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), l.length));
    l.forEach((p, i) => {
      nista.position.set(p[0], p[1] - 0.1, p[2]);
      nista.scale.setScalar(1);
      nista.updateMatrix();
      m.setMatrixAt(i, nista.matrix);
      m.setColorAt(i, c.setHex(BOJE[(i * 2 + s) % BOJE.length]));
    });
    root.add(m);
    return m;
  });
  return {
    root,
    broj: tocke.length,
    update(t) {
      grupe[0].material.color.setScalar(0.75 + Math.sin(t * 2) * 0.25);
      grupe[1].material.color.setScalar(0.75 - Math.sin(t * 2) * 0.25);
    },
  };
}

/** Sanduk s kuglicama jedne boje, sa stupićem na kojem je velika kugla (vidi se izdaleka). */
export function napraviSanduk(boja) {
  const root = new THREE.Group();
  const g = new THREE.Group();
  root.add(g);
  dio(g, new THREE.BoxGeometry(1.2, 0.12, 0.9), 0x8a5f38, 0, 0.1, 0);
  for (const s of [-1, 1]) {
    dio(g, new THREE.BoxGeometry(1.2, 0.5, 0.09), 0xa9794a, 0, 0.32, s * 0.42);
    dio(g, new THREE.BoxGeometry(0.09, 0.5, 0.9), 0xa9794a, s * 0.57, 0.32, 0);
  }
  for (let i = 0; i < 11; i++) dio(g, new THREE.SphereGeometry(0.17, 9, 7), boja, -0.38 + (i % 4) * 0.25, 0.42 + (i > 7 ? 0.2 : 0), -0.24 + Math.floor((i % 8) / 4) * 0.42);
  dio(g, new THREE.CylinderGeometry(0.05, 0.06, 2.6, 7), 0xf2f2f2, 0, 1.3, -0.52);
  spojiNepomicno(g);
  const znak = dio(root, new THREE.SphereGeometry(0.3, 14, 10), lam(boja, { emissive: boja, emissiveIntensity: 0.35 }), 0, 2.75, -0.52);
  znak.name = 'znak';
  root.userData.znak = znak;
  return root;
}

/** Kuglica koju pas nosi. */
export function napraviKuglicu(boja) {
  const g = new THREE.Group();
  dio(g, new THREE.SphereGeometry(0.19, 14, 10), lam(boja, { emissive: boja, emissiveIntensity: 0.2 }), 0, -0.08, 0);
  dio(g, new THREE.CylinderGeometry(0.05, 0.06, 0.07, 8), 0xe8c25a, 0, 0.13, 0);
  return g;
}

/** Izgubljeni poklon: paket sa svjetlosnim stupom koji se vidi iznad krovova. */
export function napraviIzgubljeni(i) {
  const root = new THREE.Group();
  const paket = poklonPoRedu(i, 0.62, 0.8);
  root.add(paket);
  const sv = (geo, op) => {
    const m = tiho(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide })));
    root.add(m);
    return m;
  };
  const stup = sv(new THREE.CylinderGeometry(0.3, 0.55, 13, 12, 1, true).translate(0, 6.5, 0), 0.2);
  const krug = sv(new THREE.RingGeometry(0.85, 1.05, 26).rotateX(-Math.PI / 2).translate(0, 0.06, 0), 0.7);
  root.userData = { paket, stup, krug };
  return root;
}

/** Snijeg koji pada oko psa. jako = 0–1. */
export class Snijeg {
  constructor(najvise = 520) {
    const p = new Float32Array(najvise * 3);
    this.s = new Float32Array(najvise);
    for (let i = 0; i < najvise; i++) {
      p[i * 3] = (Math.random() - 0.5) * 44;
      p[i * 3 + 1] = Math.random() * 20;
      p[i * 3 + 2] = (Math.random() - 0.5) * 44;
      this.s[i] = Math.random();
    }
    this.p = p;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.n = najvise;
    this.mesh = tiho(new THREE.Points(this.geo, new THREE.PointsMaterial({ size: 0.3, map: sjajSlika(), transparent: true, opacity: 0, depthWrite: false, color: 0xffffff })));
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.jako = 0;
  }
  update(dt, t, pos, zeli, broj) {
    this.jako += (zeli - this.jako) * Math.min(1, dt * 1.2);
    this.mesh.visible = this.jako > 0.02;
    if (!this.mesh.visible) return;
    const n = Math.min(this.n, broj);
    this.geo.setDrawRange(0, n);
    this.mesh.material.opacity = this.jako * 0.9;
    // pahulje ostaju na svom mjestu u svijetu, a kutija ide za psom
    const L = 44;
    const dx = pos.x - (this.x ?? pos.x);
    const dz = pos.z - (this.z ?? pos.z);
    this.x = pos.x;
    this.z = pos.z;
    const p = this.p;
    for (let i = 0; i < n; i++) {
      const j = i * 3;
      let x = p[j] - dx + Math.sin(t * 0.7 + this.s[i] * 20) * dt * 0.5;
      let z = p[j + 2] - dz;
      if (x > L / 2 || x < -L / 2) x -= Math.round(x / L) * L;
      if (z > L / 2 || z < -L / 2) z -= Math.round(z / L) * L;
      p[j] = x;
      p[j + 2] = z;
      p[j + 1] -= dt * (1 + this.s[i] * 0.9);
      if (p[j + 1] < 0) p[j + 1] += 20;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.mesh.position.set(pos.x, pos.y - 1, pos.z);
  }
}
