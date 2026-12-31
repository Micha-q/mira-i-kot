// Картинка игры: свет, небо, вода, время суток, камера, качество.
import { createRenderer } from './ktx';
import { see, installSee, aimSee } from './see';
import * as THREE from 'three';
import type { V3 } from '../world/defs';
import { evalExpr } from '../world/layout';
import type { Sim } from '../sim/sim';
import { buildDistrict, type CondMesh, type HollowView, type LidView } from './city';
import { SIGN_COLS, SIGN_NAMES, type SignQ } from './facade';
import { EntViews, type EMats } from './ents';
import { AimArc } from './aim';
import { Particles, glowTexture } from './fx';
import { GB } from './gb';
import { wind, paper } from './garden';
import { packVisible } from './kit';
import { Studio } from './studio';

interface TodDef { top: number; hor: number; sun: number; si: number; dir: V3; hs: number; hg: number; hi: number; fog: number; fn: number; ff: number; win: number; lamp: number; stars: number; cloud: number; water: number }
const TOD: Record<string, TodDef> = {
  morning: { top: 0x2f8fee, hor: 0xbfe6ff, sun: 0xfff1d4, si: 3.0, dir: [0.55, 0.62, 0.4], hs: 0xbcd6ff, hg: 0xb29b99, hi: 1.1, fog: 0xcfe8fb, fn: 80, ff: 260, win: 0.12, lamp: 0, stars: 0, cloud: 0xffffff, water: 0x4aa8d8 },
  day: { top: 0x2386ee, hor: 0xb4e0ff, sun: 0xfffaf0, si: 3.1, dir: [0.35, 0.8, 0.3], hs: 0xbddaff, hg: 0xb4a5a1, hi: 1.1, fog: 0xc8e6fb, fn: 85, ff: 270, win: 0, lamp: 0, stars: 0, cloud: 0xffffff, water: 0x45a4d8 },
  afternoon: { top: 0x3c8fe6, hor: 0xffe6bc, sun: 0xffdfa8, si: 3.0, dir: [-0.55, 0.55, 0.35], hs: 0xc0c8ff, hg: 0x9a84a0, hi: 1.05, fog: 0xf2e2c8, fn: 80, ff: 255, win: 0.1, lamp: 0, stars: 0, cloud: 0xfff4e0, water: 0x52a8c8 },
  fog: { top: 0xaab8c2, hor: 0xc8d0d4, sun: 0xdfe6ea, si: 0.7, dir: [0.2, 0.9, 0.2], hs: 0xdde4ea, hg: 0x9aa0a4, hi: 1.7, fog: 0xc6ced2, fn: 9, ff: 72, win: 0.7, lamp: 0.8, stars: 0, cloud: 0xc8d0d4, water: 0x7a9aa4 },
  sunset: { top: 0x4a55b4, hor: 0xff9a58, sun: 0xff9448, si: 2.6, dir: [-0.8, 0.28, 0.3], hs: 0xb8a0e8, hg: 0x7a6078, hi: 0.95, fog: 0xf0a878, fn: 60, ff: 240, win: 0.9, lamp: 0.6, stars: 0.15, cloud: 0xffc0a0, water: 0x7a7ab0 },
  evening: { top: 0x10163a, hor: 0x3a4080, sun: 0x8fa8ff, si: 1.25, dir: [0.4, 0.7, -0.4], hs: 0x7888d8, hg: 0x3a3a60, hi: 1.55, fog: 0x283060, fn: 45, ff: 240, win: 1.5, lamp: 1, stars: 1, cloud: 0x4a5088, water: 0x2a3a78 },
  festival: { top: 0x161a48, hor: 0x6a4a98, sun: 0xa8b0ff, si: 1.3, dir: [0.4, 0.7, -0.4], hs: 0x9088e0, hg: 0x5a4a68, hi: 1.65, fog: 0x3a3070, fn: 50, ff: 260, win: 1.8, lamp: 1.2, stars: 1, cloud: 0x5a5098, water: 0x3a3a88 },
};
/** Предел числа точек кадра. С четырьмя образцами сглаживания 2,3 млн точек занимают около 85 МБ видеопамяти. */
const PIXELS = 2.3e6, PIXELS_LITE = 1.5e6;
const LEVELS = [{ pr: 2, sh: 1536 }, { pr: 1.5, sh: 1280 }, { pr: 1.5, sh: 1024 }, { pr: 1.25, sh: 768 }, { pr: 1, sh: 0 }];
const CAM_CAT = 2.22, CAM_MIRA = 3.95;
/** Расстояние камеры в помещении: ближе к героям, чем на улице. */
const IN_CAT = 1.7, IN_MIRA = 2.7;
/** Дальность прорисовки города по уровням качества, м. */
const CULL = [94, 87, 80, 73, 66];
/** Доля этой дальности для мелких уличных предметов. */
const NEAR = 0.36;
export type Quality = 'auto' | 'high' | 'low';
export interface Cine { at: V3; yaw: number; dist: number; pitch: number }

