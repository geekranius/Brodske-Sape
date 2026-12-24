// Co-op pohodi: nasumične tamnice i svijetovi za dva do šest pasa. Provjerava raspored, prelazivost
// za svaku veličinu ekipe, da se sam NE može proći, težinu po razini te predvorje i ekipe kod domaćina.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../public/js/pohod-logika.js';
import { ODBROJ_MS } from '../public/js/pohod-ekipe.js';
import { GameHost } from '../public/js/hostcore.js';
import { Ekipica } from './pomoc/botovi.mjs';

const SVE = ['tamnica', 'oblaci', 'vrt'];

test('isti sjeme daje isti pohod, drugo sjeme drukčiji', () => {
  const a = P.slozi({ seed: 5, vrsta: 'tamnica', razina: 9, izazov: 2 });
  assert.deepEqual(a, P.slozi({ seed: 5, vrsta: 'tamnica', razina: 9, izazov: 2 }));
  const opis = (L) => JSON.stringify([L.tema, L.sobe.map((s) => [s.tip, s.cx, s.cz, s.m])]);
  const razliciti = new Set(Array.from({ length: 200 }, (_, i) => opis(P.slozi({ seed: i, vrsta: 'tamnica', razina: 9 }))));
  assert.equal(razliciti.size, 200);
  for (const v of ['oblaci', 'vrt']) assert.notEqual(opis(P.slozi({ seed: 1, vrsta: v })), opis(P.slozi({ seed: 2, vrsta: v })));
});

test('raspored: sobe se ne preklapaju, hodnici ih spajaju, sve je u granicama servera', () => {
  for (let i = 0; i < 1500; i++) {
    const L = P.slozi({ seed: i * 7919, vrsta: SVE[i % 3], razina: 1 + (i % 50), izazov: i % 16 });
    for (const a of L.sobe) for (const b of L.sobe) if (a.i < b.i) assert.ok(Math.abs(a.cx - b.cx) >= a.s + b.s || Math.abs(a.cz - b.cz) >= a.s + b.s, `sjeme ${i}`);
    for (const h of L.hodnici) for (let t = 0; t <= 1.001; t += 0.1) assert.notEqual(P.tlo(L, { i: 0 }, h.a.x + (h.b.x - h.a.x) * t, h.a.z + (h.b.z - h.a.z) * t), P.JAMA_Y);
    assert.ok(L.bounds.minX > -420 && L.bounds.maxX < 420 && L.bounds.minZ > -420 && L.bounds.maxZ < 420);
    assert.equal(L.sobe.at(-1).tip, 'cuvar');
    // ništa u sobi nije jedno na drugom ni u ponoru, i sve je unutar zidova
    for (const s of L.sobe) {
      const j = P.ZAGONETKE[s.tip]?.jama;
      for (const q of P.tockeSobe(s)) {
        assert.ok(Math.abs(q.x) < s.s - 1.5 && Math.abs(q.z) < s.s - 1.5, `${s.tip} ${JSON.stringify(q)}`);
        if (j) assert.ok(q.z < j[0] - 1 || q.z > j[1] + 1, `${s.tip} u ponoru`);
      }
    }
    for (const q of L.zlatne) assert.ok(P.tockeSobe(L.sobe[q.soba]).every((t) => Math.hypot(t.x - q.x, t.z - q.z) > 2.6));
  }
});

test('okretanje sobe: lokalno i globalno su inverzni', () => {
  for (let h = 0; h < 4; h++) {
    const s = { h, cx: 38, cz: -76 };
    const g = P.globalno(s, 3, -5);
    const l = P.lokalno(s, g.x, g.z);
    assert.ok(Math.abs(l.x - 3) < 1e-9 && Math.abs(l.z + 5) < 1e-9);
    const [dx, dz] = P.SMJER[h];
    const n = P.globalno(s, 0, -1);
    assert.deepEqual([n.x - s.cx + 0, n.z - s.cz + 0], [dx + 0, dz + 0]);
  }
});

test('svaki pohod može prijeći 2, 3, 4, 5 i 6 pasa, i na najlakšem i na najtežem', () => {
  const vidjeno = new Set();
  for (let i = 0; i < 90; i++) {
    const n = 2 + (i % 5);
    const o = { seed: 1000 + i * 31, vrsta: SVE[i % 3], razina: [1, 12, 50][i % 3 === 0 ? (i / 3) % 3 : i % 2 ? 1 : 2], izazov: [0, 5, 15][Math.floor(i / 9) % 3] };
    const e = new Ekipica(o, n);
    const ok = e.igraj();
    const zadnja = e.poSobi.at(-1);
    assert.ok(ok, `zapelo: ${JSON.stringify(o)} n=${n} soba ${zadnja.i} ${zadnja.tip} ${JSON.stringify(e.sim.s)}`);
    e.poSobi.forEach((s) => vidjeno.add(s.tip));
    assert.ok(e.sim.kraj.zvj >= 1 && e.sim.kraj.zvj <= 3);
  }
  for (const t of Object.keys(P.ZAGONETKE).filter((x) => !P.ZAGONETKE[x].dub)) assert.ok(vidjeno.has(t), `zagonetka ${t} nije odigrana`);
});

