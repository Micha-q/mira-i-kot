// npx vite --port 5174; node tools/assets/meadow.mjs
// Ортографическая съёмка наших же моделей в общий прозрачный атлас.
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage();
  await page.goto('http://localhost:5174/mira-i-kot/tools/lab.html?show=cat&freeze');
  const data=await page.evaluate(async()=>{
    const {KIT,loadKit,kitObject}=await import('/mira-i-kot/src/gfx/kit.ts');
    const T=await import('/mira-i-kot/node_modules/.vite/deps/three.js');
    await loadKit('/mira-i-kot/');
    const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
    const size=384;r.setSize(size,size);r.setClearColor(0x000000,0);
    const cv=document.createElement('canvas');cv.width=cv.height=size*4;const ctx=cv.getContext('2d');
    const light=new T.DirectionalLight(0xfff4d6,1.42);light.position.set(-3,6,4);
    const scene=new T.Scene();scene.add(light,new T.HemisphereLight(0xf5faff,0xa9ba85,2.33));
    let seed=351;const rand=()=>((seed=Math.imul(16807,seed)>>>0)/4294967296);
    for(let idx=0;idx<16;idx++){
      const group=new T.Group();scene.add(group);
      const plant=(name,x,z,h)=>{
        const o=kitObject(name);o.position.set(x,0,z);o.scale.setScalar(h/KIT.get(name).size.y);
        o.rotation.y=rand()*6.28;group.add(o);
      };
      if(idx<8){
        for(let k=0;k<32;k++){
          const x=(rand()-.5)*1.53;
          const n=['grass1','grass2','grass2','clover','grass1'][k%5];
          plant(n,x,rand()*.33-.16,(.15+.24*rand())*(1-.49*Math.abs(x)));
        }
        for(let k=0;k<(idx<2?0:idx<6?5:3);k++){
          plant(['flower0','flower1','flower0','flower1','flower0','flower1','fern','plant1'][idx],
            (rand()-.5)*1.15,-.14+rand()*.12,.37+rand()*.24);
        }
      }else plant(['qbush0','shrub0','qbush1','shrub2','tree0','tree1','tree3','tree4'][idx-8],0,0,1);
      const b=new T.Box3().setFromObject(group),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
      const cam=new T.OrthographicCamera(-s.x*.53,s.x*.53,s.y*.54,-s.y*.54,.01,30);
      cam.position.set(c.x,c.y+(idx<8?.55:.03),c.z+9);cam.lookAt(c);cam.updateProjectionMatrix();
      r.render(scene,cam);ctx.drawImage(r.domElement,idx%4*size,Math.floor(idx/4)*size);
      scene.remove(group);
    }
    return cv.toDataURL('image/webp',.92);
  });
  if(!data.startsWith('data:image/webp')) throw new Error('Expected WebP');
  writeFileSync('public/meadow.webp',Buffer.from(data.split(',')[1],'base64'));
}finally{await browser.close();}
