// Ruho tamnica: podnožja, vijenci, stupovi, okviri prolaza, sjaj baklji, prašina u zraku i ono
// što visi sa zidova. Samo izgled: ništa ovdje nema sudar, a sve stoji unutar 0,45 m od zida,
// kamo pas ionako ne može. Cijela tamnica dobije najviše sedam crteža, bez pravih svjetala.
import * as THREE from 'three';
import { spojiObojeno } from './prizori.js';

const sum = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const nijansa = (boja, k) => new THREE.Color(boja).multiplyScalar(k);
const KUTIJA = new THREE.BoxGeometry(1, 1, 1);

// ------------------------------------------------------------------ kamen, drvo i led uz zid
function podnozjaIVijenci(d, { W, H, dionice, poprecni, stil }) {
  // blokovi različite duljine: rub ne izgleda kao jedna duga letva
  const red = (od, do_, dodaj, s) => {
    let a = od;
    for (let i = 0; a < do_ - 0.05; i++) {
      const b = Math.min(do_, a + 1.1 + sum(i, s) * 0.9);
      dodaj((a + b) / 2, b - a - 0.05, 0.86 + sum(i, s + 5) * 0.26);
      a = b;
    }
  };
  for (const { z1, z2, y } of dionice) for (const s of [-1, 1]) {
    red(z1, z2, (c, l, k) => d.push([KUTIJA, nijansa(stil.rub, k), s * (W - 0.06), y + 0.24, c, 0, 0, 0, [0.36, 0.48 + k * 0.08, l]]), s * 3 + z1);
    red(z1, z2, (c, l, k) => d.push([KUTIJA, nijansa(stil.rub, k), s * (W - 0.08), y + H - 0.2, c, 0, 0, 0, [0.44, 0.36, l]]), s * 7 + z1);
  }
  for (const { z, y, gx = 0, hw } of poprecni) for (const [x1, x2] of [[-W, gx - hw - 0.75], [gx + hw + 0.75, W]]) {
    if (x2 - x1 < 0.4) continue;
    red(x1, x2, (c, l, k) => d.push([KUTIJA, nijansa(stil.rub, k), c, y + 0.23, z, 0, 0, 0, [l, 0.46 + k * 0.08, 1.28]]), z);
    red(x1, x2, (c, l, k) => d.push([KUTIJA, nijansa(stil.rub, k), c, y + H - 0.2, z, 0, 0, 0, [l, 0.34, 1.34]]), z + 9);
  }
}

// klesani okvir prolaza: naizmjence dugi i kratki kameni, na vrhu zaglavni kamen
function okvir(d, { z, y, gx = 0, hw }, stil) {
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const w = i % 2 ? 0.55 : 0.85;
    d.push([KUTIJA, nijansa(stil.rub, 0.92 + sum(i, z + s) * 0.24), gx + s * (hw - 0.04 + w / 2), y + 0.3 + i * 0.6, z, 0, 0, 0, [w, 0.56, 1.4]]);
  }
  d.push([new THREE.CylinderGeometry(0.5, 0.38, 0.8, 4, 1).rotateY(Math.PI / 4), nijansa(stil.zlato ?? stil.rub, 1.1), gx, y + 4.64, z, 0, 0, 0, [1, 1, 1.75]]);
}

