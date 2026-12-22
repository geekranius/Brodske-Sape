// Osam čuda Divljine: mjesta, pravila igračaka i stari napredak (cuda-podaci.js, bez preglednika).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CUDA, CUDO, CUDA_IDS, METE, VATRISTE_CUDA, popraviCuda, TIPKE, tipkaNa, PJESME, KLOBUCI, ZVJEZDICE, ODSKOK, TOP, hitac, doskok, metaNa,
  TOBOGAN, stazaTobogana, PATKICE, DINKO, dinkoNa, TANJUR, KRISTALI, NAPITCI, STOLICI, GRUDE, GRUDA, korakGrude, CUDA_ZONE, CUDA_FAST_TRAVEL, CUDA_NPCS, kakoCudo, dolazak,
} from '../public/js/cuda-podaci.js';
import { visinaTla } from '../public/js/divljina-teren.js';

test('svaki kraj Divljine ima jedno čudo, sa zonom, putovanjem i uputom', () => {
  assert.equal(CUDA.length, 8);
  assert.equal(new Set(CUDA.map((c) => c.kraj)).size, 8);
  for (const id of CUDA_IDS) {
    assert.ok(CUDA_ZONE.some((z) => z.id === `dv_cudo_${id}` && z.fact), id);
    assert.ok(CUDA_FAST_TRAVEL.some((f) => f.id === `dv_cudo_${id}`), id);
    assert.equal(kakoCudo(id).length, 2, id);
    const d = dolazak(id);
    assert.ok(Math.abs(d.x) < 780 && Math.abs(d.z) < 780, id);
  }
});

test('stari i pokvareni napredak dobije prazna polja, a isprobano ostaje', () => {
  for (const s of [undefined, null, 5, 'x', []]) assert.deepEqual(popraviCuda(s), { nadjeno: [], napitci: [], pjesma: 0 });
  const o = popraviCuda({ nadjeno: ['top', 'top', 'nema'], napitci: ['div', 7], pjesma: -2 });
  assert.deepEqual(o, { nadjeno: ['top'], napitci: ['div'], pjesma: 0 });
  assert.equal(popraviCuda({ pjesma: 4 }).pjesma, 4);
});

test('klavir: svaka tipka se da nagaziti, a pjesme koriste samo bijele', () => {
  for (const t of TIPKE) assert.equal(tipkaNa(t.x, t.crna ? t.z : 3), t.i);
  assert.equal(tipkaNa(40, 0), -1);
  for (const p of PJESME) for (const n of p.note) assert.ok(TIPKE[n] && !TIPKE[n].crna, p.ime);
});

test('gljive: s klobuka se jakim odskokom stigne na idući i do njegove zvjezdice', () => {
  const visina = (v) => (v * v) / (2 * 19);
  KLOBUCI.forEach((k, i) => {
    if (!i) return;
    const p = KLOBUCI[i - 1];
    const rub = Math.hypot(k.x - p.x, k.z - p.z) - k.r;
    const uzdiz = k.h - p.h;
    // vrijeme dok pas ne padne na visinu idućeg klobuka
    const leti = (v) => (v + Math.sqrt(v * v - 2 * 19 * uzdiz)) / 19;
    assert.ok(rub / leti(ODSKOK.obican) < 4, `klobuk ${i}: predaleko`);
    assert.ok(visina(ODSKOK.jaki) + p.h + 0.5 > ZVJEZDICE[i].y - 1.7, `zvjezdica ${i}: previsoko`);
  });
});

test('top: svaki se jastuk da pogoditi unutar raspona snage', () => {
  const c = CUDO.top;
  const y = visinaTla(c.x, c.z) + TOP.usta;
  METE.forEach((m, i) => {
    const smjer = Math.atan2(m.x - c.x, m.z - c.z);
    const n = Math.cos(TOP.nagib) * 1.6;
    let pogodaka = 0;
    for (let s = TOP.min; s <= TOP.max; s += 0.1) {
      const d = doskok(hitac(c.x + Math.sin(smjer) * n, y, c.z + Math.cos(smjer) * n, smjer, s), visinaTla);
      if (metaNa(d.x, d.z) === m) pogodaka++;
    }
    assert.ok(pogodaka >= 6, `jastuk ${i}: ${pogodaka} jačina pogađa`);
  });
});

test('tobogan: staza je glatka, samo se spušta i završi u jezeru', () => {
  const st = stazaTobogana();
  for (let i = 1; i < st.length; i++) {
    const d = Math.hypot(...[0, 1, 2].map((k) => st[i][k] - st[i - 1][k]));
    assert.ok(d < TOBOGAN.korak * 1.3, `razmak ${i}: ${d}`);
    assert.ok(st[i][1] <= st[i - 1][1] + 1e-9, `uzbrdo na ${i}`);
  }
  const c = CUDO.tobogan;
  const [x, , z] = st.at(-1);
  assert.ok(visinaTla(c.x + x, c.z + z + 2.4) < -0.3, 'kraj je u vodi');
  for (const [k, off] of PATKICE) assert.ok(k > 0 && k < 1 && Math.abs(off) <= 1);
});

test('dinosaur hoda u krug i svima je na istom mjestu', () => {
  for (const ms of [0, 12345, 1.8e12]) {
    const a = dinkoNa(ms);
    assert.deepEqual(a, dinkoNa(ms));
    assert.ok(Math.abs(Math.hypot(a.x, a.z) - DINKO.R) < 1e-6);
    const b = dinkoNa(ms + 1000);
    assert.ok(Math.abs(Math.hypot(b.x - a.x, b.z - a.z) - DINKO.brzina) < 0.05);
    // gleda kamo ide
    assert.ok(Math.sin(a.ry) * (b.x - a.x) + Math.cos(a.ry) * (b.z - a.z) > 2);
  }
});

test('svi su kristali unutar doseta tanjura, a svaki napitak ima stolić', () => {
  for (const k of KRISTALI) assert.ok(Math.hypot(k.x, k.z) < TANJUR.doseg - 3);
  assert.deepEqual(STOLICI.map((s) => s.id), NAPITCI.map((n) => n.id));
});

test('gruda raste dok se gura, ne prelazi potrebnu veličinu i ne bježi s polja', () => {
  for (const { r } of GRUDE) {
    const s = { x: 9, z: 0, vx: 0, vz: 0, r: GRUDA.pocetak };
    let put = 0;
    for (let i = 0; i < 6000; i++) {
      const a = i * 0.01;
      put += korakGrude(s, { x: s.x - Math.cos(a) * s.r, z: s.z - Math.sin(a) * s.r, vx: Math.cos(a) * 5, vz: Math.sin(a) * 5 }, r, 1 / 30);
      assert.ok(Math.hypot(s.x, s.z) <= GRUDA.polje);
      assert.ok(s.r <= r);
    }
    assert.ok(put > 20);
    assert.equal(s.r, r);
  }
});

test('Vatrište: Fićo, ploča i vatromet stoje razmaknuto', () => {
  const t = Object.values(VATRISTE_CUDA);
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) assert.ok(Math.hypot(t[i].x - t[j].x, t[i].z - t[j].z) > 3);
  assert.equal(CUDA_NPCS[0].quest, 'dv_cuda');
});

test('stil i prozor su uključeni u stranicu', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /css\/cuda\.css/);
  assert.match(html, /id="cudaModal"/);
});
