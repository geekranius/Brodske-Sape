// Čopori kod domaćina: članovi i uloge, blagajna, zajednička gradnja s poviješću, štandovi i okupljanje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GameHost } from '../public/js/hostcore.js';
import * as P from '../public/js/copor-podaci.js';
import * as T from '../public/js/copor-teren.js';
import * as Z from '../public/js/tlo-parcele.js';
import { PARCELE } from '../public/js/divljina-teren.js';
import { cijenaStavke } from '../public/js/cijene.js';

const otvoreni = [];
test.after(() => otvoreni.forEach((h) => h.stop()));
function server(svijet = {}) {
  const h = new GameHost({ store: {}, svijet });
  otvoreni.push(h);
  h.staniOtkucaj();
  return h;
}
let br = 0;
function igrac(h, dogId, name, lv = 10) {
  const van = [];
  const c = h.connect({ send: (o) => van.push(JSON.parse(JSON.stringify(o))), close() {} });
  h.receive(c, { t: 'join', name, dogId });
  c.player.lv = lv;
  const x = {
    c, van, p: c.player,
    s: (a, o = {}) => { van.length = 0; c.msgCount = 0; h.receive(c, { t: 'copor', a, ...o }); return x; },
    // radnja u kojoj igrač nešto daje
    k: (a, o = {}) => { x.kljuc = o.k || `kljuc${String(++br).padStart(5, '0')}`; x.s(a, { ...o, k: x.kljuc }); return van.find((m) => m.t === 'copor' && m.a === 'ishod'); },
    ne: () => van.find((m) => m.t === 'copor' && m.a === 'ne')?.zasto,
    zadnje: (a) => van.filter((m) => m.t === 'copor' && m.a === a).at(-1),
  };
  return x;
}
const IZGLED = { ime: [0, 0], znak: 1, boja: 2 };
function copor(h) {
  const v = igrac(h, 'roxy', 'Ana');
  assert.ok(v.k('osnuj', { n: P.OSNUJ.kosti, ...IZGLED }).ok);
  const c = Object.values(h.svijet.copori)[0];
  return { v, c };
}
function uclani(v, x, c, star = true) {
  v.s('pozovi', { za: x.p.id });
  assert.equal(v.ne(), undefined);
  x.s('prihvati', { cop: c.id });
  assert.equal(x.ne(), undefined);
  if (star) c.cl[x.p.kljuc].od -= P.STENE_MS;
}
const zid = (c, r = 0, l = 0) => ({ id: 'zid', c, l, r, m: 'slama' });

test('osnivanje: razina, cijena, izgled iz ponuđenog i isti ključ se obavi samo jednom', () => {
  const h = server();
  const mali = igrac(h, 'mo', 'Mia', 2);
  assert.equal(mali.k('osnuj', { n: 300, ...IZGLED }).zasto, 'mala_razina');
  const v = igrac(h, 'roxy', 'Ana');
  assert.equal(v.k('osnuj', { n: 1, ...IZGLED }).zasto, 'cijena_ne');
  assert.equal(v.k('osnuj', { n: 300, ime: ['<b>', 0], znak: 0, boja: 0 }).zasto, 'izgled_ne');
  assert.equal(v.k('osnuj', { n: 300, ...IZGLED, znak: 15 }).zasto, 'izgled_ne');
  assert.equal(v.k('osnuj', { n: 300, ...IZGLED }).ok, true);
  assert.equal(v.k('osnuj', { n: 300, ...IZGLED, k: v.kljuc }).ok, true, 'ponovljena poruka dobije isti odgovor');
  assert.equal(Object.keys(h.svijet.copori).length, 1);
  assert.equal(v.k('osnuj', { n: 300, ...IZGLED }).zasto, 'vec_u_coporu');
  mali.p.lv = 9;
  assert.equal(mali.k('osnuj', { n: 300, ...IZGLED }).zasto, 'ime_zauzeto');
});

