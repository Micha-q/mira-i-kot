// Сборщик геометрии: все модели игры строятся кодом из простых форм с цветом в вершинах.
import * as THREE from 'three';

const TC = new THREE.Color();
export function shade(hex: number, k: number): number {
  const r = Math.min(255, Math.round(((hex >> 16) & 255) * k)), g = Math.min(255, Math.round(((hex >> 8) & 255) * k)), b = Math.min(255, Math.round((hex & 255) * k));
  return (r << 16) | (g << 8) | b;
}
export function mix(a: number, b: number, t: number): number {
  const f = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (f(16) << 16) | (f(8) << 8) | f(0);
}

export class GB {
  p: number[] = []; n: number[] = []; c: number[] = []; i: number[] = [];
  private ox = 0; private oy = 0; private oz = 0; private cs = 1; private sn = 0; private sc = 1;
  /** Куда ставить следующие формы: сдвиг, поворот вокруг вертикали, масштаб. */
  at(x = 0, y = 0, z = 0, yaw = 0, scale = 1): this { this.ox = x; this.oy = y; this.oz = z; this.cs = Math.cos(yaw); this.sn = Math.sin(yaw); this.sc = scale; return this; }
  get count() { return this.p.length / 3; }
  private v(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number): number {
    const s = this.sc; x *= s; y *= s; z *= s;
    this.p.push(this.ox + x * this.cs + z * this.sn, this.oy + y, this.oz - x * this.sn + z * this.cs);
    this.n.push(nx * this.cs + nz * this.sn, ny, -nx * this.sn + nz * this.cs);
    this.c.push(r, g, b); return this.p.length / 3 - 1;
  }
  /** Четырёхугольник (обход против часовой стрелки, если смотреть снаружи). k* — затемнение вершин. */
  quad(a: number[], b: number[], c: number[], d: number[], col: number, ka = 1, kb = 1, kc = 1, kd = 1) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    TC.setHex(col); const { r, g, b: bl } = TC;
    const i0 = this.v(a[0], a[1], a[2], nx, ny, nz, r * ka, g * ka, bl * ka); this.v(b[0], b[1], b[2], nx, ny, nz, r * kb, g * kb, bl * kb);
    this.v(c[0], c[1], c[2], nx, ny, nz, r * kc, g * kc, bl * kc); this.v(d[0], d[1], d[2], nx, ny, nz, r * kd, g * kd, bl * kd);
    this.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  tri(a: number[], b: number[], c: number[], col: number) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    TC.setHex(col); const { r, g, b: bl } = TC;
    const i0 = this.v(a[0], a[1], a[2], nx, ny, nz, r, g, bl); this.v(b[0], b[1], b[2], nx, ny, nz, r, g, bl); this.v(c[0], c[1], c[2], nx, ny, nz, r, g, bl);
    this.i.push(i0, i0 + 1, i0 + 2);
  }
  /** Брусок. ao — насколько темнее низ (запечённая тень у земли). top — цвет верхней грани. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: number, o: { top?: number; ao?: number; noBot?: boolean; noTop?: boolean } = {}) {
    const k = 1 - (o.ao ?? 0.12);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k, k, 1, 1);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], shade(col, 0.9), k, k, 1, 1);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], shade(col, 0.95), k, k, 1, 1);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], shade(col, 0.86), k, k, 1, 1);
    if (!o.noTop) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.top ?? shade(col, 1.06));
    if (!o.noBot) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], shade(col, 0.6));
  }
  /** Брусок по центру основания. */
  cube(x: number, y: number, z: number, sx: number, sy: number, sz: number, col: number, o: { top?: number; ao?: number } = {}) { this.box(x - sx / 2, y, z - sz / 2, x + sx / 2, y + sy, z + sz / 2, col, o); }
  /** Цилиндр или усечённый конус с гладкими боками. */
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, col: number, seg = 8, o: { ao?: number; cap?: number; noCap?: boolean } = {}) {
    TC.setHex(col); const { r, g, b } = TC; const k = 1 - (o.ao ?? 0.1); const base = this.count; const sl = (r0 - r1) / (h || 1);
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a); const nl = Math.hypot(1, sl);
      this.v(x + cx * r0, y, z + cz * r0, cx / nl, sl / nl, cz / nl, r * k, g * k, b * k); this.v(x + cx * r1, y + h, z + cz * r1, cx / nl, sl / nl, cz / nl, r, g, b);
    }
    for (let s = 0; s < seg; s++) { const a = base + s * 2; this.i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    if (!o.noCap && r1 > 0.001) { TC.setHex(o.cap ?? shade(col, 1.08)); const c0 = this.v(x, y + h, z, 0, 1, 0, TC.r, TC.g, TC.b); for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2; this.v(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1, 0, 1, 0, TC.r, TC.g, TC.b); } for (let s = 0; s < seg; s++) this.i.push(c0, c0 + 2 + s, c0 + 1 + s); }
  }
  /** Эллипсоид с гладкими нормалями. ao затемняет нижнюю половину. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, col: number, seg = 8, rings = 6, ao = 0.18) {
    TC.setHex(col); const { r, g, b } = TC; const base = this.count;
    for (let j = 0; j <= rings; j++) {
      const ph = (j / rings) * Math.PI, sy = Math.cos(ph), sr = Math.sin(ph); const k = 1 - ao * (1 - (sy + 1) / 2);
      for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, cx = Math.cos(a) * sr, cz = Math.sin(a) * sr; const nx = cx / rx, ny = sy / ry, nz = cz / rz, nl = Math.hypot(nx, ny, nz) || 1; this.v(x + cx * rx, y + sy * ry, z + cz * rz, nx / nl, ny / nl, nz / nl, r * k, g * k, b * k); }
    }
    const w = seg + 1;
    for (let j = 0; j < rings; j++) for (let s = 0; s < seg; s++) { const a = base + j * w + s, c = a + w; if (j > 0) this.i.push(a, a + 1, c + 1); if (j < rings - 1) this.i.push(a, c + 1, c); }
  }
  /** Наклонная балка между двумя точками (для проводов, перил, спиц). */
  beam(a: number[], b: number[], t: number, col: number) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dz);
    let px: number, pz: number; if (L < 1e-4) { px = t; pz = 0; } else { px = (-dz / L) * t; pz = (dx / L) * t; }
    const A = [a[0] - px, a[1] - t, a[2] - pz], B = [a[0] + px, a[1] - t, a[2] + pz], C = [a[0] + px, a[1] + t, a[2] + pz], D = [a[0] - px, a[1] + t, a[2] - pz];
    const E = [b[0] - px, b[1] - t, b[2] - pz], F = [b[0] + px, b[1] - t, b[2] + pz], G = [b[0] + px, b[1] + t, b[2] + pz], H = [b[0] - px, b[1] + t, b[2] - pz];
    this.quad(D, C, G, H, col); this.quad(B, A, E, F, shade(col, 0.7)); this.quad(A, D, H, E, shade(col, 0.85)); this.quad(C, B, F, G, shade(col, 0.92));
    if (L < 1e-4) { this.quad(A, B, C, D, col); this.quad(F, E, H, G, col); }
  }
  geo(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
