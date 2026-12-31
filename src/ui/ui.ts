// Весь интерфейс игры: заставка, ячейки, кнопки, карта, наряды, альбом, настройки, «Родителям».
import './style.css';
import { fastTap } from './tap';
import {bend} from '../world/dress';
import { choices, choice, swatches, type Feature } from '../core/look';
import type { Sound } from '../core/audio';
import type { Controls } from '../core/input';
import { saveSettings, type Settings } from '../core/settings';
import type { Gfx } from '../gfx/render';
import { OUTFITS, QBY, QUESTS, type Outfit } from '../quests/quests';
import { SLOTS, type SlotInfo } from '../save/store';
import type { Sim } from '../sim/sim';
import type { Ent, V3 } from '../world/defs';
import { CELL, N } from '../world/defs';

type Kid = Node | string | null | undefined | false;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...kids: Kid[]): HTMLElementTagNameMap[K] { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids) if (k) e.append(k); return e; }
const svg = (s: string) => { const d = document.createElement('span'); d.style.display = 'contents'; d.innerHTML = s; return d; };
const S = (b: string, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="#1c2440" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const IC = {
  jump: S('<path d="M12 20V5M5 11l7-7 7 7"/>'), pause: S('<path d="M8 5v14M16 5v14"/>'), x: S('<path d="M6 6l12 12M18 6L6 18"/>'), back: S('<path d="M14 5l-7 7 7 7"/>'),
  rotate: '<svg viewBox="0 0 64 64" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="20" y="8" width="24" height="48" rx="5"/><path d="M29 49h6"/></svg>',
  mira: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#ffe7a0"/><circle cx="12" cy="36" r="8" fill="#5a3a2a"/><circle cx="52" cy="36" r="8" fill="#5a3a2a"/><path d="M12 66c0-12 9-18 20-18s20 6 20 18z" fill="#f2c84b"/><circle cx="32" cy="32" r="18" fill="#f6c9a0"/><path d="M13 30c0-13 9-19 19-19s19 6 19 19c-6-1-10-5-12-10-5 6-15 10-26 10z" fill="#5a3a2a"/><circle cx="25" cy="35" r="2.6" fill="#1c2440"/><circle cx="39" cy="35" r="2.6" fill="#1c2440"/><circle cx="21" cy="41" r="3" fill="#f59a8a" opacity=".6"/><circle cx="43" cy="41" r="3" fill="#f59a8a" opacity=".6"/><path d="M27 42q5 4 10 0" stroke="#1c2440" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  cat: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="#d9ceff"/><path d="M12 30L14 8l14 10zM52 30L50 8 36 18z" fill="#1b1b24"/><path d="M16 22l1-8 6 5zM48 22l-1-8-6 5z" fill="#6a5a8a"/><ellipse cx="32" cy="38" rx="22" ry="19" fill="#1b1b24"/><ellipse cx="23" cy="36" rx="5" ry="6" fill="#ffd23a"/><ellipse cx="41" cy="36" rx="5" ry="6" fill="#ffd23a"/><ellipse cx="23" cy="36" rx="1.8" ry="5" fill="#1b1b24"/><ellipse cx="41" cy="36" rx="1.8" ry="5" fill="#1b1b24"/><path d="M30 44h4l-2 2.4z" fill="#f59ab0"/><path d="M8 42l10 1M8 48l10-2M56 42l-10 1M56 48l-10-2" stroke="#8a86a8" stroke-width="1.4" stroke-linecap="round"/></svg>',
};
const ACT: Record<string, string> = { use: '✋', hold: '✊', paw: '🐾', take: '🤲', put: '📥', push: '💪', talk: '💬', photo: '📷', nap: '💤', sit: '🪑', tram: '🚋', find: '👻', drop: '⬇️', pet: '💜' };
const SHAPE: Record<string, string> = { cap: '🧢', bow: '🎀', tag: '🐟', tophat: '🎩', leaf: '🍃', sailor: '⚓', scarf: '🧣', bell: '🔔', cherry: '🍒', crown: '👑', star: '⭐', collar: '📿', bucket: '👒', chef: '🧑‍🍳', cone: '🧙', prop: '🚁', flower: '🌸', beret: '🎨', jacket: '🧥' };
export const DICON = ['', '🏠', '🧺', '🌳', '⚓', '🕰️'];
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const fmtTime = (s: number) => { const m = Math.floor(s / 60); return m < 60 ? `${m} мин` : `${Math.floor(m / 60)} ч ${m % 60} мин`; };

export interface Actions {
  play(slot: number, fresh: boolean): void; resume(): void; quit(): void; slots(): Promise<SlotInfo[]>; remove(slot: number): Promise<void>;
  exportSave(): void; importSave(file: File): Promise<string>; clearCache(): void; settingsChanged(): void; travel(d: number): void; skip(): void; pause(): void; storageInfo(): string; perfBrief(): string; perfText(): string; saveLook():void; view(who: 'mira' | 'cat' | null): void; version: string;
}
interface Bub { el: HTMLDivElement; at: string; until: number; p: V3 | null }

/** Письмо при первом запуске: текст папы дословно, по абзацам. */
export const LETTER = ['Мира, дочка, с Новым годом!', 'Ты хотела свою игру про кота, но я сделал игру про тебя и кота! Его зовут Мрак, он черный.', 'Тебе придется играть за вас обоих. Друг без друга вы не сможете. Все задания нужно проходить сообща.', 'Попробуй пройди эту игру и скажи как тебе!', 'Люблю. Папа.'];
export class UI {
  panel = ''; slot = 0; inGame = false;
  private hud: HTMLDivElement; private goal: HTMLButtonElement; private gi: HTMLDivElement; private gt: HTMLDivElement; private bAct: HTMLButtonElement; private bSwap: HTMLButtonElement; private bCall: HTMLButtonElement; private bJump: HTMLButtonElement;
  private world: HTMLDivElement; private toasts: HTMLDivElement; private cineEl: HTMLDivElement; private fadeEl: HTMLDivElement; private flashEl: HTMLDivElement; private host: HTMLDivElement; private titleEl: HTMLDivElement | null = null; private pin: HTMLDivElement; private pinA: HTMLElement; private pinI: HTMLSpanElement;
  private bubs: Bub[] = []; private goalKey = '?'; private bannerEl: HTMLElement | null = null; private goalT = 0; private actKind = '?'; private swapWho = ''; private callMode = ''; private hintEl: HTMLDivElement | null = null; private hintT = 0; private mapBase: HTMLCanvasElement | null = null; private pr = { x: 0, y: 0, on: false, behind: false }; private time = 0; private loadingEl: HTMLDivElement;

  constructor(private root: HTMLElement, private sim: Sim, private gfx: Gfx, private snd: Sound, private ctl: Controls, private st: Settings, private act: Actions, touch: HTMLElement) {
    fastTap();
    this.world = el('div', 'world'); this.pin = el('div', 'pin'); this.pinI = el('span'); this.pinA = el('i'); this.pin.append(this.pinA, this.pinI); this.pin.style.display = 'none'; this.world.append(this.pin);
    const hud = (this.hud = el('div', 'hud off'));
    this.gi = el('div', 'gi'); this.gt = el('div', 'gt'); this.goal = el('button', 'goal min', this.gi, this.gt); this.goal.setAttribute('aria-label', 'Карта и задания'); this.goal.onclick = () => { this.click(); this.openMap(false); };
    const rb = (cls: string, label: string, kid: Kid) => { const b = el('button', 'rb ' + cls, kid); b.setAttribute('aria-label', label); return b; };
    const bPause = rb('b-pause', 'Пауза', svg(IC.pause)); bPause.onclick = () => { this.click(); this.openPause(); };
    this.bJump = rb('b-jump', 'Прыжок', svg(IC.jump)); this.bAct = rb('b-act idle', 'Действие', ''); this.bSwap = rb('b-swap', 'Сменить героя', ''); this.bCall = rb('b-call', 'Жди или ко мне', 'Жди');
    const hold = (b: HTMLElement, k: 'jump' | 'act' | 'swap' | 'call') => {
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.snd.unlock(); this.ctl.press(k); if (k === 'jump') this.ctl.jumpHeld = true; b.classList.add('down'); try { b.setPointerCapture(e.pointerId); } catch { /* не страшно */ } });
      const up = () => { if (k === 'jump') this.ctl.jumpHeld = false; b.classList.remove('down'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    };
    hold(this.bJump, 'jump'); hold(this.bAct, 'act'); hold(this.bSwap, 'swap'); hold(this.bCall, 'call');
    hud.append(this.goal, bPause, this.bCall, this.bSwap, this.bAct, this.bJump);
    this.toasts = el('div', 'toasts'); this.cineEl = el('div', 'cine', el('div', 'skip', 'Дальше ›')); this.cineEl.addEventListener('pointerdown', () => this.act.skip());
    this.fadeEl = el('div', 'fade'); this.flashEl = el('div', 'flash'); this.host = el('div'); this.host.style.cssText = 'position:absolute;inset:0;pointer-events:none'; this.loadingEl = el('div', 'loading', 'Мира и кот');
    root.append(touch, this.world, hud, this.toasts, this.cineEl, this.fadeEl, this.flashEl, this.host, this.loadingEl, el('div', 'rotate', svg(IC.rotate), 'Поверни устройство набок'));
    this.applySettings();
  }
  ready() { this.loadingEl.classList.add('out'); setTimeout(() => this.loadingEl.remove(), 500); }
  applySettings() { const h = document.documentElement; h.style.setProperty('--bs', String(this.st.btn)); h.classList.toggle('big', this.st.bigText); h.classList.toggle('less', this.st.lessMotion); this.hud.classList.toggle('lefty', this.st.lefty); }
  private click(back = false) { this.snd.unlock(); this.snd.play(back ? 'back' : 'ui'); }
  showHud(on: boolean) { this.hud.classList.toggle('off', !on); this.world.style.visibility = on || this.cineEl.classList.contains('on') ? '' : 'hidden'; }
  cine(on: boolean) { this.cineEl.classList.toggle('on', on); this.showHud(!on && this.inGame && !this.panel); this.world.style.visibility = ''; this.pin.style.display = 'none'; }
  fade(on: boolean) { this.fadeEl.classList.toggle('on', on); }
  flash() { this.flashEl.classList.remove('on'); void this.flashEl.offsetWidth; this.flashEl.classList.add('on'); }

  // ---------- сообщения ----------
  toast(icon: string, text: string, sub = '', gold = false, img = '') {
    const ti = el('div', 'ti'); if (img) { const im = new Image(); im.src = img; im.alt = ''; ti.append(im); } else ti.textContent = icon;
    const t = el('div', 'toast' + (gold ? ' gold' : ''), ti, el('div', '', text, sub ? el('small', '', sub) : null)); this.toasts.append(t); while (this.toasts.children.length > 2) this.toasts.firstChild!.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 2800);
  }
  banner(title: string, sub: string) { this.bannerEl?.remove(); const b = (this.bannerEl = el('div', 'banner', el('b', '', title), el('span', '', sub))); this.root.insertBefore(b, this.host); setTimeout(() => { b.remove(); if (this.bannerEl === b) this.bannerEl = null; }, 2700); }
  bubble(at: string, text: string, dur = 2.6, big = false, p: V3 | null = null) {
    for (const b of this.bubs) if (b.at === at) b.until = 0;
    const e = el('div', 'bub' + (big ? ' big' : ''), text); this.world.append(e); this.bubs.push({ el: e, at, until: this.time + dur, p });
  }
  clearBubbles() { for (const b of this.bubs) b.el.remove(); this.bubs.length = 0; }
  hint(stage: number) {
    this.hintEl?.remove(); this.hintEl = null; this.goal.classList.toggle('pulse', stage >= 1); if (!stage) return; this.goalT = 6; this.goalKey = '?';
    const s = this.sim.tracked ? this.sim.step(this.sim.tracked) : null; if (stage < 2 || !s || !this.st.hints) return;
    const who = s.hint ?? s.who ?? 'any'; const face = (w: string) => { const f = el('div', 'face'); f.innerHTML = w === 'cat' ? IC.cat : IC.mira; return f; };
    this.hintEl = el('div', 'hintcard', who === 'cat' ? face('cat') : face('mira'), who === 'both' || who === 'any' ? face('cat') : null, el('span', 'hi', s.i), stage >= 3 ? el('span', '', s.g) : null); this.root.insertBefore(this.hintEl, this.host); this.hintT = 7; this.snd.play('hint');
  }

  /** Каждый кадр: цель, кнопка действия, портрет, подписи над миром. */
  update(dt: number, playing: boolean) {
    this.time += dt; const sim = this.sim, g = this.gfx, W = window.innerWidth, H = window.innerHeight;
    if (this.hintEl && (this.hintT -= dt) <= 0) { this.hintEl.remove(); this.hintEl = null; }
    for (let i = this.bubs.length - 1; i >= 0; i--) {
      const b = this.bubs[i]; if (this.time > b.until) { b.el.remove(); this.bubs.splice(i, 1); continue; }
      const p = b.p ?? g.posOf(b.at); if (!p) { b.el.style.transform = 'translate(-9999px,0)'; continue; } const r = g.project(p, this.pr);
      if (r.behind) { b.el.style.transform = 'translate(-9999px,0)'; continue; } const w = b.el.offsetWidth, x = Math.max(8, Math.min(W - w - 8, r.x - w / 2)), y = Math.max(8, Math.min(H - 60, r.y - b.el.offsetHeight - 12)); b.el.style.transform = `translate(${x | 0}px, ${y | 0}px)`;
    }
    if (!playing) { this.pin.style.display = 'none'; return; }
    // цель
    const st = sim.tracked ? sim.step(sim.tracked) : null, key = st ? sim.tracked + ':' + sim.qs[sim.tracked] : '';
    if (key !== this.goalKey) { this.goalKey = key; this.gi.textContent = st ? st.i : '🗺️'; this.gt.textContent = st ? st.g : 'Карта'; this.goalT = st ? 5 : 0; this.goal.classList.toggle('min', !st); }
    if (this.goalT > 0 && (this.goalT -= dt) <= 0) this.goal.classList.add('min');
    // действие
    const k = sim.focusKind + (sim.active === 'cat' ? '|c' : ''); if (k !== this.actKind) { this.actKind = k; this.bAct.textContent = ACT[sim.focusKind] ?? (sim.cur.state !== 'move' && sim.cur.state !== 'climb' && sim.cur.state !== 'mantle' ? '↩️' : sim.active === 'cat' ? '🐾' : '✋'); this.bAct.classList.toggle('idle', !sim.focusKind); this.bAct.classList.toggle('cat', sim.active === 'cat'); }
    if (sim.active !== this.swapWho) { this.swapWho = sim.active; this.bSwap.innerHTML = sim.active === 'mira' ? IC.cat : IC.mira; this.bSwap.style.borderColor = sim.active === 'mira' ? '#8a6cf0' : '#ffc93c'; }
    const cm = sim.other.mode; if (cm !== this.callMode) { this.callMode = cm; this.bCall.textContent = cm === 'follow' ? 'Жди' : 'Ко мне'; }
    // метка цели: у края экрана стрелка, на экране — значок над предметом
    const tg = sim.target(); if (!tg || !st) { this.pin.style.display = 'none'; return; }
    const pos = sim.items[tg.id] && sim.items[tg.id].s ? sim.itemPos(tg.id) : tg.p, h = sim.cur, dist = Math.hypot(pos[0] - h.x, pos[2] - h.z); if (dist < 5 && Math.abs(pos[1] - h.y) < 3) { this.pin.style.display = 'none'; return; }
    const r = g.project([pos[0], pos[1] + 1.6, pos[2]], this.pr); this.pin.style.display = ''; if (this.pinI.textContent !== st.i) this.pinI.textContent = st.i;
    const mx = 70, top = 80, bot = 110; let x = r.x, y = r.y - 30; const on = r.on && x > mx && x < W - mx && y > top && y < H - bot; this.pin.classList.toggle('on', on);
    if (!on) { let dx = r.x - W / 2, dy = r.y - H / 2; if (r.behind) { dx = -dx; dy = Math.abs(dy) + H; } const sx = (W / 2 - mx) / Math.max(1, Math.abs(dx)), sy = (dy < 0 ? H / 2 - top : H / 2 - bot) / Math.max(1, Math.abs(dy)), s = Math.min(sx, sy); x = W / 2 + dx * s; y = H / 2 + dy * s; this.pinA.style.transform = `rotate(${Math.atan2(dy, dx)}rad) translateX(26px)`; }
    const hb = 210 * this.st.btn * (W >= 1000 && H >= 700 ? 1.2 : 1); if (y > H - hb - 20 && (this.st.lefty ? x < hb : x > W - hb)) y = H - hb - 20; if (y < 150 && x < 90) y = 150;
    this.pin.style.transform = `translate(${x | 0}px, ${y | 0}px)`;
  }

  // ---------- окна ----------
  private mount(name: string, node: HTMLElement, clear = false) { if(name!=='outfits')this.act.view(null); this.host.replaceChildren(el('div', 'veil' + (clear ? ' clear' : ''), node)); (this.host.firstChild as HTMLElement).style.pointerEvents = 'auto'; this.panel = name; this.showHud(false); this.titleEl?.style.setProperty('display', 'none'); this.ctl.release(); }
  close() { if (!this.panel) return; this.host.replaceChildren(); this.panel = ''; this.act.view(null); if (this.inGame) { this.showHud(true); this.act.resume(); } else this.titleEl?.style.removeProperty('display'); }
  private frame(title: string, body: Kid[], cls = '', back?: () => void) {
    const x = el('button', 'x', svg(back ? IC.back : IC.x)); x.setAttribute('aria-label', back ? 'Назад' : 'Закрыть'); x.onclick = () => { this.click(true); back ? back() : this.close(); };
    return el('div', 'panel ' + cls, el('div', 'ph', back ? x : null, el('h2', '', title), back ? null : x), el('div', 'pb scroll', ...body));
  }
  private btn(label: string, fn: () => void, cls = '') { const b = el('button', 'btn ' + cls, label); b.onclick = () => { this.click(); fn(); }; return b; }
  /** Вопрос внутри игры вместо системного окна. */
  ask(text: string, yes: string, fn: () => void, back: () => void, red = true) {
    this.mount('ask', el('div', 'panel narrow', el('div', 'pb', el('div', 'ask', text), el('div', 'grid2', this.btn('Нет', back, 'alt'), this.btn(yes, fn, red ? 'red' : '')))));
    (this.host.querySelector('.pb') as HTMLElement).style.paddingTop = '22px';
  }
  // Вход для взрослых: кнопку нужно удержать. Короткое нажатие показывает подсказку прямо на кнопке.
  private holdBtn(label: string, fn: () => void) {
    const HOLD = 1500, tip = 'Держите 2 секунды';
    const fill = el('span', 'fill'), text = el('span', '', label), b = el('button', 'btn alt small hold', fill, text); let t = 0, raf = 0, back = 0; text.style.position = 'relative'; b.dataset.hold = '1';
    const stop = (hint: boolean) => { if (!t) return; cancelAnimationFrame(raf); fill.style.width = '0'; t = 0; if (hint) { text.textContent = tip; b.classList.add('tip'); clearTimeout(back); back = window.setTimeout(() => { text.textContent = label; b.classList.remove('tip'); }, 2600); } };
    const tick = () => { const k = (performance.now() - t) / HOLD; fill.style.width = Math.min(100, k * 100) + '%'; if (k >= 1) { stop(false); clearTimeout(back); this.click(); fn(); } else raf = requestAnimationFrame(tick); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.snd.unlock(); try { b.setPointerCapture(e.pointerId); } catch { /* не страшно */ } t = performance.now(); text.textContent = tip; raf = requestAnimationFrame(tick); });
    b.addEventListener('pointerup', () => stop(true)); b.addEventListener('pointercancel', () => stop(true)); b.setAttribute('aria-label', label + '. ' + tip); return b;
  }

  showTitle() {
    this.inGame = false; this.host.replaceChildren(); this.panel = ''; this.showHud(false); this.titleEl?.remove(); this.clearBubbles(); this.hintEl?.remove(); this.goal.classList.remove('pulse');
    const logo = el('div', 'logo'); logo.innerHTML = '<b>Мира <i>и</i> кот</b><span>Город, крыши и последний огонёк</span>';
    const go = this.btn('Играть', () => this.openSlots(), 'go'); const t = (this.titleEl = el('div', 'title', logo, el('div', 'ver', 'версия ' + this.act.version), el('div', 'row', go, this.btn('Настройки', () => this.openSettings(), 'alt'), this.holdBtn('Родителям', () => this.openParents()))));
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), alone = (navigator as any).standalone || matchMedia('(display-mode: standalone)').matches;
    if (ios && !alone && !this.st.installSeen) { const ok = el('button', '', 'Понятно'); const c = el('div', 'install', el('b', '', 'Поставь игру на экран'), 'Нажми «Поделиться», затем «На экран „Домой“». Так игра откроется во весь экран и сохранения не пропадут.', el('div', '', ok)); ok.onclick = () => { this.st.installSeen = true; saveSettings(this.st); c.remove(); }; t.append(c); }
    // Письмо от папы: один раз на устройстве, при самом первом запуске. Автоматические проверки открывают его адресом ?letter.
    if (!this.st.letterSeen && (!navigator.webdriver || location.search.includes('letter'))) {
      const start = this.btn('Начать играть', async () => { this.st.letterSeen = true; saveSettings(this.st); card.remove(); const list = await this.act.slots(); if (list.length && list.every((s) => s.empty)) this.act.play(list[0].slot, true); }, 'go');
      const card = el('div', 'letter', el('div', 'sheet', el('div', 'txt scroll', ...LETTER.map((p, i) => el('p', i === 0 ? 'hi' : i === LETTER.length - 1 ? 'sign' : '', p))), start)); t.append(card);
    }
    this.root.insertBefore(t, this.host);
  }
  hideTitle() { this.titleEl?.remove(); this.titleEl = null; }
  async openSlots() {
    const list = await this.act.slots(); const cards = list.map((s) => {
      const c = el('div', 'slot', el('div', 'num', String(s.slot)));
      if (s.empty) c.append(el('div', 'pct', '—'), el('div', 'where', 'Пустая ячейка'), this.btn('Новая игра', () => this.act.play(s.slot, true), 'wide'));
      else { const bar = el('div', 'bar', el('i')); (bar.firstChild as HTMLElement).style.width = s.pct + '%'; const del = el('button', 'del', 'Удалить'); del.onclick = () => { this.click(); this.ask(`Удалить ячейку ${s.slot}? Вернуть её не получится.`, 'Удалить', async () => { await this.act.remove(s.slot); this.openSlots(); }, () => this.openSlots()); };
        c.append(el('div', 'pct', s.pct + '%'), bar, el('div', 'where', `${DICON[s.d] ?? ''} ${this.sim.ds[s.d - 1]?.def.name ?? ''} · ${fmtTime(s.time)}`), this.btn('Продолжить', () => this.act.play(s.slot, false), 'wide'), del); }
      return c;
    });
    this.mount('slots', this.frame('Выбери ячейку', [el('div', 'slots', ...cards)], 'mid'));
  }
  openPause() {
    if (!this.inGame) return; this.act.pause(); const sim = this.sim;
    const stats = el('div', 'stats', el('div', 'stat', `${sim.percent()}%`), el('div', 'stat', `✨ ${sim.counts.spark ?? 0}/${sim.sparkTotal}`), el('div', 'stat', `📷 ${sim.counts.photo ?? 0}/${sim.photoTotal}`), el('div', 'stat', `🏠 ${sim.roofs.size}/${sim.roofTotal}`), el('div', 'stat', `🪶 ${sim.feathers}`));
    const back = () => this.openPause();
    const pf = this.frame('Пауза', [el('div', 'grid2', this.btn('Продолжить', () => this.close(), 'wide'), this.btn('Карта и задания', () => this.openMap(true), 'alt wide'), this.btn('Наряды', () => this.openOutfits(), 'alt wide'), this.btn('Альбом', () => this.openAlbum(), 'alt wide'), this.btn('Настройки', () => this.openSettings(back), 'alt wide'), this.btn('В главное меню', () => this.act.quit(), 'alt wide')),
      el('div', 'row', this.holdBtn('Родителям', () => this.openParents(back)), el('span', 'note', 'Игра сохраняется сама'))], 'mid'); pf.querySelector('.ph')!.insertBefore(stats, pf.querySelector('.x')); this.mount('pause', pf);
    (this.host.querySelector('.row') as HTMLElement).style.marginTop = '14px';
  }

  // ---------- карта ----------
  private drawBase() {
    const K = 2, c = document.createElement('canvas'); c.width = 600 * K; c.height = 400 * K; const x = c.getContext('2d')!; x.fillStyle = '#7ec4e6'; x.fillRect(0, 0, c.width, c.height);
    for (const d of this.sim.ds) {
      const p = d.def.pal, ox = d.def.ox * K, oz = d.def.oz * K, cs = CELL * K;
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const ch = d.cells[r][q]; if (ch === ' ') continue; x.fillStyle = ch === '~' ? '#6ab8e0' : ch === '=' ? '#cfbda7' : ch === ',' ? hex(p.grass) : ch === ':' ? hex(p.plaza) : ch === '_' ? '#e6d3a0' : ch === '#' ? '#b8946a' : hex(p.ground); x.fillRect(ox + q * cs, oz + r * cs, cs + 0.5, cs + 0.5); }
      x.strokeStyle='#958d89';x.lineWidth=3.1*K;
      for(let r=0;r<N;r++)for(let q=0;q<N;q++){
        if(d.cells[r][q]!=='=')continue;
        const row=d.cells[r-1]?.[q]==='=' && d.cells[r+1]?.[q]!=='=';
        const col=d.cells[r][q-1]==='=' && d.cells[r][q+1]!=='=';
        if(row===col)continue;
        const u=row?d.def.ox+q*CELL:d.def.oz+r*CELL,edge=row?d.def.oz+r*CELL:d.def.ox+q*CELL;
        x.beginPath();
        for(let t=u;t<=u+CELL;t+=2){
          const v=edge+bend(t,edge);x.lineTo((row?t:v)*K,(row?v:t)*K);
        }
        x.stroke();
      }
      for (const b of d.blds) {
        x.save();
        if(b.angle){const u=(b.x0+b.x1)*K/2,v=(b.z0+b.z1)*K/2;x.translate(u,v);x.rotate(-b.angle);x.translate(-u,-v);}
        const i = (b.def.inset ?? 1) * K; const bx = b.x0 * K + i * 0.4, bz = b.z0 * K + i * 0.4, bw = (b.x1 - b.x0) * K - i * 0.8, bh = (b.z1 - b.z0) * K - i * 0.8; x.fillStyle = 'rgba(28,36,64,.22)'; x.fillRect(bx + 3, bz + 3, bw, bh); x.fillStyle = hex(b.def.roofCol ?? p.roof[b.seed % p.roof.length]); x.fillRect(bx, bz, bw, bh); x.strokeStyle = 'rgba(28,36,64,.28)'; x.lineWidth = 2; x.strokeRect(bx, bz, bw, bh);x.restore(); }
    }
    return c;
  }
  private drawMap(cv: HTMLCanvasElement) {
    const sim = this.sim; this.mapBase ??= this.drawBase(); const K = 2, x = cv.getContext('2d')!; cv.width = 600 * K; cv.height = 400 * K; x.drawImage(this.mapBase, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle';
    // пустой угол карты: роза ветров и подписи героев
    x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(100 * K, 300 * K, 46 * K, 0, 7); x.fill(); x.font = `900 ${15 * K}px Nunito, sans-serif`; x.fillStyle = '#1c2440'; x.fillText('С', 100 * K, 262 * K); x.fillText('Ю', 100 * K, 338 * K); x.fillText('З', 62 * K, 300 * K); x.fillText('В', 138 * K, 300 * K); x.beginPath(); x.moveTo(100 * K, 276 * K); x.lineTo(108 * K, 300 * K); x.lineTo(100 * K, 324 * K); x.lineTo(92 * K, 300 * K); x.closePath(); x.fill();
    const mark = (p: V3 | number[], r: number, col: string, txt = '', ring = '#fff') => { x.beginPath(); x.arc(p[0] * K, p[2] * K, r * K, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 2.2 * K; x.strokeStyle = ring; x.stroke(); if (txt) { x.font = `${r * 1.25 * K}px Nunito, sans-serif`; x.fillStyle = '#1c2440'; x.fillText(txt, p[0] * K, p[2] * K + r * 0.1 * K); } };
    for (const d of sim.ds) {
      const o = d.def, open = sim.canTravel(o.id);
      if (!open) { x.fillStyle = 'rgba(28,36,64,.62)'; x.fillRect(o.ox * K, o.oz * K, 200 * K, 200 * K); x.font = `${34 * K}px Nunito, sans-serif`; x.fillText('🔒', (o.ox + 100) * K, (o.oz + 92) * K); }
      x.font = `900 ${13 * K}px Nunito, sans-serif`; const w = x.measureText(o.name).width + 16 * K; x.fillStyle = open ? 'rgba(255,246,228,.92)' : 'rgba(255,246,228,.6)'; x.beginPath(); (x as any).roundRect?.((o.ox + 100) * K - w / 2, (o.oz + 6) * K, w, 20 * K, 10 * K); x.fill(); x.fillStyle = '#1c2440'; x.fillText(o.name, (o.ox + 100) * K, (o.oz + 16.5) * K);
    }
    for (const e of sim.ents.values()) if (e.t === 'tram' && sim.canTravel(e.d) && sim.flags.tram) mark(e.p, 9, '#fff', '🚋', '#1c2440');
    for (const q of QUESTS) { if (q.main || sim.qs[q.id] !== -2 || !q.giver || !sim.is(q.req)) continue; const e = sim.ents.get(q.giver); if (e && sim.shown(e) && sim.canTravel(e.d)) mark(e.p, 8, '#fff', '❗', '#ff6b5c'); }
    for (const q of QUESTS) { if (sim.qs[q.id] < 0 || q.id === sim.tracked) continue; const e = sim.target(q.id); if (e) mark(this.entPos(e), 9, '#fff', q.icon, '#8a6cf0'); }
    const t = sim.target(); if (t) { const p = this.entPos(t); x.beginPath(); x.arc(p[0] * K, p[2] * K, 17 * K, 0, 7); x.fillStyle = 'rgba(255,201,60,.4)'; x.fill(); mark(p, 11, '#ffc93c', sim.step(sim.tracked)?.i ?? '⭐'); }
    const hero = (h: { x: number; z: number; yaw: number }, col: string, big: boolean) => { x.save(); x.translate(h.x * K, h.z * K); x.rotate(-h.yaw); const r = (big ? 8 : 6) * K; x.beginPath(); x.moveTo(0, r * 1.7); x.lineTo(r * 0.8, r * 0.3); x.lineTo(-r * 0.8, r * 0.3); x.closePath(); x.fillStyle = col; x.fill(); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.lineWidth = 2.6 * K; x.strokeStyle = '#fff'; x.stroke(); x.restore(); };
    hero(sim.other, sim.active === 'mira' ? '#3a2f66' : '#f0b020', false); hero(sim.cur, sim.active === 'mira' ? '#f0b020' : '#3a2f66', true);
  }
  private entPos(e: Ent): V3 { return this.sim.items[e.id] && this.sim.items[e.id].s ? this.sim.itemPos(e.id) : e.p; }
  openMap(fromPause: boolean) {
    if (!this.inGame) return; this.act.pause(); const sim = this.sim, cv = el('canvas'), list = el('div', 'qlist scroll'); cv.setAttribute('aria-label', 'Карта города');
    const fill = () => {
      list.replaceChildren(); this.drawMap(cv);
      const act = QUESTS.filter((q) => sim.qs[q.id] >= 0).sort((a, b) => +b.main - +a.main), done = QUESTS.filter((q) => sim.qs[q.id] === -1);
      for (const q of act) { const s = sim.step(q.id)!; const b = el('button', 'q' + (q.id === sim.tracked ? ' on' : ''), el('div', 'qi', s.i), el('div', '', el('b', '', q.name), el('span', '', s.g + (s.type === 'count' ? ` · ${sim.counts[s.v] ?? 0}/${s.n}` : '')))); b.onclick = () => { this.click(); sim.tracked = q.id; sim.hintT = 0; fill(); }; list.append(b); }
      if (!act.length) list.append(el('div', 'note', 'Все задания выполнены. Гуляй по городу и ищи искорки.'));
      if (done.length) { list.append(el('div', 'note', `Готово: ${done.length} из ${QUESTS.length}`)); for (const q of done.slice(-30).reverse()) list.append(el('div', 'q done', el('div', 'qi', q.icon), el('div', '', el('b', '', q.name)))); }
    };
    fill(); const stats = el('div', 'stats', el('div', 'stat', `✨ ${sim.counts.spark ?? 0}/${sim.sparkTotal}`), el('div', 'stat', `📷 ${sim.counts.photo ?? 0}/${sim.photoTotal}`), el('div', 'stat', `🏠 ${sim.roofs.size}/${sim.roofTotal}`));
    this.mount('map', this.frame('Карта и задания', [el('div', 'mapwrap', cv, el('div', '', stats, list))], '', fromPause ? () => this.openPause() : undefined));
  }

  // ---------- наряды и альбом ----------
  openOutfits(who: 'mira' | 'cat' = this.sim.active) {
    const sim = this.sim; this.act.view(who); const tab = (w: 'mira' | 'cat', name: string) => { const f = el('span', 'face'); f.innerHTML = w === 'cat' ? IC.cat : IC.mira; const b = el('button', 'tab' + (w === who ? ' on' : ''), f, name); b.onclick = () => { this.click(); this.openOutfits(w); }; return b; };
    const src = (o: Outfit) => (o.src[0] === 's' ? `✨ ${o.src.slice(1)}` : o.src[0] === 'h' ? '🎁 Сундук на высотке' : `${QBY[o.src]?.icon ?? '⭐'} ${QBY[o.src]?.name ?? ''}`);
    const cards = OUTFITS.filter((o) => o.who === who).map((o) => {
      const has = sim.outfits.has(o.id), key = `${o.who}.${o.slot}`, on = sim.wear[key] === o.id; const ci = el('div', 'ci', has ? SHAPE[o.shape] ?? '🎀' : '❓'); ci.style.background = hex(o.col) + '55';
      const c = el('button', 'card' + (on ? ' on' : '') + (has ? '' : ' lock'), ci, has ? o.name : src(o)); c.dataset.slot=o.slot; if (has) c.onclick = () => { this.click(); if (sim.wear[key]===o.id) delete sim.wear[key]; else sim.wear[key] = o.id; sim.dirty = true; this.gfx.ents.applyWear(); this.act.saveLook(); this.snd.play('outfit'); this.openOutfits(who); }; return c;
    });
    const n = OUTFITS.filter((o) => o.who === who && sim.outfits.has(o.id)).length, all = OUTFITS.filter((o) => o.who === who).length;
    const features=el('div','features');
    const previous=this.host.querySelector('.side .tab.on')?.textContent;
    const keep=previous===(who==='mira'?'Мира':'Мрак')?this.host.querySelector('.pb')?.scrollTop??0:0;
    const panel=this.frame('Наряды',[el('div','tabs',tab('mira','Мира'),tab('cat','Мрак')),who==='mira'?features:null,
      el('h3','reward-title',`За задания · ${n} из ${all}`),el('div','cards',...cards)],'side',()=>this.openPause());
    this.mount('outfits',panel,true);
    const pane=panel.querySelector('.pb') as HTMLElement;
    const redraw=()=>{
      const scroll=pane.scrollTop;
      features.replaceChildren();
      for(const f of Object.keys(choices) as Feature[]){
        const list=choices[f], v=choice(sim.wear,f), label=list[0];
        const set=(i:number)=>{
          this.click();sim.wear['look.'+f]=String((i+list.length-1)%(list.length-1));
          if(f==='shirt'||f==='fabric')delete sim.wear['mira.jacket'];
          sim.dirty=true;this.gfx.ents.applyWear();this.act.saveLook();
          if(f==='shirt'||f==='fabric')panel.querySelectorAll('.card.on').forEach((card,i)=>{if(!sim.wear['mira.jacket']&&card.getAttribute('data-slot')==='jacket')card.classList.remove('on');});
          redraw();
        };
        if(f==='hair'||f==='fabric'||f==='leather'){
          const row=el('div','paint-row');
          swatches[f].forEach((ink,i)=>{
            const b=el('button','pigment');b.style.setProperty('--ink',hex(ink));
            b.setAttribute('aria-label',label+': '+list[i+1]);b.setAttribute('aria-pressed',String(i===v));
            b.onclick=()=>set(i);row.append(b);
          });
          features.append(el('section','paint',el('div','paint-title',label,el('span','',list[v+1])),row));
        }else{
          const turn=(d:number)=>{const b=el('button','look-arrow',svg(IC.back));b.setAttribute('aria-label',label+(d>0?': дальше':': назад'));b.onclick=()=>set(v+d);return b;};
          features.append(el('div','look-line',turn(-1),el('div','look-name',el('span','',label),el('strong','',list[v+1])),turn(1)));
        }
      }
      pane.scrollTop=scroll;
    };
    if(who==='mira')redraw();
    pane.scrollTop=keep;
    const drag=el('div','turn-model',el('span','','Проведи, чтобы повернуть'));
    panel.parentElement!.append(drag);let last=0;
    drag.onpointerdown=e=>{drag.setPointerCapture(e.pointerId);last=e.clientX;};
    drag.onpointermove=e=>{if(!drag.hasPointerCapture(e.pointerId))return; this.gfx.studio.turn(e.clientX-last);last=e.clientX;};
  }
  photoKey(id: string) { return `mira.photo.${this.slot}.${id}`; }
  openAlbum() {
    const sim = this.sim, shots = [...sim.ents.values()].filter((e) => e.t === 'photo' && !e.o.grp).map((e) => {
      const has = sim.got.has(e.id), im = el('div', 'im'); if (has) { let src = ''; try { src = localStorage.getItem(this.photoKey(e.id)) || ''; } catch { /* нет хранилища */ } if (src) { const i = new Image(); i.src = src; i.alt = e.o.name; im.append(i); } else im.textContent = DICON[e.d]; } else im.textContent = '❓';
      return el('div', 'shot' + (has ? '' : ' lock'), im, has ? e.o.name : DICON[e.d] + ' ' + this.sim.ds[e.d - 1].def.name);
    });
    this.mount('album', this.frame(`Альбом · ${sim.counts.photo ?? 0} из ${sim.photoTotal}`, [el('div', 'album', ...shots)], '', () => this.openPause()));
  }

  // ---------- настройки ----------
  openSettings(back?: () => void) {
    const st = this.st, ch = () => { saveSettings(st); this.applySettings(); this.act.settingsChanged(); }; const rows: Kid[] = [];
    const range = (label: string, k: 'music' | 'sfx' | 'cam', min: number, max: number) => { const r = el('input'); r.type = 'range'; r.min = String(min); r.max = String(max); r.step = '0.05'; r.value = String(st[k]); r.setAttribute('aria-label', label); r.oninput = () => { st[k] = +r.value; ch(); if (k === 'sfx') this.snd.play('ui'); }; rows.push(el('label', '', label), r); };
    const seg = <T extends string | number>(label: string, cur: T, opts: [T, string][], set: (v: T) => void) => { const s = el('div', 'seg'); for (const [v, n] of opts) { const b = el('button', v === cur ? 'on' : '', n); b.onclick = () => { this.click(); set(v); ch(); this.openSettings(back); }; s.append(b); } rows.push(el('label', '', label), s); };
    const sw = (label: string, k: 'invertY' | 'lefty' | 'lessMotion' | 'bigText' | 'hints') => { const b = el('button', 'sw' + (st[k] ? ' on' : '')); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(st[k])); b.setAttribute('aria-label', label); b.onclick = () => { this.click(); st[k] = !st[k]; b.classList.toggle('on', st[k]); b.setAttribute('aria-checked', String(st[k])); ch(); }; rows.push(el('label', '', label), b); };
    range('Музыка', 'music', 0, 1); range('Звуки', 'sfx', 0, 1); seg('Картинка', st.quality, [['auto', 'Авто'], ['high', 'Красиво'], ['low', 'Плавно']], (v) => (st.quality = v));
    range('Скорость камеры', 'cam', 0.5, 1.8); sw('Камера наоборот', 'invertY'); seg('Кнопки', st.btn, [[1, 'Обычные'], [1.2, 'Крупные']], (v) => (st.btn = v)); sw('Для левши', 'lefty'); sw('Меньше движения', 'lessMotion'); sw('Крупный текст', 'bigText'); sw('Подсказки', 'hints');
    const keep = this.host.querySelector('.pb')?.scrollTop ?? 0, was = this.panel === 'settings';
    this.mount('settings', this.frame('Настройки', [el('div', 'set', ...rows)], 'mid', back)); if (was) (this.host.querySelector('.pb') as HTMLElement).scrollTop = keep;
  }
  openParents(back?: () => void, msg = '') {
    const st = this.st, again = (m = '') => this.openParents(back, m); const rows: Kid[] = [];
    if (msg) rows.push(el('div', 'ask', msg));
    if (this.inGame) rows.push(el('div', 'stats', el('div', 'stat', `Время в игре: ${fmtTime(this.sim.time)}`), el('div', 'stat', `Пройдено: ${this.sim.percent()}%`), el('div', 'stat', `Ячейка ${this.slot}`)));
    const s = el('div', 'seg'); for (const [v, n] of [[0, 'Выкл'], [20, '20 мин'], [30, '30 мин'], [45, '45 мин']] as const) { const b = el('button', st.breakMin === v ? 'on' : '', n); b.onclick = () => { this.click(); st.breakMin = v; saveSettings(st); this.act.settingsChanged(); again(); }; s.append(b); }
    rows.push(el('div', 'set', el('label', '', 'Напомнить о перерыве'), s));
    const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.style.display = 'none'; file.onchange = async () => { const f = file.files?.[0]; if (!f) return; this.ask(`Заменить ячейку ${this.slot} сохранением из файла?`, 'Заменить', async () => again(await this.act.importSave(f)), () => again()); };
    const g = el('div', 'grid2'); if (this.inGame) g.append(this.btn('Сохранить в файл', () => { this.act.exportSave(); again('Файл сохранения готов. Перенесите его на другое устройство.'); }, 'alt wide'), this.btn('Загрузить из файла', () => file.click(), 'alt wide'));
    const ps = el('div', 'seg'); for (const [v, n] of [[false, 'Выкл'], [true, 'Вкл']] as const) { const b = el('button', st.perf === v ? 'on' : '', n); b.onclick = () => { this.click(); st.perf = v; saveSettings(st); this.act.settingsChanged(); again(); }; ps.append(b); }
    rows.push(el('div', 'set', el('label', '', 'Замер плавности'), ps));
    if (st.perf) { const out = el('textarea', 'perfout') as HTMLTextAreaElement; out.readOnly = true; out.value = this.act.perfText(); out.style.display = 'none';
      const copy = async () => { const t = this.act.perfText(); out.value = t; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { /* старый Safari: копируем через выделение */ }
        if (!ok) { out.style.display = 'block'; out.focus(); out.select(); out.setSelectionRange(0, t.length); try { ok = document.execCommand('copy'); } catch { ok = false; } }
        note.textContent = ok ? 'Замер скопирован. Вставьте его в чат.' : 'Выделите текст ниже и скопируйте его.'; if (ok) out.style.display = 'none'; };
      const note = el('div', 'note', this.act.perfBrief()); rows.push(el('div', 'grid2', this.btn('Скопировать замер', () => void copy(), 'alt wide')), note, out); }
    g.append(this.btn('Обновить игру', () => this.ask('Скачать игру заново? Сохранения останутся.', 'Обновить', () => this.act.clearCache(), () => again(), false), 'alt wide'));
    rows.push(g, file, el('div', 'note', this.inGame ? '' : 'Перенос сохранений доступен из паузы внутри игры. '), el('div', 'note', this.act.storageInfo()), el('div', 'note', `Версия ${this.act.version}. Игра работает без интернета, ничего не отправляет и не собирает.`));
    this.mount('parents', this.frame('Родителям', [el('div', 'col', ...rows)], 'mid', back));
  }
  openTram() {
    this.act.pause(); const sim = this.sim; const bs = sim.ds.map((d) => { const ok = sim.canTravel(d.def.id), here = sim.district === d.def.id; const b = el('button', (ok ? '' : 'lock') + (here ? ' here' : ''), el('span', '', ok ? DICON[d.def.id] : '🔒'), d.def.name); if (ok && !here) b.onclick = () => { this.click(); this.act.travel(d.def.id); }; return b; });
    this.mount('tram', this.frame('Куда едем?', [el('div', 'tram', ...bs)], 'mid'));
  }
}
export { SLOTS };
