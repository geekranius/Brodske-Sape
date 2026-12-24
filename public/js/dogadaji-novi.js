// Novi događaji u svijetu (divljina.js ih pokreće, najavljuje i nagrađuje). Svaki je mala igra na
// drugi način: povedi pačiće, ulovi pismo, ugazi brojeve redom, gurni loptu, zalaj u ritmu, prati
// šešir, hvataj pahulje, otrči vilinski krug.
// Oblik: { r: slobodan polumjer, gradi(ev, W), kadar(ev, D, dt, t), akcije(ev, D), lavez(ev, D), korak(ev), cilj(ev) }.
// Položaji u `ev` su svjetski, a grupa događaja stoji na `ev.spot`.
import * as THREE from 'three';
import { createNPC, createDuck } from './models.js';

const lam = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const sjaj = (c, opacity = 0.7) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
const LEZI = -Math.PI / 2;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smije(W, x, z, r) {
  const b = W.bounds;
  if (x < b.minX + 3 || x > b.maxX - 3 || z < b.minZ + 3 || z > b.maxZ - 3) return false;
  const y = W.groundHeight(x, z);
  if (W.isWater(x, z) || W.isWater(x + r, z) || W.isWater(x - r, z) || W.isWater(x, z + r) || W.isWater(x, z - r)) return false;
  return !W.isBlocked(x, z, r, y) && !W.isBlocked(x, z, r, y + 0.4);
}

/** Može li se od a do b ravno, bez prepreke, vode i strmine. */
function ravanPut(W, a, b, r = 0.6) {
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  let h = W.groundHeight(a.x, a.z);
  for (let s = 1; s <= L; s++) {
    const x = a.x + ((b.x - a.x) * s) / L;
    const z = a.z + ((b.z - a.z) * s) / L;
    const y = W.groundHeight(x, z);
    if (Math.abs(y - h) > 0.7 || !smije(W, x, z, r)) return false;
    h = y;
  }
  return true;
}

/** Slobodna točka na udaljenosti od–do od `od`, do koje se može ravno; ako je nema, sve bliže. Isto za sve igrače. */
export function tocka(W, r, a, od, do_, daleko = [], raz = 2) {
  for (let i = 0; i < 90; i++) {
    const k = 1 - Math.floor(i / 30) * 0.3;
    const u = r() * Math.PI * 2;
    const d = (od + r() * (do_ - od)) * k;
    const p = { x: a.x + Math.cos(u) * d, z: a.z + Math.sin(u) * d };
    if (daleko.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < raz * k)) continue;
    if (ravanPut(W, a, p)) return p;
  }
  return null;
}

/** Postavi predmet na svjetsko mjesto (grupa događaja je na spot). */
function stavi(ev, W, o, x, z, dy = 0) {
  o.position.set(x - ev.spot.x, W.groundHeight(x, z) - W.groundHeight(ev.spot.x, ev.spot.z) + dy, z - ev.spot.z);
}
const blizu = (g, p) => Math.hypot(g.pos.x - p.x, g.pos.z - p.z);
const iskre = (g, p, boja, dy = 0.6) => g.effects.burst(new THREE.Vector3(p.x, g.world.groundHeight(p.x, p.z) + dy, p.z), boja, 14, 2);

function krug(r1, r2, boja, opacity = 0.7) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 36), sjaj(boja, opacity));
  m.rotation.x = LEZI;
  return m;
}

function plocaBroja(n, boja) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const c = cv.getContext('2d');
  c.fillStyle = boja;
  c.beginPath();
  c.arc(64, 64, 62, 0, Math.PI * 2);
  c.fill();
  c.lineWidth = 7;
  c.strokeStyle = '#fffdf5';
  c.stroke();
  c.fillStyle = '#fffdf5';
  c.font = 'bold 84px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const covjek = (id, name, look, ry = 0) => {
  const m = createNPC({ id, kind: 'human', name, x: 0, z: 0, ry, look });
  m.position.set(0, 0, 0);
  return m;
};

