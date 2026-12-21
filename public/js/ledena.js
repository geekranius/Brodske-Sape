// Ledena špilja na Papuku: tamnica bez borbe. Ledeni blokovi koji se guraju na ploče,
// ledene svirale (zalaj od najduže do najkraće), topli izvori (ventili) i smrznuti slap
// na koji se penje po grudi i bloku leda. Pogon je u tamnica.js.
import * as THREE from 'three';
import { circleCollider } from './physics.js';
import { LEDENA_ZONES, LEDENA_SPAWN, LEDENA_ENTRANCE } from './content.js';
import { canvasTex } from './tamnica.js';

const VALVES = ['t1', 't2', 't3', 't4'];
const LINKS = { t1: ['t2'], t2: ['t1', 't3'], t3: ['t2', 't4'], t4: ['t3'] };
const SLAP = { x1: -4, z1: -93, x2: 4, z2: -86, h: 2.5 };
// ledene svirale: redom od najduže do najkraće (svira se tim redom), ali stoje izmiješano
const SVIRALE = [
  { x: 5, z: -24, h: 2.6 },
  { x: -6, z: -31, h: 2.2 },
  { x: 7, z: -33, h: 1.8 },
  { x: -3, z: -22, h: 1.4 },
  { x: 1, z: -35, h: 1.0 },
];

