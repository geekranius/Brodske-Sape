// „Što je novo”: povratnik ga vidi jednom, novi igrač nikad, i ne prekida ništa što igrač radi.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { sviSvjetovi } from './pomoc/svjetovi.mjs';

const { worlds, js } = await sviSvjetovi();
const N = await js('novosti.js');
const { TAMNICE_SPECS } = await js('razine.js');
const { NPC_BY_ID } = await js('content.js');
const LJETO = Date.parse('2026-07-01T10:00:00Z');
const BADNJAK = Date.parse('2026-12-24T10:00:00Z');
const ulazi = TAMNICE_SPECS.filter((s) => s.entrance.region === 'divljina').map((s) => ({ id: s.id, ime: s.name, ...(s.entrance.out || s.entrance) }));

test('povratnik dobije najviše pet stvari, samo ono što još nije probao', () => {
  const l = N.zaPovratnika({}, { zadnjiPut: LJETO, razina: 12, sad: BADNJAK });
  assert.equal(l.length, N.NAJVISE);
  assert.ok(l.some((n) => n.id === 'zagreb'), 'najveća novost je među prvima');
  assert.ok(!l.some((n) => n.id === 'zvijezde'), 'priča za 28. razinu ne zbunjuje mlađeg psa');
  assert.ok(N.zaPovratnika({ flags: { visitedBasne: true, visitedZagreb: true }, docek: { docekao: true }, igrice: { skrivaca: { wins: 2 } }, pohodi: { najam: { grom: 1 }, dub: { led: 1 } } }, { razina: 30, sad: BADNJAK }).some((n) => n.id === 'zvijezde'));
  const znalac = { dogadanja: { vrste: { bor: 1 } }, trgovci: { posjeceno: ['more'] }, quests: { dv_vlak: { status: 'done' } } };
  assert.ok(!N.zaPovratnika(znalac, { sad: BADNJAK }).some((n) => ['dogadanja', 'trgovci', 'vlakic'].includes(n.id)));
  assert.ok(!N.sveNovosti(LJETO).some((n) => n.id === 'bozic'), 'Božić se ne spominje ljeti');
});

test('prikazano se pamti i preživi spremanje, a kasnija novost opet dođe', () => {
  const p = JSON.parse(JSON.stringify({ novosti: { do: N.NAJNOVIJE } }));
  assert.equal(N.zaPovratnika(p, { sad: BADNJAK }).length, 0);
  assert.ok(N.zaPovratnika({ novosti: { do: N.NAJNOVIJE - 1 }, flags: { visitedVinogorje: true, visitedPapuk: true, visitedDivljina: true } }, { razina: 6, sad: BADNJAK }).length > 0);
  for (const s of [null, {}, { do: 'x' }, 5]) assert.equal(N.popraviNovosti(s), null);
});

test('svaki put vodi na slobodno mjesto koje postoji', () => {
  for (const n of N.NOVO) {
    const c = n.kamo({}, { kraj: 'brod', x: 0, z: 0 }, ulazi);
    assert.ok(c.tko && worlds[c.kraj], n.id);
    assert.ok(Number.isFinite(c.x) && Number.isFinite(c.z), n.id);
    assert.ok(n.korak && n.opis.length < 110, `${n.id}: kratko i jasno`);
    const lik = Object.values(NPC_BY_ID).some((x) => x.x === c.x && x.z === c.z);
    if (!lik) assert.ok(!worlds[c.kraj].isBlocked(c.x, c.z, 0.4), `${n.id}: cilj je u prepreci`);
  }
  const sve = Object.fromEntries(ulazi.slice(1).map((u) => [u.id, { firstDone: true }]));
  assert.equal(N.NOVO.find((n) => n.id === 'tamnice').kamo({ tamnice: sve }, { kraj: 'brod' }, ulazi).tko, ulazi[0].ime);
});

