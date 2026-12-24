// Oprema s razinama i rijetkostima: zapis predmeta, pravila, plijen, provjera za slanje.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { ITEMS, RARITY, LEVELS, ALL_QUESTS } from '../public/js/content.js';
import {
  RIJETKOSTI, RIJ_REDOM, OSNOVE, UTORI, DODACI, POSEBNE, KOMPLETI, IZVORI, JAMSTVO, ID_DULJINA, jeNaden,
  izId, rastaviId, slozi, noviPredmet, sanse, prekuj, podigniRazinu, kompletiNaPsu, izgledOpreme, citajIzgled, redRijetkosti,
} from '../public/js/oprema-podaci.js';
import {
  popraviOpremu, smijeNositi, snagaPredmeta, cistiPredmet, jeVezan, noviBroj, baciPlijen, opremaFx, zaCiscenje, razinaPredmeta, jeZasluzen, ucinakRazine, oslabi, cijenaRazineKataloga, jaceIzTorbe,
} from '../public/js/oprema-logika.js';
import { socketCount, itemValue, sellPrice, salvageYield, validGift } from '../public/js/zanat.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pas = (razina, questova = 0, oprema = {}) => ({
  xp: LEVELS[razina - 1].xp, quests: Object.fromEntries(ALL_QUESTS.slice(0, questova).map((q) => [q.id, { status: 'done' }])),
  equipped: {}, itemMods: {}, inventory: { equipment: [] }, oprema: popraviOpremu(oprema),
});

