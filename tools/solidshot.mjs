// Кадры «твёрдое твёрдое»: герой идёт в подоконник, кот падает на штабель ящиков. node tools/solidshot.mjs <метка> [порт]
import { chromium } from '@playwright/test';
const [,, tag = 'now', port = '4173'] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => { if (!localStorage.getItem('mira.settings')) localStorage.setItem('mira.settings', JSON.stringify({ quality: 'high' })); });
const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 }); await p.waitForTimeout(1500);
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async (all) => { for (let i = 1; i <= (all ? 5 : 1); i++) await window.__mira.gfx.prepare?.(i); window.__mira.skipCs(); }, !!process.env.ALL); await p.waitForTimeout(7000);
await p.evaluate(async () => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.setQuality('high'); g.frameOrig = g.frame.bind(g); g.frame = () => {}; });
const crate = await p.evaluate(() => { const d = window.__mira.sim.ds[0]; const l = d.decor.filter((e) => e.k === 'crates' && e.y < 0.1); return l.filter((e) => (e.v ?? 0) % 3).map((e) => [+e.x.toFixed(2), +e.z.toFixed(2), e.v, e.s]); });
console.log('ящики', JSON.stringify(crate.slice(0, 12)));
// кто, x, y, z, скорость x, z, шагов, поворот камеры, наклон, расстояние, имя
const SC = JSON.parse(process.env.SC || '[]');
for (const [who, x, y, z, vx, vz, n, yaw, pitch, dist, name] of SC) {
  const r = await p.evaluate(([who, x, y, z, vx, vz, n, yaw, pitch, dist]) => { const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); const a = who === 'cat' ? s.cat : s.mira, o = who === 'cat' ? s.mira : s.cat;
    Object.assign(o, { x: x + 40, z: z + 40, y: 0.1, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move' });
    Object.assign(a, { x, y, z, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move', ground: false, gbox: null, yaw: Math.atan2(vx, vz) }); s.active = who;
    for (let i = 0; i < n; i++) { a.vx = vx; a.vz = vz; s.w.move(a, 1 / 60); } a.vx = a.vz = 0; for (let i = 0; i < 30; i++) s.w.move(a, 1 / 60);
    g.ents.cat.brain?.reset(() => 0.5); g.yaw = yaw; g.pitch = pitch; g.cine = dist > 0 ? { at: [a.x, a.y + (who === 'cat' ? 0.25 : 0.8), a.z], yaw, dist, pitch } : null; g.snapCamera(); g.cut?.(); g.cullT = 0;
    const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < (dist > 0 ? 8 : 40); i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 });
    return [a.x, a.y, a.z].map((v) => +v.toFixed(2)); }, [who, x, y, z, vx, vz, n, yaw, pitch, dist]);
  console.log(name, r.join(' ')); await p.locator('canvas').first().screenshot({ path: `/tmp/solid-${tag}-${name}.png`, timeout: 120000 });
}
await b.close();
