// Ulazna točka: renderer, lobby, spajanje i glavna petlja.
import { ukljuciSlanje } from './greske.js'; // prvi: hvata greške svih ostalih
import './tipke.js'; // prije svih koji slušaju tipkovnicu
import { ukljuciDodir } from './dodir.js';
import { cuvar } from './sigurno.js';
import * as THREE from 'three';
import { cuvajPlatna, vratiPlatna, vracaSe, stanjePlatna } from './platna.js';
import { createWorld } from './world.js';
import { createPolojWorld } from './poloj.js';
import { createRamarinWorld } from './ramarin.js';
import { createVinogorjeWorld } from './vinogorje.js';
import { createDiljWorld } from './dilj.js';
import { createPapukWorld } from './papuk.js';
import { createDivljinaWorld } from './divljina-svijet.js';
import { createSklonistaWorld, addSklonistaEntrance } from './sklonista-svijet.js';
import { createGajnaWorld } from './gajna.js';
import { createStriborWorld } from './stribor.js';
import { createBasneWorld } from './basne.js';
import { createZagrebWorld } from './zagreb.js';
import { addKrajevi } from './krajevi-mjesta.js';
import { addPapukEntrance } from './zima.js';
import { createPohodWorld, createPredvorjeWorld, addPohodPortal, addDubokiUlazi } from './pohod-svijet.js';
import { addDiljEntrance } from './divljina.js';
import { addIgriceProps } from './igrice.js';
import { addZabavaProps } from './zabava.js';
import { addGradskaPloca } from './gradska.js';
import { addKrajskaMjesta } from './krajska.js';
import { addTrznice } from './trznice.js';
import { createKatakombeWorld, addFortEntrance } from './dungeon.js';
import { createLabirintWorld, addMazeEntrance } from './maze.js';
import { addChallengeProps } from './challenges.js';
import { createTamniceWorlds, addNoveRazine } from './razine.js';
import { shareMaterials } from './optimize.js';
import { spojiPoMaterijalu, sazmiStrane } from './spoji.js';
import { ukljuciIzgled, javiKameru } from './izgled.js';
import { uljepsajPrirodu } from './priroda.js';
import { postaviRendererTla } from './tlo.js';
import { stedljiveMatrice, preskociSkriveno } from './matrice.js';
import { Slika } from './slika.js';
import { Daljina } from './dalje.js';
import { Ultra } from './ultra.js';
import { UI } from './ui.js';
import { Net } from './net.js';
import { Audio } from './audio.js';
import { Game } from './game.js';
import { QUESTS, NPCS, ALL_QUESTS, ALL_NPCS, DOG_BY_ID, DOGS, ACHIEVEMENTS, postaviMojPas } from './content.js';
import { MojPasPanel, lokalniMojPas } from './mojpaspanel.js';
import { createDog } from './models.js';
import { Pocetna, opisPsa, otvoriSvijet } from './pocetna.js';
import { stvoriPortrete } from './portret.js';
import { stvoriSlikeVozila } from './vozila-slike.js';
import { postaviStudio } from './ukrasi-studio.js';
import { CONFIG } from './config.js';
import { PlayPanel } from './lobbyhost.js';
import { spojiNaSobu } from './rtc.js';
import { Zajednica } from './community.js';
import { Platform } from './platform.js';
import { Report } from './report.js';
import { snimi } from './snimka.js';
import { Racun, zaboraviPrijavu } from './racun.js';
import { RacunPanel } from './racunpanel.js';
import { devMax, devUlaz } from './developer.js';
import { postaviDevPanel } from './devpanel.js';
import { naMomJeziku } from './poruke.js';
import { Najava, zapamtiPovratak, uzmiPovratak } from './nadogradnja.js';
import { PORUKE, pratiVerziju, usporedi } from './verzija.js';
import { PORUKE_BEZ, pitajKojiNapredak, stanjePosluzitelja } from './posluzitelj.js';
import { imeProbe, pripremiProbu } from './proba.js';
import { uAplikaciji } from './instalacija.js';
import { Zahvale } from './zahvale.js';
import { cuvajOdOsvjezavanja, dozvoliOdlazak } from './osvjezi.js';
import { progressSummary } from './hostcore.js';

const canvas = document.getElementById('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (err) {
  document.getElementById('loading').innerHTML = '<div class="loaderText">Ovaj browser ne podržava WebGL. Probaj Chrome ili Edge.</div>';
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
ukljuciIzgled(renderer);
postaviRendererTla(renderer);

stedljiveMatrice();
const scene = new THREE.Scene();
preskociSkriveno(scene);
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 700);
camera.position.set(60, 34, 80);

