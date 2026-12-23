// Divljina: otvoreni svijet s grebanjem, izradom, gradnjom, farmom i noćnim sjenama.
// Provjerava da se od nule (bose šape) može doći do svakog recepta i dijela gradnje, da pravila
// gradnje, lopate i vode drže, da se gradnja ispravno šalje mrežom, da parcele i izvori ne
// stoje jedni na drugima ni u vodi te da su questovi Divljine jasni (lik, mjesto, „Kako”).
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const P = await js('gradnja-podaci.js');
const L = await js('gradnja-logika.js');
const T = await js('divljina-teren.js');
const S = await js('divljina-sadrzaj.js');
const { REGIONS } = await js('hostcore.js');
const { ALL_QUESTS, NPC_BY_ID, ACHIEVEMENTS, FAST_TRAVEL, REGION_INFO } = await js('content.js');
const W = worlds.divljina;

// svi načini da pas dođe do resursa (bez izrade)
function izvoriResursa() {
  const out = new Map(); // resurs → najniža razina šapica / psa potrebna
  const daj = (id, r) => out.set(id, Math.min(out.get(id) ?? 99, r));
  for (const id of ['grancica', 'travka', 'kamencic', 'perce', 'zir', 'skoljka']) daj(id, 0);
  for (const iz of Object.values(P.IZVORI)) for (const [id] of iz.daje) daj(id, iz.razina);
  for (const t of P.STIPE_TRGOVINA) daj(t.id, 0);
  for (const u of Object.values(P.USJEVI)) daj(u.daje, 0);
  for (const [id] of P.KOKOS.daje) daj(id, 0);
  daj('zemlja', 0); // lopata dolje
  daj('krhotina', 0); // otjerane sjene
  return out;
}

test('od bosih šapa do svega: svaki recept i dio ima sirovine koje se mogu nabaviti', () => {
  const ima = new Set(izvoriResursa().keys());
  // izrada: ponavljaj dok se nešto novo može napraviti
  let promjena = true;
  while (promjena) {
    promjena = false;
    for (const r of P.RECEPTI) {
      if (!Object.keys(r.iz).every((k) => ima.has(k))) continue;
      for (const k of Object.keys(r.daje || {})) if (!ima.has(k)) { ima.add(k); promjena = true; }
    }
  }
  for (const r of P.RECEPTI) for (const k of Object.keys(r.iz)) assert.ok(ima.has(k), `recept ${r.id}: ${k} se ne može nabaviti`);
  for (const id of P.DIO_IDS) {
    const mats = P.DIJELOVI[id].mat ? P.MAT_IDS : [null];
    for (const m of mats) {
      const c = P.cijenaDijela(id, m) || {};
      for (const k of Object.keys(c)) assert.ok(ima.has(k), `dio ${id} (${m}): ${k} se ne može nabaviti`);
    }
  }
  for (const u of Object.keys(P.USJEVI)) assert.ok(ima.has(u), `sjeme ${u} se ne može nabaviti`);
  for (const k of Object.keys(P.RESURSI)) assert.ok(P.RESURSI[k].g, `resurs ${k} nema opis gdje se nalazi`);
});

test('šapice: svaka razina izvora ima šapice koje ga grebu, a recept za njih traži slabije izvore', () => {
  const izv = izvoriResursa();
  for (const [tip, iz] of Object.entries(P.IZVORI)) {
    const moze = Object.keys(P.SAPICE).filter((s) => !L.mozeGrebati(tip, s));
    assert.ok(moze.length, `${tip} ne grebu nikakve šapice`);
  }
  for (const r of P.RECEPTI.filter((x) => x.sapice)) {
    const raz = P.SAPICE[r.sapice].razina;
    for (const k of Object.keys(r.iz)) {
      const treba = izv.get(k);
      if (treba == null) continue; // izrađeni materijal (šipka, uže, platno)
      assert.ok(treba < raz || (r.nacrt && treba <= raz), `${r.sapice}: ${k} traži šapice razine ${treba}`);
    }
  }
  // prve šapice od same sitnice s tla
  const st = L.novoStanje();
  st.res = { grancica: 6, travka: 4 };
  const pr = L.provjeriRecept(st, L.receptPoId('sap_pruce'), { level: 1, stanice: new Set(['torba']) });
  assert.ok(pr.ok, pr.razlog);
  L.izradi(st, L.receptPoId('sap_pruce'));
  assert.equal(st.sapice, 'pruce');
  assert.equal(L.mozeGrebati('breza', 'pruce'), null);
  assert.equal(L.mozeGrebati('hrast', 'pruce'), 'slabe');
});

