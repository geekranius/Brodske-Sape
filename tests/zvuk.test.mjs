// Zvuk i glazba: zvučna karta pokriva sve regije i zone, glazba je u tonalitetu,
// likovi govore izmišljenim rečenicama, koraci znaju podlogu.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ZVUK_REGIJA, zvukMjesta, IZVORI, prostorno, podloga, PODLOGE, tekstZaCitanje,
  TEME, TEMA_REGIJE, odaberiTemu, temaPo, fraza, stupanjUMidi, jeNoc,
} from '../public/js/zvuk-podaci.js';

import { MELODIJE } from '../public/js/melodije.js';
import { SR, SAPE, HOD, lavez, zavijanje, sapa, visinaGlasa } from '../public/js/zvuk-sinteza.js';
import fs from 'node:fs';
import { naDijelove, glasGovora, jeZenski, izgovorPlan, RECENICE, SREDINA_GLASA } from '../public/js/govor.js';
import { SNIMKE, glasPsa, izrezi } from '../public/js/snimke.js';
import { KRAJEVI } from '../public/js/divljina-krajevi.js';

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

test('šapski: dijelovi prate znakove i duljinu teksta', () => {
  const t = naDijelove('Pritisni [E], dušo! Dobro? Idemo');
  assert.deepEqual(t.map((x) => [x.slogova, x.znak]), [[3, ','], [2, '!'], [2, '?'], [3, '.']]);
  const dug = naDijelove('riječ '.repeat(200));
  assert.ok(dug.reduce((z, x) => z + x.slogova, 0) < 26, 'dug tekst ne traje beskonačno');
  assert.equal(dug.at(-1).znak, '.');
  assert.equal(naDijelove('prst')[0].slogova, 1, 'slogotvorno r');
  assert.deepEqual(naDijelove('… 🐾'), []);
  assert.equal(tekstZaCitanje('Pritisni [E] 🐾 <b>sad</b>'), 'Pritisni E sad');
});

test('glasovi: isti lik svugdje isti, djeca i žene viši, div najdublji', () => {
  const N = Object.fromEntries(C.ALL_NPCS.map((n) => [n.id, n]));
  const f = (id) => glasGovora(N[id]).visina;
  assert.deepEqual(glasGovora(N.dv_tin), glasGovora(N.dv_tin_brod), 'Tin ima dva glasa');
  for (const [id, zena] of [['ruza', true], ['vesna', true], ['luka', false], ['luka_pilot', false], ['dilj_joza', false], ['zb_jura', false], ['dv_borna', false], ['trener', false]]) assert.equal(jeZenski(N[id]), zena, id);
  assert.ok(f('petar') > f('ruza') && f('ruza') > f('stjepan') && f('stjepan') > f('st_regoc'));
  const glasovi = new Set(C.ALL_NPCS.map((n) => Math.round(glasGovora(n).visina * 1e4)));
  const imena = new Set(C.ALL_NPCS.map((n) => n.name));
  assert.ok(glasovi.size > imena.size * 0.95, 'previše jednakih glasova');
});

