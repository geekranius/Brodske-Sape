// Deset tamnica Divljine: raspored zagonetki u svakoj. Pogon je tamnica.js, mehanike su u
// tamnica-mehanike.js, izgled u tamnice-divljine-teme.js, a imena, questovi i nagrade u
// tamnice-divljine-podaci.js. Svaka ima tri dvorane (vrata na z = -16 i z = -42) i škrinju na
// kraju. Sve može proći i jedan pas, a tests/tamnice-divljine.test.mjs to provjerava.
import * as THREE from 'three';
import { DVT, DVT_PO_ID, DVT_ZONES, DVT_SPAWN, DVT_ZMIN, DVT_IDS, KLJUC_TREBA, brojSkrinja } from './tamnice-divljine-podaci.js';
import { slozi, zrake, krijesnice, vjetar, plima, medvjed, skupi, melodija, nevidljiviPut, setaci, klizniLed } from './tamnica-mehanike.js';
import { TEME_DV, UKRASI, ulazProp, zid } from './tamnice-divljine-teme.js';
import { shuffle, spriteOf, glyphTexture } from './tamnica.js';

const lam = (c, e = 0) => new THREE.MeshLambertMaterial({ color: c, emissive: e });
const Z1 = -16;
const Z2 = -42;
const SOBA_A = { x1: -11.5, x2: 11.5, z1: -15.4, z2: 9.4 };
const SOBA_B = { x1: -11.5, x2: 11.5, z1: -41.4, z2: -16.6 };
const SOBA_C = { x1: -11.5, x2: 11.5, z1: -69.4, z2: -42.6 };

/**
 * Zajednički dio svake tamnice. d: { tema, kljuc (ime ukrasa), vrata: [g1, g2], natpisi, savjeti,
 * skrinja, uvjet, uvjetTekst, ... } i dijelovi spec-a (crates, plates, readables…).
 */
function tamnica(id, d, ...mehanike) {
  const t = DVT_PO_ID[id];
  const vrsta = ['bars', 'gate', 'stone', 'ice'].includes(d.vrstaVrata) ? d.vrstaVrata : 'stone';
  const vrata = (gid, z, flag, v) => ({
    id: gid, z, flag, w: v.w || 4, kind: v.cond ? vrsta : 'open', glyph: t.p.toUpperCase().slice(1), cond: v.cond, hold: v.hold,
    toast: v.cond ? { icon: '🚪', title: v.title || 'Vrata su otvorena!', text: v.text || 'Put dalje je slobodan.' } : undefined,
  });
  const { vrata: vr, dekor, ...ostalo } = d;
  const C = d.chest || { x: 0, z: -65 };
  return slozi({
    ...ostalo,
    id, name: t.name, short: t.name, icon: t.icon, theme: d.tema || TEME_DV[t.ulaz], quest: id, open: true,
    zMax: 24, zMin: DVT_ZMIN, zones: DVT_ZONES[id], spawn: DVT_SPAWN,
    entrance: { ...t.entrance, prompt: `uđi: ${t.name}` },
    enterText: `Ulaziš: ${t.name}…`, exitText: 'Vraćaš se u Divljinu…', exitIcon: '🌲', exitQuestion: 'Želiš li natrag u Divljinu?',
    lockedText: '', travelLines: [t.name], chestName: `Škrinja: ${t.name}`,
    flags: { enter: t.flags.enter, chest: t.flags.chest },
    rules: { heavySnaga: 7, pamet: 7, seqNjuh: 7 },
    rewards: { first: t.nagrada, daily: { bones: Math.round(t.nagrada.bones * 0.4), xp: Math.round(t.nagrada.xp * 0.4) } },
    ach: { done: id, coop: 'tamnica_coop', all: DVT_IDS, allId: 'dt_sve' },
    plaqueColors: ['#2a2018', '#c9a86a', '#ffe9b8'], mapBg: t.boja,
    rooms: [
      { zone: `${t.p}_ulaz`, z1: 10, plaque: `${t.name.toUpperCase()}\n${d.moto}` },
      ...t.sobe.map(([sid, ime], i) => ({ zone: `${t.p}_${sid}`, z1: [Z1, Z2, DVT_ZMIN + 0.6][i], plaque: `${ime.toUpperCase()}\n${d.natpisi[i]}`, hint: { icon: t.icon, title: ime, text: t.koraci[i][1].replace(', pa otvori škrinju', '') } })),
    ],
    gates: [{ id: 'ulaz', z: 10, w: 6, kind: 'open' }, vrata('g1', Z1, t.flags.g1, vr[0]), vrata('g2', Z2, t.flags.g2, vr[1])],
    chest: C,
    chestRequires: d.uvjet || (() => true),
    chestLocked: { icon: '🔒', title: 'Škrinja je zaključana', text: t.koraci[2][1] },
    exit: d.exit || { x: 8.5, z: -66, prompt: 'izlaz · natrag u Divljinu' },
    onReward: (m) => {
      const g = m.game;
      const n = brojSkrinja(g.progress);
      if (n >= 1) g.setFlag('dt_prva');
      if (n >= 3) g.setFlag('dt_tri');
      if (n >= KLJUC_TREBA && !g.progress.flags?.dt_kljuc) {
        g.setFlag('dt_kljuc');
        g.ui.toast({ icon: '💜', title: 'Srce Divljine se otvorilo!', text: 'Imaš svjetlo iz pet škrinja. Zadnja tamnica te čeka u Zlatnim dinama.', kind: 'quest' });
      }
    },
    tracker: t.sobe.map(([, ime], i) => ({ label: ime.toLowerCase(), done: (m) => (i < 2 ? m.gateOpen(`g${i + 1}`) || (!vr[i].cond && m.game.pos.z < [Z1, Z2][i]) : m.st.ch) })),
    decor: (ctx) => {
      UKRASI[t.ulaz]?.(ctx);
      dekor?.(ctx);
    },
    entranceProp: ulazProp(t, ULAZ_BOJE[t.ulaz]),
    entranceSignY: 5.6,
  }, ...mehanike);
}