test('ulazak samo pozivom ili molbom, uloge i izbacivanje', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  const b = igrac(h, 'koda', 'Ivo');
  a.s('prihvati', { cop: c.id });
  assert.equal(a.ne(), 'poziv_istekao');
  uclani(v, a, c, false);
  assert.equal(P.ulogaClana(c.cl[a.p.kljuc]), 'stene');
  a.s('pozovi', { za: b.p.id });
  assert.equal(a.ne(), 'ne_smijes');
  b.s('molba', { cop: c.id });
  const m = Object.values(c.molbe)[0];
  a.s('odgovori', { n: m.n, da: 1 });
  assert.equal(a.ne(), 'ne_smijes');
  v.s('odgovori', { n: m.n, da: 1 });
  assert.equal(Object.keys(c.cl).length, 3);
  // drugima se ne šalju ključevi računa
  assert.ok(!JSON.stringify(v.van).includes(b.p.kljuc));
  v.s('uloga', { n: c.cl[a.p.kljuc].n, u: 'cuvar' });
  a.s('izbaci', { n: c.cl[v.p.kljuc].n });
  assert.equal(a.ne(), 'ne_smijes');
  a.s('izbaci', { n: c.cl[b.p.kljuc].n });
  assert.equal(Object.keys(c.cl).length, 2);
  b.s('molba', { cop: c.id });
  assert.equal(b.ne(), 'tek_izasao');
  // vođa ode: vodstvo prelazi na čuvara, a čopor ostaje
  v.s('izadi');
  assert.equal(c.cl[a.p.kljuc].u, 'vodja');
  a.s('izadi');
  assert.deepEqual(h.svijet.copori, {});
});

test('zajednička gradnja: članovi grade, drugi ne mogu ništa, štene ima granicu, tuđe ruši samo čuvar', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  const b = igrac(h, 'koda', 'Ivo');
  for (const x of [v, a, b]) x.p.region = 'divljina';
  uclani(v, a, c, false);
  a.s('novo', { plot: 6 });
  assert.equal(a.ne(), 'ne_smijes');
  v.s('novo', { plot: 6 });
  assert.deepEqual(c.grad, [6]);
  v.s('novo', { plot: 7 });
  assert.equal(v.ne(), 'razina_copora');
  a.s('gradi', { g: 6, d: zid(5) });
  assert.equal(a.ne(), undefined);
  b.s('gradi', { g: 6, d: zid(20) });
  assert.equal(b.ne(), 'nije_vase');
  b.s('srusi', { g: 6, q: 1 });
  assert.equal(b.ne(), 'nije_vase');
  a.s('gradi', { g: 6, d: zid(5) });
  assert.equal(a.ne(), 'zauzeto');
  for (const id of ['sanduk', 'krevet', 'kamen_doma', 'gredica', 'constructor']) {
    a.s('gradi', { g: 6, d: { id, c: 40, l: 0, r: 0 } });
    assert.equal(a.ne(), 'dio_ne', id);
  }
  v.s('gradi', { g: 6, d: zid(50) });
  a.s('srusi', { g: 6, q: 2 });
  assert.equal(a.ne(), 'tude');
  v.s('srusi', { g: 6, q: 1 });
  assert.equal(h.svijet.gradilista[6].d[6].length, 1);
  assert.equal(v.zadnje('materijal'), undefined, 'za tuđi dio nema materijala');
  // u zraku se ne gradi, a dio koji nosi drugi ne ruši se prije njega
  v.s('gradi', { g: 6, d: { ...zid(80), l: 3 } });
  assert.equal(v.ne(), 'zrak');
  v.s('gradi', { g: 6, d: { ...zid(50), l: 1 } });
  v.s('srusi', { g: 6, q: 2 });
  assert.equal(v.ne(), 'nosi');
  assert.equal(h.svijet.gradilista[6].d[6].length, 2);
  c.cl[a.p.kljuc].gradio = P.STENE_DIJELOVA;
  a.s('gradi', { g: 6, d: zid(60) });
  assert.equal(a.ne(), 'stene_dosta');
  // osobna gradnja ne može na gradilište čopora
  assert.equal(h.copori.smijeGraditi(b.p, h.svijet.gradilista[6]), false);
  assert.equal(h.copori.smijeGraditi(a.p, h.svijet.gradilista[6]), true);
});

