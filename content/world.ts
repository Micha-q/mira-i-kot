import { compileDistrict } from '../src/world/layout';
import type { District } from '../src/world/defs';
import { d1 } from './d1'; import { d2 } from './d2'; import { d3 } from './d3'; import { d4 } from './d4'; import { d5 } from './d5';
export const DEFS = [d1, d2, d3, d4, d5];
let cache: District[] | null = null;
export function world(): District[] { return (cache ??= DEFS.map(compileDistrict)); }
