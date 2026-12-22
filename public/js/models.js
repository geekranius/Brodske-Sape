// Proceduralni 3D modeli: psi, likovi, sjene, predmeti, imenske pločice.
import { OSNOVE, citajIzgled } from './oprema-podaci.js';
import * as THREE from 'three';
import { dodajKameru } from './izgled.js';
import { DOG_BY_ID } from './content.js';
import { POKRET_BY_ID, PIVOT } from './pokreti.js';
import { createHuman, createHorse, obliKvadar } from './likovi.js';
import { stvoriPredmet, stvoriHumak, stvoriSnop } from './predmeti.js';
export { createHuman, createHorse } from './likovi.js';

const GEO = {
  torso: new THREE.BoxGeometry(0.46, 0.4, 0.72),
  chest: new THREE.BoxGeometry(0.5, 0.46, 0.32),
  hip: new THREE.BoxGeometry(0.48, 0.44, 0.32),
  head: new THREE.BoxGeometry(0.34, 0.3, 0.34),
  snout: new THREE.BoxGeometry(0.2, 0.17, 0.26),
  nose: new THREE.BoxGeometry(0.1, 0.07, 0.06),
  ear: new THREE.ConeGeometry(0.1, 0.26, 4),
  tail: new THREE.BoxGeometry(0.11, 0.11, 0.4),
  tailTip: new THREE.BoxGeometry(0.1, 0.1, 0.26),
  leg: new THREE.BoxGeometry(0.13, 0.34, 0.15),
  paw: new THREE.BoxGeometry(0.15, 0.1, 0.2),
  eye: new THREE.SphereGeometry(0.037, 8, 8),
  collar: new THREE.BoxGeometry(0.37, 0.1, 0.36),
  tag: new THREE.CylinderGeometry(0.035, 0.035, 0.02, 8),
  sphere: new THREE.SphereGeometry(1, 12, 10),
  box: new THREE.BoxGeometry(1, 1, 1),
};

