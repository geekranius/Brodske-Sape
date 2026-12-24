// Čopori kod igrača: prozor čopora (članovi, gradilišta, povijest, štand), pozivi, dostava i plaćanje.
// Pravila i zapis drži domaćin (copor-host.js), a gradnju na zajedničkoj zemlji radi copor-gradnja.js.
//
// Kosti ili predmet koje igrač daje prvo izađu iz napretka i to se spremi, a tek onda se javi
// domaćinu. Dok odgovor ne stigne, zapis stoji u progress.copor.ceka i šalje se ponovno s istim
// ključem, pa pukla veza ništa ne izgubi ni ne udvostruči.
import {
  OSNUJ, PRIDJEVI, IMENICE, ZNAKOVI, BOJE, POSEBNO_OD, RAZINE, ULOGE, imeCopora, pravaRazine, smije, cijenaSirenja, CIJENA_SPAJANJA,
  cijenaGradilista, OKUP, IZLOZENO_PO_CLANU, XP_DAN,
} from './copor-podaci.js';
import { STRANE, komad, oznakaKomada, razmak, zaprekaZemlje } from './copor-teren.js';
import { PARCELE, PARCELA, parcelaAt } from './divljina-teren.js';
import { DIJELOVI } from './gradnja-podaci.js';
import { PONUDE, UDIO_BLAGAJNE, cijenaStavke, podijeli, racunOpreme } from './cijene.js';
import { VRSTE, cistiStavku, kljucStavke } from './razmjena-podaci.js';
import { mjestoUz } from './igraci.js';
import { LOKALNO } from './jezik.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const noviKljuc = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => (b % 36).toString(36)).join('');
const POVRAT_MS = 24 * 3600000; // na drugom serveru se odgovor čeka toliko, pa se dano vrati
const NAJVISE_PRIMLJENO = 200;

/** Zašto domaćin nešto nije napravio. */
export const RAZLOZI = {
  mala_razina: `Za novi čopor pas treba biti barem ${OSNUJ.razina}. razina.`,
  cijena_ne: 'Cijena se u međuvremenu promijenila. Pogledaj ponovno.',
  izgled_ne: 'Taj znak ili boja se otvaraju tek na višoj razini čopora.',
  ime_zauzeto: 'Čopor s tim imenom već postoji. Odaberi druge riječi.',
  vec_u_coporu: 'Već imaš svoj čopor.',
  on_vec_u_coporu: 'Taj igrač već ima čopor.',
  tek_izasao: 'Tek si iz čopora. U novi možeš za sat vremena.',
  on_tek_izasao: 'Taj igrač je tek izašao iz čopora. Pozovi ga kasnije.',
  poziv_istekao: 'Poziv više ne vrijedi.',
  vec_pozvan: 'Poziv je već poslan. Pričekaj odgovor.',
  puno_clanova: 'Čopor je pun. Viša razina čopora donosi više mjesta.',
  puno_copora: 'Na ovom serveru je već najviše čopora. Pridruži se nekom od njih.',
  puno_molbi: 'Taj čopor ima previše molbi. Pokušaj kasnije.',
  nema_copora: 'Tog čopora više nema.',
  ne_prima: 'Taj čopor sada ne prima nove članove.',
  nisi_u_coporu: 'Nisi u čoporu.',
  nema_ga: 'Taj igrač više nije tu.',
  ne_smijes: 'To u čoporu radi netko s višom ulogom.',
  nije_vase: 'To nije gradilište tvog čopora.',
  nema_mjesta: 'Tu se ne može.',
  razina_copora: 'Čopor za to još nema dovoljnu razinu.',
  blagajna: 'U blagajni čopora nema dovoljno kostiju.',
  zauzeto_gradiliste: 'To gradilište je zauzeto.',
  cuva_se: 'Zadnja slobodna gradilišta čuvaju se za nove igrače.',
  nisu_susjedna: 'Ta dva gradilišta nisu jedno do drugog.',
  vec_prosireno: 'Na toj strani je već vaša zemlja.',
  zemlja_put: 'Tu prolazi put.',
  zemlja_pruga: 'Tu prolazi pruga.',
  zemlja_voda: 'Tu je voda.',
  zemlja_strmo: 'Tu je prestrmo.',
  zemlja_susjed: 'Tu je već drugo gradilište.',
  dio_ne: 'Taj dio se ne gradi na gradilištu čopora.',
  izvan: 'To je izvan vašeg gradilišta.',
  puno: 'Gradilište je puno.',
  zauzeto: 'Netko je upravo tu nešto sagradio.',
  zrak: 'Dio bi ostao u zraku ili previsoko. Ispod stavi zid ili stup.',
  nosi: 'Na tom dijelu stoji nešto drugo. Prvo sruši ono gore.',
  stene_dosta: 'Štene prvi dan gradi ograničeno. Sutra gradiš koliko želiš.',
  puno_standova: 'Čopor na ovoj razini nema pravo na još jedan štand.',
  vec_vatra: 'Čopor već ima svoju vatru.',
  zemlja_uloga: 'Zemlju na gradilištu čopora kopaju samo čuvari i vođa.',
  zemlja_komad: 'Na proširenom dijelu gradilišta zemlja se ne kopa.',
  nema_dijela: 'Taj dio je već srušen.',
  tude: 'Tuđe dijelove ruše samo čuvari i vođa.',
  nema_povijesti: 'Nema se više što vratiti.',
  nema_standa: 'Čopor prvo treba sagraditi štand.',
  puno_izlozeno: `Možeš izložiti najviše ${IZLOZENO_PO_CLANU} stvari odjednom.`,
  pun_stand: 'Štandovi su puni.',
  ne_prodaje_se: 'To se ne može prodati.',
  prodano: 'Netko je bio brži. Tvoje kosti su natrag.',
  tvoje: 'To je tvoja stvar. Možeš je povući sa štanda.',
  vec_okupljanje: 'Okupljanje već traje.',
  nema_vatre: 'Za okupljanje sagradite vatru na gradilištu čopora.',
};
const razlog = (z) => RAZLOZI[z] || 'Sada to ne može. Pokušaj ponovno.';

