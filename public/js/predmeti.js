// Pravi predmeti na mjestima questova: igrač vidi baš ono što traži, a ne samo krug.
// Svaka oznaka mjesta (label u spots, hiddenSpots, dig i dostava) ima svoj oblik u OBLICI,
// ili je u STOJI_U_SVIJETU (kip, ptica… već stoji ondje, pa iznad lebdi samo zvjezdica).
// tests/predmeti.test.mjs javi ako nova oznaka nema ni jedno ni drugo.
import * as THREE from 'three';
import { izvorno } from './jezik.js';

const G = {
  kugla: new THREE.SphereGeometry(1, 12, 9),
  kocka: new THREE.BoxGeometry(1, 1, 1),
  valjak: new THREE.CylinderGeometry(1, 1, 1, 14),
  stozac: new THREE.ConeGeometry(1, 1, 12),
  prsten: new THREE.TorusGeometry(1, 0.12, 6, 18),
  debeliPrsten: new THREE.TorusGeometry(1, 0.3, 7, 18),
  kristal: new THREE.OctahedronGeometry(1, 0),
  stijena: new THREE.DodecahedronGeometry(1, 0),
  ploha: new THREE.PlaneGeometry(1, 1),
  zdjela: new THREE.CylinderGeometry(1, 0.68, 1, 14, 1, true),
  bacva: new THREE.LatheGeometry([[0, 0], [0.8, 0], [0.96, 0.25], [1, 0.5], [0.96, 0.75], [0.8, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 16),
  cup: new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.92, 0.35], [0.95, 0.55], [0.5, 0.82], [0.48, 0.9], [0.66, 1], [0.44, 0.98]].map(([x, y]) => new THREE.Vector2(x, y)), 16),
  vreca: new THREE.LatheGeometry([[0, 0], [0.82, 0.02], [1, 0.3], [0.88, 0.62], [0.32, 0.8], [0.3, 0.86], [0.55, 1], [0, 0.94]].map(([x, y]) => new THREE.Vector2(x, y)), 12),
};

const materijali = new Map();
function m(boja, sjaj = 0, dodatno = {}) {
  const k = `${boja}|${sjaj}|${JSON.stringify(dodatno)}`;
  if (!materijali.has(k)) materijali.set(k, new THREE.MeshLambertMaterial({ color: boja, ...(sjaj ? { emissive: boja, emissiveIntensity: sjaj } : {}), ...dodatno }));
  return materijali.get(k);
}
const DVA = { side: THREE.DoubleSide };

function d(g, geo, mat, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(G[geo], mat);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  g.add(o);
  return o;
}

/** Natpis na papiru, bačvi ili plakatu (platno se crta jednom po tekstu). */
const natpisi = new Map();
function natpis(tekst, { podloga = '#f4e6c3', boja = '#4a2d16', w = 128, h = 96, font = 'bold 54px sans-serif' } = {}) {
  const k = tekst + podloga + w;
  if (natpisi.has(k)) return natpisi.get(k);
  let map = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext?.('2d');
    if (x) {
      x.fillStyle = podloga;
      x.fillRect(0, 0, w, h);
      x.fillStyle = boja;
      x.font = font;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const redovi = tekst.split('\n');
      redovi.forEach((r, i) => x.fillText(r, w / 2, (h * (i + 0.5)) / redovi.length + 2));
      map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
    }
  }
  const mt = new THREE.MeshLambertMaterial({ color: map ? 0xffffff : 0xf4e6c3, map, side: THREE.DoubleSide });
  natpisi.set(k, mt);
  return mt;
}

const DRVO = 0x9a6a3c;
const TAMNO_DRVO = 0x6b4528;
const ZLATO = 0xffc94a;
const ZELENO = 0x4f8a3f;
const ZEMLJA = 0x6b4a30;

