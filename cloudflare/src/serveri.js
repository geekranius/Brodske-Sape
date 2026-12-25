// Popis javnih servera na naslovnici (D1 tablica javni_serveri).
// U popis upisuje samo soba (Durable Object) čiji se domaćin predstavio ključem svog svijeta, pa
// nitko ne može objaviti tuđi server. IP adresa domaćina ne izlazi iz Workera: u bazi je samo njezin
// zaštićeni oblik, a veza s igračima javnog servera ide preko releja (vidi samoRelej).
import { cistoImeServera, pristojno, IGRACA_NAJVISE } from '../../public/js/javno.js';

export const ZASTARI_MS = 5 * 60 * 1000; // domaćin se javlja svake 2 min; tko utihne, nestaje s popisa
export const UPIS_RAZMAK = 10 * 1000;
const PO_ADRESI = 3;
const UKUPNO = 20; // promet releja je besplatan do 1000 GB mjesečno, pa broj javnih servera ima granicu
const DAN = 24 * 60 * 60 * 1000;

const broj = (v, naj) => Math.max(0, Math.min(naj, Math.round(Number(v) || 0)));

/** Server koji je autor igre stavio na naslovnicu (red.stalno), ili null. */
export async function redServera(env, kod) {
  if (!env.DB) return null;
  return env.DB.prepare('SELECT * FROM javni_serveri WHERE kod = ?').bind(kod).first().catch(() => null);
}

/** Domaćin javlja da je server javan. Vraća { ok, ime } ili { razlog }. prvi: još nije na popisu. */
export async function upisiServer(env, kod, msg, ipHash, prvi, sada = Date.now()) {
  if (!env.DB || !env.TURN_KEY_ID) return { razlog: 'Javni serveri ovdje trenutno nisu dostupni.' };
  const ime = cistoImeServera(msg.ime);
  if (ime.length < 2) return { razlog: 'Upiši ime servera.' };
  if (!pristojno(ime)) return { razlog: 'To ime ne može na popis. Odaberi drugo, bez ružnih riječi i podataka za kontakt.' };
  if (prvi) {
    const r = await env.DB.prepare('SELECT COUNT(*) AS svi, SUM(ip_hash = ?) AS moji FROM javni_serveri WHERE online = 1 AND stalno = 0 AND vidjeno > ? AND kod <> ?').bind(ipHash, sada - ZASTARI_MS, kod).first();
    const stalan = (await redServera(env, kod))?.stalno;
    if (!stalan && r.moji >= PO_ADRESI) return { razlog: `S iste mreže mogu raditi najviše ${PO_ADRESI} javna servera.` };
    if (!stalan && r.svi >= UKUPNO) return { razlog: 'Trenutno radi najveći broj javnih servera. Pokušaj kasnije.' };
  }
  const najvise = broj(msg.najvise, IGRACA_NAJVISE);
  const red = await env.DB.prepare(
    `INSERT INTO javni_serveri (kod, ime, igraca, najvise, verzija, online, vidjeno, kreirano, ip_hash) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6, ?7)
     ON CONFLICT(kod) DO UPDATE SET ime = ?2, igraca = ?3, najvise = ?4, verzija = ?5, online = 1 - skriven, vidjeno = ?6, ip_hash = ?7
     RETURNING naziv, skriven`
  )
    .bind(kod, ime, broj(msg.igraca, 99), najvise, String(msg.verzija || '').replace(/[^\d.]/g, '').slice(0, 12), sada, ipHash)
    .first();
  if (red?.skriven) return { razlog: 'Autor igre je ovaj server maknuo s popisa.' };
  return { ok: true, ime: red?.naziv || ime };
}

export async function ugasiServer(env, kod) {
  if (!env.DB) return;
  await env.DB.prepare('UPDATE javni_serveri SET online = 0, igraca = 0 WHERE kod = ? AND online = 1').bind(kod).run().catch((e) => console.error('serveri', e));
}

export async function popisServera(env, sada = Date.now()) {
  const { results } = await env.DB.prepare(
    `SELECT kod, ime, naziv, igraca, najvise, stalno, (online = 1 AND vidjeno > ?1) AS radi FROM javni_serveri
     WHERE skriven = 0 AND (stalno = 1 OR (online = 1 AND vidjeno > ?1)) ORDER BY stalno DESC, igraca DESC, kreirano LIMIT 50`
  )
    .bind(sada - ZASTARI_MS)
    .all();
  return results.map((r) => ({ kod: r.kod, ime: r.naziv || r.ime, igraca: r.radi ? r.igraca : 0, najvise: r.najvise, radi: !!r.radi, istaknut: !!r.stalno }));
}

