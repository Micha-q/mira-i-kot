// Строит картинку района из его описания: земля, дома, заборы, лестницы, провода, предметы.
import * as THREE from 'three';
import { CELL, N, type Bld, type Climb, type District, type Side, type Solid, type Wire } from '../world/defs';
import { rng, sideInfo } from '../world/layout';
import { GB, mix, shade } from './gb';
import { drawProp } from './props';

export interface Mats { opaque: THREE.MeshLambertMaterial; lit: THREE.MeshLambertMaterial; glass: THREE.MeshLambertMaterial }
export interface CondMesh { obj: THREE.Object3D; when: string }
export interface HollowView { b: Bld; H: number; plane: THREE.Plane; lit: THREE.MeshLambertMaterial }
export interface DistrictView { group: THREE.Group; cond: CondMesh[]; hollow: HollowView[]; lamps: number[][]; water: THREE.BufferGeometry | null }
type Set3 = { g: GB; lit: GB; gl: GB };
const mk = (): Set3 => ({ g: new GB(), lit: new GB(), gl: new GB() });
const WIN_DARK = 0x3a4a63, WIN_LIT = 0x51607a;

/** Прямоугольник на стене: t — вдоль стены, out — насколько выступает. */
function wq(gb: GB, si: ReturnType<typeof sideInfo>, t: number, y: number, w: number, h: number, out: number, col: number) {
  const p = (tt: number, yy: number) => [si.x + si.ax * tt + si.nx * out, yy, si.z + si.az * tt + si.nz * out];
  const a = p(t - w / 2, y), b = p(t + w / 2, y), c = p(t + w / 2, y + h), d = p(t - w / 2, y + h);
  if (-si.az * si.nx + si.ax * si.nz < 0) gb.quad(b, a, d, c, col); else gb.quad(a, b, c, d, col);
}
/** Брусок, заданный вдоль стены. */
function wbox(gb: GB, si: ReturnType<typeof sideInfo>, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, col: number, o: any = {}) {
  const xa = si.x + si.ax * t0 + si.nx * o0, xb = si.x + si.ax * t1 + si.nx * o1, za = si.z + si.az * t0 + si.nz * o0, zb = si.z + si.az * t1 + si.nz * o1;
  gb.box(Math.min(xa, xb), y0, Math.min(za, zb), Math.max(xa, xb), y1, Math.max(za, zb), col, o);
}

