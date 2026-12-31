// Сквозные проверки настоящей сборки в браузере: запуск, интерфейс, полный сюжет, сохранения, работа без сети.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SHOTS = fileURLToPath(new URL('../../shots/', import.meta.url)); mkdirSync(SHOTS, { recursive: true });
const botCode = () => readFileSync(fileURLToPath(new URL('./.tmp/bot.js', import.meta.url)), 'utf8');

function watch(page: Page) {
  const errors: string[] = [], foreign: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://localhost:4173/') && !u.startsWith('data:') && !u.startsWith('blob:')) foreign.push(u); });
  return { errors, foreign };
}
async function boot(page: Page) { await page.goto('./'); await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 }); await expect(page.getByText('Играть')).toBeVisible({ timeout: 30_000 }); }
async function newGame(page: Page, slot = 0) {
  await page.getByText('Играть').click(); await expect(page.getByText('Выбери ячейку')).toBeVisible({ timeout: 30_000 }); // стенд без видеокарты рисует медленно
  await page.getByText('Новая игра').nth(slot).click(); await page.waitForFunction(() => (window as any).__mira.mode === 'play');
  await page.waitForFunction(() => (window as any).__mira.cs !== '', null, { timeout: 60_000 }); // вступительная сценка началась
  await expect(async () => { await page.evaluate(() => (window as any).__mira.skipCs()); await expect(page.locator('.b-pause')).toBeVisible({ timeout: 1500 }); }).toPass({ timeout: 60_000 });
}
/** Дождаться конца анимаций появления, чтобы мерить и снимать готовый экран. */
const settled = (page: Page) => page.evaluate(() => Promise.all(document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})))).then(() => page.waitForTimeout(100));
/** Экран не должен съезжать: ни страница, ни слой интерфейса. */
const steady = (page: Page) => page.evaluate(() => { const u = document.getElementById('ui')!, r = u.getBoundingClientRect(); return [window.scrollX, window.scrollY, u.scrollTop, u.scrollLeft, document.documentElement.scrollTop, document.body.scrollTop, Math.round(r.top), Math.round(r.left)]; });
const shot = async (page: Page, name: string) => { await settled(page); await page.screenshot({ path: `${SHOTS}${test.info().project.name}-${name}.png` }); };

test('запуск: заставка без ошибок и без чужих адресов @ui', async ({ page }) => {
  const w = watch(page); await boot(page);
  await expect(page.locator('.logo')).toBeVisible(); await page.waitForTimeout(1500); await shot(page, '01-title');
  expect(w.errors).toEqual([]); expect(w.foreign).toEqual([]);
});

test('письмо от папы: показывается при первом запуске один раз, кнопка сразу начинает игру @ui', async ({ page }) => {
  const { errors } = watch(page); const TEXT = 'Мира, дочка, с Новым годом! Ты хотела свою игру про кота, но я сделал игру про тебя и кота! Его зовут Мрак, он черный. Тебе придется играть за вас обоих. Друг без друга вы не сможете. Все задания нужно проходить сообща. Попробуй пройди эту игру и скажи как тебе! Люблю. Папа.';
  await page.goto('./?letter'); await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 }); const card = page.locator('.letter'); await expect(card).toBeVisible({ timeout: 30_000 });
  expect(await card.locator('p').allTextContents().then((a) => a.join(' '))).toBe(TEXT); // текст дословно
  const vp = page.viewportSize()!; const sheet = (await card.locator('.sheet').boundingBox())!, btn = (await page.getByText('Начать играть').boundingBox())!;
  expect(sheet.x).toBeGreaterThanOrEqual(0); expect(sheet.y).toBeGreaterThanOrEqual(0); expect(sheet.x + sheet.width).toBeLessThanOrEqual(vp.width); expect(sheet.y + sheet.height).toBeLessThanOrEqual(vp.height);
  expect(btn.height).toBeGreaterThanOrEqual(44); expect(btn.y + btn.height).toBeLessThanOrEqual(sheet.y + sheet.height); // кнопка целиком на листе
  expect(await card.locator('.txt').evaluate((e) => e.scrollHeight <= e.clientHeight + 1)).toBe(true); // письмо видно целиком, без прокрутки
  await page.screenshot({ path: `test-results/letter-${vp.width}.png` });
  await page.getByText('Начать играть').click(); await page.waitForFunction(() => (window as any).__mira.mode === 'play', null, { timeout: 60_000 }); await expect(card).toHaveCount(0);
  await page.waitForFunction(() => (window as any).__mira.cs !== '', null, { timeout: 60_000 }); await page.evaluate(() => (window as any).__mira.skipCs());
  await page.goto('./?letter'); await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 }); await expect(page.getByText('Играть', { exact: true })).toBeVisible({ timeout: 30_000 }); await expect(page.locator('.letter')).toHaveCount(0); // второй раз письма нет
  expect(errors).toEqual([]);
});

