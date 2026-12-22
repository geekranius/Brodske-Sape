// Pas za ultra grafiku: kugle i kapsule iz models.js stope se u jedno glatko tijelo s kosturom,
// a preko njega raste pravo krzno u slojevima. Radi za svakog psa (i za „Moj pas”), jer se oblik,
// šare i boje čitaju iz gotovog modela. Zglobovi ostaju isti, pa rade sve poze, pokreti i oprema.
import * as THREE from 'three';
import { dodajKameru } from './izgled.js';

const SLOJEVA = 26;
const VRIJEME = { value: 0 };

// ------------------------------------------------------------------ udaljenost do dijela tijela
function dioTijela(m, uKorijen, zglob) {
  const g = m.geometry;
  const p = g.parameters;
  const mat = new THREE.Matrix4().multiplyMatrices(uKorijen, m.matrixWorld);
  const poz = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  mat.decompose(poz, q, s);
  const inv = new THREE.Matrix4().makeRotationFromQuaternion(q).invert().multiply(new THREE.Matrix4().makeTranslation(-poz.x, -poz.y, -poz.z));
  const e = inv.elements;
  // uši i prsti se s ostatkom spoje tek na samom rubu, pa ostanu jasnog oblika
  // sva polja odmah: isti oblik zapisa za kugle i kapsule, jer se ovo čita milijunima puta
  const d = { vrsta: 0, zglob, boja: m.material.color, e, poz, meko: m.userData.meko ?? 1, r: null, ia: 0, ib: 0, ic: 0, pol: 0, r0: 0, r1: 0, z: 1, doseg: 0, min: 0 };
  if (g.type === 'SphereGeometry') {
    d.vrsta = 0;
    d.r = [s.x * p.radius, s.y * p.radius, s.z * p.radius];
    [d.ia, d.ib, d.ic] = d.r.map((v) => 1 / v);
    d.doseg = Math.max(...d.r);
    d.min = Math.min(...d.r);
  } else {
    d.vrsta = 1;
    const kaps = g.type === 'CapsuleGeometry';
    d.pol = ((kaps ? p.length : p.height) / 2) * s.y;
    const k = (s.x + s.z) / 2;
    d.r0 = (kaps ? p.radius : (p.radiusBottom ?? p.radius)) * k; // dno (−y)
    d.r1 = kaps ? d.r0 : Math.max(0.016 * s.x, (p.radiusTop ?? 0) * k);
    d.z = kaps ? 1 : 1.5; // uši su plosnate
    if (!kaps) d.pol -= d.r1;
    d.doseg = d.pol + Math.max(d.r0, d.r1);
    d.min = Math.min(d.r0, d.r1);
  }
  return d;
}
function udaljenost(d, X, Y, Z) {
  const e = d.e;
  const x = e[0] * X + e[4] * Y + e[8] * Z + e[12];
  const y = e[1] * X + e[5] * Y + e[9] * Z + e[13];
  let z = e[2] * X + e[6] * Y + e[10] * Z + e[14];
  if (d.vrsta === 0) {
    const a = x * d.ia;
    const b = y * d.ib;
    const c = z * d.ic;
    const k0 = Math.sqrt(a * a + b * b + c * c);
    const a2 = a * d.ia;
    const b2 = b * d.ib;
    const c2 = c * d.ic;
    const k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2);
    return k1 < 1e-6 ? -d.min : (k0 * (k0 - 1)) / k1;
  }
  z *= d.z;
  const t = Math.min(1, Math.max(0, (y + d.pol) / (2 * d.pol || 1)));
  const yy = y + d.pol - t * 2 * d.pol;
  return Math.sqrt(x * x + yy * yy + z * z) - (d.r0 + (d.r1 - d.r0) * t);
}
const spoji = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

