// Sportski svijet u igri (`game.sportovi`): odabir sporta, ekipe i botovi, početak, kraj i nagrada.
// Zajedničko za sve sportove; sama igra je u klasi koju daje sport-igre.js.
//
// Klasa sporta dobije `u` (Utakmica, niže) i smije imati (sve osim update je neobavezno):
//   kreni()                    odbrojavanje je gotovo
//   update(dt)                 svaka slika; u.faza je 'start' (odbrojavanje), 'igra' ili 'kraj'
//   primi(od, d)               poruka koju je drugi igrač poslao s u.posalji(d)
//   otisao(id)                 igrač je izašao (voditelj mu može dati bota: u.uBota(id))
//   postaoVoditelj()           stari voditelj je otišao, od sada ja računam botove, loptu i kraj
//   gumbi()                    [{ id, icon, name, drzi, ugasen }] najviše četiri; tipke su u igra-tipke.js, n je redni broj kad nije redom
//                              skok: true je podsjetnik što radi [Skok]; naSkok: true je potez koji radi i [Skok].
//                              Na dodir ih nema na traci: to ime i sliku dobije veliki gumb za skok (uloge-gumba.js)
//   radnja(id, dolje)          gumb je pritisnut (true) ili pušten (false)
//   tipka(code)                druge tipke; vrati true ako ih sport uzima (igra ih tada ne vidi)
//   skokNajvise                najveća brzina odraza u ovom sportu (da jak skok ne pokvari igru)
//   skok()                     [Skok]; vrati true ako ga sport troši (pas tada ne skoči)
//   hud()                      { b: 'velik tekst', m: 'mali tekst', k: 0–1, mjera } ili null
//                              mjera: { k: 0–1, od, do } velika mjera iznad gumba, od–do je zeleno polje;
//                              kad je k u njemu, na mjeri piše SAD! (sad: false ako zeleno treba držati, a ne pogoditi)
//   brzina(trci)               množitelj brzine trčanja (bez njega: u.brzinaMul(), dakle stat brzina)
//   kretanje(dt, smjer, stats) { vx, vz } kad sport sam određuje brzinu (klizanje, zalet…), inače null
//   vozi / vodi(dt, ix, iz)    vozi = true: sport sam postavlja g.pos i g.ry u vodi() (auto, čamac…)
//   poza                       'sit' ili ime pokreta
//   kamera(cam, dt)            sport sam postavlja kameru (vožnja); vrati true
//   kret                       kako se pas miče dok ga vodi sport: { moving, running, speed, swimming, airborne, anim }
//   ploca                      true: sport ima svoju ploču s gumbima, pa se skloni i ostatak ekrana
//   bezKrugova                 true: bez krugova u boji ekipe pod psima
//   cilj()                     { x, z, label } za strelicu
//   ishod(rez)                 što je rez iz u.zavrsi(rez) meni donio: { pobjeda | mjesto, od | zvjezdice, rezultat, opis }
//   ponovi(kome)               netko se vratio nakon pukle veze: pošalji opet ono što se šalje samo jednom
//   ugasi()                    makni sve što si dodao
import * as THREE from 'three';
import { SPORT, SPORTOVI, PLOCA, sportoviOvdje } from './sport-popis.js';
import { SPORT_IGRE } from './sport-igre.js';
import { SportHost } from './sport-host.js';
import {
  sportStatsi, SPORT_STATSI, SPORT_STATSI_IDS, NACINI, naciniZa, TEZINE, cistiPostavke, mjestaZaIgrace, zapreka, ocjenaPsa, statsiBota, rng, uz, zvjezdice, nagradaSporta, duljinaStaze,
} from './sport-logika.js';
import { predloziTezinu, zapisiTezinu } from './sport-lakse.js';
import { varijanteZa, varijanta, kljucRekorda, jedinicaSporta, sportDana, jeSportDana, iznenadi, znackeZa, noveZnacke } from './sport-varijante.js';
import { danas } from './zabava-logika.js';
import { ATTRS } from './content.js';
import { PROSTOR } from './divljina-krajevi.js';
import { udioZaDanas, rastSRazinom, napomenaUdjela } from './nagrade.js';
import { createDog } from './models.js';
import { pasPomocnik, POMOCNICI } from './pomocnici.js';
import { keyText } from './ui.js';
import { uputeHtml, nacinIgre, PAD_BROJEVI } from './upute.js';
import { brojPoteza, znakPoteza, znakSkoka } from './igra-tipke.js';
import { garazaHtml, garazaRedak } from './garaza.js';
import { ZAREZ } from './jezik.js';
import { mojaVozila, mojeVozilo, nadjiVozilo } from './vozila-podaci.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const EKIPE = [{ name: 'Plavi', icon: '🔵', boja: 0x3f8cff }, { name: 'Crveni', icon: '🔴', boja: 0xff5648 }];
const zv = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const kut = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** Jedna igra koja traje. Klasa sporta sve što treba od zajedničkog sustava uzima odavde. */
export class Utakmica {
  constructor(sportovi, m) {
    this.s = sportovi;
    this.g = sportovi.g;
    this.id = m.id;
    this.br = m.br;
    this.def = SPORT[m.sport];
    this.p = m.p; // { nacin, po, popuni, tezina, staza }
    this.prostor = PROSTOR[this.def.prostor] || null;
    this.sjeme = m.sjeme; // isto kod svih igrača
    // imena botova su s domaćina, dakle hrvatska: svatko ih čita na svom jeziku
    this.sastav = m.sastav.map((i) => (i.bot && POMOCNICI[i.dogId] ? { ...i, ime: i.ime.replace(/^\S+/, POMOCNICI[i.dogId].ime) } : i)); // [{ id, ime, dogId, ekipa, s: statsi 0–1, bot, vozilo }]
    // server sa starijom verzijom ne prenosi vozila: svoje ipak znam
    if (this.def.vozila && this.ja) this.ja.vozilo ||= sportovi.vozilo(this.def).id;
    this.voditeljId = m.voditelj;
    this.faza = 'start';
    this.t = -m.za / 1000; // sekunde od početka (negativno dok se odbrojava)
    this.vise = m.sastav.some((i) => !i.bot && i.id !== this.jaId);
    this.nula = performance.now() + m.za; // trenutak početka po satu
    this.psi = new Map(); // mreže botova
    this.krugovi = new Map();
  }
  get jaId() {
    return this.g.selfId;
  }
  /** Moj zapis u sastavu. */
  get ja() {
    return this.sastav.find((i) => i.id === this.jaId);
  }
  /** Računam li ja botove, loptu, vrijeme i kraj? U svakoj igri točno jedan igrač. */
  get voditelj() {
    return this.voditeljId === this.jaId;
  }
  natjecatelj(id) {
    return this.sastav.find((i) => i.id === id);
  }
  /** Moj pas na zadano mjesto, a kamera iza njega. */
  postavi(x, z, ry = 0) {
    const g = this.g;
    g.pos.set(x, g.world.groundHeight(x, z), z);
    g.vel.set(0, 0, 0);
    g.vy = 0;
    g.vault = null;
    g.ry = ry;
    g.yaw = ry + Math.PI;
  }
  /** Nakon igre psi stoje jedan pokraj drugoga ispred prijave, a ne svi na istom mjestu. */
  naPrijavu(naprijed = 1.5, ry = Math.PI) {
    const P = this.def.prijava;
    this.postavi(P.x + this.uRedu, P.z + naprijed, ry);
  }
  /** Koliko sa strane stoji moj pas nakon igre: 0, 1,4, −1,4, 2,8… */
  get uRedu() {
    const i = Math.max(0, this.sastav.indexOf(this.ja));
    return i ? (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.4 : 0;
  }
  /** Brzina trčanja u svim sportovima ovisi samo o statu brzina (oprema je već u njemu). */
  brzinaMul() {
    return uz(this.ja?.s.brzina) / (this.g.getStats().speed || 1);
  }
  /** Poruka svima u igri (ili jednom). Najviše 1800 znakova i oko 12 puta u sekundi. */
  posalji(d, kome = '') {
    if (this.sastav.some((i) => !i.bot && i.id !== this.jaId)) this.s.salji({ a: 'd', d, ...(kome ? { kome } : {}) });
  }
  /** Samo voditelj: igra je gotova (smije se zvati u svakom kadru). rez dobiju svi, a sport ga pretvori u ishod(rez). */
  zavrsi(rez) {
    if (!this.voditelj || this.faza === 'kraj') return;
    // poruka se može izgubiti (pukla veza): ponavlja se dok server ne potvrdi kraj
    if (performance.now() - (this.poslanoAt ?? -1e9) < 1500) return;
    this.poslanoAt = performance.now();
    this.s.salji({ a: 'kraj', rez });
  }
  /** Gdje je natjecatelj: { x, y, z, ry, vx, vz } ili null (drugi igrač kojeg još ne vidim). */
  gdje(id) {
    if (id === this.jaId) return { x: this.g.pos.x, y: this.g.pos.y, z: this.g.pos.z, ry: this.g.ry, vx: this.g.vel.x, vz: this.g.vel.z };
    const b = this.psi.get(id);
    if (b) return { x: b.x, y: b.y, z: b.z, ry: b.ry, vx: b.vx, vz: b.vz };
    const r = this.g.remotes.get(id);
    if (!r || r.region !== this.g.region) return null;
    const P = r.mesh.position;
    const q = (r.sportV ||= { x: P.x, z: P.z, vx: 0, vz: 0 });
    return { x: P.x, y: P.y, z: P.z, ry: r.ry, vx: q.vx, vz: q.vz };
  }
  /** Postavi bota (računa ga voditelj, ostali iz poruke). glatko = false ga premjesti odmah. */
  bot(id, x, z, ry, { trci = false, y = null, poza = null, glatko = true, glatkoY = false } = {}) {
    let b = this.psi.get(id);
    if (!b) {
      const n = this.natjecatelj(id);
      if (!n) return;
      const def = pasPomocnik(POMOCNICI[n.dogId] ? n.dogId : 'grom');
      const mesh = createDog({ ...def, name: n.ime }, { name: n.ime, accent: def.accent });
      this.g.scene.add(mesh);
      b = { mesh, x, z, y: 0, ry, vx: 0, vz: 0, cx: x, cz: z, cry: ry };
      this.psi.set(id, b);
      glatko = false;
    }
    Object.assign(b, { cx: x, cz: z, cy: y, cry: ry, trci, poza, glatkoY });
    if (!glatko) Object.assign(b, { x, z, ry, vx: 0, vz: 0, y: y ?? b.y });
  }
  /** Igrač koji je otišao postane bot na istom mjestu. */
  uBota(id) {
    const n = this.natjecatelj(id);
    if (!n || n.bot) return;
    const svi = Object.keys(POMOCNICI);
    const kopija = svi.find((k) => !this.sastav.some((i) => i.bot && i.dogId === k)) || svi[this.sastav.indexOf(n) % svi.length]; // ime koje se još ne igra
    Object.assign(n, { bot: true, dogId: kopija, ime: POMOCNICI[kopija].ime, s: statsiBota(this.p.tezina, rng(this.sjeme + this.sastav.indexOf(n))) });
  }
  crtaj(dt) {
    const g = this.g;
    for (const r of g.remotes.values()) {
      const P = r.mesh.position;
      const q = (r.sportV ||= { x: P.x, z: P.z, vx: 0, vz: 0 });
      if (dt > 0) {
        const k = 1 - Math.exp(-dt * 8);
        q.vx += ((P.x - q.x) / dt - q.vx) * k;
        q.vz += ((P.z - q.z) / dt - q.vz) * k;
      }
      q.x = P.x;
      q.z = P.z;
    }
    const k = 1 - Math.exp(-dt * 12);
    for (const b of this.psi.values()) {
      const px = b.x;
      const pz = b.z;
      b.x += (b.cx - b.x) * k;
      b.z += (b.cz - b.z) * k;
      b.ry = kut(b.ry, b.cry, k);
      if (b.glatkoY && b.cy != null) b.y += (b.cy - b.y) * k; // na rampi visina mora pratiti isti zaostatak kao mjesto
      else b.y = b.cy ?? g.world.groundHeight(b.x, b.z);
      if (dt > 0) {
        b.vx = (b.x - px) / dt;
        b.vz = (b.z - pz) / dt;
      }
      const v = Math.hypot(b.vx, b.vz);
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.y = b.ry;
      if (b.glatkoY) g.daska?.osloni(b.mesh, b.poza, dt);
      b.mesh.userData.update?.(dt, { moving: v > 0.4 && !b.poza, running: v > 4.6, speed: v, pose: b.poza, airborne: !b.poza && b.cy != null && b.cy > g.world.groundHeight(b.x, b.z) + 0.15 });
    }
    if (this.def.ekipe === 2 && !this.igra.bezKrugova) this.crtajKrugove();
  }
  // krug u boji ekipe pod svakim psom
  crtajKrugove() {
    for (const n of this.sastav) {
      let m = this.krugovi.get(n.id);
      if (!m) {
        m = new THREE.Mesh(KRUG, KRUG_MAT[n.ekipa] || KRUG_MAT[0]);
        m.rotation.x = -Math.PI / 2;
        m.renderOrder = 2;
        this.krugovi.set(n.id, m);
        this.g.scene.add(m);
      }
      const P = this.gdje(n.id);
      m.visible = !!P;
      if (P) m.position.set(P.x, this.g.world.groundHeight(P.x, P.z) + 0.06, P.z);
      m.scale.setScalar(n.id === this.jaId ? 1.25 : 1);
    }
  }
  ugasi() {
    this.igra?.ugasi?.();
    for (const b of this.psi.values()) {
      this.g.scene.remove(b.mesh);
      b.mesh.traverse((o) => o.isSprite && o.material.map?.dispose());
    }
    for (const m of this.krugovi.values()) this.g.scene.remove(m);
    this.psi.clear();
    this.krugovi.clear();
  }
}
const KRUG = new THREE.RingGeometry(0.62, 0.8, 24);
const KRUG_MAT = EKIPE.map((e) => new THREE.MeshBasicMaterial({ color: e.boja, transparent: true, opacity: 0.85, depthWrite: false }));

const SMIJE_U_SPORTU = /^(Key[WASDBUOV]|Arrow\w+|Space|Shift\w+|Enter|Escape)$/;
const OPIS_TEZINE = [
  'Za prvu igru: zelena polja su šira, a botovi griješe i pričekaju te kad pobjegnu.',
  'Botovi igraju pristojno, a igra ti još malo pomaže.',
  'Bez pomoći, a botovi igraju punom snagom.',
];
const CEKAM_SERVER = 2500; // ms: toliko server ima da odgovori na „Igraj”
const SPORA_VEZA = 7500; // ms: toliko se još čeka kad server zna za sport, a veza samo kasni

export class Sportovi {
  constructor(game) {
    this.g = game;
    this.sobe = []; // popis soba u ovom kraju
    this.run = null; // Utakmica koja traje
    this.odabran = null; // sport na otvorenom prozoru
    this.zeljene = {}; // zadnje postavke po sportu
    this.pitaoAt = -1e9;
    this.lokal = null; // soba na ovom uređaju, kad server ne zna za sport (stara verzija) ili se ne javlja
    this.cekam = null; // { sport, p, zajedno, rok }: poslano „otvori”, a server još nije odgovorio
    this.bezServera = new Set(); // sportovi na koje ovaj server nije odgovorio
    this.zna = false; // je li se server ikad javio o sportu
    this.modal = document.getElementById('sportModal');
    this.hud = document.createElement('div');
    this.hud.id = 'sportHud';
    this.hud.className = 'hidden';
    this.traka = document.createElement('div');
    this.traka.id = 'sportTraka';
    this.traka.className = 'hidden';
    this.mjera = document.createElement('div');
    this.mjera.id = 'sportMjera';
    this.mjera.className = 'hidden';
    this.mjera.innerHTML = '<u></u><s></s><b>SAD!</b>';
    (document.getElementById('hud') || document.body).append(this.hud, this.traka, this.mjera);
    // neki sportovi pokažu nešto i onima koji samo gledaju
    this.gledatelji = Object.values(SPORT_IGRE).flatMap((s) => (s.gledatelji ? [new s.gledatelji(game)] : []));
    this.hudTxt = '';
    this.trakaTxt = '';
    this.mjeraTxt = '';
    const primi = (m) => !this.lokal && this.primi(m);
    game.net?.on?.('sport', primi);
    game.netHandlers?.push(['sport', primi]);
    this.klik = (e) => this.naKlik(e);
    this.modal?.addEventListener('click', this.klik);
    this.dolje = (e) => {
      const b = e.target.closest('[data-radnja]');
      if (!b) return;
      e.preventDefault();
      this.prsti.set(e.pointerId, b.dataset.radnja);
      this.pritisni(b.dataset.radnja, true);
      b.setPointerCapture?.(e.pointerId);
    };
    // traka se usred pritiska zna ponovno nacrtati, pa se pušta ono što je taj prst pritisnuo, ma gdje se digao
    this.prsti = new Map();
    this.gore = (e) => {
      const id = this.prsti.get(e.pointerId);
      if (id == null) return;
      this.prsti.delete(e.pointerId);
      this.pritisni(id, false);
    };
    this.traka.addEventListener('pointerdown', this.dolje);
    window.addEventListener('pointerup', this.gore);
    window.addEventListener('pointercancel', this.gore);
  }

