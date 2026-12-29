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

export interface Opening { side: Side; off?: number; w?: number; open?: string; y?: number; hole?: boolean }
export interface BDef {
  h: number;
  /** Пустотелое здание: true — на всю высоту, число — высота комнаты, выше сплошной блок. */
  hollow?: number | true;
  roof?: 'flat' | 'gable' | 'dome' | 'none';
  col?: number;
  roofCol?: number;
  inset?: number;
  open?: Opening[];
  /** Название крыши для списка «40 крыш». */
  roofName?: string;
  glass?: boolean;
  style?: 'house' | 'panel' | 'garage' | 'shop' | 'ware' | 'old' | 'tower' | 'kiosk' | 'plain' | 'container';
  floorCol?: number;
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

export interface Bld { name?: string; d: number; x0: number; z0: number; x1: number; z1: number; h: number; def: BDef; seed: number }
export interface Solid {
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
}
export interface Climb { x: number; z: number; y0: number; y1: number; nx: number; nz: number; who: Who; when?: string; kind: string; d: number }
export interface Wire { a: V3; b: V3; kind: string; when?: string; d: number }
export interface Mover { id: string; a: V3; b: V3; s: V3; when: string; speed: number; col: number; look: string; g?: 'w' | 'c'; ride?: WhoReq; loop?: boolean; d: number; circle?: { c: V3; r: number; phase: number } }
export interface Ent { t: string; id: string; d: number; p: V3; who: WhoReq; o: DObj; yaw: number }
export interface Zone { x0: number; z0: number; x1: number; z1: number; open: string }
export interface District {
  def: DDef; cells: string[][]; blds: Bld[]; byName: Record<string, Bld>;
  solids: Solid[]; climbs: Climb[]; wires: Wire[]; movers: Mover[]; ents: Ent[]; zones: Zone[];
  anchors: Record<string, [number, number]>;
}
