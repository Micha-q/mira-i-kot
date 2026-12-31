// Выгрузка плана районов для картинки сверху: TOPMAP=/tmp/map.json npx vitest run tests/unit/topmap.test.ts, затем python3 tools/topmap.py
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { world } from '../../content/world';
import { CLEAR } from '../../content/clear';
it.runIf(!!process.env.TOPMAP)('план районов выгружен', () => {
  const ds = world();
  writeFileSync(process.env.TOPMAP!, JSON.stringify(ds.map((d) => ({ id: d.def.id, ox: d.def.ox, oz: d.def.oz, cells: d.cells.map((r) => r.join('')), map: d.def.map,
    blds: d.blds.map((b) => ({ x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, h: b.h, a: b.angle ?? 0, n: b.name, s: b.def.style, fill: !!(b as any).fill, kit: (b as any).kit?.[0], look: b.plan?.look, col: b.def.col, front: (b as any).front, roof: b.def.roof })),
    clear: CLEAR[d.def.id], ents: d.ents.filter((e) => e.t !== 'prop' && e.t !== 'walker').map((e) => [e.t, e.p[0], e.p[2], e.p[1]]), climbs: d.climbs.map((c) => [c.x, c.z]), wires: d.wires.map((w) => [w.a[0], w.a[2], w.b[0], w.b[2], w.kind]), places: (d as any).places ?? [],
    decor: d.decor.filter((e) => e.k === 'tree' || e.k === 'car').map((e) => [e.k, e.x, e.z]) }))));
});
