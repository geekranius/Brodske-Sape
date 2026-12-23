// Karta boje tla: svijet se jednom nacrta odozgo (samo ravne podloge), pa trava
// zna gdje smije rasti i koje je boje tlo ispod nje. Tako nema busenja na
// pločniku, pijesku, stazi ili podu tvrđave, bez ručnog popisa u svakom svijetu.
import * as THREE from 'three';

let renderer = null;
export const postaviRendererTla = (r) => { renderer = r; };

const SLOJ = 7;
const karte = new WeakMap();
const box = new THREE.Box3();
const vel = new THREE.Vector3();

function jeTlo(o) {
  if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return false;
  const m = o.material;
  if (!m?.color || m.blending === THREE.AdditiveBlending || (m.transparent && m.opacity < 0.6)) return false;
  if (/ground|teren|tlo/i.test(o.name)) return true;
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getSize(vel);
  if (vel.x < 0.8 || vel.z < 0.8) return false;
  // ravna ploča ili traka staze položena po brdu (ne uspravan zid ni krov)
  return vel.y < 0.4 || (o.userData.razmakIgnore && !o.geometry.parameters && vel.y < Math.max(vel.x, vel.z) * 0.6);
}

export function kartaTla(world) {
  if (world?.tlo) return world.tlo; // svijet koji se učitava po komadima sam zna boju tla
  if (karte.has(world)) return karte.get(world);
  if (!renderer || !world?.root || !world.bounds) return null;
  if (renderer.getContext?.().isContextLost?.()) return null; // bez grafike bi karta ostala zauvijek prazna
  const b = world.bounds;
  const W = b.maxX - b.minX;
  const H = b.maxZ - b.minZ;
  const N = Math.min(1024, Math.max(256, Math.ceil(Math.max(W, H) * 4)));
  const nx = Math.ceil((N * W) / Math.max(W, H));
  const nz = Math.ceil((N * H) / Math.max(W, H));
  const vracanje = [];
  const mats = new Map();
  world.root.updateMatrixWorld(true);
  world.root.traverse((o) => {
    if (!jeTlo(o)) return;
    const m = o.material;
    let z = mats.get(m);
    if (!z) {
      z = new THREE.MeshBasicMaterial({ color: m.color, map: m.map || null, vertexColors: m.vertexColors, side: THREE.DoubleSide, toneMapped: false, fog: false, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
      mats.set(m, z);
    }
    vracanje.push([o, m, o.layers.mask]);
    o.material = z;
    o.layers.set(SLOJ);
  });
  const vidljiv = world.root.visible;
  let out = null;
  const rt = new THREE.WebGLRenderTarget(nx, nz);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  try {
    world.root.visible = true;
    const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 400);
    cam.position.set((b.minX + b.maxX) / 2, 200, (b.minZ + b.maxZ) / 2);
    cam.up.set(0, 0, -1);
    cam.lookAt(cam.position.x, 0, cam.position.z);
    cam.layers.set(SLOJ);
    const stari = renderer.getRenderTarget();
    const sjene = renderer.shadowMap.autoUpdate;
    const boja = renderer.getClearColor(new THREE.Color());
    const alfa = renderer.getClearAlpha();
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(world.root, cam);
    const px = new Uint8Array(nx * nz * 4);
    renderer.readRenderTargetPixels(rt, 0, 0, nx, nz, px);
    renderer.setRenderTarget(stari);
    renderer.setClearColor(boja, alfa);
    renderer.shadowMap.autoUpdate = sjene;
    out = {
      // [r, g, b] (0–255, sRGB) ili null izvan karte
      boja(x, z) {
        const i = Math.floor(((x - b.minX) / W) * nx);
        const j = nz - 1 - Math.floor(((z - b.minZ) / H) * nz);
        if (i < 0 || j < 0 || i >= nx || j >= nz) return null;
        const k = (j * nx + i) * 4;
        return px[k + 3] < 128 ? null : [px[k], px[k + 1], px[k + 2]];
      },
      trava(x, z) {
        const c = this.boja(x, z);
        return c && c[1] > c[0] * 1.06 && c[1] > c[2] * 1.12 ? c : null;
      },
    };
  } catch (err) {
    console.warn('Karta tla nije uspjela:', err);
  }
  world.root.visible = vidljiv;
  for (const [o, m, sloj] of vracanje) {
    o.material = m;
    o.layers.mask = sloj;
  }
  for (const m of mats.values()) m.dispose();
  rt.dispose();
  karte.set(world, out);
  return out;
}
