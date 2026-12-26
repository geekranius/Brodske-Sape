// Dolina skloništa: stvarna skloništa, njihovi psi, kodovi (udomljenje, donacija) i partneri.
//  • javno:      GET /api/sklonista, /api/sklonista/slika/ID, /api/sklonista/potvrda/KOD
//  • igrač:      POST /api/sklonista/briga, /api/sklonista/kod (token računa)
//  • sklonište:  POST /api/sklonista/prijava, /link, a s vlastitim linkom /moje…
//  • autor igre: /api/admin/sklonista, /api/admin/partneri (ADMIN_KLJUC)
// U igri se vidi samo sklonište koje je autor igre odobrio. Igra ne prima novac.
import { KOD_ABC, KOD_RE, MJESTA_BROJ, PSI_MAX, VELICINE, cistiKod, cistiMail, cistiPartnera, cistiPsa, cistiSkloniste, cistiSliku } from '../../public/js/sklonista-podaci.js';
import { cistiMojPas, izgledSklonista, procitajAi, upitSklonista, ZADANI_IZGLED } from '../../public/js/mojpas.js';
import { IZVORI, RUCNO } from './izvori.js';

const DAN = 86400000;
const ID_RE = /^[A-Za-z0-9_-]{8,24}$/;
const NASLI_DANA = 90; // koliko dugo se javlja da je pas našao dom
const CEKA_MAX = 60; // najviše neobrađenih prijava
const PREDMEMORIJA_MS = 20000;
const CITAC = 'BrodskeSape/1.0 (+https://brodske-sape.paw-to-paw.com)';
const IZVOR_SVAKIH = 3 * 3600000; // koliko često se čita popis jednog izvora
const AI_MODEL = '@cf/mistralai/mistral-small-3.1-24b-instruct';
const AI_DNEVNO = 250;
const FOTO_MAX = 400000; // bajtova
let popis = null; // { do, tijelo } u ovoj instanci Workera

const procitaj = (t) => {
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
};
const potpis = (H, env, s) => H.hmac(env.TAJNA, `skloniste:${s.id}:${s.link_v}`);
const linkSklonista = async (H, req, env, s) => `${H.baseUrl(req, env)}/skloniste.html#k=${s.id}.${await potpis(H, env, s)}`;

