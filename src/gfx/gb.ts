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

/** Готовые модели из public/models.bin (свободные наборы Kenney, Quaternius, KayKit). */
export interface Model { pos: Float32Array; nor: Float32Array; col: Float32Array; flag: Uint8Array; idx: Uint16Array | Uint32Array; s: [number, number, number] }
export const MODELS: Record<string, Model> = {};
export function loadModels(buf: ArrayBuffer) {
  const dv = new DataView(buf); const hl = dv.getUint32(0, true); const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); const base = 4 + hl;
  const lut = new Float32Array(256); for (let i = 0; i < 256; i++) { const c = i / 255; lut[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  for (const name in head) {
    const h = head[name]; const nv = h.nv as number; const q = new Int16Array(buf.slice(base + h.o, base + h.o + nv * 6)); const n8 = new Int8Array(buf, base + h.o + nv * 6, nv * 3); const c8 = new Uint8Array(buf, base + h.o + nv * 9, nv * 4);
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), flag = new Uint8Array(nv); const [sx, sy, sz] = h.s as number[];
    for (let i = 0; i < nv; i++) {
      pos[i * 3] = (q[i * 3] / 32767) * sx * 0.5; pos[i * 3 + 1] = (q[i * 3 + 1] / 32767 + 1) * sy * 0.5; pos[i * 3 + 2] = (q[i * 3 + 2] / 32767) * sz * 0.5;
      nor[i * 3] = n8[i * 3] / 127; nor[i * 3 + 1] = n8[i * 3 + 1] / 127; nor[i * 3 + 2] = n8[i * 3 + 2] / 127;
      col[i * 3] = lut[c8[i * 4]]; col[i * 3 + 1] = lut[c8[i * 4 + 1]]; col[i * 3 + 2] = lut[c8[i * 4 + 2]]; flag[i] = c8[i * 4 + 3];
    }
    const ib = buf.slice(base + h.io, base + h.io + h.ni * (nv > 65535 ? 4 : 2)); MODELS[name] = { pos, nor, col, flag, idx: nv > 65535 ? new Uint32Array(ib) : new Uint16Array(ib), s: h.s };
  }
}
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

