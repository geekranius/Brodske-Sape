// Veliko stablo vještina (kao u Path of Exile / Diablo / GW2): šest grana oko „Srca Broda”,
// svaka grana se račva u dva puta s istaknutim (notable) čvorovima i završava ključnom vještinom
// (keystone) koja nešto jako daje, a nešto uzima. Mostovi spajaju susjedne grane.
// Svaki pas počinje u svojoj grani i ima svoju „Dušu psa” koju samo on može uzeti.

import { sumFx } from './fx.js';

// redoslijed oko kruga (susjedi su povezani mostovima)
export const BRANCHES = [
  {
    id: 'snaga', name: 'Kopač i snagator', icon: '💪', color: '#e0734f', attr: 'snaga',
    start: { attrs: { snaga: 1 }, dig: 0.05 },
    path: [{ dig: 0.06 }, { bark: 0.06, attrs: { snaga: 1 } }],
    L: { name: 'Kopanje', nodes: [
      { n: 'Kopač', fx: { dig: 0.1, flags: ['kopac'] } },
      { fx: { dig: 0.06 } },
      { fx: { bones: 0.04 } },
      { n: 'Rudar', fx: { dig: 0.15, luck: 0.03 } },
      { n: 'Bager', fx: { dig: 0.5, speed: -0.06 } },
    ] },
    R: { name: 'Glas', nodes: [
      { n: 'Glas', fx: { bark: 0.2 } },
      { fx: { bark: 0.08 } },
      { fx: { attrs: { snaga: 1 } } },
      { n: 'Gromki lavež', fx: { bark: 0.25, herd: 0.1 } },
      { n: 'Tvrdoglavi', fx: { attrs: { snaga: 3 }, jump: -0.08 } },
    ] },
  },
  {
    id: 'spretnost', name: 'Atletičar', icon: '🤸', color: '#6cc0ff', attr: 'spretnost',
    start: { speed: 0.03, attrs: { spretnost: 1 } },
    path: [{ speed: 0.04 }, { jump: 0.05 }],
    L: { name: 'Trk', nodes: [
      { n: 'Brze šape', fx: { speed: 0.08 } },
      { fx: { speed: 0.04 } },
      { fx: { attrs: { spretnost: 1 } } },
      { n: 'Miran hod', fx: { speed: 0.05, flags: ['mud'] } },
      { n: 'Vučji trk', fx: { speed: 0.15, swim: -0.15 } },
    ] },
    R: { name: 'Skokovi', nodes: [
      { n: 'Akrobat', fx: { jump: 0.05, flags: ['doublejump'] } },
      { fx: { jump: 0.05 } },
      { fx: { jump: 0.05 } },
      { n: 'Opruga', fx: { jump: 0.15 } },
      { n: 'Pero', fx: { jump: 0.25, bark: -0.15 } },
    ] },
  },
  {
    id: 'izdrzljivost', name: 'Plivač i putnik', icon: '🫁', color: '#5fb3a5', attr: 'izdrzljivost',
    start: { swim: 0.06, attrs: { izdrzljivost: 1 } },
    path: [{ buff: 0.06 }, { swim: 0.08 }],
    L: { name: 'Voda', nodes: [
      { n: 'Plivač', fx: { swim: 0.2 } },
      { fx: { swim: 0.08 } },
      { fx: { attrs: { izdrzljivost: 1 } } },
      { n: 'Vodootporan', fx: { swim: 0.1, flags: ['waterproof'] } },
      { n: 'Morski pas', fx: { swim: 0.4, speed: -0.04 } },
    ] },
    R: { name: 'Put', nodes: [
      { n: 'Jahač', fx: { flags: ['rider'] } },
      { fx: { buff: 0.08 } },
      { fx: { speed: 0.03 } },
      { n: 'Dugi dah', fx: { buff: 0.2, energija: 0.1 } },
      { n: 'Maratonac', fx: { buff: 0.5, energija: 0.25, xp: -0.05 } },
    ] },
  },
  {
    id: 'njuh', name: 'Tragač', icon: '👃', color: '#d2a93f', attr: 'njuh',
    start: { sniff: 0.06, attrs: { njuh: 1 } },
    path: [{ sniff: 0.05 }, { see: 0.08 }],
    L: { name: 'Noćni lov', nodes: [
      { n: 'Noćni vid', fx: { flags: ['night'] } },
      { fx: { reveal: 3 } },
      { fx: { sniff: 0.06 } },
      { n: 'Supernjuh', fx: { flags: ['supersniff'] } },
      { n: 'Kompas u nosu', fx: { flags: ['dowsing'], bones: -0.05 } },
    ] },
    R: { name: 'Arheologija', nodes: [
      { n: 'Tragač', fx: { dig: 0.15, see: 0.15 } },
      { fx: { luck: 0.02 } },
      { fx: { attrs: { njuh: 1 } } },
      { n: 'Arheolog', fx: { luck: 0.06 } },
      { n: 'Tartufar', fx: { luck: 0.12, see: 0.3, bones: -0.1 } },
    ] },
  },
  {
    id: 'pamet', name: 'Učenjak', icon: '🧠', color: '#b48cff', attr: 'pamet',
    start: { xp: 0.04, attrs: { pamet: 1 } },
    path: [{ xp: 0.03 }, { attrs: { pamet: 1 } }],
    L: { name: 'Dresura', nodes: [
      { n: 'Dresura', fx: { xp: 0.1 } },
      { fx: { xp: 0.04 } },
      { fx: { xp: 0.04 } },
      { n: 'Čitač runa', fx: { flags: ['read'] } },
      { n: 'Mudrost starog psa', fx: { xp: 0.25, speed: -0.06 } },
    ] },
    R: { name: 'Snalažljivost', nodes: [
      { n: 'Veća torba', fx: { bag: 2 } },
      { fx: { shop: -0.03 } },
      { fx: { attrs: { pamet: 1 } } },
      { n: 'Pametna torba', fx: { bag: 2, xp: 0.05 } },
      { n: 'Profesor', fx: { attrs: { pamet: 3 }, xp: 0.08, jump: -0.08 } },
    ] },
  },
  {
    id: 'sarm', name: 'Vođa čopora', icon: '💖', color: '#ff8fb1', attr: 'sarm',
    start: { bones: 0.04, attrs: { sarm: 1 } },
    path: [{ herd: 0.08 }, { bones: 0.04 }],
    L: { name: 'Sreća', nodes: [
      { n: 'Sreća', fx: { bones: 0.1 } },
      { fx: { bones: 0.04 } },
      { fx: { luck: 0.02 } },
      { n: 'Sretna šapa', fx: { flags: ['lucky'] } },
      { n: 'Zlatna šapa', fx: { bones: 0.25, xp: -0.1 } },
    ] },
    R: { name: 'Prijatelji', nodes: [
      { n: 'Prijatelj svih', fx: { herd: 0.2, shop: -0.04 } },
      { fx: { attrs: { sarm: 1 } } },
      { fx: { herd: 0.08 } },
      { n: 'Pjesma čopora', fx: { bark: 0.1, shop: -0.05 } },
      { n: 'Čopor', fx: { pack: 0.15 } },
    ] },
  },
];

