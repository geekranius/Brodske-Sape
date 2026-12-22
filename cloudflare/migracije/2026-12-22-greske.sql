-- Greške koje je igra dobila kod igrača (v1.27). Ista greška je jedan red s brojačem.
-- Bez imena, računa i IP adrese. Briše se 90 dana nakon zadnjeg pojavljivanja.
CREATE TABLE IF NOT EXISTS greske (
  otisak TEXT PRIMARY KEY,          -- skraćeni SHA-256 mjesta i poruke bez brojeva
  vrsta TEXT NOT NULL,              -- js | konzola | poruka | server
  mjesto TEXT NOT NULL DEFAULT '',  -- npr. "Moj pas"
  poruka TEXT NOT NULL,
  detalji TEXT,                     -- zadnji poznati detalji (npr. vrsta i veličina datoteke)
  stog TEXT,
  verzija TEXT,                     -- verzija igre pri zadnjem pojavljivanju
  kontekst TEXT,                    -- JSON zadnjeg pojavljivanja: uređaj, kraj, grafika…
  broj INTEGER NOT NULL DEFAULT 1,
  prvi INTEGER NOT NULL,
  zadnji INTEGER NOT NULL,
  issue_broj INTEGER,
  issue_url TEXT
);
CREATE INDEX IF NOT EXISTS greske_zadnji ON greske(zadnji);
