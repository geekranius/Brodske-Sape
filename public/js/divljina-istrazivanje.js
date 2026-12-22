// Istraživanje velike Divljine: kameni psi (dotakni), tragačke škrinje (otvori jednom), tabori i
// napredak na karti. Što se računa u napredak je u popraviIstragu(), bez Three.js, za testove.
import * as THREE from 'three';
import { KIPOVI, SKRINJE, TABORI, KRAJ } from './divljina-krajevi.js';
import { DV_ZONES } from './divljina-sadrzaj.js';

const NJUH_MS = 25000;
const NALAZI = new Map([...KIPOVI, ...SKRINJE].map((n) => [n.id, n]));

/** Stanje istraživanja u napretku; dodaje polja koja stari napredak nema i miče nepoznato. */
export function popraviIstragu(s) {
  const o = s && typeof s === 'object' ? s : {};
  const cisti = (l, popis) => (Array.isArray(l) ? [...new Set(l)].filter((id) => popis.some((n) => n.id === id)) : []);
  o.kipovi = cisti(o.kipovi, KIPOVI);
  o.skrinje = cisti(o.skrinje, SKRINJE);
  return o;
}
/** Nagrada iz škrinje: opasniji kraj daje više. */
export const nagradaSkrinje = (s) => ({ bones: 50 + 20 * KRAJ[s.kraj].opasnost, xp: 60 + 15 * KRAJ[s.kraj].opasnost });

export class Istrazivanje {
  constructor(game) {
    this.g = game;
    this.njuh = null; // najbliži nenađeni kip ili škrinja nakon njuškanja
    this.st = game.progress.istraga = popraviIstragu(game.progress.istraga);
    this.pokazi();
  }

  get ovdje() {
    return this.g.region === 'divljina';
  }

  pokazi() {
    const n = this.g.worlds.divljina?.nalazi;
    if (!n) return;
    n.nadjeno.clear();
    for (const id of [...this.st.kipovi, ...this.st.skrinje]) n.nadjeno.add(id);
    n.osvjezi();
  }

  ima(id) {
    return this.st.kipovi.includes(id) || this.st.skrinje.includes(id);
  }

  interactions() {
    if (!this.ovdje) return [];
    const { x, z } = this.g.pos;
    const out = [];
    for (const n of NALAZI.values()) {
      if (Math.abs(n.x - x) > 3 || Math.abs(n.z - z) > 3 || this.ima(n.id)) continue;
      const d = Math.hypot(n.x - x, n.z - z);
      if (d > 2.6) continue;
      const jeKip = n.id.startsWith('kip');
      out.push({ d, prompt: jeKip ? 'dotakni kamenog psa' : 'otvori tragačku škrinju', run: () => (jeKip ? this.kip(n) : this.skrinja(n)) });
    }
    return out;
  }

  iskre(n, boja) {
    this.g.effects.burst(new THREE.Vector3(n.x, this.g.world.groundHeight(n.x, n.z) + 1.4, n.z), boja, 26, 3);
  }

  kip(n) {
    if (this.ima(n.id)) return;
    this.st.kipovi.push(n.id);
    this.pokazi();
    this.iskre(n, 0x8affd0);
    const k = this.st.kipovi.length;
    this.g.rewardSimple({ bones: 25, xp: 40, icon: '🗿', title: `Kameni pas (${k}/${KIPOVI.length})`, text: `${KRAJ[n.kraj].name}: oči su mu zasvijetlile.` });
    this.g.setFlag(`dv_kip_${n.kraj}`);
    if (k >= 12) this.g.setFlag('dv_kipova_12');
    if (k >= KIPOVI.length) this.g.unlock('dv_kipovi');
    this.nakon();
  }

  skrinja(n) {
    if (this.ima(n.id)) return;
    this.st.skrinje.push(n.id);
    this.pokazi();
    this.iskre(n, 0xffce7a);
    const k = this.st.skrinje.length;
    this.g.rewardSimple({ ...nagradaSkrinje(n), icon: '🧰', title: `Tragačka škrinja (${k}/${SKRINJE.length})`, text: 'Netko ju je davno sakrio baš za tebe.' });
    this.g.oprema?.nagradi('skrinja');
    if (k >= SKRINJE.length) this.g.unlock('dv_skrinje');
    this.nakon();
  }

  nakon() {
    this.njuh = null;
    this.g.updateTracker();
    this.g.saveSoon();
  }

  /** Tabori i otkrića: zove se kad pas prvi put uđe u zonu i kad uđe u regiju ili uzme zadatak. */
  provjeri() {
    const g = this.g;
    const v = new Set(g.progress.visited || []);
    const n = TABORI.filter((t) => v.has(`dv_${t.id}`)).length;
    if (n >= 3) g.setFlag('dv_tabora_3');
    if (n >= TABORI.length) {
      g.setFlag('dv_tabora_8');
      g.unlock('dv_krajevi');
    }
    if (DV_ZONES.every((z) => !z.fact || v.has(z.id))) g.unlock('dv_sve');
  }

  onRegion(_, region) {
    this.njuh = null;
    if (region === 'divljina') this.provjeri();
  }

  /** Njuh pokaže najbliži nenađeni kip ili škrinju na maloj karti. */
  onSniff() {
    if (!this.ovdje) return;
    let naj = null;
    for (const n of NALAZI.values()) {
      if (this.ima(n.id)) continue;
      const d = Math.hypot(n.x - this.g.pos.x, n.z - this.g.pos.z);
      if (d < 220 && (!naj || d < naj.d)) naj = { n, d };
    }
    this.njuh = naj ? { n: naj.n, do: performance.now() + NJUH_MS } : null;
  }

  minimapDots() {
    if (!this.ovdje || !this.njuh || performance.now() > this.njuh.do) return [];
    return [{ x: this.njuh.n.x, z: this.njuh.n.z, kind: 'lost' }];
  }

  trackerItem() {
    if (!this.ovdje || (!this.st.kipovi.length && !this.st.skrinje.length)) return null;
    const k = this.st.kipovi.length;
    const s = this.st.skrinje.length;
    if (k >= KIPOVI.length && s >= SKRINJE.length) return null;
    return { title: '🗺️ Istraživanje', step: `Kameni psi ${k}/${KIPOVI.length} · škrinje ${s}/${SKRINJE.length}`, progress: (k + s) / (KIPOVI.length + SKRINJE.length) };
  }
}
