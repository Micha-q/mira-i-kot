// «Одевает» районы: расставляет уличные мелочи, деревья, припаркованные машины, вещи у стен и на крышах.
// Всё, с чем можно столкнуться, попадает в solids. Места, где проходит сюжет, остаются свободными.
import { CELL, N, type Bay, type Bld, type District, type FacadeSide, type GDet, type Plan, type Side, type Solid, type V3 } from './defs';
import {addShape} from './shapes';
import { GROUPS } from './groups';
import { rng, sideInfo } from './layout';

/** Размер столкновения: [ширина, высота, длина, поверхность]. Нет записи — предмет только для красоты. */
export const DCOL: Record<string, [number, number, number, string?]> = {
  antenna:[.095,2.6,.095,'metal'], dish:[.68,1.18,.4,'metal'], laundry:[3.6,2.42,.06,'cloth'],
  stall:[1.76,.9,.82,'wood'],bush:[.74,.64,.74],
  pot: [0.5, 0.55, 0.5, 'stone'], planter: [1.7, 0.5, 0.55, 'wood'], acunit: [0.95, 0.72, 0.45, 'metal'], bike: [0.48, 0.97, 1.64, 'metal'], scooter: [0.6, 1.05, 1.6, 'metal'],
  vend: [1.05, 1.9, 0.8, 'metal'], crates: [0.85, 0.8, 0.85, 'wood'], bin: [0.6, 0.9, 0.6, 'metal'], mailbox: [0.5, 1.2, 0.45, 'metal'], aframe: [0.65, 0.95, 0.55, 'wood'],
  bench: [2.0, 0.5, 0.7, 'wood'], cone: [0.36, 0.6, 0.36], bollard: [0.26, 0.8, 0.26, 'stone'], hydrant: [0.42, 0.75, 0.42, 'metal'], tires: [0.75, 0.62, 0.75], barrel: [0.72, 0.95, 0.72, 'metal'],
  tree: [0.55, 5, 0.55, 'wood'], rock: [1, 0.62, 0.9, 'stone'], upole: [0.34, 8, 0.34, 'wood'], slamp: [0.3, 4.6, 0.3, 'metal'], signpost: [0.22, 2.4, 0.22, 'metal'], tlight: [0.36, 3.8, 0.36, 'metal'],
  island: [3.0, 0.5, 3.0, 'stone'], cafe: [1.5, 0.78, 1.5, 'wood'], stand: [1.7, 0.9, 0.8, 'wood'], capsule: [0.62, 1.35, 0.62, 'metal'], kiosk: [1.9, 2.7, 2.1, 'metal'], dumpster: [2.45, 1.5, 1.45, 'metal'],
  wtower: [2.5, 4.0, 2.6, 'wood'], roofac: [1.3, 0.9, 0.9, 'metal'], vent: [0.7, 0.75, 0.7, 'metal'], skylight: [1.7, 0.4, 1.7, 'metal'], rooftank: [1.3, 1.5, 1.3, 'metal'], hut: [2.2, 2.2, 2.2, 'stone'],
  phone: [1.15, 2.5, 1.15, 'metal'], newsbox: [0.72, 1.15, 0.72, 'metal'], meter: [0.3, 1.4, 0.3, 'metal'], ebox: [1.0, 1.4, 0.9, 'metal'], barrelpl: [0.8, 0.75, 0.8, 'wood'], sclock: [0.6, 4, 0.6, 'metal'], bikerack: [2.0, 0.6, 0.45, 'metal'],
  lwall: [2.9, 1.15, 0.24, 'stone'], rail: [2.9, 0.95, 0.12, 'metal'], hedge: [2.9, 0.8, 0.6], pole2: [0.2, 2.6, 0.2, 'metal'], stool: [0.4, 0.5, 0.4, 'wood'], pump: [0.5, 1.2, 0.5, 'metal'],
};
/** Машины для парковки: [модель, ширина, высота, длина]. */
/** Машины: название, ширина, высота, длина. По этим же размерам их рисует src/gfx/cars.ts. */
export const CARS: [string, number, number, number][] = [['kei', 1.48, 1.7, 3.4], ['hatch', 1.62, 1.48, 3.7], ['sedan', 1.68, 1.42, 4.3], ['truck', 1.48, 1.75, 3.4], ['van', 1.72, 1.95, 4.4], ['taxi', 1.68, 1.42, 4.3], ['retro', 1.56, 1.45, 3.5], ['wagon', 1.66, 1.5, 4.2]];
export const CAR_COLS = [0xe8584a, 0x4f9fe0, 0xf5f1e6, 0xf2c14a, 0x6cc48a, 0x9a8fe0, 0xf29a6a, 0x58c4c8, 0xdfe4ea, 0x3d4a5c, 0xf2a0b8];

/** Готовые дома для застройки между сюжетными зданиями: название, ширина фасада, высота, глубина (метры, до подгонки). Сами модели лежат в public/kit.glb. */
export const HOUSES: [string, number, number, number][] = [['house0', 7.97, 10, 8.4], ['house1', 11.2, 10, 8.69], ['house2', 7.95, 10, 6.71], ['house3', 6.53, 10, 4.89], ['house4', 8.71, 10, 6.11], ['house5', 7.71, 10, 7.62], ['house6', 7.91, 10, 6.09], ['house7', 8.44, 10, 9.46], ['house8', 12.17, 10, 10.24], ['house10', 15.09, 10, 10.23], ['house11', 10.14, 10, 7.82], ['house12', 9.32, 10, 9.78], ['house13', 10.01, 10, 7.38], ['house14', 5.51, 10, 6.74], ['house15', 6.39, 10, 6.97]];
const SIDES: Side[] = ['S', 'E', 'N', 'W'];
/** Улица в поперечнике, метры от внешнего края дороги: ряд домов, бордюр, стенка там, где домов нет, столбы, белая линия, середина стоящей машины. */
// Единая ось для домов, тротуаров, парковок и карты, непрерывная между районами.
export function bend(u:number,e:number){
  return 1.68*Math.sin(u*.083+e*.047)+.69*Math.sin(u*.162-e*.064)+.38*Math.sin(u*.221+e*.017);
}
export const BAND_IN = 0.3, BAND_OUT = 6.2, KERB = 6.45, WALL_AT = 6.05, POLE_AT = 6.95, EDGE_LINE = 7.2, CAR_AT = 7.9;

/** План фасада: где двери, витрины и окна. Один и тот же для картинки и для расстановки вещей. */
export function facadePlan(b: Bld, d: District, bAt: (x: number, z: number) => boolean): Plan {
  const r = rng(b.seed * 31 + 7); const bd = b.def; const style = bd.style ?? d.def.style ?? 'house'; const roof = bd.roof ?? (style === 'old' ? 'gable' : 'flat');
  const y0 = bd.hollow && bd.hollow !== true ? (bd.hollow as number) : 0; const nf = Math.max(1, Math.round((b.h - y0 - 0.6) / 3)); const fh = (b.h - y0 - 0.5) / nf;
  const open = (s: Side) => { const si = sideInfo(b, s); return !bAt(si.x + si.nx * 0.6, si.z + si.nz * 0.6); };
  let di = (r() * 4) | 0; const fr = (b as any).front as Side | undefined; if (fr && open(fr)) di = SIDES.indexOf(fr); for (let k = 0; k < 4 && !open(SIDES[di]); k++) di = (di + 1) % 4; const doorSide = SIDES[di];
  const sides: FacadeSide[] = SIDES.map((side) => {
    const si = sideInfo(b, side); const L = si.len; const bays: Bay[] = []; const op = open(side);
    if (!op || style === 'container' || b.h < 1.5) return { side, len: L, bays, open: op };
    if (style === 'garage') { if (side === 'S' || side === 'N') { const n = Math.max(1, Math.floor(L / 3.6)); for (let i = 0; i < n; i++) bays.push({ t: -L / 2 + (L / n) * (i + 0.5), w: L / n, kind: 'garage', f: [0] }); } return { side, len: L, bays, open: op }; }
    const n = style === 'tower' ? 1 : Math.max(1, Math.floor((L - 0.8) / 2.7)); const sp = L / n; const di2 = n >> 1; const plain = style === 'tower' || style === 'ware' || style === 'kiosk' || style === 'plain' || !!bd.hollow;
    for (let i = 0; i < n; i++) {
      const t = -L / 2 + sp * (i + 0.5); const isDoor = side === doorSide && i === di2 && !bd.hollow; const f: number[] = [];
      for (let fl = 0; fl < nf; fl++) { const k = r(); let c = 0; if (!plain) { if (fl > 0 && sp >= 2.4 && k < (style === 'panel' ? 0.4 : 0.26)) c = 1; else if (k < 0.44) c = 2; else if (k < 0.56) c = 3; else if (k < 0.64) c = 4; else if (k < 0.73 && (style === 'old' || style === 'house')) c = 5; else if (k < 0.79 && n > 2) c = 6; else if (k < 0.87 && sp > 2.6) c = 7; } if (c === 1 && fl >= 3 && (fl + i) % 2) c = 0; f.push(c); }
      bays.push({ t, w: sp, kind: isDoor ? 'door' : style === 'shop' || style === 'kiosk' || (bd.shopG && side === doorSide && sp >= 2.2 && !plain) ? 'shop' : 'win', f });
    }
    // фасад, заданный вручную: по нему проложены маршруты наверх
    const fa = bd.fac?.[side]; if (fa) bays.forEach((bay, i) => { for (let fl = 0; fl < nf; fl++) { const ch = fa[fl]?.[i]; if (ch === undefined || ch === ' ') continue; if (ch === 'd' || ch === 's' || ch === 'w') { if (fl === 0) bay.kind = ch === 'd' ? 'door' : ch === 's' ? 'shop' : 'win'; continue; } bay.f[fl] = Number(ch); } });
    return { side, len: L, bays, open: op };
  });
  return { style, roof, nf, fh, y0, sides, doorSide, sign: (r() * 1000) | 0, lock: !!bd.fac };
}

const b64 = (s: string): Uint8Array => { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
const G = 0.5, GN = (CELL * N) / G;

class Occ {
  a = new Uint8Array(GN * GN);
  constructor(public ox: number, public oz: number) {}
  mark(x0: number, z0: number, x1: number, z1: number, bit: number) { const a0 = Math.max(0, Math.floor((x0 - this.ox) / G)), a1 = Math.min(GN - 1, Math.floor((x1 - this.ox) / G)), b0 = Math.max(0, Math.floor((z0 - this.oz) / G)), b1 = Math.min(GN - 1, Math.floor((z1 - this.oz) / G)); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) this.a[j * GN + i] |= bit; }
  test(x0: number, z0: number, x1: number, z1: number, mask: number): boolean { if (x0 < this.ox + 0.3 || z0 < this.oz + 0.3 || x1 > this.ox + CELL * N - 0.3 || z1 > this.oz + CELL * N - 0.3) return true; const a0 = Math.floor((x0 - this.ox) / G), a1 = Math.floor((x1 - this.ox) / G), b0 = Math.floor((z0 - this.oz) / G), b1 = Math.floor((z1 - this.oz) / G); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) if (this.a[j * GN + i] & mask) return true; return false; }
  /** Повёрнутый прямоугольник: f получает номер каждой клетки сетки, центр которой лежит внутри. */
  private each(cx: number, cz: number, w: number, l: number, ang: number, pad: number, f: (i: number) => boolean | void): boolean {
    const c = Math.cos(ang), s = Math.sin(ang), hw = w / 2 + pad, hl = l / 2 + pad, ex = Math.abs(c) * hw + Math.abs(s) * hl, ez = Math.abs(s) * hw + Math.abs(c) * hl;
    const a0 = Math.max(0, Math.floor((cx - ex - this.ox) / G)), a1 = Math.min(GN - 1, Math.floor((cx + ex - this.ox) / G)), b0 = Math.max(0, Math.floor((cz - ez - this.oz) / G)), b1 = Math.min(GN - 1, Math.floor((cz + ez - this.oz) / G));
    for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const dx = this.ox + (i + 0.5) * G - cx, dz = this.oz + (j + 0.5) * G - cz; if (Math.abs(dx * c - dz * s) <= hw && Math.abs(dx * s + dz * c) <= hl && f(j * GN + i)) return true; }
    return false;
  }
  markR(cx: number, cz: number, w: number, l: number, ang: number, pad: number, bit: number) { this.each(cx, cz, w, l, ang, pad, (i) => { this.a[i] |= bit; }); }
  testR(cx: number, cz: number, w: number, l: number, ang: number, pad: number, mask: number): boolean { return this.each(cx, cz, w, l, ang, pad, (i) => (this.a[i] & mask) !== 0); }
  disc(x: number, z: number, rx: number, rz: number, bit: number) { const a0 = Math.max(0, Math.floor((x - rx - this.ox) / G)), a1 = Math.min(GN - 1, Math.floor((x + rx - this.ox) / G)), b0 = Math.max(0, Math.floor((z - rz - this.oz) / G)), b1 = Math.min(GN - 1, Math.floor((z + rz - this.oz) / G)); for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) { const u = (this.ox + (i + 0.5) * G - x) / rx, v = (this.oz + (j + 0.5) * G - z) / rz; if (u * u + v * v <= 1) this.a[j * GN + i] |= bit; } }
  line(ax: number, az: number, bx: number, bz: number, w: number, bit: number) { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.4)); for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; this.mark(x - w, z - w, x + w, z + w, bit); } }
}

