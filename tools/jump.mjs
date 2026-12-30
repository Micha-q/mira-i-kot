// Воспроизведение прыжка на реальной физике 60 Гц с остановкой на ключевых кадрах.
// Q=high node tools/shot.mjs jump 844 390 ./jump.mjs
export default async function(p,name){
  await p.getByText('Играть').click();await p.getByText('Новая игра').first().click();
  await p.waitForFunction(()=>window.__mira.mode==='play');
  await p.evaluate(()=>{
    const m=window.__mira,s=m.sim,g=m.gfx;m.skipCs();
    g.frameOrig=g.frame.bind(g);g.frame=()=>{};s.tickOrig=s.tick.bind(s);s.tick=()=>{};
    Object.assign(s.cat,{x:94,y:.02,z:75,yaw:Math.PI/2,state:'move',ground:true});
    Object.assign(s.mira,{x:91,y:.02,z:73,mode:'wait',state:'move'});
    s.active='cat';g.yaw=.05;g.pitch=.16;g.snapCamera();g.cine=null;
  });
  for(const n of [0,3,11,22,32,40,46,52,61,70]){
    const state=await p.evaluate(n=>{
      const m=window.__mira,s=m.sim,g=m.gfx,render=g.renderer.render;
      g.renderer.render=()=>{};
      const stop=s.tick;s.tick=s.tickOrig;
      for(let i=m.prev??-25;i<n;i++){
        m.run(1,{mx:1,jump:i===0});m.skipCs();g.cine=null;g.yaw=.16;
        g.frameOrig(1/60,1/60,{dx:0,dy:0});
      }
      m.prev=n;s.tick=stop;g.renderer.render=render;
      g.renderer.render(g.scene,g.camera);
      return [n,s.cat.x,s.cat.y,s.cat.vy,s.cat.ground];
    },n);
    console.log(state.join(' '));await p.screenshot({path:'/tmp/shots/'+name+'-'+String(n).padStart(2,'0')+'.png'});
  }
}