cuvajPlatna();
const world = createWorld(scene);
const polojWorld = createPolojWorld(scene);
polojWorld.root.visible = false;
const ramarinWorld = createRamarinWorld(scene);
ramarinWorld.root.visible = false;
const vinogorjeWorld = createVinogorjeWorld(scene);
vinogorjeWorld.root.visible = false;
const katakombeWorld = createKatakombeWorld(scene);
katakombeWorld.root.visible = false;
const labirintWorld = createLabirintWorld(scene);
labirintWorld.root.visible = false;
addFortEntrance(world);
addChallengeProps(world);
addMazeEntrance(ramarinWorld);
const tamniceWorlds = createTamniceWorlds(scene);
addNoveRazine({ brod: world, poloj: polojWorld, ramarin: ramarinWorld });
const diljWorld = createDiljWorld(scene);
diljWorld.root.visible = false;
addDiljEntrance(vinogorjeWorld);
addIgriceProps({ brod: world, poloj: polojWorld, ramarin: ramarinWorld, vinogorje: vinogorjeWorld, dilj: diljWorld });
const papukWorld = createPapukWorld(scene);
papukWorld.root.visible = false;
addPapukEntrance(diljWorld);
addNoveRazine({ papuk: papukWorld }); // ulaz u Ledenu špilju
const divljinaWorld = createDivljinaWorld(scene);
divljinaWorld.root.visible = false;
addNoveRazine({ divljina: divljinaWorld }); // ulazi u deset tamnica Divljine
const sklonistaWorld = createSklonistaWorld(scene);
sklonistaWorld.root.visible = false;
addSklonistaEntrance(world);
addTrznice({ brod: world, poloj: polojWorld, ramarin: ramarinWorld, vinogorje: vinogorjeWorld, dilj: diljWorld, papuk: papukWorld, divljina: divljinaWorld });
const gajnaWorld = createGajnaWorld(scene);
gajnaWorld.root.visible = false;
const striborWorld = createStriborWorld(scene);
striborWorld.root.visible = false;
const basneWorld = createBasneWorld(scene);
basneWorld.root.visible = false;
const zagrebWorld = createZagrebWorld(scene);
zagrebWorld.root.visible = false;
addKrajevi({ brod: world, poloj: polojWorld, vinogorje: vinogorjeWorld });
const predvorjeWorld = createPredvorjeWorld(scene);
predvorjeWorld.root.visible = false;
addPohodPortal(world);
for (const [regija, w] of [['brod', world], ['dilj', diljWorld], ['divljina', divljinaWorld]]) addDubokiUlazi(w, regija);
addGradskaPloca(world);
addKrajskaMjesta({ gajna: gajnaWorld, stribor: striborWorld, vinogorje: vinogorjeWorld, dilj: diljWorld });
addZabavaProps({ brod: world, poloj: polojWorld, ramarin: ramarinWorld, vinogorje: vinogorjeWorld, dilj: diljWorld, papuk: papukWorld });
// svijet pohoda gradi se iznova za svaku ekipu, pa se njegovi materijali ne dijele ovdje
const pohodWorld = createPohodWorld(scene);
pohodWorld.root.visible = false;
const nepomicne = [];
for (const w of [world, polojWorld, ramarinWorld, vinogorjeWorld, katakombeWorld, labirintWorld, ...Object.values(tamniceWorlds), diljWorld, papukWorld, divljinaWorld, sklonistaWorld, gajnaWorld, striborWorld, basneWorld, predvorjeWorld]) {
  uljepsajPrirodu(w.root);
  if (w === sklonistaWorld) w.spoji(); // tek kad su krošnje zamijenjene, da ne ostanu stare kugle u spojenoj mreži
  shareMaterials(w.root);
  sazmiStrane(w.root);
  // tržnice i kuće s mnogo sitnih dijelova: manje poziva crtanja (važno za mobitel)
  w.root.traverse((o) => { if (o.userData.nepomicno) nepomicne.push(o); });
}
for (const g of nepomicne) spojiPoMaterijalu(g);
const daljina = new Daljina();
let zadnjaSlika = performance.now();
let rednaSlika = false;
const slika = Slika.podrzano(renderer) ? new Slika(renderer) : null;
const ultra = new Ultra({ renderer, scene, skyRig: world.skyRig });

// Portreti pasa za lobby: svaki 3D model se jednom iscrta u sliku.
function makeDogPortraits(list = DOGS) {
  const W = 192;
  const H = 192;
  const out = {};
  try {
    const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 });
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4632, 1.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(3, 4, 5);
    sc.add(sun);
    const cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 50);
    const buf = new Uint8Array(W * H * 4);
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(W, H);
    const prevColor = new THREE.Color();
    renderer.getClearColor(prevColor);
    const prevAlpha = renderer.getClearAlpha();
    for (const d of list) {
      const dog = createDog(d.id);
      dog.rotation.y = 0.5;
      for (let i = 0; i < 10; i++) dog.userData.update(0.05, {});
      sc.add(dog);
      const s = d.look?.size || 1;
      cam.position.set(0, 1.06 * s, 2.35 * s);
      cam.lookAt(0.23 * s, 0.93 * s, 0.2 * s);
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(sc, cam);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, buf);
      for (let y = 0; y < H; y++) img.data.set(buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      ctx.putImageData(img, 0, 0);
      out[d.id] = cv.toDataURL('image/png');
      sc.remove(dog);
    }
    renderer.setRenderTarget(null);
    renderer.setClearColor(prevColor, prevAlpha);
    rt.dispose();
  } catch (err) {
    console.warn('Portreti pasa nisu uspjeli:', err);
    renderer.setRenderTarget(null);
  }
  return out;
}
const audio = new Audio();
// mobitel i Safari: zvuk krene tek nakon prvog dodira, klika ili tipke
audio.otkljucajNaDodir();
let game = null;
let lobbyInfo = { players: [], dogs: [], lan: [], serverName: '' };
let joining = false;
// 'node' = Node server (LAN), 'cloud' = Cloudflare (server u pregledniku), 'static' = drugi statični hosting
let mode = 'node';
let playPanel = null;

const ui = new UI({
  onJoin: () => tryJoin(),
  onDogSelect: () => {
    audio.ui();
    natpisUlaza();
  },
  onDogs: (id, imena) => {
    pocetna.slozi();
    pocetna.odaberi(id);
    opisPsa(document.getElementById('pasOpis'), DOG_BY_ID[id], { napredak: ui.accountMode ? ui.dogProgress?.[id] : null, uIgri: id === 'moj' ? '' : imena });
    natpisUlaza();
  },
  onMojPas: () => mojPanel.open(),
});
// „Moj pas” iz ovog preglednika (s računa stiže u boot())
postaviMojPas(lokalniMojPas());
ui.portraits = makeDogPortraits();
ui.portretLika = stvoriPortrete(renderer, () => ultra.razina > 0);
ui.slikaVozila = stvoriSlikeVozila(renderer);
postaviStudio(renderer);
document.getElementById('statQuests').textContent = String(ALL_QUESTS.length);
document.getElementById('statAch').textContent = String(ACHIEVEMENTS.length);

const net = new Net();
const pocetna = new Pocetna({ scene, camera, world, onOdabir: (id) => ui.odaberiPsa(id) });
pocetna.upali();
document.getElementById('kakoOpen').addEventListener('click', () => document.getElementById('kakoModal').classList.remove('hidden'));
postaviDevPanel();

// oznaka „DEV” na vrhu ekrana dok je developerski lik na maksimumu
function devZnak(on) {
  let el = document.getElementById('devZnak');
  if (!on) return el?.remove();
  if (!el) {
    el = document.createElement('div');
    el.id = 'devZnak';
    el.textContent = '🛠️ DEV';
    (document.getElementById('dogBadge') || document.body).appendChild(el);
  }
}
// korisnički račun igrača: postavlja se u boot() kad se zna adresa Workera
let racun = null;
let racunPanel = null;
let accounts = false; // treba li za igru račun (server provjerava prijavu)
let leaveReason = '';
let joinSeq = 0;
// ponovno spajanje bez izlaska iz igre (mobitel u pozadini, slab signal)
let resume = null; // { until, tries, timer, name, dogId, moj }
let lastJoin = null; // { name, dogId, moj, nastavak }
const RESUME_MS = 100000; // malo kraće od AWAY_MS na serveru

function takenList() {
  // „Moj pas” je svakome svoj, pa nikad nije zauzet
  return (lobbyInfo.players || []).filter((p) => p.dogId !== 'moj').map((p) => ({ dogId: p.dogId, name: p.name }));
}

