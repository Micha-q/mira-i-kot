// Прицельный прыжок Мрака (ТЗ 3.0, C4): дуга совпадает с полётом, касание находит ближайшую опору.
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { AIM_T, NOINPUT, Sim, type Input } from '../../src/sim/sim';

const DT = 1 / 60;
function start() {
  const sim = new Sim(world()); sim.newGame(); sim.events.length = 0;
  const tick = (i: Partial<Input> = {}) => { sim.tick(DT, { ...NOINPUT, assist: true, ...i }); sim.events.length = 0; };
  tick({ swap: true }); sim.mira.mode = 'wait';
  return { sim, tick };
}
function put(sim: Sim, x: number, z: number, yaw: number) {
  const c = sim.cat; Object.assign(c, { x, y: 0.02, z, yaw, vx: 0, vy: 0, vz: 0, ground: true, gbox: null, state: 'move', prep: 0, aim: 0, lock: false, jb: 0 });
}

describe('прицельный прыжок', () => {
  it('20 прыжков подряд приземляются в показанную точку', () => {
    const { sim, tick } = start(), c = sim.cat, x0 = c.x, z0 = c.z; let done = 0;
    for (let n = 0; done < 20 && n < 200; n++) {
      const a = n * 2.399, r = 1.5 + (n % 7) * 1.7, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
      if (!sim.w.free('cat', x, 0.05, z, c.r + 0.1, c.h) || sim.zoneAt(x, z) >= 0) continue;
      put(sim, x, z, a * 1.7); for (let i = 0; i < 20; i++) tick();
      if (!c.ground) continue;
      // Палец держит кнопку, стик задаёт направление и дальность.
      const mx = Math.sin(n * 0.83) * (0.3 + (n % 5) * 0.17), mz = Math.cos(n * 0.83) * (0.3 + (n % 5) * 0.17);
      tick({ jump: true, jumpHeld: true });
      for (let i = 0; i < 45; i++) tick({ jumpHeld: true, mx, mz });
      expect(c.aim, 'прицел включился').toBeGreaterThan(0); expect(sim.aimN).toBeGreaterThan(3);
      tick({ jumpHeld: true });
      const [ex, ey, ez] = sim.aimEnd;
      tick(); expect(c.ground).toBe(false); expect(sim.aimN).toBe(0);
      // В полёте стик не уводит кота с дуги.
      for (let i = 0; i < 200 && !c.ground; i++) tick({ mx: -mz, mz: mx });
      expect(c.ground, `прыжок ${done + 1}: приземление`).toBe(true);
      expect(Math.hypot(c.x - ex, c.z - ez), `прыжок ${done + 1}: мимо точки`).toBeLessThan(0.03);
      expect(Math.abs(c.y - ey)).toBeLessThan(0.03); expect(c.lock).toBe(true); tick(); expect(c.lock).toBe(false);
      done++;
    }
    expect(done).toBe(20);
  });

  it('короткое касание не включает прицел и прыгает сразу', () => {
    const { sim, tick } = start(), c = sim.cat;
    for (let i = 0; i < 20; i++) tick();
    tick({ jump: true, jumpHeld: true }); let left = -1;
    for (let i = 0; i < 12; i++) { tick(); if (!c.ground && left < 0) left = i; }
    expect(c.aim).toBe(0); expect(left).toBeGreaterThanOrEqual(0); expect(left * DT).toBeLessThan(AIM_T);
  });

  it('касание перед опорой сажает кота на неё', () => {
    const { sim, tick } = start(), c = sim.cat; let tried = 0, ok = 0; const miss: string[] = [];
    for (const b of sim.w.boxes) {
      if (tried >= 20) break;
      if (b.g !== 'w' || b.frame || b.mv || b.when || b.gable || b.bounce || b.y0 > 0.05) continue;
      const top = b.y1, sx = b.x1 - b.x0, sz = b.z1 - b.z0; if (top < 0.45 || top > 1.35 || sx < 0.9 || sz < 0.9 || sx > 6 || sz > 6) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      // Подходы с четырёх сторон: берём первый свободный, над опорой должно быть пусто.
      if (!sim.w.free('cat', cx, top + 0.05, cz, c.r, c.h)) continue;
      const sides: [number, number, number][] = [[cx, b.z0 - 1.1, 0], [cx, b.z1 + 1.1, Math.PI], [b.x0 - 1.1, cz, Math.PI / 2], [b.x1 + 1.1, cz, -Math.PI / 2]];
      const s = sides.find(([x, z]) => sim.w.free('cat', x, 0.05, z, c.r + 0.25, c.h) && sim.zoneAt(x, z) < 0); if (!s) continue;
      put(sim, s[0], s[1], s[2]); for (let i = 0; i < 12; i++) tick(); if (!c.ground || c.y > 0.3) continue;
      tried++; tick({ jump: true, jumpHeld: true });
      for (let i = 0; i < 150; i++) { tick(); if (c.ground && i > 12) break; }
      if (c.ground && Math.abs(c.y - top) < 0.08 && c.gbox === b) ok++; else miss.push(`${cx.toFixed(1)},${cz.toFixed(1)} top ${top.toFixed(2)} y ${c.y.toFixed(2)}`);
    }
    console.log('опоры', ok, 'из', tried, miss.join('; '));
    expect(tried).toBe(20); expect(ok, miss.join('; ')).toBeGreaterThanOrEqual(19);
  });
});