const STUP = {
  // četvrtasti kameni stup s krakom svoda
  kamen(d, s, W, z, y, H, stil) {
    d.push([KUTIJA, nijansa(stil.rub, 0.9), s * (W - 0.12), y + 0.35, z, 0, 0, 0, [0.62, 0.7, 1.3]]);
    for (let i = 0; i < 5; i++) d.push([KUTIJA, nijansa(stil.rub, 0.9 + sum(i, z) * 0.25), s * (W - 0.05), y + 1.18 + i * 0.94, z, 0, 0, 0, [0.5, 0.9, 0.9]]);
    d.push([KUTIJA, nijansa(stil.zlato ?? stil.rub, 1.05), s * (W - 0.12), y + 5.5, z, 0, 0, 0, [0.64, 0.24, 1.2]]);
    for (let i = 0; i < 3; i++) d.push([KUTIJA, nijansa(stil.rub, 0.95 + i * 0.05), s * (W - 0.2 - i * 0.42), y + 5.82 + i * 0.32, z, 0, 0, s * (0.75 - i * 0.2), [0.62, 0.42, 0.72]]);
  },
  // okrugli stup s kanelurama i kapitelom
  okrugli(d, s, W, z, y, H, stil) {
    const x = s * (W - 0.12);
    d.push([KUTIJA, nijansa(stil.stupBoja ?? stil.rub, 0.85), x, y + 0.2, z, 0, 0, 0, [1.1, 0.4, 1.3]]);
    d.push([new THREE.CylinderGeometry(0.52, 0.58, 0.28, 12), nijansa(stil.stupBoja ?? stil.rub, 1.05), x, y + 0.54, z]);
    d.push([new THREE.CylinderGeometry(0.38, 0.46, H - 1.9, 9), stil.stupBoja ?? stil.rub, x, y + 0.6 + (H - 1.9) / 2, z]);
    d.push([new THREE.CylinderGeometry(0.62, 0.38, 0.5, 9), nijansa(stil.zlato ?? stil.stupBoja ?? stil.rub, 1.05), x, y + H - 1.06, z]);
    d.push([KUTIJA, nijansa(stil.stupBoja ?? stil.rub, 0.95), x, y + H - 0.68, z, 0, 0, 0, [1.2, 0.28, 1.4]]);
  },
  // drvena podgrada: stup, kosnik i željezna traka
  drvo(d, s, W, z, y, H, stil) {
    const b = stil.drvo ?? 0x6b4a2a;
    d.push([KUTIJA, b, s * (W - 0.1), y + H / 2, z, 0, 0, 0, [0.46, H, 0.46]]);
    d.push([KUTIJA, nijansa(b, 1.15), s * (W - 0.75), y + 5.9, z, 0, 0, s * 0.8, [1.9, 0.26, 0.3]]);
    for (const h of [1.1, 4.7]) d.push([KUTIJA, 0x3a3836, s * (W - 0.1), y + h, z, 0, 0, 0, [0.52, 0.16, 0.52]]);
  },
  // ledeni ili kameni stup koji se u sredini suzi, kao stalaktit spojen sa stalagmitom
  siga(d, s, W, z, y, H, stil) {
    const x = s * (W + 0.02);
    d.push([new THREE.CylinderGeometry(0.2, 0.75, H / 2, 7), stil.rub, x, y + H / 4, z]);
    d.push([new THREE.CylinderGeometry(0.8, 0.2, H / 2, 7), nijansa(stil.rub, 1.12), x, y + H * 0.75, z]);
    for (const q of [-0.8, 0.75]) d.push([new THREE.ConeGeometry(0.28, 1.2 + sum(z, q) * 0.9, 6), nijansa(stil.rub, 1.05), x, y + 0.6, z + q]);
  },
};

// ------------------------------------------------------------------ što visi s vrha zida
function visiGeo(vrsta, boja) {
  const d = [];
  if (vrsta === 'lijana') {
    d.push([new THREE.CylinderGeometry(0.025, 0.02, 2.4, 4), nijansa(boja, 0.6), 0, -1.2, 0]);
    for (let i = 0; i < 13; i++) d.push([new THREE.OctahedronGeometry(0.17), nijansa(boja, 0.75 + sum(i, 3) * 0.5), Math.sin(i * 2.4) * 0.12, -0.1 - i * 0.18, Math.cos(i * 2.4) * 0.14, 0.5, i * 2.4, 0.3, [0.9, 0.35, 1.25]]);
  } else if (vrsta === 'led') {
    for (let i = 0; i < 5; i++) d.push([new THREE.ConeGeometry(0.13 - i * 0.012, 0.8 + sum(i, 9) * 1.3, 6).rotateX(Math.PI), nijansa(boja, 0.92 + sum(i, 2) * 0.2), 0, -0.4 - sum(i, 9) * 0.65, (i - 2) * 0.24]);
  } else if (vrsta === 'korijen') {
    for (let i = 0; i < 4; i++) d.push([new THREE.ConeGeometry(0.09, 1.3 + sum(i, 4) * 1.4, 5).rotateX(Math.PI), nijansa(boja, 0.8 + sum(i, 6) * 0.4), 0, -0.65 - sum(i, 4) * 0.7, (i - 1.5) * 0.28, (i - 1.5) * 0.12, 0, 0.1]);
  } else {
    // lanac s malom svjetiljkom
    for (let i = 0; i < 6; i++) d.push([new THREE.TorusGeometry(0.07, 0.02, 4, 7), 0x4c4a48, 0, -0.1 - i * 0.13, 0, 0, (i % 2) * Math.PI / 2, 0]);
    d.push([new THREE.CylinderGeometry(0.05, 0.17, 0.14, 6), 0x3a3836, 0, -0.92, 0]);
    d.push([new THREE.CylinderGeometry(0.12, 0.12, 0.26, 6), boja, 0, -1.12, 0]);
    d.push([new THREE.CylinderGeometry(0.15, 0.15, 0.05, 6), 0x3a3836, 0, -1.28, 0]);
  }
  return spojiObojeno(d);
}

