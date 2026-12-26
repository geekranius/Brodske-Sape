// Gradi sve svjetove igre u Nodeu (bez preglednika), za testove rasporeda.
// Canvas je lažan: teksture se ne crtaju, ali geometrija, sudari i položaji su pravi.
import { register } from 'node:module';

register(new URL('./three-hook.mjs', import.meta.url));

const ctx2d = new Proxy({}, {
  get(t, k) {
    if (k in t) return t[k];
    if (k === 'measureText') return () => ({ width: 10 });
    if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} });
    if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    return () => {};
  },
  set(t, k, v) { t[k] = v; return true; },
});
const el = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx2d, addEventListener() {}, appendChild() {}, classList: { add() {}, remove() {}, toggle() {} } });
globalThis.document ??= { createElement: el, getElementById: () => null, body: { appendChild() {} } };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

export async function sviSvjetovi() {
  const THREE = await import('three');
  const js = (f) => import(new URL(`../../public/js/${f}`, import.meta.url).href);
  const { createWorld } = await js('world.js');
  const { createPolojWorld } = await js('poloj.js');
  const { createRamarinWorld } = await js('ramarin.js');
  const { createVinogorjeWorld } = await js('vinogorje.js');
  const { createKatakombeWorld, addFortEntrance } = await js('dungeon.js');
  const { createLabirintWorld, addMazeEntrance } = await js('maze.js');
  const { addChallengeProps } = await js('challenges.js');
  const { createTamniceWorlds, addNoveRazine } = await js('razine.js');
  const { createDiljWorld } = await js('dilj.js');
  const { addDiljEntrance } = await js('divljina.js');
  const { addIgriceProps } = await js('igrice.js');
  const { addZabavaProps } = await js('zabava-modeli.js');
  const { createPapukWorld } = await js('papuk.js');
  const { addPapukEntrance } = await js('zima.js');
  const { createDivljinaWorld } = await js('divljina-svijet.js');
  const { createSklonistaWorld, addSklonistaEntrance } = await js('sklonista-svijet.js');
  const { addTrznice } = await js('trznice.js');
  const { addGradskaPloca } = await js('gradska.js');
  const { addKrajskaMjesta } = await js('krajska.js');
  const { createGajnaWorld } = await js('gajna.js');
  const { createStriborWorld } = await js('stribor.js');
  const { createBasneWorld } = await js('basne.js');
  const { createZagrebWorld } = await js('zagreb.js');
  const { addKrajevi } = await js('krajevi-mjesta.js');
  const { createPredvorjeWorld, createPohodWorld, addPohodPortal, addDubokiUlazi } = await js('pohod-svijet.js');
  const scene = new THREE.Scene();
  // isti redoslijed kao u main.js
  const worlds = {
    brod: createWorld(scene),
    poloj: createPolojWorld(scene),
    ramarin: createRamarinWorld(scene),
    vinogorje: createVinogorjeWorld(scene),
    katakombe: createKatakombeWorld(scene),
    labirint: createLabirintWorld(scene),
    ...createTamniceWorlds(scene),
    dilj: createDiljWorld(scene),
    papuk: createPapukWorld(scene),
    divljina: createDivljinaWorld(scene),
    sklonista: createSklonistaWorld(scene),
    gajna: createGajnaWorld(scene),
    stribor: createStriborWorld(scene),
    basne: createBasneWorld(scene),
    zagreb: createZagrebWorld(scene),
    predvorje: createPredvorjeWorld(scene),
    pohod: createPohodWorld(scene),
  };
  addFortEntrance(worlds.brod);
  addChallengeProps(worlds.brod);
  addMazeEntrance(worlds.ramarin);
  addNoveRazine(worlds);
  addDiljEntrance(worlds.vinogorje);
  addIgriceProps(worlds);
  addPapukEntrance(worlds.dilj);
  addSklonistaEntrance(worlds.brod);
  addKrajskaMjesta(worlds);
  addTrznice(worlds);
  addKrajevi(worlds);
  addPohodPortal(worlds.brod);
  for (const r of ['brod', 'dilj', 'divljina']) addDubokiUlazi(worlds[r], r);
  addGradskaPloca(worlds.brod);
  addZabavaProps(worlds);
  worlds.divljina.izgradiSve(); // inače se tabori i znamenitosti grade tek kad pas dođe blizu
  return { THREE, worlds, js };
}
