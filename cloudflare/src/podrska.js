// „Podrži igru”: ukrasi (samo izgled) kupljeni u Ko-fi trgovini otključavaju se na računu igrača.
//  • javno:      GET  /api/podrska               je li naplata uključena i što se nudi
//  • igrač:      GET  /api/racun/podrska         kupljeni ukrasi
//                POST /api/racun/podrska         { ukras } → { kod, url }
//                POST /api/racun/podrska/bon     { bon } → { ukras, ukrasi }
//  • Ko-fi:      POST /api/podrska/kofi          webhook (KOFI_TOKEN)
//  • autor igre: GET/POST /api/admin/podrska     popis i povrat (ADMIN_KLJUC)
//
// Isključeno je dok nisu postavljeni KOFI_TOKEN i KOFI_STAVKE (upute: cloudflare/README.md).
// Novac ide izravno autoru igre preko Ko-fija. Ovdje se ne sprema ime, mail ni poruka kupca.
import { PODRSKA_ABC, PODRSKA_IDS, UKRASI, bonIzTeksta, kodIzTeksta } from '../../public/js/ukrasi-podaci.js';

const DAN = 86400000;
const NARUDZBA_DANA = 60;
const KOLICINA_MAX = 10;
const OBRISAN = 'obrisan';

/** ukras → kod stavke u Ko-fi trgovini; samo ukrasi koji se stvarno prodaju. */
export function stavke(env) {
  if (!env.DB || !env.KOFI_TOKEN || !env.KOFI_STAVKE) return {};
  try {
    const o = typeof env.KOFI_STAVKE === 'string' ? JSON.parse(env.KOFI_STAVKE) : env.KOFI_STAVKE;
    return Object.fromEntries(PODRSKA_IDS.filter((id) => /^[A-Za-z0-9]{4,40}$/.test(o?.[id] || '')).map((id) => [id, o[id]]));
  } catch (e) {
    console.error('KOFI_STAVKE nije ispravan JSON', e);
    return {};
  }
}

function nasumicno(n) {
  // 256 je djeljivo s 32, pa su svi znakovi jednako vjerojatni
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => PODRSKA_ABC[b % PODRSKA_ABC.length]).join('');
}

async function kupljeno(env, racun) {
  const { results } = await env.DB.prepare('SELECT DISTINCT ukras FROM podrska_uplate WHERE racun = ? AND vraceno IS NULL').bind(racun).all();
  return results.map((r) => r.ukras);
}

export async function podrska(req, env, url, H) {
  const { json } = H;
  const p = url.pathname;
  const get = req.method === 'GET';
  const ponuda = stavke(env);
  const ukljuceno = Object.keys(ponuda).length > 0;

  if (p === '/api/podrska' && get) return json({ ukljuceno, stavke: Object.keys(ponuda) });
  if (p === '/api/podrska/kofi' && req.method === 'POST') return kofi(req, env, ponuda, H);
  if (p === '/api/admin/podrska') return admin(req, env, get, H);

  if (p === '/api/racun/podrska' || p === '/api/racun/podrska/bon') {
    if (!env.DB) return json({ error: 'Računi nisu uključeni na ovom serveru.' }, 503);
    const ja = await H.racunIzTokena(req, env);
    if (!ja) return json({ error: 'Prijavi se ponovno.' }, 401);
    // kupljeno ostaje igraču i ako se naplata kasnije isključi
    if (get && p === '/api/racun/podrska') return json({ ukrasi: await kupljeno(env, ja.id) });
    if (req.method !== 'POST') return json({ error: 'Nepoznata API putanja.' }, 404);
    let b;
    try {
      b = await H.readJson(req, 1024);
    } catch {
      return json({ error: 'Neispravan zahtjev.' }, 400);
    }
    return p.endsWith('/bon') ? upisiBon(env, ja, b, H) : naruci(env, ja, b, ponuda, H);
  }
  return json({ error: 'Nepoznata API putanja.' }, 404);
}

// ---------------------------------------------------------------- igrač
async function naruci(env, ja, b, ponuda, { json, ograniceno }) {
  const id = String(b?.ukras || '');
  if (!Object.hasOwn(ponuda, id)) return json({ error: 'Taj ukras se trenutno ne nudi.' }, 404);
  if ((await kupljeno(env, ja.id)).includes(id)) return json({ error: 'Taj ukras već imaš.' }, 409);
  const link = `https://ko-fi.com/s/${ponuda[id]}`;
  const stara = await env.DB.prepare('SELECT kod FROM podrska_narudzbe WHERE racun = ? AND ukras = ?').bind(ja.id, id).first();
  if (stara) {
    await env.DB.prepare('UPDATE podrska_narudzbe SET kreirano = ? WHERE kod = ?').bind(Date.now(), stara.kod).run();
    return json({ kod: stara.kod, url: link });
  }
  if (await ograniceno(env, 'podrska:' + ja.id, 20, DAN)) return json({ error: 'Previše pokušaja. Pokušaj sutra.' }, 429);
  for (let i = 0; i < 4; i++) {
    const kod = `SAPA-${nasumicno(6)}`;
    const r = await env.DB.prepare('INSERT OR IGNORE INTO podrska_narudzbe (kod, racun, ukras, kreirano) VALUES (?, ?, ?, ?)').bind(kod, ja.id, id, Date.now()).run();
    if (r.meta.changes) return json({ kod, url: link });
  }
  return json({ error: 'Kod trenutno nije moguće napraviti. Pokušaj ponovno.' }, 503);
}

