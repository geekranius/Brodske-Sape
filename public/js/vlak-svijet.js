// Pruga u Divljini: šine i pragovi, drveni vijadukti, postaje, putokazi na skretnicama i mostovi
// za pse. Sve se gradi po komadima kad se pas približi (world.mjesto), svaki komad je jedna mreža.
import * as THREE from 'three';
import { boxCollider, circleCollider } from './physics.js';
import { textBoard } from './papuk.js';
import { DIONICE, POSTAJA, CVOR_KRAKOVI, izlazi, najblizaPruga, natpisIzlaza, prugaUdaljenost, tockaNa } from './vlak-pruga.js';
import { KRAJ } from './divljina-krajevi.js';
import { MOSTOVI, MOST_SIRINA, tockeMosta } from './mostovi.js';

const BOJA = { sljunak: 0x8d8478, prag: 0x5b412b, sina: 0xaeb4ba, greda: 0x6e4c2f, daska: 0x9a7048, daska2: 0x8a6340, stup: 0x59402a, kamen: 0xb7b0a2, rub: 0xf2d25a, uze: 0xd8c08a };
const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
mat.userData.unique = true;
const boje = new Map();
const rgb = (h) => {
  if (!boje.has(h)) boje.set(h, new THREE.Color(h));
  return boje.get(h);
};

const STRANE = [
  [[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]]],
  [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]],
  [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]],
  [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]],
];
/** Slaže kutije u jednu mrežu s bojama. ry = kao rotation.y, rx = nagib uzduž (z os). */
class Slagalica {
  constructor(x0, z0) {
    Object.assign(this, { x0, z0, pos: [], nor: [], col: [], idx: [] });
  }

  kutija(w, h, l, boja, x, y, z, ry = 0, rx = 0) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const okr = (a, b, d) => {
      const y1 = b * cx - d * sx;
      const z1 = b * sx + d * cx;
      return [a * c + z1 * s, y1, -a * s + z1 * c];
    };
    const k = rgb(boja);
    for (const [n, v] of STRANE) {
      const o = this.pos.length / 3;
      const N = okr(...n);
      for (const p of v) {
        const q = okr((p[0] * w) / 2, (p[1] * h) / 2, (p[2] * l) / 2);
        this.pos.push(x - this.x0 + q[0], y + q[1], z - this.z0 + q[2]);
        this.nor.push(...N);
        this.col.push(k.r, k.g, k.b);
      }
      this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }

  mreza(ime) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    // normale i boje u bajtovima: pruga je duga 12 km, pa je to upola manje memorije na mobitelu
    g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nor, (v) => Math.round(v * 127)), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(this.col, (v) => Math.round(v * 255)), 3, true));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, mat);
    m.position.set(this.x0, 0, this.z0);
    m.name = ime;
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.oslobodi = true; // izvan vidika ne zauzima memoriju grafike (divljina-svijet.js)
    m.userData.razmakIgnore = true; // dug komad pruge: razmak provjerava tests/vlak.test.mjs
    return m;
  }
}
const kutOd = (sx, sz) => Math.atan2(sx, sz); // z os kutije uzduž pruge

export const PERON = { duljina: 20, sirina: 3.4 };

