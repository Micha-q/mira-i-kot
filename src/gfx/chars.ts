// Готовые модели героев и жителей со скелетом: Мира, Мрак, люди и коты.
// Движения ходьбы, бега и покоя взяты из готовых наборов; лазание, прыжок, сидение и ношение
// задаются позами костей поверх них, чтобы совпадать с игровой физикой.
import { IDLE_DUR, IdleBrain, SEATED, floorPose, standAdd, type IdleKind, type PoseMap } from './catidle';
import { see } from './see';
import * as THREE from 'three';
import { loadGlb, loadTex } from './ktx';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GB } from './gb';
import { drawHat, drawNeck, type ActorMats, type Pose, type Rig, type Wear } from './actors';

interface HumanModel { scene: THREE.Object3D; clips: THREE.AnimationClip[]; H: number; hipY: number; headC: THREE.Vector3; headR: number; neckR: number }
import { MiraLook } from './look';
import { prepareCat, whiskers, CatMotion, jumpPhase } from './feline';
interface CatModel { scene: THREE.Object3D; clips: THREE.AnimationClip[]; H: number; len: number; coats: Record<string, THREE.Texture> }
const HUMANS = ['mira','mama','papa','gran','gramps','baker','sailor','kid','man','woman','visitor','artist'];
const LIB: { humans: Record<string, HumanModel>; cat: CatModel | null } = { humans: {}, cat: null };
export const hasChar = (k: string) => !!LIB.humans[k];
export const hasCat = () => !!LIB.cat;

