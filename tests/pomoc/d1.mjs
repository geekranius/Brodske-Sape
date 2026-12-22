// Mali D1 iz node:sqlite (Node 22+), dovoljan za testove modula Workera bez wranglera.
import { readFileSync } from 'node:fs';

export async function noviD1() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../../cloudflare/schema.sql', import.meta.url), 'utf8'));
  const upit = (sql, args = []) => ({
    bind: (...a) => upit(sql, a),
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async run() { return { meta: { changes: Number(db.prepare(sql).run(...args).changes) } }; },
    izvedi() {
      const s = db.prepare(sql);
      return /^\s*SELECT/i.test(sql) ? { results: s.all(...args) } : { meta: { changes: Number(s.run(...args).changes) } };
    },
  });
  return {
    prepare: (sql) => upit(sql),
    async batch(l) {
      db.exec('BEGIN');
      try {
        const r = l.map((q) => q.izvedi());
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

/** Pomoćne funkcije koje sklonista.js inače dobije iz worker.js. */
export function pomoc(mailovi = []) {
  const { createHmac, randomBytes } = globalThis.__crypto;
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
  return {
    json,
    html: (t, status = 200) => new Response(t, { status }),
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`),
    hmac: async (k, s) => createHmac('sha256', k).update(s).digest('base64url'),
    sameStr: (a, b) => a === b,
    randomToken: (n) => randomBytes(n).toString('base64url'),
    baseUrl: () => 'https://igra.test',
    readJson: async (r) => JSON.parse(await r.text()),
    ograniceno: async (env, k, max) => ((env.brojac[k] = (env.brojac[k] || 0) + 1) > max),
    ipKljuc: async (r, e, s) => s,
    racunIzTokena: async (r) => (r.headers.get('authorization')?.startsWith('Bearer racun') ? { id: r.headers.get('authorization').slice(7) } : null),
    posaljiMail: async (env, m) => !!mailovi.push(m),
    mailOkvir: (s) => s,
    DOG_IDS: ['roxy', 'moj'],
  };
}
