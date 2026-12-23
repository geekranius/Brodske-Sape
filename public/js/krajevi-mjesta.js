// Novi kutci u postojećim krajevima: Kuća Brlić s Ivaninim vrtom (Brod), Brlićevac s vrtom
// godišnjih doba (Vinogorje) i skela za Gajnu (Poloj). Kuća Brlić (1882.) i Brlićevac su stvarne
// građevine; ovdje su pojednostavljene, a kipovi i postolje s knjigom izmišljeni su za priču.
import * as THREE from 'three';
import { Graditelj, lam } from './krajevi-alati.js';
import { otvorenaKnjiga } from './stribor.js';
import { dodajBibliobus } from './bibliobus.js';
import { BS_BUS_BROD } from './basne-sadrzaj.js';
import { KN_KNJIGA, KN_SVJETILJKE, KN_KIPOVI } from './knjiga-sadrzaj.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);

/** Graditelj koji dodaje u već postojeći svijet (isti popis sudara). */
function dogradnja(world, ime) {
  const G = new Graditelj(world.root, ime, (x, z) => world.groundHeight(x, z));
  G.colliders = world.colliders;
  world._nav = null;
  return G;
}

function vila(G, x, z, ry, { w, d, h, zid, vijenac, krov, natpis }) {
  const g = G.skupina(x, z, ry);
  g.userData.nepomicno = true;
  G.dio(g, B(w, h, d), zid, 0, h / 2, 0);
  G.dio(g, B(w + 0.2, 0.7, d + 0.2), lam(0xa8a294), 0, 0.35, 0);
  for (const y of [h * 0.52, h - 0.12]) G.dio(g, B(w + 0.35, 0.24, d + 0.35), vijenac, 0, y, 0);
  // četverostrešni krov
  const k = new THREE.ConeGeometry(1, 1, 4, 1);
  k.rotateY(Math.PI / 4);
  const krovM = G.dio(g, k, krov, 0, h + 1.05, 0);
  krovM.scale.set((w + 1) * 0.707, 2.1, (d + 1) * 0.707);
  for (const sx of [-w * 0.3, w * 0.3]) G.dio(g, B(0.6, 1.5, 0.6), 0x9a6a50, sx, h + 1.5, -d * 0.18);
  const staklo = new THREE.MeshLambertMaterial({ color: 0x8fb4c4, emissive: 0x2a2a1a });
  const n = Math.max(4, Math.round(w / 2.6));
  for (let i = 0; i < n; i++) {
    const wx = -w / 2 + ((i + 0.5) * w) / n;
    for (const [wy, visina] of [[h * 0.27, h * 0.27], [h * 0.75, h * 0.26]]) {
      if (wy < h / 2 && Math.abs(wx) < 1) continue;
      for (const s of [1, -1]) {
        G.dio(g, B(1, visina, 0.1), staklo, wx, wy, s * (d / 2 + 0.02));
        G.dio(g, B(1.3, 0.12, 0.2), vijenac, wx, wy + visina / 2 + 0.1, s * (d / 2 + 0.05));
        G.dio(g, B(0.07, visina, 0.12), vijenac, wx, wy, s * (d / 2 + 0.03));
      }
    }
  }
  G.dio(g, B(1.5, 2.3, 0.14), 0x5a3a24, 0, 1.15, d / 2 + 0.03);
  G.dio(g, B(1.9, 0.18, 0.3), vijenac, 0, 2.45, d / 2 + 0.08);
  G.box(x, z, w + 0.3, d + 0.3, ry, h + 1.5);
  if (natpis) {
    const t = G.natpis(natpis.tekst, natpis.x, natpis.z, natpis.ry || 0, { w: 3, h: 0.8, bg: '#4a2f3a', color: '#ffe9c0' });
    t.name = 'natpis';
  }
  return g;
}

