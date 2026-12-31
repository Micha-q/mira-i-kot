// Строит картинку района из его описания: земля, дома, заборы, лестницы, провода, предметы.
import * as THREE from 'three';
import { CELL, N, type Bld, type Climb, type District, type Side, type Solid, type Wire } from '../world/defs';
import { rng, sideInfo } from '../world/layout';
import { GB, mix, shade } from './gb';
import { drawDecor } from './decor';
import { drawBuilding, vine, type SignQ } from './facade';
import { garden, streetSurface } from './garden';
import { drawGround } from './ground';
import { drawProp } from './props';
import { KIT, KitBatch } from './kit';
import { kitProp, type KitSet } from './kitmap';

export interface Mats { opaque: THREE.MeshLambertMaterial; lit: THREE.MeshLambertMaterial; glass: THREE.MeshLambertMaterial }
export interface CondMesh { obj: THREE.Object3D; when: string }
export interface HollowView { b: Bld; H: number; plane: THREE.Plane; lit: THREE.MeshLambertMaterial; gl: THREE.MeshLambertMaterial; glBase: number }
/** Кровля комнаты на крыше: прячется, пока герой под ней. */
export interface LidView { obj: THREE.Object3D; r: number[] }
export interface DistrictView { group: THREE.Group; cond: CondMesh[]; hollow: HollowView[]; lids: LidView[]; lamps: number[][]; water: THREE.BufferGeometry | null; signs: SignQ[] }
type Set3 = { g: GB; lit: GB; gl: GB; signs: SignQ[] };
const mk = (signs: SignQ[] = []): Set3 => ({ g: new GB(), lit: new GB(), gl: new GB(), signs });
const WIN_DARK = 0x3a4a63, WIN_LIT = 0x51607a;

/** Прямоугольник на стене: t — вдоль стены, out — насколько выступает. */
function wq(gb: GB, si: ReturnType<typeof sideInfo>, t: number, y: number, w: number, h: number, out: number, col: number) {
  const p = (tt: number, yy: number) => [si.x + si.ax * tt + si.nx * out, yy, si.z + si.az * tt + si.nz * out];
  const a = p(t - w / 2, y), b = p(t + w / 2, y), c = p(t + w / 2, y + h), d = p(t - w / 2, y + h);
  if (-si.az * si.nx + si.ax * si.nz < 0) gb.quad(b, a, d, c, col); else gb.quad(a, b, c, d, col);
}
/** Брусок, заданный вдоль стены. */
function wbox(gb: GB, si: ReturnType<typeof sideInfo>, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, col: number, o: any = {}) {
  const xa = si.x + si.ax * t0 + si.nx * o0, xb = si.x + si.ax * t1 + si.nx * o1, za = si.z + si.az * t0 + si.nz * o0, zb = si.z + si.az * t1 + si.nz * o1;
  gb.box(Math.min(xa, xb), y0, Math.min(za, zb), Math.max(xa, xb), y1, Math.max(za, zb), col, o);
}

function fenceLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0x8a6a4a; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 0.45));
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n - 0.012 / L * n * 0.2; const c = shade(col, i % 2 ? 0.94 : 1.04);
    if (ax) g.box(x0 + L * a, y0, z0, x0 + L * b, y1 - (i % 2) * 0.08, z1, c, { ao: 0.2 }); else g.box(x0, y0, z0 + L * a, x1, y1 - (i % 2) * 0.08, z0 + L * b, c, { ao: 0.2 }); }
}
function gateLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0x4d6a8a; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(2, Math.round(L / 0.28));
  for (let i = 0; i <= n; i++) { const a = i / n; if (ax) g.cube(x0 + L * a, y0, s.z, 0.07, y1 - y0, 0.07, col); else g.cube(s.x, y0, z0 + L * a, 0.07, y1 - y0, 0.07, col); }
  for (const y of [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15]) g.box(ax ? x0 : s.x - 0.06, y, ax ? s.z - 0.06 : z0, ax ? x1 : s.x + 0.06, y + 0.1, ax ? s.z + 0.06 : z1, shade(col, 0.8));
}
function barrierLook(g: GB, s: Solid) {
  const x0 = s.x - s.sx / 2, z0 = s.z - s.sz / 2; const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.round(L / 1);
  for (const y of [0.55, 1.15]) for (let i = 0; i < n; i++) { const a = (i / n) * L, b = ((i + 1) / n) * L; const c = i % 2 ? 0xf4f1e8 : 0xe8552f; if (ax) g.box(x0 + a, y, s.z - 0.07, x0 + b, y + 0.3, s.z + 0.07, c, { ao: 0 }); else g.box(s.x - 0.07, y, z0 + a, s.x + 0.07, y + 0.3, z0 + b, c, { ao: 0 }); }
  for (let i = 0; i <= n; i += 4) { const a = (i / n) * L; g.cube(ax ? x0 + a : s.x, 0, ax ? s.z : z0 + a, 0.18, 1.6, 0.18, 0x5a6570); g.ball(ax ? x0 + a : s.x, 1.75, ax ? s.z : z0 + a, 0.16, 0.16, 0.16, 0xf2b63c, 6, 4); }
}
function drawSolid(S: Set3, s: Solid, d: District) {
  const g = S.g; const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2; const col = s.col ?? 0xb08a5a;
  switch (s.vis) {
    case 'conduit': {
      const radius=s.sy/2;
      const tube=(lo:number,hi:number,r:number,color:number)=>g.loft(
        [lo,hi].map(x=>({c:[x,s.y,s.z],r:[0,0,-r],u:[0,r,0]})),
        color,{seg:12,capA:true,capB:true});
      tube(x0,x1,radius,col);
      for(const x of [x0+.23,s.x-2.14,s.x+2.14,x1-.23]){
        tube(x-.06,x+.06,radius+.033,0x475962);
        g.torus(x+.045,s.y,s.z,radius+.035,.016,0xc4c4ae,'x',12,4);
      }
      break;
    }
    case 'crate': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.2, top: shade(col, 1.12) }); g.box(x0 - 0.02, y1 - 0.12, z0 - 0.02, x1 + 0.02, y1 - 0.04, z1 + 0.02, shade(col, 0.7), { ao: 0 }); g.box(x0 - 0.02, y0 + 0.04, z0 - 0.02, x1 + 0.02, y0 + 0.12, z1 + 0.02, shade(col, 0.7), { ao: 0 }); break;
    case 'awning': { const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(2, Math.round(L / 0.5)); for (let i = 0; i < n; i++) { const c = i % 2 ? col : 0xfff6e6; if (ax) g.box(x0 + (L * i) / n, y0, z0, x0 + (L * (i + 1)) / n, y1, z1, c, { ao: 0 }); else g.box(x0, y0, z0 + (L * i) / n, x1, y1, z0 + (L * (i + 1)) / n, c, { ao: 0 }); } break; }
    case 'fence': fenceLook(g, s); break;
    case 'gate': gateLook(g, s); break;
    case 'barrier': barrierLook(g, s); break;
    case 'bridge': { g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.25, top: shade(col, 1.08) }); const ax = s.sx >= s.sz; for (const k of [0, 1]) { if (ax) g.box(x0, y1, k ? z1 - 0.14 : z0, x1, y1 + 0.1, k ? z1 : z0 + 0.14, shade(col, 0.78), { ao: 0 }); else g.box(k ? x1 - 0.14 : x0, y1, z0, k ? x1 : x0 + 0.14, y1 + 0.1, z1, shade(col, 0.78), { ao: 0 }); } break; }
    case 'aqueduct': { g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.15, top: shade(col, 1.07) }); const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 4)); for (let i = 0; i < n; i++) { const c = (i + 0.5) / n; if (ax) g.box(x0 + L * c - 1.3, y0 - 0.6, z0 + 0.1, x0 + L * c + 1.3, y0, z1 - 0.1, shade(col, 0.8), { ao: 0.3 }); else g.box(x0 + 0.1, y0 - 0.6, z0 + L * c - 1.3, x1 - 0.1, y0, z0 + L * c + 1.3, shade(col, 0.8), { ao: 0.3 }); } break; }
    case 'pillar': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.3 }); g.box(x0 - 0.15, y0, z0 - 0.15, x1 + 0.15, y0 + 0.4, z1 + 0.15, shade(col, 0.85), { ao: 0.2 }); break;
    case 'plank': case 'floor': { const ax = s.sx >= s.sz; const W = ax ? s.sz : s.sx; const n = Math.max(1, Math.round(W / 0.5)); for (let i = 0; i < n; i++) { const c = shade(col, i % 2 ? 0.93 : 1.03); if (ax) g.box(x0, y0, z0 + (W * i) / n, x1, y1, z0 + (W * (i + 1)) / n, c, { ao: 0 }); else g.box(x0 + (W * i) / n, y0, z0, x0 + (W * (i + 1)) / n, y1, z1, c, { ao: 0 }); } break; }
    case 'dome': g.ball(s.x, y0, s.z, s.sx / 2, s.sy, s.sz / 2, col, 16, 10, 0.25); g.box(s.x - 0.5, y0 + s.sy * 0.55, s.z - 0.3, s.x + s.sx / 2 - 0.4, y0 + s.sy * 0.98, s.z + 0.3, shade(col, 0.6), { ao: 0 }); break;
    case 'trunk': g.cyl(s.x, y0, s.z, s.sx / 2 + 0.15, s.sx / 2 - 0.1, s.sy, col, 9, { ao: 0.3 }); break;
    case 'wall': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.1 }); break;
    case 'ac': { const ax = s.sx >= s.sz; g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.12, top: shade(col, 0.92) }); for (let i = 1; i <= 4; i++) { const y = y0 + (s.sy * i) / 5; if (ax) g.box(x0 + 0.06, y - 0.015, z0 - 0.012, x1 - 0.06, y + 0.015, z1 + 0.012, 0x9aa2a8, { ao: 0 }); else g.box(x0 - 0.012, y - 0.015, z0 + 0.06, x1 + 0.012, y + 0.015, z1 - 0.06, 0x9aa2a8, { ao: 0 }); } for (const k of [0.15, 0.85]) { if (ax) g.box(x0 + s.sx * k - 0.03, y0 - 0.22, z0, x0 + s.sx * k + 0.03, y0, z1, 0x5f6a78, { ao: 0 }); else g.box(x0, y0 - 0.22, z0 + s.sz * k - 0.03, x1, y0, z0 + s.sz * k + 0.03, 0x5f6a78, { ao: 0 }); } break; }
    case 'rail': { const ax = s.sx >= s.sz, L = ax ? s.sx : s.sz, n = Math.max(1, Math.round(L / 0.9)); for (const y of [y1 - 0.07, y0 + s.sy * 0.45]) g.box(x0, y, z0, x1, y + 0.07, z1, col, { ao: 0 }); for (let i = 0; i <= n; i++) { const t = (L * i) / n; if (ax) g.box(Math.min(x1 - 0.07, x0 + t), y0, z0, Math.min(x1, x0 + t + 0.07), y1, z1, shade(col, 0.85), { ao: 0 }); else g.box(x0, y0, Math.min(z1 - 0.07, z0 + t), x1, y1, Math.min(z1, z0 + t + 0.07), shade(col, 0.85), { ao: 0 }); } break; }
    case 'roofslab': g.box(x0, y0, z0, x1, y1, z1, col, { ao: 0.08, top: shade(col, 1.08) }); break;
    case 'none': case 'bld': break;
    default: g.box(x0, y0, z0, x1, y1, z1, col, { ao: s.sy > 0.5 ? 0.18 : 0.04 });
  }
  void d;
}
function drawClimb(g: GB, c: Climb, leaf: number[], r: () => number) {
  const tx = c.nz, tz = -c.nx; const bx = c.x + c.nx * 0.09, bz = c.z + c.nz * 0.09; const H = c.y1 - c.y0;
  if (c.kind === 'ladder') {
    for (const s of [-0.24, 0.24]) g.cube(bx + tx * s, c.y0, bz + tz * s, 0.06, H + 0.5, 0.06, 0x5a6570, { ao: 0.05 });
    for (let y = c.y0 + 0.3; y < c.y1 + 0.3; y += 0.36) g.beam([bx - tx * 0.24, y, bz - tz * 0.24], [bx + tx * 0.24, y, bz + tz * 0.24], 0.022, 0x8a96a2);
  } else if (c.kind === 'pipe') {
    g.cyl(c.x + c.nx * 0.13, c.y0, c.z + c.nz * 0.13, 0.085, 0.085, H, 0x7d8a94, 7, { ao: 0.05 });
    for (let y = c.y0 + 0.5; y < c.y1; y += 1.4) g.cyl(c.x + c.nx * 0.13, y, c.z + c.nz * 0.13, 0.12, 0.12, 0.08, 0x5a6570, 7);
  } else if (c.kind === 'ivy') {
    g.at(c.x, 0, c.z, Math.atan2(c.nx, c.nz)); vine(g, r, c.y0, c.y1, leaf, c.y0 < 0.3);
    // Плющ, который начинается на крыше или балконе, растёт из глиняного горшка с землёй, а не из воздуха.
    if (c.y0 >= 0.3) { g.cyl(0, c.y0, 0.2, 0.13, 0.18, 0.3, 0xb5653f, 9, { ao: 0.12 }); g.cyl(0, c.y0 + 0.26, 0.2, 0.2, 0.2, 0.05, 0xc77a4f, 9); g.disc(0, c.y0 + 0.312, 0.2, 0.16, 0x4c3a2c, 9); }
    g.at();
  }
}
function drawWire(g: GB, w: Wire) {
  if (w.kind === 'rope') g.beam(w.a, w.b, 0.03, 0x9a8468); else if (w.kind === 'flags') {
    g.beam(w.a, w.b, 0.015, 0x4a4a4a); const L = Math.hypot(w.b[0] - w.a[0], w.b[2] - w.a[2]); const n = Math.round(L / 0.6); const fc = [0xe85d4a, 0xf2c84b, 0x4aa3df, 0x6cc070, 0xf28ab2];
    for (let i = 0; i < n; i++) { const t0 = (i + 0.15) / n, t1 = (i + 0.85) / n, tm = (i + 0.5) / n; const P = (t: number, dy: number) => [w.a[0] + (w.b[0] - w.a[0]) * t, w.a[1] + (w.b[1] - w.a[1]) * t + dy, w.a[2] + (w.b[2] - w.a[2]) * t]; g.tri(P(t0, 0), P(t1, 0), P(tm, -0.4), fc[i % 5]); g.tri(P(t1, 0), P(t0, 0), P(tm, -0.4), fc[i % 5]); }
  } else g.beam(w.a, w.b, 0.022, 0x2b2f36);
}

