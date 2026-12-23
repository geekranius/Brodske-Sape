// Izgled atletskog stadiona, bazena, tornja za skokove i veslačkog jezera. Mjere su u sport-olimp-pravila.js.
import * as THREE from 'three';
import { igraliste, podloga, tribina, reflektor, zastava, BOJE } from './sport-modeli.js';
import { OVAL, DALJ_MJESTO, KOPLJE_MJESTO, BAZEN_MJESTO, TORANJ_MJESTO, VES_MJESTO, TORNJEVI } from './sport-olimp-pravila.js';
import { DALJ, KOPLJE } from './olimp-logika.js';
import { SPORT_VODE, SPORT_Y } from './divljina-krajevi.js';

// sredina bazena i jezera je pod vodom, a sve se mjeri od ravnog tla oko njih
const naTlu = (W) => ({ ...W, gy: () => SPORT_Y });
const lam = (color) => new THREE.MeshLambertMaterial({ color });
const BOJE_CAMACA = [0xff5648, 0x3f8cff, 0xffd23f, 0x4fc45a, 0xb46bff, 0xff9a3a];

export function atletikaSvijet(W) {
  const h = OVAL.ravno / 2;
  const R = OVAL.r + OVAL.staza * OVAL.staza_n;
  igraliste(W, { id: 'sp_atletika', x: OVAL.x, z: OVAL.z }, (A) => {
    podloga(A, 186, R * 2 + 3, (c) => {
      const oval = (r) => {
        c.beginPath();
        c.arc(h, 0, r, -Math.PI / 2, Math.PI / 2);
        c.arc(-h, 0, r, Math.PI / 2, -Math.PI / 2);
        c.closePath();
      };
      c.fillStyle = '#5aa84e';
      c.fillRect(-93, -R - 2, 186, R * 2 + 4);
      c.fillStyle = '#c4553a';
      oval(R);
      c.fill();
      // ravni produžetak za 100 i 110 metara
      c.fillRect(-76, OVAL.r, 76 + h, OVAL.staza * OVAL.staza_n);
      c.fillStyle = '#6dbb58';
      oval(OVAL.r);
      c.fill();
      c.fillStyle = '#62ad50';
      for (let x = -h; x < h; x += 12) c.fillRect(x, -OVAL.r, 6, OVAL.r * 2);
      c.strokeStyle = '#ffffff';
      c.lineWidth = 0.09;
      for (let i = 0; i <= OVAL.staza_n; i++) {
        const r = OVAL.r + i * OVAL.staza;
        oval(r);
        c.stroke();
        c.beginPath();
        c.moveTo(-76, r);
        c.lineTo(-h, r);
        c.stroke();
      }
      c.fillStyle = '#ffffff';
      for (const x of [OVAL.cilj, OVAL.cilj - 100, OVAL.cilj - 110]) c.fillRect(x - 0.1, OVAL.r, 0.2, OVAL.staza * OVAL.staza_n);
      // zaletišta i pijesak za skok u dalj
      const dz = DALJ_MJESTO.z - OVAL.z;
      const dx = DALJ_MJESTO.x - OVAL.x;
      c.fillStyle = '#c4553a';
      c.fillRect(dx - DALJ.zalet - 2, dz - 5.4, DALJ.zalet + 2, 10.8);
      c.fillStyle = '#e8cf94';
      c.fillRect(dx + 1, dz - 5.6, 14, 11.2);
      c.fillStyle = '#ffffff';
      c.fillRect(dx - 0.2, dz - 5.4, 0.2, 10.8);
      for (let i = 0; i <= 6; i++) c.fillRect(dx - DALJ.zalet - 2, dz + (i - 3) * DALJ_MJESTO.razmak - 0.04, DALJ.zalet + 2, 0.08);
      // zaletište za koplje i lukovi svakih deset metara
      const kz = KOPLJE_MJESTO.z - OVAL.z;
      const kx = KOPLJE_MJESTO.x - OVAL.x;
      c.fillStyle = '#c4553a';
      c.fillRect(kx - KOPLJE.zalet, kz - 5.4, KOPLJE.zalet, 10.8);
      c.fillStyle = '#ffffff';
      c.fillRect(kx - 0.2, kz - 5.4, 0.2, 10.8);
      c.lineWidth = 0.14;
      c.font = 'bold 2.4px system-ui, sans-serif';
      for (let d = 20; d <= 90; d += 10) {
        c.beginPath();
        c.moveTo(kx + d, kz - 7);
        c.lineTo(kx + d, kz + 7);
        c.stroke();
        c.fillText(String(d), kx + d + 0.4, kz + 9);
      }
    }, { m: 11, y: 0.04 });
    // ciljna vrata
    const zc = OVAL.r + (OVAL.staza * OVAL.staza_n) / 2;
    for (const s of [-1, 1]) A.valjak(0.12, 0.14, 4.4, BOJE.bijela, OVAL.cilj, 2.2, zc + s * 5.6, 8);
    A.kutija(0.3, 0.9, 11.4, BOJE.crvena, OVAL.cilj, 4.2, zc);
    for (const s of [-1, 1]) A.ploca(['CILJ'], OVAL.cilj + s * 0.17, 4.2, zc, (s * Math.PI) / 2, 5, 0.8, '#b8322a');
    tribina(A, 0, -R - 3.4, 70, Math.PI, { redova: 4, boja: BOJE.crvena });
    for (const [x, z] of [[-70, -50], [70, -50], [-84, 50], [84, 50]]) reflektor(A, x, z, { x: 0, z: 0 }, 12);
    for (let i = 0; i < 5; i++) zastava(A, -34 + i * 17, R + 3.5, [0x3f8cff, 0xffd23f, 0x39434a, 0x4fc45a, 0xff5648][i], 5);
  }, { doseg: 380, r: 95 });
}