test('игровой экран: не больше шести кнопок, размеры для пальца, пауза и разделы @ui', async ({ page }) => {
  const w = watch(page); await boot(page); await newGame(page); await page.waitForTimeout(800); await shot(page, '02-hud');
  const hud = await page.evaluate(() => [...document.querySelectorAll('.hud > *')].filter((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.05; }).map((e) => { const r = e.getBoundingClientRect(); return { c: e.className, w: r.width, h: r.height, x: r.left, y: r.top, r: r.right, b: r.bottom }; }));
  expect(hud.length).toBeLessThanOrEqual(6);
  const vp = page.viewportSize()!;
  for (const e of hud) { expect(e.h, e.c).toBeGreaterThanOrEqual(56); expect(e.x, e.c).toBeGreaterThanOrEqual(0); expect(e.y, e.c).toBeGreaterThanOrEqual(0); expect(e.r, e.c).toBeLessThanOrEqual(vp.width); expect(e.b, e.c).toBeLessThanOrEqual(vp.height); }
  const jump = hud.find((e) => e.c.includes('b-jump'))!; expect(jump.w).toBeGreaterThanOrEqual(76); expect(jump.h).toBeGreaterThanOrEqual(76);
  // цель сворачивается в картинку
  await expect(page.locator('.goal')).not.toHaveClass(/min/); await expect(page.locator('.goal')).toHaveClass(/min/, { timeout: 90_000 }); // без видеокарты анимированные модели рисуются 1–2 кадра в секунду
  // пауза и разделы
  await page.locator('.b-pause').click(); await expect(page.getByText('Продолжить')).toBeVisible(); await shot(page, '03-pause');
  const fits = await page.evaluate(() => { const p = document.querySelector('.panel')!.getBoundingClientRect(), b = [...document.querySelectorAll('.panel .btn')].map((e) => e.getBoundingClientRect()); return b.every((r) => r.top >= p.top && r.bottom <= p.bottom + 1 && r.height >= 56); });
  expect(fits, 'все кнопки паузы видны и не меньше 56').toBe(true);
  await page.getByText('Карта и задания').click(); await expect(page.locator('.panel canvas, .panel .map').first()).toBeVisible(); await shot(page, '04-map'); await page.locator('.x').click();
  await page.getByText('Наряды').click(); await expect(page.locator('.tab').first()).toBeVisible(); await page.waitForTimeout(1500); await shot(page, '05-outfits'); await page.locator('.x').click();
  await page.getByText('Альбом').click(); await expect(page.getByText(/Альбом/).first()).toBeVisible(); await shot(page, '06-album'); await page.locator('.x').click();
  await page.getByText('Настройки').click(); await expect(page.getByText('Музыка')).toBeVisible(); await shot(page, '07-settings'); await page.locator('.x').click();
  // «Родителям» открывается только долгим нажатием
  // короткое нажатие не открывает раздел, но объясняет, что делать
  const par = page.locator('.panel .hold'); await expect(par).toHaveText('Родителям'); await par.click(); await expect(page.getByText('Сохранить в файл')).toHaveCount(0);
  await expect(par).toHaveText('Держите 2 секунды'); await expect(par).toHaveText('Родителям', { timeout: 6000 });
  const bb = (await par.boundingBox())!; await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await expect(page.getByText('Сохранить в файл')).toBeVisible({ timeout: 15_000 }); await page.mouse.up(); await shot(page, '08-parents');
  expect(await steady(page), 'экран не съехал').toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  expect(w.errors).toEqual([]); expect(w.foreign).toEqual([]);
});