export function dodajPrugu({ mjesto, stalniSudar, gy }) {
  // ---------------------------------------------------------------- pruga po komadima
  const KOM = 56;
  const p = {};
  const sudarKutija = (x, z, w, l, ry, vrh, dno, opts = {}) => stalniSudar(Object.assign(boxCollider(x, z, w, l, ry, vrh, opts), { base: dno, under: dno }));
  // na upornjaku tlo padne prije početka vijadukta, pa daske počnu čim ispod šina ostane rupa
  const naDaskama = (t) => t.most || [-1.2, 0, 1.2].some((u) => gy(t.x + t.sx * u, t.z + t.sz * u) < t.y + (t.nagib || 0) * u - 0.5);
  for (const D of DIONICE) {
    const kom = Math.max(1, Math.round(D.L / KOM));
    // po vijaduktu se može hodati
    for (let s = 0; s < D.L; s += 2) {
      tockaNa(D, Math.min(D.L, s + 1), p);
      if (naDaskama(p)) sudarKutija(p.x, p.z, 2.8, 2.3, kutOd(p.sx, p.sz), p.y - 0.22, p.y - 0.75, { top: true, kind: 'most' });
    }
    for (let k = 0; k < kom; k++) {
      const od = (k / kom) * D.L;
      const dok = ((k + 1) / kom) * D.L;
      tockaNa(D, (od + dok) / 2, p);
      mjesto(p.x, p.z, () => komadPruge(D, od, dok), { doseg: 205, r: (dok - od) / 2 });
    }
  }
  function komadPruge(D, od, dok) {
    tockaNa(D, (od + dok) / 2, p);
    const S = new Slagalica(p.x, p.z);
    const dy = (D.i % 4) * 0.006; // kolosijeci koji se na skretnici preklapaju ne trepere
    const n = Math.max(1, Math.round((dok - od) / 1.6));
    const kor = (dok - od) / n;
    for (let i = 0; i < n; i++) {
      tockaNa(D, od + (i + 0.5) * kor, p);
      const ry = kutOd(p.sx, p.sz);
      const rx = -Math.atan(p.nagib || 0);
      const l = kor + 0.06;
      const bok = (o) => [p.x + p.sz * o, p.z - p.sx * o];
      if (!naDaskama(p)) S.kutija(2.7, 0.3, l, BOJA.sljunak, p.x, p.y - 0.39 + dy, p.z, ry, rx);
      else {
        S.kutija(2.8, 0.12, l, i % 2 ? BOJA.daska : BOJA.daska2, p.x, p.y - 0.24 + dy, p.z, ry, rx);
        for (const o of [-1.05, 1.05]) S.kutija(0.24, 0.42, l, BOJA.greda, ...ubaci(bok(o), p.y - 0.5), ry, rx);
      }
      for (const q of [-0.25, 0.25]) S.kutija(1.9, 0.12, 0.3, BOJA.prag, p.x + p.sx * q * kor, p.y - 0.16 + dy + (p.nagib || 0) * q * kor, p.z + p.sz * q * kor, ry, rx);
      for (const o of [-0.62, 0.62]) S.kutija(0.1, 0.13, l, BOJA.sina, ...ubaci(bok(o), p.y - 0.065 + dy), ry, rx);
    }
    // nogari vijadukta
    for (let s = Math.ceil(od / 6) * 6; s < dok; s += 6) {
      tockaNa(D, s, p);
      if (!naDaskama(p)) continue;
      const ry = kutOd(p.sx, p.sz);
      for (const o of [-1.1, 1.1]) {
        const x = p.x + p.sz * o;
        const z = p.z - p.sx * o;
        const dno = gy(x, z) - 0.4;
        const h = p.y - 0.6 - dno;
        if (h > 0.4) S.kutija(0.26, h, 0.26, BOJA.stup, x, dno + h / 2, z, ry);
      }
      const h = p.y - 0.6 - gy(p.x, p.z);
      if (h < 1.6) continue;
      S.kutija(2.6, 0.2, 0.2, BOJA.greda, p.x, p.y - 0.85, p.z, ry);
      for (let y = 4; y < h; y += 4) S.kutija(2.6, 0.18, 0.18, BOJA.greda, p.x, p.y - 0.6 - y, p.z, ry);
    }
    // odbojnik na slijepom kraju odmorišta
    if (D.vrsta === 'odmoriste' && od === 0) {
      tockaNa(D, 0.4, p);
      const ry = kutOd(p.sx, p.sz);
      S.kutija(2.2, 0.3, 0.3, 0xc8342c, p.x, p.y + 0.75, p.z, ry);
      for (const o of [-0.7, 0.7]) S.kutija(0.22, 1.1, 0.3, BOJA.greda, p.x + p.sz * o, p.y + 0.3, p.z - p.sx * o, ry);
    }
    return S.mreza('pruga');
  }

  // ---------------------------------------------------------------- postaje
  const postaje = [];
  for (const P of Object.values(POSTAJA)) {
    const M = P.mjestoPerona;
    const ry = kutOd(M.sx, M.sz);
    // peron prati nagib pruge: ploče od dva metra, svaka na visini šina pokraj sebe
    const visina = (uzduz) => (najblizaPruga(M.x + M.sx * uzduz, M.z + M.sz * uzduz)?.y ?? M.y) - 0.02;
    const vrh = visina(0);
    const ploce = [];
    for (let u = -9; u < 10; u += 2) ploce.push([u, 2, visina(u)]);
    // stube na krajevima kad je peron visoko iznad tla
    for (const o of [-1, 1]) {
      let y = visina(o * 9) - 0.28;
      for (let n = 0; n < 9; n++) {
        const u = o * (10.3 + n * 0.6);
        const [x, z] = [M.x + M.sx * u, M.z + M.sz * u];
        if (y - gy(x, z) < 0.05 || gy(x, z) < 0.1) break;
        ploce.push([u, 0.6, y]);
        y -= 0.28;
      }
    }
    const na = (bok, uzduz) => [M.x + M.sx * uzduz + M.sz * bok, M.z + M.sz * uzduz - M.sx * bok];
    for (const [u, l, y] of ploce) sudarKutija(...na(0, u), PERON.sirina, l + 0.04, ry, y, y - 0.7, { top: true, kind: 'peron' });
    // nadstrešnica je na jednom kraju, ploča s imenom na drugom, zvono u sredini
    const stupovi = [[-1.3, -8.5], [1.3, -8.5], [-1.3, -4], [1.3, -4]];
    const vKraj = visina(8.6);
    const vKrov = visina(-6.25);
    for (const [b, u] of stupovi) stup(...na(b, u), 0.12, vKrov + 2.6, visina(u));
    stup(...na(0, 8.6), 0.14, vKraj + 2.4, vKraj);
    stup(...na(0, 2.4), 0.14, vrh + 1.9, vrh);
    const [zx, zz] = na(0, 2.4);
    postaje.push({ id: P.id, x: M.x, z: M.z, y: vrh, zvono: { x: zx, z: zz } });
    mjesto(M.x, M.z, () => {
      const S = new Slagalica(M.x, M.z);
      const krov = new THREE.Color(KRAJ[P.kraj]?.color || '#c8553d').getHex();
      const K = (w, h, l, boja, b, y, u, rz = 0) => {
        const [x, z] = na(b, u);
        S.kutija(w, h, l, boja, x, y, z, ry, rz);
      };
      for (const [u, l, y] of ploce) {
        K(PERON.sirina, 0.5, l + 0.01, BOJA.kamen, 0, y - 0.25, u);
        for (const b of [-1.55, 1.55]) K(0.18, 0.03, l, BOJA.rub, b, y + 0.01, u);
      }
      for (const [b, u] of stupovi) K(0.16, 3.1, 0.16, BOJA.greda, b, vKrov + 1.15, u);
      K(3.3, 0.14, 6.2, krov, 0, vKrov + 2.78, -6.25);
      K(2.3, 0.14, 5.6, krov, 0, vKrov + 2.92, -6.25);
      K(1.2, 0.14, 5, krov, 0, vKrov + 3.06, -6.25);
      K(0.5, 0.1, 3.2, BOJA.daska, 0, vKrov + 0.42, -6.25);
      for (const u of [-7.5, -5]) K(0.4, 0.4, 0.14, BOJA.greda, 0, vKrov + 0.2, u);
      K(0.14, 2.5, 0.14, BOJA.greda, 0, vKraj + 1.25, 8.6);
      K(0.14, 1.9, 0.14, BOJA.greda, 0, vrh + 0.95, 2.4);
      K(0.1, 0.1, 0.7, BOJA.greda, 0, vrh + 1.86, 2.6);
      // na vodi i strmini peron stoji na nogarima
      for (const u of [-9.5, -5, 0, 5, 9.5]) for (const b of [-1.4, 1.4]) {
        const [x, z] = na(b, u);
        const h = visina(u) - 0.4 - gy(x, z);
        if (h > 0.3) S.kutija(0.24, h + 0.4, 0.24, BOJA.stup, x, visina(u) - 0.4 - (h + 0.4) / 2, z, ry);
      }
      const g = new THREE.Group();
      g.name = `postaja_${P.id}`;
      g.add(S.mreza('peron'));
      const zvono = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.19, 0.26, 10), new THREE.MeshLambertMaterial({ color: 0xf0b832, emissive: 0x4a3000 }));
      zvono.position.set(...ubaci(na(0, 2.85), vrh + 1.66));
      zvono.name = 'zvono';
      g.add(zvono);
      const plo = svijetli(textBoard([`${P.icon} ${P.ime.toUpperCase()}`, KRAJ[P.kraj]?.name || 'Livadski dol'], { w: 3, h: 0.95, bg: '#24506e' }));
      for (const o of [-1, 1]) {
        const t = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.95), plo);
        const [x, z] = na(0, 8.6 + o * 0.09);
        t.position.set(x, vKraj + 2.1, z);
        t.rotation.y = ry + (o > 0 ? 0 : Math.PI);
        t.userData.razmakIgnore = true;
        g.add(t);
      }
      return g;
    }, { doseg: 190, r: 11 });
  }
  function stup(x, z, r, vrh, dno) {
    stalniSudar(Object.assign(circleCollider(x, z, r, vrh, { kind: 'stup' }), { base: dno, under: dno - 0.6 }));
  }

  // ---------------------------------------------------------------- putokazi pred skretnicama
  const STRELICA = { L: '⬅', R: '⬆', D: '➡' };
  const putokazi = [];
  for (const { d, kraj } of CVOR_KRAKOVI) {
    const D = DIONICE[d];
    const iz = izlazi(d, kraj ? 1 : -1);
    if (iz.length < 2) continue;
    for (const m of [13, 17, 9, 22]) {
      const s = kraj ? D.L - m : m;
      if (s < 0 || s > D.L) continue;
      tockaNa(D, s, p);
      const sm = kraj ? 1 : -1; // smjer vožnje prema skretnici
      const fx = p.sx * sm;
      const fz = p.sz * sm;
      const strana = [3.5, -3.5].find((o) => prugaUdaljenost(p.x - fz * o, p.z + fx * o) > 3.3);
      if (!strana) continue;
      const x = p.x - fz * strana;
      const z = p.z + fx * strana;
      const dno = p.most ? p.y - 0.8 : gy(x, z);
      const red = iz.slice().sort((a, b) => 'LRD'.indexOf(a.strana) - 'LRD'.indexOf(b.strana)).map((o) => {
        const n = natpisIzlaza(o);
        return `${STRELICA[o.strana]} ${n.icon} ${n.ime}`;
      });
      const y = p.y;
      const most = p.most;
      const os = [p.x, p.z];
      putokazi.push({ x, z, red });
      stup(x, z, 0.15, y + 3.4, dno);
      mjesto(x, z, () => {
        const ry = Math.atan2(-fx, -fz);
        const S = new Slagalica(x, z);
        S.kutija(0.18, y + 3.1 - dno, 0.18, BOJA.greda, x, (y + 3.1 + dno) / 2, z, ry);
        if (most) S.kutija(4, 0.2, 0.24, BOJA.greda, (x + os[0]) / 2, y - 0.7, (z + os[1]) / 2, ry);
        const h = 0.66 * red.length;
        S.kutija(3.5, h + 0.16, 0.1, 0x3a2a1a, x - fx * 0.13, y + 2.1 + h / 2, z - fz * 0.13, ry);
        const g = new THREE.Group();
        g.name = 'putokaz_vlak';
        g.add(S.mreza('putokaz'));
        const t = new THREE.Mesh(new THREE.PlaneGeometry(3.4, h), svijetli(textBoard(red, { w: 3.4, h, bg: '#1f5a34' })));
        t.position.set(x - fx * 0.2, y + 2.1 + h / 2, z - fz * 0.2);
        t.rotation.y = ry;
        t.userData.razmakIgnore = true;
        g.add(t);
        return g;
      }, { doseg: 130, r: 3 });
      break;
    }
  }

  // ---------------------------------------------------------------- mostovi za pse
  for (const M of MOSTOVI) {
    const t = tockeMosta(M, gy);
    const pol = MOST_SIRINA / 2;
    const ograda = (o) => prugaUdaljenost(o.x, o.z) > 3.4;
    for (let i = 0; i < t.length - 1; i++) {
      const a = t[i];
      const b = t[i + 1];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      const ry = kutOd((b.x - a.x) / l, (b.z - a.z) / l);
      const x = (a.x + b.x) / 2;
      const z = (a.z + b.z) / 2;
      const y = (a.y + b.y) / 2;
      sudarKutija(x, z, MOST_SIRINA, l + 0.3, ry, y, y - 0.55, { top: true, kind: 'most' });
      if (i === 0 || i === t.length - 2 || !ograda(a) || !ograda(b)) continue;
      for (const o of [-1, 1]) {
        const c = boxCollider(x + Math.cos(ry) * o * pol, z - Math.sin(ry) * o * pol, 0.12, l + 0.1, ry, y + 0.75, { kind: 'ograda' });
        stalniSudar(Object.assign(c, { base: y, under: y - 0.4 }));
      }
    }
    const KORAKA = 24; // dug most se crta po dijelovima
    for (let od = 0; od < t.length - 1; od += KORAKA) {
      const dio = t.slice(od, od + KORAKA + 1);
      const s = dio[Math.floor(dio.length / 2)];
      mjesto(s.x, s.z, () => {
        const S = new Slagalica(s.x, s.z);
        for (let i = 0; i < dio.length - 1; i++) {
          const a = dio[i];
          const b = dio[i + 1];
          const l = Math.hypot(b.x - a.x, b.z - a.z);
          const ry = kutOd((b.x - a.x) / l, (b.z - a.z) / l);
          const rx = -Math.atan2(b.y - a.y, l);
          for (let k = 0; k < 4; k++) {
            const u = (k + 0.5) / 4;
            S.kutija(MOST_SIRINA, 0.1, l / 4 - 0.05, (od + i * 4 + k) % 3 ? BOJA.daska : BOJA.daska2, a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - 0.05, a.z + (b.z - a.z) * u, ry, rx);
          }
          const nm = [Math.cos(ry), -Math.sin(ry)];
          const prvi = od + i;
          const saOgradom = prvi > 0 && prvi < t.length - 2 && ograda(a) && ograda(b);
          for (const o of [-1, 1]) {
            const [ox, oz] = [nm[0] * o * (pol - 0.05), nm[1] * o * (pol - 0.05)];
            const mx = (a.x + b.x) / 2 + ox;
            const mz = (a.z + b.z) / 2 + oz;
            const my = (a.y + b.y) / 2;
            S.kutija(0.16, 0.24, l + 0.05, BOJA.greda, mx - nm[0] * o * 0.2, my - 0.2, mz - nm[1] * o * 0.2, ry, rx);
            if (saOgradom) {
              S.kutija(0.09, 0.09, l + 0.05, BOJA.uze, mx, my + 0.74, mz, ry, rx);
              S.kutija(0.06, 0.06, l + 0.05, BOJA.uze, mx, my + 0.4, mz, ry, rx);
            }
            if (prvi > 0 && prvi % 2 === 1) {
              const dno = gy(a.x + ox, a.z + oz) - 0.3;
              const vrh = saOgradom ? a.y + 0.9 : a.y - 0.1;
              S.kutija(0.2, vrh - dno, 0.2, BOJA.stup, a.x + ox, (vrh + dno) / 2, a.z + oz, ry);
              if (saOgradom && prvi % 8 === 1) S.kutija(0.3, 0.3, 0.3, 0xffd98a, a.x + ox, a.y + 1.05, a.z + oz, ry);
            }
          }
        }
        return S.mreza('most');
      }, { doseg: 230, r: KORAKA });
    }
  }
  return { postaje, putokazi };
}
/** Ploča koja se čita i noću. */
function svijetli(m) {
  m.emissive.set(0xffffff);
  m.emissiveMap = m.map;
  m.emissiveIntensity = 0.45;
  return m;
}
function ubaci([x, z], y) {
  return [x, y, z];
}
