// Poznata mjesta Zagreba: spomenik banu, katedrala, crkva sv. Marka, Lotrščak i uspinjača, Kamenita
// vrata, Dolac, Zrinjevac, Umjetnički paviljon, Tomislavac, kipovi, stabla, rasvjeta i stube.
// Sve stoji na stvarnim mjestima s karte. Sagradi se tek kad mu pas priđe.
import * as THREE from 'three';
import { createHuman, createHorse } from './likovi.js';
import { textBoard } from './papuk.js';
import { spojiNepomicno } from './spoji.js';
import { ZG, ZG_BOUNDS, zgTlo, zgRub, zgStabla, zgStube, zgZgrade, kvartAt, PRUGE, odCrte } from './zagreb-teren.js';
import { STANDOVI_ZG, KUCICE, GRADIC, ZG_FAST_TRAVEL, ZG_NPCS } from './zagreb-sadrzaj.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const S = (r, n = 12, m = 8) => new THREE.SphereGeometry(r, n, m);
const K = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
// isti materijal za istu boju: dijelovi se tada spoje u malo poziva crtanja
const materijali = new Map();
const lam = (color, extra = {}) => {
  const k = JSON.stringify([color, extra]);
  if (!materijali.has(k)) materijali.set(k, new THREE.MeshLambertMaterial({ color, ...extra }));
  return materijali.get(k);
};
const PI = Math.PI;
const giba = (o) => {
  o.userData.giba = true;
  return o;
};
/** Dvostrešni ili piramidalni krov preko w × d, visine h. */
function krovGeo(w, d, h, strma = 0) {
  const a = w / 2;
  const b = d / 2;
  const c = a - strma;
  const p = [[-a, 0, b], [a, 0, b], [c, h, 0], [-c, h, 0], [a, 0, -b], [-a, 0, -b]];
  const t = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3]];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t.flatMap((x) => x.flatMap((i) => p[i])), 3));
  g.computeVertexNormals();
  return g;
}
const luk = (w, h, d) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h * 0.55);
  s.quadraticCurveTo(-w / 2, h * 0.86, 0, h);
  s.quadraticCurveTo(w / 2, h * 0.86, w / 2, h * 0.55);
  s.lineTo(w / 2, 0);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 6 });
};

const BRONCA = 0x4f6a5c;
// kip se gleda izdaleka: isti oblici s trećinom trokuta
const jeftini = new Map();
function jeftino(o) {
  const g = o.geometry;
  const p = g.parameters || {};
  const k = `${g.type}${JSON.stringify(p)}`;
  if (!jeftini.has(k)) {
    let n = g;
    if (g.type === 'SphereGeometry') n = new THREE.SphereGeometry(p.radius, 9, 6, p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
    else if (g.type === 'CapsuleGeometry') n = new THREE.CapsuleGeometry(p.radius, p.length, 2, 7);
    else if (g.type === 'TorusGeometry') n = new THREE.TorusGeometry(p.radius, p.tube, 4, 9, p.arc);
    jeftini.set(k, n);
  }
  o.geometry = jeftini.get(k);
}
/** Kip: lik iz igre u jednoj boji (bronca, zlato, kamen). */
function kip(look, boja = BRONCA, visina = 1, id = 'kip') {
  const h = createHuman({ id, look });
  const m = lam(boja);
  h.traverse((o) => {
    if (o.isMesh) {
      o.material = m;
      jeftino(o);
      delete o.userData.giba;
    }
  });
  delete h.userData.update;
  delete h.userData.covjek;
  h.scale.setScalar(visina);
  return h;
}
function konjanik(G, g, y, { boja = BRONCA, s = 1.25, sablja = true } = {}) {
  const k = createHorse({ look: {} });
  const m = lam(boja);
  k.traverse((o) => {
    if (!o.isMesh) return;
    o.material = m;
    jeftino(o);
  });
  delete k.userData.update;
  k.position.y = y;
  k.scale.setScalar(s);
  const noge = k.userData.noge;
  if (noge) noge[1].rotation.x = -0.9;
  g.add(k);
  const j = kip({}, boja, s * 0.9, 'jahac');
  j.position.set(0, y + 0.95 * s, -0.05);
  j.userData.parts.armR.rotation.x = sablja ? -1.9 : -1.2;
  g.add(j);
  G.dio(g, C(0.16, 0.2, 0.34, 10), m, 0, y + 0.95 * s + 1.78 * s, -0.05); // kalpak
  if (sablja) G.dio(g, B(0.05, 0.07, 1.5), m, 0.3 * s, y + 0.95 * s + 1.5 * s, 1.2 * s, -0.25);
  return k;
}
function postolje(G, g, w, d, h, boja = 0xb8b0a2) {
  G.dio(g, B(w + 0.7, 0.3, d + 0.7), 0x9b9488, 0, 0.15, 0);
  G.dio(g, B(w, h - 0.5, d), boja, 0, 0.3 + (h - 0.5) / 2, 0);
  G.dio(g, B(w + 0.3, 0.22, d + 0.3), 0x9b9488, 0, h - 0.1, 0);
}
function toranj(G, g, x, z, w, h, zid, krov, vrsta = 'lukovica') {
  G.dio(g, B(w, h, w), zid, x, h / 2, z);
  G.dio(g, B(w + 0.35, 0.3, w + 0.35), 0xf4efe2, x, h, z);
  for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, PI / 2], [0, -1, PI], [-1, 0, -PI / 2]]) {
    G.dio(g, luk(w * 0.34, w * 0.62, 0.1), 0x3a3f48, x + dx * w * 0.5, h - w * 0.95, z + dz * w * 0.5, 0, ry);
    const sat = G.dio(g, C(w * 0.17, w * 0.17, 0.12, 18), 0xfaf6e8, x + dx * (w * 0.5 + 0.02), h - w * 1.35, z + dz * (w * 0.5 + 0.02), PI / 2, 0, dx ? PI / 2 : 0);
    sat.rotation.set(PI / 2, 0, dx ? PI / 2 : 0);
  }
  if (vrsta === 'lukovica') {
    G.dio(g, S(w * 0.62, 14, 9), krov, x, h + w * 0.42, z).scale.set(1, 0.85, 1);
    G.dio(g, C(w * 0.2, w * 0.34, w * 0.45, 10), krov, x, h + w * 1.05, z);
    G.dio(g, S(w * 0.28, 10, 7), krov, x, h + w * 1.4, z);
    G.dio(g, K(w * 0.1, w * 0.8, 6), krov, x, h + w * 1.95, z);
  } else G.dio(g, K(w * 0.72, w * 2.1, 4), krov, x, h + w * 1.05 + 0.1, z, 0, PI / 4);
  const vrh = h + (vrsta === 'lukovica' ? w * 2.35 : w * 2.15);
  G.dio(g, B(0.09, 1, 0.09), 0xe0b84a, x, vrh + 0.3, z);
  G.dio(g, B(0.5, 0.09, 0.09), 0xe0b84a, x, vrh + 0.45, z);
}

