// Likovi iz basni i priča: Satir, kopun, ždral, kurjak, male ptice, drveće koje hoda, koza, krava i
// sićušni Bagan. createNPC (models.js) ih stvara za kind: 'basna' prema polju `vrsta`.
// Datoteka ne uvozi ništa iz igre, da se smije uvesti iz models.js.
import * as THREE from 'three';

const kugla = new THREE.SphereGeometry(1, 14, 10);
const valjak = new THREE.CylinderGeometry(1, 0.82, 1, 9);
const stozac = new THREE.ConeGeometry(1, 1, 9);
const krosnja = new THREE.IcosahedronGeometry(1, 2);
const mats = new Map();
function m(boja) {
  if (!mats.has(boja)) {
    const mat = new THREE.MeshLambertMaterial({ color: boja });
    mat.userData.razred = 'kakav jest'; // povrsine.js inače po boji pogađa dasku ili kamen
    mats.set(boja, mat);
  }
  return mats.get(boja);
}
const OKO = 0x15110e;

function d(g, geo, boja, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m(boja));
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  g.add(o);
  return o;
}
const skupina = (g, x, y, z) => {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  g.add(s);
  return s;
};
/** Oči s malim odsjajem; razmak i veličina prema glavi. */
function oci(g, x, y, z, r) {
  for (const s of [-1, 1]) {
    d(g, kugla, OKO, s * x, y, z, r).castShadow = false;
    d(g, kugla, 0xffffff, s * x + r * 0.3, y + r * 0.35, z + r * 0.75, r * 0.32).castShadow = false;
  }
}

/** Satir: od pasa gore čovjek, dolje kozje noge, rogovi, brada i lisnati vijenac. Dobroćudan. */
function satir(g, l) {
  const { fur = 0x6a4a2c, skin = 0xe0ae80, hair = 0x4a3420 } = l;
  const tijelo = skupina(g, 0, 0, 0);
  for (const s of [-1, 1]) {
    d(tijelo, valjak, fur, s * 0.17, 0.72, 0.03, 0.17, 0.46, 0.19, -0.25);
    d(tijelo, valjak, fur, s * 0.17, 0.33, -0.02, 0.095, 0.42, 0.095, 0.3);
    d(tijelo, valjak, 0x2a201a, s * 0.17, 0.07, 0.04, 0.11, 0.14, 0.13);
    d(tijelo, kugla, fur, s * 0.17, 0.5, -0.07, 0.13);
  }
  d(tijelo, kugla, fur, 0, 0.98, 0, 0.32, 0.24, 0.25);
  d(tijelo, kugla, skin, 0, 1.3, 0, 0.3, 0.38, 0.22);
  d(tijelo, kugla, fur, 0, 1.38, 0.13, 0.17, 0.19, 0.11); // dlakava prsa
  d(tijelo, stozac, fur, 0, 1.0, -0.3, 0.07, 0.26, 0.07, -2.1);
  const ruka = [];
  for (const s of [-1, 1]) {
    const r = skupina(tijelo, s * 0.31, 1.52, 0);
    d(r, kugla, skin, 0, 0, 0, 0.115);
    d(r, valjak, skin, s * 0.05, -0.24, 0, 0.08, 0.46, 0.08, 0, 0, s * 0.18);
    d(r, valjak, skin, s * 0.08, -0.52, 0.12, 0.065, 0.32, 0.065, -0.9);
    d(r, kugla, skin, s * 0.08, -0.62, 0.27, 0.085);
    ruka.push(r);
  }
  // frula od trske u desnoj ruci
  for (let i = 0; i < 4; i++) d(ruka[1], valjak, 0xd8b868, 0.0 + i * 0.05, -0.58 - i * 0.018, 0.34, 0.022, 0.26 - i * 0.04, 0.022);
  const glava = skupina(tijelo, 0, 1.82, 0.03);
  d(glava, kugla, skin, 0, 0, 0, 0.23, 0.25, 0.22);
  d(glava, kugla, hair, 0, 0.09, -0.07, 0.25, 0.22, 0.21);
  d(glava, stozac, hair, 0, -0.27, 0.13, 0.13, 0.3, 0.09, Math.PI - 0.15);
  d(glava, kugla, hair, 0, -0.14, 0.15, 0.15, 0.08, 0.09);
  d(glava, kugla, 0xd8805a, 0, -0.015, 0.23, 0.05, 0.05, 0.055);
  d(glava, kugla, 0x8a3a30, 0, -0.1, 0.225, 0.06, 0.016, 0.02);
  oci(glava, 0.085, 0.045, 0.195, 0.032);
  for (const s of [-1, 1]) {
    d(glava, kugla, hair, s * 0.085, 0.115, 0.2, 0.055, 0.016, 0.02, 0, 0, s * -0.25);
    d(glava, stozac, skin, s * 0.28, 0.02, -0.02, 0.055, 0.2, 0.03, 0, 0, s * -1.35);
    // rog svijen unatrag
    for (let i = 0; i < 5; i++) d(glava, kugla, i % 2 ? 0xb8a888 : 0xa09070, s * (0.12 + i * 0.022), 0.25 + Math.sin(i * 0.55) * 0.13, -0.02 - i * 0.052, 0.055 - i * 0.008);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    d(glava, kugla, i % 3 ? 0x5f9a3c : 0x86b84a, Math.cos(a) * 0.225, 0.185, Math.sin(a) * 0.2 - 0.02, 0.06, 0.022, 0.035, 0, -a, 0.4);
  }
  return (t) => {
    tijelo.position.y = Math.abs(Math.sin(t * 1.4)) * 0.025;
    glava.rotation.y = Math.sin(t * 0.7) * 0.3;
    glava.rotation.z = Math.sin(t * 1.1) * 0.06;
    ruka[0].rotation.x = -0.3 - Math.max(0, Math.sin(t * 0.8)) * 0.9;
    ruka[1].rotation.x = -0.35 + Math.sin(t * 1.4) * 0.08;
  };
}

