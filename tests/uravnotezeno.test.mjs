// Nagrade koje se ponavljaju, vodič „Što sada?” i spajanje mreža (public/js/nagrade.js, vodic.js, spoji.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import './pomoc/svjetovi.mjs';

const { udioZaDanas, napomenaUdjela, rastSRazinom, PUNIH_NA_DAN, POSLIJE } = await import('../public/js/nagrade.js');
const { prijedlozi, NOVOSTI } = await import('../public/js/vodic.js');
const { ALL_QUESTS, NPC_BY_ID, SPORTS, REGION_INFO } = await import('../public/js/content.js');
const THREE = await import('three');
const { spojiCovjeka, spojiPoMaterijalu } = await import('../public/js/spoji.js');
const { createHuman } = await import('../public/js/likovi.js');

test('puna nagrada prvih nekoliko puta na dan, svaka igra broji za sebe, sutra ispočetka', () => {
  const p = {};
  for (let i = 0; i < PUNIH_NA_DAN; i++) assert.equal(udioZaDanas(p, 'golf', 'a'), 1);
  assert.equal(udioZaDanas(p, 'golf', 'a'), POSLIJE);
  assert.equal(udioZaDanas(p, 'sport_race', 'a'), 1);
  assert.equal(udioZaDanas(p, 'golf', 'b'), 1);
  assert.equal(napomenaUdjela(1), '');
  assert.match(napomenaUdjela(POSLIJE), /Sutra/);
});

test('dnevne nagrade rastu s razinom, a na početku su iste kao prije', () => {
  assert.equal(rastSRazinom(1), 1);
  assert.equal(rastSRazinom(26), 2);
  assert.ok(rastSRazinom(50) < 3 && rastSRazinom(99) === rastSRazinom(50));
});

test('ponovljeni sport poslije pune nagrade ne vrijedi više od questa', () => {
  const quest = ALL_QUESTS.reduce((a, q) => a + (q.reward.xp || 0), 0) / ALL_QUESTS.length;
  for (const s of Object.values(SPORTS)) assert.ok(s.reward.xp * POSLIJE < quest / 8, s.name);
});

const npc = (id) => NPC_BY_ID[id];
// ista pravila kao meetsRequire u ui.js, bez DOM-a: početnik smije samo questove bez uvjeta ili s razinom
const smije = (razina) => (q) => (npc(q.giver)?.region || 'brod') === 'brod' && (!q.require || (Object.keys(q.require).every((k) => k === 'level') && q.require.level <= razina));

test('vodič: novi pas dobije lagan quest u blizini, a novosti čekaju svoju razinu', () => {
  const l = prijedlozi(ALL_QUESTS, { quests: {} }, { razina: 1, smije: smije(1), npc });
  assert.ok(l.length > 0 && l.length <= 3);
  assert.ok(l[0].q.reward.xp <= 120 && l[0].ovdje);
  for (const x of l) assert.ok(!x.novost || x.novost.od <= 1, x.q.id);
});

test('vodič: na višoj razini ponudi novost, i nikad quest koji je već uzet', () => {
  const l = prijedlozi(ALL_QUESTS, { quests: {} }, { razina: 5, smije: smije(5), npc });
  assert.ok(l.some((x) => x.novost));
  const uzeto = Object.fromEntries(l.map((x) => [x.q.id, { status: 'active' }]));
  const m = prijedlozi(ALL_QUESTS, { quests: uzeto }, { razina: 5, smije: smije(5), npc });
  for (const x of m) assert.ok(!uzeto[x.q.id]);
  assert.equal(new Set(l.map((x) => x.q.id)).size, l.length);
});

test('vodič: čim pas smije pozvati brod za Poloj, to je prvi prijedlog', () => {
  const smijeBrod = (q) => q.id === 'brodska_noc' || smije(5)(q);
  const l = prijedlozi(ALL_QUESTS, { quests: {} }, { razina: 5, smije: smijeBrod, npc });
  assert.equal(l[0].q.id, 'brodska_noc');
});

test('svaka novost vodi do pravog questa i lika', () => {
  for (const n of NOVOSTI) {
    const q = ALL_QUESTS.find((x) => x.id === n.quest);
    assert.ok(q, n.quest);
    assert.ok(npc(q.giver), q.giver);
    assert.ok(REGION_INFO[npc(q.giver).region || 'brod']);
    assert.ok((q.require?.level || 0) <= n.od, `${n.quest} se ne može uzeti na razini ${n.od}`);
  }
});

const mreze = (o) => { let n = 0; o.traverse((x) => { if (x.isMesh) n++; }); return n; };
const okvir = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o, true); };

test('spojen čovjek ima isti obris, manje mreža i dalje miče glavom i trepće', () => {
  const c = createHuman({ id: 'ruza', look: { hat: 0x553311, apron: 0xffffff, scarf: 0xaa2222 } });
  const prije = okvir(c);
  const n = mreze(c);
  assert.equal(spojiCovjeka(c), true);
  assert.equal(spojiCovjeka(c), false);
  assert.ok(mreze(c) <= 7 && n > 20, `${n} -> ${mreze(c)}`);
  const poslije = okvir(c);
  assert.ok(prije.min.distanceTo(poslije.min) < 0.02 && prije.max.distanceTo(poslije.max) < 0.02);
  c.userData.update(0.03, 1);
  assert.ok(c.userData.parts.oci.every((o) => o.children.length === 1));
});

test('nepomična skupina: materijal ostaje, a skriveni i pomični dijelovi se ne diraju', () => {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0xff0000 });
  const kocka = new THREE.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 5; i++) { const o = new THREE.Mesh(kocka, m); o.position.x = i * 2; g.add(o); }
  const skriven = new THREE.Group();
  skriven.visible = false;
  skriven.add(new THREE.Mesh(kocka, m));
  const vrata = new THREE.Mesh(kocka, m);
  vrata.userData.giba = true;
  g.add(skriven, vrata);
  const prije = okvir(g);
  spojiPoMaterijalu(g);
  assert.equal(mreze(g), 3);
  assert.equal(skriven.children.length, 1);
  assert.ok(g.children.includes(vrata));
  assert.ok(g.children.find((o) => o.userData.spojeno).material === m);
  assert.ok(prije.equals(okvir(g)));
});
