// Stara ložionica: tamnica u Brodu posvećena tvornici „Đuro Đaković” (osnovana 1921.,
// vagoni se rade od 1922.). Bez borbe: vagoneti na tračnicama, okretnica, parni ventili
// i stara lokomotiva koja se budi lavežom. Pogon je u tamnica.js.
import * as THREE from 'three';
import { boxCollider } from './physics.js';
import { LOZNICA_ZONES, LOZNICA_SPAWN, LOZNICA_ENTRANCE } from './content.js';
import { canvasTex, spriteOf } from './tamnica.js';

const VALVES = ['v1', 'v2', 'v3', 'v4'];
const LINKS = { v1: ['v2'], v2: ['v1', 'v3'], v3: ['v2', 'v4'], v4: ['v3'] };
const TABLE = { x: -6, z: -28 };
const LOCO = { x: -8.2, z: -73 };

// koji ventili trebaju jedan okret da sva četiri puštaju paru (1×4 uvijek ima jedno rješenje)
export function valveSolution(state) {
  for (let m = 0; m < 16; m++) {
    const s = { ...state };
    VALVES.forEach((id, i) => {
      if (!(m & (1 << i))) return;
      for (const t of [id, ...LINKS[id]]) s[t] = 1 - s[t];
    });
    if (VALVES.every((id) => s[id] === 1)) return VALVES.filter((_, i) => m & (1 << i));
  }
  return [];
}

// parna lokomotiva (ukras u ložionici i ispred ulaza)
export function lokomotiva(g, lam) {
  const black = lam(0x24272b);
  const red = lam(0xa8322a);
  const brass = lam(0xc9a046, 0x221800);
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 6.2, 18), black);
  boiler.rotation.x = Math.PI / 2;
  boiler.position.set(0, 2.05, 1);
  boiler.castShadow = true;
  g.add(boiler);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.18, 18), brass);
  band.rotation.x = Math.PI / 2;
  for (const z of [-1.2, 0.8, 2.8]) {
    const b = band.clone();
    b.position.set(0, 2.05, z);
    g.add(b);
  }
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 18), lam(0x3a3e44));
  front.rotation.x = Math.PI / 2;
  front.position.set(0, 2.05, 4.15);
  g.add(front);
  const lampM = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe3a0 }));
  lampM.position.set(0, 2.55, 4.25);
  g.add(lampM);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 1.3, 12), black);
  chimney.position.set(0, 3.55, 3.1);
  g.add(chimney);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass);
  dome.position.set(0, 3.05, 0.9);
  g.add(dome);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 2.2), red);
  cab.position.set(0, 2.4, -2.9);
  cab.castShadow = true;
  g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 2.6), black);
  roof.position.set(0, 3.7, -2.9);
  g.add(roof);
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.7), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
    win.position.set(sx * 1.26, 2.9, -2.9);
    win.rotation.y = (sx * Math.PI) / 2;
    g.add(win);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 8.4), red);
  frame.position.set(0, 0.95, 0.3);
  g.add(frame);
  const wheelMat = lam(0xa8322a);
  for (const z of [-2.3, -0.5, 1.3]) {
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.16, 18), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx * 1.18, 0.74, z);
      g.add(w);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), brass);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(sx * 1.2, 0.74, z);
      g.add(hub);
    }
  }
  for (const sx of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 3.8), lam(0x9a9aa0));
    rod.position.set(sx * 1.3, 0.74, -0.5);
    g.add(rod);
  }
  const catcher = new THREE.Mesh(new THREE.ConeGeometry(1.05, 0.9, 4), red);
  catcher.rotation.x = Math.PI / 2;
  catcher.rotation.y = Math.PI / 4;
  catcher.position.set(0, 0.5, 4.6);
  g.add(catcher);
  const no = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: canvasTex(128, (ctx, s, h) => {
    ctx.fillStyle = '#1d1f22';
    ctx.fillRect(0, 0, s, h);
    ctx.fillStyle = '#e8c35a';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1922', s / 2, h / 2 + 2);
  }, 1, 48) }));
  no.position.set(0, 2.05, 4.22);
  g.add(no);
  return { chimneyTop: new THREE.Vector3(0, 4.3, 3.1) };
}

