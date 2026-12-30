// Герои, жители и животные: модели собираются кодом, движения считаются на лету.
import * as THREE from 'three';
import { SkinCat, SkinHuman, hasCat, hasChar } from './chars';
import { GB, mix, shade } from './gb';

export interface Pose { state: string; speed: number; ground: boolean; vy: number; carry: boolean; act: number; sit?: boolean; time: number; climbV?: number; wave?: boolean; clearance?: number; air?: number; prep?: number; idle?: string; idleT?: number; look?: number }
export interface ActorMats { body: THREE.Material; cat: THREE.Material; glow: THREE.Material }
export interface Rig { root: THREE.Group; update(dt: number, p: Pose): void; height: number; setWear?(hat: Wear | null, neck: Wear | null, jacket: number | null, w?: Record<string,string>): void }
export interface Wear { shape: string; col: number }

const SKIN = [0xf6d2b4, 0xeec3a0, 0xd9a47c, 0xfadcc4];
const mesh = (g: GB, m: THREE.Material, shadow = true) => { const o = new THREE.Mesh(g.geo(), m); o.castShadow = shadow; return o; };
const grp = (x = 0, y = 0, z = 0, ...ch: THREE.Object3D[]) => { const o = new THREE.Group(); o.position.set(x, y, z); for (const c of ch) o.add(c); return o; };
const ease = (cur: number, tgt: number, k: number) => cur + (tgt - cur) * k;

/** Головные уборы. r — радиус головы, центр головы в начале координат. */
export function drawHat(g: GB, shape: string, col: number, r: number) {
  const d = shade(col, 0.78);
  switch (shape) {
    case 'cap': g.ball(0, 0.42 * r, 0, 1.04 * r, 0.7 * r, 1.04 * r, col, 9, 5, 0.1); g.box(-0.6 * r, 0.38 * r, 0.6 * r, 0.6 * r, 0.46 * r, 1.55 * r, d, { ao: 0 }); g.ball(0, 1.1 * r, 0, 0.12 * r, 0.08 * r, 0.12 * r, d, 5, 3, 0); break;
    case 'tophat': g.cyl(0, 0.72 * r, 0, 1.15 * r, 1.15 * r, 0.07 * r, col, 10); g.cyl(0, 0.78 * r, 0, 0.7 * r, 0.74 * r, 0.95 * r, col, 10); g.cyl(0, 0.8 * r, 0, 0.73 * r, 0.75 * r, 0.2 * r, 0xc8243a, 10, { noCap: true }); break;
    case 'leaf': g.ball(0, 1.02 * r, 0.1 * r, 0.42 * r, 0.06 * r, 0.75 * r, col, 7, 4, 0.1); g.cyl(0, 0.95 * r, -0.55 * r, 0.04 * r, 0.03 * r, 0.25 * r, 0x5a4a32, 4); break;
    case 'sailor': g.cyl(0, 0.7 * r, 0, 0.8 * r, 1.08 * r, 0.3 * r, col, 10); g.cyl(0, 0.68 * r, 0, 0.82 * r, 0.84 * r, 0.14 * r, 0x2c3e66, 10, { noCap: true }); g.box(-0.1 * r, 0.3 * r, -0.95 * r, 0.02 * r, 0.75 * r, -0.85 * r, 0x2c3e66, { ao: 0 }); g.box(0.04 * r, 0.2 * r, -0.95 * r, 0.16 * r, 0.75 * r, -0.85 * r, 0x2c3e66, { ao: 0 }); break;
    case 'cherry': for (const s of [-1, 1]) { g.ball(s * 0.28 * r, 1.12 * r, 0.1 * r, 0.26 * r, 0.26 * r, 0.26 * r, col, 7, 5, 0.25); g.beam([s * 0.28 * r, 1.3 * r, 0.1 * r], [0, 1.62 * r, 0], 0.025 * r, 0x4f7a3a); } g.ball(0.18 * r, 1.62 * r, 0, 0.2 * r, 0.04 * r, 0.1 * r, 0x6cc070, 5, 3, 0); break;
    case 'crown': g.cyl(0, 0.75 * r, 0, 0.72 * r, 0.76 * r, 0.32 * r, col, 10, { noCap: true }); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.cyl(Math.sin(a) * 0.68 * r, 1.05 * r, Math.cos(a) * 0.68 * r, 0.16 * r, 0, 0.32 * r, col, 4); g.ball(Math.sin(a) * 0.68 * r, 1.4 * r, Math.cos(a) * 0.68 * r, 0.07 * r, 0.07 * r, 0.07 * r, i % 2 ? 0xe85d4a : 0x4aa3df, 4, 3, 0); } break;
    case 'bucket': g.cyl(0, 0.52 * r, 0, 1.55 * r, 0.95 * r, 0.2 * r, col, 12, { noCap: true }); g.ball(0, 0.62 * r, 0, 0.98 * r, 0.62 * r, 0.98 * r, col, 9, 5, 0.1); g.cyl(0, 0.68 * r, 0, 1.0 * r, 0.98 * r, 0.12 * r, d, 10, { noCap: true }); break;
    case 'chef': g.cyl(0, 0.7 * r, 0, 0.74 * r, 0.8 * r, 0.6 * r, col, 10); g.ball(0, 1.45 * r, 0, 0.98 * r, 0.42 * r, 0.98 * r, col, 9, 5, 0.12); break;
    case 'cone': g.cyl(0, 0.62 * r, 0, 1.3 * r, 1.3 * r, 0.06 * r, col, 10); g.cyl(0, 0.66 * r, 0, 0.8 * r, 0.04 * r, 1.6 * r, col, 9); g.ball(0.3 * r, 1.2 * r, 0.45 * r, 0.1 * r, 0.1 * r, 0.04 * r, 0xf2c84b, 5, 3, 0); g.ball(-0.35 * r, 0.95 * r, 0.52 * r, 0.08 * r, 0.08 * r, 0.04 * r, 0xf2c84b, 5, 3, 0); break;
    case 'prop': g.ball(0, 0.5 * r, 0, 0.98 * r, 0.6 * r, 0.98 * r, col, 9, 5, 0.1); g.cyl(0, 1.05 * r, 0, 0.05 * r, 0.05 * r, 0.3 * r, 0xf2c84b, 5); g.box(-0.8 * r, 1.33 * r, -0.1 * r, 0.8 * r, 1.37 * r, 0.1 * r, 0xe85d4a, { ao: 0 }); g.box(-0.1 * r, 1.33 * r, -0.8 * r, 0.1 * r, 1.37 * r, 0.8 * r, 0xf2c84b, { ao: 0 }); break;
    case 'flower': for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.ball(0.42 * r + Math.sin(a) * 0.26 * r, 0.98 * r, 0.25 * r + Math.cos(a) * 0.26 * r, 0.18 * r, 0.07 * r, 0.18 * r, col, 6, 3, 0); } g.ball(0.42 * r, 1.02 * r, 0.25 * r, 0.14 * r, 0.1 * r, 0.14 * r, 0xf2c84b, 6, 4, 0); break;
    case 'beret': g.ball(0.12 * r, 0.82 * r, -0.05 * r, 1.12 * r, 0.36 * r, 1.12 * r, col, 10, 5, 0.15); g.cyl(0.12 * r, 1.14 * r, -0.05 * r, 0.05 * r, 0.03 * r, 0.14 * r, d, 4); break;
  }
}
/** Украшения на шее. rb — радиус шеи, начало координат — основание шеи. */
export function drawNeck(g: GB, shape: string, col: number, rb: number, front = 1) {
  const z = rb * front;
  if (shape !== 'bow') g.cyl(0, -0.02, 0, rb * 1.12, rb * 1.08, shape === 'scarf' ? rb * 0.75 : rb * 0.32, col, 10, { noCap: true, ao: 0 });
  switch (shape) {
    case 'bow': g.cyl(0, 0, 0, rb * 1.08, rb * 1.06, rb * 0.25, shade(col, 0.8), 10, { noCap: true, ao: 0 }); for (const s of [-1, 1]) g.ball(s * rb * 0.6, rb * 0.1, z * 1.1, rb * 0.6, rb * 0.42, rb * 0.25, col, 6, 4, 0.1); g.ball(0, rb * 0.1, z * 1.15, rb * 0.22, rb * 0.22, rb * 0.22, shade(col, 0.8), 5, 4, 0); break;
    case 'tag': g.ball(0, -rb * 0.5, z * 1.15, rb * 0.5, rb * 0.28, rb * 0.1, 0xf2a03c, 6, 4, 0); g.tri([rb * 0.4, -rb * 0.5, z * 1.15], [rb * 0.8, -rb * 0.2, z * 1.15], [rb * 0.8, -rb * 0.8, z * 1.15], 0xf2a03c); g.tri([rb * 0.8, -rb * 0.2, z * 1.15], [rb * 0.4, -rb * 0.5, z * 1.15], [rb * 0.8, -rb * 0.8, z * 1.15], 0xf2a03c); break;
    case 'scarf': g.box(rb * 0.3, -rb * 2.0, z * 1.0, rb * 0.95, rb * 0.2, z * 1.0 + 0.03 * front, col, { ao: 0 }); for (let i = 0; i < 3; i++) g.box(rb * 0.3, -rb * (1.8 - i * 0.7), z * 1.0 + 0.031 * front, rb * 0.95, -rb * (1.55 - i * 0.7), z * 1.0 + 0.035 * front, 0xfff6e6, { ao: 0 }); break;
    case 'bell': g.ball(0, -rb * 0.45, z * 1.1, rb * 0.4, rb * 0.4, rb * 0.4, 0xf2c84b, 7, 5, 0.2); g.ball(0, -rb * 0.75, z * 1.2, rb * 0.12, rb * 0.12, rb * 0.12, 0x7a5a1c, 4, 3, 0); break;
    case 'star': for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, b = a + Math.PI * 0.4; const P = (ang: number, rr: number) => [Math.sin(ang) * rr, -rb * 0.6 + Math.cos(ang) * rr, z * 1.18]; g.tri([0, -rb * 0.6, z * 1.2], P(a + Math.PI * 0.2, rb * 0.28), P(a, rb * 0.62), 0xfff0a0); g.tri([0, -rb * 0.6, z * 1.2], P(b, rb * 0.62), P(a + Math.PI * 0.2, rb * 0.28), 0xfff0a0); g.tri(P(a + Math.PI * 0.2, rb * 0.28), [0, -rb * 0.6, z * 1.2], P(a, rb * 0.62), 0xfff0a0); g.tri(P(b, rb * 0.62), [0, -rb * 0.6, z * 1.2], P(a + Math.PI * 0.2, rb * 0.28), 0xfff0a0); } break;
  }
}

