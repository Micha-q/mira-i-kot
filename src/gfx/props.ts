// Уличные и домашние предметы. Каждый рисуется кодом в начале координат, лицом к +Z.
import { GB, shade } from './gb';

type R = () => number;
export interface PropCtx { leaf: number[]; trim: number }
const WOOD = 0xb98d55, DWOOD = 0x7a5a3c, METAL = 0x6a7480, STONE = 0xcfc6b4;

export function tree(g: GB, r: R, leaf: number[], h = 4) {
  g.cyl(0, 0, 0, 0.3, 0.2, h * 0.55, DWOOD, 7, { ao: 0.25 });
  const c0 = leaf[(r() * leaf.length) | 0], c1 = leaf[(r() * leaf.length) | 0];
  g.ball(0, h * 0.72, 0, 1.7, 1.35, 1.7, c0, 9, 6, 0.3); g.ball(0.9, h * 0.62, 0.3, 1.0, 0.85, 1.0, shade(c1, 0.94), 7, 5, 0.3); g.ball(-0.8, h * 0.66, -0.5, 1.1, 0.9, 1.1, shade(c0, 1.06), 7, 5, 0.3); g.ball(0.1, h * 1.0, -0.1, 1.0, 0.8, 1.0, shade(c1, 1.08), 7, 5, 0.25);
}
export function crown(g: GB, leaf: number[]) {
  g.ball(0, 1.0, 0, 3.4, 2.2, 3.4, leaf[0], 10, 6, 0.35); g.ball(2.2, 0.4, 1.0, 1.8, 1.3, 1.8, shade(leaf[1 % leaf.length], 0.95), 8, 5, 0.3); g.ball(-2.0, 0.6, -1.2, 2.0, 1.4, 2.0, shade(leaf[0], 1.07), 8, 5, 0.3); g.ball(0.2, 2.6, 0, 2.0, 1.4, 2.0, shade(leaf[1 % leaf.length], 1.08), 8, 5, 0.25);
}
function lamp(g: GB) {
  g.cyl(0, 0, 0, 0.16, 0.12, 0.35, 0x39424e, 8); g.cyl(0, 0.35, 0, 0.07, 0.055, 3.3, 0x39424e, 6); g.cube(0, 3.62, 0, 0.5, 0.06, 0.5, 0x39424e); g.cyl(0, 4.02, 0, 0.3, 0.05, 0.2, 0x39424e, 6);
}
function bench(g: GB) {
  for (const x of [-0.7, 0.7]) { g.cube(x, 0, 0.18, 0.08, 0.45, 0.08, METAL); g.cube(x, 0, -0.18, 0.08, 0.95, 0.08, METAL); }
  for (const z of [-0.12, 0.05, 0.22]) g.cube(0, 0.44, z, 1.8, 0.06, 0.14, WOOD); for (const y of [0.62, 0.8]) g.cube(0, y, -0.22, 1.8, 0.13, 0.05, WOOD);
}
function crate(g: GB, s = 1, h = 1) {
  g.cube(0, 0, 0, s, h, s, WOOD, { top: shade(WOOD, 1.1) }); const e = s / 2 + 0.012;
  for (const x of [-e + 0.06, e - 0.06]) for (const z of [-1, 1]) g.cube(x, 0, z * (e - 0.03), 0.1, h, 0.05, DWOOD);
  for (const z of [-e + 0.06, e - 0.06]) for (const x of [-1, 1]) g.cube(x * (e - 0.03), 0, z, 0.05, h, 0.1, DWOOD);
  g.cube(0, h, 0, s * 0.96, 0.02, 0.1, DWOOD); g.cube(0, h, 0, 0.1, 0.02, s * 0.96, DWOOD);
}
function car(g: GB, r: R) {
  const col = [0xe85d4a, 0x4aa3df, 0xf2b63c, 0x6cc070, 0xf4f1e8, 0x8a6fb3][(r() * 6) | 0];
  g.box(-0.9, 0.3, -2.05, 0.9, 0.85, 2.05, col, { ao: 0.2 }); g.box(-0.8, 0.85, -1.2, 0.8, 1.38, 0.9, shade(col, 1.05)); g.box(-0.82, 0.92, -1.1, 0.82, 1.28, 0.8, 0x2f3d50);
  g.box(-0.78, 0.92, -1.22, 0.78, 1.28, 0.92, 0x2f3d50); g.box(-0.8, 1.3, -1.2, 0.8, 1.4, 0.9, shade(col, 1.08));
  for (const x of [-0.9, 0.9]) for (const z of [-1.3, 1.3]) { g.cube(x, 0, z, 0.24, 0.62, 0.62, 0x22262c); g.cube(x * 1.02, 0.18, z, 0.22, 0.26, 0.26, 0xc9ced4); }
  g.cube(-0.6, 0.55, 2.06, 0.3, 0.16, 0.04, 0xfff3c0); g.cube(0.6, 0.55, 2.06, 0.3, 0.16, 0.04, 0xfff3c0); g.cube(-0.6, 0.55, -2.06, 0.3, 0.14, 0.04, 0xd8493c); g.cube(0.6, 0.55, -2.06, 0.3, 0.14, 0.04, 0xd8493c);
}
function stall(g: GB, r: R) {
  const col = [0xe85d4a, 0x4aa3df, 0xf2b63c, 0x6cc070][(r() * 4) | 0];
  g.box(-1.6, 0, -1.1, 1.6, 0.9, 1.1, WOOD, { top: shade(WOOD, 1.12) });
  for (const x of [-1.5, 1.5]) for (const z of [-1.0, 1.0]) g.cube(x, 0.9, z, 0.08, 1.5, 0.08, DWOOD);
  for (let i = 0; i < 8; i++) { const x0 = -1.7 + i * 0.425; g.box(x0, 2.4, -1.2, x0 + 0.425, 2.6, 1.2, i % 2 ? col : 0xfff6e6, { ao: 0 }); }
  const fr = [0xe8552f, 0xf2c84b, 0x7fbe57, 0xc8243a, 0xf28a3a];
  for (let i = 0; i < 5; i++) { g.cube(-1.2 + i * 0.6, 0.9, 0.5, 0.5, 0.14, 0.5, DWOOD); for (let k = 0; k < 4; k++) g.ball(-1.32 + i * 0.6 + (k % 2) * 0.22, 1.1, 0.4 + ((k / 2) | 0) * 0.2, 0.11, 0.11, 0.11, fr[i], 6, 4); }
}
function fountain(g: GB) {
  g.cyl(0, 0, 0, 2.5, 2.5, 0.7, STONE, 14, { cap: 0x6fb7d6 }); g.cyl(0, 0.7, 0, 2.5, 2.3, 0.0, STONE, 14); g.cyl(0, 0, 0, 0.5, 0.35, 1.5, STONE, 8); g.cyl(0, 1.5, 0, 1.0, 1.1, 0.18, STONE, 10, { cap: 0x6fb7d6 }); g.cyl(0, 1.68, 0, 0.14, 0.1, 0.5, STONE, 6); g.ball(0, 2.3, 0, 0.2, 0.2, 0.2, 0xbfe6f5, 6, 4);
}
function statue(g: GB) { g.cube(0, 0, 0, 1.4, 1.0, 1.4, STONE); g.cube(0, 1.0, 0, 1.1, 0.15, 1.1, shade(STONE, 0.9)); g.cyl(0, 1.15, 0, 0.3, 0.24, 1.2, 0x8fa39a, 8); g.ball(0, 2.75, 0, 0.3, 0.32, 0.3, 0x8fa39a, 8, 5); g.ball(0, 2.2, 0, 0.42, 0.3, 0.3, 0x8fa39a, 8, 5); }
function kiosk(g: GB) { g.box(-1.3, 0, -1.3, 1.3, 2.6, 1.3, 0x6fb0c8); g.box(-1.5, 2.6, -1.5, 1.5, 2.8, 1.5, 0xf4f1e8); g.box(-1.0, 1.0, 1.3, 1.0, 2.0, 1.34, 0x2f3d50); g.box(-1.2, 0.9, 1.3, 1.2, 1.0, 1.6, 0xf4f1e8); for (let i = 0; i < 6; i++) g.box(-1.5 + i * 0.5, 2.25, 1.3, -1.0 + i * 0.5, 2.6, 1.75, i % 2 ? 0xe85d4a : 0xfff6e6, { ao: 0 }); }
function boat(g: GB, r: R) {
  const col = [0xe85d4a, 0x4aa3df, 0xf4f1e8, 0x6cc070][(r() * 4) | 0];
  g.box(-0.8, 0.0, -1.5, 0.8, 0.7, 1.3, col, { top: 0x9a7a55 }); g.box(-0.55, 0.05, 1.3, 0.55, 0.7, 1.75, shade(col, 0.95), { top: 0x9a7a55 }); g.box(-0.3, 0.1, 1.75, 0.3, 0.7, 2.0, shade(col, 0.9), { top: 0x9a7a55 });
  g.box(-0.9, 0.62, -1.55, 0.9, 0.72, -1.4, 0xf4f1e8); g.cube(0, 0.5, -0.4, 1.5, 0.08, 0.3, WOOD); g.cube(0, 0.5, 0.6, 1.4, 0.08, 0.3, WOOD);
}
function container(g: GB, r: R) {
  const col = [0xd8493c, 0x3f7fb0, 0xe0a030, 0x4f9a6a, 0x8a5fa0][(r() * 5) | 0];
  g.box(-1.3, 0, -3.1, 1.3, 2.9, 3.1, col, { top: shade(col, 0.92) });
  for (let i = 0; i < 12; i++) { const z = -2.85 + i * 0.52; g.box(-1.34, 0.2, z, 1.34, 2.7, z + 0.16, shade(col, 0.9), { noBot: true, noTop: true }); }
  g.box(-1.1, 0.25, 3.1, -0.05, 2.65, 3.14, shade(col, 0.82)); g.box(0.05, 0.25, 3.1, 1.1, 2.65, 3.14, shade(col, 0.82)); g.cube(-0.15, 1.0, 3.16, 0.05, 0.9, 0.04, 0xd9dde2); g.cube(0.15, 1.0, 3.16, 0.05, 0.9, 0.04, 0xd9dde2);
}
function tram(g: GB) {
  const c = 0xe8552f, w = 0xfff3dc;
  g.box(-1.25, 0.45, -4.4, 1.25, 1.5, 4.4, c, { ao: 0.2 }); g.box(-1.25, 1.5, -4.4, 1.25, 2.6, 4.4, w); g.box(-1.3, 2.6, -4.45, 1.3, 2.85, 4.45, shade(c, 0.9)); g.box(-0.9, 2.85, -3.8, 0.9, 3.0, 3.8, 0xd9d2c4);
  for (let i = 0; i < 6; i++) { const z = -3.8 + i * 1.3; for (const s of [-1, 1]) g.box(s * 1.26 - 0.02, 1.6, z, s * 1.26 + 0.02, 2.45, z + 1.05, 0x2f3d50); }
  g.box(-1.0, 1.6, 4.4, 1.0, 2.45, 4.44, 0x2f3d50); g.box(-1.0, 1.6, -4.44, 1.0, 2.45, -4.4, 0x2f3d50); g.ball(0, 1.1, 4.42, 0.2, 0.2, 0.06, 0xfff3c0, 8, 4);
  for (const z of [-2.8, 2.8]) for (const s of [-1, 1]) g.cube(s * 1.1, 0.1, z, 0.25, 0.6, 0.9, 0x2b2f36);
  g.box(-1.2, 0.2, -4.2, 1.2, 0.45, 4.2, 0x3a3f48); g.cube(0, 3.0, 0, 0.08, 0.7, 0.08, 0x3a3f48); g.cube(0, 3.7, 0, 1.4, 0.05, 0.05, 0x3a3f48);
}
function playSlide(g: GB) { g.cube(0, 0, -1.2, 1.1, 1.6, 0.9, 0x4aa3df); for (let i = 0; i < 6; i++) g.box(-0.45, 1.5 - i * 0.26, -0.75 + i * 0.4, 0.45, 1.58 - i * 0.26, -0.3 + i * 0.4, 0xf2c84b, { ao: 0 }); g.cube(-0.5, 0, 1.4, 0.08, 0.3, 0.08, METAL); g.cube(0.5, 0, 1.4, 0.08, 0.3, 0.08, METAL); }
function swing(g: GB) { for (const x of [-1.4, 1.4]) { g.beam([x, 0, -0.6], [x, 2.3, 0], 0.05, 0xe85d4a); g.beam([x, 0, 0.6], [x, 2.3, 0], 0.05, 0xe85d4a); } g.cube(0, 2.26, 0, 3.0, 0.1, 0.1, 0xe85d4a); for (const x of [-0.5, 0.5]) { g.cube(x - 0.2, 0.55, 0, 0.02, 1.72, 0.02, METAL); g.cube(x + 0.2, 0.55, 0, 0.02, 1.72, 0.02, METAL); g.cube(x, 0.5, 0, 0.5, 0.05, 0.22, WOOD); } }
function telescope(g: GB) { g.cyl(0, 0, 0, 0.7, 0.5, 0.3, METAL, 10); g.cyl(0, 0.3, 0, 0.14, 0.12, 1.1, METAL, 6); g.beam([-0.6, 1.2, -0.5], [0.7, 2.3, 0.6], 0.22, 0xc9a24a); g.beam([0.7, 2.3, 0.6], [0.9, 2.47, 0.77], 0.27, 0x8a6a2a); g.beam([-0.6, 1.2, -0.5], [-0.8, 1.03, -0.67], 0.12, 0x39424e); }
function crane(g: GB) {
  const c = 0xe0a030; for (const x of [-1.3, 1.3]) for (const z of [-1.3, 1.3]) g.cube(x, 0, z, 0.3, 16, 0.3, c);
  for (let y = 2; y < 16; y += 2.8) { g.beam([-1.3, y, 1.3], [1.3, y + 2.8, 1.3], 0.07, shade(c, 0.9)); g.beam([-1.3, y, -1.3], [1.3, y + 2.8, -1.3], 0.07, shade(c, 0.9)); g.beam([1.3, y, -1.3], [1.3, y + 2.8, 1.3], 0.07, shade(c, 0.9)); g.beam([-1.3, y, -1.3], [-1.3, y + 2.8, 1.3], 0.07, shade(c, 0.9)); }
  g.box(-1.6, 16, -1.6, 1.6, 18, 1.6, 0xf4f1e8); g.box(-1.2, 16.5, 1.6, 1.2, 17.6, 1.64, 0x2f3d50); g.box(-0.4, 17.2, 1.6, 0.4, 18.0, 15, c); g.box(-0.4, 17.2, -6, 0.4, 18.0, -1.6, c); g.cube(0, 15.6, -5, 1.6, 1.6, 1.6, 0x6a7480); g.cube(0, 9.2, 13, 0.06, 8, 0.06, 0x2b2f36); g.cube(0, 8.8, 13, 0.5, 0.4, 0.5, 0x2b2f36);
}
function well(g: GB) { g.cyl(0, 0, 0, 0.9, 0.9, 1.0, STONE, 10, { cap: 0x2f4858 }); for (const x of [-0.8, 0.8]) g.cube(x, 1.0, 0, 0.12, 1.3, 0.12, DWOOD); g.box(-1.1, 2.3, -0.6, 1.1, 2.45, 0.6, 0xb8553e); g.cube(0, 1.9, 0, 1.6, 0.08, 0.08, DWOOD); }
function bellProp(g: GB, s = 1) { g.cyl(0, -0.9 * s, 0, 0.75 * s, 0.45 * s, 0.9 * s, 0xd0a035, 10); g.ball(0, 0, 0, 0.45 * s, 0.3 * s, 0.45 * s, 0xd0a035, 10, 5); g.ball(0, -0.95 * s, 0, 0.16 * s, 0.16 * s, 0.16 * s, 0x6a5020, 6, 4); g.cube(0, 0.25 * s, 0, 0.12 * s, 0.3 * s, 0.12 * s, 0x6a5a48); }
export function gear(g: GB, r = 1, col = 0xb08a3a, th = 0.25) {
  g.cyl(0, -th / 2, 0, r * 0.8, r * 0.8, th, col, 14); g.cyl(0, -th / 2 - 0.03, 0, r * 0.25, r * 0.25, th + 0.06, shade(col, 0.7), 8);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.cube(Math.cos(a) * r * 0.88, -th / 2, Math.sin(a) * r * 0.88, r * 0.24, th, r * 0.24, col); }
}

