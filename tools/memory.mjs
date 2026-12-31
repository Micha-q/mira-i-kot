// Память одной загрузки и расчётный объём ресурсов. Сборка должна быть запущена на 4173. node tools/memory.mjs [w] — w для WebKit.
import { chromium, webkit } from '@playwright/test';
import { execSync } from 'node:child_process';
const wk = process.argv[2] === 'w';
const b = await (wk ? webkit : chromium).launch(wk ? {} : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage(); page.on('crash', () => console.log('CRASH'));
const rss = (tag) => console.log(tag, execSync("ps -eo rss,args | grep -i 'WPEWeb\\|chrom\\|headless_shell' | grep -v grep | awk '{n=split($2,a,\"/\"); t=a[n]; for(i=3;i<=NF;i++) if($i ~ /--type=/) t=t\" \"$i; print int($1/1024), t}' | sort -rn | head -4").toString().trim().replace(/\n/g, ' ; '));
await page.goto('http://localhost:4173/mira-i-kot/'); await page.waitForFunction(() => window.__mira, null, { timeout: 90000 }); await page.waitForTimeout(3000); rss('menu');
const info = await page.evaluate(() => { const g = window.__mira.gfx, r = g.renderer; const seen = new Map(); let geoB = 0, geoN = 0; const gs = new Set();
  g.scene.traverse(o => { const m = o.material; if (o.geometry && !gs.has(o.geometry)) { gs.add(o.geometry); geoN++; for (const k in o.geometry.attributes) geoB += o.geometry.attributes[k].array.byteLength; if (o.geometry.index) geoB += o.geometry.index.array.byteLength; } if (o.isInstancedMesh) geoB += o.instanceMatrix.array.byteLength; for (const mm of (Array.isArray(m) ? m : m ? [m] : [])) for (const k in mm) { const t = mm[k]; if (t && t.isTexture && t.image && !seen.has(t.uuid)) seen.set(t.uuid, [t.image.width | 0, t.image.height | 0, t.name || k, t.generateMipmaps, t.isCompressedTexture ? (t.mipmaps || []).reduce((q, m) => q + (m.data?.byteLength || 0), 0) : 0, t.isCompressedTexture ? t.format : 0]); } });
  let texB = 0; const big = []; let astcB = 0, packed = 0; const fmts = {}; for (const [w, h, n, mip, cb, fmt] of seen.values()) { const bts = cb || w * h * 4 * (mip ? 1.33 : 1); texB += bts; astcB += cb ? w * h * 1.33 : bts; if (cb) { packed++; fmts[fmt] = (fmts[fmt] || 0) + 1; } big.push([Math.round(bts / 1048576), w + 'x' + h, n]); } big.sort((a, b) => b[0] - a[0]);
  const sh = []; g.scene.traverse(o => { if (o.isLight && o.shadow && o.castShadow) sh.push(o.shadow.mapSize.x + 'x' + o.shadow.mapSize.y); });
  const sz = r.getDrawingBufferSize(new (Object.getPrototypeOf(g.camera.position).constructor)()); return { mem: r.info.memory, programs: r.info.programs?.length, geoN, geoMB: Math.round(geoB / 1048576), texN: seen.size, texMB: Math.round(texB / 1048576), astcMB: Math.round(astcB / 1048576), packed, fmts, big: big.slice(0, 12), sh, buf: [sz.x, sz.y], pr: r.getPixelRatio(), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; });
console.log(JSON.stringify(info));
await b.close().catch(() => {});