// ------------------------------------------------------------------ krov crkve sv. Marka
function krovMarka() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const x = c.getContext('2d');
  const BOJE = ['#b5342c', '#f2ead8', '#2c4a86', '#6a4030'];
  // glazirani crijep u kosim kockama
  const V = 16;
  for (let r = 0; r < 512 / V; r++) for (let k = 0; k < 1024 / V; k++) {
    const a = (k + r) % 8;
    const b = (k - r + 64) % 8;
    x.fillStyle = a === 0 || b === 0 ? BOJE[1] : a === 4 || b === 4 ? BOJE[0] : (a < 4) === (b < 4) ? BOJE[2] : BOJE[3];
    x.fillRect(k * V, r * V, V, V);
  }
  const stit = (cx, w, h) => {
    const y = 70;
    x.beginPath();
    x.moveTo(cx - w / 2, y);
    x.lineTo(cx + w / 2, y);
    x.lineTo(cx + w / 2, y + h * 0.6);
    x.quadraticCurveTo(cx + w / 2, y + h * 0.92, cx, y + h);
    x.quadraticCurveTo(cx - w / 2, y + h * 0.92, cx - w / 2, y + h * 0.6);
    x.closePath();
  };
  // lijevo: Trojedna Kraljevina (Hrvatska, Dalmacija, Slavonija)
  x.save();
  stit(300, 250, 370);
  x.lineWidth = 16;
  x.strokeStyle = '#f7f1e0';
  x.stroke();
  x.clip();
  const n = 25;
  for (let r = 0; r < 8; r++) for (let k = 0; k < 5; k++) {
    x.fillStyle = (r + k) % 2 ? '#ffffff' : '#d0221e';
    x.fillRect(175 + k * n, 70 + r * n, n, n);
  }
  x.fillStyle = '#2a5db0';
  x.fillRect(300, 70, 130, 200);
  x.fillStyle = '#f0c23a';
  for (const [a, b] of [[340, 110], [395, 110], [367, 180]]) {
    x.beginPath();
    x.arc(a, b + 10, 17, 0, 7);
    x.fill();
    for (let i = -1; i < 2; i++) x.fillRect(a - 4 + i * 11, b - 16, 7, 14);
  }
  x.fillStyle = '#2a5db0';
  x.fillRect(170, 270, 270, 180);
  x.fillStyle = '#c9281f';
  x.fillRect(170, 318, 270, 56);
  x.fillStyle = '#ffffff';
  x.fillRect(170, 310, 270, 10);
  x.fillRect(170, 372, 270, 10);
  x.fillStyle = '#4a3020';
  x.fillRect(262, 338, 70, 16);
  x.fillRect(326, 330, 18, 14);
  x.restore();
  // desno: grb Zagreba, bijeli grad s tri kule
  x.save();
  stit(724, 250, 370);
  x.stroke();
  x.clip();
  x.fillStyle = '#c9281f';
  x.fillRect(590, 60, 270, 400);
  x.fillStyle = '#3f8a4a';
  x.beginPath();
  x.ellipse(724, 440, 170, 80, 0, 0, 7);
  x.fill();
  x.fillStyle = '#ffffff';
  x.fillRect(645, 260, 158, 110);
  for (const [a, w, y] of [[640, 40, 200], [768, 40, 200], [700, 48, 165]]) {
    x.fillRect(a, y, w, 200);
    for (let i = 0; i < 3; i++) x.fillRect(a + i * (w / 2.6), y - 14, w / 5, 14);
  }
  x.fillStyle = '#3a2a20';
  x.fillRect(708, 310, 32, 60);
  x.fillStyle = '#f0c23a';
  x.beginPath();
  x.arc(822, 120, 16, 0, 7);
  x.fill();
  x.beginPath();
  x.arc(632, 120, 20, 0.6, 5.2);
  x.fill();
  x.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return new THREE.MeshLambertMaterial({ map: t });
}

