-- Popis javnih servera na naslovnici (v1.60.10). Upisuje ga soba dok je domaćin spojen.
CREATE TABLE IF NOT EXISTS javni_serveri (
  kod TEXT PRIMARY KEY,             -- kod sobe
  ime TEXT NOT NULL,                -- ime koje je upisao domaćin
  naziv TEXT,                       -- ime koje je zadao autor igre (ima prednost)
  igraca INTEGER NOT NULL DEFAULT 0,
  najvise INTEGER NOT NULL DEFAULT 0,
  verzija TEXT,
  online INTEGER NOT NULL DEFAULT 0,
  vidjeno INTEGER NOT NULL DEFAULT 0, -- domaćin se javlja svake 2 min
  kreirano INTEGER NOT NULL,
  ip_hash TEXT,                     -- samo za ograničenje broja servera, nije IP adresa
  stalno INTEGER NOT NULL DEFAULT 0, -- 1 = uvijek na naslovnici, i dok je ugašen
  skriven INTEGER NOT NULL DEFAULT 0 -- 1 = autor igre ga je maknuo s popisa
);
