// Ukrasi i „Podrži igru”: samo izgled, pošteno dostupni, i cijeli put uplate s Ko-fija.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as crypto from 'node:crypto';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';
import { noviD1, pomoc } from './pomoc/d1.mjs';
import * as U from '../public/js/ukrasi-podaci.js';
import { cistiPodrsku, podrska, podrskaBezRacuna, stavke } from '../cloudflare/src/podrska.js';

globalThis.__crypto = crypto;
const { js } = await sviSvjetovi();
const P = await js('gradnja-podaci.js');
const L = await js('gradnja-logika.js');
const imaSqlite = await import('node:sqlite').then(() => true, () => false);

test('ukrasi: jedan način nabave, bez statsa, barem sto za podršku', () => {
  const smije = new Set(['utor', 'name', 'icon', 'opis', 'kosti', 'uvjet', 'eur', 'zidni', 'tepih', 'stil', 'boja', 'advent']);
  for (const [id, u] of Object.entries(U.UKRASI)) {
    assert.equal(['kosti', 'uvjet', 'eur'].filter((k) => u[k]).length, 1, id);
    for (const k of Object.keys(u)) assert.ok(smije.has(k), `${id}: polje ${k}`);
    assert.ok(U.kakoDo(id), id);
    assert.match(id, /^[a-z_]+$/, 'id ide mrežom');
  }
  assert.ok(U.PODRSKA_IDS.length >= 100, `${U.PODRSKA_IDS.length} za podršku`);
  assert.equal(new Set(Object.values(U.UKRASI).map((u) => u.name)).size, U.UKRAS_IDS.length, 'imena se ne ponavljaju');
  assert.ok(U.PODRSKA_CIJENE.length <= 5, 'za svaku cijenu treba stavka na Ko-fiju');
  assert.ok(U.UKRAS_IDS.every((id) => !U.smijeSeDati(id)) && U.smijeSeDati('ball'));
  // najduži mogući izgled stane u mrežnu poruku (hostcore: 200 znakova)
  const najduzi = Object.fromEntries(U.UTORI.map((u) => [u.id, Object.keys(U.UKRASI_PAS).filter((id) => U.UKRASI[id].utor === u.id).sort((a, b) => b.length - a.length)[0]]));
  najduzi.boje = Object.fromEntries(U.UTORI.map((u) => [u.id, 'a']));
  assert.match(U.nosiTekst(najduzi), /^[a-z_,]{0,200}$/);
});

test('ukrasi: svaki ukras za psa ima model na svakom psu i skida se bez ostatka', async () => {
  const { createDog } = await js('models.js');
  const { DOGS } = await js('content.js');
  const { staviUkrase } = await js('ukrasi-modeli.js');
  const mesevi = (o) => { const l = new Set(); o.traverse((x) => { if (x.isMesh) l.add(x.uuid); }); return l; };
  for (const def of DOGS.filter((d) => d.look)) {
    const pas = createDog(def);
    staviUkrase(pas, {});
    const prije = mesevi(pas).size;
    for (const [id, u] of Object.entries(U.UKRASI_PAS)) {
      staviUkrase(pas, { [u.utor]: id });
      if (u.utor === 'trag') assert.equal(pas.userData.trag, id);
      else assert.ok(mesevi(pas).size > prije, `${def.id}: ${id}`);
      pas.userData.update(0.05, {});
      staviUkrase(pas, {});
      assert.equal(mesevi(pas).size, prije, `${def.id}: ${id} ostavlja dijelove`);
    }
  }
});

