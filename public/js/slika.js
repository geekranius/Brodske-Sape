// Sloj slike (visoka grafika): scena se crta u HDR sliku, a zatim se dodaju
// meke sjene u kutovima (AO), blještanje jakih svjetala, film, vinjeta i
// fino zrno protiv pruga na nebu. Srednja i niska grafika crtaju izravno na
// zaslon i nemaju ovaj trošak.
import * as THREE from 'three';
import { FILM_GLSL } from './izgled.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RAZINE = 5;

export class Slika {
  constructor(renderer) {
    this.r = renderer;
    this.w = 0;
    this.h = 0;
    this.ao = true;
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
      varying vec2 vUv; uniform sampler2D tDubina; uniform vec2 uPx; uniform vec4 uProj; uniform float uNear; uniform float uFar;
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
        float R = 0.75;
        float rp = clamp(R / (z * uProj.y * 2.0), 2.0 * uPx.y, 0.12);
        float kut = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
        float o = 0.0;
        for (int i = 0; i < 10; i++) {
          float fi = (float(i) + 0.5) / 10.0;
          float a = kut + float(i) * 2.39996;
          vec2 s = vUv + vec2(cos(a) * uProj.y / uProj.x, sin(a)) * rp * sqrt(fi);
          vec3 v = poz(s, lin(s)) - p;
          float d2 = dot(v, v);
          float c = max(0.0, dot(v, n) / sqrt(d2 + 1e-4) - 0.12);
          o += c * max(0.0, 1.0 - d2 / (R * R * 2.0));
        }
        float ao = clamp(1.0 - o / 10.0 * 2.3, 0.0, 1.0);
        gl_FragColor = vec4(mix(ao, 1.0, smoothstep(55.0, 90.0, z)), z / 200.0, 0.0, 1.0);
      }`, { tDubina: { value: null }, uPx: { value: new THREE.Vector2() }, uProj: { value: new THREE.Vector4() }, uNear: { value: 0.3 }, uFar: { value: 700 } });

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
      ${FILM_GLSL}
      void main() {
        vec3 c = texture2D(tSlika, vUv).rgb;
        if (uAo > 0.0) {
          float a = mix(1.0, texture2D(tAo, vUv).x, uAo);
          // kutovi potamne prema toploj boji, a ne u sivo; jako svjetlo ostaje čisto
          float l = dot(c, vec3(0.3, 0.6, 0.1));
          c *= mix(vec3(a, a * a * 0.25 + a * 0.75, a * a * 0.3 + a * 0.7), vec3(1.0), smoothstep(0.9, 1.6, l));
        }
        c += texture2D(tSjaj, vUv).rgb * uSjaj;
        c = brodFilm(c * uEksp);
        vec2 q = vUv - 0.5;
        c *= 1.0 - dot(q, q) * uVinjeta;
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
        c += (fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }`, { tSlika: { value: null }, tSjaj: { value: null }, tAo: { value: null }, uAo: { value: 0.85 }, uSjaj: { value: 0.16 }, uVinjeta: { value: 0.42 }, uT: { value: 0 }, uEksp: { value: 1 } });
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
    if (w === this.w && h === this.h) return;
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
    this.lanac = [];
    for (let i = 1; i <= RAZINE; i++) this.lanac.push(new THREE.WebGLRenderTarget(Math.max(1, w >> i), Math.max(1, h >> i), { ...hdr, depthBuffer: false }));
  }

  oslobodi() {
    this.rt?.depthTexture?.dispose();
    this.rt?.dispose();
    this.aoA?.dispose();
    this.aoB?.dispose();
    for (const t of this.lanac || []) t.dispose();
    this.rt = null;
    this.lanac = [];
    this.w = this.h = 0;
  }

  prolaz(mat, cilj) {
    this.trokut.material = mat;
    this.r.setRenderTarget(cilj);
    this.r.render(this.scena, this.kam);
  }

  crtaj(scene, camera) {
    this.velicina();
    const r = this.r;
    const sjene = r.shadowMap.autoUpdate;
    r.setRenderTarget(this.rt);
    r.clear();
    r.render(scene, camera);
    const info = { calls: r.info.render.calls, triangles: r.info.render.triangles };
    r.shadowMap.autoUpdate = false;
    const autoClear = r.autoClear;
    r.autoClear = false;

    if (this.ao) {
      const u = this.mAo.uniforms;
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
    this.prolaz(this.mKraj, null);
    r.autoClear = autoClear;
    r.shadowMap.autoUpdate = sjene;
    this.zadnje = info;
  }
}