test('sam pas ne može proći nijednu zagonetku', () => {
  for (const [tip, z] of Object.entries(P.ZAGONETKE)) {
    if (z.dub) continue; // sobe dubokih tamnica smije i jedan pas
    const e = new Ekipica({ seed: 77, vrsta: 'tamnica', razina: 1 }, 1);
    // postavi ga ravno u tu sobu
    const soba = e.L.sobe[1];
    soba.tip = tip;
    soba.m = z.gen(P.slucajni(3), e.L.P, 13.5);
    e.sim.i = 1;
    e.sim.s = z.pocetak(e.L.P);
    Object.assign(e.psi[0], P.mjestoUlaska(e.L, 1));
    for (let k = 0; k < 15 * 120; k++) {
      try { e.misli(); } catch { /* bot za sam ne zna sve */ }
      e.tik();
    }
    assert.equal(e.sim.i, 1, `${tip} se može proći sam`);
  }
});

test('ako netko ode usred pohoda, preostala dvojica mogu do kraja', () => {
  const e = new Ekipica({ seed: 4242, vrsta: 'tamnica', razina: 20, izazov: 3 }, 4);
  e.igraj(60);
  e.psi.length = 2;
  assert.ok(e.igraj(), `zapelo u ${e.poSobi.at(-1).tip}`);
});

test('težina raste s razinom i izazovom, za bilo koji raspon razina', () => {
  for (const max of [20, 50, 80]) {
    let prije = -1;
    for (let l = 1; l <= max; l++) {
      const t = P.tezina(l, 0, max);
      assert.ok(t >= prije && t <= 1);
      prije = t;
    }
    assert.ok(P.tezina(max, 10, max) > P.tezina(max, 0, max));
  }
  const lako = P.parametri({ razina: 1 });
  const tesko = P.parametri({ razina: 999, izazov: 15 });
  assert.ok(tesko.prozor < lako.prozor && tesko.krugovi > lako.krugovi && tesko.ples < lako.ples && tesko.srca < lako.srca && tesko.srca >= 2);
  assert.equal(P.razinaEkipe([10, 20]), 15);
  const n = (o) => P.nagrada({ razina: 10, izazov: 0, zvj: 2, n: 2, ...o }).xp;
  assert.ok(n({ razina: 30 }) > n({}) && n({ izazov: 4 }) > n({}) && n({ zvj: 3 }) > n({}) && n({ n: 5 }) > n({}) && n({ danas: 3 }) < n({}));
});

test('lanac svjetla traži dovoljno blizu svakog u nizu', () => {
  const a = { x: 0, z: 0 };
  const b = { x: 12, z: 0 };
  assert.ok(P.lanac(a, b, [{ x: 4, z: 0 }, { x: 8, z: 0 }], 4.2));
  assert.equal(P.lanac(a, b, [{ x: 4, z: 0 }], 4.2), null);
});

// ------------------------------------------------------------------ predvorje i ekipe
async function server(n) {
  const host = new GameHost({ store: {}, onSave() {} });
  host.staniOtkucaj();
  const psi = ['roxy', 'balto', 'moj', 'moj', 'moj', 'moj', 'moj'];
  const ig = [];
  for (let i = 0; i < n; i++) {
    const out = [];
    const link = { send: (m) => out.push(structuredClone(m)), close() {} };
    const c = host.connect(link);
    host.receive(c, { t: 'join', name: `Igrac${i}`, dogId: psi[i] });
    ig.push({ c, out, zadnja: (t) => out.filter((m) => m.t === t).at(-1), salji: (m) => host.receive(c, m) });
  }
  await new Promise((r) => setTimeout(r, 5));
  return { host, ig };
}

test('predvorje: ekipa čeka zadani broj pasa, odbroji i krene s istim sjemenom', async () => {
  const { host, ig } = await server(4);
  try {
    const [a, b, c, d] = ig;
    [10, 20, 30].forEach((lv, i) => ig[i].salji({ t: 'state', x: 0, y: 0, z: 0, ry: 0, anim: 'idle', region: 'predvorje', lv }));
    a.salji({ t: 'ekipa', a: 'stvori', vrsta: 'oblaci', zeli: 3, izazov: 1 });
    const id = d.zadnja('ekipe').list[0].id;
    b.salji({ t: 'ekipa', a: 'udi', id });
    b.salji({ t: 'ekipa', a: 'spreman', v: true });
    host.tick();
    assert.equal(d.zadnja('ekipe').list[0].stanje, 'ceka', 'čeka trećeg');
    c.salji({ t: 'ekipa', a: 'udi', id });
    a.salji({ t: 'ekipa', a: 'kreni' });
    assert.match(a.zadnja('ekipa_info').text, /spremni/);
    c.salji({ t: 'ekipa', a: 'spreman', v: true });
    host.tick();
    const e = d.zadnja('ekipe').list[0];
    assert.equal(e.stanje, 'odbrojava');
    assert.equal(e.razina, 20);
    host.ekipe.tik(Date.now() + ODBROJ_MS + 10);
    const start = [a, b, c].map((p) => p.zadnja('pohod_start'));
    assert.ok(start.every((s) => s && s.seed === start[0].seed && s.razina === 20 && s.vrsta === 'oblaci'));
    assert.equal(d.zadnja('pohod_start'), undefined);
    // tuđa ekipa ih ne vidi u svojoj tamnici: primjerak putuje sa stanjem igrača
    a.salji({ t: 'state', x: 0, y: 0, z: 0, ry: 0, anim: 'idle', region: 'pohod', lv: 10 });
    host.tick();
    assert.equal(d.zadnja('state').players.find((p) => p.name === 'Igrac0').inst, start[0].inst);
  } finally {
    host.stop();
  }
});