export interface HumanLook { H: number; hr: number; skin: number; hair: number; style: 'pig' | 'bun' | 'short' | 'bald' | 'long' | 'bob'; top: number; bottom: number; shoes: number; skirt?: boolean; apron?: boolean; beard?: number; hat?: Wear; neck?: Wear; pack?: boolean; stripes?: boolean; hood?: boolean; glasses?: boolean; wide?: number; short?: boolean }

/** Человек: туловище одним гладким телом, руки с локтями, ноги с коленями. Начало координат — между ступнями. */
class Human implements Rig {
  root = new THREE.Group(); height: number;
  private hip: THREE.Group; private head!: THREE.Group; private aL!: THREE.Group; private aR!: THREE.Group; private eL!: THREE.Group; private eR!: THREE.Group; private lL!: THREE.Group; private lR!: THREE.Group; private kL!: THREE.Group; private kR!: THREE.Group; private body!: THREE.Group; private skirt: THREE.Mesh | null = null;
  private ph = Math.random() * 6; private legL: number; private sitY = 0; private r = { aL: 0, aR: 0, lL: 0, lR: 0, aLz: 0, aRz: 0, lean: 0, hy: 0, head: 0, eL: 0, eR: 0, kL: 0, kR: 0, tw: 0 };
  constructor(private L: HumanLook, private M: ActorMats) { this.height = L.H; this.legL = L.H * (L.H < 1.45 ? 0.44 : 0.47); this.hip = grp(0, this.legL); this.root.add(this.hip); this.build(); }
  setWear(hat: Wear | null, neck: Wear | null, jacket: number | null) { this.L = { ...this.L, hat: hat ?? undefined, neck: neck ?? undefined, top: jacket ?? 0xf2c84b }; this.build(); }
  private build() {
    const L = this.L, H = L.H, w = L.wide ?? 1, kid = H < 1.45; for (const o of [this.hip, ...(this.lL ? [this.lL, this.lR] : [])]) { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry.dispose(); }); o.clear(); }
    if (this.lL) { this.root.remove(this.lL); this.root.remove(this.lR); }
    const legL = this.legL, hr = L.hr, neckL = H * 0.028, tH = H - legL - neckL - hr * 1.94, sw = H * (kid ? 0.108 : 0.112) * w, rl = H * (kid ? 0.039 : 0.036) * (0.85 + 0.15 * w), fem = L.skirt && !kid;
    // --- туловище: бёдра, талия, грудь, плечи ---
    const g = new GB(); const top = L.top, hem = tH * (L.hood ? 0.03 : 0.1), loose = L.hood ? 0.06 : 0;
    const prof: [number, number, number][] = [[-H * 0.035, 0.5, 0.42], [0, fem ? 0.9 : 0.84, 0.56], [hem, (fem ? 0.9 : 0.86) + loose, 0.58 + loose], [tH * 0.38, (kid ? 0.84 : fem ? 0.72 : 0.8) + loose, 0.52 + loose], [tH * 0.72, 0.95, fem ? 0.62 : 0.58], [tH * 0.92, 1, 0.5], [tH, 0.68, 0.42], [tH * 1.04, 0.32, 0.3]];
    const at = (y: number): [number, number] => { for (let i = 0; i + 1 < prof.length; i++) if (y <= prof[i + 1][0]) { const a = prof[i], b = prof[i + 1], t = Math.max(0, (y - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; } return [prof[prof.length - 1][1], prof[prof.length - 1][2]]; };
    const sec = (y: number, kx: number, kz: number, col: number, grow = 0) => ({ c: [0, y, 0], r: [sw * kx + grow, 0, 0], u: [0, 0, sw * kz + grow], n: 2.5, col });
    const secs = prof.map(([y, kx, kz]) => sec(y, kx, kz, y < hem - 1e-6 ? L.bottom : top)); secs.splice(2, 0, sec(hem - 0.002, prof[2][1] - 0.03, prof[2][2] - 0.03, L.bottom));
    g.loft(secs, top, { seg: 12, ao: 0.12, capA: true, capB: true });
    this.skirt = null; if (L.skirt) { const k = new GB(), y0 = tH * 0.16, y1 = -legL * (kid ? 0.36 : 0.5), a = at(y0); k.loft([sec(y0, a[0], a[1], L.bottom, 0.004), sec(y0 * 0.3, a[0] + 0.12, a[1] + 0.14, L.bottom), sec(y1, kid ? 1.38 : 1.12, kid ? 1.2 : 0.95, L.bottom), sec(y1 + 0.004, kid ? 1.3 : 1.05, kid ? 1.12 : 0.88, shade(L.bottom, 0.55))], L.bottom, { seg: 12, ao: 0.22, capB: true }); this.skirt = mesh(k, this.M.body); this.hip.add(this.skirt); }
    if (L.stripes) for (let i = 0; i < 4; i++) { const y = tH * (0.2 + i * 0.18), a = at(y), b = at(y + tH * 0.07); g.loft([sec(y, a[0], a[1], 0x2c3e66, 0.004), sec(y + tH * 0.07, b[0], b[1], 0x2c3e66, 0.004)], 0x2c3e66, { seg: 12, ao: 0 }); }
    if (L.apron) { g.box(-sw * 0.56, -legL * 0.32, sw * 0.3, sw * 0.56, tH * 0.74, sw * 0.66, 0xffffff, { ao: 0.06 }); for (const s of [-1, 1]) g.beam([s * sw * 0.4, tH * 0.72, sw * 0.6], [s * sw * 0.3, tH * 1.0, sw * 0.2], 0.02, 0xffffff); }
    if (L.hood) { g.ball(0, tH * 0.98, -sw * 0.52, sw * 0.66, sw * 0.4, sw * 0.42, shade(top, 0.9), 9, 6, 0.2); g.rbox(-sw * 0.44, tH * 0.12, sw * 0.4, sw * 0.44, tH * 0.34, sw * 0.665, 0.02, shade(top, 0.93)); for (const s of [-1, 1]) g.beam([s * sw * 0.14, tH * 0.96, sw * 0.52], [s * sw * 0.16, tH * 0.72, sw * 0.63], 0.008, 0xfff6e6); }
    if (L.pack) { const z0 = -sw * 1.32, z1 = -sw * 0.42; g.rbox(-sw * 0.66, tH * 0.2, z0, sw * 0.66, tH * 0.98, z1, 0.035, 0xd8493c, { top: 0xe2604f, ao: 0.15 }); g.rbox(-sw * 0.46, tH * 0.26, z0 - sw * 0.2, sw * 0.46, tH * 0.58, z0 + 0.02, 0.025, 0xb53a30, { ao: 0.1 }); g.beam([sw * 0.82, tH * 0.12, -sw * 0.9], [sw * 0.82, tH * 1.3, -sw * 1.15], 0.022, 0x4aa3df); g.ball(sw * 0.82, tH * 1.33, -sw * 1.16, 0.034, 0.034, 0.034, 0x7a5a3c, 6, 4, 0);
      for (const s of [-1, 1]) { g.beam([s * sw * 0.56, tH * 0.98, z1], [s * sw * 0.58, tH * 0.99, sw * 0.26], 0.026, 0xb53a30); g.beam([s * sw * 0.58, tH * 0.99, sw * 0.26], [s * sw * 0.62, tH * 0.5, sw * 0.6], 0.026, 0xb53a30); } }
    g.cyl(0, tH * 0.98, 0, hr * 0.3, hr * 0.28, neckL + hr * 0.3, L.skin, 8, { noCap: true });
    if (L.neck) { g.at(0, tH * 1.04, 0); drawNeck(g, L.neck.shape, L.neck.col, hr * 0.4); g.at(); }
    this.body = grp(0, 0, 0, mesh(g, this.M.body)); this.hip.add(this.body);
    // --- голова ---
    const h = new GB(); h.ball(0, 0, 0, hr, hr * 0.98, hr * 0.95, L.skin, 18, 12, 0.1);
    for (const s of [-1, 1]) { h.ball(s * hr * 0.36, hr * 0.02, hr * 0.88, hr * 0.095, hr * 0.13, hr * 0.06, 0x2a2430, 7, 5, 0); h.ball(s * hr * 0.33, hr * 0.07, hr * 0.93, hr * 0.033, hr * 0.042, hr * 0.03, 0xffffff, 4, 3, 0); h.ball(s * hr * 0.56, -hr * 0.26, hr * 0.74, hr * 0.15, hr * 0.085, hr * 0.06, 0xf5a39a, 6, 3, 0); h.ball(s * hr * 0.97, -hr * 0.02, 0, hr * 0.1, hr * 0.17, hr * 0.13, L.skin, 5, 4, 0); h.beam([s * hr * 0.22, hr * 0.27, hr * 0.92], [s * hr * 0.5, hr * 0.25, hr * 0.84], hr * 0.022, shade(L.hair, 0.8)); }
    h.ball(0, -hr * 0.12, hr * 0.96, hr * 0.07, hr * 0.06, hr * 0.06, shade(L.skin, 0.94), 6, 4, 0); h.ball(0, -hr * 0.4, hr * 0.88, hr * 0.13, hr * 0.04, hr * 0.04, 0xb5534f, 6, 3, 0);
    const hc = L.hair, hd = shade(hc, 0.85);
    for(const side of [-1,1]){
      h.ball(.95*hr*side,-.06*hr,0,.114*hr,.188*hr,.108*hr,L.skin,7,5,.12);
      h.beam([.21*hr*side,.202*hr,.902*hr],[.39*hr*side,.237*hr,.855*hr],.023*hr,hd);
      h.beam([.39*hr*side,.237*hr,.855*hr],[.51*hr*side,.19*hr,.796*hr],.017*hr,hd);
      h.ball(.36*hr*side,.078*hr,.895*hr,.118*hr,.061*hr,.028*hr,hd,7,4,0);
    }
    if (L.style !== 'bald') { h.ball(0, hr * 0.2, -hr * 0.12, hr * 1.06, hr * 0.92, hr * 1.02, hc, 12, 7, 0.15); h.ball(-hr * 0.3, hr * 0.56, hr * 0.5, hr * 0.62, hr * 0.34, hr * 0.5, hc, 8, 5, 0.1); h.ball(hr * 0.42, hr * 0.52, hr * 0.48, hr * 0.5, hr * 0.32, hr * 0.5, hd, 8, 5, 0.1); }
    else h.ball(0, hr * 0.1, -hr * 0.35, hr * 1.0, hr * 0.55, hr * 0.75, hc, 9, 5, 0.1);
    if (L.style === 'pig') for (const s of [-1, 1]) { h.ball(s * hr * 1.12, -hr * 0.28, -hr * 0.15, hr * 0.3, hr * 0.42, hr * 0.3, hc, 7, 5, 0.2); h.ball(s * hr * 1.0, hr * 0.02, -hr * 0.12, hr * 0.14, hr * 0.11, hr * 0.14, 0xf28ab2, 5, 4, 0); h.ball(s * hr * 1.18, -hr * 0.7, -hr * 0.18, hr * 0.2, hr * 0.26, hr * 0.2, hd, 6, 4, 0.2); }
    if (L.style === 'bun') h.ball(0, hr * 0.98, -hr * 0.35, hr * 0.42, hr * 0.38, hr * 0.42, hd, 8, 5, 0.15);
    if (L.style === 'long') { h.ball(0, -hr * 0.55, -hr * 0.45, hr * 0.92, hr * 0.95, hr * 0.6, hc, 9, 6, 0.2); }
    if (L.style === 'bob') { for (const s of [-1, 1]) h.ball(s * hr * 0.82, -hr * 0.35, -hr * 0.1, hr * 0.34, hr * 0.62, hr * 0.62, hc, 7, 5, 0.2); h.ball(0, -hr * 0.3, -hr * 0.6, hr * 0.85, hr * 0.62, hr * 0.5, hd, 8, 5, 0.2); }
    if (L.beard) { h.ball(0, -hr * 0.52, hr * 0.5, hr * 0.7, hr * 0.5, hr * 0.5, L.beard, 8, 5, 0.15); h.ball(0, -hr * 0.24, hr * 0.92, hr * 0.3, hr * 0.07, hr * 0.06, L.beard, 6, 3, 0); }
    if (L.glasses) for (const s of [-1, 1]) { h.cyl(s * hr * 0.36, -hr * 0.1, hr * 0.92, hr * 0.2, hr * 0.2, 0.01, 0x39424e, 8, { noCap: true }); h.box(s * hr * 0.36 - hr * 0.2, hr * 0.04, hr * 0.93, s * hr * 0.36 + hr * 0.2, hr * 0.08, hr * 0.96, 0x39424e, { ao: 0 }); }
    if (L.hat) drawHat(h, L.hat.shape, L.hat.col, hr);
    this.head = grp(0, tH * 0.98 + neckL + hr * 0.97, 0, mesh(h, this.M.body)); this.hip.add(this.head);
    this.head.scale.set(kid?.96:.89,1,.96);
    // --- руки: плечо и предплечье с кистью ---
    const ua = H * 0.155, fa = H * 0.14, sleeve = L.short ? L.skin : top;
    const arm = (s: number): [THREE.Group, THREE.Group] => { const a = new GB(); a.cap([0, 0, 0], [0, -ua, 0], rl * 1.12, rl * 0.92, top, 8); const f = new GB(); f.cap([0, 0, 0], [0, -fa, 0], rl * 0.92, rl * 0.76, sleeve, 8); if (!L.short) f.cyl(0, -fa - rl * 0.1, 0, rl * 0.84, rl * 0.84, rl * 0.5, shade(top, 0.86), 8, { noCap: true, ao: 0 }); f.ball(0, -fa - rl * 0.75, 0, rl * 0.86, rl * 1.12, rl * 0.74, L.skin, 7, 5, 0.1); f.ball(-s * rl * 0.5, -fa - rl * 0.5, rl * 0.35, rl * 0.3, rl * 0.5, rl * 0.3, L.skin, 5, 4, 0);
      const el = grp(0, -ua, 0, mesh(f, this.M.body)); return [grp(s * (sw * 0.97 + rl * 0.35), tH * 0.9, 0, mesh(a, this.M.body), el), el]; };
    [this.aL, this.eL] = arm(-1); [this.aR, this.eR] = arm(1); this.hip.add(this.aL, this.aR);
    // --- ноги: бедро и голень с ботинком ---
    const fh = H * (kid ? 0.05 : 0.04), th = legL * 0.5, sh = legL - th - fh, rt = H * (kid ? 0.06 : 0.056) * (0.85 + 0.15 * w), rk = H * (kid ? 0.047 : 0.043), ra = H * (kid ? 0.039 : 0.034), pants = L.skirt ? L.skin : L.bottom; this.sitY = -legL + rt * 1.15;
    const leg = (s: number): [THREE.Group, THREE.Group] => { const a = new GB(); a.cap([0, 0, 0], [0, -th, 0], rt, rk, pants, 8); const b = new GB(); b.cap([0, 0, 0], [0, -sh, 0], rk, ra, pants, 8);
      if (L.skirt) b.cap([0, -sh * 0.62, 0], [0, -sh, 0], ra * 1.12, ra * 1.06, 0xffffff, 8); else b.cyl(0, -sh - ra * 0.2, 0, ra * 1.25, ra * 1.2, ra * 0.9, shade(L.bottom, 0.88), 8, { noCap: true, ao: 0 });
      b.loft([[-0.9, 0.5, 0.35], [-0.72, 1.12, 0.8], [-0.1, 1.25, 1], [0.75, 1.28, 0.95], [1.5, 1.2, 0.72], [1.95, 0.85, 0.5], [2.08, 0.4, 0.3]].map(([z, kx, ky]) => ({ c: [0, -sh - fh * 0.2 + fh * 0.6 * ky * 0.5 - fh * 0.38, ra * z], r: [ra * kx, 0, 0], u: [0, fh * 0.62 * ky, 0], n: 2.6, kb: 0.6 / Math.max(0.3, ky) })), L.shoes, { seg: 9, ao: 0.15, capA: true, capB: true });
      b.loft([[-0.82, 1.0], [-0.1, 1.3], [0.75, 1.33], [1.5, 1.25], [2.0, 0.8]].map(([z, kx]) => ({ c: [0, -sh - fh * 0.86, ra * z], r: [ra * kx, 0, 0], u: [0, fh * 0.16, 0], n: 4 })), 0xf4f1e8, { seg: 9, ao: 0.1, capA: true, capB: true });
      const kn = grp(0, -th, 0, mesh(b, this.M.body)); return [grp(s * sw * 0.42, this.legL, 0, mesh(a, this.M.body), kn), kn]; };
    [this.lL, this.kL] = leg(-1); [this.lR, this.kR] = leg(1); this.root.add(this.lL, this.lR);
  }
  update(dt: number, p: Pose) {
    const k = Math.min(1, dt * 14), r = this.r, mv = Math.min(1, p.speed / 3.2);
    this.ph += dt * (3.4 + p.speed * 1.9) * (p.speed > 0.2 || p.state === 'climb' ? 1 : 0);
    const s = Math.sin(this.ph), c = Math.cos(this.ph), breath = Math.sin(p.time * 2.1 + this.ph * 0.01);
    let aL = 0.04, aR = 0.04, lL = 0, lR = 0, az = 0.09, lean = 0, hy = 0, head = 0, eL = -0.14, eR = -0.14, kL = 0, kR = 0, tw = 0;
    if (p.sit || p.state === 'sit') { lL = -1.42; lR = -1.5; kL = 0.3; kR = 0.12; aL = aR = -0.35; eL = eR = -0.7; hy = this.sitY; lean = -0.12; }
    else if (p.state === 'climb') { const q = Math.sin(this.ph * 1.3); aL = -2.4 + q * 0.5; aR = -2.4 - q * 0.5; eL = -0.5 + q * 0.4; eR = -0.5 - q * 0.4; lL = -0.6 - q * 0.5; lR = -0.6 + q * 0.5; kL = 1.0 + q * 0.5; kR = 1.0 - q * 0.5; lean = -0.1; }
    else if (p.state === 'mantle') { aL = aR = -2.9; eL = eR = -0.3; lL = -1.0; kL = 1.3; lR = 0.2; kR = 0.3; lean = 0.25; }
    else if (p.state === 'hold') { const q = Math.sin(p.time * 5); aL = -1.1 + q * 0.3; aR = -1.1 - q * 0.3; eL = eR = -0.5; lean = 0.18; lL = 0.25; lR = -0.3; kL = 0.1; kR = 0.3; }
    else if (!p.ground) { if (p.vy > 0) { aL = aR = -2.5; eL = eR = -0.3; lL = -0.8; kL = 1.1; lR = 0.3; kR = 0.6; az = 0.35; } else { aL = aR = -1.8; eL = eR = -0.25; az = 0.7; lL = -0.35; kL = 0.6; lR = 0.25; kR = 0.5; } lean = 0.1; }
    else { const sw = 0.62 + 0.2 * mv; aL = s * sw * mv + 0.04; aR = -s * sw * mv + 0.04; lL = -s * 0.72 * mv; lR = s * 0.72 * mv; kL = mv * (0.12 + 1.05 * Math.max(0, c)); kR = mv * (0.12 + 1.05 * Math.max(0, -c)); eL = -0.14 - mv * (0.45 + 0.35 * Math.max(0, -s)); eR = -0.14 - mv * (0.45 + 0.35 * Math.max(0, s));
      lean = 0.1 * mv; hy = -Math.abs(s) * 0.03 * mv * this.legL + breath * 0.004; head = breath * 0.03 * (1 - mv); tw = s * 0.1 * mv; }
    if (p.carry) { aL = aR = -0.75; eL = eR = -1.1; az = -0.12; }
    if (p.act > 0) { aR = -1.3 + Math.sin(p.act * 14) * 0.3; eR = -0.6; }
    if (p.wave) { aR = -2.6; eR = -0.5 + Math.sin(p.time * 9) * 0.45; az = 0.3; }
    r.aL = ease(r.aL, aL, k); r.aR = ease(r.aR, aR, k); r.lL = ease(r.lL, lL, k); r.lR = ease(r.lR, lR, k); r.aLz = ease(r.aLz, az, k); r.lean = ease(r.lean, lean, k); r.hy = ease(r.hy, hy, k); r.head = ease(r.head, head, k);
    r.eL = ease(r.eL, eL, k); r.eR = ease(r.eR, eR, k); r.kL = ease(r.kL, kL, k); r.kR = ease(r.kR, kR, k); r.tw = ease(r.tw, tw, k);
    this.aL.rotation.set(r.aL, 0, -r.aLz); this.aR.rotation.set(r.aR, 0, r.aLz); this.eL.rotation.x = r.eL; this.eR.rotation.x = r.eR; this.lL.rotation.x = r.lL; this.lR.rotation.x = r.lR; this.kL.rotation.x = r.kL; this.kR.rotation.x = r.kR;
    this.hip.position.y = this.legL + r.hy; this.lL.position.y = this.lR.position.y = this.legL + r.hy; this.hip.rotation.set(r.lean, r.tw, 0); this.head.rotation.x = r.head - r.lean * 0.6;
    if (this.skirt) { const f = Math.max(Math.abs(r.lL), Math.abs(r.lR)); this.skirt.scale.z = 1 + Math.min(1.1, f) * 0.75; this.skirt.position.z = -Math.min(r.lL, r.lR, 0) * 0.06 - Math.max(r.lL, r.lR, 0) * 0.02; }
    this.head.rotation.y = Math.sin(p.time * 0.5 + this.ph * 0.02) * 0.12 * (1 - mv) - r.tw * 0.8;
  }
}

