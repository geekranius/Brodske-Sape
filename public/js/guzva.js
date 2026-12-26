// Gužva na trgu: najbliži psi drugih igrača crtaju se u punoj ljepoti, a ostali kao lakši dvojnik
// (iste boje, šare i ukrasi, manje trokuta, dijelovi spojeni). Tako doček radi glatko i na mobitelu.
import * as THREE from 'three';
import { createDog } from './models.js';
import { obuciPsa } from './ukrasi-modeli.js';
import { spojiPsa, oslobodi } from './spoji.js';

/** Koliko tuđih pasa odjednom smije biti u punoj ljepoti. */
export const PUNIH = { low: 3, medium: 7, high: 14, ultra: 24 };
const PREDNOST = 1.5; // metara: tko je već lijep, ne mijenja se zbog jednog koraka

/** Koji psi idu u punoj ljepoti: [{ id, d, pun }] → Set id-ova. */
export function najblizi(psi, koliko) {
  return new Set([...psi].sort((a, b) => a.d - (a.pun ? PREDNOST : 0) - (b.d - (b.pun ? PREDNOST : 0))).slice(0, koliko).map((p) => p.id));
}

const grube = new Map();
/** Ista kugla ili kapsula s manje trokuta. Oblik koji je poslije mijenjan ostaje kakav jest. */
function gruba(g) {
  if (grube.has(g)) return grube.get(g);
  const p = g.parameters;
  let n = null;
  if (g.type === 'SphereGeometry' && p.widthSegments > 8) n = new THREE.SphereGeometry(p.radius, 8, Math.max(5, Math.round(p.heightSegments * 0.42)), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
  if (g.type === 'CapsuleGeometry' && p.radialSegments > 6) n = new THREE.CapsuleGeometry(p.radius, p.length, 2, 7);
  if (n) {
    g.computeBoundingBox();
    n.computeBoundingBox();
    const r = Math.max(p.radius, 1e-3) * 0.35;
    if (g.boundingBox.min.distanceTo(n.boundingBox.min) > r || g.boundingBox.max.distanceTo(n.boundingBox.max) > r) {
      n.dispose();
      n = null;
    }
  }
  grube.set(g, n || g);
  return n || g;
}

const KOCKICA = 0.024; // metara: sitnije od toga se na dvojniku ne razlikuje
const SITNO = 0.02; // dio manji od ovoga (metara) u gužvi se ne vidi
export function napraviDvojnika(def, eq, nosi) {
  const pas = createDog(def);
  obuciPsa(pas, eq, nosi);
  pas.updateMatrixWorld(true);
  // odjeća krojena po ovom psu: kad se spoji, njezin izvornik više ne treba
  const svoje = (pas.userData.ukrasi || []).filter((g) => g.userData.svoj);
  const krojeno = [];
  for (const g of svoje) g.traverse((o) => { if (o.userData.spojeno) krojeno.push(o.geometry); });
  const visak = [];
  pas.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.visible || o.isInstancedMesh) return void visak.push(o);
    if (Array.isArray(o.material)) o.material = o.material[0];
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis() < SITNO) visak.push(o);
    else o.geometry = gruba(o.geometry);
  });
  for (const o of visak) o.removeFromParent();
  spojiPsa(pas, KOCKICA);
  for (const g of krojeno) g.dispose();
  pas.userData.ukrasi = [];
  return pas;
}

export class Guzva {
  constructor() {
    this.sat = 0;
  }

  /** Jednom po slici. opis(r) = { def, eq, nosi, kljuc }; kljuc se mijenja kad se pas presvuče. */
  update(dt, remotes, ja, gfx, opis) {
    this.sat -= dt;
    if (this.sat <= 0 || gfx !== this.gfx) {
      this.sat = 0.35;
      this.gfx = gfx;
      const vidljivi = [];
      for (const r of remotes.values()) if (r.mesh.visible) vidljivi.push({ id: r.id, d: r.mesh.position.distanceTo(ja), pun: !r.lagan });
      const puni = vidljivi.length > PUNIH[gfx] ? najblizi(vidljivi, PUNIH[gfx]) : null;
      for (const r of remotes.values()) if (r.mesh.visible) r.lagan = !!puni && !puni.has(r.id);
    }
    // najviše jedan novi dvojnik svakih desetinku sekunde, da ulazak u gužvu ne zastane
    this.pauza = (this.pauza || 0) - dt;
    let novi = this.pauza <= 0 ? 1 : 0;
    for (const r of remotes.values()) {
      if (!r.mesh.visible) continue;
      if (!r.lagan) {
        if (r.skriven) this.pokazi(r);
        continue;
      }
      const o = opis(r);
      if (r.dvojnik?.kljuc !== o.kljuc) {
        if (!novi) continue;
        novi = 0;
        this.pauza = 0.12;
        this.makni(r);
        r.dvojnik = { kljuc: o.kljuc, mesh: napraviDvojnika(o.def, o.eq, o.nosi) };
        r.mesh.add(r.dvojnik.mesh);
      }
      r.skriven = true;
      r.dvojnik.mesh.visible = true;
      // i krzno koje pas dobije kasnije ostaje skriveno; natpis s imenom se vidi uvijek
      for (const c of r.mesh.children) if (c !== r.dvojnik.mesh && !c.isSprite) {
        c.visible = false;
        // skrivenom tijelu ne treba računati položaj; krzno ga mora imati točnog
        c.matrixWorldAutoUpdate = r.mesh.userData.krzno !== undefined;
      }
    }
  }
  pokazi(r) {
    r.skriven = false;
    if (r.dvojnik) r.dvojnik.mesh.visible = false;
    for (const c of r.mesh.children) if (c !== r.dvojnik?.mesh) c.visible = c.matrixWorldAutoUpdate = true;
  }
  /** Prije nego pas ode iz igre ili se presvuče. */
  makni(r) {
    if (r.skriven) this.pokazi(r);
    if (!r.dvojnik) return;
    r.mesh.remove(r.dvojnik.mesh);
    obuciPsa(r.dvojnik.mesh);
    oslobodi(r.dvojnik.mesh);
    r.dvojnik = null;
  }
}
/** Tijelo koje se upravo crta (za rekvizit u zubima). */
export const vidljivoTijelo = (r) => (r?.skriven && r.dvojnik ? r.dvojnik.mesh : r?.mesh);
