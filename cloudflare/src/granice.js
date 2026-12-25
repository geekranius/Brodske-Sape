// Granice napretka koji igra sprema na račun. Napredak računa preglednik igrača, pa ga prepravljena igra
// može izmisliti. Ovdje se odbija samo ono što ni najbolji igrač ne može: previše XP-a ili kostiju u
// kratkom vremenu. Oprema i questovi se ne provjeravaju.
//
// Računa se od početnog stanja (racun_granica), koje se pomakne najviše jednom u 24 h, pa jedno
// spremanje najčešće ništa ne upisuje.
const SAT = 60 * 60 * 1000;
const DAN = 24 * SAT;
const NAJDULJE = 72 * SAT; // toliko se najviše računa igraču koji je dugo igrao bez veze

// Odmah: najveći questovi donose oko 6400 XP, a s bonusima i nekoliko puta više. Svih 192 questova zajedno
// nosi oko 92 000 XP. Kosti imaju veću granicu jer ih igrači smiju poklanjati.
export const GRANICE = {
  xp: { odmah: 30_000, naSat: 10_000, prijenos: 1_000_000 },
  kosti: { odmah: 100_000, naSat: 20_000, prijenos: 2_000_000 },
};

const broj = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : 0);

export const stanjeNapretka = (data) => ({ xp: broj(data?.xp), kosti: broj(data?.bones) });

/** Stari napredak iz datoteke ili sa svijeta: ne zna se koliko je dugo nastajao, pa vrijedi samo strop. */
export function prijenosMoguc(data) {
  const s = stanjeNapretka(data);
  return s.xp <= GRANICE.xp.prijenos && s.kosti <= GRANICE.kosti.prijenos;
}

/** Je li `novo` moguće ako je u trenutku `pocetak.od` stanje bilo `pocetak`? */
export function moguce(pocetak, novo, sada) {
  const sati = Math.min(NAJDULJE, Math.max(0, sada - pocetak.od)) / SAT;
  return ['xp', 'kosti'].every((k) => novo[k] <= pocetak[k] + GRANICE[k].odmah + GRANICE[k].naSat * sati);
}

let spremna = null;
export function tablicaGranica(env) {
  if (spremna === env.DB) return;
  return env.DB.prepare('CREATE TABLE IF NOT EXISTS racun_granica (racun TEXT NOT NULL, dog_id TEXT NOT NULL, xp REAL NOT NULL, kosti REAL NOT NULL, od INTEGER NOT NULL, PRIMARY KEY (racun, dog_id))')
    .run()
    .then(() => {
      spremna = env.DB;
    });
}

export async function zapisiPocetak(env, racun, dogId, s, od) {
  await tablicaGranica(env);
  await env.DB.prepare('INSERT INTO racun_granica (racun, dog_id, xp, kosti, od) VALUES (?, ?, ?, ?, ?) ON CONFLICT (racun, dog_id) DO UPDATE SET xp = excluded.xp, kosti = excluded.kosti, od = excluded.od')
    .bind(racun, dogId, s.xp, s.kosti, od)
    .run();
}

/** Smije li se ovaj napredak spremiti na račun? */
export async function unutarGranice(env, racun, dogId, data, sada) {
  await tablicaGranica(env);
  let p = await env.DB.prepare('SELECT xp, kosti, od FROM racun_granica WHERE racun = ? AND dog_id = ?').bind(racun, dogId).first();
  if (!p || sada - p.od > DAN) {
    // novo početno stanje je ono što je račun zadnje primio
    const r = await env.DB.prepare("SELECT json_extract(data, '$.xp') AS xp, json_extract(data, '$.bones') AS bones, azurirano FROM racun_psi WHERE racun = ? AND dog_id = ?").bind(racun, dogId).first();
    p = { ...stanjeNapretka(r), od: r?.azurirano || sada };
    await zapisiPocetak(env, racun, dogId, p, p.od);
  }
  return moguce(p, stanjeNapretka(data), sada);
}
