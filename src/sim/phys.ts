// Столкновения без внешней библиотеки: мир состоит из прямоугольных блоков, герой — вертикальный цилиндр.
// Модуль не зависит от браузера, поэтому те же расчёты идут и в игре, и в автотестах.
import { CELL, N, type District, type Mover, type Who, type Climb, type Wire, type V3 } from '../world/defs';
import { evalExpr } from '../world/layout';

export interface Box {
  frame?: { x:number; z:number; c:number; s:number };
  x0: number; y0: number; z0: number; x1: number; y1: number; z1: number;
  g: 'w' | 'c' | 'm'; when?: string; on: boolean; bounce?: boolean; surf: string; lid?: number[];
  gable?: { rh: number; axis: 'x' | 'z' }; /** Стены дома под двускатной крышей; сам блок шире на свесы. */ core?: { x0: number; x1: number; z0: number; z1: number }; narrow: boolean; mv?: MoverState; stamp: number;
}
export interface MoverState { m: Mover; p: V3; d: V3; t: number; dir: number; wait: number; box: Box; ang: number }
export interface Body { who: Who; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; h: number; ground: boolean; gbox: Box | null; gwire: boolean; hit: Box | null; hnx: number; hnz: number }
export interface Support { y: number; box: Box | null; wire: boolean }

export const G = 22;
/** Свесы двускатной крыши: вдоль ската и за торец. Те же числа в src/gfx/facade.ts. */
export const EAVE = 0.4, EAVE_END = 0.35, EAVE_T = 0.12;
const GC = 10;
const key = (ix: number, iz: number) => (ix + 512) * 4096 + (iz + 512);

