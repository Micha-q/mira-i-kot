// Общие типы мира. Этот файл и layout.ts не зависят от браузера: их используют и игра, и тесты.
export type Who = 'mira' | 'cat';
export type WhoReq = Who | 'any';
export type V3 = [number, number, number];
export type Side = 'N' | 'S' | 'E' | 'W';
/** Точка: имя якоря на карте или [x, z] / [x, z, y] в метрах от угла района. */
export type P = string | [number, number] | [number, number, number];

export const CELL = 10;
export const N = 20;
export const DSIZE = CELL * N;

export interface Opening { side: Side; off?: number; w?: number; open?: string; y?: number; hole?: boolean; clearance?: number }
export interface BDef {
  h: number;
  /** Первый этаж жилого дома занят лавкой: витрины вместо окон со стороны входа. */
  shopG?: boolean;
  /** Пустотелое здание: true — на всю высоту, число — высота комнаты, выше сплошной блок. */
  hollow?: number | true;
  roof?: 'flat' | 'gable' | 'dome' | 'none';
  col?: number;
  roofCol?: number;
  inset?: number;
  /** Отступы от краёв клетки по сторонам: запад, север, восток, юг. */
  ins?: [number, number, number, number];
  open?: Opening[];
  /** Название крыши для списка «40 крыш». */
  roofName?: string;
  glass?: boolean;
  style?: 'house' | 'panel' | 'garage' | 'shop' | 'ware' | 'old' | 'tower' | 'kiosk' | 'plain' | 'container';
  floorCol?: number;
  /** Фасад вручную: по сторонам, строка на этаж снизу вверх, знак на пролёт. 0–7 — вид окна (1 — балкон, 6 — глухая стена), d — дверь, s — витрина, w — окно. */
  fac?: Partial<Record<Side, string[]>>;
}
export interface DObj { t: string; id?: string; at?: P; on?: string; in?: string; side?: Side; off?: number | [number, number]; out?: number; y?: number; [k: string]: any }
export interface Pal { wall: number[]; roof: number[]; trim: number; ground: number; road: number; grass: number; plaza: number; leaf: number[]; fog: number }
export interface DDef {
  id: number; name: string; ox: number; oz: number; seed: number; pal: Pal;
  map: string[];
  b: Record<string, BDef>;
  /** Тип земли под якорями (строчные буквы на карте). По умолчанию «.». */
  ground?: Record<string, string>;
  style?: BDef['style'];
  roof?: BDef['roof'];
  objs: DObj[];
}

/** Пролёт фасада: f[этаж] — что в нём: 0 окно, 1 балкон, 2 окно и кондиционер, 3 окно и цветы, 4 окно и козырёк, 5 окно со ставнями, 6 глухая стена, 7 широкое окно. */
export interface Bay { t: number; w: number; kind: 'win' | 'door' | 'shop' | 'garage' | 'none'; f: number[] }
/** Мелкая деталь первого этажа: k — вид, t — место вдоль стены, v — размер (ширина окна под решёткой). */
export interface GDet { k: 'grille' | 'well' | 'board' | 'tap' | 'feeder' | 'cellar' | 'rail' | 'milk' | 'saucer'; t: number; v?: number }
export interface FacadeSide { side: Side; len: number; bays: Bay[]; open: boolean; /** Детали первого этажа обычного дома: рисуются в src/gfx/facade.ts, твёрдые формы ставит dress.ts. */ gd?: GDet[] }
export interface Plan { style: string; roof: string; nf: number; fh: number; y0: number; sides: FacadeSide[]; doorSide: Side; sign: number; filler?: boolean; /** Фасад задан вручную: балконы не убираются. */ lock?: boolean; /** Характер фасада в образцовом квартале: обрамление окон, углы, детали у входа. */ look?: { head: number; quoin: number } }
export interface Bld { angle?: number; ascent?: V3[]; name?: string; d: number; x0: number; z0: number; x1: number; z1: number; h: number; def: BDef; seed: number; plan?: Plan }
export interface Solid {
  angle?: number;
  x: number; y: number; z: number; sx: number; sy: number; sz: number;
  /** w — для всех, c — опора только для кота, m — преграда только для Миры. */
  g?: 'w' | 'c' | 'm';
  when?: string;
  mover?: string;
  surf?: string;
  bounce?: boolean;
  col?: number;
  /** Двускатная крыша: высота конька и ось. */
  gable?: { rh: number; axis: 'x' | 'z' };
  vis?: string;
  /** Кровля комнаты на крыше: исчезает, пока герой внутри, и не мешает камере. */
  lid?: number[];
}
export interface Climb { x: number; z: number; y0: number; y1: number; nx: number; nz: number; who: Who; when?: string; kind: string; d: number }
export interface Wire { a: V3; b: V3; kind: string; when?: string; d: number }
export interface Mover { id: string; a: V3; b: V3; s: V3; when: string; speed: number; col: number; look: string; g?: 'w' | 'c'; ride?: WhoReq; loop?: boolean; d: number; circle?: { c: V3; r: number; phase: number } }
export interface Ent { t: string; id: string; d: number; p: V3; who: WhoReq; o: DObj; yaw: number }
/** Украшение улицы: модель или собранный кодом предмет. Столкновение (если есть) лежит отдельно в solids. */
export interface Decor { k: string; x: number; y: number; z: number; yaw: number; v: number; col?: number; to?: V3; s?: number }
export interface Zone { x0: number; z0: number; x1: number; z1: number; open: string }
/** Место в городе, которое задаёт форму улицам: переулок с рядами домов, площадь, сквер. Координаты мировые. */
export interface Place { k: 'lane' | 'square' | 'park'; pts: [number, number][]; w: number; r?: number; rz?: number; name?: string }
export interface District {
  def: DDef; cells: string[][]; blds: Bld[]; byName: Record<string, Bld>; places?: Place[];
  solids: Solid[]; climbs: Climb[]; wires: Wire[]; movers: Mover[]; ents: Ent[]; zones: Zone[];
  anchors: Record<string, [number, number]>;
  decor: Decor[];
  /** Участки земли, которые не застраиваются: над ними идут маршруты наверх. */
  keeps?: number[][];
  /** Вид двора по клеткам: 0 — плиты, 2 — газон, 3 — стоянка. */
  yard?: number[];
}
