// Istraživanje bez borbe: pas njuši (F), kopa rupe s blagom (E) i vraća izgubljene stvari vlasnicima.
// Rupe se pune ponovno nakon nekoliko minuta, pa se isplati vraćati i "grindati" po svijetu.
import * as THREE from 'three';
import { snopSvjetla } from './effects.js';
import { DIG, COLLECTIONS, COLLECTIONS_ALL_REWARD, LOST_ITEMS, LOST, ITEMS, RARITY, TREATS, ALL_NPCS } from './content.js';
import { zauzetaMjesta } from './razmak.js';

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const NPC_BY_ID = Object.fromEntries(ALL_NPCS.map((n) => [n.id, n]));
const COLLECTION_BY_REGION = Object.fromEntries(COLLECTIONS.map((c) => [c.region, c]));

// slobodno mjesto na travi: nije u zgradi, vodi, na cesti ni preblizu ljudima
function freeSpot(world, x, z, avoid) {
  if (world.isBlocked(x, z, 0.9, 0) || world.isBlocked(x, z, 0.9, 0.6)) return false;
  for (const [ox, oz] of [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) if (world.isWater(x + ox, z + oz)) return false;
  // brdovit teren (Dilj): rupa ne smije biti na strmini; inače samo na ravnom tlu
  const gy = world.groundHeight(x, z);
  if (world.hilly ? Math.abs(world.groundHeight(x + 1, z) - gy) + Math.abs(world.groundHeight(x, z + 1) - gy) > 0.7 : Math.abs(gy) > 0.5) return false;
  if (world.hilly && (world.isBlocked(x, z, 0.9, gy) || world.isBlocked(x, z, 0.9, gy + 0.6))) return false;
  for (const r of [...(world.roads || []), ...(world.noDig || [])]) if (naCesti(r, x, z, 0.5)) return false;
  if (world.naPruzi?.(x, z)) return false;
  for (const a of avoid) if (Math.hypot(a.x - x, a.z - z) < a.r) return false;
  return true;
}

export class Exploration {
  constructor(game) {
    this.game = game;
    this.group = new THREE.Group();
    game.scene.add(this.group);
    this.revealUntil = 0;
    this.revealAt = null;
    this.visTimer = 0;
    this.mats = {
      mound: new THREE.MeshLambertMaterial({ color: 0x9a6b3e }),
      moundTop: new THREE.MeshLambertMaterial({ color: 0xc8a06a }),
      hole: new THREE.MeshBasicMaterial({ color: 0x2a1d12 }),
      wisp: snopSvjetla(0xbfe8ff, 0.7),
      lostWisp: snopSvjetla(0xffd36b, 0.8),
      spark: new THREE.MeshBasicMaterial({ color: 0xfff2b0 }),
    };
    this.geo = {
      mound: new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      pebble: new THREE.DodecahedronGeometry(0.09, 0),
      hole: new THREE.CircleGeometry(0.5, 14),
      wisp: new THREE.CylinderGeometry(0.42, 0.34, 2.6, 16, 1, true),
      spark: new THREE.SphereGeometry(0.05, 6, 4),
    };
    this.spots = {};
    for (const region of Object.keys(game.worlds)) this.spots[region] = this.makeSpots(region);
    this.lostDay = null;
    this.lost = [];
    this.ensureLost();
  }

  get progress() {
    return this.game.progress;
  }

  // ---------------------------------------------------------------- rupe s blagom
  makeSpots(region) {
    const world = this.game.worlds[region];
    if (!world || world.noExplore) return [];
    const count = DIG.perRegion[region] || 18;
    const rand = rng(hashStr(`rupe:${region}:v1`));
    const b = world.bounds;
    const avoid = [];
    const sp = world.spawn || { x: 0, z: 0 };
    avoid.push({ x: sp.x, z: sp.z, r: 8 });
    for (const n of ALL_NPCS) if ((n.region || 'brod') === region) avoid.push({ x: n.x, z: n.z, r: 4 });
    avoid.push(...zauzetaMjesta(region)); // ni na škrinji, kosti, poslastici ni cilju questa
    const out = [];
    for (let tries = 0; tries < 6000 && out.length < count; tries++) {
      const x = b.minX + 6 + rand() * (b.maxX - b.minX - 12);
      const z = b.minZ + 6 + rand() * (b.maxZ - b.minZ - 12);
      if (!freeSpot(world, x, z, avoid)) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 11)) continue;
      out.push({ id: `${region}_${out.length}`, region, x, z });
    }
    for (const s of out) {
      const g = new THREE.Group();
      const y = world.groundHeight(s.x, s.z);
      g.position.set(s.x, y + 0.02, s.z);
      const mound = new THREE.Mesh(this.geo.mound, this.mats.mound);
      mound.scale.set(1, 0.32, 1);
      mound.receiveShadow = true;
      g.add(mound);
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(this.geo.pebble, this.mats.moundTop);
        const a = (i / 4) * Math.PI * 2 + s.x;
        p.position.set(Math.cos(a) * 0.45, 0.05, Math.sin(a) * 0.45);
        g.add(p);
      }
      const wisp = new THREE.Mesh(this.geo.wisp, this.mats.wisp);
      wisp.position.y = 1.3;
      wisp.visible = false;
      g.add(wisp);
      const spark = new THREE.Mesh(this.geo.spark, this.mats.spark);
      spark.position.y = 0.4;
      g.add(spark);
      const hole = new THREE.Mesh(this.geo.hole, this.mats.hole);
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = 0.03;
      hole.visible = false;
      g.add(hole);
      g.visible = false;
      this.group.add(g);
      s.mesh = g;
      s.parts = { mound, wisp, spark, hole, pebbles: g.children.filter((c) => c.geometry === this.geo.pebble) };
    }
    return out;
  }

  ready(s) {
    const t = this.progress.digs?.[s.id] || 0;
    return Date.now() - t >= DIG.respawnMs;
  }

  seeRange() {
    const st = this.game.getStats();
    return DIG.seeDist * Math.sqrt(st.sniff) * (st.see || 1) * (st.flags.has('dowsing') ? 2.2 : 1);
  }

  sniffRange() {
    const st = this.game.getStats();
    return DIG.sniffDist * Math.sqrt(st.sniff) * (st.flags.has('supersniff') ? 2 : 1);
  }

  // Njuškanje (F): označi rupe i izgubljene stvari u krugu; vrati opis za poruku
  onSniff() {
    const g = this.game;
    this.revealUntil = g.time + DIG.sniffShow;
    this.revealAt = { x: g.pos.x, z: g.pos.z, r: this.sniffRange() };
    let spots = 0;
    for (const s of this.spots[g.region] || []) if (this.ready(s) && Math.hypot(s.x - g.pos.x, s.z - g.pos.z) < this.revealAt.r) spots++;
    let lost = null;
    for (const l of this.lost) {
      if (l.region !== g.region || l.state !== 'hidden') continue;
      const d = Math.hypot(l.x - g.pos.x, l.z - g.pos.z);
      if (d < this.revealAt.r * 1.3) {
        l.revealed = true;
        if (!lost || d < lost.d) lost = { item: l, d };
      }
    }
    this.updateVisibility(true);
    const parts = [];
    if (spots) parts.push(`${spots} ${spots === 1 ? 'rupa' : spots < 5 ? 'rupe' : 'rupa'} s blagom`);
    if (lost) parts.push(`${lost.item.icon} ${lost.item.name} (${Math.round(lost.d)} m)`);
    return { spots, lost, text: parts.length ? `Nanjušeno: ${parts.join(', ')}` : '' };
  }

  updateVisibility(force = false) {
    const g = this.game;
    const see = this.seeRange();
    const revealing = g.time < this.revealUntil && this.revealAt;
    const dowsing = g.getStats().flags.has('dowsing');
    for (const [region, list] of Object.entries(this.spots)) {
      for (const s of list) {
        if (region !== g.region) {
          s.mesh.visible = false;
          continue;
        }
        const d = Math.hypot(s.x - g.pos.x, s.z - g.pos.z);
        const ready = this.ready(s);
        const recent = !ready && Date.now() - (this.progress.digs?.[s.id] || 0) < 90000;
        const revealed = revealing && Math.hypot(s.x - this.revealAt.x, s.z - this.revealAt.z) < this.revealAt.r;
        s.visibleNow = ready && (d < see || revealed || (dowsing && d < 60));
        s.mesh.visible = s.visibleNow || (recent && d < 40);
        s.parts.mound.visible = ready;
        for (const p of s.parts.pebbles) p.visible = ready;
        s.parts.spark.visible = ready;
        s.parts.wisp.visible = ready && (revealed || dowsing);
        s.parts.hole.visible = !ready;
      }
    }
    for (const l of this.lost) {
      if (!l.mesh) continue;
      const d = Math.hypot(l.x - g.pos.x, l.z - g.pos.z);
      l.mesh.visible = l.region === g.region && l.state === 'hidden' && (l.revealed || d < 6);
    }
  }

  update(dt) {
    const g = this.game;
    this.visTimer -= dt;
    if (this.visTimer <= 0) {
      this.visTimer = 0.3;
      this.updateVisibility();
      this.ensureLost();
    }
    const t = g.time;
    for (const s of this.spots[g.region] || []) {
      if (!s.mesh.visible) continue;
      s.parts.spark.position.y = 0.35 + Math.abs(Math.sin(t * 2.4 + s.x)) * 0.35;
      if (s.parts.wisp.visible) {
        s.parts.wisp.rotation.y += dt * 0.8;
        s.parts.wisp.material.uniforms.uJako.value = 0.62 + Math.sin(t * 2 + s.z) * 0.16;
      }
    }
    for (const l of this.lost) {
      if (l.mesh?.visible) {
        l.item3d.rotation.y += dt * 1.5;
        l.item3d.position.y = 0.5 + Math.sin(t * 2.2) * 0.12;
      }
    }
    // kopanje traje kratko; pomak ga prekida
    const dig = g.digging;
    if (dig) {
      const moving = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].some((k) => g.keys.has(k));
      if (moving || g.region !== dig.region) {
        g.digging = null;
        return;
      }
      dig.t += dt;
      dig.fx -= dt;
      g.ry = Math.atan2(dig.spot.x - g.pos.x, dig.spot.z - g.pos.z);
      if (dig.fx <= 0) {
        dig.fx = 0.16;
        g.effects.burst(new THREE.Vector3(dig.spot.x, g.world.groundHeight(dig.spot.x, dig.spot.z) + 0.25, dig.spot.z), 0x7a5634, 6, 2.2, { up: 2.4 });
        if (Math.random() < 0.5) g.audio.dig?.();
      }
      if (dig.t >= dig.dur) {
        g.digging = null;
        this.finishDig(dig.spot);
      }
    }
  }

  interactions() {
    const g = this.game;
    const out = [];
    if (g.digging || g.mounted) return out;
    let best = null;
    for (const s of this.spots[g.region] || []) {
      const d = Math.hypot(s.x - g.pos.x, s.z - g.pos.z);
      if (d < 1.9 && (!best || d < best.d) && this.ready(s)) best = { s, d };
    }
    if (best) out.push({ d: best.d, prompt: 'kopaj · rupa s blagom', run: () => this.startDig(best.s) });
    for (const l of this.lost) {
      if (l.region !== g.region || l.state !== 'hidden') continue;
      const d = Math.hypot(l.x - g.pos.x, l.z - g.pos.z);
      if (d < 2 && (l.revealed || d < 6)) out.push({ d, prompt: `uzmi · ${l.name}`, run: () => this.pickLost(l) });
    }
    return out;
  }

  startDig(spot) {
    const g = this.game;
    const st = g.getStats();
    const dur = DIG.digTime / (st.dig || 1);
    g.digging = { spot, t: 0, dur, fx: 0, region: g.region };
    g.vel.set(0, 0, 0);
    g.emote = null;
  }

  finishDig(spot) {
    const g = this.game;
    const p = this.progress;
    p.digs = p.digs || {};
    p.digs[spot.id] = Date.now();
    p.stats.digs = (p.stats.digs || 0) + 1;
    g.izdrzljivost?.trosi('rupa');
    if (p.stats.digs >= 25) g.unlock('kopac');
    g.dailyEvent('dig');
    const st = g.getStats();
    const luck = (st.flags.has('lucky') ? 2 : 1) * (1 + (st.luck || 0));
    const region = g.region;
    const col = COLLECTION_BY_REGION[region];
    const r = Math.random();
    const pRare = Math.min(0.15, 0.045 * luck);
    const pJack = 0.03;
    const pCol = Math.min(0.45, 0.26 * luck); // uvijek ostane mjesta za poslastice i obične kosti
    const pTreat = 0.18;
    const pos = new THREE.Vector3(spot.x, g.world.groundHeight(spot.x, spot.z) + 0.6, spot.z);
    let done = false;
    if (r < pRare) done = this.giveRare(region, pos);
    if (!done && r < pRare + pJack) {
      g.rewardSimple({ bones: 100, xp: 40, icon: '🦴', title: 'Zlatna kost!', text: 'Netko je ovdje zakopao pravo blago.' });
      g.effects.burst(pos, 0xffd36b, 24, 4);
      done = true;
    }
    if (!done && col && r < pRare + pJack + pCol) done = this.giveCollectionPiece(col, pos);
    if (!done && r < pRare + pJack + pCol + pTreat) {
      const pool = DIG.treats[region] || ['kolacic'];
      const id = pool[Math.floor(Math.random() * pool.length)];
      done = g.addTreat(id, 1);
      if (done) g.effects.burst(pos, 0xffb347, 12, 3);
    }
    if (!done) {
      const bones = Math.round((8 + Math.random() * 12 + (st.flags.has('kopac') ? 5 : 0)) * st.bones);
      p.bones = (p.bones || 0) + bones;
      g.addXp(Math.round(6 * st.xp));
      g.audio.pickup();
      g.effects.burst(pos, 0xf3e6c4, 12, 3);
      g.ui.toast({ icon: '🦴', title: `Iskopano: ${bones} kostiju`, text: 'Rupa se opet napuni za nekoliko minuta.' });
    } else {
      g.addXp(Math.round(10 * st.xp));
    }
    g.zanat.digBonus(region);
    g.oprema.nagradi('kopanje');
    g.updateHud(true);
    g.saveSoon();
    this.updateVisibility(true);
  }

  giveRare(region, pos) {
    const g = this.game;
    const owned = new Set(this.progress.inventory.equipment);
    const pool = (DIG.rare[region] || []).filter((id) => !owned.has(id));
    if (!pool.length) return false;
    const id = pool[Math.floor(Math.random() * pool.length)];
    const it = ITEMS[id];
    g.addEquipment(id, { force: true });
    const rar = RARITY[it.rarity || 'rare'];
    g.ui.toast({ icon: '💎', title: `${rar.name.toUpperCase()}: ${it.name}`, text: 'Otvori torbu (I) i stavi ga na psa.', kind: 'quest' });
    g.effects.burst(pos, 0xcf8bff, 30, 4.5);
    g.unlock('rijetko');
    return true;
  }

  giveCollectionPiece(col, pos) {
    const g = this.game;
    const p = this.progress;
    p.collections = p.collections || {};
    const have = new Set(p.collections[col.id] || []);
    const missing = col.items.filter((i) => !have.has(i.id));
    const pick = missing.length && Math.random() < 0.8 ? missing[Math.floor(Math.random() * missing.length)] : col.items[Math.floor(Math.random() * col.items.length)];
    if (have.has(pick.id)) {
      // duplikat ide u radionicu: pokloni ga prijatelju kojem fali, prodaj ili rastavi
      g.zanat.addPiece(col.id, pick.id);
      return true;
    }
    have.add(pick.id);
    p.collections[col.id] = [...have];
    g.audio.success();
    g.effects.burst(pos, 0x6cc0ff, 18, 3.5);
    g.ui.toast({ icon: pick.icon, title: `Zbirka „${col.name}”: ${pick.name}`, text: `${have.size}/${col.items.length} — pogledaj u torbi (I).`, kind: 'quest' });
    if (have.size >= col.items.length) this.completeCollection(col);
    return true;
  }

  completeCollection(col) {
    const g = this.game;
    const p = this.progress;
    p.collectionsDone = p.collectionsDone || [];
    if (p.collectionsDone.includes(col.id)) return;
    p.collectionsDone.push(col.id);
    if (col.reward.item) g.addEquipment(col.reward.item, { force: true });
    g.rewardSimple({ bones: col.reward.bones, xp: col.reward.xp, icon: col.icon, title: `Zbirka „${col.name}” je potpuna!`, text: `Nagrada: ${ITEMS[col.reward.item]?.name || ''}.` });
    g.unlock('zbirka');
    if (COLLECTIONS.every((c) => p.collectionsDone.includes(c.id))) {
      g.addEquipment(COLLECTIONS_ALL_REWARD.item, { force: true });
      g.rewardSimple({ bones: COLLECTIONS_ALL_REWARD.bones, xp: COLLECTIONS_ALL_REWARD.xp, icon: '🌟', title: 'Sve četiri zbirke!', text: 'Zvijezda Broda je tvoja.' });
      g.unlock('sve_zbirke');
    }
  }

  // ---------------------------------------------------------------- izgubljeno-nađeno
  ensureLost() {
    const day = localDay();
    if (this.lostDay === day) return;
    this.lostDay = day;
    for (const l of this.lost) if (l.mesh) this.group.remove(l.mesh);
    const p = this.progress;
    if (!p.lost || p.lost.day !== day) p.lost = { day, picked: [], returned: [], carrying: null };
    const rand = rng(hashStr(`izgubljeno:${day}`));
    const pool = LOST_ITEMS.filter((l) => this.game.worlds[l.region]);
    const chosen = [];
    while (chosen.length < Math.min(LOST.perDay, pool.length)) {
      const it = pool[Math.floor(rand() * pool.length)];
      if (!chosen.includes(it)) chosen.push(it);
    }
    this.lost = chosen.map((it) => {
      const world = this.game.worlds[it.region];
      const owner = NPC_BY_ID[it.owner];
      let pos = null;
      // ne na škrinji, kosti, cilju questa ni rupi s blagom
      const avoid = [...zauzetaMjesta(it.region), ...(this.spots[it.region] || []).map((d) => ({ x: d.x, z: d.z, r: 1.8 }))];
      for (let i = 0; i < 400 && !pos; i++) {
        const a = rand() * Math.PI * 2;
        const r = 22 + rand() * 45;
        const x = owner.x + Math.cos(a) * r;
        const z = owner.z + Math.sin(a) * r;
        const b = world.bounds;
        if (x < b.minX + 4 || x > b.maxX - 4 || z < b.minZ + 4 || z > b.maxZ - 4) continue;
        if (freeSpot(world, x, z, avoid)) pos = { x, z };
      }
      pos = pos || { x: owner.x + 6, z: owner.z + 6 };
      const state = p.lost.returned.includes(it.id) ? 'returned' : p.lost.carrying === it.id ? 'carried' : p.lost.picked.includes(it.id) ? 'carried' : 'hidden';
      const l = { ...it, x: pos.x, z: pos.z, state, revealed: false };
      const g = new THREE.Group();
      g.position.set(pos.x, world.groundHeight(pos.x, pos.z), pos.z);
      const wisp = new THREE.Mesh(this.geo.wisp, this.mats.lostWisp);
      wisp.position.y = 1.3;
      g.add(wisp);
      // sama stvar: emoji na sličici koja se vrti
      const cv = document.createElement('canvas');
      cv.width = 64;
      cv.height = 64;
      const c = cv.getContext('2d');
      c.font = '48px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(it.icon, 32, 36);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      const item3d = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
      item3d.scale.set(0.8, 0.8, 0.8);
      item3d.position.y = 0.5;
      g.add(item3d);
      g.visible = false;
      this.group.add(g);
      l.mesh = g;
      l.item3d = item3d;
      return l;
    });
  }

  carrying() {
    const id = this.progress.lost?.carrying;
    return id ? this.lost.find((l) => l.id === id) || LOST_ITEMS.find((l) => l.id === id) : null;
  }

  pickLost(l) {
    const g = this.game;
    const p = this.progress;
    if (p.lost.carrying) {
      const cur = this.carrying();
      g.ui.toast({ icon: '🐾', title: 'Već nešto nosiš', text: `Prvo vrati: ${cur?.name || 'stvar'} (${NPC_BY_ID[cur?.owner]?.name || ''}).` });
      return;
    }
    l.state = 'carried';
    p.lost.carrying = l.id;
    if (!p.lost.picked.includes(l.id)) p.lost.picked.push(l.id);
    g.audio.pickup();
    const owner = NPC_BY_ID[l.owner];
    g.ui.toast({ icon: l.icon, title: `{Našao|Našla} si: ${l.name}`, text: `Odnesi je vlasniku: ${owner?.name || l.owner}. Vlasnik je označen na karti.`, kind: 'quest' });
    this.updateVisibility(true);
    g.updateTracker();
    g.refreshNpcMarkers?.();
    g.saveSoon();
  }

  // Razgovor s vlasnikom: ako nosimo njegovu stvar, vrati je i preskoči običan razgovor
  handleTalk(npc) {
    const g = this.game;
    const l = this.carrying();
    if (!l || l.owner !== npc.id) return false;
    const p = this.progress;
    p.lost.carrying = null;
    if (!p.lost.returned.includes(l.id)) p.lost.returned.push(l.id);
    const live = this.lost.find((x) => x.id === l.id);
    if (live) live.state = 'returned';
    p.stats.returned = (p.stats.returned || 0) + 1;
    if (p.stats.returned >= 5) g.unlock('dobri_pas');
    g.ui.openDialogue({
      npc,
      questTag: 'IZGUBLJENO-NAĐENO',
      lines: [l.thanks, 'Evo ti nešto za trud. Pravi si pas za pamćenje!'],
      options: [{ label: 'Nema na čemu! 🐾', primary: true, action: () => g.ui.closeDialogue() }],
    });
    g.rewardSimple({ bones: LOST.reward.bones, xp: LOST.reward.xp, icon: l.icon, title: `${l.name} je kod vlasnika`, text: 'Dobro djelo za danas.' });
    if (Math.random() < 0.5) {
      const pool = Object.keys(TREATS);
      g.addTreat(pool[Math.floor(Math.random() * pool.length)], 1);
    }
    g.dailyEvent('lost');
    g.updateTracker();
    g.refreshNpcMarkers?.();
    return true;
  }

  trackerItem() {
    const l = this.carrying();
    if (!l) return null;
    const owner = NPC_BY_ID[l.owner];
    const where = l.region !== this.game.region ? ` (${l.region === 'brod' ? 'Brod' : l.region === 'poloj' ? 'Poloj' : l.region === 'ramarin' ? 'Ramarin' : l.region === 'dilj' ? 'Dilj' : l.region === 'papuk' ? 'Papuk' : 'Vinogorje'})` : '';
    return { title: `${l.icon} Izgubljeno-nađeno`, step: `Vrati: ${l.name} → ${owner?.name || l.owner}${where}`, progress: 0.5 };
  }

  // za kartu i F: gdje je vlasnik stvari koju nosimo
  carryTarget() {
    const l = this.carrying();
    if (!l) return null;
    const owner = NPC_BY_ID[l.owner];
    return owner ? { x: owner.x, z: owner.z, region: owner.region || 'brod', label: `${owner.name} (${l.name})` } : null;
  }

  minimapDots() {
    const g = this.game;
    const out = [];
    const dowsing = g.getStats().flags.has('dowsing');
    for (const s of this.spots[g.region] || []) if (s.visibleNow || (dowsing && this.ready(s))) out.push({ x: s.x, z: s.z, kind: 'dig' });
    for (const l of this.lost) if (l.region === g.region && l.state === 'hidden' && l.revealed) out.push({ x: l.x, z: l.z, kind: 'lost' });
    return out;
  }

  collectionsView() {
    const p = this.progress;
    return COLLECTIONS.map((c) => ({
      ...c,
      have: p.collections?.[c.id] || [],
      done: (p.collectionsDone || []).includes(c.id),
      rewardItem: ITEMS[c.reward.item],
    }));
  }
}

// je li (x, z) na cesti/pisti; r.rot = zakret oko Y kao u Three.js
function naCesti(r, x, z, pad) {
  const c = Math.cos(r.rot || 0);
  const s = Math.sin(r.rot || 0);
  const dx = x - r.x;
  const dz = z - r.z;
  return Math.abs(dx * c - dz * s) < r.w / 2 + pad && Math.abs(dx * s + dz * c) < r.d / 2 + pad;
}
