// Slike za ukrase: male teksture nacrtane na platnu (bez datoteka). Svaka se crta jednom.
import * as THREE from 'three';

const kes = new Map();
export function slika(key, w, h, crtaj) {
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
export function srce(c, x, y, r, boja) {
  c.fillStyle = boja;
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35);
  c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
  c.fill();
}
export function zvijezda(c, x, y, r, boja) {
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

export const slikaGalaksija = () => slika('galaksija', 256, 256, (c) => {
  c.fillStyle = '#140a34';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const r = (i / 520) * 118;
    const a = r * 0.055 + (i % 2) * Math.PI + Math.sin(i * 7.3) * 0.38;
    c.fillStyle = `hsla(${200 + r * 1.1}, 90%, ${82 - r * 0.32}%, .75)`;
    c.beginPath();
    c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 1.4 + (i % 5) * 0.8, 0, 7);
    c.fill();
  }
  const g = c.createRadialGradient(128, 128, 2, 128, 128, 34);
  g.addColorStop(0, '#fff8dc');
  g.addColorStop(1, 'rgba(255,200,240,0)');
  c.fillStyle = g;
  c.fillRect(90, 90, 76, 76);
});
export const slikaVitraj = () => slika('vitraj', 192, 252, (c, w, h) => {
  // zrake sunca, rijeka i pas; olovne crte između stakala
  const boje = ['#ffd23f', '#ff9f3f', '#ff6f5f', '#c05fd0', '#5f7fe8', '#3fb8e8'];
  for (let i = 0; i < 12; i++) {
    c.fillStyle = boje[i % 6];
    c.beginPath();
    c.moveTo(96, 150);
    c.arc(96, 150, 260, Math.PI + (i / 12) * Math.PI, Math.PI + ((i + 1) / 12) * Math.PI);
    c.closePath();
    c.fill();
    c.strokeStyle = '#1c1824';
    c.lineWidth = 4;
    c.stroke();
  }
  ['#2f8fd0', '#1f6fb0', '#3fae6f'].forEach((b, i) => {
    c.fillStyle = b;
    c.beginPath();
    c.moveTo(0, 150 + i * 34);
    c.quadraticCurveTo(48, 134 + i * 34, 96, 150 + i * 34);
    c.quadraticCurveTo(144, 166 + i * 34, w, 150 + i * 34);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
    c.stroke();
  });
  c.beginPath();
  c.arc(96, 104, 58, 0, 7);
  c.fillStyle = '#fff3c0';
  c.fill();
  c.stroke();
  sapa(c, 96, 106, 42, '#8a4a24');
});
export const slikaZaslon = () => slika('zaslon', 160, 140, (c, w, h) => {
  c.fillStyle = '#0a0a24';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 26; i++) c.fillRect((i * 47) % w, (i * 29) % 90, 2, 2);
  c.fillStyle = '#3fae4f';
  c.fillRect(0, 116, w, 24);
  c.fillStyle = '#ffd23f';
  for (let i = 0; i < 4; i++) c.fillRect(70 + i * 20, 66 - (i % 2) * 14, 9, 9);
  // pas od kvadratića
  c.fillStyle = '#e8905a';
  for (const [x, y, a, b] of [[18, 92, 30, 14], [42, 80, 16, 16], [44, 74, 5, 7], [54, 74, 5, 7], [20, 104, 5, 12], [40, 104, 5, 12], [12, 86, 7, 8]]) c.fillRect(x, y, a, b);
  c.fillStyle = '#0a0a24';
  c.fillRect(52, 85, 3, 3);
  c.fillStyle = '#ff5f8a';
  c.font = 'bold 15px sans-serif';
  c.fillText('ŠAPE 1987', 8, 20);
});

// marama s kostima i kockasta zastava
export const slikaKocke = (vrsta, boja) => slika(`${vrsta}${boja}`, 128, 128, (c, w, h) => {
  c.fillStyle = `#${boja.toString(16).padStart(6, '0')}`;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffffff';
  if (vrsta === 'kocke') for (let i = 0; i < 24; i++) c.fillRect((i % 6) * 21.4, Math.floor(i / 6) * 32, i % 2 === Math.floor(i / 6) % 2 ? 21.4 : 0, 32);
  else for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) kost(c, 16 + x * 32 + (y % 2) * 16, 16 + y * 32, 9);
});
function kost(c, x, y, r) {
  c.lineCap = 'round';
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineWidth = r * 0.5;
  c.beginPath();
  c.moveTo(x - r * 0.7, y + r * 0.4);
  c.lineTo(x + r * 0.7, y - r * 0.4);
  c.stroke();
  for (const [a, b] of [[-0.95, 0.25], [-0.7, 0.75], [0.95, -0.25], [0.7, -0.75]]) {
    c.beginPath();
    c.arc(x + a * r, y + b * r, r * 0.34, 0, 7);
    c.fill();
  }
}