const matCache = new Map();
function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshLambertMaterial({ color, ...opts });
  matCache.set(key, m);
  return m;
}
// Krzno pasa: sitne pruge dlake i svijetli rub kad se gleda ukoso.
const krznoCache = new Map();
function krzno(color) {
  if (krznoCache.has(color)) return krznoCache.get(color);
  const m = new THREE.MeshLambertMaterial({ color });
  m.userData.unique = true;
  m.userData.krzno = true; // krzno.js (ultra) ove dijelove stopi u glatko tijelo
  m.onBeforeCompile = (sh) => {
    dodajKameru(sh, m);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKrz;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vKrz = position * vec3( length( modelMatrix[0].xyz ), length( modelMatrix[1].xyz ), length( modelMatrix[2].xyz ) );`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vKrz;
float kH( vec3 p ) { p = fract( p * vec3( 443.9, 397.3, 491.2 ) ); p += dot( p, p.yzx + 19.19 ); return fract( ( p.x + p.y ) * p.z ); }
float kS( vec3 p ) {
  vec3 i = floor( p ); vec3 f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( kH( i ), kH( i + vec3( 1, 0, 0 ) ), f.x ), mix( kH( i + vec3( 0, 1, 0 ) ), kH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( kH( i + vec3( 0, 0, 1 ) ), kH( i + vec3( 1, 0, 1 ) ), f.x ), mix( kH( i + vec3( 0, 1, 1 ) ), kH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  float blizina = 1.0 - smoothstep( 6.0, 16.0, length( vViewPosition ) );
  float dl = kS( vKrz * vec3( 95.0, 26.0, 95.0 ) + 3.0 ) * 0.6 + kS( vKrz * vec3( 34.0, 12.0, 34.0 ) ) * 0.4;
  diffuseColor.rgb *= mix( 1.0, 0.8 + 0.38 * dl, blizina );
}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{
  float rub = pow( 1.0 - max( 0.0, dot( normal, normalize( vViewPosition ) ) ), 3.0 );
  reflectedLight.indirectDiffuse += ( diffuseColor.rgb * 0.6 + 0.12 ) * hemisphereLights[ 0 ].skyColor * rub * 0.28;
}`);
  };
  m.customProgramCacheKey = () => 'bsKrzno';
  krznoCache.set(color, m);
  return m;
}
function basicMat(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, ...opts });
}
function box(w, h, d, m, x = 0, y = 0, z = 0) {
  // zaobljeni bridovi: sve manje stvari i životinje izgledaju mekše
  const mesh = new THREE.Mesh(obliKvadar(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

// ------------------------------------------------------------------ PAS
// Zaobljen, "crtićki" pas: tijelo od kapsula i kugli, velike oči s odsjajem,
// šare po pasmini (dog.look u content.js). Okvir (glava, noge, ogrlica) je isti kao prije,
// pa oprema iz updateDogEquipment sjeda na isto mjesto.
const DG = {
  torso: new THREE.CapsuleGeometry(0.215, 0.44, 6, 14),
  neck: new THREE.CapsuleGeometry(0.13, 0.16, 4, 10),
  leg: new THREE.CapsuleGeometry(0.064, 0.28, 4, 10),
  snout: new THREE.CapsuleGeometry(0.083, 0.12, 4, 10),
  tail: new THREE.CapsuleGeometry(0.06, 0.16, 4, 8),
  sphere: new THREE.SphereGeometry(1, 18, 14),
  ear: new THREE.ConeGeometry(0.095, 0.25, 10),
  earInner: new THREE.ConeGeometry(0.06, 0.17, 10),
  earBase: new THREE.CylinderGeometry(0.062, 0.1, 0.13, 10),
  earBaseInner: new THREE.CylinderGeometry(0.035, 0.06, 0.1, 10),
  earTip: new THREE.ConeGeometry(0.064, 0.14, 10),
  eye: new THREE.SphereGeometry(0.046, 14, 10),
  pupil: new THREE.SphereGeometry(0.03, 12, 8),
  shine: new THREE.SphereGeometry(0.011, 8, 6),
  nose: new THREE.SphereGeometry(0.048, 12, 8),
  tongue: new THREE.BoxGeometry(0.075, 0.016, 0.12),
  collar: new THREE.TorusGeometry(0.2, 0.035, 6, 18),
  tag: new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10),
};

function blob(m, sx, sy, sz, x, y, z, shadow = false) {
  const mesh = new THREE.Mesh(DG.sphere, m);
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  return mesh;
}

// Mirne poze psa; pokreti s kretnjom (salto, ples…) su u pokreti.js. Kutovi nogu su u prostoru tijela; tijelo se okreće oko kukova.
const POSES = {
  sit: { rx: -0.6, y: -0.2, legs: { fl: 0.6, fr: 0.6, bl: -0.85, br: -0.85 }, head: 0.2 },
  paw: { rx: -0.6, y: -0.2, legs: { fl: 0.6, fr: -0.95, bl: -0.85, br: -0.85 }, head: 0.05 },
  howl: { rx: -0.72, y: -0.2, legs: { fl: 0.72, fr: 0.72, bl: -0.85, br: -0.85 }, head: -0.8 },
  lie: { rx: 0, y: -0.31, legs: { fl: -1.45, fr: -1.45, bl: -1.3, br: -1.3 }, head: 0.12 },
  roll: { rx: 0, y: -0.2, legs: { fl: -1.1, fr: -1.1, bl: -1.0, br: -1.0 }, head: 0.1, roll: true },
  // kopanje: njuška dolje, prednje šape naizmjence grebu zemlju
  // poklon = poziv na igru (prednji dio dolje), jede = njuška u zdjeli
  poklon: { rx: 0.42, y: -0.02, legs: { fl: -1.15, fr: -1.15, bl: -0.35, br: -0.35 }, head: -0.45 },
  jede: { rx: 0.14, y: -0.02, legs: { fl: -0.2, fr: -0.2, bl: -0.12, br: -0.12 }, head: 0.75 },
  dig: { rx: 0.3, y: -0.04, legs: { fl: -0.35, fr: -0.35, bl: 0.18, br: 0.18 }, head: 0.55, dig: true },
};
export const DOG_POSES = Object.keys(POSES);

export function createDog(dogId, { name = null, accent = '#f2a541' } = {}) {
  // dogId je id psa iz content.js ili gotov opis psa (npr. štene Mrvica)
  const dog = typeof dogId === 'object' && dogId ? dogId : DOG_BY_ID[dogId] || DOG_BY_ID.roxy;
  const c = dog.colors;
  const look = { pattern: 'plain', ears: 'erect', tail: 'saber', fluff: 1, size: 1, ...(dog.look || {}) };
  const pat = look.pattern;

  const root = new THREE.Group();
  const body = new THREE.Group();
  body.scale.setScalar(look.size);
  // prvo valjanje i nagib, pa okret oko uspravne osi (ples na dvije noge)
  body.rotation.order = 'YXZ';
  root.add(body);

  const mCoat = krzno(c.coat);
  const mLight = krzno(c.light);
  const mDark = krzno(c.dark);
  const mEar = krzno(c.ear);
  const mPink = mat(0xe58a8f);
  const mNose = mat(c.nose, { emissive: 0x111111 });
  const mWhite = basicMat(0xffffff);

  const lightBelly = pat === 'husky' || pat === 'patch' || pat === 'tuxedo';
  // trup
  const torso = new THREE.Mesh(DG.torso, mCoat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.64, -0.02);
  torso.scale.set(1.02 * look.fluff, 1, 0.98);
  torso.castShadow = true;
  body.add(torso);
  const chest = blob(lightBelly ? mLight : mCoat, 0.25 * look.fluff, 0.26, 0.22, 0, 0.66, 0.3, true);
  body.add(chest);
  const hip = blob(mCoat, 0.24 * look.fluff, 0.24, 0.22, 0, 0.67, -0.32, true);
  body.add(hip);
  if (lightBelly) body.add(blob(mLight, 0.17, 0.1, 0.36, 0, 0.47, 0.02));

  // šare po pasmini
  if (pat === 'saddle') {
    if (look.saddleEdge) {
      // sivi prijelaz oko tamnog sedla (Balto)
      const mEdge = krzno(look.saddleEdge);
      body.add(blob(mEdge, 0.245, 0.16, 0.47, 0, 0.745, -0.06));
      body.add(blob(mEdge, 0.2, 0.13, 0.15, 0, 0.79, 0.27));
    }
    body.add(blob(mDark, 0.235, 0.15, 0.4, 0, 0.77, -0.08));
  } else if (pat === 'husky') {
    body.add(blob(mDark, 0.2, 0.12, 0.34, 0, 0.8, -0.06));
    // gusto krzno oko vrata
    body.add(blob(mLight, 0.26 * look.fluff, 0.22, 0.17, 0, 0.7, 0.4));
  } else if (pat === 'malinois') {
    body.add(blob(mDark, 0.16, 0.08, 0.3, 0, 0.83, 0.02));
  } else if (pat === 'patch') {
    body.add(blob(mLight, 0.13, 0.15, 0.16, 0.12, 0.66, 0.3));
  } else if (pat === 'mrlja') {
    // „Moj pas”: samo svijetla mrlja sprijeda na prsima (trbuh i šape ostaju u boji tijela)
    body.add(blob(mLight, 0.15, 0.17, 0.09, 0, 0.64, 0.51));
  }

  // vrat
  const neck = new THREE.Mesh(DG.neck, pat === 'husky' ? mLight : mCoat);
  neck.position.set(0, 0.8, 0.4);
  neck.rotation.x = 0.75;
  body.add(neck);

  // glava
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.95, 0.52);
  body.add(headGroup);
  const darkFace = (pat === 'malinois' || pat === 'saddle') && look.face !== 'light';
  const head = blob(mCoat, 0.185, 0.165, 0.18, 0, 0.02, 0, true);
  headGroup.add(head);
  // obrazi (puniji izgled)
  headGroup.add(blob(pat === 'husky' ? mLight : mCoat, 0.11, 0.09, 0.1, -0.1, -0.04, 0.06));
  headGroup.add(blob(pat === 'husky' ? mLight : mCoat, 0.11, 0.09, 0.1, 0.1, -0.04, 0.06));
  if (pat === 'husky') {
    // bijela maska s tamnom "kapom" i crtom između očiju
    headGroup.add(blob(mLight, 0.15, 0.11, 0.1, 0, -0.02, 0.09));
    headGroup.add(blob(mDark, 0.17, 0.08, 0.15, 0, 0.11, -0.01));
    headGroup.add(blob(mDark, 0.03, 0.07, 0.04, 0, 0.09, 0.16));
  }
  // duljina njuške (look.snout, 1 = kao do sada; „Moj pas” je može mijenjati)
  const sn = look.snout || 1;
  const snZ = 0.22 + (sn - 1) * 0.05;
  const snout = new THREE.Mesh(DG.snout, darkFace ? mDark : pat === 'husky' ? mLight : mCoat);
  snout.rotation.x = Math.PI / 2;
  snout.scale.y = sn;
  snout.position.set(0, -0.05, snZ);
  snout.castShadow = true;
  headGroup.add(snout);
  if (!darkFace && pat !== 'husky') headGroup.add(blob(mLight, 0.075, 0.05, 0.1 * sn, 0, -0.09, snZ + 0.01));
  const nose = new THREE.Mesh(DG.nose, mNose);
  nose.scale.set(1, 0.8, 0.8);
  nose.position.set(0, -0.02, snZ + 0.14 * sn);
  headGroup.add(nose);
  const tongue = new THREE.Mesh(DG.tongue, mPink);
  tongue.position.set(0, -0.12, snZ + 0.05 * sn);
  tongue.rotation.x = 0.5;
  tongue.visible = false;
  headGroup.add(tongue);

  // oči: bjeloočnica, šarenica u boji psa, odsjaj (izgledaju živo i djeci simpatično)
  const mIris = basicMat(c.eye);
  const mPupil = basicMat(0x141414);
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(0.082 * sx, 0.055, 0.148);
    const white = new THREE.Mesh(DG.eye, mWhite);
    white.scale.set(1, 1.05, 0.7);
    const iris = new THREE.Mesh(DG.pupil, mIris);
    iris.position.set(0, -0.002, 0.026);
    iris.scale.set(1.05, 1.1, 0.6);
    const pupil = new THREE.Mesh(DG.pupil, mPupil);
    pupil.scale.set(0.55, 0.62, 0.5);
    pupil.position.set(0, -0.002, 0.04);
    const shine = new THREE.Mesh(DG.shine, mWhite);
    shine.position.set(0.012 * sx, 0.014, 0.05);
    eg.add(white, iris, pupil, shine);
    headGroup.add(eg);
    eyes.push(eg);
    // obrva (daje izraz)
    const brow = blob(pat === 'husky' ? mLight : mDark, 0.035, 0.014, 0.02, 0.085 * sx, 0.115, 0.15);
    headGroup.add(brow);
  }

  // uši
  const earSpec = { erect: [0.15, 0.06, 1], big: [0.12, 0.04, 1.25], semi: [0.22, 0.75, 0.95], floppy: [0.55, 1.6, 0.9], fold: [0.3, 0.12, 1.05] }[look.ears] || [0.15, 0.06, 1];
  const makeEar = (sx) => {
    const g = new THREE.Group();
    g.position.set(0.105 * sx, 0.17, -0.02);
    if (look.ears === 'fold') {
      // uho stoji do pola, a vrh se preklopi naprijed (Balto)
      const base = new THREE.Mesh(DG.earBase, mCoat);
      base.position.y = 0.065;
      base.castShadow = true;
      const innerB = new THREE.Mesh(DG.earBaseInner, mPink);
      innerB.position.set(0, 0.06, 0.035);
      const tip = new THREE.Group();
      tip.position.y = 0.13;
      tip.rotation.x = 1.75;
      const tipMesh = new THREE.Mesh(DG.earTip, mEar);
      tipMesh.position.y = 0.06;
      tipMesh.scale.z = 0.55;
      tip.add(tipMesh);
      g.add(base, innerB, tip);
    } else {
      const outer = new THREE.Mesh(DG.ear, mEar);
      outer.position.y = 0.11;
      outer.castShadow = true;
      const inner = new THREE.Mesh(DG.earInner, pat === 'husky' ? mLight : mPink);
      inner.position.set(0, 0.09, 0.03);
      g.add(outer, inner);
    }
    g.rotation.z = -earSpec[0] * sx;
    g.rotation.x = earSpec[1];
    g.scale.setScalar(earSpec[2]);
    g.userData.baseX = earSpec[1];
    return g;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);
  headGroup.add(earL, earR);

  // ogrlica s pločicom
  const collar = new THREE.Mesh(DG.collar, mat(new THREE.Color(accent).getHex()));
  collar.position.set(0, 0.78, 0.38);
  collar.rotation.x = Math.PI / 2 - 0.75;
  body.add(collar);
  const tag = new THREE.Mesh(DG.tag, mat(0xffd166, { emissive: 0x6b4a00, emissiveIntensity: 0.5 }));
  tag.rotation.x = Math.PI / 2;
  tag.position.set(0, 0.66, 0.5);
  body.add(tag);

  // rep od tri dijela; huski ga nosi zavijenog preko leđa
  const tail = new THREE.Group();
  tail.position.set(0, 0.76, -0.5);
  const tailSegs = [];
  const mTail = look.tailColor ? krzno(look.tailColor) : mCoat;
  const tailMat = (i) => (i === 2 && (pat === 'husky' || pat === 'patch') ? mLight : i === 2 && pat !== 'plain' ? mDark : mTail);
  let parent = tail;
  const curl = look.tail === 'curl' ? [0.9, 0.75, 0.7] : look.tail === 'bushy' ? [-0.55, -0.25, -0.15] : [-0.35, -0.25, 0.1];
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group();
    const kratak = look.tail === 'short' ? 0.42 : 1; // kratak rep: isti dijelovi, kraći
    seg.position.z = i === 0 ? 0 : -0.19 * kratak;
    seg.rotation.x = curl[i];
    const m = new THREE.Mesh(DG.tail, tailMat(i));
    m.rotation.x = Math.PI / 2;
    m.position.z = -0.1 * kratak;
    const s = (look.tail === 'bushy' || look.tail === 'curl' ? 1.35 : 1) * (1 - i * 0.08) * look.fluff;
    m.scale.set(s, kratak, s);
    seg.add(m);
    parent.add(seg);
    parent = seg;
    tailSegs.push(seg);
  }
  body.add(tail);

  // noge
  const legs = [];
  const legPos = [
    [-0.14, 0.53, 0.28, 'fl'],
    [0.14, 0.53, 0.28, 'fr'],
    [-0.14, 0.53, -0.32, 'bl'],
    [0.14, 0.53, -0.32, 'br'],
  ];
  const sockMat = pat === 'husky' || pat === 'patch' || pat === 'tuxedo' ? mLight : pat === 'saddle' || pat === 'malinois' ? krzno(c.light) : mCoat;
  for (const [x, y, z, key] of legPos) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    // bedro je dijelom u tijelu, pa noga izlazi iz trupa bez "šava"
    const back = key[0] === 'b';
    const thigh = blob(mCoat, 0.1, back ? 0.17 : 0.14, back ? 0.15 : 0.12, 0, 0.02, back ? -0.03 : 0.01);
    const upper = new THREE.Mesh(DG.leg, mCoat);
    upper.position.y = -0.24;
    upper.castShadow = true;
    const paw = blob(sockMat, 0.08, 0.055, 0.1, 0, -0.475, 0.03, true);
    pivot.add(thigh, upper, paw);
    body.add(pivot);
    legs.push({ pivot, key, paw });
  }

  if (name) {
    const tagSprite = makeNameTag(name, accent);
    tagSprite.position.set(0, 1.5, 0);
    root.add(tagSprite);
    root.userData.tag = tagSprite;
  }

  let phase = 0;
  let tailWag = 0;
  let blink = 2 + Math.random() * 3;
  let earTwitch = 3 + Math.random() * 4;
  let breath = Math.random() * 6;
  const equipBody = new THREE.Group();
  const equipHead = new THREE.Group();
  body.add(equipBody);
  headGroup.add(equipHead);
  const parts = { body, head: headGroup, tail, legs, earL, earR, collar, tag, equipBody, equipHead, tagSprite: root.userData.tag || null };

  root.userData.parts = parts;
  root.userData.type = 'dog';
  root.userData.dogId = dog.id;
  root.userData.size = look.size || 1;
  let rollT = 0;
  let pokret = null; // pokret koji pas upravo izvodi
  let pokretT = 0;
  let podigni = 0; // koliko je tijelo podignuto da šape u pokretu ne propadnu u tlo
  let izlaz = 0; // sekundi mekog povratka u stajanje nakon pokreta
  const vPiv = new THREE.Vector3();

  function trepni(dt) {
    blink -= dt;
    for (const e of eyes) e.scale.y = blink < 0.12 ? 0.15 : 1;
    if (blink < 0) blink = 2.5 + Math.random() * 3.5;
  }

  // nakon salta ili vrtnje kut može biti pun krug: svedi ga da se pas ne odmotava natrag
  function krajPokreta() {
    pokret = null;
    podigni = 0;
    izlaz = 0.4;
    const r = body.rotation;
    const svedi = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    r.set(svedi(r.x), svedi(r.y), svedi(r.z), 'YXZ');
  }

  function pokretUpdate(dt, def) {
    if (pokret !== def) {
      if (pokret) krajPokreta();
      pokret = def;
      pokretT = 0;
    }
    pokretT += dt;
    const p = def.f(pokretT);
    const k = 1 - Math.exp(-dt * (pokretT < 0.2 ? 14 : 26));
    const prema = (o, kljuc, v) => (o[kljuc] += ((v || 0) - o[kljuc]) * k);
    for (const { pivot, key } of legs) prema(pivot.rotation, 'x', p[key]);
    prema(body.rotation, 'x', p.rx);
    prema(body.rotation, 'y', p.ry);
    prema(body.rotation, 'z', p.rz);
    // tijelo se okreće oko zadane točke (kukovi, sredina ili prednje šape), pa ona ostaje na mjestu
    const c = PIVOT[p.piv || 'bok'];
    vPiv.set(c[0], c[1], c[2]).applyEuler(body.rotation);
    const s = look.size;
    prema(body.position, 'x', (c[0] - vPiv.x + (p.x || 0)) * s);
    body.position.y -= podigni;
    prema(body.position, 'y', (c[1] - vPiv.y + (p.y || 0)) * s);
    prema(body.position, 'z', (c[2] - vPiv.z + (p.z || 0)) * s);
    // najniža šapa smije najniže do tla
    let dno = 0;
    for (const { pivot } of legs) {
      const l = pivot.rotation.x;
      vPiv.set(pivot.position.x, pivot.position.y - 0.53 * Math.cos(l), pivot.position.z - 0.53 * Math.sin(l)).applyEuler(body.rotation);
      dno = Math.min(dno, vPiv.y * s + body.position.y);
    }
    podigni = -dno;
    body.position.y += podigni;
    prema(headGroup.rotation, 'x', p.h);
    prema(headGroup.rotation, 'y', p.hy);
    prema(headGroup.rotation, 'z', p.hz);
    tongue.visible = !!p.jezik;
    trepni(dt);
    earL.rotation.x = earL.userData.baseX - (p.hz || 0) * 0.4;
    earR.rotation.x = earR.userData.baseX + (p.hz || 0) * 0.4;
    // faza se zbraja, pa promjena brzine mahanja ne trgne rep
    phase += dt * (p.rep ?? 4.5);
    tail.rotation.y = Math.sin(phase) * (look.tail === 'curl' ? 0.25 : 0.45);
    tailSegs[1].rotation.y = Math.sin(phase - 0.6) * 0.25;
    prema(tail.rotation, 'x', (p.repx || 0) * (look.tail === 'curl' ? 1 : -1));
  }

  function update(dt, state = {}) {
    const { moving = false, running = false, airborne = false, wag = 1, swimming = false } = state;
    const def = !moving && !airborne && !swimming ? POKRET_BY_ID[state.pose] : null;
    const tagS = root.userData.tag;
    if (tagS) tagS.position.y += (1.5 + (def?.visina || 0) * look.size - tagS.position.y) * Math.min(1, dt * 8);
    if (def?.f) {
      pokretUpdate(dt, def);
      return;
    }
    if (pokret) krajPokreta();
    izlaz = Math.max(0, izlaz - dt);
    const kv = Math.min(1, dt * 10);
    body.rotation.y -= body.rotation.y * kv;
    body.position.x -= body.position.x * kv;
    headGroup.rotation.z -= headGroup.rotation.z * kv;
    if (swimming) {
      swimUpdate(dt, moving);
      return;
    }
    const targetAmp = airborne ? 0 : moving ? (running ? 0.9 : 0.55) : 0.04;
    const speedFactor = running ? 14 : 8.5;
    if (moving && !airborne) phase += dt * speedFactor;
    else phase += dt * 2;
    const P = !moving && !airborne ? POSES[state.pose] : null;
    const k = Math.min(1, dt * 10);
    for (const { pivot, key } of legs) {
      // kas: dijagonalni parovi; u trku galop (prednje pa stražnje)
      const offset = running ? (key[0] === 'f' ? 0 : Math.PI * 0.6) + (key[1] === 'r' ? 0.35 : 0) : key === 'fl' || key === 'br' ? 0 : Math.PI;
      let v = Math.sin(phase + offset) * targetAmp;
      if (airborne) v = key[0] === 'f' ? -0.85 : 0.7;
      if (P) v = P.legs[key] + (state.pose === 'paw' && key === 'fr' ? Math.sin(phase * 3) * 0.25 : 0) + (P.dig && key[0] === 'f' ? Math.sin(phase * 10 + (key === 'fl' ? 0 : Math.PI)) * 0.75 : 0);
      pivot.rotation.x += (v - pivot.rotation.x) * (P ? k : Math.min(1, dt * 16));
    }
    const bob = moving && !airborne ? Math.abs(Math.sin(phase)) * (running ? 0.06 : 0.028) : 0;
    breath += dt * (running ? 6 : 2.2);
    torso.scale.x = 1.02 * look.fluff * (1 + Math.sin(breath) * 0.018);
    const rxT = P ? P.rx : airborne ? -0.12 : moving ? (running ? -0.05 : -0.02) : 0;
    body.rotation.x += (rxT - body.rotation.x) * Math.min(1, dt * 8);
    // tijelo se okreće oko kukova, pa stražnjica ostaje na mjestu kad pas sjedne
    const s = look.size;
    const a = body.rotation.x;
    const hy = 0.5 * s;
    const hz = -0.3 * s;
    const yT = (P ? hy - (hy * Math.cos(a) - hz * Math.sin(a)) + P.y * s : 0) + bob;
    const zT = P ? hz - (hy * Math.sin(a) + hz * Math.cos(a)) : 0;
    body.position.y += (yT - body.position.y) * (P || izlaz ? k : 1);
    body.position.z += (zT - body.position.z) * k;
    if (P && P.roll) {
      rollT += dt;
      body.rotation.z = ((rollT % 1.3) / 1.3) * Math.PI * 2;
    } else {
      rollT = 0;
      body.rotation.z += (0 - body.rotation.z) * k;
    }
    const headT = P ? P.head : Math.sin(phase * 0.5) * (moving ? 0.05 : 0.025) + (running ? 0.12 : 0);
    headGroup.rotation.x += (headT - headGroup.rotation.x) * (P || izlaz ? k : 1);
    headGroup.rotation.y += ((moving || P ? 0 : Math.sin(breath * 0.21) * 0.25) - headGroup.rotation.y) * Math.min(1, dt * 2);
    tongue.visible = running || state.pose === 'paw' || state.pose === 'sit' || (!moving && Math.sin(breath * 0.13) > 0.6);
    // treptanje
    trepni(dt);
    // uši se trznu
    earTwitch -= dt;
    const tw = earTwitch < 0.18 ? Math.sin((earTwitch / 0.18) * Math.PI) * 0.35 : 0;
    earL.rotation.x = earL.userData.baseX - tw + (running ? 0.35 : 0);
    earR.rotation.x = earR.userData.baseX + (running ? 0.35 : 0);
    if (earTwitch < 0) earTwitch = 3 + Math.random() * 5;
    // rep maše (brže kad je pas veseo i kreće se)
    tailWag += ((moving || state.pose === 'paw' || state.pose === 'roll' ? wag * 9 : wag * 4.5) - tailWag) * Math.min(1, dt * 3);
    const t = performance.now() / 1000;
    tail.rotation.y = Math.sin(t * tailWag) * (look.tail === 'curl' ? 0.25 : 0.45);
    tailSegs[1].rotation.y = Math.sin(t * tailWag - 0.6) * 0.25;
    tail.rotation.x = (airborne ? 0.3 : 0) + Math.sin(t * tailWag * 0.8) * 0.06;
  }

  // Pseće plivanje: tijelo napola u vodi, njuška gore, prednje šape veslaju
  // naizmjence, stražnje se odguruju, rep pluta ravno iza.
  function swimUpdate(dt, moving) {
    phase += dt * (moving ? 9.5 : 5.5);
    const k = Math.min(1, dt * 10);
    for (const { pivot, key } of legs) {
      const side = key[1] === 'r' ? Math.PI : 0;
      const v = key[0] === 'f'
        ? -0.75 + Math.sin(phase + side) * 0.62
        : 0.55 + Math.sin(phase + side + Math.PI / 2) * (moving ? 0.42 : 0.25);
      pivot.rotation.x += (v - pivot.rotation.x) * Math.min(1, dt * 18);
    }
    breath += dt * 3;
    torso.scale.x = 1.02 * look.fluff * (1 + Math.sin(breath) * 0.012);
    body.rotation.x += (-0.3 - body.rotation.x) * k;
    body.rotation.z += (Math.sin(phase) * 0.05 - body.rotation.z) * k;
    body.position.y += (Math.sin(phase * 2) * 0.015 - body.position.y) * k;
    body.position.z += (0 - body.position.z) * k;
    headGroup.rotation.x += (-0.28 + Math.sin(phase * 2) * 0.03 - headGroup.rotation.x) * k;
    headGroup.rotation.y += (0 - headGroup.rotation.y) * k;
    tongue.visible = false;
    trepni(dt);
    earL.rotation.x = earL.userData.baseX + 0.3;
    earR.rotation.x = earR.userData.baseX + 0.3;
    const t = performance.now() / 1000;
    tail.rotation.y = Math.sin(t * 3) * 0.18;
    tailSegs[1].rotation.y = Math.sin(t * 3 - 0.6) * 0.12;
    tail.rotation.x = -0.25 + Math.sin(t * 2) * 0.04;
  }

  root.userData.update = update;
  return root;
}

