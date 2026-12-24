// Šetnja psa iz skloništa: kako pas slijedi igrača, kuda se šeće i povodac među njima.
// Pravila su ista za sve pse. O stvarnom psu ne govore ništa, pa se ni u tekstovima ne tvrdi drukčije.
import * as THREE from 'three';
import { PARCELE, naParceli, parcelaAt, krugSetnje } from './sklonista-sadrzaj.js';

const STANI = 1.5; // pas stane kad je ovoliko blizu
const KRENI = 2.2; // i krene kad se igrač ovoliko odmakne
const UZ = 1.35; // dokle ide prema igraču kad mu je put slobodan
const BOK = 1.3; // i koliko je u stranu dok hodaju: iza igrača bi ga zaklanjao kameri
const DALEKO = 30; // igrač je otputovao: pas se stvori uz njega
const TIJELO = 0.3;
export const NJUSI_S = 3;
export const SLOBODNO_M = 120;
const STAZA_X = 3.2; // pas i igrač hodaju ovom stranom aleje

const dug = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

/** Je li ravna crta od a prema b prohodna psu (zadnjih `kraj` metara se ne gleda). */
export function slobodanPut(w, a, b, kraj = 0) {
  const L = dug(a, b);
  const n = Math.ceil(Math.max(0, L - kraj) / 0.35);
  for (let i = 0; i <= n; i++) {
    const k = L ? Math.min(i * 0.35, L - kraj) / L : 0;
    if (w.isBlocked(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k, TIJELO, 0)) return false;
  }
  return true;
}

// ------------------------------------------------------------------ pas uz igrača
// Kad je put slobodan, pas ide ravno igraču. Kad nije (ograda, ugao), ide igračevim tragom i
// preskoči što je i igrač preskočio. Nikad ne odustaje: brzina raste s udaljenošću i s igračem.
export class Pratnja {
  constructor(world) {
    this.w = world;
    this.trag = [];
    this.ide = false;
    this.hop = 0;
    this.smjer = null; // kamo igrač ide
    this.strana = 1;
  }

  /** Pomakne m ({x, z}). igr = {x, z, v}. Vraća { hoda, v, y, smjer, stvoren }. */
  update(dt, m, igr) {
    const { w } = this;
    const prosli = this.igrac || igr;
    this.igrac = { x: igr.x, z: igr.z };
    let d = dug(m, igr);
    let stvoren = false;
    if (d > DALEKO || dug(prosli, igr) > 12) {
      const q = this.mjestoUz(igr);
      m.x = q.x;
      m.z = q.z;
      this.trag = [];
      this.hop = 0;
      d = dug(m, igr);
      stvoren = true;
    }
    const px = igr.x - prosli.x;
    const pz = igr.z - prosli.z;
    const pomak = stvoren ? 0 : Math.hypot(px, pz);
    const hodaju = pomak > dt * 0.8;
    if (hodaju) this.smjer = { x: px / pomak, z: pz / pomak };
    const zadnja = this.trag[this.trag.length - 1];
    if (!zadnja || dug(zadnja, igr) > 0.4) this.trag.push(this.igrac);
    if (this.hop > 0) this.hop = Math.max(0, this.hop - dt / 0.5);
    // igrač stoji na klupi ili kućici: pas ostane pred njom
    const visoko = w.isBlocked(igr.x, igr.z, TIJELO, 0) ? 1.2 : 0;
    const bok = !visoko && this.hop <= 0 && (this.ide || hodaju) && d < 7 ? this.mjestoBok(m, igr) : null;
    this.ide = bok ? hodaju || dug(m, bok) > 0.25 : d > (this.ide ? STANI : KRENI) + visoko;
    let hoda = false;
    let v = 0;
    let smjer = null;
    if (this.ide || this.hop > 0) {
      const cilj = bok || this.kamo(m, igr);
      if (bok) this.trag = [this.igrac];
      let put = dug(m, this.trag[0]);
      for (let i = 1; i < this.trag.length; i++) put += dug(this.trag[i - 1], this.trag[i]);
      if (cilj) put = STANI + dug(m, cilj);
      v = Math.min(Math.max(11, igr.v * 1.4 + 2), Math.max(1.8, igr.v + (put - STANI) * 2.2));
      const [x, z] = [m.x, m.z];
      let s = v * dt;
      if (cilj) this.prema(m, cilj, s);
      else {
        for (let i = 0; i < 60 && s > 0.001 && this.trag.length; i++) {
          s -= this.prema(m, this.trag[0], s);
          if (dug(m, this.trag[0]) < 0.05 && this.trag.length > 1) this.trag.shift();
          else break;
        }
        // ispred je ograda koju je igrač preskočio
        const L = Math.hypot(m.x - x, m.z - z);
        if (L > 0.001 && this.hop <= 0 && w.isBlocked(m.x + ((m.x - x) / L) * 0.4, m.z + ((m.z - z) / L) * 0.4, TIJELO, 0)) this.hop = 1;
      }
      hoda = Math.hypot(m.x - x, m.z - z) > 0.0005;
      if (hoda) smjer = Math.atan2(m.x - x, m.z - z);
    } else {
      this.trag = [this.igrac];
      // igrač je stao na psa: pas se makne u stranu
      if (d < 0.8) {
        const n = d > 0.01 ? { x: (m.x - igr.x) / d, z: (m.z - igr.z) / d } : { x: 1, z: 0 };
        const q = { x: m.x + n.x * dt * 1.6, z: m.z + n.z * dt * 1.6 };
        if (!w.isBlocked(q.x, q.z, TIJELO, 0)) Object.assign(m, q);
      }
    }
    return { hoda, v, y: Math.sin((1 - this.hop) * Math.PI) * 1.25 * (this.hop > 0 ? 1 : 0), smjer, stvoren };
  }

