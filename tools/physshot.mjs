// Кадры и замеры «физика кота»: упор в стену, край ящика, скат крыши, ступени, торможение, разворот. node tools/physshot.mjs <метка> [порт]
import { chromium } from '@playwright/test';
const [,, tag = 'now', port = '4173'] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 760, height: 460 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => { if (!localStorage.getItem('mira.settings')) localStorage.setItem('mira.settings', JSON.stringify({ quality: 'high' })); });
const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 }); await p.waitForTimeout(1500);
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async () => { await window.__mira.gfx.prepare?.(1); window.__mira.skipCs(); }); await p.waitForTimeout(7000);
await p.evaluate(async () => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.setQuality('high'); g.frameOrig = g.frame.bind(g); g.frame = () => {}; });
// Сцены ищутся по миру: стена дома, ящик, двускатная крыша.
const scenes = await p.evaluate(() => { const s = window.__mira.sim, d = s.ds[0], out = [];
  const K = d.byName.K; out.push({ name: 'wall', x: (K.x0 + K.x1) / 2 + 2, y: 0.05, z: K.z0 - 1.6, mx: 0, mz: 1, n: 70, yaw: 1.57, dist: 1.9 });
  const g = d.solids.filter((q) => q.gable && !q.angle && q.y < 8 && q.gable.axis === 'x')[0];
  const gs = d.solids.filter((q) => q.gable && !q.angle && q.y < 8 && q.gable.axis === 'x'); for (const [i, g] of gs.slice(0, 3).entries()) { out.push({ name: 'slope' + i, x: g.x, y: g.y + 2.5, z: g.z + g.sz * 0.25, mx: 0, mz: 0, n: 80, yaw: 1.57, dist: 2.2, pitch: 0.3, face: 3.14 }); out.push({ name: 'slopeS' + i, x: g.x, y: g.y + 2.5, z: g.z + g.sz * 0.25, mx: 0, mz: 0, n: 80, yaw: 3.14, dist: 2.2, pitch: 0.3, face: 1.57 }); }
  out.push({ name: 'edge', x: d.def.ox + 66, y: 1.6, z: d.def.oz + 122 + 0.42, mx: 0, mz: 0, n: 60, yaw: 1.57, dist: 1.9, face: 0 });
  out.push({ name: 'steps', x: d.def.ox + 152.6, y: 0.05, z: d.def.oz + 160, mx: -1, mz: 0, n: 16, yaw: 0, dist: 2.4 });
  out.push({ name: 'turn', x: d.def.ox + 100, y: 0.05, z: d.def.oz + 100, mx: 1, mz: 0, n: 60, then: [-1, 0, 6], yaw: 0, dist: 2.6 });
  return out; });
for (const sc of scenes) {
  const r = await p.evaluate((sc) => { const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); const a = s.cat, o = s.mira;
    Object.assign(o, { x: sc.x + 40, z: sc.z + 40, y: 0.1, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move' });
    Object.assign(a, { x: sc.x, y: sc.y, z: sc.z, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move', ground: false, gbox: null, yaw: sc.face ?? Math.atan2(sc.mx, sc.mz) }); s.active = 'cat';
    g.ents.cat.brain?.reset(() => 0.5); const inp = { mx: sc.mx, mz: sc.mz, jump: false, jumpHeld: false, act: false, swap: false, call: false };
    const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {};
    const step = (i) => { s.tick(1 / 60, i); s.events.length = 0; g.cine = { at: [a.x, a.y + 0.22, a.z], yaw: sc.yaw, dist: sc.dist, pitch: sc.pitch ?? 0.1 }; g.snapCamera(); g.frameOrig(1 / 60, 1 / 60, { dx: 0, dy: 0 }); };
    for (let i = 0; i < sc.n; i++) step(inp); if (sc.then) for (let i = 0; i < sc.then[2]; i++) step({ ...inp, mx: sc.then[0], mz: sc.then[1] });
    g.cut?.(); g.cullT = 0; g.renderer.render = render; g.frameOrig(0.001, 0.001, { dx: 0, dy: 0 });
    return [a.x, a.y, a.z, a.speed, a.yaw].map((v) => +v.toFixed(2)); }, sc);
  console.log(sc.name, r.join(' ')); await p.locator('canvas').first().screenshot({ path: `/tmp/phys-${tag}-${sc.name}.png`, timeout: 120000 });
}
await b.close();