test('кнопки меню срабатывают с первого касания, даже если палец чуть сдвинулся @ui', async ({ page }) => {
  const w = watch(page); await boot(page);
  // Safari не присылает click, когда палец во время касания сдвинулся: повторяем именно этот случай.
  const touch = (sel: string, dx: number, dy: number) => page.evaluate(([sel, dx, dy]) => {
    const b = [...document.querySelectorAll('button')].find((e) => e.textContent!.trim() === sel)!, r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const o = { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, composed: true };
    b.dispatchEvent(new PointerEvent('pointerdown', { ...o, clientX: x, clientY: y })); b.dispatchEvent(new PointerEvent('pointermove', { ...o, clientX: x + (dx as number) / 2, clientY: y + (dy as number) / 2 }));
    b.dispatchEvent(new PointerEvent('pointerup', { ...o, clientX: x + (dx as number), clientY: y + (dy as number) }));
  }, [sel, dx, dy] as const);
  await touch('Играть', 80, 0); await page.waitForTimeout(300); await expect(page.getByText('Выбери ячейку'), 'палец уехал далеко: это не нажатие').toHaveCount(0);
  await touch('Играть', 9, 7); await expect(page.getByText('Выбери ячейку')).toBeVisible();
  await page.locator('.x').click(); await expect(page.getByText('Выбери ячейку')).toHaveCount(0);
  // настоящее касание даёт ровно одно срабатывание, а не два
  await page.evaluate(() => { (window as any).__n = 0; [...document.querySelectorAll('button')].find((e) => e.textContent!.trim() === 'Настройки')!.addEventListener('click', () => (window as any).__n++); });
  const sb = (await page.getByRole('button', { name: 'Настройки' }).boundingBox())!; await page.touchscreen.tap(sb.x + sb.width / 2, sb.y + sb.height / 2);
  await expect(page.getByText('Музыка')).toBeVisible(); await page.waitForTimeout(700); expect(await page.evaluate(() => (window as any).__n)).toBe(1);
  await page.locator('.x').click();
  // «Родителям» с заставки: подсказка при коротком касании, раздел после удержания
  const par = page.locator('.title .hold'); const pb = (await par.boundingBox())!; await page.touchscreen.tap(pb.x + pb.width / 2, pb.y + pb.height / 2);
  await expect(par).toHaveText('Держите 2 секунды'); await expect(page.getByRole('heading', { name: 'Родителям' })).toHaveCount(0);
  await page.evaluate(() => { const b = document.querySelector('.title .hold')!, r = b.getBoundingClientRect(); b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); });
  await expect(page.getByRole('heading', { name: 'Родителям' })).toBeVisible({ timeout: 15_000 });
  expect(w.errors).toEqual([]); expect(w.foreign).toEqual([]);
});

