import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { world } from '../../content/world';
import { Sim, SAVE_VERSION } from '../../src/sim/sim';
import { SaveStore, checksum, fileName, fromFile, toFile, validate } from '../../src/save/store';
import { Bot } from './bot';
import { playO1, playO2, playO3 } from './walk';

class MemLS { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } get length() { return this.m.size; } clear() { this.m.clear(); } key() { return null; } }
const b = new Bot(); playO1(b); playO2(b);
const snap = () => JSON.parse(JSON.stringify(b.sim.serialize()));
const rawPut = async (idb: IDBFactory, key: string, val: any) => { const db: IDBDatabase = await new Promise((ok) => { const r = idb.open('mira-saves', 1); r.onsuccess = () => ok(r.result); }); await new Promise<void>((ok) => { const t = db.transaction('slots', 'readwrite'); t.objectStore('slots').put(val, key); t.oncomplete = () => ok(); }); db.close(); };

describe('сохранения', () => {
  it('прогресс переживает перезапуск: задания, флаги, предметы, место героев', async () => {
    const idb = new IDBFactory(); const ls = new MemLS() as any; const st = new SaveStore(idb, ls);
    const d = snap(); expect(await st.write(1, d)).toBe(true); st.close();
    const st2 = new SaveStore(idb, ls); const back = await st2.read(1); expect(back).toEqual(d);
    const s2 = new Sim(world()); s2.load(back!);
    expect(s2.qs.o1).toBe(-1); expect(s2.qs.o2).toBe(-1); expect(s2.qs.o3).toBe(0); expect(s2.flags.open2).toBe(true); expect(s2.flags.door1).toBe(true);
    expect(s2.items.key1.s).toBe(3); expect(Math.hypot(s2.mira.x - b.sim.mira.safe[0], s2.mira.z - b.sim.mira.safe[2])).toBeLessThan(6);
    expect(JSON.parse(JSON.stringify(s2.serialize())).q).toEqual(d.q);
  });
  it('пойманные пёрышки сохраняются и переносятся файлом', () => {
    const s1 = new Sim(world()); s1.load(validate(snap())); s1.catchBird(); s1.catchBird();
    expect(s1.events.some((e) => e.t === 'feather' && e.n === 2)).toBe(true);
    const s2 = new Sim(world()); s2.load(validate(JSON.parse(JSON.stringify(s1.serialize())))); expect(s2.feathers).toBe(2);
    const old = snap(); delete old.fe; const s3 = new Sim(world()); s3.load(validate(old)); expect(s3.feathers).toBe(0);
  });
  it('после загрузки можно играть дальше: О3 проходится', async () => {
    const b2 = new Bot(false); b2.sim.load(validate(snap())); b2.sim.cat.mode = 'follow';
    b2.tp('cat', b2.sim.mira.x + 1, b2.sim.mira.z, b2.sim.mira.y); playO3(b2); expect(b2.sim.qs.o3).toBe(-1);
  });
  it('три ячейки независимы, удаление стирает только свою', async () => {
    const st = new SaveStore(new IDBFactory(), new MemLS() as any); const d = snap();
    await st.write(1, { ...d, pct: 11 }); await st.write(2, { ...d, pct: 22 }); await st.write(3, { ...d, pct: 33 });
    expect((await st.list()).map((x) => x.pct)).toEqual([11, 22, 33]);
    await st.remove(2); expect((await st.list()).map((x) => x.empty)).toEqual([false, true, false]);
  });
  it('прерванная запись: остаётся прошлое сохранение', async () => {
    const idb = new IDBFactory(); const st = new SaveStore(idb, undefined); const d = snap();
    await st.write(1, { ...d, pct: 10 }); await st.write(1, { ...d, pct: 20 }); st.close();
    // запись оборвалась на половине: во вторую копию попал обрывок, указатель не переключён
    await rawPut(idb, '1:b', { json: '{"v":2,"flags":["o1.d', sum: 'deadbeef', ts: 9e15 });
    expect((await new SaveStore(idb, undefined).read(1))!.pct).toBe(20);
  });
  it('испорченная рабочая копия: берётся вторая, затем запасная', async () => {
    const idb = new IDBFactory(); const ls = new MemLS() as any; const st = new SaveStore(idb, ls); const d = snap();
    await st.write(1, { ...d, pct: 10 }, 1000); await st.write(1, { ...d, pct: 20 }, 2000); st.close();
    await rawPut(idb, '1:a', { json: 'мусор', sum: '0', ts: 3000 }); ls.m.delete('mira.save.1');
    expect((await new SaveStore(idb, ls).read(1))!.pct).toBe(10);
    await rawPut(idb, '1:b', { json: 'мусор', sum: '0', ts: 3000 });
    expect(await new SaveStore(idb, ls).read(1)).toBeNull();
    const json = JSON.stringify({ ...d, pct: 30 }); ls.setItem('mira.save.1', JSON.stringify({ json, sum: checksum(json), ts: 4000 }));
    expect((await new SaveStore(idb, ls).read(1))!.pct).toBe(30);
  });
  it('без IndexedDB игра сохраняется в запасное хранилище', async () => {
    const ls = new MemLS() as any; const st = new SaveStore(undefined, ls); const d = snap();
    expect(await st.write(2, d)).toBe(true); expect(await new SaveStore(undefined, ls).read(2)).toEqual(d);
  });
  it('перенос файлом на другое устройство', async () => {
    const d = snap(); const text = toFile(d, new Date(2026, 11, 29));
    expect(fileName(new Date(2026, 11, 29))).toBe('mira-save-29122026.json');
    const other = new SaveStore(new IDBFactory(), new MemLS() as any); await other.write(3, fromFile(text)); expect(await other.read(3)).toEqual(d);
    expect(() => fromFile(text.replace('"o1.done"', '"o9.done"'))).toThrow('Файл повреждён');
    expect(() => fromFile('{"a":1}')).toThrow('не сохранение'); expect(() => fromFile('не json')).toThrow('Файл повреждён');
    expect(() => fromFile(toFile({ ...d, v: 99 } as any))).toThrow('более новой');
  });
  it('старое сохранение версии 1 переводится в версию 2', () => {
    const d = snap(); const v1: any = { ...d, v: 1, flags: Object.fromEntries(d.flags.map((f: string) => [f, true])) }; delete v1.modes; delete v1.spirit; delete v1.mv; delete v1.safe;
    const m = validate(v1); expect(m.v).toBe(SAVE_VERSION); expect(m.flags.sort()).toEqual([...d.flags].sort()); expect(m.modes).toEqual(['follow', 'follow']); expect(m.spirit).toEqual([0, 0]);
    const s2 = new Sim(world()); s2.load(m); expect(s2.qs.o2).toBe(-1); expect(s2.flags.open2).toBe(true);
  });
  it('негодные данные не роняют игру', () => {
    expect(() => validate(null)).toThrow(); expect(() => validate({ v: 2 })).toThrow(); expect(() => validate({ v: 2, heroes: [[1, 2], [1, 2, 3]], q: {} })).toThrow();
    const ok = validate({ v: 2, heroes: [[28, 0, 30], [31, 0, 31]], q: { o1: 0, nope: 5, o2: 99 } }); const s2 = new Sim(world()); s2.load(ok); expect(s2.qs.o1).toBe(0); expect(s2.qs.o2).toBe(-2);
  });
});
