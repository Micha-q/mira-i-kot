import { compileDistrict } from '../src/world/layout';
import { dressWorld } from '../src/world/dress';
import type { District } from '../src/world/defs';
import { d1 } from './d1'; import { d2 } from './d2'; import { d3 } from './d3'; import { d4 } from './d4'; import { d5 } from './d5';
import { CLEAR } from './clear';
export const DEFS = [d1, d2, d3, d4, d5];
let cache: District[] | null = null;
/** Мир без уличных украшений: нужен, чтобы записать маршрут тестового игрока. */
export function rawWorld(): District[] { return DEFS.map(compileDistrict); }
export function world(): District[] { if (!cache) { cache = DEFS.map(compileDistrict); dressWorld(cache, CLEAR); } return cache; }
