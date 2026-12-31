// Всё, что в городе живое или подвижное: рычаги, вещи, огоньки, платформы, жители, животные.
import { CatBody } from './catbody';
import * as THREE from 'three';
import type { Ent, V3 } from '../world/defs';
import type { Sim } from '../sim/sim';
import type { MoverState } from '../sim/phys';
import { OUTFITS } from '../quests/quests';
import { GB, shade } from './gb';
import { gear } from './props';
import { animalRig, miraRig, mrakRig, npcRig, type ActorMats, type Pose, type Rig } from './actors';
import type { Particles } from './fx';

export interface EMats extends ActorMats { opaque: THREE.Material; lit: THREE.Material; glowTex: THREE.Texture; ghost: THREE.Material }
const METAL = 0x6a7480, DARK = 0x39424e, WOOD = 0xb98d55, DWOOD = 0x7a5a3c, GOLD = 0xf2c84b, RED = 0xd8493c;

/** Вещи, которые носят, сбивают и собирают. */
export function drawItem(g: GB, lit: GB, k: string, seed = 0) {
  switch (k) {
    case 'key': g.cyl(0, 0.02, 0, 0.12, 0.12, 0.04, GOLD, 10); g.cyl(0, 0.021, 0, 0.06, 0.06, 0.042, 0x9a7a1c, 8); g.box(-0.03, 0.02, 0.1, 0.03, 0.06, 0.42, GOLD, { ao: 0 }); g.box(0.03, 0.02, 0.3, 0.1, 0.06, 0.34, GOLD, { ao: 0 }); g.box(0.03, 0.02, 0.37, 0.12, 0.06, 0.41, GOLD, { ao: 0 }); break;
    case 'ball': g.ball(0, 0.22, 0, 0.22, 0.22, 0.22, 0xf4f1e8, 10, 8, 0.2); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.ball(Math.cos(a) * 0.17, 0.22 + Math.sin(a * 2) * 0.1, Math.sin(a) * 0.17, 0.07, 0.07, 0.07, RED, 5, 4, 0); } g.ball(0, 0.4, 0, 0.08, 0.05, 0.08, 0x4aa3df, 5, 3, 0); break;
    case 'bread': g.ball(0, 0.09, 0, 0.1, 0.09, 0.36, 0xd9a05a, 8, 6, 0.25); for (const z of [-0.18, -0.06, 0.06, 0.18]) g.box(-0.07, 0.16, z, 0.07, 0.185, z + 0.03, 0xf2d6a0, { ao: 0 }); break;
    case 'fuse': g.cyl(0, 0, 0, 0.07, 0.07, 0.08, METAL, 8); g.cyl(0, 0.08, 0, 0.06, 0.06, 0.2, 0xbfe6ea, 8, { noCap: true }); g.cyl(0, 0.28, 0, 0.07, 0.07, 0.08, METAL, 8); lit.cyl(0, 0.09, 0, 0.015, 0.015, 0.18, 0xffd060, 4); break;
    case 'hat': g.cyl(0, 0, 0, 0.3, 0.3, 0.03, 0x2b2b3a, 12); g.cyl(0, 0.03, 0, 0.18, 0.2, 0.26, 0x2b2b3a, 12); g.cyl(0, 0.04, 0, 0.19, 0.2, 0.06, RED, 12, { noCap: true }); break;
    case 'gear': g.at(0, 0.3, 0); gear(g, 0.3, 0xc9a23a, 0.08); g.at(); break;
    case 'kite': { const P = [[0, 0.7, 0], [0.32, 0.4, 0], [0, 0.02, 0], [-0.32, 0.4, 0]]; g.quad(P[0], P[3], P[2], P[1], RED); g.quad(P[0], P[1], P[2], P[3], 0xe2604f); g.beam([0, 0.02, 0.01], [0, 0.7, 0.01], 0.012, DWOOD); g.beam([-0.32, 0.4, 0.01], [0.32, 0.4, 0.01], 0.012, DWOOD); for (let i = 0; i < 3; i++) g.ball(0.05 * (i % 2 ? 1 : -1), -0.1 - i * 0.14, 0, 0.05, 0.03, 0.02, [GOLD, 0x4aa3df, 0x6cc070][i], 4, 3, 0); break; }
    case 'basket': g.cyl(0, 0, 0, 0.24, 0.32, 0.3, 0xc79a5b, 10, { noCap: true }); g.cyl(0, 0, 0, 0.24, 0.24, 0.02, 0xa87a45, 10); g.cyl(0, 0.26, 0, 0.3, 0.3, 0.01, 0xf4f1e8, 10); for (let i = 0; i < 3; i++) g.ball(-0.12 + i * 0.12, 0.3, (i % 2) * 0.08 - 0.04, 0.09, 0.06, 0.12, [RED, 0x4aa3df, GOLD][i], 6, 4, 0.1); g.beam([-0.3, 0.3, 0], [0, 0.55, 0], 0.015, 0xa87a45); g.beam([0, 0.55, 0], [0.3, 0.3, 0], 0.015, 0xa87a45); break;
    case 'pie': g.cyl(0, 0, 0, 0.26, 0.3, 0.07, 0xb5b9c0, 12); g.cyl(0, 0.07, 0, 0.27, 0.24, 0.09, 0xe0a85a, 12, { cap: 0xc86a4a }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.ball(Math.cos(a) * 0.23, 0.16, Math.sin(a) * 0.23, 0.05, 0.035, 0.05, 0xf2d6a0, 5, 3, 0); } break;
    case 'garland': g.cyl(0, 0, 0, 0.2, 0.2, 0.12, 0x9a8468, 10); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const c = [RED, GOLD, 0x4aa3df, 0x6cc070, 0xf28ab2][i]; g.tri([Math.cos(a) * 0.2, 0.13, Math.sin(a) * 0.2], [Math.cos(a + 0.9) * 0.2, 0.13, Math.sin(a + 0.9) * 0.2], [Math.cos(a + 0.45) * 0.42, 0.2, Math.sin(a + 0.45) * 0.42], c); g.tri([Math.cos(a + 0.9) * 0.2, 0.13, Math.sin(a + 0.9) * 0.2], [Math.cos(a) * 0.2, 0.13, Math.sin(a) * 0.2], [Math.cos(a + 0.45) * 0.42, 0.2, Math.sin(a + 0.45) * 0.42], c); } break;
    case 'lantern': g.cyl(0, 0, 0, 0.12, 0.12, 0.04, DARK, 8); lit.cyl(0, 0.04, 0, 0.09, 0.09, 0.22, 0xffd88a, 8, { noCap: true }); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; g.cyl(Math.cos(a) * 0.1, 0.04, Math.sin(a) * 0.1, 0.012, 0.012, 0.22, DARK, 4, { noCap: true }); } g.cyl(0, 0.26, 0, 0.14, 0.03, 0.09, DARK, 8); g.beam([-0.08, 0.35, 0], [0, 0.46, 0], 0.01, DARK); g.beam([0, 0.46, 0], [0.08, 0.35, 0], 0.01, DARK); break;
    case 'plank': g.box(-0.2, 0, -1.1, 0.2, 0.08, 1.1, 0xc79a5b, { top: 0xd6ab6b }); for (const z of [-0.9, 0.9]) g.ball(0, 0.085, z, 0.03, 0.012, 0.03, DARK, 4, 3, 0); break;
    case 'sock': g.box(-0.05, 0.05, -0.02, 0.05, 0.36, 0.02, [RED, 0x4aa3df, GOLD, 0x6cc070, 0xf28ab2][seed % 5], { ao: 0 }); g.box(-0.05, 0, -0.02, 0.16, 0.1, 0.02, [RED, 0x4aa3df, GOLD, 0x6cc070, 0xf28ab2][seed % 5], { ao: 0 }); g.box(-0.055, 0.3, -0.025, 0.055, 0.36, 0.025, 0xffffff, { ao: 0 }); break;
    case 'seed': g.ball(0, 0.16, 0, 0.17, 0.18, 0.14, 0xd9c08a, 8, 6, 0.25); g.cyl(0, 0.3, 0, 0.06, 0.1, 0.08, 0xd9c08a, 7); g.cyl(0, 0.29, 0, 0.065, 0.065, 0.03, RED, 7, { noCap: true }); for (let i = 0; i < 5; i++) g.ball(0.22 + (i % 2) * 0.07, 0.015, -0.1 + i * 0.05, 0.02, 0.012, 0.03, GOLD, 4, 3, 0); break;
    case 'fish': g.ball(0, 0.09, 0, 0.05, 0.09, 0.19, 0x7ab8d8, 7, 5, 0.2); g.tri([0, 0.09, -0.16], [0, 0.2, -0.32], [0, -0.02, -0.32], 0x5a98b8); g.tri([0, 0.09, -0.16], [0, -0.02, -0.32], [0, 0.2, -0.32], 0x5a98b8); for (const s of [-1, 1]) g.ball(s * 0.045, 0.11, 0.11, 0.012, 0.012, 0.012, 0x111111, 4, 3, 0); break;
    case 'rod': g.beam([0, 0.03, -0.5], [0, 0.03, 0.5], 0.022, 0xa87a45); g.cyl(0, 0, -0.4, 0.06, 0.06, 0.07, RED, 7); g.beam([0, 0.03, 0.5], [0, 0.03, 0.62], 0.01, GOLD); break;
    case 'bottle': g.cyl(0, 0, 0, 0.09, 0.09, 0.22, 0x5fa88a, 8, { noCap: true }); g.cyl(0, 0.22, 0, 0.09, 0.035, 0.08, 0x5fa88a, 8, { noCap: true }); g.cyl(0, 0.3, 0, 0.035, 0.035, 0.08, 0x5fa88a, 6); g.cyl(0, 0.38, 0, 0.04, 0.04, 0.04, 0xa87a45, 6); g.cyl(0, 0.03, 0, 0.05, 0.05, 0.16, 0xf4e8c8, 6); break;
    default: g.cube(0, 0, 0, 0.3, 0.3, 0.3, WOOD);
  }
}