function kopun(g, l) {
  const { fur = 0xb8482a, light = 0xe8a83a, dark = 0x2a4a3a } = l;
  const tijelo = skupina(g, 0, 0, 0);
  for (const s of [-1, 1]) {
    d(tijelo, valjak, 0xe0a030, s * 0.1, 0.16, 0, 0.026, 0.32, 0.026);
    for (const a of [-0.5, 0, 0.5]) d(tijelo, valjak, 0xe0a030, s * 0.1 + Math.sin(a) * 0.06, 0.015, 0.06, 0.014, 0.14, 0.014, Math.PI / 2, 0, -a);
  }
  d(tijelo, kugla, fur, 0, 0.5, -0.02, 0.24, 0.25, 0.33, 0.2);
  d(tijelo, kugla, light, 0, 0.66, 0.16, 0.18, 0.25, 0.18, -0.3);
  for (const s of [-1, 1]) d(tijelo, kugla, dark, s * 0.215, 0.52, -0.06, 0.06, 0.15, 0.24, 0.2);
  const rep = skupina(tijelo, 0, 0.62, -0.28);
  for (let i = 0; i < 7; i++) {
    const s = (i - 3) / 3;
    for (let k = 0; k < 3; k++) d(rep, kugla, i % 2 ? dark : 0x3a6a5a, s * (0.05 + k * 0.05), 0.12 + k * 0.13 - k * k * 0.025, -0.05 - k * 0.12, 0.035, 0.1, 0.05, -0.7 - k * 0.35, 0, -s * 0.3);
  }
  const glava = skupina(tijelo, 0, 0.92, 0.22);
  d(glava, kugla, light, 0, -0.04, 0, 0.12, 0.17, 0.12);
  d(glava, kugla, fur, 0, 0.09, 0.02, 0.115);
  d(glava, stozac, 0xf0b838, 0, 0.075, 0.17, 0.045, 0.13, 0.04, Math.PI / 2);
  for (let i = 0; i < 4; i++) d(glava, kugla, 0xe02a2a, 0, 0.21 + (i === 1 || i === 2 ? 0.025 : 0), 0.09 - i * 0.055, 0.025, 0.055, 0.035);
  for (const s of [-1, 1]) d(glava, kugla, 0xe02a2a, s * 0.03, -0.04, 0.13, 0.026, 0.06, 0.026);
  oci(glava, 0.08, 0.11, 0.085, 0.022);
  return (t) => {
    const kljuca = Math.max(0, Math.sin(t * 0.9) - 0.6) * 2.4;
    glava.rotation.y = Math.sin(t * 1.9) > 0.3 ? 0.35 : -0.25;
    tijelo.rotation.x = kljuca * 0.35;
    rep.rotation.x = Math.sin(t * 1.6) * 0.06;
  };
}

