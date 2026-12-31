// Побочные задания и правила мира: проверка логики (герои переносятся к нужным предметам).
import { describe, expect, it } from 'vitest';
import { Bot } from './bot';
import { MAIN_PLAY } from './walk';
import { MAIN, OUTFITS, PUZZLES, QUESTS, QBY, CUTSCENES, SAY } from '../../src/quests/quests';
import { world } from '../../content/world';
import type { Who } from '../../src/world/defs';

const b = new Bot(); const s = b.sim;
const words = (t: string | undefined) => (t ?? '').split(/\s+/).filter((w) => /[A-Za-zА-Яа-яЁё]/.test(w)).length;
const parentsSeen: string[] = [];
function checkParents() {
  for (const d of s.ds) {
    const on = d.ents.filter((e) => e.t === 'npc' && (e.o.k === 'mama' || e.o.k === 'papa') && s.shown(e)).map((e) => e.o.k);
    if (on.length > 1) throw new Error(`в районе ${d.def.id} сразу ${on.join(' и ')}`);
    for (const k of on) if (!parentsSeen.includes(k + d.def.id)) parentsSeen.push(k + d.def.id);
  }
}
function put(who: Who, id: string) {
  const e = s.ents.get(id)!; const it = s.items[id]; const p = it && it.s === 1 ? [it.x, it.y, it.z] : e.p; const h = s.hero(who);
  const solid = e.t === 'npc' || e.t === 'push' || e.t === 'tram'; const x = p[0] + (solid ? 0.9 : 0), z = p[2] + (solid ? 0.5 : 0);
  const y = s.w.support(who, x, z, h.r, p[1], 0.7, { y: 0, box: null, wire: false } as any).y;
  b.tp(who, x, z, Math.max(0, y)); b.use(who); b.tick();
}
function ensureReq(id: string) {
  const e = s.ents.get(id)!; const r = e.o.req as string | undefined; if (!r || b.flag(r)) return;
  const re = s.ents.get(r)!; if (re.t === 'hold') { put('mira', r); b.act('mira'); if (s.mira.state !== 'hold') throw new Error('Мира не держит ' + r + ' фокус ' + s.focus?.id); } else doFlag(r);
}
function doFlag(flag: string) {
  if (b.flag(flag)) return;
  if (flag.endsWith('_down')) { const id = flag.slice(0, -5); ensureReq(id); put('cat', id); b.act('cat'); if (!b.flag(flag)) throw new Error('Мрак не сбил ' + id + ' фокус ' + s.focus?.id); return; }
  const e = s.ents.get(flag); if (!e) throw new Error('нет предмета для флага ' + flag);
  if (e.t === 'slot') {
    const item = e.o.accepts as string; const ie = s.ents.get(item)!;
    if (ie.t === 'knock') doFlag(item + '_down');
    if (s.mira.state === 'hold') { b.use('mira'); b.tick({ act: true }); b.idle(0.4); }
    put('mira', item); b.act('mira'); if (s.mira.carry !== item) throw new Error('Мира не взяла ' + item + ' фокус ' + s.focus?.id + ' ' + s.focusKind);
    put('mira', flag); b.act('mira');
  } else if (e.t === 'plate') { put('cat', flag); b.stay('cat'); b.idle(0.2); }
  else if (e.t === 'hold') { put('mira', flag); b.act('mira'); }
  else { ensureReq(flag); const who: Who = e.who === 'any' ? 'mira' : e.who; put(who, flag); b.act(who); }
  if (!b.flag(flag)) throw new Error(`флаг ${flag} не выставлен (${e.t}, фокус ${s.focus?.id} ${s.focusKind})`);
}
function solve(id: string) {
  const q = QBY[id]; const g = s.ents.get(q.giver!)!;
  if (!s.shown(g)) throw new Error('заказчик не виден: ' + q.giver);
  put('mira', q.giver!); b.act('mira'); if (s.qs[id] < 0) throw new Error('задание не началось, фокус ' + s.focus?.id);
  checkParents();
  for (let guard = 0; guard < 30 && s.qs[id] >= 0; guard++) {
    const st = s.step(id)!; const before = s.qs[id];
    if (!s.target(id) && st.type !== 'count') throw new Error('нет метки цели для шага ' + st.g);
    if (words(st.g) > 6) throw new Error('цель длиннее 6 слов: ' + st.g);
    if (st.type === 'talk') { if (s.mira.state === 'hold') { b.use('mira'); b.tick({ act: true }); b.idle(0.4); } put('mira', st.v); b.act('mira'); }
    else if (st.type === 'reach') { const who = st.who ?? 'any'; if (who === 'both' || who === 'any' || who === 'mira') put('mira', st.v); if (who === 'both' || who === 'cat') put('cat', st.v); b.idle(0.2); }
    else if (st.type === 'count') { for (const e of [...s.ents.values()].filter((e) => e.o.grp === st.v)) { const who: Who = e.who === 'any' ? 'mira' : e.who; put(who, e.id); if (e.t === 'photo') b.act(who); else b.idle(0.1); } }
    else for (const fl of st.v.split('&')) doFlag(fl);
    b.idle(0.3); checkParents();
    if (s.qs[id] === before) throw new Error(`шаг «${st.g}» не засчитан`);
  }
  b.stay('cat', false); b.stay('mira', false);
  if (s.mira.state === 'hold') { b.use('mira'); b.tick({ act: true }); b.idle(0.4); }
  if (s.qs[id] !== -1) throw new Error('не пройдено');
}

