// Površine za ultra grafiku: žbuka, kamen, crijep, drvo, kora, asfalt… s reljefom, hrapavošću,
// lokvama i odrazima. Teksture se ne skidaju nego se jednom nacrtaju na grafičkoj kartici, pa
// igra ostaje mala i nema tuđih licenci.
//
// Radi za sve svjetove: svaki MeshLambertMaterial dobije razred površine (razvrstaj), a dijelovi
// shadera ispod vrijede samo uz BasicShadowMap (ultra) i PCFShadowMap (visoka, bez odraza okoline).
// Srednja i niska koriste PCFSoftShadowMap i nemaju nikakav dodatni trošak, a promjena razine u
// postavkama radi bez osvježavanja.
import * as THREE from 'three';
import { SUM_GLSL } from './sum.js';

// red = sloj u polju tekstura; m = koliko metara pokriva jedna ploča teksture
export const RAZREDI = {
  zbuka: { sloj: 0, m: 3, jako: 0.8, sjaj: 0.1 },
  ploce: { sloj: 1, m: 4, jako: 1, sjaj: 0.45 },
  asfalt: { sloj: 2, m: 3, jako: 1, sjaj: 0.3 },
  crijep: { sloj: 3, m: 2.4, jako: 1, sjaj: 0.25 },
  drvo: { sloj: 4, m: 1.6, jako: 1, sjaj: 0.25 },
  kora: { sloj: 5, m: 1.4, jako: 1, sjaj: 0.08 },
  kamen: { sloj: 6, m: 3.2, jako: 1, sjaj: 0.2 },
  zemlja: { sloj: 7, m: 3, jako: 1, sjaj: 0.12 },
  trava: { sloj: 8, m: 2.6, jako: 0.8, sjaj: 0.12 },
  beton: { sloj: 9, m: 2.6, jako: 0.8, sjaj: 0.2 },
  metal: { sloj: 10, m: 1.2, jako: 0.5, sjaj: 0.75 },
  tkanina: { sloj: 11, m: 0.22, jako: 0.55, sjaj: 0.08 },
  snijeg: { sloj: 12, m: 5, jako: 1, sjaj: 0.2 },
  // bez teksture: obojeni i glatki predmeti
  glatko: { sloj: -1, m: 1, jako: 0, sjaj: 0.4 },
  koza: { sloj: -1, m: 1, jako: 0, sjaj: 0.22 },
};
const SLOJEVA = 13;
const METRI = Object.values(RAZREDI).filter((r) => r.sloj >= 0).sort((a, b) => a.sloj - b.sloj).map((r) => r.m);

