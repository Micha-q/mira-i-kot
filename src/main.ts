// Запуск игры: цикл, события, сценки, сохранение, музыка.
import { PerfMeter } from './core/perf';
import '@fontsource/nunito/cyrillic-700.css';
import '@fontsource/nunito/cyrillic-800.css';
import '@fontsource/nunito/cyrillic-900.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/nunito/latin-900.css';
import { world } from '../content/world';
import { Sound } from './core/audio';
import { Controls } from './core/input';
import { loadSettings } from './core/settings';
import { loadChars } from './gfx/chars';
import { loadKit } from './gfx/kit';
import { loadModels } from './gfx/gb';
import { Gfx } from './gfx/render';
import { CUTSCENES, MAIN, QBY, type Beat } from './quests/quests';
import { SaveStore, fileName, fromFile, toFile } from './save/store';
import { NOINPUT, Sim, type Ev, type Input } from './sim/sim';
import { DICON, UI, el } from './ui/ui';
import type { V3 } from './world/defs';

import { startGuard } from './guard';
import { blurryLeft, createRenderer, initKtx, sharpen, usingPlain } from './gfx/ktx';
declare const __APP_VERSION__: string;
const STEP = 1 / 60;
const canvas = document.getElementById('scene') as HTMLCanvasElement, root = document.getElementById('ui') as HTMLElement;
const boot=document.getElementById('boot')!;
const progress=(value:number,label:string)=>{
  boot.querySelector('progress')!.value=value;
  boot.querySelector('span')!.textContent=label;
  performance.mark('boot'+value);
};
const st = loadSettings(), snd = new Sound(), store = new SaveStore();
const initStore=store.init().catch(()=>{});
const base=import.meta.env.BASE_URL;
const guard = startGuard(__APP_VERSION__);
const renderer = createRenderer(canvas, guard.lite); initKtx(renderer);
const loaded=Promise.allSettled([
  loadKit(base),loadChars(base),
  fetch(base+'models.bin').then(r=>r.arrayBuffer()).then(loadModels),
  Promise.race([document.fonts.load('900 40px Nunito','Мира'),new Promise(r=>setTimeout(r,900))])
]);
progress(18,'Знакомимся с жителями…');
await new Promise(resolve=>setTimeout(resolve,0));
const sim = new Sim(world()), blank = sim.serialize();
progress(42,'Расставляем дома…');
// Пока качаются модели, полоска идёт по числу уже полученных файлов, а не стоит на месте (до меню их около 90).
let got=0; const seen=typeof PerformanceObserver==='function'?new PerformanceObserver(l=>{got+=l.getEntries().length;boot.querySelector('progress')!.value=42+22*Math.min(1,got/90);}):null;
try{seen?.observe({type:'resource',buffered:true});}catch{/* полоска просто постоит */}
await loaded; seen?.disconnect(); const sharpDone = sharpen();
progress(65,'Зажигаем фонари…');
await new Promise(resolve=>setTimeout(resolve,0));
const gfx = new Gfx(canvas, sim, guard.lite, renderer);
progress(82,'Готовим первый квартал…');
await gfx.prepare(1);
const touch = el('div', 'touch'), ctl = new Controls(touch, st);
const perf = new PerfMeter(__APP_VERSION__, document.body, () => gfx.gpuName());
let mode: 'title' | 'play' = 'title', slot = 0, held = false, persisted = false, acc = 0, last = 0, raf = 0, frameNo = 0, saveT = 0, wantSave = false, saving = false, stepT = 0, breakT = 0, titleA = 0.9;
let cs: { beats: Beat[]; i: number; t: number; id: string } | null = null; const csQueue: string[] = [];