function dim() {
  return canvasTex(64, (ctx, s) => {
    const gr = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(235,235,235,0.9)');
    gr.addColorStop(1, 'rgba(200,200,200,0)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, s, s);
  });
}

export const LOZNICA = {
  id: 'loznica',
  name: 'Stara ložionica',
  short: 'Ložionica',
  icon: '🚂',
  theme: 'brick',
  quest: 'loznica',
  zMax: 24,
  zMin: -98,
  zones: LOZNICA_ZONES,
  spawn: LOZNICA_SPAWN,
  entrance: { ...LOZNICA_ENTRANCE, prompt: 'uđi u staru ložionicu' },
  enterText: 'Ulaziš u staru ložionicu. Miriše na ugljen, ulje i željezo…',
  exitText: 'Izlaziš iz ložionice natrag na ulicu…',
  exitIcon: '🏙️',
  exitQuestion: 'Želiš li natrag u grad?',
  lockedText: 'Strojovođa Tomo pazi na vrata. Razgovaraj s njim (razina 5).',
  travelLines: ['Ložionica je stara, ali sigurna. Tračnice, vagoneti, ventili i moja stara lokomotiva iz 1922.', 'Ako nešto zapne, kamen povratka vraća vagonete. Sretno, {kolega|kolegice}!'],
  chestName: 'Blago ložionice',
  flags: { enter: 'loz_usao', chest: 'loz_skrinja' },
  rules: { heavySnaga: 8, pamet: 7 },
  rewards: { first: { bones: 420, xp: 460, item: 'hat_strojovoda' }, daily: { bones: 160, xp: 190 } },
  ach: { done: 'loznica', coop: 'tamnica_coop', all: ['loznica', 'marsonija', 'jelas'], allId: 'tri_tamnice' },
  plaqueColors: ['#2a2420', '#b8873a', '#f2dcb0'],
  rooms: [
    { zone: 'loz_ulaz', z1: 10, plaque: 'STARA LOŽIONICA\nĐuro Đaković · Brod · vagoni od 1922.' },
    { zone: 'loz_vagonet', z1: -14, plaque: 'VAGONET\nobje vage odjednom otvaraju rešetku', hint: { icon: '🛤️', title: 'Vagonet', text: 'Dvije vage na podu otvaraju rešetku. Stani na jednu, a vagonet doguraj po tračnicama na drugu.' } },
    { zone: 'loz_okretnica', z1: -40, plaque: 'OKRETNICA\nvagonet na krug · poluga ga okrene', hint: { icon: '🔄', title: 'Okretnica', text: 'Doguraj vagonet na okrugli krug s tračnicama. Povuci polugu ([E]) da se okrene, pa ga guraj na vagu desno.' } },
    { zone: 'loz_ventili', z1: -62, plaque: 'PARNI VENTILI\nsva četiri moraju puštati paru', hint: { icon: '♨️', title: 'Parni ventili', text: 'Svaki ventil okreće i svoje susjede. Sva četiri moraju svijetliti zeleno. Manometar na zidu pomaže.' } },
    { zone: 'loz_lokomotiva', z1: -84, plaque: 'LOKOMOTIVA 1922.\nugljen u ložište, pa zazviždi', hint: { icon: '🚂', title: 'Stara lokomotiva', text: 'Doguraj sanduk ugljena na ploču kod tendera. Kad iz dimnjaka krene dim, zalaj ([B]) kod parne zviždaljke.' } },
    { zone: 'loz_spremiste', z1: -97.5, plaque: 'SPREMIŠTE\nškrinja strojovođe' },
  ],
  gates: [
    { id: 'ulaz', z: 10, w: 6, kind: 'open' },
    { id: 'g1', z: -14, kind: 'bars', live: true, hold: 0.8, flag: 'loz_g1', cond: (m) => m.plate('p1') && m.plate('p2'),
      toast: { icon: '🚪', title: 'Škljoc! Rešetka je gore', text: 'Vage su odvagnule. Idemo do okretnice.' } },
    { id: 'g2', z: -40, kind: 'bars', flag: 'loz_g2', cond: (m) => m.plate('p3'),
      toast: { icon: '🔄', title: 'Okretnica radi!', text: 'Vagonet je stigao na vagu. Rešetka prema ventilima je otvorena.' } },
    { id: 'g3', z: -62, kind: 'bars', flag: 'loz_g3', cond: (m) => VALVES.every((id) => m.sw(id) === 1),
      toast: { icon: '♨️', title: 'Para teče!', text: 'Sva četiri ventila puštaju paru. Rešetka do lokomotive se diže.' } },
    { id: 'vatra', z: -70, kind: 'none', flag: 'loz_vatra', cond: (m) => m.plate('p4'),
      toast: { icon: '🔥', title: 'Vatra u ložištu!', text: 'Iz dimnjaka ide dim. Sad zalaj ([B]) kod parne zviždaljke.' } },
    { id: 'g4', z: -84, kind: 'gate', flag: 'loz_g4', cond: (m) => m.seqDone('zvizd'),
      toast: { icon: '🚂', title: 'Tuuu-tuuu!', text: 'Lokomotiva se probudila i vrata spremišta su se otvorila.' } },
  ],
  rails: [
    { axis: 'z', x: 5, z1: -8, z2: 6 },
    { axis: 'z', x: TABLE.x, z1: TABLE.z, z2: -18 },
    { axis: 'x', z: TABLE.z, x1: TABLE.x, x2: 6 },
  ],
  plates: [
    { id: 'p1', x: -5, z: -8, icon: '⚖️' },
    { id: 'p2', x: 5, z: -8, icon: '⚖️' },
    { id: 'p3', x: 6, z: TABLE.z, icon: '⚖️' },
    { id: 'p4', x: 5, z: -78, icon: '🔥', color: 0x7a4a2a },
  ],
  crates: [
    { id: 'V1', x: 5, z: 3.5, size: 1.3, h: 1.0, look: 'cart', rail: true, axis: 'z', load: 0x2a2a2a, railHint: 'Ovaj vagonet ide samo naprijed-natrag po tračnicama. Stani iza njega i guraj prema vagi.' },
    { id: 'V2', x: TABLE.x, z: -19.5, size: 1.3, h: 1.0, look: 'cart', rail: true, axis: 'z', load: 0x8a6a42, railHint: 'Vagonet ide samo po tračnicama. Na okretnici ga poluga okrene na drugu stranu.' },
    { id: 'K', x: 5, z: -66.5, size: 1.4, h: 1.0, heavy: true, load: 0x1d1d1d, icon: '⚫' },
  ],
  switches: [
    { id: 'L1', kind: 'lever', x: -10, z: -23.5, links: ['okr'], prompt: 'povuci polugu okretnice', lockedBy: 'g2' },
    { id: 'okr', kind: 'turntable', x: TABLE.x, z: TABLE.z, r: 1.5, passive: true },
    ...VALVES.map((id, i) => ({ id, kind: 'valve', x: -6 + i * 4, z: -51, links: LINKS[id], lockedBy: 'g3', doneText: 'Para teče. Ventili su obavili svoje.',
      prompt: (v) => `okreni ventil ${i + 1} (${v ? 'pušta paru' : 'zatvoren'})` })),
  ],
  seqs: [
    { id: 'zvizd', by: 'bark', r: 3.6, items: [{ x: -3.2, z: -71, icon: '📯', name: 'parna zviždaljka', h: 1.4, color: 0xc9a046 }],
      requires: (m) => m.gateOpen('vatra'), requiresText: { icon: '❄️', title: 'Lokomotiva je hladna', text: 'Prvo doguraj sanduk ugljena na ploču s vatrom kod tendera.' },
      doneToast: { icon: '📯', title: 'Tuuu-tuuu!', text: 'Zviždaljka je zapjevala.' } },
  ],
  readables: [
    { x: -9.5, z: -44.5, icon: '⏲️', title: 'Manometar', prompt: 'pogledaj manometar', tag: (m) => `PAMET ${m.attr('pamet')}/${m.rules.pamet}`,
      lines: (m) => {
        const sol = valveSolution(Object.fromEntries(VALVES.map((id) => [id, m.sw(id)])));
        const names = sol.map((id) => VALVES.indexOf(id) + 1).join(' i ');
        const base = 'Svaki ventil, kad ga okreneš, okrene i ventile odmah do sebe. Treba da sva četiri puštaju paru (zeleno svjetlo).';
        if (VALVES.every((id) => m.sw(id) === 1)) return ['Kazaljka je u zelenom. Para teče!'];
        return m.attr('pamet') >= m.rules.pamet
          ? [base, `Tvoj pas je pametan i odmah vidi: okreni ${sol.length > 1 ? 'ventile' : 'ventil'} ${names}, svaki samo jednom.`]
          : [base, `Pas s Pameti ${m.rules.pamet} (tvoj ima ${m.attr('pamet')}) odmah bi znao koje. Probaj ovako: kreni s lijeva i okreni svaki ventil čiji je LIJEVI susjed crven.`];
      } },
    { x: 9.5, z: 14, icon: '📜', title: 'Ploča o tvornici', prompt: 'pročitaj ploču o tvornici',
      lines: ['Tvornica u Brodu osnovana je 1921., a već 1922. iz nje su izašli prvi vagoni.', 'Poslije je dobila ime „Đuro Đaković” i u njoj su se gradile lokomotive, vagoni i mostovi.', 'Ova ložionica je mjesto gdje su lokomotive „spavale”, punile se ugljenom i vodom.'] },
  ],
  resets: [
    { x: 10, z: 6, crates: ['V1'] },
    { x: 10, z: -17, crates: ['V2'], switches: ['L1', 'okr'] },
    { x: 10, z: -65, crates: ['K'] },
  ],
  chest: { x: 0, z: -92 },
  exit: { x: -8, z: -94.5, prompt: 'izlaz · natrag na ulicu' },
  initSwitches: (rand) => {
    // ventili: od „sve pušta paru” okreni 1–3 nasumična, pa nikad nije već riješeno
    const r = rand('ventili');
    const s = { v1: 1, v2: 1, v3: 1, v4: 1 };
    let mask = 0;
    while (!mask) mask = Math.floor(r() * 16);
    VALVES.forEach((id, i) => {
      if (!(mask & (1 << i))) return;
      for (const t of [id, ...LINKS[id]]) s[t] = 1 - s[t];
    });
    if (VALVES.every((id) => s[id] === 1)) s.v1 = 0; // (ne može se dogoditi, ali za svaki slučaj)
    return s;
  },
  onSwitch: (sw, m, local) => {
    if (sw.id !== 'okr') return;
    const c = m.crates.V2;
    if (Math.hypot(c.col.cx - TABLE.x, c.col.cz - TABLE.z) < 0.4) {
      c.axis = m.sw('okr') ? 'x' : 'z';
      if (local) {
        m.send('c:V2', { x: TABLE.x, z: TABLE.z, a: c.axis });
        m.game.ui.toast({ icon: '🔄', title: 'Okretnica se okrenula', text: c.axis === 'x' ? 'Vagonet sad gleda prema vagi. Stani lijevo od njega i guraj ga desno.' : 'Vagonet opet gleda prema ulazu.' });
      }
    } else if (local) {
      m.game.ui.toast({ icon: '🔄', title: 'Okretnica se okrenula prazna', text: 'Vagonet nije na krugu. Prvo ga doguraj do sredine okretnice.' });
    }
  },
  decor: ({ root, colliders, lam }) => {
    const g = new THREE.Group();
    g.position.set(LOCO.x, 0, LOCO.z);
    g.rotation.y = Math.PI; // nos prema ulazu u dvoranu
    lokomotiva(g, lam);
    g.traverse((o) => { o.userData.razmakIgnore = true; });
    root.add(g);
    colliders.push(boxCollider(LOCO.x, LOCO.z, 2.8, 9.6, 0, 4));
    // tender s ugljenom
    const tender = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.8), lam(0x2b2e32));
    tender.position.set(LOCO.x, 0.8, LOCO.z - 6.4);
    tender.userData.razmakIgnore = true;
    root.add(tender);
    colliders.push(boxCollider(LOCO.x, LOCO.z - 6.4, 2.6, 2.8, 0, 1.6));
    // odbojnik na kraju tračnice iza ploče s vatrom: sanduk ugljena stane točno na ploču
    const buf = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 0.4), lam(0xc9a046));
    buf.position.set(5, 0.3, -79.5);
    buf.userData.razmakIgnore = true;
    root.add(buf);
    colliders.push(boxCollider(5, -79.5, 1.8, 0.4, 0, 0.6));
    // police s alatom i bačve uz zidove (ukras)
    for (const [x, z] of [[-10.6, 4], [-10.6, -33], [10.6, -33], [10.6, -88]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 12), lam(0x5a3c22));
      b.position.set(x, 0.55, z);
      b.userData.razmakIgnore = true;
      root.add(b);
      colliders.push(boxCollider(x, z, 0.9, 0.9, 0, 1.1));
    }
  },
  build: (m) => {
    m.smoke = [];
    const tex = dim();
    for (let i = 0; i < 6; i++) {
      const s = spriteOf(tex, 1.6);
      s.visible = false;
      m.group.add(s);
      m.smoke.push({ s, ph: i / 6 });
    }
  },
  update: (dt, m) => {
    const on = m.gateOpen('vatra');
    // dimnjak je na nosu lokomotive (okrenuta prema +z)
    const cx = LOCO.x;
    const cz = LOCO.z - 3.1;
    for (const p of m.smoke) {
      p.s.visible = on;
      if (!on) continue;
      const t = (m.game.time * 0.35 + p.ph) % 1;
      p.s.position.set(cx + Math.sin(t * 5 + p.ph * 9) * 0.4, 4.4 + t * 3, cz + t * 1.2);
      const k = 1 + t * 1.8;
      p.s.scale.set(k, k, 1);
      p.s.material.opacity = 0.75 * (1 - t);
    }
  },
  onSniff: (m) => {
    const g = m.game;
    if (g.pos.z < -40 && g.pos.z > -62 && !m.gateOpen('g3')) {
      const sol = valveSolution(Object.fromEntries(VALVES.map((id) => [id, m.sw(id)])));
      if (sol.length) {
        const i = VALVES.indexOf(sol[0]) + 1;
        g.ui.toast({ icon: '👃', title: 'Miris pare', text: `Iza ventila ${i} osjetiš zarobljenu paru. Okreni njega!` });
      }
    }
  },
  tracker: [
    { label: 'vagonet', done: (m) => m.gateOpen('g1') },
    { label: 'okretnica', done: (m) => m.gateOpen('g2') },
    { label: (m) => `ventili ${VALVES.filter((id) => m.sw(id) === 1).length}/4`, done: (m) => m.gateOpen('g3') },
    { label: 'lokomotiva', done: (m) => m.gateOpen('g4') },
    { label: 'škrinja', done: (m) => m.st.ch },
  ],
  // ulaz u Brodu: zidana kapija ložionice s lokomotivom uz nju
  entranceProp: (g, cols, { lam }) => {
    const brick = lam(0x8e4a34);
    for (const sx of [-2, 2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1, 3.6, 1), brick);
      p.position.set(sx, 1.8, 0);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0, 1, 1, 3.6]);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(5, 0.9, 1.1), brick);
    top.position.set(0, 4, 0);
    g.add(top);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshBasicMaterial({ map: canvasTex(256, (ctx, s, h) => {
      ctx.fillStyle = '#2a2420';
      ctx.fillRect(0, 0, s, h);
      ctx.fillStyle = '#f2dcb0';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LOŽIONICA', s / 2, h / 2 + 2);
    }, 1, 44) }));
    sign.position.set(0, 4, 0.56);
    g.add(sign);
    const door = new THREE.Mesh(new THREE.BoxGeometry(3, 3.4, 0.1), new THREE.MeshBasicMaterial({ color: 0x120d0a }));
    door.position.set(0, 1.7, -0.3);
    g.add(door);
    cols.push([0, -0.4, 3, 0.3, 3.4]);
    // tračnice ispred i stara lokomotiva kao spomenik
    const loco = new THREE.Group();
    loco.position.set(6.5, 0, -1.5);
    loco.scale.setScalar(0.7);
    lokomotiva(loco, lam);
    g.add(loco);
    cols.push([6.5, -1.3, 2.2, 6.8, 3]);
  },
};