function drawBuilding(S: Set3, b: Bld, d: District, r: () => number, y0: number, touching: (s: Side) => boolean) {
  const bd = b.def, pal = d.def.pal; const style = bd.style ?? d.def.style ?? 'house'; const roof = bd.roof ?? (style === 'old' ? 'gable' : 'flat');
  const wall = bd.col ?? pal.wall[(r() * pal.wall.length) | 0], roofC = bd.roofCol ?? pal.roof[(r() * pal.roof.length) | 0], trim = pal.trim; const h = b.h; const g = S.g;
  const full = bd.hollow === true;
  if (!full) {
    g.box(b.x0, y0, b.z0, b.x1, h - 0.28, b.z1, wall, { ao: y0 === 0 ? 0.26 : 0.08, noTop: true, noBot: true });
    if (y0 === 0) g.box(b.x0 - 0.05, 0, b.z0 - 0.05, b.x1 + 0.05, 0.45, b.z1 + 0.05, shade(wall, 0.72), { ao: 0.2, noBot: true });
  }
  // карниз и крыша
  g.box(b.x0 - 0.14, h - 0.3, b.z0 - 0.14, b.x1 + 0.14, h, b.z1 + 0.14, trim, { ao: 0.05, top: roof === 'flat' ? roofC : shade(roofC, 0.9) });
  if (roof === 'gable') {
    const ax = b.x1 - b.x0 >= b.z1 - b.z0; const span = ax ? b.z1 - b.z0 : b.x1 - b.x0; const rh = Math.min(3.2, span * 0.28); const o = 0.25; const dk = shade(roofC, 0.86);
    if (ax) { const zc = (b.z0 + b.z1) / 2;
      g.quad([b.x0 - o, h, b.z1 + o], [b.x1 + o, h, b.z1 + o], [b.x1 + o, h + rh, zc], [b.x0 - o, h + rh, zc], roofC, 0.82, 0.82, 1, 1); g.quad([b.x1 + o, h, b.z0 - o], [b.x0 - o, h, b.z0 - o], [b.x0 - o, h + rh, zc], [b.x1 + o, h + rh, zc], dk, 0.82, 0.82, 1, 1);
      g.tri([b.x1, h, b.z1], [b.x1, h, b.z0], [b.x1, h + rh, zc], wall); g.tri([b.x0, h, b.z0], [b.x0, h, b.z1], [b.x0, h + rh, zc], shade(wall, 0.88));
    } else { const xc = (b.x0 + b.x1) / 2;
      g.quad([b.x1 + o, h, b.z1 + o], [b.x1 + o, h, b.z0 - o], [xc, h + rh, b.z0 - o], [xc, h + rh, b.z1 + o], roofC, 0.82, 0.82, 1, 1); g.quad([b.x0 - o, h, b.z0 - o], [b.x0 - o, h, b.z1 + o], [xc, h + rh, b.z1 + o], [xc, h + rh, b.z0 - o], dk, 0.82, 0.82, 1, 1);
      g.tri([b.x0, h, b.z1], [b.x1, h, b.z1], [xc, h + rh, b.z1], wall); g.tri([b.x1, h, b.z0], [b.x0, h, b.z0], [xc, h + rh, b.z0], shade(wall, 0.88));
    }
  }
  if (style === 'container' || h - y0 < 1.5) return;
  const doorSide: Side = (['S', 'E', 'N', 'W'] as Side[])[(r() * 4) | 0];
  for (const side of ['N', 'S', 'W', 'E'] as Side[]) {
    if (touching(side)) continue;
    const si = sideInfo(b, side); const L = si.len;
    const win = (t: number, y: number, w: number, hh: number, lit = r() < 0.5) => {
      wq(g, si, t, y - 0.1, w + 0.2, hh + 0.2, 0.03, trim); wq(lit ? S.lit : g, si, t, y, w, hh, 0.055, lit ? WIN_LIT : WIN_DARK);
      wbox(g, si, t - w / 2 - 0.14, t + w / 2 + 0.14, y - 0.16, y - 0.08, 0, 0.14, trim, { ao: 0 });
      if (style === 'old' && w < 1.3) { wq(g, si, t - w / 2 - 0.26, y, 0.3, hh, 0.07, shade(roofC, 0.8)); wq(g, si, t + w / 2 + 0.26, y, 0.3, hh, 0.07, shade(roofC, 0.8)); }
    };
    if (style === 'garage') {
      if (side !== 'S' && side !== 'N') continue; const n = Math.max(1, Math.floor(L / 3.6)); const sp = L / n;
      for (let i = 0; i < n; i++) { const t = -L / 2 + sp * (i + 0.5); const dc = [0x7d8a94, 0x8f6b5a, 0x6f8a7a, 0x5f7a9a][(r() * 4) | 0]; wq(g, si, t, 0, sp - 0.7, h - 0.5, 0.04, dc); for (let k = 1; k < 4; k++) wq(g, si, t, (k * (h - 0.5)) / 4, sp - 0.7, 0.04, 0.05, shade(dc, 0.75)); }
      continue;
    }
    if (style === 'kiosk') { if (side === doorSide || full) { wq(g, si, 0, 1.0, L - 1.2, 1.2, 0.04, 0x2f3d50); wbox(g, si, -L / 2 + 0.4, L / 2 - 0.4, 0.9, 1.0, 0, 0.3, trim, { ao: 0 }); } continue; }
    if (style === 'ware') {
      for (let y = y0 + 1; y < h - 0.8; y += 0.9) wq(g, si, 0, y, L - 0.1, 0.06, 0.02, shade(wall, 0.86));
      const n = Math.floor(L / 4); for (let i = 0; i < n; i++) win(-L / 2 + (L / n) * (i + 0.5), h - 1.7, 1.8, 0.7);
      if (side === doorSide && y0 === 0 && !full) { wq(g, si, 0, 0, 3.4, 3.2, 0.04, shade(wall, 0.7)); for (let k = 1; k < 6; k++) wq(g, si, 0, k * 0.53, 3.4, 0.04, 0.05, shade(wall, 0.55)); }
      continue;
    }
    const tower = style === 'tower';
    const nf = Math.max(1, Math.round((h - y0 - 0.6) / 3)); const fh = (h - y0 - 0.5) / nf;
    const n = tower ? 1 : Math.max(1, Math.floor((L - 1.0) / 2.5)); const sp = L / n;
    for (let f = 0; f < nf; f++) {
      const ground = f === 0 && y0 === 0; const yb = y0 + f * fh;
      if (full && ground) continue;
      if (ground && style === 'shop') {
        wbox(g, si, -L / 2 + 0.2, L / 2 - 0.2, 2.55, 3.0, 0, 0.12, [0xe85d4a, 0x4aa3df, 0x6cc070, 0xf2b63c][(r() * 4) | 0], { ao: 0 });
        for (let i = 0; i < n; i++) { const t = -L / 2 + sp * (i + 0.5); if (side === doorSide && i === (n >> 1)) { wq(g, si, t, 0, 1.2, 2.2, 0.04, 0x7a5a3c); wq(S.lit, si, t, 1.1, 0.7, 0.8, 0.06, WIN_LIT); } else win(t, 0.7, Math.min(2.0, sp - 0.6), 1.7, true); }
        continue;
      }
      for (let i = 0; i < n; i++) {
        const t = -L / 2 + sp * (i + 0.5);
        if (ground && side === doorSide && i === (n >> 1)) { wq(g, si, t, 0, 1.3, 2.3, 0.03, trim); wq(g, si, t, 0, 1.05, 2.15, 0.05, [0x7a5a3c, 0x4f6a8a, 0x8a4a3a, 0x4f7a5a][(r() * 4) | 0]); wbox(g, si, t - 0.8, t + 0.8, 0, 0.12, 0, 0.5, 0xbdb5a5, { ao: 0 }); continue; }
        if (tower) win(t, yb + fh * 0.4, 0.6, 1.2); else win(t, yb + fh * 0.36, 1.05, Math.min(1.4, fh * 0.5));
      }
    }
  }
}

function fenceLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0x8a6a4a; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 0.45));
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n - 0.012 / L * n * 0.2; const c = shade(col, i % 2 ? 0.94 : 1.04);
    if (ax) g.box(x0 + L * a, y0, z0, x0 + L * b, y1 - (i % 2) * 0.08, z1, c, { ao: 0.2 }); else g.box(x0, y0, z0 + L * a, x1, y1 - (i % 2) * 0.08, z0 + L * b, c, { ao: 0.2 }); }
}
function gateLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0x4d6a8a; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(2, Math.round(L / 0.28));
  for (let i = 0; i <= n; i++) { const a = i / n; if (ax) g.cube(x0 + L * a, y0, s.z, 0.07, y1 - y0, 0.07, col); else g.cube(s.x, y0, z0 + L * a, 0.07, y1 - y0, 0.07, col); }
  for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15]) g.box(ax ? x0 : s.x - 0.06, y, ax ? s.z - 0.06 : z0, ax ? x1 : s.x + 0.06, y + 0.1, ax ? s.z + 0.06 : z1, shade(col, 0.8));
}
function barrierLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, z0 = s.z - s.sz / 2; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.round(L / 1);
  for (const y of [0.55, 1.15]) for (let i = 0; i < n; i++) { const a = (i / n) * L, b = ((i + 1) / n) * L; const c = i % 2 ? 0xf4f1e8 : 0xe8552f; if (ax) g.box(x0 + a, y, s.z - 0.07, x0 + b, y + 0.3, s.z + 0.07, c, { ao: 0 }); else g.box(s.x - 0.07, y, z0 + a, s.x + 0.07, y + 0.3, z0 + b, c, { ao: 0 }); }
  for (let i = 0; i <= n; i += 4) { const a = (i / n) * L; g.cube(ax ? x0 + a : s.x, 0, ax ? s.z : z0 + a, 0.18, 1.6, 0.18, 0x5a6570); g.ball(ax ? x0 + a : s.x, 1.75, ax ? s.z : z0 + a, 0.16, 0.16, 0.16, 0xf2b63c, 6, 4); }
}
function drawSolid(S: Set3, s: Solid, d: District) {
  const g = S.g; const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0xb08a5a;
  switch (s.vis) {
    case 'crate': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.2, top: shade(col, 1.12) }); g.box(x0 - 0.02, y1 - 0.12, z0 - 0.02, x1 + 0.02, y1 - 0.04, z1 + 0.02, shade(col, 0.7), { ao: 0 }); g.box(x0 - 0.02, y0 + 0.04, z0 - 0.02, x1 + 0.02, y0 + 0.12, z1 + 0.02, shade(col, 0.7), { ao: 0 }); break;
    case 'awning': { const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(2, Math.round(L / 0.5)); for (let i = 0; i < n; i++) { const c = i % 2 ? col : 0xfff6e6; if (ax) g.box(x0 + (L * i) / n, y0, z0, x0 + (L * (i + 1)) / n, y1, z1, c, { ao: 0 }); else g.box(x0, y0, z0 + (L * i) / n, x1, y1, z0 + (L * (i + 1)) / n, c, { ao: 0 }); } break; }
    case 'fence': fenceLook(g, s); break;
    case 'gate': gateLook(g, s); break;
    case 'barrier': barrierLook(g, s); break;
    case 'bridge': { g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.25, top: shade(col, 1.08) }); const ax = s.sx >= s.sz; for (const k of [0, 1]) { if (ax) g.box(x0, y1, k ? z1 - 0.14 : z0, x1, y1 + 0.1, k ? z1 : z0 + 0.14, shade(col, 0.78), { ao: 0 }); else g.box(k ? x1 - 0.14 : x0, y1, z0, k ? x1 : x0 + 0.14, y1 + 0.1, z1, shade(col, 0.78), { ao: 0 }); } break; }
    case 'aqueduct': { g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.15, top: shade(col, 1.07) }); const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 4)); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n; if (ax) g.box(x0 + L * c - 1.3, y0 - 0.6, z0 + 0.1, x0 + L * c + 1.3, y0, z1 - 0.1, shade(col, 0.8), { ao: 0.3 }); else g.box(x0 + 0.1, y0 - 0.6, z0 + L * c - 1.3, x1 - 0.1, y0, z0 + L * c + 1.3, shade(col, 0.8), { ao: 0.3 }); } break; }
    case 'pillar': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.3 }); g.box(x0 - 0.15, y0, z0 - 0.15, x1 + 0.15, y0 + 0.4, z1 + 0.15, shade(col, 0.85), { ao: 0.2 }); break;
    case 'plank': case 'floor': { const ax = s.sx >= s.sz; const W = ax ? s.sz : s.sx; const n = Math.max(1, Math.round(W / 0.5)); for (let i = 0; i < n; i++) { const c = shade(col, i % 2 ? 0.93 : 1.03); if (ax) g.box(x0, y0, z0 + (W * i) / n, x1, y1, z0 + (W * (i + 1)) / n, c, { ao: 0 }); else g.box(x0 + (W * i) / n, y0, z0, x0 + (W * (i + 1)) / n, y1, z1, c, { ao: 0 }); } break; }
    case 'dome': g.ball(s.x, y0, s.z, s.sx / 2, s.sy, s.sz / 2, col, 16, 10, 0.25); g.box(s.x - 0.5, y0 + s.sy * 0.55, s.z - 0.3, s.x + s.sx / 2 - 0.4, y0 + s.sy * 0.98, s.z + 0.3, shade(col, 0.6), { ao: 0 }); break;
    case 'trunk': g.cyl(s.x, y0, s.z, s.sx / 2 + 0.15, s.sx / 2 - 0.1, s.sy, col, 9, { ao: 0.3 }); break;
    case 'wall': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.1 }); break;
    case 'none': case 'bld': break;
    default: g.box(x0, y0, z0, x1, y1, z1, col, { ao: s.sy > 0.5 ? 0.18 : 0.04 });
  }
  void d;
}
function drawClimb(g: GB, c: Climb, leaf: number[], r: () => number) {
  const tx = c.nz, tz = -c.nx; const bx = c.x + c.nx * 0.09, bz = c.z + c.nz * 0.09; const H = c.y1 - c.y0;
  if (c.kind === 'ladder') {
    for (const s of [-0.24, 0.24]) g.cube(bx + tx * s, c.y0, bz + tz * s, 0.06, H + 0.5, 0.06, 0x5a6570, { ao: 0.05 });
    for (let y = c.y0 + 0.3; y < c.y1 + 0.3; y += 0.36) g.beam([bx - tx * 0.24, y, bz - tz * 0.24], [bx + tx * 0.24, y, bz + tz * 0.24], 0.022, 0x8a96a2);
  } else if (c.kind === 'pipe') {
    g.cyl(c.x + c.nx * 0.13, c.y0, c.z + c.nz * 0.13, 0.085, 0.085, H, 0x7d8a94, 7, { ao: 0.05 });
    for (let y = c.y0 + 0.5; y < c.y1; y += 1.4) g.cyl(c.x + c.nx * 0.13, y, c.z + c.nz * 0.13, 0.12, 0.12, 0.08, 0x5a6570, 7);
  } else if (c.kind === 'ivy') {
    const n = Math.round(H * 9);
    for (let i = 0; i < n; i++) { const y = c.y0 + r() * (H + 0.1), t = (r() - 0.5) * (1.0 + 0.5 * Math.sin(y * 1.7)); const sz = 0.13 + r() * 0.1; g.ball(c.x + c.nx * 0.05 + tx * t, y, c.z + c.nz * 0.05 + tz * t, sz, sz * 0.9, sz, shade(leaf[(r() * leaf.length) | 0], 0.78 + r() * 0.3), 5, 3, 0.2); }
    g.beam([bx, c.y0, bz], [bx + tx * 0.01, c.y1, bz + tz * 0.01], 0.03, 0x5a4a32);
  }
}
function drawWire(g: GB, w: Wire) {
  if (w.kind === 'rope') g.beam(w.a, w.b, 0.03, 0x9a8468); else if (w.kind === 'flags') {
    g.beam(w.a, w.b, 0.015, 0x4a4a4a); const L = Math.hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]); const n = Math.round(L / 0.6); const fc = [0xe85d4a, 0xf2c84b, 0x4aa3df, 0x6cc070, 0xf28ab2];
    for (let i = 0; i < n; i++) { const t0 = (i + 0.15) / n, t1 = (i + 0.85) / n, tm = (i + 0.5) / n; const P = (t: number, dy: number) => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t + dy, w.a[2] + (w.b[2] - w.a[2]) * t]; g.tri(P(t0, 0), P(t1, 0), P(tm, -0.4), fc[i % 5]); g.tri(P(t1, 0), P(t0, 0), P(tm, -0.4), fc[i % 5]); }
  } else g.beam(w.a, w.b, 0.022, 0x2b2f36);
}