const stapic = (g, x, y, z, r, h, boja, e = 0) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, h, 7), lam(boja, e));
  m.position.set(x, y, z);
  m.castShadow = true;
  g.add(m);
  return m;
};
const kristal = (g, x, z, s, boja, e, nagib = 0) => {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(s), lam(boja, e));
  m.scale.y = 2;
  m.position.set(x, s * 1.5, z);
  m.rotation.z = nagib;
  g.add(m);
};
const gljiva = (g, x, z, s, boja) => {
  stapic(g, x, s * 0.6, z, s * 0.25, s * 1.2, 0xf0e6d2);
  const k = new THREE.Mesh(new THREE.SphereGeometry(s * 0.7, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), lam(boja, 0x2a0818));
  k.position.set(x, s * 1.1, z);
  g.add(k);
};
const ULAZ_BOJE = {
  krijesnice: { kamen: 0x4d5a78, okvir: 0x6a7694, sjaj: 0xc8f58a },
  medvjed: { kamen: 0x7d6a56, okvir: 0x6b4a2e, sjaj: 0xffb347 },
  hrast: { kamen: 0x5c6a38, okvir: 0x6a4a2a, sjaj: 0xd8f07a, ukras: (g) => { stapic(g, 0, 4.6, -3, 1.3, 5, 0x5e4426); for (const [x, y, z, r] of [[0, 8, -3, 2.6], [-1.9, 7, -2.6, 1.7], [1.9, 7.1, -3.2, 1.8]]) { const k = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), lam(0x4f7a34)); k.position.set(x, y, z); k.castShadow = true; g.add(k); } } },
  zrcala: { kamen: 0x7a70a8, okvir: 0x9a8fd0, sjaj: 0xd0b0ff, ukras: (g) => { kristal(g, -4.6, -0.4, 0.8, 0xb59cff, 0x2f1f66, 0.25); kristal(g, 4.6, -0.6, 1, 0x8fe0ff, 0x14405a, -0.2); } },
  rudnik: { kamen: 0xa8623e, okvir: 0x6b4a2a, sjaj: 0xffc04a },
  hram: { kamen: 0x6f9a92, okvir: 0xd8ceaa, sjaj: 0x7fe8e0 },
  kula: { kamen: 0xb8ac88, okvir: 0xd8ceaa, sjaj: 0xeaf6ff, ukras: (g) => { stapic(g, 0, 5.4, -3, 1.5, 6, 0xc8bc98); const k = new THREE.Mesh(new THREE.ConeGeometry(2, 2, 9), lam(0x4f8fb0)); k.position.set(0, 9.4, -3); k.castShadow = true; g.add(k); } },
  vilinske: { kamen: 0x6e5078, okvir: 0xf0e6d2, sjaj: 0xff9ae0, ukras: (g) => { gljiva(g, -4.7, -0.3, 1.5, 0xe05ab0); gljiva(g, 4.8, -0.6, 1.1, 0xb070f0); } },
  ledenica: { kamen: 0xb8d4e2, okvir: 0xdff2fa, sjaj: 0x9fe8ff, ukras: (g) => { kristal(g, -4.6, -0.4, 0.7, 0xcff2ff, 0x1d4a5a, 0.2); kristal(g, 4.6, -0.5, 0.8, 0xcff2ff, 0x1d4a5a, -0.2); } },
  srce: { kamen: 0x5a4080, okvir: 0xd9b45a, sjaj: 0xd070ff, ukras: (g) => { kristal(g, -4.7, -0.3, 1, 0xffc94a, 0x5a3a00, 0.2); kristal(g, 4.7, -0.3, 1, 0xffc94a, 0x5a3a00, -0.2); } },
};

// ------------------------------------------------------------------ 1. Krijesnička špilja
const kLampioni = krijesnice({ id: 'kr', parovi: [
  { boja: 'zuta', x: -8, z: 5, lampion: { x: 8.5, z: -12 } },
  { boja: 'plava', x: 9, z: 1, lampion: { x: -8.5, z: -12 } },
  { boja: 'zelena', x: 0, z: -5, lampion: { x: 9.5, z: 7 } },
] });
const kPut = nevidljiviPut({ id: 'tp', z: -21.5, stupaca: 5, redova: 7, start: { x: 0, z: -19 }, kamen: { x: 5.5, z: -19 }, boja: 0x4a5a80, bojaBlata: 0x0d1424, toast: { icon: '🌑', title: 'Ups, praznina!', text: 'Šapa je propala u mrak, pa natrag na početak. Polja koja si već {prošao|prošla} ostaju svijetla.' } });
const ZVIJEZDE = [[-7, -57, 0.7], [6, -50, 0.95], [-3, -49, 1.2], [8, -58, 1.45], [2, -55, 1.7]];
const KRIJESNICE = tamnica('dt_krijesnice', {
  moto: 'tiho · ovdje i mrak svijetli', natpisi: ['krijesnica traži svoju boju', 'zapamti put svjetla', 'od najmanje do najveće'],
  vrata: [{ cond: (m) => kLampioni.gotovo(m), title: 'Špilja je zasvijetlila!' }, {}],
  seqs: [{ id: 'zv', by: 'touch', njuh: 6, items: ZVIJEZDE.map(([x, z, h], i) => ({ x, z, h, icon: '⭐', name: `zvijezda ${['najmanja', 'mala', 'srednja', 'velika', 'najveća'][i]}`, color: 0x8fa8ff })), nextText: 'Koja je malo veća?', wrongText: 'Počni od najmanje zvijezde.', doneToast: { icon: '🌟', title: 'Veliki pas svijetli!', text: 'Zviježđe je spojeno. Škrinja se otključala.' } }],
  readables: [{ x: -8.5, z: -45, icon: '🔭', title: 'Karta neba', prompt: 'pročitaj kartu neba', lines: ['Na zimskom nebu trči Veliki pas. U njemu je Sirius, najsjajnija zvijezda koju vidimo noću.', 'Dotakni zvijezde od najmanje do najveće i pas će zasvijetliti.'] }],
  uvjet: (m) => m.seqDone('zv'),
  dekor: (c) => { zid(c, -11.6, 0, -3.5, 0, 0x33416a); zid(c, 3.5, -8, 11.6, -8, 0x33416a); },
}, kLampioni, kPut);

