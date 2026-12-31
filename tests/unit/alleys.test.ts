import {it,expect} from 'vitest';
import {Bot} from './bot';
import {world} from '../../content/world';
import {World} from '../../src/sim/phys';

it('с земли не достать до гаража, с бочки можно',()=>{
  const b=new Bot();
  b.stay('mira');b.tp('cat',30,69.7);
  expect(b.hop('cat',30,67.7,2)).toBe(false);
  expect(b.sim.cat.y).toBeCloseTo(0);
  expect(b.walk('cat',28.2,69.2)).toBe(true);
  expect(b.hop('cat',27,69.1,1)).toBe(true);
  expect(b.hop('cat',27,67.6,2)).toBe(true);
});

it.each([[115,165,'sun'],[445,35,'canal']] as const)('через двор и два окна: %i, %i', (x,z,id)=>{
  const b=new Bot(),s=b.sim;
  b.tp('mira',x-12.2,z+.3);b.stay('mira');
  b.tp('cat',x-12.2,z);b.stay('cat');
  expect(b.walk('cat',x-8,z,{time:1}),'закрыто').toBe(false);
  b.act('mira');expect(s.is(id+'Cart'),'сдвинули тележку').toBe(true);b.idle(2);
  expect(b.walk('mira',x-8,z,{time:1}),'Мира в лаз не проходит').toBe(false);
  expect(b.walk('cat',x-8,z,{tol:.15}),'лаз').toBe(true);
  expect(b.walk('cat',x-6.9,z+2.1),'плита').toBe(true);
  expect(s.is(id+'Gate')).toBe(true);
  const resume=new Bot().sim;resume.load(s.serialize());
  expect(resume.is(id+'Cart') && resume.is(id+'Gate')).toBe(true);
  expect(resume.w.free('cat',x-10.81,0,z,.18,.4)).toBe(true);
  expect(s.w.free('mira',x-6.9,0,z+3.5,.28,1.5)).toBe(true);
  expect(b.walk('cat',x-7,z-1.12),'под бочкой').toBe(true);
  expect(b.hop('cat',x-5.73,z-1.12,1),'бочка').toBe(true);
  expect(b.hop('cat',x-4.2,z-.65,2.1),'окно 1').toBe(true);
  expect(b.walk('cat',x-2.6,z-.65),'внутрь').toBe(true);
  b.walk('cat',x,z,{time:1});b.idle(.5);
  expect(s.cat.y).toBeLessThan(.3);
  expect(b.hop('cat',x+1.05,z+.65,1.04),'ящик').toBe(true);
  expect(b.hop('cat',x+2.48,z+.65,2.1),'окно 2').toBe(true);
  expect(b.walk('cat',x+4.2,z+.65),'наружу').toBe(true);
  b.walk('cat',x+6.95,z+.65,{time:1.5});b.idle(.4);
  expect(s.cat.x).toBeGreaterThan(x+6);
  expect(s.cat.y).toBeLessThan(.1);
});

it('наклонные стены: внутри крыша, пустой угол не отталкивает кота',()=>{
  const ds=world(),w=new World(ds);
  for(const d of ds){
    const angled=d.blds.filter(b=>b.angle);
    expect(angled.length).toBeGreaterThan(4);
    for(const b of angled){
      const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
      expect(w.free('cat',x,.1,z,.18,.38)).toBe(false);
      const box=w.near(x,z,.1).find(q=>q.frame && Math.hypot(q.frame.x-x,q.frame.z-z)<.001 && !q.gable);
      expect(box).toBeDefined();
      // точка чуть за углом по диагонали: у самого угла теперь может стоять твёрдая рама витрины
      const c=Math.cos(b.angle!),s=Math.sin(b.angle!),u=b.x1-x+.32,v=b.z1-z+.2;
      const ax=x+u*c+v*s,az=z+v*c-u*s;
      expect(World.localX(box!,ax,az)).toBeCloseTo(b.x1+.32);
      // у угла может стоять обычный предмет (ящики, мешки): такой угол не пустой, его пропускаем
      if(d.decor.some(e=>e.y<1 && Math.hypot(e.x-ax,e.z-az)<1.6))continue;
      // на внутренней стороне дуги угол упирается в соседний дом: это тоже не пустой угол
      if(d.blds.some(o=>{if(o===b)return false;const ox=(o.x0+o.x1)/2,oz=(o.z0+o.z1)/2,oc=Math.cos(o.angle??0),os=Math.sin(o.angle??0),dx=ax-ox,dz=az-oz;return Math.abs(dx*oc-dz*os)<(o.x1-o.x0)/2+.5 && Math.abs(dx*os+dz*oc)<(o.z1-o.z0)/2+.5;}))continue;
      expect(w.free('cat',ax,.15,az,.14,.36)).toBe(true);
    }
  }
});