  // ------------------------------------------------------------ stanje
  get sve() {
    const p = this.g.progress;
    if (!p.sport || typeof p.sport !== 'object') p.sport = {};
    return p.sport;
  }
  /** Moj zapis u sportu: igrano, pobjeda, najviše zvjezdica, rekord (po stazi). */
  stanje(id) {
    const s = this.sve;
    if (!s[id] || typeof s[id] !== 'object') s[id] = { i: 0, w: 0, m: 0, best: {} };
    s[id].best ||= {};
    return s[id];
  }
  /** Statsi mog psa u sportu (0–1), s opremom i poslasticama. */
  statsi() {
    const g = this.g;
    return sportStatsi(Object.fromEntries(ATTRS.map((a) => [a.id, g.attrTotal(a.id)])), g.getStats());
  }
  /** Vozilo koje sam odabrao za ovaj sport. */
  vozilo(def) {
    return mojeVozilo(this.g.progress, def.vozila);
  }
  odaberiVozilo(def, id) {
    mojaVozila(this.g.progress)[def.vozila] = nadjiVozilo(def.vozila, id).id;
    this.g.saveSoon();
    if (this.soba) this.salji({ a: 'vozilo', vozilo: id });
  }
  /** Statsi i vozilo s kojima ulazim u igru. */
  prijava(def) {
    return { s: this.statsi(), ...(def.vozila ? { vozilo: this.vozilo(def).id } : {}) };
  }
  get soba() {
    return this.sobe.find((s) => s.igraci.some((i) => i.id === this.g.selfId)) || null;
  }
  salji(m) {
    if (this.lokal) return this.lokal.host.receive(this.lokal.klijent, { t: 'sport', ...m });
    this.g.net?.send?.({ t: 'sport', ...m });
  }
  /** Otvori sobu; bez zajedno igra odmah počinje. Server sa starijom verzijom igre na ovo ne odgovori ništa. */
  otvoriSobu(def, zajedno) {
    this.cekam = { sport: def.id, p: this.postavke(def), zajedno, rok: performance.now() + CEKAM_SERVER, cuo: this.bezServera.has(def.id) };
    if (this.cekam.cuo) return this.nemaOdgovora();
    this.salji({ a: 'otvori', sport: def.id, p: this.cekam.p, ...this.prijava(def) });
    if (!zajedno) this.salji({ a: 'kreni' });
    this.salji({ a: 'stanje' }); // na ovo odgovori i server koji ne zna baš taj sport: tako se razlikuje od spore veze
  }
  nemaOdgovora() {
    const { sport, p, zajedno, cuo, dulje } = this.cekam;
    const spora = !cuo && this.zna;
    if (spora && zajedno && !dulje) {
      this.cekam.dulje = true;
      this.cekam.rok += SPORA_VEZA;
      return;
    }
    this.cekam = null;
    if (!spora) this.bezServera.add(sport);
    this.salji({ a: 'izadi' }); // ako odgovor samo kasni, server neka zatvori tu sobu
    if (zajedno) {
      this.osvjeziProzor();
      if (spora) return this.toast('📶', 'Veza je spora', 'Server još nije odgovorio. Pokušaj ponovno za koji trenutak.');
      return this.toast('🕰️', 'Ovdje još ne može zajedno', 'Ovaj server ima stariju verziju igre. Osvježit će se kad svi nakratko izađu. Protiv botova možeš igrati odmah.', { ms: 10000 });
    }
    // protiv botova server ne treba: istu sobu vodi ovaj uređaj
    const g = this.g;
    const ja = { id: g.selfId, name: g.playerName, dogId: g.dogId, region: g.region };
    const klijent = { player: ja };
    const host = new SportHost({ clients: [klijent], players: new Map([[ja.id, ja]]), send: (c, m) => c && this.primi(m) });
    this.lokal = { host, klijent };
    this.salji({ a: 'otvori', sport, p, ...this.prijava(SPORT[sport]) });
    this.salji({ a: 'kreni' });
  }
  toast(icon, title, text, extra = {}) {
    this.g.ui.toast({ icon, title, text: keyText(text), ...extra });
  }