test('ukrasi: stilovi, boje i nasumičan izgled', async () => {
  const { PALETA } = await js('ukrasi-stil-podaci.js');
  for (const { id: utor } of U.UTORI) {
    const l = Object.entries(U.UKRASI_PAS).filter(([, u]) => u.utor === utor);
    for (const stil of ['z', 'm', 's']) assert.ok(l.some(([, u]) => u.stil === stil && !u.eur), `${utor}: nema besplatnog u stilu ${stil}`);
  }
  for (const [id, u] of Object.entries(U.UKRASI_PAS)) assert.ok(['z', 'm', 's'].includes(u.stil), id);
  for (const b of Object.keys(PALETA)) assert.match(b, /^[a-z]$/, 'boja ide mrežom kao jedno slovo');
  // boja prijeđe mrežu, a pokvarena ili tuđa se preskoči
  const st = U.popraviUkrase({ nosi: { glava: 'g_masna', oci: 'o_povez' }, boje: { g_masna: 'g', o_povez: 'a', nema: 'a', g_dama: 'z' }, izgledi: [{ nosi: { glava: 'g_dama', rep: 'g_dama' }, boje: { g_dama: 'b' } }, 'x', null, {}] });
  assert.deepEqual(st.boje, { g_masna: 'g' });
  assert.deepEqual(st.izgledi, [{ nosi: { glava: 'g_dama' }, boje: { g_dama: 'b' } }, null, null]);
  const n = U.izgledPsa(st);
  assert.deepEqual(n, { glava: 'g_masna', oci: 'o_povez', boje: { glava: 'g' } });
  assert.deepEqual(U.nosiIzTeksta(U.nosiTekst(n)), n);
  assert.deepEqual(U.nosiIzTeksta('g_masna,b_azzzqa'), { glava: 'g_masna' });
  // obojeni ukras je stvarno druge boje
  const { createDog } = await js('models.js');
  const { DOGS } = await js('content.js');
  const { staviUkrase } = await js('ukrasi-modeli.js');
  const pas = createDog(DOGS[0]);
  const boje = (nosi) => { staviUkrase(pas, nosi); const s = new Set(); pas.userData.ukrasi.forEach((g) => g.traverse((x) => x.isMesh && s.add(x.material.uuid))); return [...s].join(); };
  for (const [id, u] of Object.entries(U.UKRASI_PAS)) if (u.boja !== undefined) assert.notEqual(boje({ [u.utor]: id }), boje({ [u.utor]: id, boje: { [u.utor]: 'e' } }), id);
  const r = U.nasumicno({ glava: ['g_masna'], oci: [], rep: ['r_mis'] }, () => 0.5);
  assert.deepEqual(r.nosi, { glava: 'g_masna', rep: 'r_mis' });
  assert.ok(U.smijeBoja('r_mis', r.boje.r_mis));
});

test('ukrasi za dom: besplatno postavljanje samo ako ih imaš, slika traži puni zid', () => {
  const st = L.popraviStanje({});
  const c = 40;
  const ima = { level: 1, imaUkras: () => true };
  const stavi = (id, l, r, ctx = ima) => L.mozePostaviti(st, { id, c, l, r, s: 0 }, ctx);
  for (const id of Object.keys(U.UKRASI_KUCA)) assert.deepEqual(P.DIJELOVI[id].cijena, {}, id);
  assert.ok(stavi('u_kauc', 0, 0, { level: 50, imaUkras: () => false }), 'bez ukrasa ne može');
  assert.equal(stavi('u_kauc', 0, 0), null);
  assert.match(stavi('u_portret', 0, 0), /zid/);
  st.dijelovi.push({ id: 'zid', c, l: 0, r: 0, m: 'drvo' });
  assert.equal(stavi('u_portret', 0, 0), null);
  assert.match(stavi('u_portret', 0, 1), /zid/, 'drugi rub nema zid');
  st.dijelovi.push({ id: 'u_portret', c, l: 0, r: 0 });
  assert.match(stavi('u_sat', 0, 0), /zauzeto/);
  // tepih i namještaj idu u isto polje
  st.dijelovi.push({ id: 'u_tepih', c, l: 0, r: 0 });
  assert.equal(stavi('u_kauc', 0, 0), null);
});