// „Moj pas”: izrada iz fotografija i izgled s računa
const mojPanel = new MojPasPanel({ racun: null, onSaved: (iz) => primijeniMojPas(iz, true) });
function primijeniMojPas(iz, odaberi = false) {
  postaviMojPas(iz);
  try {
    const p = makeDogPortraits([DOG_BY_ID.moj]);
    if (p.moj) ui.portraits.moj = p.moj;
  } catch {
    /* bez portreta */
  }
  if (odaberi && iz) ui.selectedDog = 'moj';
  ui.renderDogs(takenList());
}
async function ucitajMojPasSRacuna(odaberi = false) {
  if (!racun?.signedIn) return;
  const iz = await mojPanel.ucitaj();
  if (iz && JSON.stringify(iz) !== JSON.stringify(DOG_BY_ID.moj.izgled || null)) primijeniMojPas(iz, odaberi);
}

// udomljen pas iz skloništa (kod upisan u igri) postaje „Moj pas”
net.on('mojpas_nov', (iz) => primijeniMojPas(iz));

function refreshLobby() {
  // server bez računa (Node, za kućnu igru) → staro upisivanje imena
  const acc = accounts && lobbyInfo.racuni !== false;
  ui.accountMode = acc;
  // Zajednica je uz račun (⚙️ Račun); stari zaseban gumb samo bez računa
  document.body.classList.toggle('racuni', acc);
  document.getElementById('nameWrap').classList.toggle('hidden', acc);
  document.getElementById('racunBox').classList.toggle('hidden', !acc);
  if (acc && racun) ui.el.playerName.value = racun.ime;
  if (!joining && !game) ui.slobodanPas(takenList());
  ui.renderDogs(takenList());
  const n = (lobbyInfo.players || []).length;
  ui.setServerState('ok', n === 0 ? 'server · nitko online' : `server · ${n}${lobbyInfo.najvise ? '/' + lobbyInfo.najvise : ''} online`);
  if (mode === 'node') ui.setLanInfo(lobbyInfo.lan, lobbyInfo.serverName);
  else if (lobbyInfo.mode === 'browser') {
    ui.el.lanInfo.innerHTML = `Svijet: <b></b>`;
    ui.el.lanInfo.querySelector('b').textContent = lobbyInfo.serverName || '';
  } else ui.el.lanInfo.textContent = 'Igraj na svom serveru, upiši kod prijatelja ili odaberi javni server.';
}

// tko već ima napredak s tim psom, nastavlja; ostali tek ulaze
function natpisUlaza() {
  pocetna.ulazi = false;
  if (!joining) ui.el.joinBtn.textContent = ui.dogProgress?.[ui.selectedDog]?.started && ui.accountMode ? 'Nastavi igru' : 'Uđi u Brod';
}

function resetJoinBtn() {
  joining = false;
  natpisUlaza();
  ui.refreshJoinState();
}

function cekajLobby() {
  return new Promise((resolve) => {
    const gotovo = () => {
      clearTimeout(rok);
      net.off('lobby', gotovo);
      resolve();
    };
    const rok = setTimeout(gotovo, 8000);
    net.on('lobby', gotovo);
  });
}

// „Uđi u Brod” je dovoljan jedan klik: ako server još ne radi, ovdje se pokrene ili se spoji na upisani kod
async function osigurajServer() {
  if (net.connected) return true;
  if (!playPanel) return false;
  const stigao = cekajLobby();
  await playPanel.osiguraj();
  if (net.connected) await stigao;
  return net.connected;
}

let krajIgre = null; // spremanje napretka nakon izlaska iz igre
async function tryJoin() {
  if (joining) return;
  if (!net.connected && !playPanel) {
    ui.showError(mode === 'node' ? 'Veza sa serverom nije aktivna. Osvježi stranicu ili pokreni start.bat.' : 'Igra se još učitava. Probaj opet za koju sekundu.');
    return;
  }
  const acc = ui.accountMode;
  if (acc && !racun?.signedIn) {
    ui.showError('Prijavi se ili napravi račun, pa krećemo.');
    // tko još nema račun, ne mora ga ni otvoriti
    if (!document.getElementById('probaBox').classList.contains('hidden')) {
      const g = document.createElement('button');
      g.type = 'button';
      g.classList.add('miniBtn', 'main');
      g.textContent = '🐾 Igraj bez računa';
      g.onclick = isprobaj;
      ui.el.lobbyError.append(' ', g);
    } else document.getElementById('racunIme')?.focus();
    return;
  }
  const name = acc ? racun.ime : ui.el.playerName.value.trim();
  const dogId = ui.selectedDog;
  if (!name) {
    ui.showError('Upiši svoje ime.');
    return;
  }
  if (!dogId) {
    ui.showError('Odaberi psa.');
    return;
  }
  if (dogId === 'moj' && !DOG_BY_ID.moj.izgled) {
    mojPanel.open();
    return;
  }
  const moj = dogId === 'moj' ? DOG_BY_ID.moj.izgled : null;
  if (!net.connected) {
    joining = true;
    ui.el.joinBtn.disabled = true;
    ui.el.joinBtn.textContent = 'Pokrećem igru…';
    ui.showError('');
    audio.init(); // zvuk se smije uključiti samo dok traje klik
    const ima = await osigurajServer();
    resetJoinBtn();
    if (!ima) {
      ui.showError('Server se nije pokrenuo ili spojio. Poruka je iznad, u kutiji servera.');
      return;
    }
  }
  if (!acc && takenList().some((t) => t.dogId === dogId)) {
    ui.showError('Taj pas je već zauzet. Odaberi drugog.');
    return;
  }
  joining = true;
  ui.el.joinBtn.disabled = true;
  ui.el.joinBtn.textContent = 'Ulazim u Brod…';
  pocetna.ulazi = true;
  ui.showError('');
  audio.init();
  try {
    if (!acc) localStorage.setItem('bs_name', name);
    localStorage.setItem('bs_dog', dogId);
  } catch {
    /* privatni način rada */
  }
  lastJoin = { name, dogId, moj, nastavak: '' };
  if (!acc) {
    net.join(name, dogId, ui.el.serverPassword?.value || '', '', moj);
    return;
  }
  // s računom: preuzmi napredak psa s računa i ulaznicu za ovaj server
  const seq = ++joinSeq;
  ui.el.joinBtn.textContent = 'Učitavam tvoj napredak…';
  try {
    await krajIgre;
    const start = await racun.startGame(dogId, lobbyInfo.room || '');
    if (seq !== joinSeq || !joining) return;
    ui.el.joinBtn.textContent = 'Ulazim u Brod…';
    lastJoin.bezPosluzitelja = !!start.bezPosluzitelja;
    net.join(start.ime || name, dogId, ui.el.serverPassword?.value || '', start.ulaznica, moj);
  } catch (err) {
    if (seq !== joinSeq) return;
    racun.game = null;
    resetJoinBtn();
    ui.showError(err.message || 'Ne mogu učitati napredak s računa.', err.nedostupan ? null : err);
    audio.error();
  }
}