test('grebanje: jače šapice i vještine grebu brže i daju više', () => {
  const st = L.novoStanje();
  const sporo = L.udaraca('hrast', 'koza', st);
  const brzo = L.udaraca('hrast', 'kremen', st);
  assert.ok(brzo < sporo, 'kremene šapice nisu brže od kožnatih');
  st.vj.brze_sape = 3;
  assert.ok(L.udaraca('hrast', 'koza', st) < sporo, 'Brze šape ne ubrzavaju');
  const rnd = () => 0.5;
  const malo = L.dobitIzvora('breza', 'pruce', L.novoStanje(), rnd);
  st.vj.pun_zalogaj = 3;
  const vise = L.dobitIzvora('breza', 'pruce', st, rnd);
  assert.ok((vise.breza || 0) > (malo.breza || 0), 'Pun zalogaj ne daje više drva');
  // šapice se troše i raspadnu, pa pas ostane na najboljima koje ima
  const s2 = L.novoStanje();
  s2.imaSapice.pruce = true;
  s2.sapice = 'pruce';
  s2.sapiceTr.pruce = 3;
  assert.equal(L.trosiSapice(s2, 'breza'), true);
  assert.equal(s2.sapice, 'bose');
});

test('gradnja: zidovi po rubovima, katovi, zauzeta mjesta i cijena', () => {
  const st = L.novoStanje();
  st.res = { slamnati: 50, grancica: 50, daska: 50 };
  const ctx = { level: 3 };
  assert.equal(L.mozePostaviti(st, { id: 'zid', c: 20, l: 0, r: 0, m: 'slama' }, ctx), null);
  st.dijelovi.push({ id: 'zid', c: 20, l: 0, r: 0, m: 'slama' });
  // isti rub je zauzet, ali susjedni rub nije
  assert.match(L.mozePostaviti(st, { id: 'zid', c: 20, l: 0, r: 0, m: 'slama' }, ctx), /zauzeto/);
  assert.equal(L.mozePostaviti(st, { id: 'zid', c: 20, l: 0, r: 1, m: 'slama' }, ctx), null);
  // južni rub polja iznad je isti kao sjeverni rub ovog polja
  const iznad = 20 - L.STRANA;
  assert.match(L.mozePostaviti(st, { id: 'zid', c: iznad, l: 0, r: 2, m: 'slama' }, ctx), /zauzeto/);
  // automatski kat ide gore
  assert.equal(L.prviSlobodniKat(st.dijelovi, 'zid', 20, 0), 1);
  // materijal po razini
  assert.match(L.mozePostaviti(st, { id: 'zid', c: 30, l: 0, r: 0, m: 'kamen' }, ctx), /razina/);
  // nema sirovina
  st.res = {};
  assert.equal(L.mozePostaviti(st, { id: 'zid', c: 30, l: 0, r: 0, m: 'slama' }, ctx), 'nema');
  // izvan parcele
  assert.match(L.mozePostaviti(st, { id: 'zid', c: -1, l: 0, r: 0, m: 'slama' }, ctx), /parceli/);
  // jedan kamen doma
  st.dijelovi.push({ id: 'kamen_doma', c: 60, l: 0, r: 0 });
  assert.match(L.mozePostaviti(st, { id: 'kamen_doma', c: 61, l: 0, r: 0 }, ctx), /već/);
  // Laka šapa: jeftinije, ali barem 1
  const s3 = L.novoStanje();
  s3.vj.laka_sapa = 3;
  const c = L.cijenaZa(s3, 'zid', 'drvo');
  const c0 = P.cijenaDijela('zid', 'drvo');
  for (const k of Object.keys(c0)) assert.ok(c[k] >= 1 && c[k] <= c0[k]);
});