// mostovi između susjednih grana (indeks i i i+1)
const BRIDGE_FX = [
  { attrs: { snaga: 1, spretnost: 1 } },
  { speed: 0.03, swim: 0.05 },
  { swim: 0.05, sniff: 0.05 },
  { sniff: 0.04, xp: 0.03 },
  { xp: 0.03, bones: 0.03 },
  { bones: 0.03, dig: 0.06 },
];

// vrh svake grane: čvor koji jača moći (redoslijed kao BRANCHES)
const MOC_VRH = [
  { n: 'Potres šape', fx: { pow: 0.12, attrs: { snaga: 2 } } },
  { n: 'Nezaustavljiv', fx: { cdr: 0.08, speed: 0.04 } },
  { n: 'Beskrajni dah', fx: { pow: 0.12, buff: 0.15, energija: 0.15 } },
  { n: 'Nos za čaroliju', fx: { cdr: 0.08, luck: 0.04 } },
  { n: 'Bistra glava', fx: { cdr: 0.1, xp: 0.04 } },
  { n: 'Srce čopora', fx: { pow: 0.12, pack: 0.05 } },
];

// Domovi pasa: grana u kojoj pas počinje i njegova „Duša psa”
export const DOG_HOME = {
  roxy: { branch: 'spretnost', soul: { n: 'Vjetar s Korza', fx: { speed: 0.08, jump: 0.04 } } },
  mo: { branch: 'njuh', soul: { n: 'Stari nos', fx: { sniff: 0.15, flags: ['supersniff'] } } },
  koda: { branch: 'snaga', soul: { n: 'Opruga od psa', fx: { jump: 0.1, flags: ['doublejump'] } } },
  rexe: { branch: 'sarm', soul: { n: 'Čuvarica čopora', fx: { herd: 0.25, bark: 0.15, pack: 0.05 } } },
  balto: { branch: 'izdrzljivost', soul: { n: 'Saonice', fx: { swim: 0.2, buff: 0.1, flags: ['waterproof'] } } },
  moj: { branch: 'pamet', soul: { n: 'Moj jedini', fx: { attrs: { sve: 1 } } } },
};
export const homeOf = (dogId) => DOG_HOME[dogId] || DOG_HOME.moj;

// ---------------------------------------------------------------- izgradnja grafa
function polar(r, deg) {
  const a = (deg * Math.PI) / 180;
  return { x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r) };
}

