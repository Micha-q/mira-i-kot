import { describe, expect, it } from 'vitest';
import { World } from '../../src/sim/phys';
import { CatBody } from '../../src/gfx/catbody';

const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, extra: any = {}) => ({ x, y, z, sx, sy, sz, ...extra });
const mk = (solids: any[]) => new World([{ def: { ox: 0, oz: 0 }, cells: Array(20).fill('....................'), solids, wires: [], movers: [], climbs: [], byName: {} } as any]);
const hero = (o: any) => ({ who: 'cat', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.2, h: 0.46, ground: true, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0, yaw: 0, state: 'move', speed: 0, ...o }) as any;
const settle = (b: CatBody, h: any, w: World, n = 90) => { for (let i = 0; i < n; i++) b.update(1 / 60, h, w); };

describe('тело кота поверх симуляции', () => {
  it('на ровной земле стоит ровно и на месте', () => {
    const w = mk([]), b = new CatBody(), h = hero({ x: 50, z: 50 }); settle(b, h, w);
    expect(Math.abs(b.rx)).toBeLessThan(1e-3); expect(Math.abs(b.rzz)).toBeLessThan(1e-3); expect(b.x).toBeCloseTo(50, 3); expect(b.z).toBeCloseTo(50, 3); expect(b.y).toBeCloseTo(h.y, 3);
  });
  it('нос не входит в стену: тело отходит назад', () => {
    const w = mk([box(50, 2, 52, 6, 4, 2)]), b = new CatBody(), h = hero({ x: 50, z: 50.8, yaw: 0, speed: 5.6 }); settle(b, h, w);
    expect(b.z).toBeLessThan(50.8 - 0.15); expect(b.z + 0.41).toBeLessThanOrEqual(51.02); expect(b.speed).toBeLessThan(0.2);
  });
  it('низкий порог носу не мешает', () => {
    const w = mk([box(50, 0.1, 52, 6, 0.2, 2)]), b = new CatBody(), h = hero({ x: 50, z: 50.8 }); settle(b, h, w);
    expect(b.z).toBeCloseTo(50.8, 2);
  });
  it('на скате крыши тело наклоняется по скату', () => {
    const w = mk([box(50, 3, 50, 10, 0, 8, { gable: { axis: 'x', rh: 3 } })]), b = new CatBody(); const y = (z: number) => World.top((w as any).near(50, z, 0.1)[0], 50, z);
    const up = hero({ x: 50, z: 52, y: y(52), yaw: Math.PI }); settle(b, up, w); expect(b.rx).toBeLessThan(-0.45);
    const b2 = new CatBody(), side = hero({ x: 50, z: 52, y: y(52), yaw: Math.PI / 2 }); settle(b2, side, w); expect(Math.abs(b2.rx)).toBeLessThan(0.05); expect(Math.abs(b2.rzz)).toBeGreaterThan(0.3);
  });
  it('у края уступа передние лапы остаются на опоре', () => {
    const w = mk([box(50, 0.6, 50, 2, 1.2, 2)]), b = new CatBody(), h = hero({ x: 50, z: 50.95, y: 1.2, yaw: 0 }); settle(b, h, w);
    expect(b.z).toBeLessThan(50.95 - 0.1); expect(Math.abs(b.rx)).toBeLessThan(0.02);
  });
  it('ступенька поднимает тело плавно, а не за один кадр', () => {
    const w = mk([box(50, 0.15, 52, 6, 0.3, 4)]), b = new CatBody(), h = hero({ x: 50, z: 50.2 }); settle(b, h, w, 5);
    h.z = 50.3; h.y = 0.3; b.update(1 / 60, h, w); expect(b.y).toBeLessThan(0.12); settle(b, h, w, 40); expect(b.y).toBeCloseTo(0.3, 2);
  });
});
