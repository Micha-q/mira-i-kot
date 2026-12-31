// Игровая логика без графики: герои, взаимодействия, предметы, задания, подсказки, спутник.
// Работает одинаково в браузере и в автотестах.
import type { District, Ent, V3, Who, Zone } from '../world/defs';
import { evalExpr } from '../world/layout';
import { World, type Body, type Box, type Support } from './phys';
import { CUTSCENES, MAIN, OUTFITS, QBY, QUESTS, SAY, THANKS, type Quest, type Step, type Tod } from '../quests/quests';

export interface Input { mx: number; mz: number; jump: boolean; jumpHeld: boolean; act: boolean; swap: boolean; call: boolean; /** Ввод игрока: удержание прыжка включает прицел, касание ищет ближайшую опору. */ assist?: boolean }
export const NOINPUT: Input = { mx: 0, mz: 0, jump: false, jumpHeld: false, act: false, swap: false, call: false };
export type HState = 'move' | 'climb' | 'mantle' | 'hold' | 'sit' | 'sleep';
export interface Hero extends Body {
  yaw: number; state: HState; ci: number; t: number; from: V3; to: V3; holdId: string | null; carry: string | null;
  prep: number; short: boolean; coy: number; jb: number; safe: V3; mode: 'follow' | 'wait'; stuck: number; fallTop: number; speed: number; onPlate: boolean; air: number; actT: number; jumpT: number; lastX: number; lastZ: number; jmp: boolean; nc: number;
  /** Прицельный прыжок Мрака: время в прицеле, сила 0..1, полёт по рассчитанной дуге. */
  aim: number; aimPow: number; lock: boolean;
}
export interface Ev { t: string; [k: string]: any }
export interface ItemState { s: 0 | 1 | 2 | 3; x: number; y: number; z: number }
export interface SaveData {
  v: number; flags: string[]; q: Record<string, number>; items: Record<string, [number, number, number, number]>; got: string[]; roofs: string[];
  outfits: string[]; wear: Record<string, string>; heroes: number[][]; safe: number[][]; active: number; modes: string[]; tod: string; time: number; mv: Record<string, number>; spirit: number[]; pct: number; d: number; name?: string; fe?: number;
}
export const SAVE_VERSION = 2;
const SPEED = { mira: 4.6, cat: 5.6 }, JV = { mira: 7.15, cat: 8.65 };
/** Прицел: задержка до появления дуги, сила по умолчанию, наибольшая скорость вперёд, число точек дуги. */
export const AIM_T = 0.2, AIM_POW = 0.55, AIM_V = 6.2, AIM_N = 48;
const TRANSIENT = new Set<string>();

function mkHero(who: Who, x: number, y: number, z: number): Hero {
  return { who, x, y, z, vx: 0, vy: 0, vz: 0, r: who === 'cat' ? 0.2 : 0.28, h: who === 'cat' ? 0.46 : 1.425, ground: true, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0,
    yaw: 0, state: 'move', ci: -1, t: 0, from: [0, 0, 0], to: [0, 0, 0], holdId: null, carry: null, prep: 0, short: false, coy: 0, jb: 0, safe: [x, y, z], mode: 'follow', stuck: 0, fallTop: y, speed: 0, onPlate: false, air: 0, actT: 0, jumpT: 0, lastX: x, lastZ: z, jmp: false, nc: 0, aim: 0, aimPow: AIM_POW, lock: false };
}

export class Sim {
  w: World; ents = new Map<string, Ent>(); egrid = new Map<number, Ent[]>(); plates: Ent[] = []; marks = new Map<string, Ent>(); spirits: Ent[] = []; balls: { e: Ent; b: Body }[] = [];
  flags: Record<string, any> = {}; qs: Record<string, number> = {}; // -2 не начато, -1 пройдено, иначе номер шага
  items: Record<string, ItemState> = {}; got = new Set<string>(); counts: Record<string, number> = {}; roofs = new Set<string>(); outfits = new Set<string>(); wear: Record<string, string> = {};
  mira: Hero; cat: Hero; active: Who = 'mira'; tod: Tod = 'morning'; time = 0; events: Ev[] = []; focus: Ent | null = null; focusKind = '';
  tracked = 'o1'; hintT = 0; hintStage = 0; spiritIdx = 0; spiritFound = 0; district = 1; dirty = true; private tick8 = 0; private zones: Zone[] = []; private flagsDirty = true;
  roofTotal = 0; sparkTotal = 0; photoTotal = 0;

  constructor(public ds: District[]) {
    this.w = new World(ds);
    for (const d of ds) {
      this.zones.push(...d.zones);
      for (const b of d.blds) if (b.def.roofName) this.roofTotal++;
      for (const e of d.ents) {
        if (this.ents.has(e.id)) throw new Error(`Повтор id ${e.id}`);
        this.ents.set(e.id, e);
        const k = Math.floor(e.p[0] / 10) * 4096 + Math.floor(e.p[2] / 10); let l = this.egrid.get(k); if (!l) this.egrid.set(k, (l = [])); l.push(e);
        if (e.t === 'plate') this.plates.push(e); if (e.t === 'mark') this.marks.set(e.id, e); if (e.t === 'spirit') this.spirits.push(e);
        if (e.t === 'item' || e.t === 'knock') this.items[e.id] = { s: 0, x: e.p[0], y: e.p[1], z: e.p[2] };
        if (e.t === 'hold' || (e.t === 'plate' && !e.o.sticky)) TRANSIENT.add(e.id);
        if (e.t === 'roof') this.roofTotal++; if (e.t === 'spark') this.sparkTotal++; if (e.t === 'photo' && !e.o.grp) this.photoTotal++;
        if (e.t === 'ball') this.balls.push({ e, b: { who: 'cat', x: e.p[0], y: e.p[1], z: e.p[2], vx: 0, vy: 0, vz: 0, r: 0.22, h: 0.4, ground: true, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0 } });
      }
    }
    for (const q of QUESTS) this.qs[q.id] = -2;
    this.mira = mkHero('mira', 28, 0, 30); this.cat = mkHero('cat', 31.5, 0, 31);
  }
  /** Пойманные в прыжке птицы оставляют пёрышко. */
  feathers = 0; pounceAt = -9;
  catchBird() { this.feathers++; this.dirty = true; this.ev({ t: 'feather', n: this.feathers }); }
  newGame() { this.startQuest('o1'); this.ev({ t: 'cs', id: 'intro' }); this.w.refresh(this.flags); }
  hero(w: Who): Hero { return w === 'mira' ? this.mira : this.cat; }
  get cur(): Hero { return this.hero(this.active); }
  get other(): Hero { return this.hero(this.active === 'mira' ? 'cat' : 'mira'); }
  ev(e: Ev) { this.events.push(e); }
  set(f: string, v: any = true) { if (!!this.flags[f] !== !!v) { this.flags[f] = v; this.flagsDirty = true; if (!TRANSIENT.has(f)) this.dirty = true; } }
  is(expr: string | undefined) { return evalExpr(expr, this.flags); }
  shown(e: Ent) { return this.is(e.o.when); }

