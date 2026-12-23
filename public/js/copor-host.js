// Čopori kod domaćina (dio jezgre hostcore.js): članovi, blagajna, zajednička gradilišta s poviješću,
// štandovi i okupljanja. Sve stoji u host.svijet i preživi gašenje servera.
//
// Poruke igrača:  { t: 'copor', a: <radnja>, k?: ključ, … }. Radnje u kojima igrač nešto daje (kosti ili
// predmet) imaju ključ k: igra to prvo makne iz napretka i spremi, a domaćin svaki ključ obavi najviše
// jednom i ishod zapamti. Zato pukla veza ništa ne izgubi ni ne udvostruči.
// Poruke domaćina: popis, moj, poziv, ishod, ne, dostava, gradiliste, dio, makni, povijest, izlog, okup.
// Razlozi odbijanja idu kao oznake (RAZLOZI u copor.js), pa ih svatko čita na svom jeziku.
import {
  dioZaCopor, OSNUJ, NAJVISE_COPORA, SLOBODNIH_OSTAJE, STENE_MS, STENE_DIJELOVA, NOVI_COPOR_MS, POZIV_MS, MOLBI_NAJVISE, VODJA_ODSUTAN_MS, NAPUSTENO_MS,
  valjanIzgled, razinaCopora, pravaRazine, XP, XP_DAN, ulogaClana, smije, ULOGE, cijenaSirenja, CIJENA_SPAJANJA, cijenaGradilista,
  PONISTI_NAJVISE, SLIKA_MS, DAN_MS, POVRAT_MATERIJALA_MS, prorijediSlike, IZLOZENO_PO_CLANU, IZLOZENO_PO_STANDU, IZLOZENO_MS, OKUP,
} from './copor-podaci.js';
import { PARCELE } from './divljina-teren.js';
import { DIJELOVI, VJESTINE, NACRTI, GRANICA_DIJELOVA, KAT } from './gradnja-podaci.js';
import { mozePostaviti, valjanDio, bezZida, cijenaZa } from './gradnja-logika.js';
import { stojiNa } from './oslonac.js';
import {
  DNO, VRH, STUPACA, KOCAKA, P2, citajTlo, pisiTlo, postaviKocku, odKocke, pomakniKocke, pomakniStupce, vratiTlo, zapamtiBazu, ocistiBaze, snimiZemlju, mozeVodu, vodaIzKante, otvoriTlo, mokroPolje,
} from './tlo-parcele.js';
import { komad, izKomada, uKomadu, razmak, oznakaKomada, zaprekaZemlje, komadiSeSijeku, STRANE, mjestoOslonca } from './copor-teren.js';
import { cistiStavku } from './razmjena-podaci.js';
import { cijenaStavke, podijeli, PONUDE } from './cijene.js';

