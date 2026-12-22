// Napadači u Divljini: svaki ima obranu koja stvarno radi, a tko se ne brani izgubi samo malo.
// Bot-pas igra svaki susret na ravnom polju: jednom se brani kako piše, jednom stoji ili hoda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const N = await js('napadaci-podaci.js');
const M = await js('napadaci-modeli.js');
const T = await js('divljina-teren.js');
const P = await js('gradnja-podaci.js');
const L = await js('gradnja-logika.js');
const { ALL_QUESTS, ACHIEVEMENTS } = await js('content.js');
const W = worlds.divljina;
const DT = 1 / 30;

/** Odigra susret. igra(pas, s, t) pomiče psa i smije vratiti 'lavez'. Vraća popis događaja. */
function odigraj(tip, igra, { slobodno = () => true, opts, sek = 70, start = { x: 0, z: -20 } } = {}) {
  const s = N.noviSusret(tip, start.x, start.z, opts);
  const pas = { x: 0, z: 0, y: 0, ry: 0, vx: 0, vz: 0, brzina: 0, doskok: false, zavija: false };
  const ev = [];
  for (let t = 0; t < sek; t += DT) {
    const px = pas.x;
    const pz = pas.z;
    pas.doskok = false;
    pas.zavija = false;
    if (igra(pas, s, t) === 'lavez') {
      const r = N.lavezNa(s, pas, 1);
      if (r !== 'nista') ev.push(`lavez:${r}`);
    }
    pas.vx = (pas.x - px) / DT;
    pas.vz = (pas.z - pz) / DT;
    pas.brzina = Math.hypot(pas.vx, pas.vz);
    for (const e of N.korakSusreta(s, DT, { pas, slobodno, skrov: { x: 40, z: 40 } })) ev.push(e.nacin ? `${e.e}:${e.nacin}` : e.e);
    assert.ok(Number.isFinite(s.x + s.z + s.y + s.ry), `${tip}: položaj nije broj`);
    if (ev.includes('kraj')) return ev;
  }
  assert.fail(`${tip}: susret nikad ne završi (${ev.join(', ')})`);
}
const prema = (pas, s) => Math.atan2(s.x - pas.x, s.z - pas.z);
const hodaj = (pas, a, v) => {
  pas.ry = a;
  pas.x += Math.sin(a) * v * DT;
  pas.z += Math.cos(a) * v * DT;
};
const imaKradju = (ev) => ev.includes('ukrao') || ev.includes('razbacao');
const svake = (t, s) => Math.floor(t / s) !== Math.floor((t - DT) / s);

// pas koji radi točno ono što piše na vrhu ekrana
const OBRANA = {
  lisac: [(p, s) => { p.ry = prema(p, s); }, 'obranjen:pogled'],
  svraka: [(p, s) => { if (s.stanje === 'cilja' && Math.hypot(p.x - s.cilj.x, p.z - s.cilj.z) < 3) hodaj(p, 1, 5); }, 'obranjen:izmicanje'],
  vepar: [(p, s) => { if (s.stanje === 'juris') hodaj(p, s.ry + Math.PI / 2, 4.3); }, 'obranjen:izmicanje'],
  gusak: [(p, s, t) => { p.ry = prema(p, s); return Math.hypot(p.x - s.x, p.z - s.z) < 9 && svake(t, 0.6) ? 'lavez' : ''; }, 'lavez:obranjen'],
  blatko: [(p, s, t) => { p.doskok = svake(t, 0.75); p.y = p.doskok ? 0 : 0.7; }, 'obranjen:skok'],
  vihor: [() => {}, 'obranjen:mir'],
  grudvas: [(p, s) => { hodaj(p, prema(p, s) + (s.grudva ? 0.5 : 0), 4.3); }, 'obranjen:hrabrost'],
  pjescanko: [(p) => { hodaj(p, 0, 1.6); }, 'obranjen:tisina'],
  cikavac: [(p, s, t) => { p.zavija = t > 4; }, 'obranjen:zavijanje'],
};
// pas koji ne radi ništa (ili upravo ono što ne treba)
const KRIVO = {
  lisac: (p, s) => { p.ry = prema(p, s) + Math.PI; },
  svraka: () => {}, vepar: () => {}, gusak: () => {}, blatko: () => {}, cikavac: () => {},
  grudvas: () => {},
  vihor: (p, s, t) => { hodaj(p, t, 3); },
  pjescanko: (p, s, t) => { hodaj(p, t, 4.3); },
};

