// Замер плавности (ТЗ 3.0, T1): включается в «Родителям», считает кадры только во время игры,
// хранит до 30 минут на устройстве и ничего никуда не отправляет.
export interface PerfMinute { fps: number; low: number; slow: number; lvl: number; calls: number; tris: number }
export interface PerfLog { ver: string; started: string; device: string; gpu: string; screen: string; mode: string; minutes: PerfMinute[] }
export interface PerfSample { level: number; calls: number; tris: number; mode: string }

const KEY = 'mira.perf', MAX_MIN = 30;
export function summarize(ms: PerfMinute[]) {
  if (!ms.length) return { fps: 0, low: 0, lvl: 0, calls: 0, tris: 0 };
  const avg = (f: (m: PerfMinute) => number) => ms.reduce((a, m) => a + f(m), 0) / ms.length;
  return { fps: Math.round(avg((m) => m.fps)), low: Math.min(...ms.map((m) => m.low)), lvl: Math.max(...ms.map((m) => m.lvl)), calls: Math.max(...ms.map((m) => m.calls)), tris: Math.max(...ms.map((m) => m.tris)) };
}
/** Текст для вставки в чат: одна строка на минуту. */
export function reportText(l: PerfLog): string {
  const s = summarize(l.minutes), head = [`Мира и кот ${l.ver}, замер плавности`, `Начат: ${l.started}`, `Устройство: ${l.device}`, `Графика: ${l.gpu}`, `Экран: ${l.screen}`, `Качество: ${l.mode}`];
  if (!l.minutes.length) return [...head, 'Пока нет ни одной полной минуты игры.'].join('\n');
  head.push(`Итог за ${l.minutes.length} мин: в среднем ${s.fps} к/с, худшая минута ${s.low} к/с, уровень качества до ${s.lvl} (0 лучший), вызовов до ${s.calls}, треугольников до ${Math.round(s.tris / 1000)} тыс.`, 'мин  к/с  худш  медл%  ур  вызовы  тыс.треуг');
  return [...head, ...l.minutes.map((m, i) => `${String(i + 1).padStart(3)}  ${String(m.fps).padStart(3)}  ${String(m.low).padStart(4)}  ${String(m.slow).padStart(5)}  ${String(m.lvl).padStart(2)}  ${String(m.calls).padStart(6)}  ${String(Math.round(m.tris / 1000)).padStart(6)}`)].join('\n');
}

export class PerfMeter {
  on = false; log: PerfLog; el: HTMLElement | null = null;
  private last = 0; private t = 0; private n = 0; private worst = 0; private slowN = 0; private lvl = 0; private calls = 0; private tris = 0; private secT = 0; private secN = 0; private sec1 = 999;
  constructor(private ver: string, private host: HTMLElement, private gpu: () => string) { this.log = this.load() ?? this.fresh(); }
  private fresh(): PerfLog {
    const n = navigator, alone = (n as any).standalone || (typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches);
    return { ver: this.ver, started: new Date().toLocaleString('ru-RU'), device: `${n.userAgent}${alone ? ' · с экрана «Домой»' : ' · в браузере'}`, gpu: this.gpu(), screen: `${screen.width}×${screen.height} @${window.devicePixelRatio || 1}`, mode: 'auto', minutes: [] };
  }
  private load(): PerfLog | null { try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); return l && Array.isArray(l.minutes) ? l : null; } catch { return null; } }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.log)); } catch { /* хранилище недоступно: замер живёт до закрытия */ } }
  set(on: boolean) {
    if (on === this.on) return; this.on = on;
    if (on) { this.log = this.fresh(); this.save(); this.last = 0; this.t = this.n = this.worst = this.slowN = 0; this.el = document.createElement('div'); this.el.className = 'perf'; this.el.textContent = 'замер…'; this.host.append(this.el); }
    else { this.el?.remove(); this.el = null; }
  }
  reset() { this.log = this.fresh(); this.save(); this.t = this.n = this.worst = this.slowN = 0; }
  /** Каждый кадр экрана. Вне игры (меню, пауза, сценка) отсчёт стоит. */
  tick(now: number, playing: boolean, s: PerfSample) {
    if (!this.on) return; const dt = now - this.last; this.last = now;
    if (!playing || dt <= 0 || dt > 1000) return;
    this.t += dt; this.n++; if (dt > this.worst) this.worst = dt; if (dt > 40) this.slowN++; this.lvl = Math.max(this.lvl, s.level); this.calls = Math.max(this.calls, s.calls); this.tris = Math.max(this.tris, s.tris);
    this.secT += dt; this.secN++;
    if (this.secT >= 1000) {
      const f = Math.round((this.secN * 1000) / this.secT); this.sec1 = Math.min(this.sec1, f); this.secT = this.secN = 0;
      if (this.el) this.el.textContent = `${f} к/с · ур. ${s.level} · ${s.calls} выз. · ${Math.round(s.tris / 1000)} тыс. · ${this.log.minutes.length} мин`;
    }
    if (this.t >= 60000) {
      const m: PerfMinute = { fps: Math.round((this.n * 1000) / this.t), low: this.sec1 === 999 ? Math.round(1000 / this.worst) : this.sec1, slow: Math.round((this.slowN * 1000) / this.n) / 10, lvl: this.lvl, calls: this.calls, tris: this.tris };
      this.log.mode = s.mode; this.log.minutes.push(m); if (this.log.minutes.length > MAX_MIN) this.log.minutes.shift(); this.save();
      this.t = this.n = this.worst = this.slowN = this.lvl = this.calls = this.tris = 0; this.sec1 = 999;
    }
  }
  text() { return reportText(this.log); }
  brief() { const s = summarize(this.log.minutes); return this.log.minutes.length ? `Записано ${this.log.minutes.length} мин: в среднем ${s.fps} к/с, худшая минута ${s.low} к/с.` : 'Поиграйте хотя бы минуту: счёт идёт только во время игры.'; }
}
