// Gradilišta u Divljini na serveru: čije je koje i što je na njemu izgrađeno. Zapis je
// host.svijet.gradilista[plot] i ostaje kad vlasnik izađe, pa kuće vide i oni koji dođu poslije.
//   { vl: ključ vlasnika (igrač i pas), o: ključ igrača, k: oznaka gradilišta kod vlasnika,
//     ime, g: sažeta gradnja, d: 1 = dodatno (kupljeno), t: zadnji put viđeno, id: dok je vlasnik u igri }
// Zapis s poljem `cop` pripada čoporu: osobna pravila ga ne diraju, ne broje i ne istiskuju.
// Gradnju mijenja samo vlasnik; vlastita kopija mu je i u napretku psa.
import { NAJVISE_GRADILISTA, REZERVA_ZA_PRVE, NAPUSTENO_MS } from './gradilista-podaci.js';
import { pristojno } from './javno.js';
import { imeUredu } from './filter.js';

export const PARCELA_BROJ = 48;
const GRADNJA_MAX = 48000;
const valjan = (n) => Number.isInteger(n) && n >= 0 && n < PARCELA_BROJ;

export class GradilistaHost {
  constructor(host, kljucIgraca) {
    this.host = host;
    this.kljucIgraca = kljucIgraca;
    for (const [n, z] of Object.entries(this.svi)) {
      if (!valjan(Number(n)) || !z || typeof z !== 'object') delete this.svi[n];
      else delete z.id; // nakon ponovnog pokretanja nitko još nije u igri
    }
  }
  get svi() {
    return this.host.svijet.gradilista;
  }
  /** Svaki pas ima svoj napredak, pa i svoja gradilišta. */
  kljuc(p) {
    return `${this.kljucIgraca(p)}|${p.dogId}`;
  }
  /** Smije li igrač graditi i rušiti na gradilištu. */
  smijeGraditi(p, plot) {
    const z = this.svi[plot];
    return !!(p && z) && (z.cop ? this.host.copori.smijeGraditi(p, z) : z.vl === this.kljuc(p));
  }
  moja(p) {
    return Object.keys(this.svi).map(Number).filter((n) => !this.svi[n].cop && this.smijeGraditi(p, n));
  }

  primi(client, msg) {
    const p = client.player;
    if (!p) return;
    // popis svega što pas ima: što je u međuvremenu napustio na drugom serveru, ovdje se oslobodi
    if (Array.isArray(msg.popis)) {
      const ima = new Set(msg.popis.slice(0, PARCELA_BROJ));
      for (const n of this.moja(p)) if (!ima.has(this.svi[n].k)) this.oslobodi(n);
      return;
    }
    const nova = valjan(msg.k); // starije verzije igre znaju samo za jedno gradilište i ne šalju k
    const k = nova ? msg.k : msg.plot;
    if (msg.g == null) {
      for (const n of this.moja(p)) if (!nova || this.svi[n].k === k) this.oslobodi(n);
      return;
    }
    if (typeof msg.g !== 'object' || Array.isArray(msg.g) || !valjan(k) || JSON.stringify(msg.g).length > GRADNJA_MAX) return;
    if (!nova) for (const n of this.moja(p)) if (this.svi[n].k !== k) this.oslobodi(n);
    let plot = this.moja(p).find((n) => this.svi[n].k === k);
    if (plot == null) {
      const zelje = [k, ...(Array.isArray(msg.alt) ? msg.alt.slice(0, PARCELA_BROJ) : [])].filter(valjan);
      plot = msg.d ? this.mjestoZaDodatno(p, zelje) : this.mjestoZaDom(zelje);
    }
    if (plot == null) {
      this.host.send(client, { t: 'gradnja_ok', k, plot: null });
      return;
    }
    this.svi[plot] = { vl: this.kljuc(p), o: this.kljucIgraca(p), k, ime: p.name, g: msg.g, t: Date.now(), id: p.id, ...(msg.d ? { d: 1 } : {}) };
    this.host.send(client, { t: 'gradnja_ok', k, plot });
    this.host.broadcast(this.poruka(plot), client.id);
    this.host.svijetPromijenjen();
  }

  /** Brojevi svih zauzetih parcela (osobnih i čoporskih). */
  zauzeta() {
    return new Set(Object.keys(this.svi).map(Number));
  }
  slobodne() {
    const out = [];
    for (let n = 0; n < PARCELA_BROJ; n++) if (!this.svi[n]) out.push(n);
    return out;
  }
  ocistiNapustene(now = Date.now()) {
    for (const [n, z] of Object.entries(this.svi)) if (!z.cop && !z.id && now - (z.t || 0) > NAPUSTENO_MS) this.oslobodi(Number(n));
  }
  mjestoZaDom(zelje) {
    this.ocistiNapustene();
    const slobodno = zelje.find((n) => !this.svi[n]);
    if (slobodno != null) return slobodno;
    // Sve je zauzeto: dom dobiva mjesto nekoga tko nije u igri, prvo dodatna gradilišta, pa najstarije viđena.
    const [n] = Object.keys(this.svi).map(Number)
      .filter((i) => zelje.includes(i) && !this.svi[i].id && !this.svi[i].cop)
      .sort((a, b) => (this.svi[b].d || 0) - (this.svi[a].d || 0) || (this.svi[a].t || 0) - (this.svi[b].t || 0));
    if (n == null) return null;
    this.oslobodi(n);
    return n;
  }
  mjestoZaDodatno(p, zelje) {
    this.ocistiNapustene();
    const o = this.kljucIgraca(p);
    if (Object.values(this.svi).filter((z) => z.d && !z.cop && z.o === o).length >= NAJVISE_GRADILISTA - 1) return null;
    if (this.slobodne().length <= REZERVA_ZA_PRVE) return null;
    return zelje.find((n) => !this.svi[n]) ?? null;
  }

  oslobodi(plot) {
    if (!this.svi[plot]) return;
    delete this.svi[plot];
    this.host.broadcast({ t: 'gradnja', id: '', plot, makni: 1 });
    this.host.svijetPromijenjen();
  }
  /** Vlasnik je izašao: kuća ostaje, samo više nije vezana uz njegovu vezu. */
  otisao(p) {
    for (const z of Object.values(this.svi)) {
      if (z.id !== p.id) continue;
      delete z.id;
      z.t = Date.now();
      this.host.svijetPromijenjen();
    }
  }

  poruka(plot) {
    const z = this.svi[plot];
    const ime = !(this.host.javno ? pristojno : imeUredu)(z.ime || '') ? 'Igrač' : z.ime;
    return { t: 'gradnja', id: z.id || '', name: ime, plot, k: z.k, g: z.g, ...(z.cop ? { cop: z.cop } : {}) };
  }
  /** Sve novom igraču. Popis ide prvi: po njemu igra zna da server drži više gradilišta po psu. */
  posaljiSve(client) {
    const tudje = Object.keys(this.svi).map(Number).filter((n) => !this.svi[n].cop && !this.smijeGraditi(client.player, n)); // čoporska šalje copor-host.js
    this.host.send(client, { t: 'gradnja_popis', l: tudje });
    for (const n of tudje) this.host.send(client, this.poruka(n));
  }
}