// ------------------------------------------------------------------ glatka mreža
function mreza(dijelovi, vel, meko) {
  const kut = new THREE.Vector3(Infinity, Infinity, Infinity);
  const kraj = kut.clone().negate();
  for (const d of dijelovi) {
    kut.min(new THREE.Vector3(d.poz.x - d.doseg, d.poz.y - d.doseg, d.poz.z - d.doseg));
    kraj.max(new THREE.Vector3(d.poz.x + d.doseg, d.poz.y + d.doseg, d.poz.z + d.doseg));
  }
  kut.subScalar(vel * 3);
  const nx = Math.ceil((kraj.x - kut.x) / vel) + 4;
  const ny = Math.ceil((kraj.y - kut.y) / vel) + 4;
  const nz = Math.ceil((kraj.z - kut.z) / vel) + 4;
  const F = new Float32Array(nx * ny * nz).fill(0.3);
  const rub = meko + vel * 2;
  for (const d of dijelovi) {
    const R = d.doseg + rub;
    const o = (c, k, n) => [Math.max(0, Math.floor((c - R - k) / vel)), Math.min(n - 1, Math.ceil((c + R - k) / vel))];
    const [x0, x1] = o(d.poz.x, kut.x, nx);
    const [y0, y1] = o(d.poz.y, kut.y, ny);
    const [z0, z1] = o(d.poz.z, kut.z, nz);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) {
      let i = (z * ny + y) * nx + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const v = udaljenost(d, kut.x + x * vel, kut.y + y * vel, kut.z + z * vel);
        const k = meko * d.meko;
        if (v < F[i] + k) F[i] = spoji(F[i], v, k);
      }
    }
  }
  return ploha(F, nx, ny, nz, kut, vel);
}

/** Mreža po nultoj plohi polja F („surface nets”): jedna točka po kocki kroz koju ploha prolazi. */
export function ploha(F, nx, ny, nz, kut, vel) {
  const pos = [];
  const idx = [];
  const red = new Int32Array(nx * ny * nz).fill(-1);
  const K = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const BR = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x;
    let m = 0;
    for (let k = 0; k < 8; k++) if (F[i + K[k]] < 0) m |= 1 << k;
    if (m === 0 || m === 255) continue;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let n = 0;
    for (const [a, b] of BR) {
      if (!((m >> a) & 1) === !((m >> b) & 1)) continue;
      const fa = F[i + K[a]];
      const t = fa / (fa - F[i + K[b]]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t;
      n++;
    }
    red[i] = pos.length / 3;
    pos.push(kut.x + (x + sx / n) * vel, kut.y + (y + sy / n) * vel, kut.z + (z + sz / n) * vel);
  }
  const lice = (a, b, c, d, okr) => (okr ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d));
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = (z * ny + y) * nx + x;
    const u = F[i] < 0;
    if (u !== F[i + 1] < 0) lice(red[i - nx - nx * ny], red[i - nx * ny], red[i], red[i - nx], !u);
    if (u !== F[i + nx] < 0) lice(red[i - 1 - nx * ny], red[i - nx * ny], red[i], red[i - 1], u);
    if (u !== F[i + nx * ny] < 0) lice(red[i - 1 - nx], red[i - nx], red[i], red[i - 1], !u);
  }
  return { pos, idx };
}

// smjer kojim je dlaka počešljana i njezina duljina (m), po zglobu
const CESALJ = { body: [0, -0.35, -1], head: [0, 0.2, -1], uho: [0, 1, -0.2], rep: [0, -0.3, -1], noga: [0, -1, -0.25] };
const DULJINA = { body: 0.042, head: 0.017, uho: 0.009, rep: 0.05, noga: 0.015 };