export const NOVI = {
  // ================================================================ Izgubljeni pačići
  pacici: {
    r: 2.2,
    gradi(ev, W) {
      const r = rng(ev.seed + 21);
      ev.mama = createDuck();
      ev.mama.scale.setScalar(1.7);
      ev.group.add(ev.mama);
      const gnijezdo = krug(1.9, 2.15, 0xffe08a, 0.6);
      gnijezdo.position.y = 0.08;
      ev.group.add(gnijezdo);
      ev.pacici = [];
      for (let i = 0; i < 4; i++) {
        const p = tocka(W, r, ev.spot, 7, 15, ev.pacici, 4);
        if (!p) continue;
        const m = new THREE.Group();
        const zuto = lam(0xffd84a, { emissive: 0x4a3a00 });
        const tijelo = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), zuto);
        tijelo.scale.z = 1.25;
        tijelo.position.y = 0.19;
        const glava = new THREE.Mesh(new THREE.SphereGeometry(0.11, 9, 7), zuto);
        glava.position.set(0, 0.4, 0.15);
        const kljun = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 5), lam(0xe8803d));
        kljun.rotation.x = Math.PI / 2;
        kljun.position.set(0, 0.39, 0.28);
        m.add(tijelo, glava, kljun);
        const znak = krug(0.42, 0.52, 0xffffff, 0.7);
        znak.position.y = 0.06;
        m.add(znak);
        m.scale.setScalar(1.35);
        ev.group.add(m);
        ev.pacici.push({ ...p, m, znak, stanje: 'ceka', ph: i });
      }
    },
    kadar(ev, D, dt, t) {
      const g = D.game;
      const W = g.world;
      ev.mama.rotation.y = Math.sin(t * 0.8) * 1.2;
      let prije = { x: g.pos.x, z: g.pos.z };
      const domaPas = blizu(g, ev.spot) < 2.6;
      let novi = 0;
      for (const p of ev.pacici) {
        if (p.stanje === 'ceka' && blizu(g, p) < 1.5) {
          p.stanje = 'ide';
          p.znak.visible = false;
          g.audio.tone?.(900 + p.ph * 90, 0.08, 'triangle', 0.12);
          iskre(g, p, 0xffd84a);
        }
        if (p.stanje === 'ide') {
          const d = Math.hypot(prije.x - p.x, prije.z - p.z);
          if (d > 0.75) {
            const v = Math.min(d - 0.75, dt * Math.max(4, d * 4));
            const kut = Math.atan2(prije.x - p.x, prije.z - p.z);
            p.x += Math.sin(kut) * v;
            p.z += Math.cos(kut) * v;
            p.m.rotation.y = kut;
          }
          prije = p;
          if (domaPas) { p.stanje = 'doma'; novi++; }
        }
        if (p.stanje === 'doma') {
          const a = (p.ph / 4) * Math.PI * 2 + t * 0.4;
          p.x += (ev.spot.x + Math.cos(a) * 1.1 - p.x) * Math.min(1, dt * 4);
          p.z += (ev.spot.z + Math.sin(a) * 1.1 - p.z) * Math.min(1, dt * 4);
          p.m.rotation.y = -a;
        }
        stavi(ev, W, p.m, p.x, p.z, p.stanje === 'ide' ? Math.abs(Math.sin(t * 12 + p.ph)) * 0.08 : 0);
      }
      const doma = ev.pacici.filter((p) => p.stanje === 'doma').length;
      if (doma >= ev.pacici.length) D.complete(ev, 'Svi pačići su kod mame. Kva-kva, hvala!');
      else if (novi) {
        g.audio.pickup();
        g.ui.toast({ icon: '🦆', title: `Kod mame: ${doma}/${ev.pacici.length}`, text: 'Još netko pijuče u travi.' });
      }
    },
    korak(ev) {
      const n = (s) => ev.pacici.filter((p) => p.stanje === s).length;
      return n('ceka') ? `Pačići kod mame ${n('doma')}/${ev.pacici.length} · za tobom ih ide ${n('ide')}` : 'Svi su za tobom! Vodi ih mami patki.';
    },
    cilj: (ev, g) => ev.pacici.filter((p) => p.stanje === 'ceka').sort((a, b) => blizu(g, a) - blizu(g, b))[0] || ev.spot,
  },

  // ================================================================ Pismo na vjetru
  pismo: {
    r: 2.2,
    gradi(ev, W) {
      const r = rng(ev.seed + 22);
      ev.put = [ev.spot];
      for (let i = 0; i < 3; i++) {
        const p = tocka(W, r, ev.put.at(-1), 7, 11, ev.put, 5);
        if (p) ev.put.push(p);
      }
      ev.n = 0;
      const m = (ev.pismo = new THREE.Group());
      const papir = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.5), lam(0xfffaf0, { side: THREE.DoubleSide, emissive: 0x555044 }));
      const pecat = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), new THREE.MeshBasicMaterial({ color: 0xd0302a, side: THREE.DoubleSide }));
      pecat.position.z = 0.012;
      m.add(papir, pecat);
      ev.group.add(m);
      ev.p = { ...ev.spot };
      ev.znak = krug(0.8, 0.95, 0x9fd8ff);
      ev.group.add(ev.znak);
    },
    kadar(ev, D, dt, t) {
      const g = D.game;
      const cilj = ev.put[ev.n];
      const leti = Math.hypot(cilj.x - ev.p.x, cilj.z - ev.p.z);
      if (leti > 0.1) {
        const v = Math.min(leti, dt * 7.5);
        ev.p.x += ((cilj.x - ev.p.x) / leti) * v;
        ev.p.z += ((cilj.z - ev.p.z) / leti) * v;
      }
      stavi(ev, g.world, ev.pismo, ev.p.x, ev.p.z, 0.8 + Math.min(2.4, leti * 0.45) + Math.sin(t * 3) * 0.12);
      ev.pismo.rotation.set(Math.sin(t * 2.3) * 0.4, t * (leti > 0.1 ? 6 : 1), Math.sin(t * 1.7) * 0.3);
      stavi(ev, g.world, ev.znak, cilj.x, cilj.z, 0.09);
      if (leti > 0.6 || blizu(g, ev.p) > 1.5) return;
      if (ev.n >= ev.put.length - 1) return D.complete(ev, 'Pismo je kod tebe! Poštar ga je već svuda tražio.');
      ev.n++;
      g.audio.tone?.(520, 0.25, 'sine', 0.1, 0, 300);
      iskre(g, ev.p, 0xdff4ff, 1);
      g.ui.toast({ icon: '💨', title: 'Vjetar je bio brži!', text: 'Pismo je odletjelo malo dalje. Trči za njim!' });
    },
    korak: (ev) => `Skok vjetra ${ev.n}/${ev.put.length - 1}: trči za pismom`,
    cilj: (ev) => ev.put[ev.n],
  },

  // ================================================================ Brojevi u travi
  brojevi: {
    r: 3.4,
    gradi(ev, W) {
      const r = rng(ev.seed + 23);
      // sedam mjesta na dva kruga, a brojevi su svaki put drukčije razbacani
      const mjesta = Array.from({ length: 7 }, (_, i) => (i < 5 ? [Math.cos((i / 5) * 6.283) * 3, Math.sin((i / 5) * 6.283) * 3] : [i === 5 ? -0.85 : 0.85, 0]));
      for (let i = mjesta.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [mjesta[i], mjesta[j]] = [mjesta[j], mjesta[i]]; }
      const boje = ['#e2504a', '#e8862e', '#c9a21e', '#4fa04a', '#3f8fd0', '#5a62c8', '#a052b8'];
      ev.plocice = mjesta.map(([x, z], i) => {
        const m = new THREE.Mesh(new THREE.CircleGeometry(0.68, 28), new THREE.MeshLambertMaterial({ map: plocaBroja(i + 1, boje[i]), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }));
        m.material.emissive?.setHex(0x222222);
        m.rotation.x = LEZI;
        const p = { x: ev.spot.x + x, z: ev.spot.z + z, m };
        stavi(ev, W, m, p.x, p.z, 0.07);
        ev.group.add(m);
        return p;
      });
      ev.znak = krug(0.74, 0.9, 0xffffff, 0.85);
      ev.group.add(ev.znak);
      ev.n = 0;
    },
    kadar(ev, D, dt, t) {
      const g = D.game;
      const p = ev.plocice[ev.n];
      stavi(ev, g.world, ev.znak, p.x, p.z, 0.09);
      ev.znak.material.opacity = 0.55 + Math.sin(t * 5) * 0.35;
      ev.znak.visible = ev.n < 3; // prva tri su označena, dalje brojiš sam
      if (blizu(g, p) > 0.7) return;
      p.m.material.opacity = 0.35;
      ev.n++;
      g.audio.tone?.(392 * 2 ** (ev.n / 7), 0.14, 'triangle', 0.16);
      iskre(g, p, 0xffe08a, 0.3);
      if (ev.n >= ev.plocice.length) D.complete(ev, 'Jedan, dva, tri… sedam! Izbrojeno bez greške.');
    },
    korak: (ev) => `Sljedeći broj: ${ev.n + 1} od ${ev.plocice.length}`,
    cilj: (ev) => ev.plocice[ev.n],
  },

  // ================================================================ Lopta za Janka
  lopta: {
    r: 2.2,
    gradi(ev, W) {
      const r = rng(ev.seed + 24);
      ev.gol = tocka(W, r, ev.spot, 8, 11) || { x: ev.spot.x + 1, z: ev.spot.z };
      const m = (ev.lopta = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 2), lam(0xff6a4a, { emissive: 0x331008 })));
      const pruga = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.05, 6, 26), lam(0xffffff));
      const pruga2 = pruga.clone();
      pruga2.rotation.y = Math.PI / 2;
      m.add(pruga, pruga2);
      ev.group.add(m);
      ev.l = { x: ev.spot.x, z: ev.spot.z, vx: 0, vz: 0 };
      const cilj = krug(1.5, 1.75, 0x8dff9a, 0.8);
      stavi(ev, W, cilj, ev.gol.x, ev.gol.z, 0.09);
      ev.group.add(cilj);
      const dijete = covjek('janko_dogadaj', 'Janko', { shirt: 0x3f8fd0, pants: 0x3a4f7a, skin: 0xe7bb91, hair: 0x7a4a24 }, Math.atan2(ev.spot.x - ev.gol.x, ev.spot.z - ev.gol.z));
      dijete.scale.multiplyScalar(0.62);
      stavi(ev, W, dijete, ev.gol.x, ev.gol.z);
      ev.dijete = dijete;
      ev.group.add(dijete);
    },
    kadar(ev, D, dt, t) {
      const g = D.game;
      const W = g.world;
      const l = ev.l;
      const dx = l.x - g.pos.x;
      const dz = l.z - g.pos.z;
      const d = Math.hypot(dx, dz) || 0.01;
      if (d < 0.95 && g.pos.y - W.groundHeight(g.pos.x, g.pos.z) < 0.9) {
        const v = Math.min(9, Math.max(3, Math.hypot(g.vel.x, g.vel.z) * 1.15));
        // lopta malo skreće prema djetetu, da je i najmlađi doguraju
        const k = Math.atan2(dx, dz);
        const c = Math.atan2(ev.gol.x - l.x, ev.gol.z - l.z);
        const razlika = Math.atan2(Math.sin(c - k), Math.cos(c - k));
        const smjer = k + (Math.abs(razlika) < 1.1 ? razlika * 0.45 : 0);
        l.vx = Math.sin(smjer) * v;
        l.vz = Math.cos(smjer) * v;
        if (!(ev.udar > t)) g.audio.tone?.(180, 0.07, 'sine', 0.2);
        ev.udar = t + 0.4;
      }
      const koci = Math.exp(-dt * 1.5);
      l.vx *= koci;
      l.vz *= koci;
      const nx = l.x + l.vx * dt;
      const nz = l.z + l.vz * dt;
      if (smije(W, nx, l.z, 0.45)) l.x = nx; else l.vx *= -0.6;
      if (smije(W, l.x, nz, 0.45)) l.z = nz; else l.vz *= -0.6;
      stavi(ev, W, ev.lopta, l.x, l.z, 0.45);
      ev.lopta.rotation.x += l.vz * dt * 2;
      ev.lopta.rotation.z -= l.vx * dt * 2;
      ev.dijete.rotation.y = Math.atan2(l.x - ev.gol.x, l.z - ev.gol.z);
      const odCilja = Math.hypot(l.x - ev.gol.x, l.z - ev.gol.z);
      if (odCilja < 1.7) return D.complete(ev, 'Janko ima svoju loptu natrag i maše ti objema rukama!');
      if (odCilja > 26) {
        Object.assign(l, { x: ev.spot.x, z: ev.spot.z, vx: 0, vz: 0 });
        g.ui.toast({ icon: '⚽', title: 'Lopta je opet na početku', text: 'Otkotrljala se predaleko. Guraj je prema Janku, prema zelenom krugu.' });
      }
    },
    korak: (ev) => `Guraj prema zelenom krugu · još ${Math.max(0, Math.round(Math.hypot(ev.l.x - ev.gol.x, ev.l.z - ev.gol.z) - 1.7))} m`,
    cilj: (ev) => ev.l,
  },

  // ================================================================ Tamburaš
  tamburas: {
    r: 2.4,
    PERIOD: 1.8,
    TOCNO: 0.32, // s prije i poslije takta
    TREBA: 5,
    gradi(ev) {
      const s = covjek('tamburas_dogadaj', 'Tamburaš Pajo', { shirt: 0xf4efe6, pants: 0x2a2a34, skin: 0xd8a179, hair: 0x3a2a1e, hat: 0x2a2228 }, 0);
      ev.group.add(s);
      const t = new THREE.Group();
      const trup = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 9), lam(0xa8622a));
      trup.scale.set(1, 1.2, 0.45);
      const vrat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.05), lam(0x4a2f1a));
      vrat.position.y = 0.5;
      t.add(trup, vrat);
      t.position.set(0.05, 1.05, 0.36);
      t.rotation.z = 1.05;
      ev.group.add(t);
      ev.tambura = t;
      ev.cilj = krug(1.9, 2.1, 0xffe08a, 0.85);
      ev.cilj.position.y = 0.08;
      ev.val = krug(0.96, 1, 0xffffff, 0.8);
      ev.val.position.y = 0.1;
      ev.group.add(ev.cilj, ev.val);
      ev.n = 0;
      ev.takt = 0;
    },
    kadar(ev, D, dt, t, d) {
      const g = D.game;
      const f = (t % this.PERIOD) / this.PERIOD; // 0 = takt
      ev.val.scale.setScalar(2 + (1 - f) * 3.2);
      ev.val.material.opacity = 0.25 + f * 0.6;
      ev.cilj.material.color.setHex(f < 0.14 || f > 0.86 ? 0x8dff9a : 0xffe08a);
      ev.tambura.rotation.x = Math.sin(t * 9) * 0.08;
      const takt = Math.floor(t / this.PERIOD);
      if (takt !== ev.takt) {
        ev.takt = takt;
        if (d < 22) [[294, 370, 440], [330, 392, 494], [294, 370, 440], [277, 330, 440]][takt % 4].forEach((h, i) => g.audio.tone?.(h, 0.22, 'triangle', 0.1, i * 0.09));
      }
    },
    lavez(ev, D) {
      const g = D.game;
      if (blizu(g, ev.spot) > 7) return;
      const od = ev.t % this.PERIOD;
      const takt = Math.round(ev.t / this.PERIOD);
      if (Math.min(od, this.PERIOD - od) > this.TOCNO) {
        g.ui.toast({ icon: '🎶', title: 'Skoro!', text: 'Zalaj baš kad se bijeli krug spoji sa žutim.' });
        return;
      }
      if (ev.zadnji === takt) return; // jedan takt, jedan lavež
      ev.zadnji = takt;
      ev.n++;
      iskre(g, ev.spot, 0xffe08a, 1.6);
      if (ev.n >= this.TREBA) D.complete(ev, 'Pajo kaže da tako dobrog basa odavno nije čuo!');
    },
    korak: (ev) => `U ritmu: ${ev.n}/${NOVI.tamburas.TREBA}`,
  },

  // ================================================================ Tri šešira
  sesiri: {
    r: 2.8,
    gradi(ev, W) {
      const s = covjek('madionicar_dogadaj', 'Mađioničar Fric', { shirt: 0x5a3a8a, pants: 0x1e1a28, skin: 0xe7bb91, hair: 0x2a1e18, hat: 0x1e1a28 }, 0);
      stavi(ev, W, s, ev.spot.x, ev.spot.z - 1.5);
      ev.group.add(s);
      ev.kost = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 8), lam(0xffe9b8, { emissive: 0x6a5a20 }));
      ev.kost.rotation.z = Math.PI / 2;
      ev.group.add(ev.kost);
      ev.sesiri = [0xd0403a, 0x3f8fd0, 0x4fa04a].map((boja, i) => {
        const m = new THREE.Group();
        const kapa = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.62, 18), lam(boja));
        kapa.position.y = 0.33;
        const obod = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 22), lam(boja));
        obod.position.y = 0.03;
        m.add(kapa, obod);
        ev.group.add(m);
        return { m, mjesto: i };
      });
      ev.r = rng(ev.seed + 25);
      ev.pokusaj = 0;
      this.kreni(ev);
    },
    kreni(ev) {
      ev.faza = 'ceka'; // ceka (pas dođe) -> pokazi -> mijesa -> biraj
      ev.fazaT = 0;
      ev.kod = Math.floor(ev.r() * 3); // šešir s kosti
      ev.zamjena = null;
      ev.zamjena_n = 0;
    },
    kadar(ev, D, dt, t, d) {
      const x = (m) => (m - 1) * 1.5;
      ev.fazaT += dt;
      if (ev.faza === 'ceka' && d < 5) { ev.faza = 'pokazi'; ev.fazaT = 0; }
      const trajanje = 0.72 + ev.pokusaj * 0.2; // poslije svake greške malo sporije
      if (ev.faza === 'pokazi' && ev.fazaT > 1.8) { ev.faza = 'mijesa'; ev.fazaT = 0; }
      if (ev.faza === 'mijesa') {
        if (!ev.zamjena) {
          if (ev.zamjena_n >= 5) { ev.faza = 'biraj'; ev.fazaT = 0; } else {
            const a = Math.floor(ev.r() * 3);
            const b = (a + 1 + Math.floor(ev.r() * 2)) % 3;
            ev.zamjena = { a: ev.sesiri.find((s) => s.mjesto === a), b: ev.sesiri.find((s) => s.mjesto === b), t: 0 };
            ev.zamjena_n++;
            D.game.audio.tone?.(300 + ev.zamjena_n * 40, 0.08, 'sine', 0.08);
          }
        } else {
          const z = ev.zamjena;
          z.t += dt / trajanje;
          if (z.t >= 1) { [z.a.mjesto, z.b.mjesto] = [z.b.mjesto, z.a.mjesto]; ev.zamjena = null; }
        }
      }
      for (const s of ev.sesiri) {
        let px = x(s.mjesto);
        let pz = 0.6;
        const z = ev.zamjena;
        if (z && (s === z.a || s === z.b)) {
          const drugi = s === z.a ? z.b : z.a;
          px += (x(drugi.mjesto) - px) * z.t;
          pz += Math.sin(z.t * Math.PI) * (s === z.a ? 0.8 : -0.8);
        }
        const dignut = (ev.faza === 'pokazi' || ev.faza === 'ceka') && s === ev.sesiri[ev.kod] ? Math.min(1, 1.8 - (ev.faza === 'ceka' ? 0 : ev.fazaT)) : 0;
        s.x = ev.spot.x + px;
        s.z = ev.spot.z + pz;
        stavi(ev, D.game.world, s.m, s.x, s.z, 0.02 + Math.max(0, dignut) * 0.9);
      }
      const k = ev.sesiri[ev.kod];
      stavi(ev, D.game.world, ev.kost, k.x, k.z, 0.14);
      ev.kost.visible = ev.faza === 'ceka' || ev.faza === 'pokazi';
    },
    akcije(ev, D) {
      if (ev.faza !== 'biraj') return [];
      const g = D.game;
      const s = [...ev.sesiri].sort((a, b) => blizu(g, a) - blizu(g, b))[0];
      const d = blizu(g, s);
      if (d > 2) return [];
      return [{ d, prompt: ['digni crveni šešir', 'digni plavi šešir', 'digni zeleni šešir'][ev.sesiri.indexOf(s)], run: () => {
        if (s === ev.sesiri[ev.kod]) return D.complete(ev, 'Kost je baš tu! Fric skida šešir tvom oštrom oku.');
        ev.pokusaj++;
        g.audio.error?.();
        g.ui.toast({ icon: '🎩', title: 'Prazan šešir!', text: 'Fric se smije i miješa ponovno, malo sporije. Gledaj šešir s kosti.' });
        this.kreni(ev);
        return null;
      } }];
    },
    korak: (ev) => ({ ceka: 'Priđi šeširima', pokazi: 'Zapamti: kost je ispod podignutog šešira!', mijesa: 'Prati šešir pogledom…', biraj: 'Gdje je kost? Priđi tom šeširu i digni ga.' })[ev.faza],
  },

  // ================================================================ Velike pahulje
  pahulje: {
    r: 3,
    TREBA: 8,
    gradi(ev) {
      ev.r = rng(ev.seed + 26);
      ev.n = 0;
      const geo = new THREE.BoxGeometry(0.07, 0.9, 0.05);
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6f6ff });
      ev.pahulje = Array.from({ length: 6 }, (_, i) => {
        const m = new THREE.Group();
        for (let k = 0; k < 3; k++) { const s = new THREE.Mesh(geo, mat); s.rotation.z = (k * Math.PI) / 3; m.add(s); }
        const sjena = krug(0.35, 0.5, 0x4fb0e8, 0.7);
        ev.group.add(m, sjena);
        const p = { m, sjena, ph: i };
        this.nova(ev, p, 3 + i * 1.6);
        return p;
      });
    },
    nova(ev, p, h) {
      const a = ev.r() * Math.PI * 2;
      const d = Math.sqrt(ev.r()) * 6;
      p.x = ev.spot.x + Math.cos(a) * d;
      p.z = ev.spot.z + Math.sin(a) * d;
      p.h = h;
    },
    kadar(ev, D, dt, t) {
      const g = D.game;
      for (const p of ev.pahulje) {
        p.h -= dt * 1.5;
        if (p.h < 0.1) this.nova(ev, p, 7 + ev.r() * 2);
        stavi(ev, g.world, p.m, p.x, p.z, p.h);
        p.m.rotation.set(0, t + p.ph, t * 0.6);
        stavi(ev, g.world, p.sjena, p.x, p.z, 0.08);
        const visina = p.h + g.world.groundHeight(p.x, p.z) - g.pos.y;
        if (blizu(g, p) < 1.05 && visina < 1.7 && visina > -0.8) {
          ev.n++;
          g.audio.tone?.(700 + ev.n * 60, 0.1, 'sine', 0.12);
          iskre(g, p, 0xdff4ff, 1);
          this.nova(ev, p, 7 + ev.r() * 2);
          if (ev.n >= this.TREBA) return D.complete(ev, 'Osam pahulja! Zadnja ti se otopila na njušci.');
        }
      }
      return null;
    },
    korak: (ev) => `Uhvaćeno pahulja: ${ev.n}/${NOVI.pahulje.TREBA}`,
  },

  // ================================================================ Vilinski krug
  vila: {
    r: 3.4,
    KRUGOVA: 2,
    gradi(ev, W) {
      ev.smjer = ev.seed % 2 ? 1 : -1;
      ev.preden = 0;
      ev.gljive = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const m = new THREE.Group();
        const noga = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.26, 7), lam(0xf4ead2));
        noga.position.y = 0.13;
        const kapa = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), lam(0xb48cff, { emissive: 0xb48cff, emissiveIntensity: 0.15 }));
        kapa.position.y = 0.24;
        m.add(noga, kapa);
        stavi(ev, W, m, ev.spot.x + Math.cos(a) * 2, ev.spot.z + Math.sin(a) * 2);
        ev.group.add(m);
        return { a, kapa };
      });
      ev.svjetlo = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 9), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ev.svjetlo.add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 9), sjaj(0xd8c0ff, 0.35)));
      ev.group.add(ev.svjetlo);
    },
    kadar(ev, D, dt, t, d) {
      const g = D.game;
      const kut = Math.atan2(g.pos.z - ev.spot.z, g.pos.x - ev.spot.x);
      if (d > 1.2 && d < 5.5 && ev.kut != null) {
        const pomak = Math.atan2(Math.sin(kut - ev.kut), Math.cos(kut - ev.kut)) * ev.smjer;
        ev.preden = Math.max(0, ev.preden + (Math.abs(pomak) < 0.8 ? pomak : 0));
      }
      ev.kut = d > 1.2 && d < 5.5 ? kut : null;
      // svjetlo trči ispred psa i pokazuje smjer
      const a = (ev.kut ?? 0) + ev.smjer * (ev.kut == null ? t * 1.6 : 0.9);
      stavi(ev, g.world, ev.svjetlo, ev.spot.x + Math.cos(a) * 2.9, ev.spot.z + Math.sin(a) * 2.9, 0.9 + Math.sin(t * 4) * 0.15);
      const upaljeno = Math.floor((ev.preden / (Math.PI * 2 * this.KRUGOVA)) * ev.gljive.length);
      ev.gljive.forEach((m, i) => { m.kapa.material.emissiveIntensity = i < upaljeno ? 1 : 0.15; });
      if (upaljeno !== ev.upaljeno) {
        if (upaljeno > (ev.upaljeno ?? 0)) g.audio.tone?.(523 * 2 ** (upaljeno / 12), 0.12, 'sine', 0.12);
        ev.upaljeno = upaljeno;
      }
      if (ev.preden >= Math.PI * 2 * this.KRUGOVA) D.complete(ev, 'Sve gljive svijetle! Vile su ti posudile malo svog sjaja.');
    },
    korak: (ev) => `Trči oko gljiva za svjetlom · krug ${Math.min(NOVI.vila.KRUGOVA, Math.floor(ev.preden / 6.283) + 1)}/${NOVI.vila.KRUGOVA}`,
  },
};