const rnd = (n = 10) => Array.from({ length: n }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const KLJUC = /^[a-z0-9]{8,32}$/;
const PAMTI_KLJUC_MS = 30 * DAN_MS;
const SLOBODNO_SVE = { vj: Object.fromEntries(VJESTINE.map((v) => [v.id, v.max])), nacrti: Object.fromEntries(Object.keys(NACRTI).map((n) => [n, true])) };

// Dio gradnje u zapisu: [vrsta, polje, kat, smjer, materijal, s, broj, tko, kad (minute)]. Vrsta je riječ,
// a ne redni broj, jer zapis traje dulje od jedne verzije igre.
export const uDio = (a) => {
  const d = { id: a[0], c: a[1], l: a[2], r: a[3], q: a[6] };
  if (a[4]) d.m = a[4];
  if (DIJELOVI[a[0]]?.mini) d.s = a[5];
  return d;
};
const TLO_MS = 400; // promjene zemlje idu drugima najviše ovoliko često
const POTEZ_MS = 6000; // kopanje bez stanke je u povijesti jedna promjena
const ZAHVAT_NAJVISE = 400; // stupaca u jednoj poruci
const kopija = (x) => JSON.parse(JSON.stringify(x));
const minuta = (t) => Math.floor(t / 60000);

export class Copori {
  constructor(host) {
    this.host = host;
    this.pozivi = new Map(); // `${cop}:${kljuc}` → { cop, od, do }
    this.izasao = new Map(); // kljuc → kad smije u drugi čopor
    this.okup = new Map(); // cop → { t, plot, c, krug }
    this.tloNovo = new Set(); // gradilišta kojima se zemlja promijenila, a drugi to još ne znaju
    const s = this.s;
    if (!s.id) s.id = rnd(12);
    for (const k of ['dostave', 'kljucevi']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
    const now = Date.now();
    // dok server ne radi, nitko ne može doći: to vrijeme se nikome ne broji kao odsutnost
    const pauza = s.radio ? now - s.radio : 0;
    if (pauza > 3600000) {
      for (const c of this.svi()) {
        for (const x of Object.values(c.cl)) x.vid += pauza;
        for (const o of c.stand) o.t += pauza;
      }
    }
    s.radio = now;
    this.sat = now;
  }

  get s() {
    return this.host.svijet;
  }
  svi() {
    return Object.values(this.s.copori);
  }
  spremi() {
    this.host.svijetPromijenjen();
  }
  copor(id) {
    return Object.hasOwn(this.s.copori, id) ? this.s.copori[id] : null;
  }
  moj(kljuc) {
    return this.svi().find((c) => Object.hasOwn(c.cl, kljuc)) || null;
  }
  igraci(c = null) {
    return [...this.host.clients].filter((x) => !x.closed && x.player && !x.player.away && (!c || Object.hasOwn(c.cl, x.player.kljuc)));
  }
  salji(client, a, o = {}) {
    this.host.send(client, { t: 'copor', a, ...o });
  }
  svima(a, o) {
    for (const c of this.igraci()) this.salji(c, a, o);
  }
  uDivljini(a, o) {
    for (const c of this.igraci()) if (c.player.region === 'divljina') this.salji(c, a, o);
  }

  // ------------------------------------------------------------ što se vidi
  javno(c) {
    const R = pravaRazine(c.xp);
    return {
      id: c.id, ime: c.ime, znak: c.znak, boja: c.boja, n: Object.keys(c.cl).length, max: R.clanova, razina: razinaCopora(c.xp), prima: !!c.prima,
      tu: Object.keys(c.cl).filter((k) => this.igraci().some((x) => x.player.kljuc === k)).length,
      grad: c.grad.map((p) => ({ plot: p, k: this.komadi(c).filter((x) => x.plot === p).map((x) => [x.id, x.susjed]) })), izlog: c.stand.length,
    };
  }
  popis(client = null) {
    const o = { svijet: this.s.id, l: this.svi().map((c) => this.javno(c)) };
    if (client) this.salji(client, 'popis', o);
    else this.svima('popis', o);
  }
  objaviMoj(c) {
    for (const x of this.igraci(c)) this.saljiMoj(x);
  }
  saljiMoj(client) {
    const p = client.player;
    const c = this.moj(p.kljuc);
    if (!c) return this.salji(client, 'moj', { c: null, molbe: this.svi().filter((x) => x.molbe[p.kljuc]).map((x) => x.id) });
    const ja = c.cl[p.kljuc];
    const u = ulogaClana(ja);
    const tu = new Map(this.igraci(c).map((x) => [x.player.kljuc, x.player]));
    return this.salji(client, 'moj', {
      c: {
        id: c.id, xp: c.xp, blag: c.blag, ja: ja.n, uloga: u,
        cl: Object.entries(c.cl).map(([k, x]) => ({ n: x.n, ime: x.ime, dogId: x.dogId, u: ulogaClana(x), vid: x.vid, gradio: x.gradio || 0, ...(tu.has(k) ? { tu: tu.get(k).id } : {}) })),
        molbe: smije(u, 'prima') ? Object.values(c.molbe).map((m) => ({ n: m.n, ime: m.ime, dogId: m.dogId })) : [],
      },
    });
  }

  /** Dopušta li pravilo ovom igraču radnju na gradilištu čopora? (host.smijeGraditi pita ovo) */
  smijeGraditi(p, rec) {
    const c = rec?.cop && this.copor(rec.cop);
    return !!c && smije(ulogaClana(c.cl[p?.kljuc]), 'gradi');
  }

  // ------------------------------------------------------------ poruke
  receive(client, m) {
    const p = client.player;
    if (!p) return;
    const c = this.moj(p.kljuc);
    if (c) {
      Object.assign(c.cl[p.kljuc], { vid: Date.now(), ime: p.name, dogId: p.dogId });
    }
    if (KLJUCNE.has(m.a)) return this.placeno(client, c, m);
    const f = Object.hasOwn(RADNJE, m.a) ? RADNJE[m.a] : null;
    if (!f) return;
    const zasto = f.call(this, client, c, m, p);
    if (typeof zasto === 'string') this.salji(client, 'ne', { zasto, za: m.a, ...(m.b ? { b: String(m.b).slice(0, 12) } : {}) });
  }

  // Radnja u kojoj je igrač već dao kosti ili predmet: obavi je jednom, a ishod reci svaki put.
  placeno(client, c, m) {
    const k = String(m.k || '');
    const p = client.player;
    if (!KLJUC.test(k)) return;
    const mk = `${p.kljuc}|${k}`;
    let i = this.s.kljucevi[mk];
    if (!i) {
      const r = KLJUCNE.get(m.a).call(this, client, c, m, p);
      i = typeof r === 'string' ? { ok: 0, zasto: r } : { ok: 1, ...(r?.l ? { l: r.l } : {}) };
      i.t = Date.now();
      this.s.kljucevi[mk] = i;
      this.spremi();
    }
    this.salji(client, 'ishod', { k, svijet: this.s.id, ok: !!i.ok, zasto: i.zasto, l: i.l || [] });
  }

  // ------------------------------------------------------------ dostava: ono što igrača čeka
  dostavi(kljuc, l, vrsta, o = {}) {
    (this.s.dostave[kljuc] = this.s.dostave[kljuc] || []).push({ k: rnd(16), l, vrsta, ...o });
    for (const c of this.igraci()) if (c.player.kljuc === kljuc) this.dostave(c);
  }
  dostave(client) {
    // kosti od više prodaja stižu zajedno
    for (const d of (this.s.dostave[client.player.kljuc] || []).slice(0, 20)) this.salji(client, 'dostava', d);
  }

  // ------------------------------------------------------------ članovi
  clan(c, kljuc) {
    return c.cl[kljuc] || null;
  }
  poBroju(c, n) {
    return Object.keys(c.cl).find((k) => c.cl[k].n === n) || null;
  }
  dodajClana(c, kljuc, ime, dogId, u = 'clan') {
    const now = Date.now();
    c.cl[kljuc] = { n: ++c.nb, ime, dogId, u, od: now, vid: now, dan: '', xp: 0 };
    c.ljudi[c.nb] = ime; // tko je što gradio ostaje čitljivo i kad član ode
    for (const x of this.svi()) delete x.molbe[kljuc];
    for (const [i, z] of this.pozivi) if (z.kljuc === kljuc) this.pozivi.delete(i);
  }
  zastoNeUlazi(kljuc) {
    if (this.moj(kljuc)) return 'vec_u_coporu';
    if ((this.izasao.get(kljuc) || 0) > Date.now()) return 'tek_izasao';
    return null;
  }
  ima(c) {
    return Object.keys(c.cl).length < pravaRazine(c.xp).clanova;
  }
  makniClana(c, kljuc) {
    const x = c.cl[kljuc];
    if (!x) return;
    this.vratiIzlog(c, (o) => o.vl === kljuc);
    delete c.cl[kljuc];
    this.izasao.set(kljuc, Date.now() + NOVI_COPOR_MS);
    if (!Object.keys(c.cl).length) return this.raspusti(c);
    if (x.u === 'vodja') this.noviVodja(c);
    this.nakon(c);
    for (const cl of this.igraci()) if (cl.player.kljuc === kljuc) this.saljiMoj(cl);
  }
  noviVodja(c, osim = null) {
    const l = Object.entries(c.cl).filter(([k]) => k !== osim);
    // čuvar prije člana, pa onaj koji je bio u igri nedavno, pa najstariji
    const nedavno = Date.now() - VODJA_ODSUTAN_MS;
    l.sort(([, a], [, b]) => (b.vid > nedavno) - (a.vid > nedavno) || ULOGE[b.u].red - ULOGE[a.u].red || a.n - b.n);
    if (l[0]) l[0][1].u = 'vodja';
  }
  raspusti(c) {
    this.vratiIzlog(c, () => true);
    for (const plot of c.grad) {
      delete this.s.gradilista[plot];
      this.uDivljini('gradiliste', { plot, cop: null });
    }
    delete this.s.copori[c.id];
    this.okup.delete(c.id);
    this.spremi();
    this.popis();
  }
  nakon(c) {
    this.spremi();
    this.objaviMoj(c);
    this.popis();
  }
  /** Doprinos člana čoporu, najviše XP_DAN na dan. */
  doprinos(c, kljuc, n) {
    const x = c.cl[kljuc];
    if (!x || n <= 0) return;
    const dan = new Date().toISOString().slice(0, 10);
    if (x.dan !== dan) Object.assign(x, { dan, xp: 0 });
    const d = Math.min(n, XP_DAN - x.xp);
    if (d <= 0) return;
    const prije = razinaCopora(c.xp);
    x.xp += d;
    c.xp += d;
    if (razinaCopora(c.xp) > prije) {
      for (const y of this.igraci(c)) this.salji(y, 'razina', { razina: razinaCopora(c.xp) });
      this.nakon(c);
    }
  }

  // ------------------------------------------------------------ gradilišta
  rec(plot) {
    const r = Object.hasOwn(this.s.gradilista, plot) ? this.s.gradilista[plot] : null;
    return r?.cop ? r : null;
  }
  komadi(c) {
    return c.kom.map(([id, susjed]) => komad(id, susjed)).filter(Boolean);
  }
  /** Gdje je komad ili gradilište: { rec, plot, k } samo ako pripada čoporu c. */
  mjesto(c, id) {
    const i = izKomada(id);
    const plot = i ? i.plot : id;
    if (!c || !c.grad.includes(plot)) return null;
    const k = i ? this.komadi(c).find((x) => x.id === id) : null;
    if (i && !k) return null;
    const rec = this.rec(plot);
    return rec ? { rec, plot, k } : null;
  }
  zauzeta() {
    this.host.gradilista.ocistiNapustene();
    return this.host.gradilista.zauzeta();
  }
  novoGradiliste(c, plot) {
    this.s.gradilista[plot] = { vl: `c:${c.id}`, cop: c.id, ime: '', k: 0, t: Date.now(), nq: 0, d: {}, z: {}, pov: [], sl: [], vr: [] };
    c.grad.push(plot);
  }
  saljiGradiliste(plot, client = null) {
    const r = this.rec(plot);
    const c = r && this.copor(r.cop);
    if (!c) return;
    const o = { plot, cop: c.id, d: r.d, z: r.z || {}, k: c.kom.filter(([id]) => izKomada(id).plot === plot) };
    if (client) this.salji(client, 'gradiliste', o);
    else this.uDivljini('gradiliste', o);
  }
  ukupnoDijelova(rec) {
    return Object.values(rec.d).reduce((n, l) => n + l.length, 0);
  }

  /** Prije promjene: ako je zadnja spremljena inačica starija od četiri sata, spremi sadašnje stanje. */
  slika(rec, obavezno = false) {
    const now = Date.now();
    if (!obavezno && rec.sl.length && now - rec.sl.at(-1).t < SLIKA_MS) return null;
    const s = { id: rnd(8), t: now, n: this.ukupnoDijelova(rec), d: kopija(rec.d), z: kopija(rec.z || {}) };
    rec.sl = prorijediSlike([...rec.sl, s], now);
    return s.id;
  }
  zapisi(rec, z) {
    rec.pov.push(z);
    if (rec.pov.length > PONISTI_NAJVISE) rec.pov.splice(0, rec.pov.length - PONISTI_NAJVISE);
  }
  /** Zemlja i dijelovi gradilišta u obliku koji razumiju pravila kopanja (tlo-parcele.js). */
  zemlja(rec, g) {
    const z = rec.z?.[g];
    return { tlo: z?.tlo || '', baze: { ...z?.baze }, voda: [...(z?.voda || [])], dijelovi: (rec.d[g] || []).map(uDio) };
  }
  /** Zapamti promijenjenu zemlju i javi je u idućem otkucaju. */
  spremiZemlju(rec, g, st) {
    ocistiBaze(st);
    rec.z ||= {};
    if (st.tlo || st.voda.length) rec.z[g] = snimiZemlju(st);
    else if (rec.z[g]) delete rec.z[g];
    else return;
    this.tloNovo.add(g);
  }
  javiZemlju() {
    for (const plot of this.tloNovo) {
      const z = this.rec(plot)?.z?.[plot];
      if (this.rec(plot)) this.uDivljini('tlo', { g: plot, z: z || null });
    }
    this.tloNovo.clear();
  }
  /** Smije li igrač mijenjati zemlju na mjestu g? Vrati razlog ili null. */
  zastoNeZemlja(c, g, m, p) {
    if (!g) return 'nije_vase';
    if (!smije(ulogaClana(c.cl[p.kljuc]), 'zemlja')) return 'zemlja_uloga';
    return g.k ? 'zemlja_komad' : null;
  }
  /** Zapreka gradnje dijela na komadu id, ili null. */
  zastoNeDio(rec, m, id, d, vraca = false) {
    if (!dioZaCopor(d.id) || !valjanDio(d)) return 'dio_ne';
    if (m.k && !uKomadu(m.k, d.c)) return 'izvan';
    if (this.ukupnoDijelova(rec) >= GRANICA_DIJELOVA) return 'puno';
    const st = { ...SLOBODNO_SVE, ...this.zemlja(rec, id), res: cijenaZa({ vj: {} }, d.id, d.m) || {} };
    const ctx = { level: 999, copor: true, bezOslonca: vraca, mjesta: this.zaOslonac(rec, m, id) };
    if (!mozePostaviti(st, d, ctx)) return null;
    // stoji li nešto na tom mjestu, ili dio samo nema oslonca
    return !vraca && !mozePostaviti(st, d, { ...ctx, bezOslonca: true }) ? 'zrak' : 'zauzeto';
  }
  /** Komad na kojem se gradi i sva ostala zemlja istog čopora, za oslonac.js. */
  zaOslonac(rec, m, id) {
    const c = this.copor(rec.cop);
    const mj = (r, g, k) => mjestoOslonca(g, k, this.zemlja(r, g));
    const out = [mj(rec, id, m.k)];
    for (const plot of c?.grad || []) if (plot !== Number(id)) out.push(mj(this.rec(plot), plot, null));
    for (const k of c ? this.komadi(c) : []) if (k.id !== Number(id)) out.push(mj(this.rec(k.plot), k.id, k));
    return out;
  }
  koliko(c, id) {
    return c.grad.reduce((n, plot) => n + Object.values(this.rec(plot)?.d || {}).reduce((s, l) => s + l.filter((a) => a[0] === id).length, 0), 0);
  }

  // ------------------------------------------------------------ štandovi
  izlog(c) {
    return c.stand.map((o) => ({ id: o.id, s: o.s, p: o.p, c: o.c, ime: c.cl[o.vl]?.ime || '', n: c.cl[o.vl]?.n || 0, t: o.t }));
  }
  objaviIzlog(c) {
    this.svima('izlog', { cop: c.id, l: this.izlog(c) });
  }
  vratiIzlog(c, koje) {
    const van = c.stand.filter(koje);
    if (!van.length) return;
    c.stand = c.stand.filter((o) => !van.includes(o));
    for (const o of van) this.dostavi(o.vl, [o.s], 'vraceno');
    this.objaviIzlog(c);
  }

  // ------------------------------------------------------------ vrijeme
  tik(now = Date.now()) {
    for (const [i, z] of this.pozivi) if (z.do < now) this.pozivi.delete(i);
    if (this.tloNovo.size && now - (this.tloT || 0) > TLO_MS) {
      this.tloT = now;
      this.javiZemlju();
    }
    if (now - (this.okupT || 0) > 1000) {
      this.okupT = now;
      for (const [id, o] of this.okup) this.tikOkupa(id, o, now);
    }
    if (now - this.sat < 60000) return;
    this.sat = now;
    const svi = this.svi();
    if (!svi.length) return;
    const uIgri = new Set(this.igraci().map((x) => x.player.kljuc));
    for (const c of svi) {
      for (const [k, x] of Object.entries(c.cl)) if (uIgri.has(k)) x.vid = now;
      this.vratiIzlog(c, (o) => now - o.t > IZLOZENO_MS);
      const l = Object.values(c.cl);
      if (l.every((x) => now - x.vid > NAPUSTENO_MS)) {
        this.raspusti(c);
        continue;
      }
      const v = Object.entries(c.cl).find(([, x]) => x.u === 'vodja');
      if ((!v || now - v[1].vid > VODJA_ODSUTAN_MS) && l.some((x) => x !== v?.[1] && now - x.vid < VODJA_ODSUTAN_MS)) {
        if (v) v[1].u = 'cuvar';
        this.noviVodja(c, v?.[0]);
        this.nakon(c);
      }
    }
    for (const [k, i] of Object.entries(this.s.kljucevi)) if (now - i.t > PAMTI_KLJUC_MS) delete this.s.kljucevi[k];
    // „radio” se sprema svakih deset minuta, da se zna koliko je server stajao
    if (now - this.s.radio > 600000) {
      this.s.radio = now;
      this.spremi();
    }
  }
  tikOkupa(id, o, now) {
    const c = this.copor(id);
    if (!c || now > o.do) {
      this.okup.delete(id);
      if (c) this.svima('okup', { cop: id, kraj: 1 });
      return;
    }
    const tu = this.igraci().filter((x) => x.player.region === 'divljina' && Math.hypot(x.player.x - o.x, x.player.z - o.z) < OKUP.doseg);
    const dosta = tu.length >= OKUP.pasa;
    o.s = dosta ? o.s + 1 : 0;
    if (tu.length !== o.n) {
      o.n = tu.length;
      this.svima('okup', this.opisOkupa(id, o));
    }
    if (o.s < OKUP.sekundi) return;
    this.okup.delete(id);
    const dan = new Date(now).toISOString().slice(0, 10);
    for (const x of tu) {
      const k = `${x.player.kljuc}|okup${dan}`;
      if (this.s.kljucevi[k]) continue; // jednom na dan, u bilo čijem čoporu
      this.s.kljucevi[k] = { t: now, ok: 1 };
      this.dostavi(x.player.kljuc, [{ k: 'kosti', id: 'kosti', n: OKUP.kosti }], 'okup');
      this.doprinos(c, x.player.kljuc, XP.okupljanje);
    }
    this.svima('okup', { cop: id, kraj: 1, uspjeh: 1, n: tu.length });
    this.nakon(c);
  }
  opisOkupa(id, o) {
    return { cop: id, x: o.x, z: o.z, n: o.n, do: Math.max(0, o.do - Date.now()) };
  }

  usao(client) {
    const c = this.moj(client.player.kljuc);
    if (c) Object.assign(c.cl[client.player.kljuc], { vid: Date.now(), ime: client.player.name, dogId: client.player.dogId });
    this.popis(client);
    this.saljiMoj(client);
    this.dostave(client);
    for (const [id, o] of this.okup) this.salji(client, 'okup', this.opisOkupa(id, o));
  }
}

// ---------------------------------------------------------------- radnje bez plaćanja
// Vrate oznaku razloga kad ne može, inače ništa.
const RADNJE = {
  popis(client) {
    this.usao(client);
  },
  primio(client, c, m, p) {
    const l = this.s.dostave[p.kljuc];
    if (!l) return;
    this.s.dostave[p.kljuc] = l.filter((d) => d.k !== m.k);
    if (!this.s.dostave[p.kljuc].length) delete this.s.dostave[p.kljuc];
    this.spremi();
  },
  pozovi(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'prima')) return 'ne_smijes';
    if (!this.ima(c)) return 'puno_clanova';
    const x = this.igraci().find((y) => y.player.id === m.za);
    if (!x) return 'nema_ga';
    const z = this.zastoNeUlazi(x.player.kljuc);
    if (z) return z === 'vec_u_coporu' ? 'on_vec_u_coporu' : 'on_tek_izasao';
    const i = `${c.id}:${x.player.kljuc}`;
    if (this.pozivi.has(i)) return 'vec_pozvan';
    this.pozivi.set(i, { cop: c.id, kljuc: x.player.kljuc, do: Date.now() + POZIV_MS });
    this.salji(x, 'poziv', { cop: c.id, od: p.name, ms: POZIV_MS });
  },
  prihvati(client, c, m, p) {
    const i = `${m.cop}:${p.kljuc}`;
    const n = this.copor(m.cop);
    if (!n || !this.pozivi.has(i)) return 'poziv_istekao';
    const z = this.zastoNeUlazi(p.kljuc);
    if (z) return z;
    if (!this.ima(n)) return 'puno_clanova';
    this.dodajClana(n, p.kljuc, p.name, p.dogId);
    this.nakon(n);
  },
  odbij(client, c, m, p) {
    this.pozivi.delete(`${m.cop}:${p.kljuc}`);
  },
  molba(client, c, m, p) {
    const n = this.copor(m.cop);
    if (!n) return 'nema_copora';
    if (n.molbe[p.kljuc]) {
      delete n.molbe[p.kljuc];
    } else {
      const z = this.zastoNeUlazi(p.kljuc);
      if (z) return z;
      if (!n.prima) return 'ne_prima';
      if (!this.ima(n)) return 'puno_clanova';
      if (Object.keys(n.molbe).length >= MOLBI_NAJVISE) return 'puno_molbi';
      n.molbe[p.kljuc] = { n: ++n.nb, ime: p.name, dogId: p.dogId, t: Date.now() };
    }
    this.nakon(n);
    this.saljiMoj(client);
  },
  odgovori(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'prima')) return 'ne_smijes';
    const k = Object.keys(c.molbe).find((x) => c.molbe[x].n === m.n);
    if (!k) return 'nema_ga';
    const o = c.molbe[k];
    if (m.da && !this.ima(c)) return 'puno_clanova';
    delete c.molbe[k];
    if (m.da && !this.zastoNeUlazi(k)) this.dodajClana(c, k, o.ime, o.dogId);
    this.nakon(c);
    for (const x of this.igraci()) if (x.player.kljuc === k) this.saljiMoj(x);
  },
  prima(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'prima')) return 'ne_smijes';
    c.prima = !!m.v;
    if (!c.prima) c.molbe = {};
    this.nakon(c);
  },
  izgled(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'izgled')) return 'ne_smijes';
    const o = { ime: m.ime, znak: m.znak, boja: m.boja };
    if (!valjanIzgled(o, razinaCopora(c.xp))) return 'izgled_ne';
    if (this.svi().some((x) => x !== c && x.ime.join() === o.ime.join())) return 'ime_zauzeto';
    Object.assign(c, o);
    this.nakon(c);
    for (const plot of c.grad) this.saljiGradiliste(plot);
  },
  uloga(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'uloge')) return 'ne_smijes';
    const k = this.poBroju(c, m.n);
    if (!k || k === p.kljuc || !['clan', 'cuvar', 'vodja'].includes(m.u)) return 'nema_ga';
    c.cl[k].u = m.u;
    if (m.u === 'vodja') c.cl[p.kljuc].u = 'cuvar';
    this.nakon(c);
  },
  izbaci(client, c, m, p) {
    const u = ulogaClana(c?.cl[p.kljuc]);
    if (!c || !smije(u, 'izbacuje')) return 'ne_smijes';
    const k = this.poBroju(c, m.n);
    if (!k || k === p.kljuc) return 'nema_ga';
    if (ULOGE[c.cl[k].u].red >= ULOGE[u].red) return 'ne_smijes';
    this.makniClana(c, k);
  },
  izadi(client, c, m, p) {
    if (!c) return 'nisi_u_coporu';
    this.makniClana(c, p.kljuc);
    this.saljiMoj(client);
  },

  // ------------------------------------------------------------ gradilište
  gradilista(client) {
    for (const c of this.svi()) for (const plot of c.grad) this.saljiGradiliste(plot, client);
  },
  novo(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'siri')) return 'ne_smijes';
    if (!Number.isInteger(m.plot) || !PARCELE[m.plot]) return 'nema_mjesta';
    if (c.grad.length >= pravaRazine(c.xp).gradilista) return 'razina_copora';
    const z = this.zauzeta();
    if (z.has(m.plot)) return 'zauzeto_gradiliste';
    // prvo gradilište smije uvijek, a za sljedeća mora ostati mjesta za nove igrače
    if (c.grad.length && PARCELE.length - z.size - 1 < SLOBODNIH_OSTAJE) return 'cuva_se';
    const cijena = cijenaGradilista(c.grad.length);
    if (c.blag < cijena) return 'blagajna';
    c.blag -= cijena;
    this.novoGradiliste(c, m.plot);
    this.nakon(c);
    this.saljiGradiliste(m.plot);
  },
  siri(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'siri')) return 'ne_smijes';
    const R = pravaRazine(c.xp);
    const spaja = m.susjed != null;
    if (spaja ? !R.spaja : !R.siri) return 'razina_copora';
    if (!c.grad.includes(m.plot) || (spaja && !c.grad.includes(m.susjed))) return 'nije_vase';
    const v = spaja ? razmak(m.plot, m.susjed) : null;
    if (spaja && !v) return 'nisu_susjedna';
    const strana = spaja ? v.strana : m.strana;
    if (!STRANE[strana]) return 'nema_mjesta';
    const id = oznakaKomada(m.plot, strana);
    const vec = this.komadi(c);
    if (vec.some((x) => x.id === id || (spaja && x.plot === m.susjed && x.susjed === m.plot))) return 'vec_prosireno';
    const zemlja = zaprekaZemlje(id, spaja ? m.susjed : null);
    if (zemlja) return `zemlja_${zemlja}`;
    const novi = komad(id, spaja ? m.susjed : null);
    if (this.svi().some((x) => this.komadi(x).some((y) => komadiSeSijeku(novi, y)))) return 'zemlja_susjed';
    const cijena = spaja ? CIJENA_SPAJANJA : cijenaSirenja(vec.filter((x) => x.susjed == null).length);
    if (c.blag < cijena) return 'blagajna';
    c.blag -= cijena;
    c.kom.push([id, spaja ? m.susjed : null]);
    this.nakon(c);
    this.saljiGradiliste(m.plot);
  },
  gradi(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    const cl = c?.cl[p.kljuc];
    const u = ulogaClana(cl);
    if (!g || !smije(u, 'gradi')) return 'nije_vase';
    const { rec, plot } = g;
    if (u === 'stene' && (cl.gradio || 0) >= STENE_DIJELOVA) return 'stene_dosta';
    const x = m.d || {};
    if (!dioZaCopor(String(x.id))) return 'dio_ne';
    const d = { id: String(x.id), c: x.c, l: x.l, r: x.r, ...(x.m ? { m: String(x.m) } : {}), ...(DIJELOVI[x.id]?.mini ? { s: x.s } : {}) };
    if (d.id === 'cp_stand' && this.koliko(c, d.id) >= pravaRazine(c.xp).standova) return 'puno_standova';
    if (d.id === 'cp_vatra' && this.koliko(c, d.id)) return 'vec_vatra';
    const z = this.zastoNeDio(rec, g, m.g, d);
    if (z) return z;
    this.slika(rec);
    const now = Date.now();
    const zem = this.zemlja(rec, m.g);
    if (zem.tlo) {
      zapamtiBazu(zem, d.c);
      zem.dijelovi.push(d);
      this.spremiZemlju(rec, m.g, zem);
    }
    const a = [d.id, d.c, d.l, d.r, d.m || '', d.s || 0, ++rec.nq, cl.n, minuta(now)];
    (rec.d[m.g] = rec.d[m.g] || []).push(a);
    this.zapisi(rec, { o: '+', g: m.g, d: [a], n: cl.n, t: now });
    cl.gradio = (cl.gradio || 0) + 1;
    this.doprinos(c, p.kljuc, XP.dio);
    this.spremi();
    this.uDivljini('dio', { plot, g: m.g, d: [a] });
    this.salji(client, 'gradio', { b: String(m.b || '').slice(0, 12), g: m.g, q: a[6] });
  },
  srusi(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    const cl = c?.cl[p.kljuc];
    const u = ulogaClana(cl);
    if (!g || !smije(u, 'gradi')) return 'nije_vase';
    const { rec, plot } = g;
    const l = rec.d[m.g] || [];
    const a = l.find((x) => x[6] === m.q);
    if (!a) return 'nema_dijela';
    if (a[7] !== cl.n && !smije(u, 'rusi_tude')) return 'tude';
    const zem = this.zaOslonac(rec, g, m.g);
    if (stojiNa(zem, zem[0].dijelovi[l.indexOf(a)]).length) return 'nosi';
    this.slika(rec);
    const now = Date.now();
    // slike i natpisi padnu sa zidom na kojem vise
    const ost = l.filter((x) => x !== a);
    const pali = new Set(bezZida(ost.map(uDio)).map((d) => d.q));
    const van = [a, ...ost.filter((x) => pali.has(x[6]))];
    rec.d[m.g] = ost.filter((x) => !pali.has(x[6]));
    const natrag = a[7] === cl.n && now - a[8] * 60000 < POVRAT_MATERIJALA_MS;
    if (natrag) rec.vr = [...rec.vr.slice(-499), a[6]]; // materijal je vraćen, pa se taj dio više ne može „vratiti”
    // visina na kojoj je dio stajao vraća se zajedno s njim
    const b = rec.z?.[m.g]?.baze?.[a[1]];
    if (rec.z?.[m.g]) this.spremiZemlju(rec, m.g, this.zemlja(rec, m.g));
    this.zapisi(rec, { o: '-', g: m.g, d: van, n: cl.n, t: now, ...(b == null ? {} : { b }) });
    this.spremi();
    this.uDivljini('makni', { plot, g: m.g, q: van.map((x) => x[6]) });
    if (natrag) this.salji(client, 'materijal', { d: uDio(a) });
  },

  // ------------------------------------------------------------ zemlja (vođa i čuvari)
  kopaj(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    const zasto = this.zastoNeZemlja(c, g, m, p);
    if (zasto) {
      if (g) this.saljiGradiliste(g.plot, client); // kod igrača je već iskopano: vrati mu pravo stanje
      return zasto;
    }
    const { rec, plot } = g;
    const smjer = m.v > 0 ? 1 : -1;
    // k = kocke; s = vrhovi stupaca (igrač s verzijom prije kopanja sa strane)
    const poKocki = Array.isArray(m.k);
    const popis = (poKocki ? m.k : Array.isArray(m.s) ? m.s : []).slice(0, ZAHVAT_NAJVISE).filter((i) => Number.isInteger(i) && i >= 0 && i < (poKocki ? KOCAKA : STUPACA));
    this.slika(rec);
    const st = this.zemlja(rec, plot);
    const v = [...st.voda];
    // isti stupac može biti u popisu više puta (ide sve dublje)
    const gotovo = (poKocki ? pomakniKocke : pomakniStupce)(st, popis, smjer);
    if (gotovo.length) {
      this.spremiZemlju(rec, plot, st);
      const { n } = c.cl[p.kljuc];
      const now = Date.now();
      let z = rec.pov.at(-1);
      const polje = poKocki ? 'k' : 'd'; // promjene po kocki ili po stupcu
      if (!(z?.o === 't' && z[polje] && z.n === n && now - z.t < POTEZ_MS)) {
        z = { o: 't', g: plot, n, [polje]: {}, v };
        this.zapisi(rec, z);
      }
      for (const i of gotovo) z[polje][i] = (z[polje][i] || 0) + smjer;
      z.p = [...st.voda];
      z.t = now;
      this.spremi();
    }
    this.tloNovo.add(plot); // i kad ništa nije prošlo, igrač dobije pravo stanje
    this.salji(client, 'kopao', { b: m.b });
  },
  voda(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    const zasto = this.zastoNeZemlja(c, g, m, p);
    if (zasto) {
      if (g) this.saljiGradiliste(g.plot, client);
      return zasto;
    }
    const { rec, plot } = g;
    const st = { ...this.zemlja(rec, plot), kanta: !!m.u };
    if (!Number.isInteger(m.c) || m.c < 0 || m.c >= P2 * P2) return 'izvan';
    // netko je upravo već ulio ili pokupio vodu: ništa se ne mijenja
    if (mokroPolje(otvoriTlo(st).mokro, m.c) !== !!m.u && !mozeVodu(st, m.c)) {
      this.slika(rec);
      const v = [...st.voda];
      vodaIzKante(st, m.c);
      this.spremiZemlju(rec, plot, st);
      this.zapisi(rec, { o: 'w', g: plot, n: c.cl[p.kljuc].n, t: Date.now(), v });
      this.spremi();
    }
    this.tloNovo.add(plot);
    this.salji(client, 'kopao', { b: m.b });
  },

  // ------------------------------------------------------------ povijest (vođa i čuvari)
  povijest(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    if (!g || !smije(ulogaClana(c.cl[p.kljuc]), 'povijest')) return 'ne_smijes';
    this.saljiPovijest(client, c, g);
  },
  ponisti(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    if (!g || !smije(ulogaClana(c.cl[p.kljuc]), 'povijest')) return 'ne_smijes';
    const { rec, plot } = g;
    const z = rec.pov.pop();
    if (!z) return 'nema_povijesti';
    if (z.o === '+') {
      const q = new Set(z.d.map((a) => a[6]));
      rec.d[z.g] = (rec.d[z.g] || []).filter((a) => !q.has(a[6]));
      this.spremiZemlju(rec, z.g, this.zemlja(rec, z.g));
    } else if (z.o === 't' || z.o === 'w') {
      const st = this.zemlja(rec, z.g);
      if (z.o === 'w') st.voda = z.v;
      else {
        const h = citajTlo(st.tlo);
        for (const [k, n] of Object.entries(z.k || {})) if (n) postaviKocku(h, ...odKocke(Number(k)), n < 0);
        for (const [i, n] of Object.entries(z.d || {})) h[i] = Math.max(DNO, Math.min(VRH, h[i] - n));
        vratiTlo(st, { tlo: pisiTlo(h), voda: z.v, poslije: String(z.p) });
      }
      this.spremiZemlju(rec, z.g, st);
    } else if (z.o === '-') {
      if (z.b != null && rec.z?.[z.g] && rec.z[z.g].baze[z.d[0][1]] == null) rec.z[z.g].baze[z.d[0][1]] = z.b;
      for (const a of z.d) if (!rec.vr.includes(a[6]) && !this.zastoNeDio(rec, this.mjesto(c, z.g), z.g, uDio(a), true)) (rec.d[z.g] = rec.d[z.g] || []).push(a);
    } else {
      const s = rec.sl.find((x) => x.id === z.s);
      if (s) {
        rec.d = kopija(s.d);
        rec.z = kopija(s.z || {});
      }
    }
    this.spremi();
    this.saljiGradiliste(plot);
    this.saljiPovijest(client, c, g);
  },
  vrati(client, c, m, p) {
    const g = this.mjesto(c, m.g);
    const cl = c?.cl[p.kljuc];
    if (!g || !smije(ulogaClana(cl), 'povijest')) return 'ne_smijes';
    const { rec, plot } = g;
    const s = rec.sl.find((x) => x.id === m.id);
    if (!s) return 'nema_povijesti';
    const d = kopija(s.d);
    const sada = this.slika(rec, true); // i povratak se može poništiti
    const vr = new Set(rec.vr);
    for (const k of Object.keys(d)) d[k] = d[k].filter((a) => !vr.has(a[6]));
    rec.d = d;
    rec.z = kopija(s.z || {});
    for (const k of Object.keys(rec.z)) this.spremiZemlju(rec, Number(k), this.zemlja(rec, k));
    this.zapisi(rec, { o: 'v', s: sada, n: cl.n, t: Date.now() });
    this.spremi();
    this.saljiGradiliste(plot);
    this.saljiPovijest(client, c, g);
  },

  // ------------------------------------------------------------ štand i okupljanje
  izlog(client, c, m) {
    const x = this.copor(m.cop);
    if (!x) return 'nema_copora';
    this.salji(client, 'izlog', { cop: x.id, l: this.izlog(x) });
  },
  povuci(client, c, m, p) {
    const o = c?.stand.find((x) => x.id === m.id);
    if (!o) return 'prodano';
    if (o.vl !== p.kljuc) return 'ne_smijes';
    this.vratiIzlog(c, (x) => x === o);
    this.spremi();
  },
  okupi(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'okuplja')) return 'ne_smijes';
    if (this.okup.has(c.id)) return 'vec_okupljanje';
    for (const plot of c.grad) {
      for (const [g, l] of Object.entries(this.rec(plot)?.d || {})) {
        const v = l.find((a) => a[0] === 'cp_vatra');
        if (!v) continue;
        const k = izKomada(Number(g)) ? this.komadi(c).find((x) => x.id === Number(g)) : PARCELE[plot];
        const o = { x: k.x0 + (v[1] % 16) * 2 + 1, z: k.z0 + Math.floor(v[1] / 16) * 2 + 1, y: v[2] * KAT, n: 0, s: 0, do: Date.now() + OKUP.vrijedi };
        this.okup.set(c.id, o);
        this.svima('okup', { ...this.opisOkupa(c.id, o), novo: 1, od: p.name });
        return undefined;
      }
    }
    return 'nema_vatre';
  },
};