function drawGround(g: GB, d: District, cellAt: (x: number, z: number) => string, r: () => number): { water: GB; lamps: number[][] } {
  const { ox, oz, pal } = d.def; const water = new GB(); const lamps: number[][] = [];
  const cell = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? d.cells[rr][c] : cellAt(ox + c * CELL + 5, oz + rr * CELL + 5));
  const wet = (ch: string) => ch === '~' || ch === ' ';
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    const ch = d.cells[rr][c]; const x = ox + c * CELL, z = oz + rr * CELL; const j = 0.97 + r() * 0.06;
    if (ch === '~') {
      g.quad([x, -1.7, z + CELL], [x + CELL, -1.7, z + CELL], [x + CELL, -1.7, z], [x, -1.7, z], 0x3f6f7a);
      water.quad([x, -0.45, z + CELL], [x + CELL, -0.45, z + CELL], [x + CELL, -0.45, z], [x, -0.45, z], 0x4fa6c8);
    } else {
      const base = ch === '=' ? pal.road : ch === ',' ? pal.grass : ch === ':' ? pal.plaza : ch === '_' ? 0xdcc99a : ch === '#' ? 0xa98660 : pal.ground;
      if (ch === '.' || ch === ':' || ch === 'B') { const q = CELL / 4; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const k = (a + b) % 2 ? 1 : ch === ':' ? 0.93 : 0.965; g.quad([x + a * q, 0, z + b * q + q], [x + a * q + q, 0, z + b * q + q], [x + a * q + q, 0, z + b * q], [x + a * q, 0, z + b * q], shade(base, k * j)); } }
      else if (ch === '#') { for (let a = 0; a < 10; a++) g.quad([x + a, 0, z + CELL], [x + a + 0.96, 0, z + CELL], [x + a + 0.96, 0, z], [x + a, 0, z], shade(base, a % 2 ? 0.92 : 1.02)); g.quad([x, -0.02, z + CELL], [x + CELL, -0.02, z + CELL], [x + CELL, -0.02, z], [x, -0.02, z], shade(base, 0.6)); }
      else g.quad([x, 0, z + CELL], [x + CELL, 0, z + CELL], [x + CELL, 0, z], [x, 0, z], shade(base, j));
      if (ch === ',') for (let i = 0; i < 5; i++) { const px = x + r() * CELL, pz = z + r() * CELL; if (r() < 0.25) { g.cyl(px, 0, pz, 0.02, 0.02, 0.22, 0x5a8a3a, 4, { noCap: true }); g.ball(px, 0.25, pz, 0.08, 0.06, 0.08, [0xffffff, 0xf2c84b, 0xf28ab2, 0x9b7fd1][(r() * 4) | 0], 5, 3, 0); } else g.cyl(px, 0, pz, 0.14, 0, 0.22 + r() * 0.15, shade(pal.grass, 0.8), 4, { noCap: true, ao: 0.3 }); }
      if (ch === '=') {
        const L = cell(c - 1, rr) === '=', R = cell(c + 1, rr) === '=', U = cell(c, rr - 1) === '=', D = cell(c, rr + 1) === '=';
        if (R && !L && (U || D)) for (let k = 0; k < 2; k++) g.quad([x + CELL - 0.1, 0.012, z + 1.5 + k * 5 + 2], [x + CELL + 0.1, 0.012, z + 1.5 + k * 5 + 2], [x + CELL + 0.1, 0.012, z + 1.5 + k * 5], [x + CELL - 0.1, 0.012, z + 1.5 + k * 5], 0xf4f1e8);
        if (D && !U && (L || R)) for (let k = 0; k < 2; k++) g.quad([x + 1.5 + k * 5, 0.012, z + CELL + 0.1], [x + 1.5 + k * 5 + 2, 0.012, z + CELL + 0.1], [x + 1.5 + k * 5 + 2, 0.012, z + CELL - 0.1], [x + 1.5 + k * 5, 0.012, z + CELL - 0.1], 0xf4f1e8);
      }
      // бордюр у дороги и набережная у воды
      const nb: [number, number, number[], number[]][] = [[c - 1, rr, [x, z + CELL], [x, z]], [c + 1, rr, [x + CELL, z], [x + CELL, z + CELL]], [c, rr - 1, [x, z], [x + CELL, z]], [c, rr + 1, [x + CELL, z + CELL], [x, z + CELL]]];
      for (const [nc, nr, a, b] of nb) {
        const o = cell(nc, nr);
        if (wet(o)) { g.quad([b[0], -1.7, b[1]], [a[0], -1.7, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], 0xa9a294, 0.55, 0.55, 1, 1); }
        else if (ch !== '=' && o === '=') { const dx = Math.sign(nc - c) * 0.35, dz = Math.sign(nr - rr) * 0.35; g.quad([a[0] - dx, 0.014, a[1] - dz], [b[0] - dx, 0.014, b[1] - dz], [b[0], 0.014, b[1]], [a[0], 0.014, a[1]], 0xe6e0d2); }
      }
    }
  }
  return { water, lamps };
}