function zdral(g) {
  const siva = 0xa8b0b8;
  const tijelo = skupina(g, 0, 0, 0);
  for (const s of [-1, 1]) {
    d(tijelo, valjak, 0x3a3634, s * 0.08, 0.46, 0, 0.022, 0.92, 0.022);
    d(tijelo, kugla, 0x3a3634, s * 0.08, 0.5, 0, 0.036);
    d(tijelo, valjak, 0x3a3634, s * 0.08, 0.02, 0.07, 0.016, 0.18, 0.016, Math.PI / 2);
  }
  d(tijelo, kugla, siva, 0, 1.1, -0.04, 0.23, 0.24, 0.42, 0.12);
  for (const s of [-1, 1]) d(tijelo, kugla, 0x8a949e, s * 0.19, 1.12, -0.1, 0.07, 0.17, 0.36, 0.12);
  for (let i = 0; i < 5; i++) d(tijelo, kugla, i % 2 ? 0x4a5058 : 0x6a727c, (i - 2) * 0.055, 1.0 - Math.abs(i - 2) * 0.02, -0.46, 0.045, 0.15, 0.09, 0.9);
  const vrat = skupina(tijelo, 0, 1.22, 0.28);
  d(vrat, valjak, 0x3f444a, 0, 0.2, 0.05, 0.062, 0.44, 0.062, 0.25);
  d(vrat, valjak, 0x3f444a, 0, 0.53, 0.09, 0.05, 0.36, 0.05, -0.05);
  d(vrat, kugla, 0xe8ecee, 0, 0.55, 0.05, 0.05, 0.17, 0.05);
  const glava = skupina(vrat, 0, 0.74, 0.1);
  d(glava, kugla, 0x3f444a, 0, 0, 0, 0.085, 0.085, 0.11);
  d(glava, kugla, 0xd83a30, 0, 0.07, 0, 0.055, 0.025, 0.07);
  d(glava, stozac, 0xb8a878, 0, -0.01, 0.27, 0.028, 0.38, 0.028, Math.PI / 2);
  oci(glava, 0.068, 0.015, 0.05, 0.018);
  return (t) => {
    const ples = Math.max(0, Math.sin(t * 0.45) - 0.7) * 3;
    tijelo.position.y = Math.abs(Math.sin(t * 5)) * 0.1 * ples;
    vrat.rotation.x = Math.sin(t * 0.8) * 0.08 + ples * 0.2;
    glava.rotation.y = Math.sin(t * 0.6) * 0.5;
  };
}