const igra = (extra = {}) => {
  const g = {
    progress: { lastPos: null }, novak: false, levelInfo: { level: 10 }, started: true, traveling: false, region: 'brod', grounded: true, swimming: false,
    pos: { x: 0, z: 0 }, vel: { x: 0, z: 0 }, keys: new Set(), putokaz: null, spremljeno: 0, saveSoon() { this.spremljeno++; }, updateTracker() {},
    ui: { modalOpen: false, dialogueOpen: false, chatOpen: false, toast(t) { g.poruka = t; }, closeModal() {}, showModal() {}, rod: (s) => s },
    vodiMe(id) { this.putokaz = id; }, ...extra,
  };
  g.novosti = new N.Novosti(g, { zadnjiPut: LJETO, ulazi });
  g.prikaza = 0;
  g.novosti.crtaj = () => g.prikaza++;
  g.sekundi = (s) => { for (let i = 0; i < s * 10; i++) g.novosti.update(0.1); };
  return g;
};

test('pokaže se jednom, tek kad pas mirno stoji', () => {
  const g = igra();
  const smetnje = [
    () => { g.ui.dialogueOpen = true; }, () => { g.ui.modalOpen = true; }, () => { g.ui.chatOpen = true; }, () => { g.keys.add('KeyW'); },
    () => { g.moci = { natjecanje: () => true }; }, () => { g.koraci = { nosi: {} }; }, () => { g.zvijezde = { moj: {} }; }, () => { g.dogadanja = { pomaze: true }; },
    () => { g.region = 'labirint'; }, () => { g.vlak = { sjedim: {} }; }, () => { g.vel.x = 3; }, () => { g.traveling = true; },
  ];
  const cisto = () => { Object.assign(g.ui, { dialogueOpen: false, modalOpen: false, chatOpen: false }); g.keys.clear(); Object.assign(g, { moci: null, koraci: null, zvijezde: null, dogadanja: null, region: 'brod', vlak: null, traveling: false }); g.vel.x = 0; };
  for (const s of smetnje) {
    s();
    g.sekundi(10);
    assert.equal(g.prikaza, 0, String(s));
    cisto();
  }
  assert.equal(g.spremljeno, 0);
  g.sekundi(3);
  assert.equal(g.prikaza, 1);
  assert.equal(g.spremljeno, 1);
  g.sekundi(30);
  assert.equal(g.prikaza, 1);
  const opet = igra({ progress: JSON.parse(JSON.stringify(g.progress)) });
  opet.sekundi(30);
  assert.equal(opet.prikaza, 0);
});

test('novi igrač ga ne vidi, ni kasnije', () => {
  const g = igra({ novak: true });
  g.sekundi(30);
  assert.equal(g.prikaza, 0);
  g.novak = false;
  g.sekundi(30);
  assert.equal(g.prikaza, 0);
  assert.equal(g.progress.novosti.do, N.NAJNOVIJE);
});

test('strelica vodi do mjesta i ugasi se kad pas stigne ili odabere nešto drugo', () => {
  const g = igra({ region: 'divljina', pos: { x: 200, z: 200 } });
  g.novosti.vodi('vlakic');
  assert.equal(g.putokaz, 'novo:vlakic');
  assert.equal(g.novosti.vodic().kraj, 'divljina');
  g.sekundi(1);
  assert.ok(g.novosti.vodic());
  Object.assign(g.pos, { x: NPC_BY_ID.dv_franjo.x + 2, z: NPC_BY_ID.dv_franjo.z });
  g.sekundi(1);
  assert.equal(g.putokaz, null);
  assert.equal(g.novosti.vodic(), null);
  assert.match(g.poruka.title, /Franjo/);
  Object.assign(g.pos, { x: 200, z: 200 });
  g.novosti.vodi('vlakic');
  g.putokaz = 'neki_quest';
  g.sekundi(1);
  assert.equal(g.novosti.vodic(), null);
  assert.equal(g.putokaz, 'neki_quest');
});

test('prozor je u stranici, a izbornik ga otvara', () => {
  const c = (f) => fs.readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8');
  assert.match(c('index.html'), /id="novostiModal"[\s\S]*id="novostiBody"/);
  assert.match(c('js/ui.js'), /'novostiModal'/);
  assert.match(c('js/izbornik.js'), /data-izb="novosti"[\s\S]*novosti\?\.otvori\(\)/);
});