// ------------------------------------------------------------------ IMENSKA PLOČICA
export function makeNameTag(text, color = '#ffce7a') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const dpr = 2;
  const font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  canvas.width = w * dpr;
  canvas.height = 60 * dpr;
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  c.font = font;
  c.textBaseline = 'middle';
  const r = 16;
  c.fillStyle = 'rgba(12,10,8,0.72)';
  roundRect(c, 1, 1, w - 2, 58, r);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 2;
  roundRect(c, 1, 1, w - 2, 58, r);
  c.stroke();
  c.fillStyle = '#f7efe2';
  c.textAlign = 'center';
  c.fillText(text, w / 2, 31);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set((w / 60) * 0.46, 0.46, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ------------------------------------------------------------------ MARKER (quest)
export function makeMarker(kind = '!', color = '#f2a541') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 160;
  const c = canvas.getContext('2d');
  c.clearRect(0, 0, 128, 160);
  c.beginPath();
  c.arc(64, 62, 46, 0, Math.PI * 2);
  c.fillStyle = 'rgba(14,12,10,0.82)';
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = color;
  c.stroke();
  c.beginPath();
  c.moveTo(64, 100);
  c.lineTo(78, 100);
  c.lineTo(64, 126);
  c.lineTo(50, 100);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  c.fillStyle = color;
  c.font = '900 58px "Segoe UI", system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(kind, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  sprite.scale.set(1.05, 1.3, 1);
  sprite.renderOrder = 21;
  sprite.userData.baseY = 0;
  return sprite;
}