const TABOVI = [['copor', '🐾 Moj čopor'], ['zemlja', '🏗️ Gradilišta'], ['povijest', '↩️ Povijest'], ['prodaja', '🏪 Prodaja'], ['svi', '🌍 Svi čopori']];

export class CoporIgraca {
  constructor(game) {
    this.g = game;
    this.svijet = null; // oznaka svijeta na ovom serveru; null = domaćin ne zna za čopore
    this.popis = [];
    this.moj = null;
    this.molbe = [];
    this.poziv = null; // { cop, od, do }
    this.okup = new Map(); // cop → { x, z, n, do }
    this.izlozi = new Map(); // cop → popis
    this.pov = null;
    this.tab = 'copor';
    this.stand = null;
    this.nacrt = { ime: [0, 0], znak: 0, boja: 0 };
    this.sel = '';
    this.kol = 1;
    this.skriveno = new Set(); // okupljanja koja sam zatvorio
    const p = game.progress;
    const z = p.copor && typeof p.copor === 'object' ? p.copor : {};
    p.copor = { ceka: Array.isArray(z.ceka) ? z.ceka : [], primljeno: Array.isArray(z.primljeno) ? z.primljeno : [] };
    this.napraviProzor();
    this.naPoruku = (m) => this.poruka(m);
    this.naUlaz = () => this.pitaj();
    game.net.on('copor', this.naPoruku);
    game.net.on('joined', this.naUlaz);
    this.pocetak = setTimeout(() => this.pitaj(), 1200);
    this.pitanje = setInterval(() => this.ponovi(), 10000);
  }

  dispose() {
    clearTimeout(this.pocetak);
    clearInterval(this.pitanje);
    this.g.net.off('copor', this.naPoruku);
    this.g.net.off('joined', this.naUlaz);
    this.g.ui.closeModal('coporModal');
    this.el.remove();
    this.kart.remove();
  }

  napraviProzor() {
    document.getElementById('coporModal')?.remove();
    document.getElementById('coporKartica')?.remove();
    this.el = document.createElement('div');
    this.el.id = 'coporModal';
    this.el.className = 'modal hidden';
    this.el.innerHTML = '<div class="modalCard wideCard coporCard"><div class="modalHead"><h2>🐾 Čopori</h2><button type="button" class="closeBtn" data-c="zatvori">✕</button></div><div class="cpTabovi"></div><div class="cpTijelo"></div></div>';
    this.kart = document.createElement('div');
    this.kart.id = 'coporKartica';
    this.kart.className = 'hidden';
    document.body.append(this.el, this.kart);
    const klik = (e) => {
      if (e.target === this.el) return this.g.ui.closeModal('coporModal');
      const b = e.target.closest('[data-c]');
      if (b && !b.disabled) this.radnja(b.dataset.c, b.dataset.v || '');
      return undefined;
    };
    this.el.addEventListener('click', klik);
    this.kart.addEventListener('click', klik);
    this.el.addEventListener('change', (e) => {
      const s = e.target.closest('[data-ime]');
      if (!s) return;
      this.nacrt.ime[Number(s.dataset.ime)] = Number(s.value);
      this.crtaj();
    });
  }

  salji(a, o = {}) {
    this.g.net.send({ t: 'copor', a, ...o });
  }
  pitaj() {
    this.salji('popis');
    if (this.g.region === 'divljina') this.salji('gradilista');
    this.ponovi();
  }

  // ------------------------------------------------------------ tko sam ja u čoporu
  get ja() {
    return this.moj?.cl.find((x) => x.n === this.moj.ja) || null;
  }
  get uloga() {
    return this.moj?.uloga || null;
  }
  smijem(sto) {
    return smije(this.uloga, sto);
  }
  nadji(id) {
    return this.popis.find((c) => c.id === id) || null;
  }
  get javno() {
    return this.nadji(this.moj?.id);
  }
  ime(c) {
    return imeCopora(c?.ime);
  }
  mogu(id) {
    return !!this.moj && this.smijem('prima') && !this.moj.cl.some((x) => x.tu === id);
  }