test('svaki otimač ima obranu koja radi, a uputa na ekranu je dovoljna', () => {
  for (const id of N.OTIMACI_IDS) {
    assert.ok(OBRANA[id], `${id}: test nema obranu`);
    const [igra, ocekujem] = OBRANA[id];
    const ev = odigraj(id, igra);
    assert.ok(ev.includes(ocekujem), `${id}: ${ev.join(', ')}`);
    assert.ok(!imaKradju(ev), `${id}: ukrao je iako se pas branio (${ev.join(', ')})`);
  }
});

test('tko se ne brani, nešto izgubi, a otimač uvijek ode', () => {
  for (const id of N.OTIMACI_IDS) {
    const ev = odigraj(id, KRIVO[id]);
    assert.ok(imaKradju(ev), `${id}: nije opasan (${ev.join(', ')})`);
  }
});

test('od svakoga se može pobjeći trkom', () => {
  for (const id of N.OTIMACI_IDS) {
    let bjezi = 0;
    for (let i = 0; i < 8; i++) {
      const smjer = i * 0.785;
      const ev = odigraj(id, (p) => { hodaj(p, smjer, 8.4); }, { start: { x: Math.sin(smjer + Math.PI) * 20, z: Math.cos(smjer + Math.PI) * 20 } });
      if (!imaKradju(ev)) bjezi++;
    }
    assert.equal(bjezi, 8, `${id}: trk ne pomaže`);
  }
});

test('vepar: udari u stablo i odustane, a skok preko njega vrijedi kao izmicanje', () => {
  const stablo = (x, z) => Math.hypot(x, z - 4) > 0.8;
  const ev = odigraj('vepar', (p, s) => { if (s.stanje === 'juris' && p.x < 2) hodaj(p, Math.PI / 2, 5); }, { slobodno: stablo });
  assert.ok(ev.includes('udar') && ev.includes('obranjen:stablo'), ev.join(', '));
  const skok = odigraj('vepar', (p, s) => { p.y = s.stanje === 'juris' ? 1 : 0; });
  assert.ok(!imaKradju(skok), skok.join(', '));
});

test('lavež: vraća plijen od svakoga tko bježi, gusak traži da ga gledaš, vepar i vihor se ne boje', () => {
  for (const id of N.OTIMACI_IDS.filter((x) => !N.OTIMACI[x].razbaca)) {
    const ev = odigraj(id, (p, s, t) => (s.stanje === 'bjezi' ? 'lavez' : KRIVO[id](p, s, t)));
    assert.ok(ev.includes('lavez:vratio') && !ev.includes('utekao'), `${id}: ${ev.join(', ')}`);
  }
  const g = N.noviSusret('gusak', 0, -5);
  assert.equal(N.lavezNa(g, { x: 0, z: 0, ry: 0 }, 1), 'okreni');
  assert.equal(N.lavezNa(g, { x: 0, z: 0, ry: Math.PI }, 3), 'obranjen');
  for (const id of ['vepar', 'vihor']) assert.equal(N.lavezNa(N.noviSusret(id, 0, 5), { x: 0, z: 0, ry: 0 }, 3), 'nista');
  // lavež prijatelja pomaže i kad ne znamo kamo gleda
  assert.equal(N.lavezNa(N.noviSusret('gusak', 0, 5), null, 1), 'ustuknuo');
});

test('užina: otimač jede i ode bez plijena, a prijatelj nosi dar', () => {
  for (const id of N.OTIMACI_IDS) {
    const t = N.OTIMACI[id];
    for (const k of [...t.voli, ...Object.keys(t.dar)]) assert.ok(P.RESURSI[k], `${id}: nepoznat resurs ${k}`);
    if (!t.voli.length) continue;
    let dao = false;
    const ev = odigraj(id, (p, s) => { if (!dao && Math.hypot(p.x - s.x, p.z - s.z) < N.UZINA_M) dao = N.ponudiUzinu(s); });
    assert.ok(ev.includes('pojeo') && !imaKradju(ev), `${id}: ${ev.join(', ')}`);
    const dar = odigraj(id, () => {}, { opts: { prijatelj: true } });
    assert.ok(dar.includes('dar') && !imaKradju(dar), `${id}: ${dar.join(', ')}`);
  }
});

