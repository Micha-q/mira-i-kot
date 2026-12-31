import type { BDef, DObj, P, Side } from '../src/world/defs';

/**
 * Высотка: шестиэтажная башня T и трёхэтажная пристройка W с настоящей комнатой на крыше.
 * Мрак поднимается по ящику, маркизе и кондиционерам, Мира — по строительным лесам; дальше — труба и плющ на башню,
 * балкон и лоджия на четвёртом этаже, провод к гнезду на столбе. Дверь комнаты изнутри открывает только Мрак (люк в кровле),
 * сундук в комнате — для Миры, сундук на лоджии — для Мрака.
 * Всё задаётся в местных координатах: u вдоль x (0–20), v вдоль z (0–10); flip зеркалит u.
 */
export interface HighSpec { d: number; x: number; z: number; flip?: boolean; T: string; W: string; wall: number; wall2: number; roof: number; giveM: string; giveC: string; npc: string }
export const TH = 18.7, WH = 9.7, RH = 3, FL3 = ((TH - 0.5) / 6) * 3;
/** Кондиционеры на стене пристройки: левый край и верх. */
export const ACS = [[12.1, 3.7], [13.3, 4.9], [12.1, 6.1], [13.3, 7.3], [12.1, 8.5]];
export const HIGH: HighSpec[] = [
  { d: 1, x: 40, z: 20, T: 'T', W: 'W', wall: 0xe6c9a8, wall2: 0xd9dfd2, roof: 0xa7523a, giveM: 'm_h1', giveC: 'c_h1', npc: 'gran' },
  { d: 2, x: 110, z: 10, T: 'Y', W: 'Z', wall: 0xd9c4b0, wall2: 0xcbd6dc, roof: 0x7d4a3c, giveM: 'm_h2', giveC: 'c_h2', npc: 'man' },
  { d: 3, x: 160, z: 80, T: 'Y', W: 'Z', wall: 0xe9d8a6, wall2: 0xdfe6d0, roof: 0x5f8a6a, giveM: 'm_h3', giveC: 'c_h3', npc: 'woman' },
  { d: 4, x: 160, z: 80, T: 'Y', W: 'Z', wall: 0xc98f72, wall2: 0xd8d2c4, roof: 0x56708a, giveM: 'm_h4', giveC: 'c_h4', npc: 'kid' },
  { d: 5, x: 170, z: 30, flip: true, T: 'Y', W: 'Z', wall: 0xf0e0c8, wall2: 0xe6c4c0, roof: 0x8a4a5a, giveM: 'm_h5', giveC: 'c_h5', npc: 'gramps' },
];
/** Точка шаблона в координатах района. */
export const hp = (s: HighSpec, u: number, v: number): [number, number] => [s.x + (s.flip ? 20 - u : u), s.z + v];