// ------------------------------------------------------------------ MAČKA
export function createCat(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(l.fur || 0x9a9a9a);
  const light = mat(l.light || 0xe8e4dc);
  const eyeM = basicMat(l.eye || 0x86d06a);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.2, 0.24, 0.3);
  torso.position.set(0, 0.34, 0);
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.18, 0.16, 0.22, light, 0, 0.3, 0.16));

  const headG = new THREE.Group();
  headG.position.set(0, 0.6, 0.12);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.setScalar(0.17);
  headG.add(head);
  for (const x of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), fur);
    ear.position.set(x, 0.15, 0);
    ear.rotation.z = x > 0 ? -0.2 : 0.2;
    headG.add(ear);
    const eye = new THREE.Mesh(GEO.eye, eyeM);
    eye.scale.set(1.15, 1.3, 0.8);
    eye.position.set(x * 0.55, 0.015, 0.155);
    headG.add(eye);
  }
  const noseCat = new THREE.Mesh(GEO.sphere, mat(0xe59aa0));
  noseCat.scale.set(0.025, 0.02, 0.02);
  noseCat.position.set(0, -0.04, 0.17);
  headG.add(noseCat);

  const tail = new THREE.Group();
  tail.position.set(0, 0.3, -0.24);
  let prev = tail;
  for (let i = 0; i < 3; i++) {
    const seg = box(0.055, 0.055, 0.18, fur, 0, 0, -0.09);
    if (i > 0) {
      const g = new THREE.Group();
      g.position.z = -0.17;
      g.add(seg);
      prev.add(g);
      prev = g;
    } else {
      tail.add(seg);
      const g = new THREE.Group();
      g.position.z = -0.17;
      tail.add(g);
      prev = g;
    }
    prev.rotation.x = 0.4;
  }
  body.add(tail);

  for (const [x, z] of [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.16], [0.1, -0.16]]) {
    body.add(box(0.07, 0.24, 0.08, fur, x, 0.12, z));
  }

  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 1.6) * 0.008;
    headG.rotation.y = Math.sin(t * 0.5) * 0.2;
    tail.rotation.y = Math.sin(t * 1.2) * 0.25;
  };
  return root;
}

// ------------------------------------------------------------------ PAPIGA
export function createParrot(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  // stalak
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.15, 8), mat(0x6b5236));
  pole.position.y = 0.58;
  pole.castShadow = true;
  root.add(pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.09, 12), mat(0x5c4830));
  base.position.y = 0.05;
  root.add(base);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 8), mat(0x7a6040));
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 1.13;
  root.add(bar);

  const bird = new THREE.Group();
  bird.position.y = 1.18;
  root.add(bird);
  const green = mat(l.body || 0x4caf50);
  const wing = mat(l.wing || 0x2d7d46);
  const yellow = mat(l.head || 0xf2d04b);

  const b = new THREE.Mesh(GEO.sphere, green);
  b.scale.set(0.13, 0.17, 0.14);
  b.position.y = 0.14;
  bird.add(b);
  const head = new THREE.Mesh(GEO.sphere, yellow);
  head.scale.set(0.1, 0.11, 0.1);
  head.position.set(0, 0.3, 0.06);
  bird.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), mat(l.beak || 0xe08a2e));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.28, 0.17);
  bird.add(beak);
  for (const x of [-0.052, 0.052]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1a1a));
    eye.scale.setScalar(0.55);
    eye.position.set(x, 0.32, 0.135);
    bird.add(eye);
  }
  for (const x of [-0.115, 0.115]) {
    const w = new THREE.Mesh(GEO.sphere, wing);
    w.scale.set(0.05, 0.13, 0.09);
    w.position.set(x, 0.16, 0);
    bird.add(w);
  }
  const tailF = box(0.05, 0.03, 0.28, mat(l.beak || 0xe08a2e), 0, 0.07, -0.16);
  tailF.rotation.x = 0.3;
  bird.add(tailF);

  root.userData.update = (dt, t) => {
    bird.position.y = 1.18 + Math.sin(t * 2.2) * 0.02;
    bird.rotation.y = Math.sin(t * 0.7) * 0.5;
    bird.rotation.z = Math.sin(t * 1.7) * 0.04;
  };
  return root;
}

// ------------------------------------------------------------------ ZEC
export function createRabbit(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(l.fur || 0xb08a63);
  const light = mat(l.light || 0xefe3d2);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.21, 0.23, 0.24);
  torso.position.y = 0.28;
  torso.castShadow = true;
  body.add(torso);
  body.add(box(0.2, 0.2, 0.14, light, 0, 0.26, 0.13));

  const headG = new THREE.Group();
  headG.position.set(0, 0.5, 0.1);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.set(0.15, 0.15, 0.16);
  headG.add(head);
  const nose = new THREE.Mesh(GEO.sphere, mat(0xe0a0a0));
  nose.scale.set(0.03, 0.025, 0.025);
  nose.position.set(0, -0.03, 0.155);
  headG.add(nose);
  for (const x of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x2a1f18));
    eye.scale.setScalar(0.9);
    eye.position.set(x, 0.03, 0.14);
    headG.add(eye);
    const ear = box(0.07, 0.34, 0.05, fur, x * 1.1, 0.3, -0.02);
    ear.rotation.x = -0.1;
    ear.rotation.z = x > 0 ? -0.12 : 0.12;
    headG.add(ear);
    const inner = box(0.04, 0.26, 0.02, mat(0xe8b7b7), x * 1.1, 0.3, 0.012);
    inner.rotation.copy(ear.rotation);
    headG.add(inner);
  }
  const tail = new THREE.Mesh(GEO.sphere, light);
  tail.scale.setScalar(0.08);
  tail.position.set(0, 0.26, -0.22);
  body.add(tail);

  root.userData.update = (dt, t) => {
    body.position.y = Math.sin(t * 2.4) * 0.012;
    headG.rotation.y = Math.sin(t * 0.9) * 0.35;
    headG.rotation.z = Math.sin(t * 1.6) * 0.05;
  };
  return root;
}

// ------------------------------------------------------------------ KONJ

// ------------------------------------------------------------------ NPC factory
export function createNPC(npc) {
  let model;
  switch (npc.kind) {
    case 'cat':
      model = createCat(npc);
      break;
    case 'parrot':
      model = createParrot(npc);
      break;
    case 'rabbit':
      model = createRabbit(npc);
      break;
    case 'horse':
      model = createHorse(npc);
      break;
    case 'owl':
      model = createOwl(npc);
      break;
    case 'dog':
      model = createDog(npc.dogDef || npc.dogId || 'koda');
      break;
    case 'biker':
      model = createBiker(npc);
      break;
    default:
      model = createHuman(npc);
  }
  model.position.set(npc.x, npc.y || 0, npc.z);
  model.rotation.y = npc.ry ?? 0;
  if (npc.scale) model.scale.setScalar(npc.scale); // dijete (mali Ivo)
  return model;
}

