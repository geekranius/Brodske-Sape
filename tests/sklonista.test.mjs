// Dolina skloništa: pravila, raspored dvorišta i cijeli put podataka (prijava, psi, kodovi, izvori).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
import { noviD1, pomoc } from './pomoc/d1.mjs';
import * as P from '../public/js/sklonista-podaci.js';
import { izgledSklonista } from '../public/js/mojpas.js';
import { sklonista, osvjeziIzvor, prepoznajPse, osvjeziSklonista } from '../cloudflare/src/sklonista.js';
import { IZVORI, dumovecStranica, komunalacObjave } from '../cloudflare/src/izvori.js';

globalThis.__crypto = crypto;
const { worlds, js } = await sviSvjetovi();
const S = await js('sklonista-sadrzaj.js');
const imaSqlite = await import('node:sqlite').then(() => true, () => false);

const laznoSkloniste = (id, n) => ({ ...P.cistiSkloniste({ ime: 'Sklonište ' + id, mjesto: 'Grad' }), id, potvrdjeno: 1, psi: Array.from({ length: n }, (_, i) => ({ ...P.OGLEDNO.psi[i % 5], id: `${id}-${i}` })) });

test('unos se čisti: linkovi samo https, IBAN s kontrolnim brojem, ime psa', () => {
  assert.equal(P.cistiUrl('javascript:alert(1)'), '');
  assert.equal(P.cistiUrl('http://a.hr/x'), 'https://a.hr/x');
  assert.equal(P.cistiIban('HR92 2360 0001 5014 26697'), 'HR9223600001501426697');
  assert.equal(P.cistiIban('HR9323600001501426697'), '');
  assert.equal(P.cistiPsa({ ime: '<b>x</b>' }), null);
  assert.equal(P.cistiSliku('data:image/svg+xml;base64,PHN2'), null);
});

test('donacija ne daje prednost u igri', () => {
  assert.deepEqual(Object.keys(P.PAKETI.donacija).sort(), ['ach', 'ime']);
});

test('poklon bon samo za trgovine koje je sklonište potvrdilo i kad ima mail', () => {
  const s = (x) => P.cistiSkloniste({ ime: 'Azil', mjesto: 'Grad', donacije: [{ naziv: 'A', url: 'a.hr' }, { naziv: 'B', url: 'b.hr/bon', bon: true }], ...x });
  assert.deepEqual(P.bonovi(s({ bonMail: 'bon@azil.hr' })).map((b) => [b.naziv, b.i]), [['B', 1]]);
  assert.equal(P.bonovi(s({})).length, 0, 'bez maila nema kamo poslati kod');
  for (const z of Object.values(IZVORI)) assert.equal(P.bonovi(P.cistiSkloniste(z.skloniste)).length, 0, 'ne tvrdimo da azil prima bonove');
});

test('svi psi stanu u dvorišta i svako veliko sklonište dobije više njih', () => {
  const l = [laznoSkloniste('a', 12), laznoSkloniste('b', 74), laznoSkloniste('c', 0)];
  const r = P.raspored(P.zaPrikaz(l));
  assert.equal(r.length, P.MJESTA_BROJ);
  const u = r.filter(Boolean);
  assert.deepEqual([...new Set(u.flatMap((x) => x.psi.map((p) => p.id)))].length, 86);
  for (const x of u) assert.ok(x.psi.length <= P.PSI_U_DVORISTU, `${x.id} ${x.dio}: ${x.psi.length}`);
  assert.ok(r.includes(null), 'uvijek ima slobodno mjesto za novo sklonište');
  assert.ok(S.PSI_MJESTA.length >= P.PSI_U_DVORISTU);
});

test('u punim dvorištima mjesta pasa, ulaz i put šetnje nisu u prepreci', () => {
  const w = worlds.sklonista;
  S.PARCELE.forEach((p, i) => w.postavi(i, laznoSkloniste('x' + i, 14)));
  for (const p of S.PARCELE) {
    for (const [i, m] of S.PSI_MJESTA.entries()) {
      const q = S.naParceli(p, ...m);
      assert.ok(!w.isBlocked(q.x, q.z, 0.45, 0), `parcela ${p.i}, mjesto psa ${i}`);
    }
    for (const q of [...S.krugSetnje(p), S.naParceli(p, 0, 0), S.naParceli(p, 17.8, 13), S.naParceli(p, 25.3, 4), S.naParceli(p, 25.4, 1.8)]) assert.ok(!w.isBlocked(q.x, q.z, 0.35, 0), `parcela ${p.i}: ${q.x}, ${q.z}`);
  }
});

