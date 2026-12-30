import * as T from 'three';

const clamp = (x: number) => Math.min(1, Math.max(0,x));
const smooth = (x: number) => { const q=clamp(x); return q*q*(3-2*q); };
const segments = 8;

// Расширяем именно хвост исходной сетки, не растягивая таз, лапы и UV мордочки.
// Веса двух соседних суставов дают плавную дугу даже на быстрых поворотах.
export function prepareCat(scene:T.Object3D) {
  const base=scene.getObjectByName('Tail1')!;
  const chain:T.Bone[]=[];
  for(let k=0;k<segments;k++){
    const joint=new T.Bone(); joint.name='Plume'+k;
    joint.position.set(0,k?0:-.006,k?-.034:-.016);
    (chain[k-1]??base).add(joint); chain.push(joint);
  }
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{
    const mesh=o as T.SkinnedMesh;if(!mesh.isSkinnedMesh)return;
    const g=mesh.geometry, p=g.getAttribute('position'), j=g.getAttribute('skinIndex'), w=g.getAttribute('skinWeight');
    const joints=mesh.skeleton.bones,offset=joints.length;
    const hip=joints.findIndex(o=>o.name==='Hips');
    const root=joints.findIndex(o=>o.name==='Tail1');
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      // В исходном риге Tail2 влияет даже на внутреннюю часть бёдер.
      // На переходе к крестцу плавно отдаём вес тазу.
      const tailMix=smooth((-z-.106)/.022)*smooth((y-.17)/.018);
      if(z>=-.128 || y<=.16){
        for(let k=0;k<4;k++){
          const id=j.getComponent(i,k);
          if(!joints[id]?.name.startsWith('Tail'))continue;
          j.setComponent(i,k,hip);
        }
        if(tailMix>0) {
          j.setXYZW(i,hip,root,0,0);w.setXYZW(i,1-tailMix,tailMix,0,0);
        }
      }
      if(z<-.128 && y>.16){
        const raw=clamp((-z-.128)/.07483), t=raw+.065*smooth((raw-.48)/.39)*(1-smooth((raw-.87)/.13)), a=t*(segments-1), lo=Math.min(segments-2,Math.floor(a));
        const tip=a-lo;
        const plume=1+.03*Math.sin(Math.PI*t)+.04*smooth((t-.67)/.33);
        p.setXYZ(i,x*plume,.207+(y-.205+.006*Math.sin(Math.PI*t))*plume,-.128-.034*a);
        j.setXYZW(i,offset+lo,offset+lo+1,0,0);w.setXYZW(i,1-tip,tip,0,0);
      } else if(z>.158 && y>.25){
        const dx=x-Math.sign(x)*.025,dy=y-.282;
        const f=1+.08*smooth(1-Math.hypot(dx,dy)/.026)*smooth((z-.158)/.013);
        p.setXY(i,x+dx*(f-1),y+dy*(f-1));
      }
    }
    // Локальная морф-цель: веки сдвигаются навстречу, не сплющивая голову.
    const closed=p.clone();
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)), y=p.getY(i), z=p.getZ(i);
      const h=.282+.115*(x-.024), dx=x-.024;
      const k=smooth((z-.159)/.014)*smooth((.023-Math.abs(dx))/.011)*smooth((.024-Math.abs(y-h))/.012);
      closed.setY(i,y+(h-y)*k*.99);
    }
    g.morphAttributes.position=[closed as T.BufferAttribute];mesh.updateMorphTargets();
    mesh.bind(new T.Skeleton([...mesh.skeleton.bones,...chain]));
    g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  });
}

// Вибриссы в локальных координатах Head. Ленты сужаются к кончикам.
export function whiskers(head:T.Bone){
  const points:number[]=[];
  for(const s of [-1,1])for(let i=0;i<6;i++){
    const v=(t:number,j:number)=>[s*(.012+t*(.063-.003*Math.abs(i-3))),.038+i*.0018+(i-2)*.005*t-.009*t*t+j*.00036*(1-t*.94),.075+.012*t-.032*t*t+.002*Math.sin(i*8)];
    for(let q=0;q<5;q++){
      const a=q/5,b=(q+1)/5;
      points.push(...v(a,1),...v(a,-1),...v(b,-1),...v(a,1),...v(b,-1),...v(b,1));
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  head.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x847d77,side:T.DoubleSide})));
}

