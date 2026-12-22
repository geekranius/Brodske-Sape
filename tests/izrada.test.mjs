// Izrada i sakupljanje u Divljini: usputna izrada međumaterijala, trošenje iz sanduka, popravak
// šapica, potraga za sirovinama, zlatni zamah i raspored sitnica po komadima svijeta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const P = await js('gradnja-podaci.js');
const L = await js('gradnja-logika.js');
const I = await js('izrada.js');
const T = await js('divljina-teren.js');
const S = await js('sakupljanje.js');
const sve = { level: 30, stanice: new Set(['torba', 'panj', 'pec', 'klupa']) };
const samoTorba = { level: 30, stanice: new Set(['torba']) };
const nikad = () => 0.999;

function sKutijom(res, box) {
  const st = L.novoStanje();
  st.res = { ...res };
  st.dijelovi.push({ id: 'sanduk', c: 5, l: 0, r: 0 });
  st.spremista['5:0'] = { ...box };
  return st;
}

test('plan: međumaterijali se naprave usput, a zbroj sirovina je točan', () => {
  const st = L.novoStanje();
  st.res = { breza: 2, travka: 3 };
  const vrata = P.cijenaDijela('vrata', 'drvo'); // daske + uže
  const p = I.planiraj(st, I.zaliha(st), vrata, sve);
  assert.ok(p.ok, JSON.stringify(p));
  assert.deepEqual(p.koraci.map((k) => k.r.id).sort(), ['daska_b', 'uze']);
  I.izvediPlan(st, p, [], nikad);
  I.potrosi(st, vrata);
  assert.deepEqual(st.res, { breza: 1 });
  // bez radnog mjesta plan kaže što treba, a ne da fale sirovine
  st.res = { breza: 2, travka: 3 };
  const bez = I.planiraj(st, st.res, vrata, samoTorba);
  assert.equal(bez.ok, false);
  assert.deepEqual(bez.stanice, ['panj']);
  assert.deepEqual(bez.fali, {});
  // ono što fali su sirovine, a ne daske
  const fali = I.planiraj(st, {}, vrata, sve).fali;
  assert.deepEqual(fali, { breza: 1, travka: 3 });
});

test('plan: zaključan recept se ne koristi, a višak ostaje', () => {
  const st = L.novoStanje();
  assert.deepEqual(I.planiraj(st, { glina: 9, grancica: 9 }, { cigla: 1 }, { ...sve, level: 1 }).fali, { cigla: 1 });
  st.res = { breza: 1 };
  const p = I.planiraj(st, st.res, { daska: 1 }, sve);
  I.izvediPlan(st, p, [], nikad);
  I.potrosi(st, { daska: 1 });
  assert.deepEqual(st.res, { daska: 1 });
});

test('plan nikad ne potroši više nego što ima (nasumične zalihe, svi dijelovi i recepti)', () => {
  const r = T.rng(5);
  for (let k = 0; k < 400; k++) {
    const st = sKutijom({}, {});
    st.nacrti = { kandze: true, kristal: true, kula: true };
    for (const id of P.RES_IDS) {
      if (r() < 0.6) st.res[id] = 1 + Math.floor(r() * 9);
      if (r() < 0.3) st.spremista['5:0'][id] = 1 + Math.floor(r() * 9);
    }
    const kutije = I.kutijeParcele(st);
    const id = P.DIO_IDS[Math.floor(r() * P.DIO_IDS.length)];
    const m = P.MAT_IDS[Math.floor(r() * P.MAT_IDS.length)];
    const cijena = L.cijenaZa(st, id, m) || {};
    const prije = I.zaliha(st, kutije);
    const plan = I.planiraj(st, prije, cijena, sve);
    if (!plan.ok) {
      assert.ok(Object.keys(plan.fali).length, `${id}: plan nije uspio, a ništa ne fali`);
      continue;
    }
    const { izradeno } = I.izvediPlan(st, plan, kutije, nikad);
    const potrosnja = {};
    for (const x of plan.koraci) for (const [i, v] of Object.entries(x.r.iz)) potrosnja[i] = (potrosnja[i] || 0) + v * x.n;
    I.potrosi(st, cijena, kutije);
    const poslije = I.zaliha(st, kutije);
    for (const i of P.RES_IDS) {
      const ocekivano = (prije[i] || 0) + (izradeno[i] || 0) - (potrosnja[i] || 0) - (cijena[i] || 0);
      assert.ok(ocekivano >= 0, `${id}: ${i} ode u minus`);
      assert.equal(poslije[i] || 0, ocekivano, `${id}: ${i}`);
    }
  }
});

test('sanduci: troši se prvo torba, pa sanduk; spremanje poštuje veličinu', () => {
  const st = sKutijom({ daska: 1 }, { daska: 5 });
  const k = I.kutijeParcele(st);
  assert.equal(I.zaliha(st, k).daska, 6);
  I.potrosi(st, { daska: 4 }, k);
  assert.equal(st.res.daska, undefined);
  assert.equal(st.spremista['5:0'].daska, 2);
  st.res = { kamen: 500, travka: 3 };
  const n = I.spremiUSanduke(st, k);
  assert.equal(n, 198);
  assert.equal(L.ukupno(st.spremista['5:0']), 200);
  assert.equal(L.ukupno(st.res), 305);
  // srušen sanduk se ne broji
  st.dijelovi = [];
  assert.equal(I.kutijeParcele(st).length, 0);
});

