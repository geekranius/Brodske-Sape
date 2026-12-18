-- Baza zajednice Brodskih šapa (Cloudflare D1).
-- Pokretanje: npx wrangler d1 execute brodske-sape --remote --file=schema.sql
-- Migracije samo dodavanjem stupaca s defaultima.
CREATE TABLE IF NOT EXISTS igraci (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,              -- mail za obavijesti: igrača (16+) ili roditelja (mlađi od 16)
  ime TEXT NOT NULL,                -- ime iz igre (nadimak)
  pas TEXT NOT NULL,                -- roxy | mo | koda | rexe
  odrasla INTEGER NOT NULL,         -- 1 = igrač ima 16+, 0 = pristanak dao roditelj
  potvrdjeno INTEGER NOT NULL DEFAULT 0,
  token_hash TEXT NOT NULL,         -- SHA-256 tokena kojim igra šalje napredak
  pristanak_verzija TEXT NOT NULL,  -- verzija teksta privole koju je korisnik prihvatio
  kreirano INTEGER NOT NULL,
  potvrdjeno_u INTEGER,
  ip_hash TEXT,                     -- samo za ograničenje broja prijava, nije IP adresa
  razina INTEGER,
  razina_ime TEXT,
  xp INTEGER,
  kosti INTEGER,
  questovi INTEGER,
  questovi_ukupno INTEGER,
  postignuca INTEGER,
  regije TEXT,
  stvarni_km REAL,
  napredak_u INTEGER
);
CREATE INDEX IF NOT EXISTS igraci_email ON igraci(email, pas);
CREATE INDEX IF NOT EXISTS igraci_token ON igraci(token_hash);
CREATE INDEX IF NOT EXISTS igraci_ip ON igraci(ip_hash, kreirano);

-- Prijave bugova, ideja i prijedloga iz igre (v1.5). Prosljeđuju se kao issue na GitHub
-- kad je postavljena tajna GITHUB_TOKEN; do tada čekaju ovdje i šalju se kasnije.
CREATE TABLE IF NOT EXISTS prijedlozi (
  id TEXT PRIMARY KEY,
  vrsta TEXT NOT NULL,              -- bug | ideja | izmjena | svijet | drugo
  naslov TEXT NOT NULL,
  opis TEXT NOT NULL,
  kontekst TEXT,                    -- JSON: verzija, kraj, uređaj… (bez osobnih podataka)
  ime TEXT,                         -- ime iz igre, samo ako se igrač htio potpisati
  kreirano INTEGER NOT NULL,
  ip_hash TEXT,                     -- samo za ograničenje broja prijava
  issue_broj INTEGER,
  issue_url TEXT,
  greska TEXT
);
CREATE INDEX IF NOT EXISTS prijedlozi_ip ON prijedlozi(ip_hash, kreirano);
CREATE INDEX IF NOT EXISTS prijedlozi_cekaju ON prijedlozi(issue_broj, kreirano);