// ------------------------------------------------------------------ sjaj i sjena
/** Četverokuti u jednoj mreži: [središte, polovica širine u smjeru a, polovica visine u smjeru b, boja]. */
function ploce(popis) {
  const poz = [];
  const uv = [];
  const boje = [];
  for (const { c, a, b, boje: q } of popis) {
    const t = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [u, v] = t[i];
      poz.push(c[0] + a[0] * u + b[0] * v, c[1] + a[1] * u + b[1] * v, c[2] + a[2] * u + b[2] * v);
      uv.push((u + 1) / 2, (v + 1) / 2);
      boje.push(...q[i]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(boje, 4));
  return g;
}

let mrlja = null;
function mekaMrlja() {
  if (mrlja) return mrlja;
  const S = 64;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  for (const [k, a] of [[0, 1], [0.25, 0.62], [0.55, 0.2], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  mrlja = new THREE.CanvasTexture(c);
  return mrlja;
}

/**
 * Odjeni tamnicu.
 *  W: udaljenost lica bočnog zida od sredine, H: visina zida
 *  dionice: [{ z1, z2, y }] bočni zidovi po visini poda (z1 < z2)
 *  poprecni: [{ z, y, gx, hw }] zidovi s prolazom
 *  baklje: [[x, y, z]]
 *  stil: { rub, zlato, stup: 'kamen'|'okrugli'|'drvo'|'siga'|null, stupBoja, visi, visiBoja, sjaj, prasina }
 */
export function odjeniTamnicu({ root, updaters, W, H, dionice, poprecni, baklje, stil }) {
  const dodaj = (m) => {
    m.userData.razmakIgnore = true;
    m.name = 'ruho';
    root.add(m);
    return m;
  };
  // 1. kamen uz zidove
  const d = [];
  podnozjaIVijenci(d, { W, H, dionice, poprecni, stil });
  for (const p of poprecni) okvir(d, p, stil);
  const stupovi = [];
  if (STUP[stil.stup]) for (let i = 0; i + 1 < baklje.length; i++) {
    // između dvije baklje na istoj strani, ali ne u poprečnom zidu
    const [x, y, z] = baklje[i];
    const sljedeca = baklje.slice(i + 1).find((b) => Math.sign(b[0]) === Math.sign(x));
    if (!sljedeca || sljedeca[1] !== y) continue;
    const sz = (z + sljedeca[2]) / 2;
    if (poprecni.some((p) => Math.abs(p.z - sz) < 1.4)) continue;
    stupovi.push([Math.sign(x), sz, y]);
    STUP[stil.stup](d, Math.sign(x), W, sz, y, H, stil);
  }
  const kamen = dodaj(new THREE.Mesh(spojiObojeno(d), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: stil.zar ?? 0 })));
  kamen.receiveShadow = true;

  // 2. mekana sjena u kutu poda i zida: dvorana odmah ima dubinu
  const tama = [0, 0, 0, 0.5];
  const nista = [0, 0, 0, 0];
  const sjene = [];
  for (const { z1, z2, y } of dionice) for (const s of [-1, 1]) {
    const c = (z1 + z2) / 2;
    const l = (z2 - z1) / 2;
    // smjer a×b gleda prema sobi
    const uz = s > 0 ? [[0, 0, -l], [0, 1.1, 0]] : [[0, 0, l], [0, 1.1, 0]];
    sjene.push({ c: [s * (W - 0.012), y + 1.4, c], a: uz[0], b: uz[1], boje: [tama, tama, nista, nista] });
    sjene.push({ c: [s * (W - 1.1), y + 0.03, c], a: [0, 0, s > 0 ? -l : l], b: [-s * 1.1, 0, 0], boje: [tama, tama, nista, nista] });
    sjene.push({ c: [s * (W - 0.014), y + H - 1.3, c], a: uz[0], b: [0, 1.3, 0], boje: [nista, nista, tama, tama] });
  }
  for (const { z, y, gx = 0, hw } of poprecni) for (const [x1, x2] of [[-W, gx - hw], [gx + hw, W]]) for (const s of [-1, 1]) {
    const c = (x1 + x2) / 2;
    const l = ((x2 - x1) / 2) * s;
    sjene.push({ c: [c, y + 0.035, z + s * 1.5], a: [l, 0, 0], b: [0, 0, s], boje: [tama, tama, nista, nista] });
    sjene.push({ c: [c, y + 1.4, z + s * 0.512], a: [l, 0, 0], b: [0, 1.1, 0], boje: [tama, tama, nista, nista] });
  }
  const sj = dodaj(new THREE.Mesh(ploce(sjene), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  sj.renderOrder = 1;

  // 3. sjaj baklji na zidu i podu
  const boja = new THREE.Color(stil.sjaj);
  const q = (k) => Array(4).fill([boja.r, boja.g, boja.b, k]);
  const sjaji = [];
  for (const [x, y, z] of baklje) {
    const s = Math.sign(x);
    sjaji.push({ c: [s * (W - 0.03), y + 3.1, z], a: [0, 0, -s * 3.4], b: [0, 3.2, 0], boje: q(0.75) });
    sjaji.push({ c: [s * (W - 2.2), y + 0.05, z], a: [0, 0, -s * 3], b: [-s * 2.4, 0, 0], boje: q(0.4) });
  }
  const sjajMat = new THREE.MeshBasicMaterial({ map: mekaMrlja(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  dodaj(new THREE.Mesh(ploce(sjaji), sjajMat)).renderOrder = 2;

  // 4. lijane, korijenje, ledene sige ili lanci sa svjetiljkama
  if (stil.visi) {
    const korak = stil.visi === 'lanac' ? 9 : 2.6;
    const mjesta = [];
    for (const { z1, z2, y } of dionice) for (let z = z1 + 1.2, i = 0; z < z2 - 1; z += korak, i++) for (const s of [-1, 1]) {
      const k = sum(i + z1, s + 4);
      if (stil.visi !== 'lanac' && k < 0.35) continue;
      mjesta.push([s * (W - (stil.visi === 'lanac' ? 1.1 : 0.3)), y + H - 0.35, z + k, s, 0.7 + k * 0.6]);
    }
    const im = dodaj(new THREE.InstancedMesh(visiGeo(stil.visi, stil.visiBoja), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: stil.visiSjaj ?? 0 }), mjesta.length));
    const o = new THREE.Object3D();
    mjesta.forEach(([x, y, z, s, v], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, s > 0 ? Math.PI : 0, 0);
      o.scale.set(1, stil.visi === 'lanac' ? 1 : v, 1);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
  }

  // 5. prašina ili iskre koje polako lebde
  const zMin = Math.min(...dionice.map((q2) => q2.z1));
  const zMax = Math.max(...dionice.map((q2) => q2.z2));
  const N = Math.round((zMax - zMin) * 2);
  const slojevi = [0, 1].map((sl) => {
    const t = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const z = zMin + sum(i, sl + 2) * (zMax - zMin);
      const y = dionice.find((q2) => z >= q2.z1 && z <= q2.z2)?.y ?? 0;
      t.set([(sum(i, sl + 1) - 0.5) * 2 * (W - 1), y + 0.6 + sum(i, sl + 3) * (H - 2), z], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(t, 3));
    const p = dodaj(new THREE.Points(g, new THREE.PointsMaterial({ map: mekaMrlja(), color: stil.prasina, size: stil.zrno ?? 0.09, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })));
    p.renderOrder = 3;
    return p;
  });
  updaters.push((dt, t) => {
    sjajMat.opacity = 0.86 + Math.sin(t * 7) * 0.06 + Math.sin(t * 17.3) * 0.04;
    slojevi.forEach((p, i) => {
      p.position.set(Math.sin(t * 0.21 + i * 2) * 0.7, Math.sin(t * 0.33 + i * 3) * 0.35, Math.cos(t * 0.17 + i) * 0.7);
      p.material.opacity = 0.5 + Math.sin(t * 0.9 + i * 2.6) * 0.3;
    });
  });
  return { stupovi: stupovi.length };
}
