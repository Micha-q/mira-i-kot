// Поведение Мрака в покое (ТЗ 3.0, C3): не меньше 12 состояний, без долгих пауз.
import { describe, expect, it } from 'vitest';
import { ALL_IDLE, IdleBrain, floorPose, standAdd, type PoseMap } from '../../src/gfx/catidle';

const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
describe('кот в покое', () => {
  it('за две минуты покоя показывает не меньше 12 разных состояний', () => {
    const b = new IdleBrain(), r = rng(7), seen = new Set<string>(); let quiet = 0, worst = 0;
    for (let i = 0; i < 120 * 60; i++) { const k = b.update(1 / 60, true, false, r); seen.add(k); if (b.kind === '' && b.posture !== 'loaf' && b.posture !== 'nap') { quiet += 1 / 60; worst = Math.max(worst, quiet); } else quiet = 0; }
    expect(ALL_IDLE.length).toBeGreaterThanOrEqual(12); expect(seen.size).toBeGreaterThanOrEqual(12);
    expect(worst, 'пауза между занятиями').toBeLessThan(5); expect(b.posture).toBe('nap');
  });
  it('движение сразу поднимает кота', () => {
    const b = new IdleBrain(), r = rng(3); for (let i = 0; i < 30 * 60; i++) b.update(1 / 60, true, false, r);
    expect(b.posture).toBe('sit'); expect(b.update(1 / 60, false, false, r)).toBe(''); expect(b.posture).toBe('stand'); expect(b.idleT).toBe(0);
  });
  it('кот, который ждёт Миру, сидит и занят сидячими делами', () => {
    const b = new IdleBrain(), r = rng(11), seen = new Set<string>(); for (let i = 0; i < 40 * 60; i++) seen.add(b.update(1 / 60, true, true, r));
    for (const k of ['bow', 'arch', 'shake', 'sniff']) expect(seen.has(k)).toBe(false); expect(seen.has('lick') || seen.has('wash')).toBe(true);
  });
  it('позы задают конечные углы для всех костей', () => {
    for (const k of ALL_IDLE) { const P: PoseMap = {}, A: PoseMap = {}; const h = floorPose(P, k, 3.3, 1.2, -0.06); standAdd(A, k, 1.2);
      for (const v of [...Object.values(P), ...Object.values(A), h]) for (const x of v) expect(Number.isFinite(x)).toBe(true); }
  });
});