test('povijest: poništi vraća srušeno, inačice vraćaju cijelo gradilište, i to samo vođa i čuvari', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  uclani(v, a, c);
  v.s('novo', { plot: 6 });
  const r = h.svijet.gradilista[6];
  const sad = Date.now();
  for (let i = 0; i < 5; i++) a.s('gradi', { g: 6, d: zid(i * 3) });
  for (const x of r.d[6]) x[8] -= 60; // sagrađeno prije sat vremena
  const cijelo = JSON.stringify(r.d);
  r.sl = [];
  for (const x of [...r.d[6]]) a.s('srusi', { g: 6, q: x[6] });
  assert.equal(r.d[6].length, 0);
  for (const radnja of ['ponisti', 'povijest', 'vrati']) {
    a.s(radnja, { g: 6, id: r.sl[0].id });
    assert.equal(a.ne(), 'ne_smijes', radnja);
  }
  v.s('ponisti', { g: 6 });
  assert.equal(r.d[6].length, 1);
  assert.equal(v.zadnje('povijest').l[0].ime, 'Mia');
  v.s('vrati', { g: 6, id: r.sl[0].id });
  assert.equal(JSON.stringify(r.d), cijelo);
  v.s('ponisti', { g: 6 });
  assert.equal(r.d[6].length, 1, 'i povratak se može poništiti');
  // materijal vraćen u zadnjih 10 minuta: takav dio se ne može dobiti natrag besplatno
  a.s('gradi', { g: 6, d: zid(100) });
  const q = r.d[6].at(-1)[6];
  a.s('srusi', { g: 6, q });
  assert.ok(a.zadnje('materijal'));
  v.s('ponisti', { g: 6 });
  assert.ok(!r.d[6].some((x) => x[6] === q));
  // prorjeđivanje: zadnji dan sve, prije toga po jedna dnevno, najviše sedam dana
  const l = P.prorijediSlike(Array.from({ length: 60 }, (_, i) => ({ t: sad - i * P.SLIKA_MS })), sad);
  assert.ok(l.length <= 14 && l.length >= 12, String(l.length));
  assert.ok(l.every((s) => sad - s.t <= 7 * P.DAN_MS));
});

test('blagajna plaća širenje i spajanje, a iz nje se ne može uzeti', () => {
  const h = server();
  const { v, c } = copor(h);
  v.s('novo', { plot: 7 });
  c.xp = P.RAZINE[2].xp;
  v.s('siri', { plot: 7, strana: 0 });
  assert.equal(v.ne(), 'blagajna');
  assert.ok(v.k('daj', { n: 5000 }).ok);
  assert.ok(v.k('daj', { n: 5000, k: v.kljuc }).ok);
  assert.equal(c.blag, 5000, 'isti ključ ne puni dvaput');
  for (const n of [-5, 0, 1.5, '9', 1e9]) assert.equal(v.k('daj', { n }).zasto, 'cijena_ne');
  v.s('siri', { plot: 7, strana: 0 });
  assert.equal(v.ne(), undefined);
  assert.equal(c.blag, 5000 - P.cijenaSirenja(0));
  const pojas = T.oznakaKomada(7, 0);
  v.s('gradi', { g: pojas, d: zid(0) });
  assert.equal(v.ne(), undefined);
  v.s('gradi', { g: pojas, d: zid(16 * 8) });
  assert.equal(v.ne(), 'izvan');
  v.s('novo', { plot: 6 });
  assert.equal(c.grad.length, 2);
  v.s('siri', { plot: 7, susjed: 6 });
  assert.equal(v.ne(), undefined);
  v.s('siri', { plot: 6, susjed: 7 });
  assert.equal(v.ne(), 'vec_prosireno');
  v.s('siri', { plot: 6, strana: 1 });
  assert.equal(v.ne(), 'zemlja_pruga');
});