// ------------------------------------------------------------------ 2. Medvjeđi brlog
const mMed = medvjed({ id: 'md', x: 0, z: -3, zona: { ...SOBA_A, z2: 8 }, start: { x: 0, z: 12.5 }, spava: 4.2, slusa: 2.4 });
const mLonci = skupi({ id: 'mm', icon: '🍯', ime: 'Lonac meda', zona: SOBA_A, stvari: [{ x: -9, z: -1 }, { x: 9, z: -3 }, { x: 0, z: -11 }], jos: 'Tiho do sljedećeg! Hodaj samo dok medvjed hrče.', sve: 'Imaš sva tri lonca. Vrata su se otvorila.' });
const mBalvani = setaci({ id: 'mb', start: { x: 0, z: -18.2 }, setaci: [
  { x1: -10, z1: -22, x2: 10, z2: -22, brzina: 4, look: 'balvan' },
  { x1: 10, z1: -27, x2: -10, z2: -27, brzina: 5, look: 'balvan', pomak: 6 },
  { x1: -10, z1: -32, x2: 10, z2: -32, brzina: 6, look: 'balvan', pomak: 13 },
  { x1: 10, z1: -37, x2: -10, z2: -37, brzina: 4.6, look: 'balvan', pomak: 3 },
] });
const CRTEZI = Array.from({ length: 12 }, (_, i) => ({ x: i % 2 ? 11.45 : -11.45, z: -46.5 - Math.floor(i / 2) * 3.6, y: 2 + (i % 3) * 0.7 }));
/** Koliko je riba danas nacrtano (3–8); ostalo su ptice. */
export function danasRiba(rand) {
  const r = rand('ribe');
  const n = 3 + Math.floor(r() * 6);
  return { n, ribe: new Set(shuffle(CRTEZI.map((_, i) => i), r).slice(0, n)) };
}
const MEDVJED = tamnica('dt_medvjed', {
  moto: 'ššš · netko spava', natpisi: ['kad sluša, stoj · kad hrče, hodaj', 'prođi iza balvana', 'koliko je riba na zidovima?'], vrstaVrata: 'gate',
  vrata: [{ cond: (m) => mLonci.gotovo(m), title: 'Med je tvoj, medvjed spava', text: 'Vrata su se tiho otvorila.' }, {}],
  switches: [
    { id: 'broj', kind: 'counter', x: -2.5, z: -59, states: 10, icon: '🐟', r: 0.6, solidH: 1.5, prompt: (v) => `brojilo riba: ${v} · [E] dodaj jednu` },
    { id: 'javi', kind: 'lever', x: 2.5, z: -59, prompt: 'povuci polugu · provjeri broj' },
  ],
  uvjet: (m) => !!m.st.x.ok,
  onReset: (m) => {
    m.ribe = danasRiba((k) => m.rand(k));
    m.crtezi?.forEach((s, i) => { s.material.map = glyphTexture(m.ribe.ribe.has(i) ? '🐟' : '🐦', '#ffffff', 'rgba(230,190,130,0.55)'); s.material.needsUpdate = true; });
  },
  build: (m) => {
    m.crtezi = CRTEZI.map((c) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ transparent: true, map: glyphTexture('🐟') }));
      p.position.set(c.x, c.y, c.z);
      p.rotation.y = c.x < 0 ? Math.PI / 2 : -Math.PI / 2;
      m.group.add(p);
      return p;
    });
  },
  onSwitch: (sw, m, local) => {
    if (sw.id !== 'javi' || !local) return;
    m.st.sw.javi = 0;
    m.send('t:javi', { v: 0 });
    if (m.st.x.ok) return;
    const b = m.sw('broj');
    if (b === m.ribe.n) {
      m.setX('ok', 1);
      m.game.audio?.success?.();
      m.game.ui.toast({ icon: '🐟', title: 'Točno prebrojeno!', text: 'Škrinja se otključala.' });
    } else m.game.ui.toast({ icon: '🐟', title: `${b}? Nije točno`, text: b > m.ribe.n ? 'Previše. Jesi li {brojao|brojala} i ptice?' : 'Premalo. Pogledaj oba zida, i gore i dolje.' });
  },
}, mMed, mLonci, mBalvani);

