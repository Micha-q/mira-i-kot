// С любого края можно сорваться: с провода, с узкого карниза, с крыши.
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { Sim } from '../../src/sim/sim';

const DT = 1 / 60;
function drop(sim: Sim, who: 'cat' | 'mira', x: number, y: number, z: number, vx: number, vz: number, wire: boolean): number {
  const h = who === 'cat' ? sim.cat : sim.mira; h.x = x; h.y = y; h.z = z; h.vy = 0; h.ground = true; h.gbox = null; h.gwire = wire;
  sim.w.move(h, DT); // встать на опору
  for (let i = 0; i < 90; i++) { h.vx = vx; h.vz = vz; sim.w.move(h, DT); }
  return h.y;
}

describe('падения', () => {
  it('кот срывается с провода, если шагнуть вбок', () => {
    const sim = new Sim(world()); let n = 0;
    for (const w of sim.w.wires) {
      if (!w.on || w.a[1] < 2.5) continue; const dx = w.b[0] - w.a[0], dz = w.b[2] - w.a[2], L = Math.hypot(dx, dz); if (L < 4) continue;
      const mx = (w.a[0] + w.b[0]) / 2, mz = (w.a[2] + w.b[2]) / 2, my = (w.a[1] + w.b[1]) / 2; const px = -dz / L, pz = dx / L;
      const y = Math.min(drop(sim, 'cat', mx, my, mz, px * 2, pz * 2, true), drop(sim, 'cat', mx, my, mz, -px * 2, -pz * 2, true));
      expect(y, `провод у ${mx.toFixed(0)},${mz.toFixed(0)}`).toBeLessThan(my - 1); n++;
    }
    expect(n).toBeGreaterThan(5);
  });
  it('кот срывается с узкого карниза', () => {
    const sim = new Sim(world()); let n = 0;
    for (const b of sim.w.boxes) {
      if (!b.narrow || !b.on || b.when || b.y1 < 2) continue; const ax = b.x1 - b.x0 >= b.z1 - b.z0; const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const y = Math.min(drop(sim, 'cat', cx, b.y1, cz, ax ? 0 : 2, ax ? 2 : 0, false), drop(sim, 'cat', cx, b.y1, cz, ax ? 0 : -2, ax ? -2 : 0, false));
      if (y < b.y1 - 0.8) n++;
    }
    expect(n).toBeGreaterThan(3);
  });
  it('Мира падает с края крыши', () => {
    const sim = new Sim(world()); const b = sim.ds[0].blds.find((x) => !x.def.hollow && x.h > 4 && x.h < 12 && (x.def.roof ?? 'flat') === 'flat' && x.x1 - x.x0 > 4 && !x.angle && !sim.ds[0].blds.some((o) => o !== x && o.x1 > x.x0 - 4 && o.x0 < x.x0 + 1 && o.z1 > x.z0 - 1 && o.z0 < x.z1 + 1))!; // к западу от края свободно
    const y = drop(sim, 'mira', b.x0 + 0.6, b.h, (b.z0 + b.z1) / 2, -3, 0, false);
    expect(y).toBeLessThan(b.h - 1.5);
  });
});
