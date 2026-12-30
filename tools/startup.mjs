import {chromium} from '@playwright/test';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(let n=0;n<3;n++){
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,serviceWorkers:'block'});
 page.on('pageerror',e=>console.error(e));
 await page.addInitScript(()=>{
   window.tasks=[];
   new PerformanceObserver(list=>window.tasks.push(...list.getEntries().map(e=>Math.round(e.duration)))).observe({type:'longtask',buffered:true});
   let t=performance.now();window.gap=0;
   function frame(){const now=performance.now();window.gap=Math.max(window.gap,now-t);t=now;
     if(!window.__mira)requestAnimationFrame(frame);else window.readyTime=now;}
   requestAnimationFrame(frame);
 });
 await page.goto(process.argv[2]||'http://localhost:4173/mira-i-kot/');
 await page.waitForFunction(()=>window.readyTime,null,{timeout:60000});
 console.log(await page.evaluate(()=>({firstPaint:performance.getEntriesByType('paint')[0]?.startTime,ready:Math.round(window.readyTime),gap:Math.round(window.gap),long:window.tasks.slice(0,18)})));
 await page.close();
}
await browser.close();
