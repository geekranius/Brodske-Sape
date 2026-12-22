// Mali foto-studio: nacrta 3D model u sliku (sličice ukrasa, probna soba i portret psa).
import * as THREE from 'three';

let renderer = null;
let scena = null;
const mete = new Map();

export function postaviStudio(r) {
  renderer = r;
}

/**
 * Nacrtaj objekt na platno (V × V). opt: { ry, okvir: Box3|null, margina, visina }.
 * Vrati true ako je uspjelo.
 */
export function slikaj(objekt, platno, opt = {}) {
  if (!renderer) return false;
  const V = platno.width;
  if (!scena) {
    scena = new THREE.Scene();
    scena.add(new THREE.HemisphereLight(0xfff4e4, 0x6a5642, 1.9));
    const s = new THREE.DirectionalLight(0xffffff, 1.7);
    s.position.set(2.5, 4, 5);
    scena.add(s);
  }
  if (!mete.has(V)) {
    const rt = new THREE.WebGLRenderTarget(V, V, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    mete.set(V, { rt, buf: new Uint8Array(V * V * 4), kamera: new THREE.PerspectiveCamera(24, 1, 0.05, 80) });
  }
  const { rt, buf, kamera } = mete.get(V);
  scena.add(objekt);
  objekt.updateMatrixWorld(true);
  const b = opt.okvir || new THREE.Box3().setFromObject(objekt);
  const c = b.getCenter(new THREE.Vector3());
  const v = b.getSize(new THREE.Vector3());
  const pola = Math.max(v.y, Math.hypot(v.x, v.z) * 0.86) * (opt.margina || 0.56);
  const d = pola / Math.tan(THREE.MathUtils.degToRad(12));
  kamera.position.set(c.x, c.y + d * (opt.visina ?? 0.22), c.z + d);
  kamera.lookAt(c);
  const boja = renderer.getClearColor(new THREE.Color());
  const alfa = renderer.getClearAlpha();
  const prije = renderer.getRenderTarget();
  const sjene = renderer.shadowMap.autoUpdate;
  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scena, kamera);
    renderer.readRenderTargetPixels(rt, 0, 0, V, V, buf);
  } catch (err) {
    console.warn('Slika ukrasa nije uspjela:', err);
    return false;
  } finally {
    renderer.shadowMap.autoUpdate = sjene;
    renderer.setRenderTarget(prije);
    renderer.setClearColor(boja, alfa);
    scena.remove(objekt);
  }
  const ctx = platno.getContext('2d');
  const img = ctx.createImageData(V, V);
  for (let r = 0; r < V; r++) img.data.set(buf.subarray((V - 1 - r) * V * 4, (V - r) * V * 4), r * V * 4);
  ctx.putImageData(img, 0, 0);
  return true;
}
