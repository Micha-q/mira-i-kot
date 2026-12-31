// Уличные украшения: деревья, велосипеды, автоматы, машины, вещи на крышах. Часть — готовые свободные модели, часть собрана кодом.
import { groupItems } from '../world/groups';
import type { Decor } from '../world/defs';
import { drawCar } from './cars';
import { CARS } from '../world/dress';
import { GB, mix, shade } from './gb';
import { kitDecor, type KitSet } from './kitmap';

export interface DSet { g: GB; lit: GB; gl: GB; kit?: KitSet; fine?: GB } // fine — набор «вблизи» для мелочи далёких предметов
type R = () => number;
const TAU = Math.PI * 2;
/** Нарисовать что-то в местной системе координат внутри текущей. */
export function sub(g: GB, x: number, y: number, z: number, yaw: number, s: number, fn: () => void) {
  const o = [g.ox, g.oy, g.oz, g.cs, g.sn, g.sc]; const wx = g.ox + (x * g.cs + z * g.sn) * g.sc, wy = g.oy + y * g.sc, wz = g.oz + (-x * g.sn + z * g.cs) * g.sc; const a = Math.atan2(g.sn, g.cs) + yaw;
  g.at(wx, wy, wz, a, g.sc * s); fn(); g.ox = o[0]; g.oy = o[1]; g.oz = o[2]; g.cs = o[3]; g.sn = o[4]; g.sc = o[5];
}
const FLOWER = [0xffffff, 0xf7c948, 0xf28ab2, 0xa98be0, 0xff7a5c, 0xffe07a, 0x8ad0ff];
const POTS = [0xc9714d, 0xd98a5a, 0x6f8fb0, 0xe8e2d4, 0x7f9a84, 0x4f6f8a, 0xb85a48];
const LEAF = [0x5fb04a, 0x79c257, 0x4f9a48, 0x8fcf5f, 0x62b56a];