test('потеря видеокарты: игра сохраняется, сама перезапускается в бережном режиме и не теряет прогресс', async ({ page }) => {
  await boot(page); await newGame(page);
  await page.evaluate(() => { const m = (window as any).__mira; m.skipCs(); m.sim.set('guard.test'); });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mira.guard') || '{}').alive)).toBe(true);
  await Promise.all([page.waitForEvent('load', { timeout: 60_000 }), page.evaluate(() => { const g = (window as any).__mira.gfx.renderer.getContext(); g.getExtension('WEBGL_lose_context').loseContext(); })]);
  await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 }); await expect(page.getByText('Играть')).toBeVisible({ timeout: 30_000 });
  const g = await page.evaluate(() => JSON.parse(localStorage.getItem('mira.guard') || '{}')); expect(g.gpu).toBe(true); expect(g.loss).toBe(1);
  expect(await page.evaluate(() => (window as any).__mira.gfx.renderer.getContextAttributes().antialias)).toBe(false);
  await page.getByText('Играть').click(); await page.getByText('Продолжить').first().click(); await page.waitForFunction(() => (window as any).__mira.mode === 'play', null, { timeout: 60_000 });
  expect(await page.evaluate(() => !!(window as any).__mira.sim.flags['guard.test'])).toBe(true);
});
test('текстуры: видеокарта получает сжатые, а без их поддержки игра сама берёт обычные', async ({ page, browser }) => {
  const w = watch(page); await boot(page);
  const a = await page.evaluate(() => { const m = (window as any).__mira; let packed = 0, all = 0; const seen = new Set<string>(); m.gfx.scene.traverse((o: any) => { for (const mt of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { const t = mt.map; if (t && !seen.has(t.uuid)) { seen.add(t.uuid); all++; if (t.isCompressedTexture) packed++; } } }); return { plain: m.plainTex, packed, all }; });
  expect(a.plain).toBe(false); expect(a.packed).toBeGreaterThan(40); expect(w.errors).toEqual([]);
  const ctx = await browser.newContext({ ...test.info().project.use, baseURL: test.info().project.use.baseURL }); const p2 = await ctx.newPage(); const w2 = watch(p2);
  await p2.addInitScript(() => { const g = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (this: WebGL2RenderingContext, n: string) { return /astc/i.test(n) ? null : (g as any).call(this, n); } as any; });
  await boot(p2); const b = await p2.evaluate(() => { const m = (window as any).__mira; let packed = 0; m.gfx.scene.traverse((o: any) => { for (const mt of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) if (mt.map?.isCompressedTexture) packed++; }); return { plain: m.plainTex, packed }; });
  expect(b.plain).toBe(true); expect(b.packed).toBe(0); expect(w2.errors).toEqual([]); await ctx.close();
});
test('примерка: все группы внешности, поворот, сохранение и повторный вход',async({page})=>{
  const w=watch(page);await boot(page);await newGame(page);
  expect(await page.evaluate(()=>{
    const g=(window as any).__mira.gfx;
    return !!(g.ents.cat.root.getObjectByName('Plume7')&&g.ents.mira.root.getObjectByName('Hips')&&g.scene.getObjectByName('bike'));
  }),'игра загрузила обе анимированные модели и набор города').toBe(true);
  await page.evaluate(()=>{
    const m=(window as any).__mira;m.sim.active='mira';
    m.sim.mira.yaw=Math.PI;m.gfx.ents.mira.root.rotation.set(0,Math.PI,0);
  });
  await page.locator('.b-pause').click();await page.getByText('Наряды').click();
  await expect(page.getByText('Чуть ниже плеч')).toBeVisible();
  await page.mouse.move(110,158);await page.mouse.down();await page.mouse.move(295,158,{steps:6});await page.mouse.up();
  for(const name of ['Причёска: дальше','Длина: дальше','Волосы: Медные','Верх: дальше','Цвет верха: Коралл','Брюки: дальше','Обувь: дальше','Цвет обуви: Вишня']){
    await page.getByRole('button',{name,exact:true}).click();
  }
  const selected={'look.style':'1','look.length':'2','look.hair':'3','look.shirt':'1','look.fabric':'1','look.pants':'1','look.shoes':'1','look.leather':'1'};
  await expect.poll(()=>page.evaluate(async()=>{
    const m=(window as any).__mira;
    return {slot:m.ui.slot,wear:(await m.store.read(m.ui.slot))?.wear};
  }),{timeout:30_000}).toMatchObject({slot:1,wear:selected});
  await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))));
  await shot(page,'14-styled');
  await page.locator('.tab').last().click();await expect(page.locator('.features')).toHaveCount(0);
  await page.locator('.tab').first().click();await expect(page.getByText('До лопаток')).toBeVisible();
  const alignment=await page.evaluate(()=>{
    const m=(window as any).__mira;m.ui.close();
    const h=m.sim.mira,root=m.gfx.ents.mira.root;
    m.run(14,{mz:-1});m.gfx.frame(.016,.016,{dx:0,dy:0});
    const dir=root.getWorldDirection(root.position.clone());
    return (dir.x*h.vx+dir.z*h.vz)/Math.max(.01,Math.hypot(h.vx,h.vz));
  });
  expect(alignment).toBeGreaterThan(.98);
  await page.reload();await page.getByText('Играть').click();await page.getByText('Продолжить').first().click();
  await page.waitForFunction(()=>(window as any).__mira.mode==='play');
  expect(await page.evaluate(()=>(window as any).__mira.sim.wear)).toMatchObject(selected);
  expect(w.errors).toEqual([]);
});