function kurjak(g, l) {
  const { fur = 0x7a7f88, light = 0xd8d8d4, dark = 0x4a4e56 } = l;
  const tijelo = skupina(g, 0, 0, 0);
  // sjedi: stražnji dio nisko, prednje noge ravne
  d(tijelo, kugla, fur, 0, 0.36, -0.24, 0.29, 0.31, 0.34);
  d(tijelo, kugla, fur, 0, 0.62, 0.02, 0.25, 0.4, 0.27, 0.35);
  d(tijelo, kugla, light, 0, 0.66, 0.17, 0.18, 0.3, 0.15, 0.15);
  d(tijelo, kugla, dark, 0, 0.78, -0.12, 0.17, 0.27, 0.13, 0.45);
  for (const s of [-1, 1]) {
    d(tijelo, valjak, light, s * 0.12, 0.27, 0.2, 0.065, 0.54, 0.065);
    d(tijelo, kugla, light, s * 0.12, 0.045, 0.25, 0.08, 0.05, 0.11);
    d(tijelo, kugla, fur, s * 0.24, 0.2, -0.12, 0.12, 0.18, 0.22);
    d(tijelo, kugla, light, s * 0.24, 0.045, 0.06, 0.075, 0.05, 0.13);
  }
  const rep = skupina(tijelo, 0, 0.18, -0.5);
  d(rep, kugla, fur, 0, 0, -0.18, 0.1, 0.1, 0.28);
  d(rep, kugla, dark, 0, 0.01, -0.42, 0.075, 0.075, 0.12);
  const glava = skupina(tijelo, 0, 1.08, 0.16);
  d(glava, kugla, fur, 0, 0, 0, 0.21, 0.195, 0.2);
  for (const s of [-1, 1]) {
    d(glava, kugla, light, s * 0.13, -0.06, 0.06, 0.1, 0.1, 0.11);
    d(glava, stozac, fur, s * 0.125, 0.23, -0.02, 0.075, 0.22, 0.045, 0, 0, s * -0.14);
    d(glava, stozac, 0xc8a098, s * 0.125, 0.215, 0.015, 0.045, 0.15, 0.025, 0, 0, s * -0.14);
    d(glava, kugla, dark, s * 0.085, 0.1, 0.165, 0.045, 0.014, 0.025, 0, 0, s * 0.18);
  }
  d(glava, kugla, light, 0, -0.065, 0.22, 0.085, 0.07, 0.17);
  d(glava, kugla, dark, 0, -0.005, 0.2, 0.05, 0.035, 0.15);
  d(glava, kugla, OKO, 0, -0.025, 0.38, 0.036, 0.03, 0.028);
  for (const s of [-1, 1]) d(glava, kugla, 0xe8b838, s * 0.09, 0.045, 0.168, 0.036, 0.034, 0.028);
  oci(glava, 0.09, 0.045, 0.186, 0.02);
  return (t) => {
    const zavija = Math.max(0, Math.sin(t * 0.33) - 0.82) * 5.5;
    glava.rotation.x = -zavija * 0.85;
    glava.rotation.y = Math.sin(t * 0.55) * 0.3 * (1 - Math.min(1, zavija));
    rep.rotation.y = Math.sin(t * 2) * 0.35;
    tijelo.scale.y = 1 + Math.sin(t * 1.7) * 0.012;
  };
}

/** Mala ptica na motki s granom (lastavica, kos, vrabac). */
function ptica(g, l) {
  const { fur, light, dark, grudi = light, kljun = 0x3a3028, rep = false } = l;
  d(g, valjak, 0x6b5138, 0, 0.62, 0, 0.055, 1.24, 0.055);
  d(g, valjak, 0x6b5138, 0, 1.2, 0, 0.035, 0.62, 0.035, 0, 0, Math.PI / 2);
  d(g, kugla, 0x6f9a45, 0.32, 1.24, 0, 0.09, 0.03, 0.05, 0, 0, 0.5);
  const p = skupina(g, 0, 1.24, 0);
  p.scale.setScalar(1.5);
  for (const s of [-1, 1]) d(p, valjak, 0x8a6a4a, s * 0.035, 0.035, 0.01, 0.009, 0.08, 0.009);
  d(p, kugla, fur, 0, 0.155, -0.01, 0.105, 0.11, 0.155, -0.35);
  d(p, kugla, light, 0, 0.14, 0.05, 0.085, 0.09, 0.1, -0.35);
  const glava = skupina(p, 0, 0.29, 0.09);
  d(glava, kugla, fur, 0, 0, 0, 0.082);
  d(glava, kugla, grudi, 0, -0.045, 0.035, 0.055, 0.05, 0.05);
  d(glava, stozac, kljun, 0, -0.005, 0.105, 0.02, 0.07, 0.02, Math.PI / 2);
  oci(glava, 0.05, 0.018, 0.056, 0.015);
  const krila = [-1, 1].map((s) => {
    const k = skupina(p, s * 0.085, 0.2, 0.02);
    d(k, kugla, dark, s * 0.015, -0.04, -0.07, 0.025, 0.065, 0.15, -0.3);
    return k;
  });
  if (rep) for (const s of [-1, 1]) d(p, stozac, dark, s * 0.045, 0.075, -0.26, 0.018, 0.26, 0.01, -Math.PI / 2 - 0.35, 0, s * 0.25);
  else d(p, kugla, dark, 0, 0.09, -0.19, 0.04, 0.015, 0.11, 0.35);
  return (t) => {
    const skok = Math.max(0, Math.sin(t * 1.1) - 0.8) * 5;
    p.position.y = 1.24 + skok * 0.05;
    krila.forEach((k, i) => { k.rotation.z = (i ? 1 : -1) * skok * (0.7 + Math.sin(t * 26) * 0.5); });
    glava.rotation.y = Math.round(Math.sin(t * 1.3) * 2) * 0.35;
    glava.rotation.z = Math.sin(t * 0.7) * 0.15;
  };
}