function pero(g, boja, x = 0, z = 0, nagib = 0.5, vrh = boja) {
  d(g, 'kugla', m(boja, 0.15), x, 0.02, z, 0.055, 0.2, 0.012, 0, 0, nagib);
  d(g, 'kugla', m(vrh, 0.1), x - Math.sin(nagib) * 0.15, 0.02 + Math.cos(nagib) * 0.15, z, 0.035, 0.07, 0.014, 0, 0, nagib);
  d(g, 'valjak', m(0xf0ead8), x + Math.sin(nagib) * 0.2, 0.02 - Math.cos(nagib) * 0.2, z, 0.008, 0.16, 0.008, 0, 0, nagib);
}
function list(g, tekst = '~~~~\n~~~~\n~~~~') {
  d(g, 'ploha', natpis(tekst, { h: 160, font: '30px serif' }), 0, 0, 0, 0.36, 0.46, 1, 0, 0, 0.12);
}
function kosara(g, jaja = 0) {
  const pletivo = m(0xb98246, 0, DVA);
  d(g, 'zdjela', pletivo, 0, 0.19, 0, 0.4, 0.34, 0.4);
  d(g, 'valjak', m(0x8f6032), 0, 0.05, 0, 0.29, 0.05, 0.29);
  for (const [y, r] of [[0.12, 0.33], [0.24, 0.37], [0.36, 0.41]]) d(g, 'prsten', m(0x8f6032), 0, y, 0, r, r, 0.3, Math.PI / 2);
  d(g, 'prsten', m(0x8f6032), 0, 0.36, 0, 0.36, 0.36, 0.36);
  for (let i = 0; i < jaja; i++) {
    const a = (i / Math.max(1, jaja)) * Math.PI * 2;
    d(g, 'kugla', m(0xf7efe0, 0.1), Math.cos(a) * 0.15, 0.36, Math.sin(a) * 0.15, 0.1, 0.13, 0.1, 0.3, 0, 0.2);
  }
  if (jaja) d(g, 'valjak', m(0xe2c465), 0, 0.29, 0, 0.34, 0.06, 0.34);
}
function bacva(g, litara, r, h) {
  d(g, 'bacva', m(0xa87443), 0, 0, 0, r, h, r);
  for (const [y, k] of [[0.12, 0.89], [0.35, 1], [0.65, 1], [0.88, 0.89]]) d(g, 'prsten', m(0x46464e), 0, h * y, 0, r * k, r * k, r * 0.9, Math.PI / 2);
  const s = Math.max(0.3, r * 1.15);
  for (const st of [1, -1]) d(g, 'ploha', natpis(`${litara} L`), 0, h * 0.5, (r * 1.1 + 0.03) * st, s * 0.85, s * 0.5, 1, 0, st > 0 ? 0 : Math.PI);
}
function vreca(g, boja, tekst, puni) {
  d(g, 'vreca', m(boja, 0, DVA), 0, 0, 0, 0.32, 0.72, 0.28);
  d(g, 'prsten', m(0x8a5a2c), 0, 0.6, 0, 0.11, 0.11, 0.2, Math.PI / 2);
  d(g, 'ploha', natpis(tekst, { font: 'bold 30px sans-serif' }), 0, 0.3, 0.3, 0.32, 0.2, 1);
  for (let i = 0; i < 7; i++) d(g, 'kugla', m(puni), Math.cos(i * 2.4) * (0.36 + (i % 3) * 0.05), 0.03, Math.sin(i * 2.4) * 0.38, 0.035);
}
function uze(g) {
  for (let i = 0; i < 4; i++) d(g, 'debeliPrsten', m(i % 2 ? 0xcfa566 : 0xbf9152), (i % 2) * 0.02, 0.06 + i * 0.08, 0, 0.27 - i * 0.015, 0.27 - i * 0.015, 0.17, Math.PI / 2);
  d(g, 'valjak', m(0xcfa566), 0.36, 0.04, 0.12, 0.035, 0.34, 0.035, Math.PI / 2, 0, 0.8);
}
function daske(g) {
  for (let i = 0; i < 3; i++) d(g, 'kocka', m(i % 2 ? 0xb58350 : 0xa57340), (i - 1) * 0.06, 0.06 + i * 0.09, (i - 1) * 0.05, 1.25, 0.07, 0.24, 0, 0.12 + i * 0.22, 0);
}
function grana(g, n, r, boja) {
  for (let i = 0; i < n; i++) d(g, 'valjak', m(boja), (i - n / 2) * r * 1.1, r + (i % 2) * r * 1.6, 0, r, 0.95, r * 0.9, Math.PI / 2, (i - n / 2) * 0.16, 0);
  d(g, 'kugla', m(ZELENO, 0.1), 0.1, r * 3, 0.42, 0.11, 0.03, 0.07);
}
function cvijet(g, latica, sredina, n = 7) {
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 0.15;
    const y = 0.42 + (k === 1 ? 0.12 : 0);
    d(g, 'valjak', m(ZELENO), x * 0.6, y / 2, 0, 0.012, y, 0.012, 0, 0, -x * 1.2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      d(g, 'kugla', m(latica, 0.15), x + Math.cos(a) * 0.07, y + Math.sin(a) * 0.07, 0.02, 0.042, 0.042, 0.016);
    }
    d(g, 'kugla', m(sredina, 0.25), x, y, 0.035, 0.036);
    d(g, 'kugla', m(ZELENO), x + 0.05, y * 0.45, 0, 0.08, 0.02, 0.035, 0, 0, 0.5);
  }
}
function fotka(g, lik) {
  d(g, 'kocka', m(0xfaf6ec, 0.1), 0, 0, 0, 0.44, 0.5, 0.03);
  d(g, 'kocka', m(0x8cc6df, 0.12), 0, 0.05, 0.012, 0.37, 0.33, 0.02);
  d(g, 'kocka', m(0x6ea04f, 0.1), 0, -0.06, 0.016, 0.37, 0.11, 0.022);
  lik(g);
}
function rukavica(g, boja) {
  d(g, 'kugla', m(boja, 0.1), 0, 0.06, 0, 0.13, 0.18, 0.08);
  d(g, 'kugla', m(boja, 0.1), 0.13, 0.02, 0, 0.06, 0.1, 0.06, 0, 0, -0.6);
  d(g, 'valjak', m(0xf4efe4), 0, -0.13, 0, 0.12, 0.1, 0.09);
}
function kapa(g, boja) {
  d(g, 'kugla', m(boja, 0.1), 0, 0, 0, 0.2, 0.2, 0.2);
  d(g, 'valjak', m(0xf4efe4), 0, -0.08, 0, 0.215, 0.1, 0.215);
  d(g, 'kugla', m(0xfffaf0, 0.1), 0, 0.22, 0, 0.075);
}
function novcic(g, boja) {
  d(g, 'valjak', m(boja, 0.35), 0, 0, 0, 0.19, 0.035, 0.19, Math.PI / 2);
  d(g, 'prsten', m(boja, 0.15), 0, 0, 0.02, 0.15);
  d(g, 'kugla', m(boja, 0.1), 0, 0.01, 0.02, 0.06, 0.08, 0.02);
}
function zmaj(g) {
  const boje = [0xe8503a, 0xffc83d, 0x3aa0d8, 0x6cc04a];
  boje.forEach((b, i) => {
    const s = new THREE.Shape();
    const a = (i * Math.PI) / 2;
    s.moveTo(0, 0);
    s.lineTo(Math.cos(a) * 0.26, Math.sin(a) * 0.34);
    s.lineTo(Math.cos(a + Math.PI / 2) * 0.26, Math.sin(a + Math.PI / 2) * 0.34);
    g.add(new THREE.Mesh(new THREE.ShapeGeometry(s), m(b, 0.25, DVA)));
  });
  for (let i = 0; i < 4; i++) d(g, 'kristal', m(boje[i], 0.2), Math.sin(i * 1.4) * 0.05, -0.42 - i * 0.1, 0, 0.055, 0.03, 0.015);
}
function kamen(g, boja, vrh = null) {
  d(g, 'stijena', m(boja), 0, 0.18, 0, 0.36, 0.26, 0.3, 0.2, 0.5, 0);
  d(g, 'stijena', m(boja), 0.24, 0.1, 0.16, 0.16, 0.14, 0.15);
  if (vrh) for (const [x, z, h, r] of [[0, 0, 0.42, 0.1], [0.13, 0.06, 0.28, -0.3], [-0.13, 0.03, 0.3, 0.35]]) d(g, 'kristal', m(vrh, 0.35), x, 0.34, z, 0.09, h, 0.09, 0, 0, r);
}
function riba(g, boja, sjaj) {
  d(g, 'kugla', m(boja, sjaj), 0, 0, 0, 0.24, 0.12, 0.07);
  d(g, 'stozac', m(boja, sjaj), -0.27, 0, 0, 0.11, 0.14, 0.03, 0, 0, -Math.PI / 2);
  d(g, 'stozac', m(boja, sjaj), 0, 0.13, 0, 0.09, 0.09, 0.02);
  for (const z of [0.055, -0.055]) d(g, 'kugla', m(0x1c1c22), 0.16, 0.03, z, 0.02);
}
function lampion(g, boja = 0xff7a4a) {
  d(g, 'kugla', m(boja, 0.75), 0, 0.02, 0, 0.2, 0.23, 0.2);
  for (const y of [-0.2, 0.24]) d(g, 'valjak', m(0x4a2d16), 0, y, 0, 0.1, 0.04, 0.1);
  for (const y of [-0.08, 0.02, 0.12]) d(g, 'prsten', m(0xffd58a, 0.5), 0, y, 0, y === 0.02 ? 0.2 : 0.18, y === 0.02 ? 0.2 : 0.18, 0.08, Math.PI / 2);
  d(g, 'prsten', m(0x4a2d16), 0, 0.31, 0, 0.06);
  d(g, 'stozac', m(0xffc83d, 0.4), 0, -0.3, 0, 0.035, 0.14, 0.035);
}
// stupić s kukom: prazan čeka lampion, upaljen ostaje svijetliti
function stupLampiona(g, upaljen) {
  d(g, 'valjak', m(0x4a3524), 0, 1.15, 0, 0.045, 2.3, 0.045);
  d(g, 'valjak', m(0x4a3524), 0.2, 2.25, 0, 0.03, 0.46, 0.03, 0, 0, Math.PI / 2);
  const l = new THREE.Group();
  lampion(l);
  l.position.set(0.38, upaljen ? 1.88 : 0.36, upaljen ? 0 : 0.2);
  g.add(l);
  if (upaljen) d(g, 'kugla', sjajLampiona, 0.38, 1.9, 0, 0.42);
}
const sjajLampiona = new THREE.MeshBasicMaterial({ color: 0xffa050, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
function plakat(g, zalijepljen) {
  d(g, 'valjak', m(TAMNO_DRVO), 0, 0.55, -0.03, 0.04, 1.1, 0.04);
  d(g, 'kocka', m(DRVO), 0, 0.85, 0, 0.62, 0.72, 0.04);
  if (!zalijepljen) {
    d(g, 'valjak', m(0xf4e6c3), 0.05, 0.1, 0.25, 0.06, 0.56, 0.06, 0, 0.3, Math.PI / 2);
    return;
  }
  d(g, 'ploha', natpis('TRAŽI SE\n🐶\nMrvica', { h: 144, font: 'bold 26px sans-serif' }), 0, 0.85, 0.03, 0.54, 0.64, 1);
  for (const x of [-0.23, 0.23]) d(g, 'kugla', m(0xe03a2e, 0.2), x, 1.13, 0.04, 0.025);
}
function zvjezdica(g) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.085 : 0.2;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 }), m(ZLATO, 0.55));
  o.position.z = -0.025;
  g.add(o);
}
function stene(g) {
  const smeda = m(0x9a6238);
  const bijela = m(0xf6eee0);
  const crna = m(0x241a16);
  d(g, 'kugla', smeda, 0, 0.22, -0.05, 0.17, 0.17, 0.26);
  d(g, 'kugla', bijela, 0, 0.18, 0.1, 0.13, 0.14, 0.13);
  d(g, 'kugla', smeda, 0, 0.42, 0.2, 0.15, 0.145, 0.15);
  d(g, 'kugla', bijela, 0, 0.37, 0.32, 0.075, 0.065, 0.09);
  d(g, 'kugla', crna, 0, 0.4, 0.41, 0.028);
  for (const x of [-1, 1]) {
    d(g, 'kugla', crna, x * 0.06, 0.45, 0.325, 0.022);
    d(g, 'kugla', m(0x6b3f22), x * 0.15, 0.39, 0.18, 0.04, 0.12, 0.075, 0, 0, x * 0.2);
    for (const z of [-0.2, 0.12]) d(g, 'valjak', bijela, x * 0.09, 0.07, z, 0.042, 0.15, 0.042);
  }
  d(g, 'valjak', smeda, 0, 0.36, -0.32, 0.025, 0.2, 0.025, -0.5);
}
function domaci(g) {
  // mali duh ognjišta: crvena kapa, duga brada, sjajne oči
  d(g, 'stozac', m(0x4f7a4a), 0, 0.17, 0, 0.17, 0.36, 0.15);
  d(g, 'kugla', m(0xf0c096), 0, 0.42, 0, 0.12);
  d(g, 'stozac', m(0xe03a2e, 0.3), 0.02, 0.64, 0, 0.13, 0.36, 0.13, 0, 0, -0.18);
  d(g, 'stozac', m(0xfdf8ee, 0.1), 0, 0.3, 0.09, 0.09, 0.22, 0.05, Math.PI);
  d(g, 'kugla', m(0xe58d6c), 0, 0.41, 0.125, 0.03);
  for (const x of [-1, 1]) {
    d(g, 'kugla', m(0xffd257, 0.9), x * 0.045, 0.455, 0.105, 0.02);
    d(g, 'kugla', m(0x4f7a4a), x * 0.17, 0.25, 0.03, 0.045, 0.11, 0.045, 0, 0, x * 0.6);
    d(g, 'kugla', m(0x4a2d16), x * 0.08, 0.03, 0.05, 0.06, 0.04, 0.09);
  }
}
function humak(g) {
  d(g, 'kugla', m(ZEMLJA), 0, 0, 0, 0.42, 0.14, 0.38);
  for (let i = 0; i < 6; i++) d(g, 'stijena', m(i % 2 ? 0x7d5a3c : 0x573a25), Math.cos(i * 1.1) * 0.42, 0.04, Math.sin(i * 1.1) * 0.38, 0.06);
}

