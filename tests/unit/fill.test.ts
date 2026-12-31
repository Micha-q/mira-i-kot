import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { Sim } from '../../src/sim/sim';
import { world } from '../../content/world';
import { BLOCK, lowThings } from '../../src/world/dress';
import { GROUPS, GSIZE, groupItems } from '../../src/world/groups';

/** Наполнение образцового квартала (ТЗ 3.0, G4): для каждой свободной точки земли — расстояние до ближайшего предмета у земли. */
export function fill(sim: Sim) {
  const d = sim.ds[0], [X0, Z0, X1, Z1] = BLOCK, items = lowThings(d); let n = 0, in2 = 0, in3 = 0, sum = 0, far = 0; const rows: string[] = [];
  const W = X1 - X0, H = Z1 - Z0, ok = new Uint8Array(W * H), seen = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i + 0.5, z = Z0 + j + 0.5, home = x > 22 && x < 38 && z > 22 && z < 38, gy = sim.w.groundY(x, z); if (!home && gy <= 0.35 && sim.w.free('cat', x, gy + 0.02, z, 0.2, 0.3)) ok[j * W + i] = 1; }
  // только места, куда можно дойти от крыльца Миры: полоса за домами на краю района не считается
  const q = [Math.floor(41.5 - Z0) * W + Math.floor(30.5 - X0)]; seen[q[0]] = 1;
  while (q.length) { const c = q.pop()!, i = c % W, j = (c / W) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const k = v * W + u; if (ok[k] && !seen[k]) { seen[k] = 1; q.push(k); } } }
  for (let j = 0; j < H; j++) { let row = ''; for (let i = 0; i < W; i++) {
    if (!seen[j * W + i]) { row += ok[j * W + i] ? ' ' : '#'; continue; } const x = X0 + i + 0.5, z = Z0 + j + 0.5;
    let m = 99; for (const [ix, iz] of items) { const d2 = Math.hypot(ix - x, iz - z); if (d2 < m) m = d2; }
    n++; sum += m; if (m <= 2) in2++; if (m <= 3) in3++; if (m > 5) far++; row += m <= 2 ? '.' : m <= 3 ? ':' : m <= 5 ? 'o' : 'O';
  } rows.push(row); }
  return { n, in2: in2 / n, in3: in3 / n, avg: sum / n, far: far / n, map: rows.join('\n'), groups: d.decor.filter((e) => e.k === 'grp').length };
}