export function high(s: HighSpec): { b: Record<string, BDef>; objs: DObj[]; sparks: Omit<DObj, 't'>[] } {
  const n = s.d, fl = !!s.flip; const E: Side = fl ? 'W' : 'E', Wd: Side = fl ? 'E' : 'W'; const sg = fl ? -1 : 1;
  const at = (u: number, v: number, y = 0): P => { const p = hp(s, u, v); return [p[0], p[1], y]; };
  const rev = (rows: string[]) => (fl ? rows.map((r) => r.split('').reverse().join('')) : rows);
  const o: DObj[] = [];
  const B = (u0: number, v0: number, y0: number, u1: number, v1: number, y1: number, ex: Record<string, any> = {}) => o.push({ t: 'box', at: at((u0 + u1) / 2, (v0 + v1) / 2, y0), s: [u1 - u0, y1 - y0, v1 - v0], ...ex });
  const b: Record<string, BDef> = {
    [s.T]: { h: TH, ins: fl ? [0, 1.5, 1.5, 1.5] : [1.5, 1.5, 0, 1.5], col: s.wall, roof: 'flat', style: 'panel', fac: { S: rev(['ds', '20', '35', '61', '01', '70']), N: rev(['ww', '03', '20', '05', '30', '02']), [Wd]: ['ww', '20', '03', '50', '02', '30'] } },
    [s.W]: { h: WH, ins: fl ? [1.5, 1.5, 0, 1.5] : [0, 1.5, 1.5, 1.5], col: s.wall2, roof: 'flat', style: 'shop', fac: { S: rev(['ss', '63', '65']), N: rev(['ww', '20', '03']), [E]: ['ww', '00', '00'] } },
  };
  const lidRect = [...hp(s, fl ? 17.3 : 11.6, 2.3), ...hp(s, fl ? 11.6 : 17.3, 7.7), WH, WH + RH];
  const lid = { lid: lidRect, vis: 'roofslab', col: s.roof, surf: 'metal' };
  const wall = { vis: 'wall', col: s.wall, surf: 'stone' }, wood = 0xb98d55;
  o.push({ t: 'keep', a: at(1, 8.5), b: at(21.2, 15.4) }, { t: 'keep', a: at(18.5, 1), b: at(21.2, 9) });
  // --- путь Мрака: ящик, маркиза магазина (она твёрдая), пять кондиционеров ---
  // штабель стоит перед кромкой маркизы и почти вровень с ней
  B(16.7, 10.8, 0, 17.9, 11.9, 1.2, { vis: 'crate', col: wood, surf: 'wood' }); B(16.7, 9.6, 0, 17.9, 10.8, 1.2, { vis: 'crate', col: 0xa67c46, surf: 'wood' }); B(16.8, 9.65, 1.2, 17.8, 10.7, 2.3, { vis: 'crate', col: 0xc79a5e, surf: 'wood' });
  for (const [u, y] of ACS) B(u, 8.5, y - 0.6, u + 1, 9.05, y, { vis: 'ac', col: 0xdfe2e4, surf: 'metal' });
  // --- путь Миры: строительные леса в три яруса ---
  const decks: [number, number, number][] = [[3.2, 2, 8], [6.4, 3, 8], [WH, 2, 7]];
  for (const [y, v0, v1] of decks) { B(18.5, v0, y - 0.12, 20.3, v1, y, { vis: 'plank', col: wood, surf: 'wood' }); B(20.22, v0, y, 20.3, v1, y + 0.95, { vis: 'rail', col: 0x8a6a4a, surf: 'wood' }); }
  B(18.5, 2, 3.2, 20.22, 2.08, 4.15, { vis: 'rail', col: 0x8a6a4a, surf: 'wood' }); B(18.5, 7.92, 6.4, 20.22, 8, 7.35, { vis: 'rail', col: 0x8a6a4a, surf: 'wood' }); B(18.5, 2, WH, 20.22, 2.08, WH + 0.95, { vis: 'rail', col: 0x8a6a4a, surf: 'wood' });
  for (const v of [2.06, 5, 7.94]) B(20.2, v - 0.06, 0, 20.32, v + 0.06, WH + 1.1, { vis: 'post', col: 0x7a8290, surf: 'metal' });
  o.push({ t: 'climb', at: at(19.4, 8), y0: 0, y1: 3.2, face: 'S' }, { t: 'climb', at: at(19.4, 3), y0: 3.2, y1: 6.4, face: 'N' }, { t: 'climb', at: at(19.4, 7), y0: 6.4, y1: WH, face: 'S' });
  // --- комната на крыше пристройки ---
  const y0 = WH, y1 = WH + RH, wy0 = y0 + 1, wy1 = y0 + 2.2;
  B(11.6, 2.3, y0, 11.85, 7.7, y1, wall); // запад
  const win = (v0: number, v1: number, u0: number, u1: number) => { B(11.85, v0, y0, u0, v1, y1, wall); B(u1, v0, y0, 17.05, v1, y1, wall); B(u0, v0, y0, u1, v1, wy0, wall); B(u0, v0, wy1, u1, v1, y1, wall); B(u0, (v0 + v1) / 2 - 0.04, wy0, u1, (v0 + v1) / 2 + 0.04, wy1, { vis: 'glass' }); B(u0 - 0.06, v0 - 0.08, wy0 - 0.08, u1 + 0.06, v1 + 0.08, wy0, { vis: 'box', col: 0xf4f1e8, surf: 'stone' }); };
  win(2.3, 2.55, 13.9, 15.1); win(7.45, 7.7, 12.6, 13.8);
  B(17.05, 2.3, y0, 17.3, 4.45, y1, wall); B(17.05, 5.55, y0, 17.3, 7.7, y1, wall); B(17.05, 4.45, y0 + 2.1, 17.3, 5.55, y1, wall);
  B(17.1, 4.45, y0, 17.25, 5.55, y0 + 2.1, { vis: 'door', when: `!h${n}door`, surf: 'wood' });
  // кровля с люком для Мрака
  const hu0 = 12.3, hu1 = 12.82, hv0 = 3, hv1 = 3.52;
  B(11.4, 2.1, y1, hu0, 7.9, y1 + 0.2, lid); B(hu1, 2.1, y1, 17.5, 7.9, y1 + 0.2, lid); B(hu0, 2.1, y1, hu1, hv0, y1 + 0.2, lid); B(hu0, hv1, y1, hu1, 7.9, y1 + 0.2, lid);
  B(hu0 - 0.1, hv1 + 0.02, y1 + 0.2, hu1 + 0.1, hv1 + 0.12, y1 + 0.8, { ...lid, vis: 'box', col: 0x6f7a80 });
  // ящики на террасе: по ним Мрак забирается на кровлю
  B(17.55, 3.2, y0, 18.45, 4.1, y0 + 1.5, { vis: 'crate', col: wood, surf: 'wood' }); B(17.55, 2.3, y0, 18.45, 3.2, y0 + 1.5, { vis: 'crate', col: 0xa67c46, surf: 'wood' }); B(17.55, 2.3, y0 + 1.5, 18.45, 3.2, y0 + 2.95, { vis: 'crate', col: 0xc79a5e, surf: 'wood' });
  o.push({ t: 'latch', id: `h${n}door`, at: at(16.95, 6.2, y0 + 0.55), look: 'bolt', icon: '🔓' });
  o.push({ t: 'lever', id: `h${n}chest`, at: at(12.6, 6.85, y0), who: 'mira', once: true, look: 'chest', give: s.giveM, icon: '🎁' });
  o.push({ t: 'prop', k: 'bed', at: at(15.9, 3.35, y0), yaw: 0 }, { t: 'prop', k: 'rug', at: at(14.6, 5.1, y0), yaw: 0 }, { t: 'prop', k: 'plant', at: at(16.55, 7, y0), yaw: 0 }, { t: 'prop', k: 'shelf', at: at(12.25, 5.2, y0), yaw: fl ? -1.57 : 1.57 });
  // --- на башню: труба для Миры и плющ для Мрака ---
  o.push({ t: 'pipe', on: s.T, side: E, off: 1.5, y0 }, { t: 'ivy', on: s.T, side: E, off: -1.5, y0 });
  // --- лоджия на четвёртом этаже башни ---
  const ly = FL3;
  B(2, 8.5, ly - 0.14, 5.25, 10.3, ly, { vis: 'box', col: 0xd9d2c4, surf: 'stone' }); B(2, 10.2, ly, 5.25, 10.3, ly + 0.92, wall); B(2, 8.5, ly, 2.12, 10.2, ly + 2.6, wall);
  B(1.9, 8.5, ly + 2.6, 5.35, 10.4, ly + 2.74, { vis: 'box', col: s.roof, surf: 'metal' });
  B(3.05, 8.5, ly, 4.15, 8.54, ly + 2.1, { vis: 'box', col: 0x7a4e36, g: 'c' }); B(2.95, 8.5, ly, 3.05, 8.56, ly + 2.2, { vis: 'box', col: 0xf4f1e8, g: 'c' }); B(4.15, 8.5, ly, 4.25, 8.56, ly + 2.2, { vis: 'box', col: 0xf4f1e8, g: 'c' }); B(2.95, 8.5, ly + 2.1, 4.25, 8.56, ly + 2.2, { vis: 'box', col: 0xf4f1e8, g: 'c' }); B(3.25, 8.54, ly + 1.1, 3.95, 8.57, ly + 1.8, { vis: 'box', col: 0xbfe0ee, g: 'c' });
  o.push({ t: 'prop', k: 'plant', at: at(2.5, 8.85, ly), yaw: 0 });
  o.push({ t: 'latch', id: `h${n}box`, at: at(4.55, 9.25, ly), look: 'chest', give: s.giveC, icon: '🎁' }, { t: 'nap', at: at(2.75, 9.4, ly) });
  // --- провод к гнезду на столбе ---
  B(15.88, 14.48, 0, 16.12, 14.72, 7.5, { vis: 'post', col: 0x8a6a4a, surf: 'wood' }); B(15.45, 14.05, 7.5, 16.55, 15.15, 7.62, { vis: 'plank', col: wood, surf: 'wood' });
  o.push({ t: 'wire', a: at(17.9, 8.38, WH + 0.1), b: at(16, 14.2, 7.64) });
  // --- у входа ---
  o.push({ t: 'prop', k: 'bench', at: at(7.6, 10.4), yaw: 0 }, { t: 'prop', k: 'bin', at: at(9.6, 9.3), yaw: 0 }, { t: 'prop', k: 'crate', at: at(11.2, 9.4), yaw: 0.2 }, { t: 'prop', k: 'flowers', at: at(2.6, 10.2), yaw: 0 }, { t: 'prop', k: 'barrel', at: at(18.6, 10.3), yaw: 0 });
  o.push({ t: 'prop', k: 'flowers', at: at(14.7, 9.25), yaw: 0 }, { t: 'prop', k: 'sign', at: at(13.2, 11.3), yaw: 0.3 }, { t: 'prop', k: 'hydrant', at: at(1.6, 12.6), yaw: 0 }, { t: 'prop', k: 'feeder', at: at(9.9, 12.4), yaw: 0 });
  // --- уголок на крыше башни и цветы у парапета пристройки ---
  o.push({ t: 'prop', k: 'telescope', at: at(2.5, 5.7, TH), yaw: fl ? 0.8 : -0.8 }, { t: 'prop', k: 'plant', at: at(2.2, 7.9, TH), yaw: 0 }, { t: 'prop', k: 'table', at: at(6.4, 7.5, TH), yaw: 0.2 }, { t: 'prop', k: 'bench', at: at(4.3, 7.8, TH), yaw: 0 });
  o.push({ t: 'prop', k: 'flowers', at: at(14, 1.9, WH), yaw: 0 }, { t: 'prop', k: 'plant', at: at(16.3, 1.9, WH), yaw: 0 });
  // --- крыша башни: будка выхода и вентиляция ---
  B(1.9, 2, TH, 4.1, 4.2, TH + 2.1, wall); B(1.75, 1.85, TH + 2.1, 4.25, 4.35, TH + 2.25, { vis: 'roofslab', col: s.roof, surf: 'metal' }); B(7.3, 2.1, TH, 8.4, 2.9, TH + 0.8, { vis: 'ac', col: 0xdfe2e4, surf: 'metal' });
  // --- задание района: его даёт житель у подъезда ---
  o.push({ t: 'npc', id: `h${n}npc`, k: s.npc, at: at(5.6, 11.4), giver: `p${20 + n}`, yaw: 0 });
  if (n === 2) o.push({ t: 'lever', id: 'h2mast', at: at(7.6, 6.4, TH), who: 'mira', once: true, look: 'lever', icon: '🚩' }, { t: 'latch', id: 'h2flag', at: at(8.3, 4.6, TH), look: 'flag', req: 'h2mast', icon: '🚩' });
  if (n === 3) { o.push({ t: 'lever', id: 'h3line', at: at(18.1, 8.05, WH), who: 'mira', once: true, look: 'lever', icon: '🧺' }); ([[12.6, 8.78, ACS[2][1]], [15, 5, WH + RH + 0.2], [7.9, 9, FL3], [3, 7, TH]] as number[][]).forEach(([u, v, y], i) => o.push({ t: 'pick', id: `hsock${i + 1}`, grp: 'hsock', who: 'cat', when: 'p23.on', k: 'sock', at: at(u, v, y + 0.35) })); }
  if (n === 4) o.push({ t: 'pick', id: 'h4kit1', grp: 'h4kit', who: 'mira', when: 'p24.on', k: 'kitten', at: at(13.2, 4.6, WH + 0.3) });
  if (n === 5) o.push({ t: 'mark', id: 'h5top', at: at(5.75, 5, TH) });
  const sp: Omit<DObj, 't'>[] = [{ at: at(5.75, 5, TH) }, { at: at(16, 14.6, 7.62) }];
  return { b, objs: o, sparks: sp };
}
