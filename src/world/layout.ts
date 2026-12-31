// Превращает описание района (карта из символов + список объектов) в данные мира:
// здания, твёрдые тела, лестницы, провода, механизмы и интерактивные предметы.
import { CELL, N, type BDef, type Bld, type Climb, type DDef, type District, type DObj, type Ent, type Mover, type Opening, type P, type Side, type Solid, type V3, type Wire, type WhoReq, type Zone } from './defs';

import {addShape} from './shapes';
export const GROUND_CH = '.=,~:_#';
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const isB = (c: string) => (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z');
const isAnchor = (c: string) => c >= 'a' && c <= 'z';

export function sideInfo(b: Bld, side: Side) {
  const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
  switch (side) {
    case 'N': return { x: cx, z: b.z0, nx: 0, nz: -1, ax: 1, az: 0, len: b.x1 - b.x0 };
    case 'S': return { x: cx, z: b.z1, nx: 0, nz: 1, ax: 1, az: 0, len: b.x1 - b.x0 };
    case 'W': return { x: b.x0, z: cz, nx: -1, nz: 0, ax: 0, az: 1, len: b.z1 - b.z0 };
    default: return { x: b.x1, z: cz, nx: 1, nz: 0, ax: 0, az: 1, len: b.z1 - b.z0 };
  }
}

export function compileDistrict(def: DDef): District {
  const { ox, oz } = def;
  if (def.map.length !== N) throw new Error(`Район ${def.id}: в карте ${def.map.length} строк`);
  const cells: string[][] = [];
  const anchors: Record<string, [number, number]> = {};
  const raw = def.map.map((row, r) => { if (row.length !== N) throw new Error(`Район ${def.id}: строка ${r} длиной ${row.length}`); return row.split(''); });
  for (let r = 0; r < N; r++) {
    cells.push([]);
    for (let c = 0; c < N; c++) {
      const ch = raw[r][c];
      if (isAnchor(ch)) {
        if (anchors[ch]) throw new Error(`Район ${def.id}: якорь ${ch} повторяется`);
        anchors[ch] = [ox + c * CELL + CELL / 2, oz + r * CELL + CELL / 2];
        cells[r].push(def.ground?.[ch] ?? '.');
      } else if (isB(ch)) cells[r].push('B');
      else if (GROUND_CH.includes(ch)) cells[r].push(ch);
      else throw new Error(`Район ${def.id}: символ «${ch}» в ${c},${r}`);
    }
  }
  // --- здания ---
  const blds: Bld[] = []; const byName: Record<string, Bld> = {};
  const used = raw.map((row) => row.map(() => false));
  const bAt = (c: number, r: number) => c >= 0 && r >= 0 && c < N && r < N && isB(raw[r][c]);
  const mk = (ch: string, c0: number, r0: number, c1: number, r1: number) => {
    const named = ch >= 'A';
    const bd: BDef = named ? def.b[ch] : { h: Number(ch) * 2 };
    if (!bd) throw new Error(`Район ${def.id}: здание ${ch} не описано`);
    const ins = bd.inset ?? 1.5;
    let allN = true, allS = true, allW = true, allE = true;
    for (let c = c0; c <= c1; c++) { if (!bAt(c, r0 - 1)) allN = false; if (!bAt(c, r1 + 1)) allS = false; }
    for (let r = r0; r <= r1; r++) { if (!bAt(c0 - 1, r)) allW = false; if (!bAt(c1 + 1, r)) allE = false; }
    const force = bd.inset !== undefined;
    const b: Bld = {
      name: named ? ch : undefined, d: def.id, def: bd, h: bd.h, seed: def.seed * 1000 + r0 * 20 + c0,
      x0: ox + c0 * CELL + (bd.ins ? bd.ins[0] : allW && !force ? 0 : ins), x1: ox + (c1 + 1) * CELL - (bd.ins ? bd.ins[2] : allE && !force ? 0 : ins),
      z0: oz + r0 * CELL + (bd.ins ? bd.ins[1] : allN && !force ? 0 : ins), z1: oz + (r1 + 1) * CELL - (bd.ins ? bd.ins[3] : allS && !force ? 0 : ins),
    };
    blds.push(b); if (named) byName[ch] = b;
  };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const ch = raw[r][c]; if (!isB(ch) || used[r][c]) continue;
    let c1 = c, r1 = r;
    if (ch >= 'A') {
      for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) if (raw[rr][cc] === ch) { c1 = Math.max(c1, cc); r1 = Math.max(r1, rr); }
      for (let rr = r; rr <= r1; rr++) for (let cc = c; cc <= c1; cc++) { if (raw[rr][cc] !== ch) throw new Error(`Район ${def.id}: здание ${ch} не прямоугольное`); used[rr][cc] = true; }
    } else {
      while (c1 + 1 < N && raw[r][c1 + 1] === ch && !used[r][c1 + 1] && c1 - c < 3) c1++;
      outer: while (r1 + 1 < N && r1 - r < 2) { for (let cc = c; cc <= c1; cc++) if (raw[r1 + 1][cc] !== ch || used[r1 + 1][cc]) break outer; r1++; }
      for (let rr = r; rr <= r1; rr++) for (let cc = c; cc <= c1; cc++) used[rr][cc] = true;
    }
    mk(ch, c, r, c1, r1);
  }

  const solids: Solid[] = [], climbs: Climb[] = [], wires: Wire[] = [], movers: Mover[] = [], ents: Ent[] = [], zones: Zone[] = [], keeps: number[][] = [];
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, extra: Partial<Solid> = {}) => {
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01 || z1 - z0 < 0.01) return;
    solids.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, sx: x1 - x0, sy: y1 - y0, sz: z1 - z0, ...extra });
  };
  // --- твёрдые тела зданий ---
  const T = 0.4;
  for (const b of blds) {
    const bd = b.def;
    const style = bd.style ?? def.style ?? 'house';
    const roof = bd.roof ?? (style === 'old' ? 'gable' : 'flat');
    if (!bd.hollow) {
      box(b.x0, 0, b.z0, b.x1, b.h, b.z1, { surf: 'roof', vis: 'bld' });
    } else {
      const H = bd.hollow === true ? b.h : bd.hollow;
      const ops = bd.open ?? [];
      for (const side of ['N', 'S', 'W', 'E'] as Side[]) {
        const si = sideInfo(b, side);
        const list = ops.filter((o) => o.side === side).map((o) => ({ o, t: o.off ?? 0, w: o.w ?? (o.hole ? 0.7 : 1.5) })).sort((a, c) => a.t - c.t);
        // стена — это прямоугольник вдоль стороны, толщиной T внутрь
        const seg = (t0: number, t1: number, y0: number, y1: number, extra: Partial<Solid> = {}) => {
          if (t1 - t0 < 0.01 || y1 - y0 < 0.01) return;
          const a0 = si.x + si.ax * t0 - (si.nx > 0 ? T : 0) * Math.abs(si.nx), a1 = si.x + si.ax * t1 + (si.nx < 0 ? T : 0) * Math.abs(si.nx);
          const c0 = si.z + si.az * t0 - (si.nz > 0 ? T : 0) * Math.abs(si.nz), c1 = si.z + si.az * t1 + (si.nz < 0 ? T : 0) * Math.abs(si.nz);
          box(Math.min(a0, a1), y0, Math.min(c0, c1), Math.max(a0, a1), y1, Math.max(c0, c1), { vis: bd.glass ? 'glass' : 'wall', ...extra });
        };
        let cur = -si.len / 2;
        for (const { o, t, w } of list) {
          seg(cur, t - w / 2, 0, H);
          if (o.hole) {
            const y = o.y ?? 0;
            seg(t - w / 2, t + w / 2, 0, y); seg(t - w / 2, t + w / 2, y + (o.clearance ?? .62), H);
            if (o.open) seg(t - w / 2, t + w / 2, y, y + (o.clearance ?? .62), { when: '!' + o.open, vis: 'shutter' });
          } else {
            seg(t - w / 2, t + w / 2, 2.25, H);
            if (o.open) seg(t - w / 2, t + w / 2, 0, 2.25, { when: '!' + o.open, vis: 'door' });
          }
          cur = t + w / 2;
        }
        seg(cur, si.len / 2, 0, H);
      }
      box(b.x0, H - 0.3, b.z0, b.x1, H, b.z1, { surf: 'roof', vis: bd.glass ? 'glass' : 'ceil' });
      if (H < b.h) box(b.x0, H, b.z0, b.x1, b.h, b.z1, { surf: 'roof', vis: 'bld' });
    }
    if (roof === 'gable') {
      const axis = b.x1 - b.x0 >= b.z1 - b.z0 ? 'x' : 'z';
      const span = axis === 'x' ? b.z1 - b.z0 : b.x1 - b.x0;
      solids.push({ x: (b.x0 + b.x1) / 2, y: b.h, z: (b.z0 + b.z1) / 2, sx: b.x1 - b.x0, sy: 0, sz: b.z1 - b.z0, gable: { rh: Math.min(3.2, span * 0.28), axis }, surf: 'tile', vis: 'none' });
    }
  }

  // --- разбор объектов ---
  const loc = (p: P | undefined, o?: DObj): V3 => {
    if (p === undefined) throw new Error(`Район ${def.id}: у объекта ${o?.t}/${o?.id} нет места`);
    if (typeof p === 'string') { const a = anchors[p]; if (!a) throw new Error(`Район ${def.id}: нет якоря ${p}`); return [a[0], 0, a[1]]; }
    return [ox + p[0], p[2] ?? 0, oz + p[1]];
  };
  const bld = (n: string) => { const b = byName[n]; if (!b) throw new Error(`Район ${def.id}: нет здания ${n}`); return b; };
  /** Место объекта и нормаль (для настенных). */
  const place = (o: DObj): { p: V3; nx: number; nz: number } => {
    if (o.on && o.side) {
      const b = bld(o.on), si = sideInfo(b, o.side), t = (o.off as number) ?? 0, out = o.out ?? 0;
      return { p: [si.x + si.ax * t + si.nx * out, o.y ?? 0, si.z + si.az * t + si.nz * out], nx: si.nx, nz: si.nz };
    }
    if (o.on) { const b = bld(o.on), f = (o.off as [number, number]) ?? [0, 0]; return { p: [(b.x0 + b.x1) / 2 + f[0], b.h + (o.y ?? 0), (b.z0 + b.z1) / 2 + f[1]], nx: 0, nz: 1 }; }
    if (o.in) { const b = bld(o.in), f = (o.off as [number, number]) ?? [0, 0]; return { p: [(b.x0 + b.x1) / 2 + f[0], o.y ?? 0, (b.z0 + b.z1) / 2 + f[1]], nx: 0, nz: 1 }; }
    const p = loc(o.at, o), f = (o.off as [number, number]) ?? [0, 0];
    return { p: [p[0] + f[0], (o.y ?? 0) + p[1], p[2] + f[1]], nx: 0, nz: 1 };
  };
  let auto = 0;
  const ent = (o: DObj, p: V3, who: WhoReq = 'any', yaw = 0): Ent => {
    const e: Ent = { t: o.t, id: o.id ?? (o.t === 'biglight' ? `biglight${o.n}` : `${o.t}${def.id}_${auto++}`), d: def.id, p, who: (o.who as WhoReq) ?? who, o, yaw: o.yaw ?? yaw };
    ents.push(e); return e;
  };
  const yawOf = (nx: number, nz: number) => Math.atan2(nx, nz);

  for (const o of def.objs) {
    const t = o.t;
    if (t === 'box') {
      const { p } = place(o); const s = o.s as V3;
      box(p[0] - s[0] / 2, p[1], p[2] - s[2] / 2, p[0] + s[0] / 2, p[1] + s[1], p[2] + s[2] / 2, { g: o.g, when: o.when, col: o.col ?? 0xb08a5a, vis: o.vis ?? 'box', surf: o.surf, bounce: o.bounce, lid: o.lid ? [ox + o.lid[0], oz + o.lid[1], ox + o.lid[2], oz + o.lid[3], o.lid[4], o.lid[5]] : undefined });
    } else if (t === 'steps') {
      const { p } = place(o); const hs = o.hs as number[]; const dir = (o.dir ?? 'E') as Side; const w = o.w ?? 1.2;
      const dx = dir === 'E' ? 1 : dir === 'W' ? -1 : 0, dz = dir === 'S' ? 1 : dir === 'N' ? -1 : 0;
      hs.forEach((h, i) => { const x = p[0] + dx * i * 1.1, z = p[2] + dz * i * 1.1; box(x - w / 2, p[1], z - w / 2, x + w / 2, p[1] + h, z + w / 2, { col: o.col ?? 0xb98d55, vis: 'crate', surf: 'wood' }); });
    } else if (t === 'ladder' || t === 'pipe' || t === 'ivy') {
      const b = bld(o.on!), si = sideInfo(b, o.side!), tt = (o.off as number) ?? 0;
      climbs.push({ x: si.x + si.ax * tt, z: si.z + si.az * tt, y0: o.y0 ?? 0, y1: o.y1 ?? b.h, nx: si.nx, nz: si.nz, who: t === 'ivy' ? 'cat' : 'mira', when: o.when, kind: t, d: def.id });
      // горшок, из которого растёт плющ на крыше или балконе, твёрдый
      if (t === 'ivy' && (o.y0 ?? 0) >= 0.3 && !o.when) { const cx = si.x + si.ax * tt + si.nx * 0.2, cz = si.z + si.az * tt + si.nz * 0.2; box(cx - 0.18, o.y0, cz - 0.18, cx + 0.18, o.y0 + 0.31, cz + 0.18, { vis: 'none', surf: 'stone' }); }
    } else if (t === 'climb') { // свободная лестница: at, y0, y1, face (сторона, куда смотрит)
      const { p } = place(o); const f = (o.face ?? 'S') as Side;
      climbs.push({ x: p[0], z: p[2], y0: o.y0 ?? 0, y1: o.y1, nx: f === 'E' ? 1 : f === 'W' ? -1 : 0, nz: f === 'S' ? 1 : f === 'N' ? -1 : 0, who: o.who ?? 'mira', when: o.when, kind: o.kind ?? 'ladder', d: def.id });
    } else if (t === 'wire') {
      let a: V3, b: V3;
      if (o.from) {
        const A = bld(o.from), B = bld(o.to);
        const cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
        const ax = cl((B.x0 + B.x1) / 2, A.x0 + 0.4, A.x1 - 0.4), az = cl((B.z0 + B.z1) / 2, A.z0 + 0.4, A.z1 - 0.4);
        const bx = cl(ax, B.x0 + 0.4, B.x1 - 0.4), bz = cl(az, B.z0 + 0.4, B.z1 - 0.4);
        a = [ax, A.h, az]; b = [bx, B.h, bz];
      } else { a = loc(o.a); b = loc(o.b); }
      wires.push({ a, b, kind: o.kind ?? 'wire', when: o.when, d: def.id });
    } else if (t === 'cornice') {
      const b = bld(o.on!), si = sideInfo(b, o.side!); const y = o.y ?? 1.4; const w = o.w ?? 0.45;
      const t0 = o.from ?? -si.len / 2 - (o.ext ?? 0), t1 = o.to ?? si.len / 2 + (o.ext ?? 0);
      const xa = si.x + si.ax * t0, xb = si.x + si.ax * t1, za = si.z + si.az * t0, zb = si.z + si.az * t1;
      box(Math.min(xa, xb, xa + si.nx * w, xb + si.nx * w), y - 0.12, Math.min(za, zb, za + si.nz * w, zb + si.nz * w), Math.max(xa, xb, xa + si.nx * w, xb + si.nx * w), y, Math.max(za, zb, za + si.nz * w, zb + si.nz * w), { g: o.g ?? 'c', col: o.col ?? 0xd9d2c4, vis: 'box', surf: 'stone', when: o.when });
    } else if (t === 'awning') {
      const b = bld(o.on!), si = sideInfo(b, o.side!); const y = o.y ?? 2.6; const w = o.w ?? 4, dpt = o.dp ?? 1.6, tt = (o.off as number) ?? 0;
      const xa = si.x + si.ax * (tt - w / 2), xb = si.x + si.ax * (tt + w / 2) + si.nx * dpt, za = si.z + si.az * (tt - w / 2), zb = si.z + si.az * (tt + w / 2) + si.nz * dpt;
      box(Math.min(xa, xb), y - 0.15, Math.min(za, zb), Math.max(xa, xb), y, Math.max(za, zb), { col: o.col ?? 0xd9534f, vis: 'awning', surf: 'cloth', bounce: o.bounce, when: o.when });
    } else if (t === 'fence' || t === 'gate') {
      const a = loc(o.a), b = loc(o.b); const h = o.h ?? 2.2; const th = o.th ?? 0.3;
      const x0 = Math.min(a[0], b[0]) - th / 2, x1 = Math.max(a[0], b[0]) + th / 2, z0 = Math.min(a[2], b[2]) - th / 2, z1 = Math.max(a[2], b[2]) + th / 2;
      const extra: Partial<Solid> = { col: o.col ?? (t === 'gate' ? 0x4d6a8a : 0x8a6a4a), vis: o.vis ?? t, when: t === 'gate' ? '!' + o.open : o.when, surf: 'wood' };
      if (o.gap !== undefined) { // лаз для кота: доля длины
        const alongX = x1 - x0 > z1 - z0; const L = alongX ? x1 - x0 : z1 - z0; const g0 = L * o.gap - 0.35, g1 = L * o.gap + 0.35;
        if (alongX) { box(x0, 0, z0, x0 + g0, h, z1, extra); box(x0 + g1, 0, z0, x1, h, z1, extra); box(x0 + g0, 0.62, z0, x0 + g1, h, z1, extra); }
        else { box(x0, 0, z0, x1, h, z0 + g0, extra); box(x0, 0, z0 + g1, x1, h, z1, extra); box(x0, 0.62, z0 + g0, x1, h, z0 + g1, extra); }
      } else box(x0, o.y0 ?? 0, z0, x1, h, z1, extra);
    } else if (t === 'mover' || t === 'lift') {
      const { p } = place(o); const s = (o.s ?? [2.4, 0.3, 2.4]) as V3;
      const a: V3 = [p[0], o.y0 ?? p[1], p[2]];
      const b: V3 = o.to ? (() => { const q = loc(o.to); return [q[0], o.to.length > 2 ? q[1] : a[1], q[2]] as V3; })() : [p[0], o.y1, p[2]];
      movers.push({ id: o.id!, a, b, s, when: o.when, speed: o.speed ?? 2, col: o.col ?? 0x8f6b3d, look: o.look ?? 'platform', g: o.g ?? (o.ride === 'cat' ? 'c' : undefined), ride: o.ride, loop: o.loop, d: def.id });
    } else if (t === 'wheel') {
      const { p } = place(o); const r = o.r ?? 9, n = o.n ?? 8;
      const c: V3 = [p[0], r + 2.2, p[2]];
      for (let i = 0; i < n; i++) movers.push({ id: `${o.id}_${i}`, a: c, b: c, s: [2.2, 0.3, 2.2], when: o.when, speed: o.speed ?? 0.25, col: [0xe85d4a, 0xf2b63c, 0x4aa3df, 0x6cc070][i % 4], look: 'cabin', g: 'c', ride: 'cat', d: def.id, circle: { c, r, phase: (i / n) * Math.PI * 2 } });
      ent({ ...o, t: 'wheelvis' }, c);
    } else if (t === 'keep') {
      const a = loc(o.a), b = loc(o.b); keeps.push([Math.min(a[0], b[0]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[2], b[2])]);
    } else if (t === 'zone') {
      const a = loc(o.a), b = loc(o.b); zones.push({ x0: Math.min(a[0], b[0]), z0: Math.min(a[2], b[2]), x1: Math.max(a[0], b[0]), z1: Math.max(a[2], b[2]), open: o.open });
    } else if (t === 'push') {
      const { p } = place(o); const q = loc(o.to); const s = (o.s ?? [1.4, 1.2, 1.4]) as V3;
      movers.push({ id: o.id!, a: [p[0], p[1], p[2]], b: [q[0], p[1], q[2]], s, when: o.id!, speed: 1.6, col: o.col ?? 0xc79a5b, look: o.look ?? 'crate', d: def.id });
      ent(o, [p[0], p[1], p[2]], 'mira');
    } else if (t === 'prop') {
      const { p, nx, nz } = place(o); ent(o, p, 'any', o.side ? yawOf(nx, nz) : 0);
      const cs = PROP_COL[o.k as string];
      if (cs) addShape(solids,o.k,p[0],p[1],p[2],o.yaw??(o.side?yawOf(nx,nz):0),cs,'sedan',o.when);
    } else {
      // интерактивные предметы: lever, hold, plate, latch, item, knock, slot, npc, spark, photo, pick, nap, tram, biglight, trail, pot, ball, hide
      const { p, nx, nz } = place(o);
      const who: WhoReq = t === 'hold' || t === 'item' || t === 'slot' || t === 'photo' ? 'mira' : t === 'latch' || t === 'knock' || t === 'nap' || t === 'pot' ? 'cat' : 'any';
      const e = ent(o, p, who, o.side ? yawOf(nx, nz) : 0);
      if (t === 'knock') e.o.toW = loc(o.to);
      if (t === 'trail') e.o.ptsW = (o.pts as P[]).map((q) => loc(q));
    }
  }
  mountEnts(ents, solids);
  return { def, cells, blds, byName, solids, climbs, wires, movers, ents, zones, anchors, decor: [], keeps };
}