async function upisiBon(env, ja, b, { json, ograniceno }) {
  if (await ograniceno(env, 'podrskabon:' + ja.id, 10, 3600000)) return json({ error: 'Previše pokušaja. Pokušaj za sat vremena.' }, 429);
  const bon = bonIzTeksta(b?.bon);
  const u = bon && (await env.DB.prepare('SELECT ukras, racun FROM podrska_uplate WHERE bon = ? AND vraceno IS NULL').bind(bon).first());
  if (!u) return json({ error: 'Taj kod ne postoji. Provjeri slova i brojke.' }, 404);
  if (u.racun === ja.id) return json({ ukras: u.ukras, ukrasi: await kupljeno(env, ja.id) });
  if (u.racun) return json({ error: 'Taj kod je već iskorišten.' }, 409);
  if ((await kupljeno(env, ja.id)).includes(u.ukras)) return json({ error: 'Taj ukras već imaš. Kod možeš pokloniti prijatelju.' }, 409);
  // uvjet „racun IS NULL” u istom upitu: dva igrača ne mogu iskoristiti isti kod
  const r = await env.DB.prepare('UPDATE podrska_uplate SET racun = ? WHERE bon = ? AND racun IS NULL AND vraceno IS NULL').bind(ja.id, bon).run();
  if (!r.meta.changes) return json({ error: 'Taj kod je već iskorišten.' }, 409);
  return json({ ukras: u.ukras, ukrasi: await kupljeno(env, ja.id) });
}

// ---------------------------------------------------------------- Ko-fi webhook
// Ko-fi ponavlja poruku dok ne dobije 200, pa svaki komad ima stalan ključ (transakcija, rb).
async function kofi(req, env, ponuda, H) {
  const { json } = H;
  if (!env.DB || !env.KOFI_TOKEN) return json({ error: 'Podrška nije uključena.' }, 503);
  let d;
  try {
    const txt = await req.text();
    if (txt.length > 65536) throw new Error('prevelik zahtjev');
    d = JSON.parse(new URLSearchParams(txt).get('data'));
  } catch {
    return json({ error: 'Neispravan zahtjev.' }, 400);
  }
  if (!d || !H.sameStr(d.verification_token ?? '', env.KOFI_TOKEN)) return json({ error: 'Krivi token.' }, 401);
  // napojnice i članstva su podrška bez ičega zauzvrat: ne zapisuju se
  if (d.type !== 'Shop Order') return json({ ok: true, preskoceno: true });
  const transakcija = String(d.kofi_transaction_id || d.message_id || '').slice(0, 80);
  if (!transakcija) return json({ error: 'Nema oznake uplate.' }, 400);

  const poKodu = Object.fromEntries(Object.entries(ponuda).map(([id, k]) => [k.toLowerCase(), id]));
  const komadi = [];
  for (const s of Array.isArray(d.shop_items) ? d.shop_items : []) {
    const id = poKodu[String(s?.direct_link_code || '').toLowerCase()];
    if (!id) {
      console.error('podrska: nepoznata stavka', String(s?.direct_link_code).slice(0, 40), transakcija);
      continue;
    }
    const n = Math.min(KOLICINA_MAX, Math.max(1, Math.floor(Number(s.quantity)) || 1));
    for (let i = 0; i < n; i++) komadi.push(id);
  }
  if (!komadi.length) return json({ ok: true, preskoceno: true });

  const kod = kodIzTeksta(d.message);
  const nar = kod && (await env.DB.prepare('SELECT kod, racun FROM podrska_narudzbe WHERE kod = ?').bind(kod).first());
  const ima = new Set(nar ? await kupljeno(env, nar.racun) : []);
  for (const [rb, ukras] of komadi.entries()) {
    const racun = nar && !ima.has(ukras) ? nar.racun : null;
    const r = await env.DB.prepare('INSERT OR IGNORE INTO podrska_uplate (transakcija, rb, ukras, iznos, valuta, racun, bon, kreirano) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(transakcija, rb, ukras, rb ? null : String(d.amount ?? '').slice(0, 20), rb ? null : String(d.currency ?? '').slice(0, 8), racun, racun ? null : `DAR-${nasumicno(10)}`, Date.now())
      .run();
    if (racun && r.meta.changes) {
      ima.add(ukras);
      await env.DB.prepare('DELETE FROM podrska_narudzbe WHERE racun = ? AND ukras = ?').bind(racun, ukras).run();
    }
  }

  // komadi bez računa: kod za otključavanje ide kupcu na mail
  const { results: bonovi } = await env.DB.prepare('SELECT ukras, bon FROM podrska_uplate WHERE transakcija = ? AND bon IS NOT NULL AND racun IS NULL AND poslano IS NULL AND vraceno IS NULL ORDER BY rb').bind(transakcija).all();
  if (!bonovi.length) return json({ ok: true });
  const mail = String(d.email || '').trim();
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail)) {
    // autor igre kod vidi na /api/admin/podrska i šalje ga porukom na Ko-fiju
    console.error('podrska: kupac nema mail, kod čeka u popisu', transakcija);
    return json({ ok: true, bezMaila: true });
  }
  if (!(await H.posaljiMail(env, mailBon(mail, bonovi, H.baseUrl(req, env), H)))) return json({ error: 'Mail nije poslan.' }, 500);
  await env.DB.prepare('UPDATE podrska_uplate SET poslano = ? WHERE transakcija = ? AND bon IS NOT NULL').bind(Date.now(), transakcija).run();
  return json({ ok: true });
}