export async function ocistiServere(env, sada = Date.now()) {
  await env.DB.prepare('DELETE FROM javni_serveri WHERE stalno = 0 AND skriven = 0 AND vidjeno < ?').bind(sada - DAN).run();
}

/** GET /api/serveri i, uz ADMIN_KLJUC, /api/admin/serveri (GET popis, POST { kod, naziv, stalno, skriven, blokiran }). */
export async function serveri(req, env, url, { json, sameStr, readJson }, KOD_RE) {
  if (!env.DB) return json({ serveri: [] });
  if (url.pathname === '/api/serveri') return json({ serveri: await popisServera(env) });
  const m = String(req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/);
  if (!env.ADMIN_KLJUC || !m || !sameStr(m[1], env.ADMIN_KLJUC)) return json({ error: 'Krivi ključ.' }, 401);
  if (req.method === 'POST') {
    const b = await readJson(req).catch(() => ({}));
    const kod = String(b.kod || '').toUpperCase();
    if (!KOD_RE.test(kod)) return json({ error: 'Neispravan kod sobe.' }, 400);
    const stari = (await redServera(env, kod)) || { naziv: null, stalno: 0, skriven: 0 };
    // blokada: soba se više ne može otvoriti (kršenje licence); server usput nestaje i s popisa
    if ('blokiran' in b) await env.SOBE.get(env.SOBE.idFromName(kod)).fetch('https://soba/blokada', { method: 'POST', body: JSON.stringify({ blokirano: !!b.blokiran }) });
    const naziv = 'naziv' in b ? cistoImeServera(b.naziv) || null : stari.naziv;
    const stalno = 'stalno' in b ? +!!b.stalno : stari.stalno;
    const skriven = 'skriven' in b ? +!!b.skriven : 'blokiran' in b ? +!!b.blokiran : stari.skriven;
    await env.DB.prepare(
      `INSERT INTO javni_serveri (kod, ime, naziv, stalno, skriven, kreirano) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(kod) DO UPDATE SET naziv = ?3, stalno = ?4, skriven = ?5, online = CASE WHEN ?5 = 1 THEN 0 ELSE online END`
    )
      .bind(kod, naziv || kod, naziv, stalno, skriven, Date.now())
      .run();
  }
  const { results } = await env.DB.prepare('SELECT kod, ime, naziv, igraca, najvise, verzija, online, vidjeno, kreirano, stalno, skriven FROM javni_serveri ORDER BY vidjeno DESC LIMIT 200').all();
  return json({ serveri: results });
}

// ---------------------------------------------------------------- skrivena IP adresa
const bezAdrese = (s) => s.replace(/ raddr \S+ rport \d+/g, ' raddr 0.0.0.0 rport 0');
const jeRelej = (s) => / typ relay\b/.test(s);

/**
 * Poruka za spajanje bez podataka iz kojih se vidi adresa igrača ili domaćina: prolaze samo relejni
 * kandidati. Vrijedi i kad igra na drugoj strani ima staru verziju. null = poruka se ne šalje.
 */
export function samoRelej(data) {
  if (!data || typeof data !== 'object') return null;
  if (data.ice) {
    const k = String(data.ice.candidate || '');
    if (k && !jeRelej(k)) return null;
    return { ice: { candidate: bezAdrese(k), sdpMid: data.ice.sdpMid ?? null, sdpMLineIndex: data.ice.sdpMLineIndex ?? null } };
  }
  if (data.sdp && typeof data.sdp.sdp === 'string') {
    const sdp = data.sdp.sdp
      .split(/\r?\n/)
      .filter((r) => !r.startsWith('a=candidate:') || jeRelej(r))
      .map((r) => (r.startsWith('a=candidate:') ? bezAdrese(r) : r.replace(/^(c=|o=.* )IN IP([46]) \S+/, (_, p, v) => `${p}IN IP${v} ${v === '6' ? '::' : '0.0.0.0'}`)))
      .join('\r\n');
    return { sdp: { type: data.sdp.type, sdp } };
  }
  return null;
}

/**
 * Server iz konzole s verzijom 1.75.0–1.76.1 prelazi na novu i usred utakmice. Njegovoj stranici zato
 * kažemo da nove nema: host.mjs (bez zaglavlja Origin) novu vidi i prijeđe na nju kad nitko ne igra.
 * Od 1.76.2 stranica sama pričeka kraj igre i javi se s ?ceka=1.
 */
export const verzijaZa = (req, url, ziva) => (/^http:\/\/127\.0\.0\.1:\d+$/.test(req.headers.get('origin') || '') && !url.searchParams.has('ceka') ? '1.76.1' : ziva);
