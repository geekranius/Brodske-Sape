// Efekti: čestice (jedan crtež za sve), valovi, kupole, stupovi svjetla, vrpce i otisci šapa.
// Sve oblike crtamo sami u jednu malu sliku, pa igra ne učitava nijednu datoteku.
import * as THREE from 'three';

const MAX = 2400;
const PI2 = Math.PI * 2;
const slucajno = (a, b) => a + Math.random() * (b - a);
const izlaz = (t) => 1 - (1 - t) ** 3;

// ------------------------------------------------------------------ oblici čestica (4 × 4)
export const OBLICI = ['tocka', 'iskra', 'dim', 'sapa', 'srce', 'zvijezda', 'list', 'nota', 'kap', 'pahulja', 'papir', 'prsten', 'kost', 'crta', 'latica', 'zzz'];
const OB = Object.fromEntries(OBLICI.map((o, i) => [o, i]));
function crtajOblike() {
  const N = 96;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * 4;
  const c = cv.getContext('2d');
  const mrlja = (r, stupnjevi) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    for (const [k, a] of stupnjevi) g.addColorStop(k, `rgba(255,255,255,${a})`);
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
  };
  const krug = (x, y, rx, ry = rx, kut = 0) => {
    c.beginPath();
    c.ellipse(x, y, rx, ry, kut, 0, PI2);
    c.fill();
  };
  const zvijezda = (n, R, r) => {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * PI2 - Math.PI / 2;
      const d = i % 2 ? r : R;
      c.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    c.closePath();
    c.fill();
  };
  const crtaj = {
    tocka: () => mrlja(44, [[0, 1], [0.25, 0.85], [0.55, 0.28], [1, 0]]),
    iskra: () => {
      mrlja(40, [[0, 0.9], [0.3, 0.25], [1, 0]]);
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
        c.lineTo(Math.cos(a + Math.PI / 4) * 6, Math.sin(a + Math.PI / 4) * 6);
      }
      c.fill();
    },
    dim: () => {
      for (const [x, y, r] of [[0, 0, 30], [-14, 6, 24], [15, 4, 25], [4, -14, 22], [-8, -12, 20]]) {
        c.save();
        c.translate(x, y);
        mrlja(r, [[0, 0.5], [0.6, 0.3], [1, 0]]);
        c.restore();
      }
    },
    sapa: () => {
      krug(0, 14, 19, 16);
      for (const [x, y, k] of [[-25, -4, -0.4], [-10, -21, -0.1], [10, -21, 0.1], [25, -4, 0.4]]) krug(x, y, 8.5, 12, k);
    },
    srce: () => {
      c.beginPath();
      c.moveTo(0, 34);
      c.bezierCurveTo(-52, -2, -30, -42, 0, -16);
      c.bezierCurveTo(30, -42, 52, -2, 0, 34);
      c.fill();
    },
    zvijezda: () => zvijezda(5, 40, 17),
    list: () => {
      c.beginPath();
      c.moveTo(0, -38);
      c.quadraticCurveTo(28, -4, 0, 38);
      c.quadraticCurveTo(-28, -4, 0, -38);
      c.fill();
    },
    nota: () => {
      krug(-12, 24, 14, 10, -0.4);
      c.fillRect(-2, -34, 6, 60);
      c.beginPath();
      c.moveTo(4, -34);
      c.quadraticCurveTo(26, -22, 22, 4);
      c.quadraticCurveTo(18, -12, 4, -14);
      c.fill();
    },
    kap: () => {
      c.beginPath();
      c.moveTo(0, -36);
      c.quadraticCurveTo(24, 2, 18, 18);
      c.arc(0, 16, 19, 0, Math.PI);
      c.quadraticCurveTo(-24, 2, 0, -36);
      c.fill();
    },
    pahulja: () => {
      c.lineWidth = 5;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * Math.PI) / 3);
        c.beginPath();
        for (const [x, y] of [[0, 0], [0, -38]]) c.lineTo(x, y);
        c.moveTo(-10, -32);
        c.lineTo(0, -22);
        c.lineTo(10, -32);
        c.stroke();
        c.restore();
      }
    },
    papir: () => c.fillRect(-18, -28, 36, 56),
    prsten: () => {
      c.lineWidth = 7;
      c.beginPath();
      c.arc(0, 0, 34, 0, PI2);
      c.stroke();
    },
    kost: () => {
      c.save();
      c.rotate(-0.6);
      c.fillRect(-24, -7, 48, 14);
      for (const x of [-26, 26]) for (const y of [-9, 9]) krug(x, y, 11);
      c.restore();
    },
    crta: () => {
      c.save();
      c.scale(0.16, 1);
      mrlja(46, [[0, 1], [0.5, 0.7], [1, 0]]);
      c.restore();
    },
    latica: () => krug(0, 0, 18, 32, 0.4),
    zzz: () => {
      c.font = '900 76px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('Z', 0, 4);
    },
  };
  OBLICI.forEach((o, i) => {
    c.save();
    c.translate((i % 4) * N + N / 2, Math.floor(i / 4) * N + N / 2);
    c.fillStyle = c.strokeStyle = '#fff';
    crtaj[o]();
    c.restore();
  });
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
let slikaOblika = null;
const oblici = () => (slikaOblika ||= crtajOblike());