// ------------------------------------------------------------------ 3. Korijenje starog hrasta
const hZir = skupi({ id: 'hz', icon: '🌰', ime: 'Zlatni žir', zona: SOBA_A, stvari: [{ x: -9, z: 1 }, { x: 9, z: -5.2 }, { x: -9, z: -12 }, { x: 8, z: -13 }], sve: 'Sva četiri žira! Vrata su se otvorila.' });
const hJez = setaci({ id: 'hj', start: { x: 0, z: 12.5 }, setaci: [
  { x1: -10, z1: -3, x2: 10, z2: -3, brzina: 2.4, look: 'jez' },
  { x1: 0, z1: 7, x2: 0, z2: -1, brzina: 1.8, look: 'jez' },
  { x1: -9, z1: -9.5, x2: 9, z2: -9.5, brzina: 3, look: 'jez', pomak: 9 },
] });
const hPjesma = melodija({ id: 'hp', look: 'panj', vrata: 'g2', kamen: { x: 0, z: -21 }, runde: [3, 4, 5], zvona: [
  { x: -7.5, z: -26, boja: 0xe0b060, ime: 'najniži panj' }, { x: -2.7, z: -30, boja: 0xd0603c, ime: 'crveni panj' },
  { x: 2.7, z: -30, boja: 0x6fae4a, ime: 'zeleni panj' }, { x: 7.5, z: -26, boja: 0x5a9ad0, ime: 'plavi panj' },
] });
export const GNIJEZDO = { x1: -4, z1: -69, x2: 4, z2: -61, h: 2.5 };
const HRAST = tamnica('dt_hrast', {
  moto: 'pet stotina godina korijenja', natpisi: ['žirevi su iza korijenja', 'slušaj pa ponovi', 'niski sanduk, visoki sanduk, skok'], vrstaVrata: 'gate',
  vrata: [{ cond: (m) => hZir.gotovo(m), title: 'Vjeverice su otvorile vrata!' }, { cond: (m) => hPjesma.gotovo(m), title: 'Panjevi pjevaju!', text: 'Cijela pjesma je točna. Vrata su se otvorila.' }],
  ledges: [GNIJEZDO],
  crates: [{ id: 'niski', x: 6, z: -48, size: 1.3, h: 0.9 }, { id: 'visoki', x: -6, z: -54, size: 1.4, h: 1.7 }],
  resets: [{ x: 10, z: -45, crates: ['niski', 'visoki'] }],
  chest: { x: 0, z: -65.5 },
  dekor: (c) => {
    for (const w of [[-11.6, 4, -3.5, 4], [3.5, 0, 11.6, 0], [-11.6, -6, -3.5, -6], [3.5, -7, 11.6, -7]]) zid(c, ...w, 0x5e4426);
  },
}, hZir, hJez, hPjesma);

// ------------------------------------------------------------------ 4. Dvorana zrcala
export const zrZraka = zrake({ id: 'z1', vrata: 'g1', zona: SOBA_A, izvori: [{ x: -10, z: 6, dx: 1, dz: 0 }], mete: [{ x: -6, z: -13 }],
  zrcala: [{ id: 'a1', x: 4, z: 6 }, { id: 'a2', x: 4, z: -6 }, { id: 'a3', x: -6, z: -6 }, { id: 'a4', x: 9, z: -6 }] });
export const zrDvije = zrake({ id: 'z2', vrata: 'g2', zona: SOBA_B, boja: 0x9fe8ff,
  izvori: [{ x: -10, z: -20, dx: 1, dz: 0 }, { x: 10, z: -24, dx: -1, dz: 0 }], mete: [{ x: -8, z: -38 }, { x: 9, z: -34 }],
  zrcala: [{ id: 'b1', x: 0, z: -20 }, { id: 'b2', x: 0, z: -28 }, { id: 'b3', x: -8, z: -28 }, { id: 'b4', x: 4, z: -24 }, { id: 'b5', x: 4, z: -34 }] });
const DUGA = [['crvena', 0xe0402f, 5, -58], ['narančasta', 0xf08a2a, -7, -49], ['žuta', 0xf2d23a, 7, -48], ['zelena', 0x4fae4a, -4, -57], ['plava', 0x3f7fe0, 0, -47], ['ljubičasta', 0x9a50d8, -8.5, -55.5]];
const ZRCALA = tamnica('dt_zrcala', {
  moto: 'svjetlo ide ravno dok ga ne skreneš', natpisi: ['okreni zrcala · pogodi kristal', 'dvije zrake · dva kristala', 'crvena, narančasta, žuta, zelena, plava, ljubičasta'],
  vrata: [{ cond: (m) => zrZraka.gotovo(m), title: 'Kristal je zasjao!' }, { cond: (m) => zrDvije.gotovo(m), title: 'Oba kristala sjaje!' }],
  seqs: [{ id: 'duga', by: 'step', njuh: 6, items: DUGA.map(([name, color, x, z]) => ({ name, color, x, z, label: '●', icon: '🌈', labelColor: '#ffffff' })), nextText: 'Koja boja duge je sljedeća?', wrongText: 'Duga počinje crvenom.', doneToast: { icon: '🌈', title: 'Duga je cijela!', text: 'Škrinja se otključala.' } }],
  uvjet: (m) => m.seqDone('duga'),
}, zrZraka, zrDvije);