  /** Mjesto uz bok igrača, na strani na kojoj pas već jest; null ako onamo ne može ravno. */
  mjestoBok(m, igr) {
    const s = this.smjer;
    if (!s) return null;
    const lijevo = (m.x - igr.x) * s.z - (m.z - igr.z) * s.x;
    if (Math.abs(lijevo) > 0.4) this.strana = Math.sign(lijevo);
    for (const k of [this.strana, -this.strana]) {
      const q = { x: igr.x + s.z * BOK * k - s.x * 0.3, z: igr.z - s.x * BOK * k - s.z * 0.3 };
      if (slobodanPut(this.w, m, q) && slobodanPut(this.w, q, igr)) return q;
    }
    return null;
  }

  /** Točka na slobodnom putu ravno prema igraču ili najsvježijem dijelu traga; null = slijedi trag redom. */
  kamo(m, igr) {
    const { trag, w } = this;
    if (this.hop > 0) return null;
    if (slobodanPut(w, m, igr, UZ)) {
      this.trag = [this.igrac];
      const d = dug(m, igr);
      const k = Math.max(0, d - UZ) / (d || 1);
      return { x: m.x + (igr.x - m.x) * k, z: m.z + (igr.z - m.z) * k };
    }
    const korak = Math.max(1, Math.floor(trag.length / 10));
    for (let i = trag.length - 1; i > 0; i -= korak) if (slobodanPut(w, m, trag[i])) {
      this.trag = trag.slice(i);
      break;
    }
    return null;
  }

  prema(m, c, s) {
    const d = dug(m, c);
    const k = Math.min(s, d);
    if (d > 0.0001) {
      m.x += ((c.x - m.x) / d) * k;
      m.z += ((c.z - m.z) / d) * k;
    }
    return k;
  }

  mjestoUz(igr) {
    for (const r of [2.4, 1.6]) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const q = { x: igr.x + Math.sin(a) * r, z: igr.z + Math.cos(a) * r };
      if (!this.w.isBlocked(q.x, q.z, 0.4, 0) && !this.w.isWater?.(q.x, q.z)) return q;
    }
    return { x: igr.x, z: igr.z };
  }
}

// ------------------------------------------------------------------ rute
const duljina = (l) => l.reduce((n, q, i) => n + (i ? dug(l[i - 1], q) : 0), 0);

