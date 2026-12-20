// Izračuna opise za prepoznavanje „Mog psa” na uređaju → public/js/mojpas-clip.json.
// Pokreće se samo kad se mijenjaju opisi (igra ga ne treba). CLIP ViT-B/32 (MIT), tekstni dio.
//   mkdir /tmp/clip && cd /tmp/clip && npm i @huggingface/transformers@3.8.1
//   NODE_PATH=/tmp/clip/node_modules node scripts/mojpas-clip.mjs
// Svaki opis je prosjek nekoliko engleskih rečenica, spremljen kao int8 (base64) + skala.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(path.join(process.env.NODE_PATH || process.cwd(), 'x.js'));
const mod = await import(require.resolve('@huggingface/transformers'));
const tjs = mod.env ? mod : mod.default;
const { AutoTokenizer, CLIPTextModelWithProjection } = tjs;
if (process.env.MODELI) Object.assign(tjs.env, { allowRemoteModels: false, localModelPath: process.env.MODELI }); // lokalna kopija modela
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/js/mojpas-clip.json');
const MODEL = 'Xenova/clip-vit-base-patch32';

// skupine: ključ → { vrijednost: [opisi] }
const SKUPINE = {
  pas: { da: ['a photo of a dog', 'a photo of a puppy', 'a dog lying on a sofa', 'a dog standing on grass'], ne: ['a photo of a cat', 'a photo of a person', 'a photo of an empty room', 'a landscape photo', 'a photo of food', 'a screenshot of a video game', 'a photo of a car'] },
  usi: {
    stoje: ['a dog with erect pointed ears', 'a dog with upright triangular ears'],
    velike: ['a dog with very large upright bat-like ears'],
    napola: ['a dog with semi-erect ears', 'a dog with ears that stand up but the tips tip forward'],
    preklopljene: ['a dog with ears folded over at the tips', 'a dog with rose ears folded back'],
    klempave: ['a dog with long floppy ears hanging down', 'a dog with droopy hanging ears like a beagle'],
  },
  rep: {
    zavijen: ['a dog with a tail curled over its back', 'a dog with a curly tail'],
    pahuljast: ['a dog with a thick bushy fluffy tail'],
    kratak: ['a dog with a short docked tail', 'a dog with a stubby tail'],
    ravan: ['a dog with a long thin straight tail'],
  },
  uzorak: {
    jednobojan: ['a dog with a solid single-color coat', 'a dog that is all one color'],
    sedlo: ['a light-colored dog with a dark grey saddle on its back', 'a dog with a black saddle marking on its back'],
    haski: ['a husky with a white face mask and dark cap', 'a siberian husky coat pattern'],
    maska: ['a fawn dog with a black face mask', 'a dog with a black muzzle and a tan body'],
    mrlja_na_prsima: ['a dog with a white patch on its chest'],
    svijetla_prsa_i_sape: ['a dark dog with a white chest and white paws', 'a black and white tuxedo dog'],
  },
  lice: { svijetlo: ['a dog with a white face', 'a dog with a light-colored muzzle'], tamno: ['a dog with a dark face', 'a dog with a black muzzle'], kao_tijelo: ['a dog whose face is the same color as its body'] },
  velicina: { mali: ['a small dog breed', 'a tiny lap dog'], srednji: ['a medium-sized dog'], veliki: ['a large dog breed', 'a big heavy dog'] },
  dlaka: { kratka: ['a short-haired dog with a smooth coat'], srednja: ['a dog with medium-length fur'], duga: ['a long-haired fluffy dog'], kovrcava: ['a dog with curly fur like a poodle'] },
  njuska: { kratka: ['a dog with a flat short snout like a pug'], srednja: ['a dog with a medium-length muzzle'], duga: ['a dog with a long narrow snout like a greyhound'] },
  boja: {
    '#f2ece2': ['a white dog', 'a cream-colored dog'],
    '#1c1a19': ['a black dog'],
    '#7a5233': ['a brown dog', 'a chocolate brown dog'],
    '#c7923e': ['a golden dog', 'a yellow labrador'],
    '#b5652d': ['a red ginger dog', 'a fox-red dog'],
    '#d6b48a': ['a fawn tan dog', 'a beige dog'],
    '#8d8d8f': ['a grey dog', 'a silver grey dog'],
  },
  pasmina: {
    'mješanac': ['a mixed-breed dog', 'a mutt'],
    'sibirski haski': ['a siberian husky'],
    'haski mješanac': ['a husky mix dog', 'a husky mixed with shepherd'],
    'njemački ovčar': ['a german shepherd'],
    'belgijski ovčar': ['a belgian malinois'],
    'labrador': ['a labrador retriever'],
    'zlatni retriver': ['a golden retriever'],
    'border koli': ['a border collie'],
    'bigl': ['a beagle'],
    'jazavčar': ['a dachshund'],
    'mops': ['a pug'],
    'francuski buldog': ['a french bulldog'],
    'čivava': ['a chihuahua'],
    'jorkširski terijer': ['a yorkshire terrier'],
    'pudla': ['a poodle'],
    'maltezer': ['a maltese dog'],
    'dalmatinac': ['a dalmatian'],
    'tornjak': ['a tornjak shepherd dog'],
    'šarplaninac': ['a sarplaninac livestock guardian dog'],
    'rotvajler': ['a rottweiler'],
    'doberman': ['a dobermann'],
    'boksač': ['a boxer dog'],
    'stafordski terijer': ['a staffordshire terrier', 'a pit bull'],
    'jack russell terijer': ['a jack russell terrier'],
    'šiba inu': ['a shiba inu'],
    'samojed': ['a samoyed'],
    'bernski planinski pas': ['a bernese mountain dog'],
    'koker španijel': ['a cocker spaniel'],
    'šnaucer': ['a schnauzer'],
    'velški korgi': ['a welsh corgi'],
    'australski ovčar': ['an australian shepherd'],
    'ši cu': ['a shih tzu'],
  },
};

const tok = await AutoTokenizer.from_pretrained(MODEL);
const tm = await CLIPTextModelWithProjection.from_pretrained(MODEL, { dtype: 'fp32' });
const out = { v: 1, model: MODEL, dim: 512, skupine: {} };
for (const [k, vals] of Object.entries(SKUPINE)) {
  out.skupine[k] = {};
  for (const [v, texts] of Object.entries(vals)) {
    const { text_embeds: e } = await tm(tok(texts, { padding: true, truncation: true }));
    const d = e.dims[1];
    const avg = new Array(d).fill(0);
    for (let i = 0; i < texts.length; i++) {
      const row = Array.from(e.data.slice(i * d, (i + 1) * d));
      const n = Math.hypot(...row);
      row.forEach((x, j) => (avg[j] += x / n));
    }
    const n = Math.hypot(...avg);
    const vec = avg.map((x) => x / n);
    const mx = Math.max(...vec.map(Math.abs));
    const q = Int8Array.from(vec.map((x) => Math.round((x / mx) * 127)));
    out.skupine[k][v] = [+(mx / 127).toPrecision(6), Buffer.from(q.buffer).toString('base64')];
  }
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('Zapisano', OUT, fs.statSync(OUT).size, 'B');
