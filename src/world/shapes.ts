import type { Solid } from './defs';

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
    size:Size,model='sedan',when?:string){
  const [w,h,l,surf='wood']=size, sin=Math.sin(yaw), cos=Math.cos(yaw);
  const cross=Math.abs(sin)>.707;
  const part=(dx:number,dz:number,base:number,sx:number,sy:number,sz:number,mat=surf)=>{
    out.push({x:x+cos*dx+sin*dz,z:z-sin*dx+cos*dz,y:y+base+sy/2,
      sx:cross?sz:sx,sy,sz:cross?sx:sz,angle:kind==='car'?yaw-Math.round(yaw/(Math.PI/2))*Math.PI/2:undefined,surf:mat,when,vis:'none',g:'w'});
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
    for(const a of [-1,1])part(a*(w/2-.1),0,0,.16,1.85,.25);
    part(0,0,1.79,w,.15,.18);part(0,0,.42,1.1,.09,.42);return;
  }
  if(kind==='carousel'){
    part(0,0,0,w,.17,l);part(0,0,.17,.2,.69,.2);
    for(const a of [-1,1]){
      part(a*.84,0,.17,.09,.61,.94);part(0,a*.84,.17,.94,.61,.09);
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