export class GB {
  // Вершины лежат в растущих типизированных массивах: это в несколько раз быстрее обычных и заметно сокращает запуск. pl — сколько ячеек занято.
  p = new Float32Array(768); n = new Float32Array(768); c = new Float32Array(768); pl = 0; i: number[] = [];
  ox = 0; oy = 0; oz = 0; cs = 1; sn = 0; sc = 1;
  /** Куда ставить следующие формы: сдвиг, поворот вокруг вертикали, масштаб. */
  at(x = 0, y = 0, z = 0, yaw = 0, scale = 1): this { this.ox = x; this.oy = y; this.oz = z; this.cs = Math.cos(yaw); this.sn = Math.sin(yaw); this.sc = scale; return this; }
  get count() { return this.pl / 3; }
  private grow() { const cap = this.p.length * 2; for (const k of ['p', 'n', 'c'] as const) { const q = new Float32Array(cap); q.set(this[k]); this[k] = q; } }
  /** Местная точка → точка мира. */
  wp(x: number, y: number, z: number): number[] { const s = this.sc; x *= s; y *= s; z *= s; return [this.ox + x * this.cs + z * this.sn, this.oy + y, this.oz - x * this.sn + z * this.cs]; }
  /** Скопировать место и поворот из другого сборщика. */
  like(o: GB): this { this.ox = o.ox; this.oy = o.oy; this.oz = o.oz; this.cs = o.cs; this.sn = o.sn; this.sc = o.sc; return this; }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, r: number, g: number, b: number): number {
    const s = this.sc; x *= s; y *= s; z *= s;
    const k = this.pl; if (k + 3 > this.p.length) this.grow(); const p = this.p, n = this.n, c = this.c, cs = this.cs, sn = this.sn;
    p[k] = this.ox + x * cs + z * sn; p[k + 1] = this.oy + y; p[k + 2] = this.oz - x * sn + z * cs;
    n[k] = nx * cs + nz * sn; n[k + 1] = ny; n[k + 2] = -nx * sn + nz * cs;
    c[k] = r; c[k + 1] = g; c[k + 2] = b; this.pl = k + 3; return k / 3;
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
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: number, o: { top?: number; ao?: number; noBot?: boolean; noTop?: boolean; noBack?: boolean } = {}) {
    const k = 1 - (o.ao ?? 0.12);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k, k, 1, 1);
    if (!o.noBack) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], shade(col, 0.9), k, k, 1, 1);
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
  /** Готовая модель. tint — новый цвет «кузова», k — множитель яркости, sy — растяжение по высоте. Стекло уходит в gl. */
  model(name: string, o: { tint?: number; k?: number; gl?: GB; sy?: number; sat?: number } = {}): this {
    const m = MODELS[name]; if (!m) return this; const base = this.count; const k = o.k ?? 1; let tr = 0, tg = 0, tb = 0; if (o.tint !== undefined) { TC.setHex(o.tint); tr = TC.r; tg = TC.g; tb = TC.b; }
    const nv = m.flag.length; const sy = o.sy ?? 1; let glass = false; let mr = 0, mg = 0, mb = 0, mn = 0;
    if (o.tint !== undefined) { for (let i = 0; i < nv; i++) if (m.flag[i] & 2) { mr += m.col[i * 3]; mg += m.col[i * 3 + 1]; mb += m.col[i * 3 + 2]; mn++; } const l = Math.max(1e-4, (mr + mg + mb) / Math.max(1, mn) / 3); mr = l; }
    for (let i = 0; i < nv; i++) {
      let r = m.col[i * 3], g = m.col[i * 3 + 1], b = m.col[i * 3 + 2];
      if (o.tint !== undefined && m.flag[i] & 2) { const l = Math.min(1.6, (r + g + b) / 3 / mr); r = tr * l; g = tg * l; b = tb * l; }
      if (m.flag[i] & 1) glass = true;
      this.v(m.pos[i * 3], m.pos[i * 3 + 1] * sy, m.pos[i * 3 + 2], m.nor[i * 3], m.nor[i * 3 + 1], m.nor[i * 3 + 2], r * k, g * k, b * k);
    }
    const ix = m.idx; if (!glass || !o.gl) { for (let i = 0; i < ix.length; i++) this.i.push(base + ix[i]); }
    else { for (let i = 0; i < ix.length; i += 3) { if (m.flag[ix[i]] & 1) { const g2 = o.gl; g2.ox = this.ox; g2.oy = this.oy; g2.oz = this.oz; g2.cs = this.cs; g2.sn = this.sn; g2.sc = this.sc; const b2 = g2.count; for (let j = 0; j < 3; j++) { const q = ix[i + j]; g2.v(m.pos[q * 3], m.pos[q * 3 + 1] * sy, m.pos[q * 3 + 2], m.nor[q * 3], m.nor[q * 3 + 1], m.nor[q * 3 + 2], 0.75, 0.9, 1); } g2.i.push(b2, b2 + 1, b2 + 2); } else this.i.push(base + ix[i], base + ix[i + 1], base + ix[i + 2]); } }
    return this;
  }
  /** Тело вращения с гладкими боками: prof — точки [радиус, высота] снизу вверх; cols — цвет на каждую точку или один. */
  lathe(x: number, y: number, z: number, prof: number[][], cols: number | number[], seg = 10, ao = 0.12) {
    const base = this.count; const np = prof.length;
    for (let j = 0; j < np; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(np - 1, j + 1)]; let ny = -(b[0] - a[0]), nr = b[1] - a[1]; const nl = Math.hypot(ny, nr) || 1; ny /= nl; nr /= nl; if (nr === 0 && ny === 0) nr = 1;
      TC.setHex(typeof cols === 'number' ? cols : cols[Math.min(cols.length - 1, j)]); const k = 1 - ao * (1 - j / Math.max(1, np - 1));
      for (let s = 0; s <= seg; s++) { const an = (s / seg) * Math.PI * 2, cx = Math.cos(an), cz = Math.sin(an); this.v(x + cx * prof[j][0], y + prof[j][1], z + cz * prof[j][0], cx * nr, ny, cz * nr, TC.r * k, TC.g * k, TC.b * k); }
    }
    const w = seg + 1; for (let j = 0; j < np - 1; j++) for (let s = 0; s < seg; s++) { const a = base + j * w + s, c = a + w; this.i.push(a, c, c + 1, a, c + 1, a + 1); }
  }
  /** Сужающаяся капсула между двумя точками: гладкая «конечность» или ветка. */
  cap(a: number[], b: number[], ra: number, rb: number, col: number, seg = 8, colB = col) {
    let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const L = Math.hypot(dx, dy, dz) || 1e-5; dx /= L; dy /= L; dz /= L;
    let ux = 0, uy = 1, uz = 0; if (Math.abs(dy) > 0.9) { ux = 1; uy = 0; } let wx = uy * dz - uz * dy, wy = uz * dx - ux * dz, wz = ux * dy - uy * dx; const wl = Math.hypot(wx, wy, wz); wx /= wl; wy /= wl; wz /= wl; ux = dy * wz - dz * wy; uy = dz * wx - dx * wz; uz = dx * wy - dy * wx;
    const base = this.count; const rings: [number, number, number, number][] = []; const H = 3;
    for (let j = H; j >= 1; j--) { const t = (j / H) * (Math.PI / 2); rings.push([-Math.sin(t) * ra, Math.cos(t) * ra, -Math.sin(t), 0]); }
    rings.push([0, ra, 0, 0], [L, rb, 0, 1]); for (let j = 1; j <= H; j++) { const t = (j / H) * (Math.PI / 2); rings.push([L + Math.sin(t) * rb, Math.cos(t) * rb, Math.sin(t), 1]); }
    const A = new THREE.Color(col), B = new THREE.Color(colB);
    for (const [t, r, na, cb] of rings) { const nr = Math.sqrt(Math.max(0, 1 - na * na)); const C = cb ? B : A; for (let s = 0; s <= seg; s++) { const an = (s / seg) * Math.PI * 2, c = Math.cos(an), sn = Math.sin(an); const ox = ux * c + wx * sn, oy = uy * c + wy * sn, oz = uz * c + wz * sn; this.v(a[0] + dx * t + ox * r, a[1] + dy * t + oy * r, a[2] + dz * t + oz * r, ox * nr + dx * na, oy * nr + dy * na, oz * nr + dz * na, C.r, C.g, C.b); } }
    const w = seg + 1; for (let j = 0; j < rings.length - 1; j++) for (let s = 0; s < seg; s++) { const p = base + j * w + s, q = p + w; this.i.push(p, q + 1, p + 1, p, q, q + 1); }
  }
  /**
   * Гладкое тело по сечениям (как корпус лодки по шпангоутам). Сечение: c — центр, r — вектор «вправо» (полуширина),
   * u — вектор «вверх» (полувысота), n — квадратность (2 — овал, 4 и больше — скруглённый прямоугольник),
   * kb — во сколько раз нижняя половина ниже верхней, tp — сужение кверху, col — цвет сечения.
   * Нормали считаются по соседним точкам, поэтому тело выходит гладким при любом изгибе.
   */
  loft(secs: { c: number[]; r: number[]; u: number[]; n?: number; kb?: number; tp?: number; col?: number }[], col: number, o: { seg?: number; ao?: number; capA?: boolean; capB?: boolean; paint?: (j: number, fx: number, fy: number, p: number[]) => number | undefined } = {}) {
    const seg = o.seg ?? 10, ao = o.ao ?? 0.15, m = secs.length; const P: number[][][] = [], F: number[][][] = [];
    for (let j = 0; j < m; j++) { const q = secs[j]; const e = 2 / (q.n ?? 2); const row: number[][] = [], fr: number[][] = [];
      for (let s = 0; s < seg; s++) { const a = (s / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); let fx = Math.sign(ca) * Math.pow(Math.abs(ca), e), fy = Math.sign(sa) * Math.pow(Math.abs(sa), e); const f0 = fy; if (fy < 0 && q.kb !== undefined) fy *= q.kb; if (q.tp !== undefined) fx *= 1 + (q.tp - 1) * (f0 + 1) / 2;
        row.push([q.c[0] + q.r[0] * fx + q.u[0] * fy, q.c[1] + q.r[1] * fx + q.u[1] * fy, q.c[2] + q.r[2] * fx + q.u[2] * fy]); fr.push([fx, f0]); }
      P.push(row); F.push(fr); }
    const base = this.count; const w = seg + 1; const N: number[][][] = [];
    for (let j = 0; j < m; j++) { const row: number[][] = []; const ja = Math.max(0, j - 1), jb = Math.min(m - 1, j + 1);
      for (let s = 0; s < seg; s++) { const a = P[j][(s + 1) % seg], b = P[j][(s + seg - 1) % seg], c = P[jb][s], d = P[ja][s]; const sx = a[0] - b[0], sy = a[1] - b[1], sz = a[2] - b[2], tx = c[0] - d[0], ty = c[1] - d[1], tz = c[2] - d[2];
        let nx = sy * tz - sz * ty, ny = sz * tx - sx * tz, nz = sx * ty - sy * tx; let l = Math.hypot(nx, ny, nz); const q = secs[j]; const ox = P[j][s][0] - q.c[0], oy = P[j][s][1] - q.c[1], oz = P[j][s][2] - q.c[2];
        if (l < 1e-9) { nx = ox; ny = oy; nz = oz; l = Math.hypot(nx, ny, nz) || 1; } else if (nx * ox + ny * oy + nz * oz < 0) { nx = -nx; ny = -ny; nz = -nz; }
        row.push([nx / l, ny / l, nz / l]); }
      N.push(row); }
    for (let j = 0; j < m; j++) { const cj = secs[j].col ?? col; for (let s = 0; s <= seg; s++) { const k = s % seg; const p = P[j][k], n = N[j][k], f = F[j][k]; const pc = o.paint ? o.paint(j, f[0], f[1], p) : undefined; TC.setHex(pc ?? cj); const sh = 1 - ao * (1 - (n[1] + 1) / 2); this.v(p[0], p[1], p[2], n[0], n[1], n[2], TC.r * sh, TC.g * sh, TC.b * sh); } }
    // сторона обхода: по первому невырожденному четырёхугольнику
    let flip = false; for (let j = 0; j < m - 1; j++) { const a = P[j][0], b = P[j][1], c = P[j + 1][1]; const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.hypot(nx, ny, nz) < 1e-9) continue; const n = N[j][0]; flip = nx * n[0] + ny * n[1] + nz * n[2] < 0; break; }
    for (let j = 0; j < m - 1; j++) for (let s = 0; s < seg; s++) { const a = base + j * w + s, c = a + w; if (flip) this.i.push(a, c + 1, a + 1, a, c, c + 1); else this.i.push(a, a + 1, c + 1, a, c + 1, c); }
    for (const [on, j, dir] of [[o.capA, 0, -1], [o.capB, m - 1, 1]] as [boolean | undefined, number, number][]) { if (!on) continue; const q = secs[j], q2 = secs[j === 0 ? 1 : m - 2]; let nx = (q.c[0] - q2.c[0]), ny = (q.c[1] - q2.c[1]), nz = (q.c[2] - q2.c[2]); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; TC.setHex(q.col ?? col);
      const c0 = this.v(q.c[0], q.c[1], q.c[2], nx, ny, nz, TC.r, TC.g, TC.b); for (let s = 0; s <= seg; s++) { const p = P[j][s % seg]; this.v(p[0], p[1], p[2], nx, ny, nz, TC.r, TC.g, TC.b); }
      const f2 = flip !== (dir > 0); for (let s = 0; s < seg; s++) { if (f2) this.i.push(c0, c0 + 1 + s, c0 + 2 + s); else this.i.push(c0, c0 + 2 + s, c0 + 1 + s); } }
  }
  /** Бублик: axis — ось отверстия. */
  torus(x: number, y: number, z: number, R: number, r: number, col: number, axis: 'x' | 'y' | 'z' = 'y', seg = 14, tseg = 6) {
    TC.setHex(col); const { r: cr, g: cg, b: cb } = TC; const base = this.count;
    for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j <= tseg; j++) { const t = (j / tseg) * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); const px = (R + r * ct) * ca, py = r * st, pz = (R + r * ct) * sa, nx = ct * ca, ny = st, nz = ct * sa;
      if (axis === 'y') this.v(x + px, y + py, z + pz, nx, ny, nz, cr, cg, cb); else if (axis === 'x') this.v(x + py, y + px, z + pz, ny, nx, nz, cr, cg, cb); else this.v(x + px, y + pz, z + py, nx, nz, ny, cr, cg, cb); } }
    const w = tseg + 1; const flip = axis === 'y'; for (let i = 0; i < seg; i++) for (let j = 0; j < tseg; j++) { const a = base + i * w + j, c = a + w; if (flip) this.i.push(a, a + 1, c + 1, a, c + 1, c); else this.i.push(a, c + 1, a + 1, a, c, c + 1); }
  }
  /** Брусок со скруглёнными вертикальными рёбрами и чуть скруглённым верхом. */
  rbox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, rad: number, col: number, o: { top?: number; ao?: number } = {}) {
    rad = Math.min(rad, (x1 - x0) / 2 - 1e-3, (z1 - z0) / 2 - 1e-3); const cs = 3; const pts: number[][] = []; const cx = [x1 - rad, x0 + rad, x0 + rad, x1 - rad], cz = [z1 - rad, z1 - rad, z0 + rad, z0 + rad];
    for (let c = 0; c < 4; c++) for (let s = 0; s <= cs; s++) { const a = (c * Math.PI) / 2 + (s / cs) * (Math.PI / 2); pts.push([cx[c] + Math.cos(a) * rad, cz[c] + Math.sin(a) * rad, Math.cos(a), Math.sin(a)]); }
    TC.setHex(col); const { r, g, b } = TC; const k = 1 - (o.ao ?? 0.12); const base = this.count; const n = pts.length; const bev = Math.min(rad * 0.6, (y1 - y0) * 0.3);
    for (const p of pts) { this.v(p[0], y0, p[1], p[2], 0, p[3], r * k, g * k, b * k); this.v(p[0], y1 - bev, p[1], p[2], 0, p[3], r, g, b); }
    for (let i = 0; i < n; i++) { const a = base + i * 2, c = base + ((i + 1) % n) * 2; this.i.push(a, a + 1, c + 1, a, c + 1, c); }
    TC.setHex(o.top ?? shade(col, 1.07)); const tb = this.count; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const p of pts) { this.v(p[0], y1 - bev, p[1], p[2] * 0.7, 0.7, p[3] * 0.7, r, g, b); }
    for (const p of pts) { this.v(p[0] - p[2] * bev, y1, p[1] - p[3] * bev, 0, 1, 0, TC.r, TC.g, TC.b); }
    for (let i = 0; i < n; i++) { const a = tb + i, c = tb + ((i + 1) % n); this.i.push(a, a + n, c + n, a, c + n, c); }
    const cc = this.v(mx, y1, mz, 0, 1, 0, TC.r, TC.g, TC.b); for (let i = 0; i < n; i++) this.i.push(cc, tb + n + ((i + 1) % n), tb + n + i);
  }
  /** Мягкий комок листвы или облака: шар с неровной поверхностью, светлее сверху. */
  blob(x: number, y: number, z: number, rx: number, ry: number, rz: number, col: number, o: { top?: number; bump?: number; seg?: number; rings?: number; seed?: number; flat?: number } = {}) {
    const seg = o.seg ?? 9, rings = o.rings ?? 6, bump = o.bump ?? 0.16, sd = o.seed ?? 1; const A = new THREE.Color(shade(col, 0.72)), B = new THREE.Color(o.top ?? shade(col, 1.16)); const base = this.count;
    for (let j = 0; j <= rings; j++) { const ph = (j / rings) * Math.PI, sy = Math.cos(ph), sr = Math.sin(ph);
      for (let s = 0; s <= seg; s++) { const ss = s % seg; const a = (ss / seg) * Math.PI * 2, cx = Math.cos(a) * sr, cz = Math.sin(a) * sr; const d = j === 0 || j === rings ? 1 : 1 + (hash(ss + sd * 7.3, j, sd) - 0.5) * 2 * bump; const yy = o.flat !== undefined && sy < -o.flat ? -o.flat : sy; const t = Math.min(1, Math.max(0, (sy + 0.55) / 1.4));
        this.v(x + cx * rx * d, y + yy * ry * d, z + cz * rz * d, cx, sy * 0.9 + 0.1, cz, A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t); } }
    const w = seg + 1; for (let j = 0; j < rings; j++) for (let s = 0; s < seg; s++) { const a = base + j * w + s, c = a + w; if (j > 0) this.i.push(a, a + 1, c + 1); if (j < rings - 1) this.i.push(a, c + 1, c); }
  }
  /** Травинка: двусторонний треугольник, освещённый как земля. */
  blade(x: number, z: number, h: number, w: number, ang: number, lean: number, col: number) {
    TC.setHex(col); const { r, g, b } = TC; const c = Math.cos(ang) * w, s = Math.sin(ang) * w; const i0 = this.v(x - c, 0, z - s, 0, 1, 0, r * 0.7, g * 0.7, b * 0.7); this.v(x + c, 0, z + s, 0, 1, 0, r * 0.7, g * 0.7, b * 0.7); this.v(x - s * lean, h, z + c * lean, 0, 1, 0, r * 1.15, g * 1.15, b * 1.15); this.i.push(i0, i0 + 1, i0 + 2, i0 + 1, i0, i0 + 2);
  }
  /** Плоский круг на земле. */
  disc(x: number, y: number, z: number, r: number, col: number, seg = 12, rz = r) { TC.setHex(col); const c0 = this.v(x, y, z, 0, 1, 0, TC.r, TC.g, TC.b); for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2; this.v(x + Math.cos(a) * r, y, z + Math.sin(a) * rz, 0, 1, 0, TC.r, TC.g, TC.b); } for (let s = 0; s < seg; s++) this.i.push(c0, c0 + 2 + s, c0 + 1 + s); }
  /** Прямоугольник на земле (разметка, плитка). */
  flat(x0: number, z0: number, x1: number, z1: number, y: number, col: number) { this.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], col); }
  /** Геометрия, разрезанная на квадраты со стороной tile: то, что не в кадре, не рисуется. Цвет и нормали сжаты. */
  *tiles(tile = 40): Generator<THREE.BufferGeometry> {
    const P = this.p, I = this.i; type B = { id:number; v: number[]; i: number[] }; const cur = new Map<number, B>(); const all: B[] = [];
    // Последняя плитка и локальный номер вершины вместо Map на каждую
    // плитку. На стыке двух плиток вершина может дублироваться, как и раньше.
    const last=new Uint32Array(this.pl/3),local=new Uint16Array(last.length);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t]; const key = Math.floor(P[a * 3] / tile) * 4096 + Math.floor(P[a * 3 + 2] / tile); let b = cur.get(key); if (!b || b.v.length > 60000) { b = { id:all.length+1, v: [], i: [] }; cur.set(key, b); all.push(b); }
      for (let k = 0; k < 3; k++) { const o = I[t + k]; if(last[o]!==b.id){last[o]=b.id;local[o]=b.v.length;b.v.push(o);} b.i.push(local[o]); }
    }
    for(const b of all) {
      const n = b.v.length; const pos = new Float32Array(n * 3), nor = new Int8Array(n * 3), col = new Uint16Array(n * 3);
      for (let j = 0; j < n; j++) { const o = b.v[j] * 3; pos[j * 3] = P[o]; pos[j * 3 + 1] = P[o + 1]; pos[j * 3 + 2] = P[o + 2]; for (let k = 0; k < 3; k++) { nor[j * 3 + k] = Math.round(Math.max(-1, Math.min(1, this.n[o + k])) * 127); col[j * 3 + k] = Math.round(Math.max(0, Math.min(1, this.c[o + k])) * 65535); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
      g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); yield g;
    }
  }
  geo(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const L = this.pl; g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, L), 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.n.slice(0, L), 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, L), 3));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
