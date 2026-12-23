// Slike za teksture (trava, tlo, natpisi) igra crta na platnima izvan stranice. Kad mobitelu
// ponestane memorije, sustav ugasi grafiku preglednika. Three.js poslije vrati modele, ali su sva
// platna tada prazna, pa bi trava i tlo bili crni, a proziran dio (natpisi, oznake) nestao.
// Zato se svako platno koje postane tekstura u miru spremi kao mala PNG slika, a kad se grafika
// vrati, slike se nacrtaju natrag prije nego što igra opet crta.
import * as THREE from 'three';

const CEKAJ = 2500; // tek nacrtano platno: možda se još mijenja
const CESTO = 8; // platno koje se stalno mijenja (semafor, sat) uskoro se ionako nacrta iznova
const platna = new Set(); // { ref: WeakRef(platno), promjena, puta, slika, spremljeno }
const poPlatnu = new WeakMap();
let radi = false;
let vracam = null;

const jePlatno = (c) => !!c && typeof c.toBlob === 'function' && c.width > 0 && c.height > 0;

/** Tekstura kaže da se platno promijenilo: zapamti ga i spremi kad stigne. */
export function zabiljeziPlatno(c, sad = performance.now()) {
  if (!jePlatno(c)) return null;
  let z = poPlatnu.get(c);
  if (!z) {
    z = { ref: new WeakRef(c), promjena: 0, puta: 0, slika: null, spremljeno: -1 };
    poPlatnu.set(c, z);
    platna.add(z);
  }
  z.promjena = sad;
  z.puta++;
  return z;
}
/** Sljedeće platno koje treba spremiti (null = zasad nema posla). Prvo tlo i trava (kvadratna
 *  platna), jer se oni najviše vide, pa tek onda natpisi. */
export function sljedecePlatno(sad = performance.now()) {
  let natpis = null;
  for (const z of platna) {
    const c = z.ref.deref();
    if (!c) {
      platna.delete(z);
      continue;
    }
    if (z.spremljeno >= z.promjena || sad - z.promjena < CEKAJ || (z.slika && z.puta > CESTO)) continue;
    if (c.width === c.height && c.width >= 128) return z;
    natpis ||= z;
  }
  return natpis;
}
async function spremi(z) {
  const c = z.ref.deref();
  const kad = z.promjena;
  const slika = await new Promise((ok) => {
    try {
      c.toBlob(ok);
    } catch {
      ok(null); // tuđa slika na platnu se ne smije čitati
    }
  });
  z.spremljeno = kad;
  if (slika && !vracam) z.slika = slika;
}
async function radnik() {
  const mir = () => new Promise((ok) => (globalThis.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 60)));
  while (radi) {
    const z = vracam ? null : sljedecePlatno();
    if (z) {
      await spremi(z);
      await mir();
    } else await new Promise((ok) => setTimeout(ok, 1500));
  }
}

/** Grafika se vratila: nacrtaj spremljene slike natrag. Dok traje, `vracaSe()` je true. */
export function vratiPlatna() {
  puta++;
  vracam ||= (async () => {
    const posao = [...platna].filter((z) => z.slika);
    for (let i = 0; i < posao.length; i += 24) {
      await Promise.all(posao.slice(i, i + 24).map(async (z) => {
        const c = z.ref.deref();
        if (!c) return;
        const s = await createImageBitmap(z.slika);
        const x = c.getContext('2d');
        x.save();
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.globalAlpha = 1;
        x.shadowColor = 'transparent';
        x.filter = 'none';
        x.globalCompositeOperation = 'copy';
        x.drawImage(s, 0, 0);
        x.restore();
        s.close();
      }).map((p) => p.catch(() => {})));
    }
    return posao.length;
  })().finally(() => {
    vracam = null;
  });
  return vracam;
}
let puta = 0;
/** Koliko je puta mobitel dosad ugasio grafiku (za prijavu greške). */
export const gasenja = () => puta;
export const vracaSe = () => !!vracam;
export const stanjePlatna = () => ({ piksela: [...platna].reduce((n, z) => n + (z.ref.deref()?.width || 0) * (z.ref.deref()?.height || 0), 0), ukupno: platna.size, spremljeno: [...platna].filter((z) => z.slika).length, bajtova: [...platna].reduce((n, z) => n + (z.slika?.size || 0), 0) });

/** Jednom pri pokretanju, prije nego što se složi ijedan svijet. */
export function cuvajPlatna() {
  if (radi || typeof document === 'undefined') return;
  radi = true;
  const T = THREE.Texture.prototype;
  const izvorno = Object.getOwnPropertyDescriptor(T, 'needsUpdate');
  Object.defineProperty(T, 'needsUpdate', {
    configurable: true,
    set(v) {
      izvorno.set.call(this, v);
      if (v === true) zabiljeziPlatno(this.image);
    },
  });
  radnik();
}