/** Дерево с круглой кроной из мягких комков. */
export function tree(g: GB, r: R, s = 1, leaf: number[] = LEAF, kind = 0) {
  const th = 2.3 * s, tr = 0.19 * s; const bark = kind === 2 ? 0xd8d2c4 : mix(0x7a5a3e, 0x5f4632, r());
  g.cap([0, 0, 0], [0.04 * s, th, 0.02 * s], tr * 1.25, tr * 0.8, bark, 7); g.cyl(0, 0, 0, tr * 1.7, tr * 1.2, 0.22 * s, shade(bark, 0.9), 7, { noCap: true, ao: 0.3 });
  const nb = 3; for (let i = 0; i < nb; i++) { const a = (i / nb) * TAU + r(), l = (0.9 + r() * 0.5) * s; g.cap([0, th * 0.82, 0], [Math.cos(a) * l * 0.7, th + l * 0.75, Math.sin(a) * l * 0.7], tr * 0.62, tr * 0.3, bark, 5); }
  const c0 = leaf[(r() * leaf.length) | 0]; const cy = th + 1.25 * s, R0 = (kind === 1 ? 1.25 : 1.6) * s;
  g.blob(0, cy, 0, R0, R0 * (kind === 1 ? 1.25 : 0.86), R0, c0, { seed: r() * 99, bump: 0.2, seg: 10, rings: 7 });
  const n = 5 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.6, d = R0 * (0.62 + r() * 0.25), rr = R0 * (0.5 + r() * 0.22); g.blob(Math.cos(a) * d, cy + (r() - 0.45) * R0 * 0.8, Math.sin(a) * d, rr, rr * 0.82, rr, shade(leaf[(r() * leaf.length) | 0], 0.92 + r() * 0.2), { seed: r() * 99, bump: 0.22, seg: 8, rings: 5 }); }
  g.blob(R0 * 0.15, cy + R0 * 0.62, -R0 * 0.1, R0 * 0.62, R0 * 0.48, R0 * 0.62, shade(c0, 1.14), { seed: r() * 99, bump: 0.2, seg: 8, rings: 5 });
}
export function bush(g: GB, r: R, s = 1, leaf: number[] = LEAF, flowers = false) {
  const n = 2 + ((r() * 3) | 0); const c0 = leaf[(r() * leaf.length) | 0];
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = i ? 0.38 * s * (0.6 + r() * 0.6) : 0, rr = (i ? 0.36 + r() * 0.2 : 0.56) * s; const x = Math.cos(a) * d, z = Math.sin(a) * d; g.blob(x, rr * 0.72, z, rr, rr * 0.86, rr, shade(c0, 0.92 + r() * 0.18), { seed: r() * 99, bump: 0.2, seg: 8, rings: 5, flat: 0.8 });
    if (flowers) for (let k = 0; k < 4; k++) { const fa = r() * TAU, fe = 0.3 + r() * 0.9; g.ball(x + Math.cos(fa) * Math.sin(fe) * rr, rr * 0.72 + Math.cos(fe) * rr * 0.86, z + Math.sin(fa) * Math.sin(fe) * rr, 0.06 * s, 0.05 * s, 0.06 * s, FLOWER[(r() * FLOWER.length) | 0], 5, 3, 0); } }
}
export function flowerPatch(g: GB, r: R, n = 7, spread = 0.5) {
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * spread, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.16 + r() * 0.2; const c = FLOWER[(r() * FLOWER.length) | 0];
    g.blade(x, z, h + 0.02, 0.014, r() * 3.1, 0.1, 0x4f9a48); g.ball(x, h + 0.03, z, 0.06, 0.04, 0.06, c, 6, 3, 0); g.tri([x - 0.03, h + 0.075, z - 0.02], [x + 0.03, h + 0.075, z - 0.02], [x, h + 0.075, z + 0.035], c === 0xf7c948 ? 0xd9822b : 0xf7c948);
    if (r() < 0.6) g.blade(x + 0.03, z + 0.02, 0.12, 0.05, r() * 3.1, 0.9, 0x5fb04a); }
}
function wheel(g: GB, x: number, y: number, z: number, R0: number, t: number, dark = 0x2b2f36, hub = 0xc8ccd2) { g.torus(x, y, z, R0, t, dark, 'x', 12, 4); g.cyl(x - t * 0.6, y - 0.03, z - 0.03, 0.03, 0.03, 0.06, hub, 5); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; g.beam([x, y - Math.sin(a) * R0, z - Math.cos(a) * R0], [x, y + Math.sin(a) * R0, z + Math.cos(a) * R0], 0.008, hub); } }
export function bike(g: GB, r: R, col: number) {
  const R0 = 0.33, zf = 0.55, zb = -0.55; wheel(g, 0, R0, zf, R0 - 0.03, 0.028); wheel(g, 0, R0, zb, R0 - 0.03, 0.028);
  const bb = [0, 0.3, -0.08], seat = [0, 0.78, -0.3], head = [0, 0.8, 0.38];
  g.beam(bb, seat, 0.022, col); g.beam(bb, head, 0.026, col); g.beam(seat, head, 0.02, col); g.beam(bb, [0, R0, zb], 0.016, col); g.beam(seat, [0, R0, zb], 0.014, col); g.beam(head, [0, R0, zf], 0.018, 0xc8ccd2);
  g.beam([0, 0.78, -0.3], [0, 0.9, -0.33], 0.015, 0xc8ccd2); g.blob(0, 0.92, -0.36, 0.07, 0.035, 0.13, 0x3a3230, { seg: 6, rings: 4, bump: 0 });
  g.beam(head, [0, 0.98, 0.34], 0.015, 0xc8ccd2); g.beam([-0.26, 1.0, 0.3], [0.26, 1.0, 0.3], 0.016, 0xc8ccd2); for (const s of [-1, 1]) g.beam([s * 0.26, 1.0, 0.3], [s * 0.3, 1.0, 0.22], 0.02, 0x2b2f36);
  if (r() < 0.6) { g.box(-0.17, 0.72, 0.42, 0.17, 0.94, 0.7, 0xb08a5a, { ao: 0.1, noTop: true }); g.box(-0.15, 0.74, 0.44, 0.15, 0.76, 0.68, 0x8a6a42, { ao: 0 }); }
  g.beam([0, R0 + 0.3, zb - 0.02], [0, R0 + 0.33, zb - 0.3], 0.02, col); g.beam([0.07, 0.02, -0.2], [0.02, 0.3, -0.1], 0.01, 0x8a8f96);
}
export function scooter(g: GB, col: number) {
  wheel(g, 0, 0.2, 0.6, 0.14, 0.06); wheel(g, 0, 0.2, -0.55, 0.14, 0.06);
  g.rbox(-0.2, 0.22, -0.75, 0.2, 0.62, -0.1, 0.1, col, { ao: 0.1 }); g.rbox(-0.17, 0.2, -0.15, 0.17, 0.3, 0.45, 0.06, shade(col, 0.9), { ao: 0 }); g.rbox(-0.19, 0.25, 0.4, 0.19, 0.9, 0.62, 0.09, col, { ao: 0.05 });
  g.blob(0, 0.67, -0.42, 0.19, 0.07, 0.3, 0x3a3230, { seg: 7, rings: 4, bump: 0 }); g.cap([0, 0.85, 0.5], [0, 1.02, 0.44], 0.03, 0.03, 0x555b63, 5); g.cap([-0.27, 1.02, 0.44], [0.27, 1.02, 0.44], 0.02, 0.02, 0x2b2f36, 5);
  g.ball(0, 0.82, 0.63, 0.08, 0.08, 0.04, 0xfff6c8, 7, 4, 0); g.rbox(-0.16, 0.6, -0.95, 0.16, 0.86, -0.7, 0.05, 0xf4f1e8, { ao: 0.05 });
}
function pot(S: DSet, r: R, v: number) {
  const g = S.g; const pc = POTS[v % POTS.length]; const big = v % 5 === 0; const pr = big ? 0.26 : 0.2, ph = big ? 0.5 : 0.36;
  if (v % 4 === 1) g.box(-pr, 0, -pr, pr, ph, pr, pc, { ao: 0.12, top: 0x5a4636 }); else { g.lathe(0, 0, 0, [[pr * 0.62, 0], [pr * 0.95, ph * 0.8], [pr, ph], [pr * 0.86, ph], [pr * 0.8, ph - 0.03]], pc, 10); g.disc(0, ph - 0.03, 0, pr * 0.82, 0x5a4636, 10); }
  const k = v % 7; g.at(g.ox, g.oy, g.oz, Math.atan2(g.sn, g.cs), g.sc);
  if (k === 0) sub(g, 0, ph - 0.03, 0, r() * 6, 1, () => g.model('houseplant_3', { k: 1.25 }));
  else if (k === 1) { g.cap([0, ph - 0.03, 0], [0, ph + 0.45, 0], 0.03, 0.02, 0x7a5a3e, 5); g.blob(0, ph + 0.7, 0, 0.3, 0.3, 0.3, LEAF[v % 5], { seed: v, seg: 8, rings: 6 }); }
  else if (k === 2) sub(g, 0, ph - 0.03, 0, 0, 1, () => flowerPatch(g, r, 6, pr * 0.7));
  else if (k === 3) sub(g, 0, ph - 0.03, 0, r() * 6, 0.9, () => g.model('plant_3', { k: 1.3 }));
  else if (k === 4) { g.blob(0, ph + 0.18, 0, pr * 1.25, 0.27, pr * 1.25, LEAF[v % 5], { seed: v, seg: 8, rings: 5 }); for (let i = 0; i < 5; i++) { const a = r() * TAU; g.ball(Math.cos(a) * pr * 0.9, ph + 0.25 + r() * 0.15, Math.sin(a) * pr * 0.9, 0.05, 0.045, 0.05, FLOWER[(v + i) % FLOWER.length], 5, 3, 0); } }
  else if (k === 5) sub(g, 0, ph - 0.03, 0, r() * 6, 0.75, () => g.model('houseplant_7', { k: 1.25 }));
  else for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r(); g.cap([0, ph - 0.03, 0], [Math.cos(a) * 0.22, ph + 0.35 + r() * 0.25, Math.sin(a) * 0.22], 0.035, 0.012, shade(LEAF[v % 5], 0.9 + r() * 0.2), 4); }
}
function vend(S: DSet, r: R, col: number, v: number) {
  const g = S.g; const body = [0xe8584a, 0x4f9fe0, 0xf5f1e6, 0x58c4c8, 0xf2c14a][v % 5]; void col; const w = 0.5, d = 0.38;
  g.rbox(-w, 0.04, -d, w, 1.9, d, 0.05, body, { ao: 0.1 }); g.box(-w + 0.03, 0, -d + 0.03, w - 0.03, 0.05, d - 0.03, 0x3a3f48, { ao: 0 });
  S.lit.quad([-w + 0.08, 0.98, d + 0.005], [w - 0.26, 0.98, d + 0.005], [w - 0.26, 1.78, d + 0.005], [-w + 0.08, 1.78, d + 0.005], 0xeaf6ff);
  const dc = [0xe8584a, 0xf2c14a, 0x6cc48a, 0x4f9fe0, 0xf29a6a, 0xa98be0, 0xffffff, 0x58c4c8];
  for (let row = 0; row < 3; row++) { for (let i = 0; i < 5; i++) { const x = -w + 0.14 + i * 0.125, y = 1.06 + row * 0.25; g.box(x - 0.04, y, d + 0.006, x + 0.04, y + 0.16, d + 0.03, dc[(r() * dc.length) | 0], { ao: 0.05 }); } g.box(-w + 0.08, 1.03 + row * 0.25, d + 0.005, w - 0.26, 1.05 + row * 0.25, d + 0.04, 0xdfe4ea, { ao: 0 }); }
  g.box(w - 0.22, 1.0, d, w - 0.06, 1.7, d + 0.012, shade(body, 0.8), { ao: 0 }); g.box(w - 0.19, 1.45, d + 0.01, w - 0.09, 1.6, d + 0.02, 0x2b2f36, { ao: 0 }); S.lit.quad([w - 0.18, 1.2, d + 0.014], [w - 0.1, 1.2, d + 0.014], [w - 0.1, 1.3, d + 0.014], [w - 0.18, 1.3, d + 0.014], 0x9af0c0);
  g.box(-w + 0.1, 0.3, d, w - 0.3, 0.55, d + 0.02, 0x2b2f36, { ao: 0 }); g.box(-w + 0.06, 0.62, d, w - 0.06, 0.9, d + 0.01, shade(body, 1.08), { ao: 0 }); g.box(-w + 0.12, 0.68, d + 0.01, -w + 0.5, 0.84, d + 0.015, 0xffffff, { ao: 0 });
}
export function acunit(g: GB, roof = false) {
  const w = roof ? 0.6 : 0.46, h = roof ? 0.8 : 0.66, d = roof ? 0.4 : 0.2; g.rbox(-w, 0.08, -d, w, 0.08 + h, d, 0.04, 0xe9e8e2, { ao: 0.1 }); for (const s of [-1, 1]) g.box(s * w * 0.75 - 0.05, 0, -d * 0.8, s * w * 0.75 + 0.05, 0.08, d * 0.8, 0x6a7078, { ao: 0 });
  const cx = -w * 0.3, cy = 0.08 + h / 2, R0 = Math.min(h * 0.4, w * 0.55); g.torus(cx, cy, d + 0.01, R0, 0.02, 0x9aa0a8, 'z', 10, 3); g.torus(cx, cy, d + 0.01, R0 * 0.55, 0.012, 0x9aa0a8, 'z', 8, 3); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI; g.beam([cx - Math.cos(a) * R0, cy - Math.sin(a) * R0, d + 0.012], [cx + Math.cos(a) * R0, cy + Math.sin(a) * R0, d + 0.012], 0.008, 0x9aa0a8); }
  g.quad([cx - R0, cy - R0, d + 0.004], [cx + R0, cy - R0, d + 0.004], [cx + R0, cy + R0, d + 0.004], [cx - R0, cy + R0, d + 0.004], 0x5a626c);
  for (let i = 0; i < 5; i++) g.box(w * 0.42, 0.2 + i * (h - 0.25) / 5, d, w * 0.9, 0.22 + i * (h - 0.25) / 5, d + 0.012, 0xb8bcc2, { ao: 0 });
}
function crates(g: GB, r: R, v: number) {
  const n = 1 + (v % 3); let y = 0; for (let i = 0; i < n; i++) { const s = i ? 0.82 : 1; const yy = y; sub(g, (r() - 0.5) * 0.08, yy, (r() - 0.5) * 0.08, (r() - 0.5) * 0.5, s, () => (v % 2 ? g.model('crate') : g.model('k_box_a', { sy: 1.4 }).at(g.ox, g.oy, g.oz, Math.atan2(g.sn, g.cs), g.sc))); y += (v % 2 ? 0.8 : 0.7) * s; if (y > 1.5) break; }
}
// gf — набор «вблизи»: плоды видны только рядом, издалека ящик закрыт цветной плоскостью.
function stand(g: GB, r: R, v: number, gf: GB = g) {
  const wood = 0xc79a5b; g.box(-0.82, 0, -0.36, 0.82, 0.5, 0.36, shade(wood, 0.85), { ao: 0.2 });
  const fr = [[0xff7a4a, 0xf2a03c], [0xe8584a, 0xc23a3a], [0x8fcf5f, 0x6aa84a], [0xf7c948, 0xf2e07a], [0xa98be0, 0x7a5ab8], [0xf28ab2, 0xff9a8a]];
  for (let i = 0; i < 3; i++) { const x0 = -0.8 + i * 0.54; const yb = 0.5; g.quad([x0, yb + 0.02, 0.38], [x0 + 0.52, yb + 0.02, 0.38], [x0 + 0.52, yb + 0.34, -0.36], [x0, yb + 0.34, -0.36], shade(wood, 1.05)); g.box(x0, yb, 0.34, x0 + 0.52, yb + 0.1, 0.38, wood, { ao: 0 });
    const f = fr[(v + i * 3) % fr.length]; if (gf !== g) g.quad([x0 + 0.03, yb + 0.09, 0.33], [x0 + 0.49, yb + 0.09, 0.33], [x0 + 0.49, yb + 0.37, -0.31], [x0 + 0.03, yb + 0.37, -0.31], mix(f[0], f[1], 0.5));
    for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) { const fx = x0 + 0.1 + a * 0.16 + (r() - 0.5) * 0.03, fz = 0.26 - b * 0.17, fy = yb + 0.09 + (0.36 - fz - 0.1) * 0.43; gf.ball(fx, fy, fz, 0.075, 0.07, 0.075, f[(a + b) % 2], 6, 4, 0.1); } }
  g.box(-0.84, 0.5, -0.4, 0.84, 0.9, -0.36, wood, { ao: 0.05 });
}
function cone(g: GB) { g.box(-0.17, 0, -0.17, 0.17, 0.035, 0.17, 0xf2772f, { ao: 0 }); g.lathe(0, 0.035, 0, [[0.13, 0], [0.095, 0.2], [0.07, 0.34], [0.03, 0.55], [0.0, 0.56]], [0xf2772f, 0xf2772f, 0xf4f1e8, 0xf2772f, 0xf2772f], 9, 0.05); g.lathe(0, 0.035, 0, [[0.098, 0.19], [0.071, 0.34]], 0xf4f1e8, 9, 0); }
function rail(g: GB, alongZ: boolean) {
  const c = 0xe9edf0; const P = (t: number, y: number): number[] => (alongZ ? [0, y, t] : [t, y, 0]);
  for (const t of [-1.4, 0, 1.4]) { const p = P(t, 0); g.cap(p, P(t, 0.9), 0.035, 0.035, c, 6); }
  g.cap(P(-1.45, 0.9), P(1.45, 0.9), 0.035, 0.035, c, 6); g.cap(P(-1.45, 0.5), P(1.45, 0.5), 0.028, 0.028, c, 6);
}
function upole(S: DSet, r: R, yaw0: boolean) {
  const g = S.g; const c = 0xa9a79e; g.cyl(0, 0, 0, 0.17, 0.12, 8, c, 8, { ao: 0.12 }); for (let y = 1.2; y < 4; y += 0.45) g.cyl(0, y, 0, 0.19 - y * 0.006, 0.19 - y * 0.006, 0.025, 0x6a6a64, 6, { noCap: true });
  for (const [y, w] of [[7.6, 1.0], [7.0, 0.8]]) { g.box(-w, y - 0.05, -0.05, w, y + 0.05, 0.05, 0x7a6a58, { ao: 0 }); for (const s of [-1, 0, 1]) g.cyl(s * w * 0.9, y + 0.05, 0, 0.04, 0.03, 0.12, 0xe9e8e2, 6); }
  g.lathe(0.32, 5.6, 0, [[0.0, 0], [0.2, 0.02], [0.21, 0.6], [0.16, 0.68], [0, 0.7]], 0x8a9098, 9, 0.1); g.box(0.1, 5.85, -0.03, 0.2, 5.95, 0.03, 0x6a6a64, { ao: 0 });
  if (r() < 0.55) { g.cap([0, 6.3, 0], [0, 6.5, 0.9], 0.03, 0.03, 0x8a9098, 5); g.blob(0, 6.47, 1.0, 0.12, 0.06, 0.2, 0xdfe4ea, { seg: 6, rings: 4, bump: 0 }); S.lit.ball(0, 6.42, 1.0, 0.08, 0.03, 0.14, 0xfff3c0, 6, 3, 0); }
  g.box(-0.2, 2.2, 0.13, 0.2, 2.75, 0.15, [0x4f9fe0, 0x6cc48a, 0xf2c14a][(r() * 3) | 0], { ao: 0 }); void yaw0;
}
function laundry(g: GB, r: R, half: number, y: number) {
  g.beam([-half, y, 0], [half, y, 0], 0.012, 0xdfe4ea); const cols = [0xffffff, 0xf28ab2, 0x8ad0ff, 0xf7c948, 0x8fcf5f, 0xff9a6a, 0xdfe4ea, 0xa98be0]; let x = -half + 0.2;
  while (x < half - 0.5) { const w = 0.3 + r() * 0.4, h = 0.35 + r() * 0.5, c = cols[(r() * cols.length) | 0]; const sway = (r() - 0.5) * 0.12;
    g.quad([x, y - h, sway], [x + w, y - h, sway], [x + w, y, 0], [x, y, 0], c, 0.86, 0.86, 1, 1); g.quad([x + w, y - h, sway], [x, y - h, sway], [x, y, 0], [x + w, y, 0], shade(c, 0.9), 0.86, 0.86, 1, 1);
    for (const px of [x + 0.04, x + w - 0.04]) g.box(px - 0.012, y - 0.03, -0.012, px + 0.012, y + 0.04, 0.012, 0xc79a5b, { ao: 0 }); x += w + 0.08 + r() * 0.25; }
}
/** Провод с провисом между двумя точками мира (в мировых координатах). */
export function sagWire(g: GB, a: number[], b: number[], sag = 0.7, t = 0.016, col = 0x2b2f36, n = 7) {
  let p = a; for (let i = 1; i <= n; i++) { const k = i / n; const q = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]; g.beam(p, q, t, col); p = q; }
}

