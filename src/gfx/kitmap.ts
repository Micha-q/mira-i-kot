// Какая готовая модель заменяет какой предмет города и до какого размера она подгоняется.
// Размеры столкновений остаются прежними: модель вписывается в ту же коробку, что и раньше.
import { hasGarden } from './garden';
import type { Decor } from '../world/defs';
import { CARS } from '../world/dress';
import { mix } from './gb';
import { KIT, type KitBatch } from './kit';

export interface KitSet { far: KitBatch; near: KitBatch }
type R = () => number;
const CARK: Record<string, string[]> = { kei: ['car_kei0', 'car_kei1'], hatch: ['car_hatch0', 'car_hatch1'], sedan: ['car_sedan0', 'car_sedan1'], truck: ['car_truck0'], van: ['car_van0', 'car_van1'], taxi: ['car_taxi0'], retro: ['car_retro0'], wagon: ['car_wagon0'] };
const TREES = ['tree0', 'tree1', 'tree4', 'tree0', 'tree0', 'tree1', 'tree4', 'tree3', 'tree1'];
const TINT = [0xffffff, 0xf2ffe2, 0xfff6dc, 0xe8f6d6, 0xffffff, 0xf6ffd0];
const BUSH = ['qbush1', 'shrub5', 'qbush1', 'shrub0', 'qbush1', 'shrub1', 'qbush1', 'shrub2', 'shrub5'];
const POTS = ['pot0', 'pot1', 'pot2', 'pot4', 'pot5'];
const SMALLG = ['flower0', 'flower1', 'grass2', 'flower0', 'grass1', 'flower1', 'clover'];

/** Вписать модель в коробку (ширина, высота, длина); ноль — «как получится», тогда берётся среднее от заданных. */
function fit(kb: KitBatch, n: string, x: number, y: number, z: number, yaw: number, w = 0, h = 0, l = 0, tint = 0xffffff): boolean {
  const md = KIT.get(n); if (!md) return false; const s = md.size; const a = [w ? w / s.x : 0, h ? h / s.y : 0, l ? l / s.z : 0]; const giv = a.filter((v) => v > 0); const avg = giv.length ? giv.reduce((p, c) => p + c, 0) / giv.length : 1;
  return kb.add(n, x, y, z, yaw, a[0] || avg, a[1] || avg, a[2] || avg, tint);
}
const off = (x: number, z: number, yaw: number, dx: number, dz: number): [number, number] => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
function patch(kb: KitBatch, x: number, y: number, z: number, r: R, n: number, spread: number, list = SMALLG) { let ok = false; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * spread; const n2 = list[(r() * list.length) | 0]; ok = kb.add(n2, x + Math.cos(a) * d, y, z + Math.sin(a) * d, r() * 6.28, (n2[0] === 'f' ? 0.5 : 0.8) + r() * 0.5) || ok; } return ok; }

