// Nebo, sunce, mjesec, oblaci i rasvjeta: jedan sustav za sve regije.
// Doba dana ide po zidnom satu (isti krug kao noć u Divljini), pa svi igrači
// na serveru vide isto. Izvan Divljine noć je svijetla i mjesečeva, da se
// i mlađi igrači snađu.
import * as THREE from 'three';
import { DAN, doba } from './divljina-teren.js';
import { SUM_GLSL } from './izgled.js';
import { WATER_SKY } from './water.js';
import { POV } from './povrsine.js';

const B = (h) => new THREE.Color(h);
// ključne točke dana: k = udio dnevnog dijela kruga (0 = zora, 1 = početak sumraka)
const DAN_KLJUC = [
  { k: 0.0, vrh: B(0x4f86c6), sred: B(0xa8c8e4), sunce: B(0xffdcb8), jac: 2.6, hemi: 1.4, topl: 0.6, vis: 0.34 },
  { k: 0.16, vrh: B(0x2f78cf), sred: B(0x8cc0ec), sunce: B(0xffe6c2), jac: 3.1, hemi: 1.55, topl: 0.2, vis: 0.7 },
  { k: 0.5, vrh: B(0x2b74d0), sred: B(0x86bdee), sunce: B(0xfff4e2), jac: 3.3, hemi: 1.6, topl: 0.0, vis: 1.0 },
  { k: 0.8, vrh: B(0x3a78c4), sred: B(0x9cc3e6), sunce: B(0xffe0b0), jac: 3.1, hemi: 1.5, topl: 0.3, vis: 0.66 },
  { k: 1.0, vrh: B(0x3f6cb8), sred: B(0xd9b5ae), sunce: B(0xffcb9e), jac: 2.5, hemi: 1.35, topl: 0.7, vis: 0.27 },
];
const NOC = { vrh: B(0x0d1a40), sred: B(0x24386e), dno: B(0x3b4a80), sunce: B(0x9db8ff), hemi: B(0x7f98d8), hemiTlo: B(0x2c3450) };
const TOPLO = B(0xffb27a);
const SIVA = new THREE.Color();
const HEMI = B(0xd4e6ff);
const HEMI_TLO = B(0x7d7a58);

// najveća tama izvan Divljine (u Divljini se noću krade, pa smije biti prava noć)
export const NOC_VANI = 0.62;

