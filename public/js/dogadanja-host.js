// Zajednička događanja na serveru (jedan raspored za Divljinu, drugi za Brod, a krajevi samo na poziv): kad što počinje, koliko je zajedno napravljeno i tko je
// pomogao. Server broji potez samo psu koji je stvarno na igralištu i ne češće nego što se može.
import {
  DOGADANJA, DOG_IDS, dogadanjaSada, IGRALISTE, NAJAVA, KRAJ_MS, PAUZA, PRVO, ODMOR, ciljZa, naMjestu, sjemeOd, rng,
  NAJAVA_SAM, imaRaspored, VATRE, VATRA_HP, HRPE, STAZA, SMECE, NOSI_NAJVISE, TOR, OVCA, PODIJ, KISA, jetiNa,
} from './dogadanja-podaci.js';
import { gradskiPotez } from './gradska-podaci.js';
import { krajskiPotez } from './krajska-podaci.js';

const JAVLJAJ = 200; // ms između dvije poruke o stanju

export class DogadanjaHost {
  constructor(host, sat = () => Date.now(), regija = 'divljina') {
    this.host = host;
    this.regija = regija;
    this.sat = sat;
    this.reset();
  }

  reset() {
    this.e = null; // događanje koje je najavljeno, traje ili dijeli škrinje
    this.sljedece = null; // { v, kad }
    this.vreca = [];
    this.krajAt = 0;
    this.zadnje = this.sat();
    this.poslano = 0;
    this.ovceAt = 0;
    this.promjena = false;
  }

  igraci() {
    return [...this.host.players.values()].filter((p) => p.region === this.regija);
  }
  javi(msg, blizu = null) {
    for (const c of this.host.clients) {
      const p = c.player;
      if (c.closed || !p || p.region !== this.regija) continue;
      if (blizu && Math.hypot(p.x - blizu.x, p.z - blizu.z) > 170) continue;
      this.host.send(c, msg);
    }
  }

  moguca() {
    return dogadanjaSada(this.sat(), this.regija);
  }