test('sitne kocke: četvrtine polja, slaganje po pola metra, ne idu preko bloka', () => {
  const st = L.novoStanje();
  st.res = { slamnati: 99, grancica: 99, daska: 99 };
  const ctx = { level: 3 };
  const c = 40;
  // prva kocka u četvrtini 1 stoji na tlu, sljedeća na njoj
  let m = L.prvoMiniMjesto(st.dijelovi, 'kocka', c, 1);
  assert.deepEqual(m, { l: 0, s: 1 });
  st.dijelovi.push({ id: 'kocka', c, l: 0, r: 0, m: 'slama', s: m.s });
  m = L.prvoMiniMjesto(st.dijelovi, 'kocka', c, 1);
  assert.deepEqual(m, { l: 0, s: 1 + 4 * 2 });
  st.dijelovi.push({ id: 'kocka', c, l: 0, r: 0, m: 'slama', s: m.s });
  // treća ide na sljedeći kat
  m = L.prvoMiniMjesto(st.dijelovi, 'kocka', c, 1);
  assert.deepEqual(m, { l: 1, s: 1 });
  // ploča od pola metra u drugoj četvrtini
  assert.equal(L.mozePostaviti(st, { id: 'ploca', c, l: 0, r: 0, m: 'slama', s: 2 }, ctx), null);
  // ista visina je zauzeta, kocka ne smije viriti iz kata
  assert.match(L.mozePostaviti(st, { id: 'kocka', c, l: 0, r: 0, m: 'slama', s: 1 + 4 }, ctx), /zauzeto/);
  assert.match(L.mozePostaviti(st, { id: 'kocka', c, l: 0, r: 0, m: 'slama', s: 3 * 4 }, ctx), /ne stane/);
  // blok i predmeti ne idu preko sitnih kocki, a kocke ne u blok
  assert.match(L.mozePostaviti(st, { id: 'blok', c, l: 0, r: 0, m: 'slama' }, ctx), /zauzeto/);
  st.dijelovi.push({ id: 'blok', c: 41, l: 0, r: 0, m: 'slama' });
  assert.match(L.mozePostaviti(st, { id: 'kocka', c: 41, l: 0, r: 0, m: 'slama', s: 0 }, ctx), /zauzeto/);
  assert.deepEqual(L.prvoMiniMjesto(st.dijelovi, 'kocka', 41, 0), { l: 1, s: 0 });
  // kocka je jeftinija od bloka, a mreža je prenosi s visinom
  const kb = P.cijenaDijela('blok', 'drvo');
  const kk = P.cijenaDijela('kocka', 'drvo');
  for (const k of Object.keys(kk)) assert.ok(kk[k] < kb[k]);
  const r = L.rasklopi(L.sazmi(st));
  assert.deepEqual(r.dijelovi.filter((d) => d.id === 'kocka').map((d) => d.s), [1, 9]);
  // stari save bez s za kocku se odbaci
  assert.equal(L.valjanDio({ id: 'kocka', c: 1, l: 0, r: 0, m: 'slama' }), false);
});

test('veće parcele i visoke kuće: 16 × 16 polja, 16 katova, host pušta psa gore', () => {
  assert.equal(T.PARCELA.size, 32);
  assert.equal(L.STRANA, 16);
  assert.equal(P.MAX_KAT, 16);
  const st = L.novoStanje();
  for (let l = 0; l < 15; l++) st.dijelovi.push({ id: 'blok', c: 0, l, r: 0, m: 'slama' });
  assert.equal(L.prviSlobodniKat(st.dijelovi, 'blok', 0, 0), 15);
  // puna parcela stane u spremanje i mrežu
  const pun = L.novoStanje();
  for (let i = 0; i < P.GRANICA_DIJELOVA; i++) pun.dijelovi.push({ id: 'kocka', c: i % 256, l: (i >> 8) % 16, r: 0, m: 'cigla', s: i % 16 > 11 ? 3 : i % 12 });
  assert.ok(JSON.stringify(L.sazmi(pun)).length < 40000, 'mreža');
  assert.ok(JSON.stringify(pun).length < 120000, 'spremanje');
});

