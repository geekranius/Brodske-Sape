// Zvuk i glazba: zvučna karta pokriva sve regije i zone, glazba je u tonalitetu,
// mrmljanje likova prati hrvatske samoglasnike, koraci znaju podlogu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZVUK_REGIJA, zvukMjesta, IZVORI, prostorno, podloga, PODLOGE, slogovi, glasLika, tekstZaCitanje,
  TEME, TEMA_REGIJE, odaberiTemu, temaPo, fraza, stupanjUMidi, jeNoc,
} from '../public/js/zvuk-podaci.js';

const js = (f) => import(new URL(`../public/js/${f}`, import.meta.url).href);
const C = await js('content.js');
const { DILJ_ZONES } = await js('dilj-sadrzaj.js');
const REGIJE = [...Object.keys(C.REGION_INFO), ...C.TAMNICE_IDS];
const ZONE = {
  brod: C.ZONES, poloj: C.POLOJ_ZONES, ramarin: C.RAMARIN_ZONES, vinogorje: C.VINOGORJE_ZONES,
  katakombe: C.KATAKOMBE_ZONES, labirint: C.LABIRINT_ZONES, loznica: C.LOZNICA_ZONES,
  marsonija: C.MARSONIJA_ZONES, jelas: C.JELAS_ZONES, dilj: DILJ_ZONES,
  papuk: C.PAPUK_ZONES, ledena: C.LEDENA_ZONES, predvorje: C.PREDVORJE_ZONES, pohod: C.POHOD_ZONES, gajna: C.GJ_ZONES, stribor: C.ST_ZONES,
};

test('svaka regija ima svoj zvuk i svoju glazbu', () => {
  for (const r of REGIJE) {
    assert.ok(ZVUK_REGIJA[r], `regija ${r} nema ambijent`);
    assert.ok(TEMA_REGIJE[r] && TEME[TEMA_REGIJE[r]], `regija ${r} nema glazbenu temu`);
  }
  // nepoznata (nova) regija ne smije srušiti zvuk
  assert.ok(zvukMjesta('nova_regija', 'x').podloge);
  assert.equal(odaberiTemu({ region: 'nova_regija' }), 'brod');
});

test('recept svake zone: podloge 0..1, kratki zvukovi pozitivni', () => {
  for (const [r, zones] of Object.entries(ZONE)) {
    assert.ok(zones?.length, `nema zona za ${r}`);
    for (const z of zones) {
      for (const noc of [false, true]) {
        const m = zvukMjesta(r, z.id, noc);
        for (const [k, v] of Object.entries(m.podloge)) assert.ok(v >= 0 && v <= 1, `${r}/${z.id} ${k}=${v}`);
        for (const [k, v] of Object.entries(m.zvukovi)) assert.ok(Number.isFinite(v) && v >= 0, `${r}/${z.id} ${k}=${v}`);
      }
    }
  }
});

test('noću manje ptica, više cvrčaka i sova; podzemlje se ne mijenja', () => {
  const dan = zvukMjesta('brod', 'livada', false);
  const noc = zvukMjesta('brod', 'livada', true);
  assert.ok(noc.zvukovi.ptica < dan.zvukovi.ptica);
  assert.ok(noc.podloge.cvrcci > dan.podloge.cvrcci);
  assert.ok(noc.zvukovi.sova > 0);
  assert.deepEqual(zvukMjesta('katakombe', 'kat_ulaz', true), zvukMjesta('katakombe', 'kat_ulaz', false));
  assert.equal(jeNoc(22), true);
  assert.equal(jeNoc(12), false);
});

test('izvori zvuka (fontana, mlin, slap) leže unutar svoje zone', () => {
  const zona = (r, x, z) => ZONE[r].find((q) => x >= q.rect[0] && x <= q.rect[2] && z >= q.rect[1] && z <= q.rect[3])?.id;
  assert.equal(zona('brod', IZVORI.brod[0].x, IZVORI.brod[0].z), 'trg');
  assert.equal(zona('poloj', IZVORI.poloj[0].x, IZVORI.poloj[0].z), 'poloj_mlin');
  assert.equal(zona('dilj', IZVORI.dilj[0].x, IZVORI.dilj[0].z), 'dilj_slap');
  assert.equal(zona('dilj', IZVORI.dilj[1].x, IZVORI.dilj[1].z), 'dilj_izvor');
});

test('prostorni zvuk: desno je desno, daleko je tiho', () => {
  // yaw 0: kamera gleda prema -z, desno je +x
  assert.ok(prostorno(10, 0, 0, 0, 0, 30).pan > 0.5);
  assert.ok(prostorno(-10, 0, 0, 0, 0, 30).pan < -0.5);
  // kamera okrenuta (yaw π): sad je +x lijevo
  assert.ok(prostorno(10, 0, 0, 0, Math.PI, 30).pan < -0.5);
  assert.ok(prostorno(5, 0, 0, 0, 0, 30).vol > prostorno(20, 0, 0, 0, 0, 30).vol);
  assert.equal(prostorno(40, 0, 0, 0, 0, 30).vol, 0);
});