describe('полное прохождение', () => {
  it('основной сюжет: герои идут сами, родители не встречаются вместе', () => {
    checkParents();
    for (const f of MAIN_PLAY) { f(b); checkParents(); }
    expect(MAIN.every((m) => s.qs[m] === -1)).toBe(true);
    expect(parentsSeen.filter((p) => p.startsWith('mama')).length).toBeGreaterThanOrEqual(4);
    expect(parentsSeen.filter((p) => p.startsWith('papa')).length).toBeGreaterThanOrEqual(4);
  });
  for (const q of QUESTS.filter((q) => !q.main)) it(`побочное задание ${q.id} «${q.name}»`, () => { solve(q.id); expect(s.outfits.has(q.give!)).toBe(true); });
  it('после заданий: огоньки, фото, крыши, 100 %', () => {
    for (const e of s.ents.values()) {
      if (e.t === 'spark') { put(e.who === 'any' ? 'mira' : e.who, e.id); b.idle(0.1); if (!s.got.has(e.id)) { put('cat', e.id); b.idle(0.1); } if (!s.got.has(e.id)) throw new Error('огонёк не собран ' + e.id); }
      if (e.t === 'photo') { put('mira', e.id); b.act('mira'); if (!s.got.has(e.id)) throw new Error('фото не снято ' + e.id + ' фокус ' + s.focus?.id); }
    }
    expect(s.counts.spark).toBe(70); expect(s.flags.allsparks).toBe(true);
    for (const d of s.ds) { for (const bl of d.blds) if (bl.def.roofName) { b.tp('cat', (bl.x0 + bl.x1) / 2, (bl.z0 + bl.z1) / 2, bl.h); b.use('cat'); b.idle(0.3); } for (const e of d.ents) if (e.t === 'roof') { b.tp('cat', e.p[0], e.p[2], e.p[1]); b.use('cat'); b.idle(0.3); } }
    expect(s.roofs.size).toBe(s.roofTotal);
    expect(s.percent()).toBe(100);
    expect([...s.outfits].sort()).toEqual(OUTFITS.map((o) => o.id).filter((id) => s.outfits.has(id)).sort());
  });
});

describe('состав игры по ТЗ', () => {
  const ds = world();
  it('5 районов, 13 основных и 25 побочных заданий, 29 головоломок', () => {
    expect(ds.length).toBe(5); expect(MAIN.length).toBe(13); expect(QUESTS.filter((q) => !q.main).length).toBe(25); expect(PUZZLES.length).toBe(29);
  });
  it('70 огоньков, 25 фото, не меньше 40 крыш, 29 + 18 нарядов', () => {
    expect(s.sparkTotal).toBe(70); expect(s.photoTotal).toBe(25); expect(s.roofTotal).toBeGreaterThanOrEqual(40);
    expect(OUTFITS.filter((o) => o.who === 'cat').length).toBe(29); expect(OUTFITS.filter((o) => o.who === 'mira').length).toBe(18);
  });
  it('в каждой головоломке есть дело только для Миры и только для Мрака', () => {
    for (const z of PUZZLES) {
      expect(QBY[z.q], z.id).toBeTruthy();
      for (const id of z.mira) { const e = s.ents.get(id); expect(e, z.id + ' ' + id).toBeTruthy(); const w = e!.t === 'item' || e!.t === 'slot' || e!.t === 'hold' || e!.t === 'push' ? 'mira' : e!.who; expect(w, z.id + ' ' + id).toBe('mira'); }
      for (const id of z.cat) { const e = s.ents.get(id); expect(e, z.id + ' ' + id).toBeTruthy(); const w = e!.t === 'knock' ? 'cat' : e!.who; expect(w, z.id + ' ' + id).toBe('cat'); }
    }
  });
  it('каждый наряд можно получить', () => {
    const src = new Set<string>(); for (const q of QUESTS) { if (q.give) src.add(q.give); for (const st of q.steps) if (st.give) src.add(st.give); }
    for (const e of s.ents.values()) if (e.o.give) src.add(e.o.give as string); // сундуки на высотках
    for (const o of OUTFITS) expect(src.has(o.id) || /^c_s\d+$/.test(o.id), o.id).toBe(true);
  });
  it('реплики не длиннее 6 слов, сценки ссылаются на существующие предметы', () => {
    for (const k in SAY) expect(words(SAY[k]), k).toBeLessThanOrEqual(6);
    for (const k in CUTSCENES) for (const bt of CUTSCENES[k]) { expect(words(bt.say)).toBeLessThanOrEqual(6); expect(bt.at === 'mira' || bt.at === 'cat' || s.ents.has(bt.at), k + ' ' + bt.at).toBe(true); }
    for (const q of QUESTS) { expect(q.steps.length).toBeGreaterThan(0); for (const st of q.steps) expect(words(st.g), st.g).toBeLessThanOrEqual(6); }
  });
});
