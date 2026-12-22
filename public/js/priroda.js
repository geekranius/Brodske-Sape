// Krošnje, četinari i tlo: jedan prolaz kroz gotov svijet zamijeni jednostavne
// zelene kugle i stošce lisnatim krošnjama, a tlu doda prirodne razlike u boji.
// Položaji, veličine i sudari ostaju isti, pa radi i za svjetove koji se tek dodaju.
import * as THREE from 'three';
import { SUM_GLSL, dodajKameru } from './izgled.js';

export const VJETAR = { value: 0 };

function slucaj(sjeme) {
  let a = sjeme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ lišće
let listTex = null;
function tekstura() {
  if (listTex) return listTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const r = slucaj(77);
  // grozd listova: tamniji straga, svjetliji naprijed; boja je siva jer je daje materijal
  for (let sloj = 0; sloj < 3; sloj++) {
    const n = 46 - sloj * 6;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * S * (0.4 - sloj * 0.035);
      const px = S / 2 + Math.cos(a) * d;
      const py = S / 2 + Math.sin(a) * d;
      const v = Math.floor(150 + sloj * 38 + r() * 28);
      x.save();
      x.translate(px, py);
      x.rotate(a + (r() - 0.5) * 1.6);
      const L = 15 + r() * 9;
      const W = L * 0.52;
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.beginPath();
      x.moveTo(-L, 0);
      x.quadraticCurveTo(-L * 0.2, -W, L, 0);
      x.quadraticCurveTo(-L * 0.2, W, -L, 0);
      x.fill();
      x.strokeStyle = 'rgba(90,90,90,0.35)';
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(-L * 0.8, 0);
      x.lineTo(L * 0.8, 0);
      x.stroke();
      x.restore();
    }
  }
  // prozirni rubovi dobiju boju lišća, inače se u daljini vidi tamni obrub
  const slika = x.getImageData(0, 0, S, S);
  if (slika?.data?.length === S * S * 4) {
    const p = slika.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) p[i] = p[i + 1] = p[i + 2] = 178;
    listTex = new THREE.DataTexture(new Uint8Array(p.buffer.slice(0)), S, S, THREE.RGBAFormat);
    listTex.generateMipmaps = true;
    listTex.minFilter = THREE.LinearMipmapLinearFilter;
    listTex.magFilter = THREE.LinearFilter;
    listTex.anisotropy = 4;
    listTex.needsUpdate = true;
  } else listTex = new THREE.CanvasTexture(c);
  listTex.colorSpace = THREE.SRGBColorSpace;
  return listTex;
}

