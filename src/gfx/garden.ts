import { see } from './see';
import * as T from 'three';
import type {District} from '../world/defs';
import {rng} from '../world/layout';
import {CARS} from '../world/dress';

// Пучки настоящих растений сняты один раз в tools/assets/meadow.mjs.
// Два-три пересекающихся слоя на пучок. Поворот камеры не поворачивает траву.
let sheet:T.Texture|undefined;
export const wind={value:0};
export async function loadGarden(base:string){
  sheet=await new T.TextureLoader().loadAsync(base+'meadow.webp');
  sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=2;
}
export function hasGarden(){return !!sheet;}
function foliageMaterial(){
  const m=new T.MeshLambertMaterial({map:sheet,side:T.DoubleSide,alphaTest:.48,vertexColors:true});
  m.alphaToCoverage=true;
  m.onBeforeCompile=s=>{ see(s);
    s.uniforms.breeze=wind;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float breeze;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.x+=min(position.y,.45)*.075*(sin(position.z*2.+breeze*1.6)+.4*sin(position.x*1.4+breeze*2.3));
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(.1,1.,.15));`)
      .replace('#include <map_fragment>',`#include <map_fragment>
       vec3 fg=diffuseColor.rgb;
       if(fg.g>fg.r*.87 && fg.g>fg.b) diffuseColor.rgb=mix(fg,vec3(.25,.56,.15)*(.45+fg.g),.69);
       else diffuseColor.rgb=mix(fg,vec3(.66,.55,.43),.10);
      `);
  };
  return m;
}

export function distantTree(index:number,w:number,h:number){
  const p:number[]=[],uv:number[]=[],norm:number[]=[],ix:number[]=[];
  for(let n=0;n<2;n++){
    const x=n?0:w*.55,z=n?w*.55:0,u=index*.25;
    p.push(-x,-.04*h,-z,x,-.04*h,z,x,h*1.04,z,-x,h*1.04,-z);
    uv.push(u+.002,.002,u+.248,.002,u+.248,.248,u+.002,.248);
    for(let k=0;k<4;k++)norm.push(0,1,0);
    const a=4*n;ix.push(a,a+1,a+2,a,a+2,a+3);
  }
  const g=new T.BufferGeometry();g.setIndex(ix);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
  const mat=new T.MeshLambertMaterial({map:sheet,side:T.DoubleSide,alphaTest:.33,color:0xddebc9});
  mat.onBeforeCompile=s=>{ see(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));');};
  return {geo:g,mat};
}

export function garden(group:T.Group,d:District){
  if(!sheet)return;
  const chunks=new Map<number,{p:number[],uv:number[],col:number[],ix:number[]}>();
  const r=rng(d.def.seed*127+672);
  function tuft(x:number,z:number,tile:number,width:number,h:number,angle:number,layers=2){
    const id=Math.floor(x/22)*1000+Math.floor(z/22);
    if(!chunks.has(id))chunks.set(id,{p:[],uv:[],col:[],ix:[]});
    const {p,uv,col,ix}=chunks.get(id)!;
    const u=(tile%4)/4,v=.75-Math.floor(tile/4)*.25,lit=.86+.2*r();
    for(let j=0;j<layers;j++){
      const a=angle+Math.PI*j/layers,dx=Math.cos(a)*width*.5,dz=Math.sin(a)*width*.5,k=p.length/3;
      const y=-.004,lean=h*.14;
      p.push(x-dx,y,z-dz,x+dx,y,z+dz,x+dx+lean,h,z+dz,x-dx+lean,h,z-dz);
      uv.push(u+.002,v+.002,u+.248,v+.002,u+.248,v+.248,u+.002,v+.248);
      col.push(.36,.54,.43,.36,.54,.43,lit,lit,lit,lit,lit,lit);
      ix.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  for(const e of d.decor){
    if(e.y>.06)continue;
    const s=e.s??1;
    if(e.k==='grass'||e.k==='fern'||e.k==='flowers'){
      const bloom=e.k==='flowers',fern=e.k==='fern';
      tuft(e.x,e.z,fern?6:bloom?2+e.v%4:e.v%2,(fern?.9:1.22)*s,(fern?.43:bloom?.35:.17)*s,r()*6.28,3);
    }
    if(e.k==='tree'||e.k==='bush'||e.k==='hedge'){
      for(let i=0;i<6;i++){
        const a=r()*6.28,b=.26+r()*.52;
        tuft(e.x+Math.cos(a)*b,e.z+Math.sin(a)*b,i<3?0:i===3?6:2+e.v%4,.58+r()*.41,.14+r()*.21,a);
      }
    }
  }
  for(let j=0;j<20;j++)for(let i=0;i<20;i++){
    if(d.cells[j][i]!==','&&!(d.cells[j][i]==='.'&&d.yard?.[j*20+i]===2))continue;
    for(let k=0;k<147;k++){
      const x=d.def.ox+i*10+.25+r()*9.5,z=d.def.oz+j*10+.25+r()*9.5;
      const bank=Math.sin(x*.9+z*.25)+Math.cos(z*1.3);
      const flowers=bank>1.13&&r()<.43;
      tuft(x,z,flowers?2+(i+j)%4:k%2,.26+r()*.38,(flowers?.19:bank>1?.102:.037)+r()*.069,r()*6.28);
    }
  }
  const mat=foliageMaterial();
  for(const {p,uv,col,ix} of chunks.values()){
    const g=new T.BufferGeometry();g.setIndex(ix);
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,mat);m.receiveShadow=true;m.userData.tile=4;group.add(m);
  }
}

// Запекаем мягкое затемнение у оснований один раз. Одна выборка на пиксель
// вместо тысяч прозрачных теней; затенение остаётся на экономном режиме.
export function streetSurface(d:District,base:T.MeshLambertMaterial){
  const c=document.createElement('canvas');c.width=c.height=768;
  const ctx=c.getContext('2d')!,u=768/200;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,768,768);
  ctx.scale(u,u);ctx.translate(-d.def.ox,-d.def.oz);
  const stain=(x:number,z:number,rx:number,rz:number,yaw:number,alpha:number)=>{
    ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);ctx.scale(rx,rz);
    const a=ctx.createRadialGradient(0,0,0,0,0,1);
    a.addColorStop(0,'rgba(0,0,0,'+alpha+')');a.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=a;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  for(const b of d.blds){
    ctx.save();ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=6;ctx.fillStyle='#c7c7c7';
    if(b.angle){const u=(b.x0+b.x1)/2,v=(b.z0+b.z1)/2;ctx.translate(u,v);ctx.rotate(-b.angle);ctx.translate(-u,-v);}
    ctx.fillRect(b.x0+.1,b.z0+.1,b.x1-b.x0-.2,b.z1-b.z0-.2);ctx.restore();
  }
  const carShade=(x:number,z:number,yaw:number,w:number,l:number)=>{
    ctx.save();ctx.translate(x,z);ctx.rotate(-yaw);
    ctx.shadowColor='rgba(16,19,32,.92)';ctx.shadowBlur=3;
    ctx.fillStyle='#292b37';ctx.fillRect(-w*.42,-l*.42,w*.84,l*.84);
    for(const side of [-1,1])for(const axle of [-1,1])
      stain(side*w*.39,axle*l*.307,.38,.54,0,.94);
    ctx.restore();
  };
  for(const e of d.decor){
    if(e.y>.1)continue;
    const t=e.k;
    if(t==='car'){const a=CARS[e.v%CARS.length];carShade(e.x,e.z,e.yaw,a[1],a[3]);}
    else if(t==='tree'){stain(e.x,e.z,3.1,3.1,0,.43);stain(e.x,e.z,.88,.88,0,.65);}
    else if(t==='grass'||t==='fern'||t==='flowers')stain(e.x,e.z,.92,.74,e.yaw,.27);
    else if(t==='hedge'||t==='bench')stain(e.x,e.z,2,1,e.yaw,.55);
    else stain(e.x,e.z,1,1,0,.46);
  }
  for(const e of d.ents)if(e.t==='prop'&&e.p[1]<.1){
    if(e.o.k==='car'){carShade(e.p[0],e.p[2],e.o.yaw??e.yaw,1.9,4.2);continue;}
    const k=e.o.k==='tree'?2.6:1.22;stain(e.p[0],e.p[2],k,k,0,.53);
  }
  const ao=new T.CanvasTexture(c);ao.flipY=false;
  const mat=base.clone();
  mat.onBeforeCompile=shader=>{ see(shader);
    shader.uniforms.shadowInk={value:ao};shader.uniforms.origin={value:new T.Vector2(d.def.ox,d.def.oz)};
    shader.uniforms.paper={value:paper()};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 street;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nstreet=position.xz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 street; uniform vec2 origin; uniform sampler2D shadowInk,paper;')
      .replace('#include <color_fragment>',`#include <color_fragment>
        float ao=texture2D(shadowInk,(street-origin)/200.).r;
        vec3 ink=texture2D(paper,street*.26).rgb;
        float cloud=texture2D(paper,street*.036).g;
        float lawn=smoothstep(.025,.13,diffuseColor.g-max(diffuseColor.b,diffuseColor.r));
        vec3 mineral=diffuseColor.rgb*(.76+.29*ink.r+.18*ink.g);
        // Перевязка камней в полплитки. На удалении швы плавно исчезают.
        vec2 block=street*vec2(1.78,3.4);
        float footprint=max(fwidth(block.x),fwidth(block.y));
        block.x+=.5*mod(floor(block.y),2.);
        vec2 border=abs(fract(block)-.5)*vec2(1.,.54);
        float stoneEdge=max(border.x-.47,border.y-.245);
        float asphalt=1.-smoothstep(.012,.052,diffuseColor.r-diffuseColor.b);
        float line=smoothstep(-.016,.023,stoneEdge)*(1.-.92*asphalt);
        mineral*=1.+asphalt*(.16*(ink.r-.5)+.13*(cloud-.5));
        float tone=fract(dot(floor(block),vec2(.618,.387)));
        mineral*=1.+(.085*(tone-.5)-.23*line)*(1.-smoothstep(.08,.32,footprint));
        vec3 grass=mix(vec3(.064,.205,.11),vec3(.36,.58,.158),clamp(ink.g*.74+cloud*.73-.21,0.,1.))*(.74+ink.b*.52);
        diffuseColor.rgb=mix(mineral,grass,lawn)*mix(vec3(.30,.38,.49),vec3(1.),ao);
      `);
  };
  return mat;
}
let noise:T.Texture;
export function paper(){
  if(noise)return noise;
  const r=rng(412);const N=512,bytes=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){const l=r();bytes.set([255*l,0,128+70*(l-.5),255],4*i);}
  const c=document.createElement('canvas');c.width=c.height=N;const ctx=c.getContext('2d')!;
  for(const n of [8,16,32,64,128]){
    const t=document.createElement('canvas');t.width=t.height=n;const b=t.getContext('2d')!;
    for(let i=0;i<n*n;i++){const v=r()*256;b.fillStyle='rgb('+v+','+v+','+v+')';b.fillRect(i%n,Math.floor(i/n),1,1);}
    ctx.globalAlpha=n===8?1:.22;ctx.drawImage(t,0,0,N,N);
  }
  const a=ctx.getImageData(0,0,N,N).data;
  for(let i=0;i<N*N;i++)bytes[i*4+1]=a[i*4];
  for(let k=0;k<4800;k++){
    const x=(r()*N)|0,y=(r()*N)|0,l=r()*9+2,b=r()>.5?204:46;
    for(let t=0;t<l;t++)bytes[4*(((y+t)%N)*N+(x+Math.round(t*.47))%N)+2]=b;
  }
  noise=new T.DataTexture(bytes,N,N);noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.generateMipmaps=true;noise.minFilter=T.LinearMipmapLinearFilter;noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
  return noise;
}
