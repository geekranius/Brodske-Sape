// Knjiga bodova (faza 3 plana povezivanja s Paw to Paw): aplikacija ne javlja više ukupni XP,
// nego pojedinačne aktivnosti s dokazom (šetnja: vrijeme, trajanje, km s GPS-a; trening:
// trajanje i broj ponavljanja; savladana vještina). Ovdje se svaka provjeri i pretvori u
// nagradu u igri; poslužitelj pazi na duplikate, preklapanja i dnevne stropove.
// Čiste funkcije bez baze, da se mogu testirati (tests/knjiga.test.mjs).

export const DAN_MS = 24 * 60 * 60 * 1000;
export const STAROST_MAX = 7 * DAN_MS; // starije aktivnosti ne donose nagradu (stari trud pokriva jednokratni uvoz)
export const BUDUCNOST_MAX = 5 * 60 * 1000;

// dnevni stropovi (po danu aktivnosti, UTC) iz plana: 10 km šetnje, 5 treninga
export const STROP = { km: 10, treninga: 5, xp: 250, kosti: 200 };
// najveća prosječna brzina šetnje sa psom (km/h); brže je trčanje, bicikl ili auto
export const BRZINA_MAX = 10;
// između dva treninga barem 5 min (jedna sesija se ne smije rezati na više manjih)
export const RAZMAK_TRENINGA = 5 * 60 * 1000;
// nizovi dana zaredom s potvrđenom šetnjom ili treningom: jednokratno po vezi
export const NIZOVI = [
  { dana: 3, xp: 30, kosti: 30 },
  { dana: 7, xp: 80, kosti: 80 },
  { dana: 30, xp: 300, kosti: 300 },
];

export const dan = (t) => new Date(t).toISOString().slice(0, 10);
const broj = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : Number.NaN);
const tekst = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const ID_RE = /^[A-Za-z0-9:._-]{1,80}$/;

// Očisti stavku iz zahtjeva. Vraća { ok: false, razlog } ili { ok: true, a } (normalizirana aktivnost).
export function procitaj(raw, sada = Date.now()) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, razlog: 'neispravno' };
  const id = String(raw.id ?? '');
  if (!ID_RE.test(id)) return { ok: false, razlog: 'neispravno' };
  const vrsta = raw.kind;
  const vrijeme = (t) => {
    const x = broj(t);
    if (!Number.isFinite(x)) return null;
    if (x > sada + BUDUCNOST_MAX) return 'buducnost';
    if (x < sada - STAROST_MAX) return 'staro';
    return x;
  };
  if (vrsta === 'walk') {
    const start = vrijeme(raw.start);
    const kraj = broj(raw.end);
    const sek = broj(raw.dur);
    if (start === null || !Number.isFinite(kraj) || !Number.isFinite(sek)) return { ok: false, razlog: 'neispravno', id };
    if (typeof start === 'string') return { ok: false, razlog: start, id };
    if (kraj > sada + BUDUCNOST_MAX) return { ok: false, razlog: 'buducnost', id };
    const min = sek / 60;
    if (min < 5) return { ok: false, razlog: 'prekratko', id };
    if (min > 240 || kraj - start > 6 * 60 * 60 * 1000) return { ok: false, razlog: 'predugo', id };
    if (kraj - start < sek * 1000 - 60000) return { ok: false, razlog: 'nemoguce', id }; // kretanje dulje od šetnje
    const gps = raw.gps === true && Number.isFinite(broj(raw.pts)) && raw.pts >= 10;
    const km = Number.isFinite(broj(raw.km)) ? Math.max(0, raw.km) : 0;
    if (km > 40) return { ok: false, razlog: 'nemoguce', id };
    if (gps && km / (min / 60) > BRZINA_MAX) return { ok: false, razlog: 'prebrzo', id };
    // bez GPS traga kilometri se ne računaju (ručni unos), samo vrijeme
    return { ok: true, a: { id, vrsta: 'walk', at: start, kraj: Math.max(kraj, start + sek * 1000), min, km: gps ? Math.round(km * 100) / 100 : 0, gps } };
  }
  if (vrsta === 'training') {
    const at = vrijeme(raw.at);
    if (at === null) return { ok: false, razlog: 'neispravno', id };
    if (typeof at === 'string') return { ok: false, razlog: at, id };
    const n = Math.floor(broj(raw.reps));
    const sek = broj(raw.dur);
    if (!Number.isFinite(n) || n < 3) return { ok: false, razlog: 'prekratko', id };
    if (Number.isFinite(sek) && sek < 60) return { ok: false, razlog: 'prekratko', id };
    if (n > 200 || (Number.isFinite(sek) && sek > 2 * 60 * 60)) return { ok: false, razlog: 'nemoguce', id };
    return { ok: true, a: { id, vrsta: 'training', at, kraj: at + (Number.isFinite(sek) ? sek * 1000 : 0), reps: Math.min(n, 50), skill: tekst(raw.skill, 40) } };
  }
  if (vrsta === 'skill') {
    const at = vrijeme(raw.at);
    if (at === null) return { ok: false, razlog: 'neispravno', id };
    if (typeof at === 'string') return { ok: false, razlog: at, id };
    const skill = tekst(raw.skill, 40);
    if (!skill) return { ok: false, razlog: 'neispravno', id };
    // jedna nagrada po vještini, bez obzira na id koji aplikacija pošalje
    return { ok: true, a: { id: 'skill:' + skill.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 40), vrsta: 'skill', at, kraj: at, skill, naziv: tekst(raw.title, 60) || skill } };
  }
  return { ok: false, razlog: 'nepoznato', id };
}