// ------------------------------------------------------------------ 5. Zaboravljeni rudnik
const rKolica = setaci({ id: 'rk', start: { x: 0, z: -18.2 }, setaci: [
  { x1: -10, z1: -22.5, x2: 10, z2: -22.5, brzina: 6, look: 'kolica' },
  { x1: 10, z1: -29, x2: -10, z2: -29, brzina: 7, look: 'kolica', pomak: 8 },
  { x1: -10, z1: -35.5, x2: 10, z2: -35.5, brzina: 8, look: 'kolica', pomak: 15 },
] });
const rRuda = skupi({ id: 'rr', icon: '💠', ime: 'Plavi kristal', zona: SOBA_B, stvari: [{ x: -9, z: -25.8 }, { x: 9, z: -32.2 }, { x: -4, z: -39 }], sve: 'Imaš sva tri kristala. Vrata su se otvorila.' });
const SVJ = ['s0', 's1', 's2', 's3', 's4'];
const susjedi = (i) => [SVJ[(i + 4) % 5], SVJ[(i + 1) % 5]];
export function rjesenjeSvjetiljki(v) {
  let naj = null;
  for (let mask = 0; mask < 32; mask++) {
    const s = SVJ.map((id) => v(id));
    const okret = SVJ.filter((_, i) => mask & (1 << i));
    for (const id of okret) for (const q of [id, ...susjedi(SVJ.indexOf(id))]) s[SVJ.indexOf(q)] ^= 1;
    if (s.every((x) => x === 1) && (!naj || okret.length < naj.length)) naj = okret;
  }
  return naj;
}
const RUDNIK = tamnica('dt_rudnik', {
  moto: 'pazi na glavu i na šape', natpisi: ['vagonete na vage', 'kolica ne staju', 'svaka mijenja i susjede'], vrstaVrata: 'bars',
  vrata: [{ cond: (m) => m.plate('v1') && m.plate('v2'), hold: 0.8, title: 'Vage su odvagnule!' }, { cond: (m) => rRuda.gotovo(m), title: 'Kristali su otvorili vrata!' }],
  rails: [
    { axis: 'z', x: -6, z1: -10, z2: 5 }, { axis: 'x', z: -11, x1: 3, x2: 9 },
    ...rKolica.cfg.setaci.map((s) => ({ axis: 'x', z: s.z1, x1: -10, x2: 10 })),
  ],
  plates: [{ id: 'v1', x: -6, z: -10, icon: '⚖️' }, { id: 'v2', x: 3, z: -11, icon: '⚖️' }],
  crates: [
    { id: 'V1', x: -6, z: 4, size: 1.3, h: 1, look: 'cart', rail: true, axis: 'z', load: 0x8fb8d8 },
    { id: 'V2', x: 8.6, z: -11, size: 1.3, h: 1, look: 'cart', rail: true, axis: 'x', load: 0xd9a441 },
  ],
  resets: [{ x: 10, z: 7, crates: ['V1', 'V2'] }],
  switches: SVJ.map((id, i) => {
    const a = (i / 5) * Math.PI * 2;
    return { id, kind: 'valve', x: Math.sin(a) * 6, z: -53 + Math.cos(a) * 5.5, links: susjedi(i), prompt: (v) => `okreni svjetiljku ${i + 1} (${v ? 'svijetli' : 'ugašena'})`, requires: (m) => !m.st.x.svj, requiresText: { icon: '✔', title: 'Sve već svijetli', text: 'Škrinja te čeka.' } };
  }),
  initSwitches: (rand) => {
    const r = rand('svjetiljke');
    const s = {};
    do for (const id of SVJ) s[id] = r() > 0.5 ? 1 : 0; while (rjesenjeSvjetiljki((q) => s[q]).length < 2);
    return s;
  },
  onSwitch: (sw, m, local) => {
    if (local && SVJ.includes(sw.id) && !m.st.x.svj) m.provjeriSvj = true;
  },
  update: (dt, m) => {
    if (!m.provjeriSvj) return;
    m.provjeriSvj = false;
    if (!SVJ.every((id) => m.sw(id) === 1)) return;
    m.setX('svj', 1);
    m.game.audio?.success?.();
    m.game.ui.toast({ icon: '🏮', title: 'Svih pet svijetli!', text: 'Škrinja se otključala.' });
  },
  onSniff: (m) => {
    if (m.game.pos.z > Z2 || m.st.x.svj) return;
    const rj = rjesenjeSvjetiljki((id) => m.sw(id));
    m.game.ui.toast({ icon: '👃', title: 'Miris ulja', text: `Okreni svjetiljku ${SVJ.indexOf(rj[0]) + 1}. Do kraja ${rj.length === 1 ? 'je još 1 okret' : `treba još ${rj.length}`}.` });
  },
  uvjet: (m) => !!m.st.x.svj,
}, rKolica, rRuda);

// ------------------------------------------------------------------ 6. Potopljeni hram
export const hPlima = plima({ id: 'pl', zona: { x1: -12, x2: 12, z1: -39.5, z2: -19.5 }, start: { x: 0, z: -18 }, nisko: 3.6, raste: 1, visoko: 2.6,
  otoci: [{ x1: -1.6, x2: 1.6, z1: -27.5, z2: -24.5, h: 0.9 }, { x1: -7.6, x2: -4.4, z1: -34.5, z2: -31.5, h: 0.9 }, { x1: 4.4, x2: 7.6, z1: -34.5, z2: -31.5, h: 0.9 }] });