// Одна координата движения на весь прыжок. Вертикальный сдвиг клипа
// не добавляется второй раз к высоте, рассчитанной физикой.
export function jumpPhase(vy:number, seconds:number, clearance:number) {
  if(vy>0) return .29+.21*smooth(1-vy/8.65);
  return .5+.115*smooth(-vy/6)+.145*smooth(1-clearance/1.05)*smooth(seconds/.08);
}
export class CatMotion {
  private tail:T.Bone[];
  private phase=0; private yaw=0; private turn=0; private previousAir=false;
  private touch=1; private impact=0; private lastVy=0;
  constructor(private b:Record<string,T.Bone>) {this.tail=Array.from({length:segments},(_,i)=>b['Plume'+i]);}
  update(dt:number,air:boolean,vy:number,sp:number,yaw:number,pose:number,climb:boolean,prep=0,clearance=2,seconds=0) {
    const B=this.b;
    if(dt>0){
      const dy=yaw-this.yaw;this.yaw=yaw;
      this.turn+=(Math.max(-1,Math.min(1,Math.atan2(Math.sin(dy),Math.cos(dy))/(dt*5)))-this.turn)*(1-Math.exp(-7*dt));
      this.phase+=dt*(1.68+Math.min(1,sp/4)*3);
      if(!air && this.previousAir){this.touch=0;this.impact=clamp(-this.lastVy/8);}
      this.touch+=dt;this.previousAir=air;this.lastVy=vy;
    }
    // Координаты кошки: +Z вперёд. Углы бедра и плеча задаются в мире,
    // затем вычитаем поворот родительской кости. Пальцы не вращаются с локтем.
    const load=smooth(prep*1.6), t=this.touch;
    const fore=Math.sin(Math.PI*clamp(t/.155))*this.impact;
    const rear=Math.sin(Math.PI*clamp((t-.052)/.165))*this.impact;
    const press=Math.max(load,fore,rear)*(1-pose);
    const rise=smooth(vy/9), descent=smooth(-vy/7);
    const reach=smooth(1-clearance/Math.max(.28,-vy*.19))*smooth(-vy/3);
    const launch=rise*(1-smooth(seconds/.24));
    const extend=smooth(sp/4);
    const weight=air?(1-pose)*smooth(seconds/.066+.25):Math.min(1,press*2.4);
    if(weight>.001){
      const turn=(name:string,x:number,z=0)=>{
        const j=B[name]; if(!j)return;
        j.rotation.set(j.rotation.x+(x-j.rotation.x)*weight,j.rotation.y*(1-weight),j.rotation.z+(z-j.rotation.z)*weight);
      };
      const chest=air?-.62*rise+.41*descent+.08*reach:.24*(fore-rear)-.14*load;
      const pelvis=air?-.68*rise+.31*descent:-.26*load+.16*(fore-rear);
      const curl=air?.19*(1-rise)*(1-reach):.16*press;
      turn('Hips',pelvis);turn('Spine',chest-pelvis-curl);turn('Chest',curl);
      turn('Neck',-.7*chest-.08);turn('Head',-.3*chest+.08+.12*descent);
      const py=air?.213+.064*descent-.014*launch:.208-.059*load-.058*rear-.009*fore;
      B.Hips.position.y+=(py-B.Hips.position.y)*weight;
      B.Hips.position.z+=(-.064-.023*load-B.Hips.position.z)*weight;
      for(const side of ['Left','Right']){
        const bias=side==='Left'?1:-1;
        const tuck=(1-reach)*(1-launch);
        const f=air?-.51-.71*extend-.17*launch+.89*descent+.075*bias:.95*Math.max(load,fore);
        const elbow=air?.12+.23*tuck-.38*reach:-1.58*Math.max(load,fore);
        const wrist=air?.22*tuck-.18*reach:.63*Math.max(load,fore);
        turn('Front'+side+'UpperLeg',f-chest,bias*(.045+.055*reach));
        turn('Front'+side+'LowerLeg',elbow);
        turn('Front'+side+'Foot',wrist); turn('Front'+side+'Toes',-f-elbow-wrist-.25*tuck);
        const fold=air?smooth(seconds/.34)*(1-.46*reach):Math.max(load,rear);
        const thigh=air?.95*launch+.66*extend-.96*fold:-.94*fold;
        const knee=air?-.44*launch+.62*fold:.84*fold;
        const ankle=air?.46*launch-.42*fold:-.38*fold;
        turn('Hind'+side+'UpperLeg',thigh-pelvis,bias*.085);
        turn('Hind'+side+'LowerLeg',knee);turn('Hind'+side+'Foot',ankle);
        turn('Hind'+side+'Toes',-thigh-knee-ankle+.54*launch);
      }
    }
    const run=smooth(sp/4.6), sw=Math.sin(this.phase);
    const pitch=air ? -.16*Math.tanh(vy/6) : .98-1.02*run+.048*sw-.38*load+.25*rear;
    B.Tail1.rotation.set(pitch*(1-pose)+(climb?.6:.55)*pose, .12*sw+.25*this.turn+.82*pose,0);
    for(let i=0;i<segments;i++) {
      const t=i/(segments-1), wave=Math.sin(this.phase-i*.42);
      const bend=air ? .035*wave+.09*Math.tanh(vy/5) : (.25-.3*t-.37*smooth((t-.62)/.38))*(1-.91*run)+.032*wave;
      this.tail[i].rotation.set(bend*(1-pose)+pose*(climb?-.02:.06), .065*wave+.052*this.turn+pose*(climb?.02:.22),0);
    }
  }
}
