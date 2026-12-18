// Brodske šape — Cloudflare Worker (besplatni plan).
//  • poslužuje igru iz ../public (statične datoteke, besplatno i bez ograničenja prometa)
//  • /signal/KOD      sobe za spajanje igrača (WebRTC signaling, Durable Object "Soba")
//  • /api/ice          STUN/TURN poslužitelji za WebRTC
//  • /api/zajednica/*  dobrovoljna prijava na novosti + napredak igrača (D1)
//  • /potvrda, /odjava potvrda maila i odjava (brisanje podataka)
//  • /api/admin/igraci.csv  popis potvrđenih igrača za autora igre
//  • /api/prijedlozi  bug, ideja ili prijedlog iz igre → D1 + GitHub issue (tajna GITHUB_TOKEN)
import { DurableObject } from 'cloudflare:workers';

const VERZIJA = '1.5.1';
const PRISTANAK_VERZIJA = '2026-12-18';
const DOG_IDS = ['roxy', 'mo', 'koda', 'rexe', 'balto'];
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
h1{margin-top:0;font-size:24px}a{color:#1d6fb8}button{font:inherit;padding:10px 18px;border-radius:10px;border:0;background:#d9452b;color:#fff;cursor:pointer}</style>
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

// ---------------------------------------------------------------- Worker
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const p = url.pathname;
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
          version: VERZIJA,
          zajednica: !!(env.DB && env.TAJNA),
          prijedlozi: !!env.DB,
          github: !!env.GITHUB_TOKEN,
          googleClientId: env.GOOGLE_CLIENT_ID || '',
        });
      }
      if (p === '/api/ice' && req.method === 'GET') return json({ iceServers: await iceServers(env) });

      if (p.startsWith('/api/zajednica')) return await zajednica(req, env, url);
      if (p === '/potvrda') return await potvrda(req, env, url);
      if (p === '/odjava') return await odjava(req, env, url);
      if (p === '/api/admin/igraci.csv') return await adminCsv(req, env, url);
      if (p === '/api/prijedlozi' && req.method === 'POST') return await noviPrijedlog(req, env, ctx);
      if (p === '/api/admin/prijedlozi.json') return await adminPrijedlozi(req, env, url);
      if (p.startsWith('/api/')) return json({ error: 'Nepoznata API putanja.' }, 404);

      return env.ASSETS.fetch(req);
    } catch (err) {
      console.error(err);
      return json({ error: 'Greška na serveru.' }, 500);
    }
  },

  // svaki dan: obriši nepotvrđene prijave starije od 7 dana
  async scheduled(event, env) {
    if (!env.DB) return;
    await env.DB.prepare('DELETE FROM igraci WHERE potvrdjeno = 0 AND kreirano < ?').bind(Date.now() - 7 * DAN).run();
    await proslijediCekajuce(env, 20).catch((e) => console.error('prijedlozi', e));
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

  hostSocket() {
    return this.ctx.getWebSockets('host')[0] || null;
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/info') {
      return Response.json({ online: !!this.hostSocket(), gosti: this.ctx.getWebSockets('gost').length });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const uloga = url.searchParams.get('uloga');

    if (uloga === 'host') {
      const kljuc = url.searchParams.get('kljuc') || '';
      if (kljuc.length < 16 || kljuc.length > 128) return this.odbij(server, client, 'Neispravan ključ sobe.');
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
      this.ctx.acceptWebSocket(server, ['host']);
      server.serializeAttachment({ uloga: 'host' });
      server.send(JSON.stringify({ t: 'spreman', gosti: this.ctx.getWebSockets('gost').length }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (uloga === 'gost') {
      const host = this.hostSocket();
      if (!host) return this.odbij(server, client, 'Server s tim kodom trenutno nije upaljen. Zamoli prijatelja da ga pokrene.', 'nema_hosta');
      if (this.ctx.getWebSockets('gost').length >= 12) return this.odbij(server, client, 'Previše igrača se upravo spaja. Pokušaj za minutu.');
      const id = randomToken(6);
      this.ctx.acceptWebSocket(server, ['gost', 'g:' + id]);
      server.serializeAttachment({ uloga: 'gost', id });
      server.send(JSON.stringify({ t: 'dobrodosao', id }));
      host.send(JSON.stringify({ t: 'gost', id }));
      return new Response(null, { status: 101, webSocket: client });
    }
    return new Response('Nepoznata uloga.', { status: 400 });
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
    if (msg.t !== 'signal' || !msg.data) return;
    if (att.uloga === 'host') {
      const to = String(msg.to || '');
      const target = this.ctx.getWebSockets('g:' + to)[0];
      target?.send(JSON.stringify({ t: 'signal', data: msg.data }));
    } else if (att.uloga === 'gost') {
      this.hostSocket()?.send(JSON.stringify({ t: 'signal', from: att.id, data: msg.data }));
    }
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
      if (!this.hostSocket()) for (const g of this.ctx.getWebSockets('gost')) g.send(JSON.stringify({ t: 'host_otisao' }));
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
    const regije = (Array.isArray(b.regions) ? b.regions : []).filter((r) => ['brod', 'poloj', 'ramarin', 'vinogorje', 'katakombe'].includes(r)).join(',');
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

const DOG_NAMES = { roxy: 'Roxy', mo: 'Mo', koda: 'Koda', rexe: 'Rexe', balto: 'Balto' };

function mailPotvrde({ email, ime, pas, odrasla, potvrdaLink, odjavaLink, base }) {
  const subject = odrasla ? 'Potvrdi prijavu u zajednicu Brodskih šapa' : `Pristanak roditelja: ${ime} u zajednici Brodskih šapa`;
  const uvod = odrasla
    ? `<p>Bok ${esc(ime)}! Prijavio/la si se za novosti iz igre <b>Brodske šape</b> (pas: ${esc(DOG_NAMES[pas])}).</p>`
    : `<p>Poštovani,</p><p>igrač <b>${esc(ime)}</b> (pas: ${esc(DOG_NAMES[pas])}) mlađi je od 16 godina i želi se pridružiti zajednici igre <b>Brodske šape</b>. Za to je potreban vaš pristanak kao roditelja ili skrbnika.</p>`;
  const htmlBody = `${uvod}
<p>Ako potvrdite, spremamo: ovu e-mail adresu, ime iz igre, odabranog psa i napredak u igri (razina, kosti, questovi, postignuća, posjećeni krajevi). Koristimo ih samo za popis igrača, nagrade i bonove te obavijesti o igri, popustima, azilima i psima za udomljavanje. Ne prodajemo ih i ne dijelimo s drugima.</p>
<p><a href="${potvrdaLink}" style="display:inline-block;padding:12px 20px;background:#d9452b;color:#fff;border-radius:10px;text-decoration:none">Potvrđujem prijavu</a></p>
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
const KONTEKST_KLJUCEVI = { verzija: 'Verzija', nacin: 'Igra preko', uredaj: 'Uređaj', grafika: 'Grafika', kontrole: 'Kontrole', kraj: 'Kraj', pozicija: 'Pozicija', pas: 'Pas', quest: 'Quest koji prati', igraca: 'Igrača u svijetu' };

function ocisti(s, max) {
  return String(s ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[mail skriven]')
    .replace(/(?:\+|00)?\d[\d\s/().-]{7,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '[broj skriven]' : m))
    .replace(/@(?=[A-Za-z0-9-])/g, '@\u200b') // bez @spominjanja ljudi na GitHubu
    .trim()
    .slice(0, max);
}

async function noviPrijedlog(req, env, ctx) {
  if (!env.DB) return json({ error: 'Prijave još nisu uključene na ovom serveru.' }, 503);
  let b;
  try {
    b = await readJson(req, 16384);
  } catch {
    return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  if (b.web) return json({ ok: true, napomena: 'Hvala!' }); // zamka za botove
  const vrsta = VRSTE[b.vrsta] ? b.vrsta : 'drugo';
  const naslov = ocisti(b.naslov, 90).replace(/\s+/g, ' ');
  const opis = ocisti(b.opis, 4000);
  if (naslov.length < 4) return json({ error: 'Napiši naslov (barem 4 slova).' }, 400);
  if (opis.length < 10) return json({ error: 'Opiši malo više (barem 10 znakova).' }, 400);
  const ime = ocisti(String(b.ime || '').replace(/[<>&\n\r\t`*_[\]]/g, ''), 16);
  let kontekst = null;
  if (b.kontekst && typeof b.kontekst === 'object') {
    kontekst = {};
    for (const k of Object.keys(KONTEKST_KLJUCEVI)) if (b.kontekst[k] != null) kontekst[k] = ocisti(String(b.kontekst[k]).replace(/[`<>]/g, ''), 200);
  }

  const ip = req.headers.get('cf-connecting-ip') || 'x';
  const ipHash = (await hmac(env.TAJNA || 'brodske-sape', 'prijedlog:' + ip)).slice(0, 22);
  const sat = Date.now() - 60 * 60 * 1000;
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM prijedlozi WHERE ip_hash = ? AND kreirano > ?').bind(ipHash, sat).first();
  if ((n?.n || 0) >= 5) return json({ error: 'Poslao/la si puno prijava zaredom. Pokušaj ponovno za sat vremena.' }, 429);
  const dan = await env.DB.prepare('SELECT COUNT(*) AS n FROM prijedlozi WHERE kreirano > ?').bind(Date.now() - DAN).first();
  if ((dan?.n || 0) >= 200) return json({ error: 'Danas je stiglo jako puno prijava. Pokušaj sutra ili otvori prijavu izravno na GitHubu.' }, 429);

  const id = randomToken(9);
  await env.DB.prepare('INSERT INTO prijedlozi (id, vrsta, naslov, opis, kontekst, ime, kreirano, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, vrsta, naslov, opis, kontekst ? JSON.stringify(kontekst) : null, ime || null, Date.now(), ipHash)
    .run();

  if (!env.GITHUB_TOKEN) return json({ ok: true, id, napomena: 'Prijava je spremljena. Stići će na GitHub čim ga autor igre poveže.' });
  const red = { id, vrsta, naslov, opis, kontekst: kontekst ? JSON.stringify(kontekst) : null, ime };
  const r = await posaljiNaGithub(env, red);
  ctx?.waitUntil?.(proslijediCekajuce(env, 3).catch(() => {}));
  if (r.url) return json({ ok: true, id, broj: r.broj, url: r.url });
  return json({ ok: true, id, napomena: 'Prijava je spremljena, a na GitHub će stići malo kasnije.' });
}

function tijeloIssuea(red) {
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
  return `**Vrsta:** ${v.icon} ${v.ime}${red.ime ? `\n**Igrač u igri:** ${red.ime}` : ''}\n\n${red.opis}\n${kontekst}\n---\n_Poslano iz igre Brodske šape (gumb 🐞 Bug ili ideja, oznaka \`${red.id}\`)._`;
}

async function posaljiNaGithub(env, red) {
  const repo = env.GITHUB_REPO || 'geekranius/brodske-sape';
  const v = VRSTE[red.vrsta] || VRSTE.drugo;
  try {
    const r = await fetch(`${env.GITHUB_API || 'https://api.github.com'}/repos/${repo}/issues`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'brodske-sape-worker',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ title: `${v.icon} ${red.naslov}`, body: tijeloIssuea(red), labels: v.labels }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.number) {
      const greska = `${r.status} ${String(j.message || '').slice(0, 120)}`;
      await env.DB.prepare('UPDATE prijedlozi SET greska = ? WHERE id = ?').bind(greska, red.id).run();
      console.error('github', greska);
      return {};
    }
    await env.DB.prepare('UPDATE prijedlozi SET issue_broj = ?, issue_url = ?, greska = NULL WHERE id = ?').bind(j.number, j.html_url, red.id).run();
    return { broj: j.number, url: j.html_url };
  } catch (e) {
    await env.DB.prepare('UPDATE prijedlozi SET greska = ? WHERE id = ?').bind(String(e.message || e).slice(0, 120), red.id).run();
    return {};
  }
}

// prijave spremljene prije nego što je GitHub povezan (ili kad GitHub nije odgovarao)
async function proslijediCekajuce(env, max) {
  if (!env.DB || !env.GITHUB_TOKEN) return 0;
  const { results } = await env.DB.prepare('SELECT id, vrsta, naslov, opis, kontekst, ime FROM prijedlozi WHERE issue_broj IS NULL AND kreirano < ? ORDER BY kreirano LIMIT ?')
    .bind(Date.now() - 5000, max)
    .all();
  let n = 0;
  for (const red of results || []) if ((await posaljiNaGithub(env, red)).url) n++;
  return n;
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
