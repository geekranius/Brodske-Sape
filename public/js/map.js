// Crtanje karte: mala rotirajuća minimapa i velika karta regije.
// Koordinate svijeta: -z je sjever (Sava je na jugu Broda), +x je istok.

import { kutijaKruga, pocetniPogled, rasporediNatpise, skupine, stegniPogled, najveceMjerilo } from './karta-raspored.js';

const SLOVA = 'Nunito, "Segoe UI", sans-serif';
const COLORS = {
  bg: '#243b2a',
  grass: '#2f4d34',
  water: '#2e7d99',
  waterEdge: 'rgba(160,220,235,0.55)',
  road: 'rgba(214,200,170,0.85)',
  korzo: 'rgba(240,222,180,0.95)',
  runway: 'rgba(170,200,140,0.9)',
  building: '#c9a978',
  buildingEdge: 'rgba(40,30,20,0.6)',
  bridge: 'rgba(236,222,190,0.95)',
};

function drawWorldLayer(ctx, world, toScreen, scale) {
  const map = world.map || {};
  // svijet s gotovom slikom terena (Divljina)
  if (map.slika) {
    const rub = map.rub;
    const [ax, ay] = toScreen(rub.minX, rub.minZ);
    const [bx, by] = toScreen(rub.maxX, rub.minZ);
    const [cx, cy] = toScreen(rub.minX, rub.maxZ);
    const w = map.slika.width;
    const h = map.slika.height;
    ctx.save();
    ctx.transform((bx - ax) / w, (by - ay) / w, (cx - ax) / h, (cy - ay) / h, ax, ay);
    ctx.drawImage(map.slika, 0, 0);
    ctx.restore();
  }
  // voda
  ctx.fillStyle = COLORS.water;
  for (const r of map.water || []) {
    poly(ctx, toScreen, [[r.x1, r.z1], [r.x2, r.z1], [r.x2, r.z2], [r.x1, r.z2]]);
    ctx.fill();
  }
  for (const p of map.ponds || []) {
    const [px, pz] = toScreen(p.x, p.z);
    ctx.beginPath();
    ctx.arc(px, pz, p.r * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.waterEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  // utabani putevi (Divljina)
  if (map.putevi) {
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [boja, sir] of [['rgba(74,48,22,0.45)', Math.max(2.6, scale * 4.4)], ['#d9b98a', Math.max(1.3, scale * 3)]]) {
      ctx.strokeStyle = boja;
      ctx.lineWidth = sir;
      for (const p of map.putevi) crta(ctx, toScreen, p);
    }
  }
  // željeznička pruga: map.pruge = [{ pts: [[x, z], …] }]
  for (const p of map.pruge || []) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#33271c';
    ctx.lineWidth = Math.max(4, scale * 3);
    crta(ctx, toScreen, p.pts);
    ctx.strokeStyle = '#f4ead8';
    ctx.lineWidth = Math.max(2, scale * 1.6);
    ctx.setLineDash([6, 6]);
    crta(ctx, toScreen, p.pts);
    ctx.setLineDash([]);
  }
  // ceste
  for (const r of world.roads || []) {
    ctx.fillStyle = r.color ? r.color : r.kind === 'korzo' ? COLORS.korzo : r.kind === 'runway' ? COLORS.runway : COLORS.road;
    // rot = zakret oko osi Y kao u Three.js (npr. pista na Ramarinu)
    const c = Math.cos(r.rot || 0);
    const s = Math.sin(r.rot || 0);
    const corner = (lx, lz) => [r.x + lx * c + lz * s, r.z - lx * s + lz * c];
    const hw = r.w / 2;
    const hd = r.d / 2;
    poly(ctx, toScreen, [corner(-hw, -hd), corner(hw, -hd), corner(hw, hd), corner(-hw, hd)]);
    ctx.fill();
  }
  // most
  if (world.bridge) {
    const b = world.bridge;
    ctx.fillStyle = COLORS.bridge;
    poly(ctx, toScreen, [[b.x1, b.z1], [b.x2, b.z1], [b.x2, b.z2], [b.x1, b.z2]]);
    ctx.fill();
  }
  // zgrade
  ctx.lineWidth = 0.8;
  for (const c of world.colliders || []) {
    if (c.h != null && c.h - (c.base || 0) < 2) continue; // ograde, klupe i auti nisu zgrade
    if (c.kind === 'tree') continue; // stabla (Dilj) se ne crtaju kao zgrade
    if (c.kind === 'corn') continue; // kukuruz (labirint) se ne crta na karti
    ctx.fillStyle = COLORS.building;
    ctx.strokeStyle = COLORS.buildingEdge;
    if (c.type === 'circle') {
      if (c.r < 1.5) continue;
      const [sx, sz] = toScreen(c.cx, c.cz);
      const [ex, ey] = toScreen(c.cx + c.r, c.cz);
      ctx.beginPath();
      ctx.arc(sx, sz, Math.max(1, Math.hypot(ex - sx, ey - sz)), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      continue;
    }
    if (c.type === 'box') {
      if (c.hw * c.hd * 4 < 5) continue;
      const pt = (lx, lz) => [c.cx + lx * c.cos + lz * c.sin, c.cz - lx * c.sin + lz * c.cos];
      poly(ctx, toScreen, [pt(-c.hw, -c.hd), pt(c.hw, -c.hd), pt(c.hw, c.hd), pt(-c.hw, c.hd)]);
    } else {
      if ((c.maxX - c.minX) * (c.maxZ - c.minZ) < 5) continue;
      poly(ctx, toScreen, [[c.minX, c.minZ], [c.maxX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ]]);
    }
    ctx.fill();
    ctx.stroke();
  }
}

function crta(ctx, toScreen, pts) {
  ctx.beginPath();
  pts.forEach(([x, z], i) => ctx[i ? 'lineTo' : 'moveTo'](...toScreen(x, z)));
  ctx.stroke();
}

function poly(ctx, toScreen, pts) {
  ctx.beginPath();
  pts.forEach(([x, z], i) => {
    const [sx, sz] = toScreen(x, z);
    if (i === 0) ctx.moveTo(sx, sz);
    else ctx.lineTo(sx, sz);
  });
  ctx.closePath();
}

function dot(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function playerArrow(ctx, x, y, angle, size, color = '#ffffff') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // vidno polje
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 4.2);
  grad.addColorStop(0, 'rgba(255,240,200,0.35)');
  grad.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, size * 4.2, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  // strelica
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.25);
  ctx.lineTo(size * 0.85, size * 0.85);
  ctx.lineTo(0, size * 0.4);
  ctx.lineTo(-size * 0.85, size * 0.85);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 5;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#2a1d0e';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

