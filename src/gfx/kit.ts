// Готовые модели с текстурами (свободные, CC0): машины, уличная мебель, дома-вставки, деревья, кусты, цветы.
// Все лежат в одном файле public/kit.glb (его собирают tools/assets/kit_build.py и kit_pack.py по списку assets/kit.json).
// Видимые копии одной детали собираются в один буфер на район.
import { see } from './see';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { distantTree, hasGarden, loadGarden } from './garden';

export interface KitPart { geo: THREE.BufferGeometry; mat: THREE.MeshLambertMaterial }
export interface KitModel { parts: KitPart[]; size: THREE.Vector3; lod?: KitPart[] }
export const KIT = new Map<string, KitModel>();
const LEAFY = /^(tree|pine|qbush)/;
/** Мелкая зелень теней не отбрасывает: их всё равно не видно, а рисовать дорого. */
const NOSHADOW = /^(grass|flower|clover|fern|plant)/;

/** Листва из плоских карточек: нормали разворачиваются от середины кроны, тогда крона освещается как объём, а не как набор листов. */
function puff(geo: THREE.BufferGeometry, k: number) {
  geo.computeBoundingBox(); const c = geo.boundingBox!.getCenter(new THREE.Vector3()); const sz = geo.boundingBox!.getSize(new THREE.Vector3()); const p = geo.getAttribute('position'); const n = new Float32Array(p.count * 3); const old = geo.getAttribute('normal'); const v = new THREE.Vector3(), o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.set((p.getX(i) - c.x) / sz.x, (p.getY(i) - c.y) / sz.y + 0.18, (p.getZ(i) - c.z) / sz.z).normalize(); o.set(old.getX(i), old.getY(i), old.getZ(i)).normalize(); v.lerp(o, 1 - k).normalize(); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z; }
  geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
}