/** Новые детали первого этажа обычных домов (рисует src/gfx/facade.ts, ставит groundSet ниже). */
export const GD_KINDS = ['grille', 'well', 'board', 'tap', 'feeder', 'cellar', 'rail', 'milk', 'saucer'] as const;
/** Что видно на первом этаже дома: виды деталей без повторов. По этому списку проверяется «у первого этажа 5+ деталей». */
export function groundKinds(b: Bld): string[] {
  const plan = b.plan, out = new Set<string>(); if (!plan || plan.y0 !== 0) return [];
  const NAME: Record<number, string> = { 3: 'flowerbox', 4: 'awning', 5: 'shutters', 7: 'widewin' };
  for (const fs of plan.sides) { if (!fs.open || !fs.bays.length) continue; if (fs.len > 3) out.add('plinth'); if (fs.side === plan.doorSide && fs.len > 4.2) out.add('plaque');
    for (const bay of fs.bays) { if (bay.kind === 'door') { out.add('steps'); out.add('canopy'); if (plan.look) { out.add('mailbox'); out.add('bell'); } } else if (bay.kind === 'shop') out.add('showcase'); else if (bay.kind === 'win') { const c = bay.f[0] ?? 0; if (NAME[c]) out.add(NAME[c]); if (plan.look && !fs.gd?.some((e) => e.k === 'well' && e.t === bay.t)) out.add('vent'); } }
    for (const e of fs.gd ?? []) out.add(e.k); }
  return [...out];
}
/** clear — маска пройденных тестовым игроком клеток (1 м), по районам, в base64. */
interface PSpec { k: 'lane' | 'square' | 'park'; pts: [number, number][]; w: number; r?: number; rz?: number; n?: number; ph?: number; sides?: number; from?: number; st?: string[]; name?: string }
const arc = (cx: number, cz: number, r: number, a0: number, a1: number, n = 10): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cx + r * Math.cos(a), cz + r * Math.sin(a)] as [number, number]; });
/** Места района в его собственных координатах. Район 1: путь от дома Миры к главной улице и дальше к фонтану. */
export const PLACES: Record<number, PSpec[]> = {
  1: [
    { k: 'lane', name: 'Переулок от дома', pts: [[37, 46.2], [69, 46.2]], w: 4.4 },
    { k: 'lane', name: 'Косой переулок', pts: [[50, 46.8], [58, 50.5], [64, 53.6], [70.5, 58.5], [98.5, 86.5]], w: 4.6 },
    { k: 'square', name: 'Малая площадь', pts: [[100, 100]], w: 0, r: 11.5, n: 8, ph: 0, st: ['shop', 'house', 'shop', 'old'] },
    { k: 'lane', name: 'Спуск к фонтану', pts: [[100, 113], [89, 128.5]], w: 4.2 },
    { k: 'park', name: 'Сквер у гаражей', pts: [[45, 141]], w: 0, r: 9.6, rz: 6.6 },
    { k: 'lane', name: 'Подкова', pts: arc(60, 163, 17.5, 158, 22, 12), w: 4.4 },
    { k: 'lane', name: 'Проезд к голубятне', pts: [[146, 86], [146, 57]], w: 4.4 },
    { k: 'square', name: 'Площадь у голубятни', pts: [[148.5, 43.5]], w: 0, r: 8, n: 8, ph: 0 },
    { k: 'lane', name: 'Кривой переулок', pts: [[136, 114], [140.5, 124], [139, 137], [143, 149], [141, 164]], w: 4.2 },
  ],
  // Рынок: мясной ряд вдоль главной улицы, дуга точильщиков, весовая площадь со спуском
  2: [
    { k: 'lane', name: 'Мясной ряд', pts: [[75.5, 14], [77.5, 36], [74.5, 60], [76.5, 86]], w: 4.4, st: ['shop', 'old', 'shop', 'house'] },
    { k: 'lane', name: 'Дуга точильщиков', pts: arc(123, 150, 12.5, 20, 160, 10), w: 4.2 },
    { k: 'square', name: 'Весовая площадь', pts: [[176, 173]], w: 0, r: 8, n: 8, ph: 0, st: ['shop', 'old', 'shop', 'house'] },
    { k: 'lane', name: 'Весовой переулок', pts: [[166.5, 176], [150, 181], [134, 177]], w: 4.2 },
    { k: 'park', name: 'Сквер у пекарни', pts: [[181, 27]], w: 0, r: 7.5, rz: 9.5 },
  ],
  // Парк и канал: домов мало, поэтому две рощи, площадь у моста и три тропы с домиками
  3: [
    { k: 'park', name: 'Липовая роща', pts: [[152, 32]], w: 0, r: 10, rz: 7 },
    { k: 'park', name: 'Сквер у лодочной станции', pts: [[32, 138]], w: 0, r: 9, rz: 6.5 },
    { k: 'square', name: 'Площадь у моста', pts: [[100, 101]], w: 0, r: 9.5, n: 8, ph: 0 },
    { k: 'lane', name: 'Лодочный переулок', pts: [[24, 116], [44, 122], [62, 118], [84, 124]], w: 4.2 },
    { k: 'lane', name: 'Тропа садовников', pts: [[102, 43], [116, 35.5], [136, 34]], w: 4.2 },
    { k: 'lane', name: 'Набережный спуск', pts: [[118, 113], [127, 148], [121, 178]], w: 4.2 },
  ],
  // Порт: якорная площадь с двумя подходами, дуга сетей, проход такелажников и сквер
  4: [
    { k: 'square', name: 'Якорная площадь', pts: [[58, 58]], w: 0, r: 9, n: 8, ph: 0, st: ['shop', 'old', 'house', 'old'] },
    { k: 'lane', name: 'Канатный переулок', pts: [[14, 50], [36, 47], [48.5, 54]], w: 4.4 },
    { k: 'lane', name: 'Бочарный спуск', pts: [[64.5, 65], [74, 76], [86, 82]], w: 4.2 },
    { k: 'lane', name: 'Дуга сетей', pts: arc(62, 34, 15, 195, 345, 10), w: 4.2 },
    { k: 'lane', name: 'Проход такелажников', pts: [[176, 14], [181, 40], [176, 62], [183, 78]], w: 4.2 },
    { k: 'park', name: 'Сквер моряков', pts: [[179, 122]], w: 0, r: 7.5, rz: 9 },
  ],
  // Старый город: кривые проходы между старыми домами, колодезная площадь, подкова у стены
  5: [
    { k: 'lane', name: 'Кривоколенный проход', pts: [[41, 98], [56, 88], [72, 92], [87, 80]], w: 4.2, st: ['old', 'old', 'house', 'shop'] },
    { k: 'square', name: 'Колодезная площадь', pts: [[55, 49]], w: 0, r: 7, n: 8, ph: 0, st: ['old', 'shop', 'old', 'house'] },
    { k: 'lane', name: 'Часовой переулок', pts: [[136, 114], [139, 134], [134, 152], [138, 168]], w: 4.2, st: ['old', 'old', 'house', 'shop'] },
    { k: 'lane', name: 'Подкова у стены', pts: arc(183, 140, 12, 100, 260, 10), w: 4.2, st: ['old', 'house', 'old'] },
    { k: 'lane', name: 'Стенной проход', pts: [[49, 112], [47, 134], [51, 150], [48, 166]], w: 4.2, st: ['old', 'old', 'house'] },
    { k: 'park', name: 'Сквер звонаря', pts: [[104, 181]], w: 0, r: 10, rz: 6 },
  ],
};
export function dressWorld(ds: District[], clear: Record<number, string> = {}) {
  const cellAt = (x: number, z: number): string => { for (const d of ds) { const lx = x - d.def.ox, lz = z - d.def.oz; if (lx >= 0 && lz >= 0 && lx < CELL * N && lz < CELL * N) return d.cells[Math.floor(lz / CELL)][Math.floor(lx / CELL)]; } return ' '; };
  for (const d of ds) dress(d, cellAt, clear[d.def.id]);
}