  // ------------------------------------------------------------ plaćanje i dostava
  get zapis() {
    return this.g.progress.copor;
  }
  /** Daj stvari i pošalji radnju; vrati se kad ih domaćin odbije. */
  async plati(a, dao, o = {}) {
    const { g } = this;
    if (!this.svijet) return;
    if (this.zapis.ceka.some((x) => x.a === a)) return this.reci('Pričekaj', 'Prethodno još nije potvrđeno.', '⏳');
    const van = g.razmjena.izvadiSve(dao);
    if (!van) return this.reci('Nemaš dovoljno', 'Za ovo nemaš dovoljno kostiju ili te stvari više nema u torbi.', '🦴');
    if (a === 'izlozi') o.s = van[0];
    const z = { k: noviKljuc(), svijet: this.svijet, a, o, dao: van, t: Date.now() };
    this.zapis.ceka.push(z);
    g.updateHud(true);
    const spremljeno = await g.spremiOdmah();
    if (!this.zapis.ceka.includes(z)) return;
    if (!spremljeno) {
      this.povrat(z);
      this.reci('Nije spremljeno', 'Veza s računom ne radi, pa ništa nije potrošeno. Pokušaj ponovno.', '⚠️');
      return;
    }
    this.salji(a, { ...o, k: z.k });
    this.crtaj();
  }
  povrat(z) {
    this.zapis.ceka = this.zapis.ceka.filter((x) => x !== z);
    this.g.razmjena.primiSve(z.dao);
    this.g.updateHud(true);
    this.g.spremiOdmah();
  }
  ponovi() {
    if (!this.svijet) return;
    for (const z of [...this.zapis.ceka]) {
      if (z.svijet === this.svijet) this.salji(z.a, { ...z.o, k: z.k });
      else if (Date.now() - z.t > POVRAT_MS) this.povrat(z);
    }
  }
  naIshod(m) {
    const z = this.zapis.ceka.find((x) => x.k === m.k);
    if (!z) return;
    const { g } = this;
    if (!m.ok) {
      this.povrat(z);
      this.reci('Nije uspjelo', razlog(m.zasto));
      return;
    }
    this.zapis.ceka = this.zapis.ceka.filter((x) => x !== z);
    const dobio = (Array.isArray(m.l) ? m.l : []).map(cistiStavku).filter(Boolean);
    g.razmjena.primiSve(dobio);
    g.updateHud(true);
    g.spremiOdmah();
    g.audio.success();
    if (z.a === 'osnuj') this.reci('Čopor je osnovan!', 'Pozovi prijatelje iz popisa igrača (Y) i odaberite prvo gradilište u Divljini.', '🐾');
    else if (z.a === 'daj') this.reci('Hvala!', `U blagajnu je stiglo ${z.o.n} 🦴.`, '🏦');
    else if (z.a === 'izlozi') this.reci('Izloženo', `${g.razmjena.opis(z.dao[0])} čeka kupca. Kosti dobiješ i kad nisi u igri.`, '🏪');
    else if (z.a === 'kupi') this.reci('Kupljeno', dobio.map((s) => g.razmjena.opis(s)).join(', '), '🛍️');
    this.sel = '';
  }
  naDostavu(d) {
    const { g } = this;
    if (typeof d.k !== 'string') return;
    if (!this.zapis.primljeno.includes(d.k)) {
      const l = (Array.isArray(d.l) ? d.l : []).map(cistiStavku).filter(Boolean);
      this.zapis.primljeno = [...this.zapis.primljeno, d.k].slice(-NAJVISE_PRIMLJENO);
      g.razmjena.primiSve(l);
      g.updateHud(true);
      g.audio.success();
      const kosti = l.reduce((n, s) => n + (s.k === 'kosti' ? s.n : 0), 0);
      const sto = cistiStavku(d.s);
      if (d.vrsta === 'prodano') this.reci(`Prodano: ${sto ? g.razmjena.opis(sto) : 'tvoja stvar'}`, `Kupac: ${d.kupac}. Dobivaš ${kosti} 🦴.`, '🏪');
      else if (d.vrsta === 'okup') this.reci('Lijepo okupljanje!', `Za druženje uz vatru dobivaš ${kosti} 🦴.`, '🏕️');
      else this.reci('Vraćeno sa štanda', l.map((s) => g.razmjena.opis(s)).join(', '), '📦');
    }
    // domaćin briše dostavu tek kad je ona spremljena kod mene
    Promise.resolve(g.spremiOdmah()).then((ok) => ok && this.salji('primio', { k: d.k }));
  }
  reci(title, text, icon = '🐾') {
    this.g.ui.toast({ icon, title, text, ms: 7000 });
  }

  // ------------------------------------------------------------ poruke domaćina
  poruka(m) {
    const gradnja = this.g.gradnja?.copor;
    switch (m.a) {
      case 'popis':
        if (this.svijet !== m.svijet) {
          this.svijet = m.svijet;
          gradnja?.ocisti();
          this.ponovi();
        }
        this.popis = Array.isArray(m.l) ? m.l : [];
        gradnja?.uskladi(this.popis);
        break;
      case 'moj':
        this.novosti(m.c || null);
        this.moj = m.c || null;
        this.molbe = m.molbe || [];
        if (this.moj) this.poziv = null;
        this.g.igraci && (this.g.igraci.sig = '');
        break;
      case 'poziv':
        if (this.g.razmjena?.tiho) return this.salji('odbij', { cop: m.cop });
        this.poziv = { cop: m.cop, od: m.od, do: Date.now() + m.ms };
        this.g.audio.success();
        break;
      case 'ishod':
        this.naIshod(m);
        break;
      case 'dostava':
        this.naDostavu(m);
        break;
      case 'ne':
        gradnja?.odustani(m.b);
        gradnja?.potvrdiZemlju(m.b);
        this.reci('Ne može', razlog(m.zasto), '🚧');
        this.g.audio.error?.();
        break;
      case 'povijest':
        this.pov = m;
        break;
      case 'izlog':
        this.izlozi.set(m.cop, m.l || []);
        break;
      case 'okup':
        this.naOkup(m);
        break;
      case 'razina':
        this.reci(`Čopor je sada ${m.razina}. razina!`, 'Pogledajte što se novo otvorilo u prozoru čopora.', '🎉');
        break;
      default:
        gradnja?.poruka(m);
        return undefined;
    }
    this.crtaj();
    this.crtajKarticu();
    return undefined;
  }
  /** Što se u čoporu promijenilo dok prozor nije otvoren: tko moli za ulaz i jesu li mene primili. */
  novosti(c) {
    const prije = this.moj;
    if (c && !prije && this.tab === 'svi' && !this.stand) this.tab = 'copor';
    if (c && this.molbe.includes(c.id)) this.reci('Primili su te u čopor!', 'Otvori ☰ i Moj čopor: vidiš tko je u njemu i gdje gradite.', '🐾');
    const zna = new Set((prije?.id === c?.id ? prije?.molbe || [] : []).map((x) => x.n));
    const nove = (c?.molbe || []).filter((x) => !zna.has(x.n));
    if (nove.length) {
      this.reci(`${nove.map((x) => x.ime).join(', ')}: molba za čopor`, 'Otvori ☰ i Moj čopor, pa odgovori.', '🙋');
      this.g.audio.success();
    }
  }
  naOkup(m) {
    if (m.kraj) {
      this.okup.delete(m.cop);
      this.skriveno.delete(m.cop);
      return;
    }
    this.okup.set(m.cop, { x: m.x, z: m.z, n: m.n, do: Date.now() + m.do });
    if (m.novo) this.g.audio.success();
  }

