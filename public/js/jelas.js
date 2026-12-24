// Ribnjaci Jelas: razina na otvorenom uz posebni ornitološki rezervat kod Broda
// (čaplje, žličarke, ždralovi). Bez borbe: ustave koje ispuštaju vodu s nasipa,
// kolonija čaplji kroz koju se prolazi TIHO (bez trčanja i laveža), brojanje ptica
// kao pravi ornitolozi i promatračnica do koje se penje po sanducima. Pogon je u tamnica.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { JELAS_ZONES, JELAS_SPAWN, JELAS_ENTRANCE } from './content.js';
import { canvasTex } from './tamnica.js';
import { trskaGeo, raslinjeMat } from './prizori.js';

const slucaj = (i) => { const v = Math.sin(i * 127.1 + 4.7) * 43758.5453; return v - Math.floor(v); };

const QUIET = { x1: -11.5, z1: -43, x2: 11.5, z2: -17 }; // kolonija čaplji
const BACK = { x: 0, z: -14.5 }; // kamo se pas vrati kad preplaši ptice
const NESTS = [
  { x: -8, z: -21 }, { x: 8, z: -23 }, { x: -6.5, z: -27 }, { x: 7.5, z: -29.5 },
  { x: -8.5, z: -33 }, { x: 6.5, z: -35 }, { x: -7, z: -39.5 }, { x: 8.5, z: -40.5 },
];
const TOWER = { x1: -4, z1: -88, x2: 4, z2: -81.5, h: 2.5 };
const WHEELS = [
  { id: 'dotok', x: -8, z: -4, want: 0, name: 'ustava Sava → ribnjak', on: 'otvorena, voda ulazi', off: 'zatvorena' },
  { id: 'odvod', x: 8, z: -4, want: 1, name: 'ustava ribnjak → kanal', on: 'otvorena, voda izlazi', off: 'zatvorena' },
  { id: 'susjed', x: 0, z: 4, want: 0, name: 'ustava iz susjednog ribnjaka', on: 'otvorena, voda ulazi', off: 'zatvorena' },
];

// koliko je čaplji danas na gnijezdima (isto za sve pse istog dana)
export function heronsToday(rand) {
  const r = rand('caplje');
  const n = 3 + Math.floor(r() * 5); // 3..7
  const idx = NESTS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return { n, on: new Set(idx.slice(0, n)) };
}

function heronMesh(lam) {
  const g = new THREE.Group();
  const grey = lam(0x9aa3ab);
  const white = lam(0xe8ecef);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), grey);
  body.scale.set(0.8, 0.85, 1.4);
  body.position.y = 1.1;
  g.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 8), white);
  neck.position.set(0, 1.55, 0.32);
  neck.rotation.x = 0.35;
  g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white);
  head.position.set(0, 1.9, 0.45);
  g.add(head);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.3), lam(0x1f2328));
  cap.position.set(0, 1.97, 0.35);
  g.add(cap);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.42, 6), lam(0xd9a441));
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 1.88, 0.72);
  g.add(beak);
  for (const sx of [-0.1, 0.1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 5), lam(0x8a6a3a));
    leg.position.set(sx, 0.55, 0);
    g.add(leg);
  }
  const wings = [];
  for (const sx of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), grey);
    w.position.set(sx * 0.5, 1.15, -0.05);
    w.visible = false;
    g.add(w);
    wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}

function nestMesh(lam) {
  const g = new THREE.Group();
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.18, 6, 14), lam(0x7a5a32));
  nest.rotation.x = Math.PI / 2;
  nest.position.y = 0.55;
  g.add(nest);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.55, 6), lam(0x5a4028));
  post.position.y = 0.27;
  g.add(post);
  return g;
}

