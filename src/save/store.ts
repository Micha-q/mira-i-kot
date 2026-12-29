// Сохранения: три ячейки, две копии каждой в IndexedDB, запасная копия в localStorage, перенос файлом.
import { SAVE_VERSION, type SaveData } from '../sim/sim';

export const SLOTS = 3;
export interface SlotInfo { slot: number; empty: boolean; pct: number; time: number; d: number; ts: number }
interface Rec { json: string; sum: string; ts: number }
export interface SaveFile { app: 'mira-i-kot'; v: number; saved: string; sum: string; data: SaveData }

/** Контрольная сумма FNV-1a (32 бита). */
export function checksum(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

const isNum = (v: any) => typeof v === 'number' && Number.isFinite(v);
const strArr = (v: any): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** Перевод старых сохранений в текущий формат. */
export function migrate(raw: any): any {
  if (!raw || typeof raw !== 'object') throw new Error('Файл не похож на сохранение');
  let d = { ...raw };
  if (!isNum(d.v)) throw new Error('В сохранении нет номера версии');
  if (d.v > SAVE_VERSION) throw new Error('Сохранение из более новой версии игры');
  if (d.v === 1) {
    // v1: флаги хранились словарём, наряды — одним списком, не было режима «жди» и счёта пряток
    if (d.flags && !Array.isArray(d.flags)) d.flags = Object.keys(d.flags).filter((k) => d.flags[k]);
    d.modes = ['follow', 'follow']; d.spirit = [0, 0]; d.mv = d.mv ?? {}; d.wear = d.wear ?? {}; d.roofs = d.roofs ?? []; d.safe = d.safe ?? d.heroes;
    d.v = 2;
  }
  return d;
}

/** Проверка и очистка данных. Бросает ошибку с понятным текстом, если сохранение негодное. */
export function validate(raw: any): SaveData {
  const d = migrate(raw);
  const hero = (v: any) => Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every(isNum);
  if (!Array.isArray(d.heroes) || d.heroes.length !== 2 || !d.heroes.every(hero)) throw new Error('В сохранении нет места героев');
  if (!d.q || typeof d.q !== 'object') throw new Error('В сохранении нет заданий');
  const q: Record<string, number> = {}; for (const k in d.q) if (isNum(d.q[k])) q[k] = Math.trunc(d.q[k]);
  const items: SaveData['items'] = {}; if (d.items && typeof d.items === 'object') for (const k in d.items) { const v = d.items[k]; if (Array.isArray(v) && v.length === 4 && v.every(isNum)) items[k] = v as any; }
  const wear: Record<string, string> = {}; if (d.wear && typeof d.wear === 'object') for (const k in d.wear) if (typeof d.wear[k] === 'string') wear[k] = d.wear[k];
  const mv: Record<string, number> = {}; if (d.mv && typeof d.mv === 'object') for (const k in d.mv) if (isNum(d.mv[k])) mv[k] = d.mv[k];
  const safe = Array.isArray(d.safe) && d.safe.length === 2 && d.safe.every(hero) ? d.safe : d.heroes;
  return {
    v: SAVE_VERSION, flags: strArr(d.flags), q, items, got: strArr(d.got), roofs: strArr(d.roofs), outfits: strArr(d.outfits), wear,
    heroes: d.heroes.map((h: number[]) => h.slice(0, 4)), safe: safe.map((h: number[]) => h.slice(0, 3)), active: d.active ? 1 : 0, modes: strArr(d.modes),
    tod: typeof d.tod === 'string' ? d.tod : 'morning', time: isNum(d.time) ? d.time : 0, mv, spirit: Array.isArray(d.spirit) && d.spirit.every(isNum) ? d.spirit.slice(0, 2) : [0, 0],
    pct: isNum(d.pct) ? d.pct : 0, d: isNum(d.d) ? d.d : 1, fe: isNum(d.fe) && d.fe > 0 ? Math.trunc(d.fe) : 0,
  };
}

export function fileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `mira-save-${p(now.getDate())}${p(now.getMonth() + 1)}${now.getFullYear()}.json`;
}
export function toFile(data: SaveData, now = new Date()): string {
  const json = JSON.stringify(data);
  const f: SaveFile = { app: 'mira-i-kot', v: data.v, saved: now.toISOString(), sum: checksum(json), data };
  return JSON.stringify(f);
}
export function fromFile(text: string): SaveData {
  let f: any; try { f = JSON.parse(text); } catch { throw new Error('Файл повреждён'); }
  if (!f || f.app !== 'mira-i-kot' || !f.data) throw new Error('Это не сохранение «Миры и кота»');
  if (typeof f.sum === 'string' && checksum(JSON.stringify(f.data)) !== f.sum) throw new Error('Файл повреждён');
  return validate(f.data);
}