  // ------------------------------------------------------------ prozor
  get otvoren() {
    return !this.el.classList.contains('hidden');
  }
  toggle(tab) {
    if (this.otvoren && !tab) return this.g.ui.closeModal('coporModal');
    this.g.ui.closeAllModals();
    this.stand = null;
    this.tab = tab || (this.moj ? 'copor' : 'svi');
    this.g.ui.showModal('coporModal');
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.salji('popis');
    this.crtaj();
    return undefined;
  }
  otvoriStand(cop) {
    this.toggle('svi');
    this.stand = cop;
    this.salji('izlog', { cop });
    this.crtaj();
  }

  radnja(a, v) {
    const { g } = this;
    const [v1, v2] = v.split('|');
    g.audio.ui?.();
    switch (a) {
      case 'zatvori':
        return g.ui.closeModal('coporModal');
      case 'tab':
        this.tab = v;
        this.stand = null;
        this.pov = null;
        if (v === 'povijest') this.traziPovijest();
        if (v === 'prodaja' && this.moj) this.salji('izlog', { cop: this.moj.id });
        break;
      case 'znak':
      case 'boja':
        this.nacrt[a] = Number(v);
        break;
      case 'osnuj':
        this.plati('osnuj', [{ k: 'kosti', id: 'kosti', n: OSNUJ.kosti }], { n: OSNUJ.kosti, ...structuredClone(this.nacrt) });
        break;
      case 'izgled':
        this.salji('izgled', structuredClone(this.nacrt));
        this.uredi = false;
        break;
      case 'uredi':
        this.uredi = !this.uredi;
        if (this.javno) this.nacrt = { ime: [...this.javno.ime], znak: this.javno.znak, boja: this.javno.boja };
        break;
      case 'daj':
        this.plati('daj', [{ k: 'kosti', id: 'kosti', n: Number(v) }], { n: Number(v) });
        break;
      case 'molba':
      case 'prihvati':
      case 'odbij':
        this.salji(a, { cop: v });
        if (a !== 'molba') this.poziv = null;
        break;
      case 'da':
      case 'neDa':
        this.salji('odgovori', { n: Number(v), da: a === 'da' ? 1 : 0 });
        break;
      case 'prima':
        this.salji('prima', { v: !this.javno?.prima });
        break;
      case 'uloga':
        if (v2 === 'vodja' && !window.confirm('Predati vodstvo čopora? Ti ostaješ čuvar.')) return undefined;
        this.salji('uloga', { n: Number(v1), u: v2 });
        break;
      case 'izbaci':
        if (window.confirm('Izbaciti ovog člana iz čopora?')) this.salji('izbaci', { n: Number(v) });
        break;
      case 'izadi':
        if (window.confirm(this.moj?.cl.length === 1 ? 'Ti si zadnji član. Ako izađeš, čopor i sve njegove građevine nestaju.' : 'Izaći iz čopora? Ono što je sagrađeno ostaje čoporu.')) this.salji('izadi');
        break;
      case 'novo':
        this.salji('novo', { plot: Number(v) });
        break;
      case 'siri':
        this.salji('siri', { plot: Number(v1), strana: Number(v2) });
        break;
      case 'spoji':
        this.salji('siri', { plot: Number(v1), susjed: Number(v2) });
        break;
      case 'idi':
        return this.idi(Number(v));
      case 'idiOkup':
        return this.idiNaOkup(v);
      case 'sakrij':
        this.skriveno.add(v);
        break;
      case 'okupi':
        this.salji('okupi');
        g.ui.closeModal('coporModal');
        break;
      case 'povijest':
        this.pov = null;
        this.traziPovijest(Number(v));
        break;
      case 'ponisti':
        this.salji('ponisti', { g: this.pov.plot });
        break;
      case 'vrati':
        if (window.confirm('Vratiti gradilište na to stanje? I ovo možeš poništiti.')) this.salji('vrati', { g: this.pov.plot, id: v });
        break;
      case 'stand':
        this.stand = v || null;
        if (v) this.salji('izlog', { cop: v });
        break;
      case 'biraj':
        this.sel = v;
        this.kol = 1;
        break;
      case 'kol': {
        const s = this.zaProdaju().find((x) => kljucStavke(x) === this.sel);
        this.kol = Math.max(1, Math.min(v === 'sve' ? Infinity : this.kol + Number(v), s?.n || 1, VRSTE[s?.k]?.max || 1));
        break;
      }
      case 'izlozi': {
        const s = this.stavka();
        if (s) this.plati('izlozi', [s], { p: v });
        break;
      }
      case 'povuci':
        this.salji('povuci', { id: v });
        break;
      case 'kupi': {
        const o = this.izlozi.get(this.stand)?.find((x) => x.id === v);
        if (o) this.plati('kupi', [{ k: 'kosti', id: 'kosti', n: o.c }], { cop: this.stand, id: o.id, n: o.c });
        break;
      }
      default:
    }
    this.crtaj();
    this.crtajKarticu();
    return undefined;
  }
  traziPovijest(plot = this.javno?.grad[0]?.plot) {
    if (plot != null && this.smijem('povijest')) this.salji('povijest', { g: plot });
  }

  // ------------------------------------------------------------ put do gradilišta i vatre
  odvedi(x, z, ime) {
    const { g } = this;
    const zasto = g.regionUnlocked('divljina') ? g.igraci.zapreka() : 'Divljina ti još nije otključana. Vodič Tin je na Livadi u Brodu.';
    if (zasto) return this.reci('Ne može sada', zasto, '⏳');
    const w = g.worlds.divljina;
    const cilj = mjestoUz(w, { x, z, y: w.groundHeight(x, z), ry: 0 });
    if (!cilj) return this.reci('Nema mjesta', 'Oko tog mjesta sve je zauzeto.', '🚧');
    return g.travelTo('divljina', { ...cilj, name: ime, text: `Trčimo do: ${ime}…`, icon: '🐾' });
  }
  idi(plot) {
    const p = PARCELE[plot];
    const c = this.popis.find((x) => x.grad.some((y) => y.plot === plot));
    return p && this.odvedi(p.x, p.z0 - 2.5, this.ime(c));
  }
  idiNaOkup(cop) {
    const o = this.okup.get(cop);
    this.skriveno.add(cop);
    this.crtajKarticu();
    return o && this.odvedi(o.x, o.z, this.ime(this.nadji(cop)));
  }