test('čopori uvijek ostave slobodna gradilišta za nove igrače', () => {
  const h = server();
  const { v, c } = copor(h);
  for (let i = 0; i < 35; i++) h.svijet.gradilista[i] = { vl: `r:${i}`, t: Date.now() };
  v.s('novo', { plot: 40 });
  assert.equal(v.ne(), undefined, 'prvo smije');
  c.xp = P.RAZINE[4].xp;
  c.blag = 9999;
  v.s('novo', { plot: 41 });
  assert.equal(v.ne(), 'cuva_se');
  v.s('novo', { plot: 3 });
  assert.equal(v.ne(), 'zauzeto_gradiliste');
});

test('štand: cijenu određuje igra, kupac dobije predmet jednom, prodavača kosti čekaju', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  const kupac = igrac(h, 'koda', 'Ivo');
  const drugi = igrac(h, 'rexe', 'Eva');
  uclani(v, a, c);
  const s = { k: 'item', id: 'hat_cap', n: 1, m: { u: 2 } };
  assert.equal(a.k('izlozi', { s, p: 'posteno' }).zasto, 'nema_standa');
  v.s('novo', { plot: 6 });
  v.s('gradi', { g: 6, d: { id: 'cp_stand', c: 0, l: 0, r: 0 } });
  assert.equal(v.ne(), undefined);
  v.s('gradi', { g: 6, d: { id: 'cp_stand', c: 9, l: 0, r: 0 } });
  assert.equal(v.ne(), 'puno_standova');
  assert.equal(a.k('izlozi', { s, p: 'milijun' }).zasto, 'ne_prodaje_se');
  assert.equal(a.k('izlozi', { s: { ...s, id: 'izmisljeno' }, p: 'posteno' }).zasto, 'ne_prodaje_se');
  assert.ok(a.k('izlozi', { s, p: 'skuplje', c: 1 }).ok);
  assert.ok(a.k('izlozi', { s, p: 'skuplje', k: a.kljuc }).ok);
  assert.equal(c.stand.length, 1);
  const o = c.stand[0];
  assert.equal(o.c, cijenaStavke(s, 'skuplje'));
  assert.equal(a.k('kupi', { cop: c.id, id: o.id, n: o.c }).zasto, 'tvoje');
  assert.equal(kupac.k('kupi', { cop: c.id, id: o.id, n: 1 }).zasto, 'cijena_ne');
  h.disconnect(a.c, true); // prodavač nije u igri
  const i = kupac.k('kupi', { cop: c.id, id: o.id, n: o.c });
  assert.deepEqual(i.l, [s]);
  assert.deepEqual(kupac.k('kupi', { cop: c.id, id: o.id, n: o.c, k: kupac.kljuc }).l, [s], 'isti ključ: isti odgovor, bez druge prodaje');
  assert.equal(drugi.k('kupi', { cop: c.id, id: o.id, n: o.c }).zasto, 'prodano');
  const a2 = igrac(h, 'mo', 'Mia');
  a2.s('popis');
  const d = a2.zadnje('dostava');
  assert.equal(d.vrsta, 'prodano');
  assert.equal(d.l[0].n + c.blag, o.c);
  a2.s('primio', { k: d.k });
  a2.s('popis');
  assert.equal(a2.zadnje('dostava'), undefined);
});