function gredica(G, x, z, w, d, boje) {
  const g = G.skupina(x, z);
  G.dio(g, B(w, 0.22, d), 0x5a4030, 0, 0.11, 0);
  const n = Math.round(w * d * 5);
  for (let i = 0; i < n; i++) {
    const px = (((i * 0.618) % 1) - 0.5) * (w - 0.3);
    const pz = (((i * 0.383) % 1) - 0.5) * (d - 0.3);
    G.dio(g, new THREE.SphereGeometry(0.12, 7, 5), boje[i % boje.length], px, 0.38 + (i % 3) * 0.05, pz).castShadow = false;
  }
  G.box(x, z, w, d, 0, 0.3, { top: true });
}

export function addKucaBrlic(world) {
  if (!world?.root) return null;
  const G = dogradnja(world, 'kuca-brlic');
  vila(G, -72, 0.6, 0, { w: 15, d: 7, h: 6.4, zid: 0xe8d2a6, vijenac: 0xf8f2e2, krov: 0x9a4a34, natpis: { tekst: ['KUĆA BRLIĆ', 'Ivanin vrt'], x: -63, z: 6.2, ry: 0.15 } });
  // postolje s knjigom
  const p = G.skupina(KN_KNJIGA.x, KN_KNJIGA.z - 1.7);
  G.dio(p, C(0.5, 0.65, 0.9, 8), 0xb8b2a6, 0, 0.45, 0);
  G.krug(KN_KNJIGA.x, KN_KNJIGA.z - 1.7, 0.7, 1.2);
  const knjiga = otvorenaKnjiga((...a) => G.dio(...a), p, 0.75);
  knjiga.position.y = 1.02;
  knjiga.rotation.x = 0.35;
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  aura.position.set(0, 0.06, 1.7);
  aura.userData.razmakIgnore = true;
  aura.visible = false;
  p.add(aura);
  // gredice i klupe
  gredica(G, -72, 9.6, 3.4, 1.4, [0xd8405a, 0xf0a0b8, 0xffffff]);
  gredica(G, -76.5, 18.6, 4, 1.4, [0xf0c83a, 0xe8783a, 0xffffff]);
  gredica(G, -65.4, 16, 3, 1.3, [0x8a6ad0, 0xc8a0e8, 0xffffff]);
  for (const [x, z, ry] of [[-72, 22, Math.PI], [-79.5, 12, Math.PI / 2]]) {
    const k = G.skupina(x, z, ry);
    G.dio(k, B(2, 0.1, 0.55), 0x8a6240, 0, 0.5, 0);
    G.dio(k, B(2, 0.5, 0.08), 0x8a6240, 0, 0.85, -0.25);
    for (const s of [-0.8, 0.8]) G.dio(k, B(0.1, 0.5, 0.45), 0x3a3a3a, s, 0.25, 0);
    G.box(x, z, 2, 0.6, ry, 0.55, { top: true });
  }
  // svjetiljke: upale se u posljednjem dijelu priče
  const svjetla = KN_SVJETILJKE.map((s) => {
    const sx = s.x + (s.x < -72 ? -1.2 : 1.2);
    const g = G.skupina(sx, s.z);
    G.dio(g, C(0.06, 0.09, 2.5, 8), 0x2f3438, 0, 1.25, 0);
    const m = new THREE.MeshLambertMaterial({ color: 0x8a8a80, emissive: 0x000000 });
    m.userData.unique = true;
    G.dio(g, new THREE.SphereGeometry(0.24, 12, 9), m, 0, 2.65, 0);
    G.dio(g, new THREE.ConeGeometry(0.3, 0.22, 8), 0x2f3438, 0, 2.95, 0);
    G.krug(sx, s.z, 0.14, 2.6);
    return m;
  });
  return {
    knjiga,
    aura,
    setSvjetla(n) {
      svjetla.forEach((m, i) => {
        m.color.setHex(i < n ? 0xffe6a0 : 0x8a8a80);
        m.emissive.setHex(i < n ? 0xd09a30 : 0);
      });
    },
  };
}

