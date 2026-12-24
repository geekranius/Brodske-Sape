// Divljina — otvoreni svijet za grebanje, izradu, gradnju i istraživanje, 1600 × 1600 m.
// U sredini je prvotna dolina (Livadski dol s Vatrištem, Hrastova šuma, Kameni brijeg, Jezero
// Zrcalo, Maglene močvare), a oko nje osam krajeva iz divljina-krajevi.js.
//
// Cijeli svijet nikad nije u memoriji grafike. Oko kamere se drži kvadrat komada od 64 m: tlo
// (pun oblik blizu, rjeđa mreža dalje), sudari i popis onoga što raste. Iza njega se do magle
// vidi jedna gruba mreža cijelog svijeta. Znamenitosti se grade kad im se pas prvi put približi.
import * as THREE from 'three';
import { skateTlo } from './sport-skate-pravila.js';
import { makeWaterMaterial } from './water.js';
import { circleCollider, boxCollider, blockedAt, supportAt, depenetrate, vaultTarget, BEZ_ZEMLJE } from './physics.js';
import { NavGrid } from './pathfind.js';
import { doradiTlo } from './priroda.js';
import {
  DV_BOUNDS, MREZA, N, NX, CELL, KOMAD, KOMADA, KOMADA_X, SIRINA, ISTOK, kljucKomada, VODA_Y, DV_SPAWN, MJESTA, POTOK, PARCELE, PARCELA, PREDJELI, UKRASI, BARA,
  ZEMLJA, VISINE, visinaVrha, visinaTla, predjelAt, novost, udjeli, sum2, uJezeru, uPotoku, uNovojVodi, distPolyline, visinaParcele, parcelaAt,
  putUdaljenost, komad, komadNa, komadNaX, komadIzvora, sportski, sportskaVoda, prostorNa,
} from './divljina-teren.js';
import { KRAJEVI, JEZERO2, OAZA, PUTEVI, TABORI, ZNAMENITOSTI, CUDA, METE, CISTO, IGRALISTA, AERODROMI, PROSTORI, SPORT_VODE } from './divljina-krajevi.js';
import { Rasuto } from './divljina-rasuto.js';
import { spojiNepomicno } from './spoji.js';
import { dodajMjesta } from './divljina-mjesta.js';
import { dodajLetenje } from './letenje-modeli.js';
import { dodajCuda } from './cuda-modeli.js';
import { dodajDogadanja } from './dogadanja-modeli.js';
import { dodajSportove } from './sport-igre.js';
import { nasipU, mostU, stazaDina } from './utrke-staze.js';
import { DV_ZONES } from './divljina-sadrzaj.js';
import { textBoard } from './papuk.js';
import { dodajPrugu } from './vlak-svijet.js';
import { DIONICE, prugaUdaljenost } from './vlak-pruga.js';
import { zemljaGeo, vodaGeo, ZemljaSudari } from './tlo-kocke.js';
import { S, VRH, mozeVan, podStupca, putVan, stupac } from './tlo-parcele.js';
import { mostUdaljenost, naMostu } from './mostovi.js';

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const dummy = new THREE.Object3D();

