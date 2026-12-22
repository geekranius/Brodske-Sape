// Zajednički izgled cijele igre: mekše svjetlo, zračna perspektiva i film.
// Mijenja dijelove Three.js shadera prije prvog crtanja, pa vrijedi za sve
// svjetove i sve materijale, i za one koji se tek dodaju.
import * as THREE from 'three';

// Isti „film” za izravno crtanje (mobitel) i za sloj slike (slika.js):
// boje ostaju žive, svijetli dijelovi se meko stisnu, sjene ne propadnu u crno.
export const FILM_GLSL = `
vec3 brodFilm(vec3 c) {
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off * 0.6;
  float peak = max(c.r, max(c.g, c.b));
  const float start = 0.66;
  if (peak > start) {
    float d = 1.0 - start;
    float np = 1.0 - d * d / (peak + d - start);
    c *= np / peak;
    float g = 1.0 - 1.0 / (0.18 * (peak - np) + 1.0);
    c = mix(c, vec3(np), g);
  }
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 1.1);
  return clamp(c, 0.0, 1.0);
}`;

export const KAMERA = { value: new THREE.Vector4(0, 1, 1, 0.7) };
export const ZASLON = { value: new THREE.Vector2(1, 1) };
// materijali s vlastitim onBeforeCompile zovu ovo da i njih kamera može razrijediti
export function dodajKameru(sh) {
  sh.uniforms.uKamera = KAMERA;
  sh.uniforms.uZaslon = ZASLON;
}
const vel = new THREE.Vector2();
export function javiKameru(renderer, camera, pas) {
  renderer.getDrawingBufferSize(vel);
  ZASLON.value.copy(vel);
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const d = pas ? camera.position.distanceTo(pas) - 1.5 : 0;
  KAMERA.value.set(Math.max(0, d), t * camera.aspect, t, 0.7);
}

let ukljuceno = false;
export function ukljuciIzgled(renderer) {
  if (!ukljuceno) {
    ukljuceno = true;
    const C = THREE.ShaderChunk;
    C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(
      'vec3 CustomToneMapping( vec3 color ) { return color; }',
      `${FILM_GLSL}\nvec3 CustomToneMapping( vec3 color ) { return brodFilm( color * toneMappingExposure ); }`,
    );
    // svjetlo se omota oko oblika: nema oštrog crnog ruba na okruglim stvarima
    C.lights_lambert_pars_fragment = C.lights_lambert_pars_fragment.replace(
      'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
      `float dotNL = saturate( ( dot( geometryNormal, directLight.direction ) + 0.22 ) / 1.22 );
	dotNL *= dotNL * ( 1.35 - 0.35 * dotNL );`,
    );
    // magla prema suncu dobije njegovu boju (vrijedi za osvijetljene materijale)
    // Što stane između kamere i psa (tenda, stup, znak, grana), točkasto se
    // razrijedi, pa se pas uvijek vidi. Isto vrijedi za sve što je kameri pred nosom.
    C.fog_pars_fragment += `
#ifdef USE_FOG
	uniform vec4 uKamera; // udaljenost psa, tan(fov/2) * omjer, tan(fov/2), najmanja udaljenost
	uniform vec2 uZaslon;
#endif`;
    THREE.Material.prototype.onBeforeCompile = function (sh) { dodajKameru(sh); };
    C.fog_fragment = `#ifdef USE_FOG
	if ( uKamera.x > 0.0 && vFogDepth < uKamera.x ) {
		vec2 kp = ( gl_FragCoord.xy / uZaslon * 2.0 - 1.0 ) * uKamera.yz * vFogDepth;
		float kd = length( kp * vec2( 1.0, 0.8 ) + vec2( 0.0, 0.12 ) );
		float rijetko = max( ( 1.0 - smoothstep( 0.55, 1.05, kd ) ) * ( 1.0 - smoothstep( uKamera.x - 0.5, uKamera.x, vFogDepth ) ), 1.0 - smoothstep( uKamera.w, uKamera.w * 1.9, vFogDepth ) );
		vec2 kt = mod( floor( gl_FragCoord.xy ), 4.0 );
		float km = fract( ( kt.x * 5.0 + kt.y * 11.0 + kt.x * kt.y * 3.0 ) / 16.0 + 0.03 );
		if ( rijetko * 0.86 > km ) discard;
	}
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 bojaMagle = fogColor;
	#if defined( LAMBERT ) || defined( PHONG ) || defined( STANDARD )
	#if NUM_DIR_LIGHTS > 0
		float premaSuncu = max( 0.0, dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) );
		bojaMagle += directionalLights[ 0 ].color * pow( premaSuncu, 6.0 ) * 0.09;
	#endif
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, bojaMagle, fogFactor );
#endif`;
  }
  renderer.toneMapping = THREE.CustomToneMapping;
  renderer.toneMappingExposure = 1;
}

// Šum u prostoru svijeta: razbija ponavljanje tekstura na velikim površinama.
export const SUM_GLSL = `
float bsHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bsSum(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bsHash(i), bsHash(i + vec2(1.0, 0.0)), f.x), mix(bsHash(i + vec2(0.0, 1.0)), bsHash(i + vec2(1.0, 1.0)), f.x), f.y);
}`;