export interface CatLook { col: number; belly?: number; eye: number; s: number; glow?: boolean; hat?: Wear; neck?: Wear }
class Cat implements Rig {
  root = new THREE.Group(); height = 0.5; private b = grp(0, 0.24, 0); private head!: THREE.Group; private tail: THREE.Group[] = []; private legs: THREE.Group[] = []; private ears: THREE.Group[] = []; private lid!: THREE.Mesh;
  private ph = Math.random() * 6; private r = { y: 0.24, pitch: 0, head: 0, curl: 0, tailUp: 0.9, sq: 1 }; private blink = 2 + Math.random() * 3;
  constructor(private L: CatLook, private M: ActorMats) { this.root.add(this.b); this.root.scale.setScalar(L.s); this.height = 0.5 * L.s; this.build(); }
  setWear(hat: Wear | null, neck: Wear | null) { this.L = { ...this.L, hat: hat ?? undefined, neck: neck ?? undefined }; this.build(); }
  private build() {
    const L = this.L, c = L.col, mat = L.glow ? this.M.cat : this.M.body; this.b.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose(); }); this.b.clear(); this.tail = []; this.legs = []; this.ears = [];
    const pink = L.glow ? 0xe890a4 : 0xf0b0b0;
    // туловище: одно гладкое тело от крупа до шеи
    const g = new GB(); const st: [number, number, number, number][] = [[-0.272, 0.012, 0.02, 0.022], [-0.25, 0.006, 0.072, 0.078], [-0.19, 0, 0.1, 0.107], [-0.08, 0.002, 0.092, 0.097], [0.04, 0.002, 0.098, 0.104], [0.14, 0.01, 0.1, 0.108], [0.2, 0.04, 0.086, 0.096], [0.25, 0.09, 0.07, 0.076], [0.285, 0.122, 0.05, 0.05]];
    g.loft(st.map(([z, yc, hw, hh]) => ({ c: [0, yc, z], r: [hw, 0, 0], u: [0, hh, 0], n: 2.15 })), c, { seg: 14, ao: 0.16, capA: true, paint: L.belly !== undefined ? (j, _fx, fy) => (fy < -0.5 && j > 0 ? L.belly : undefined) : undefined });
    if (L.belly !== undefined) g.ball(0, 0.0, 0.19, 0.07, 0.085, 0.06, L.belly, 8, 5, 0);
    if (L.neck) { g.at(0, 0.05, 0.21); drawNeck(g, L.neck.shape, L.neck.col, 0.092); g.at(); }
    this.b.add(mesh(g, mat));
    // голова: широкая, со щёчками
    const h = new GB(); h.ball(0, 0, 0, 0.152, 0.128, 0.13, c, 14, 10, 0.08); for (const s of [-1, 1]) { h.ball(s * 0.092, -0.042, 0.03, 0.07, 0.056, 0.075, c, 9, 6, 0.05); h.tri([s * 0.15, -0.04, 0.02], [s * 0.205, -0.075, -0.01], [s * 0.14, -0.085, 0.02], c); h.tri([s * 0.205, -0.075, -0.01], [s * 0.15, -0.04, 0.02], [s * 0.14, -0.085, 0.02], c); }
    h.ball(0, -0.045, 0.1, 0.062, 0.042, 0.045, L.belly ?? c, 9, 6, 0); h.ball(0, -0.02, 0.143, 0.017, 0.012, 0.01, pink, 6, 4, 0);
    for (const s of [-1, 1]) for (const [dy, a] of [[0, 0.02], [-0.02, -0.03], [-0.038, -0.075]]) h.beam([s * 0.05, -0.04 + dy * 0.3, 0.125], [s * 0.22, -0.035 + dy + a, 0.085], 0.0028, 0xf4f4f4);
    if (L.hat) { h.at(0, 0.008, 0); drawHat(h, L.hat.shape, L.hat.col, 0.128); h.at(); }
    // глаза: большие, с вертикальным зрачком и бликом
    const eyes = new GB(); const ec = L.eye, ed = shade(ec, 0.62);
    for (const s of [-1, 1]) { eyes.ball(s * 0.066, 0.01, 0.094, 0.052, 0.055, 0.03, ed, 12, 8, 0); eyes.ball(s * 0.066, 0.006, 0.1, 0.044, 0.046, 0.027, ec, 12, 8, 0); eyes.ball(s * 0.066, 0.0, 0.106, 0.03, 0.03, 0.023, mix(ec, 0xffffff, 0.28), 10, 6, 0); eyes.ball(s * 0.066, 0.008, 0.122, 0.017, 0.036, 0.01, 0x08080c, 8, 6, 0); eyes.ball(s * 0.05, 0.034, 0.129, 0.013, 0.013, 0.006, 0xffffff, 6, 4, 0); eyes.ball(s * 0.08, -0.016, 0.127, 0.006, 0.006, 0.004, 0xffffff, 5, 3, 0); }
    const lid = new GB(); for (const s of [-1, 1]) lid.ball(s * 0.066, 0.012, 0.098, 0.056, 0.059, 0.034, c, 9, 6, 0);
    this.lid = mesh(lid, mat, false); this.lid.visible = false;
    this.head = grp(0, 0.14, 0.26, mesh(h, mat), mesh(eyes, L.glow ? this.M.glow : this.M.body, false), this.lid); this.b.add(this.head);
    for (const s of [-1, 1]) { const e = new GB(); const a = [-0.06, 0, 0.012], b2 = [0.06, 0, 0.012], t = [s * 0.012, 0.135, -0.004], d = [0, 0, -0.05]; e.tri(a, b2, t, c); e.tri(b2, d, t, shade(c, 0.9)); e.tri(d, a, t, shade(c, 0.9)); e.tri([-0.038, 0.012, 0.0135], [0.038, 0.012, 0.0135], [s * 0.01, 0.098, 0.004], L.glow ? 0x5a3a4e : pink); const eg = grp(s * 0.092, 0.085, -0.005, mesh(e, mat, false)); eg.rotation.z = -s * 0.32; this.ears.push(eg); this.head.add(eg); }
    // хвост: длинный и тонкий
    let par: THREE.Object3D = this.b; const NT = 7; for (let i = 0; i < NT; i++) { const t = new GB(); const r0 = 0.027 - i * 0.0018; t.cyl(0, 0, 0, r0, r0 - 0.0018, 0.072, c, 7, { noCap: true, ao: 0 }); t.ball(0, 0.07, 0, r0 - 0.0018, r0 - 0.0018, r0 - 0.0018, c, 6, 4, 0); const tg = grp(0, i ? 0.068 : 0.035, i ? 0 : -0.27, mesh(t, mat, false)); par.add(tg); this.tail.push(tg); par = tg; }
    // лапы: передние с локтем, задние с бедром и скакательным суставом
    const toe = L.glow ? c : L.belly ?? c;
    for (let i = 0; i < 4; i++) { const l = new GB(); const hind = i >= 2, sx = i % 2 ? 1 : -1;
      if (hind) { l.ball(sx * 0.008, -0.02, 0.012, 0.046, 0.082, 0.078, c, 9, 6, 0.05); l.cap([0, -0.03, 0.01], [0, -0.092, 0.036], 0.04, 0.03, c, 8); l.cap([0, -0.092, 0.036], [0, -0.152, -0.026], 0.028, 0.02, c, 8); l.cap([0, -0.152, -0.026], [0, -0.19, -0.006], 0.02, 0.022, c, 8); l.ball(0, -0.19, 0.012, 0.031, 0.022, 0.046, toe, 8, 5, 0); }
      else { l.ball(sx * 0.006, 0.0, 0, 0.04, 0.06, 0.05, c, 8, 5, 0.05); l.cap([0, 0, 0], [0, -0.1, 0.006], 0.036, 0.029, c, 8); l.cap([0, -0.1, 0.006], [0, -0.184, 0], 0.028, 0.023, c, 8); l.ball(0, -0.19, 0.014, 0.031, 0.022, 0.044, toe, 8, 5, 0); }
      const lg = grp(sx * 0.068, -0.035, hind ? -0.17 : 0.17, mesh(l, mat, false)); this.b.add(lg); this.legs.push(lg); }
  }
  update(dt: number, p: Pose) {
    const k = Math.min(1, dt * 12), r = this.r, mv = Math.min(1, p.speed / 4); const run = p.speed > 3.8;
    this.ph += dt * (4 + p.speed * 2.6) * (p.speed > 0.2 || p.state === 'climb' ? 1 : 0);
    let y = 0.24, pitch = 0, head = 0, curl = 0, tailUp = 1.0, sq = 1, fl = 1, hl = 1, roll = 0, yw = 0; const L = this.legs; const s = Math.sin(this.ph), c = Math.cos(this.ph);
    let l = [0, 0, 0, 0];
    if (p.state === 'sleep') { y = 0.13; curl = 1; tailUp = -0.2; head = 0.75; l = [-1.4, -1.4, 1.4, 1.4]; }
    else if (p.sit) { y = 0.2; pitch = -0.62; head = 0.55; l = [0.6, 0.6, -0.86, -0.86]; tailUp = 0.3; fl = 1.3; hl = 0.82; }
    else if (p.state === 'climb') { pitch = -1.35; y = 0.3; const q = Math.sin(this.ph * 1.4); l = [1.2 + q * 0.5, 1.2 - q * 0.5, 1.4 - q * 0.5, 1.4 + q * 0.5]; tailUp = 0.2; head = 0.9; }
    else if (!p.ground) { if (p.vy > 0) { pitch = -0.45; l = [-1.1, -1.1, 0.9, 0.9]; } else { pitch = 0.35; l = [-0.9, -0.9, 0.5, 0.5]; } tailUp = 0.5; sq = 1.08; }
    else if (run) { l = [s * 0.95, s * 0.95 + 0.25, -c * 0.95, -c * 0.95 + 0.25]; y = 0.24 + Math.abs(s) * 0.035; pitch = s * 0.07; tailUp = 0.55; }
    else { l = [s * 0.7 * mv, -s * 0.7 * mv, -s * 0.5 * mv, s * 0.5 * mv]; y = 0.24 + Math.abs(c) * 0.012 * mv + Math.sin(p.time * 2) * 0.004; tailUp = 1.05; roll = c * 0.05 * mv; yw = s * 0.07 * mv; }
    if (p.act > 0) { l[1] = -1.5 + Math.sin(p.act * 20) * 0.5; pitch -= 0.15; }
    r.y = ease(r.y, y, k); r.pitch = ease(r.pitch, pitch, k); r.head = ease(r.head, head, k); r.curl = ease(r.curl, curl, k); r.tailUp = ease(r.tailUp, tailUp, k); r.sq = ease(r.sq, sq, k);
    this.b.position.y = r.y; this.b.rotation.set(r.pitch, ease(this.b.rotation.y, yw, k), ease(this.b.rotation.z, roll, k)); this.b.scale.set(1 / Math.sqrt(r.sq), 1 / Math.sqrt(r.sq), r.sq);
    for (let i = 0; i < 4; i++) { L[i].rotation.x = ease(L[i].rotation.x, l[i], k); L[i].scale.y = ease(L[i].scale.y, i < 2 ? fl : hl, k); }
    this.head.rotation.x = r.head * 0.6 - r.pitch * 0.7 + Math.sin(p.time * 1.3) * 0.03; this.head.rotation.y = r.curl * 0.9 + Math.sin(p.time * 0.6 + 1) * 0.15 * (1 - mv); this.head.position.y = 0.14 - r.curl * 0.1;
    const sway = Math.sin(p.time * (1.6 + mv * 3)) * (0.22 + mv * 0.1);
    for (let i = 0; i < this.tail.length; i++) { const t = this.tail[i]; t.rotation.x = i === 0 ? -1.3 + r.tailUp * 0.7 - r.pitch * 0.5 + r.curl * 0.4 : (0.2 * r.tailUp - 0.07) * (i > 4 ? -1.2 : 1) * (1 - r.curl) + Math.sin(p.time * 2 - i * 0.6) * 0.045; t.rotation.z = sway * (0.2 + i * 0.13) + r.curl * 0.55; }
    const tw = Math.sin(p.time * 0.9) > 0.985 ? 0.3 : 0; this.ears[0].rotation.x = ease(this.ears[0].rotation.x, tw, k); this.ears[1].rotation.x = ease(this.ears[1].rotation.x, Math.sin(p.time * 0.7 + 2) > 0.985 ? 0.3 : 0, k);
    this.blink -= dt; if (this.blink < 0) this.blink = 2.5 + Math.random() * 4; this.lid.visible = p.state === 'sleep' || this.blink < 0.12;
  }
}

