// Marsonija: rimsko naselje uz Savu (na cesti Siscia–Sirmium), iskopano ispod Poloja.
// Bez borbe: mozaik „CAVE CANEM” (čuvaj se psa), klizni mramorni blokovi u termama,
// rimski brojevi na miljokazu i kipovi koji moraju gledati u fontanu. Pogon je u tamnica.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { MARSONIJA_ZONES, MARSONIJA_SPAWN, MARSONIJA_ENTRANCE } from './content.js';
import { canvasTex } from './tamnica.js';

const TILE = 2.4;
const MZ = -2; // središte mozaika
const TILES = [
  { id: 't0', col: 0, row: 0 },
  { id: 't1', col: 1, row: 0 },
  { id: 't2', col: 0, row: 1 },
  { id: 't3', col: 1, row: 1 },
];
const FOUNTAIN = { x: 0, z: -75 };
// kip gleda u smjeru stanja: 0 = jug (+z), 1 = zapad, 2 = sjever, 3 = istok
const STATUES = [
  { id: 'k_vuk', icon: '🐺', name: 'vuk', x: -7, z: -75, want: 3 },
  { id: 'k_orao', icon: '🦅', name: 'orao', x: 7, z: -75, want: 1 },
  { id: 'k_pas', icon: '🐕', name: 'pas', x: 0, z: -82, want: 0 },
];
const STRANE = ['prema ulazu', 'lijevo', 'prema riznici', 'desno'];

// rimski mozaik psa (crni pas s crvenom ogrlicom na svijetloj podlozi, kao u Pompejima)
let mosaicCanvas = null;
function mosaic() {
  if (mosaicCanvas) return mosaicCanvas;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe4cc';
  ctx.fillRect(0, 0, 512, 512);
  // obrub
  ctx.strokeStyle = '#7a4a2a';
  ctx.lineWidth = 18;
  ctx.strokeRect(14, 14, 484, 484);
  ctx.strokeStyle = '#b8873a';
  ctx.lineWidth = 6;
  ctx.strokeRect(34, 34, 444, 444);
  // pas
  ctx.fillStyle = '#26201c';
  ctx.beginPath();
  ctx.ellipse(250, 270, 130, 60, -0.08, 0, Math.PI * 2); // tijelo
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(385, 190, 48, 40, 0.3, 0, Math.PI * 2); // glava
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(400, 200);
  ctx.lineTo(455, 220);
  ctx.lineTo(440, 236);
  ctx.lineTo(392, 226);
  ctx.fill(); // njuška
  ctx.beginPath();
  ctx.moveTo(360, 160);
  ctx.lineTo(372, 108);
  ctx.lineTo(392, 156);
  ctx.fill(); // uho
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#26201c';
  for (const [x1, y1, x2, y2] of [[175, 300, 150, 400], [215, 310, 215, 405], [310, 300, 335, 400], [345, 290, 375, 390], [125, 255, 60, 200]]) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c4382c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(372, 205, 44, 1.6, 3.0); // ogrlica
  ctx.stroke();
  ctx.fillStyle = '#efe4cc';
  ctx.beginPath();
  ctx.arc(400, 180, 7, 0, Math.PI * 2); // oko
  ctx.fill();
  // natpis
  ctx.fillStyle = '#26201c';
  ctx.font = 'bold 54px serif';
  ctx.textAlign = 'center';
  ctx.fillText('CAVE CANEM', 256, 470);
  // kamenčići (tessere)
  ctx.strokeStyle = 'rgba(120,100,80,0.28)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 512; i += 11) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  mosaicCanvas = c;
  return c;
}
function tileTex(col, row) {
  return () => canvasTex(256, (ctx) => {
    ctx.drawImage(mosaic(), col * 256, row * 256, 256, 256, 0, 0, 256, 256);
  });
}