export const JELAS = {
  id: 'jelas',
  name: 'Ribnjaci Jelas',
  short: 'Jelas',
  icon: '🐦',
  theme: 'reeds',
  quest: 'jelas',
  zMax: 24,
  zMin: -92,
  zones: JELAS_ZONES,
  spawn: JELAS_SPAWN,
  entrance: { ...JELAS_ENTRANCE, prompt: 'kreni na ribnjake Jelas' },
  enterText: 'Kombi ornitologinje Nade vozi te do ribnjaka Jelas…',
  exitText: 'Vraćaš se kombijem na Ramarin…',
  exitIcon: '🐴',
  exitQuestion: 'Želiš li natrag na Ramarin?',
  lockedText: 'Ornitologinja Nada vodi na ribnjake. Prvo joj pomozi s pticama oko Ramarina (razina 8).',
  travelLines: ['Ribnjaci Jelas su dom čapljama, žličarkama i ždralovima. Ondje se hoda polako i tiho!', 'Nasip je poplavljen, a promatračnici fali ljestva. Snaći ćeš se, vjerujem ti.'],
  chestName: 'Kutija ornitologa',
  flags: { enter: 'jel_usao', chest: 'jel_skrinja' },
  rules: { heavySnaga: 7, pamet: 7 },
  rewards: { first: { bones: 480, xp: 540, item: 'glasses_dalekozor' }, daily: { bones: 180, xp: 210 } },
  ach: { done: 'jelas', coop: 'tamnica_coop', all: ['loznica', 'marsonija', 'jelas'], allId: 'tri_tamnice' },
  plaqueColors: ['#3d4a2a', '#c9a061', '#f3ead2'],
  mapBg: '#5d7a3c',
  rooms: [
    { zone: 'jel_ulaz', z1: 10, plaqueX: -6, plaque: 'RIBNJACI JELAS\nposebni ornitološki rezervat' },
    { zone: 'jel_ustave', z1: -16, plaqueX: -6, plaque: 'USTAVE\nvoda mora otići s nasipa', hint: { icon: '🌊', title: 'Poplavljen nasip', text: 'Put dalje je pod vodom. Tri kotača ustava ([E]) puštaju ili zatvaraju vodu. Pročitaj ploču uz put.' } },
    { zone: 'jel_kolonija', z1: -44, plaqueX: -6, plaque: 'KOLONIJA ČAPLJI\nhodaj polako · ne laj', hint: { icon: '🤫', title: 'Pssst… čaplje!', text: 'Prođi kolonijom polako: bez trčanja i bez laveža, inače ptice polete i moraš ispočetka. Usput prebroji čaplje!' } },
    { zone: 'jel_brojanje', z1: -66, plaqueX: -6, plaque: 'BROJANJE PTICA\nkoliko je čaplji na gnijezdima?', hint: { icon: '🔢', title: 'Brojanje ptica', text: 'Ornitolozi broje ptice. Postavi brojilo ([E]) na broj čaplji koje si {vidio|vidjela}, pa povuci polugu da javiš. Prazna gnijezda se ne broje!' } },
    { zone: 'jel_promatracnica', z1: -91.5, plaqueX: -8, plaque: 'PROMATRAČNICA\nljestve su pale · snađi se', hint: { icon: '🪜', title: 'Promatračnica', text: 'Na vrh nema ljestava. Doguraj balu i visoki sanduk uz promatračnicu kao stepenice, pa skači ([Skok]) gore.' } },
  ],
  gates: [
    { id: 'ulaz', z: 10, w: 6, kind: 'open' },
    { id: 'g1', z: -16, w: 6, kind: 'water', flag: 'jel_g1', cond: (m) => WHEELS.every((w) => m.sw(w.id) === w.want),
      toast: { icon: '🌊', title: 'Voda je otišla!', text: 'Nasip je izronio iz vode. Pred tobom je kolonija čaplji: hodaj polako i tiho.' } },
    { id: 'g2', z: -44, w: 4, kind: 'open', flag: 'jel_tiho' },
    { id: 'g3', z: -66, kind: 'gate', flag: 'jel_g3', cond: (m) => !!m.st.x.ok,
      toast: { icon: '🔢', title: 'Točno prebrojeno!', text: 'Nada će to upisati u knjigu ptica. Vrata do promatračnice su otvorena.' } },
  ],
  ledges: [TOWER],
  crates: [
    { id: 'bala', x: 6, z: -70, size: 1.3, h: 0.9, look: 'bale' },
    { id: 'visoki', x: -6, z: -76, size: 1.4, h: 1.7, heavy: true, icon: '📦' },
  ],
  switches: [
    ...WHEELS.map((w) => ({ id: w.id, kind: 'wheel', x: w.x, z: w.z, r: 0.5, solidH: 1.6, lockedBy: 'g1', doneText: 'Nasip je suh. Ustava je obavila svoje.',
      prompt: (v) => `okreni kotač: ${w.name} (${v ? w.on : w.off})` })),
    { id: 'broj', kind: 'counter', x: -3, z: -52, states: 10, icon: '🐦', r: 0.6, solidH: 1.5, lockedBy: 'g3', prompt: (v) => `brojilo čaplji: ${v} · [E] dodaj jednu` },
    { id: 'javi', kind: 'lever', x: 3, z: -52, prompt: 'povuci polugu · javi broj Nadi', lockedBy: 'g3' },
  ],
  readables: [
    { x: 8.5, z: 7, icon: '📋', title: 'Ploča o ustavama', prompt: 'pročitaj ploču o ustavama',
      lines: ['Ustava je drvena vrata u kanalu: kad je otvorena, voda teče, kad je zatvorena, voda stoji.', 'Da nasip izroni, voda mora otići: ZATVORI ustave koje pune ribnjak, a OTVORI onu koja ga prazni u kanal.', 'Zelena lampica znači da je ustava otvorena, crvena da je zatvorena.'] },
    { x: 9, z: -48, icon: '📒', title: 'Knjiga ptica', prompt: 'pročitaj knjigu ptica', tag: (m) => `PAMET ${m.attr('pamet')}/${m.rules.pamet}`,
      lines: (m) => {
        const base = ['Ornitolozi svake godine broje ptice na Jelasu. Tako znaju je li im dobro.', 'Broje se samo čaplje koje sjede na gnijezdima. Prazno gnijezdo se ne broji!'];
        return m.attr('pamet') >= m.rules.pamet
          ? [...base, `Tvoj pas je pametan i dobro pamti: na gnijezdima je danas sjedilo ${m.herons.n} čaplji.`]
          : [...base, `Pas s Pameti ${m.rules.pamet} (tvoj ima ${m.attr('pamet')}) zapamtio bi broj. Ti se slobodno vrati u koloniju i prebroji, polako!`];
      } },
  ],
  resets: [{ x: 10.2, z: -64, crates: ['bala', 'visoki'] }],
  chest: { x: 0, z: -85.5 },
  chestRequires: () => true,
  exit: { x: -9, z: -89, prompt: 'kombi · natrag na Ramarin' },
  initSwitches: () => ({ dotok: 1, odvod: 0, susjed: 1, broj: 0, javi: 0 }),
  onReset: (m) => {
    m.herons = heronsToday((k) => m.rand(k));
    m.scared = 0;
    m.tiho = false;
    m.st.x.ok = 0;
    if (m.heronMeshes) {
      m.heronMeshes.forEach((h, i) => {
        h.visible = m.herons.on.has(i);
        h.position.set(NESTS[i].x, 0, NESTS[i].z);
        h.userData.wings.forEach((w) => (w.visible = false));
      });
    }
  },
  onSwitch: (sw, m, local) => {
    if (sw.id !== 'javi' || !local) return;
    const g = m.game;
    if (m.sw('broj') === m.herons.n) {
      m.setX('ok', 1);
    } else {
      g.audio?.ui?.();
      g.ui.toast({ icon: '🐦', title: `${m.sw('broj')}? Nije točno`, text: m.sw('broj') > m.herons.n ? 'Previše! Jesi li {brojao|brojala} i prazna gnijezda? Vrati se polako i prebroji.' : 'Premalo. Vrati se u koloniju (polako!) i prebroji čaplje na gnijezdima.' });
    }
    // poluga se sama vrati
    m.st.sw.javi = 0;
    m.send('t:javi', { v: 0 });
  },
  decor: ({ root, colliders, lam, box, spec }) => {
    // ribnjaci s obje strane (iza trstike)
    const water = new THREE.MeshLambertMaterial({ color: 0x4d8a9a, transparent: true, opacity: 0.92, emissive: 0x0b2a33 });
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(70, 160), water);
      w.rotation.x = -Math.PI / 2;
      w.position.set(sx * 51, 0.02, -34);
      w.userData.razmakIgnore = true;
      root.add(w);
    }
    // prava trstika ispred i iznad ravnih zidova, da rub ribnjaka ne izgleda kao ograda
    {
      const mjesta = [];
      const red = (x1, z1, x2, z2, nx, nz) => {
        const n = Math.round(Math.hypot(x2 - x1, z2 - z1) / 0.55);
        for (let i = 0; i <= n; i++) {
          const k = slucaj(mjesta.length);
          mjesta.push([x1 + ((x2 - x1) * i) / n + nx * k * 0.3, z1 + ((z2 - z1) * i) / n + nz * k * 0.3, 0.8 + slucaj(mjesta.length + 0.5) * 0.45, k * 6.28]);
        }
      };
      for (const s of [-1, 1]) red(s * 11.85, 23.5, s * 11.85, -91.5, -s, 0);
      red(-11.5, 23.9, 11.5, 23.9, 0, -1);
      red(-11.5, -91.9, 11.5, -91.9, 0, 1);
      for (const g of spec.gates) if (g.kind !== 'none') for (const s of [-1, 1]) for (const st of [-1, 1]) {
        const rub = (g.x || 0) + s * ((g.w || 4) / 2 + 0.25);
        red(rub, g.z + st * 0.45, s * 11.6, g.z + st * 0.45, 0, st * 0.5);
      }
      // komadi od 20 m: ono što je iza kamere se ne crta
      const komadi = new Map();
      for (const m of mjesta) {
        const k = Math.floor(m[1] / 20);
        if (!komadi.has(k)) komadi.set(k, []);
        komadi.get(k).push(m);
      }
      const o = new THREE.Object3D();
      for (const dio of komadi.values()) {
        const im = new THREE.InstancedMesh(trskaGeo(), raslinjeMat(), dio.length);
        dio.forEach(([x, z, v, ry], i) => {
          o.position.set(x, 0, z);
          o.rotation.set(0, ry, 0);
          o.scale.set(1, v, 1);
          o.updateMatrix();
          im.setMatrixAt(i, o.matrix);
        });
        im.userData.razmakIgnore = true;
        root.add(im);
      }
    }
    // drvena staza kroz koloniju
    const plank = lam(0x9a7a4e);
    for (let z = -17.5; z > -43; z -= 0.8) box(3, 0.08, 0.66, plank, 0, 0.04, z, { shadow: false }).userData.razmakIgnore = true;
    // gnijezda na stupićima
    for (const n of NESTS) {
      const g = nestMesh(lam);
      g.position.set(n.x, 0, n.z);
      g.traverse((o) => { o.userData.razmakIgnore = true; });
      root.add(g);
      colliders.push(circleCollider(n.x, n.z, 0.6, 1.2));
    }
    // promatračnica: stupovi i krov iznad platforme
    const wood = lam(0x6b4a2a);
    for (const [x, z] of [[TOWER.x1 + 0.3, TOWER.z1 + 0.3], [TOWER.x2 - 0.3, TOWER.z1 + 0.3], [TOWER.x1 + 0.3, TOWER.z2 - 0.3], [TOWER.x2 - 0.3, TOWER.z2 - 0.3]]) {
      box(0.25, 3, 0.25, wood, x, TOWER.h + 1.5, z).userData.razmakIgnore = true;
    }
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6, 1.6, 4), lam(0x7a4a2a));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, TOWER.h + 3.8, (TOWER.z1 + TOWER.z2) / 2);
    roof.userData.razmakIgnore = true;
    root.add(roof);
    // pale ljestve uz promatračnicu (samo ukras)
    const ladder = new THREE.Group();
    for (const sx of [-0.3, 0.3]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.6), wood);
      rail.position.set(sx, 0.05, 0);
      ladder.add(rail);
    }
    for (let i = 0; i < 6; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.06), wood);
      rung.position.set(0, 0.06, -1.1 + i * 0.44);
      ladder.add(rung);
    }
    ladder.position.set(8, 0, -86);
    ladder.rotation.y = 0.5;
    ladder.traverse((o) => { o.userData.razmakIgnore = true; });
    root.add(ladder);
    // trstika i rogoz u kutovima (ukras uz zid)
    const reed = lam(0x7d8f45);
    for (let i = 0; i < 40; i++) {
      const x = (i % 2 ? 1 : -1) * (10.8 + ((i * 7) % 5) * 0.12);
      const z = 20 - i * 2.7;
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 2 + (i % 3) * 0.4, 4), reed);
      r.position.set(x, 1, z);
      r.userData.razmakIgnore = true;
      root.add(r);
    }
  },
  build: (m) => {
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
    m.heronMeshes = NESTS.map((n, i) => {
      const h = heronMesh(lam);
      h.position.set(n.x, 0, n.z);
      h.rotation.y = n.x < 0 ? Math.PI / 2 - 0.3 + i * 0.1 : -Math.PI / 2 + 0.3 - i * 0.1;
      m.group.add(h);
      return h;
    });
    // ptice koje kruže iznad ribnjaka (ukras)
    m.flyers = [];
    const tex = canvasTex(64, (ctx, s) => {
      ctx.strokeStyle = '#2a2a2a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(6, 30);
      ctx.quadraticCurveTo(18, 18, 32, 32);
      ctx.quadraticCurveTo(46, 18, 58, 30);
      ctx.stroke();
    });
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.scale.set(1.4, 1.4, 1);
      m.group.add(s);
      m.flyers.push({ s, cx: (i % 2 ? 1 : -1) * (22 + i * 3), cz: -10 - i * 11, r: 6 + i, ph: i * 1.3, y: 9 + (i % 3) * 2 });
    }
  },
  update: (dt, m) => {
    const g = m.game;
    const t = g.time;
    for (const f of m.flyers) f.s.position.set(f.cx + Math.cos(t * 0.3 + f.ph) * f.r, f.y + Math.sin(t * 1.3 + f.ph) * 0.4, f.cz + Math.sin(t * 0.3 + f.ph) * f.r);
    // čaplje: polete kad ih se preplaši, vrate se nakon par sekundi
    if (m.scared > 0) {
      m.scared -= dt;
      const k = Math.max(0, m.scared);
      m.heronMeshes.forEach((h, i) => {
        if (!h.visible) return;
        const up = k > 2 ? (3.2 - k) * 6 : k * 3.6; // gore, pa natrag dolje
        h.position.y = Math.max(0, up);
        h.userData.wings.forEach((w) => { w.visible = h.position.y > 0.2; w.rotation.z = Math.sin(t * 18 + i) * 0.6 * (w.position.x > 0 ? 1 : -1); });
      });
      if (m.scared <= 0) m.heronMeshes.forEach((h) => { h.position.y = 0; h.userData.wings.forEach((w) => (w.visible = false)); });
    } else if (m.gateOpen('g1')) {
      // tiho kroz koloniju: trk preplaši ptice
      const inQ = g.pos.x > QUIET.x1 && g.pos.x < QUIET.x2 && g.pos.z > QUIET.z1 && g.pos.z < QUIET.z2;
      if (inQ && g.anim === 'run') m.spec.scare(m, '{Trčao|Trčala} si!');
      else if (g.pos.z < QUIET.z1) m.tiho = true;
    }
  },
  scare: (m, why) => {
    const g = m.game;
    m.scared = 3.2;
    g.audio?.ui?.();
    g.ui.toast({ icon: '🐦', title: 'Čaplje su poletjele!', text: `${why} Ptice su se uplašile. Vrati se na početak staze i prođi polako, bez trčanja i bez laveža.` });
    setTimeout(() => {
      if (m.inRegion() && !m.game.traveling) {
        g.pos.set(BACK.x, 0, BACK.z);
        g.vel?.set?.(0, 0, 0);
        g.ry = Math.PI;
        g.yaw = g.ry + Math.PI;
        g.snapCamera = true;
      }
    }, 700);
  },
  onBark: (m) => {
    const g = m.game;
    if (m.scared > 0 || !m.gateOpen('g1')) return;
    const inQ = g.pos.x > QUIET.x1 && g.pos.x < QUIET.x2 && g.pos.z > QUIET.z1 && g.pos.z < QUIET.z2;
    if (inQ) m.spec.scare(m, '{Zalajao|Zalajala} si!');
  },
  onSniff: (m) => {
    const g = m.game;
    if (g.pos.z > -16 && g.pos.z < 10 && !m.gateOpen('g1')) {
      const bad = WHEELS.find((w) => m.sw(w.id) !== w.want);
      if (bad) g.ui.toast({ icon: '👃', title: 'Miris vode', text: `Kod kotača „${bad.name}” voda ide krivo. ${bad.want ? 'Otvori' : 'Zatvori'} ga.` });
    }
  },
  tracker: [
    { label: 'ustave', done: (m) => m.gateOpen('g1') },
    { label: 'tiho kroz koloniju', done: (m) => !!m.tiho || m.gateOpen('g3') },
    { label: 'brojanje', done: (m) => m.gateOpen('g3') },
    { label: 'promatračnica', done: (m) => m.st.ch },
  ],
  // ulaz na Ramarinu: drvena kapija sa znakom rezervata i dalekozorom
  entranceProp: (g, cols, { lam }) => {
    const wood = lam(0x6b4a2a);
    for (const sx of [-2, 2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 0.35), wood);
      p.position.set(sx, 1.6, 0);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0, 0.4, 0.4, 3.2]);
    }
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: canvasTex(256, (ctx, s, h) => {
      ctx.fillStyle = '#3d4a2a';
      ctx.fillRect(0, 0, s, h);
      ctx.fillStyle = '#f3ead2';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('RIBNJACI JELAS 🐦', s / 2, h / 2 + 2, s - 16);
    }, 1, 48) }));
    sign.position.set(0, 3, 0.2);
    g.add(sign);
    const top = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 0.3), wood);
    top.position.set(0, 3.5, 0);
    g.add(top);
    // dalekozor na stalku
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 6), lam(0x3a3a3a));
    stand.position.set(3.2, 0.6, 0.8);
    g.add(stand);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 10), lam(0x2f5d7a));
    scope.rotation.x = Math.PI / 2.4;
    scope.position.set(3.2, 1.25, 0.8);
    g.add(scope);
    cols.push([3.2, 0.8, 0.3, 0.3, 1.3]);
  },
};
