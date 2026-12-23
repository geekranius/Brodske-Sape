// Što je bot našao igrajući čuda, događanja i „Brod dolazi” (tests/igranje/divljina.js, zajedno.mjs):
// ovca ne smije zapeti uz ogradu, a prijatelj koji ne pomaže ne smije zaustaviti priču.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const { DogadanjaHost } = await js('dogadanja-host.js');
const P = await js('dogadanja-podaci.js');
const S = await js('dogadanja-sadrzaj.js');
const C = await js('content.js');
const izvor = readFileSync(new URL('../public/js/game.js', import.meta.url), 'utf8');
/** Jedna metoda iz game.js, bez cijele igre (Three.js i DOM). */
const metoda = (ime, zadnja, okolina) => {
  const od = izvor.indexOf(`\n  ${ime}(`);
  const tijelo = izvor.slice(od, izvor.indexOf(`\n  ${zadnja}`, od));
  return new Function(...Object.keys(okolina), `return { ${tijelo} }`)(...Object.values(okolina))[ime];
};

test('ovca uz ogradu tora klizi do vrata umjesto da zauvijek stoji', () => {
  const A = P.IGRALISTE.cvijet;
  const { TOR } = P;
  const vz = TOR.z + TOR.d / 2;
  const mjesta = [[TOR.vrata / 2 + 0.3, vz + 0.45], [-TOR.w / 2 + 0.4, vz + 0.45], [TOR.w / 2 + 0.45, TOR.z + 1], [-TOR.w / 2 - 0.45, TOR.z]];
  for (const [ox, oz] of mjesta) {
    let sat = 1e12;
    const pas = { id: 'Ana', name: 'Ana', region: 'divljina', x: A.x, z: A.z };
    const h = new DogadanjaHost({ players: new Map([['Ana', pas]]), clients: new Set(), send() {} }, () => sat);
    h.najavi('cvijet');
    h.e.do = sat;
    h.tik();
    h.e.ovce = [{ x: ox, z: oz, ry: 0, cilj: 0, za: 1, u: false }];
    h.e.cilj = 1;
    h.e.nova = () => {};
    const [o] = h.e.ovce;
    for (let t = 0; t < 30000 && !o.u; t += 66) {
      // pas gura odostraga, gledano od vrata
      const d = Math.hypot(o.x - TOR.x, o.z - vz + 2) || 1;
      pas.x = A.x + o.x + ((o.x - TOR.x) / d) * 2.5;
      pas.z = A.z + o.z + ((o.z - vz + 2) / d) * 2.5;
      sat += 66;
      h.tik();
    }
    assert.ok(o.u, `ovca s (${ox}, ${oz}) stoji na (${o.x.toFixed(1)}, ${o.z.toFixed(1)})`);
  }
});

test('Brod dolazi: Bundaš pomaže kad prijatelj nije kod mosta ili samo stoji', () => {
  const q = C.QUESTS.find((x) => x.id === 'brodska_noc');
  const updateCoop = metoda('updateCoop', '// ', { QUEST_BY_ID: { brodska_noc: q } });
  const [p0, p1] = q.steps[0].plates;
  const igra = (px, pz) => {
    const g = {
      progress: { quests: { brodska_noc: { status: 'active', step: 0 } } }, region: 'brod', pos: { x: p0.x, z: p0.z }, coopTimer: 0, bundas: 0, gotovo: 0,
      remotes: new Map([['b', { region: 'brod', mesh: { visible: true, position: { x: px, z: pz } } }]]),
      ui: { toast() {} }, hideCoopHelper() {}, finishStep() { this.gotovo++; },
      coopHelperUpdate() { this.bundas++; return { mesh: { position: p1 } }; },
    };
    g.teci = (s) => { for (let t = 0; t < s && !g.gotovo; t += 0.1) updateCoop.call(g, 0.1); return g; };
    return g;
  };
  const grad = igra(-30, 50).teci(5);
  assert.equal(grad.gotovo, 1, 'prijatelj u gradu ne smije zaustaviti quest');
  const zajedno = igra(p1.x, p1.z).teci(5);
  assert.deepEqual([zajedno.gotovo, zajedno.bundas], [1, 0], 's prijateljem Bundaš ne treba');
  const stoji = igra(p1.x, p1.z - 8);
  stoji.teci(20);
  assert.deepEqual([stoji.gotovo, stoji.bundas], [0, 0], 'prijatelj prvo dobije priliku');
  stoji.teci(30);
  assert.equal(stoji.gotovo, 1);
});

test('novi quest lika ne preotima [E] ploči koju traži odabrani quest', () => {
  const q = Object.values(S).filter(Array.isArray).flat().find((x) => x.id === 'dv_dog_druzina');
  const naMjestu = metoda('naMjestuQuesta', '// Dodatne radnje', { QUEST_BY_ID: { [q.id]: q } });
  const s = q.steps[0];
  const g = { progress: { selectedQuest: q.id, quests: { [q.id]: { status: 'active', step: 0 } } }, region: 'divljina', pos: { x: s.x, z: s.z } };
  assert.equal(naMjestu.call(g), true);
  assert.equal(naMjestu.call({ ...g, pos: { x: s.x + 9, z: s.z } }), false);
  assert.equal(naMjestu.call({ ...g, region: 'brod' }), false);
  g.progress.quests[q.id].step = q.steps.length - 1; // razgovor s likom: lik ima prednost kao i prije
  assert.equal(naMjestu.call(g), false);
});

test('tipke u uputama: nijedna ne ostane u uglatim zagradama', async () => {
  const { keyText } = await js('ui.js');
  const mapa = new URL('../public/js/', import.meta.url);
  for (const f of readdirSync(mapa).filter((x) => /(sadrzaj|podaci|content)[^/]*\.js$/.test(x) || x === 'cuda.js')) {
    for (const [z] of readFileSync(new URL(f, mapa), 'utf8').matchAll(/\(\[[A-Z][a-z]*\](?: ili [^)]*)?\)/g)) assert.doesNotMatch(keyText(z), /\[/, `${f}: ${z}`);
  }
});
