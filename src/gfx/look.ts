import { see } from './see';
import * as T from 'three';
import { choice, swatches } from '../core/look';

// Работаем по исходным координатам до скелетной анимации. Одна сетка, одна
// текстура и один проход, включая рисунок ткани и подошвы. Не перекрашиваем лицо.
export class MiraLook {
  private geo:T.BufferGeometry;
  private source:T.BufferAttribute;
  private colour={value:new T.Color()};
  private top={value:new T.Color()};
  private shoe={value:new T.Color()};
  private cut={value:new T.Vector3()};
  private jeans={value:new T.Color()};
  constructor(mesh:T.SkinnedMesh){
    const geo=this.geo=mesh.geometry=mesh.geometry.clone();
    this.source=(geo.getAttribute('position') as T.BufferAttribute).clone();
    geo.setAttribute('rest',this.source);
    const mat=mesh.material=(mesh.material as T.MeshStandardMaterial).clone();
    mat.roughness=.9;mat.metalness=0;
    mat.onBeforeCompile=s=>{ see(s);
      Object.assign(s.uniforms,{hairInk:this.colour,clothInk:this.top,shoeInk:this.shoe,cut:this.cut,denim:this.jeans});
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest; varying vec3 coord;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ncoord=rest;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 coord; uniform vec3 hairInk,clothInk,shoeInk,cut,denim;')
        .replace('#include <map_fragment>',`#include <map_fragment>
        {
          vec3 a=diffuseColor.rgb;float y=coord.y, x=abs(coord.x);
          float lum=dot(a,vec3(.3,.6,.1));
          if(y>1.064 && (y>1.225 || coord.z<.015 || x>.074 || (coord.z<.061 && x>.052)) && a.r<.31){
            float fiber=sin(atan(coord.x,coord.z)*87.+y*11.)*.068;
            diffuseColor.rgb=hairInk*clamp(lum*20.+fiber,.35,2.65);
          } else if(y<.088 || (cut.z==1. && y<.165)){
            float sole=1.-smoothstep(.009,.019,y);
            float lace=step(.035,coord.z)*step(.027,y)*step(.048,y+coord.z*.2)*step(.6,fract(coord.z*55.));
            if(cut.z==2.) lace=max(lace,step(.7,fract((coord.z-y)*26.))*step(.02,y)*step(y,.056));
            vec3 shoe=shoeInk*(.52+.58*lum);
            if(cut.z==1.) shoe*=.46;
            diffuseColor.rgb=mix(shoe,vec3(.91,.86,.77),max(sole,lace));
          } else if(y<.743 && x<.151 && a.b>a.r*1.06){
            diffuseColor.rgb=denim*clamp(.36+lum*3.6,.38,1.65);
            if(cut.y==2. && x>.097 && abs(coord.z+.027)<.013) diffuseColor.rgb=vec3(.97,.8,.55);
          } else if(y>.61 && y<1.079 && (x<.28 || y>.69) && a.r>.19 && min(a.b,a.g)>.51*a.r && max(a.b,a.g)<1.18*a.r) {
            float pattern=0.;
            if(cut.x==1.) pattern=step(.53,fract((y-.68)*22.))*step(y,1.01);
            if(cut.x==2.) pattern=smoothstep(.091,.11,x+max(y-.94,0.)*.39);
            if(cut.x==3.) pattern=1.-smoothstep(.12,.155,length(fract(vec2(coord.x+coord.z*.34,y)*20.)-.5));
            diffuseColor.rgb=mix(clothInk,vec3(.036,.084,.19),pattern)*(.2+.94*lum);
          }
        }`);
    };
  }
  apply(w:Record<string,string>,jacket:number|null){
    const style=choice(w,'style'),length=choice(w,'length'),shoes=choice(w,'shoes'),pants=choice(w,'pants');
    this.colour.value.setHex(swatches.hair[choice(w,'hair')]);this.shoe.value.setHex(swatches.leather[choice(w,'leather')]);
    this.top.value.setHex(jacket??swatches.fabric[choice(w,'fabric')]);this.cut.value.set(jacket==null?choice(w,'shirt'):0,pants,shoes);
    this.jeans.value.setHex([0x527895,0x84513f,0x2c365c,0xe4c8a7][pants]);
    const p=this.geo.getAttribute('position'),src=this.source;
    for(let i=0;i<src.count;i++){
      let x=src.getX(i),y=src.getY(i),z=src.getZ(i);
      const ax=Math.abs(x);
      if(y>1.065 && y<1.235 && ax<.123 && (z<-.031 || ax>.066 && z<.058)){
        const t=T.MathUtils.smoothstep(1.224-y,0,.155)*T.MathUtils.smoothstep(Math.max(-z-.016,ax-.053),.006,.04);
        const wave=style===1?Math.sin((y-1.07)*79+z*11)*.027*t:0;
        x+=Math.sign(x)*(.017*length*t+wave);z+=wave*.66-t*(.023*length+(style===2?.046:0));
        y-=t*[0,.118,.217][length]; if(style===2) x*=1-.18*t;
      } else if(y<.17){
        const boot=shoes===1?T.MathUtils.smoothstep(.17-y,0,.028):0;
        const sport=shoes===2?T.MathUtils.smoothstep(.10-y,0,.04):0;
        x+=(x-Math.sign(x)*.081)*(.18*boot+.2*sport);
        z+=(z+.032)*(.11*boot+.09*sport); y+=sport*.006*Math.min(y/.012,1);
      }
      p.setXYZ(i,x,y,z);
    }
    p.needsUpdate=true;this.geo.computeVertexNormals();
  }
}