// Nagrada za provjerenu aktivnost uz stanje dana. stanje = { km, treninga, xp, kosti, setnje: [[od, do]], treninzi: [at] }
export function nagrada(a, stanje) {
  if (a.vrsta === 'walk') {
    if (stanje.setnje.some(([od, kraj]) => a.at < kraj && a.kraj > od)) return { ok: false, razlog: 'preklapanje' };
    const km = Math.max(0, Math.min(a.km, STROP.km - stanje.km));
    const min = Math.min(a.min, 120);
    const r = { xp: Math.round(Math.min(80, km * 15 + min * 0.4)), kosti: Math.round(Math.min(60, km * 12 + min * 0.3)), km: Math.round(km * 10) / 10 };
    r.tekst = a.km ? `Stvarna šetnja: ${Math.round(a.km * 10) / 10} km, ${Math.round(a.min)} min` : `Stvarna šetnja: ${Math.round(a.min)} min`;
    return { ok: true, ...strop(r, stanje) };
  }
  if (a.vrsta === 'training') {
    if (stanje.treninga >= STROP.treninga) return { ok: false, razlog: 'strop' };
    if (stanje.treninzi.some((t) => Math.abs(t - a.at) < RAZMAK_TRENINGA)) return { ok: false, razlog: 'preklapanje' };
    const r = { xp: Math.round(Math.min(40, 10 + a.reps * 1.5)), kosti: Math.round(Math.min(30, 6 + a.reps)), km: 0, tekst: `Trening u stvarnosti${a.skill ? `: ${a.skill}` : ''}` };
    return { ok: true, ...strop(r, stanje) };
  }
  if (a.vrsta === 'skill') {
    return { ok: true, ...strop({ xp: 50, kosti: 25, km: 0, tekst: `Savladana vještina: ${a.naziv}` }, stanje) };
  }
  return { ok: false, razlog: 'nepoznato' };
}

function strop(r, stanje) {
  const xp = Math.max(0, Math.min(r.xp, STROP.xp - stanje.xp));
  const kosti = Math.max(0, Math.min(r.kosti, STROP.kosti - stanje.kosti));
  return { ...r, xp, kosti, ograniceno: xp < r.xp || kosti < r.kosti };
}

// dodaj prihvaćenu aktivnost u stanje dana (za više aktivnosti u istom zahtjevu)
export function upisi(stanje, a, r) {
  stanje.km += r.km || 0;
  stanje.xp += r.xp;
  stanje.kosti += r.kosti;
  if (a.vrsta === 'walk') stanje.setnje.push([a.at, a.kraj]);
  if (a.vrsta === 'training') {
    stanje.treninga += 1;
    stanje.treninzi.push(a.at);
  }
}

// stanje dana iz zapisa knjige (prihvaćeni redovi tog dana)
export function stanjeDana(redovi) {
  const s = { km: 0, treninga: 0, xp: 0, kosti: 0, setnje: [], treninzi: [] };
  for (const r of redovi) {
    if (r.odbijeno || r.vrsta === 'niz') continue; // nagrade za niz ne troše dnevni strop
    s.km += r.km || 0;
    s.xp += r.xp || 0;
    s.kosti += r.kosti || 0;
    if (r.vrsta === 'walk') s.setnje.push([r.at, r.kraj]);
    if (r.vrsta === 'training') {
      s.treninga += 1;
      s.treninzi.push(r.at);
    }
  }
  return s;
}

// najdulji niz dana zaredom koji završava zadnjim danom s aktivnošću (dani: 'YYYY-MM-DD')
export function niz(dani) {
  const skup = new Set(dani);
  if (!skup.size) return 0;
  const zadnji = [...skup].sort().pop();
  let n = 0;
  for (let t = Date.parse(zadnji + 'T00:00:00Z'); skup.has(dan(t)); t -= DAN_MS) n++;
  return n;
}

// koje nagrade za niz treba dodijeliti (one koje još nisu dodijeljene)
export function noviNizovi(duljina, dodijeljeno) {
  return NIZOVI.filter((x) => duljina >= x.dana && !dodijeljeno.includes('niz:' + x.dana));
}

export const RAZLOZI = {
  neispravno: 'Neispravni podaci.',
  nepoznato: 'Nepoznata vrsta aktivnosti.',
  buducnost: 'Vrijeme je u budućnosti.',
  staro: 'Starije od 7 dana.',
  prekratko: 'Prekratko.',
  predugo: 'Predugo.',
  nemoguce: 'Podaci nisu mogući.',
  prebrzo: 'Prebrzo za šetnju sa psom.',
  preklapanje: 'Preklapa se s drugom aktivnošću.',
  strop: 'Dnevni strop je dosegnut.',
};
