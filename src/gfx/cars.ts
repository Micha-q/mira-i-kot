// Машины, собранные кодом: гладкий кузов по сечениям, стеклянная кабина, колёса с дисками, фары.
// Перёд машины смотрит вдоль +z, середина стоит в начале координат.
import { CARS } from '../world/dress';
import { GB, shade } from './gb';

interface Sty {
  /** Просвет под кузовом, высота пояса (низ окон), капота и багажника. */
  gc: number; belt: number; hood: number; tail: number;
  /** Кабина вдоль длины, 0 — корма, 1 — нос: низ заднего стекла, начало крыши, конец крыши, низ лобового. */
  cab: [number, number, number, number];
  /** Квадратность кузова: 3 — округлый, 6 — коробочка. */
  sq: number; wr: number; ax: [number, number];
  bed?: boolean; sign?: boolean; panel?: boolean; rack?: boolean;
}
const STY: Record<string, Sty> = {
  kei: { gc: 0.2, belt: 0.92, hood: 0.86, tail: 0.92, cab: [0.015, 0.05, 0.76, 0.9], sq: 5.5, wr: 0.28, ax: [0.19, 0.8] },
  hatch: { gc: 0.2, belt: 0.86, hood: 0.74, tail: 0.86, cab: [0.02, 0.13, 0.6, 0.76], sq: 4.2, wr: 0.30, ax: [0.19, 0.79] },
  sedan: { gc: 0.2, belt: 0.84, hood: 0.72, tail: 0.78, cab: [0.13, 0.27, 0.58, 0.73], sq: 4.2, wr: 0.31, ax: [0.2, 0.79] },
  truck: { gc: 0.24, belt: 0.9, hood: 0.88, tail: 0.78, cab: [0.6, 0.63, 0.8, 0.93], sq: 6, wr: 0.28, ax: [0.2, 0.8], bed: true },
  van: { gc: 0.24, belt: 1.02, hood: 0.92, tail: 1.02, cab: [0.012, 0.035, 0.78, 0.9], sq: 6, wr: 0.3, ax: [0.2, 0.8], panel: true },
  taxi: { gc: 0.2, belt: 0.84, hood: 0.72, tail: 0.78, cab: [0.13, 0.27, 0.58, 0.73], sq: 4.2, wr: 0.31, ax: [0.2, 0.79], sign: true },
  retro: { gc: 0.2, belt: 0.82, hood: 0.7, tail: 0.66, cab: [0.1, 0.34, 0.56, 0.72], sq: 3, wr: 0.30, ax: [0.2, 0.8] },
  wagon: { gc: 0.2, belt: 0.86, hood: 0.74, tail: 0.86, cab: [0.015, 0.07, 0.6, 0.75], sq: 4.6, wr: 0.31, ax: [0.2, 0.8], rack: true },
};
const GLASS = 0x33475c, TYRE = 0x23262c, HUB = 0xd3d8de, DARK = 0x3a404a, TAXI = 0xf2c14a;
const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));

function wheel(g: GB, x: number, y: number, z: number, R: number, out: number) {
  const W = 0.2, a = x - out * W, b = x; const rg = (px: number, r: number, col: number) => ({ c: [px, y, z], r: [0, 0, r], u: [0, r, 0], col });
  g.loft([rg(a, R * 0.8, TYRE), rg(a + out * 0.03, R, TYRE), rg(b - out * 0.035, R, TYRE), rg(b - out * 0.005, R * 0.86, TYRE), rg(b, R * 0.66, TYRE), rg(b + out * 0.001, R * 0.64, HUB), rg(b + out * 0.012, R * 0.52, HUB), rg(b + out * 0.02, R * 0.2, shade(HUB, 0.82))], TYRE, { seg: 12, ao: 0.1, capB: true });
}