export function bazenSvijet(W) {
  const V = SPORT_VODE.find((v) => v.id === 'plivanje');
  igraliste(naTlu(W), { id: 'sp_bazen', x: V.x, z: V.z }, (A) => {
    const voda = V.razina - SPORT_Y;
    rub(A, V.w, V.d);
    // plutajuće pruge i blokovi
    for (let i = 0; i <= 6; i++) {
      const z = (i - 3) * BAZEN_MJESTO.razmak;
      const n = 25;
      for (let j = 0; j < n; j++) A.valjak(0.07, 0.07, V.w / n - 0.12, j < 3 || j > n - 4 ? 0xff5648 : j % 2 ? 0xf6f6f0 : 0x3f8cff, -V.w / 2 + (j + 0.5) * (V.w / n), voda + 0.03, z, 6, [0, 0, Math.PI / 2]);
    }
    for (let i = 0; i < 6; i++) {
      const z = (i - 2.5) * BAZEN_MJESTO.razmak;
      A.kutija(0.9, 0.42, 0.8, 0xf4f4f0, -V.w / 2 - 0.55, 0.21, z);
      A.kutija(0.92, 0.05, 0.82, 0x3f8cff, -V.w / 2 - 0.55, 0.44, z);
      A.ploca([String(i + 1)], -V.w / 2 - 1.02, 0.22, z, -Math.PI / 2, 0.5, 0.34, '#1f4f7a');
    }
    tribina(A, 0, -V.d / 2 - 5, 40, Math.PI, { redova: 3 });
    for (const x of [-27, 27]) reflektor(A, x, -V.d / 2 - 4, { x: 0, z: 0 }, 9);
    A.kutija(7, 1.6, 0.25, BOJE.tamna, 0, 4.6, -V.d / 2 - 10);
    A.ploca(['🏊 OLIMPIJSKI BAZEN'], 0, 4.6, -V.d / 2 - 9.86, 0, 6.6, 1.3, '#1f5f9a');
    for (const x of [-2.6, 2.6]) A.valjak(0.12, 0.15, 3.9, BOJE.siva, x, 1.95, -V.d / 2 - 10, 8);
  }, { doseg: 300, r: 34 });
}
/** Svijetli rub bazena od pločica. */
function rub(A, w, d) {
  for (const s of [-1, 1]) {
    A.kutija(w + 3, 0.12, 1.5, 0xe6eef2, 0, 0.05, s * (d / 2 + 0.75));
    A.kutija(1.5, 0.12, d, 0xe6eef2, s * (w / 2 + 0.75), 0.05, 0);
  }
}

export function skokoviSvijet(W) {
  const V = SPORT_VODE.find((v) => v.id === 'skokovi');
  igraliste(naTlu(W), { id: 'sp_skokovi', x: V.x, z: V.z }, (A) => {
    rub(A, V.w, V.d);
    const voda = V.razina - SPORT_Y;
    for (const [id, boja] of [['daska', 0x3f8cff], ['toranj', 0xff9a3a]]) {
      const T = TORANJ_MJESTO[id];
      const y = voda + TORNJEVI[id].h;
      const tx = T.x - V.x;
      const tz = T.z - V.z;
      const s = Math.sin(T.ry);
      const c = Math.cos(T.ry);
      // k = koliko iza ruba, o = poprijeko
      const na = (k, o) => [tx - s * k + c * o, tz - c * k - s * o];
      const sir = 6 * T.razmak + 0.6;
      const [px, pz] = na(2.6, 0);
      A.kutija(sir, 0.3, 4.4, 0xdfe6ea, px, y - 0.36, pz, T.ry);
      for (let i = 0; i < 6; i++) {
        const [x, z] = na(0.2, (i - 2.5) * T.razmak);
        A.kutija(1.1, 0.1, 2.6, boja, x, y - 0.07, z, T.ry);
      }
      for (const o of [-1, 1]) for (const k of [1.6, 4.2]) {
        const [x, z] = na(k, o * (sir / 2 - 0.6));
        A.valjak(0.22, 0.28, y - 0.4, 0xb9c4cb, x, (y - 0.4) / 2, z, 10);
        A.krug(x, z, 0.3, y);
      }
      // ograda i ljestve
      const [ox, oz] = na(4.7, 0);
      A.kutija(sir, 0.9, 0.08, boja, ox, y + 0.3, oz, T.ry);
      const [lx, lz] = na(5, 0);
      for (const o of [-0.4, 0.4]) A.valjak(0.05, 0.05, y, BOJE.siva, lx + c * o, y / 2, lz - s * o, 6);
      for (let q = 0.4; q < y; q += 0.5) A.kutija(0.8, 0.05, 0.05, BOJE.siva, lx, q, lz, T.ry);
    }
    // stol sa sedam sudaca
    A.kutija(1.2, 0.8, 9, 0x6d4a2c, -V.w / 2 - 3.2, 0.4, 0);
    A.zid(-V.w / 2 - 3.2, 0, 1.2, 9, 0.8);
    for (let i = 0; i < 7; i++) A.ploca([['9,5', '9', '10', '8,5', '9', '9,5', '10'][i]], -V.w / 2 - 2.56, 0.95, (i - 3) * 1.2, Math.PI / 2, 0.7, 0.5, '#23303a');
  }, { doseg: 300, r: 22 });
}

