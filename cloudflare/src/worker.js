// Brodske šape — Cloudflare Worker (besplatni plan).
//  • poslužuje igru iz ../public (statične datoteke, besplatno i bez ograničenja prometa)
//  • /signal/KOD      sobe za spajanje igrača (WebRTC signaling, Durable Object "Soba")
//  • /api/ice          STUN/TURN poslužitelji za WebRTC
//  • /api/zajednica/*  dobrovoljna prijava na novosti + napredak igrača (D1)
//  • /potvrda, /odjava potvrda maila i odjava (brisanje podataka)
//  • /api/admin/igraci.csv  popis potvrđenih igrača za autora igre
//  • /api/prijedlozi  bug, ideja ili prijedlog iz igre → D1 + GitHub issue (tajna GITHUB_TOKEN)
//    slika ekrana (samo kad je igrač označi) → D1; na GitHub ide poveznica koju otvara autor
//  • /api/greske      greške koje je igra dobila kod igrača → D1; popis za autora: /greske.html
//  • /api/sklonista/*  stvarna skloništa i njihovi psi u Dolini skloništa (sklonista.js)
//  • /api/podrska*    „Podrži igru”: ukrasi kupljeni na Ko-fiju, isključeno bez KOFI_TOKEN (podrska.js)
//  • /api/racun/*     korisnički računi igrača: prijava i napredak svakog psa na računu (D1)
import { DurableObject } from 'cloudflare:workers';
import { imeUredu, ZABRANA_IME } from '../../public/js/filter.js';
import { AI_UPIT, cistiMojPas, izgledIzAplikacije, procitajAi, spojiAi } from '../../public/js/mojpas.js';
import { jeKljucDevelopera } from '../../public/js/dev-provjera.js';
import { SLIKA_PRIJAVE_MAX, cistiSliku } from '../../public/js/sklonista-podaci.js';
import { naslovGreske, opisGreske, potpis, procitajGresku } from './greske.js';
import { cistiPodrsku, podrska, podrskaBezRacuna } from './podrska.js';
import { ocistiServere, redServera, samoRelej, serveri, ugasiServer, upisiServer, verzijaZa, UPIS_RAZMAK } from './serveri.js';
import { zahvale } from './zahvale.js';
import { cistiZapise, ostaviBezRacuna, osvjeziSklonista, sklonista } from './sklonista.js';
import { usporedi } from '../../public/js/verzija.js';
import { prijenosMoguc, stanjeNapretka, tablicaGranica, unutarGranice, zapisiPocetak } from './granice.js';
import { RAZLOZI, STROP, dan as danOd, nagrada as nagradaAktivnosti, niz as nizDana, noviNizovi, procitaj as procitajAktivnost, stanjeDana, upisi as upisiAktivnost } from './knjiga.js';
import { engleskiMail, jezikZahtjeva, stranicaNaEngleskom } from './jezik.js';

const VERZIJA = '1.88.1';
// Domaćin sa starijom igrom ne može otvoriti sobu. Licenca domaćinu daje 14 dana za nadogradnju, pa se
// ovdje upisuje verzija koja je vani barem toliko. Prije 1.85.0 igra nije slala svoju verziju.
const NAJMANJI_SERVER = '1.84.6';
const BEZ_VERZIJE = '1.84.6';
// host.mjs se ne nadograđuje sam: kad ovdje broj naraste, domaćinu javi da ga skine ponovno.
const KONZOLA = 2;
// Datum zadnje promjene LICENSE.md: host.mjs je domaćinu javi kad se promijeni.
const LICENCA = '2026-12-25';
const PRISTANAK_VERZIJA = '2026-12-18';
const DOG_IDS = ['roxy', 'mo', 'koda', 'rexe', 'balto', 'moj'];
const KOD_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const DAN = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------- pomoćno
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-max-age': '600',
};

function json(obj, status = 200, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS, ...extra },
  });
}

function html(body, status = 200) {
  const page = `<!doctype html><html lang="hr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Brodske šape</title><link rel="icon" href="/favicon.svg">
<style>body{font-family:system-ui,sans-serif;background:#16324a;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0}
.k{background:#fff;color:#1c2b36;max-width:520px;margin:20px;padding:28px;border-radius:18px;box-shadow:0 10px 40px #0005}
h1{margin-top:0;font-size:24px}a{color:#1d6fb8}button{font:inherit;padding:10px 18px;border-radius:10px;border:0;background:#c94f2e;color:#fff;cursor:pointer}</style>
</head><body><div class="k">${body}</div></body></html>`;
  return new Response(page, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const enc = new TextEncoder();
function b64url(buf) {
  let s = '';
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function sha256(s) {
  return b64url(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}
async function hmac(key, s) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', k, enc.encode(s)));
}
function sameStr(a, b) {
  a = String(a);
  b = String(b);
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function baseUrl(req, env) {
  return (env.JAVNI_URL || new URL(req.url).origin).replace(/\/$/, '');
}

async function readJson(req, limit = 8192) {
  const txt = await req.text();
  if (txt.length > limit) throw new Error('prevelik zahtjev');
  return txt ? JSON.parse(txt) : {};
}

// alati koje dijele moduli (sklonista.js, podrska.js); funkcije su niže u datoteci
const POMOC = { json, html, esc, hmac, sameStr, randomToken, baseUrl, readJson, ograniceno, ipKljuc, racunIzTokena, posaljiMail, mailOkvir, DOG_IDS };

// ---------------------------------------------------------------- Worker
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
    const jezik = jezikZahtjeva(req, url);
    if (jezik) env = { ...env, JEZIK: jezik, JAVNI_URL: baseUrl(req, env) };
    const stranica = (r) => (jezik === 'en' ? stranicaNaEngleskom(r, baseUrl(req, env)) : r);
    try {
      if (req.method === 'OPTIONS' && p.startsWith('/api/')) return new Response(null, { status: 204, headers: CORS });

      // --- sobe (WebRTC signaling)
      const sig = p.match(/^\/signal\/([A-Za-z0-9]{6})$/);
      if (sig) {
        const kod = sig[1].toUpperCase();
        if (!KOD_RE.test(kod)) return new Response('Neispravan kod sobe.', { status: 400 });
        if (req.headers.get('upgrade') !== 'websocket') return new Response('Treba WebSocket.', { status: 426 });
        return env.SOBE.get(env.SOBE.idFromName(kod)).fetch(req);
      }
      const soba = p.match(/^\/api\/soba\/([A-Za-z0-9]{6})$/);
      if (soba && req.method === 'GET') {
        const kod = soba[1].toUpperCase();
        if (!KOD_RE.test(kod)) return json({ error: 'Neispravan kod sobe.' }, 400);
        const r = await env.SOBE.get(env.SOBE.idFromName(kod)).fetch('https://soba/info');
        return json(await r.json());
      }

      if (p === '/api/status' && req.method === 'GET') {
        return json({
          ok: true,
          game: 'brodske-sape',
          mode: 'cloud',
          version: verzijaZa(req, url, VERZIJA),
          sada: Date.now(), // da doček svima počne u istom trenutku (tocan-sat.js)
          konzola: KONZOLA,
          licenca: LICENCA,
          zajednica: !!(env.DB && env.TAJNA),
          prijedlozi: !!env.DB,
          github: !!env.GITHUB_TOKEN,
          most: !!env.DB,
          racuni: !!(env.DB && env.TAJNA),
          mojPasAi: !!(env.AI && env.DB && env.TAJNA),
          googleClientId: env.GOOGLE_CLIENT_ID || '',
        });
      }
      if ((p === '/api/serveri' && req.method === 'GET') || p === '/api/admin/serveri') return await serveri(req, env, url, POMOC, KOD_RE);
      if (p === '/api/ice' && req.method === 'GET') return json({ iceServers: await iceServers(env) });

      if (p.startsWith('/api/zahvale') || p === '/api/admin/zahvale') return await zahvale(req, env, url, POMOC, () => bezKljuca(req, env));
      if (p.startsWith('/api/zajednica')) return await zajednica(req, env, url);
      if (p === '/potvrda') return stranica(await potvrda(req, env, url));
      if (p === '/odjava') return stranica(await odjava(req, env, url));
      if (p === '/api/admin/igraci.csv') return await adminCsv(req, env, url);
      if (p === '/api/prijedlozi' && req.method === 'POST') return await noviPrijedlog(req, env, ctx);
      if (p === '/api/greske' && req.method === 'POST') return await primiGreske(req, env);
      if (p === '/api/admin/greske') return await adminGreske(req, env);
      if (p === '/api/admin/slike' || p.startsWith('/api/admin/slike/')) return await adminSlike(req, env, p.slice(17));
      if (p === '/api/admin/prijedlozi.json') return await adminPrijedlozi(req, env, url);
      if (p.startsWith('/api/sklonista') || p === '/api/admin/sklonista' || p === '/api/admin/partneri') return stranica(await sklonista(req, env, url, ctx, POMOC));
      if (p.startsWith('/api/podrska') || p.startsWith('/api/racun/podrska') || p === '/api/admin/podrska') return await podrska(req, env, url, POMOC);
      if (p.startsWith('/api/racun')) return p === '/api/racun/provjeri' || naSluzbenojAdresi(req, env, url) ? await racun(req, env, url, ctx) : json({ error: `Prijava na račun radi samo na ${new URL(baseUrl(req, env)).host}. Ovaj server igraj bez računa.` }, 403);
      if (p === '/nova-lozinka') return stranica(await novaLozinkaStranica(req, env, url));
      if (p === '/makni-mail') return stranica(await makniMail(req, env, url));
      if (p === '/bez-tjednog') return stranica(await bezTjednog(req, env, url));
      if (p === '/zajednica-potvrda') return stranica(await zajednicaPotvrda(req, env, url));
      if (p === '/zajednica-odjava') return stranica(await zajednicaOdjava(req, env, url));
      if (p === '/api/admin/racun/lozinka' && req.method === 'POST') return await adminLozinka(req, env);
      if (p.startsWith('/api/most/') || p === '/api/link' || p === '/api/reward' || p === '/api/xp' || p === '/api/aktivnosti' || p === '/api/knjiga' || p.startsWith('/api/progress/')) return await most(req, env, url);
      if (p.startsWith('/api/')) return json({ error: 'Nepoznata API putanja.' }, 404);

      return env.ASSETS.fetch(req);
    } catch (err) {
      console.error(err);
      ctx?.waitUntil?.(greskaServera(env, req.method + ' ' + p, err));
      return json({ error: 'Greška na serveru.' }, 500);
    }
  },

  // svaki dan: obriši nepotvrđene prijave starije od 7 dana
  async scheduled(event, env) {
    if (!env.DB) return;
    if (event.cron === '*/20 * * * *') return void (await osvjeziSklonista(env, POMOC));
    await tjedniMailovi(env).catch((e) => console.error('tjedno', e));
    await env.DB.prepare('DELETE FROM igraci WHERE potvrdjeno = 0 AND kreirano < ?').bind(Date.now() - 7 * DAN).run();
    await proslijediCekajuce(env, 20).catch((e) => console.error('prijedlozi', e));
    await env.DB.prepare('DELETE FROM greske WHERE zadnji < ?').bind(Date.now() - 90 * DAN).run().catch((e) => console.error('greske', e));
    await env.DB.prepare('DELETE FROM prijave_slike WHERE kreirano < ? OR prijedlog NOT IN (SELECT prijedlog FROM prijave_slike ORDER BY kreirano DESC LIMIT ?)').bind(Date.now() - SLIKE_DANA * DAN, SLIKE_NAJVISE).run().catch((e) => console.error('slike', e));
    // most za Šapa po šapa: istekli kodovi, stara ograničenja, napuštene veze bez aplikacije
    await env.DB.batch([
      env.DB.prepare('DELETE FROM most_kodovi WHERE istice < ?').bind(Date.now()),
      env.DB.prepare('DELETE FROM ogranicenja WHERE kreirano < ?').bind(Date.now() - DAN),
      // knjiga bodova: zapisi obrisanih veza i stariji od godinu dana
      env.DB.prepare('DELETE FROM most_knjiga WHERE veza NOT IN (SELECT id FROM most_veze) OR kreirano < ?').bind(Date.now() - 365 * DAN),
      env.DB.prepare('DELETE FROM most_veze WHERE kreirano < ? AND (azurirano IS NULL OR azurirano < ?) AND id NOT IN (SELECT veza FROM most_tokeni) AND id NOT IN (SELECT most_veza FROM racun_psi WHERE most_veza IS NOT NULL)').bind(Date.now() - 30 * DAN, Date.now() - 30 * DAN),
      // prijave na računu koje se pola godine nisu koristile
      env.DB.prepare('DELETE FROM racun_sesije WHERE koristeno < ?').bind(Date.now() - 180 * DAN),
    ]).catch((e) => console.error('most', e));
    await cistiZapise(env).catch((e) => console.error('sklonista', e));
    await ocistiServere(env).catch((e) => console.error('serveri', e));
    await cistiPodrsku(env).catch((e) => console.error('podrska', e));
  },
};

// ---------------------------------------------------------------- ICE (STUN/TURN)
let iceCache = null;
async function iceServers(env) {
  const stun = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return stun;
  if (iceCache && iceCache.until > Date.now()) return iceCache.list;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/generate-ice-servers`, {
      method: 'POST',
      headers: { authorization: `Bearer ${env.TURN_KEY_API_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ttl: 6 * 60 * 60 }),
    });
    if (!r.ok) return stun;
    const data = await r.json();
    iceCache = { list: data.iceServers, until: Date.now() + 60 * 60 * 1000 };
    return data.iceServers;
  } catch {
    return stun;
  }
}