it('на каждую дополнительную гаражную крышу есть проходимая цепочка',()=>{
  const b=new Bot(),s=b.sim;
  b.stay('mira');b.use('cat');
  const lost:string[]=[];
  const garages=world().flatMap(d=>d.blds.filter(q=>q.def.style==='garage'&&!q.name));
  expect(garages.length).toBeGreaterThan(60);
  for(const g of garages){
    const route=g.ascent;
    if(!route){lost.push('нет подхода '+g.seed);continue;}
    const [x,,z]=route[0], [u,,v]=route.at(-1)!;
    const ax=Math.sign(x-u),az=Math.sign(z-v);
    let ok=false;
    for(const [dx,dz] of [[ax,az],[ax,0],[0,az],[-az,ax],[az,-ax]]){
      if(!dx&&!dz)continue;
      const a=x+dx*1.55,c=z+dz*1.55;
      if(!s.w.free('cat',a,0,c,.2,.5)||s.w.groundY(a,c)<0)continue;
      b.tp('cat',a,c);b.idle(.15);
      if(s.cat.y>.1)continue;
      if(route.every(([px,h,pz])=>b.hop('cat',px,pz,h))){ok=true;break;}
    }
    if(!ok)lost.push(g.seed+' '+JSON.stringify(route));
  }
  expect(lost).toEqual([]);
},20000);

it.each([[230,5,1.24,2.5,3.76],[380,4.8,1.2,2.4,3.6]])('подъём на крышу Старого города, z=%i',(z,y,h1,h2,h3)=>{
  const b=new Bot();b.stay('mira');b.tp('cat',242.65,z);
  for(const [x,h] of [[241.4,h1],[240.3,h2],[239.2,h3],[237.75,y]]){
    expect(b.hop('cat',x,z,h),'х='+x+' высота='+h).toBe(true);
  }
});

it('по трубе между гаражами можно пройти и с неё можно упасть',()=>{
  const b=new Bot();b.stay('mira');b.tp('cat',38,67,2);
  expect(b.walk('cat',45,67)).toBe(true);
  expect(b.sim.cat.y).toBeCloseTo(2.32);
  expect(b.walk('cat',52.3,67)).toBe(true);
  expect(b.walk('cat',46,67)).toBe(true);
  b.walk('cat',46,68.9,{time:1.4});b.idle(.4);
  expect(b.sim.cat.y).toBeLessThan(.1);
});

it('новый дом на месте прежнего сохранения: герой оказывается на свободном месте',()=>{
  const b=new Bot();const saved=b.sim.serialize();
  const wall=world()[0].blds.find(b=>b.angle)!;
  saved.heroes[0]=[(wall.x0+wall.x1)/2,0,(wall.z0+wall.z1)/2,0];
  b.sim.load(saved);
  const {x,y,z,r,h}=b.sim.mira;
  expect(b.sim.w.free('mira',x,y,z,r,h)).toBe(true);
  expect(b.sim.w.districtAt(x,z)).toBe(1);
});

it('в каждом районе есть стаи, рыжие и светлые кошки и собаки с проходимыми маршрутами',()=>{
  const ds=world(),w=new World(ds);
  for(const d of ds){
    const animals=d.ents.filter(e=>e.id.startsWith('lane'));
    expect(new Set(animals.map(e=>e.o.k))).toEqual(new Set(['dog','cat2','cat3','pigeon']));
    for(const e of animals)if(e.o.roam)for(let i=0;i<=20;i++){
      const x=e.p[0]+(e.o.roam[0]-e.p[0])*i/20,z=e.p[2]+(e.o.roam[1]-e.p[2])*i/20;
      expect(w.free('cat',x,.08,z,.3,.8)).toBe(true);
      expect(w.groundY(x,z)).toBe(0);
    }
  }
});
