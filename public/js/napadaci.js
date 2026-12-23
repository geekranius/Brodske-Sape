// Napadači u Divljini u igri: otimači koji sretnu psa, gosti koji danju dođu na parcelu,
// skrovišta s ukradenim stvarima, vrećice koje ispadnu i knjižica Lopovi (🎒 na traci).
// Ponašanje je u napadaci-podaci.js, izgled u napadaci-modeli.js. Svaki igrač računa svoje
// napadače, a drugi ih vide preko iste mrežne poruke kao i sjene (gradnja.js, 'sjene').
// Sve ukradeno se odmah upiše u skrovište, pa se ništa ne gubi ni kad pukne veza.
import * as THREE from 'three';
import {
  OTIMACI, GOSTI, OTIMACI_IDS, GOSTI_IDS, PO_PREDJELU, brojGostiju, vrijemeGostiju, skrovistaOko, skrovisteId, najblizeSkroviste, strana,
  popraviNapadace, PRIJATELJ_OD, UZINA_M, jePrijatelj, odaberiOtimaca, opasnostKraja, razmakSusreta, uzmiPlijen, praznoJe,
  noviSusret, korakSusreta, napredakObrane, lavezNa, ponudiUzinu, noviGost, korakGosta, lavezNaGosta,
} from './napadaci-podaci.js';
import { modelNapadaca, modelSkrovista, modelVrecice } from './napadaci-modeli.js';
import { DIJELOVI, RESURSI, USJEVI, KAT } from './gradnja-podaci.js';
import { dodaj, ukupno } from './gradnja-logika.js';
import { MJESTA, PARCELE, PREDJELI, predjelAt, parcelaAt, doba, DAN, DV_SPAWN } from './divljina-teren.js';
import { ALL_NPCS } from './content.js';
import { makeMarker } from './models.js';
import { keyText } from './ui.js';

const ESC = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const POGLED_SKR = 110; // dokle se crtaju skrovišta
const NACINI = {
  pogled: 'Tvoj pogled ga je posramio.', izmicanje: 'Tri promašaja su bila dosta.', stablo: 'Od udarca u prepreku mu se zavrtjelo u glavi.',
  lavez: 'Tvoj lavež se čuo na sve strane.', skok: 'Rasprskao se od tvojih skokova i nasmijao.', mir: 'Prošao je pokraj tebe kao pokraj stabla.',
  hrabrost: 'Prepao se kad si {dotrčao|dotrčala} do njega.', tisina: 'Bilo je tako tiho da te izgubio.', zavijanje: 'Od zavijanja su mu se pomiješali svi odjeci.',
};

export function popisPlijena(p) {
  const l = [];
  if (p.kosti) l.push(`🦴 kosti ×${p.kosti}`);
  for (const [k, v] of Object.entries(p.res || {})) l.push(`${RESURSI[k]?.icon || ''} ${RESURSI[k]?.name || k} ×${v}`);
  return l.join(', ');
}