test('briga vrijedi jednom dnevno i povjerenje ne pada', () => {
  const st = P.novoStanje();
  const pas = P.OGLEDNO.psi[0];
  assert.ok(P.upisiBrigu(st, pas, 'hrabri', 'd1').prvi);
  assert.equal(P.upisiBrigu(st, pas, 'hrabri', 'd1').prvi, false);
  const p = st.psi[pas.id].p;
  P.upisiBrigu(st, pas, 'voda', 'd9');
  assert.ok(st.psi[pas.id].p > p);
});

test('čitači stranica: Dumovec i Komunalac', () => {
  const k = (id, ime, s) => `<a class="nz-card" href="https://www.dumovec.hr/nase-zivotinje/${id}/"><img decoding="async" src="https://www.dumovec.hr/wp-content/uploads/${id}.jpg"><div class="nz-card-line ime"><strong>${ime}</strong></div><div><strong>Starost:</strong> 7 godina </div><div><strong>Pasmina:</strong> Križani ovčar</div><div><strong>Spol:</strong> ${s}</div></a>`;
  const r = dumovecStranica(`<div class="nz-grid">${k('dona-7', 'Dona', 'Ž')}${k('sime', '&Scaron;ime', 'M')}</div><a class="page-numbers" href="#">7</a></main>`, 2026);
  assert.equal(r.stranica, 7);
  assert.deepEqual(r.psi.map((p) => [p.izvorId, p.ime, p.spol, p.godina, p.pasmina]), [['dona-7', 'Dona', 'ženka', 2019, 'mješanac, ovčar'], ['sime', 'Šime', 'muško', 2019, 'mješanac, ovčar']]);
  const [o] = komunalacObjave([{ id: 5, title: { rendered: 'Piki' }, _embedded: { 'wp:featuredmedia': [{ source_url: 'https://zlo.test/a.jpg' }] } }]);
  assert.equal(o.slikaUrl, null, 'slike samo s domene skloništa');
  for (const z of Object.values(IZVORI)) assert.ok(P.cistiSkloniste(z.skloniste));
});

test('izgled iz opisa fotografije', () => {
  const iz = izgledSklonista({ usi: 'klempave', velicina: 'srednji', boje: { tijelo: 'black', prsa: 'white', sape: 'white', njuska: 'black' }, oci: 'brown' }, 'mješanac', { ime: 'Boa', spol: 'ženka' });
  assert.deepEqual([iz.ime, iz.usi, iz.uzorak], ['Boa', 'floppy', 'tuxedo']);
});

test('poslužitelj: prijava → odobrenje → pas → kod udomljenja', { skip: !imaSqlite && 'treba node:sqlite' }, async () => {
  const mailovi = [];
  const H = pomoc(mailovi);
  const env = { DB: await noviD1(), TAJNA: 't', ADMIN_KLJUC: 'admin', brojac: {} };
  const zovi = async (put, tijelo, token) => {
    const url = new URL('https://igra.test/api/' + put);
    const r = await sklonista(new Request(url, { method: tijelo ? 'POST' : 'GET', body: tijelo && JSON.stringify(tijelo), headers: token ? { authorization: 'Bearer ' + token } : {} }), env, url, null, H);
    return { s: r.status, ...(await r.json()) };
  };
  const pr = { ime: 'Azil Test', mjesto: 'Osijek', kontaktIme: 'Ana A', kontaktMail: 'a@a.hr', ovlast: true };
  assert.equal((await zovi('sklonista/prijava', { ...pr, ovlast: false })).s, 400);
  assert.equal((await zovi('sklonista/prijava', pr)).s, 200);
  assert.equal((await zovi('sklonista')).sklonista.length, 0, 'bez odobrenja se ne vidi');
  assert.equal((await zovi('admin/sklonista', null, 'krivo')).s, 401);
  const novo = (await zovi('admin/sklonista', null, 'admin')).sklonista.find((x) => x.stanje === 'ceka');
  const { link } = await zovi('admin/sklonista', { id: novo.id, radnja: 'odobri' }, 'admin');
  assert.equal(mailovi.length, 1);
  const k = link.split('#k=')[1];
  const pas = await zovi('sklonista/moje/pas', { ime: 'Reks', spol: 'muško', slika: 'data:image/jpeg;base64,/9j/AAAA' }, k);
  assert.equal(pas.s, 200);
  const jav = (await zovi('sklonista')).sklonista.find((x) => x.id === novo.id);
  assert.equal(jav.psi[0].ime, 'Reks');
  assert.ok(!JSON.stringify(jav).includes('a@a.hr'), 'privatni mail nije javan');
  assert.equal((await zovi('sklonista/moje', null, k.slice(0, -1) + (k.endsWith('A') ? 'B' : 'A'))).s, 401);
  await zovi('sklonista/briga', { pas: pas.id }, 'racun1');
  await zovi('sklonista/briga', { pas: pas.id }, 'racun1');
  assert.equal((await zovi('sklonista/moje', null, k)).psi[0].srca, 1);
  const { kod } = await zovi('sklonista/moje/kod', { vrsta: 'udomljen', pas: pas.id }, k);
  assert.match(kod, P.KOD_RE);
  const r1 = await zovi('sklonista/kod', { kod, dogId: 'moj', zamijeni: true }, 'racun1');
  assert.deepEqual([r1.s, r1.izgled.ime, r1.izgled.udomljen], [200, 'Reks', 1]);
  assert.equal((await zovi('sklonista/kod', { kod, dogId: 'moj' }, 'racun1')).s, 200, 'isti igrač smije ponoviti');
  assert.equal((await zovi('sklonista/kod', { kod, dogId: 'moj' }, 'racun2')).s, 409);
  await zovi('admin/sklonista', { id: novo.id, radnja: 'novilink' }, 'admin');
  assert.equal((await zovi('sklonista/moje', null, k)).s, 401, 'stari link više ne vrijedi');
});