export function toplaRjesenja(state) {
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

export const LEDENA = {
  id: 'ledena',
  name: 'Ledena špilja',
  short: 'Ledena špilja',
  icon: '🧊',
  theme: 'ice',
  quest: 'ledena',
  zMax: 24,
  zMin: -96,
  zones: LEDENA_ZONES,
  spawn: LEDENA_SPAWN,
  entrance: { ...LEDENA_ENTRANCE, prompt: 'uđi u Ledenu špilju' },
  enterText: 'Ulaziš u Ledenu špilju. Svjetiljka obasjava led koji svjetluca…',
  exitText: 'Izlaziš iz špilje natrag na snijeg Papuka…',
  exitIcon: '❄️',
  exitQuestion: 'Želiš li natrag na Papuk?',
  lockedText: 'Speleologinja Nina vodi u špilju. Prvo upoznaj Papuk (razina 8).',
  travelLines: ['Ledena špilja je puna leda: blokovi, svirale, topli izvori i smrznuti slap.', 'Sve je sigurno, samo klizavo. Sretno, mali speleologu!'],
  chestName: 'Škrinja Ledene špilje',
  flags: { enter: 'led_usao', chest: 'led_skrinja' },
  rules: { heavySnaga: 8, pamet: 8, seqNjuh: 7 },
  rewards: { first: { bones: 520, xp: 600, item: 'charm_ledeni' }, daily: { bones: 190, xp: 230 } },
  ach: { done: 'ledena', coop: 'tamnica_coop' },
  plaqueColors: ['#1f4f7a', '#bfe3f2', '#ffffff'],
  mapBg: '#9fc4d8',
  rooms: [
    { zone: 'led_ulaz', z1: 10, plaque: 'LEDENA ŠPILJA\nPapuk · led, sige i tišina' },
    { zone: 'led_blokovi', z1: -14, plaque: 'LEDENI BLOKOVI\nobje ploče otapaju ledeni zid', hint: { icon: '🧊', title: 'Ledeni blokovi', text: 'Dvije ploče na podu otapaju ledeni zid. Stani iza bloka leda i guraj ga na ploču. Treba oba bloka!' } },
    { zone: 'led_svirale', z1: -40, plaque: 'LEDENE SVIRALE\nod najduže do najkraće', hint: { icon: '🎵', title: 'Ledene svirale', text: 'Zalaj ([B]) kod svake svirale, od najduže do najkraće. Duga svira duboko, kratka visoko.' } },
    { zone: 'led_izvori', z1: -64, plaque: 'TOPLI IZVORI\nsva četiri moraju teći', hint: { icon: '♨️', title: 'Topli izvori', text: 'Svaki ventil okrene i susjede. Kad sva četiri puštaju toplu vodu (zeleno), led se otopi.' } },
    { zone: 'led_slap', z1: -95, plaque: 'SMRZNUTI SLAP\ngruda, pa blok, pa gore', hint: { icon: '🧗', title: 'Smrznuti slap', text: 'Na vrh slapa nema stepenica. Doguraj nisku grudu i visoki blok leda kao stepenice, pa skači ([Skok]).' } },
  ],
  gates: [
    { id: 'ulaz', z: 10, w: 6, kind: 'open' },
    { id: 'g1', z: -14, kind: 'ice', flag: 'led_g1', hold: 0.6, cond: (m) => m.plate('p1') && m.plate('p2'),
      toast: { icon: '💧', title: 'Ledeni zid se otopio!', text: 'Obje ploče su pritisnute. Iza zida čuješ zvonjavu leda…' } },
    { id: 'g2', z: -40, kind: 'ice', flag: 'led_g2', cond: (m) => m.seqDone('svirale'),
      toast: { icon: '🎵', title: 'Ledena melodija!', text: 'Svirale su zasvirale od najdublje do najviše. Zid se otopio.' } },
    { id: 'g3', z: -64, kind: 'ice', flag: 'led_g3', cond: (m) => VALVES.every((id) => m.sw(id) === 1),
      toast: { icon: '♨️', title: 'Topla voda teče!', text: 'Sva četiri izvora puštaju toplu vodu. Zadnji zid se otopio.' } },
  ],
  ledges: [SLAP],
  plates: [
    { id: 'p1', x: -5, z: -9, icon: '🧊', color: 0x9fc4d8 },
    { id: 'p2', x: 5, z: -9, icon: '🧊', color: 0x9fc4d8 },
  ],
  crates: [
    { id: 'B1', x: -5, z: 3, size: 1.3, h: 1.1, look: 'ice' },
    { id: 'B2', x: 6, z: -2, size: 1.3, h: 1.1, look: 'ice' },
    { id: 'gruda', x: 6, z: -70, size: 1.3, h: 0.9, look: 'snow' },
    { id: 'blok', x: -6, z: -76, size: 1.4, h: 1.7, heavy: true, look: 'ice', icon: '🧊' },
  ],
  switches: [
    ...VALVES.map((id, i) => ({ id, kind: 'valve', x: -6 + i * 4, z: -51, links: LINKS[id], lockedBy: 'g3', doneText: 'Topla voda teče. Izvori su obavili svoje.',
      prompt: (v) => `okreni ventil izvora ${i + 1} (${v ? 'teče topla voda' : 'zatvoren'})` })),
  ],
  seqs: [
    { id: 'svirale', by: 'bark', r: 2.6, njuh: 7,
      items: SVIRALE.map((s, i) => ({ ...s, icon: '🎵', name: `svirala ${i + 1}`, color: 0xbfe9f7 })),
      doneToast: { icon: '🎵', title: 'Ledena melodija', text: 'Sve svirale su zasvirale.' },
      nextText: 'Lijepo zvuči! Koja je sljedeća, malo kraća?',
      wrongText: 'Počni od najduže svirale.' },
  ],
  readables: [
    { x: 9.5, z: 14, icon: '📜', title: 'Ploča o sigama', prompt: 'pročitaj ploču o sigama',
      lines: ['U špiljama kapljice vode tisućama godina grade sige: stalaktiti vise sa stropa, a stalagmiti rastu s poda.', 'U Ledenoj špilji zimi se voda smrzne pa umjesto siga rastu ledenice. Nemoj ih lizati!'] },
    { x: 9.5, z: -20, icon: '🎵', title: 'Ploča o sviralama', prompt: 'pročitaj ploču o sviralama',
      lines: ['Što je ledena svirala dulja, to dublje zvuči. Kratka zvuči visoko, kao zvončić.', 'Zalaj kod svirala od najduže do najkraće. Ako pogriješiš, kreni ispočetka od najduže.'] },
    { x: -9.5, z: -44.5, icon: '🌡️', title: 'Termometar', prompt: 'pogledaj termometar', tag: (m) => `PAMET ${m.attr('pamet')}/${m.rules.pamet}`,
      lines: (m) => {
        const sol = toplaRjesenja(Object.fromEntries(VALVES.map((id) => [id, m.sw(id)])));
        const names = sol.map((id) => VALVES.indexOf(id) + 1).join(' i ');
        const base = 'Svaki ventil, kad ga okreneš, okrene i ventile odmah do sebe. Treba da sva četiri puštaju toplu vodu (zeleno svjetlo).';
        if (VALVES.every((id) => m.sw(id) === 1)) return ['Termometar pokazuje toplo. Voda teče!'];
        return m.attr('pamet') >= m.rules.pamet
          ? [base, `Tvoj pas je pametan i odmah vidi: okreni ${sol.length > 1 ? 'ventile' : 'ventil'} ${names}, svaki samo jednom.`]
          : [base, `Pas s Pameti ${m.rules.pamet} (tvoj ima ${m.attr('pamet')}) odmah bi znao koje. Probaj ovako: kreni s lijeva i okreni svaki ventil čiji je LIJEVI susjed crven.`];
      } },
  ],
  resets: [
    { x: 10, z: 6, crates: ['B1', 'B2'] },
    { x: 10.2, z: -67, crates: ['gruda', 'blok'] },
  ],
  chest: { x: 0, z: -89.5 },
  chestRequires: () => true,
  exit: { x: -9, z: -92, prompt: 'izlaz · natrag na Papuk' },
  initSwitches: (rand) => {
    const r = rand('izvori');
    const s = { t1: 1, t2: 1, t3: 1, t4: 1 };
    let mask = 0;
    while (!mask) mask = Math.floor(r() * 16);
    VALVES.forEach((id, i) => {
      if (!(mask & (1 << i))) return;
      for (const t of [id, ...LINKS[id]]) s[t] = 1 - s[t];
    });
    if (VALVES.every((id) => s[id] === 1)) s.t1 = 0;
    return s;
  },
  decor: ({ root, colliders, lam }) => {
    // ledenice sa stropa i stalagmiti uz zidove (ukras)
    const ice = new THREE.MeshLambertMaterial({ color: 0xdff6ff, emissive: 0x15394a, transparent: true, opacity: 0.85 });
    for (let z = 20; z > -94; z -= 3.3) {
      for (const sx of [-1, 1]) {
        const ic = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.2 + ((z * 7) % 3 + 3) * 0.2, 6), ice);
        ic.rotation.x = Math.PI;
        ic.position.set(sx * (10.5 - ((z * 3) % 2 + 2) * 0.3), 6.2, z);
        ic.userData.razmakIgnore = true;
        root.add(ic);
      }
    }
    for (const [x, z] of [[-10.6, -3], [10.6, -28], [-10.6, -58], [10.6, -80]]) {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.6, 7), ice);
      st.position.set(x, 0.8, z);
      st.userData.razmakIgnore = true;
      root.add(st);
      colliders.push(circleCollider(x, z, 0.5, 1.6));
    }
    // smrznuti slap iza platforme
    const fall = new THREE.Mesh(new THREE.BoxGeometry(7, 6.5, 0.8), new THREE.MeshLambertMaterial({ color: 0xbfe9f7, emissive: 0x1d4a5a, transparent: true, opacity: 0.8 }));
    fall.position.set(0, 3.25, SLAP.z1 - 0.5);
    fall.userData.razmakIgnore = true;
    root.add(fall);
    // para iznad toplih izvora
    const steam = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(64, (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }), transparent: true, depthWrite: false }));
    steam.position.set(0, 2.2, -53);
    steam.userData.razmakIgnore = true;
    root.add(steam);
    void lam;
  },
  entranceProp: (g, cols, { lam: lm }) => {
    // ledeni luk u stijeni
    const rock = lm(0x7d7f86);
    const ice = new THREE.MeshLambertMaterial({ color: 0xbfe9f7, emissive: 0x15394a, transparent: true, opacity: 0.9 });
    for (const sx of [-2, 2]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.4, 1.1), rock);
      p.position.set(sx, 1.7, 0);
      p.castShadow = true;
      g.add(p);
      cols.push([sx, 0, 1.1, 1.1, 3.4]);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 1.2), rock);
    top.position.set(0, 3.6, 0);
    g.add(top);
    for (let i = 0; i < 6; i++) {
      const ic = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6 + (i % 3) * 0.25, 6), ice);
      ic.rotation.x = Math.PI;
      ic.position.set(-1.5 + i * 0.6, 2.9, 0.5);
      g.add(ic);
    }
    const hole = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.05, 2.6), new THREE.MeshBasicMaterial({ color: 0x0d1a22 }));
    hole.position.set(0, 0.03, -0.3);
    g.add(hole);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), new THREE.MeshBasicMaterial({ map: canvasTex(256, (ctx, s, h) => {
      ctx.fillStyle = '#1f4f7a';
      ctx.fillRect(0, 0, s, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('LEDENA ŠPILJA 🧊', s / 2, h / 2 + 2);
    }, 1, 48) }));
    sign.position.set(0, 4.35, 0.62);
    g.add(sign);
  },
  entranceSignY: 5.2,
};