test('gubitak je malen: do 20 kostiju ili 6 stvari, a mali pas zadrži što mu treba', () => {
  for (const id of N.OTIMACI_IDS) {
    for (const kosti of [0, 3, 40, 5000]) {
      for (const pocetno of [{}, { grancica: 4, travka: 3 }, { grancica: 12, hrast: 90, kamen: 40 }]) {
        const res = { ...pocetno };
        const p = N.uzmiPlijen(id, kosti, res);
        assert.ok(p.kosti >= 0 && p.kosti <= N.NAJVISE_KOSTI && p.kosti <= kosti, `${id} kosti ${p.kosti}/${kosti}`);
        assert.ok(L.ukupno(p.res) <= N.NAJVISE_RES);
        for (const k of Object.keys(pocetno)) {
          assert.equal((res[k] || 0) + (p.res[k] || 0), pocetno[k], 'ništa ne nestaje');
          assert.ok((p.res[k] || 0) <= Math.max(1, pocetno[k] * 0.1), `${id}: previše ${k}`);
        }
        if (kosti <= 3 && !pocetno.hrast) assert.ok(N.praznoJe(p), 'psu početniku se ništa ne uzima');
      }
    }
  }
});

test('stanje: stari i pokvareni napredak se popravi, a skrovište preživi spremanje', () => {
  assert.deepEqual(N.popraviNapadace(undefined), { sreo: {}, obrana: {}, prijatelj: {}, skrov: {} });
  const s = N.popraviNapadace({ sreo: { lisac: 2, x: 5 }, prijatelj: { lisac: 3 }, skrov: { s0_1: { kosti: 4, res: { hrast: 2, y: -1 } }, '<b>': { kosti: 9 }, 's1_-1': {} } });
  assert.deepEqual(s, { sreo: { lisac: 2 }, obrana: {}, prijatelj: { lisac: 3 }, skrov: { s0_1: { kosti: 4, res: { hrast: 2 } } } });
  assert.ok(N.jePrijatelj(s, 'lisac') && !N.jePrijatelj(s, 'vepar'));
  const st = L.popraviStanje({ napadaci: s });
  assert.deepEqual(N.popraviNapadace(JSON.parse(JSON.stringify(st.napadaci))), s, 'spremanje Divljine zadrži napadače');
});

test('skrovišta: na slobodnom su, blizu svakog kraja i ista kod svih', () => {
  const svi = N.skrovistaOko(0, 0, 330);
  assert.ok(svi.length >= 6, `samo ${svi.length} skrovišta`);
  for (const s of svi) {
    assert.ok(!T.parcelaAt(s.x, s.z), `${s.id} je na parceli`);
    assert.ok(!W.isWater(s.x, s.z), `${s.id} je u vodi`);
    assert.ok(!W.isBlocked(s.x, s.z, 1.2, W.groundHeight(s.x, s.z)), `${s.id} (${s.x}, ${s.z}) je u prepreci`);
    assert.equal(N.skrovisteId(s.id), s);
    assert.ok(N.opasnostKraja(s.kraj) > 0);
  }
  for (const p of T.PARCELE) {
    const s = N.najblizeSkroviste(p.x, p.z);
    assert.ok(s && Math.hypot(s.x - p.x, s.z - p.z) < 200, `parcela ${p.id + 1} nema skrovište u blizini`);
  }
  assert.equal(N.strana(0, 0, 0, -10), 'sjeverno');
  assert.equal(N.strana(0, 0, 10, 0), 'istočno');
});

test('svaki kraj ima otimače, a isti ne dolazi dvaput zaredom', () => {
  for (const p of T.PREDJELI) {
    const l = N.PO_PREDJELU[p.id];
    assert.ok(l, `${p.id} nema popis otimača`);
    for (const id of l) assert.ok(N.OTIMACI[id], `${p.id}: ${id}`);
    if (!l.length) {
      assert.equal(N.odaberiOtimaca(p.id, null), null);
      continue;
    }
    for (let i = 0; i < 20; i++) assert.notEqual(N.odaberiOtimaca(p.id, l[0]), new Set(l).size > 1 ? l[0] : null);
  }
  assert.ok(N.OTIMACI[N.odaberiOtimaca('nepoznat kraj', null)]);
  assert.equal(N.razmakSusreta(0), Infinity);
  assert.ok(N.razmakSusreta(3, () => 0) >= 40, 'između dva susreta ima mira');
});

