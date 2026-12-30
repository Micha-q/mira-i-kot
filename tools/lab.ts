// Мастерская моделей: только для разработки (npx vite, затем /mira-i-kot/tools/lab.html?show=cars).
// Показывает машины, Миру, Мрака и жителей на ровной площадке, чтобы править их без запуска всей игры.
import * as THREE from 'three';
import { GB } from '../src/gfx/gb';
import { drawCar } from '../src/gfx/cars';
import { CARS, CAR_COLS } from '../src/world/dress';
import { animalRig, miraRig, mrakRig, npcRig, type Pose, type Rig } from '../src/gfx/actors';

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
if (show === 'cars') {
  const g = new GB(), l = new GB();
  CARS.forEach((c, i) => { const x = (i % 4) * 3.2 - 4.8, z = i < 4 ? 2.6 : -3.4; g.at(x, 0, z, num('cyaw', 0.5)); l.like(g); drawCar(g, l, c[0], CAR_COLS[(i * 3 + 1) % CAR_COLS.length]); });
  const a = new THREE.Mesh(g.geo(), opaque); a.castShadow = a.receiveShadow = true; scene.add(a, new THREE.Mesh(l.geo(), lit)); dist = 13; target.set(0, 0.6, 0);
} else if (show === 'car') {
  const g = new GB(), l = new GB(); const c = CARS[num('i', 0)]; g.at(0, 0, 0, 0); l.like(g); drawCar(g, l, c[0], CAR_COLS[num('col', 1)]);
  const a = new THREE.Mesh(g.geo(), opaque); a.castShadow = a.receiveShadow = true; scene.add(a, new THREE.Mesh(l.geo(), lit)); dist = 6;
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
const loop = () => { const now = performance.now(); if (!freeze) step(Math.min(0.05, (now - last) / 1000)); last = now; r.render(scene, cam); (window as any).__lab = true; requestAnimationFrame(loop); };
loop();
