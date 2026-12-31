// Проверка «твёрдое выглядит твёрдым»: берёт все видимые треугольники района и ищет те,
// что торчат из блоков столкновений больше чем на TOL. Запуск: node tools/solidcheck.mjs [район] [порт]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const D = +(process.argv[2] ?? 1), port = process.argv[3] ?? 5174;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 });
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async (D) => { await window.__mira.gfx.prepare?.(D); }, D);
const res = await p.evaluate((D) => {
  const m = window.__mira, g = m.gfx, w = m.sim.w, TOL = 0.07, STEP = 0.14;
  const grp = g.scene.getObjectByName('district' + D); const soft = /^(tree|flower|shrub|grass|clover|plant|qbush|ivy|vine|leaf|bird|cloud)|A$|T$/;
  const covered = (x, y, z) => {
    if (y < w.groundY(x, z) + TOL) return true;
    for (const s of w.near(x, z, TOL + 0.05)) {
      if (y < s.y0 - TOL) continue; const fr = s.frame; const u = fr ? fr.x + (x - fr.x) * fr.c - (z - fr.z) * fr.s : x, v = fr ? fr.z + (x - fr.x) * fr.s + (z - fr.z) * fr.c : z;
      if (u < s.x0 - TOL || u > s.x1 + TOL || v < s.z0 - TOL || v > s.z1 + TOL) continue;
      let top = s.y1; if (s.gable) { const q = s.gable, span = q.axis === 'x' ? s.z1 - s.z0 : s.x1 - s.x0, dd = q.axis === 'x' ? Math.abs(v - (s.z0 + s.z1) / 2) : Math.abs(u - (s.x0 + s.x1) / 2); top = s.y0 + q.rh * Math.max(0, 1 - 2 * dd / span); }
      if (y <= top + TOL) return true;
    }
    return false;
  };
  const gap = (x, y, z) => { let best = Math.max(0, y - w.groundY(x, z)); for (const s of w.near(x, z, 0.7)) { const fr = s.frame; const u = fr ? fr.x + (x - fr.x) * fr.c - (z - fr.z) * fr.s : x, v = fr ? fr.z + (x - fr.x) * fr.s + (z - fr.z) * fr.c : z;
    const dx = Math.max(s.x0 - u, 0, u - s.x1), dz = Math.max(s.z0 - v, 0, v - s.z1), dy = Math.max(s.y0 - y, 0, y - s.y1); const d = Math.hypot(dx, dy, dz); if (d < best) best = d; } return best; };
  const cells = new Map(); const deep = {}; const far = []; const dd = m.sim.ds[D - 1], kinds = {}; const dg = new Map();
  for (const e of dd.decor) { const k = Math.floor(e.x / 4) * 4096 + Math.floor(e.z / 4); let l = dg.get(k); if (!l) dg.set(k, (l = [])); l.push(e); }
  const owner = (x, y, z) => { let best = null, bd = 1.7 * 1.7; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = dg.get((Math.floor(x / 4) + i) * 4096 + Math.floor(z / 4) + j); if (!l) continue; for (const e of l) { const q = (e.x - x) ** 2 + (e.z - z) ** 2; if (q < bd && y >= e.y - 0.1 && y < e.y + 9) { bd = q; best = e; } } }
    if (best) return best.k; for (const b of dd.blds) { if (x > b.x0 - 1.6 && x < b.x1 + 1.6 && z > b.z0 - 1.6 && z < b.z1 + 1.6) return 'дом:' + (b.kit ? 'модель' : (b.plan?.style ?? '?') + '/' + (b.plan?.roof ?? '?')) + (y > b.h - 0.4 ? ':верх' : ':стена'); } return 'прочее'; }; const byName = {}; let total = 0, bad = 0;
  const A = new g.scene.position.constructor(), B = A.clone(), C = A.clone(), P = A.clone();
  const pts = []; const hit = (name, mat, x, y, z) => { bad++; const d = gap(x, y, z); if (d > 0.15 && d < 1.2 && !/A$|T$/.test(name)) { deep[name] = (deep[name] ?? 0) + 1; const ow = owner(x, y, z); const kk = kinds[ow] ?? (kinds[ow] = { n: 0, gap: 0, at: [x, y, z] }); kk.n++; if (d > kk.gap) { kk.gap = d; kk.at = [x, y, z]; } if ((bad & 1) === 0) far.push(x, y, z); } else if ((bad & 7) === 0) pts.push(x, y, z); const k = name + '|' + Math.floor(x / 2) + '|' + Math.floor(z / 2) + '|' + Math.floor(y / 1.5); let c = cells.get(k); if (!c) cells.set(k, (c = { name, mat, n: 0, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 })); c.n++; if (d > 0.15) c.deep = (c.deep ?? 0) + 1; c.gap = Math.max(c.gap ?? 0, d); c.x0 = Math.min(c.x0, x); c.x1 = Math.max(c.x1, x); c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); c.z0 = Math.min(c.z0, z); c.z1 = Math.max(c.z1, z); byName[name] = (byName[name] ?? 0) + 1; };
  const tri = (name, mat) => { const ab = A.distanceTo(B), ac = A.distanceTo(C), n = Math.min(24, Math.max(1, Math.ceil(Math.max(ab, ac) / STEP)));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n; P.set(A.x + (B.x - A.x) * u + (C.x - A.x) * v, A.y + (B.y - A.y) * u + (C.y - A.y) * v, A.z + (B.z - A.z) * u + (C.z - A.z) * v); total++; if (!covered(P.x, P.y, P.z)) hit(name, mat, P.x, P.y, P.z); } };
  const M = new grp.matrixWorld.constructor();
  grp.updateMatrixWorld(true);
  grp.traverse((o) => { if (!o.isMesh || o.userData.lod === 1) return; const name = o.name || 'proc' + (o.userData.tile ?? '') + (o.material.alphaTest ? 'A' : '') + (o.material.transparent ? 'T' : ''); if (soft.test(name)) return;
    const geo = o.geometry, pos = geo.attributes.position, idx = geo.index; const nt = (idx ? idx.count : pos.count) / 3; const inst = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < inst; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld);
      for (let t = 0; t < nt; t++) { const a = idx ? idx.getX(t * 3) : t * 3, bb = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2; A.fromBufferAttribute(pos, a).applyMatrix4(M); B.fromBufferAttribute(pos, bb).applyMatrix4(M); C.fromBufferAttribute(pos, c).applyMatrix4(M); tri(name, o.material.name || ''); } } });
  window.__bad = pts; window.__far = far; return { total, bad, byName, deep, kinds, start: [m.sim.mira.x, m.sim.mira.y, m.sim.mira.z, m.sim.cat.x, m.sim.cat.y, m.sim.cat.z], cells: [...cells.values()] };
}, D);
fs.writeFileSync(`/tmp/solid-d${D}.json`, JSON.stringify(res));
console.log('точек', res.total, 'вне блоков', res.bad, (100 * res.bad / res.total).toFixed(2) + '%');
console.log('старт', res.start.map((v) => +v.toFixed(1)).join(' ')); console.log('глубже 15 см:', Object.entries(res.deep).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join('  '));
console.log(Object.entries(res.kinds).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => `${k}: ${v.n}, до ${v.gap.toFixed(2)} м, напр. ${v.at.map((q) => q.toFixed(1)).join(' ')}`).join('\n'));
console.log(Object.entries(res.byName).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join('  '));
// Кадры с наложением: красные точки — видимая поверхность без столкновения. VIEW="x,z,y,yaw,pitch,dist;..."
if (process.env.VIEW) {
  const url = await p.evaluate(() => performance.getEntriesByType('resource').map((e) => e.name).find((n) => /deps\/three\.js/.test(n)));
  await p.evaluate(async (url) => { const T = await import(url); const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.frameOrig = g.frame.bind(g); g.frame = () => {};
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(window.__bad, 3)); const pm = new T.PointsMaterial({ color: 0xff2030, size: 3, sizeAttenuation: false, depthTest: true }); pm.color.set(0xffd020); const o = new T.Points(geo, pm); o.frustumCulled = false; g.scene.add(o); const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(window.__far, 3)); const o2 = new T.Points(g2, new T.PointsMaterial({ color: 0xff1030, size: 3, sizeAttenuation: false })); o2.frustumCulled = false; g.scene.add(o2); }, url);
  let i = 0; for (const v of process.env.VIEW.split(';')) { const c = v.split(',').map(Number);
    await p.evaluate(([x, z, y, yaw, pitch, dist]) => { const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); Object.assign(s.cat, { x: x + 30, z: z + 30, y: 0.1 }); Object.assign(s.mira, { x: x + 31, z: z + 30, y: 0.1 }); g.yaw = yaw; g.pitch = pitch; g.cine = { at: [x, y, z], yaw, dist, pitch }; g.snapCamera(); g.cut?.(); g.cullT = 0;
      const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < 6; i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 }); }, c);
    await p.screenshot({ path: `/tmp/solid-view${i++}.png`, timeout: 120000 }); }
}
await b.close();
