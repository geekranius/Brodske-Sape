// Vlakići Divljine na serveru: tko vozi, tko se vozi i gdje je koji vlakić. Server računa vožnju,
// pa svi igrači vide iste vlakiće i dva se nikad ne mogu sudariti.
import { VLAKICI, MJESTA_PUTNIKA, STUPNJEVI, STOJ, VLAK_D, noviVlak, parkiraj, korak, oslobodiZone, preskoci, smjerPrema, tockaVlaka, najblizeOdmoriste, slobodnoOdmoriste, zapis } from './vlak-logika.js';
import { POSTAJA } from './vlak-pruga.js';

const REGIJA = 'divljina';
const DOHVAT = 16; // m od vlakića (položaj igrača na serveru malo kasni)
const NAPUSTEN = 90; // s: prazan vlakić na otvorenoj pruzi vraća se na najbliže odmorište
const CEKA = 2.5; // s čekanja prije nego što vlakić preskoči onoga koji mu stoji na putu

export class VlakHost {
  constructor(host) {
    this.host = host;
    this.reset();
  }

  reset() {
    this.vlakovi = VLAKICI.map(noviVlak);
    this.rez = new Map();
    this.zadnje = 0;
    this.poslano = 0;
    this.promjena = true;
  }

  igraci() {
    return [...this.host.players.values()].filter((p) => p.region === REGIJA);
  }

  /** Vlakić u kojem je igrač (kao strojovođa ili putnik). */
  odIgraca(id) {
    return this.vlakovi.find((v) => v.o === id || v.u.includes(id)) || null;
  }

  receive(client, msg) {
    const p = client.player;
    if (!p) return;
    const ne = (razlog) => this.host.send(client, { t: 'vlak_ne', razlog });
    if (msg.a === 'sidji') return this.sidji(p.id);
    if (p.region !== REGIJA) return;
    if (msg.a === 'stanje') return this.host.send(client, this.poruka());
    if (msg.a === 'vozi' || msg.a === 'sjedni') {
      const v = this.vlakovi[msg.i];
      if (!v) return;
      const vec = this.odIgraca(p.id);
      if (vec && vec !== v) return;
      if (!vec && this.udaljenost(v, p) > DOHVAT) return ne('Vlakić je otišao. Dođi bliže.');
      if (msg.a === 'vozi') {
        if (v.o === p.id) return;
        if (v.o) return ne('Taj vlakić već vozi drugi pas. Sjedni u vagon!');
        v.u = v.u.filter((x) => x !== p.id);
        this.vozac(v, p.id);
      } else {
        if (vec) return;
        if (v.u.length >= MJESTA_PUTNIKA) return ne('Vagoni su puni.');
        v.u.push(p.id);
      }
      this.promjena = true;
      return;
    }
    if (msg.a === 'zovi') {
      if (!Object.hasOwn(POSTAJA, String(msg.p))) return;
      const P = POSTAJA[msg.p];
      if (!P.mjestoPerona || Math.hypot(P.mjestoPerona.x - p.x, P.mjestoPerona.z - p.z) > 30) return;
      if (!slobodnoOdmoriste(msg.p, this.vlakovi)) return ne('Vlakić već stoji uz peron. Priđi mu i sjedni!');
      let naj = null;
      let min = Infinity;
      for (const v of this.vlakovi) {
        if (v.o || v.u.length || (v.praznoOd && Date.now() - v.praznoOd < 15000)) continue;
        // vlakić uz koji netko stoji ne smije nestati pred nosom
        if (this.igraci().some((o) => o.id !== p.id && this.udaljenost(v, o) < 25)) continue;
        const d = this.udaljenost(v, p);
        if (d < min) {
          min = d;
          naj = v;
        }
      }
      if (!naj) return ne('Svi vlakići su na putu. Pokušaj malo kasnije.');
      this.premjesti(naj, msg.p);
      return;
    }
    const v = this.vlakovi.find((x) => x.o === p.id);
    if (msg.a === 'zvizdi') {
      const u = this.odIgraca(p.id);
      const sad = Date.now();
      if (!u || sad - (u.zvizdao || 0) < 400) return;
      u.zvizdao = sad;
      this.svima({ t: 'vlak_zvizdi', i: u.i, id: p.id });
      return;
    }
    if (!v) return;
    if (msg.a === 'g' && STUPNJEVI[msg.g] !== undefined) {
      v.g = msg.g;
      v.a = '';
    } else if (msg.a === 'z' && ['', 'L', 'R', 'D'].includes(msg.z)) {
      v.z = msg.z;
      v.a = '';
    } else if (msg.a === 'auto') {
      v.z = '';
      v.g = STOJ;
      v.a = Object.hasOwn(POSTAJA, String(msg.p)) ? msg.p : '';
      if (v.a) v.r = smjerPrema(v, v.a);
    } else return;
    this.promjena = true;
  }

