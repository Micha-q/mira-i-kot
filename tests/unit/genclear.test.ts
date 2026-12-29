// Записывает, где проходит тестовый игрок, в content/clear.ts: там не ставятся уличные украшения.
// Запуск: GEN_CLEAR=1 npx vitest run tests/unit/genclear.test.ts
import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { rawWorld } from '../../content/world';
import { Sim } from '../../src/sim/sim';
import { Bot } from './bot';
import { MAIN_PLAY } from './walk';

it.runIf(!!process.env.GEN_CLEAR)('маршрут прохождения записан', () => {
  const ds = rawWorld(); const sim = new Sim(ds); sim.newGame(); sim.events.length = 0; const b = new Bot(false, sim);
  const M = 200; const bits: Record<number, Uint8Array> = {}; for (const d of ds) bits[d.def.id] = new Uint8Array((M * M) / 8);
  const mark = (x: number, z: number) => { for (const d of ds) { const i = Math.floor(x - d.def.ox), j = Math.floor(z - d.def.oz); if (i >= 0 && j >= 0 && i < M && j < M) bits[d.def.id][(j * M + i) >> 3] |= 1 << ((j * M + i) & 7); } };
  const tick = b.tick.bind(b); b.tick = (inp) => { tick(inp); mark(sim.mira.x, sim.mira.z); mark(sim.cat.x, sim.cat.z); };
  for (const f of MAIN_PLAY) f(b);
  expect(sim.flags['epi.done']).toBe(true);
  const enc = (a: Uint8Array) => Buffer.from(a).toString('base64');
  writeFileSync('content/clear.ts', '// Создано tests/unit/genclear.test.ts: клетки 1×1 м, по которым проходит тестовый игрок.\nexport const CLEAR: Record<number, string> = {\n' + ds.map((d) => `  ${d.def.id}: '${enc(bits[d.def.id])}',`).join('\n') + '\n};\n');
});