export function dodajMjesta(G) {
  const zlato = 0xe2b53c;
  const van = {};

  // ================================================================ Trg bana Jelačića
  G.mjesto(ZG.ban.x, ZG.ban.z, 6, (g) => {
    for (let i = 0; i < 3; i++) G.dio(g, B(4.6 - i * 0.6, 0.22, 6.4 - i * 0.6), 0x8f897e, 0, 0.11 + i * 0.22, 0);
    G.dio(g, B(2.2, 2.9, 4), 0xa39c8f, 0, 2.1, 0);
    G.dio(g, B(2.6, 0.24, 4.4), 0x8f897e, 0, 3.6, 0);
    konjanik(G, g, 3.7, { s: 1.3 });
    const p = G.dio(g, new THREE.PlaneGeometry(1.8, 0.9), textBoard(['JELAČIĆ BAN', '1848'], { w: 1.8, h: 0.9, bg: '#8a8478', color: '#f4ead0', size: 110 }), 0, 2.4, 2.02);
    p.name = 'natpis';
  });
  G.box(ZG.ban.x, ZG.ban.z, 4.6, 6.4, 0, 5);

  let voda = null;
  G.mjesto(ZG.mandusevac.x, ZG.mandusevac.z, 6, (g) => {
    const R = ZG.mandusevac.r;
    G.dio(g, new THREE.TorusGeometry(R, 0.32, 8, 40), 0xb9b2a4, 0, 0.3, 0, PI / 2);
    G.dio(g, C(R + 0.35, R + 0.5, 0.35, 40), 0xa8a193, 0, 0.17, 0);
    voda = giba(G.dio(g, new THREE.CircleGeometry(R - 0.2, 36), lam(0x6fb4cc, { transparent: true, opacity: 0.85 }), 0, 0.42, 0, -PI / 2));
    voda.castShadow = false;
    G.dio(g, C(0.5, 0.75, 0.7, 12), 0xa8a193, 0, 0.5, 0);
    G.dio(g, S(0.42, 12, 8), 0xb9b2a4, 0, 1, 0);
    // mlazovi
    const mlaz = new THREE.MeshLambertMaterial({ color: 0xdff2fa, transparent: true, opacity: 0.7 });
    mlaz.userData.unique = true;
    g.userData.mlazovi = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * PI * 2;
      const m = giba(new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.035, 5, 12, PI), mlaz));
      m.position.set(Math.cos(a) * 1.35, 0.45, Math.sin(a) * 1.35);
      m.rotation.y = -a;
      g.add(m);
      return m;
    });
  }, { update: (dt, t, g) => g.userData.mlazovi?.forEach((m, i) => m.scale.setScalar(0.9 + Math.sin(t * 5 + i * 1.7) * 0.07)) });
  G.krug(ZG.mandusevac.x, ZG.mandusevac.z, ZG.mandusevac.r + 0.3, 1.1);

  // sat „pod satom”, gdje se Zagrepčani dogovaraju
  G.mjesto(-33.5, -2.2, 2, (g) => {
    G.dio(g, C(0.12, 0.17, 4.2, 10), 0x2f4a3c, 0, 2.1, 0);
    G.dio(g, C(0.3, 0.42, 0.5, 10), 0x2f4a3c, 0, 0.25, 0);
    G.dio(g, B(1.15, 1.15, 0.4), 0x2f4a3c, 0, 4.7, 0);
    const lice = lam(0xfffbe8, { emissive: 0x8a7a4a });
    const kaz = [];
    for (const s of [1, -1]) {
      G.dio(g, new THREE.CircleGeometry(0.48, 24), lice, 0, 4.7, s * 0.21, 0, s > 0 ? 0 : PI);
      for (const [l, w] of [[0.3, 0.06], [0.42, 0.04]]) {
        const k = giba(G.dio(g, B(w, l, 0.02).translate(0, l / 2, 0), 0x1c1c1c, 0, 4.7, s * 0.23));
        k.userData.s = s;
        kaz.push(k);
      }
    }
    g.userData.kaz = kaz;
  }, {
    update: (dt, t, g) => {
      const d = new Date(Date.now() + 3600000);
      const m = d.getUTCMinutes() / 60;
      const h = ((d.getUTCHours() % 12) + m) / 12;
      g.userData.kaz?.forEach((k, i) => (k.rotation.z = -(i % 2 ? m : h) * PI * 2 * k.userData.s));
    },
  });
  G.krug(-33.5, -2.2, 0.35, 4.5);

  // ================================================================ katedrala
  G.mjesto(ZG.katedrala.x, ZG.katedrala.z, 26, (g) => {
    const kam = 0xdccfb4;
    const tam = 0xb9ab90;
    const krov = 0x6f6a72;
    const Bz = (w, h, d, b, x, y, z) => G.dio(g, B(w, h, d), b, x, y, z);
    // lađa ide od pročelja (+z, gleda na Kaptol) prema svetištu
    Bz(13, 13, 30, kam, 0, 6.5, -2);
    G.dio(g, krovGeo(32, 14, 8.5), krov, 0, 13, -2, 0, PI / 2);
    G.dio(g, C(6.2, 6.4, 12, 10), kam, 0, 6, -16);
    G.dio(g, K(6.6, 7, 10), krov, 0, 15.5, -16);
    for (const s of [-1, 1]) {
      Bz(3.4, 7.5, 27, tam, s * 7.9, 3.75, -2.5);
      G.dio(g, B(4.4, 0.25, 27), krov, s * 7.6, 8.1, -2.5, 0, 0, -s * 0.36);
      for (let i = 0; i < 6; i++) {
        const z = 8 - i * 4.6;
        Bz(1, 11, 0.9, kam, s * 9.6, 5.5, z);
        G.dio(g, K(0.62, 2.2, 4), kam, s * 9.6, 12.1, z, 0, PI / 4);
        G.dio(g, B(4, 0.45, 0.4), kam, s * 8, 10.7, z, 0, 0, -s * 0.5);
        if (i < 5) G.dio(g, luk(1.7, 5.4, 0.2), lam(0x2c3550, { emissive: 0x2a1c0c }), s * 6.55, 7, z - 2.3, 0, (s * PI) / 2);
      }
    }
    // pročelje s dva zvonika
    Bz(6, 17, 3, kam, 0, 8.5, 12.6);
    G.dio(g, krovGeo(3.2, 7, 5, 0), kam, 0, 17, 12.6, 0, PI / 2);
    G.dio(g, luk(4, 7.2, 0.6), tam, 0, 0, 13.9);
    G.dio(g, luk(3, 6, 0.7), 0x4a3324, 0, 0, 14);
    G.dio(g, new THREE.TorusGeometry(1.55, 0.28, 8, 24), kam, 0, 11.2, 14.2);
    const roz = G.dio(g, new THREE.CircleGeometry(1.5, 24), lam(0x4a5a9a, { emissive: 0x3a2a4a }), 0, 11.2, 14.15);
    roz.castShadow = false;
    for (let i = 0; i < 8; i++) G.dio(g, B(0.09, 2.9, 0.08), kam, 0, 11.2, 14.22, 0, 0, (i * PI) / 8);
    for (const s of [-1, 1]) {
      const x = s * 5.9;
      const z = 12.4;
      Bz(6, 24, 6, kam, x, 12, z);
      for (const y of [6.5, 13, 19]) Bz(6.5, 0.4, 6.5, tam, x, y, z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        Bz(1.1, 25.5, 1.1, tam, x + sx * 2.9, 12.75, z + sz * 2.9);
        G.dio(g, K(0.75, 4.6, 4), kam, x + sx * 2.9, 27.8, z + sz * 2.9, 0, PI / 4);
      }
      for (const [dx, dz, ry] of [[0, 1, 0], [s, 0, (s * PI) / 2], [0, -1, PI]]) {
        G.dio(g, luk(2, 5, 0.2), 0x39404c, x + dx * 2.92, 13.6, z + dz * 2.92, 0, ry);
        G.dio(g, luk(2, 4.2, 0.2), 0x39404c, x + dx * 2.92, 19.5, z + dz * 2.92, 0, ry);
        G.dio(g, luk(1.7, 3.6, 0.2), 0x4a4f5c, x + dx * 2.92, 8, z + dz * 2.92, 0, ry);
        G.dio(g, krovGeo(0.4, 5, 4.4, 0), kam, x + dx * 2.9, 24, z + dz * 2.9, 0, ry + PI / 2);
      }
      // osmerokutni šiljak s kvržicama
      G.dio(g, C(2.5, 2.7, 4, 8), kam, x, 26, z);
      G.dio(g, K(2.6, 19, 8), kam, x, 37.5, z);
      for (let q = 0; q < 6; q++) for (let a = 0; a < 8; a++) {
        const u = q / 6.5;
        const r = 2.6 * (1 - u) + 0.08;
        G.dio(g, B(0.3, 0.34, 0.3), tam, x + Math.cos((a * PI) / 4) * r, 28.4 + u * 18.6, z + Math.sin((a * PI) / 4) * r, 0, -a, 0.5).castShadow = false;
      }
      G.dio(g, B(0.16, 2, 0.16), zlato, x, 47.6, z);
      G.dio(g, B(1, 0.16, 0.16), zlato, x, 47.9, z);
    }
    G.dio(g, K(0.8, 9, 6), krov, 0, 25, -8); // šiljak iznad križišta
  }, { ry: -PI / 2 - 0.2, doseg: 420 });

  // stup s Marijom i četiri zlatna anđela
  G.mjesto(ZG.kaptolStup.x, ZG.kaptolStup.z, 5, (g) => {
    G.dio(g, C(2.6, 2.8, 0.5, 8), 0xb9b2a4, 0, 0.25, 0);
    G.dio(g, new THREE.CircleGeometry(2.3, 24), 0x6fb4cc, 0, 0.52, 0, -PI / 2);
    G.dio(g, B(1.5, 2, 1.5), 0xcfc6b4, 0, 1.4, 0);
    G.dio(g, C(0.42, 0.5, 6, 14), 0xd8cfbe, 0, 5.4, 0);
    G.dio(g, C(0.75, 0.42, 0.7, 12), 0xcfc6b4, 0, 8.7, 0);
    const m = kip({ hair: 1 }, zlato, 1.25, 'mara');
    m.position.y = 9;
    g.add(m);
    G.dio(g, new THREE.TorusGeometry(0.42, 0.03, 5, 20), zlato, 0, 11.55, 0, PI / 2);
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + PI / 4;
      const x = Math.cos(a) * 1.75;
      const z = Math.sin(a) * 1.75;
      G.dio(g, B(0.7, 0.9, 0.7), 0xcfc6b4, x, 0.95, z);
      const an = kip({ hair: 1 }, zlato, 0.82, 'ana');
      an.position.set(x, 1.4, z);
      an.rotation.y = Math.atan2(x, z);
      g.add(an);
      for (const s of [-1, 1]) G.dio(an, S(0.3, 8, 6), zlato, s * 0.3, 1.25, -0.25, 0, 0, s * 0.5).scale.set(0.5, 1.5, 0.2);
    }
  });
  G.krug(ZG.kaptolStup.x, ZG.kaptolStup.z, 2.8, 5);

  // ================================================================ sv. Marko
  G.mjesto(ZG.marko.x, ZG.marko.z, 16, (g) => {
    const zid = 0xf0e8d6;
    G.dio(g, B(15.6, 6.2, 11.6), zid, 1.2, 3.1, 0);
    G.dio(g, C(3.8, 3.8, 6, 10), zid, 9.2, 3, 0);
    G.dio(g, K(4.3, 4.4, 10), 0x9c4a34, 9.2, 8.2, 0);
    // kosina krova prema jugu nosi dva grba od obojenog crijepa
    const L = Math.hypot(6.6, 7.4);
    const kut = Math.atan2(7.4, 6.6);
    const mk = krovMarka();
    for (const s of [1, -1]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(16.4, L), mk);
      o.position.set(1.2, 6 + 3.7, s * 3.3);
      o.rotation.order = 'YXZ';
      o.rotation.y = s > 0 ? 0 : PI;
      o.rotation.x = -(PI / 2 - kut);
      o.castShadow = o.receiveShadow = true;
      g.add(o);
    }
    for (const s of [-1, 1]) {
      const z = new THREE.BufferGeometry();
      z.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [0, 0, 6.2, 0, 0, -6.2, 0, 7.1, 0] : [0, 0, -6.2, 0, 0, 6.2, 0, 7.1, 0], 3));
      z.computeVertexNormals();
      G.dio(g, z, zid, 1.2 + s * 7.9, 6.2, 0);
    }
    G.dio(g, B(16.6, 0.3, 0.4), 0x8a5a40, 1.2, 13.45, 0);
    // kosi potpornjaci, prozori i južni gotički portal
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = -5.4 + i * 3.4;
      G.dio(g, B(0.7, 5, 0.9), 0xd9cfba, x, 2.5, s * 6.1);
      if (i < 4 && !(s > 0 && i === 1)) G.dio(g, luk(0.95, 3, 0.12), lam(0x34405c, { emissive: 0x2a1c0c }), x + 1.7, 2.2, s * 5.8, 0, s > 0 ? 0 : PI);
    }
    G.dio(g, luk(3, 4.8, 0.7), 0xcfc2a8, -0.3, 0, 5.7);
    G.dio(g, luk(1.7, 3.2, 0.8), 0x4a3020, -0.3, 0, 5.75);
    for (const [x, y] of [[-1.35, 2.6], [0.75, 2.6], [-0.95, 3.5], [0.35, 3.5], [-0.3, 4.1]]) G.dio(g, C(0.1, 0.13, 0.55, 6), 0xe8e0cc, x, y, 6.45);
    // zvonik na zapadu
    G.dio(g, B(4.4, 15, 4.4), zid, -8.6, 7.5, 1.4);
    for (const y of [5.5, 10.4, 15]) G.dio(g, B(4.8, 0.3, 4.8), 0xd9cfba, -8.6, y, 1.4);
    for (const [dx, dz, ry] of [[0, 1, 0], [-1, 0, -PI / 2], [0, -1, PI], [1, 0, PI / 2]]) {
      G.dio(g, luk(1.2, 2.6, 0.1), 0x39404c, -8.6 + dx * 2.18, 11.4, 1.4 + dz * 2.18, 0, ry);
      G.dio(g, new THREE.CircleGeometry(0.8, 20), 0xfaf6e8, -8.6 + dx * 2.24, 9.2, 1.4 + dz * 2.24, 0, ry);
    }
    G.dio(g, S(2.7, 14, 8), 0x6f8f7c, -8.6, 15.7, 1.4).scale.y = 0.75;
    G.dio(g, C(1.1, 1.5, 1.9, 8), zid, -8.6, 18.1, 1.4);
    G.dio(g, S(1.35, 12, 7), 0x6f8f7c, -8.6, 19.3, 1.4);
    G.dio(g, K(0.42, 3.2, 8), 0x6f8f7c, -8.6, 21.6, 1.4);
    G.dio(g, S(0.24, 8, 6), zlato, -8.6, 23.3, 1.4);
  }, { ry: -0.15, doseg: 320 });

  // ================================================================ Lotrščak i uspinjača
  G.mjesto(ZG.lotrscak.x, ZG.lotrscak.z, 6, (g) => {
    G.dio(g, B(5.2, 11, 5.2), 0xf1ece0, 0, 5.5, 0);
    G.dio(g, B(5.6, 0.35, 5.6), 0xd2c9b6, 0, 8, 0);
    G.dio(g, B(5.8, 0.4, 5.8), 0xd2c9b6, 0, 11, 0);
    G.dio(g, K(4.3, 3, 4), 0x9c4a34, 0, 12.7, 0, 0, PI / 4);
    G.dio(g, B(1.5, 1.6, 1.5), 0xf1ece0, 0, 14.4, 0);
    G.dio(g, K(1.3, 1.6, 4), 0x9c4a34, 0, 16, 0, 0, PI / 4);
    for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, PI / 2], [0, -1, PI], [-1, 0, -PI / 2]]) {
      for (const s of [-1.2, 1.2]) G.dio(g, luk(0.8, 1.5, 0.1), 0x39404c, dx * 2.58 + (dz ? s : 0), 8.9, dz * 2.58 + (dx ? s : 0), 0, ry);
      G.dio(g, luk(0.7, 1.4, 0.1), 0x39404c, dx * 2.58, 5, dz * 2.58, 0, ry);
    }
    G.dio(g, luk(1.5, 2.6, 0.12), 0x5a3a26, 0, 0, 2.55);
  }, { ry: -0.17, doseg: 260 });

  const usp = [];
  {
    const [x1, z1] = [ZG.uspDolje.x, ZG.uspDolje.z];
    const [x2, z2] = [ZG.uspGore.x, ZG.uspGore.z];
    const y1 = zgTlo(x1, z1) + 0.4;
    const y2 = zgTlo(x2, z2) + 0.4;
    const L = Math.hypot(x2 - x1, z2 - z1, y2 - y1);
    const nagib = Math.atan2(y2 - y1, Math.hypot(x2 - x1, z2 - z1));
    const ry = Math.atan2(x2 - x1, z2 - z1);
    G.mjesto((x1 + x2) / 2, (z1 + z2) / 2, 22, (g) => {
      const pruga = new THREE.Group();
      pruga.rotation.set(0, ry, 0);
      g.add(pruga);
      const kos = new THREE.Group();
      kos.position.y = (y1 + y2) / 2 - g.position.y;
      kos.rotation.x = -nagib;
      pruga.add(kos);
      G.dio(kos, B(4.6, 0.5, L), 0x8f897e, 0, -0.45, 0);
      for (const x of [-1.85, -0.75, 0.75, 1.85]) G.dio(kos, B(0.09, 0.12, L), 0x5a5e64, x, -0.12, 0);
      for (let i = 0; i < L; i += 1.1) G.dio(kos, B(4, 0.08, 0.24), 0x5b4430, 0, -0.18, -L / 2 + i).castShadow = false;
      for (const s of [-1, 1]) {
        G.dio(kos, B(0.08, 0.08, L), 0x3a4a5a, s * 2.35, 0.75, 0);
        for (let i = 0; i < L; i += 2.4) G.dio(kos, B(0.07, 1, 0.07), 0x3a4a5a, s * 2.35, 0.25, -L / 2 + i);
      }
      // dva plava vagona: kad jedan ide gore, drugi se spušta
      for (const s of [-1, 1]) {
        const v = giba(new THREE.Group());
        v.name = 'vagon';
        pruga.add(v);
        for (let i = 0; i < 3; i++) {
          const k = new THREE.Group();
          k.position.set(0, i * 0.52, -1.15 + i * 1.15 + 0);
          v.add(k);
          G.dio(k, B(1.05, 0.85, 1.12), 0x2a5fb0, 0, 0.62, 0);
          G.dio(k, B(1.02, 0.8, 1.08), lam(0xbfdcf0, { emissive: 0x4a3a18 }), 0, 1.4, 0);
          for (const [a, b] of [[-0.5, -0.52], [0.5, -0.52], [-0.5, 0.52], [0.5, 0.52]]) G.dio(k, B(0.08, 0.8, 0.08), 0x2a5fb0, a, 1.4, b);
          G.dio(k, B(1.15, 0.12, 1.18), 0xf4f4f0, 0, 1.86, 0);
        }
        v.userData.s = s;
        v.position.x = s * 1.3;
        spojiNepomicno(v);
        usp.push(v);
      }
      g.userData.vagoni = usp.slice(-2);
      // postaje
      for (const [z, y, n] of [[-L / 2 + 0.4, y1, 1], [L / 2 - 0.4, y2, -1]]) {
        const p = new THREE.Group();
        p.position.set(0, y - g.position.y - 0.4, Math.sign(z) * (Math.hypot(x2 - x1, z2 - z1) / 2 + 1.4));
        pruga.add(p);
        for (const s of [-1, 1]) G.dio(p, B(0.5, 3.4, 2.6), 0xf0d28a, s * 2.7, 1.7, 0);
        G.dio(p, krovGeo(6.6, 3.4, 1.3, 0.4), 0x9c4a34, 0, 3.4, 0);
        const t = G.dio(p, new THREE.PlaneGeometry(4.6, 0.7), textBoard('ZAGREBAČKA USPINJAČA', { w: 4.6, h: 0.7, bg: '#2a5fb0', color: '#ffffff' }), 0, 3.1, -n * 1.5, 0, n > 0 ? PI : 0);
        t.castShadow = false;
      }
    }, {
      doseg: 260,
      update: (dt, t, g) => {
        const c = (t / 26) % 2;
        const u = c < 1 ? Math.min(1, Math.max(0, (c - 0.12) / 0.76)) : 1 - Math.min(1, Math.max(0, (c - 1.12) / 0.76));
        const gl = u * u * (3 - 2 * u);
        van.uspinjaca = gl;
        for (const v of g.userData.vagoni || []) {
          const k = v.userData.s > 0 ? gl : 1 - gl;
          const d = (k - 0.5) * (L - 4.4);
          v.position.z = d * Math.cos(nagib);
          v.position.y = (y1 + y2) / 2 - g.position.y + d * Math.sin(nagib) - 0.55;
        }
      },
    });
    G.box((x1 + x2) / 2, (z1 + z2) / 2, 5, Math.hypot(x2 - x1, z2 - z1) - 1, ry, y2 - y1 + 3, { base: Math.min(y1, y2) });
  }

  // ================================================================ Kamenita vrata: Majka Božja i svijeće
  G.mjesto(ZG.kamenita.x, ZG.kamenita.z, 5, (g) => {
    const y = 0.2;
    G.dio(g, B(1.5, 2.3, 0.35), 0x6a5a4a, -1.5, y + 1.5, -1.6, 0, 0.75);
    G.dio(g, B(0.9, 1.2, 0.1), lam(0xd8b04a, { emissive: 0x5a3a08 }), -1.36, y + 1.8, -1.45, 0, 0.75);
    G.dio(g, S(0.2, 10, 8), 0x3a5a9a, -1.3, y + 1.9, -1.38);
    const sv = lam(0xffd98a, { emissive: 0xffa53a });
    for (let i = 0; i < 16; i++) {
      G.dio(g, C(0.045, 0.045, 0.2, 6), 0xd8302c, -2.1 + (i % 8) * 0.17, y + 0.5 + Math.floor(i / 8) * 0.25, -1.15 - (i % 8) * 0.1);
      G.dio(g, S(0.05, 6, 5), sv, -2.1 + (i % 8) * 0.17, y + 0.66 + Math.floor(i / 8) * 0.25, -1.15 - (i % 8) * 0.1).castShadow = false;
    }
  });

  // ================================================================ ostali zvonici
  const kap = (x, z, dy, w, h, zid, krov, vrsta) => G.mjesto(x, z, 5, (g) => toranj(G, g, 0, 0, w, h, zid, krov, vrsta), { y: zgTlo(x, z) - dy, doseg: 260 });
  kap(-32.2, -72.2, 0.5, 3.6, 13, 0xf3e6c8, 0x7a9a86, 'lukovica'); // sv. Marija na Dolcu
  kap(11, -196.4, 0.5, 3.4, 15, 0xe6d9bd, 0x8f5a44, 'siljak'); // franjevci
  kap(-119.4, 25.2, 0.3, 4, 12, 0xf2e3b4, 0x6f8f7c, 'lukovica'); // pravoslavna crkva na Cvjetnom
  kap(-154.8, -118.4, 0.3, 3.2, 11, 0xf2ead4, 0x7a9a86, 'lukovica'); // sv. Ćiril i Metod
  kap(-212.6, 210.6, 0.3, 3.4, 13, 0xe0c9a4, 0x7a5a4a, 'siljak'); // evangelička

  // ================================================================ Zrinjevac
  G.mjesto(ZG.zrinjevac.x, ZG.zrinjevac.z, 6, (g) => {
    // Glazbeni paviljon, dar Eduarda Prištera iz 1891.
    G.dio(g, C(3.9, 4.1, 0.8, 8), 0xd9d0be, 0, 0.4, 0);
    G.dio(g, C(3.95, 3.95, 0.08, 8), 0xf2ece0, 0, 0.82, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + PI / 8;
      G.dio(g, C(0.09, 0.12, 3.8, 8), 0xf2f0e6, Math.cos(a) * 3.55, 2.7, Math.sin(a) * 3.55);
      if (i !== 1) {
        const o = new THREE.Group();
        o.rotation.y = -a - PI / 8;
        g.add(o);
        G.dio(o, B(0.06, 0.07, 2.6), 0xf2f0e6, 3.28, 1.75, 0);
        for (let k = -4; k <= 4; k++) G.dio(o, B(0.04, 0.9, 0.04), 0xf2f0e6, 3.28, 1.3, k * 0.3).castShadow = false;
      }
      G.dio(g, new THREE.TorusGeometry(1.3, 0.05, 5, 12, PI), 0xe2b53c, Math.cos(a + PI / 8) * 3.3, 3.6, Math.sin(a + PI / 8) * 3.3, 0, -a - PI / 8 + PI / 2).castShadow = false;
    }
    G.dio(g, K(4.5, 1.7, 8), 0x6f8f7c, 0, 5.4, 0, 0, PI / 8);
    G.dio(g, C(0.9, 1.3, 0.9, 8), 0xf2f0e6, 0, 6.4, 0);
    G.dio(g, K(1.3, 1.2, 8), 0x6f8f7c, 0, 7.4, 0);
    G.dio(g, S(0.18, 8, 6), zlato, 0, 8.1, 0);
  });
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + PI / 8;
    G.krug(ZG.zrinjevac.x + Math.cos(a) * 3.55, ZG.zrinjevac.z + Math.sin(a) * 3.55, 0.2, 5);
  }
  G.krug(ZG.zrinjevac.x, ZG.zrinjevac.z, 3.9, 0.82, { top: true });

  const fontana = (x, z, r = 2.4, kat = 1) => {
    G.mjesto(x, z, 4, (g) => {
      G.dio(g, C(r, r + 0.2, 0.6, 20), 0xb9b2a4, 0, 0.3, 0);
      G.dio(g, new THREE.CircleGeometry(r - 0.25, 20), 0x7fbcd0, 0, 0.62, 0, -PI / 2);
      G.dio(g, C(0.22, 0.34, 1.6, 10), 0xcfc6b4, 0, 1.2, 0);
      for (let i = 0; i < kat; i++) G.dio(g, C(1.1 - i * 0.4, 0.3, 0.35, 16), 0xcfc6b4, 0, 1.9 + i * 0.9, 0);
      if (kat > 1) G.dio(g, C(0.12, 0.2, 1, 8), 0xcfc6b4, 0, 2.5, 0);
    });
    G.krug(x, z, r + 0.2, 2);
  };
  fontana(30.9, 175.4);
  fontana(52.9, 172);
  fontana(-4.1, 433.1, 2.8, 2);
  fontana(-115.2, -119.3, 1.4);
  fontana(-108.7, 330.3, 1.8);
  // vodoskok „Gljiva”, djelo Hermana Bolléa
  G.mjesto(ZG.gljiva.x, ZG.gljiva.z, 4, (g) => {
    G.dio(g, C(2.6, 2.8, 0.6, 24), 0xb9b2a4, 0, 0.3, 0);
    G.dio(g, new THREE.CircleGeometry(2.4, 24), 0x7fbcd0, 0, 0.62, 0, -PI / 2);
    G.dio(g, C(0.3, 0.45, 1.8, 10), 0xcfc6b4, 0, 1.4, 0);
    G.dio(g, S(1.35, 16, 8), 0xcfc6b4, 0, 2.2, 0).scale.y = 0.45;
  });
  G.krug(ZG.gljiva.x, ZG.gljiva.z, 2.8, 2.4);
  G.mjesto(ZG.meteo.x, ZG.meteo.z, 3, (g) => {
    // meteorološki stup iz 1884.
    G.dio(g, B(1.3, 0.5, 1.3), 0xb9b2a4, 0, 0.25, 0);
    G.dio(g, B(0.8, 2.1, 0.8), 0xd8d2c4, 0, 1.5, 0);
    G.dio(g, B(1.05, 0.2, 1.05), 0xb9b2a4, 0, 2.6, 0);
    G.dio(g, S(0.42, 14, 10), zlato, 0, 3.1, 0);
    for (const [dx, dz, ry] of [[0, 1, 0], [1, 0, PI / 2], [0, -1, PI], [-1, 0, -PI / 2]]) G.dio(g, new THREE.CircleGeometry(0.28, 18), 0xfffbe8, dx * 0.42, 1.9, dz * 0.42, 0, ry);
  });
  G.krug(ZG.meteo.x, ZG.meteo.z, 0.8, 3);

  // ================================================================ Umjetnički paviljon
  G.mjesto(ZG.paviljon.x, ZG.paviljon.z, 16, (g) => {
    const z = 0xf0c95a;
    const b = 0xfaf3e0;
    G.dio(g, B(26.6, 6.6, 6.4), z, 0, 3.3, 0);
    G.dio(g, B(9.6, 7.8, 13.6), z, 0, 3.9, 0);
    for (const [w, d, y] of [[27.2, 7, 6.6], [10.2, 14.2, 7.8]]) G.dio(g, B(w, 0.5, d), b, 0, y, 0);
    for (const s of [-1, 1]) {
      G.dio(g, krovGeo(7.6, 6.4, 1.8, 1.4), 0x8fa6a4, s * 9, 6.8, 0);
      for (let i = 0; i < 4; i++) for (const q of [-1, 1]) {
        const x = s * (6.3 + i * 2);
        G.dio(g, luk(1.1, 3.8, 0.12), lam(0x4a5a6a, { emissive: 0x3a2408 }), x, 1.3, q * 3.18, 0, q > 0 ? 0 : PI);
        G.dio(g, B(0.3, 6, 0.3), b, x + s, 3.2, q * 3.25);
      }
      G.dio(g, luk(3.4, 6, 0.3), lam(0x5a6a7a, { emissive: 0x3a2408 }), 0, 0.6, s * 6.72, 0, s > 0 ? 0 : PI);
      for (const x of [-3.9, -2.4, 2.4, 3.9]) G.dio(g, C(0.28, 0.32, 6.6, 10), b, x, 3.6, s * 7.1);
      G.dio(g, krovGeo(1, 9.6, 2.2, 0), b, 0, 8, s * 6.6, 0, PI / 2);
    }
    const kupola = lam(0x9fc2cc, { emissive: 0x1a2a2c });
    G.dio(g, C(4.3, 4.6, 1.2, 8), b, 0, 8.6, 0);
    G.dio(g, new THREE.SphereGeometry(4.3, 16, 8, 0, 6.29, 0, PI / 2), kupola, 0, 9.2, 0).scale.y = 0.92;
    for (let i = 0; i < 8; i++) {
      const m = G.dio(g, new THREE.TorusGeometry(4.33, 0.09, 5, 12, PI / 2), b, 0, 9.2, 0, 0, (i * PI) / 4);
      m.scale.y = 0.92;
    }
    G.dio(g, C(0.7, 0.9, 1.1, 8), b, 0, 13.6, 0);
    G.dio(g, K(0.9, 1.3, 8), 0x8fa6a4, 0, 14.8, 0);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) G.dio(g, B(9 - i * 0.8, 0.2, 0.7), 0xcfc6b4, 0, 0.7 - i * 0.2 + 0.0, s * (7.6 + i * 0.6)).castShadow = false;
  }, { ry: -0.02 });

  // ================================================================ Tomislav i kolodvor
  G.mjesto(ZG.tomislav.x, ZG.tomislav.z, 6, (g) => {
    G.dio(g, B(6, 0.4, 8), 0x9b9488, 0, 0.2, 0);
    G.dio(g, B(2.8, 4.6, 5), 0xa8a193, 0, 2.6, 0);
    G.dio(g, B(3.2, 0.3, 5.4), 0x8f897e, 0, 5, 0);
    konjanik(G, g, 5.1, { s: 1.55, sablja: false });
    G.dio(g, C(0.06, 0.06, 2, 6), BRONCA, 0.55, 8.6, 0.5, -0.4);
    G.dio(g, C(0.22, 0.18, 0.22, 6), zlato, 0, 9.4, -0.05);
  }, { ry: PI });
  G.box(ZG.tomislav.x, ZG.tomislav.z, 6, 8, 0, 6);
  G.mjesto(57.5, 459, 12, (g) => {
    // središnji trijem kolodvora
    for (let i = 0; i < 6; i++) G.dio(g, C(0.42, 0.48, 7.4, 12), 0xf2e8cc, -5.2 + i * 2.08, 3.7, -2);
    G.dio(g, B(12.4, 1, 2.6), 0xf2e8cc, 0, 7.8, -1.4);
    G.dio(g, krovGeo(2.6, 12.8, 3, 0), 0xf2e8cc, 0, 8.3, -1.4, 0, PI / 2);
    G.dio(g, new THREE.CircleGeometry(0.85, 24), lam(0xfffbe8, { emissive: 0x7a6a3a }), 0, 9.5, -2.75, 0, PI);
    const t = G.dio(g, new THREE.PlaneGeometry(9, 0.8), textBoard('ZAGREB · GLAVNI KOLODVOR', { w: 9, h: 0.8, bg: '#5a4a3a', color: '#fff3d0' }), 0, 7.8, -2.72, 0, PI);
    t.castShadow = false;
  }, { ry: 0.04 });
  G.box(57.5, 457, 12.4, 1, 0.04, 8);

  // ================================================================ kipovi
  const naPostolju = (x, z, ry, natpis, { h = 1.5, look = {}, s = 1.15, boja = BRONCA, id = 'kip', dodatak = null } = {}) => {
    G.mjesto(x, z, 2, (g) => {
      postolje(G, g, 1.1, 1.1, h);
      const k = kip(look, boja, s, id);
      k.position.y = h;
      g.add(k);
      dodatak?.(g, h);
      const t = G.dio(g, new THREE.PlaneGeometry(1.05, 0.4), textBoard(natpis, { w: 1.05, h: 0.4, bg: '#6a6458', color: '#fff3d0', size: 90 }), 0, h * 0.5, 0.56);
      t.castShadow = false;
    }, { ry });
    G.box(x, z, 1.7, 1.7, ry, h + 1.7);
  };
  naPostolju(ZG.cvjetni.x, ZG.cvjetni.z, 0, 'PETAR PRERADOVIĆ', { h: 2, look: { scarf: 1 } });
  naPostolju(16.1, 404.5, 0.6, 'ANTE STARČEVIĆ', { h: 2 });
  naPostolju(66, 39.6, -2.4, 'STJEPAN RADIĆ', { h: 0.8, look: { hat: 1 } });
  naPostolju(-41.5, -152, 1.2, 'MARIJA JURIĆ ZAGORKA', { h: 0.3, look: { hat: 1, hair: 1 }, id: 'ruza', dodatak: (g) => G.dio(g, C(0.03, 0.03, 1.5, 6), BRONCA, 0.5, 0.95, 0.2, 0.1) });
  naPostolju(8.4, -93.6, 0.4, 'PETRICA KEREMPUH', { h: 0.6, look: { hat: 1 } });
  naPostolju(-104.6, 330.5, 0, 'DJEČAK', { h: 0.9, s: 0.85 });
  // Kumica Barica s košarom na glavi čeka kupce na ulazu u Dolac
  G.mjesto(ZG.barica.x, ZG.barica.z, 2, (g) => {
    postolje(G, g, 1.3, 1.3, 0.7);
    const k = kip({ apron: 1, scarf: 1 }, BRONCA, 1.2, 'dragica');
    k.position.y = 0.7;
    g.add(k);
    G.dio(g, C(0.42, 0.32, 0.3, 14), BRONCA, 0, 3, 0);
    for (let i = 0; i < 6; i++) G.dio(g, S(0.13, 7, 5), BRONCA, Math.cos(i) * 0.25, 3.2, Math.sin(i) * 0.25);
  }, { ry: 0.3 });
  G.box(ZG.barica.x, ZG.barica.z, 1.8, 1.8, 0, 3);
  // sveti Juraj i pobijeđeni zmaj kod Kamenitih vrata
  G.mjesto(-70.3, -166, 3, (g) => {
    G.dio(g, B(2, 1, 3.6), 0x9b9488, 0, 0.5, 0);
    konjanik(G, g, 1, { s: 1, sablja: false });
    G.dio(g, S(0.35, 10, 7), 0x5a7a4a, 0.8, 1.2, 1.6).scale.set(1.4, 0.7, 1);
    G.dio(g, K(0.2, 1.4, 6), 0x5a7a4a, 0.9, 1.15, 0.6, -PI / 2);
  }, { ry: 0.2 });
  G.box(-70.3, -166, 2.2, 3.8, 0.2, 3);
  // Matoš sjedi na klupi i gleda grad
  G.mjesto(-124, -69.2, 2, (g) => {
    G.dio(g, B(2.2, 0.1, 0.6), 0xb8bcc0, 0, 0.5, 0);
    G.dio(g, B(2.2, 0.6, 0.08), 0xb8bcc0, 0, 0.85, -0.3);
    for (const s of [-1, 1]) G.dio(g, B(0.08, 0.5, 0.5), 0x8a8e92, s, 0.25, 0);
    const k = kip({ hat: 1, scarf: 1 }, 0xb8bcc0, 0.95, 'matos');
    k.position.set(0.55, -0.32, 0.05);
    g.add(k);
  }, { ry: 0.2 });
  G.box(-124, -69.2, 2.3, 0.9, 0.2, 1.4);
  // biste velikana na Zrinjevcu
  for (const [x, z] of [[28.2, 195.6], [37.1, 192], [39.4, 190.1], [50.1, 188.9], [52.5, 191], [60.9, 192.6]]) {
    G.mjesto(x, z, 1.5, (g) => {
      G.dio(g, B(0.7, 1.7, 0.7), 0xcfc6b4, 0, 0.85, 0);
      G.dio(g, S(0.3, 12, 9), 0xf2ece0, 0, 2.3, 0).scale.y = 1.2;
      G.dio(g, S(0.42, 12, 8), 0xf2ece0, 0, 1.8, 0).scale.set(1, 0.5, 0.65);
    }, { ry: PI });
    G.box(x, z, 0.8, 0.8, 0, 2.6);
  }

  // Oktogon: stakleni svod u prolazu
  // ================================================================ Dolac: crveni šestinski suncobrani
  const suncobrani = [];
  for (let r = 0; r < 6; r++) for (let k = 0; k < 4; k++) {
    const lx = -7.4 + k * 5;
    const lz = -16.5 + r * 6.2;
    const c = Math.cos(-0.16);
    const s = Math.sin(-0.16);
    const x = -2 + lx * c + lz * s;
    const z = -61 - lx * s + lz * c;
    if ((r === 5 && k < 3) || (k === 2 && r % 2)) continue;
    suncobrani.push([x, z]);
  }
  const platno = suncobranPlatno();
  for (const [i, [x, z]] of suncobrani.entries()) {
    G.box(x, z, 2.1, 1.2, -0.16, 0.95, { top: true });
    G.krug(x, z, 0.12, 2.9);
  }
  G.mjesto(ZG.dolac.x, ZG.dolac.z, 24, (g) => {
    const y0 = g.position.y;
    suncobrani.forEach(([x, z], i) => {
      const o = new THREE.Group();
      o.position.set(x - ZG.dolac.x, zgTlo(x, z) - y0, z - ZG.dolac.z);
      o.rotation.y = -0.16;
      g.add(o);
      G.dio(o, B(2.1, 0.1, 1.2), 0x9aa0a4, 0, 0.88, 0);
      for (const s of [-0.9, 0.9]) G.dio(o, B(0.08, 0.88, 1), 0x7a8084, s, 0.44, 0);
      G.dio(o, C(0.05, 0.05, 2.9, 6), 0x7a5636, 0, 1.45, 0);
      const p = new THREE.Mesh(new THREE.ConeGeometry(1.75, 0.62, 12, 1, true), platno);
      p.position.y = 2.75;
      p.castShadow = true;
      o.add(p);
      const boje = [[0xe0702a, 0xd8302c], [0x5a9a3a, 0xf0e8d0], [0xe8c43a, 0x9a4a2a], [0xc8322a, 0x7ab04a]][i % 4];
      for (let q = 0; q < 10; q++) G.dio(o, S(0.13, 7, 5), boje[q % 2], -0.8 + (q % 5) * 0.4, 1.02, q < 5 ? -0.28 : 0.28).castShadow = false;
    });
  });

  // ================================================================ stube preko kosina
  const stube = zgStube();
  G.mjesto(0, 0, 600, (g) => {
    g.position.y = 0;
    const l = [];
    for (const { w, pts } of stube) {
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1];
        const [bx, bz] = pts[i];
        const L = Math.hypot(bx - ax, bz - az);
        const n = Math.max(1, Math.round(L / 0.42));
        const ry = Math.atan2(bx - ax, bz - az);
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n;
          const x = ax + (bx - ax) * u;
          const z = az + (bz - az) * u;
          l.push([x, zgTlo(x, z), z, ry, w, L / n]);
        }
      }
    }
    const m = new THREE.InstancedMesh(B(1, 0.24, 1), lam(0xb3aa9a), l.length);
    const d = new THREE.Object3D();
    l.forEach(([x, y, z, ry, w, k], i) => {
      d.position.set(x, y - 0.05, z);
      d.rotation.y = ry;
      d.scale.set(w, 1, k * 0.98);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    });
    m.receiveShadow = true;
    m.userData.giba = true;
    g.add(m);
  }, { spoji: false });

  // ================================================================ stabla i svjetiljke, po komadima
  const zauzeto = (x, z) => Object.values(STANDOVI_ZG).some((q) => Math.hypot(x - q.x - Math.sin(q.ry) * 2, z - q.z - Math.cos(q.ry) * 2) < 4.6)
    || KUCICE.some((q) => Math.hypot(x - q.x, z - q.z) < 4.2) || (x > 56 && x < 116 && z < -5 && z > -21) || Math.hypot(x - GRADIC.x, z - GRADIC.z) < 6
    || (Math.hypot(x - GRADIC.x, z - GRADIC.z) < 42 && Math.abs(Math.round(x * 7 + z * 13)) % 5 < 3) // u psećem gradiću drveće je rjeđe, da se vide kućice
    || ZG_FAST_TRAVEL.some((q) => Math.hypot(x - q.x, z - q.z) < 3) || ZG_NPCS.some((q) => Math.hypot(x - q.x, z - q.z) < 2.6) || Math.hypot(x - ZG.bor.x, z - ZG.bor.z) < 6;
  const stabla = zgStabla().filter(([x, z]) => Math.hypot(x - ZG.zrinjevac.x, z - ZG.zrinjevac.z) > 7 && Math.hypot(x - ZG.gljiva.x, z - ZG.gljiva.z) > 4 && ((x - ZG.led.x) / (ZG.led.rx + 2)) ** 2 + ((z - ZG.led.z) / (ZG.led.rz + 2)) ** 2 > 1
    && Math.hypot(x - ZG.tomislav.x, z - ZG.tomislav.z) > 6 && odCrte(PRUGE.ilica, x, z) > 3 && odCrte(PRUGE.zrinjevac, x, z) > 3 && !zauzeto(x, z));
  van.stabla = stabla;
  for (const [x, z] of stabla) G.krug(x, z, 0.36, 6, { kind: 'tree' });
  const poK = new Map();
  const uK = (x, z) => {
    const k = `${Math.floor(x / 48)},${Math.floor(z / 48)}`;
    if (!poK.has(k)) poK.set(k, { stabla: [], lampe: [] });
    return poK.get(k);
  };
  stabla.forEach(([x, z], i) => uK(x, z).stabla.push([x, zgTlo(x, z), z, i]));

  const lampe = [];
  const blizu = (x, z, r) => lampe.some((l) => Math.hypot(l[0] - x, l[2] - z) < r) || stabla.some((l) => Math.hypot(l[0] - x, l[1] - z) < 1.6);
  for (const [ax, az, bx, bz, v] of zgRub()) {
    if (v === 2) continue;
    const L = Math.hypot(bx - ax, bz - az);
    for (let t = 3; t < L; t += 6) {
      const x = ax + ((bx - ax) * t) / L - ((bz - az) / L) * 1.15;
      const z = az + ((bz - az) * t) / L + ((bx - ax) / L) * 1.15;
      if (blizu(x, z, 17) || odCrte(PRUGE.ilica, x, z) < 2.9 || odCrte(PRUGE.zrinjevac, x, z) < 2.9) continue;
      if (x < ZG_BOUNDS.minX + 2 || x > ZG_BOUNDS.maxX - 2 || z < ZG_BOUNDS.minZ + 2 || z > ZG_BOUNDS.maxZ - 2) continue;
      if (zauzeto(x, z)) continue;
      if (Math.hypot(x - ZG.kamenita.x, z - ZG.kamenita.z) < 9) continue;
      lampe.push([x, zgTlo(x, z), z, kvartAt(x, z)]);
    }
  }
  van.lampe = lampe;
  for (const [x, , z] of lampe) G.krug(x, z, 0.14, 4.2);
  lampe.forEach((l) => uK(l[0], l[2]).lampe.push(l));

  const stupG = lampaStup();
  const stabG = [0, 1, 2].map(goloStablo);
  const matS = new THREE.MeshLambertMaterial({ vertexColors: true });
  const matL = (van.matLampe = new THREE.MeshBasicMaterial({ color: 0xfff0c8 }));
  const glava = S(0.24, 10, 7);
  for (const [k, { stabla: st, lampe: la }] of poK) {
    const [i, j] = k.split(',').map(Number);
    G.mjesto((i + 0.5) * 48, (j + 0.5) * 48, 34, (g) => {
      g.position.y = 0;
      const d = new THREE.Object3D();
      const inst = (geo, m, l, fn, sjena = true) => {
        if (!l.length) return;
        const o = new THREE.InstancedMesh(geo, m, l.length);
        l.forEach((p, q) => {
          d.rotation.set(0, 0, 0);
          d.scale.setScalar(1);
          d.position.set(p[0] - g.position.x, p[1], p[2] - g.position.z);
          fn(p, d);
          d.updateMatrix();
          o.setMatrixAt(q, d.matrix);
        });
        o.castShadow = sjena;
        o.receiveShadow = sjena;
        g.add(o);
      };
      for (let v = 0; v < 3; v++) inst(stabG[v], matS, st.filter((p) => p[3] % 3 === v), (p, o) => {
        o.rotation.y = p[3] * 2.4;
        o.scale.setScalar(kvartAt(p[0], p[2]) === 'zrinjevac' ? 1.35 : 0.85 + (p[3] % 5) * 0.08);
      });
      inst(stupG, matS, la, () => {});
      inst(glava, matL, la, (p, o) => (o.position.y += 3.95), false);
    }, { spoji: false });
  }
  G.updaters.push(() => matL.color.setRGB(1.05 + 0.5 * (van.noc?.() || 0), 0.86 + 0.32 * (van.noc?.() || 0), 0.58 + 0.12 * (van.noc?.() || 0)));
  return van;
}