  udaljenost(v, p) {
    let min = Infinity;
    const t = {};
    for (let s = 1; s < VLAK_D; s += 3) {
      tockaVlaka(v, s, t);
      min = Math.min(min, Math.hypot(t.x - p.x, t.z - p.z));
    }
    return min;
  }

  vozac(v, id) {
    v.o = id;
    v.g = STOJ;
    v.a = '';
    v.z = '';
    v.v = 0;
    v.praznoOd = 0;
  }

  /** Igrač izlazi (sam, otišao je u drugu regiju ili je izašao iz igre). */
  sidji(id) {
    const v = this.odIgraca(id);
    if (!v) return;
    v.u = v.u.filter((x) => x !== id);
    if (v.o === id) {
      v.o = null;
      v.v = 0;
      v.g = STOJ;
      v.a = '';
      if (v.u.length) this.vozac(v, v.u.shift()); // upravljač preuzima prvi putnik
    }
    if (!v.o && !v.u.length) v.praznoOd = Date.now();
    this.promjena = true;
  }

  premjesti(v, postaja) {
    parkiraj(v, postaja);
    v.zauz = null;
    v.praznoOd = 0;
    v.k += 1; // broj skokova: klijent ga tada ne vuče preko karte nego nestane u pari
    for (const [z, i] of [...this.rez]) if (i === v.i) this.rez.delete(z);
    this.promjena = true;
  }

  poruka() {
    return { t: 'vlak', l: this.vlakovi.map(zapis) };
  }

  svima(m) {
    for (const c of this.host.clients) if (!c.closed && c.player?.region === REGIJA) this.host.send(c, m);
  }

  tik(sad = Date.now()) {
    const tu = this.igraci();
    if (!tu.length) {
      if (this.zadnje) this.reset();
      return;
    }
    const id = new Map(tu.map((p) => [p.id, p]));
    for (const v of this.vlakovi) for (const x of [v.o, ...v.u]) {
      if (!x) continue;
      const p = id.get(x);
      // tko je izgubio vezu ostaje na mjestu, ali volan prepušta da ne blokira prugu
      if (!p || (p.away && sad - (p.awayFrom || sad) > 8000)) this.sidji(x);
      else if (p.away && v.o === x && v.g !== STOJ) v.g = STOJ;
    }
    let dt = this.zadnje ? Math.min(0.5, (sad - this.zadnje) / 1000) : 0;
    this.zadnje = sad;
    const nizProm = (v) => v.c + v.b + v.z + v.a + v.r + v.put.length;
    const prije = this.vlakovi.map(nizProm);
    while (dt > 0.001) {
      const h = Math.min(0.05, dt);
      dt -= h;
      this.korak(h);
    }
    if (this.vlakovi.some((v, i) => nizProm(v) !== prije[i])) this.promjena = true;
    for (const v of this.vlakovi) {
      if (v.o || v.u.length || !v.praznoOd || sad - v.praznoOd < NAPUSTEN * 1000) continue;
      const t = tockaVlaka(v, VLAK_D / 2);
      const kamo = najblizeOdmoriste(t.x, t.z, this.vlakovi, v);
      if (kamo) this.premjesti(v, kamo);
    }
    const mice = this.vlakovi.some((v) => v.v);
    if (this.promjena || sad - this.poslano > (mice ? 200 : 2000)) {
      this.promjena = false;
      this.poslano = sad;
      this.svima(this.poruka());
    }
  }

  korak(h) {
    for (const v of this.vlakovi) {
      korak(v, h, this.vlakovi, this.rez);
      if (v.c === 'stigao' && v.a && !v.v) {
        v.stigao = v.a;
        v.a = '';
        v.g = STOJ;
        this.promjena = true;
        this.svima({ t: 'vlak_stigao', i: v.i, p: v.stigao });
      }
      const b = v.c === 'vlak' ? this.vlakovi[v.b] : null;
      v.ceka = b && Math.abs(v.v) < 0.3 && Math.abs(b.v) < 0.3 ? (v.ceka || 0) + h : 0;
      if (v.ceka > CEKA) {
        v.ceka = 0;
        if (preskoci(v, this.vlakovi, this.rez)) {
          this.promjena = true;
          this.svima({ t: 'vlak_hop', i: v.i, b: b.i });
        }
      }
    }
    oslobodiZone(this.vlakovi, this.rez);
  }
}
