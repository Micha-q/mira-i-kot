// Run via Q=high node tools/shot.mjs old 844 390 ./profile.mjs
export default async function(p, name) {
  await p.getByText('Играть').click(); await p.getByText('Новая игра').first().click();
  await p.waitForFunction(() => window.__mira.mode==='play');
  await p.evaluate(async()=>{for(let i=1;i<=5;i++)await window.__mira.gfx.prepare?.(i);});
  await p.evaluate(()=>{const m=window.__mira;m.skipCs();m.gfx.renderer.setAnimationLoop(null);m.gfx.setQuality('high');m.gfx.frameOrig=m.gfx.frame.bind(m.gfx);m.gfx.frame=()=>{};});
  const views=JSON.parse(process.env.VIEWS||'[[92,72,0.8,"park",1,0.21],[117,95,3.14,"street",0,0.25],[106,96,3.3,"bike",1,0.18],[55,97,1.57,"car",1,0.25],[296,150,1,"square",0,0.19]]');
  for(const v of views){
    const rd=await p.evaluate(([x,z,yaw,n,cat,pitch,face,ox,oz,startY])=>{
      const m=window.__mira,s=m.sim,g=m.gfx;m.skipCs();const a=cat?s.cat:s.mira,b=cat?s.mira:s.cat;
      Object.assign(a,{x,y:.1,z,vy:0,mode:'wait',yaw:face??yaw-1.1}); Object.assign(b,{x:ox??x+Math.cos(yaw)*1.1-Math.sin(yaw)*1.6,y:.1,z:oz??z-Math.sin(yaw)*1.1-Math.cos(yaw)*1.6,vy:0,mode:'follow',yaw});
      if(startY!==undefined)Object.assign(a,{y:startY,ground:false,gbox:null});
      s.active=cat?'cat':'mira';g.yaw=yaw;g.pitch=pitch;m.run(startY===undefined?25:45);m.skipCs();g.cine=null;g.snapCamera();g.cullT=0;
      const render=g.renderer.render.bind(g.renderer);g.renderer.render=()=>{};
      for(let i=0;i<8;i++)g.frameOrig(0.08,.08,{dx:0,dy:0});
      g.renderer.render=render;g.frameOrig(.02,.02,{dx:0,dy:0});
      const r=g.renderer.info.render;return [n,r.calls,r.triangles,g.tiles.length,g.ents.mira.height,g.ents.cat.height,a.x,a.z,a.y];
    },v);console.log(rd.join(' '));await p.screenshot({path:'/tmp/shots/'+name+'-'+v[3]+'.png',timeout:90000});
  }
}
