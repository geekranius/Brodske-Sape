-- v1.9: pas i XP iz aplikacije Šapa po šapa (Paw to Paw)
-- npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-20-most-aplikacija.sql
ALTER TABLE most_veze ADD COLUMN app_xp INTEGER;  -- zadnji ukupni XP psa u aplikaciji (NULL = još nije uvezen)
ALTER TABLE most_veze ADD COLUMN app_pas TEXT;    -- ime, spol, pasmina i izgled psa iz aplikacije (JSON)