function mailBon(to, bonovi, base, { esc, mailOkvir }) {
  const ime = (id) => UKRASI[id]?.name || id;
  return {
    to,
    subject: 'Kod za ukras u igri Brodske šape',
    html: mailOkvir(`<p>Hvala na podršci igri <b>Brodske šape</b>!</p>
<p>${bonovi.length > 1 ? 'Kodovi za otključavanje' : 'Kod za otključavanje'}:</p>
<ul>${bonovi.map((x) => `<li>${esc(ime(x.ukras))}: <b style="font-size:18px">${esc(x.bon)}</b></li>`).join('')}</ul>
<p>U igri otvori <b>🎨 Ukrasi → 💛 Podrži igru</b>, upiši kod i ukras je na računu igrača. Svaki kod vrijedi jednom.</p>
<p><a href="${esc(base)}">${esc(base)}</a></p>
<p style="color:#666;font-size:13px">Predomislite li se u roku od 14 dana, javite se porukom na Ko-fiju. Vašu adresu nismo spremili.</p>`),
    text: `Hvala na podršci igri Brodske šape!

${bonovi.map((x) => `${ime(x.ukras)}: ${x.bon}`).join('\n')}

U igri otvori Ukrasi, pa Podrži igru, i upiši kod. Svaki kod vrijedi jednom.
Igra: ${base}
Predomislite li se u roku od 14 dana, javite se porukom na Ko-fiju. Vašu adresu nismo spremili.`,
  };
}

// ---------------------------------------------------------------- autor igre
async function admin(req, env, get, H) {
  const { json } = H;
  if (!env.DB || !env.ADMIN_KLJUC) return json({ error: 'Admin pristup nije postavljen.' }, 503);
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  if (!m || !H.sameStr(m[1], env.ADMIN_KLJUC)) {
    if (await H.ograniceno(env, await H.ipKljuc(req, env, 'podrskaadmin'), 20, 3600000)) return json({ error: 'Previše pokušaja.' }, 429);
    return json({ error: 'Krivi ključ.' }, 401);
  }
  if (get) {
    const { results } = await env.DB.prepare('SELECT transakcija, rb, ukras, iznos, valuta, bon, racun IS NOT NULL AS otkljucano, poslano, vraceno, kreirano FROM podrska_uplate ORDER BY kreirano DESC, rb LIMIT 500').all();
    return json({ uplate: results });
  }
  // povrat: novac se vraća na Ko-fiju, a ovdje se ukras miče s računa
  const b = await H.readJson(req, 1024).catch(() => ({}));
  const r = await env.DB.prepare('UPDATE podrska_uplate SET vraceno = ? WHERE transakcija = ? AND vraceno IS NULL').bind(Date.now(), String(b.vrati || '')).run();
  return r.meta.changes ? json({ ok: true, vraceno: r.meta.changes }) : json({ error: 'Te uplate nema ili je već vraćena.' }, 404);
}

// ---------------------------------------------------------------- održavanje
/** Neplaćene narudžbe starije od 60 dana. Tko plati kasnije, dobije kod na mail. */
export async function cistiPodrsku(env) {
  await env.DB.prepare('DELETE FROM podrska_narudzbe WHERE kreirano < ?').bind(Date.now() - NARUDZBA_DANA * DAN).run();
}

/** Brisanje računa: zapis uplate ostaje (povrat, knjigovodstvo), ali bez veze s igračem. */
export async function podrskaBezRacuna(env, racun) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM podrska_narudzbe WHERE racun = ?').bind(racun),
    env.DB.prepare('UPDATE podrska_uplate SET racun = ? WHERE racun = ?').bind(OBRISAN, racun),
  ]);
}
