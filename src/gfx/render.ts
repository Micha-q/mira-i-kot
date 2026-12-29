// Картинка игры: свет, небо, вода, время суток, камера, качество.
import * as THREE from 'three';
import type { V3 } from '../world/defs';
import { evalExpr } from '../world/layout';
import type { Sim } from '../sim/sim';
import { buildDistrict, type CondMesh, type HollowView } from './city';
import { EntViews, type EMats } from './ents';
import { Particles, glowTexture } from './fx';
import { GB } from './gb';

interface TodDef { top: number; hor: number; sun: number; si: number; dir: V3; hs: number; hg: number; hi: number; fog: number; fn: number; ff: number; win: number; lamp: number; stars: number; cloud: number; water: number }
const TOD: Record<string, TodDef> = {
  morning: { top: 0x74b4ea, hor: 0xffe6c8, sun: 0xfff0d6, si: 2.3, dir: [0.55, 0.5, 0.4], hs: 0xd6eaff, hg: 0xb8a888, hi: 1.25, fog: 0xf6e8d6, fn: 70, ff: 300, win: 0.15, lamp: 0, stars: 0, cloud: 0xffffff, water: 0x58b0d0 },
  day: { top: 0x3f9bea, hor: 0xcdeaff, sun: 0xffffff, si: 2.7, dir: [0.35, 0.8, 0.3], hs: 0xdff0ff, hg: 0xb8b090, hi: 1.3, fog: 0xd6ecfa, fn: 90, ff: 340, win: 0, lamp: 0, stars: 0, cloud: 0xffffff, water: 0x4aa8d4 },
  afternoon: { top: 0x5a9fe0, hor: 0xffe8c0, sun: 0xffe2b0, si: 2.5, dir: [-0.55, 0.55, 0.35], hs: 0xe6ecff, hg: 0xc0a880, hi: 1.2, fog: 0xf4e4c6, fn: 80, ff: 320, win: 0.1, lamp: 0, stars: 0, cloud: 0xfff4e0, water: 0x52a8c8 },
  fog: { top: 0xaab8c2, hor: 0xc8d0d4, sun: 0xdfe6ea, si: 0.7, dir: [0.2, 0.9, 0.2], hs: 0xdde4ea, hg: 0x9aa0a4, hi: 1.7, fog: 0xc6ced2, fn: 9, ff: 72, win: 0.7, lamp: 0.8, stars: 0, cloud: 0xc8d0d4, water: 0x7a9aa4 },
  sunset: { top: 0x5a5fae, hor: 0xff9e5e, sun: 0xff9a50, si: 2.2, dir: [-0.8, 0.28, 0.3], hs: 0xc0a8e0, hg: 0x8a6a5a, hi: 1.0, fog: 0xf0a878, fn: 60, ff: 280, win: 0.9, lamp: 0.6, stars: 0.15, cloud: 0xffc0a0, water: 0x7a7ab0 },
  evening: { top: 0x10163a, hor: 0x3a4080, sun: 0x8fa8ff, si: 1.25, dir: [0.4, 0.7, -0.4], hs: 0x7888d8, hg: 0x3a3a60, hi: 1.55, fog: 0x283060, fn: 45, ff: 240, win: 1.5, lamp: 1, stars: 1, cloud: 0x4a5088, water: 0x2a3a78 },
  festival: { top: 0x161a48, hor: 0x6a4a98, sun: 0xa8b0ff, si: 1.3, dir: [0.4, 0.7, -0.4], hs: 0x9088e0, hg: 0x5a4a68, hi: 1.65, fog: 0x3a3070, fn: 50, ff: 260, win: 1.8, lamp: 1.2, stars: 1, cloud: 0x5a5098, water: 0x3a3a88 },
};
const LEVELS = [{ pr: 2, sh: 2048 }, { pr: 1.5, sh: 2048 }, { pr: 1.5, sh: 1024 }, { pr: 1.25, sh: 1024 }, { pr: 1, sh: 0 }];
export type Quality = 'auto' | 'high' | 'low';
export interface Cine { at: V3; yaw: number; dist: number; pitch: number }

const fogToBlack = <T extends THREE.Material>(m: T): T => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);\n#endif'); }; return m; };