test('ukrasi: stanje, kupnja kostima i pokvareni zapisi', () => {
  const st = U.popraviUkrase({ ima: { g_kapica: 1, g_kruna: 1, nema: 1 }, nosi: { glava: 'v_sal', vrat: 'v_sal' } });
  assert.deepEqual(st.ima, { g_kapica: 1 }, 'plaćeni ukras se ne može upisati u napredak');
  assert.deepEqual(st.nosi, { vrat: 'v_sal' });
  const pr = { bones: 100 };
  assert.match(U.kupiKostima(st, pr, 'v_sal'), /120/);
  assert.ok(U.kupiKostima(st, pr, 'g_kruna'));
  assert.equal(U.kupiKostima(st, pr, 'v_marama'), null);
  assert.equal(pr.bones, 20);
  assert.ok(U.kupiKostima(st, pr, 'v_marama'));
  assert.equal(U.imaUkras(st, 'g_kruna', { razina: 50, questovi: 99 }), false);
  assert.equal(U.imaUkras(st, 'g_kruna', { kupljeno: new Set(['g_kruna']) }), true);
  assert.equal(U.imaUkras(st, 'v_licitar', { razina: 4 }), false);
  assert.equal(U.imaUkras(st, 'v_licitar', { razina: 5 }), true);
  assert.deepEqual(U.nosiIzTeksta(U.nosiTekst({ glava: 'g_gusar', trag: 't_duga' })), { glava: 'g_gusar', trag: 't_duga' });
  assert.deepEqual(U.nosiIzTeksta('constructor,__proto__,u_kauc'), {});
});

test('kod iz poruke kupca i bon', () => {
  assert.equal(U.kodIzTeksta('Za Anu, kod je sapa-ab2c3d, hvala!'), 'SAPA-AB2C3D');
  assert.equal(U.kodIzTeksta('SAPA AB2C3D'), 'SAPA-AB2C3D');
  for (const t of [null, '', 'sapa', 'SAPA-AB2C3', 'SAPA-AB2C3D4']) assert.equal(U.kodIzTeksta(t), null, String(t));
  assert.equal(U.bonIzTeksta(' dar-abcde 23456 '), 'DAR-ABCDE23456');
  assert.equal(U.bonIzTeksta('DAR-ABC'), null);
});

// ---------------------------------------------------------------- poslužitelj
const opt = { skip: !imaSqlite && 'treba Node 22 (node:sqlite)' };
async function posluzitelj(dodatno = {}) {
  const mailovi = [];
  const H = pomoc(mailovi);
  const env = { DB: await noviD1(), brojac: {}, KOFI_TOKEN: 'tajni', ADMIN_KLJUC: 'admin', KOFI_STAVKE: '{"5":"aaaa1111","3":"bbbb2222","4":"cccc3333"}', ...dodatno };
  const zovi = async (put, { racun, admin, tijelo, sirovo } = {}) => {
    const headers = racun ? { authorization: `Bearer racun${racun}` } : admin ? { authorization: `Bearer ${admin}` } : {};
    const body = sirovo ?? (tijelo ? JSON.stringify(tijelo) : undefined);
    const req = new Request(`https://igra.test${put}`, { method: body === undefined ? 'GET' : 'POST', headers, body });
    const r = await podrska(req, env, new URL(req.url), H);
    return { status: r.status, ...(await r.json()) };
  };
  const kofi = (o = {}) => zovi('/api/podrska/kofi', { sirovo: new URLSearchParams({ data: JSON.stringify({ verification_token: 'tajni', type: 'Shop Order', kofi_transaction_id: 't1', message_id: 'm1', amount: '5.00', currency: 'EUR', email: 'kupac@primjer.hr', from_name: 'Kupac', message: null, shop_items: [{ direct_link_code: 'aaaa1111', quantity: 1 }], ...o }) }).toString() });
  const ukrasi = async (racun) => (await zovi('/api/racun/podrska', { racun })).ukrasi;
  return { env, H, mailovi, zovi, kofi, ukrasi };
}

