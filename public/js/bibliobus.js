// Tenin bibliobus: knjižnica na kotačima. Stoji u Brodu i u Dolini basni (isti model).
import * as THREE from 'three';
import { lam, textBoard } from './krajevi-alati.js';

const B = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);

/** Dugačak je po osi x (7 × 2,6 m), a otvorena polica s knjigama gleda prema -z ili +z (obje strane). */
export function dodajBibliobus(G, x, z, ry = 0) {
  const g = G.skupina(x, z, ry);
  const crvena = lam(0xc8442e);
  const krem = lam(0xf8ecd0);
  const tamno = lam(0x2a2c30);
  const staklo = new THREE.MeshLambertMaterial({ color: 0x9fd0e0, emissive: 0x1a2a30 });
  const zuta = lam(0xffe48a, 0x8a6a20);
  G.dio(g, B(5.6, 1.35, 2.3), crvena, -0.55, 1.15, 0);
  G.dio(g, B(5.6, 1, 2.3), krem, -0.55, 2.3, 0);
  G.dio(g, B(5.8, 0.16, 2.5), crvena, -0.55, 2.88, 0);
  G.dio(g, B(5.62, 0.1, 2.34), lam(0xf2b838), -0.55, 1.84, 0);
  // prednji dio s motorom i vozačkim staklom
  G.dio(g, B(1.2, 0.95, 2.1), crvena, 2.8, 0.95, 0);
  G.dio(g, B(0.08, 0.85, 1.95), staklo, 2.27, 2.25, 0);
  G.dio(g, B(0.08, 0.5, 1.3), tamno, 3.41, 0.95, 0);
  G.dio(g, B(0.14, 0.16, 2.3), 0xd8d8d8, 3.42, 0.55, 0);
  for (const s of [-1, 1]) {
    G.dio(g, C(0.17, 0.17, 0.08), zuta, 3.42, 1.1, s * 0.82, 0, 0, Math.PI / 2);
    for (const wx of [-2.2, 2.35]) {
      G.dio(g, C(0.48, 0.48, 0.28, 18), tamno, wx, 0.48, s * 1.05, Math.PI / 2);
      G.dio(g, C(0.2, 0.2, 0.3, 12), krem, wx, 0.48, s * 1.06, Math.PI / 2);
    }
    // otvorena polica: dva reda šarenih knjiga pod malom tendom
    G.dio(g, B(2.9, 1.5, 0.05), 0x5a3a24, -1.45, 1.6, s * 1.16);
    const boje = [0xd84a3a, 0x3a7ab8, 0xf0c040, 0x4a9a5a, 0x8a5ab0, 0xe88a3a, 0xf4f0e4];
    for (let red = 0; red < 2; red++) {
      G.dio(g, B(2.9, 0.06, 0.28), 0x8a6240, -1.45, 0.92 + red * 0.7, s * 1.28);
      for (let i = 0; i < 9; i++) {
        const h = 0.4 + ((i * 5 + red * 3) % 4) * 0.045;
        G.dio(g, B(0.2, h, 0.2), boje[(i * 3 + red + (s > 0 ? 2 : 0)) % 7], -2.7 + i * 0.31, 0.95 + red * 0.7 + h / 2, s * 1.28, 0, 0, i % 5 === 4 ? 0.16 : 0).castShadow = false;
      }
    }
    G.dio(g, B(3.1, 0.06, 0.7), lam(0xf2b838), -1.45, 2.5, s * 1.42, s * 0.35);
    G.dio(g, B(1.5, 0.62, 0.05), staklo, 1.1, 2.3, s * 1.16);
    G.dio(g, new THREE.PlaneGeometry(1.9, 0.46), textBoard('BIBLIOBUS', { w: 1.9, h: 0.46, bg: '#c8442e', color: '#fff4d8', size: 90 }), 1.12, 1.4, s * 1.17, 0, s > 0 ? 0 : Math.PI);
  }
  // truba na krovu i velika otvorena knjiga kao znak
  G.dio(g, new THREE.ConeGeometry(0.2, 0.5, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xe0b040, side: THREE.DoubleSide }), 1.9, 3.15, 0.5, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) {
    G.dio(g, B(0.9, 0.06, 1.1), lam(0x3a7ab8), -1.2 + s * 0.42, 3.22, 0, 0, 0, s * 0.35);
    G.dio(g, B(0.84, 0.06, 1), krem, -1.2 + s * 0.42, 3.28, 0, 0, 0, s * 0.35);
  }
  G.box(x, z, 7.1, 2.75, ry, 2.95);
  return g;
}
