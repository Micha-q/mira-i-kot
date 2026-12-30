// Мастерская моделей: только для разработки (npx vite, затем /mira-i-kot/tools/lab.html?show=cars).
// Показывает машины, Миру, Мрака и жителей на ровной площадке, чтобы править их без запуска всей игры.
import * as THREE from 'three';
import { GB } from '../src/gfx/gb';
import { drawCar } from '../src/gfx/cars';
import { CARS, CAR_COLS } from '../src/world/dress';
import { animalRig, miraRig, mrakRig, npcRig, type Pose, type Rig } from '../src/gfx/actors';
import { CAT_TUNE, loadChars } from '../src/gfx/chars';
import { KIT, KitBatch, loadKit } from '../src/gfx/kit';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const q = new URLSearchParams(location.search); const show = q.get('show') ?? 'cars'; const num = (k: string, d: number) => (q.has(k) ? +q.get(k)! : d);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(r.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fc4e8);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.5); sun.position.set(6, 10, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.far = 40; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
scene.add(sun, new THREE.HemisphereLight(0xdfeeff, 0x8a8478, 1.2));
const opaque = new THREE.MeshLambertMaterial({ vertexColors: true }); const lit = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc468, emissiveIntensity: 0 });
const M = { body: opaque, cat: opaque, glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
const ground = new GB(); ground.flat(-30, -30, 30, 30, 0, 0x7d8496); for (let i = -30; i < 30; i += 2) ground.flat(i, -0.06, i + 1.2, 0.06, 0.004, 0xf4f1e8);
const gm = new THREE.Mesh(ground.geo(), opaque); gm.receiveShadow = true; scene.add(gm);
const rigs: { rig: Rig; pose: Pose }[] = [];
const pose = (state: string, speed = 0, extra: Partial<Pose> = {}): Pose => ({ state, speed, ground: true, vy: 0, carry: false, act: 0, time: 0, ...extra });
const add = (rig: Rig, x: number, z: number, yaw: number, p: Pose) => { rig.root.position.set(x, 0, z); rig.root.rotation.y = yaw; rig.root.traverse((o) => { o.castShadow = true; }); scene.add(rig.root); rigs.push({ rig, pose: p }); };
let target = new THREE.Vector3(0, 0.8, 0), dist = 9;
let pending = 0; (window as any).__rigs = rigs; (window as any).__THREE = THREE;
if (!q.has('old')) await loadChars('/mira-i-kot/');
if (show === 'glb') {
  const files = (q.get('files') ?? '').split(','); const cols = num('cols', files.length); const gap = num('gap', 1.1); pending = files.length; const info: string[] = [];
  files.forEach((f, i) => new GLTFLoader().load('tmp/' + (f.includes('.') ? f : f + '.glb'), async (gl) => { const o = gl.scene; const bb = new THREE.Box3().setFromObject(o); const sz = bb.getSize(new THREE.Vector3()); const k = (q.has('len') ? 1 / Math.max(sz.x, sz.z) : 1 / sz.y) * num('h', 1); if (q.has('raw')) { o.scale.setScalar(1); } else o.scale.setScalar(k); const c = bb.getCenter(new THREE.Vector3());
    if (q.has('raw')) o.position.set((i % cols - (cols - 1) / 2) * gap, 0, -Math.floor(i / cols) * gap * 1.4); else o.position.set((i % cols - (cols - 1) / 2) * gap - c.x * k, -bb.min.y * k, -Math.floor(i / cols) * gap * 1.4 - c.z * k); const hold = new THREE.Group(); hold.add(o); hold.rotation.y = 0; scene.add(hold); o.traverse((m: any) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    if (q.has('anims')) { const ag = await new GLTFLoader().loadAsync('tmp/' + q.get('anims') + '.glb'); gl.animations = ag.animations; const hip = o.getObjectByName('Hips')!; const sh = ag.scene.getObjectByName('Hips')!; const kk = hip.position.y / sh.position.y; for (const a of gl.animations) for (const t of a.tracks) if (t.name.endsWith('.position')) for (let n = 0; n < t.values.length; n++) t.values[n] *= kk; }
    if (q.has('clip')) { const a = gl.animations.find((x) => x.name === q.get('clip')) ?? gl.animations[+q.get('clip')!]; if (a) { const mx = new THREE.AnimationMixer(o); mx.clipAction(a).play(); mx.setTime(num('t', 0.3) + i * num('dt', 0)); o.traverse((m: any) => { if (m.isSkinnedMesh) m.frustumCulled = false; }); } }
    info.push(f + ' ' + sz.toArray().map((v) => v.toFixed(2)).join('x') + ' anims:' + gl.animations.map((a) => a.name).join('/')); (window as any).__info = info; pending--; }));
  dist = 4; target.set(0, 0.5, -Math.floor((files.length - 1) / cols) * gap * 0.7);
} else if (show === 'kit') {
  await loadKit('/mira-i-kot/'); const all = [...KIT.keys()]; const sel = q.has('sel') ? q.get('sel')!.split(',').flatMap((k) => all.filter((n) => n === k || (k.endsWith('*') && n.startsWith(k.slice(0, -1))))) : all; const cols = num('cols', 8), gap = num('gap', 3); const kb = new KitBatch(); const info: string[] = [];
  sel.forEach((n, i) => { const md = KIT.get(n)!; const k = q.has('fit') ? num('fit', 2) / Math.max(md.size.x, md.size.y, md.size.z) : 1; kb.add(n, (i % cols - (cols - 1) / 2) * gap, 0, -Math.floor(i / cols) * gap, num('ryaw', 0), k); info.push(n + ' ' + md.size.toArray().map((v) => v.toFixed(2)).join('x')); });
  kb.build(scene); (window as any).__info = info; dist = num('dist', 14); target.set(0, 1, -Math.floor((sel.length - 1) / cols) * gap * 0.5);
} else if (show === 'cars') {
  const g = new GB(), l = new GB();
  CARS.forEach((c, i) => { const x = (i % 4) * 3.2 - 4.8, z = i < 4 ? 2.6 : -3.4; g.at(x, 0, z, num('cyaw', 0.5)); l.like(g); drawCar(g, l, c[0], CAR_COLS[(i * 3 + 1) % CAR_COLS.length]); });
  const a = new THREE.Mesh(g.geo(), opaque); a.castShadow = a.receiveShadow = true; scene.add(a, new THREE.Mesh(l.geo(), lit)); dist = 13; target.set(0, 0.6, 0);
} else if (show === 'car') {
  const g = new GB(), l = new GB(); const c = CARS[num('i', 0)]; g.at(0, 0, 0, 0); l.like(g); drawCar(g, l, c[0], CAR_COLS[num('col', 1)]);
  const a = new THREE.Mesh(g.geo(), opaque); a.castShadow = a.receiveShadow = true; scene.add(a, new THREE.Mesh(l.geo(), lit)); dist = 6;
} else if (show === 'poses') {
  const who = q.get('who') ?? 'mira'; const mk = () => (who === 'mira' ? miraRig(M) : who === 'cat' ? mrakRig(M) : who.startsWith('a:') ? animalRig(who.slice(2), num('seed', 1), M) : npcRig(who, num('seed', 3), M)); const gap = num('gap', who === 'mira' ? 1.0 : 0.7);
  const P: Pose[] = [pose('move'), pose('move', num('v1', 1.2)), pose('move', num('v2', 4.6)), pose('move', 0, { sit: true, state: who === 'cat' ? 'move' : 'sit' }), pose('climb', 0, { ground: false, climbV: 1 }), pose('move', 2, { ground: false, vy: 5 }), pose('move', 2, { ground: false, vy: -5 }), pose('move', 0, { carry: true }), pose(who === 'cat' ? 'sleep' : 'hold'), pose('move', 0, { act: 0.2 }), pose('mantle', 0, { ground: false }), pose('move', 0, { wave: true })];
  const sel = q.has('sel') ? q.get('sel')!.split(',').map(Number) : P.map((_, i) => i);
  sel.forEach((pi, i) => add(mk(), (i - (sel.length - 1) / 2) * gap, 0, num('ryaw', 0.5), P[pi])); dist = sel.length * gap * 1.25; target.set(0, who === 'cat' ? 0.2 : 0.65, 0);
  const w = q.get('wear'); if (w) for (const o of rigs) o.rig.setWear?.({ shape: w.split(':')[0], col: 0xe85d4a }, { shape: w.split(':')[1] ?? 'scarf', col: 0x4aa3df }, w.split(':')[2] ? parseInt(w.split(':')[2], 16) : null);
  if(q.has('style'))rigs.forEach(({rig},i)=>rig.setWear?.(null,null,null,{'look.style':String(i%3),'look.length':String((i+1)%3),'look.hair':String(i),'look.shirt':String(i%4),'look.fabric':String(i),'look.shoes':String(i%3),'look.leather':String(i),'look.pants':String(i%4)}));
} else if (show === 'tune') {
  // Кандидаты пропорций Мрака рядом: ?show=tune&c=1.11:1.26:1.55:1,1.24:1.28:1.44:1.16,...
  const cs = (q.get('c') ?? '1.11:1.26:1.55:1').split(',').map((c) => c.split(':').map(Number)), gap = num('gap', 0.62), kind = q.get('idle') ?? '';
  cs.forEach((c, i) => { Object.assign(CAT_TUNE, { head: c[0], wide: c[1], long: c[2], paw: c[3] }); add(mrakRig(M), (i - (cs.length - 1) / 2) * gap, 0, num('ryaw', 0.75), pose('move', num('v', 0), { idle: kind, idleT: 1.5 })); });
  dist = num('dist', 1.6); target.set(0, 0.16, 0);
} else if (show === 'idle') {
  // Занятия Мрака в покое: ?show=idle&t=0.5 (доля от длительности), &sel=lick,wash, &look=0.8
  const kinds = q.has('sel') ? q.get('sel')!.split(',') : ['', 'look', 'sniff', 'meow', 'shake', 'bow', 'arch', 'sit', 'lick', 'wash', 'scratch', 'watch', 'loaf', 'nap']; const cols = num('cols', 7), gap = num('gap', 0.62), D: Record<string, number> = { look: 3.6, sniff: 2.8, meow: 1.7, shake: 1.05, bow: 2.9, arch: 2.6, lick: 3.6, wash: 3.3, scratch: 2.3, watch: 3.1 };
  kinds.forEach((k, i) => add(mrakRig(M), (i % cols - (Math.min(cols, kinds.length) - 1) / 2) * gap, Math.floor(i / cols) * gap * 1.25, num('ryaw', 0.75), pose('move', 0, { idle: k, idleT: (D[k] ?? 1) * num('t', 0.5), time: num('time', 1), look: q.has('look') ? num('look', 0) : undefined })));
  dist = num('dist', 2.9); target.set(0, 0.16, Math.floor((kinds.length - 1) / cols) * gap * 0.6);
} else if (show === 'cat') {
  add(mrakRig(M), -0.9, 0, 0.6, pose('idle')); add(mrakRig(M), 0, 0, Math.PI / 2, pose('walk', 2.2)); add(mrakRig(M), 0.9, 0, -0.5, pose('idle', 0, { sit: true })); add(animalRig('cat2', 1, M), 1.7, 0, 2.4, pose('walk', 5)); add(animalRig('kitten', 2, M), -1.6, 0.3, 1, pose('idle'));
  dist = 2.6; target.set(0, 0.25, 0);
} else if (show === 'mira') {
  add(miraRig(M), -1.2, 0, 0.5, pose('idle')); add(miraRig(M), 0, 0, Math.PI / 2, pose('walk', 3)); add(miraRig(M), 1.2, 0, -2.6, pose('idle')); add(mrakRig(M), 0.5, 0.8, 0.8, pose('idle'));
  dist = 4.2; target.set(0, 0.7, 0);
} else {
  const kinds = ['mama', 'papa', 'baker', 'sailor', 'gran', 'gramps', 'kid', 'woman', 'man', 'kid', 'woman', 'man'];
  kinds.forEach((k, i) => add(npcRig(k, i + 3, M), (i % 6) * 1.1 - 2.75, i < 6 ? 0.8 : -0.8, 0.35, pose(i % 3 === 1 ? 'walk' : 'idle', i % 3 === 1 ? 2.4 : 0)));
  add(miraRig(M), 3.9, 0.8, 0.35, pose('idle')); dist = 7.5; target.set(0.4, 0.9, 0);
}
const cam = new THREE.PerspectiveCamera(num('fov', 40), innerWidth / innerHeight, 0.05, 200);
const yaw = num('yaw', 0.6), pitch = num('pitch', 0.32); dist = num('dist', dist); target.y = num('ty', target.y);
cam.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(target);
let t = 0; const step = (dt: number) => { t += dt; for (const o of rigs) { o.pose.time = t; o.rig.update(dt, o.pose); } };
for (let i = 0; i < num('steps', 90); i++) step(1 / 60);
const freeze = q.has('freeze'); let last = performance.now();
const loop = () => { const now = performance.now(); if (!freeze) step(Math.min(0.05, (now - last) / 1000)); last = now; r.render(scene, cam); if (!pending) (window as any).__lab = true; requestAnimationFrame(loop); };
loop();