  // ------------------------------------------------------------ poruke servera
  primi(m) {
    const u = this.run;
    if (m.a === 'sobe') {
      const nove = Array.isArray(m.l) ? m.l.filter((s) => SPORT[s.sport]) : [];
      for (const s of nove) {
        const prije = this.sobe.find((x) => x.id === s.id);
        const domacin = s.igraci.find((i) => i.id === s.domacin);
        if (!prije && !this.prvi && s.faza === 'ceka' && s.domacin !== this.g.selfId && !u && s.igraci.length < s.max) {
          const D = SPORT[s.sport];
          this.toast(D.icon, `${domacin?.ime || 'Igrač'} otvara: ${D.name}`, 'Otvori ploču sportova na Trgu sporta i pridruži se.', { usput: true, tema: 'sport' });
        }
      }
      this.prvi = false;
      this.sobe = nove;
      if (!this.lokal) {
        this.zna = true;
        if (this.cekam) this.cekam.cuo = true;
      }
      this.uskladi();
      if (this.soba) this.cekam = null;
      else if (this.lokal && !nove.length) {
        this.lokal = null; // izašao iz sobe na uređaju: opet vrijedi server
        this.pitaoAt = -1e9;
      }
      this.osvjeziProzor();
    } else if (m.a === 'ne') {
      this.cekam = null;
      this.osvjeziProzor();
      this.toast('🏅', 'Ne može sada', m.razlog);
    }
    else if (m.a === 'pocni') this.pocni(m);
    else if (m.a === 'van') {
      if (u?.id === m.id) this.ispao();
    } else if (!u) return;
    else if (m.a === 'd') {
      if (m.d?.ponovi) u.igra.ponovi?.(m.od);
      else u.igra.primi?.(m.od, m.d);
    } else if (m.a === 'voditelj') {
      if (u.id === m.id) this.noviVoditelj(m.voditelj);
    } else if (m.a === 'otisao') {
      const prije = u.voditelj;
      const n = u.natjecatelj(m.id);
      u.voditeljId = m.voditelj;
      if (n) this.toast('🚪', `${n.ime} izlazi iz igre`, u.def.ekipe === 2 ? 'Umjesto njega nastavlja bot.' : '');
      u.igra.otisao?.(m.id);
      if (!prije && u.voditelj) u.igra.postaoVoditelj?.();
    } else if (m.a === 'kraj' && u.id === m.id && u.faza !== 'kraj') this.kraj(m.rez || {}); // nakon pukle veze zna stići dvaput
  }

