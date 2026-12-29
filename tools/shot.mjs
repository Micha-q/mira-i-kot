import { chromium } from '@playwright/test';
const [,, name = 'a', w = '844', h = '390', script = ''] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true });
const p = await ctx.newPage(); if (process.env.Q) await ctx.addInitScript((q) => { if (!localStorage.getItem('mira.settings')) localStorage.setItem('mira.settings', JSON.stringify({ quality: q })); }, process.env.Q); const errs = [];
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message + '\n' + e.stack));
await p.goto('http://localhost:4173/mira-i-kot/'); await p.waitForFunction(() => window.__mira, null, { timeout: 60000 }); await p.waitForTimeout(2500);
if (script) { const mod = await import(script); await mod.default(p, name); } else await p.screenshot({ path: `/tmp/shots/${name}.png` });
console.log(errs.slice(0, 12).join('\n') || 'no errors'); await b.close();
