// Дуга прицельного прыжка Мрака: точки вдоль рассчитанного полёта и кольцо в месте приземления.
import * as THREE from 'three';
import type { Sim } from '../sim/sim';

const MAX = 96, LIFT = 0.16; // дуга идёт на высоте спины кота

export class AimArc {
  group = new THREE.Group();
  private dots: THREE.InstancedMesh; private ring: THREE.Mesh; private disc: THREE.Mesh;
  private m = new THREE.Matrix4(); private show = 0;
  constructor() {
    const dot = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
    this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), dot, MAX); this.dots.frustumCulled = false; this.dots.renderOrder = 6;
    const flat = (g: THREE.BufferGeometry) => { g.rotateX(-Math.PI / 2); return g; };
    this.ring = new THREE.Mesh(flat(new THREE.RingGeometry(0.2, 0.27, 40)), new THREE.MeshBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.95, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    this.disc = new THREE.Mesh(flat(new THREE.CircleGeometry(0.2, 32)), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.38, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    for (const o of [this.dots, this.ring, this.disc]) (o.material as THREE.Material).onBeforeCompile = () => {}; // дуга не растворяется в «окне» к герою
    this.ring.renderOrder = this.disc.renderOrder = 6; this.group.add(this.dots, this.ring, this.disc); this.group.visible = false;
  }
  update(sim: Sim, dt: number, time: number, less: boolean) {
    const n = sim.active === 'cat' ? sim.aimN : 0; this.show += ((n > 1 ? 1 : 0) - this.show) * Math.min(1, dt * (n > 1 ? 14 : 30));
    this.group.visible = n > 1 && this.show > 0.02; if (!this.group.visible) return;
    const p = sim.aimPath, m = this.m, STEP = 0.17, flow = less ? 0.5 : (time * 1.5) % 1; let k = 0, need = STEP * flow + 0.12, len = 0, total = 0;
    for (let i = 1; i < n; i++) total += Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]);
    // Точки идут через равные промежутки, «бегут» к месту приземления и растут к концу дуги.
    for (let i = 1; i < n && k < MAX; i++) {
      const a = i * 3 - 3, b = i * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], d = Math.hypot(dx, dy, dz); if (d < 1e-5) continue;
      while (need <= len + d && k < MAX) {
        const u = (need - len) / d, f = need / total; if (total - need < 0.1) break;
        const sc = (0.022 + 0.026 * f) * this.show * Math.min(1, (need - 0.08) / 0.2); m.makeScale(sc, sc, sc); m.setPosition(p[a] + dx * u, p[a + 1] + dy * u + LIFT, p[a + 2] + dz * u); this.dots.setMatrixAt(k++, m); need += STEP;
      }
      len += d;
    }
    this.dots.count = k; this.dots.instanceMatrix.needsUpdate = true;
    const e = sim.aimEnd, pulse = less ? 1 : 1 + 0.1 * Math.sin(time * 7);
    this.ring.position.set(e[0], e[1] + 0.035, e[2]); this.ring.scale.setScalar(pulse * this.show); this.disc.position.set(e[0], e[1] + 0.03, e[2]); this.disc.scale.setScalar(this.show);
  }
}
