// Готовые модели героев и жителей со скелетом: Мира, Мрак, люди и коты.
// Движения ходьбы, бега и покоя взяты из готовых наборов; лазание, прыжок, сидение и ношение
// задаются позами костей поверх них, чтобы совпадать с игровой физикой.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GB } from './gb';
import { drawHat, drawNeck, type ActorMats, type Pose, type Rig, type Wear } from './actors';

interface HumanModel { scene: THREE.Object3D; clips: THREE.AnimationClip[]; H: number; hipY: number; headC: THREE.Vector3; headR: number; neckR: number }
interface CatModel { scene: THREE.Object3D; clips: THREE.AnimationClip[]; H: number; len: number; coats: Record<string, THREE.Texture> }
/** Люди с готовыми моделями в public/chars. Остальные жители рисуются кодом. */
const HUMANS = ['mira'];
const LIB: { humans: Record<string, HumanModel>; cat: CatModel | null } = { humans: {}, cat: null };
export const hasChar = (k: string) => !!LIB.humans[k];
export const hasCat = () => !!LIB.cat;

const ease = (cur: number, tgt: number, k: number) => cur + (tgt - cur) * k;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const E = new THREE.Euler(), Q = new THREE.Quaternion();
const qe = (x: number, y: number, z: number) => Q.setFromEuler(E.set(x, y, z, 'XYZ'));

/** Размеры головы по вершинам, привязанным к кости головы: нужны для шапок. */
function headBox(scene: THREE.Object3D, bone: string) {
  let sm: THREE.SkinnedMesh | null = null; scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) sm = o as THREE.SkinnedMesh; });
  const out = { c: new THREE.Vector3(), r: 0.1, top: 0 }; if (!sm) return out; const m = sm as THREE.SkinnedMesh;
  const bi = m.skeleton.bones.findIndex((b) => b.name === bone); const P = m.geometry.getAttribute('position'), SI = m.geometry.getAttribute('skinIndex'), SW = m.geometry.getAttribute('skinWeight'); const bb = new THREE.Box3(); const v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (SI.getComponent(i, k) === bi) w += SW.getComponent(i, k); if (w > 0.8) bb.expandByPoint(v.fromBufferAttribute(P, i)); }
  if (bb.isEmpty()) return out; bb.getCenter(out.c); out.r = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2; out.top = bb.max.y; return out;
}

/** Загрузка всех моделей персонажей. Если файла нет, персонаж рисуется прежним способом. */
export async function loadChars(base: string): Promise<void> {
  const L = new GLTFLoader(); const get = async (f: string) => { try { return await L.loadAsync(`${base}chars/${f}`); } catch { return null; } };
  const [anims, cat, ...hs] = await Promise.all([get('human_anims.glb'), get('cat.glb'), ...HUMANS.map((h) => get(`${h}.glb`))]);
  if (anims) {
    const srcHip = anims.scene.getObjectByName('Hips')!.position.y;
    HUMANS.forEach((name, i) => {
      const g = hs[i]; if (!g) return; const hip = g.scene.getObjectByName('Hips'); if (!hip) return; const k = hip.position.y / srcHip;
      const clips = anims.animations.map((a) => { const c = a.clone(); for (const t of c.tracks) if (t.name.endsWith('.position')) { t.values = t.values.slice(); for (let n = 0; n < t.values.length; n++) t.values[n] *= k; } return c; });
      const bb = new THREE.Box3().setFromObject(g.scene); const hb = headBox(g.scene, 'Head'); const headJ = new THREE.Vector3(); g.scene.updateMatrixWorld(true); g.scene.getObjectByName('Head')!.getWorldPosition(headJ);
      const r = hb.r * 0.92; g.scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.frustumCulled = false; m.castShadow = true; const mt = m.material as THREE.MeshStandardMaterial; mt.envMapIntensity = 0; if (mt.map) mt.map.anisotropy = 4; } });
      LIB.humans[name] = { scene: g.scene, clips, H: bb.max.y, hipY: hip.position.y, headC: new THREE.Vector3(hb.c.x - headJ.x, hb.top - r - headJ.y, hb.c.z - headJ.z), headR: r, neckR: bb.max.y * 0.05 };
    });
  }
  if (cat) {
    const bb = new THREE.Box3().setFromObject(cat.scene); const coats: Record<string, THREE.Texture> = {}; const TL = new THREE.TextureLoader();
    await Promise.all(['ginger', 'grey', 'white'].map(async (c) => { try { const t = await TL.loadAsync(`${base}chars/cat_${c}.jpg`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; coats[c] = t; } catch { /* останется основная масть */ } }));
    cat.scene.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.frustumCulled = false; m.castShadow = true; } });
    LIB.cat = { scene: cat.scene, clips: cat.animations, H: bb.max.y, len: bb.max.z - bb.min.z, coats };
  }
}