// Krošnja polumjera 1: tamna jezgra + kartice s lišćem okrenute prema van.
// Normale idu iz središta, pa se cijela krošnja sjenča kao jedan oblak.
const krosnje = new Map();
export function krosnjaGeo(sjeme = 1, kartica = 46, detalj = 1) {
  const kljuc = `${sjeme}|${kartica}|${detalj}`;
  if (krosnje.has(kljuc)) return krosnje.get(kljuc);
  const r = slucaj(sjeme * 971 + 5);
  const pos = [];
  const nor = [];
  const col = [];
  const uv = [];
  const idx = [];
  const n = new THREE.Vector3();
  const svj = (y, van) => (0.6 + 0.24 * (y + 1) * 0.9) * (0.78 + 0.22 * van);
  const jezgra = new THREE.IcosahedronGeometry(detalj ? 0.78 : 0.88, detalj);
  const jp = jezgra.attributes.position;
  for (let i = 0; i < jp.count; i++) {
    n.fromBufferAttribute(jp, i);
    const k = 1 + 0.1 * Math.sin(n.x * 5 + sjeme) * Math.cos(n.z * 4 + n.y * 3);
    pos.push(n.x * k, n.y * k, n.z * k);
    n.normalize();
    nor.push(n.x, n.y, n.z);
    const v = svj(n.y, 0) * 0.74;
    col.push(v, v, v);
    uv.push(0.5 + n.x * 0.1, 0.5 + n.y * 0.1); // sredina teksture je puna
    idx.push(i);
  }
  const U = new THREE.Vector3();
  const V = new THREE.Vector3();
  const o = new THREE.Vector3();
  for (let i = 0; i < kartica; i++) {
    // Fibonaccijeva kugla s malo slučajnosti: ravnomjerno, ali ne pravilno
    const y = 1 - ((i + 0.5) / kartica) * 2;
    const a = i * 2.399963 + r() * 0.7;
    const q = Math.sqrt(1 - y * y);
    n.set(Math.cos(a) * q, y, Math.sin(a) * q).normalize();
    const d = 0.76 + r() * 0.2;
    const s = (0.4 + r() * 0.16) * (detalj ? 1 : 1.35);
    o.set((r() - 0.5) * 1.1, (r() - 0.5) * 1.1, (r() - 0.5) * 1.1).add(n).normalize();
    U.set(0, 1, 0).cross(o);
    if (U.lengthSq() < 0.01) U.set(1, 0, 0);
    U.normalize();
    V.crossVectors(o, U);
    const kut = r() * 6.283;
    const cu = Math.cos(kut) * s;
    const su = Math.sin(kut) * s;
    const b = pos.length / 3;
    const ton = 0.9 + r() * 0.2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const ku = sx * cu - sy * su;
      const kv = sx * su + sy * cu;
      const px = n.x * d + U.x * ku + V.x * kv;
      const py = n.y * d + U.y * ku + V.y * kv;
      const pz = n.z * d + U.z * ku + V.z * kv;
      pos.push(px, py, pz);
      const l = Math.hypot(px, py, pz) || 1;
      nor.push(px / l, py / l, pz / l);
      const v = svj(py, 1) * ton;
      col.push(v * 1.02, v, v * 0.94);
      uv.push((sx + 1) / 2, (sy + 1) / 2);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  krosnje.set(kljuc, g);
  return g;
}

// Kat jele: suknja s nazubljenim, malo podignutim rubom (polumjer 1, visina 1, sredina u 0)
const jele = new Map();
export function jelaGeo(sjeme = 1, N = 22) {
  const kljuc = `${sjeme}|${N}`;
  if (jele.has(kljuc)) return jele.get(kljuc);
  const r = slucaj(sjeme * 313 + 9);
  const pos = [];
  const nor = [];
  const col = [];
  const idx = [];
  const prsten = [[0.5, 0.0, 1.05], [0.06, 0.5, 0.92], [-0.42, 1.0, 0.74]];
  prsten.forEach(([y, rad, v], k) => {
    for (let i = 0; i <= N; i++) {
      const a = ((i % N) / N) * Math.PI * 2;
      const zub = k === 2 ? (i % 2 ? 1.1 : 0.8) : k === 1 ? (i % 2 ? 1.04 : 0.95) : 1;
      const rr = rad * zub;
      pos.push(Math.cos(a) * rr, y - (k === 2 && i % 2 ? 0.1 : 0), Math.sin(a) * rr);
      nor.push(Math.cos(a) * 0.72, 0.7, Math.sin(a) * 0.72);
      const t = v * (k === 2 && i % 2 ? 1.2 : 1) * (0.95 + r() * 0.1);
      col.push(t, t, t);
    }
  });
  for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) {
    const a = k * (N + 1) + i;
    idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
  }
  // donja strana: tamno dno da se kroz jelu ne vidi
  const dno = pos.length / 3;
  pos.push(0, -0.18, 0);
  nor.push(0, -1, 0);
  col.push(0.35, 0.35, 0.35);
  for (let i = 0; i <= N; i++) {
    const j = (2 * (N + 1) + (i % N)) * 3;
    pos.push(pos[j], pos[j + 1], pos[j + 2]);
    nor.push(0, -1, 0);
    col.push(0.45, 0.45, 0.45);
  }
  for (let i = 0; i < N; i++) idx.push(dno, dno + 1 + i, dno + 2 + i);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  jele.set(kljuc, g);
  return g;
}

const listMat = new Map();
export function lisnati(boja, lisce, bijela = false) {
  const kljuc = bijela ? `bijela|${lisce}` : `${boja}|${lisce}`;
  if (listMat.has(kljuc)) return listMat.get(kljuc);
  const c = new THREE.Color(boja);
  if (bijela) c.setRGB(1, 1, 1); // boju tada nosi svaka krošnja za sebe
  else if (lisce) {
    // malo življe i svjetlije od starih kugli, jer lišće samo sebi baca sjenu
    const h = {};
    c.getHSL(h);
    c.setHSL(h.h, Math.min(1, h.s * 1.12), Math.min(0.62, h.l * 1.3));
  }
  const m = new THREE.MeshLambertMaterial({ color: c, vertexColors: true, side: lisce ? THREE.DoubleSide : THREE.FrontSide });
  if (lisce) {
    m.map = tekstura();
    m.alphaTest = 0.42;
  }
  m.userData.unique = true;
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.uniforms.uVjetar = VJETAR;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uVjetar;')
      .replace(
        '#include <project_vertex>',
        `vec4 bsW = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  bsW = instanceMatrix * bsW;
#endif
  bsW = modelMatrix * bsW;
  float bsF = uVjetar * 1.5 + bsW.x * 0.35 + bsW.z * 0.27;
  float bsJ = ${lisce ? '1.0' : '0.45'};
  vec3 bsP = vec3( sin( bsF ) * 0.06 + sin( uVjetar * 3.7 + bsW.x * 2.1 + bsW.y * 1.7 ) * 0.025, sin( uVjetar * 2.9 + bsW.z * 2.3 ) * 0.02, cos( bsF * 0.8 ) * 0.05 + sin( uVjetar * 4.3 + bsW.z * 2.7 ) * 0.02 ) * bsJ;
  bsW.xyz += bsP;
  vec4 mvPosition = viewMatrix * bsW;
  gl_Position = projectionMatrix * mvPosition;`,
      );
    if (lisce) {
      sh.fragmentShader = sh.fragmentShader
        // obje strane lista svijetle jednako
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;')
        // sunce prosijava kroz lišće
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
  float bsProsj = pow( max( 0.0, dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ) ), 3.0 );
  reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * bsProsj * 0.16 * vec3( 1.1, 1.0, 0.45 );
#endif`,
        );
    }
  };
  m.customProgramCacheKey = () => (lisce ? 'bsList' : 'bsJela');
  listMat.set(kljuc, m);
  return m;
}

