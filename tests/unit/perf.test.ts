// Замер плавности (ТЗ 3.0, T1): минутные итоги и текст отчёта.
import { describe, expect, it } from 'vitest';
import { reportText, summarize, type PerfLog } from '../../src/core/perf';

describe('замер плавности', () => {
  const log: PerfLog = { ver: '2.7.0', started: 'сегодня', device: 'iPhone', gpu: 'Apple GPU', screen: '428×926 @3', mode: 'auto', minutes: [
    { fps: 58, low: 51, slow: 0.4, lvl: 0, calls: 180, tris: 640000 }, { fps: 44, low: 29, slow: 6.1, lvl: 2, calls: 210, tris: 702000 }] };
  it('итог берёт среднее по минутам и худшие значения', () => {
    expect(summarize(log.minutes)).toEqual({ fps: 51, low: 29, lvl: 2, calls: 210, tris: 702000 });
    expect(summarize([])).toEqual({ fps: 0, low: 0, lvl: 0, calls: 0, tris: 0 });
  });
  it('отчёт читается человеком и содержит строку на каждую минуту', () => {
    const t = reportText(log).split('\n');
    expect(t[0]).toContain('2.7.0'); expect(t.some((l) => l.includes('в среднем 51 к/с'))).toBe(true); expect(t.length).toBe(6 + 2 + 2);
    expect(reportText({ ...log, minutes: [] })).toContain('Пока нет ни одной полной минуты');
  });
});