/** Мелкая зернистость на стенах готовых домов: вблизи их текстуры размыты, зерно возвращает ощущение материала. */
function grain(mat: THREE.MeshLambertMaterial) {
  if(!GRAIN){
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const im = x.createImageData(128, 128); let sd = 7;
  for (let i = 0; i < 128 * 128; i++) { sd = (sd * 1103515245 + 12345) & 0x7fffffff; const row = Math.floor(i / 128), colm = i % 128; const v = 128 + ((sd >> 8) % 72) - 36 + (row % 3 === 0 ? -8 : 0) + (colm % 5 === 0 ? -6 : 0); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; GRAIN ??= t;
  }
  mat.onBeforeCompile = (sh) => { see(sh);
    sh.uniforms.uGrain = { value: GRAIN };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW; varying vec3 vKN;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n vKW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vKN = mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal;\n#else\n vKW = (modelMatrix * vec4(transformed, 1.0)).xyz; vKN = mat3(modelMatrix) * objectNormal;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGrain; varying vec3 vKW; varying vec3 vKN;').replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 an = abs(normalize(vKN)); vec2 guv = an.y > 0.7 ? vKW.xz : (an.x > an.z ? vKW.zy : vKW.xy); float gk = texture2D(uGrain, guv * 0.42).r; float gf = texture2D(uGrain, guv * 2.3).r; diffuseColor.rgb *= 0.86 + 0.2 * gk + 0.1 * gf; }');
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 side=abs(normalize(vKN));
      vec2 wall=vec2(side.x>side.z?vKW.z:vKW.x,vKW.y);
      vec2 cell=wall*vec2(2.35,6.4);
      float fade=1.-smoothstep(.28,1.1,fwidth(cell.y));
      cell.x+=mod(floor(cell.y),2.)*.5;
      vec2 joint=abs(fract(cell)-.5);
      float mortar=smoothstep(.435,.485,max(joint.x,joint.y));
      float brick=fract(sin(dot(floor(cell),vec2(7.31,38.14)))*1597.);
      float amount=(1.-smoothstep(.06,.34,side.y))*fade;
      diffuseColor.rgb*=1.+amount*((brick-.5)*.094-.11*mortar);
      diffuseColor.rgb*=.7+.3*smoothstep(.0,1.4,vKW.y);
      diffuseColor.rgb+=vec3(.036,.028,.018)*amount*mortar;
    `);
  };
}
let GRAIN: THREE.Texture | null = null;

export async function loadKit(base: string): Promise<void> {
  if (KIT.size) return;
  const plants=loadGarden(base).catch(()=>{ /* сохраняем полноценные модели при ошибке */ });
  const gl = await new GLTFLoader().loadAsync(base + 'kit.glb'); const mats = new Map<THREE.Material, THREE.MeshLambertMaterial>(); const lods = new Map<string, KitPart[]>();
  for (const o of gl.scene.children) {
    const parts: KitPart[] = []; const box = new THREE.Box3();
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const m = c as THREE.Mesh; if (!m.isMesh) return; const src = m.material as THREE.MeshStandardMaterial; const geo = m.geometry; geo.applyMatrix4(m.matrixWorld);
      const leaf = !!src.alphaTest || src.transparent; const key = src;
      let mat = mats.get(key);
      if (!mat) {
        mat = new THREE.MeshLambertMaterial({ map: src.map, color: src.color, side: leaf || src.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.5 : 0 });
        if (mat.map) { mat.map.anisotropy = 4; mat.map.colorSpace = THREE.SRGBColorSpace; }
        if (o.name.startsWith('house')) grain(mat);
        if(o.name.startsWith('car_')){
          // Небесный рефлекс на эмали и остеклении без второго рендера.
          mat.onBeforeCompile=sh=>{ see(sh);
            sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>
              varying float localHeight;`).replace('#include <begin_vertex>',`#include <begin_vertex>
              localHeight=position.y;`);
            sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
              varying float localHeight;`).replace('#include <opaque_fragment>',`
              vec3 eye=normalize(vViewPosition);
              vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
              float fres=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
              float sky=smoothstep(-.08,.48,ray.y);
              vec3 reflected=mix(vec3(.095,.12,.16),vec3(.5,.72,.92),sky);
              float windowMask=smoothstep(.61,.96,localHeight)*(1.-smoothstep(.04,.20,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b))));
              float band=1.-smoothstep(.0,.065,abs(ray.y-.22));
              outgoingLight=mix(outgoingLight,reflected,(.035+.16*fres+.23*windowMask)*smoothstep(.28,.75,localHeight));
              outgoingLight+=vec3(.075,.085,.1)*band*(.35+windowMask);
              #include <opaque_fragment>`);
          };
        }

        if (leaf && LEAFY.test(o.name)) mat.onBeforeCompile=sh=>{ see(sh);
          sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
            vec3 leaf=diffuseColor.rgb;
            diffuseColor.rgb=mix(leaf,vec3(.16,.36,.09)*(.64+leaf.g),.55);
          `);
          sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
            normal=normalize(normal*faceDirection+mat3(viewMatrix)*vec3(.0,.42,.0));
          `);
        };
        mats.set(key, mat);
      }
      if (leaf && LEAFY.test(o.name)) { puff(geo, o.name.endsWith('@1') ? 1 : 0.85); if (!(mat as any).lifted) { mat.color.multiplyScalar(1.45); (mat as any).lifted = true; } }
      geo.computeBoundingBox(); geo.computeBoundingSphere(); box.union(geo.boundingBox!); parts.push({ geo, mat });
    });
    if (!parts.length) continue;
    if (o.name.endsWith('@1')) lods.set(o.name.slice(0, -2), parts); else KIT.set(o.name, { parts, size: box.getSize(new THREE.Vector3()) });
  }
  await plants;
  for (const [n, parts] of lods) { const md = KIT.get(n); if (md) {
    const tree=['tree0','tree1','tree3','tree4'].indexOf(n);
    md.lod=hasGarden()&&tree!==-1?[distantTree(tree,Math.max(md.size.x,md.size.z),md.size.y)]:parts;
  } }
}
export const kitHas = (name: string): boolean => KIT.has(name);
/** Одна модель отдельным предметом (для вещей, которые появляются и пропадают по сюжету). */
export function kitObject(name: string): THREE.Group {
  const g = new THREE.Group(); const md = KIT.get(name); if (!md) return g;
  for (const p of md.parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  return g;
}

interface Item { m: THREE.Matrix4; tint: number }
/** Накопитель расстановки: add(...) много раз, потом build(...) — и на сцене появляются готовые модели. */
export class KitBatch {
  private items = new Map<string, Item[]>(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private p = new THREE.Vector3();
  /** Поставить модель: основание в точке (x, y, z), поворот вокруг вертикали, масштаб (общий или по осям). */
  add(name: string, x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx, sz = sx, tint = 0xffffff): boolean {
    if (!KIT.has(name)) return false;
    const key = name; let a = this.items.get(key); if (!a) { a = []; this.items.set(key, a); }
    this.e.set(0, yaw, 0); this.q.setFromEuler(this.e); a.push({ m: new THREE.Matrix4().compose(this.p.set(x, y, z), this.q, this.s.set(sx, sy, sz)), tint }); return true;
  }
  build(group: THREE.Object3D, tileKind = 1): THREE.InstancedMesh[] {
    const out: THREE.InstancedMesh[] = []; const col = new THREE.Color();
    for (const [key, a] of this.items) {
      const name = key; const md = KIT.get(name)!; const tinted = a.some((i) => i.tint !== 0xffffff); const cast = !NOSHADOW.test(name);
      const radius=.53*md.size.length();
      const mk = (parts: KitPart[], lod: number | undefined) => { for (const part of parts) {
        const im = new THREE.InstancedMesh(part.geo, part.mat, a.length); a.forEach((it, i) => { im.setMatrixAt(i, it.m); if (tinted) im.setColorAt(i, col.setHex(it.tint)); });
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.name=name;
        im.userData.pack={items:a,ids:new Int32Array(a.length).fill(-1),radius};
        im.instanceMatrix.needsUpdate = true; im.castShadow = cast && lod !== 1; im.receiveShadow = true; im.computeBoundingSphere(); im.userData.tile = tileKind; im.userData.bs = im.boundingSphere; if (lod !== undefined) im.userData.lod = lod; if (lod === 1) im.visible = false; group.add(im); out.push(im);
      } };
      if (md.lod) { mk(md.parts, 0); mk(md.lod, 1); } else mk(md.parts, undefined);
    }
    this.items.clear(); return out;
  }
}

// Уплотняем только видимую часть буфера; геометрия и материалы не пересоздаются.
const tint=new THREE.Color(),sphere=new THREE.Sphere();
export function packVisible(mesh:THREE.InstancedMesh,cam:THREE.Camera,view:THREE.Frustum,limit:number,detail:number,indoor:boolean) {
  const {items,ids,radius}=mesh.userData.pack as {items:Item[];ids:Int32Array;radius:number};
  const lod=mesh.userData.lod,near=mesh.userData.tile===3;
  const range=near?Math.min(34,limit*.31):limit;
  const edge=mesh.name.startsWith('tree')?detail*1.28:detail;
  let n=0,changed=false;
  if(!indoor)for(let i=0;i<items.length;i++){
    const item=items[i],e=item.m.elements,x=e[12],y=e[13],z=e[14];
    const ds=(x-cam.position.x)**2+(z-cam.position.z)**2;
    if(ds>(range+radius)**2 || (lod===0&&ds>(edge+radius)**2) || (lod===1&&ds<=(edge+radius)**2))continue;
    if(ds>(18+radius)**2){
      sphere.center.set(x,y+radius*.5,z);sphere.radius=radius*1.5+2;
      if(!view.intersectsSphere(sphere))continue;
    }
    if(ids[n]!==i){
      mesh.setMatrixAt(n,item.m);if(mesh.instanceColor)mesh.setColorAt(n,tint.setHex(item.tint));
      ids[n]=i;changed=true;
    }
    n++;
  }
  if(changed){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  mesh.count=n;mesh.visible=n>0;
}
