// Čestice: prašina, iskrice, vatromet, lavež.
import * as THREE from 'three';

const MAX = 900;

export class Effects {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    const geo = new THREE.BufferGeometry();
    this.positions = new Float32Array(MAX * 3);
    this.colors = new Float32Array(MAX * 3);
    this.sizes = new Float32Array(MAX);
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    geo.setDrawRange(0, 0);
    this.geo = geo;
    // okrugle, mekane čestice umjesto kvadratića
    const dot = document.createElement('canvas');
    dot.width = dot.height = 32;
    const dc = dot.getContext('2d');
    const gr = dc.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.55, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    dc.fillStyle = gr;
    dc.fillRect(0, 0, 32, 32);
    const dotTex = new THREE.CanvasTexture(dot);
    const mat = new THREE.PointsMaterial({
      size: 0.2,
      map: dotTex,
      alphaTest: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.rings = [];
    this.queue = [];
  }

  burst(pos, color = 0xffce7a, count = 18, speed = 5, opts = {}) {
    const col = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= MAX) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const up = (opts.up ?? 0.8) + Math.random() * 1.6;
      const sp = speed * (0.35 + Math.random() * 0.8);
      this.particles.push({
        x: pos.x,
        y: pos.y + (opts.yOff || 0),
        z: pos.z,
        vx: Math.cos(a) * sp * (opts.spread ?? 1),
        vy: up * (opts.rise ?? 1),
        vz: Math.sin(a) * sp * (opts.spread ?? 1),
        life: (opts.life ?? 1.1) * (0.6 + Math.random() * 0.8),
        maxLife: opts.life ?? 1.1,
        r: col.r + (Math.random() - 0.5) * 0.2,
        g: col.g + (Math.random() - 0.5) * 0.2,
        b: col.b + (Math.random() - 0.5) * 0.2,
        gravity: opts.gravity ?? 6,
        size: opts.size ?? 0.16,
        floor: opts.floor ?? 0.03,
      });
    }
  }

  ring(pos, color = 0xffce7a, radius = 0.6, life = 0.6) {
    const geo = new THREE.RingGeometry(radius * 0.55, radius, 32);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pos);
    mesh.position.y += 0.05;
    this.scene.add(mesh);
    this.rings.push({ mesh, life, maxLife: life, radius });
  }

  dust(pos, boja = 0xc7b299) {
    this.burst(pos, boja, 12, 2.4, { up: 0.4, gravity: 3, life: 0.7, size: 0.12, floor: pos.y - 0.07 });
  }

  splash(pos) {
    this.burst(pos, 0xcdeff2, 22, 3.2, { up: 1.6, gravity: 9, life: 0.8, size: 0.14, floor: pos.y });
    this.ring(pos, 0xe8f7ff, 0.8, 0.9);
  }

  // plivanje: kapljice od zamaha šapa i pjena iza psa
  paddle(pos, dirX, dirZ, moving) {
    this.burst(pos, 0xe9f8fb, moving ? 4 : 2, moving ? 1.1 : 0.6, { up: 0.9, gravity: 8, life: 0.45, size: 0.1, floor: pos.y, spread: 0.6 });
    if (moving) {
      const back = new THREE.Vector3(pos.x - dirX * 0.9, pos.y, pos.z - dirZ * 0.9);
      this.burst(back, 0xffffff, 3, 0.5, { up: 0.15, gravity: 0.6, life: 0.9, size: 0.12, floor: pos.y });
    }
  }

  confetti(pos) {
    const colors = [0xffce7a, 0xff6f61, 0x7ac77d, 0x6fc3ff, 0xf7efe2, 0xff9ad5];
    for (let i = 0; i < 6; i++) {
      this.burst(pos, colors[i % colors.length], 16, 8, { up: 2.2, gravity: 5, life: 2.4, spread: 1.2, size: 0.2 });
    }
  }

  fireworks(pos) {
    const colors = [0xffce7a, 0xff8a65, 0x8ad4ff, 0xb28dff, 0xffe0f0];
    for (let i = 0; i < 5; i++) {
      this.queue.push({
        delay: i * 0.55,
        fn: () => {
          if (i === 4) {
            // finale nad mostom
            const p = pos.clone();
            for (let k = 0; k < 6; k++) {
              const q = p.clone();
              q.x += (Math.random() - 0.5) * 26;
              q.z += (Math.random() - 0.5) * 20;
              q.y += 8 + Math.random() * 7;
              this.burst(q, colors[k % colors.length], 60, 12, { up: 1.4, gravity: 3.4, life: 1.8, size: 0.26, spread: 1.4 });
              setTimeout(() => this.burst(q, 0xffffff, 16, 6, { up: 0.6, gravity: 2, life: 1.2, size: 0.18 }), 180);
            }
          } else {
            const q = pos.clone();
            q.x += (Math.random() - 0.5) * 14;
            q.z += (Math.random() - 0.5) * 12;
            q.y += 8 + Math.random() * 8;
            this.burst(q, colors[i], 70, 10, { up: 1.2, gravity: 3.2, life: 1.9, size: 0.24, spread: 1.3 });
          }
        },
      });
    }
  }

  update(dt) {
    if (this.queue.length) {
      for (const item of this.queue) item.delay -= dt;
      const ready = this.queue.filter((q) => q.delay <= 0);
      this.queue = this.queue.filter((q) => q.delay > 0);
      for (const r of ready) r.fn();
    }

    const arr = this.particles;
    let n = 0;
    for (let i = arr.length - 1; i >= 0; i--) {
      const p = arr[i];
      p.life -= dt;
      if (p.life <= 0) {
        arr.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
    }
    for (const p of arr) {
      this.positions[n * 3] = p.x;
      this.positions[n * 3 + 1] = p.y;
      this.positions[n * 3 + 2] = p.z;
      this.colors[n * 3] = p.r;
      this.colors[n * 3 + 1] = p.g;
      this.colors[n * 3 + 2] = p.b;
      n++;
    }
    this.geo.setDrawRange(0, n);
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(1 + t * (r.radius > 1 ? 1.4 : 2.6));
      r.mesh.material.opacity = 0.7 * (1 - t);
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
      }
    }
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
