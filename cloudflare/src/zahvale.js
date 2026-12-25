// Zahvale pokroviteljima: natpis „Sponzorirano” na ploči u gradu i na ekranu učitavanja.
// Sve je isključeno dok u wrangler.jsonc i wrangler.ugradeno.jsonc ne piše "ZAHVALE": "1".
//
//   GET  /api/zahvale         što se danas prikazuje, svima isto
//   POST /api/zahvale/prikaz  { id, mjesto } jedan prikaz; pamti se samo dnevni zbroj, ništa o igraču
//   GET, POST /api/admin/zahvale (ADMIN_KLJUC)  popis s prikazima, { ime, tekst, tekstEn, od, do } za
//                             novu, { radnja: 'obrisi', id } za brisanje. Radi i dok je sve isključeno.

export const MJESTA = ['grad', 'ucitavanje'];
const NAJVISE = 3; // toliko ih stane na ploču
const PAMTI_MS = 60 * 1000;
const danBrod = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zagreb' }); // 2026-12-25
const DAN_RE = /^\d{4}-\d{2}-\d{2}$/;
// Zahvala djecu ne poziva na kupnju i ne vodi iz igre: bez adresa, brojeva telefona, cijena i popusta.
const ZABRANJENO = /https?:|www\.|\.(hr|com|eu|net|shop)\b|@|\d{6,}|€|%|\b(kup(i|ite|nja|nju)|naruči|popust|akcij|sniž|besplat|buy|order|sale\b|discount|free\b)/i;

const cisto = (v, n) => String(v ?? '').replace(/[\p{Cc}\p{Cf}<>]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const pravi = (d) => DAN_RE.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

/** Provjerena zahvala ili { greska }. */
export function cistaZahvala(b) {
  const z = { ime: cisto(b.ime, 40), tekst: cisto(b.tekst, 90), tekstEn: cisto(b.tekstEn, 90), od: String(b.od || ''), do: String(b.do || '') };
  if (z.ime.length < 2 || z.tekst.length < 2) return { greska: 'Upiši ime pokrovitelja i tekst zahvale.' };
  if (!pravi(z.od) || !pravi(z.do) || z.do < z.od) return { greska: 'Upiši prvi i zadnji dan, npr. 2027-01-31.' };
  if ([z.ime, z.tekst, z.tekstEn].some((t) => ZABRANJENO.test(t))) return { greska: 'Zahvala ne smije imati adresu, kontakt, cijenu ni poziv na kupnju.' };
  return z;
}

let spremna = null;
let zadnje = null; // { db, od, popis }
async function tablice(env) {
  if (spremna === env.DB) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS zahvale (id TEXT PRIMARY KEY, ime TEXT NOT NULL, tekst TEXT NOT NULL, tekst_en TEXT, od TEXT NOT NULL, do_dana TEXT NOT NULL, kreirano INTEGER NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS zahvale_prikazi (zahvala TEXT NOT NULL, dan TEXT NOT NULL, mjesto TEXT NOT NULL, broj INTEGER NOT NULL, PRIMARY KEY (zahvala, dan, mjesto))'),
  ]);
  spremna = env.DB;
}

async function aktivne(env, sada) {
  if (env.ZAHVALE !== '1' || !env.DB) return [];
  const dan = danBrod(sada);
  if (zadnje?.db === env.DB && zadnje.dan === dan && sada - zadnje.od < PAMTI_MS) return zadnje.popis;
  await tablice(env);
  const { results } = await env.DB.prepare('SELECT id, ime, tekst, tekst_en AS tekstEn FROM zahvale WHERE od <= ?1 AND do_dana >= ?1 ORDER BY kreirano LIMIT ?2').bind(dan, NAJVISE).all();
  zadnje = { db: env.DB, dan, od: sada, popis: results };
  return results;
}

export async function zahvale(req, env, url, { json, readJson }, zabranaAdmina) {
  const p = url.pathname;
  const sada = Date.now();
  if (p === '/api/zahvale' && req.method === 'GET') return json({ zahvale: await aktivne(env, sada) });
  if (p === '/api/zahvale/prikaz' && req.method === 'POST') {
    const b = await readJson(req, 500).catch(() => ({}));
    if (MJESTA.includes(b.mjesto) && (await aktivne(env, sada)).some((z) => z.id === b.id)) {
      await env.DB.prepare('INSERT INTO zahvale_prikazi (zahvala, dan, mjesto, broj) VALUES (?, ?, ?, 1) ON CONFLICT (zahvala, dan, mjesto) DO UPDATE SET broj = broj + 1').bind(b.id, danBrod(sada), b.mjesto).run();
    }
    return json({ ok: true });
  }
  if (p !== '/api/admin/zahvale') return json({ error: 'Nepoznata API putanja.' }, 404);

  const ne = await zabranaAdmina();
  if (ne) return ne;
  await tablice(env);
  if (req.method === 'POST') {
    const b = await readJson(req, 2000).catch(() => ({}));
    if (b.radnja === 'obrisi') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM zahvale WHERE id = ?').bind(String(b.id || '')),
        env.DB.prepare('DELETE FROM zahvale_prikazi WHERE zahvala = ?').bind(String(b.id || '')),
      ]);
    } else {
      const z = cistaZahvala(b);
      if (z.greska) return json({ error: z.greska }, 400);
      await env.DB.prepare('INSERT INTO zahvale (id, ime, tekst, tekst_en, od, do_dana, kreirano) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), z.ime, z.tekst, z.tekstEn || null, z.od, z.do, sada).run();
    }
    zadnje = null;
  }
  const { results } = await env.DB.prepare('SELECT id, ime, tekst, tekst_en AS tekstEn, od, do_dana AS "do" FROM zahvale ORDER BY kreirano').all();
  const pr = await env.DB.prepare('SELECT zahvala, dan, mjesto, broj FROM zahvale_prikazi ORDER BY dan').all();
  return json({
    ukljuceno: env.ZAHVALE === '1',
    zahvale: results.map((z) => ({ ...z, prikazi: pr.results.filter((r) => r.zahvala === z.id).map(({ dan, mjesto, broj }) => ({ dan, mjesto, broj })) })),
  });
}
