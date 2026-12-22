// Sloj slike (visoka grafika): scena se crta u HDR sliku, a zatim se dodaju
// meke sjene u kutovima (AO), blještanje jakih svjetala, film, vinjeta i
// fino zrno protiv pruga na nebu. Srednja i niska grafika crtaju izravno na
// zaslon i nemaju ovaj trošak. Ultra još pamti prošlu sliku za odraze na mokrom tlu i
// vodi, crta sunčeve zrake kroz maglicu i malo izoštri i „ofarba” sliku kao film.
import * as THREE from 'three';
import { FILM_GLSL } from './izgled.js';
import { POV } from './povrsine.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RAZINE = 5;

export class Slika {
  constructor(renderer) {
    this.r = renderer;
    this.w = 0;
    this.h = 0;
    this.ao = true;
    this.ultra = false;
    this.zadnjiPV = new THREE.Matrix4();
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scena = new THREE.Scene();
    // jedan trokut preko cijelog zaslona
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.trokut = new THREE.Mesh(g);
    this.trokut.frustumCulled = false;
    this.scena.add(this.trokut);
    const mat = (fragmentShader, uniforms, opts = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...opts });

    this.mAo = mat(`
      varying vec2 vUv; uniform sampler2D tDubina; uniform vec2 uPx; uniform vec4 uProj; uniform float uNear; uniform float uFar; uniform float uN; uniform float uR;
      float lin(vec2 uv) { float d = texture2D(tDubina, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
      vec3 poz(vec2 uv, float z) { return vec3((uv * 2.0 - 1.0) * uProj.xy * z, -z); }
      void main() {
        float z = lin(vUv);
        if (z > 90.0) { gl_FragColor = vec4(1.0, z / 200.0, 0.0, 1.0); return; }
        vec3 p = poz(vUv, z);
        // normala iz dubine, s bliže strane ruba
        float zl = lin(vUv - vec2(uPx.x, 0.0)); float zr = lin(vUv + vec2(uPx.x, 0.0));
        float zd = lin(vUv - vec2(0.0, uPx.y)); float zu = lin(vUv + vec2(0.0, uPx.y));
        vec3 dx = abs(zl - z) < abs(zr - z) ? p - poz(vUv - vec2(uPx.x, 0.0), zl) : poz(vUv + vec2(uPx.x, 0.0), zr) - p;
        vec3 dy = abs(zd - z) < abs(zu - z) ? p - poz(vUv - vec2(0.0, uPx.y), zd) : poz(vUv + vec2(0.0, uPx.y), zu) - p;
        vec3 n = normalize(cross(dx, dy));
        float R = uR;
        float rp = clamp(R / (z * uProj.y * 2.0), 2.0 * uPx.y, 0.12);
        float kut = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        float o = 0.0;
        for (int i = 0; i < 18; i++) {
          if (float(i) >= uN) break;
          float fi = (float(i) + 0.5) / uN;
          float a = kut + float(i) * 2.39996;
          vec2 s = vUv + vec2(cos(a) * uProj.y / uProj.x, sin(a)) * rp * sqrt(fi);
          vec3 v = poz(s, lin(s)) - p;
          float d2 = dot(v, v);
          float c = max(0.0, dot(v, n) / sqrt(d2 + 1e-4) - 0.12);
          o += c * max(0.0, 1.0 - d2 / (R * R * 2.0));
        }
        float ao = clamp(1.0 - o / uN * 2.3, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(55.0, 90.0, z)), z / 200.0, 0.0, 1.0);
      }`, { tDubina: { value: null }, uPx: { value: new THREE.Vector2() }, uProj: { value: new THREE.Vector4() }, uNear: { value: 0.3 }, uFar: { value: 700 }, uN: { value: 10 }, uR: { value: 0.75 } });

