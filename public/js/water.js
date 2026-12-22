// Voda: valovi, odsjaj sunca, boja neba na plitkom kutu i pjena uz obalu.
// Bez tekstura i bez dodatnih prolaza crtanja: MeshPhongMaterial s nekoliko
// redaka u shaderu, pa radi i na mobitelu. Sve vode dijele isto vrijeme.
import * as THREE from 'three';
import { dodajKameru } from './izgled.js';
import { ODRAZ_GLSL } from './povrsine.js';

export const WATER_TIME = { value: 0 };
// boja neba za odsjaj: nebo.js je mijenja s dobom dana
export const WATER_SKY = { value: new THREE.Color(0x9cc8dc) };

// shore: { kind: 'band', axis: 'z', lines: [82.4] } — obala je pravac (rijeka)
//        { kind: 'circle', x, z, r } — obala je rub kruga (jezero, bara)
//        { kind: 'elipsa', x, z, rx, rz } — obala je rub elipse
export function makeWaterMaterial({
  shallow = 0x3f8c94,
  deep = 0x235a6b,
  opacity = 0.93,
  shore = null,
  flow = [0.35, 0.05],
  scale = 1,
  foam = 1,
} = {}) {
  const mat = new THREE.MeshPhongMaterial({
    color: 0xffffff,
    specular: 0xfff3d6,
    shininess: 90,
    transparent: true,
    opacity,
  });
  mat.userData.unique = true;
  const uni = {
    uTime: WATER_TIME,
    uShallow: { value: new THREE.Color(shallow) },
    uDeep: { value: new THREE.Color(deep) },
    uSky: WATER_SKY,
    uFlow: { value: new THREE.Vector2(flow[0], flow[1]) },
    uScale: { value: scale },
    uFoam: { value: foam },
    uShoreKind: { value: shore ? { band: 1, circle: 2, elipsa: 3 }[shore.kind] : 0 },
    uShoreA: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  if (shore?.kind === 'circle') uni.uShoreA.value.set(shore.x, shore.z, shore.r, 0);
  else if (shore?.kind === 'elipsa') uni.uShoreA.value.set(shore.x, shore.z, shore.rx, shore.rz);
  else if (shore?.kind === 'band') {
    const l = shore.lines;
    uni.uShoreA.value.set(l[0] ?? 1e5, l[1] ?? 1e5, shore.axis === 'x' ? 1 : 0, 0);
  }
  mat.userData.waterUniforms = uni;
  mat.onBeforeCompile = (sh) => {
    dodajKameru(sh);
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uSky;
uniform vec2 uFlow;
uniform float uScale;
uniform float uFoam;
uniform int uShoreKind;
uniform vec4 uShoreA;
#ifdef SHADOWMAP_TYPE_BASIC
${ODRAZ_GLSL}
#endif
float wH(vec2 p) {
  float t = uTime;
  return sin(p.x * 0.42 + t * 1.15 + sin(p.y * 0.23 + t * 0.3) * 1.6) * 0.5
    + sin(p.y * 0.61 - t * 0.95 + p.x * 0.17) * 0.32
    + sin((p.x + p.y) * 1.05 + t * 1.8) * 0.16
    + sin((p.x * 1.9 - p.y * 1.4) - t * 2.6) * 0.09
    + sin((p.x * 3.1 + p.y * 2.3) + t * 3.4) * 0.045;
}
float shoreDist(vec2 p) {
  if (uShoreKind == 1) {
    float c = uShoreA.z > 0.5 ? p.x : p.y;
    return min(abs(c - uShoreA.x), abs(c - uShoreA.y));
  }
  if (uShoreKind == 2) return uShoreA.z - length(p - uShoreA.xy);
  if (uShoreKind == 3) return (1.0 - length((p - uShoreA.xy) / uShoreA.zw)) * min(uShoreA.z, uShoreA.w);
  return 1e4;
}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
vec2 wp = vWPos.xz * uScale - uFlow * uTime;
float wh = wH(wp);
float sd = shoreDist(vWPos.xz);
float depthMix = smoothstep(0.0, 9.0, sd);
vec3 wcol = mix(uShallow, uDeep, depthMix * 0.75 + 0.25 * (0.5 + 0.5 * sin(wp.x * 0.07 + wp.y * 0.05)));
wcol += vec3(0.05, 0.07, 0.06) * smoothstep(0.55, 1.0, wh);
float fl = sin(sd * 3.2 - uTime * 2.2 + wh * 1.5) * 0.5 + 0.5;
float foamAmt = uFoam * (smoothstep(0.75, 0.0, abs(sd + wh * 0.16)) * (0.2 + 0.8 * fl) * 0.6 + smoothstep(0.16, 0.0, abs(sd)) * 0.55);
float camD = length(cameraPosition - vWPos);
float near = 1.0 - smoothstep(25.0, 110.0, camD);
float streak = smoothstep(0.96, 0.995, sin(wp.y * 1.1 + sin(wp.x * 0.3) * 1.6 + wh * 0.6)) * 0.05 * near;
wcol = mix(wcol, vec3(0.93, 0.97, 0.98), clamp(foamAmt, 0.0, 1.0) * 0.85 + streak);
diffuseColor.rgb = wcol;
diffuseColor.a = mix(diffuseColor.a, 1.0, clamp(foamAmt, 0.0, 1.0) * 0.6);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  float e = 0.35;
  float hx = wH(wp + vec2(e, 0.0)) - wH(wp - vec2(e, 0.0));
  float hz = wH(wp + vec2(0.0, e)) - wH(wp - vec2(0.0, e));
  float k = 0.12 + 0.36 * near;
  vec3 nW = normalize(vec3(-hx * k, 1.0, -hz * k));
  normal = normalize((viewMatrix * vec4(nW, 0.0)).xyz);
}`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec3 vd = normalize(cameraPosition - vWPos);
  vec3 nW2 = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
  float fr = pow(1.0 - clamp(dot(vd, nW2), 0.0, 1.0), 4.0);
#ifdef SHADOWMAP_TYPE_BASIC
  // ultra: voda zrcali ono što je na slici, a gdje toga nema, nebo
  vec3 R = reflect(-normalize(vViewPosition), normal);
  vec3 zrc = povNebo(normalize((vec4(R, 0.0) * viewMatrix).xyz));
  vec4 od = povOdraz(-vViewPosition, R, 0.12);
  zrc = mix(zrc, od.rgb, od.a);
  outgoingLight = mix(outgoingLight * 0.8, zrc, clamp(0.05 + fr * 0.9, 0.0, 0.92) * (1.0 - clamp(foamAmt, 0.0, 1.0)));
#else
  outgoingLight = mix(outgoingLight, uSky, fr * 0.62);
#endif
}
#include <opaque_fragment>`,
      );
  };
  mat.customProgramCacheKey = () => 'brodWater3';
  return mat;
}
