// Razmjena među igračima, strana servera (dio jezgre hostcore.js).
//
// Tok: poziv → obje strane slažu ponudu → obje se slože s istom inačicom (rev) → server od obje traži
// da predaju stvari ('uzmi') → svaka ih makne iz torbe, spremi napredak i javi 'uzeto' → tek kad su
// obje predale, svaka dobije tuđe ('gotovo'). Ako bilo koja ne preda, obje dobiju svoje natrag ('vrati').
// Ishod se pamti pod tajnim ključem strane, pa igrač kojem je u tom trenu pukla veza kasnije sazna
// kako je završilo i ništa se ne izgubi ni ne udvostruči.
import { cistiPonudu, POZIV_MS, PREDAJA_MS, ISHOD_MS } from './razmjena-podaci.js';

const rnd = () => globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const PONOVNO_MS = 15000; // nakon odbijanja isti igrač ne može odmah opet zvati

export class RazmjenaHost {
  constructor(host) {
    this.host = host;
    this.hid = rnd(); // igra po ovome zna je li ovo isti server na kojem je razmjena počela
    this.pozivi = new Map(); // od → { od, za, do }
    this.odbio = new Map(); // `${od}>${za}` → do kada ne smije zvati
    this.map = new Map(); // id → razmjena
    this.ishodi = new Map(); // ključ strane → { a, l, ime, t }
  }

  klijent(pid) {
    for (const c of this.host.clients) if (!c.closed && c.player?.id === pid && !c.player.away) return c;
    return null;
  }

  salji(pid, msg) {
    const c = this.klijent(pid);
    if (c) this.host.send(c, { t: 'razmjena', ...msg });
  }

  razmjenaOd(pid) {
    for (const r of this.map.values()) if (r.strane.some((s) => s.pid === pid)) return r;
    return null;
  }

  receive(client, msg) {
    const p = client.player;
    if (!p) return;
    const r = this.razmjenaOd(p.id);
    const ova = r && r.id === msg.id ? r : null;
    switch (msg.a) {
      case 'pozovi':
        return this.pozovi(p, String(msg.za || ''));
      case 'opozovi':
        return this.opozovi(p.id);
      case 'prihvati':
        return this.prihvati(p, String(msg.od || ''));
      case 'odbij':
        return this.odbij(p, String(msg.od || ''), msg.stalno === true);
      case 'ponuda': {
        if (ova?.faza !== 'ponuda') return;
        const l = cistiPonudu(msg.l);
        if (!l) return this.stanje(ova, p.id);
        ova.strane.find((s) => s.pid === p.id).l = l;
        ova.rev += 1;
        for (const s of ova.strane) s.ok = false; // promijenjena ponuda: obje strane moraju ponovno pristati
        return this.stanje(ova);
      }
      case 'slazem': {
        if (ova?.faza !== 'ponuda') return;
        const s = ova.strane.find((x) => x.pid === p.id);
        // pristanak vrijedi samo za ponudu koju je igrač stvarno vidio
        s.ok = !!msg.da && msg.rev === ova.rev && ova.strane.some((x) => x.l.length);
        if (ova.strane.every((x) => x.ok)) return this.predaja(ova);
        return this.stanje(ova);
      }
      case 'uzeto': {
        if (ova?.faza !== 'predaja') return;
        const s = ova.strane.find((x) => x.pid === p.id);
        if (msg.k !== s.k) return;
        if (!msg.ok) return this.vrati(ova, `${p.name} više nema nešto iz ponude ili napredak nije spremljen.`);
        s.predao = true;
        if (ova.strane.every((x) => x.predao)) this.gotovo(ova);
        return;
      }
      case 'prekini':
        if (ova?.faza === 'ponuda') this.kraj(ova, `${p.name} je prekinuo/la razmjenu.`, p.id);
        return;
      case 'ishod': {
        // igrač se vratio s nedovršenom razmjenom: kako je završila?
        const k = String(msg.k || '');
        const i = this.ishodi.get(k);
        const traje = [...this.map.values()].some((x) => x.strane.some((s) => s.k === k));
        this.host.send(client, { t: 'razmjena', a: 'ishod', k, hid: this.hid, ishod: i?.a || (traje ? 'traje' : 'nepoznato'), ...(i ? { l: i.l, ime: i.ime } : {}) });
        return;
      }
      default:
    }
  }

  nemoze(p, text) {
    this.salji(p.id, { a: 'nemoze', text });
  }

  pozovi(p, za) {
    const now = Date.now();
    const c = this.klijent(za);
    if (!c || za === p.id) return this.nemoze(p, 'Taj igrač trenutno nije u igri.');
    if (this.razmjenaOd(p.id)) return this.nemoze(p, 'Već si u razmjeni.');
    // pozvali su jedno drugo: to je dogovor
    if (this.pozivi.get(za)?.za === p.id) return this.prihvati(p, za);
    if (this.razmjenaOd(za)) return this.nemoze(p, `${c.player.name} je već u drugoj razmjeni.`);
    if ((this.odbio.get(`${p.id}>${za}`) || 0) > now) return this.nemoze(p, `${c.player.name} sada ne želi razmjenu. Pokušaj malo kasnije.`);
    this.opozovi(p.id);
    this.pozivi.set(p.id, { od: p.id, za, do: now + POZIV_MS });
    this.salji(za, { a: 'poziv', od: p.id, ime: p.name, ms: POZIV_MS });
    this.salji(p.id, { a: 'pozvan', za, ime: c.player.name, ms: POZIV_MS });
  }