  // ------------------------------------------------------------ prikaz
  crtaj() {
    if (!this.otvoren) return;
    const tijelo = this.el.querySelector('.cpTijelo');
    const skrol = tijelo.scrollTop;
    const vidi = TABOVI.filter(([id]) => id === 'svi' || (this.moj && (id !== 'povijest' || this.smijem('povijest'))));
    if (!vidi.some(([id]) => id === this.tab)) this.tab = this.moj ? 'copor' : 'svi';
    this.el.querySelector('.cpTabovi').innerHTML = vidi.length > 1 ? vidi.map(([id, t]) => `<button type="button" class="zTab${this.tab === id ? ' on' : ''}" data-c="tab" data-v="${id}">${t}</button>`).join('') : '';
    let html;
    if (!this.svijet) html = '<p class="cpPrazno">Ovaj server još ne zna za čopore. Domaćin treba osvježiti igru na novu verziju.</p>';
    else html = this[`html_${this.tab}`]();
    tijelo.innerHTML = html;
    tijelo.scrollTop = skrol;
  }
  gumb(c, v, t, { glavni = false, ne = false } = {}) {
    return `<button type="button" class="dlgBtn small${glavni ? ' primary' : ''}" data-c="${c}" data-v="${esc(v)}"${ne ? ' disabled' : ''}>${t}</button>`;
  }
  grb(c) {
    return `<span class="cpGrb" style="background:${BOJE[c?.boja] || BOJE[0]}">${ZNAKOVI[c?.znak] || ZNAKOVI[0]}</span>`;
  }

