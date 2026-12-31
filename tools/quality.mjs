// Замер картинки (ТЗ 3.0, этап 0): 14 постоянных камер (девятая, с крыши высотки, добавлена в 2.10.0; пять в остальных районах — в 2.11.0), одно и то же время суток.
// Сборка должна быть запущена: npm run build && npx vite preview --port 4173
// node tools/quality.mjs <метка> [порт] → docs/quality/shots/<метка>-<камера>.png и строка замера на каждую камеру.
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const [,, label = 'now', port = '4173'] = process.argv; const out = process.env.OUT || 'docs/quality/shots'; mkdirSync(out, { recursive: true });
// x, z, поворот камеры, имя, герой (1 кот, 0 Мира), наклон, поворот героя, высота старта, крупный план (расстояние)
export const CAMS = [
  [117, 95, 3.14, 'street', 0, 0.25], [55, 97, 1.57, 'cross', 1, 0.25], [245, 146, 1.0, 'market', 0, 0.2], [92, 72, 0.8, 'yard', 1, 0.21],
  [106, 96, 3.3, 'alley', 1, 0.18], [86, 93.2, 2.2, 'roof', 1, 0.3, null, 15.9], [30, 30, 0.8, 'home', 0, 0.3], [100, 100.5, 0.5, 'cat', 1, 0.12, 2.3, null, 1.05], [45, 25, 0.6, 'tower', 1, 0.3, null, 18.9],
  // 2.11.0: по одной камере на новые переулки и площади остальных районов
  [276, 62, 0, 'ryad', 0, 0.22], [500, 101, -2.84, 'bridge', 1, 0.22], [458, 258, 0.3, 'anchor', 0, 0.22], [256, 288, -1.77, 'krivo', 1, 0.22], [336, 334, 0.1, 'clock', 0, 0.22]];
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 1180, height: 550 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => { if (!localStorage.getItem('mira.settings')) localStorage.setItem('mira.settings', JSON.stringify({ quality: 'high' })); });
const p = await ctx.newPage(); const errs = []; p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
const t0 = Date.now(); await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 90000 }); const boot = Date.now() - t0; await p.waitForTimeout(1500);
await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click(); await p.waitForFunction(() => window.__mira.mode === 'play');
await p.evaluate(async () => { for (let i = 1; i <= 5; i++) await window.__mira.gfx.prepare?.(i); });
await p.evaluate(() => window.__mira.skipCs()); await p.waitForTimeout(2500); // полосы сценки успевают уехать, пока игра ещё идёт
const ver = await p.evaluate(() => { const m = window.__mira, g = m.gfx; m.skipCs(); g.renderer.setAnimationLoop(null); g.setQuality('high'); g.frameOrig = g.frame.bind(g); g.frame = () => {}; return document.querySelector('.ver')?.textContent ?? ''; });
await p.waitForTimeout(5000); // название главы успевает исчезнуть
const rows = [];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
for (const c of CAMS) { if (only && !only.includes(c[3])) continue;
  const r = await p.evaluate(([x, z, yaw, n, cat, pitch, face, startY, close]) => {
    const m = window.__mira, s = m.sim, g = m.gfx; m.skipCs(); const a = cat ? s.cat : s.mira, o = cat ? s.mira : s.cat;
    Object.assign(a, { x, y: startY ?? 0.1, z, vx: 0, vy: 0, vz: 0, mode: 'wait', state: 'move', yaw: face ?? yaw - 1.1 }); if (startY != null) Object.assign(a, { ground: false, gbox: null });
    Object.assign(o, { x: x + Math.cos(yaw) * 1.1 - Math.sin(yaw) * 1.6, y: startY ?? 0.1, z: z - Math.sin(yaw) * 1.1 - Math.cos(yaw) * 1.6, vy: 0, mode: 'wait', state: 'move', yaw });
    if (close) Object.assign(o, { x: x + Math.sin(yaw + 0.5) * 4, z: z + Math.cos(yaw + 0.5) * 4 }); // на крупном плане Мира стоит за камерой, кот смотрит в её сторону
    g.ents.cat.brain?.reset(() => 0.5); s.active = cat ? 'cat' : 'mira'; g.yaw = yaw; g.pitch = pitch; m.run(startY != null ? 50 : 25); m.skipCs(); g.cine = close ? { at: [a.x, a.y + 0.2, a.z], yaw, dist: close, pitch } : null; g.snapCamera(); g.cut?.(); g.cullT = 0;
    const render = g.renderer.render.bind(g.renderer); g.renderer.render = () => {}; for (let i = 0; i < 8; i++) g.frameOrig(0.08, 0.08, { dx: 0, dy: 0 }); g.renderer.render = render; g.nearK = 0.36; for (let i = 0; i < 7; i++) { g.cullT = 0; g.frameOrig(0.02, 0.02, { dx: 0, dy: 0 }); } // страж бюджета успевает установиться
    const i = g.renderer.info.render; return { cam: n, calls: i.calls, tris: i.triangles, y: +a.y.toFixed(2), near: +(g.nearK / 0.36).toFixed(2) };
  }, c);
  rows.push(r); console.log(`${r.cam}: ${r.calls} вызовов, ${Math.round(r.tris / 1000)} тыс. треугольников${r.near < 1 ? ', дальность мелочей ' + Math.round(r.near * 100) + ' %' : ''}`); await p.screenshot({ path: `${out}/${label}-${c[3]}.png`, timeout: 120000 });
}
writeFileSync(`${out}/${label}.json`, JSON.stringify({ label, ver, bootMs: boot, renderer: 'Chromium, программная отрисовка (SwiftShader), 1180×550', errors: errs, rows }, null, 1));
console.log(`версия: ${ver}; ошибок в консоли: ${errs.length}`); await b.close();