  noviVoditelj(id) {
    const u = this.run;
    const prije = u.voditelj;
    u.voditeljId = id;
    if (!prije && u.voditelj) u.igra.postaoVoditelj?.();
  }
  /** Server je psa izbacio iz igre koja traje (predugo bez veze ili u pozadini). */
  ispao() {
    if (!this.run) return;
    const gotova = this.run.faza === 'kraj';
    this.prekini();
    if (!gotova) this.toast('🚪', 'Igra je otišla dalje', 'Predugo te nije bilo, pa su ostali nastavili bez tebe. Otvori novu igru kad želiš.');
  }
  /** Popis soba kaže i što je možda propušteno dok veze nije bilo: početak, novi voditelj ili kraj. */
  uskladi() {
    const u = this.run;
    const s = this.soba;
    if (this.lokal || (u && u.br == null) || (s && s.br == null)) return; // stariji server
    if (u && u.faza !== 'kraj' && s?.id !== u.id) return this.ispao();
    if (!s) return;
    if (s.faza === 'igra' ? !u || u.br !== s.br : u && u.faza !== 'kraj') return this.salji({ a: 'propusteno', br: u?.br || 0 });
    if (s.faza === 'igra' && s.voditelj && s.voditelj !== u.voditeljId) this.noviVoditelj(s.voditelj);
  }

