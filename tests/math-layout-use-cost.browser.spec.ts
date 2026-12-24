import {test,expect} from "@playwright/test";
import {lesson} from "./math-layout-course.ts";
import {withoutLayout} from "./math-layout-measure.ts";
import {renderingTime} from "./math-layout-trace.ts";

test("built SVG cost separates author nodes, live writes, frame pacing and actual paint",async({page,browser})=>{
  test.setTimeout(120_000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await lesson(page,"use&unit=scene&method=paths&copies=64",1320,true);
  await page.setViewportSize({width:1320,height:1220});
  for(const unit of ["glyph","expression","scene"]){
    await page.selectOption("#unit",unit);
    for(const method of ["paths","glyphs","symbol"]){
      await page.selectOption("#method",method);
      const report=await withoutLayout(page,()=>page.evaluate(async animated=>{
        const root=document.getElementById("samples")!;
        const control=document.querySelector<HTMLSelectElement>("#method")!;
        const slider=document.querySelector<HTMLInputElement>("#use-time input")!;
        const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
        const seek=(i:number)=>{slider.value=String(i);slider.dispatchEvent(new Event("input"));};
        const stats=(ms:number[])=>{
          const values=ms.slice().sort((a,b)=>a-b).map(v=>Number(v.toFixed(2)));
          return [values[Math.floor(ms.length*.5)],values[Math.floor(ms.length*.95)]];
        };
        const attach=[],restart=[];
        for(let k=0;k<7;k++){
          const start=performance.now();
          control.dispatchEvent(new Event("change"));
          restart.push(performance.now()-start);
          attach.push(Number(root.querySelector("section")!.dataset["attach"]));
          await tick();
        }
        const live=root.querySelectorAll("[data-copy]");
        const material=Array.from(root.querySelectorAll("path,use,symbol"));
        const frozen=live[live.length-1]!.innerHTML;
        const bytes=Array.from(root.querySelectorAll("path")).reduce((sum,p)=>sum+p.getAttribute("d")!.length,0);
        const counts={copies:live.length,authorNodes:material.length,pathChars:bytes,attachMs:stats(attach),restartMs:stats(restart)};
        if(!animated)return {counts};
        for(const x of [0,420,720,1000,0])seek(x);
        await tick();let last=await tick();
        const handlers:number[]=[],frames:number[]=[];
        for(let k=1;k<=60;k++){
          const t=Math.round((k<30?k:60-k)*1000/30);
          const stamp=performance.now();seek(t);handlers.push(performance.now()-stamp);
          const now=await tick();frames.push(now-last);last=now;
        }
        const start=performance.now();
        for(let k=0;k<120;k++)seek(k*431%1001);
        const batch=performance.now()-start;
        seek(0);
        await tick();
        const observer=new MutationObserver(()=>{});
        observer.observe(root,{attributes:true,subtree:true,childList:true});
        let writes=0;
        try{
          for(const k of [320,500,720,1000,0]){
            seek(k);
            for(const m of observer.takeRecords()){
              if(m.type!=="attributes")throw new Error("Changed drawing tree during playback.");
              if(m.target instanceof SVGElement)writes++;
            }
          }
          seek(0);
          return {counts,animated:{
            retained:material.every(p=>root.contains(p)),frozen:frozen===live[live.length-1]!.innerHTML,
            writes,redundant:observer.takeRecords().length,handlerMs:stats(handlers),intervalMs:stats(frames),
            batchMs:Number(batch.toFixed(2)),late:frames.filter(v=>v>25).length
          }};
        }finally{observer.disconnect();}
      },unit==="scene"));
      expect(report.counts.copies).toBe(65);
      if(report.animated){
        expect(report.animated.retained&&report.animated.frozen).toBe(true);
        expect(report.animated.redundant).toBe(0);
        expect(report.animated.writes).toBeGreaterThan(0);
      }
      const trace=unit==="scene"?await renderingTime(page,()=>page.evaluate(async()=>{
        const range=document.querySelector<HTMLInputElement>("#use-time input")!;
        for(let k=0;k<=40;k++){
          range.value=String(25*k);range.dispatchEvent(new Event("input"));
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      })):undefined;
      if(trace)expect(trace["Paint"]!.calls).toBeGreaterThan(0);
      console.log("SVG WORK",browser.version(),JSON.stringify({unit,method,...report,trace}));
    }
  }
  expect(errors).toEqual([]);
});