    this.mZamuti = mat(`
      varying vec2 vUv; uniform sampler2D tUlaz; uniform vec2 uSmjer;
      void main() {
        vec2 c = texture2D(tUlaz, vUv).xy; float s = c.x; float w = 1.0;
        for (int i = -3; i <= 3; i++) {
          if (i == 0) continue;
          vec2 q = texture2D(tUlaz, vUv + uSmjer * float(i)).xy;
          float k = max(0.0, 1.0 - abs(q.y - c.y) * 200.0 / (0.25 + c.y * 12.0));
          s += q.x * k; w += k;
        }
        gl_FragColor = vec4(s / w, c.y, 0.0, 1.0);
      }`, { tUlaz: { value: null }, uSmjer: { value: new THREE.Vector2() } });

    // ultra: prošla slika u pola oštrine, u alfi udaljenost od kamere
    this.mProslo = mat(`
      varying vec2 vUv; uniform sampler2D tSlika; uniform sampler2D tDubina; uniform float uNear; uniform float uFar;
      void main() {
        float d = texture2D(tDubina, vUv).x;
        gl_FragColor = vec4(min(texture2D(tSlika, vUv).rgb, vec3(20.0)), min(900.0, uNear * uFar / (uFar - d * (uFar - uNear))));
      }`, { tSlika: { value: null }, tDubina: { value: null }, uNear: { value: 0.3 }, uFar: { value: 700 } });

    // ultra: sunčeve zrake. Od kamere do predmeta gleda gdje zrak nije u sjeni.
    this.mZrake = mat(`
      #include <packing>
      varying vec2 vUv; uniform sampler2D tDubina; uniform sampler2D tSjena; uniform mat4 uSjenaM; uniform mat4 uKamM; uniform vec4 uProj;
      uniform float uNear; uniform float uFar; uniform vec3 uSunce; uniform vec3 uBoja; uniform float uGusto;
      void main() {
        float d = texture2D(tDubina, vUv).x; float z = uNear * uFar / (uFar - d * (uFar - uNear));
        vec3 smjer = (uKamM * vec4((vUv * 2.0 - 1.0) * uProj.xy, -1.0, 0.0)).xyz;
        float dulj = length(smjer); float kraj = min(z * dulj, 58.0); smjer /= dulj;
        float sum = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float korak = kraj / 18.0; float s = 0.0;
        for (int i = 0; i < 18; i++) {
          vec3 p = cameraPosition + smjer * korak * (float(i) + sum);
          vec3 q = (uSjenaM * vec4(p, 1.0)).xyz;
          float sv = q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 ? 0.7 : step(q.z - 0.0006, unpackRGBAToDepth(texture2D(tSjena, q.xy)));
          s += sv * exp(-max(p.y, 0.0) * 0.09);
        }
        float c = dot(smjer, uSunce); float g = 0.72;
        float faza = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.0796 + 0.035;
        gl_FragColor = vec4(uBoja * s * korak * uGusto * faza, 1.0);
      }`, { tDubina: { value: null }, tSjena: { value: null }, uSjenaM: { value: new THREE.Matrix4() }, uKamM: { value: new THREE.Matrix4() }, uProj: { value: new THREE.Vector4() }, uNear: { value: 0.3 }, uFar: { value: 700 }, uSunce: { value: new THREE.Vector3() }, uBoja: { value: new THREE.Color() }, uGusto: { value: 0.012 } });

    this.mZrakeZamuti = mat(`
      varying vec2 vUv; uniform sampler2D tUlaz; uniform vec2 uPx;
      void main() {
        vec3 c = vec3(0.0);
        for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += texture2D(tUlaz, vUv + (vec2(x, y) - 1.5) * uPx * 1.5).rgb;
        gl_FragColor = vec4(c / 16.0, 1.0);
      }`, { tUlaz: { value: null }, uPx: { value: new THREE.Vector2() } });