test('lopata i voda: rupa, brdo, granice i kanta', () => {
  const st = L.novoStanje();
  const c = 5 * L.STRANA + 5;
  assert.equal(L.mozeLopatom(st, c, -1), null);
  L.lopata(st, c, -1);
  assert.equal(st.res.zemlja, 1);
  assert.match(L.mozeVodu(st, c), /Kanta je prazna/);
  st.kanta = true;
  assert.match(L.mozeVodu(st, c), /iskopaj/);
  L.lopata(st, c, -1);
  assert.equal(L.mozeVodu(st, c), null);
  st.voda.push(c);
  assert.match(L.mozeLopatom(st, c, -1), /voda/);
  // brdo traži zemlju
  const st2 = L.novoStanje();
  assert.match(L.mozeLopatom(st2, 0, 1), /zemlje/);
  st2.res.zemlja = 99;
  for (let i = 0; i < L.TEREN_MAX; i++) L.lopata(st2, 0, 1);
  assert.match(L.mozeLopatom(st2, 0, 1), /odronilo/);
  // ne kopa se uz gradnju
  const st3 = L.novoStanje();
  st3.dijelovi.push({ id: 'pod', c: 30, l: 0, r: 0, m: 'drvo' });
  assert.match(L.mozeLopatom(st3, 31, -1), /stoji/);
});

test('mreža i spremanje: sažeta gradnja se vrati ista, a loši podaci se odbace', () => {
  const st = L.novoStanje();
  st.dijelovi.push({ id: 'zid', c: 3, l: 1, r: 2, m: 'kamen' }, { id: 'gredica', c: 40, l: 0, r: 0 });
  st.teren = { 7: -2, 20: 3 };
  st.voda = [9];
  const r = L.rasklopi(L.sazmi(st, { '40:0': 6 }));
  assert.deepEqual(r.dijelovi.map((d) => [d.id, d.c, d.l, d.r, d.m || null]), [['zid', 3, 1, 2, 'kamen'], ['gredica', 40, 0, 0, null]]);
  assert.deepEqual(r.teren, { 7: -2, 20: 3 });
  assert.deepEqual(r.voda, [9]);
  assert.equal(r.faze['40:0'], 6);
  const los = L.rasklopi({ d: [[999, 1, 1, 1, 0], [0, -5, 0, 0, 0], 'x'], t: [[9999, 1], [1, 99]], w: [-1, 500, 'a'] });
  assert.equal(los.dijelovi.length, 0);
  assert.deepEqual(los.teren, {});
  assert.deepEqual(los.voda, []);
  // stari save bez Divljine i pokvaren save
  assert.deepEqual(L.popraviStanje(undefined), L.novoStanje());
  const p = L.popraviStanje({ res: { daska: '7', nepostoji: 3, kamen: -2 }, sapice: 'kristal', plot: 'x', dijelovi: [{ id: 'zid', c: 1, l: 0, r: 0, m: 'slama' }, { id: 'raketa' }] });
  assert.deepEqual(p.res, { daska: 7 });
  assert.equal(p.sapice, 'bose');
  assert.equal(p.plot, null);
  assert.equal(p.dijelovi.length, 1);
});

test('svijet: parcele su na suhom, odvojene, ne stoje na mjestima ni izvorima', () => {
  const P2 = T.PARCELE;
  assert.equal(P2.length, 48);
  const half = T.PARCELA.size / 2;
  for (const p of P2) {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const x = p.x + dx * half;
      const z = p.z + dz * half;
      assert.ok(Math.abs(x) < 790 && Math.abs(z) < 790, `parcela ${p.id} izlazi iz svijeta`);
      assert.ok(!W.isWater(x, z), `parcela ${p.id} je u vodi (${x}, ${z})`);
    }
    for (const q of P2) if (q !== p) assert.ok(Math.abs(p.x - q.x) >= T.PARCELA.size + 2 || Math.abs(p.z - q.z) >= T.PARCELA.size + 2, `parcele ${p.id} i ${q.id} se dodiruju`);
    for (const [ime, m] of Object.entries(T.MJESTA)) {
      if (m.x == null) continue;
      assert.ok(Math.abs(m.x - p.x) > half + 4 || Math.abs(m.z - p.z) > half + 4, `parcela ${p.id} je na mjestu ${ime}`);
    }
  }
  for (const s of W.izvori) {
    if (!s) continue;
    assert.equal(T.parcelaAt(s.x, s.z), null, `izvor ${s.i} (${s.tip}) je na parceli`);
    assert.ok(!W.isWater(s.x, s.z), `izvor ${s.i} (${s.tip}) je u vodi`);
  }
  // sitnice nisu u vodi i iste su za sve igrače
  const a = T.sitnice(42);
  assert.deepEqual(a, T.sitnice(42));
  for (const it of a) assert.ok(!W.isWater(it.x, it.z), `sitnica ${it.key} je u vodi`);
});