  /** Sljedeće po redu: sva se izredaju prije nego što se ijedno ponovi. */
  iduce() {
    if (!this.vreca.length) {
      this.vreca = [...(this.regija === 'divljina' ? DOG_IDS : this.moguca())];
      for (let i = this.vreca.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.vreca[i], this.vreca[j]] = [this.vreca[j], this.vreca[i]];
      }
      // blagdansko događanje traje kratko, pa dolazi prvo i još jednom na sredini
      for (const v of this.moguca()) if (DOGADANJA[v].samo) this.vreca.splice(this.vreca.length >> 1, 0, v), this.vreca.push(v);
    }
    const v = this.vreca.pop();
    return this.moguca().includes(v) ? v : this.iduce(); // blagdan je u međuvremenu prošao
  }

  poruka() {
    const now = this.sat();
    const e = this.e;
    return {
      t: 'dog',
      e: e ? { id: e.id, v: e.v, faza: e.faza, jos: Math.max(0, e.do - now), cilj: e.cilj, n: e.n, s: Object.fromEntries(e.s), uspjeh: e.uspjeh, ...(e.hp ? { hp: e.hp } : {}) } : null,
      sl: this.sljedece ? { v: this.sljedece.v, jos: Math.max(0, this.sljedece.kad - now) } : null,
      odmor: Math.max(0, this.krajAt + ODMOR - now),
    };
  }

  receive(client, msg) {
    const p = client.player;
    if (!p || p.region !== this.regija) return;
    if (msg.a === 'stanje') return void this.host.send(client, this.poruka());
    if (msg.a === 'zovi') return this.zovi(client, msg.v);
    if (msg.a === 'korak') this.korak(p, msg);
  }

  zovi(client, v) {
    const ne = (razlog) => this.host.send(client, { t: 'dog_ne', razlog });
    if (!this.moguca().includes(v)) return;
    if (this.e) return ne(`Već je pozvano „${DOGADANJA[this.e.v].name}”. Dođi i ti!`);
    if (this.sat() < this.krajAt + ODMOR) return ne('Psi se još odmaraju. Pokušaj za pola minute.');
    this.vreca = this.vreca.filter((x) => x !== v);
    this.najavi(v, client.player.name);
  }

  najavi(v, tko = '') {
    const now = this.sat();
    this.sljedece = null;
    this.e = { id: `${v}-${now.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, v, faza: 'najava', do: now + (!imaRaspored(this.regija) && this.igraci().length < 2 ? NAJAVA_SAM : NAJAVA), cilj: ciljZa(v, 1), n: 0, s: new Map(), zadnji: new Map(), uzeto: new Map(), uspjeh: false };
    this.promjena = true;
    if (tko) this.javi({ t: 'dog_zove', v, tko });
  }

  pocni() {
    const e = this.e;
    const now = this.sat();
    e.faza = 'traje';
    e.od = now;
    e.do = now + DOGADANJA[e.v].traje * 1000;
    if (e.v === 'prasuma') e.hp = VATRE.map(() => VATRA_HP);
    if (e.v === 'cvijet') this.pustiOvce(e);
    this.promjena = true;
  }

  zavrsi() {
    const e = this.e;
    e.faza = 'kraj';
    e.uspjeh = e.n >= e.cilj;
    e.do = this.sat() + KRAJ_MS;
    e.ovce = null;
    this.promjena = true;
  }

  /** Pas je napravio jedan potez. Vrijedi samo ako je ondje, na redu i dovoljno odmaknut od prošlog. */
  korak(p, msg) {
    const e = this.e;
    if (!e || e.faza !== 'traje' || msg.e !== e.id || e.v === 'cvijet') return;
    const now = this.sat();
    const i = Math.floor(Number(msg.i));
    if (!(i >= 0 && i < 100000)) return;
    if (!naMjestu(e.v, p, i)) return;
    if (now - (e.zadnji.get(p.id) || 0) < DOGADANJA[e.v].razmak * 800) return;
    const t = (now - e.od) / 1000;
    let uzeto = e.uzeto.get(p.id);
    if (!uzeto) e.uzeto.set(p.id, (uzeto = { set: new Set(), red: 0 }));
    let n = 1;
    if (e.v === 'snijeg') {
      if (jetiNa(t).faza !== 'slusa' && jetiNa(t - 0.6).faza !== 'slusa') return;
    } else if (e.v === 'prasuma') {
      if (!(e.hp[i] > 0)) return;
      e.hp[i]--;
      if (e.hp.every((h) => !h)) e.hp = VATRE.map(() => VATRA_HP); // iskre: dok cilj nije ispunjen, opet se zapali
    } else if (e.v === 'kristal') {
      if (uzeto.set.has(i) || t < i * KISA.razmak || t > i * KISA.razmak + KISA.pada + KISA.traje + 2) return;
      uzeto.set.add(i);
    } else if (e.v === 'kanjon') {
      if (i !== uzeto.red) {
        // pas se vratio na start usred kruga: krug kreće ispočetka, ali ista vrata ne broje dvaput
        if (i === 0) uzeto.red = 1;
        return;
      }
      uzeto.red = (i + 1) % STAZA.length;
    } else if (e.v === 'dine') {
      // hrpe se pune u valovima: idući val tek kad je pas iskopao sve svoje
      if (uzeto.set.has(i) || Math.floor(i / HRPE.length) > Math.floor(uzeto.set.size / HRPE.length)) return;
      uzeto.set.add(i);
    } else if (e.v === 'jezero') {
      n = Math.min(NOSI_NAJVISE, Math.max(1, Math.floor(Number(msg.n) || 1)));
      if (now - (e.zadnji.get(p.id) || e.od) < n * 1500) return;
    } else if (e.v === 'gljive') {
      if (uzeto.set.has(i) || Math.abs(t - (i * PODIJ.runda + PODIJ.gledaj)) > 2) return;
      uzeto.set.add(i);
    } else if (this.regija !== 'divljina') {
      const a = IGRALISTE[e.v];
      const potez = this.regija === 'brod' ? gradskiPotez : krajskiPotez;
      if (!potez(e.v, { i, x: p.x - a.x, z: p.z - a.z, t, seme: sjemeOd(e.id), uzeto })) return;
    }
    e.zadnji.set(p.id, now);
    this.dodaj(e, p.id, n);
  }

  dodaj(e, id, n) {
    const novi = !e.s.has(id);
    e.s.set(id, (e.s.get(id) || 0) + n);
    e.n += n;
    // svaki novi pas malo podigne cilj, ali ne pred samim krajem
    if (novi && e.s.size > 1 && e.n < e.cilj * 0.75) e.cilj = Math.max(e.cilj, ciljZa(e.v, e.s.size));
    this.promjena = true;
  }

  // ------------------------------------------------------------ ovce
  pustiOvce(e) {
    const r = rng(sjemeOd(e.id));
    e.ovce = [];
    e.nova = () => {
      const a = 0.35 + r() * (Math.PI - 0.7); // južna polovica pašnjaka, dalje od tora
      const d = 6 + r() * 14;
      e.ovce.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * 6.28, cilj: r() * 6.28, za: 1 + r() * 3, u: false });
    };
    for (let i = 0; i < e.cilj; i++) e.nova();
  }

  korakOvaca(e, dt) {
    const A = IGRALISTE.cvijet;
    const psi = this.igraci().map((p) => ({ id: p.id, x: p.x - A.x, z: p.z - A.z })).filter((p) => Math.hypot(p.x, p.z) < A.r + 12);
    while (e.ovce.length < e.cilj) e.nova();
    const vz = TOR.z + TOR.d / 2; // crta vrata
    for (const o of e.ovce) {
      if (o.u) {
        // u toru polako šeće
        const dx = o.tx - o.x;
        const dz = o.tz - o.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.15) {
          o.x += (dx / d) * dt * 1.6;
          o.z += (dz / d) * dt * 1.6;
          o.ry = Math.atan2(dx, dz);
        }
        continue;
      }
      let bx = 0;
      let bz = 0;
      let strah = 0;
      for (const p of psi) {
        const dx = o.x - p.x;
        const dz = o.z - p.z;
        const d = Math.hypot(dx, dz) || 0.01;
        if (d > OVCA.boji) continue;
        const k = 1 - d / OVCA.boji;
        bx += (dx / d) * k;
        bz += (dz / d) * k;
        strah = Math.max(strah, k);
      }
      let vx;
      let vz2;
      if (strah > 0) {
        const l = Math.hypot(bx, bz) || 1;
        bx /= l;
        bz /= l;
        // lijevak: uplašena ovca blizu tora sama krene prema vratima
        const gx = TOR.x - o.x;
        const gz = vz - 0.8 - o.z;
        const gd = Math.hypot(gx, gz) || 1;
        const vuce = gd < 13 && (bx * gx + bz * gz) / gd > -0.25 ? 0.95 : 0.25;
        bx += (gx / gd) * vuce;
        bz += (gz / gd) * vuce;
        const m = Math.hypot(bx, bz) || 1;
        const v = OVCA.brzina * (0.45 + 0.55 * Math.min(1, strah * 1.8));
        vx = (bx / m) * v;
        vz2 = (bz / m) * v;
      } else {
        o.za -= dt;
        if (o.za <= 0) {
          o.za = 2 + Math.random() * 4;
          o.cilj = Math.random() * 6.28;
        }
        const v = o.za > 2.5 ? OVCA.setnja : 0;
        vx = Math.sin(o.cilj) * v;
        vz2 = Math.cos(o.cilj) * v;
      }
      let nx = o.x + vx * dt;
      let nz = o.z + vz2 * dt;
      for (const q of e.ovce) {
        if (q === o || q.u) continue;
        const dx = nx - q.x;
        const dz = nz - q.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.1 && d > 0.001) {
          nx += (dx / d) * (1.1 - d) * 0.5;
          nz += (dz / d) * (1.1 - d) * 0.5;
        }
      }
      // ograda pašnjaka i tora: kroz tor se ulazi samo na vrata
      const d = Math.hypot(nx, nz);
      if (d > OVCA.r) {
        nx *= OVCA.r / d;
        nz *= OVCA.r / d;
      }
      const uTlocrtu = Math.abs(nx - TOR.x) < TOR.w / 2 + 0.4 && Math.abs(nz - TOR.z) < TOR.d / 2 + 0.4;
      if (uTlocrtu) {
        if (Math.abs(nx - TOR.x) < TOR.vrata / 2 && o.z > TOR.z) {
          if (nz < vz - 0.3) {
            o.u = true;
            const k = e.ovce.filter((q) => q.u).length - 1;
            o.tx = TOR.x - TOR.w / 2 + 1.4 + (k % 5) * 2;
            o.tz = TOR.z - TOR.d / 2 + 1.3 + (Math.floor(k / 5) % 4) * 1.9;
            this.uTor(e, o, psi);
          }
        } else {
          // naslonila se na ogradu: uplašena klizi uz nju prema vratima, da ne zapne uz stup
          const korak = strah > 0 ? 2.2 * dt : 0;
          nx = o.x;
          nz = o.z;
          if (o.z > vz) nx += Math.sign(TOR.x - o.x) * korak;
          else if (Math.abs(o.x - TOR.x) > TOR.w / 2) nz += korak;
        }
      }
      if (Math.hypot(nx - o.x, nz - o.z) > 0.004) o.ry = Math.atan2(nx - o.x, nz - o.z);
      o.x = nx;
      o.z = nz;
    }
  }

  /** Ovca je u toru: zajednički broj raste za jednu, a zaslužni su svi psi koji su je tjerali. */
  uTor(e, o, psi) {
    const blizu = psi.filter((p) => Math.hypot(p.x - o.x, p.z - o.z) < OVCA.zasluga);
    if (!blizu.length) e.n++;
    blizu.forEach((p, i) => {
      if (i) e.s.set(p.id, (e.s.get(p.id) || 0) + 1);
      else this.dodaj(e, p.id, 1);
    });
    if (blizu.length > 1 && e.n < e.cilj * 0.75) e.cilj = Math.max(e.cilj, ciljZa(e.v, e.s.size));
    this.promjena = true;
  }

  // ------------------------------------------------------------ svaki otkucaj
  tik() {
    const now = this.sat();
    const dt = Math.min(0.25, Math.max(0, (now - this.zadnje) / 1000));
    this.zadnje = now;
    if (!this.igraci().length) {
      // nikoga nema: događanje se ne troši, a raspored čeka prvog psa
      if (this.e || this.sljedece) {
        this.e = null;
        this.sljedece = null;
      }
      return;
    }
    if (!this.e && !this.sljedece && imaRaspored(this.regija)) {
      this.sljedece = { v: this.iduce(), kad: now + PRVO };
      this.promjena = true;
    }
    if (!this.e && this.sljedece && now >= this.sljedece.kad) this.najavi(this.sljedece.v);
    const e = this.e;
    if (e) {
      if (e.faza === 'traje') {
        if (e.ovce) {
          this.korakOvaca(e, dt);
          if (now - this.ovceAt > JAVLJAJ) {
            this.ovceAt = now;
            this.javi({ t: 'dog_ovce', e: e.id, o: e.ovce.map((o) => [Math.round(o.x * 20), Math.round(o.z * 20), Math.round(o.ry * 20), o.u ? 1 : 0]) }, IGRALISTE.cvijet);
          }
        }
        if (e.n >= e.cilj || now >= e.do) this.zavrsi();
      } else if (now >= e.do) {
        if (e.faza === 'najava') this.pocni();
        else {
          this.e = null;
          this.krajAt = now;
          if (imaRaspored(this.regija)) this.sljedece = { v: this.iduce(), kad: now + PAUZA };
          this.promjena = true;
        }
      }
    }
    if ((this.promjena && now - this.poslano > JAVLJAJ) || now - this.poslano > 10000) {
      this.poslano = now;
      this.promjena = false;
      this.javi(this.poruka());
    }
  }
}
