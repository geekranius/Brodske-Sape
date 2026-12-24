// Slike vozila za izbor u garaži: svako se iscrta jednom, u boji po kojoj se raspoznaje, i zapamti.
import * as THREE from 'three';
import { GARAZA } from './vozila-podaci.js';
import { napraviVozilo, BOJE_VOZILA } from './vozila-modeli.js';
import { napraviAvion, napraviZmaj } from './letenje-modeli.js';
import { sanjkeMesh, bobMesh } from './zima-sanjke.js';

const W = 300;
const H = 200;
const NAPRAVI = {
  avion: (id, i) => napraviAvion(i, false, id),
  zmaj: (id, i) => napraviZmaj(i, id),
  sanjke: (id) => sanjkeMesh(false, id),
  bob: (id) => bobMesh(id),
};

export function stvoriSlikeVozila(renderer) {
  const slike = new Map();
  let S = null;
  function studio() {
    const scena = new THREE.Scene();
    scena.add(new THREE.HemisphereLight(0xffffff, 0x6a6a72, 2.1));
    const sunce = new THREE.DirectionalLight(0xffffff, 1.9);
    sunce.position.set(3, 5, 4);
    scena.add(sunce);
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const platno = document.createElement('canvas');
    platno.width = W;
    platno.height = H;
    return { scena, rt, platno, kamera: new THREE.PerspectiveCamera(26, W / H, 0.05, 80), buf: new Uint8Array(W * H * 4) };
  }
  function iscrtaj(vrsta, id) {
    S ||= studio();
    const { scena, rt, platno, kamera, buf } = S;
    const i = Math.max(0, GARAZA[vrsta].findIndex((v) => v.id === id));
    const o = NAPRAVI[vrsta] ? NAPRAVI[vrsta](id, i) : napraviVozilo(vrsta, BOJE_VOZILA[i], id);
    scena.add(o);
    o.updateMatrixWorld(true);
    // štit i plamen nisu na slici: okvir mjeri samo ono što se vidi
    const okvir = new THREE.Box3();
    o.traverseVisible((m) => m.isMesh && okvir.expandByObject(m));
    const c = okvir.getCenter(new THREE.Vector3());
    const r = okvir.getSize(new THREE.Vector3()).length() / 2;
    const d = (r / Math.sin(THREE.MathUtils.degToRad(13))) * 0.86;
    kamera.position.set(c.x + d * 0.62, c.y + d * 0.34, c.z + d * 0.71);
    kamera.lookAt(c);
    const boja = renderer.getClearColor(new THREE.Color());
    const alfa = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scena, kamera);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    } finally {
      renderer.setRenderTarget(null);
      renderer.setClearColor(boja, alfa);
      scena.remove(o);
      o.traverse((m) => m.geometry?.dispose());
    }
    const ctx = platno.getContext('2d');
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    ctx.putImageData(img, 0, 0);
    return platno.toDataURL('image/png');
  }
  return (vrsta, id) => {
    const k = `${vrsta}.${id}`;
    if (!slike.has(k)) {
      let s = null;
      try {
        s = iscrtaj(vrsta, id);
      } catch (err) {
        console.warn('Slika vozila nije uspjela:', k, err);
      }
      slike.set(k, s);
    }
    return slike.get(k);
  };
}