// ------------------------------------------------------------------ TRAG ŠAPICA
// Dva para otisaka u smjeru kretanja. Prvi (aktivni) otisak svijetli i lagano pulsira.
const PAW = {
  pad: new THREE.CircleGeometry(0.17, 14),
  toe: new THREE.CircleGeometry(0.07, 10),
  ring: new THREE.RingGeometry(0.75, 0.95, 28),
  wisp: new THREE.CylinderGeometry(0.05, 0.16, 1.8, 8, 1, true),
};
export function createPawTrail(dir = 0, active = false) {
  const g = new THREE.Group();
  const color = active ? 0x8ff0ff : 0xb5e6f0;
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: active ? 0.95 : 0.55, depthWrite: false });
  const prints = new THREE.Group();
  prints.rotation.y = dir;
  for (const [x, z] of [[-0.24, -0.5], [0.24, 0.45]]) {
    const pr = new THREE.Group();
    pr.position.set(x, 0, z);
    const pad = new THREE.Mesh(PAW.pad, m);
    pad.rotation.x = -Math.PI / 2;
    pad.scale.set(1, 0.85, 1);
    pr.add(pad);
    for (const [tx, tz] of [[-0.15, 0.18], [-0.055, 0.26], [0.055, 0.26], [0.15, 0.18]]) {
      const t = new THREE.Mesh(PAW.toe, m);
      t.rotation.x = -Math.PI / 2;
      t.position.set(tx, 0.002, tz);
      pr.add(t);
    }
    prints.add(pr);
  }
  g.add(prints);
  if (active) {
    const ring = new THREE.Mesh(PAW.ring, new THREE.MeshBasicMaterial({ color: 0x7fe0ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    g.add(ring);
    g.userData.ring = ring;
    // tanki pramen mirisa iznad otiska, vidi se i iz daljine
    const wisp = new THREE.Mesh(PAW.wisp, new THREE.MeshBasicMaterial({ color: 0xaef0ff, transparent: true, opacity: 0.35, depthWrite: false }));
    wisp.position.y = 0.9;
    g.add(wisp);
  }
  g.userData.mat = m;
  g.userData.active = active;
  return g;
}

// ------------------------------------------------------------------ SJENA
export function createShadow() {
  const root = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x14101a, transparent: true, opacity: 0.88 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x8a4bff, transparent: true, opacity: 0.35 });
  const body = new THREE.Mesh(GEO.sphere, dark);
  body.scale.set(0.55, 0.8, 0.55);
  body.position.y = 0.6;
  root.add(body);
  const wisp1 = new THREE.Mesh(GEO.sphere, glow);
  wisp1.scale.set(0.3, 0.5, 0.3);
  wisp1.position.set(0.3, 0.4, 0);
  root.add(wisp1);
  const wisp2 = wisp1.clone();
  wisp2.position.set(-0.3, 0.55, 0.1);
  root.add(wisp2);
  const eyeM = new THREE.MeshBasicMaterial({ color: 0xff5d4a });
  for (const x of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(GEO.sphere, eyeM);
    eye.scale.setScalar(0.075);
    eye.position.set(x, 0.78, 0.44);
    root.add(eye);
  }
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.7, 20), new THREE.MeshBasicMaterial({ color: 0x7a4bff, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.04;
  root.add(aura);
  root.userData.update = (dt, t) => {
    body.position.y = 0.6 + Math.sin(t * 2) * 0.08;
    wisp1.position.y = 0.4 + Math.cos(t * 2.3) * 0.1;
    wisp2.position.y = 0.55 + Math.sin(t * 1.7) * 0.12;
    root.rotation.y += dt * 0.4;
    aura.scale.setScalar(1 + Math.sin(t * 3) * 0.08);
  };
  return root;
}

// ------------------------------------------------------------------ PREDMETI
export function createBone() {
  const g = new THREE.Group();
  const m = mat(0xf0e3c2, { emissive: 0x3a2c10, emissiveIntensity: 0.35 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.25, 8), m);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  for (const [x, y] of [[-0.13, 0.05], [-0.13, -0.05], [0.13, 0.05], [0.13, -0.05]]) {
    const knob = new THREE.Mesh(GEO.sphere, m);
    knob.scale.setScalar(0.05);
    knob.position.set(x, y, 0);
    g.add(knob);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 16), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.02;
  g.add(halo);
  g.userData.type = 'bone';
  return g;
}

export function createItem(kind) {
  const g = new THREE.Group();
  const gold = mat(0xffd166, { emissive: 0x4a3200, emissiveIntensity: 0.5 });
  switch (kind) {
    case 'naočale': {
      for (const x of [-0.09, 0.09]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 6, 14), gold);
        ring.position.x = x;
        g.add(ring);
      }
      const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), gold);
      bridge.rotation.z = Math.PI / 2;
      g.add(bridge);
      break;
    }
    case 'zvonce': {
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 10), gold);
      bell.position.y = -0.02;
      g.add(bell);
      const ball = new THREE.Mesh(GEO.sphere, mat(0xfff3cf));
      ball.scale.setScalar(0.035);
      ball.position.y = -0.09;
      g.add(ball);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 5, 10), gold);
      loop.position.y = 0.08;
      g.add(loop);
      break;
    }
    case 'čvor': {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.09, 0.026, 40, 6), mat(0xcf9d63));
      knot.rotation.x = 0.8;
      g.add(knot);
      break;
    }
    case 'ključ': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), gold);
      g.add(ring);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.2, 6), gold);
      shaft.position.y = -0.15;
      g.add(shaft);
      const tooth = box(0.06, 0.03, 0.02, gold, 0.035, -0.23, 0);
      g.add(tooth);
      break;
    }
    case 'jabuka': {
      const apple = new THREE.Mesh(GEO.sphere, mat(0xd93a3a, { emissive: 0x330808, emissiveIntensity: 0.3 }));
      apple.scale.setScalar(0.11);
      g.add(apple);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 5), mat(0x4a3a24));
      stem.position.y = 0.12;
      g.add(stem);
      const leaf = box(0.07, 0.01, 0.04, mat(0x4f8a3f), 0.05, 0.13, 0);
      g.add(leaf);
      break;
    }
    case 'mrkva': {
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 8), mat(0xe8822f));
      root.rotation.x = Math.PI;
      root.position.y = 0.05;
      g.add(root);
      for (let i = 0; i < 3; i++) {
        const leaf = box(0.02, 0.16, 0.02, mat(0x4f8a3f), (i - 1) * 0.03, 0.24, 0);
        leaf.rotation.z = (i - 1) * 0.3;
        g.add(leaf);
      }
      break;
    }
    case 'tartuf': {
      // kvrgav tamni gomoljak
      const tm = mat(0x3b2a20);
      for (const [x, y, z, r] of [[0, 0, 0, 0.1], [0.06, 0.03, 0.02, 0.07], [-0.05, 0.02, -0.03, 0.065], [0.01, 0.07, -0.02, 0.06]]) {
        const b = new THREE.Mesh(GEO.sphere, tm);
        b.scale.setScalar(r);
        b.position.set(x, y, z);
        g.add(b);
      }
      break;
    }
    case 'grozd': {
      const gm = mat(0x6b3f8a);
      for (let i = 0; i < 9; i++) {
        const b = new THREE.Mesh(GEO.sphere, gm);
        b.scale.setScalar(0.045);
        const row = Math.floor(i / 3);
        b.position.set(((i % 3) - 1) * 0.05 * (1 - row * 0.25), 0.1 - row * 0.06, (i % 2) * 0.02);
        g.add(b);
      }
      const leaf = box(0.12, 0.01, 0.1, mat(0x4f8a3f), 0, 0.16, 0);
      g.add(leaf);
      break;
    }
    case 'jaje': {
      const egg = new THREE.Mesh(GEO.sphere, mat(0xf4ead8));
      egg.scale.set(0.07, 0.095, 0.07);
      g.add(egg);
      break;
    }
    default: {
      const orb = new THREE.Mesh(GEO.sphere, gold);
      orb.scale.setScalar(0.09);
      g.add(orb);
    }
  }
  return g;
}

// Mjesto questa: krug na tlu, snop svjetla i sam predmet (predmeti.js). Veći predmeti stoje
// na tlu, manji lebde i vrte se. `kopa`: predmet je još u zemlji, vidi se samo humak.
export function createSpotMarker(kind, radiusColor = 0xffce7a, { kopa = false } = {}) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.76, 28),
    new THREE.MeshBasicMaterial({ color: radiusColor, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);
  g.add(stvoriSnop(radiusColor));
  g.userData.ring = ring;
  if (kopa) {
    g.add(stvoriHumak());
    return g;
  }
  const p = stvoriPredmet(kind);
  if (p?.tlo) {
    if (!/^(lampion|plakat)/.test(kind)) p.grupa.scale.setScalar(1.3);
    g.add(p.grupa);
    return g;
  }
  const itemWrap = new THREE.Group();
  const item = p ? p.grupa : createItem(kind);
  item.scale.setScalar(p ? 1.8 : 2.3);
  itemWrap.add(item);
  itemWrap.position.y = 1.15; // iznad psa, da ga ne zakloni kad stane u krug
  g.add(itemWrap);
  g.userData.spin = itemWrap;
  return g;
}

export function createBeacon(color = 0xffce7a) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.6, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.y = 4;
  g.add(beam);
  g.userData.update = (dt, t) => {
    ring.scale.setScalar(1 + Math.sin(t * 2.5) * 0.06);
    beam.material.opacity = 0.08 + Math.sin(t * 2) * 0.04;
  };
  return g;
}

// ------------------------------------------------------------------ SOVA
export function createOwl(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.5, 10), mat(0x6b5236));
  stump.position.y = 0.25;
  stump.castShadow = true;
  root.add(stump);
  const body = new THREE.Group();
  body.position.y = 0.5;
  root.add(body);
  const feathers = mat(l.feathers || 0x8a7a5e);
  const light = mat(l.light || 0xe8ddc0);
  const eyeM = basicMat(l.eye || 0xffce56);

  const torso = new THREE.Mesh(GEO.sphere, feathers);
  torso.scale.set(0.46, 0.56, 0.42);
  torso.position.y = 0.45;
  torso.castShadow = true;
  body.add(torso);
  const belly = new THREE.Mesh(GEO.sphere, light);
  belly.scale.set(0.32, 0.4, 0.12);
  belly.position.set(0, 0.4, 0.34);
  body.add(belly);

  const headG = new THREE.Group();
  headG.position.set(0, 1.02, 0);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, feathers);
  head.scale.set(0.42, 0.38, 0.4);
  head.castShadow = true;
  headG.add(head);
  for (const x of [-0.18, 0.18]) {
    const eye = new THREE.Mesh(GEO.sphere, eyeM);
    eye.scale.set(0.16, 0.17, 0.1);
    eye.position.set(x, 0.02, 0.34);
    headG.add(eye);
    const pupil = new THREE.Mesh(GEO.sphere, basicMat(0x1a1410));
    pupil.scale.set(0.07, 0.08, 0.06);
    pupil.position.set(x, 0.02, 0.42);
    headG.add(pupil);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), light);
    disc.position.set(x, 0.02, 0.33);
    headG.add(disc);
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 4), feathers);
    tuft.position.set(x * 0.9, 0.34, 0);
    tuft.rotation.z = x > 0 ? -0.3 : 0.3;
    headG.add(tuft);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), mat(0xd9a441));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.1, 0.42);
  headG.add(beak);
  const wingL = new THREE.Mesh(GEO.sphere, mat(0x6b5c44));
  wingL.scale.set(0.08, 0.34, 0.2);
  wingL.position.set(-0.44, 0.48, 0);
  wingL.rotation.z = 0.2;
  body.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.44;
  wingR.rotation.z = -0.2;
  body.add(wingR);
  const tail = box(0.3, 0.08, 0.36, feathers, 0, 0.22, -0.4);
  tail.rotation.x = -0.4;
  body.add(tail);

  root.userData.update = (dt, t) => {
    headG.rotation.y = Math.sin(t * 0.6) * 0.28;
    headG.rotation.z = Math.sin(t * 0.9) * 0.04;
    body.position.y = 0.5 + Math.sin(t * 1.2) * 0.01;
  };
  return root;
}

