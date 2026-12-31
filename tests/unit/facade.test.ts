import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { World } from '../../src/sim/phys';
import { BLOCK } from '../../src/world/dress';
import { sideInfo } from '../../src/world/layout';
import { SHOWCASE } from '../../src/gfx/facade';

describe('фасады образцового квартала', () => {
  const ds = world(), d = ds[0]; const [X0, Z0, X1, Z1] = BLOCK;
  const mid = (b: any) => [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
  const inB = d.blds.filter((b) => { const [x, z] = mid(b); return x >= X0 && x <= X1 && z >= Z0 && z <= Z1; });
  const rich = inB.filter((b) => b.plan?.look);
  it('у жилых домов квартала есть свой характер', () => { expect(rich.length).toBeGreaterThanOrEqual(12); expect(new Set(rich.map((b) => b.plan!.look!.head)).size).toBe(5); });
  it('два соседних дома не повторяются: разный цвет стен и разное обрамление окон', () => {
    let pairs = 0;
    for (const a of rich) for (const b of rich) { if (a === b) continue; const [ax, az] = mid(a), [bx, bz] = mid(b); if (Math.hypot(ax - bx, az - bz) >= 22) continue; pairs++;
      expect(a.def.col, `цвет ${ax.toFixed(0)},${az.toFixed(0)} и ${bx.toFixed(0)},${bz.toFixed(0)}`).not.toBe(b.def.col);
      if (Math.hypot(ax - bx, az - bz) < 16) expect(`${a.plan!.look!.head}/${a.plan!.look!.quoin}/${a.plan!.style}/${a.plan!.roof}`).not.toBe(`${b.plan!.look!.head}/${b.plan!.look!.quoin}/${b.plan!.style}/${b.plan!.roof}`); }
    expect(pairs).toBeGreaterThan(20);
  });
  it('в квартале есть лавки с витринами, и витрина твёрдая', () => {
    const w = new World(ds); let n = 0;
    for (const b of rich) for (const fs of b.plan!.sides) { if (!fs.open || b.plan!.y0 !== 0) continue; const si = sideInfo(b, fs.side);
      for (const bay of fs.bays) { if (bay.kind !== 'shop') continue; n++;
        const x = si.x + si.ax * bay.t + si.nx * SHOWCASE * 0.5, z = si.z + si.az * bay.t + si.nz * SHOWCASE * 0.5;
        const body: any = { who: 'cat', x, y: 0.05, z, vx: 0, vy: 0, vz: 0, r: 0.1, h: 0.4, ground: true, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0 };
        expect(w.lateral(body, 0.3), `витрина ${x.toFixed(1)},${z.toFixed(1)}`).toBe(true); } }
    expect(n).toBeGreaterThanOrEqual(6);
  });
});