// ---------------------------------------------------------------- Soba (Durable Object)
// Host (igrač koji je pokrenuo server u pregledniku) i gosti se ovdje samo upoznaju.
// Kad se WebRTC veza uspostavi, igra ide izravno između preglednika.
export class Soba extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // ping/pong bez buđenja objekta (ne troši besplatnu kvotu)
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  // Najnovija živa veza domaćina. Stara, kojoj je mreža nestala, zna još neko vrijeme stajati na popisu.
  hostSocket(osim = null) {
    let naj = null;
    let kad = -1;
    for (const ws of this.ctx.getWebSockets('host')) {
      const t = ws.deserializeAttachment()?.t || 0;
      if (ws === osim || ws.readyState !== 1 || t < kad) continue;
      naj = ws;
      kad = t;
    }
    return naj;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/info') {
      return Response.json({ online: !!this.hostSocket(), gosti: this.ctx.getWebSockets('gost').length });
    }
    // autor igre blokira ili opet pušta sobu (serveri.js); izvana se ovamo ne može doći
    if (url.pathname === '/blokada') return this.blokada(await req.json());
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const uloga = url.searchParams.get('uloga');

    if (uloga === 'host') {
      const kljuc = url.searchParams.get('kljuc') || '';
      if (kljuc.length < 16 || kljuc.length > 128) return this.odbij(server, client, 'Neispravan ključ sobe.');
      if (usporedi(url.searchParams.get('v') || BEZ_VERZIJE, NAJMANJI_SERVER) < 0) return this.odbij(server, client, 'Ovaj server ima prestaru verziju igre. Osvježi stranicu ili ponovno pokreni server, pa će se nadograditi.');
      if (await this.ctx.storage.get('blokirano')) return this.odbij(server, client, 'Autor igre je blokirao ovaj server jer krši licencu igre.');
      const hash = await sha256(kljuc);
      const vlasnik = await this.ctx.storage.get('vlasnik');
      // Soba pripada svijetu koji ju je prvi otvorio. Nakon 60 dana neaktivnosti kod se oslobađa.
      if (vlasnik && vlasnik.hash !== hash && Date.now() - vlasnik.seen < 60 * DAN) {
        return this.odbij(server, client, 'Taj kod sobe već koristi drugi svijet.');
      }
      await this.ctx.storage.put('vlasnik', { hash, seen: Date.now() });
      // isti svijet otvoren ponovno (npr. nova kartica): stari host se zatvara
      for (const old of this.ctx.getWebSockets('host')) {
        try {
          old.send(JSON.stringify({ t: 'zamijenjen' }));
          old.close(4001, 'zamijenjen');
        } catch {
          /* već zatvoren */
        }
      }
      const kod = url.pathname.slice(-6).toUpperCase();
      const red = await redServera(this.env, kod);
      const stalno = !!(red?.stalno && !red.skriven);
      // server je bio na popisu, a sada se možda otvara kao privatan: opet se upiše čim domaćin to javi
      if (red?.online) await ugasiServer(this.env, kod);
      this.ctx.acceptWebSocket(server, ['host']);
      server.serializeAttachment({ uloga: 'host', t: Date.now(), kod, javno: stalno, ip: await ipKljuc(req, this.env, 'server') });
      server.send(JSON.stringify({ t: 'spreman', gosti: this.ctx.getWebSockets('gost').length, ...(stalno ? { stalno: true } : {}) }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (uloga === 'gost') {
      const host = this.hostSocket();
      if (!host) return this.odbij(server, client, 'Server s tim kodom trenutno nije upaljen. Zamoli prijatelja da ga pokrene.', 'nema_hosta');
      if (this.ctx.getWebSockets('gost').length >= 12) return this.odbij(server, client, 'Previše igrača se upravo spaja. Pokušaj za minutu.');
      const id = randomToken(6);
      this.ctx.acceptWebSocket(server, ['gost', 'g:' + id]);
      const relej = !!host.deserializeAttachment()?.javno;
      server.serializeAttachment({ uloga: 'gost', id, relej });
      server.send(JSON.stringify({ t: 'dobrodosao', id, relej }));
      host.send(JSON.stringify({ t: 'gost', id, relej }));
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Nepoznata uloga.', { status: 400 });
  }

  async blokada({ blokirano }) {
    if (!blokirano) await this.ctx.storage.delete('blokirano');
    else {
      await this.ctx.storage.put('blokirano', Date.now());
      for (const ws of this.ctx.getWebSockets('host')) {
        ws.send(JSON.stringify({ t: 'greska', razlog: 'Autor igre je blokirao ovaj server jer krši licencu igre.' }));
        ws.close(4003, 'blokiran');
      }
    }
    return Response.json({ ok: true, blokirano: !!blokirano });
  }

  odbij(server, client, razlog, t = 'greska') {
    server.accept();
    server.send(JSON.stringify({ t, razlog }));
    server.close(4003, 'odbijen');
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, data) {
    if (typeof data !== 'string' || data.length > 16384) return;
    let msg;
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }
    const att = ws.deserializeAttachment() || {};
    if (msg.t === 'javno' && att.uloga === 'host') return this.javno(ws, att, msg);
    if (msg.t !== 'signal' || !msg.data) return;
    if (att.uloga === 'host') {
      const to = String(msg.to || '');
      const target = this.ctx.getWebSockets('g:' + to)[0];
      const data = target?.deserializeAttachment()?.relej ? samoRelej(msg.data) : msg.data;
      if (data) target?.send(JSON.stringify({ t: 'signal', data }));
    } else if (att.uloga === 'gost') {
      const data = att.relej ? samoRelej(msg.data) : msg.data;
      if (data) this.hostSocket()?.send(JSON.stringify({ t: 'signal', from: att.id, data }));
    }
  }

  // domaćin mijenja je li server na popisu javnih servera i javlja koliko ima igrača
  async javno(ws, att, msg) {
    if (!att.kod || ws !== this.hostSocket()) return;
    if (!msg.javno) {
      if (att.javno) await ugasiServer(this.env, att.kod);
      ws.serializeAttachment({ ...att, javno: false });
      return;
    }
    const sada = Date.now();
    if (sada - (att.upis || 0) < UPIS_RAZMAK) return ws.send(JSON.stringify({ t: 'javno_kasnije' }));
    // od ovog trenutka novi igrači idu preko releja, i prije nego što se server pojavi na popisu
    ws.serializeAttachment({ ...att, javno: true, upis: sada });
    const r = await upisiServer(this.env, att.kod, msg, att.ip, !att.javno, sada);
    if (!r.ok) ws.serializeAttachment({ ...att, javno: false, upis: sada });
    ws.send(JSON.stringify(r.ok ? { t: 'javno_ok', ime: r.ime } : { t: 'javno_ne', razlog: r.razlog }));
  }

  async webSocketClose(ws, code, reason) {
    const att = ws.deserializeAttachment() || {};
    try {
      ws.close(code === 1005 ? 1000 : code, reason);
    } catch {
      /* već zatvoren */
    }
    if (att.uloga === 'host') {
      await this.ctx.storage.put('vlasnik', { ...(await this.ctx.storage.get('vlasnik')), seen: Date.now() });
      if (att.javno && !this.hostSocket(ws)) await ugasiServer(this.env, att.kod);
      if (!this.hostSocket(ws)) for (const g of this.ctx.getWebSockets('gost')) g.send(JSON.stringify({ t: 'host_otisao' }));
    } else if (att.uloga === 'gost') {
      this.hostSocket()?.send(JSON.stringify({ t: 'gost_otisao', id: att.id }));
    }
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws, 1011, 'greška');
  }
}

// ---------------------------------------------------------------- zajednica (D1)
function zajednicaSpremna(env) {
  return !!(env.DB && env.TAJNA);
}

async function vlasnikTokena(req, env) {
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+([A-Za-z0-9_-]{20,128})$/);
  if (!m) return null;
  return env.DB.prepare('SELECT * FROM igraci WHERE token_hash = ?').bind(await sha256(m[1])).first();
}

function javniRed(r) {
  return {
    email: r.email,
    ime: r.ime,
    pas: r.pas,
    odrasla: !!r.odrasla,
    potvrdjeno: !!r.potvrdjeno,
    prijavljeno: r.kreirano,
    potvrdjenoU: r.potvrdjeno_u,
    napredak: r.napredak_u ? { razina: r.razina, razinaIme: r.razina_ime, xp: r.xp, kosti: r.kosti, questovi: r.questovi, postignuca: r.postignuca, regije: r.regije, stvarniKm: r.stvarni_km, zadnje: r.napredak_u } : null,
  };
}

const EMAIL_RE = /^[^\s@<>"',;]{1,64}@[^\s@<>"',;]{1,190}\.[a-z]{2,24}$/i;

async function zajednica(req, env, url) {
  if (!zajednicaSpremna(env)) return json({ error: 'Zajednica još nije uključena na ovom serveru.' }, 503);
  const p = url.pathname;

  if (p === '/api/zajednica/prijava' && req.method === 'POST') {
    let b;
    try {
      b = await readJson(req);
    } catch {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
    const email = String(b.email || '').trim().toLowerCase();
    const ime = String(b.ime || '').replace(/[<>&\n\r\t]/g, '').trim().slice(0, 16);
    const pas = String(b.pas || '');
    const odrasla = b.odrasla === true;
    if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: 'Upiši ispravnu e-mail adresu.' }, 400);
    if (!ime) return json({ error: 'Upiši ime iz igre.' }, 400);
    if (!imeUredu(ime)) return json({ error: ZABRANA_IME }, 400);
    if (!DOG_IDS.includes(pas)) return json({ error: 'Odaberi psa.' }, 400);
    if (b.pristanak !== true) return json({ error: 'Bez pristanka se ne možeš prijaviti.' }, 400);

    const ip = req.headers.get('cf-connecting-ip') || 'x';
    const ipHash = (await hmac(env.TAJNA, 'ip:' + ip)).slice(0, 22);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM igraci WHERE ip_hash = ? AND kreirano > ?').bind(ipHash, Date.now() - 60 * 60 * 1000).first();
    if ((n?.n || 0) >= 5) return json({ error: 'Previše prijava s ove mreže. Pokušaj za sat vremena.' }, 429);

    const id = randomToken(12);
    const token = randomToken(32);
    await env.DB.prepare(
      'INSERT INTO igraci (id, email, ime, pas, odrasla, potvrdjeno, token_hash, pristanak_verzija, kreirano, ip_hash) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)'
    )
      .bind(id, email, ime, pas, odrasla ? 1 : 0, await sha256(token), PRISTANAK_VERZIJA, Date.now(), ipHash)
      .run();

    const base = baseUrl(req, env);
    const potvrdaLink = `${base}/potvrda?id=${id}&s=${await hmac(env.TAJNA, 'potvrda:' + id)}`;
    const odjavaLink = `${base}/odjava?id=${id}&s=${await hmac(env.TAJNA, 'odjava:' + id)}`;
    const poslano = await posaljiMail(env, mailPotvrde({ email, ime, pas, odrasla, potvrdaLink, odjavaLink, base }));
    const out = { ok: true, token, poslano, email };
    if (!poslano) {
      if (env.DEV === '1') out.potvrdaLink = potvrdaLink; // samo za lokalno testiranje
      out.napomena = 'Mail za potvrdu trenutno nije poslan. Pokušaj ponovno kasnije.';
    }
    return json(out);
  }

  const red = await vlasnikTokena(req, env);
  if (!red) return json({ error: 'Nepoznata prijava. Prijavi se ponovno.' }, 401);

  if (p === '/api/zajednica/ja' && req.method === 'GET') return json(javniRed(red));

  if (p === '/api/zajednica/napredak' && req.method === 'POST') {
    if (red.napredak_u && Date.now() - red.napredak_u < 60 * 1000) return json({ ok: true, preskoceno: true });
    let b;
    try {
      b = await readJson(req);
    } catch {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
    const n = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
    const regije = (Array.isArray(b.regions) ? b.regions : []).filter((r) => ['brod', 'poloj', 'ramarin', 'vinogorje', 'katakombe', 'labirint', 'loznica', 'marsonija', 'jelas', 'ledena', 'dilj', 'papuk', 'divljina', 'sklonista', 'predvorje', 'gajna', 'stribor', 'basne', 'zagreb',
      'dt_krijesnice', 'dt_medvjed', 'dt_hrast', 'dt_zrcala', 'dt_rudnik', 'dt_hram', 'dt_kula', 'dt_vilinske', 'dt_ledenica', 'dt_srce'].includes(r)).join(',');
    await env.DB.prepare(
      'UPDATE igraci SET razina = ?, razina_ime = ?, xp = ?, kosti = ?, questovi = ?, questovi_ukupno = ?, postignuca = ?, regije = ?, stvarni_km = ?, napredak_u = ? WHERE id = ?'
    )
      .bind(
        n(b.level, 100),
        String(b.levelName || '').slice(0, 40),
        n(b.xp, 1e7),
        n(b.bones, 1e7),
        n(b.questsDone, 1000),
        n(b.questsTotal, 1000),
        n(Array.isArray(b.achievements) ? b.achievements.length : 0, 1000),
        regije,
        Math.max(0, Math.min(100000, Number(b.stats?.realWalkKm) || 0)),
        Date.now(),
        red.id
      )
      .run();
    return json({ ok: true, potvrdjeno: !!red.potvrdjeno });
  }

  if (p === '/api/zajednica' && req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM igraci WHERE id = ?').bind(red.id).run();
    return json({ ok: true });
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

const DOG_NAMES = { roxy: 'Roxy', mo: 'Mo', koda: 'Koda', rexe: 'Rexe', balto: 'Balto', moj: 'Moj pas' };

function mailPotvrde({ email, ime, pas, odrasla, potvrdaLink, odjavaLink, base }) {
  const subject = odrasla ? 'Potvrdi prijavu u zajednicu Brodskih šapa' : `Pristanak roditelja: ${ime} u zajednici Brodskih šapa`;
  const uvod = odrasla
    ? `<p>Bok ${esc(ime)}! Prijavio/la si se za novosti iz igre <b>Brodske šape</b> (pas: ${esc(DOG_NAMES[pas])}).</p>`
    : `<p>Poštovani,</p><p>igrač <b>${esc(ime)}</b> (pas: ${esc(DOG_NAMES[pas])}) mlađi je od 16 godina i želi se pridružiti zajednici igre <b>Brodske šape</b>. Za to je potreban vaš pristanak kao roditelja ili skrbnika.</p>`;
  const htmlBody = `${uvod}
<p>Ako potvrdite, spremamo: ovu e-mail adresu, ime iz igre, odabranog psa i napredak u igri (razina, kosti, questovi, postignuća, posjećeni krajevi). Koristimo ih samo za popis igrača, nagrade i bonove te obavijesti o igri, popustima, azilima i psima za udomljavanje. Ne prodajemo ih i ne dijelimo s drugima.</p>
<p><a href="${potvrdaLink}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Potvrđujem prijavu</a></p>
<p>Ako ovo niste bili vi, samo zanemarite poruku. Nepotvrđene prijave brišu se za 7 dana.</p>
<p style="color:#666;font-size:13px">Odjava i brisanje svih podataka u bilo kojem trenutku: <a href="${odjavaLink}">${odjavaLink}</a><br>Pravila privatnosti: <a href="${base}/privatnost.html">${base}/privatnost.html</a></p>`;
  const text = `${odrasla ? `Bok ${ime}!` : `Igrač ${ime} (mlađi od 16) traži pristanak roditelja za zajednicu Brodskih šapa.`}
Potvrda: ${potvrdaLink}
Ako ovo niste bili vi, zanemarite poruku.
Odjava i brisanje podataka: ${odjavaLink}
Privatnost: ${base}/privatnost.html`;
  return { to: email, subject, html: htmlBody, text };
}

// Slanje maila: Google Apps Script (besplatno, s autorovog Gmaila) ili Resend (besplatna razina).
async function posaljiMail(env, m) {
  if (env.JEZIK === 'en' && m.jezik !== 'hr') m = engleskiMail(m, env.JAVNI_URL?.replace(/\/$/, ''));
  try {
    if (env.APPS_SCRIPT_URL && env.APPS_SCRIPT_KLJUC) {
      const r = await fetch(env.APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kljuc: env.APPS_SCRIPT_KLJUC, radnja: 'mail', to: m.to, subject: m.subject, html: m.html, text: m.text }),
        redirect: 'manual',
      });
      // Apps Script nakon doPost preusmjerava (302) na stranicu s odgovorom; mail je već poslan.
      if (r.status === 302 || r.status === 303) return true;
      if (!r.ok) return false;
      const t = await r.text();
      return t.includes('"ok":true');
    }
    if (env.RESEND_API_KEY) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from: env.MAIL_OD, to: [m.to], subject: m.subject, html: m.html, text: m.text }),
      });
      return r.ok;
    }
  } catch (err) {
    console.error('mail', err);
  }
  return false;
}

async function provjeriPotpis(env, url, svrha) {
  const id = String(url.searchParams.get('id') || '');
  const s = String(url.searchParams.get('s') || '');
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id)) return null;
  return sameStr(s, await hmac(env.TAJNA, svrha + ':' + id)) ? id : null;
}

async function potvrda(req, env, url) {
  if (!zajednicaSpremna(env)) return html('<h1>Zajednica još nije uključena.</h1>', 503);
  const id = await provjeriPotpis(env, url, 'potvrda');
  if (!id) return html('<h1>Link nije ispravan</h1><p>Provjeri jesi li kopirao/la cijeli link iz maila.</p>', 400);
  const red = await env.DB.prepare('SELECT * FROM igraci WHERE id = ?').bind(id).first();
  if (!red) return html('<h1>Prijava više ne postoji</h1><p>Možda je istekla (7 dana) ili je odjavljena. Prijavi se ponovno u igri.</p>', 404);
  if (!red.potvrdjeno) {
    await env.DB.batch([
      env.DB.prepare('UPDATE igraci SET potvrdjeno = 1, potvrdjeno_u = ? WHERE id = ?').bind(Date.now(), id),
      // starija prijava istog maila i psa se zamjenjuje novom
      env.DB.prepare('DELETE FROM igraci WHERE email = ? AND pas = ? AND id != ?').bind(red.email, red.pas, id),
    ]);
  }
  return html(`<h1>🐾 Potvrđeno!</h1><p><b>${esc(red.ime)}</b> je sada u zajednici Brodskih šapa. Napredak psa ${esc(DOG_NAMES[red.pas])} spremat će se dok igraš.</p><p><a href="/">Natrag u igru</a></p>`);
}

async function odjava(req, env, url) {
  if (!zajednicaSpremna(env)) return html('<h1>Zajednica još nije uključena.</h1>', 503);
  const id = await provjeriPotpis(env, url, 'odjava');
  if (!id) return html('<h1>Link nije ispravan</h1>', 400);
  // GET samo pita, POST briše (da programi za pregled linkova u mailu ne odjave nikoga slučajno)
  if (req.method === 'POST') {
    await env.DB.prepare('DELETE FROM igraci WHERE id = ?').bind(id).run();
    return html('<h1>Odjavljeno</h1><p>Svi podaci te prijave su obrisani. Više nećeš dobivati obavijesti.</p><p><a href="/">Natrag u igru</a></p>');
  }
  const red = await env.DB.prepare('SELECT ime, email FROM igraci WHERE id = ?').bind(id).first();
  if (!red) return html('<h1>Već odjavljeno</h1><p>Ova prijava ne postoji, nema podataka za brisanje.</p>');
  return html(`<h1>Odjava iz zajednice</h1><p>Odjaviti <b>${esc(red.email)}</b> (${esc(red.ime)}) i obrisati sve podatke?</p>
<form method="post"><button type="submit">Da, odjavi i obriši</button></form>`);
}

