// Снимок мастерской моделей: node tools/labshot.mjs <файл.png> "<параметры>" [ширина] [высота]. Нужен запущенный npx vite --port 5174.
import { chromium } from '@playwright/test';
const [,, out = '/tmp/lab.png', query = 'show=cars', w = '1280', h = '720'] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); const errs = [];
p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message));
await p.goto('http://localhost:5174/mira-i-kot/tools/lab.html?freeze&' + query); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(600);
const info = await p.evaluate(() => window.__info); if (info) console.log(info.join('\n'));
await p.screenshot({ path: out }); console.log(errs.join('\n') || 'ok'); await b.close();