const KIPOVI = [['k_istok', -6.5, -53, 3, '🐬'], ['k_zapad', 6.5, -53, 1, '🐢'], ['k_sjever', 0, -46.5, 2, '🐙'], ['k_jug', 0, -59.5, 0, '🦀']];
const HRAM = tamnica('dt_hram', {
  moto: 'more ga je uzelo · more ga čuva', natpisi: ['tri ploče · dva bloka i pas', 'kad voda raste, na otok!', 'svi gledaju u zdenac'],
  vrata: [{ cond: (m) => m.plate('p1') && m.plate('p2') && m.plate('p3'), hold: 0.5, title: 'Hram te pušta dalje' }, {}],
  plates: [{ id: 'p1', x: -7, z: -10, icon: '🐚' }, { id: 'p2', x: 7, z: -10, icon: '🐚' }, { id: 'p3', x: 0, z: -12.5, icon: '🐾' }],
  crates: [{ id: 'B1', x: -7, z: 3, size: 1.4, h: 1.1, look: 'block' }, { id: 'B2', x: 3, z: 0, size: 1.4, h: 1.1, look: 'block' }],
  resets: [{ x: 10, z: 7, crates: ['B1', 'B2'] }],
  switches: KIPOVI.map(([id, x, z, , icon]) => ({ id, kind: 'statue', x, z, states: 4, icon, r: 0.75, solidH: 2, prompt: 'okreni kip', requires: (m) => !m.st.ch })),
  pools: [{ x1: -1.6, z1: -54.6, x2: 1.6, z2: -51.4, rim: 0.6 }],
  initSwitches: (rand) => {
    const r = rand('kipovi');
    return Object.fromEntries(KIPOVI.map(([id, , , cilj]) => [id, (cilj + 1 + Math.floor(r() * 3)) % 4]));
  },
  onSniff: (m) => {
    if (m.game.pos.z > Z2) return;
    const n = KIPOVI.filter(([id, , , c]) => m.sw(id) === c).length;
    m.game.ui.toast({ icon: '👃', title: `${n}/4 kipa gleda u zdenac`, text: 'Zlatna strelica na kipu pokazuje kamo gleda.' });
  },
  uvjet: (m) => KIPOVI.every(([id, , , c]) => m.sw(id) === c),
}, hPlima);
export { KIPOVI };

// ------------------------------------------------------------------ 7. Vjetrena kula
const kZakloni = [{ x: -4, z: 2.5 }, { x: 4, z: -1.5 }, { x: -4, z: -6 }, { x: 3, z: -10.5 }];
export const kVjetar = vjetar({ id: 'v1', zona: { ...SOBA_A, z2: 6 }, dx: 0, dz: 1, jako: 10, puse: 2.6, mir: 2.3, zakloni: kZakloni });
export const kBura = vjetar({ id: 'v2', zona: { ...SOBA_C, z1: -61.5, z2: -45 }, dx: 1, dz: 0, jako: 8, puse: 2.2, mir: 2.6, zakloni: [{ x: -5, z: -49 }, { x: 1, z: -53.5 }, { x: -4, z: -58 }] });
const kPera = skupi({ id: 'kp', icon: '🪶', ime: 'Pero', zona: SOBA_C, stvari: [{ x: -9.5, z: -49 }, { x: 8, z: -52 }, { x: -9, z: -59 }], sve: 'Sva tri pera! Škrinja se otključala.' });
const VJETROKAZI = [['vS', 0, -36.5, 2, 'S', 'sjever'], ['vJ', 0, -21.5, 0, 'J', 'jug'], ['vI', 7, -29, 3, 'I', 'istok'], ['vZ', -7, -29, 1, 'Z', 'zapad']];
const KULA = tamnica('dt_kula', {
  moto: 'slušaj odakle puše', natpisi: ['dok puše, iza stupa', 'ulaz je jug · škrinja je sjever', 'pera lete s vjetrom'],
  vrata: [{}, { cond: (m) => VJETROKAZI.every(([id, , , c]) => m.sw(id) === c), title: 'Sve strane svijeta!', text: 'Vjetrokazi gledaju kamo treba.' }],
  switches: VJETROKAZI.map(([id, x, z, , slovo, ime]) => ({ id, kind: 'statue', x, z, states: 4, icon: slovo, r: 0.75, solidH: 2, lockedBy: 'g2', prompt: `okreni vjetrokaz „${slovo}” (${ime})` })),
  initSwitches: (rand) => {
    const r = rand('vjetrokazi');
    return Object.fromEntries(VJETROKAZI.map(([id, , , cilj]) => [id, (cilj + 1 + Math.floor(r() * 3)) % 4]));
  },
  readables: [{ x: -9, z: -20, icon: '🧭', title: 'Ruža vjetrova', prompt: 'pogledaj ružu vjetrova', lines: ['U ovu dvoranu ulaziš s juga i gledaš na sjever. Istok ti je desno, a zapad lijevo.', 'Svaki vjetrokaz gleda prema svojoj strani: S sjever, J jug, I istok, Z zapad.'] }],
  onSniff: (m) => {
    const z = m.game.pos.z;
    if (z > Z1 || z < Z2 || m.gateOpen('g2')) return;
    const kriv = VJETROKAZI.find(([id, , , c]) => m.sw(id) !== c);
    if (kriv) m.game.ui.toast({ icon: '👃', title: 'Krivi vjetar', text: `Vjetrokaz „${kriv[4]}” još ne gleda na ${kriv[5]}.` });
  },
  uvjet: (m) => kPera.gotovo(m),
}, kVjetar, kBura, kPera);
export { VJETROKAZI };