test('izvor: novi psi dođu, udomljeni nestanu, kvar stranice ne briše pse', { skip: !imaSqlite && 'treba node:sqlite' }, async () => {
  const H = pomoc();
  const env = { DB: await noviD1(), TAJNA: 't', brojac: {}, AI: { run: async () => ({ response: '{"pas":true,"usi":"stoje","velicina":"mali","boje":{"tijelo":"black"}}' }) } };
  let l = Array.from({ length: 10 }, (_, i) => ({ izvorId: 'p' + i, ime: 'Pas ' + i, url: 'https://www.dumovec.hr/x/', slikaUrl: 'https://www.dumovec.hr/a.jpg', spol: null, pasmina: null, godina: 2020, opis: '' }));
  const stari = IZVORI['azil-dumovec'].popis;
  const f = globalThis.fetch;
  IZVORI['azil-dumovec'].popis = async () => l;
  IZVORI['komunalac-brod'].popis = async () => { throw new Error('ne radi'); };
  globalThis.fetch = async () => new Response(new Uint8Array(9000), { headers: { 'content-type': 'image/jpeg' } });
  try {
    const url = new URL('https://igra.test/api/sklonista');
    const javno = async () => (await (await sklonista(new Request(url), env, url, null, H)).json()).sklonista.find((s) => s.id === 'azil-dumovec').psi;
    await osvjeziSklonista(env, H);
    await osvjeziSklonista(env, H);
    const s = await env.DB.prepare("SELECT * FROM sklonista WHERE id = 'azil-dumovec'").first();
    await osvjeziIzvor(env, s);
    assert.equal((await javno()).length, 0, 'dok nema izgleda, pas se ne prikazuje krivo');
    await osvjeziSklonista(env, H);
    assert.equal((await javno()).length, 6, 'izvor koji ne radi ne zaustavlja prepoznavanje pasa');
    await prepoznajPse(env, H, 20);
    const psi = await javno();
    assert.equal(psi.length, 10);
    assert.deepEqual(psi[0].nep, ['spol', 'pasmina', 'velicina', 'narav'].filter((x) => psi[0].nep.includes(x)).sort((a, b) => psi[0].nep.indexOf(a) - psi[0].nep.indexOf(b)));
    assert.equal(psi[0].izgled.velicina, 0.84);
    l = l.slice(1);
    await osvjeziIzvor(env, s);
    assert.equal((await javno()).length, 9);
    assert.equal((await javno())[0].izgled.velicina, 0.84, 'izgled ostaje nakon osvježavanja');
    l = [];
    await assert.rejects(osvjeziIzvor(env, s));
    assert.equal((await javno()).length, 9);
  } finally {
    IZVORI['azil-dumovec'].popis = stari;
    globalThis.fetch = f;
  }
});

test('obje postavke objave imaju isti raspored (cron)', async () => {
  const { readFileSync } = await import('node:fs');
  const cron = (f) => readFileSync(new URL('../cloudflare/' + f, import.meta.url), 'utf8').match(/"crons": (\[.*?\])/)[1];
  assert.equal(cron('wrangler.ugradeno.jsonc'), cron('wrangler.jsonc'));
});
