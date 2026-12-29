// Герои, жители и животные: модели собираются кодом, движения считаются на лету.
import * as THREE from 'three';
import { GB, mix, shade } from './gb';

export interface Pose { state: string; speed: number; ground: boolean; vy: number; carry: boolean; act: number; sit?: boolean; time: number; climbV?: number; wave?: boolean }
export interface ActorMats { body: THREE.Material; cat: THREE.Material; glow: THREE.Material }
export interface Rig { root: THREE.Group; update(dt: number, p: Pose): void; height: number; setWear?(hat: Wear | null, neck: Wear | null, jacket: number | null): void }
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

export interface HumanLook { H: number; hr: number; skin: number; hair: number; style: 'pig' | 'bun' | 'short' | 'bald' | 'long' | 'bob'; top: number; bottom: number; shoes: number; skirt?: boolean; apron?: boolean; beard?: number; hat?: Wear; neck?: Wear; pack?: boolean; stripes?: boolean; hood?: boolean; glasses?: boolean; wide?: number }

class Human implements Rig {
  root = new THREE.Group(); height: number;
  private hip: THREE.Group; private head!: THREE.Group; private aL!: THREE.Group; private aR!: THREE.Group; private lL!: THREE.Group; private lR!: THREE.Group; private body!: THREE.Group;
  private ph = Math.random() * 6; private legL: number; private r = { aL: 0, aR: 0, lL: 0, lR: 0, aLz: 0, aRz: 0, lean: 0, hy: 0, head: 0 };
  constructor(private L: HumanLook, private M: ActorMats) { this.height = L.H; this.legL = L.H * 0.29; this.hip = grp(0, this.legL); this.root.add(this.hip); this.build(); }
  setWear(hat: Wear | null, neck: Wear | null, jacket: number | null) { this.L = { ...this.L, hat: hat ?? undefined, neck: neck ?? undefined, top: jacket ?? 0xf2c84b }; this.build(); }
  private build() {
    const L = this.L, H = L.H, w = L.wide ?? 1; for (const o of [this.hip, ...(this.lL ? [this.lL, this.lR] : [])]) { o.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry.dispose(); }); o.clear(); }
    if (this.lL) { this.root.remove(this.lL); this.root.remove(this.lR); }
    const legL = this.legL, tH = H * 0.3, rb = H * 0.115 * w, hr = L.hr, armL = H * 0.25, rl = H * 0.048;
    // туловище
    const g = new GB();
    g.cyl(0, -0.02, 0, rb * (L.skirt ? 1.25 : 0.98), rb * 0.86, tH, L.top, 10, { ao: 0.12, noCap: true }); g.ball(0, tH - 0.01, 0, rb * 0.88, rb * 0.42, rb * 0.82, L.top, 10, 5, 0);
    if (L.skirt) g.cyl(0, -legL * 0.42, 0, rb * 1.55, rb * 1.1, legL * 0.45, L.bottom, 10, { ao: 0.2, noCap: true }); else g.ball(0, 0, 0, rb * 0.97, rb * 0.5, rb * 0.92, L.bottom, 9, 5, 0.2);
    if (L.stripes) for (let i = 0; i < 4; i++) g.cyl(0, tH * (0.12 + i * 0.22), 0, rb * (0.99 - i * 0.03) + 0.004, rb * (0.97 - i * 0.03) + 0.004, tH * 0.08, 0x2c3e66, 10, { noCap: true, ao: 0 });
    if (L.apron) { g.box(-rb * 0.7, -legL * 0.35, rb * 0.72, rb * 0.7, tH * 0.8, rb * 1.0, 0xffffff, { ao: 0.05 }); }
    if (L.hood) { g.ball(0, tH + rb * 0.1, -rb * 0.75, rb * 0.8, rb * 0.62, rb * 0.55, shade(L.top, 0.9), 8, 5, 0.2); g.box(-0.012, 0.02, rb * 0.9, 0.012, tH * 0.92, rb * 0.93, shade(L.top, 0.7), { ao: 0 }); for (const s of [-1, 1]) g.box(s * rb * 0.55 - 0.04, tH * 0.18, rb * 0.82, s * rb * 0.55 + 0.04, tH * 0.22, rb * 0.9, shade(L.top, 0.75), { ao: 0 }); }
    if (L.pack) { g.box(-rb * 0.75, tH * 0.2, -rb * 1.7, rb * 0.75, tH * 0.98, -rb * 0.7, 0xd8493c, { ao: 0.15, top: 0xe2604f }); g.box(-rb * 0.5, tH * 0.3, -rb * 1.95, rb * 0.5, tH * 0.62, -rb * 1.7, 0xb53a30, { ao: 0.1 }); g.beam([rb * 0.95, tH * 0.05, -rb * 1.2], [rb * 0.95, tH * 1.35, -rb * 1.5], 0.028, 0x4aa3df); g.ball(rb * 0.95, tH * 1.38, -rb * 1.52, 0.04, 0.04, 0.04, 0x7a5a3c, 5, 3, 0); for (const s of [-1, 1]) g.box(s * rb * 0.62 - 0.025, tH * 0.25, -rb * 0.7, s * rb * 0.62 + 0.025, tH * 1.0, rb * 0.8, 0xb53a30, { ao: 0 }); }
    g.cyl(0, tH + rb * 0.25, 0, rb * 0.36, rb * 0.34, H * 0.035, L.skin, 7, { noCap: true });
    if (L.neck) { g.at(0, tH + rb * 0.3, 0); drawNeck(g, L.neck.shape, L.neck.col, rb * 0.5); g.at(); }
    this.body = grp(0, 0, 0, mesh(g, this.M.body)); this.hip.add(this.body);
    // голова
    const h = new GB(); h.ball(0, 0, 0, hr, hr * 0.96, hr * 0.95, L.skin, 12, 8, 0.1);
    for (const s of [-1, 1]) { h.ball(s * hr * 0.36, hr * 0.02, hr * 0.88, hr * 0.105, hr * 0.14, hr * 0.06, 0x2a2430, 6, 4, 0); h.ball(s * hr * 0.33, hr * 0.07, hr * 0.93, hr * 0.035, hr * 0.045, hr * 0.03, 0xffffff, 4, 3, 0); h.ball(s * hr * 0.56, -hr * 0.24, hr * 0.74, hr * 0.15, hr * 0.085, hr * 0.06, 0xf5a39a, 6, 3, 0); h.ball(s * hr * 0.97, -hr * 0.02, 0, hr * 0.1, hr * 0.17, hr * 0.13, L.skin, 5, 4, 0); }
    h.ball(0, -hr * 0.36, hr * 0.9, hr * 0.12, hr * 0.04, hr * 0.04, 0xb5534f, 5, 3, 0);
    const hc = L.hair, hd = shade(hc, 0.85);
    if (L.style !== 'bald') { h.ball(0, hr * 0.2, -hr * 0.12, hr * 1.06, hr * 0.92, hr * 1.02, hc, 12, 7, 0.15); h.ball(-hr * 0.3, hr * 0.56, hr * 0.5, hr * 0.62, hr * 0.34, hr * 0.5, hc, 8, 5, 0.1); h.ball(hr * 0.42, hr * 0.52, hr * 0.48, hr * 0.5, hr * 0.32, hr * 0.5, hd, 8, 5, 0.1); }
    else h.ball(0, hr * 0.1, -hr * 0.35, hr * 1.0, hr * 0.55, hr * 0.75, hc, 9, 5, 0.1);
    if (L.style === 'pig') for (const s of [-1, 1]) { h.ball(s * hr * 1.12, -hr * 0.28, -hr * 0.15, hr * 0.3, hr * 0.42, hr * 0.3, hc, 7, 5, 0.2); h.ball(s * hr * 1.0, hr * 0.02, -hr * 0.12, hr * 0.14, hr * 0.11, hr * 0.14, 0xf28ab2, 5, 4, 0); h.ball(s * hr * 1.18, -hr * 0.7, -hr * 0.18, hr * 0.2, hr * 0.26, hr * 0.2, hd, 6, 4, 0.2); }
    if (L.style === 'bun') h.ball(0, hr * 0.98, -hr * 0.35, hr * 0.42, hr * 0.38, hr * 0.42, hd, 8, 5, 0.15);
    if (L.style === 'long') { h.ball(0, -hr * 0.55, -hr * 0.45, hr * 0.92, hr * 0.95, hr * 0.6, hc, 9, 6, 0.2); }
    if (L.style === 'bob') { for (const s of [-1, 1]) h.ball(s * hr * 0.82, -hr * 0.35, -hr * 0.1, hr * 0.34, hr * 0.62, hr * 0.62, hc, 7, 5, 0.2); h.ball(0, -hr * 0.3, -hr * 0.6, hr * 0.85, hr * 0.62, hr * 0.5, hd, 8, 5, 0.2); }
    if (L.beard) { h.ball(0, -hr * 0.52, hr * 0.5, hr * 0.7, hr * 0.5, hr * 0.5, L.beard, 8, 5, 0.15); h.ball(0, -hr * 0.2, hr * 0.92, hr * 0.3, hr * 0.07, hr * 0.06, L.beard, 6, 3, 0); }
    if (L.glasses) for (const s of [-1, 1]) { h.cyl(s * hr * 0.36, -hr * 0.1, hr * 0.92, hr * 0.2, hr * 0.2, 0.01, 0x39424e, 8, { noCap: true }); h.box(s * hr * 0.36 - hr * 0.2, hr * 0.04, hr * 0.93, s * hr * 0.36 + hr * 0.2, hr * 0.08, hr * 0.96, 0x39424e, { ao: 0 }); }
    if (L.hat) drawHat(h, L.hat.shape, L.hat.col, hr);
    this.head = grp(0, tH + rb * 0.25 + H * 0.03 + hr * 0.86, 0, mesh(h, this.M.body)); this.hip.add(this.head);
    // руки и ноги
    const arm = (s: number) => { const a = new GB(); a.cyl(0, -armL, 0, rl * 0.78, rl * 0.98, armL, L.top, 7, { ao: 0.1, noCap: true }); a.ball(0, 0, 0, rl * 1.02, rl * 1.02, rl * 1.02, L.top, 6, 4, 0); a.ball(0, -armL - rl * 0.4, 0, rl * 0.95, rl * 0.95, rl * 0.95, L.skin, 6, 4, 0.1); return grp(s * (rb * 0.88 + rl * 0.6), tH - rb * 0.12, 0, mesh(a, this.M.body)); };
    this.aL = arm(-1); this.aR = arm(1); this.hip.add(this.aL, this.aR);
    const leg = (s: number) => { const a = new GB(); a.cyl(0, -legL + rl * 0.5, 0, rl * 0.95, rl * 1.15, legL - rl * 0.5, L.skirt ? L.skin : L.bottom, 7, { ao: 0.15, noCap: true }); if (L.skirt) a.cyl(0, -legL + rl * 0.5, 0, rl * 1.0, rl * 1.0, legL * 0.38, 0xffffff, 7, { noCap: true, ao: 0 }); a.ball(0, -legL + rl * 0.7, rl * 0.55, rl * 1.25, rl * 0.8, rl * 1.9, L.shoes, 7, 4, 0.2); return grp(s * rb * 0.48, this.legL, 0, mesh(a, this.M.body)); };
    this.lL = leg(-1); this.lR = leg(1); this.root.add(this.lL, this.lR);
  }
  update(dt: number, p: Pose) {
    const k = Math.min(1, dt * 14), r = this.r, mv = Math.min(1, p.speed / 3.2);
    this.ph += dt * (3.2 + p.speed * 2.1) * (p.speed > 0.2 || p.state === 'climb' ? 1 : 0);
    const s = Math.sin(this.ph), breath = Math.sin(p.time * 2.1 + this.ph * 0.01);
    let aL = 0, aR = 0, lL = 0, lR = 0, az = 0.08, lean = 0, hy = 0, head = 0;
    if (p.sit || p.state === 'sit') { lL = lR = -1.45; aL = aR = -0.5; hy = -this.legL * 0.86; }
    else if (p.state === 'climb') { const c = Math.sin(this.ph * 1.3); aL = -2.4 + c * 0.5; aR = -2.4 - c * 0.5; lL = -0.5 - c * 0.5; lR = -0.5 + c * 0.5; lean = -0.1; }
    else if (p.state === 'mantle') { aL = aR = -2.9; lL = -0.9; lR = 0.2; lean = 0.25; }
    else if (p.state === 'hold') { const c = Math.sin(p.time * 5); aL = -1.3 + c * 0.35; aR = -1.3 - c * 0.35; lean = 0.18; lL = 0.25; lR = -0.25; }
    else if (!p.ground) { if (p.vy > 0) { aL = aR = -2.6; lL = -0.7; lR = 0.35; az = 0.35; } else { aL = aR = -1.9; az = 0.7; lL = -0.25; lR = 0.3; } lean = 0.1; }
    else { aL = s * 0.85 * mv; aR = -s * 0.85 * mv; lL = -s * 0.8 * mv; lR = s * 0.8 * mv; lean = 0.14 * mv; hy = Math.abs(Math.cos(this.ph)) * 0.035 * mv + breath * 0.006; head = breath * 0.03 * (1 - mv); }
    if (p.carry) { aL = aR = -1.35; az = -0.15; }
    if (p.act > 0) { aR = -1.7 + Math.sin(p.act * 14) * 0.4; }
    if (p.wave) { aR = -2.7 + Math.sin(p.time * 9) * 0.35; az = 0.3; }
    r.aL = ease(r.aL, aL, k); r.aR = ease(r.aR, aR, k); r.lL = ease(r.lL, lL, k); r.lR = ease(r.lR, lR, k); r.aLz = ease(r.aLz, az, k); r.lean = ease(r.lean, lean, k); r.hy = ease(r.hy, hy, k); r.head = ease(r.head, head, k);
    this.aL.rotation.set(r.aL, 0, -r.aLz); this.aR.rotation.set(r.aR, 0, r.aLz); this.lL.rotation.x = r.lL; this.lR.rotation.x = r.lR;
    this.hip.position.y = this.legL + r.hy; this.lL.position.y = this.lR.position.y = this.legL + r.hy; this.hip.rotation.x = r.lean; this.head.rotation.x = r.head - r.lean * 0.6;
    this.head.rotation.y = Math.sin(p.time * 0.5 + this.ph * 0.02) * 0.12 * (1 - mv);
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
    // туловище: гладкая вытянутая капсула, грудь и круп
    const g = new GB(); g.cap([0, 0.0, -0.17], [0, 0.012, 0.15], 0.108, 0.1, c, 12); g.ball(0, 0.02, 0.15, 0.1, 0.112, 0.1, c, 10, 7, 0.1); g.ball(0, -0.005, -0.16, 0.112, 0.115, 0.11, c, 10, 7, 0.15);
    g.cap([0, 0.03, 0.17], [0, 0.1, 0.23], 0.085, 0.08, c, 10);
    if (L.belly) g.ball(0, -0.05, 0.16, 0.09, 0.08, 0.1, L.belly, 7, 5, 0);
    if (L.neck) { g.at(0, 0.05, 0.2); drawNeck(g, L.neck.shape, L.neck.col, 0.098); g.at(); }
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
    // лапы: тонкие, задние с бедром
    for (let i = 0; i < 4; i++) { const l = new GB(); const hind = i >= 2; l.cyl(0, -0.2, 0, 0.026, hind ? 0.036 : 0.033, 0.2, c, 7, { noCap: true, ao: 0.05 }); if (hind) l.ball(0, -0.03, -0.01, 0.045, 0.075, 0.07, c, 8, 5, 0); l.ball(0, -0.204, 0.014, 0.034, 0.026, 0.047, L.glow ? c : L.belly ?? c, 7, 4, 0); const lg = grp(i % 2 ? 0.068 : -0.068, -0.035, hind ? -0.17 : 0.17, mesh(l, mat, false)); this.b.add(lg); this.legs.push(lg); }
  }
  update(dt: number, p: Pose) {
    const k = Math.min(1, dt * 12), r = this.r, mv = Math.min(1, p.speed / 4); const run = p.speed > 3.8;
    this.ph += dt * (4 + p.speed * 2.6) * (p.speed > 0.2 || p.state === 'climb' ? 1 : 0);
    let y = 0.24, pitch = 0, head = 0, curl = 0, tailUp = 1.0, sq = 1; const L = this.legs; const s = Math.sin(this.ph), c = Math.cos(this.ph);
    let l = [0, 0, 0, 0];
    if (p.state === 'sleep') { y = 0.13; curl = 1; tailUp = -0.2; head = 0.75; l = [-1.4, -1.4, 1.4, 1.4]; }
    else if (p.sit) { y = 0.2; pitch = -0.55; head = 0.5; l = [0.5, 0.5, 1.5, 1.5]; tailUp = 0.3; }
    else if (p.state === 'climb') { pitch = -1.35; y = 0.3; const q = Math.sin(this.ph * 1.4); l = [1.2 + q * 0.5, 1.2 - q * 0.5, 1.4 - q * 0.5, 1.4 + q * 0.5]; tailUp = 0.2; head = 0.9; }
    else if (!p.ground) { if (p.vy > 0) { pitch = -0.45; l = [-1.1, -1.1, 0.9, 0.9]; } else { pitch = 0.35; l = [-0.9, -0.9, 0.5, 0.5]; } tailUp = 0.5; sq = 1.08; }
    else if (run) { l = [s * 0.95, s * 0.95 + 0.25, -c * 0.95, -c * 0.95 + 0.25]; y = 0.24 + Math.abs(s) * 0.035; pitch = s * 0.07; tailUp = 0.55; }
    else { l = [s * 0.7 * mv, -s * 0.7 * mv, -s * 0.7 * mv, s * 0.7 * mv]; y = 0.24 + Math.abs(c) * 0.012 * mv + Math.sin(p.time * 2) * 0.004; tailUp = 1.05; }
    if (p.act > 0) { l[1] = -1.5 + Math.sin(p.act * 20) * 0.5; pitch -= 0.15; }
    r.y = ease(r.y, y, k); r.pitch = ease(r.pitch, pitch, k); r.head = ease(r.head, head, k); r.curl = ease(r.curl, curl, k); r.tailUp = ease(r.tailUp, tailUp, k); r.sq = ease(r.sq, sq, k);
    this.b.position.y = r.y; this.b.rotation.x = r.pitch; this.b.scale.set(1 / Math.sqrt(r.sq), 1 / Math.sqrt(r.sq), r.sq);
    for (let i = 0; i < 4; i++) L[i].rotation.x = ease(L[i].rotation.x, l[i], k);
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

export function miraRig(M: ActorMats): Rig { return new Human({ H: 1.3, hr: 0.235, skin: SKIN[0], hair: 0x5a3a2a, style: 'pig', top: 0xf2c84b, bottom: 0x3f8f9a, shoes: 0xd8493c, skirt: true, hood: true, pack: true }, M); }
export function mrakRig(M: ActorMats): Rig { return new Cat({ col: 0x17171d, eye: 0x7fe04a, s: 1, glow: true }, M); }

const TOPS = [0xe85d4a, 0x4aa3df, 0x6cc070, 0xf2b63c, 0x9b7fd1, 0xf28ab2, 0x5fb7a8, 0xd9d2c4, 0x7a8fb5], BOT = [0x3d4a66, 0x5a4a3c, 0x4a5a4a, 0x6a6a78, 0x2f3d50], HAIR = [0x3a2a22, 0x6a4a2e, 0xc79a4a, 0x8a3a2a, 0x22222a, 0xa8a8b0];
export function npcRig(kind: string, seed: number, M: ActorMats): Rig {
  const pick = <T,>(a: T[], k: number) => a[(seed * 7 + k * 13) % a.length];
  switch (kind) {
    case 'mama': return new Human({ H: 1.68, hr: 0.2, skin: SKIN[0], hair: 0x6a3f2a, style: 'bun', top: 0x3f9a8f, bottom: 0x4a4a6a, shoes: 0x6a4a3c, skirt: true, neck: { shape: 'scarf', col: 0xd8493c } }, M);
    case 'papa': return new Human({ H: 1.82, hr: 0.2, skin: SKIN[1], hair: 0x3a2a22, style: 'short', top: 0x4f7a4a, bottom: 0x3d4a66, shoes: 0x4a3a2a, beard: 0x3a2a22, hat: { shape: 'cap', col: 0x2c3e66 }, wide: 1.12 }, M);
    case 'baker': return new Human({ H: 1.72, hr: 0.21, skin: SKIN[3], hair: 0x6a4a2e, style: 'short', top: 0xf4f1e8, bottom: 0x5a4a3c, shoes: 0x4a3a2a, apron: true, hat: { shape: 'chef', col: 0xffffff }, beard: 0x6a4a2e, wide: 1.25 }, M);
    case 'sailor': return new Human({ H: 1.76, hr: 0.2, skin: SKIN[2], hair: 0xa8a8b0, style: 'short', top: 0xf4f1e8, bottom: 0x2c3e66, shoes: 0x22222a, stripes: true, beard: 0xd8d8de, hat: { shape: 'sailor', col: 0xffffff }, wide: 1.1 }, M);
    case 'gran': return new Human({ H: 1.48, hr: 0.2, skin: SKIN[3], hair: 0xd0d0d8, style: 'bun', top: pick([0x9b7fd1, 0x8a5a6a, 0x5f8a8a], 1), bottom: 0x5a4a5a, shoes: 0x4a3a2a, skirt: true, glasses: true, neck: { shape: 'scarf', col: 0xf4e3c0 }, wide: 1.12 }, M);
    case 'gramps': return new Human({ H: 1.6, hr: 0.2, skin: SKIN[1], hair: 0xd0d0d8, style: 'bald', top: pick([0x7a6a4a, 0x5a6a7a], 1), bottom: 0x4a4a4a, shoes: 0x3a2a22, beard: 0xe0e0e6, glasses: true, hat: { shape: 'beret', col: 0x4a4a5a } }, M);
    case 'kid': return new Human({ H: 1.14, hr: 0.215, skin: pick(SKIN, 1), hair: pick(HAIR.slice(0, 5), 2), style: seed % 2 ? 'short' : 'bob', top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0xf4f1e8, skirt: seed % 2 === 0, hat: seed % 3 === 0 ? { shape: 'cap', col: pick(TOPS, 5) } : undefined }, M);
    case 'woman': return new Human({ H: 1.62 + (seed % 3) * 0.04, hr: 0.2, skin: pick(SKIN, 1), hair: pick(HAIR, 2), style: (['long', 'bob', 'bun'] as const)[seed % 3], top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0x5a3a3a, skirt: seed % 2 === 0, neck: seed % 4 === 0 ? { shape: 'scarf', col: pick(TOPS, 6) } : undefined }, M);
    case 'whitecat': return new Cat({ col: 0xf4f1e8, belly: 0xffffff, eye: 0x6cc0e0, s: 1.05 }, M);
    case 'duck': return new Bird(0x9a7a5a, 0xe8dcc8, 1.7, 'duck', M);
    default: return new Human({ H: 1.74 + (seed % 3) * 0.04, hr: 0.2, skin: pick(SKIN, 1), hair: pick(HAIR, 2), style: seed % 4 === 0 ? 'bald' : 'short', top: pick(TOPS, 3), bottom: pick(BOT, 4), shoes: 0x3a2a22, beard: seed % 3 === 0 ? pick(HAIR, 2) : undefined, hat: seed % 5 === 0 ? { shape: 'cap', col: pick(TOPS, 6) } : undefined, glasses: seed % 4 === 1, wide: 1.08 }, M);
  }
}
export function animalRig(kind: string, seed: number, M: ActorMats): Rig {
  switch (kind) {
    case 'cat2': return new Cat({ col: 0xd98a3a, belly: 0xfff0d8, eye: 0x6cc070, s: 0.95 }, M);
    case 'cat3': return new Cat({ col: 0x8a8a96, belly: 0xe8e8ee, eye: 0xf2c84b, s: 0.95 }, M);
    case 'kitten': return new Cat({ col: [0xd98a3a, 0xf4f1e8, 0x8a8a96, 0x4a3a32, 0xe8c89a][seed % 5], belly: 0xffffff, eye: 0x6cc0e0, s: 0.55 }, M);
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