export async function sklonista(req, env, url, ctx, H) {
  const { json } = H;
  if (!env.DB || !env.TAJNA) return json({ error: 'Skloništa nisu uključena na ovom serveru.' }, 503);
  const p = url.pathname;
  const get = req.method === 'GET';

  if (p === '/api/sklonista' && get) return json(await javniPopis(env));
  const sl = p.match(/^\/api\/sklonista\/slika\/([^/]+)$/);
  if (sl && get) return slika(env, sl[1]);
  const po = p.match(/^\/api\/sklonista\/potvrda\/([^/]+)$/);
  if (po && get) return potvrda(req, env, po[1], H);

  let b = {};
  if (!get) {
    if (req.method !== 'POST') return json({ error: 'Nepodržana metoda.' }, 405);
    try {
      b = await H.readJson(req, 320000);
    } catch {
      return json({ error: 'Neispravan ili prevelik zahtjev.' }, 400);
    }
    if (!b || typeof b !== 'object') return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  if (p.startsWith('/api/admin/')) return admin(req, env, p, get, b, H);
  if (p === '/api/sklonista/prijava' && !get) return prijava(req, env, ctx, b, H);
  if (p === '/api/sklonista/link' && !get) return posaljiLink(req, env, ctx, b, H);
  if (p === '/api/sklonista/briga' && !get) return briga(req, env, b, H);
  if (p === '/api/sklonista/kod' && !get) return kod(req, env, b, H);
  if (p === '/api/sklonista/moje' || p.startsWith('/api/sklonista/moje/')) return moje(req, env, p, get, b, H);
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

// ---------------------------------------------------------------- javno
const pasVan = (r) => ({ id: r.id, ...procitaj(r.data), status: r.status, slika: r.slika_v ? `/api/sklonista/slika/${r.id}?v=${r.slika_v}` : null, srca: r.srca });

async function javniPopis(env) {
  if (popis && popis.do > Date.now()) return popis.tijelo;
  const [s, psi, pa] = await env.DB.batch([
    env.DB.prepare("SELECT id, data, potvrdjeno, izvor, izvor_u FROM sklonista WHERE stanje = 'odobreno' ORDER BY odobreno_u, id"),
    env.DB.prepare("SELECT p.* FROM sklonista_psi p JOIN sklonista s ON s.id = p.skloniste WHERE s.stanje = 'odobreno' AND (p.izgled_ok = 1 OR p.izgled_ok <= -3) ORDER BY p.kreirano, p.id"),
    env.DB.prepare('SELECT data FROM sklonista_partneri ORDER BY kreirano'),
  ]);
  const po = new Map(s.results.map((r) => [r.id, { id: r.id, ...procitaj(r.data), potvrdjeno: r.potvrdjeno || 0, ...(r.izvor ? { izvor: { url: procitaj(r.data)?.web || '', u: r.izvor_u || 0 } } : {}), udomljeno: 0, nasli: [], psi: [] }]));
  for (const r of psi.results) {
    const sk = po.get(r.skloniste);
    if (!sk) continue;
    if (r.status === 'udomljen') {
      sk.udomljeno += 1;
      if (r.udomljen_u > Date.now() - NASLI_DANA * DAN) sk.nasli.push({ id: r.id, ime: procitaj(r.data)?.ime || '' });
    } else sk.psi.push(pasVan(r));
  }
  const tijelo = { sklonista: [...po.values()], partneri: pa.results.map((r) => procitaj(r.data)).filter(Boolean) };
  popis = { do: Date.now() + PREDMEMORIJA_MS, tijelo };
  return tijelo;
}

async function slika(env, id) {
  const r = ID_RE.test(id)
    ? await env.DB.prepare("SELECT f.tip, f.b64 FROM sklonista_slike f JOIN sklonista_psi p ON p.id = f.pas JOIN sklonista s ON s.id = p.skloniste WHERE f.pas = ? AND p.status != 'udomljen' AND s.stanje IN ('odobreno', 'ceka')").bind(id).first()
    : null;
  if (!r) return new Response('Nema fotografije.', { status: 404 });
  return new Response(Uint8Array.from(atob(r.b64), (c) => c.charCodeAt(0)), {
    headers: { 'content-type': r.tip, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'content-security-policy': "default-src 'none'" },
  });
}

// Stranica koju udomitelj pokaže partneru (trgovini, veterinaru). Nema imena ni računa igrača.
async function potvrda(req, env, sirovi, H) {
  const k = cistiKod(sirovi);
  if (await H.ograniceno(env, await H.ipKljuc(req, env, 'skpotvrda'), 60, 3600000)) return H.html('<h1>Previše provjera</h1><p>Pokušaj kasnije.</p>', 429);
  const r = KOD_RE.test(k) ? await env.DB.prepare('SELECT k.*, s.data AS sk FROM sklonista_kodovi k JOIN sklonista s ON s.id = k.skloniste WHERE k.kod = ?').bind(k).first() : null;
  if (!r || r.vrsta !== 'udomljen') return H.html('<h1>Potvrda ne postoji</h1><p>Provjeri je li kod dobro prepisan.</p>', 404);
  const d = new Date(r.kreirano).toLocaleDateString('hr-HR', { timeZone: 'Europe/Zagreb' });
  const s = procitaj(r.sk) || {};
  return H.html(`<h1>✅ Potvrda o udomljenju</h1><p><b>${H.esc(r.ime_psa)}</b> je udomljen iz skloništa <b>${H.esc(s.ime)}</b> (${H.esc(s.mjesto)}).</p><p>Potvrdu je izdalo sklonište ${H.esc(d)}. Broj potvrde: <b>${H.esc(k)}</b></p><p>Partneri igre Brodske šape sami odlučuju o pogodnosti i smiju zatražiti da vide psa ili ugovor o udomljenju.</p>`);
}

// ---------------------------------------------------------------- igrač
async function briga(req, env, b, H) {
  const ja = await H.racunIzTokena(req, env);
  if (!ja) return H.json({ error: 'Prijavi se svojim računom.' }, 401);
  const pas = String(b.pas || '');
  if (!ID_RE.test(pas)) return H.json({ error: 'Nepoznat pas.' }, 400);
  if (await H.ograniceno(env, 'skbriga:' + ja.id, 200, DAN)) return H.json({ ok: true });
  const dan = new Date().toISOString().slice(0, 10);
  const r = await env.DB.prepare("INSERT OR IGNORE INTO sklonista_briga (pas, racun, dan) SELECT p.id, ?, ? FROM sklonista_psi p JOIN sklonista s ON s.id = p.skloniste WHERE p.id = ? AND s.stanje = 'odobreno' AND p.status != 'udomljen'").bind(ja.id, dan, pas).run();
  if (r.meta.changes) await env.DB.prepare('UPDATE sklonista_psi SET srca = srca + 1 WHERE id = ?').bind(pas).run();
  return H.json({ ok: true });
}

async function kod(req, env, b, H) {
  const { json } = H;
  const ja = await H.racunIzTokena(req, env);
  if (!ja) return json({ error: 'Prijavi se svojim računom.' }, 401);
  const dogId = String(b.dogId || '');
  if (!H.DOG_IDS.includes(dogId)) return json({ error: 'Nepoznat pas.' }, 400);
  if (await H.ograniceno(env, 'skkod:' + ja.id, 20, 3600000)) return json({ error: 'Previše pokušaja. Pokušaj za sat vremena.' }, 429);
  const k = cistiKod(b.kod);
  const nadji = () => env.DB.prepare('SELECT k.*, s.data AS sk FROM sklonista_kodovi k JOIN sklonista s ON s.id = k.skloniste WHERE k.kod = ?').bind(k).first();
  let r = KOD_RE.test(k) ? await nadji() : null;
  if (!r) return json({ error: 'Taj kod ne postoji. Provjeri je li dobro prepisan.' }, 404);
  const moj = () => r.racun === ja.id && r.dog_id === dogId;
  if (r.iskoristeno && !moj()) return json({ error: r.racun === ja.id ? 'Ovaj kod je već iskorišten s drugim tvojim psom.' : 'Ovaj kod je već iskorišten.' }, 409);
  const out = { vrsta: r.vrsta, skloniste: procitaj(r.sk)?.ime || '', pas: r.ime_psa ? { ime: r.ime_psa } : null };
  if (b.provjera) {
    const m = await env.DB.prepare("SELECT json_extract(data, '$.mojPas.ime') AS ime FROM racun_psi WHERE racun = ? AND dog_id = 'moj'").bind(ja.id).first();
    return json({ ...out, trenutni: m?.ime || null });
  }
  if (!r.iskoristeno) {
    // samo jedan zahtjev može preuzeti kod, i kad stignu dva odjednom
    await env.DB.prepare('UPDATE sklonista_kodovi SET racun = ?, dog_id = ?, iskoristeno = ? WHERE kod = ? AND iskoristeno IS NULL').bind(ja.id, dogId, Date.now(), k).run();
    r = await nadji();
    if (!r || !moj()) return json({ error: 'Ovaj kod je već iskorišten.' }, 409);
  }
  if (r.vrsta === 'udomljen' && b.zamijeni) {
    const izgled = cistiMojPas({ ...procitaj(r.izgled), udomljen: 1 });
    if (izgled) {
      const t = JSON.stringify(izgled);
      await env.DB.prepare("INSERT INTO racun_psi (racun, dog_id, data) VALUES (?, 'moj', json_object('mojPas', json(?))) ON CONFLICT (racun, dog_id) DO UPDATE SET data = json_set(COALESCE(data, '{}'), '$.mojPas', json(?))").bind(ja.id, t, t).run();
      out.izgled = izgled;
    }
  }
  return json(out);
}

// ---------------------------------------------------------------- prijava skloništa
async function prijava(req, env, ctx, b, H) {
  const { json, esc } = H;
  const s = cistiSkloniste(b);
  const mail = cistiMail(b.kontaktMail);
  const osoba = cistiSkloniste({ ime: b.kontaktIme, mjesto: 'xx' })?.ime;
  if (!s) return json({ error: 'Upiši ime skloništa i mjesto.' }, 400);
  if (!osoba) return json({ error: 'Upiši ime i prezime osobe za kontakt.' }, 400);
  if (!mail) return json({ error: 'Upiši ispravnu e-mail adresu.' }, 400);
  if (b.ovlast !== true) return json({ error: 'Potvrdi da smiješ prijaviti ovo sklonište.' }, 400);
  if (await H.ograniceno(env, await H.ipKljuc(req, env, 'skprijava'), 3, DAN)) return json({ error: 'Previše prijava s ove mreže. Pokušaj sutra.' }, 429);
  const n = await env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(mail = ?), 0) AS isti FROM sklonista WHERE stanje = 'ceka'").bind(mail).first();
  if (n.n >= CEKA_MAX) return json({ error: 'Trenutno obrađujemo puno prijava. Pokušaj za nekoliko dana.' }, 503);
  if (n.isti) return json({ error: 'Prijava s ovom adresom već čeka pregled.' }, 409);
  const id = H.randomToken(9);
  await env.DB.prepare("INSERT INTO sklonista (id, stanje, data, osoba, mail, kreirano) VALUES (?, 'ceka', ?, ?, ?, ?)").bind(id, JSON.stringify(s), osoba, mail, Date.now()).run();
  if (env.ADMIN_MAIL) {
    const l = `${H.baseUrl(req, env)}/sklonista-admin.html`;
    ctx?.waitUntil(H.posaljiMail(env, {
      jezik: 'hr', // onome tko vodi igru
      to: env.ADMIN_MAIL,
      subject: `Nova prijava skloništa: ${s.ime}`,
      html: H.mailOkvir(`<p>U Brodske šape se prijavilo sklonište <b>${esc(s.ime)}</b> (${esc(s.mjesto)}).</p><p>Provjeri tko su i odobri ih: <a href="${esc(l)}">${esc(l)}</a></p>`),
      text: `Prijavilo se sklonište ${s.ime} (${s.mjesto}). Provjeri i odobri: ${l}`,
    }));
  }
  return json({ ok: true });
}

function mailLinka(H, s, link, novo) {
  const d = procitaj(s.data) || {};
  return {
    to: s.mail,
    subject: novo ? `${d.ime}: dobrodošli u Brodske šape` : `Link za uređivanje: ${d.ime}`,
    html: H.mailOkvir(`<p>${novo ? `Sklonište <b>${H.esc(d.ime)}</b> je odobreno i ima svoje dvorište u igri Brodske šape.` : `Ovo je link za uređivanje skloništa <b>${H.esc(d.ime)}</b> u igri Brodske šape.`}</p>
<p>Na svojoj stranici upisujete pse, fotografije i status. Što tamo piše, to se vidi i u igri.</p>
<p><a href="${H.esc(link)}" style="display:inline-block;padding:12px 20px;background:#c94f2e;color:#fff;border-radius:10px;text-decoration:none">Otvori stranicu skloništa</a></p>
<p style="color:#666;font-size:13px">Tko ima ovaj link može uređivati podatke, zato ga dajte samo ljudima koji vode sklonište.</p>`),
    text: `Stranica skloništa ${d.ime} u igri Brodske šape: ${link}\nTko ima ovaj link može uređivati podatke, zato ga dajte samo ljudima koji vode sklonište.`,
  };
}

async function posaljiLink(req, env, ctx, b, H) {
  const mail = cistiMail(b.mail);
  if (!mail) return H.json({ error: 'Upiši ispravnu e-mail adresu.' }, 400);
  const gotovo = H.json({ ok: true }); // isti odgovor i kad adresa nije u bazi
  if (await H.ograniceno(env, await H.ipKljuc(req, env, 'sklink'), 5, 3600000)) return H.json({ error: 'Previše zahtjeva. Pokušaj za sat vremena.' }, 429);
  if (await H.ograniceno(env, 'sklinkmail:' + (await H.hmac(env.TAJNA, mail)).slice(0, 22), 3, DAN)) return gotovo;
  const { results } = await env.DB.prepare("SELECT * FROM sklonista WHERE mail = ? AND stanje IN ('odobreno', 'pauzirano') LIMIT 5").bind(mail).all();
  const salji = async () => {
    for (const s of results) await H.posaljiMail(env, mailLinka(H, s, await linkSklonista(H, req, env, s), false));
  };
  ctx?.waitUntil(salji());
  return gotovo;
}

// ---------------------------------------------------------------- stranica skloništa
async function vlasnik(req, env, H) {
  const m = String(req.headers.get('authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{8,24})\.([A-Za-z0-9_-]{43})$/);
  if (!m) return null;
  const s = await env.DB.prepare("SELECT * FROM sklonista WHERE id = ? AND stanje IN ('odobreno', 'pauzirano')").bind(m[1]).first();
  return s && H.sameStr(m[2], await potpis(H, env, s)) ? s : null;
}

async function noviKod(env, s, vrsta, pas) {
  for (let i = 0; i < 5; i++) {
    const n = crypto.getRandomValues(new Uint8Array(32)).filter((x) => x < 248); // 248 = 8 × 31, bez pristranosti
    const k = [...n].slice(0, 8).map((x) => KOD_ABC[x % KOD_ABC.length]).join('');
    if (!KOD_RE.test(k)) continue;
    const d = pas ? procitaj(pas.data) : null;
    const r = await env.DB.prepare('INSERT OR IGNORE INTO sklonista_kodovi (kod, skloniste, vrsta, pas, ime_psa, izgled, kreirano) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(k, s.id, vrsta, pas?.id || null, d?.ime || null, d ? JSON.stringify(d.izgled) : null, Date.now()).run();
    if (r.meta.changes) return k;
  }
  throw new Error('kod');
}

async function moje(req, env, p, get, b, H) {
  const { json } = H;
  const s = await vlasnik(req, env, H);
  if (!s) return json({ error: 'Link nije ispravan ili više ne vrijedi. Zatraži novi.' }, 401);
  const sad = Date.now();

  if (p === '/api/sklonista/moje' && get) {
    const [psi, kodovi] = await env.DB.batch([
      env.DB.prepare('SELECT * FROM sklonista_psi WHERE skloniste = ? ORDER BY kreirano, id').bind(s.id),
      env.DB.prepare('SELECT kod, vrsta, pas, ime_psa, kreirano, iskoristeno FROM sklonista_kodovi WHERE skloniste = ? ORDER BY kreirano DESC LIMIT 100').bind(s.id),
    ]);
    return json({ skloniste: { id: s.id, ...procitaj(s.data), stanje: s.stanje, potvrdjeno: s.potvrdjeno || 0, izvor: s.izvor || null }, psi: psi.results.map(pasVan), kodovi: kodovi.results, psiMax: PSI_MAX });
  }
  if (get) return json({ error: 'Nepoznata API putanja.' }, 404);
  if (await H.ograniceno(env, 'skmoje:' + s.id, 400, 3600000)) return json({ error: 'Previše izmjena. Pokušaj za sat vremena.' }, 429);
  popis = null;

  if (p === '/api/sklonista/moje') {
    const d = cistiSkloniste(b);
    if (!d) return json({ error: 'Upiši ime skloništa i mjesto.' }, 400);
    await env.DB.prepare('UPDATE sklonista SET data = ? WHERE id = ?').bind(JSON.stringify(d), s.id).run();
    return json({ ok: true });
  }
  if (p === '/api/sklonista/moje/potvrdi') {
    await env.DB.prepare('UPDATE sklonista SET potvrdjeno = ? WHERE id = ?').bind(sad, s.id).run();
    return json({ ok: true, potvrdjeno: sad });
  }

  const id = String(b.id || b.pas || '');
  const pas = ID_RE.test(id) ? await env.DB.prepare('SELECT * FROM sklonista_psi WHERE id = ? AND skloniste = ?').bind(id, s.id).first() : null;

  if (s.izvor && p.startsWith('/api/sklonista/moje/pas')) return json({ error: 'Popis pasa se čita s vaše web stranice.' }, 409);
  if (p === '/api/sklonista/moje/pas') {
    if (id && !pas) return json({ error: 'Tog psa nema u vašem skloništu.' }, 404);
    const d = cistiPsa(b);
    if (!d) return json({ error: 'Ime psa smije imati do 16 slova, brojki, razmaka i crtica.' }, 400);
    const { status, ...data } = d;
    const sl = b.slika ? cistiSliku(b.slika) : null;
    if (b.slika && !sl) return json({ error: 'Fotografija nije ispravna ili je prevelika.' }, 400);
    const v = sl ? sad : b.slika === '' ? 0 : pas?.slika_v || 0;
    const noviId = pas?.id || H.randomToken(9);
    const udom = status === 'udomljen' ? pas?.udomljen_u || sad : null;
    if (pas) {
      await env.DB.prepare('UPDATE sklonista_psi SET data = ?, status = ?, udomljen_u = ?, slika_v = ? WHERE id = ?').bind(JSON.stringify(data), status, udom, v, noviId).run();
    } else {
      // broj pasa se provjerava u istom upitu, pa ga dva zahtjeva odjednom ne mogu prijeći
      const r = await env.DB.prepare("INSERT INTO sklonista_psi (id, skloniste, data, status, udomljen_u, slika_v, kreirano) SELECT ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM sklonista_psi WHERE skloniste = ? AND status != 'udomljen') < ?")
        .bind(noviId, s.id, JSON.stringify(data), status, udom, v, sad, s.id, PSI_MAX).run();
      if (!r.meta.changes) return json({ error: `Najviše ${PSI_MAX} pasa po skloništu.` }, 409);
    }
    if (sl) await env.DB.prepare('INSERT INTO sklonista_slike (pas, tip, b64) VALUES (?, ?, ?) ON CONFLICT (pas) DO UPDATE SET tip = excluded.tip, b64 = excluded.b64').bind(noviId, sl.tip, sl.b64).run();
    else if (b.slika === '') await env.DB.prepare('DELETE FROM sklonista_slike WHERE pas = ?').bind(noviId).run();
    return json({ ok: true, id: noviId });
  }
  if (p === '/api/sklonista/moje/pas/obrisi') {
    if (!pas) return json({ error: 'Tog psa nema u vašem skloništu.' }, 404);
    await env.DB.batch(['sklonista_slike WHERE pas', 'sklonista_briga WHERE pas', 'sklonista_psi WHERE id'].map((q) => env.DB.prepare(`DELETE FROM ${q} = ?`).bind(pas.id)));
    return json({ ok: true });
  }
  if (p === '/api/sklonista/moje/kod') {
    if (b.vrsta === 'udomljen') {
      if (!pas) return json({ error: 'Odaberi psa koji je udomljen.' }, 400);
      const star = await env.DB.prepare("SELECT kod FROM sklonista_kodovi WHERE pas = ? AND vrsta = 'udomljen'").bind(pas.id).first();
      const k = star?.kod || (await noviKod(env, s, 'udomljen', pas));
      await env.DB.prepare("UPDATE sklonista_psi SET status = 'udomljen', udomljen_u = COALESCE(udomljen_u, ?) WHERE id = ?").bind(sad, pas.id).run();
      return json({ ok: true, kod: k });
    }
    if (b.vrsta !== 'donacija') return json({ error: 'Nepoznata vrsta koda.' }, 400);
    if (await H.ograniceno(env, 'skdon:' + s.id, 50, DAN)) return json({ error: 'Najviše 50 kodova zahvale dnevno.' }, 429);
    return json({ ok: true, kod: await noviKod(env, s, 'donacija', null) });
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

// ---------------------------------------------------------------- autor igre
async function admin(req, env, p, get, b, H) {
  const { json } = H;
  if (!env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  if (!m || !H.sameStr(m[1], env.ADMIN_KLJUC)) {
    if (await H.ograniceno(env, await H.ipKljuc(req, env, 'skadmin'), 20, 3600000)) return json({ error: 'Previše pokušaja.' }, 429);
    return json({ error: 'Krivi ključ.' }, 401);
  }

  if (p === '/api/admin/partneri') {
    if (!get) {
      popis = null;
      if (b.radnja === 'obrisi') await env.DB.prepare('DELETE FROM sklonista_partneri WHERE id = ?').bind(String(b.id || '')).run();
      else {
        const d = cistiPartnera(b);
        if (!d) return json({ error: 'Upiši naziv partnera.' }, 400);
        await env.DB.prepare('INSERT INTO sklonista_partneri (id, data, kreirano) VALUES (?, ?, ?)').bind(H.randomToken(9), JSON.stringify(d), Date.now()).run();
      }
    }
    const { results } = await env.DB.prepare('SELECT id, data FROM sklonista_partneri ORDER BY kreirano').all();
    return json({ partneri: results.map((r) => ({ id: r.id, ...procitaj(r.data) })) });
  }

  await upisiIzvore(env);
  if (get) {
    const { results } = await env.DB.prepare('SELECT s.*, (SELECT COUNT(*) FROM sklonista_psi WHERE skloniste = s.id) AS pasa FROM sklonista s ORDER BY s.kreirano DESC').all();
    return json({ mjesta: MJESTA_BROJ, sklonista: results.map((s) => ({ ...procitaj(s.data), id: s.id, stanje: s.stanje, osoba: s.osoba, kontaktMail: s.mail, kreirano: s.kreirano, potvrdjeno: s.potvrdjeno, pasa: s.pasa, izvor: s.izvor, izvorU: s.izvor_u, izvorGreska: s.izvor_greska })) });
  }

  popis = null;
  const s = await env.DB.prepare('SELECT * FROM sklonista WHERE id = ?').bind(String(b.id || '')).first();
  if (!s) return json({ error: 'Nema tog skloništa.' }, 404);
  if (b.radnja === 'odobri') {
    await env.DB.prepare("UPDATE sklonista SET stanje = 'odobreno', odobreno_u = COALESCE(odobreno_u, ?) WHERE id = ?").bind(Date.now(), s.id).run();
    const link = await linkSklonista(H, req, env, s);
    return json({ ok: true, link, mail: s.mail ? await H.posaljiMail(env, mailLinka(H, s, link, true)) : false });
  }
  if (b.radnja === 'pauziraj') {
    await env.DB.prepare("UPDATE sklonista SET stanje = 'pauzirano' WHERE id = ? AND stanje = 'odobreno'").bind(s.id).run();
    return json({ ok: true });
  }
  if (b.radnja === 'novilink') {
    // stari link prestaje vrijediti (npr. kad je otišao u krive ruke)
    await env.DB.prepare('UPDATE sklonista SET link_v = link_v + 1 WHERE id = ?').bind(s.id).run();
    return json({ ok: true, link: await linkSklonista(H, req, env, { ...s, link_v: s.link_v + 1 }) });
  }
  if (b.radnja === 'osvjezi') {
    if (!s.izvor) return json({ error: 'Ovo sklonište samo upisuje svoje pse.' }, 400);
    const o = await osvjeziIzvor(env, s).catch((e) => ({ greska: e.message }));
    const f = await prepoznajPse(env, H, 8);
    return json({ ok: true, ...o, ...f, poruka: o.greska ? `Čitanje nije uspjelo: ${o.greska}` : `Pročitano pasa: ${o.pasa}. Još čeka izgled: ${f.ceka}.` });
  }
  if (b.radnja === 'obrisi' && IZVORI[s.id]) return json({ error: 'Ovo sklonište je dio igre. Umjesto brisanja ga pauziraj.' }, 400);
  if (b.radnja === 'obrisi') {
    const psi = '(SELECT id FROM sklonista_psi WHERE skloniste = ?)';
    await env.DB.batch([`sklonista_slike WHERE pas IN ${psi}`, `sklonista_briga WHERE pas IN ${psi}`, 'sklonista_psi WHERE skloniste = ?', 'sklonista_kodovi WHERE skloniste = ?', 'sklonista WHERE id = ?'].map((q) => env.DB.prepare(`DELETE FROM ${q}`).bind(s.id)));
    return json({ ok: true });
  }
  return json({ error: 'Nepoznata radnja.' }, 400);
}

// ---------------------------------------------------------------- održavanje
/** Dnevno: brojač brige pamti samo zbroj, pa zapisi po danima ne trebaju ostati. */
export async function cistiZapise(env) {
  const prije = new Date(Date.now() - 2 * DAN).toISOString().slice(0, 10);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sklonista_briga WHERE dan < ?').bind(prije),
    env.DB.prepare("DELETE FROM sklonista_slike WHERE pas IN (SELECT id FROM sklonista_psi WHERE status = 'udomljen' AND udomljen_u < ?)").bind(Date.now() - 30 * DAN),
  ]);
}

/** Brisanje računa: iskorišteni kod ostaje iskorišten, ali bez veze s igračem. */
export async function ostaviBezRacuna(env, racun) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sklonista_briga WHERE racun = ?').bind(racun),
    env.DB.prepare('UPDATE sklonista_kodovi SET racun = NULL WHERE racun = ?').bind(racun),
  ]);
}

// ---------------------------------------------------------------- izvori: popis s javnih stranica
async function upisiIzvore(env) {
  const sad = Date.now();
  await env.DB.batch(Object.entries(IZVORI).map(([id, z]) => env.DB.prepare("INSERT OR IGNORE INTO sklonista (id, stanje, data, osoba, mail, kreirano, odobreno_u, izvor) VALUES (?, 'odobreno', ?, 'javna stranica', '', ?, ?, ?)")
    .bind(id, JSON.stringify(cistiSkloniste(z.skloniste)), sad, sad, z.popis ? id : null)));
}

async function dohvati(url) {
  const r = await fetch(url, { headers: { 'user-agent': CITAC, accept: '*/*' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r;
}

/** Izjednači bazu s popisom na stranici skloništa: novi psi se dodaju, a oni kojih više nema nestaju. */
export async function osvjeziIzvor(env, s) {
  try {
    const novi = new Map((await IZVORI[s.izvor].popis(dohvati)).map((p) => [p.izvorId, p]));
    const { results: stari } = await env.DB.prepare('SELECT id, izvor_id, data, slika_url, status FROM sklonista_psi WHERE skloniste = ?').bind(s.id).all();
    const tu = stari.filter((r) => r.status !== 'udomljen');
    // prazna ili prepolovljena stranica je vjerojatnije kvar nego istina: ne diraj pse
    if (!novi.size || (tu.length > 6 && novi.size < tu.length / 2)) throw new Error(`sumnjivo malo pasa (${novi.size} umjesto ${tu.length})`);
    const st = [];
    const po = new Map(stari.map((r) => [r.izvor_id, r]));
    const sad = Date.now();
    let i = 0;
    for (const p of novi.values()) {
      const r = po.get(p.izvorId);
      const prije = r ? procitaj(r.data) : null;
      const nep = ['narav', 'velicina', ...(p.spol ? [] : ['spol']), ...(p.pasmina ? [] : ['pasmina'])];
      const d = cistiPsa({
        ...p, nep, izgled: prije?.izgled, velicina: prije?.velicina,
        pasmina: p.pasmina || prije?.pasmina || 'mješanac',
        spol: p.spol || 'muško',
        narav: naravIgre(p.izvorId),
      });
      if (!d) continue;
      delete d.status;
      const data = JSON.stringify(d);
      if (!r) {
        st.push(env.DB.prepare("INSERT INTO sklonista_psi (id, skloniste, data, status, slika_url, izvor_id, izgled_ok, kreirano) VALUES (?, ?, ?, 'dostupan', ?, ?, ?, ?)")
          .bind(crypto.randomUUID().replace(/-/g, '').slice(0, 16), s.id, data, p.slikaUrl, p.izvorId, p.slikaUrl ? 0 : 1, sad + i++));
      } else if (r.data !== data || r.slika_url !== p.slikaUrl) {
        st.push(env.DB.prepare('UPDATE sklonista_psi SET data = ?, slika_url = ?, izgled_ok = CASE WHEN slika_url IS ? THEN izgled_ok ELSE 0 END WHERE id = ?').bind(data, p.slikaUrl, p.slikaUrl, r.id));
      }
    }
    for (const r of tu) {
      if (novi.has(r.izvor_id)) continue;
      for (const q of ['sklonista_slike WHERE pas', 'sklonista_briga WHERE pas', 'sklonista_psi WHERE id']) st.push(env.DB.prepare(`DELETE FROM ${q} = ?`).bind(r.id));
    }
    st.push(env.DB.prepare('UPDATE sklonista SET izvor_u = ?, izvor_greska = NULL WHERE id = ?').bind(sad, s.id));
    await env.DB.batch(st);
    popis = null;
    return { pasa: novi.size };
  } catch (e) {
    await env.DB.prepare('UPDATE sklonista SET izvor_greska = ? WHERE id = ?').bind(`${new Date().toISOString().slice(0, 16)} ${String(e.message || e).slice(0, 160)}`, s.id).run();
    throw e;
  }
}
// ponašanje u igri (nije podatak o stvarnom psu, zato je u `nep`)
function naravIgre(id) {
  let h = 7;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ['razigran', 'razigran', 'miran', 'energican'][h % 4];
}

/** Fotografija jednom prijeđe u bazu, a model s nje opiše izgled psa. */
export async function prepoznajPse(env, H, koliko) {
  const uvjet = 'slika_url IS NOT NULL AND izgled_ok <= 0 AND izgled_ok > -3';
  const { results } = await env.DB.prepare(`SELECT * FROM sklonista_psi WHERE ${uvjet} ORDER BY izgled_ok DESC, kreirano LIMIT ?`).bind(koliko).all();
  let gotovo = 0;
  for (const r of results) {
    try {
      if (await H.ograniceno(env, 'skai:svi', AI_DNEVNO, DAN)) break;
      const o = await dohvati(r.slika_url);
      const tip = (o.headers.get('content-type') || '').split(';')[0];
      if (!/^image\/(jpeg|png|webp)$/.test(tip)) throw new Error('nije fotografija');
      const buf = new Uint8Array(await o.arrayBuffer());
      if (buf.length > FOTO_MAX) throw new Error('prevelika fotografija');
      let s = '';
      for (let i = 0; i < buf.length; i += 8190) s += btoa(String.fromCharCode(...buf.subarray(i, i + 8190))); // 8190 je djeljivo s 3
      await env.DB.batch([
        env.DB.prepare('INSERT INTO sklonista_slike (pas, tip, b64) VALUES (?, ?, ?) ON CONFLICT (pas) DO UPDATE SET tip = excluded.tip, b64 = excluded.b64').bind(r.id, tip, s),
        env.DB.prepare('UPDATE sklonista_psi SET slika_v = ? WHERE id = ?').bind(Date.now(), r.id),
      ]);
      const d = procitaj(r.data);
      const pasmina = d.nep?.includes('pasmina') ? '' : d.pasmina;
      const a = await env.AI.run(AI_MODEL, { messages: [{ role: 'user', content: [{ type: 'text', text: upitSklonista(pasmina) }, { type: 'image_url', image_url: { url: `data:${tip};base64,${s}` } }] }], max_tokens: 400, temperature: 0.1 });
      const ai = procitajAi(a?.response ?? a?.choices?.[0]?.message?.content);
      if (!ai || ai.pas === false) throw new Error('model nije opisao psa');
      if (!pasmina && ai.pasmina) d.pasmina = String(ai.pasmina).toLowerCase().replace('nemački', 'njemački').replace('mješoviti pas', 'mješanac').slice(0, 30);
      if (VELICINE[ai.velicina]) d.velicina = ai.velicina;
      ai.boje = { ...ai.boje, ...(RUCNO[r.izvor_id] || {}) };
      const izgled = izgledSklonista(ai, d.pasmina, { ...ZADANI_IZGLED, ime: d.ime, spol: d.spol, pasmina: d.pasmina });
      const n = cistiPsa({ ...d, izgled });
      if (!n) throw new Error('neispravan izgled');
      delete n.status;
      await env.DB.prepare('UPDATE sklonista_psi SET data = ?, izgled_ok = 1 WHERE id = ?').bind(JSON.stringify(n), r.id).run();
      gotovo += 1;
    } catch (e) {
      console.log('izgled psa', r.id, e?.message || e);
      await env.DB.prepare('UPDATE sklonista_psi SET izgled_ok = izgled_ok - 1 WHERE id = ?').bind(r.id).run();
    }
  }
  if (gotovo) popis = null;
  const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM sklonista_psi WHERE ${uvjet}`).first();
  return { gotovo, ceka: n.n };
}

/** Svakih 20 minuta: ili pročitaj popis koji je na redu, ili prepoznaj nekoliko novih pasa. */
export async function osvjeziSklonista(env, H) {
  await upisiIzvore(env);
  const s = await env.DB.prepare("SELECT * FROM sklonista WHERE izvor IS NOT NULL AND stanje = 'odobreno' AND COALESCE(izvor_u, 0) < ? AND (izvor_greska IS NULL OR substr(izvor_greska, 1, 16) < ?) ORDER BY COALESCE(izvor_u, 0) LIMIT 1")
    .bind(Date.now() - IZVOR_SVAKIH, new Date(Date.now() - 3600000).toISOString().slice(0, 16)).first(); // stranica koja ne radi čeka sat vremena
  if (s && IZVORI[s.izvor]?.popis) await osvjeziIzvor(env, s).catch((e) => console.error('izvor', s.id, e?.message || e));
  else await prepoznajPse(env, H, 6);
}
