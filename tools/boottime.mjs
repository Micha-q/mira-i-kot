// Замер запуска: сколько длится каждая надпись на экране загрузки и самые длинные «замирания» страницы.
// Сборка должна быть запущена: npm run build && npx vite preview --port 4173
// node tools/boottime.mjs [порт] ; CPU=4 замедляет процессор в 4 раза (ближе к телефону), NET=20 ограничивает сеть (Мбит/с), WARM=1 второй запуск с кэшем.
import { chromium } from '@playwright/test';
const port = process.argv[2] || '4173', cpu = +(process.env.CPU || 1), net = +(process.env.NET || 0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true });
await ctx.addInitScript(() => {
  const T = (window.__boot = { labels: [], long: [], t0: performance.now() });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) T.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] });
  const watch = () => { const s = document.querySelector('#boot span'); if (!s) return setTimeout(watch, 5); T.labels.push([Math.round(performance.now()), s.textContent]); new MutationObserver(() => T.labels.push([Math.round(performance.now()), s.textContent])).observe(s, { childList: true, characterData: true, subtree: true }); };
  document.addEventListener('DOMContentLoaded', watch);
});
async function run(tag) {
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (net) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: net * 125000, uploadThroughput: 5 * 125000 }); }
  const t0 = Date.now(); await p.goto(`http://localhost:${port}/mira-i-kot/`); await p.waitForFunction(() => window.__mira, null, { timeout: 240000 }); const total = Date.now() - t0;
  const r = await p.evaluate(() => ({ ...window.__boot, end: Math.round(performance.now()), marks: performance.getEntriesByType('mark').map((m) => [m.name, Math.round(m.startTime)]), ...(() => { const m = performance.getEntriesByName('boot65')[0], lim = m ? m.startTime : 1e12, rs = performance.getEntriesByType('resource').filter((e) => e.startTime < lim); return { bytes: rs.reduce((s, e) => s + (e.transferSize || 0), 0), enc: rs.reduce((s, e) => s + (e.encodedBodySize || 0), 0), n: rs.length, all: performance.getEntriesByType('resource').reduce((s, e) => s + (e.encodedBodySize || 0), 0) }; })() }));
  console.log(`\n== ${tag}: до меню ${total} мс; до конца «Расставляем дома» файлов ${r.n}, ${(r.enc / 1e6).toFixed(1)} МБ; всего к меню ${(r.all / 1e6).toFixed(1)} МБ`);
  for (let i = 0; i < r.labels.length; i++) { const [t, s] = r.labels[i], e = i + 1 < r.labels.length ? r.labels[i + 1][0] : r.end; console.log(`  ${String(t).padStart(6)} мс  ${s}  (${e - t} мс)`); }
  const big = r.long.filter((l) => l[1] >= 100).sort((a, c) => c[1] - a[1]).slice(0, 8); console.log('  замирания ≥100 мс: ' + (big.map((l) => `${l[1]} мс @${l[0]}`).join(', ') || 'нет') + `; всего ${r.long.reduce((s, l) => s + l[1], 0)} мс`);
  await p.close(); return { total, r };
}
await run('первый запуск'); if (process.env.WARM) await run('повторный запуск');
await b.close();
