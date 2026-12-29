import { describe, expect, it } from 'vitest';
import { Bot } from './bot';
import { MAIN_PLAY } from './walk';

describe('основные задания проходятся с настоящей физикой', () => {
  it('О1–О12 и эпилог подряд, одним прохождением', () => {
    const b = new Bot(); let n = 0;
    for (const f of MAIN_PLAY) { try { f(b); n++; } catch (e: any) { throw new Error(`${f.name}: ${e.message} | Мира ${b.sim.mira.x.toFixed(1)},${b.sim.mira.y.toFixed(1)},${b.sim.mira.z.toFixed(1)} ${b.sim.mira.state} | Мрак ${b.sim.cat.x.toFixed(1)},${b.sim.cat.y.toFixed(1)},${b.sim.cat.z.toFixed(1)} ${b.sim.cat.state}`); } }
    expect(n).toBe(13); expect(b.sim.flags['epi.done']).toBe(true);
  });
});