export function veslanjeSvijet(W) {
  const V = SPORT_VODE.find((v) => v.id === 'veslanje');
  igraliste(naTlu(W), { id: 'sp_veslanje', x: VES_MJESTO.cilj, z: V.z }, (A) => {
    const voda = V.razina - SPORT_Y;
    // bove: crvene pred ciljem, dalje žute
    for (let i = 0; i <= 6; i++) for (let d = 0; d <= 240; d += 12) {
      A.kugla(0.24, d <= 48 ? 0xff5648 : 0xffd23f, -d, voda + 0.08, (i - 3) * VES_MJESTO.razmak);
    }
    for (const [d, t] of [[0, 'CILJ'], [120, '120 m'], [240, 'START']]) {
      for (const s of [-1, 1]) A.valjak(0.13, 0.18, 7, BOJE.bijela, -d, voda + 2.4, s * 23.6, 8);
      A.kutija(0.18, 0.9, 47, d ? BOJE.plava : BOJE.crvena, -d, voda + 5.6, 0);
      for (const s of [-1, 1]) A.ploca([t], -d + s * 0.11, voda + 5.6, 0, (s * Math.PI) / 2, 6, 0.8, d ? '#1f4f9a' : '#b8322a');
    }
    // mol i tribina kod cilja, na južnoj obali
    A.kutija(16, 0.18, 5, 0x9a6b3e, -40, -0.02, V.d / 2 + 1.5);
    tribina(A, -8, V.d / 2 + 5, 34, 0, { redova: 3 });
    for (let i = 0; i < 4; i++) zastava(A, -70 - i * 14, V.d / 2 + 5, BOJE_CAMACA[i], 5);
  }, { doseg: 420, r: 150 });
}

/** Mali čamac s dva vesla (userData.vesla). Pas sjedi u sredini. */
export function camacMesh(i = 0) {
  const g = new THREE.Group();
  const trup = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshLambertMaterial({ color: BOJE_CAMACA[i % 6], side: THREE.DoubleSide }));
  trup.scale.set(0.62, 0.5, 2.1);
  trup.position.y = 0.34;
  trup.castShadow = true;
  const pod = new THREE.Mesh(new THREE.CircleGeometry(1, 18), lam(0xb98a55));
  pod.rotation.x = -Math.PI / 2;
  pod.scale.set(0.52, 1.8, 1);
  pod.position.y = 0.06;
  const obrub = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 28), lam(0xf6f6f0));
  obrub.rotation.x = -Math.PI / 2;
  obrub.scale.set(0.62, 2.1, 1);
  obrub.position.y = 0.35;
  g.add(trup, pod, obrub);
  g.userData.vesla = [-1, 1].map((s) => {
    const v = new THREE.Group();
    v.position.set(s * 0.6, 0.42, 0.25);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), lam(0xd9b27a));
    d.rotation.z = Math.PI / 2 + s * 0.14;
    d.position.x = s * 0.85;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.22), lam(BOJE_CAMACA[i % 6]));
    l.position.set(s * 1.95, -0.27, 0);
    v.add(d, l);
    g.add(v);
    return v;
  });
  g.userData.razmakIgnore = true;
  return g;
}
export function kopljeMesh() {
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 6), lam(0xf0e6d0));
  d.rotation.x = Math.PI / 2;
  const v = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.3, 7), lam(0x8f979c));
  v.rotation.x = Math.PI / 2;
  v.position.z = 1.2;
  const o = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 6), lam(0xff5648));
  o.rotation.x = Math.PI / 2;
  g.add(d, v, o);
  return g;
}