test('ekipa: sam ne može krenuti, vođa odlazi, izbacivanje, najviše šest', async () => {
  const { host, ig } = await server(7);
  try {
    const lista = () => ig[6].zadnja('ekipe').list;
    ig[0].salji({ t: 'ekipa', a: 'stvori' });
    ig[0].salji({ t: 'ekipa', a: 'kreni' });
    assert.match(ig[0].zadnja('ekipa_info').text, /još jedan pas/);
    const id = lista()[0].id;
    for (let i = 1; i < 6; i++) ig[i].salji({ t: 'ekipa', a: 'udi', id });
    ig[6].salji({ t: 'ekipa', a: 'udi', id });
    assert.match(ig[6].zadnja('ekipa_info').text, /puna/);
    assert.equal(new Set(lista()[0].clanovi.map((c) => c.boja)).size, 6);
    ig[1].salji({ t: 'ekipa', a: 'izbaci', id: ig[2].c.player.id });
    assert.equal(lista()[0].clanovi.length, 6, 'samo vođa izbacuje');
    ig[0].salji({ t: 'ekipa', a: 'izbaci', id: ig[2].c.player.id });
    assert.equal(lista()[0].clanovi.length, 5);
    ig[0].salji({ t: 'ekipa', a: 'izadi' });
    assert.equal(lista()[0].vodja, ig[1].c.player.id);
    for (const i of [1, 3, 4, 5]) host.disconnect(ig[i].c, true);
    assert.equal(lista().length, 0, 'prazna ekipa nestaje');
  } finally {
    host.stop();
  }
});

test('kad treći ode nakon pohoda, ekipa ne čeka zamjenu; prije prvog pohoda i dalje čeka', async () => {
  const { host, ig } = await server(3);
  try {
    const e = () => [...host.ekipe.map.values()][0];
    const spremni = (...l) => l.forEach((q) => q.salji({ t: 'ekipa', a: 'spreman', v: true }));
    const [a, b, c] = ig;
    a.salji({ t: 'ekipa', a: 'stvori', zeli: 3 });
    for (const q of [b, c]) q.salji({ t: 'ekipa', a: 'udi', id: e().id });
    c.salji({ t: 'ekipa', a: 'izadi' });
    spremni(b);
    host.ekipe.tik();
    assert.equal(e().stanje, 'ceka', 'vođa je tražio tri psa');
    c.salji({ t: 'ekipa', a: 'udi', id: e().id });
    spremni(c);
    host.ekipe.tik();
    host.ekipe.tik(Date.now() + ODBROJ_MS + 10);
    assert.equal(e().stanje, 'igra');
    c.salji({ t: 'ekipa', a: 'izadi' });
    assert.equal(e().zeli, 2);
    b.salji({ t: 'ekipa', a: 'izadi' });
    assert.equal(e().zeli, 2, 'zadnji pas ne kreće sam od sebe');
  } finally {
    host.stop();
  }
});

test('pukla veza: pas ostaje u ekipi i vraća se u istu tamnicu', async () => {
  const { host, ig } = await server(2);
  try {
    const [a, b] = ig;
    a.salji({ t: 'ekipa', a: 'stvori', zeli: 2 });
    b.salji({ t: 'ekipa', a: 'udi', id: b.zadnja('ekipe').list[0].id });
    b.salji({ t: 'ekipa', a: 'spreman', v: true });
    host.ekipe.tik();
    host.ekipe.tik(Date.now() + ODBROJ_MS + 10);
    const { inst } = b.zadnja('pohod_start');
    const nastavak = b.zadnja('joined').nastavak;
    host.disconnect(b.c);
    const out = [];
    const c2 = host.connect({ send: (m) => out.push(m), close() {} });
    host.receive(c2, { t: 'join', name: 'Igrac1', dogId: 'balto', nastavak });
    await new Promise((r) => setTimeout(r, 5));
    assert.equal(out.find((m) => m.t === 'pohod_start')?.inst, inst);
  } finally {
    host.stop();
  }
});