test('izgovor: karta je uredna, tempo je prirodan, isti tekst zvuči isto', () => {
  for (const [skup, znakovi] of Object.entries(RECENICE)) {
    let kraj = 0;
    for (const z of ['.', '!', '?', ',']) {
      for (const [, poc, traj] of znakovi[z]) {
        assert.ok(poc >= kraj + 0.09, `${skup} ${z}: isječci preblizu`);
        kraj = poc + traj;
      }
    }
    assert.ok(fs.statSync(new URL(`../public/zvuk/glas-${skup}.mp3`, import.meta.url)).size < 300000);
  }
  const tekst = 'Dobar dan, psiću! Možeš li mi pomoći? Izgubila sam košaru.';
  for (const n of [null, ...C.ALL_NPCS]) {
    const g = glasGovora(n);
    // predaleko od sredine glas zvuči prebrzo ili presporo; samo je div namjerno spor
    const odmak = g.visina / SREDINA_GLASA[g.skup];
    assert.ok(odmak > 0.72 && odmak < 1.2, `${n?.id}: ${odmak}`);
    const plan = izgovorPlan(naDijelove(tekst), g);
    assert.deepEqual(plan, izgovorPlan(naDijelove(tekst), g));
    assert.deepEqual(plan.map((x) => x.znak), [',', '!', '?', '.']);
    plan.forEach((x, i) => {
      assert.ok(RECENICE[x.skup][x.znak][x.n]);
      if (i) assert.ok(x.t >= plan[i - 1].t + plan[i - 1].traj, 'dijelovi se preklapaju');
    });
    const z = plan.at(-1);
    assert.ok(z.t + z.traj > 2 && z.t + z.traj < 8, `${n?.id}: ${z.t + z.traj} s`);
  }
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

test('Divljina: svaki kraj i stara dolina imaju svoju pjesmu', () => {
  const ids = [...KRAJEVI.map((k) => k.id), 'dol'].map((kraj) => odaberiTemu({ region: 'divljina', kraj }));
  assert.equal(new Set(ids).size, KRAJEVI.length + 1, 'dva kraja dijele glazbu');
  for (const kraj of ['suma', 'brijeg', 'mocvara', 'jezero']) assert.equal(odaberiTemu({ region: 'divljina', kraj }), 'divljina');
  assert.equal(odaberiTemu({ region: 'divljina', kraj: 'dine', noc: true }), 'dv_dine@noc');
  assert.equal(odaberiTemu({ region: 'divljina', kraj: 'dine', akcija: true }), 'akcija');
  // kraj ne smije procuriti u druge regije
  assert.equal(odaberiTemu({ region: 'brod', kraj: 'dine' }), 'brod');
});

test('svi otvoreni svjetovi imaju različitu melodiju', () => {
  const vani = [...new Set(REGIJE)].filter((r) => !r.startsWith('dt_') && TEMA_REGIJE[r] !== 'podzemlje');
  const teme = [...vani.map((r) => TEMA_REGIJE[r]), ...KRAJEVI.map((k) => `dv_${k.id}`)];
  assert.equal(new Set(teme).size, teme.length, 'dvije regije dijele temu');
  const otisak = (id) => fraza(id, 0).note.filter((n) => n.ins === temaPo(id).vodi).slice(0, 10).map((n, i, l) => `${n.m - l[0].m}:${n.d}`).join(' ');
  assert.equal(new Set(teme.map(otisak)).size, teme.length, 'dvije teme počinju isto');
});

test('napisane melodije: svaki takt ima točno onoliko doba kolika je mjera', () => {
  for (const [id, m] of Object.entries(MELODIJE)) {
    const t = TEME[id];
    assert.ok(t, `melodija ${id} nema temu`);
    assert.equal(m.a.length, t.akordi.length, id);
    assert.equal(m.b.length, m.akordiB.length, id);
    for (const [dio, takti] of [['a', m.a], ['b', m.b]]) {
      takti.forEach((takt, i) => assert.equal(takt.reduce((z, [, d]) => z + d, 0), t.mjera, `${id} ${dio}${i + 1}`));
    }
  }
});

test('ambijent i podloga kraja vrijede i na mjestima bez svog zapisa', () => {
  assert.deepEqual(zvukMjesta('divljina', 'dv_tab_snijeg', false, 'snijeg'), zvukMjesta('divljina', 'dv_snijeg'));
  assert.equal(podloga({ region: 'divljina', zoneId: 'dv_tab_snijeg', kraj: 'snijeg' }), 'snijeg');
  assert.equal(podloga({ region: 'divljina', zoneId: 'dv_dine', kraj: 'dine' }), 'pijesak');
  for (const p of PODLOGE) assert.ok(SAPE[p], `podloga ${p} nema zvuk šape`);
});

const rms = (d, a = 0, b = d.length) => Math.sqrt(d.slice(a, b).reduce((z, v) => z + v * v, 0) / (b - a));
// udio energije iznad f Hz (jednostavan visokopropusni filtar)
function iznad(d, f) {
  const k = Math.exp((-2 * Math.PI * f) / SR);
  let lo = 0;
  let e = 0;
  let u = 0;
  for (const v of d) {
    lo += (1 - k) * (v - lo);
    e += (v - lo) ** 2;
    u += v * v;
  }
  return e / u;
}

test('lavež: kratak, glasan u sredini, mali pas laje više od velikog', () => {
  for (const vel of [0.5, 1, 1.4]) {
    for (let n = 0; n < 6; n++) {
      const d = lavez(vel, n);
      assert.ok(d.every(Number.isFinite), 'nije broj');
      assert.ok(Math.max(...d) <= 0.91 && Math.min(...d) >= -0.91);
      assert.ok(Math.abs(d[0]) < 0.01 && Math.abs(d.at(-1)) < 0.01, 'pucketa na rubu');
      assert.ok(Math.abs(d.reduce((z, v) => z + v, 0) / d.length) < 0.01, 'istosmjerni pomak');
      const s = d.length / SR;
      assert.ok(s > 0.25 && s < 0.65, `trajanje ${s}`);
      assert.ok(rms(d, 0, SR * 0.15) > rms(d, Math.floor(SR * 0.25)) * 4, 'lavež se ne ugasi');
    }
  }
  assert.ok(visinaGlasa(0.5) > visinaGlasa(1) && visinaGlasa(1) > visinaGlasa(1.4));
  assert.notDeepEqual(lavez(1, 0), lavez(1, 1), 'svaki lavež malo drugačiji');
  assert.ok(zavijanje(1, 0).length > SR * 1.5);
});

test('šape: tihe visine, mekano na travi, svaki korak malo drugačiji', () => {
  for (const p of PODLOGE) {
    for (let n = 0; n < 7; n++) {
      const d = sapa(p, n);
      assert.ok(d.every(Number.isFinite));
      assert.ok(iznad(d, 4000) < 0.12, `${p}: previše oštrih visina (${iznad(d, 4000).toFixed(2)})`);
      assert.ok(Math.abs(d[0]) < 0.02 && Math.abs(d.at(-1)) < 0.02);
    }
    assert.notDeepEqual(sapa(p, 0), sapa(p, 1));
  }
  for (const h of Object.values(HOD)) assert.ok(h.every(([kad]) => kad >= 0 && kad < 1));
});

test('nota i šum kreću od tišine (inače prvi uzorak klikne, prijava #69)', async () => {
  const { Audio } = await js('audio.js');
  const pojacivaci = [];
  const cvor = (x = {}) => ({ connect: (d) => d, disconnect() {}, start() {}, stop() {}, ...x });
  const param = (value) => ({
    value,
    prvi: null,
    setValueAtTime(v) { this.prvi ??= v; },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime() {},
  });
  const a = new Audio();
  a.muted = false;
  a.ctx = {
    currentTime: 1,
    sampleRate: 22050,
    createGain() {
      const g = cvor({ gain: param(1) });
      pojacivaci.push(g);
      return g;
    },
    createBufferSource: () => cvor({ playbackRate: param(1) }),
    createBiquadFilter: () => cvor({ frequency: param(350), Q: param(1) }),
    createBuffer: (_, len) => ({ getChannelData: () => new Float32Array(len) }),
  };
  a.pluck(60, 1.00001, 0.2, cvor());
  a.noise(0.1, 0.2, 900, 'bandpass', 0, cvor());
  assert.equal(pojacivaci.length, 2);
  for (const g of pojacivaci) {
    assert.equal(g.gain.value, 0, 'prije prve note pojačivač mora biti na nuli');
    assert.ok(g.gain.prvi < 0.001);
  }
});

test('snimke: karta je uredna, svaki pas ima glas, izvori su popisani', () => {
  let kraj = 0;
  for (const [ime, l] of Object.entries(SNIMKE)) {
    for (const [poc, traj] of l) {
      assert.ok(poc >= kraj + 0.09, `${ime}: isječci preblizu`);
      kraj = poc + traj;
    }
  }
  for (const v of [0.3, 0.55, 0.75, 0.95, 1.05, 1.3, 2]) {
    const g = glasPsa(v);
    assert.ok(SNIMKE[g.ime], `veličina ${v}`);
    assert.ok(g.brzina >= 0.85 && g.brzina <= 1.18);
  }
  for (const ime of Object.keys(SNIMKE)) if (ime.startsWith('sapa_')) assert.ok(PODLOGE.includes(ime.slice(5)));
  assert.ok(fs.statSync(new URL('../public/zvuk/pas.mp3', import.meta.url)).size < 300000);
  assert.match(fs.readFileSync(new URL('../public/zvuk/IZVORI.md', import.meta.url), 'utf8'), /CC0/);
});

test('izrezi: nađe pravi početak i kad MP3 kasni', () => {
  const sr = 32000;
  const d = new Float32Array(sr);
  for (let i = 0; i < 0.2 * sr; i++) d[Math.floor(0.14 * sr) + i] = 0.5 * Math.sin(i / 5); // zakazano na 0.1, stiglo 40 ms kasnije
  const x = izrezi(d, sr, [0.1, 0.2]);
  assert.ok(x.findIndex((v) => Math.abs(v) > 0.2) < 0.006 * sr, 'tišina na početku');
  assert.ok(x.length >= 0.2 * sr);
});