function izgradi(root, dijelovi, zglobovi, vrste, uKorijen, vel, celija) {
  // nagib plohe određuju samo dijelovi koji su točki blizu, ostali se preskoče
  const blizu = [];
  const sviPolj = (x, y, z) => {
    let f = 0.3;
    for (const d of blizu) {
      const v = udaljenost(d, x, y, z);
      const k = 0.05 * vel * d.meko;
      if (v < f + k) f = spoji(f, v, k);
    }
    return f;
  };
  const { pos, idx } = mreza(dijelovi, celija * vel, 0.05 * vel);
  const n = pos.length / 3;
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const dl = new Float32Array(n);
  const smj = new Float32Array(n * 3);
  const si = new Uint16Array(n * 4);
  const sw = new Float32Array(n * 4);
  // oči, njuška i jezik ostaju bez duge dlake
  const goli = [];
  root.userData.parts.head.traverse((o) => {
    const p = o.geometry?.parameters;
    if (!o.isMesh || o.geometry.type !== 'SphereGeometry' || !(p.radius > 0.04 && p.radius < 0.05)) return;
    goli.push(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(uKorijen));
  });
  const N = new THREE.Vector3();
  const C = new THREE.Vector3();
  const e = 0.004;
  const poZglobu = new Float32Array(zglobovi.length);
  const ud = new Float32Array(dijelovi.length);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    poZglobu.fill(9);
    let naj = 9;
    for (let k = 0; k < dijelovi.length; k++) {
      const v = udaljenost(dijelovi[k], x, y, z);
      ud[k] = v;
      const j = dijelovi[k].zglob;
      if (v < poZglobu[j]) poZglobu[j] = v;
      if (v < naj) naj = v;
    }
    blizu.length = 0;
    for (let k = 0; k < dijelovi.length; k++) if (ud[k] < naj + 0.12 * vel) blizu.push(dijelovi[k]);
    N.set(sviPolj(x + e, y, z) - sviPolj(x - e, y, z), sviPolj(x, y + e, z) - sviPolj(x, y - e, z), sviPolj(x, y, z + e) - sviPolj(x, y, z - e)).normalize();
    N.toArray(nor, i * 3);
    let w = 0;
    let r = 0;
    let g = 0;
    let b = 0;
    dijelovi.forEach((d, k) => {
      if (ud[k] > naj + 0.12 * vel) return; // udio manji od dva milijuntinke
      const t = Math.exp(-(ud[k] - naj) / (0.009 * vel));
      w += t;
      r += d.boja.r * t;
      g += d.boja.g * t;
      b += d.boja.b * t;
    });
    col[i * 3] = r / w;
    col[i * 3 + 1] = g / w;
    col[i * 3 + 2] = b / w;
    const redom = [...poZglobu.keys()].sort((a, c) => poZglobu[a] - poZglobu[c]).slice(0, 4);
    const tez = redom.map((k) => Math.exp(-(poZglobu[k] - naj) / (0.028 * vel)));
    const zb = tez.reduce((a, c) => a + c, 0);
    let L = 0;
    C.set(0, 0, 0);
    redom.forEach((k, j) => {
      const t = tez[j] / zb;
      si[i * 4 + j] = k;
      sw[i * 4 + j] = t;
      L += DULJINA[vrste[k]] * t;
      const c = CESALJ[vrste[k]];
      C.x += c[0] * t;
      C.y += c[1] * t;
      C.z += c[2] * t;
    });
    for (const q of goli) L *= THREE.MathUtils.smoothstep(Math.hypot(x - q.x, y - q.y, z - q.z), 0.05 * vel, 0.12 * vel);
    // trbuh i prsa malo duži, leđa kraća
    dl[i] = L * vel * (vrste[redom[0]] === 'body' ? 1 + 0.45 * Math.max(0, -N.y) + 0.35 * Math.max(0, N.z) : 1);
    C.addScaledVector(N, -C.dot(N)).toArray(smj, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aDlaka', new THREE.BufferAttribute(dl, 1));
  geo.setAttribute('aSmjer', new THREE.BufferAttribute(smj, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(idx);
  const slojevi = new THREE.InstancedBufferGeometry();
  for (const k of Object.keys(geo.attributes)) slojevi.setAttribute(k, geo.attributes[k]);
  slojevi.setIndex(geo.index);
  return { geo, slojevi };
}

// ------------------------------------------------------------------ materijal
let mTijelo = null;
let mDlaka = null;
let mGlatko = null;
let mKosaDno = null;
let mKosa = null;
function materijali() {
  if (mTijelo) return;
  const napravi = (dlaka, kosa = false, glatko = false) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true });
    m.userData.unique = true;
    m.userData.razred = 'krzno';
    m.userData.pov = { value: new THREE.Vector4(-1, 1, 0, 0.02) };
    if (dlaka) m.alphaToCoverage = true;
    m.onBeforeCompile = (sh) => {
      dodajKameru(sh, m);
      sh.uniforms.uVr = VRIJEME;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>
attribute float aDlaka; attribute vec3 aSmjer; ${kosa ? 'attribute vec3 aKosa; varying vec3 vT;' : ''} ${dlaka ? 'attribute float aSloj;' : ''} uniform float uVr;
varying vec3 vR; varying float vSl; varying float vDl;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
  float sl = ${dlaka ? 'aSloj' : '0.0'}; vR = ${kosa ? 'aKosa' : 'position'}; vSl = sl; vDl = aDlaka;
  vec3 vj = vec3( sin( uVr * 2.3 + position.z * 7.0 ), 0.0, cos( uVr * 1.9 + position.y * 6.0 ) ) * ${kosa ? '0.05' : '0.13'};
  transformed += objectNormal * aDlaka * sl * ( 1.0 - 0.3 * sl ) + ( aSmjer * 0.85 + vj ) * aDlaka * sl * sl;${kosa ? '\n  vT = normalize( normalMatrix * aSmjer );' : ''}`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#define KRZNO
#include <common>
varying vec3 vR; varying float vSl; varying float vDl; ${kosa ? 'varying vec3 vT;' : ''}
vec3 dH( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
float dS( vec3 p ) {
  vec3 i = floor( p ); vec3 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( dH( i ).x, dH( i + vec3( 1, 0, 0 ) ).x, f.x ), mix( dH( i + vec3( 0, 1, 0 ) ).x, dH( i + vec3( 1, 1, 0 ) ).x, f.x ), f.y ),
    mix( mix( dH( i + vec3( 0, 0, 1 ) ).x, dH( i + vec3( 1, 0, 1 ) ).x, f.x ), mix( dH( i + vec3( 0, 1, 1 ) ).x, dH( i + vec3( 1, 1, 1 ) ).x, f.x ), f.y ), f.z );
}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{
  float pram = dS( vR * vec3( 34.0, 22.0, 22.0 ) ); float krupno = dS( vR * 9.0 );
  ${dlaka ? `
  if ( vDl < 0.0015 ) discard;
  vec3 q = vR * 210.0; vec3 c = floor( q ); vec3 h = dH( c + 40.0 );
  float vis = 0.45 + 0.4 * h.x + 0.3 * pram;
  vec3 o = fract( q ) - 0.5 - ( h.yzx - 0.5 ) * 0.35;
  float r = 0.62 * sqrt( max( 0.0, 1.0 - vSl / vis ) );
  float d = length( o ); float sir = max( fwidth( d ), 0.02 );
  // izdaleka se vlati stope: tamo je sloj sve prozirniji prema vrhu
  float dal = smoothstep( 0.55, 1.4, fwidth( q.x ) + fwidth( q.y ) + fwidth( q.z ) - 0.4 );
  float pokr = mix( clamp( ( r - d ) / sir + 0.5, 0.0, 1.0 ), clamp( ( vis - vSl ) * 1.6, 0.0, 1.0 ), dal );
  if ( vSl > vis || pokr < 0.04 ) discard;
  diffuseColor.a = pokr;
  diffuseColor.rgb *= ( 0.5 + 0.62 * vSl ) * ( 0.86 + 0.28 * h.z );` : glatko ? `
  // bez slojeva dlake: pramenovi su nacrtani na koži, uz smjer rasta
  float bliz = 1.0 - smoothstep( 7.0, 18.0, length( vViewPosition ) );
  float vl = dS( vR * vec3( 120.0, 70.0, 44.0 ) ) * 0.6 + dS( vR * vec3( 52.0, 34.0, 20.0 ) ) * 0.4;
  diffuseColor.rgb *= mix( 1.0, 0.74 + 0.5 * vl, bliz * smoothstep( 0.001, 0.01, vDl ) );` : 'diffuseColor.rgb *= mix( 0.9, 0.42, smoothstep( 0.002, 0.012, vDl ) );'}
  diffuseColor.rgb *= ( 0.82 + 0.3 * pram ) * ( 0.92 + 0.16 * krupno );
}`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  // jaka lampa tik uz psa ne smije izbijeliti dlaku
  reflectedLight.directDiffuse /= 1.0 + 0.3 * max( 0.0, max( reflectedLight.directDiffuse.r, reflectedLight.directDiffuse.g ) - 0.9 ) * 4.0;
  // svjetlo se probija kroz vrhove dlake kad je iza psa
  float rub = pow( 1.0 - max( 0.0, dot( normal, normalize( vViewPosition ) ) ), 3.0 );
  reflectedLight.indirectDiffuse += ( diffuseColor.rgb * 0.7 + 0.05 ) * hemisphereLights[ 0 ].skyColor * rub * 0.22 * ( 0.4 + 0.6 * vSl );
  #if NUM_DIR_LIGHTS > 0
    float straga = pow( max( 0.0, dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ) ), 4.0 );
    reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * rub * straga * 0.5;
    ${kosa ? `
    { // sjaj teče preko vlasi, okomito na njihov smjer
      vec3 H = normalize( normalize( vViewPosition ) + directionalLights[ 0 ].direction );
      float th = dot( normalize( vT + normal * ( dS( vR * 60.0 ) - 0.5 ) * 0.5 ), H );
      float sj = pow( sqrt( max( 0.0, 1.0 - th * th ) ), 60.0 );
      reflectedLight.directDiffuse += ( diffuseColor.rgb * 1.6 + 0.03 ) * reflectedLight.directDiffuse * sj * 1.6;
    }` : ''}
  #endif
}`);
    };
    m.customProgramCacheKey = () => (dlaka ? 'bsDlaka' : 'bsKoza') + (kosa ? 'Kosa' : '') + (glatko ? 'Glatko' : '');
    return m;
  };
  mTijelo = napravi(false);
  mGlatko = napravi(false, false, true);
  mDlaka = napravi(true);
  mKosaDno = napravi(false, true);
  mKosa = napravi(true, true);
}
/** Materijali za ljudsku kosu: podloga i slojevi vlasi. */
export function materijaliKose() {
  materijali();
  return [mKosaDno, mKosa];
}

const spremljeno = new Map();
/** Zamijeni dijelove psa glatkim tijelom s krznom. Vraća null ako model nije pas od dijelova. */
export function obuciPsa(root, celija = 0.0165) {
  if (root.userData.krzno !== undefined) return root.userData.krzno;
  root.userData.krzno = null;
  const P = root.userData.parts;
  if (!P?.legs || !P.tail) return null;
  materijali();
  // stani u osnovnu pozu, izmjeri i vrati sve kako je bilo
  const rep = [];
  P.tail.traverse((o) => o.isGroup && o !== P.tail && rep.push(o));
  const noge = P.legs.flatMap((l) => [l.pivot, l.kolj, l.saka]);
  const zglobovi = [P.body, P.head, P.earL, P.earR, ...rep, ...noge];
  const vrste = ['body', 'head', 'uho', 'uho', ...rep.map(() => 'rep'), ...noge.map(() => 'noga')];
  const staro = [...zglobovi, P.tail].map((o) => [o, o.rotation.clone(), o.position.clone(), o.scale.clone()]);
  P.body.rotation.set(0, 0, 0);
  P.body.position.set(0, 0, 0);
  P.head.rotation.set(0, 0, 0);
  P.tail.rotation.set(0, 0, 0);
  for (const r of rep) r.rotation.y = 0;
  for (const l of noge) l.rotation.set(0, 0, 0);
  P.body.scale.setScalar(root.userData.size || P.body.scale.x);
  for (const u of [P.earL, P.earR]) u.rotation.x = u.userData.baseX ?? u.rotation.x;
  root.updateWorldMatrix(true, true);
  const uKorijen = root.matrixWorld.clone().invert();
  const mesh = [];
  root.traverse((o) => { if (o.isMesh && o.material.userData?.krzno && !o.userData.odvojeno) mesh.push(o); });
  let out = null;
  if (mesh.length > 8) {
    const vel = P.body.scale.x;
    const dijelovi = mesh.map((m) => {
      let z = m.parent;
      while (z && !zglobovi.includes(z)) z = z.parent;
      return dioTijela(m, uKorijen, Math.max(0, zglobovi.indexOf(z)));
    });
    const kljuc = dijelovi.map((d) => `${d.boja.getHexString()}${d.doseg.toFixed(3)}${d.poz.y.toFixed(3)}${d.poz.z.toFixed(3)}`).join('|') + celija;
    if (!spremljeno.has(kljuc)) spremljeno.set(kljuc, izgradi(root, dijelovi, zglobovi, vrste, uKorijen, vel, celija));
    const { geo, slojevi } = spremljeno.get(kljuc);
    const inv = zglobovi.map((z) => new THREE.Matrix4().multiplyMatrices(uKorijen, z.matrixWorld).invert());
    const kostur = new THREE.Skeleton(zglobovi, inv);
    const tijelo = new THREE.SkinnedMesh(geo, mTijelo);
    // svaki pas ima svoj broj slojeva (po udaljenosti), a točke dijeli s istim psima
    const g2 = new THREE.InstancedBufferGeometry();
    for (const k of Object.keys(slojevi.attributes)) g2.setAttribute(k, slojevi.attributes[k]);
    g2.setIndex(slojevi.index);
    g2.setAttribute('aSloj', new THREE.InstancedBufferAttribute(new Float32Array(SLOJEVA), 1));
    const dlaka = new THREE.SkinnedMesh(g2, mDlaka);
    for (const m of [tijelo, dlaka]) {
      m.bind(kostur, new THREE.Matrix4());
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.raycast = () => {};
    }
    tijelo.castShadow = true;
    // Three.js osvježi kostur jednom po slici i to prije sjena; kad se sjene preskoče (srednja
    // grafika, svaka druga slika), tijelo bi kasnilo za glavom i opremom
    tijelo.onBeforeRender = () => kostur.update();
    root.add(tijelo, dlaka);
    const uho = [];
    for (const u of [P.earL, P.earR]) u.traverse((o) => { if (o.isMesh && !mesh.includes(o)) uho.push(o); });
    out = { uho, usi: false, tijelo, dlaka, mesh, kostur, slojeva: 0 };
  }
  for (const [o, r, p, s] of staro) {
    o.rotation.copy(r);
    o.position.copy(p);
    o.scale.copy(s);
  }
  root.userData.krzno = out;
  if (out) prikaziKrzno(root, true);
  return out;
}

const UHO = new THREE.Vector3(0.72, 0.85, 0.5);
const UHO_NATRAG = new THREE.Vector3(1 / 0.72, 1 / 0.85, 2);
export function prikaziKrzno(root, da) {
  const k = root.userData.krzno;
  if (!k) return;
  k.tijelo.visible = k.dlaka.visible = da;
  for (const m of k.mesh) m.visible = !da;
  // ružičasta unutrašnjost uha manja je kad je uho tanje
  if (k.usi !== da) {
    k.usi = da;
    for (const m of k.uho) m.scale.multiply(da ? UHO : UHO_NATRAG);
  }
}
export function skiniKrzno(root) {
  const k = root.userData.krzno;
  if (k) {
    prikaziKrzno(root, false);
    root.remove(k.tijelo, k.dlaka);
    k.dlaka.geometry.dispose();
    k.kostur.dispose();
  }
  delete root.userData.krzno;
}
export function oslobodiKrzno() {
  for (const { geo } of spremljeno.values()) geo.dispose();
  spremljeno.clear();
}
/** Manje slojeva dlake kad je pas dalje. */
export function podesiKrzno(root, daljina, kvaliteta = 'ultra') {
  const k = root.userData.krzno;
  if (!k) return;
  const n = kvaliteta === 'ultra' ? (daljina < 7 ? SLOJEVA : daljina < 14 ? 16 : daljina < 26 ? 9 : daljina < 45 ? 5 : 0) : kvaliteta === 'high' ? (daljina < 9 ? 11 : daljina < 16 ? 6 : 0) : 0;
  k.tijelo.material = n ? mTijelo : mGlatko;
  k.dlaka.visible = n > 0 && k.tijelo.visible;
  if (n === k.slojeva || !n) return;
  k.slojeva = n;
  const a = k.dlaka.geometry.attributes.aSloj;
  for (let i = 0; i < n; i++) a.array[i] = (i + 1) / n;
  a.needsUpdate = true;
  k.dlaka.geometry.instanceCount = n;
}
export function pomakniKrzno(dt) {
  VRIJEME.value += dt;
}