net.on('lobby', (m) => {
  lobbyInfo = m;
  ui.setPasswordNeeded(m.password);
  if (joining && !ui.accountMode) {
    // ako je odabrani pas u međuvremenu zauzet
    if (takenList().some((t) => t.dogId === ui.selectedDog)) {
      joining = false;
      natpisUlaza();
      ui.showError('Pas je u međuvremenu zauzet. Odaberi drugog.');
    }
  }
  refreshLobby();
});

net.on('join_error', (m) => {
  if (resume) {
    endResume(m.reason || 'Ne mogu se vratiti u igru.');
    return;
  }
  joinSeq++;
  if (racun?.game) racun.endGame();
  // prijava je istekla: pokaži obrazac za prijavu
  if (m.racun) racunPanel?.refresh();
  joining = false;
  natpisUlaza();
  ui.showError(m.reason || 'Ne mogu ući u igru.', m.reason && /lozink|zauzet|već igra|pun/i.test(m.izvorno || m.reason) ? null : new Error(m.reason || 'join_error'));
  if (/pun|kasni/i.test(m.izvorno || m.reason || '') && playPanel) {
    playPanel.ponudiSvoj(ui.el.lobbyError);
    playPanel.ucitajJavne();
  }
  ui.refreshJoinState();
  audio.error();
});

net.on('odjavljen', (m) => {
  leaveReason = m.reason || '';
});

net.on('racun_drugdje', (m) => {
  ui.toast({ icon: '⚠️', title: 'Napredak se ovdje više ne sprema', text: m.text || 'S ovim psom tvog računa igra se na drugom mjestu.', ms: 15000 });
  ui.addChat({ sys: true, text: '⚠️ ' + (m.text || 'S ovim psom tvog računa igra se na drugom mjestu.') });
});

net.on('racun_ceka', () => ui.toast({ icon: '💤', title: 'Poslužitelj se odmara', text: PORUKE_BEZ.ceka, ms: 12000 }));
net.on('racun_granica', (m) => ui.toast({ icon: '⏳', title: 'Napredak čeka provjeru', text: m.text, ms: 12000 }));
net.on('racun_opet', () => ui.toast({ icon: '✅', title: 'Napredak je na računu', text: PORUKE_BEZ.opet, ms: 6000 }));

net.on('joined', (m) => {
  if (lastJoin) lastJoin.nastavak = m.nastavak || '';
  if (resume && game && m.you?.dogId === game.dogId) {
    finishResume(m);
    return;
  }
  joining = false;
  natpisUlaza();
  if (game) game.dispose();
  // s računom: napredak i Šapa po šapa dolaze s računa, ne sa servera
  const viaRacun = !!(m.racuni && racun?.game && racun.game.dogId === m.you.dogId);
  if (!viaRacun && racun?.game) racun.endGame();
  let progress = viaRacun ? racun.game.data : m.progress;
  // developerski lik na maksimumu: napredak samo na ovom uređaju (ne na računu ni serveru).
  // S pravim psom developer ulazi kao i svi ostali.
  const dev = devMax();
  if (dev) progress = devUlaz(m.you.dogId);
  else if (progress) delete progress.dev; // samo napredak na maksimumu smije nositi tu oznaku
  if (viaRacun && !dev && m.stari?.data) {
    // stari napredak ovog psa s ovog svijeta (prije računa): prenesi ga na račun
    const dog = DOG_BY_ID[m.you.dogId]?.name || 'psa';
    const ok = !progress || window.confirm(`Na ovom svijetu postoji stari napredak psa ${dog} (igrač ${m.stari.name}). Prenijeti ga na tvoj račun? Napredak tog psa koji sada imaš na računu bit će zamijenjen.`);
    if (ok) {
      progress = m.stari.data;
      racun.game.data = progress;
      racun.game.prijenos = true;
      net.send({ t: 'stari_preuzet' });
    }
  }
  otvoriSvijet();
  pocetna.ugasi();
  try {
  game = new Game({
    scene,
    camera,
    canvas,
    world,
    worlds: { brod: world, poloj: polojWorld, ramarin: ramarinWorld, vinogorje: vinogorjeWorld, katakombe: katakombeWorld, labirint: labirintWorld, ...tamniceWorlds, dilj: diljWorld, papuk: papukWorld, divljina: divljinaWorld, sklonista: sklonistaWorld, gajna: gajnaWorld, stribor: striborWorld, basne: basneWorld, zagreb: zagrebWorld, predvorje: predvorjeWorld, pohod: pohodWorld },
    ui,
    audio,
    net,
    dogId: m.you.dogId,
    playerName: m.you.name,
    progress,
    spawnPoint: { x: m.you.x, y: m.you.y, z: m.you.z, ry: m.you.ry },
    selfId: m.you.id,
    players: m.players,
    rewards: dev ? [] : viaRacun ? racun.bridge.pending : m.rewards || [],
    cloudBase: mode === 'cloud' ? '' : CONFIG.cloudUrl || CONFIG.racunUrl || '',
    javno: !!m.javno,
    linked: dev ? false : viaRacun ? racun.bridge.linked : !!m.linked,
  });
  } catch (err) {
    // bez ovoga bi gumb samo ostao „Uđi u Brod” i ništa se ne bi dogodilo
    game = null;
    pocetna.upali();
    net.leave();
    racun?.endGame();
    ui.showError('Igra se nije uspjela pokrenuti. Osvježi stranicu i probaj ponovno.', err);
    return;
  }
  devZnak(dev);
  if (dev) {
    ui.toast({ icon: '🛠️', title: 'Developerski lik', text: 'Sve je otključano i na maksimumu. Napredak se ne sprema na račun, samo na ovaj uređaj.', ms: 7000 });
  } else if (viaRacun) {
    // odmah spremi (npr. preneseni stari napredak) i pokreni vezu sa Šapa po šapa
    if (progress) racun.save(game.progress);
    racun.startBridge();
    if (lastJoin?.bezPosluzitelja) ui.toast({ icon: '💤', title: 'Poslužitelj se odmara', text: PORUKE_BEZ.ceka, ms: 12000 });
  }
  platform.attach(game);
  ui.hideLobby();
  if (usporedi(lobbyInfo?.version, net.verzija) < 0) game.ui.toast({ icon: '🕰️', title: 'Domaćin ima stariju verziju', text: naMomJeziku(PORUKE.domacinStari), ms: 12000 });
  ui.setCamHint(false);
  try {
    if (platform.touchEnabled()) throw new Error('dodir');
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  } catch {
    /* bez pointer locka igra radi s povlačenjem miša */
  }
});

