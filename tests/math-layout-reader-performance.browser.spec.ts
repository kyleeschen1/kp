import {test,expect} from "@playwright/test";

test("reader performance layout studio bounds the page adapter through distant jumps",async({page})=>{
  await page.route("**/chapter.html",route=>route.fulfill({contentType:"text/html",body:"<!doctype html><body>"}));
  await page.goto("/chapter.html");
  const results=await page.evaluate(async path=>{
    const {KpTutorialPageScrollCoordinator}:typeof import("../src/tutorial/kp-tutorial-page-scroll-coordinator.ts")=await import(path);
    const frames=async()=>{for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);};
    const reports=[];
    for(const size of [10,1000]){
      document.body.replaceChildren();
      document.body.style.paddingBlock="100vh";
      const corridor={startViewportRatio:.6,endViewportRatio:.2,keyframes:[{travel:0,progress:0},{travel:1,progress:1}]};
      let reads=0,active="",blocks=0,near=0;
      const rows=Array.from({length:size},(_,i)=>{
        const anchor=document.createElement("section");
        anchor.style.height="100vh";
        anchor.id="cue-"+i;
        document.body.append(anchor);
        const id=String(i);
        return {anchor,corridor,get id(){reads++;return id;},passageId:anchor.id,blockId:id};
      });
      const coordinator=new KpTutorialPageScrollCoordinator(window,()=>rows,p=>{
        active=p.activePassageId??"";
        blocks=Math.max(blocks,p.blocks.length);
        near=Math.max(near,p.nearViewportPassageIds.length);
      },{profileExecution:true});
      coordinator.connect();
      await frames();
      const cold=coordinator.snapshotMetrics().layoutReads;
      coordinator.resetMetrics();
      reads=0;
      const missed=[];
      for(const index of [size-1,1,Math.floor(size/2),0,size-2,1]){
        const id="cue-"+index;
        document.getElementById(id)!.scrollIntoView();
        scrollBy(0,-innerHeight*.4);
        await frames();
        if(active!==id)missed.push({id,active});
      }
      const metrics=coordinator.snapshotMetrics();
      reports.push({size,cold,blocks,near,missed,reads,metrics});
      coordinator.disconnect();
    }
    return reports;
  },"/src/tutorial/kp-tutorial-page-scroll-coordinator.ts");
  for(const {size,cold,blocks,near,missed,reads,metrics} of results){
    console.log({size,cold,blocks,near,readsPerFrame:reads/metrics.executedFrames,...metrics});
    expect(missed).toEqual([]);
    expect(cold).toBe(size);
    expect(metrics.layoutReads).toBe(0);
    expect(blocks).toBeLessThanOrEqual(5);
    expect(near).toBeLessThanOrEqual(3);
    expect(reads).toBeLessThanOrEqual(3*metrics.executedFrames);
  }
});

test("reader performance layout studio samples fine Hybrid input through a turn and a stop",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/experiments/math-layout/passage.html?stage=rails&at=.5#replace");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.25");
  const result=await root.evaluate(async el=>{
    const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
    await document.fonts.ready;
    await frame();await frame();
    const start=scrollY,positions:number[]=[],times:number[]=[];
    for(let i=1;i<=48;i++){
      scrollTo(0,start+Math.min(i,48-i));
      times.push(await frame());
      positions.push(Number(el.getAttribute("data-at"))*2);
    }
    const gaps=times.slice(1).map((t,i)=>t-times[i]!).sort((a,b)=>a-b);
    const steps=positions.slice(1).map((p,i)=>Math.abs(p-positions[i]!));
    return {unique:new Set(positions).size,peak:Math.max(...positions),step:Math.max(...steps),
      median:gaps[23],p95:gaps[44],first:positions[0],last:positions.at(-1)!};
  });
  console.log("Hybrid",result);
  expect(result.unique).toBeGreaterThan(15);
  expect(result.peak).toBeGreaterThan(.6);
  expect(result.last).toBeLessThan(result.peak);
  await expect.poll(()=>root.evaluate(el=>Number(el.getAttribute("data-at"))*2)).toBeCloseTo(.5,1);
});

test("reader performance layout studio samples long-rail native travel and playback",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto("/experiments/math-layout/passage.html?stage=rails&scroll=long&at=.5#replace");
  const argument=page.locator("#argument");
  await expect(argument).toHaveAttribute("data-at","0.25");
  await page.evaluate(()=>document.fonts.ready);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  let paintUs=0;
  cdp.on("Tracing.dataCollected",({value})=>{
    for(const event of value){
      const duration:unknown=event["dur"];
      if(event["name"]==="Paint"&&event["ph"]==="X"&&typeof duration==="number")paintUs+=duration;
    }
  });
  const metrics=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  for(const mode of ["native","play","crossing","uncovered"] as const){
    const crossing=mode==="crossing"||mode==="uncovered";
    if(crossing)await argument.evaluate(async root=>{
      const center=(selector:string)=>{
        const box=root.querySelector(selector)!.getBoundingClientRect();
        return box.top+box.height/2;
      };
      scrollBy(0,center("#replace .cue")-center(".underlay svg")-12);
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    });
    paintUs=0;
    await cdp.send("Tracing.start",{categories:"devtools.timeline",transferMode:"ReportEvents"});
    const before=await metrics();
    const result=await argument.evaluate(async(root,mode)=>{
      const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
      const sheet=document.createElement("style");
      if(mode==="uncovered")sheet.textContent=".veil-line::before {display:none!important}";
      document.head.append(sheet);
      const play=document.querySelector<HTMLButtonElement>("#play")!;
      await frame();await frame();
      const start=scrollY,positions:number[]=[],times:number[]=[];
      let writes=0;
      const observer=new MutationObserver(records=>writes+=records.length);
      observer.observe(root,{attributes:true,attributeFilter:["data-at"]});
      if(mode==="play")play.click();
      for(let i=1;i<=48;i++){
        if(mode!=="play")scrollTo(0,start+Math.min(i,48-i));
        times.push(await frame());
        positions.push(Number(root.getAttribute("data-at"))*2);
      }
      observer.disconnect();
      if(mode==="play")play.click();
      sheet.remove();
      const gaps=times.slice(1).map((t,i)=>t-times[i]!).sort((a,b)=>a-b);
      const steps=positions.slice(1).map((p,i)=>Math.abs(p-positions[i]!));
      return {writes,unique:new Set(positions).size,step:Math.max(...steps),median:gaps[23],p95:gaps[44],
        first:positions[0],last:positions.at(-1)};
    },mode);
    const after=await metrics();
    const done=new Promise<void>(resolve=>cdp.once("Tracing.tracingComplete",()=>resolve()));
    await cdp.send("Tracing.end");
    await done;
    console.log(mode,{...result,paintMs:paintUs/1000},Object.fromEntries(["LayoutCount","RecalcStyleCount","TaskDuration"].map(k=>[k,after[k]!-before[k]!])));
    if(crossing){
      expect(result.first).toBe(0);
      expect(result.last).toBe(0);
      continue;
    }
    expect(result.unique).toBeGreaterThan(15);
    if(mode!=="play"){
      expect(result.step).toBeLessThan(.012);
      expect(result.last).toBeCloseTo(.5,2);
    }else expect(result.writes).toBeLessThanOrEqual(48);
  }
  await cdp.detach();
});
