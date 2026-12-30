// Земля районов: асфальт с разметкой, тротуары с бордюром, дворы, газоны, площади, вода.
import { CELL, N, type District } from '../world/defs';
import { EDGE_LINE, KERB } from '../world/dress';
import { rng } from '../world/layout';
import { GB, mix, shade } from './gb';

const WALK = 0xbab9b6, CURB = 0xe6e6ea, LINE = 0xf4f1e8;
export function drawGround(g: GB, d: District, cellAt: (x: number, z: number) => string, fills: Set<number>): GB {
  const { ox, oz, pal } = d.def; const water = new GB(); const r = rng(d.def.seed * 7919 + 13);
  const cell = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? d.cells[rr][c] : cellAt(ox + c * CELL + 5, oz + rr * CELL + 5));
  const wet = (ch: string) => ch === '~' || ch === ' '; const road = (c: number, rr: number) => cell(c, rr) === '=';
  const yard = d.yard ?? []; const yk = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? yard[rr * N + c] ?? 0 : 0); const isG = (c: number, rr: number) => { const o = cell(c, rr); return o === ',' || (o === '.' && yk(c, rr) === 2) || wet(o); };
  const asphalt = mix(pal.road, 0x73788a, 0.69), grass = mix(pal.grass, 0x86c260, 0.5);
  const pav = (x0: number, z0: number, x1: number, z1: number, y: number, col: number, step = 1) => { const nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z1 - z0) / step)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) g.flat(x0 + ((x1 - x0) * i) / nx + 0.015, z0 + ((z1 - z0) * j) / nz + 0.015, x0 + ((x1 - x0) * (i + 1)) / nx - 0.015, z0 + ((z1 - z0) * (j + 1)) / nz - 0.015, y, shade(col, 0.965 + (((i * 7 + j * 13 + ((x0 + z0) | 0)) % 5) * 0.016))); g.flat(x0, z0, x1, z1, y - 0.006, shade(col, 0.8)); };
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    const ch = d.cells[rr][c]; const x = ox + c * CELL, z = oz + rr * CELL; const j = 0.98 + r() * 0.04; const cr = rng(d.def.seed * 311 + rr * 20 + c);
    if (ch === '~') { g.flat(x, z, x + CELL, z + CELL, -1.7, 0x3f6f7a); water.flat(x, z, x + CELL, z + CELL, -0.45, 0x4fa6c8); continue; }
    const U = cell(c, rr - 1), D = cell(c, rr + 1), L = cell(c - 1, rr), R = cell(c + 1, rr);
    // набережная
    for (const [o, a, b] of [[L, [x, z + CELL], [x, z]], [R, [x + CELL, z], [x + CELL, z + CELL]], [U, [x, z], [x + CELL, z]], [D, [x + CELL, z + CELL], [x, z + CELL]]] as [string, number[], number[]][]) if (wet(o)) g.quad([b[0], -1.7, b[1]], [a[0], -1.7, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], 0xb9b2a4, 0.5, 0.5, 1, 1);
    if (ch === '=') {
      g.flat(x, z, x + CELL, z + CELL, 0, shade(asphalt, j));
      const sU = U !== '=' && !wet(U), sD = D !== '=' && !wet(D), sL = L !== '=' && !wet(L), sR = R !== '=' && !wet(R); const SW = KERB, Y = 0.022;
      if (sU) { pav(x, z, x + CELL, z + SW, Y, WALK, 1.6); g.box(x, 0, z + SW, x + CELL, 0.06, z + SW + 0.2, CURB, { ao: 0.2, noBot: true }); }
      if (sD) { pav(x, z + CELL - SW, x + CELL, z + CELL, Y, WALK, 1.6); g.box(x, 0, z + CELL - SW - 0.2, x + CELL, 0.06, z + CELL - SW, CURB, { ao: 0.2, noBot: true }); }
      const za = z + (sU ? SW + 0.2 : 0), zb = z + CELL - (sD ? SW + 0.2 : 0);
      if (sL) { pav(x, z + (sU ? SW : 0), x + SW, z + CELL - (sD ? SW : 0), Y, WALK, 1.6); g.box(x + SW, 0, za, x + SW + 0.2, 0.06, zb, CURB, { ao: 0.2, noBot: true }); }
      if (sR) { pav(x + CELL - SW, z + (sU ? SW : 0), x + CELL, z + CELL - (sD ? SW : 0), Y, WALK, 1.6); g.box(x + CELL - SW - 0.2, 0, za, x + CELL - SW, 0.06, zb, CURB, { ao: 0.2, noBot: true }); }
      for (const [dc, dr] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { if (!road(c + dc, rr) || !road(c, rr + dr) || road(c + dc, rr + dr) || wet(cell(c + dc, rr + dr))) continue; const x0 = dc < 0 ? x : x + CELL - SW, z0 = dr < 0 ? z : z + CELL - SW; pav(x0, z0, x0 + SW, z0 + SW, Y, WALK); g.box(x0 - (dc > 0 ? 0.2 : 0), 0, z0 - (dr > 0 ? 0.2 : 0), x0 + SW + (dc < 0 ? 0.2 : 0), 0.06, z0 + SW + (dr < 0 ? 0.2 : 0), CURB, { ao: 0.2, noBot: true, noTop: false }); pav(x0, z0, x0 + SW, z0 + SW, 0.062, WALK); }
      // разметка на прямых участках
      const rL = L === '=', rR = R === '=', rU = U === '=', rD = D === '='; let nx = 0, nz = 0; if (rL && rR && rU !== rD) nz = rU ? 1 : -1; else if (rU && rD && rL !== rR) nx = rL ? 1 : -1;
      if (nx || nz) {
        const M = 0.024; const cx = x + 5, cz = z + 5; const tx = Math.abs(nz), tz = Math.abs(nx);
        // прямоугольник: s — вдоль улицы от центра клетки, e — расстояние от внешнего края
        const m = (s0: number, s1: number, e0: number, e1: number, col = LINE) => { const ax = cx + nx * (5 - e0) + tx * s0, az = cz + nz * (5 - e0) + tz * s0, bx = cx + nx * (5 - e1) + tx * s1, bz = cz + nz * (5 - e1) + tz * s1; g.flat(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), M, col); };
        const straight = (cc: number, r2: number) => { if (!road(cc, r2)) return false; const a = road(cc - 1, r2), b = road(cc + 1, r2), u = road(cc, r2 - 1), dd = road(cc, r2 + 1); return (a && b && u !== dd) || (u && dd && a !== b); };
        const endA = !straight(c - tx, rr - tz), endB = !straight(c + tx, rr + tz);
        // белая линия у стены и переход у перекрёстка
        m(endA ? -1.2 : -5, endB ? 1.2 : 5, EDGE_LINE, EDGE_LINE + 0.12);
        for (const [end, sgn] of [[endA, -1], [endB, 1]] as [boolean, number][]) if (end) { for (let e = KERB + 0.45; e < 9.9; e += 0.95) m(Math.min(sgn * 1.6, sgn * 4.4), Math.max(sgn * 1.6, sgn * 4.4), e, Math.min(10, e + 0.5)); if (nx + nz > 0) m(Math.min(sgn * 0.8, sgn * 1.1), Math.max(sgn * 0.8, sgn * 1.1), EDGE_LINE + 0.12, 10); }
        if (cr() < 0.16) { const s = (cr() - 0.5) * 6, e = 9.2; const px = cx + nx * (5 - e) + tx * s, pz = cz + nz * (5 - e) + tz * s; g.disc(px, M, pz, 0.38, 0x596070, 12); g.disc(px, M + 0.004, pz, 0.3, 0x6c7384, 10); }
        if (cr() < 0.3) { const s = (cr() - 0.5) * 7, e = 8 + cr() * 1.6; const px = cx + nx * (5 - e) + tx * s, pz = cz + nz * (5 - e) + tz * s; g.flat(px - 0.8 - cr(), pz - 0.5 - cr() * 0.6, px + 0.8 + cr(), pz + 0.5 + cr() * 0.6, 0.012, shade(asphalt, 0.93)); }
      }
      continue;
    }
    if (ch === ',' || (ch === '.' && yk(c, rr) === 2)) {
      g.flat(x, z, x + CELL, z + CELL, 0, shade(grass, j));
      for (let i = 0; i < 3; i++) g.disc(x + 1.5 + cr() * 7, 0.008 + i * 0.003, z + 1.5 + cr() * 7, 1 + cr() * 1.6, shade(grass, i % 2 ? 1.07 : 0.94), 9, 0.8 + cr() * 1.4);
      for (let i = 0; i < 6; i++) { const px = x + 0.2 + cr() * 9.6, pz = z + 0.2 + cr() * 9.6, h = 0.04 + cr() * 0.09; const c2 = shade(grass, 0.82 + cr() * 0.3); g.blade(px, pz, h, 0.05, cr() * 3.1, 0.6, c2); g.blade(px + 0.05, pz + 0.03, h * 0.8, 0.045, cr() * 3.1, -0.7, c2); }
      for (const [o, x0, z0, x1, z1] of [[isG(c, rr - 1), x, z, x + CELL, z + 0.2], [isG(c, rr + 1), x, z + CELL - 0.2, x + CELL, z + CELL], [isG(c - 1, rr), x, z, x + 0.2, z + CELL], [isG(c + 1, rr), x + CELL - 0.2, z, x + CELL, z + CELL]] as [boolean, number, number, number, number][]) if (!o) g.box(x0, 0, z0, x1, 0.07, z1, 0xe2ddd0, { ao: 0.15, noBot: true });
      continue;
    }
    if (ch === '_') { g.flat(x, z, x + CELL, z + CELL, 0, shade(0xe6d3a2, j)); for (let i = 0; i < 5; i++) g.disc(x + 1 + cr() * 8, 0.008, z + 1 + cr() * 8, 0.6 + cr(), shade(0xe6d3a2, i % 2 ? 1.05 : 0.95), 8, 0.3 + cr() * 0.5); continue; }
    if (ch === '#') { for (let a = 0; a < 10; a++) g.flat(x + a, z, x + a + 0.96, z + CELL, 0, shade(0xa98660, a % 2 ? 0.92 : 1.02)); g.flat(x, z, x + CELL, z + CELL, -0.02, shade(0xa98660, 0.6)); continue; }
    if (ch === ':') { const q = CELL / 5; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) g.flat(x + a * q + 0.02, z + b * q + 0.02, x + a * q + q - 0.02, z + b * q + q - 0.02, 0, shade(pal.plaza, ((a + b) % 2 ? 1.0 : 0.955) * j)); g.flat(x, z, x + CELL, z + CELL, -0.006, shade(pal.plaza, 0.78)); continue; }
    // дворы и участки
    if (ch === '.' && yk(c, rr) === 3) { const pc = shade(asphalt, 1.08 * j); g.flat(x, z, x + CELL, z + CELL, 0, pc); for (let i = 0; i <= 4; i++) g.flat(Math.max(x, x + i * 2.5 - 0.05), z + 2.2, Math.min(x + CELL, x + i * 2.5 + 0.05), z + 7.8, 0.012, LINE); for (let i = 0; i < 3; i++) g.flat(x + 0.4 + cr() * 7, z + 0.5 + cr() * 8, x + 1.6 + cr() * 8, z + 1.4 + cr() * 8.4, 0.008, shade(pc, 0.94)); continue; }
    const lk = cr(); const lot = fills.has(rr * N + c) ? (lk < 0.2 ? 0 : lk < 0.34 ? 1 : 3) : 3; const isB = ch !== '.';
    if (lot === 0 && !isB) { const gc = mix(grass, 0x9ab86a, 0.4); g.flat(x, z, x + CELL, z + CELL, 0, shade(gc, j)); for (let i = 0; i < 14; i++) { const px = x + 0.3 + cr() * 9.4, pz = z + 0.3 + cr() * 9.4; g.blade(px, pz, 0.14 + cr() * 0.2, 0.05, cr() * 3.1, 0.6, shade(gc, 0.84 + cr() * 0.3)); } for (let i = 0; i < 4; i++) g.disc(x + 1 + cr() * 8, 0.008, z + 1 + cr() * 8, 0.45, 0xd6cfc0, 8, 0.38); }
    else if (lot === 1 && !isB) { const gc = 0xdcd3c0; g.flat(x, z, x + CELL, z + CELL, 0, shade(gc, j)); for (let i = 0; i < 10; i++) g.disc(x + 0.6 + cr() * 8.8, 0.008, z + 0.6 + cr() * 8.8, 0.25 + cr() * 0.5, shade(gc, i % 2 ? 0.93 : 1.05), 7, 0.2 + cr() * 0.4); }
    else {
      // проулки между домами — тот же асфальт, что и на улице, только чуть светлее и в заплатках
      const base = isB ? mix(pal.ground, 0xa3a8b8, 0.62) : mix(asphalt, 0xa3a8b8, 0.3); g.flat(x, z, x + CELL, z + CELL, 0, shade(base, j * (isB ? 0.97 : 1)));
      const jc = shade(base, 0.86); if (isB) for (let i = 0; i < 4; i++) { g.flat(x + i * 2.5 - 0.02, z, x + i * 2.5 + 0.02, z + CELL, 0.01, jc); g.flat(x, z + i * 2.5 - 0.02, x + CELL, z + i * 2.5 + 0.02, 0.01, jc); }
      else for (let i = 0; i < 3; i++) { const px = x + 0.3 + cr() * 7, pz = z + 0.3 + cr() * 7; g.flat(px, pz, Math.min(x + CELL, px + 1 + cr() * 2.4), Math.min(z + CELL, pz + 0.7 + cr() * 1.8), 0.008, shade(base, i % 2 ? 0.93 : 1.05)); }
      if (!isB) { const k = cr(); const px = x + 2 + cr() * 6, pz = z + 2 + cr() * 6;
        if (k < 0.12) { g.disc(px, 0.014, pz, 0.36, 0x7a8088, 12); g.disc(px, 0.018, pz, 0.28, 0x8d939c, 10); }
        else if (k < 0.2) { g.flat(px - 0.3, pz - 0.2, px + 0.3, pz + 0.2, 0.014, 0x6a7078); for (let i = 0; i < 4; i++) g.flat(px - 0.25 + i * 0.14, pz - 0.16, px - 0.19 + i * 0.14, pz + 0.16, 0.018, 0x3a3f48); }
        else if (k < 0.3) { const cs = [0xf7b0c8, 0xb0d8f7, 0xf7e7a0, 0xbfe8b0]; for (let i = 0; i < 6; i++) { const a = i === 2 || i === 4 ? -0.3 : 0, w = i === 2 || i === 4 ? 1.2 : 0.6; g.flat(px - 0.3 + a, pz + i * 0.62, px - 0.3 + a + w, pz + i * 0.62 + 0.58, 0.014, mix(base, cs[i % 4], 0.7)); } }
        else if (k < 0.5) g.disc(px, 0.012, pz, 0.8 + cr(), shade(base, 0.94), 9, 0.5 + cr());
        // сорняки в швах
        for (let i = 0; i < 5; i++) { const wx = x + ((cr() * 4) | 0) * 2.5 + (cr() - 0.5) * 0.1, wz = z + cr() * CELL; g.blade(wx, wz, 0.1 + cr() * 0.12, 0.04, cr() * 3.1, 0.6, shade(grass, 0.9)); g.blade(wx + 0.04, wz + 0.02, 0.08 + cr() * 0.1, 0.035, cr() * 3.1, -0.6, shade(grass, 0.8)); }
      }
    }
  }
  return water;
}
