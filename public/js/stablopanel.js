// Prikaz velikog stabla (SVG): pomicanje povlačenjem, zum kotačićem, prstima ili gumbima,
// strelice biraju susjedni čvor, Enter ulaže bod. Isti prikaz služi za stablo vještina i stablo zanata.

import { fxLines } from './fx.js';

const NS = 'http://www.w3.org/2000/svg';
const R = { small: 10, start: 16, notable: 16, soul: 16, keystone: 23, moc: 21 };

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export class TreeView {
  // opts: { tree:{nodes,links}, colors:{branchId:color}, labels:[{x,y,text,color}], state(id) → 'on'|'avail'|'locked'|'other',
  //         pointsText(), onAlloc(id), onRemove(id), canRemove(id), extraInfo(node),
  //         prijedlozi: { naslov(ima), ikona(node) } → uz stablo stoji popis onoga što se sada može uzeti }
  constructor(container, opts) {
    this.c = container;
    this.o = opts;
    this.sel = null;
    this.view = { x: 0, y: 0, k: 1 };
    this.ptrs = new Map();
    this.build();
  }

  build() {
    const { tree } = this.o;
    this.c.innerHTML = `<div class="tvWrap">
        <div class="tvStage">
          <svg class="tvSvg" tabindex="0" aria-label="Stablo vještina"></svg>
          <div class="tvZoom"><button type="button" data-z="in" title="Približi">＋</button><button type="button" data-z="out" title="Udalji">－</button><button type="button" data-z="fit" title="Cijelo stablo">⤢</button></div>
        </div>
        <div class="tvInfo"></div>
      </div>`;
    this.svg = this.c.querySelector('svg');
    this.info = this.c.querySelector('.tvInfo');
    const xs = Object.values(tree.nodes).map((n) => n.x);
    const ys = Object.values(tree.nodes).map((n) => n.y);
    for (const lb of this.o.labels || []) {
      xs.push(lb.x - 110, lb.x + 110);
      ys.push(lb.y - 24, lb.y + 10);
    }
    this.bounds = { x0: Math.min(...xs) - 40, x1: Math.max(...xs) + 40, y0: Math.min(...ys) - 40, y1: Math.max(...ys) + 40 };
    this.g = el('g', {}, this.svg);
    this.gLabels = el('g', { class: 'tvLabels' }, this.g);
    this.gLinks = el('g', {}, this.g);
    this.gNodes = el('g', {}, this.g);
    for (const lb of this.o.labels || []) {
      const t = el('text', { x: lb.x, y: lb.y, class: 'tvBranchLabel', fill: lb.color, 'text-anchor': 'middle' }, this.gLabels);
      t.textContent = lb.text;
    }
    this.linkEls = tree.links.map(([a, b]) => {
      const A = tree.nodes[a];
      const B = tree.nodes[b];
      return { a, b, e: el('line', { x1: A.x, y1: A.y, x2: B.x, y2: B.y, class: 'tvLink' }, this.gLinks) };
    });
    this.nodeEls = {};
    for (const n of Object.values(tree.nodes)) {
      const g = el('g', { class: `tvNode k_${n.kind}`, transform: `translate(${n.x},${n.y})`, 'data-id': n.id }, this.gNodes);
      const r = R[n.kind] || 10;
      const col = this.o.colors?.[n.branch] || '#ffce7a';
      if (n.kind === 'keystone') el('polygon', { points: hexPoints(r), class: 'tvShape', style: `--c:${col}` }, g);
      else el('circle', { r, class: 'tvShape', style: `--c:${col}` }, g);
      if (n.icon || n.kind !== 'small') {
        const t = el('text', { class: 'tvIcon', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': r * 1.05 }, g);
        t.textContent = n.icon || (n.kind === 'keystone' ? '★' : '◆');
      }
      el('circle', { r: r + 6, class: 'tvHit' }, g);
      this.nodeEls[n.id] = g;
    }
    // događaji
    this.svg.addEventListener('pointerdown', (e) => this.onDown(e));
    this.svg.addEventListener('pointermove', (e) => this.onMove(e));
    this.svg.addEventListener('pointerup', (e) => this.onUp(e));
    this.svg.addEventListener('pointercancel', (e) => this.ptrs.delete(e.pointerId));
    this.svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY);
    }, { passive: false });
    this.svg.addEventListener('keydown', (e) => this.onKey(e));
    this.c.querySelector('.tvZoom').addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]')?.dataset.z;
      if (z === 'in') this.zoomAt(1.3);
      else if (z === 'out') this.zoomAt(1 / 1.3);
      else if (z === 'fit') this.fit();
    });
    this.refresh();
    requestAnimationFrame(() => {
      this.fit();
      if (this.o.prijedlozi) this.priblizi();
    });
  }

  // ---------------------------------------------------------------- pogled
  rect() {
    return this.svg.getBoundingClientRect();
  }

  fit() {
    const r = this.rect();
    if (!r.width) return;
    const b = this.bounds;
    const k = Math.min(r.width / (b.x1 - b.x0), r.height / (b.y1 - b.y0));
    this.view = { k, x: r.width / 2 - ((b.x0 + b.x1) / 2) * k, y: r.height / 2 - ((b.y0 + b.y1) / 2) * k };
    this.fitK = k;
    this.apply();
  }

  /** Približi na ono što pas ima i što može uzeti: cijelo stablo je na mobitelu presitno. */
  priblizi() {
    const r = this.rect();
    if (!r.width) return;
    const n = Object.values(this.o.tree.nodes).filter((x) => x.id === this.o.home || ['on', 'avail', 'reach'].includes(this.o.state(x.id)));
    const xs = n.map((x) => x.x);
    const ys = n.map((x) => x.y);
    const [x0, x1, y0, y1] = [Math.min(...xs) - 60, Math.max(...xs) + 60, Math.min(...ys) - 60, Math.max(...ys) + 60];
    const k = Math.max(this.fitK || 0, Math.min(1.5, r.width / (x1 - x0), r.height / (y1 - y0)));
    this.view = { k, x: r.width / 2 - ((x0 + x1) / 2) * k, y: r.height / 2 - ((y0 + y1) / 2) * k };
    this.apply();
  }

  zoomAt(f, cx, cy) {
    const r = this.rect();
    const px = cx == null ? r.width / 2 : cx - r.left;
    const py = cy == null ? r.height / 2 : cy - r.top;
    const k = Math.max((this.fitK || 0.3) * 0.8, Math.min(4, this.view.k * f));
    const real = k / this.view.k;
    this.view.x = px - (px - this.view.x) * real;
    this.view.y = py - (py - this.view.y) * real;
    this.view.k = k;
    this.apply();
  }

  center(id) {
    const n = this.o.tree.nodes[id];
    const r = this.rect();
    if (!n || !r.width) return;
    const sx = n.x * this.view.k + this.view.x;
    const sy = n.y * this.view.k + this.view.y;
    if (sx > 40 && sx < r.width - 40 && sy > 40 && sy < r.height - 40) return;
    this.view.x = r.width / 2 - n.x * this.view.k;
    this.view.y = r.height / 2 - n.y * this.view.k;
    this.apply();
  }

  apply() {
    const v = this.view;
    this.g.setAttribute('transform', `translate(${v.x},${v.y}) scale(${v.k})`);
    this.svg.classList.toggle('far', v.k < 0.75);
  }

  onDown(e) {
    this.svg.setPointerCapture?.(e.pointerId);
    this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY });
    this.moved = false;
    if (this.ptrs.size === 2) {
      const [a, b] = [...this.ptrs.values()];
      this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  onMove(e) {
    const p = this.ptrs.get(e.pointerId);
    if (!p) return;
    if (this.ptrs.size === 2) {
      p.x = e.clientX;
      p.y = e.clientY;
      const [a, b] = [...this.ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (this.pinch) this.zoomAt(d / this.pinch, (a.x + b.x) / 2, (a.y + b.y) / 2);
      this.pinch = d;
      this.moved = true;
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) this.moved = true;
    if (this.moved) {
      this.view.x += dx;
      this.view.y += dy;
      this.apply();
    }
  }

  onUp(e) {
    const wasMoved = this.moved;
    this.ptrs.delete(e.pointerId);
    if (this.ptrs.size < 2) this.pinch = null;
    if (wasMoved) return;
    const g = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.tvNode');
    if (g) this.select(g.dataset.id);
  }

  onKey(e) {
    const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
    if (dirs[e.code]) {
      e.preventDefault();
      e.stopPropagation();
      this.step(...dirs[e.code]);
    } else if (e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      if (this.sel && this.o.state(this.sel) === 'avail') this.o.onAlloc(this.sel);
    }
  }

  // najbliži čvor u smjeru (dx, dy)
  step(dx, dy) {
    const nodes = this.o.tree.nodes;
    const cur = nodes[this.sel] || nodes[this.o.home] || Object.values(nodes)[0];
    let best = null;
    let bestScore = Infinity;
    for (const n of Object.values(nodes)) {
      if (n.id === cur.id) continue;
      const vx = n.x - cur.x;
      const vy = n.y - cur.y;
      const along = vx * dx + vy * dy;
      if (along <= 4) continue;
      const side = Math.abs(vx * dy - vy * dx);
      const score = along + side * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = n;
      }
    }
    if (best) {
      this.select(best.id);
      this.center(best.id);
    }
  }

  // ---------------------------------------------------------------- stanje
  select(id) {
    this.sel = id;
    this.refresh();
  }

  refresh() {
    const st = this.o.state;
    for (const [id, g] of Object.entries(this.nodeEls)) {
      const s = st(id);
      g.setAttribute('class', `tvNode k_${this.o.tree.nodes[id].kind} s_${s}${id === this.sel ? ' sel' : ''}`);
    }
    for (const l of this.linkEls) {
      const a = st(l.a);
      const b = st(l.b);
      const cls = a === 'on' && b === 'on' ? 'on' : (a === 'on' && b === 'avail') || (b === 'on' && a === 'avail') ? 'avail' : '';
      l.e.setAttribute('class', `tvLink ${cls}`);
    }
    this.renderInfo();
  }

  /** Bez odabranog čvora: gotovi izbori s gumbom, da dijete ne mora tražiti po stablu. */
  popisPrijedloga() {
    const popis = sadaMoguci(this.o.tree, this.o.state);
    if (!popis.length) return false;
    const ima = popis.some((n) => this.o.state(n.id) === 'avail');
    this.info.innerHTML = `<div class="tvTitle">${esc(this.o.prijedlozi.naslov(ima))}</div>${popis.map((n) => `<div class="tvIzbor${n.kind === 'small' ? '' : ' jaci'}">
        <button type="button" class="tvOvo" data-vidi="${esc(n.id)}"><i>${n.icon || this.o.prijedlozi.ikona(n)}</i><span><b>${esc(n.name)}</b>${fxLines(n.fx).map((l) => `<small>${esc(l)}</small>`).join('')}</span></button>
        ${ima ? `<button type="button" class="tvAlloc" data-uzmi="${esc(n.id)}">Uloži bod</button>` : ''}${n.kind === 'keystone' ? this.o.extraInfo?.(n, 'avail') || '' : ''}</div>`).join('')}`;
    this.info.querySelectorAll('[data-uzmi]').forEach((b) => b.addEventListener('click', () => {
      this.o.onAlloc(b.dataset.uzmi);
      this.priblizi();
    }));
    this.info.querySelectorAll('[data-vidi]').forEach((b) => b.addEventListener('click', () => {
      this.select(b.dataset.vidi);
      this.center(b.dataset.vidi);
    }));
    return true;
  }

  renderInfo() {
    const n = this.o.tree.nodes[this.sel];
    if (!n && this.o.prijedlozi && this.popisPrijedloga()) return;
    if (!n) {
      this.info.innerHTML = `<div class="tvHint">${this.o.hint || 'Dodirni čvor da vidiš što daje. Povuci za pomicanje, kotačić ili dva prsta za zum.'}</div>`;
      return;
    }
    const s = this.o.state(n.id);
    const kindName = { small: 'mali čvor', start: 'početak', notable: 'istaknuti čvor', keystone: 'ključna vještina', soul: 'duša psa', moc: 'vrh grane' }[n.kind] || '';
    const lines = fxLines(n.fx).map((l) => `<li>${esc(l)}</li>`).join('');
    const extra = this.o.extraInfo?.(n, s) || '';
    let btn = '';
    if (s === 'avail') btn = `<button type="button" class="tvAlloc">Uloži bod</button>`;
    else if (s === 'on' && this.o.canRemove?.(n.id)) btn = `<button type="button" class="tvRemove ghostBtn">Vrati bod${this.o.removeCost ? ` (${this.o.removeCost(n.id)})` : ''}</button>`;
    this.info.innerHTML = `<div class="tvTitle k_${n.kind}"><span>${esc(n.name)}</span><small>${kindName}</small></div>
      <ul class="tvFx">${lines}</ul>${extra}<div class="tvBtns">${btn}${this.o.prijedlozi ? '<button type="button" class="tvNatrag ghostBtn">Što mogu uzeti?</button>' : ''}</div>`;
    this.info.querySelector('.tvNatrag')?.addEventListener('click', () => this.select(null));
    this.info.querySelector('.tvAlloc')?.addEventListener('click', () => this.o.onAlloc(n.id));
    this.info.querySelector('.tvRemove')?.addEventListener('click', () => this.o.onRemove?.(n.id));
  }
}

const REDOSLIJED = ['soul', 'notable', 'small', 'moc', 'keystone', 'start'];
/** Čvorovi koje pas sada može uzeti (ili bi mogao da ima bod), najzanimljiviji prvi. */
export function sadaMoguci(tree, state) {
  const n = Object.values(tree.nodes).map((x) => [x, state(x.id)]).filter(([, s]) => s === 'avail' || s === 'reach');
  return n.sort(([a], [b]) => REDOSLIJED.indexOf(a.kind) - REDOSLIJED.indexOf(b.kind)).map(([x]) => x);
}

function hexPoints(r) {
  const pts = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}