const save = async () => { if (mode !== 'play' || saving) return; saving = true; wantSave = false; saveT = 0; sim.dirty = false; try { await store.write(slot, sim.serialize()); } catch { /* повторим при следующем сохранении */ sim.dirty = true; } saving = false; };
const applySettings = () => { snd.setVolumes(st.music, st.sfx); gfx.setQuality(st.quality); gfx.lessMotion = st.lessMotion; perf.set(st.perf); };
const music = () => { snd.setMusic(mode === 'title' ? 'title' : sim.tod === 'festival' ? 'festival' : 'd' + sim.district); snd.setMood(sim.tod === 'fog' ? 0.75 : sim.tod === 'evening' ? 0.3 : 0); };
const enter = () => { ui.inGame = true; ui.slot = slot; ui.hideTitle(); ui.close(); ui.showHud(true); ctl.enabled = true; gfx.cine = null; gfx.setTod(sim.tod, true); gfx.ents.applyWear(); gfx.yaw = sim.cur.yaw + Math.PI; gfx.pitch = 0.26; gfx.snapCamera(); mode = 'play'; held = false; acc = 0; breakT = 0; music(); store.persist().then((ok) => (persisted = ok)).catch(() => {}); };
const toTitle = () => { mode = 'title'; ctl.enabled = false; ctl.release(); cs = null; csQueue.length = 0; banners.length = 0; ui.cine(false); snd.duck(1); sim.load(blank); gfx.lightsOn = false; gfx.setTod('morning', true); ui.showTitle(); music(); };

const ui = new UI(root, sim, gfx, snd, ctl, st, {
  version: __APP_VERSION__,
  async play(s, fresh) {
    snd.unlock(); slot = s; const data = fresh ? null : await store.read(s).catch(() => null);
    if (data) sim.load(data); else { sim.load(blank); sim.newGame(); }
    if(data) await gfx.prepare(sim.district);
    enter(); if (!data) { wantSave = true; }
  },
  resume() { held = false; snd.duck(cs ? 0.5 : 1); },
  pause() { held = true; snd.duck(0.45); ctl.release(); sim.cancelAim(); },
  async quit() { await save(); toTitle(); },
  slots: () => store.list(),
  remove: async (s) => { await store.remove(s); try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i)!; if (k.startsWith(`mira.photo.${s}.`)) localStorage.removeItem(k); } } catch { /* нет хранилища */ } },
  exportSave() {
    const text = toFile(sim.serialize()), name = fileName(); const file = new File([text], name, { type: 'application/json' }); const nav = navigator as any;
    if (nav.canShare?.({ files: [file] })) { nav.share({ files: [file], title: 'Мира и кот' }).catch(() => {}); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  async importSave(f) {
    try { const data = fromFile(await f.text()); await store.write(slot, data); sim.load(data); await gfx.prepare(sim.district); gfx.setTod(sim.tod, true); gfx.ents.applyWear(); gfx.snapCamera(); music(); return 'Сохранение загружено.'; }
    catch (e) { return 'Не получилось: ' + ((e as Error).message || 'файл не подходит') + '.'; }
  },
  async clearCache() { try { const rs = await navigator.serviceWorker?.getRegistrations(); for (const r of rs ?? []) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); } catch { /* нет кэша */ } location.reload(); },
  settingsChanged: applySettings, perfBrief: () => perf.brief(), perfText: () => perf.text(),
  travel(d) { ui.close(); ui.fade(true); held = true; setTimeout(() => { sim.travel(d); gfx.yaw = Math.PI; gfx.snapCamera(); held = false; ui.fade(false); snd.play('tram'); }, 320); },
  skip() { if (cs && cs.t > 0.35) cs.t = 1e9; },
  storageInfo: () => (persisted ? 'Сохранения закреплены за игрой на этом устройстве.' : 'Safari может стереть сохранения, если в игру долго не заходить. Добавьте игру на экран «Домой» и время от времени сохраняйте в файл.'),
  saveLook(){wantSave=true;},
  view(who){gfx.studio.subject=who;viewing=!!who;},
}, touch);
let viewing = false, bannerT = 0; const banners: [string, string][] = [];

