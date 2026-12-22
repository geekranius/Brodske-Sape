// Kuće za ultra grafiku: pravi prozori s okvirom, klupčicom i staklom, vijenac, sokl, oluci,
// strehe i dovratnik. Zidovi, sudari i raspored prozora ostaju isti kao na nižoj grafici,
// samo se naslikani prozori zamijene geometrijom. Sve je instancirano: nekoliko crteža po gradu.
import * as THREE from 'three';
import { povrsina } from './povrsine.js';

// boje pročelja starog središta Broda
const PROCELJA = [0xd9b98a, 0xc98f72, 0xd8cdb4, 0xb9b48e, 0xcfa661, 0xb8c0bb, 0xd4a593, 0xe0d2ab];
const CVIJECE = [0xd8344a, 0xf28bb4, 0xf0b93a, 0xa86fd6, 0xffffff];
const KAPCI = [0x3f5a4a, 0x5a3a2a, 0x47586a, 0x6a4a34];

function slucaj(s) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * kuce: [{ x, z, y, w, d, h, rotY, floors, cols, door, roofH, zidovi, krov (boja) }]
 * Kuće izvan Broda zadaju i: stil ('drvo' = zidovi ostaju drveni, s gredama; 'zbuka'),
 * prep (koliko je krov širi od zida), skrij (jednostavni prozori i vrata koje geometrija zamijeni),
 * snijeg (bez oluka, s ledenim sigama).
 */