test('koraci: podloga ovisi o mjestu', () => {
  assert.equal(podloga({ region: 'brod', cesta: 'korzo' }), 'kamen');
  assert.equal(podloga({ region: 'brod' }), 'trava');
  assert.equal(podloga({ region: 'poloj', blato: true }), 'blato');
  assert.equal(podloga({ region: 'poloj', zoneId: 'poloj_dock' }), 'drvo');
  assert.equal(podloga({ region: 'dilj', cesta: 'trail' }), 'staza');
  assert.equal(podloga({ region: 'dilj' }), 'lisce');
  assert.equal(podloga({ region: 'katakombe' }), 'spilja');
  assert.equal(podloga({ region: 'labirint' }), 'kukuruz');
  assert.equal(podloga({ region: 'brod', voda: true }), 'voda');
  for (const r of REGIJE) assert.ok(PODLOGE.includes(podloga({ region: r })));
});

test('mrmljanje prati samoglasnike teksta i preskače oznake tipki', () => {
  const s = slogovi('Pritisni [E], dušo!');
  assert.deepEqual(s.map((x) => x.v), ['i', 'i', 'i', 'u', 'o']);
  assert.ok(s[3].stanka, 'zarez daje stanku');
  assert.deepEqual(slogovi('prst').map((x) => x.v), ['r'], 'slogotvorno r');
  assert.ok(slogovi('a '.repeat(50)).length <= 14);
  const baka = glasLika({ id: 'ruza', role: 'baka', kind: 'human' });
  const macka = glasLika({ id: 'mica', kind: 'cat' });
  assert.ok(macka.f0 > baka.f0);
  assert.deepEqual(glasLika({ id: 'x', kind: 'human' }), glasLika({ id: 'x', kind: 'human' }), 'isti lik = isti glas');
  assert.equal(tekstZaCitanje('Pritisni [E] 🐾 <b>sad</b>'), 'Pritisni E sad');
});

test('glazba: svaka fraza je u tonalitetu, u rasponu i završava na tonici', () => {
  const ids = [...Object.keys(TEME), 'brod@noc', 'poloj@noc'];
  for (const id of ids) {
    const tema = temaPo(id);
    const lj = new Set(tema.ljestvica.map((x) => (tema.root + x) % 12));
    for (const broj of [0, 1, 5]) {
      const { note, doba } = fraza(id, broj);
      assert.ok(note.length > 8, `${id}: premalo nota`);
      for (const n of note) {
        assert.ok(lj.has(n.m % 12), `${id}: nota ${n.m} izvan ljestvice`);
        assert.ok(n.d > 0 && n.b >= 0 && n.b < doba, `${id}: loše vrijeme ${n.b}/${n.d}`);
        assert.ok(n.m >= 24 && n.m <= 96, `${id}: nota ${n.m} izvan sluha`);
      }
      const lead = note.filter((n) => n.ins === tema.vodi);
      const lo = Math.min(...lead.map((n) => n.m));
      const hi = Math.max(...lead.map((n) => n.m));
      assert.ok(hi - lo <= 24, `${id}: melodija preširoka (${lo}-${hi})`);
      const zadnja = lead.at(-1).m;
      assert.equal((zadnja - tema.root) % 12, 0, `${id}: ne završava na tonici`);
      // nema velikih skokova (djeci pjevno)
      for (let i = 1; i < lead.length; i++) assert.ok(Math.abs(lead[i].m - lead[i - 1].m) <= 12, `${id}: skok ${lead[i - 1].m}→${lead[i].m}`);
    }
    assert.deepEqual(fraza(id, 3), fraza(id, 3), 'ista fraza = iste note');
  }
});

test('noćna inačica ima istu melodiju, samo sporije', () => {
  const dan = fraza('brod', 0);
  const noc = fraza('brod@noc', 0);
  assert.ok(noc.tema.tempo < dan.tema.tempo);
  assert.deepEqual(noc.note.filter((n) => n.ins === noc.tema.vodi).slice(0, 6).map((n) => n.m), dan.note.filter((n) => n.ins === dan.tema.vodi).slice(0, 6).map((n) => n.m));
  assert.equal(odaberiTemu({ region: 'brod', noc: true }), 'brod@noc');
  assert.equal(odaberiTemu({ region: 'katakombe', noc: true }), 'podzemlje');
  assert.equal(odaberiTemu({ region: 'dilj', akcija: true }), 'akcija');
  assert.equal(stupanjUMidi(TEME.brod, 7), TEME.brod.root + 12);
});