export function addBrlicevac(world) {
  if (!world?.root) return;
  const G = dogradnja(world, 'brlicevac');
  vila(G, 50, 58, 0, { w: 12, d: 6.4, h: 5.4, zid: 0xf0e4cc, vijenac: 0xffffff, krov: 0x7a4a3a, natpis: { tekst: ['BRLIĆEVAC', 'vrt godišnjih doba'], x: 58, z: 63.4, ry: -0.2 } });
  for (const k of KN_KIPOVI) {
    const g = G.skupina(k.x, k.z + 1.6, Math.PI);
    G.dio(g, B(0.9, 0.9, 0.9), 0xb8b2a6, 0, 0.45, 0);
    const bijela = lam(0xe8e4da);
    G.dio(g, new THREE.ConeGeometry(0.36, 1.2, 12), bijela, 0, 1.5, 0);
    G.dio(g, new THREE.SphereGeometry(0.2, 12, 9), bijela, 0, 2.2, 0);
    G.dio(g, new THREE.TorusGeometry(0.21, 0.06, 7, 16), k.boja, 0, 2.32, 0, Math.PI / 2 - 0.2);
    G.dio(g, new THREE.SphereGeometry(0.16, 9, 7), k.boja, 0, 1.55, 0.34);
    const t = G.natpis(k.natpis, k.x + 1.5, k.z + 1.7, Math.PI, { w: 1.7, h: 0.42, bg: '#5a5248', color: '#ffffff', size: 90 });
    t.scale.y = 0.75;
    G.krug(k.x, k.z + 1.6, 0.6, 2.4);
  }
  gredica(G, 43.5, 67.6, 2.6, 1.2, [0xd8304a, 0xf06a80, 0xffffff]);
  gredica(G, 56.5, 67.6, 2.6, 1.2, [0xf0c83a, 0xffffff, 0xf0a0b8]);
}

export function addSkelaPoloj(world) {
  if (!world?.root) return;
  const G = dogradnja(world, 'skela-poloj');
  const drvo = lam(0x7a5c3c);
  const tamno = lam(0x4f3b28);
  // splav uz obalu
  const s = new THREE.Group();
  s.position.set(80.5, 0.32, 73.6);
  G.root.add(s);
  for (let i = 0; i < 8; i++) G.dio(s, B(6, 0.16, 0.5), i % 2 ? drvo : lam(0x8f8676), 0, 0, -1.85 + i * 0.52);
  for (const z of [-1.4, 1.4]) G.dio(s, C(0.36, 0.36, 6.4), tamno, 0, -0.42, z, 0, 0, Math.PI / 2);
  for (const x of [-2.8, 2.8]) {
    for (const z of [-1.8, 1.8]) G.dio(s, B(0.1, 1, 0.1), tamno, x, 0.5, z);
    G.dio(s, B(0.08, 0.08, 3.7), tamno, x, 0.95, 0);
  }
  G.box(80.5, 73.6, 6, 4.2, 0, 0.42, { top: true, base: 0 });
  G.natpis(['SKELA', 'za Gajnu'], 83.6, 64.6, -0.3, { bg: '#2f4a5a', color: '#ffffff' });
}

/** Bibliobus za Dolinu basni, na livadi istočno od Ivanina vrta. */
export function addBibliobusBrod(world) {
  if (!world?.root) return;
  const G = dogradnja(world, 'bibliobus');
  dodajBibliobus(G, BS_BUS_BROD.x, BS_BUS_BROD.z, Math.PI / 2);
}

/** Dodaje sve nove kutke; vraća dijelove koje questovi mijenjaju. */
export function addKrajevi(worlds) {
  addBrlicevac(worlds.vinogorje);
  addSkelaPoloj(worlds.poloj);
  const kuca = addKucaBrlic(worlds.brod);
  if (worlds.brod) worlds.brod.kucaBrlic = kuca;
  addBibliobusBrod(worlds.brod);
}