const WALL_DEV = new Set(['lever:handle', 'lever:switch', 'latch:switch', 'latch:bolt', 'latch:damper', 'latch:lamp', 'slot:lock']);
const STAND_DEV = new Set(['lever:', 'lever:lever', 'hold', 'plate', 'pot', 'nap', 'slot:box', 'slot:hook', 'latch:bell', 'latch:chime', 'latch:hook', 'latch:mirror', 'latch:flag', 'latch:bud', 'latch:gull']);
/**
 * Крепление предметов: ничто не висит в воздухе. Настенные (выключатели, ручки, задвижки, замки, фонари)
 * прижимаются к ближайшей стене и разворачиваются от неё; если стены рядом нет, получают стойку со щитком.
 * Остальные, если под ними пусто, получают полку на стене или стойку до опоры.
 */
export function mountEnts(ents: Ent[], solids: Solid[]) {
  const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const wallNear = (x: number, y: number, z: number, max: number) => {
    let bd = max, hit: { px: number; pz: number; nx: number; nz: number; d: number } | null = null;
    for (const s of solids) {
      if ((s.g ?? 'w') !== 'w' || s.when || s.gable || s.mover) continue; const y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2; if (y0 > y - 0.2 || y1 < y + 0.2) continue;
      const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; if (x < x0 - max || x > x1 + max || z < z0 - max || z > z1 + max) continue;
      const cx = cl(x, x0, x1), cz = cl(z, z0, z1); const dx = x - cx, dz = z - cz; let d = Math.hypot(dx, dz), nx = 0, nz = 0, px = cx, pz = cz;
      if (d < 1e-6) { const l = x - x0, r = x1 - x, n = z - z0, f = z1 - z, m = Math.min(l, r, n, f); d = m; if (m === l) { nx = -1; px = x0; } else if (m === r) { nx = 1; px = x1; } else if (m === n) { nz = -1; pz = z0; } else { nz = 1; pz = z1; } }
      else {
        // у угла выбираем ту грань, на которой предмет помещается
        const okX = dx !== 0 && s.sz >= 0.5, okZ = dz !== 0 && s.sx >= 0.5; if (!okX && !okZ) continue;
        if (okX && (!okZ || Math.abs(dx) >= Math.abs(dz))) { nx = Math.sign(dx); pz = cl(z, z0 + 0.25, z1 - 0.25); } else { nz = Math.sign(dz); px = cl(x, x0 + 0.25, x1 - 0.25); }
        d = Math.hypot(x - px, z - pz);
      }
      if ((nx ? s.sz : s.sx) < 0.5) continue;
      if (d < bd) { bd = d; hit = { px, pz, nx, nz, d }; }
    }
    return hit;
  };
  for (const e of ents) {
    const key = `${e.t}:${e.o.look ?? ''}`; const wall = WALL_DEV.has(key); if (!wall && !STAND_DEV.has(key) && !STAND_DEV.has(e.t)) continue;
    const [x, y, z] = e.p;
    if (wall) { const h = wallNear(x, y, z, 1.35); if (h) { e.p = [h.px + h.nx * 0.02, y, h.pz + h.nz * 0.02]; e.yaw = Math.atan2(h.nx, h.nz); continue; } }
    let top = 0; for (const s of solids) { if (s.g === 'm' || s.when || s.mover || s.gable) continue; if (Math.abs(x - s.x) > s.sx / 2 + 0.05 || Math.abs(z - s.z) > s.sz / 2 + 0.05) continue; const t = s.y + s.sy / 2; if (t <= y + 0.08 && t > top) top = t; }
    let gap = y - top;
    if (wall) { const need = e.who === 'mira' ? 1.05 : 0.45; if (gap < need - 0.15) { e.p = [x, top + need, z]; gap = need; } e.o.post = gap; e.o.board = true; continue; }
    if (gap <= 0.08) continue;
    if (gap > 1.6) { const h = wallNear(x, y - 0.3, z, 1.1); if (h) { e.yaw = Math.atan2(h.nx, h.nz); e.o.shelf = Math.max(0.2, h.d); continue; } }
    e.o.post = gap;
  }
}

