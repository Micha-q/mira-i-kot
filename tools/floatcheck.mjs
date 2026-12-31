// Проверка «ничего не парит»: у каждого экземпляра растения, горшка и мелкого предмета ищет опору под основанием.
// Запуск: node tools/floatcheck.mjs [район] [порт]. VIEW=1 сохраняет кадры худших мест в /tmp/float-N.png
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const D = +(process.argv[2] ?? 1), port = process.argv[3] ?? 5174;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 });
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async (D) => { await window.__mira.gfx.prepare?.(D); }, D);
const url = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).find((n) => /deps\/three\.js/.test(n)));
const res = await p.evaluate(async ([D, url]) => {
  const T = await import(url); const m = window.__mira, g = m.gfx, w = m.sim.w; const grp = g.scene.getObjectByName('district' + D); grp.updateMatrixWorld(true);
  const M = new T.Matrix4(), V = new T.Vector3(); const names = {}; const items = [];
  const meshes = []; grp.traverse((o) => { if (o.isMesh && o.userData.lod !== 1) meshes.push(o); });
  // у моделей набора на экране только ближние экземпляры; для проверки показываем все
  for (const o of meshes) { const pk = o.userData.pack; if (!pk) continue; o.count = pk.items.length; pk.items.forEach((it, i) => o.setMatrixAt(i, it.m)); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); o.computeBoundingBox?.(); }
  for (const o of meshes) { if (!o.isInstancedMesh || !o.name) continue; const geo = o.geometry; geo.computeBoundingBox(); const bb = geo.boundingBox; names[o.name] = Math.max(names[o.name] ?? 0, o.count);
    for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let c = 0; c < 8; c++) { V.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(M); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); z0 = Math.min(z0, V.z); z1 = Math.max(z1, V.z); }
      const e = M.elements; items.push({ n: o.name, o, k, x: e[12], z: e[14], y0, y1, r: Math.max(x1 - x0, z1 - z0) / 2 }); } }
  // одна запись на предмет: части одной модели (ствол, листва) делят место
  const byPos = new Map(); for (const it of items) { const key = it.n + '|' + Math.round(it.x * 20) + '|' + Math.round(it.z * 20); const e = byPos.get(key); if (!e || it.y0 < e.y0) byPos.set(key, it); }
  const planters = m.sim.ds[D - 1].decor.filter((e) => e.k === 'planter');
  const ray = new T.Raycaster(); const down = new T.Vector3(0, -1, 0); const out = [];
  const OFF = [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]];
  // опора по видимым поверхностям: лучи вниз от основания, берём самую высокую точку под предметом
  const under = (x, y, z, skip) => { let vis = w.groundY(x, z); for (const [dx, dz] of OFF) { ray.set(new T.Vector3(x + dx, y, z + dz), down); ray.far = 40; for (const o of meshes) { if (skip && o.name === skip) continue; const h = ray.intersectObject(o, false)[0]; if (h && h.point.y > vis) vis = h.point.y; } } return vis; };
  for (const it of byPos.values()) {
    if (it.y1 - it.y0 > 14 || it.r > 6) continue;
    const gap = it.y0 - under(it.x, it.y0 + 0.25, it.z, it.n); if (gap < 0.1) continue;
    if (planters.some((e) => Math.abs(e.x - it.x) < 1 && Math.abs(e.z - it.z) < 1 && Math.abs(e.y + 0.3 - it.y0) < 0.1)) continue; // растёт в ящике, земля ниже борта
    out.push({ n: it.n, x: +it.x.toFixed(2), y: +it.y0.toFixed(2), z: +it.z.toFixed(2), h: +(it.y1 - it.y0).toFixed(2), gap: +gap.toFixed(2) });
  }
  // предметы, нарисованные вместе с районом: по списку расстановки
  let nd = 0; for (const e of m.sim.ds[D - 1].decor) { if (e.y < w.groundY(e.x, e.z) + 0.1 || /wire|lights|laundry|sign|flag|bird|cloud|garland/.test(e.k)) continue; nd++;
    const gap = e.y - under(e.x, e.y + 0.05, e.z, null); if (gap < 0.1) continue; out.push({ n: 'd:' + e.k, x: +e.x.toFixed(2), y: +e.y.toFixed(2), z: +e.z.toFixed(2), h: 0, gap: +gap.toFixed(2) }); }
  names.decor = nd;
  return { names, out, total: byPos.size };
}, [D, url]);
fs.writeFileSync(`/tmp/float-d${D}.json`, JSON.stringify(res));
console.log('предметов', res.total, 'без опоры', res.out.length);
const by = {}; for (const e of res.out) (by[e.n] ?? (by[e.n] = [])).push(e);
for (const [n, l] of Object.entries(by).sort((a, c) => c[1].length - a[1].length)) console.log(n, l.length, 'из', res.names[n], l.slice(0, 4).map((e) => `(${e.x}, ${e.y}, ${e.z}) зазор ${e.gap}`).join('; '));
if (process.env.VIEW) {
  await p.evaluate(() => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.frameOrig = g.frame.bind(g); g.frame = () => {}; });
  const seen = new Set(); let i = 0; for (const e of res.out.sort((a, c) => c.gap - a.gap)) { if (seen.has(e.n) && !process.env.ALL) continue; seen.add(e.n); if (i >= 12) break;
    await p.evaluate(([x, y, z]) => { const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); Object.assign(s.cat, { x: x + 30, z: z + 30, y: 0.1 }); Object.assign(s.mira, { x: x + 31, z: z + 30, y: 0.1 }); g.yaw = 0.6; g.pitch = 0.3; g.cine = { at: [x, y + 0.2, z], yaw: 0.6, dist: 4.5, pitch: 0.3 }; g.snapCamera(); g.cut?.(); g.cullT = 0;
      const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < 6; i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 }); }, [e.x, e.y, e.z]);
    await p.screenshot({ path: `/tmp/float-${i++}.png`, timeout: 120000 }); console.log('кадр', i - 1, e.n, e.x, e.y, e.z, e.gap); }
}
await b.close();