/** Drvo s licem i korijenjem kao stopalima. */
function stablo(g, l) {
  const { deblo, krosnja: boja, vrsta } = l;
  const t0 = skupina(g, 0, 0, 0);
  d(t0, valjak, deblo, 0, 1.3, 0, 0.33, 2.7, 0.33, Math.PI);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    d(t0, kugla, deblo, Math.cos(a) * 0.42, 0.1, Math.sin(a) * 0.42, 0.33, 0.11, 0.12, 0, -a, -0.2);
  }
  if (vrsta === 'breza') for (let i = 0; i < 9; i++) d(t0, kugla, 0x3a3834, Math.cos(i * 2.4) * 0.3, 0.45 + i * 0.24, Math.sin(i * 2.4) * 0.3, 0.09, 0.022, 0.06, 0, -i * 2.4 + Math.PI / 2);
  // lice: oči, nos od kvrge, osmijeh i obrve od mahovine
  for (const s of [-1, 1]) {
    d(t0, kugla, 0xfaf4e4, s * 0.12, 1.55, 0.26, 0.075, 0.09, 0.05);
    d(t0, kugla, OKO, s * 0.115, 1.55, 0.305, 0.034, 0.042, 0.02);
    d(t0, kugla, 0x6f9a45, s * 0.125, 1.69, 0.275, 0.085, 0.026, 0.045, 0, 0, s * -0.2);
  }
  d(t0, kugla, deblo, 0, 1.42, 0.33, 0.06, 0.085, 0.09);
  for (let i = -2; i <= 2; i++) d(t0, kugla, 0x3a2418, i * 0.05, 1.25 + i * i * 0.012, 0.3, 0.032, 0.02, 0.025);
  const grane = [-1, 1].map((s) => {
    const r = skupina(t0, s * 0.27, 1.95, 0);
    d(r, valjak, deblo, s * 0.3, 0.16, 0, 0.07, 0.75, 0.07, 0, 0, s * -1.05);
    d(r, krosnja, boja, s * 0.66, 0.36, 0, 0.32, 0.26, 0.3);
    return r;
  });
  const vrh = skupina(t0, 0, 2.7, 0);
  const svj = new THREE.Color(boja).lerp(new THREE.Color(0xffffff), 0.12).getHex();
  if (vrsta === 'jasen') {
    d(vrh, krosnja, boja, 0, 0.55, 0, 1.0, 1.15, 1.0);
    d(vrh, krosnja, svj, 0.35, 1.25, 0.15, 0.62);
    d(vrh, krosnja, svj, -0.5, 0.75, 0.2, 0.55);
  } else {
    d(vrh, krosnja, boja, 0, 0.5, 0, 1.15, 0.85, 1.1);
    d(vrh, krosnja, svj, -0.4, 0.95, 0.1, 0.65, 0.55, 0.65);
    d(vrh, krosnja, svj, 0.55, 0.65, -0.1, 0.6, 0.5, 0.6);
  }
  // sitniji grmovi lišća po rubu, da krošnja nije glatka lopta
  const tam = new THREE.Color(boja).multiplyScalar(0.86).getHex();
  const uska = vrsta === 'jasen';
  for (let i = 0; i < 16; i++) {
    const v = 1 - (i + 0.5) / 8; // od vrha prema dnu
    const a = i * 2.4;
    const k = Math.sqrt(1 - v * v);
    d(vrh, krosnja, [boja, svj, tam][i % 3], Math.cos(a) * k * (uska ? 0.95 : 1.08), (uska ? 0.6 : 0.5) + v * (uska ? 1.1 : 0.8), Math.sin(a) * k * (uska ? 0.95 : 1.02), 0.36 + (i % 4) * 0.05, 0.3 + (i % 3) * 0.05, 0.38);
  }
  if (vrsta === 'vrba') {
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.sin(a) > 0.75) continue; // lice ostaje slobodno
      d(vrh, valjak, i % 2 ? boja : svj, Math.cos(a) * 1.08, -0.45, Math.sin(a) * 1.02, 0.09, 1.7 - (i % 3) * 0.25, 0.05);
    }
  }
  return (t) => {
    t0.rotation.z = Math.sin(t * 0.8) * 0.025;
    vrh.rotation.z = Math.sin(t * 0.8 + 0.5) * 0.04;
    grane[0].rotation.z = Math.sin(t * 0.9) * 0.1;
    grane[1].rotation.z = -Math.sin(t * 0.9 + 1) * 0.1 - Math.max(0, Math.sin(t * 0.5) - 0.8) * 1.6;
  };
}

