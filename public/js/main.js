// Ulazna točka: renderer, lobby, spajanje i glavna petlja.
import * as THREE from 'three';
import { createWorld } from './world.js';
import { createPolojWorld } from './poloj.js';
import { createRamarinWorld } from './ramarin.js';
import { UI } from './ui.js';
import { Net } from './net.js';
import { Audio } from './audio.js';
import { Game } from './game.js';
import { QUESTS, NPCS, ALL_QUESTS, ALL_NPCS } from './content.js';
import { CONFIG } from './config.js';
import { PlayPanel } from './lobbyhost.js';
import { Zajednica } from './community.js';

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
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 700);
camera.position.set(60, 34, 80);

const world = createWorld(scene);
const polojWorld = createPolojWorld(scene);
polojWorld.root.visible = false;
const ramarinWorld = createRamarinWorld(scene);
ramarinWorld.root.visible = false;
const audio = new Audio();
let game = null;
let lobbyInfo = { players: [], dogs: [], lan: [], serverName: '' };
let joining = false;
// 'node' = Node server (LAN), 'cloud' = Cloudflare (server u pregledniku), 'static' = drugi statični hosting
let mode = 'node';
let playPanel = null;

const ui = new UI({
  onJoin: () => tryJoin(),
  onDogSelect: () => ui.showError(''),
});

const net = new Net();

function takenList() {
  return (lobbyInfo.players || []).map((p) => ({ dogId: p.dogId, name: p.name }));
}

function refreshLobby() {
  ui.renderDogs(takenList());
  const n = (lobbyInfo.players || []).length;
  ui.setServerState('ok', n === 0 ? 'server · nitko online' : `server · ${n} online`);
  if (mode === 'node') ui.setLanInfo(lobbyInfo.lan, lobbyInfo.serverName);
  else if (lobbyInfo.mode === 'browser') {
    ui.el.lanInfo.innerHTML = `Svijet: <b></b>`;
    ui.el.lanInfo.querySelector('b').textContent = lobbyInfo.serverName || '';
  } else ui.el.lanInfo.textContent = 'Pokreni svoj server ili upiši kod sobe koji ti je poslao prijatelj.';
}

function tryJoin() {
  if (joining) return;
  if (!net.connected) {
    ui.showError(mode === 'node' ? 'Veza sa serverom nije aktivna. Osvježi stranicu ili pokreni start.bat.' : 'Prvo pokreni svoj server ili se spoji kodom sobe.');
    return;
  }
  const name = ui.el.playerName.value.trim();
  const dogId = ui.selectedDog;
  if (!name) {
    ui.showError('Upiši svoje ime.');
    return;
  }
  if (!dogId) {
    ui.showError('Odaberi psa.');
    return;
  }
  if (takenList().some((t) => t.dogId === dogId)) {
    ui.showError('Taj pas je već zauzet. Odaberi drugog.');
    return;
  }
  joining = true;
  ui.el.joinBtn.disabled = true;
  ui.el.joinBtn.textContent = 'Ulazim u Brod…';
  ui.showError('');
  audio.init();
  try {
    localStorage.setItem('bs_name', name);
    localStorage.setItem('bs_dog', dogId);
  } catch {
    /* privatni način rada */
  }
  net.join(name, dogId, ui.el.serverPassword?.value || '');
}

net.on('lobby', (m) => {
  lobbyInfo = m;
  ui.setPasswordNeeded(m.password);
  if (joining) {
    // ako je odabrani pas u međuvremenu zauzet
    if (takenList().some((t) => t.dogId === ui.selectedDog)) {
      joining = false;
      ui.el.joinBtn.textContent = 'Uđi u Brod 🐾';
      ui.showError('Pas je u međuvremenu zauzet. Odaberi drugog.');
    }
  }
  refreshLobby();
});

net.on('join_error', (m) => {
  joining = false;
  ui.el.joinBtn.textContent = 'Uđi u Brod 🐾';
  ui.showError(m.reason || 'Ne mogu ući u igru.');
  ui.refreshJoinState();
  audio.error();
});

