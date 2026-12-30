import type { DObj, P } from '../src/world/defs';
export const props = (k: string, pts: (number[])[], extra: Record<string, any> = {}): DObj[] => pts.map((p) => ({ t: 'prop', k, at: [p[0], p[1], p[3] ?? 0] as P, yaw: p[2] ?? 0, ...extra }));
export const sparks = (d: number, list: Omit<DObj, 't'>[]): DObj[] => list.map((o, i) => ({ y: 0.9, ...o, t: 'spark', id: `s${d}_${i + 1}` }));
export const photos = (d: number, list: [string, Omit<DObj, 't'>][]): DObj[] => list.map(([name, o], i) => ({ ...o, t: 'photo', id: `ph${d}_${i + 1}`, name }));
export const picks = (grp: string, who: string, when: string, pts: number[][], k = grp): DObj[] => pts.map((p, i) => ({ t: 'pick', id: `${grp}${i + 1}`, grp, who, when, k, at: [p[0], p[1], p[2] ?? 0.5] as P }));
export const walkers = (list: [string, number[][]][]): DObj[] => list.map(([k, path]) => ({ t: 'walker', k, at: path[0] as P, path }));
export const animals = (list: [string, number, number, number?][]): DObj[] => list.map(([k, x, z, y]) => ({ t: 'animal', k, at: [x, z, y ?? 0] as P }));

/** Двор между глухими стенами. Сначала тележка Миры, затем лаз и нажимная плита Мрака. */
export function passage(x:number,z:number,id:string,blue=false):DObj[]{
  const gate=id+'Gate', trim=blue?0x3c7887:0x45836d, result:DObj[]=[
    {t:'fence',a:[x-10,z-3.5],b:[x-10,z+3.5],h:3.3,gap:.5,col:trim},
    {t:'fence',a:[x-10,z-3.5],b:[x-3.5,z-3.5],h:3.3,col:trim},
    {t:'fence',a:[x-10,z+3.5],b:[x-8,z+3.5],h:3.3,col:trim},
    {t:'gate',a:[x-8,z+3.5],b:[x-5.7,z+3.5],h:3.3,open:gate},
    {t:'fence',a:[x-5.7,z+3.5],b:[x-3.5,z+3.5],h:3.3,col:trim},
    {t:'push',id:id+'Cart',at:[x-10.81,z],to:[x-10.81,z-2.25],s:[1.3,1.1,1.46],look:'cart'},
    {t:'plate',id:gate,at:[x-6.9,z+2.12],who:'cat',sticky:true},
    {t:'nap',id:id+'Rest',at:[x,z+1.55]},
    ...props('plant',[[x-8.9,z-2.6],[x+2.45,z+2.5],[x+4.3,z-2.45]]),
    ...props('rug',[[x,z+1.3]]),...props('shelf',[[x,z-2.7]]),
    ...props(blue?'sofa':'bed',[[x-1.6,z+2.2]]),
    ...props('barrel',[[x+5.73,z+1.12],[x-5.73,z-1.12]]),
    ...animals([[blue?'cat2':'cat3',x+1.65,z-1.9]]),
  ];
  for(const side of [-1,1]){
    const u=x+3.5*side,v=z+side*.65;
    // Аккумулятор снаружи, комод внутри, подоконник непрерывен по ширине стены.
    for(const dir of [-1,1]){
      result.push({t:'box',at:[u+dir*side*(dir===1?.58:.94),v],s:[1.12,2.1,1.68],vis:'crate',col:dir===1?0x87a3a8:0xc7915d});
    }
    result.push({t:'box',at:[x+side*1.05,v],s:[1.02,1.04,1.05],vis:'crate',col:0xaa7146});
    for(const dz of [-.91,.91])result.push({t:'box',at:[u,v+dz,2.08],s:[.26,1.26,.11],col:trim});
    result.push({t:'box',at:[u,v,3.29],s:[.35,.12,2.1],col:trim});
  }
  return result;
}
export const throughWindows=[
  {side:'W' as const,off:-.65,hole:true,w:1.72,y:2.1,clearance:1.2},
  {side:'E' as const,off:.65,hole:true,w:1.72,y:2.1,clearance:1.2},
];