// ---------- сценки ----------
const posOf = (id: string): V3 => gfx.posOf(id) ?? [sim.cur.x, sim.cur.y + 1, sim.cur.z];
function beat() {
  const b = cs!.beats[cs!.i]; cs!.t = 0; const p = posOf(b.at), eye = gfx.eye; const far = Math.hypot(p[0] - eye.x, p[2] - eye.z) > 22; const big = b.at.startsWith('biglight') || b.at === 'cttop' || b.at === 'ctbell' || b.at === 'beacon';
  const yaw = far ? Math.atan2(sim.cur.x - p[0], sim.cur.z - p[2]) + 0.5 : Math.atan2(eye.x - p[0], eye.z - p[2]);
  gfx.cine = { at: [p[0], p[1] - (big ? 1.5 : 0.35), p[2]], yaw, dist: big ? 15 : b.at === 'cat' ? 4.2 : 6.2, pitch: big ? 0.12 : 0.3 }; if (far) gfx.cut();
  ui.clearBubbles(); if (b.say) ui.bubble(b.who ?? b.at, b.say, b.dur + 0.3, true, b.who ? null : [p[0], p[1] + (big ? 1.2 : 0.4), p[2]]);
  const sp = gfx.ents.spirit; sp.visible = b.fx === 'spirit'; if (b.fx === 'spirit') { sp.position.set(p[0] + 0.9, p[1] - 0.6, p[2] + 0.4); snd.play('poof'); gfx.burst('poof', [p[0] + 0.9, p[1], p[2] + 0.4], 0xcfe0ff, 18); }
  if (b.fx === 'light') { gfx.burst('light', p, 0xffe9a0, 40); snd.play('spark'); snd.play('win', 0.6); } if (b.fx === 'lights') { gfx.lightsOn = true; snd.play('firework'); snd.play('bell', 0.7); }
  if (b.who) { const e = sim.ents.get(b.who); const k = e?.o.k; snd.play(b.who === 'cat' ? 'meow' : 'talk', 0.9, k === 'papa' ? 'low' : ''); } else if (b.at === 'ctbell') snd.play('bell');
}
function startCs(id: string) { const beats = CUTSCENES[id]; if (!beats?.length) return; cs = { beats, i: 0, t: 0, id }; ui.cine(true); ctl.release(); sim.cancelAim(); snd.duck(0.5); beat(); }
function endCs() {
  const id = cs!.id; cs = null; ui.clearBubbles(); gfx.ents.spirit.visible = false; gfx.lightsOn = false;
  if (csQueue.length) { startCs(csQueue.shift()!); return; }
  gfx.cine = null; gfx.yaw = sim.cur.yaw + Math.PI; gfx.snapCamera(); ui.cine(false); snd.duck(1); wantSave = true;
  if (id === 'credits') ui.banner('Огоньки вернулись!', 'Город открыт. Ищи искорки и духа');
}
function tickCs(dt: number) {
  const c = cs!, b = c.beats[c.i]; c.t += dt;
  if (b.fx === 'fly') { const p = posOf(b.at), k = c.t / b.dur; if (frameNo % 3 === 0) gfx.burst('spark', [p[0] + k * 5, p[1] + k * k * 9, p[2] - k * 6], 0xfff0b0, 5); if (c.t < dt * 1.5) snd.play('spark'); }
  if (b.fx === 'spirit') { const sp = gfx.ents.spirit; sp.position.y += Math.sin(gfx.time * 3) * 0.004; sp.rotation.y = Math.atan2(gfx.eye.x - sp.position.x, gfx.eye.z - sp.position.z); }
  if (c.t >= b.dur) { if (++c.i >= c.beats.length) endCs(); else beat(); }
}