// ------------------------------------------------------------------ OPREMA NA PSU
const EQUIP_COLORS = {
  collar_rope: 0x9c7a4a, collar_silver: 0xd9dde3, collar_bells: 0xb03a3a,
  vest_rain: 0x3f7fb0, vest_pockets: 0x8a6b45, vest_reflect: 0xf2d04b,
  hat_fisher: 0x5c6f4a, hat_helmet: 0xd9a441, hat_cap: 0xc4553f,
  glasses_read: 0x2b2b2b, glasses_sun: 0x2a2a2a, glasses_magnify: 0x9bd6e8,
  boots_rubber: 0x2f6f4a, boots_sneakers: 0xf2f2f2, boots_hiking: 0x6b4a2f,
  vest_azil: 0xe07a3f, collar_heart: 0xe8b93a, hat_straw: 0xe3c77a,
  charm_acorn: 0xd9a441, charm_clover: 0x5ec45e, charm_compass: 0x5fb8ff, charm_coin: 0xf2c14e,
  charm_shell: 0xf4d6c8, charm_horseshoe: 0xb8b8c0, charm_truffle: 0x7a5236, charm_star: 0xffd84a,
  collar_pletena: 0xc98d63, boots_cavlici: 0x4a4038, vest_kozni: 0x8a5a32, hat_vjetar: 0x5fb3a5,
  glasses_kristal: 0x9fe3ff, charm_zvoncic: 0xffe27a, collar_majstor: 0xffb02e,
  hat_oblak: 0xf4f8ff, boots_vrt: 0x5f9a3a, collar_copor: 0x7a5cff, vest_cuvar: 0x5f6fd0, glasses_magla: 0xa9c4ff, charm_srce: 0xffd23f,
  charm_krijesnica: 0xc8f58a, vest_medvjed: 0x8a5f3e, hat_list: 0x6f9a3a, glasses_duga: 0xe05ab0, hat_rudar: 0xf0b030,
  collar_skoljka: 0xf4d6c8, boots_vjetar: 0x9fd8e8, charm_vila: 0xe05ab0, boots_led: 0xbfe9f7, hat_srce: 0xb070ff,
  hat_strojovoda: 0x1f2a3a, charm_marsonija: 0xe3b84a, glasses_dalekozor: 0x2f5d7a,
  charm_putokaz: 0xfff0a0, boots_munja: 0xffd23f, vest_zvjezdani: 0x3b3f8f, hat_kruna: 0xffc62e, collar_cuvar: 0x38c7d6,
};

export function updateDogEquipment(root, oprema = {}) {
  const p = root.userData.parts;
  if (!p || !p.equipBody) return;
  // nađeni predmet: oblik i boja osnove, a od epskog naviše i sjaj u boji rijetkosti
  const equipped = {};
  const boje = {};
  const sjaj = {};
  for (const [slot, v] of Object.entries(oprema)) {
    if (!v) continue;
    const { id, sjaj: s, jacina } = citajIzgled(v);
    const o = Object.hasOwn(OSNOVE, id) ? OSNOVE[id] : null;
    equipped[slot] = o ? o.oblik : id;
    boje[slot] = o ? o.boja : EQUIP_COLORS[id];
    if (s) sjaj[slot] = { emissive: s, emissiveIntensity: jacina };
  }
  p.equipBody.clear();
  p.equipHead.clear();
  for (const leg of p.legs) {
    if (leg.boot) {
      leg.pivot.remove(leg.boot);
      leg.boot = null;
    }
  }

  if (equipped.collar) {
    const color = boje.collar || 0xc4553f;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.045, 6, 16), mat(color, sjaj.collar));
    ring.position.set(0, 0.77, 0.355);
    ring.rotation.x = -0.3;
    p.equipBody.add(ring);
    if (equipped.collar === 'collar_bells') {
      for (const x of [-0.14, 0.14]) {
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mat(0xf2c14e, { emissive: 0x4a3200, emissiveIntensity: 0.4 }));
        bell.position.set(x, 0.63, 0.5);
        p.equipBody.add(bell);
      }
    } else {
      const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), mat(0xf2c14e));
      tag.rotation.x = Math.PI / 2;
      tag.position.set(0, 0.63, 0.5);
      p.equipBody.add(tag);
    }
  }

  if (equipped.charm) {
    // privjesak visi ispod ogrlice i lagano svijetli
    const color = boje.charm || 0xffd36b;
    const charm = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), mat(color, sjaj.charm || { emissive: color, emissiveIntensity: 0.35 }));
    charm.position.set(0, 0.56, 0.52);
    p.equipBody.add(charm);
  }

  if (equipped.vest) {
    const color = boje.vest || 0x8a6b45;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.36, 0.62), mat(color, sjaj.vest));
    vest.position.set(0, 0.63, 0.02);
    vest.castShadow = true;
    p.equipBody.add(vest);
    const stripe = box(0.55, 0.07, 0.63, mat(0xf7f0e0), 0, 0.7, 0.02);
    p.equipBody.add(stripe);
    if (equipped.vest === 'vest_pockets') {
      for (const x of [-0.16, 0.16]) {
        const pocket = box(0.16, 0.12, 0.04, mat(0x6b5238), x, 0.55, 0.34);
        p.equipBody.add(pocket);
      }
    }
    if (equipped.vest === 'vest_reflect') {
      const band = box(0.56, 0.06, 0.64, mat(0xf2f2f2, { emissive: 0x666666, emissiveIntensity: 0.5 }), 0, 0.58, 0.02);
      p.equipBody.add(band);
    }
  }

  if (equipped.hat) {
    const color = boje.hat || 0x5c6f4a;
    if (equipped.hat === 'hat_fisher') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.03, 12), mat(color, sjaj.hat));
      brim.position.set(0, 0.26, 0.0);
      p.equipHead.add(brim);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 12), mat(color, sjaj.hat));
      crown.position.set(0, 0.36, 0);
      p.equipHead.add(crown);
    } else if (equipped.hat === 'hat_straw') {
      // široki slamnati šešir s trakom
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.03, 16), mat(color, sjaj.hat));
      brim.position.set(0, 0.25, 0);
      p.equipHead.add(brim);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 14), mat(color, sjaj.hat));
      crown.position.set(0, 0.34, 0);
      p.equipHead.add(crown);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 14), mat(0xc4553f));
      band.position.set(0, 0.29, 0);
      p.equipHead.add(band);
    } else if (equipped.hat === 'hat_helmet') {
      const helm = new THREE.Mesh(GEO.sphere, mat(color, sjaj.hat));
      helm.scale.set(0.26, 0.18, 0.26);
      helm.position.set(0, 0.24, 0);
      p.equipHead.add(helm);
      const strap = box(0.02, 0.16, 0.02, mat(0x3a3028), -0.22, 0.1, 0.12);
      p.equipHead.add(strap);
    } else {
      const visor = box(0.38, 0.03, 0.24, mat(color, sjaj.hat), 0, 0.19, 0.12);
      p.equipHead.add(visor);
      const crown = new THREE.Mesh(GEO.sphere, mat(color, sjaj.hat));
      crown.scale.set(0.21, 0.14, 0.21);
      crown.position.set(0, 0.25, 0);
      p.equipHead.add(crown);
    }
  }

  if (equipped.glasses) {
    const lensColor = Object.hasOwn(OSNOVE, citajIzgled(oprema.glasses).id) ? boje.glasses : equipped.glasses === 'glasses_magnify' ? 0xbfeaf5 : 0x26323a;
    const okvir = sjaj.glasses || {};
    for (const x of [-0.09, 0.09]) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 6, 14), mat(0x24201b, okvir));
      frame.position.set(x, 0.065, 0.195);
      p.equipHead.add(frame);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.066, 14), new THREE.MeshLambertMaterial({ color: lensColor, transparent: true, opacity: 0.55 }));
      lens.position.set(x, 0.065, 0.196);
      p.equipHead.add(lens);
    }
    const bridge = box(0.06, 0.012, 0.012, mat(0x24201b, okvir), 0, 0.065, 0.2);
    p.equipHead.add(bridge);
  }

  if (equipped.boots) {
    const color = boje.boots || 0x2f6f4a;
    for (const leg of p.legs) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.23), mat(color, sjaj.boots));
      boot.position.set(0, -0.46, 0.03);
      boot.castShadow = true;
      leg.pivot.add(boot);
      leg.boot = boot;
    }
  }
}