// Boja se piše već pomnožena s prozirnošću, a udio „sjaja” kaže koliko se zbraja s pozadinom.
// Zato dim i iskre idu u isti crtež, bez razvrstavanja.
const MIJESANJE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const KRAJ = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`;

function materijalCestica() {
  return new THREE.ShaderMaterial({
    ...MIJESANJE,
    uniforms: { tO: { value: oblici() }, uVis: { value: 600 } },
    vertexShader: `attribute vec4 aBoja; attribute vec4 aSto; varying vec4 vB; varying vec4 vS; uniform float uVis;
void main() {
  vB = aBoja; vS = aSto;
  vec4 p = modelViewMatrix * vec4( position, 1.0 );
  // čestica tik pred kamerom ne smije prekriti cijelu sliku
  vB.a *= smoothstep( 0.35, 1.1, -p.z );
  gl_Position = projectionMatrix * p;
  // velika mekana čestica ne smije imati ravan rez ondje gdje dira tlo: dubina joj je malo bliže kameri
  vec4 bl = projectionMatrix * vec4( p.xy, min( p.z + aSto.x * 0.5, -0.4 ), 1.0 );
  gl_Position.z = bl.z / bl.w * gl_Position.w;
  gl_PointSize = min( 420.0, aSto.x * uVis * projectionMatrix[1][1] / max( 0.2, -p.z ) );
}`,
    fragmentShader: `uniform sampler2D tO; varying vec4 vB; varying vec4 vS;
void main() {
  vec2 q = gl_PointCoord - 0.5; float c = cos( vS.y ); float s = sin( vS.y );
  q = vec2( q.x * c - q.y * s, q.x * s + q.y * c );
  if ( max( abs( q.x ), abs( q.y ) ) > 0.49 ) discard;
  vec2 k = vec2( mod( vS.z, 4.0 ), floor( vS.z / 4.0 ) );
  float a = texture2D( tO, ( k + q + 0.5 ) / 4.0 ).a * vB.a;
  if ( a < 0.004 ) discard;
  gl_FragColor = vec4( vB.rgb, 1.0 );${KRAJ}
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - vS.w ) );
}`,
  });
}

// val po tlu, zvučni luk ili ploča svjetla: sve je ista ploha s drugim brojkama
const matVala = (boja, { luk = 0, sjaj = 0.7, debljina = 0.22, puni = 0 } = {}) => new THREE.ShaderMaterial({
  ...MIJESANJE,
  side: THREE.DoubleSide,
  uniforms: { uB: { value: new THREE.Color(boja) }, uA: { value: 1 }, uD: { value: debljina }, uL: { value: luk }, uS: { value: sjaj }, uP: { value: puni } },
  vertexShader: 'varying vec2 vU; void main() { vU = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
  fragmentShader: `uniform vec3 uB; uniform float uA; uniform float uD; uniform float uL; uniform float uS; uniform float uP; varying vec2 vU;
