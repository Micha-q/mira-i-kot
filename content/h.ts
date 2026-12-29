import type { DObj, P } from '../src/world/defs';
export const props = (k: string, pts: (number[])[], extra: Record<string, any> = {}): DObj[] => pts.map((p) => ({ t: 'prop', k, at: [p[0], p[1], p[3] ?? 0] as P, yaw: p[2] ?? 0, ...extra }));
export const sparks = (d: number, list: Omit<DObj, 't'>[]): DObj[] => list.map((o, i) => ({ y: 0.9, ...o, t: 'spark', id: `s${d}_${i + 1}` }));
export const photos = (d: number, list: [string, Omit<DObj, 't'>][]): DObj[] => list.map(([name, o], i) => ({ ...o, t: 'photo', id: `ph${d}_${i + 1}`, name }));
export const picks = (grp: string, who: string, when: string, pts: number[][], k = grp): DObj[] => pts.map((p, i) => ({ t: 'pick', id: `${grp}${i + 1}`, grp, who, when, k, at: [p[0], p[1], p[2] ?? 0.5] as P }));
export const walkers = (list: [string, number[][]][]): DObj[] => list.map(([k, path]) => ({ t: 'walker', k, at: path[0] as P, path }));
export const animals = (list: [string, number, number, number?][]): DObj[] => list.map(([k, x, z, y]) => ({ t: 'animal', k, at: [x, z, y ?? 0] as P }));