/** Koza i krava iz priče o Jagoru. */
function koza(g, l) {
  const { fur = 0xb8623a, light = 0xf0e0c8 } = l;
  d(g, kugla, fur, 0, 0.62, -0.02, 0.22, 0.23, 0.4);
  for (const s of [-1, 1]) for (const z of [0.24, -0.26]) {
    d(g, valjak, fur, s * 0.12, 0.27, z, 0.045, 0.54, 0.045);
    d(g, valjak, 0x2a201a, s * 0.12, 0.035, z, 0.05, 0.07, 0.05);
  }
  const rep = d(g, stozac, light, 0, 0.8, -0.42, 0.05, 0.17, 0.04, -0.5);
  const glava = skupina(g, 0, 0.98, 0.42);
  d(g, valjak, fur, 0, 0.82, 0.34, 0.09, 0.36, 0.1, 0.5);
  d(glava, kugla, fur, 0, 0, 0.05, 0.11, 0.115, 0.19, 0.3);
  d(glava, kugla, light, 0, -0.05, 0.2, 0.065, 0.055, 0.07);
  d(glava, stozac, light, 0, -0.17, 0.15, 0.04, 0.16, 0.03, Math.PI);
  oci(glava, 0.09, 0.04, 0.1, 0.022);
  for (const s of [-1, 1]) {
    d(glava, kugla, fur, s * 0.16, 0.02, 0, 0.09, 0.03, 0.045, 0, 0, s * -0.35);
    for (let i = 0; i < 4; i++) d(glava, kugla, 0xd8ccb0, s * (0.05 + i * 0.012), 0.12 + i * 0.05, -0.02 - i * i * 0.014, 0.032 - i * 0.005, 0.04, 0.032 - i * 0.005);
  }
  return (t) => {
    glava.rotation.x = Math.max(0, Math.sin(t * 0.7)) * 0.3;
    glava.rotation.y = Math.sin(t * 0.9) * 0.3;
    rep.rotation.z = Math.sin(t * 8) * 0.4 * Math.max(0, Math.sin(t * 0.8));
  };
}

