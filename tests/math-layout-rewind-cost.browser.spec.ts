import {test,expect,type CDPSession} from "@playwright/test";
import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {lesson} from "./math-layout-course.ts";
import {withoutLayout} from "./math-layout-measure.ts";
import {renderingTime} from "./math-layout-trace.ts";
import {allocations} from "./math-layout-playback-probe.ts";

function delivery(files:Set<string>,prepared:boolean){
  const dir="dist/math-layout/";
  const modules:Record<string,string[]>=JSON.parse(readFileSync(dir+".vite/math-layout-modules.json","utf8"));
  let raw=0,gzip=0,packet=0,author=false;
  for(const file of files){
    const data=readFileSync(dir+file),compressed=gzipSync(data,{level:9}).length;
    raw+=data.length;gzip+=compressed;
    expect(file).not.toMatch(/katex|mathjax|tex-svg/i);
    if(!file.endsWith(".js"))continue;
    const chunk=modules[file];
    expect(chunk).toBeDefined();
    const sources=chunk!.join("\n");
    if(chunk!.includes("virtual:kp-exchanges"))packet+=compressed;
    if(sources.includes("build-exchanges.ts"))author=true;
    expect(sources).not.toMatch(/katex|mathjax|tex-svg|fontMetricsData/i);
    if(prepared)expect(sources).not.toMatch(/\/latex\/|latex-tokenizer|\/face\/|build-exchanges|typeset\.ts/i);
  }
  expect(packet>0).toBe(prepared);
  expect(author).toBe(!prepared);
  return {files:files.size,raw,gzip,packet};
}

async function memory(cdp:CDPSession){
  await cdp.send("HeapProfiler.collectGarbage");
  const heap=await cdp.send("Runtime.getHeapUsage");
  const dom=await cdp.send("Memory.getDOMCounters");
  return {heap:heap.usedSize,nodes:dom.nodes,listeners:dom.jsEventListeners};
}

// Sent into the measured document. Play both ways, then jump straight
// to a different exchange before reversing. Only the batch skips paint.
async function work(){
  const slider=document.querySelector<HTMLInputElement>("#position input")!;
  const stage=document.getElementById("sum")!;
  const originals=[...stage.querySelectorAll("g,path")];
  function seek(n:number){
    slider.value=String(n);
    slider.dispatchEvent(new Event("input",{bubbles:true}));
  }
  const counts=()=>{
    document.getElementById("refresh")!.click();
    const data=document.getElementById("samples")!.dataset;
    return {frames:Number(data["samples"]),writes:Number(data["writes"]),changed:Number(data["changed"])};
  };
  const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
  let children=0,attributes=0;
  const observer=new MutationObserver(records=>{
    for(const change of records){
      if(change.type==="childList")children++;
      else attributes++;
    }
  });
  const stats=(series:number[])=>{
    series.sort((a,b)=>a-b);
    return {median:series[60],p95:series[114],max:series[119],over25:series.filter(v=>v>25).length};
  };
  const intervals:number[]=[],handlers:number[]=[];
  const base=counts();
  observer.observe(stage,{childList:true,attributes:true,subtree:true});
  await tick();
  let previous=await tick(),request=0;
  for(let i=0;i<120;i++){
    request=i<40?i*640:i<70?24960-(i-39)*736:i<100?28000-(i-70)*173:11250+(i-100)*835;
    const start=performance.now();
    seek(request);
    handlers.push(performance.now()-start);
    const now=await tick();
    intervals.push(now-previous);previous=now;
  }
  const after=counts();
  const updates=attributes;
  seek(request);await tick();
  const identical=attributes-updates;
  const start=performance.now();
  for(let i=0;i<400;i++)seek((i*7103)%28001);
  const batch=performance.now()-start;
  await tick();
  observer.disconnect();
  const end=counts();
  const probes:number[]=[];
  for(let i=0;i<7;i++){
    document.getElementById("probe")!.click();
    probes.push(Number(document.getElementById("speed")!.dataset["ms"]));
  }
  const retained=originals.every(n=>stage.contains(n));
  return {retained,children,identical,updates,attributes,changed:after.changed-base.changed,accounted:end.writes-base.writes,
    frames:after.frames-base.frames,handler:stats(handlers),frame:stats(intervals),batch,sampling:probes.sort((a,b)=>a-b)[3]};
}
test("built rewind cost over 28 exchanges accounts for setup, writes, paint and retained memory",async({browser})=>{
  test.setTimeout(120_000);
  for(const mode of ["prepared","endpoints","browser"]){
    const context=await browser.newContext();
    try{
      const page=await context.newPage();
      const files=new Set<string>(),errors:string[]=[];
      page.on("response",r=>files.add(new URL(r.url()).pathname.slice(1)));
      page.on("pageerror",e=>errors.push(e.message));
      const root=await lesson(page,"rewind&mode="+mode+"&step=0",1260,true);
      const cdp=await context.newCDPSession(page);
      const download=delivery(files,mode==="prepared");
      const prep=()=>root.locator("#preparation").evaluate(n=>Object.fromEntries(Object.entries(n.dataset).map(([k,v])=>[k,Number(v)])));
      const setup=await prep();
      expect(setup).toMatchObject({parses:mode==="prepared"?0:1,layouts:mode==="prepared"?0:1,
        reads:mode==="browser"?436:0,placements:1});
      const before=await memory(cdp);
      const sample=await withoutLayout(page,()=>page.evaluate(work));
      expect(sample).toMatchObject({retained:true,children:0,identical:0,frames:119});
      expect(sample.accounted).toEqual(sample.attributes);
      const trace=await renderingTime(page,()=>page.evaluate(async()=>{
        const seek=document.querySelector<HTMLInputElement>("#position input")!;
        for(let i=0;i<41;i++){
          seek.value=String((i<=20?i:40-i)*1375);
          seek.dispatchEvent(new Event("input",{bubbles:true}));
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }));
      expect(trace["Paint"]!.calls).toBeGreaterThan(0);
      const allocation=await allocations(page,"#position input",28000);
      expect(await prep()).toEqual(setup);
      const after=await memory(cdp);
      await root.locator("#size").selectOption("44");
      const resized=await prep();
      expect(resized).toMatchObject({...setup,prepare:expect.any(Number),reads:mode==="browser"?872:0,
        placements:mode==="browser"?2:1});
      await page.evaluate(()=>{
        window.dispatchEvent(new PageTransitionEvent("pagehide"));
        document.getElementById("course")!.replaceChildren();
      });
      const detached=await memory(cdp);
      expect(detached.nodes).toBeLessThan(after.nodes);
      expect(detached.listeners).toBeLessThan(after.listeners);
      await cdp.detach();
      expect(errors).toEqual([]);
      console.log("REWIND COST",browser.version(),JSON.stringify({mode,download,setup,sample,trace,
        allocated:allocation.sampled,before,after,detached,resize:resized["prepare"]!-setup["prepare"]!}));
    }finally{await context.close();}
  }
});
