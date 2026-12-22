// Portreti likova za prozor razgovora: glava lika iscrta se jednom u malu sliku i zapamti.
import * as THREE from 'three';
import { createNPC } from './models.js';
import { obuciCovjeka, podesiCovjeka, skiniCovjeka } from './ljudi.js';

const V = 192;

export function stvoriPortrete(renderer, ultra = () => false) {
  const slike = new Map();
  let studio = null;

  function pripremi() {
    const scena = new THREE.Scene();
    scena.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4632, 1.9));
    const sunce = new THREE.DirectionalLight(0xffffff, 1.7);
    sunce.position.set(2.5, 4, 5);
    scena.add(sunce);
    const rt = new THREE.WebGLRenderTarget(V, V, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const platno = document.createElement('canvas');
    platno.width = platno.height = V;
    return { scena, rt, platno, kamera: new THREE.PerspectiveCamera(24, 1, 0.05, 60), buf: new Uint8Array(V * V * 4) };
  }

  function iscrtaj(npc) {
    studio ||= pripremi();
    const { scena, rt, platno, kamera, buf } = studio;
    const lik = createNPC({ ...npc, x: 0, y: 0, z: 0, ry: 0 });
    lik.rotation.y = 0.28;
    scena.add(lik);
    const pravi = ultra() && !!obuciCovjeka(lik);
    if (pravi) podesiCovjeka(lik, 1);
    lik.updateMatrixWorld(true);
    const okvir = new THREE.Box3().setFromObject(lik);
    const vis = okvir.max.y - okvir.min.y;
    const covjek = !npc.kind || npc.kind === 'human' || npc.kind === 'biker';
    // ljudima se vidi glava i ramena, životinjama cijelo tijelo
    const pola = pravi ? 0.31 * (npc.scale || 1) : covjek ? 0.44 * (npc.scale || 1) : Math.max(vis, okvir.max.x - okvir.min.x) * 0.56;
    const y = pravi ? 1.57 * (npc.scale || 1) * lik.userData.parts.body.scale.x : covjek ? okvir.max.y - pola * 0.86 : okvir.min.y + vis / 2;
    const d = pola / Math.tan(THREE.MathUtils.degToRad(12));
    kamera.position.set(0, y + d * 0.06, d + (covjek ? 0 : okvir.max.z * 0.5));
    kamera.lookAt(0, y, 0);
    const boja = renderer.getClearColor(new THREE.Color());
    const alfa = renderer.getClearAlpha();
    try {
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scena, kamera);
      renderer.readRenderTargetPixels(rt, 0, 0, V, V, buf);
    } finally {
      renderer.setRenderTarget(null);
      renderer.setClearColor(boja, alfa);
      scena.remove(lik);
      if (pravi) skiniCovjeka(lik);
    }
    const ctx = platno.getContext('2d');
    const img = ctx.createImageData(V, V);
    for (let r = 0; r < V; r++) img.data.set(buf.subarray((V - 1 - r) * V * 4, (V - r) * V * 4), r * V * 4);
    ctx.putImageData(img, 0, 0);
    return platno.toDataURL('image/png');
  }

  // null = lik nema 3D model (ploča, škrinja, natpis), pa ostaje sličica
  return (npc) => {
    if (!npc?.id || (!npc.look && !npc.kind)) return null;
    const kljuc = `${npc.id}${ultra() ? '|u' : ''}`;
    if (!slike.has(kljuc)) {
      let s = null;
      try {
        s = iscrtaj(npc);
      } catch (err) {
        console.warn('Portret nije uspio:', npc.id, err);
      }
      slike.set(kljuc, s);
    }
    return slike.get(kljuc);
  };
}