// ------------------------------------------------------------------ 8. Vilinske gljive
const vMoc = nevidljiviPut({ id: 'vm', z: 4.5, stupaca: 5, redova: 8, start: { x: 0, z: 7.4 }, kamen: { x: 5.5, z: 7.2 }, boja: 0x7a6a90, bojaBlata: 0x2f4030 });
const vKolo = melodija({ id: 'vk', look: 'gljiva', vrata: 'g2', kamen: { x: 0, z: -29 }, runde: [3, 4, 5], zvona: [
  { x: 0, z: -22.5, boja: 0xe04a4a, ime: 'crvena gljiva' }, { x: 6.5, z: -26, boja: 0xf0b030, ime: 'žuta gljiva' }, { x: 5, z: -34, boja: 0x5ac05a, ime: 'zelena gljiva' },
  { x: -5, z: -34, boja: 0x4a90e0, ime: 'plava gljiva' }, { x: -6.5, z: -26, boja: 0xb060e0, ime: 'ljubičasta gljiva' },
] });
const vIskre = krijesnice({ id: 'vi', parovi: [
  { boja: 'zuta', x: -9, z: -46, lampion: { x: 5.5, z: -62 } }, { boja: 'plava', x: 9, z: -46, lampion: { x: -5.5, z: -62 } },
  { boja: 'crvena', x: -9, z: -57, lampion: { x: 9.5, z: -57 } }, { boja: 'bijela', x: 0, z: -57.5, lampion: { x: -9.5, z: -51.5 } },
] });
const vJez = setaci({ id: 'vj', start: { x: 0, z: -44.2 }, setaci: [
  { x1: -7, z1: -49, x2: 9, z2: -49, brzina: 2.2, look: 'jez' }, { x1: 7, z1: -54, x2: -7, z2: -54, brzina: 2.8, look: 'jez', pomak: 5 },
] });
const VILINSKE = tamnica('dt_vilinske', {
  moto: 'hodaj lako · slušaj dobro', natpisi: ['čvrsto polje, čvrsta šapa', 'slušaj pa ponovi', 'iskra traži svoju boju'],
  vrata: [{}, { cond: (m) => vKolo.gotovo(m), title: 'Vilinsko kolo pleše!', text: 'Gljive su zapjevale i vrata su se otvorila.' }],
  uvjet: (m) => vIskre.gotovo(m),
}, vMoc, vKolo, vIskre, vJez);

// ------------------------------------------------------------------ 9. Ledenica
// raspored je pronađen računalom: prvi blok 5 poteza, drugi 7
const polje = (zS) => ([i, j]) => ({ x: -8 + 2 * i, z: zS + 2 * j });
const pA = polje(-12.5);
const pB = polje(-38);
export const lJedan = klizniLed({ id: 'l1', blokovi: ['L1'], zona: { x1: -9, x2: 9, z1: -13.5, z2: 4.5 }, stijene: [[6, 6], [4, 6], [4, 3], [0, 2], [3, 0], [0, 7], [2, 2], [6, 2]].map(pA) });
export const lDva = klizniLed({ id: 'l2', blokovi: ['L2', 'L3'], zona: { x1: -9, x2: 9, z1: -39, z2: -21 }, stijene: [[7, 5], [1, 6], [1, 2], [4, 2], [8, 3], [3, 7], [8, 8], [7, 1], [5, 4]].map(pB) });
export const LED_CILJ = { A: [pA([3, 2])], B: [pB([5, 2]), pB([7, 4])] };
const naCilju = (m, blokovi, ciljevi) => ciljevi.every((c) => blokovi.some((b) => Math.abs(m.crates[b].col.cx - c.x) < 0.3 && Math.abs(m.crates[b].col.cz - c.z) < 0.3));
export const lZraka = zrake({ id: 'lz', zona: { ...SOBA_C, z1: -63 }, boja: 0x9fe8ff, izvori: [{ x: 10, z: -46, dx: -1, dz: 0 }], mete: [{ x: 7, z: -60 }],
  zrcala: [{ id: 'c1', x: -3, z: -46 }, { id: 'c2', x: -3, z: -54 }, { id: 'c3', x: 3, z: -54 }, { id: 'c4', x: 3, z: -60 }, { id: 'c5', x: -8, z: -54 }] });
const LEDENICA = tamnica('dt_ledenica', {
  tema: 'ice', svjetlo: { sunce: 0xe4f2ff, nebo: 0xb8dcf4, tlo: 0x4a6a84 }, lampa: 0xbfe8ff, vrstaVrata: 'ice', moto: 'led ne staje dok ne udari', natpisi: ['blok na zvijezdu', 'jedan zaustavlja drugoga', 'zraka topi led'],
  vrata: [{ cond: (m) => naCilju(m, ['L1'], LED_CILJ.A), title: 'Blok je na zvijezdi!' }, { cond: (m) => naCilju(m, ['L2', 'L3'], LED_CILJ.B), title: 'Oba bloka na zvijezdama!' }],
  plates: [...LED_CILJ.A.map((c, i) => ({ id: `la${i}`, ...c, icon: '⭐', color: 0xffe27a })), ...LED_CILJ.B.map((c, i) => ({ id: `lb${i}`, ...c, icon: '⭐', color: 0xffe27a }))],
  crates: [{ id: 'L1', ...pA([2, 4]) }, { id: 'L2', ...pB([4, 7]) }, { id: 'L3', ...pB([6, 1]) }].map((c) => ({ ...c, size: 1.8, h: 1.2, look: 'ice' })),
  resets: [{ x: 10.5, z: 7, crates: ['L1'] }, { x: 10.5, z: -19, crates: ['L2', 'L3'] }],
  uvjet: (m) => lZraka.gotovo(m),
}, lJedan, lDva, lZraka);

// ------------------------------------------------------------------ 10. Srce Divljine
export const sZrake = zrake({ id: 'sz', vrata: 'g1', zona: SOBA_A, boja: 0xffc94a, izvori: [{ x: -10, z: 7, dx: 1, dz: 0 }, { x: 10, z: 3, dx: -1, dz: 0 }], mete: [{ x: -9, z: -13 }, { x: 9, z: -13 }],
  zrcala: [{ id: 'e1', x: -4, z: 7 }, { id: 'e2', x: -4, z: -4 }, { id: 'e3', x: -9, z: -4 }, { id: 'e4', x: 4, z: 3 }, { id: 'e5', x: 4, z: -8 }, { id: 'e6', x: 9, z: -8 }] });