// ------------------------------------------------------------------ ŠKRINJA / POSLASTICA / OBRUČ
export function createChest() {
  const g = new THREE.Group();
  const wood = mat(0x7a5636);
  const gold = mat(0xd9b04a, { emissive: 0x3a2a00, emissiveIntensity: 0.3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.68), wood);
  base.position.y = 0.28;
  base.castShadow = true;
  g.add(base);
  for (const x of [-0.32, 0.32]) {
    const band = box(0.06, 0.54, 0.72, gold, x, 0.28, 0);
    g.add(band);
  }
  const lid = new THREE.Group();
  lid.position.set(0, 0.53, -0.34);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.16, 0.7), wood);
  lidMesh.position.set(0, 0.08, 0.34);
  lidMesh.castShadow = true;
  lid.add(lidMesh);
  const lock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.08), gold);
  lock.position.set(0, 0.0, 0.69);
  g.add(lock);
  g.add(lid);
  g.userData.lid = lid;
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 24), new THREE.MeshBasicMaterial({ color: 0xffce7a, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.03;
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

const TREAT_COLORS = {
  kolacic: 0xd9a441, riblja: 0x7fc5d0, buhtla: 0xe8c99b, medenjak: 0xc98b3f, suseno: 0xb05a3a, zvjezdica: 0xffe066,
};
export function createTreat(treatId) {
  const g = new THREE.Group();
  const color = TREAT_COLORS[treatId] || 0xffce7a;
  const m = mat(color, { emissive: color, emissiveIntensity: 0.18 });
  if (treatId === 'riblja') {
    const body = new THREE.Mesh(GEO.sphere, m);
    body.scale.set(0.16, 0.09, 0.3);
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 4), m);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -0.28;
    g.add(tail);
  } else if (treatId === 'zvjezdica') {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), m);
    star.position.y = 0.18;
    g.add(star);
  } else if (treatId === 'kolacic') {
    const cookie = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 12), m);
    cookie.rotation.x = Math.PI / 2;
    cookie.position.y = 0.2;
    g.add(cookie);
    for (const [x, y] of [[-0.06, 0.04], [0.06, -0.03], [0.02, 0.08]]) {
      const chip = new THREE.Mesh(GEO.sphere, mat(0x4a3020));
      chip.scale.setScalar(0.025);
      chip.position.set(x, 0.2 + y, 0.04);
      g.add(chip);
    }
  } else if (treatId === 'buhtla') {
    const bun = new THREE.Mesh(GEO.sphere, m);
    bun.scale.set(0.15, 0.13, 0.15);
    bun.position.y = 0.2;
    g.add(bun);
    const jam = new THREE.Mesh(GEO.sphere, mat(0xc4553f));
    jam.scale.set(0.06, 0.03, 0.06);
    jam.position.y = 0.32;
    g.add(jam);
  } else if (treatId === 'medenjak') {
    const cake = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.18), m);
    cake.position.y = 0.2;
    g.add(cake);
  } else {
    const meat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.18), m);
    meat.position.y = 0.2;
    g.add(meat);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 18), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.03;
  g.add(halo);
  g.userData.halo = halo;
  return g;
}

export function createHoop(index = 0) {
  const colors = [0xffce7a, 0x7ac77d, 0x6fc3ff, 0xff8a65, 0xd28dff];
  const color = colors[index % colors.length];
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.11, 8, 22), new THREE.MeshBasicMaterial({ color }));
  ring.position.y = 1.8;
  g.add(ring);
  const glow = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.24, 8, 22), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18 }));
  glow.position.y = 1.8;
  g.add(glow);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 6), mat(0x5a432c));
  post.position.set(1.2, 0.35, 0);
  g.add(post);
  g.userData.ring = ring;
  g.userData.index = index;
  return g;
}

// Zastavica utrke s brojem; aktivna blješti, prijeđene postanu zelene
export function createRaceFlag(num = 1, finish = false) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 8), mat(0xf2efe8));
  pole.position.y = 1.2;
  pole.castShadow = true;
  g.add(pole);
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 80;
  const cx = cv.getContext('2d');
  const paint = (bg) => {
    cx.fillStyle = bg;
    cx.fillRect(0, 0, 128, 80);
    if (finish) {
      cx.fillStyle = '#1d1d1d';
      for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) cx.fillRect(x * 21, y * 20, 21, 20);
    }
    cx.fillStyle = '#fff';
    cx.strokeStyle = 'rgba(0,0,0,.45)';
    cx.lineWidth = 6;
    cx.font = 'bold 56px system-ui, sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.strokeText(String(num), 64, 42);
    cx.fillText(String(num), 64, 42);
  };
  paint('#e2574c');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.62), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  cloth.position.set(0.52, 2.05, 0);
  g.add(cloth);
  let state = '';
  g.userData.setActive = (active, done, t) => {
    const next = done ? 'done' : active ? 'active' : 'idle';
    if (next !== state) {
      state = next;
      paint(done ? '#5aa860' : active ? '#ffb02e' : '#e2574c');
      tex.needsUpdate = true;
    }
    cloth.rotation.y = Math.sin(t * 3 + num) * 0.25;
    g.scale.setScalar(active ? 1.15 : 1);
  };
  return g;
}

// ------------------------------------------------------------------ KOZA / BIKER / AVION / PATKA
export function createGoat(look = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fur = mat(look.fur || 0xd7cbb8);
  const horn = mat(look.horn || 0x8a7a5e);
  const dark = mat(0x4a3a2a);

  const torso = new THREE.Mesh(GEO.sphere, fur);
  torso.scale.set(0.24, 0.24, 0.42);
  torso.position.y = 0.55;
  torso.castShadow = true;
  body.add(torso);

  const neck = new THREE.Mesh(GEO.sphere, fur);
  neck.scale.set(0.16, 0.24, 0.18);
  neck.position.set(0, 0.72, 0.32);
  body.add(neck);
  const headG = new THREE.Group();
  headG.position.set(0, 0.86, 0.42);
  body.add(headG);
  const head = new THREE.Mesh(GEO.sphere, fur);
  head.scale.set(0.17, 0.16, 0.22);
  headG.add(head);
  const snout = new THREE.Mesh(GEO.sphere, fur);
  snout.scale.set(0.1, 0.09, 0.12);
  snout.position.set(0, -0.04, 0.19);
  headG.add(snout);
  for (const x of [-0.1, 0.1]) {
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.26, 5), horn);
    h.position.set(x, 0.2, -0.02);
    h.rotation.z = x > 0 ? -0.35 : 0.35;
    headG.add(h);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), fur);
    ear.position.set(x * 1.35, 0.08, -0.02);
    ear.rotation.z = x > 0 ? -0.9 : 0.9;
    headG.add(ear);
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x2a2118));
    eye.scale.setScalar(0.6);
    eye.position.set(x * 0.65, 0.02, 0.16);
    headG.add(eye);
  }
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), dark);
  beard.rotation.x = Math.PI;
  beard.position.set(0, -0.18, 0.18);
  headG.add(beard);

  for (const [x, z] of [[-0.15, 0.28], [0.15, 0.28], [-0.15, -0.28], [0.15, -0.28]]) {
    body.add(box(0.07, 0.42, 0.08, fur, x, 0.22, z));
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 5), fur);
  tail.position.set(0, 0.72, -0.42);
  tail.rotation.x = -0.8;
  body.add(tail);

  root.userData.update = (dt, t) => {
    headG.rotation.y = Math.sin(t * 0.9 + look.fur) * 0.3;
    body.position.y = Math.sin(t * 2.2 + (look.fur || 0)) * 0.015;
  };
  return root;
}

export function createBiker(npc) {
  const l = npc.look || {};
  const root = new THREE.Group();
  const bike = new THREE.Group();
  root.add(bike);
  const metal = mat(0x2b2b2b);
  const chrome = mat(0xb8bcc0, { emissive: 0x222222, emissiveIntensity: 0.2 });
  const paint = mat(l.bike || 0x1f1f1f);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 1.9), paint);
  frame.position.y = 0.62;
  bike.add(frame);
  const tank = new THREE.Mesh(GEO.sphere, paint);
  tank.scale.set(0.28, 0.22, 0.5);
  tank.position.set(0, 0.82, 0.35);
  bike.add(tank);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.7), mat(0x3a2a20));
  seat.position.set(0, 0.84, -0.35);
  bike.add(seat);
  const wheels = [];
  for (const z of [0.85, -0.85]) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.12, 8, 16), metal);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.42, z);
    bike.add(w);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), chrome);
    hub.rotation.z = Math.PI / 2;
    hub.position.copy(w.position);
    bike.add(hub);
    wheels.push(w);
  }
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), chrome);
  fork.position.set(0, 0.95, 0.85);
  fork.rotation.x = 0.35;
  bike.add(fork);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 6), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.25, 0.8);
  bike.add(bar);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }));
  light.position.set(0, 1.1, 1.0);
  bike.add(light);

  const rider = new THREE.Group();
  rider.position.set(0, 0.9, -0.2);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.26), mat(l.shirt || 0x2b2b2b));
  torso.position.y = 0.32;
  rider.add(torso);
  const head = new THREE.Mesh(GEO.sphere, mat(l.skin || 0xd8a179));
  head.scale.setScalar(0.15);
  head.position.set(0, 0.72, 0.02);
  rider.add(head);
  const helmet = new THREE.Mesh(GEO.sphere, mat(l.helmet || 0xc4553f));
  helmet.scale.set(0.19, 0.16, 0.19);
  helmet.position.set(0, 0.76, 0);
  rider.add(helmet);
  for (const x of [-0.18, 0.18]) {
    const arm = box(0.09, 0.09, 0.55, mat(l.shirt || 0x2b2b2b), x, 0.4, 0.25);
    arm.rotation.x = 0.4;
    rider.add(arm);
    const leg = box(0.12, 0.4, 0.14, mat(l.pants || 0x242424), x * 1.1, 0.0, 0.05);
    rider.add(leg);
  }
  bike.add(rider);

  root.userData.update = (dt, t) => {
    root.position.y = Math.sin(t * 8) * 0.012;
    for (const w of wheels) w.rotation.x -= dt * 8;
    rider.rotation.z = Math.sin(t * 2) * 0.02;
  };
  return root;
}

// Mali visokokrilac (kao Cessna / ultralaki). Nos gleda u +X, krila se pružaju po Z.
// Dimenzije (u jedinicama svijeta): dužina ~7.4, raspon krila ~9.6, visina ~2.8.
// PLANE_SIZE koristi svijet za sudar: tijelo je prepreka, ispod krila se može proći.
export const PLANE_SIZE = { nose: 3.35, tail: -4.0, body: 1.25, wingY: 1.98, span: 9.6 };

