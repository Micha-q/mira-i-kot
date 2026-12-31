// Высотки: до комнаты на крыше, лоджии, крыши башни и гнезда на столбе герои добираются честно, теми же кнопками, что и игрок.
import { describe, expect, it } from 'vitest';
import { Bot } from './bot';
import { ACS, HIGH, hp, TH, WH, RH, FL3 } from '../../content/high';

describe.each(HIGH.map((s) => [s.d, s] as const))('высотка в районе %i', (_d, s) => {
  const b = new Bot(); const sim = b.sim; const n = s.d; const sg = s.flip ? -1 : 1;
  const ox = sim.ds[n - 1].def.ox, oz = sim.ds[n - 1].def.oz;
  const P = (u: number, v: number): [number, number] => { const p = hp(s, u, v); return [p[0] + ox, p[1] + oz]; };
  const tp = (who: 'mira' | 'cat', u: number, v: number, y = 0) => { const p = P(u, v); b.tp(who, p[0], p[1], y); b.use(who); b.idle(0.3); };
  const walk = (who: 'mira' | 'cat', u: number, v: number, tol = 0.25) => { const p = P(u, v); return b.walk(who, p[0], p[1], { tol, time: 12 }); };
  const hop = (who: 'mira' | 'cat', u: number, v: number, y: number) => { const p = P(u, v); return b.hop(who, p[0], p[1], y); };
  const jump = (who: 'mira' | 'cat', u: number, v: number) => { const p = P(u, v); return b.jumpTo(who, p[0], p[1], { tol: 0.4 }); };
  const y = (who: 'mira' | 'cat') => +sim.hero(who).y.toFixed(2);

  it('Мрак: ящик, маркиза, кондиционеры, крыша пристройки', () => {
    b.stay('mira'); tp('mira', 3, 13); tp('cat', 17.3, 13);
    expect(hop('cat', 17.3, 11.3, 1.2)).toBe(true); expect(hop('cat', 17.3, 10.2, 2.3)).toBe(true); expect(hop('cat', 17.1, 9.1, 2.62)).toBe(true); expect(walk('cat', 13.7, 9.05)).toBe(true);
    for (const [u, h] of ACS) expect(hop('cat', u + 0.5, 8.8, h), 'кондиционер ' + h).toBe(true);
    expect(hop('cat', 12.6, 8.1, WH)).toBe(true);
  });
  it('Мрак: по ящикам на кровлю, в люк, задвижка открывает дверь', () => {
    expect(walk('cat', 17.9, 8.1)).toBe(true); expect(walk('cat', 18, 4.7)).toBe(true);
    expect(hop('cat', 18, 3.65, WH + 1.5)).toBe(true); expect(hop('cat', 18, 2.75, WH + 2.95)).toBe(true); expect(hop('cat', 16.8, 2.8, WH + RH + 0.2)).toBe(true);
    expect(walk('cat', 13.3, 3.26)).toBe(true); walk('cat', 12.56, 3.26, 0.08); b.idle(1.2); expect(y('cat')).toBeCloseTo(WH, 1);
    expect(b.flag(`h${n}door`)).toBe(false); b.go('cat', `h${n}door`, { tol: 0.7 }); expect(b.flag(`h${n}door`)).toBe(true);
    expect(walk('cat', 16.4, 5)).toBe(true); expect(walk('cat', 17.9, 5)).toBe(true);
  });
  it('Мрак: по плющу на башню, искорка на крыше', () => {
    const before = sim.counts.spark ?? 0;
    expect(walk('cat', 17.9, 8.1)).toBe(true); expect(walk('cat', 10.8, 8.1)).toBe(true); expect(walk('cat', 10.8, 3.5)).toBe(true);
    expect(b.climb('cat', sg, 0, TH)).toBe(true); expect(walk('cat', 5.75, 5, 0.5)).toBe(true); b.idle(0.5); expect(sim.counts.spark).toBe(before + 1);
  });
  it('Мрак: с крыши на балкон, на лоджию, сундук с нарядом', () => {
    tp('cat', 10.7, 8.15, WH); expect(jump('cat', 8.2, 9.05)).toBe(true); expect(y('cat')).toBeCloseTo(FL3, 1);
    expect(jump('cat', 4.6, 9.4)).toBe(true); expect(y('cat')).toBeCloseTo(FL3, 1);
    b.go('cat', `h${n}box`, { tol: 0.6 }); expect(b.flag(`h${n}box`)).toBe(true); expect(sim.outfits.has(s.giveC)).toBe(true);
  });
  it('Мрак: по проводу к гнезду на столбе', () => {
    const before = sim.counts.spark ?? 0; tp('cat', 17.9, 8.2, WH);
    expect(walk('cat', 16, 14.5, 0.4)).toBe(true); b.idle(0.5); expect(y('cat')).toBeGreaterThan(7.4); expect(sim.counts.spark).toBe(before + 1);
  });
  it('Мира: по лесам на крышу, в комнату к сундуку', () => {
    b.stay('cat'); tp('mira', 19.4, 9.6);
    expect(b.climb('mira', 0, 1, 3.2)).toBe(true); expect(walk('mira', 19.4, 2.5)).toBe(true);
    expect(b.climb('mira', 0, -1, 6.4)).toBe(true); expect(walk('mira', 19.4, 7.55)).toBe(true);
    expect(b.climb('mira', 0, 1, WH)).toBe(true); expect(walk('mira', 17.9, 5)).toBe(true); expect(walk('mira', 15, 5)).toBe(true);
    b.go('mira', `h${n}chest`, { tol: 0.9 }); expect(b.flag(`h${n}chest`)).toBe(true); expect(sim.outfits.has(s.giveM)).toBe(true);
  });
  it('Мира: по трубе на башню и на балкон четвёртого этажа', () => {
    expect(walk('mira', 16.4, 5)).toBe(true); expect(walk('mira', 17.9, 5)).toBe(true); expect(walk('mira', 17.9, 8.1)).toBe(true); expect(walk('mira', 10.9, 8.1)).toBe(true); expect(walk('mira', 10.9, 6.5)).toBe(true);
    expect(b.climb('mira', sg, 0, TH)).toBe(true);
    tp('mira', 10.7, 8.15, WH); expect(jump('mira', 8.2, 9.05)).toBe(true); expect(y('mira')).toBeCloseTo(FL3, 1);
  });
  it('задание района: берётся у жителя и проходится вдвоём', () => {
    const q = `p${20 + n}`; const top = (who: 'mira' | 'cat', u: number, v: number, yy: number) => tp(who, u, v, yy);
    tp('mira', 5.6, 12.6); b.go('mira', `h${n}npc`, { tol: 1.4 }); b.idle(4); expect(b.flag(q + '.on') || b.flag(q + '.done'), 'задание взято').toBe(true);
    if (n === 2) { top('cat', 8.3, 5.4, TH); b.act('cat'); expect(b.flag('h2flag')).toBe(false); top('mira', 7.6, 5.6, TH); b.go('mira', 'h2mast', { tol: 0.9 }); expect(b.flag('h2mast')).toBe(true); top('cat', 8.3, 5.4, TH); b.go('cat', 'h2flag', { tol: 0.7 }); expect(b.flag('h2flag')).toBe(true); }
    if (n === 3) { for (const [u, v, yy] of [[12.6, 8.78, ACS[2][1]], [15, 5, WH + RH + 0.2], [7.9, 9, FL3], [3, 7, TH]]) { top('cat', u + 0.25, v, yy); walk('cat', u, v, 0.1); b.idle(0.3); } expect(sim.counts.hsock).toBe(4); top('mira', 17.9, 7.2, WH); b.go('mira', 'h3line', { tol: 0.9 }); }
    if (n === 4) { top('mira', 15, 5, WH); walk('mira', 13.3, 4.7, 0.2); b.idle(0.3); expect(sim.counts.h4kit).toBe(1); tp('mira', 5.6, 12.6); b.go('mira', 'h4npc', { tol: 1.4 }); }
    if (n === 5) { top('cat', 6.5, 5, TH); b.idle(0.5); expect(b.flag(q + '.done')).toBe(false); top('mira', 5, 5, TH); }
    b.idle(6); expect(b.flag(q + '.done'), 'задание выполнено').toBe(true);
  });
});