interface Parts { base: GB; lit: GB; mv?: GB; mvLit?: GB; pivot?: V3; off?: GB; on?: GB; onLit?: GB; glow?: [number, number, number, number, number]; anim?: string }
const P = (): Parts => ({ base: new GB(), lit: new GB() });
function pawPrints(g: GB, col: number) { for (let k = 0; k < 3; k++) { const x = (k % 2 ? 0.14 : -0.14), z = -0.45 + k * 0.45; g.ball(x, 0.012, z, 0.075, 0.006, 0.065, col, 7, 3, 0); for (let i = 0; i < 4; i++) g.ball(x - 0.085 + i * 0.057, 0.012, z + 0.1 - Math.abs(i - 1.5) * 0.022, 0.026, 0.006, 0.03, col, 5, 3, 0); } }
function birdShape(g: GB, col: number) { g.ball(0, 0.12, 0, 0.1, 0.1, 0.16, col, 8, 6, 0.2); g.ball(0, 0.22, 0.12, 0.065, 0.06, 0.065, col, 7, 5, 0.1); g.tri([-0.02, 0.21, 0.17], [0.02, 0.21, 0.17], [0, 0.2, 0.25], 0xf2a03c); g.tri([0.02, 0.21, 0.17], [-0.02, 0.21, 0.17], [0, 0.2, 0.25], 0xf2a03c); for (const s of [-1, 1]) { g.ball(s * 0.045, 0.235, 0.16, 0.012, 0.012, 0.012, 0x111111, 4, 3, 0); g.ball(s * 0.09, 0.13, -0.02, 0.03, 0.07, 0.12, shade(col, 0.8), 6, 4, 0.1); } }
function bellShape(g: GB, s: number) { g.cyl(0, -0.5 * s, 0, 0.36 * s, 0.2 * s, 0.34 * s, 0xc9a23a, 10, { noCap: true }); g.ball(0, -0.16 * s, 0, 0.2 * s, 0.16 * s, 0.2 * s, 0xc9a23a, 10, 5, 0); g.cyl(0, -0.52 * s, 0, 0.38 * s, 0.37 * s, 0.04 * s, 0xa8841f, 10, { noCap: true }); g.ball(0, -0.56 * s, 0, 0.07 * s, 0.07 * s, 0.07 * s, DARK, 5, 4, 0); }

