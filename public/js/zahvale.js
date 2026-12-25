// Zahvale pokroviteljima u igri: ploča „Sponzorirano” na Trgu. Popis dolazi sa službene adrese
// (cloudflare/src/zahvale.js); dok je prazan ili ne stigne, ploče nema. Isti je za sve igrače, nema
// poveznica ni nagrada, a javlja se samo da je zahvala viđena, bez ičega o igraču.
// Redak na ekranu učitavanja crta rano.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { PLOCA_ZAHVALA } from './gradska-podaci.js';
import { ENGLESKI } from './jezik.js';

const VIDI_SE = 9; // s te udaljenosti natpis se može pročitati

export class Zahvale {
  constructor({ base, sluzbena, world, getGame }) {
    Object.assign(this, { base, sluzbena, world, getGame, popis: [] });
  }

  async ucitaj() {
    try {
      const popis = this.sluzbena && window.__bsZahvale ? await window.__bsZahvale : (await (await fetch(`${this.base}/api/zahvale`)).json()).zahvale;
      this.popis = (Array.isArray(popis) ? popis : []).filter((z) => z?.id && z.ime && z.tekst).slice(0, 3);
    } catch {
      return; // bez odgovora igra radi dalje bez ploče
    }
    if (!this.popis.length) return;
    addPlocaZahvala(this.world, this.popis);
    if (window.__bsZahvalaUcitavanje) this.vidjena(window.__bsZahvalaUcitavanje, 'ucitavanje');
    const sat = setInterval(() => {
      const g = this.getGame();
      if (g?.region !== 'brod' || Math.hypot(g.pos.x - PLOCA_ZAHVALA.x, g.pos.z - PLOCA_ZAHVALA.z) > VIDI_SE) return;
      clearInterval(sat);
      for (const z of this.popis) this.vidjena(z.id, 'grad');
    }, 2000);
  }

  vidjena(id, mjesto) {
    fetch(`${this.base}/api/zahvale/prikaz`, { method: 'POST', body: JSON.stringify({ id, mjesto }), keepalive: true, credentials: 'omit' }).catch(() => {});
  }
}

function stane(c, tekst, font, naj, sirina) {
  let v = naj;
  do c.font = font(v);
  while (c.measureText(tekst).width > sirina && --v > 14);
}

function lice(popis) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 560;
  const c = cv.getContext('2d');
  c.fillStyle = '#fbf3df';
  c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = '#2f5a3a';
  c.fillRect(0, 0, cv.width, 150);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#ffffff';
  c.font = '800 54px system-ui, sans-serif';
  c.fillText('Hvala pokroviteljima!', 512, 44);
  c.font = '800 50px system-ui, sans-serif';
  c.fillText('Sponzorirano', 512, 108);
  c.fillStyle = '#2a2016';
  const red = 400 / popis.length;
  popis.forEach((z, i) => {
    const y = 154 + red * (i + 0.5);
    const naj = popis.length === 1 ? 84 : 52;
    stane(c, z.ime, (v) => `800 ${v}px system-ui, sans-serif`, naj, 940);
    c.fillText(z.ime, 512, y - red * 0.17);
    const tekst = (ENGLESKI && z.tekstEn) || z.tekst;
    stane(c, tekst, (v) => `600 ${v}px system-ui, sans-serif`, popis.length === 1 ? 58 : 38, 940);
    c.fillText(tekst, 512, y + red * 0.2);
  });
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: t });
}

export function addPlocaZahvala(w, popis) {
  const { x, z, ry } = PLOCA_ZAHVALA;
  const g = new THREE.Group();
  g.name = 'ploca_zahvala';
  g.position.set(x, w.groundHeight(x, z), z);
  g.rotation.y = ry;
  const drvo = new THREE.MeshLambertMaterial({ color: 0x6b4a2e });
  const dio = (geo, m, px, y, pz) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(px, y, pz);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  for (const s of [-1, 1]) dio(new THREE.CylinderGeometry(0.09, 0.12, 2.6, 7), drvo, s * 1.42, 1.3, 0);
  dio(new THREE.BoxGeometry(2.8, 1.55, 0.12), drvo, 0, 1.7, 0);
  dio(new THREE.PlaneGeometry(2.5, 1.367), lice(popis), 0, 1.7, 0.07).castShadow = false;
  w.root.add(g);
  g.updateMatrixWorld(true);
  for (const s of [-1.35, -0.45, 0.45, 1.35]) w.colliders.push(circleCollider(x + Math.cos(ry) * s, z - Math.sin(ry) * s, 0.35, 2.7));
  w._nav = null; // njuška ponovno izračuna putove
}