net.on('joined', (m) => {
  joining = false;
  ui.el.joinBtn.textContent = 'Uđi u Brod 🐾';
  if (game) game.dispose();
  game = new Game({
    scene,
    camera,
    canvas,
    world,
    worlds: { brod: world, poloj: polojWorld, ramarin: ramarinWorld },
    ui,
    audio,
    net,
    dogId: m.you.dogId,
    playerName: m.you.name,
    progress: m.progress,
    spawnPoint: { x: m.you.x, y: m.you.y, z: m.you.z, ry: m.you.ry },
    selfId: m.you.id,
    players: m.players,
    rewards: m.rewards || [],
    linked: !!m.linked,
  });
  ui.hideLobby();
  ui.setCamHint(false);
  try {
    const p = canvas.requestPointerLock?.();
    if (p && p.catch) p.catch(() => {});
  } catch {
    /* bez pointer locka igra radi s povlačenjem miša */
  }
});

net.on('disconnected', (m) => {
  game?.dispose();
  game = null;
  joining = false;
  ui.showLobby();
  ui.setServerState('bad', 'veza prekinuta');
  ui.showError(
    m?.kind === 'rtc'
      ? 'Veza s prijateljevim serverom je prekinuta. Možda je zatvorio karticu. Spoji se ponovno kodom sobe.'
      : 'Veza sa serverom je prekinuta. Provjeri je li server još pokrenut, pa osvježi stranicu.'
  );
  ui.el.joinBtn.textContent = 'Uđi u Brod 🐾';
  lobbyInfo = { players: [], dogs: [], lan: [], serverName: '' };
  refreshLobby();
  if (mode !== 'node') ui.setServerState('bad', 'veza prekinuta');
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------- pokretanje
async function boot() {
  // zapamti ime i psa s prošlog puta (ili ?pas=roxy iz Šapa po šapa)
  try {
    const qs = new URLSearchParams(location.search);
    const savedName = localStorage.getItem('bs_name');
    if (savedName) ui.el.playerName.value = savedName;
    const wanted = qs.get('pas') || localStorage.getItem('bs_dog');
    if (wanted && ['roxy', 'mo', 'koda', 'rexe'].includes(wanted)) ui.selectedDog = wanted;
  } catch {
    /* ignore */
  }
  ui.renderDogs([]);
  ui.setServerState('', 'povezivanje…');
  requestAnimationFrame(animate);

  // Tko poslužuje igru? Node server, Cloudflare Worker ili obični statični hosting.
  let status = null;
  try {
    const r = await fetch('api/status', { cache: 'no-store' });
    if (r.ok) status = await r.json();
  } catch {
    /* statični hosting */
  }
  if (status?.game === 'brodske-sape' && status.mode !== 'cloud') mode = 'node';
  else mode = status?.mode === 'cloud' ? 'cloud' : 'static';
  const cloudBase = mode === 'cloud' ? location.origin : CONFIG.cloudUrl || '';
  const version = status?.version || '';

  new Zajednica({ base: cloudBase, ui, getGame: () => game }).init();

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
  ui.el.lanInfo.textContent = 'Pokreni svoj server ili upiši kod sobe koji ti je poslao prijatelj.';
  playPanel = new PlayPanel({ net, ui, env: { base: cloudBase, googleClientId: status?.googleClientId || CONFIG.googleClientId }, version });
  await playPanel.init();
}

let last = performance.now();
let firstFrame = true;
function animate(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (game) {
    game.update(dt, t);
  } else {
    // lelujava kamera iza lobbyja
    const a = t * 0.045 + 0.6;
    const r = 66 + Math.sin(t * 0.08) * 8;
    camera.position.set(Math.cos(a) * r, 30 + Math.sin(t * 0.12) * 6, Math.sin(a) * r + 12);
    camera.lookAt(0, 5, 12);
    world.update(dt, t);
  }
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    setTimeout(() => ui.hideLoading(), 250);
  }
  requestAnimationFrame(animate);
}

boot();

// za debug u konzoli
window.__brod = { get game() { return game; }, get mode() { return mode; }, get playPanel() { return playPanel; }, world, polojWorld, ramarinWorld, ui, net, scene, camera, renderer, QUESTS: ALL_QUESTS, NPCS: ALL_NPCS };