/** Уличная мелочь, машины, зелень. Возвращает true, если предмет поставлен готовой моделью. */
export function kitDecor(K: KitSet, e: Decor, r: R): boolean {
  if(hasGarden() && e.y<=.06 && (e.k==='grass'||e.k==='fern'||e.k==='flowers'))return true;
  const v = e.v, s = e.s ?? 1, { x, y, z, yaw } = e; const F = K.far, Nr = K.near;
  switch (e.k) {
    case 'car': { const c = CARS[v % CARS.length]; const ns = CARK[c[0]]; return fit(F, ns[(v >> 3) % ns.length], x, y, z, yaw, c[1], c[2], c[3], mix(e.col ?? 0xffffff, 0xffffff, 0.78)); }
    case 'tree': { const n = TREES[v % TREES.length]; const k = (6.4 * s * (0.92 + (v % 5) * 0.04)) / 7; return F.add(n, x, y, z, yaw, k * (1.18 + (v % 3) * 0.06), k, k * (1.18 + (v % 4) * 0.04), TINT[v % TINT.length]); }
    case 'bush': { const n = BUSH[v % BUSH.length]; const k = s * (n[0] === 'q' ? 1.15 : 0.85); return Nr.add(n, x, y, z, yaw, k, k * (0.9 + (v % 4) * 0.06), k, TINT[v % TINT.length]); }
    case 'hedge': return fit(F, 'hedge', x, y, z, yaw + (v === 1 ? Math.PI / 2 : 0), 2.95, 1.0, 0.8);
    case 'flowers': return patch(Nr, x, y, z, r, 4 + (v % 4), 0.6);
    case 'grass': return patch(Nr, x, y, z, r, 3 + (v % 4), 0.9 * s, ['grass2', 'grass1', 'grass2', 'grass2', 'clover', 'grass1', 'flower0', 'grass2', 'flower1']);
    case 'fern': return Nr.add(v % 3 ? 'fern' : 'plant1', x, y, z, yaw, 0.45 * s, 0.9 * s, 0.45 * s);
    case 'cone': return Nr.add('cone', x, y, z, yaw);
    case 'scooter': return fit(Nr, 'moped', x, y, z, yaw, .60, 1.05, 1.6);
    case 'bike': return fit(Nr, 'bike', x, y, z, yaw, 0.48, 0.97, 1.64);
    case 'hydrant': return Nr.add('hydrant', x, y, z, yaw);
    case 'bollard': return Nr.add('bollard', x, y, z, yaw);
    case 'bin': return v % 2 ? fit(Nr, 'bin', x, y, z, yaw, 0.56, 0.95, 0.56) : fit(Nr, 'bin2', x, y, z, yaw, 0.56, 0.98, 0.62);
    case 'pot': { const n = POTS[v % POTS.length]; const md = KIT.get(n); if (!md) return false; const k = ((v % 5 === 0 ? 0.6 : 0.48) / Math.max(md.size.x, md.size.z)); return Nr.add(n, x, y, z, yaw, k, k * 1.05, k); }
    case 'planter': { if (!fit(Nr, 'winbox', x, y, z, yaw, 1.7, 0.46, 0.56)) return false; for (const dx of [-0.55, 0, 0.55]) { const [px, pz] = off(x, z, yaw, dx + (r() - 0.5) * 0.1, 0); const n = ['shrub4', 'flower0', 'flower1', 'plant0', 'shrub5'][(r() * 5) | 0]; const md = KIT.get(n)!; const k = (0.42 + r() * 0.12) / Math.max(md.size.x, md.size.z); Nr.add(n, px, y + 0.3, pz, r() * 6.28, k); } return true; }
    case 'mailbox': return fit(Nr, 'mailbox', x, y, z, yaw, 0.52, 1.2, 0.6);
    case 'vend': return fit(F, 'vend', x, y, z, yaw, 1.05, 1.9, 0.82);
    case 'bench': return fit(Nr, v % 2 ? 'bench' : 'bench2', x, y, z, yaw, 2.0, 1.0, 0.8);
    case 'dumpster': return fit(F, 'dumpster', x, y, z, yaw, 2.45, 1.5, 1.45);
    case 'kiosk': return fit(F, 'newsstand', x, y, z, yaw, 1.95, 2.75, 2.1);
    case 'wtower': return fit(F, 'wtower', x, y, z, yaw, 2.5, 4.0, 2.5);
    case 'dish': return Nr.add('dish', x, y, z, yaw, 1.1);
    case 'phone': return fit(F, 'phone', x, y, z, yaw, 1.15, 2.5, 1.15);
    case 'newsbox': return fit(Nr, 'newsbox', x, y, z, yaw, 0.72, 1.15, 0.72);
    case 'meter': return Nr.add('meter', x, y, z, yaw);
    case 'ebox': return fit(Nr, 'ebox', x, y, z, yaw, 1.0, 1.4, 0.9);
    case 'barrelpl': return Nr.add('barrelpl', x, y, z, yaw);
    case 'sclock': return F.add('clock', x, y, z, yaw);
    case 'bikerack': return Nr.add('bikerack', x, y, z, yaw);
    case 'rock': return fit(Nr, ['qrock0', 'qrock1', 'qrock2'][v % 3], x, y, z, yaw, 1.0, 0.62, 0.9);
    default: return false;
  }
}

/** Крупные вещи из описаний районов (скамьи, фонари, фонтан, качели…). */
export function kitProp(K: KitSet, k: string, x: number, y: number, z: number, yaw: number, r: R): boolean {
  const F = K.far, Nr = K.near;
  switch (k) {
    case 'tree': { const n = TREES[(r() * 8) | 0]; const s = (5.6 + r() * 1.2) / 7; return F.add(n, x, y, z, r() * 6.28, s, s, s, TINT[(r() * TINT.length) | 0]); }
    case 'lamp': return F.add('lamp', x, y, z, yaw, 1, 0.94, 1);
    case 'bench': return fit(Nr, 'bench', x, y, z, yaw, 1.8, 0.95, 0.78);
    case 'dumpster': return fit(F, 'dumpster', x, y, z, yaw, 2.0, 1.45, 1.2);
    case 'car': return fit(F, ['car_sedan0', 'car_sedan1', 'car_hatch0', 'car_wagon0'][(r() * 4) | 0], x, y, z, yaw, 1.9, 1.4, 4.2);
    case 'stall': return fit(F, 'stall', x, y, z, yaw, 3.2, 2.8, 2.4);
    case 'bin': return fit(Nr, 'bin', x, y, z, yaw, 0.56, 0.95, 0.56);
    case 'hydrant': return Nr.add('hydrant', x, y, z, yaw, 1.05);
    case 'fountain': return fit(F, 'fountain', x, y, z, yaw, 5.0, 4.4, 5.0);
    case 'statue': return F.add('statue', x, y, z, yaw, 1.05);
    case 'kiosk': return fit(F, 'newsstand', x, y, z, yaw, 2.6, 2.85, 2.6);
    case 'slide': return fit(F, 'slide', x, y, z, yaw, 1.2, 2.2, 3.2);
    case 'sandbox': return F.add('sandbox', x, y, z, yaw);
    case 'swing': return F.add('swing', x+Math.sin(yaw)*.32, y, z+Math.cos(yaw)*.32, yaw);
    case 'carousel': return F.add('carousel', x, y, z, yaw);
    case 'boat': return fit(F, 'rowboat', x, y - 0.1, z, yaw, 1.9, 1.2, 4.0);
    case 'bush': { const n = BUSH[(r() * BUSH.length) | 0]; return Nr.add(n, x, y, z, r() * 6.28, n[0] === 'q' ? 1.25 : 0.95); }
    case 'flowers': return patch(Nr, x, y, z, r, 7, 0.65);
    case 'bollard': return fit(Nr, 'bollard', x, y, z, yaw, 0.34, 0.8, 0.34);
    default: return false;
  }
}
