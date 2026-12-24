// Igrač na serveru koji prelazi na novu verziju (nadogradnja-host.js): odbrojavanje, pa povratak.
// Tko ima staru verziju, stranica mu se ponovno otvori i sama ga vrati na isti server s istim psom.
const KLJUC = 'bs_povratak';
const VRIJEDI_MS = 5 * 60_000;
const RANIJE_MS = 5000; // veza zna puknuti malo prije kraja odbrojavanja

export class Najava {
  constructor(sada = () => Date.now()) {
    this.sada = sada;
    this.zaboravi();
  }

  zaboravi() {
    this.kraj = 0;
    this.v = '';
  }

  primi(m) {
    const za = Number(m.za);
    if (!Number.isFinite(za)) return;
    if (za < 0) return this.zaboravi(); // odgođeno: netko je usred igre
    this.kraj = this.sada() + Math.max(0, Math.min(600, za)) * 1000;
    this.v = String(m.v || '');
  }

  /** Sekunde do prijelaza, ili null kad prijelaz nije najavljen. */
  get jos() {
    return this.kraj ? Math.max(0, Math.ceil((this.kraj - this.sada()) / 1000)) : null;
  }

  /** Veza je pukla: je li to najavljeni prijelaz? */
  get prelazi() {
    return !!this.kraj && this.sada() >= this.kraj - RANIJE_MS;
  }
}

/** Zapamti kamo se vratiti kad se stranica ponovno otvori. false = preglednik ne da spremati. */
export function zapamtiPovratak(p, spremnik = sessionStorage, sada = Date.now()) {
  try {
    spremnik.setItem(KLJUC, JSON.stringify({ ...p, t: sada }));
    return true;
  } catch {
    return false;
  }
}

/** { kod, javni, pas } samo jednom i samo ubrzo nakon prijelaza, inače null. */
export function uzmiPovratak(spremnik = sessionStorage, sada = Date.now()) {
  try {
    const p = JSON.parse(spremnik.getItem(KLJUC));
    spremnik.removeItem(KLJUC);
    return p?.kod && sada - p.t < VRIJEDI_MS ? p : null;
  } catch {
    return null;
  }
}