test('svaki utor i svaka razina imaju osnovu, dodatke i posebnu moć', () => {
  for (const u of UTORI) {
    assert.ok(Object.values(OSNOVE).some((o) => o.slot === u && o.od === 1 && !o.komplet), u);
    assert.ok(Object.values(DODACI).filter((d) => !d.u || d.u.includes(u)).length >= 9, u);
    assert.ok(Object.values(POSEBNE).filter((p) => p.u.includes(u)).length >= 2, u);
    for (const k of Object.keys(KOMPLETI)) assert.equal(Object.values(OSNOVE).filter((o) => o.slot === u && o.komplet === k).length, 1, `${k} ${u}`);
  }
  for (const r of RIJ_REDOM) assert.ok(RARITY[r].name && /^#/.test(RARITY[r].color));
});

test('nasumični predmet: id se čita natrag u isto, broj dodataka odgovara rijetkosti', () => {
  const r = rng(7);
  for (let i = 0; i < 4000; i++) {
    const rarity = RIJ_REDOM[i % 8];
    const id = noviPredmet({ razina: 1 + Math.floor(r() * 50), rarity, rng: r });
    assert.ok(id.length <= ID_DULJINA, id);
    const x = rastaviId(id);
    assert.ok(x, id);
    assert.equal(slozi(x), id);
    const it = ITEMS[id];
    assert.equal(it.rarity, rarity);
    assert.equal(it.dodaci.length, RIJETKOSTI[rarity].dodataka);
    assert.equal(!!it.moc, !!RIJETKOSTI[rarity].moc);
    assert.ok(it.dodaci.filter((d) => DODACI[d.s].a).length <= 2);
    assert.ok(validGift('item', id));
    assert.ok(snagaPredmeta(id) > 0 && itemValue(id) > 0 && sellPrice('item', id) >= 1);
    salvageYield('item', id, {}, r);
    if (it.komplet) assert.ok(redRijetkosti(rarity) >= 4);
  }
});

test('katalog i nađeni predmeti žive zajedno, a Object.keys daje samo katalog', () => {
  assert.ok(Object.keys(ITEMS).every((id) => !id.includes(':')));
  assert.equal(ITEMS['hat_cap:e10'], undefined);
  assert.equal(ITEMS.nema, undefined);
  assert.equal(ITEMS.hat_cap.slot, 'hat');
});

test('spremljeni zapis se ne smije promijeniti: poznati id daje poznati predmet', () => {
  const it = izId('hat_sum:e24kzs0ez:k3f9x2');
  assert.equal(it.slot, 'hat');
  assert.equal(it.lvl, 24);
  assert.deepEqual(it.dodaci.map((d) => d.s), ['k', 's', 'e']);
  assert.ok(it.stats.see > 1.1 && it.stats.herd > 1.07 && it.stats.xp > 1.04);
  assert.equal(it.attrs.pamet, 1);
});

test('snaga raste s rijetkošću i razinom', () => {
  const prosjek = (rarity, razina) => {
    const r = rng(11);
    let s = 0;
    for (let i = 0; i < 300; i++) s += snagaPredmeta(noviPredmet({ razina, rarity, rng: r }));
    return s / 300;
  };
  let prije = 0;
  for (const r of RIJ_REDOM) {
    const s = prosjek(r, 50);
    assert.ok(s > prije, `${r}: ${s.toFixed(1)} nije više od ${prije.toFixed(1)}`);
    prije = s;
  }
  assert.ok(prosjek('rare', 40) > prosjek('rare', 10));
});

test('ni najbolja oprema ne smije slomiti kretanje', () => {
  const r = rng(3);
  for (const k of ['speed', 'jump']) {
    let naj = 0;
    const uk = {};
    for (let i = 0; i < 30000; i++) {
      const id = noviPredmet({ razina: 50, rarity: 'ancient', rng: r });
      const it = ITEMS[id];
      let v = (it.stats[k] || 1) - 1;
      for (const fx of it.fx || []) v += fx[k] || 0;
      uk[it.slot] = Math.max(uk[it.slot] || 0, v);
    }
    naj = Object.values(uk).reduce((a, b) => a + b, 0);
    assert.ok(naj < 0.45, `${k}: ${naj.toFixed(2)}`);
  }
});

test('nošenje ovisi o razini i riješenim questovima; zasluženo i staro nosi se odmah', () => {
  const id = noviPredmet({ razina: 20, rarity: 'legendary', rng: rng(1) });
  assert.equal(smijeNositi(id, pas(19, 20)).ok, false);
  assert.equal(smijeNositi(id, pas(20, 3)).ok, false);
  assert.equal(smijeNositi(id, pas(20, 10)).ok, true);
  assert.equal(smijeNositi('collar_majstor', pas(3)).ok, false);
  assert.equal(smijeNositi('collar_majstor', pas(3, 0, { slobodno: ['collar_majstor'] })).ok, true);
  const star = popraviOpremu(undefined, ['charm_star', 'hat_cap']);
  assert.deepEqual(star.slobodno, ['charm_star', 'hat_cap']);
  assert.ok(jeZasluzen('collar_copor') && !jeZasluzen('hat_cap') && !jeZasluzen('collar_majstor'));
  for (const i of Object.keys(ITEMS)) assert.ok(razinaPredmeta(i) >= 1 && razinaPredmeta(i) <= 50);
});

test('provjera za slanje: pravi predmet prolazi, izmišljen i prejak ne', () => {
  const id = noviPredmet({ razina: 50, rarity: 'epic', slot: 'hat', rng: rng(4) });
  assert.deepEqual(cistiPredmet({ id, m: { s: ['g:rubin_2', 'r:M'], u: 3, a: 'vjetra' } }), { id, m: { u: 3, a: 'vjetra', s: ['g:rubin_2', 'r:M'] } });
  assert.deepEqual(cistiPredmet({ id: 'hat_cap' }), { id: 'hat_cap', m: {} });
  const lose = [
    null, 5, {}, { id: 'constructor' }, { id: '__proto__' }, { id: 'toString' }, { id: 7 },
    { id: 'hat_nema:e24kzs0ez:k3f9x2' },
    { id: 'hat_sum:e99kzs0ez:k3f9x2' }, // razina 99
    { id: 'hat_sum:e24kzs0:k3f9x2' }, // premalo dodataka
    { id: 'hat_sum:c24kz:k3f9x2' }, // obično nema dodatke
    { id: 'hat_sum:e24kzkzez:k3f9x2' }, // isti dodatak dvaput
    { id: 'hat_sum:e24nzs0ez:k3f9x2' }, // torba ne ide na kapu
    { id: 'hat_sum:e24kzs0F0:k3f9x2' }, // epsko nema moć
    { id: 'vuk_hat:r24kzs0:k3f9x2' }, // komplet je barem epski
    { id: 'hat_sum:d24kzszezlzF0:k3f9x2' }, // pradavno je od 45.
    { id: 'hat_sum:d50k1szezlzF0:k3f9x2' }, // pradavno ima savršene dodatke
    { id, m: { u: 99 } }, { id, m: { u: 1.5 } }, { id, m: { x: 9 } }, { id, m: { a: 'constructor' } }, { id, m: [] },
    { id, m: { s: ['g:rubin_9'] } }, { id, m: { s: ['r:toString'] } }, { id, m: { s: Array(9).fill('r:A') } },
  ];
  for (const x of lose) assert.equal(cistiPredmet(x), null, JSON.stringify(x));
  assert.equal(jeVezan({ id, v: 1 }), true);
  assert.equal(jeVezan(id), false);
  assert.notEqual(noviBroj(id), id);
  assert.equal(noviBroj(id).slice(0, -6), id.slice(0, -6));
});

test('plijen: jamstvo za rijetko i legendarno, bez jakog na maloj razini', () => {
  const o = popraviOpremu();
  const r = rng(99);
  let bezR = 0;
  let bezL = 0;
  for (let i = 0; i < 3000; i++) {
    const id = baciPlijen(o, 'skrinja', { razina: 50, dan: 'x', rng: r });
    const red = redRijetkosti(ITEMS[id].rarity);
    bezR = red >= 3 ? 0 : bezR + 1;
    bezL = red >= 5 ? 0 : bezL + 1;
    assert.ok(bezR < JAMSTVO.rare && bezL < JAMSTVO.legendary);
  }
  assert.ok(o.n.ancient > 0 && o.n.mythic > o.n.ancient);
  for (let i = 0; i < 500; i++) {
    const id = baciPlijen(popraviOpremu(), 'tamnica', { razina: 4, rng: r });
    assert.ok(redRijetkosti(ITEMS[id].rarity) <= 3 && ITEMS[id].lvl <= 6);
  }
});

test('šanse se zbrajaju u 1, a sreća ih pomiče prema boljem', () => {
  for (const k of Object.keys(IZVORI)) for (const raz of [1, 12, 50]) {
    const s = sanse(k, raz);
    assert.ok(Math.abs(Object.values(s).reduce((a, b) => a + b, 0) - 1) < 1e-9);
  }
  assert.ok(sanse('kopanje', 50, 1).legendary > sanse('kopanje', 50, 0).legendary);
});

test('dnevna granica: nakon puno kopanja plijen je rjeđi', () => {
  const o = popraviOpremu();
  const r = rng(5);
  let prvih = 0;
  let poslije = 0;
  for (let d = 0; d < 60; d++) for (let i = 0; i < 50; i++) {
    const ima = !!baciPlijen(o, 'kopanje', { razina: 20, dan: `d${d}`, rng: r });
    if (ima) i < 25 ? prvih++ : poslije++;
  }
  assert.ok(prvih > poslije * 2, `${prvih} : ${poslije}`);
});

test('kovačnica: prekivanje mijenja jedan dodatak, razina raste, ostalo ostaje', () => {
  const r = rng(21);
  for (let i = 0; i < 500; i++) {
    const id = noviPredmet({ razina: 20 + (i % 26), rarity: ['uncommon', 'rare', 'epic', 'legendary'][i % 4], rng: r });
    const a = rastaviId(id);
    const b = rastaviId(prekuj(id, 0, r));
    assert.ok(b && b.br === a.br && b.dodaci[0].s !== a.dodaci[0].s);
    assert.deepEqual(b.dodaci.slice(1), a.dodaci.slice(1));
    const c = podigniRazinu(id, 50);
    assert.ok(snagaPredmeta(c) >= snagaPredmeta(id));
    assert.equal(podigniRazinu(c, 50), null);
  }
});

test('kompleti: 2, 4 i 6 dijelova', () => {
  const eq = {};
  const r = rng(8);
  for (const o of Object.values(OSNOVE).filter((x) => x.komplet === 'vuk')) {
    eq[o.slot] = noviPredmet({ razina: 30, rarity: 'epic', osnova: o.id, rng: r });
    const k = kompletiNaPsu(eq)[0];
    assert.equal(k.fx.length, Math.floor(k.broj / 2));
  }
  assert.ok(opremaFx(eq).some((fx) => fx.attrs?.sve === 1));
});

test('izgled ide kratko kroz mrežu i ne otkriva brojke', () => {
  const r = rng(2);
  const eq = UTORI.map((slot) => `${slot}:${izgledOpreme(noviPredmet({ razina: 50, rarity: 'ancient', slot, rng: r }))}`).join(',');
  assert.ok(eq.length <= 160, String(eq.length));
  assert.equal(citajIzgled(izgledOpreme('hat_sum:e24kzs0ez:k3f9x2')).id, 'hat_sum');
  assert.equal(citajIzgled('hat_cap').sjaj, null);
  assert.equal(izgledOpreme('hat_cap'), 'hat_cap');
});

test('čišćenje ne dira opremu na psu, zaključano, ukrašeno ni katalog', () => {
  const r = rng(6);
  const x = Array.from({ length: 4 }, () => noviPredmet({ razina: 5, rarity: 'trash', rng: r }));
  const p = pas(5);
  p.inventory.equipment = [...x, 'hat_cap'];
  p.equipped = { [ITEMS[x[0]].slot]: x[0] };
  p.oprema.zak = [x[1]];
  p.itemMods = { [x[2]]: { u: 1 } };
  assert.deepEqual(zaCiscenje(p, 'common'), [x[3]]);
  assert.equal(socketCount(x[0], {}), 0);
});

test('primljeni isti kataloški predmet: ojačanje i ukrasi se ne gube', async () => {
  register('./pomoc/three-hook.mjs', import.meta.url);
  const { Oprema } = await import('../public/js/oprema.js');
  const p = pas(20);
  p.inventory = { equipment: ['hat_cap'], spare: {}, gems: {}, mats: {} };
  const put = [];
  const o = Object.create(Oprema.prototype);
  o.g = { progress: p, saveSoon() {}, zanat: { put: (k, id, n) => put.push([k, id, n]) } };
  o.primi({ id: 'hat_cap', m: { u: 2, s: ['g:rubin_1'] } });
  assert.deepEqual(p.itemMods.hat_cap, { u: 2, s: ['g:rubin_1'] });
  assert.equal(p.inventory.spare.hat_cap, 1);
  assert.equal(put.length, 0);
  o.primi({ id: 'hat_cap', m: { u: 1, s: ['r:M'] } });
  assert.equal(p.itemMods.hat_cap.u, 2);
  assert.deepEqual(put, [['rune', 'M', 1], ['mat', 'metal', 1]]);
});

test('starenje: do šest razina puna snaga, zatim slabi do 30 %, a sposobnosti i torba ostaju', () => {
  const id = 'boots_basic' in ITEMS ? 'boots_basic' : Object.keys(ITEMS).find((x) => !jeNaden(x) && razinaPredmeta(x) === 1);
  const l = razinaPredmeta(id);
  assert.equal(ucinakRazine(id, null, l + 6), 1);
  assert.ok(Math.abs(ucinakRazine(id, null, l + 16) - 0.7) < 1e-9);
  assert.equal(ucinakRazine(id, null, 50), 0.3);
  let prije = 1;
  for (let r = 1; r <= 50; r++) { const f = ucinakRazine(id, null, r); assert.ok(f <= prije && f >= 0.3); prije = f; }
  assert.equal(ucinakRazine(id, { r: 50 }, 50), 1, 'podignut u kovačnici opet vrijedi punu snagu');
  assert.deepEqual(oslabi({ speed: 0.1, bag: 2, flags: ['mud'], attrs: { snaga: 3 } }, 0.5), { speed: 0.05, bag: 2, flags: ['mud'], attrs: { snaga: 2 } });
  // nađeni predmet nosi razinu u svom id-ju, pa mu se ne može podmetnuti druga
  const n = noviPredmet({ razina: 10, rarity: 'epic' });
  assert.equal(ucinakRazine(n, { r: 50 }, 50), ucinakRazine(n, null, 50));
  assert.equal(cistiPredmet({ id: n, m: { r: 50 } }).m.r, undefined);
  assert.equal(cistiPredmet({ id, m: { r: 20 } }).m.r, 20);
  assert.equal(cistiPredmet({ id, m: { r: 51 } }), null);
});

test('starenje: stari nalaz slabiji je od novog iste rijetkosti, a jača rijetkost ne vrijedi zauvijek', () => {
  const st = (raz, rar) => {
    let n = 0;
    for (let i = 0; i < 40; i++) {
      const id = noviPredmet({ razina: raz, rarity: rar, slot: 'boots', rng: rng(i) });
      n += snagaPredmeta(id) * ucinakRazine(id, null, 50);
    }
    return n / 40;
  };
  assert.ok(st(10, 'legendary') < st(50, 'rare'), 'legendarno s 10. razine slabije je od rijetkog s 50.');
  assert.ok(st(45, 'legendary') > st(50, 'rare'));
});

test('starenje: podizanje u kovačnici plaća se više što je predmet stariji', () => {
  const a = cijenaRazineKataloga('hat_helmet', 1, 20);
  const b = cijenaRazineKataloga('hat_helmet', 1, 40);
  assert.ok(b.bones > a.bones && b.mats.metal >= a.mats.metal && a.bones > 0);
});

test('„Obuci najjače”: samo jače i dozvoljeno, a komplet i stvari s draguljem ostaju', () => {
  const kapa = (razina, rarity) => noviPredmet({ razina, rarity, slot: 'hat', rng: rng(razina) });
  const slaba = kapa(5, 'common');
  const jaka = kapa(20, 'epic');
  const previsoka = kapa(48, 'legendary');
  const p = { xp: LEVELS[24].xp, quests: {}, inventory: { equipment: [slaba, jaka, previsoka] }, equipped: { hat: slaba }, itemMods: {} };
  assert.deepEqual(jaceIzTorbe(p, 25), { hat: jaka });
  assert.deepEqual(jaceIzTorbe({ ...p, equipped: {} }, 25), { hat: jaka });
  assert.deepEqual(jaceIzTorbe({ ...p, equipped: { hat: jaka } }, 25), {});
  assert.deepEqual(jaceIzTorbe({ ...p, itemMods: { [slaba]: { g: ['rubin'] } } }, 25), {});
});