void main() {
  float r = length( vU ); if ( r > 1.0 ) discard;
  float t = ( 1.0 - r ) / uD;
  float a = r > 1.0 - uD ? pow( 1.0 - t, 1.6 ) * smoothstep( 0.0, 0.1, t ) * 1.25 : 0.0;
  a += uP * pow( 1.0 - r, 1.7 );
  if ( uL > 0.0 ) a *= smoothstep( uL, uL * 0.55, abs( atan( vU.x, vU.y ) ) );
  a *= uA; if ( a < 0.003 ) discard;
  gl_FragColor = vec4( uB, 1.0 );${KRAJ}
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * ( 1.0 - uS ) );
}`,
});
const matKupole = (boja) => new THREE.ShaderMaterial({
  ...MIJESANJE,
  side: THREE.DoubleSide,
  uniforms: { uB: { value: new THREE.Color(boja) }, uA: { value: 1 } },
  vertexShader: 'varying vec3 vN; varying vec3 vP; varying float vY; void main() { vN = normalize( normalMatrix * normal ); vY = position.y; vec4 p = modelViewMatrix * vec4( position, 1.0 ); vP = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 uB; uniform float uA; varying vec3 vN; varying vec3 vP; varying float vY;
void main() {
  float rub = pow( 1.0 - abs( dot( normalize( vN ), normalize( - vP ) ) ), 2.2 );
  float a = ( rub * 0.75 + 0.03 + 0.55 * pow( 1.0 - clamp( vY, 0.0, 1.0 ), 9.0 ) ) * uA * smoothstep( 0.6, 2.5, - vP.z );
  gl_FragColor = vec4( uB, 1.0 );${KRAJ}
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * 0.35 );
}`,
});
const matStupa = (boja) => new THREE.ShaderMaterial({
  ...MIJESANJE,
  side: THREE.DoubleSide,
  uniforms: { uB: { value: new THREE.Color(boja) }, uA: { value: 1 }, uT: { value: 0 } },
  vertexShader: 'varying vec2 vU; varying vec3 vN; varying vec3 vP; void main() { vU = uv; vN = normalize( normalMatrix * normal ); vec4 p = modelViewMatrix * vec4( position, 1.0 ); vP = p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 uB; uniform float uA; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vP;
void main() {
  float rub = pow( abs( dot( normalize( vN ), normalize( - vP ) ) ), 1.5 );
  float x = vU.x * 40.0; float n = fract( sin( floor( x ) * 91.7 ) * 4375.5 );
  // svijetle niti jure uvis različitom brzinom
  float nit = smoothstep( 0.5, 0.0, abs( fract( x ) - 0.5 ) ) * smoothstep( 0.75, 1.0, fract( n * 7.0 + vU.y * 0.8 - uT * ( 0.6 + n ) ) );
  float a = uA * rub * pow( 1.0 - vU.y, 1.3 ) * ( 0.4 + 1.3 * nit ) * smoothstep( 0.8, 3.0, - vP.z );
  gl_FragColor = vec4( uB * ( 1.0 + nit ), 1.0 );${KRAJ}
  gl_FragColor = vec4( gl_FragColor.rgb * a, a * 0.12 );
}`,
});

const G_PLOHA = new THREE.PlaneGeometry(2, 2);
const G_KUPOLA = new THREE.SphereGeometry(1, 40, 18, 0, PI2, 0, Math.PI / 2);
const G_STUP = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0);
const RGB = new THREE.Color();
const HSL = {};

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.mnozi = 1; // manje čestica na nižoj kvaliteti (vidi postaviKvalitetu)
    this.manjePokreta = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.particles = [];
    const geo = new THREE.BufferGeometry();
    this.poz = new Float32Array(MAX * 3);
    this.boje = new Float32Array(MAX * 4);
    this.sto = new Float32Array(MAX * 4);
    geo.setAttribute('position', new THREE.BufferAttribute(this.poz, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aBoja', new THREE.BufferAttribute(this.boje, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aSto', new THREE.BufferAttribute(this.sto, 4).setUsage(THREE.DynamicDrawUsage));
    geo.setDrawRange(0, 0);
    this.geo = geo;
    const mat = materijalCestica();
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;
    const v = new THREE.Vector2();
    this.points.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      mat.uniforms.uVis.value = (rt ? rt.height : r.getDrawingBufferSize(v).y) / 2;
    };
    scene.add(this.points);
    this.stvari = []; // valovi, kupole, stupovi, vrpce: { o, korak(dt) → traje li još }
    this.izvori = [];
    this.queue = [];
    this.otisci = null;
  }

  postaviKvalitetu(q) {
    this.mnozi = q === 'low' ? 0.45 : q === 'medium' ? 0.7 : 1;
  }

  // ---------------------------------------------------------------- čestice
  /** Jedna čestica; veza = predmet uz koji se miče (aura oko psa). */
  cestica(o) {
    if (this.particles.length >= MAX) return;
    RGB.set(o.boja ?? 0xffffff);
    const j = o.jako ?? 1;
    const life = o.life ?? 1;
    this.particles.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, life, maxLife: life,
      r: RGB.r * j, g: RGB.g * j, b: RGB.b * j, a: o.a ?? 1, gravity: o.gravity ?? 0, otpor: o.otpor || 0,
      size: o.size ?? 0.16, rast: o.rast ?? 0, rot: o.rot || 0, vr: o.vr || 0, ob: OB[o.oblik] ?? 0, sjaj: o.sjaj ?? 0.7,
      floor: o.floor ?? -Infinity, veza: o.veza || null, njise: o.njise || 0, faza: Math.random() * 6,
      treperi: o.treperi || 0,
    });
  }

  burst(pos, color = 0xffce7a, count = 18, speed = 5, opts = {}) {
    RGB.set(color).getHSL(HSL);
    // svijetle boje su čarolija (iskre), tamne su komadići zemlje, kože ili sjene
    const cista = opts.oblik ?? null;
    const svijetli = opts.sjaj ?? (HSL.l > 0.42 && HSL.s > 0.15 ? 0.7 : 0);
    const n = Math.max(1, Math.round(count * this.mnozi));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI2;
      const up = (opts.up ?? 0.8) + Math.random() * 1.6;
      const sp = speed * (0.35 + Math.random() * 0.8);
      const vel = (opts.size ?? 0.16) * slucajno(0.7, 1.5) * (svijetli ? 1.5 : 1);
      this.cestica({
        x: pos.x, y: pos.y + (opts.yOff || 0), z: pos.z,
        vx: Math.cos(a) * sp * (opts.spread ?? 1), vy: up * (opts.rise ?? 1), vz: Math.sin(a) * sp * (opts.spread ?? 1),
        life: (opts.life ?? 1.1) * (0.6 + Math.random() * 0.8),
        boja: color, jako: svijetli ? slucajno(1, 1.7) : slucajno(0.8, 1.15),
        gravity: opts.gravity ?? 6, otpor: opts.otpor ?? (svijetli ? 1.2 : 0), floor: opts.floor ?? 0.03,
        size: vel, oblik: cista || (svijetli && i % 3 === 0 ? 'iskra' : 'tocka'), sjaj: svijetli,
        rot: cista ? slucajno(-0.5, 0.5) : 0, vr: opts.vr ?? (cista ? slucajno(-2, 2) : 0), rast: opts.rast || 0, treperi: svijetli && !cista ? 0.4 : 0,
      });
    }
  }

  // mekani oblačić koji se širi i nestaje
  dim(pos, boja, n = 5, { v = 1, size = 0.34, life = 0.8, a = 0.5, up = 0.5, r = 0.15 } = {}) {
    n = Math.max(1, Math.round(n * this.mnozi));
    for (let i = 0; i < n; i++) {
      const k = Math.random() * PI2;
      const s = v * slucajno(0.4, 1.1);
      this.cestica({ x: pos.x + Math.cos(k) * r, y: pos.y + slucajno(0, 0.1), z: pos.z + Math.sin(k) * r, vx: Math.cos(k) * s, vy: up * slucajno(0.4, 1.2), vz: Math.sin(k) * s, otpor: 2.6, life: life * slucajno(0.7, 1.3), boja, a, size: size * slucajno(0.7, 1.2), rast: 1.5, oblik: 'dim', sjaj: 0, rot: k, vr: slucajno(-0.8, 0.8) });
    }
  }

  // ---------------------------------------------------------------- veći oblici
  stvar(o, traje, korak) {
    this.scene.add(o);
    const s = { o, t: 0, traje, korak };
    this.stvari.push(s);
    korak(0, 0, o);
    return s;
  }

  /** Val po tlu: od radius do radius × rast. */
  ring(pos, color = 0xffce7a, radius = 0.6, life = 0.6, opts = {}) {
    const m = new THREE.Mesh(G_PLOHA, matVala(color, opts));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(pos);
    m.position.y += 0.05;
    m.renderOrder = 5;
    const rast = opts.rast ?? (radius > 1 ? 2.4 : 3.6);
    return this.stvar(m, life, (u) => {
      m.scale.setScalar(Math.max(0.01, radius * (1 + izlaz(u) * (rast - 1))));
      m.material.uniforms.uA.value = (opts.jako ?? 0.85) * (1 - u) ** 1.3;
    });
  }

  /** Zvučni luk iz njuške: ide naprijed i širi se. */
  luk(pos, ry, color, dokle = 3, life = 0.45, kasni = 0) {
    const nastavi = () => {
      const m = new THREE.Mesh(G_PLOHA, matVala(color, { luk: 0.75, debljina: 0.16, sjaj: 0.6 }));
      m.position.copy(pos);
      m.rotation.set(-Math.PI / 2, ry + Math.PI, 0, 'YXZ');
      m.renderOrder = 5;
      this.stvar(m, life, (u) => {
        m.scale.setScalar(0.25 + izlaz(u) * dokle);
        m.material.uniforms.uA.value = 0.9 * (1 - u) ** 1.2;
      });
    };
    if (kasni) this.poslije(kasni, nastavi);
    else nastavi();
  }

  /** Prozirna kupola koja se širi (njuh, magnet, pjesma). */
  kupola(pos, color, R = 8, life = 1.1, jako = 0.8) {
    const m = new THREE.Mesh(G_KUPOLA, matKupole(color));
    m.position.copy(pos);
    m.renderOrder = 5;
    return this.stvar(m, life, (u) => {
      m.scale.setScalar(Math.max(0.01, R * izlaz(u)));
      m.material.uniforms.uA.value = jako * (1 - u) ** 1.4;
    });
  }

  /** Stup svjetla; veza = pas uz kojeg se miče. */
  stup(pos, color, { r = 0.8, h = 9, life = 1.6, jako = 0.9, veza = null } = {}) {
    const m = new THREE.Mesh(G_STUP, matStupa(color));
    m.position.copy(pos);
    m.renderOrder = 5;
    return this.stvar(m, life, (u, dt) => {
      const s = izlaz(Math.min(1, u * 4));
      m.scale.set(r * (0.6 + 0.4 * s + u * 0.35), h * s, r * (0.6 + 0.4 * s + u * 0.35));
      if (veza) m.position.copy(veza.position);
      m.material.uniforms.uT.value += dt * 1.6;
      m.material.uniforms.uA.value = jako * Math.min(1, u * 12) * (1 - u) ** 0.9;
    });
  }

  /** Mekani bljesak svjetla na jednom mjestu. */
  bljesak(pos, color, size = 2.4, life = 0.35, a = 0.7) {
    this.cestica({ x: pos.x, y: pos.y, z: pos.z, boja: color, jako: 1.6, size, rast: 0.5, life, a: this.manjePokreta ? a * 0.4 : a, sjaj: 1 });
  }

  /** Vrpca svjetla koja ostaje iza predmeta. Vrati { stop() }. */
  vrpca(veza, color, { visina = 0.6, sirina = 0.4, traje = 1, rep = 0.45, boje = null } = {}) {
    const N = 26;
    const poz = new Float32Array(N * 6);
    const boj = new Float32Array(N * 8);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(poz, 3));
    g.setAttribute('aB', new THREE.BufferAttribute(boj, 4));
    const ix = [];
    for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      ...MIJESANJE,
      side: THREE.DoubleSide,
      vertexShader: 'attribute vec4 aB; varying vec4 vB; void main() { vB = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec4 vB; void main() { gl_FragColor = vec4( vB.rgb, 1.0 );${KRAJ}\n gl_FragColor = vec4( gl_FragColor.rgb * vB.a, vB.a * 0.35 ); }`,
    }));
    m.frustumCulled = false;
    m.renderOrder = 5;
    m.userData.vlastita = true;
    const put = [];
    const c = new THREE.Color();
    const paleta = (boje || [color]).map((b) => new THREE.Color(b));
    let vrijeme = 0;
    let s = null;
    s = this.stvar(m, traje + rep, (u, dt) => {
      if (!s) return;
      vrijeme += dt;
      const p = veza.position;
      const z = put[0];
      if (z && Math.hypot(p.x - z.x, p.z - z.z) > 6) put.length = 0; // skok na drugo mjesto
      if (vrijeme < s.dokle && (!z || Math.hypot(p.x - z.x, p.y - z.y, p.z - z.z) > 0.12)) put.unshift({ x: p.x, y: p.y, z: p.z, t: vrijeme });
      while (put.length && (put.length > N - 1 || vrijeme - put[put.length - 1].t > rep)) put.pop();
      for (let i = 0; i < N; i++) {
        const q = i === 0 && vrijeme < s.dokle ? p : put[Math.min(put.length - 1, i - (vrijeme < s.dokle ? 1 : 0))] || p;
        const k = q.t === undefined ? 0 : Math.min(1, (vrijeme - q.t) / rep);
        const w = sirina * (1 - k) * 0.5;
        poz.set([q.x, q.y + visina - w, q.z, q.x, q.y + visina + w, q.z], i * 6);
        c.copy(paleta[Math.floor(i / 3) % paleta.length]);
        const a = (1 - k) ** 1.5 * 0.7 * Math.min(1, i / 3);
        boj.set([c.r, c.g, c.b, a, c.r, c.g, c.b, a], i * 8);
      }
      g.attributes.position.needsUpdate = true;
      g.attributes.aB.needsUpdate = true;
    });
    s.dokle = traje;
    s.stop = () => {
      s.dokle = Math.min(s.dokle, vrijeme);
      s.traje = Math.min(s.traje, s.t + rep);
    };
    return s;
  }

  /** Iskra koja u luku doleti do psa pa pozove gotovo(). */
  leti(od, veza, { boja = 0xffce7a, oblik = 'zvijezda', traje = 0.42, visina = 0.7, luk = 1.1, size = 0.34, gotovo = null } = {}) {
    const t0 = { x: od.x, y: od.y, z: od.z };
    const bok = slucajno(-0.7, 0.7);
    this.izvor(traje, 0, (e, u) => {
      const k = u * u * (3 - 2 * u);
      const p = veza.position;
      const x = t0.x + (p.x - t0.x) * k + Math.sin(u * Math.PI) * bok;
      const y = t0.y + (p.y + visina - t0.y) * k + Math.sin(u * Math.PI) * luk;
      const z = t0.z + (p.z - t0.z) * k + Math.sin(u * Math.PI) * bok * 0.6;
      this.cestica({ x, y, z, boja, oblik, size, life: 0.05, jako: 1.2, sjaj: 0.35, rot: u * 6 });
      this.cestica({ x: x + slucajno(-0.05, 0.05), y, z: z + slucajno(-0.05, 0.05), boja, size: size * 0.6, life: 0.32, a: 0.7, sjaj: 0.8, rast: -0.7 });
    }, gotovo);
  }

  /** Nešto što se ponavlja: svakih `razmak` sekundi zove radi(ovo, 0–1). razmak 0 = svaku sliku. */
  izvor(traje, razmak, radi, gotovo = null) {
    const e = { t: 0, traje, razmak, sat: 0, radi, gotovo };
    this.izvori.push(e);
    return e;
  }

  poslije(s, fn) {
    this.queue.push({ delay: s, fn });
  }

  // ---------------------------------------------------------------- otisci šapa u snijegu, pijesku i mokri na kamenu
  otisak(x, y, z, ry, boja = 0x6f7f95, a = 0.5, traje = 14, vel = 0.13) {
    const N = 140;
    if (!this.otisci) {
      const g = new THREE.InstancedBufferGeometry();
      g.setIndex(G_PLOHA.index);
      g.setAttribute('position', G_PLOHA.attributes.position);
      g.setAttribute('uv', G_PLOHA.attributes.uv);
      const A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
      const B = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4);
      const C = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
      g.setAttribute('aP', A);
      g.setAttribute('aB', B);
      g.setAttribute('aV', C);
      g.instanceCount = 0;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        ...MIJESANJE,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: { tO: { value: oblici() }, uT: { value: 0 } },
        vertexShader: `attribute vec4 aP; attribute vec4 aB; attribute vec2 aV; uniform float uT; varying vec2 vU; varying vec4 vB;
void main() {
  float u = ( uT - aV.y ) / max( 0.1, aB.a ); vU = vec2( uv.x, 1.0 - uv.y ); vB = vec4( aB.rgb, 1.0 - smoothstep( 0.6, 1.0, u ) );
  float c = cos( aP.w ); float s = sin( aP.w ); vec2 q = position.xy * abs( aV.x );
  vec3 w = aP.xyz + vec3( q.x * c - q.y * s, 0.0, - q.x * s - q.y * c );
  gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 );
}`,
        fragmentShader: `uniform sampler2D tO; varying vec2 vU; varying vec4 vB;
void main() {
  float a = texture2D( tO, ( vec2( 3.0, 0.0 ) + vU ) / 4.0 ).a * vB.a * 0.62; if ( a < 0.01 ) discard;
  gl_FragColor = vec4( vB.rgb, 1.0 );${KRAJ}
  gl_FragColor = vec4( gl_FragColor.rgb * a, a );
}`,
      }));
      m.frustumCulled = false;
      m.renderOrder = 1;
      m.userData.vlastita = true;
      this.scene.add(m);
      this.otisci = { m, A, B, C, i: 0, n: 0, t: 0 };
    }
    const o = this.otisci;
    const i = o.i;
    o.i = (i + 1) % N;
    o.n = Math.min(N, o.n + 1);
    RGB.set(boja);
    o.A.setXYZW(i, x, y + 0.015, z, ry);
    o.B.setXYZW(i, RGB.r, RGB.g, RGB.b, traje);
    o.C.setXY(i, vel, o.t);
    o.A.needsUpdate = o.B.needsUpdate = o.C.needsUpdate = true;
    o.m.geometry.instanceCount = o.n;
    o.do = Math.max(o.do || 0, o.t + traje);
  }

  // ---------------------------------------------------------------- gotovi efekti
  dust(pos, boja = 0xc7b299) {
    this.dim(pos, boja, 6, { v: 1.7, size: 0.32, life: 0.75, a: 0.5, up: 0.7 });
    this.burst(pos, boja, 4, 1.8, { up: 0.7, gravity: 7, life: 0.5, size: 0.06, floor: pos.y - 0.07, sjaj: 0 });
  }

  splash(pos) {
    const f = pos.y;
    this.burst(pos, 0xdff4ff, 26, 2.6, { up: 2.6, gravity: 11, life: 0.8, size: 0.13, floor: f, oblik: 'kap', sjaj: 0.35, vr: 0 });
    this.dim(pos, 0xf2fbff, 8, { v: 1.8, size: 0.4, life: 0.6, a: 0.45, up: 1.5 });
    this.ring(pos, 0xe8f7ff, 0.5, 0.9, { rast: 4.4, sjaj: 0.4 });
    this.poslije(0.14, () => this.ring(pos, 0xe8f7ff, 0.35, 0.9, { rast: 4, sjaj: 0.4, jako: 0.6 }));
  }

  // plivanje: kapljice od zamaha šapa i pjena iza psa
  paddle(pos, dirX, dirZ, moving) {
    this.burst(pos, 0xe9f8fb, moving ? 5 : 2, moving ? 1.1 : 0.6, { up: 1.1, gravity: 8, life: 0.45, size: 0.08, floor: pos.y, spread: 0.6, oblik: 'kap', sjaj: 0.3, vr: 0 });
    if (moving) this.dim(new THREE.Vector3(pos.x - dirX * 0.9, pos.y, pos.z - dirZ * 0.9), 0xffffff, 3, { v: 0.4, size: 0.24, life: 1, a: 0.4, up: 0 });
  }

  // papirići koji se vrte i polako padaju, uz bljesak i val
  confetti(pos) {
    const boje = [0xffce4a, 0xff5f4f, 0x5fd07a, 0x4fb4ff, 0xfff2dc, 0xff8ad0, 0xb48cff];
    const n = Math.round(110 * this.mnozi);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI2;
      const s = slucajno(1, 4.6);
      this.cestica({
        x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * s, vy: slucajno(4, 9), vz: Math.sin(a) * s, otpor: 1.7, gravity: 5, njise: 1.6,
        life: slucajno(1.8, 3.4), boja: boje[i % 7], size: slucajno(0.1, 0.2), oblik: i % 9 === 0 ? 'sapa' : i % 5 === 0 ? 'zvijezda' : 'papir', sjaj: 0.15, rot: a, vr: slucajno(-9, 9), floor: pos.y - 1.25,
      });
    }
    this.bljesak(pos, 0xfff0c0, 3, 0.4);
    this.burst(pos, 0xffd76a, 16, 5, { up: 2.4, gravity: 3, life: 0.9, size: 0.16 });
  }

  // jedna raketa: trag uvis pa kugla iskri
  raketa(pos, cilj, boja, n = 70) {
    this.izvor(0.6, 0, (e, u) => {
      const k = izlaz(u);
      this.cestica({ x: pos.x + (cilj.x - pos.x) * k, y: pos.y + (cilj.y - pos.y) * k, z: pos.z + (cilj.z - pos.z) * k, vy: -0.6, boja: 0xffe2a8, size: 0.22, life: 0.35, rast: -0.8, sjaj: 0.9 });
    }, () => {
      this.bljesak(cilj, boja, 9, 0.45, 0.8);
      const m = Math.round(n * this.mnozi);
      const srce = Math.random() < 0.16;
      for (let i = 0; i < m; i++) {
        // jednoliko po kugli; svaka peta raketa je srce ili šapa
        const y = 1 - (2 * (i + 0.5)) / m;
        const r = Math.sqrt(1 - y * y);
        const a = i * 2.39996;
        const v = slucajno(5.6, 7);
        this.cestica({ x: cilj.x, y: cilj.y, z: cilj.z, vx: Math.cos(a) * r * v, vy: y * v + 0.8, vz: Math.sin(a) * r * v, otpor: 1.5, gravity: 2.2, life: slucajno(1.2, 2.1), boja, jako: 1.7, size: srce ? 0.42 : slucajno(0.2, 0.36), oblik: srce ? 'srce' : i % 3 ? 'tocka' : 'iskra', sjaj: 0.85, treperi: 0.7, rast: -0.5 });
      }
      this.poslije(0.25, () => this.burst(cilj, 0xffffff, 18, 4, { up: 0.4, gravity: 1.5, life: 1.1, size: 0.16, floor: -99 }));
    });
  }

  fireworks(pos) {
    const boje = [0xffce4a, 0xff7a55, 0x6ac8ff, 0xb28dff, 0xff9ad5, 0x7ee08a];
    for (let i = 0; i < 9; i++) {
      this.poslije(i < 4 ? i * 0.5 : 2.2 + (i - 4) * 0.14, () => {
        const q = new THREE.Vector3(pos.x + slucajno(-9, 9), pos.y + slucajno(8, 15), pos.z + slucajno(-9, 9));
        this.raketa(new THREE.Vector3(pos.x + slucajno(-2, 2), pos.y, pos.z + slucajno(-2, 2)), q, boje[i % 6], i > 3 ? 90 : 70);
      });
    }
  }

  // ---------------------------------------------------------------- u igri
  update(dt) {
    if (this.queue.length) {
      for (const item of this.queue) item.delay -= dt;
      const ready = this.queue.filter((q) => q.delay <= 0);
      this.queue = this.queue.filter((q) => q.delay > 0);
      for (const r of ready) r.fn();
    }
    for (let i = this.izvori.length - 1; i >= 0; i--) {
      const e = this.izvori[i];
      e.t += dt;
      e.sat -= dt;
      if (e.sat <= 0 && e.t <= e.traje) {
        e.sat = Math.max(0, e.sat + e.razmak);
        e.radi(e, Math.min(1, e.t / e.traje));
      }
      if (e.t >= e.traje) {
        this.izvori.splice(this.izvori.indexOf(e), 1);
        e.gotovo?.();
      }
    }

    const arr = this.particles;
    let n = 0;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      const ot = p.otpor ? Math.exp(-p.otpor * dt) : 1;
      p.vy = (p.vy - p.gravity * dt) * ot;
      p.vx *= ot;
      p.vz *= ot;
      const nj = p.njise ? Math.sin(p.life * 5 + p.faza) * p.njise : 0;
      p.x += (p.vx + nj) * dt;
      p.y += p.vy * dt;
      p.z += (p.vz + nj * 0.6) * dt;
      p.rot += p.vr * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.vz *= 0.7;
        if (p.vr) p.vr *= 0.6;
      }
      const u = 1 - p.life / p.maxLife;
      const v = p.veza?.position;
      this.poz[n * 3] = p.x + (v ? v.x : 0);
      this.poz[n * 3 + 1] = p.y + (v ? v.y : 0);
      this.poz[n * 3 + 2] = p.z + (v ? v.z : 0);
      const tr = p.treperi ? 1 - p.treperi * (0.5 + 0.5 * Math.sin(p.life * 31 + p.faza)) : 1;
      this.boje[n * 4] = p.r;
      this.boje[n * 4 + 1] = p.g;
      this.boje[n * 4 + 2] = p.b;
      this.boje[n * 4 + 3] = p.a * tr * (p.maxLife < 0.1 ? 1 : Math.min(1, u * 14) * (u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1));
      this.sto[n * 4] = p.size * Math.max(0.05, 1 + p.rast * u);
      this.sto[n * 4 + 1] = p.rot;
      this.sto[n * 4 + 2] = p.ob;
      this.sto[n * 4 + 3] = p.sjaj;
      arr[n++] = p;
    }
    arr.length = n;
    this.points.visible = n > 0;
    this.geo.setDrawRange(0, n);
    for (const k of ['position', 'aBoja', 'aSto']) {
      const at = this.geo.attributes[k];
      at.clearUpdateRanges();
      at.addUpdateRange(0, n * at.itemSize);
      at.needsUpdate = n > 0;
    }

    for (let i = this.stvari.length - 1; i >= 0; i--) {
      const s = this.stvari[i];
      s.t += dt;
      if (s.t < s.traje) s.korak(s.t / s.traje, dt, s.o);
      else {
        this.makni(s.o);
        this.stvari.splice(i, 1);
      }
    }
    const o = this.otisci;
    if (o) {
      o.t += dt;
      o.m.material.uniforms.uT.value = o.t;
      o.m.visible = o.t < o.do;
    }
  }

  makni(o) {
    this.scene.remove(o);
    if (o.userData.vlastita) o.geometry.dispose();
    o.material.dispose();
  }

  // novi kraj ili kraj igre: ništa od starog ne smije ostati u zraku
  ocisti() {
    this.particles.length = 0;
    this.queue.length = 0;
    this.izvori.length = 0;
    for (const s of this.stvari) this.makni(s.o);
    this.stvari.length = 0;
    if (this.otisci) this.makni(this.otisci.m);
    this.otisci = null;
  }

  dispose() {
    this.ocisti();
    this.scene.remove(this.points);
    this.geo.dispose();
    this.points.material.dispose();
  }
}

// Mekani stup svjetla za rupe s blagom i tragove: blijedi prema vrhu i rubovima,
// pa izgleda kao sjaj, a ne kao stožac od plastike. Jačina je u uniforms.uJako.
export function snopSvjetla(boja, jako = 0.35) {
  return new THREE.ShaderMaterial({
    uniforms: { uBoja: { value: new THREE.Color(boja) }, uJako: { value: jako } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main() { vUv = uv; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 uBoja; uniform float uJako; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main() {
  float rub = pow(abs(dot(normalize(vN), normalize(-vP))), 1.6);
  float a = uJako * rub * pow(1.0 - vUv.y, 1.4) * smoothstep(1.2, 4.0, -vP.z);
  gl_FragColor = vec4(uBoja, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}