    this.mSmanji = mat(`
      varying vec2 vUv; uniform sampler2D tUlaz; uniform vec2 uPx; uniform float uPrvi;
      vec3 uz(vec2 o) {
        vec3 c = min(texture2D(tUlaz, vUv + o * uPx).rgb, vec3(12.0));
        if (uPrvi > 0.5) {
          float l = max(c.r, max(c.g, c.b));
          c *= smoothstep(0.95, 1.9, l);
          c /= 1.0 + l * 0.18;
        }
        return c;
      }
      void main() {
        vec3 c = uz(vec2(0.0)) * 0.2 + (uz(vec2(-1.0, -1.0)) + uz(vec2(1.0, -1.0)) + uz(vec2(-1.0, 1.0)) + uz(vec2(1.0, 1.0))) * 0.125
          + (uz(vec2(-2.0, 0.0)) + uz(vec2(2.0, 0.0)) + uz(vec2(0.0, -2.0)) + uz(vec2(0.0, 2.0))) * 0.075;
        gl_FragColor = vec4(c, 1.0);
      }`, { tUlaz: { value: null }, uPx: { value: new THREE.Vector2() }, uPrvi: { value: 0 } });

    this.mPovecaj = mat(`
      varying vec2 vUv; uniform sampler2D tUlaz; uniform vec2 uPx;
      void main() {
        vec3 c = texture2D(tUlaz, vUv).rgb * 0.25;
        c += (texture2D(tUlaz, vUv + vec2(uPx.x, 0.0)).rgb + texture2D(tUlaz, vUv - vec2(uPx.x, 0.0)).rgb + texture2D(tUlaz, vUv + vec2(0.0, uPx.y)).rgb + texture2D(tUlaz, vUv - vec2(0.0, uPx.y)).rgb) * 0.125;
        c += (texture2D(tUlaz, vUv + uPx).rgb + texture2D(tUlaz, vUv - uPx).rgb + texture2D(tUlaz, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tUlaz, vUv + vec2(-uPx.x, uPx.y)).rgb) * 0.0625;
        gl_FragColor = vec4(c, 1.0);
      }`, { tUlaz: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });

    this.mKraj = mat(`
      varying vec2 vUv; uniform sampler2D tSlika; uniform sampler2D tSjaj; uniform sampler2D tAo; uniform float uAo; uniform float uSjaj; uniform float uVinjeta; uniform float uT; uniform float uEksp;
      uniform float uUltra; uniform sampler2D tZrake; uniform vec2 uPx;
      ${FILM_GLSL}
      void main() {
        vec3 c = texture2D(tSlika, vUv).rgb;
        if (uUltra > 0.5) {
          // izoštri, ali ne preko jakih rubova
          vec3 a = texture2D(tSlika, vUv + vec2(uPx.x, 0.0)).rgb; vec3 b = texture2D(tSlika, vUv - vec2(uPx.x, 0.0)).rgb;
          vec3 e = texture2D(tSlika, vUv + vec2(0.0, uPx.y)).rgb; vec3 f = texture2D(tSlika, vUv - vec2(0.0, uPx.y)).rgb;
          vec3 mn = min(c, min(min(a, b), min(e, f))); vec3 mx = max(c, max(max(a, b), max(e, f)));
          c = clamp(c + (c * 4.0 - a - b - e - f) * 0.16, mn, mx);
        }
        if (uAo > 0.0) {
          float a = mix(1.0, texture2D(tAo, vUv).x, uAo);
          // kutovi potamne prema toploj boji, a ne u sivo; jako svjetlo ostaje čisto
          float l = dot(c, vec3(0.3, 0.6, 0.1));
          c *= mix(vec3(a, a * a * 0.25 + a * 0.75, a * a * 0.3 + a * 0.7), vec3(1.0), smoothstep(0.9, 1.6, l));
        }
        c += texture2D(tSjaj, vUv).rgb * uSjaj;
        if (uUltra > 0.5) {
          c += texture2D(tZrake, vUv).rgb;
          // film: mekši vrhovi, dublje sjene, hladne sjene i toplo svjetlo, manje „plastične” boje
          c *= uEksp * 0.66;
          c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          // zelena je u stvarnosti zagasitija nego na ekranu
          float zel = clamp((c.g - max(c.r, c.b)) * 3.2, 0.0, 1.0);
          c = mix(vec3(l), c, 1.05 - 0.3 * zel); c.r += zel * l * 0.1;
          c *= mix(vec3(0.93, 0.99, 1.08), vec3(1.03, 1.0, 0.95), smoothstep(0.0, 0.5, l));
        } else c = brodFilm(c * uEksp);
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * uVinjeta;
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
        c += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }`, { tSlika: { value: null }, tSjaj: { value: null }, tAo: { value: null }, uAo: { value: 0.85 }, uSjaj: { value: 0.16 }, uVinjeta: { value: 0.42 }, uT: { value: 0 }, uEksp: { value: 1 }, uUltra: { value: 0 }, tZrake: { value: null }, uPx: { value: new THREE.Vector2() } });
    this.vel = new THREE.Vector2();
  }

  // može li ovaj uređaj crtati u HDR sliku
  static podrzano(renderer) {
    return !!(renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  }

  velicina() {
    this.r.getDrawingBufferSize(this.vel);
    const w = this.vel.x;
    const h = this.vel.y;
    if (w === this.w && h === this.h && this.ultra === !!this.proslo) return;
    this.oslobodi();
    this.w = w;
    this.h = h;
    const hdr = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    // na gustim zaslonima je rub ionako fin, pa je dovoljno 2 uzorka
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...hdr, samples: w * h > 3.2e6 ? 2 : 4 });
    this.rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const aw = Math.max(1, w >> 1);
    const ah = Math.max(1, h >> 1);
    const obicno = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, type: THREE.HalfFloatType };
    this.aoA = new THREE.WebGLRenderTarget(aw, ah, obicno);
    this.aoB = new THREE.WebGLRenderTarget(aw, ah, obicno);
    if (this.ultra) {
      this.proslo = new THREE.WebGLRenderTarget(aw, ah, { ...hdr, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      this.zrakeA = new THREE.WebGLRenderTarget(aw, ah, obicno);
      this.zrakeB = new THREE.WebGLRenderTarget(aw, ah, obicno);
    }
    this.lanac = [];
    for (let i = 1; i <= RAZINE; i++) this.lanac.push(new THREE.WebGLRenderTarget(Math.max(1, w >> i), Math.max(1, h >> i), { ...hdr, depthBuffer: false }));
  }

  oslobodi() {
    this.rt?.depthTexture?.dispose();
    this.rt?.dispose();
    this.aoA?.dispose();
    this.aoB?.dispose();
    for (const t of this.lanac || []) t.dispose();
    this.proslo?.dispose();
    this.zrakeA?.dispose();
    this.zrakeB?.dispose();
    this.proslo = this.zrakeA = this.zrakeB = null;
    POV.proslo.value = null;
    POV.prosloIma.value = 0;
    this.rt = null;
    this.lanac = [];
    this.w = this.h = 0;
  }

  prolaz(mat, cilj) {
    this.trokut.material = mat;
    this.r.setRenderTarget(cilj);
    this.r.render(this.scena, this.kam);
  }

  crtaj(scene, camera, rig = null) {
    this.velicina();
    const r = this.r;
    if (this.ultra) {
      camera.updateMatrixWorld();
      POV.proslo.value = this.proslo.texture;
      POV.prosloM.value.multiplyMatrices(this.zadnjiPV, camera.matrixWorld);
    }
    const sjene = r.shadowMap.autoUpdate;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, camera);
    const info = { calls: r.info.render.calls, triangles: r.info.render.triangles };
    r.shadowMap.autoUpdate = false;
    const autoClear = r.autoClear;
    r.autoClear = false;

    if (this.ultra) this.ultraProlazi(camera, rig);
    if (this.ao) {
      const u = this.mAo.uniforms;
      u.uN.value = this.ultra ? 18 : 10;
      u.uR.value = this.ultra ? 1.1 : 0.75;
      u.tDubina.value = this.rt.depthTexture;
      u.uPx.value.set(1 / this.aoA.width, 1 / this.aoA.height);
      const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
      u.uProj.value.set(ty * camera.aspect, ty, 0, 0);
      u.uNear.value = camera.near;
      u.uFar.value = camera.far;
      this.prolaz(this.mAo, this.aoA);
      const z = this.mZamuti.uniforms;
      z.tUlaz.value = this.aoA.texture;
      z.uSmjer.value.set(1 / this.aoA.width, 0);
      this.prolaz(this.mZamuti, this.aoB);
      z.tUlaz.value = this.aoB.texture;
      z.uSmjer.value.set(0, 1 / this.aoA.height);
      this.prolaz(this.mZamuti, this.aoA);
    }

    let ulaz = this.rt;
    const s = this.mSmanji.uniforms;
    this.lanac.forEach((t, i) => {
      s.tUlaz.value = ulaz.texture;
      s.uPx.value.set(1 / ulaz.width, 1 / ulaz.height);
      s.uPrvi.value = i === 0 ? 1 : 0;
      this.prolaz(this.mSmanji, t);
      ulaz = t;
    });
    const p = this.mPovecaj.uniforms;
    for (let i = this.lanac.length - 1; i > 0; i--) {
      p.tUlaz.value = this.lanac[i].texture;
      p.uPx.value.set(1 / this.lanac[i].width, 1 / this.lanac[i].height);
      this.prolaz(this.mPovecaj, this.lanac[i - 1]);
    }

    const k = this.mKraj.uniforms;
    k.tSlika.value = this.rt.texture;
    k.tSjaj.value = this.lanac[0].texture;
    k.tAo.value = this.aoA.texture;
    k.uAo.value = this.ao ? 0.9 : 0;
    k.uT.value = (k.uT.value + 1.37) % 61;
    k.uEksp.value = r.toneMappingExposure;
    k.uUltra.value = this.ultra ? 1 : 0;
    k.tZrake.value = this.zrakeB?.texture || null;
    k.uPx.value.set(1 / this.w, 1 / this.h);
    k.uSjaj.value = this.ultra ? 0.2 : 0.16;
    this.prolaz(this.mKraj, null);
    r.autoClear = autoClear;
    r.shadowMap.autoUpdate = sjene;
    this.zadnje = info;
  }

  ultraProlazi(camera, rig) {
    const p = this.mProslo.uniforms;
    p.tSlika.value = this.rt.texture;
    p.tDubina.value = this.rt.depthTexture;
    p.uNear.value = camera.near;
    p.uFar.value = camera.far;
    // slika se piše tek kad je ova gotova, pa odrazi uvijek čitaju prošlu
    this.prolaz(this.mProslo, this.proslo);
    this.zadnjiPV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    POV.prosloIma.value = 1;

    const sun = rig?.sun;
    const mapa = sun?.shadow.map?.texture;
    const u = this.mZrake.uniforms;
    const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / camera.zoom;
    u.tDubina.value = this.rt.depthTexture;
    u.tSjena.value = mapa || null;
    if (sun) {
      u.uSjenaM.value.copy(sun.shadow.matrix);
      u.uSunce.value.copy(sun.position).sub(sun.target.position).normalize();
      u.uBoja.value.copy(sun.color).multiplyScalar(sun.intensity);
    }
    u.uKamM.value.copy(camera.matrixWorld);
    u.uProj.value.set(ty * camera.aspect, ty, 0, 0);
    u.uNear.value = camera.near;
    u.uFar.value = camera.far;
    // u špiljama nema sunca; izjutra i navečer je sunce nisko i maglica gušća
    u.uGusto.value = !mapa || rig.mood === 'cave' ? 0 : 0.004 + 0.02 * (1 - THREE.MathUtils.smoothstep(u.uSunce.value.y, 0.4, 0.75));
    this.kamera ||= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // cameraPosition u shaderu mora biti prava kamera
    this.kamera.position.setFromMatrixPosition(camera.matrixWorld);
    this.kamera.updateMatrixWorld();
    const stara = this.kam;
    this.kam = this.kamera;
    this.prolaz(this.mZrake, this.zrakeA);
    this.kam = stara;
    const z = this.mZrakeZamuti.uniforms;
    z.tUlaz.value = this.zrakeA.texture;
    z.uPx.value.set(1 / this.zrakeA.width, 1 / this.zrakeA.height);
    this.prolaz(this.mZrakeZamuti, this.zrakeB);
  }
}
