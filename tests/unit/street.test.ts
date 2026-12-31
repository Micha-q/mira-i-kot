import { expect,it } from 'vitest';
import { world } from '../../content/world';
import { Sim, NOINPUT } from '../../src/sim/sim';
import { World } from '../../src/sim/phys';
import { CARS, bend } from '../../src/world/dress';
import { addShape } from '../../src/world/shapes';
import type { Solid } from '../../src/world/defs';

const dt=1/60;
it('стартовый район плотнее 2.5, застройка следует за изгибом улицы',()=>{
  const d=world()[0];
  expect(d.blds.length).toBeGreaterThan(206);
  expect(d.blds.reduce((s,b)=>s+(b.x1-b.x0)*(b.z1-b.z0),0)).toBeGreaterThan(13756);
  const row=d.blds.filter(b=>(b as any).front && b.angle && !(b as any).row);
  // Малая площадь на главной улице заняла место нескольких домов ряда.
  expect(row.length).toBeGreaterThan(15);
  for(const b of row){
    const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
    const sign=(b as any).front==='N'?1:-1;
    expect(z-100-sign*6.75).toBeCloseTo(bend(x,100),3);
    const slope=(bend(x+2,100)-bend(x-2,100))/4;
    expect(Math.tan(b.angle!)).toBeCloseTo(-slope,4);
  }
});
it('различает нажатие и удержание, присяд до отрыва не теряет короткое нажатие',()=>{
  const jump=(held:boolean)=>{
    const s=new Sim(world());s.newGame();s.active='cat';
    const h=s.cat;Object.assign(h,{x:94,y:0,z:75,ground:true});
    let top=0;
    for(let i=0;i<90;i++){
      s.tick(dt,{...NOINPUT,jump:i===0,jumpHeld:i===0||held});
      if(i===1){ expect(h.prep).toBeGreaterThan(0);expect(h.ground).toBe(true); }
      top=Math.max(h.y,top);
    }
    expect(h.ground).toBe(true);expect(h.prep).toBe(0);return top;
  };
  const short=jump(false);expect(short).toBeGreaterThan(.48);
  expect(short).toBeLessThan(1.2);const high=jump(true);
  expect(high).toBeGreaterThan(1.52);
  expect(high).toBeLessThan(1.68);
});

for(const who of ['cat','mira'] as const){
  it(who+': не проходит через кузов, приземляется отдельно на крышу и капот всех восьми типов',()=>{
    const sim=new Sim(world()),h=sim.hero(who);
    for(const [key,width,height,length] of CARS)for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const solids:Solid[]=[];
      addShape(solids,'car',95,0,95,yaw,[width,height,length,'metal'],key);
      const w=new World([{...sim.ds[0],solids,wires:[],movers:[],climbs:[]}]);
      const at=(z:number,y:number)=>Object.assign(h,{x:95+z*Math.sin(yaw),y,z:95+z*Math.cos(yaw),
        vx:0,vy:0,vz:0,ground:false,gbox:null});
      const land=(z:number)=>{
        at(z,3);
        for(let i=0;i<75;i++)w.move(h,dt);
        expect(h.ground).toBe(true);expect(h.gbox?.surf).toBe('metal');return h.y;
      };
      expect(land(-.05*length)).toBeCloseTo(height);
      expect(land(.44*length)).toBeLessThan(.8*height);
      at(length/2+1,0);h.ground=true;
      for(let i=0;i<60;i++){h.vx=-5*Math.sin(yaw);h.vz=-5*Math.cos(yaw);w.move(h,dt);}
      expect(Math.hypot(h.x-95,h.z-95)).toBeGreaterThanOrEqual(length/2+h.r-.001);
    }
  });
}

it('опоры площадки различают скат горки, сиденье и верх качелей',()=>{
  const w=new World(world());
  const top=(x:number,z:number,y=4)=>w.support('cat',x,z,.19,y,0,{y:0,box:null,wire:false}).y;
  expect(top(105,61.3)).toBeCloseTo(1.38);
  expect(top(105,62.4)).toBeGreaterThan(top(105,63.35));
  expect(top(97,68,1)).toBeCloseTo(.51);
  expect(top(97,68)).toBeCloseTo(1.94);
});

it('уличный реквизит и техника на крышах имеют опору во всех районах',()=>{
  const ds=world(),w=new World(ds);let checked=0;
  for(const d of ds)for(const e of d.decor){
    if(['flowers','grass','fern','pit','wire','cable','laundry','mark'].includes(e.k))continue; // mark — плоские мелочи на земле, их проверяет fill.test.ts
    const support=w.support('cat',e.x,e.z,.2,e.y+14,0,{y:0,box:null,wire:false});
    expect(support.y,e.k+' '+e.x+' '+e.z).toBeGreaterThan(e.y+.02);checked++;
  }
  expect(checked).toBeGreaterThan(500);
});

it('дополнительные прохожие не пересекают твёрдые предметы',()=>{
  const ds=world(),w=new World(ds);
  const actors=ds.flatMap(d=>d.ents.filter(e=>e.id.startsWith('promenade')));
  expect(actors.length).toBeGreaterThan(15);
  for(const e of actors){
    const [a,b]=e.o.path;
    for(let i=0;i<=32;i++)expect(w.free('mira',e.p[0]+(b[0]-a[0])*i/32,.15,e.p[2]+(b[1]-a[1])*i/32,.27,1.58)).toBe(true);
  }
});
