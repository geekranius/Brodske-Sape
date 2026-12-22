// Slike za ukrase: male teksture nacrtane na platnu (bez datoteka). Svaka se crta jednom.
import * as THREE from 'three';

const kes = new Map();
function slika(key, w, h, crtaj) {
  let t = kes.get(key);
  if (!t) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    crtaj(c.getContext('2d'), w, h);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    kes.set(key, t);
  }
  return t;
}

export function sapa(c, x, y, r, boja) {
  c.fillStyle = boja;
  const elipsa = (ex, ey, a, b, kut = 0) => {
    c.beginPath();
    c.ellipse(x + ex * r, y + ey * r, a * r, b * r, kut, 0, Math.PI * 2);
    c.fill();
  };
  elipsa(0, 0.32, 0.52, 0.42);
  elipsa(-0.62, -0.18, 0.2, 0.28, -0.4);
  elipsa(-0.23, -0.55, 0.21, 0.31, -0.1);
  elipsa(0.23, -0.55, 0.21, 0.31, 0.1);
  elipsa(0.62, -0.18, 0.2, 0.28, 0.4);
}
function srce(c, x, y, r, boja) {
  c.fillStyle = boja;
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  c.fill();
}
function zvijezda(c, x, y, r, boja) {
  c.fillStyle = boja;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.fill();
}
const nebo = (c, w, h, boje) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  boje.forEach((b, i) => g.addColorStop(i / (boje.length - 1), b));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};

export const DUGA = ['#ff5a5a', '#ff9f3f', '#ffe14d', '#5fd66b', '#4fb0ff', '#a578ff'];