function parts(e: Ent): Parts | null {
  const p = P(), b = p.base, look = e.o.look as string | undefined;
  switch (e.t) {
    case 'lever':
      if (look === 'handle') { b.box(-0.07, -0.16, -0.02, 0.07, 0.16, 0.03, 0xf4f1e8); p.mv = new GB(); p.mv.box(-0.03, -0.03, 0.03, 0.03, 0.03, 0.09, GOLD, { ao: 0 }); p.mv.box(-0.03, -0.03, 0.06, 0.03, 0.22, 0.1, GOLD, { ao: 0 }); p.pivot = [0, 0, 0]; p.anim = 'rotz'; }
      else if (look === 'switch') { b.box(-0.18, -0.25, -0.02, 0.18, 0.25, 0.1, 0x5f6a78); b.box(-0.12, -0.19, 0.1, 0.12, 0.19, 0.12, GOLD, { ao: 0 }); p.mv = new GB(); p.mv.box(-0.03, 0, -0.03, 0.03, 0.34, 0.03, DARK, { ao: 0 }); p.mv.ball(0, 0.36, 0, 0.065, 0.065, 0.065, RED, 6, 5, 0.1); p.pivot = [0, 0, 0.12]; p.anim = 'rotx'; }
      else if (look === 'chest') { b.box(-0.36, 0, -0.24, 0.36, 0.34, 0.24, 0x8a5a3c, { ao: 0.2 }); for (const x of [-0.3, 0, 0.3]) b.box(x - 0.035, 0, -0.25, x + 0.035, 0.345, 0.25, GOLD, { ao: 0 }); b.box(-0.06, 0.2, 0.24, 0.06, 0.32, 0.27, GOLD, { ao: 0 }); p.mv = new GB(); p.mv.box(-0.37, 0, 0, 0.37, 0.16, 0.5, 0x9a6844, { ao: 0.1, top: 0xa87850 }); for (const x of [-0.3, 0, 0.3]) p.mv.box(x - 0.035, 0, -0.01, x + 0.035, 0.17, 0.51, GOLD, { ao: 0 }); p.pivot = [0, 0.34, -0.25]; p.anim = 'lid'; }
      else { b.box(-0.22, 0, -0.14, 0.22, 0.14, 0.14, 0x5f6a78); b.box(-0.04, 0.14, -0.1, 0.04, 0.16, 0.1, DARK, { ao: 0 }); p.mv = new GB(); p.mv.cyl(0, 0, 0, 0.035, 0.03, 0.85, METAL, 6); p.mv.ball(0, 0.9, 0, 0.09, 0.09, 0.09, RED, 7, 5, 0.1); p.pivot = [0, 0.12, 0]; p.anim = 'rotx'; }
      return p;
    case 'hold':
      if (look === 'valve') { b.cyl(0, 0, 0, 0.1, 0.1, 0.75, 0x7d8a94, 8); b.cyl(0, 0.2, 0, 0.14, 0.14, 0.07, 0x5f6a78, 8); b.box(-0.08, 0.68, -0.08, 0.08, 0.86, 0.22, 0x7d8a94); p.mv = new GB(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, a2 = ((i + 1) / 12) * Math.PI * 2; p.mv.beam([Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0], [Math.cos(a2) * 0.3, Math.sin(a2) * 0.3, 0], 0.03, RED); } for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; p.mv.beam([0, 0, 0], [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.001], 0.022, RED); } p.pivot = [0, 0.78, 0.25]; p.anim = 'spin'; }
      else if (look === 'bellows') { b.box(-0.3, 0, -0.5, 0.3, 0.08, 0.3, DWOOD); b.cyl(0, 0.04, -0.62, 0.05, 0.03, 0.02, DARK, 6); b.beam([0, 0.1, -0.5], [0, 0.1, -0.75], 0.035, DARK); p.mv = new GB(); p.mv.box(-0.28, 0, -0.45, 0.28, 0.3, 0.28, 0xb5533a, { ao: 0.2, top: DWOOD }); p.mv.beam([0, 0.33, 0.25], [0, 0.4, 0.75], 0.03, DWOOD); p.pivot = [0, 0.08, 0]; p.anim = 'squash'; }
      else if (look === 'lever') { b.box(-0.3, 0, -0.2, 0.3, 0.2, 0.2, 0x5f6a78); p.mv = new GB(); p.mv.cyl(0, 0, 0, 0.045, 0.04, 1.2, METAL, 6); p.mv.ball(0, 1.25, 0, 0.11, 0.11, 0.11, GOLD, 7, 5, 0.1); p.pivot = [0, 0.16, 0]; p.anim = 'pull'; }
      else if (look === 'spool') { b.box(-0.25, 0, -0.12, -0.19, 0.5, 0.12, DWOOD); b.box(0.19, 0, -0.12, 0.25, 0.5, 0.12, DWOOD); p.mv = new GB(); p.mv.cyl(0, -0.19, 0, 0.16, 0.16, 0.38, 0xf4f1e8, 10); p.mv.cyl(0, -0.19, 0, 0.24, 0.24, 0.03, RED, 10); p.mv.cyl(0, 0.16, 0, 0.24, 0.24, 0.03, RED, 10); p.mv.box(0.2, 0.19, -0.02, 0.24, 0.3, 0.02, DARK, { ao: 0 }); p.pivot = [0, 0.4, 0]; p.anim = 'spinx'; }
      else { // crank, winch
        b.box(-0.35, 0, -0.25, 0.35, 0.12, 0.25, 0x5f6a78); b.box(-0.33, 0.12, -0.2, -0.25, 0.75, 0.2, DARK); b.box(0.25, 0.12, -0.2, 0.33, 0.75, 0.2, DARK);
        p.mv = new GB(); p.mv.cyl(0, -0.25, 0, 0.17, 0.17, 0.5, look === 'winch' ? 0x9a8468 : 0xc9a23a, 10); p.mv.box(0.24, -0.03, -0.03, 0.3, 0.3, 0.03, METAL, { ao: 0 }); p.mv.cyl(0.27, 0.3, 0, 0.035, 0.035, 0.22, RED, 6); p.pivot = [0, 0.55, 0]; p.anim = 'spinx';
      }
      return p;
    case 'latch': {
      const off = (p.off = new GB()), on = (p.on = new GB()), ol = (p.onLit = new GB());
      switch (look) {
        case 'light': off.ball(0, 0.25, 0, 0.1, 0.13, 0.1, 0x8a93a6, 7, 5, 0.1); ol.ball(0, 0.3, 0, 0.2, 0.24, 0.2, 0xfff0a0, 9, 7, 0); p.glow = [0, 0.3, 0, 3.4, 0xffd860]; p.anim = 'bob'; break;
        case 'damper': b.box(-0.4, -0.05, -0.05, 0.4, 0.45, 0, 0x4a4038); off.box(-0.34, 0, 0, 0.34, 0.4, 0.06, 0x6a5a4a); off.ball(0, 0.2, 0.08, 0.05, 0.05, 0.05, GOLD, 5, 4, 0); on.box(-0.34, 0.36, 0, 0.34, 0.76, 0.06, 0x6a5a4a); ol.box(-0.3, 0.02, 0.005, 0.3, 0.34, 0.02, 0xff9a3a, { ao: 0 }); p.glow = [0, 0.2, 0.2, 1.6, 0xff8a2a]; break;
        case 'switch': b.box(-0.18, -0.25, -0.02, 0.18, 0.25, 0.1, 0x5f6a78); off.beam([0, 0, 0.12], [0, -0.26, 0.3], 0.03, DARK); off.ball(0, -0.28, 0.32, 0.06, 0.06, 0.06, RED, 6, 4, 0); on.beam([0, 0, 0.12], [0, 0.26, 0.3], 0.03, DARK); on.ball(0, 0.28, 0.32, 0.06, 0.06, 0.06, 0x6cc070, 6, 4, 0); ol.ball(0, 0.36, 0.06, 0.05, 0.05, 0.05, 0x9aff9a, 5, 4, 0); break;
        case 'hook': b.cyl(0, 0, 0, 0.04, 0.04, 0.5, DARK, 6); b.beam([0, 0.5, 0], [0.12, 0.42, 0], 0.02, DARK); for (let i = 0; i < 4; i++) { const c = [RED, GOLD, 0x4aa3df, 0x6cc070][i]; on.tri([0.1 + i * 0.16, 0.44, 0], [0.24 + i * 0.16, 0.44, 0], [0.17 + i * 0.16, 0.2, 0], c); on.tri([0.24 + i * 0.16, 0.44, 0], [0.1 + i * 0.16, 0.44, 0], [0.17 + i * 0.16, 0.2, 0], c); } break;
        case 'bud': b.cyl(0, 0, 0, 0.03, 0.025, 0.5, 0x5a8a3a, 5); b.ball(0.1, 0.2, 0, 0.12, 0.02, 0.06, 0x6aa84a, 5, 3, 0); off.ball(0, 0.6, 0, 0.1, 0.15, 0.1, 0x9ad08a, 7, 5, 0.2); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; on.ball(Math.cos(a) * 0.17, 0.56, Math.sin(a) * 0.17, 0.13, 0.04, 0.13, 0xf28ab2, 6, 3, 0.1); } ol.ball(0, 0.6, 0, 0.09, 0.07, 0.09, 0xffe07a, 6, 4, 0); p.glow = [0, 0.65, 0, 1.6, 0xffb0d0]; break;
        case 'trace': pawPrints(off, 0x7a8290); pawPrints(ol, 0xfff0a0); p.glow = [0, 0.15, 0, 1.8, 0xffd860]; break;
        case 'chest': b.box(-0.36, 0, -0.24, 0.36, 0.34, 0.24, 0x8a5a3c, { ao: 0.2 }); for (const x of [-0.3, 0, 0.3]) b.box(x - 0.035, 0, -0.25, x + 0.035, 0.345, 0.25, GOLD, { ao: 0 }); b.box(-0.06, 0.2, 0.24, 0.06, 0.32, 0.27, GOLD, { ao: 0 }); off.at(0, 0.34, 0.25); off.box(-0.37, 0, -0.5, 0.37, 0.16, 0, 0x9a6844, { ao: 0.1, top: 0xa87850 }); for (const x of [-0.3, 0, 0.3]) off.box(x - 0.035, 0, -0.51, x + 0.035, 0.17, 0.01, GOLD, { ao: 0 }); off.at(); on.box(-0.37, 0.34, -0.3, 0.37, 0.86, -0.22, 0x9a6844, { ao: 0.1 }); ol.ball(0, 0.4, 0, 0.2, 0.12, 0.14, 0xfff0a0, 7, 5, 0); p.glow = [0, 0.5, 0, 2.2, 0xffd860]; break;
        case 'bolt': b.box(-0.22, -0.07, -0.01, 0.22, 0.07, 0.02, DARK); off.cyl(-0.1, -0.03, 0.05, 0.03, 0.03, 0.06, METAL, 6); off.box(-0.2, -0.025, 0.03, 0.12, 0.025, 0.07, METAL, { ao: 0 }); on.box(-0.02, -0.025, 0.03, 0.3, 0.025, 0.07, METAL, { ao: 0 }); on.cyl(0.14, -0.03, 0.05, 0.03, 0.03, 0.06, 0x6cc070, 6); break;
        case 'flag': b.cyl(0, 0, 0, 0.035, 0.03, 1.6, 0xf4f1e8, 6); b.ball(0, 1.62, 0, 0.05, 0.05, 0.05, GOLD, 5, 4, 0); off.box(0.03, 0.2, -0.01, 0.12, 0.5, 0.01, RED, { ao: 0 }); on.quad([0.03, 1.1, 0], [0.75, 1.2, 0], [0.75, 1.5, 0], [0.03, 1.55, 0], RED); on.quad([0.75, 1.2, 0], [0.03, 1.1, 0], [0.03, 1.55, 0], [0.75, 1.5, 0], 0xe2604f); break;
        case 'gull': birdShape(off, 0xf4f4f4); off.ball(0, 0.36, 0.3, 0.05, 0.05, 0.02, 0xbfd8ff, 5, 3, 0); break;
        case 'bell': b.box(-0.5, 0.05, -0.06, 0.5, 0.15, 0.06, DWOOD); bellShape(off, 1); p.mv = new GB(); bellShape(p.mv, 1); p.pivot = [0, 0.05, 0]; p.anim = 'ring'; break;
        case 'mirror': b.cyl(0, 0, 0, 0.14, 0.1, 0.9, DARK, 7); off.cyl(0, 0.9, 0, 0.4, 0.4, 0.05, 0x9fb4c4, 12, { cap: 0xcfe2ee }); on.cyl(0, 0.9, 0, 0.4, 0.4, 0.05, 0x9fb4c4, 12); ol.cyl(0, 0.951, 0, 0.36, 0.36, 0.005, 0xfff6c0, 12); p.glow = [0, 1.1, 0, 3, 0xfff0a0]; break;
        case 'chime': b.box(-0.3, 0.02, -0.03, 0.3, 0.07, 0.03, DWOOD); for (let i = 0; i < 4; i++) { off.cyl(-0.22 + i * 0.15, -0.5 + i * 0.05, 0, 0.022, 0.022, 0.5 - i * 0.05, 0x8a93a6, 5); ol.cyl(-0.22 + i * 0.15, -0.5 + i * 0.05, 0, 0.024, 0.024, 0.5 - i * 0.05, [0xfff0a0, 0xa0e8ff, 0xffb0d0, 0xb0ffb0][i], 5); } p.glow = [0, -0.25, 0, 1.5, 0xffffff]; break;
        default: b.box(-0.05, -0.02, -0.02, 0.05, 0.3, 0.14, DARK); b.cyl(0, -0.3, 0.18, 0.11, 0.11, 0.03, DARK, 6); b.cyl(0, 0.0, 0.18, 0.04, 0.14, 0.1, DARK, 6); off.cyl(0, -0.27, 0.18, 0.09, 0.09, 0.27, 0x7a8290, 6, { noCap: true }); ol.cyl(0, -0.27, 0.18, 0.09, 0.09, 0.27, 0xffe08a, 6, { noCap: true }); p.glow = [0, -0.12, 0.18, 4, 0xffc860];
      }
      return p;
    }
    case 'slot':
      if (look === 'lock') { b.box(-0.09, -0.14, -0.01, 0.09, 0.14, 0.04, GOLD); b.cyl(0, 0.0, 0.04, 0.035, 0.035, 0.012, 0x2a2430, 6); b.box(-0.015, -0.09, 0.04, 0.015, 0.02, 0.052, 0x2a2430, { ao: 0 }); }
      else if (look === 'hook') { b.cyl(0, 0, 0, 0.05, 0.04, 2.3, DARK, 6); b.beam([0, 2.3, 0], [0.5, 2.3, 0], 0.03, DARK); b.beam([0.5, 2.3, 0], [0.5, 2.1, 0], 0.02, DARK); p.on = new GB(); p.onLit = new GB(); p.on.at(0.5, 1.62, 0); drawItem(p.on, p.onLit, e.o.accepts === 'lantern' ? 'lantern' : e.o.accepts.replace(/\d+$/, '')); p.on.at(); if (e.o.accepts === 'lantern') p.glow = [0.5, 1.8, 0, 5, 0xffc860]; }
      else if (look === 'box') { b.box(-0.3, 0, -0.3, 0.3, 0.06, 0.3, 0x8a93a6); b.box(-0.3, 0.06, -0.3, -0.26, 0.2, 0.3, 0x8a93a6); b.box(0.26, 0.06, -0.3, 0.3, 0.2, 0.3, 0x8a93a6); p.on = new GB(); p.onLit = new GB(); p.on.at(0, 0.07, 0); drawItem(p.on, p.onLit, e.o.accepts.replace(/\d+$/, '')); p.on.at(); }
      else return null;
      return p;
    case 'plate': p.base.box(-0.6, 0, -0.6, 0.6, 0.04, 0.6, 0x5f6a78); p.mv = new GB(); p.mv.box(-0.5, 0, -0.5, 0.5, 0.07, 0.5, 0x9b7fd1, { top: 0xb59be0 }); pawPrints(p.mv, 0x3a2f4a); p.pivot = [0, 0.03, 0]; p.anim = 'press'; return p;
    case 'nap': b.ball(0, 0.06, 0, 0.42, 0.1, 0.34, 0xe8a0b4, 10, 5, 0.25); b.ball(0, 0.1, 0, 0.3, 0.06, 0.22, 0xf4c4d0, 8, 4, 0); return p;
    case 'pot': p.off = new GB(); p.off.cyl(0, 0, 0, 0.13, 0.19, 0.28, 0xc7785a, 9); p.off.cyl(0, 0.26, 0, 0.2, 0.2, 0.04, 0xb56a4e, 9, { cap: 0x5a4032 }); p.off.cyl(0, 0.3, 0, 0.02, 0.02, 0.22, 0x5a8a3a, 4); p.off.ball(0, 0.55, 0, 0.1, 0.08, 0.1, [0xf28ab2, GOLD, 0xffffff, RED][Math.abs(Math.round(e.p[0] * 3)) % 4], 6, 4, 0.1); p.on = new GB(); for (let i = 0; i < 5; i++) p.on.tri([Math.cos(i * 1.3) * 0.2, 0.01, Math.sin(i * 1.3) * 0.2], [Math.cos(i * 1.3 + 0.6) * 0.3, 0.01, Math.sin(i * 1.3 + 0.6) * 0.3], [Math.cos(i * 1.3 + 0.3) * 0.22, 0.12, Math.sin(i * 1.3 + 0.3) * 0.22], 0xc7785a); p.on.ball(0, 0.03, 0, 0.18, 0.04, 0.18, 0x5a4032, 6, 3, 0); return p;
    case 'tram': b.cyl(0, 0, 0, 0.06, 0.06, 2.6, DARK, 6); b.box(-0.45, 2.1, -0.05, 0.45, 2.8, 0.05, 0xf2b63c); b.box(-0.32, 2.25, 0.05, 0.32, 2.6, 0.07, 0xe85d4a, { ao: 0 }); b.box(-0.24, 2.6, 0.05, 0.24, 2.66, 0.07, 0xf4f1e8, { ao: 0 }); for (const x of [-0.2, 0.2]) b.cyl(x, 2.2, 0.06, 0.05, 0.05, 0.02, DARK, 6); return p;
    case 'biglight': b.cyl(0, 0, 0, 0.5, 0.4, 0.3, 0x4a5568, 10); b.cyl(0, 0.3, 0, 0.14, 0.1, 3.6, 0x39424e, 8); b.cyl(0, 3.9, 0, 0.45, 0.45, 0.08, 0x39424e, 8); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; b.cyl(Math.cos(a) * 0.36, 3.98, Math.sin(a) * 0.36, 0.025, 0.025, 0.85, 0x39424e, 4, { noCap: true }); } b.cyl(0, 4.83, 0, 0.55, 0.1, 0.4, 0x39424e, 8); b.ball(0, 5.3, 0, 0.09, 0.09, 0.09, GOLD, 5, 4, 0);
      p.off = new GB(); p.off.ball(0, 4.4, 0, 0.3, 0.36, 0.3, 0x8a93a6, 8, 6, 0.2); p.onLit = new GB(); p.onLit.ball(0, 4.4, 0, 0.32, 0.38, 0.32, 0xfff0a0, 9, 7, 0); p.on = new GB(); p.glow = [0, 4.4, 0, 9, 0xffd060]; return p;
    case 'toyboat': b.box(-0.14, 0, -0.3, 0.14, 0.1, 0.3, RED, { top: WOOD }); b.cyl(0, 0.1, 0, 0.012, 0.012, 0.5, DWOOD, 4); b.tri([0, 0.58, 0], [0, 0.16, 0], [0, 0.2, -0.3], 0xffffff); b.tri([0, 0.16, 0], [0, 0.58, 0], [0, 0.2, -0.3], 0xffffff); return p;
    case 'photo': if (e.o.grp === 'bird') { b.cyl(0, 0, 0, 0.06, 0.05, 1.5, DWOOD, 6); b.box(-0.25, 1.5, -0.03, 0.25, 1.54, 0.03, DWOOD); b.at(0, 1.54, 0); birdShape(b, [0x3a9ad8, 0xf2c84b, 0xd8493c, 0x9a7a5a, 0xffffff][e.o.bird ?? 0]); b.at(); return p; } return null;
    case 'spirit': return null;
  }
  return null;
}