// ---------------------------------------------------------------- gosti na parceli
function odigrajGosta(tip, { cilj = { x: 0, z: 0, key: 'a' }, svjetla = [], odbija = [], slobodno = () => true, laj = () => false } = {}) {
  const s = N.noviGost(tip, 0, -34);
  const ev = [];
  for (let t = 0; t < 140; t += DT) {
    if (laj(s, t)) ev.push(`lavez:${N.lavezNaGosta(s)}`);
    for (const e of N.korakGosta(s, DT, { dom: { x: 0, z: 0 }, cilj: () => cilj, svjetla, odbija, slobodno })) ev.push(e.e);
    if (ev.includes('kraj')) return ev;
  }
  assert.fail(`${tip}: gost nikad ne ode (${ev.join(', ')})`);
}
const kutija = (x, z) => !(Math.abs(x) < 4 && Math.abs(z) < 4 && (Math.abs(x) > 3.6 || Math.abs(z) > 3.6)); // zatvoren zid

test('gosti: bez obrane dođu do cilja, a lavež, strašilo i zid ih zaustave', () => {
  for (const id of N.GOSTI_IDS) {
    assert.ok(odigrajGosta(id).includes('utekao'), `${id} nije došao do cilja`);
    const l = odigrajGosta(id, { laj: (s, t) => Math.hypot(s.x, s.z) < 12 && svake(t, 0.6) });
    assert.ok(l.includes('lavez:obranjen') && !l.includes('ukrao'), `${id}: ${l.join(', ')}`);
    const v = odigrajGosta(id, { laj: (s) => s.nosi });
    assert.ok(v.includes('lavez:vratio') && !v.includes('utekao'), `${id}: ${v.join(', ')}`);
    const o = odigrajGosta(id, { odbija: [{ x: 1, z: 0, r: 3.5 }] });
    assert.ok(o.includes('zasticeno') && !o.includes('ukrao'), `${id}, strašilo: ${o.join(', ')}`);
    assert.ok(!odigrajGosta(id, { cilj: null }).includes('ukrao'));
  }
  assert.ok(!odigrajGosta('jazavac', { slobodno: kutija }).includes('ukrao'), 'jazavac je prošao kroz zid');
  assert.ok(odigrajGosta('kuna', { slobodno: kutija }).includes('ukrao'), 'kuna se penje preko zida');
  assert.ok(!odigrajGosta('kuna', { svjetla: [{ x: 0, z: 1, r: 4 }] }).includes('ukrao'), 'kuna se boji svjetla');
});

test('gosti dolaze danju, malo ih je i rastu polako', () => {
  for (let k = 0; k < 60; k++) {
    const v = N.vrijemeGostiju(k);
    assert.ok(v >= 100 && v < T.DAN.dan * 0.8, `krug ${k}: ${v}`);
  }
  assert.equal(N.brojGostiju(10, 1), 1);
  assert.ok(N.brojGostiju(1000, 50) <= 4);
});

test('modeli, quest i postignuća napadača postoje i tekst kaže što učiniti', () => {
  for (const id of [...N.OTIMACI_IDS, ...N.GOSTI_IDS]) {
    assert.ok(M.MODELI_IDS.includes(id), `${id} nema model`);
    const m = M.modelNapadaca(id);
    for (const stanje of ['prilazi', 'cilja', 'juris', 'vrti', 'jede', 'bjezi', 'odlazi']) m.userData.update(DT, 1.3, { hoda: true, stanje, k: 0.5 });
    const T1 = N.OTIMACI[id] || N.GOSTI[id];
    assert.ok(T1.obrana.length > 15 && T1.icon && T1.name);
    assert.ok(!/\bubi|napadni|udari ga|ozlijedi/i.test(`${T1.obrana} ${T1.opis || ''}`), `${id}: tekst nije za djecu`);
  }
  const q = ALL_QUESTS.find((x) => x.id === 'dv_lopovi');
  assert.ok(q && q.steps.every((s) => s.how));
  for (const id of ['dv_svi_lopovi', 'dv_prijatelj']) assert.ok(ACHIEVEMENTS.some((a) => a.id === id));
});