// ------------------------------------------------------------------ crtanje tekstura
const GEN = `
precision highp float;
varying vec2 vUv; uniform float uSloj; uniform float uM;
float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 h2(vec2 p) { return vec2(h1(p), h1(p + 17.31)); }
// šum koji se ponavlja svakih per ćelija, pa se rubovi teksture ne vide
float n(vec2 p, vec2 per) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  #define H(o) h1(mod(i + o, per) + 0.37)
  return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 uv, vec2 per, int okt) {
  float s = 0.0; float a = 0.5; float z = 0.0;
  for (int i = 0; i < 8; i++) { if (i >= okt) break; s += a * n(uv * per + float(i) * 0.0, per); z += a; a *= 0.5; per *= 2.0; }
  return s / z;
}
// najbliža i druga najbliža točka + oznaka ćelije
vec4 vor(vec2 p, vec2 per) {
  vec2 i = floor(p); vec2 f = fract(p); float a = 9.0; float b = 9.0; vec2 id = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y); vec2 c = mod(i + g, per); vec2 r = g + 0.1 + 0.8 * h2(c + 0.71) - f; float d = dot(r, r);
    if (d < a) { b = a; a = d; id = c; } else if (d < b) b = d;
  }
  return vec4(sqrt(a), sqrt(b), id);
}
float zaobljen(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }

// h = visina u metrima, boja = množitelj osnovne boje, hrap = hrapavost 0–1
void povrsina(vec2 uv, out float h, out vec3 boja, out float hrap) {
  boja = vec3(1.0); hrap = 0.8; h = 0.0;
  float vel = fbm(uv, vec2(3.0), 5);
  float sit = fbm(uv + 0.31, vec2(48.0), 4);
  if (uSloj < 0.5) { // žbuka: zaglađena ručno, sitna zrna, ponegdje pukotina
    float gleter = fbm(uv + vec2(0.0, vel * 0.08), vec2(7.0, 11.0), 4);
    float zrno = n(uv * 340.0, vec2(340.0)) * 0.6 + n(uv * 170.0, vec2(170.0)) * 0.4;
    vec4 v = vor(uv * 3.0 + (fbm(uv, vec2(12.0), 4) - 0.5) * 0.7, vec2(3.0));
    float puk = (1.0 - smoothstep(0.0, 0.012, v.y - v.x)) * smoothstep(0.52, 0.68, fbm(uv + 0.6, vec2(4.0), 3));
    h = gleter * 0.02 + zrno * 0.0022 - puk * 0.004;
    boja = vec3(0.95 + 0.1 * vel) * (0.96 + 0.08 * zrno) * mix(vec3(1.0), vec3(0.96, 0.97, 1.02), gleter);
    boja *= 1.0 - puk * 0.45;
    hrap = 0.86 + 0.1 * zrno;
  } else if (uSloj < 1.5) { // kamene ploče u redovima
    float redova = 8.0; float r = floor(uv.y * redova);
    float stup = 5.0; float x = uv.x * stup + h1(vec2(r, 3.0)) * 0.7 + mod(r, 2.0) * 0.5;
    float c = mod(floor(x), stup); vec2 id = vec2(c, r);
    vec2 p = (vec2(fract(x), fract(uv.y * redova)) - 0.5) * vec2(0.8, 0.5);
    float rub = zaobljen(p + (vec2(n(uv * 40.0, vec2(40.0)), n(uv * 40.0 + 9.0, vec2(40.0))) - 0.5) * 0.008, vec2(0.393, 0.243), 0.022);
    float ploca = 1.0 - smoothstep(-0.016, 0.003, rub);
    vec2 nag = (h2(id + 5.0) - 0.5) * 0.02;
    float jame = smoothstep(0.62, 0.8, fbm(uv + 0.17, vec2(26.0), 4));
    h = ploca * (0.012 + dot(p, nag) + (h1(id) - 0.5) * 0.002) + ploca * (sit * 0.0022 + vel * 0.003 - jame * 0.002) + (1.0 - ploca) * sit * 0.003;
    float ton = h1(id + 2.0);
    vec3 kam = mix(vec3(0.86, 0.88, 0.92), vec3(1.12, 1.03, 0.92), ton) * (0.82 + 0.34 * h1(id + 8.0));
    kam *= 0.86 + 0.28 * fbm(uv + ton, vec2(20.0), 5);
    kam *= 1.0 - 0.18 * jame;
    vec3 fuga = mix(vec3(0.36, 0.34, 0.3), vec3(0.3, 0.37, 0.2), smoothstep(0.45, 0.65, vel));
    boja = mix(fuga, kam, ploca);
    hrap = mix(0.95, 0.5 + 0.25 * sit + 0.15 * ton, ploca);
  } else if (uSloj < 2.5) { // asfalt: kamenčići u bitumenu, pukotine i zakrpe
    vec4 v = vor(uv * 150.0, vec2(150.0));
    float zrno = 1.0 - smoothstep(0.1, 0.55, v.x);
    vec4 w = vor(uv * 2.0 + (fbm(uv, vec2(10.0), 5) - 0.5) * 0.9, vec2(2.0));
    float puk = (1.0 - smoothstep(0.0, 0.01, w.y - w.x)) * smoothstep(0.4, 0.6, fbm(uv + 0.2, vec2(5.0), 3));
    h = zrno * 0.0035 + vel * 0.012 - puk * 0.012;
    boja = vec3(0.72 + 0.6 * zrno * h1(v.zw)) * (0.85 + 0.3 * vel) * (1.0 - 0.6 * puk);
    hrap = 0.78 + 0.14 * h1(v.zw + 3.0) - 0.12 * vel;
  } else if (uSloj < 3.5) { // biber crijep: redovi zaobljenih pločica koje se preklapaju
    float redova = 12.0; float stup = 12.0;
    h = -1.0; vec2 id = vec2(0.0); float du = 0.0;
    for (int k = 0; k < 2; k++) {
      float y = uv.y * redova + float(k); float r = floor(y); float fy = fract(y) + float(k);
      float x = uv.x * stup + mod(r, 2.0) * 0.5; vec2 c = vec2(mod(floor(x), stup), mod(r, redova));
      float px = fract(x) - 0.5; float luk = 0.5 - sqrt(max(0.0, 0.25 - px * px));
      float donji = fy - luk * 0.55; // rub pločice ide u luku
      if (donji > 0.0 && abs(px) < 0.485) {
        float hh = 0.02 - 0.009 * fy + (h1(c + 4.0) - 0.5) * 0.004 + 0.003 * cos(px * 3.0) - 0.006 * (1.0 - smoothstep(0.0, 0.07, donji)) - 0.004 * smoothstep(0.42, 0.485, abs(px));
        if (hh > h) { h = hh; id = c; du = donji; }
      }
    }
    if (h < 0.0) { h = 0.0; boja = vec3(0.35); }
    else {
      float t = h1(id + 1.0);
      boja = mix(vec3(0.86, 0.74, 0.66), vec3(1.42, 1.2, 0.92), t) * (0.8 + 0.35 * sit) * (0.55 + 0.45 * smoothstep(0.0, 0.16, du));
      float mah = smoothstep(0.6, 0.78, fbm(uv + 0.4, vec2(9.0), 5));
      boja = mix(boja, vec3(0.5, 0.75, 0.42), mah * 0.55);
      if (t > 0.93) boja *= 0.6;
    }
    h += sit * 0.0015; hrap = 0.72 + 0.2 * sit;
  } else if (uSloj < 4.5) { // daske
    float dasaka = 8.0; float y = uv.y * dasaka; float r = floor(y); float fy = fract(y);
    vec2 g = vec2(uv.x + h1(vec2(r, 1.0)), uv.y);
    float god = fbm(g + vec2(0.0, r * 0.13), vec2(3.0, 60.0), 5);
    float vlak = n(g * vec2(8.0, 300.0), vec2(8.0, 300.0));
    float prsten = sin((god * 9.0 + fy * 3.0 + h1(vec2(r, 5.0)) * 6.0) * 6.283) * 0.5 + 0.5;
    float rub = smoothstep(0.0, 0.045, fy) * smoothstep(0.0, 0.045, 1.0 - fy);
    h = rub * 0.006 + prsten * 0.0008 + vlak * 0.0009;
    boja = vec3(1.0, 0.97, 0.93) * (0.68 + 0.3 * prsten * 0.6 + 0.32 * god) * (0.82 + 0.36 * h1(vec2(r, 9.0))) * (0.88 + 0.2 * vlak) * mix(0.4, 1.0, rub);
    hrap = 0.62 + 0.25 * vlak;
  } else if (uSloj < 5.5) { // kora: duboke okomite brazde
    vec2 q = uv + vec2((fbm(uv, vec2(4.0, 3.0), 4) - 0.5) * 0.16, 0.0);
    vec4 v = vor(q * vec2(15.0, 5.0), vec2(15.0, 5.0));
    float greb = smoothstep(0.03, 0.4, v.y - v.x);
    float zil = fbm(q, vec2(60.0, 10.0), 4);
    h = greb * 0.028 + zil * 0.009;
    boja = vec3(0.42 + 0.62 * greb) * (0.72 + 0.56 * zil) * mix(vec3(1.0), vec3(0.86, 1.0, 0.78), smoothstep(0.55, 0.75, vel));
    hrap = 0.92;
  } else if (uSloj < 6.5) { // zid od tesanog kamena
    float redova = 8.0; float r = floor(uv.y * redova); float stup = 4.0;
    float x = uv.x * stup + mod(r, 2.0) * 0.5 + h1(vec2(r, 2.0)) * 0.25; vec2 id = vec2(mod(floor(x), stup), r);
    vec2 p = (vec2(fract(x), fract(uv.y * redova)) - 0.5) * vec2(0.8, 0.4);
    float rub = zaobljen(p + (vec2(fbm(uv, vec2(24.0), 3), fbm(uv + 0.5, vec2(24.0), 3)) - 0.5) * 0.04, vec2(0.388, 0.188), 0.03);
    float kam = 1.0 - smoothstep(-0.03, 0.004, rub);
    float grubo = fbm(uv + h1(id), vec2(14.0), 6);
    h = kam * (0.022 + 0.026 * grubo) + sit * 0.004;
    boja = mix(vec3(0.62, 0.6, 0.56), mix(vec3(0.84, 0.86, 0.9), vec3(1.14, 1.05, 0.9), h1(id + 3.0)) * (0.7 + 0.55 * grubo) * (0.86 + 0.24 * h1(id + 6.0)), kam);
    boja *= mix(vec3(1.0), vec3(0.7, 0.8, 0.55), 0.6 * smoothstep(0.6, 0.76, vel) * (1.0 - kam * 0.5));
    hrap = 0.88;
  } else if (uSloj < 7.5) { // zemlja s kamenčićima
    vec4 v = vor(uv * 34.0, vec2(34.0)); vec4 w = vor(uv * 90.0, vec2(90.0));
    float k = step(0.72, h1(v.zw)) * (1.0 - smoothstep(0.12, 0.34, v.x)); float k2 = step(0.6, h1(w.zw)) * (1.0 - smoothstep(0.12, 0.36, w.x));
    float gr = fbm(uv, vec2(12.0), 7);
    h = gr * 0.035 + k * 0.012 + k2 * 0.005;
    boja = mix(vec3(0.66 + 0.6 * gr), vec3(1.25, 1.24, 1.22) * (0.7 + 0.5 * h1(v.zw + 1.0)), max(k, k2 * 0.6) * 0.8);
    hrap = 0.95 - 0.2 * k;
  } else if (uSloj < 8.5) { // tlo pod travom: gusta kratka trava, djetelina i suhe vlati
    float vl = 0.0; float ton = 0.0; vec2 uz = uv + (vec2(fbm(uv, vec2(9.0), 3), fbm(uv + 0.5, vec2(9.0), 3)) - 0.5) * 0.12;
    for (int k = 0; k < 7; k++) {
      float a = float(k) * 2.4 + 0.4; float br = 46.0 + float(k) * 4.0; // cijeli brojevi: bez šava
      vec2 q = uz * br; vec2 i = floor(q); vec2 f = fract(q) - 0.5; vec2 hh = h2(mod(i, br) + float(k) * 7.0);
      float kut = a + (hh.x - 0.5) * 1.6; vec2 d = vec2(cos(kut), sin(kut)); f += (hh - 0.5) * 0.35;
      float s = dot(f, d); float b = abs(dot(f, vec2(-d.y, d.x)));
      float x = (1.0 - smoothstep(0.02, 0.075 * (1.0 - s), b)) * step(abs(s), 0.46);
      float vis = x * (0.5 + s + float(k) * 0.12);
      if (vis > vl) { vl = vis; ton = hh.y; }
    }
    h = vl * 0.012 + vel * 0.03;
    boja = mix(vec3(0.42, 0.42, 0.36), mix(vec3(0.82, 0.96, 0.7), vec3(1.4, 1.26, 0.92), ton), smoothstep(0.05, 0.9, vl)) * (0.8 + 0.4 * vel);
    hrap = 0.8;
  } else if (uSloj < 9.5) { // beton i klesani kamen bez fuga
    float gr = fbm(uv, vec2(10.0), 7); float rupe = smoothstep(0.68, 0.8, n(uv * 70.0, vec2(70.0)));
    h = gr * 0.012 + sit * 0.003 - rupe * 0.003;
    boja = vec3(0.9 + 0.2 * gr) * (0.95 + 0.1 * sit) * (1.0 - 0.16 * rupe);
    hrap = 0.8 + 0.12 * sit;
  } else if (uSloj < 10.5) { // obojeni metal: sitne ogrebotine i ponegdje hrđa
    float og = n(uv * vec2(8.0, 260.0), vec2(8.0, 260.0)); float hrdja = smoothstep(0.66, 0.78, fbm(uv + 0.2, vec2(6.0), 6));
    h = vel * 0.003 + hrdja * sit * 0.004;
    boja = mix(vec3(0.94 + 0.12 * og), vec3(1.5, 0.95, 0.62) * (0.6 + 0.6 * sit), hrdja * 0.55);
    hrap = mix(0.36 + 0.12 * og, 0.9, hrdja);
  } else if (uSloj < 11.5) { // tkanje
    vec2 q = uv * 60.0; vec2 i = floor(q); vec2 f = fract(q) - 0.5; float gore = mod(i.x + i.y, 2.0);
    float nit = gore > 0.5 ? cos(f.x * 3.0) * (0.7 + 0.3 * cos(f.y * 3.0)) : cos(f.y * 3.0) * (0.7 + 0.3 * cos(f.x * 3.0));
    h = nit * 0.0011 + vel * 0.004;
    boja = vec3(0.74 + 0.3 * nit) * (0.92 + 0.16 * vel) * (0.94 + 0.12 * h1(mod(gore > 0.5 ? i.xx : i.yy, 60.0)));
    hrap = 0.9;
  } else { // snijeg: napuh od vjetra, mekane brazde i zrnca
    float napuh = fbm(uv + vec2(0.0, vel * 0.12), vec2(3.0, 7.0), 4); float zrno = n(uv * 420.0, vec2(420.0)); float gr = fbm(uv + 0.2, vec2(22.0), 4);
    h = napuh * 0.1 + gr * 0.018 + zrno * 0.0018;
    boja = mix(vec3(0.86, 0.92, 1.0), vec3(1.03), smoothstep(0.3, 0.65, napuh)) * (0.95 + 0.07 * gr);
    hrap = 0.72;
  }
}
`;

