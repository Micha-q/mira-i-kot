import type { Solid } from './defs';
import { groupItems } from './groups';

type Size = [number,number,number,string?];
// Локальная ось Z направлена к капоту. Высоты сняты по продольным
// сечениям игровых сеток; кузов не заполняет воздух над капотом.
const profiles: Record<string,number[]> = {
  kei:[.85,.98,1,1,1,.98,.9,.74,.62,.56],
  hatch:[.84,.97,1,1,1,.98,.87,.69,.61,.56],
  retro:[.9,.95,.99,1,1,1,.97,.85,.71,.57],
  sedan:[.71,.8,.93,1,1,.97,.84,.7,.64,.58],
  taxi:[.62,.67,.82,.91,1,.91,.81,.66,.6,.54],
  truck:[.71,.71,.71,.99,1,.96,.96,.81,.73,.69],
  van:[.98,1,1,1,1,1,.99,.88,.62,.51],
  wagon:[.9,.96,.99,1,1,.98,.84,.65,.64,.61]
};

export function addShape(out:Solid[],kind:string,x:number,y:number,z:number,yaw:number,
    size:Size,model='sedan',when?:string,v=0){
  const [w,h,l,surf='wood']=size, sin=Math.sin(yaw), cos=Math.cos(yaw);
  const cross=Math.abs(sin)>.707;
  const part=(dx:number,dz:number,base:number,sx:number,sy:number,sz:number,mat=surf)=>{
    out.push({x:x+cos*dx+sin*dz,z:z-sin*dx+cos*dz,y:y+base+sy/2,
      sx:cross?sz:sx,sy,sz:cross?sx:sz,angle:kind==='car'||kind==='grp'?(yaw-Math.round(yaw/(Math.PI/2))*Math.PI/2||undefined):undefined,surf:mat,when,vis:'none',g:'w'});
  };
  if(kind==='car'){
    const a=profiles[model]??profiles.sedan;
    for(let i=0;i<a.length;){
      let j=i+1;while(j<a.length && a[i]===a[j])j++;
      part(0,l*((i+j)/20-.5),0,w*(a[i]>.91?.9:.98),h*a[i],l*(j-i)/10);
      i=j;
    }
    return;
  }
  if(kind==='grp'){
    // Каждый предмет группы твёрдый. Совсем низкие (банка, кости, миска) остаются под лапами как неровность.
    for(const it of groupItems(v)){ if(it.sy<.06)continue; part(it.x,it.z,it.y,it.sx,it.sy,it.sz,/sack|grain|trash|paper|box|parcel/.test(it.m)?'cloth':/bucket|tin|can|kick|bowl/.test(it.m)?'metal':'wood'); }
    return;
  }
  if(kind==='crates'){
    // Штабель из одного–трёх ящиков, как его рисует src/gfx/decor.ts.
    const n=1+(v%3),unit=v%2?.8:.7; let top=0;
    for(let i=0;i<n;i++){const k=i?.82:1;part(0,0,top,w*k,unit*k,l*k);top+=unit*k;if(top>1.5)break;}
    return;
  }
  if(kind==='bench'){
    part(0,.025,0,w,h,l);
    part(0,-l*.43,h,w,.46,.105);return;
  }
  if(kind==='cafe'){
    part(0,0,0,1.14,.76,1.14);
    part(0,0,.76,.075,1.64,.075,'metal');
    part(0,0,1.98,2.04,.12,2.04,'cloth');
    part(0,0,2.10,1.18,.18,1.18,'cloth');return;
  }
  if(kind==='slide'){
    // Высота настила внутри бортов, а не высота поручней.
    part(0,-l/4,0,w,1.38,l/2);
    for(const a of [-1,1])part(a*.51,-l/4,1.38,.13,.82,l/2);
    const steps=[1.15,.93,.72,.53,.35,.26,.2];
    steps.forEach((top,i)=>part(0,(i+.5)*l/14,0,w,top,l/14));
    return;
  }
  if(kind==='swing'){
    // Сняты с модели набора: перекладина, две наклонные опоры слева, сиденья, башенка с бортами и горка.
    part(-.2,0,1.76,2.8,.18,.2);
    for(const [z0,z1,y0,y1] of [[-1.1,-.7,0,.7],[-.75,-.35,.6,1.3],[-.4,0,1.2,1.9],[.5,.8,0,.7],[.25,.55,.6,1.3],[0,.3,1.2,1.9]])part(-1.3,(z0+z1)/2,y0,.2,y1-y0,z1-z0);
    part(-.5,.09,.42,1.2,.09,.34);
    part(.7,-.2,0,1,1,1.6);
    for(const a of [.3,1.1])part(a,-.2,1,.2,.78,1.6);
    [.9,.78,.62,.42,.25,.12].forEach((top,i)=>part(.7,.7+i*.2,0,.6,top,.2));
    return;
  }
  if(kind==='sandbox'){
    // Песок ниже бортов: борт шириной 0,7 м, на углу ведёрко.
    part(0,0,0,w,.4,l);
    for(const a of [-1,1]){part(a*1.35,0,.4,.7,.28,l);part(0,a*1.35,.4,2,.28,.7);}
    part(-1.33,.86,.68,.5,.3,.46);
    return;
  }
  if(kind==='carousel'){
    // Круг, столбик, крестовина и ограждение по окружности.
    part(0,0,0,w,.17,l);part(0,0,.17,.24,.69,.24);
    part(0,0,.62,2.3,.18,.12);part(0,0,.62,.12,.18,2.3);
    for(const a of [-1,1]){
      part(a*1.1,0,.17,.12,.63,.9);part(0,a*1.1,.17,.9,.63,.12);
      for(const c of [-1,1])part(a*.8,c*.8,.17,.34,.63,.34);
    }
    return;
  }
  if(kind==='gear'){
    part(0,0,-.125,2.16,.25,2.16);
    part(0,0,-.15,.7,.30,.7);return;
  }
  if(kind==='bell'){
    // Полая нижняя часть оставляет коту доступ к языку колокола.
    part(0,0,-.68,1.35,.86,1.35);part(0,0,.18,.75,.21,.75);return;
  }
  if(kind==='fountain'){
    part(0,0,h,1.55,1.53,1.55);
    part(0,0,h+1.53,.55,2.17,.55);
  }
  if(kind==='laundry'){part(0,0,2.36,3.6,.06,.06);return;}
  part(0,0,0,w,h,l);
}