function krava(g, l) {
  const { fur = 0x8a5a34, light = 0xe8d4b8 } = l;
  d(g, kugla, fur, 0, 0.98, 0, 0.42, 0.43, 0.8);
  d(g, kugla, light, 0, 0.78, 0.05, 0.3, 0.25, 0.55);
  d(g, kugla, 0xe8a8a0, 0, 0.55, -0.36, 0.16, 0.12, 0.18);
  for (const s of [-1, 1]) for (const z of [0.5, -0.52]) {
    d(g, valjak, fur, s * 0.24, 0.36, z, 0.095, 0.72, 0.095);
    d(g, valjak, 0x2a201a, s * 0.24, 0.05, z, 0.1, 0.1, 0.1);
  }
  const rep = skupina(g, 0, 1.2, -0.76);
  d(rep, valjak, fur, 0, -0.32, -0.05, 0.028, 0.66, 0.028);
  d(rep, kugla, light, 0, -0.68, -0.05, 0.055, 0.12, 0.055);
  const glava = skupina(g, 0, 1.32, 0.84);
  d(g, kugla, fur, 0, 1.18, 0.66, 0.22, 0.28, 0.3);
  d(glava, kugla, fur, 0, 0, 0.08, 0.18, 0.2, 0.26);
  d(glava, kugla, light, 0, 0.08, 0.2, 0.07, 0.12, 0.12);
  d(glava, kugla, 0xd8a090, 0, -0.08, 0.3, 0.14, 0.11, 0.1);
  oci(glava, 0.14, 0.05, 0.2, 0.034);
  for (const s of [-1, 1]) {
    d(glava, kugla, fur, s * 0.25, 0.06, 0, 0.13, 0.055, 0.07, 0, 0, s * -0.2);
    d(glava, stozac, 0xe8dcc0, s * 0.13, 0.23, 0, 0.04, 0.2, 0.04, 0, 0, s * -0.5);
    d(glava, kugla, 0x3a2420, s * 0.05, -0.06, 0.385, 0.02);
  }
  return (t) => {
    rep.rotation.z = Math.sin(t * 1.6) * 0.35;
    glava.rotation.x = Math.max(0, Math.sin(t * 0.4)) * 0.35;
    glava.rotation.y = Math.sin(t * 0.5) * 0.2;
  };
}

/** Bagan: sićušni čuvar staje na snopu pšenice. Snop se vidi izdaleka, a on tek izbliza. */
function bagan(g) {
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4;
    const r = 0.03 + (i / 22) * 0.17;
    d(g, valjak, i % 2 ? 0xe0b84a : 0xc99a34, Math.cos(a) * r, 0.42, Math.sin(a) * r, 0.018, 0.84, 0.018, Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14);
    d(g, kugla, 0xf0cc62, Math.cos(a) * r * 1.45, 0.86 + (i % 3) * 0.03, Math.sin(a) * r * 1.45, 0.03, 0.08, 0.03);
  }
  d(g, valjak, 0xa8402a, 0, 0.42, 0, 0.17, 0.06, 0.17);
  const b = skupina(g, 0, 0.94, 0.06);
  d(b, kugla, 0x8a5a34, 0, 0.09, 0, 0.075, 0.09, 0.065);
  d(b, kugla, 0xf0c8a0, 0, 0.215, 0.01, 0.068);
  d(b, stozac, 0xd83a2a, 0, 0.31, -0.005, 0.068, 0.15, 0.068);
  d(b, stozac, 0xf4efe2, 0, 0.145, 0.055, 0.05, 0.11, 0.03, Math.PI);
  d(b, kugla, 0xe89a78, 0, 0.21, 0.08, 0.018);
  oci(b, 0.028, 0.228, 0.064, 0.012);
  const ruke = [-1, 1].map((s) => {
    const r = skupina(b, s * 0.07, 0.13, 0);
    d(r, valjak, 0x8a5a34, s * 0.03, 0.02, 0, 0.018, 0.09, 0.018, 0, 0, s * -1);
    d(r, kugla, 0xf0c8a0, s * 0.075, 0.045, 0, 0.021);
    return r;
  });
  return (t) => {
    b.position.y = 0.94 + Math.abs(Math.sin(t * 2.6)) * 0.03;
    b.rotation.y = Math.sin(t * 0.8) * 0.5;
    ruke[1].rotation.z = Math.max(0, Math.sin(t * 0.9)) * (0.6 + Math.sin(t * 9) * 0.35);
  };
}

const VRSTE = { satir, kopun, zdral, kurjak, ptica, stablo, koza, krava, bagan };
export const BASNA_VRSTE = Object.keys(VRSTE);

export function createBasna(npc) {
  const g = new THREE.Group();
  const pomak = VRSTE[npc.vrsta](g, npc.look || {});
  const faza = (npc.x || 0) * 0.7 + (npc.z || 0) * 0.3;
  g.userData.update = (dt, t) => pomak(t + faza);
  pomak(faza);
  return g;
}
