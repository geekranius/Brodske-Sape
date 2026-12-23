// Koliko igrača ovo računalo može držati kao server.
// Prije pokretanja se procijeni iz snage računala, a dok server radi mjeri se kasni li: tada se novi
// igrači ne puštaju dok se ne oporavi. Tko je već u igri, ostaje.
import { IGRACA_NAJVISE } from './javno.js';

const TAKT_MS = 66;

/** Brzina pripreme poruka: koliko ms treba za 200 slika stanja s 20 pasa (obično računalo oko 6 ms). */
export function izmjeriBrzinu(sat = () => performance.now()) {
  const psi = Array.from({ length: 20 }, (_, i) => ({ id: `proba-${i}-0000-0000`, name: 'Pas ' + i, dogId: 'roxy', x: i * 1.37, y: 0, z: -i * 2.11, ry: 1.234, anim: 'run', region: 'brod', eq: '', pet: '', lv: 12, sl: 0 }));
  let naj = Infinity;
  for (let k = 0; k < 3; k++) {
    const t = sat();
    for (let i = 0; i < 200; i++) {
      psi[i % 20].x += 0.01;
      JSON.stringify({ t: 'state', players: psi, ts: i });
    }
    naj = Math.min(naj, sat() - t);
  }
  return naj;
}

/**
 * Preporučeni broj igrača. samoServer: računalo ne crta igru (node host.mjs), pa ostaje više snage.
 * jezgre i memorija su ono što preglednik otkrije (memorija najviše 8, u Firefoxu i Safariju nepoznata).
 */
export function procijeni({ jezgre = 4, memorija = 4, mobitel = false, samoServer = false, ms = 6 } = {}) {
  let n = jezgre >= 8 && memorija >= 8 ? 12 : jezgre >= 4 && memorija >= 4 ? 8 : 4;
  if (samoServer) n = Math.round(n * 1.67);
  if (mobitel) n = Math.min(n, 4);
  if (ms > 60) n = Math.min(n, 4);
  else if (ms > 25) n = Math.round(n / 2);
  return Math.max(2, Math.min(IGRACA_NAJVISE, n));
}

export function procijeniOvdje(samoServer = false) {
  const n = globalThis.navigator || {};
  return procijeni({
    jezgre: n.hardwareConcurrency || 4,
    memorija: n.deviceMemory || (n.hardwareConcurrency >= 8 ? 8 : 4),
    mobitel: /Android|iPhone|iPad|Mobile/i.test(n.userAgent || '') || (n.maxTouchPoints > 2 && /Mac/.test(n.platform || '')),
    samoServer,
    ms: izmjeriBrzinu(),
  });
}

/** Prati radi li server na vrijeme. Zovi otkucaj() svaki takt; puno je true dok kasni. */
export class Opterecenje {
  constructor() {
    this.puno = false;
    this.lose = 0;
    this.dobro = 0;
    this.nova();
  }

  nova(sada = 0) {
    this.od = sada;
    this.n = 0;
    this.rad = 0;
    this.zadnji = 0;
    this.spavao = false;
  }

  /** sada: početak takta, rad: koliko je trajao (ms), zaostaci: neposlani bajtovi po vezi. */
  otkucaj(sada, rad, zaostaci) {
    if (!this.od) this.nova(sada);
    if (this.zadnji && sada - this.zadnji > 3000) this.spavao = true; // uspavano računalo nije spor server
    this.zadnji = sada;
    this.n++;
    this.rad += rad;
    if (sada - this.od < 5000) return false;
    const takt = (sada - this.od) / this.n;
    const l = zaostaci();
    const kasne = l.filter((b) => b > 64 * 1024).length;
    const lose = !this.spavao && (takt > TAKT_MS * 1.7 || this.rad / this.n > TAKT_MS * 0.4 || (kasne >= 2 && kasne * 2 >= l.length));
    this.nova(sada);
    this.lose = lose ? this.lose + 1 : 0;
    this.dobro = lose ? 0 : this.dobro + 1;
    const prije = this.puno;
    if (this.lose >= 2) this.puno = true;
    else if (this.dobro >= 12) this.puno = false;
    return prije !== this.puno;
  }
}
