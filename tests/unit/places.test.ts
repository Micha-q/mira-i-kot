import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { World } from '../../src/sim/phys';
import { PLACES } from '../../src/world/dress';

const ds = world(), d = ds[0], w = new World(ds);
const inside = (b: any, x: number, z: number, m = 0) => { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, a = b.angle ?? 0, dx = x - cx, dz = z - cz, c = Math.cos(a), s = Math.sin(a); return Math.abs(dx * c - dz * s) < (b.x1 - b.x0) / 2 + m && Math.abs(dx * s + dz * c) < (b.z1 - b.z0) / 2 + m; };
const free = (x: number, z: number, r: number) => { const body: any = { who: 'mira', x, y: 0.02, z, vx: 0, vy: 0, vz: 0, r, h: 1.4, ground: true, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0 }; return !w.lateral(body, 0.3); };

describe('улицы стартового района', () => {
  const places = PLACES[1];
  it('есть переулки разной формы, две площади и сквер', () => {
    const lanes = places.filter((p) => p.k === 'lane'); expect(lanes.length).toBeGreaterThanOrEqual(6); expect(places.filter((p) => p.k === 'square').length).toBe(2); expect(places.filter((p) => p.k === 'park').length).toBe(1);
    // прямые, косые, ломаные и дуга: углы поворота внутри переулков разные
    const turns = new Set<number>(); for (const l of lanes) for (let i = 1; i < l.pts.length; i++) turns.add(Math.round((Math.atan2(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]) * 180) / Math.PI / 10));
    expect(turns.size).toBeGreaterThanOrEqual(10);
  });
  it('по каждому переулку Мира проходит от начала до конца', () => {
    for (const l of places.filter((p) => p.k === 'lane')) { let bad = 0, n = 0;
      for (let i = 1; i < l.pts.length; i++) { const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += 0.5) { n++; const x = d.def.ox + ax + ((bx - ax) * t) / L, z = d.def.oz + az + ((bz - az) * t) / L; if (![0, -0.9, 0.9].some((o) => free(x + (o * (bz - az)) / L, z - (o * (bx - ax)) / L, 0.28))) bad++; } }
      expect(bad, l.name).toBe(0); expect(n).toBeGreaterThan(10); }
  });
  it('вдоль переулков стоят дома, а площади и сквер не застроены', () => {
    expect(d.blds.filter((b) => (b as any).row).length).toBeGreaterThanOrEqual(30);
    for (const p of places.filter((q) => q.k !== 'lane')) { const [cx, cz] = p.pts[0], rx = (p.r ?? 8) - 1.2, rz = (p.rz ?? p.r ?? 8) - 1.2;
      for (let a = 0; a < 6.28; a += 0.2) for (const k of [0.3, 0.65, 1]) { const x = d.def.ox + cx + Math.cos(a) * rx * k, z = d.def.oz + cz + Math.sin(a) * rz * k; expect(d.blds.some((b) => inside(b, x, z)), `${p.name} ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false); } }
  });
});
describe('улицы остальных районов', () => {
  for (const q of ds.slice(1)) { const places = PLACES[q.def.id] ?? [], { ox, oz } = q.def;
    it(`район ${q.def.id}: есть переулки разной формы, площадь и сквер`, () => {
      const lanes = places.filter((p) => p.k === 'lane'); expect(lanes.length).toBeGreaterThanOrEqual(3); expect(places.filter((p) => p.k === 'square').length).toBeGreaterThanOrEqual(1); expect(places.filter((p) => p.k === 'park').length).toBeGreaterThanOrEqual(1);
      const turns = new Set<number>(); for (const l of lanes) for (let i = 1; i < l.pts.length; i++) turns.add(Math.round((Math.atan2(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]) * 180) / Math.PI / 10));
      expect(turns.size).toBeGreaterThanOrEqual(6);
    });
    it(`район ${q.def.id}: по каждому переулку Мира проходит от начала до конца`, () => {
      for (const l of places.filter((p) => p.k === 'lane')) { let bad = 0, n = 0;
        for (let i = 1; i < l.pts.length; i++) { const [ax, az] = l.pts[i - 1], [bx, bz] = l.pts[i], L = Math.hypot(bx - ax, bz - az); for (let t = 0; t <= L; t += 0.5) { n++; const x = ox + ax + ((bx - ax) * t) / L, z = oz + az + ((bz - az) * t) / L; if (![0, -0.9, 0.9].some((o) => free(x + (o * (bz - az)) / L, z - (o * (bx - ax)) / L, 0.28))) bad++; } }
        expect(bad, l.name).toBe(0); expect(n).toBeGreaterThan(10); }
    });
    it(`район ${q.def.id}: вдоль переулков стоят дома, а площади и скверы не застроены`, () => {
      expect(q.blds.filter((b) => (b as any).row).length).toBeGreaterThanOrEqual(q.def.id === 3 ? 12 : 24);
      for (const p of places.filter((o) => o.k !== 'lane')) { const [cx, cz] = p.pts[0], rx = (p.r ?? 8) - 1.2, rz = (p.rz ?? p.r ?? 8) - 1.2;
        for (let a = 0; a < 6.28; a += 0.2) for (const k of [0.3, 0.65, 1]) { const x = ox + cx + Math.cos(a) * rx * k, z = oz + cz + Math.sin(a) * rz * k; expect(q.blds.some((b) => inside(b, x, z)), `${p.name} ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false); } }
    });
  }
});
describe('высокие дома', () => {
  it('в каждом районе есть дома в пять этажей и выше, среди застройки и по краю', () => {
    for (const q of ds) { const tall = q.blds.filter((b) => !b.name && b.h >= 15.5 && b.plan && b.plan.nf >= 5); expect(tall.filter((b) => (b as any).fill).length, `район ${q.def.id}`).toBeGreaterThanOrEqual(8); expect(tall.length).toBeGreaterThanOrEqual(20); expect(Math.max(...tall.map((b) => b.plan!.nf))).toBeGreaterThanOrEqual(7); }
  });
  it('высокий дом не накрывает провода и сюжетные подъёмы', () => {
    for (const q of ds) for (const b of q.blds.filter((o) => (o as any).fill && o.h >= 15.5)) { for (const wr of q.wires) for (const e of [wr.a, wr.b]) expect(inside(b, e[0], e[2], 2), `провод у ${b.x0.toFixed(0)},${b.z0.toFixed(0)}`).toBe(false); }
  });
});