Copori.prototype.saljiPovijest = function saljiPovijest(client, c, { rec, plot }) {
  this.salji(client, 'povijest', {
    plot,
    ima: rec.pov.length,
    l: rec.pov.slice(-12).reverse().map((z) => ({ o: z.o, id: z.d?.[0]?.[0] || '', ime: c.ljudi[z.n] || '', t: z.t })),
    sl: [...rec.sl].reverse().map((s) => ({ id: s.id, t: s.t, n: s.n })),
  });
};

// ---------------------------------------------------------------- radnje u kojima je igrač već nešto dao
const KLJUCNE = new Map(Object.entries({
  osnuj(client, c, m, p) {
    const z = this.zastoNeUlazi(p.kljuc);
    if (z) return z;
    if (this.svi().length >= NAJVISE_COPORA) return 'puno_copora';
    if ((p.lv || 1) < OSNUJ.razina) return 'mala_razina';
    if (m.n !== OSNUJ.kosti) return 'cijena_ne';
    const o = { ime: m.ime, znak: m.znak, boja: m.boja };
    if (!valjanIzgled(o)) return 'izgled_ne';
    if (this.svi().some((x) => x.ime.join() === o.ime.join())) return 'ime_zauzeto';
    const n = { id: rnd(8), ...o, od: Date.now(), xp: 0, blag: 0, nb: 0, prima: true, cl: {}, ljudi: {}, molbe: {}, grad: [], kom: [], stand: [] };
    this.s.copori[n.id] = n;
    this.dodajClana(n, p.kljuc, p.name, p.dogId, 'vodja');
    this.nakon(n);
    return null;
  },
  daj(client, c, m, p) {
    if (!c) return 'nisi_u_coporu';
    if (!Number.isInteger(m.n) || m.n < 1 || m.n > 1000000) return 'cijena_ne';
    c.blag += m.n;
    this.doprinos(c, p.kljuc, Math.floor(m.n / XP.kostiZaBod));
    this.nakon(c);
    return null;
  },
  izlozi(client, c, m, p) {
    if (!c || !smije(ulogaClana(c.cl[p.kljuc]), 'prodaje')) return 'ne_smijes';
    const stand = this.koliko(c, 'cp_stand');
    if (!stand) return 'nema_standa';
    if (c.stand.filter((o) => o.vl === p.kljuc).length >= IZLOZENO_PO_CLANU) return 'puno_izlozeno';
    if (c.stand.length >= stand * IZLOZENO_PO_STANDU) return 'pun_stand';
    const s = cistiStavku(m.s);
    if (!s || !Object.hasOwn(PONUDE, m.p)) return 'ne_prodaje_se';
    const cijena = cijenaStavke(s, m.p);
    if (!cijena) return 'ne_prodaje_se';
    c.stand.push({ id: rnd(8), vl: p.kljuc, s, p: m.p, c: cijena, t: Date.now() });
    this.nakon(c);
    this.objaviIzlog(c);
    return null;
  },
  kupi(client, c, m, p) {
    const x = this.copor(m.cop);
    const o = x?.stand.find((y) => y.id === m.id);
    if (!o) return 'prodano';
    if (o.vl === p.kljuc) return 'tvoje';
    if (m.n !== o.c) return 'cijena_ne';
    x.stand = x.stand.filter((y) => y !== o);
    const d = podijeli(o.c);
    x.blag += d.blagajna;
    this.dostavi(o.vl, [{ k: 'kosti', id: 'kosti', n: d.prodavac }], 'prodano', { s: o.s, kupac: p.name });
    this.doprinos(x, o.vl, XP.prodaja);
    this.nakon(x);
    this.objaviIzlog(x);
    return { l: [o.s] };
  },
}));