/** Крупные украшения, заметные издалека. */
const FAR = new Set(['car', 'tree', 'upole', 'wire', 'kiosk', 'wtower', 'hut', 'rooftank', 'vend', 'stand', 'stall', 'dumpster', 'island', 'lwall', 'hedge', 'laundry']);
export function* buildDistrict(d: District, M: Mats, cellAt: (x: number, z: number) => string): Generator<void,DistrictView> {
  const r = rng(d.def.seed * 7919 + 13); const group = new THREE.Group(); group.name = 'district' + d.def.id;
  const S = mk(); const cond: CondMesh[] = []; const hollow: HollowView[] = []; const lids: LidView[] = []; const pal = d.def.pal;
  const hsets = new Map<Bld, Set3>();
  for (const b of d.blds) if (b.def.hollow) hsets.set(b, mk());
  const owner = (x: number, y: number, z: number): Set3 => { for (const [b, s] of hsets) if (x > b.x0 - 0.3 && x < b.x1 + 0.3 && z > b.z0 - 0.3 && z < b.z1 + 0.3 && y < b.h + 0.5) return s; return S; };
  const fills = new Set<number>(); for (const b of d.blds) if ((b as any).fill) fills.add(Math.floor((b.z0 - d.def.oz) / CELL) * N + Math.floor((b.x0 - d.def.ox) / CELL));
  const lamps: number[][] = []; const ground=new GB(); const water = drawGround(ground, d, cellAt, fills);
  const K: KitSet | undefined = KIT.size ? { far: new KitBatch(), near: new KitBatch() } : undefined;
  // Мелкие детали фасадов и уличная мелочь лежат в одном наборе «вблизи».
  const nearG = new GB(), nearF = new GB(); // nearF — плоская мелочь без тени
  for (const b of d.blds) {
    yield;
    const kh = (b as any).kit as [string, number, number, number, number] | undefined;
    if (K && kh && K.far.add(kh[0], (b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2, kh[1], kh[2], kh[3], kh[4])) continue;
    const br = rng(b.seed); const hs = hsets.get(b); const H = b.def.hollow === true ? b.h : (b.def.hollow as number | undefined);
    const others = (x: number, z: number) => d.blds.some((o) => o !== b && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1) || cellAt(x, z) === ' ';
    const parts=[S.g,S.lit,S.gl,nearG,nearF], offsets=parts.map(g=>g.pl), start=S.signs.length;
    drawBuilding(hs ? { ...hs, signs: S.signs } : { ...S, near: nearG, flat: nearF }, b, d, br, H && H < b.h ? H : 0, others);
    if (b.angle) {
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,c=Math.cos(b.angle),s=Math.sin(b.angle);
      const turn=(a:Float32Array|number[],i:number,px:number,pz:number)=>{
        const u=a[i]-px,v=a[i+2]-pz;
        a[i]=px+u*c+v*s;a[i+2]=pz+v*c-u*s;
      };
      parts.forEach((g,j)=>{for(let i=offsets[j];i<g.pl;i+=3){turn(g.p,i,x,z);turn(g.n,i,0,0);}});
      for(let i=start;i<S.signs.length;i++) for(const v of S.signs[i].p)turn(v,0,x,z);
    }
    if (hs && H) {
      const fc = b.def.floorCol ?? 0xc9a06c; const nP = Math.round((b.x1 - b.x0) / 0.8);
      for (let i = 0; i < nP; i++) hs.g.quad([b.x0 + ((b.x1 - b.x0) * i) / nP, 0.012, b.z1], [b.x0 + ((b.x1 - b.x0) * (i + 1)) / nP, 0.012, b.z1], [b.x0 + ((b.x1 - b.x0) * (i + 1)) / nP, 0.012, b.z0], [b.x0 + ((b.x1 - b.x0) * i) / nP, 0.012, b.z0], shade(fc, i % 2 ? 0.94 : 1.02));
      // потолок и плинтус: изнутри видно только само помещение
      if (!b.def.glass) {
        const cy = H - 0.03, cc = mix(b.def.col ?? pal.wall[0], 0xffffff, 0.72); hs.g.quad([b.x0, cy, b.z0], [b.x1, cy, b.z0], [b.x1, cy, b.z1], [b.x0, cy, b.z1], cc);
        const nx = Math.max(1, Math.round((b.x1 - b.x0) / 6)), nz = Math.max(1, Math.round((b.z1 - b.z0) / 6));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const lx = b.x0 + ((b.x1 - b.x0) * (i + 0.5)) / nx, lz = b.z0 + ((b.z1 - b.z0) * (j + 0.5)) / nz; hs.g.cube(lx, cy - 0.3, lz, 0.03, 0.3, 0.03, 0x4a4a52, { ao: 0 }); hs.g.cyl(lx, cy - 0.52, lz, 0.3, 0.12, 0.22, 0xf2b84b, 10, { ao: 0 }); hs.lit.ball(lx, cy - 0.5, lz, 0.11, 0.11, 0.11, 0xfff3c0, 7, 5, 0); }
        const bc = shade(fc, 0.62), t = 0.47; for (const [x0, z0, x1, z1] of [[b.x0 + 0.4, b.z0 + 0.4, b.x1 - 0.4, b.z0 + t], [b.x0 + 0.4, b.z1 - t, b.x1 - 0.4, b.z1 - 0.4], [b.x0 + 0.4, b.z0 + 0.4, b.x0 + t, b.z1 - 0.4], [b.x1 - t, b.z0 + 0.4, b.x1 - 0.4, b.z1 - 0.4]]) hs.g.box(x0, 0.012, z0, x1, 0.14, z1, bc, { ao: 0 });
      }
    }
  }
  const wallCol = (s: Solid): number => { for (const b of hsets.keys()) if (s.x > b.x0 - 0.3 && s.x < b.x1 + 0.3 && s.z > b.z0 - 0.3 && s.z < b.z1 + 0.3) return b.def.col ?? pal.wall[0]; return pal.wall[0]; };
  for (const s of d.solids) {
    yield;
    if (s.vis === 'none' || s.vis === 'bld' || s.gable) continue;
    const x0 = s.x - s.sx / 2, x1 = s.x + s.sx / 2, y0 = s.y - s.sy / 2, y1 = s.y + s.sy / 2, z0 = s.z - s.sz / 2, z1 = s.z + s.sz / 2;
    if (s.lid) { const t = mk(); drawSolid(t, s, d); const mesh = new THREE.Mesh(t.g.geo(), M.opaque); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); lids.push({ obj: mesh, r: s.lid }); continue; }
    const tgt = s.when ? mk() : owner(s.x, y0, s.z);
    if (s.vis === 'wall' && !s.col) { const wc = wallCol(s); tgt.g.box(x0, y0, z0, x1, y1, z1, mix(wc, 0xffffff, 0.12), { ao: y0 < 0.1 ? 0.22 : 0.04 }); }
    else if (s.vis === 'glass') {
      tgt.gl.box(x0, y0, z0, x1, y1, z1, 0xbfe6ea, { ao: 0 });
      const ax = s.sx >= s.sz; const L = ax ? s.sx : s.sz; const n = Math.max(1, Math.round(L / 2.5));
      if (s.sy > 0.5) { for (let i = 0; i <= n; i++) { const t = i / n; tgt.g.cube(ax ? x0 + L * t : s.x, y0, ax ? s.z : z0 + L * t, ax ? 0.12 : s.sx + 0.06, s.sy, ax ? s.sz + 0.06 : 0.12, 0xf4f4ee, { ao: 0.05 }); } for (const y of [y0, y0 + 2.2, y1 - 0.12]) if (y < y1) tgt.g.box(x0 - 0.03, y, z0 - 0.03, x1 + 0.03, y + 0.12, z1 + 0.03, 0xf4f4ee, { ao: 0 }); }
      else for (let i = 0; i <= n; i++) { const t = i / n; tgt.g.cube(ax ? x0 + L * t : s.x, y0 - 0.02, ax ? s.z : z0 + L * t, ax ? 0.12 : s.sx, s.sy + 0.04, ax ? s.sz : 0.12, 0xf4f4ee, { ao: 0 }); }
    } else if (s.vis === 'ceil') { /* крышу рисует drawBuilding */ }
    else if (s.vis === 'door') { tgt.g.box(x0, y0, z0, x1, y1, z1, 0x8a5a3c, { ao: 0.15 }); const ax = s.sx >= s.sz; tgt.g.ball(ax ? x1 - 0.25 : s.x, 1.05, ax ? s.z : z1 - 0.25, ax ? 0.06 : s.sx / 2 + 0.06, 0.06, ax ? s.sz / 2 + 0.06 : 0.06, 0xf2c84b, 6, 4, 0); }
    else if (s.vis === 'shutter') tgt.g.box(x0, y0, z0, x1, y1, z1, 0x6f9ab8, { ao: 0.05 });
    else drawSolid(tgt, s, d);
    if (s.when) for (const [gb, m] of [[tgt.g, M.opaque], [tgt.gl, M.glass]] as [GB, THREE.Material][]) if (gb.count) { const mesh = new THREE.Mesh(gb.geo(), m); mesh.castShadow = m === M.opaque; mesh.receiveShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: s.when }); }
  }
  for (const c of d.climbs) { const cr = rng(Math.round(c.x * 31 + c.z * 17)); if (c.when) { const gb = new GB(); drawClimb(gb, c, pal.leaf, cr); const mesh = new THREE.Mesh(gb.geo(), M.opaque); mesh.castShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: c.when }); } else drawClimb(owner(c.x - c.nx * 0.6, c.y0, c.z - c.nz * 0.6).g, c, pal.leaf, cr); }
  for (const w of d.wires) { if (w.when) { const gb = new GB(); drawWire(gb, w); const mesh = new THREE.Mesh(gb.geo(), M.opaque); mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: w.when }); } else drawWire(S.g, w); }
  for (const e of d.ents) {
    if (e.t !== 'prop') continue; const k = e.o.k as string; const pr = rng(Math.round(e.p[0] * 13 + e.p[2] * 7 + 5));
    const tgt = e.o.when ? mk() : owner(e.p[0], e.p[1], e.p[2]);
    if (K && !e.o.when && tgt === S && kitProp(K, k, e.p[0], e.p[1], e.p[2], e.o.yaw ?? e.yaw ?? 0, pr)) { if (k === 'lamp') { S.lit.ball(e.p[0], e.p[1] + 3.52, e.p[2], 0.15, 0.2, 0.15, 0xfff3c0, 7, 5, 0); lamps.push([e.p[0], e.p[1] + 3.85, e.p[2]]); } continue; }
    tgt.g.at(e.p[0], e.p[1], e.p[2], e.o.yaw ?? e.yaw ?? 0); drawProp(tgt.g, k, pr, { leaf: pal.leaf, trim: pal.trim }); tgt.g.at();
    if (k === 'lamp') { tgt.lit.ball(e.p[0], e.p[1] + 3.82, e.p[2], 0.2, 0.2, 0.2, 0xfff3c0, 7, 5, 0); lamps.push([e.p[0], e.p[1] + 3.85, e.p[2]]); }
    if (e.o.when && tgt.g.count) { const mesh = new THREE.Mesh(tgt.g.geo(), M.opaque); mesh.castShadow = true; mesh.visible = false; group.add(mesh); cond.push({ obj: mesh, when: e.o.when }); }
  }
  // мелочь рисуется отдельно и только вблизи: издалека её всё равно не видно
  const near = { ...S, g: nearG, kit: K }, flat = { ...S, g: nearF, kit: K }; const SK = { ...S, kit: K, fine: nearG };
  let batch=0;
  for (const e of d.decor) { if(++batch%96===0)yield; const dr = rng(Math.round(e.x * 17 + e.z * 29 + e.v)); drawDecor(FAR.has(e.k) ? SK : e.k === 'mark' ? flat : near, e, pal.leaf, dr); }
  yield;
  if (K) { K.far.build(group, 1); K.near.build(group, 3); }
  function* add(gb: GB, m: THREE.Material, cast: boolean, nearOnly = false) { if (!gb.count) return; for (const geo of gb.tiles(nearOnly ? 20 : 28)) {yield; const mesh = new THREE.Mesh(geo, m); mesh.castShadow = cast; mesh.receiveShadow = true; mesh.userData.tile = nearOnly ? 2 : 1; group.add(mesh); } };
  yield* add(ground,streetSurface(d,M.opaque),false);garden(group,d);
  yield;
  yield* add(near.g, M.opaque, true, true); yield* add(nearF, M.opaque, false, true);
  yield;
  yield* add(S.g, M.opaque, true); yield* add(S.lit, M.lit, false); yield* add(S.gl, M.glass, false);
  yield;
  for (const [b, hs] of hsets) {
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e6); const H = b.def.hollow === true ? b.h : (b.def.hollow as number);
    const mo = M.opaque.clone(), ml = M.lit.clone(), mg = M.glass.clone(); for (const m of [mo, ml, mg]) { m.clippingPlanes = [plane]; m.clipShadows = true; }
    yield* add(hs.g, mo, true); yield* add(hs.lit, ml, false); yield* add(hs.gl, mg, false); hollow.push({ b, H, plane, lit: ml, gl: mg, glBase: mg.opacity });
  }
  return { group, cond, hollow, lids, lamps, water: water.count ? water.geo() : null, signs: S.signs };
}
export { N, CELL };
