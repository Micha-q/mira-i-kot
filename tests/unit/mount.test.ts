// Предметы взаимодействия не висят в воздухе: настенные прижаты к стене, напольные стоят на опоре.
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { Sim } from '../../src/sim/sim';

const WALL = new Set(['lever:handle', 'lever:switch', 'latch:switch', 'latch:bolt', 'latch:damper', 'latch:lamp', 'slot:lock']);
const KINDS = new Set(['lever', 'hold', 'latch', 'slot', 'plate', 'nap', 'pot']);
/** Парят намеренно: огоньки и следы; у невидимых мест передачи предмета нет своей фигуры. */
const FREE = new Set(['latch:light', 'latch:trace', 'slot:none']);

describe('крепление предметов', () => {
  it('рычаги, выключатели и задвижки закреплены', () => {
    const sim = new Sim(world()); const bad: string[] = []; const all: string[] = [];
    for (const e of sim.ents.values()) {
      if (!KINDS.has(e.t)) continue; if (FREE.has(`${e.t}:${e.o.look ?? ''}`)) continue; const look = `${e.t}:${e.o.look ?? ''}`; const [x, y, z] = e.p; const yaw = (e.o.yaw ?? e.yaw ?? 0) as number;
      let info = '';
      if (WALL.has(look)) {
        // за спиной предмета (против его лицевой стороны) должна быть стена не дальше 12 см
        const bx = x - Math.sin(yaw) * 0.12, bz = z - Math.cos(yaw) * 0.12; let ok = false, best = 9;
        for (const b of sim.w.near(x, z, 1.5)) { if (b.g !== 'w' || !b.on && !b.when) continue; if (y < b.y0 - 0.05 || y > b.y1 + 0.05) continue; const cx = Math.max(b.x0, Math.min(b.x1, bx)), cz = Math.max(b.z0, Math.min(b.z1, bz)); const d = Math.hypot(cx - bx, cz - bz); best = Math.min(best, d); if (d < 0.02) ok = true; }
        info = `wall d=${best.toFixed(2)}`; if (!ok && !(e.o.post > 0.3 && e.o.board)) bad.push(`${e.id} ${look} @${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)} yaw=${yaw.toFixed(2)} ${info}`);
      } else {
        let top = sim.w.groundY(x, z); for (const b of sim.w.near(x, z, 1)) { if (b.g === 'm') continue; if (x < b.x0 - 0.05 || x > b.x1 + 0.05 || z < b.z0 - 0.05 || z > b.z1 + 0.05) continue; if (b.y1 <= y + 0.08 && b.y1 > top) top = b.y1; }
        info = `floor gap=${(y - top).toFixed(2)}`; if (Math.abs(y - top) > 0.08 && !(Math.abs((e.o.post ?? 0) - (y - top)) < 0.02) && !e.o.shelf) bad.push(`${e.id} ${look} @${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)} ${info}`);
      }
      all.push(`${e.id} ${look} ${info}`);
    }
    if (process.env.MOUNT_LOG) console.log(all.join('\n'));
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
