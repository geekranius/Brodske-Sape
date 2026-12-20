-- v1.7.3: Zajednica Brodskih šapa ide uz račun (jedna prijava, jedan mail)
-- npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-20-racun-zajednica.sql
ALTER TABLE racuni ADD COLUMN zajednica INTEGER NOT NULL DEFAULT 0; -- 0 ne, 1 čeka potvrdu maila, 2 potvrđeno
ALTER TABLE racuni ADD COLUMN odrasla INTEGER;                     -- 1 = 16+, 0 = pristanak roditelja
ALTER TABLE racuni ADD COLUMN zajednica_u INTEGER;                 -- kad je potvrđeno
