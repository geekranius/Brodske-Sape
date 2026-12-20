// „Moj pas”: prepoznavanje psa IZRAVNO NA UREĐAJU (fotografije ne napuštaju mobitel ili računalo).
// Model: OpenAI CLIP ViT-B/32 (licenca MIT), kvantiziran (~90 MB, preuzima se samo prvi put i ostaje
// u pregledniku), pokreće ga Transformers.js (Apache 2.0) preko ONNX Runtime Web (MIT).
// Knjižnica dolazi s jsDelivr, a model s Hugging Facea: oboje besplatno, bez računa i bez ključeva.
// Opisi (tekst) su unaprijed izračunati (mojpas-clip.json, scripts/mojpas-clip.mjs), pa se preuzima
// samo dio modela koji gleda slike.

const TJS = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
const MODEL = 'Xenova/clip-vit-base-patch32';
export const VELICINA_MB = 90;

let ucitano = null; // Promise<{ proc, model, RawImage, tekst }>

// Može li ovaj uređaj sam? WebAssembly je obavezan; slabi uređaji (malo memorije ili jezgri) idu na server.
export function mozeNaUredaju() {
  if (typeof WebAssembly !== 'object') return { da: false, razlog: 'preglednik ne podržava WebAssembly' };
  const mem = navigator.deviceMemory; // Chrome/Edge/Android; Safari i Firefox ga nemaju
  const jezgre = navigator.hardwareConcurrency || 4;
  if (mem && mem < 3) return { da: false, razlog: `uređaj ima samo ${mem} GB memorije` };
  if (jezgre < 4 && !navigator.gpu) return { da: false, razlog: 'uređaj je preslab' };
  return { da: true, razlog: '' };
}

// Je li model već preuzet (onda nema čekanja ni ~90 MB prometa)?
export async function modelSpremljen() {
  try {
    const c = await caches.open('transformers-cache');
    const keys = await c.keys();
    return keys.some((k) => k.url.includes('clip-vit-base-patch32') && k.url.includes('vision_model'));
  } catch {
    return false;
  }
}

function dekodiraj(skupine) {
  const out = {};
  for (const [k, vals] of Object.entries(skupine)) {
    out[k] = Object.entries(vals).map(([ime, [skala, b64]]) => {
      const bin = atob(b64);
      const v = new Float32Array(bin.length);
      for (let i = 0; i < bin.length; i++) v[i] = ((bin.charCodeAt(i) << 24) >> 24) * skala;
      return [ime, v];
    });
  }
  return out;
}

async function ucitaj(napredak) {
  if (!ucitano) {
    ucitano = (async () => {
      const [tjs, tekst] = await Promise.all([import(/* @vite-ignore */ TJS), fetch(new URL('./mojpas-clip.json', import.meta.url)).then((r) => r.json())]);
      tjs.env.allowLocalModels = false;
      const datoteke = {};
      const prog = (p) => {
        if (p.status === 'progress' && p.total) {
          datoteke[p.file] = [p.loaded, p.total];
          const sve = Object.values(datoteke);
          napredak?.(sve.reduce((a, b) => a + b[0], 0) / sve.reduce((a, b) => a + b[1], 0));
        }
      };
      const [proc, model] = await Promise.all([
        tjs.AutoProcessor.from_pretrained(MODEL, { progress_callback: prog }),
        tjs.CLIPVisionModelWithProjection.from_pretrained(MODEL, { dtype: 'q8', device: 'wasm', progress_callback: prog }),
      ]);
      return { proc, model, RawImage: tjs.RawImage, tekst: dekodiraj(tekst.skupine) };
    })();
    ucitano.catch(() => (ucitano = null)); // sljedeći pokušaj kreće ispočetka
  }
  return ucitano;
}

// rep se na fotografijama često ne vidi: kad model nije siguran, pomaže pasmina
const REP_PASMINE = { 'sibirski haski': 'pahuljast', 'haski mješanac': 'pahuljast', samojed: 'zavijen', 'šiba inu': 'zavijen', 'njemački ovčar': 'pahuljast', 'belgijski ovčar': 'ravan', 'australski ovčar': 'pahuljast', mops: 'zavijen', 'francuski buldog': 'kratak', 'velški korgi': 'kratak', boksač: 'kratak', rotvajler: 'kratak', doberman: 'kratak' };
const PRAG = { pasmina: 0.25, usi: 0.35, rep: 0.45, uzorak: 0.35, lice: 0.45, velicina: 0.45, dlaka: 0.45, njuska: 0.45 };

// canvasi → isti oblik odgovora kao model na serveru (mojpas.js izAnalize)
export async function prepoznajNaUredaju(canvasi, napredak) {
  const { proc, model, RawImage, tekst } = await ucitaj(napredak);
  const zbroj = {};
  let psi = 0;
  for (const c of canvasi) {
    const img = RawImage.fromCanvas(c);
    const { image_embeds: e } = await model(await proc(img));
    const v = e.data;
    let n = 0;
    for (let i = 0; i < v.length; i++) n += v[i] * v[i];
    n = Math.sqrt(n);
    const vjer = {};
    for (const [k, opisi] of Object.entries(tekst)) {
      const s = opisi.map(([ime, t]) => {
        let d = 0;
        for (let i = 0; i < t.length; i++) d += t[i] * v[i];
        return [ime, (100 * d) / n];
      });
      const mx = Math.max(...s.map((x) => x[1]));
      const ex = s.map(([ime, x]) => [ime, Math.exp(x - mx)]);
      const z = ex.reduce((a, b) => a + b[1], 0);
      vjer[k] = Object.fromEntries(ex.map(([ime, x]) => [ime, x / z]));
    }
    if ((vjer.pas.da || 0) < 0.5) continue; // na ovoj fotografiji nema psa
    psi++;
    for (const [k, p] of Object.entries(vjer)) {
      zbroj[k] = zbroj[k] || {};
      for (const [ime, x] of Object.entries(p)) zbroj[k][ime] = (zbroj[k][ime] || 0) + x;
    }
  }
  if (!psi) return { pas: false };
  const ai = { pas: true, boje: {}, izvor: 'uredaj' };
  for (const [k, prag] of Object.entries(PRAG)) {
    const [ime, x] = Object.entries(zbroj[k] || {}).sort((a, b) => b[1] - a[1])[0] || [];
    if (ime && x / psi >= prag) ai[k] = ime;
  }
  if (!ai.rep && REP_PASMINE[ai.pasmina]) ai.rep = REP_PASMINE[ai.pasmina];
  // glavna boja: mješavina dvije najvjerojatnije boje (mojpas.js je poslije „zalijepi” za pravu boju s fotografije)
  const boje = Object.entries(zbroj.boja || {}).sort((x, y) => y[1] - x[1]).slice(0, 2);
  const tez = boje.reduce((a2, x) => a2 + x[1], 0);
  if (tez > 0) {
    const rgb = [0, 0, 0];
    for (const [h, x] of boje) {
      const n2 = parseInt(h.slice(1), 16);
      rgb[0] += ((n2 >> 16) & 255) * (x / tez);
      rgb[1] += ((n2 >> 8) & 255) * (x / tez);
      rgb[2] += (n2 & 255) * (x / tez);
    }
    ai.boje.tijelo = '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
  }
  return ai;
}
