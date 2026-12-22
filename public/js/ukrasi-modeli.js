// Ukrasi na psu (kape, krila, mašne…). Samo izgled: ništa ovdje ne mijenja statse.
// Ukras sjeda na iste točke kao oprema iz updateDogEquipment. Kapa iz ukrasa zamijeni izgled kape
// iz opreme, a ukras za vrat izgled ogrlice; oprema i dalje vrijedi.
import * as THREE from 'three';
import { updateDogEquipment } from './models.js';
import { DUGA, slikaLeptir, slikaMarama } from './ukrasi-slike.js';

const G = new Map();
const geo = (key, make) => {
  if (!G.has(key)) G.set(key, make());
  return G.get(key);
};
const M = new Map();
function mat(color, extra = {}) {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!M.has(key)) M.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return M.get(key);
}
const matSlika = (key, tex, extra) => {
  if (!M.has(key)) M.set(key, new THREE.MeshLambertMaterial({ map: tex(), side: THREE.DoubleSide, ...extra }));
  return M.get(key);
};
const kugla = (r) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 12, 9));
const stozac = (r, h, s = 14) => geo(`k${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s));
const valjak = (a, b, h, s = 16) => geo(`v${a}|${b}|${h}|${s}`, () => new THREE.CylinderGeometry(a, b, h, s));
const obruc = (R, r, luk = Math.PI * 2) => geo(`t${R}|${r}|${luk}`, () => new THREE.TorusGeometry(R, r, 8, 24, luk));
const kutija = (x, y, z) => geo(`b${x}|${y}|${z}`, () => new THREE.BoxGeometry(x, y, z));

function dodaj(g, geometrija, materijal, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometrija, materijal);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = true;
  g.add(m);
  return m;
}
const t0 = () => performance.now() / 1000;

const plocha = (key, tocke) => geo(key, () => {
  const sh = new THREE.Shape();
  tocke.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  return new THREE.ShapeGeometry(sh);
});

// obruč oko vrata: nagnut je naprijed da leži preko guste dlake na prsima, a ne kroz nju
const VRAT = { R: 0.258, y: 0.79, z: 0.365, nagib: -0.95 };
const okoVrata = (g, r, m) => dodaj(g, obruc(VRAT.R, r), m, 0, VRAT.y, VRAT.z, VRAT.nagib);

// dva krila koja mašu; krilo(strana) vraća model krila s korijenom u ishodištu, prema +x
function krila(g, krilo, { brzina = 3, mah = 0.35, dizanje = 0.55 } = {}) {
  for (const s of [-1, 1]) {
    const zglob = new THREE.Group();
    zglob.position.set(s * 0.09, 0.86, 0.06);
    const k = krilo();
    k.scale.x *= s;
    zglob.add(k);
    g.add(zglob);
    let prvi = null;
    k.traverse((o) => {
      if (o.isMesh) prvi ||= o;
    });
    zglob.rotation.z = s * dizanje;
    if (prvi) prvi.onBeforeRender = () => {
      zglob.rotation.z = s * (dizanje + Math.sin(t0() * brzina) * mah);
    };
  }
}
function masna(g, m, x, y, z, k = 1) {
  const b = new THREE.Group();
  for (const s of [-1, 1]) {
    const p = dodaj(b, stozac(0.075, 0.13, 10), m, s * 0.07, 0, 0, 0, 0, s * (Math.PI / 2));
    p.scale.z = 0.55;
  }
  dodaj(b, kugla(0.035), m);
  b.position.set(x, y, z);
  b.scale.setScalar(k);
  g.add(b);
  return b;
}

// zavrnuti obod gusarskog šešira: najviši je u sredini, a prema stranama se spušta
function gusarObod(R, dolje, gore) {
  const o = new THREE.CylinderGeometry(R, R, 1, 22, 1, true, -1.35, 2.7);
  const a = o.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const k = Math.max(0, a.getZ(i) / R) ** 1.4;
    const vrh = -0.1 + (gore + 0.1) * k;
    a.setY(i, a.getY(i) > 0 ? vrh : Math.max(-0.12, vrh - (gore - dolje)));
  }
  o.computeVertexNormals();
  return o;
}

const GRADI = {
  // ------------------------------------------------------------ glava
  g_kapica(g) {
    const k = dodaj(g, stozac(0.13, 0.3), mat(0x4fb0ff), 0, 0.36, 0);
    for (const [y, r] of [[-0.08, 0.108], [0.02, 0.064]]) dodaj(k, obruc(r, 0.014), mat(0xffe14d), 0, y, 0, Math.PI / 2);
    dodaj(k, kugla(0.045), mat(0xff5f8a), 0, 0.16, 0);
  },
  g_bozic(g) {
    const c = mat(0xd02f2f);
    const b = mat(0xffffff);
    dodaj(g, obruc(0.165, 0.045), b, 0, 0.2, 0, Math.PI / 2);
    dodaj(g, stozac(0.165, 0.26), c, 0, 0.33, 0, 0, 0, -0.12);
    dodaj(g, stozac(0.075, 0.2, 10), c, 0.12, 0.4, 0, 0, 0, -2.0);
    dodaj(g, kugla(0.055), b, 0.215, 0.35, 0);
  },
  g_cvijece(g) {
    dodaj(g, obruc(0.18, 0.018), mat(0x5a9a3f), 0, 0.2, 0, Math.PI / 2);
    const boje = [0xffffff, 0xff8fb1, 0xffe14d, 0xb48cff];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const x = Math.cos(a) * 0.18;
      const z = Math.sin(a) * 0.18;
      const c = dodaj(g, kugla(0.045), mat(boje[i % 4]), x, 0.215, z);
      c.scale.y = 0.6;
      dodaj(g, kugla(0.018), mat(i % 4 === 2 ? 0xc9742b : 0xffc13d), x * 1.12, 0.24, z * 1.12);
    }
  },
  g_gusar(g) {
    const c = mat(0x232028);
    const o = dodaj(g, valjak(0.3, 0.3, 0.03, 20), c, 0, 0.2, 0);
    o.scale.z = 0.72;
    dodaj(g, kugla(0.2), c, 0, 0.23, 0).scale.y = 0.95;
    // prednji i stražnji zavrnuti obod
    for (const s of [-1, 1]) {
      const p = dodaj(g, geo('gusarObod', () => gusarObod(0.3, -0.12, 0.17)), mat(0x232028, { side: THREE.DoubleSide }), 0, 0.31, -s * 0.11, 0, s > 0 ? 0 : Math.PI, 0);
      p.scale.z = 0.95;
      dodaj(p, geo('gusarRub', () => gusarObod(0.303, 0.145, 0.17)), mat(0xe3b84a, { side: THREE.DoubleSide }));
    }
    const lub = mat(0xf7f3e8);
    dodaj(g, kugla(0.042), lub, 0, 0.3, 0.195).scale.z = 0.5;
    for (const s of [-1, 1]) {
      dodaj(g, kutija(0.14, 0.016, 0.012), lub, 0, 0.27, 0.195, 0, 0, s * 0.6);
      dodaj(g, kugla(0.011), c, s * 0.015, 0.305, 0.217);
    }
  },
  g_rogovi(g) {
    const r = mat(0x8a6038);
    for (const s of [-1, 1]) {
      const rog = new THREE.Group();
      dodaj(rog, valjak(0.018, 0.026, 0.26, 8), r, 0, 0.13, 0);
      dodaj(rog, valjak(0.012, 0.018, 0.15, 8), r, 0.055, 0.16, 0, 0, 0, -0.9);
      dodaj(rog, valjak(0.012, 0.018, 0.13, 8), r, -0.04, 0.22, 0, 0, 0, 0.7);
      dodaj(rog, valjak(0.01, 0.014, 0.12, 8), r, 0.03, 0.3, 0, 0, 0, -0.45);
      rog.position.set(s * 0.09, 0.15, 0.0);
      rog.rotation.z = -s * 0.42;
      rog.scale.x = s;
      g.add(rog);
    }
    dodaj(g, obruc(0.16, 0.014), mat(0xc4302a), 0, 0.17, 0, Math.PI / 2);
  },
  g_carobnjak(g) {
    const p = mat(0x34408f);
    dodaj(g, valjak(0.31, 0.32, 0.025, 22), p, 0, 0.2, 0);
    dodaj(g, valjak(0.07, 0.18, 0.26, 18), p, 0, 0.33, 0);
    dodaj(g, kugla(0.071), p, 0, 0.46, 0);
    dodaj(g, stozac(0.07, 0.24, 14), p, 0.05, 0.565, 0, 0, 0, -0.45);
    dodaj(g, obruc(0.176, 0.022), mat(0xe3b84a), 0, 0.225, 0, Math.PI / 2);
    const zv = mat(0xffe14d, { emissive: 0x8a6a00 });
    for (const [a, y, r] of [[0.2, 0.31, 0.135], [1.5, 0.37, 0.105], [2.8, 0.3, 0.14], [4.2, 0.36, 0.11], [5.3, 0.44, 0.07]]) {
      dodaj(g, geo('okt', () => new THREE.OctahedronGeometry(0.026)), zv, Math.sin(a) * r, y, Math.cos(a) * r);
    }
  },
  g_jednorog(g) {
    const rog = dodaj(g, stozac(0.045, 0.34, 12), mat(0xfff2e0, { emissive: 0x4a3a50 }), 0, 0.33, 0.1, 0.38);
    for (let i = 0; i < 4; i++) dodaj(rog, obruc(0.04 - i * 0.0085, 0.007), mat(0xe8b94a), 0, -0.11 + i * 0.075, 0, Math.PI / 2, 0.25);
    DUGA.forEach((b, i) => {
      const u = i / (DUGA.length - 1);
      const p = dodaj(g, kugla(0.075), mat(new THREE.Color(b).getHex()), (i % 2 ? 0.02 : -0.02), 0.2 - u * u * 0.26, 0.02 - u * 0.22);
      p.scale.set(0.55, 1, 0.9);
    });
  },
  g_kruna(g) {
    const zlato = mat(0xf2c14e, { emissive: 0x4a3200 });
    dodaj(g, geo('krunaObruc', () => new THREE.CylinderGeometry(0.175, 0.165, 0.07, 22, 1, true)), mat(0xf2c14e, { emissive: 0x4a3200, side: THREE.DoubleSide }), 0, 0.22, 0);
    const boje = [0x8fe8ff, 0xcfa0ff, 0xff9fd0];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const k = dodaj(g, geo('kristal', () => new THREE.OctahedronGeometry(0.045)), mat(boje[i % 3], { emissive: boje[i % 3], emissiveIntensity: 0.45 }), Math.sin(a) * 0.172, i % 3 ? 0.29 : 0.325, Math.cos(a) * 0.172);
      k.scale.set(0.62, i % 3 ? 1.3 : 2, 0.62);
    }
    dodaj(g, obruc(0.17, 0.013), zlato, 0, 0.19, 0, Math.PI / 2);
  },

  // ------------------------------------------------------------ vrat (tijelo psa)
  v_marama(g) {
    const m = matSlika('marama', slikaMarama);
    okoVrata(g, 0.045, m);
    dodaj(g, geo('maramaTrokut', () => {
      const t = new THREE.BufferGeometry();
      const A = [[-0.21, 0.09, -0.12], [0, 0, 0.03], [0.21, 0.09, -0.12], [0, -0.27, -0.03]];
      t.setAttribute('position', new THREE.Float32BufferAttribute(A.flat(), 3));
      t.setAttribute('uv', new THREE.Float32BufferAttribute(A.flatMap(([x, y]) => [0.5 + x * 2.2, 0.75 + y * 2.2]), 2));
      t.setIndex([0, 3, 1, 1, 3, 2]);
      t.computeVertexNormals();
      return t;
    }), m, 0, 0.64, 0.61);
  },
  v_masna(g) {
    okoVrata(g, 0.028, mat(0x2b2440));
    masna(g, mat(0x6a3fd0), 0, 0.63, 0.61, 1.3);
  },
  v_sal(g) {
    const a = mat(0xd9452b);
    const b = mat(0xf7efe2);
    okoVrata(g, 0.056, a);
    for (let i = 0; i < 9; i++) dodaj(g, geo('salPruga', () => new THREE.TorusGeometry(VRAT.R, 0.058, 8, 5, 0.3)), b, 0, VRAT.y, VRAT.z, VRAT.nagib, 0, (i / 9) * Math.PI * 2);
    for (let i = 0; i < 5; i++) dodaj(g, kutija(0.11, 0.065, 0.035), i % 2 ? b : a, 0.11, 0.6 - i * 0.062, 0.615 - i * 0.012, 0.18, 0, 0.06);
  },
  v_licitar(g) {
    okoVrata(g, 0.022, mat(0xf7efe2));
    const h = geo('licitar', () => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.11);
      s.bezierCurveTo(-0.2, 0.02, -0.1, 0.16, 0, 0.055);
      s.bezierCurveTo(0.1, 0.16, 0.2, 0.02, 0, -0.11);
      return new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 });
    });
    const srce = dodaj(g, h, mat(0xd21f2f), 0, 0.53, 0.59, 0.08);
    const b = mat(0xffffff);
    for (const [x, y] of [[0, -0.075], [-0.045, -0.04], [0.045, -0.04], [-0.085, 0.005], [0.085, 0.005], [-0.085, 0.055], [0.085, 0.055], [-0.045, 0.08], [0.045, 0.08], [0, 0.04]]) dodaj(srce, kugla(0.011), b, x, y, 0.036);
    dodaj(srce, kugla(0.022), mat(0xffe14d), 0, -0.005, 0.034);
  },

  // ------------------------------------------------------------ leđa
  l_ruksak(g) {
    const a = mat(0x3f8f5f);
    const b = mat(0x8a5a32);
    dodaj(g, kutija(0.3, 0.2, 0.32), a, 0, 0.96, -0.08);
    dodaj(g, kutija(0.32, 0.06, 0.34), mat(0x2f6f48), 0, 1.06, -0.08);
    dodaj(g, kutija(0.2, 0.12, 0.07), mat(0x56a876), 0, 0.93, -0.27);
    dodaj(g, valjak(0.06, 0.06, 0.36, 12), mat(0xe0a53a), 0, 1.13, -0.08, 0, 0, Math.PI / 2);
    for (const z of [0.05, -0.2]) dodaj(g, obruc(0.265, 0.018), b, 0, 0.67, z);
  },
  l_plast(g) {
    okoVrata(g, 0.024, mat(0xf2c14e));
    const gp = geo('plast', () => {
      const p = new THREE.PlaneGeometry(0.5, 0.92, 8, 10);
      const a = p.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i);
        const u = 0.5 - a.getY(i) / 0.92; // 0 kod vrata, 1 na kraju
        const w = x * (0.86 + u * 0.5);
        a.setXYZ(i, w, 1.0 - w * w * 2.2 - u * u * 0.05 + Math.sin(u * 8 + x * 5) * 0.035 * u, 0.12 - u * 0.9);
      }
      p.computeVertexNormals();
      return p;
    });
    const zglob = new THREE.Group();
    zglob.position.set(0, 1.0, 0.12);
    const p = dodaj(zglob, gp, mat(0xd02f3f, { side: THREE.DoubleSide }), 0, -1.0, -0.12);
    g.add(zglob);
    p.onBeforeRender = () => {
      zglob.rotation.x = 0.09 + Math.sin(t0() * 3.2) * 0.05;
      zglob.rotation.z = Math.sin(t0() * 2.1) * 0.035;
    };
  },
  l_andjeo(g) {
    const b = mat(0xffffff, { emissive: 0x3a3a48 });
    krila(g, () => {
      const k = new THREE.Group();
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) {
        const l = 0.44 - r * 0.1 - i * 0.03;
        const p = dodaj(k, kugla(0.5), b, 0.1 + i * 0.1, 0.03 + i * 0.03, -0.02 - r * 0.018, 0, 0, -1.15 + i * 0.23);
        p.scale.set(0.12, l, 0.035);
        p.position.x += Math.sin(1.15 - i * 0.23) * -l * 0.02;
        p.position.y -= l * 0.28;
      }
      const rub = dodaj(k, kugla(0.5), b, 0.3, 0.09, 0, 0, 0, 0.28);
      rub.scale.set(0.68, 0.1, 0.09);
      k.rotation.y = 0.35;
      return k;
    }, { brzina: 2.2, mah: 0.22, dizanje: 0.5 });
  },
  l_leptir(g) {
    const m = matSlika('leptir', slikaLeptir, { transparent: true, alphaTest: 0.4, emissive: 0x3a2048 });
    krila(g, () => {
      const k = new THREE.Group();
      const p = dodaj(k, geo('leptir', () => {
        const q = new THREE.PlaneGeometry(0.86, 0.86);
        q.translate(0.43 - 0.034, 0.43 - 0.36, 0);
        return q;
      }), m);
      p.rotation.y = 0.45;
      return k;
    }, { brzina: 5, mah: 0.42, dizanje: 0.35 });
  },
  l_zmaj(g) {
    const koza = mat(0x7a1f3a, { side: THREE.DoubleSide });
    const kost = mat(0x2f1a28);
    krila(g, () => {
      const k = new THREE.Group();
      dodaj(k, plocha('zmajOpna', [[0, 0], [0.34, 0.3], [0.86, 0.22], [0.74, 0.02], [0.72, -0.14], [0.54, -0.1], [0.42, -0.26], [0.27, -0.12], [0.08, -0.22]]), koza);
      const crta = (x1, y1, x2, y2, r) => {
        const d = Math.hypot(x2 - x1, y2 - y1);
        const v = dodaj(k, valjak(r * 0.6, r, 1, 8), kost, (x1 + x2) / 2, (y1 + y2) / 2, 0, 0, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
        v.scale.y = d;
      };
      crta(0, 0, 0.34, 0.3, 0.03);
      crta(0.34, 0.3, 0.86, 0.22, 0.022);
      crta(0.34, 0.3, 0.72, -0.14, 0.016);
      crta(0.34, 0.3, 0.42, -0.26, 0.016);
      dodaj(k, stozac(0.024, 0.12, 8), mat(0xf3e3c3), 0.35, 0.37, 0);
      k.rotation.y = 0.4;
      return k;
    }, { brzina: 2.4, mah: 0.3, dizanje: 0.42 });
  },

  // ------------------------------------------------------------ rep (prvi dio repa, prema -z)
  r_masna(g) {
    masna(g, mat(0xff5f9a), 0, 0.075, -0.12, 1.15);
  },
  r_prsten(g) {
    const p = dodaj(g, obruc(0.105, 0.016), new THREE.MeshBasicMaterial({ color: 0x7df0ff }), 0, 0, -0.14);
    p.castShadow = false;
    p.onBeforeRender = () => {
      p.material.color.setHSL((t0() * 0.12) % 1, 0.9, 0.7);
      p.position.z = -0.14 + Math.sin(t0() * 2.6) * 0.035;
    };
  },
};

const NA = { glava: 'head', vrat: 'body', leda: 'body', rep: 'rep' };

/** Skini stare i stavi nove ukrase. nosi = { utor: id } */
export function staviUkrase(root, nosi = {}) {
  const p = root.userData.parts;
  if (!p) return;
  for (const g of root.userData.ukrasi || []) g.removeFromParent();
  root.userData.ukrasi = [];
  root.userData.trag = nosi.trag || '';
  for (const [utor, id] of Object.entries(nosi)) {
    const gradi = Object.hasOwn(GRADI, id) ? GRADI[id] : null;
    if (!gradi || !NA[utor]) continue;
    const g = new THREE.Group();
    g.name = `ukras_${id}`;
    gradi(g);
    const kamo = NA[utor] === 'head' ? p.head : NA[utor] === 'rep' ? p.tail.children[0] || p.tail : p.body;
    kamo.add(g);
    root.userData.ukrasi.push(g);
  }
  // ogrlica s kojom je pas nacrtan viri kroz maramu i šal
  const vrat = !!nosi.vrat;
  if (p.collar) p.collar.visible = !vrat;
  if (p.tag) p.tag.visible = !vrat;
}

/** Oprema i ukrasi zajedno: ukras za glavu i vrat prekrije izgled opreme na tom mjestu. */
export function obuciPsa(root, equipped = {}, nosi = {}) {
  const e = { ...equipped };
  if (nosi.glava) delete e.hat;
  if (nosi.vrat) {
    delete e.collar;
    delete e.charm;
  }
  updateDogEquipment(root, e);
  staviUkrase(root, nosi);
}
