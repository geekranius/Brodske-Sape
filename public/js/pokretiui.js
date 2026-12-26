// Pokreti psa u igri: kotačić (drži B, 🎭 na mobitelu), prozor sa svim pokretima,
// te zvuk, sličice i čestice uz pokret, za mog psa i za pse drugih igrača.
import * as THREE from 'three';
import { POKRETI, POKRET_BY_ID, KOTACIC_MJESTA, TIPKE_POKRETA, popraviKotacic, staviNaKotacic, mjestoIzSmjera } from './pokreti.js';

const DRZI_MS = 280; // kraći pritisak na B je samo lavež
const CUJE_SE = 26; // metara
const MIS_MRTVO = 26; // piksela od sredine prije nego miš nešto odabere

const ZVUKOVI = {
  skok: (a, v) => a.tone(300, 0.16, 'sine', 0.13 * v, 0, 260),
  doskok: (a, v) => {
    a.noise(0.12, 0.16 * v, 320, 'lowpass');
    a.tone(120, 0.1, 'sine', 0.12 * v, 0, -40);
  },
  veselo: (a, v) => [660, 880].forEach((f, i) => a.tone(f, 0.12, 'triangle', 0.12 * v, i * 0.1)),
  srce: (a, v) => [523, 659, 784].forEach((f, i) => a.tone(f, 0.22, 'sine', 0.1 * v, i * 0.09)),
  upit: (a, v) => a.tone(380, 0.28, 'triangle', 0.12 * v, 0, 240),
  cvil: (a, v) => a.tone(720, 0.32, 'sine', 0.08 * v, 0, -260),
  tresi: (a, v) => a.noise(0.3, 0.12 * v, 1700, 'bandpass'),
  vrtnja: (a, v) => a.noise(0.5, 0.07 * v, 700, 'bandpass'),
};
// kratka petlja u četiri takta: bas na jake udarce, melodija preko nje
const MELODIJA = [659, 0, 784, 659, 880, 784, 659, 0, 587, 0, 698, 587, 784, 698, 587, 523];

function udarac(a, n, v) {
  if (n % 2 === 0) a.tone(n % 8 < 4 ? 131 : 98, 0.16, 'triangle', 0.17 * v);
  else a.noise(0.04, 0.05 * v, 6000, 'highpass');
  const f = MELODIJA[n % MELODIJA.length];
  if (f) a.tone(f, 0.17, 'triangle', 0.08 * v);
}

const slike = new Map();
function slicica(znak) {
  if (slike.has(znak)) return slike.get(znak);
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const x = c.getContext('2d');
  x.font = '70px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillStyle = '#fff';
  x.fillText(znak, 48, 52);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  slike.set(znak, t);
  return t;
}

export class Pokreti {
  constructor(game) {
    this.g = game;
    this.otvoren = false;
    this.odabran = -1;
    this.mis = { x: 0, y: 0 };
    this.prate = new Map(); // tko (0 = ja) → { id, t, udarac }
    this.oblaci = [];
    this.mjesto = -1; // mjesto na kotačiću koje se uređuje u prozoru
    this.napraviKotacic();
    this.body = document.getElementById('pokretiBody');
    this.naKlik = (e) => this.klikUProzoru(e);
    this.body?.addEventListener('click', this.naKlik);
    // prije kamere: dok je kotačić otvoren, miš bira pokret i ne okreće pogled
    this.naMis = (e) => {
      if (!this.otvoren) return;
      e.stopImmediatePropagation();
      if (document.pointerLockElement) {
        this.mis.x += e.movementX;
        this.mis.y += e.movementY;
        const d = Math.hypot(this.mis.x, this.mis.y);
        if (d > 90) {
          this.mis.x *= 90 / d;
          this.mis.y *= 90 / d;
        }
        this.smjer(this.mis.x, this.mis.y, MIS_MRTVO);
      } else if (e.type === 'mousemove') {
        const r = this.krug.getBoundingClientRect();
        this.smjer(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, r.width * 0.17);
      }
    };
    window.addEventListener('mousemove', this.naMis, true);
  }

  get lista() {
    const p = this.g.progress;
    if (this.izvor !== p.pokreti || !this.izvor) this.izvor = p.pokreti = popraviKotacic(p.pokreti);
    return this.izvor;
  }