test('dan i noć: isti za sve, noć traje 4 od 16 minuta', () => {
  const D = T.DAN;
  assert.equal(D.dan + D.sumrak + D.noc, D.krug);
  let noc = 0;
  for (let s = 0; s < D.krug; s += 1) if (T.doba(s * 1000).faza === 'noc') noc++;
  assert.ok(Math.abs(noc - D.noc) <= 2, `noć traje ${noc} s`);
  assert.equal(T.doba(123456789).faza, T.doba(123456789).faza);
  for (const [n, lvl] of [[0, 1], [10, 3], [80, 6], [200, 9], [400, 20]]) {
    const v = P.valSjena(n, lvl);
    assert.ok(Array.isArray(v) && v.length > 0, `noć ${n} nema sjena`);
  }
});

test('Divljina je u svim popisima regija i otvorena od prve razine', () => {
  assert.ok(REGIONS.includes('divljina'));
  assert.ok(REGION_INFO.divljina);
  assert.ok(FAST_TRAVEL.some((f) => f.region === 'divljina'));
  for (const f of FAST_TRAVEL.filter((x) => x.region === 'divljina')) assert.ok(!W.isWater(f.x, f.z), `${f.id} je u vodi`);
  const tin = NPC_BY_ID.dv_tin_brod;
  assert.ok(tin && (tin.region || 'brod') === 'brod' && tin.travel === 'divljina');
  // osim priče za iskusne pse („Zvijezde Velikog Psa”), koja u Divljini samo počinje, i dubokih tamnica (dungeoni.js)
  for (const q of ALL_QUESTS.filter((x) => x.region === 'divljina' && !x.zv && !x.id.startsWith('dub_'))) assert.ok(!q.require?.level || q.require.level <= 1, `${q.id} traži razinu`);
  // sve što questovi Divljine traže može se sagraditi i izraditi na prvoj razini
  for (const id of ['kamen_doma', 'panj', 'kucica', 'baklja', 'sanduk', 'gredica', 'kokosinjac']) assert.equal(P.DIJELOVI[id].level, 1, `${id} traži razinu`);
  for (const id of ['sap_pruce', 'uze', 'slamnati', 'daska_b']) assert.equal(L.receptPoId(id).level, 1, `${id} traži razinu`);
});

test('questovi Divljine: likovi postoje, svaki korak kaže što i kamo, postignuća postoje', () => {
  const qs = ALL_QUESTS.filter((q) => q.id.startsWith('dv_'));
  assert.ok(qs.length >= 4);
  for (const q of qs) {
    assert.ok(NPC_BY_ID[q.giver], `${q.id}: nema lika ${q.giver}`);
    for (const s of q.steps) {
      assert.ok(s.how && s.how.length > 20, `${q.id}: korak „${s.text}” nema uputu`);
      if (s.type === 'talk') assert.ok(NPC_BY_ID[s.npc], `${q.id}: nema lika ${s.npc}`);
    }
    assert.ok(q.reward, `${q.id}: nema nagrade`);
  }
  const ach = new Set(ACHIEVEMENTS.map((a) => a.id));
  for (const a of S.DV_ACHIEVEMENTS) assert.ok(ach.has(a.id));
  const sve = JSON.stringify([qs, S.DV_NPCS, S.DV_ZONES, P.RESURSI, P.DIJELOVI, P.VJESTINE]);
  assert.ok(!/[\u0400-\u04FF]/.test(sve), 'ćirilica u tekstu');
});