  // ------------------------------------------------------------ početak i kraj
  smeta() {
    const g = this.g;
    if (g.mounted) return 'Prvo sjaši s konja.';
    if (g.gradnja?.build) return 'Prvo završi gradnju.';
    if (g.vlak?.sjedim) return 'Prvo siđi s vlaka.';
    if (g.cuda?.vozi) return 'Prvo završi vožnju.';
    if (g.letenje?.vozi && !this.run) return 'Prvo sleti.';
    if (g.koraci?.nosi) return 'Prvo dostavi paket koji nosiš.';
    if (!this.run && g.moci?.natjecanje?.()) return 'Prvo završi igru koju igraš.';
    return '';
  }
  pocni(m) {
    if (!SPORT[m.sport] || !SPORT_IGRE[m.sport]) return;
    if (this.run && m.br != null && this.run.id === m.id && this.run.br === m.br) return; // ista igra, početak je stigao dvaput
    this.prekini();
    this.g.letenje?.prekini(); // tko je u međuvremenu poletio, vraća se na tlo
    if (this.g.moci?.natjecanje?.() || this.g.koraci?.nosi) { // igra već nešto drugo i to ne smije izgubiti
      this.salji({ a: 'izadi' });
      this.toast(SPORT[m.sport].icon, 'Igra je počela bez tebe', 'Usred druge igre ili dostave ne možeš u sport.');
      return;
    }
    this.oslobodi();
    this.g.ui.closeAllModals();
    if (this.g.suljanje) this.g.toggleSuljanje(false);
    const u = new Utakmica(this, m);
    if (!u.ja) return;
    u.igra = new SPORT_IGRE[m.sport].igra(u);
    this.run = u;
    document.body.classList.add('sportIgra');
    document.body.classList.toggle('sportPloca', !!u.igra.ploca);
    this.g.izlazIgre?.uhvatiMis(); // klikovi su potezi, pa miš odmah pripada igri
    this.g.updateTracker();
  }
  /** Tko je dok čeka početak zajahao, sjeo u vlak ili počeo graditi, prvo to prekida. */
  oslobodi() {
    const g = this.g;
    if (g.mounted) g.dismountHorse(true);
    if (g.vlak?.sjedim) g.vlak.sidji(true);
    g.gradnja?.izlazIzGradnje?.();
    g.cuda?.prekini?.();
  }
  /** Makni igru bez rezultata (izlazak, prekid). */
  prekini() {
    if (!this.run) return;
    this.run.ugasi();
    this.run = null;
    document.body.classList.remove('sportIgra', 'sportPloca');
    this.g.updateTracker();
  }
  /** Izlaz usred igre pita još jednom, da se ne dogodi slučajno (izlaz-igre.js). */
  pitajIzlaz() {
    this.g.izlazIgre?.pitaj();
  }
  izadi() {
    if (this.soba || this.run) this.salji({ a: 'izadi' });
    this.prekini();
  }
  kraj(rez) {
    const u = this.run;
    const g = this.g;
    u.faza = 'kraj';
    u.krajAt = g.time;
    const o = u.igra.ishod?.(rez) || {};
    const n = zvjezdice(o);
    const st = this.stanje(u.def.id);
    st.i += 1;
    if (n === 3 && u.p.nacin !== 'sam') st.w += 1;
    st.m = Math.max(st.m, n);
    let rekord = false;
    if (Number.isFinite(o.rezultat)) {
      const kljuc = kljucRekorda(u.p);
      const prije = st.best[kljuc];
      if (prije == null || (u.def.manje ? o.rezultat < prije : o.rezultat > prije)) {
        st.best[kljuc] = o.rezultat;
        rekord = prije != null;
      }
    }
    const udio = n ? udioZaDanas(g.progress, `sp_${u.def.id}`) : 1;
    const N = nagradaSporta(n, u.p, u.def);
    // sport dana vrijedi dvostruko, a svaka nova značka nosi svoju malu nagradu
    const dan = danas();
    const dvostruko = n > 0 && jeSportDana(g.progress, u.def.id, u.p, dan);
    if (dvostruko) g.progress.sportDana = dan;
    const zn = noveZnacke(u.def.id, st, u.p, n);
    if (zn.length) st.zn = (st.zn || '') + zn.map((z) => z.id).join('');
    const k = dvostruko ? 2 : 1;
    const plus = (sto) => zn.reduce((a, z) => a + z[sto], 0);
    const naslov = 'pobjeda' in o ? (o.pobjeda ? 'Pobjeda!' : o.pobjeda === null ? 'Neriješeno' : 'Poraz') : o.mjesto ? `${o.mjesto}. mjesto` : u.def.name;
    g.rewardSimple({
      bones: Math.round(N.bones * udio * k + plus('bones')), xp: Math.round((N.xp * udio * k + plus('xp')) * rastSRazinom(g.levelInfo.level)), icon: u.def.icon, title: `${naslov} ${zv(n)}`,
      text: `${o.opis || ''}${rekord ? ' Novi rekord!' : ''}${dvostruko ? ' Sport dana: dvostruka nagrada!' : ''}${zn.map((z) => ` Nova značka ${z.icon}: ${z.name}.`).join('')}${napomenaUdjela(udio)}`,
    });
    if (u.p.nacin === 'botovi') this.iducaTezina(u, st, n === 3);
    if (n === 3) g.oprema?.nagradi('igra');
    g.setFlag('sp_igra');
    g.setFlag(`sp_${u.def.id}`);
    if (n === 3 && u.p.nacin !== 'sam') g.setFlag('sp_pobjeda');
    if (n === 3 && u.p.nacin !== 'sam') g.unlock('sp_pobjeda');
    if (SPORTOVI.filter((s) => this.sve[s.id]?.i).length >= 5) g.unlock('sp_svestran');
    g.updateTracker();
    g.saveSoon();
  }

  /** Dvije pobjede zaredom: teži botovi. Dva poraza: lakši. Igrač to vidi u poruci i uvijek može odabrati drukčije. */
  iducaTezina(u, st, pobjeda) {
    const korak = zapisiTezinu(st, u.p.tezina, pobjeda);
    if (!korak) return;
    const tezina = u.p.tezina + korak;
    if (this.zeljene[u.def.id]) this.zeljene[u.def.id].tezina = tezina;
    const s = this.soba;
    if (s && s.domacin === this.g.selfId) this.salji({ a: 'postavke', p: { tezina } });
    const T = TEZINE[tezina];
    if (korak > 0) this.toast(T.icon, 'Ide ti odlično!', `Dvije pobjede zaredom, pa te sada čekaju jači botovi: ${T.name}. Težinu uvijek možeš promijeniti.`);
    else this.toast(T.icon, 'Botovi će biti lakši', `Idući put igraš na težini ${T.name}. Kad pobijediš dvaput zaredom, vraćaju se jači.`);
  }

  // ------------------------------------------------------------ svaki kadar
  update(dt) {
    const g = this.g;
    if (this.cekam && performance.now() > this.cekam.rok) this.nemaOdgovora();
    const tu = SPORTOVI.some((s) => (s.region || 'divljina') === g.region);
    if (tu && g.time - this.pitaoAt > 60) {
      this.pitaoAt = g.time;
      this.salji({ a: 'stanje' });
    }
    const u = this.run;
    if (u) {
      // s drugima vrijeme teče po satu: tko je nakratko u drugoj aplikaciji ili ima spor mobitel, ne dobije dulju sekundu
      if (u.vise) u.t = Math.max(u.t, (performance.now() - u.nula) / 1000);
      else u.t += dt;
      if (u.faza === 'start') {
        const s = Math.ceil(-u.t);
        if (s !== u.broj) {
          u.broj = s;
          g.audio.tone?.(s > 0 ? 440 : 880, s > 0 ? 0.12 : 0.3, 'square', 0.07);
        }
        if (u.t >= 0) {
          u.faza = 'igra';
          u.igra.kreni?.();
        }
      }
      u.igra.update(dt);
      if (this.run === u) u.crtaj(dt);
      if (u.faza === 'kraj' && g.time - u.krajAt > 4) {
        this.prekini();
        const s = this.soba;
        if (s) {
          this.odigrana = s.id;
          this.otvori(s.sport);
        }
      }
    }
    for (const x of this.gledatelji) x.update(dt);
    this.crtajHud();
  }
  crtajHud() {
    const u = this.run;
    const h = !u ? null : u.faza === 'start' ? { b: u.broj > 0 ? String(u.broj) : 'Kreni!', m: u.def.name } : u.igra.hud?.();
    const txt = h ? `<b>${esc(h.b)}</b>${h.k != null ? `<div class="spMjera"><s style="width:${Math.round(Math.max(0, Math.min(1, h.k)) * 100)}%"></s></div>` : ''}${h.m ? `<small>${esc(g_(this.g, h.m))}</small>` : ''}` : '';
    if (txt !== this.hudTxt) {
      this.hudTxt = txt;
      this.hud.innerHTML = txt;
      this.hud.classList.toggle('hidden', !txt);
    }
    const M = h?.mjera;
    const mt = M ? `${Math.round(M.k * 200)}|${M.od}|${M.do}` : '';
    if (mt !== this.mjeraTxt) {
      this.mjeraTxt = mt;
      this.mjera.classList.toggle('hidden', !M);
      if (M) {
        const [zona, puno] = this.mjera.children;
        const u = M.do != null && M.k >= M.od && M.k <= M.do;
        this.mjera.classList.toggle('zeleno', u);
        this.mjera.classList.toggle('sad', u && M.sad !== false);
        puno.style.width = `${M.k * 100}%`;
        zona.style.left = `${(M.od ?? 0) * 100}%`;
        zona.style.width = `${((M.do ?? 0) - (M.od ?? 0)) * 100}%`;
      }
    }
    const l = u && u.faza !== 'kraj' ? u.igra.gumbi?.() || [] : [];
    const nacin = nacinIgre(this.g.platform);
    const znak = (n) => (nacin === 'pad' ? PAD_BROJEVI.sport[n - 1] : znakPoteza(u.def.id, n));
    const t = l.map((b, i) => (nacin === 'dodir' && (b.skok || b.naSkok) ? '' : b.skok ? `<span class="spSkok"><kbd>${nacin === 'pad' ? 'A' : znakSkoka(u.def.id)}</kbd><i>${b.icon}</i><span>${esc(b.name)}</span></span>` : `<button type="button" data-radnja="${b.id}"${b.ugasen ? ' class="ugasen"' : ''}><i>${b.icon}</i><span>${esc(b.name)}</span><kbd>${znak(b.n ?? i + 1)}</kbd></button>`)).join('');
    if (t !== this.trakaTxt) {
      this.trakaTxt = t;
      this.traka.innerHTML = t;
      this.traka.classList.toggle('hidden', !t);
    }
  }

