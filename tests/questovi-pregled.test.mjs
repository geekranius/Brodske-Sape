// Pregled questova: lik kaže što još fali za zaključan quest, a tekstovi se slažu s igrom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ALL_QUESTS, QUEST_BY_ID, NPC_BY_ID } from '../public/js/content.js';
import { DVT, DVT_QUESTS, daljeUTamnici } from '../public/js/tamnice-divljine-podaci.js';
import { stoFali, meetsRequire } from '../public/js/ui.js';
import { ZABAVA } from '../public/js/zabava-sadrzaj.js';
import { jedinica } from '../public/js/zabava-logika.js';
import { DUBOKE } from '../public/js/dungeoni.js';
import { sljedecaDuboka } from '../public/js/dungeoni-sadrzaj.js';
import { PLOCA } from '../public/js/sport-popis.js';

const prazan = { quests: {}, flags: {}, xp: 0 };

test('zaključan quest kaže što prvo treba dovršiti, a otključan ništa', () => {
  assert.match(stoFali(QUEST_BY_ID.stara_mreza, prazan), /Rokin splav/);
  assert.match(stoFali(QUEST_BY_ID.izazov_trk, prazan), /3\. razini/);
  assert.equal(stoFali(QUEST_BY_ID.stara_mreza, { ...prazan, quests: { splav: { status: 'done' } } }), '');
  // zaključan pred svaki quest s razinom ili prethodnim questom mora imati razlog
  for (const q of ALL_QUESTS) {
    if (!q.require || meetsRequire(q, prazan)) continue;
    if (q.require.quest || q.require.allQuests || q.require.level || q.require.quests) assert.ok(stoFali(q, prazan), q.id);
  }
});

test('Vid ne spominje pet škrinja dok čeka običnu tamnicu', () => {
  for (const [i, q] of DVT_QUESTS.entries()) {
    const tekst = (q.lockedLines || []).join(' ');
    if (q.id === 'dt_srce') assert.match(tekst, /pet škrinja/);
    else assert.doesNotMatch(tekst, /pet škrinja/, q.id);
    const prije = DVT.findIndex((t) => t.id === q.id) - 1;
    if (prije >= 0 && q.id !== 'dt_srce') assert.ok(tekst.includes(DVT[prije].name), `${q.id} ${i}`);
  }
});

test('smjer u uputi slaže se s mjestom', () => {
  const korak = (id, i) => QUEST_BY_ID[id].steps[i];
  const jelas = korak('jelas', 0);
  assert.ok(jelas.z > 0 && /na jugu Ramarina/.test(jelas.how));
  assert.ok(NPC_BY_ID.mato.z < 0);
  assert.match(QUEST_BY_ID.izgubljeni_gonic.steps.find((s) => s.type === 'trail').how, /na sjeveru ranča/);
  const kost = QUEST_BY_ID.zv_sirius.steps.find((s) => s.igra === 'crta');
  assert.ok(kost.z < NPC_BY_ID.mara.z && /Sjeverno od tartufarke Mare/.test(kost.how));
});

test('završetak ne proturječi igračevu izboru', () => {
  assert.doesNotMatch(QUEST_BY_ID.splav.done, /"Pas"|„Pas”/); // ime splavu bira igrač
  assert.doesNotMatch(QUEST_BY_ID.sjenke.done, /otišle/); // sjene mogu ostati uz upaljenu svjetiljku
});

test('broj i jedinica u mini igrama: 2 gola, 6 golova, 42 grozda, 12 bodova', () => {
  assert.equal(jedinica(ZABAVA.nogomet, 2), 'gola');
  assert.equal(jedinica(ZABAVA.nogomet, 6), 'golova');
  assert.equal(jedinica(ZABAVA.nogomet, 12), 'golova');
  assert.equal(jedinica(ZABAVA.berba, 42), 'grozda');
  assert.equal(jedinica(ZABAVA.pecanje, 3), 'vrste');
  assert.equal(jedinica(ZABAVA.disk, 14), 'bodova');
});

test('strelica za ploču sportova staje ondje gdje [E] otvara ploču', () => {
  for (const id of ['sp_prvi', 'sp_pobjednik']) {
    const s = QUEST_BY_ID[id].steps[0];
    assert.ok(Math.hypot(s.x - PLOCA.x, s.z - PLOCA.z) < 1.5, id);
  }
});

test('„Karta podzemlja” u tamnici vodi do sljedećih vrata, a ne van', () => {
  const t = DVT[0];
  const otvorena = new Set();
  const kamo = (p = {}) => daljeUTamnici(p, t.id, (f) => !otvorena.has(f));
  assert.deepEqual([kamo().region, kamo().z], [t.id, -12]);
  otvorena.add(t.flags.g1);
  assert.equal(kamo().z, -38);
  otvorena.add(t.flags.g2);
  assert.equal(kamo().z, -64);
  assert.equal(kamo({ tamnice: { [t.id]: { firstDone: true } } }), null);
  assert.equal(daljeUTamnici({}, 'divljina', () => true), null);
});

test('strelica do duboke tamnice staje u dometu [E]', () => {
  for (const { id, ulaz: u } of Object.values(DUBOKE)) {
    const dub = Object.fromEntries(Object.keys(DUBOKE).filter((x) => x !== id).map((x) => [x, 1]));
    const t = sljedecaDuboka({ pohodi: { dub } }, 50, u.region, u);
    assert.ok(Math.hypot(t.x - u.x, t.z - u.z) < u.r - 0.5, `${u.region} ${u.x}`);
  }
  const s = QUEST_BY_ID.dub_prvi.steps[0];
  assert.ok(Math.hypot(s.x - DUBOKE.led.ulaz.x, s.z - DUBOKE.led.ulaz.z) < DUBOKE.led.ulaz.r - 0.5);
});