// ---------------------------------------------------------------- povratak nakon pukle veze
const resumeEl = document.createElement('div');
resumeEl.id = 'resumeBanner';
resumeEl.className = 'hidden';
document.getElementById('hud')?.appendChild(resumeEl);

// server prelazi na novu verziju: odbrojavanje dok veza još radi, a kad se zatvori, povratak
let zauzet = { z: false, t: 0 }; // što je serveru zadnje javljeno
const najava = new Najava();
net.on('nadogradnja', (m) => najava.primi(m));

// Igra je starija od servera na koji se vraća: otvori stranicu ponovno, pa je i ona nova.
async function vratiSeSNovom() {
  resumeEl.innerHTML = '✨ <b>Učitavam novu verziju igre.</b> <span>Odmah se vraćaš na isti server.</span>';
  resumeEl.classList.remove('hidden');
  resume = { until: Infinity, tries: 0, timer: null, busy: true }; // dok se sprema, ništa drugo se ne spaja
  const spremljeno = await Promise.resolve(game.spremiOdmah()).catch(() => false);
  if (!resume) return; // igrač je u međuvremenu sam izašao na početni ekran
  resume = null;
  // napredak koji nije stigao na račun ostaje na uređaju, ali tada je sigurnije ne otvarati stranicu
  if (spremljeno === false || !zapamtiPovratak({ kod: playPanel.joinedRoom, javni: playPanel.naJavnom, pas: lastJoin.dogId })) return startResume();
  await spremiPrijeOdlaska();
  location.reload();
}

/** Nakon ponovnog otvaranja: spoji se na isti server i uđi s istim psom, bez klika. */
async function nastaviNakonNadogradnje(p) {
  const zaslon = document.createElement('div');
  zaslon.id = 'povratakZaslon';
  zaslon.innerHTML = '<b>✨ Igra ima novu verziju</b><span>Vraćam te na isti server, s istim psom. Napredak je spremljen.</span>';
  const g = document.createElement('button');
  g.type = 'button';
  g.className = 'miniBtn';
  g.textContent = 'Ostani na početnom ekranu';
  let odustao = false;
  g.onclick = () => {
    odustao = true;
    zaslon.remove();
  };
  zaslon.append(g);
  document.body.append(zaslon);
  try {
    await spojiOpet(p, () => odustao);
    const rok = Date.now() + 30000;
    while (joining && !odustao && Date.now() < rok) await new Promise((r) => setTimeout(r, 200));
  } finally {
    zaslon.remove(); // ušao je, ili početni ekran kaže što ne valja
  }
}

async function spojiOpet({ kod, javni, pas }, odustao) {
  if (DOG_BY_ID[pas] && (pas !== 'moj' || DOG_BY_ID.moj.izgled)) ui.odaberiPsa(pas);
  const rok = Date.now() + RESUME_MS;
  while (!net.connected && Date.now() < rok) {
    if (odustao() || playPanel.bh || joining || game) return; // igrač je odabrao nešto drugo
    const lobby = cekajLobby();
    await playPanel.vrati(kod, javni);
    if (net.connected) await lobby;
    else await new Promise((r) => setTimeout(r, 2000));
  }
  if (!odustao() && net.connected && playPanel.joinedRoom === kod && !game) await tryJoin();
}

function canResume(kind) {
  if (!game || !lastJoin || leaveReason) return false;
  if (kind === 'ws') return mode === 'node';
  if (kind === 'rtc') return !!(playPanel?.joinedRoom && playPanel.env?.base);
  return false;
}

function startResume() {
  resume = { until: Date.now() + RESUME_MS, tries: 0, timer: null, busy: false };
  resumeEl.innerHTML = najava.prelazi
    ? '✨ <b>Server prelazi na novu verziju.</b> <span>Za nekoliko sekundi opet si u igri.</span>'
    : '📶 <b>Veza je pukla.</b> <span>Spajam ponovno… igra te čeka.</span>';
  resumeEl.classList.remove('hidden');
  tryResume();
}

async function tryResume() {
  if (!resume || resume.busy) return;
  if (Date.now() > resume.until) return endResume();
  // u pozadini (druga aplikacija) ne trošimo bateriju: pokušaj čim se igra opet vidi
  if (document.hidden) {
    resume.timer = setTimeout(tryResume, 1500);
    return;
  }
  resume.busy = true;
  resume.tries++;
  try {
    if (!net.connected) {
      if (mode === 'node') await net.connect();
      else net.attach(await spojiNaSobu(playPanel.env.base, playPanel.joinedRoom, 12000), 'rtc');
    }
    if (!resume) return;
    let ulaznica = '';
    if (ui.accountMode && racun?.signedIn) ulaznica = await racun.ticket(lobbyInfo.room || playPanel?.joinedRoom || '');
    if (!resume) return;
    net.join(lastJoin.name, lastJoin.dogId, ui.el.serverPassword?.value || '', ulaznica, lastJoin.moj, lastJoin.nastavak);
    // odgovor ('joined' ili 'join_error') završava povratak; ako ne stigne, pokušaj ponovno
    resume.timer = setTimeout(() => {
      if (!resume) return;
      resume.busy = false;
      tryResume();
    }, 8000);
  } catch {
    if (!resume) return;
    resume.busy = false;
    resume.timer = setTimeout(tryResume, Math.min(8000, 1500 * resume.tries));
  }
}

function finishResume(m) {
  clearTimeout(resume?.timer);
  resume = null;
  najava.zaboravi();
  resumeEl.classList.add('hidden');
  game.povratakVeze(m);
  game.postaviJavno(m.javno);
  ui.toast({ icon: '📶', title: 'Opet si u igri', text: m.resumed ? 'Veza je vraćena, sve je kako si {ostavio|ostavila}.' : 'Veza je vraćena.' });
}