export function drawProp(g: GB, k: string, r: R, cx: PropCtx): boolean {
  switch (k) {
    case 'tree': tree(g, r, cx.leaf, 3.8 + r() * 0.8); break;
    case 'crown': crown(g, cx.leaf); break;
    case 'lamp': lamp(g); break;
    case 'bench': bench(g); break;
    case 'crate': crate(g); break;
    case 'crate2': crate(g, 1.2, 1.8); break;
    case 'dumpster': g.box(-1, 0.15, -0.6, 1, 1.15, 0.6, 0x4f8a6a); g.box(-1.05, 1.15, -0.65, 1.05, 1.3, 0.65, 0x3d6f55); for (const x of [-0.8, 0.8]) g.cube(x, 0, 0, 0.2, 0.2, 0.2, 0x22262c); break;
    case 'car': car(g, r); break;
    case 'stall': stall(g, r); break;
    case 'bin': g.cyl(0, 0, 0, 0.26, 0.3, 0.85, 0x4f8a6a, 8, { cap: 0x2b2f36 }); g.cyl(0, 0.85, 0, 0.32, 0.32, 0.05, 0x3d6f55, 8); break;
    case 'hydrant': g.cyl(0, 0, 0, 0.16, 0.14, 0.6, 0xd8493c, 8); g.ball(0, 0.62, 0, 0.17, 0.14, 0.17, 0xd8493c, 8, 4); g.cube(0, 0.3, 0, 0.5, 0.12, 0.12, 0xd8493c); break;
    case 'fountain': fountain(g); break;
    case 'statue': statue(g); break;
    case 'kiosk': kiosk(g); break;
    case 'barrel': g.cyl(0, 0, 0, 0.36, 0.42, 0.5, WOOD, 10, { noCap: true }); g.cyl(0, 0.5, 0, 0.42, 0.36, 0.5, WOOD, 10, { cap: shade(WOOD, 0.8) }); g.cyl(0, 0.2, 0, 0.41, 0.42, 0.06, METAL, 10, { noCap: true }); g.cyl(0, 0.74, 0, 0.42, 0.41, 0.06, METAL, 10, { noCap: true }); break;
    case 'table': g.cube(0, 0.72, 0, 1.4, 0.08, 1.4, WOOD, { top: 0xf2e6cf }); for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) g.cube(x, 0, z, 0.08, 0.72, 0.08, DWOOD); break;
    case 'slide': playSlide(g); break;
    case 'sandbox': g.box(-1.7, 0, -1.7, 1.7, 0.3, 1.7, WOOD, { top: 0xead9a8 }); g.ball(0.5, 0.3, 0.3, 0.5, 0.25, 0.5, 0xe2cf98, 8, 4); break;
    case 'swing': swing(g); break;
    case 'carousel': g.cyl(0, 0, 0, 1.2, 1.2, 0.4, 0xe85d4a, 12, { cap: 0xf2c84b }); g.cyl(0, 0.4, 0, 0.08, 0.08, 0.8, METAL, 6); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; g.cube(Math.cos(a) * 0.9, 0.4, Math.sin(a) * 0.9, 0.06, 0.6, 0.06, 0x4aa3df); } break;
    case 'boat': boat(g, r); break;
    case 'container': container(g, r); break;
    case 'pile': g.cyl(0, -2, 0, 0.25, 0.22, 3.6, DWOOD, 7, { cap: shade(DWOOD, 1.2) }); break;
    case 'tram': tram(g); break;
    case 'tramstop': g.box(-2, 0, -1, 2, 0.25, 1, STONE); g.cube(-1.7, 0.25, -0.8, 0.1, 2.3, 0.1, METAL); g.cube(1.7, 0.25, -0.8, 0.1, 2.3, 0.1, METAL); g.box(-1.9, 2.5, -1.0, 1.9, 2.62, 0.4, 0xe8552f); g.box(-1.7, 0.7, -0.84, 1.7, 2.3, -0.8, 0xbfe0ea); break;
    case 'bush': g.ball(0, 0.45, 0, 0.8, 0.55, 0.8, cx.leaf[0], 8, 5, 0.3); g.ball(0.5, 0.35, 0.3, 0.5, 0.4, 0.5, shade(cx.leaf[1 % cx.leaf.length], 1.05), 7, 4, 0.3); break;
    case 'flowers': { const fc = [0xf28ab2, 0xf2c84b, 0xffffff, 0xe85d4a, 0x9b7fd1]; g.ball(0, 0.12, 0, 0.7, 0.2, 0.7, shade(cx.leaf[0], 0.9), 8, 4, 0.2); for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 0.55; g.ball(Math.cos(a) * d, 0.3 + r() * 0.12, Math.sin(a) * d, 0.09, 0.07, 0.09, fc[(r() * 5) | 0], 5, 3, 0); } break; }
    case 'pole': g.cyl(0, 0, 0, 0.12, 0.09, 3.4, DWOOD, 6); g.cube(0, 3.0, 0, 1.0, 0.08, 0.08, DWOOD); break;
    case 'feeder': g.cyl(0, 0, 0, 0.06, 0.05, 1.3, DWOOD, 6); g.cube(0, 1.3, 0, 0.5, 0.05, 0.5, WOOD); g.box(-0.3, 1.55, -0.3, 0.3, 1.62, 0.3, 0xb8553e); for (const x of [-0.22, 0.22]) g.cube(x, 1.35, 0, 0.03, 0.2, 0.03, DWOOD); break;
    case 'sign': g.cyl(0, 0, 0, 0.05, 0.05, 2.2, METAL, 6); g.cube(0, 2.0, 0, 0.7, 0.5, 0.06, 0x4aa3df); break;
    case 'bollard': g.cyl(0, 0, 0, 0.16, 0.13, 0.7, STONE, 8); g.ball(0, 0.72, 0, 0.16, 0.1, 0.16, STONE, 8, 4); break;
    case 'sofa': g.box(-1.1, 0, -0.45, 1.1, 0.42, 0.45, 0x7aa6c2); g.box(-1.1, 0.42, -0.45, 1.1, 0.85, -0.2, 0x6a96b2); for (const x of [-1, 1]) g.box(x * 1.1 - 0.12, 0.42, -0.45, x * 1.1 + 0.12, 0.62, 0.45, 0x6a96b2); g.box(-0.5, 0.42, -0.1, -0.05, 0.6, 0.3, 0xf2c84b); break;
    case 'bed': g.box(-0.8, 0, -1.1, 0.8, 0.35, 1.1, WOOD); g.box(-0.75, 0.35, -1.05, 0.75, 0.55, 1.05, 0xf4f1e8); g.box(-0.75, 0.55, -0.4, 0.75, 0.62, 1.05, 0xf28ab2); g.box(-0.5, 0.55, -1.0, 0.5, 0.68, -0.55, 0xfff6e6); g.box(-0.8, 0, -1.2, 0.8, 0.95, -1.1, DWOOD); break;
    case 'shelf': { g.box(-0.8, 0, -0.25, 0.8, 2.0, 0.25, WOOD); const bc = [0xe85d4a, 0x4aa3df, 0xf2c84b, 0x6cc070, 0x9b7fd1]; for (let y = 0; y < 4; y++) { g.box(-0.72, 0.12 + y * 0.48, 0.2, 0.72, 0.5 + y * 0.48, 0.26, DWOOD); for (let i = 0; i < 8; i++) if (r() > 0.25) g.box(-0.68 + i * 0.17, 0.14 + y * 0.48, 0.2, -0.54 + i * 0.17, 0.36 + y * 0.48 + r() * 0.1, 0.29, bc[(r() * 5) | 0]); } break; }
    case 'oven': g.box(-1.2, 0, -0.8, 1.2, 2.2, 0.8, 0xc9a58a); g.box(-0.7, 0.5, 0.8, 0.7, 1.3, 0.84, 0x2b2622); g.box(-0.55, 0.55, 0.82, 0.55, 1.1, 0.86, 0xf28a3a); g.cube(0.7, 2.2, -0.3, 0.6, 2.6, 0.6, 0xb8957a); break;
    case 'counter': g.box(-1.5, 0, -0.4, 1.5, 1.0, 0.4, WOOD, { top: 0xf2e6cf }); for (let i = 0; i < 4; i++) g.ball(-1.0 + i * 0.65, 1.1, 0, 0.2, 0.12, 0.16, 0xd9a05a, 7, 4); break;
    case 'rug': g.cyl(0, 0.01, 0, 1.6, 1.6, 0.02, 0xd8493c, 14, { cap: 0xe9785f }); g.cyl(0, 0.02, 0, 1.0, 1.0, 0.02, 0xf2c84b, 12, { cap: 0xf6dc8a }); break;
    case 'plant': g.cyl(0, 0, 0, 0.2, 0.26, 0.4, 0xc7785a, 8); g.ball(0, 0.75, 0, 0.36, 0.42, 0.36, cx.leaf[0], 7, 5, 0.3); g.ball(0.18, 0.95, 0.1, 0.2, 0.24, 0.2, shade(cx.leaf[0], 1.12), 6, 4, 0.2); break;
    case 'telescope': telescope(g); break;
    case 'bell': bellProp(g, 1.3); break;
    case 'crane': crane(g); break;
    case 'rock': g.ball(0, 0.35, 0, 0.85, 0.6, 0.75, 0x9a968e, 7, 5, 0.3); g.ball(0.5, 0.2, 0.3, 0.45, 0.35, 0.4, 0x8a867e, 6, 4, 0.3); break;
    case 'gear': gear(g, 1.4); break;
    case 'well': well(g); break;
    default: return false;
  }
  return true;
}