export function drawDecor(S: DSet, e: Decor, leaf: number[], r: R) {
  const g = S.g; const v = e.v; const col = e.col ?? 0xe8584a; const s = e.s ?? 1;
  if (e.k === 'wire') { const to = e.to!; const dx = to[0] - e.x, dz = to[2] - e.z, L = Math.hypot(dx, dz) || 1, px = (-dz / L), pz = dx / L; for (const o of [-0.9, 0, 0.9]) sagWire(g, [e.x + px * o, e.y, e.z + pz * o], [to[0] + px * o, to[1], to[2] + pz * o], 0.5 + L * 0.02); for (const o of [-0.7, 0.7]) sagWire(g, [e.x + px * o, e.y - 0.6, e.z + pz * o], [to[0] + px * o, to[1] - 0.6, to[2] + pz * o], 0.6 + L * 0.02); return; }
  if (S.kit && kitDecor(S.kit, e, r)) return;
  g.at(e.x, e.y, e.z, e.yaw, 1); S.fine?.like(g);
  switch (e.k) {
    case 'car': { const c = CARS[v % CARS.length]; S.lit.like(g); drawCar(g, S.lit, c[0], col); break; }
    case 'tree': tree(g, r, s, leaf, v % 5 === 0 ? 1 : v % 7 === 0 ? 2 : 0); break;
    case 'pit': g.flat(-0.8, -0.8, 0.8, 0.8, 0.012, 0x6a5240); for (const [x0, z0, x1, z1] of [[-0.9, -0.9, 0.9, -0.78], [-0.9, 0.78, 0.9, 0.9], [-0.9, -0.78, -0.78, 0.78], [0.78, -0.78, 0.9, 0.78]]) g.box(x0, 0, z0, x1, 0.05, z1, 0xbdb8ac, { ao: 0 }); break;
    case 'bush': bush(g, r, s, leaf, v % 3 === 0); break;
    case 'hedge': { const az = v === 1; for (let i = -2; i <= 2; i++) { const t = i * 0.62; g.blob(az ? 0 : t, 0.42, az ? t : 0, az ? 0.36 : 0.46, 0.46, az ? 0.46 : 0.36, shade(leaf[(i + 5) % leaf.length], 0.95), { seed: v + i, seg: 7, rings: 5, flat: 0.85, bump: 0.14 }); } g.box(az ? -0.3 : -1.45, 0, az ? -1.45 : -0.3, az ? 0.3 : 1.45, 0.12, az ? 1.45 : 0.3, 0x8a6a4a, { ao: 0.1 }); break; }
    case 'flowers': flowerPatch(g, r, 5 + (v % 6), 0.55); break;
    case 'lwall': { const az = (v & 1) === 1, kind = v >> 1; const B = (t0: number, y0: number, w0: number, t1: number, y1: number, w1: number, c: number, o: any = {}) => (az ? g.box(-w1, y0, t0, w1, y1, t1, c, o) : g.box(t0, y0, -w0 - (w1 - w0), t1, y1, w1, c, o));
      if (kind === 0) { const c = 0xcfcac0; for (let row = 0; row < 5; row++) for (let i = 0; i < 4; i++) { const off = row % 2 ? 0.36 : 0; const a = Math.max(-1.45, -1.45 + i * 0.725 - off), b2 = Math.min(1.45, -1.45 + (i + 1) * 0.725 - off - 0.02); if (b2 > a) B(a, row * 0.21, 0.1, b2, row * 0.21 + 0.195, 0.1, shade(c, 0.94 + ((i * 7 + row * 3) % 5) * 0.025), { ao: row === 0 ? 0.15 : 0, noBot: true, noTop: row < 4 }); } B(-1.47, 1.05, 0.13, 1.47, 1.12, 0.13, 0xdedad0, { ao: 0 }); }
      else if (kind === 1) { const c = [0xb98d55, 0x8a6a4a, 0xd9c7a8, 0x7f9a84][(v >> 3) % 4]; for (let i = 0; i < 12; i++) { const a = -1.45 + i * 0.242; B(a, 0.06, 0.03, a + 0.22, 1.1 + (i % 2) * 0.05, 0.03, shade(c, i % 2 ? 0.94 : 1.03), { ao: 0.18, noBot: true }); } for (const y of [0.3, 0.85]) B(-1.45, y, 0.06, 1.45, y + 0.09, 0.06, shade(c, 0.8), { ao: 0 }); }
      else { const c = 0xf7f3ea; for (let i = 0; i < 10; i++) { const a = -1.42 + i * 0.29; B(a, 0.05, 0.025, a + 0.14, 0.88, 0.025, c, { ao: 0.15, noBot: true }); if (az) g.tri([0.025, 0.88, a], [0.025, 0.88, a + 0.14], [0.025, 1.0, a + 0.07], c), g.tri([-0.025, 0.88, a + 0.14], [-0.025, 0.88, a], [-0.025, 1.0, a + 0.07], c); else g.tri([a, 0.88, 0.025], [a + 0.14, 0.88, 0.025], [a + 0.07, 1.0, 0.025], c), g.tri([a + 0.14, 0.88, -0.025], [a, 0.88, -0.025], [a + 0.07, 1.0, -0.025], c); } for (const y of [0.25, 0.65]) B(-1.45, y, 0.045, 1.45, y + 0.07, 0.045, shade(c, 0.9), { ao: 0 }); for (const t of [-1.45, 1.45]) B(t - 0.05, 0, 0.05, t + 0.05, 1.05, 0.05, c, { ao: 0.15 }); }
      break; }
    case 'rock': sub(g, 0, 0, 0, 0, 1.5 + (v % 3) * 0.3, () => g.model(['rock_1', 'rock_2', 'rock_3'][v % 3], { k: 1.6 })); break;
    case 'cone': cone(g); break;
    case 'scooter': scooter(g, col); break;
    case 'bike': bike(g, r, col); break;
    case 'upole': upole(S, r, false); break;
    case 'signpost': g.model(['sign_warn', 'q_sign_stop', 'sign_name', 'q_sign_noparking'][v % 4]); break;
    case 'hydrant': g.model('k_firehydrant'); break;
    case 'bollard': g.lathe(0, 0, 0, [[0.13, 0], [0.11, 0.08], [0.1, 0.62], [0.12, 0.66], [0.11, 0.76], [0.0, 0.8]], [0x8a9098, 0x8a9098, 0x8a9098, 0xf2c14a, 0xf2c14a, 0x8a9098], 8); break;
    case 'bin': if (v % 3 === 0) g.model('trashcan_green', { k: 1.4 }); else if (v % 3 === 1) sub(g, 0, 0, 0, 0, 0.8, () => g.model('trashcan_large', { k: 1.3 })); else { g.rbox(-0.28, 0, -0.28, 0.28, 0.85, 0.28, 0.06, 0x4f8a6a, { ao: 0.15, top: 0x3a6a50 }); g.box(-0.2, 0.6, 0.28, 0.2, 0.72, 0.29, 0x2b2f36, { ao: 0 }); } break;
    case 'rail': rail(g, v === 1); break;
    case 'pot': pot(S, r, v); break;
    case 'planter': { const w = 0.85; g.box(-w, 0, -0.27, w, 0.44, 0.27, [0xb08a5a, 0x8a9098, 0xe8e2d4, 0x7a5a3e][v % 4], { ao: 0.15, top: 0x5a4636 }); g.box(-w - 0.03, 0.4, -0.3, w + 0.03, 0.46, 0.3, shade([0xb08a5a, 0x8a9098, 0xe8e2d4, 0x7a5a3e][v % 4], 0.85), { ao: 0, top: 0x5a4636 });
      if (v % 2) for (let i = 0; i < 4; i++) g.blob(-w + 0.25 + i * 0.45, 0.62, 0, 0.27, 0.25, 0.25, shade(leaf[(v + i) % leaf.length], 0.95 + r() * 0.15), { seed: v + i, seg: 7, rings: 5 }); else for (let i = 0; i < 3; i++) sub(g, -w + 0.3 + i * 0.55, 0.44, 0, 0, 1, () => flowerPatch(g, r, 5, 0.2)); break; }
    case 'acunit': acunit(g); break;
    case 'vend': vend(S, r, col, v); break;
    case 'crates': crates(g, r, v); break;
    case 'grp': for (const it of groupItems(v)) sub(g, it.x, it.y, it.z, it.yaw, it.s, () => g.model(it.m)); break;
    case 'mark': { // плоские мелочи на земле: по ним ходят, столкновений нет
      const kind = v % 4, line = (x0: number, z0: number, x1: number, z1: number, c: number) => g.box(Math.min(x0, x1) - 0.012, 0.012, Math.min(z0, z1) - 0.012, Math.max(x0, x1) + 0.012, 0.017, Math.max(z0, z1) + 0.012, c, { ao: 0, noBot: true });
      if (kind === 0) { g.disc(0, 0.014, 0, 0.37, 0x4d525a, 16); g.disc(0, 0.02, 0, 0.31, 0x6f747d, 16); for (let i = -2; i <= 2; i++) { const w = Math.sqrt(0.27 * 0.27 - i * i * 0.01); g.box(-w, 0.02, i * 0.1 - 0.014, w, 0.027, i * 0.1 + 0.014, 0x555a62, { ao: 0, noBot: true }); } }
      else if (kind === 1) { const c = 0.32, cols = [0xfff6e6, 0xf9c7d8, 0xbfe3f5, 0xfbe79a]; let z = -0.96, n = 0; for (const w of [1, 1, 2, 1, 2, 1]) { for (let i = 0; i < w; i++) { const x = (i - (w - 1) / 2) * c, col = cols[n++ % 4]; line(x - c / 2, z, x + c / 2, z, col); line(x - c / 2, z + c, x + c / 2, z + c, col); line(x - c / 2, z, x - c / 2, z + c, col); line(x + c / 2, z, x + c / 2, z + c, col); g.disc(x, 0.013, z + c / 2, 0.035, col, 6); } z += c; } }
      else if (kind === 2) { const cols = [0xd9a441, 0xc9752e, 0x9cb04a, 0xe2c15a, 0xb5562c]; for (let i = 0; i < 14; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 0.6; g.disc(Math.cos(a) * q, 0.013 + i * 0.0006, Math.sin(a) * q, 0.05 + r() * 0.03, cols[(r() * cols.length) | 0], 5, 0.028 + r() * 0.02); } }
      else { const c = 0xb9b2a4; for (let i = 0; i < 6; i++) { const x = (i % 2 ? 0.07 : -0.07), z = -0.6 + i * 0.24; g.disc(x, 0.013, z, 0.034, c, 7, 0.03); for (let t = -1; t <= 2; t++) g.disc(x + (t - 0.5) * 0.026, 0.013, z + 0.05 - Math.abs(t - 0.5) * 0.008, 0.012, c, 5); } }
      break; }
    case 'mailbox': g.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.06], [0.15, 0.1], [0.15, 0.2], [0.22, 0.22], [0.22, 1.02], [0.2, 1.1], [0.1, 1.18], [0.0, 1.2]], [0x3a3f48, 0x3a3f48, 0x3a3f48, 0xd8493c, 0xd8493c, 0xd8493c, 0xd8493c, 0xd8493c, 0xd8493c], 10, 0.1); g.box(-0.12, 0.8, 0.2, 0.12, 0.84, 0.235, 0x2b2f36, { ao: 0 }); g.box(-0.1, 0.5, 0.21, 0.1, 0.7, 0.228, 0xf4f1e8, { ao: 0 }); break;
    case 'aframe': { const c = [0x3a4a3f, 0xb85a48, 0x4f6f8a, 0xf4f1e8][v % 4]; for (const sg of [-1, 1]) { const a = [-0.3, 0, sg * 0.24], b = [0.3, 0, sg * 0.24], cc = [0.3, 0.9, sg * 0.03], dd = [-0.3, 0.9, sg * 0.03]; if (sg > 0) g.quad(a, b, cc, dd, c); else g.quad(b, a, dd, cc, c); const o = sg * 0.012; const A = [-0.24, 0.2, sg * 0.2 + o], B = [0.24, 0.2, sg * 0.2 + o], C = [0.24, 0.8, sg * 0.06 + o], D = [-0.24, 0.8, sg * 0.06 + o]; if (sg > 0) g.quad(A, B, C, D, mix(c, 0xffffff, 0.12)); else g.quad(B, A, D, C, mix(c, 0xffffff, 0.12));
        for (let i = 0; i < 3; i++) { const y = 0.34 + i * 0.15, z = sg * (0.2 - (y - 0.2) * 0.233) + o * 2; const w = 0.12 + ((v + i) % 3) * 0.04; if (sg > 0) g.quad([-w, y, z], [w, y, z], [w, y + 0.04, z - 0.01], [-w, y + 0.04, z - 0.01], [0xfff6e6, 0xf7c948, 0xf28ab2][i]); else g.quad([w, y, z], [-w, y, z], [-w, y + 0.04, z + 0.01], [w, y + 0.04, z + 0.01], [0xfff6e6, 0xf7c948, 0xf28ab2][i]); } }
      g.box(-0.32, 0.88, -0.04, 0.32, 0.94, 0.04, 0xc79a5b, { ao: 0 }); break; }
    case 'bench': g.model('k_bench', { k: 1.15 }); break;
    case 'tires': for (let i = 0; i < 2 + (v % 2); i++) g.torus((r() - 0.5) * 0.06, 0.1 + i * 0.2, (r() - 0.5) * 0.06, 0.25, 0.1, 0x2b2f36, 'y', 12, 6); break;
    case 'barrel': { const c = [0x4f9fe0, 0xe8584a, 0x6cc48a, 0xf2c14a, 0x8a9098][v % 5]; g.lathe(0, 0, 0, [[0.3, 0], [0.34, 0.04], [0.34, 0.3], [0.355, 0.32], [0.34, 0.34], [0.34, 0.6], [0.355, 0.62], [0.34, 0.64], [0.34, 0.9], [0.3, 0.95], [0, 0.93]], c, 12, 0.15); break; }
    case 'stall': {
      stand(g,r,v,S.fine??g);
      const stripe=[0xdb5440,0x277f76,0x487cb5,0xdb8833][v%4];
      for(const u of [-.77,.77])g.cube(u,.8,-.32,.065,1.46,.065,0x6e4c38);
      g.cube(0,2.16,-.32,1.74,.08,.1,0x82573c);
      for(let j=0;j<9;j++){
        const x=-.99+.22*j,cloth=j%2?0xffeecf:stripe;
        g.box(x,2.18,-.52,x+.221,2.27,.56,cloth,{ao:.02});
        g.box(x,2.01,.51,x+.221,2.21,.565,cloth,{ao:.06});
        g.ball(x+.11,2.02,.54,.11,.088,.028,cloth,6,4,0);
      }
      for(let i=-1;i<=1;i++){
        const x=i*.54;
        g.cube(x,.36,.38,.31,.16,.035,0xffebbb);
        g.cube(x,.422,.4,.185,.028,.015,0x82573c);
      }
      break;
    }
    case 'stand': stand(g, r, v, S.fine ?? g); break;
    case 'capsule': g.model('capsule', { gl: S.gl }); if (v % 2) sub(g, 0.62, 0, 0, 0, 1, () => g.model('capsule', { gl: S.gl })); break;
    case 'dumpster': g.model('k_dumpster', { k: 1.1 }); break;
    case 'pump': g.cyl(0, 0, 0, 0.22, 0.2, 1.0, 0x8a9098, 9); g.torus(0, 1.08, 0, 0.16, 0.025, 0xd8493c, 'y', 12, 5); g.cyl(0, 1.0, 0, 0.03, 0.03, 0.1, 0x555b63, 5); g.cap([0.2, 0.5, 0], [0.42, 0.5, 0], 0.06, 0.06, 0x8a9098, 6); break;
    case 'island': { g.lathe(0, 0, 0, [[1.5, 0], [1.5, 0.38], [1.42, 0.46], [1.22, 0.46], [1.2, 0.4]], [0xcfc8b8, 0xd8d2c4, 0xe2dccf, 0xd8d2c4, 0xbdb5a5], 16, 0.18); g.disc(0, 0.4, 0, 1.2, 0x6a5240, 16); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + r(), d = 0.55 + r() * 0.45; sub(g, Math.cos(a) * d, 0.4, Math.sin(a) * d, 0, 1, () => (i % 3 ? flowerPatch(g, r, 4, 0.16) : bush(g, r, 0.42, leaf, true))); } break; }
    case 'cafe': { g.lathe(0, 0, 0, [[0.3, 0], [0.3, 0.03], [0.04, 0.06], [0.04, 0.7], [0.62, 0.72], [0.62, 0.76], [0, 0.76]], [0x8a9098, 0x8a9098, 0x8a9098, 0x8a9098, 0xf4f1e8, 0xf4f1e8, 0xf4f1e8], 14, 0.05); g.cyl(0, 0.76, 0, 0.022, 0.022, 1.55, 0xc8ccd2, 5);
      const n = 8, R0 = 1.25; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU; const c = i % 2 ? col : 0xfff6e6; const A = [Math.cos(a) * R0, 2.0, Math.sin(a) * R0], B = [Math.cos(b) * R0, 2.0, Math.sin(b) * R0], T = [0, 2.42, 0]; g.tri(B, A, T, c); g.tri(A, B, [0, 2.36, 0], shade(c, 0.75)); g.quad([A[0], 1.9, A[2]], [B[0], 1.9, B[2]], B, A, shade(c, 0.92)); }
      if (v % 2) sub(g, 0.2, 0.76, 0.1, r() * 6, 1, () => g.model('frappe')); break; }
    case 'stool': g.lathe(0, 0, 0, [[0.17, 0], [0.15, 0.04], [0.04, 0.08], [0.04, 0.42], [0.2, 0.45], [0.2, 0.5], [0, 0.5]], [0x8a9098, 0x8a9098, 0x8a9098, 0x8a9098, 0xd8493c, 0xd8493c, 0xd8493c], 10, 0.05); break;
    case 'pole2': g.cyl(0, 0, 0, 0.05, 0.04, 2.6, 0xdfe4ea, 6); g.cyl(0, 0, 0, 0.14, 0.1, 0.1, 0x8a9098, 7); g.box(-0.3, 2.45, -0.02, 0.3, 2.5, 0.02, 0xdfe4ea, { ao: 0 }); break;
    case 'laundry': laundry(g, r, 1.8, 2.42); break;
    case 'kiosk': g.model(v % 2 ? 'hotdog' : 'booth'); break;
    case 'wtower': sub(g, 0, 0, 0, 0, 0.72, () => g.model('k_watertower', { k: 1.1 })); break;
    case 'roofac': acunit(g, true); g.torus(0.25, 0.9, 0, 0.22, 0.02, 0x9aa0a8, 'y', 12, 4); g.disc(0.25, 0.885, 0, 0.21, 0x5a626c, 10); break;
    case 'vent': g.lathe(0, 0, 0, [[0.2, 0], [0.2, 0.42], [0.34, 0.46], [0.34, 0.5], [0.26, 0.62], [0.1, 0.72], [0, 0.74]], 0xbfc5cc, 10, 0.15); break;
    case 'skylight': g.box(-0.85, 0, -0.85, 0.85, 0.3, 0.85, 0xdfe4ea, { ao: 0.1, noTop: true }); S.gl.quad([-0.78, 0.31, 0.78], [0.78, 0.31, 0.78], [0.78, 0.4, -0.78], [-0.78, 0.4, -0.78], 0xbfe6ea); g.box(-0.04, 0.3, -0.85, 0.04, 0.42, 0.85, 0xdfe4ea, { ao: 0 }); break;
    case 'rooftank': { const c = [0x7fb6d8, 0xe9e8e2, 0x9ad0b0][v % 3]; for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) g.cube(x, 0, z, 0.08, 0.4, 0.08, 0x6a7078); g.lathe(0, 0.4, 0, [[0, 0], [0.6, 0.02], [0.62, 0.1], [0.62, 0.9], [0.5, 1.05], [0.15, 1.12], [0, 1.12]], c, 12, 0.12); g.cyl(0, 1.5, 0, 0.12, 0.12, 0.06, 0x6a7078, 7); break; }
    case 'antenna': g.cyl(0, 0, 0, 0.035, 0.025, 2.6, 0x8a9098, 5); for (let i = 0; i < 4; i++) { const y = 1.6 + i * 0.28, w = 0.5 - i * 0.09; g.beam([-w, y, 0], [w, y, 0], 0.012, 0xc8ccd2); } g.beam([0, 1.5, -0.25], [0, 2.5, 0.25], 0.012, 0xc8ccd2); g.cube(0, 0, 0, 0.3, 0.06, 0.3, 0x6a7078); break;
    case 'dish': g.cyl(0, 0, 0, 0.04, 0.04, 0.7, 0x8a9098, 5); g.ball(0, 0.85, 0.08, 0.42, 0.42, 0.1, 0xe9e8e2, 10, 6, 0.1); g.cap([0, 0.85, 0.1], [0, 0.95, 0.4], 0.012, 0.012, 0x8a9098, 4); g.ball(0, 0.96, 0.42, 0.04, 0.04, 0.04, 0x555b63, 5, 3, 0); g.cube(0, 0, 0, 0.3, 0.05, 0.3, 0x6a7078); break;
    case 'hut': { const c = 0xe2dccf; g.box(-1.1, 0, -1.1, 1.1, 2.0, 1.1, c, { ao: 0.2, noTop: true }); g.quad([-1.2, 1.98, 1.2], [1.2, 1.98, 1.2], [1.2, 2.3, -1.2], [-1.2, 2.3, -1.2], 0x8a7d73); g.box(-1.1, 2.0, -1.1, 1.1, 2.26, -1.0, c, { ao: 0 }); g.quad([-0.45, 0, 1.105], [0.45, 0, 1.105], [0.45, 1.7, 1.105], [-0.45, 1.7, 1.105], 0x6f8a9a); g.ball(0.3, 0.9, 1.12, 0.04, 0.04, 0.03, 0xf2c14a, 5, 3, 0); break; }
    default: break;
  }
  g.at();
}
