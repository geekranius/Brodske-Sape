// Javni serveri: popis (pravi Worker), granica igrača, gotove poruke, skrivene adrese i manji promet.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as nodeModule from 'node:module';
import { GameHost } from '../public/js/hostcore.js';
import { FRAZE, pristojno, cistoImeServera, IGRACA_NAJVISE } from '../public/js/javno.js';
import { procijeni, Opterecenje } from '../public/js/kapacitet.js';
import { samoRelej, upisiServer, ugasiServer, popisServera, ocistiServere, ZASTARI_MS } from '../cloudflare/src/serveri.js';
import { noviD1 } from './pomoc/d1.mjs';

const imaSqlite = await import('node:sqlite').then(() => true, () => false);
const opt = { skip: !imaSqlite || !nodeModule.registerHooks ? 'treba noviji Node 22' : false };

function server(t, opts = {}) {
  const h = new GameHost({ store: {}, verifyTicket: async (u) => ({ racun: u, ime: u }), ...opts });
  h.staniOtkucaj();
  t.after(() => h.stop());
  const veza = async (ime, join = {}, info = {}) => {
    const v = { box: [], zatvorena: false };
    v.c = h.connect({ send: (m) => v.box.push(JSON.parse(JSON.stringify(m))), close: () => (v.zatvorena = true) }, info);
    v.salji = (m) => h.receive(v.c, m);
    v.zadnja = (tip) => v.box.findLast((m) => m.t === tip);
    v.salji({ t: 'join', potvrde: 1, dio: 1, dogId: 'roxy', ulaznica: ime, ...join });
    await new Promise((r) => setTimeout(r, 0));
    return v;
  };
  return { h, veza };
}

test('pun server ne prima nove, a domaćin i tko se vraća uvijek mogu ući', async (t) => {
  const { h, veza } = server(t, { najvise: 2 });
  const a = await veza('Ana');
  await veza('Bruno');
  const c = await veza('Cvita');
  assert.match(c.zadnja('join_error').reason, /pun \(2\/2\)/);
  const a2 = await veza('Ana', { nastavak: a.zadnja('joined').nastavak });
  assert.equal(a2.zadnja('joined').resumed, true);
  const a3 = await veza('Ana'); // osvježena stranica, bez ključa
  assert.ok(a3.zadnja('joined'));
  const d = await veza('Domaćin', {}, { local: true });
  assert.ok(d.zadnja('joined'));
  h.postaviGranicu(8);
  assert.equal(d.zadnja('lobby').najvise, 8);
  h.pauza = true;
  assert.match((await veza('Eva')).zadnja('join_error').reason, /jedva stiže/);
  h.pauza = false;
  assert.ok((await veza('Eva')).zadnja('joined'));
});

test('na javnom serveru prolaze samo gotove poruke, na privatnom i obične', async (t) => {
  const { h, veza } = server(t);
  const a = await veza('Ana');
  const b = await veza('Bruno');
  a.salji({ t: 'chat', text: 'slobodan tekst' });
  assert.equal(b.zadnja('chat').text, 'slobodan tekst');
  h.postaviJavno(true);
  assert.equal(b.zadnja('javno').v, true);
  b.box.length = 0;
  a.salji({ t: 'chat', text: 'gdje živiš?' });
  a.salji({ t: 'chat', fraza: 'constructor', text: 'x' });
  a.salji({ t: 'chat', poziv: 1, text: 'gdje živiš?' });
  assert.equal(b.zadnja('chat'), undefined);
  assert.match(a.zadnja('sys').text, /gotove poruke/);
  a.salji({ t: 'chat', fraza: 'bok', text: 'gdje živiš?' });
  assert.equal(b.zadnja('chat').text, FRAZE.bok);
  h.players.get(a.c.id).pisao = 0;
  a.salji({ t: 'ekipa', a: 'stvori', zeli: 3 });
  a.salji({ t: 'chat', poziv: 1, text: 'gdje živiš?' });
  assert.match(b.zadnja('chat').text, /^🐾 Tražim ekipu: .+ \(1\/3\)/);
});

test('ružna imena i kontakti se nepoznatima ne pokazuju, obična ostaju', async (t) => {
  for (const x of ['Pizdun', 'k u r a c', 'FuCk3r', 'sh1t', 'zovi 091 234 5678', 'ana@mail.hr', 'moj.com', 'sex']) assert.equal(pristojno(x), false, x);
  for (const x of ['Vedran', 'Ana2015', 'Server: Đurđa', 'Snažni Rex', 'Essex', 'Moj svijet', 'Brodski čopor 7', 'Šnajder']) assert.equal(pristojno(x), true, x);
  assert.equal(cistoImeServera('  <b>Brod\u202e\n  x </b>'), 'b Brod x /b');
  const { h, veza } = server(t);
  h.postaviJavno(true);
  const a = await veza('Pizdun');
  assert.match(a.zadnja('joined').you.name, /^Igrač \d{3}$/);
  assert.equal((await veza('Bruno')).zadnja('joined').you.name, 'Bruno');
});

