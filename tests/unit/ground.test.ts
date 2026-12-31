// Детали первого этажа обычных домов: набор, разнообразие и твёрдость.
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { World } from '../../src/sim/phys';
import { GD_KINDS, groundKinds } from '../../src/world/dress';
import { sideInfo } from '../../src/world/layout';

const ds = world(), w = new World(ds);
const BLOCK = [0, 10, 60, 70], inBlock = (b: any) => (b.x0 + b.x1) / 2 >= BLOCK[0] && (b.x0 + b.x1) / 2 <= BLOCK[2] && (b.z0 + b.z1) / 2 >= BLOCK[1] && (b.z0 + b.z1) / 2 <= BLOCK[3];
const ordinary = (d: any) => d.blds.filter((b: any) => b.plan?.look && b.plan.y0 === 0);
const news = (b: any) => groundKinds(b).filter((k) => (GD_KINDS as readonly string[]).includes(k));

describe('первый этаж обычных домов', () => {
  it('в наборе девять новых видов деталей, и все они встречаются в образцовом квартале и в каждом районе', () => {
    expect(GD_KINDS.length).toBe(9);
    const blk = new Set(ordinary(ds[0]).filter(inBlock).flatMap(news)); expect([...blk].sort(), 'образцовый квартал').toEqual([...GD_KINDS].sort());
    for (const d of ds) { const all = new Set(ordinary(d).flatMap(news)); expect([...all].sort(), 'район ' + d.def.id).toEqual([...GD_KINDS].sort()); }
  });
  it('у каждого обычного дома на первом этаже 5+ видов деталей, почти у всех — 2+ новых', () => {
    for (const d of ds) { const hs = ordinary(d); expect(hs.length).toBeGreaterThan(40); let few = 0, sum = 0, sumNew = 0;
      for (const b of hs) { const ks = groundKinds(b), nw = news(b); sum += ks.length; sumNew += nw.length; expect(ks.length, `район ${d.def.id}, дом ${b.x0.toFixed(0)},${b.z0.toFixed(0)}: ${ks.join(' ')}`).toBeGreaterThanOrEqual(5); if (nw.length < 2) few++; }
      if (process.env.GROUND) console.log(`район ${d.def.id}: домов ${hs.length}, в среднем видов ${(sum / hs.length).toFixed(1)}, из них новых ${(sumNew / hs.length).toFixed(1)}, меньше двух новых у ${few}`);
      expect(few / hs.length, 'район ' + d.def.id).toBeLessThan(0.06); expect(sum / hs.length).toBeGreaterThan(7); }
  });
  it('соседние жилые дома не получают одинаковый набор новых деталей (у лавок место есть только у двери, их различают витрины)', () => {
    for (const d of ds) { const hs = ordinary(d).filter((b: any) => b.plan.style !== 'shop'); let same = 0, pairs = 0;
      for (let i = 0; i < hs.length; i++) for (let j = i + 1; j < hs.length; j++) { const a = hs[i], b = hs[j]; if (Math.hypot((a.x0 + a.x1 - b.x0 - b.x1) / 2, (a.z0 + a.z1 - b.z0 - b.z1) / 2) > 14) continue; pairs++; const ka = a.plan.sides.flatMap((s: any) => (s.gd ?? []).map((e: any) => e.k)).sort().join(), kb = b.plan.sides.flatMap((s: any) => (s.gd ?? []).map((e: any) => e.k)).sort().join(); if (ka === kb) same++; }
      expect(pairs).toBeGreaterThan(30); expect(same / pairs, 'район ' + d.def.id).toBeLessThan(0.05); }
  });
  it('всё, что выступает из стены, твёрдое: приямок, ведро у крана, люк, перила, ящик, кормушка', () => {
    const AT: Record<string, [number, number, 'mira' | 'cat']> = { well: [0.25, 0.08, 'mira'], tap: [0.3, 0.1, 'mira'], cellar: [0.3, 0.15, 'mira'], rail: [0.4, 0.6, 'mira'], milk: [0.28, 0.34, 'cat'], feeder: [0.28, 1.92, 'cat'] }; let n = 0;
    for (const d of ds) for (const b of ordinary(d)) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, c = Math.cos(b.angle ?? 0), s = Math.sin(b.angle ?? 0);
      for (const fs of b.plan.sides) { const si = sideInfo(b, fs.side); for (const e of fs.gd ?? []) { const at = AT[e.k]; if (!at) continue; const u = si.x + si.ax * e.t + si.nx * at[0] - cx, v = si.z + si.az * e.t + si.nz * at[0] - cz, x = cx + u * c + v * s, z = cz + v * c - u * s; n++;
        expect(w.free(at[2], x, at[1], z, 0.05, 0.1), `${e.k} ${x.toFixed(1)},${z.toFixed(1)} район ${d.def.id}`).toBe(false); } } }
    expect(n).toBeGreaterThan(400);
  });
});