// ---------- события игры ----------
const heroPos = (who: string): V3 => { const h = sim.hero(who === 'cat' ? 'cat' : 'mira'); return [h.x, h.y, h.z]; };
const volAt = (p: V3 | null) => { if (!p) return 1; const d = Math.hypot(p[0] - sim.cur.x, p[2] - sim.cur.z); return Math.max(0, 1 - d / 34); };
function handle(e: Ev) {
  switch (e.t) {
    case 'cs': csQueue.push(e.id); break;
    case 'quest': { const q = QBY[e.id]; if (e.kind === 'start') { banners.push([q.name, q.main ? `Глава ${MAIN.indexOf(q.id) + 1}` : 'Новое задание']); } else if (e.kind === 'done') { if (!q.main) ui.banner('Готово!', q.name); snd.play('win'); gfx.burst('light', [sim.cur.x, sim.cur.y + 1, sim.cur.z], 0xffe9a0, 24); } else snd.play('pick'); ui.hint(0); break; }
    case 'tod': gfx.setTod(e.tod); music(); break;
    case 'outfit': ui.toast('🎁', 'Новая вещь', e.name ?? '', true); snd.play('outfit'); break;
    case 'bubble': ui.bubble(e.at, e.text); break;
    case 'sfx': { const p = e.at ? gfx.posOf(e.at) : e.who ? heroPos(e.who) : null; let who = e.who ?? ''; if (e.id === 'talk' && e.at) { const k = sim.ents.get(e.at)?.o.k; who = k === 'papa' || k === 'gramps' || k === 'sailor' || !k ? 'low' : k === 'kid' ? 'kid' : k === 'whitecat' || k === 'duck' ? 'cat' : ''; } snd.play(e.id, volAt(p), who); break; }
    case 'fx': { const p = gfx.posOf(e.at); if (p) gfx.burst('spark', p, 0xffe9a0, 20); break; }
    case 'knock': snd.play('drop', volAt(gfx.posOf(e.id))); { const p = gfx.posOf(e.id); if (p) gfx.burst('dust', p, 0xe8e0d0, 10); } break;
    case 'photo': { ui.flash(); snd.play('photo'); const img = gfx.snapshot(); if (img) try { localStorage.setItem(ui.photoKey(e.id), img); } catch { /* альбом покажет значок района */ } ui.toast('📷', e.name ?? 'Снимок', `Альбом: ${sim.counts.photo ?? 0} из ${sim.photoTotal}`, false, img); break; }
    case 'spark': snd.play('spark'); { const p = gfx.posOf(e.id); if (p) gfx.burst('spark', p, 0xfff0a0, 22); } ui.toast('✨', `${e.n} из ${sim.sparkTotal}`); break;
    case 'pick': { snd.play('pick'); const p = gfx.posOf(e.id); if (p) gfx.burst('spark', p, 0xffffff, 10); let total = 0, icon = '⭐'; for (const id in sim.qs) { const s = sim.step(id); if (s && s.type === 'count' && s.v === e.grp) { total = s.n ?? 0; icon = s.i; } } if (total) ui.toast(icon, `${Math.min(e.n, total)} из ${total}`); break; }
    case 'land': { const p = heroPos(e.who); if (e.v > 4) gfx.burst('dust', p, 0xe6dcc8, Math.min(16, 4 + e.v)); snd.play('land', Math.min(1, 0.25 + e.v / 14) * (e.who === sim.active ? 1 : 0.4)); break; }
    case 'poof': gfx.burst('poof', heroPos(e.who), 0xffffff, 16); snd.play('poof', 0.7); break;
    case 'respawn': if (e.who === sim.active) { if (e.water) snd.play('splash'); ui.fade(true); setTimeout(() => { gfx.snapCamera(); ui.fade(false); }, 260); } gfx.burst(e.water ? 'splash' : 'poof', heroPos(e.who), e.water ? 0xbfe6ff : 0xffffff, 18); break;
    case 'swap': gfx.swapFly(); snd.play('swap', 1, e.who); break;
    case 'call': if (e.mode === 'follow') { snd.play(e.who === 'cat' ? 'whistle' : 'meow'); ui.bubble(sim.active, e.who === 'cat' ? 'Мрак, ко мне!' : 'Мяу!', 1.4); } else { snd.play('wait'); ui.bubble(sim.active, e.who === 'cat' ? 'Жди тут' : 'Мрр…', 1.4); } break;
    case 'feather': ui.toast('🪶', 'Пёрышко', `Перья: ${e.n}`); snd.play('pick'); break;
    case 'roof': ui.toast('🏠', e.name, `Крыши: ${e.n} из ${sim.roofTotal}`); snd.play('pick'); break;
    case 'district': ui.toast(DICON[e.d], sim.ds[e.d - 1].def.name); music(); break;
    case 'travel': music(); wantSave = true; break;
    case 'save': wantSave = true; break;
    case 'hint': ui.hint(e.stage); break;
    case 'tramMenu': ui.openTram(); break;
  }
}

