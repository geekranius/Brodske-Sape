// Vrijeme igranja: broji samo dok je igra na ekranu i igrač nešto radi.
// Sprema se u napredak psa (stats.igraSec), a račun prikazuje zbroj svih pasa.
export const PAUZA_MS = 3 * 60_000; // nakon toliko mirovanja brojač stane
export const SPREMI_SEC = 60; // koliko novog vremena smije čekati spremanje
const NAJVISE_SEC = 2; // skriveni ekran ili uspavan uređaj ne dodaju vrijeme

const DOGADAJI = ['keydown', 'mousemove', 'pointerdown', 'pointermove', 'touchstart', 'wheel'];

export class BrojacVremena {
  /**
   * @param {object} opts
   * @param {() => object} opts.stats   trenutačni progress.stats
   * @param {() => void} opts.spremi    pozove se kad treba spremiti napredak
   * @param {EventTarget} [opts.izvor]  gdje se slušaju tipke, miš i dodir
   * @param {() => number} [opts.sada]  sat u milisekundama
   */
  constructor({ stats, spremi, izvor = null, sada = () => performance.now() }) {
    this.stats = stats;
    this.spremi = spremi;
    this.izvor = izvor;
    this.sada = sada;
    this.zadnje = sada();
    this.aktivno = this.zadnje;
    this.nespremljeno = 0;
    this.onAktivno = () => this.dira();
    for (const d of DOGADAJI) izvor?.addEventListener(d, this.onAktivno, { passive: true, capture: true });
  }

  dira() {
    this.aktivno = this.sada();
  }

  // svaki kadar; `kretanje` = palica (gamepad nema događaje)
  update(kretanje = false) {
    const t = this.sada();
    const sec = Math.min(NAJVISE_SEC, Math.max(0, (t - this.zadnje) / 1000));
    this.zadnje = t;
    if (kretanje) this.aktivno = t;
    if (t - this.aktivno > PAUZA_MS) return;
    const s = this.stats();
    if (!s) return;
    if (!s.igraOd) s.igraOd = Date.now();
    s.igraSec = (Number(s.igraSec) || 0) + sec;
    this.nespremljeno += sec;
    if (this.nespremljeno >= SPREMI_SEC) {
      this.nespremljeno = 0;
      this.spremi();
    }
  }

  dispose() {
    for (const d of DOGADAJI) this.izvor?.removeEventListener(d, this.onAktivno, { capture: true });
  }
}

export function trajanjeTekst(sec) {
  const min = Math.floor((Number(sec) || 0) / 60);
  if (min < 1) return 'manje od minute';
  const h = Math.floor(min / 60);
  return h ? `${h} h ${min % 60} min` : `${min} min`;
}

// zbroj svih pasa na računu; `od` = kad je brojanje počelo (ranije igranje nije zabilježeno)
export function vrijemeRacuna(psi) {
  let sec = 0;
  let od = 0;
  for (const p of Object.values(psi || {})) {
    const s = p?.stats;
    if (!s?.igraSec) continue;
    sec += s.igraSec;
    if (s.igraOd && (!od || s.igraOd < od)) od = s.igraOd;
  }
  return { sec, od };
}