  // ---------- задания ----------
  startQuest(id: string) {
    if (this.qs[id] !== -2) return; this.qs[id] = 0; this.set(id + '.on'); this.tracked = id; this.hintT = 0; this.hintStage = 0;
    this.ev({ t: 'quest', id, kind: 'start' }); this.dirty = true;
  }
  step(id: string): Step | null { const i = this.qs[id]; return i >= 0 ? QBY[id].steps[i] : null; }
  private advance(q: Quest) {
    const i = this.qs[q.id], st = q.steps[i];
    this.set(`${q.id}.s${i + 1}`);
    for (const f of st.set ?? []) this.set(f);
    if (st.tod) { this.tod = st.tod as Tod; this.ev({ t: 'tod', tod: this.tod }); }
    if (st.give) this.giveOutfit(st.give);
    if (st.warp) { const m = this.ents.get(st.warp)!; [this.mira, this.cat].forEach((h, k) => { h.x = m.p[0] + k * 1.1; h.y = m.p[1]; h.z = m.p[2] + k * 0.5; h.vx = h.vy = h.vz = 0; h.prep=h.jb=0; h.aim=0; h.lock=false; h.short=h.jmp=false; h.state = 'move'; h.holdId = null; h.ground = true; h.gbox = null; h.fallTop = h.y; h.safe = [h.x, h.y, h.z]; h.mode = 'follow'; h.yaw = 0; }); }
    this.hintT = 0; this.hintStage = 0; this.dirty = true;
    if (i + 1 < q.steps.length) { this.qs[q.id] = i + 1; this.ev({ t: 'quest', id: q.id, kind: 'step' }); }
    else {
      this.qs[q.id] = -1; this.set(q.id + '.on', false); this.set(q.id + '.done');
      if (q.give) this.giveOutfit(q.give);
      this.ev({ t: 'quest', id: q.id, kind: 'done' });
      if (q.main) { const n = MAIN[MAIN.indexOf(q.id) + 1]; if (n) this.startQuest(n); else this.tracked = ''; }
      else if (this.tracked === q.id) this.tracked = MAIN.find((m) => this.qs[m] >= 0) ?? '';
    }
    if (st.cs) this.ev({ t: 'cs', id: st.cs });
    this.ev({ t: 'save' });
  }
  private near3(h: Hero, e: Ent, r: number) { return Math.hypot(h.x - e.p[0], h.z - e.p[2]) <= r && Math.abs(h.y - e.p[1]) < 1.6; }
  private checkQuests() {
    for (const q of QUESTS) {
      const i = this.qs[q.id]; if (i < 0) continue; const st = q.steps[i]; let ok = false;
      if (st.type === 'flag') ok = this.is(st.v);
      else if (st.type === 'count') ok = (this.counts[st.v] ?? 0) >= (st.n ?? 1);
      else if (st.type === 'reach') {
        const m = this.marks.get(st.v)!; const who = st.who ?? 'any';
        ok = who === 'both' ? this.near3(this.mira, m, 3.2) && this.near3(this.cat, m, 3.2) : who === 'any' ? this.near3(this.cur, m, 2.6) : this.near3(this.hero(who), m, 2.6);
      }
      if (ok) this.advance(q);
    }
  }
  giveOutfit(id: string) { if (!this.outfits.has(id)) { this.outfits.add(id); const o = OUTFITS.find((x) => x.id === id); this.ev({ t: 'outfit', id, name: o?.name }); } }
  /** Цель текущего шага: предмет, к которому вести метку. */
  target(id = this.tracked): Ent | null {
    const st = id ? this.step(id) : null; if (!st) return null;
    let key = st.at ?? st.v.split(/[&|]/)[0].replace('!', '');
    if (st.type === 'count') { for (const e of this.ents.values()) if (e.o.grp === st.v && !this.got.has(e.id)) return e; return null; }
    const it = this.items[key];
    if (it && it.s === 2 && st.type === 'flag') { for (const e of this.ents.values()) if (e.t === 'slot' && e.o.accepts === key) return e; }
    if (key.endsWith('_down')) key = key.slice(0, -5);
    return this.ents.get(key) ?? null;
  }
  percent(): number {
    const main = MAIN.filter((m) => this.qs[m] === -1).length / MAIN.length, sides = QUESTS.filter((q) => !q.main), side = sides.filter((q) => this.qs[q.id] === -1).length / sides.length;
    const sp = (this.counts.spark ?? 0) / this.sparkTotal, ph = (this.counts.photo ?? 0) / this.photoTotal, rf = this.roofs.size / this.roofTotal;
    return Math.round(100 * (main * 0.5 + side * 0.2 + sp * 0.12 + ph * 0.08 + rf * 0.1));
  }