// Domaćin na mobitelu ode u drugu aplikaciju: njegov server tada stoji. Reci zašto se psi ne miču.
setInterval(() => {
  if (resume || !game) return;
  const z = !!game.moci?.neDiraj;
  if (z !== zauzet.z || Date.now() - zauzet.t > 10000) {
    zauzet = { z, t: Date.now() };
    net.send({ t: 'zauzet', z });
  }
  if (najava.jos) {
    resumeEl.innerHTML = `✨ <b>Nova verzija igre za ${najava.jos} s.</b> <span>Server se nakratko gasi, a ti se vraćaš automatski.</span>`;
    resumeEl.classList.remove('hidden');
    return;
  }
  const ceka = net.kind === 'rtc' && net.connected && (net.link?.tisina?.() || 0) > 4000;
  if (ceka) resumeEl.innerHTML = '⏸️ <b>Domaćin se ne javlja.</b> <span>Možda je u drugoj aplikaciji. Igra ga čeka.</span>';
  resumeEl.classList.toggle('hidden', !ceka);
}, 1000);

function endResume(reason = '') {
  clearTimeout(resume?.timer);
  resume = null;
  resumeEl.classList.add('hidden');
  if (reason) leaveReason = reason;
  goToLobby({ kind: net.kind });
}

net.on('disconnected', (m) => {
  if (resume) {
    // veza je pukla usred pokušaja: probaj ponovno
    resume.busy = false;
    clearTimeout(resume.timer);
    resume.timer = setTimeout(tryResume, 1500);
    return;
  }
  if (canResume(m?.kind)) {
    if (najava.prelazi && najava.v !== net.verzija && mode === 'cloud') vratiSeSNovom();
    else startResume();
    return;
  }
  goToLobby(m);
});

// pravi izlazak (zatvorena kartica): server odmah oslobađa psa
window.addEventListener('pagehide', (e) => {
  if (!e.persisted && game && net.connected) net.leave();
});

// igra je mogla stati u bilo kojem kraju: iza početnog ekrana opet je Trg
function svijetBroda() {
  for (const w of [polojWorld, ramarinWorld, vinogorjeWorld, katakombeWorld, labirintWorld, ...Object.values(tamniceWorlds), diljWorld, papukWorld, divljinaWorld, sklonistaWorld, gajnaWorld, striborWorld, basneWorld, zagrebWorld, predvorjeWorld, pohodWorld]) w.root.visible = false;
  world.root.visible = true;
  scene.fog = new THREE.Fog(world.fog.color, world.fog.near, world.fog.far);
  world.skyRig.zadanaTama = null;
  world.skyRig.setMood('day');
  world.skyRig.setHorizon(world.fog.color);
}

function goToLobby(m) {
  najava.zaboravi();
  game?.dispose();
  game = null;
  devZnak(false);
  joinSeq++;
  // idući ulazak čeka da se ovaj napredak spremi, inače bi krenuo sa starim
  krajIgre = Promise.resolve(racun?.endGame()).then(() => racunPanel?.refresh()).catch(() => {});
  if (m?.namjerno) net.odlazak();
  platform.detach();
  joining = false;
  svijetBroda();
  pocetna.upali();
  ui.showLobby();
  if (m?.namjerno) {
    leaveReason = '';
    ui.showError('');
    natpisUlaza();
    lobbyInfo = { players: [], dogs: [], lan: [], serverName: '' };
    refreshLobby();
    if (mode === 'node') {
      net.connect().then(
        () => ui.setServerState('ok', 'server pronađen'),
        () => ui.setServerState('bad', 'server nije dostupan')
      );
    } else if (playPanel?.bh) ui.setServerState('ok', 'tvoj server radi');
    else ui.setServerState('', 'spremno');
    return;
  }
  ui.setServerState('bad', 'veza prekinuta');
  ui.showError(
    leaveReason ||
    (m?.kind === 'rtc'
      ? 'Veza sa serverom je prekinuta. Možda ga je domaćin ugasio. Spoji se ponovno ili odaberi drugi server.'
      : 'Veza sa serverom je prekinuta. Provjeri je li server još pokrenut, pa osvježi stranicu.')
  );
  leaveReason = '';
  natpisUlaza();
  lobbyInfo = { players: [], dogs: [], lan: [], serverName: '' };
  refreshLobby();
  if (mode !== 'node') ui.setServerState('bad', 'veza prekinuta');
  // veza još radi (server je samo odbio povratak): osvježi popis pasa u lobbyju
  if (net.connected) {
    ui.setServerState('ok', 'server pronađen');
    net.send({ t: 'hello' });
  }
}

ukljuciDodir();
const platform = new Platform({ renderer, ui, slika, ultra, skyRig: world.skyRig });
platform.uRacun = uRacun;
platform.naPocetnu = naPocetnu;
platform.report = new Report({
  ui,
  getGame: () => game,
  getPlatform: () => platform,
  snimi: () =>
    snimi({
      scena: canvas,
      crtaj,
      igra: game,
      ui,
      imena: [game?.playerName, racun?.ime, ui.el.playerName.value, ...(game?.serverPlayers || []).map((p) => p.name), ...[...(game?.remotes?.values() || [])].map((r) => r.name), ...(lobbyInfo.players || []).map((p) => p.name)],
    }),
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------- izgubljena slika
// Mobitel zna oduzeti grafiku igri u pozadini. Three.js je sam vrati; ako ne uspije, ponudi osvježavanje.
const slikaStala = document.createElement('div');
slikaStala.id = 'slikaStala';
slikaStala.className = 'hidden';
slikaStala.innerHTML = '<b>🐾 Vraćam sliku…</b><button type="button" class="dlgBtn primary hidden">Osvježi igru</button>';
document.body.appendChild(slikaStala);
slikaStala.querySelector('button').addEventListener('click', () => {
  dozvoliOdlazak();
  location.reload();
});
let slikaTimer = null;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  game?.spremiOdmah();
  slikaStala.classList.remove('hidden');
  clearTimeout(slikaTimer);
  slikaTimer = setTimeout(() => slikaStala.querySelector('button').classList.remove('hidden'), 6000);
});
canvas.addEventListener('webglcontextrestored', () => {
  // platna s teksturama su sada prazna: prvo se nacrtaju natrag, a dotad se ne crta ništa
  vratiPlatna().then(() => {
    clearTimeout(slikaTimer);
    slikaStala.classList.add('hidden');
    slikaStala.querySelector('button').classList.add('hidden');
  });
  slika?.oslobodi?.();
  platform.applyGfx();
  world.skyRig?.osvjezi?.(true);
});

// ---------------------------------------------------------------- pokretanje
// Račun se sada ne može otvoriti (kvar, potrošena kvota, previše novih s iste mreže): igra ide bez njega.
// Napredak ostaje u svijetu na uređaju, a nakon prijave igra ponudi da ga prenese na račun.
function igrajBezRacuna(poruka = PORUKE_BEZ.igrajBez) {
  racun = null;
  accounts = false;
  net.racun = null;
  mojPanel.racun = null;
  if (playPanel) playPanel.env.racunBase = '';
  refreshLobby();
  ui.refreshJoinState();
  ui.showError(poruka);
  if (poruka) ui.el.playerName.focus();
}