/** Размеры столкновений для декоративных предметов: [ширина, высота, глубина, поверхность]. */
export const PROP_COL: Record<string, [number, number, number, string?] | undefined> = {
  tree: [0.7, 4, 0.7], lamp: [0.3, 4, 0.3, 'metal'], bench: [1.8, 0.48, 0.75], crate: [1, 1, 1], crate2: [1.2, 1.8, 1.2], dumpster: [2, 1.45, 1.2, 'metal'],
  car: [1.9, 1.4, 4.2, 'metal'], stall: [3.2, 2.6, 2.2, 'cloth'], bin: [0.6, 0.9, 0.6, 'metal'], hydrant: [0.4, 0.8, 0.4, 'metal'],
  fountain: [5, 0.7, 5, 'stone'], statue: [1.4, 3.2, 1.4, 'stone'], kiosk: [2.6, 2.8, 2.6, 'metal'], barrel: [0.8, 1, 0.8], table: [1.4, 0.8, 1.4],
  slide: [1.2, 1.6, 3.2, 'metal'], sandbox: [3.4, 0.3, 3.4], swing: [3, 0.2, 0.4, 'metal'], carousel: [2.4, 0.4, 2.4, 'metal'],
  boat: [1.8, 0.7, 4, 'wood'], container: [2.6, 2.9, 6.2, 'metal'], pile: [0.5, 1.6, 0.5], tram: [2.6, 3.1, 9, 'metal'], tramstop: [4, 0.25, 2, 'stone'],
  bush: [0.87,0.72,0.87], flowers: undefined, pole: [0.25, 3.4, 0.25, 'metal'], feeder: [0.3, 1.5, 0.3], sign: [0.2, 2.6, 0.2, 'metal'], bollard: [0.35, 0.8, 0.35, 'stone'],
  sofa: [2.2, 0.8, 0.9, 'cloth'], bed: [1.6, 0.6, 2.2, 'cloth'], shelf: [1.6, 2, 0.5], oven: [2.4, 2.2, 1.6, 'stone'], counter: [3, 1, 0.8], rug: undefined, plant: [0.5, 1, 0.5],
  telescope: [1.6, 2.2, 1.6, 'metal'], bell: [1.35,1.07,1.35,'metal'], crane: [3, 16, 3, 'metal'], rock: [1.6, 1, 1.4, 'stone'], gear: [2.16,.25,2.16,'metal'], well: [1.8, 1, 1.8, 'stone'],
};

export function evalExpr(expr: string | undefined, flags: Record<string, any>): boolean {
  if (!expr) return true;
  for (const or of expr.split('|')) {
    let ok = true;
    for (let tk of or.split('&')) { tk = tk.trim(); const neg = tk.startsWith('!'); if (neg) tk = tk.slice(1); const v = !!flags[tk]; if (v === neg) { ok = false; break; } }
    if (ok) return true;
  }
  return false;
}