class Bird implements Rig {
  root = new THREE.Group(); height = 0.3; private b = grp(0, 0, 0); private w: THREE.Group[] = []; private head: THREE.Group; private ph = Math.random() * 6;
  constructor(col: number, belly: number, s: number, private kind: string, M: ActorMats) {
    const g = new GB(); const swim = kind === 'duck' || kind === 'swan';
    g.ball(0, 0.1, 0, 0.07, 0.07, 0.12, col, 8, 6, 0.2); g.ball(0, 0.085, 0.03, 0.058, 0.05, 0.08, belly, 7, 5, 0); g.tri([-0.045, 0.11, -0.1], [0.045, 0.11, -0.1], [0, 0.13, -0.2], shade(col, 0.8)); g.tri([0.045, 0.11, -0.1], [-0.045, 0.11, -0.1], [0, 0.13, -0.2], shade(col, 0.8));
    if (!swim) for (const x of [-0.025, 0.025]) g.cyl(x, 0, 0, 0.006, 0.006, 0.05, 0xe8903c, 4, { noCap: true });
    const h = new GB(); const beak = kind === 'duck' || kind === 'gull' ? 0xf2a03c : kind === 'swan' ? 0xe8552f : 0x4a4a4a; const neck = kind === 'swan' ? 0.16 : 0;
    if (neck) h.cyl(0, -neck, -0.01, 0.022, 0.018, neck, col, 6, { noCap: true, ao: 0 });
    h.ball(0, 0, 0, 0.045, 0.043, 0.047, kind === 'duck' && col !== 0xf2d85a ? 0x2f6a4a : col, 8, 6, 0.1); h.cyl(0, -0.012, 0.045, 0.014, 0.004, 0.001, beak, 4); h.tri([-0.014, -0.004, 0.04], [0.014, -0.004, 0.04], [0, -0.008, 0.085], beak); h.tri([0.014, -0.012, 0.04], [-0.014, -0.012, 0.04], [0, -0.008, 0.085], shade(beak, 0.8));
    for (const x of [-1, 1]) h.ball(x * 0.034, 0.008, 0.028, 0.008, 0.008, 0.008, 0x111111, 4, 3, 0);
    this.head = grp(0, 0.16 + neck, 0.085, mesh(h, M.body, false));
    for (const x of [-1, 1]) { const wg = new GB(); const a = [0, 0, 0.07], b2 = [x * 0.2, 0, 0.0], c = [0, 0, -0.08]; wg.tri(a, b2, c, shade(col, 0.88)); wg.tri(b2, a, c, shade(col, 0.7)); const wo = grp(x * 0.05, 0.13, 0, mesh(wg, M.body, false)); this.w.push(wo); this.b.add(wo); }
    this.b.add(mesh(g, M.body), this.head); this.root.add(this.b); this.root.scale.setScalar(s); this.height = 0.3 * s;
  }
  update(dt: number, p: Pose) {
    this.ph += dt; const fly = !p.ground; const f = fly ? Math.sin(p.time * 22) * 0.9 : 1.35; this.w[0].rotation.z = fly ? f : 1.4; this.w[1].rotation.z = fly ? -f : -1.4;
    const peck = !fly && p.speed < 0.1 && Math.sin(this.ph * 1.7) > 0.6 && this.kind !== 'swan' && this.kind !== 'duck'; this.head.rotation.x = ease(this.head.rotation.x, peck ? 1.1 + Math.sin(this.ph * 14) * 0.3 : 0, Math.min(1, dt * 10));
    this.b.position.y = fly ? 0 : p.speed > 0.1 ? Math.abs(Math.sin(this.ph * 12)) * 0.03 : Math.sin(this.ph * 1.5) * 0.008; this.b.rotation.x = fly ? -0.2 : 0;
  }
}
class Dog implements Rig {
  root = new THREE.Group(); height = 0.6; private tail: THREE.Group; private head: THREE.Group; private legs: THREE.Group[] = []; private ph = 0;
  constructor(col: number, kind: string, M: ActorMats) {
    const g = new GB(); const sq = kind === 'squirrel';
    g.ball(0, 0.36, 0, 0.16, 0.16, 0.3, col, 9, 6, 0.25); g.ball(0, 0.33, 0.12, 0.12, 0.11, 0.14, 0xfff3e0, 7, 5, 0);
    const h = new GB(); h.ball(0, 0, 0, 0.14, 0.13, 0.14, col, 9, 7, 0.15); h.ball(0, -0.04, 0.12, 0.075, 0.06, 0.09, 0xfff3e0, 7, 5, 0); h.ball(0, -0.01, 0.2, 0.028, 0.022, 0.02, 0x2a2430, 5, 3, 0);
    for (const s of [-1, 1]) { h.ball(s * 0.06, 0.035, 0.115, 0.02, 0.024, 0.014, 0x2a2430, 5, 4, 0); if (sq) h.cyl(s * 0.07, 0.09, 0, 0.035, 0, 0.09, col, 4); else h.ball(s * 0.13, 0.02, -0.01, 0.04, 0.1, 0.07, shade(col, 0.7), 6, 4, 0.1); }
    this.head = grp(0, 0.5, 0.27, mesh(h, M.body, false));
    const t = new GB(); if (sq) { t.ball(0, 0.22, -0.06, 0.1, 0.24, 0.12, shade(col, 1.1), 7, 5, 0.2); } else t.cyl(0, 0, 0, 0.035, 0.015, 0.26, col, 5);
    this.tail = grp(0, 0.42, -0.28, mesh(t, M.body, false)); if (!sq) this.tail.rotation.x = -0.7;
    for (let i = 0; i < 4; i++) { const l = new GB(); l.cyl(0, -0.25, 0, 0.035, 0.045, 0.25, col, 6, { noCap: true }); l.ball(0, -0.25, 0.015, 0.045, 0.03, 0.06, 0xfff3e0, 5, 3, 0); const lg = grp(i % 2 ? 0.09 : -0.09, 0.27, i < 2 ? 0.2 : -0.2, mesh(l, M.body, false)); this.legs.push(lg); this.root.add(lg); }
    this.root.add(mesh(g, M.body), this.head, this.tail); if (sq) { this.root.scale.setScalar(0.5); this.height = 0.3; }
  }
  update(dt: number, p: Pose) { this.ph += dt * (3 + p.speed * 3); const s = Math.sin(this.ph) * Math.min(1, p.speed / 2) * 0.7; this.legs[0].rotation.x = s; this.legs[1].rotation.x = -s; this.legs[2].rotation.x = -s; this.legs[3].rotation.x = s; this.tail.rotation.z = Math.sin(p.time * (p.wave ? 14 : 5)) * (p.wave ? 0.7 : 0.25); this.head.rotation.z = Math.sin(p.time * 0.8) * 0.12; this.head.rotation.x = Math.sin(p.time * 1.1) * 0.06; }
}

