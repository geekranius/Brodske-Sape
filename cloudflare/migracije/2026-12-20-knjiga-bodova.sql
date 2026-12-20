-- v1.10: knjiga bodova (faza 3): aktivnosti iz Paw to Paw s dokazom, provjerene na poslužitelju
-- npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-20-knjiga-bodova.sql
-- (Worker tablicu stvori i sam pri prvom zahtjevu, ova datoteka je za ručnu provjeru i nove baze.)
CREATE TABLE IF NOT EXISTS most_knjiga (
  veza TEXT NOT NULL,               -- most_veze.id
  id TEXT NOT NULL,                 -- id aktivnosti iz aplikacije (bez duplića)
  vrsta TEXT NOT NULL,              -- walk | training | skill | niz
  dan TEXT NOT NULL,                -- dan aktivnosti (UTC, YYYY-MM-DD)
  at INTEGER NOT NULL,              -- početak aktivnosti
  kraj INTEGER,
  km REAL NOT NULL DEFAULT 0,       -- priznati kilometri (samo uz GPS)
  xp INTEGER NOT NULL DEFAULT 0,
  kosti INTEGER NOT NULL DEFAULT 0,
  odbijeno TEXT,                    -- razlog ako aktivnost nije priznata
  tekst TEXT,
  kreirano INTEGER NOT NULL,
  PRIMARY KEY (veza, id)
);
CREATE INDEX IF NOT EXISTS most_knjiga_dan ON most_knjiga(veza, dan);
