-- „Podrži igru” (v1.30): ukrasi kupljeni u Ko-fi trgovini. Samo nove tablice, bez podataka o kupcu.
CREATE TABLE IF NOT EXISTS podrska_narudzbe (
  kod TEXT PRIMARY KEY,             -- SAPA-XXXXXX, kupac ga upiše u poruku na Ko-fiju
  racun TEXT NOT NULL,
  ukras TEXT NOT NULL,
  kreirano INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS podrska_narudzbe_racun ON podrska_narudzbe(racun, ukras);
CREATE TABLE IF NOT EXISTS podrska_uplate (
  transakcija TEXT NOT NULL,        -- oznaka uplate na Ko-fiju
  rb INTEGER NOT NULL,              -- komad unutar uplate
  ukras TEXT NOT NULL,
  iznos TEXT,                       -- iznos cijele uplate, samo na prvom komadu
  valuta TEXT,
  racun TEXT,                       -- račun na kojem je otključan; 'obrisan' = račun je izbrisan
  bon TEXT UNIQUE,                  -- DAR-XXXXXXXXXX kad uplata nije vezana uz račun
  poslano INTEGER,                  -- kad je bon poslan kupcu
  vraceno INTEGER,                  -- povrat novca: ukras se miče s računa
  kreirano INTEGER NOT NULL,
  PRIMARY KEY (transakcija, rb)
);
CREATE INDEX IF NOT EXISTS podrska_uplate_racun ON podrska_uplate(racun);
