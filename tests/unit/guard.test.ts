// Страж памяти: после обрыва игра стартует бережно, после спокойного запуска возвращается к обычной картинке.
import { describe, expect, it } from 'vitest';
import { startGuard } from '../../src/guard';

function box(): Storage { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: () => null, get length() { return m.size; } } as Storage; }

describe('страж памяти', () => {
  it('обычные запуски и закрытия не включают бережный режим', () => {
    const b = box(); for (let i = 0; i < 5; i++) { const g = startGuard('1', b); expect(g.lite).toBe(false); g.awake(); g.asleep(); }
  });
  it('один обрыв: следующий запуск бережный, после него снова обычный', () => {
    const b = box(); let g = startGuard('1', b); g.awake(); // страница исчезла без прощания
    g = startGuard('1', b); expect(g.lite).toBe(true); g.awake(); g.asleep();
    g = startGuard('1', b); expect(g.lite).toBe(false);
  });
  it('два обрыва: бережный режим остаётся до новой версии', () => {
    const b = box(); let g = startGuard('1', b); g.awake(); g = startGuard('1', b); g.awake(); g.asleep(); g = startGuard('1', b); g.awake();
    for (let i = 0; i < 3; i++) { g = startGuard('1', b); expect(g.lite).toBe(true); g.awake(); g.asleep(); }
    expect(startGuard('2', b).lite).toBe(false);
  });
  it('потеря видеокарты: перезапуск сразу бережный и остаётся таким', () => {
    const b = box(); let g = startGuard('1', b); g.awake(); g.gpuLost();
    g = startGuard('1', b); expect(g.lite).toBe(true); g.awake(); g.asleep(); expect(startGuard('1', b).lite).toBe(true);
  });
  it('сама перезапускается не больше трёх раз подряд, минута спокойной игры сбрасывает счёт', () => {
    const b = box(); const ok: boolean[] = []; for (let i = 0; i < 4; i++) { const g = startGuard('1', b); g.awake(); ok.push(g.gpuLost()); }
    expect(ok).toEqual([true, true, true, false]); const g = startGuard('1', b); g.steady(); expect(g.gpuLost()).toBe(true);
  });
  it('без хранилища игра просто запускается', () => { const g = startGuard('1', null); expect(g.lite).toBe(false); g.awake(); g.gpuLost(); g.asleep(); });
});