export function createDivljinaWorld(scene) {
  const root = new THREE.Group();
  root.name = 'divljinaWorld';
  scene.add(root);
  const colliders = [];
  const updaters = [];
  const gy = visinaTla;
  const addBox = (cx, cz, w, d, rotY = 0, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    const c = Object.assign(boxCollider(cx, cz, w, d, rotY, base + h, opts), { base });
    colliders.push(c);
    return c;
  };
  const addCircle = (cx, cz, r, h = 6, opts = {}) => {
    const base = opts.base ?? gy(cx, cz);
    const c = Object.assign(circleCollider(cx, cz, r, base + h, opts), { base });
    colliders.push(c);
    return c;
  };
  function box(w, h, d, mat, x, y, z, ry = 0, parent = root) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(rt, rb, h, mat, x, y, z, seg = 10, parent = root) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------- boje tla
  const B = (h) => new THREE.Color(h);
  const C = {
    dol: B(0x7fb04e), dol2: B(0x9cc45a), suma: B(0x4e7f3a), brijeg: B(0x9b9284), stijena: B(0x857c70),
    pijesak: B(0xe2cf96), mocvara: B(0x6a7a55), blato: B(0x6b5a40), zemlja: B(0x8a6a45), staza: B(0xb8935f),
    snijeg: B(0xf1f6fa), planina: B(0x86a070), litica: B(0x858b94), prasuma: B(0x3f7034), prasuma2: B(0x5a8a3a),
    kristal: B(0x9c93b8), kristal2: B(0xb9b2d0), kristalL: B(0x655d80), kanjon: B(0xd18a58), kanjon1: B(0xa94c2e), kanjon2: B(0xdf9a62),
    dine: B(0xecd592), dine2: B(0xd9b56a), more: B(0x86ba58), cvijet: B(0x8ecb55), cvijet2: B(0xaed468), gljive: B(0x5f7348), gljive2: B(0x74587a), mulj: B(0x4a4436),
    trag: B(0xb07a42), sport: B(0x74bb52), sport2: B(0x93cc62),
  };
  const tmp = new THREE.Color();
  const tmp2 = new THREE.Color();
  function staraBoja(x, z, y, out, pr = predjelAt(x, z)) {
    if (y < 0.55 && (uJezeru(x, z) || ((x - MJESTA.jezero.x) / (MJESTA.jezero.rx + 8)) ** 2 + ((z - MJESTA.jezero.z) / (MJESTA.jezero.rz + 8)) ** 2 < 1)) return out.copy(C.pijesak);
    if (z > -30 && z < 120 && x > 10 && x < 104 && distPolyline(POTOK, x, z) < 3.2) return out.copy(C.blato);
    if (pr === 'brijeg') return out.copy(y > 12 ? C.stijena : C.brijeg).lerp(C.dol, Math.max(0, 0.5 - y / 20));
    if (pr === 'suma') return out.copy(C.suma);
    if (pr === 'mocvara') return out.copy(C.mocvara);
    return out.copy(C.dol).lerp(C.dol2, 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.07));
  }
  // str = strmina (0 ravno, 1 okomito)
  const JETI_KRUG = IGRALISTA.find((a) => a.v === 'snijeg');
  const NOVE_BOJE = {
    snijeg(x, z, y, str, o) {
      // Jetijeva čistina je niže od granice snijega, ali kod jetija uvijek sniježi
      const jeti = (JETI_KRUG.r + 9 - Math.hypot(x - JETI_KRUG.x, z - JETI_KRUG.z)) / 9;
      const s = Math.min(1, Math.max(0, (y - 9 + 5 * sum2(x * 0.05, z * 0.05)) / 5, jeti));
      return o.copy(C.planina).lerp(C.snijeg, s).lerp(C.litica, Math.min(1, Math.max(0, (str - 0.34) * 5)));
    },
    prasuma: (x, z, y, str, o) => o.copy(C.prasuma).lerp(C.prasuma2, sum2(x * 0.06, z * 0.06)),
    kristal: (x, z, y, str, o) => o.copy(C.kristal).lerp(C.kristal2, Math.min(1, y / 24)).lerp(C.kristalL, Math.min(1, Math.max(0, (str - 0.28) * 4))),
    kanjon(x, z, y, str, o) {
      o.copy(C.kanjon);
      const lit = Math.min(1, Math.max(0, (str - 0.22) * 4));
      if (lit > 0) o.lerp(tmp2.copy(C.kanjon1).lerp(C.kanjon2, 0.5 + 0.5 * Math.sin(y * 1.9 + sum2(x * 0.04, z * 0.04) * 2)), lit);
      return o;
    },
    dine: (x, z, y, str, o) => (Math.hypot(x - OAZA.x, z - OAZA.z) < 34 + 6 * sum2(x * 0.2, z * 0.2) && y > 0.2 ? o.copy(C.dol2) : o.copy(C.dine2).lerp(C.dine, Math.min(1, y / 9))),
    more: (x, z, y, str, o) => o.copy(C.more),
    cvijet: (x, z, y, str, o) => o.copy(C.cvijet).lerp(C.cvijet2, sum2(x * 0.03, z * 0.03)),
    gljive: (x, z, y, str, o) => (Math.hypot(x - BARA.x, z - BARA.z) < BARA.r + 6 && y < 1 ? o.copy(C.mulj) : o.copy(C.gljive).lerp(C.gljive2, Math.min(1, Math.max(0, sum2(x * 0.045, z * 0.045) * 2 - 0.6)))),
  };
  const NOVE = KRAJEVI.map((k) => NOVE_BOJE[k.id]);
  const dio = new THREE.Color();
  /** Boja tla na (x, z), visina y, strmina str. Vraća zajednički objekt boje. */
  function bojaTla(x, z, y, str = 0, stara = staraBoja, k = novost(x, z)) {
    if (k < 1) stara(x, z, y, tmp);
    const sp = sportski(x, z);
    if (sp >= 1) {
      tmp.copy(C.sport).lerp(C.sport2, sum2(x * 0.03, z * 0.03));
      // dine buggy staze; pustinja se nastavlja i uz rubna brda južno i istočno od nje
      const naDinama = !!prostorNa(x, z)?.dine;
      const pijeska = naDinama ? 1 : Math.min((x - 840) / 40, (z - 412) / 6, Math.max(z - 720, x - 1748) / 24 + 1) + 0.35 * sum2(x * 0.06, z * 0.06) - 0.17;
      if (pijeska > 0) tmp.lerp(tmp2.copy(C.dine2).lerp(C.dine, Math.min(1, y / 11)).lerp(C.trag, naDinama ? 0.62 * stazaDina(x, z) : 0), Math.min(1, pijeska));
    }
    else if (k > 0) {
      const w = udjeli(x, z);
      let r = 0;
      let g = 0;
      let b = 0;
      for (let i = 0; i < w.length; i++) {
        if (w[i] <= 0) continue;
        NOVE[i](x, z, y, str, dio);
        r += dio.r * w[i];
        g += dio.g * w[i];
        b += dio.b * w[i];
      }
      dio.setRGB(r, g, b);
      const e = ((x - JEZERO2.x) / JEZERO2.rx) ** 2 + ((z - JEZERO2.z) / JEZERO2.rz) ** 2;
      if (e < 1.35 && y < 1.7) dio.lerp(C.pijesak, Math.min(1, (1.7 - y) * 2));
      if (k < 1) tmp.lerp(dio, k);
      else tmp.copy(dio);
      if (sp > 0) tmp.lerp(C.sport, sp);
    }
    const p = putUdaljenost(x, z);
    if (p < 2.6 && y > 0.2) tmp.lerp(C.staza, p < 1.5 ? 0.85 : (2.6 - p) * 0.77);
    return tmp.multiplyScalar(0.93 + 0.07 * Math.sin(x * 1.7 + z * 2.3));
  }

  // ---------------------------------------------------------------- tlo po komadima
  const tloMat = lam(0xffffff, { vertexColors: true });
  doradiTlo(tloMat);
  // tlo se pred kamerom ne razrjeđuje kao krošnje i zidovi (na strmini bi se vidjela rupa),
  // nego se kamera digne iznad brijega (world.strmo u game.js)
  const doradeno = tloMat.onBeforeCompile;
  tloMat.onBeforeCompile = (sh, rend) => {
    doradeno(sh, rend);
    sh.uniforms.uKamera = { value: new THREE.Vector4(0, 1, 1, 0) };
  };
  const HALF = MREZA.size / 2;
  const POLJA = KOMAD / CELL; // 32 polja po stranici komada
  const zemljaParcela = new Map(); // id parcele → { kljuc, sudari, mesh, voda, ix0, iz0 } (parcele na kojima se kopalo)
  // tlo ispod izmijenjene parcele se ne crta: umjesto njega su kocke
  function bezParcela(kx, kz, n, I) {
    const ix = kx * POLJA;
    const iz = kz * POLJA;
    const rupe = [...zemljaParcela.values()].filter((q) => q.ix0 <= ix + POLJA && q.ix0 + PARCELA.cells >= ix && q.iz0 <= iz + POLJA && q.iz0 + PARCELA.cells >= iz);
    if (!rupe.length) return null;
    const src = I.idx.array;
    const id = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      if (rupe.some((q) => ix + x >= q.ix0 && ix + x < q.ix0 + PARCELA.cells && iz + z >= q.iz0 && iz + z < q.iz0 + PARCELA.cells)) continue;
      const o = (z * n + x) * 6;
      for (let k = 0; k < 6; k++) id.push(src[o + k]);
    }
    // ni suknja: gdje rub komada prolazi kroz parcelu, visjela bi kao zelena zavjesa u rupi
    const naParceli = (v) => rupe.some((q) => ix + (v % (n + 1)) >= q.ix0 && ix + (v % (n + 1)) <= q.ix0 + PARCELA.cells && iz + Math.floor(v / (n + 1)) >= q.iz0 && iz + Math.floor(v / (n + 1)) <= q.iz0 + PARCELA.cells);
    for (let k = n * n * 6; k < src.length; k += 6) if (!naParceli(src[k]) || !naParceli(src[k + 1])) for (let o = 0; o < 6; o++) id.push(src[k + o]);
    return new THREE.BufferAttribute(new Uint16Array(id), 1);
  }
  const naKomadu = (kx, kz) => [...zemljaParcela.values()].some((q) => q.ix0 <= (kx + 1) * POLJA && q.ix0 + PARCELA.cells >= kx * POLJA && q.iz0 <= (kz + 1) * POLJA && q.iz0 + PARCELA.cells >= kz * POLJA);
  const indeksi = new Map();
  // mreža n × n polja i „suknja” uz rub koja skriva pukotine prema rjeđem susjedu
  function indeks(n) {
    if (indeksi.has(n)) return indeksi.get(n);
    const W = n + 1;
    const id = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const a = z * W + x;
      id.push(a, a + W, a + 1, a + W, a + W + 1, a + 1);
    }
    let s = W * W;
    const rub = [];
    for (let i = 0; i < n; i++) rub.push([i, 0]);
    for (let i = 0; i < n; i++) rub.push([n, i]);
    for (let i = n; i > 0; i--) rub.push([i, n]);
    for (let i = n; i > 0; i--) rub.push([0, i]);
    rub.forEach(([x, z], i) => {
      const j = (i + 1) % rub.length;
      const a = z * W + x;
      const b = rub[j][1] * W + rub[j][0];
      id.push(a, b, s + i, b, s + j, s + i);
    });
    s = { idx: new THREE.BufferAttribute(new Uint16Array(id), 1), rub: rub.map(([x, z]) => z * W + x) };
    indeksi.set(n, s);
    return s;
  }
  const vrh = (ix, iz) => visinaVrha(Math.max(0, Math.min(NX - 1, ix)), Math.max(0, Math.min(N - 1, iz)));
  function tloGeo(kx, kz, korak) {
    const n = POLJA / korak;
    const I = indeks(n);
    const W = n + 1;
    const br = W * W + I.rub.length;
    const pos = new Float32Array(br * 3);
    const nor = new Float32Array(br * 3);
    const col = new Float32Array(br * 3);
    const ix0 = kx * POLJA;
    const iz0 = kz * POLJA;
    let min = Infinity;
    let max = -Infinity;
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 3;
      const ix = ix0 + i * korak;
      const iz = iz0 + j * korak;
      const x = -HALF + ix * CELL;
      const z = -HALF + iz * CELL;
      const y = visinaVrha(ix, iz);
      const nx = vrh(ix - korak, iz) - vrh(ix + korak, iz);
      const nz = vrh(ix, iz - korak) - vrh(ix, iz + korak);
      const ny = 2 * CELL * korak;
      const L = Math.hypot(nx, ny, nz);
      pos[k] = x;
      pos[k + 1] = y;
      pos[k + 2] = z;
      nor[k] = nx / L;
      nor[k + 1] = ny / L;
      nor[k + 2] = nz / L;
      const c = bojaTla(x, z, y, 1 - ny / L);
      col[k] = c.r;
      col[k + 1] = c.g;
      col[k + 2] = c.b;
      if (y < min) min = y;
      if (y > max) max = y;
    }
    I.rub.forEach((v, i) => {
      const k = (W * W + i) * 3;
      for (let q = 0; q < 3; q++) {
        pos[k + q] = pos[v * 3 + q];
        nor[k + q] = nor[v * 3 + q];
        col[k + q] = col[v * 3 + q];
      }
      pos[k + 1] -= 1 + korak;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const svoj = bezParcela(kx, kz, n, I);
    g.userData.svojIndeks = !!svoj;
    g.setIndex(svoj || I.idx);
    const sr = new THREE.Vector3(-HALF + (kx + 0.5) * KOMAD, (min + max) / 2, -HALF + (kz + 0.5) * KOMAD);
    g.boundingSphere = new THREE.Sphere(sr, Math.hypot(KOMAD * 0.71, (max - min) / 2 + 3));
    return g;
  }

  // gruba mreža cijelog svijeta za pogled u daljinu; unutar učitanog kvadrata se ne crta
  const rupa = { value: new THREE.Vector4(0, 0, 0, 0) };
  let dalekoTlo = null;
  function napraviDaleko() {
    const n = 100;
    const nx = MREZA.segX / (MREZA.seg / n);
    const g = new THREE.PlaneGeometry(SIRINA, MREZA.size, nx, n);
    g.rotateX(-Math.PI / 2);
    g.translate(SIRINA / 2 - HALF, 0, 0);
    const p = g.attributes.position;
    const c = new Float32Array(p.count * 3);
    const korak = MREZA.seg / n;
    for (let i = 0; i < p.count; i++) p.setY(i, visinaVrha((i % (nx + 1)) * korak, Math.floor(i / (nx + 1)) * korak));
    g.computeVertexNormals();
    for (let i = 0; i < p.count; i++) {
      bojaTla(p.getX(i), p.getZ(i), p.getY(i), 1 - g.attributes.normal.getY(i)).toArray(c, i * 3);
      p.setY(i, p.getY(i) - 0.6);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = lam(0xffffff, { vertexColors: true });
    m.userData.unique = true;
    const osnovni = THREE.Material.prototype.onBeforeCompile;
    m.onBeforeCompile = (sh, rend) => {
      osnovni.call(m, sh, rend);
      sh.uniforms.uRupa = rupa;
      // kamera ne vidi dalje od 700 m: planine se prije toga spuste iza obzora, inače im rub odsiječe ravan rez
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDv;').replace('#include <begin_vertex>', `#include <begin_vertex>
vDv = transformed.xz;
transformed.y *= 1.0 - smoothstep( 430.0, 660.0, distance( transformed.xz, cameraPosition.xz ) );`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vDv;\nuniform vec4 uRupa;')
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( vDv.x > uRupa.x && vDv.x < uRupa.z && vDv.y > uRupa.y && vDv.y < uRupa.w ) discard;');
    };
    m.customProgramCacheKey = () => 'dvDaleko';
    dalekoTlo = new THREE.Mesh(g, m);
    dalekoTlo.name = 'daleko';
    dalekoTlo.userData.razmakIgnore = true;
    root.add(dalekoTlo);
  }
  // Rub učitanog kvadrata i gruba mreža iza njega nisu na istoj visini, pa se na strmini kroz
  // pukotinu vidjelo nebo. Šav je uska traka od jednog ruba do drugog.
  let sav = null;
  function dalekaVisina(ix, iz) {
    const K = MREZA.seg / 100;
    const gx = Math.min(MREZA.segX / K - 1, Math.floor(ix / K));
    const gz = Math.min(99, Math.floor(iz / K));
    const u = ix / K - gx;
    const v = iz / K - gz;
    const y = (a, b) => visinaVrha((gx + a) * K, (gz + b) * K);
    const h = u + v <= 1 ? y(0, 0) + (y(1, 0) - y(0, 0)) * u + (y(0, 1) - y(0, 0)) * v : y(1, 1) + (y(0, 1) - y(1, 1)) * (1 - u) + (y(1, 0) - y(1, 1)) * (1 - v);
    return h - 0.6;
  }
  function napraviSav(kx, kz, r) {
    const x0 = Math.max(0, (kx - r) * POLJA);
    const z0 = Math.max(0, (kz - r) * POLJA);
    const x1 = Math.min(NX - 1, (kx + r + 1) * POLJA);
    const z1 = Math.min(N - 1, (kz + r + 1) * POLJA);
    const pos = [];
    const nor = [];
    const col = [];
    const id = [];
    const strana = (ax, az, bx, bz) => {
      const n = Math.max(Math.abs(bx - ax), Math.abs(bz - az)) / 2;
      for (let i = 0; i <= n; i++) {
        const ix = ax + ((bx - ax) * i) / n;
        const iz = az + ((bz - az) * i) / n;
        const a = visinaVrha(ix, iz);
        const b = dalekaVisina(ix, iz);
        const x = -HALF + ix * CELL;
        const z = -HALF + iz * CELL;
        const nx = vrh(ix - 2, iz) - vrh(ix + 2, iz);
        const nz = vrh(ix, iz - 2) - vrh(ix, iz + 2);
        const ny = 4 * CELL;
        const L = Math.hypot(nx, ny, nz);
        const c = bojaTla(x, z, a, 1 - ny / L);
        const k = pos.length / 3;
        for (const y of [Math.min(a, b) - 0.3, Math.max(a, b)]) {
          pos.push(x, y, z);
          nor.push(nx / L, ny / L, nz / L);
          col.push(c.r, c.g, c.b);
        }
        if (i < n) id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    };
    // na samom rubu svijeta iza kvadrata nema ničega, pa ni šava
    if (z0 > 0) strana(x0, z0, x1, z0);
    if (z1 < N - 1) strana(x0, z1, x1, z1);
    if (x0 > 0) strana(x0, z0, x0, z1);
    if (x1 < NX - 1) strana(x1, z0, x1, z1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(id);
    if (!sav) {
      sav = new THREE.Mesh(g, tloMat);
      sav.name = 'savTla';
      sav.userData.razmakIgnore = true;
      sav.frustumCulled = false;
      root.add(sav);
    } else {
      sav.geometry.dispose();
      sav.geometry = g;
    }
  }

  /** Prošireno gradilište čopora ravna tlo: nova visina vrha odmah vrijedi, a komad se nacrta u idućoj slici. */
  function postaviVrh(ix, iz, y) {
    if (ix < 0 || iz < 0 || ix >= NX || iz >= N) return;
    VISINE[iz * NX + ix] = y;
    for (const dz of [-1, 1]) for (const dx of [-1, 1]) {
      const K = ucitani.get(kljucKomada(Math.floor((ix + dx) / POLJA), Math.floor((iz + dz) / POLJA)));
      if (K) K.prljav = true;
    }
  }
  // boja travnjaka parcele: ista kao na mreži od 2 m, pa se rub kocaka i okolnog tla ne vidi
  const boja2 = new THREE.Color();
  function bojaTrave(x, z, out) {
    const tocka = (a, b, o) => o.copy(bojaTla(a, b, visinaVrha((a + HALF) / CELL, (b + HALF) / CELL)));
    const x0 = Math.floor((x + HALF) / CELL) * CELL - HALF;
    const z0 = Math.floor((z + HALF) / CELL) * CELL - HALF;
    const px = x - x0 > 0;
    const pz = z - z0 > 0;
    if (!px && !pz) return tocka(x0, z0, out);
    // polovište brida ili dijagonale polja (dijagonala ide od (x, z+1) do (x+1, z))
    tocka(x0, pz ? z0 + CELL : z0, out);
    return out.lerp(tocka(px ? x0 + CELL : x0, z0, boja2), 0.5);
  }
  /**
   * Iskopana i nasuta zemlja na parceli. kljuc = zapis (isti kljuc = ništa novo), h = stupci,
   * mokro = stupci pod vodom. h = null vraća ravno tlo.
   */
  function postaviTlo(id, kljuc, h, mokro) {
    let Z = zemljaParcela.get(id);
    if (!Z && !h) return;
    if (Z?.kljuc === kljuc && h) return;
    const p = PARCELE[id];
    const y0 = visinaParcele(p);
    const komadiPrljavi = () => {
      for (const K of ucitani.values()) {
        if (K.kx * KOMAD - HALF <= p.x0 + PARCELA.size && (K.kx + 1) * KOMAD - HALF >= p.x0 && K.kz * KOMAD - HALF <= p.z0 + PARCELA.size && (K.kz + 1) * KOMAD - HALF >= p.z0) K.prljav = true;
      }
    };
    const makni = (m) => {
      m?.geometry.dispose();
      m?.removeFromParent();
    };
    if (!h) {
      makni(Z.mesh);
      makni(Z.voda);
      zemljaParcela.delete(id);
      ZEMLJA.delete(id);
      komadiPrljavi();
      return;
    }
    if (!Z) {
      Z = { sudari: new ZemljaSudari(p, y0), mesh: null, voda: null, ix0: Math.round((p.x0 + HALF) / CELL), iz0: Math.round((p.z0 + HALF) / CELL) };
      zemljaParcela.set(id, Z);
      komadiPrljavi();
    }
    Z.kljuc = kljuc;
    ZEMLJA.set(id, h);
    Z.sudari.h = h;
    Z.sudari.mokro = mokro;
    Z.van = null;
    Z.trava ||= new Map(); // boje travnjaka se ne mijenjaju, pa se računaju jednom
    const g = zemljaGeo(p, y0, h, (x, z, out) => {
      const k = x * 10000 + z;
      let b = Z.trava.get(k);
      if (!b) Z.trava.set(k, (b = bojaTrave(x, z, new THREE.Color())));
      return out.copy(b);
    });
    if (Z.mesh) {
      Z.mesh.geometry.dispose();
      Z.mesh.geometry = g;
    } else {
      Z.mesh = new THREE.Mesh(g, tloMat);
      Z.mesh.name = `zemlja_${id}`;
      Z.mesh.castShadow = true;
      Z.mesh.receiveShadow = true;
      Z.mesh.userData.razmakIgnore = true;
      root.add(Z.mesh);
    }
    makni(Z.voda);
    const v = vodaGeo(p, y0, mokro);
    Z.voda = v && new THREE.Mesh(v, bazenMat);
    if (Z.voda) {
      Z.voda.name = 'bazen';
      Z.voda.userData.razmakIgnore = true;
      root.add(Z.voda);
    }
  }
  const bazenMat = lam(0x4fa3c7, { transparent: true, opacity: 0.8 });
  /** Sudari sa stupcima zemlje oko (x, z). */
  function zemljaOko(x, z, r, out = []) {
    for (const Z of zemljaParcela.values()) Z.sudari.oko(x, z, r, out);
    return out;
  }
  const zemljaNa = (x, z) => (zemljaParcela.size ? zemljaParcela.get(parcelaAt(x, z)?.id)?.sudari : null);
  /** Tlo pod šapama: u tunelu njegovo dno, inače isto što i groundHeight. */
  const tloIspod = (x, z, footY) => zemljaNa(x, z)?.pod(x, z, footY) ?? gy(x, z);
  /** Donja ploha zemlje iznad psa (tunel, udubina), ili Infinity pod vedrim nebom. */
  const stropNad = (x, z, footY, r = 0.42) => zemljaNa(x, z)?.strop(x, z, footY, r) ?? Infinity;
  const uZemlji = (x, y, z) => zemljaNa(x, z)?.uZemlji(x, y, z) ?? y < gy(x, z);
  /** Zemljana stijenka tik ispred psa: { rise, c } (koliko je viša od šapa) ili null. */
  function stijenka(x, z, dx, dz, footY, r = 0.42, d = 0.2) {
    if (!zemljaParcela.size) return null;
    const c = blockedAt(zemljaOko(x + dx * d, z + dz * d, r), x + dx * d, z + dz * d, r, footY);
    return c ? { rise: c.h - footY, c } : null;
  }
  /**
   * Je li pas u rupi: 'duboko' (hodom se ne može van), 'plitko' (ispod ruba, ali put postoji) ili null.
   * Tko stoji na podu kuće iznad podruma nije u rupi.
   */
  function uRupi(x, z, footY) {
    if (!zemljaParcela.size) return null;
    const Z = zemljaParcela.get(parcelaAt(x, z)?.id);
    if (!Z) return null;
    const { p, y0, h, mokro } = Z.sudari;
    const i = stupac(Math.floor(x - p.x0), Math.floor(z - p.z0));
    if (i < 0) return null;
    if (footY > y0 + podStupca(h, i, footY - y0) + 0.6 && !mokro[i] && footY > y0 - 0.5) return null;
    Z.van ||= putVan(h, mokro);
    if (!mozeVan(Z.van, h, i, footY - y0)) return 'duboko';
    return footY < y0 - 0.5 ? 'plitko' : null;
  }
  /** Najbliže slobodno mjesto izvan rupe na koje pas može stati: { x, y, z } ili null. */
  function izlazIzRupe(x, z, footY, r = 0.42) {
    const Z = zemljaParcela.get(parcelaAt(x, z)?.id);
    const stanje = uRupi(x, z, footY);
    if (!stanje) return null;
    const { p, y0, h, mokro } = Z.sudari;
    const mjesta = [];
    const OKO = 6; // i izvan parcele, ako je iskopana do ruba
    for (let b = -OKO; b < S + OKO; b++) {
      for (let a = -OKO; a < S + OKO; a++) {
        const i = stupac(a, b);
        if (i >= 0 && (!mozeVan(Z.van, h, i, VRH) || mokro[i])) continue;
        const cx = p.x0 + a + 0.5;
        const cz = p.z0 + b + 0.5;
        mjesta.push({ i, x: cx, z: cz, d: (cx - x) ** 2 + (cz - z) ** 2 });
      }
    }
    mjesta.sort((a, b) => a.d - b.d);
    for (const m of mjesta) {
      let y = m.i >= 0 ? y0 + h[m.i] : world.groundHeight(m.x, m.z);
      // iz plitke rupe na rub, ne na drugu stubu u istoj rupi; vani ne u susjednu rupu ili vodu
      if (stanje === 'plitko' && y < footY + 0.5) continue;
      if (y < y0 - 0.5 && (m.i < 0 || footY > y - 0.5)) continue;
      if (m.i < 0 && isWater(m.x, m.z)) continue;
      y = Math.max(y, world.supportAt(m.x, m.z, y, r));
      if (!world.isBlocked(m.x, m.z, r, y + 0.01)) return { x: m.x, y, z: m.z };
    }
    return null;
  }

  // ---------------------------------------------------------------- voda: jezero i potok
  const J = MJESTA.jezero;
  const waterMat = makeWaterMaterial({ shore: { kind: 'elipsa', x: J.x, z: J.z, rx: J.rx, rz: J.rz }, shallow: 0x4fa3b0, deep: 0x2a6f8c, flow: [0.08, 0.05], opacity: 0.88 });
  const potokMat = makeWaterMaterial({ shallow: 0x5aa8b0, deep: 0x3a8296, flow: [0.6, 0.35], scale: 1.8, opacity: 0.86, foam: 0 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64), waterMat);
  lake.rotation.x = -Math.PI / 2;
  lake.scale.set(J.rx * 1.02, J.rz * 1.02, 1);
  lake.position.set(J.x, VODA_Y, J.z);
  lake.receiveShadow = true;
  lake.name = 'jezero';
  lake.userData.razmakIgnore = true;
  root.add(lake);
  // potok: traka uz izlomljenu crtu
  {
    const pts = [];
    const idx = [];
    for (let i = 0; i < POTOK.length; i++) {
      const [x, z] = POTOK[i];
      const [px, pz] = POTOK[Math.max(0, i - 1)];
      const [nx, nz] = POTOK[Math.min(POTOK.length - 1, i + 1)];
      let dx = nx - px;
      let dz = nz - pz;
      const L = Math.hypot(dx, dz) || 1;
      dx /= L;
      dz /= L;
      const w = 2.3; // širi od korita, pa rub vode leži na obali
      pts.push(x - dz * w, VODA_Y - 0.08, z + dx * w, x + dz * w, VODA_Y - 0.08, z - dx * w);
      if (i > 0) {
        const a = (i - 1) * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); // lice prema gore, inače se voda ne vidi
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const potok = new THREE.Mesh(g, potokMat);
    potok.userData.razmakIgnore = true;
    potok.name = 'potok';
    root.add(potok);
  }

  // ---------------------------------------------------------------- velika voda novih krajeva
  const jezeroMat = makeWaterMaterial({ shallow: 0x4fa3b0, deep: 0x2a6f8c, flow: [0.08, 0.05], opacity: 0.88, foam: 0 });
  const bazenVodaMat = makeWaterMaterial({ shallow: 0x6fd6ea, deep: 0x3bb3d6, flow: [0.05, 0.04], opacity: 0.72, foam: 0 });
  for (const [ime, e, k] of [['veliko jezero', JEZERO2, 1.06], ['oaza', OAZA, 1.12], ['crna bara', { x: BARA.x, z: BARA.z, rx: BARA.r, rz: BARA.r }, 1]]) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 72), ime === 'crna bara' ? new THREE.MeshLambertMaterial({ color: 0x33402f, transparent: true, opacity: 0.9 }) : waterMat);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(e.rx * k, e.rz * k, 1);
    m.position.set(e.x, VODA_Y, e.z);
    m.receiveShadow = true;
    m.name = ime;
    m.userData.razmakIgnore = true;
    root.add(m);
  }

  // voda Sportskog svijeta: jezero (rub leži pod obalom) i bazeni
  for (const v of SPORT_VODE) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(v.w, v.d, 1, 1), v.obala ? jezeroMat : bazenVodaMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(v.x, v.razina, v.z);
    m.receiveShadow = true;
    m.name = `voda ${v.id}`;
    m.userData.razmakIgnore = true;
    root.add(m);
  }

  // ---------------------------------------------------------------- što raste: sudari i popisi po komadima
  const rasuto = new Rasuto(root);
  const VISINA = { grm: 1.3, pamuk: 1.2, breza: 6, hrast: 7, stijena: 1.8, ruda: 1.9, glina: 0.7, mahovina: 1.0 };
  const RADIUS = { grm: 0.75, pamuk: 0.65, breza: 0.35, hrast: 0.6, stijena: 1.25, ruda: 1.2, glina: 1.0, mahovina: 1.4 };
  const STABLA = new Set(['breza', 'hrast']);
  const skriveni = new Set(); // srušeni izvori (i u komadima koji još nisu učitani)
  const nodeInfo = []; // rijedak niz: indeks izvora → primjerak
  const podaci = new Map(); // komad → { stvari, izvori, kol }
  const kolMjesta = new Map(); // sudari znamenitosti po komadima
  const mjesta = []; // što se gradi tek kad je pas blizu: { x, z, r, doseg, gradi, grupa }
  const kljucK = kljucKomada;

  /** Sudar koji stoji zauvijek (tabori, znamenitosti): upiše se u svaki komad koji dodiruje. */
  function stalniSudar(c) {
    for (let kz = komadNa(c.minZ); kz <= komadNa(c.maxZ); kz++) for (let kx = komadNaX(c.minX); kx <= komadNaX(c.maxX); kx++) {
      const k = kljucK(kx, kz);
      if (!kolMjesta.has(k)) kolMjesta.set(k, []);
      kolMjesta.get(k).push(c);
      podaci.get(k)?.kol.push(c);
    }
  }
  let spajaj = true; // testovi gledaju svaki predmet posebno, pa ih ne spajaju
  function sagradi(m) {
    if (m.grupa || !m.gradi) return;
    const g = m.gradi;
    m.gradi = null;
    m.grupa = g();
    if (m.grupa) {
      if (m.spoji && spajaj) spojiNepomicno(m.grupa);
      m.grupa.visible = false;
      root.add(m.grupa);
    }
  }
  /** Grupa koja se vidi samo izbliza. gradi = grupa ili funkcija koja je napravi kad zatreba.
   *  spoji: obični dijelovi se spoje u jednu mrežu (ono što se miče neka ima userData.giba ili ime). */
  function mjesto(x, z, gradi, { doseg = 300, r = 20, spoji = false } = {}) {
    const m = { x, z, r, doseg, spoji, gradi: typeof gradi === 'function' ? gradi : null, grupa: null };
    if (!m.gradi) {
      m.grupa = gradi;
      gradi.visible = false;
      root.add(gradi);
    }
    mjesta.push(m);
    return m;
  }

  // Pruga, peroni i mostovi izvan vidika predaju memoriju grafike, a kad se pas vrati, predaju joj se
  // iznova. Mobitel bez memorije zna tiho odbaciti mrežu, i bez ovoga se više nikad ne bi vidjela.
  function oslobodi(grupa) {
    grupa.traverse((o) => o.userData.oslobodi && o.geometry.dispose());
  }

  function podaciKomada(kx, kz) {
    const k = kljucK(kx, kz);
    let P = podaci.get(k);
    if (P) return P;
    const K = komad(kx, kz);
    P = { x0: -HALF + kx * KOMAD, z0: -HALF + kz * KOMAD, stvari: [], izvori: [], kol: [...(kolMjesta.get(k) || [])] };
    podaci.set(k, P);
    for (const o of K.izvori) {
      // što je prije raslo na mjestu pruge ili mosta više ne raste (redni brojevi ostalih izvora ostaju isti)
      const naPruzi = prugaUdaljenost(o.x, o.z) < 2.4 + o.rad || mostUdaljenost(o.x, o.z) < 2 + o.rad;
      const s = rasuto.pripremi({ ...o, y: gy(o.x, o.z), vidljiv: !naPruzi && !skriveni.has(o.i) });
      if (naPruzi) {
        s.naPruzi = true;
        nodeInfo[s.i] = s;
        continue;
      }
      s.col = Object.assign(circleCollider(s.x, s.z, RADIUS[s.tip] * s.s, s.y + VISINA[s.tip] * s.s, { kind: STABLA.has(s.tip) ? 'tree' : 'rock' }), { base: s.y });
      if (s.vidljiv) P.kol.push(s.col);
      if (STABLA.has(s.tip)) s.panj = rasuto.pripremi({ tip: 'panj', x: s.x, y: s.y, z: s.z, s: s.s, ry: s.ry });
      nodeInfo[s.i] = s;
      P.izvori.push(s);
      P.stvari.push(s);
    }
    for (const o of K.ukrasi) {
      const s = rasuto.pripremi({ ...o, y: gy(o.x, o.z) - 0.05 });
      const U = UKRASI[s.tip];
      if (U.r) P.kol.push(Object.assign(circleCollider(s.x, s.z, U.r * s.s, s.y + U.h * s.s, { kind: U.h > 2.5 ? 'tree' : 'rock' }), { base: s.y }));
      P.stvari.push(s);
    }
    for (const m of mjesta) {
      if (m.gradi && m.x + m.r > P.x0 && m.x - m.r < P.x0 + KOMAD && m.z + m.r > P.z0 && m.z - m.r < P.z0 + KOMAD) sagradi(m);
    }
    return P;
  }
  /** Komadi koji dodiruju krug oko (x, z). */
  function oko(x, z, r, fn) {
    const x0 = komadNaX(x - r);
    const x1 = komadNaX(x + r);
    const z0 = komadNa(z - r);
    const z1 = komadNa(z + r);
    for (let kz = z0; kz <= z1; kz++) for (let kx = x0; kx <= x1; kx++) if (fn(podaciKomada(kx, kz))) return true;
    return false;
  }
  function izvoriBlizu(x, z, r = 6) {
    const out = [];
    oko(x, z, r + 2, (P) => {
      for (const s of P.izvori) if (Math.abs(s.x - x) <= r && Math.abs(s.z - z) <= r) out.push(s);
    });
    return out;
  }
  function kolideriOko(x, z, r = 6) {
    const out = [...colliders];
    oko(x, z, r, (P) => {
      out.push(...P.kol);
    });
    return out;
  }

  let osvjeziRasuto = true;
  /** Primjerak izvora po indeksu (učita njegov komad ako treba), ili undefined. */
  function izvor(i) {
    if (!nodeInfo[i]) {
      const k = komadIzvora(i);
      if (k) podaciKomada(...k);
    }
    return nodeInfo[i];
  }
  /** Sakrij ili vrati izvor (srušeno stablo, izgrebena stijena). Vrijedi i za još neučitane. */
  function izvorVidljiv(i, on) {
    if (on) skriveni.delete(i);
    else skriveni.add(i);
    const s = nodeInfo[i];
    if (!s || s.naPruzi || s.vidljiv === on) return;
    s.vidljiv = on;
    osvjeziRasuto = true;
    const kol = podaciKomada(komadNaX(s.x), komadNa(s.z)).kol;
    const ci = kol.indexOf(s.col);
    if (on && ci < 0) kol.push(s.col);
    if (!on && ci >= 0) kol.splice(ci, 1);
  }
  const izvorKopija = (i) => rasuto.kopija(izvor(i));

  // ---------------------------------------------------------------- učitavanje oko kamere
  // prstena = koliko komada na svaku stranu, blizu = koliko ih ima pun oblik tla
  const KVALITETA = {
    high: { prstena: 4, blizu: 2, rasuto: 290, magla: [120, 640] },
    medium: { prstena: 3, blizu: 1, rasuto: 215, magla: [90, 470] },
    low: { prstena: 3, blizu: 1, rasuto: 165, magla: [70, 340] },
  };
  const ucitani = new Map(); // komad → { mesh, korak, kx, kz, prljav }
  // Indeks mreže dijele svi komadi, a dispose() bi ga obrisao s grafičke i komadima koji ostaju
  // (na nekim mobitelima tada nestane tlo). Zato se prije brisanja odvoji od geometrije.
  function oslobodiTlo(g) {
    if (!g.userData.svojIndeks) g.setIndex(null);
    g.dispose();
  }
  const cekaju = [];
  let srediste = null;
  let kvaliteta = '';
  let zadnji = { x: 1e9, z: 1e9, fx: 0, fz: 0 };
  function postaviKomad(kx, kz, korak) {
    const k = kljucK(kx, kz);
    const K = ucitani.get(k);
    const g = tloGeo(kx, kz, naKomadu(kx, kz) ? 1 : korak); // rjeđa mreža ne može točno zaobići parcelu
    if (K) {
      oslobodiTlo(K.mesh.geometry);
      K.mesh.geometry = g;
      K.korak = korak;
      K.prljav = false;
      return;
    }
    const mesh = new THREE.Mesh(g, tloMat);
    mesh.name = 'ground';
    mesh.receiveShadow = true;
    mesh.userData.razmakIgnore = true;
    root.add(mesh);
    ucitani.set(k, { mesh, korak, kx, kz, prljav: false });
    podaciKomada(kx, kz);
    osvjeziRasuto = true;
  }
  function rasporedi(kx, kz, Q) {
    srediste = [kx, kz];
    cekaju.length = 0;
    for (let dz = -Q.prstena; dz <= Q.prstena; dz++) for (let dx = -Q.prstena; dx <= Q.prstena; dx++) {
      const x = kx + dx;
      const z = kz + dz;
      if (x < 0 || z < 0 || x >= KOMADA_X || z >= KOMADA) continue;
      const korak = Math.max(Math.abs(dx), Math.abs(dz)) <= Q.blizu ? 1 : 2;
      const K = ucitani.get(kljucK(x, z));
      if (!K || K.korak !== korak) cekaju.push([x, z, korak, Math.hypot(dx, dz) + (K ? 0.5 : 0)]);
    }
    cekaju.sort((a, b) => b[3] - a[3]); // najbliži na kraju niza
  }
  function zavrsi(Q) {
    const [kx, kz] = srediste;
    for (const [k, K] of ucitani) {
      if (Math.max(Math.abs(K.kx - kx), Math.abs(K.kz - kz)) <= Q.prstena) continue;
      oslobodiTlo(K.mesh.geometry);
      K.mesh.removeFromParent();
      ucitani.delete(k);
    }
    napraviSav(kx, kz, Q.prstena);
    rupa.value.set(-HALF + (kx - Q.prstena) * KOMAD, -HALF + (kz - Q.prstena) * KOMAD, -HALF + (kx + Q.prstena + 1) * KOMAD, -HALF + (kz + Q.prstena + 1) * KOMAD);
  }
  const VIDIK = 690; // malo manje od dosega kamere (main.js)
  const smjer = new THREE.Vector3();
  /** Zove se prije svakog crtanja: učita komade oko kamere i probere što se vidi. */
  function prijeCrtanja(camera, gfx = 'high', scene = null) {
    const Q = KVALITETA[gfx] || KVALITETA.high;
    const cx = camera.position.x;
    const cz = camera.position.z;
    const kx = komadNaX(cx);
    const kz = komadNa(cz);
    if (!dalekoTlo) napraviDaleko();
    if (gfx !== kvaliteta) {
      kvaliteta = gfx;
      srediste = null;
      world.fog.near = Q.magla[0];
      world.fog.far = Q.magla[1];
    }
    // iz zraka se vidi dalje: magla se odmakne kako se kamera diže iznad tla
    if (scene?.fog) {
      const visoko = Math.min(1, Math.max(0, camera.position.y - gy(cx, cz) - 14) / 70);
      scene.fog.near = Q.magla[0] * (1 + visoko);
      scene.fog.far = Math.min(VIDIK, Q.magla[1] * (1 + 0.55 * visoko));
    }
    // novi raspored tek kad kamera zađe dovoljno u susjedni komad (bez skakanja na granici)
    const daleko = srediste ? Math.max(Math.abs(cx - (-HALF + (srediste[0] + 0.5) * KOMAD)), Math.abs(cz - (-HALF + (srediste[1] + 0.5) * KOMAD))) : Infinity;
    if (daleko > KOMAD * 0.62 && (!srediste || kx !== srediste[0] || kz !== srediste[1])) {
      const skok = daleko > KOMAD * 1.7;
      rasporedi(kx, kz, Q);
      if (skok) {
        // ulazak ili putovanje: sve odjednom, dok je zaslon još pokriven
        while (cekaju.length) postaviKomad(...cekaju.pop());
        zavrsi(Q);
      }
    }
    if (cekaju.length) {
      const t0 = performance.now();
      do postaviKomad(...cekaju.pop());
      while (cekaju.length && performance.now() - t0 < 3);
      if (!cekaju.length) zavrsi(Q);
    }
    for (const K of ucitani.values()) if (K.prljav) postaviKomad(K.kx, K.kz, K.korak);
    // znamenitosti i parcele u blizini
    for (const m of mjesta) {
      const d = Math.hypot(m.x - cx, m.z - cz) - m.r;
      if (m.gradi && d < Math.min(m.doseg, Q.magla[1] * 0.8)) sagradi(m);
      if (!m.grupa) continue;
      const vidi = d < Math.min(m.doseg, Q.magla[1] * 0.85);
      if (m.grupa.visible && !vidi) oslobodi(m.grupa);
      m.grupa.visible = vidi;
    }
    // stabla i ostalo
    camera.getWorldDirection(smjer);
    const L = Math.hypot(smjer.x, smjer.z) || 1;
    const fx = smjer.x / L;
    const fz = smjer.z / L;
    if (osvjeziRasuto || Math.hypot(cx - zadnji.x, cz - zadnji.z) > 5 || fx * zadnji.fx + fz * zadnji.fz < 0.985) {
      osvjeziRasuto = false;
      zadnji = { x: cx, z: cz, fx, fz };
      const pol = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
      // kad kamera gleda strmo dolje (pogled odozgo), vidi se i iza nje
      const kos = L < 0.55 ? -1 : Math.cos(Math.min(Math.PI, pol + 0.42));
      const list = [];
      for (const K of ucitani.values()) list.push(podaciKomada(K.kx, K.kz));
      rasuto.osvjezi(list, cx, cz, fx, fz, kos, Q.rasuto);
    }
    nacrtajKartu();
  }

  // ---------------------------------------------------------------- karta svijeta (crta se po malo)
  const KARTA_N = 800; // redaka (jug–sjever); stupaca je više jer je svijet širi prema istoku
  const KARTA_NX = Math.round((KARTA_N * SIRINA) / MREZA.size);
  const KARTA_DIO = 512; // točaka po slici, da se na mobitelu ne osjeti
  let karta = null;
  // predjeli stare doline imaju ravne granice, što se odozgo vidi kao pravokutnici.
  // Na karti su zato granice valovite i meke; tlo u svijetu ostaje kakvo je.
  const uzorak = new THREE.Color();
  const DOLINA = 180;
  function rubDoline(x, z) {
    const d = (x ** 4 + z ** 4) ** 0.25 + 70 * (sum2(x * 0.017 + 3, z * 0.017) - 0.5);
    const t = Math.max(0, Math.min(1, (d - 165) / 60));
    return t * t * (3 - 2 * t);
  }
  function bojaZaKartu(x, z, y, out) {
    const vx = x + 56 * (sum2(x * 0.021 + 5, z * 0.021) - 0.5);
    const vz = z + 56 * (sum2(x * 0.021, z * 0.021 + 9) - 0.5);
    let r = 0;
    let g = 0;
    let b = 0;
    for (const [dx, dz] of [[-9, -5], [9, -5], [0, 10]]) {
      const px = Math.max(-DOLINA, Math.min(DOLINA, vx + dx));
      const pz = Math.max(-DOLINA, Math.min(DOLINA, vz + dz));
      staraBoja(x, z, y, uzorak, predjelAt(px, pz));
      r += uzorak.r / 3;
      g += uzorak.g / 3;
      b += uzorak.b / 3;
    }
    return out.setRGB(r, g, b);
  }
  function nacrtajKartu() {
    if (karta?.red >= KARTA_N) return;
    if (!karta) {
      const cv = document.createElement('canvas');
      cv.width = KARTA_NX;
      cv.height = KARTA_N;
      karta = { cv, ctx: cv.getContext('2d'), red: 0, od: 0 };
      karta.ctx.fillStyle = '#7fa858';
      karta.ctx.fillRect(0, 0, KARTA_NX, KARTA_N);
      world.map.slika = cv;
    }
    const n = Math.min(KARTA_DIO, KARTA_NX - karta.od);
    const img = karta.ctx.createImageData(n, 1);
    const kor = MREZA.seg / KARTA_N;
    for (let i = 0; i < n; i++) {
      const ix = (karta.od + i) * kor;
      const iz = karta.red * kor;
      const x = -HALF + ix * CELL;
      const z = -HALF + iz * CELL;
      const y = visinaVrha(ix, iz);
      const k = i * 4;
      const voda = isWater(x, z);
      const c = voda ? tmp.setHex(0x3f93b8) : bojaTla(x, z, y, 0, bojaZaKartu, rubDoline(x, z));
      // sjenčanje brda sa sjeverozapada
      const s = voda ? 1 : Math.max(0.6, Math.min(1.25, 1 + (y - vrh(ix - 2, iz - 2)) * 0.07));
      // sitna zrnatost tla na karti bi bila samo prugasta mreža
      if (!voda) c.multiplyScalar(1 / (0.93 + 0.07 * Math.sin(x * 1.7 + z * 2.3)));
      const h = c.getHex(THREE.SRGBColorSpace);
      img.data[k] = Math.min(255, (h >> 16) * s);
      img.data[k + 1] = Math.min(255, ((h >> 8) & 255) * s);
      img.data[k + 2] = Math.min(255, (h & 255) * s);
      img.data[k + 3] = 255;
    }
    karta.ctx.putImageData(img, karta.od, karta.red);
    karta.od += n;
    if (karta.od < KARTA_NX) return;
    karta.od = 0;
    karta.red += 1;
  }

  /** Otvorena karta crta teren do kraja (po ms milisekundi). Vraća true dok još ima posla. */
  function docrtaj(ms = 10) {
    const t0 = performance.now();
    while (!(karta?.red >= KARTA_N) && performance.now() - t0 < ms) nacrtajKartu();
    return !(karta.red >= KARTA_N);
  }

  // ---------------------------------------------------------------- Vatrište tragača (sredina)
  const V = MJESTA.vatriste;
  const vy = gy(V.x, V.z);
  {
    // kameni krug i vatra
    for (let a = 0; a < 10; a++) {
      const ang = (a / 10) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), lam(0x8a857c));
      st.position.set(V.x + Math.cos(ang) * 1.3, vy + 0.15, V.z + Math.sin(ang) * 1.3);
      st.castShadow = true;
      root.add(st);
    }
    addCircle(V.x, V.z, 1.5, 0.45, { base: vy, kind: 'vatra' });
    for (let a = 0; a < 4; a++) {
      const log = cyl(0.12, 0.12, 1.6, lam(0x5b3b22), V.x, vy + 0.25, V.z);
      log.rotation.z = Math.PI / 2 - 0.5;
      log.rotation.y = (a / 4) * Math.PI * 2;
    }
    const plamen = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 7), new THREE.MeshBasicMaterial({ color: 0xffa53a, transparent: true, opacity: 0.85 }));
    plamen.position.set(V.x, vy + 0.85, V.z);
    plamen.userData.razmakIgnore = true;
    root.add(plamen);
    const svjetlo = new THREE.PointLight(0xffa050, 0, 16, 1.6);
    svjetlo.position.set(V.x, vy + 1.6, V.z);
    root.add(svjetlo);
    updaters.push((dt, t) => {
      plamen.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 13 + 1) * 0.15, 1 + Math.cos(t * 7) * 0.08);
      svjetlo.intensity = (world.noc || 0) * (2.2 + Math.sin(t * 11) * 0.3);
    });
    // klupe od trupaca
    for (const [ox, oz, ry] of [[-4.2, 0, Math.PI / 2], [4.2, 0, Math.PI / 2], [0, -4.2, 0]]) {
      const b = cyl(0.32, 0.32, 3, lam(0x6e4a2c), V.x + ox, vy + 0.32, V.z + oz);
      b.rotation.z = Math.PI / 2;
      b.rotation.y = ry;
      addBox(V.x + ox, V.z + oz, 3, 0.64, ry, 0.64, { base: vy, top: true, kind: 'klupa' });
    }
    // zajednička radna mjesta: panj (zapad), peć (istok), klupa (sjever-istok)
    const sta = javnaRadnaMjesta();
    // radni panj
    {
      const p = sta.panj;
      cyl(0.75, 0.85, 0.9, lam(0x7a5636), p.x, gy(p.x, p.z) + 0.45, p.z, 12);
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.75, 12), lam(0xe0c290));
      top.rotation.x = -Math.PI / 2;
      top.position.set(p.x, gy(p.x, p.z) + 0.905, p.z);
      root.add(top);
      box(0.08, 0.5, 0.6, lam(0x9a9a9a), p.x + 0.2, gy(p.x, p.z) + 1.1, p.z, 0.4);
      addCircle(p.x, p.z, 0.85, 0.9, { kind: 'stanica' });
    }
    // glinena peć
    {
      const p = sta.pec;
      const y0 = gy(p.x, p.z);
      const kupola = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xa8643e));
      kupola.position.set(p.x, y0, p.z);
      kupola.castShadow = true;
      root.add(kupola);
      const usta = new THREE.Mesh(new THREE.CircleGeometry(0.35, 10), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
      usta.position.set(p.x, y0 + 0.35, p.z + 1.06);
      root.add(usta);
      cyl(0.15, 0.18, 0.8, lam(0x8a4a2e), p.x - 0.4, y0 + 1.2, p.z - 0.3, 8);
      addCircle(p.x, p.z, 1.15, 1.1, { kind: 'stanica' });
    }
    // kamenorezačka klupa
    {
      const p = sta.klupa;
      const y0 = gy(p.x, p.z);
      box(2.2, 0.9, 1.0, lam(0x9a958c), p.x, y0 + 0.45, p.z, 0.5);
      box(0.5, 0.3, 0.4, lam(0x6f6b64), p.x - 0.4, y0 + 1.05, p.z, 0.5);
      addBox(p.x, p.z, 2.2, 1.0, 0.5, 0.9, { kind: 'stanica' });
    }
    // putokaz na Vatrištu
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), textBoard(['VATRIŠTE TRAGAČA', 'radna mjesta za sve'], { w: 2.6, h: 1.0, bg: '#5a3b1e' }));
    ploca.position.set(V.x + 6.2, vy + 1.6, V.z + 4.4);
    ploca.rotation.y = -0.6;
    root.add(ploca);
    cyl(0.07, 0.07, 1.6, lam(0x5b3b22), V.x + 6.2, vy + 0.8, V.z + 4.4, 6);
    addCircle(V.x + 6.2, V.z + 4.4, 0.2, 1.6);
    // postaja je psu koji stigne u Divljinu iza leđa, pa ga ploča okrene prema njoj
    const vx = V.x + 2.9;
    const vz = V.z + 8.6;
    const vgy = gy(vx, vz);
    for (const s of [1, -1]) {
      const vl = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.86), textBoard(['🚂 VLAKIĆ', s > 0 ? 'iza tebe, 40 m' : 'ravno, 40 m'], { w: 2, h: 0.86, bg: '#1f5a34', color: '#ffe9a8', size: 92 }));
      vl.position.set(vx, vgy + 1.5, vz + s * 0.05);
      vl.rotation.y = s > 0 ? 0 : Math.PI;
      root.add(vl);
    }
    cyl(0.07, 0.07, 1.5, lam(0x5b3b22), vx, vgy + 0.75, vz, 6);
    addCircle(vx, vz, 0.2, 1.6);
  }

  // ---------------------------------------------------------------- Stari mlin na potoku
  {
    const M = MJESTA.mlin;
    const my = gy(M.x, M.z);
    const kuca = new THREE.Group();
    kuca.position.set(M.x + 3, my, M.z - 2);
    root.add(kuca);
    box(5.5, 3.4, 4.5, lam(0xe6dcc6), 0, 1.7, 0, 0, kuca);
    const krov = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.2, 4), lam(0x9c5340));
    krov.position.set(0, 4.5, 0);
    krov.rotation.y = Math.PI / 4;
    krov.scale.set(1, 1, 0.85);
    krov.castShadow = true;
    kuca.add(krov);
    box(1.1, 2.0, 0.1, lam(0x6b4a2e), 0, 1.0, 2.28, 0, kuca);
    box(0.8, 0.8, 0.1, lam(0x9fd0ff), -1.7, 2.1, 2.28, 0, kuca);
    addBox(M.x + 3, M.z - 2, 5.7, 4.7, 0, 5.6, { base: my, kind: 'building' });
    // mlinsko kolo
    const kolo = new THREE.Group();
    kolo.position.set(M.x - 0.4, my + 1.6, M.z - 2);
    root.add(kolo);
    const drvo = lam(0x7a5636);
    for (let i = 0; i < 8; i++) {
      const lopatica = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 0.9), drvo);
      lopatica.position.set(0, Math.cos((i / 8) * Math.PI * 2) * 1.1, Math.sin((i / 8) * Math.PI * 2) * 1.1);
      lopatica.rotation.x = -(i / 8) * Math.PI * 2;
      lopatica.castShadow = true;
      kolo.add(lopatica);
    }
    const os = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 8), drvo);
    os.rotation.z = Math.PI / 2;
    kolo.add(os);
    addBox(M.x - 0.4, M.z - 2, 0.8, 4.2, 0, 3.4, { base: my });
    updaters.push((dt) => {
      kolo.rotation.x += dt * 0.7;
    });
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.8), textBoard(['STARI MLIN', 'Mlinar Stipe'], { w: 2.4, h: 0.8, bg: '#5a3b1e' }));
    ploca.position.set(M.x + 3, my + 2.9, M.z + 0.31);
    root.add(ploca);
  }

  // ---------------------------------------------------------------- kamena vrata (povratak u Brod)
  {
    const K = MJESTA.vrata;
    const ky = gy(K.x, K.z);
    const kamenM = lam(0x9a958c);
    box(1.0, 4.2, 1.0, kamenM, K.x - 2.4, ky + 2.1, K.z);
    box(1.0, 4.2, 1.0, kamenM, K.x + 2.4, ky + 2.1, K.z);
    box(6.0, 0.9, 1.2, kamenM, K.x, ky + 4.6, K.z);
    addBox(K.x - 2.4, K.z, 1.0, 1.0, 0, 4.2);
    addBox(K.x + 2.4, K.z, 1.0, 1.0, 0, 4.2);
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), textBoard(['⬅ BROD · DIVLJINA'], { w: 3.6, h: 0.7, bg: '#3a4a2a' }));
    ploca.position.set(K.x, ky + 4.6, K.z + 0.62);
    root.add(ploca);
    const sjaj = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.6), new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    sjaj.position.set(K.x, ky + 2.0, K.z);
    sjaj.userData.razmakIgnore = true;
    root.add(sjaj);
    updaters.push((dt, t) => {
      sjaj.material.opacity = 0.18 + Math.sin(t * 2) * 0.08;
    });
  }

  // ---------------------------------------------------------------- vidikovac, špiljica i Ruševna kula
  {
    const Vd = MJESTA.vidikovac;
    const y0 = gy(Vd.x, Vd.z);
    const st = cyl(0.12, 0.12, 5, lam(0x6b4a2e), Vd.x, y0 + 2.5, Vd.z, 6);
    st.name = 'jarbol';
    const zast = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), lam(0xd0302a, { side: THREE.DoubleSide }));
    zast.position.set(Vd.x + 0.82, y0 + 4.4, Vd.z);
    root.add(zast);
    addCircle(Vd.x, Vd.z, 0.25, 5);
    updaters.push((dt, t) => {
      zast.rotation.y = Math.sin(t * 2.2) * 0.25;
    });
    // špiljica: tamni ulaz u stijeni
    const S = MJESTA.spilja;
    const sy = gy(S.x, S.z);
    const stijena = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), lam(0x7a766f));
    stijena.position.set(S.x + 2.5, sy + 1.6, S.z);
    stijena.scale.set(1, 0.8, 1.3);
    stijena.castShadow = true;
    root.add(stijena);
    const ulaz = new THREE.Mesh(new THREE.CircleGeometry(1.3, 12), new THREE.MeshBasicMaterial({ color: 0x141210 }));
    ulaz.position.set(S.x - 1.2, sy + 1.1, S.z);
    ulaz.rotation.y = -Math.PI / 2;
    root.add(ulaz);
    addCircle(S.x + 2.5, S.z, 3.8, 4);
    // Ruševna kula
    const K = MJESTA.kula;
    const ky = gy(K.x, K.z);
    const kamen = lam(0x6d6a62);
    for (let a = 0; a < 7; a++) {
      const ang = (a / 8) * Math.PI * 2;
      const h = 2 + ((a * 37) % 5);
      box(2.2, h, 1.1, kamen, K.x + Math.cos(ang) * 3.4, ky + h / 2, K.z + Math.sin(ang) * 3.4, -ang + Math.PI / 2);
      addBox(K.x + Math.cos(ang) * 3.4, K.z + Math.sin(ang) * 3.4, 2.2, 1.1, -ang + Math.PI / 2, h);
    }
    const magla = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: 0x6a4a8a, transparent: true, opacity: 0.16, depthWrite: false }));
    magla.position.set(K.x, ky + 1.5, K.z);
    magla.userData.razmakIgnore = true;
    root.add(magla);
    updaters.push((dt, t) => {
      magla.scale.setScalar(1 + Math.sin(t * 0.7) * 0.06);
    });
  }

  // ---------------------------------------------------------------- parcele: kočići u kutovima i ploča
  const parcelaPloce = PARCELE.map((p) => ({ p, vlasnik: null, ja: false, mesh: null, rubMat: null, natpis: null }));
  for (const p of PARCELE) stalniSudar(Object.assign(circleCollider(p.x, p.z0 - 1.2, 0.15, visinaParcele(p) + 1.2), { base: visinaParcele(p) }));
  function gradiParcelu(p) {
    const root = new THREE.Group(); // parcela ima svoju grupu, pa se daleke ne crtaju
    root.name = `parcela_${p.id}`;
    const y0 = visinaParcele(p);
    for (const [ox, oz] of [[0, 0], [PARCELA.size, 0], [0, PARCELA.size], [PARCELA.size, PARCELA.size]]) {
      const x = p.x0 + ox;
      const z = p.z0 + oz;
      const k = cyl(0.08, 0.1, 1.0, lam(0xc9a46a), x, y0 + 0.5, z, 6, root);
      k.name = 'kocic';
      const vrh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.02), lam(0xe8b83a));
      vrh.position.set(x + 0.15, y0 + 0.9, z);
      root.add(vrh);
    }
    // ploča na južnom rubu (prema sredini svijeta)
    const tx = p.x;
    const tz = p.z0 - 1.2;
    const mat = textBoard([`PARCELA ${p.id + 1}`, 'slobodna'], { w: 1.6, h: 0.7, bg: '#4a6a2a' });
    const ploca = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), mat);
    ploca.position.set(tx, y0 + 1.25, tz);
    ploca.rotation.y = Math.PI;
    root.add(ploca);
    cyl(0.05, 0.05, 1.2, lam(0x6b4a2e), tx, y0 + 0.6, tz + 0.02, 6, root);
    // svijetli rub po tlu (zelen = slobodna, zlatan = tvoja, plav = tuđa) i natpis koji lebdi iznad sredine
    const rub = new THREE.Group();
    rub.userData.razmakIgnore = true;
    const rubMat = new THREE.MeshBasicMaterial({ color: 0x7dff6a, transparent: true, opacity: 0.85 });
    const S = PARCELA.size;
    for (const [w, d, ox, oz] of [[S, 0.22, S / 2, 0], [S, 0.22, S / 2, S], [0.22, S, 0, S / 2], [0.22, S, S, S / 2]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), rubMat);
      m.position.set(p.x0 + ox, y0 + 0.04, p.z0 + oz);
      m.userData.razmakIgnore = true;
      rub.add(m);
    }
    root.add(rub);
    const natpis = new THREE.Sprite(natpisMat(p.id, null, false));
    natpis.scale.set(7, 1.75, 1);
    natpis.position.set(p.x, y0 + 5.5, p.z);
    natpis.userData.razmakIgnore = true;
    root.add(natpis);
    Object.assign(parcelaPloce[p.id], { mesh: ploca, rubMat, natpis });
    osvjeziParcelu(parcelaPloce[p.id]);
    return root;
  }
  for (const p of PARCELE) mjesto(p.x, p.z, () => gradiParcelu(p), { doseg: 170, r: 23 });
  function natpisMat(id, ime, ja) {
    const tekst = ja ? ['🏡 TVOJ DOM', `parcela ${id + 1}`] : ime ? [`🏠 ${ime}`, `parcela ${id + 1}`] : ['🏡 SLOBODNA PARCELA', 'stani unutra i uzmi je'];
    const m = textBoard(tekst, { w: 4, h: 1, bg: ja ? '#8a6414' : ime ? '#2a4a7a' : '#2f6a22', size: 70 });
    const sm = new THREE.SpriteMaterial({ map: m.map, transparent: true, opacity: 0.92, depthWrite: false });
    m.dispose();
    return sm;
  }
  function oznaciParcelu(id, ime, ja = false) {
    const pp = parcelaPloce[id];
    if (!pp || (pp.vlasnik === (ime || null) && pp.ja === !!ja)) return;
    pp.vlasnik = ime || null;
    pp.ja = !!ja;
    if (pp.mesh) osvjeziParcelu(pp);
  }
  function osvjeziParcelu(pp) {
    const { vlasnik: ime, ja } = pp;
    const { id } = pp.p;
    if (!ime) {
      if (!pp.mijenjana) return; // tek sagrađena slobodna parcela već ima svoje natpise
    }
    pp.mijenjana = true;
    pp.mesh.material.map?.dispose();
    pp.mesh.material.dispose();
    pp.mesh.material = textBoard([`PARCELA ${id + 1}`, ime ? ime : 'slobodna'], { w: 1.6, h: 0.7, bg: ime ? '#7a4a1e' : '#4a6a2a' });
    pp.rubMat.color.setHex(ja ? 0xffc83a : ime ? 0x5aa0ff : 0x7dff6a);
    pp.natpis.material.map?.dispose();
    pp.natpis.material.dispose();
    pp.natpis.material = natpisMat(id, ime, ja);
    pp.natpis.visible = !ime; // natpis lebdi samo nad slobodnim parcelama (u kućama bi smetao)
  }

  // ---------------------------------------------------------------- ukrasi: cvijeće po dolu, trska uz jezero, krijesnice u močvari
  {
    const rand = (() => { let a = 4242; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; })();
    const cvijece = [];
    const trska = [];
    for (let i = 0; i < 900; i++) {
      const x = -180 + rand() * 360;
      const z = -180 + rand() * 360;
      const pr = predjelAt(x, z);
      if (uJezeru(x, z) || uPotoku(x, z)) continue;
      if (PARCELE.some((p) => x > p.x0 - 1 && x < p.x0 + PARCELA.size + 1 && z > p.z0 - 1 && z < p.z0 + PARCELA.size + 1)) continue;
      if (pr === 'dol' && rand() < 0.5) cvijece.push([x, z]);
      const J2 = ((x - J.x) / J.rx) ** 2 + ((z - J.z) / J.rz) ** 2;
      if (J2 > 0.86 && J2 < 1.15) trska.push([x, z]);
    }
    const boje = [0xf2d04b, 0xff8fb1, 0xffffff, 0xb48cff];
    boje.forEach((b, bi) => {
      const list = cvijece.filter((_, i) => i % boje.length === bi);
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 0), new THREE.MeshLambertMaterial({ color: b }), Math.max(1, list.length));
      list.forEach(([x, z], k) => {
        dummy.position.set(x, gy(x, z) + 0.28, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 0.7, 1);
        dummy.updateMatrix();
        im.setMatrixAt(k, dummy.matrix);
      });
      im.userData.razmakIgnore = true;
      im.name = 'cvijece';
      root.add(im);
    });
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.05, 1.6, 4), lam(0x7a9a4a), Math.max(1, trska.length * 3));
    let k = 0;
    for (const [x, z] of trska) {
      for (let j = 0; j < 3; j++) {
        dummy.position.set(x + (j - 1) * 0.2, gy(x, z) + 0.7, z + ((j * 7) % 3) * 0.1);
        dummy.rotation.set(0.1 * (j - 1), 0, 0.08 * j);
        dummy.scale.set(1, 0.8 + j * 0.15, 1);
        dummy.updateMatrix();
        tr.setMatrixAt(k++, dummy.matrix);
      }
    }
    tr.userData.razmakIgnore = true;
    tr.name = 'trska';
    root.add(tr);
  }

  // ---------------------------------------------------------------- tabori i znamenitosti
  const nalazi = dodajMjesta({ mjesto, stalniSudar, gy, updaters });
  const cuda = dodajCuda({ mjesto, stalniSudar, gy, updaters, root });
  const letenje = dodajLetenje({ mjesto, stalniSudar, gy, updaters, root });
  const dogadanja = dodajDogadanja({ mjesto, stalniSudar, gy, updaters, root });
  dodajSportove({ mjesto, stalniSudar, gy, updaters, root, noc: () => world.noc || 0 });
  const vlak = dodajPrugu({ mjesto, stalniSudar, gy });

  // ---------------------------------------------------------------- granice i javne funkcije
  const bounds = { ...DV_BOUNDS };
  // gradnja.js dodaje vodu na parcelama (iskopane rupe s vodom)
  let vodaParcela = null;
  function isWater(x, z) {
    if (uJezeru(x, z) && gy(x, z) < VODA_Y - 0.35) return true;
    if (uPotoku(x, z) && gy(x, z) < VODA_Y - 0.3) return true;
    if (uNovojVodi(x, z) && gy(x, z) < VODA_Y - 0.35) return true;
    const sv = sportskaVoda(x, z);
    if (sv && gy(x, z) < sv.razina - 0.35) return true;
    return vodaParcela ? vodaParcela(x, z) : false;
  }
  function waterSurfaceAt(x, z) {
    if (vodaParcela && vodaParcela(x, z)) return vodaParcela.razina(x, z);
    return sportskaVoda(x, z)?.razina ?? VODA_Y;
  }
  const zonaPoId = Object.fromEntries(DV_ZONES.map((z) => [z.id, z]));
  const krugovi = [...TABORI, ...ZNAMENITOSTI, ...CUDA, ...IGRALISTA, ...AERODROMI].map((m) => ({ x: m.x, z: m.z, r: Math.max(16, m.r + 4), zona: zonaPoId[`dv_${m.id}`] })).filter((m) => m.zona);
  const STARE = DV_ZONES.filter((z) => !z.kraj && !z.ulaz && !z.sport && z.id !== 'divljina');
  const ULAZNE = DV_ZONES.filter((z) => z.ulaz); // ulazi u tamnice, u starom i novom dijelu
  const uZoni = (zone, x, z) => x >= zone.rect[0] && x <= zone.rect[2] && z >= zone.rect[1] && z <= zone.rect[3];
  function zoneAt(x, z) {
    for (const zone of ULAZNE) if (uZoni(zone, x, z)) return zone;
    if (sportski(x, z) >= 0.5) {
      const p = prostorNa(x, z);
      return (p && zonaPoId[`dv_sp_${p.id}`]) || zonaPoId.dv_sport;
    }
    if (novost(x, z) < 0.5) {
      for (const zone of STARE) if (uZoni(zone, x, z)) return zone;
      return zonaPoId[`dv_${predjelAt(x, z)}`] || zonaPoId.divljina;
    }
    for (const m of krugovi) if ((x - m.x) ** 2 + (z - m.z) ** 2 < m.r * m.r) return m.zona;
    return zonaPoId[`dv_${predjelAt(x, z)}`] || zonaPoId.divljina;
  }
  // put za njušku: mreža od 240 m oko psa (cijeli svijet bi bio prevelik)
  let nav = null;
  function navProzor(x, z) {
    // novi zidovi na parceli ili božićni bor: mreža se složi iznova, ali najviše jednom u 4 s
    const isto = nav && (nav.n === colliders.length || performance.now() - nav.kad < 4000);
    if (isto && Math.abs(x - nav.cx) < 45 && Math.abs(z - nav.cz) < 45) return nav.g;
    const R = 120;
    const b = { minX: Math.max(bounds.minX, x - R), maxX: Math.min(bounds.maxX, x + R), minZ: Math.max(bounds.minZ, z - R), maxZ: Math.min(bounds.maxZ, z + R) };
    const kol = kolideriOko(x, z, R);
    nav = { cx: x, cz: z, n: colliders.length, kad: performance.now(), g: new NavGrid({ bounds: b, isWater: (px, pz) => isWater(px, pz) && !naMostu(px, pz), navCost: (px, pz) => (putUdaljenost(px, pz) < 2 ? 1 : 2), colliders: kol }) };
    return nav.g;
  }
  const tloBoja = (x, z) => {
    const h = bojaTla(x, z, gy(x, z)).getHex(THREE.SRGBColorSpace);
    return [h >> 16, (h >> 8) & 255, h & 255];
  };
  const DOSEG = 4; // najveći pomak koji sudari provjeravaju u jednom pozivu
  const world = {
    id: 'divljina',
    hilly: true,
    strmo: true, // litice i krateri: kamera pazi na brijeg iza psa
    root,
    colliders, // samo stalni sudari stare doline i gradnja; za sve oko točke: kolideriOko(x, z, r)
    kolideriOko,
    isBlocked(x, z, r = 0.42, footY = 0, ignore = null) {
      let c = blockedAt(colliders, x, z, r, footY, ignore);
      if (!c && zemljaParcela.size && ignore !== BEZ_ZEMLJE) c = blockedAt(zemljaOko(x, z, r), x, z, r, footY, ignore);
      if (c) return c;
      oko(x, z, r + 2.5, (P) => (c = blockedAt(P.kol, x, z, r, footY, ignore)));
      return c;
    },
    supportAt(x, z, footY, r = 0.42) {
      let h = Math.max(supportAt(colliders, x, z, footY, r), mostU(x, z, footY));
      if (zemljaParcela.size) h = Math.max(h, supportAt(zemljaOko(x, z, r), x, z, footY, r));
      oko(x, z, r + 2.5, (P) => {
        h = Math.max(h, supportAt(P.kol, x, z, footY, r));
      });
      return h;
    },
    depenetrate(x, z, r = 0.42, footY = 0, ignore = null) {
      let p = depenetrate(colliders, x, z, r, footY, ignore);
      if (zemljaParcela.size) p = depenetrate(zemljaOko(p[0], p[1], r), p[0], p[1], r, footY, ignore);
      oko(x, z, r + 2.5, (P) => {
        p = depenetrate(P.kol, p[0], p[1], r, footY, ignore);
      });
      return p;
    },
    vaultTarget: (x, z, dx, dz, r, footY, maxRise) => vaultTarget(zemljaOko(x, z, DOSEG, kolideriOko(x, z, DOSEG)), x, z, dx, dz, r, footY, maxRise),
    roads: [],
    noDig: [...PARCELE.map((p) => ({ x: p.x, z: p.z, w: PARCELA.size + 2, d: PARCELA.size + 2 })), ...[...CUDA, ...METE, ...CISTO, ...IGRALISTA].map((c) => ({ x: c.x, z: c.z, w: c.r * 2, d: c.r * 2 })), ...AERODROMI, ...PROSTORI.map((p) => ({ x: p.x, z: p.z, w: p.w, d: p.d }))],
    naPruzi: (x, z) => prugaUdaljenost(x, z) < 3.6, // tu nema kopanja
    groundHeight: (x, z) => gy(x, z) + (x > 880 ? skateTlo(x, z) + nasipU(x, z) : 0), // rampe skate parka, brda i nasipi trkaćih staza
    navProzor,
    isWater,
    waterSurfaceAt,
    zoneAt,
    predjelAt, // kraj svijeta za glazbu, zvukove i podlogu pod šapama
    zones: DV_ZONES,
    update(dt, t) {
      for (const fn of updaters) fn(dt, t);
    },
    updaters,
    prijeCrtanja,
    /** Pas odlazi u drugi kraj. */
    napusti() {
      for (const m of mjesta) if (m.grupa) oslobodi(m.grupa);
    },
    mjesto,
    nalazi,
    cuda,
    letenje, // aerodrom, zmajišta, mete i kolutovi
    dogadanja, // igrališta zajedničkih događanja i kola putujućeg trgovca
    vlak, // postaje i putokazi pruge
    // boja tla i trava za ambient.js (umjesto slike cijelog svijeta odozgo)
    tlo: {
      boja: tloBoja,
      trava(x, z) {
        if (prugaUdaljenost(x, z) < 2 || prostorNa(x, z)) return null;
        if (AERODROMI.some((a) => Math.abs(x - a.x) < a.w / 2 && Math.abs(z - a.z) < a.d / 2)) return null;
        const c = tloBoja(x, z);
        return c[1] > c[0] * 1.06 && c[1] > c[2] * 1.12 ? c : null;
      },
    },
    spawn: DV_SPAWN,
    bounds,
    fog: { color: 0xcfe0d8, near: 120, far: 640 },
    map: { bg: '#7fa858', rub: { minX: -HALF, minZ: -HALF, maxX: ISTOK, maxZ: HALF }, putevi: PUTEVI, docrtaj, pruge: linijePruge() },
    name: 'Divljina',
    noc: 0,
    // mjesta gdje je pas siguran (napadači tamo ne dolaze)
    sigurno: [{ x: MJESTA.vatriste.x, z: MJESTA.vatriste.z, r: 26 }, ...TABORI.map((t) => ({ x: t.x, z: t.z, r: t.r })), ...[...CUDA, ...IGRALISTA].map((c) => ({ x: c.x, z: c.z, r: c.r + 12 })), ...AERODROMI.map((a) => ({ x: a.x, z: a.z, r: a.w / 2 + 12 }))],
    // za gradnju
    postaviTlo,
    postaviVrh,
    stijenka,
    tloIspod,
    stropNad,
    uZemlji,
    uRupi,
    izlazIzRupe,
    zemljaOko,
    imaZemlje: () => zemljaParcela.size > 0,
    naKopanom: (x, z) => zemljaParcela.has(parcelaAt(x, z)?.id),
    izvori: nodeInfo,
    izvor,
    izvoriBlizu,
    izvorVidljiv,
    izvorKopija,
    oznaciParcelu,
    javna: javnaRadnaMjesta(),
    setVodaParcela(fn) {
      vodaParcela = fn;
    },
    predjeli: PREDJELI,
    // za testove: sagradi sva mjesta i pokaži ih
    izgradiSve() {
      spajaj = false;
      for (const m of mjesta) {
        sagradi(m);
        if (m.grupa) m.grupa.visible = true;
      }
      for (let kz = 0; kz < KOMADA; kz++) for (let kx = 0; kx < KOMADA_X; kx++) podaciKomada(kx, kz);
    },
    stanje: () => ({ komada: ucitani.size, primjeraka: rasuto.n, ceka: cekaju.length }),
  };
  return world;
}

// pruga za kartu: točke svakih 8 m
const linijePruge = () => DIONICE.filter((d) => d.vrsta !== 'odmoriste').map((d) => {
  const pts = [];
  for (let i = 0; i < d.n; i += 8) pts.push([d.t[i * 4], d.t[i * 4 + 2]]);
  pts.push([d.t[d.n * 4], d.t[d.n * 4 + 2]]);
  return { pts };
});

// zajednička radna mjesta na Vatrištu (svi ih mogu koristiti)
export function javnaRadnaMjesta() {
  const V = MJESTA.vatriste;
  return {
    panj: { x: V.x - 9, z: V.z - 3 },
    pec: { x: V.x + 9, z: V.z - 3 },
    klupa: { x: V.x + 4, z: V.z - 10 },
  };
}