  html_svi() {
    if (this.stand) return this.htmlStand(this.stand);
    const red = (c) => {
      const moj = c.id === this.moj?.id;
      const molim = this.molbe.includes(c.id);
      const pun = c.n >= c.max;
      const gumbi = [
        c.izlog ? this.gumb('stand', c.id, `🏪 Štand (${c.izlog})`) : '',
        c.grad.length ? this.gumb('idi', c.grad[0].plot, '🐾 Posjeti') : '',
        this.moj ? '' : molim ? this.gumb('molba', c.id, '⏳ Povuci molbu') : c.prima && !pun ? this.gumb('molba', c.id, 'Zamoli za ulaz', { glavni: true }) : `<small>${pun ? 'čopor je pun' : 'ne prima nove'}</small>`,
      ];
      return `<div class="cpRed${moj ? ' moj' : ''}">${this.grb(c)}<div class="cpTko"><b>${esc(this.ime(c))}</b><small>${c.razina}. razina · članova ${c.n}/${c.max}${c.tu ? ` · u igri ${c.tu}` : ''}</small></div><div class="cpGumbi">${gumbi.join('')}</div></div>`;
    };
    const popis = this.popis.map(red).join('') || '<p class="cpPrazno">Na ovom serveru još nema čopora. Osnuj prvi!</p>';
    return `${this.moj ? '' : '<p class="cpUvod">Čopor je stalna ekipa. Članovi zajedno grade, imaju svoj štand i okupljaju se uz vatru.</p>'}${popis}${this.moj ? '' : this.htmlOsnuj()}`;
  }
  htmlOsnuj() {
    const lv = this.g.levelInfo.level;
    const fali = lv < OSNUJ.razina ? razlog('mala_razina') : (this.g.progress.bones || 0) < OSNUJ.kosti ? `Za novi čopor treba ${OSNUJ.kosti} 🦴.` : '';
    return `<h3>Osnuj svoj čopor</h3>${this.htmlIzgled(1)}${fali ? `<p class="cpUpoz">${esc(fali)}</p>` : ''}${this.gumb('osnuj', '', `🐾 Osnuj za ${OSNUJ.kosti} 🦴`, { glavni: true, ne: !!fali })}`;
  }
  htmlIzgled(razina) {
    const n = this.nacrt;
    const rod = IMENICE[n.ime[1]].r;
    const odabir = (i, l) => `<select data-ime="${i}">${l.map((t, j) => `<option value="${j}"${n.ime[i] === j ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
    const zakljucan = (k, i) => i >= POSEBNO_OD[k] && razina < POSEBNO_OD.razina;
    return `<div class="cpIzgled"><div class="cpRed">${this.grb(n)}<div class="cpTko"><b>${esc(imeCopora(n.ime))}</b></div></div>
      <div class="cpBiraj">${odabir(0, PRIDJEVI.map((p) => p[rod]))}${odabir(1, IMENICE.map((x) => x.ime))}</div>
      <div class="cpBiraj">${ZNAKOVI.map((z, i) => `<button type="button" class="cpZnak${n.znak === i ? ' on' : ''}" data-c="znak" data-v="${i}"${zakljucan('znak', i) ? ` disabled title="od ${POSEBNO_OD.razina}. razine čopora"` : ''}>${z}</button>`).join('')}</div>
      <div class="cpBiraj">${BOJE.map((b, i) => `<button type="button" class="cpBoja${n.boja === i ? ' on' : ''}" style="background:${b}" aria-label="boja ${i + 1}" data-c="boja" data-v="${i}"${zakljucan('boja', i) ? ` disabled title="od ${POSEBNO_OD.razina}. razine čopora"` : ''}></button>`).join('')}</div></div>`;
  }

  html_copor() {
    const m = this.moj;
    const c = this.javno;
    if (!m || !c) return '<p class="cpPrazno">Učitavam…</p>';
    const R = pravaRazine(m.xp);
    const iduca = RAZINE[c.razina];
    const clan = (x) => {
      const gumbi = [];
      if (x.n !== m.ja) {
        if (this.smijem('uloge')) {
          if (x.u !== 'cuvar') gumbi.push(this.gumb('uloga', `${x.n}|cuvar`, '🛡️ Čuvar'));
          else gumbi.push(this.gumb('uloga', `${x.n}|clan`, 'Vrati u člana'));
          gumbi.push(this.gumb('uloga', `${x.n}|vodja`, '👑 Predaj vodstvo'));
        }
        if (this.smijem('izbacuje') && ULOGE[x.u].red < ULOGE[m.uloga].red) gumbi.push(this.gumb('izbaci', x.n, 'Izbaci'));
      }
      return `<div class="cpRed"><span class="cpGrb cpUloga">${ULOGE[x.u].icon}</span><div class="cpTko"><b>${esc(x.ime)}${x.n === m.ja ? ' (ti)' : ''}</b><small>${ULOGE[x.u].ime} · ${x.tu ? 'u igri' : `zadnji put ${this.prije(x.vid)}`}</small></div><div class="cpGumbi">${gumbi.join('')}</div></div>`;
    };
    const molbe = m.molbe.map((x) => `<div class="cpRed"><span class="cpGrb cpUloga">🙋</span><div class="cpTko"><b>${esc(x.ime)}</b><small>želi u čopor</small></div><div class="cpGumbi">${this.gumb('da', x.n, 'Primi', { glavni: true })}${this.gumb('neDa', x.n, 'Ne')}</div></div>`).join('');
    const imam = this.g.progress.bones || 0;
    const vatra = this.g.gradnja?.copor.koliko('cp_vatra') || c.grad.length;
    return `<div class="cpRed cpGlava">${this.grb(c)}<div class="cpTko"><b>${esc(this.ime(c))}</b><small>${c.razina}. razina · članova ${c.n}/${c.max} · štandova do ${R.standova} · gradilišta do ${R.gradilista}</small>
        <div class="cpCrta"><i style="width:${iduca ? Math.round(((m.xp - R.xp) / (iduca.xp - R.xp)) * 100) : 100}%"></i></div><small>${iduca ? `Do iduće razine: ${iduca.xp - m.xp} bodova. Donosi ih gradnja, prodaja, okupljanje i dar u blagajnu (najviše ${XP_DAN} na dan po članu).` : 'Najviša razina!'}</small></div></div>
      <div class="cpBlag"><b>🏦 Blagajna: ${m.blag} 🦴</b><span>Plaća širenje i nova gradilišta. Iz nje se kosti ne mogu uzeti.</span><div class="cpGumbi">${[20, 100, 500].map((n) => this.gumb('daj', n, `Daj ${n} 🦴`, { ne: imam < n })).join('')}</div></div>
      ${molbe ? `<h3>Molbe za ulaz</h3>${molbe}` : ''}
      <h3>Članovi</h3>${m.cl.slice().sort((a, b) => ULOGE[b.u].red - ULOGE[a.u].red || a.n - b.n).map(clan).join('')}
      <p class="cpUvod">Nove članove zoveš iz popisa igrača (Y).</p>
      ${this.uredi ? `<h3>Ime, znak i boja</h3>${this.htmlIzgled(c.razina)}${this.gumb('izgled', '', '✅ Spremi', { glavni: true })}` : ''}
      <div class="cpGumbi cpDno">
        ${this.smijem('okuplja') && vatra ? this.gumb('okupi', '', '🏕️ Pozovi na okupljanje', { glavni: true }) : ''}
        ${this.smijem('prima') ? this.gumb('prima', '', c.prima ? '🔓 Molbe su otvorene' : '🔒 Molbe su zatvorene') : ''}
        ${this.smijem('izgled') ? this.gumb('uredi', '', this.uredi ? 'Odustani' : '🎨 Ime i znak') : ''}
        ${this.gumb('izadi', '', '🚪 Izađi iz čopora')}</div>`;
  }

  html_zemlja() {
    const c = this.javno;
    if (!c) return '';
    const m = this.moj;
    const R = pravaRazine(m.xp);
    const vodja = this.smijem('siri');
    const pojaseva = c.grad.reduce((n, x) => n + x.k.filter(([, s]) => s == null).length, 0);
    const moji = c.grad.map((x) => x.plot);
    const kartica = ({ plot, k }) => {
      const ima = new Set(k.map(([id]) => id));
      const sirenja = !vodja || !R.siri ? '' : STRANE.filter((s) => {
        const id = oznakaKomada(plot, s.id);
        return !ima.has(id) && !zaprekaZemlje(id) && komad(id);
      }).map((s) => this.gumb('siri', `${plot}|${s.id}`, `➕ ${s.ime} · ${cijenaSirenja(pojaseva)} 🦴`, { ne: m.blag < cijenaSirenja(pojaseva) })).join('');
      const spajanja = !vodja || !R.spaja ? '' : moji.filter((b) => b > plot && razmak(plot, b) && !c.grad.some((y) => (y.plot === plot || y.plot === b) && y.k.some(([, s]) => s === plot || s === b)))
        .map((b) => this.gumb('spoji', `${plot}|${b}`, `🔗 Spoji s ${b + 1}. · ${CIJENA_SPAJANJA} 🦴`, { ne: m.blag < CIJENA_SPAJANJA })).join('');
      const susjedi = PARCELE.filter((p) => razmak(plot, p.id)).map((p) => p.id + 1);
      return `<div class="cpKut"><b>🏗️ Gradilište ${plot + 1}</b> <small>${k.length ? `prošireno: ${k.length}` : `${PARCELA.size} × ${PARCELA.size} m`}${susjedi.length ? ` · susjedna: ${susjedi.join(', ')}` : ''}</small>
        <div class="cpGumbi">${this.gumb('idi', plot, '🐾 Idi onamo', { glavni: true })}${sirenja}${spajanja}</div></div>`;
    };
    const tu = this.g.region === 'divljina' ? parcelaAt(this.g.pos.x, this.g.pos.z) : null;
    const slobodno = tu && !this.g.gradnja.parcele.has(tu.id);
    const cijena = cijenaGradilista(c.grad.length);
    let novo;
    if (!vodja) novo = 'Novo gradilište bira vođa čopora.';
    else if (c.grad.length >= R.gradilista) novo = 'Za još jedno gradilište čopor treba višu razinu.';
    else if (!slobodno) novo = `Stani na slobodnu parcelu u Divljini (zeleni rub) i otvori ovaj prozor. ${cijena ? `Novo gradilište stoji ${cijena} 🦴 iz blagajne.` : 'Prvo je besplatno.'}`;
    return `${c.grad.map(kartica).join('') || '<p class="cpPrazno">Čopor još nema gradilište.</p>'}
      ${novo ? `<p class="cpUvod">${novo}</p>` : this.gumb('novo', tu.id, `🏡 Uzmi gradilište ${tu.id + 1} za čopor · ${cijena ? `${cijena} 🦴` : 'besplatno'}`, { glavni: true, ne: m.blag < cijena })}
      <p class="cpUvod">Zajedno gradite istim alatima kao na svojoj parceli. U gradnji (G) dolje je skupina 🐾 Čopor: štand, zanatska klupa, vatra i stijeg. ${R.siri ? '' : 'Širenje se otvara na 2. razini čopora, a spajanje susjednih gradilišta na 3.'}</p>`;
  }

  html_povijest() {
    const grad = this.javno?.grad || [];
    if (!grad.length) return '<p class="cpPrazno">Čopor još nema gradilište.</p>';
    const p = this.pov;
    const izbor = grad.length > 1 ? `<div class="cpGumbi">${grad.map((x) => this.gumb('povijest', x.plot, `Gradilište ${x.plot + 1}`, { glavni: x.plot === p?.plot })).join('')}</div>` : '';
    if (!p) return `${izbor}<p class="cpPrazno">Učitavam…</p>`;
    const opis = (z) => {
      const dio = DIJELOVI[z.id]?.name || 'dio';
      return z.o === '+' ? `🧱 sagrađeno: ${dio}` : z.o === '-' ? `🧹 srušeno: ${dio}` : z.o === 't' ? '⛏️ uređena zemlja' : z.o === 'w' ? '💧 voda' : '⏪ vraćeno starije stanje';
    };
    return `${izbor}<p class="cpUvod">Ako je netko nešto srušio ili pogriješio, ovdje to vraćate. Vide i koriste samo vođa i čuvari.</p>
      ${this.gumb('ponisti', '', `↩️ Poništi zadnje (${p.ima})`, { glavni: true, ne: !p.ima })}
      <h3>Zadnje promjene</h3>${p.l.map((z) => `<div class="cpRed cpNisko"><div class="cpTko">${esc(opis(z))}<small>${esc(z.ime)} · ${this.prije(z.t)}</small></div></div>`).join('') || '<p class="cpPrazno">Još nema promjena.</p>'}
      <h3>Vrati cijelo gradilište</h3>${p.sl.map((s) => `<div class="cpRed cpNisko"><div class="cpTko">${esc(new Date(s.t).toLocaleString(LOKALNO, { weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }))}<small>dijelova: ${s.n}</small></div><div class="cpGumbi">${this.gumb('vrati', s.id, '⏪ Vrati')}</div></div>`).join('') || '<p class="cpPrazno">Prva spremljena inačica nastaje kad počnete graditi. Čuvaju se sedam dana.</p>'}`;
  }

  // ------------------------------------------------------------ štand
  zaProdaju() {
    const r = this.g.razmjena;
    return r.imam().filter((s) => s.k !== 'kosti' && s.k !== 'piece' && !r.zasto(s));
  }
  /** Odabrana stvar točno onakva kakva ide na štand. */
  stavka() {
    const s = this.zaProdaju().find((x) => kljucStavke(x) === this.sel);
    if (!s) return null;
    const n = Math.min(this.kol, s.n);
    return s.k === 'res' ? cistiStavku({ k: s.k, id: s.id, n }) : this.g.zanat.zaDati(s.k, s.id, n);
  }
  celija(s, on) {
    const r = this.g.razmjena;
    return `<button type="button" class="zCell${on ? ' on' : ''}" data-c="biraj" data-v="${esc(kljucStavke(s))}" style="--r:${r.boja(s)}" title="${esc(r.ime(s))}"><span class="zIcon">${r.ikona(s)}</span><span class="zQty">×${s.n}</span><span class="zName">${esc(r.ime(s))}</span></button>`;
  }
  racun(s) {
    if (s.k !== 'item') return '';
    return `<details class="cpRacun"><summary>Kako je igra procijenila cijenu</summary>${racunOpreme(s.id, s.m || {}).map((x) => `<div><span>${esc(x.ime)}</span><b>${x.kosti > 0 ? '' : '−'}${Math.abs(x.kosti)} 🦴</b></div>`).join('')}</details>`;
  }
  html_prodaja() {
    const c = this.javno;
    const moje = (this.izlozi.get(this.moj.id) || []).filter((o) => o.n === this.moj.ja);
    const r = this.g.razmjena;
    const popis = moje.map((o) => `<div class="cpRed">${this.ikona(o.s)}<div class="cpTko"><b>${esc(r.opis(o.s))}</b><small>${o.c} 🦴 · izloženo ${this.prije(o.t)}</small></div><div class="cpGumbi">${this.gumb('povuci', o.id, 'Povuci')}</div></div>`).join('');
    const stand = this.gumb('stand', c.id, '🏪 Pogledaj cijeli štand');
    if (!this.smijem('prodaje')) return '<p class="cpPrazno">Štene prvi dan samo razgledava. Sutra možeš i prodavati.</p>';
    const s = this.stavka();
    let odabir = '<p class="cpUvod">Dodirni stvar koju želiš prodati. Cijenu procjenjuje igra, a ti biraš jeftinije, pošteno ili skuplje.</p>';
    if (s) {
      const max = VRSTE[s.k].max > 1;
      const kol = max ? `<div class="cpGumbi">${this.gumb('kol', -10, '−10')}${this.gumb('kol', -1, '−1')}<b>×${s.n}</b>${this.gumb('kol', 1, '+1')}${this.gumb('kol', 10, '+10')}${this.gumb('kol', 'sve', 'Sve')}</div>` : '';
      odabir = `<div class="cpKut"><b style="color:${r.boja(s)}">${r.ikona(s)} ${esc(r.opis(s))}</b>${kol}
        <div class="cpGumbi">${Object.entries(PONUDE).map(([id, p]) => {
          const cijena = cijenaStavke(s, id);
          return this.gumb('izlozi', id, `${p.ime}: ${cijena} 🦴`, { glavni: id === 'posteno', ne: !cijena });
        }).join('')}</div><small>Za poštenu cijenu dobivaš ${podijeli(cijenaStavke(s)).prodavac} 🦴, a ${Math.round(UDIO_BLAGAJNE * 100)} % ide u blagajnu. Neprodano se vraća za tjedan dana.</small>${this.racun(s)}</div>`;
    }
    return `<h3>Moje na štandu (${moje.length}/${IZLOZENO_PO_CLANU})</h3>${popis || '<p class="cpPrazno">Još ništa.</p>'}<div class="cpGumbi">${stand}</div><h3>Izloži novu stvar</h3>${odabir}<div class="zGrid cpTorba">${this.zaProdaju().map((x) => this.celija(x, kljucStavke(x) === this.sel)).join('') || '<p class="cpPrazno">Nemaš ništa za prodaju. Ono što pas nosi prvo skini u torbi (I).</p>'}</div>`;
  }
  ikona(s) {
    const r = this.g.razmjena;
    return `<span class="cpGrb cpUloga" style="border:2px solid ${r.boja(s)}">${r.ikona(s)}</span>`;
  }
  htmlStand(id) {
    const c = this.nadji(id);
    const l = this.izlozi.get(id) || [];
    const r = this.g.razmjena;
    const imam = this.g.progress.bones || 0;
    const red = (o) => {
      const s = cistiStavku(o.s);
      if (!s) return '';
      const nosi = s.k === 'item' ? this.g.zanat.zastoNeNosi(s.id) : '';
      const opis = s.k === 'res' ? 'Materijal za gradnju i izradu.' : this.g.zanat.opisStvari(s.k, s.id, s.m);
      const moja = id === this.moj?.id && o.n === this.moj.ja;
      return `<div class="cpRed cpRoba">${this.ikona(s)}<div class="cpTko"><b style="color:${r.boja(s)}">${esc(r.opis(s))}</b><small>${esc(opis)}</small>${s.k === 'item' && this.g.zanat.utoriStavke(s) ? `<small>${esc(this.g.zanat.utoriStavke(s))}</small>` : ''}${nosi ? `<small class="cpUpoz">${esc(nosi)}</small>` : ''}<small>prodaje ${esc(o.ime)} · ${esc(PONUDE[o.p]?.ime.toLowerCase() || '')}</small>${this.racun(s)}</div>
        <div class="cpGumbi">${moja ? this.gumb('povuci', o.id, 'Povuci') : this.gumb('kupi', o.id, `Kupi · ${o.c} 🦴`, { glavni: true, ne: imam < o.c })}</div></div>`;
    };
    return `<div class="cpGumbi">${this.gumb('stand', '', '← Svi čopori')}</div><h3>🏪 ${esc(this.ime(c))}</h3><p class="cpUvod">Imaš ${imam} 🦴. Cijene procjenjuje igra, pa nitko ne može tražiti previše.</p>${l.map(red).join('') || '<p class="cpPrazno">Na štandu trenutno nema ničega.</p>'}`;
  }

  prije(t) {
    const min = Math.max(0, Math.round((Date.now() - t) / 60000));
    return min < 2 ? 'upravo sada' : min < 60 ? `prije ${min} min` : min < 1440 ? `prije ${Math.round(min / 60)} h` : `prije ${Math.round(min / 1440)} d`;
  }

  // mala kartica na vrhu ekrana: poziv u čopor ili okupljanje
  crtajKarticu() {
    const now = Date.now();
    if (this.poziv && this.poziv.do < now) this.poziv = null;
    for (const [id, o] of this.okup) if (o.do < now) this.okup.delete(id);
    let html = '';
    const cop = this.poziv && this.nadji(this.poziv.cop);
    if (cop) html = `<span>${this.grb(cop)} <b>${esc(this.poziv.od)}</b> te zove u čopor <b>${esc(this.ime(cop))}</b></span>${this.gumb('prihvati', cop.id, 'Prihvati', { glavni: true })}${this.gumb('odbij', cop.id, 'Ne sada')}`;
    else {
      // prvo okupljanje mog čopora, a tuđe samo kad sam već u Divljini
      const l = [...this.okup].filter(([id]) => !this.skriveno.has(id) && (id === this.moj?.id || this.g.region === 'divljina')).sort(([a], [b]) => (b === this.moj?.id) - (a === this.moj?.id));
      const [id, o] = l[0] || [];
      const c = id && this.nadji(id);
      if (c) {
        const daleko = this.g.region !== 'divljina' || Math.hypot(o.x - this.g.pos.x, o.z - this.g.pos.z) > OKUP.doseg;
        html = `<span>🏕️ <b>${esc(this.ime(c))}</b>: okupljanje uz vatru, ${o.n}/${OKUP.pasa} ${o.n >= OKUP.pasa ? '· ostanite zajedno!' : ''}</span>${daleko ? this.gumb('idiOkup', id, '🐾 Idi', { glavni: true }) : ''}${this.gumb('sakrij', id, '✕')}`;
      }
    }
    if (html !== this.kartHtml) {
      this.kartHtml = html;
      this.kart.innerHTML = html;
    }
    this.kart.classList.toggle('hidden', !html);
  }
  update() {
    const now = performance.now();
    if (now - (this.zadnje || 0) < 500) return;
    this.zadnje = now;
    if (this.poziv || this.okup.size || this.kartHtml) this.crtajKarticu();
  }
}