export const slikaTvrdava = () => slika('tvrdava', 256, 176, (c, w, h) => {
  nebo(c, w, h, ['#7ec3ef', '#d8efff']);
  c.fillStyle = '#ffffff';
  for (const [x, y, r] of [[50, 36, 13], [66, 32, 17], [84, 38, 12], [190, 26, 11], [205, 24, 14]]) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  c.fillStyle = '#79b04f';
  c.fillRect(0, 118, w, h);
  c.fillStyle = '#b9643f'; // bedemi od cigle
  c.fillRect(18, 82, 220, 46);
  c.fillStyle = '#9d4f31';
  for (let y = 88; y < 126; y += 8) c.fillRect(18, y, 220, 1.5);
  c.fillStyle = '#c97b52';
  c.fillRect(104, 60, 50, 68);
  c.fillStyle = '#7e3a26';
  c.beginPath();
  c.moveTo(96, 60);
  c.lineTo(129, 36);
  c.lineTo(162, 60);
  c.fill();
  c.fillStyle = '#3a241a';
  c.beginPath();
  c.arc(129, 104, 13, Math.PI, 0);
  c.lineTo(142, 128);
  c.lineTo(116, 128);
  c.fill();
  for (const x of [42, 74, 180, 212]) c.fillRect(x, 96, 8, 12);
  c.fillStyle = '#d8b98a';
  c.beginPath();
  c.moveTo(116, 128);
  c.lineTo(142, 128);
  c.lineTo(168, h);
  c.lineTo(88, h);
  c.fill();
});
export const slikaSava = () => slika('sava', 256, 176, (c, w, h) => {
  nebo(c, w, h, ['#4a3a7a', '#e0647a', '#ffb45a', '#ffe08a']);
  c.fillStyle = '#fff0b0';
  c.beginPath();
  c.arc(150, 98, 24, 0, 7);
  c.fill();
  c.fillStyle = '#3f3a63';
  c.fillRect(0, 98, w, h);
  c.fillStyle = 'rgba(255,190,110,.75)';
  for (let i = 0; i < 9; i++) c.fillRect(150 - 26 + i * 2, 102 + i * 8, 52 - i * 4, 3);
  c.fillStyle = '#241d38';
  c.beginPath();
  c.moveTo(0, 98);
  for (let x = 0; x <= 100; x += 10) c.lineTo(x, 86 - Math.sin(x * 0.4) * 7);
  c.lineTo(116, 99);
  c.fill();
  c.fillRect(38, 128, 52, 7); // čamac i pas
  c.fillRect(44, 135, 40, 4);
  c.fillRect(58, 114, 16, 14);
  c.fillRect(70, 106, 11, 10);
  c.fillRect(71, 102, 3, 5);
});
export const slikaSape = () => slika('sape', 256, 256, (c) => {
  [['#ff6f91', '#ffe14d'], ['#3fc1c9', '#ffffff'], ['#ffc75f', '#845ec2'], ['#845ec2', '#7df0a8']].forEach(([a, b], i) => {
    const x = (i % 2) * 128;
    const y = Math.floor(i / 2) * 128;
    c.fillStyle = a;
    c.fillRect(x, y, 128, 128);
    sapa(c, x + 64, y + 68, 44, b);
  });
});
export const slikaTepih = () => slika('tepih', 256, 256, (c) => {
  ['#b5433a', '#f3e3c3', '#b5433a', '#e0a04a', '#b5433a', '#f3e3c3'].forEach((b, i) => {
    c.fillStyle = b;
    c.beginPath();
    c.arc(128, 128, 128 - i * 21, 0, 7);
    c.fill();
  });
});
export const slikaTepihSapa = () => slika('tepihsapa', 256, 256, (c, w, h) => {
  c.fillStyle = '#2f5f9e';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#f3e3c3';
  c.lineWidth = 9;
  c.strokeRect(16, 16, w - 32, h - 32);
  sapa(c, 128, 138, 76, '#f3e3c3');
});
export const slikaMarama = () => slika('marama', 128, 128, (c, w, h) => {
  c.fillStyle = '#d02f2f';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff';
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
    c.beginPath();
    c.arc(13 + x * 26 + (y % 2) * 13, 13 + y * 26, 5, 0, 7);
    c.fill();
  }
});
export const slikaLeptir = () => slika('leptir', 256, 256, (c, w, h) => {
  // krilo: korijen je dolje lijevo; prozirno izvan obrisa
  c.clearRect(0, 0, w, h);
  const krilo = (boja, k) => {
    c.fillStyle = boja;
    c.save();
    c.translate(10, 150);
    c.scale(k, k);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(30, -110, 150, -170, 232, -128);
    c.bezierCurveTo(240, -60, 190, -14, 120, -6);
    c.bezierCurveTo(200, 14, 196, 84, 132, 96);
    c.bezierCurveTo(70, 96, 24, 50, 0, 0);
    c.fill();
    c.restore();
  };
  krilo('#2b1d4a', 1);
  krilo('#7b4de0', 0.9);
  krilo('#ff7ac0', 0.68);
  krilo('#ffd36b', 0.4);
  c.fillStyle = '#ffffff';
  for (const [x, y, r] of [[212, 44, 8], [226, 68, 6], [190, 34, 5], [150, 226, 7], [170, 212, 5]]) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
});

// sličice za trag iza psa
export const slikaTraga = (vrsta, i = 0) => slika(`trag${vrsta}${i}`, 64, 64, (c) => {
  if (vrsta === 't_srca') srce(c, 32, 34, 22, ['#ff5f8a', '#ff8fb1', '#ff3f6a'][i % 3]);
  else if (vrsta === 't_zvijezde') zvijezda(c, 32, 33, 28, ['#ffe14d', '#fff3b0', '#ffc13d'][i % 3]);
  else if (vrsta === 't_duga') {
    c.fillStyle = DUGA[i % DUGA.length];
    c.beginPath();
    c.arc(32, 32, 26, 0, 7);
    c.fill();
  } else {
    c.fillStyle = ['#d9742b', '#c2452d', '#e0a53a'][i % 3];
    c.beginPath();
    c.moveTo(32, 4);
    c.quadraticCurveTo(62, 30, 32, 58);
    c.quadraticCurveTo(2, 30, 32, 4);
    c.fill();
    c.strokeStyle = 'rgba(70,30,10,.7)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(32, 10);
    c.lineTo(32, 63);
    c.stroke();
  }
});
export const TRAG_BOJA = { t_srca: 3, t_zvijezde: 3, t_duga: DUGA.length, t_lisce: 3 };