test('управление: стик двигает героя, кнопки прыжка и смены героя работают', async ({ page }) => {
  const w = watch(page); await boot(page); await newGame(page);
  const pos = () => page.evaluate(() => { const s = (window as any).__mira.sim; return { x: s.cur.x, y: s.cur.y, z: s.cur.z, who: s.active }; });
  const a = await pos();
  await page.dispatchEvent('.touch', 'pointerdown', { pointerId: 5, pointerType: 'touch', clientX: 120, clientY: 250, isPrimary: true, bubbles: true });
  await page.dispatchEvent('.touch', 'pointermove', { pointerId: 5, pointerType: 'touch', clientX: 60, clientY: 250, isPrimary: true, bubbles: true });
  await page.waitForFunction((p) => { const s = (window as any).__mira.sim; return Math.hypot(s.cur.x - p.x, s.cur.z - p.z) > 0.4; }, a, { timeout: 60_000 });
  await page.dispatchEvent('.touch', 'pointerup', { pointerId: 5, pointerType: 'touch', clientX: 60, clientY: 250, isPrimary: true, bubbles: true });
  await page.locator('.b-swap').click(); await page.waitForFunction((who) => (window as any).__mira.sim.active !== who, a.who, { timeout: 30_000 });
  await page.locator('.b-jump').dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true });
  // Мрак: пока палец держит кнопку, видна дуга прицельного прыжка; отпускание прыгает.
  await page.waitForFunction(() => { const s = (window as any).__mira.sim; return s.active === 'cat' && s.cat.aim > 0 && s.aimN > 3; }, null, { timeout: 30_000 });
  expect(await page.evaluate(() => (window as any).__mira.sim.cur.y)).toBeLessThan(0.15);
  await page.locator('.b-jump').dispatchEvent('pointerup', { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true });
  await page.waitForFunction(() => (window as any).__mira.sim.cur.y > 0.15, null, { timeout: 30_000 });
  // Короткое нажатие прыгает сразу, без прицела.
  await page.waitForFunction(() => { const s = (window as any).__mira.sim; return s.cur.ground && s.aimN === 0; }, null, { timeout: 30_000 });
  await page.locator('.b-jump').dispatchEvent('pointerdown', { pointerId: 8, pointerType: 'touch', isPrimary: true, bubbles: true });
  await page.locator('.b-jump').dispatchEvent('pointerup', { pointerId: 8, pointerType: 'touch', isPrimary: true, bubbles: true });
  await page.waitForFunction(() => (window as any).__mira.sim.cur.y > 0.15, null, { timeout: 30_000 });
  expect(w.errors).toEqual([]);
});