export function drawCar(g: GB, lit: GB, kind: string, tint: number) {
  const s = STY[kind] ?? STY.hatch; const dim = CARS.find((c) => c[0] === kind) ?? CARS[1]; const col = s.sign ? TAXI : tint; const hw = dim[1] / 2 - 0.02, L = dim[3], H = dim[2]; const Z = (t: number) => (t - 0.5) * L;
  const [c0, c1, c2, c3] = s.cab;
  // --- кузов ---
  const top = (t: number) => (t < c0 ? lerp(s.tail, s.belt, t / Math.max(0.02, c0)) : t > c3 ? lerp(s.belt, s.hood, (t - c3) / Math.max(0.02, 1 - c3) * 1.15) : s.belt);
  const ts = [0, 0.01, 0.035, 0.09, 0.2, 0.35, 0.5, 0.65, 0.8, 0.91, 0.965, 0.99, 1]; const wf = [0.6, 0.86, 0.96, 1, 1, 1, 1, 1, 1, 1, 0.96, 0.86, 0.6]; const cut = [0.2, 0.07, 0.02, 0, 0, 0, 0, 0, 0, 0, 0.02, 0.07, 0.2];
  if (s.bed) { ts.splice(7, 0, c0 - 0.03, c0 - 0.005); wf.splice(7, 0, 1, 1); cut.splice(7, 0, 0, 0); }
  g.loft(ts.map((t, i) => { let yt = top(t) - cut[i], yb = s.gc + cut[i] * 0.7; if (s.bed && t < c0 - 0.004) yt = Math.min(yt, s.tail - cut[i]); return { c: [0, (yt + yb) / 2, Z(t)], r: [hw * wf[i], 0, 0], u: [0, (yt - yb) / 2, 0], n: s.sq, tp: 0.95 }; }), col, { seg: 16, ao: 0.3, capA: true, capB: true });
  // --- кабина: стекло, крыша, стойки ---
  const cw = hw * 0.95, tp = s.sq > 5 ? 0.9 : 0.8, yb = s.belt - 0.06, rt = H - 0.05; const body = shade(col, 0.98);
  const cs = (t: number, yt: number, k = 1, c = GLASS) => ({ c: [0, (yt + yb) / 2, Z(t)], r: [cw * k, 0, 0], u: [0, (yt - yb) / 2, 0], n: 7, tp: lerp(1, tp, (yt - s.belt) / (rt - s.belt)), col: c });
  const cabin = [cs(c0, s.belt + 0.02, 0.97), cs(c1, rt, 1)];
  if (s.panel) { const m = c1 + (c2 - c1) * 0.62; cabin[0].col = body; cabin[1].col = body; cabin.push(cs(m - 0.002, rt, 1, body), cs(m, rt)); }
  cabin.push(cs(c2, rt), cs(c3, s.belt + 0.02, 0.97));
  g.loft(cabin, GLASS, { seg: 16, ao: 0.12, capA: true, capB: true });
  const rw = cw * tp + 0.025; const rs = (t: number, k: number, dy: number) => ({ c: [0, H - 0.045 - dy, Z(t)], r: [rw * k, 0, 0], u: [0, 0.045 - dy, 0], n: 5 });
  g.loft([rs(c1 - 0.022, 0.9, 0.02), rs(c1 - 0.008, 1, 0), rs(c2 + 0.008, 1, 0), rs(c2 + 0.022, 0.9, 0.02)], shade(col, 1.04), { seg: 12, ao: 0.1, capA: true, capB: true });
  const xb = cw + 0.012, xt = cw * tp + 0.012, pt = 0.035;
  for (const sx of [-1, 1]) {
    g.beam([sx * xb * 0.985, s.belt, Z(c3) - 0.02], [sx * xt, rt, Z(c2)], pt, body); g.beam([sx * xb * 0.985, s.belt, Z(c0) + 0.02], [sx * xt, rt, Z(c1)], pt, body);
    if (!s.bed) { const zm = Z(c1 + (c2 - c1) * (s.panel ? 0.62 : 0.52)); g.beam([sx * xb, s.belt, zm], [sx * xt, rt, zm], pt, body); }
    // зеркало и ручка
    g.rbox(sx * (xb + 0.13) - 0.07, s.belt + 0.02, Z(c3) - 0.3, sx * (xb + 0.13) + 0.07, s.belt + 0.14, Z(c3) - 0.2, 0.03, body);
    g.box(sx * hw - 0.012 + sx * 0.004, s.belt - 0.13, Z(c2) - 0.52, sx * hw + 0.012 + sx * 0.004, s.belt - 0.09, Z(c2) - 0.36, shade(col, 0.72), { ao: 0 });
  }
  if (s.panel) for (const sx of [-1, 1]) g.box(sx * hw - 0.01 + sx * 0.006, s.gc + 0.2, Z(c1) + 0.25, sx * hw + 0.01 + sx * 0.006, s.belt - 0.1, Z(c1) + 0.28, shade(col, 0.75), { ao: 0 });
  // --- кузов грузовичка: борта и тёмное дно ---
  if (s.bed) { const y = s.tail, z0 = Z(0) + 0.07, z1 = Z(c0) - 0.1; g.flat(-hw + 0.07, z0, hw - 0.07, z1, y - 0.14, shade(DARK, 1.1)); for (const [x0, a0, x1, a1] of [[-hw + 0.02, z0 - 0.05, -hw + 0.07, z1], [hw - 0.07, z0 - 0.05, hw - 0.02, z1], [-hw + 0.02, z0 - 0.05, hw - 0.02, z0], [-hw + 0.02, z1, hw - 0.02, z1 + 0.05]]) g.box(x0, y - 0.16, a0, x1, y + 0.16, a1, shade(col, 0.97), { ao: 0.1 }); }
  if (s.rack) for (const sx of [-1, 1]) { g.beam([sx * rw * 0.82, H + 0.05, Z(c1) + 0.25], [sx * rw * 0.82, H + 0.05, Z(c2) - 0.25], 0.022, DARK); for (const z of [Z(c1) + 0.35, Z(c2) - 0.35]) g.beam([sx * rw * 0.82, H - 0.01, z], [sx * rw * 0.82, H + 0.05, z], 0.02, DARK); }
  if (s.sign) { g.rbox(-0.2, H - 0.01, Z((c1 + c2) / 2) - 0.08, 0.2, H + 0.13, Z((c1 + c2) / 2) + 0.08, 0.035, 0x2b2f36); lit.box(-0.17, H + 0.015, Z((c1 + c2) / 2) - 0.09, 0.17, H + 0.105, Z((c1 + c2) / 2) + 0.09, 0xfff3c0, { ao: 0 }); for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) g.box(sx * hw - 0.008 + sx * 0.008, s.belt - 0.24 + (i % 2) * 0.07, Z(0.3) + i * 0.16, sx * hw + 0.008 + sx * 0.008, s.belt - 0.17 + (i % 2) * 0.07, Z(0.3) + i * 0.16 + 0.16, 0x2b2f36, { ao: 0 }); }
  // --- бамперы, решётка, номера, фары ---
  const zf = Z(1), zr = Z(0);
  g.rbox(-hw * 0.9, s.gc - 0.02, zf - 0.2, hw * 0.9, s.gc + 0.2, zf + 0.035, 0.07, DARK); g.rbox(-hw * 0.9, s.gc - 0.02, zr - 0.035, hw * 0.9, s.gc + 0.2, zr + 0.2, 0.07, DARK);
  g.box(-hw * 0.34, s.hood - 0.27, zf - 0.03, hw * 0.34, s.hood - 0.17, zf + 0.012, 0x2b2f36, { ao: 0 });
  g.box(-0.2, s.gc + 0.045, zf + 0.03, 0.2, s.gc + 0.155, zf + 0.045, 0xf4f1e8, { ao: 0 }); g.box(-0.2, s.gc + 0.25, zr - 0.012, 0.2, s.gc + 0.36, zr + 0.01, 0xf4f1e8, { ao: 0 });
  for (const sx of [-1, 1]) {
    if (s.sq <= 3.5) lit.ball(sx * hw * 0.62, s.hood - 0.2, zf - 0.03, 0.12, 0.12, 0.06, 0xfff6d6, 10, 6, 0);
    else lit.ball(sx * hw * 0.64, s.hood - 0.2, zf - 0.03, 0.17, 0.085, 0.055, 0xfff6d6, 10, 6, 0);
    g.ball(sx * hw * 0.7, Math.min(s.tail, s.belt) - 0.2, zr + 0.03, 0.13, s.sq > 5 ? 0.17 : 0.095, 0.05, 0xd8433a, 8, 5, 0);
    g.ball(sx * hw * 0.82, s.gc + 0.14, zf + 0.02, 0.06, 0.04, 0.03, 0xf29a3a, 6, 4, 0);
    // колёса
    for (const t of s.ax) wheel(g, sx * (hw + 0.015), s.wr, Z(t), s.wr, sx);
  }
  // тень под днищем, чтобы машина не «парила»
  g.flat(-hw * 0.86, zr + 0.25, hw * 0.86, zf - 0.25, 0.016, 0x4a5060);
}
