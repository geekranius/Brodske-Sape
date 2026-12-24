// Kontroler u prozorima i na početnom ekranu: križić ili lijeva palica biraju gumb,
// A ga pritisne, desna palica pomiče sadržaj. (B zatvara prozor, kao i prije.)

const PRVO_MS = 380; // držanje smjera: prvi korak pa ponavljanje
const DALJE_MS = 130;

// Najbolji sljedeći gumb u smjeru (dx, dy): što bliži, a što manje u stranu.
// Lijevo i desno prvo traže u istom redu, da odabir ne pobjegne na gumb red iznad.
export function sljedeci(popis, od, dx, dy) {
  let naj = null;
  let najB = Infinity;
  for (const p of popis) {
    const vx = p.x - od.x;
    const vy = p.y - od.y;
    const naprijed = vx * dx + vy * dy;
    if (naprijed < 4) continue;
    const bok = Math.abs(vx * dy + vy * dx);
    const bod = naprijed + bok * 2.2 + (dx && bok > 24 ? 1e5 : 0);
    if (bod < najB) {
      najB = bod;
      naj = p;
    }
  }
  return naj;
}

export class PadProzor {
  constructor() {
    this.el = null;
    this.mjesto = null;
    this.smjer = '';
    this.kad = 0;
  }

  korijen() {
    // prijava buga stoji iznad svih prozora, i onih koji se otvore nakon nje
    const m = document.querySelector('#reportModal:not(.hidden)') || [...document.querySelectorAll('.modal:not(.hidden)')].pop();
    if (m) return m;
    const lobby = document.getElementById('lobby');
    return lobby && !lobby.classList.contains('hidden') ? lobby : null;
  }

  popis(root) {
    const out = [];
    for (const el of root.querySelectorAll('*')) {
      const forma = /^(BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(el.tagName) || (el.tagName === 'A' && el.href);
      if (!forma && (getComputedStyle(el).cursor !== 'pointer' || (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer'))) continue;
      if (!forma && el.closest('button,a,label')) continue;
      if (el.disabled || el.type === 'hidden' || el.tabIndex === -1 && el.getAttribute('aria-hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4 || getComputedStyle(el).visibility === 'hidden') continue;
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      // pokriveno drugim slojem (npr. usporedba opreme preko torbe); izvan vidljivog dijela smije
      const gore = document.elementFromPoint(x, y);
      if (gore && root.contains(gore) && gore !== el && !el.contains(gore) && !gore.contains(el)) {
        const kut = this.klizac(el, root)?.getBoundingClientRect();
        if (!kut || (y > kut.top && y < kut.bottom)) continue;
      }
      out.push({ el, x, y });
    }
    return out;
  }

  klizac(el, root) {
    for (let p = el; p && p !== root.parentElement; p = p.parentElement) {
      if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
    }
    return null;
  }

  oznaci(p) {
    this.el?.classList.remove('padFokus');
    this.el = p?.el || null;
    if (!p) return;
    p.el.classList.add('padFokus');
    p.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = p.el.getBoundingClientRect();
    this.mjesto = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // sadašnji odabir; ako se prozor u međuvremenu iscrtao iznova, uzmi gumb najbliži starom mjestu
  trenutni(popis) {
    const p = popis.find((x) => x.el === this.el);
    if (p) return p;
    if (!this.mjesto) return null;
    const d = (x) => Math.hypot(x.x - this.mjesto.x, x.y - this.mjesto.y);
    return [...popis].sort((a, b) => d(a) - d(b))[0] || null;
  }

  zatvori() {
    if (!this.el && !this.mjesto) return;
    this.oznaci(null);
    this.mjesto = null;
  }

  // g: { gumb(i), prije(i), lx, ly, ry, dt }
  update(root, g) {
    if (this.root !== root) {
      this.zatvori();
      this.root = root;
    }
    // prozor se iscrtao iznova (stigao odgovor servera): okvir ostaje na istom mjestu
    if (this.el && !this.el.isConnected) this.oznaci(this.trenutni(this.popis(root)));
    if (g.ry) {
      const od = (this.el?.isConnected && this.klizac(this.el, root)) || [...root.querySelectorAll('*')].find((e) => this.klizac(e, e)) || null;
      if (od) od.scrollTop += g.ry * g.dt * 900;
    }
    const dx = g.gumb(15) || g.lx > 0.55 ? 1 : g.gumb(14) || g.lx < -0.55 ? -1 : 0;
    const dy = dx ? 0 : g.gumb(13) || g.ly > 0.55 ? 1 : g.gumb(12) || g.ly < -0.55 ? -1 : 0;
    const smjer = dx || dy ? `${dx},${dy}` : '';
    const sad = performance.now();
    if (smjer !== this.smjer) {
      this.smjer = smjer;
      this.kad = sad + PRVO_MS;
      if (smjer) this.pomakni(root, dx, dy);
    } else if (smjer && sad > this.kad) {
      this.kad = sad + DALJE_MS;
      this.pomakni(root, dx, dy);
    }
    if (g.gumb(0) && !g.prije(0)) {
      const p = this.trenutni(this.popis(root));
      if (!p) return this.pomakni(root, 0, 1);
      this.oznaci(p);
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(p.el.tagName) && !/checkbox|radio|button/.test(p.el.type)) p.el.focus();
      else {
        // neki popisi slušaju pointerdown, a ne click
        p.el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        p.el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true }));
        p.el.click();
      }
    }
  }

  pomakni(root, dx, dy) {
    const popis = this.popis(root);
    if (!popis.length) return;
    const sad = this.trenutni(popis);
    if (!sad) {
      // prvi odabir: glavni gumb, inače prvi koji nije ✕
      return this.oznaci(popis.find((p) => p.el.matches('.primary,.spGlavni,.joinBtn,#joinBtn')) || popis.find((p) => !p.el.matches('.closeBtn')) || popis[0]);
    }
    if (dx && sad.el.type === 'range') {
      sad.el[dx > 0 ? 'stepUp' : 'stepDown']();
      sad.el.dispatchEvent(new Event('input', { bubbles: true }));
      sad.el.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    this.oznaci(sljedeci(popis.filter((p) => p.el !== sad.el), sad, dx, dy) || sad);
  }
}