  // ------------------------------------------------------------ upravljanje (zove game.js)
  pritisni(id, dolje) {
    const u = this.run;
    if (!u || u.faza === 'kraj') return;
    if (dolje) this.drzim = id;
    else if (this.drzim === id) this.drzim = null;
    u.igra.radnja?.(id, dolje);
  }
  /** Tipka pritisnuta dok sport traje. Vraća true ako je potrošena, pa je ostatak igre ne vidi. */
  naTipku(code) {
    if (!this.run) return false;
    if (code === 'KeyH') return this.g.upute?.prebaci() !== false;
    if (this.tipka(code, true)) return true;
    return !SMIJE_U_SPORTU.test(code); // torba, karta i slično usred igre samo bi pustili miš
  }
  /** Gumb kontrolera: X, Y, B i LB su potezi 1–4. (View je izlaz, vidi izlaz-igre.js.) */
  padGumb(i, dolje) {
    if (!this.run) return false;
    const b = this.gumbBr([2, 3, 1, 4].indexOf(i) + 1);
    if (b) this.pritisni(b.id, dolje);
    return !!b;
  }
  /** Skok u igri s loptom: jak pas skače malo više, ali ne preko cijelog terena. */
  skokUIgri(vy) {
    const m = this.run?.igra.skokNajvise;
    return m ? Math.min(vy, m) : vy;
  }
  /** Gumb po rednom broju poteza. */
  gumbBr(n) {
    return this.run?.igra.gumbi?.().find((b, i) => !b.skok && (b.n ?? i + 1) === n);
  }
  /** Tipka ili gumb miša za potez (igra-tipke.js). Vraća true ako ju je sport uzeo. */
  tipka(code, dolje) {
    const u = this.run;
    if (!u) return false;
    const b = this.gumbBr(brojPoteza(code, u.def.id));
    if (b) {
      this.pritisni(b.id, dolje);
      return true;
    }
    return (dolje && !!u.igra.tipka?.(code)) || /^(Digit|Numpad)\d$/.test(code); // moći i emocije miruju dok traje sport
  }
  skok() {
    return !!this.run?.igra.skok?.();
  }
  speedMul(trci) {
    const u = this.run;
    if (!u) return 1;
    return u.faza === 'start' ? 0 : u.igra.brzina?.(trci) ?? u.brzinaMul();
  }
  ride(dt, smjer, stats) {
    return this.run?.igra.kretanje?.(dt, smjer, stats) || null;
  }
  get vozi() {
    return !!this.run?.igra.vozi;
  }
  vodi(dt, ix, iz) {
    this.run?.igra.vodi?.(dt, ix, iz);
  }
  /** Ima li sport svoju kameru. */
  get kadar() {
    return !!this.run?.igra.kamera;
  }
  kamera(cam, dt) {
    return !!this.run?.igra.kamera?.(cam, dt);
  }
  get poza() {
    return this.run?.igra.poza || null;
  }
  get kret() {
    return this.run?.igra.kret || null;
  }
  cilj() {
    const c = this.run?.igra.cilj?.();
    return c ? { region: this.g.region, questTitle: this.run.def.name, ...c } : null;
  }
  trackerItem() {
    const u = this.run;
    return u ? { title: `${u.def.icon} ${u.def.name}`, step: keyText(u.def.kako[0]) } : null;
  }

  // ------------------------------------------------------------ [E]
  interactions() {
    const g = this.g;
    if (this.run) return [];
    const out = [];
    for (const s of SPORTOVI) {
      if ((s.region || 'divljina') !== g.region) continue;
      const d = Math.hypot(g.pos.x - s.prijava.x, g.pos.z - s.prijava.z);
      if (d < 2.6) out.push({ d, prompt: `igraj: ${s.name}`, run: () => this.otvori(s.id) });
    }
    // i bilo gdje na terenu, ali iza svega drugoga što je psu na dohvat
    const ovdje = out.length ? null : sportoviOvdje(g.region, g.pos.x, g.pos.z)[0];
    if (ovdje) out.push({ d: 90, prompt: `igraj: ${ovdje.name}`, run: () => this.otvori(ovdje.id) });
    if (g.region === 'divljina') {
      const d = Math.hypot(g.pos.x - PLOCA.x, g.pos.z - PLOCA.z);
      if (d < 3) out.push({ d, prompt: 'ploča sportova', run: () => this.otvori() });
    }
    return out;
  }

