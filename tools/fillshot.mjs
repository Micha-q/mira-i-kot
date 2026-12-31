// Кадры наполнения квартала: группы предметов и плоские мелочи с высоты кота. node tools/fillshot.mjs <метка> [порт]; SC='[[x,z,поворот,наклон,расстояние,имя],…]' — свои камеры, иначе по одной на каждую N-ю группу.
import { chromium } from '@playwright/test';
const [,, tag = 'now', port = '4173'] = process.argv; const OUT = process.env.OUT || '/tmp/fill';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => { if (!localStorage.getItem('mira.settings')) localStorage.setItem('mira.settings', JSON.stringify({ quality: 'high' })); });
const p = await ctx.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 120000 }); await p.waitForTimeout(1500);
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play', null, { timeout: 120000 });
await p.evaluate(async () => { await window.__mira.gfx.prepare?.(1); window.__mira.skipCs(); }); await p.waitForTimeout(7000);
await p.evaluate(() => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.setQuality('high'); g.frameOrig = g.frame.bind(g); g.frame = () => {}; document.querySelectorAll('.hud,.toast,.obj').forEach((e) => (e.style.visibility = 'hidden')); });
let SC = JSON.parse(process.env.SC || '[]');
if (!SC.length) { const every = +(process.env.EVERY || 8); const l = await p.evaluate(() => window.__mira.sim.ds[0].decor.filter((e) => e.k === 'grp' || e.k === 'mark').map((e) => [e.k, e.x, e.z, e.yaw ?? 0, e.v])); console.log('групп', l.filter((e) => e[0] === 'grp').length, 'плоских', l.filter((e) => e[0] === 'mark').length);
  SC = l.filter((_, i) => i % every === 0).map(([k, x, z, yaw, v], i) => [x, z, yaw + Math.PI, 0.3, 3.4, `${k}${String(i).padStart(2, '0')}-${v}`]); }
for (const [x, z, yaw, pitch, dist, name] of SC) {
  await p.evaluate(([x, z, yaw, pitch, dist]) => { const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); const cx = x - Math.sin(yaw) * 1.1, cz = z - Math.cos(yaw) * 1.1;
    Object.assign(s.mira, { x: x + 40, z: z + 40, y: 0.1, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move' });
    Object.assign(s.cat, { x: cx, y: 0.05, z: cz, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move', ground: false, gbox: null, yaw }); s.active = 'cat'; for (let i = 0; i < 30; i++) s.w.move(s.cat, 1 / 60);
    g.ents.cat.brain?.reset(() => 0.5); g.yaw = yaw; g.pitch = pitch; g.cine = { at: [x, 0.3, z], yaw, dist, pitch }; g.snapCamera(); g.cut?.(); g.cullT = 0;
    const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < 8; i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 }); }, [x, z, yaw, pitch, dist]);
  await p.locator('canvas').first().screenshot({ path: `${OUT}-${tag}-${name}.png`, timeout: 120000 }); console.log(name, x.toFixed(1), z.toFixed(1));
}
await b.close();
