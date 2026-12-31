// Группы мелких предметов на уровне глаз кота: коробки, мешки, миски, тачка, поддоны.
// Одна таблица для картинки (src/gfx/decor.ts), столкновений (src/world/shapes.ts) и расстановки (src/world/dress.ts).
// Оси группы: x вдоль стены, z от стены наружу. Модели взяты из public/models.bin, размеры сверяет tests/unit/groups.test.ts.

/** Размеры моделей: ширина, высота, длина (метры). */
export const GSIZE: Record<string, [number, number, number]> = {
  g_bowl: [0.19, 0.08, 0.22], g_bucket: [0.27, 0.36, 0.27], g_bucketw: [0.4, 0.3, 0.4], g_box: [0.27, 0.36, 0.27], g_boxopen: [0.56, 0.42, 0.32], g_parcel: [0.62, 0.31, 0.56],
  g_claypot: [0.36, 0.13, 0.31], g_bottles: [0.41, 0.4, 0.5], g_spuds: [0.56, 0.27, 0.56], g_pallet: [1.2, 0.18, 1.2], g_fishbone: [0.12, 0.03, 0.24], g_grain: [0.7, 0.27, 0.5],
  g_kick: [0.43, 0.59, 0.92], g_trashbag: [0.63, 0.26, 0.66], g_milk: [0.09, 0.24, 0.09], g_paperbag: [0.12, 0.34, 0.23], g_sack: [0.41, 0.25, 0.62], g_skate: [0.36, 0.2, 0.78],
  g_potplant: [0.28, 0.42, 0.28], g_logs: [0.57, 0.46, 0.95], g_planks: [1.15, 0.1, 0.58], g_tin: [0.11, 0.12, 0.11], g_log: [0.24, 0.26, 0.95], g_barrow: [0.61, 0.48, 1.3],
  g_crate: [0.59, 0.42, 0.71], g_can: [0.14, 0.1, 0.14],
};
/** Предмет группы: модель, x, z, поворот, высота основания, масштаб. */
export type GItem = [string, number, number, number, number?, number?];
export interface Group { name: string; w: number; l: number; open?: boolean; items: GItem[]; /** высота самого высокого предмета */ top: number }
const Q = Math.PI / 2;
/** Общий масштаб групп: чуть крупнее настоящих размеров, чтобы предметы читались с игровой камеры. Раскладка в таблице записана в настоящих метрах. */
export const GS = 1.3;
export const GROUPS: Group[] = ([
  { name: 'коробки', w: 1.5, l: 0.8, items: [['g_parcel', -0.32, 0, 0.1], ['g_box', -0.36, -0.02, 0.5, 0.31], ['g_boxopen', 0.4, 0.04, -0.15]] },
  { name: 'мешки', w: 1.55, l: 0.8, items: [['g_grain', -0.32, 0, 0], ['g_grain', -0.28, 0.02, 0.25, 0.25, 0.9], ['g_sack', 0.48, 0.02, Q + 0.2]] },
  { name: 'кошачья столовая', w: 1.0, l: 0.7, open: true, items: [['g_bowl', -0.22, -0.05, 0.3], ['g_bowl', 0.08, 0, 1.2], ['g_milk', 0.34, -0.12, 0.5], ['g_fishbone', -0.02, 0.22, 0.9]] },
  { name: 'тачка', w: 2.3, l: 0.75, open: true, items: [['g_barrow', 0, 0, Q], ['g_bucket', 0.95, 0.05, 0.4], ['g_claypot', -0.92, 0.04, 0.2]] },
  { name: 'поддон', w: 1.3, l: 1.3, open: true, items: [['g_pallet', 0, 0, 0], ['g_crate', -0.22, -0.18, 0.15, 0.18], ['g_spuds', 0.28, 0.26, -0.2, 0.18]] },
  { name: 'мусорные мешки', w: 1.7, l: 0.95, items: [['g_trashbag', -0.38, -0.05, 0.3, 0, 1.15], ['g_trashbag', 0.26, 0, 2.1, 0, 0.95], ['g_paperbag', 0.72, -0.12, 0.6], ['g_can', 0.5, 0.36, 0], ['g_tin', -0.1, 0.4, 0]] },
  { name: 'дрова', w: 1.9, l: 0.8, open: true, items: [['g_logs', -0.45, 0, Q], ['g_log', 0.42, 0.06, Q + 0.35]] },
  { name: 'ящики с бутылками', w: 1.35, l: 0.8, items: [['g_crate', -0.28, 0, Q], ['g_bottles', -0.28, 0, 0.2, 0.42], ['g_bottles', 0.42, 0.02, -0.15]] },
  { name: 'горшки', w: 1.9, l: 0.6, open: true, items: [['g_potplant', -0.62, 0, 0], ['g_claypot', -0.2, 0.06, 0.6], ['g_potplant', 0.2, -0.02, 1, 0, 1.25], ['g_bucketw', 0.68, 0.04, 0]] },
  { name: 'самокат и доска', w: 1.9, l: 0.75, open: true, items: [['g_kick', -0.42, 0, Q], ['g_skate', 0.5, 0.03, Q - 0.3]] },
  { name: 'доски', w: 1.95, l: 0.75, items: [['g_planks', -0.2, 0, 0], ['g_bucket', 0.72, 0, 0.3], ['g_tin', 0.72, 0.3, 0]] },
  { name: 'ведро и горшок', w: 0.9, l: 0.5, open: true, items: [['g_bucketw', -0.2, 0, 0], ['g_claypot', 0.24, 0.04, 0.4]] },
  { name: 'посылка', w: 0.8, l: 0.75, open: true, items: [['g_parcel', 0, 0, 0.2]] },
  { name: 'мешок', w: 0.8, l: 0.65, items: [['g_sack', 0, 0, Q + 0.3]] },
  { name: 'цветы в горшках', w: 0.75, l: 0.45, open: true, items: [['g_potplant', -0.17, 0, 0, 0, 1.3], ['g_potplant', 0.21, 0.03, 1]] },
  { name: 'миска', w: 0.6, l: 0.45, open: true, items: [['g_bowl', -0.12, 0, 0.3], ['g_fishbone', 0.14, 0.05, 0.9]] },
] as Omit<Group, 'top'>[]).map((g) => ({ ...g, w: g.w * GS, l: g.l * GS, top: GS * Math.max(...g.items.map(([m, , , , y = 0, k = 1]) => y + GSIZE[m][1] * k)) }));
/** Вариант группы по числу v: номер набора и зеркальность. */
export function groupOf(v: number): { g: Group; flip: boolean } { return { g: GROUPS[(v >> 1) % GROUPS.length], flip: (v & 1) === 1 }; }
/** Предметы группы с учётом зеркала: модель, x, z, поворот, основание, масштаб, ширина, высота, длина по осям группы. */
export function groupItems(v: number): { m: string; x: number; z: number; yaw: number; y: number; s: number; sx: number; sy: number; sz: number }[] {
  const { g, flip } = groupOf(v);
  return g.items.map(([m, x, z, yaw, y = 0, s = 1]) => {
    const [w, h, l] = GSIZE[m], c = Math.abs(Math.cos(yaw)), q = Math.abs(Math.sin(yaw));
    const k = s * GS; return { m, x: (flip ? -x : x) * GS, z: z * GS, yaw: flip ? -yaw : yaw, y: y * GS, s: k, sx: (w * c + l * q) * k, sy: h * k, sz: (w * q + l * c) * k };
  });
}