export function izgradiProcelja(root, kuce) {
  const grupa = new THREE.Group();
  grupa.name = 'procelja';
  grupa.userData.ultra = true;
  const lam = (c, r) => povrsina(new THREE.MeshLambertMaterial({ color: c }), r);
  const M = {
    okvir: lam(0xe9e2d2, 'beton'),
    drvo: lam(0xf0ece2, 'glatko'),
    kamen: lam(0xb8ac98, 'kamen'),
    vijenac: lam(0xe4dbc8, 'beton'),
    lim: lam(0x6d5a4c, 'metal'),
    kapci: lam(0xffffff, 'drvo'),
    vrata: lam(0x6a4228, 'drvo'),
    greda: lam(0x5b3d28, 'drvo'),
    krov: lam(0xffffff, 'crijep'),
    zavjesa: lam(0xe8e2d6, 'tkanina'),
  };
  // staklo: tamno, glatko i zrcali okolinu; noću iza nekih gori svjetlo
  const staklo = povrsina(new THREE.MeshLambertMaterial({ color: 0x18242a }), 'glatko');
  staklo.userData.pov.value.w = 1.35;
  const svijetli = povrsina(new THREE.MeshLambertMaterial({ color: 0x3a2f22, emissive: 0xffb35e, emissiveIntensity: 0 }), 'glatko');
  svijetli.userData.pov.value.w = 1.2;
  const kutija = new THREE.BoxGeometry(1, 1, 1);
  const cijev = new THREE.CylinderGeometry(1, 1, 1, 8);
  const siga = new THREE.ConeGeometry(1, 1, 6);
  siga.rotateX(Math.PI);
  const cvijet = new THREE.IcosahedronGeometry(1, 1);
  M.led = povrsina(new THREE.MeshLambertMaterial({ color: 0xdff2fb, transparent: true, opacity: 0.82 }), 'glatko');
  M.led.userData.pov.value.w = 1.1;
  M.cvijece = lam(0xffffff, 'glatko');
  const skup = new Map();
  const m4 = new THREE.Matrix4();
  const loc = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  let kuca = new THREE.Matrix4();
  const dodaj = (mat, x, y, z, w, h, d, opt = {}) => {
    const geo = opt.geo || (opt.cijev ? cijev : kutija);
    const k = `${mat.uuid}|${geo.uuid}|${opt.bezSjene ? 0 : 1}`;
    if (!skup.has(k)) skup.set(k, { mat, geo, sjena: !opt.bezSjene, list: [] });
    loc.compose(p.set(x, y, z), q.setFromEuler(e.set(opt.rx || 0, opt.ry || 0, opt.rz || 0)), s.set(w, h, d));
    skup.get(k).list.push([m4.clone().multiplyMatrices(kuca, loc), opt.c ?? null]);
  };

  kuce.forEach((k, br) => {
    const r = slucaj(br * 97 + 11);
    kuca = new THREE.Matrix4().compose(new THREE.Vector3(k.x, k.y || 0, k.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, k.rotY || 0, 0)), new THREE.Vector3(1, 1, 1));
    const { w, d, h, floors = 1, cols, stil } = k;
    const prep = k.prep ?? 0.9;
    const drvena = stil === 'drvo';
    const imaKapke = stil ? r() < 0.75 : r() < 0.55 && h > 5;
    const bojaKapka = KAPCI[Math.floor(r() * KAPCI.length)];
    // sokl i vijenac oko cijele kuće
    dodaj(M.kamen, 0, 0.32, 0, w + 0.16, 0.64, d + 0.16);
    if (drvena) {
      // brvnara: stupovi na uglovima, greda pod krovom i stršeći krajevi greda
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) dodaj(M.greda, sx * (w / 2 + 0.02), h / 2, sz * (d / 2 + 0.02), 0.3, h, 0.3);
      for (const sz of [-1, 1]) dodaj(M.greda, 0, h - 0.14, sz * (d / 2 + 0.05), w + 0.3, 0.26, 0.2);
      for (const sx of [-1, 1]) dodaj(M.greda, sx * (w / 2 + 0.05), h - 0.14, 0, 0.2, 0.26, d + 0.3);
      const n = Math.max(3, Math.round(w / 1.1));
      for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) dodaj(M.greda, -w / 2 + (i / n) * w, h - 0.05, sz * (d / 2 + prep * 0.22), 0.12, 0.14, prep * 0.5, { bezSjene: true });
    } else {
      dodaj(M.vijenac, 0, h - 0.14, 0, w + 0.34, 0.2, d + 0.34);
      dodaj(M.vijenac, 0, h - 0.34, 0, w + 0.18, 0.14, d + 0.18);
    }
    if (floors > 1) dodaj(M.vijenac, 0, h - (22 / 256 + (1 - 44 / 256) / floors) * h - 0.02, 0, w + 0.14, 0.13, d + 0.14);
    // strehe i oluci uz obje kosine, uspravne cijevi na uglovima
    const kosina = Math.atan2(k.roofH, (d + prep) / 2);
    for (const sz of [-1, 1]) {
      if (k.snijeg) {
        for (let i = 0; i < w * 3; i++) {
          const L = 0.12 + r() * r() * 0.6;
          dodaj(M.led, -w / 2 - 0.3 + r() * (w + 0.6), h - 0.02 - L / 2, sz * ((d + prep) / 2 - 0.02), 0.03 + L * 0.05, L, 0.03 + L * 0.05, { geo: siga, bezSjene: true });
        }
      } else dodaj(M.lim, 0, h - 0.04, sz * ((d + prep) / 2 + 0.05), 0.075, w + prep + 0.05, 0.075, { cijev: true, rz: Math.PI / 2 });
      for (const sx of [-1, 1]) {
        if (!k.snijeg && (sz > 0 || sx > 0)) dodaj(M.lim, sx * (w / 2 - 0.18), h / 2, sz * (d / 2 + 0.09), 0.05, h - 0.1, 0.05, { cijev: true });
        // daska na zabatu
        dodaj(M.greda, sx * ((w + prep) / 2 + 0.03), h + k.roofH / 2 + 0.02, sz * (d + prep) / 4, 0.06, 0.2, Math.hypot((d + prep) / 2, k.roofH) + 0.06, { rx: sz * kosina });
      }
    }
    // sljeme
    if (!k.snijeg) dodaj(M.krov, 0, h + k.roofH, 0, 0.13, w + prep + 0.05, 0.13, { cijev: true, rz: Math.PI / 2, c: k.krov });

    const strana = (dulj, dub, ry, naprijed) => {
      const cols = naprijed || !stil ? k.cols : Math.max(k.cols ? 1 : 0, Math.floor(dulj / 3.8));
      const S = 256;
      const cw = (S - 44) / cols;
      const fh = (S - 44) / floors;
      const ww = stil ? Math.min(1.2, (dulj / cols) * 0.5) : (Math.min(cw * 0.52, 28) / S) * dulj;
      const wh = stil ? Math.min(1.35, h * 0.3) : (Math.min(fh * 0.52, 34) / S) * h;
      const c = Math.cos(ry);
      const si = Math.sin(ry);
      const st = (mat, lx, y, lz, a, b, t, opt = {}) => dodaj(mat, lx * c + (dub + lz) * si, y, -lx * si + (dub + lz) * c, a, b, t, { ...opt, ry });
      for (let f = 0; f < floors; f++) {
        for (let i = 0; i < cols; i++) {
          const lx = -dulj / 2 + ((22 + i * cw + cw / 2) / S) * dulj;
          const y = stil ? (h * (floors - f - 0.46)) / floors : h * (1 - (22 + f * fh + fh / 2) / S);
          const uVratima = f === floors - 1 && Math.abs(lx) < (stil ? 1.15 : 0.75) + ww / 2;
          if (naprijed && k.door && uVratima) continue;
          const gori = r() < 0.42;
          st(gori ? svijetli : staklo, lx, y, 0.012, ww, wh, 0.02, { bezSjene: true });
          // kameni okvir je istaknut, pa staklo izgleda uvučeno u zid
          const o = 0.15;
          st(M.okvir, lx - ww / 2 - o / 2, y, 0.06, o, wh + o * 2, 0.15);
          st(M.okvir, lx + ww / 2 + o / 2, y, 0.06, o, wh + o * 2, 0.15);
          st(M.okvir, lx, y + wh / 2 + o * 0.6, 0.075, ww + o * 2.7, o * 1.2, 0.19);
          st(M.okvir, lx, y - wh / 2 - 0.06, 0.12, ww + o * 2.8, 0.1, 0.27);
          // drveni prozor: doprozornik, sredina i prečka
          const t = 0.055;
          st(M.drvo, lx - ww / 2 + t / 2, y, 0.035, t, wh, 0.05, { bezSjene: true });
          st(M.drvo, lx + ww / 2 - t / 2, y, 0.035, t, wh, 0.05, { bezSjene: true });
          st(M.drvo, lx, y, 0.04, t * 1.1, wh, 0.06, { bezSjene: true });
          st(M.drvo, lx, y + wh / 2 - t / 2, 0.035, ww, t, 0.05, { bezSjene: true });
          st(M.drvo, lx, y - wh / 2 + t / 2, 0.035, ww, t, 0.05, { bezSjene: true });
          st(M.drvo, lx, y + wh * 0.2, 0.035, ww, t * 0.8, 0.05, { bezSjene: true });
          if (stil && naprijed && r() < 0.7) {
            // cvijeće na prozoru
            st(M.vrata, lx, y - wh / 2 - 0.22, 0.24, ww + 0.2, 0.2, 0.26);
            const b = CVIJECE[Math.floor(r() * CVIJECE.length)];
            for (let j = 0; j < 14; j++) {
              const v = 0.05 + r() * 0.05;
              st(M.cvijece, lx + (r() - 0.5) * (ww + 0.1), y - wh / 2 - 0.1 + r() * 0.17, 0.17 + r() * 0.2, v, v, v, { geo: cvijet, bezSjene: true, c: k.snijeg ? 0xf4f8fb : r() < 0.42 ? 0x4c7a3a : b });
            }
          }
          if (r() < 0.5) {
            const zw = ww * (0.16 + r() * 0.12);
            for (const sx of [-1, 1]) st(M.zavjesa, lx + sx * (ww / 2 - zw / 2 - t), y, 0.024, zw, wh - t * 2, 0.01, { bezSjene: true });
          }
          if (imaKapke && ww < 1.7) {
            const kw = ww * 0.5;
            for (const sx of [-1, 1]) {
              const kx = lx + sx * (ww / 2 + o + kw / 2 + 0.02);
              st(M.kapci, kx, y, 0.05, kw, wh + 0.06, 0.045, { c: bojaKapka });
              const n = Math.max(4, Math.round(wh / 0.17));
              for (let j = 0; j < n; j++) st(M.kapci, kx, y - wh / 2 + ((j + 0.5) * wh) / n, 0.082, kw * 0.82, (wh / n) * 0.55, 0.03, { c: bojaKapka, bezSjene: true });
            }
          }
        }
      }
      if (naprijed && k.door) {
        // dovratnik, nadsvjetlo i prag; prava vrata iz igre ostaju između
        for (const sx of [-1, 1]) st(M.okvir, sx * 0.72, 1.3, 0.1, 0.22, 2.6, 0.26);
        st(M.okvir, 0, 2.7, 0.12, 1.8, 0.24, 0.32);
        st(svijetli, 0, 2.39, 0.05, 1.2, 0.34, 0.04, { bezSjene: true });
        st(M.kamen, 0, 0.09, 0.4, 1.9, 0.18, 0.8);
        for (const sx of [-0.29, 0.29]) for (const [yy, hh] of [[0.62, 0.72], [1.55, 0.9]]) st(M.vrata, sx, yy, 0.1, 0.42, hh, 0.05);
        st(M.lim, 0.07, 1.08, 0.15, 0.05, 0.16, 0.05);
      }
    };
    strana(w, d / 2, 0, true);
    strana(w, d / 2, Math.PI, false);
    strana(d, w / 2, Math.PI / 2, false);
    strana(d, w / 2, -Math.PI / 2, false);
  });

  const c = new THREE.Color();
  for (const { mat, geo, sjena, list } of skup.values()) {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([m, boja], i) => {
      im.setMatrixAt(i, m);
      if (boja != null) im.setColorAt(i, c.setHex(boja));
    });
    im.castShadow = sjena;
    im.receiveShadow = true;
    im.computeBoundingSphere();
    grupa.add(im);
  }
  root.add(grupa);

  // zidovi: umjesto naslikanih prozora žbuka u boji pročelja
  const skriveno = kuce.flatMap((k) => k.skrij || []);
  const zamjene = kuce.filter((k) => k.zidovi && k.stil !== 'drvo').map((k, i) => {
    const m = povrsina(new THREE.MeshLambertMaterial({ color: k.stil ? k.zid ?? 0xe6d9bf : PROCELJA[(i * 5 + 2) % PROCELJA.length] }), 'zbuka');
    return { zid: k.zidovi, staro: k.zidovi.material, novo: m };
  });
  return {
    grupa,
    prikazi(da) {
      grupa.visible = da;
      for (const o of skriveno) o.visible = !da;
      for (const z of zamjene) z.zid.material = da ? z.novo : z.staro;
    },
    noc(k) {
      svijetli.emissiveIntensity = Math.max(0, k * 1.5 - 0.1) * 1.6;
    },
  };
}
