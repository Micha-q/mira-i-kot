// Проверка «растение не парит»: зелёные части нарисованной геометрии района собираются в кусты по близости,
// под нижней точкой каждого куста ищется видимая опора (не зелёная). Запуск: node tools/plantcheck.mjs [район] [порт]. VIEW=1 сохраняет кадры.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const D = +(process.argv[2] ?? 1), port = process.argv[3] ?? 5174;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 });
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async (D) => { await window.__mira.gfx.prepare?.(D); }, D);
const url = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).find((n) => /deps\/three\.js/.test(n)));
const res = process.env.AT ? { out: [], total: 0 } : await p.evaluate(async ([D, url]) => {
  const T = await import(url); const m = window.__mira, g = m.gfx, w = m.sim.w; const grp = g.scene.getObjectByName('district' + D); grp.updateMatrixWorld(true);
  const meshes = []; grp.traverse((o) => { if (o.isMesh && o.userData.lod !== 1) meshes.push(o); });
  for (const o of meshes) { const pk = o.userData.pack; if (!pk) continue; o.count = pk.items.length; pk.items.forEach((it, i) => o.setMatrixAt(i, it.m)); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.computeBoundingBox?.(); }
  const green = (r, gg, bb) => gg > r * 1.08 && gg > bb * 1.15 && gg > 0.08;
  // зелёные треугольники нарисованных сеток
  const CELL = 0.16, cells = new Map(), tris = []; const par = []; const find = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (const o of meshes) { if (o.isInstancedMesh || o.userData.tile === 4) continue; const geo = o.geometry, pos = geo.attributes.position, col = geo.attributes.color, ix = geo.index; if (!col || !pos) continue; o.userData.greenFace = new Map();
    const nt = (ix ? ix.count : pos.count) / 3;
    for (let t = 0; t < nt; t++) { const a = ix ? ix.getX(t * 3) : t * 3, bb = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
      const r = (col.getX(a) + col.getX(bb) + col.getX(c)) / 3, gg = (col.getY(a) + col.getY(bb) + col.getY(c)) / 3, bl = (col.getZ(a) + col.getZ(bb) + col.getZ(c)) / 3; if (!green(r, gg, bl)) continue;
      const P = [a, bb, c].map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]); const area = Math.hypot((P[1][1] - P[0][1]) * (P[2][2] - P[0][2]) - (P[1][2] - P[0][2]) * (P[2][1] - P[0][1]), (P[1][2] - P[0][2]) * (P[2][0] - P[0][0]) - (P[1][0] - P[0][0]) * (P[2][2] - P[0][2]), (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0])) / 2;
      if (Math.max(P[0][1], P[1][1], P[2][1]) < 0.02) continue; // покраска земли
      const id = tris.length; o.userData.greenFace.set(t, id); tris.push({ P, area }); par.push(id);
      for (const q of P) { const kx = Math.floor(q[0] / CELL), ky = Math.floor(q[1] / CELL), kz = Math.floor(q[2] / CELL); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const k = (kx + dx) + '|' + (ky + dy) + '|' + (kz + dz); const e = cells.get(k); if (e !== undefined) { const ra = find(e), rb = find(id); if (ra !== rb) par[ra] = rb; } } cells.set(kx + '|' + ky + '|' + kz, id); } } }
  const cl = new Map(); tris.forEach((t, i) => { const r = find(i); let c = cl.get(r); if (!c) cl.set(r, c = { root: r, n: 0, area: 0, y0: 1e9, y1: -1e9, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, low: null }); c.n++; c.area += t.area; for (const q of t.P) { if (q[1] < c.y0) { c.y0 = q[1]; c.low = q; } c.y1 = Math.max(c.y1, q[1]); c.x0 = Math.min(c.x0, q[0]); c.x1 = Math.max(c.x1, q[0]); c.z0 = Math.min(c.z0, q[2]); c.z1 = Math.max(c.z1, q[2]); } });
  const ray = new T.Raycaster(); const down = new T.Vector3(0, -1, 0); const out = []; let total = 0;
  const OFF = [[0, 0], [0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]];
  for (const c of cl.values()) { if (c.n < 24 || c.area < 0.02) continue; total++; if (c.y0 < w.groundY(c.low[0], c.low[2]) + 0.1) continue;
    let vis = w.groundY(c.low[0], c.low[2]);
    for (const [dx, dz] of OFF) { ray.set(new T.Vector3(c.low[0] + dx, Math.min(c.y1, c.y0 + 0.5), c.low[2] + dz), down); ray.far = 40; for (const o of meshes) { if (o.userData.tile === 4) continue; for (const h of ray.intersectObject(o, false)) { const gf = o.userData.greenFace?.get(h.faceIndex); if (gf !== undefined && find(gf) === c.root) continue; if (h.point.y > vis) vis = h.point.y; break; } } }
    const gap = c.y0 - vis; if (gap < 0.1) continue;
    out.push({ x: +c.low[0].toFixed(2), y: +c.y0.toFixed(2), z: +c.low[2].toFixed(2), h: +(c.y1 - c.y0).toFixed(2), wd: +Math.max(c.x1 - c.x0, c.z1 - c.z0).toFixed(2), n: c.n, gap: +gap.toFixed(2) }); }
  return { out, total };
}, [D, url]);
fs.writeFileSync(`/tmp/plant-d${D}.json`, JSON.stringify(res));
console.log('район', D, 'зелёных кустов', res.total, 'без опоры', res.out.length);
for (const e of res.out.sort((a, c) => c.gap - a.gap).slice(0, 40)) console.log(`(${e.x}, ${e.y}, ${e.z}) высота ${e.h} ширина ${e.wd} треуг. ${e.n} зазор ${e.gap}`);
if (process.env.VIEW) {
  await p.evaluate(() => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.frameOrig = g.frame.bind(g); g.frame = () => {}; });
  const list = process.env.AT ? JSON.parse(process.env.AT) : res.out.slice(0, +(process.env.VIEW) || 8).map((e) => [e.x, e.y, e.z]);
  let i = 0; for (const [x, y, z, yaw0, dist0] of list) { for (const yaw of yaw0 != null ? [yaw0] : [0.6, 2.2, 3.8, 5.4]) {
    await p.evaluate(([x, y, z, yaw, dist]) => { const m = window.__mira, s = m.sim, g = m.gfx; Object.assign(s.cat, { x: x + 30, z: z + 30, y: 0.1 }); Object.assign(s.mira, { x: x + 31, z: z + 30, y: 0.1 }); g.yaw = yaw; g.pitch = 0.25; g.cine = { at: [x, y + 0.3, z], yaw, dist, pitch: 0.25 }; g.snapCamera(); g.cut?.(); g.cullT = 0;
      const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < 6; i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 }); }, [x, y, z, yaw, dist0 ?? 4.5]);
    await p.screenshot({ path: `/tmp/plant-${process.env.TAG ?? ''}${i}-${Math.round(yaw * 10)}.png`, timeout: 120000 }); } console.log('кадры', i++, x, y, z); }
}
await b.close();