export function buildDistrict(d: District, M: Mats, cellAt: (x: number, z: number) => string): DistrictView {
  const r = rng(d.def.seed * 7919 + 13); const group = new THREE.Group(); group.name = 'district' + d.def.id;
  const S = mk(); const cond: CondMesh[] = []; const hollow: HollowView[] = []; const pal = d.def.pal;
  const hsets = new Map<Bld, Set3>();
  for (const b of d.blds) if (b.def.hollow) hsets.set(b, mk());
  const owner = (x: number, y: number, z: number): Set3 => { for (const [b, s] of hsets) if (x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3 && y < b.h + 0.5) return s; return S; };
  const { water, lamps } = drawGround(S.g, d, cellAt, r);
  const bAt = (x: number, z: number) => d.blds.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1);
  for (const b of d.blds) {
    const br = rng(b.seed); const hs = hsets.get(b); const H = b.def.hollow === true ? b.h : (b.def.hollow as number | undefined);
    const touching = (s: Side) => { const si = sideInfo(b, s); return bAt(si.x + si.nx * 0.5, si.z + si.nz * 0.5) || cellAt(si.x + si.nx * 0.5, si.z + si.nz * 0.5) === ' '; };
    drawBuilding(hs ?? S, b, d, br, H && H < b.h ? H : 0, touching);
    if (hs && H) {
      const fc = b.def.floorCol ?? 0xc9a06c; const nP = Math.round((b.x1 - b.x0) / 0.8);
      for (let i = 0; i < nP; i++) hs.g.quad([b.x0 + ((b.x1 - b.x0) * i) / nP, 0.012, b.z1], [b.x0 + ((b.x1 - b.x0) * (i + 1)) / nP, 0.012, b.z1], [b.x0 + ((b.x1 - b.x0) * (i + 1)) / nP, 0.012, b.z0], [b.x0 + ((b.x1 - b.x0) * i) / nP, 0.012, b.z0], shade(fc, i % 2 ? 0.94 : 1.02));
    }
  }
  const wallCol = (s: Solid): number => { for (const b of hsets.keys()) if (s.x > b.x0 - 0.3 && s.x < b.x1 + 0.3 && s.z > b.z0 - 0.3 && s.z < b.z1 + 0.3) return b.def.col ?? pal.wall[0]; return pal.wall[0]; };
  for (const s of d.solids) {
    if (s.vis === 'none' || s.vis === 'bld' || s.gable) continue;
    const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2;
    const tgt = s.when ? mk() : owner(s.x, y0, s.z);
    if (s.vis === 'wall' && !s.col) { const wc = wallCol(s); tgt.g.box(x0, y0, z0, x1, y1 - (y1 > 2.4 ? 0.3 : 0), z1, mix(wc, 0xffffff, 0.12), { ao: y0 < 0.1 ? 0.22 : 0.04 }); }
    else if (s.vis === 'glass') {
      tgt.gl.box(x0, y0, z0, x1, y1, z1, 0xbfe6ea, { ao: 0 });
      const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 2.5));
      if (s.sy > 0.5) { for (let i = 0; i <= n; i++) { const t = i / n; tgt.g.cube(ax ? x0 + L * t : s.x, y0, ax ? s.z : z0 + L * t, ax ? 0.12 : s.sx + 0.06, s.sy, ax ? s.sz + 0.06 : 0.12, 0xf4f4ee, { ao: 0.05 }); } for (const y of [y0, y0 + 2.2, y1 - 0.12]) if (y < y1) tgt.g.box(x0 - 0.03, y, z0 - 0.03, x1 + 0.03, y + 0.12, z1 + 0.03, 0xf4f4ee, { ao: 0 }); }
      else for (let i = 0; i <= n; i++) { const t = i / n; tgt.g.cube(ax ? x0 + L * t : s.x, y0 - 0.02, ax ? s.z : z0 + L * t, ax ? 0.12 : s.sx, s.sy + 0.04, ax ? s.sz : 0.12, 0xf4f4ee, { ao: 0 }); }
    } else if (s.vis === 'ceil') { /* крышу рисует drawBuilding */ }
    else if (s.vis === 'door') { tgt.g.box(x0, y0, z0, x1, y1, z1, 0x8a5a3c, { ao: 0.15 }); const ax = s.sx >= s.sz; tgt.g.ball(ax ? x1 - 0.25 : s.x, 1.05, ax ? s.z : z1 - 0.25, ax ? 0.06 : s.sx / 2 + 0.06, 0.06, ax ? s.sz / 2 + 0.06 : 0.06, 0xf2c84b, 6, 4, 0); }
    else if (s.vis === 'shutter') tgt.g.box(x0, y0, z0, x1, y1, z1, 0x6f9ab8, { ao: 0.05 });
    else drawSolid(tgt, s, d);
    if (s.when) for (const [gb, m] of [[tgt.g, M.opaque], [tgt.gl, M.glass]] as [GB, THREE.Material][]) if (gb.count) { const mesh = new THREE.Mesh(gb.geo(), m); mesh.castShadow = m === M.opaque; mesh.receiveShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: s.when }); }
  }
  for (const c of d.climbs) { const cr = rng(Math.round(c.x * 31 + c.z * 17)); if (c.when) { const gb = new GB(); drawClimb(gb, c, pal.leaf, cr); const mesh = new THREE.Mesh(gb.geo(), M.opaque); mesh.castShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: c.when }); } else drawClimb(owner(c.x - c.nx * 0.6, c.y0, c.z - c.nz * 0.6).g, c, pal.leaf, cr); }
  for (const w of d.wires) { if (w.when) { const gb = new GB(); drawWire(gb, w); const mesh = new THREE.Mesh(gb.geo(), M.opaque); mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: w.when }); } else drawWire(S.g, w); }
  for (const e of d.ents) {
    if (e.t !== 'prop') continue; const k = e.o.k as string; const pr = rng(Math.round(e.p[0] * 13 + e.p[2] * 7 + 5));
    const tgt = e.o.when ? mk() : owner(e.p[0], e.p[1], e.p[2]);
    tgt.g.at(e.p[0], e.p[1], e.p[2], e.o.yaw ?? e.yaw ?? 0); drawProp(tgt.g, k, pr, { leaf: pal.leaf, trim: pal.trim }); tgt.g.at();
    if (k === 'lamp') { tgt.lit.ball(e.p[0], e.p[1] + 3.82, e.p[2], 0.2, 0.2, 0.2, 0xfff3c0, 7, 5, 0); lamps.push([e.p[0], e.p[1] + 3.85, e.p[2]]); }
    if (e.o.when && tgt.g.count) { const mesh = new THREE.Mesh(tgt.g.geo(), M.opaque); mesh.castShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: e.o.when }); }
  }
  const add = (gb: GB, m: THREE.Material, cast: boolean) => { if (!gb.count) return; const mesh = new THREE.Mesh(gb.geo(), m); mesh.castShadow = cast; mesh.receiveShadow = true; group.add(mesh); };
  add(S.g, M.opaque, true); add(S.lit, M.lit, false); add(S.gl, M.glass, false);
  for (const [b, hs] of hsets) {
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6); const H = b.def.hollow === true ? b.h : (b.def.hollow as number);
    const mo = M.opaque.clone(), ml = M.lit.clone(), mg = M.glass.clone(); for (const m of [mo, ml, mg]) { m.clippingPlanes = [plane]; m.clipShadows = true; }
    add(hs.g, mo, true); add(hs.lit, ml, false); add(hs.gl, mg, false); hollow.push({ b, H, plane, lit: ml });
  }
  return { group, cond, hollow, lamps, water: water.count ? water.geo() : null };
}
export { N, CELL };
