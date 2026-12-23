// Dijelovi od kojih se slažu igrališta Sportskog svijeta: podloga s crtama, tribine, reflektori, stup za prijavu.
// Svaki dobije A = alat({ id, x, z }, W) iz divljina-mjesta.js i lokalne koordinate igrališta.
import * as THREE from 'three';
import { alat } from './divljina-mjesta.js';

export const BOJE = { plava: 0x3f8cff, crvena: 0xff5648, zuta: 0xffd23f, zelena: 0x4fc45a, bijela: 0xf4f4f0, siva: 0x8f979c, tamna: 0x39434a };

/** Igralište: crtaj(A) se zove kad se pas približi, a A.mice(…) se pomiče samo dok se mjesto vidi. */
export function igraliste(W, m, crtaj, { doseg = 380, r = 50, spoji = true } = {}) {
  const giba = [];
  W.mjesto(m.x, m.z, () => {
    const A = alat(m, W);
    crtaj(A);
    for (const [o, fn] of A.giba) giba.push([A.g, o, fn]);
    // reflektori: noću je podloga osvijetljena, pa se igra i u mraku
    for (const o of A.podloge || []) giba.push([A.g, o, () => (o.material.emissiveIntensity = (W.noc?.() || 0) * 0.5)]);
    return A.g;
  }, { doseg, r, spoji });
  W.updaters.push((dt, t) => {
    for (const [g, o, fn] of giba) if (g.visible) fn(o, dt, t);
  });
}

/** Ravna podloga nacrtana na platnu. crtaj(c, m) crta u metrima: (0, 0) je sredina, m = točaka po metru. */
export function podloga(A, w, d, crtaj, { x = 0, z = 0, y = 0.05, m = 16 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = Math.min(2048, Math.round(w * m));
  cv.height = Math.round((cv.width * d) / w);
  const c = cv.getContext('2d');
  const k = cv.width / w;
  c.scale(k, k);
  c.translate(w / 2, d / 2);
  c.lineWidth = 0.12;
  crtaj(c, k);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 }));
  o.rotation.x = -Math.PI / 2;
  o.position.set(x, y, z);
  o.receiveShadow = true;
  o.userData.razmakIgnore = true;
  o.userData.giba = true;
  (A.podloge ||= []).push(o);
  A.g.add(o);
  return o;
}

/** Tribina duga w, okrenuta prema −z (ry je okreće). Navijači su šarene glave. */
export function tribina(A, x, z, w, ry = 0, { redova = 4, boja = BOJE.plava } = {}) {
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const na = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  for (let r = 0; r < redova; r++) {
    const [px, pz] = na(0, r * 1.1);
    A.kutija(w, 0.5 * (r + 1), 1.1, 0xb9bec2, px, 0.25 * (r + 1), pz, ry);
    const [sx, sz] = na(0, r * 1.1 + 0.2);
    A.kutija(w - 0.6, 0.1, 0.5, boja, sx, 0.5 * (r + 1) + 0.05, sz, ry);
    for (let i = 0; i < w / 1.5; i++) {
      const h = Math.abs(Math.sin(i * 12.9898 + r * 78.233 + x)) % 1;
      if (h < 0.42) continue;
      const [gx, gz] = na(-w / 2 + 0.9 + i * 1.5, r * 1.1 + 0.2);
      const b = [0xc98b4f, 0x5b3b24, 0xe8d3b0, 0x33302e, 0xf2efe8][Math.floor(h * 97) % 5];
      A.kugla(0.24, b, gx, 0.5 * (r + 1) + 0.62, gz);
      A.valjak(0.16, 0.26, 0.5, [BOJE.plava, BOJE.crvena, BOJE.zuta][Math.floor(h * 31) % 3], gx, 0.5 * (r + 1) + 0.3, gz, 7);
    }
  }
  const [cx, cz] = na(0, ((redova - 1) * 1.1) / 2);
  A.zid(cx, cz, w, redova * 1.1, 0.5 * redova + 0.6, ry);
}

export function reflektor(A, x, z, prema = { x: 0, z: 0 }, h = 9) {
  const ry = Math.atan2(prema.x - x, prema.z - z);
  A.valjak(0.14, 0.24, h, BOJE.siva, x, h / 2, z, 8);
  A.kutija(2.4, 1.1, 0.3, BOJE.tamna, x, h, z, ry);
  for (const s of [-0.75, 0, 0.75]) A.sjaj(new THREE.CircleGeometry(0.32, 12), 0xfff6d0, 0.95, x + Math.cos(ry) * s + Math.sin(ry) * 0.17, h, z - Math.sin(ry) * s + Math.cos(ry) * 0.17).rotation.y = ry;
  A.krug(x, z, 0.3, h);
}

/** Zastava koja se vijori. */
export function zastava(A, x, z, boja, h = 6) {
  A.valjak(0.07, 0.1, h, BOJE.bijela, x, h / 2, z, 7);
  A.krug(x, z, 0.15, h);
  const f = A.kutija(1.7, 1, 0.05, boja, x + 0.9, h - 0.6, z);
  A.mice(f, (o, dt, t) => {
    o.rotation.y = Math.sin(t * 2 + x) * 0.22;
  });
}

/** Stup za prijavu: ploča s imenom sporta i svijetli krug gdje pas pritisne [E]. Dobije ga svaki sport. */
export function stupPrijave(A, def) {
  for (const s of [-1.2, 1.2]) A.valjak(0.09, 0.11, 2.6, 0x6d4a2c, s, 1.3, -1.3, 7);
  A.kutija(3, 1, 0.12, 0x2f5d34, 0, 2.2, -1.3);
  for (const ry of [0, Math.PI]) A.ploca([`${def.icon} ${def.name}`], 0, 2.2, -1.3 + Math.cos(ry) * 0.07, ry, 2.8, 0.8, '#2f5d34');
  for (const s of [-1.2, 1.2]) A.krug(s, -1.3, 0.14, 2.6);
  const k = A.sjaj(new THREE.RingGeometry(1.1, 1.45, 32), 0x9cff7a, 0.75, 0, 0.09, 0);
  k.rotation.x = -Math.PI / 2;
  A.mice(k, (o, dt, t) => {
    o.material.opacity = 0.5 + 0.28 * Math.sin(t * 3);
  });
}