test('okupljanje: treba troje kod vatre, nagrada jednom na dan', () => {
  const h = server();
  const { v, c } = copor(h);
  v.s('novo', { plot: 6 });
  v.s('okupi');
  assert.equal(v.ne(), 'nema_vatre');
  v.s('gradi', { g: 6, d: { id: 'cp_vatra', c: 0, l: 0, r: 0 } });
  const l = [v, igrac(h, 'mo', 'Mia'), igrac(h, 'koda', 'Ivo')];
  const krug = () => {
    v.s('okupi');
    assert.equal(v.ne(), undefined);
    const o = h.copori.okup.get(c.id);
    const t = Date.now();
    for (const x of l) Object.assign(x.p, { region: 'divljina', x: o.x, z: o.z });
    for (let i = 1; i <= P.OKUP.sekundi + 2; i++) h.copori.tik(t + i * 1001);
    assert.equal(h.copori.okup.size, 0);
    h.copori.okupT = 0;
  };
  krug();
  for (const x of l) assert.equal(h.svijet.dostave[x.p.kljuc].length, 1);
  krug();
  for (const x of l) assert.equal(h.svijet.dostave[x.p.kljuc].length, 1);
});

test('odsutni vođa predaje vodstvo, napušten čopor oslobodi gradilište, a dok server ne radi nitko nije odsutan', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  uclani(v, a, c);
  v.s('novo', { plot: 6 });
  h.disconnect(v.c, true);
  const cl = c.cl[v.p.kljuc];
  cl.vid -= P.VODJA_ODSUTAN_MS + 1000;
  h.copori.sat = 0;
  h.copori.tik();
  assert.equal(c.cl[a.p.kljuc].u, 'vodja');
  assert.equal(cl.u, 'cuvar');
  h.disconnect(a.c, true);
  // server je stajao 90 dana
  const s = JSON.parse(JSON.stringify(h.svijet));
  const dana = 90 * P.DAN_MS;
  s.radio -= dana;
  for (const x of Object.values(s.copori[c.id].cl)) x.vid -= dana;
  const h2 = server(s);
  h2.copori.sat = 0;
  h2.copori.tik();
  assert.ok(h2.svijet.copori[c.id]);
  for (const x of Object.values(h2.svijet.copori[c.id].cl)) x.vid -= P.NAPUSTENO_MS + 1000;
  h2.copori.sat = 0;
  h2.copori.tik();
  assert.deepEqual(h2.svijet.copori, {});
  assert.equal(h2.svijet.gradilista[6], undefined);
});

test('komadi: polja, razmak i visina se slažu s kartom', () => {
  let siri = 0;
  for (const p of PARCELE) for (let s = 0; s < 4; s++) if (!T.zaprekaZemlje(T.oznakaKomada(p.id, s))) siri++;
  assert.ok(siri > 80, `stranica koje se mogu proširiti: ${siri}`);
  const k = T.komad(T.oznakaKomada(7, 3));
  let n = 0;
  for (let c = 0; c < 256; c++) if (T.uKomadu(k, c)) n++;
  assert.equal(n, 64);
  const v = T.razmak(6, 7);
  const w = T.razmak(7, 6);
  assert.equal(v.dub, w.dub);
  assert.equal(v.do - v.od, w.do - w.od);
  assert.equal((v.strana + 2) % 4, w.strana);
  const spoj = T.komad(T.oznakaKomada(6, v.strana), 7);
  assert.ok(spoj && T.zaprekaZemlje(spoj.id, 7) === null);
  assert.equal(T.razmak(6, 20), null);
});

test('svaki razlog koji domaćin javi ima tekst za igrača', async () => {
  const { readFileSync } = await import('node:fs');
  const src = (f) => readFileSync(new URL(`../public/js/${f}`, import.meta.url), 'utf8');
  const kod = src('copor-host.js');
  const razlozi = new Set([...kod.matchAll(/(?:return|\?|:) '([a-z]+(?:_[a-z]+)*)'/g)].map((m) => m[1]).filter((x) => x.includes('_') || ['tude', 'puno', 'izvan', 'prodano', 'tvoje', 'zauzeto', 'blagajna'].includes(x)));
  for (const z of ['put', 'pruga', 'voda', 'strmo', 'susjed']) razlozi.add(`zemlja_${z}`);
  const tekst = src('copor.js');
  assert.ok(razlozi.size > 35, String(razlozi.size));
  assert.deepEqual([...razlozi].filter((z) => !new RegExp(`^  ${z}: `, 'm').test(tekst)), []);
});