export class Gfx {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(52, 1.6, 0.15, 1400);
  M: EMats & { glass: THREE.MeshLambertMaterial; opaque: THREE.MeshLambertMaterial; lit: THREE.MeshLambertMaterial };
  ents: EntViews; fx: Particles; yaw = 0.6; pitch = 0.26; cine: Cine | null = null; lightsOn = false; inside = false;
  private sun = new THREE.DirectionalLight(0xffffff, 2.5); private hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2); private sky: THREE.Mesh; private skyU: any; private water: THREE.Mesh; private waterU = { uT: { value: 0 } };
  private cond: CondMesh[] = []; private hollow: HollowView[] = []; private lampPts: THREE.Points[] = []; private pools: THREE.Mesh[] = []; private garland: THREE.Points[] = []; private clouds: THREE.Group;
  private cur: Record<string, any> = {}; private tgt: TodDef = TOD.morning; private todName = 'morning'; private condT = 0; private fwT = 0;
  private ct = new THREE.Vector3(); private dist = 6; private swapT = 0; private level = 0; private mode: Quality = 'auto'; private ft = 16; private slowT = 0; private fastT = 0; private lastChange = 0; private w = 1; private h = 1; private rimU = { value: new THREE.Color(0x6a78c8) };
  private v = new THREE.Vector3(); time = 0; lessMotion = false; drawCalls = 0;

  constructor(public canvas: HTMLCanvasElement, private sim: Sim) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false }));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true; r.outputColorSpace = THREE.SRGBColorSpace; r.info.autoReset = true;
    const glowTex = glowTexture();
    const opaque = new THREE.MeshLambertMaterial({ vertexColors: true }); const lit = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc468, emissiveIntensity: 0 });
    const glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false });
    const cat = new THREE.MeshLambertMaterial({ vertexColors: true }); const ru = this.rimU;
    cat.onBeforeCompile = (s) => { s.uniforms.rimCol = ru; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimCol;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimK = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n totalEmissiveRadiance += rimCol * rimK * 0.85;'); };
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); const ghost = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false });
    this.M = { opaque, lit, glass, body: opaque, cat, glow, glowTex, ghost };
    const sc = this.scene; sc.fog = new THREE.Fog(0xffffff, 60, 300); sc.add(this.hemi, this.sun, this.sun.target);
    const sh = this.sun.shadow; this.sun.castShadow = true; sh.camera.near = 1; sh.camera.far = 220; sh.camera.left = sh.camera.bottom = -34; sh.camera.right = sh.camera.top = 34; sh.bias = -0.0006; sh.normalBias = 0.05; sh.mapSize.set(2048, 2048);
    // небо
    this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, stars: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float stars; varying vec3 vd;\nfloat hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nvoid main(){ vec3 d = normalize(vd); float t = pow(clamp(d.y * 1.15 + 0.08, 0.0, 1.0), 0.55); vec3 c = mix(hor, top, t); float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 600.0) * 1.5 + pow(s, 24.0) * 0.22);\n vec3 g = floor(d * 170.0); float st = step(0.9965, hash(g)) * stars * smoothstep(0.02, 0.3, d.y); c += vec3(st) * (0.6 + 0.4 * hash(g + 1.0)); gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n}' }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; sc.add(this.sky);
    // море вокруг города и вода каналов
    const wm = new THREE.MeshLambertMaterial({ color: 0x4aa8d4, transparent: true, opacity: 0.86 }); const wu = this.waterU;
    wm.onBeforeCompile = (s) => { s.uniforms.uT = wu.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\n float w1 = sin(vW.x * 0.9 + uT * 1.3) * sin(vW.z * 1.1 - uT * 1.1); float w2 = sin(vW.x * 2.3 - uT * 0.7 + vW.z * 1.7); float gl = smoothstep(0.72, 1.0, w1 * 0.6 + w2 * 0.4);\n diffuseColor.rgb = diffuseColor.rgb * (0.92 + 0.1 * sin(vW.x * 0.33 + uT * 0.6) * sin(vW.z * 0.29 + uT * 0.5)) + vec3(gl * 0.3);'); };
    const wg = new THREE.PlaneGeometry(2600, 2600, 1, 1); wg.rotateX(-Math.PI / 2); this.water = new THREE.Mesh(wg, wm); this.water.position.set(300, -0.45, 200); this.water.receiveShadow = true; sc.add(this.water);
    // город
    for (const d of sim.ds) {
      const dv = buildDistrict(d, this.M, (x, z) => sim.w.cellAt(x, z)); sc.add(dv.group); this.cond.push(...dv.cond); this.hollow.push(...dv.hollow);
      if (dv.lamps.length) {
        const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(dv.lamps.flat(), 3));
        const pts = new THREE.Points(pg, fogToBlack(new THREE.PointsMaterial({ map: glowTex, size: 5.5, sizeAttenuation: true, color: 0xffcf80, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); pts.renderOrder = 7; pts.visible = false; sc.add(pts); this.lampPts.push(pts);
        const pool = new GB(); for (const l of dv.lamps) { const y = l[1] - 3.85 + 0.04; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2; pool.tri([l[0], y, l[2]], [l[0] + Math.sin(a) * 5.5, y, l[2] + Math.cos(a) * 5.5], [l[0] + Math.sin(b) * 5.5, y, l[2] + Math.cos(b) * 5.5], 0); } }
        const geo = pool.geo(); const col = geo.attributes.color as THREE.BufferAttribute; for (let i = 0; i < col.count; i += 3) col.setXYZ(i, 0.5, 0.36, 0.16);
        const pm = new THREE.Mesh(geo, fogToBlack(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); pm.visible = false; pm.renderOrder = 3; sc.add(pm); this.pools.push(pm);
        // праздничные гирлянды между соседними фонарями
        const gp: number[] = [], gc: number[] = []; const cols = [[1, 0.35, 0.3], [1, 0.8, 0.3], [0.3, 0.7, 1], [0.45, 0.9, 0.45], [1, 0.55, 0.75]];
        for (let i = 0; i < dv.lamps.length; i++) for (let j = i + 1; j < dv.lamps.length; j++) { const A = dv.lamps[i], B = dv.lamps[j]; const L = Math.hypot(A[0] - B[0], A[2] - B[2]); if (L > 24 || L < 4) continue; const n = Math.round(L / 0.9); for (let k = 1; k < n; k++) { const t = k / n; gp.push(A[0] + (B[0] - A[0]) * t, A[1] - 0.2 - Math.sin(t * Math.PI) * 1.1, A[2] + (B[2] - A[2]) * t); gc.push(...cols[k % 5]); } }
        if (gp.length) { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); const g = new THREE.Points(gg, fogToBlack(new THREE.PointsMaterial({ map: glowTex, size: 0.9, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); g.visible = false; g.renderOrder = 7; sc.add(g); this.garland.push(g); }
      }
    }
    // дальние холмы и облака
    const hg = new GB(); const rr = (i: number) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + rr(i) * 0.15, R = 560 + rr(i + 50) * 160; hg.ball(300 + Math.cos(a) * R, -6, 200 + Math.sin(a) * R * 0.85, 90 + rr(i + 9) * 90, 34 + rr(i + 3) * 46, 90 + rr(i + 5) * 70, [0x7fae6e, 0x8ab87a, 0x6f9e72, 0x9abf80][i % 4], 10, 6, 0.3); }
    const hills = new THREE.Mesh(hg.geo(), opaque); sc.add(hills);
    const cg = new GB(); for (let i = 0; i < 16; i++) { const a = rr(i + 70) * Math.PI * 2, R = 250 + rr(i + 80) * 600, x = Math.cos(a) * R, z = Math.sin(a) * R, y = 120 + rr(i + 90) * 90, s = 22 + rr(i + 95) * 26; for (let k = 0; k < 4; k++) cg.ball(x + (k - 1.5) * s * 0.75, y + (k % 2) * s * 0.18, z + rr(i * 7 + k) * s * 0.5, s * (0.7 + rr(i + k) * 0.5), s * 0.34, s * 0.6, 0xffffff, 8, 5, 0.12); }
    this.clouds = new THREE.Group(); this.clouds.add(new THREE.Mesh(cg.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.92, depthWrite: false }))); this.clouds.position.set(300, 0, 200); this.clouds.renderOrder = -5; sc.add(this.clouds);
    this.fx = new Particles(glowTex); sc.add(this.fx.points);
    this.ents = new EntViews(sim, this.M, this.fx); sc.add(this.ents.group);
    this.setTod(sim.tod, true); this.snapCamera();
  }
  setTod(name: string, instant = false) {
    this.todName = name; this.tgt = TOD[name] ?? TOD.day; const t = this.tgt;
    if (instant || !this.cur.top) { const C = (h: number) => new THREE.Color(h); this.cur = { top: C(t.top), hor: C(t.hor), sun: C(t.sun), hs: C(t.hs), hg: C(t.hg), fog: C(t.fog), cloud: C(t.cloud), water: C(t.water), si: t.si, hi: t.hi, fn: t.fn, ff: t.ff, win: t.win, lamp: t.lamp, stars: t.stars, dir: new THREE.Vector3(...t.dir).normalize() }; }
  }
  private applyTod(dt: number) {
    const c = this.cur, t = this.tgt, k = Math.min(1, dt * 0.55), tc = this.v; const C = new THREE.Color();
    for (const n of ['top', 'hor', 'sun', 'hs', 'hg', 'fog', 'cloud', 'water'] as const) (c[n] as THREE.Color).lerp(C.setHex(t[n]), k);
    for (const n of ['si', 'hi', 'fn', 'ff', 'win', 'lamp', 'stars'] as const) c[n] += (t[n] - c[n]) * k;
    (c.dir as THREE.Vector3).lerp(tc.set(...t.dir).normalize(), k).normalize();
    this.skyU.top.value.copy(c.top); this.skyU.hor.value.copy(c.hor); this.skyU.sunCol.value.copy(c.sun); this.skyU.sunDir.value.copy(c.dir); this.skyU.stars.value = c.stars;
    this.sun.color.copy(c.sun); this.sun.intensity = c.si * (this.inside ? 0.75 : 1); this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hi * (this.inside ? 1.25 : 1);
    const f = this.scene.fog as THREE.Fog; f.color.copy(c.fog); f.near = c.fn; f.far = c.ff; this.M.lit.emissiveIntensity = c.win; for (const h of this.hollow) h.lit.emissiveIntensity = c.win;
    (this.water.material as THREE.MeshLambertMaterial).color.copy(c.water); ((this.clouds.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(c.cloud);
    const lamp = Math.max(c.lamp, this.lightsOn ? 1.2 : 0); for (const p of this.lampPts) { p.visible = lamp > 0.02; (p.material as THREE.PointsMaterial).opacity = Math.min(1, lamp) * 0.9; } for (const p of this.pools) { p.visible = lamp > 0.02; (p.material as THREE.MeshBasicMaterial).opacity = Math.min(1, lamp); }
    const fest = this.todName === 'festival' || this.lightsOn; for (const g of this.garland) { g.visible = fest; if (fest) (g.material as THREE.PointsMaterial).opacity = 0.75 + Math.sin(this.time * 3) * 0.2; }
    this.rimU.value.copy(c.hs).multiplyScalar(0.55 + c.stars * 0.5);
  }
  setQuality(m: Quality) { this.mode = m; this.level = m === 'low' ? 3 : 0; this.applyLevel(); }
  private applyLevel() {
    const L = LEVELS[this.level]; const dpr = Math.min(window.devicePixelRatio || 1, L.pr, Math.sqrt(2.8e6 / Math.max(1, this.w * this.h)));
    this.renderer.setPixelRatio(Math.max(0.75, dpr)); this.renderer.setSize(this.w, this.h, false);
    const sh = this.sun.shadow; this.sun.castShadow = L.sh > 0; if (L.sh && sh.mapSize.x !== L.sh) { sh.mapSize.set(L.sh, L.sh); sh.map?.dispose(); sh.map = null as any; }
  }
  resize(w: number, h: number) { this.w = w; this.h = h; this.camera.aspect = w / h; this.camera.fov = w / h > 1.9 ? 48 : w / h > 1.5 ? 52 : 58; this.camera.updateProjectionMatrix(); this.applyLevel(); this.fx.setScale(h * this.renderer.getPixelRatio(), this.camera.fov); }
  private autoQuality(dtReal: number) {
    this.ft += (dtReal * 1000 - this.ft) * 0.05; if (this.mode !== 'auto') return; this.lastChange += dtReal;
    if (this.ft > 24) { this.slowT += dtReal; this.fastT = 0; } else if (this.ft < 13) { this.fastT += dtReal; this.slowT = 0; } else { this.slowT = Math.max(0, this.slowT - dtReal); this.fastT = 0; }
    if (this.slowT > 2.5 && this.level < LEVELS.length - 1 && this.lastChange > 3) { this.level++; this.applyLevel(); this.slowT = 0; this.lastChange = 0; }
    else if (this.fastT > 12 && this.level > 0 && this.lastChange > 30) { this.level--; this.applyLevel(); this.fastT = 0; this.lastChange = 0; }
  }
  get qualityLevel() { return this.level; }
  posOf(id: string): V3 | null { const s = this.sim; if (id === 'mira') return [s.mira.x, s.mira.y + 1.5, s.mira.z]; if (id === 'cat') return [s.cat.x, s.cat.y + 0.65, s.cat.z]; const e = s.ents.get(id); if (!e) return null; if (s.items[id] && s.items[id].s) { const p = s.itemPos(id); return [p[0], p[1] + 0.5, p[2]]; } const up = e.t === 'npc' ? (e.o.sit ? 1.25 : e.o.k === 'kid' ? 1.45 : e.o.k === 'whitecat' || e.o.k === 'duck' ? 0.75 : 2.05) : e.t === 'biglight' ? 4.6 : 0.55; return [e.p[0], e.p[1] + up, e.p[2]]; }
  /** Мировая точка → координаты на экране в пикселях CSS. */
  project(p: V3, out: { x: number; y: number; on: boolean; behind: boolean }) { const v = this.v.set(p[0], p[1], p[2]).project(this.camera); out.behind = v.z > 1; out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (-v.y * 0.5 + 0.5) * this.h; out.on = !out.behind && v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1; return out; }
  swapFly() { this.swapT = 0.4; }
  /** Мгновенный перенос камеры к точке сценки. */
  cut() { if (this.cine) { this.ct.set(this.cine.at[0], this.cine.at[1], this.cine.at[2]); this.dist = this.cine.dist; } }
  get eye() { return this.camera.position; }
  snapCamera() { const h = this.sim.cur; this.ct.set(h.x, h.y + (h.who === 'cat' ? 0.55 : 1.1), h.z); this.dist = h.who === 'cat' ? 4.8 : 6.4; }
  burst(kind: Parameters<Particles['burst']>[0], p: V3, col?: number, n?: number) { this.fx.burst(kind, p[0], p[1], p[2], col, n); }
  freeYaw(x: number, y: number, z: number, base: number, dist: number, pitch: number): number {
    const cp = Math.cos(pitch); let best = base, bd = -1;
    for (const o of [0, -1, 1, -2, 2, 3.14, -2.6, 2.6]) { const a = base + o, d = this.camRay(x, y, z, Math.sin(a) * cp, Math.sin(pitch), Math.cos(a) * cp, dist + 1); if (d > bd + 0.4) { bd = d; best = a; } if (d >= dist + 0.9) break; }
    return best;
  }
  private camRay(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    let best = max; const mx = ox + dx * max * 0.5, mz = oz + dz * max * 0.5;
    for (const b of this.sim.w.near(mx, mz, max * 0.5 + 1)) {
      if (b.g !== 'w' || b.gable) continue; if ((b.y1 - b.y0 < 1.3 && (b.x1 - b.x0) * (b.z1 - b.z0) < 6) || Math.min(b.x1 - b.x0, b.z1 - b.z0) < 0.75) continue;
      let t0 = 0, t1 = best; const o = [ox, oy, oz], d = [dx, dy, dz], lo = [b.x0 - 0.2, b.y0, b.z0 - 0.2], hi = [b.x1 + 0.2, b.y1 + 0.15, b.z1 + 0.2]; let ok = true;
      for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) { ok = false; break; } } else { let a = (lo[i] - o[i]) / d[i], c = (hi[i] - o[i]) / d[i]; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } }
      if (ok && t0 < best) best = t0;
    }
    return best;
  }
  frame(dt: number, dtReal: number, look: { dx: number; dy: number }) {
    const sim = this.sim, h = sim.cur, cam = this.camera; this.time += dt; this.autoQuality(dtReal);
    // внутри ли герой пустотелого дома
    let clip: { x0: number; z0: number; x1: number; z1: number; y: number } | null = null; this.inside = false;
    const fx = this.cine ? this.cine.at[0] : h.x, fy = this.cine ? this.cine.at[1] - 0.6 : h.y, fz = this.cine ? this.cine.at[2] : h.z; this.ents.marksOn = !this.cine;
    for (const hv of this.hollow) { const b = hv.b; const ins = fx > b.x0 && fx < b.x1 && fz > b.z0 && fz < b.z1 && fy < hv.H - 0.4 && fy > -0.7; hv.plane.constant = ins ? Math.max(0, fy) + 2.25 : 1e6; if (ins) { this.inside = true; clip = { x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1, y: Math.max(0, fy) + 2.25 }; } }
    if ((this.condT -= dt) <= 0) { this.condT = 0.2; for (const c of this.cond) c.obj.visible = evalExpr(c.when, sim.flags); }
    // камера
    this.yaw -= look.dx; this.pitch = Math.max(-0.2, Math.min(1.3, this.pitch + look.dy));
    let ty = this.yaw, tp = this.pitch, td = h.who === 'cat' ? 4.8 : 6.4; const want = this.v;
    if (this.cine) { want.set(this.cine.at[0], this.cine.at[1], this.cine.at[2]); ty = this.cine.yaw; tp = this.cine.pitch; td = this.cine.dist; if (this.inside) { tp = Math.max(tp, 0.95); td = Math.max(td, 6.5); } }
    else { want.set(h.x, h.y + (h.who === 'cat' ? 0.55 : 1.1), h.z); if (this.inside) { tp = Math.max(tp, 1.08); td = 8.5; } }
    this.swapT = Math.max(0, this.swapT - dt); const k = 1 - Math.exp(-dt * (this.cine ? 3 : this.swapT > 0 ? 7 : 16)); this.ct.lerp(want, k);
    const cp = Math.cos(tp), dx = Math.sin(ty) * cp, dy = Math.sin(tp), dz = Math.cos(ty) * cp;
    let d = td; if (!this.inside && !this.cine) d = Math.max(1.3, this.camRay(this.ct.x, this.ct.y, this.ct.z, dx, dy, dz, td) - 0.35);
    this.dist += (d - this.dist) * Math.min(1, dt * (d < this.dist ? 18 : 3.5));
    cam.position.set(this.ct.x + dx * this.dist, Math.max(this.ct.y + dy * this.dist, 0.25), this.ct.z + dz * this.dist); cam.lookAt(this.ct.x, this.ct.y + (this.cine || this.inside ? 0 : 0.6 * Math.max(0, Math.min(1, (this.dist - 1.6) / 2.5))), this.ct.z);
    // солнце и тень следуют за героем
    this.applyTod(dt); const sd = this.cur.dir as THREE.Vector3; const sx = Math.round(this.ct.x / 2) * 2, sz = Math.round(this.ct.z / 2) * 2;
    this.sun.target.position.set(sx, this.ct.y, sz); this.sun.position.set(sx + sd.x * 110, this.ct.y + sd.y * 110, sz + sd.z * 110); this.sun.target.updateMatrixWorld();
    this.sky.position.copy(cam.position); this.waterU.uT.value = this.time; if (!this.lessMotion) this.clouds.rotation.y += dt * 0.004;
    this.ents.update(dt, this.time, cam.position, clip, this.lightsOn);
    // цель: световой столб
    const tg = this.cine ? null : sim.target(); const bc = this.ents.beacon; if (tg) { const p = sim.items[tg.id] && sim.items[tg.id].s ? sim.itemPos(tg.id) : tg.p; const dd = Math.hypot(p[0] - h.x, p[2] - h.z); bc.visible = dd > 7 && !this.inside; bc.position.set(p[0], p[1], p[2]); (bc.material as THREE.MeshBasicMaterial).opacity = Math.min(0.3, (dd - 7) * 0.02) * (0.8 + Math.sin(this.time * 2) * 0.2); } else bc.visible = false;
    // дух прячется после финала
    if (!this.cine) { const sp = this.ents.spirit; if (sim.flags['epi.done']) { const e = sim.spirits[sim.spiritIdx]; sp.visible = true; sp.position.set(e.p[0], e.p[1] + Math.sin(this.time * 2) * 0.1, e.p[2]); sp.rotation.y = Math.atan2(h.x - e.p[0], h.z - e.p[2]); } else sp.visible = false; }
    if ((this.todName === 'festival' || this.lightsOn) && (this.fwT -= dt) < 0 && !this.lessMotion) { this.fwT = 0.5 + Math.random() * 0.9; const a = Math.random() * Math.PI * 2, R = 30 + Math.random() * 40; this.fx.burst('fire', this.ct.x + Math.cos(a) * R, 26 + Math.random() * 18, this.ct.z + Math.sin(a) * R, [0xff6a5a, 0xffd060, 0x6ab8ff, 0x8aff9a, 0xff9ad0][(Math.random() * 5) | 0], 46); }
    this.fx.update(dt);
    this.renderer.render(this.scene, cam); this.drawCalls = this.renderer.info.render.calls;
  }
  /** Снимок экрана для альбома. */
  snapshot(w = 240, h = 135): string { try { this.renderer.render(this.scene, this.camera); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; const cw = this.canvas.width, ch = this.canvas.height, s = Math.min(cw / w, ch / h); x.drawImage(this.canvas, (cw - w * s) / 2, (ch - h * s) / 2, w * s, h * s, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.7); } catch { return ''; } }
}
