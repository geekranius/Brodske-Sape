-- „Podrži igru” (v1.35): u Ko-fi trgovini je po jedna stavka za svaku cijenu, a ukras se bira u igri.
-- Bon bez odabranog ukrasa ima ukras = '' i vrijedi za jedan ukras te cijene.
ALTER TABLE podrska_uplate ADD COLUMN cijena INTEGER;