const fogToBlack = <T extends THREE.Material>(m: T): T => { m.onBeforeCompile = (s) => { see(s); s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n gl_FragColor.rgb *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);\n#endif'); }; return m; };

/** Вывески: одна картинка со всеми названиями и одна сетка на весь город. */
function signMesh(signs: SignQ[], aniso: number): THREE.Mesh {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const x = cv.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle';
  SIGN_NAMES.forEach((name, i) => { const cx = (i % 2) * 512, cy = (i >> 1) * 64; const bg = SIGN_COLS[i % SIGN_COLS.length]; const lum = ((bg >> 16) & 255) * 0.3 + ((bg >> 8) & 255) * 0.59 + (bg & 255) * 0.11;
    x.fillStyle = '#' + bg.toString(16).padStart(6, '0'); x.fillRect(cx, cy, 512, 64); x.fillStyle = lum > 170 ? '#2b3550' : '#fffaf0'; let fs = 46; x.font = `900 ${fs}px Nunito, sans-serif`; const w = x.measureText(name).width; if (w > 440) { fs = Math.floor((fs * 440) / w); x.font = `900 ${fs}px Nunito, sans-serif`; }
    (x as any).letterSpacing = '3px'; x.fillText(name, cx + 256, cy + 34); x.fillStyle = lum > 170 ? 'rgba(43,53,80,.5)' : 'rgba(255,250,240,.55)'; x.fillRect(cx + 14, cy + 6, 484, 3); x.fillRect(cx + 14, cy + 55, 484, 3); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, aniso);
  const pos: number[] = [], uv: number[] = [], nor: number[] = [], idx: number[] = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3();
  signs.forEach((q, k) => { const u0 = (q.i % 2) / 2 + 0.004, u1 = u0 + 0.5 - 0.008, v1 = 1 - (q.i >> 1) / 16 - 0.002, v0 = v1 - 1 / 16 + 0.004; a.set(q.p[1][0] - q.p[0][0], q.p[1][1] - q.p[0][1], q.p[1][2] - q.p[0][2]); b.set(q.p[3][0] - q.p[0][0], q.p[3][1] - q.p[0][1], q.p[3][2] - q.p[0][2]); n.crossVectors(a, b).normalize();
    for (const p of q.p) { pos.push(p[0], p[1], p[2]); nor.push(n.x, n.y, n.z); } uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}

export class Gfx {
  studio = new Studio();
  private viewFrustum=new THREE.Frustum();private viewProjection=new THREE.Matrix4();
  private lastEye=new THREE.Vector3();private lastQ=new THREE.Quaternion();private lastRoom:object|null=null;
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(56, 1.6, 0.12, 1400);
  M: EMats & { glass: THREE.MeshLambertMaterial; opaque: THREE.MeshLambertMaterial; lit: THREE.MeshLambertMaterial };
  ents: EntViews; aim = new AimArc(); fx: Particles; yaw = 0.6; pitch = 0.16; cine: Cine | null = null; lightsOn = false; inside = false;
  private sun = new THREE.DirectionalLight(0xffffff, 2.5); private hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2); private sky: THREE.Mesh; private skyU: any; private water: THREE.Mesh; private waterU = { uT: { value: 0 } };
  private tiles: THREE.Mesh[] = []; private cullT = 0; private nearK = NEAR;
  private roomB: { x0: number; z0: number; x1: number; z1: number } | null = null; private cond: CondMesh[] = []; private hollow: HollowView[] = []; private lids: LidView[] = []; private lidHero: [number, number, number] = [0, -9, 0]; private lampPts: THREE.Points[] = []; private pools: THREE.Mesh[] = []; private garland: THREE.Points[] = []; private clouds: THREE.Group;
  private cur: Record<string, any> = {}; private tgt: TodDef = TOD.morning; private todName = 'morning'; private condT = 0; private fwT = 0;
  private ct = new THREE.Vector3(); private dist = 6; private swapT = 0; private level = 0; private mode: Quality = 'auto'; private ft = 16; private slowT = 0; private fastT = 0; private lastChange = 0; private w = 1; private h = 1; private rimU = { value: new THREE.Color(0x6a78c8) };
  private v = new THREE.Vector3(); private cp = new THREE.Vector3(); private wasIn = false; time = 0; lessMotion = false; drawCalls = 0; tris = 0;

  constructor(public canvas: HTMLCanvasElement, private sim: Sim, private lite = false, renderer?: THREE.WebGLRenderer) {
    installSee();
    const r = (this.renderer = renderer ?? createRenderer(canvas, lite));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true; r.outputColorSpace = THREE.SRGBColorSpace; r.info.autoReset = true;
    const glowTex = glowTexture();
    const opaque = new THREE.MeshLambertMaterial({ vertexColors: true }); const lit = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc468, emissiveIntensity: 0 });
    // Штукатурка: мелкое зерно, неоднородность краски, отражение тротуара у основания.
    // Используем существующую карту фактуры с mip-уровнями, без новых вызовов отрисовки.
    opaque.onBeforeCompile=sh=>{ see(sh);
      sh.uniforms.grain={value:paper()};
      sh.vertexShader='varying vec3 vStreetPos;\n'+sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvStreetPos=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader='varying vec3 vStreetPos;uniform sampler2D grain;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 wallN=normalize(cross(dFdx(vStreetPos),dFdy(vStreetPos)));
        float plane=1.-smoothstep(.15,.72,abs(wallN.y));
        vec2 wallUV=vec2(vStreetPos.x+vStreetPos.z,vStreetPos.y);
        vec3 plaster=texture2D(grain,wallUV*.255).rgb;
        float paintTone=texture2D(grain,wallUV*vec2(.146,.046)).g;
        float wear=1.-smoothstep(.04,1.52,vStreetPos.y+.31*(paintTone-.5));
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.+.17*(plaster.r-.5)+.25*(plaster.g-.5)+.19*(paintTone-.5))*
          mix(vec3(1.),vec3(.76,.73,.71),wear),plane);
      `);
    };
    const glass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false });
    const cat = new THREE.MeshLambertMaterial({ vertexColors: true }); const ru = this.rimU;
    cat.onBeforeCompile = (s) => { see(s); s.uniforms.rimCol = ru; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimCol;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimK = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);\n totalEmissiveRadiance += rimCol * rimK * 0.3;'); };
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); const ghost = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false });
    this.M = { opaque, lit, glass, body: opaque, cat, glow, glowTex, ghost };
    const sc = this.scene; sc.fog = new THREE.Fog(0xffffff, 60, 300); sc.add(this.hemi, this.sun, this.sun.target);
    const sh = this.sun.shadow; this.sun.castShadow = true; sh.camera.near = 1; sh.camera.far = 220; sh.camera.left = sh.camera.bottom = -18; sh.camera.right = sh.camera.top = 18; sh.bias = -0.00021; sh.normalBias = 0.011; sh.radius=2.1; sh.mapSize.set(2048, 2048);
    // небо
    this.skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() }, stars: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), new THREE.ShaderMaterial({ uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float stars; varying vec3 vd;\nfloat hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\nvoid main(){ vec3 d = normalize(vd); float t = pow(clamp(d.y * 1.15 + 0.08, 0.0, 1.0), 0.55); vec3 c = mix(hor, top, t); float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 600.0) * 1.5 + pow(s, 24.0) * 0.22);\n vec3 g = floor(d * 170.0); float st = step(0.9965, hash(g)) * stars * smoothstep(0.02, 0.3, d.y); c += vec3(st) * (0.6 + 0.4 * hash(g + 1.0)); gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n}' }));
    this.sky.frustumCulled = false; this.sky.renderOrder = -10; sc.add(this.sky);
    // море вокруг города и вода каналов
    const wm = new THREE.MeshLambertMaterial({ color: 0x4aa8d4, transparent: true, opacity: 0.86 }); const wu = this.waterU;
    wm.onBeforeCompile = (s) => { see(s); s.uniforms.uT = wu.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uT;').replace('#include <color_fragment>', '#include <color_fragment>\n float w1 = sin(vW.x * 0.9 + uT * 1.3) * sin(vW.z * 1.1 - uT * 1.1); float w2 = sin(vW.x * 2.3 - uT * 0.7 + vW.z * 1.7); float gl = smoothstep(0.72, 1.0, w1 * 0.6 + w2 * 0.4);\n diffuseColor.rgb = diffuseColor.rgb * (0.92 + 0.1 * sin(vW.x * 0.33 + uT * 0.6) * sin(vW.z * 0.29 + uT * 0.5)) + vec3(gl * 0.3);'); };
    const wg = new THREE.PlaneGeometry(2600, 2600, 1, 1); wg.rotateX(-Math.PI / 2); this.water = new THREE.Mesh(wg, wm); this.water.position.set(300, -0.45, 200); this.water.receiveShadow = true; sc.add(this.water);
    this.jobs=sim.ds.map(d=>this.district(d));
    // дальние холмы и облака
    const hg = new GB(); const rr = (i: number) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + rr(i) * 0.15, R = 560 + rr(i + 50) * 160; hg.ball(300 + Math.cos(a) * R, -6, 200 + Math.sin(a) * R * 0.85, 90 + rr(i + 9) * 90, 34 + rr(i + 3) * 46, 90 + rr(i + 5) * 70, [0x7fae6e, 0x8ab87a, 0x6f9e72, 0x9abf80][i % 4], 10, 6, 0.3); }
    const hills = new THREE.Mesh(hg.geo(), opaque); sc.add(hills);
    const cg = new GB(); for (let i = 0; i < 16; i++) { const a = rr(i + 70) * Math.PI * 2, R = 250 + rr(i + 80) * 600, x = Math.cos(a) * R, z = Math.sin(a) * R, y = 120 + rr(i + 90) * 90, s = 22 + rr(i + 95) * 26; for (let k = 0; k < 4; k++) cg.ball(x + (k - 1.5) * s * 0.75, y + (k % 2) * s * 0.18, z + rr(i * 7 + k) * s * 0.5, s * (0.7 + rr(i + k) * 0.5), s * 0.34, s * 0.6, 0xffffff, 8, 5, 0.12); }
    this.clouds = new THREE.Group(); this.clouds.add(new THREE.Mesh(cg.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.92, depthWrite: false }))); this.clouds.position.set(300, 0, 200); this.clouds.renderOrder = -5; sc.add(this.clouds);
    this.fx = new Particles(glowTex); sc.add(this.fx.points);
    this.ents = new EntViews(sim, this.M, this.fx); sc.add(this.ents.group); sc.add(this.aim.group);
    this.setTod(sim.tod, true); this.snapCamera();
  }
  private jobs: (Generator<void,void>|null)[]=[];
  private *district(d:Sim['ds'][number]) {
    const {sim,scene:sc,renderer:r}=this,glowTex=this.M.glowTex;
    const signs:SignQ[]=[];
      const dv = yield* buildDistrict(d, this.M, (x, z) => sim.w.cellAt(x, z)); sc.add(dv.group); signs.push(...dv.signs); for (const o of dv.group.children) if (o.userData.tile) {o.userData.caster=o.castShadow; this.tiles.push(o as THREE.Mesh);} this.cond.push(...dv.cond); this.hollow.push(...dv.hollow); this.lids.push(...dv.lids);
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

    if(signs.length)sc.add(signMesh(signs,r.capabilities.getMaxAnisotropy()));
    this.cullT=this.condT=0;
  }
  // Район попадает на экран только целиком. При загрузке сохранения
  // его район имеет приоритет над фоновой очередью.
  private advance(i:number,ms:number){
    const job=this.jobs[i];if(!job)return;
    const deadline=performance.now()+ms;
    do { if(job.next().done){this.jobs[i]=null;return;} } while(performance.now()<deadline);
  }
  // Экран загрузки: работаем кусками по 40 мс и отдаём управление через канал сообщений.
  // setTimeout после пяти вызовов подряд ждёт не меньше 4 мс, и на сотне кусков это четверть времени впустую.
  async prepare(id:number){
    const ch=new MessageChannel();let wake:(()=>void)|null=null;ch.port1.onmessage=()=>wake?.();
    while(this.jobs[id-1]){
      this.advance(id-1,40);
      await new Promise<void>(resolve=>{wake=resolve;ch.port2.postMessage(0);});
    }
    ch.port1.close();
  }
  async stream(){
    while(this.jobs.some(Boolean)){
      this.advance(this.jobs.findIndex(Boolean),6);
      await new Promise(resolve=>setTimeout(resolve,12));
    }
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
    this.sun.color.copy(c.sun); this.sun.intensity = c.si * (this.inside ? 0.75 : .91); this.hemi.color.copy(c.hs); this.hemi.groundColor.copy(c.hg); this.hemi.intensity = c.hi * (this.inside ? 1.9 : 1.32);
    const f = this.scene.fog as THREE.Fog; f.color.copy(c.fog); f.far = Math.min(c.ff, CULL[this.level] - 8); f.near = Math.min(c.fn, f.far * 0.19); this.M.lit.emissiveIntensity = c.win; for (const h of this.hollow) h.lit.emissiveIntensity = c.win;
    (this.water.material as THREE.MeshLambertMaterial).color.copy(c.water); ((this.clouds.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(c.cloud);
    const lamp = Math.max(c.lamp, this.lightsOn ? 1.2 : 0); for (const p of this.lampPts) { p.visible = lamp > 0.02; (p.material as THREE.PointsMaterial).opacity = Math.min(1, lamp) * 0.9; } for (const p of this.pools) { p.visible = lamp > 0.02; (p.material as THREE.MeshBasicMaterial).opacity = Math.min(1, lamp); }
    const fest = this.todName === 'festival' || this.lightsOn; for (const g of this.garland) { g.visible = fest; if (fest) (g.material as THREE.PointsMaterial).opacity = 0.75 + Math.sin(this.time * 3) * 0.2; }
    this.rimU.value.copy(c.hs).multiplyScalar(0.55 + c.stars * 0.5);
  }
  setQuality(m: Quality) { this.mode = m; this.level = m === 'low' ? 3 : this.floor; this.applyLevel(); }
  /** Лучший разрешённый уровень: в бережном режиме картинка не поднимается выше третьего. */
  private get floor() { return this.lite ? 2 : 0; }
  private applyLevel() {
    this.cullT=0;
    const L = LEVELS[this.level]; const dpr = Math.min(window.devicePixelRatio || 1, L.pr, Math.sqrt((this.lite ? PIXELS_LITE : PIXELS) / Math.max(1, this.w * this.h)));
    this.renderer.setPixelRatio(Math.max(0.75, dpr)); this.renderer.setSize(this.w, this.h, false);
    const sh = this.sun.shadow; this.sun.castShadow = L.sh > 0; if (L.sh && sh.mapSize.x !== L.sh) { sh.mapSize.set(L.sh, L.sh); sh.map?.dispose(); sh.map = null as any; }
  }
  resize(w: number, h: number) { this.w = w; this.h = h; this.camera.aspect = w / h; this.camera.fov = w / h > 1.9 ? 50 : w / h > 1.5 ? 55 : 60; this.camera.updateProjectionMatrix(); this.applyLevel(); this.fx.setScale(h * this.renderer.getPixelRatio(), this.camera.fov); }
  private autoQuality(dtReal: number) {
    this.ft += (dtReal * 1000 - this.ft) * 0.05; if (this.mode !== 'auto') return; this.lastChange += dtReal;
    if (this.ft > 24) { this.slowT += dtReal; this.fastT = 0; } else if (this.ft < 13) { this.fastT += dtReal; this.slowT = 0; } else { this.slowT = Math.max(0, this.slowT - dtReal); this.fastT = 0; }
    if (this.slowT > 2.5 && this.level < LEVELS.length - 1 && this.lastChange > 3) { this.level++; this.applyLevel(); this.slowT = 0; this.lastChange = 0; }
    else if (this.fastT > 12 && this.level > this.floor && this.lastChange > 30) { this.level--; this.applyLevel(); this.fastT = 0; this.lastChange = 0; }
  }
  get qualityLevel() { return this.level; }
  get qualityMode() { return this.mode; }
  /** Название графического чипа для замера плавности. */
  gpuName(): string { try { const gl = this.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return 'неизвестно'; } }
  posOf(id: string): V3 | null { const s = this.sim; if (id === 'mira') return [s.mira.x, s.mira.y + 1.5, s.mira.z]; if (id === 'cat') return [s.cat.x, s.cat.y + 0.65, s.cat.z]; const e = s.ents.get(id); if (!e) return null; if (s.items[id] && s.items[id].s) { const p = s.itemPos(id); return [p[0], p[1] + 0.5, p[2]]; } const up = e.t === 'npc' ? (e.o.sit ? 1.25 : e.o.k === 'kid' ? 1.45 : e.o.k === 'whitecat' || e.o.k === 'duck' ? 0.75 : 2.05) : e.t === 'biglight' ? 4.6 : 0.55; return [e.p[0], e.p[1] + up, e.p[2]]; }
  /** Мировая точка → координаты на экране в пикселях CSS. */
  project(p: V3, out: { x: number; y: number; on: boolean; behind: boolean }) { const v = this.v.set(p[0], p[1], p[2]).project(this.camera); out.behind = v.z > 1; out.x = (v.x * 0.5 + 0.5) * this.w; out.y = (-v.y * 0.5 + 0.5) * this.h; out.on = !out.behind && v.x > -1 && v.x < 1 && v.y > -1 && v.y < 1; return out; }
  swapFly() { this.swapT = 0.4; }
  /** Мгновенный перенос камеры к точке сценки. */
  cut() { if (this.cine) { this.ct.set(this.cine.at[0], this.cine.at[1], this.cine.at[2]); this.dist = this.cine.dist; } }
  get eye() { return this.camera.position; }
  snapCamera() { const h = this.sim.cur; this.ct.set(h.x, h.y + (h.who === 'cat' ? 0.36 : .98), h.z); this.dist = h.who === 'cat' ? CAM_CAT : CAM_MIRA; this.wasIn = false; this.cullT=0; }
  burst(kind: Parameters<Particles['burst']>[0], p: V3, col?: number, n?: number) { this.fx.burst(kind, p[0], p[1], p[2], col, n); }
  freeYaw(x: number, y: number, z: number, base: number, dist: number, pitch: number): number {
    const cp = Math.cos(pitch); let best = base, bd = -1;
    for (const o of [0, -1, 1, -2, 2, 3.14, -2.6, 2.6]) { const a = base + o, d = this.camRay(x, y, z, Math.sin(a) * cp, Math.sin(pitch), Math.cos(a) * cp, dist + 1); if (d > bd + 0.4) { bd = d; best = a; } if (d >= dist + 0.9) break; }
    return best;
  }
  private camRay(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    let best = max; const mx = ox + dx * max * 0.5, mz = oz + dz * max * 0.5;
    for (const b of this.sim.w.near(mx, mz, max * 0.5 + 1)) {
      if (b.g !== 'w' || b.gable) continue; const w=b.x1-b.x0,l=b.z1-b.z0;
      if (b.lid) { const q = this.lidHero, r = b.lid; if (q[0] > r[0] && q[0] < r[2] && q[2] > r[1] && q[2] < r[3] && q[1] > r[4] - 0.3 && q[1] < r[5] - 0.3) continue; }
      const bodywork=b.surf==='metal' && b.y0<.05 && b.y1>.69 && Math.max(w,l)>1.21 && Math.min(w,l)>.29;
      const trunk=b.surf==='wood' && b.y1-b.y0>3.5 && Math.min(w,l)>.38 && Math.max(w,l)<1;
      if (!bodywork && !trunk && ((b.y1-b.y0<1.3 && w*l<6) || Math.min(w,l)<.75))continue;
      // Запас для наклона ствола и расширения у корней, не для всей кроны.
      const pad=trunk?.47:.2;
      let t0 = 0, t1 = best; const o = [ox, oy, oz], d = [dx, dy, dz], lo = [b.x0 - pad, b.y0, b.z0 - pad], hi = [b.x1 + pad, b.y1 + 0.15, b.z1 + pad]; let ok = true;
      if(b.frame){
        const {x,z,c,s}=b.frame;
        o[0]=x+(ox-x)*c-(oz-z)*s;o[2]=z+(ox-x)*s+(oz-z)*c;
        d[0]=dx*c-dz*s;d[2]=dx*s+dz*c;
      }
      for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) { ok = false; break; } } else { let a = (lo[i] - o[i]) / d[i], c = (hi[i] - o[i]) / d[i]; if (a > c) { const s = a; a = c; c = s; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) { ok = false; break; } } }
      if(ok && t0<best && (t0>.01 || t1>.36))best=t0;
    }
    return best;
  }
  frame(dt: number, dtReal: number, look: { dx: number; dy: number }) {
    if(this.studio.subject){aimSee(this.camera,0,0,0,0,0);this.studio.draw(this.renderer,this.ents[this.studio.subject],this.w,this.h,dt);return;}
    const sim = this.sim, h = sim.cur, cam = this.camera; this.time += dt; this.autoQuality(dtReal);
    // внутри ли герой пустотелого дома
    let room: { x0: number; z0: number; x1: number; z1: number; top: number } | null = null; this.inside = false;
    const fx = this.cine ? this.cine.at[0] : h.x, fy = this.cine ? this.cine.at[1] - 0.6 : h.y, fz = this.cine ? this.cine.at[2] : h.z; this.ents.marksOn = !this.cine;
    for (const hv of this.hollow) { const b = hv.b; const inH = fx > b.x0 && fx < b.x1 && fz > b.z0 && fz < b.z1 && fy < hv.H - 0.4 && fy > -0.7; const go = inH ? 0.94 : hv.glBase; if (hv.gl.opacity !== go) { hv.gl.opacity = go; hv.gl.color.setScalar(inH ? 1.25 : 1); } if (inH) { this.inside = true; this.roomB = b.def.glass ? null : b; room = { x0: b.x0 + 0.62, z0: b.z0 + 0.62, x1: b.x1 - 0.62, z1: b.z1 - 0.62, top: hv.H - 0.28 }; } }
    // комната на крыше: кровля исчезает, пока герой внутри, камера смотрит сверху
    this.lidHero[0] = fx; this.lidHero[1] = fy; this.lidHero[2] = fz;
    for (const l of this.lids) { const q = l.r, inL = fx > q[0] && fx < q[2] && fz > q[1] && fz < q[3] && fy > q[4] - 0.3 && fy < q[5] - 0.3; l.obj.visible = !inL; if (inL) { this.inside = true; room = { x0: q[0] + 0.55, z0: q[1] + 0.55, x1: q[2] - 0.55, z1: q[3] - 0.55, top: q[5] + 1.4 }; } }
    if ((this.condT -= dt) <= 0) { this.condT = 0.2; for (const c of this.cond) c.obj.visible = evalExpr(c.when, sim.flags); }
    // камера
    this.yaw -= look.dx; this.pitch = Math.max(-0.25, Math.min(1.3, this.pitch + look.dy)); const tp0 = this.pitch; const cat = h.who === 'cat';
    let ty = this.yaw, tp = this.pitch, td = (cat ? CAM_CAT : CAM_MIRA) * (1 + Math.max(0, tp0 - 0.35) * 0.9); const want = this.v;
    if (this.cine) { want.set(this.cine.at[0], this.cine.at[1], this.cine.at[2]); ty = this.cine.yaw; tp = this.cine.pitch; td = this.cine.dist; if (room) td = Math.min(td, 4.2); }
    else { want.set(h.x, h.y + (cat ? 0.36 : .98), h.z); if (room) td = (cat ? IN_CAT : IN_MIRA) * (1 + Math.max(0, tp0 - 0.35) * 0.5); }
    this.swapT = Math.max(0, this.swapT - dt); const k = 1 - Math.exp(-dt * (this.cine ? 3 : this.swapT > 0 ? 7 : 16)); this.ct.lerp(want, k);
    if(!this.cine && this.swapT<=0 && h.state==='move'){
      // На быстром спуске запаздывающая камера теряла лапы за краем экрана.
      const lag=cat?.14:.19;
      this.ct.y=Math.min(this.ct.y,want.y+lag);
      if(!room&&!h.ground)td+=Math.min(.42,h.air*2);
      if(cat&&h.aim>0){const u=Math.min(1,h.aim*3);td+=(room?.2:.6)*u;tp+=.16*u*Math.max(0,1-tp0/.6);}
    }
    const cp = Math.cos(tp), dx = Math.sin(ty) * cp, dy = Math.sin(tp), dz = Math.cos(ty) * cp;
    let d = td; if (!this.cine || room) d = Math.max(room ? 0.7 : 1.3, this.camRay(this.ct.x, this.ct.y, this.ct.z, dx, dy, dz, td) - 0.35);
    this.dist += (d - this.dist) * Math.min(1, dt * (d < this.dist ? 18 : 3.5));
    let cx = this.ct.x + dx * this.dist, cy = Math.max(this.ct.y + dy * this.dist, 0.22), cz = this.ct.z + dz * this.dist;
    if (room) {
      // в помещении камера не выходит за стены и потолок; у самой стены она поднимается и смотрит сверху
      cx = Math.max(room.x0, Math.min(room.x1, cx)); cz = Math.max(room.z0, Math.min(room.z1, cz)); const hd = Math.hypot(cx - this.ct.x, cz - this.ct.z), need = cat ? 1.1 : 1.7;
      if (hd < need) cy = Math.max(cy, this.ct.y + (need - hd) * 1.15 + 0.25); cy = Math.min(cy, Math.max(room.top, this.ct.y + 0.3));
    }
    const lift = this.cine ? 0 : (cat ? 0.24 : 0.38) * Math.max(0, Math.min(1, (this.dist - 1) / 1.4)) * (room ? 0.5 : 1);
    this.cp.x += (cx - this.cp.x) * (room && this.wasIn ? Math.min(1, dt * 14) : 1); this.cp.y += (cy - this.cp.y) * (room && this.wasIn ? Math.min(1, dt * 14) : 1); this.cp.z += (cz - this.cp.z) * (room && this.wasIn ? Math.min(1, dt * 14) : 1); this.wasIn = !!room;
    cam.position.copy(this.cp); cam.lookAt(this.ct.x, this.ct.y + lift, this.ct.z);
    // Окно к герою: между камерой и героем листва, прохожие и мелочи растворяются.
    aimSee(cam, h.x, h.y + (cat ? 0.2 : 0.85), h.z, h.y + 0.06, this.cine ? 0 : cat ? 0.5 : 0.72);
    if(!this.lessMotion)wind.value=this.time;
    cam.updateMatrixWorld();
    this.viewFrustum.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    const rb=room?this.roomB:null, R=CULL[this.level];
    const turned=1-Math.abs(this.lastQ.dot(cam.quaternion))>.0015;
    if((this.cullT-=dtReal)<=0||turned||this.lastRoom!==rb||this.lastEye.distanceToSquared(cam.position)>1){
      this.cullT=.17;this.lastQ.copy(cam.quaternion);this.lastRoom=rb;this.lastEye.copy(cam.position);
      // Страж бюджета 4.2: если прошлый кадр тяжелее 670 тыс. треугольников, мелочь фасадов показывается чуть ближе; на лёгком кадре дальность возвращается.
      const tri=this.renderer.info.render.triangles;if(tri>670e3)this.nearK=Math.max(NEAR*.62,this.nearK-.02);else if(tri<590e3&&this.nearK<NEAR)this.nearK=Math.min(NEAR,this.nearK+.01);
      for(const m of this.tiles){
        if(m.userData.pack){packVisible(m as THREE.InstancedMesh,cam,this.viewFrustum,R,Math.min(25,R*.24),!!rb);continue;}
        const bs=m.geometry.boundingSphere!,k=m.userData.tile,dx=bs.center.x-cam.position.x,dz=bs.center.z-cam.position.z;
        const radius=(k===2?R*this.nearK:k===4?Math.min(R*.32,33):R)+bs.radius;
        // Дальняя граница считается по ближнему краю плитки, а не по её центру: за туманом лишнего не рисуем.
        const ge=m.geometry;if(!ge.boundingBox)ge.computeBoundingBox();const bb=ge.boundingBox!,ex=Math.max(bb.min.x-cam.position.x,0,cam.position.x-bb.max.x),ez=Math.max(bb.min.z-cam.position.z,0,cam.position.z-bb.max.z),lim=k===2?R*this.nearK:k===4?Math.min(R*.32,33):R-3;
        m.visible=rb?Math.max(rb.x0-bs.center.x,0,bs.center.x-rb.x1)**2+Math.max(rb.z0-bs.center.z,0,bs.center.z-rb.z1)**2<(bs.radius+1)**2:dx*dx+dz*dz<radius*radius&&ex*ex+ez*ez<lim*lim;
        if(m.userData.caster)m.castShadow=m.visible&&dx*dx+dz*dz<((k===2?13:19)+bs.radius)**2;
      }
    }
    // солнце и тень следуют за героем
    this.applyTod(dt); const sd = this.cur.dir as THREE.Vector3; const sx = Math.round(this.ct.x / 2) * 2, sz = Math.round(this.ct.z / 2) * 2;
    this.sun.target.position.set(sx, this.ct.y, sz); this.sun.position.set(sx + sd.x * 110, this.ct.y + sd.y * 110, sz + sd.z * 110); this.sun.target.updateMatrixWorld();
    this.sky.position.copy(cam.position); this.waterU.uT.value = this.time; if (!this.lessMotion) this.clouds.rotation.y += dt * 0.004;
    this.ents.update(dt, this.time, cam.position, null, this.lightsOn); this.aim.update(sim, dtReal, this.time, this.lessMotion);
    // цель: световой столб
    const tg = this.cine ? null : sim.target(); const bc = this.ents.beacon; if (tg) { const p = sim.items[tg.id] && sim.items[tg.id].s ? sim.itemPos(tg.id) : tg.p; const dd = Math.hypot(p[0] - h.x, p[2] - h.z); bc.visible = dd > 7 && !this.inside; bc.position.set(p[0], p[1], p[2]); (bc.material as THREE.MeshBasicMaterial).opacity = Math.min(0.3, (dd - 7) * 0.02) * (0.8 + Math.sin(this.time * 2) * 0.2); } else bc.visible = false;
    // дух прячется после финала
    if (!this.cine) { const sp = this.ents.spirit; if (sim.flags['epi.done']) { const e = sim.spirits[sim.spiritIdx]; sp.visible = true; sp.position.set(e.p[0], e.p[1] + Math.sin(this.time * 2) * 0.1, e.p[2]); sp.rotation.y = Math.atan2(h.x - e.p[0], h.z - e.p[2]); } else sp.visible = false; }
    if ((this.todName === 'festival' || this.lightsOn) && (this.fwT -= dt) < 0 && !this.lessMotion) { this.fwT = 0.5 + Math.random() * 0.9; const a = Math.random() * Math.PI * 2, R = 30 + Math.random() * 40; this.fx.burst('fire', this.ct.x + Math.cos(a) * R, 26 + Math.random() * 18, this.ct.z + Math.sin(a) * R, [0xff6a5a, 0xffd060, 0x6ab8ff, 0x8aff9a, 0xff9ad0][(Math.random() * 5) | 0], 46); }
    this.fx.update(dt);
    this.renderer.render(this.scene, cam); this.drawCalls = this.renderer.info.render.calls; this.tris = this.renderer.info.render.triangles;
  }
  /** Снимок экрана для альбома. */
  snapshot(w = 240, h = 135): string { try { this.renderer.render(this.scene, this.camera); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; const cw = this.canvas.width, ch = this.canvas.height, s = Math.min(cw / w, ch / h); x.drawImage(this.canvas, (cw - w * s) / 2, (ch - h * s) / 2, w * s, h * s, 0, 0, w, h); return c.toDataURL('image/jpeg', 0.7); } catch { return ''; } }
}