// Igra bez računa na svom uređaju. Do kraja otvorene stranice nema povratka na račun: „Napravi račun”
// iz izbornika sprema napredak i ponovno otvara početni ekran.
let proba = false;
async function isprobaj() {
  if (joining || proba) return;
  if (!playPanel) return void ui.showError('Igra se još učitava. Probaj opet za koju sekundu.');
  proba = true;
  audio.init(); // zvuk se smije uključiti samo dok traje klik
  ui.showError('');
  try {
    const svijet = await pripremiProbu();
    await playPanel.zaProbu(svijet);
    igrajBezRacuna('');
    ui.el.playerName.value = imeProbe(svijet);
  } catch (err) {
    // privatni način: preglednik ne da spremati, pa bi se napredak izgubio
    proba = false;
    ui.showError('Ovaj preglednik ne dopušta spremanje na uređaj, pa proba ne radi. Napravi račun ili otvori igru u običnom prozoru.', err);
    return;
  }
  document.body.classList.add('proba');
  ui.refreshJoinState();
  tryJoin();
}

const PODSJETNIK_MS = 25 * 60_000;
let podsjetio = 0;
setInterval(() => {
  // prvi put nakon prvog riješenog zadatka, kad napredak već nešto vrijedi
  if (!proba || !game?.progress || (podsjetio && Date.now() - podsjetio < PODSJETNIK_MS)) return;
  if (!progressSummary(game.dogId, { data: game.progress }).questsDone) return;
  podsjetio = Date.now();
  ui.toast({ icon: '👤', title: 'Sačuvaj napredak', text: 'Zasad je samo na ovom uređaju. Otvori izbornik ☰ i odaberi „Napravi račun”.', ms: 10000 });
}, 5000);

async function uRacun() {
  await napustiProbu('?racun=novi');
}

async function spremiPrijeOdlaska() {
  game?.spremiNaOdlasku();
  await new Promise((ok) => setTimeout(ok, 50)); // poruka do servera u ovoj kartici
  await playPanel?.bh?.flush();
  dozvoliOdlazak();
}

async function napustiProbu(upit) {
  await spremiPrijeOdlaska();
  location.assign(location.pathname + upit);
}

// F5 i Ctrl+R usred igre: prvo pitaj
const osvOstani = document.getElementById('osvOstani');
cuvajOdOsvjezavanja({
  uIgri: () => !!game,
  imaGoste: () => (playPanel?.bh?.guestCount || 0) > (game ? 1 : 0), // i domaćin je u popisu dok igra
  otvoreno: () => !document.getElementById('osvjeziModal').classList.contains('hidden'),
  sakrij: () => ui.closeModal('osvjeziModal'),
  pokazi: (gosti) => {
    game.pustiSve();
    document.getElementById('osvGosti').classList.toggle('hidden', !gosti);
    ui.showModal('osvjeziModal');
    osvOstani.focus();
  },
});
osvOstani.addEventListener('click', () => ui.closeModal('osvjeziModal'));
document.getElementById('osvIzadi').addEventListener('click', async () => {
  await spremiPrijeOdlaska().catch(() => dozvoliOdlazak());
  location.reload();
});

// Igrač sam izlazi na početni ekran. Njegov server radi dalje, pa prijatelji mogu nastaviti igrati.
function naPocetnu() {
  if (!game) return;
  const usred = game.region === 'pohod' || game.moci?.natjecanje();
  if (usred && !window.confirm('Usred igre si. Ako sada izađeš, ovaj pokušaj se prekida. Izaći na početni ekran?')) return;
  ui.closeAllModals();
  document.exitPointerLock?.();
  // proba nema povratka na račun bez ponovnog otvaranja stranice
  if (proba) return void napustiProbu('');
  clearTimeout(resume?.timer);
  resume = null;
  resumeEl.classList.add('hidden');
  goToLobby({ namjerno: true });
}