  // ------------------------------------------------------------ prozor
  otvori(id = null) {
    if (!this.modal) return;
    const z = this.smeta();
    if (z) return this.toast('🏅', 'Još malo', z);
    this.odabran = id;
    this.napustiOdigranu(id);
    this.salji({ a: 'stanje' });
    this.g.ui.closeAllModals();
    this.crtajProzor();
    this.g.ui.showModal('sportModal');
  }
  /** Poslije igre pas ostaje u sobi radi nove runde. Kad na drugom mjestu otvori drugi sport, ta soba više ne vrijedi. */
  napustiOdigranu(id) {
    const s = this.soba;
    if (!s || s.id !== this.odigrana || s.sport === id || s.faza !== 'ceka' || s.igraci.length > 1) return;
    this.salji({ a: 'izadi' });
    this.sobe = this.sobe.filter((x) => x.id !== s.id);
  }
  osvjeziProzor() {
    if (this.modal && !this.modal.classList.contains('hidden')) this.crtajProzor();
  }
  postavke(def) {
    return cistiPostavke(def, { tezina: predloziTezinu(this.sve[def.id]), ...this.zeljene[def.id] });
  }
  crtajProzor() {
    const def = SPORT[this.soba?.sport] || SPORT[this.odabran];
    this.modal.querySelector('#sportNaslov').textContent = def ? `${def.icon} ${def.name}` : '🏅 Sportski svijet';
    this.modal.querySelector('#sportBody').innerHTML = this.g.ui.rod(def ? this.prozorSporta(def) : this.prozorPopisa());
  }
  prozorPopisa() {
    const g = this.g;
    const D = sportDana(danas());
    const dSport = SPORT[D.id];
    const dPravilo = varijanta(D.id, D.varijanta);
    const osvojeno = this.g.progress.sportDana === danas();
    return `<p class="spUvod">Odaberi sport. Igraj protiv botova, s prijateljima ili protiv njih.</p><div class="spBrzo"><button type="button" class="spDana" data-sp="dana"><i>${dSport.icon}</i><b>Sport dana: ${dSport.name}</b><small>${dPravilo ? `${dPravilo.icon} ${dPravilo.name}. ` : ''}${osvojeno ? 'Dvostruka nagrada je već tvoja. Sutra je novi!' : 'Prva igra danas nosi dvostruku nagradu.'}</small></button><button type="button" class="spKocka" data-sp="iznenadi"><i>🎲</i><b>Iznenadi me</b></button></div><div class="spPopis">${SPORTOVI.map((d) => {
      const st = this.sve[d.id];
      const ceka = this.sobe.filter((s) => s.sport === d.id && s.faza === 'ceka').length;
      return `<button type="button" class="spKartica" data-sp="sport" data-id="${d.id}"><i>${d.icon}</i><b>${d.name}</b><small>${d.opis}</small><em>${zv(st?.m || 0)} ${this.znacke(d.id)}${ceka ? ` · čeka igrače: ${ceka}` : ''}${(d.region || 'divljina') !== g.region ? ' · u drugom kraju' : ''}</em></button>`;
    }).join('')}</div>`;
  }
  /** Osvojene značke sporta; one koje fale su blijede. */
  znacke(id) {
    const ima = this.sve[id]?.zn || '';
    return `<span class="spZnacke">${znackeZa(id).map((z) => `<span title="${z.name}"${ima.includes(z.id) ? ' class="ima"' : ''}>${z.icon}</span>`).join('')}</span>`;
  }
  prozorSporta(def) {
    const g = this.g;
    const soba = this.soba;
    const domacin = !soba || soba.domacin === g.selfId;
    const p = soba ? soba.p : this.postavke(def);
    const s = this.statsi();
    const tuda = (def.region || 'divljina') !== g.region;
    const izbor = (vrsta, l, sad) => `<div class="spIzbor">${l.map((o) => `<button type="button" data-sp="p" data-k="${vrsta}" data-v="${o.id}"${String(o.id) === String(sad) ? ' class="on"' : ''}${domacin ? '' : ' disabled'}>${o.icon ? `${o.icon} ` : ''}${o.name}</button>`).join('')}</div>`;
    const redak = (naziv, sadrzaj) => `<div class="spRed"><span>${naziv}</span>${sadrzaj}</div>`;
    const brojevi = [];
    for (let i = def.po.min; i <= def.po.max; i++) brojevi.push({ id: i, name: def.ekipe === 2 ? `${i} na ${i}` : String(i) });
    // na istom terenu zna biti više sportova (atletika, bazeni, trkalište, aerodrom)
    const susjedi = soba ? [] : SPORTOVI.filter((x) => x.prostor && x.prostor === def.prostor);
    let h = susjedi.length > 1 ? `<div class="spIzbor spOvdje">${susjedi.map((x) => `<button type="button" data-sp="sport" data-id="${x.id}"${x === def ? ' class="on"' : ''}>${x.icon} ${x.name}</button>`).join('')}</div>` : '';
    h += `<p class="spUvod">${def.opis}</p><div class="spUpute"><h3>Kako se igra</h3>${uputeHtml(def.id, g.platform, varijanta(def.id, p.varijanta, p.staza))}</div>`;
    // statsi psa koji ovdje vrijede
    const vazni = SPORT_STATSI_IDS.filter((k) => def.statsi?.[k]).sort((a, b) => def.statsi[b] - def.statsi[a]);
    if (vazni.length) h += `<div class="spStatsi">${vazni.map((k) => `<span title="${SPORT_STATSI[k].opis}">${SPORT_STATSI[k].icon} ${SPORT_STATSI[k].name}<u><s style="width:${Math.round(s[k] * 100)}%"></s></u></span>`).join('')}</div><p class="spMalo">Tvoj pas ovdje vrijedi ${Math.round(ocjenaPsa(def, s) * 100)} od 100. Osobine, vještine i oprema to podižu.</p>`;
    if (def.vozila) h += garazaHtml(def.vozila, this.vozilo(def).id, { slika: this.g.ui.slikaVozila, zakljucano: soba?.faza === 'igra' });
    const druge = soba ? [] : this.sobe.filter((x) => x.sport === def.id);
    if (druge.length) h += `<h3 class="dogH">Otvorene igre</h3>${druge.map((x) => `<div class="dogRed"><span class="dogTxt"><b>${esc(x.igraci[0]?.ime)}</b><small>${NACINI[x.p.nacin].name} · igrača: ${x.igraci.length}/${x.max}</small></span>${x.faza === 'ceka' && x.igraci.length < x.max ? `<button type="button" class="dogGumb" data-sp="udji" data-id="${x.id}">Uđi</button>` : `<small>${x.faza === 'ceka' ? 'puno' : 'u tijeku'}</small>`}</div>`).join('')}`;
    h += redak('Kako', izbor('nacin', naciniZa(def).map((id) => ({ id, ...NACINI[id] })), p.nacin)) + `<p class="spMalo">${NACINI[p.nacin].opis}</p>`;
    if (def.staze?.length > 1) h += redak('Staza', izbor('staza', def.staze, p.staza)) + (duljinaStaze(def, p.staza) > 1 ? `<p class="spMalo">Traje dulje, pa je i nagrada veća: ×${String(duljinaStaze(def, p.staza)).replace('.', ',')}</p>` : '');
    const pravila = varijanteZa(def.id, p.staza);
    if (pravila.length) h += redak('Pravila', izbor('varijanta', [{ id: '', name: 'Obična igra' }, ...pravila], p.varijanta || '')) + (p.varijanta ? `<p class="spMalo">${varijanta(def.id, p.varijanta).opis}${jeSportDana(g.progress, def.id, p, danas()) ? ' <b>Sport dana: dvostruka nagrada!</b>' : ''}</p>` : '');
    if (p.nacin !== 'sam') {
      if (brojevi.length > 1) h += redak(def.ekipe === 2 ? 'Veličina ekipa' : 'Natjecatelja', izbor('po', brojevi, p.po));
      if (p.nacin === 'igraci') h += redak('Prazna mjesta', izbor('popuni', [{ id: 'true', name: 'Popune botovi' }, { id: 'false', name: 'Ostaju prazna' }], p.popuni));
      if (p.nacin === 'botovi' || p.popuni) h += redak('Botovi', izbor('tezina', TEZINE.map((t, id) => ({ id, name: t.name, icon: t.icon })), p.tezina)) + (p.nacin === 'botovi' ? `<p class="spMalo">${OPIS_TEZINE[p.tezina]}</p>` : '');
    }
    if (soba) {
      const igrac = (i) => `<li>${esc(i.ime)}${i.id === soba.domacin ? ' 👑' : ''}${i.id === g.selfId ? ' (ti)' : ''}${def.vozila && i.vozilo ? ` · ${garazaRedak(def.vozila, i.vozilo)}` : ''}</li>`;
      if (def.ekipe === 2 && p.nacin === 'igraci') {
        const mojaE = soba.igraci.find((i) => i.id === g.selfId)?.ekipa;
        h += `<div class="spEkipe">${EKIPE.map((E, e) => `<div class="e${e}"><b>${E.icon} ${E.name}</b><ul>${soba.igraci.filter((i) => i.ekipa === e).map(igrac).join('') || '<li class="spNitko">nitko</li>'}</ul>${mojaE === e ? '' : `<button type="button" class="dogGumb" data-sp="ekipa" data-v="${e}">Prijeđi ovamo</button>`}</div>`).join('')}</div>`;
      } else h += `<div class="spEkipe"><div><b>U igri (${soba.igraci.length}/${mjestaZaIgrace(def, p)})</b><ul>${soba.igraci.map(igrac).join('')}</ul></div></div>`;
      const z = zapreka(def, p, soba.igraci);
      if (soba.faza === 'igra') h += '<p class="spMalo">Igra je u tijeku.</p>';
      else if (domacin) h += z ? `<p class="spMalo">${z}</p>` : '';
      else h += '<p class="spMalo">Domaćin pokreće igru. Pričekaj tren.</p>';
      h += `<div class="spDolje"><button type="button" class="dogGumb spSivo" data-sp="izadi">Izađi</button>${domacin && soba.faza === 'ceka' ? `<button type="button" class="dogGumb spGlavni" data-sp="kreni"${z ? ' disabled' : ''}>Počni! 🐾</button>` : ''}</div>`;
      return h;
    }
    if (tuda) return `${h}<p class="spMalo">Ovaj sport se igra u drugom kraju.</p>`;
    const st = this.sve[def.id];
    const naj = st?.best[kljucRekorda(p)];
    h += `<div class="spCiljevi">${znackeZa(def.id).map((z) => `<span${(st?.zn || '').includes(z.id) ? ' class="ima"' : ''}>${z.icon} ${z.name} <em>${(st?.zn || '').includes(z.id) ? '✓' : `+${z.bones} 🦴`}</em></span>`).join('')}</div>`;
    if (st?.i) h += `<p class="spMalo">Odigrano: ${st.i} · pobjeda: ${st.w} · ${zv(st.m)}${naj != null && jedinicaSporta(def, p) ? ` · tvoj rekord: ${String(Math.round(naj * 100) / 100).replace('.', ZAREZ)} ${jedinicaSporta(def, p)}` : ''}</p>`;
    return `${h}<div class="spDolje"><button type="button" class="dogGumb spSivo" data-sp="popis">Svi sportovi</button>${this.daleko(def) ? '<button type="button" class="dogGumb spSivo" data-sp="put">Odvedi me onamo</button>' : ''}<button type="button" class="dogGumb spGlavni" data-sp="otvori" data-pozovi="${p.nacin === 'igraci' ? 1 : ''}">${p.nacin === 'igraci' ? 'Otvori igru' : 'Igraj! 🐾'}</button>${p.nacin === 'botovi' ? '<button type="button" class="dogGumb" data-sp="otvori" data-pozovi="1">Pozovi prijatelje</button>' : ''}</div>`;
  }
  daleko(def) {
    return Math.hypot(this.g.pos.x - def.prijava.x, this.g.pos.z - def.prijava.z) > 40;
  }
  naKlik(e) {
    const b = e.target.closest('[data-sp]');
    if (!b || b.disabled) return;
    const g = this.g;
    const def = SPORT[this.soba?.sport] || SPORT[this.odabran];
    const { sp, k, v, id } = b.dataset;
    g.audio.ui?.();
    if (sp === 'sport') this.odabran = id;
    else if (sp === 'popis') this.odabran = null;
    else if (sp === 'dana' || sp === 'iznenadi') {
      const D = sp === 'dana' ? sportDana(danas()) : iznenadi(SPORTOVI.filter((s) => (s.region || 'divljina') === g.region), this.sve, this.kocka);
      this.kocka = this.odabran = D.id;
      this.zeljene[D.id] = { ...this.zeljene[D.id], varijanta: D.varijanta };
      if (this.postavke(SPORT[D.id]).varijanta !== D.varijanta) delete this.zeljene[D.id].staza; // pravilo ne vrijedi na zadnjoj stazi
    }
    else if (sp === 'p') {
      const novo = { [k]: k === 'popuni' ? v === 'true' : k === 'po' || k === 'tezina' ? Number(v) : v };
      this.zeljene[def.id] = { ...this.zeljene[def.id], ...novo };
      if (this.soba) return this.salji({ a: 'postavke', p: novo });
    } else if (sp === 'vozilo') this.odaberiVozilo(def, id);
    else if (sp === 'ekipa') return this.salji({ a: 'ekipa', ekipa: Number(v) });
    else if (sp === 'udji') return this.salji({ a: 'udji', id, ...this.prijava(def) });
    else if (sp === 'izadi') return this.salji({ a: 'izadi' });
    else if (sp === 'kreni') return this.salji({ a: 'kreni' });
    else if (sp === 'put') {
      g.ui.closeModal('sportModal');
      return g.travelTo(g.region, { x: def.prijava.x, z: def.prijava.z + 1.5, ry: Math.PI, name: def.name, icon: def.icon });
    } else if (sp === 'otvori') {
      b.disabled = true;
      b.textContent = 'Samo tren…';
      return this.otvoriSobu(def, !!b.dataset.pozovi);
    }
    this.crtajProzor();
  }

