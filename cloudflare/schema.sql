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

-- Slika ekrana uz prijavu iz igre (v1.60.5), samo kad je igrač to označio. Vidi je samo autor igre
-- (ADMIN_KLJUC), na javni GitHub ide samo poveznica. Briše se nakon 60 dana.
CREATE TABLE IF NOT EXISTS prijave_slike (
  prijedlog TEXT PRIMARY KEY,       -- prijedlozi.id
  tip TEXT NOT NULL,
  b64 TEXT NOT NULL,
  kreirano INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS prijave_slike_kad ON prijave_slike(kreirano);

-- Most za Šapa po šapa kad igra radi u pregledniku (v1.5). Veza = jedan pas u jednom svijetu.
-- Svijet (server u kartici) zna tajnu veze i šalje sažetak napretka; aplikacija dobije token.
-- Tokeni i tajne čuvaju se samo kao SHA-256 hash.
CREATE TABLE IF NOT EXISTS most_veze (
  id TEXT PRIMARY KEY,
  tajna_hash TEXT NOT NULL,
  dog_id TEXT NOT NULL,
  sazetak TEXT,                     -- JSON kao /api/progress na Node serveru
  azurirano INTEGER,
  kreirano INTEGER NOT NULL,
  nagrade TEXT NOT NULL DEFAULT '[]',   -- nagrade koje igra još nije preuzela
  vidjeno TEXT NOT NULL DEFAULT '[]',   -- id-jevi aktivnosti (bez duplića)
  dan TEXT,
  dan_kosti INTEGER NOT NULL DEFAULT 0,
  dan_xp INTEGER NOT NULL DEFAULT 0,
  app_xp INTEGER,                   -- zadnji ukupni XP psa u aplikaciji (NULL = još nije uvezen)
  app_pas TEXT                      -- ime, spol, pasmina i izgled psa iz aplikacije (JSON)
);
CREATE TABLE IF NOT EXISTS most_tokeni (
  hash TEXT PRIMARY KEY,
  veza TEXT NOT NULL,
  kreirano INTEGER NOT NULL,
  koristeno INTEGER,
  oznaka TEXT
);
CREATE INDEX IF NOT EXISTS most_tokeni_veza ON most_tokeni(veza);
CREATE TABLE IF NOT EXISTS most_kodovi (
  kod TEXT PRIMARY KEY,
  veza TEXT NOT NULL,
  istice INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS most_kodovi_veza ON most_kodovi(veza);
-- knjiga bodova: aktivnosti iz Paw to Paw provjerene na poslužitelju (faza 3)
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
-- jednostavno ograničenje broja zahtjeva (briše se svaki dan)
CREATE TABLE IF NOT EXISTS ogranicenja (
  kljuc TEXT NOT NULL,
  kreirano INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS ogranicenja_kljuc ON ogranicenja(kljuc, kreirano);

-- Korisnički računi igrača (v1.7). Napredak svakog psa sprema se na račun igrača,
-- pa igrač ima svoj napredak na kojem god se serveru igra. Lozinke: PBKDF2 + tajni papar.
CREATE TABLE IF NOT EXISTS racuni (
  id TEXT PRIMARY KEY,
  ime TEXT NOT NULL,                -- korisničko ime kako ga igrač piše (prikazuje se iznad psa)
  ime_kljuc TEXT NOT NULL UNIQUE,   -- malim slovima, bez kvačica i razmaka (nitko ne može uzeti "sličnu" verziju imena)
  lozinka TEXT NOT NULL,            -- pbkdf2$iteracije$sol$hash
  kreirano INTEGER NOT NULL,
  prijava_u INTEGER,
  ip_hash TEXT,                     -- samo za ograničenje broja novih računa
  email TEXT,                       -- (v1.7.1) link za novu lozinku i tjedni pregled; igrača ili roditelja
  tjedno INTEGER NOT NULL DEFAULT 1, -- šalji tjedni mail s napretkom
  tjedno_u INTEGER,                 -- kad je poslan zadnji tjedni mail
  tjedno_sazetak TEXT,              -- sažeci pasa iz zadnjeg tjednog maila (za "ovaj tjedan")
  zajednica INTEGER NOT NULL DEFAULT 0, -- (v1.7.3) Zajednica: 0 ne, 1 čeka potvrdu maila, 2 potvrđeno
  odrasla INTEGER,                  -- 1 = 16+, 0 = pristanak daje roditelj
  zajednica_u INTEGER               -- kad je potvrđeno
);
CREATE INDEX IF NOT EXISTS racuni_email ON racuni(email);
CREATE TABLE IF NOT EXISTS racun_sesije (
  hash TEXT PRIMARY KEY,            -- SHA-256 tokena prijave
  racun TEXT NOT NULL,
  kreirano INTEGER NOT NULL,
  koristeno INTEGER NOT NULL,
  oznaka TEXT
);
CREATE INDEX IF NOT EXISTS racun_sesije_racun ON racun_sesije(racun);
CREATE TABLE IF NOT EXISTS racun_psi (
  racun TEXT NOT NULL,
  dog_id TEXT NOT NULL,
  data TEXT,                        -- cijeli napredak psa (JSON)
  sazetak TEXT,                     -- sažetak za lobby i Šapa po šapa (JSON)
  azurirano INTEGER,
  igra TEXT,                        -- koja otvorena igra smije spremati (stara kartica ne može pregaziti novu)
  igra_u INTEGER,
  most_veza TEXT,                   -- veza za Šapa po šapa (most_veze.id)
  PRIMARY KEY (racun, dog_id)
);

-- Početno stanje za granice napretka (v1.85, src/granice.js; Worker je napravi i sam).
CREATE TABLE IF NOT EXISTS racun_granica (
  racun TEXT NOT NULL,
  dog_id TEXT NOT NULL,
  xp REAL NOT NULL,
  kosti REAL NOT NULL,
  od INTEGER NOT NULL,              -- kad je pas imao toliko
  PRIMARY KEY (racun, dog_id)
);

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

-- Dolina skloništa (v1.28): stvarna skloništa, njihovi psi, kodovi i partneri. Samo nove tablice.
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

-- „Podrži igru” (v1.32): ukrasi kupljeni u Ko-fi trgovini. Samo nove tablice, bez podataka o kupcu.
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
  cijena INTEGER,                   -- cijena ukrasa u eurima; bon bez ukrasa (ukras = '') vrijedi za jedan te cijene
  PRIMARY KEY (transakcija, rb)
);
CREATE INDEX IF NOT EXISTS podrska_uplate_racun ON podrska_uplate(racun);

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

-- Zahvale pokroviteljima (src/zahvale.js); prikazi su samo dnevni zbroj, bez podataka o igraču
CREATE TABLE IF NOT EXISTS zahvale (
  id TEXT PRIMARY KEY,
  ime TEXT NOT NULL,
  tekst TEXT NOT NULL,
  tekst_en TEXT,
  od TEXT NOT NULL,                 -- prvi i zadnji dan, npr. 2027-01-31
  do_dana TEXT NOT NULL,
  kreirano INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS zahvale_prikazi (
  zahvala TEXT NOT NULL,
  dan TEXT NOT NULL,
  mjesto TEXT NOT NULL,             -- grad ili ucitavanje
  broj INTEGER NOT NULL,
  PRIMARY KEY (zahvala, dan, mjesto)
);