// Oblik po oznaci: [tlo?, crtanje]. „tlo” = stoji na zemlji i ne vrti se; inače lebdi i vrti se.
const TLO = true;
const OBLICI = [
  [/^zahrđalo vedro/, TLO, (g) => {
    d(g, 'zdjela', m(0x9a5a34, 0, DVA), 0, 0.17, 0, 0.2, 0.32, 0.2, 0.25);
    d(g, 'prsten', m(0x6a3a22), 0, 0.32, 0.04, 0.2, 0.2, 0.2, Math.PI / 2 + 0.25);
    d(g, 'prsten', m(0x7a7a7a), 0, 0.36, 0.05, 0.19, 0.19, 0.12, 0.5);
  }],
  [/^hrpa lišća/, TLO, (g) => {
    for (let i = 0; i < 16; i++) {
      const r = 0.05 + (i % 5) * 0.075;
      d(g, 'kugla', m([0xc8702a, 0xe0a03a, 0xa84a24, 0x8a8a34][i % 4]), Math.cos(i * 2.4) * r, 0.26 - r * 0.55, Math.sin(i * 2.4) * r, 0.13, 0.025, 0.08, i * 0.7, i, 0.4);
    }
  }],
  [/^kobasica/, false, (g) => {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI;
      d(g, 'kugla', m(0xb8402c, 0.12), Math.cos(a) * 0.2, Math.sin(a) * 0.16 + 0.08, 0, 0.085);
    }
    for (const s of [-1, 1]) d(g, 'stozac', m(0xe8c89a), s * 0.2, 0.18, 0, 0.03, 0.08, 0.03);
    for (let i = 1; i < 6; i += 2) d(g, 'kocka', m(0x7a2418), Math.cos(Math.PI + (i / 6) * Math.PI) * 0.2, Math.sin(Math.PI + (i / 6) * Math.PI) * 0.16 + 0.08, 0.08, 0.07, 0.016, 0.02, 0, 0, 0.6);
  }],
  [/^zrno bisera/, false, (g) => {
    d(g, 'kugla', m(0xfaf4ee, 0.35), 0, 0, 0, 0.17);
    d(g, 'kugla', m(0xffffff, 0.8), -0.06, 0.07, 0.13, 0.035);
    d(g, 'prsten', m(0xf8d8e8, 0.6), 0, 0, 0, 0.26, 0.26, 0.15, Math.PI / 2.3);
  }],
  [/^grumen gline/, TLO, (g) => {
    d(g, 'stijena', m(0xb0683e), 0, 0.15, 0, 0.23, 0.17, 0.2);
    d(g, 'kugla', m(0xc07a4a), 0.13, 0.1, 0.1, 0.12, 0.09, 0.11);
    d(g, 'kugla', m(0xa05a34), -0.13, 0.09, 0.07, 0.1, 0.08, 0.1);
  }],
  [/^plavi lan/, TLO, (g) => {
    for (const [x, z, h] of [[0, 0, 0.5], [0.12, 0.05, 0.4], [-0.11, 0.06, 0.43], [0.02, -0.12, 0.36]]) {
      d(g, 'valjak', m(0x6a9a4a), x, h / 2, z, 0.012, h, 0.012);
      for (let i = 0; i < 5; i++) d(g, 'kugla', m(0x5f8af0, 0.3), x + Math.cos(i * 1.257) * 0.06, h, z + Math.sin(i * 1.257) * 0.06, 0.05, 0.018, 0.05);
      d(g, 'kugla', m(0xfaf0c0, 0.4), x, h + 0.02, z, 0.025);
    }
  }],
  [/^crveni mak/, TLO, (g) => {
    for (const [x, z, h] of [[0, 0, 0.5], [0.15, 0.06, 0.38]]) {
      d(g, 'valjak', m(0x5a8a3a), x, h / 2, z, 0.014, h, 0.014);
      for (let i = 0; i < 4; i++) d(g, 'kugla', m(i % 2 ? 0xe0302a : 0xf04436, 0.25), x + Math.cos(i * 1.571) * 0.075, h + 0.03, z + Math.sin(i * 1.571) * 0.075, 0.085, 0.05, 0.085);
      d(g, 'kugla', m(0x1a1418), x, h + 0.06, z, 0.04);
    }
  }],
  [/^žuti maslačak/, TLO, (g) => {
    for (const [x, z, h] of [[0, 0, 0.34], [0.14, 0.05, 0.26], [-0.12, 0.08, 0.24]]) {
      d(g, 'valjak', m(0x7aa04a), x, h / 2, z, 0.014, h, 0.014);
      d(g, 'kugla', m(0xf0b820, 0.35), x, h, z, 0.09, 0.045, 0.09);
      d(g, 'kugla', m(0xffe04a, 0.45), x, h + 0.03, z, 0.06, 0.035, 0.06);
    }
    for (let i = 0; i < 6; i++) d(g, 'stozac', m(0x5f9a3a), Math.cos(i * 1.047) * 0.13, 0.04, Math.sin(i * 1.047) * 0.13, 0.035, 0.24, 0.012, Math.sin(i * 1.047) * 1.3, 0, -Math.cos(i * 1.047) * 1.3);
  }],
  [/^glinena ptica/, TLO, (g) => {
    d(g, 'valjak', m(0xc8703e), 0, 0.04, 0, 0.12, 0.07, 0.12);
    d(g, 'kugla', m(0xc8703e), 0, 0.23, 0, 0.17, 0.16, 0.23, 0.2);
    d(g, 'kugla', m(0xc8703e), 0, 0.42, 0.14, 0.11);
    d(g, 'stozac', m(0xf2c238), 0, 0.41, 0.27, 0.035, 0.1, 0.035, Math.PI / 2);
    d(g, 'valjak', m(0x3a62b8), 0, 0.3, -0.24, 0.04, 0.18, 0.04, -1);
    for (const s of [-1, 1]) {
      d(g, 'kugla', m(0x3a62b8), s * 0.14, 0.25, -0.02, 0.04, 0.09, 0.15, 0.2);
      d(g, 'kugla', m(0xfaf6ee, 0.5), s * 0.09, 0.44, 0.18, 0.025);
    }
    for (let i = 0; i < 3; i++) d(g, 'stozac', m(0xd8382e), 0, 0.54, 0.17 - i * 0.05, 0.022, 0.08, 0.022, -0.2 - i * 0.2);
  }],
  [/^vreća žita/, TLO, (g) => {
    d(g, 'vreca', m(0xd0b078), 0, 0, 0, 0.24, 0.42, 0.22);
    d(g, 'prsten', m(0x8a5a34), 0, 0.34, 0, 0.085, 0.085, 0.2, Math.PI / 2);
    for (let i = 0; i < 9; i++) d(g, 'kugla', m(0xe8bc4a, 0.15), 0.2 + (i % 4) * 0.045, 0.02, 0.1 + Math.sin(i * 2) * 0.09, 0.022, 0.016, 0.034, 0, i);
  }],
  [/^komad leda/, false, (g) => {
    const led = m(0xa8dcf4, 0.25, { transparent: true, opacity: 0.85 });
    d(g, 'kristal', led, 0, 0.02, 0, 0.17, 0.26, 0.15, 0.1, 0.3, 0.2);
    d(g, 'kristal', led, 0.15, -0.07, 0.05, 0.1, 0.16, 0.1, 0, 0, -0.5);
    d(g, 'kristal', m(0xf0fbff, 0.5), -0.13, -0.06, 0.04, 0.08, 0.14, 0.08, 0, 0, 0.5);
  }],
  [/^vrući štrukli/, TLO, (g) => {
    d(g, 'valjak', m(0xb8653a), 0, 0.06, 0, 0.34, 0.12, 0.34);
    for (const [x, z] of [[-0.13, -0.06], [0.12, -0.08], [0, 0.12]]) d(g, 'kutija', m(0xf4e2b0), x, 0.16, z, 0.2, 0.1, 0.13);
    d(g, 'kugla', m(0xd8a050), 0, 0.2, 0, 0.17, 0.04, 0.15);
  }],
  [/^topla pogača/, TLO, (g) => {
    d(g, 'valjak', m(0xf4efe2), 0, 0.02, 0, 0.32, 0.03, 0.32);
    d(g, 'kugla', m(0xd89a4a, 0.08), 0, 0.09, 0, 0.27, 0.12, 0.27);
    for (const r of [-0.6, 0.6]) d(g, 'kocka', m(0xf4d090), 0, 0.2, 0, 0.4, 0.025, 0.03, 0, r);
    for (let i = 0; i < 3; i++) d(g, 'kugla', m(0xffffff, 0.3, { transparent: true, opacity: 0.45 }), -0.1 + i * 0.1, 0.34 + (i % 2) * 0.1, 0, 0.035, 0.09, 0.02);
  }],
  [/^zlatni ključ/, false, (g) => {
    const z = m(ZLATO, 0.55);
    d(g, 'debeliPrsten', z, 0, 0.17, 0, 0.1, 0.1, 0.1);
    d(g, 'valjak', z, 0, -0.06, 0, 0.028, 0.34, 0.028);
    d(g, 'kocka', z, 0.06, -0.2, 0, 0.1, 0.035, 0.04);
    d(g, 'kocka', z, 0.05, -0.12, 0, 0.08, 0.035, 0.04);
    d(g, 'kristal', m(0xf08a3a, 0.6), 0, 0.17, 0, 0.05);
  }],
  [/^sedmi kamen/, TLO, (g) => {
    d(g, 'stijena', m(0xb8b2c4), 0, 0.2, 0, 0.32, 0.22, 0.26, 0.2, 0.4);
    for (let i = 0; i < 7; i++) d(g, 'kugla', m(0xffe08a, 0.6), -0.18 + i * 0.06, 0.24 + Math.sin(i) * 0.03, 0.27 - Math.abs(i - 3) * 0.012, 0.018);
  }],
  [/^slamka/, TLO, (g) => {
    for (let i = 0; i < 4; i++) d(g, 'valjak', m(i % 2 ? 0xe8c454 : 0xd0a83a, 0.1), (i - 1.5) * 0.05, 0.05 + i * 0.012, 0, 0.014, 0.5, 0.014, Math.PI / 2, 0, 0.3 + i * 0.25);
  }],
  [/^vunena dlaka/, TLO, (g) => {
    for (let i = 0; i < 9; i++) d(g, 'kugla', m(i % 2 ? 0xc87848 : 0xe0a070), Math.cos(i * 2.4) * 0.1, 0.1 + (i % 3) * 0.05, Math.sin(i * 2.4) * 0.1, 0.085);
    for (let i = 0; i < 4; i++) d(g, 'prsten', m(0xf0c8a0), Math.cos(i * 1.7) * 0.13, 0.17, Math.sin(i * 1.7) * 0.1, 0.05, 0.05, 0.08, i, i);
  }],
  [/^zrno pšenice/, false, (g) => {
    d(g, 'kugla', m(0xe8b848, 0.3), 0, 0, 0, 0.1, 0.18, 0.09);
    d(g, 'kocka', m(0xb07a24), 0, 0, 0.088, 0.014, 0.26, 0.012);
    for (const s of [-1, 0, 1]) d(g, 'valjak', m(0xf4d880, 0.2), s * 0.035, 0.24, 0, 0.006, 0.16, 0.006, 0, 0, s * -0.25);
  }],
  [/^vrč mlijeka/, TLO, (g) => {
    d(g, 'valjak', m(0x4a7ab0), 0, 0.17, 0, 0.17, 0.3, 0.17);
    d(g, 'valjak', m(0x5a8ac0), 0, 0.36, 0, 0.13, 0.1, 0.13);
    d(g, 'valjak', m(0xffffff, 0.3), 0, 0.41, 0, 0.115, 0.02, 0.115);
    d(g, 'debeliPrsten', m(0x4a7ab0), 0.2, 0.22, 0, 0.09, 0.11, 0.08);
    for (let i = 0; i < 6; i++) d(g, 'kugla', m(0xf4f4ea), Math.cos(i * 1.047) * 0.17, 0.18, Math.sin(i * 1.047) * 0.17, 0.028);
  }],
  [/^gramofonska ploča/, false, (g) => {
    d(g, 'valjak', m(0x1d1d24, 0.15), 0, 0, 0, 0.32, 0.025, 0.32, Math.PI / 2);
    for (const r of [0.17, 0.23, 0.29]) d(g, 'prsten', m(0x4a4a58, 0.2), 0, 0, 0.014, r, r, 0.12);
    d(g, 'valjak', m(0xf2683c, 0.2), 0, 0, 0, 0.11, 0.034, 0.11, Math.PI / 2);
    d(g, 'valjak', m(0xfff4dc, 0.2), 0, 0, 0, 0.025, 0.04, 0.025, Math.PI / 2);
  }],
  [/^plakat/, TLO, (g) => plakat(g, false)],
  [/^zalijepljen plakat/, TLO, (g) => plakat(g, true)],
  [/^crvena vrpca/, false, (g) => {
    for (const s of [-1, 1]) {
      d(g, 'debeliPrsten', m(0xe0303a, 0.25), s * 0.13, 0.05, 0, 0.1, 0.07, 0.12, 0, 0, s * 0.4);
      d(g, 'kocka', m(0xc92530, 0.2), s * 0.08, -0.14, 0, 0.06, 0.28, 0.015, 0, 0, s * 0.3);
    }
    d(g, 'kugla', m(0xf04a50, 0.25), 0, 0.03, 0.02, 0.055);
  }],
  [/^prazna zdjelica/, TLO, (g) => {
    d(g, 'zdjela', m(0x3f8fd0, 0.1, DVA), 0, 0.11, 0, 0.3, -0.2, 0.3);
    d(g, 'valjak', m(0x2e6ea6), 0, 0.03, 0, 0.27, 0.04, 0.27);
    d(g, 'prsten', m(0xdfeefa), 0, 0.2, 0, 0.21, 0.21, 0.2, Math.PI / 2);
  }],
  [/^otisak šape/, TLO, (g) => {
    const b = m(0x3e2a1c);
    d(g, 'kugla', b, 0, 0.03, 0.06, 0.18, 0.02, 0.15);
    for (const [x, z] of [[-0.19, -0.1], [-0.07, -0.2], [0.07, -0.2], [0.19, -0.1]]) d(g, 'kugla', b, x, 0.03, z, 0.06, 0.02, 0.08);
  }],
  [/^kutija za naočale/, false, (g) => {
    d(g, 'kocka', m(0x7a2f3f), 0, -0.03, 0, 0.44, 0.1, 0.2);
    d(g, 'kocka', m(0x943a4c), 0, 0.07, -0.09, 0.44, 0.05, 0.2, -0.8);
    d(g, 'kocka', m(ZLATO, 0.3), 0, 0, 0.105, 0.06, 0.05, 0.02);
  }],
  [/^lančić za naočale/, false, (g) => {
    for (let i = 0; i < 14; i++) {
      const a = (i / 13) * Math.PI * 1.5 - Math.PI * 1.25;
      d(g, 'kugla', m(i % 2 ? ZLATO : 0xf7efe0, 0.35), Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, 0.034);
    }
  }],
  [/^remen ogrlice/, false, (g) => {
    d(g, 'debeliPrsten', m(0xb5342c), 0, 0, 0, 0.2, 0.2, 0.28, Math.PI / 2.4);
    for (let i = 0; i < 6; i++) d(g, 'kugla', m(ZLATO, 0.4), Math.cos(i * 1.05) * 0.26, Math.sin(i * 1.05) * 0.07, Math.sin(i * 1.05) * 0.25, 0.022);
  }],
  [/^kopča ogrlice/, false, (g) => {
    for (const [x, y, w, h] of [[-0.14, 0, 0.04, 0.26], [0.14, 0, 0.04, 0.26], [0, 0.13, 0.32, 0.04], [0, -0.13, 0.32, 0.04]]) d(g, 'kocka', m(ZLATO, 0.4), x, y, 0, w, h, 0.04);
    d(g, 'kocka', m(0xd8dce4, 0.2), 0.03, 0, 0.03, 0.26, 0.03, 0.03);
  }],
  [/riba$/, false, (g) => { riba(g, 0x8fb4c8, 0.12); d(g, 'kugla', m(0xf2f6f8), 0.02, -0.05, 0, 0.18, 0.07, 0.065); }],
  [/^ugašena svjetiljka/, TLO, (g) => {
    d(g, 'valjak', m(0x2f3238), 0, 0.03, 0, 0.17, 0.06, 0.17);
    d(g, 'valjak', m(0x8a9aa0, 0, { transparent: true, opacity: 0.55 }), 0, 0.22, 0, 0.12, 0.3, 0.12);
    d(g, 'stozac', m(0x2f3238), 0, 0.44, 0, 0.18, 0.14, 0.18);
    d(g, 'prsten', m(0x2f3238), 0, 0.55, 0, 0.08);
  }],
  [/^upaljena svjetiljka/, TLO, (g) => {
    d(g, 'valjak', m(0x2f3238), 0, 0.03, 0, 0.17, 0.06, 0.17);
    d(g, 'valjak', m(0xffd98a, 0.8, { transparent: true, opacity: 0.6 }), 0, 0.22, 0, 0.12, 0.3, 0.12);
    d(g, 'kugla', m(0xffb347, 1), 0, 0.2, 0, 0.07, 0.11, 0.07);
    d(g, 'stozac', m(0x2f3238), 0, 0.44, 0, 0.18, 0.14, 0.18);
    d(g, 'prsten', m(0x2f3238), 0, 0.55, 0, 0.08);
  }],
  [/^komadić zvijezde/, false, (g) => {
    for (let i = 0; i < 5; i++) d(g, 'kristal', m(i % 2 ? 0xfff3b0 : 0xffd84a, 0.8), Math.cos(i * 1.257) * 0.13, Math.sin(i * 1.257) * 0.13, 0, 0.06, 0.15, 0.05, 0, 0, i * 1.257 - Math.PI / 2);
    d(g, 'kugla', m(0xffffff, 0.9), 0, 0, 0, 0.09);
  }],
  [/^mokar pijesak/, TLO, (g) => {
    d(g, 'valjak', m(0x9a7644), 0, 0.02, 0, 0.55, 0.04, 0.48);
    d(g, 'valjak', m(0x7d5d34), 0.03, 0.035, 0, 0.34, 0.03, 0.28);
    for (let i = 0; i < 5; i++) d(g, 'kugla', m(0x8fd3ea, 0.35), Math.cos(i * 2.4) * 0.22, 0.06, Math.sin(i * 2.4) * 0.18, 0.045, 0.03, 0.045);
  }],
  [/^saće meda/, false, (g) => {
    for (const [x, y] of [[0, 0], [0.17, 0.1], [-0.17, 0.1], [0, 0.2], [0.17, -0.1], [-0.17, -0.1]]) d(g, 'valjak', m(0xf2a81e, 0.35), x, y, 0, 0.09, 0.12, 0.09, Math.PI / 2);
    d(g, 'kugla', m(0xffc94a, 0.5), 0.05, -0.22, 0, 0.05, 0.09, 0.05);
  }],
  [/^razbijeno staklo/, TLO, (g) => {
    for (let i = 0; i < 8; i++) d(g, 'kristal', m(0xbfe6ea, 0.3, { transparent: true, opacity: 0.75 }), Math.cos(i * 2.4) * (0.08 + i * 0.04), 0.07, Math.sin(i * 2.4) * (0.08 + i * 0.04), 0.1, 0.13, 0.015, 0.7 * (i % 3), i, 0.5);
  }],
  [/^stara fotografija/, false, (g) => {
    d(g, 'kocka', m(0xefe3c4), 0, 0, 0, 0.5, 0.36, 0.02);
    d(g, 'kocka', m(0xb59a6a), 0, 0, 0.008, 0.42, 0.28, 0.02);
    for (const x of [-0.12, 0.1]) { d(g, 'kugla', m(0x7d6540), x, 0.04, 0.02, 0.08, 0.07, 0.01); d(g, 'kocka', m(0x5f4a2c), x, -0.06, 0.02, 0.02, 0.12, 0.01); }
  }],
  [/^patkica/, TLO, (g) => {
    d(g, 'kugla', m(0xffd23a, 0.2), 0, 0.17, 0, 0.18, 0.16, 0.25);
    d(g, 'kugla', m(0xffd23a, 0.2), 0, 0.39, 0.14, 0.13);
    d(g, 'stozac', m(0xff8a2a, 0.2), 0, 0.37, 0.29, 0.06, 0.1, 0.035, Math.PI / 2);
    d(g, 'stozac', m(0xffd23a, 0.2), 0, 0.26, -0.25, 0.08, 0.16, 0.05, -1);
    for (const x of [-1, 1]) { d(g, 'kugla', m(0x1c1c22), x * 0.06, 0.42, 0.245, 0.02); d(g, 'kugla', m(0xf2bb1e, 0.1), x * 0.17, 0.2, -0.02, 0.04, 0.09, 0.15); }
  }],
  [/zmaj/, false, zmaj],
  [/^daska/, TLO, daske],
  [/^(uže|komad užeta)/, TLO, uze],
  [/^mreža/, TLO, (g) => {
    d(g, 'kugla', m(0x7f9a94), 0, 0.04, 0, 0.46, 0.15, 0.36);
    for (let i = 0; i < 5; i++) d(g, 'prsten', m(0xd8e2d8), (i - 2) * 0.13, 0.08, 0, 0.17 - Math.abs(i - 2) * 0.03, 0.17, 0.12, 0, Math.PI / 2, 0);
    for (let i = 0; i < 4; i++) d(g, 'kugla', m(0xe8503a, 0.2), Math.cos(i * 1.6) * 0.45, 0.08, Math.sin(i * 1.6) * 0.36, 0.07);
  }],
  [/^sijeno/, TLO, (g) => {
    d(g, 'kocka', m(0xdcb84c), 0, 0.26, 0, 0.86, 0.5, 0.52);
    for (const x of [-0.24, 0.24]) d(g, 'kocka', m(0xa8462c), x, 0.26, 0, 0.03, 0.52, 0.54);
    for (let i = 0; i < 12; i++) d(g, 'kocka', m(0xf0d272), Math.cos(i * 2.1) * 0.44, 0.1 + (i % 5) * 0.1, Math.sin(i * 2.1) * 0.28, 0.2, 0.015, 0.015, i, i * 0.7, i * 0.4);
  }],
  [/^vrećica zobi/, TLO, (g) => vreca(g, 0xe0cda0, 'ZOB', 0xd9b765)],
  [/vreća žita/, TLO, (g) => vreca(g, 0xc7ab78, 'ŽITO', 0xe2b13c)],
  [/^vreća gline/, TLO, (g) => vreca(g, 0xb9a184, 'GLINA', 0xa8573a)],
  [/^prepreka/, TLO, (g) => {
    for (const x of [-0.35, 0.35]) d(g, 'kocka', m(TAMNO_DRVO), x, 0.28, 0, 0.08, 0.56, 0.3);
    for (let i = 0; i < 6; i++) d(g, 'kocka', m(i % 2 ? 0xf4f0e6 : 0xe03a2e, 0.1), -0.4 + i * 0.16, 0.45, 0, 0.16, 0.16, 0.06);
  }],
  [/^(rimski|stari) novčić/, false, (g) => novcic(g, 0xe0a93a)],
  [/^debela grana/, TLO, (g) => grana(g, 2, 0.085, 0x6b4a2e)],
  [/^tanka grančica/, TLO, (g) => grana(g, 5, 0.026, 0x94683e)],
  [/^vrbovo pruće/, TLO, (g) => { grana(g, 8, 0.022, 0xb8a04e); d(g, 'debeliPrsten', m(0xa8462c), 0, 0.05, 0, 0.11, 0.06, 0.1); }],
  [/^granje/, TLO, (g) => grana(g, 5, 0.05, 0x7a5535)],
  [/^meka trava/, TLO, (g) => { for (let i = 0; i < 16; i++) d(g, 'stozac', m(i % 2 ? 0x7dbb4e : 0x9ad05e, 0.1), Math.cos(i * 2.4) * 0.02 * i, 0.18, Math.sin(i * 2.4) * 0.02 * i, 0.025, 0.4, 0.012, Math.sin(i) * 0.4, 0, Math.cos(i * 2) * 0.4); }],
  [/^bijelo perce/, false, (g) => pero(g, 0xffffff)],
  [/^pero čaplje/, false, (g) => pero(g, 0x9fb0bd, 0, 0, 0.5, 0x39424c)],
  [/^pero rode/, false, (g) => pero(g, 0xffffff, 0, 0, 0.5, 0x1f2226)],
  [/^pero žličarke/, false, (g) => pero(g, 0xfff3dc, 0, 0, 0.5, 0xf3c14e)],
  [/^pero ždrala/, false, (g) => pero(g, 0x7d8894, 0, 0, 0.5, 0xc0392f)],
  [/^pero/, false, (g) => pero(g, 0x3f7fc0, 0, 0, 0.5, 0xffc94a)],
  [/^svežanj perja/, false, (g) => { [0xffffff, 0xd99a4a, 0xf4e3c0, 0x8a5a34].forEach((b, i) => pero(g, b, (i - 1.5) * 0.05, i * 0.02, (1.5 - i) * 0.35)); d(g, 'debeliPrsten', m(0xc0392f), 0, -0.1, 0.03, 0.07, 0.05, 0.1, Math.PI / 2); }],
  [/^štene/, TLO, stene],
  [/kapa$/, false, (g) => kapa(g, /^Filip/.test(g.name) ? 0x3f7a4a : 0x2f7fd0)],
  [/ukavica$/, false, (g) => rukavica(g, /^Filip/.test(g.name) ? 0x3f7a4a : 0xe8503a)],
  [/^list iz herbarija/, false, (g) => { list(g, ' '); d(g, 'kugla', m(0x5c9440, 0.1), 0, 0.02, 0.02, 0.1, 0.15, 0.012); d(g, 'kocka', m(0x3f6a2c), 0, -0.06, 0.03, 0.014, 0.28, 0.01); }],
  [/^vrganj/, TLO, (g) => {
    for (const [x, z, s] of [[0, 0, 1], [0.24, 0.12, 0.6]]) {
      d(g, 'kugla', m(0xf0e2c4), x, 0.14 * s, z, 0.12 * s, 0.19 * s, 0.12 * s);
      d(g, 'kugla', m(0x8a4f28), x, 0.34 * s, z, 0.25 * s, 0.13 * s, 0.25 * s);
    }
  }],
  [/^fotka srne/, false, (g) => fotka(g, (h) => { d(h, 'kugla', m(0xb57842), 0, 0.02, 0.03, 0.09, 0.05, 0.012); d(h, 'kugla', m(0xb57842), 0.09, 0.11, 0.03, 0.035, 0.04, 0.012); for (const x of [-0.06, 0.06]) d(h, 'kocka', m(0x8a5a30), x, -0.05, 0.03, 0.014, 0.11, 0.01); })],
  [/^fotka lisice/, false, (g) => fotka(g, (h) => { d(h, 'kugla', m(0xe8702a), 0, 0.01, 0.03, 0.1, 0.055, 0.012); d(h, 'stozac', m(0xe8702a), 0.1, 0.08, 0.03, 0.05, 0.09, 0.012, Math.PI); d(h, 'kugla', m(0xfaf2e4), -0.13, 0.05, 0.03, 0.05, 0.03, 0.012); })],
  [/^fotka ježa/, false, (g) => fotka(g, (h) => { for (let i = 0; i < 7; i++) d(h, 'stozac', m(0x5a4030), Math.cos((i / 6) * Math.PI) * 0.09, Math.sin((i / 6) * Math.PI) * 0.09 - 0.02, 0.03, 0.025, 0.08, 0.01, 0, 0, (i / 6) * Math.PI - Math.PI / 2); d(h, 'kugla', m(0x7a5a42), 0, 0, 0.03, 0.1, 0.07, 0.014); d(h, 'kugla', m(0xe2c09a), 0.1, -0.02, 0.035, 0.04, 0.03, 0.012); })],
  [/^fotka djetlića/, false, (g) => fotka(g, (h) => { d(h, 'kocka', m(0x6b4528), 0.08, 0.05, 0.03, 0.06, 0.32, 0.01); d(h, 'kugla', m(0x2a2a30), -0.01, 0.04, 0.035, 0.045, 0.09, 0.012); d(h, 'kugla', m(0xe03a2e, 0.2), 0, 0.14, 0.035, 0.04, 0.035, 0.014); })],
  [/^plovak/, TLO, (g) => { d(g, 'kugla', m(0xf6f0e4), 0, 0.2, 0, 0.2); d(g, 'kugla', m(0xe8402e, 0.25), 0, 0.23, 0, 0.198, 0.18, 0.198); d(g, 'valjak', m(0x3a3a40), 0, 0.5, 0, 0.018, 0.3, 0.018); }],
  [/^mrkva za nos/, false, (g) => { d(g, 'stozac', m(0xf08a2c, 0.2), 0, 0, 0, 0.08, 0.36, 0.08, 0, 0, 2.2); d(g, 'stozac', m(ZELENO), -0.18, 0.13, 0, 0.06, 0.14, 0.03, 0, 0, 0.9); }],
  [/^ugljen/, TLO, (g) => { for (const x of [-0.15, 0.15]) d(g, 'stijena', m(0x23232a), x, 0.12, 0, 0.15, 0.13, 0.14, x, 1, 0); }],
  [/^stari šal/, false, (g) => { d(g, 'debeliPrsten', m(0xc0392f), 0, 0.05, 0, 0.18, 0.18, 0.25, Math.PI / 2.3); for (let i = 0; i < 4; i++) d(g, 'kocka', m(i % 2 ? 0xf4efe4 : 0xc0392f), 0.12, -0.05 - i * 0.07, 0.17, 0.12, 0.07, 0.03); }],
  [/^gumbi od šišarki/, TLO, (g) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) d(g, 'stozac', m(k % 2 ? 0x8a5c34 : 0x6e4524), (i - 1) * 0.24, 0.07 + k * 0.07, (i % 2) * 0.1, 0.1 - k * 0.025, 0.12, 0.1 - k * 0.025); }],
  [/^stup od lave/, TLO, (g) => { for (const [x, z, h] of [[0, 0, 0.7], [0.2, 0.05, 0.5], [-0.17, 0.12, 0.42], [0.04, 0.22, 0.32]]) d(g, 'valjak', m(0x4a464c), x, h / 2, z, 0.11, h, 0.11); }],
  [/^zvjezdana prašina/, TLO, (g) => { for (let i = 0; i < 16; i++) d(g, i % 3 ? 'kugla' : 'kristal', m(i % 2 ? 0xffe28a : 0xbfe0ff, 0.9), Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.05 + (i % 4) * 0.05, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), i % 3 ? 0.03 : 0.06); }],
  [/^zvjezdani led/, TLO, (g) => { for (let i = 0; i < 5; i++) d(g, 'kristal', m(i % 2 ? 0xbfeaff : 0x8fd0f4, 0.35), Math.cos(i * 1.26) * 0.2, 0.2, Math.sin(i * 1.26) * 0.2, 0.12, 0.34, 0.12, Math.sin(i * 1.26) * 0.4, 0, -Math.cos(i * 1.26) * 0.4); d(g, 'kristal', m(0xffd36b, 0.95), 0, 0.34, 0, 0.13, 0.3, 0.13); }],
  [/^toplo gnijezdo/, TLO, (g) => { for (let i = 0; i < 3; i++) d(g, 'debeliPrsten', m(i % 2 ? 0xc9a55a : 0xa98544), 0, 0.06 + i * 0.07, 0, 0.26 + i * 0.03, 0.26 + i * 0.03, 0.2, Math.PI / 2, 0, i); d(g, 'kugla', m(0xffe28a, 0.85), 0, 0.1, 0, 0.17, 0.05, 0.17); }],
  [/^kvarc/, TLO, (g) => kamen(g, 0x9a9490, 0xe6d6ff)],
  [/^granit/, TLO, (g) => { kamen(g, 0xb9a39a); for (let i = 0; i < 9; i++) d(g, 'kugla', m(i % 2 ? 0x2f2f36 : 0xf2e6e0), Math.cos(i * 2.4) * 0.27, 0.16 + (i % 4) * 0.06, Math.sin(i * 2.4) * 0.24, 0.028); }],
  [/^škriljevac/, TLO, (g) => { for (let i = 0; i < 6; i++) d(g, 'kocka', m(i % 2 ? 0x5e6e7c : 0x788a98), (i % 3 - 1) * 0.04, 0.04 + i * 0.07, 0, 0.6 - i * 0.05, 0.055, 0.42 - i * 0.03, 0, i * 0.15, 0.05); }],
  [/^skijaški štap/, TLO, (g) => { d(g, 'valjak', m(0x3aa0d8, 0.15), 0, 0.55, 0, 0.022, 1.1, 0.022, 0, 0, 0.25); d(g, 'valjak', m(0x23232a), -0.13, 1.08, 0, 0.035, 0.17, 0.035, 0, 0, 0.25); d(g, 'prsten', m(0x23232a), 0.115, 0.1, 0, 0.09, 0.09, 0.2, Math.PI / 2); }],
  [/^mokar trag/, TLO, (g) => {
    const v = m(0x2c5a78, 0.15);
    for (const [px, pz] of [[-0.18, 0.18], [0.16, -0.16]]) {
      for (const a of [-0.55, 0, 0.55]) d(g, 'kugla', v, px + Math.sin(a) * 0.12, 0.03, pz - Math.cos(a) * 0.12, 0.03, 0.012, 0.13, 0, -a, 0);
      d(g, 'kugla', v, px, 0.025, pz - 0.1, 0.12, 0.01, 0.1);
    }
  }],
  [/^mrvice kukuruza/, TLO, (g) => { for (let i = 0; i < 18; i++) d(g, 'kugla', m(i % 3 ? 0xffc62e : 0xf2a81e, 0.2), Math.cos(i * 2.4) * 0.09 * Math.sqrt(i), 0.035, Math.sin(i * 2.4) * 0.09 * Math.sqrt(i), 0.042, 0.03, 0.035); }],
  [/^prazna košara/, TLO, (g) => kosara(g, 0)],
  [/^košara s tri jaja/, TLO, (g) => kosara(g, 3)],
  [/sir$/, false, (g) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.17, 20, 1, false, 0, Math.PI * 1.65), m(0xffd34a, 0.15, DVA));
    g.add(s);
    for (let i = 0; i < 6; i++) d(g, 'kugla', m(0xe0a91e), Math.sin(0.4 + i * 0.75) * 0.255, (i % 2) * 0.06 - 0.03, Math.cos(0.4 + i * 0.75) * 0.255, 0.035);
    d(g, 'valjak', m(0xe9f4fb, 0.1), 0, -0.1, 0, 0.32, 0.03, 0.32);
  }],
  [/^bačva 5 /, TLO, (g) => bacva(g, 5, 0.19, 0.4)],
  [/^bačva 10 /, TLO, (g) => bacva(g, 10, 0.25, 0.54)],
  [/^bačva 25 /, TLO, (g) => bacva(g, 25, 0.34, 0.74)],
  [/^bačva 50 /, TLO, (g) => bacva(g, 50, 0.44, 0.98)],
  [/^lipov cvijet/, TLO, (g) => cvijet(g, 0xf7eb9a, 0xe8c23c, 5)],
  [/^metvica/, TLO, (g) => { for (let i = 0; i < 14; i++) d(g, 'kugla', m(i % 2 ? 0x3fa860 : 0x5cc47a, 0.12), Math.cos(i * 1.57) * (0.17 - i * 0.008), 0.08 + i * 0.035, Math.sin(i * 1.57) * (0.17 - i * 0.008), 0.1, 0.03, 0.065, 0, -i * 1.57, 0.3); d(g, 'valjak', m(0x3a7a48), 0, 0.28, 0, 0.018, 0.56, 0.018); d(g, 'stozac', m(0xb48cd8, 0.2), 0, 0.62, 0, 0.05, 0.16, 0.05); }],
  [/^kamilica/, TLO, (g) => cvijet(g, 0xffffff, 0xffc62e, 9)],
  [/^šipak/, TLO, (g) => { for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.14; const y = 0.36 + (i % 2) * 0.12; d(g, 'valjak', m(0x6b5230), x * 0.6, y / 2, 0, 0.014, y, 0.014, 0, 0, -x); d(g, 'kugla', m(0xe0301e, 0.25), x, y, 0.02, 0.07, 0.095, 0.07); d(g, 'stozac', m(0x3a2a1c), x, y + 0.1, 0.02, 0.025, 0.05, 0.025); d(g, 'kugla', m(ZELENO), x + 0.07, y * 0.6, 0, 0.08, 0.02, 0.045, 0, 0, 0.5); } }],
  [/čaja$/, TLO, (g) => lonac(g, 0xd0483a, 0xb5762c)],
  [/^crveno klupko/, false, (g) => { d(g, 'kugla', m(0xd8282e, 0.15), 0, 0, 0, 0.22); for (let i = 0; i < 6; i++) d(g, 'prsten', m(i % 2 ? 0xf0555a : 0xb01c24, 0.12), 0, 0, 0, 0.215, 0.215, 0.215, i * 0.52, i * 0.9, 0); d(g, 'valjak', m(0xf0555a), 0.22, -0.2, 0, 0.016, 0.26, 0.016, 0, 0, 0.9); }],
  [/^glineni ćup/, TLO, (g) => { d(g, 'cup', m(0xb8623a, 0, DVA), 0, 0, 0, 0.32, 0.62, 0.32); for (const y of [0.24, 0.32]) d(g, 'prsten', m(0xf0dcb8), 0, y, 0, 0.305, 0.305, 0.16, Math.PI / 2); for (const x of [-1, 1]) d(g, 'debeliPrsten', m(0x9c4f2e), x * 0.25, 0.47, 0, 0.085, 0.1, 0.09); }],
  [/^lampion/, TLO, (g) => stupLampiona(g, false)],
  [/^upaljen lampion/, TLO, (g) => stupLampiona(g, true)],
  [/torta$/, TLO, (g) => {
    d(g, 'valjak', m(0xf2f6fa), 0, 0.02, 0, 0.4, 0.03, 0.4);
    for (const [y, r, b] of [[0.14, 0.33, 0xffd9e4], [0.33, 0.25, 0xfff4e2], [0.5, 0.17, 0xffb7cb]]) { d(g, 'valjak', m(b, 0.1), 0, y, 0, r, 0.19, r); d(g, 'debeliPrsten', m(0xfffdf6, 0.1), 0, y + 0.09, 0, r - 0.02, r - 0.02, 0.08, Math.PI / 2); }
    d(g, 'kugla', m(0xd8202c, 0.3), 0, 0.65, 0, 0.065);
    for (let i = 0; i < 6; i++) d(g, 'kugla', m(0xd8202c, 0.2), Math.cos(i * 1.05) * 0.29, 0.26, Math.sin(i * 1.05) * 0.29, 0.04);
  }],
  [/^komadić papira/, false, (g) => { list(g, 'N e k o ć\n~ ~ ~'); }],
  [/^stranica/, false, (g) => { list(g, 'Šuma\nStriborova\n~~~~~~\n~~~~~~'); d(g, 'ploha', m(ZLATO, 0.8, DVA), 0, 0, -0.01, 0.42, 0.52, 1, 0, 0, 0.12); }],
  [/^korice knjige/, false, (g) => { for (const s of [-1, 1]) { d(g, 'kocka', m(0x7a2432), s * 0.16, 0, 0.03, 0.32, 0.42, 0.03, 0, s * -0.4, 0); d(g, 'kristal', m(ZLATO, 0.5), s * 0.16, 0, 0.06, 0.07, 0.09, 0.015, 0, s * -0.4, 0); } d(g, 'kocka', m(0x5c1824), 0, 0, -0.03, 0.05, 0.42, 0.04); }],
  [/^papirnati avion/, false, (g) => {
    for (const s of [-1, 1]) {
      const p = new THREE.BufferGeometry();
      p.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.36, 0, 0, -0.26, s * 0.26, 0.07, -0.26, 0, 0, 0.36, 0, 0, -0.26, 0, -0.13, -0.2], 3));
      p.computeVertexNormals();
      g.add(new THREE.Mesh(p, m(0xfffaf0, 0.3, DVA)));
    }
  }],
  [/smola$/, TLO, (g) => lonac(g, 0x3a3a42, 0x2a160c)],
  [/^Domaći/, TLO, domaci],
  [/^ravni kamen/, TLO, (g) => { d(g, 'valjak', m(0x9aa0a4), 0, 0.1, 0, 0.52, 0.18, 0.4); d(g, 'valjak', m(0xb6bcc0), 0.02, 0.2, 0, 0.46, 0.03, 0.34); d(g, 'kugla', m(0x6e9a4e), -0.3, 0.17, 0.18, 0.14, 0.05, 0.1); }],
  [/^kamen/, false, (g) => { d(g, 'kristal', m(0xb06cff, 0.7), 0, 0, 0, 0.14, 0.24, 0.14); d(g, 'kristal', m(0xffc94a, 0.7), 0.13, -0.08, 0.03, 0.06, 0.11, 0.06, 0, 0, -0.5); }],
  [/^živi žar/, TLO, (g) => { lonac(g, 0x3a3230, 0x5a1a08); for (let i = 0; i < 7; i++) d(g, 'stijena', m(i % 2 ? 0xff5a1e : 0xffa02e, 0.95), Math.cos(i * 2.4) * 0.05 * (i % 4), 0.39, Math.sin(i * 2.4) * 0.05 * (i % 4), 0.065); }],
  [/^žir/, false, (g) => { d(g, 'kugla', m(0xb5762c, 0.12), 0, -0.05, 0, 0.12, 0.17, 0.12); d(g, 'kugla', m(0x6b4a28), 0, 0.07, 0, 0.14, 0.085, 0.14); d(g, 'valjak', m(0x5a3c20), 0.01, 0.18, 0, 0.016, 0.1, 0.016); }],
  [/^biser/, false, (g) => { d(g, 'kugla', m(0xf6eefc, 0.45), 0, 0.03, 0, 0.12); for (const s of [-1, 1]) d(g, 'kugla', m(s > 0 ? 0xe8b8c8 : 0xd89ab0, 0.1), 0, s > 0 ? 0.13 : -0.08, s > 0 ? -0.14 : 0, 0.23, 0.05, 0.2, s > 0 ? 1.1 : 0); }],
  [/^mjehurići/, false, (g) => { for (let i = 0; i < 7; i++) d(g, 'kugla', m(0xbdeaff, 0.45, { transparent: true, opacity: 0.6 }), Math.cos(i * 2.4) * 0.14, -0.2 + i * 0.08, Math.sin(i * 2.4) * 0.14, 0.045 + (i % 3) * 0.022); }],
  [/^zlatna ljuska/, false, (g) => { d(g, 'kugla', m(0xffc62e, 0.6), 0, 0, 0, 0.17, 0.2, 0.03); d(g, 'prsten', m(0xfff0b0, 0.6), 0, 0, 0.02, 0.1, 0.12, 0.1); }],
  [/^zlatna ribica/, false, (g) => riba(g, 0xffb52a, 0.6)],
  [/^kontrolna točka/, TLO, (g) => {
    d(g, 'valjak', m(0xf4efe4), 0, 0.6, 0, 0.035, 1.2, 0.035);
    for (let i = 0; i < 8; i++) d(g, 'kocka', m((i + Math.floor(i / 4)) % 2 ? 0x24242a : 0xffffff, 0.1), 0.1 + (i % 4) * 0.12, 1.1 - Math.floor(i / 4) * 0.14, 0, 0.12, 0.14, 0.02);
  }],
];