// ---------------------------------------------------------------- admin
const CSV_STUPCI = ['id', 'email', 'ime', 'pas', 'odrasla', 'potvrdjeno_u', 'razina', 'razina_ime', 'xp', 'kosti', 'questovi', 'questovi_ukupno', 'postignuca', 'regije', 'stvarni_km', 'napredak_u'];

async function adminCsv(req, env, url) {
  if (!env.DB || !env.TAJNA || !env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  const kljuc = m ? m[1] : url.searchParams.get('kljuc') || '';
  if (!sameStr(kljuc, env.ADMIN_KLJUC)) return json({ error: 'Krivi ključ.' }, 401);
  const { results } = await env.DB.prepare(`SELECT ${CSV_STUPCI.join(', ')} FROM igraci WHERE potvrdjeno = 1 ORDER BY xp DESC`).all();
  const base = baseUrl(req, env);
  const cell = (v) => {
    const s = v == null ? '' : String(v);
    // zaštita od formula u tablicama
    const safe = /^[=+\-@]/.test(s) ? "'" + s : s;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = [[...CSV_STUPCI, 'odjava_link'].join(',')];
  for (const r of results) {
    const odjavaLink = `${base}/odjava?id=${r.id}&s=${await hmac(env.TAJNA, 'odjava:' + r.id)}`;
    const row = CSV_STUPCI.map((k) => (k.endsWith('_u') && r[k] ? new Date(r[k]).toISOString() : r[k]));
    lines.push([...row, odjavaLink].map(cell).join(','));
  }
  // članovi Zajednice preko računa (v1.7.3): pas s najviše XP-a
  const { results: racuni } = await env.DB.prepare('SELECT id, ime, email, odrasla, zajednica_u FROM racuni WHERE zajednica = 2 AND email IS NOT NULL').all();
  for (const r of racuni) {
    const { results: psi } = await env.DB.prepare('SELECT dog_id, sazetak, azurirano FROM racun_psi WHERE racun = ? AND sazetak IS NOT NULL').bind(r.id).all();
    let best = null;
    for (const p of psi) {
      const sz = procitajSazetak(p.sazetak);
      if (sz?.started && (!best || (sz.xp || 0) > (best.s.xp || 0))) best = { dog: p.dog_id, s: sz, u: p.azurirano };
    }
    const s = best?.s || {};
    const row = {
      id: 'racun:' + r.id, email: r.email, ime: r.ime, pas: best?.dog || '', odrasla: r.odrasla, potvrdjeno_u: r.zajednica_u, razina: s.level, razina_ime: s.levelName, xp: s.xp, kosti: s.bones,
      questovi: s.questsDone, questovi_ukupno: s.questsTotal, postignuca: (s.achievements || []).length || null, regije: (s.regions || []).join(' '), stvarni_km: s.stats?.realWalkKm, napredak_u: best?.u,
    };
    const odjavaLink = `${base}/zajednica-odjava?id=${r.id}&s=${await potpisZajednice(env, 'zodjava', r.id, r.email)}`;
    lines.push([...CSV_STUPCI.map((k) => (k.endsWith('_u') && row[k] ? new Date(row[k]).toISOString() : row[k])), odjavaLink].map(cell).join(','));
  }
  return new Response(lines.join('\n') + '\n', {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': 'inline; filename="igraci.csv"' },
  });
}

// ---------------------------------------------------------------- prijedlozi → GitHub
const VRSTE = {
  bug: { icon: '🐞', ime: 'Bug', labels: ['bug', 'iz-igre'] },
  ideja: { icon: '💡', ime: 'Ideja', labels: ['ideja', 'iz-igre'] },
  izmjena: { icon: '🔧', ime: 'Izmjena', labels: ['izmjena', 'iz-igre'] },
  svijet: { icon: '🗺️', ime: 'Svijet / level', labels: ['svijet-level', 'iz-igre'] },
  drugo: { icon: '💬', ime: 'Drugo', labels: ['iz-igre'] },
};
const KONTEKST_KLJUCEVI = { verzija: 'Verzija', nacin: 'Igra preko', uredaj: 'Uređaj', grafika: 'Grafika', kontrole: 'Kontrole', kraj: 'Kraj', pozicija: 'Pozicija', pas: 'Pas', quest: 'Quest koji prati', igraca: 'Igrača u svijetu', stanje: 'Otvoreno', greske: 'Zadnje greške' };

function ocisti(s, max) {
  return String(s ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[mail skriven]')
    .replace(/(?:\+|00)?\d[\d\s/().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '[broj skriven]' : m))
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200b') // bez @spominjanja ljudi na GitHubu
    .trim()
    .slice(0, max);
}

// Koliko prijava smije stići: dovoljno za igrača koji prijavi sve što nađe, a da nitko ne zatrpa GitHub.
const PRIJAVA_NA_SAT = 30;
const PRIJAVA_NA_DAN = 100;
const PRIJAVA_SVI_NA_DAN = 500;
const SLIKA_NA_DAN = 150; // slika ekrana od svih igrača zajedno
const SLIKE_DANA = 60;
const SLIKE_NAJVISE = 400; // oko 100 MB; najstarije se brišu prve

/** Tekst poruke kad je granica prijeđena, inače null. */
async function previsePrijava(env, ipHash) {
  const sad = Date.now();
  const moje = await env.DB.prepare('SELECT COUNT(*) AS dan, COALESCE(SUM(kreirano > ?), 0) AS sat FROM prijedlozi WHERE ip_hash = ? AND kreirano > ?').bind(sad - DAN / 24, ipHash, sad - DAN).first();
  if ((moje?.sat || 0) >= PRIJAVA_NA_SAT) return 'Poslao/la si puno prijava zaredom. Pokušaj ponovno za sat vremena.';
  if ((moje?.dan || 0) >= PRIJAVA_NA_DAN) return 'Danas si poslao/la jako puno prijava. Hvala! Nastavi sutra.';
  const svi = await env.DB.prepare('SELECT COUNT(*) AS n FROM prijedlozi WHERE kreirano > ? AND ip_hash IS NOT \'dev\'').bind(sad - DAN).first();
  if ((svi?.n || 0) >= PRIJAVA_SVI_NA_DAN) return 'Danas je stiglo jako puno prijava. Pokušaj sutra ili otvori prijavu izravno na GitHubu.';
  return null;
}

// Prijava vrijedi i kad se slika ne može spremiti, zato greška ovdje ne ruši slanje.
async function spremiSliku(env, id, slika, bezGranice = false) {
  try {
    if (!bezGranice && await ograniceno(env, 'prijava:slike', SLIKA_NA_DAN, DAN)) return false;
    await env.DB.prepare('INSERT INTO prijave_slike (prijedlog, tip, b64, kreirano) VALUES (?, ?, ?, ?)').bind(id, slika.tip, slika.b64, Date.now()).run();
    return true;
  } catch (e) {
    console.error('slika', e);
    return false;
  }
}

async function noviPrijedlog(req, env, ctx) {
  if (!env.DB) return json({ error: 'Prijave još nisu uključene na ovom serveru.' }, 503);
  let b;
  try {
    b = await readJson(req, 16384 + SLIKA_PRIJAVE_MAX);
  } catch {
    return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  if (b.web) return json({ ok: true, napomena: 'Hvala!' }); // zamka za botove
  const vrsta = VRSTE[b.vrsta] ? b.vrsta : 'drugo';
  // prijava greške koju je igra zapamtila: naslov i opis nastaju sami, igrač može samo dodati što je radio
  const greska = b.greska ? procitajGresku(b.greska, ocisti) : null;
  const naslov = greska ? naslovGreske(greska) : ocisti(b.naslov, 90).replace(/\s+/g, ' ');
  const opis = greska ? opisGreske(greska, ocisti(b.opis, 4000)) : ocisti(b.opis, 4000);
  if (naslov.length < 4) return json({ error: 'Napiši naslov (barem 4 slova).' }, 400);
  if (opis.length < 10) return json({ error: 'Opiši malo više (barem 10 znakova).' }, 400);
  const ime = ocisti(String(b.ime || '').replace(/[<>&\n\r\t`*_[\]]/g, ''), 16);
  let kontekst = null;
  if (b.kontekst && typeof b.kontekst === 'object') {
    kontekst = {};
    for (const k of Object.keys(KONTEKST_KLJUCEVI)) if (b.kontekst[k] != null) kontekst[k] = ocisti(String(b.kontekst[k]).replace(/[`<>]/g, ''), k === 'greske' ? 1500 : 200);
  }

  // developer igre šalje bez ograničenja, a njegove prijave ne troše dnevni broj ostalih igrača
  const developer = jeKljucDevelopera(b.dev);
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  const ipHash = developer ? 'dev' : (await hmac(env.TAJNA || 'brodske-sape', 'prijedlog:' + ip)).slice(0, 22);
  const previse = developer ? null : await previsePrijava(env, ipHash);
  if (previse) return json({ error: previse }, 429);

  if (greska) {
    kontekst = { ...(kontekst || {}), otisak: await otisakGreske(greska) };
    // greška ostaje zapisana i ako je automatsko slanje kod igrača isključeno
    await upisiGresku(env, greska, kontekst, 0).catch((e) => console.error('greske', e));
  }
  const id = randomToken(9);
  await env.DB.prepare('INSERT INTO prijedlozi (id, vrsta, naslov, opis, kontekst, ime, kreirano, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, vrsta, naslov, opis, kontekst ? JSON.stringify(kontekst) : null, ime || null, Date.now(), ipHash)
    .run();
  const sl = b.slika ? cistiSliku(b.slika, SLIKA_PRIJAVE_MAX) : null;
  const slika = b.slika ? !!sl && (await spremiSliku(env, id, sl, developer)) : undefined;

  if (!env.GITHUB_TOKEN) return json({ ok: true, id, slika, napomena: 'Prijava je spremljena. Stići će na GitHub čim ga autor igre poveže.' });
  const red = { id, vrsta, naslov, opis, kontekst: kontekst ? JSON.stringify(kontekst) : null, ime, slika };
  const r = await posaljiNaGithub(env, red);
  ctx?.waitUntil?.(proslijediCekajuce(env, 3).catch(() => {}));
  if (r.url) return json({ ok: true, id, slika, broj: r.broj, url: r.url, postojeca: r.postojeca || undefined });
  return json({ ok: true, id, slika, napomena: 'Prijava je spremljena, a na GitHub će stići malo kasnije.' });
}

function tijeloIssuea(env, red) {
  const v = VRSTE[red.vrsta] || VRSTE.drugo;
  let k = null;
  try {
    k = red.kontekst ? JSON.parse(red.kontekst) : null;
  } catch {
    k = null;
  }
  const kontekst = k
    ? `\n<details><summary>Podaci iz igre</summary>\n\n${Object.entries(KONTEKST_KLJUCEVI)
        .filter(([key]) => k[key] != null)
        .map(([key, naziv]) => `- ${naziv}: ${k[key]}`)
        .join('\n')}\n</details>\n`
    : '';
  const slika = red.slika ? `\n📷 [Slika ekrana](${(env.JAVNI_URL || 'https://brodske-sape.paw-to-paw.com').replace(/\/$/, '')}/greske.html#slika=${red.id}) (otvara je samo autor igre)\n` : '';
  return `**Vrsta:** ${v.icon} ${v.ime}${red.ime ? `\n**Igrač u igri:** ${red.ime}` : ''}\n\n${red.opis}\n${slika}${kontekst}\n---\n_Poslano iz igre Brodske šape (gumb 🐞 Bug ili ideja, oznaka \`${red.id}\`)._`;
}

function github(env, put, body) {
  const repo = env.GITHUB_REPO || 'geekranius/brodske-sape';
  return fetch(`${env.GITHUB_API || 'https://api.github.com'}/repos/${repo}/issues${put}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      authorization: `Bearer ${env.GITHUB_TOKEN}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'brodske-sape-worker',
      'content-type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

// Ista greška već ima otvoren issue: nova prijava ide kao komentar, da se ne gomilaju isti issuei.
async function dodajPostojecem(env, red, otisak) {
  const g = await env.DB.prepare('SELECT issue_broj, issue_url FROM greske WHERE otisak = ?').bind(otisak).first().catch(() => null);
  if (!g?.issue_broj) return null;
  const st = await github(env, `/${g.issue_broj}`);
  const j = await st.json().catch(() => ({}));
  if (!st.ok || j.state !== 'open') return null;
  const r = await github(env, `/${g.issue_broj}/comments`, { body: `Još jedna prijava iste greške.\n\n${tijeloIssuea(env, red)}` });
  if (!r.ok) return null;
  await env.DB.prepare('UPDATE prijedlozi SET issue_broj = ?, issue_url = ?, greska = NULL WHERE id = ?').bind(g.issue_broj, g.issue_url, red.id).run();
  return { broj: g.issue_broj, url: g.issue_url, postojeca: true };
}

async function posaljiNaGithub(env, red) {
  const v = VRSTE[red.vrsta] || VRSTE.drugo;
  let otisak = '';
  try {
    otisak = JSON.parse(red.kontekst || '{}')?.otisak || '';
  } catch {
    /* stari zapis bez konteksta */
  }
  try {
    const stari = otisak ? await dodajPostojecem(env, red, otisak) : null;
    if (stari) return stari;
    const r = await github(env, '', { title: `${v.icon} ${red.naslov}`, body: tijeloIssuea(env, red), labels: v.labels });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.number) {
      const greska = `${r.status} ${String(j.message || '').slice(0, 120)}`;
      await env.DB.prepare('UPDATE prijedlozi SET greska = ? WHERE id = ?').bind(greska, red.id).run();
      console.error('github', greska);
      return {};
    }
    await env.DB.prepare('UPDATE prijedlozi SET issue_broj = ?, issue_url = ?, greska = NULL WHERE id = ?').bind(j.number, j.html_url, red.id).run();
    if (otisak) await env.DB.prepare('UPDATE greske SET issue_broj = ?, issue_url = ? WHERE otisak = ?').bind(j.number, j.html_url, otisak).run().catch(() => {});
    return { broj: j.number, url: j.html_url };
  } catch (e) {
    await env.DB.prepare('UPDATE prijedlozi SET greska = ? WHERE id = ?').bind(String(e.message || e).slice(0, 120), red.id).run();
    return {};
  }
}

// prijave spremljene prije nego što je GitHub povezan (ili kad GitHub nije odgovarao)
async function proslijediCekajuce(env, max) {
  if (!env.DB || !env.GITHUB_TOKEN) return 0;
  const { results } = await env.DB.prepare('SELECT id, vrsta, naslov, opis, kontekst, ime, EXISTS (SELECT 1 FROM prijave_slike s WHERE s.prijedlog = prijedlozi.id) AS slika FROM prijedlozi WHERE issue_broj IS NULL AND kreirano < ? ORDER BY kreirano LIMIT ?')
    .bind(Date.now() - 5000, max)
    .all();
  let n = 0;
  for (const red of results || []) if ((await posaljiNaGithub(env, red)).url) n++;
  return n;
}

// ---------------------------------------------------------------- greške iz igre
const otisakGreske = async (g) => (await sha256(potpis(g))).slice(0, 24);

// n = koliko puta se dogodila; 0 = samo osiguraj da red postoji (ručna prijava već zapisane greške)
async function upisiGresku(env, g, kontekst, n = g.n) {
  const sad = Date.now();
  const { otisak: _, ...k } = kontekst || {};
  await env.DB.prepare(`INSERT INTO greske (otisak, vrsta, mjesto, poruka, detalji, stog, verzija, kontekst, broj, prvi, zadnji) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(otisak) DO UPDATE SET broj = broj + ?, zadnji = excluded.zadnji, verzija = excluded.verzija, kontekst = excluded.kontekst,
      detalji = COALESCE(excluded.detalji, detalji), stog = COALESCE(excluded.stog, stog)`)
    .bind(await otisakGreske(g), g.vrsta, g.mjesto, g.poruka, g.detalji || null, g.stog || null, k.verzija || null, JSON.stringify(k), Math.max(1, n), sad, sad, n)
    .run();
}

async function primiGreske(req, env) {
  if (!env.DB) return json({ error: 'Zapis grešaka nije uključen.' }, 503);
  let b;
  try {
    b = await readJson(req, 32768);
  } catch {
    return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  if (await ograniceno(env, await ipKljuc(req, env, 'greske'), 30, 60 * 60 * 1000)) return json({ error: 'Previše grešaka odjednom.' }, 429);
  if (await ograniceno(env, 'greske:svi', 3000, DAN)) return json({ error: 'Danas je zapisano previše grešaka.' }, 429);
  const kontekst = {};
  for (const k of ['verzija', 'nacin', 'uredaj', 'grafika', 'kontrole', 'kraj', 'pozicija', 'pas', 'quest', 'stanje']) {
    if (b?.kontekst?.[k] != null) kontekst[k] = ocisti(String(b.kontekst[k]).replace(/[`<>]/g, ''), 200);
  }
  let zapisano = 0;
  for (const x of Array.isArray(b?.greske) ? b.greske.slice(0, 10) : []) {
    const g = procitajGresku(x, ocisti);
    if (!g) continue;
    await upisiGresku(env, g, kontekst);
    zapisano++;
  }
  return json({ ok: true, zapisano });
}

async function greskaServera(env, mjesto, err) {
  if (!env.DB) return;
  try {
    const g = procitajGresku({ poruka: err?.message || err, mjesto, stog: err?.stack }, ocisti);
    if (g && !(await ograniceno(env, 'greske:server', 500, DAN))) await upisiGresku(env, { ...g, vrsta: 'server' }, { verzija: VERZIJA });
  } catch (e) {
    console.error('greske', e);
  }
}

// Popis za autora (stranica /greske.html). Ključ ide samo u zaglavlju.
async function bezKljuca(req, env) {
  if (!env.DB || !env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  if (await ograniceno(env, await ipKljuc(req, env, 'admingreske'), 120, 10 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pričekaj 10 minuta.' }, 429);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  return m && sameStr(m[1], env.ADMIN_KLJUC) ? null : json({ error: 'Krivi ključ.' }, 401);
}

// Slike ekrana uz prijave: popis, jedna slika, brisanje.
async function adminSlike(req, env, id) {
  const ne = await bezKljuca(req, env);
  if (ne) return ne;
  if (!id) {
    const { results } = await env.DB.prepare('SELECT s.prijedlog AS id, s.kreirano, p.naslov, p.issue_broj, p.issue_url FROM prijave_slike s LEFT JOIN prijedlozi p ON p.id = s.prijedlog ORDER BY s.kreirano DESC LIMIT 100').all();
    return json({ slike: results });
  }
  if (req.method === 'DELETE') {
    await env.DB.prepare('DELETE FROM prijave_slike WHERE prijedlog = ?').bind(id).run();
    return json({ ok: true });
  }
  const r = await env.DB.prepare('SELECT tip, b64 FROM prijave_slike WHERE prijedlog = ?').bind(id).first();
  if (!r) return json({ error: 'Te slike više nema (briše se nakon 60 dana).' }, 404);
  return new Response(Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0)), {
    headers: { 'content-type': r.tip, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'" },
  });
}

async function adminGreske(req, env) {
  const ne = await bezKljuca(req, env);
  if (ne) return ne;
  if (req.method === 'POST') {
    const b = await readJson(req).catch(() => ({}));
    const g = await env.DB.prepare('SELECT * FROM greske WHERE otisak = ?').bind(String(b.otisak || '')).first();
    if (!g) return json({ error: 'Te greške više nema.' }, 404);
    if (b.akcija === 'obrisi') {
      await env.DB.prepare('DELETE FROM greske WHERE otisak = ?').bind(g.otisak).run();
      return json({ ok: true });
    }
    if (b.akcija !== 'issue') return json({ error: 'Nepoznata akcija.' }, 400);
    if (!env.GITHUB_TOKEN) return json({ error: 'GitHub nije povezan (tajna GITHUB_TOKEN).' }, 503);
    const kontekst = JSON.stringify({ ...JSON.parse(g.kontekst || '{}'), otisak: g.otisak });
    const red = { id: randomToken(9), vrsta: 'bug', naslov: naslovGreske(g), opis: opisGreske(g, `Dogodila se ${g.broj}× (zapis sa servera).`), kontekst, ime: '' };
    await env.DB.prepare('INSERT INTO prijedlozi (id, vrsta, naslov, opis, kontekst, kreirano) VALUES (?, ?, ?, ?, ?, ?)').bind(red.id, red.vrsta, red.naslov, red.opis, kontekst, Date.now()).run();
    const r = await posaljiNaGithub(env, red);
    return r.url ? json({ ok: true, broj: r.broj, url: r.url }) : json({ error: 'GitHub trenutno ne odgovara. Prijava je spremljena i poslat će se kasnije.' }, 502);
  }
  const { results } = await env.DB.prepare('SELECT * FROM greske ORDER BY zadnji DESC LIMIT 300').all();
  return json({ greske: results });
}

async function adminPrijedlozi(req, env, url) {
  if (!env.DB || !env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  const kljuc = m ? m[1] : url.searchParams.get('kljuc') || '';
  if (!sameStr(kljuc, env.ADMIN_KLJUC)) return json({ error: 'Krivi ključ.' }, 401);
  if (req.method === 'POST' && url.searchParams.get('proslijedi')) return json({ proslijedeno: await proslijediCekajuce(env, 30) });
  const { results } = await env.DB.prepare('SELECT id, vrsta, naslov, opis, kontekst, ime, kreirano, issue_broj, issue_url, greska FROM prijedlozi ORDER BY kreirano DESC LIMIT 200').all();
  return json({ github: !!env.GITHUB_TOKEN, prijedlozi: results });
}

// ---------------------------------------------------------------- Šapa po šapa (most) za igru iz preglednika
// Isti API za aplikaciju kao Node server (/api/link, /api/progress/:dogId, /api/reward).
// Server igre radi u kartici preglednika, pa on ovamo šalje sažetak napretka i preuzima nagrade
// (/api/most/*). Svaku vezu (svijet + pas) štiti tajna koju zna samo taj svijet.
const MOST_KOD_TTL = 10 * 60 * 1000;
const VEZA_RE = /^[A-Za-z0-9_-]{16,40}$/;

async function ograniceno(env, kljuc, max, prozorMs) {
  // jedna naredba broji i upisuje: zahtjevi poslani odjednom inače bi svi vidjeli isti, stari broj
  const r = await env.DB.prepare('INSERT INTO ogranicenja (kljuc, kreirano) SELECT ?, ? WHERE (SELECT COUNT(*) FROM ogranicenja WHERE kljuc = ? AND kreirano > ?) < ?')
    .bind(kljuc, Date.now(), kljuc, Date.now() - prozorMs, max)
    .run();
  return !r.meta?.changes;
}

async function ipKljuc(req, env, svrha) {
  const ip = req.headers.get('cf-connecting-ip') || 'x';
  return svrha + ':' + (await hmac(env.TAJNA || 'brodske-sape', svrha + ':' + ip)).slice(0, 22);
}

async function vezaIgre(env, b) {
  const id = String(b?.veza || '');
  if (!VEZA_RE.test(id)) return null;
  const red = await env.DB.prepare('SELECT * FROM most_veze WHERE id = ?').bind(id).first();
  if (!red) return null;
  return sameStr(red.tajna_hash, await sha256(String(b.tajna || ''))) ? red : null;
}

async function vezaTokena(req, env) {
  const m = (req.headers.get('authorization') || '').match(/^Bearer\s+([A-Za-z0-9_-]{20,128})$/);
  if (!m) return null;
  const hash = await sha256(m[1]);
  const red = await env.DB.prepare('SELECT v.* FROM most_tokeni t JOIN most_veze v ON v.id = t.veza WHERE t.hash = ?').bind(hash).first();
  if (!red) return null;
  await env.DB.prepare('UPDATE most_tokeni SET koristeno = ? WHERE hash = ?').bind(Date.now(), hash).run();
  return { ...red, tokenHash: hash };
}

async function brojTokena(env, veza) {
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM most_tokeni WHERE veza = ?').bind(veza).first();
  return n?.n || 0;
}

function sazetakVeze(red) {
  let s = null;
  try {
    s = red.sazetak ? JSON.parse(red.sazetak) : null;
  } catch {}
  if (!s) return { dogId: red.dog_id, player: null, updated: 0, started: false };
  return { ...s, dogId: red.dog_id, updated: red.azurirano || s.updated || 0 };
}

// stvarna aktivnost → nagrada u igri; iznose računa server (kao u server.mjs)
function nagradaZa(body) {
  const kind = String(body.kind || '');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
  if (kind === 'walk') {
    const km = clamp(body.km, 0, 30);
    const min = clamp(body.minutes, 0, 300);
    if (km < 0.2 && min < 5) return null;
    return { kind, bones: Math.round(Math.min(60, km * 12 + min * 0.3)), xp: Math.round(Math.min(80, km * 15 + min * 0.4)), km: Math.round(km * 10) / 10, text: `Stvarna šetnja: ${Math.round(km * 10) / 10} km` };
  }
  if (kind === 'training') {
    const reps = clamp(body.reps, 1, 50);
    const skill = String(body.skill || '').slice(0, 40).replace(/[<>]/g, '');
    return { kind, bones: Math.round(Math.min(30, 6 + reps)), xp: Math.round(Math.min(40, 10 + reps * 1.5)), text: `Trening u stvarnosti${skill ? `: ${skill}` : ''}` };
  }
  if (kind === 'achievement') {
    const title = String(body.title || 'Novo postignuće').slice(0, 60).replace(/[<>]/g, '');
    return { kind, bones: 25, xp: 30, text: `Postignuće u Šapa po šapa: ${title}` };
  }
  return null;
}

// ---- pas i XP iz aplikacije
// Pri povezivanju aplikacija pošalje ime, spol, pasminu i avatar psa te ukupni XP psa u aplikaciji.
// Prvi put se postojeći XP jednom pretvori u XP i kosti u igri (s gornjom granicom), poslije
// svaki novi XP iz aplikacije stiže kao nagrada uz isto dnevno ograničenje kao šetnje i treninzi.
const APP_XP_KOSTI = 0.5; // 1 XP iz aplikacije = 1 XP i pola kosti u igri
const APP_UVOZ_XP = 3000;
const APP_UVOZ_KOSTI = 1500;
const APP_LOOK_KLJUCEVI = ['build', 'head', 'muzzle', 'ears', 'tail', 'coat', 'pattern', 'c1', 'c2', 'c3', 'c4', 'eye', 'nose'];

function cistiPasAplikacije(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
  const look = {};
  const l = raw.look && typeof raw.look === 'object' ? raw.look : {};
  for (const k of APP_LOOK_KLJUCEVI) {
    const v = l[k];
    if (typeof v === 'number' && Number.isFinite(v)) look[k] = Math.round(v * 1000) / 1000;
    else if (typeof v === 'string' && /^[#a-z0-9+_-]{1,24}$/i.test(v)) look[k] = v;
  }
  const ime = txt(raw.ime, 16);
  if (!ime) return null;
  return { ime, spol: raw.spol === 'f' ? 'f' : 'm', pasmina: txt(raw.pasmina, 30), velicina: ['xs', 's', 'm', 'l', 'xl'].includes(raw.velicina) ? raw.velicina : '', look };
}

// XP iz aplikacije → nagrada u igri (red = svjež redak most_veze)
async function xpIzAplikacije(env, red, ukupno) {
  const total = Math.floor(Number(ukupno));
  if (!Number.isFinite(total) || total < 0 || total > 10000000) return null;
  let lista = [];
  try {
    lista = JSON.parse(red.nagrade || '[]');
  } catch {}
  let r = null;
  if (red.app_xp == null) {
    // prvi uvoz: sav dosadašnji trud iz aplikacije, jednom po vezi
    if (total > 0) {
      r = { id: 'uvoz-' + randomToken(8), kind: 'uvoz', xp: Math.min(total, APP_UVOZ_XP), bones: Math.min(Math.round(total * APP_XP_KOSTI), APP_UVOZ_KOSTI), appXp: total, text: `Uvoz iz Šapa po šapa: ${total} XP iz aplikacije` };
    }
  }
  // Od faze 3 (knjiga bodova) novi XP iz aplikacije više ne donosi nagradu: aplikacija ga sama računa
  // pa ga može i izmisliti. Nagrade donose samo provjerene aktivnosti (/api/aktivnosti).
  // Ovdje se pamti samo najveći XP, da jednokratni uvoz pri povezivanju ostane jednokratan.
  const novi = Math.max(total, red.app_xp || 0);
  if (r) {
    r.at = Date.now();
    lista.push(r);
  }
  await env.DB.prepare('UPDATE most_veze SET app_xp = ?, nagrade = ? WHERE id = ?').bind(novi, JSON.stringify(lista.slice(-50)), red.id).run();
  return r;
}

// pas iz aplikacije: spremi ga uz vezu, a za „Moj pas” na računu napravi lika iz avatara aplikacije
async function pasIzAplikacije(env, red, raw) {
  const pas = cistiPasAplikacije(raw);
  if (!pas) return false;
  await env.DB.prepare('UPDATE most_veze SET app_pas = ? WHERE id = ?').bind(JSON.stringify(pas), red.id).run();
  if (red.dog_id !== 'moj') return false;
  const rp = await env.DB.prepare("SELECT racun, json_extract(data, '$.mojPas') AS iz FROM racun_psi WHERE most_veza = ?").bind(red.id).first();
  if (!rp) return false;
  let staro = null;
  try {
    staro = rp.iz ? cistiMojPas(JSON.parse(rp.iz)) : null;
  } catch {}
  const izgled = izgledIzAplikacije(pas, staro);
  if (!izgled) return false;
  const txt = JSON.stringify(izgled);
  await env.DB.prepare("UPDATE racun_psi SET data = json_set(COALESCE(data, '{}'), '$.mojPas', json(?)) WHERE racun = ? AND dog_id = 'moj'").bind(txt, rp.racun).run();
  return true;
}

// ---- knjiga bodova (faza 3): pravila su u knjiga.js, ovdje je samo baza
let knjigaSpremna = false;
async function knjiga(env) {
  if (knjigaSpremna) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS most_knjiga (veza TEXT NOT NULL, id TEXT NOT NULL, vrsta TEXT NOT NULL, dan TEXT NOT NULL, at INTEGER NOT NULL, kraj INTEGER, km REAL NOT NULL DEFAULT 0, xp INTEGER NOT NULL DEFAULT 0, kosti INTEGER NOT NULL DEFAULT 0, odbijeno TEXT, tekst TEXT, kreirano INTEGER NOT NULL, PRIMARY KEY (veza, id))'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS most_knjiga_dan ON most_knjiga(veza, dan)'),
  ]);
  knjigaSpremna = true;
}

async function upisiAktivnosti(env, v, items) {
  await knjiga(env);
  const sada = Date.now();
  const procitano = items.map((x) => procitajAktivnost(x, sada));
  const ids = [...new Set(procitano.map((x) => x.a?.id || x.id).filter(Boolean))];
  const vec = new Set();
  for (let i = 0; i < ids.length; i += 50) {
    const dio = ids.slice(i, i + 50);
    const { results } = await env.DB.prepare(`SELECT id FROM most_knjiga WHERE veza = ? AND id IN (${dio.map(() => '?').join(',')})`).bind(v.id, ...dio).all();
    results.forEach((r) => vec.add(r.id));
  }
  // stanje svakog dana na koji se aktivnosti odnose
  const dani = [...new Set(procitano.filter((x) => x.ok).map((x) => danOd(x.a.at)))];
  const stanja = {};
  for (const d of dani) {
    const { results } = await env.DB.prepare('SELECT vrsta, at, kraj, km, xp, kosti, odbijeno FROM most_knjiga WHERE veza = ? AND dan = ?').bind(v.id, d).all();
    stanja[d] = stanjeDana(results);
  }
  let lista = [];
  try {
    lista = JSON.parse(v.nagrade || '[]');
  } catch {}
  const upisi = [];
  const ins = (id, vrsta, at, kraj, km, xp, kosti, odbijeno, tekst) =>
    upisi.push(env.DB.prepare('INSERT OR IGNORE INTO most_knjiga (veza, id, vrsta, dan, at, kraj, km, xp, kosti, odbijeno, tekst, kreirano) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(v.id, id, vrsta, danOd(at), at, kraj ?? null, km || 0, xp || 0, kosti || 0, odbijeno || null, tekst || null, sada));
  const results = [];
  // redom po vremenu, da preklapanja i stropovi budu isti bez obzira na redoslijed slanja
  const redom = procitano.map((x, i) => ({ x, i })).sort((a, b) => (a.x.a?.at || 0) - (b.x.a?.at || 0));
  const ovaj = new Set();
  for (const { x, i } of redom) {
    const id = x.a?.id || x.id || null;
    if (id && (vec.has(id) || ovaj.has(id))) {
      results[i] = { id: items[i]?.id ?? id, status: 'dup' };
      continue;
    }
    if (!x.ok) {
      results[i] = { id: items[i]?.id ?? null, status: 'odbijeno', razlog: x.razlog, poruka: RAZLOZI[x.razlog] || x.razlog };
      // pamti se i odbijeno (bez neispravnih), da aplikacija ne šalje isto ponovno i da postoji trag
      if (id && x.razlog !== 'neispravno' && x.razlog !== 'nepoznato') {
        ins(id, String(items[i]?.kind || '?').slice(0, 12), sada, null, 0, 0, 0, x.razlog, null);
        ovaj.add(id);
      }
      continue;
    }
    const a = x.a;
    ovaj.add(a.id);
    const st = stanja[danOd(a.at)];
    const r = nagradaAktivnosti(a, st);
    if (!r.ok) {
      results[i] = { id: items[i].id, status: 'odbijeno', razlog: r.razlog, poruka: RAZLOZI[r.razlog] || r.razlog };
      ins(a.id, a.vrsta, a.at, a.kraj, 0, 0, 0, r.razlog, null);
      continue;
    }
    upisiAktivnost(st, a, r);
    ins(a.id, a.vrsta, a.at, a.kraj, r.km, r.xp, r.kosti, null, r.tekst);
    let reward = null;
    if (r.xp || r.kosti) {
      reward = { id: 'k-' + a.id.slice(0, 60), kind: a.vrsta, xp: r.xp, bones: r.kosti, km: r.km || undefined, text: r.tekst, at: sada };
      lista.push(reward);
    }
    results[i] = { id: items[i].id, status: 'ok', xp: r.xp, bones: r.kosti, km: r.km, ograniceno: r.ograniceno || undefined, reward };
  }
  if (upisi.length) await env.DB.batch(upisi);
  // nizovi dana zaredom (jednokratno po vezi)
  const nizovi = [];
  const { results: dd } = await env.DB.prepare("SELECT DISTINCT dan FROM most_knjiga WHERE veza = ? AND odbijeno IS NULL AND vrsta IN ('walk', 'training') AND dan >= ?").bind(v.id, danOd(sada - 40 * DAN)).all();
  const duljina = nizDana(dd.map((r) => r.dan));
  const { results: dod } = await env.DB.prepare("SELECT id FROM most_knjiga WHERE veza = ? AND vrsta = 'niz'").bind(v.id).all();
  const novi = noviNizovi(duljina, dod.map((r) => r.id));
  if (novi.length) {
    const st = [];
    for (const n of novi) {
      const tekst = `Niz od ${n.dana} dana zaredom`;
      st.push(env.DB.prepare('INSERT OR IGNORE INTO most_knjiga (veza, id, vrsta, dan, at, km, xp, kosti, tekst, kreirano) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)').bind(v.id, 'niz:' + n.dana, 'niz', danOd(sada), sada, n.xp, n.kosti, tekst, sada));
      const reward = { id: 'k-niz-' + n.dana, kind: 'niz', xp: n.xp, bones: n.kosti, text: tekst, at: sada };
      lista.push(reward);
      nizovi.push(reward);
    }
    await env.DB.batch(st);
  }
  if (results.some((r) => r?.reward) || nizovi.length) {
    await env.DB.prepare('UPDATE most_veze SET nagrade = ? WHERE id = ?').bind(JSON.stringify(lista.slice(-50)), v.id).run();
  }
  return { results, nizovi, ...(await stanjeKnjige(env, v.id, duljina)) };
}

async function stanjeKnjige(env, vezaId, duljina) {
  await knjiga(env);
  const danas = danOd(Date.now());
  const uk = await env.DB.prepare('SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(kosti), 0) AS kosti, COALESCE(SUM(km), 0) AS km, COUNT(*) AS n FROM most_knjiga WHERE veza = ? AND odbijeno IS NULL').bind(vezaId).first();
  const { results } = await env.DB.prepare('SELECT vrsta, at, kraj, km, xp, kosti, odbijeno FROM most_knjiga WHERE veza = ? AND dan = ?').bind(vezaId, danas).all();
  const s = stanjeDana(results);
  if (duljina == null) {
    const { results: dd } = await env.DB.prepare("SELECT DISTINCT dan FROM most_knjiga WHERE veza = ? AND odbijeno IS NULL AND vrsta IN ('walk', 'training') AND dan >= ?").bind(vezaId, danOd(Date.now() - 40 * DAN)).all();
    duljina = nizDana(dd.map((r) => r.dan));
  }
  return {
    ukupno: { xp: uk.xp, bones: uk.kosti, km: Math.round(uk.km * 10) / 10, aktivnosti: uk.n },
    danas: { xp: s.xp, bones: s.kosti, km: Math.round(s.km * 10) / 10, treninga: s.treninga },
    strop: { xp: STROP.xp, bones: STROP.kosti, km: STROP.km, treninga: STROP.treninga },
    niz: duljina,
  };
}

async function zadnjiZapisi(env, vezaId) {
  const { results } = await env.DB.prepare('SELECT id, vrsta, at, km, xp, kosti AS bones, odbijeno, tekst FROM most_knjiga WHERE veza = ? ORDER BY kreirano DESC, at DESC LIMIT 30').bind(vezaId).all();
  return results.map((r) => ({ ...r, poruka: r.odbijeno ? RAZLOZI[r.odbijeno] || r.odbijeno : undefined }));
}

// jednokratni kod (6 znamenki, 10 min) koji igrač upiše u aplikaciju
async function izdajKod(env, vezaId) {
  await env.DB.prepare('DELETE FROM most_kodovi WHERE veza = ? OR istice < ?').bind(vezaId, Date.now()).run();
  const expires = Date.now() + MOST_KOD_TTL;
  for (let i = 0; i < 6; i++) {
    const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
    try {
      await env.DB.prepare('INSERT INTO most_kodovi (kod, veza, istice) VALUES (?, ?, ?)').bind(c, vezaId, expires).run();
      return { code: c, expires };
    } catch {}
  }
  return null;
}

async function most(req, env, url) {
  if (!env.DB) return json({ error: 'Povezivanje sa Šapa po šapa nije uključeno na ovom serveru.' }, 503);
  const p = url.pathname;
  let b = {};
  if (req.method === 'POST') {
    try {
      b = await readJson(req, p === '/api/most/sync' || p === '/api/aktivnosti' ? 32768 : 4096);
    } catch {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
  }

  // ---- strana igre (server u kartici preglednika)
  if (p === '/api/most/kod' && req.method === 'POST') {
    if (await ograniceno(env, await ipKljuc(req, env, 'mostkod'), 12, 10 * 60 * 1000)) return json({ error: 'Previše kodova. Pričekaj par minuta.' }, 429);
    const dogId = DOG_IDS.includes(b.dogId) ? b.dogId : null;
    if (!dogId) return json({ error: 'Nepoznat pas.' }, 400);
    let red = b.veza ? await vezaIgre(env, b) : null;
    if (red && red.dog_id !== dogId) red = null;
    let nova = null;
    if (!red) {
      const id = randomToken(15);
      const tajna = randomToken(24);
      await env.DB.prepare('INSERT INTO most_veze (id, tajna_hash, dog_id, kreirano) VALUES (?, ?, ?, ?)').bind(id, await sha256(tajna), dogId, Date.now()).run();
      red = { id, dog_id: dogId };
      nova = { veza: id, tajna };
    }
    if (b.sazetak && typeof b.sazetak === 'object') {
      const sz = JSON.stringify(b.sazetak);
      if (sz.length <= 20000) await env.DB.prepare('UPDATE most_veze SET sazetak = ?, azurirano = ? WHERE id = ?').bind(sz, Date.now(), red.id).run();
    }
    const k = await izdajKod(env, red.id);
    if (!k) return json({ error: 'Kod trenutno nije moguće napraviti. Pokušaj ponovno.' }, 503);
    const { code, expires } = k;
    return json({ ok: true, code, expires, linked: (await brojTokena(env, red.id)) > 0, ...(nova || {}) });
  }
  if (p === '/api/most/sync' && req.method === 'POST') {
    const red = await vezaIgre(env, b);
    if (!red) return json({ error: 'Nepoznata veza.', nepoznata: true }, 404);
    if (b.sazetak && typeof b.sazetak === 'object') {
      const sz = JSON.stringify(b.sazetak);
      if (sz.length <= 20000) await env.DB.prepare('UPDATE most_veze SET sazetak = ?, azurirano = ? WHERE id = ?').bind(sz, Date.now(), red.id).run();
    }
    let rewards = [];
    try {
      rewards = JSON.parse(red.nagrade || '[]');
    } catch {}
    return json({ ok: true, linked: (await brojTokena(env, red.id)) > 0, rewards });
  }
  if (p === '/api/most/potvrda' && req.method === 'POST') {
    const red = await vezaIgre(env, b);
    if (!red) return json({ error: 'Nepoznata veza.', nepoznata: true }, 404);
    const ids = new Set((Array.isArray(b.ids) ? b.ids : []).slice(0, 100).map(String));
    let lista = [];
    try {
      lista = JSON.parse(red.nagrade || '[]');
    } catch {}
    await env.DB.prepare('UPDATE most_veze SET nagrade = ? WHERE id = ?').bind(JSON.stringify(lista.filter((r) => !ids.has(String(r.id)))), red.id).run();
    return json({ ok: true });
  }
  if (p === '/api/most/prekini' && req.method === 'POST') {
    const red = await vezaIgre(env, b);
    if (!red) return json({ ok: true });
    await env.DB.batch([
      env.DB.prepare('DELETE FROM most_tokeni WHERE veza = ?').bind(red.id),
      env.DB.prepare('DELETE FROM most_kodovi WHERE veza = ?').bind(red.id),
    ]);
    return json({ ok: true });
  }

  // ---- strana aplikacije Šapa po šapa (isti oblik kao na Node serveru)
  if (p === '/api/link' && req.method === 'POST') {
    if (await ograniceno(env, await ipKljuc(req, env, 'mostlink'), 10, 10 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pokušaj za 10 minuta.' }, 429);
    const code = String(b.code || '').replace(/\D/g, '');
    const k = code.length === 6 ? await env.DB.prepare('SELECT * FROM most_kodovi WHERE kod = ?').bind(code).first() : null;
    if (!k || k.istice < Date.now()) return json({ error: 'Kod ne postoji ili je istekao. Zatraži novi u igri.' }, 404);
    const red = await env.DB.prepare('SELECT * FROM most_veze WHERE id = ?').bind(k.veza).first();
    if (!red) return json({ error: 'Kod ne postoji ili je istekao. Zatraži novi u igri.' }, 404);
    const token = randomToken(32);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM most_kodovi WHERE kod = ?').bind(code),
      env.DB.prepare('INSERT INTO most_tokeni (hash, veza, kreirano, koristeno, oznaka) VALUES (?, ?, ?, ?, ?)').bind(await sha256(token), red.id, Date.now(), Date.now(), String(b.label || 'Šapa po šapa').slice(0, 40)),
    ]);
    // aplikacija može odmah poslati psa i njegov XP (nije obavezno, stare verzije to ne šalju)
    let mojPas = false;
    let imported = null;
    try {
      if (b.pas) mojPas = await pasIzAplikacije(env, red, b.pas);
      if (b.xp != null) imported = await xpIzAplikacije(env, await env.DB.prepare('SELECT * FROM most_veze WHERE id = ?').bind(red.id).first(), b.xp);
    } catch (e) {
      console.error('most uvoz', e?.message || e);
    }
    return json({ token, dogId: red.dog_id, summary: sazetakVeze(red), imported, mojPas, rate: { xp: 1, bones: APP_XP_KOSTI, maxXp: APP_UVOZ_XP, maxBones: APP_UVOZ_KOSTI } });
  }
  if (p === '/api/link' && req.method === 'DELETE') {
    const v = await vezaTokena(req, env);
    if (!v) return json({ error: 'Nepoznat token.' }, 401);
    await env.DB.prepare('DELETE FROM most_tokeni WHERE hash = ?').bind(v.tokenHash).run();
    return json({ ok: true });
  }
  const prog = p.match(/^\/api\/progress\/([a-z]+)$/);
  if (prog && req.method === 'GET') {
    const v = await vezaTokena(req, env);
    if (!v || v.dog_id !== prog[1]) return json({ error: 'Pas nije povezan s ovom aplikacijom.' }, 401);
    return json(sazetakVeze(v));
  }
  // aplikacija javlja ukupni XP psa; igra dobije razliku od prošlog puta
  if (p === '/api/xp' && req.method === 'POST') {
    const v = await vezaTokena(req, env);
    if (!v) return json({ error: 'Nepoznat token.' }, 401);
    if (await ograniceno(env, 'appxp:' + v.id, 20, 60 * 60 * 1000)) return json({ error: 'Previše zahtjeva.' }, 429);
    const reward = await xpIzAplikacije(env, v, b.xp);
    return json({ ok: true, reward });
  }
  // aplikacija šalje aktivnosti s dokazom; poslužitelj ih provjeri i upiše u knjigu bodova
  if ((p === '/api/aktivnosti' || p === '/api/reward') && req.method === 'POST') {
    const v = await vezaTokena(req, env);
    if (!v) return json({ error: 'Nepoznat token.' }, 401);
    if (await ograniceno(env, 'aktivnosti:' + v.id, 30, 60 * 60 * 1000)) return json({ error: 'Previše zahtjeva.' }, 429);
    // stari /api/reward (jedna aktivnost bez dokaza) prolazi iste provjere, pa bez vremena i trajanja ne donosi ništa
    const items = p === '/api/reward' ? [b] : Array.isArray(b.items) ? b.items : [];
    if (!items.length || items.length > 50) return json({ error: 'Pošalji od 1 do 50 aktivnosti.' }, 400);
    const out = await upisiAktivnosti(env, v, items);
    if (p === '/api/reward') {
      const r = out.results[0];
      if (r.status === 'dup') return json({ ok: true, duplicate: true });
      if (r.status !== 'ok') return json({ error: r.poruka }, 400);
      return json({ ok: true, reward: r.reward });
    }
    return json({ ok: true, ...out });
  }
  if (p === '/api/knjiga' && req.method === 'GET') {
    const v = await vezaTokena(req, env);
    if (!v) return json({ error: 'Nepoznat token.' }, 401);
    return json({ ok: true, ...(await stanjeKnjige(env, v.id)), zapisi: await zadnjiZapisi(env, v.id) });
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

// ---------------------------------------------------------------- korisnički računi igrača
// Račun = korisničko ime + lozinka (bez maila i drugih osobnih podataka).
// Napredak svakog psa sprema se na račun (racun_psi), pa igrač ima svoj napredak na bilo kojem
// serveru: u svojoj kartici, kod prijatelja preko koda sobe ili na Node serveru.
// Server igre ne vidi lozinku ni token: od igrača dobije samo kratku potpisanu "ulaznicu"
// i provjeri je ovdje (/api/racun/provjeri), pa nitko ne može ući pod tuđim imenom.
const PBKDF2_ITER = 10000; // uz tajni papar (TAJNA); više bi prešlo CPU ograničenje besplatnog plana
// Mobilne mreže i škole puštaju puno igrača na internet pod istom IP adresom, pa granice po mreži nisu niske.
const NOVIH_PO_MREZI = 40; // računa na sat
const PRIJAVA_PO_MREZI = 80; // pokušaja u 10 min; pogađanje lozinke koči zasebna granica po računu
// Google šalje najviše 100 mailova dnevno: dobrodošlice ne smiju potrošiti one za novu lozinku i privolu roditelja.
const DOBRODOSLICA_DNEVNO = 25;
const ULAZNICA_TTL = 10 * 60 * 1000;
const NAPREDAK_MAX = 200000;
const IME_RE = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,14}[\p{L}\p{N}]$/u;
const IGRA_RE = /^[A-Za-z0-9_-]{16,40}$/;

// "Vedran", "vedran", "Ve dran" i "Védran" su isto ime
function kljucImena(ime) {
  return String(ime || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[\s_.-]+/g, '');
}

function cistoIme(ime) {
  return String(ime || '').normalize('NFC').replace(/\s+/g, ' ').trim();
}

async function hashLozinke(env, lozinka, sol, iter = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(lozinka)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(sol + ':' + env.TAJNA), iterations: iter }, key, 256);
  return `pbkdf2$${iter}$${sol}$${b64url(bits)}`;
}

async function provjeriLozinku(env, lozinka, spremljeno) {
  const [vrsta, iter, sol] = String(spremljeno || '').split('$');
  if (vrsta !== 'pbkdf2' || !sol) return false;
  return sameStr(await hashLozinke(env, lozinka, sol, Number(iter) || PBKDF2_ITER), spremljeno);
}

function losaLozinka(l) {
  l = String(l || '');
  if (l.length < 6) return 'Lozinka mora imati barem 6 znakova.';
  if (l.length > 128) return 'Lozinka je predugačka.';
  return null;
}

async function novaSesija(env, racunId, oznaka) {
  const token = randomToken(32);
  const now = Date.now();
  await env.DB.prepare('INSERT INTO racun_sesije (hash, racun, kreirano, koristeno, oznaka) VALUES (?, ?, ?, ?, ?)').bind(await sha256(token), racunId, now, now, String(oznaka || '').slice(0, 60)).run();
  return token;
}

async function racunIzTokena(req, env) {
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+([A-Za-z0-9_-]{20,128})$/);
  if (!m) return null;
  const hash = await sha256(m[1]);
  const red = await env.DB.prepare('SELECT r.id, r.ime, r.kreirano, s.koristeno, s.hash AS sesija FROM racun_sesije s JOIN racuni r ON r.id = s.racun WHERE s.hash = ?').bind(hash).first();
  if (!red) return null;
  // zapiši korištenje najviše jednom na sat (manje pisanja u bazu)
  if (Date.now() - (red.koristeno || 0) > 60 * 60 * 1000) await env.DB.prepare('UPDATE racun_sesije SET koristeno = ? WHERE hash = ?').bind(Date.now(), hash).run();
  return red;
}

async function ulaznica(env, racun, soba) {
  const payload = b64url(enc.encode(JSON.stringify({ r: racun.id, i: racun.ime, s: soba || '', e: Date.now() + ULAZNICA_TTL })));
  return payload + '.' + (await hmac(env.TAJNA, 'ulaznica:' + payload));
}

async function procitajUlaznicu(env, u) {
  const [payload, sig] = String(u || '').split('.');
  if (!payload || !sig || payload.length > 600) return null;
  if (!sameStr(sig, await hmac(env.TAJNA, 'ulaznica:' + payload))) return null;
  let d;
  try {
    d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
  if (!d || !d.r || !d.i || !(d.e > Date.now())) return null;
  return d;
}

function procitajSazetak(s) {
  try {
    return s ? JSON.parse(s) : null;
  } catch {
    return null;
  }
}

function cistiSazetak(dogId, ime, s) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const out = { ...s, dogId, player: ime };
  const txt = JSON.stringify(out);
  return txt.length <= 20000 ? txt : null;
}

// je li pas povezan s aplikacijom i koje ga nagrade čekaju
async function stanjeMosta(env, v) {
  if (!v) return { linked: false, rewards: [] };
  let rewards = [];
  try {
    rewards = JSON.parse(v.nagrade || '[]');
  } catch {}
  return { linked: (await brojTokena(env, v.id)) > 0, rewards };
}

async function vezaRacuna(env, racunId, dogId, stvori) {
  const red = await env.DB.prepare('SELECT most_veza, sazetak FROM racun_psi WHERE racun = ? AND dog_id = ?').bind(racunId, dogId).first();
  if (red?.most_veza) {
    const v = await env.DB.prepare('SELECT * FROM most_veze WHERE id = ?').bind(red.most_veza).first();
    if (v) return v;
  }
  if (!stvori) return null;
  const id = randomToken(15);
  const now = Date.now();
  await env.DB.batch([
    // tajnu veze nitko ne zna: vezom upravlja račun
    env.DB.prepare('INSERT INTO most_veze (id, tajna_hash, dog_id, sazetak, azurirano, kreirano) VALUES (?, ?, ?, ?, ?, ?)').bind(id, await sha256(randomToken(24)), dogId, red?.sazetak || null, now, now),
    env.DB.prepare('INSERT INTO racun_psi (racun, dog_id, most_veza) VALUES (?, ?, ?) ON CONFLICT (racun, dog_id) DO UPDATE SET most_veza = excluded.most_veza').bind(racunId, dogId, id),
  ]);
  return env.DB.prepare('SELECT * FROM most_veze WHERE id = ?').bind(id).first();
}

function cistiEmail(e) {
  e = String(e || '').trim().toLowerCase();
  return EMAIL_RE.test(e) && e.length <= 254 ? e : null;
}

async function potpisMaknimail(env, id, email) {
  return hmac(env.TAJNA, 'maknimail:' + id + ':' + email);
}

function mailOkvir(tijelo) {
  return `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#1c2b36;max-width:520px">${tijelo}</div>`;
}

async function mailDobrodoslice(req, env, { id, ime, email }, promjena = false) {
  const base = baseUrl(req, env);
  const makni = `${base}/makni-mail?id=${id}&s=${await potpisMaknimail(env, id, email)}`;
  const subject = promjena ? `Mail za račun ${ime} u Brodskim šapama` : `Dobrodošli u Brodske šape, ${ime}!`;
  const html = mailOkvir(`<p>${promjena ? `Ova adresa je upisana kao mail za račun <b>${esc(ime)}</b> u igri <b>Brodske šape</b>.` : `Napravljen je račun <b>${esc(ime)}</b> u igri <b>Brodske šape</b>. Napredak svih pasa sprema se na taj račun.`}</p>
<p>Na ovu adresu šaljemo link za novu lozinku kad je igrač zaboravi i, ako je uključeno, kratki tjedni pregled napretka. Ne šaljemo reklame.</p>
<p><a href="${base}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Igraj Brodske šape</a></p>
<p style="color:#666;font-size:13px">Ako ovo niste bili vi ili ne želite da je adresa na računu: <a href="${makni}">ukloni moj mail s računa</a>.<br>Pravila privatnosti: <a href="${base}/privatnost.html">${base}/privatnost.html</a></p>`);
  const text = `${promjena ? `Ova adresa je upisana kao mail za račun ${ime} u igri Brodske šape.` : `Napravljen je račun ${ime} u igri Brodske šape.`}
Adresu koristimo za link za novu lozinku i tjedni pregled napretka (može se isključiti).
Igra: ${base}
Ako ovo niste bili vi, uklonite mail s računa: ${makni}`;
  return { to: email, subject, html, text };
}

async function linkNoveLozinke(env, base, r) {
  const e = Date.now() + 60 * 60 * 1000;
  // potpis uključuje trenutnu lozinku: link vrijedi samo jednom i prestaje vrijediti kad se lozinka promijeni
  const s = await hmac(env.TAJNA, `nova:${r.id}:${e}:${r.lozinka}`);
  return `${base}/nova-lozinka?id=${r.id}&e=${e}&s=${s}`;
}

async function mailNoveLozinke(req, env, racuni) {
  const base = baseUrl(req, env);
  const linkovi = [];
  for (const r of racuni) linkovi.push({ ime: r.ime, link: await linkNoveLozinke(env, base, r) });
  const html = mailOkvir(`<p>Netko je zatražio novu lozinku za ${linkovi.length > 1 ? 'račune' : 'račun'} u igri <b>Brodske šape</b>.</p>
${linkovi.map((l) => `<p><a href="${l.link}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Nova lozinka za ${esc(l.ime)}</a></p>`).join('')}
<p>Link vrijedi sat vremena i može se iskoristiti samo jednom. Ako niste tražili novu lozinku, samo zanemarite ovaj mail. Stara lozinka i dalje vrijedi.</p>`);
  const text = `Nova lozinka za Brodske šape:\n${linkovi.map((l) => `${l.ime}: ${l.link}`).join('\n')}\nLink vrijedi sat vremena. Ako niste tražili novu lozinku, zanemarite ovaj mail.`;
  return { to: racuni[0].email, subject: 'Nova lozinka za Brodske šape', html, text };
}

async function novaLozinkaStranica(req, env, url) {
  if (!env.DB || !env.TAJNA) return html('<h1>Nije dostupno</h1>', 503);
  let id = url.searchParams.get('id') || '';
  let e = url.searchParams.get('e') || '';
  let s = url.searchParams.get('s') || '';
  let nova = '';
  let nova2 = '';
  if (req.method === 'POST') {
    const f = await req.formData();
    id = String(f.get('id') || '');
    e = String(f.get('e') || '');
    s = String(f.get('s') || '');
    nova = String(f.get('nova') || '');
    nova2 = String(f.get('nova2') || '');
  }
  const red = /^[A-Za-z0-9_-]{8,40}$/.test(id) ? await env.DB.prepare('SELECT id, ime, lozinka FROM racuni WHERE id = ?').bind(id).first() : null;
  const valja = red && Number(e) > Date.now() && sameStr(s, await hmac(env.TAJNA, `nova:${red.id}:${e}:${red.lozinka}`));
  if (!valja) return html('<h1>Link ne vrijedi</h1><p>Link je istekao ili je već iskorišten. U igri klikni „Zaboravio/la sam lozinku” i zatraži novi.</p>', 400);
  let greska = '';
  if (req.method === 'POST') {
    greska = losaLozinka(nova) || (nova !== nova2 ? 'Lozinke se ne podudaraju.' : '');
    if (!greska) {
      await env.DB.batch([
        env.DB.prepare('UPDATE racuni SET lozinka = ? WHERE id = ?').bind(await hashLozinke(env, nova, randomToken(12)), red.id),
        env.DB.prepare('DELETE FROM racun_sesije WHERE racun = ?').bind(red.id),
      ]);
      return html(`<h1>✅ Nova lozinka je spremljena</h1><p>Sada se u igri prijavi kao <b>${esc(red.ime)}</b> s novom lozinkom.</p><p><a href="${baseUrl(req, env)}">Natrag u igru</a></p>`);
    }
  }
  return html(`<h1>🔑 Nova lozinka</h1><p>Račun: <b>${esc(red.ime)}</b></p>
${greska ? `<p style="color:#c0392b">${esc(greska)}</p>` : ''}
<form method="post" action="/nova-lozinka">
<input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="e" value="${esc(e)}"><input type="hidden" name="s" value="${esc(s)}">
<p><input name="nova" type="password" placeholder="nova lozinka (barem 6 znakova)" autocomplete="new-password" required minlength="6" style="width:100%;padding:10px;font:inherit;box-sizing:border-box"></p>
<p><input name="nova2" type="password" placeholder="ponovi novu lozinku" autocomplete="new-password" required minlength="6" style="width:100%;padding:10px;font:inherit;box-sizing:border-box"></p>
<button type="submit">Spremi novu lozinku</button></form>`);
}

async function makniMail(req, env, url) {
  if (!env.DB || !env.TAJNA) return html('<h1>Nije dostupno</h1>', 503);
  const id = String(url.searchParams.get('id') || '');
  const s = String(url.searchParams.get('s') || '');
  const red = /^[A-Za-z0-9_-]{8,40}$/.test(id) ? await env.DB.prepare('SELECT id, email FROM racuni WHERE id = ?').bind(id).first() : null;
  if (!red?.email || !sameStr(s, await potpisMaknimail(env, red.id, red.email))) return html('<h1>Gotovo</h1><p>Ova adresa nije na tom računu.</p>');
  if (req.method !== 'POST') {
    return html(`<h1>Ukloni mail s računa</h1><p>Adresa <b>${esc(red.email)}</b> bit će uklonjena s računa u igri Brodske šape.</p><form method="post"><button type="submit">Ukloni mail</button></form>`);
  }
  await env.DB.prepare('UPDATE racuni SET email = NULL, zajednica = 0, zajednica_u = NULL WHERE id = ? AND email = ?').bind(red.id, red.email).run();
  return html('<h1>✅ Mail je uklonjen</h1><p>Na ovu adresu više nećemo slati poruke za taj račun.</p>');
}

// ---- Zajednica uz račun
async function potpisZajednice(env, svrha, id, email) {
  return hmac(env.TAJNA, `${svrha}:${id}:${email}`);
}

async function mailZajednice(req, env, { id, ime, email, odrasla }) {
  const base = baseUrl(req, env);
  const potvrdaLink = `${base}/zajednica-potvrda?id=${id}&s=${await potpisZajednice(env, 'zpotvrda', id, email)}`;
  const odjavaLink = `${base}/zajednica-odjava?id=${id}&s=${await potpisZajednice(env, 'zodjava', id, email)}`;
  const subject = odrasla ? `Potvrdi račun ${ime} i Zajednicu Brodskih šapa` : `Pristanak roditelja: ${ime} u Brodskim šapama`;
  const uvod = odrasla
    ? `<p>Bok ${esc(ime)}! Napravio/la si račun u igri <b>Brodske šape</b> i želiš se pridružiti <b>Zajednici Brodskih šapa</b> (novosti, nagrade i bonovi).</p>`
    : `<p>Poštovani,</p><p>igrač <b>${esc(ime)}</b> mlađi je od 16 godina, napravio je račun u igri <b>Brodske šape</b> i želi se pridružiti Zajednici Brodskih šapa. Za to je potreban vaš pristanak kao roditelja ili skrbnika.</p>`;
  const html = mailOkvir(`${uvod}
<p>Ako potvrdite, uz račun koristimo: ovu e-mail adresu, ime iz igre i napredak pasa u igri (razina, kosti, questovi, postignuća, posjećeni krajevi). Koristimo ih samo za popis igrača, nagrade i bonove te obavijesti o igri, popustima, azilima i psima za udomljavanje. Ne prodajemo ih i ne dijelimo s drugima.</p>
<p><a href="${potvrdaLink}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Potvrđujem</a></p>
<p>Na ovu adresu stiže i link za novu lozinku kad zatreba, te tjedni pregled napretka (može se isključiti u igri).</p>
<p style="color:#666;font-size:13px">Ako ovo niste bili vi, zanemarite poruku. Izlazak iz Zajednice u bilo kojem trenutku: <a href="${odjavaLink}">${odjavaLink}</a><br>Pravila privatnosti: <a href="${base}/privatnost.html">${base}/privatnost.html</a></p>`);
  const text = `${odrasla ? `Bok ${ime}!` : `Igrač ${ime} (mlađi od 16) traži pristanak roditelja za Zajednicu Brodskih šapa.`}
Potvrda: ${potvrdaLink}
Ako ovo niste bili vi, zanemarite poruku.
Izlazak iz Zajednice: ${odjavaLink}
Privatnost: ${base}/privatnost.html`;
  return { to: email, subject, html, text };
}

async function racunIzLinka(env, url, svrha) {
  const id = String(url.searchParams.get('id') || '');
  const s = String(url.searchParams.get('s') || '');
  const red = /^[A-Za-z0-9_-]{8,40}$/.test(id) ? await env.DB.prepare('SELECT id, ime, email, zajednica FROM racuni WHERE id = ?').bind(id).first() : null;
  if (!red?.email || !sameStr(s, await potpisZajednice(env, svrha, red.id, red.email))) return null;
  return red;
}

async function zajednicaPotvrda(req, env, url) {
  if (!env.DB || !env.TAJNA) return html('<h1>Nije dostupno</h1>', 503);
  const red = await racunIzLinka(env, url, 'zpotvrda');
  if (!red) return html('<h1>Link nije ispravan</h1><p>Možda je mail na računu u međuvremenu promijenjen. U igri otvori ⚙️ Račun i ponovno se pridruži Zajednici.</p>', 400);
  if (red.zajednica === 0) return html('<h1>Prijava je povučena</h1><p>Račun više nije u Zajednici. Pridružiti se možeš u igri: ⚙️ Račun.</p>');
  if (red.zajednica !== 2) await env.DB.prepare('UPDATE racuni SET zajednica = 2, zajednica_u = ? WHERE id = ?').bind(Date.now(), red.id).run();
  return html(`<h1>✅ Dobrodošli u Zajednicu!</h1><p>Račun <b>${esc(red.ime)}</b> je u Zajednici Brodskih šapa. Hvala!</p><p><a href="${baseUrl(req, env)}">Natrag u igru</a></p>`);
}

async function zajednicaOdjava(req, env, url) {
  if (!env.DB || !env.TAJNA) return html('<h1>Nije dostupno</h1>', 503);
  const red = await racunIzLinka(env, url, 'zodjava');
  if (!red) return html('<h1>Link nije ispravan</h1>', 400);
  if (req.method !== 'POST') return html(`<h1>Izlazak iz Zajednice</h1><p>Račun <b>${esc(red.ime)}</b> više neće biti u Zajednici Brodskih šapa (bez novosti, nagrada i bonova). Račun i napredak u igri ostaju.</p><form method="post"><button type="submit">Izađi iz Zajednice</button></form>`);
  await env.DB.prepare('UPDATE racuni SET zajednica = 0, zajednica_u = NULL WHERE id = ?').bind(red.id).run();
  return html('<h1>✅ Izašli ste iz Zajednice</h1><p>Račun i napredak u igri ostaju. Ponovno se pridružiti možeš u igri: ⚙️ Račun.</p>');
}

// ---- tjedni mail s napretkom
// Cron radi svaki dan; svaki dan pošalje dio računa kojima je prošlo 7 dana (Gmail ograničenje ~100 mailova dnevno).
const TJEDNO_DNEVNO = 40;
// racuni.tjedno: 0 = ne šalji, 1 = na hrvatskom, 2 = na engleskom
const TJEDNO_EN = 2;
const tjednoZa = (env) => (env.JEZIK === 'en' ? TJEDNO_EN : 1);
const DOG_IMENA = { roxy: 'Roxy', mo: 'Mo', koda: 'Koda', rexe: 'Rexe', balto: 'Balto', moj: 'Moj pas' };

async function potpisTjedno(env, id) {
  return hmac(env.TAJNA, 'bez-tjednog:' + id);
}

async function tjedniMailovi(env) {
  if (!env.TAJNA || !(env.APPS_SCRIPT_URL || env.RESEND_API_KEY)) return;
  const sad = Date.now();
  const { results } = await env.DB.prepare('SELECT id, ime, email, tjedno, tjedno_u, tjedno_sazetak FROM racuni WHERE tjedno > 0 AND email IS NOT NULL AND (tjedno_u IS NULL OR tjedno_u < ?) ORDER BY tjedno_u LIMIT ?')
    .bind(sad - 7 * DAN + 2 * 60 * 60 * 1000, TJEDNO_DNEVNO)
    .all();
  const base = (env.JAVNI_URL || '').replace(/\/$/, '');
  for (const r of results) {
    const { results: psi } = await env.DB.prepare('SELECT dog_id, sazetak, azurirano FROM racun_psi WHERE racun = ? AND sazetak IS NOT NULL').bind(r.id).all();
    let prije = {};
    try {
      prije = JSON.parse(r.tjedno_sazetak || '{}') || {};
    } catch {}
    const sada = {};
    const redovi = [];
    let igrao = false;
    for (const p of psi) {
      const s = procitajSazetak(p.sazetak);
      if (!s?.started) continue;
      const st = prije[p.dog_id] || {};
      const novo = { level: s.level || 1, quests: s.questsDone || 0, bones: s.bones || 0, ach: (s.achievements || []).length };
      sada[p.dog_id] = novo;
      const tjedan = (p.azurirano || 0) > sad - 7 * DAN;
      if (tjedan) igrao = true;
      const razlika = [];
      if (st.level != null && novo.level > st.level) razlika.push(`+${novo.level - st.level} razina`);
      if (st.quests != null && novo.quests > st.quests) razlika.push(`+${novo.quests - st.quests} questova`);
      if (st.ach != null && novo.ach > st.ach) razlika.push(`+${novo.ach - st.ach} postignuća`);
      if (st.bones != null && novo.bones !== st.bones) razlika.push(`${novo.bones > st.bones ? '+' : ''}${novo.bones - st.bones} kostiju`);
      redovi.push({ pas: DOG_IMENA[p.dog_id] || p.dog_id, s, razlika, tjedan });
    }
    // ništa za javiti (još nije igrao ni s jednim psom): samo pomakni datum
    if (redovi.length) {
      const bez = `${base}/bez-tjednog?id=${r.id}&s=${await potpisTjedno(env, r.id)}`;
      const lista = redovi
        .map((x) => `<li><b>${esc(x.pas)}</b>: razina ${x.s.level} (${esc(x.s.levelName || '')}), ${x.s.questsDone}/${x.s.questsTotal} questova, ${x.s.bones} 🦴, ${(x.s.achievements || []).length} postignuća${x.razlika.length ? `<br><span style="color:#2e7d32">ovaj tjedan: ${esc(x.razlika.join(', '))}</span>` : ''}</li>`)
        .join('');
      const uvod = igrao ? `Evo što su psi računa <b>${esc(r.ime)}</b> napravili ovaj tjedan u igri <b>Brodske šape</b>:` : `Psi računa <b>${esc(r.ime)}</b> ovaj tjedan su odmarali. Ovo je stanje u igri <b>Brodske šape</b>:`;
      const html = mailOkvir(`<p>${uvod}</p><ul>${lista}</ul>
<p><a href="${base}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Nastavi igrati</a></p>
<p style="color:#666;font-size:13px">Ne želiš ove mailove? <a href="${bez}">Isključi tjedni pregled</a> (ili u igri: ⚙️ Račun).</p>`);
      const text = `${igrao ? 'Napredak ovaj tjedan' : 'Stanje'} za račun ${r.ime} (Brodske šape):\n${redovi.map((x) => `- ${x.pas}: razina ${x.s.level}, ${x.s.questsDone}/${x.s.questsTotal} questova, ${x.s.bones} kostiju${x.razlika.length ? ` (ovaj tjedan: ${x.razlika.join(', ')})` : ''}`).join('\n')}\nIgra: ${base}\nIsključi tjedni pregled: ${bez}`;
      const ok = await posaljiMail({ ...env, JEZIK: r.tjedno === TJEDNO_EN ? 'en' : 'hr' }, { to: r.email, subject: igrao ? `Tjedan u Brodskim šapama: ${r.ime}` : `Psi te čekaju u Brodskim šapama, ${r.ime}`, html, text });
      if (!ok) break; // mail ne radi (npr. dnevno ograničenje): nastavi sutra
    }
    await env.DB.prepare('UPDATE racuni SET tjedno_u = ?, tjedno_sazetak = ? WHERE id = ?').bind(sad, JSON.stringify(sada), r.id).run();
  }
}

async function bezTjednog(req, env, url) {
  if (!env.DB || !env.TAJNA) return html('<h1>Nije dostupno</h1>', 503);
  const id = String(url.searchParams.get('id') || '');
  const s = String(url.searchParams.get('s') || '');
  if (!/^[A-Za-z0-9_-]{8,40}$/.test(id) || !sameStr(s, await potpisTjedno(env, id))) return html('<h1>Link ne vrijedi</h1>', 400);
  // GET samo pita (skeneri linkova u mailu ne smiju sami isključiti)
  if (req.method !== 'POST') return html('<h1>Tjedni pregled napretka</h1><p>Isključiti tjedne mailove s napretkom za ovaj račun?</p><form method="post"><button type="submit">Isključi</button></form>');
  await env.DB.prepare('UPDATE racuni SET tjedno = 0 WHERE id = ?').bind(id).run();
  return html('<h1>✅ Isključeno</h1><p>Više nećemo slati tjedni pregled. Uključiti ga možeš u igri: ⚙️ Račun.</p>');
}

/**
 * Lozinka računa upisuje se samo na stranici koju poslužuje ovaj Worker. Preglednik uz zahtjev s druge
 * stranice (npr. s tuđeg Node servera) uvijek šalje Origin, a stranica ga ne može promijeniti.
 */
function naSluzbenojAdresi(req, env, url) {
  const o = req.headers.get('origin');
  return !o || o === url.origin || o === baseUrl(req, env) || env.DEV === '1';
}

async function racun(req, env, url, ctx) {
  if (!env.DB || !env.TAJNA) return json({ error: 'Računi još nisu uključeni na ovom serveru.' }, 503);
  const p = url.pathname;
  let b = {};
  if (req.method === 'POST' || req.method === 'DELETE') {
    try {
      b = await readJson(req, p === '/api/racun/napredak' ? NAPREDAK_MAX + 40000 : p === '/api/racun/mojpas/analiza' ? MOJ_SLIKE_MAX * 3 + 2000 : 8192);
    } catch {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
  }

  // ---- novi račun i prijava
  if (p === '/api/racun/novi' && req.method === 'POST') {
    const ime = cistoIme(b.ime);
    if (!IME_RE.test(ime)) return json({ error: 'Korisničko ime ima 3 do 16 znakova: slova, brojke, razmak, točka, crtica.' }, 400);
    const kljuc = kljucImena(ime);
    if (kljuc.length < 3) return json({ error: 'Korisničko ime je prekratko.' }, 400);
    if (!imeUredu(ime)) return json({ error: ZABRANA_IME }, 400);
    const lose = losaLozinka(b.lozinka);
    if (lose) return json({ error: lose }, 400);
    const email = cistiEmail(b.email);
    if (!email) return json({ error: 'Upiši ispravnu e-mail adresu (svoju ili od roditelja). Trebat će ako zaboraviš lozinku.' }, 400);
    const ipk = await ipKljuc(req, env, 'racunnovi');
    if (await ograniceno(env, ipk, NOVIH_PO_MREZI, 60 * 60 * 1000)) return json({ error: 'Previše novih računa s ove mreže. Pokušaj za sat vremena.' }, 429);
    if (await env.DB.prepare('SELECT 1 FROM racuni WHERE ime_kljuc = ?').bind(kljuc).first()) return json({ error: 'To korisničko ime je zauzeto. Odaberi drugo.', zauzeto: true }, 409);
    const id = randomToken(15);
    try {
      await env.DB.prepare('INSERT INTO racuni (id, ime, ime_kljuc, lozinka, kreirano, prijava_u, ip_hash, email, tjedno, tjedno_u, zajednica, odrasla) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, ime, kljuc, await hashLozinke(env, b.lozinka, randomToken(12)), Date.now(), Date.now(), ipk, email, b.tjedno === false ? 0 : tjednoZa(env), Date.now(), b.zajednica ? 1 : 0, b.zajednica ? (b.odrasla ? 1 : 0) : null)
        .run();
    } catch {
      return json({ error: 'To korisničko ime je zauzeto. Odaberi drugo.', zauzeto: true }, 409);
    }
    const token = await novaSesija(env, id, b.uredaj);
    // uz Zajednicu: mail s potvrdom (privola, za mlađe od 16 roditelj); inače samo dobrodošlica
    const mail = !!b.zajednica || !(await ograniceno(env, 'mail:dobrodoslica', DOBRODOSLICA_DNEVNO, DAN));
    if (mail) ctx?.waitUntil(posaljiMail(env, b.zajednica ? await mailZajednice(req, env, { id, ime, email, odrasla: !!b.odrasla }) : await mailDobrodoslice(req, env, { id, ime, email })));
    return json({ ok: true, mail, token, racun: { id, ime } });
  }
  if (p === '/api/racun/prijava' && req.method === 'POST') {
    const kljuc = kljucImena(cistoIme(b.ime));
    if (await ograniceno(env, await ipKljuc(req, env, 'racunprijava'), PRIJAVA_PO_MREZI, 10 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pričekaj 10 minuta.' }, 429);
    if (await ograniceno(env, 'prijava:' + (await hmac(env.TAJNA, kljuc)).slice(0, 22), 10, 10 * 60 * 1000)) return json({ error: 'Previše krivih pokušaja za ovaj račun. Pričekaj 10 minuta.' }, 429);
    const red = kljuc ? await env.DB.prepare('SELECT * FROM racuni WHERE ime_kljuc = ?').bind(kljuc).first() : null;
    if (!red || !(await provjeriLozinku(env, b.lozinka, red.lozinka))) return json({ error: 'Krivo korisničko ime ili lozinka.' }, 401);
    await env.DB.prepare('UPDATE racuni SET prijava_u = ? WHERE id = ?').bind(Date.now(), red.id).run();
    const token = await novaSesija(env, red.id, b.uredaj);
    return json({ ok: true, token, racun: { id: red.id, ime: red.ime } });
  }
  // zaboravljena lozinka: link za novu lozinku na mail računa (odgovor je uvijek isti, da se ne vidi tko ima račun)
  if (p === '/api/racun/zaboravljena' && req.method === 'POST') {
    const upis = String(b.ime || '').trim();
    if (!upis) return json({ error: 'Upiši korisničko ime ili mail.' }, 400);
    if (await ograniceno(env, await ipKljuc(req, env, 'racunzab'), 6, 30 * 60 * 1000)) return json({ error: 'Previše zahtjeva. Pokušaj za pola sata.' }, 429);
    const email = cistiEmail(upis);
    const { results } = email
      ? await env.DB.prepare('SELECT id, ime, email, lozinka FROM racuni WHERE email = ? LIMIT 10').bind(email).all()
      : await env.DB.prepare('SELECT id, ime, email, lozinka FROM racuni WHERE ime_kljuc = ?').bind(kljucImena(cistoIme(upis))).all();
    const s = results.filter((r) => r.email);
    if (s.length && !(await ograniceno(env, 'zab:' + s[0].email, 3, 60 * 60 * 1000))) ctx?.waitUntil(posaljiMail(env, await mailNoveLozinke(req, env, s)));
    return json({ ok: true, poruka: 'Ako taj račun ima upisan mail, poslali smo na njega link za novu lozinku. Pogledaj i mapu neželjene pošte.' });
  }
  // server igre provjerava ulaznicu igrača (bez tokena: ulaznica je potpisana)
  if (p === '/api/racun/provjeri' && req.method === 'POST') {
    const d = await procitajUlaznicu(env, b.ulaznica);
    if (!d) return json({ error: 'Prijava nije valjana. Prijavi se ponovno.' }, 401);
    return json({ ok: true, racun: d.r, ime: d.i, soba: d.s });
  }

  // ---- sve ostalo traži prijavu
  const ja = await racunIzTokena(req, env);
  if (!ja) return json({ error: 'Prijava je istekla. Prijavi se ponovno.', odjava: true }, 401);

  if (p === '/api/racun/ja' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT dog_id, sazetak, azurirano, most_veza FROM racun_psi WHERE racun = ?').bind(ja.id).all();
    const psi = {};
    for (const r of results) {
      const s = procitajSazetak(r.sazetak);
      if (s || r.azurirano) psi[r.dog_id] = { ...(s || {}), updated: r.azurirano || 0 };
    }
    const em = await env.DB.prepare('SELECT email, tjedno, zajednica, odrasla FROM racuni WHERE id = ?').bind(ja.id).first();
    return json({ racun: { id: ja.id, ime: ja.ime, kreirano: ja.kreirano, email: em?.email || '', tjedno: !!em?.tjedno, zajednica: em?.zajednica || 0, odrasla: em?.odrasla == null ? null : !!em.odrasla }, psi });
  }
  // cijeli napredak svih pasa (kopija na Google Drive ili u datoteku)
  if (p === '/api/racun/izvoz' && req.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT dog_id, data, azurirano FROM racun_psi WHERE racun = ? AND data IS NOT NULL').bind(ja.id).all();
    const psi = {};
    for (const r of results) {
      try {
        psi[r.dog_id] = { name: ja.ime, data: JSON.parse(r.data), updated: r.azurirano || 0 };
      } catch {}
    }
    return json({ ime: ja.ime, psi });
  }
  // Zajednica Brodskih šapa: novosti, nagrade i bonovi (privola potvrđena mailom)
  if (p === '/api/racun/zajednica' && req.method === 'POST') {
    const red = await env.DB.prepare('SELECT email FROM racuni WHERE id = ?').bind(ja.id).first();
    if (!b.da) {
      await env.DB.prepare('UPDATE racuni SET zajednica = 0, zajednica_u = NULL WHERE id = ?').bind(ja.id).run();
      return json({ ok: true, zajednica: 0 });
    }
    if (!red?.email) return json({ error: 'Za Zajednicu prvo dodaj mail na račun.' }, 400);
    if (await ograniceno(env, 'zajednica:' + ja.id, 4, 60 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pokušaj za sat vremena.' }, 429);
    await env.DB.prepare('UPDATE racuni SET zajednica = 1, odrasla = ?, zajednica_u = NULL WHERE id = ?').bind(b.odrasla ? 1 : 0, ja.id).run();
    ctx?.waitUntil(posaljiMail(env, await mailZajednice(req, env, { id: ja.id, ime: ja.ime, email: red.email, odrasla: !!b.odrasla })));
    return json({ ok: true, zajednica: 1 });
  }
  if (p === '/api/racun/tjedno' && req.method === 'POST') {
    await env.DB.prepare('UPDATE racuni SET tjedno = ? WHERE id = ?').bind(b.da ? tjednoZa(env) : 0, ja.id).run();
    return json({ ok: true, tjedno: !!b.da });
  }
  if (p === '/api/racun/odjava' && req.method === 'POST') {
    if (b.svugdje) await env.DB.prepare('DELETE FROM racun_sesije WHERE racun = ?').bind(ja.id).run();
    else await env.DB.prepare('DELETE FROM racun_sesije WHERE hash = ?').bind(ja.sesija).run();
    return json({ ok: true });
  }
  if (p === '/api/racun/lozinka' && req.method === 'POST') {
    const red = await env.DB.prepare('SELECT lozinka FROM racuni WHERE id = ?').bind(ja.id).first();
    if (await ograniceno(env, 'lozinka:' + ja.id, 8, 10 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pričekaj 10 minuta.' }, 429);
    if (!red || !(await provjeriLozinku(env, b.stara, red.lozinka))) return json({ error: 'Stara lozinka nije točna.' }, 401);
    const lose = losaLozinka(b.nova);
    if (lose) return json({ error: lose }, 400);
    await env.DB.batch([
      env.DB.prepare('UPDATE racuni SET lozinka = ? WHERE id = ?').bind(await hashLozinke(env, b.nova, randomToken(12)), ja.id),
      // odjavi sve druge uređaje
      env.DB.prepare('DELETE FROM racun_sesije WHERE racun = ? AND hash != ?').bind(ja.id, ja.sesija),
    ]);
    return json({ ok: true });
  }
  if (p === '/api/racun/email' && req.method === 'POST') {
    const red = await env.DB.prepare('SELECT lozinka, zajednica, odrasla FROM racuni WHERE id = ?').bind(ja.id).first();
    if (await ograniceno(env, 'lozinka:' + ja.id, 8, 10 * 60 * 1000)) return json({ error: 'Previše pokušaja. Pričekaj 10 minuta.' }, 429);
    if (!red || !(await provjeriLozinku(env, b.lozinka, red.lozinka))) return json({ error: 'Lozinka nije točna.' }, 401);
    const email = cistiEmail(b.email);
    if (!email) return json({ error: 'Upiši ispravnu e-mail adresu.' }, 400);
    // novi mail mora ponovno potvrditi Zajednicu
    await env.DB.prepare('UPDATE racuni SET email = ?, zajednica = CASE WHEN zajednica > 0 THEN 1 ELSE 0 END WHERE id = ?').bind(email, ja.id).run();
    ctx?.waitUntil(posaljiMail(env, red.zajednica > 0 ? await mailZajednice(req, env, { id: ja.id, ime: ja.ime, email, odrasla: !!red.odrasla }) : await mailDobrodoslice(req, env, { id: ja.id, ime: ja.ime, email }, true)));
    return json({ ok: true, email });
  }
  if (p === '/api/racun' && req.method === 'DELETE') {
    const red = await env.DB.prepare('SELECT lozinka FROM racuni WHERE id = ?').bind(ja.id).first();
    if (!red || !(await provjeriLozinku(env, b.lozinka, red.lozinka))) return json({ error: 'Lozinka nije točna.' }, 401);
    const { results } = await env.DB.prepare('SELECT most_veza FROM racun_psi WHERE racun = ? AND most_veza IS NOT NULL').bind(ja.id).all();
    const st = [];
    for (const r of results) {
      st.push(env.DB.prepare('DELETE FROM most_tokeni WHERE veza = ?').bind(r.most_veza));
      st.push(env.DB.prepare('DELETE FROM most_kodovi WHERE veza = ?').bind(r.most_veza));
      st.push(env.DB.prepare('DELETE FROM most_veze WHERE id = ?').bind(r.most_veza));
    }
    st.push(env.DB.prepare('DELETE FROM racun_psi WHERE racun = ?').bind(ja.id));
    await tablicaGranica(env);
    st.push(env.DB.prepare('DELETE FROM racun_granica WHERE racun = ?').bind(ja.id));
    st.push(env.DB.prepare('DELETE FROM racun_sesije WHERE racun = ?').bind(ja.id));
    st.push(env.DB.prepare('DELETE FROM racuni WHERE id = ?').bind(ja.id));
    await env.DB.batch(st);
    await ostaviBezRacuna(env, ja.id).catch((e) => console.error('sklonista', e));
    await podrskaBezRacuna(env, ja.id).catch((e) => console.error('podrska', e));
    return json({ ok: true });
  }

  // ---- „Moj pas”: izgled psa iz fotografija (spremljen u napretku psa „moj”, polje mojPas)
  if (p === '/api/racun/mojpas' && req.method === 'GET') {
    const red = await env.DB.prepare("SELECT json_extract(data, '$.mojPas') AS iz FROM racun_psi WHERE racun = ? AND dog_id = 'moj'").bind(ja.id).first();
    let izgled = null;
    try {
      izgled = red?.iz ? cistiMojPas(JSON.parse(red.iz)) : null;
    } catch {}
    return json({ ok: true, izgled });
  }
  if (p === '/api/racun/mojpas' && req.method === 'POST') {
    const izgled = cistiMojPas(b.izgled);
    if (!izgled) return json({ error: 'Neispravan opis psa.' }, 400);
    if (await ograniceno(env, 'mojpas:' + ja.id, 40, 60 * 60 * 1000)) return json({ error: 'Previše spremanja. Pokušaj kasnije.' }, 429);
    const txt = JSON.stringify(izgled);
    await env.DB.prepare("INSERT INTO racun_psi (racun, dog_id, data) VALUES (?, 'moj', json_object('mojPas', json(?))) ON CONFLICT (racun, dog_id) DO UPDATE SET data = json_set(COALESCE(data, '{}'), '$.mojPas', json(?))")
      .bind(ja.id, txt, txt)
      .run();
    return json({ ok: true, izgled });
  }
  if (p === '/api/racun/mojpas/analiza' && req.method === 'POST') return await mojPasAnaliza(env, ja, b);

  const dogId = DOG_IDS.includes(b.dogId) ? b.dogId : null;

  // ---- početak igre: preuzmi napredak psa, postani jedina igra koja smije spremati, dobij ulaznicu
  if (p === '/api/racun/igra' && req.method === 'POST') {
    if (!dogId) return json({ error: 'Nepoznat pas.' }, 400);
    const soba = KOD_RE.test(String(b.soba || '')) ? String(b.soba) : '';
    const igra = randomToken(15);
    const now = Date.now();
    // u jednom potezu: tko je igrao zadnji i što je spremio, pa pravo spremanja prelazi na ovu igru
    const [prije] = await env.DB.batch([
      env.DB.prepare('SELECT data, azurirano, igra FROM racun_psi WHERE racun = ? AND dog_id = ?').bind(ja.id, dogId),
      env.DB.prepare('INSERT INTO racun_psi (racun, dog_id, igra, igra_u) VALUES (?, ?, ?, ?) ON CONFLICT (racun, dog_id) DO UPDATE SET igra = excluded.igra, igra_u = excluded.igra_u').bind(ja.id, dogId, igra, now),
    ]);
    const red = prije.results?.[0];
    let data = null;
    try {
      data = red?.data ? JSON.parse(red.data) : null;
    } catch {}
    return json({ ok: true, igra, data, azurirano: red?.azurirano || 0, zadnjaIgra: red?.igra || '', ulaznica: await ulaznica(env, ja, soba), ime: ja.ime, most: await stanjeMosta(env, await vezaRacuna(env, ja.id, dogId, false)) });
  }
  // nova ulaznica (ponovno spajanje na isti ili drugi server)
  if (p === '/api/racun/ulaznica' && req.method === 'POST') {
    const soba = KOD_RE.test(String(b.soba || '')) ? String(b.soba) : '';
    return json({ ok: true, ulaznica: await ulaznica(env, ja, soba) });
  }
  if (p === '/api/racun/napredak' && req.method === 'POST') {
    if (!dogId) return json({ error: 'Nepoznat pas.' }, 400);
    const data = b.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'Neispravan napredak.' }, 400);
    const txt = JSON.stringify(data);
    if (txt.length > NAPREDAK_MAX) return json({ error: 'Napredak je prevelik.' }, 413);
    const sz = cistiSazetak(dogId, ja.ime, b.sazetak);
    const now = Date.now();
    if (b.uvoz) {
      // prijenos starog napretka iz datoteke ili sa starog servera
      if (await ograniceno(env, 'uvoz:' + ja.id, 20, 60 * 60 * 1000)) return json({ error: 'Previše uvoza. Pokušaj kasnije.' }, 429);
      if (!prijenosMoguc(data)) return json({ error: 'Taj napredak nije moguć u igri, pa ga račun ne prima.' }, 422);
      await env.DB.prepare('INSERT INTO racun_psi (racun, dog_id, data, sazetak, azurirano) VALUES (?, ?, ?, ?, ?) ON CONFLICT (racun, dog_id) DO UPDATE SET data = excluded.data, sazetak = excluded.sazetak, azurirano = excluded.azurirano, igra = NULL')
        .bind(ja.id, dogId, txt, sz, now)
        .run();
      await zapisiPocetak(env, ja.id, dogId, stanjeNapretka(data), now);
    } else {
      const igra = String(b.igra || '');
      if (!IGRA_RE.test(igra)) return json({ error: 'Neispravna igra.' }, 400);
      // stari napredak sa svijeta u koji je igrač upravo ušao (b.prijenos) prima se kao uvoz
      if (b.prijenos && prijenosMoguc(data) && !(await ograniceno(env, 'uvoz:' + ja.id, 20, 60 * 60 * 1000))) await zapisiPocetak(env, ja.id, dogId, stanjeNapretka(data), now);
      else if (!(await unutarGranice(env, ja.id, dogId, data, now))) return json({ error: 'Pas je u kratko vrijeme dobio previše XP-a ili kostiju. Napredak je sačuvan na ovom uređaju, a na račun će se spremiti kasnije.', granica: true }, 422);
      const r = await env.DB.prepare('UPDATE racun_psi SET data = ?, sazetak = COALESCE(?, sazetak), azurirano = ? WHERE racun = ? AND dog_id = ? AND igra = ?').bind(txt, sz, now, ja.id, dogId, igra).run();
      if (!r.meta?.changes) return json({ error: 'S ovim psom tvog računa sada se igra na drugom mjestu. Napredak odavde se više ne sprema.', drugdje: true }, 409);
    }
    if (sz) await env.DB.prepare('UPDATE most_veze SET sazetak = ?, azurirano = ? WHERE id = (SELECT most_veza FROM racun_psi WHERE racun = ? AND dog_id = ?)').bind(sz, now, ja.id, dogId).run();
    return json({ ok: true, azurirano: now });
  }
  // Šapa po šapa: veza je na računu (radi na svakom serveru)
  if (p === '/api/racun/most' && req.method === 'POST') {
    if (!dogId) return json({ error: 'Nepoznat pas.' }, 400);
    const radnja = String(b.radnja || '');
    if (radnja === 'kod') {
      if (await ograniceno(env, 'mostkod:' + ja.id, 12, 10 * 60 * 1000)) return json({ error: 'Previše kodova. Pričekaj par minuta.' }, 429);
      const v = await vezaRacuna(env, ja.id, dogId, true);
      const k = await izdajKod(env, v.id);
      if (!k) return json({ error: 'Kod trenutno nije moguće napraviti. Pokušaj ponovno.' }, 503);
      return json({ ok: true, ...k, linked: (await brojTokena(env, v.id)) > 0 });
    }
    const v = await vezaRacuna(env, ja.id, dogId, false);
    if (radnja === 'sync') {
      return json({ ok: true, ...(await stanjeMosta(env, v)) });
    }
    if (radnja === 'potvrda') {
      if (!v) return json({ ok: true });
      const ids = new Set((Array.isArray(b.ids) ? b.ids : []).slice(0, 100).map(String));
      let lista = [];
      try {
        lista = JSON.parse(v.nagrade || '[]');
      } catch {}
      await env.DB.prepare('UPDATE most_veze SET nagrade = ? WHERE id = ?').bind(JSON.stringify(lista.filter((r) => !ids.has(String(r.id)))), v.id).run();
      return json({ ok: true });
    }
    if (radnja === 'prekini') {
      if (v) {
        await env.DB.batch([env.DB.prepare('DELETE FROM most_tokeni WHERE veza = ?').bind(v.id), env.DB.prepare('DELETE FROM most_kodovi WHERE veza = ?').bind(v.id), env.DB.prepare("UPDATE most_veze SET nagrade = '[]' WHERE id = ?").bind(v.id)]);
      }
      return json({ ok: true });
    }
    return json({ error: 'Nepoznata radnja.' }, 400);
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

// „Moj pas”: model na Workers AI (besplatnih 10 000 neurona dnevno) pogleda fotografije i opiše psa.
// Fotografije se nigdje ne spremaju. Boje dodatno uzima preglednik izravno s fotografija (mojpas.js).
// Mistral Small 3.1 je pod licencom Apache 2.0 (bez ograničenja za EU, za razliku od Llame s vidom).
const MOJ_MODEL = '@cf/mistralai/mistral-small-3.1-24b-instruct';
const MOJ_SLIKE_MAX = 260000; // jedna fotografija kao data URL (preglednik je smanji na 512 px)
const MOJ_DNEVNO_RACUN = 12;
const MOJ_DNEVNO_SVI = 120; // ~3 fotografije × ~22 neurona: ostaje ispod besplatnih 10 000 neurona dnevno
async function mojPasAnaliza(env, ja, b) {
  if (!env.AI) return json({ error: 'Prepoznavanje s fotografija nije uključeno na ovom serveru.', bezAi: true }, 503);
  const slike = (Array.isArray(b.slike) ? b.slike : []).filter((s) => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) && s.length <= MOJ_SLIKE_MAX).slice(0, 3);
  if (!slike.length) return json({ error: 'Pošalji barem jednu fotografiju psa.' }, 400);
  if (await ograniceno(env, 'mojai:' + ja.id, MOJ_DNEVNO_RACUN, DAN)) return json({ error: 'Danas si već puno puta prepoznavao/la psa. Pokušaj sutra ili uredi psa ručno.', bezAi: true }, 429);
  if (await ograniceno(env, 'mojai:svi', MOJ_DNEVNO_SVI, DAN)) return json({ error: 'Prepoznavanje je za danas potrošeno za sve igrače. Pokušaj sutra ili uredi psa ručno.', bezAi: true }, 429);
  const odgovori = await Promise.all(
    slike.map(async (url) => {
      try {
        const r = await env.AI.run(MOJ_MODEL, {
          messages: [{ role: 'user', content: [{ type: 'text', text: AI_UPIT }, { type: 'image_url', image_url: { url } }] }],
          max_tokens: 400,
          temperature: 0.1,
        });
        return procitajAi(r?.response ?? r?.choices?.[0]?.message?.content);
      } catch (e) {
        console.log('mojpas ai', e?.message || e);
        return null;
      }
    })
  );
  const dobri = odgovori.filter(Boolean);
  if (!dobri.length) return json({ error: 'Prepoznavanje trenutno ne radi. Pokušaj kasnije ili uredi psa ručno.', bezAi: true }, 502);
  const ai = spojiAi(dobri);
  if (!ai) return json({ ok: true, pas: false });
  return json({ ok: true, pas: true, ai });
}

// autor igre može postaviti novu lozinku računa (igrač je zaboravio lozinku, računi nemaju mail)
async function adminLozinka(req, env) {
  if (!env.DB || !env.TAJNA || !env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  if (!m || !sameStr(m[1], env.ADMIN_KLJUC)) return json({ error: 'Krivi ključ.' }, 401);
  let b;
  try {
    b = await readJson(req);
  } catch {
    return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  const lose = losaLozinka(b.nova);
  if (lose) return json({ error: lose }, 400);
  const red = await env.DB.prepare('SELECT id FROM racuni WHERE ime_kljuc = ?').bind(kljucImena(cistoIme(b.ime))).first();
  if (!red) return json({ error: 'Nema tog računa.' }, 404);
  await env.DB.batch([
    env.DB.prepare('UPDATE racuni SET lozinka = ? WHERE id = ?').bind(await hashLozinke(env, b.nova, randomToken(12)), red.id),
    env.DB.prepare('DELETE FROM racun_sesije WHERE racun = ?').bind(red.id),
  ]);
  return json({ ok: true });
}
