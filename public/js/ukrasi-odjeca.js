// Odjeća za psa: majice, jakne, haljine i kostimi. Kroji se po trupu baš tog psa (kao prsluk iz
// opreme), a rukavi idu na gornji dio nogu i miču se s njima.
// gradi(g, i, b, pas): i = 0 trup, 1–2 prednje noge, 3–4 stražnje noge.
import * as THREE from 'three';
import { krpa, OS_Y, polumjer } from './oprema-modeli.js';
import { cvijet, dodaj, dvo, grupa, kugla, kutija, mat, masna, obruc, okoVrata, PI, rast, sjaj, srebro, stozac, valjak, VRAT, zivo, zlato, zvijezda, geo, oblik } from './ukrasi-alati.js';
import { sapa, slika, srce as srceS, zvijezda as zvijezdaS } from './ukrasi-slike.js';
import { svjetlije, tamnije } from './ukrasi-stil.js';

const BOK = 2.0; // dokle odjeća ide niz bok (radijani od leđa)
const OD = -0.3;
const DO = 0.19;
const M = 0.064;
const CRNO = 0x1f1c24;
const css = (b) => `#${b.toString(16).padStart(6, '0')}`;

// kroj je isti dok se pas ne promijeni
const skroji = (pas, kljuc, napravi) => ((pas.krojU ??= {})[kljuc] ??= napravi());
const komad = (g, pas, m, z0 = OD, z1 = DO, a0 = -BOK, a1 = BOK, d = M) => dodaj(g, skroji(pas, `${z0}|${z1}|${a0}|${a1}|${d}`, () => krpa(pas.trup, z0, z1, a0, a1, d)), m);
const rub = (g, pas, b, z) => komad(g, pas, mat(b, dvo), z - 0.014, z + 0.014, -BOK, BOK, M + 0.007);

/** Tkanina s nacrtanim uzorkom. Slika: gore prema glavi, sredina je na leđima, 512 × 256. */
const mTkanina = new Map();
function uzorak(ime, b, crtaj, extra = {}) {
  const k = `${ime}${b}`;
  if (!mTkanina.has(k)) {
    const t = slika(`odjeca${k}`, 512, 256, (c, w, h) => {
      c.fillStyle = css(b);
      c.fillRect(0, 0, w, h);
      crtaj(c, w, h);
    });
    mTkanina.set(k, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, ...extra }));
  }
  return mTkanina.get(k);
}
const pruge = (c, w, h, boja, n, vodoravno = true, udio = 0.5) => {
  c.fillStyle = boja;
  for (let i = 0; i < n; i++) vodoravno ? c.fillRect(0, (i / n) * h, w, (h / n) * udio) : c.fillRect((i / n) * w, 0, (w / n) * udio, h);
};
const poPolju = (w, h, nx, ny, f) => {
  for (let y = 0; y < ny; y++) for (let x = 0; x <= nx; x++) f(((x + (y % 2) * 0.5) / nx) * w, ((y + 0.5) / ny) * h, x + y * 7);
};

