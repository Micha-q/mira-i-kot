// Растения не парят: каждый лист плюща держится на плети, плети на стволе, ствол стоит на опоре.
import { describe, expect, it } from 'vitest';
import { GB } from '../../src/gfx/gb';
import { ivy, vine } from '../../src/gfx/facade';
import { rng } from '../../src/world/layout';

/** Собирает треугольники в связные куски: соседями считаются те, чьи вершины ближе 6 см. */
function pieces(g: GB) {
  const nt = g.i.length / 3, par = Array.from({ length: nt }, (_, k) => k); const find = (k: number): number => { while (par[k] !== k) { par[k] = par[par[k]]; k = par[k]; } return k; };
  const C = 0.06, cells = new Map<string, number[]>();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const v = g.i[t * 3 + k] * 3, x = g.p[v], y = g.p[v + 1], z = g.p[v + 2]; const kx = Math.floor(x / C), ky = Math.floor(y / C), kz = Math.floor(z / C);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const o of cells.get(`${kx + a}|${ky + b}|${kz + c}`) ?? []) { const w = g.i[o] * 3; if (Math.hypot(g.p[w] - x, g.p[w + 1] - y, g.p[w + 2] - z) < C) { const ra = find(t), rb = find(Math.floor(o / 3)); if (ra !== rb) par[ra] = rb; } }
    const key = `${kx}|${ky}|${kz}`; if (!cells.has(key)) cells.set(key, []); cells.get(key)!.push(t * 3 + k); }
  const low = new Map<number, number>(); for (let t = 0; t < nt; t++) { const r = find(t); for (let k = 0; k < 3; k++) low.set(r, Math.min(low.get(r) ?? 1e9, g.p[g.i[t * 3 + k] * 3 + 1])); }
  return [...low.values()];
}
const LEAF = [0x4f8a3a, 0x5c9a44, 0x3f7a34];

describe('плющ растёт из опоры', () => {
  it('плющ для кота: один связный куст от земли до верха, при любой высоте стены', () => {
    for (const [y0, y1, seed] of [[0, 3, 1], [0, 6, 2], [0, 9.5, 3], [2.8, 6.4, 4], [0, 1.6, 5]]) {
      const g = new GB(); g.at(40, 0, 60, 1.1); vine(g, rng(seed), y0, y1, LEAF, y0 < 0.3); const low = pieces(g);
      expect(low.length, `кусков при высоте ${y0}–${y1}`).toBe(1); expect(low[0]).toBeLessThanOrEqual(y0 + 0.01);
      let top = -1e9; for (let k = 1; k < g.p.length; k += 3) top = Math.max(top, g.p[k]); expect(top).toBeGreaterThan(y1 - 0.3); expect(top).toBeLessThan(y1 + 0.45);
    }
  });
  it('плющ на фасаде: все плети сходятся в корень на земле', () => {
    for (let seed = 1; seed <= 12; seed++) { const r = rng(seed * 7); const g = new GB(); ivy(g, r, (r() - 0.5) * 6, 0, 1.6 + r() * 1.6, 2.5 + r() * 3, LEAF); const low = pieces(g); expect(low.length, `кусков, вариант ${seed}`).toBe(1); expect(low[0]).toBeLessThanOrEqual(0.01); }
  });
  it('облегчённый плющ для дальних домов тоже растёт из земли и весит заметно меньше', () => {
    for (let seed = 1; seed <= 12; seed++) { const r = rng(seed * 7); const far = new GB(), fine = new GB(); ivy(far, r, (r() - 0.5) * 6, 0, 1.6 + r() * 1.6, 2.5 + r() * 3, LEAF, fine); const low = pieces(far); expect(low.length, `кусков, вариант ${seed}`).toBe(1); expect(low[0]).toBeLessThanOrEqual(0.01); expect(far.i.length).toBeLessThan(fine.i.length * 0.4); expect(pieces(fine).length).toBe(1); }
  });
});
