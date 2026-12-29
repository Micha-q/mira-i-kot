// Мелкие эффекты: искры, пыль, брызги, салют. Один общий запас частиц на всю игру.
import * as THREE from 'three';

export function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const MAX = 700;
export class Particles {
  points: THREE.Points; private pos = new Float32Array(MAX * 3); private col = new Float32Array(MAX * 4); private size = new Float32Array(MAX);
  private vel = new Float32Array(MAX * 3); private life = new Float32Array(MAX); private max = new Float32Array(MAX); private grav = new Float32Array(MAX); private base = new Float32Array(MAX); private next = 0; private geo = new THREE.BufferGeometry();
  private tc = new THREE.Color();
  constructor(tex: THREE.Texture) {
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('pcol', new THREE.BufferAttribute(this.col, 4)); this.geo.setAttribute('psize', new THREE.BufferAttribute(this.size, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, scale: { value: 600 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 pcol; attribute float psize; varying vec4 vc; uniform float scale; void main(){ vc = pcol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = psize * scale / max(0.1, -mv.z); }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vc; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vc.rgb * t.a * vc.a, t.a * vc.a); }',
    });
    this.points = new THREE.Points(this.geo, mat); this.points.frustumCulled = false; this.points.renderOrder = 10;
  }
  setScale(h: number, fovDeg: number) { (this.points.material as THREE.ShaderMaterial).uniforms.scale.value = h / (2 * Math.tan((fovDeg * Math.PI) / 360)); }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, col: number, grav = 0) {
    const i = this.next; this.next = (this.next + 1) % MAX; this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.life[i] = this.max[i] = life; this.base[i] = size; this.grav[i] = grav; this.tc.setHex(col); this.col[i * 4] = this.tc.r; this.col[i * 4 + 1] = this.tc.g; this.col[i * 4 + 2] = this.tc.b; this.col[i * 4 + 3] = 1;
  }
  burst(kind: 'spark' | 'dust' | 'splash' | 'poof' | 'fire' | 'light', x: number, y: number, z: number, col = 0xffe9a0, n = 14) {
    const R = Math.random;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, u = R();
      if (kind === 'spark') this.emit(x, y, z, Math.cos(a) * (1 + u * 2), 1.5 + R() * 2.5, Math.sin(a) * (1 + u * 2), 0.5 + R() * 0.5, 0.22 + R() * 0.2, col, 5);
      else if (kind === 'dust') this.emit(x + Math.cos(a) * 0.15, y + 0.05, z + Math.sin(a) * 0.15, Math.cos(a) * (0.6 + u), 0.3 + R() * 0.4, Math.sin(a) * (0.6 + u), 0.35 + R() * 0.25, 0.3 + R() * 0.25, 0x8a8478, -0.5);
      else if (kind === 'splash') this.emit(x, y, z, Math.cos(a) * (0.8 + u * 1.6), 2.5 + R() * 2.5, Math.sin(a) * (0.8 + u * 1.6), 0.6 + R() * 0.3, 0.2 + R() * 0.2, 0xbfe8ff, 9);
      else if (kind === 'poof') this.emit(x + Math.cos(a) * 0.2, y + 0.2 + R() * 0.5, z + Math.sin(a) * 0.2, Math.cos(a) * 1.2, 0.4 + R(), Math.sin(a) * 1.2, 0.45 + R() * 0.3, 0.5 + R() * 0.4, 0xdfe6ff, -0.3);
      else if (kind === 'light') this.emit(x, y, z, Math.cos(a) * (0.5 + u * 3), (R() - 0.3) * 4, Math.sin(a) * (0.5 + u * 3), 0.8 + R() * 0.7, 0.3 + R() * 0.35, col, 1.5);
      else { const ph = Math.acos(2 * R() - 1), sp = 7 + R() * 2; this.emit(x, y, z, Math.sin(ph) * Math.cos(a) * sp, Math.cos(ph) * sp, Math.sin(ph) * Math.sin(a) * sp, 1.1 + R() * 0.7, 1.3 + R() * 0.9, col, 3.5); }
    }
  }
  update(dt: number) {
    let any = false; const drag = Math.exp(-dt * 1.6);
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue; any = true; this.life[i] -= dt;
      if (this.life[i] <= 0) { this.size[i] = 0; this.col[i * 4 + 3] = 0; continue; }
      this.vel[i * 3 + 1] -= this.grav[i] * dt; this.vel[i * 3] *= drag; this.vel[i * 3 + 2] *= drag;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      const k = this.life[i] / this.max[i]; this.col[i * 4 + 3] = Math.min(1, k * 2); this.size[i] = this.base[i] * (0.5 + 0.5 * k);
    }
    if (any || this.points.visible) { this.geo.attributes.position.needsUpdate = true; this.geo.attributes.pcol.needsUpdate = true; this.geo.attributes.psize.needsUpdate = true; }
    this.points.visible = any;
  }
}