function build() {
  const nodes = {};
  const links = [];
  const add = (n) => (nodes[n.id] = n);
  const link = (a, b) => links.push([a, b]);
  add({ id: 'srce', kind: 'notable', name: 'Srce Broda', icon: '💛', branch: null, fx: { speed: 0.03, jump: 0.03, sniff: 0.03, bark: 0.03, xp: 0.03, bones: 0.03 }, x: 0, y: 0 });
  BRANCHES.forEach((b, bi) => {
    const ang = -90 + bi * 60;
    const id = (s) => `${b.id}_${s}`;
    add({ id: id('start'), kind: 'start', name: `Početak: ${b.name}`, icon: b.icon, branch: b.id, fx: b.start, ...polar(95, ang) });
    link('srce', id('start'));
    add({ id: id('p1'), kind: 'small', name: b.name, branch: b.id, fx: b.path[0], ...polar(160, ang) });
    add({ id: id('p2'), kind: 'small', name: b.name, branch: b.id, fx: b.path[1], ...polar(225, ang) });
    link(id('start'), id('p1'));
    link(id('p1'), id('p2'));
    for (const side of ['L', 'R']) {
      const sgn = side === 'L' ? -1 : 1;
      const radii = [290, 350, 410, 470, 545];
      const offs = [13, 16, 17, 17, 11];
      let prev = id('p2');
      b[side].nodes.forEach((nd, i) => {
        const kind = i === 4 ? 'keystone' : nd.n ? 'notable' : 'small';
        const nid = id(`${side}${i + 1}`);
        add({ id: nid, kind, name: nd.n || `${b.name}: ${b[side].name}`, branch: b.id, path: b[side].name, fx: nd.fx, ...polar(radii[i], ang + sgn * offs[i]) });
        link(prev, nid);
        prev = nid;
      });
    }
    // vanjski prsten (v1.23): čvorovi moći iza istaknutih vještina, spojeni preko vrha grane
    add({ id: id('M1'), kind: 'small', name: `${b.name}: snaga moći`, branch: b.id, fx: { pow: 0.05 }, ...polar(590, ang - 19) });
    add({ id: id('M2'), kind: 'small', name: `${b.name}: brzina moći`, branch: b.id, fx: { cdr: 0.03 }, ...polar(590, ang + 19) });
    add({ id: id('MV'), kind: 'moc', name: MOC_VRH[bi].n, icon: '⚡', branch: b.id, fx: MOC_VRH[bi].fx, ...polar(655, ang) });
    link(id('L4'), id('M1'));
    link(id('R4'), id('M2'));
    link(id('M1'), id('MV'));
    link(id('M2'), id('MV'));
    // Duša psa: uz početak grane, samo za pse kojima je to dom
    for (const [dogId, h] of Object.entries(DOG_HOME)) {
      if (h.branch !== b.id) continue;
      add({ id: `dusa_${dogId}`, kind: 'soul', name: `Duša psa: ${h.soul.n}`, icon: '✨', branch: b.id, dog: dogId, fx: h.soul.fx, ...polar(150, ang + 24) });
      link(id('start'), `dusa_${dogId}`);
    }
  });
  // mostovi
  BRANCHES.forEach((b, bi) => {
    const nb = BRANCHES[(bi + 1) % BRANCHES.length];
    const ang = -90 + bi * 60 + 30;
    const mid = `most_${b.id}_${nb.id}`;
    add({ id: mid, kind: 'small', name: `Most: ${b.name} – ${nb.name}`, branch: null, fx: BRIDGE_FX[bi], ...polar(245, ang) });
    link(`${b.id}_p2`, mid);
    link(mid, `${nb.id}_p2`);
  });
  const adj = {};
  for (const id of Object.keys(nodes)) adj[id] = [];
  for (const [a, b] of links) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return { nodes, links, adj };
}

export const TREE = build();
export const TREE_NODES = TREE.nodes;

export const TREE_RULES = { respecCost: 200 };

// početni (besplatni) čvor psa
export function startNode(dogId) {
  return `${homeOf(dogId).branch}_start`;
}

// Smije li pas uzeti čvor: mora biti susjed nečega što već ima (ili njegov početak),
// „Duša psa” samo za svog psa.
export function canAllocate(owned, id, dogId) {
  const n = TREE.nodes[id];
  if (!n) return false;
  const set = owned instanceof Set ? owned : new Set(owned);
  if (set.has(id)) return false;
  if (n.kind === 'soul' && n.dog !== (DOG_HOME[dogId] ? dogId : 'moj')) return false;
  const start = startNode(dogId);
  if (id === start) return true;
  return TREE.adj[id].some((nb) => set.has(nb) || nb === start);
}

// Može li se čvor maknuti (refund) bez da se stablo raspadne: ostali čvorovi moraju i dalje
// biti spojeni s početkom psa.
export function canRemove(owned, id, dogId) {
  const set = new Set(owned);
  if (!set.has(id)) return false;
  set.delete(id);
  const start = startNode(dogId);
  const seen = new Set([start]);
  const q = [start];
  while (q.length) {
    const c = q.shift();
    for (const nb of TREE.adj[c]) if (set.has(nb) && !seen.has(nb)) {
      seen.add(nb);
      q.push(nb);
    }
  }
  for (const s of set) if (s !== start && !seen.has(s)) return false;
  return true;
}

// Svi učinci iz stabla: početak psa je uvijek uključen.
export function treeFx(owned, dogId) {
  const ids = new Set(owned || []);
  ids.add(startNode(dogId));
  return [...ids].map((id) => TREE.nodes[id]?.fx).filter(Boolean);
}

export function treeSummary(owned, dogId) {
  return sumFx(treeFx(owned, dogId));
}