describe('наполнение квартала у дома Миры', () => {
  test('у земли есть на что посмотреть каждые 2–3 метра', () => {
    const sim = new Sim(world()); sim.newGame(); const f = fill(sim);
    if (process.env.FILL) console.log(f.map + `\nточек ${f.n}, групп ${f.groups}, ≤2 м ${(f.in2 * 100).toFixed(1)} %, ≤3 м ${(f.in3 * 100).toFixed(1)} %, в среднем ${f.avg.toFixed(2)} м, дальше 5 м ${(f.far * 100).toFixed(1)} %`);
    expect(f.groups).toBeGreaterThan(50); expect(f.in3, 'доля мест, где предмет не дальше 3 м').toBeGreaterThan(0.9); expect(f.in2).toBeGreaterThan(0.7); expect(f.far, 'пустые места дальше 5 м от всего').toBeLessThan(0.02);
  });
  test('плоские мелочи лежат на ровной земле, а твёрдые группы не перекрывают друг друга и остаются твёрдыми', () => {
    const sim = new Sim(world()); sim.newGame(); let solid = 0; for (const d of sim.ds) { const grp = d.decor.filter((e) => e.k === 'grp');
    for (const e of d.decor) if (e.k === 'mark') expect(sim.w.groundY(e.x, e.z), `плоская мелочь на ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`).toBeLessThan(0.03);
    for (let i = 0; i < grp.length; i++) for (let j = i + 1; j < grp.length; j++) expect(Math.hypot(grp[i].x - grp[j].x, grp[i].z - grp[j].z), 'две группы слиплись').toBeGreaterThan(1.2);
    // в середине самого крупного предмета каждой группы кот стоять не может
    for (const e of grp) { const it = groupItems(e.v!).filter((t) => t.sy >= 0.2).sort((a, b) => b.sx * b.sz - a.sx * a.sz)[0]; if (!it) continue; const c = Math.cos(e.yaw ?? 0), q = Math.sin(e.yaw ?? 0), x = e.x + it.x * c + it.z * q, z = e.z - it.x * q + it.z * c; if (!sim.w.free('cat', x, 0.03, z, 0.05, 0.1)) solid++; else throw new Error(`сквозь предмет ${it.m} можно пройти: ${x.toFixed(2)}, ${z.toFixed(2)}`); }
    }
    expect(solid).toBeGreaterThan(900);
  });
  test('новые предметы не становятся ступенькой на гаражи: туда по-прежнему ведёт только задуманный путь', () => {
    const sim = new Sim(world()); for (const d of sim.ds) { const roofs = d.solids.filter((s) => { const T = s.y + s.sy / 2; return !s.when && s.y - s.sy / 2 < 1.2 && T > 1.72 && T < 2.9 && Math.max(s.sx, s.sz) > 0.9; });
    if (d.def.id === 1) expect(roofs.length).toBeGreaterThan(3);
    for (const e of d.decor) { if (e.k !== 'grp') continue; const top = GROUPS[e.v! >> 1].top; if (top <= 0.12) continue; for (const s of roofs) { const c = Math.cos(s.angle ?? 0), q = Math.sin(s.angle ?? 0), dx = e.x - s.x, dz = e.z - s.z, far = Math.max(Math.abs(dx * c - dz * q) - s.sx / 2, Math.abs(dx * q + dz * c) - s.sz / 2); if (s.y + s.sy / 2 < top + 2.1) expect(far, `${GROUPS[e.v! >> 1].name} у низкой крыши ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`).toBeGreaterThan(2.9); } } }
  });
  test('группы стоят во всех районах, а за пограничными домами предметов нет', () => {
    const sim = new Sim(world()); sim.newGame();
    for (const d of sim.ds) { const { ox, oz } = d.def, grp = d.decor.filter((e) => e.k === 'grp'); expect(grp.length, 'район ' + d.def.id).toBeGreaterThan(150);
      for (const e of grp) { expect(e.x - ox, 'за пограничными домами предметов нет').toBeGreaterThan(3); expect(e.x - ox).toBeLessThan(197); expect(e.z - oz).toBeGreaterThan(3); expect(e.z - oz).toBeLessThan(197); } }
  });
  test('в каждом районе у земли есть на что посмотреть: предмет не дальше 3 м почти везде, где можно ходить', () => {
    const sim = new Sim(world()); sim.newGame();
    for (const d of sim.ds) { const { ox, oz } = d.def, items = lowThings(d), G = 3, W = Math.ceil(200 / G), grid: number[][] = Array.from({ length: W * W }, () => []);
      for (const [x, z] of items) { const i = Math.floor((x - ox) / G), j = Math.floor((z - oz) / G); if (i >= 0 && j >= 0 && i < W && j < W) grid[j * W + i].push(x, z); }
      let n = 0, in3 = 0, far = 0;
      for (let z = oz + 4.5; z < oz + 196; z += 2) for (let x = ox + 4.5; x < ox + 196; x += 2) {
        const ch = d.cells[Math.floor((z - oz) / 10)][Math.floor((x - ox) / 10)]; if (ch !== '.' && ch !== ',' && ch !== ':') continue; const gy = sim.w.groundY(x, z); if (gy > 0.35 || gy < -0.05 || !sim.w.free('cat', x, gy + 0.02, z, 0.2, 0.3)) continue;
        let m = 99; const ci = Math.floor((x - ox) / G), cj = Math.floor((z - oz) / G); for (let j = Math.max(0, cj - 2); j <= Math.min(W - 1, cj + 2); j++) for (let i = Math.max(0, ci - 2); i <= Math.min(W - 1, ci + 2); i++) { const a = grid[j * W + i]; for (let k = 0; k < a.length; k += 2) m = Math.min(m, Math.hypot(a[k] - x, a[k + 1] - z)); }
        n++; if (m <= 3) in3++; if (m > 5) far++;
      }
      if (process.env.FILL) console.log(`район ${d.def.id}: точек ${n}, ≤3 м ${(in3 / n * 100).toFixed(1)} %, дальше 5 м ${(far / n * 100).toFixed(1)} %`);
      expect(n).toBeGreaterThan(1500); expect(in3 / n, 'район ' + d.def.id + ': доля мест, где предмет не дальше 3 м').toBeGreaterThan(0.85); expect(far / n, 'район ' + d.def.id + ': пустые места дальше 5 м от всего').toBeLessThan(0.04);
    }
  });
  test('размеры в таблице групп совпадают с моделями набора', () => {
    const b = readFileSync(new URL('../../public/models.bin', import.meta.url)); const head = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)).toString('utf8'));
    for (const [m, s] of Object.entries(GSIZE)) { expect(head[m], m).toBeTruthy(); for (let i = 0; i < 3; i++) expect(Math.abs(head[m].s[i] - s[i]), m).toBeLessThan(0.011); }
    for (let v = 0; v < GROUPS.length * 2; v++) for (const it of groupItems(v)) { const g = GROUPS[v >> 1]; expect(GSIZE[it.m], it.m).toBeTruthy(); expect(Math.abs(it.x) + it.sx / 2, g.name + ' ' + it.m).toBeLessThanOrEqual(g.w / 2 + 0.08); expect(Math.abs(it.z) + it.sz / 2, g.name + ' ' + it.m).toBeLessThanOrEqual(g.l / 2 + 0.08); }
  });
});
