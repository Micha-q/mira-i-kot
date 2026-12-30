import {describe,expect,it} from 'vitest';
import * as T from 'three';
import {choice,choices,swatches,type Feature} from '../../src/core/look';
import {jumpPhase,CatMotion,prepareCat} from '../../src/gfx/feline';
import {packVisible} from '../../src/gfx/kit';

describe('Внешность Миры',()=>{
  it('старые сохранения: тёмные прямые волосы немного ниже плеч',()=>{
    const w={'mira.hat':'cap'};
    expect(choice(w,'style')).toBe(0);
    expect(choice(w,'hair')).toBe(0);
    expect(choices.length[choice(w,'length')+1]).toBe('Чуть ниже плеч');
    for(const value of ['-1','12','NaN','1.5'])expect(choice({'look.length':value},'length')).toBe(1);
  });
  it('каждый вариант сохраняется под своим ключом',()=>{
    for(const f of Object.keys(choices) as Feature[]){
      for(let i=0;i<choices[f].length-1;i++)expect(choice({['look.'+f]:String(i)},f)).toBe(i);
      if(f in swatches)expect(swatches[f as keyof typeof swatches]).toHaveLength(choices[f].length-1);
    }
  });
});
describe('Прыжок и хвост',()=>{
  it('подъём хвоста не тянет вершины таза; моргание меняет только веки',()=>{
    const bones=['Hips','Tail1','Tail2'].map(name=>{const b=new T.Bone();b.name=name;return b;});
    bones[0].add(bones[1]);bones[1].add(bones[2]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute([0,.15,-.10,0,.20,-.17,.024,.288,.178],3));
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,1,2,0,0,1,2,0,0,0,0,0],4));
    geo.setAttribute('skinWeight',new T.Float32BufferAttribute([.3,.4,.3,0,0,.5,.5,0,1,0,0,0],4));
    const mesh=new T.SkinnedMesh(geo);mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones));
    prepareCat(mesh);
    const before=mesh.getVertexPosition(0,new T.Vector3()),tip=mesh.getVertexPosition(1,new T.Vector3());
    bones[1].rotation.x=1.12;mesh.updateMatrixWorld(true);
    expect(before.distanceTo(mesh.getVertexPosition(0,new T.Vector3()))).toBeLessThan(.00001);
    expect(tip.distanceTo(mesh.getVertexPosition(1,new T.Vector3()))).toBeGreaterThan(.02);
    mesh.morphTargetInfluences![0]=1;
    expect(mesh.getVertexPosition(2,new T.Vector3()).y).toBeLessThan(.284);
    expect(before.distanceTo(mesh.getVertexPosition(0,new T.Vector3()))).toBeLessThan(.00001);
  });
  it('переходит от толчка к вытягиванию и готовится к контакту только у опоры',()=>{
    const sequence=[[10.45,.01,.1],[5,.2,1.5],[0,.45,2.3],[-5,.7,1.7],[-8,.8,.65],[-10,.9,.01]];
    const times=sequence.map(([v,t,h])=>jumpPhase(v,t,h));
    expect(times).toEqual([...times].sort((a,b)=>a-b));
    expect(jumpPhase(-9,.6,.1)).toBeGreaterThan(jumpPhase(-9,.6,4));
    expect(jumpPhase(-25,2,0)).toBeLessThan(1);
  });
  it('хвост изгибается, переход через ±π не вызывает рывка',()=>{
    const b:Record<string,T.Bone>={Tail1:new T.Bone()};
    for(let i=0;i<8;i++)b['Plume'+i]=new T.Bone();
    const motion=new CatMotion(b);
    for(let k=0;k<80;k++)motion.update(1/60,false,0,0,Math.PI-.001,0,false);
    const prev=b.Tail1.rotation.y;
    motion.update(1/60,false,0,0,-Math.PI+.001,0,false);
    expect(Math.abs(prev-b.Tail1.rotation.y)).toBeLessThan(.02);
    expect(b.Plume0.rotation.x).toBeGreaterThan(b.Plume7.rotation.x);
  });
});
it('после смены камеры и входа в дом ближняя и дальняя модели не дублируются',()=>{
  const cam=new T.PerspectiveCamera(60,2,.1,200),view=new T.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
  const items=[-4,-41,-136].map(z=>({m:new T.Matrix4().makeTranslation(0,0,z),tint:0xffffff}));
  const meshes=[0,1].map(lod=>{
    const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),3);
    m.userData={lod,pack:{items,ids:new Int32Array(3).fill(-1),radius:1}};return m;
  });
  function visible(inside:boolean){
    return meshes.map(m=>{packVisible(m,cam,view,90,24,inside);return m.count;});
  }
  expect(visible(false)).toEqual([1,1]);
  expect(visible(true)).toEqual([0,0]);
  cam.position.z=-28;cam.updateMatrixWorld();
  view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  expect(visible(false)).toEqual([1,0]);
  expect(meshes[0].instanceMatrix.array[14]).toBe(-41);
});