// Strelica pas gleda u smjeru (sin ry, cos ry). Kamera gleda u (-sin yaw, -cos yaw).

// slika ekrana za prijavu greške crta kartu bez imena igrača (snimka.js)
export const prikazKarte = { imena: true };

/**
 * Mala minimapa: igrač u sredini, karta se okreće tako da je smjer kamere gore.
 * opts: { world, player:{x,z,ry}, yaw, players, npcs, targets, selected, bones, chests, radius, northUp }
 */
export function drawMinimap(ctx, W, H, opts) {
  const { world, player, yaw = 0, northUp = false } = opts;
  const radius = opts.radius || 60; // metara od sredine do ruba
  const cx = W / 2;
  const cy = H / 2;
  const scale = (Math.min(W, H) / 2 - 6) / radius;
  // rot: kut za koji se svijet okreće; kamera gleda u (-sin yaw, -cos yaw) -> to mora biti "gore" (-y)
  const rot = northUp ? 0 : yaw;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const toScreen = (x, z) => {
    const dx = x - player.x;
    const dz = z - player.z;
    return [cx + (dx * cos - dz * sin) * scale, cy + (dx * sin + dz * cos) * scale];
  };

  const square = opts.shape === 'square';
  const R = Math.min(W, H) / 2 - 2;
  const outline = () => {
    ctx.beginPath();
    if (square) roundRectPath(ctx, cx - R, cy - R, R * 2, R * 2, 14);
    else ctx.arc(cx, cy, R, 0, Math.PI * 2);
  };
  // točka na rubu karte u smjeru (dx, dy) od sredine
  const toEdge = (dx, dy, edge) => {
    const r = square ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy);
    return { out: r > edge, x: cx + (dx / (r || 1)) * edge, y: cy + (dy / (r || 1)) * edge };
  };

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  outline();
  ctx.clip();
  ctx.fillStyle = world.map?.bg || COLORS.grass;
  ctx.fillRect(0, 0, W, H);
  drawWorldLayer(ctx, world, toScreen, scale);

  // rub svijeta
  const b = world.bounds;
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 2;
  poly(ctx, toScreen, [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]]);
  ctx.stroke();

  // nanjušeni put (reflektirajući prsluk)
  if (opts.put?.length) {
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    for (const [px, pz] of opts.put) ctx.lineTo(...toScreen(px, pz));
    ctx.strokeStyle = '#3fe0d0';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const bn of opts.bones || []) {
    if (bn.taken) continue;
    const [x, y] = toScreen(bn.x, bn.z);
    dot(ctx, x, y, 1.8, 'rgba(250,240,210,0.85)');
  }
  // rupe s blagom (smeđe) i izgubljene stvari (zlatne) koje je pas nanjušio
  for (const d of opts.digs || []) {
    const [x, y] = toScreen(d.x, d.z);
    if (d.kind === 'trznica') {
      ctx.font = '13px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.fillText('🧺', x, y);
    } else if (d.kind === 'vlak') {
      ctx.font = '15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🚂', x, y);
    } else if (d.kind === 'dog') {
      ctx.font = '15px "Segoe UI Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000';
      ctx.fillText(d.icon, x, y);
    } else if (d.kind === 'lost') dot(ctx, x, y, 3.4, '#ffd36b', '#5a3a10');
    else if (d.kind === 'sjena') dot(ctx, x, y, 3.4, '#b06bff', '#1a0f2a');
    else dot(ctx, x, y, 2.6, '#b07a45', 'rgba(40,24,10,0.9)');
  }
  for (const c of opts.chests || []) {
    if (c.opened) continue;
    const [x, y] = toScreen(c.x, c.z);
    ctx.fillStyle = '#ffce7a';
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.strokeStyle = '#5a3a10';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 3, y - 3, 6, 6);
  }
  for (const n of opts.npcs || []) {
    const [x, y] = toScreen(n.x, n.z);
    if (n.marker) {
      dot(ctx, x, y, 5, '#ffce7a', '#5a3a10');
      ctx.fillStyle = '#3a2408';
      ctx.font = '900 8px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(n.marker, x, y + 0.5);
    } else dot(ctx, x, y, 2.6, 'rgba(247,239,226,0.75)');
  }
  const pulse = (Math.sin(performance.now() / 300) + 1) / 2;
  for (const t of opts.targets || []) {
    const [x, y] = toScreen(t.x, t.z);
    dot(ctx, x, y, 2.2, '#7ad67d');
    ctx.beginPath();
    ctx.arc(x, y, 3.5 + pulse * 2.5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(122,214,125,0.8)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  drawCourse(ctx, opts.course, toScreen, pulse);
  for (const p of opts.players || []) {
    const [x, y] = toScreen(p.x, p.z);
    dot(ctx, x, y, 4, p.color || '#6fc3ff', '#0c2233');
    ctx.font = '800 9px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#fff';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 3;
    if (prikazKarte.imena) ctx.fillText(String(p.name || '').slice(0, 8), x, y - 6);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // odabrani cilj: na karti ili strelica na rubu
  const sel = opts.selected;
  if (sel && sel.sameRegion) {
    let [x, y] = toScreen(sel.x, sel.z);
    const dx = x - cx;
    const dy = y - cy;
    const e = toEdge(dx, dy, Math.min(W, H) / 2 - 11);
    if (e.out) {
      x = e.x;
      y = e.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(6, 5);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fillStyle = '#ffd75e';
      ctx.strokeStyle = '#3a2408';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.setLineDash([3, 4]);
      ctx.moveTo(cx, cy);
      ctx.lineTo(x, y);
      ctx.strokeStyle = 'rgba(255,215,94,0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      star(ctx, x, y, 6 + pulse * 1.5, '#ffd75e');
    }
  }

  // igrač u sredini
  const heading = Math.atan2(Math.sin(player.ry), Math.cos(player.ry));
  // smjer psa u ekranskim koordinatama
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  const sx = fx * cos - fz * sin;
  const sy = fx * sin + fz * cos;
  playerArrow(ctx, cx, cy, Math.atan2(sx, -sy), 6.5);

  // obrub i kompas
  outline();
  ctx.strokeStyle = 'rgba(255,206,122,0.75)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // sjever je -z
  const ne = toEdge(sin, -cos, Math.min(W, H) / 2 - 11);
  const nx = ne.x;
  const ny = ne.y;
  dot(ctx, nx, ny, 8, '#c4553f', '#fff');
  ctx.fillStyle = '#fff';
  ctx.font = '900 10px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('S', nx, ny + 0.5);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// staza izazova: crtkana linija start → 1 → 2 → 3 → cilj, s oznakama
function drawCourse(ctx, course, toScreen, pulse) {
  if (!course?.pts?.length) return;
  const pts = course.pts.map((p) => ({ ...p, s: toScreen(p.x, p.z) }));
  ctx.save();
  ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = course.swim ? 'rgba(160,225,255,0.95)' : 'rgba(255,224,138,0.95)';
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.s[0], p.s[1]) : ctx.moveTo(p.s[0], p.s[1])));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '900 9px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const p of pts) {
    const [x, y] = p.s;
    const fill = p.kind === 'start' ? '#2f9e57' : p.kind === 'finish' ? '#f4f4f4' : p.done ? 'rgba(120,120,120,0.9)' : course.swim ? '#e2482f' : '#ffce7a';
    const r = p.kind === 'gate' ? 6 : 7.5;
    if (p.next) {
      ctx.beginPath();
      ctx.arc(x, y, r + 2 + pulse * 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(141,255,154,0.95)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    dot(ctx, x, y, r, fill, '#1b1712');
    ctx.fillStyle = p.kind === 'finish' ? '#111' : '#fff';
    ctx.fillText(p.label, x, y + 0.5);
  }
  ctx.restore();
}

function star(ctx, x, y, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#3a2408';
  ctx.lineWidth = 1.4;
  ctx.fill();
  ctx.stroke();
}

/**
 * Velika karta, sjever gore. W i H su CSS točkice. pogled = { x, z, s } (null = početni).
 * Vraća { hits, pogled }: hits su mjesta za dodir, od najvažnijeg.
 */
const EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
const ZNAK_STVARI = { trznica: '🧺', vlak: '🚂' };
export function drawFullMap(ctx, W, H, opts) {
  const { world, player } = opts;
  const b = world.bounds;
  const pogled = opts.pogled ? stegniPogled(opts.pogled, b, W, H) : pocetniPogled(b, W, H, player);
  const s = pogled.s;
  const toScreen = (x, z) => [W / 2 + (x - pogled.x) * s, H / 2 + (z - pogled.z) * s];
  const velikSvijet = b.maxX - b.minX > 1000;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  const [x1, y1] = toScreen(b.minX, b.minZ);
  const [x2, y2] = toScreen(b.maxX, b.maxZ);
  ctx.beginPath();
  roundRectPath(ctx, x1, y1, x2 - x1, y2 - y1, 12);
  ctx.clip();
  ctx.fillStyle = world.map?.bg || COLORS.grass;
  ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
  drawWorldLayer(ctx, world, toScreen, s);
  ctx.restore();

  const vidi = (x, y, r = 0) => x > -r && y > -r && x < W + r && y < H + r;
  const zauzeto = [...(opts.gumbi || [])]; // gumbi preko karte: ispod njih se ne piše
  const natpisi = [];
  const hits = [];

  // pas, cilj i drugi igrači crtaju se na kraju, ali im se mjesto čuva prije naziva
  const ja = player ? toScreen(player.x, player.z) : null;
  if (ja) zauzeto.push(kutijaKruga(...ja, 11));
  const cilj = opts.target ? toScreen(opts.target.x, opts.target.z) : null;
  if (cilj) {
    zauzeto.push(kutijaKruga(...cilj, 19));
    if (opts.target.label && vidi(...cilj)) natpisi.push({ tekst: opts.target.label, x: cilj[0], y: cilj[1], r: 19, vel: 14, tezina: 900, boja: '#ffd75e', vazno: 110 });
  }
  const igraci = (opts.players || []).map((p) => ({ p, s: toScreen(p.x, p.z) })).filter((i) => vidi(...i.s));
  for (const { p, s: [x, y] } of igraci) {
    zauzeto.push(kutijaKruga(x, y, 8));
    if (prikazKarte.imena) natpisi.push({ tekst: String(p.name || ''), x, y, r: 8, vel: 12, tezina: 900, boja: '#fff', vazno: 100 });
    hits.push({ igrac: p.id, x, y, r: 15 });
  }

  // brzo putovanje: znakovi koji bi se preklopili stoje kao jedna skupina s brojem
  const R = 13;
  const uTocki = new Set();
  const znakovi = (opts.points || []).map((p) => {
    const [x, y] = toScreen(p.x, p.z);
    uTocki.add(p.zone);
    return { ...p, wx: p.x, wz: p.z, x, y };
  });
  const grupe = skupine(znakovi, R * 2 + 3).filter((g) => vidi(g.x, g.y, R));
  for (const g of grupe) {
    zauzeto.push(kutijaKruga(g.x, g.y, R + 1));
    if (g.clanovi.length === 1) {
      const p = g.clanovi[0];
      hits.push({ id: p.id, x: g.x, y: g.y, r: 20 });
      // i neotkriveno mjesto ima ime: quest kaže „Livada”, pa neka se zna kamo prošetati
      natpisi.push({ tekst: p.name, x: g.x, y: g.y, r: R, vel: 12, tezina: 800, boja: p.unlocked ? '#fff6e2' : 'rgba(255,244,220,0.7)', vazno: p.unlocked ? 60 : 30 });
    } else {
      zauzeto.push(kutijaKruga(g.x + R - 2, g.y - R + 2, 8));
      hits.push({ skupina: g.clanovi.map((c) => ({ x: c.wx, z: c.wz })), x: g.x, y: g.y, r: 20 });
    }
  }

  // zadaci: ciljevi questova i likovi s novim zadatkom. Bliski stoje zajedno, a znak koji bi pao preko
  // drugoga malo se odmakne, pa se svaki može dodirnuti.
  const Z = 10;
  const zapreke = [...grupe.map((g) => ({ x: g.x, y: g.y, r: R })), ...(cilj ? [{ x: cilj[0], y: cilj[1], r: 19 }] : [])];
  const naKarti = (opts.zadaci || []).map((q) => {
    const [x, y] = toScreen(q.x, q.z);
    return { ...q, wx: q.x, wz: q.z, x, y };
  }).filter((q) => vidi(q.x, q.y));
  const uCilju = (q) => cilj && Math.hypot(q.wx - opts.target.x, q.wz - opts.target.z) < 1.5;
  const zadaci = skupine(naKarti.filter((q) => (q.oznaka || q.vrsta === 'quest') && !uCilju(q)), Z * 2 + 2);
  const vaznost = (q) => (q.vrsta === 'quest' ? (q.pracen ? 4 : 3) : { '!s': 2, '★': 1 }[q.oznaka] || 0);
  for (const g of zadaci) {
    g.clanovi.sort((a, c) => vaznost(c) - vaznost(a));
    const slobodno = (x, y) => !zapreke.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + Z + 2);
    const { x: gx, y: gy } = g;
    for (let r = 0; r <= 80 && !slobodno(g.x, g.y); r += 8) for (let k = 0; k < 12; k++) {
      const kut = (k / 12) * Math.PI * 2 - Math.PI / 4;
      if (!slobodno(gx + Math.cos(kut) * r, gy + Math.sin(kut) * r)) continue;
      g.x = gx + Math.cos(kut) * r;
      g.y = gy + Math.sin(kut) * r;
      break;
    }
    zapreke.push({ x: g.x, y: g.y, r: Z });
    zauzeto.push(kutijaKruga(g.x, g.y, Z + 1));
    const prvi = g.clanovi[0];
    const rasprsivo = g.clanovi.some((c) => Math.hypot(c.wx - prvi.wx, c.wz - prvi.wz) * najveceMjerilo(b, W, H) > Z * 2 + 2);
    if (g.clanovi.length > 1) zauzeto.push(kutijaKruga(g.x + Z - 1, g.y - Z + 1, 7));
    if (g.clanovi.length > 1 && rasprsivo) hits.push({ skupina: g.clanovi.map((c) => ({ x: c.wx, z: c.wz })), x: g.x, y: g.y, r: 18 });
    else if (prvi.quest) hits.push({ zadatak: prvi.quest, x: g.x, y: g.y, r: 18 });
    natpisi.push({ tekst: prvi.naziv, x: g.x, y: g.y, r: Z, vel: 12, tezina: 800, boja: prvi.vrsta === 'quest' ? '#b9f5a8' : '#ffdf9e', vazno: prvi.vrsta === 'quest' ? 90 : 50 });
  }
  if (cilj && opts.target.questId) hits.push({ zadatak: opts.target.questId, x: cilj[0], y: cilj[1], r: 24 });
  const likovi = naKarti.filter((q) => q.vrsta === 'lik' && !q.oznaka);
  if (s > 1.4) for (const q of likovi) if (q.naziv) natpisi.push({ tekst: q.naziv, x: q.x, y: q.y, r: 3, vel: 11, tezina: 700, boja: 'rgba(247,239,226,0.85)', vazno: 10 });
  const stvari = (opts.stvari || []).map((d) => ({ ...d, s: toScreen(d.x, d.z) })).filter((d) => vidi(...d.s));
  for (const d of stvari) if (ZNAK_STVARI[d.kind] || d.icon) zauzeto.push(kutijaKruga(...d.s, 9));

  // nazivi krajeva i mjesta
  const tocke = [];
  for (const z of opts.zones || []) {
    const [zx1, zz1, zx2, zz2] = z.rect;
    const pov = (zx2 - zx1) * (zz2 - zz1);
    if (pov > (b.maxX - b.minX) * (b.maxZ - b.minZ) * 0.6) continue; // preskoči „cijeli svijet”
    const [x, y] = toScreen((zx1 + zx2) / 2, (zz1 + zz2) / 2);
    if (!vidi(x, y)) continue;
    if (z.velika) {
      natpisi.push({ tekst: z.visited ? z.name : '???', x, y, vel: s > 0.9 ? 20 : 15, tezina: 900, naslov: true, povrsina: true, boja: z.visited ? '#ffe2a3' : 'rgba(255,244,220,0.6)', vazno: 80 });
      continue;
    }
    if (uTocki.has(z.id)) continue; // naziv već stoji uz znak za putovanje
    if (velikSvijet && !z.kraj && s < 0.7) continue; // stara dolina: nazivi tek kad se karta približi
    const mjesto = z.kraj || z.ulaz;
    if (mjesto || !z.visited) tocke.push([x, y, z.visited]);
    if (!z.visited) continue; // neotkriveno mjesto samo je točkica
    natpisi.push({ tekst: z.name, x, y, r: mjesto ? 4 : 0, vel: 12, tezina: 800, povrsina: !mjesto, boja: '#fff6e2', vazno: 40 + Math.min(9, pov / 1e4) });
  }
  for (const [x, y] of tocke) zauzeto.push(kutijaKruga(x, y, 4));

  const font = (n) => `${n.naslov ? 400 : n.tezina} ${n.vel}px ${n.naslov ? '"Titan One", ' : ''}${SLOVA}`;
  const nazivi = rasporediNatpise(natpisi, zauzeto, W, H, (t, n) => {
    ctx.font = font(n);
    return ctx.measureText(t).width;
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  // najniže stoje sitnice: likovi bez zadatka, škrinje, rupe i put do cilja
  for (const q of likovi) dot(ctx, q.x, q.y, 2.8, 'rgba(247,239,226,0.8)', 'rgba(20,14,8,0.6)');
  for (const c of opts.skrinje || []) {
    const [x, y] = toScreen(c.x, c.z);
    ctx.fillStyle = '#ffce7a';
    ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
    ctx.strokeStyle = '#5a3a10';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 3.5, y - 3.5, 7, 7);
  }
  if (cilj && ja) {
    const put = [ja, ...(opts.put || []).map(([x, z]) => toScreen(x, z)), cilj];
    ctx.save();
    ctx.setLineDash([2, 8]);
    ctx.lineCap = 'round';
    for (const [sirina, boja] of [[6, 'rgba(58,36,8,0.75)'], [3.5, '#ffd75e']]) {
      ctx.lineWidth = sirina;
      ctx.strokeStyle = boja;
      ctx.beginPath();
      put.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.restore();
  }
  drawCourse(ctx, opts.staza, toScreen, 0.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const { kind, icon, s: [x, y] } of stvari) {
    const znak = icon || ZNAK_STVARI[kind];
    if (znak) {
      ctx.font = `15px ${EMOJI}`;
      ctx.fillStyle = '#000';
      ctx.fillText(znak, x, y);
    } else if (kind === 'sjena') dot(ctx, x, y, 4, '#b06bff', '#1a0f2a');
    else dot(ctx, x, y, kind === 'lost' ? 4 : 3, kind === 'lost' ? '#ffd36b' : '#b07a45', '#5a3a10');
  }
  for (const [x, y, otkriveno] of tocke) dot(ctx, x, y, 3, otkriveno ? '#fff6e2' : 'rgba(255,244,220,0.55)', 'rgba(20,14,8,0.75)');
  for (const n of nazivi) {
    ctx.font = font(n);
    const red = n.vel * 1.12;
    n.redci.forEach((t, i) => {
      const y = n.y + (i - (n.redci.length - 1) / 2) * red;
      ctx.lineWidth = n.naslov ? 4.5 : 3.5;
      ctx.strokeStyle = 'rgba(16,22,34,0.88)';
      ctx.strokeText(t, n.x, y);
      ctx.fillStyle = n.boja;
      ctx.fillText(t, n.x, y);
    });
  }

  for (const g of grupe) {
    const otkljucani = g.clanovi.filter((c) => c.unlocked);
    const p = otkljucani[0];
    dot(ctx, g.x, g.y, p ? R : 9, p ? '#ffce7a' : 'rgba(72,80,92,0.92)', p ? '#5a3a10' : '#1c222b');
    ctx.font = `${p ? 14 : 8}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
    ctx.fillStyle = '#000';
    ctx.fillText(p ? p.icon : '🔒', g.x, g.y + 1);
    if (g.clanovi.length > 1) {
      dot(ctx, g.x + R - 2, g.y - R + 2, 8, '#c4362f', '#fff');
      ctx.font = `900 10px ${SLOVA}`;
      ctx.fillStyle = '#fff';
      ctx.fillText(String(g.clanovi.length), g.x + R - 2, g.y - R + 2.5);
    }
  }
  for (const g of zadaci) {
    const p = g.clanovi[0];
    if (p.vrsta === 'quest') {
      dot(ctx, g.x, g.y, Z, '#3f9b52', '#f3ffe9');
      star(ctx, g.x, g.y, 7, '#f3ffe9');
    } else {
      dot(ctx, g.x, g.y, Z, p.oznaka === '!s' ? '#8fd0ff' : '#ffce7a', '#3a2408');
      ctx.font = `900 14px ${SLOVA}`;
      ctx.fillStyle = '#3a2408';
      ctx.fillText(p.oznaka[0], g.x, g.y + 1);
    }
    if (g.clanovi.length > 1) {
      dot(ctx, g.x + Z - 1, g.y - Z + 1, 7, '#c4362f', '#fff');
      ctx.font = `900 9px ${SLOVA}`;
      ctx.fillStyle = '#fff';
      ctx.fillText(String(g.clanovi.length), g.x + Z - 1, g.y - Z + 1.5);
    }
  }
  for (const { p, s: [x, y] } of igraci) dot(ctx, x, y, 7, p.color || '#6fc3ff', '#fff');
  if (cilj) {
    dot(ctx, ...cilj, 18, 'rgba(255,215,94,0.32)', '#3a2408');
    dot(ctx, ...cilj, 16.5, null, '#ffd75e');
    star(ctx, ...cilj, 14, '#ffd75e');
  }
  if (ja) playerArrow(ctx, ...ja, Math.atan2(Math.sin(player.ry), -Math.cos(player.ry)), 8);
  return { hits, pogled, nazivi };
}