export function stvoriNebo(scene) {
  const grupa = new THREE.Group();
  grupa.name = 'skyRig';
  scene.add(grupa);

  const uni = {
    topColor: { value: B(0x2b74d0) },
    midColor: { value: B(0x86bdee) },
    bottomColor: { value: B(0xd8e6ee) },
    uSunce: { value: new THREE.Vector3(0.5, 0.7, 0.4) },
    uMjesec: { value: new THREE.Vector3(-0.4, 0.6, -0.5) },
    uMjesecJak: { value: 1 },
    uSunceBoja: { value: B(0xfff0d0) },
    uTama: { value: 0 },
    uVrijeme: { value: 0 },
    uOblaci: { value: 0.5 },
    uKisa: { value: 0 },
    uDuga: { value: 0 },
    uBrda: { value: 1 },
  };
  // odrazi na mokrom tlu i staklu (ultra) uzimaju iste boje neba
  POV.vrh.value = uni.topColor.value;
  POV.sred.value = uni.midColor.value;
  POV.dno.value = uni.bottomColor.value;
  const nebo = new THREE.Mesh(
    new THREE.SphereGeometry(420, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: uni,
      vertexShader: 'varying vec3 vSmjer; void main(){ vSmjer = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 bottomColor;
      uniform vec3 uSunce; uniform vec3 uMjesec; uniform float uMjesecJak; uniform vec3 uSunceBoja;
      uniform float uTama; uniform float uVrijeme; uniform float uOblaci;
      uniform float uKisa; uniform float uDuga; uniform float uBrda;
      varying vec3 vSmjer;
      ${SUM_GLSL}
      float oblak(vec2 p) {
        float s = bsSum(p) * 0.52 + bsSum(p * 2.1 + 7.3) * 0.27 + bsSum(p * 4.3 + 1.7) * 0.14 + bsSum(p * 9.1 + 3.1) * 0.07;
        return s;
      }
      // hrbat brda u smjeru a (jedinični krug, pa nema šava)
      float hrbat(vec2 a, float f, float sjeme) {
        return bsSum(a * f + sjeme) * 0.6 + bsSum(a * f * 2.3 + sjeme * 1.7) * 0.28 + bsSum(a * f * 6.1 + sjeme) * 0.12;
      }
      void main() {
        vec3 d = normalize(vSmjer);
        float h = d.y;
        vec3 c = mix(bottomColor, midColor, smoothstep(0.0, 0.24, h));
        c = mix(c, topColor, smoothstep(0.16, 0.8, h));
        float s = max(0.0, dot(d, uSunce));
        float dan = 1.0 - uTama;
        // sjaj oko sunca i sam disk (jači od 1: sloj slike od toga napravi blještanje)
        c += uSunceBoja * (pow(s, 6.0) * 0.12 + pow(s, 48.0) * 0.35) * dan;
        c += uSunceBoja * smoothstep(0.9988, 0.9994, s) * 9.0 * dan * (1.0 - uKisa);
        // zvijezde i mjesec
        if (uTama > 0.02) {
          vec2 zp = vec2(atan(d.z, d.x) * 38.0, asin(clamp(h, -1.0, 1.0)) * 46.0);
          vec2 zc = floor(zp);
          float r = bsHash(zc);
          vec2 zo = fract(zp) - 0.5 - (vec2(bsHash(zc + 3.7), bsHash(zc + 9.1)) - 0.5) * 0.6;
          float zv = step(0.82, r) * smoothstep(0.13, 0.02, length(zo * vec2(max(0.25, sqrt(1.0 - h * h)), 1.0)));
          zv *= 0.65 + 0.35 * sin(uVrijeme * (1.5 + r * 3.0) + r * 40.0);
          c += vec3(0.85, 0.92, 1.0) * zv * uTama * smoothstep(0.02, 0.25, h) * 1.6;
          float m = dot(d, uMjesec);
          float disk = smoothstep(0.9982, 0.9986, m);
          float sjena = smoothstep(0.9975, 0.9992, dot(d, normalize(uMjesec + vec3(0.022, 0.012, 0.0))));
          c = mix(c, vec3(1.7, 1.75, 1.85) * (0.86 + 0.14 * bsSum(d.xy * 90.0)), disk * (1.0 - sjena * 0.82) * uTama * uMjesecJak);
          c += vec3(0.35, 0.45, 0.75) * pow(max(0.0, m), 60.0) * 0.5 * uTama * uMjesecJak;
        }
        // oblaci: ravnina visoko iznad svijeta, osvijetljeni sa sunčeve strane
        if (h > 0.015) {
          vec2 p = d.xz / (h + 0.12) * 1.15 + vec2(uVrijeme * 0.006, uVrijeme * 0.002);
          float n = oblak(p);
          float prag = 0.62 - uOblaci * 0.2;
          float gust = smoothstep(prag, prag + 0.2, n);
          float prema = oblak(p + normalize(uSunce.xz + 0.001) * 0.16);
          float svj = clamp(0.62 + (n - prema) * 3.2, 0.25, 1.15);
          vec3 tijelo = mix(mix(midColor, bottomColor, 0.5) * 0.82, vec3(1.0) * 0.98 + uSunceBoja * 0.1, svj);
          tijelo = mix(tijelo, vec3(0.16, 0.21, 0.36) * (0.6 + svj * 0.7), uTama);
          tijelo *= 1.0 - 0.3 * uKisa;
          tijelo += (1.0 - uKisa) * uSunceBoja * pow(s, 10.0) * 0.3 * dan;
          c = mix(c, tijelo, gust * smoothstep(0.015, 0.2, h) * 0.88);
        }
        if (uDuga > 0.01 && h > 0.0) {
          // luk nasuprot suncu; malo spušten, da ga pas vidi i u podne
          float kut = acos(clamp(dot(d, normalize(vec3(-uSunce.x, -0.22 * length(uSunce.xz), -uSunce.z))), -1.0, 1.0));
          float t = (kut - 0.70) / 0.06;
          vec3 boje = clamp(vec3(1.5 - abs(t - 1.0) * 3.2, 1.3 - abs(t - 0.55) * 3.4, 1.4 - abs(t - 0.15) * 3.4), 0.0, 1.0) * smoothstep(-0.3, 0.05, t) * smoothstep(1.35, 0.95, t);
          float t2 = (0.97 - kut) / 0.08;
          boje += 0.3 * clamp(vec3(1.5 - abs(t2 - 1.0) * 3.2, 1.3 - abs(t2 - 0.55) * 3.4, 1.4 - abs(t2 - 0.15) * 3.4), 0.0, 1.0) * smoothstep(-0.3, 0.05, t2) * smoothstep(1.35, 0.95, t2);
          // svjetlo duge potisne plavu neba ispod sebe, inače bi crvena bila ružičasta
          float jd = max(boje.r, max(boje.g, boje.b));
          c = mix(c, c * 0.45 + boje * 0.75, jd * uDuga * dan * 0.55 * smoothstep(0.0, 0.1, h));
          c += vec3(0.05) * uDuga * dan * smoothstep(0.70, 0.62, kut);
        }
        // brda na obzoru: tri hrpta, dalji blijeđi, podnožje u izmaglici
        if (uBrda > 0.01 && h > -0.01 && h < 0.13) {
          vec2 a = normalize(d.xz);
          vec3 zeleno = mix(midColor * vec3(0.42, 0.5, 0.6), vec3(0.13, 0.22, 0.13), 0.45);
          zeleno = mix(zeleno, midColor * 0.4, clamp(uTama * 1.2, 0.0, 1.0));
          for (int i = 0; i < 3; i++) {
            float k = float(i);
            float n = hrbat(a, 2.6 + k * 1.7, 11.0 + k * 23.0);
            float vis = mix(0.012 + 0.125 * n * n, 0.004 + 0.05 * n * n, k * 0.5) * uBrda;
            if (i == 2) vis += (bsSum(a * 150.0) - 0.5) * 0.0025; // krošnje na najbližem
            float gust = (0.34 + k * 0.19) * (1.0 - 0.45 * uKisa);
            float magla = 0.35 + 0.65 * smoothstep(-0.005, vis + 0.004, h);
            vec3 b = mix(bottomColor, zeleno, gust * magla) + uSunceBoja * pow(s, 8.0) * 0.1 * dan;
            c = mix(c, b, smoothstep(vis + 0.0012, vis - 0.0012, h) * smoothstep(-0.01, 0.002, h));
          }
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  nebo.frustumCulled = false;
  nebo.renderOrder = -10;
  grupa.add(nebo);

  // ------------------------------------------------ svjetla
  const hemi = new THREE.HemisphereLight(0xd4e6ff, 0x7d7a58, 1.6);
  const amb = new THREE.AmbientLight(0xffe2c0, 0.25);
  const sunce = new THREE.DirectionalLight(0xfff4e2, 3.2);
  sunce.castShadow = true;
  sunce.shadow.mapSize.set(2048, 2048);
  sunce.shadow.bias = -0.0004;
  sunce.shadow.normalBias = 0.07;
  sunce.shadow.radius = 2.2;
  scene.add(hemi, amb, sunce, sunce.target);
  const POLA = 60;
  const cam = sunce.shadow.camera;
  cam.left = -POLA;
  cam.right = POLA;
  cam.top = POLA;
  cam.bottom = -POLA;
  cam.near = 10;
  cam.far = 320;
  cam.updateProjectionMatrix();

  const naprijed = new THREE.Vector3();
  const desno = new THREE.Vector3();
  const gore = new THREE.Vector3();
  const GORE = new THREE.Vector3(0, 1, 0);
  const smjer = new THREE.Vector3(0.53, 0.72, 0.45);
  const t3 = new THREE.Vector3();
  const K = { vrh: new THREE.Color(), sred: new THREE.Color(), sunce: new THREE.Color(), jac: 3, hemi: 1.5, topl: 0, vis: 1 };
  const maglaDan = B(0xd8e6ee);

  function kljuc(k, noc = 0) {
    if (noc > 0) {
      // kroz noć boje polako prelaze iz večernjih u jutarnje
      kljuc(1);
      const v = { vrh: K.vrh.clone(), sred: K.sred.clone(), sunce: K.sunce.clone(), jac: K.jac, hemi: K.hemi, topl: K.topl, vis: K.vis };
      kljuc(0);
      for (const n of ['vrh', 'sred', 'sunce']) K[n].lerp(v[n], 1 - noc);
      for (const n of ['jac', 'hemi', 'topl', 'vis']) K[n] += (v[n] - K[n]) * (1 - noc);
      return;
    }
    let i = 0;
    while (i < DAN_KLJUC.length - 2 && k > DAN_KLJUC[i + 1].k) i++;
    const a = DAN_KLJUC[i];
    const b = DAN_KLJUC[i + 1];
    const u = THREE.MathUtils.clamp((k - a.k) / (b.k - a.k), 0, 1);
    K.vrh.copy(a.vrh).lerp(b.vrh, u);
    K.sred.copy(a.sred).lerp(b.sred, u);
    K.sunce.copy(a.sunce).lerp(b.sunce, u);
    for (const n of ['jac', 'hemi', 'topl', 'vis']) K[n] = a[n] + (b[n] - a[n]) * u;
  }

  const rig = {
    group: grupa,
    sun: sunce,
    hemi,
    amb,
    mood: 'day',
    // 'mijenja' = doba dana po satu, 'dan' = uvijek sunčano podne (postavke)
    nacin: 'mijenja',
    tama: 0,
    // Divljina sama zadaje tamu (setTama); null = po satu i NOC_VANI
    zadanaTama: null,
    // ultra: jače sunce i tamnija sjena (1 = kao na nižoj grafici)
    kontrast: { sunce: 1, nebo: 1 },
    // vrijeme zadaje oborine.js: kisa i duga 0–1, naoblaka, visina brda na obzoru (1 = obično)
    kisa: 0,
    duga: 0,
    mokro: 0,
    oblaci: 0.5,
    brda: 1,
    scena: scene,
    setHorizon(c) {
      maglaDan.set(c);
      this.osvjezi(true);
    },
    setTama(k) {
      if (this.zadanaTama === k) return;
      this.zadanaTama = k;
      this.osvjezi(true);
    },
    // svjetlo: {sunce, nebo, tlo} mijenja topla svjetla špilje (npr. hladna za led)
    setMood(mood, svjetlo = null) {
      this.mood = mood || 'day';
      const spilja = this.mood === 'cave';
      POV.odsjaj.value = spilja ? 0.12 : 1;
      grupa.visible = !spilja;
      if (spilja) {
        smjer.set(0.53, 0.72, 0.45).normalize();
        this.tama = 0;
        sunce.intensity = 1.0;
        sunce.color.setHex(svjetlo?.sunce ?? 0xffd0a0);
        hemi.intensity = 1.7;
        hemi.color.setHex(svjetlo?.nebo ?? 0xe2d2bc);
        hemi.groundColor.setHex(svjetlo?.tlo ?? 0x5a4a3a);
        amb.intensity = 0.55;
      } else this.osvjezi(true);
    },
    satOd: 0,
    // zadano vrijeme u ms (testovi i slikanje); null = pravi sat
    sat: null,
    osvjezi(odmah = false) {
      if (this.mood === 'cave') return;
      const sad = this.sat ?? Date.now();
      if (!odmah && sad - this.satOd < 250) return;
      this.satOd = sad;
      const D = doba(sad);
      let k = D.faza === 'dan' ? D.t : D.faza === 'sumrak' ? 1 : 0;
      const uNoci = D.faza === 'noc' && this.nacin !== 'dan' ? Math.max(0.001, D.t) : 0;
      let tama = 0;
      if (this.nacin === 'dan') k = 0.42;
      else if (D.faza === 'sumrak') tama = D.t * NOC_VANI;
      else if (D.faza === 'noc') tama = NOC_VANI * Math.min(1, (1 - D.t) * (DAN.noc / 25));
      if (this.zadanaTama != null) tama = this.zadanaTama;
      this.tama = tama;
      // boje brže prelaze u noćne nego jačina svjetla: noć je plava, a ne siva
      const mrak = Math.min(1, tama * 1.45);
      kljuc(k, uNoci);
      // sunce ide od istoka prema zapadu; noću isto svjetlo postaje mjesec
      const az = THREE.MathUtils.lerp(-0.5, 1.9, k);
      const vis = THREE.MathUtils.lerp(0.36, 0.98, K.vis);
      smjer.set(Math.cos(az) * Math.cos(vis), Math.sin(vis), Math.sin(az) * Math.cos(vis)).normalize();
      uni.uSunce.value.copy(smjer);
      // mjesec putuje svojim lukom, od početka sumraka do zore
      const mt = D.faza === 'noc' ? 0.2 + D.t * 0.8 : D.faza === 'sumrak' ? D.t * 0.2 : D.t < 0.5 ? 1 : 0;
      const ma = 2.5 + mt * 1.9;
      const mv = 0.62 + Math.sin(mt * Math.PI) * 0.25;
      uni.uMjesecJak.value = this.mjesec ?? 1;
      uni.uMjesec.value.set(Math.cos(ma) * Math.cos(mv), Math.sin(mv), Math.sin(ma) * Math.cos(mv)).normalize();
      if (tama > 0.5 * NOC_VANI) smjer.copy(uni.uMjesec.value);
      uni.topColor.value.copy(K.vrh).lerp(NOC.vrh, mrak);
      uni.midColor.value.copy(K.sred).lerp(NOC.sred, mrak);
      const dno = uni.bottomColor.value.copy(maglaDan).lerp(TOPLO, K.topl * 0.42).lerp(NOC.dno, mrak);
      const ki = this.kisa;
      for (const [b, sv] of [[uni.topColor.value, 0.95], [uni.midColor.value, 0.86], [dno, 0.84]]) {
        const siva = (b.r * 0.3 + b.g * 0.55 + b.b * 0.15) * sv;
        b.lerp(SIVA.setRGB(siva * 0.96, siva, siva * 1.06), ki * 0.8);
      }
      uni.uKisa.value = ki;
      uni.uDuga.value = this.duga * Math.max(0, 1 - tama * 2.5); // bez sunca nema duge
      uni.uBrda.value = this.brda;
      uni.uOblaci.value = THREE.MathUtils.lerp(this.oblaci, 2, ki);
      // sjene oblaka klize preko krajolika u smjeru vjetra
      POV.oblak.value.set(uni.uVrijeme.value * 0.022, uni.uVrijeme.value * 0.009, (1 - ki) * Math.max(0, 1 - tama * 2) * (0.18 + 0.4 * this.oblaci));
      WATER_SKY.value.copy(uni.midColor.value).lerp(dno, 0.45);
      uni.uSunceBoja.value.copy(K.sunce);
      uni.uTama.value = Math.min(1, tama * 1.35);
      // dok sunce prelazi u mjesec svjetlo nakratko oslabi, pa se skok sjene ne vidi
      const prijelaz = Math.min(1, Math.abs(tama - 0.5 * NOC_VANI) / (0.22 * NOC_VANI));
      sunce.intensity = THREE.MathUtils.lerp(K.jac, 1.15, Math.min(1, tama / NOC_VANI)) * (0.15 + 0.85 * prijelaz);
      if (tama > NOC_VANI) sunce.intensity *= 1 - (tama - NOC_VANI) * 0.9;
      sunce.color.copy(K.sunce).lerp(NOC.sunce, Math.min(1, tama * 1.5));
      // izvan Divljine noć je samo ugođaj: put i likovi moraju se vidjeti i pod krošnjama
      hemi.intensity = THREE.MathUtils.lerp(K.hemi, this.zadanaTama == null ? 2.3 : 0.85, tama);
      hemi.color.copy(HEMI).lerp(NOC.hemi, mrak);
      hemi.groundColor.copy(HEMI_TLO).lerp(NOC.hemiTlo, mrak);
      amb.intensity = 0.25 * (1 - tama * 0.6) * this.kontrast.nebo;
      sunce.intensity *= THREE.MathUtils.lerp(this.kontrast.sunce, 1, Math.min(1, tama / NOC_VANI));
      hemi.intensity *= this.kontrast.nebo;
      sunce.intensity *= 1 - ki * 0.62;
      hemi.intensity *= 1 - ki * 0.12;
      if (scene.fog) scene.fog.color.copy(dno);
      if (scene.background?.isColor) scene.background.copy(dno);
      for (const f of this.slusaci) f(Math.min(1, tama / NOC_VANI));
      naprijed.copy(smjer).negate();
      desno.crossVectors(naprijed, GORE).normalize();
      gore.crossVectors(desno, naprijed).normalize();
    },
    // lampe, prozori i krijesnice: f(0 = dan … 1 = noć)
    slusaci: [],
    update(dt, camPos, focus) {
      uni.uVrijeme.value += dt;
      this.osvjezi();
      if (this.mood === 'cave') {
        naprijed.copy(smjer).negate();
        desno.crossVectors(naprijed, GORE).normalize();
        gore.crossVectors(desno, naprijed).normalize();
      }
      grupa.position.copy(camPos); // obzor je uvijek u visini očiju, i na vrhu Papuka
      // središte sjene poravnato na teksele, da sjene ne trepere dok pas hoda
      t3.set(focus.x, focus.y || 0, focus.z);
      const tx = (POLA * 2) / sunce.shadow.mapSize.x;
      const r = Math.round(t3.dot(desno) / tx) * tx;
      const u = Math.round(t3.dot(gore) / tx) * tx;
      const f = t3.dot(naprijed);
      t3.copy(desno).multiplyScalar(r).addScaledVector(gore, u).addScaledVector(naprijed, f);
      sunce.target.position.copy(t3);
      sunce.position.copy(t3).addScaledVector(smjer, 140);
      sunce.target.updateMatrixWorld();
    },
  };
  rig.osvjezi(true);
  return rig;
}
