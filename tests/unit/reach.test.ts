// Плотная застройка не должна замуровывать задания: всё, до чего можно дойти по земле без украшений улиц,
// должно оставаться достижимым и после расстановки домов, заборов и машин.
import { expect, test } from 'vitest';
import { rawWorld, world } from '../../content/world';
import type { District } from '../../src/world/defs';

const STEP = 0.5, W = 600, H = 400, NX = W / STEP, NZ = H / STEP;
/** Сетка проходимости по земле: 1 — преграда выше top метров или вода. Двери и ворота (when) считаем открытыми. */
function grid(ds: District[], top: number): Uint8Array {
  const g = new Uint8Array(NX * NZ).fill(1);
  for (const d of ds) { const n = d.cells.length; for (let r = 0; r < n; r++) for (let c = 0; c < d.cells[r].length; c++) { if (d.cells[r][c] === '~') continue; const x0 = (d.def.ox + c * 10) / STEP, z0 = (d.def.oz + r * 10) / STEP; for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) g[(z0 + j) * NX + x0 + i] = 0; } }
  for (const d of ds) for (const s of d.solids) { if (s.when || s.mover || s.g === 'c') continue; const y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2; if (y0 > 1.0 || y1 < top) continue;
    const a = Math.max(0, Math.floor((s.x - s.sx / 2 - 0.2) / STEP)), b = Math.min(NX - 1, Math.floor((s.x + s.sx / 2 + 0.2) / STEP)), c = Math.max(0, Math.floor((s.z - s.sz / 2 - 0.2) / STEP)), e = Math.min(NZ - 1, Math.floor((s.z + s.sz / 2 + 0.2) / STEP));
    for (let z = c; z <= e; z++) for (let x = a; x <= b; x++) g[z * NX + x] = 1; }
  return g;
}
function flood(g: Uint8Array, sx: number, sz: number): Uint8Array {
  const seen = new Uint8Array(g.length); const q = new Int32Array(g.length); let h = 0, t = 0; const s = Math.floor(sz / STEP) * NX + Math.floor(sx / STEP); seen[s] = 1; q[t++] = s;
  while (h < t) { const i = q[h++], x = i % NX, z = (i - x) / NX; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x2 = x + dx, z2 = z + dz; if (x2 < 0 || z2 < 0 || x2 >= NX || z2 >= NZ) continue; const j = z2 * NX + x2; if (seen[j] || g[j]) continue; seen[j] = 1; q[t++] = j; } }
  return seen;
}
const near = (seen: Uint8Array, x: number, z: number, r: number) => { const k = Math.ceil(r / STEP), cx = Math.floor(x / STEP), cz = Math.floor(z / STEP); for (let dz = -k; dz <= k; dz++) for (let dx = -k; dx <= k; dx++) { const x2 = cx + dx, z2 = cz + dz; if (x2 < 0 || z2 < 0 || x2 >= NX || z2 >= NZ) continue; if (seen[z2 * NX + x2]) return true; } return false; };

test.each([[1.3, 'не перелезая через стены'], [0.45, 'даже не перешагивая низкие заборы']])('до всех заданий на земле можно дойти (%s м: %s)', (top) => {
  const raw = rawWorld(), full = world(); const a = flood(grid(raw, top), 100, 100), b = flood(grid(full, top), 100, 100);
  expect(a[Math.floor(100 / STEP) * NX + Math.floor(100 / STEP)]).toBe(1);
  const lost: string[] = []; let checked = 0;
  for (const d of raw) for (const e of d.ents) { if (e.p[1] > 0.6) continue; if (!near(a, e.p[0], e.p[2], 1.5)) continue; checked++; if (!near(b, e.p[0], e.p[2], 1.5)) lost.push(`${e.t}:${e.id} (${e.p[0].toFixed(1)}, ${e.p[2].toFixed(1)})`); }
  expect(checked).toBeGreaterThan(300); expect(lost).toEqual([]);
});