  // ---------- взаимодействия ----------
  private inReach(h: Hero, e: Ent, r: number) {
    const dy = e.p[1] - h.y; if (h.who === 'mira' ? dy < -0.9 || dy > 1.8 : dy < -0.7 || dy > 1.25) return false;
    return (h.x - e.p[0]) ** 2 + (h.z - e.p[2]) ** 2 <= r * r;
  }
  itemPos(id: string): V3 { const it = this.items[id]; return it.s === 2 ? [this.mira.x, this.mira.y + 0.9, this.mira.z] : [it.x, it.y, it.z]; }
  /** Можно ли сейчас что-то сделать с предметом этим героем. Возвращает вид действия или ''. */
  usable(e: Ent, h: Hero): string {
    if (e.who !== 'any' && e.who !== h.who) return '';
    if (!this.shown(e)) return '';
    const f = this.flags;
    switch (e.t) {
      case 'lever': return e.o.once && f[e.id] ? '' : 'use';
      case 'hold': return h.state === 'hold' ? '' : 'hold';
      case 'latch': return f[e.id] ? '' : 'paw';
      case 'knock': return f[e.id + '_down'] ? (h.who === 'mira' && this.items[e.id].s === 1 && !h.carry ? 'take' : '') : h.who === 'cat' ? 'paw' : '';
      case 'item': return this.items[e.id].s <= 1 && !h.carry ? 'take' : '';
      case 'slot': return f[e.id] ? '' : 'put';
      case 'push': return f[e.id] ? '' : 'push';
      case 'npc': return 'talk';
      case 'photo': return this.got.has(e.id) ? '' : 'photo';
      case 'nap': return h.state === 'sleep' ? '' : 'nap';
      case 'pot': return this.got.has(e.id) ? '' : 'paw';
      case 'tram': return 'tram';
      case 'prop': return e.o.k === 'bench' && h.who === 'mira' && h.state !== 'sit' ? 'sit' : '';
      case 'spirit': return f['epi.done'] && this.spirits[this.spiritIdx] === e ? 'find' : '';
    }
    return '';
  }
  private findFocus(h: Hero) {
    let best: Ent | null = null, bd = 1e9, kind = '';
    const cx = Math.floor(h.x / 10), cz = Math.floor(h.z / 10);
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) for (const e of this.egrid.get(ix * 4096 + iz) ?? []) {
      const k = this.usable(e, h); if (!k) continue;
      const r = e.t === 'npc' ? 2.4 : e.t === 'photo' ? 3 : e.t === 'tram' ? 3.5 : e.t === 'push' ? 2.1 : e.t === 'spirit' ? 2.5 : e.t === 'prop' ? 1.4 : 1.7;
      const d = (h.x - e.p[0]) ** 2 + (h.z - e.p[2]) ** 2 + (e.t === 'prop' || e.t === 'tram' ? 3 : e.t === 'slot' ? (h.carry === e.o.accepts ? -50 : 6) : 0);
      if (d < bd && this.inReach(h, e, r)) { best = e; bd = d; kind = k; }
    }
    // предметы, лежащие не на своём месте
    if (h.who === 'mira' && !h.carry) for (const id in this.items) {
      const it = this.items[id]; if (it.s !== 1) continue; const e = this.ents.get(id)!; if (e.t === 'knock' && !this.flags[id + '_down']) continue;
      const d = (h.x - it.x) ** 2 + (h.z - it.z) ** 2; if (d < bd && d < 2.9 && Math.abs(it.y - h.y) < 1.6) { best = e; bd = d; kind = 'take'; }
    }
    if (best && (best.t === 'item' || best.t === 'knock') && kind === 'take') { const it = this.items[best.id]; if ((h.x - it.x) ** 2 + (h.z - it.z) ** 2 > 2.9) { best = null; kind = ''; } }
    if (!best && h.who === 'mira' && h.carry) kind = 'drop';
    if (!best && !kind && h.who === 'mira' && Math.hypot(this.cat.x - h.x, this.cat.z - h.z) < 1.3 && Math.abs(this.cat.y - h.y) < 1) kind = 'pet';
    this.focus = best; this.focusKind = kind;
  }
  bubble(at: string, text: string) { this.ev({ t: 'bubble', at, text }); }
  private act(h: Hero) {
    const e = this.focus, k = this.focusKind; if (!k) return;
    h.actT = 0.45;
    if (k === 'drop') { if (h.ground && this.w.groundY(h.x, h.z) >= 0) { const it = this.items[h.carry!]; it.s = 1; it.x = h.x + Math.sin(h.yaw) * 0.6; it.z = h.z + Math.cos(h.yaw) * 0.6; it.y = h.y; h.carry = null; this.ev({ t: 'sfx', id: 'drop' }); this.dirty = true; } return; }
    if (k === 'pet') { this.ev({ t: 'sfx', id: 'purr' }); this.bubble('cat', '💛'); return; }
    if (!e) return;
    const o = e.o;
    if ((e.t === 'latch' || e.t === 'lever' || e.t === 'hold' || e.t === 'slot' || e.t === 'knock') && k !== 'take') {
      if (o.req && !this.flags[o.req]) { this.bubble(e.id, e.who === 'cat' ? '👧 ❓' : '🐈‍⬛ ❓'); this.ev({ t: 'sfx', id: 'no' }); return; }
      if (o.near && Math.hypot(this.itemPos(o.near)[0] - e.p[0], this.itemPos(o.near)[2] - e.p[2]) > 9) { this.bubble(e.id, '🏮 ❓'); this.ev({ t: 'sfx', id: 'no' }); return; }
    }
    switch (k) {
      case 'use': this.set(e.id, o.once ? true : !this.flags[e.id]); this.ev({ t: 'sfx', id: 'lever', at: e.id }); if (o.give) { this.giveOutfit(o.give); this.ev({ t: 'fx', id: 'spark', at: e.id }); } break;
      case 'hold': h.state = 'hold'; h.holdId = e.id; h.t = 0; h.vx = h.vz = 0; this.ev({ t: 'sfx', id: 'crank', at: e.id }); break;
      case 'paw':
        if (e.t === 'knock') { const it = this.items[e.id], q = o.toW as V3; it.s = 1; it.x = q[0]; it.y = q[1]; it.z = q[2]; this.set(e.id + '_down'); this.ev({ t: 'knock', id: e.id }); }
        else if (e.t === 'pot') { this.collect(e); this.ev({ t: 'sfx', id: 'crash', at: e.id }); }
        else { this.set(e.id); this.ev({ t: 'sfx', id: 'latch', at: e.id }); this.ev({ t: 'fx', id: 'spark', at: e.id }); if (o.give) this.giveOutfit(o.give); }
        break;
      case 'take': { const it = this.items[e.id]; it.s = 2; h.carry = e.id; this.ev({ t: 'sfx', id: 'take' }); this.dirty = true; break; }
      case 'put':
        if (h.carry && h.carry === o.accepts) { this.items[h.carry].s = 3; h.carry = null; this.set(e.id); this.ev({ t: 'sfx', id: 'put', at: e.id }); this.ev({ t: 'fx', id: 'spark', at: e.id }); }
        else { this.bubble(e.id, o.icon ?? '❓'); this.ev({ t: 'sfx', id: 'no' }); }
        break;
      case 'push': this.set(e.id); this.ev({ t: 'sfx', id: 'push', at: e.id }); break;
      case 'talk': this.talk(e); break;
      case 'photo': this.collect(e); this.ev({ t: 'photo', id: e.id, name: o.name }); break;
      case 'nap': h.state = 'sleep'; h.t = 0; this.ev({ t: 'sfx', id: 'purr' }); this.bubble('cat', '💤'); break;
      case 'sit': h.state = 'sit'; h.t = 0; h.x = e.p[0]; h.z = e.p[2]; h.y = e.p[1] + 0.5; h.vx = h.vz = 0; h.yaw = e.yaw; break;
      case 'tram': if (this.flags.tram) this.ev({ t: 'tramMenu' }); else this.bubble(e.id, '🚋 💤'); break;
      case 'find': this.spiritFound++; this.spiritIdx = (this.spiritIdx + 3 + (this.spiritFound % 4)) % this.spirits.length; this.bubble(e.id, '👻 Нашёл!'); this.ev({ t: 'sfx', id: 'win' }); this.dirty = true; break;
    }
  }
  private talk(e: Ent) {
    this.ev({ t: 'sfx', id: 'talk', at: e.id });
    for (const q of QUESTS) { const st = this.step(q.id); if (st && st.type === 'talk' && st.v === e.id) { const last = this.qs[q.id] === q.steps.length - 1; this.bubble(e.id, last && !q.main ? THANKS[this.time % 5 | 0] : SAY[e.id] ?? '👋'); this.advance(q); return; } }
    const g = e.o.giver as string | undefined;
    if (g && this.qs[g] === -2 && this.is(QBY[g].req)) { this.bubble(e.id, SAY[e.id] ?? QBY[g].icon); this.startQuest(g); return; }
    if (g && this.qs[g] >= 0) { this.bubble(e.id, this.step(g)!.i + ' ❓'); return; }
    this.bubble(e.id, g && this.qs[g] === -1 ? '😊' : SAY[e.id] ?? '👋');
  }
  private collect(e: Ent) {
    if (this.got.has(e.id)) return; this.got.add(e.id);
    const grp = e.o.grp ?? e.t; this.counts[grp] = (this.counts[grp] ?? 0) + 1; this.dirty = true;
    if (e.t === 'spark') { const n = this.counts.spark; this.ev({ t: 'spark', id: e.id, n }); if (n % 6 === 0 && n <= 66) this.giveOutfit('c_s' + n); if (n === this.sparkTotal) this.set('allsparks'); }
    else if (e.t === 'pick') this.ev({ t: 'pick', id: e.id, grp, n: this.counts[grp] });
  }
  private auto(h: Hero) {
    const cx = Math.floor(h.x / 10), cz = Math.floor(h.z / 10);
    for (let ix = cx - 1; ix <= cx + 1; ix++) for (let iz = cz - 1; iz <= cz + 1; iz++) for (const e of this.egrid.get(ix * 4096 + iz) ?? []) {
      if (e.t !== 'spark' && e.t !== 'pick') continue; if (this.got.has(e.id)) continue;
      if (e.who !== 'any' && e.who !== h.who) continue;
      const dy = e.p[1] - h.y; if (dy < -1.2 || dy > 1.9) continue;
      if ((h.x - e.p[0]) ** 2 + (h.z - e.p[2]) ** 2 > 1.5) continue;
      if (!this.shown(e)) continue; this.collect(e);
    }
  }
  zoneAt(x: number, z: number): number { for (let i = 0; i < this.zones.length; i++) { const q = this.zones[i]; if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && !this.is(q.open)) return i; } return -1; }

  // ---------- движение ----------
  private control(h: Hero, mx: number, mz: number, jump: boolean, held: boolean, dt: number, assist = false) {
    const w = this.w; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    h.actT = Math.max(0, h.actT - dt);
    if (h.state === 'mantle') { h.t += dt / 0.38; const k = Math.min(1, h.t), s = k * k * (3 - 2 * k); h.x = h.from[0] + (h.to[0] - h.from[0]) * s; h.z = h.from[2] + (h.to[2] - h.from[2]) * s; h.y = h.from[1] + (h.to[1] - h.from[1]) * Math.min(1, k * 1.5); if (k >= 1) { h.state = 'move'; h.ground = true; h.vy = 0; h.vx = h.vz = 0; } return; }
    if (h.state === 'hold' || h.state === 'sit' || h.state === 'sleep') {
      h.t += dt; h.vx = h.vz = 0; h.speed = 0;
      if (h.t > 0.3 && (ml > 0.5 || jump) && h.who === this.active) { if (h.state === 'sit') { h.y -= 0.5; h.z += 0.7 * Math.cos(h.yaw); h.x += 0.7 * Math.sin(h.yaw); } h.state = 'move'; h.holdId = null; }
      else { if (h.state === 'hold') { const e = this.ents.get(h.holdId!)!; h.yaw = Math.atan2(e.p[0] - h.x, e.p[2] - h.z); } if (h.state !== 'sit') this.fall(h, dt); return; }
    }
    if (h.state === 'climb') {
      const c = w.climbs[h.ci]; const sp = h.who === 'cat' ? 3.6 : 2.7; const v = -(mx * c.nx + mz * c.nz);
      h.y += v * sp * dt; h.speed = Math.abs(v) * sp; h.yaw = Math.atan2(-c.nx, -c.nz); h.vx = h.vz = h.vy = 0; h.ground = false;
      if (!c.on) { h.state = 'move'; return; }
      if (h.y >= c.y1 - 0.02) { h.x = c.x - c.nx * 0.55; h.z = c.z - c.nz * 0.55; h.y = c.y1 + 0.03; h.state = 'move'; h.ground = true; h.gbox = null; h.fallTop = h.y; return; }
      if (h.y <= c.y0 && v < 0) { h.y = c.y0; h.state = 'move'; return; }
      if (jump) { h.state = 'move'; h.vx = c.nx * 3; h.vz = c.nz * 3; h.vy = 4; h.jumpT = 0.2; }
      return;
    }
    assist &&= h.who === 'cat';
    if (h.aim > 0 && this.aiming(h, mx, mz, ml, held && assist, dt)) return;
    if (h.lock && h.ground) h.lock = false;
    const sp = SPEED[h.who]; const a = Math.min(1, dt * (h.ground ? 14 : 6));
    // В прицельном полёте скорость не меняется: кот приземляется туда, куда показывала дуга.
    if (!h.lock) { h.vx += (mx * sp - h.vx) * a; h.vz += (mz * sp - h.vz) * a; }
    if (ml > 0.1) { const ty = Math.atan2(mx, mz); let d = ty - h.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; h.yaw += d * Math.min(1, dt * 12); }
    h.nc -= dt;
    h.coy = h.ground ? 0.15 : h.coy - dt; h.jb = jump ? 0.15 : h.jb - dt; h.jumpT -= dt;
    // На краю не задерживаем отрыв, даже если кот начал приседать на земле.
    if(h.who==='cat' && h.jb>0 && h.coy>0 && h.ground && !h.prep){
      h.prep=dt; h.short=!held;
    } else if(h.prep>0){ h.prep+=dt; h.short ||= !held; }
    const windup=h.speed>3.2?.05:.1;
    // Игрок держит кнопку: кот остаётся в приседе, через AIM_T появляется дуга.
    const wait = assist && h.prep > 0 && h.ground && !h.short;
    if (wait && h.prep >= AIM_T) { h.aim = dt; h.aimPow = AIM_POW; this.aimN = 0; }
    else if (!wait && ((h.jb > 0 && h.coy > 0 && !h.prep) || (h.prep>0 && (!h.ground || h.prep>=windup-1e-6)))) {
      const hop = assist && h.ground ? this.hopTarget(h, mx, mz, ml) : null;
      if (hop) { h.vx = hop[0]; h.vz = hop[1]; h.yaw = Math.atan2(hop[0], hop[1]); h.lock = true; h.short = false; }
      else if (assist) h.short = false;
      h.prep=0; h.vy = JV[h.who]; h.ground = false; h.coy = 0; h.jb = 0; h.jumpT = 0.25; h.jmp = !assist; h.fallTop = h.y; this.ev({ t: 'sfx', id: 'jump', who: h.who }); }
    if ((!held || h.short) && h.jmp && h.vy > 3 && h.who === this.active) { h.vy *= h.who==='cat'?.62:.55; h.short=false; h.jmp = false; }
    this.fall(h, dt);
    h.speed = Math.hypot(h.vx, h.vz);
    if (ml < 0.3) return;
    // лестницы, трубы, плющ
    for (let i = 0; i < w.climbs.length; i++) {
      const c = w.climbs[i]; if (!c.on || c.who !== h.who || h.nc > 0) continue;
      if (h.y < c.y0 - 0.3 || h.y > c.y1 - 0.4) continue;
      const px = c.x + c.nx * (h.r + 0.06), pz = c.z + c.nz * (h.r + 0.06);
      if ((h.x - px) ** 2 + (h.z - pz) ** 2 > 0.42 || -(mx * c.nx + mz * c.nz) < 0.45) continue;
      h.state = 'climb'; h.ci = i; h.x = px; h.z = pz; h.y = Math.max(h.y, c.y0); h.vx = h.vy = h.vz = 0; h.ground = false; return;
    }
    // Мира подтягивается на край
    if (h.who === 'mira' && h.hit && h.vy <= 2.5) {
      const b = h.hit; const rise = b.y1 - h.y;
      if (rise > 0.45 && rise <= 1.85 && mx * h.hnx + mz * h.hnz < -0.4 && !b.mv && b.g !== 'c' && !b.gable) {
        const tx = h.x - h.hnx * (h.r + 0.25), tz = h.z - h.hnz * (h.r + 0.25);
        if (w.free('mira', tx, b.y1, tz, h.r, h.h) && w.free('mira', h.x, h.y + rise, h.z, h.r * 0.8, h.h)) { h.state = 'mantle'; h.t = 0; h.from = [h.x, h.y, h.z]; h.to = [tx, b.y1, tz]; h.vx = h.vy = h.vz = 0; this.ev({ t: 'sfx', id: 'mantle' }); }
      }
    }
  }
  // ---------- прицельный прыжок Мрака ----------
  /** Точки рассчитанной дуги (x, y, z подряд) и их число. Пусто, пока кот не целится. */
  aimPath = new Float32Array(AIM_N * 3); aimN = 0; aimEnd: V3 = [0, 0, 0];
  private ghost: Body = { who: 'cat', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.2, h: 0.46, ground: false, gbox: null, gwire: false, hit: null, hnx: 0, hnz: 0 };
  /** Проиграть полёт той же физикой, что и в игре. Возвращает тело в точке приземления или null, если кот не приземлился за 2,5 с. */
  private flight(h: Hero, vx: number, vz: number, path: Float32Array | null): Body | null {
    const g = this.ghost; g.x = h.x; g.y = h.y; g.z = h.z; g.vx = vx; g.vz = vz; g.vy = JV.cat; g.r = h.r; g.h = h.h; g.ground = false; g.gbox = null; g.gwire = false; g.hit = null;
    let n = 0; if (path) { path[0] = g.x; path[1] = g.y; path[2] = g.z; n = 1; }
    for (let i = 1; i <= 150; i++) {
      const imp = this.w.move(g, 1 / 60);
      if (path && (i % 3 === 0 || g.ground) && n < AIM_N) { path[n * 3] = g.x; path[n * 3 + 1] = g.y; path[n * 3 + 2] = g.z; n++; }
      if (g.ground && imp >= 0) { if (path) this.aimN = n; return g; }
    }
    if (path) this.aimN = n; return null;
  }
  /** Кот стоит в приседе, стик поворачивает его и меняет дальность. Отпускание кнопки запускает прыжок. true — ход занят прицелом. */
  private aiming(h: Hero, mx: number, mz: number, ml: number, held: boolean, dt: number): boolean {
    if (!h.ground || h.state !== 'move') { h.aim = 0; h.prep = 0; this.aimN = 0; return false; }
    if (!held) {
      const v = h.aimPow * AIM_V; h.aim = 0; h.prep = 0; this.aimN = 0; h.vx = Math.sin(h.yaw) * v; h.vz = Math.cos(h.yaw) * v; h.vy = JV.cat; h.ground = false; h.coy = 0; h.jb = 0; h.jumpT = 0.25; h.jmp = false; h.short = false; h.lock = true; h.fallTop = h.y;
      this.ev({ t: 'sfx', id: 'jump', who: h.who }); this.fall(h, dt); h.speed = Math.hypot(h.vx, h.vz); return true;
    }
    h.aim += dt; h.prep += dt; h.vx = h.vz = 0; h.speed = 0;
    if (ml > 0.15) {
      const ty = Math.atan2(mx, mz); let d = ty - h.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; h.yaw += d * Math.min(1, dt * 9);
      h.aimPow += (0.18 + 0.82 * Math.min(1, (ml - 0.15) / 0.8) - h.aimPow) * Math.min(1, dt * 10);
    }
    this.fall(h, dt); if (!h.ground) { h.aim = 0; h.prep = 0; this.aimN = 0; return true; }
    const v = h.aimPow * AIM_V, g = this.flight(h, Math.sin(h.yaw) * v, Math.cos(h.yaw) * v, this.aimPath);
    if (g) { this.aimEnd[0] = g.x; this.aimEnd[1] = g.y; this.aimEnd[2] = g.z; } else if (this.aimN) { const i = (this.aimN - 1) * 3, q = this.aimPath; this.aimEnd[0] = q[i]; this.aimEnd[1] = q[i + 1]; this.aimEnd[2] = q[i + 2]; }
    return true;
  }
  /** Сбросить прицел без прыжка: пауза, сценка, смена героя. */
  cancelAim() { const c = this.cat; c.aim = 0; c.prep = 0; c.jb = 0; this.aimN = 0; }
  /** Быстрый прыжок: ближайшая опора впереди, на которую кот долетает. Возвращает скорость по x и z или null, если подходящей опоры нет. */
  private hopTarget(h: Hero, mx: number, mz: number, ml: number): [number, number] | null {
    const base = ml > 0.3 ? Math.atan2(mx, mz) : h.yaw, sup: Support = { y: 0, box: null, wire: false }; let best: [number, number] | null = null, cost = 1e9;
    for (const da of [0, -0.2, 0.2, -0.4, 0.4]) for (const v of [h.speed, 1.3, 2.4, 3.6, 4.8, AIM_V]) {
      if (v < 0.9) continue; const a = base + da, sx = Math.sin(a), sz = Math.cos(a), g = this.flight(h, sx * v, sz * v, null); if (!g) continue;
      // Опора — предмет или провод не на уровне старта: бордюр и ровная земля не считаются.
      if ((!g.gbox && !g.gwire) || g.gbox === h.gbox || g.gbox?.bounce || Math.abs(g.y - h.y) < 0.28) continue;
      if (this.zoneAt(g.x, g.z) >= 0) continue;
      const lx = g.x, ly = g.y, lz = g.z; let c = Math.abs(da) * 4 + Math.abs(v - Math.max(1.3, h.speed)) * 0.22 + (ly < h.y ? 1.2 : 0);
      // Край ненадёжен: за точкой приземления должна оставаться та же поверхность.
      if (!g.gwire && Math.abs(this.w.support('cat', lx + sx * 0.22, lz + sz * 0.22, h.r, ly, 0.1, sup).y - ly) > 0.12) c += 1.5;
      if (c < cost) { cost = c; best = [sx * v, sz * v]; }
    }
    return best;
  }
  private fall(h: Hero, dt: number) {
    const wasG = h.ground; if (wasG) h.fallTop = h.y; else { h.air += dt; if (h.y > h.fallTop) h.fallTop = h.y; }
    const imp = this.w.move(h, dt);
    if (imp !== 0) {
      if (h.who === 'cat' && h.air > 0.12) this.pounceAt = this.time;
      h.jmp = false; const drop = h.fallTop - h.y; h.air = 0; if (drop > 1.5) h.nc = 0.9;
      if (imp < 0) this.ev({ t: 'sfx', id: 'boing', who: h.who }); else this.ev({ t: 'land', who: h.who, v: imp, drop });
      if (h.who === 'mira' && h.carry && this.ents.get(h.carry)?.o.fragile && drop > 1.7) { const e = this.ents.get(h.carry)!, it = this.items[h.carry]; it.s = 0; it.x = e.p[0]; it.y = e.p[1]; it.z = e.p[2]; h.carry = null; this.bubble('mira', '😮 🥧'); }
    }
    if (h.ground) h.air = 0;
  }
  private follow(h: Hero, L: Hero, dt: number) {
    if (h.state !== 'move' || h.mode === 'wait' || h.onPlate) { this.control(h, 0, 0, false, false, dt); return; }
    const dx = L.x - h.x, dz = L.z - h.z, d = Math.hypot(dx, dz); const high = L.y - h.y > 1.3;
    let mx = 0, mz = 0, jump = false;
    const narrow = h.ground && (h.gwire || !!h.gbox?.narrow);
    if (!narrow && d > (high ? 2.2 : 2.6)) { const k = d > 6 ? 1 : 0.6; mx = (dx / d) * k; mz = (dz / d) * k; }
    if (mx || mz) {
      const moved = Math.hypot(h.x - h.lastX, h.z - h.lastZ);
      if (moved < 0.012) { h.stuck += dt; if (h.ground && ((h.stuck * 10) | 0) % 8 === 3) jump = true; } else h.stuck = Math.max(0, h.stuck - dt * 2);
    } else if (!high) h.stuck = 0;
    if ((d > 25 || h.stuck > 4) && L.ground && L.y < 0.6 && L.y > -0.1 && !L.gbox?.mv) {
      const za = this.zoneAt(L.x, L.z), zb = this.zoneAt(h.x, h.z);
      if (za === zb) {
        let tx = L.x - Math.sin(L.yaw) * 1.3, tz = L.z - Math.cos(L.yaw) * 1.3;
        if (!this.w.free(h.who, tx, L.y, tz, h.r, h.h) || this.w.groundY(tx, tz) < 0 || this.zoneAt(tx, tz) !== za) { tx = L.x; tz = L.z; }
        h.x = tx; h.z = tz; h.y = L.y; h.vx = h.vy = h.vz = 0; h.stuck = 0; h.ground = true; h.gbox = null; this.ev({ t: 'poof', who: h.who });
      } else h.stuck = 0;
    }
    h.lastX = h.x; h.lastZ = h.z;
    this.control(h, mx, mz, jump, true, dt);
  }
  private respawn(h: Hero) {
    if (h.y > -0.25 && !(h.y > -1 && this.w.groundY(h.x, h.z) < -10)) return;
    if (h.y > -0.25) return;
    const water = this.w.groundY(h.x, h.z) > -10;
    h.x = h.safe[0]; h.y = h.safe[1]; h.z = h.safe[2]; h.vx = h.vy = h.vz = 0; h.prep=h.jb=0; h.aim=0; h.lock=false; h.short=h.jmp=false; h.state = 'move'; h.holdId = null; h.ground = true; h.gbox = null; h.fallTop = h.y;
    this.ev({ t: 'respawn', who: h.who, water });
  }
  private slow(h: Hero) {
    if (h.ground && h.state === 'move' && !h.gbox?.mv && !h.gwire && !h.gbox?.narrow && (h.gbox ? h.gbox.g === 'w' && !h.gbox.when && !h.gbox.bounce : true) && h.y >= 0) h.safe = [h.x, h.y, h.z];
    if (h.ground && h.y > 1.5) {
      const d = this.ds[this.w.districtAt(h.x, h.z) - 1]; if (!d) return;
      for (const b of d.blds) if (b.def.roofName && Math.abs(h.y - b.h) < 0.4 && h.x > b.x0 - 0.3 && h.x < b.x1 + 0.3 && h.z > b.z0 - 0.3 && h.z < b.z1 + 0.3) this.addRoof(b.def.roofName);
      for (const e of d.ents) if (e.t === 'roof' && Math.abs(h.y - e.p[1]) < 0.5 && Math.hypot(h.x - e.p[0], h.z - e.p[2]) < e.o.r) this.addRoof(e.o.name);
    }
  }
  private addRoof(n: string) { if (!this.roofs.has(n)) { this.roofs.add(n); this.dirty = true; this.ev({ t: 'roof', name: n, n: this.roofs.size }); } }

  tick(dt: number, inp: Input) {
    this.time += dt;
    if (inp.swap) { this.cancelAim(); this.active = this.active === 'mira' ? 'cat' : 'mira'; this.ev({ t: 'swap', who: this.active }); }
    if (inp.call) { const o = this.other; o.mode = o.mode === 'follow' ? 'wait' : 'follow'; this.ev({ t: 'call', mode: o.mode, who: o.who }); if (o.mode === 'follow' && o.state !== 'move' && o.state !== 'climb' && o.state !== 'mantle') { o.state = 'move'; o.holdId = null; } }
    if (this.flagsDirty) { this.w.refresh(this.flags); this.flagsDirty = false; }
    this.w.stepMovers(dt, this.flags);
    const a = this.cur, o = this.other;
    this.control(a, inp.mx, inp.mz, inp.jump, inp.jumpHeld, dt, !!inp.assist);
    this.follow(o, a, dt);
    // удержание и плиты
    const m = this.mira;
    for (const id of TRANSIENT) { const e = this.ents.get(id)!; if (e.t === 'hold') this.set(id, m.state === 'hold' && m.holdId === id); }
    this.mira.onPlate = this.cat.onPlate = false;
    for (const e of this.plates) {
      let on = false;
      for (const h of [this.mira, this.cat]) if ((e.who === 'any' || e.who === h.who) && Math.abs(h.y - e.p[1]) < 0.6 && (h.x - e.p[0]) ** 2 + (h.z - e.p[2]) ** 2 < 0.9) { on = true; h.onPlate = true; }
      if (e.o.sticky) { if (on && !this.flags[e.id]) { this.set(e.id); this.ev({ t: 'sfx', id: 'plate', at: e.id }); } } else { if (on !== !!this.flags[e.id]) this.ev({ t: 'sfx', id: 'plate', at: e.id }); this.set(e.id, on); }
    }
    this.auto(a); this.auto(o);
    this.findFocus(a);
    if (inp.act && a.state !== 'mantle') { if (a.state === 'hold' || a.state === 'sit' || a.state === 'sleep') { if (a.t > 0.3) { if (a.state === 'sit') a.y -= 0.5; a.state = 'move'; a.holdId = null; } } else this.act(a); }
    this.checkQuests();
    this.respawn(a); this.respawn(o);
    for (const bl of this.balls) {
      const b = bl.b;
      for (const h of [a, o]) { const dx = b.x - h.x, dz = b.z - h.z, d = Math.hypot(dx, dz); if (d < h.r + 0.3 && Math.abs(h.y - b.y) < 0.8 && h.speed > 0.5) { b.vx = (dx / (d || 1)) * (h.speed * 1.6 + 2); b.vz = (dz / (d || 1)) * (h.speed * 1.6 + 2); b.vy = 3; b.ground = false; this.ev({ t: 'sfx', id: 'kick' }); } }
      if (Math.abs(b.vx) + Math.abs(b.vz) + Math.abs(b.vy) > 0.05 || !b.ground) { const px = b.x, pz = b.z; this.w.move(b, dt); if (b.hit) { if (Math.abs(b.hnx) > 0.5) b.vx = -b.vx * 0.5; if (Math.abs(b.hnz) > 0.5) b.vz = -b.vz * 0.5; } const k = b.ground ? 1 - dt * 1.2 : 1; b.vx *= k; b.vz *= k; if (b.y < -0.3) { b.x = bl.e.p[0]; b.y = bl.e.p[1]; b.z = bl.e.p[2]; b.vx = b.vy = b.vz = 0; } void px; void pz; }
    }
    if (++this.tick8 % 8 === 0) {
      this.slow(a); this.slow(o);
      const d = this.w.districtAt(a.x, a.z); if (d && d !== this.district) { this.district = d; this.ev({ t: 'district', d }); this.ev({ t: 'save' }); }
      // подсказки: через 90 с без продвижения
      if (this.tracked) { this.hintT += dt * 8; const s = this.hintT > 150 ? 3 : this.hintT > 120 ? 2 : this.hintT > 90 ? 1 : 0; if (s !== this.hintStage) { this.hintStage = s; this.ev({ t: 'hint', stage: s }); } }
    }
  }
  /** Поездка на трамвае в открытый район. */
  canTravel(d: number) { return d === 1 || !!this.flags['open' + d]; }
  travel(d: number) {
    if (!this.canTravel(d)) return; const e = this.ents.get('tram' + d)!;
    this.mira.x = e.p[0]; this.mira.z = e.p[2] + 2.2; this.cat.x = e.p[0] + 1; this.cat.z = e.p[2] + 2.6;
    for (const h of [this.mira, this.cat]) { h.y = 0; h.vx = h.vy = h.vz = 0; h.prep=h.jb=0; h.aim=0; h.lock=false; h.short=h.jmp=false; h.state = 'move'; h.holdId = null; h.ground = true; h.gbox = null; h.safe = [h.x, 0, h.z]; h.mode = 'follow'; }
    this.ev({ t: 'travel', d });
  }

  // ---------- сохранение ----------
  serialize(): SaveData {
    const hv = (h: Hero) => [h.x, h.y, h.z, h.yaw].map((v) => Math.round(v * 100) / 100);
    const st = (h: Hero) => (h.state === 'move' && h.ground && !h.gbox?.mv ? hv(h) : [...h.safe, h.yaw].map((v) => Math.round(v * 100) / 100));
    const items: SaveData['items'] = {}; for (const id in this.items) { const it = this.items[id]; if (it.s) items[id] = [it.s === 2 ? 1 : it.s, ...(it.s === 2 ? [this.mira.safe[0], this.mira.safe[1], this.mira.safe[2]] : [it.x, it.y, it.z])] as any; }
    const mv: Record<string, number> = {}; for (const m of this.w.movers) if (!m.m.circle && !m.m.loop && m.t > 0 && !TRANSIENT.has(m.m.when)) mv[m.m.id] = 1;
    return { v: SAVE_VERSION, flags: Object.keys(this.flags).filter((f) => this.flags[f] && !TRANSIENT.has(f)), q: { ...this.qs }, items, got: [...this.got], roofs: [...this.roofs], outfits: [...this.outfits], wear: { ...this.wear },
      heroes: [st(this.mira), st(this.cat)], safe: [this.mira.safe, this.cat.safe], active: this.active === 'mira' ? 0 : 1, modes: [this.mira.mode, this.cat.mode], tod: this.tod, time: Math.round(this.time), mv, spirit: [this.spiritIdx, this.spiritFound], pct: this.percent(), d: this.district, fe: this.feathers };
  }
  load(s: SaveData) {
    this.flags = {}; for (const f of s.flags) this.flags[f] = true;
    for (const q of QUESTS) { const v = s.q[q.id]; this.qs[q.id] = typeof v === 'number' && v >= -2 && v < q.steps.length ? v : -2; }
    for (const id in this.items) { const e = this.ents.get(id)!; const v = s.items[id]; this.items[id] = v ? { s: v[0] as any, x: v[1], y: v[2], z: v[3] } : { s: 0, x: e.p[0], y: e.p[1], z: e.p[2] }; }
    this.got = new Set(s.got.filter((id) => this.ents.has(id))); this.counts = {};
    for (const id of this.got) { const e = this.ents.get(id)!; const g = e.o.grp ?? e.t; this.counts[g] = (this.counts[g] ?? 0) + 1; }
    this.roofs = new Set(s.roofs); this.outfits = new Set(s.outfits); this.wear = { ...s.wear };
    const put = (h: Hero, v: number[], sf: number[]) => { h.x = v[0]; h.y = v[1]; h.z = v[2]; h.yaw = v[3] ?? 0; h.vx = h.vy = h.vz = 0; h.prep=h.jb=0; h.aim=0; h.lock=false; h.short=h.jmp=false; h.state = 'move'; h.holdId = null; h.carry = null; h.ground = true; h.gbox = null; h.safe = [sf[0], sf[1], sf[2]]; h.fallTop = h.y; h.stuck = 0; };
    put(this.mira, s.heroes[0], s.safe[0]); put(this.cat, s.heroes[1], s.safe[1]);
    this.mira.mode = s.modes?.[0] === 'wait' ? 'wait' : 'follow'; this.cat.mode = s.modes?.[1] === 'wait' ? 'wait' : 'follow';
    this.active = s.active ? 'cat' : 'mira'; this.tod = s.tod as Tod; this.time = s.time; this.spiritIdx = s.spirit?.[0] ?? 0; this.spiritFound = s.spirit?.[1] ?? 0; this.feathers = s.fe ?? 0;
    this.tracked = MAIN.find((m) => this.qs[m] >= 0) ?? QUESTS.find((q) => this.qs[q.id] >= 0)?.id ?? '';
    this.w.refresh(this.flags);
    for (const m of this.w.movers) { m.t = s.mv[m.m.id] || (!m.m.circle && !m.m.loop && evalExpr(m.m.when, this.flags)) ? 1 : 0; }
    this.w.stepMovers(0, this.flags);
    // На прежней свободной площадке в старой записи мог появиться новый дом.
    // Не трогаем доступные позиции, в том числе на высоте и внутри комнат.
    for(const h of [this.mira,this.cat]){
      if(this.w.free(h.who,h.x,h.y,h.z,h.r,h.h))continue;
      const region=this.w.districtAt(h.x,h.z);
      search: for(let i=1;i<=48;i++)for(let j=0;j<24;j++){
        const x=h.x+i*.33*Math.sin(j*Math.PI/12),z=h.z+i*.33*Math.cos(j*Math.PI/12);
        if(this.w.districtAt(x,z)!==region||this.w.groundY(x,z)<0)continue;
        if(!this.w.free(h.who,x,0,z,h.r,h.h))continue;
        h.x=x;h.y=0;h.z=z;h.safe=[x,0,z];h.fallTop=0;break search;
      }
    }
    this.district = this.w.districtAt(this.cur.x, this.cur.z) || 1; this.hintT = 0; this.hintStage = 0; this.events.length = 0; this.dirty = false; this.flagsDirty = true;
  }
}
export { CUTSCENES };