function suncobranPlatno() {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#d2261f';
  x.fillRect(0, 0, 384, 32);
  for (let i = 0; i < 12; i++) {
    x.fillStyle = '#ffffff';
    x.fillRect(i * 32 + 26, 0, 6, 32);
  }
  for (let i = 0; i < 96; i++) {
    x.fillStyle = ['#f0c23a', '#ffffff', '#3f8a4a', '#2a5db0'][i % 4];
    x.fillRect(i * 4, 25, 3, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide });
}

// ------------------------------------------------------------------ spojene geometrije s bojom po vrhu
function spoji(dijelovi) {
  const g = new THREE.Group();
  for (const [geo, boja, p, r = [0, 0, 0], s = 1] of dijelovi) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: boja }));
    m.position.set(...p);
    m.rotation.set(...r);
    if (Array.isArray(s)) m.scale.set(...s);
    else m.scale.setScalar(s);
    m.castShadow = true;
    g.add(m);
  }
  spojiNepomicno(g);
  return g.children[0].geometry;
}
const grG = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n, 1, true);
function lampaStup() {
  const z = 0x2f4038;
  return spoji([
    [C(0.16, 0.22, 0.6, 8), z, [0, 0.3, 0]], [C(0.055, 0.09, 3.3, 7), z, [0, 2.1, 0]], [C(0.13, 0.09, 0.14, 8), z, [0, 3.68, 0]],
    [B(0.62, 0.05, 0.05), z, [0, 3.3, 0]], [K(0.33, 0.22, 8), z, [0, 4.28, 0]], [S(0.06, 6, 5), z, [0, 4.43, 0]],
  ]);
}
/** Zimsko stablo: deblo, gole grane i snijeg na njima. */
function goloStablo(sjeme) {
  let a = 77 + sjeme * 991;
  const r = () => {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
  const kora = [0x7a6a58, 0x8a7d6a, 0x6a5a4a][sjeme];
  const d = [[C(0.17, 0.3, 3, 7), kora, [0, 1.5, 0]]];
  const grana = (x, y, z, kut, nagib, l, deb, dub) => {
    const v = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(Math.cos(kut) * nagib, 0, -Math.sin(kut) * nagib));
    const sx = x + (v.x * l) / 2;
    const sy = y + (v.y * l) / 2;
    const sz = z + (v.z * l) / 2;
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v));
    d.push([grG(deb * 0.5, deb, l, dub ? 5 : 3), kora, [sx, sy, sz], [e.x, e.y, e.z]]);
    if (dub === 1) d.push([grG(deb * 0.32, deb * 0.6, l * 0.8, 3), 0xeef3f8, [sx, sy + deb * 0.65, sz], [e.x, e.y, e.z]]);
    if (dub <= 0) return;
    const n = dub === 2 ? 3 : 2;
    for (let i = 0; i < n; i++) grana(x + v.x * l * (0.72 + 0.28 * r()), y + v.y * l * (0.72 + 0.28 * r()), z + v.z * l * (0.72 + 0.28 * r()), kut + (i - (n - 1) / 2) * 1.3 + r() * 0.5, Math.min(1.25, nagib * 0.75 + 0.2 + r() * 0.35), l * (0.62 + r() * 0.12), deb * 0.55, dub - 1);
  };
  for (let i = 0; i < 5; i++) grana(0, 2.5 + (i % 3) * 0.35, 0, (i / 5) * PI * 2 + r(), 0.45 + r() * 0.35, 1.9 + r() * 0.5, 0.12, 2);
  return spoji(d);
}