// ---------- цикл ----------
const noLook = { dx: 0, dy: 0 }, look = { dx: 0, dy: 0 }, inp: Input = { ...NOINPUT };
const angDiff = (a: number, b: number) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
function frame(now: number) {
  raf = requestAnimationFrame(frame); frameNo++;
  if (perf.on) perf.tick(now, mode === 'play' && !held && !ui.panel && !cs, { level: gfx.qualityLevel, calls: gfx.drawCalls, tris: gfx.tris, mode: gfx.qualityMode });
  const portrait = window.innerHeight > window.innerWidth * 1.05, quiet = mode === 'title' || held || !!ui.panel || portrait;
  if (quiet && frameNo % 2) return; // меню и пауза идут на 30 кадрах: меньше греется
  const dtReal = Math.min(0.1, (now - last) / 1000 || STEP); last = now; snd.update();
  if (mode === 'title') { titleA += dtReal * 0.05; if (!viewing) gfx.cine = { at: [78, 4, 78], yaw: titleA, dist: 74, pitch: 0.42 }; gfx.frame(dtReal, dtReal, noLook); ui.update(dtReal, false); return; }
  if (portrait) return;
  const p = ctl.poll(dtReal);
  if (cs) { if (!held) tickCs(dtReal); gfx.frame(dtReal, dtReal, noLook); ui.update(dtReal, false); return; }
  if (held || ui.panel) { if(wantSave && !saving)void save(); gfx.frame(viewing ? dtReal : 0, dtReal, noLook); ui.update(dtReal, false); return; }
  if (p.pause) { ui.openPause(); return; } if (p.map) { ui.openMap(false); return; }
  // джойстик → направление в мире относительно камеры
  const s = Math.sin(gfx.yaw), c = Math.cos(gfx.yaw); inp.mx = -s * p.y + c * p.x; inp.mz = -c * p.y - s * p.x; inp.jump = p.jump; inp.jumpHeld = p.jumpHeld; inp.act = p.act; inp.swap = p.swap; inp.call = p.call; inp.assist = true;
  acc += dtReal; let n = 0;
  while (acc >= STEP && n < 4) { sim.tick(STEP, inp); inp.jump = inp.act = inp.swap = inp.call = false; acc -= STEP; n++; } if (n === 4) acc = 0;
  if (n === 0 && (p.jump || p.act || p.swap || p.call)) { sim.tick(STEP, inp); n = 1; }
  for (const e of sim.events) handle(e); sim.events.length = 0;
  // камера мягко заходит за спину, если её не трогают
  const h = sim.cur; look.dx = p.lookX; look.dy = p.lookY; if (ctl.lookIdle > 1.6 && h.speed > 1.5 && h.state === 'move' && !gfx.inside) { const d = angDiff(h.yaw + Math.PI, gfx.yaw); if (Math.abs(d) < 2.3) look.dx -= d * Math.min(1, dtReal * 0.9); }
  if (h.ground && h.state === 'move' && h.speed > 1.2) { stepT += dtReal * h.speed; if (stepT > (h.who === 'cat' ? 1.1 : 1.55)) { stepT = 0; snd.play('step', 0.8, h.who); } }
  gfx.frame(n * STEP, dtReal, look); ui.update(dtReal, true);
  if (csQueue.length && !cs) startCs(csQueue.shift()!);
  if (!cs && banners.length && (bannerT -= dtReal) <= 0) { const b = banners.shift()!; ui.banner(b[0], b[1]); snd.play('quest'); bannerT = 2.8; }
  saveT += dtReal; if (wantSave || (saveT > 30 && sim.dirty)) void save();
  if (st.breakMin > 0 && (breakT += dtReal) > st.breakMin * 60) { breakT = 0; ui.banner('Пора отдохнуть', 'Игра сохранена. Глазам нужен перерыв'); snd.play('bell', 0.5); void save(); }
}
const start = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
const resize = () => gfx.resize(Math.max(1, window.innerWidth), Math.max(1, window.innerHeight));
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 250));
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); snd.pause(); ctl.release(); void save(); guard.asleep(); } else { guard.awake(); snd.resume(); start(); } });
window.addEventListener('pagehide', () => { void save(); guard.asleep(); });
// Safari может сдвинуть страницу при фокусе или жесте: возвращаем экран на место.
const unscroll = () => { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); if (root.scrollTop || root.scrollLeft) { root.scrollTop = 0; root.scrollLeft = 0; } const b = document.body, h = document.documentElement; if (b.scrollTop || b.scrollLeft) { b.scrollTop = 0; b.scrollLeft = 0; } if (h.scrollTop || h.scrollLeft) { h.scrollTop = 0; h.scrollLeft = 0; } };
window.addEventListener('scroll', unscroll, { passive: true }); root.addEventListener('scroll', unscroll, { passive: true }); document.addEventListener('focusin', () => setTimeout(unscroll, 0));
window.addEventListener('pointerdown', () => snd.unlock(), { passive: true }); window.addEventListener('keydown', () => snd.unlock());
// Видеокарту отобрали (на телефоне так кончается нехватка памяти): сохраняемся и перезапускаемся бережно.
// Если система не вернула видеокарту сама, перезапускаемся через две секунды, чтобы не оставлять чёрный экран.
// У свёрнутой вкладки система забирает видеокарту и без нашей вины: тогда просто перезапускаемся при возвращении, без бережного режима.
// Перед перезапуском ждём запись: если в этот миг уже шло автосохранение, дожидаемся его и пишем ещё раз со свежим состоянием (но не дольше трёх секунд).
let lostT = 0, lost = false, mayReload = true, lostSave: Promise<unknown> = Promise.resolve();
const saveNow = async () => { for (let i = 0; saving && i < 60; i++) await new Promise((r) => setTimeout(r, 50)); await save(); };
const relaunch = () => { clearTimeout(lostT); const go = () => { if (mayReload) location.reload(); }; void Promise.race([lostSave, new Promise((r) => setTimeout(r, 3000))]).then(go, go); };
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); lost = true; lostSave = saveNow(); if (document.hidden) return; mayReload = guard.gpuLost(); lostT = window.setTimeout(relaunch, 2000); });
canvas.addEventListener('webglcontextrestored', relaunch); document.addEventListener('visibilitychange', () => { if (!document.hidden && lost) relaunch(); });
window.setTimeout(() => guard.steady(), 60000);

(async () => {
  resize(); applySettings(); await initStore;
  toTitle(); start(); ui.ready(); boot.remove(); if (!document.hidden) guard.awake();
  requestAnimationFrame(()=>void gfx.stream());
  if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {});
  (window as any).__mira = { sim, gfx, ui, store, snd, get plainTex() { return usingPlain(); }, get blurry() { return blurryLeft(); }, sharpDone, get lite() { return guard.lite; }, get mode() { return mode; }, get cs() { return cs?.id ?? ''; }, get held() { return held; }, get frame() { return frameNo; }, skipCs() { while (cs || csQueue.length) { if (cs) { cs.i = cs.beats.length - 1; cs.t = 1e9; tickCs(0); } else startCs(csQueue.shift()!); } }, run(n: number, i: Partial<Input> = {}) { for (let k = 0; k < n; k++) { sim.tick(STEP, { ...NOINPUT, jumpHeld: true, ...(k ? { mx: i.mx ?? 0, mz: i.mz ?? 0 } : i) }); for (const e of sim.events) handle(e); sim.events.length = 0; } }, save };
})();
