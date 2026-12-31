// Резкость движений Мрака в покое. Нужен npx vite --port 5174.
// node tools/idlesmooth.mjs → по каждому занятию: наибольшая скорость поворота головы (рад/с), её рывок и скорость таза (м/с).
import { chromium } from '@playwright/test';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 240 } });
await p.goto('http://localhost:5174/mira-i-kot/tools/lab.html?freeze&show=tune&ryaw=0&steps=0'); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
const out = await p.evaluate((secs) => {
  const { rig, pose } = window.__rigs[0], T = window.__THREE; let seed = 7; const rnd = Math.random; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const head = rig.B.Head, hips = rig.B.Hips, f = new T.Vector3(), u = new T.Vector3(), f0 = new T.Vector3(), u0 = new T.Vector3(), c = new T.Vector3(), v = new T.Vector3(), v0 = new T.Vector3(), dt = 1 / 60, S = {};
  pose.speed = 0; pose.idle = undefined; pose.look = undefined; let t = 0, w0 = 0, first = true, prev = '', since = 0;
  for (let i = 0; i < secs * 60; i++) { t += dt; pose.time = t; rig.update(dt, pose); rig.root.updateMatrixWorld(true); f.set(0, 0, 1).transformDirection(head.matrixWorld); u.set(0, 1, 0).transformDirection(head.matrixWorld); hips.getWorldPosition(v);
    const kind = rig.brain.kind || rig.brain.posture; if (kind !== prev) { prev = kind; since = 0; } since += dt;
    if (!first) { const ang = (a, b) => Math.atan2(c.crossVectors(a, b).length(), a.dot(b)), w = Math.max(ang(f, f0), ang(u, u0)) / dt, a = Math.abs(w - w0) / dt, s = v.distanceTo(v0) / dt, r = (S[kind] ??= { w: 0, a: 0, s: 0, n: 0, sum: 0 }); r.w = Math.max(r.w, w); r.a = Math.max(r.a, a); r.s = Math.max(r.s, s); r.n++; r.sum += w; w0 = w; }
    f0.copy(f); u0.copy(u); v0.copy(v); first = false; }
  Math.random = rnd;
  return Object.entries(S).map(([k, r]) => `${k.padEnd(8)} голова до ${r.w.toFixed(2)} рад/с (в среднем ${(r.sum / r.n).toFixed(2)}), рывок до ${r.a.toFixed(0)} рад/с², таз до ${r.s.toFixed(2)} м/с, ${(r.n / 60).toFixed(1)} с`);
}, Number(process.argv[2] ?? 150));
console.log(out.join('\n')); await b.close();
