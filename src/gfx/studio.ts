import * as T from 'three';
import type {Rig} from './actors';

/** Сцена примерки использует тот же контекст WebGL и тот же скелет, без копии города. */
export class Studio {
  private scene = new T.Scene();
  private cam = new T.OrthographicCamera(-1,1,1,-1,.01,12);
  private base=new T.Vector3();
  private rotation=new T.Quaternion();
  private angle=.32; private t=0;
  subject: 'mira'|'cat'|null=null;
  constructor(){
    const sun=new T.DirectionalLight(0xfff1da,2.38);sun.position.set(3,4,4);
    const soft=new T.DirectionalLight(0xc5e6ff,1.4);soft.position.set(-2,3,-3);
    this.scene.add(sun,soft,new T.HemisphereLight(0xf4faff,0xffdab9,1.85));
    const c=document.createElement('canvas');c.width=c.height=256;
    const ctx=c.getContext('2d')!,bg=ctx.createLinearGradient(0,0,0,256);
    bg.addColorStop(0,'#83c1ca');bg.addColorStop(.66,'#d4eee3');bg.addColorStop(1,'#9acfc6');
    ctx.fillStyle=bg;ctx.fillRect(0,0,256,256);
    const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;this.scene.background=texture;
    const base=new T.Mesh(new T.CircleGeometry(1,80),new T.MeshBasicMaterial({color:0xf5f0d8}));base.rotation.x=-Math.PI/2;
    const shade=new T.Mesh(new T.CircleGeometry(1,64),new T.MeshBasicMaterial({color:0xd0d2b8}));
    shade.rotation.x=-Math.PI/2;shade.position.y=.005;this.scene.add(base,shade);
    this.baseDisc=base;this.shade=shade;
  }
  private baseDisc:T.Mesh;private shade:T.Mesh;
  turn(dx:number){this.angle+=dx*.014;}
  draw(renderer:T.WebGLRenderer,rig:Rig,width:number,height:number,dt:number) {
    const cat=this.subject==='cat',root=rig.root, parent=root.parent!;
    this.rotation.copy(root.quaternion);this.base.copy(root.position);
    const center=cat?.27:.74, radius=cat?.5:.95, span=radius*width/height;
    const half=Math.min(width*.52,460)/width, shift=span*half;
    const c=this.cam;
    c.left=-span+shift;c.right=span+shift;c.top=radius;c.bottom=-radius;
    c.position.set(0,center+.65,5);c.lookAt(0,center,0);c.updateProjectionMatrix();
    this.baseDisc.scale.setScalar(cat?.57:.72);this.shade.scale.set(cat?.16:.33,cat?.34:.23,1);
    this.scene.add(root);root.position.set(0,.01,0);root.rotation.set(0,this.angle+(cat?.56:0),0);
    const visible=root.visible;root.visible=true;this.t+=dt;
    rig.update(dt,{time:this.t,ground:true,vy:0,state:'move',speed:0,act:0,carry:false});
    try{renderer.render(this.scene,c);}finally{
      parent.add(root);root.position.copy(this.base);root.quaternion.copy(this.rotation);root.visible=visible;
    }
  }
}