function dress(d: District, cellAt: (x: number, z: number) => string, clear?: string) {
  const { ox, oz } = d.def; const occ = new Occ(ox, oz); const r = rng(d.def.seed * 977 + 5); const out = d.decor; const pick = <T,>(a: T[]): T => a[(r() * a.length) | 0];
  // Пешеходные улочки идут сквозь сады, не затрагивая берега и сюжетные площадки.
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    if(d.cells[j][i]!==','||d.def.map[j][i]!==',')continue;
    const canal=d.def.id===3;
    const lane=Math.round(5+1.7*Math.sin(i*.58));
    if(canal && (j===5 || j===8 || j===lane+9 || (j===13 && Math.abs(i-5)<=1)))d.cells[j][i]=':';
    else if((canal && ((i+j*2)%5!==0 && (i+2*j)%7!==0)) ||
      (!canal && (i*3+j*7)%9<(d.def.id===1 && (i<8||i>12||j>10)?7:4))) d.cells[j][i]='.';
  }
  // Дома по краю района: часть из них вырастает до пяти–восьми этажей, силуэт города перестаёт быть ровным забором.
  // Дом, на крыше или у стен которого идёт сюжет, остаётся прежним.
  for (const b of d.blds) {
    if (b.name || b.def.hollow || b.def.style) continue;
    const edge = b.x0 < ox + CELL || b.z0 < oz + CELL || b.x1 > ox + CELL * (N - 1) || b.z1 > oz + CELL * (N - 1); if (!edge) continue;
    const near = (x: number, z: number, m: number) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
    if (d.ents.some((e) => e.t !== 'walker' && e.t !== 'prop' && e.p[1] > 2.5 && near(e.p[0], e.p[2], 9)) || d.climbs.some((c) => near(c.x, c.z, 6)) || d.wires.some((w) => near(w.a[0], w.a[2], 6) || near(w.b[0], w.b[2], 6))) continue;
    const k = rng(b.seed * 43 + 9)(); if (k < 0.18) continue;
    const nfl = k < 0.45 ? 5 : k < 0.7 ? 6 : k < 0.88 ? 7 : 8, h = nfl * 3 + 0.7;
    const sol = d.solids.find((q) => q.vis === 'bld' && Math.abs(q.x - (b.x0 + b.x1) / 2) < 0.01 && Math.abs(q.z - (b.z0 + b.z1) / 2) < 0.01 && Math.abs(q.sy - b.h) < 0.01); if (!sol) continue;
    sol.sy = h; sol.y = h / 2; b.h = h; b.def = { ...b.def, h };
  }
  // --- что уже занято ---
  for (const s of d.solids) { if (s.y - s.sy / 2 > 3.4) continue; occ.mark(s.x - s.sx / 2 - 0.25, s.z - s.sz / 2 - 0.25, s.x + s.sx / 2 + 0.25, s.z + s.sz / 2 + 0.25, 1); }
  const keep = (x: number, z: number, rad: number) => occ.mark(x - rad, z - rad, x + rad, z + rad, 2);
  for (const k of d.keeps ?? []) occ.mark(k[0], k[1], k[2], k[3], 3);
  for (const e of d.ents) {
    if (e.t === 'walker') { const p = (e.o.path as number[][]).map((q) => [q[0] + ox, q[1] + oz]); for (let i = 0; i + 1 < p.length; i++) occ.line(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], 0.9, 2); continue; }
    if (e.t === 'prop') { keep(e.p[0], e.p[2], 0.8); continue; }
    keep(e.p[0], e.p[2], e.t === 'spark' || e.t === 'pick' ? 1.6 : 2.6);
    if (e.o.toW) { const q = e.o.toW as V3; keep(q[0], q[2], 1.8); occ.line(e.p[0], e.p[2], q[0], q[2], 1.0, 2); }
    if (e.o.ptsW) for (const q of e.o.ptsW as V3[]) keep(q[0], q[2], 1.2);
  }
  for (const c of d.climbs) { keep(c.x, c.z, 1.2); keep(c.x + c.nx * 1.3, c.z + c.nz * 1.3, 1.5); }
  for (const w of d.wires) { keep(w.a[0], w.a[2], 1.2); keep(w.b[0], w.b[2], 1.2); }
  for (const w of d.wires) occ.line(w.a[0], w.a[2], w.b[0], w.b[2], 1.1, 4); // под проводами новых домов нет
  for (const z of d.zones) occ.mark(z.x0 - 1.5, z.z0 - 1.5, z.x1 + 1.5, z.z1 + 1.5, 2);
  for (const m of d.movers) { if (m.circle) { keep(m.circle.c[0], m.circle.c[2], m.circle.r + 2.5); continue; } const w = Math.max(m.s[0], m.s[2]) / 2 + 1.2; occ.line(m.a[0], m.a[2], m.b[0], m.b[2], w, 2); }
  for(const b of d.blds)if(b.name==='J'){
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
    occ.mark(x-13,z-4.4,x+7.8,z+5.1,2);
  }
  if (d.def.id === 1) keep(30, 31, 4);
  for (let i = 0; i < occ.a.length; i++) if (occ.a[i] & 2) occ.a[i] |= 16; // бит 16: сюжетные места без широкой полосы маршрута, бит 8: сам маршрут (для наполнения квартала)
  if (clear) { const bits = b64(clear); const M = CELL * N; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) if (bits[(j * M + i) >> 3] & (1 << ((j * M + i) & 7))) { occ.mark(ox + i - 0.7, oz + j - 0.7, ox + i + 1.7, oz + j + 1.7, 2); occ.mark(ox + i - 0.3, oz + j - 0.3, ox + i + 1.3, oz + j + 1.3, 8); } }

  const solid = (x: number, y: number, z: number, sx: number, sy: number, sz: number, surf?: string) => d.solids.push({ x, y: y + sy / 2, z, sx, sy, sz, g: 'w', vis: 'none', surf: surf ?? 'wood' });
  /** Поставить предмет. Возвращает true, если место нашлось. */
  const put = (k: string, x: number, z: number, yaw: number, o: { v?: number; col?: number; y?: number; size?: [number, number, number, string?]; soft?: boolean; s?: number; to?: V3; off?: [number, number] } = {}): boolean => {
    const car=k==='car'?CARS[(o.v??0)%CARS.length]:null;
    const cs:typeof o.size = car?[car[1],car[2],car[3],'metal']:o.size ?? DCOL[k]; const y = o.y ?? 0; const sw = Math.abs(Math.sin(yaw)) > 0.7;
    if (cs && !o.soft) {
      const sx = (sw ? cs[2] : cs[0]) * (o.s ?? 1), sz = (sw ? cs[0] : cs[2]) * (o.s ?? 1);
      if (y < 0.5) { const m = o.off ? 0.02 : 0.2, tx = o.off ? o.off[0] : 0, tz = o.off ? o.off[1] : 0; if (occ.test(x - sx / 2 - m + tx, z - sz / 2 - m + tz, x + sx / 2 + m + tx, z + sz / 2 + m + tz, 3)) return false; occ.mark(x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2, 1); }
      if(k==='stall'){
        solid(x,2.18,z,sw?1.08:1.98,.09,sw?1.98:1.08,'cloth');
        for(const u of [-.77,.77])solid(x+Math.cos(yaw)*u-.32*Math.sin(yaw),.8,z-Math.sin(yaw)*u-.32*Math.cos(yaw),.075,1.4,.075,'wood');
      }
      if(k==='crates' && o.v===undefined)o.v=(r()*1000)|0; // число ящиков в штабеле нужно столкновению раньше, чем картинке
      addShape(d.solids,k,x,y,z,yaw,[sw?sz:sx,cs[1]*(o.s??1),sw?sx:sz,cs[3]],car?.[0],undefined,o.v);
    } else if (y < 0.5) { const h = cs ? Math.max(cs[0], cs[2]) / 2 : 0.3; if (occ.test(x - h, z - h, x + h, z + h, 1)) return false; }
    const variant=car && Math.sin(x*13.8+z*8.1)>0?8:0;
    out.push({ k, x, y, z, yaw, v: variant+(o.v ?? ((r() * 1000) | 0)), col: o.col, to: o.to, s: o.s }); return true;
  };
  const cell = (c: number, rr: number) => (c >= 0 && rr >= 0 && c < N && rr < N ? d.cells[rr][c] : cellAt(ox + c * CELL + 5, oz + rr * CELL + 5));
  const bAt = (x: number, z: number) => d.blds.some((o) => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) || cellAt(x, z) === ' ';

  // --- дополнительные домики: город тесный, с узкими проходами между стенами ---
  const FILL: Record<number, [number, string[]]> = { 1: [1, ['house', 'old', 'house', 'shop', 'garage']], 2: [0.9, ['shop', 'shop', 'house', 'house']], 3: [0.96, ['house', 'old', 'shop', 'old', 'kiosk']], 4: [0.78, ['ware', 'garage', 'house', 'shop']], 5: [0.92, ['old', 'old', 'old', 'shop']] };
  const FCOL = [0xf3e3c8, 0xe9d2bd, 0xd9e3e6, 0xf0c9b0, 0xe3e9d0, 0xcfd8e2, 0xf5ecd8, 0xd7c3ad, 0xe6b8a8, 0xc9d9c2, 0xb9c7d6, 0xf2d6a2, 0xd9a48a, 0xbfb5a8];
  const FROOF = [0x7d726b, 0xa85a48, 0x5f7a8a, 0x8c6a55, 0x4f6a5a, 0x6a6f80, 0xb8553e];
  const filled = new Set<number>(); const [fp, fst] = FILL[d.def.id] ?? [0.5, ['house']];
  const high = d.ents.filter((e) => e.p[1] > 2.5);
  /** Высокий дом не ставится рядом с тем, что лежит на крышах: прыжки между крышами остаются прежними. */
  const canTall = (x: number, z: number) => !high.some((e) => Math.hypot(e.p[0] - x, e.p[2] - z) < 14) && !d.climbs.some((c) => Math.hypot(c.x - x, c.z - z) < 9);
  const TALL_SHARE = 0.52;
  /** Высокий дом не встаёт над проводом, по которому ходит кот, и вплотную к сюжетному дому. */
  const tallFree = (x: number, z: number, rad: number) => !d.wires.some((w) => { const ax = w.a[0], az = w.a[2], bx = w.b[0] - ax, bz = w.b[2] - az, L2 = bx * bx + bz * bz || 1, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / L2)); return Math.hypot(ax + bx * t - x, az + bz * t - z) < rad + 6; });
  const freeB = (x0: number, z0: number, x1: number, z1: number, m: number) => !occ.test(x0 - m, z0 - m, x1 + m, z1 + m, 7);
  const addBld = (x0: number, z0: number, x1: number, z1: number, style: string, cr: () => number, seed: number, front?: Side, ex?: { angle: number }): Bld => {
    const cx=(x0+x1)/2,cz=(z0+z1)/2;
    let w=x1-x0,l=z1-z0,angle=0;
    const small=Math.min(w,l)<5,k=cr();
    // Направление меняется вдоль переулка, одна семья фасадов на изгиб.
    if(ex)angle=ex.angle;
    else if(!front && style!=='garage' && Math.max(w,l)<18){
      angle=.34*Math.sin(cx*.084+cz*.07)+.148*Math.cos(cz*.21);
      if(Math.abs(angle)<.09)angle=0;
      const c=Math.cos(angle),s=Math.abs(Math.sin(angle));
      const margin=freeB(x0,z0,x1,z1,1.14)?1.82:.65;
      const scale=Math.min(1,(w+margin)/(c*w+s*l),(l+margin)/(s*w+c*l));
      w*=scale;l*=scale;
    }
    if(front && !ex && style!=='garage'){
      const row=front==='N'||front==='S',u=row?cx:cz;
      const side=front==='N'||front==='W'?1:-1;
      const e=Math.round(((row?cz:cx)-side*(10-(BAND_IN+BAND_OUT)/2))/10)*10;
      const dir=(row?-1:1)*Math.atan((bend(u+2,e)-bend(u-2,e))/4);
      angle=Math.abs(dir)<.045?0:dir;
      const sin=Math.abs(Math.sin(angle)),cos=Math.cos(angle);
      const wd=((row?w:l)-.48-(row?l:w)*sin)/cos;
      if(row)w=wd;else l=wd;
    }
    let h = style === 'garage' ? 2.4 + cr() * 0.4 : style === 'kiosk' ? 3 : style === 'ware' ? 4.5 + cr() * 2 : k < (small ? 0.5 : 0.22) ? 3.5 + cr() * 0.4 : k < 0.7 || !canTall(cx, cz) ? 6.4 + cr() * 0.5 : 9.3 + cr() * 0.6;
    let roof = style === 'old' || (style === 'house' && cr() < 0.6) ? 'gable' : 'flat';
    // Высокие дома: от пяти этажей. Число этажей растёт с шириной дома, узкий дом выше шести не поднимается.
    // Рядом с сюжетными крышами, лазами и верёвками таких домов нет: прыжки между крышами остаются прежними.
    const tallK = rng(seed * 61 + 17)();
    if (h > 6 && style !== 'ware' && Math.min(w, l) >= 4.6 && tallK < TALL_SHARE && canTall(cx, cz) && tallFree(cx, cz, Math.max(w, l) / 2)) {
      const cap = Math.min(w, l) < 5.6 ? 5 : Math.max(w, l) > 10 ? 8 : 6;
      const nfl = Math.min(cap, 5 + ((tallK / TALL_SHARE * 4) | 0));
      h = nfl * 3 + 0.7 + (seed % 5) * 0.06; if (nfl >= 6 || style === 'shop') roof = 'flat';
    }
    const b: Bld = { d: d.def.id, angle, x0:cx-w/2, z0:cz-l/2, x1:cx+w/2, z1:cz+l/2, h, def: { h, style: style as any, roof: roof as any, col: FCOL[(cr() * FCOL.length) | 0], roofCol: FROOF[(cr() * FROOF.length) | 0] }, seed };
    d.blds.push(b); d.solids.push({ angle, x: cx, y: h / 2, z: cz, sx: w, sy: h, sz: l, surf: 'roof', vis: 'bld' });
    if (roof === 'gable') { const axis = w >= l ? 'x' : 'z'; const span = axis === 'x' ? l : w; d.solids.push({ angle, x: cx, y: h, z: cz, sx: w, sy: 0, sz: l, gable: { rh: Math.min(3.2, span * 0.28), axis }, surf: 'tile', vis: 'none' }); }
    const pad=angle?.55:.25;
    if(angle && !ex){
      const c=Math.cos(angle),s=Math.abs(Math.sin(angle)),dx=(w*c+l*s)/2,dz=(w*s+l*c)/2;
      occ.mark(cx-dx-.12,cz-dz-.12,cx+dx+.12,cz+dz+.12,1);
    }
    if(ex){occ.markR(cx,cz,w,l,angle,.3,1);(b as any).row=true;}
    else occ.mark(x0-pad,z0-pad,x1+pad,z1+pad,1); (b as any).fill = true; if (front) (b as any).front = front; return b;
  };
  // --- места: переулки под углом и по дуге, площади, скверы. Они ставятся раньше остальных домов и задают форму кварталу ---
  const cellOk = (x: number, z: number) => { const c = Math.floor((x - ox) / CELL), rr = Math.floor((z - oz) / CELL); if (!(c >= 1 && rr >= 1 && c < N - 1 && rr < N - 1)) return false; const ch = d.cells[rr][c]; if (ch === '.') return true; if (ch !== '=') return false;
    // на дороге дом может занять только полосу у её края, там же, где стоят ряды вдоль улицы
    const fx = x - ox - c * CELL, fz = z - oz - rr * CELL; return (d.cells[rr - 1][c] !== '=' && fz < BAND_OUT) || (d.cells[rr + 1][c] !== '=' && fz > CELL - BAND_OUT) || (d.cells[rr][c - 1] !== '=' && fx < BAND_OUT) || (d.cells[rr][c + 1] !== '=' && fx > CELL - BAND_OUT); };
  const canPlace = (cx: number, cz: number, w: number, l: number, ang: number, m: number) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) { const lx = u * w, lz = v * l; if (!cellOk(cx + lx * c + lz * s, cz + lz * c - lx * s)) { return false; } }
    return !occ.testR(cx, cz, w, l, ang, m, 7);
  };
  let rowSeed = 0;
  /** Дом, стена которого идёт вдоль (tx, tz), а фасад с дверью смотрит по (nx, nz). */
  const placeAt = (cx: number, cz: number, along: number, deep: number, tx: number, tz: number, nx: number, nz: number, style: string, cr: () => number): Bld | null => {
    let ang = Math.atan2(-tz, tx), w = along, l = deep;
    while (ang > Math.PI / 4) { ang -= Math.PI / 2; [w, l] = [l, w]; } while (ang <= -Math.PI / 4) { ang += Math.PI / 2; [w, l] = [l, w]; }
    if (Math.abs(ang) < 0.02) ang = 0;
    if (!canPlace(cx, cz, w, l, ang, 0.12)) return null;
    const c = Math.cos(ang), s = Math.sin(ang), u = nx * c - nz * s, v = nx * s + nz * c;
    const front: Side = Math.abs(u) > Math.abs(v) ? (u > 0 ? 'E' : 'W') : v > 0 ? 'S' : 'N';
    return addBld(cx - w / 2, cz - l / 2, cx + w / 2, cz + l / 2, style, cr, d.def.seed * 5000 + 90000 + rowSeed++ * 13, front, { angle: ang });
  };
  const specs = PLACES[d.def.id] ?? []; d.places = [];
  const poly = (pts: [number, number][]) => { const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const L = acc[acc.length - 1];
    return { L, at: (t: number): [number, number, number, number] => { t = Math.max(0, Math.min(L, t)); let i = 1; while (i < pts.length - 1 && acc[i] < t) i++; const a = pts[i - 1], b = pts[i], sl = acc[i] - acc[i - 1] || 1, k = (t - acc[i - 1]) / sl; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / sl, (b[1] - a[1]) / sl]; } }; };
  // сначала всё открытое пространство, потом дома: ряд не встанет на площадь и поперёк соседнего переулка
  for (const sp of specs) {
    const pts = sp.pts.map(([x, z]) => [x + ox, z + oz] as [number, number]);
    if (sp.k === 'lane') { for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(-(bz - az), bx - ax); occ.markR((ax + bx) / 2, (az + bz) / 2, L + 0.6, sp.w, ang, 0, 4); occ.markR((ax + bx) / 2, (az + bz) / 2, L + 0.6, 1.4, ang, 0, 2); } }
    else { occ.disc(pts[0][0], pts[0][1], sp.r!, sp.rz ?? sp.r!, 4); if (sp.k === 'park') occ.disc(pts[0][0], pts[0][1], sp.r! - 0.6, (sp.rz ?? sp.r!) - 0.6, 32); }
    d.places.push({ k: sp.k, pts, w: sp.w, r: sp.r, rz: sp.rz, name: sp.name });
  }
  for (const sp of specs) {
    const pts = sp.pts.map(([x, z]) => [x + ox, z + oz] as [number, number]); const cr = rng(d.def.seed * 389 + rowSeed * 7 + 3); const st = sp.st ?? ['house', 'old', 'house', 'shop', 'old'];
    if (sp.k === 'lane') {
      const pl = poly(pts);
      for (const side of [1, -1]) {
        if (sp.sides && !(sp.sides & (side > 0 ? 1 : 2))) continue;
        let t = sp.from ?? 0.4;
        while (t < pl.L - 3.6) {
          let done = false;
          for (const wd of [6.2 + cr() * 3.4, 5.4, 4.4]) {
            if (t + wd > pl.L + 0.5) continue; const dp = wd < 5 ? 4.6 : 5.2 + cr() * 1.8;
            const a = pl.at(t), b = pl.at(t + wd), tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / tl, tz = (b[1] - a[1]) / tl, nx = -tz * side, nz = tx * side;
            // на дуге хорда короче пути: дом отодвигается так, чтобы углы не выходили в переулок
            const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, m = pl.at(t + wd / 2), sag = Math.max(0, (m[0] - mx) * nx + (m[1] - mz) * nz), off = sp.w / 2 + 0.25 + sag + dp / 2;
            if (placeAt(mx + nx * off, mz + nz * off, tl - 0.12, dp, tx, tz, -nx, -nz, st[(cr() * st.length) | 0], cr)) { t += wd + (cr() < 0.18 ? 1.5 : 0.06); done = true; break; }
          }
          if (!done) t += 1.2;
        }
      }
    } else if (sp.k === 'square' && sp.n) {
      // дома по кругу лицом к центру: углы площади срезаны, а не прямые
      const [x, z] = pts[0], R = sp.r! + 0.3, n = sp.n;
      for (let i = 0; i < n; i++) { const a = (sp.ph ?? 0) + (i * Math.PI * 2) / n, dp = 5 + cr() * 1.6, wd = Math.min(8.5, 2 * R * Math.tan(Math.PI / n) - 0.25), ux = Math.cos(a), uz = Math.sin(a);
        placeAt(x + ux * (R + dp / 2), z + uz * (R + dp / 2), wd, dp, -uz, ux, -ux, -uz, st[(cr() * st.length) | 0], cr); }
    }
  }
  // обстановка мест: скамейки лицом к середине, фонари, деревья, вазоны
  for (const pl of d.places) {
    if (pl.k === 'lane') continue; const [x, z] = pl.pts[0], R = pl.r!, RZ = pl.rz ?? R, pr = rng(d.def.seed * 71 + Math.round(x * 3 + z));
    if (pl.k === 'park') {
      for (const [u, v] of [[-0.55, -0.45], [0.55, -0.45], [-0.55, 0.45], [0.55, 0.45], [-0.82, 0], [0.82, 0]]) put('tree', x + u * R * 0.9 + (pr() - 0.5), z + v * RZ * 0.9 + (pr() - 0.5), pr() * 6, { v: (pr() * 1000) | 0, s: 0.9 + pr() * 0.4 });
      for (const sg of [-1, 1]) { put('bench', x + sg * 2.9, z - 1.25, 0, {}); put('bench', x + sg * 2.9, z + 1.25, Math.PI, {}); put('bush', x + sg * R * 0.3, z - sg * RZ * 0.62, 0, { v: (pr() * 1000) | 0 }); put('flowers', x + sg * R * 0.34, z + sg * RZ * 0.5, 0, { v: (pr() * 1000) | 0, soft: true }); put('flowers', x - sg * R * 0.62, z + sg * RZ * 0.2, 0, { v: (pr() * 1000) | 0, soft: true }); }
    } else {
      const n = R > 10 ? 8 : 6; for (let i = 0; i < n; i++) { const a = Math.PI / n + (i * Math.PI * 2) / n, ux = Math.cos(a), uz = Math.sin(a), rr = R - 1.5, px = x + ux * rr, pz = z + uz * rr; if (!cellOk(px, pz)) continue;
        const yaw = Math.atan2(-ux, -uz); if (i % 2 === 0) put('bench', px, pz, yaw, {}); else put('planter', px, pz, yaw, { v: (pr() * 1000) | 0 }); }
    }
  }
  const SMALL: [number, number, number][] = [[5.6, 0, 0], [4.8, -1.3, -1.3], [4.8, 1.3, -1.3], [4.8, -1.3, 1.3], [4.8, 1.3, 1.3], [4.2, -1.8, 0], [4.2, 1.8, 0], [4.2, 0, -1.8], [4.2, 0, 1.8]];
  for (let rr = 1; rr < N - 1; rr++) for (let c = 1; c < N - 1; c++) {
    if (d.cells[rr][c] !== '.' || filled.has(rr * N + c)) continue; const cr = rng(d.def.seed * 733 + rr * 41 + c * 7); if (cr() > fp) continue;
    const x0c = ox + c * CELL, z0c = oz + rr * CELL; let w = 5.4 + cr() * 2.2, l = 5.4 + cr() * 2.2; let cx = x0c + 5 + (cr() - 0.5) * (7.6 - w), cz = z0c + 5 + (cr() - 0.5) * (7.6 - l); let two = 0;
    if (cr() < 0.3 && c + 1 < N - 1 && d.cells[rr][c + 1] === '.' && !filled.has(rr * N + c + 1)) { w = 12 + cr() * 5; cx = x0c + 10 + (cr() - 0.5) * (17.4 - w); two = 1; }
    else if (cr() < 0.3 && rr + 1 < N - 1 && d.cells[rr + 1][c] === '.' && !filled.has((rr + 1) * N + c)) { l = 12 + cr() * 5; cz = z0c + 10 + (cr() - 0.5) * (17.4 - l); two = 2; }
    let ok = freeB(cx - w / 2, cz - l / 2, cx + w / 2, cz + l / 2, 0.9);
    if (!ok) { two = 0; for (const [sz, dx, dz] of SMALL) { w = l = sz; cx = x0c + 5 + dx; cz = z0c + 5 + dz; if (freeB(cx - w / 2, cz - l / 2, cx + w / 2, cz + l / 2, 0.7)) { ok = true; break; } } }
    if (!ok) continue;
    let style = fst[(cr() * fst.length) | 0]; if (Math.min(w, l) < 5 && (style === 'shop' || style === 'ware')) style = cr() < 0.5 ? 'garage' : 'house';
    addBld(cx - w / 2, cz - l / 2, cx + w / 2, cz + l / 2, style, cr, d.def.seed * 5000 + rr * 20 + c);
    filled.add(rr * N + c); if (two === 1) filled.add(rr * N + c + 1); if (two === 2) filled.add((rr + 1) * N + c);
  }

  // Небольшие участки у изгибов двора, вне маршрутов, газонов и берегов.
  {
    const infill=rng(d.def.id===1?2611:2611+d.def.id*131);
    for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
      if(cell(i,j)!=='.'||filled.has(j*N+i))continue;
      for(const [dx,dz] of [[0,0],[-2,-2],[2,2],[2,-2],[-2,2]]){
        const x=ox+i*10+5+dx,z=oz+j*10+5+dz;
        if(!freeB(x-1.85,z-1.85,x+1.85,z+1.85,.55))continue;
        addBld(x-1.85,z-1.85,x+1.85,z+1.85,(i+j)%3?'kiosk':'old',infill,81000+j*N+i);
        break;
      }
    }
  }
  // --- ряды домов вдоль дорог: широкая дорога превращается в узкую улицу между стенами ---
  const BAND: Record<number, string[]> = { 1: ['house', 'house', 'shop', 'house', 'garage'], 2: ['shop', 'shop', 'shop', 'house'], 3: ['kiosk', 'house'], 4: ['ware', 'shop', 'house', 'garage'], 5: ['old', 'shop', 'old', 'old'] };
  const band = new Set<number>(); const bst = BAND[d.def.id] ?? ['house'];
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    if (d.cells[rr][c] !== '=') continue;
    const L = cell(c - 1, rr) === '=', R = cell(c + 1, rr) === '=', U = cell(c, rr - 1) === '=', D = cell(c, rr + 1) === '=';
    let nx = 0, nz = 0; if (L && R && U !== D) nz = U ? 1 : -1; else if (U && D && L !== R) nx = L ? 1 : -1; else continue;
    if (cell(c + nx, rr + nz) !== '.') continue;
    const cr = rng(d.def.seed * 919 + rr * 37 + c * 11); const cx = ox + c * CELL + 5, cz = oz + rr * CELL + 5, tx = Math.abs(nz), tz = Math.abs(nx);
    const rect = (s0: number, s1: number): [number, number, number, number] => {
      const drift=bend((tx?cx:cz)+(s0+s1)/2,tx?cz-5*nz:cx-5*nx);
      const ax = cx + tz*drift + nx * (5 - BAND_IN) + tx * s0, az = cz + tx*drift + nz * (5 - BAND_IN) + tz * s0, bx = cx + tz*drift + nx * (5 - BAND_OUT) + tx * s1, bz = cz + tx*drift + nz * (5 - BAND_OUT) + tz * s1; return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]; };
    const free: boolean[] = []; for (let i = 0; i < 5; i++) { const q = rect(-5 + i * 2, -3 + i * 2); free.push(!occ.test(q[0] + 0.05, q[1] + 0.05, q[2] - 0.05, q[3] - 0.05, 7) && !occ.test(q[0] - 0.3 * tx + 0.05, q[1] - 0.3 * tz + 0.05, q[2] + 0.3 * tx - 0.05, q[3] + 0.3 * tz - 0.05, 6)); }
    // проход между домами: один на клетку, не всегда
    if (cr() < 0.27) { const g = 1 + ((cr() * 3) | 0); if (free[g - 1] && free[g + 1]) free[g] = false; }
    const front: Side = nz === 1 ? 'N' : nz === -1 ? 'S' : nx === 1 ? 'W' : 'E'; let i = 0, n = 0;
    while (i < 5) {
      if (!free[i]) { i++; continue; } let j = i; while (j < 5 && free[j]) j++; let len = j - i;
      if (len < 2) { i = j; continue; }
      if (len >= 4 && cr() < 0.55) len = len === 5 ? (cr() < 0.5 ? 2 : 3) : 2;
      const q = rect(-5 + i * 2, -5 + (i + len) * 2); let style = bst[(cr() * bst.length) | 0]; if (len < 3 && style === 'ware') style = 'garage';
      if(occ.test(q[0]+.08,q[1]+.08,q[2]-.08,q[3]-.08,6)){i+=len;continue;}
      addBld(q[0], q[1], q[2], q[3], style, cr, d.def.seed * 5000 + 600 + (rr * 20 + c) * 7 + n, front); n++; band.add(rr * N + c); i += len;
    }
  }

  // Торговые переулки: через улицу можно пройти по растяжке с флажками.
  // Оба конца лежат на настоящих плоских крышах. Никаких подвешенных концов.
  const shopRows=d.blds.filter(b=>(b as any).front && !(b as any).row && b.def.roof==='flat' && b.h>=3.3);
  const linked=new Set<Bld>();
  const anchor=(b:Bld,front:Side)=>{
    const a=sideInfo(b,front),x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
    const c=Math.cos(b.angle||0),s=Math.sin(b.angle||0);
    return {...a,x:x+c*(a.x-x)+s*(a.z-z),z:z+c*(a.z-z)-s*(a.x-x),
      nx:c*a.nx+s*a.nz,nz:c*a.nz-s*a.nx};
  };
  for(const b of shopRows){
    const front=(b as any).front;
    if(linked.has(b)||(front!=='S' && front!=='E')||b.h>12)continue; // между высокими домами гирлянду не тянем
    const a=anchor(b,front);
    const end=shopRows.find(o=>{
      if(linked.has(o)||(o as any).front!==(front==='S'?'N':'W')||Math.abs(o.h-b.h)>1.05)return false;
      const v=anchor(o,(o as any).front),dx=v.x-a.x,dz=v.z-a.z;
      return Math.abs(dx*a.ax+dz*a.az)<4 && Math.abs(dx*a.nx+dz*a.nz-7.6)<1.85;
    });
    if(!end)continue;
    const v=anchor(end,(end as any).front);
    d.wires.push({d:d.def.id,kind:'flags',a:[a.x-a.nx*.21,b.h,a.z-a.nz*.21],
      b:[v.x-v.nx*.21,end.h,v.z-v.nz*.21]});
    linked.add(b);linked.add(end);
  }

  // На крышу низкой мастерской ведёт пара: бак и автомат либо ящик и автомат.
  for(const b of d.blds){
    if(b.angle||!(b as any).fill||b.h>3.45)continue;
    let placed=false;
    if(b.def.style==='garage' && b.seed%3===0){
      for(const side of SIDES){
        const a=sideInfo(b,side),yaw=Math.atan2(a.nx,a.nz);
        const x=a.x+a.nx*.94,z=a.z+a.nz*.94;
        if(!put('dumpster',x,z,yaw,{off:[a.nx*.82,a.nz*.82]}))continue;
        b.ascent=[[x,1.5,z],[a.x-a.nx*.72,b.h,a.z-a.nz*.72]];
        placed=true;break;
      }
    }
    if(placed)continue;
    for(const side of SIDES){
      const a=sideInfo(b,side);
      for(const off of [0,-1.4,1.4]){
        const x=a.x+a.nx*.68+a.ax*off,z=a.z+a.nz*.68+a.az*off;
        const yaw=Math.atan2(a.nx,a.nz);
        const x2=x+a.ax*1.16+a.nx*.36,z2=z+a.az*1.16+a.nz*.36;
        if(occ.test(x+a.nx*.72-.62,z+a.nz*.72-.62,x+a.nx*.72+.62,z+a.nz*.72+.62,7)
           ||occ.test(x2-.48,z2-.48,x2+.48,z2+.48,7))continue;
        if(!put('vend',x,z,yaw,{off:[a.nx*.73,a.nz*.73]}))continue;
        // Вплотную к автомату, после проверки обеих площадок.
        const k=b.seed%2?'bin':'crates';
        out.push({k,x:x2,y:0,z:z2,yaw,v:k==='bin'?1:3});
        const [sx,sy,sz,mat]=DCOL[k];solid(x2,0,z2,sx,sy,sz,mat);
        occ.mark(x2-.46,z2-.46,x2+.46,z2+.46,1);
        b.ascent=[[x2,sy,z2],[x,1.9,z],[x-a.nx*1.4,b.h,z-a.nz*1.4]];
        placed=true;break;
      }
      if(placed)break;
    }
    // Если подступы нужны для квеста, используем узкую консоль на боковой стене.
    if(!placed && b.def.style==='garage'){
      for(const side of ['E','W','N','S'] as Side[]){
        const a=sideInfo(b,side),x=a.x+a.nx*.22,z=a.z+a.nz*.22;
        if(occ.test(x+a.nx-.4,z+a.nz-.4,x+a.nx+.4,z+a.nz+.4,1))continue;
        const yaw=Math.atan2(a.nx,a.nz);
        put('acunit',x,z,yaw,{y:.66});
        d.solids.push({x,y:.63,z,sx:a.ax?1.08:.49,sy:.075,sz:a.ax?.49:1.08,col:0x6c7d7e,vis:'box',surf:'metal'});
        b.ascent=[[x,1.38,z],[x-a.nx*.94,b.h,z-a.nz*.94]];
        occ.mark(x-.52,z-.52,x+.52,z+.52,1);
        break;
      }
    }
  }

  // --- улицы: узкий проезд между стенами, столбы у стен, машины по одной стороне ---
  let lastPole: V3 | null = null;
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    if (d.cells[rr][c] !== '=') continue;
    const L = cell(c - 1, rr) === '=', R = cell(c + 1, rr) === '=', U = cell(c, rr - 1) === '=', D = cell(c, rr + 1) === '=';
    let nx = 0, nz = 0; if (L && R && U !== D) nz = U ? 1 : -1; else if (U && D && L !== R) nx = L ? 1 : -1; else continue;
    const edge = cell(c + nx, rr + nz); if (edge === '~' || edge === ' ') continue;
    const cx = ox + c * CELL + 5, cz = oz + rr * CELL + 5, tx = Math.abs(nz), tz = Math.abs(nx); const centre=tx?cz-5*nz:cx-5*nx,u=tx?cx:cz;
    const tilt=(tx?-1:1)*Math.atan((bend(u+2,centre)-bend(u-2,centre))/4);
    const yaw = tx ? Math.PI / 2 : 0;
    const at = (dEdge: number, s: number): [number, number] => {
      const drift=bend(u+s,centre);
      return [cx+nx*(5-dEdge)+tx*s+tz*drift,cz+nz*(5-dEdge)+tz*s+tx*drift];
    };
    const idx = tx ? c : rr; const hasB = band.has(rr * N + c);
    // там, где ряда домов нет, улицу держит стенка или изгородь с проходом, а за ней — палисадник
    if (!hasB) {
      const kind = r(), gap = (r() * 3) | 0, along = tz === 1;
      for (let i = 0; i < 3; i++) { if (i === gap) continue; const [x, z] = at(WALL_AT, [-3.1, 0, 3.1][i]); if (kind < 0.4) put('hedge', x, z, 0, { size: along ? [0.6, 0.8, 2.9] : [2.9, 0.8, 0.6], v: along ? 1 : 0 }); else put('lwall', x, z, 0, { size: along ? [0.24, 1.15, 2.9, 'stone'] : [2.9, 1.15, 0.24, 'stone'], v: (along ? 1 : 0) + 2 * (kind < 0.62 ? 0 : kind < 0.82 ? 1 : 2) }); }
      for (let i = 0; i < 2; i++) if (r() < 0.7) { const [x, z] = at(1.6 + r() * 2.6, -3.6 + i * 4.6 + r() * 2.4); put('tree', x, z, r() * 6, { v: (r() * 1000) | 0, s: 0.8 + r() * 0.3 }); }
      for (let i = 0; i < 3; i++) if (r() < 0.6) { const [x, z] = at(4.6 + r() * 0.5, -3.6 + i * 3.4 + (r() - 0.5)); put(pick(['bush', 'bush', 'planter', 'pot', 'flowers']), x, z, r() * 6, { v: (r() * 1000) | 0, s: 0.8 + r() * 0.4 }); }
    }
    // машина у стены: стороны чередуются, чтобы проезд оставался свободным
    const mySide = ((idx >> 1) & 1) === (nx + nz > 0 ? 1 : 0);
    if(!mySide && idx%3!==0){
      const [x,z]=at(7.86,1.18*Math.sin(idx*1.64));
      const a=Math.atan2(-nx,-nz);
      const kind=idx%4===0?'cafe':idx%4===1?'planter':'stall';
      if(put(kind,x,z,a,{col:pick(CAR_COLS)})){
        const [u,v]=at(7.45,3.38);
        put(idx%2?'pot':'bench',u,v,a);
        const [px,pz]=at(7.18,-3.05);
        if(idx%2===0 && put('tree',px,pz,a,{v:idx+13,s:.78}))
          out.push({k:'pit',x:px,y:0,z:pz,yaw:0,v:0});
        else put('planter',px,pz,a);
      }
    }
    else if (mySide && r() < 0.43) { const car = pick(CARS); const [x, z] = at(CAR_AT, (r() - 0.5) * 2.5); put('car', x, z, yaw + tilt + (r() < 0.5 ? Math.PI : 0), { v: CARS.indexOf(car), col: pick(CAR_COLS), size: [car[1], car[2], car[3], 'metal'] }); }
    else if (r() < 0.16) { const [x, z] = at(POLE_AT + 0.1, (r() - 0.5) * 5); put('cone', x, z, 0); const [x2, z2] = at(POLE_AT + 0.4, (r() - 0.5) * 5); put('cone', x2, z2, 0); }
    else if (r() < 0.22) { const [x, z] = at(POLE_AT + 0.25, (r() - 0.5) * 4); put('scooter', x, z, yaw, { col: pick(CAR_COLS) }); }
    // у самой стены: столб с проводами, знак, колонка
    const slotA = at(POLE_AT, -2.6), slotB = at(POLE_AT, 2.4);
    if (idx % 2 === 0) { const [x, z] = slotA; if (put('upole', x, z, yaw)) { const top: V3 = [x, 7.6, z]; if (lastPole && Math.hypot(lastPole[0] - x, lastPole[2] - z) < 46) out.push({ k: 'wire', x: lastPole[0], y: lastPole[1], z: lastPole[2], yaw: 0, v: 0, to: top }); lastPole = top; } }
    const kB = r(); const [bx, bz] = slotB;
    if (kB < 0.2) put('signpost', bx, bz, yaw + (nx + nz > 0 ? 0 : Math.PI), { v: (r() * 4) | 0 }); else if (kB < 0.32) put('hydrant', bx, bz, 0); else if (kB < 0.44) { put('bollard', bx, bz, 0); const q = at(POLE_AT, 3.6); put('bollard', q[0], q[1], 0); } else if (kB < 0.56) put('bike', bx, bz, yaw, { col: pick(CAR_COLS) }); else if (kB < 0.64) put('bin', bx, bz, 0, { v: (r() * 3) | 0 });
  }

  // Подходы к поворотам оставляем свободными от лавок и уличных кашпо.
  for(const b of d.blds)if(b.angle && (b as any).front && !(b as any).row){
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,c=Math.cos(b.angle),s=Math.sin(b.angle);
    for(const u of [b.x0-x-.33,b.x1-x+.33])for(const v of [b.z0-z,b.z1-z])
      keep(x+u*c+v*s,z+v*c-u*s,.83);
  }
  // --- у стен домов ---
  // --- детали первого этажа обычных домов: решётка на окне, приямок, доска объявлений, кран с ведром, кормушка, люк в подвал, перила, ящик с молоком, миски ---
  // Ставятся после вещей у стен: выступающая деталь не встаёт туда, где уже что-то стоит или идёт сюжетная тропа. Редкий вид берётся первым, поэтому соседние дома получаются разными.
  const gdUse: Record<string, number> = {};
  const groundSet = (b: Bld, plan: Plan) => {
    const gr = rng(b.seed * 131 + 7), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, ang = b.angle || 0, ca = Math.cos(ang), sa = Math.sin(ang); const had = new Set<string>(); let cellar = false;
    const least = (ks: string[]) => { let m = 1e9, best: string[] = []; for (const k of ks) { const n = (gdUse[k] ?? 0) + (had.has(k) ? 1000 : 0); if (n < m) { m = n; best = [k]; } else if (n === m) best.push(k); } return best[(gr() * best.length) | 0]; };
    const ext = (e: { k: string; v?: number }) => { const cs = e.k === 'car' ? CARS[(e.v ?? 0) % CARS.length].slice(1) as number[] : e.k === 'grp' ? [GROUPS[(e.v ?? 0) >> 1].w, 0, GROUPS[(e.v ?? 0) >> 1].l] : DCOL[e.k]; return cs ? Math.max(cs[0] as number, cs[2] as number) / 2 : 0.4; };
    const todo: (() => boolean)[] = [];
    for (const fs of plan.sides) {
      if (!fs.open || !fs.bays.length) continue; const si = sideInfo(b, fs.side), gd: GDet[] = []; fs.gd = gd; const hl = fs.len / 2;
      const W = (t: number, o: number): [number, number] => { const u = si.x + si.ax * t + si.nx * o - cx, v = si.z + si.az * t + si.nz * o - cz; return [cx + u * ca + v * sa, cz + v * ca - u * sa]; };
      const clear = (t: number, w: number, dp: number) => { const [x, z] = W(t, dp / 2); if (occ.testR(x, z, si.ax ? w : dp, si.az ? w : dp, ang, 0.2, 2)) return false; const R = Math.hypot(w, dp) / 2 + 0.12; return !d.decor.some((e) => e.y < 1.2 && Math.abs(e.x - x) < R + 2.6 && Math.abs(e.z - z) < R + 2.6 && Math.hypot(e.x - x, e.z - z) < R + ext(e)); };
      const hard = (t: number, w: number, dp: number, o: number, y0: number, y1: number, mat: string, g: 'w' | 'c' = 'w') => { const [x, z] = W(t, o + dp / 2); const q: Solid = { x, y: (y0 + y1) / 2, z, sx: si.ax ? w : dp, sy: y1 - y0, sz: si.az ? w : dp, g, vis: 'none', surf: mat }; if (ang) q.angle = ang; d.solids.push(q); };
      const add = (k: GDet['k'], t: number, v?: number) => { gd.push(v === undefined ? { k, t } : { k, t, v }); had.add(k); gdUse[k] = (gdUse[k] ?? 0) + 1;
        if (k === 'well') hard(t, 1.0, 0.5, 0, 0, 0.2, 'stone'); else if (k === 'tap') hard(t, 0.32, 0.32, 0.14, 0, 0.29, 'metal'); else if (k === 'feeder') hard(t, 0.34, 0.3, 0.13, 1.95, 1.99, 'wood', 'c');
        else if (k === 'cellar') { hard(t, 1.24, 0.45, 0, 0, 0.46, 'wood'); hard(t, 1.24, 0.42, 0.45, 0, 0.27, 'wood'); } else if (k === 'rail') hard(t, 0.05, 0.72, 0, 0, 1.1, 'metal'); else if (k === 'milk') hard(t, 0.3, 0.22, 0.17, 0.26, 0.47, 'wood'); return true; };
      const door = fs.bays.find((q) => q.kind === 'door');
      if (door) { const sd = gr() < 0.5 ? -1 : 1, k = gr(), m = gr(), c = gr();
        const rail = (two: boolean) => { if (had.has('rail')) return false; add('rail', door.t + sd * 0.8); if (two) add('rail', door.t - sd * 0.8); return true; }, milk = () => !had.has('milk') && add('milk', door.t - sd * 0.6), saucer = () => !had.has('saucer') && add('saucer', door.t + sd * 0.6);
        if (k < 0.5) rail(k < 0.2); if (m < 0.36) milk(); if (c < 0.42) saucer(); todo.push(() => rail(false), gr() < 0.5 ? saucer : milk); }
      const wins = fs.bays.filter((q) => q.kind === 'win' && (q.f[0] ?? 0) !== 6);
      for (const bay of wins) { const c = bay.f[0] ?? 0, k = gr(), grille = () => !gd.some((e) => e.t === bay.t) && (c === 0 || c === 2 || c === 4) && add('grille', bay.t, Math.min(1.15, bay.w - 0.9)), well = () => !gd.some((e) => e.t === bay.t) && clear(bay.t, 1.0, 0.5) && add('well', bay.t);
        if (k < 0.22) well(); else if (k < 0.46) grille(); todo.push(gr() < 0.5 ? grille : well); }
      for (let i = 1; i < fs.bays.length; i++) { const a = fs.bays[i - 1], c = fs.bays[i]; if (a.kind !== 'win' || c.kind !== 'win' || [5, 7].includes(a.f[0] ?? 0) || [5, 7].includes(c.f[0] ?? 0)) continue; const t = (a.t + c.t) / 2; if (Math.abs(t) > hl - 1.3) continue;
        const pier = () => { if (gd.some((e) => e.t === t)) return false; const opts: GDet['k'][] = ['board']; if (b.h > 3) opts.push('feeder'); if (clear(t, 0.5, 0.6)) opts.push('tap'); if (!cellar && clear(t, 1.3, 0.95)) opts.push('cellar'); const k = least(opts) as GDet['k']; if (k === 'cellar') cellar = true; return add(k, t); };
        if (gr() < 0.72) pier(); else todo.push(pier); }
    }
    // у каждого обычного дома не меньше двух новых деталей, если на его стенах есть для них место
    for (let i = 0; i < todo.length && had.size < 2; i++) todo[i]();
  };
  const WALL_HOUSE = ['pot', 'pot', 'pot', 'planter', 'planter', 'acunit', 'bike', 'bike', 'bin', 'crates', 'bench', 'mailbox', 'scooter', 'pot', 'vend', 'barrel'];
  const WALL_SHOP = ['stall', 'stand', 'aframe', 'vend', 'vend', 'pot', 'planter', 'crates', 'capsule', 'bike', 'bench', 'bin'];
  const WALL_GAR = ['tires', 'barrel', 'crates', 'cone', 'bin', 'bike', 'tires'];
  const WALL_WARE = ['crates', 'barrel', 'crates', 'dumpster', 'cone', 'tires', 'pump', 'bin'];
  for (const b of d.blds) {
    if ((b as any).fill && !b.name && b.h > 6 && ['house', 'old', 'panel'].includes(b.def.style ?? '') && rng(b.seed * 43 + 1)() < 0.5) b.def.shopG = true;
    const plan = facadePlan(b, d, bAt); b.plan = plan; if ((b as any).fill) plan.filler = true; const br = rng(b.seed * 53 + 3);
    // дом-вставка рисуется готовой моделью, если нашлась подходящая по пропорциям; балконов и вещей на крыше у такого дома нет
    if ((b as any).fill && (!(b as any).front || (b as any).row) && b.h>=6 && plan.roof==='flat' && b.seed%3===0 && plan.style !== 'garage' && plan.style !== 'ware' && plan.style !== 'container') {
      const hr = rng(b.seed * 97 + 11); const si = sideInfo(b, plan.doorSide); const W = si.len, D = si.ax ? b.z1 - b.z0 : b.x1 - b.x0; const H = b.h;
      const ok = HOUSES.filter(([, mw, mh, ml]) => { const sx = W / mw, sz = D / ml, sy = H / mh, k = Math.sqrt(sx * sz); return sx / sz > 0.62 && sx / sz < 1.6 && sy / k > 0.72 && sy / k < 1.38; });
      // Готовая модель не повторяет соседнюю. Образцовый квартал видит соседей так же, как в утверждённой версии (kit0 — прежний выбор дома вне квартала), поэтому сам не меняется.
      const mine = d.def.id === 1 && inBlock(b); const taken = new Set(d.blds.filter((o) => o !== b && (o as any).kit && Math.hypot((o.x0 + o.x1 - b.x0 - b.x1) / 2, (o.z0 + o.z1 - b.z0 - b.z1) / 2) < 30).map((o) => (mine && (o as any).kit0 || (o as any).kit)[0])); const fresh = ok.filter((m) => !taken.has(m[0])), u = hr();
      if (ok.length) { const m0 = ok[(u * ok.length) | 0], m = fresh.length ? fresh[(u * fresh.length) | 0] : m0; const kit = (q: typeof m) => [q[0], Math.atan2(si.nx, si.nz), W / q[1], H / q[2], D / q[3]]; (b as any).kit = kit(m); if (!mine && m0 !== m) (b as any).kit0 = kit(m0); for (const fs of plan.sides) for (const bay of fs.bays) for (let fl = 1; fl < bay.f.length; fl++) if (bay.f[fl] === 1) bay.f[fl] = 0; }
    }
    // У каждого дома свой характер, отличный от соседей — цвет стен, обрамление окон, углы.
    if (!(b as any).kit && !b.name && !b.def.hollow && ['house', 'old', 'panel', 'shop'].includes(plan.style)) {
      // дом образцового квартала сравнивает себя только с тем, что видел в утверждённой версии: с домами квартала и прежними цветами остальных
      const mine = d.def.id === 1 && inBlock(b), seen = (o: Bld) => !mine || inBlock(o);
      const lr = rng(b.seed * 71 + 29); const near = d.blds.filter((o) => o !== b && Math.hypot((o.x0 + o.x1 - b.x0 - b.x1) / 2, (o.z0 + o.z1 - b.z0 - b.z1) / 2) < 22);
      const cols = new Set(near.map((o) => (mine && (o as any).col0 !== undefined ? (o as any).col0 : o.def.col))); if (b.def.col === undefined || cols.has(b.def.col)) { const free = FCOL.filter((c) => !cols.has(c)); if (free.length) { if (!mine) (b as any).col0 = b.def.col ?? 0; b.def.col = free[(lr() * free.length) | 0]; } }
      const heads = near.filter((o) => o.plan?.look && seen(o)).map((o) => o.plan!.look!.head); const hf = [1, 2, 3, 4, 0].filter((k) => !heads.includes(k)); const head = hf.length ? hf[(lr() * hf.length) | 0] : 1 + ((lr() * 4) | 0);
      const qs = near.filter((o) => o.plan?.look && seen(o)).map((o) => o.plan!.look!.quoin); const qf = [0, 1, 2].filter((k) => !qs.slice(-2).includes(k)); plan.look = { head, quoin: qf.length ? qf[(lr() * qf.length) | 0] : (lr() * 3) | 0 };
    }
    const begin=d.solids.length;
    if(!(b as any).kit && !b.def.hollow && plan.y0===0) for(const fs of plan.sides){
      const si=sideInfo(b,fs.side);
      const shelf=(t:number,width:number,depth:number,top:number,mat:string,thick=.075)=>{
        const cx=si.x+si.ax*t+si.nx*depth/2,cz=si.z+si.az*t+si.nz*depth/2;
        solid(cx,top-thick,cz,si.ax?width:depth,thick,si.az?width:depth,mat);
      };
      if(plan.style!=='kiosk' && fs.bays.some(q=>q.kind==='shop')){
        const y=Math.min(2.72,b.h-.9)+.25;
        // Три перекрывающиеся полосы вдоль ската, под ними остаётся проход.
        for(let j=0;j<3;j++)shelf(0,fs.len-.5,1.05-j*.35,y-.35+j*.14,'cloth');
      }
      for(const bay of fs.bays){
        if(plan.style!=='kiosk' && bay.kind==='door')shelf(bay.t,1.58,.75,2.66,'stone');
        if(bay.kind!=='win')continue;
        bay.f.forEach((code,f)=>{
          const wy=f*plan.fh+(f?plan.fh*.34:1);
          const ww=code===7?Math.min(bay.w-.7,2.1):Math.min(1.15,bay.w-.9);
          if(code===4)shelf(bay.t,ww+.4,.55,wy+Math.min(1.35,plan.fh*.48)+.25,'cloth');
          if(code===3)shelf(bay.t,ww+.1,.3,wy-.16,'wood',.26);
          if(code===2 && f)shelf(bay.t,.82,.42,wy-.31,'metal');
        });
      }
    }
    // Твёрдые детали фасада по тем же размерам, что в src/gfx/facade.ts: подоконники, ступени, прилавок, бортик крыши.
    // Подоконник и карниз узкие: кот на них стоит, Мира упирается (g: 'c').
    if(!(b as any).kit && plan.style!=='container' && b.h-plan.y0>=1.5){
      const full=b.def.hollow===true;
      for(const fs of plan.sides){
        if(!fs.open)continue; const si=sideInfo(b,fs.side);
        const part=(t:number,width:number,depth:number,y0:number,y1:number,mat:string,g:'w'|'c'='w')=>{
          const cx=si.x+si.ax*t+si.nx*depth/2,cz=si.z+si.az*t+si.nz*depth/2;
          d.solids.push({x:cx,y:(y0+y1)/2,z:cz,sx:si.ax?width:depth,sy:y1-y0,sz:si.az?width:depth,g,vis:'none',surf:mat});
        };
        const sill=(t:number,w:number,y:number)=>part(t,w+.28,.17,y-.145,y-.075,'stone','c');
        if(b.h>3.25)part(0,fs.len,.155,b.h-.48,b.h-.36,'stone','c');
        for(const bay of fs.bays){
          if(bay.kind==='garage')continue;
          for(let f=0;f<plan.nf;f++){
            const gr=f===0 && plan.y0===0; if(full && gr)continue; const yb=plan.y0+f*plan.fh,code=bay.f[f]??0;
            if(gr && bay.kind==='door'){ const hw=(plan.style==='shop'?1:.95)/2; part(bay.t,hw*2+1,.75,0,.14,'stone'); part(bay.t,hw*2+.6,.42,.14,.26,'stone'); continue; }
            if(gr && bay.kind==='shop'){ if(plan.style==='kiosk'){ sill(bay.t,Math.min(bay.w-.6,2.2),1); part(bay.t,bay.w-.4,.34,.86,.93,'wood'); } else if(plan.look) part(bay.t,Math.min(bay.w-.5,2.4)+.28,.3,0,2.6,'stone'); continue; }
            if(plan.style==='tower'){ sill(bay.t,.62,yb+plan.fh*.4); continue; }
            if(plan.style==='ware'){ if(f===plan.nf-1)sill(bay.t,Math.min(1.9,bay.w-.6),b.h-1.75); continue; }
            if(code===6 || (code===1 && !gr))continue;
            sill(bay.t,code===7?Math.min(bay.w-.7,2.1):Math.min(1.15,bay.w-.9),yb+(gr?1:plan.fh*.34));
          }
        }
      }
      if(plan.roof==='flat'){
        const L=.16,H=.1,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
        solid(cx,b.h,b.z0+L/2,b.x1-b.x0,H,L,'stone'); solid(cx,b.h,b.z1-L/2,b.x1-b.x0,H,L,'stone');
        solid(b.x0+L/2,b.h,cz,L,H,b.z1-b.z0-2*L,'stone'); solid(b.x1-L/2,b.h,cz,L,H,b.z1-b.z0-2*L,'stone');
      }
    }
    // балконы: на них можно стоять, поэтому над сюжетными тропами их нет
    for (const fs of plan.sides) { const si = sideInfo(b, fs.side); for (const bay of fs.bays) for (let fl = 1; fl < bay.f.length; fl++) { if (bay.f[fl] !== 1) continue; const hw = Math.min(1.5, bay.w / 2 - 0.25), dp = 1.0; const ax = si.x + si.ax * (bay.t - hw), az = si.z + si.az * (bay.t - hw), bx = si.x + si.ax * (bay.t + hw) + si.nx * dp, bz = si.z + si.az * (bay.t + hw) + si.nz * dp; const x0 = Math.min(ax, bx), x1 = Math.max(ax, bx), z0 = Math.min(az, bz), z1 = Math.max(az, bz);
      if (!plan.lock && occ.test(x0 - 0.4, z0 - 0.4, x1 + 0.4, z1 + 0.4, 2)) { bay.f[fl] = 0; continue; } const y = plan.y0 + fl * plan.fh;
      d.solids.push({ x: (x0 + x1) / 2, y: y - 0.07, z: (z0 + z1) / 2, sx: x1 - x0, sy: 0.14, sz: z1 - z0, g: 'w', vis: 'none', surf: 'stone' });
      const ex = si.x + si.ax * bay.t + si.nx * (dp - 0.04), ez = si.z + si.az * bay.t + si.nz * (dp - 0.04); d.solids.push({ x: ex, y: y + 0.47, z: ez, sx: si.ax ? hw * 2 : 0.08, sy: 0.94, sz: si.az ? hw * 2 : 0.08, g: 'w', vis: 'none', surf: 'metal' });
      for (const sg of [-1, 1]) { const px = si.x + si.ax * (bay.t + sg * (hw - 0.04)) + si.nx * dp / 2, pz = si.z + si.az * (bay.t + sg * (hw - 0.04)) + si.nz * dp / 2; d.solids.push({ x: px, y: y + 0.47, z: pz, sx: si.ax ? 0.08 : dp, sy: 0.94, sz: si.az ? 0.08 : dp, g: 'w', vis: 'none', surf: 'metal' }); } } }
    if(b.angle){
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,c=Math.cos(b.angle),s=Math.sin(b.angle);
      // Повернуть с домом все реальные опоры: балконы, перила, карнизы, навесы.
      for(let i=begin;i<d.solids.length;i++){
        const o=d.solids[i],u=o.x-x,v=o.z-z;
        o.x=x+u*c+v*s;o.z=z+v*c-u*s;o.angle=b.angle;
      }
    }
    if (b.def.hollow || b.h < 1.5) continue; const pk = <T,>(a: T[]): T => a[(br() * a.length) | 0];
    const list = plan.style === 'shop' || plan.style === 'kiosk' ? WALL_SHOP : plan.style === 'garage' ? WALL_GAR : plan.style === 'ware' || plan.style === 'container' ? WALL_WARE : WALL_HOUSE;
    for (const fs of plan.sides) {
      if (!fs.open) continue; const si = sideInfo(b, fs.side); const wyaw = Math.atan2(si.nx, si.nz)+(b.angle||0);
      const P = (t: number, o: number): [number, number] => {
        const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,c=Math.cos(b.angle||0),s=Math.sin(b.angle||0);
        const u=si.x+si.ax*t+si.nx*o-x,v=si.z+si.az*t+si.nz*o-z;
        return [x+u*c+v*s,z+v*c-u*s];
      };
      for (const bay of fs.bays) {
        if (bay.kind === 'door') { for (const s of [-1, 1]) if (br() < 0.8) { const [x, z] = P(bay.t + s * 1.05, 0.42); put('pot', x, z, wyaw, { v: (br() * 1000) | 0, off: [si.nx * 0.8, si.nz * 0.8] }); } continue; }
        if (bay.kind === 'garage') { if (br() < 0.35) { const [x, z] = P(bay.t + (br() - 0.5) * 1.2, 0.6); put(pk(WALL_GAR), x, z, wyaw, { col: pk(CAR_COLS), off: [si.nx * 0.8, si.nz * 0.8] }); } continue; }
        if (br() < 0.21) continue;
        const k = pk(list); const cs = DCOL[k]; const depth = cs ? cs[2] : 0.5; const along = k === 'bike' || k === 'scooter';
        const [x, z] = P(bay.t + (br() - 0.5) * 0.7, (along ? cs![0] : depth) / 2 + 0.12 + (k === 'bike' ? 0.1 : 0));
        put(k, x, z, along ? wyaw + Math.PI / 2 : wyaw, { v: (br() * 1000) | 0, col: pk(CAR_COLS), off: [si.nx * 0.8, si.nz * 0.8] });
      }
      // подсобка у углов: мусорный бак, труба — только для красоты у глухих стен
      if (fs.bays.length === 0 && plan.style !== 'garage' && br() < 0.5) { const [x, z] = P((br() - 0.5) * (fs.len - 4), 0.95); put('dumpster', x, z, wyaw, { off: [si.nx * 0.8, si.nz * 0.8] }); }
    }
    if (plan.look && plan.y0 === 0) groundSet(b, plan);
    // --- крыша ---
    if (b.angle || (b as any).kit || plan.roof !== 'flat' || b.h < 3.5 || b.x1 - b.x0 < 7 || b.z1 - b.z0 < 7) continue;
    const near = d.ents.filter((e) => Math.abs(e.p[1] - b.h) < 3 && e.p[0] > b.x0 - 3 && e.p[0] < b.x1 + 3 && e.p[2] > b.z0 - 3 && e.p[2] < b.z1 + 3);
    const tops = d.solids.filter((s) => s.y + s.sy / 2 > b.h + 0.05 && s.x + s.sx / 2 > b.x0 && s.x - s.sx / 2 < b.x1 && s.z + s.sz / 2 > b.z0 && s.z - s.sz / 2 < b.z1 && s.y - s.sy / 2 < b.h + 4);
    const placed: number[][] = [];
    const roofPut = (k: string, x: number, z: number, yaw: number, vis = false): boolean => {
      const cs = DCOL[k]; const h = cs ? Math.max(cs[0], cs[2]) / 2 : 0.4;
      if (x - h < b.x0 + 0.7 || x + h > b.x1 - 0.7 || z - h < b.z0 + 0.7 || z + h > b.z1 - 0.7) return false;
      if (occ.test(x - h - 0.3, z - h - 0.3, x + h + 0.3, z + h + 0.3, 2)) return false;
      for (const e of near) if (Math.hypot(e.p[0] - x, e.p[2] - z) < h + 2.4) return false;
      for (const c of d.climbs) if (Math.abs(c.y1 - b.h) < 1 && Math.hypot(c.x - x, c.z - z) < h + 2.6) return false;
      for (const w of d.wires) for (const q of [w.a, w.b]) if (Math.abs(q[1] - b.h) < 2.5 && Math.hypot(q[0] - x, q[2] - z) < h + 2.4) return false;
      for (const s of tops) if (Math.abs(s.x - x) < s.sx / 2 + h + 0.3 && Math.abs(s.z - z) < s.sz / 2 + h + 0.3) return false;
      for (const q of placed) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + h + 0.5) return false;
      placed.push([x, z, h]); if (cs) addShape(d.solids,k,x,b.h,z,yaw,cs);
      out.push({ k, x, y: b.h, z, yaw, v: (br() * 1000) | 0, col: pk(CAR_COLS) }); return true;
    };
    const RK = ['roofac', 'roofac', 'vent', 'vent', 'skylight', 'rooftank', 'antenna', 'dish', 'pot', 'pot', 'planter', 'hut', 'laundry'];
    const tries = 4 + ((br() * 5) | 0); if (b.h >= 6 && br() < 0.3) roofPut('wtower', b.x0 + 2.4 + br() * (b.x1 - b.x0 - 4.8), b.z0 + 2.4 + br() * (b.z1 - b.z0 - 4.8), 0);
    for (let i = 0; i < tries; i++) { const k = pk(RK); roofPut(k, b.x0 + 1.4 + br() * (b.x1 - b.x0 - 2.8), b.z0 + 1.4 + br() * (b.z1 - b.z0 - 2.8), ((br() * 4) | 0) * Math.PI / 2, k === 'antenna' || k === 'dish' || k === 'laundry'); }
  }

  // --- открытая земля, газоны, площади ---
  const straightRoad = (c: number, rr: number) => { const L = cell(c - 1, rr) === '=', R = cell(c + 1, rr) === '=', U = cell(c, rr - 1) === '=', D = cell(c, rr + 1) === '='; return (L && R && U !== D) || (U && D && L !== R); };
  const yard: number[] = new Array(N * N).fill(0); d.yard = yard;
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) { if (d.cells[rr][c] !== '.' || filled.has(rr * N + c)) continue; const u = rng(d.def.seed * 733 + (rr >> 1) * 37 + (c >> 1) * 11)(); yard[rr * N + c] = u < 0.36 ? 2 : u < 0.52 ? 3 : 0; }
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    const ch = d.cells[rr][c]; const x0 = ox + c * CELL, z0 = oz + rr * CELL; const cr = rng(d.def.seed * 131 + rr * 20 + c);
    const yk = yard[rr * N + c];
    if (ch === ',' || yk === 2) {
      const nt = cr() < 0.75 ? 1 + ((cr() * 2) | 0) : 0; for (let i = 0; i < nt; i++) put('tree', x0 + 1.2 + cr() * 7.6, z0 + 1.2 + cr() * 7.6, cr() * 6, { v: (cr() * 1000) | 0, s: 0.9 + cr() * 0.5 });
      for (let i = 0; i < 3; i++) if (cr() < 0.6) put('bush', x0 + 0.8 + cr() * 8.4, z0 + 0.8 + cr() * 8.4, cr() * 6, { v: (cr() * 1000) | 0, s: 0.7 + cr() * 0.7 });
      for (let i = 0; i < 4; i++) if (cr() < 0.7) put('flowers', x0 + 0.5 + cr() * 9, z0 + 0.5 + cr() * 9, cr() * 6, { v: (cr() * 1000) | 0 });
      if (cr() < 0.25) put('rock', x0 + 1 + cr() * 8, z0 + 1 + cr() * 8, cr() * 6, { v: (cr() * 1000) | 0 });
      if (cr() < 0.12) put('bench', x0 + 2 + cr() * 6, z0 + 2 + cr() * 6, ((cr() * 4) | 0) * Math.PI / 2);
    } else if (yk === 3) {
      for (let i = 0; i < 4; i++) { if (cr() > 0.45) continue; const car = pick(CARS); put('car', x0 + 1.25 + i * 2.5, z0 + 5 + (cr() - 0.5) * 0.6, cr() < 0.5 ? 0 : Math.PI, { v: CARS.indexOf(car), col: pick(CAR_COLS), size: [car[1], car[2], car[3], 'metal'] }); }
      if (cr() < 0.4) put('cone', x0 + 1 + cr() * 8, z0 + 1.2, 0);
    } else if (ch === '.' || ch === ':') {
      const openCell = !occ.test(x0 + 1, z0 + 1, x0 + 9, z0 + 9, 1); const k = cr();
      if (openCell && k < 0.2) { if (put('island', x0 + 5, z0 + 5, 0, { v: (cr() * 1000) | 0 })) { out.push({ k: 'tree', x: x0 + 5, y: 0.45, z: z0 + 5, yaw: cr() * 6, v: (cr() * 1000) | 0, s: 1.05 + cr() * 0.3 }); solid(x0 + 5, 0.45, z0 + 5, 0.55, 5, 0.55, 'wood'); } }
      else if (openCell && k < 0.3) { const hx = x0 + 3 + cr() * 4, hz = z0 + 3 + cr() * 4; put('cafe', hx, hz, cr() * 6, { v: (cr() * 1000) | 0, col: pick(CAR_COLS) }); for (let i = 0; i < 2; i++) { const a = cr() * 6.28; put('stool', hx + Math.cos(a) * 1.25, hz + Math.sin(a) * 1.25, a); } }
      else if (openCell && k < 0.38) { const hx = x0 + 3 + cr() * 4, hz = z0 + 3 + cr() * 4; const ax = cr() < 0.5; for (let i = -1; i <= 1; i++) put('bike', hx + (ax ? i * 0.75 : 0), hz + (ax ? 0 : i * 0.75), ax ? 0 : Math.PI / 2, { col: pick(CAR_COLS) }); }
      else if (openCell && k < 0.46) { const hx = x0 + 2.5 + cr() * 5, hz = z0 + 2.5 + cr() * 5; if (put('pole2', hx - 1.8, hz, 0) && put('pole2', hx + 1.8, hz, 0)) {out.push({ k: 'laundry', x: hx, y: 0, z: hz, yaw: 0, v: (cr() * 1000) | 0 });addShape(d.solids,'laundry',hx,0,hz,0,DCOL.laundry);} }
      else if (openCell && k < 0.52 && ch === ':') put('kiosk', x0 + 5, z0 + 5, ((cr() * 4) | 0) * Math.PI / 2, { v: (cr() * 2) | 0 });
      else if (k < 0.62) { for (let i = 0; i < 2; i++) put(pick(['pot', 'planter', 'crates', 'bin', 'cone', 'barrel']), x0 + 1 + cr() * 8, z0 + 1 + cr() * 8, ((cr() * 4) | 0) * Math.PI / 2, { v: (cr() * 1000) | 0, col: pick(CAR_COLS) }); }
      else if (openCell && k < 0.72) { const hx = x0 + 2 + cr() * 6, hz = z0 + 2 + cr() * 6; if (put('tree', hx, hz, cr() * 6, { v: (cr() * 1000) | 0, s: 0.9 + cr() * 0.3 })) out.push({ k: 'pit', x: hx, y: 0, z: hz, yaw: 0, v: 0 }); }
      else if (openCell && k < 0.8) { const car = pick(CARS); put('car', x0 + 3.2 + cr() * 3.6, z0 + 3.2 + cr() * 3.6, ((cr() * 4) | 0) * Math.PI / 2, { v: CARS.indexOf(car), col: pick(CAR_COLS), size: [Math.max(car[1], car[3]), car[2], Math.max(car[1], car[3]), 'metal'] }); }
      else if (openCell && k < 0.9) { const hx = x0 + 3 + cr() * 4, hz = z0 + 3 + cr() * 4; put('tree', hx, hz, cr() * 6, { v: (cr() * 1000) | 0, s: 1 + cr() * 0.35 }); for (let i = 0; i < 3; i++) { const a = cr() * 6.28; put('bush', hx + Math.cos(a) * 1.9, hz + Math.sin(a) * 1.9, a, { v: (cr() * 1000) | 0, s: 0.7 + cr() * 0.5 }); } put('bench', hx + 2.6, hz, Math.PI / 2); }
      else if (openCell) { put('dumpster', x0 + 2 + cr() * 6, z0 + 2 + cr() * 6, ((cr() * 4) | 0) * Math.PI / 2); put('crates', x0 + 2 + cr() * 6, z0 + 2 + cr() * 6, cr() * 6, { v: (cr() * 1000) | 0 }); }
      if (ch === '.') for (let i = 0; i < 2; i++) if (cr() < 0.5) put(pick(['pot', 'planter', 'cone', 'bin', 'crates', 'barrel', 'bush', 'bike', 'tires']), x0 + 0.8 + cr() * 8.4, z0 + 0.8 + cr() * 8.4, ((cr() * 4) | 0) * Math.PI / 2, { v: (cr() * 1000) | 0, col: pick(CAR_COLS), s: 0.8 + cr() * 0.3 });
    }
    // живая изгородь, каменная стенка или заборчик вдоль границы с дорогой
    if (ch === '.' && !filled.has(rr * N + c)) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (cell(c + dc, rr + dr) !== '=' || straightRoad(c + dc, rr + dr) || cr() < 0.12) continue; const ex = x0 + 5 + dc * 4.55, ez = z0 + 5 + dr * 4.55; const along = dc !== 0; const kind = cr(); const gap = (cr() * 3) | 0; for (let i = 0; i < 3; i++) { if (i === gap) continue; const sft = [-3.1, 0, 3.1][i]; if (kind < 0.4) put('hedge', ex + (along ? 0 : sft), ez + (along ? sft : 0), 0, { size: along ? [0.6, 0.8, 2.9] : [2.9, 0.8, 0.6], v: along ? 1 : 0 }); else put('lwall', ex + (along ? 0 : sft), ez + (along ? sft : 0), 0, { size: along ? [0.24, 1.15, 2.9, 'stone'] : [2.9, 1.15, 0.24, 'stone'], v: (along ? 1 : 0) + 2 * (kind < 0.62 ? 0 : kind < 0.82 ? 1 : 2) }); } }
  }
  // Молодые деревья в свободных карманах тротуара, не на линии движения.
  for(let j=1;j<N-1;j++)for(let i=1;i<N-1;i++){
    if(cell(i,j)!=='=' || (i+j)%3===1)continue;
    const row=cell(i-1,j)==='=' && cell(i+1,j)==='=' && (cell(i,j-1)==='=')!==(cell(i,j+1)==='=');
    const col=cell(i,j-1)==='=' && cell(i,j+1)==='=' && (cell(i-1,j)==='=')!==(cell(i+1,j)==='=');
    if(!row&&!col)continue;
    const side=(row?cell(i,j-1):cell(i-1,j))==='='?1:-1;
    const edge=(row?oz+j*10:ox+i*10)+(side<0?10:0);
    for(const off of [2.7,7.8,4.9]){
      const u=(row?ox+i*10:oz+j*10)+off,v=edge+bend(u,edge)+side*2.78;
      const x=row?u:v,z=row?v:u;
      if(occ.test(x-.49,z-.49,x+.49,z+.49,3)||out.some(o=>o.k==='tree'&&Math.hypot(x-o.x,z-o.z)<5.5))continue;
      if(!put('tree',x,z,0,{v:i*131+j*51,s:.72+(i+j)%4*.045}))continue;
      out.push({k:'pit',x,y:0,z,yaw:0,v:0});break;
    }
  }
  // --- ещё зелень: трава, папоротники, цветы и кусты там, где есть земля или щели у стен. Столкновений у неё нет. ---
  const gr = rng(d.def.seed * 313 + 7);
  for (let rr = 0; rr < N; rr++) for (let c = 0; c < N; c++) {
    const ch = d.cells[rr][c]; if (ch !== ',' && ch !== '.' && ch !== ':') continue; const x0 = ox + c * CELL, z0 = oz + rr * CELL; const yk = yard[rr * N + c]; const green = ch === ',' || yk === 2;
    const n = green ? 14 : yk === 3 ? 2 : 5;
    for (let i = 0; i < n; i++) {
      const x = x0 + 0.4 + gr() * 9.2, z = z0 + 0.4 + gr() * 9.2, k = gr(), v = (gr() * 1000) | 0, s = 0.7 + gr() * 0.6; if (occ.test(x - 0.35, z - 0.35, x + 0.35, z + 0.35, 1)) continue;
      if (green && k>=.9) put('bush',x,z,gr()*6.28,{v,s});
      else if (green) out.push({ k: k < 0.62 ? 'grass' : k < 0.76 ? 'fern' : 'flowers', x, y: 0, z, yaw: gr() * 6.28, v, s });
      else if (k < 0.5) out.push({ k: 'grass', x, y: 0, z, yaw: 0, v, s: s * 0.6 });
    }
    if (!green && yk !== 3 && gr() < 0.42) put((['newsbox', 'meter', 'ebox', 'barrelpl', 'barrelpl', 'bikerack', 'phone', 'sclock', 'barrelpl', 'newsbox'] as const)[(gr() * 10) | 0], x0 + 1 + gr() * 8, z0 + 1 + gr() * 8, ((gr() * 4) | 0) * Math.PI / 2, { v: (gr() * 1000) | 0 });
    if (green && gr() < 0.5) put('tree', x0 + 1.5 + gr() * 7, z0 + 1.5 + gr() * 7, gr() * 6, { v: (gr() * 1000) | 0, s: 0.85 + gr() * 0.5 });
  }
  // Размечаем только свободные от машин и деревьев отрезки улиц.
  const paths:number[][]=[];
  const rnd=rng(d.def.seed*127);
  for(let step=0;step<1800 && paths.length<10;step++){
    const horiz=rnd()<.5, x=ox+15+Math.floor(rnd()*17)*10,z=oz+15+Math.floor(rnd()*17)*10;
    if(cellAt(x,z)!=='=' || paths.some(([a,b])=>Math.hypot(a-x,b-z)<23))continue;
    const offset=(rnd()<.5?-1:1)*(3.55+rnd()*1.33);
    const ax=x+(horiz?-6:offset),az=z+(horiz?offset:-6);
    const bx=ax+(horiz?12:0),bz=az+(horiz?0:12);
    if(cellAt(ax,az)!=='='||cellAt(bx,bz)!=='='||occ.test(ax-.48,az-.48,bx+.48,bz+.48,1))continue;
    if(d.solids.some(s=>s.y-s.sy/2<1.8 && s.y+s.sy/2>.18 &&
      s.x+s.sx/2>ax-.44 && s.x-s.sx/2<bx+.44 && s.z+s.sz/2>az-.44 && s.z-s.sz/2<bz+.44))continue;
    const path=[[ax-ox,az-oz],[bx-ox,bz-oz]];
    if(rnd()<.5)path.reverse();
    const k=['woman','visitor','kid','artist','man'][paths.length%5];
    d.ents.push({t:'walker',d:d.def.id,id:'promenade'+d.def.id+'_'+paths.length,
      p:[ox+path[0][0],0,oz+path[0][1]],who:'any',yaw:Math.atan2(path[1][0]-path[0][0],path[1][1]-path[0][1]),o:{t:'walker',k,path}});
    paths.push([x,z]);
  }
  // Дворовые животные ходят только по свободным сухим отрезкам.
  const lanes:number[][]=[];
  for(let i=0;i<900 && lanes.length<12;i++){
    const x=ox+12+rnd()*176,z=oz+12+rnd()*176;
    const horiz=rnd()<.5,len=4+rnd()*3;
    const ex=x+(horiz?len:0),ez=z+(horiz?0:len);
    if(lanes.some(([a,b])=>Math.hypot(a-x,b-z)<19))continue;
    if(!['=',':','.',','].includes(cellAt(x,z))||!['=',':','.',','].includes(cellAt(ex,ez)))continue;
    if(occ.test(x-.6,z-.6,ex+.6,ez+.6,1))continue;
    if(d.solids.some(q=>q.y-q.sy/2<1 && q.y+q.sy/2>.1 && q.x+q.sx/2>x-.6 &&
      q.x-q.sx/2<ex+.6 && q.z+q.sz/2>z-.6 && q.z-q.sz/2<ez+.6))continue;
    const n=lanes.length,k=['dog','cat2','pigeon','cat3'][n%4];
    for(let j=0;j<(k==='pigeon'?3:1);j++){
      const f=j*.21;
      d.ents.push({t:'animal',id:'lane'+d.def.id+'_'+n+'_'+j,d:d.def.id,who:'any',yaw:0,
        p:[x+(ex-x)*f,0,z+(ez-z)*f],o:{t:'animal',k,roam:k==='pigeon'?undefined:[ex,ez]}});
    }
    lanes.push([x,z]);
  }
  // Образцовый квартал заполняется первым и прежним счётчиком случайности, поэтому утверждённый вид не меняется; затем тем же приёмом — весь остальной район.
  if(d.def.id===1)fillBlock(d,occ,ox+BLOCK[0],oz+BLOCK[1],ox+BLOCK[2],oz+BLOCK[3],d.def.seed*4099+17);
  fillBlock(d,occ,ox,oz,ox+CELL*N,oz+CELL*N,d.def.seed*5881+23,true,d.def.id===1?[ox+BLOCK[0],oz+BLOCK[1],ox+BLOCK[2],oz+BLOCK[3]]:undefined);
}
/** Образцовый квартал у дома Миры (ТЗ 3.0, раздел 6): границы в метрах района. */
export const BLOCK:[number,number,number,number]=[0,10,60,70];
const inBlock=(b:Bld)=>{const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;return x>=BLOCK[0]&&x<=BLOCK[2]&&z>=BLOCK[1]&&z<=BLOCK[3];};
/** Что считается «есть на что посмотреть» на уровне глаз кота. Этим же списком пользуется tests/unit/fill.test.ts. */
export const DULL=new Set(['grass','pit','wire','laundry','upole','slamp']);
export function lowThings(d:District):[number,number][]{
  const a:[number,number][]=[];
  for(const e of d.decor)if(e.y<.9 && !DULL.has(e.k))a.push([e.x,e.z]);
  for(const e of d.ents)if(e.p && e.p[1]<=1.3 && ['prop','npc','item','pick','animal','slot','hold','knock'].includes(e.t))a.push([e.p[0],e.p[2]]);
  return a;
}
/** Группы предметов у стен и во дворе: каждые 2–3 метра у земли есть что рассмотреть. Ставятся последними и своим счётчиком случайности, чтобы остальной район не сдвинулся. */
function fillBlock(d:District,occ:Occ,X0:number,Z0:number,X1:number,Z1:number,seed:number,whole=false,skip?:number[]){
  const r=rng(seed),out=(x:number,z:number)=>x<X0||x>X1||z<Z0||z>Z1||(!!skip && x>skip[0] && x<skip[2] && z>skip[1] && z<skip[3]),items=lowThings(d),{ox,oz}=d.def;
  // крайние три метра района — задворки за пограничными домами, туда не дойти
  X0=Math.max(X0,ox+3);Z0=Math.max(Z0,oz+3);X1=Math.min(X1,ox+CELL*N-3);Z1=Math.min(Z1,oz+CELL*N-3);
  // дорожки прохожих и зверей, добавленные выше, остаются свободными
  for(const e of d.ents){
    if(e.t==='walker'){const p=(e.o.path as number[][]).map(q=>[q[0]+ox,q[1]+oz]);for(let i=0;i+1<p.length;i++)occ.line(p[i][0],p[i][1],p[i+1][0],p[i+1][1],.9,16);}
    else if(e.t==='animal'){const q=e.o.roam as number[]|undefined;if(q)occ.line(e.p[0],e.p[2],q[0],q[1],.8,16);else occ.mark(e.p[0]-1,e.p[2]-1,e.p[0]+1,e.p[2]+1,16);}
  }
  const low=d.solids.filter(s=>!s.when && !s.mover && s.y-s.sy/2<1.2 && s.y+s.sy/2>.06 && s.x+s.sx/2>X0-9 && s.x-s.sx/2<X1+9 && s.z+s.sz/2>Z0-9 && s.z-s.sz/2<Z1+9),n0=low.length;
  const inside=(s:Solid,px:number,pz:number,m:number)=>{const c=Math.cos(s.angle??0),q=Math.sin(s.angle??0),dx=px-s.x,dz=pz-s.z;return Math.abs(dx*c-dz*q)<s.sx/2+m && Math.abs(dx*q+dz*c)<s.sz/2+m;};
  /** Занят ли прямоугольник: проверяем сетку точек в нём и центры мелких предметов. */
  // Сетки поиска (без них расстановка на целый район шла бы секундами): твёрдые тела по клеткам 3 м, возможные «ступеньки» по клеткам 6 м с запасом, предметы по клеткам 3 м.
  // Клетки лежат в плоских массивах; косинус и синус поворота считаются один раз на тело.
  type Rec={s:Solid;c:number;q:number;R:number};
  const gx=ox-24,gz=oz-24,SG=3,SW=Math.ceil((CELL*N+48)/SG),sg:(Rec[]|undefined)[]=new Array(SW*SW);
  const PG=6,PW=Math.ceil((CELL*N+48)/PG),pg:(Rec[]|undefined)[]=new Array(PW*PW);
  const put=(g:(Rec[]|undefined)[],W:number,C:number,e:Rec,R:number)=>{const i0=Math.max(0,Math.floor((e.s.x-R-gx)/C)),i1=Math.min(W-1,Math.floor((e.s.x+R-gx)/C)),j0=Math.max(0,Math.floor((e.s.z-R-gz)/C)),j1=Math.min(W-1,Math.floor((e.s.z+R-gz)/C));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const a=g[j*W+i];if(a)a.push(e);else g[j*W+i]=[e];}};
  const sput=(s:Solid)=>{const e:Rec={s,c:Math.cos(s.angle??0),q:Math.sin(s.angle??0),R:Math.hypot(s.sx,s.sz)/2};put(sg,SW,SG,e,e.R);if(s.y+s.sy/2>1.72 && Math.max(s.sx,s.sz)>.9)put(pg,PW,PG,e,e.R+4.3);};
  for(const s of low)sput(s);
  const IG=3,IW=Math.ceil((CELL*N+48)/IG),ig:(number[]|undefined)[]=new Array(IW*IW),iput=(x:number,z:number)=>{const i=Math.floor((x-gx)/IG),j=Math.floor((z-gz)/IG);if(i<0||j<0||i>=IW||j>=IW)return;const a=ig[j*IW+i];if(a)a.push(x,z);else ig[j*IW+i]=[x,z];};
  for(const [x,z] of items)iput(x,z);
  const hit=(x0:number,z0:number,x1:number,z1:number)=>{
    const nx=Math.max(2,Math.ceil((x1-x0)/.3)+1),nz=Math.max(2,Math.ceil((z1-z0)/.3)+1),ux=(x1-x0)/(nx-1),uz=(z1-z0)/(nz-1);
    const i0=Math.max(0,Math.floor((x0-gx)/SG)),i1=Math.min(SW-1,Math.floor((x1-gx)/SG)),j0=Math.max(0,Math.floor((z0-gz)/SG)),j1=Math.min(SW-1,Math.floor((z1-gz)/SG));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const a=sg[j*SW+i]; if(!a)continue;
      for(let n=0;n<a.length;n++){
        const e=a[n],s=e.s,R=e.R; if(s.x+R<x0||s.x-R>x1||s.z+R<z0||s.z-R>z1)continue;
        if(s.x>x0 && s.x<x1 && s.z>z0 && s.z<z1)return true;
        const hx=s.sx/2,hz=s.sz/2,c=e.c,q=e.q;
        for(let u=0;u<nx;u++){const dx=x0+ux*u-s.x;for(let v=0;v<nz;v++){const dz=z0+uz*v-s.z;if(Math.abs(dx*c-dz*q)<hx && Math.abs(dx*q+dz*c)<hz)return true;}}
      }
    }
    return false;
  };
  /** Не станет ли предмет ступенькой на низкую крышу: кот прыгает на 1,7 м, на гаражи задуман путь только с бочки. */
  const step=(x:number,z:number,top:number)=>{
    if(top<=.12)return false; const i=Math.floor((x-gx)/PG),j=Math.floor((z-gz)/PG); if(i<0||j<0||i>=PW||j>=PW)return false; const a=pg[j*PW+i]; if(!a)return false;
    for(const e of a){const s=e.s,T=s.y+s.sy/2;if(T<top+2.1 && inside(s,x,z,3))return true;}
    return false;
  };
  /** Есть ли предмет ближе R (R не больше 3 м). */
  const near=(x:number,z:number,R:number)=>{const cx=Math.floor((x-gx)/IG),cz=Math.floor((z-gz)/IG),R2=R*R;for(let j=Math.max(0,cz-1);j<=Math.min(IW-1,cz+1);j++)for(let i=Math.max(0,cx-1);i<=Math.min(IW-1,cx+1);i++){const a=ig[j*IW+i];if(a)for(let k=0;k<a.length;k+=2){const dx=a[k]-x,dz=a[k+1]-z;if(dx*dx+dz*dz<R2)return true;}}return false;};
  const add=(k:string,x:number,z:number,yaw:number,v:number,size:[number,number,number,string?],hx:number,hz:number)=>{
    const n=low.length; d.decor.push({k,x,y:0,z,yaw,v}); addShape(low,k,x,0,z,yaw,size,undefined,undefined,v); for(let i=n;i<low.length;i++)sput(low[i]); occ.mark(x-hx,z-hz,x+hx,z+hz,1); items.push([x,z]); iput(x,z);
  };
  // --- у стен: точки вдоль граней домов, гаражей, заборов и изгородей ---
  const walls=low.filter(s=>s.g!=='c' && s.sy>=.7 && s.y-s.sy/2<.25 && Math.max(s.sx,s.sz)>=1.6);
  const cand:number[]=[]; // по пять чисел на точку: место, нормаль стены, запас до угла
  for(const s of walls){
    const c=Math.cos(s.angle??0),q=Math.sin(s.angle??0);
    for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const len=nx?s.sz:s.sx; if(len<1.4)continue;
      for(let t=-len/2+.55;t<=len/2-.55;t+=.5){const lx=nx*s.sx/2+(nx?0:t),lz=nz*s.sz/2+(nz?0:t);const fx=s.x+c*lx+q*lz,fz=s.z-q*lx+c*lz;if(whole && out(fx,fz))continue;cand.push(fx,fz,c*nx+q*nz,-q*nx+c*nz,len/2-Math.abs(t));}
    }
  }
  // перемешиваем не сами точки, а их номера: порядок тот же, а памяти уходит в разы меньше
  const mix=(n:number)=>{const a=new Uint32Array(n);for(let i=0;i<n;i++)a[i]=i;for(let i=n-1;i>0;i--){const j=(r()*(i+1))|0,t=a[i];a[i]=a[j];a[j]=t;}return a;};
  const co=mix(cand.length/5);
  const big=GROUPS.map((g,i)=>g.w>=1.5?i:-1).filter(i=>i>=0),small=GROUPS.map((g,i)=>g.w<1.5?i:-1).filter(i=>i>=0);
  let last=-1;
  // сначала крупные группы, потом в оставшиеся тесные места — мелочь
  for(const [set,GAP] of [[big,2.6],[small,2.1]] as [number[],number][])for(let m=0;m<co.length;m++){
    const o=co[m]*5,fx=cand[o],fz=cand[o+1],nx=cand[o+2],nz=cand[o+3],room=cand[o+4];
    if(out(fx,fz))continue;
    let k=(r()*set.length)|0,gi=set[k]; const flip=r()<.5?1:0;
    for(let n=0;n<set.length && (gi===last || GROUPS[gi].w/2>room+.3);n++)gi=set[k=(k+1)%set.length];
    const g=GROUPS[gi]; if(g.w/2>room+.3)continue;
    const x=fx+nx*(g.l/2+.1),z=fz+nz*(g.l/2+.1); if(near(x,z,GAP)||(whole && out(x,z)))continue;
    const hx=Math.abs(nz)*g.w/2+Math.abs(nx)*g.l/2,hz=Math.abs(nx)*g.w/2+Math.abs(nz)*g.l/2;
    // само место пустое, перед ним остаётся проход не уже 1,3 м, сюжетные места и проверенные маршруты не трогаем
    if(hit(x-hx+.05,z-hz+.05,x+hx-.05,z+hz-.05))continue;
    const px=x+nx*(g.l/2+.7),pz=z+nz*(g.l/2+.7),qx=Math.abs(nz)*g.w/2+Math.abs(nx)*.6,qz=Math.abs(nx)*g.w/2+Math.abs(nz)*.6; if(hit(px-qx,pz-qz,px+qx,pz+qz))continue;
    if(occ.test(x-hx-.15,z-hz-.15,x+hx+.15,z+hz+.15,24))continue;
    if(step(x,z,g.top))continue;
    add('grp',x,z,Math.atan2(nx,nz),gi*2+flip,[g.w,.5,g.l,'wood'],hx,hz); last=gi;
  }
  // --- на открытых местах: то, что уместно посреди двора и не перегораживает проход ---
  const openG=GROUPS.map((g,i)=>g.open?i:-1).filter(i=>i>=0),paved=['planter','cone','barrel','planter','tires'],green=['bush','flowers','rock','flowers'];
  // при заполнении целого района точки сразу берутся только на дворах и дорожках: остальные всё равно отсеются
  const yard=(x:number,z:number)=>{const ch=d.cells[Math.floor((z-oz)/CELL)]?.[Math.floor((x-ox)/CELL)];return ch==='.'||ch===','||ch===':';};
  const pts:number[]=[]; for(let z=Z0+1;z<Z1;z+=1)for(let x=X0+1;x<X1;x+=1){if(whole && (!yard(x,z)||out(x,z)))continue;pts.push(x+(r()-.5)*.5,z+(r()-.5)*.5);}
  const po=mix(pts.length/2);
  for(let m=0;m<po.length;m++){
    const x=pts[po[m]*2],z=pts[po[m]*2+1];
    const ch=d.cells[Math.floor((z-oz)/CELL)]?.[Math.floor((x-ox)/CELL)]; if(ch!=='.' && ch!==',' && ch!==':')continue;
    if(skip && out(x,z))continue;
    const k1=r(),k2=r(),yaw=((r()*4)|0)*Math.PI/2+(r()-.5)*.5; if(near(x,z,2.7))continue;
    let k='grp',v=(k2*1000)|0,cs:[number,number,number,string?]=[1,.5,1,'wood'];
    if(k1<.78){const gi=openG[(k2*openG.length)|0],g=GROUPS[gi];v=gi*2+(k2*97&1);cs=[g.w,.5,g.l,'wood'];}
    else{k=ch===','?green[(k2*green.length)|0]:paved[(k2*paved.length)|0];cs=(DCOL[k]??[.6,.5,.6]) as [number,number,number,string?];}
    // свободно само место и проход вокруг него шириной 0,9 м; маршрут прохождения и сюжетные места не задеваем
    const h=Math.hypot(cs[0],cs[2])/2;
    if(occ.test(x-h-.15,z-h-.15,x+h+.15,z+h+.15,25) || hit(x-h-.9,z-h-.9,x+h+.9,z+h+.9))continue;
    if(step(x,z,k==='grp'?GROUPS[v>>1].top:cs[1]))continue;
    if(DCOL[k]||k==='grp')add(k,x,z,yaw,v,cs,h,h); else{d.decor.push({k,x,y:0,z,yaw,v});occ.mark(x-h,z-h,x+h,z+h,1);items.push([x,z]);iput(x,z);}
  }
  // --- на самих дорожках, где твёрдое ставить нельзя: плоские мелочи без столкновений (люк, классики, листья, следы лап) ---
  for(let m=0;m<po.length;m++){
    const x=pts[po[m]*2],z=pts[po[m]*2+1];
    const ch=d.cells[Math.floor((z-oz)/CELL)]?.[Math.floor((x-ox)/CELL)]; if(ch!=='.' && ch!==',' && ch!==':')continue;
    if(skip && out(x,z))continue;
    const k2=r(),yaw=r()*6.283; if(near(x,z,2.7))continue;
    const kind=ch===','?2:[0,1,3,3][(k2*4)|0],h=kind===1?1.05:.45;
    if(occ.test(x-h,z-h,x+h,z+h,1) || hit(x-h,z-h,x+h,z+h))continue;
    d.decor.push({k:'mark',x,y:0,z,yaw,v:kind+4*((k2*250)|0)}); occ.mark(x-h,z-h,x+h,z+h,1); items.push([x,z]); iput(x,z);
  }
  d.solids.push(...low.slice(n0));
}