function lonac(g, boja, unutra) {
  d(g, 'valjak', m(boja), 0, 0.19, 0, 0.27, 0.34, 0.27);
  d(g, 'debeliPrsten', m(boja), 0, 0.36, 0, 0.255, 0.255, 0.12, Math.PI / 2);
  d(g, 'valjak', m(unutra, 0.15), 0, 0.355, 0, 0.23, 0.03, 0.23);
  for (const x of [-1, 1]) d(g, 'debeliPrsten', m(0x2a2a30), x * 0.29, 0.25, 0, 0.06, 0.06, 0.1, Math.PI / 2);
}

/** Ove stvari već stoje u svijetu; iznad njih lebdi samo zvjezdica. */
export const STOJI_U_SVIJETU = /^(kip:|(crveni|bijeli|plavi) kotač|svjetiljka|roda|bijela čaplja|siva čaplja|žličarka|divlja patka|posavac )/;
/** Oznake koje crta createItem u models.js. */
export const STARI_OBLICI = ['naočale', 'zvonce', 'čvor', 'ključ', 'jabuka', 'mrkva', 'tartuf', 'grozd', 'jaje'];

export const nadiOblik = (oznaka) => OBLICI.find(([re]) => re.test(izvorno(oznaka))) || null;

const predlosci = new Map();
/**
 * Predmet za oznaku mjesta. Vraća { grupa, tlo } ili null ako ga crta createItem.
 * Isti predmet dijeli geometriju, pa ih smije biti puno.
 */