test('domaćin izbaci igrača koji se više ne može vratiti; gost ne može izbacivati', async (t) => {
  const { h, veza } = server(t);
  const d = await veza('Domaćin', {}, { local: true });
  const a = await veza('Ana');
  const id = a.zadnja('joined').you.id;
  (await veza('Bruno')).salji({ t: 'izbaci', id });
  assert.equal(a.zadnja('odjavljen'), undefined);
  d.salji({ t: 'izbaci', id });
  assert.match(a.zadnja('odjavljen').reason, /izbacio/);
  await new Promise((r) => setTimeout(r, 350));
  assert.ok(a.zatvorena);
  assert.equal(h.players.size, 2);
  assert.match((await veza('Ana', { nastavak: a.zadnja('joined').nastavak })).zadnja('join_error').reason, /izbacio/);
});

test('između punih popisa pas dobije samo pse iz svog kraja koji su se pomaknuli', async (t) => {
  const { h, veza } = server(t);
  const [a, b, c] = [await veza('Ana'), await veza('Bruno'), await veza('Cvita')];
  const stari = await veza('Stari', { dio: 0 });
  const id = (v) => v.zadnja('joined').you.id;
  const kreni = (v, x, region = 'brod') => v.salji({ t: 'state', x, y: 0, z: 5, ry: 0, anim: 'run', region, eq: 'kapa' });
  kreni(c, 1, 'papuk');
  for (let i = 0; i < 9; i++) h.saljiStanje();
  for (const v of [a, c, stari]) v.box.length = 0;
  kreni(b, 3);
  h.saljiStanje();
  assert.deepEqual(a.zadnja('state').players.map((p) => [p.id, p.x, p.eq]), [[id(b), 3, undefined]]);
  assert.equal(a.zadnja('state').dio, 1);
  assert.equal(c.zadnja('state'), undefined, 'drugi kraj ne dobiva ništa');
  assert.equal(stari.zadnja('state').players.length, 4, 'stara verzija igre dobiva cijeli popis');
  a.box.length = 0;
  h.saljiStanje();
  assert.equal(a.zadnja('state'), undefined, 'kad svi stoje, nema prometa');
  for (let i = 0; i < 8; i++) h.saljiStanje();
  assert.equal(a.box.filter((m) => m.t === 'state' && !m.dio).length, 1);
  assert.equal(a.zadnja('state').players.length, 4);
});

test('procjena broja igrača prati snagu računala, a kašnjenje zaustavi nove', () => {
  assert.equal(procijeni({ jezgre: 2, memorija: 2 }), 4);
  assert.equal(procijeni({ jezgre: 8, memorija: 8, ms: 6 }), 12);
  assert.equal(procijeni({ jezgre: 8, memorija: 8, ms: 6, samoServer: true }), 20);
  assert.equal(procijeni({ jezgre: 8, memorija: 8, mobitel: true }), 4);
  assert.ok(procijeni({ jezgre: 8, memorija: 8, ms: 40 }) < 12);
  assert.ok(procijeni({ jezgre: 64, memorija: 64, samoServer: true }) <= IGRACA_NAJVISE);
  const o = new Opterecenje();
  let t = 1000;
  const radi = (s, takt, rad = 1, buf = [0, 0]) => { for (const kraj = t + s * 1000; t < kraj; t += takt) o.otkucaj(t, rad, () => buf); };
  radi(30, 66);
  assert.equal(o.puno, false);
  t += 3600e3; // prijenosnik je spavao
  radi(12, 66);
  assert.equal(o.puno, false);
  radi(16, 180);
  assert.equal(o.puno, true);
  radi(30, 66);
  assert.equal(o.puno, true, 'ne otvara se na prvi dobar trenutak');
  radi(50, 66);
  assert.equal(o.puno, false);
  radi(16, 66, 1, [200000, 200000, 0]);
  assert.equal(o.puno, true, 'zagušen internet domaćina');
});

test('kroz javnu sobu ne prolazi nijedna adresa igrača', () => {
  const host = 'candidate:1 1 udp 2 192.168.1.20 5000 typ host';
  const srflx = 'candidate:2 1 udp 2 93.140.1.2 5000 typ srflx raddr 192.168.1.20 rport 5000';
  const relej = 'candidate:3 1 udp 2 104.30.1.1 6000 typ relay raddr 93.140.1.2 rport 5000';
  assert.equal(samoRelej({ ice: { candidate: host } }), null);
  assert.equal(samoRelej({ ice: { candidate: srflx } }), null);
  const cist = samoRelej({ ice: { candidate: relej, sdpMid: '0', sdpMLineIndex: 0, usernameFragment: 'x' } });
  const sdp = samoRelej({ sdp: { type: 'offer', sdp: ['v=0', 'o=- 1 2 IN IP4 93.140.1.2', 'c=IN IP4 93.140.1.2', `a=${host}`, `a=${srflx}`, `a=${relej}`, 'a=mid:0', ''].join('\r\n') } });
  const sve = JSON.stringify([cist, sdp]);
  assert.ok(!/93\.140|192\.168/.test(sve), sve);
  assert.ok(sve.includes('104.30.1.1') && sdp.sdp.sdp.includes('a=mid:0'));
  assert.equal(samoRelej({ nesto: '93.140.1.2' }), null);
});