  // ------------------------------------------------------------ kotačić
  napraviKotacic() {
    const el = document.createElement('div');
    el.id = 'pokretiKotac';
    el.className = 'hidden';
    el.innerHTML = `<div class="pkKrug">${Array.from({ length: KOTACIC_MJESTA }, (_, i) => `<button type="button" class="pkMj" data-i="${i}" style="--k:${i * (360 / KOTACIC_MJESTA)}deg"><i></i><small></small></button>`).join('')}
      <button type="button" class="pkSred" data-svi><b></b><small></small></button></div>`;
    document.body.appendChild(el);
    this.el = el;
    this.krug = el.querySelector('.pkKrug');
    this.gumbi = [...el.querySelectorAll('.pkMj')];
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const b = e.target.closest('button');
      if (b?.dataset.i) this.odigraj(Number(b.dataset.i));
      else if (b) this.sviPokreti();
      else this.zatvori();
    });
  }

  // B pritisnut: ako ostane držan, otvori kotačić
  pritisni() {
    clearTimeout(this.tajmer);
    this.tajmer = setTimeout(() => this.otvori(), DRZI_MS);
  }

  // prozor je izgubio fokus: odustani
  prekini() {
    clearTimeout(this.tajmer);
    this.zatvori();
  }

  // B pušten: izvedi odabrano
  pusti() {
    clearTimeout(this.tajmer);
    if (!this.otvoren) return;
    if (this.odabran >= 0) this.odigraj(this.odabran);
    else this.zatvori();
  }

  otvori() {
    const g = this.g;
    if (this.otvoren || !g.started || g.ui.dialogueOpen || g.ui.chatOpen || g.ui.modalOpen || g.traveling) return;
    this.otvoren = true;
    this.mis = { x: 0, y: 0 };
    this.gumbi.forEach((b, i) => {
      const p = POKRET_BY_ID[this.lista[i]];
      b.querySelector('i').textContent = p.icon;
      b.querySelector('small').textContent = TIPKE_POKRETA[i] || '';
      b.title = p.name;
    });
    this.oznaci(-1);
    this.el.classList.remove('hidden');
  }

  zatvori() {
    this.otvoren = false;
    this.el.classList.add('hidden');
  }

  smjer(dx, dy, najmanje) {
    const i = mjestoIzSmjera(dx, dy, najmanje);
    if (i !== this.odabran) this.oznaci(i);
  }

  oznaci(i) {
    this.odabran = i;
    this.gumbi.forEach((b, k) => b.classList.toggle('on', k === i));
    const [ime, opis] = this.krug.querySelectorAll('.pkSred b, .pkSred small');
    ime.textContent = i >= 0 ? POKRET_BY_ID[this.lista[i]].name : 'Pokreti';
    opis.textContent = i >= 0 ? '' : document.body.classList.contains('touchMode') ? 'svi i uredi' : 'E: svi i uredi';
  }

  odigraj(i) {
    this.zatvori();
    this.g.doEmote(this.lista[i]);
  }

  // tipke dok je kotačić otvoren; true = tipka je potrošena
  onKey(code) {
    const n = /^(?:Digit|Numpad)([1-8])$/.exec(code);
    if (n) this.odigraj(Number(n[1]) - 1);
    else if (code === 'Escape') this.zatvori();
    else if (code === 'KeyE') this.sviPokreti();
    else return code === 'KeyB';
    return true;
  }

  // ------------------------------------------------------------ prozor sa svim pokretima
  sviPokreti() {
    this.zatvori();
    this.mjesto = -1;
    this.g.ui.closeAllModals();
    this.crtaj();
    this.g.ui.showModal('pokretiModal');
  }

  crtaj() {
    if (!this.body) return;
    const l = this.lista;
    const uredi = this.mjesto >= 0;
    this.body.innerHTML = `${uredi ? '' : this.g.docek?.html() || ''}
      <p class="muted">${uredi ? `Odaberi pokret za ${this.mjesto + 1}. mjesto na kotačiću.` : 'Dodirni pokret i pas ga izvede. Za promjenu kotačića prvo dodirni mjesto u ovom redu.'}</p>
      <div class="pkRed">${l.map((id, i) => `<button type="button" class="${i === this.mjesto ? 'on' : ''}" data-mj="${i}" title="${POKRET_BY_ID[id].name}"><i>${POKRET_BY_ID[id].icon}</i><small>${TIPKE_POKRETA[i] || '·'}</small></button>`).join('')}</div>
      <div class="pkSvi">${POKRETI.filter((p) => !p.led).map((p) => `<button type="button" class="${l.includes(p.id) ? 'ima' : ''}" data-p="${p.id}"><i>${p.icon}</i><span>${p.name}</span></button>`).join('')}</div>`;
  }

  klikUProzoru(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.rek) {
      this.g.ui.closeModal('pokretiModal');
      this.g.docek?.upotrijebi(b.dataset.rek);
    } else if (b.dataset.mj) {
      const i = Number(b.dataset.mj);
      this.mjesto = this.mjesto === i ? -1 : i;
      this.crtaj();
    } else if (this.mjesto >= 0) {
      this.g.progress.pokreti = staviNaKotacic(this.lista, this.mjesto, b.dataset.p);
      this.mjesto = -1;
      this.g.audio.ui();
      this.g.saveSoon();
      this.crtaj();
    } else {
      this.g.ui.closeModal('pokretiModal');
      this.g.doEmote(b.dataset.p);
    }
  }

  // ------------------------------------------------------------ zvuk i sličice uz pokret
  update(dt) {
    const g = this.g;
    if (this.otvoren && (g.ui.dialogueOpen || g.ui.modalOpen || g.traveling)) this.zatvori();
    this.prati(0, g.emote?.kind, g.dog, dt, 1);
    for (const r of g.remotes.values()) {
      const d = r.mesh.visible ? r.mesh.position.distanceTo(g.pos) : Infinity;
      this.prati(r.id, d < 60 ? r.target.anim : null, r.mesh, dt, Math.max(0, 1 - d / CUJE_SE) * 0.7);
    }
    for (const id of this.prate.keys()) if (id !== 0 && !g.remotes.has(id)) this.prate.delete(id);
    for (let i = this.oblaci.length - 1; i >= 0; i--) {
      const o = this.oblaci[i];
      o.t += dt;
      if (o.t > 1.7) {
        this.makni(o);
        this.oblaci.splice(i, 1);
        continue;
      }
      const s = 0.42 * Math.min(1, o.t * 6);
      o.s.scale.set(s, s, s);
      o.s.position.set(o.mesh.position.x + Math.sin(o.t * 4 + o.faza) * 0.12, o.mesh.position.y + o.y + o.t * 0.45, o.mesh.position.z);
      o.s.material.opacity = Math.min(1, (1.7 - o.t) * 2);
    }
  }

  prati(tko, id, mesh, dt, glas) {
    const def = POKRET_BY_ID[id];
    let s = this.prate.get(tko);
    if (!def) {
      if (s) this.prate.delete(tko);
      return;
    }
    if (s?.id !== id) this.prate.set(tko, (s = { id, t: 0, n: 0, oblak: 0 }));
    const a = this.g.audio;
    const prije = s.t;
    s.t += dt;
    for (const [kad, sto] of def.zvuk || []) {
      if (kad < prije || kad >= s.t) continue;
      // moj pas stvarno zalaje (plaši sjene, pali zvona); tuđi lavež ionako stiže mrežom
      if (sto === 'laj') {
        if (tko === 0) this.g.bark();
      } else if (glas > 0) ZVUKOVI[sto](a, glas);
      if (sto === 'doskok') this.g.effects.dust(mesh.position.clone().setY(mesh.position.y + 0.08));
      if (sto === 'tresi') this.g.effects.burst(mesh.position, 0xcdeff2, 10, 2.6, { yOff: 0.6, up: 0.9, gravity: 8, life: 0.6, size: 0.1, floor: mesh.position.y });
    }
    if (def.ritam && s.t >= s.n * def.ritam) {
      if (glas > 0) {
        if (s.n % 8 === 0) a.duck(2.2, 0.15);
        udarac(a, s.n, glas);
      }
      s.n = Math.floor(s.t / def.ritam) + 1;
    }
    if (def.oblak && s.t >= s.oblak) {
      s.oblak += def.srca ? 0.45 : 1.9;
      this.oblak(def.oblak, mesh, 1.35 + (def.visina || 0));
    }
  }

  oblak(znak, mesh, y) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: slicica(znak), transparent: true, depthWrite: false }));
    s.scale.setScalar(0.01);
    this.g.scene.add(s);
    this.oblaci.push({ s, mesh, y, t: 0, faza: Math.random() * 6 });
  }

  makni(o) {
    this.g.scene.remove(o.s);
    o.s.material.dispose();
  }

  dispose() {
    clearTimeout(this.tajmer);
    window.removeEventListener('mousemove', this.naMis, true);
    this.body?.removeEventListener('click', this.naKlik);
    this.oblaci.forEach((o) => this.makni(o));
    this.el.remove();
  }
}
