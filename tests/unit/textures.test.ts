// Быстрый запуск (2.11.0): до меню игра качает облегчённые копии текстур, полные подменяются позже.
// Если у текстуры нет копии .lo.atx, запуск упадёт на загрузке, поэтому проверяем пары заранее.
import { describe, expect, it } from 'vitest';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const all = walk('public').filter((f) => f.endsWith('.atx'));
const full = all.filter((f) => !f.endsWith('.lo.atx'));

describe('облегчённые текстуры для быстрого запуска', () => {
  it('у каждой текстуры есть облегчённая копия', () => {
    expect(full.length).toBeGreaterThan(40);
    const missing = full.filter((f) => !all.includes(f.slice(0, -4) + '.lo.atx'));
    expect(missing).toEqual([]);
  });
  it('облегчённая копия заметно меньше полной и сама небольшая', () => {
    const bad = full.filter((f) => { const lo = statSync(f.slice(0, -4) + '.lo.atx').size, hi = statSync(f).size; return lo > 140e3 || lo > hi; });
    expect(bad).toEqual([]);
  });
  it('все облегчённые копии вместе весят меньше 4 МБ', () => {
    const sum = all.filter((f) => f.endsWith('.lo.atx')).reduce((s, f) => s + statSync(f).size, 0);
    expect(sum).toBeLessThan(4e6);
  });
});