const wearMesh = (g: GB, M: ActorMats) => { const o = new THREE.Mesh(g.geo(), M.body); o.castShadow = true; return o; };
function bones(root: THREE.Object3D) { const B: Record<string, THREE.Bone> = {}; root.traverse((o) => { if ((o as THREE.Bone).isBone) B[o.name] = o as THREE.Bone; }); return B; }

export interface HumanOpt { H: number; head?: number; hat?: Wear; neck?: Wear; tint?: number; legs?: number }

/** Человек со скелетом из 17 костей. */
export class SkinHuman implements Rig {
  root = new THREE.Group(); height: number;
  private model: THREE.Object3D; private B: Record<string, THREE.Bone>; private mixer: THREE.AnimationMixer; private act: Record<string, THREE.AnimationAction> = {};
  private md: HumanModel; private hatG = new THREE.Group(); private neckG = new THREE.Group(); private mat: THREE.MeshStandardMaterial | null = null; private jacket = { value: new THREE.Color(1, 1, 1) }; private jacketOn = { value: 0 };
  private wP = 0; private wA = 0; private wR = 0; private ph = Math.random() * 6; private hipK = 1; private sc = 1;
  private r = { aL: 0, aR: 0, zL: 0, zR: 0, eL: 0, eR: 0, lL: 0, lR: 0, kL: 0, kR: 0, lean: 0, hy: 0, head: 0, hipX: 0 };
  private wt = { idle: 1, walk: 0, jog: 0, wave: 0 };
  constructor(key: string, private o: HumanOpt, private M: ActorMats) {
    const md = (this.md = LIB.humans[key]); this.height = o.H; this.model = cloneSkinned(md.scene); const lf = o.legs ?? 1; this.hipK = 1 - (1 - lf) * 0.92; this.sc = o.H / (md.H - (1 - this.hipK) * md.hipY + ((o.head ?? 1) - 1) * md.headR * 2); this.model.scale.setScalar(this.sc); this.root.add(this.model); this.B = bones(this.model);
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const [k, n] of [['idle', 'idle-a'], ['walk', 'walk'], ['jog', 'jog'], ['wave', 'greeting']] as const) { const c = md.clips.find((x) => x.name === n); if (c) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); a.time = Math.random() * c.duration; this.act[k] = a; } }
    if (o.head && o.head !== 1) this.B.Head.scale.setScalar(o.head);
    if (lf !== 1) { this.B.LeftUpperLeg.scale.y = lf; this.B.RightUpperLeg.scale.y = lf; }
    if (key === 'mira') this.ownMaterial();
    this.B.Head.add(this.hatG); this.hatG.position.copy(md.headC); this.B.Neck.add(this.neckG);
    this.setWear(o.hat ?? null, o.neck ?? null, o.tint ?? null); this.mixer.update(0);
  }
  /** У Миры свой материал: цвет свитера меняется нарядом. */
  private ownMaterial() {
    this.model.traverse((ob) => { const m = ob as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const mt = (m.material as THREE.MeshStandardMaterial).clone(); m.material = mt; this.mat = mt; const H = this.md.H;
      mt.onBeforeCompile = (sh) => { sh.uniforms.uJacket = this.jacket; sh.uniforms.uJacketOn = this.jacketOn;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBindY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBindY = position.y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBindY; uniform vec3 uJacket; uniform float uJacketOn;')
          .replace('#include <map_fragment>', `#include <map_fragment>\n{ float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float k = uJacketOn * step(${(H * 0.5).toFixed(3)}, vBindY) * step(vBindY, ${(H * 0.83).toFixed(3)}) * smoothstep(0.22, 0.36, mx) * (1.0 - smoothstep(0.27, 0.35, (mx - mn) / max(mx, 0.001))); diffuseColor.rgb = mix(diffuseColor.rgb, uJacket * (0.35 + 0.75 * mx), k); }`); };
    });
  }
  setWear(hat: Wear | null, neck: Wear | null, jacket: number | null) {
    for (const g of [this.hatG, this.neckG]) { g.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry.dispose(); }); g.clear(); }
    if (hat) { const g = new GB(); drawHat(g, hat.shape, hat.col, this.md.headR * 1.04); const m = wearMesh(g, this.M); this.hatG.add(m); }
    if (neck) { const g = new GB(); drawNeck(g, neck.shape, neck.col, this.md.neckR, 1); const m = wearMesh(g, this.M); m.position.y = this.md.neckR * 0.2; this.neckG.add(m); }
    if (jacket != null) { this.jacket.value.setHex(jacket); this.jacketOn.value = 1; } else this.jacketOn.value = 0;
  }
  update(dt: number, p: Pose) {
    const B = this.B, md = this.md, hipW = md.hipY * this.sc * this.hipK, sp = p.speed, k = Math.min(1, dt * 10);
    const st = p.sit || p.state === 'sit' ? 'sit' : p.state === 'climb' ? 'climb' : p.state === 'mantle' ? 'mantle' : p.state === 'hold' ? 'hold' : !p.ground ? 'air' : '';
    // --- готовые движения: покой, шаг, бег ---
    const mv = sp > 0.2 && !st, jw = sstep(2.0, 3.3, sp / hipW), w = this.wt;
    w.idle = ease(w.idle, mv || p.wave ? 0 : 1, k); w.walk = ease(w.walk, mv ? 1 - jw : 0, k); w.jog = ease(w.jog, mv ? jw : 0, k); w.wave = ease(w.wave, p.wave && !mv ? 1 : 0, k);
    const A = this.act; A.idle?.setEffectiveWeight(w.idle); A.walk?.setEffectiveWeight(w.walk); A.jog?.setEffectiveWeight(w.jog); A.wave?.setEffectiveWeight(w.wave);
    if (A.walk) A.walk.timeScale = Math.min(2.5, Math.max(0.7, sp / (0.81 * hipW))); if (A.jog) A.jog.timeScale = Math.min(1.6, Math.max(0.62, sp / (4.7 * hipW)));
    this.mixer.update(dt); B.Hips.position.y *= this.hipK;
    // --- позы поверх: сидит, лезет, подтягивается, крутит, летит ---
    this.ph += dt * (p.state === 'climb' ? 3.4 + Math.abs(p.climbV ?? 1) * 4 : 0);
    let aL = 0, aR = 0, zL = 0.06, zR = 0.06, eL = -0.15, eR = -0.15, lL = 0, lR = 0, kL = 0, kR = 0, lean = 0, hy = 0, head = 0;
    if (st === 'sit') { lL = -1.45; lR = -1.52; kL = 0.32; kR = 0.14; aL = aR = -0.42; eL = eR = -0.75; hy = -0.84; lean = -0.1; zL = zR = 0.1; }
    else if (st === 'climb') { const q = Math.sin(this.ph); aL = -2.45 + q * 0.5; aR = -2.45 - q * 0.5; eL = -0.5 + q * 0.4; eR = -0.5 - q * 0.4; lL = -0.6 - q * 0.5; lR = -0.6 + q * 0.5; kL = 1.0 + q * 0.5; kR = 1.0 - q * 0.5; lean = -0.06; head = -0.3; }
    else if (st === 'mantle') { aL = aR = -2.8; eL = eR = -0.35; lL = -1.0; kL = 1.3; lR = 0.2; kR = 0.3; lean = 0.25; head = -0.2; }
    else if (st === 'hold') { const q = Math.sin(p.time * 5); aL = -1.15 + q * 0.3; aR = -1.15 - q * 0.3; eL = eR = -0.55; lean = 0.2; lL = 0.25; lR = -0.3; kL = 0.1; kR = 0.3; }
    else if (st === 'air') { if (p.vy > 0) { aL = -2.3; aR = -1.9; eL = eR = -0.4; lL = -0.9; kL = 1.2; lR = 0.3; kR = 0.6; zL = zR = 0.35; lean = 0.12; } else { aL = aR = -1.5; eL = eR = -0.3; zL = zR = 0.75; lL = -0.4; kL = 0.7; lR = 0.2; kR = 0.5; lean = 0.08; head = 0.15; } }
    const r = this.r; if (st) { const k2 = this.wP < 0.05 ? 1 : Math.min(1, dt * 14); r.aL = ease(r.aL, aL, k2); r.aR = ease(r.aR, aR, k2); r.zL = ease(r.zL, zL, k2); r.zR = ease(r.zR, zR, k2); r.eL = ease(r.eL, eL, k2); r.eR = ease(r.eR, eR, k2); r.lL = ease(r.lL, lL, k2); r.lR = ease(r.lR, lR, k2); r.kL = ease(r.kL, kL, k2); r.kR = ease(r.kR, kR, k2); r.lean = ease(r.lean, lean, k2); r.hy = ease(r.hy, hy, k2); r.head = ease(r.head, head, k2); }
    this.wP = ease(this.wP, st ? 1 : 0, Math.min(1, dt * (st ? 16 : 9))); const wp = this.wP;
    if (wp > 0.002) {
      B.Hips.quaternion.slerp(qe(0, 0, 0), wp); B.Hips.position.set(B.Hips.position.x * (1 - wp), ease(B.Hips.position.y, md.hipY * this.hipK * (1 + r.hy), wp), B.Hips.position.z * (1 - wp));
      B.Spine.quaternion.slerp(qe(r.lean * 0.5, 0, 0), wp); B.Chest.quaternion.slerp(qe(r.lean * 0.5, 0, 0), wp); B.Neck.quaternion.slerp(qe(r.head * 0.5, 0, 0), wp); B.Head.quaternion.slerp(qe(r.head * 0.5 - r.lean * 0.5, 0, 0), wp);
      B.LeftUpperArm.quaternion.slerp(qe(r.aL, 0, -0.49 + r.zL), wp); B.RightUpperArm.quaternion.slerp(qe(r.aR, 0, 0.49 - r.zR), wp); B.LeftLowerArm.quaternion.slerp(qe(r.eL, 0, 0), wp); B.RightLowerArm.quaternion.slerp(qe(r.eR, 0, 0), wp);
      B.LeftHand.quaternion.slerp(qe(0, 0, 0), wp); B.RightHand.quaternion.slerp(qe(0, 0, 0), wp);
      B.LeftUpperLeg.quaternion.slerp(qe(r.lL, 0, 0), wp); B.RightUpperLeg.quaternion.slerp(qe(r.lR, 0, 0), wp); B.LeftLowerLeg.quaternion.slerp(qe(r.kL, 0, 0), wp); B.RightLowerLeg.quaternion.slerp(qe(r.kR, 0, 0), wp);
      B.LeftFoot.quaternion.slerp(qe(st === 'sit' ? 0.3 : 0.2, 0, 0), wp); B.RightFoot.quaternion.slerp(qe(st === 'sit' ? 0.3 : 0.2, 0, 0), wp);
    }
    // --- руки: несёт предмет, действует ---
    this.wA = ease(this.wA, p.carry && st !== 'climb' && st !== 'mantle' ? 1 : 0, k); this.wR = ease(this.wR, p.act > 0 ? 1 : 0, Math.min(1, dt * 16));
    if (this.wA > 0.002) { const wa = this.wA; B.LeftUpperArm.quaternion.slerp(qe(-0.8, 0, -0.49 - 0.1), wa); B.RightUpperArm.quaternion.slerp(qe(-0.8, 0, 0.49 + 0.1), wa); B.LeftLowerArm.quaternion.slerp(qe(-1.05, 0, -0.25), wa); B.RightLowerArm.quaternion.slerp(qe(-1.05, 0, 0.25), wa); }
    if (this.wR > 0.002) { B.RightUpperArm.quaternion.slerp(qe(-1.35 + Math.sin(p.act * 14) * 0.3, 0, 0.49 - 0.1), this.wR); B.RightLowerArm.quaternion.slerp(qe(-0.6, 0, 0), this.wR); }
  }
}