export function miraRig(M: ActorMats): Rig { if (hasChar('mira')) return new SkinHuman('mira', { H: 1.425, head: 1.09, legs: 0.97 }, M); return new Human({ H: 1.425, hr: 0.182, skin: SKIN[0], hair: 0x5a3a2a, style: 'pig', top: 0xf2c84b, bottom: 0x3f8f9a, shoes: 0xd8493c, skirt: true, hood: true, pack: true }, M); }
export function mrakRig(M: ActorMats): Rig { if (hasCat()) return new SkinCat({ s: 1, glow: true }, M); return new Cat({ col: 0x17171d, eye: 0x7fe04a, s: 1, glow: true }, M); }

const TOPS = [0xe85d4a, 0x4aa3df, 0x6cc070, 0xf2b63c, 0x9b7fd1, 0xf28ab2, 0x5fb7a8, 0xd9d2c4, 0x7a8fb5], BOT = [0x3d4a66, 0x5a4a3c, 0x4a5a4a, 0x6a6a78, 0x2f3d50], HAIR = [0x3a2a22, 0x6a4a2e, 0xc79a4a, 0x8a3a2a, 0x22222a, 0xa8a8b0];
const heights: Record<string,number>={mama:1.68,papa:1.82,baker:1.76,sailor:1.79,gran:1.57,gramps:1.69,kid:1.28,woman:1.65,man:1.76,visitor:1.8,artist:1.64};
export function npcRig(kind: string, seed: number, M: ActorMats): Rig {
  const key=kind==='woman' && seed%2?'artist':kind==='man' && seed%2?'visitor':kind;
  if(heights[key] && hasChar(key)) return new SkinHuman(key,{H:heights[key],head:key==='kid'?1.12:1.045},M);
  if(!heights[key] && key!=='duck' && key!=='whitecat' && hasChar('visitor')) return new SkinHuman('visitor',{H:1.75},M);
  const pick = <T,>(a: T[], k: number) => a[(seed * 7 + k * 13) % a.length];
  switch (kind) {
    case 'mama': return new Human({ H: 1.68, hr: 0.15, skin: SKIN[0], hair: 0x6a3f2a, style: 'bun', top: 0x3f9a8f, bottom: 0x4a4a6a, shoes: 0x6a4a3c, skirt: true, neck: { shape: 'scarf', col: 0xd8493c } }, M);
    case 'papa': return new Human({ H: 1.82, hr: 0.155, skin: SKIN[1], hair: 0x3a2a22, style: 'short', top: 0x4f7a4a, bottom: 0x3d4a66, shoes: 0x4a3a2a, beard: 0x3a2a22, hat: { shape: 'cap', col: 0x2c3e66 }, wide: 1.12 }, M);
    case 'baker': return new Human({ H: 1.72, hr: 0.158, skin: SKIN[3], hair: 0x6a4a2e, style: 'short', top: 0xf4f1e8, bottom: 0x5a4a3c, shoes: 0x4a3a2a, apron: true, hat: { shape: 'chef', col: 0xffffff }, beard: 0x6a4a2e, wide: 1.25 }, M);
    case 'sailor': return new Human({ H: 1.76, hr: 0.153, skin: SKIN[2], hair: 0xa8a8b0, style: 'short', top: 0xf4f1e8, bottom: 0x2c3e66, shoes: 0x22222a, stripes: true, beard: 0xd8d8de, hat: { shape: 'sailor', col: 0xffffff }, wide: 1.1 }, M);
    case 'gran': return new Human({ H: 1.5, hr: 0.15, skin: SKIN[3], hair: 0xd0d0d8, style: 'bun', top: pick([0x9b7fd1, 0x8a5a6a, 0x5f8a8a], 1), bottom: 0x5a4a5a, shoes: 0x4a3a2a, skirt: true, glasses: true, neck: { shape: 'scarf', col: 0xf4e3c0 }, wide: 1.12 }, M);
    case 'gramps': return new Human({ H: 1.62, hr: 0.15, skin: SKIN[1], hair: 0xd0d0d8, style: 'bald', top: pick([0x7a6a4a, 0x5a6a7a], 1), bottom: 0x4a4a4a, shoes: 0x3a2a22, beard: 0xe0e0e6, glasses: true, hat: { shape: 'beret', col: 0x4a4a5a } }, M);
    case 'kid': return new Human({ H: 1.16, hr: 0.158, skin: pick(SKIN, 1), hair: pick(HAIR.slice(0, 5), 2), style: seed % 2 ? 'short' : 'bob', top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0xf4f1e8, skirt: seed % 2 === 0, hat: seed % 3 === 0 ? { shape: 'cap', col: pick(TOPS, 5) } : undefined }, M);
    case 'woman': return new Human({ H: 1.62 + (seed % 3) * 0.04, hr: 0.15, skin: pick(SKIN, 1), hair: pick(HAIR, 2), style: (['long', 'bob', 'bun'] as const)[seed % 3], top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0x5a3a3a, skirt: seed % 2 === 0, neck: seed % 4 === 0 ? { shape: 'scarf', col: pick(TOPS, 6) } : undefined }, M);
    case 'whitecat': if (hasCat()) return new SkinCat({ s: 1.05, coat: 'white' }, M); return new Cat({ col: 0xf4f1e8, belly: 0xffffff, eye: 0x6cc0e0, s: 1.05 }, M);
    case 'duck': return new Bird(0x9a7a5a, 0xe8dcc8, 1.7, 'duck', M);
    default: return new Human({ H: 1.74 + (seed % 3) * 0.04, hr: 0.15, skin: pick(SKIN, 1), hair: pick(HAIR, 2), style: seed % 4 === 0 ? 'bald' : 'short', top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0x3a2a22, beard: seed % 3 === 0 ? pick(HAIR, 2) : undefined, hat: seed % 5 === 0 ? { shape: 'cap', col: pick(TOPS, 6) } : undefined, glasses: seed % 4 === 1, wide: 1.08 }, M);
  }
}
export function animalRig(kind: string, seed: number, M: ActorMats): Rig {
  switch (kind) {
    case 'cat2': if (hasCat()) return new SkinCat({ s: 0.95, coat: 'ginger' }, M); return new Cat({ col: 0xd98a3a, belly: 0xfff0d8, eye: 0x6cc070, s: 0.95 }, M);
    case 'cat3': if (hasCat()) return new SkinCat({ s: 0.95, coat: 'grey' }, M); return new Cat({ col: 0x8a8a96, belly: 0xe8e8ee, eye: 0xf2c84b, s: 0.95 }, M);
    case 'kitten': if (hasCat()) return new SkinCat({ s: 0.55, coat: ['ginger', 'white', 'grey'][seed % 3] }, M); return new Cat({ col: [0xd98a3a, 0xf4f1e8, 0x8a8a96, 0x4a3a32, 0xe8c89a][seed % 5], belly: 0xffffff, eye: 0x6cc0e0, s: 0.55 }, M);
    case 'dog': return new Dog([0xc79a5b, 0x8a6a4a, 0xe8dcc8][seed % 3], 'dog', M);
    case 'squirrel': return new Dog(0xc8642a, 'squirrel', M);
    case 'duck': return new Bird(0x9a7a5a, 0xe8dcc8, 1.7, 'duck', M);
    case 'duckling': return new Bird(0xf2d85a, 0xfff0a0, 0.9, 'duck', M);
    case 'swan': return new Bird(0xffffff, 0xffffff, 3.2, 'swan', M);
    case 'gull': return new Bird(0xf4f4f4, 0xffffff, 1.5, 'gull', M);
    case 'pigeon': return new Bird(0x8a93a6, 0xa8b0c0, 1.15, 'pigeon', M);
    default: return new Bird([0x8a6a4a, 0x6a8ab0, 0xe8b03a, 0x9a5a3a, 0x7a8a5a][seed % 5], 0xe8dcc8, 0.8, 'sparrow', M);
  }
}
export { mix };
