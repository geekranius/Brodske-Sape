// Server iz konzole (host.mjs) sam prelazi na novu verziju igre i dok na njemu ima igrača.
// Redom: primijeti novu verziju, pričeka kraj utakmica i pohoda, najavi prijelaz, pa se ugasi.
// host.mjs zatim učita novi kod, a igrači se vrate sami (main.js, „povratak nakon pukle veze”).

export const NAJAVA_S = 60;
const PROVJERA_MS = 60_000;
const SMIRI_MS = 120_000; // toliko nova verzija mora biti vani: prvu minutu neke datoteke još nisu svuda
const NAJDULJE_CEKA_MS = 3 * 60 * 60_000; // samo za zaboravljenu igru, prava se ne prekida
const PODSJETI_S = 10; // tko uđe usred odbrojavanja, također ga vidi

export const PORUKE_SERVERA = {
  ceka: 'Izašla je nova verzija igre. Server prelazi na nju kad nitko nije usred igre, pohoda ili tamnice.',
  najava: 'Izašla je nova verzija igre. Server za jednu minutu prelazi na nju. Napredak je spremljen, a u igru se vraćaš automatski.',
};

const pricekaj = (ms) => new Promise((r) => setTimeout(r, ms));

export class Nadogradnja {
  /** host: GameHost; moja: verzija koju server vrti; dohvati(): verzija na javnoj stranici. */
  constructor({ host, moja, dohvati, sada = () => Date.now(), cekaj = pricekaj }) {
    Object.assign(this, { host, moja, dohvati, sada, cekaj });
    this.nova = '';
    this.od = 0;
    this.prekinuto = false;
    this.tijek = null;
  }

  kreni() {
    this.sat = setInterval(() => this.pogledaj(), PROVJERA_MS);
  }

  stani() {
    clearInterval(this.sat);
    this.prekinuto = true;
  }

  async pogledaj() {
    const v = await this.dohvati().catch(() => '');
    if (!v) return;
    if (v === this.moja) this.nova = '';
    else if (v !== this.nova) {
      this.nova = v;
      this.od = this.sada();
    }
  }

  /** Vrijeme je za prijelaz. */
  get spremna() {
    return !!this.nova && this.sada() - this.od >= SMIRI_MS;
  }

  /** Netko je usred igre koju bi prijelaz prekinuo. Tko zaboravi otvorenu igru, ne drži server zauvijek. */
  get zauzeto() {
    if (this.od && this.sada() - this.od > NAJDULJE_CEKA_MS) return false;
    for (const s of this.host.sport.sobe.values()) if (s.faza !== 'ceka') return true;
    for (const e of this.host.ekipe.map.values()) if (e.stanje !== 'ceka') return true;
    // igre za koje server ne zna (protiv botova na uređaju, izazovi, tamnice): javlja ih sam igrač
    for (const p of this.host.players.values()) if (p.zauzet && !p.away) return true;
    return false;
  }

  /**
   * Završi kad se server smije ugasiti. Drugi poziv dok prvi traje znači da se računalo ili servis
   * gasi, pa se više ništa ne čeka.
   */
  prijelaz() {
    if (this.tijek) this.prekinuto = true;
    this.tijek ??= this.spremna ? this.najavi() : Promise.resolve();
    return this.prekinuto ? Promise.resolve() : this.tijek;
  }

  get gotovo() {
    return this.prekinuto || !this.host.players.size;
  }

  async najavi() {
    if (!this.gotovo && this.zauzeto) this.host.sys(PORUKE_SERVERA.ceka);
    while (!(await this.odbroji())) {
      while (!this.gotovo && this.zauzeto) await this.cekaj(1000);
    }
  }

  /** false: netko je usred odbrojavanja počeo igru, pa se prijelaz odgađa do njezina kraja. */
  async odbroji() {
    if (this.gotovo) return true;
    if (this.zauzeto) return false;
    this.host.sys(PORUKE_SERVERA.najava);
    const kraj = this.sada() + NAJAVA_S * 1000;
    let javljeno = Infinity;
    for (;;) {
      if (this.gotovo) return true;
      if (this.zauzeto) {
        this.javi(-1);
        this.host.sys(PORUKE_SERVERA.ceka);
        return false;
      }
      const za = Math.max(0, Math.ceil((kraj - this.sada()) / 1000));
      if (!za) break;
      if (javljeno - za >= PODSJETI_S) {
        javljeno = za;
        this.javi(za);
      }
      await this.cekaj(1000);
    }
    this.javi(0);
    await this.cekaj(1000); // neka poruka stigne prije zatvaranja veza
    return true;
  }

  /** za: sekunde do prijelaza, -1 = odgođeno */
  javi(za) {
    this.host.broadcast({ t: 'nadogradnja', za, v: this.nova });
  }
}
