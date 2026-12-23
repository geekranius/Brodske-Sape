// Trg sporta: ulazna vrata, ploča sa svim sportovima, vječna vatra, putokazi i zastave.
import * as THREE from 'three';
import { PROSTOR, PROSTORI } from './divljina-krajevi.js';
import { BOJE, igraliste, podloga, zastava } from './sport-modeli.js';
import { PLOCA } from './sport-popis.js';

const T = PROSTOR.trg;
export function trgSporta(W) {
  igraliste(W, { id: 'sp_trg', x: T.x, z: T.z }, (A) => {
    podloga(A, 64, 56, (c) => {
      c.fillStyle = '#d8cdb8';
      c.fillRect(-32, -28, 64, 56);
      c.strokeStyle = 'rgba(120,100,70,.28)';
      c.lineWidth = 0.08;
      for (let i = -32; i <= 32; i += 2) c.strokeRect(i, -28, 2, 56);
      for (let i = -28; i <= 28; i += 2) c.strokeRect(-32, i, 64, 2);
      // velika šapa: svaki prst u boji jedne ekipe
      const krug = (x, z, rx, rz, boja, kut = 0) => {
        c.fillStyle = `#${boja.toString(16).padStart(6, '0')}`;
        c.beginPath();
        c.ellipse(6 + x, 3 + z, rx, rz, kut, 0, 7);
        c.fill();
      };
      krug(0, 0, 9.5, 9.5, BOJE.bijela);
      krug(0, 2.6, 4, 3.2, 0x2f5d34);
      krug(-5, -0.8, 1.5, 2.1, BOJE.plava, -0.5);
      krug(-1.9, -4, 1.5, 2.2, BOJE.zuta, -0.15);
      krug(1.9, -4, 1.5, 2.2, BOJE.zelena, 0.15);
      krug(5, -0.8, 1.5, 2.1, BOJE.crvena, 0.5);
    }, { m: 14 });
    // vrata prema Divljini
    for (const z of [-7, 7]) {
      A.kutija(2, 8, 2, 0xe9dcc0, -36, 4, z);
      A.kutija(2.5, 0.5, 2.5, BOJE.zuta, -36, 8.2, z);
      A.zid(-36, z, 2, 2, 8.4);
      zastava(A, -36, z * 1.7, z < 0 ? BOJE.plava : BOJE.crvena, 8);
    }
    A.kutija(1.2, 2.6, 16, 0x2f5d34, -36, 9.6, 0);
    A.ploca(['🏅 SPORTSKI SVIJET 🏅'], -36.62, 9.6, 0, -Math.PI / 2, 15, 2.2, '#2f5d34');
    A.ploca(['🐾 DIVLJINA 🐾'], -35.38, 9.6, 0, Math.PI / 2, 15, 2.2, '#4a3a24');
    // ploča svih sportova
    const [px, pz] = [PLOCA.x - T.x, PLOCA.z - T.z];
    for (const s of [-2.4, 2.4]) A.valjak(0.12, 0.15, 3.6, 0x6d4a2c, px + s, 1.8, pz - 1.6, 8);
    A.kutija(5.4, 2.4, 0.16, 0x2f5d34, px, 2.4, pz - 1.6);
    A.ploca(['PLOČA SPORTOVA', 'Odaberi sport, ekipu i protivnika'], px, 2.4, pz - 1.5, 0, 5.1, 2.1, '#2f5d34');
    A.zid(px, pz - 1.6, 5.4, 0.3, 3.6);
    // vječna vatra na postolju
    A.valjak(2.4, 2.8, 0.7, 0xe9dcc0, 18, 0.35, -14, 20);
    A.valjak(0.5, 0.9, 3, 0xe9dcc0, 18, 2.2, -14, 12);
    A.valjak(1.3, 0.5, 0.9, 0xc9a040, 18, 4.1, -14, 14);
    A.krug(18, -14, 2.7, 4.5);
    for (const [r, h, b] of [[0.8, 2, 0xff8a2a], [0.45, 1.3, 0xffe27a]]) {
      const p = A.sjaj(new THREE.ConeGeometry(r, h, 9), b, 0.85, 18, 4.5 + h / 2, -14);
      A.mice(p, (o, dt, t) => o.scale.set(1 + Math.sin(t * 9 + r * 9) * 0.1, 1 + Math.sin(t * 7 + r * 5) * 0.16, 1));
    }
    // pobjedničko postolje
    [[0, 1.1, BOJE.zuta, '1'], [-2.1, 0.75, 0xc9d0d6, '2'], [2.1, 0.5, 0xcd8b4f, '3']].forEach(([x, h, b, n]) => {
      A.kutija(2, h, 2, b, 18 + x, h / 2, 14);
      A.ploca([n], 18 + x, h / 2, 12.98, Math.PI, 0.8, Math.min(0.6, h - 0.1), '#3a2a14');
      A.zid(18 + x, 14, 2, 2, h, 0, { top: true });
    });
    // putokazi: kamo je koji sport
    const imena = PROSTORI.filter((p) => p.name && p.id !== 'trg');
    [[-6, 14], [30, 3]].forEach(([x, z], s) => {
      A.valjak(0.13, 0.17, 5.4, 0x6d4a2c, x, 2.7, z, 8);
      A.krug(x, z, 0.25, 5.4);
      imena.filter((_, i) => i % 2 === s).forEach((p, i) => {
        const ry = Math.atan2(p.x - T.x - x, p.z - T.z - z) - Math.PI / 2;
        const y = 5.1 - i * 0.68;
        const [dx, dz] = [Math.cos(ry) * 1.3, -Math.sin(ry) * 1.3];
        A.kutija(2.9, 0.52, 0.09, 0xa9794a, x + dx, y, z + dz, ry);
        for (const o of [0, Math.PI]) A.ploca([o ? `◀ ${p.icon} ${p.name}` : `${p.icon} ${p.name} ▶`], x + dx + Math.sin(ry + o) * 0.055, y, z + dz + Math.cos(ry + o) * 0.055, ry + o, 2.8, 0.46, '#6d4a2c');
      });
    });
    for (let i = 0; i < 6; i++) zastava(A, -25 + i * 10, -25, [BOJE.plava, BOJE.crvena, BOJE.zuta, BOJE.zelena, BOJE.bijela, 0xb06ae0][i], 7);
    for (const [x, z] of [[-20, 18], [-12, 22], [4, 22], [-20, -18]]) {
      A.kutija(2.6, 0.14, 0.8, 0xa9794a, x, 0.6, z);
      for (const s of [-1, 1]) A.kutija(0.16, 0.6, 0.7, BOJE.tamna, x + s, 0.3, z);
      A.zid(x, z, 2.6, 0.8, 0.67, 0, { top: true });
    }
  }, { r: 50 });
}