export const MARSONIJA = {
  id: 'marsonija',
  name: 'Rimska Marsonija',
  short: 'Marsonija',
  icon: '🏛️',
  theme: 'marble',
  quest: 'marsonija',
  zMax: 24,
  zMin: -100,
  zones: MARSONIJA_ZONES,
  spawn: MARSONIJA_SPAWN,
  entrance: { ...MARSONIJA_ENTRANCE, prompt: 'siđi u rimsku Marsoniju' },
  enterText: 'Silaziš u iskop. Ispod blata Poloja stoji rimska Marsonija…',
  exitText: 'Penješ se iz iskopa natrag na Poloj…',
  exitIcon: '⛵',
  exitQuestion: 'Želiš li natrag gore na Poloj?',
  lockedText: 'Arheolog Marin čuva iskop. Pomozi mu s rimskim novčićima (razina 7).',
  travelLines: ['Dolje su mozaici, terme i kipovi stari skoro dvije tisuće godina. Pazi kuda staješ!', 'Rimljani su voljeli zagonetke. I pse: na ulaz su stavljali mozaik „CAVE CANEM”, čuvaj se psa.'],
  chestName: 'Rimsko blago',
  flags: { enter: 'mar_usao', chest: 'mar_skrinja' },
  rules: { pamet: 7, seqNjuh: 6 },
  rewards: { first: { bones: 460, xp: 520, item: 'charm_marsonija' }, daily: { bones: 170, xp: 200 } },
  ach: { done: 'marsonija', coop: 'tamnica_coop', all: ['loznica', 'marsonija', 'jelas'], allId: 'tri_tamnice' },
  plaqueColors: ['#e8dcc2', '#8a6a3a', '#4a3a28'],
  rooms: [
    { zone: 'mar_ulaz', z1: 10, plaque: 'MARSONIJA\nrimsko naselje uz Savu · cesta Siscia–Sirmium' },
    { zone: 'mar_mozaik', z1: -14, plaque: 'CAVE CANEM\nsloži psa na mozaiku', hint: { icon: '🐕', title: 'Mozaik CAVE CANEM', text: 'Četiri pločice čine sliku psa. Stani na pločicu i pritisni [E] da je okreneš. Kad je pas cijeli, kamena vrata se spuste.' } },
    { zone: 'mar_terme', z1: -40, plaque: 'TERME\ndva bloka na dvije ploče', hint: { icon: '🏛️', title: 'Rimske terme', text: 'Mramorni blokovi se guraju šapama. Dogurajte ih na dvije ploče u kutovima (ili neka na jednu stane prijatelj).' } },
    { zone: 'mar_miljokaz', z1: -64, plaque: 'MILJOKAZ\nI · II · III · IV · V', hint: { icon: '🪨', title: 'Miljokaz', text: 'Na podu je pet ploča s rimskim brojevima. Stani na njih od najmanjeg do najvećeg. Natpis na miljokazu kaže koliko je koji broj.' } },
    { zone: 'mar_kipovi', z1: -86, plaque: 'FONTANA\nsvi kipovi gledaju u vodu', hint: { icon: '⛲', title: 'Kipovi i fontana', text: 'Okreni svaki kip ([E]) tako da gleda u fontanu. Zlatna strelica na postolju pokazuje kamo gleda.' } },
    { zone: 'mar_riznica', z1: -99.5, plaque: 'RIZNICA\nrimsko blago Marsonije' },
  ],
  gates: [
    { id: 'ulaz', z: 10, w: 6, kind: 'open' },
    { id: 'g1', z: -14, kind: 'stone', glyph: 'I', flag: 'mar_g1', cond: (m) => TILES.every((t) => m.sw(t.id) === 0),
      toast: { icon: '🐕', title: 'CAVE CANEM!', text: 'Pas na mozaiku je cijeli. Kamena vrata su se spustila u pod.' } },
    { id: 'g2', z: -40, kind: 'stone', glyph: 'II', flag: 'mar_g2', hold: 1, cond: (m) => m.plate('m1') && m.plate('m2'),
      toast: { icon: '🏛️', title: 'Ploče su pritisnute', text: 'Voda u termama je zažuborila i vrata prema miljokazu su otvorena.' } },
    { id: 'g3', z: -64, kind: 'stone', glyph: 'III', flag: 'mar_g3', cond: (m) => m.seqDone('brojevi'),
      toast: { icon: '🪨', title: 'I, II, III, IV, V!', text: 'Rimski brojevi su složeni. Put do fontane je otvoren.' } },
    { id: 'g4', z: -86, kind: 'stone', glyph: 'IV', flag: 'mar_g4', cond: (m) => STATUES.every((s) => m.sw(s.id) === s.want),
      toast: { icon: '⛲', title: 'Fontana je proradila!', text: 'Svi kipovi gledaju u vodu. Riznica je otvorena.' } },
  ],
  pools: [
    { x1: -2.6, z1: -30, x2: 2.6, z2: -24, rim: 0.7, blockH: 1.6 },
    { x1: FOUNTAIN.x - 1.3, z1: FOUNTAIN.z - 1.3, x2: FOUNTAIN.x + 1.3, z2: FOUNTAIN.z + 1.3, rim: 0.6, blockH: 1.4 },
  ],
  plates: [
    { id: 'm1', x: -8, z: -36, icon: '🏛️' },
    { id: 'm2', x: 8, z: -18.5, icon: '🏛️' },
  ],
  crates: [
    { id: 'B1', x: -5, z: -21, size: 1.3, h: 1.1, look: 'block' },
    { id: 'B2', x: 5, z: -33, size: 1.3, h: 1.1, look: 'block' },
  ],
  switches: [
    ...TILES.map((t) => ({ id: t.id, kind: 'tile', size: TILE, x: (t.col - 0.5) * TILE, z: MZ + (t.row - 0.5) * TILE, states: 4, tex: tileTex(t.col, t.row), reach: 1.25,
      lockedBy: 'g1', doneText: 'Pas na mozaiku je cijeli.', correct: (v) => v === 0, prompt: 'okreni pločicu mozaika' })),
    ...STATUES.map((s) => ({ id: s.id, kind: 'statue', icon: s.icon, x: s.x, z: s.z, states: 4, r: 0.65, solidH: 3,
      lockedBy: 'g4', doneText: 'Kip gleda u fontanu.', prompt: (v) => `okreni kip (${s.name}) · gleda ${STRANE[v]}` })),
  ],
  seqs: [
    { id: 'brojevi', by: 'step', njuh: 6,
      items: [
        { x: 7, z: -47, label: 'I' }, { x: -7, z: -47, label: 'II' }, { x: 4, z: -57, label: 'III' },
        { x: 0, z: -47, label: 'IV' }, { x: -4, z: -57, label: 'V' },
      ],
      doneToast: { icon: '🪨', title: 'I, II, III, IV, V', text: 'Svih pet ploča svijetli.' },
      nextText: 'Dobro! Koji broj dolazi sljedeći?',
      wrongText: 'Počni od I (jedan).' },
  ],
  readables: [
    { x: 9, z: 5, icon: '📜', title: 'Natpis na ulazu', prompt: 'pročitaj natpis o mozaiku',
      lines: ['Rimljani su na ulazu u kuću stavljali mozaik psa s natpisom CAVE CANEM. To znači „čuvaj se psa!”.', 'Ovdje je netko ispremetao pločice. Stani na svaku i okreni je ([E]) dok pas ne bude cijeli, s natpisom dolje.'] },
    { x: 0, z: -52, icon: '🪨', title: 'Miljokaz', prompt: 'pročitaj miljokaz', tag: () => 'RIMSKI BROJEVI',
      lines: ['Rimski brojevi: I = 1, II = 2, III = 3, IV = 4 (jedan prije pet), V = 5.', 'Stani na ploče redom: I, II, III, IV, V. Ako pogriješiš, kreni ispočetka od I.', 'Rimska cesta je išla od Siscije (Sisak) do Sirmija, a Marsonija je bila postaja uz Savu.'] },
    { x: -9.5, z: -68, icon: '⛲', title: 'Ploča fontane', prompt: 'pročitaj ploču fontane', tag: (m) => `PAMET ${m.attr('pamet')}/${m.rules.pamet}`,
      lines: (m) => {
        const lose = STATUES.filter((s) => m.sw(s.id) !== s.want);
        if (!lose.length) return ['Svi kipovi gledaju u fontanu.'];
        const base = 'Voda poteče kad vuk, orao i pas gledaju u fontanu. Zlatna strelica na postolju pokazuje kamo kip gleda.';
        return m.attr('pamet') >= m.rules.pamet
          ? [base, `Tvoj pas odmah vidi: ${lose.map((s) => `${s.name} treba gledati ${STRANE[s.want]}`).join(', ')}.`]
          : [base, `Pas s Pameti ${m.rules.pamet} (tvoj ima ${m.attr('pamet')}) vidio bi odmah koji kip treba okrenuti.`];
      } },
  ],
  resets: [{ x: -10.5, z: -16, crates: ['B1', 'B2'] }],
  chest: { x: 0, z: -94 },
  exit: { x: -8, z: -96.5, prompt: 'izlaz · natrag na Poloj' },
  initSwitches: (rand) => {
    const r = rand('mozaik');
    const s = {};
    // mozaik: barem dvije pločice okrenute
    let tiles;
    do tiles = TILES.map(() => Math.floor(r() * 4)); while (tiles.filter(Boolean).length < 2);
    TILES.forEach((t, i) => (s[t.id] = tiles[i]));
    // kipovi: nijedan ne gleda u fontanu
    for (const st of STATUES) s[st.id] = (st.want + 1 + Math.floor(r() * 3)) % 4;
    return s;
  },
  decor: ({ root, colliders, lam, box }) => {
    const col = lam(0xe8dfcc);
    // stupovi uz zidove (ukras)
    for (const z of [18, 4, -46, -58, -70, -80, -92]) {
      for (const x of [-10.6, 10.6]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 6, 12), col);
        p.position.set(x, 3, z);
        p.castShadow = true;
        p.userData.razmakIgnore = true;
        root.add(p);
        colliders.push(circleCollider(x, z, 0.5, 6));
      }
    }
    // stupovi u termama (prepreke za blokove)
    for (const [x, z] of [[-6, -27], [6, -27]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 5, 12), col);
      p.position.set(x, 2.5, z);
      p.castShadow = true;
      p.userData.razmakIgnore = true;
      root.add(p);
      colliders.push(circleCollider(x, z, 0.55, 5));
    }
    // amfore
    for (const [x, z] of [[10.4, 12], [-10.4, -62], [10.4, -97], [-10.4, -90]]) {
      const pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;
        pts.push(new THREE.Vector2(0.12 + Math.sin(t * Math.PI) * 0.32, t * 1.2));
      }
      const a = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), lam(0xb0643c));
      a.position.set(x, 0, z);
      a.userData.razmakIgnore = true;
      root.add(a);
      colliders.push(circleCollider(x, z, 0.4, 1.2));
    }
    // fontana: stup s vodom u sredini
    const st = box(0.5, 1.4, 0.5, lam(0xcfc3a8), FOUNTAIN.x, 0.7, FOUNTAIN.z, { shadow: true });
    st.userData.razmakIgnore = true;
  },
  build: (m) => {
    // mlaz fontane (raste kad se riješi)
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.22, 1.6, 10, 1, true), new THREE.MeshLambertMaterial({ color: 0xbfe9f2, transparent: true, opacity: 0.7, emissive: 0x1a4a5a }));
    jet.position.set(FOUNTAIN.x, 1.4, FOUNTAIN.z);
    jet.scale.y = 0.01;
    m.group.add(jet);
    m.jet = jet;
  },
  update: (dt, m) => {
    const on = m.gateOpen('g4');
    m.jet.scale.y = THREE.MathUtils.lerp(m.jet.scale.y, on ? 1 + Math.sin(m.game.time * 6) * 0.08 : 0.01, 1 - Math.exp(-dt * 3));
    m.jet.position.y = 1.4 + m.jet.scale.y * 0.8;
  },
  onSniff: (m) => {
    const g = m.game;
    if (g.pos.z < 10 && g.pos.z > -14 && !m.gateOpen('g1')) {
      const bad = TILES.filter((t) => m.sw(t.id) !== 0);
      if (bad.length) {
        const t = bad[0];
        g.ui.toast({ icon: '👃', title: 'Miris starog kamena', text: `Pločica ${t.row ? 'bliže ulazu' : 'bliže vratima'}, ${t.col ? 'desno' : 'lijevo'}, još nije na mjestu.` });
      }
    }
    if (g.pos.z < -64 && g.pos.z > -86 && !m.gateOpen('g4')) {
      const bad = STATUES.find((s) => m.sw(s.id) !== s.want);
      if (bad) g.ui.toast({ icon: '👃', title: 'Miris vode', text: `Kip (${bad.name}) još ne gleda u fontanu. Okreni ga ([E]).` });
    }
  },
  tracker: [
    { label: 'mozaik', done: (m) => m.gateOpen('g1') },
    { label: 'terme', done: (m) => m.gateOpen('g2') },
    { label: (m) => `miljokaz ${m.st.seq.brojevi}/5`, done: (m) => m.gateOpen('g3') },
    { label: 'kipovi', done: (m) => m.gateOpen('g4') },
    { label: 'škrinja', done: (m) => m.st.ch },
  ],
  // ulaz na Poloju: iskop s dva rimska stupa i dijelom luka
  entranceProp: (g, cols, { lam }) => {
    const stone = lam(0xd8cdb4);
    for (const sx of [-1.8, 1.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 3.4, 12), stone);
      p.position.set(sx, 1.7, 0);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0, 0.9, 0.9, 3.4]);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 1.1), stone);
      cap.position.set(sx, 3.55, 0);
      g.add(cap);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.55, 0.9), stone);
    beam.position.set(0, 3.95, 0);
    g.add(beam);
    const hole = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 2.6), new THREE.MeshBasicMaterial({ color: 0x1a140e }));
    hole.position.set(0, 0.03, -1.2);
    g.add(hole);
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.45), lam(0xbcae92));
      st.position.set(0, 0.05 - i * 0.001, -0.2 - i * 0.5);
      g.add(st);
    }
    // ograda od užeta oko iskopa (niska, samo ukras)
    const rope = lam(0xc9a061);
    for (const [x, z] of [[-1.8, -2.8], [1.8, -2.8]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), lam(0x6b4a2a));
      post.position.set(x, 0.45, z);
      g.add(post);
    }
    const r = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.04), rope);
    r.position.set(0, 0.8, -2.8);
    g.add(r);
    cols.push([0, -2.8, 3.8, 0.3, 0.9]);
  },
};
// (za testove: rješenja zagonetki)
export const MARSONIJA_RJESENJA = { tiles: TILES.map((t) => t.id), statues: STATUES };
