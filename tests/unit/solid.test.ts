// Твёрдое выглядит твёрдым: сквозь карнизы, подоконники, скаты крыш и штабели ящиков пройти нельзя.
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { Sim } from '../../src/sim/sim';

const DT = 1 / 60;
type Who = 'cat' | 'mira';
function put(sim: Sim, who: Who, x: number, y: number, z: number) { const h = who === 'cat' ? sim.cat : sim.mira; h.x = x; h.y = y; h.z = z; h.vx = h.vy = h.vz = 0; h.ground = false; h.gbox = null; h.gwire = false; return h; }
const statics = (sim: Sim) => sim.w.boxes.filter((b) => b.on && !b.when && !b.frame && !b.mv && !b.gable);

describe('твёрдые формы', () => {
  it('Мира упирается в узкий выступ для кота, а не проходит сквозь него', () => {
    const sim = new Sim(world()); let n = 0;
    for (const b of statics(sim)) {
      if (b.g !== 'c' || !b.narrow) continue; const ax = b.x1 - b.x0 < b.z1 - b.z0; // узкая ось
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, half = (ax ? b.x1 - b.x0 : b.z1 - b.z0) / 2;
      for (const s of [-1, 1]) {
        const x = cx + (ax ? s * (half + 0.9) : 0), z = cz + (ax ? 0 : s * (half + 0.9)), gy = sim.w.groundY(x, z);
        if (b.y0 > gy + 1.3 || b.y1 < gy + 0.1 || !sim.w.free('mira', x, gy, z, 0.28, 1.425)) continue;
        const h = put(sim, 'mira', x, gy, z); sim.w.move(h, DT); if (Math.abs(h.y - gy) > 0.05) continue;
        for (let i = 0; i < 60; i++) { h.vx = ax ? -s * 3 : 0; h.vz = ax ? 0 : -s * 3; sim.w.move(h, DT); }
        const d = s * ((ax ? h.x - cx : h.z - cz)); if (Math.abs(h.y - gy) > 0.3) continue; // ушла по ступеням рядом
        expect(d, `выступ у ${cx.toFixed(1)}, ${b.y1.toFixed(2)}, ${cz.toFixed(1)}`).toBeGreaterThan(half + 0.28 - 0.06); n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
  it('кот не пролетает сквозь выступ снизу и встаёт на него сверху', () => {
    const sim = new Sim(world()); let hit = 0, land = 0;
    for (const b of statics(sim)) {
      if (b.g !== 'c' || !b.narrow || b.y1 - b.y0 > 0.3) continue; const ax = b.x1 - b.x0 < b.z1 - b.z0;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, depth = ax ? b.x1 - b.x0 : b.z1 - b.z0; if (depth < 0.15) continue;
      const gy = sim.w.groundY(cx, cz);
      // сверху: падает на выступ и остаётся на нём
      if (sim.w.free('cat', cx, b.y1 + 0.02, cz, 0.05, 0.46)) { const h = put(sim, 'cat', cx, b.y1 + 0.4, cz); for (let i = 0; i < 60; i++) sim.w.move(h, DT); expect(h.y, `сверху у ${cx.toFixed(1)}, ${b.y1.toFixed(2)}, ${cz.toFixed(1)}`).toBeGreaterThan(b.y1 - 0.02); land++; }
      // снизу: прыжок под выступом. Тело либо упирается головой, либо огибает край, но внутри выступа не оказывается.
      if (b.y0 < gy + 0.7 || b.y0 > gy + 2 || !sim.w.free('cat', cx, b.y0 - 0.5, cz, 0.05, 0.46)) continue;
      // рядом с выступом должно быть место для кота; в щели между стеной и скамейкой честного прыжка нет
      const room = [-1, 1].some((q) => sim.w.free('cat', cx + (ax ? q * (depth / 2 + 0.25) : 0), b.y0 - 0.5, cz + (ax ? 0 : q * (depth / 2 + 0.25)), 0.2, 1.2)); if (!room) continue;
      const h = put(sim, 'cat', cx, b.y0 - 0.5, cz); h.vy = 8.65; let run = 0, worst = 0; // сколько кадров подряд тело внутри выступа
      for (let i = 0; i < 50; i++) { sim.w.move(h, DT); const dx = h.x - Math.max(b.x0, Math.min(b.x1, h.x)), dz = h.z - Math.max(b.z0, Math.min(b.z1, h.z));
        run = h.y < b.y1 - 0.03 && h.y + 0.46 > b.y0 + 0.03 && Math.hypot(dx, dz) < 0.17 ? run + 1 : 0; worst = Math.max(worst, run); }
      expect(worst, `снизу у ${cx.toFixed(1)}, ${b.y0.toFixed(2)}, ${cz.toFixed(1)}`).toBeLessThan(2); hit++;
    }
    expect(land).toBeGreaterThan(30); expect(hit).toBeGreaterThan(10);
  });
  it('в скат крыши нельзя войти сбоку', () => {
    const sim = new Sim(world()); let n = 0;
    for (const b of sim.w.boxes) {
      if (!b.gable || !b.core || b.frame) continue; const c = b.core, axx = b.gable.axis === 'x', span = axx ? c.z1 - c.z0 : c.x1 - c.x0, rh = b.y1 - b.y0; if (rh < 1) continue;
      const mid = axx ? (c.z0 + c.z1) / 2 : (c.x0 + c.x1) / 2, along = axx ? (c.x0 + c.x1) / 2 : (c.z0 + c.z1) / 2;
      const surf = (x: number, z: number) => b.y0 + rh * Math.max(0, 1 - 2 * Math.abs((axx ? z : x) - mid) / span);
      for (const s of [-1, 1]) {
        // точка в воздухе у середины ската, скорость — горизонтально в крышу
        const off = span / 4 + 0.9, x = axx ? along : mid + s * off, z = axx ? mid + s * off : along, y = b.y0 + rh * 0.5 - 0.25;
        if (!sim.w.free('cat', x, y, z, 0.2, 0.46)) continue; const h = put(sim, 'cat', x, y, z); let worst = 0;
        for (let i = 0; i < 30; i++) { h.vx = axx ? 0 : -s * 5; h.vz = axx ? -s * 5 : 0; h.vy = Math.max(h.vy, 0); sim.w.move(h, DT); if (h.x > c.x0 && h.x < c.x1 && h.z > c.z0 && h.z < c.z1) worst = Math.max(worst, surf(h.x, h.z) - h.y); }
        expect(worst, `скат у ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.5); n++;
      }
    }
    expect(n).toBeGreaterThan(10);
  });
  it('штабель ящиков твёрдый до самого верха', () => {
    const sim = new Sim(world()); let n = 0;
    for (const d of sim.ds) for (const e of d.decor) {
      if (e.k !== 'crates' || e.y > 0.1 || (e.v ?? 0) % 3 === 0) continue; const unit = (e.v! % 2 ? 0.8 : 0.7) * (e.s ?? 1);
      const h = put(sim, 'cat', e.x, e.y + 4, e.z); for (let i = 0; i < 90; i++) sim.w.move(h, DT);
      expect(h.y, `ящики у ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`).toBeGreaterThan(e.y + unit * 1.7); n++;
    }
    expect(n).toBeGreaterThan(5);
  });
});
