// Vrijeme: kiša i duga. Ide po zidnom satu kao i doba dana, pa svi igrači na serveru
// vide isti pljusak. Kiša je kratka i topla, ne smeta igri i nema posljedica za psa.
import * as THREE from 'three';

const ODSJEK = 480; // svakih 8 minuta novo vrijeme
const POCETAK = 70;
const TRAJE = 170;
const RAMPA = 28;
const DUGA = 110; // koliko se duga vidi nakon kiše
const UDIO = 0.34; // u koliko odsječaka padne kiša

function slucaj(n) {
  let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const glatko = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Vrijeme u trenutku ms: kisa 0–1, duga 0–1, mokro 0–1 (tlo se suši sporije), oblaci 0–1. */
export function vrijemeU(ms = Date.now()) {
  const sek = ms / 1000;
  const n = Math.floor(sek / ODSJEK);
  const s = sek - n * ODSJEK;
  const pada = slucaj(n) < UDIO;
  const kraj = POCETAK + TRAJE;
  const kisa = pada ? glatko(POCETAK, POCETAK + RAMPA, s) * (1 - glatko(kraj - RAMPA, kraj, s)) : 0;
  const duga = pada ? glatko(kraj - RAMPA, kraj + 8, s) * (1 - glatko(kraj + DUGA - 30, kraj + DUGA, s)) : 0;
  const mokro = pada ? glatko(POCETAK, POCETAK + 50, s) * (1 - glatko(kraj + 20, ODSJEK - 10, s)) : 0;
  // naoblaka polako prelazi iz odsječka u odsječak
  const vedrina = slucaj(n + 7919) + (slucaj(n + 7920) - slucaj(n + 7919)) * glatko(ODSJEK - 120, ODSJEK, s);
  return { kisa, duga, mokro, oblaci: 0.25 + vedrina * 0.5 };
}

// krajevi u kojima kiša ne pada: snijeg, pustinja i podzemlje
const SUHO = /snijeg|dine|kanjon|kristal|led|pecina/;

const KAPI = { low: 260, medium: 600, high: 1300, ultra: 1900 };
const PRSKANJA = 90;

export class Oborine {
  constructor(game) {
    this.game = game;
    this.jako = 0;
    this.uni = { uT: { value: 0 }, uJako: { value: 0 }, uKam: { value: new THREE.Vector3() }, uBoja: { value: new THREE.Color() } };
    const kap = new THREE.InstancedBufferGeometry();
    kap.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    kap.setIndex([0, 1, 2, 0, 2, 3]);
    const sjeme = new Float32Array(KAPI.ultra * 4);
    for (let i = 0; i < sjeme.length; i++) sjeme[i] = Math.random();
    kap.setAttribute('sjeme', new THREE.InstancedBufferAttribute(sjeme, 4));
    kap.instanceCount = KAPI.high;
    this.kapi = new THREE.Mesh(
      kap,
      new THREE.ShaderMaterial({
        uniforms: this.uni,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
        attribute vec4 sjeme; uniform float uT; uniform float uJako; uniform vec3 uKam; varying float vA;
        void main() {
          // kutija kapi putuje s kamerom, a svaka kap ostaje na svom mjestu u svijetu
          vec3 K = vec3( 26.0, 15.0, 26.0 );
          float brz = 12.0 + sjeme.w * 5.0;
          vec3 p = sjeme.xyz * K + vec3( -1.6, -brz, -0.8 ) * uT;
          p = mod( p - uKam + K * 0.5, K ) - K * 0.5 + uKam;
          vec3 niz = normalize( vec3( -1.6, -brz, -0.8 ) );
          vec3 poprijeko = normalize( cross( niz, p - uKam ) );
          float d = length( p - uKam );
          p += poprijeko * position.x * ( 0.0035 + d * 0.0007 ) - niz * position.y * ( 0.32 + sjeme.w * 0.3 );
          vA = step( sjeme.w, uJako ) * smoothstep( 0.8, 2.5, d ) * ( 1.0 - smoothstep( 9.0, 13.0, d ) ) * ( 1.0 - position.y * 0.8 );
          gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
        }`,
        fragmentShader: `uniform vec3 uBoja; varying float vA;
        void main() { gl_FragColor = vec4( uBoja, vA * 0.56 );
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      }),
    );
    this.kapi.frustumCulled = false;
    this.kapi.renderOrder = 6;
    // kapi koje se rasprsnu na tlu: mali krugovi koji se šire
    const krug = new THREE.RingGeometry(0.75, 1, 12);
    krug.rotateX(-Math.PI / 2);
    this.prsk = new THREE.InstancedMesh(krug, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false }), PRSKANJA);
    this.prsk.frustumCulled = false;
    this.zivot = Array.from({ length: PRSKANJA }, () => ({ t: Math.random() * 0.4, x: 0, y: -999, z: 0 }));
    this.m = new THREE.Matrix4();
    for (const o of [this.kapi, this.prsk]) {
      o.visible = false;
      o.userData.razmakIgnore = true;
      game.scene.add(o);
    }
  }

  setQuality(q) {
    this.kapi.geometry.instanceCount = KAPI[q] || KAPI.medium;
    this.brojPrsk = q === 'low' ? 0 : PRSKANJA;
  }

  dispose() {
    for (const o of [this.kapi, this.prsk]) {
      this.game.scene.remove(o);
      o.geometry.dispose();
      o.material.dispose();
    }
    const rig = this.game.skyRig;
    if (rig) Object.assign(rig, { kisa: 0, duga: 0, mokro: 0, oblaci: 0.5, brda: 1, mjesec: 1 });
  }

  update(dt) {
    const g = this.game;
    const rig = g.skyRig;
    if (!rig) return;
    const w = g.world;
    const v = vrijemeU(rig.sat ?? Date.now());
    const vani = !w.noAmbient && w.mood !== 'cave' && rig.nacin !== 'dan';
    this.zonaT = (this.zonaT ?? 0) - dt;
    if (this.zonaT <= 0 || this.kraj !== g.region) {
      this.zonaT = 0.5;
      this.suho = !vani || !!g.bozic?.snijezi || SUHO.test(w.zoneAt?.(g.pos.x, g.pos.z)?.id || '');
      // pri ulasku u novi kraj vrijeme je odmah pravo, bez prelijevanja
      if (this.kraj !== g.region) this.pada = this.suho ? 0 : 1;
      this.kraj = g.region;
    }
    this.pada += ((this.suho ? 0 : 1) - this.pada) * Math.min(1, dt * 0.8);
    this.jako = v.kisa * this.pada;
    rig.kisa = this.jako;
    rig.duga = v.duga * this.pada;
    rig.mokro = v.mokro * this.pada;
    // za predstavu dronova oblaci se razmaknu, a mjesec se skloni
    const predstava = g.docek?.mrak || 0;
    rig.oblaci = (rig.nacin === 'dan' ? 0.4 : v.oblaci) * (1 - 2 * predstava);
    rig.mjesec = 1 - predstava;
    rig.brda = w.brda ?? 1;
    const ima = this.jako > 0.02;
    this.kapi.visible = ima;
    this.prsk.visible = ima && this.brojPrsk > 0;
    if (!ima) return;
    this.uni.uT.value = (this.uni.uT.value + dt) % 3600;
    this.uni.uJako.value = this.jako;
    this.uni.uKam.value.copy(g.camera.position);
    this.uni.uBoja.value.setScalar(1.05 - rig.tama * 0.75);
    this.prsk.material.opacity = 0.34 * this.jako * (1 - rig.tama * 0.6);
    if (!this.prsk.visible) return;
    for (let i = 0; i < PRSKANJA; i++) {
      const z = this.zivot[i];
      z.t += dt;
      if (z.t > 0.4) {
        z.t = Math.random() * 0.1;
        const a = Math.random() * 6.283;
        const r = 1 + Math.sqrt(Math.random()) * 11;
        z.x = g.pos.x + Math.cos(a) * r;
        z.z = g.pos.z + Math.sin(a) * r;
        z.y = w.isWater?.(z.x, z.z) ? -999 : w.groundHeight(z.x, z.z) + 0.05;
      }
      const s = 0.015 + z.t * 0.22;
      this.m.makeScale(s, 1, s).setPosition(z.x, z.y, z.z);
      this.prsk.setMatrixAt(i, this.m);
    }
    this.prsk.instanceMatrix.needsUpdate = true;
  }
}
