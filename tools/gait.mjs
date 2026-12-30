// Q=high node tools/shot.mjs gait26 960 540 ./gait.mjs
// Запись игрового canvas в реальном темпе, без пропуска тактов физики.
import {mkdirSync,writeFileSync} from 'node:fs';
export default async function(p,name){
  const dir='/tmp/shots/'+name;
  mkdirSync(dir,{recursive:true});
  await p.getByText('Играть').click();await p.getByText('Новая игра').first().click();
  await p.waitForFunction(()=>window.__mira.cs);
  await p.evaluate(()=>{
    const m=window.__mira,s=m.sim,g=m.gfx;m.skipCs();
    g.renderer.setAnimationLoop(null);m.draw=g.frame.bind(g);g.frame=()=>{};
    Object.assign(s.cat,{x:103.4,y:.02,z:100,yaw:Math.PI/2,state:'move',ground:true});
    Object.assign(s.mira,{x:100.2,y:.02,z:101,mode:'wait',state:'move'});
    s.active='cat';g.yaw=.1;g.pitch=.13;g.snapCamera();g.cine=null;
    m.run(30);m.skipCs();m.tick=s.tick.bind(s);s.tick=()=>{};
  });
  for(let n=0;n<180;n++){
    const d=await p.evaluate(n=>{
      const m=window.__mira,s=m.sim,g=m.gfx,h=s.cat;
      s.tick=m.tick;
      const mx=n<10?0:n<64?.117:n<93?.31:n<154?1:0;
      m.run(2,{mx,jump:n===112});m.skipCs();s.tick=()=>{};
      const u=Math.min(1,Math.max(0,(n-73)/32)),zoom=u*u*(3-2*u);
      const v=Math.min(1,Math.max(0,(n-145)/34)),stop=v*v*(3-2*v);
      g.cine={at:[h.x+.12*zoom,h.y*.65+.235+zoom*.15,h.z],
        yaw:.11+.94*Math.exp(-n/18)+stop*1.05,dist:1.1+zoom*1.15-stop*1.12,pitch:.115};
      g.cut();m.draw(1/30,1/30,{dx:0,dy:0});
      return [g.renderer.domElement.toDataURL('image/jpeg',.956).split(',')[1],h.x,h.y,h.speed];
    },n);
    writeFileSync(dir+'/'+String(n).padStart(3,'0')+'.jpg',Buffer.from(d[0],'base64'));
    if(n%15===0)console.log(n,...d.slice(1));
  }
}