  opozovi(pid) {
    const z = this.pozivi.get(pid);
    if (!z) return;
    this.pozivi.delete(pid);
    this.salji(z.za, { a: 'poziv_kraj', od: pid });
  }

  odbij(p, od, stalno) {
    if (this.pozivi.get(od)?.za !== p.id) return;
    this.pozivi.delete(od);
    this.odbio.set(`${od}>${p.id}`, Date.now() + PONOVNO_MS);
    this.salji(od, { a: 'odbijeno', ime: p.name, stalno });
  }

  prihvati(p, od) {
    if (this.pozivi.get(od)?.za !== p.id) return this.nemoze(p, 'Poziv više ne vrijedi.');
    this.pozivi.delete(od);
    const c = this.klijent(od);
    if (!c || this.razmjenaOd(od) || this.razmjenaOd(p.id)) return this.nemoze(p, 'Razmjena se više ne može otvoriti.');
    this.opozovi(p.id);
    const strana = (x) => ({ pid: x.id, ime: x.name, l: [], ok: false, predao: false, k: rnd() });
    const r = { id: rnd(), rev: 1, faza: 'ponuda', strane: [strana(c.player), strana(p)], do: 0 };
    this.map.set(r.id, r);
    this.stanje(r);
  }

  // svakoj strani njezin pogled na razmjenu
  stanje(r, samo = null) {
    for (const s of r.strane) {
      if (samo && s.pid !== samo) continue;
      const o = r.strane.find((x) => x !== s);
      this.salji(s.pid, { a: 'stanje', id: r.id, rev: r.rev, faza: r.faza, ja: { l: s.l, ok: s.ok }, on: { id: o.pid, ime: o.ime, l: o.l, ok: o.ok } });
    }
  }

  predaja(r) {
    r.faza = 'predaja';
    r.do = Date.now() + PREDAJA_MS;
    this.stanje(r);
    for (const s of r.strane) this.salji(s.pid, { a: 'uzmi', id: r.id, k: s.k, hid: this.hid, l: s.l, ime: r.strane.find((x) => x !== s).ime });
  }

  zapamti(r, a, sto) {
    const t = Date.now();
    this.map.delete(r.id);
    for (const s of r.strane) {
      const o = r.strane.find((x) => x !== s);
      const ishod = { a, l: sto(s, o), ime: o.ime, t };
      this.ishodi.set(s.k, ishod);
      this.salji(s.pid, { a: 'ishod', k: s.k, hid: this.hid, ishod: a, l: ishod.l, ime: o.ime });
    }
  }

  gotovo(r) {
    this.zapamti(r, 'gotovo', (s, o) => o.l);
    this.host.log?.(`[razmjena] ${r.strane.map((s) => `${s.ime}: ${s.l.map((x) => `${x.id}×${x.n}`).join(', ') || 'ništa'}`).join(' ↔ ')}`);
  }

  vrati(r, text) {
    this.zapamti(r, 'vraceno', () => []);
    for (const s of r.strane) this.salji(s.pid, { a: 'kraj', id: r.id, text: `${text} Svatko je dobio svoje natrag.` });
  }

  kraj(r, text, osim = null) {
    this.map.delete(r.id);
    for (const s of r.strane) this.salji(s.pid, { a: 'kraj', id: r.id, text: s.pid === osim ? '' : text });
  }

  // igraču je pukla veza ili je izašao
  otisao(pid, ime) {
    this.opozovi(pid);
    for (const z of [...this.pozivi.values()]) {
      if (z.za !== pid) continue;
      this.pozivi.delete(z.od);
      this.salji(z.od, { a: 'odbijeno', ime, otisao: true });
    }
    const r = this.razmjenaOd(pid);
    // predaja koja traje završava se i bez njega (ishod sazna kad se vrati)
    if (r?.faza === 'ponuda') this.kraj(r, `${ime} više nije u igri.`);
  }

  tik(now = Date.now()) {
    for (const z of [...this.pozivi.values()]) {
      if (z.do > now) continue;
      this.opozovi(z.od);
      this.salji(z.od, { a: 'odbijeno', istek: true, ime: this.klijent(z.za)?.player.name || 'Igrač' });
    }
    for (const r of [...this.map.values()]) if (r.faza === 'predaja' && r.do < now) this.vrati(r, 'Razmjena nije uspjela na vrijeme.');
    if (now - (this.cistio || 0) < 60000) return;
    this.cistio = now;
    for (const [k, i] of this.ishodi) if (now - i.t > ISHOD_MS) this.ishodi.delete(k);
    for (const [k, t] of this.odbio) if (t < now) this.odbio.delete(k);
  }
}