/** Duga šetnja: aleja do daljeg kraja doline (jezerce ili trg) i natrag drugom stranom. */
function dugaRuta(p) {
  const jezerce = p.z > -10;
  const kraj = jezerce ? -131 : 128;
  const a = p.s * STAZA_X;
  const n = Math.max(2, Math.round(Math.abs(kraj - p.z) / 40));
  const niz = (x, od, do_) => Array.from({ length: n }, (_, i) => ({ x, z: od + ((do_ - od) * (i + 1)) / n }));
  const pts = [{ x: a, z: p.z }, ...niz(a, p.z, kraj), { x: -a, z: kraj }, ...niz(-a, kraj, p.z), naParceli(p, 6, 0)];
  return { jezerce, pts };
}

/** Rute iz dvorišta p. `njuh` je popis stupova kod kojih se zastane i njuška. */
export function rute(p) {
  const krug = krugSetnje(p);
  const { jezerce, pts } = dugaRuta(p);
  const dulja = jezerce ? { ime: 'Do jezerca i natrag', icon: '🏞️' } : { ime: 'Do trga i natrag', icon: '🏠' };
  const n = (pts.length - 3) / 2;
  return [
    { id: 'aleja', icon: '🌳', ime: 'Krug po aleji', pts: krug, njuh: [2, 4], m: duljina(krug) },
    { id: 'duga', ...dulja, pts, njuh: [Math.ceil(n / 2), n + 1, n + 1 + Math.ceil(n / 2)], m: duljina(pts) },
    { id: 'slobodna', icon: '🐾', ime: 'Slobodna šetnja', pts: [naParceli(p, 6, 0)], njuh: [], m: SLOBODNO_M },
  ];
}

/** Put psa s aleje ili iz dvorišta do njegova mjesta, kroz vrata. null = predaleko je ili je kod kuće. */
export function putKuci(p, od, dom) {
  const unutra = parcelaAt(od.x, od.z) === p;
  const domUnutra = parcelaAt(dom.x, dom.z) === p;
  if (unutra && domUnutra) return null;
  if (!unutra && (Math.abs(od.x) > 11 || Math.abs(od.z - p.z) > 45)) return null;
  const a = p.s * STAZA_X;
  const put = unutra ? [naParceli(p, 2, 0), { x: a, z: p.z }] : [{ x: a, z: od.z }];
  if (domUnutra) put.push({ x: a, z: p.z }, naParceli(p, 3, 0));
  else put.push({ x: a, z: dom.z });
  return [...put, { x: dom.x, z: dom.z }];
}
export const sveRute = () => PARCELE.map((p) => ({ p, rute: rute(p) }));

// ------------------------------------------------------------------ povodac
const KARIKA = 12;
/** Povodac od igračevih usta do ogrlice psa: opušten kad su blizu, zategnut kad je pas dalje. */
export class Povodac {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 5), new THREE.MeshLambertMaterial({ color: 0xd8483a }), KARIKA);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.o = new THREE.Object3D();
    this.a = new THREE.Vector3();
    this.b = new THREE.Vector3();
    this.gore = new THREE.Vector3(0, 1, 0);
    scene.add(this.mesh);
  }

  postavi(od, do_) {
    const L = od.distanceTo(do_);
    // predug bi izgledao kao guma: dok pas sustiže, povodac se ne crta
    this.mesh.visible = L < 6;
    if (!this.mesh.visible) return;
    const objesi = Math.max(0.03, 0.5 - L * 0.12);
    const { a, b, o } = this;
    const tocka = (v, k) => {
      v.lerpVectors(od, do_, k);
      v.y = Math.max(0.05, v.y - Math.sin(k * Math.PI) * objesi);
    };
    for (let i = 0; i < KARIKA; i++) {
      tocka(a, i / KARIKA);
      tocka(b, (i + 1) / KARIKA);
      o.position.addVectors(a, b).multiplyScalar(0.5);
      b.sub(a);
      o.scale.set(1, b.length() * 1.05, 1);
      o.quaternion.setFromUnitVectors(this.gore, b.normalize());
      o.updateMatrix();
      this.mesh.setMatrixAt(i, o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  sakrij() {
    this.mesh.visible = false;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