interface View { cast?: boolean; e: Ent; root: THREE.Group; mv?: THREE.Object3D; on?: THREE.Object3D; off?: THREE.Object3D; anim?: string; rig?: Rig; glow?: THREE.Sprite; t: number; home: V3; s: number; a: number; pose?: Pose; path?: number[][]; seg?: number; dir?: number; mark?: THREE.Sprite }
const pose = (): Pose => ({ state: 'move', speed: 0, ground: true, vy: 0, carry: false, act: 0, time: 0 });

export class EntViews {
  group = new THREE.Group(); private views: View[] = []; private movers: { st: MoverState; obj: THREE.Object3D; spin?: THREE.Object3D }[] = []; private wheel: { obj: THREE.Object3D; id: string }[] = [];
  mira: Rig; cat: Rig; private mp = pose(); private cp = pose(); private carried = new THREE.Group(); private itemViews = new Map<string, View>(); private wearKey = '';
  spirit: THREE.Group; beacon: THREE.Mesh; marksOn = true; private markTex: Record<string, THREE.Texture> = {};
  private contact = {mira:this.footShade(false),cat:this.footShade(true)};
  private footShade(cat:boolean) {
    const c=document.createElement('canvas');c.width=c.height=96;
    const x=c.getContext('2d')!,a=x.createRadialGradient(48,48,0,48,48,48);
    a.addColorStop(0,'#16152aec');a.addColorStop(.46,'#201d338f');a.addColorStop(1,'#22213700');
    x.fillStyle=a;x.fillRect(0,0,96,96);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
    const obj=new THREE.Mesh(new THREE.PlaneGeometry(cat?.54:.92,cat?.94:.68).rotateX(-Math.PI/2),
      new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    this.group.add(obj);return obj;
  }
  constructor(private sim: Sim, private M: EMats, private fx: Particles) {
    this.mira = miraRig(M); this.cat = mrakRig(M); this.group.add(this.mira.root, this.cat.root, this.carried);
    this.markTex.mira = this.icon('mira'); this.markTex.cat = this.icon('cat'); this.markTex.any = this.icon('any');
    for (const e of sim.ents.values()) this.make(e);
    for (const st of sim.w.movers) this.makeMover(st);
    // дух города: маленькое светящееся привидение с фонариком
    const sg = new GB(); sg.ball(0, 0.5, 0, 0.3, 0.34, 0.3, 0xeaf6ff, 12, 8, 0.1); sg.cyl(0, 0.1, 0, 0.2, 0.3, 0.4, 0xeaf6ff, 12, { noCap: true }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sg.ball(Math.cos(a) * 0.18, 0.1, Math.sin(a) * 0.18, 0.07, 0.09, 0.07, 0xeaf6ff, 5, 4, 0); }
    const se = new GB(); for (const s of [-1, 1]) se.ball(s * 0.1, 0.55, 0.27, 0.04, 0.06, 0.03, 0x2c3e66, 6, 4, 0); se.ball(0, 0.43, 0.29, 0.03, 0.02, 0.02, 0x2c3e66, 5, 3, 0);
    this.spirit = new THREE.Group(); this.spirit.add(new THREE.Mesh(sg.geo(), M.ghost), new THREE.Mesh(se.geo(), M.glow), this.sprite(0, 0.5, 0, 3.2, 0xbfe0ff)); this.spirit.visible = false; this.group.add(this.spirit);
    // маячок цели
    const bg = new THREE.CylinderGeometry(0.5, 0.5, 30, 12, 1, true); bg.translate(0, 15, 0);
    this.beacon = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffe07a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); this.beacon.visible = false; this.beacon.renderOrder = 5; this.group.add(this.beacon);
  }
  private icon(who: string): THREE.Texture {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fillStyle = who === 'cat' ? '#3a2f55' : who === 'mira' ? '#f2c84b' : '#ffffff'; x.fill(); x.lineWidth = 4; x.strokeStyle = '#ffffff'; x.stroke();
    x.fillStyle = who === 'cat' ? '#ffd23a' : '#3a2f55';
    if (who === 'cat') { x.beginPath(); x.ellipse(32, 39, 11, 9, 0, 0, 7); x.fill(); for (const [dx, dy] of [[-14, -2], [-5, -10], [5, -10], [14, -2]]) { x.beginPath(); x.ellipse(32 + dx, 28 + dy, 4.5, 5.5, 0, 0, 7); x.fill(); } }
    else if (who === 'mira') { x.beginPath(); x.roundRect(21, 26, 22, 22, 7); x.fill(); for (let i = 0; i < 4; i++) { x.beginPath(); x.roundRect(21 + i * 5.7, 14, 4.6, 16, 2.3); x.fill(); } x.beginPath(); x.roundRect(13, 28, 10, 5, 2.5); x.fill(); }
    else { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 8 : 18; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  private sprite(x: number, y: number, z: number, s: number, col: number): THREE.Sprite { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.M.glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.setScalar(s); sp.renderOrder = 8; return sp; }
  private mesh(g: GB | undefined, m: THREE.Material, shadow = true): THREE.Mesh | null { if (!g || !g.count) return null; const o = new THREE.Mesh(g.geo(), m); o.castShadow = shadow; o.receiveShadow = shadow; return o; }
  private fromParts(p: Parts, v: View) {
    const add = (par: THREE.Object3D, g: GB | undefined, m: THREE.Material, sh = true) => { const o = this.mesh(g, m, sh); if (o) par.add(o); };
    add(v.root, p.base, this.M.opaque); add(v.root, p.lit, this.M.glow, false);
    if (p.mv) { v.mv = new THREE.Group(); v.mv.position.set(...(p.pivot ?? [0, 0, 0])); add(v.mv, p.mv, this.M.opaque); add(v.mv, p.mvLit, this.M.glow, false); v.root.add(v.mv); }
    if (p.off) { v.off = new THREE.Group(); add(v.off, p.off, this.M.opaque); v.root.add(v.off); }
    if (p.on || p.onLit || p.glow) { v.on = new THREE.Group(); add(v.on, p.on, this.M.opaque); add(v.on, p.onLit, this.M.glow, false); if (p.glow) { v.glow = this.sprite(p.glow[0], p.glow[1], p.glow[2], p.glow[3], p.glow[4]); v.on.add(v.glow); } v.root.add(v.on); }
    v.anim = p.anim;
  }
  /** Стойка, щиток или полка под предметом, если под ним нет опоры (см. mountEnts). */
  private mount(e: Ent, v: View) {
    const post = e.o.post as number | undefined, shelf = e.o.shelf as number | undefined; if (!post && !shelf) return; const g = new GB(); const IRON = 0x5f6a78, DK = 0x39424e;
    if (shelf) { g.box(-0.32, -0.05, -shelf - 0.02, 0.32, 0, 0.26, 0xb98d55, { ao: 0.1 }); for (const sx of [-0.24, 0.24]) g.beam([sx, -0.05, 0.16], [sx, -0.05 - Math.min(0.5, shelf + 0.2), -shelf], 0.03, DK); }
    else if (e.o.board) { g.box(-0.05, -post!, -0.13, 0.05, 0.42, -0.05, IRON, { ao: 0.1 }); g.box(-0.3, -0.36, -0.05, 0.3, 0.42, -0.02, 0xd9c8a0, { ao: 0.08 }); g.box(-0.2, -post!, -0.24, 0.2, -post! + 0.06, 0.06, DK, { ao: 0 }); }
    else if (e.o.look === 'bell') { for (const sx of [-0.46, 0.46]) { g.box(sx - 0.05, -post!, -0.05, sx + 0.05, 0.16, 0.05, 0x6a4a32, { ao: 0.1 }); g.box(sx - 0.14, -post!, -0.14, sx + 0.14, -post! + 0.06, 0.14, 0x4a3628, { ao: 0 }); } }
    else { const slim = e.t === 'latch' || e.o.look === 'hook'; g.cyl(0, -post!, 0, slim ? 0.045 : 0.08, slim ? 0.045 : 0.07, post!, IRON, 8); g.cyl(0, -post!, 0, 0.2, 0.16, 0.05, DK, 10); if (!slim || e.o.look === 'gull' || e.o.look === 'chime') g.cyl(0, -0.04, 0, e.t === 'plate' ? 0.8 : 0.3, e.t === 'plate' ? 0.8 : 0.3, 0.04, DK, 12); }
    const m = this.mesh(g, this.M.opaque); if (m) v.root.add(m);
  }
  private make(e: Ent) {
    const v: View = { e, root: new THREE.Group(), t: Math.random() * 10, home: [...e.p] as V3, s: 0, a: 0 }; v.root.position.set(e.p[0], e.p[1], e.p[2]); v.root.rotation.y = e.yaw; const seed = Math.abs(Math.round(e.p[0] * 7 + e.p[2] * 13));
    switch (e.t) {
      case 'prop': case 'mark': case 'roof': case 'push': case 'wheelvis': if (e.t === 'wheelvis') this.makeWheel(e); return;
      case 'npc': v.rig = npcRig(e.o.k, seed, this.M); v.pose = pose(); v.pose.sit = !!e.o.sit; v.root.add(v.rig.root); if (e.o.sit) { const g = new GB(); g.box(-0.9, 0, -0.6, 0.9, 0.03, 1.1, 0xe8a0b4, { ao: 0 }); for (let i = 0; i < 4; i++) g.box(-0.9 + i * 0.5, 0.031, -0.6, -0.7 + i * 0.5, 0.034, 1.1, 0xffffff, { ao: 0 }); v.root.add(this.mesh(g, this.M.opaque, false)!); } break;
      case 'walker': v.rig = npcRig(e.o.k, seed, this.M); v.pose = pose(); v.root.add(v.rig.root); { const d = this.sim.ds[e.d - 1].def; v.path = (e.o.path as number[][]).map((q) => [q[0] + d.ox, q[1] + d.oz]); v.seg = 0; v.dir = 1; v.s = 1.1 + (seed % 5) * 0.08; } break;
      case 'animal': v.rig = animalRig(e.o.k, seed, this.M); v.pose = pose(); v.pose.sit = e.o.k === 'cat2' || e.o.k === 'cat3'; v.root.add(v.rig.root); v.root.rotation.y = seed * 1.7; break;
      case 'pick': if (e.o.k === 'kitten' || e.o.k === 'duckling') { v.rig = animalRig(e.o.k, seed, this.M); v.pose = pose(); v.pose.sit = e.o.k === 'kitten'; v.root.add(v.rig.root); v.root.rotation.y = seed; } else { const g = new GB(), l = new GB(); drawItem(g, l, e.o.k, seed); const m = new THREE.Group(); m.add(this.mesh(g, this.M.opaque)!); const lm = this.mesh(l, this.M.glow, false); if (lm) m.add(lm); v.mv = m; v.root.add(m); v.anim = 'float'; v.root.add(this.sprite(0, 0.2, 0, 1.3, 0xfff0a0)); } break;
      case 'item': case 'knock': { const g = new GB(), l = new GB(); drawItem(g, l, e.o.k); const m = new THREE.Group(); m.add(this.mesh(g, this.M.opaque)!); const lm = this.mesh(l, this.M.glow, false); if (lm) m.add(lm); v.mv = m; v.root.add(m); if (e.o.k === 'lantern') { v.glow = this.sprite(0, 0.2, 0, 6, 0xffc860); m.add(v.glow); } this.itemViews.set(e.id, v); break; }
      case 'spark': { const g = new GB(); for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; const px = Math.cos(a) * 0.22, py = Math.sin(a) * 0.22; const qx = Math.cos(a + 0.785) * 0.07, qy = Math.sin(a + 0.785) * 0.07, rx = Math.cos(a - 0.785) * 0.07, ry = Math.sin(a - 0.785) * 0.07; g.tri([px, py, 0], [qx, qy, 0.05], [rx, ry, 0.05], 0xfff6c0); g.tri([px, py, 0], [rx, ry, -0.05], [qx, qy, -0.05], 0xfff6c0); g.tri([px, py, 0], [rx, ry, 0.05], [rx, ry, -0.05], 0xffe07a); g.tri([px, py, 0], [qx, qy, -0.05], [qx, qy, 0.05], 0xffe07a); } g.ball(0, 0, 0, 0.09, 0.09, 0.07, 0xfffbe0, 6, 4, 0); v.mv = new THREE.Group(); v.mv.add(this.mesh(g, this.M.glow, false)!); v.mv.add(this.sprite(0, 0, 0, 1.5, 0xffd860)); v.root.add(v.mv); v.anim = 'spark'; break; }
      case 'ball': { const g = new GB(), l = new GB(); drawItem(g, l, 'ball'); v.mv = new THREE.Group(); v.mv.add(this.mesh(g, this.M.opaque)!); v.root.add(v.mv); break; }
      default: { const p = parts(e); if (!p) { if (e.t !== 'photo' && e.t !== 'spirit') return; } else this.fromParts(p, v); this.mount(e, v); }
    }
    if (['lever', 'hold', 'latch', 'slot', 'item', 'knock', 'photo', 'nap', 'pot', 'npc', 'push'].includes(e.t)) { const who = e.t === 'npc' ? 'any' : e.who; v.mark = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.markTex[who], depthTest: false, transparent: true, fog: false })); v.mark.scale.setScalar(0.42); v.mark.renderOrder = 20; v.mark.visible = false; this.group.add(v.mark); }
    this.views.push(v); this.group.add(v.root);
  }
  private makeMover(st: MoverState) {
    const m = st.m, [sx, sy, sz] = m.s, g = new GB(), col = m.col; let spin: THREE.Object3D | undefined;
    if (m.look === 'cabin') { g.box(-sx / 2, 0, -sz / 2, sx / 2, sy, sz / 2, col, { top: shade(col, 1.15) }); for (const x of [-1, 1]) for (const z of [-1, 1]) g.cyl(x * (sx / 2 - 0.08), sy, z * (sz / 2 - 0.08), 0.03, 0.03, 1.9, 0xf4f1e8, 4, { noCap: true }); g.box(-sx / 2, sy + 1.9, -sz / 2, sx / 2, sy + 2.0, sz / 2, col); g.cyl(0, sy + 2.0, 0, 1.2, 0.1, 0.5, shade(col, 0.85), 8); for (const z of [-1, 1]) g.box(-sx / 2, sy + 0.5, z * (sz / 2 - 0.03) - 0.02, sx / 2, sy + 0.56, z * (sz / 2 - 0.03) + 0.02, 0xf4f1e8, { ao: 0 }); }
    else if (m.look === 'container') { g.box(-sx / 2, -2.2, -sz / 2, sx / 2, sy, sz / 2, col, { ao: 0.15, top: shade(col, 1.1) }); for (let x = -sx / 2 + 0.4; x < sx / 2; x += 0.6) for (const z of [-1, 1]) g.box(x, -2.1, z * sz / 2 - 0.02, x + 0.25, sy - 0.1, z * sz / 2 + 0.02, shade(col, 0.82), { ao: 0 }); for (const x of [-1, 1]) g.beam([x * (sx / 2 - 0.5), sy, 0], [0, sy + 5, 0], 0.03, DARK); g.cyl(0, sy + 5, 0, 0.04, 0.04, 14, DARK, 4, { noCap: true }); }
    else if (m.look === 'cart') { g.box(-sx / 2, 0.35, -sz / 2, sx / 2, sy, sz / 2, 0xc79a5b, { top: 0xd6ab6b }); for (const x of [-1, 1]) for (const z of [-1, 1]) { g.cyl(x * (sx / 2 - 0.25), 0.0, z * (sz / 2 + 0.02), 0.2, 0.2, 0.001, DARK, 8); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, a2 = ((i + 1) / 8) * Math.PI * 2; g.beam([x * (sx / 2 - 0.25) + Math.cos(a) * 0.2, 0.2 + Math.sin(a) * 0.2, z * (sz / 2 + 0.03)], [x * (sx / 2 - 0.25) + Math.cos(a2) * 0.2, 0.2 + Math.sin(a2) * 0.2, z * (sz / 2 + 0.03)], 0.025, DARK); } } g.beam([sx / 2, 0.9, -sz / 2 + 0.1], [sx / 2 + 0.5, 1.05, -sz / 2 + 0.1], 0.025, DWOOD); g.beam([sx / 2, 0.9, sz / 2 - 0.1], [sx / 2 + 0.5, 1.05, sz / 2 - 0.1], 0.025, DWOOD); g.beam([sx / 2 + 0.5, 1.05, -sz / 2 + 0.1], [sx / 2 + 0.5, 1.05, sz / 2 - 0.1], 0.025, DWOOD); for (let i = 0; i < 3; i++) g.ball(-0.4 + i * 0.4, sy + 0.08, 0, 0.16, 0.12, 0.16, [RED, 0x6cc070, GOLD][i], 6, 4, 0.2); }
    else if (m.look === 'crate') { g.box(-sx / 2, 0, -sz / 2, sx / 2, sy, sz / 2, col, { ao: 0.2, top: shade(col, 1.1) }); for (const x of [-1, 1]) for (const z of [-1, 1]) g.cube(x * (sx / 2 - 0.04), 0, z * (sz / 2 - 0.04), 0.1, sy + 0.005, 0.1, DWOOD); g.box(-sx / 2 - 0.01, sy * 0.45, -sz / 2 - 0.01, sx / 2 + 0.01, sy * 0.55, sz / 2 + 0.01, DWOOD, { ao: 0 }); }
    else if (m.look === 'gear') { const gg = new GB(); gg.at(0, sy / 2, 0); gg.cyl(0, -sy / 2, 0, sx / 2 - 0.15, sx / 2 - 0.15, sy, 0xc9a23a, 16, { cap: 0xd9b24a }); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; gg.at(Math.cos(a) * (sx / 2 - 0.05), 0, Math.sin(a) * (sx / 2 - 0.05), -a); gg.box(-0.18, 0, -0.16, 0.18, sy, 0.16, 0xb08a2a); } gg.at(); gg.cyl(0, sy, 0, 0.3, 0.3, 0.04, 0x8a6a1c, 8); spin = this.mesh(gg, this.M.opaque)!; g.cyl(0, -12, 0, 0.12, 0.12, 12, DARK, 6, { noCap: true }); }
    else { g.box(-sx / 2, 0, -sz / 2, sx / 2, sy, sz / 2, col, { top: shade(col, 1.12) }); const n = Math.round(sx / 0.4); for (let i = 1; i < n; i++) g.box(-sx / 2 + (sx * i) / n - 0.01, sy, -sz / 2, -sx / 2 + (sx * i) / n + 0.01, sy + 0.004, sz / 2, shade(col, 0.75), { ao: 0 }); for (const x of [-1, 1]) for (const z of [-1, 1]) g.cyl(x * (sx / 2 - 0.1), sy, z * (sz / 2 - 0.1), 0.02, 0.02, 14, 0x9a8468, 4, { noCap: true }); if (m.ride === 'cat') { pawPrints(g.at(0, sy, 0), 0x3a2f4a); g.at(); } }
    const obj = new THREE.Group(); const me = this.mesh(g, this.M.opaque); if (me) obj.add(me); if (spin) obj.add(spin); this.group.add(obj); this.movers.push({ st, obj, spin });
  }
  private makeWheel(e: Ent) {
    const r = e.o.r ?? 9, n = e.o.n ?? 8, c = e.p; const g = new GB();
    for (const z of [-1.9, 1.9]) { g.beam([c[0] - 4.2, 0, c[2] + z], [c[0], c[1], c[2] + z], 0.16, 0xf4f1e8); g.beam([c[0] + 4.2, 0, c[2] + z], [c[0], c[1], c[2] + z], 0.16, 0xf4f1e8); g.box(c[0] - 4.6, 0, c[2] + z - 0.3, c[0] - 3.8, 0.3, c[2] + z + 0.3, 0x8a93a6); g.box(c[0] + 3.8, 0, c[2] + z - 0.3, c[0] + 4.6, 0.3, c[2] + z + 0.3, 0x8a93a6); }
    g.beam([c[0], c[1], c[2] - 2], [c[0], c[1], c[2] + 2], 0.2, DARK); const st = this.mesh(g, this.M.opaque)!; this.group.add(st);
    const w = new GB(), wl = new GB(); const seg = 32; for (const z of [-1.5, 1.5]) { for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, b = ((i + 1) / seg) * Math.PI * 2; w.beam([Math.sin(a) * r, -Math.cos(a) * r, z], [Math.sin(b) * r, -Math.cos(b) * r, z], 0.09, RED); w.beam([Math.sin(a) * r * 0.55, -Math.cos(a) * r * 0.55, z], [Math.sin(b) * r * 0.55, -Math.cos(b) * r * 0.55, z], 0.05, GOLD); if (i % 2 === 0) wl.ball(Math.sin(a) * r, -Math.cos(a) * r, z * 1.08, 0.1, 0.1, 0.1, [0xfff0a0, 0xffb0d0, 0xa0e8ff][(i / 2) % 3], 5, 4, 0); } for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; w.beam([0, 0, z], [Math.sin(a) * r, -Math.cos(a) * r - 0.001, z], 0.05, 0xf4f1e8); } }
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; w.beam([Math.sin(a) * r, -Math.cos(a) * r, -1.5], [Math.sin(a) * r, -Math.cos(a) * r, 1.5], 0.06, DARK); }
    w.cyl(0, -0.6, 0, 0.6, 0.6, 1.2, GOLD, 10); const wg = new THREE.Group(); wg.add(this.mesh(w, this.M.opaque)!, this.mesh(wl, this.M.glow, false)!); wg.position.set(c[0], c[1], c[2]); this.group.add(wg); this.wheel.push({ obj: wg, id: e.o.id as string });
  }
  catBody = new CatBody();
  /** Наряды героев по сохранению. */
  applyWear() {
    const k = JSON.stringify(this.sim.wear); if (k === this.wearKey) return; this.wearKey = k; const w = this.sim.wear; const f = (id: string | undefined) => { const o = OUTFITS.find((x) => x.id === id); return o ? { shape: o.shape, col: o.col } : null; };
    this.mira.setWear!(f(w['mira.hat']), f(w['mira.neck']), f(w['mira.jacket'])?.col ?? null,w); this.cat.setWear!(f(w['cat.hat']), f(w['cat.neck']), null);
  }
  update(dt: number, time: number, cam: THREE.Vector3, clip: { x0: number; z0: number; x1: number; z1: number; y: number } | null, lightsOn: boolean) {
    const sim = this.sim, f = sim.flags; this.applyWear();
    // Напарник может обогнать камеру в переулке. Убираем его только с линии взгляда.
    const occludes=(x:number,y:number,z:number,height:number,radius:number)=>{
      const h=sim.cur,ax=h.x-cam.x,az=h.z-cam.z,dx=x-cam.x,dz=z-cam.z;
      const t=(ax*dx+az*dz)/Math.max(.001,ax*ax+az*az);
      const cross=cam.y+(h.y+(h.who==='cat'?.32:.92)-cam.y)*t-y;
      return t>-.12 && t<.98 && cross>-.14 && cross<height+.14 &&
        Math.hypot(dx-t*ax,dz-t*az)<radius+.15*(1-t);
    };
    for (const [h, rig, p] of [[sim.mira, this.mira, this.mp], [sim.cat, this.cat, this.cp]] as const) {
      rig.root.visible=h===sim.cur || !occludes(h.x,h.y,h.z,rig.height,h.who==='cat'?.24:.42);
      if (h.who === 'cat') { const cb = this.catBody; cb.update(dt, h, sim.w); rig.root.rotation.order = 'YXZ'; rig.root.position.set(cb.x, cb.y, cb.z); rig.root.rotation.set(cb.rx, cb.yaw, cb.rzz); p.speed = cb.speed; } else { rig.root.position.set(h.x, h.y, h.z); rig.root.rotation.set(0, h.yaw, 0); p.speed = h.speed; } p.state = h.state; p.ground = h.ground || h.state !== 'move'; p.vy = h.vy; p.carry = !!h.carry; p.act = h.actT; p.time = time; p.sit = h.state === 'sit' || (h.who === 'cat' && h !== sim.cur && h.mode === 'wait' && h.speed < 0.1 && h.ground); p.air=h.air; p.prep=h.prep/(h.speed>3.2?.05:.1); if(h.who==='cat'){const o=sim.mira,ox=o.x-h.x,oz=o.z-h.z,od=Math.hypot(ox,oz);if(od>.7&&od<9&&h.aim<=0){let a=Math.atan2(ox,oz)-h.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));p.look=Math.abs(a)<2.2?a:undefined;}else p.look=undefined;}
      const floor=sim.w.support(h.who,h.x,h.z,h.r,h.y,.001,{y:0,box:null,wire:false});
      p.clearance=Math.max(0,h.y-floor.y);
      const shadow=this.contact[h.who];
      shadow.visible=rig.root.visible && h.state==='move' && !floor.wire && !floor.box?.gable && p.clearance<2.9 && floor.y>=0;
      if(shadow.visible){
        shadow.position.set(h.x,floor.y+(floor.y===0?.027:.006),h.z);
        shadow.rotation.y=h.yaw;
        shadow.scale.setScalar((p.sit?.7:1)*(1+.12*p.clearance));
        shadow.material.opacity=.58*(1-p.clearance/2.9)/(1+p.clearance*2.2);
      }
      rig.update(dt, p);
    }
    for (const m of this.movers) { const p = m.st.p; m.obj.position.set(p[0], p[1], p[2]); if (m.spin) m.spin.rotation.y += (Math.abs(m.st.d[1]) > 1e-5 ? 1.2 : 0) * dt; }
    for (const w of this.wheel) { const st = sim.w.mById[w.id + '_0']; if (st) w.obj.rotation.z = st.ang - (st.m.circle?.phase ?? 0); }
    const a = sim.cur; const R2 = 66 * 66;
    for (const v of this.views) {
      const e = v.e, r = v.root; const dx = r.position.x - cam.x, dz = r.position.z - cam.z; const far = dx * dx + dz * dz > R2;
      let vis = !far && sim.shown(e);
      if(v.rig&&dx*dx+dz*dz>(e.t==='animal'||e.t==='pick'?32:49)**2)vis=false;
      if (vis && clip && e.p[1] > clip.y && e.p[0] > clip.x0 && e.p[0] < clip.x1 && e.p[2] > clip.z0 && e.p[2] < clip.z1) vis = false;
      const got = sim.got.has(e.id); let st = !!f[e.id];
      if (e.t === 'spark' || e.t === 'pick') vis = vis && !got;
      if (e.t === 'pot') st = got; if (e.t === 'biglight') st = !!f[`o${e.o.n}.done`] || lightsOn; if (e.t === 'spirit') vis = false; if (e.t === 'photo') vis = vis && (e.o.grp === 'bird');
      if (e.t === 'latch' && e.o.look === 'gull' && st) vis = false;
      if (v.mark) { const u = !far && this.marksOn && sim.shown(e) && dx * dx + dz * dz < 500 && !(e.t === 'photo' && got) && !(e.t === 'pot') && !(e.t === 'nap') && (e.t === 'npc' ? this.npcBusy(e) : !!sim.usable(e, e.who === 'cat' ? sim.cat : e.who === 'mira' ? sim.mira : a) || (e.t === 'push' && !st)); v.mark.visible = u; if (u) { const it = sim.items[e.id]; const ip = it && it.s >= 1 ? sim.itemPos(e.id) : e.p; const hh = e.t === 'npc' ? (v.rig?.height ?? 1.7) + 0.45 : e.t === 'photo' ? 1.9 : 0.75; v.mark.position.set(ip[0], ip[1] + hh + Math.sin(time * 2.4 + v.t) * 0.06, ip[2]); const near = Math.hypot(ip[0] - a.x, ip[2] - a.z); const mine = e.who === 'any' || e.who === a.who; v.mark.scale.setScalar((mine ? 0.5 : 0.36) * Math.min(1.6, Math.max(1, near / 9))); (v.mark.material as THREE.SpriteMaterial).opacity = mine ? 1 : 0.6; } }
      r.visible = vis; if (!vis) continue;
      v.t += dt;
      if (v.on) v.on.visible = st; if (v.off) v.off.visible = !st;
      if (v.glow) v.glow.material.opacity = 0.75 + Math.sin(v.t * 3) * 0.2;
      const mv = v.mv;
      if (mv) switch (v.anim) {
        case 'rotx': v.a += ((st ? 0.7 : -0.7) - v.a) * Math.min(1, dt * 10); mv.rotation.x = v.a; break;
        case 'rotz': v.a += ((st ? 1.57 : 0) - v.a) * Math.min(1, dt * 10); mv.rotation.z = v.a; break;
        case 'spin': if (st) mv.rotation.z += dt * 3; break;
        case 'spinx': if (st) mv.rotation.x += dt * 4; break;
        case 'squash': mv.scale.y = st ? 0.6 + Math.sin(v.t * 6) * 0.35 : 1; break;
        case 'pull': v.a += ((st ? 0.9 : -0.5) - v.a) * Math.min(1, dt * 8); mv.rotation.x = v.a; break;
        case 'lid': v.a += ((st ? -1.35 : 0) - v.a) * Math.min(1, dt * 6); mv.rotation.x = v.a; break;
        case 'press': mv.position.y = st ? 0.0 : 0.03; break;
        case 'ring': mv.visible = st; if (st) mv.rotation.z = Math.sin(v.t * 7) * 0.45 * Math.max(0.15, 1 - v.a); v.a = st ? Math.min(1, v.a + dt * 0.25) : 0; break;
        case 'bob': break;
        case 'float': mv.position.y = 0.12 + Math.sin(v.t * 2.2) * 0.06; mv.rotation.y += dt * 1.2; break;
        case 'spark': mv.position.y = Math.sin(v.t * 2) * 0.12; mv.rotation.y += dt * 2.4; break;
      }
      if (v.anim === 'bob' && v.on) { v.on.position.y = Math.sin(v.t * 2) * 0.08; if (v.off) v.off.position.y = Math.sin(v.t * 2.6) * 0.05; }
      if (e.t === 'item' || e.t === 'knock') { const it = sim.items[e.id]; const ip = sim.itemPos(e.id); if (it.s === 3) { r.visible = false; continue; } if (it.s === 2) { const m = sim.mira; r.position.set(m.x + Math.sin(m.yaw) * 0.36, m.y + 0.62, m.z + Math.cos(m.yaw) * 0.36); r.rotation.y = m.yaw; mv!.position.y = 0; mv!.rotation.y = 0; } else { r.position.set(ip[0], ip[1], ip[2]); if (it.s === 1) { mv!.position.y = 0.1 + Math.sin(v.t * 2.4) * 0.05; mv!.rotation.y += dt; } else { mv!.position.y = 0; } } }
      else if (e.t === 'ball') { const b = sim.balls.find((x) => x.e === e)!.b; r.position.set(b.x, b.y, b.z); mv!.rotation.x += (b.vz * dt) / 0.22; mv!.rotation.z -= (b.vx * dt) / 0.22; }
      else if (e.t === 'toyboat') { const q = sim.qs.p10; const tg = q >= 0 ? sim.marks.get(`cp${q + 1}`) : null; if (tg) { const tx = tg.p[0], tz = tg.p[2]; r.position.x += (tx - r.position.x) * Math.min(1, dt * 0.9); r.position.z += (tz - r.position.z) * Math.min(1, dt * 0.9); r.rotation.y = Math.atan2(tx - r.position.x, tz - r.position.z); } r.position.y = (sim.w.groundY(r.position.x, r.position.z) < 0 ? -0.45 : 0.02) + Math.sin(v.t * 2) * 0.03; r.rotation.z = Math.sin(v.t * 1.7) * 0.08; }
      else if (v.rig) {
        this.actor(v, dt, time, a);
        // Тень считается только рядом с героем: дальше карта теней всё равно не достаёт.
        { const hx = r.position.x - a.x, hz = r.position.z - a.z, c = hx * hx + hz * hz < 24 * 24; if (v.cast !== c) { v.cast = c; r.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.castShadow = c; }); } }
        // Прохожий между камерой и героем продолжает движение за кадром.
        if((e.t==='walker'||e.t==='npc') && dx*dx+dz*dz<20 &&
          occludes(r.position.x,r.position.y,r.position.z,v.rig.height,.4))r.visible=false;
      }
    }
  }
  private npcBusy(e: Ent): boolean { const g = e.o.giver as string | undefined; if (g && this.sim.qs[g] === -2) return true; for (const id in this.sim.qs) { if (this.sim.qs[id] < 0) continue; const st = this.sim.step(id); if (st && st.type === 'talk' && st.v === e.id) return true; } return false; }
  private actor(v: View, dt: number, time: number, a: { x: number; y: number; z: number }) {
    const e = v.e, r = v.root, p = v.pose!; p.time = time; const hx = a.x - r.position.x, hz = a.z - r.position.z, hd = Math.hypot(hx, hz), near = hd < 3.2 && Math.abs(a.y - r.position.y) < 2;
    if (e.t === 'npc') { p.wave = near && !p.sit && !['baker','gran','gramps'].includes(e.o.k); if (near && e.o.k !== 'duck') { let d = Math.atan2(hx, hz) - r.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; r.rotation.y += d * Math.min(1, dt * 5); } else { let d = e.yaw - r.rotation.y; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; r.rotation.y += d * Math.min(1, dt * 2); } }
    else if (e.t === 'walker') {
      const path = v.path!;
      if (hd < 1.5 && Math.abs(a.y-r.position.y)<1.7) {
        p.speed=0;p.wave=true;
        if(hd<.89){
          // Не загораживать героя и не шагать сквозь ближайший автомобиль.
          const dx=hd>.001?-hx/hd:1,dz=hd>.001?-hz/hd:0;
          const step=Math.min(.92-hd,dt*1.85);
          for(const k of [0,.89,-.89]){
            const x=r.position.x+step*(dx*Math.cos(k)-dz*Math.sin(k));
            const z=r.position.z+step*(dz*Math.cos(k)+dx*Math.sin(k));
            if(this.sim.w.groundY(x,z)===0 && this.sim.w.free('mira',x,0,z,.25,1.7)){
              r.position.set(x,0,z);p.speed=1.1;p.wave=false;break;
            }
          }
        }
      }
      else { p.wave = false; const tg = path[v.seg! + v.dir!] ?? path[v.seg!]; const dx = tg[0] - r.position.x, dz = tg[1] - r.position.z, d = Math.hypot(dx, dz); if (d < 0.2) { v.seg! += v.dir!; if (v.seg! + v.dir! < 0 || v.seg! + v.dir! >= path.length) v.dir = -v.dir!; } else { const ty = Math.atan2(dx, dz); let dd = ty - r.rotation.y; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI; r.rotation.y += dd * Math.min(1, dt * 6); r.position.x += (dx / d) * v.s * dt; r.position.z += (dz / d) * v.s * dt; p.speed = v.s; } }
    } else if (e.t === 'animal') {
      const k = e.o.k as string;
      if (k === 'pigeon' || k === 'sparrow' || k === 'gull') { // взлетают, когда герой рядом
        // к птице можно подкрасться или допрыгнуть: кот, поймавший её в прыжке, получает пёрышко
        const h = this.sim.cur, cat = h.who === 'cat', air = cat && (!h.ground || this.sim.time - this.sim.pounceAt < 0.35), sneak = cat && (air || h.speed < 2.2);
        if (v.a === 0 && hd < (sneak ? 1.0 : 2.6) && Math.abs(a.y - e.p[1]) < 2) {
          v.a = 0.001; v.s = Math.atan2(-hx, -hz) + (Math.random() - 0.5); this.fx.burst('poof', v.home[0], v.home[1] + 0.25, v.home[2], 0xf4f4f8, 9);
          if (air) { this.fx.burst('dust', v.home[0], v.home[1] + 0.4, v.home[2], k === 'pigeon' ? 0xb8c0d0 : k === 'gull' ? 0xffffff : 0xc9a47a, 14); this.sim.catchBird(); }
        }
        if (v.a > 0) { v.a += dt; const t = Math.min(1, v.a / 1.3), back = v.a > 9 && Math.hypot(a.x - v.home[0], a.z - v.home[2]) > 7; p.ground = false; r.position.set(v.home[0] + Math.sin(v.s) * 7 * t, v.home[1] + 5 * t * (2 - t), v.home[2] + Math.cos(v.s) * 7 * t); r.rotation.y = v.s; r.visible = t < 1; if (back) { v.a = 0; p.ground = true; r.position.set(...v.home); } }
      } else if (k === 'duck' || k === 'swan') { if (this.sim.w.groundY(v.home[0], v.home[2]) < 0) { const an = v.t * 0.25 + v.home[0]; r.position.set(v.home[0] + Math.cos(an) * 2.2, -0.5 + Math.sin(v.t * 2) * 0.015, v.home[2] + Math.sin(an) * 2.2); r.rotation.y = -an; } }
      else if(e.o.roam){
        const [x,z]=e.o.roam, dog=k==='dog';
        const tx=v.dir===-1?v.home[0]:x,tz=v.dir===-1?v.home[2]:z;
        const ux=tx-r.position.x,uz=tz-r.position.z,d=Math.hypot(ux,uz);
        if(d<.05){v.dir=v.dir===-1?1:-1;v.a=dog?1.5:3.3;}
        v.a=Math.max(0,v.a-dt);
        const stop=near||v.a>0;
        p.sit=!dog&&stop;p.wave=dog&&near;
        const yaw=near?Math.atan2(hx,hz):Math.atan2(ux,uz);
        const delta=yaw-r.rotation.y;
        r.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6);
        p.speed=stop?0:dog?1.42:.86;
        if(d>.05 && p.speed){const f=Math.min(1,dt*p.speed/d);r.position.x+=ux*f;r.position.z+=uz*f;}
      }
      else if (k === 'dog') { p.wave = near; if (near) r.rotation.y = Math.atan2(hx, hz); }
    } else if (e.t === 'pick' && e.o.k === 'duckling') { r.position.y = e.p[1] + (this.sim.w.groundY(e.p[0], e.p[2]) < 0 ? -0.48 - e.p[1] : 0); }
    v.rig!.update(dt, p);
  }
}