test('popis: red, zastarjeli, stalni, skriveni i granice', opt, async () => {
  const env = { DB: await noviD1(), TURN_KEY_ID: 'x', ADMIN_KLJUC: 'kljuc-za-test' };
  const t0 = Date.now();
  const upisi = (kod, o = {}, ip = kod, prvi = true, t = t0) => upisiServer(env, kod, { ime: 'Server ' + kod, igraca: 1, najvise: 8, ...o }, ip, prvi, t);
  assert.ok((await upisi('AAAAAA')).ok);
  assert.ok((await upisi('BBBBBB', { igraca: 5 })).ok);
  assert.match((await upisi('CCCCCC', { ime: 'Pizdun' })).razlog, /ime/);
  assert.match((await upisiServer({ DB: env.DB }, 'CCCCCC', { ime: 'Bez releja' }, 'x', true)).razlog, /nisu dostupni/);
  let l = await popisServera(env, t0);
  assert.deepEqual(l.map((s) => [s.kod, s.igraca, s.najvise]), [['BBBBBB', 5, 8], ['AAAAAA', 1, 8]]);
  assert.ok(!/ip|hash/.test(Object.keys(l[0]).join()));

  const { registerHooks } = nodeModule;
  registerHooks({ resolve: (s, c, n) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject{constructor(c,e){this.ctx=c;this.env=e}}', shortCircuit: true } : n(s, c)) });
  const mod = await import('../cloudflare/src/worker.js');
  const zovi = async (put, tijelo, kljuc) => (await mod.default.fetch(new Request('https://igra.test' + put, { method: tijelo ? 'POST' : 'GET', headers: kljuc ? { authorization: 'Bearer ' + kljuc } : {}, body: tijelo && JSON.stringify(tijelo) }), env, {})).json();
  assert.equal((await zovi('/api/admin/serveri', { kod: 'AAAAAA', stalno: true }, 'krivi')).error, 'Krivi ključ.');
  await zovi('/api/admin/serveri', { kod: 'AAAAAA', stalno: true, naziv: 'Vedranov server' }, 'kljuc-za-test');
  l = (await zovi('/api/serveri')).serveri;
  assert.deepEqual([l[0].kod, l[0].ime, l[0].istaknut, l[0].radi], ['AAAAAA', 'Vedranov server', true, true]);
  await ugasiServer(env, 'AAAAAA');
  l = await popisServera(env, t0);
  assert.deepEqual([l[0].kod, l[0].radi, l[0].igraca], ['AAAAAA', false, 0], 'stalni se vidi i kad je ugašen');
  assert.deepEqual((await popisServera(env, t0 + ZASTARI_MS + 1000)).map((s) => s.kod), ['AAAAAA'], 'tko utihne, nestane');
  await zovi('/api/admin/serveri', { kod: 'BBBBBB', skriven: true }, 'kljuc-za-test');
  assert.match((await upisi('BBBBBB')).razlog, /maknuo/);
  assert.equal((await popisServera(env, t0)).length, 1);

  for (const k of ['DDDDDD', 'EEEEEE', 'FFFFFF']) assert.ok((await upisi(k, {}, 'ista')).ok);
  assert.match((await upisi('GGGGGG', {}, 'ista')).razlog, /iste mreže/);
  assert.ok((await upisi('DDDDDD', {}, 'ista', false)).ok, 'postojeći se smije dalje javljati');
  await ocistiServere(env, t0 + 25 * 3600e3);
  assert.deepEqual((await env.DB.prepare('SELECT kod FROM javni_serveri ORDER BY kod').all()).results.map((r) => r.kod), ['AAAAAA', 'BBBBBB'], 'ostaju samo stalni i skriveni');
});

test('migracija i schema imaju istu tablicu, a stranica sve dijelove', () => {
  const c = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  assert.ok(c('cloudflare/schema.sql').includes(c('cloudflare/migracije/2026-12-23-javni-serveri.sql').trim()));
  const h = c('public/index.html');
  for (const id of ['tabJavni', 'paneJavni', 'javniLista', 'javniBroj', 'hostJavno', 'hostNajvise', 'hostIme', 'hostJavnoWrap', 'hostPostavke', 'chatFraze']) assert.ok(h.includes(`id="${id}"`), id);
});