export class World {
  boxes: Box[] = []; grid = new Map<number, Box[]>(); movers: MoverState[] = []; mById: Record<string, MoverState> = {};
  climbs: (Climb & { on: boolean })[] = []; wires: (Wire & { on: boolean })[] = [];
  private conds: { when: string; o: { on: boolean } }[] = []; private stamp = 1;
  constructor(public ds: District[]) {
    for (const d of ds) {
      for (const s of d.solids) {
        const b: Box = { x0: s.x - s.sx / 2, x1: s.x + s.sx / 2, y0: s.y - s.sy / 2, y1: s.y + s.sy / 2, z0: s.z - s.sz / 2, z1: s.z + s.sz / 2, g: s.g ?? 'w', when: s.when, on: true, bounce: s.bounce, surf: s.surf ?? 'stone', gable: s.gable, narrow: false, stamp: 0, lid: s.lid };
        if(s.angle) b.frame={x:s.x,z:s.z,c:Math.cos(s.angle),s:Math.sin(s.angle)};
        if (s.gable) { b.y1 = b.y0 + s.gable.rh; b.core = { x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }; const ax = s.gable.axis === 'x'; b.x0 -= ax ? EAVE_END : EAVE; b.x1 += ax ? EAVE_END : EAVE; b.z0 -= ax ? EAVE : EAVE_END; b.z1 += ax ? EAVE : EAVE_END; }
        b.narrow = b.g === 'c' && Math.min(s.sx, s.sz) < 1.2;
        this.add(b);
      }
      for (const m of d.movers) {
        const box: Box = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, g: m.g ?? 'w', on: true, surf: 'wood', narrow: false, stamp: 0 };
        const st: MoverState = { m, p: [...m.a] as V3, d: [0, 0, 0], t: 0, dir: 1, wait: 0, box, ang: m.circle?.phase ?? 0 };
        box.mv = st; this.movers.push(st); this.mById[m.id] = st; this.place(st);
      }
      for (const c of d.climbs) { const o = { ...c, on: true }; this.climbs.push(o); if (c.when) this.conds.push({ when: c.when, o }); }
      for (const w of d.wires) { const o = { ...w, on: true }; this.wires.push(o); if (w.when) this.conds.push({ when: w.when, o }); }
    }
  }
  private add(b: Box) {
    this.boxes.push(b); if (b.when) this.conds.push({ when: b.when, o: b });
    // Индексируем охватывающий прямоугольник. Точные проверки идут в осях дома.
    const m=b.frame, px=m?Math.abs(m.s)*(b.z1-b.z0)/2:0, pz=m?Math.abs(m.s)*(b.x1-b.x0)/2:0;
    for (let ix = Math.floor((b.x0-px) / GC); ix <= Math.floor((b.x1+px) / GC); ix++) for (let iz = Math.floor((b.z0-pz) / GC); iz <= Math.floor((b.z1+pz) / GC); iz++) {
      const k = key(ix, iz); let l = this.grid.get(k); if (!l) this.grid.set(k, (l = [])); l.push(b);
    }
  }
  /** Пересчитать, какие условные блоки (двери, ворота, мостики) сейчас существуют. */
  refresh(flags: Record<string, any>) { for (const c of this.conds) c.o.on = evalExpr(c.when, flags); }
  private place(st: MoverState) {
    const { m, p, box } = st;
    if (m.circle) { const c = m.circle; p[0] = c.c[0] + Math.sin(st.ang) * c.r; p[1] = c.c[1] - Math.cos(st.ang) * c.r; p[2] = c.c[2]; }
    box.x0 = p[0] - m.s[0] / 2; box.x1 = p[0] + m.s[0] / 2; box.y0 = p[1]; box.y1 = p[1] + m.s[1]; box.z0 = p[2] - m.s[2] / 2; box.z1 = p[2] + m.s[2] / 2;
  }
  stepMovers(dt: number, flags: Record<string, any>) {
    for (const st of this.movers) {
      const { m, p } = st; const ox = p[0], oy = p[1], oz = p[2]; const on = evalExpr(m.when, flags);
      if (m.circle) { if (on) st.ang += m.speed * dt; }
      else {
        const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1], m.b[2] - m.a[2]) || 1;
        if (m.loop) {
          if (on) { if (st.wait > 0) st.wait -= dt; else { st.t += (st.dir * m.speed * dt) / L; if (st.t >= 1) { st.t = 1; st.dir = -1; st.wait = 3; } else if (st.t <= 0) { st.t = 0; st.dir = 1; st.wait = 3; } } }
        } else st.t = Math.max(0, Math.min(1, st.t + ((on ? 1 : -1) * m.speed * dt) / L));
        for (let i = 0; i < 3; i++) p[i] = m.a[i] + (m.b[i] - m.a[i]) * st.t;
      }
      this.place(st); st.d[0] = p[0] - ox; st.d[1] = p[1] - oy; st.d[2] = p[2] - oz;
    }
  }
  /** Высота земли: 0 на суше, глубоко под водой и за краем города. */
  groundY(x: number, z: number): number {
    for (const d of this.ds) {
      const lx = x - d.def.ox, lz = z - d.def.oz;
      if (lx >= 0 && lz >= 0 && lx < CELL * N && lz < CELL * N) return d.cells[Math.floor(lz / CELL)][Math.floor(lx / CELL)] === '~' ? -6 : 0;
    }
    return -60;
  }
  cellAt(x: number, z: number): string { for (const d of this.ds) { const lx = x - d.def.ox, lz = z - d.def.oz; if (lx >= 0 && lz >= 0 && lx < CELL * N && lz < CELL * N) return d.cells[Math.floor(lz / CELL)][Math.floor(lx / CELL)]; } return ' '; }
  districtAt(x: number, z: number): number { for (const d of this.ds) { const lx = x - d.def.ox, lz = z - d.def.oz; if (lx >= 0 && lz >= 0 && lx < CELL * N && lz < CELL * N) return d.def.id; } return 0; }
  private q: Box[] = [];
  near(x: number, z: number, r: number): Box[] {
    const out = this.q; out.length = 0; const st = ++this.stamp;
    for (let ix = Math.floor((x - r) / GC); ix <= Math.floor((x + r) / GC); ix++) for (let iz = Math.floor((z - r) / GC); iz <= Math.floor((z + r) / GC); iz++) {
      const l = this.grid.get(key(ix, iz)); if (!l) continue;
      for (const b of l) if (b.stamp !== st && b.on) { b.stamp = st; out.push(b); }
    }
    for (const m of this.movers) { const b = m.box; if (b.x1 > x - r - 1 && b.x0 < x + r + 1 && b.z1 > z - r - 1 && b.z0 < z + r + 1) out.push(b); }
    return out;
  }
  static localX(b:Box,x:number,z:number){const m=b.frame;return m?m.x+(x-m.x)*m.c-(z-m.z)*m.s:x;}
  static localZ(b:Box,x:number,z:number){const m=b.frame;return m?m.z+(x-m.x)*m.s+(z-m.z)*m.c:z;}
  static top(b: Box, x: number, z: number): number {
    if (!b.gable) return b.y1;
    const g = b.gable, c = b.core ?? b; const span = g.axis === 'x' ? c.z1 - c.z0 : c.x1 - c.x0; const dd = g.axis === 'x' ? Math.abs(z - (c.z0 + c.z1) / 2) : Math.abs(x - (c.x0 + c.x1) / 2);
    return b.y0 + g.rh * (1 - (2 * Math.min(dd, span / 2 + EAVE)) / span);
  }
  /** Самая высокая опора под точкой, на которую можно встать с высоты ног feet (с запасом up). */
  support(who: Who, x: number, z: number, r: number, feet: number, up: number, out: Support): Support {
    out.y = this.groundY(x, z); out.box = null; out.wire = false; const e = r * 0.5; const lim = feet + up;
    for (const b of this.near(x, z, r)) {
      if (b.g === 'm' || (b.g === 'c' && who !== 'cat')) continue;
      const u=World.localX(b,x,z),v=World.localZ(b,x,z);
      if (u < b.x0 - e || u > b.x1 + e || v < b.z0 - e || v > b.z1 + e) continue;
      const t = World.top(b, u, v); if (t <= lim && t > out.y) { out.y = t; out.box = b; }
    }
    if (who === 'cat') for (const w of this.wires) {
      if (!w.on) continue;
      const ax = w.a[0], az = w.a[2], bx = w.b[0], bz = w.b[2]; const dx = bx - ax, dz = bz - az; const L2 = dx * dx + dz * dz;
      let t = ((x - ax) * dx + (z - az) * dz) / L2; if (t < -0.02 || t > 1.02) continue; t = Math.max(0, Math.min(1, t));
      const px = ax + dx * t - x, pz = az + dz * t - z; if (px * px + pz * pz > 0.16) continue;
      const y = w.a[1] + (w.b[1] - w.a[1]) * t; if (y <= lim && y > out.y) { out.y = y; out.box = null; out.wire = true; }
    }
    return out;
  }
  /** Вытолкнуть цилиндр из стен. Возвращает true, если упёрся; в b.hit — блок и нормаль. */
  lateral(b: Body, up: number): boolean {
    let any = false; b.hit = null;
    for (let it = 0; it < 2; it++) for (const s of this.near(b.x, b.z, b.r + 0.1)) {
      if (s.g === 'm' && b.who !== 'mira') continue;
      if (s.gable) { if (this.roofPush(b, s)) any = true; continue; }
      // Узкие опоры кота для Миры — преграда: встать на них она не может, пройти сквозь них тоже.
      if (s.y1 <= b.y + (s.g === 'c' && b.who !== 'cat' ? 0 : up) || s.y0 >= b.y + b.h) continue;
      const x=World.localX(s,b.x,b.z),z=World.localZ(s,b.x,b.z);
      let dx=x-Math.max(s.x0,Math.min(s.x1,x)),dz=z-Math.max(s.z0,Math.min(s.z1,z));
      const d2=dx*dx+dz*dz;
      if(d2>=b.r*b.r)continue;
      let depth=b.r;
      if(d2>1e-9){const d=Math.sqrt(d2);dx/=d;dz/=d;depth-=d;}
      else {
        const l=x-s.x0,rr=s.x1-x,n=z-s.z0,f=s.z1-z,m=Math.min(l,rr,n,f);
        dx=m===l?-1:m===rr?1:0; dz=dx?0:m===n?-1:1;depth+=m;
      }
      if(s.frame){const {c,s:q}=s.frame;[dx,dz]=[dx*c+dz*q,dz*c-dx*q];}
      b.x+=dx*depth;b.z+=dz*depth;
      any = true; if (!b.hit || s.y1 < b.hit.y1) { b.hit = s; b.hnx = dx; b.hnz = dz; }
    }
    return any;
  }
  /** Двускатная крыша сбоку: кто оказался внутри ската (шагнул с соседней крыши или в торец), того выносит наружу. */
  private roofPush(b: Body, s: Box): boolean {
    const c = s.core!, g = s.gable!; const u = World.localX(s, b.x, b.z), v = World.localZ(s, b.x, b.z);
    if (u <= c.x0 || u >= c.x1 || v <= c.z0 || v >= c.z1 || b.y + b.h <= s.y0) return false;
    const lift = b.y + 0.45; if (World.top(s, u, v) <= lift) return false;
    const ax = g.axis === 'x'; const mid = ax ? (c.z0 + c.z1) / 2 : (c.x0 + c.x1) / 2, half = (ax ? c.z1 - c.z0 : c.x1 - c.x0) / 2; const a = (ax ? v : u) - mid;
    const need = Math.min(half + b.r, half * (1 - (lift - s.y0) / g.rh)); const across = need - Math.abs(a);
    const t = ax ? u : v, t0 = ax ? c.x0 : c.z0, t1 = ax ? c.x1 : c.z1; const along = Math.min(t - t0, t1 - t) + b.r;
    let dx = 0, dz = 0, depth = 0;
    if (across <= along) { depth = across; const sg = a < 0 ? -1 : 1; if (ax) dz = sg; else dx = sg; } else { depth = along; const sg = t - t0 < t1 - t ? -1 : 1; if (ax) dx = sg; else dz = sg; }
    if (s.frame) { const { c: co, s: q } = s.frame; [dx, dz] = [dx * co + dz * q, dz * co - dx * q]; }
    b.x += dx * depth; b.z += dz * depth; if (!b.hit) { b.hit = s; b.hnx = dx; b.hnz = dz; } return true;
  }
  /** Свободно ли место для героя в точке (нет стен на уровне тела). */
  free(who: Who, x: number, y: number, z: number, r: number, h: number): boolean {
    for (const s of this.near(x, z, r + 0.1)) {
      if (s.gable || (s.g === 'm' && who !== 'mira')) continue;
      if (s.y1 <= y + 0.05 || s.y0 >= y + h) continue;
      const u=World.localX(s,x,z),v=World.localZ(s,x,z);
      const cx=Math.max(s.x0,Math.min(s.x1,u)),cz=Math.max(s.z0,Math.min(s.z1,v));
      if((u-cx)**2+(v-cz)**2<r*r*.9)return false;
    }
    return true;
  }
  private sup: Support = { y: 0, box: null, wire: false };
  /** Один шаг движения тела: стены, потолок, опора, пружинящие навесы. С любого края, карниза и провода можно сорваться. Возвращает скорость удара о землю (0, если не приземлился). */
  move(b: Body, dt: number): number {
    const wasG = b.ground; const up = wasG ? (b.who === 'cat' ? 0.4 : 0.45) : (b.who==='cat'?.08:.22);
    if (wasG && b.gbox?.mv) { const d = b.gbox.mv.d; b.x += d[0]; b.y += d[1]; b.z += d[2]; }
    b.x += b.vx * dt; b.z += b.vz * dt;
    this.lateral(b, up);
    b.vy -= G * dt; const lim = b.who === 'mira' ? -7.5 : -24; if (b.vy < lim) b.vy = lim;
    let ny = b.y + b.vy * dt;
    if (b.vy > 0) {
      const e = b.r * 0.5;
      for (const s of this.near(b.x, b.z, b.r)) {
        if (s.g === 'm' && b.who !== 'mira') continue;
        const x=World.localX(s,b.x,b.z),z=World.localZ(s,b.x,b.z);
        // Край узкой опоры не сбивает прыжок: тело огибает его сбоку и приземляется сверху.
        const m = s.g === 'c' ? -0.12 : e;
        if (x < s.x0 - m || x > s.x1 + m || z < s.z0 - m || z > s.z1 + m) continue;
        let low = s.y0;
        if (s.gable) { const c = s.core!; if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) continue; low = World.top(s, x, z) - EAVE_T; }
        if (low >= b.y + b.h - 0.05 && low <= ny + b.h) { ny = low - b.h; b.vy = 0; }
      }
    }
    const s = this.support(b.who, b.x, b.z, b.r, b.y, up, this.sup);
    let impact = 0;
    if (b.vy <= 0 && (ny <= s.y || (wasG && s.y >= b.y - 0.45))) {
      if (!wasG) impact = -b.vy;
      b.y = s.y; b.ground = true; b.gbox = s.box; b.gwire = s.wire;
      if (s.box?.bounce && b.vy < -3) { b.vy = 13.5; b.ground = false; impact = -1; } else b.vy = 0;
    } else { b.y = ny; b.ground = false; b.gbox = null; b.gwire = false; }
    return impact;
  }
}