/** Majica: leđa i bokovi, pojas ispod trbuha i rubovi. */
function majica(g, pas, m, bRub, { od = OD, trbuh = m, rubovi = true } = {}) {
  komad(g, pas, m, od);
  komad(g, pas, trbuh, -0.17, 0.13, BOK - 0.06, PI * 2 - BOK + 0.06, 0.05);
  if (rubovi) {
    rub(g, pas, bRub, od);
    rub(g, pas, bRub, DO);
  }
}
function rukav(g, m, bRub, v = 0.15) {
  const c = dodaj(g, geo(`rukav${v}`, () => {
    const q = new THREE.CylinderGeometry(0.126, 0.1, v, 14, 1, true);
    q.scale(1, 1, 1.2);
    return q;
  }), m, 0, -0.06 - v / 2 + 0.075, 0);
  if (bRub !== undefined) rast(dodaj(c, obruc(0.102, 0.013), mat(bRub), 0, -v / 2, 0, PI / 2), 1, 1.2, 1);
}
/** Suknja: od pojasa se širi prema repu i leluja u naborima. */
function suknja(g, pas, m, { z0 = -0.12, z1 = -0.4, siri = 0.16, nabori = 9, val = 0.022, d = M, a = BOK } = {}) {
  return dodaj(g, skroji(pas, `suknja${z0}|${z1}|${siri}|${nabori}|${val}|${d}|${a}`, () => {
    const nz = 7;
    const na = nabori * 6;
    const P = [];
    const uv = [];
    const idx = [];
    for (let i = 0; i <= nz; i++) for (let j = 0; j <= na; j++) {
      const u = i / nz;
      const k = -a + (2 * a * j) / na;
      const R = polumjer(pas.trup, z0, k) + d + siri * u ** 0.8 + Math.sin(j * (PI / 3)) * val * (0.3 + u);
      P.push(Math.sin(k) * R, OS_Y + Math.cos(k) * R, z0 + (z1 - z0) * u);
      uv.push(1 - j / na, 1 - u);
      if (i < nz && j < na) {
        const q = i * (na + 1) + j;
        idx.push(q, q + 1, q + na + 1, q + 1, q + na + 2, q + na + 1);
      }
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    o.setIndex(idx);
    o.computeVertexNormals();
    return o;
  }), m);
}
// gdje je površina odjeće na leđima (za gumbe, mašne, bodlje)
const naLedima = (pas, z, a = 0, d = M) => {
  const R = polumjer(pas.trup, z, a) + d;
  return [Math.sin(a) * R, OS_Y + Math.cos(a) * R, z];
};
const kapuljaca = (g, m, bRub) => {
  // spuštena kapuljača iza vrata
  rast(dodaj(g, geo('kapuljaca', () => new THREE.TorusGeometry(0.2, 0.062, 10, 22, PI * 1.15)), m, 0, 0.8, 0.26, -0.75, 0, -PI * 0.075), 1.05, 0.95, 1.1);
  if (bRub !== undefined) dodaj(g, geo('kapuljacaRub', () => new THREE.TorusGeometry(0.196, 0.034, 8, 22, PI * 1.15)), mat(bRub), 0, 0.825, 0.295, -0.75, 0, -PI * 0.075);
};

export const GRADI_ODJECA = {
  // ------------------------------------------------------------ za kujice
  d_tutu(g, i, b, pas) {
    if (i) return;
    majica(g, pas, mat(b, dvo), svjetlije(b, 0.5), { od: -0.12 });
    [[0, 0.2, 0.35], [-0.035, 0.25, 0.55], [-0.07, 0.21, 0.75]].forEach(([z, s, k], j) => suknja(g, pas, mat(svjetlije(b, k), { ...dvo, transparent: true, opacity: 0.86 }), { z0: -0.12 + z * 0.6, z1: -0.2 + z * 1.5, siri: s, nabori: 13, val: 0.026, d: M + j * 0.003, a: 2.2 }));
    masna(g, mat(b), ...naLedima(pas, -0.1, 0, M + 0.03), 0.9);
  },
  d_tockice(g, i, b, pas) {
    const m = uzorak('tockice', b, (c, w, h) => {
      c.fillStyle = '#ffffff';
      poPolju(w, h, 12, 6, (x, y) => {
        c.beginPath();
        c.arc(x, y, 9, 0, 7);
        c.fill();
      });
    });
    if (i > 2) return;
    if (i) return rukav(g, m, 0xffffff, 0.1);
    majica(g, pas, m, 0xffffff, { od: -0.1 });
    suknja(g, pas, m, { z0: -0.1, z1: -0.42, siri: 0.13 });
    komad(g, pas, mat(0xffffff, dvo), -0.125, -0.085, -BOK, BOK, M + 0.012);
    masna(g, mat(0xffffff), ...naLedima(pas, -0.1, 0, M + 0.03), 0.75);
  },
  d_princeza(g, i, b, pas) {
    if (i > 2) return;
    if (i) {
      rast(dodaj(g, kugla(0.13), mat(svjetlije(b, 0.35)), 0, 0.0, 0), 1, 0.85, 1.15);
      rast(dodaj(g, obruc(0.1, 0.014), zlato(), 0, -0.09, 0, PI / 2), 1, 1.15, 1);
      return;
    }
    const s = uzorak('princeza', b, (c, w, h) => {
      c.fillStyle = 'rgba(255,255,255,.85)';
      poPolju(w, h, 9, 4, (x, y, n) => zvijezdaS(c, x, y, n % 2 ? 9 : 15, '#fff2b8'));
    });
    majica(g, pas, mat(b, dvo), 0xf2c14e, { od: -0.08 });
    suknja(g, pas, mat(svjetlije(b, 0.6), dvo), { z0: -0.08, z1: -0.45, siri: 0.15, nabori: 11 });
    suknja(g, pas, s, { z0: -0.075, z1: -0.37, siri: 0.2, nabori: 7, val: 0.03, d: M + 0.012 });
    komad(g, pas, zlato(), -0.1, -0.07, -BOK, BOK, M + 0.022);
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) dodaj(g, geo('dragulj', () => new THREE.OctahedronGeometry(0.022)), sjaj(a ? 0xffffff : 0xff6fb0, 0.4), ...naLedima(pas, -0.085, a, M + 0.03));
  },
  d_kimono(g, i, b, pas) {
    const m = uzorak('kimono', b, (c, w, h) => {
      poPolju(w, h, 6, 3, (x, y, n) => {
        for (let k = 0; k < 5; k++) {
          c.fillStyle = n % 3 ? '#fff0f5' : '#ffc8dc';
          c.beginPath();
          c.arc(x + Math.cos(k * 1.257) * 10, y + Math.sin(k * 1.257) * 10, 8, 0, 7);
          c.fill();
        }
        c.fillStyle = '#ffd23f';
        c.beginPath();
        c.arc(x, y, 5, 0, 7);
        c.fill();
      });
    });
    if (i > 2) return;
    if (i) return rukav(g, m, 0xfff6ea, 0.17);
    majica(g, pas, m, 0xfff6ea);
    const p = mat(tamnije(b, 0.4), dvo);
    komad(g, pas, p, -0.15, -0.02, -BOK, BOK, M + 0.014);
    komad(g, pas, zlato(), -0.093, -0.077, -BOK, BOK, M + 0.022);
    const [x, y, z] = naLedima(pas, -0.085, 0, M + 0.06);
    const o = grupa(g, x, y, z);
    dodaj(o, kutija(0.26, 0.07, 0.11), p);
    dodaj(o, kutija(0.055, 0.085, 0.125), zlato());
  },
  d_cvjetna(g, i, b, pas) {
    if (i > 2) return;
    const m = mat(b, dvo);
    if (i) {
      cvijet(g, i === 1 ? -0.1 : 0.1, 0.02, 0.06, 0xffffff, 1.1).rotation.y = i === 1 ? -0.9 : 0.9;
      return;
    }
    majica(g, pas, m, 0x4a9a4a, { od: -0.1 });
    suknja(g, pas, mat(0x5fae55, dvo), { z0: -0.1, z1: -0.43, siri: 0.12, nabori: 8 });
    const B = [0xffffff, svjetlije(b, 0.4), 0xffd86a, b];
    for (let r = 0; r < 3; r++) for (let j = -3; j <= 3; j++) {
      const a = j * 0.52 + (r % 2) * 0.26;
      if (Math.abs(a) > 1.9) continue;
      const z = -0.17 - r * 0.09;
      const R = polumjer(pas.trup, -0.1, a) + M + 0.12 * ((r + 1) / 3.4) ** 0.8 + 0.03;
      const c = cvijet(g, Math.sin(a) * R, OS_Y + Math.cos(a) * R, z, B[(j + r + 4) % 4], 1.05);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.sin(a), Math.cos(a), 0.15).normalize());
    }
  },
  d_sirena(g, i, b, pas) {
    const m = uzorak('ljuske', b, (c, w, h) => {
      for (let y = 9; y >= 0; y--) for (let x = 0; x <= 20; x++) {
        c.fillStyle = css([b, svjetlije(b, 0.25), tamnije(b, 0.75)][(x + y * 2) % 3]);
        c.strokeStyle = 'rgba(255,255,255,.35)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc((x + (y % 2) * 0.5) * (w / 20), (9 - y) * (h / 9), 17, 0, 7);
        c.fill();
        c.stroke();
      }
    }, { emissive: 0x10282c });
    if (i > 2) {
      rast(dodaj(g, kugla(0.13), m, 0, -0.02, 0), 1, 1.25, 1.2);
      return;
    }
    if (i) return;
    majica(g, pas, m, 0xfff0d8);
    for (const s of [-1, 1]) rast(dodaj(g, kugla(0.06), mat(0xffb0c8), s * 0.11, 0.62, 0.52), 1, 1, 0.5);
  },
  d_rubina(g, i, b, pas) {
    // slavonska rubina: bijelo platno, crveni vez i šlingana čipka
    const m = uzorak('rubina', 0xfbf6ea, (c, w, h) => {
      const v = css(b);
      for (const y of [20, h - 24]) {
        c.fillStyle = v;
        for (let x = 0; x < w; x += 32) {
          c.save();
          c.translate(x + 16, y);
          c.rotate(PI / 4);
          c.fillRect(-9, -9, 18, 18);
          c.restore();
          c.fillRect(x - 3, y - 3, 6, 6);
        }
      }
      for (const x of [w * 0.3, w * 0.5, w * 0.7]) for (const [dy, r] of [[0.32, 13], [0.5, 18], [0.68, 13]]) {
        srceS(c, x, h * dy, r, v);
      }
    });
    if (i > 2) return;
    if (i) {
      rast(dodaj(g, kugla(0.135), mat(0xfbf6ea), 0, -0.01, 0), 1, 0.95, 1.15);
      rast(dodaj(g, obruc(0.1, 0.016), mat(b), 0, -0.11, 0, PI / 2), 1, 1.15, 1);
      return;
    }
    majica(g, pas, m, b, { od: -0.12 });
    suknja(g, pas, m, { z0: -0.12, z1: -0.44, siri: 0.13, nabori: 12, val: 0.017 });
    komad(g, pas, mat(b, dvo), -0.145, -0.095, -BOK, BOK, M + 0.012);
  },

  // ------------------------------------------------------------ za mužjake
  d_dres(g, i, b, pas) {
    const dres = uzorak('dres', b, (c, w, h) => {
      c.fillStyle = css(tamnije(b, 0.78));
      for (let k = 0; k < 8; k++) c.fillRect((k / 8) * w, 0, w / 16, h);
      c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = '900 150px sans-serif';
      c.fillText('10', w / 2, h * 0.86);
      sapa(c, w / 2, 36, 20, '#ffffff');
    });
    if (i > 2) return;
    if (i) return rukav(g, mat(b, dvo), 0xffffff, 0.13);
    majica(g, pas, dres, 0xffffff);
  },
  d_kockice(g, i, b, pas) {
    const m = uzorak('kockice', 0xffffff, (c, w) => {
      c.fillStyle = '#d8202f';
      for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) if ((x + y) % 2) c.fillRect(x * (w / 12), y * 42.7, w / 12, 42.7);
    });
    if (i > 2) return;
    if (i) return rukav(g, mat(i === 1 ? 0xd8202f : 0xffffff, dvo), 0x2456b8, 0.13);
    majica(g, pas, m, 0x2456b8);
  },
  d_odijelo(g, i, b, pas) {
    const m = mat(b, dvo);
    if (i > 2) return;
    if (i) {
      rukav(g, m, 0xffffff, 0.17);
      return;
    }
    majica(g, pas, m, tamnije(b, 0.6), { trbuh: mat(0xffffff, dvo) });
    komad(g, pas, mat(tamnije(b, 0.6), dvo), -0.3, -0.12, -0.03, 0.03, M + 0.006);
    // prednji dio: bijela košulja, reveri i mašna
    rast(dodaj(g, kugla(0.2), mat(0xffffff), 0, 0.63, 0.36), 0.88, 1.05, 1.2);
    for (const s of [-1, 1]) {
      const r = dodaj(g, kutija(0.075, 0.26, 0.02), mat(tamnije(b, 0.6)), s * 0.125, 0.64, 0.55, 0.1, s * 0.62, -s * 0.28);
      dodaj(r, kutija(0.055, 0.055, 0.022), mat(b), s * 0.02, 0.06, 0.004, 0, 0, PI / 4);
    }
    masna(g, mat(0xc4202f), 0, 0.66, 0.615, 0.95);
    for (const y of [0.57, 0.51]) dodaj(g, kugla(0.012), mat(CRNO), 0, y, 0.585);
    okoVrata(g, 0.028, mat(0xffffff));
  },
  d_kozna(g, i, b, pas) {
    const m = mat(b, { emissive: tamnije(b, 0.2), ...dvo });
    if (i > 2) return;
    if (i) return rukav(g, m, tamnije(b, 0.5), 0.17);
    majica(g, pas, m, tamnije(b, 0.5));
    for (const a of [-0.55, 0.55]) komad(g, pas, srebro(), -0.27, 0.15, a - 0.025, a + 0.025, M + 0.007);
    for (const s of [-1, 1]) {
      komad(g, pas, srebro(), -0.16, -0.02, s * 1.4 - 0.022, s * 1.4 + 0.022, M + 0.007);
      for (let j = 0; j < 4; j++) dodaj(g, stozac(0.015, 0.035, 6), srebro(), ...naLedima(pas, 0.15, s * (0.8 + j * 0.22), M + 0.015)).rotation.z = -s * (0.8 + j * 0.22);
    }
    const [x, y, z] = naLedima(pas, -0.05, 0, M + 0.012);
    dodaj(g, zvijezda(0.085, 0.012), mat(0xf4f4f8), x, y, z, -PI / 2);
    rast(dodaj(g, geo('kozOvratnik', () => new THREE.TorusGeometry(0.225, 0.04, 6, 22, PI * 1.3)), m, 0, 0.78, 0.31, -0.8, 0, -PI * 0.15), 1, 1, 1);
  },
  d_mornar(g, i, b, pas) {
    const m = uzorak('mornar', 0xffffff, (c, w, h) => pruge(c, w, h, css(b), 7, true, 0.45));
    if (i > 2) return;
    if (i) return rukav(g, mat(0xffffff, dvo), b, 0.14);
    majica(g, pas, m, b);
    // mornarski ovratnik
    komad(g, pas, mat(b, dvo), 0.03, 0.2, -0.75, 0.75, M + 0.014);
    komad(g, pas, mat(0xffffff, dvo), 0.05, 0.062, -0.68, 0.68, M + 0.02);
    masna(g, mat(0xd8303f), 0, 0.63, 0.6, 0.9);
    okoVrata(g, 0.03, mat(b));
  },
  d_junak(g, i, b, pas) {
    const m = mat(b, { emissive: tamnije(b, 0.18), ...dvo });
    if (i) return rukav(g, m, 0xffd23f, i > 2 ? 0.17 : 0.15);
    majica(g, pas, m, 0xffd23f, { trbuh: mat(0xffd23f, dvo) });
    komad(g, pas, mat(0xffd23f, dvo), -0.21, -0.15, -BOK, BOK, M + 0.01);
    const [x, y, z] = naLedima(pas, 0.02, 0, M + 0.012);
    const o = grupa(g, x, y, z);
    o.rotation.x = -PI / 2;
    rast(dodaj(o, valjak(0.1, 0.1, 0.012, 5), mat(0xffd23f), 0, 0, 0, PI / 2, 0, 0), 1.15, 1, 1);
    dodaj(o, oblik('junakMunja', (q) => {
      for (const [n, [a, c]] of [[0.02, 0.075], [-0.045, -0.005], [-0.005, -0.005], [-0.02, -0.075], [0.045, 0.015], [0.006, 0.015]].entries()) q[n ? 'lineTo' : 'moveTo'](a, c);
    }, 0.02), mat(tamnije(b, 0.6)), 0, 0, 0.004);
  },
  d_traper(g, i, b, pas) {
    const m = uzorak('traper', b, (c, w, h) => {
      c.fillStyle = 'rgba(255,255,255,.08)';
      for (let x = 0; x < w; x += 6) c.fillRect(x, 0, 2, h);
      c.strokeStyle = '#f0a84a';
      c.lineWidth = 3;
      c.setLineDash?.([9, 6]);
      for (const x of [w * 0.3, w * 0.7]) c.strokeRect(x - 34, h * 0.35, 68, 80);
      c.beginPath();
      c.moveTo(w * 0.36, 10);
      c.lineTo(w * 0.5, h * 0.28);
      c.lineTo(w * 0.64, 10);
      c.stroke();
      c.setLineDash?.([]);
      srceS(c, w * 0.5, h * 0.62, 26, '#e83a4a');
      zvijezdaS(c, w * 0.7, h * 0.5, 17, '#ffd23f');
    });
    if (i) return;
    majica(g, pas, m, tamnije(b, 0.7));
    // čupavi rub oko ramena
    for (let j = -6; j <= 6; j++) {
      const a = j * 0.3;
      rast(dodaj(g, kugla(0.048), mat(0xf7efe0), ...naLedima(pas, 0.19, a, M + 0.005)), 1, 1, 0.8);
    }
  },
  d_becar(g, i, b, pas) {
    // bećarski prsluk: tamni baršun, zlatni vez i dukati umjesto gumba
    const m = uzorak('becar', b, (c, w, h) => {
      c.strokeStyle = '#f2c14e';
      c.lineWidth = 5;
      c.strokeRect(w * 0.06, 16, w * 0.88, h - 32);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(w / 2 + s * (50 + k * 50), h * 0.5, 34 - k * 8, 0, 5);
        c.stroke();
      }
      srceS(c, w / 2, h * 0.5, 34, '#f2c14e');
      srceS(c, w / 2, h * 0.5, 22, '#c4202f');
    });
    if (i > 2) return;
    if (i) return rukav(g, mat(0xfbf6ea, dvo), 0xc4202f, 0.19);
    majica(g, pas, m, 0xf2c14e);
    for (const s of [-1, 1]) for (let j = 0; j < 4; j++) dodaj(g, valjak(0.02, 0.02, 0.008, 12), zlato(), ...naLedima(pas, -0.2 + j * 0.1, s * 1.75, M + 0.008)).rotation.z = -s * 1.75;
  },

  // ------------------------------------------------------------ za sve
  d_hudica(g, i, b, pas) {
    const m = mat(b, dvo);
    if (i > 2) return;
    if (i) return rukav(g, m, tamnije(b, 0.7), 0.18);
    const l = uzorak('hudica', b, (c, w, h) => {
      sapa(c, w / 2, h * 0.52, 62, '#ffffff');
    });
    majica(g, pas, l, tamnije(b, 0.7), { trbuh: m });
    kapuljaca(g, m, tamnije(b, 0.7));
    for (const s of [-1, 1]) {
      dodaj(g, valjak(0.007, 0.007, 0.15, 6), mat(0xffffff), s * 0.05, 0.57, 0.575, 0.12);
      dodaj(g, kugla(0.013), mat(0xffffff), s * 0.05, 0.495, 0.566);
    }
  },
  d_dzemper(g, i, b, pas) {
    const m = uzorak('dzemper', b, (c, w, h) => {
      c.fillStyle = '#ffffff';
      for (const y of [12, h - 26]) for (let x = 0; x < w; x += 24) {
        c.beginPath();
        c.moveTo(x, y + 14);
        c.lineTo(x + 12, y);
        c.lineTo(x + 24, y + 14);
        c.fill();
      }
      c.strokeStyle = '#ffffff';
      c.lineCap = 'round';
      c.lineWidth = 5;
      for (const x of [w * 0.14, w * 0.38, w * 0.62, w * 0.86]) for (let k = 0; k < 6; k++) {
        const a = (k * PI) / 3;
        const t = (r, d = 0) => [x + Math.cos(a + d) * r, h / 2 + Math.sin(a + d) * r];
        c.beginPath();
        c.moveTo(x, h / 2);
        c.lineTo(...t(40));
        c.moveTo(...t(38, 0.32));
        c.lineTo(...t(25));
        c.lineTo(...t(38, -0.32));
        c.stroke();
      }
    });
    if (i > 2) return;
    if (i) return rukav(g, mat(b, dvo), 0xffffff, 0.18);
    majica(g, pas, m, 0xffffff);
    okoVrata(g, 0.05, mat(b));
  },
  d_kabanica(g, i, b, pas) {
    const m = mat(b, { emissive: tamnije(b, 0.2), ...dvo });
    if (i > 2) return;
    if (i) return rukav(g, m, undefined, 0.16);
    komad(g, pas, m);
    suknja(g, pas, m, { z0: -0.2, z1: -0.46, siri: 0.08, nabori: 5, val: 0.012 });
    rub(g, pas, svjetlije(b, 0.6), DO);
    kapuljaca(g, m, svjetlije(b, 0.6));
    for (let j = 0; j < 4; j++) dodaj(g, valjak(0.018, 0.018, 0.01, 12), mat(0xffffff), ...naLedima(pas, 0.13 - j * 0.1, 0, M + 0.006));
  },
  d_pidzama(g, i, b, pas) {
    const m = uzorak('pidzama', b, (c, w, h) => {
      poPolju(w, h, 7, 4, (x, y, n) => {
        if (n % 2) return zvijezdaS(c, x, y, 13, '#fff2a8');
        c.fillStyle = '#fff2a8';
        c.beginPath();
        c.arc(x, y, 16, 0, 7);
        c.fill();
        c.fillStyle = css(b);
        c.beginPath();
        c.arc(x + 8, y - 4, 14, 0, 7);
        c.fill();
      });
    });
    if (i) return rukav(g, mat(b, dvo), 0xfff6ea, i > 2 ? 0.2 : 0.19);
    majica(g, pas, m, 0xfff6ea);
  },
  d_kostur(g, i, b, pas) {
    const m = uzorak('kostur', CRNO, (c, w, h) => {
      c.strokeStyle = c.fillStyle = css(b);
      c.lineCap = 'round';
      c.lineWidth = 11;
      for (let k = 0; k < 6; k++) {
        const y = 26 + k * 40;
        c.beginPath();
        c.moveTo(w * 0.17, y + 22);
        c.quadraticCurveTo(w * 0.32, y - 10, w * 0.46, y);
        c.moveTo(w * 0.83, y + 22);
        c.quadraticCurveTo(w * 0.68, y - 10, w * 0.54, y);
        c.stroke();
        c.fillRect(w / 2 - 13, y - 13, 26, 24);
      }
    }, { emissive: 0x15151a });
    if (i) {
      rukav(g, mat(CRNO, dvo), undefined, 0.17);
      for (const s of [-1, 1]) dodaj(g, valjak(0.013, 0.013, 0.12, 8), mat(b), s * 0.122, -0.06, 0.01);
      return;
    }
    majica(g, pas, m, CRNO, { rubovi: false });
  },
  d_tigar(g, i, b, pas) {
    const m = uzorak('tigar', b, (c, w, h) => {
      c.fillStyle = '#241a18';
      for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
        const y = 14 + k * 42 + (s > 0 ? 14 : 0);
        c.beginPath();
        c.moveTo(w / 2 + s * 22, y);
        c.quadraticCurveTo(w / 2 + s * 130, y - 12, w / 2 + s * 235, y + 34);
        c.quadraticCurveTo(w / 2 + s * 120, y + 18, w / 2 + s * 22, y);
        c.fill();
      }
    });
    if (i) {
      rukav(g, mat(b, dvo), undefined, 0.16);
      for (const y of [-0.02, -0.075]) rast(dodaj(g, obruc(0.116, 0.011), mat(0x241a18), 0, y, 0, PI / 2), 1, 1.18, 1);
      return;
    }
    majica(g, pas, m, 0x241a18, { trbuh: mat(0xfff3de, dvo) });
  },
  d_hrenovka(g, i, b, pas) {
    if (i) return;
    const p = mat(0xe0a050);
    for (const s of [-1, 1]) rast(dodaj(g, geo('pecivo', () => new THREE.CapsuleGeometry(0.13, 0.42, 8, 18)), p, s * 0.245, 0.68, -0.06, PI / 2, 0, 0), 0.72, 1, 1.25);
    rast(dodaj(g, geo('hrenovka', () => new THREE.CapsuleGeometry(0.115, 0.52, 8, 18)), mat(0xc2502f), 0, 0.93, -0.07, PI / 2), 1.1, 1, 0.75);
    for (let j = 0; j < 15; j++) dodaj(g, kugla(0.026), mat(b), Math.sin(j * 0.9) * 0.055, 1.025, 0.24 - j * 0.044);
  },
  d_svemir(g, i, b, pas) {
    const m = mat(0xf0f2f8, { emissive: 0x1a1c24, ...dvo });
    if (i) {
      rukav(g, m, b, i > 2 ? 0.18 : 0.17);
      rast(dodaj(g, obruc(0.12, 0.012), mat(0xb8c0d0), 0, -0.02, 0, PI / 2), 1, 1.18, 1);
      return;
    }
    majica(g, pas, m, b);
    const [x, y, z] = naLedima(pas, -0.08, 0, M);
    const o = grupa(g, x, y + 0.045, z);
    dodaj(o, kutija(0.24, 0.12, 0.27), mat(0xdfe4ee));
    dodaj(o, kutija(0.16, 0.012, 0.12), mat(0x2a3040), 0, 0.062, 0.05);
    [0xff5040, 0x50ff80, 0xffd23f].forEach((c, j) => {
      const l = dodaj(o, kugla(0.015), new THREE.MeshBasicMaterial({ color: c }), -0.05 + j * 0.05, 0.072, 0.05);
      zivo(l, (t) => l.scale.setScalar(0.8 + Math.max(0, Math.sin(t * 4 + j * 2)) * 0.6));
    });
    for (const s of [-1, 1]) dodaj(o, valjak(0.035, 0.035, 0.24, 12), mat(b), s * 0.06, 0.035, -0.1, 0, 0, 0).scale.y = 0.5;
    dodaj(g, obruc(VRAT.R, 0.045), mat(0xb8c0d0), 0, VRAT.y, VRAT.z, VRAT.nagib);
  },
  d_ovcica(g, i, b, pas) {
    const m = mat(b);
    if (i) {
      for (let j = 0; j < 9; j++) dodaj(g, kugla(0.05), m, Math.cos(j * 0.7) * 0.1, 0.0 - (j % 3) * 0.045, Math.sin(j * 0.7) * 0.115);
      return;
    }
    for (let r = 0; r < 8; r++) for (let j = -4; j <= 4; j++) {
      const a = j * 0.46 + (r % 2) * 0.23;
      if (Math.abs(a) > 2.05) continue;
      dodaj(g, kugla(0.066), m, ...naLedima(pas, 0.17 - r * 0.068, a, 0.045)).scale.setScalar(0.95 + ((r * 3 + j + 9) % 4) * 0.08);
    }
  },
};