export function stvoriPredmet(oznaka = '') {
  if (STARI_OBLICI.includes(oznaka)) return null;
  if (!predlosci.has(oznaka)) {
    const g = new THREE.Group();
    g.name = oznaka;
    const o = nadiOblik(oznaka);
    if (o) o[2](g);
    else zvjezdica(g);
    const tlo = !!o?.[1];
    g.traverse((x) => { if (x.isMesh) x.castShadow = tlo; });
    predlosci.set(oznaka, { g, tlo });
  }
  const p = predlosci.get(oznaka);
  return { grupa: p.g.clone(), tlo: p.tlo };
}

/** Humak rahle zemlje na mjestima za kopanje: zakopano se vidi tek kad se iskopa. */
export function stvoriHumak() {
  if (!predlosci.has('#humak')) {
    const g = new THREE.Group();
    humak(g);
    predlosci.set('#humak', { g });
  }
  return predlosci.get('#humak').g.clone();
}

// meki snop svjetla iznad stvari, da se vidi izdaleka (proziran prema vrhu)
let snopGeo = null;
const snopovi = new Map();
export function stvoriSnop(boja, visina = 2.6) {
  if (!snopGeo) {
    snopGeo = new THREE.CylinderGeometry(0.36, 0.6, 1, 20, 6, true).translate(0, 0.5, 0);
    const y = snopGeo.attributes.position;
    const c = new Float32Array(y.count * 4);
    for (let i = 0; i < y.count; i++) c.set([1, 1, 1, (1 - y.getY(i)) ** 2], i * 4);
    snopGeo.setAttribute('color', new THREE.BufferAttribute(c, 4));
  }
  if (!snopovi.has(boja)) snopovi.set(boja, new THREE.MeshBasicMaterial({ color: boja, vertexColors: true, transparent: true, opacity: 0.17, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const o = new THREE.Mesh(snopGeo, snopovi.get(boja));
  o.scale.y = visina;
  o.renderOrder = 3;
  return o;
}