test('podrška: isključena bez tajni, nude se samo plaćeni ukrasi', opt, async () => {
  const s = await posluzitelj({ KOFI_TOKEN: undefined });
  assert.deepEqual(await s.zovi('/api/podrska'), { status: 200, ukljuceno: false, proba: false, stavke: [] });
  assert.equal((await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_kruna' } })).status, 404);
  assert.equal((await s.kofi()).status, 503);
  assert.deepEqual(stavke({ DB: 1, KOFI_TOKEN: 'x', KOFI_STAVKE: 'nije json' }), {});
  const t = await posluzitelj();
  const p = await t.zovi('/api/podrska');
  assert.equal(p.ukljuceno, true);
  assert.deepEqual(p.stavke, U.PODRSKA_IDS.filter((id) => [3, 5].includes(U.UKRASI[id].eur)), 'samo cijene koje su na Ko-fiju');
  assert.equal((await t.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_gusar' } })).status, 404, 'gusarski šešir je za kosti');
  const pr = await (await posluzitelj({ KOFI_PROBA: '1' })).zovi('/api/podrska');
  assert.deepEqual([pr.ukljuceno, pr.proba], [false, true], 'proba nije otvorena svima');
});

test('podrška: kod u poruci otključa ukras na računu, ponovljena poruka ništa ne mijenja', opt, async () => {
  const s = await posluzitelj();
  assert.equal((await s.zovi('/api/racun/podrska')).status, 401);
  const n = await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_kruna' } });
  assert.match(n.kod, /^SAPA-[A-HJ-NP-Z2-9]{6}$/);
  assert.equal(n.url, 'https://ko-fi.com/s/aaaa1111');
  assert.equal((await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_kruna' } })).kod, n.kod, 'isti kod');
  assert.equal((await s.kofi({ verification_token: 'krivi', message: n.kod })).status, 401);
  assert.deepEqual(await s.ukrasi('A'), []);
  assert.equal((await s.kofi({ message: `kod: ${n.kod.toLowerCase()}` })).status, 200);
  assert.equal((await s.kofi({ message: `kod: ${n.kod.toLowerCase()}` })).status, 200);
  assert.deepEqual(await s.ukrasi('A'), ['g_kruna']);
  assert.deepEqual(await s.ukrasi('B'), []);
  assert.equal(s.mailovi.length, 0);
  assert.equal((await s.zovi('/api/admin/podrska', { admin: 'admin' })).uplate.length, 1);
  assert.equal((await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_kruna' } })).status, 409);
  // na plaćanju u trgovini nema polja za poruku: kod stiže u imenu kupca
  const m = await s.zovi('/api/racun/podrska', { racun: 'B', tijelo: { ukras: 'l_zmaj' } });
  await s.kofi({ kofi_transaction_id: 't5', message: null, from_name: m.kod });
  assert.deepEqual(await s.ukrasi('B'), ['l_zmaj']);
  assert.equal(s.mailovi.length, 0);
});

test('podrška: bez koda stiže bon na mail i vrijedi jednom', opt, async () => {
  const s = await posluzitelj();
  await s.kofi({ shop_items: [{ direct_link_code: 'BBBB2222', quantity: 2 }, { direct_link_code: 'drugo' }] });
  assert.equal(s.mailovi.length, 1);
  const bonovi = s.mailovi[0].text.match(/DAR-[A-Z0-9]{10}/g);
  assert.equal(new Set(bonovi).size, 2);
  const bon = (racun, i, ukras) => s.zovi('/api/racun/podrska/bon', { racun, tijelo: { bon: bonovi[i].toLowerCase(), ukras } });
  assert.deepEqual(await bon('A', 0), { status: 200, izaberi: true, cijena: 3 });
  assert.equal((await bon('A', 0, 'g_kruna')).status, 400, 'druga cijena');
  assert.equal((await bon('A', 0, 'g_gusar')).status, 400, 'nije za podršku');
  assert.deepEqual(await s.ukrasi('A'), []);
  const b = await bon('A', 0, 'u_neon');
  assert.deepEqual([b.status, b.ukras, b.ukrasi], [200, 'u_neon', ['u_neon']]);
  assert.equal((await bon('B', 0, 'u_neon')).status, 409);
  assert.equal((await bon('A', 1, 'u_neon')).status, 409, 'već ga ima');
  assert.deepEqual((await bon('A', 1, 'g_jednorog')).ukrasi.sort(), ['g_jednorog', 'u_neon']);
  await s.kofi({ shop_items: [{ direct_link_code: 'bbbb2222', quantity: 2 }] });
  assert.equal(s.mailovi.length, 1, 'ponovljena poruka ne šalje novi mail');
  // u bazi nema podataka o kupcu
  const { results } = await s.env.DB.prepare('SELECT * FROM podrska_uplate').all();
  assert.doesNotMatch(JSON.stringify(results), /kupac/i);
});

test('podrška: neuspio mail se ponavlja s istim kodom, a dupla kupnja daje bon', opt, async () => {
  const s = await posluzitelj();
  const pravi = s.H.posaljiMail;
  s.H.posaljiMail = async () => false;
  assert.equal((await s.kofi()).status, 500, 'Ko-fi će ponoviti');
  s.H.posaljiMail = pravi;
  assert.equal((await s.kofi()).status, 200);
  assert.equal((await s.zovi('/api/admin/podrska', { admin: 'admin' })).uplate.length, 1);
  assert.equal(s.mailovi.length, 1);
  // plaćena kriva cijena: kod ne otključa skuplji ukras, nego stigne bon
  const skupi = await s.zovi('/api/racun/podrska', { racun: 'C', tijelo: { ukras: 'g_kruna' } });
  await s.kofi({ kofi_transaction_id: 't9', message: skupi.kod, shop_items: [{ direct_link_code: 'bbbb2222', quantity: 1 }] });
  assert.deepEqual(await s.ukrasi('C'), []);
  assert.match(s.mailovi.pop().text, /od 3 €/);
  // dva komada s kodom: jedan na račun, drugi kao bon
  const { kod } = await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'u_neon' } });
  await s.kofi({ kofi_transaction_id: 't2', message: kod, shop_items: [{ direct_link_code: 'bbbb2222', quantity: 2 }] });
  assert.deepEqual(await s.ukrasi('A'), ['u_neon']);
  assert.equal(s.mailovi[1].text.match(/DAR-/g).length, 1);
});

test('podrška: napojnica se ne zapisuje, povrat i brisanje računa', opt, async () => {
  const s = await posluzitelj();
  assert.equal((await s.kofi({ type: 'Donation', shop_items: null })).preskoceno, true);
  const { kod } = await s.zovi('/api/racun/podrska', { racun: 'A', tijelo: { ukras: 'g_kruna' } });
  await s.kofi({ message: kod });
  assert.equal((await s.zovi('/api/admin/podrska', { admin: 'krivi', tijelo: { vrati: 't1' } })).status, 401);
  assert.equal((await s.zovi('/api/admin/podrska', { admin: 'admin', tijelo: { vrati: 't1' } })).status, 200);
  assert.deepEqual(await s.ukrasi('A'), []);
  await s.kofi({ kofi_transaction_id: 't3' });
  const bon = s.mailovi[0].text.match(/DAR-[A-Z0-9]{10}/)[0];
  await s.zovi('/api/racun/podrska/bon', { racun: 'B', tijelo: { bon, ukras: 'g_kruna' } });
  assert.deepEqual(await s.ukrasi('B'), ['g_kruna']);
  await podrskaBezRacuna(s.env, 'racunB');
  assert.deepEqual(await s.ukrasi('B'), []);
  assert.equal((await s.zovi('/api/racun/podrska/bon', { racun: 'C', tijelo: { bon } })).status, 409, 'bon izbrisanog računa ne oživi');
  await s.zovi('/api/racun/podrska', { racun: 'C', tijelo: { ukras: 'u_neon' } });
  await s.env.DB.prepare('UPDATE podrska_narudzbe SET kreirano = 1').run();
  await cistiPodrsku(s.env);
  assert.equal(await s.env.DB.prepare('SELECT * FROM podrska_narudzbe').first(), null);
});