const sOluja = vjetar({ id: 'so', zona: { ...SOBA_B, z2: -19.5 }, dx: 0, dz: 1, jako: 10.5, puse: 2.8, mir: 2.1, bojaZaklona: 0x7a5ab0, zakloni: [{ x: -6, z: -22 }, { x: 5, z: -25 }, { x: -4, z: -29 }, { x: 6, z: -33 }, { x: -5, z: -37 }] });
const sIskre = skupi({ id: 'si', icon: '💫', ime: 'Iskra srca', zona: SOBA_B, stvari: [{ x: 9.5, z: -25.5 }, { x: -9, z: -30 }, { x: 9, z: -37 }], sve: 'Tri iskre! Vrata prema srcu su se otvorila.' });
const sSvjetla = krijesnice({ id: 'ss', parovi: [
  { boja: 'zuta', x: -9.5, z: -44.5, lampion: { x: 5.5, z: -58 } }, { boja: 'plava', x: 9.5, z: -44.5, lampion: { x: -5.5, z: -58 } }, { boja: 'zelena', x: 9.5, z: -51, lampion: { x: -6, z: -51.5 } },
  { boja: 'crvena', x: -10, z: -55, lampion: { x: 6, z: -51.5 } }, { boja: 'bijela', x: 10, z: -60, lampion: { x: 0, z: -48.5 } },
] });
const SRCE = tamnica('dt_srce', {
  moto: 'i najveća sjena treba malo svjetla', natpisi: ['dvije zrake · šest zrcala', 'od stupa do stupa', 'pet svjetala za Mraka'],
  vrata: [{ cond: (m) => sZrake.gotovo(m), title: 'Srce je zakucalo!' }, { cond: (m) => sIskre.gotovo(m), title: 'Oluja se stišala' }],
  locked: (g) => (g.progress.flags?.dt_kljuc ? null : `Vrata se otvaraju svjetlom iz ${KLJUC_TREBA} škrinja. Imaš ih ${brojSkrinja(g.progress)}. Istraži ostale tamnice Divljine!`),
  uvjet: (m) => sSvjetla.gotovo(m),
  chest: { x: 0, z: -66 },
  build: (m) => {
    // Mrak: velika okrugla sjena s očima, nasred dvorane
    const g = new THREE.Group();
    g.position.set(0, 0, -55);
    const tijelo = new THREE.Mesh(new THREE.SphereGeometry(1.9, 20, 16), lam(0x1c1430));
    tijelo.material.userData.unique = true;
    tijelo.scale.y = 1.15;
    tijelo.position.y = 2;
    g.add(tijelo);
    for (const s of [-1, 1]) {
      const uho = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 8), tijelo.material);
      uho.position.set(s * 1.05, 4.1, 0);
      uho.rotation.z = -s * 0.3;
      g.add(uho);
    }
    const oci = [-0.62, 0.62].map((x) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff4c8 }));
      o.position.set(x, 2.5, 1.72);
      g.add(o);
      const z = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1c1430 }));
      z.position.set(x, 2.46, 2);
      g.add(z);
      return o;
    });
    const srce = spriteOf(glyphTexture('💛', '#ffffff'), 1.6);
    srce.position.y = 5.6;
    g.add(srce);
    m.group.add(g);
    m.mrak = { g, tijelo, oci, srce, sjaj: 0 };
  },
  onReset: (m) => { m.mrakRekao = false; },
  update: (dt, m) => {
    const M = m.mrak;
    const n = sSvjetla.broj(m) / 5;
    const t = m.game.time;
    M.sjaj += (n - M.sjaj) * Math.min(1, dt * 2);
    M.tijelo.material.color.setHex(0x1c1430).lerp(new THREE.Color(0xb070ff), M.sjaj);
    M.tijelo.material.emissive.setHex(0x7a3ad0).multiplyScalar(M.sjaj * 0.5);
    M.g.position.y = n >= 1 ? Math.abs(Math.sin(t * 4)) * 0.6 : Math.sin(t * 1.2) * 0.08;
    M.oci.forEach((o) => { o.scale.y = n >= 1 ? 0.45 : 0.6 + n * 0.4 + (Math.sin(t * 0.9) > 0.97 ? -0.5 : 0); });
    M.srce.visible = n >= 1;
    if (n >= 1 && !m.mrakRekao) {
      m.mrakRekao = true;
      m.game.effects.confetti(new THREE.Vector3(0, 4, -55));
      m.game.ui.toast({ icon: '💜', title: 'Mrak se smije!', text: '„Nitko mi još nije donio svjetlo. Škrinja je tvoja, prijatelju!”', kind: 'quest' });
    }
  },
}, sZrake, sOluja, sIskre, sSvjetla);
SRCE.decor = ((prije) => (ctx) => {
  prije(ctx);
  ctx.colliders.push({ type: 'circle', cx: 0, cz: -55, r: 1.9, h: 4, top: false, kind: '', minX: -1.9, maxX: 1.9, minZ: -56.9, maxZ: -53.1 });
})(SRCE.decor);

export const DVT_SPECS = [KRIJESNICE, MEDVJED, HRAST, ZRCALA, RUDNIK, HRAM, KULA, VILINSKE, LEDENICA, SRCE];
if (DVT_SPECS.length !== DVT.length) throw new Error('tamnice Divljine: popis i opisi se ne slažu');