async function boot() {
  // zapamti ime i psa s prošlog puta (ili ?pas=roxy iz Šapa po šapa)
  try {
    const qs = new URLSearchParams(location.search);
    const savedName = localStorage.getItem('bs_name');
    if (savedName) ui.el.playerName.value = savedName;
    const wanted = qs.get('pas') || localStorage.getItem('bs_dog');
    if (wanted && DOG_BY_ID[wanted] && (wanted !== 'moj' || DOG_BY_ID.moj.izgled)) ui.selectedDog = wanted;
  } catch {
    /* ignore */
  }
  ui.selectedDog ||= 'roxy'; // netko uvijek stoji naprijed, izbor je na jedan klik
  ui.renderDogs([]);
  ui.setServerState('', 'povezivanje…');
  // preglednik unutar Facebooka i sličnih aplikacija: nema cijelog zaslona, a prijava se pamti samo ondje
  document.getElementById('uAplikaciji').classList.toggle('hidden', !uAplikaciji(navigator.userAgent));
  requestAnimationFrame(animate);

  // Tko poslužuje igru? Node server, Cloudflare Worker ili obični statični hosting.
  const { status, odmaraSe } = await stanjePosluzitelja();
  if (status?.game === 'brodske-sape' && status.mode !== 'cloud') mode = 'node';
  else mode = status?.mode === 'cloud' ? 'cloud' : 'static';
  const cloudBase = mode === 'cloud' ? location.origin : CONFIG.cloudUrl || '';
  // na sporoj mreži stranica zna raditi sa starijom verzijom dok se nova skida (sw.js)
  const version = document.documentElement.dataset.verzija || status?.version || '';
  net.verzija = version;
  if (mode === 'cloud') {
    const javi = () => ui.toast({ icon: '✨', title: 'Nova verzija', text: naMomJeziku(PORUKE.izasla), ms: 15000 });
    const zadnja = status?.version || version;
    if (usporedi(zadnja, version) > 0) javi();
    pratiVerziju({
      moja: zadnja,
      dohvati: async () => (await (await fetch('/api/status', { cache: 'no-store' })).json()).version,
      javi,
    });
  }

  // Korisnički računi samo na službenoj adresi: stranicu s druge adrese poslužuje tuđe računalo, pa se
  // na njoj ne traži lozinka i ne ostaje stara prijava. Isto pravilo ima i Worker (naSluzbenojAdresi).
  let racunBase = mode === 'cloud' ? location.origin : '';
  if (!racunBase) zaboraviPrijavu();
  if (racunBase) racun = new Racun(racunBase);
  // Poslužitelj ne odgovara, a igrač nije prijavljen: igra bez računa. Napredak ostaje u svijetu na
  // uređaju, a nakon prijave igra ponudi da ga prenese na račun.
  if (odmaraSe && racun && !racun.signedIn) {
    racun = null;
    racunBase = '';
    ui.showError(PORUKE_BEZ.bezRacuna);
  }
  accounts = !!racunBase;
  if (accounts) {
    racun.pitaj = pitajKojiNapredak;
    net.racun = racun;
    racun.net = net; // poruke računa (igra se drugdje, kod za aplikaciju, nove nagrade) idu kroz igru
    racunPanel = new RacunPanel({ racun, ui, onChange: () => refreshLobby(), googleClientId: status?.googleClientId || CONFIG.googleClientId, onMojPas: () => ucitajMojPasSRacuna(true), onBezRacuna: () => igrajBezRacuna(), onProba: mode === 'cloud' ? isprobaj : null });
    racunPanel.init();
    mojPanel.racun = racun;
    // nakon prijave (ili odmah, ako je igrač već prijavljen) dohvati svog psa s računa
    let bio = racun.signedIn;
    racun.onChange(() => {
      if (racun.signedIn && !bio) ucitajMojPasSRacuna();
      bio = racun.signedIn;
    });
    ucitajMojPasSRacuna();
  }
  refreshLobby();

  // i na tuđem serveru zahvale dolaze sa službene adrese
  new Zahvale({ base: racunBase || CONFIG.racunUrl, sluzbena: mode === 'cloud', world, getGame: () => game }).ucitaj();

  Object.assign(platform.report, { base: cloudBase || CONFIG.reportUrl, version, mode });
  // autoru igre, a kod Node servera i onome tko ga je pokrenuo (data/greske.log)
  ukljuciSlanje({ baze: [...new Set([platform.report.base, mode === 'node' ? location.origin : ''])].filter(Boolean), kontekst: () => platform.report.context() });

  new Zajednica({ base: cloudBase, ui, getGame: () => game }).init(mode === 'cloud' ? status : null);

  if (mode === 'node') {
    try {
      await net.connect();
      ui.setServerState('ok', 'server pronađen');
    } catch (err) {
      ui.setServerState('bad', 'server nije dostupan');
      ui.showError(err.message + ' Pokreni start.bat (ili "node server.mjs") i osvježi stranicu.');
    }
    return;
  }
  ui.el.lanInfo.textContent = 'Igraj na svom serveru, upiši kod prijatelja ili odaberi javni server.';
  playPanel = new PlayPanel({ net, ui, env: { base: cloudBase, racunBase, lokalniRacun: () => (racun?.signedIn ? { racun: racun.state.id, ime: racun.ime } : null), googleClientId: status?.googleClientId || CONFIG.googleClientId }, version });
  const povratak = uzmiPovratak();
  await playPanel.init();
  if (povratak) nastaviNakonNadogradnje(povratak);
}

// visoka grafika ide kroz sloj slike, ostale crtaju izravno na zaslon
function crtaj() {
  if (vracaSe()) return;
  javiKameru(renderer, camera, game ? game.kameraCilj() : null);
  const sad = performance.now();
  game?.world?.prijeCrtanja?.(camera, platform.gfx || platform.settings.gfx, scene);
  daljina.setKvaliteta(platform.gfx || platform.settings.gfx);
  daljina.update((sad - zadnjaSlika) / 1000, game?.world?.root, camera);
  if (game) daljina.gasiLikove((sad - zadnjaSlika) / 1000, game.likovi(), camera);
  ultra.update((sad - zadnjaSlika) / 1000, game ? game.world : world, camera);
  zadnjaSlika = sad;
  // srednja grafika (mobitel): sjene se osvježe svaku drugu sliku, to je u gradu trećina posla
  const stedi = platform.gfx === 'medium';
  renderer.shadowMap.autoUpdate = !stedi;
  if (stedi && (rednaSlika = !rednaSlika)) renderer.shadowMap.needsUpdate = true;
  // Three.js podatke predmeta šalje grafici jednom po „slici”, a sjene broje kao dio sljedeće. Tko je
  // u međuvremenu dobio nove spremnike (kamenje kad ga je više od 32), ostao bi bez njih na slikama
  // bez sjena, i po zaslonu bi bljeskale velike krhotine. Zato svaka slika počinje novim brojem.
  renderer.info.render.frame++;
  if (slika && platform.slojSlike) slika.crtaj(scene, camera, world.skyRig);
  else renderer.render(scene, camera);
}

let last = performance.now();
let firstFrame = true;
let crtanoU = 0;
const IZA_PROZORA_MS = 125; // iza otvorenog prozora svijet se crta 8 puta u sekundi, da prozor radi glatko
function animate(now) {
  if (window.__brodPause) {
    // samo za automatske testove: test sam pomiče igru korak po korak
    last = now;
    requestAnimationFrame(animate);
    return;
  }
  // sljedeća slika se naruči odmah: greška ispod tada ne može zamrznuti igru
  requestAnimationFrame(animate);
  const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
  last = now;
  const t = now / 1000;
  const pocetak = performance.now();
  if (game) {
    cuvar.korak('igra', () => game.update(dt, t));
  } else {
    platform.update(dt);
    world.update(dt, t);
    pocetna.update(dt);
  }
  const prekriveno = !!game && ui.modalOpen;
  if (!prekriveno || now - crtanoU >= IZA_PROZORA_MS) {
    crtanoU = now;
    cuvar.korak('crtanje', crtaj);
  }
  if (prekriveno) platform.brzina.od = 0; // ne mjeri se dok se namjerno crta rjeđe
  else platform.mjeriBrzinu(now, performance.now() - pocetak);
  if (firstFrame) {
    firstFrame = false;
    setTimeout(() => ui.hideLoading(), 250);
  }
}

boot();

// za debug u konzoli
window.__brod = { crtaj, stanjePlatna, pocetna, slika, ultra, daljina, get racun() { return racun; }, platform, get game() { return game; }, get mode() { return mode; }, get playPanel() { return playPanel; }, world, polojWorld, ramarinWorld, vinogorjeWorld, katakombeWorld, labirintWorld, tamniceWorlds, diljWorld, papukWorld, divljinaWorld, gajnaWorld, striborWorld, basneWorld, predvorjeWorld, pohodWorld, ui, net, scene, camera, renderer, QUESTS: ALL_QUESTS, NPCS: ALL_NPCS };