const req = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error ?? new Error('abort')); });

export class SaveStore {
  private db: IDBDatabase | null = null; ready = false; idbOk = false; persisted = false;
  constructor(private idb: IDBFactory | undefined = globalThis.indexedDB, private ls: Storage | undefined = (() => { try { return globalThis.localStorage; } catch { return undefined; } })(), private name = 'mira-saves') {}

  async init(): Promise<void> {
    if (this.ready) return;
    try {
      if (!this.idb) throw new Error('нет IndexedDB');
      const r = this.idb.open(this.name, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('slots'); };
      this.db = await req(r); this.idbOk = true;
      this.db.onversionchange = () => { this.db?.close(); this.db = null; };
    } catch { this.db = null; this.idbOk = false; }
    this.ready = true;
  }
  /** Просим браузер не удалять сохранения при нехватке места. */
  async persist(): Promise<boolean> {
    try { const st = (globalThis.navigator as any)?.storage; if (st?.persist) this.persisted = (await st.persisted?.()) || (await st.persist()); } catch { /* не поддерживается */ }
    return this.persisted;
  }
  private async get(key: string): Promise<any> { if (!this.db) return undefined; return req(this.db.transaction('slots').objectStore('slots').get(key)); }
  private parse(rec: Rec | undefined): SaveData | null {
    if (!rec || typeof rec.json !== 'string' || checksum(rec.json) !== rec.sum) return null;
    try { return validate(JSON.parse(rec.json)); } catch { return null; }
  }
  private lsGet(slot: number): Rec | undefined { try { const t = this.ls?.getItem(`mira.save.${slot}`); return t ? JSON.parse(t) : undefined; } catch { return undefined; } }

  /** Чтение ячейки: рабочая копия, при повреждении — вторая, затем запасная. */
  async read(slot: number): Promise<SaveData | null> {
    await this.init(); const cand: (Rec | undefined)[] = [];
    try { const ptr = (await this.get(`ptr:${slot}`)) === 'b' ? 'b' : 'a'; cand.push(await this.get(`${slot}:${ptr}`), await this.get(`${slot}:${ptr === 'a' ? 'b' : 'a'}`)); } catch { /* база недоступна */ }
    cand.push(this.lsGet(slot));
    let best: SaveData | null = null, bts = -1;
    for (let i = 0; i < cand.length; i++) { const d = this.parse(cand[i]); if (!d) continue; if (i === 0) return d; if (cand[i]!.ts > bts) { best = d; bts = cand[i]!.ts; } }
    return best;
  }
  /** Запись: сначала во вторую копию, потом переключаем указатель. Прерванная запись не портит старую. */
  async write(slot: number, data: SaveData, now = Date.now()): Promise<boolean> {
    await this.init(); const json = JSON.stringify(data); const rec: Rec = { json, sum: checksum(json), ts: now }; let ok = false;
    if (this.db) try {
      const cur = (await this.get(`ptr:${slot}`)) === 'b' ? 'b' : 'a'; const next = cur === 'a' ? 'b' : 'a';
      const t1 = this.db.transaction('slots', 'readwrite'); t1.objectStore('slots').put(rec, `${slot}:${next}`); await done(t1);
      const t2 = this.db.transaction('slots', 'readwrite'); t2.objectStore('slots').put(next, `ptr:${slot}`); await done(t2);
      ok = true;
    } catch { ok = false; }
    try { this.ls?.setItem(`mira.save.${slot}`, JSON.stringify(rec)); ok = true; } catch { /* нет места или режим без хранилища */ }
    return ok;
  }
  async remove(slot: number): Promise<void> {
    await this.init();
    if (this.db) try { const t = this.db.transaction('slots', 'readwrite'); const s = t.objectStore('slots'); s.delete(`${slot}:a`); s.delete(`${slot}:b`); s.delete(`ptr:${slot}`); await done(t); } catch { /* пропускаем */ }
    try { this.ls?.removeItem(`mira.save.${slot}`); } catch { /* пропускаем */ }
  }
  async list(): Promise<SlotInfo[]> {
    const out: SlotInfo[] = [];
    for (let slot = 1; slot <= SLOTS; slot++) { const d = await this.read(slot); out.push(d ? { slot, empty: false, pct: d.pct, time: d.time, d: d.d, ts: 0 } : { slot, empty: true, pct: 0, time: 0, d: 1, ts: 0 }); }
    return out;
  }
  close() { this.db?.close(); this.db = null; this.ready = false; }
}