test('весь сюжет проходится в браузере; сохранение переживает перезагрузку и работу без сети', async ({ page, context }) => {
  const w = watch(page); await boot(page); await newGame(page);
  await page.evaluate(botCode());
  const n = await page.evaluate(() => window.__bot.count); expect(n).toBe(13);
  for (let i = 0; i < n; i++) {
    const err = await page.evaluate((k) => window.__bot.step(k), i); expect(err, 'задание ' + (i + 1)).toBe('');
    await page.evaluate(() => { const m = (window as any).__mira; m.ui.close(); m.gfx.snapCamera(); }); await page.waitForTimeout(1200); expect(await steady(page), 'экран не съехал').toEqual([0, 0, 0, 0, 0, 0, 0, 0]); await shot(page, `10-story-${String(i + 1).padStart(2, '0')}`);
  }
  const done = await page.evaluate(() => { const s = (window as any).__mira.sim; return { epi: !!s.flags['epi.done'], pct: s.percent(), tod: s.tod }; });
  expect(done.epi).toBe(true); expect(done.pct).toBeGreaterThan(30);
  await page.evaluate(() => (window as any).__mira.save());
  // перезагрузка: ячейка на месте
  await page.reload(); await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 });
  await page.getByText('Играть').click(); await expect(page.getByText('Продолжить').first()).toBeVisible({ timeout: 30_000 }); await shot(page, '11-slots-after-reload');
  await page.getByText('Продолжить').first().click(); await page.waitForFunction(() => (window as any).__mira.mode === 'play');
  const again = await page.evaluate(() => { const s = (window as any).__mira.sim; return { epi: !!s.flags['epi.done'], pct: s.percent() }; });
  expect(again).toEqual({ epi: true, pct: done.pct });
  // без сети: игра открывается из памяти устройства и сохранение читается
  await expect.poll(()=>page.evaluate(async()=>!!(await navigator.serviceWorker.getRegistration())?.active),{timeout:60_000}).toBe(true);
  await expect.poll(()=>page.evaluate(async()=>{
    const key=(await caches.keys()).find(k=>k.startsWith('mira-shell-'));
    if(!key)return false;
    const cache=await caches.open(key);
    return (await Promise.all(['./','chars/cat.glb','chars/mira.glb','kit.glb','meadow.atx'].map(file=>cache.match(file)))).every(Boolean);
  }),{timeout:60_000}).toBe(true);
  await context.setOffline(true); await page.reload(); await page.waitForFunction(() => (window as any).__mira, null, { timeout: 90_000 });
  await page.getByText('Играть').click(); await expect(page.getByText('Продолжить').first()).toBeVisible({ timeout: 30_000 }); await shot(page, '12-offline');
  await context.setOffline(false);
  expect(await steady(page), 'экран не съехал').toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  expect(w.errors).toEqual([]); expect(w.foreign).toEqual([]);
});

test('перенос сохранения файлом: выгрузка, затем загрузка возвращает прежний прогресс', async ({ page }) => {
  const w = watch(page); await boot(page); await newGame(page);
  await page.evaluate(botCode()); expect(await page.evaluate(() => window.__bot.step(0))).toBe('');
  const parents = () => page.evaluate(() => { const m = (window as any).__mira; m.ui.close(); m.ui.openParents(() => m.ui.openPause()); });
  const state = () => page.evaluate(() => { const s = (window as any).__mira.sim; return { pct: s.percent(), o1: s.qs.o1, o2: s.qs.o2 ?? 0, open2: !!s.flags.open2 }; });
  const before = await state(); expect(before.o1).toBe(-1); expect(before.open2).toBe(false);
  await parents();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByText('Сохранить в файл').click()]);
  const path = (await dl.path())!; expect(dl.suggestedFilename()).toMatch(/\.json$/); expect(readFileSync(path, 'utf8').length).toBeGreaterThan(200);
  expect(await page.evaluate(() => window.__bot.step(1))).toBe(''); const mid = await state(); expect(mid.open2).toBe(true);
  await parents();
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByText('Загрузить из файла').click()]);
  await chooser.setFiles(path); await page.getByText('Заменить', { exact: true }).click();
  await expect(page.getByText('Сохранение загружено.')).toBeVisible({ timeout: 20_000 }); await shot(page, '13-import');
  expect(await state()).toEqual(before);
  expect(w.errors).toEqual([]);
});