// sličice za trag iza psa: [koliko boja, crtaj(c, i)]
const krugT = (c, x, y, r, b) => {
  c.fillStyle = b;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const crtaT = (c, boja, w, t) => {
  c.strokeStyle = boja;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  t.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};
const TRAG = {
  t_srca: [3, (c, i) => srce(c, 32, 34, 22, ['#ff5f8a', '#ff8fb1', '#ff3f6a'][i])],
  t_licitari: [2, (c, i) => {
    srce(c, 32, 34, 25, i ? '#c8161f' : '#e02a34');
    c.strokeStyle = '#ffffff';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(32, 34, 8, 0, 7);
    c.stroke();
  }],
  t_kuglice: [5, (c, i) => {
    krugT(c, 32, 36, 22, ['#e8322e', '#ffc928', '#3a86ff', '#48d05a', '#ff7ac8'][i]);
    krugT(c, 25, 28, 6, 'rgba(255,255,255,.75)');
    c.fillStyle = '#e8c25a';
    c.fillRect(27, 6, 10, 9);
  }],
  t_zvijezde: [3, (c, i) => zvijezda(c, 32, 33, 28, ['#ffe14d', '#fff3b0', '#ffc13d'][i])],
  t_duga: [DUGA.length, (c, i) => krugT(c, 32, 32, 26, DUGA[i])],
  t_lisce: [3, (c, i) => {
    c.fillStyle = ['#d9742b', '#c2452d', '#e0a53a'][i];
    c.beginPath();
    c.moveTo(32, 4);
    c.quadraticCurveTo(62, 30, 32, 58);
    c.quadraticCurveTo(2, 30, 32, 4);
    c.fill();
    crtaT(c, 'rgba(70,30,10,.7)', 3, [[32, 10], [32, 63]]);
  }],
  t_snijeg: [2, (c, i) => {
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const t = (r, d = 0) => [32 + Math.cos(a + d) * r, 32 + Math.sin(a + d) * r];
      crtaT(c, ['#ffffff', '#bfe8ff'][i], 5, [[32, 32], t(28)]);
      crtaT(c, ['#ffffff', '#bfe8ff'][i], 4, [t(26, 0.35), t(16), t(26, -0.35)]);
    }
  }],
  t_vatra: [3, (c, i) => {
    for (const [k, b] of [[1, ['#ff5a14', '#ff7a1f', '#e8301f'][i]], [0.58, '#ffd23f']]) {
      c.fillStyle = b;
      c.beginPath();
      c.moveTo(32, 60);
      c.bezierCurveTo(32 - 34 * k, 60, 32 - 22 * k, 60 - 28 * k, 32 - 4 * k, 60 - 56 * k);
      c.bezierCurveTo(32 + 4 * k, 60 - 36 * k, 32 + 34 * k, 60 - 28 * k, 32, 60);
      c.fill();
    }
  }],
  t_mjehurici: [3, (c, i) => {
    krugT(c, 32, 32, 27, ['rgba(150,225,255,.4)', 'rgba(255,180,240,.4)', 'rgba(190,255,210,.4)'][i]);
    c.strokeStyle = 'rgba(255,255,255,.95)';
    c.lineWidth = 3;
    c.stroke();
    krugT(c, 22, 21, 6, '#ffffff');
  }],
  t_latice: [2, (c, i) => {
    c.fillStyle = ['#ffb0d0', '#ffd8e8'][i];
    c.beginPath();
    c.moveTo(32, 60);
    c.bezierCurveTo(2, 40, 10, 6, 26, 6);
    c.lineTo(32, 15);
    c.lineTo(38, 6);
    c.bezierCurveTo(54, 6, 62, 40, 32, 60);
    c.fill();
    crtaT(c, '#ff7fb0', 2, [[32, 52], [32, 30]]);
  }],
  t_note: [3, (c, i) => {
    const b = ['#ffd23f', '#7df0ff', '#ff8fd0'][i];
    krugT(c, 17, 50, 10, b);
    krugT(c, 47, 44, 10, b);
    crtaT(c, b, 6, [[25, 50], [25, 14], [55, 8], [55, 44]]);
    crtaT(c, b, 7, [[25, 20], [55, 14]]);
  }],
  t_sapice: [3, (c, i) => sapa(c, 32, 36, 30, ['#ffb05f', '#ffffff', '#8fd0ff'][i])],
  t_munje: [2, (c, i) => {
    c.fillStyle = ['#ffe83f', '#9fe8ff'][i];
    c.beginPath();
    for (const [x, y] of [[38, 2], [12, 36], [29, 36], [22, 62], [52, 25], [34, 25]]) c.lineTo(x, y);
    c.fill();
  }],
  t_kosti: [1, (c) => {
    crtaT(c, '#fff6e0', 12, [[20, 44], [44, 20]]);
    for (const [x, y] of [[12, 44], [20, 53], [44, 11], [53, 20]]) krugT(c, x, y, 9, '#fff6e0');
  }],
  t_dukati: [2, (c, i) => {
    krugT(c, 32, 32, 28, '#c98a1f');
    krugT(c, 32, 32, 23, ['#ffd23f', '#ffe68a'][i]);
    sapa(c, 32, 34, 14, '#c98a1f');
  }],
  t_galaksija: [4, (c, i) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, ['#b48cff', '#6fb8ff', '#ff8fe0', '#7dffe0'][i]);
    g.addColorStop(1, 'rgba(60,20,140,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    crtaT(c, 'rgba(255,255,255,.9)', 2, [[32, 4], [32, 60]]);
    crtaT(c, 'rgba(255,255,255,.9)', 2, [[4, 32], [60, 32]]);
  }],
  t_ruze: [2, (c, i) => {
    const b = [['#e8274a', '#a8122f', '#ff6f86'], ['#ff9fc0', '#e0608f', '#ffd0e0']][i];
    for (let k = 0; k < 5; k++) krugT(c, 32 + Math.cos(k * 1.257) * 14, 30 + Math.sin(k * 1.257) * 14, 14, b[k % 2 ? 0 : 2]);
    krugT(c, 32, 30, 15, b[0]);
    c.strokeStyle = b[1];
    c.lineWidth = 3;
    c.beginPath();
    for (let a = 0; a < 11; a += 0.3) c.lineTo(32 + Math.cos(a) * a * 1.15, 30 + Math.sin(a) * a * 1.15);
    c.stroke();
    crtaT(c, '#3f9a45', 6, [[14, 56], [26, 48]]);
  }],
  t_leptirici: [3, (c, i) => {
    const b = [['#ff7ac0', '#ffd0e8'], ['#7ab8ff', '#d8ecff'], ['#ffc23f', '#fff0b8']][i];
    for (const s of [-1, 1]) {
      c.fillStyle = b[0];
      c.beginPath();
      c.ellipse(32 + s * 15, 23, 14, 18, s * 0.6, 0, 7);
      c.ellipse(32 + s * 11, 45, 10, 12, -s * 0.5, 0, 7);
      c.fill();
      krugT(c, 32 + s * 17, 21, 6, b[1]);
    }
    crtaT(c, '#3a2440', 5, [[32, 16], [32, 52]]);
  }],
  t_dijamanti: [3, (c, i) => {
    const b = [['#7fe8ff', '#d8fbff', '#3fb0d8'], ['#ff9fe0', '#ffe0f6', '#d85fb0'], ['#c0a0ff', '#ece0ff', '#8a60e0']][i];
    const lik = (boja, t) => {
      c.fillStyle = boja;
      c.beginPath();
      for (const [x, y] of t) c.lineTo(x, y);
      c.fill();
    };
    lik(b[0], [[16, 10], [48, 10], [62, 26], [32, 60], [2, 26]]);
    lik(b[1], [[16, 10], [48, 10], [42, 26], [22, 26]]);
    lik(b[2], [[42, 26], [62, 26], [32, 60]]);
  }],
  t_lopte: [1, (c) => {
    krugT(c, 32, 32, 28, '#ffffff');
    c.strokeStyle = '#22242c';
    c.lineWidth = 3;
    c.stroke();
    const p = (x, y, r, k) => {
      c.fillStyle = '#22242c';
      c.beginPath();
      for (let j = 0; j < 5; j++) c.lineTo(x + Math.sin(k + j * 1.257) * r, y - Math.cos(k + j * 1.257) * r);
      c.fill();
    };
    p(32, 32, 10, 0);
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257;
      p(32 + Math.sin(a) * 24, 32 - Math.cos(a) * 24, 7, a + 0.63);
      crtaT(c, '#22242c', 2.5, [[32 + Math.sin(a) * 10, 32 - Math.cos(a) * 10], [32 + Math.sin(a) * 18, 32 - Math.cos(a) * 18]]);
    }
  }],
  t_dim: [3, (c, i) => {
    const b = ['rgba(120,130,150,.75)', 'rgba(170,178,195,.75)', 'rgba(90,96,115,.75)'][i];
    for (const [x, y, r] of [[22, 38, 17], [42, 36, 16], [32, 23, 16], [33, 40, 16]]) krugT(c, x, y, r, b);
  }],
  t_lubanje: [1, (c) => {
    crtaT(c, '#f7f3e8', 8, [[10, 48], [54, 60]]);
    crtaT(c, '#f7f3e8', 8, [[54, 48], [10, 60]]);
    krugT(c, 32, 25, 20, '#f7f3e8');
    c.fillRect(22, 36, 20, 13);
    for (const x of [24, 40]) krugT(c, x, 26, 6, '#2a2630');
    c.fillRect(30, 34, 4, 5);
    for (const x of [28, 35]) c.fillRect(x, 43, 2, 6);
  }],
  t_vocke: [4, (c, i) => {
    if (i === 0) {
      krugT(c, 20, 46, 13, '#e0202f');
      krugT(c, 45, 48, 13, '#e0202f');
      crtaT(c, '#4f8a3a', 4, [[20, 36], [36, 8], [45, 37]]);
    } else if (i === 1) {
      crtaT(c, '#ffd83f', 16, [[14, 18], [22, 40], [48, 50]]);
      crtaT(c, '#7a5a20', 5, [[13, 11], [13, 14]]);
    } else if (i === 2) {
      c.fillStyle = '#2f9a45';
      c.beginPath();
      c.arc(32, 20, 30, 0, Math.PI);
      c.fill();
      c.fillStyle = '#ff4f5f';
      c.beginPath();
      c.arc(32, 20, 24, 0, Math.PI);
      c.fill();
      for (const x of [20, 32, 44]) krugT(c, x, 29, 2.5, '#2a1a1a');
    } else {
      krugT(c, 32, 36, 24, '#ff9a2f');
      krugT(c, 24, 28, 6, '#ffc27a');
      crtaT(c, '#4faa45', 7, [[34, 12], [46, 7]]);
    }
  }],
  t_pikseli: [4, (c, i) => {
    c.fillStyle = ['#7dff8a', '#5fd0ff', '#ff6fd0', '#ffe14d'][i];
    ['.#....#.', '..#..#..', '.######.', '##.##.##', '########', '#.####.#', '#.#..#.#', '...##...'].forEach((r, y) => [...r].forEach((z, x) => z === '#' && c.fillRect(x * 8, y * 8, 8, 8)));
  }],
  t_konfeti: [4, (c, i) => {
    const b = ['#ff5a7a', '#4fc0ff', '#ffd83f', '#7fe08a'];
    [[14, 16, 0.4], [44, 12, 1.2], [30, 34, 2.2], [12, 50, 0.9], [50, 46, 2.8]].forEach(([x, y, a], k) => {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = b[(k + i) % 4];
      c.fillRect(-8, -4, 16, 8);
      c.restore();
    });
  }],
  t_kapi: [2, (c, i) => {
    c.fillStyle = ['#5fc0ff', '#a8e4ff'][i];
    c.beginPath();
    c.moveTo(32, 4);
    c.bezierCurveTo(44, 24, 54, 32, 54, 42);
    c.arc(32, 42, 22, 0, Math.PI);
    c.bezierCurveTo(10, 32, 20, 24, 32, 4);
    c.fill();
    krugT(c, 23, 42, 6, '#ffffff');
  }],
};
export const slikaTraga = (vrsta, i = 0) => slika(`trag${vrsta}${i}`, 64, 64, (c) => TRAG[vrsta][1](c, i));
export const TRAG_BOJA = Object.fromEntries(Object.entries(TRAG).map(([k, v]) => [k, v[0]]));
