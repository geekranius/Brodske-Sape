// Što je bot našao igrajući gradnju, zimske sportove, mini igre i pohode do kraja (tests/igranje):
// svaki pas bez opreme mora moći do prvog cilja, a poruke moraju reći što stvarno treba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { js, worlds } = await sviSvjetovi();
globalThis.document.body.classList ??= { contains: () => false, add() {}, remove() {}, toggle() {} };
const C = await js('content.js');
const { jumpReach } = await js('challenges.js');
const Z = await js('zabava-logika.js');
const { ZABAVA } = await js('zabava-sadrzaj.js');
const G = await js('gradnja-logika.js');
const N = await js('napadaci-podaci.js');
const P = await js('pohod-sadrzaj.js');
const najslabiji = Math.min(...Object.values(C.DOG_BY_ID).map((d) => d.stats.jump || 1));

test('toranj: do brončanog zvona dođe i pas s najslabijim skokom', () => {
  const pl = C.CHALLENGES.skok.platforms;
  let prije = 0;
  for (const p of pl.slice(0, pl.findIndex((x) => x.medal === 0) + 1)) {
    // sam odraz, bez pomoći koraka: jedan loš skok ne smije značiti nedostižno zvono
    assert.ok(p.h - prije <= (6.6 * najslabiji) ** 2 / 38, `stepenica ${p.h - prije} m`);
    prije = p.h;
  }
  assert.ok(jumpReach(najslabiji) < 1.25, 'savjet ne smije obećati visinu koju pas ne preskoči');
});

test('nogomet: jarac prva tri gola brani lijeno, poslije je sve brži', () => {
  const pomak = (golova) => {
    const def = ZABAVA.nogomet;
    const g = { x: def.c.x };
    Z.golman(g, { x: def.c.x + 9, z: def.c.z + 5, vx: 0, vz: 0 }, golova, 0.1, def);
    return Math.abs(g.x - def.c.x);
  };
  for (let i = 0; i < 6; i++) assert.ok(pomak(i + 1) > pomak(i), `gol ${i}`);
  assert.ok(pomak(2) < pomak(3) * 0.6);
});

test('gradnja: ono čemu pas prilazi ne može na vrh radnog panja', () => {
  const st = G.novoStanje();
  st.res = { daska: 50, zemlja: 50, slama: 50, grancica: 50 };
  st.dijelovi.push({ id: 'panj', c: 40, l: 0, r: 0 });
  const ctx = { level: 20 };
  assert.match(G.mozePostaviti(st, { id: 'gredica', c: 40, l: 1, r: 0 }, ctx) || '', /radni panj/);
  assert.equal(G.mozePostaviti(st, { id: 'gredica', c: 42, l: 0, r: 0 }, ctx), null);
});

test('otimači: tijekom questa prvo dolazi onaj kojeg pas još nije otjerao', () => {
  for (const predjel of Object.keys(N.PO_PREDJELU)) {
    const vrste = [...new Set(N.PO_PREDJELU[predjel])];
    for (const nov of vrste) assert.equal(N.odaberiOtimaca(predjel, null, () => 0.99, (t) => t === nov), nov);
  }
});

test('pohodi: na mjestu na koje vodi strelica E otvara portal, ne razgovor', () => {
  const s = P.POHOD_QUESTS.find((q) => q.id === 'copor_zov').steps[0];
  const doPortala = Math.hypot(s.x - P.POHOD_ULAZ.x, s.z - P.POHOD_ULAZ.z);
  const bura = P.POHOD_NPCS.find((n) => n.id === 'bura');
  assert.ok(doPortala < P.POHOD_ULAZ.r - 1, `strelica je ${doPortala.toFixed(1)} m od portala`);
  assert.ok(doPortala < Math.hypot(s.x - bura.x, s.z - bura.z) - 1.5);
});

test('tekst psu: „uspio si” uvijek ima i ženski oblik', () => {
  const mapa = fileURLToPath(new URL('../public/js/', import.meta.url));
  const lose = [];
  for (const f of readdirSync(mapa).filter((x) => x.endsWith('.js'))) {
    for (const [i, red] of readFileSync(mapa + f, 'utf8').split('\n').entries()) {
      if (/^\s*(\/\/|\*|\/\*)/.test(red)) continue;
      const m = red.replace(/\s\/\/ .*$/, '').match(/(?<![{|\p{L}])(uspio|pobijedio|zaslužio|našao|stigao|skupio|osvojio|završio|pogodio|vidio|dobio|prošao|otkrio|upoznao) si(?!\p{L})/iu);
      if (m) lose.push(`${f}:${i + 1} ${m[0]}`);
    }
  }
  assert.deepEqual(lose, []);
});

test('farma: dok u questu raste prvi urod, gosti ne dolaze', async () => {
  const { Napadaci } = await js('napadaci.js');
  const proba = (step) => {
    let pitao = false;
    const ja = {
      g: { progress: { quests: { dv_farma: { status: 'active', step } } }, pos: { x: 1e6, z: 1e6 } },
      gr: { mojPlot: 0 }, gosti: [], spreman: true,
      get raid() { pitao = true; return { krug: -1 }; },
    };
    Napadaci.prototype.probajGoste.call(ja);
    return pitao;
  };
  const pravi = Date.now;
  try {
    // cijeli dan u igri, da provjera ne ovisi o satu na kojem se test pokrene
    let poslije = false;
    for (let m = 0; m < 60; m++) {
      Date.now = () => m * 60000;
      assert.equal(proba(1), false);
      poslije ||= proba(2);
    }
    assert.ok(poslije);
  } finally {
    Date.now = pravi;
  }
});

test('priče osam krajeva: svaki kraj ima svoj zadatak, na suhom i slobodnom mjestu', () => {
  const W = worlds.divljina;
  const price = C.ALL_QUESTS.filter((q) => q.id.startsWith('dv_q_'));
  assert.equal(price.length, 8);
  const vrste = price.map((q) => q.steps.map((s) => s.type).join());
  assert.equal(new Set(price.map((q) => q.text)).size, 8);
  assert.ok(new Set(vrste).size >= 7, 'priče su opet sve iste');
  for (const q of price) {
    const posebni = q.steps.filter((s) => !['reach', 'flag', 'talk'].includes(s.type));
    assert.equal(posebni.length, 1, q.id);
    const [s] = posebni;
    const m = s.spots || s.targets || s.points || (s.od ? [s.od, s.do] : []);
    if (s.count && s.type !== 'riddle') assert.equal(m.length, s.count, q.id);
    for (const p of m) {
      assert.ok(!W.isWater(p.x, p.z), `${q.id}: (${p.x}, ${p.z}) je u vodi`);
      assert.ok(!W.isBlocked(p.x, p.z, 0.5, W.groundHeight(p.x, p.z)), `${q.id}: (${p.x}, ${p.z}) nije slobodno`);
      assert.ok(!W.naPruzi(p.x, p.z), `${q.id}: (${p.x}, ${p.z}) je na pruzi`);
    }
  }
});
