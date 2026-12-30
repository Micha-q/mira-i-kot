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
    const offset=mesh.skeleton.bones.length;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if(z<-.128 && y>.16){
        const t=clamp((-z-.128)/.07483), a=t*(segments-1), lo=Math.min(segments-2,Math.floor(a));
        const tip=a-lo;
        const plume=1+.28*smooth(t*4)+.15*Math.sin(Math.PI*t);
        p.setXYZ(i,x*plume,.207+(y-.205+.006*Math.sin(Math.PI*t))*plume,-.128-.034*a);
        j.setXYZW(i,offset+lo,offset+lo+1,0,0);w.setXYZW(i,1-tip,tip,0,0);
      } else if(z>.158 && y>.25){
        const dx=x-Math.sign(x)*.025,dy=y-.282;
        const f=1+.64*smooth(1-Math.hypot(dx,dy)/.026)*smooth((z-.158)/.013);
        p.setXY(i,x+dx*(f-1),y+dy*(f-1));
      }
    }
    mesh.bind(new T.Skeleton([...mesh.skeleton.bones,...chain]));
    g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  });
}

// Одна координата движения на весь прыжок. Вертикальный сдвиг клипа
// не добавляется второй раз к высоте, рассчитанной физикой.
export function jumpPhase(vy:number, seconds:number, clearance:number) {
  if(vy>0) return .29+.21*smooth(1-vy/10.45);
  return .5+.115*smooth(-vy/6)+.145*smooth(1-clearance/1.05)*smooth(seconds/.08);
}
export class CatMotion {
  private tail:T.Bone[];
  private phase=0; private yaw=0; private turn=0; private previousAir=false;
  private touch=1; private impact=0; private lastVy=0;
  constructor(private b:Record<string,T.Bone>) {this.tail=Array.from({length:segments},(_,i)=>b['Plume'+i]);}
  update(dt:number,air:boolean,vy:number,sp:number,yaw:number,pose:number,climb:boolean) {
    const B=this.b;
    if(dt>0){
      const dy=yaw-this.yaw;this.yaw=yaw;
      this.turn+=(Math.max(-1,Math.min(1,Math.atan2(Math.sin(dy),Math.cos(dy))/(dt*5)))-this.turn)*(1-Math.exp(-7*dt));
      this.phase+=dt*(1.68+Math.min(1,sp/4)*3);
      if(!air && this.previousAir){this.touch=0;this.impact=clamp(-this.lastVy/8);}
      this.touch+=dt;this.previousAir=air;this.lastVy=vy;
    }
    const settle=Math.sin(Math.PI*clamp(this.touch/.215))*this.impact*(1-pose);
    if(air) {
      B.Hips.position.y=.2075+.022*clamp(vy/9)-.012*clamp(-vy/9);
      B.Spine.rotateX(-.14*Math.tanh(vy/5));
      B.Neck.rotateX(.19*Math.tanh(vy/5));
      for(const side of ['Left','Right']){
        B['Front'+side+'UpperLeg'].rotateX(-.40*smooth((vy+5)/9));
        B['Hind'+side+'UpperLeg'].rotateX(.35*smooth((vy+2)/10));
      }
    } else if(settle>0) {
      B.Hips.position.y-=.026*settle;
      B.Chest.rotateX(.085*settle);
      for(const side of ['Left','Right']){
        for(const part of ['Front','Hind']){
          const f=part==='Front'?-1:1;
          B[part+side+'UpperLeg'].rotateX(.34*f*settle);
          B[part+side+'LowerLeg'].rotateX(-.62*f*settle);
          B[part+side+'Foot'].rotateX(.28*f*settle);
        }
      }
    }
    const run=smooth(sp/4.6), sw=Math.sin(this.phase);
    const pitch=air ? -.22*Math.tanh(vy/6) : .75-.69*run+.065*sw;
    B.Tail1.rotation.set(pitch*(1-pose)+(climb?.6:.55)*pose, .12*sw+.25*this.turn+.82*pose,0);
    for(let i=0;i<segments;i++) {
      const t=i/(segments-1), wave=Math.sin(this.phase-i*.42);
      const bend=air ? .035*wave+.09*Math.tanh(vy/5) : (.40-.70*t-.56*smooth((t-.48)/.52))*(1-.87*run)+.045*wave;
      this.tail[i].rotation.set(bend*(1-pose)+pose*(climb?-.02:.06), .065*wave+.052*this.turn+pose*(climb?.02:.22),0);
    }
  }
}