export function createPlane(color = 0xf2f2f2, accent = 0xc4553f, opts = {}) {
  const g = new THREE.Group();
  const main = mat(color);
  const stripe = mat(accent);
  const dark = mat(0x2f3a46);
  const metal = mat(0x9aa3ab);
  const glass = new THREE.MeshLambertMaterial({ color: 0x3e6a80, emissive: 0x0d1a22 });
  const tire = mat(0x1e1e22);
  const along = (geo) => { geo.rotateZ(-Math.PI / 2); return geo; }; // os valjka/stošca uz +X
  const add = (m, x, y, z, shadow = true) => { m.position.set(x, y, z); m.castShadow = shadow; g.add(m); return m; };

  // motor i elisa
  add(new THREE.Mesh(along(new THREE.CylinderGeometry(0.46, 0.56, 1.1, 14)), main), 2.45, 1.2, 0);
  add(new THREE.Mesh(along(new THREE.ConeGeometry(0.22, 0.42, 12)), stripe), 3.2, 1.2, 0);
  for (const z of [-0.3, 0.3]) add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.08), dark), 2.3, 0.95, z, false); // ispuh
  const prop = new THREE.Group();
  prop.position.set(3.05, 1.2, 0);
  for (const a of [0, Math.PI]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.16), dark);
    blade.position.y = 0.45;
    const arm = new THREE.Group();
    arm.rotation.x = a;
    arm.add(blade);
    prop.add(arm);
  }
  prop.rotation.x = 0.6;
  g.add(prop);

  // kabina: zaobljeni trup s prozorima
  add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 1.15), main), 0.95, 1.38, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 1.17), stripe), 0.95, 1.12, 0, false);
  const windshield = add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 1.0), glass), 1.98, 1.72, 0, false);
  windshield.rotation.z = -0.55;
  for (const z of [-0.585, 0.585]) {
    add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.5, 0.02), glass), 1.3, 1.7, z, false); // prednji prozor
    add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.45, 0.02), glass), 0.35, 1.7, z, false); // stražnji prozor
    add(new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.6, 0.02), dark), 0.82, 1.62, z, false); // rub vrata
  }

  // repni dio: sužava se prema repu
  add(new THREE.Mesh(along(new THREE.CylinderGeometry(0.56, 0.16, 3.4, 12)), main), -1.85, 1.5, 0);
  add(new THREE.Mesh(along(new THREE.CylinderGeometry(0.4, 0.13, 2.6, 10)), stripe), -2.3, 1.3, 0, false).scale.set(1, 0.35, 1.05);
  // horizontalni stabilizator i kormilo visine
  add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.08, 3.3), main), -3.45, 1.55, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 3.3), stripe), -3.98, 1.55, 0, false);
  // okomiti rep (kosi prednji brid)
  const fin = new THREE.Shape();
  fin.moveTo(0, 0); fin.lineTo(-1.25, 0); fin.lineTo(-1.2, 1.35); fin.lineTo(-0.75, 1.35); fin.closePath();
  const finGeo = new THREE.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: false });
  finGeo.translate(0, 0, -0.04);
  add(new THREE.Mesh(finGeo, main), -2.9, 1.6, 0);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.0, 0.1), stripe), -4.05, 2.4, 0, false);

  // visoko krilo iznad kabine
  add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 9.6), main), 0.85, 2.05, 0);
  for (const z of [-4.55, 4.55]) add(new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.5), stripe), 0.85, 2.05, z, false);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 2.2), stripe), 0.85, 2.13, 0, false);
  // upornice krila (od dna trupa do krila)
  const strutFrom = new THREE.Vector3();
  const strutTo = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const strut = (from, to) => {
    const dir = strutTo.copy(to).sub(from);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 6), metal);
    m.quaternion.setFromUnitVectors(up, dir.normalize());
    m.position.copy(from).addScaledVector(dir, len / 2);
    g.add(m);
  };
  for (const s of [-1, 1]) strut(strutFrom.set(0.9, 0.85, s * 0.55), new THREE.Vector3(0.95, 1.98, s * 2.7));

  // podvozak: dva glavna kotača i nosni kotač
  for (const s of [-1, 1]) {
    strut(new THREE.Vector3(0.55, 0.8, s * 0.45), new THREE.Vector3(0.45, 0.32, s * 1.15));
    const wheel = add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 14), tire), 0.45, 0.3, s * 1.2);
    wheel.rotation.x = Math.PI / 2;
    const fairing = add(new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), stripe), 0.5, 0.4, s * 1.2, false);
    fairing.scale.set(1.35, 0.62, 0.42); // aerodinamična kapica kotača
  }
  strut(new THREE.Vector3(2.4, 0.75, 0), new THREE.Vector3(2.45, 0.25, 0));
  const nose = add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), tire), 2.45, 0.22, 0);
  nose.rotation.x = Math.PI / 2;

  // podloške pod kotačima (kad je parkiran)
  if (opts.chocks !== false) {
    for (const s of [-1, 1]) add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), mat(0xe8b93a)), 0.88, 0.07, s * 1.2, false);
  }

  const spin = opts.spin || 0;
  g.userData.prop = prop;
  g.userData.update = (dt) => {
    if (spin) prop.rotation.x += dt * spin;
  };
  return g;
}

export function createDuck() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(GEO.sphere, mat(0xe8e4dc));
  body.scale.set(0.28, 0.22, 0.42);
  body.position.y = 0.25;
  g.add(body);
  const head = new THREE.Mesh(GEO.sphere, mat(0x3f6b3a));
  head.scale.setScalar(0.16);
  head.position.set(0, 0.48, 0.3);
  g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 5), mat(0xe8a33d));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.46, 0.47);
  g.add(beak);
  for (const x of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1410));
    eye.scale.setScalar(0.5);
    eye.position.set(x, 0.52, 0.42);
    g.add(eye);
  }
  g.userData.update = (dt, t) => {
    g.position.y = Math.sin(t * 3) * 0.03;
    g.rotation.z = Math.sin(t * 1.5) * 0.05;
  };
  return g;
}

// ------------------------------------------------------------------ KOKOŠ, JATO ČVORAKA, TRAKTOR
export function createChicken(look = {}) {
  const g = new THREE.Group();
  const feather = mat(look.color ?? 0xf4efe6);
  const body = new THREE.Mesh(GEO.sphere, feather);
  body.scale.set(0.22, 0.2, 0.28);
  body.position.y = 0.3;
  body.castShadow = true;
  g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 6), feather);
  tail.rotation.x = -0.9;
  tail.position.set(0, 0.42, -0.26);
  g.add(tail);
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.2);
  const skull = new THREE.Mesh(GEO.sphere, feather);
  skull.scale.setScalar(0.12);
  head.add(skull);
  const comb = new THREE.Mesh(GEO.sphere, mat(0xd8392f));
  comb.scale.set(0.035, 0.07, 0.09);
  comb.position.set(0, 0.11, 0);
  head.add(comb);
  const wattle = new THREE.Mesh(GEO.sphere, mat(0xd8392f));
  wattle.scale.set(0.03, 0.05, 0.03);
  wattle.position.set(0, -0.07, 0.08);
  head.add(wattle);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 5), mat(0xe8a33d));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.01, 0.13);
  head.add(beak);
  for (const x of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(GEO.eye, basicMat(0x1a1410));
    eye.scale.setScalar(0.35);
    eye.position.set(x, 0.03, 0.09);
    head.add(eye);
  }
  g.add(head);
  const legs = [];
  for (const x of [-0.07, 0.07]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 4), mat(0xe8a33d));
    leg.position.set(x, 0.1, 0.02);
    g.add(leg);
    legs.push(leg);
  }
  let peck = Math.random() * 10;
  g.userData.update = (dt, t, moving = false) => {
    peck += dt;
    // kljuca zrno, a kad trči njiše se
    const p = moving ? 0 : Math.max(0, Math.sin(peck * 2.4)) ** 6;
    head.position.y = 0.5 - p * 0.18;
    head.position.z = 0.2 + p * 0.08;
    head.rotation.x = p * 0.9;
    legs[0].rotation.x = moving ? Math.sin(t * 18) * 0.6 : 0;
    legs[1].rotation.x = moving ? -Math.sin(t * 18) * 0.6 : 0;
    body.rotation.z = moving ? Math.sin(t * 18) * 0.08 : 0;
  };
  return g;
}

export function createBirdFlock(n = 7) {
  const root = new THREE.Group();
  const m = mat(0x2a2a33);
  const birds = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group();
    const body = new THREE.Mesh(GEO.sphere, m);
    body.scale.set(0.07, 0.06, 0.13);
    b.add(body);
    const wings = [];
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.01, 0.09), m);
      w.position.set(sx * 0.11, 0, 0);
      b.add(w);
      wings.push(w);
    }
    b.userData = { wings, a: (i / n) * Math.PI * 2, r: 0.8 + Math.random() * 0.9, h: 1.3 + Math.random() * 1.2, sp: 1.4 + Math.random() * 0.8 };
    root.add(b);
    birds.push(b);
  }
  // sjena jata na tlu
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1.3, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.05;
  root.add(shade);
  root.userData.update = (dt, t) => {
    for (const b of birds) {
      const d = b.userData;
      d.a += dt * d.sp;
      b.position.set(Math.cos(d.a) * d.r, d.h + Math.sin(t * 3 + d.r * 5) * 0.2, Math.sin(d.a) * d.r);
      b.rotation.y = -d.a;
      const f = Math.sin(t * 22 + d.r * 10) * 0.7;
      d.wings[0].rotation.z = f;
      d.wings[1].rotation.z = -f;
    }
  };
  return root;
}

export function createTractor(color = 0xc4402f) {
  const g = new THREE.Group();
  const paint = mat(color);
  const dark = mat(0x2a2622);
  const body = box(1.3, 0.8, 2.2, paint, 0, 1.0, 0.2);
  body.castShadow = true;
  g.add(body);
  const hood = box(1.0, 0.6, 1.2, paint, 0, 1.0, 1.4);
  hood.castShadow = true;
  g.add(hood);
  const cab = box(1.25, 1.1, 1.1, mat(0xf2efe8, { transparent: true, opacity: 0.55 }), 0, 1.95, -0.3);
  g.add(cab);
  const roof = box(1.4, 0.1, 1.3, paint, 0, 2.55, -0.3);
  g.add(roof);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), dark);
  pipe.position.set(0.35, 1.7, 1.6);
  g.add(pipe);
  for (const [x, z, r, w] of [[-0.78, -0.55, 0.75, 0.4], [0.78, -0.55, 0.75, 0.4], [-0.62, 1.45, 0.42, 0.28], [0.62, 1.45, 0.42, 0.28]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, r, z);
    wheel.castShadow = true;
    g.add(wheel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.02, 12), mat(0xe8c14e));
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, r, z);
    g.add(hub);
  }
  return g;
}

export { box, mat };


