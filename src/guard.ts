// Страж памяти. На телефоне система без предупреждения закрывает страницу, которой не хватило памяти,
// или отбирает у неё видеокарту. Игра замечает такой обрыв и в следующий раз стартует в облегчённом режиме:
// без сглаживания по образцам и с меньшим числом точек. Прогресс при этом уже сохранён.
const KEY = 'mira.guard';
export type Guard = { v: string; alive: boolean; strikes: number; gpu: boolean; retry: boolean; loss: number };
const blank = (v: string): Guard => ({ v, alive: false, strikes: 0, gpu: false, retry: false, loss: 0 });
function read(v: string, box: Storage | null): Guard { try { const g = JSON.parse(box?.getItem(KEY) || 'null'); if (g && g.v === v) return { ...blank(v), ...g }; } catch { /* нет доступа к хранилищу */ } return blank(v); }
function write(g: Guard, box: Storage | null) { try { box?.setItem(KEY, JSON.stringify(g)); } catch { /* нет доступа к хранилищу */ } }
/**
 * Вызывается один раз при запуске. Возвращает lite = «запускаемся бережно» и ручки для событий.
 * Один обрыв: следующий запуск бережный, потом снова обычный. Два обрыва или потеря видеокарты: бережный режим до новой версии.
 */
export function startGuard(version: string, box: Storage | null = typeof localStorage === 'undefined' ? null : localStorage) {
  const g = read(version, box); const crashed = g.alive; if (crashed) g.strikes++;
  const lite = g.gpu || g.strikes >= 2 || crashed || g.retry; g.retry = false; g.alive = false; write(g, box);
  return {
    lite,
    /** Игра на экране: если страница исчезнет без прощания, это обрыв. */
    awake() { if (!g.alive) { g.alive = true; write(g, box); } },
    /** Страницу свернули или закрыли по-хорошему. */
    asleep() { if (g.alive) { g.alive = false; write(g, box); } },
    /** Видеокарта отобрана во время игры: запоминаем и просим бережный режим. Ответ: можно ли перезапуститься самим (не больше трёх раз подряд). */
    gpuLost() { g.gpu = true; g.alive = false; g.retry = true; g.loss++; write(g, box); return g.loss <= 3; },
    /** Минута игры без обрывов: счётчик перезапусков подряд сбрасывается. */
    steady() { if (g.loss) { g.loss = 0; write(g, box); } },
  };
}
