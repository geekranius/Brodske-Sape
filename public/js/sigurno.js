// Čuvar petlje igre: greška u jednom dijelu (npr. tržnici ili mini-igri) ne smije
// zaustaviti cijelu igru. Dio koji stalno puca kratko se odmori pa pokuša ponovno.
import { zapisi } from './greske.js';

const PRAG = 30; // toliko grešaka zaredom prije odmora
const ODMOR_MS = 3000;

export class Cuvar {
  constructor({ javi = null, sat = () => performance.now() } = {}) {
    this.javi = javi || ((ime, err) => {
      const g = zapisi('js', err?.message || err, { mjesto: ime, err });
      if (g && g.n === 1 && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('bs-greska', { detail: { greska: g } }));
    });
    this.sat = sat;
    this.lose = new Map(); // ime -> { n, do, poruka }
  }

  // Pokreni dio igre. Vraća njegov rezultat, ili `inace` ako je pukao ili se odmara.
  korak(ime, fn, inace = undefined) {
    const s = this.lose.get(ime);
    if (s && s.do > this.sat()) return inace;
    try {
      const r = fn();
      if (s) this.lose.delete(ime);
      return r;
    } catch (err) {
      const poruka = String(err?.message || err);
      const z = s || { n: 0, do: 0, poruka: '' };
      // ista greška 60 puta u sekundi zapisuje se samo jednom
      if (z.poruka !== poruka) this.javi(ime, err);
      z.poruka = poruka;
      z.n++;
      if (z.n >= PRAG) {
        z.n = 0;
        z.do = this.sat() + ODMOR_MS;
      }
      this.lose.set(ime, z);
      return inace;
    }
  }
}

export const cuvar = new Cuvar();
