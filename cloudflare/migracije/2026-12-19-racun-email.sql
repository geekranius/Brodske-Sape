-- v1.7.1: mail na računu igrača (za novu lozinku). Za bazu napravljenu s v1.7.0.
-- npx wrangler d1 execute brodske-sape --remote --file=migracije/2026-12-19-racun-email.sql
ALTER TABLE racuni ADD COLUMN email TEXT;
CREATE INDEX IF NOT EXISTS racuni_email ON racuni(email);
-- tjedni mail s napretkom (može se isključiti u igri ili linkom iz maila)
ALTER TABLE racuni ADD COLUMN tjedno INTEGER NOT NULL DEFAULT 1;
ALTER TABLE racuni ADD COLUMN tjedno_u INTEGER;
ALTER TABLE racuni ADD COLUMN tjedno_sazetak TEXT;