export const POV = {
  a: { value: null }, // nagib x, nagib y, visina, hrapavost
  b: { value: null }, // boja (0,5 = bez promjene)
  proslo: { value: null }, // prošla slika u pola oštrine, u alfi udaljenost (za odraze)
  prosloM: { value: new THREE.Matrix4() }, // iz pogleda ove slike u prošlu sliku
  prosloIma: { value: 0 },
  mokro: { value: 0.45 },
  vrh: { value: new THREE.Color(0x2b74d0) },
  sred: { value: new THREE.Color(0x86bdee) },
  dno: { value: new THREE.Color(0xd8e6ee) },
  odsjaj: { value: 1 },
  oblak: { value: new THREE.Vector3() }, // pomak x i z, jačina sjene oblaka
};

export function nacrtajTeksture(renderer, S = 1024) {
  if (POV.a.rt?.width === S) return;
  oslobodiTeksture();
  const kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sc = new THREE.Scene();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const tr = new THREE.Mesh(g);
  tr.frustumCulled = false;
  sc.add(tr);
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const uni = { uSloj: { value: 0 }, uM: { value: 1 } };
  const mat = (kraj) => new THREE.ShaderMaterial({ vertexShader: vs, uniforms: uni, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: GEN + kraj });
  const mA = mat(`void main() {
    float e = 1.0 / ${S}.0; float h; float hx; float hy; vec3 b; float r; float r2;
    povrsina(vUv, h, b, r); povrsina(vUv + vec2(e, 0.0), hx, b, r2); povrsina(vUv + vec2(0.0, e), hy, b, r2);
    vec2 nag = vec2(hx - h, hy - h) / (e * uM);
    nag /= 1.0 + 0.35 * length(nag); // oštri rubovi ne smiju iskočiti iz raspona
    gl_FragColor = vec4(clamp(nag * 0.5, -0.5, 0.5) + 0.5, clamp(h * 24.0, 0.0, 1.0), r);
  }`);
  const mB = mat('void main() { float h; vec3 b; float r; povrsina(vUv, h, b, r); gl_FragColor = vec4(b * 0.5, 1.0); }');
  const stari = renderer.getRenderTarget();
  const sjene = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  for (const [ime, m] of [['a', mA], ['b', mB]]) {
    const rt = new THREE.WebGLArrayRenderTarget(S, S, SLOJEVA);
    rt.depthBuffer = false;
    Object.assign(rt.texture, { generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
    tr.material = m;
    for (let i = 0; i < SLOJEVA; i++) {
      uni.uSloj.value = i;
      uni.uM.value = METRI[i];
      renderer.setRenderTarget(rt, i);
      renderer.render(sc, kam);
    }
    // manje slike za daljinu: ovaj Three.js ih za polje tekstura ne zna napraviti sam
    const gl = renderer.getContext();
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(rt.texture).__webglTexture);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    renderer.state.unbindTexture();
    POV[ime].value = rt.texture;
    POV[ime].rt = rt;
  }
  renderer.setRenderTarget(stari);
  renderer.shadowMap.autoUpdate = sjene;
  mA.dispose();
  mB.dispose();
  g.dispose();
}
export function oslobodiTeksture() {
  for (const k of ['a', 'b']) {
    POV[k].rt?.dispose();
    POV[k].rt = POV[k].value = null;
  }
}

// ------------------------------------------------------------------ dodaci shaderima
const NEBO_GLSL = `
vec3 povNebo( vec3 d ) {
	vec3 c = mix( uPovDno, uPovSred, smoothstep( 0.0, 0.24, d.y ) );
	c = mix( c, uPovVrh, smoothstep( 0.16, 0.8, d.y ) );
	return mix( uPovDno * 0.32, c, smoothstep( -0.12, 0.02, d.y ) ) * uPovOdsjaj;
}`;
// Odraz iz prošle slike: zraka korača kroz sliku dok ne zađe iza nečega.
export const ODRAZ_GLSL = `
uniform sampler2D tProslo; uniform mat4 uProsloM; uniform float uProsloIma;
uniform vec3 uPovVrh; uniform vec3 uPovSred; uniform vec3 uPovDno; uniform float uPovOdsjaj;
${NEBO_GLSL}
vec4 povOdraz( vec3 p, vec3 r, float hrap ) {
	if ( uProsloIma < 0.5 ) return vec4( 0.0 );
	float sum = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
	float korak = 0.22 + length( p ) * 0.02; float t = korak * ( 0.3 + sum * 0.7 ); float bio = 0.0;
	for ( int i = 0; i < 26; i ++ ) {
		vec4 c = uProsloM * vec4( p + r * t, 1.0 );
		vec2 uv = c.xy / c.w * 0.5 + 0.5;
		if ( c.w < 0.3 || uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0 ) return vec4( 0.0 );
		float d = textureLod( tProslo, uv, 0.0 ).a; float iza = c.w - d;
		if ( iza > 0.0 && iza < 0.35 + ( t - bio ) * 1.5 ) {
			float a = bio; float b = t;
			for ( int k = 0; k < 5; k ++ ) {
				float m = ( a + b ) * 0.5; c = uProsloM * vec4( p + r * m, 1.0 ); uv = c.xy / c.w * 0.5 + 0.5;
				if ( c.w > textureLod( tProslo, uv, 0.0 ).a ) b = m; else a = m;
			}
			vec2 q = abs( uv * 2.0 - 1.0 );
			float jako = ( 1.0 - smoothstep( 0.8, 1.0, max( q.x, q.y ) ) ) * ( 1.0 - smoothstep( 0.75, 1.0, float( i ) / 26.0 ) );
			return vec4( min( textureLod( tProslo, uv, hrap * 6.0 ).rgb, vec3( 6.0 ) ), jako );
		}
		bio = t; korak *= 1.17; t += korak;
	}
	return vec4( 0.0 );
}`;

const PARS = `
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
precision highp sampler2DArray;
uniform sampler2DArray tPovA; uniform sampler2DArray tPovB;
uniform vec4 uPov; // sloj, koliko ostaje stare teksture, jačina reljefa, sjaj
uniform vec3 uPovC; uniform float uPovMokro; uniform vec3 uPovOblak;
varying vec3 vPovP; varying vec3 vPovN; varying vec3 vPovW;
const float POV_M[${SLOJEVA}] = float[${SLOJEVA}]( ${METRI.map((m) => m.toFixed(2)).join(', ')} );
${SUM_GLSL.replaceAll('bsHash', 'povHash').replaceAll('bsSum', 'povSum')}
${ODRAZ_GLSL}
vec3 povNagib; float povVoda; float povIskra; vec3 povDx; vec3 povDy;
void povUzmi( vec3 p, vec3 T, vec3 B, float w, float m, inout vec4 sa, inout vec3 sb, inout vec3 g ) {
	vec2 uv = vec2( dot( p, T ), dot( p, B ) ) / m;
	vec2 dx = vec2( dot( povDx, T ), dot( povDx, B ) ) / m; vec2 dy = vec2( dot( povDy, T ), dot( povDy, B ) ) / m;
	vec4 a = textureGrad( tPovA, vec3( uv, uPov.x ), dx, dy );
	sa += a * w; g += ( T * ( a.x * 2.0 - 1.0 ) + B * ( a.y * 2.0 - 1.0 ) ) * w;
	sb += textureGrad( tPovB, vec3( uv, uPov.x ), dx, dy ).rgb * 2.0 * w;
}
#endif`;

const BOJA = `
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
povNagib = vec3( 0.0 ); povVoda = 0.0; povIskra = 0.0;
povOb = 1.0;
if ( uPovOblak.z > 0.01 ) {
	vec2 op = vPovW.xz * 0.011 + uPovOblak.xy;
	povOb = 1.0 - uPovOblak.z * smoothstep( 0.5, 0.68, povSum( op ) * 0.65 + povSum( op * 2.7 + 5.0 ) * 0.35 );
} povR = 0.92 - uPov.w * 0.62; povS = 1.0;
povDx = dFdx( vPovP ); povDy = dFdy( vPovP );
if ( uPov.x > - 0.5 ) {
	int sloj = int( uPov.x + 0.5 ); float m = POV_M[ sloj ];
	vec3 pn = normalize( vPovN ); vec4 sa = vec4( 0.0 ); vec3 sb = vec3( 0.0 );
	if ( sloj == 3 ) { // crijep teče niz kosinu
		vec3 T = abs( pn.y ) > 0.995 ? vec3( 1.0, 0.0, 0.0 ) : normalize( cross( vec3( 0.0, 1.0, 0.0 ), pn ) );
		povUzmi( vPovP, T, cross( pn, T ), 1.0, m, sa, sb, povNagib );
	} else {
		vec3 w = pow( abs( pn ), vec3( 6.0 ) ); w /= w.x + w.y + w.z;
		if ( w.x > 0.03 ) povUzmi( vPovP, vec3( 0, 0, 1 ), vec3( 0, 1, 0 ), w.x, m, sa, sb, povNagib );
		if ( w.y > 0.03 ) povUzmi( vPovP, vec3( 1, 0, 0 ), vec3( 0, 0, 1 ), w.y, m, sa, sb, povNagib );
		if ( w.z > 0.03 ) povUzmi( vPovP, vec3( 1, 0, 0 ), vec3( 0, 1, 0 ), w.z, m, sa, sb, povNagib );
		float zb = ( w.x > 0.03 ? w.x : 0.0 ) + ( w.y > 0.03 ? w.y : 0.0 ) + ( w.z > 0.03 ? w.z : 0.0 );
		sa /= zb; sb /= zb; povNagib /= zb;
	}
	#ifdef USE_MAP
		diffuseColor.rgb = mix( uPovC, diffuseColor.rgb, uPov.y );
	#endif
	// tlo s više boja: vlati trave samo gdje je zeleno, a na pijesku i zemlji sitna zrna
	if ( sloj == 8 ) {
		float zel = smoothstep( 0.0, 0.05, diffuseColor.g - max( diffuseColor.r, diffuseColor.b ) );
		sb = mix( vec3( 0.82 + 0.18 * sb.g ), sb, zel ); povNagib *= 0.4 + 0.6 * zel;
	}
	// velike mrlje razbiju ponavljanje
	float mrlja = povSum( vPovW.xz * 0.21 + vPovW.y * 0.17 ) * 0.6 + povSum( vPovW.xz * 0.9 + vPovW.y * 0.6 + 7.0 ) * 0.4;
	diffuseColor.rgb *= mix( vec3( 1.0 ), sb, 0.35 + 0.65 * uPov.z ) * ( 0.91 + 0.18 * mrlja );
	povR = mix( povR, sa.w, 0.75 );
	povS = 0.55 + 0.45 * smoothstep( 0.0, 0.3, sa.z );
	povNagib *= uPov.z;
	if ( sloj == 12 ) {
		// iskre: poneko zrnce uhvati sunce, i svako iz drugog kuta
		vec3 q = floor( vPovW * 70.0 ); float z = povHash( q.xz + q.y * 3.1 ); float dalj = length( vViewPosition );
		float sj = fract( z * 57.0 + dot( normalize( cameraPosition - vPovW ), vec3( 13.0, 7.0, 11.0 ) ) );
		povIskra = step( 0.93, z ) * smoothstep( 0.9, 1.0, sj ) * ( 1.0 - smoothstep( 7.0, 16.0, dalj ) );
	}
	if ( sloj == 0 || sloj == 6 ) {
		// zid: vlaga i prašina pri dnu, tragovi kiše
		float dno = 1.0 - smoothstep( 0.05, 0.5 + 1.1 * povSum( vPovW.xz * 1.3 + 3.0 ), vPovW.y );
		float kisa = smoothstep( 0.62, 0.95, povSum( vec2( ( vPovW.x + vPovW.z ) * 2.6, vPovW.y * 0.22 ) ) );
		diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.62, 0.57, 0.48 ), dno * 0.7 ) * ( 1.0 - 0.09 * kisa );
	}
	if ( sloj == 1 || sloj == 2 || sloj == 7 ) {
		// lokve u udubinama ravnog tla
		#ifdef FLAT_SHADED
			vec3 povGore = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); // plošno sjenčanje nema vNormal
		#else
			vec3 povGore = normalize( vNormal );
		#endif
		float ravno = smoothstep( 0.97, 0.995, dot( povGore, viewMatrix[ 1 ].xyz ) );
		float n = povSum( vPovW.xz * 0.23 + 4.0 ) * 0.62 + povSum( vPovW.xz * 0.71 ) * 0.26 + povSum( vPovW.xz * 2.3 ) * 0.12;
		float prag = 0.86 - uPovMokro * ( sloj == 7 ? 0.22 : 0.34 );
		float vlazno = smoothstep( prag - 0.2, prag, n ) * ravno;
		povVoda = smoothstep( prag, prag + 0.035, n - ( sa.z - 0.3 ) * 0.16 ) * ravno;
		diffuseColor.rgb *= mix( 1.0, 0.56, max( vlazno * 0.8, povVoda ) );
		povR = mix( mix( povR, povR * 0.62, vlazno ), 0.04, povVoda );
		povNagib *= 1.0 - povVoda;
	}
}
#endif`;

const NORMALA = `
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
{
	// nagib teksture prenesi u prostor pogleda preko promjene položaja od točke do točke
	vec3 sx = dFdx( - vViewPosition ); vec3 sy = dFdy( - vViewPosition );
	vec3 r1 = cross( sy, normal ); vec3 r2 = cross( normal, sx ); float det = dot( sx, r1 );
	vec3 nag = sign( det ) * ( dot( povNagib, povDx ) * r1 + dot( povNagib, povDy ) * r2 );
	if ( abs( det ) > 1e-12 ) normal = normalize( abs( det ) * normal - nag );
}
#endif`;

const SJAJ = `
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
{
	vec3 V = geometryViewDir; float nv = max( dot( normal, V ), 0.0 );
	vec3 R = reflect( - V, normal );
	vec3 Rw = normalize( ( vec4( R, 0.0 ) * viewMatrix ).xyz );
	float f0 = mix( 0.02, 0.05, uPov.w );
	float F = f0 + ( max( 1.0 - povR, f0 ) - f0 ) * pow( 1.0 - nv, 5.0 );
	F *= mix( 0.35 + 0.65 * uPov.w, 1.0, povVoda );
	vec3 okolis = povNebo( normalize( mix( Rw, vec3( 0.0, 1.0, 0.0 ), povR * povR * 0.5 ) ) );
#ifdef SHADOWMAP_TYPE_BASIC
	if ( povR < 0.42 && F > 0.012 ) {
		vec4 o = povOdraz( - vViewPosition, R, povR );
		okolis = mix( okolis, o.rgb, o.a * ( 1.0 - smoothstep( 0.12, 0.42, povR ) ) ); // na hrapavom bi se vidjela zrnca
	}
#endif
	reflectedLight.indirectSpecular += okolis * F * povS + vec3( povIskra * 1.6 ) * povOb * uPovOdsjaj;
	reflectedLight.indirectDiffuse *= povS;
}
#endif`;

// Sjena koja je oštra uz predmet, a mekša što je dalje od njega.
const SJENA = `
			vec2 pol = vec2( 1.0 / 120.0 );
			float kut = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2832;
			#ifdef KRZNO
				kut = 1.0; // u dlaci bi se zrnatost sjene vidjela kao snijeg
			#endif
			float zakl = 0.0; float br = 0.0;
			for ( int i = 0; i < 10; i ++ ) {
				float a = kut + float( i ) * 2.39996; float r = sqrt( ( float( i ) + 0.5 ) / 10.0 ) * 0.55;
				float d = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * pol ) );
				if ( d < shadowCoord.z ) { zakl += d; br += 1.0; }
			}
			if ( br > 0.0 ) {
				float mek = clamp( ( shadowCoord.z - zakl / br ) * 310.0 * 0.035, 0.035, 0.55 );
				shadow = 0.0;
				for ( int i = 0; i < 18; i ++ ) {
					float a = kut + float( i ) * 2.39996; float r = sqrt( ( float( i ) + 0.5 ) / 18.0 ) * mek;
					shadow += texture2DCompare( shadowMap, shadowCoord.xy + vec2( cos( a ), sin( a ) ) * r * pol, shadowCoord.z );
				}
				shadow /= 18.0;
			}`;

let gotovo = false;
export function dopuniShadere() {
  if (gotovo) return;
  gotovo = true;
  const C = THREE.ShaderChunk;
  const zamijeni = (s, a, b) => {
    if (!s.includes(a)) throw new Error('Shader se promijenio: ' + a.slice(0, 60));
    return s.replace(a, () => b);
  };
  C.shadowmap_pars_fragment = zamijeni(C.shadowmap_pars_fragment, '#else\n\n\t\t\tshadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );'.replace('\n\n', C.shadowmap_pars_fragment.includes('#else\n\n') ? '\n\n' : '\n'), `#else\n${SJENA}`);
  // sjaj sunca i lampi na površini (samo ultra), uz pravo sjenčanje umjesto omotanog
  C.lights_lambert_pars_fragment = zamijeni(
    `#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )\nfloat povR = 0.8; float povS = 1.0; float povOb = 1.0;\n#endif\n${C.lights_lambert_pars_fragment}`,
    'vec3 irradiance = dotNL * directLight.color;',
    `#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
	float nl = saturate( dot( geometryNormal, directLight.direction ) );
	dotNL = mix( dotNL, nl, 0.7 );
	{
		vec3 H = normalize( directLight.direction + geometryViewDir ); float nh = saturate( dot( geometryNormal, H ) ); float nv = saturate( dot( geometryNormal, geometryViewDir ) ) + 1e-4;
		float a = max( povR * povR, 0.004 ); float a2 = a * a; float q = nh * nh * ( a2 - 1.0 ) + 1.0;
		float D = a2 / ( 3.14159 * q * q ); float k = a * 0.5; float G = 0.25 / ( ( nl * ( 1.0 - k ) + k ) * ( nv * ( 1.0 - k ) + k ) );
		float F = 0.04 + 0.96 * pow( 1.0 - saturate( dot( H, geometryViewDir ) ), 5.0 );
		reflectedLight.directSpecular += directLight.color * min( D * G * F, 24.0 ) * nl * povS * povOb;
	}
	dotNL *= povOb;
#endif
	vec3 irradiance = dotNL * directLight.color;`,
  );
  const L = THREE.ShaderLib.lambert;
  L.vertexShader = zamijeni(L.vertexShader, 'void main() {', `#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
varying vec3 vPovP; varying vec3 vPovN; varying vec3 vPovW;
#endif
void main() {
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
	mat4 povM = modelMatrix;
	#ifdef USE_INSTANCING
		povM = modelMatrix * instanceMatrix;
	#endif
	vec3 povSk = vec3( length( povM[ 0 ].xyz ), length( povM[ 1 ].xyz ), length( povM[ 2 ].xyz ) );
	vPovP = position * povSk;
	#ifdef USE_INSTANCING
		vPovP += instanceMatrix[ 3 ].xyz * 0.37; // da dva ista predmeta ne budu ista
	#endif
	vPovN = normal / max( povSk, vec3( 1e-4 ) );
	vPovW = ( povM * vec4( position, 1.0 ) ).xyz;
#endif`);
  let f = L.fragmentShader;
  f = zamijeni(f, 'void main() {', `${PARS}\nvoid main() {`);
  f = zamijeni(f, '#include <specularmap_fragment>', `#include <specularmap_fragment>\n${BOJA}`);
  f = zamijeni(f, '#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${NORMALA}`);
  f = zamijeni(f, '#include <aomap_fragment>', `${SJAJ}\n#include <aomap_fragment>`);
  f = zamijeni(f, '+ totalEmissiveRadiance;', `+ totalEmissiveRadiance;
#if defined( SHADOWMAP_TYPE_BASIC ) || defined( SHADOWMAP_TYPE_PCF )
	outgoingLight += reflectedLight.directSpecular + reflectedLight.indirectSpecular;
#endif`);
  L.fragmentShader = f;
}

const OBICNO = { value: new THREE.Vector4(-1, 1, 0, 0.12) };
const BIJELA = { value: new THREE.Color(1, 1, 1) };
export function dodajPovrsinu(sh, m) {
  const u = sh.uniforms;
  u.tPovA = POV.a;
  u.tPovB = POV.b;
  u.tProslo = POV.proslo;
  u.uProsloM = POV.prosloM;
  u.uProsloIma = POV.prosloIma;
  u.uPovMokro = POV.mokro;
  u.uPovOblak = POV.oblak;
  u.uPovVrh = POV.vrh;
  u.uPovSred = POV.sred;
  u.uPovDno = POV.dno;
  u.uPovOdsjaj = POV.odsjaj;
  const d = m?.userData;
  u.uPov = d ? (d.pov ||= { value: new THREE.Vector4(-1, 1, 0, 0.12) }) : OBICNO;
  u.uPovC = d ? (d.povC ||= { value: new THREE.Color(1, 1, 1) }) : BIJELA;
}

/** Ručno zadan razred. mapa: 1 = stara tekstura ostaje ispod reljefa, 0 = ostaje samo njezina boja. */
export function povrsina(m, ime, mapa = 1) {
  const r = RAZREDI[ime];
  m.userData.razred = ime;
  const v = [r.sloj, mapa, r.jako, r.sjaj];
  if (m.userData.pov) m.userData.pov.value.set?.(...v);
  else m.userData.pov = { value: new THREE.Vector4(...v) };
  return m;
}

// ------------------------------------------------------------------ prepoznavanje površina
const prosjeci = new Map();
let platno = null;
function prosjek(tex) {
  const im = tex?.image;
  if (!im?.width) return null;
  if (prosjeci.has(tex.source.uuid)) return prosjeci.get(tex.source.uuid);
  let c = null;
  try {
    platno ||= Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true });
    platno.clearRect(0, 0, 8, 8);
    platno.drawImage(im, 0, 0, 8, 8);
    const p = platno.getImageData(0, 0, 8, 8).data;
    const s = [0, 0, 0];
    for (let i = 0; i < 256; i += 4) for (let k = 0; k < 3; k++) s[k] += p[i + k] / 255 / 64;
    c = new THREE.Color().setRGB(...s, THREE.SRGBColorSpace);
  } catch {
    /* slika s druge adrese */
  }
  prosjeci.set(tex.source.uuid, c);
  return c;
}
const hsl = {};
const boja = new THREE.Color();
const v3 = new THREE.Vector3();
export function pogodiRazred(o, m) {
  const pr = prosjek(m.map);
  boja.copy(m.color);
  if (pr) boja.multiply(pr);
  boja.getHSL(hsl, THREE.SRGBColorSpace);
  const { h, s, l } = hsl;
  const g = o.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  g.boundingBox.getSize(v3).multiplyScalar(1);
  const S = o.matrixWorld.elements;
  const vx = v3.x * Math.hypot(S[0], S[1], S[2]);
  const vy = v3.y * Math.hypot(S[4], S[5], S[6]);
  const vz = v3.z * Math.hypot(S[8], S[9], S[10]);
  const naj = Math.max(vx, vy, vz);
  if (m.map?.userData?.razred) return m.map.userData.razred;
  const tlo = /ground|teren|tlo/i.test(o.name) || (g.type === 'PlaneGeometry' && Math.abs(S[9]) > 0.9 * Math.hypot(S[8], S[9], S[10]) && naj > 2);
  const zelena = h > 0.17 && h < 0.45 && s > 0.12;
  const smedja = h > 0.02 && h < 0.13 && s > 0.17;
  if (tlo) {
    if (zelena) return 'trava';
    if (l > 0.82) return 'beton'; // snijeg i bijeli pijesak
    if (s < 0.1) return l < 0.45 ? 'asfalt' : 'beton';
    return smedja && l < 0.62 ? 'zemlja' : 'beton';
  }
  // staza položena po brdu: vlastita mreža, široka i niska
  if (smedja && !g.parameters && naj > 6 && vy < Math.max(vx, vz) * 0.5 && l < 0.62) return 'zemlja';
  if (zelena || (s > 0.6 && !smedja)) return 'glatko';
  if (smedja) {
    if ((g.type === 'CylinderGeometry' && vy > 1.2 && l < 0.5 && Math.min(vx, vz) > 0.16 && Math.min(vx, vz) < 1.5) || o.name === 'deblo') return 'kora';
    if (g.type === 'CylinderGeometry' && vy > 1.2 && Math.min(vx, vz) >= 1.5) return 'kamen';
    if (l < 0.56) return 'drvo';
    return naj > 2.6 ? 'zbuka' : 'beton';
  }
  if (h < 0.06 && s > 0.3 && naj > 4 && !g.parameters) return 'crijep';
  if (s < 0.2) return l < 0.32 ? 'metal' : naj > 1 ? 'beton' : 'glatko';
  return 'glatko';
}

/** Svakom materijalu svijeta da razred; već razvrstane preskače, pa se smije zvati često. */
export function razvrstaj(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const l = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of l) {
      if (m?.type !== 'MeshLambertMaterial') continue;
      if (m.map && !m.userData.povCgotov) {
        m.userData.povCgotov = true;
        const p = prosjek(m.map);
        if (p) (m.userData.povC ||= { value: new THREE.Color() }).value.copy?.(p).multiply(m.color);
      }
      if (m.userData.razred) continue;
      if (m.vertexColors && !m.transparent && /ground|teren|tlo/i.test(o.name)) {
        povrsina(m, 'trava');
        continue;
      }
      if (m.transparent || m.vertexColors || m.alphaTest > 0 || m.userData.krzno) {
        m.userData.razred = 'kakav jest';
        continue;
      }
      povrsina(m, pogodiRazred(o, m));
    }
  });
}