test('gradnja: traka s dijelovima (kao u Minecraftu) i besplatno uzimanje parcele', () => {
  const t = L.popraviTraku([{ d: 'kocka', m: 'drvo' }, { d: 'kocka' }, { d: 'nema' }, null, { d: 'baklja', m: 'drvo' }]);
  assert.equal(t.length, L.TRAKA_MJESTA);
  assert.deepEqual(t[0], { d: 'kocka', m: 'drvo' });
  assert.deepEqual(t[1], { d: 'baklja' }, 'baklja nema materijal');
  assert.equal(new Set(t.map((x) => x.d)).size, t.length, 'nema duplih');
  for (const d of L.TRAKA_POCETNA) assert.ok(P.DIJELOVI[d], d);
  const st = L.popraviStanje({ res: { slamnati: 5 } });
  assert.equal(st.traka.length, L.TRAKA_MJESTA);
  assert.equal(L.kolikoDijelova(st, 'kamen_doma'), null, 'kamen doma je besplatan');
  const c = L.cijenaZa(st, 'zid', 'slama');
  const n = L.kolikoDijelova(st, 'zid', 'slama');
  assert.ok(Object.entries(c).every(([k, v]) => (st.res[k] || 0) >= v * n));
});

test('gradnja: svi dijelovi imaju model, novi krovovi i stepenice, otključavanje po razini, vještini i nacrtu', async () => {
  const Mo = await js('gradnja-modeli.js');
  for (const [id, D] of Object.entries(P.DIJELOVI)) {
    if (D.teren || D.voda) continue;
    const m = Mo.dioModel({ id, c: 0, l: 0, r: 1, m: D.mat ? 'drvo' : undefined, s: 0 }, { x: 0, z: 0, y: 0 });
    let mesheva = 0;
    m.group.traverse((o) => { if (o.isMesh) mesheva++; });
    assert.ok(mesheva > 0, `${id} nema model`);
    assert.ok(m.cols.length > 0 || D.rupa || D.zidni || D.tepih || id === 'u_baloni', `${id} nema sudar`);
  }
  for (const id of ['krov_strmi', 'krov_vanjski', 'krov_unutarnji', 'krov_sljeme', 'krov_ravni', 'krov_piramida']) assert.equal(P.DIJELOVI[id].grupa, 'krovovi', id);
  for (const id of ['stepenice', 'stepenice_pola', 'rampa', 'stepenice_zavojite']) assert.ok(P.DIJELOVI[id].stube, id);
  // zid, pola zida, zabat i luk su na rubu polja i ne mogu dva na isti rub
  for (const id of ['pola_zida', 'zabat', 'luk']) assert.deepEqual(L.mjesta(id, 2), ['e2'], id);
  const st = L.popraviStanje({});
  assert.match(L.zakljucanDio(st, 'luk', 20), /Arhitekt/);
  assert.match(L.zakljucanDio(st, 'krov_piramida', 20), /Kula/);
  assert.match(L.zakljucanDio(st, 'krov_sljeme', 1), /razini psa 4/);
  st.vj.arhitekt = 1;
  st.nacrti.kula = true;
  assert.equal(L.zakljucanDio(st, 'luk', 20), '');
  assert.equal(L.zakljucanDio(st, 'stepenice_zavojite', 20), '');
  assert.ok(P.NACRTI.kula && P.VJESTINE.some((v) => v.id === 'arhitekt'));
  // nije preteško: osnovni krov, pola zida i niske stepenice su odmah, a sve je do razine 8
  for (const id of ['krov', 'pola_zida', 'stepenice_pola']) assert.equal(P.DIJELOVI[id].level, 1, id);
  for (const D of Object.values(P.DIJELOVI)) assert.ok(D.level <= 15);
  // krov se ne gradi ispod drugog krova u istom polju
  const s2 = L.popraviStanje({});
  s2.dijelovi.push({ id: 'krov_sljeme', c: 40, l: 1, r: 0, m: 'drvo' });
  assert.equal(L.prviSlobodniKat(s2.dijelovi, 'pod', 40, 0), 2);
  assert.equal(L.prviSlobodniKat([], 'pod', 40, 0, 3), 3, 'od kata na koji se cilja');
});

test('gradnja: novi pas (bez napretka u Divljini) odmah ima traku', () => {
  for (const s of [undefined, null, {}, 'x']) assert.equal(L.popraviStanje(s).traka.length, L.TRAKA_MJESTA);
});