const ease = (cur: number, tgt: number, k: number) => cur + (tgt - cur) * k;
/** Плавное догоняние без рывка в начале и в конце: v хранит скорость между кадрами. */
const damp = (cur: number, tgt: number, v: { v: number }, time: number, dt: number) => { if (dt <= 0) return cur; const o = 2 / time, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), c = cur - tgt, t = (v.v + o * c) * dt; v.v = (v.v - o * t) * e; return tgt + (c + t) * e; };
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
  const get = async (f: string) => { try { return await loadGlb(base, `chars/${f}`); } catch { return null; } };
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
    prepareCat(cat.scene);
    const bb = new THREE.Box3().setFromObject(cat.scene); const coats: Record<string, THREE.Texture> = {};
    await Promise.all(['ginger', 'grey', 'white'].map(async (c) => { try { coats[c] = await loadTex(base, `chars/cat_${c}`, 'jpg', false); } catch { /* останется основная масть */ } }));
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
  private md: HumanModel; private hatG = new THREE.Group(); private neckG = new THREE.Group(); private look?: MiraLook;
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
  private ownMaterial(){
    this.model.traverse(o=>{if((o as THREE.SkinnedMesh).isSkinnedMesh)this.look=new MiraLook(o as THREE.SkinnedMesh);});
  }
  setWear(hat:Wear|null,neck:Wear|null,jacket:number|null,w:Record<string,string>={}) {
    for (const g of [this.hatG, this.neckG]) { g.traverse((c) => { if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry.dispose(); }); g.clear(); }
    if (hat) { const g = new GB(); drawHat(g, hat.shape, hat.col, this.md.headR * 1.04); const m = wearMesh(g, this.M); this.hatG.add(m); }
    if (neck) { const g = new GB(); drawNeck(g, neck.shape, neck.col, this.md.neckR, 1); const m = wearMesh(g, this.M); m.position.y = this.md.neckR * 0.2; this.neckG.add(m); }
    this.look?.apply(w,jacket);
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
let furMat: THREE.MeshStandardMaterial | null = null;

/** Кот со скелетом и готовыми движениями: шаг, рысь, бег, удар лапой; сидит, спит и лезет позами костей. */
/** Пропорции Мрака: голова и лапы крупнее, корпус короче, как у подростка-котёнка. Уличные коты остаются взрослыми. */
export const CAT_ADULT={head:1.11/1,wide:1.26,long:1.55,paw:1};
export const CAT_TUNE={head:1.28,wide:1.29,long:1.42,paw:1.2};
export class SkinCat implements Rig {
  root = new THREE.Group(); height: number;
  private model: THREE.Object3D; private B: Record<string, THREE.Bone>; private mixer: THREE.AnimationMixer; private act: Record<string, THREE.AnimationAction> = {};
  private hatG = new THREE.Group(); private neckG = new THREE.Group(); private wt: Record<string, number> = { Idle: 1, LookAround: 0, Eat: 0, Call: 0, Walk: 0, Trot: 0, Run: 0, Attack: 0, Jump: 0 };
  private wP = 0; private st = ''; private brain = new IdleBrain(); private fk: IdleKind = 'sit'; private fkT = 0; private sm: PoseMap = {}; private smV: Record<string, { v: number }[]> = {}; private smHv = [{ v: 0 }, { v: 0 }, { v: 0 }]; private smBase = ''; private smSlow = 0; private wPv = { v: 0 }; private smSt = ''; private smH = new THREE.Vector3(); private add: PoseMap = {}; private lookY = 0; private ph = Math.random() * 6; private hip0: THREE.Vector3; private sc: number;
  private eyelids?:number[];private blink=2.8;
  private motion: CatMotion; private airT=0; private stride=0; private long=1.55;
  private rest: {joint:THREE.Bone;rot:THREE.Quaternion;pos:THREE.Vector3}[]=[];
  private pose: Record<string, [number, number, number]> = {}; private hipT = new THREE.Vector3();
  constructor(private o: CatOpt, private M: ActorMats) {
    const md=LIB.cat!; this.sc=1.03*o.s; this.height=.38*o.s; this.model=cloneSkinned(md.scene);
    const tn=o.coat?CAT_ADULT:CAT_TUNE; this.long=tn.long;
    this.model.scale.set(tn.wide*o.s,this.sc,tn.long*o.s); this.root.add(this.model); this.B=bones(this.model);
    this.B.Head.scale.set(tn.head,tn.head,tn.head*.9); for(const n of ['FrontLeft','FrontRight','HindLeft','HindRight']){this.B[n+'Foot']?.scale.setScalar(tn.paw);} if(!o.coat)whiskers(this.B.Head); this.hip0=this.B.Hips.position.clone(); this.motion=new CatMotion(this.B);
    this.model.traverse((ob) => { const m = ob as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; const src = m.material as THREE.MeshStandardMaterial;
      this.eyelids=m.morphTargetInfluences;
      if (!o.coat) { // чёрная шерсть Мрака: мягкий отлив по краю и блики от солнца
        if (!furMat) {
          furMat = new THREE.MeshStandardMaterial({ map:src.map, normalMap:src.normalMap, normalScale:new THREE.Vector2(.78,.78), roughness:.83, metalness:0, emissiveMap:src.emissiveMap, emissive:0xffffff, emissiveIntensity:.36 });
          furMat.onBeforeCompile = sh => { see(sh);
            sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              float edge = pow(max(0.,1.0-abs(dot(normalize(normal),normalize(vViewPosition)))),2.7);
              totalEmissiveRadiance += vec3(.0026,.0024,.0034)+vec3(.058,.064,.088)*edge;
            `);
          };
        }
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
    const st0 = p.state === 'sleep' ? 'sleep' : p.sit ? 'sit' : p.state === 'climb' ? 'climb' : p.state === 'mantle' ? 'climb' : '';
    const air0 = !p.ground && !st0, calm = sp <= 0.2 && !air0 && (st0 === '' || st0 === 'sit') && p.act <= 0 && !(p.prep! > 0) && p.state !== 'hold';
    // Чем кот занят в покое: выбирает сам, в мастерской задаётся снаружи.
    let ik: IdleKind = this.brain.update(dt, calm, st0 === 'sit', Math.random), it = this.brain.t; if (p.idle !== undefined) { ik = p.idle as IdleKind; it = p.idleT ?? 0; }
    const floor = ik === 'sit' || ik === 'loaf' || ik === 'nap' || SEATED.includes(ik); if (floor) { this.fk = ik; this.fkT = it; } else if (st0 === 'sit') { this.fk = 'sit'; this.fkT = 0; }
    const st = st0 || (floor ? 'sit' : '');
    const air = !p.ground && !st, mv = sp > 0.2 && !st && !air; const v = sp / this.o.s;
    // --- готовые движения ---
    const clip = ik === 'look' ? 'LookAround' : ik === 'sniff' ? 'Eat' : ik === 'meow' ? 'Call' : '';
    const run = sstep(2.05, 2.86, v), trot = sstep(.69, 1.1, v) * (1 - run), walk = 1 - run - trot, atk = p.act > 0 ? 1 : 0;
    const T: Record<string, number> = { Idle: !mv && !air && !clip ? 1 : 0, LookAround: clip === 'LookAround' ? 1 : 0, Eat: clip === 'Eat' ? 1 : 0, Call: clip === 'Call' ? 1 : 0, Walk: mv ? walk : 0, Trot: mv ? trot : 0, Run: mv ? run : 0, Jump: air ? 1 : 0, Attack: 0 };
    if (atk && !air) { for (const n in T) T[n] *= 0.15; T.Attack = 1; }
    // В покое готовые движения перетекают друг в друга за секунду, при старте и в прыжке отвечают сразу.
    const kc = calm && !mv && !air ? Math.min(1, dt * 3.2) : k;
    for (const n in w) { w[n] = ease(w[n], T[n], n === 'Jump' || n === 'Attack' ? Math.min(1, dt * 16) : n === 'Walk' || n === 'Trot' || n === 'Run' ? k : kc); A[n]?.setEffectiveWeight(w[n]); }
    // Дистанция шага из траектории пальцев (в локальных метрах за цикл).
    const metres=this.long*(.187*walk+.338*trot+.585*run);
    if(mv)this.stride=(this.stride+dt*Math.min(5.1,v/metres))%1;
    this.blink-=dt;
    if(this.blink<-.12)this.blink=2.55+Math.random()*4;
    const nap=st0==='sleep'||(st==='sit'&&this.fk==='nap'),doze=st==='sit'&&this.fk==='loaf'?.42+.3*sstep(.55,1,Math.sin(p.time*.7)):0;
    if(this.eyelids)this.eyelids[0]=nap?1:air?0:doze?doze:sstep(0,1,1-Math.abs(this.blink)/.105);
    for(const name of ['Walk','Trot','Run']) { const a=A[name]; if(a){a.timeScale=0;a.time=this.stride*a.getClip().duration;} }
    this.airT=air?this.airT+dt:0;
    if(A.Jump) { A.Jump.timeScale=0; A.Jump.time=jumpPhase(p.vy,p.air??this.airT,p.clearance??2)*A.Jump.getClip().duration; }
    if (clip && A[clip]) { const a = A[clip], d = a.getClip().duration; a.timeScale = 0; a.time = Math.min(d - 0.01, (it / IDLE_DUR[ik]) * d); }
    if (A.Attack) { A.Attack.timeScale = 0; A.Attack.time = A.Attack.getClip().duration * (0.3 + 0.25 * (0.5 + 0.5 * Math.sin(p.act * 16))); }
    // Смеситель может не переписать неизменившуюся кость. Убираем поправки
    // прошлого кадра до смешивания, в том числе во время паузы и в полёте.
    for(const {joint,rot,pos} of this.rest){joint.quaternion.copy(rot);joint.position.copy(pos);}
    this.mixer.update(dt);
    if(!this.rest.length)this.rest=Object.values(B).map(joint=>({joint,rot:joint.quaternion.clone(),pos:joint.position.clone()}));
    else for(const {joint,rot,pos} of this.rest){rot.copy(joint.quaternion);pos.copy(joint.position);}
    // --- позы: сидит, спит, лезет ---
    if (st) { this.st = st; this.ph += dt * (st === 'climb' ? 9 : 0); }
    // Кот садится и встаёт около секунды; если игрок повёл его или он лезет, поза уходит быстро.
    const quick = mv || air || st === 'climb' || this.st === 'climb' || p.prep! > 0 || p.act > 0;
    this.wP = Math.min(1, Math.max(0, damp(this.wP, st ? 1 : 0, this.wPv, quick ? 0.09 : 0.42, dt || 1e3))); if (dt <= 0) this.wP = st ? 1 : 0; const wp = this.wP;
    if (wp > 0.002) { const P = this.pose; for (const n in P) delete P[n]; const h = this.hip0; let hy = h.y, hz = h.z, hx = 0;
      if (this.st !== 'climb') { const f = floorPose(P, this.st === 'sleep' ? 'nap' : this.fk, p.time, this.fkT, h.z); hx = f[0]; hy = f[1]; hz = f[2]; }
      else { const q = Math.sin(this.ph), c = Math.cos(this.ph); hy = 0.2; hz = h.z - 0.1; P.Hips = [-1.42, 0, 0]; P.Spine = [0.05, 0, q * 0.06]; P.Chest = [0.05, 0, 0]; P.Neck = [0.35, 0, 0]; P.Head = [0.5, 0, 0];
        P.FrontLeftUpperLeg = [-0.9 + q * 0.5, 0, 0]; P.FrontRightUpperLeg = [-0.9 - q * 0.5, 0, 0]; P.FrontLeftLowerLeg = [0.5 - q * 0.3, 0, 0]; P.FrontRightLowerLeg = [0.5 + q * 0.3, 0, 0];
        P.HindLeftUpperLeg = [-0.5 - c * 0.5, 0, 0]; P.HindRightUpperLeg = [-0.5 + c * 0.5, 0, 0]; P.HindLeftLowerLeg = [1.2 + c * 0.4, 0, 0]; P.HindRightLowerLeg = [1.2 - c * 0.4, 0, 0]; P.Tail1 = [0.9, 0, q * 0.3]; P.Tail2 = [0.2, 0, 0]; }
      // Позы перетекают одна в другую: сел, лёг буханкой, свернулся.
      // Смена позы (сел, лёг, свернулся) растягивается на секунду с лишним, мелкие движения внутри позы проходят почти без задержки.
      const base = this.st === 'climb' ? 'climb' : this.st === 'sleep' || this.fk === 'nap' ? 'nap' : this.fk === 'loaf' ? 'loaf' : 'sit';
      const S = this.sm, V = this.smV, snap = !(dt > 0) || this.smSt !== this.st || wp < 0.02; this.smSt = this.st;
      if (base !== this.smBase) { if (this.smBase && !snap && base !== 'climb' && this.smBase !== 'climb') this.smSlow = 1; this.smBase = base; } this.smSlow = Math.max(0, this.smSlow - dt / 1.8);
      const tm = 0.12 + 0.42 * sstep(0, 1, this.smSlow);
      for (const n in S) if (!P[n]) { delete S[n]; delete V[n]; }
      for (const n in P) { const t = P[n], c = S[n]; if (!c || snap) { S[n] = [t[0], t[1], t[2]]; V[n] = [{ v: 0 }, { v: 0 }, { v: 0 }]; } else { const v = V[n]; for (let i = 0; i < 3; i++) { c[i] = damp(c[i], t[i], v[i], tm, dt); t[i] = c[i]; } } }
      if (snap) { this.smH.set(hx, hy, hz); for (const v of this.smHv) v.v = 0; } else { this.smH.x = damp(this.smH.x, hx, this.smHv[0], tm, dt); this.smH.y = damp(this.smH.y, hy, this.smHv[1], tm, dt); this.smH.z = damp(this.smH.z, hz, this.smHv[2], tm, dt); } hx = this.smH.x; hy = this.smH.y; hz = this.smH.z;
      for (const n in P) { const b = B[n]; if (b) b.quaternion.slerp(qe(P[n][0], P[n][1], P[n][2]), wp); }
      this.hipT.set(hx, hy, hz); B.Hips.position.lerp(this.hipT, wp);
    }
    // Занятия стоя, взгляд на Миру и раскачка перед прицельным прыжком.
    const Ad = this.add; for (const n in Ad) delete Ad[n]; const free = 1 - wp;
    if (!floor && ik && !clip && !mv && !air) { B.Hips.position.y += standAdd(Ad, ik, it) * free; for (const n in Ad) { const b = B[n], a = Ad[n]; if (b) { b.rotation.x += a[0] * free; b.rotation.y += a[1] * free; b.rotation.z += a[2] * free; } } }
    const busy = ik === 'lick' || ik === 'wash' || ik === 'scratch' || ik === 'shake' || ik === 'nap' || st === 'climb' || nap;
    this.lookY = ease(this.lookY, busy || air || p.look === undefined ? 0 : Math.max(-1.15, Math.min(1.15, p.look)) * (1 - sstep(1.2, 3.4, v)), Math.min(1, dt * 2.6) || 1);
    if (Math.abs(this.lookY) > 0.003) { B.Neck.rotation.y += this.lookY * 0.42; B.Head.rotation.y += this.lookY * 0.5; B.Chest.rotation.y += this.lookY * 0.1; }
    if (p.prep! > 0.95 && !air && !st) { const wg = Math.sin(p.time * 15) * Math.min(1, p.prep! - 0.95); B.Hips.rotation.y += wg * 0.075; B.Hips.rotation.z += wg * 0.04; }
    // Компенсация качания головы, складывание поясницы при выносе задних лап.
    const gait=(1-wp)*(1-w.Attack), phase=this.stride*Math.PI*2;
    const flex=Math.cos(phase+.5)*w.Run*gait;
    B.Hips.rotation.x-=.10*flex;
    B.Spine.rotation.x+=.24*flex;
    B.Chest.rotation.x-=.14*flex;
    B.Neck.rotation.x+=gait*(.14*w.Walk+.19*w.Trot+.24*w.Run)+.078*flex;
    B.Head.rotation.x-=gait*(.105*w.Walk+.14*w.Trot+.18*w.Run)+.069*flex;
    // Немного опускаем плечи и удлиняем вынос передней лапы в галопе.
    for(const side of ['Left','Right']){
      const limb=B['Front'+side+'UpperLeg'];
      limb.rotation.x+=.16*w.Run*gait*Math.sin(phase+2.12+(side==='Right'?.55:0));
      B['Hind'+side+'UpperLeg'].rotation.x+=.1*flex;
    }
    // хвост живёт сам по себе
    this.motion.update(dt,air,p.vy,sp,this.root.rotation.y,wp,this.st==='climb',p.prep,p.clearance,p.air??this.airT);

  }
}
