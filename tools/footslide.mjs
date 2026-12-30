// Скольжение лап Мрака (ТЗ 3.0, C2). Нужен npx vite --port 5174.
// node tools/footslide.mjs → на каждой скорости: на сколько сантиметров опорная лапа уезжает по земле за один шаг.
import { chromium } from '@playwright/test';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 240 } });
await p.goto('http://localhost:5174/mira-i-kot/tools/lab.html?freeze&show=tune&ryaw=0&steps=0' + (process.env.C ? '&c=' + process.env.C : '')); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
if (process.env.SPEEDS) await p.evaluate((v) => { window.__speeds = v; }, process.env.SPEEDS.split(',').map(Number));
const out = await p.evaluate(() => {
  const { rig, pose } = window.__rigs[0], T = window.__THREE, v = new T.Vector3(), res = [], feet = [];
  rig.root.traverse((o) => { if (o.isBone && /Toes$/.test(o.name)) feet.push(o); });
  for (const sp of (window.__speeds ?? [0.6, 1.2, 2.2, 3.4, 5.6])) {
    const dt = 1 / 120; let t = 0; pose.speed = sp; pose.idle = undefined; for (let i = 0; i < 240; i++) { t += dt; pose.time = t; rig.update(dt, pose); }
    const tr = feet.map(() => []); for (let i = 0; i < 480; i++) { t += dt; pose.time = t; rig.update(dt, pose); rig.root.updateMatrixWorld(true); feet.forEach((f, k) => { f.getWorldPosition(v); tr[k].push([v.z + sp * i * dt, v.y]); }); }
    // Опора: лапа в нижних 8 мм своей траектории. Скольжение: путь лапы по земле за одну опору.
    let slide = 0, n = 0, worst = 0, sgn = 0, dur = 0;
    for (const a of tr) { const lo = Math.min(...a.map((q) => q[1])); let st = -1; for (let i = 0; i <= a.length; i++) { const on = i < a.length && a[i][1] < lo + 0.008; if (on && st < 0) st = i; if (!on && st >= 0) { if (i - st > 6 && st > 0 && i < a.length) { const d = Math.abs(a[i - 1][0] - a[st][0]); slide += d; n++; worst = Math.max(worst, d); sgn += a[i - 1][0] - a[st][0]; dur += (i - 1 - st) * dt; } st = -1; } } }
    res.push(`${sp} м/с: в среднем ${(slide / Math.max(1, n) * 100).toFixed(1)} см, худший шаг ${(worst * 100).toFixed(1)} см (${n} опор); поправка темпа ×${(sp / (sp - sgn / Math.max(1e-6, dur))).toFixed(3)}`);
  }
  return res;
});
console.log(out.join('\n')); await b.close();