export class Napadaci {
  constructor(gradnja) {
    this.gr = gradnja;
    this.g = gradnja.g;
    this.w = gradnja.w;
    this.st.napadaci = popraviNapadace(this.st.napadaci);
    this.susret = null;
    this.gosti = [];
    this.raid = { krug: -1, bilo: 0, otjerano: 0, ukradeno: 0, kamo: null };
    this.vrecice = [];
    this.skrMesh = new Map();
    this.brojac = 1;
    this.zadnji = null;
    this.doSljedeceg = 40;
    this.zrak = 0;
    this.timers = { skr: 0, chip: 0, toast: -99, savjet: -99 };
    this.sigurno = [
      { ...MJESTA.vatriste, r: 30 }, { ...MJESTA.vrata, r: 16 }, { ...DV_SPAWN, r: 16 },
      ...ALL_NPCS.filter((n) => n.region === 'divljina').map((n) => ({ x: n.x, z: n.z, r: 16 })),
      ...(this.w?.sigurno || []),
    ];
    this.chip = document.createElement('div');
    this.chip.id = 'dvNapad';
    this.chip.className = 'hidden';
    (document.getElementById('hud') || document.body).appendChild(this.chip);
    this.chip.addEventListener('click', (e) => {
      if (!e.target.closest('[data-zavij]')) return;
      e.preventDefault();
      this.g.doEmote?.('howl');
    });
    if (this.w) {
      this.root = new THREE.Group();
      this.root.name = 'napadaci';
      this.root.userData.razmakIgnore = true;
      this.w.root.add(this.root);
      const crveno = (o) => new THREE.MeshBasicMaterial({ color: 0xff5a3a, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
      this.meta = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.5, 32), crveno(0.8));
      this.meta.rotation.x = -Math.PI / 2;
      const crta = new THREE.PlaneGeometry(1.5, 19);
      crta.rotateX(-Math.PI / 2);
      crta.translate(0, 0, 9.5);
      this.crta = new THREE.Mesh(crta, crveno(0.32));
      this.grudva = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshLambertMaterial({ color: 0xf7fbff }));
      this.oznaka = makeMarker('!', '#ff6a4a');
      for (const m of [this.meta, this.crta, this.grudva, this.oznaka]) {
        m.visible = false;
        m.userData.razmakIgnore = true;
        this.root.add(m);
      }
    }
  }
  get st() {
    return this.gr.st;
  }
  get n() {
    return this.st.napadaci;
  }
  dispose() {
    this.ocisti();
    this.root?.removeFromParent();
    this.chip.remove();
  }
  onRegion(prev, region) {
    if (prev === 'divljina' && region !== 'divljina') this.ocisti();
    if (region === 'divljina') this.doSljedeceg = Math.max(this.doSljedeceg, 35);
  }
  // plijen je već u skrovištu, pa se napadači smiju samo maknuti
  ocisti() {
    this.makniSusret();
    for (const s of this.gosti) s.mesh.removeFromParent();
    this.gosti = [];
    for (const v of this.vrecice) v.mesh.removeFromParent();
    this.vrecice = [];
    this.chipHtml = null;
    this.chip.classList.add('hidden');
    document.body.classList.remove('napad');
  }

  // ------------------------------------------------------------ gdje je sigurno
  jeSigurno(x, z) {
    if (parcelaAt(x, z) || this.g.letenje?.vozi) return true;
    return this.sigurno.some((o) => Math.hypot(o.x - x, o.z - z) < o.r);
  }
  // prve šetnje su mirne: otimači dolaze tek nakon questa „Šape u divljini”
  get spreman() {
    return this.g.progress.quests?.dv_sape?.status === 'done' || this.gr.level >= 4;
  }
  slobodno(tip) {
    const w = this.w;
    const voda = tip === 'gusak';
    return (x, z) => {
      const b = w.bounds;
      if (x < b.minX + 2 || x > b.maxX - 2 || z < b.minZ + 2 || z > b.maxZ - 2) return false;
      if (!voda && w.isWater(x, z)) return false;
      return !w.isBlocked(x, z, 0.35, w.groundHeight(x, z));
    };
  }
  tlo(x, z) {
    const h = this.w.groundHeight(x, z);
    return this.w.isWater(x, z) ? Math.max(h, this.w.waterSurfaceAt(x, z)) : h;
  }

  // ------------------------------------------------------------ skrovišta i plijen
  uSkroviste(id, p) {
    if (!id || praznoJe(p)) return;
    const s = (this.n.skrov[id] = this.n.skrov[id] || { kosti: 0, res: {} });
    s.kosti += p.kosti || 0;
    for (const [k, v] of Object.entries(p.res || {})) s.res[k] = (s.res[k] || 0) + v;
  }
  // izvadi iz skrovišta najviše ono što tamo još jest
  izSkrovista(id, p) {
    const s = this.n.skrov[id];
    const out = { kosti: 0, res: {} };
    if (!s) return out;
    out.kosti = Math.min(s.kosti, p.kosti || 0);
    s.kosti -= out.kosti;
    for (const [k, v] of Object.entries(p.res || {})) {
      const n = Math.min(s.res[k] || 0, v);
      if (!n) continue;
      out.res[k] = n;
      s.res[k] -= n;
      if (!s.res[k]) delete s.res[k];
    }
    if (praznoJe(s)) delete this.n.skrov[id];
    return out;
  }
  uTorbu(p) {
    this.g.progress.bones = (this.g.progress.bones || 0) + (p.kosti || 0);
    for (const [k, v] of Object.entries(p.res || {})) this.st.res[k] = (this.st.res[k] || 0) + v;
    if (p.kosti) this.g.updateHud?.(true);
  }
  // skrovište s mojim stvarima najbliže psu
  mojePlijeniste() {
    let best = null;
    for (const id of Object.keys(this.n.skrov)) {
      const s = skrovisteId(id) || this.preseli(id);
      if (!s) continue;
      const d = Math.hypot(s.x - this.g.pos.x, s.z - this.g.pos.z);
      if (!best || d < best.d) best = { s, d };
    }
    return best;
  }
  // skrovište kojeg više nema (svijet se promijenio): stvari idu u najbliže postojeće
  preseli(id) {
    const novo = najblizeSkroviste(this.g.pos.x, this.g.pos.z);
    const p = this.n.skrov[id];
    delete this.n.skrov[id];
    if (novo) this.uSkroviste(novo.id, p);
    else this.uTorbu(p);
    return novo;
  }
  isprazni(s) {
    const g = this.g;
    const p = this.n.skrov[s.id];
    if (!p) return;
    // ono što ne stane u torbu ostaje i čeka
    const uzeto = { kosti: p.kosti, res: {} };
    g.progress.bones = (g.progress.bones || 0) + p.kosti;
    p.kosti = 0;
    for (const [k, v] of Object.entries(p.res)) {
      const n = dodaj(this.st, k, v);
      if (n) uzeto.res[k] = n;
      p.res[k] -= n;
      if (p.res[k] <= 0) delete p.res[k];
    }
    const ostalo = !praznoJe(p);
    if (!ostalo) delete this.n.skrov[s.id];
    if (praznoJe(uzeto)) {
      g.ui.toast({ icon: '🎒', title: 'Torba je puna', text: 'Napravi mjesta pa se vrati, stvari te čekaju ovdje.' });
      return;
    }
    g.audio.success?.();
    g.effects.burst(new THREE.Vector3(s.x, this.w.groundHeight(s.x, s.z) + 0.6, s.z), 0xffd84a, 26, 4, { up: 3 });
    g.ui.toast({ icon: '🎁', title: `${s.name}: sve je opet tvoje!`, text: `${popisPlijena(uzeto)}.${ostalo ? ' Ostatak ne stane u torbu i čeka ovdje.' : ''}`, kind: 'quest' });
    g.updateHud?.(true);
    this.gr.spremi();
  }
  osvjeziSkrovista() {
    const { x, z } = this.g.pos;
    const treba = new Set();
    for (const s of skrovistaOko(x, z, POGLED_SKR)) {
      treba.add(s.id);
      let m = this.skrMesh.get(s.id);
      if (!m) {
        m = modelSkrovista(s.kraj);
        m.position.set(s.x, this.w.groundHeight(s.x, s.z), s.z);
        m.rotation.y = (s.x * 7 + s.z * 3) % 6.28;
        this.root.add(m);
        this.skrMesh.set(s.id, m);
      }
      m.userData.blago.visible = !!this.n.skrov[s.id];
    }
    for (const [id, m] of this.skrMesh) {
      if (treba.has(id)) continue;
      m.removeFromParent();
      this.skrMesh.delete(id);
    }
  }

  // ------------------------------------------------------------ susret s otimačem
  pokreni(tip, x, z) {
    const g = this.g;
    const T = OTIMACI[tip];
    if (!T || !this.w) return null;
    this.makniSusret();
    if (x == null) {
      const slob = this.slobodno(tip);
      // iza leđa ili sa strane, na slobodnom tlu izvan sigurnih mjesta
      for (let i = 0; i < 24; i++) {
        const a = g.ry + Math.PI + (Math.random() - 0.5) * (i < 12 ? 2 : 6);
        const d = 19 + Math.random() * 6;
        const px = g.pos.x + Math.sin(a) * d;
        const pz = g.pos.z + Math.cos(a) * d;
        if (this.jeSigurno(px, pz) || (!T.leti && !slob(px, pz))) continue;
        x = px;
        z = pz;
        break;
      }
      if (x == null) return null;
    }
    const s = noviSusret(tip, x, z, { prijatelj: jePrijatelj(this.n, tip) });
    if (T.leti) s.y = tip === 'svraka' ? 6 : 1;
    s.id = `n${this.brojac++}`;
    s.skr = najblizeSkroviste(x, z);
    s.mesh = modelNapadaca(tip);
    this.root.add(s.mesh);
    this.susret = s;
    this.zadnji = tip;
    const prvi = !this.n.sreo[tip];
    this.n.sreo[tip] = (this.n.sreo[tip] || 0) + 1;
    g.effects.burst(new THREE.Vector3(x, this.tlo(x, z) + s.y + 0.5, z), 0xffffff, 10, 2, { up: 1 });
    if (s.prijatelj) g.ui.toast({ icon: T.icon, title: `${T.name} ti nosi dar!`, text: 'Prijatelj iz Divljine te traži. Pričekaj ga.' });
    else {
      g.audio.tone?.(392, 0.16, 'square', 0.07);
      g.audio.tone?.(311, 0.26, 'square', 0.07, 0.17);
      if (prvi) g.ui.toast({ icon: T.icon, title: `${T.name}: ${T.najava}`, text: `${T.opis} ${keyText(T.obrana)}`, kind: 'quest', ms: 9000 });
    }
    this.gr.spremi();
    return s;
  }
  makniSusret() {
    this.susret?.mesh.removeFromParent();
    this.susret = null;
    for (const m of [this.meta, this.crta, this.grudva, this.oznaka]) if (m) m.visible = false;
  }
  pasCtx(dt) {
    const g = this.g;
    const y = Math.max(0, g.pos.y - this.w.groundHeight(g.pos.x, g.pos.z));
    const uZraku = !g.grounded && !g.swimming;
    const doskok = !uZraku && this.zrak > 0.22 && !g.swimming;
    this.zrak = uZraku ? this.zrak + dt : 0;
    return { x: g.pos.x, z: g.pos.z, y: g.grounded ? 0 : y, ry: g.ry, vx: g.vel.x, vz: g.vel.z, brzina: Math.hypot(g.vel.x, g.vel.z), doskok, zavija: g.emote?.kind === 'howl' };
  }
  korak(dt, pas) {
    const s = this.susret;
    if (!s) return;
    const g = this.g;
    const T = OTIMACI[s.tip];
    // pas je na sigurnom: otimač odustaje (plijen koji već nosi odnese)
    if (!['bjezi', 'odlazi', 'dar', 'jede'].includes(s.stanje) && this.jeSigurno(pas.x, pas.z)) {
      s.stanje = 'odlazi';
      s.ts = 0;
      g.ui.toast({ icon: '🏡', title: 'Na sigurnom si', text: `${T.name} ne dolazi blizu parcela, tabora i ljudi.` });
    }
    const skr = s.skr || s.dom;
    const ev = korakSusreta(s, dt, { pas, slobodno: this.slobodno(s.tip), skrov: skr });
    for (const e of ev) {
      this.dogadaj(s, T, e);
      if (e.e === 'kraj') return;
    }
    this.crtaj(s, dt);
  }
  dogadaj(s, T, e) {
    const g = this.g;
    const tocka = new THREE.Vector3(s.x, this.tlo(s.x, s.z) + s.y + 0.5, s.z);
    switch (e.e) {
      case 'cilja':
        g.audio.tone?.(s.tip === 'vepar' ? 120 : 660, 0.2, s.tip === 'vepar' ? 'sawtooth' : 'triangle', 0.09);
        break;
      case 'udar':
        g.effects.burst(tocka, 0xffd84a, 22, 4, { up: 3 });
        g.audio.boom?.();
        break;
      case 'prsk':
        g.effects.burst(tocka, 0x6f7a3c, 26, 5, { up: 3 });
        g.audio.splash?.();
        break;
      case 'pala':
        g.effects.burst(new THREE.Vector3(e.x, this.tlo(e.x, e.z) + 0.2, e.z), 0xf7fbff, 16, 3, { up: 2 });
        break;
      case 'promasaj':
        g.effects.dust?.(tocka);
        break;
      case 'ukrao':
      case 'razbacao': {
        const p = uzmiPlijen(s.tip, g.progress.bones || 0, this.st.res);
        // mali trzaj od psa, bez ozljede
        const a = Math.atan2(g.pos.x - s.x, g.pos.z - s.z);
        g.vel.x += Math.sin(a) * 5;
        g.vel.z += Math.cos(a) * 5;
        g.effects.burst(new THREE.Vector3(g.pos.x, g.pos.y + 0.6, g.pos.z), 0xffe08a, 16, 4, { up: 2.5 });
        g.audio.error?.();
        if (praznoJe(p)) {
          s.nosi = false;
          s.stanje = 'odlazi';
          s.ts = 0;
          g.ui.toast({ icon: T.icon, title: 'Nema što uzeti!', text: `${T.name} viri u tvoju torbu i odlazi bez ičega.` });
          break;
        }
        g.progress.bones = (g.progress.bones || 0) - p.kosti;
        s.plijen = p;
        const skr = s.skr || najblizeSkroviste(g.pos.x, g.pos.z);
        if (!skr) {
          this.uTorbu(p);
          s.nosi = false;
          break;
        }
        s.skr = skr;
        this.uSkroviste(skr.id, p);
        g.updateHud?.(true);
        this.gr.spremi();
        if (e.e === 'razbacao') {
          this.razbacaj(p, skr);
          g.ui.toast({ icon: T.icon, title: 'Sve ti je ispalo iz torbe!', text: `Pokupi vrećice oko sebe: ${popisPlijena(p)}. Što ne pokupiš, čeka te u skrovištu.`, ms: 7000 });
        } else g.ui.toast({ icon: T.icon, title: `${T.name} bježi s plijenom!`, text: `Nosi: ${popisPlijena(p)}. Potrči za plijenom i zalaj (${keyText('[B]')})!`, ms: 7000 });
        break;
      }
      case 'obranjen':
        this.nagradi(s, T, e.nacin);
        break;
      case 'odustao':
        g.ui.toast({ icon: T.icon, title: `${T.name} odustaje`, text: 'Lopovima brzo dosadi. Put je opet slobodan.' });
        break;
      case 'utekao':
        if (s.nosi && s.plijen) {
          const k = s.skr;
          g.ui.toast({ icon: '🕳️', title: 'Ništa nije izgubljeno', text: `Tvoje stvari su u skrovištu: ${k.name}, ${Math.round(Math.hypot(k.x - g.pos.x, k.z - g.pos.z))} m ${strana(g.pos.x, g.pos.z, k.x, k.z)}. Odi po njih!`, kind: 'quest', ms: 9000 });
        }
        break;
      case 'pojeo': {
        const prije = this.n.prijatelj[s.tip] || 0;
        this.n.prijatelj[s.tip] = prije + 1;
        const ostalo = PRIJATELJ_OD - prije - 1;
        g.effects.burst(tocka, 0xff8fb1, 22, 3, { up: 3 });
        g.audio.success?.();
        this.xp(10, 4);
        this.gr.st.gotovo.uzina = true;
        g.ui.toast({ icon: '💛', title: ostalo > 0 ? `${T.name}: hvala na užini!` : `Novi prijatelj: ${T.name}!`, text: ostalo > 0 ? `Još ${ostalo === 1 ? 'jedna užina' : `${ostalo} užine`} i postat ćete prijatelji.` : 'Više ti ništa ne otima, a ponekad će ti donijeti dar.', kind: 'quest' });
        if (ostalo <= 0) g.unlock('dv_prijatelj');
        this.provjeri();
        break;
      }
      case 'dar': {
        const got = {};
        for (const [k, v] of Object.entries(T.dar)) {
          const n = dodaj(this.st, k, v * 2);
          if (n) got[k] = n;
        }
        g.progress.bones = (g.progress.bones || 0) + 5;
        g.updateHud?.(true);
        g.effects.burst(tocka, 0xffd84a, 24, 4, { up: 3 });
        g.audio.success?.();
        g.ui.toast({ icon: '🎁', title: `Dar od prijatelja: ${T.name}`, text: `${popisPlijena({ kosti: 5, res: got })}.` });
        this.gr.spremi();
        break;
      }
      case 'kraj':
        this.makniSusret();
        this.doSljedeceg = razmakSusreta(opasnostKraja(predjelAt(g.pos.x, g.pos.z)));
        if (!Number.isFinite(this.doSljedeceg)) this.doSljedeceg = 60;
        break;
      default:
    }
  }
  xp(pas, graditelj) {
    this.g.addXp?.(pas);
    this.gr.dodajXp(graditelj);
  }
  nagradi(s, T, nacin) {
    const g = this.g;
    this.n.obrana[s.tip] = (this.n.obrana[s.tip] || 0) + 1;
    const got = {};
    if (nacin !== 'bijeg') {
      for (const [k, v] of Object.entries(T.dar)) {
        const n = dodaj(this.st, k, v);
        if (n) got[k] = n;
      }
    }
    if (nacin !== 'bijeg') g.oprema?.nagradi('otimac');
    this.xp(nacin === 'bijeg' ? 4 : 10, nacin === 'bijeg' ? 1 : 4);
    g.effects.burst(new THREE.Vector3(s.x, this.tlo(s.x, s.z) + s.y + 0.6, s.z), 0x9be38f, 22, 4, { up: 2.5 });
    g.audio.success?.();
    g.ui.toast({ icon: '🛡️', title: nacin === 'bijeg' ? '{Pobjegao|Pobjegla} si!' : `Obranjeno! ${T.name} odlazi`, text: `${nacin === 'bijeg' ? `${T.name} ne može tako brzo.` : NACINI[nacin] || ''}${praznoJe({ res: got }) ? '' : ` Za tebe je ostalo: ${popisPlijena({ res: got })}.`}` });
    this.provjeri();
    this.gr.spremi();
  }
  provjeri() {
    const g = this.g;
    const f = (flag, ok) => ok && !g.progress.flags?.[flag] && g.setFlag(flag);
    const razliciti = OTIMACI_IDS.filter((id) => this.n.obrana[id]).length;
    f('dv_obrana1', razliciti >= 1);
    f('dv_obrana3', razliciti >= 3);
    f('dv_uzina', !!this.st.gotovo.uzina);
    if (razliciti >= 6) g.unlock('dv_svi_lopovi');
  }
  razbacaj(p, skr) {
    // tri vrećice oko psa; svaka nosi dio plijena
    const dijelovi = [{ kosti: 0, res: {} }, { kosti: 0, res: {} }, { kosti: 0, res: {} }];
    let i = 0;
    for (const [k, v] of Object.entries(p.res)) for (let j = 0; j < v; j++, i++) dijelovi[i % 3].res[k] = (dijelovi[i % 3].res[k] || 0) + 1;
    for (let j = 0; j < p.kosti; j++, i++) dijelovi[i % 3].kosti += 1;
    const slob = this.slobodno('');
    const a0 = Math.random() * 6.28;
    dijelovi.forEach((d, n) => {
      if (praznoJe(d)) return;
      let x = this.g.pos.x;
      let z = this.g.pos.z;
      for (let r = 5; r > 1; r -= 1) {
        const a = a0 + n * 2.09;
        if (!slob(this.g.pos.x + Math.sin(a) * r, this.g.pos.z + Math.cos(a) * r)) continue;
        x += Math.sin(a) * r;
        z += Math.cos(a) * r;
        break;
      }
      const mesh = modelVrecice();
      mesh.position.set(x, this.tlo(x, z), z);
      this.root.add(mesh);
      this.vrecice.push({ x, z, p: d, skr: skr.id, do: this.g.time + 60, od: this.g.time + 0.8, mesh });
    });
  }
  korakVrecica() {
    const g = this.g;
    for (const v of [...this.vrecice]) {
      v.mesh.position.y = this.tlo(v.x, v.z) + Math.abs(Math.sin(g.time * 3 + v.x)) * 0.12;
      const uzmi = g.time > v.od && Math.hypot(v.x - g.pos.x, v.z - g.pos.z) < 1.3;
      if (!uzmi && g.time < v.do) continue;
      v.mesh.removeFromParent();
      this.vrecice.splice(this.vrecice.indexOf(v), 1);
      if (!uzmi) continue; // ostaje u skrovištu
      const p = this.izSkrovista(v.skr, v.p);
      this.uTorbu(p);
      g.audio.pickup?.();
      if (!this.vrecice.length) g.ui.toast({ icon: '🎒', title: 'Sve vrećice su pokupljene', text: 'Stvari su opet u tvojoj torbi.' });
      this.gr.spremi();
    }
  }
  crtaj(s, dt) {
    const t = this.g.time;
    const m = s.mesh;
    m.position.set(s.x, this.tlo(s.x, s.z) + s.y, s.z);
    const da = Math.atan2(Math.sin(s.ry - m.rotation.y), Math.cos(s.ry - m.rotation.y));
    m.rotation.y += da * Math.min(1, dt * 10);
    m.userData.plijen.visible = !!s.nosi;
    m.userData.update?.(dt, t, { hoda: s.hoda, stanje: s.stanje, k: s.tip === 'blatko' ? napredakObrane(s) : 0, penje: s.penje, baca: !!s.grudva });
    if (s !== this.susret) return;
    this.meta.visible = (s.tip === 'svraka' && s.stanje === 'cilja') || !!s.grudva;
    if (this.meta.visible) {
      const c = s.grudva ? { x: s.grudva.cx, z: s.grudva.cz } : s.cilj;
      this.meta.position.set(c.x, this.tlo(c.x, c.z) + 0.12, c.z);
      this.meta.scale.setScalar(1 + Math.sin(t * 14) * 0.08);
    }
    this.crta.visible = s.tip === 'vepar' && s.stanje === 'cilja';
    if (this.crta.visible) {
      this.crta.position.set(s.x, this.tlo(s.x, s.z) + 0.18, s.z);
      // crta slijedi nagib do psa, da ne nestane u brijegu
      const kraj = this.tlo(s.x + Math.sin(s.ry) * 12, s.z + Math.cos(s.ry) * 12);
      this.crta.rotation.set(-Math.atan2(kraj - this.tlo(s.x, s.z), 12), s.ry, 0, 'YXZ');
    }
    this.grudva.visible = !!s.grudva;
    if (s.grudva) this.grudva.position.set(s.grudva.x, this.tlo(s.grudva.x, s.grudva.z) + s.grudva.y, s.grudva.z);
    this.oznaka.visible = !['odlazi', 'dar', 'jede'].includes(s.stanje);
    this.oznaka.position.set(s.x, m.position.y + (s.tip === 'vihor' ? 2.7 : 1.9) + Math.sin(t * 5) * 0.08, s.z);
  }

  // ------------------------------------------------------------ gosti na parceli
  ciljevi(tip) {
    const st = this.st;
    const gr = this.gr;
    const P = gr.mojPlot;
    if (P == null) return [];
    const out = [];
    const T = GOSTI[tip];
    for (const d of st.dijelovi) {
      const D = DIJELOVI[d.id];
      const key = `${d.c}:${d.l}`;
      if (T.cilj === 'spremiste') {
        if (!D.spremiste || D.zakljucano || D.skriveno || ukupno(st.spremista[key]) <= 0) continue;
        // krov ili pod iznad sanduka: ptice ga ne vide
        if (st.dijelovi.some((o) => o.c === d.c && ((DIJELOVI[o.id].krov && o.l >= d.l) || (o.id === 'pod' && o.l > d.l)))) continue;
      } else if (T.cilj === 'gredica') {
        if (!D.gredica || !d.e?.s) continue;
      } else if (d.id !== 'kokosinjac' || !(d.e?.n > 0)) continue;
      const s = gr.poljeSvijet(P, d.c);
      out.push({ x: s.x, z: s.z, y: s.y + d.l * KAT, key, d });
    }
    return out;
  }
  probajGoste() {
    const g = this.g;
    const P = this.gr.mojPlot;
    if (P == null || this.gosti.length || !this.spreman) return;
    // prvi urod u questu raste na miru; gosti dođu tek kad ga pas ubere
    const farma = g.progress.quests?.dv_farma;
    if (farma?.status === 'active' && farma.step === 1) return;
    const D = doba();
    if (D.faza !== 'dan' || this.raid.krug === D.noc || D.t * DAN.dan < vrijemeGostiju(D.noc) || D.t > 0.94) return;
    const p = PARCELE[P];
    if (Math.hypot(p.x - g.pos.x, p.z - g.pos.z) > 90) return;
    const tipovi = GOSTI_IDS.filter((t) => this.ciljevi(t).length);
    if (!tipovi.length) return;
    this.raid.krug = D.noc;
    this.pokreniGoste(tipovi, brojGostiju(this.st.dijelovi.length, this.gr.level));
  }
  pokreniGoste(tipovi, n) {
    const g = this.g;
    const p = PARCELE[this.gr.mojPlot];
    this.raid = { ...this.raid, bilo: 0, otjerano: 0, ukradeno: 0, kamo: null };
    const a0 = Math.random() * 6.28;
    const vrste = new Set();
    for (let i = 0; i < n; i++) {
      const tip = tipovi[Math.floor(Math.random() * tipovi.length)];
      const slob = this.slobodno(tip);
      let x;
      let z;
      for (let k = 0; k < 16; k++) {
        const a = a0 + (Math.random() - 0.5) * (1.2 + k * 0.35);
        x = p.x + Math.sin(a) * 34;
        z = p.z + Math.cos(a) * 34;
        if (GOSTI[tip].leti || slob(x, z)) break;
      }
      const s = noviGost(tip, x, z);
      s.id = `g${this.brojac++}`;
      s.mesh = modelNapadaca(tip);
      this.root.add(s.mesh);
      this.gosti.push(s);
      this.n.sreo[tip] = (this.n.sreo[tip] || 0) + 1;
      this.raid.bilo++;
      vrste.add(tip);
    }
    const [prvi] = vrste;
    g.audio.tone?.(330, 0.25, 'triangle', 0.14);
    g.audio.tone?.(330, 0.25, 'triangle', 0.14, 0.35);
    g.ui.toast({ icon: GOSTI[prvi].icon, title: 'Gosti idu prema tvojoj parceli!', text: [...vrste].map((t) => `${GOSTI[t].name} dolazi po ${GOSTI[t].po}. ${GOSTI[t].obrana}`).join(' '), kind: 'quest', ms: 9000 });
    this.gr.spremi();
  }
  korakGostiju(dt) {
    if (!this.gosti.length) return;
    const gr = this.gr;
    const g = this.g;
    const P = gr.parcele.get(gr.mojPlot);
    if (!P) {
      for (const s of this.gosti) s.mesh.removeFromParent();
      this.gosti = [];
      return;
    }
    const p = PARCELE[gr.mojPlot];
    const mir = g.dogadanja?.pomaze || g.zvijezde?.radim; // pas pomaže na događanju: gosti odlaze praznih šapa
    for (const s of [...this.gosti]) {
      if (mir && !s.nosi && s.stanje !== 'bjezi') Object.assign(s, { stanje: 'bjezi', ts: 0 });
      const T = GOSTI[s.tip];
      const ev = korakGosta(s, dt, {
        dom: p, svjetla: P.svjetla, odbija: P.odbija, slobodno: this.slobodno(s.tip),
        cilj: () => this.ciljevi(s.tip).map((c) => ({ ...c, u: Math.hypot(c.x - s.x, c.z - s.z) })).sort((a, b) => a.u - b.u)[0] || null,
      });
      for (const e of ev) {
        if (e.e === 'ukrao') this.gostKrade(s, T, e.cilj);
        else if (e.e === 'zasticeno') {
          this.raid.otjerano++;
          g.ui.toast({ icon: '🛡️', title: 'Tvoja obrana radi!', text: `${T.name} ne može do cilja i odlazi.` });
        } else if (e.e === 'utekao') {
          this.raid.ukradeno++;
          this.raid.kamo = s.skr;
        } else if (e.e === 'kraj') {
          s.mesh.removeFromParent();
          this.gosti.splice(this.gosti.indexOf(s), 1);
        }
      }
      this.crtaj(s, dt);
    }
    if (!this.gosti.length) this.krajGostiju();
  }
  /** Pas je prešao na drugo gradilište: gosti vrate što su uzeli i odu. */
  raspustiGoste() {
    for (const q of this.gosti) {
      if (q.plijen) q.vrati?.(q.skr ? this.izSkrovista(q.skr.id, q.plijen) : q.plijen);
      q.mesh.removeFromParent();
    }
    this.gosti = [];
  }
  gostKrade(s, T, c) {
    const st = this.st;
    const g = this.g;
    const d = st.dijelovi.find((x) => c && x === c.d);
    const p = { kosti: 0, res: {} };
    s.vrati = null;
    if (d && T.cilj === 'spremiste') {
      const box = st.spremista[c.key] || {};
      for (let n = T.nosi; n > 0; n--) {
        const ids = Object.keys(box);
        if (!ids.length) break;
        const id = ids[Math.floor(Math.random() * ids.length)];
        p.res[id] = (p.res[id] || 0) + 1;
        if (--box[id] <= 0) delete box[id];
      }
      s.vrati = (v) => {
        const b = st.dijelovi.includes(d) ? (st.spremista[c.key] = st.spremista[c.key] || {}) : st.res;
        for (const [k, n] of Object.entries(v.res)) b[k] = (b[k] || 0) + n;
      };
    } else if (d?.e?.s && T.cilj === 'gredica') {
      const e = d.e;
      const zrelo = this.gr.fazaUsjeva(d) === 3;
      const U = USJEVI[e.s];
      p.res[zrelo ? U.daje : e.s] = zrelo ? U.n[0] : 1;
      d.e = null;
      this.gr.promjena();
      s.vrati = (v) => {
        if (st.dijelovi.includes(d) && !d.e) {
          d.e = e;
          this.gr.promjena();
        } else this.uTorbu(v);
      };
    } else if (d?.e?.n > 0 && T.cilj === 'kokosinjac') {
      const n = Math.min(T.nosi, d.e.n);
      d.e.n -= n;
      p.res.jaje = n;
      s.vrati = (v) => {
        if (st.dijelovi.includes(d) && d.e) d.e.n += v.res.jaje || 0;
        else this.uTorbu(v);
      };
    }
    if (praznoJe(p)) {
      s.nosi = false;
      return;
    }
    s.plijen = p;
    s.skr = najblizeSkroviste(s.x, s.z);
    if (s.skr) this.uSkroviste(s.skr.id, p);
    g.audio.tone?.(200, 0.3, 'sawtooth', 0.07);
    g.ui.toast({ icon: T.icon, title: `${T.name} nosi plijen!`, text: `${popisPlijena(p)}. Zalaj (${keyText('[B]')}) prije nego pobjegne i sve se vraća na mjesto.` });
    this.gr.spremi();
  }
  krajGostiju() {
    const g = this.g;
    const R = this.raid;
    if (R.ukradeno) {
      const k = R.kamo;
      g.ui.toast({ icon: '🕳️', title: 'Gosti su otišli s plijenom', text: k ? `Tvoje stvari su u skrovištu: ${k.name}, ${Math.round(Math.hypot(k.x - g.pos.x, k.z - g.pos.z))} m ${strana(g.pos.x, g.pos.z, k.x, k.z)}. Odi po njih!` : '', kind: 'quest', ms: 9000 });
      return;
    }
    if (!R.bilo) return;
    g.progress.bones = (g.progress.bones || 0) + 12;
    this.xp(15, 6);
    g.updateHud?.(true);
    g.audio.success?.();
    g.ui.toast({ icon: '🏡', title: 'Dom je obranjen!', text: 'Gosti su otišli praznih šapa. Nagrada: 12 🦴.', kind: 'quest' });
    this.gr.spremi();
  }

  // ------------------------------------------------------------ lavež (moj ili prijateljev)
  onBark(x, z, radius, moj = true) {
    const g = this.g;
    const snaga = moj && (g.moci?.barkMul || 1) > 1 ? 3 : 1;
    const s = this.susret;
    if (s && Math.hypot(s.x - x, s.z - z) <= radius) {
      const T = OTIMACI[s.tip];
      const r = lavezNa(s, moj ? { x: g.pos.x, z: g.pos.z, ry: g.ry } : null, snaga);
      if (r === 'vratio') {
        this.vratiPlijen(s);
        this.nagradi(s, T, 'lavez');
      } else if (r === 'obranjen') this.nagradi(s, T, 'lavez');
      else if (r === 'okreni' || (r === 'nista' && !['odlazi', 'jede', 'dar'].includes(s.stanje))) {
        if (g.time - this.timers.savjet > 6) {
          this.timers.savjet = g.time;
          g.ui.toast({ icon: T.icon, title: r === 'okreni' ? 'Okreni se prema njemu!' : 'Lavež ga ne plaši', text: keyText(T.obrana) });
        }
      }
    }
    for (const q of [...this.gosti]) {
      if (Math.hypot(q.x - x, q.z - z) > radius) continue;
      const r = lavezNaGosta(q, snaga);
      if (r === 'nista' || r === 'ustuknuo') continue;
      const T = GOSTI[q.tip];
      if (r === 'vratio' && q.plijen) {
        const p = q.skr ? this.izSkrovista(q.skr.id, q.plijen) : q.plijen;
        q.vrati?.(p);
        q.plijen = null;
        g.ui.toast({ icon: '🐾', title: '{Vratio|Vratila} si plijen!', text: `Opet na svom mjestu: ${popisPlijena(p)}.` });
      }
      this.raid.otjerano++;
      this.n.obrana[q.tip] = (this.n.obrana[q.tip] || 0) + 1;
      g.effects.burst(new THREE.Vector3(q.x, this.tlo(q.x, q.z) + q.y + 0.5, q.z), 0x9be38f, 18, 4, { up: 2 });
      if (moj) this.xp(4, 3);
      if (r === 'obranjen') g.ui.toast({ icon: T.icon, title: `${T.name} bježi!`, text: 'Dobar lavež čuva dom.' });
      this.gr.spremi();
    }
  }
  vratiPlijen(s) {
    if (!s.plijen) return;
    const p = this.izSkrovista(s.skr.id, s.plijen);
    this.uTorbu(p);
    s.plijen = null;
    this.g.ui.toast({ icon: '🐾', title: '{Vratio|Vratila} si plijen!', text: `Opet u tvojoj torbi: ${popisPlijena(p)}.` });
  }

  // ------------------------------------------------------------ radnje na E
  interactions() {
    const g = this.g;
    const out = [];
    const s = this.susret;
    if (s && !['odlazi', 'jede', 'dar', 'bjezi', 'juris'].includes(s.stanje) && Math.hypot(s.x - g.pos.x, s.z - g.pos.z) < UZINA_M) {
      const T = OTIMACI[s.tip];
      const hrana = T.voli.find((k) => (this.st.res[k] || 0) > 0);
      if (hrana) {
        out.push({
          d: 0.02, prompt: `podijeli · ${RESURSI[hrana].icon} ${RESURSI[hrana].name}`,
          run: () => {
            if (!ponudiUzinu(s)) return;
            this.st.res[hrana] -= 1;
            if (this.st.res[hrana] <= 0) delete this.st.res[hrana];
            g.audio.pickup?.();
            this.gr.spremi();
          },
        });
      }
    }
    for (const k of skrovistaOko(g.pos.x, g.pos.z, 5)) {
      const d = Math.hypot(k.x - g.pos.x, k.z - g.pos.z);
      if (d < 4 && this.n.skrov[k.id]) out.push({ d: Math.min(d, 0.4), prompt: `uzmi svoje stvari · ${k.name}`, run: () => this.isprazni(k) });
    }
    return out;
  }
  trackerItem() {
    if (this.susret && !['odlazi', 'jede', 'dar'].includes(this.susret.stanje)) return null; // piše na vrhu ekrana
    const m = this.mojePlijeniste();
    if (!m) return null;
    const { x, z } = this.g.pos;
    return { title: `🕳️ Tvoje stvari: ${m.s.name}`, step: `${popisPlijena(this.n.skrov[m.s.id])} · ${Math.round(m.d)} m ${strana(x, z, m.s.x, m.s.z)}`, progress: Math.max(0.05, 1 - m.d / 200) };
  }
  tockeNaKarti() {
    const out = [];
    for (const id of Object.keys(this.n.skrov)) {
      const s = skrovisteId(id);
      if (s) out.push({ x: s.x, z: s.z, kind: 'lost' });
    }
    return out;
  }

  // ------------------------------------------------------------ traka na vrhu ekrana
  osvjeziChip() {
    const s = this.susret;
    const g = this.g;
    let html = '';
    let kut = null;
    if (s && !['odlazi', 'jede', 'dar'].includes(s.stanje)) {
      const T = OTIMACI[s.tip];
      const tekst = s.stanje === 'bjezi' ? 'Bježi s tvojim stvarima! Potrči za njim i zalaj ([B]).' : s.stanje === 'vrti' ? 'Zavrtjelo mu se! Obranjeno.' : T.obrana;
      const k = s.stanje === 'bjezi' ? 0 : napredakObrane(s);
      const touch = document.body.classList.contains('touchMode');
      const zavij = s.tip === 'cikavac' ? (touch ? '<button type="button" data-zavij="1">🌙 Zavij</button>' : ' <b>[9]</b>') : '';
      html = `<i class="nSm">➤</i><span class="nIk">${T.icon}</span><span class="nTx"><b>${ESC(T.name)}</b><small>${ESC(keyText(tekst))}${zavij}</small><em><u style="width:${Math.round(k * 10) * 10}%"></u></em></span>`;
      kut = Math.atan2(s.x - g.pos.x, s.z - g.pos.z);
    } else if (this.gosti.length) {
      const q = this.gosti.reduce((a, b) => (Math.hypot(a.x - g.pos.x, a.z - g.pos.z) <= Math.hypot(b.x - g.pos.x, b.z - g.pos.z) ? a : b));
      const T = GOSTI[q.tip];
      html = `<i class="nSm">➤</i><span class="nIk">${T.icon}</span><span class="nTx"><b>${ESC(T.name)}${this.gosti.length > 1 ? ` (+${this.gosti.length - 1})` : ''}</b><small>${ESC(q.nosi ? keyText('Nosi plijen! Zalaj ([B]) prije nego pobjegne.') : T.obrana)}</small></span>`;
      kut = Math.atan2(q.x - g.pos.x, q.z - g.pos.z);
    }
    if (html !== this.chipHtml) {
      this.chipHtml = html;
      this.chip.innerHTML = html;
      this.chip.classList.toggle('hidden', !html);
      document.body.classList.toggle('napad', !!html);
      this.sm = this.chip.querySelector('.nSm');
    }
    if (kut != null && this.sm) {
      // strelica pokazuje gdje je napadač gledano iz kamere (gore = naprijed)
      const naprijed = Math.atan2(-Math.sin(g.yaw), -Math.cos(g.yaw));
      this.sm.style.transform = `rotate(${(-90 - ((kut - naprijed) * 180) / Math.PI).toFixed(0)}deg)`;
    }
  }

  // ------------------------------------------------------------ petlja (zove je gradnja.js u Divljini)
  update(dt) {
    const g = this.g;
    if (!this.w) return;
    const pas = this.pasCtx(dt);
    this.timers.skr -= dt;
    if (this.timers.skr <= 0) {
      this.timers.skr = 1;
      this.osvjeziSkrovista();
      this.probajGoste();
    }
    for (const m of this.skrMesh.values()) if (m.userData.blago.visible) m.userData.sjaj.scale.setScalar(1 + Math.sin(g.time * 4) * 0.12);
    // dok je otvoren prozor ili razgovor, svi čekaju
    if (!g.ui.modalOpen && !g.ui.dialogueOpen && !g.traveling) {
      this.korak(dt, pas);
      this.korakGostiju(dt);
      this.korakVrecica();
      if (!this.susret && !this.vrecice.length && !this.gosti.length && !this.gr.build && !this.gr.noc.aktivna && !g.dogadanja?.pomaze && !g.zvijezde?.radim && this.spreman && !this.jeSigurno(pas.x, pas.z)) {
        const op = opasnostKraja(predjelAt(pas.x, pas.z));
        const quest = g.progress.quests?.dv_lopovi;
        const trazi = quest?.status === 'active' && quest.step < 3; // tko traži lopove, ne čeka ih minutama
        if (trazi) this.doSljedeceg = Math.min(this.doSljedeceg, 14);
        if (op > 0) this.doSljedeceg -= dt;
        if (this.doSljedeceg <= 0 && op > 0 && !this.gr.grebe && !g.swimming && g.grounded) {
          const tip = odaberiOtimaca(predjelAt(pas.x, pas.z), this.zadnji, Math.random, trazi && quest.step < 2 ? (t) => !this.n.obrana[t] : null);
          if (!tip || !this.pokreni(tip)) this.doSljedeceg = 8;
        }
      }
    }
    this.timers.chip -= dt;
    if (this.timers.chip <= 0) {
      this.timers.chip = 0.1;
      this.osvjeziChip();
    }
  }

  // ------------------------------------------------------------ mreža (dodatak poruci 'sjene')
  mreza() {
    const r = (v) => Math.round(v * 10) / 10;
    return [...(this.susret ? [this.susret] : []), ...this.gosti].map((s) => [s.id, r(s.x), r(s.z), s.nosi ? 1 : 0, s.tip, r(s.y)]);
  }

  // ------------------------------------------------------------ knjižica Lopovi (kartica u prozoru 🎒)
  html() {
    const krajevi = (id) => PREDJELI.filter((p) => PO_PREDJELU[p.id]?.includes(id)).map((p) => p.name).join(', ');
    const hrana = (T) => T.voli.map((k) => `${RESURSI[k].icon} ${RESURSI[k].name}`).join(' ili ');
    let out = `<p class="dvNote">Nitko ovdje ne ozljeđuje psa. Lopovi uzmu malo kostiju ili stvari, a sve čeka u njihovom skrovištu. Podijeli tri užine s istim lopovom i postat će prijatelj koji nosi darove.</p>`;
    const m = this.mojePlijeniste();
    if (m) out += `<p class="dvNote">🕳️ <b>Tvoje stvari čekaju:</b> ${ESC(m.s.name)}, ${Math.round(m.d)} m ${strana(this.g.pos.x, this.g.pos.z, m.s.x, m.s.z)} (${ESC(popisPlijena(this.n.skrov[m.s.id]))}).</p>`;
    out += '<h3>🌲 Otimači u divljini</h3><div class="dvGrid">';
    for (const id of OTIMACI_IDS) {
      const T = OTIMACI[id];
      const gdje = krajevi(id);
      if (!gdje) continue;
      if (!this.n.sreo[id]) {
        out += `<div class="dvCard lock"><b>❔ ???</b><small>${this.g.ui.rod('Još ga nisi {sreo|srela}.')} Živi ovdje: ${ESC(gdje)}.</small></div>`;
        continue;
      }
      const pr = Math.min(PRIJATELJ_OD, this.n.prijatelj[id] || 0);
      out += `<div class="dvCard"><b>${T.icon} ${ESC(T.name)}</b><small>${ESC(T.opis)}</small><em>🛡️ ${ESC(keyText(T.obrana))}</em>
        <div class="dvSt">${ESC(gdje)} · obranjeno ${this.n.obrana[id] || 0}×</div>
        ${T.voli.length ? `<div class="dvSt">${pr >= PRIJATELJ_OD ? '💛 prijatelj' : `${'💛'.repeat(pr)}${'🤍'.repeat(PRIJATELJ_OD - pr)} voli ${hrana(T)}`}</div>` : ''}</div>`;
    }
    out += '</div><h3>🏡 Gosti na parceli</h3><div class="dvGrid">';
    for (const id of GOSTI_IDS) {
      const T = GOSTI[id];
      out += `<div class="dvCard"><b>${T.icon} ${ESC(T.name)}</b><small>Danju dolazi po ${ESC(T.po)}.</small><em>🛡️ ${ESC(keyText(T.obrana))}</em><div class="dvSt">otjerano ${this.n.obrana[id] || 0}×</div></div>`;
    }
    out += '<div class="dvCard"><b>👻 Sjene</b><small>Noću dolaze po zalihe iz sanduka.</small><em>🛡️ Zalaj na njih, postavi baklje i zvono, a vrijedno spremi u željeznu škrinju ili jazbinu.</em></div></div>';
    return out;
  }
}
