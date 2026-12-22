-- Dolina skloništa (v1.23): stvarna skloništa, njihovi psi, kodovi i partneri. Samo nove tablice.
CREATE TABLE IF NOT EXISTS sklonista (
  id TEXT PRIMARY KEY,
  stanje TEXT NOT NULL,             -- ceka | odobreno | pauzirano
  data TEXT NOT NULL,               -- javni podaci (JSON): ime, mjesto, opis, kontakt, trgovine za donacije
  osoba TEXT NOT NULL,              -- osoba za kontakt (vidi samo autor igre)
  mail TEXT NOT NULL,               -- mail za link (vidi samo autor igre)
  link_v INTEGER NOT NULL DEFAULT 1, -- povećaj: stari link za uređivanje prestaje vrijediti
  kreirano INTEGER NOT NULL,
  odobreno_u INTEGER,
  potvrdjeno INTEGER,               -- kad je sklonište zadnji put potvrdilo da je popis pasa točan
  izvor TEXT,                       -- popis se sam čita s javne stranice skloništa (ključ iz izvori.js)
  izvor_u INTEGER,                  -- zadnje uspješno čitanje
  izvor_greska TEXT
);
CREATE INDEX IF NOT EXISTS sklonista_mail ON sklonista(mail);
CREATE TABLE IF NOT EXISTS sklonista_psi (
  id TEXT PRIMARY KEY,
  skloniste TEXT NOT NULL,
  data TEXT NOT NULL,               -- ime, spol, pasmina, narav, opis, izgled … (JSON)
  status TEXT NOT NULL,             -- dostupan | rezerviran | lijecenje | udomljen
  udomljen_u INTEGER,
  slika_v INTEGER NOT NULL DEFAULT 0, -- 0 = nema fotografije
  slika_url TEXT,                   -- fotografija na stranici skloništa (samo za izvor)
  izvor_id TEXT,                    -- ista životinja na stranici skloništa
  izgled_ok INTEGER NOT NULL DEFAULT 1, -- 0 = izgled još treba prepoznati s fotografije
  srca INTEGER NOT NULL DEFAULT 0,  -- koliko su ga puta igrači pazili
  kreirano INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sklonista_psi_skloniste ON sklonista_psi(skloniste);
CREATE UNIQUE INDEX IF NOT EXISTS sklonista_psi_izvor ON sklonista_psi(skloniste, izvor_id);
CREATE TABLE IF NOT EXISTS sklonista_slike (
  pas TEXT PRIMARY KEY,
  tip TEXT NOT NULL,
  b64 TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sklonista_kodovi (
  kod TEXT PRIMARY KEY,
  skloniste TEXT NOT NULL,
  vrsta TEXT NOT NULL,              -- udomljen | donacija
  pas TEXT,
  ime_psa TEXT,
  izgled TEXT,
  kreirano INTEGER NOT NULL,
  racun TEXT,                       -- račun koji ga je iskoristio
  dog_id TEXT,
  iskoristeno INTEGER
);
CREATE INDEX IF NOT EXISTS sklonista_kodovi_skloniste ON sklonista_kodovi(skloniste);
CREATE TABLE IF NOT EXISTS sklonista_briga (
  pas TEXT NOT NULL,
  racun TEXT NOT NULL,
  dan TEXT NOT NULL,
  PRIMARY KEY (pas, racun, dan)
);
CREATE TABLE IF NOT EXISTS sklonista_partneri (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,               -- naziv, vrsta, mjesto, url, ponuda (JSON)
  kreirano INTEGER NOT NULL
);
