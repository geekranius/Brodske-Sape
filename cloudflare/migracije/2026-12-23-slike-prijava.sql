-- Slika ekrana uz prijavu iz igre (v1.60.5), samo kad je igrač to označio. Vidi je samo autor igre
-- (ADMIN_KLJUC), na javni GitHub ide samo poveznica. Briše se nakon 60 dana.
CREATE TABLE IF NOT EXISTS prijave_slike (
  prijedlog TEXT PRIMARY KEY,       -- prijedlozi.id
  tip TEXT NOT NULL,
  b64 TEXT NOT NULL,
  kreirano INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS prijave_slike_kad ON prijave_slike(kreirano);
