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
    const pitch=air ? -.16*Math.tanh(vy/6) : .75-.69*run+.065*sw-.38*load+.25*rear;
    B.Tail1.rotation.set(pitch*(1-pose)+(climb?.6:.55)*pose, .12*sw+.25*this.turn+.82*pose,0);
    for(let i=0;i<segments;i++) {
      const t=i/(segments-1), wave=Math.sin(this.phase-i*.42);
      const bend=air ? .035*wave+.09*Math.tanh(vy/5) : (.40-.70*t-.56*smooth((t-.48)/.52))*(1-.87*run)+.045*wave;
      this.tail[i].rotation.set(bend*(1-pose)+pose*(climb?-.02:.06), .065*wave+.052*this.turn+pose*(climb?.02:.22),0);
    }
  }
}