// opisi za najavu, kartu i „Tvoj put” (spajaju se s EVENTS u divljina.js)
export const NOVI_OPISI = {
  pacici: { icon: '🦆', name: 'Izgubljeni pačići', color: 0xffd84a, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'gajna', 'basne'],
    text: 'Mama patka zove, a pačići su se razbježali po travi.', how: 'Priđi svakom pačiću i on krene za tobom. Dovedi ih sve mami patki.', reward: { bones: 70, xp: 90 } },
  pismo: { icon: '✉️', name: 'Pismo na vjetru', color: 0x9fd8ff, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'dilj', 'gajna', 'stribor', 'papuk', 'basne'],
    text: 'Vjetar je poštaru odnio pismo.', how: 'Potrči za pismom. Kad ga skoro uhvatiš, vjetar ga odnese dalje, ali ne zauvijek.', reward: { bones: 60, xp: 80 } },
  brojevi: { icon: '🔢', name: 'Brojevi u travi', color: 0xff9a5a, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'basne'],
    text: 'Netko je nacrtao školicu, ali su se brojevi pomiješali!', how: 'Ugazi na pločice redom, od broja 1 do broja 7.', reward: { bones: 50, xp: 70 } },
  lopta: { icon: '⚽', name: 'Lopta za Janka', color: 0xff6a4a, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'papuk'],
    text: 'Janku je pobjegla lopta, a sam je ne može stići.', how: 'Guraj loptu njuškom do Janka, u zeleni krug.', reward: { bones: 70, xp: 90 } },
  tamburas: { icon: '🪕', name: 'Tamburaš Pajo', color: 0xffc04a, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'dilj'],
    text: 'Pajo svira tamburu i traži nekoga za drugi glas.', how: 'Dođi do tamburaša i zalaj ([B]) kad se bijeli krug spoji sa žutim. Treba pet puta.', reward: { bones: 70, xp: 90 } },
  sesiri: { icon: '🎩', name: 'Tri šešira', color: 0xb48cff, regions: ['brod', 'poloj', 'ramarin', 'vinogorje', 'stribor'],
    text: 'Mađioničar Fric skriva kost pod jednim od tri šešira.', how: 'Gledaj ispod kojeg je šešira kost, prati ga dok Fric miješa, pa pritisni [E] kod pravog.', reward: { bones: 80, xp: 90, treat: true } },
  pahulje: { icon: '❄️', name: 'Velike pahulje', color: 0xbfe8ff, regions: ['papuk'],
    text: 'Padaju pahulje velike kao šapa!', how: 'Plavi krug na snijegu pokazuje gdje će pahulja pasti. Uhvati ih osam prije nego dotaknu tlo.', reward: { bones: 60, xp: 80 } },
  vila: { icon: '🍄', name: 'Vilinski krug', color: 0xd8c0ff, regions: ['dilj', 'gajna', 'stribor'],
    text: 'Preko noći je izrastao krug gljiva, a oko njega leti svjetlo.', how: 'Trči oko gljiva u smjeru svjetla. Nakon dva kruga sve zasvijetle.', reward: { bones: 60, xp: 90 } },
};