export interface CatOpt { s: number; coat?: string; glow?: boolean; hat?: Wear; neck?: Wear }
let furMat: THREE.MeshPhysicalMaterial | null = null;

/** Кот со скелетом и готовыми движениями: шаг, рысь, бег, удар лапой; сидит, спит и лезет позами костей. */
export class SkinCat implements Rig {
  root = new THREE.Group(); height: number;
  private model: THREE.Object3D; private B: Record<string, THREE.Bone>; private mixer: THREE.AnimationMixer; private act: Record<string, THREE.AnimationAction> = {};
  private hatG = new THREE.Group(); private neckG = new THREE.Group(); private wt: Record<string, number> = { Idle: 1, LookAround: 0, Walk: 0, Trot: 0, Run: 0, Attack: 0, Jump: 0 };
  private wP = 0; private st = ''; private look = 3 + Math.random() * 6; private lookOn = 0; private ph = Math.random() * 6; private hip0: THREE.Vector3; private sc: number;
  private pose: Record<string, [number, number, number]> = {}; private hipT = new THREE.Vector3();
  constructor(private o: CatOpt, private M: ActorMats) {
    const md = LIB.cat!; this.sc = (0.44 / md.len) * o.s; this.height = md.H * this.sc; this.model = cloneSkinned(md.scene); this.model.scale.setScalar(this.sc); this.root.add(this.model); this.B = bones(this.model); this.hip0 = this.B.Hips.position.clone();
    this.model.traverse((ob) => { const m = ob as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const src = m.material as THREE.MeshStandardMaterial;
      if (!o.coat) { // чёрная шерсть Мрака: мягкий отлив по краю и блики от солнца
        if (!furMat) { furMat = new THREE.MeshPhysicalMaterial({ map: src.map, normalMap: src.normalMap, normalScale: new THREE.Vector2(1.3, 1.3), color: new THREE.Color(0.5, 0.5, 0.56), roughness: 0.4, metalness: 0, sheen: 0.55, sheenColor: new THREE.Color(0.3, 0.36, 0.52), sheenRoughness: 0.4, emissiveMap: src.emissiveMap, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0.9, specularIntensity: 1 }); }
        m.material = furMat;
      } else { const mt = src.clone(); mt.map = md.coats[o.coat] ?? src.map; mt.emissiveMap = null; mt.emissive = new THREE.Color(0, 0, 0); mt.roughness = 0.7; m.material = mt; }
    });
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const n of Object.keys(this.wt)) { const c = md.clips.find((x) => x.name === n); if (c) { const a = this.mixer.clipAction(c); a.play(); a.setEffectiveWeight(n === 'Idle' ? 1 : 0); a.time = Math.random() * c.duration; this.act[n] = a; } }
    this.B.Head.add(this.hatG); this.B.Neck.add(this.neckG); this.setWear(o.hat ?? null, o.neck ?? null); this.mixer.update(0);
  }
  setWear(hat: Wear | null, neck: Wear | null) {
    for (const g of [this.hatG, this.neckG]) { g.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry.dispose(); }); g.clear(); }
    if (hat) { const g = new GB(); drawHat(g, hat.shape, hat.col, 0.034); const m = wearMesh(g, this.M); m.position.set(0, 0.012, 0.03); this.hatG.add(m); }
    if (neck) { const g = new GB(); drawNeck(g, neck.shape, neck.col, 0.03, 1); const m = wearMesh(g, this.M); m.rotation.x = 1.1; m.position.set(0, -0.004, 0.012); this.neckG.add(m); }
  }
  update(dt: number, p: Pose) {
    const B = this.B, sp = p.speed, k = Math.min(1, dt * 9), w = this.wt, A = this.act;
    const st = p.state === 'sleep' ? 'sleep' : p.sit ? 'sit' : p.state === 'climb' ? 'climb' : p.state === 'mantle' ? 'climb' : '';
    const air = !p.ground && !st, mv = sp > 0.2 && !st && !air; const v = sp / this.o.s;
    // --- готовые движения ---
    this.look -= dt; if (this.look < 0) { this.lookOn = this.lookOn ? 0 : 1; this.look = this.lookOn ? 5 : 4 + Math.random() * 8; if (this.lookOn && A.LookAround) A.LookAround.time = 0; }
    const run = sstep(3.0, 4.2, v), trot = sstep(1.1, 1.9, v) * (1 - run), walk = 1 - run - trot, atk = p.act > 0 ? 1 : 0;
    const T: Record<string, number> = { Idle: !mv && !air && !this.lookOn ? 1 : 0, LookAround: !mv && !air && this.lookOn ? 1 : 0, Walk: mv ? walk : 0, Trot: mv ? trot : 0, Run: mv ? run : 0, Jump: air ? 1 : 0, Attack: 0 };
    if (atk) { for (const n in T) T[n] *= 0.15; T.Attack = 1; }
    for (const n in w) { w[n] = ease(w[n], T[n], n === 'Jump' || n === 'Attack' ? Math.min(1, dt * 16) : k); A[n]?.setEffectiveWeight(w[n]); }
    if (A.Walk) A.Walk.timeScale = Math.min(2.4, Math.max(0.8, v / 0.5)); if (A.Trot) A.Trot.timeScale = Math.min(2.0, Math.max(0.9, v / 1.5)); if (A.Run) A.Run.timeScale = Math.min(2.3, Math.max(1.2, v / 2.6));
    if (A.Jump) { A.Jump.timeScale = 0; const d = A.Jump.getClip().duration; A.Jump.time = d * (p.vy > 0 ? 0.36 + 0.1 * (1 - Math.min(1, p.vy / 8)) : 0.5 + 0.12 * Math.min(1, -p.vy / 9)); }
    if (A.Attack) { A.Attack.timeScale = 0; A.Attack.time = A.Attack.getClip().duration * (0.3 + 0.25 * (0.5 + 0.5 * Math.sin(p.act * 16))); }
    this.mixer.update(dt);
    // --- позы: сидит, спит, лезет ---
    if (st) { this.st = st; this.ph += dt * (st === 'climb' ? 9 : 0); }
    this.wP = ease(this.wP, st ? 1 : 0, Math.min(1, dt * (st ? 10 : 7))); const wp = this.wP;
    if (wp > 0.002) { const P = this.pose; for (const n in P) delete P[n]; const h = this.hip0; let hy = h.y, hz = h.z, hx = 0;
      if (this.st === 'sit') { const br = Math.sin(p.time * 1.7) * 0.01; hy = 0.085; hz = h.z + 0.02; P.Hips = [-0.92, 0, 0]; P.Spine = [-0.1 + br, 0, 0]; P.Chest = [0.22, 0, 0]; P.Neck = [0.5, 0, 0]; P.Head = [0.38 + br, Math.sin(p.time * 0.45) * 0.3, 0];
        for (const s of ['Left', 'Right']) { P[`Front${s}UpperLeg`] = [0.86, 0, 0]; P[`Front${s}LowerLeg`] = [0.06, 0, 0]; P[`Front${s}Foot`] = [-0.08, 0, 0]; P[`Front${s}Toes`] = [0, 0, 0]; P[`Hind${s}UpperLeg`] = [-0.62, 0, s === 'Left' ? -0.3 : 0.3]; P[`Hind${s}LowerLeg`] = [2.35, 0, 0]; P[`Hind${s}Foot`] = [-1.5, 0, 0]; P[`Hind${s}Toes`] = [0.5, 0, 0]; }
        P.Tail1 = [1.25, 0.5, 0]; P.Tail2 = [0.25, 0.7, 0]; P.Tail3 = [0, 0.7 + Math.sin(p.time * 1.3) * 0.25, 0]; }
      else if (this.st === 'sleep') { const br = Math.sin(p.time * 1.2) * 0.012; hy = 0.058 + br * 0.2; P.Hips = [0.02, 0.5, 0]; P.Spine = [0.05 + br, -0.5, 0]; P.Chest = [0.05, -0.55, 0]; P.Neck = [0.25, -0.55, 0]; P.Head = [0.3, -0.5, 0.2];
        for (const s of ['Left', 'Right']) { P[`Front${s}UpperLeg`] = [-1.25, 0, 0]; P[`Front${s}LowerLeg`] = [2.3, 0, 0]; P[`Front${s}Foot`] = [-1.9, 0, 0]; P[`Front${s}Toes`] = [0, 0, 0]; P[`Hind${s}UpperLeg`] = [-1.3, 0, s === 'Left' ? -0.35 : 0.35]; P[`Hind${s}LowerLeg`] = [2.5, 0, 0]; P[`Hind${s}Foot`] = [-1.45, 0, 0]; P[`Hind${s}Toes`] = [0.3, 0, 0]; }
        P.Tail1 = [0.9, 1.0, 0]; P.Tail2 = [0, 1.1, 0]; P.Tail3 = [0, 1.0, 0]; }
      else { const q = Math.sin(this.ph), c = Math.cos(this.ph); hy = 0.2; hz = h.z - 0.1; P.Hips = [-1.42, 0, 0]; P.Spine = [0.05, 0, q * 0.06]; P.Chest = [0.05, 0, 0]; P.Neck = [0.35, 0, 0]; P.Head = [0.5, 0, 0];
        P.FrontLeftUpperLeg = [-0.9 + q * 0.5, 0, 0]; P.FrontRightUpperLeg = [-0.9 - q * 0.5, 0, 0]; P.FrontLeftLowerLeg = [0.5 - q * 0.3, 0, 0]; P.FrontRightLowerLeg = [0.5 + q * 0.3, 0, 0];
        P.HindLeftUpperLeg = [-0.5 - c * 0.5, 0, 0]; P.HindRightUpperLeg = [-0.5 + c * 0.5, 0, 0]; P.HindLeftLowerLeg = [1.2 + c * 0.4, 0, 0]; P.HindRightLowerLeg = [1.2 - c * 0.4, 0, 0]; P.Tail1 = [0.9, 0, q * 0.3]; P.Tail2 = [0.2, 0, 0]; }
      for (const n in P) { const b = B[n]; if (b) b.quaternion.slerp(qe(P[n][0], P[n][1], P[n][2]), wp); }
      this.hipT.set(hx, hy, hz); B.Hips.position.lerp(this.hipT, wp);
    }
    // хвост живёт сам по себе
    const sw = Math.sin(p.time * (1.5 + Math.min(1, sp / 4) * 3)) * 0.22 * (1 - wp * 0.7);
    B.Tail1.quaternion.multiply(qe(-0.25 * (1 - wp), sw * 0.5, 0)); B.Tail2.quaternion.multiply(qe(-0.2 * (1 - wp), sw, 0)); B.Tail3.quaternion.multiply(qe(-0.25 * (1 - wp), sw * 1.3, 0));
  }
}
