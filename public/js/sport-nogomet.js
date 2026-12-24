// Nogomet u Sportskom svijetu: stadion i utakmica. Pravila su u sport-nogomet-pravila.js.
import * as THREE from 'three';
import { NogometIgra, TEREN, GOL, golmani } from './sport-nogomet-pravila.js';
import { EkipniPrikaz } from './sport-ekipna-prikaz.js';
import { BOJE, igraliste, podloga, tribina, reflektor, zastava } from './sport-modeli.js';
import { rng } from './sport-logika.js';

export function nogometSvijet(W) {
  const { hx, hz } = TEREN;
  igraliste(W, { id: 'sp_stadion', x: TEREN.x, z: TEREN.z }, (A) => {
    podloga(A, hx * 2 + 5, hz * 2 + 3, (c) => {
      for (let i = 0; i < 14; i++) {
        c.fillStyle = i % 2 ? '#4f9d3f' : '#5aab48';
        c.fillRect(-hx - 2.5 + (i * (hx * 2 + 5)) / 14, -hz - 1.5, (hx * 2 + 5) / 14 + 0.1, hz * 2 + 3);
      }
      c.strokeStyle = c.fillStyle = '#ffffff';
      c.lineWidth = 0.18;
      c.strokeRect(-hx, -hz, hx * 2, hz * 2);
      c.beginPath();
      c.moveTo(0, -hz);
      c.lineTo(0, hz);
      c.moveTo(5, 0);
      c.arc(0, 0, 5, 0, 7);
      c.stroke();
      for (const s of [-1, 1]) {
        c.strokeRect(s > 0 ? hx - 9 : -hx, -8, 9, 16);
        c.strokeRect(s > 0 ? hx - 3.5 : -hx, -5, 3.5, 10);
        c.beginPath();
        c.arc(s * (hx - 6.5), 0, 0.22, 0, 7);
        c.fill();
      }
      c.beginPath();
      c.arc(0, 0, 0.25, 0, 7);
      c.fill();
    });
    const g2 = GOL.w / 2;
    for (const s of [-1, 1]) {
      // gol: stative, prečka i mreža
      const boja = s < 0 ? BOJE.plava : BOJE.crvena;
      for (const z of [-g2, g2]) {
        A.valjak(0.09, 0.09, GOL.h, BOJE.bijela, s * hx, GOL.h / 2, z, 10);
        A.krug(s * hx, z, 0.12, GOL.h);
        A.zid(s * (hx + GOL.d / 2), z, GOL.d, 0.1, GOL.h);
      }
      A.valjak(0.09, 0.09, GOL.w, BOJE.bijela, s * hx, GOL.h, 0, 10, [Math.PI / 2, 0, 0]);
      A.zid(s * (hx + GOL.d), 0, 0.12, GOL.w, GOL.h);
      const mreza = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, wireframe: true });
      const kutija = new THREE.Mesh(new THREE.BoxGeometry(GOL.d, GOL.h, GOL.w, 5, 7, 18), mreza);
      kutija.position.set(s * (hx + GOL.d / 2), GOL.h / 2, 0);
      kutija.userData.giba = true;
      A.g.add(kutija);
      // ograda iza gol-linije
      const d = hz - g2;
      for (const z of [-1, 1]) {
        A.kutija(0.18, 0.8, d, boja, s * (hx + 0.15), 0.4, z * (g2 + d / 2));
        A.zid(s * (hx + 0.15), z * (g2 + d / 2), 0.2, d, 0.8);
      }
      zastava(A, s * (hx + 1), -hz - 1, boja);
      zastava(A, s * (hx + 1), hz + 1, boja);
      for (const z of [-1, 1]) reflektor(A, s * (hx - 4), z * (hz + (z > 0 ? 3 : 9)), { x: 0, z: 0 }, 11);
    }
    // uzdužne ograde; prema putu je ulaz
    A.kutija(hx * 2, 0.8, 0.18, BOJE.bijela, 0, 0.4, -hz - 0.15);
    A.zid(0, -hz - 0.15, hx * 2, 0.2, 0.8);
    for (const [a, b] of [[-hx, -17], [-11, hx]]) {
      A.kutija(b - a, 0.8, 0.18, BOJE.bijela, (a + b) / 2, 0.4, hz + 0.15);
      A.zid((a + b) / 2, hz + 0.15, b - a, 0.2, 0.8);
    }
    tribina(A, -15, -hz - 2.4, 26, Math.PI, { redova: 5, boja: BOJE.plava });
    tribina(A, 15, -hz - 2.4, 26, Math.PI, { redova: 5, boja: BOJE.crvena });
    tribina(A, 12, hz + 2.6, 34, 0, { redova: 3, boja: BOJE.zuta });
    A.kutija(9, 2.2, 0.3, BOJE.tamna, 0, 7, -hz - 9);
    A.ploca(['⚽ NOGOMET ⚽'], 0, 7, -hz - 8.83, 0, 8.6, 1.9, '#1f4d2a');
    for (const x of [-3.6, 3.6]) A.valjak(0.14, 0.18, 6, BOJE.siva, x, 3, -hz - 9, 8);
  }, { r: 55 });
}

export class Nogomet extends EkipniPrikaz {
  constructor(u) {
    u.sastav.push(...golmani(u.p.tezina, u.sjeme));
    super(u, new NogometIgra({ sastav: u.sastav, tezina: u.p.tezina, sjeme: rng(u.sjeme)() * 1e9, p: u.p }), { polumjer: 0.26 });
    this.tekstProduzetka = 'Neriješeno! Tko prvi zabije, pobjeđuje.';
  }
  svoje(d) {
    const S = this.sim;
    if (d.v === 'gol') {
      const moji = d.e === this.ja?.ekipa;
      const s = S.smjer(d.e);
      this.pisi(d.auto ? 'Autogol!' : d.id ? `GOOOL! ${this.ime(d.id)}` : 'GOOOL!', 3.2);
      this.slavi(TEREN.x + s * (TEREN.hx - 2), TEREN.y + 2.5, TEREN.z, moji);
      if (d.id) for (const t of [0, 650]) setTimeout(() => this.u.faza === 'igra' && this.skoci(d.id, 1.2), t);
      if (d.id === this.u.jaId) {
        this.g.vy = 6;
        this.g.setFlag('sp_gol');
      }
    } else if (d.v === 'centar') this.namjesti(S.mjesta(d.prva));
    else if (d.v === 'obrana') this.skoci(d.id, 0.7);
  }
  cilj() {
    if (!this.imam) return super.cilj();
    const G = this.sim.gol(this.ja.ekipa);
    return { x: G.x, z: G.z, label: 'gol' };
  }
  ishod(rez) {
    const e = this.ja?.ekipa || 0;
    const [m, p] = [rez.r?.[e] || 0, rez.r?.[1 - e] || 0];
    const moji = rez.s?.[this.ja?.i] || 0;
    return { pobjeda: m === p ? null : m > p, rezultat: moji, opis: `Rezultat ${m} : ${p}.${moji ? ` Tvojih golova: ${moji}.` : ''}` };
  }
}
