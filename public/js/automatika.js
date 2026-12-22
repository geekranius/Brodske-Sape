// Automatska brzina: kad igra zapinje, korak po korak smanji ono što grafika crta, a kad opet
// teče glatko, vrati. Svaki korak provjeri je li pomogao: ako mobitel sam drži 30 slika u sekundi
// (štednja baterije) ili kasni procesor, mutnija slika ne pomaže i ne smije ostati.

/** Koraci za odabranu kvalitetu, od najljepše slike do najlakše.
 *  gfx = što se crta, ostrina = piksela zaslona po CSS pikselu, bezAo = bez mekih sjena u kutovima. */
export function koraciKvalitete(gfx, dpr = 1) {
  const o = (x) => Math.min(dpr, x);
  const puna = o(2);
  const srednja = o(1.5);
  const niska = [{ gfx: 'low', ostrina: o(1.1) }, { gfx: 'low', ostrina: o(1.1) * 0.8 }];
  const sred = [{ gfx: 'medium', ostrina: srednja }, { gfx: 'medium', ostrina: srednja * 0.85 }, { gfx: 'medium', ostrina: srednja * 0.7 }];
  const visoka = [
    { gfx: 'high', ostrina: puna },
    { gfx: 'high', ostrina: puna, bezAo: true },
    { gfx: 'high', ostrina: puna * 0.85, bezAo: true },
    { gfx: 'high', ostrina: puna * 0.7, bezAo: true },
  ];
  if (gfx === 'low') return niska;
  if (gfx === 'medium') return [...sred, ...niska];
  if (gfx === 'high') return [...visoka, ...sred.slice(1), ...niska];
  return [{ gfx: 'ultra', ostrina: puna }, { gfx: 'ultra', ostrina: puna * 0.85 }, ...visoka, ...sred.slice(1), ...niska];
}

const SPORO = 40; // ispod ovoga igra zapinje
const GLATKO = 54; // iznad ovoga ima mjesta za ljepšu sliku
const POMAK = 1.08; // korak je pomogao ako je slika u sekundi barem 8 % više
const PRAGOVI = { dolje: 2, provjera: 2, gore: 5 }; // koliko mjerenja zaredom

export class Automatika {
  constructor(koraci) {
    this.postavi(koraci);
  }

  postavi(koraci) {
    this.koraci = koraci;
    this.i = 0;
    this.noviKraj();
  }

  /** Drugi kraj je lakši ili teži: sve što smo naučili o prijašnjem više ne vrijedi. */
  noviKraj() {
    this.strop = 0; // na ljepši korak od ovoga ne idemo, jer je već zapinjao
    this.zalud = false; // smanjivanje ovdje ne pomaže
    this.lose = 0;
    this.dobro = 0;
    this.proba = null; // { od, fps, n, zbroj }
  }

  get korak() {
    return this.koraci[this.i];
  }

  // prvi sljedeći korak koji crta manje toga, a ne samo mutnije
  laksi(od) {
    let j = od + 1;
    while (j < this.koraci.length && this.koraci[j].gfx === this.koraci[od].gfx) j++;
    return j < this.koraci.length ? j : -1;
  }

  /** fps = slika u sekundi, udio = koliki dio vremena radi procesor (0–1). Vraća true ako se korak promijenio. */
  mjera(fps, udio = 0) {
    if (this.proba) {
      this.proba.n++;
      this.proba.zbroj += fps;
      if (this.proba.n < PRAGOVI.provjera) return false;
      const p = this.proba;
      this.proba = null;
      if (p.zbroj / p.n >= p.fps * POMAK) return false; // pomoglo je, ostaje
      // nije pomoglo: vrati oštrinu, pa probaj crtati manje toga
      const j = p.lakse ? -1 : this.laksi(p.od);
      if (j < 0) {
        this.zalud = true;
        this.i = p.pocetak;
      } else {
        this.i = j;
        this.proba = { ...p, lakse: true, n: 0, zbroj: 0 };
      }
      return true;
    }
    this.lose = fps < SPORO ? this.lose + 1 : 0;
    this.dobro = fps >= GLATKO && udio < 0.7 ? this.dobro + 1 : 0;
    if (this.lose >= PRAGOVI.dolje && !this.zalud) {
      this.lose = 0;
      // kad kasni procesor, broj piksela nije kriv
      let j = udio > 0.75 ? this.laksi(this.i) : -1;
      const lakse = j > 0;
      if (!lakse) j = this.i + 1;
      if (j >= this.koraci.length) return false;
      this.proba = { pocetak: this.i, od: this.i, fps, n: 0, zbroj: 0, lakse };
      this.strop = Math.max(this.strop, this.i + 1);
      this.i = j;
      return true;
    }
    if (this.dobro >= PRAGOVI.gore && this.i > this.strop) {
      this.dobro = 0;
      this.i--;
      return true;
    }
    return false;
  }
}