// ------------------------------------------------------------------ tlo
const TLO_IMENA = /ground|teren|tlo/i;
export function doradiTlo(m) {
  if (!m || m.userData.doradeno || m.type !== 'MeshLambertMaterial' || m.transparent) return;
  m.userData.doradeno = true;
  m.userData.unique = true;
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBsSv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBsSv = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vBsSv;\n${SUM_GLSL}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec2 bp = vBsSv.xz;
  float velik = bsSum( bp * 0.045 ) * 0.6 + bsSum( bp * 0.13 + 11.0 ) * 0.4;
  float sitan = bsSum( bp * 1.3 + 3.0 ) * 0.5 + bsSum( bp * 5.5 ) * 0.5;
  float zeleno = smoothstep( 0.0, 0.06, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) );
  vec3 topla = diffuseColor.rgb * vec3( 1.16, 1.07, 0.78 );
  vec3 hladna = diffuseColor.rgb * vec3( 0.8, 0.93, 0.86 );
  diffuseColor.rgb = mix( diffuseColor.rgb, mix( hladna, topla, velik ), 0.75 * zeleno + 0.12 );
  diffuseColor.rgb *= 0.9 + 0.2 * sitan;
}`,
      );
  };
  m.customProgramCacheKey = () => 'bsTlo';
}

// ------------------------------------------------------------------ prolaz kroz svijet
const hsl = {};
function zeleno(m) {
  if (!m?.color || m.type !== 'MeshLambertMaterial' || m.map || m.transparent || m.vertexColors) return false;
  m.color.getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.h > 0.18 && hsl.h < 0.45 && hsl.s > 0.12 && hsl.l < 0.62;
}
const tM = new THREE.Matrix4();
const tP = new THREE.Vector3();
const tQ = new THREE.Quaternion();
const tS = new THREE.Vector3();

export function uljepsajPrirodu(root) {
  const zamjene = [];
  const debla = [];
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.userData.bezKrosnje) return;
    const g = o.geometry;
    const p = g?.parameters || {};
    if (TLO_IMENA.test(o.name)) doradiTlo(o.material);
    if (o.isInstancedMesh && g.type === 'CylinderGeometry' && p.height >= 1.9 && !o.name && o.count > 40) debla.push(o);
    if (!zeleno(o.material)) return;
    if (o.isInstancedMesh) {
      o.getMatrixAt(0, tM);
      tM.decompose(tP, tQ, tS);
    } else o.getWorldScale(tS);
    const mjera = Math.max(tS.x, tS.y, tS.z);
    if (g.type === 'IcosahedronGeometry' || g.type === 'SphereGeometry' || g.type === 'DodecahedronGeometry') {
      const R = p.radius * mjera;
      // premalo = cvijet ili ukras, preveliko = brdo u daljini
      if (R < 0.45 || (p.phiLength && p.phiLength < 6) || (p.thetaLength && p.thetaLength < 3)) return;
      if (R > 6) {
        zamjene.push([o, 'brdo']);
        return;
      }
      zamjene.push([o, 'krosnja', p.radius]);
    } else if (g.type === 'ConeGeometry' && p.radius * mjera > 0.6 && p.height * mjera > 1.4 && !p.openEnded) {
      zamjene.push([o, 'jela', p.radius, p.height]);
    }
  });
  let i = 0;
  const gotove = new Map();
  for (const [o, vrsta, R, H] of zamjene) {
    i++;
    if (vrsta === 'brdo') {
      const m = o.material.clone();
      m.flatShading = false;
      doradiTlo(m);
      o.material = m;
      continue;
    }
    const oblik = i % 4;
    const kljuc = `${vrsta}|${R}|${H}|${oblik}|${o.isInstancedMesh ? 1 : 0}`;
    let geo = gotove.get(kljuc);
    if (!geo) {
      geo = vrsta === 'jela' ? jelaGeo(oblik).clone().scale(R, H, R) : krosnjaGeo(oblik + 1, o.isInstancedMesh ? 34 : 40).clone().scale(R * 1.06, R * 1.06, R * 1.06);
      geo.computeBoundingSphere();
      if (o.isInstancedMesh) {
        // jednostavniji oblik za šumu u daljini (bira ga dalje.js)
        const d = vrsta === 'jela' ? jelaGeo(oblik, 10).clone().scale(R, H, R) : krosnjaGeo(oblik + 1, 13, 0).clone().scale(R * 1.06, R * 1.06, R * 1.06);
        d.computeBoundingSphere();
        geo.userData = { daleko: d };
        d.userData = { blizu: geo };
      }
      gotove.set(kljuc, geo);
    }
    const boja = o.material.color.getHex();
    o.geometry = geo;
    o.material = lisnati(boja, vrsta !== 'jela');
    o.userData.krosnja = true;
    if (o.isInstancedMesh) o.boundingSphere = null;
  }
  // velike šume: razdijeli na komade, da se ne crta ono što kamera ne vidi
  spojiSume(root, zamjene.filter(([x]) => x.isInstancedMesh && !x.name && x.count > 60));
  for (const o of debla) razdijeli(o);
}

// Sve krošnje istog oblika u istom komadu zemlje idu u jedan crtež, svaka sa svojom bojom.
function spojiSume(root, popis) {
  const grupe = new Map();
  const c = new THREE.Color();
  const mj = new THREE.Vector3();
  root.updateMatrixWorld(true);
  const natrag = new THREE.Matrix4().copy(root.matrixWorld).invert();
  popis.forEach(([o, vrsta, R, H], red) => {
    const jela = vrsta === 'jela';
    if (jela) mj.set(R, H, R);
    else mj.setScalar(R * 1.06);
    const sjena = o.castShadow;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, tM);
      const m = new THREE.Matrix4().multiplyMatrices(natrag, o.matrixWorld).multiply(tM).scale(mj);
      c.copy(o.material.color);
      if (o.instanceColor) c.multiply(new THREE.Color().fromBufferAttribute(o.instanceColor, i));
      const kljuc = `${jela ? 'jela' : 'krosnja'}|${red % 2}|${sjena}|${Math.floor(m.elements[12] / KOMAD)}|${Math.floor(m.elements[14] / KOMAD)}`;
      if (!grupe.has(kljuc)) grupe.set(kljuc, { jela, oblik: red % 2, sjena, list: [] });
      grupe.get(kljuc).list.push([m, c.clone()]);
    }
    o.parent.remove(o);
  });
  for (const { jela, oblik, sjena, list } of grupe.values()) {
    const geo = jela ? jelaGeo(oblik) : krosnjaGeo(oblik + 1, 34);
    if (!geo.userData.daleko) {
      const d = jela ? jelaGeo(oblik, 10) : krosnjaGeo(oblik + 1, 13, 0);
      geo.userData = { daleko: d };
      d.userData = { blizu: geo };
    }
    const im = new THREE.InstancedMesh(geo, lisnati(0, !jela, true), list.length);
    list.forEach(([m, b], i) => {
      im.setMatrixAt(i, m);
      im.setColorAt(i, b);
    });
    im.castShadow = sjena;
    im.receiveShadow = true;
    im.userData = { krosnja: true, komad: true };
    im.computeBoundingSphere();
    root.add(im);
  }
}

const KOMAD = 64;
function razdijeli(im) {
  const grupe = new Map();
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, tM);
    const k = `${Math.floor(tM.elements[12] / KOMAD)}|${Math.floor(tM.elements[14] / KOMAD)}`;
    if (!grupe.has(k)) grupe.set(k, []);
    grupe.get(k).push(i);
  }
  if (grupe.size < 2) return;
  const roditelj = new THREE.Group();
  roditelj.position.copy(im.position);
  roditelj.quaternion.copy(im.quaternion);
  roditelj.scale.copy(im.scale);
  const c = new THREE.Color();
  for (const list of grupe.values()) {
    const m = new THREE.InstancedMesh(im.geometry, im.material, list.length);
    list.forEach((i, k) => {
      im.getMatrixAt(i, tM);
      m.setMatrixAt(k, tM);
      if (im.instanceColor) {
        im.getColorAt(i, c);
        m.setColorAt(k, c);
      }
    });
    m.castShadow = im.castShadow;
    m.receiveShadow = im.receiveShadow;
    m.userData = { ...im.userData, komad: true };
    m.computeBoundingSphere();
    roditelj.add(m);
  }
  im.parent.add(roditelj);
  im.parent.remove(im);
}