test('zemlja: kopaju čuvari i vođa, a povijest vraća i iskopano', () => {
  const h = server();
  const { v, c } = copor(h);
  const a = igrac(h, 'mo', 'Mia');
  for (const x of [v, a]) x.p.region = 'divljina';
  uclani(v, a, c);
  c.blag = 5000;
  v.s('novo', { plot: 7 });
  assert.equal(v.ne(), undefined);
  const rec = h.svijet.gradilista[7];
  const visina = (i) => Z.citajTlo(rec.z?.[7]?.tlo || '')[i];
  a.s('kopaj', { g: 7, v: -1, s: [0], b: 'z1' });
  assert.equal(a.ne(), 'zemlja_uloga');
  assert.equal(visina(0), 0);
  // zid na polju 0 ostaje na svojoj visini i kad se ispod njega kopa
  v.s('gradi', { g: 7, d: { id: 'pod', c: 0, l: 0, r: 0, m: 'drvo' }, b: 'g1' });
  v.s('kopaj', { g: 7, v: -1, s: [0, 0, 1, 5000, -1, 'x'], b: 'z2' });
  v.s('kopaj', { g: 7, v: -1, s: [500], b: 'z3' });
  assert.deepEqual([visina(0), visina(1), visina(500)], [-2, -1, -1]);
  assert.equal(rec.z[7].baze[0], 0);
  assert.equal(rec.pov.filter((z) => z.o === 't').length, 1, 'potez bez stanke je jedna promjena');
  h.copori.tik(Date.now() + 1000);
  assert.equal(a.van.filter((m) => m.a === 'tlo').at(-1).z.tlo, rec.z[7].tlo);
  // bazen
  v.s('voda', { g: 7, c: Z.poljeStupca(500), u: 1, b: 'z4' });
  assert.equal(rec.z[7].voda.length, 1);
  v.s('voda', { g: 7, c: 100, u: 1, b: 'z5' });
  assert.equal(rec.z[7].voda.length, 1, 'na ravnom voda ne ostaje');
  v.s('ponisti', { g: 7 });
  assert.equal(rec.z[7].voda.length, 0);
  const s = h.copori.slika(rec, true);
  v.s('ponisti', { g: 7 });
  assert.equal(rec.z[7], undefined, 'tlo je opet ravno');
  assert.equal(rec.d[7].length, 1);
  v.s('vrati', { g: 7, id: s });
  assert.deepEqual([visina(0), visina(500), rec.z[7].baze[0]], [-2, -1, 0]);
  v.s('ponisti', { g: 7 });
  assert.equal(visina(0), 0);
  // sve preživi spremanje, a zapis zemlje dobije i tko tek uđe
  assert.deepEqual(JSON.parse(JSON.stringify(rec.z)), rec.z);
});

test('zemlja: kopanje sa strane (tunel) ide preko domaćina i vraća se jednim poništi', () => {
  const h = server();
  const { v, c } = copor(h);
  v.p.region = 'divljina';
  c.blag = 5000;
  v.s('novo', { plot: 7 });
  const rec = h.svijet.gradilista[7];
  const tunel = [Z.kocka(300, -3), Z.kocka(301, -3)];
  v.s('kopaj', { g: 7, v: -1, k: [...tunel, 99999, -4, 'x'], b: 'z1' });
  v.s('kopaj', { g: 7, v: 1, k: [Z.kocka(302, 2), Z.kocka(301, -3)], b: 'z2' });
  const t = Z.citajTlo(rec.z[7].tlo);
  assert.deepEqual([Z.puna(t, 300, -3), Z.puna(t, 301, -3), Z.puna(t, 302, 2), Z.puna(t, 302, 1)], [false, true, true, false]);
  v.s('ponisti', { g: 7 });
  assert.equal(rec.z[7], undefined, 'tlo je opet ravno');
});