test('recept: stanje, izrada više komada i broj koliko puta može', () => {
  const st = L.novoStanje();
  st.res = { breza: 7 };
  const r = L.receptPoId('daska_b');
  assert.equal(I.stanjeRecepta(st, r, samoTorba).stanje, 'mjesto');
  assert.equal(I.stanjeRecepta(st, r, sve).stanje, 'moze');
  assert.equal(I.kolikoPuta(st, st.res, r.iz, sve), 7);
  assert.equal(I.kolikoPuta(st, { breza: 5000 }, r.iz, sve), 99);
  assert.equal(I.kolikoPuta(st, {}, r.iz, sve), 0);
  I.izradiRecept(st, r, sve, [], nikad);
  assert.deepEqual(st.res, { breza: 6, daska: 2 });
  assert.equal(I.stanjeRecepta(L.novoStanje(), L.receptPoId('sap_kandze'), sve).stanje, 'zakljucano');
  assert.equal(I.izradiRecept(L.novoStanje(), r, sve), null);
});

test('šapice: popravak je jeftiniji od novih i vraća punu trajnost, prijedlog nudi bolje šapice', () => {
  const st = L.novoStanje();
  const r = L.receptPoId('sap_pruce');
  assert.equal(I.prijedlogIzrade(st, samoTorba), null);
  st.res = { grancica: 6, travka: 4 };
  assert.equal(I.prijedlogIzrade(st, samoTorba).r.id, 'sap_pruce');
  assert.ok(I.izradiRecept(st, r, samoTorba).sapice);
  assert.equal(I.stanjeRecepta(st, r, samoTorba).stanje, 'ima');
  st.sapiceTr.pruce = 80;
  assert.deepEqual(I.cijenaRecepta(st, r), { grancica: 3, travka: 2 });
  st.res = { grancica: 3, travka: 2 };
  assert.equal(I.prijedlogIzrade(st, samoTorba), null, 'na pola istrošene još ne nudi');
  assert.equal(I.izradiRecept(st, r, samoTorba).popravak, true);
  assert.equal(st.sapiceTr.pruce, 160);
  assert.deepEqual(st.res, {});
  // slabije šapice se ne nude kad pas ima bolje
  st.imaSapice = { bose: true, koza: true };
  st.res = { grancica: 60, travka: 40 };
  assert.equal(I.prijedlogIzrade(st, samoTorba), null);
});

test('potraga: za svaku sirovinu zna se kamo ići', () => {
  const pod = new Set(Object.values(T.SITNICE_PO_PREDJELU).flat());
  for (const id of P.RES_IDS) {
    const izradivo = P.RECEPTI.some((r) => r.daje?.[id]);
    assert.ok(izradivo || pod.has(id) || I.izvoriZa(id).length || I.kodStipe(id) || P.RESURSI[id].g, id);
  }
  assert.equal(I.izvoriZa('breza')[0].tip, 'breza');
});

test('zlatni zamah: dio kruga je zlatan, bonus raste i ima vrh', () => {
  const { krug, od, do: kraj } = I.ZAMAH;
  assert.equal(I.uZlatnom(krug * (od + kraj) / 2), true);
  assert.equal(I.uZlatnom(krug * 3 + krug * (od + kraj) / 2), true);
  assert.equal(I.uZlatnom(0), false);
  assert.equal(I.bonusZamaha(0), 0);
  assert.equal(I.bonusZamaha(99), I.ZAMAH.max);
  const st = L.novoStanje();
  const bez = L.dobitIzvora('hrast', 'koza', st, () => 0.5);
  const s = L.dobitIzvora('hrast', 'koza', st, () => 0.5, I.ZAMAH.max);
  assert.ok(s.hrast > bez.hrast);
});

test('sitnice: komadi daju isto kao cijeli svijet, dovoljno ih je na početku i svaka vrsta ima model', () => {
  const W = worlds.divljina;
  const a = T.sitnice(42);
  assert.equal(new Set(a.map((i) => i.key)).size, a.length);
  for (const it of a) {
    assert.equal(T.parcelaAt(it.x, it.z), null, `${it.key} je na parceli`);
    assert.ok(!W.isWater(it.x, it.z));
    assert.ok(S.SITNICA_MODELI[it.id], `${it.id} nema model`);
  }
  // oko prvog zadatka uvijek ima dovoljno za šapice od pruća
  for (let slot = 100; slot < 140; slot++) {
    const n = {};
    for (let k = 0; k < T.SITNICE_SLOTOVA; k++) {
      for (const it of T.sitnice(slot - k)) if (Math.hypot(it.x - 6, it.z - 22) < 60) n[it.id] = (n[it.id] || 0) + it.n;
    }
    assert.ok(n.grancica >= 6 && n.travka >= 4, `slot ${slot}: ${JSON.stringify(n)}`);
  }
  for (const [id, f] of Object.entries(S.SITNICA_MODELI)) {
    const g = f();
    assert.ok(g.attributes.position.count > 30, id);
    assert.equal(g.attributes.color.count, g.attributes.position.count, id);
    assert.ok(g.attributes.position.array.every(Number.isFinite), id);
  }
});
