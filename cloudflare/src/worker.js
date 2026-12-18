// Brodske šape — Cloudflare Worker (besplatni plan).
//  • poslužuje igru iz ../public (statične datoteke, besplatno i bez ograničenja prometa)
//  • /signal/KOD      sobe za spajanje igrača (WebRTC signaling, Durable Object "Soba")
//  • /api/ice          STUN/TURN poslužitelji za WebRTC
//  • /api/zajednica/*  dobrovoljna prijava na novosti + napredak igrača (D1)
//  • /potvrda, /odjava potvrda maila i odjava (brisanje podataka)
//  • /api/admin/igraci.csv  popis potvrđenih igrača za autora igre
//  • /api/prijedlozi  bug, ideja ili prijedlog iz igre → D1 + GitHub issue (tajna GITHUB_TOKEN)
import { DurableObject } from 'cloudflare:workers';

const VERZIJA = '1.6.2';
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
          most: !!env.DB,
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
      if (p.startsWith('/api/most/') || p === '/api/link' || p === '/api/reward' || p.startsWith('/api/progress/')) return await most(req, env, url);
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
    // most za Šapa po šapa: istekli kodovi, stara ograničenja, napuštene veze bez aplikacije
    await env.DB.batch([
      env.DB.prepare('DELETE FROM most_kodovi WHERE istice < ?').bind(Date.now()),
      env.DB.prepare('DELETE FROM ogranicenja WHERE kreirano < ?').bind(Date.now() - DAN),
      env.DB.prepare('DELETE FROM most_veze WHERE kreirano < ? AND (azurirano IS NULL OR azurirano < ?) AND id NOT IN (SELECT veza FROM most_tokeni)').bind(Date.now() - 30 * DAN, Date.now() - 30 * DAN),
    ]).catch((e) => console.error('most', e));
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
    const regije = (Array.isArray(b.regions) ? b.regions : []).filter((r) => ['brod', 'poloj', 'ramarin', 'vinogorje', 'katakombe', 'labirint'].includes(r)).join(',');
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

// ---------------------------------------------------------------- Šapa po šapa (most) za igru iz preglednika
// Isti API za aplikaciju kao Node server (/api/link, /api/progress/:dogId, /api/reward).
// Server igre radi u kartici preglednika, pa on ovamo šalje sažetak napretka i preuzima nagrade
// (/api/most/*). Svaku vezu (svijet + pas) štiti tajna koju zna samo taj svijet.
const MOST_KOD_TTL = 10 * 60 * 1000;
const MOST_DNEVNO_KOSTI = 200;
const MOST_DNEVNO_XP = 250;
const VEZA_RE = /^[A-Za-z0-9_-]{16,40}$/;

async function ograniceno(env, kljuc, max, prozorMs) {
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM ogranicenja WHERE kljuc = ? AND kreirano > ?').bind(kljuc, Date.now() - prozorMs).first();
  if ((n?.n || 0) >= max) return true;
  await env.DB.prepare('INSERT INTO ogranicenja (kljuc, kreirano) VALUES (?, ?)').bind(kljuc, Date.now()).run();
  return false;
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

async function most(req, env, url) {
  if (!env.DB) return json({ error: 'Povezivanje sa Šapa po šapa nije uključeno na ovom serveru.' }, 503);
  const p = url.pathname;
  let b = {};
  if (req.method === 'POST') {
    try {
      b = await readJson(req, p === '/api/most/sync' ? 32768 : 4096);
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
    await env.DB.prepare('DELETE FROM most_kodovi WHERE veza = ? OR istice < ?').bind(red.id, Date.now()).run();
    let code = null;
    const expires = Date.now() + MOST_KOD_TTL;
    for (let i = 0; i < 6 && !code; i++) {
      const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      try {
        await env.DB.prepare('INSERT INTO most_kodovi (kod, veza, istice) VALUES (?, ?, ?)').bind(c, red.id, expires).run();
        code = c;
      } catch {}
    }
    if (!code) return json({ error: 'Kod trenutno nije moguće napraviti. Pokušaj ponovno.' }, 503);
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
    return json({ token, dogId: red.dog_id, summary: sazetakVeze(red) });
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
  if (p === '/api/reward' && req.method === 'POST') {
    const v = await vezaTokena(req, env);
    if (!v) return json({ error: 'Nepoznat token.' }, 401);
    if (await ograniceno(env, 'nagrada:' + v.id, 30, 60 * 1000)) return json({ error: 'Previše zahtjeva.' }, 429);
    const id = String(b.id || '').slice(0, 80);
    if (!id) return json({ error: 'Nedostaje id aktivnosti.' }, 400);
    let vidjeno = [];
    let lista = [];
    try {
      vidjeno = JSON.parse(v.vidjeno || '[]');
      lista = JSON.parse(v.nagrade || '[]');
    } catch {}
    if (vidjeno.includes(id)) return json({ ok: true, duplicate: true });
    const r = nagradaZa(b);
    if (!r) return json({ error: 'Aktivnost je prekratka ili nepoznata.' }, 400);
    const danas = new Date().toISOString().slice(0, 10);
    let kosti = v.dan === danas ? v.dan_kosti || 0 : 0;
    let xp = v.dan === danas ? v.dan_xp || 0 : 0;
    r.bones = Math.max(0, Math.min(r.bones, MOST_DNEVNO_KOSTI - kosti));
    r.xp = Math.max(0, Math.min(r.xp, MOST_DNEVNO_XP - xp));
    kosti += r.bones;
    xp += r.xp;
    vidjeno.push(id);
    const reward = { id, ...r, at: Date.now() };
    lista.push(reward);
    await env.DB.prepare('UPDATE most_veze SET nagrade = ?, vidjeno = ?, dan = ?, dan_kosti = ?, dan_xp = ? WHERE id = ?')
      .bind(JSON.stringify(lista.slice(-50)), JSON.stringify(vidjeno.slice(-500)), danas, kosti, xp, v.id)
      .run();
    return json({ ok: true, reward, dailyCapReached: kosti >= MOST_DNEVNO_KOSTI });
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}
