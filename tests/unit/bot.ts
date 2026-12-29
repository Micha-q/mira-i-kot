// Тестовый игрок: управляет героями теми же командами, что и человек (стик, прыжок, действие).
import { world } from '../../content/world';
import { Sim, NOINPUT, type Hero, type Input } from '../../src/sim/sim';
import type { Who } from '../../src/world/defs';

const DT = 1 / 60;
export class Bot {
  sim: Sim; log: string[] = [];
  /** ext — внешний шаг игры (в браузере): тот же ввод, но события обрабатывает сама игра. */
  constructor(start = true, sim?: Sim, private ext?: (inp: Partial<Input>) => void) { this.sim = sim ?? new Sim(world()); if (start && !sim) { this.sim.newGame(); this.sim.events.length = 0; } }
  tick(inp: Partial<Input> = {}) { if (this.ext) { this.ext(inp); return; } this.sim.tick(DT, { ...NOINPUT, jumpHeld: true, ...inp }); this.sim.events.length = 0; }
  idle(sec = 0.3) { for (let i = 0; i < sec * 60; i++) this.tick(); }
  use(who: Who): Hero { if (this.sim.active !== who) this.tick({ swap: true }); return this.sim.hero(who); }
  stay(who: Who, wait = true) { const h = this.sim.hero(who); h.mode = wait ? 'wait' : 'follow'; }
  /** Идти по прямой к точке. jump — прыгать при упоре. */
  walk(who: Who, x: number, z: number, o: { tol?: number; time?: number; jump?: boolean; hold?: boolean } = {}): boolean {
    const h = this.use(who); const tol = o.tol ?? 0.3; let stuck = 0;
    for (let i = 0; i < (o.time ?? 30) * 60; i++) {
      const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
      if (d < tol && (h.ground || h.state === 'climb')) { this.idle(0.15); return true; }
      const px = h.x, pz = h.z, py = h.y; const k = d < 1 ? Math.max(0.35, d) : 1;
      const jump = !!o.jump && stuck > 6 && h.ground; if (jump) stuck = 0;
      this.tick({ mx: (dx / d) * k, mz: (dz / d) * k, jump });
      if (Math.hypot(h.x - px, h.z - pz) + Math.abs(h.y - py) < 0.01) stuck++; else stuck = Math.max(0, stuck - 1);
      if (h.state === 'hold' && !o.hold) continue;
    }
    return false;
  }
  /** Прыжок с разбега в сторону точки, затем дойти до неё. */
  jumpTo(who: Who, x: number, z: number, o: { tol?: number; time?: number } = {}): boolean {
    const h = this.use(who); const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz) || 1;
    this.tick({ mx: dx / d, mz: dz / d, jump: true });
    return this.walk(who, x, z, { tol: o.tol ?? 0.35, time: o.time ?? 6 });
  }
  /** Прыжок на месте вверх с движением к точке (запрыгнуть на уступ). */
  hop(who: Who, x: number, z: number, y: number): boolean {
    const h = this.use(who);
    for (let n = 0; n < 4; n++) {
      const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz) || 1;
      this.tick({ mx: (dx / d) * 0.2, mz: (dz / d) * 0.2, jump: true });
      for (let i = 0; i < 150; i++) { const ex = x - h.x, ez = z - h.z, e = Math.hypot(ex, ez) || 1; const k = e < 0.2 ? 0 : Math.min(1, e); this.tick({ mx: (ex / e) * k, mz: (ez / e) * k }); if (h.ground && i > 10) break; }
      if (Math.abs(h.y - y) < 0.3) return true;
    }
    return false;
  }
  /** Залезть по лестнице, трубе или плющу: давить в стену, пока не окажемся наверху. */
  climb(who: Who, nx: number, nz: number, yTop: number): boolean {
    const h = this.use(who);
    for (let i = 0; i < 40 * 60; i++) { this.tick({ mx: -nx, mz: -nz }); if (h.state === 'move' && h.ground && Math.abs(h.y - yTop) < 0.4) { this.idle(0.1); return true; } }
    return false;
  }
  act(who: Who) { this.use(who); this.tick(); this.tick({ act: true }); this.idle(0.2); }
  at(id: string) { const e = this.sim.ents.get(id); if (!e) throw new Error('нет ' + id); return e.p; }
  /** Подойти по прямой к предмету и нажать «действие». */
  go(who: Who, id: string, o: { tol?: number; jump?: boolean } = {}) { const p = this.at(id); const ok = this.walk(who, p[0], p[2], { tol: o.tol ?? 1.0, jump: o.jump }); this.act(who); return ok; }
  /** Перенос героя (для логических тестов без физики). */
  tp(who: Who, x: number, z: number, y = 0) { const h = this.sim.hero(who); h.x = x; h.y = y; h.z = z; h.vx = h.vy = h.vz = 0; h.state = 'move'; h.holdId = null; h.ground = true; h.gbox = null; h.stuck = 0; }
  tpTo(who: Who, id: string, dy = 0) { const p = this.at(id); this.tp(who, p[0], p[2], Math.max(0, p[1] + dy)); }
  flag(f: string) { return !!this.sim.flags[f]; }
  // ----- поиск пути по земле -----
  private blocked = new Map<number, boolean>();
  private isBlocked(who: Who, ix: number, iz: number): boolean {
    const k = ix * 4096 + iz; let v = this.blocked.get(k);
    if (v === undefined) { const h = this.sim.hero(who); const x = ix * 0.5, z = iz * 0.5; v = this.sim.w.support(who, x, z, h.r, 0, 0.3, { y: 0, box: null, wire: false } as any).y < -0.05 || !this.sim.w.free(who, x, 0.46, z, h.r + 0.12, h.h - 0.46); this.blocked.set(k, v); }
    return v;
  }
  /** Дойти по земле в обход препятствий. */
  nav(who: Who, x: number, z: number, tol = 0.4): boolean {
    const h = this.use(who); this.blocked.clear();
    const sx = Math.round(h.x * 2), sz = Math.round(h.z * 2), gx = Math.round(x * 2), gz = Math.round(z * 2);
    const key = (a: number, b: number) => a * 4096 + b; const open: number[][] = [[0, sx, sz]]; const came = new Map<number, number>(); const gs = new Map<number, number>([[key(sx, sz), 0]]);
    let found = false, n = 0;
    while (open.length && n++ < 400000) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
      const [, cx, cz] = open.splice(bi, 1)[0];
      if (Math.hypot(cx * 0.5 - x, cz * 0.5 - z) <= Math.max(0.72, tol * 0.85)) { found = true; if (cx !== gx || cz !== gz) came.set(key(gx, gz), key(cx, cz)); break; }
      const g = gs.get(key(cx, cz))!;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        if (!dx && !dz) continue; const nx = cx + dx, nz = cz + dz;
        if (this.isBlocked(who, nx, nz)) continue; if (dx && dz && (this.isBlocked(who, cx + dx, cz) || this.isBlocked(who, cx, cz + dz))) continue;
        const ng = g + (dx && dz ? 1.414 : 1); const k = key(nx, nz);
        if (ng < (gs.get(k) ?? 1e9)) { gs.set(k, ng); came.set(k, key(cx, cz)); open.push([ng + Math.hypot(nx - gx, nz - gz) * 1.2, nx, nz]); }
      }
    }
    if (!found) return false;
    const path: number[][] = []; let k = key(gx, gz); const sk = key(sx, sz);
    while (k !== sk) { path.push([Math.floor(k / 4096) * 0.5, (k % 4096) * 0.5]); const p = came.get(k); if (p === undefined) break; k = p; }
    path.reverse(); path.pop();
    for (let i = 0; i < path.length; i++) if (!this.walk(who, path[i][0], path[i][1], { tol: 0.45, time: 5 })) return false;
    return this.walk(who, x, z, { tol, time: 6 });
  }
  navTo(who: Who, id: string, tol = 1.0) { const p = this.at(id); return this.nav(who, p[0], p[2], tol); }
}