  // ------------------------------------------------------------ regija, veza, kraj
  onRegion() {
    if (this.run) this.izadi();
    this.lokal = null;
    this.cekam = null;
    for (const x of this.gledatelji) x.onRegion();
    this.sobe = [];
    this.prvi = true;
    this.pitaoAt = -1e9;
  }
  /** Veza se vratila: server je u međuvremenu mogao izbaciti psa iz igre. */
  povratak() {
    if (this.run && !this.run.ja) this.ispao(); // server se ponovno pokrenuo, pa pas ima novu oznaku
    for (const x of this.gledatelji) x.onRegion(); // popis onoga što se vozi upravo stiže iznova
    this.bezServera.clear();
    this.zna = false; // možda je to sada drugi server
    this.pitaoAt = -1e9;
    if (!this.run || this.lokal) return;
    this.run.posalji({ ponovi: 1 }); // što su drugi javili dok me nije bilo
    this.run.igra.ponovi?.('');
  }
  dispose() {
    this.prekini();
    window.removeEventListener('pointerup', this.gore);
    window.removeEventListener('pointercancel', this.gore);
    for (const x of this.gledatelji) x.onRegion();
    this.hud.remove();
    this.traka.remove();
    this.izlaz.remove();
    this.mjera.remove();
    this.modal?.removeEventListener('click', this.klik);
    this.modal?.classList.add('hidden');
  }
}
const g_ = (g, t) => g.ui.rod?.(keyText(t)) ?? t;
