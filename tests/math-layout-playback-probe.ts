import type {Page} from "@playwright/test";

// Runs in the tested document. No helper modules are attached to the player.
export async function workload(){
  const stage=document.querySelector<SVGElement>(".motion-ink svg")!;
  const marks=Array.from(stage.querySelectorAll("[data-instance]"));
  const range=document.querySelector<HTMLInputElement>(".slot-view input")!;
  const seek=(v:number)=>{
    range.value=String(Math.round(v));
    range.dispatchEvent(new Event("input",{bubbles:true}));
  };
  const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
  const restored:(()=>void)[]=[],blocked:string[]=[];
  function forbid(target:object,key:string){
    const field=Object.getOwnPropertyDescriptor(target,key);
    if(!field)throw new Error("Missing method or getter "+key);
    const stop=()=>{blocked.push(key);throw Error("Read during playback "+key);};
    Object.defineProperty(target,key,field.get?{...field,get:stop}:{...field,value:stop});
    restored.push(()=>Object.defineProperty(target,key,field));
  }
  const mutations=new Set<Node>();
  let fields=0,opacity=0,children=0,batch=0;
  const observer=new MutationObserver(records=>{
    for(const record of records){
      if(record.type==="attributes"){
        mutations.add(record.target);
        fields++;
        if(record.attributeName==="opacity")opacity++;
      } else children+=record.addedNodes.length+record.removedNodes.length;
    }
  });
  const intervals:number[]=[],handlers:number[]=[];
  let perFrame=0,afterSingle=0;
  await tick();
  let previous=await tick();
  try{
    for(const key of ["getBoundingClientRect","getClientRects","clientWidth","clientHeight","scrollWidth","scrollHeight"])
      forbid(Element.prototype,key);
    for(const key of ["offsetWidth","offsetHeight","offsetTop","offsetLeft"])forbid(HTMLElement.prototype,key);
    for(const key of ["getBBox","getCTM","getScreenCTM"])forbid(SVGGraphicsElement.prototype,key);
    forbid(SVGTextContentElement.prototype,"getComputedTextLength");
    forbid(window,"getComputedStyle");
    observer.observe(stage,{attributes:true,subtree:true,childList:true});
    // Interrupt the lift/release/restore sequence and rewind. Then play
    // the second transition from its own start, skipping the intervening gap.
    for(let i=0;i<=160;i++){
      const start=performance.now();
      seek(i<60?i*12:i<100?720-(i-60)*12:750+(i-100)*250/60);
      handlers.push(performance.now()-start);
      const now=await tick();
      intervals.push(now-previous);
      previous=now;
    }
    perFrame=fields;
    seek(1000);
    await tick();
    afterSingle=fields;
    const batchStart=performance.now();
    for(let i=0;i<400;i++)seek((i*431)%1001);
    batch=performance.now()-batchStart;
    await tick();
  } finally {
    observer.disconnect();
    restored.reverse().forEach(reset=>reset());
  }
  const stats=(series:number[])=>{
    series.sort((a,b)=>a-b);
    return {median:series[80],p95:series[152],max:series[160]};
  };
  const box=stage.getBoundingClientRect();
  const mark=stage.querySelector('[data-role="factor"]')!.getBoundingClientRect();
  const hits=performance.now();
  let found=0;
  for(let i=0;i<500;i++){
    const inside=i%2===0;
    if(document.elementFromPoint(inside?mark.x+mark.width/2:box.left-6,inside?mark.y+mark.height/2:box.top)?.closest("[data-instance]"))found++;
  }
  return {blocked,marks:marks.length,retained:marks.every(node=>stage.contains(node)),
    changed:mutations.size,children,perFrame,identical:afterSingle-perFrame,fields,opacity,
    hitBatch:performance.now()-hits,found,batch,frame:stats(intervals),handler:stats(handlers)};
}

export async function allocations(page:Page,selector="input",maxTick=1000){
  const cdp=await page.context().newCDPSession(page);
  try{
    // A separate pass keeps profiler overhead out of the frame timings.
    await cdp.send("HeapProfiler.startSampling",{samplingInterval:512,
      includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true});
    await page.evaluate(({selector,maxTick})=>{
      const input=document.querySelector<HTMLInputElement>(selector)!;
      for(let i=0;i<2048;i++){
        input.value=String((i*431)%(maxTick+1));
        input.dispatchEvent(new Event("input",{bubbles:true}));
      }
    },{selector,maxTick});
    const {profile}=await cdp.send("HeapProfiler.stopSampling");
    const totals:Record<string,number>={};
    let sampled=0;
    function collect(node:typeof profile.head){
      const name=node.callFrame.url.split("/assets/")[1]?.split("-").slice(0,2).join("-");
      sampled+=node.selfSize;
      if(name)totals[name]=(totals[name]??0)+node.selfSize;
      for(const child of node.children??[])collect(child);
    }
    collect(profile.head);
    return {sampled,totals};
  }finally{await cdp.detach();}
}

export async function rendering(page:Page){
  const cdp=await page.context().newCDPSession(page);
  const counts:Record<string,number>={Layout:0,Paint:0,UpdateLayoutTree:0};
  const layers=new Set<string>();
  let most=0;
  cdp.on("LayerTree.layerTreeDidChange",event=>{
    for(const layer of event.layers??[])layers.add(layer.layerId);
    most=Math.max(most,event.layers?.length??0);
  });
  const complete=new Promise<void>(resolve=>cdp.once("Tracing.tracingComplete",()=>resolve()));
  cdp.on("Tracing.dataCollected",({value})=>{
    for(const event of value){
      const key=event["name"];
      if(typeof key==="string"&&event["ph"]==="X"&&Object.hasOwn(counts,key))counts[key]=counts[key]!+1;
    }
  });
  try{
    await cdp.send("LayerTree.enable");
    await cdp.send("Tracing.start",{categories:"devtools.timeline",transferMode:"ReportEvents"});
    await page.evaluate(async()=>{
      const input=document.querySelector<HTMLInputElement>("input")!;
      for(let i=0;i<=40;i++){
        input.value=String(i*25);
        input.dispatchEvent(new Event("input",{bubbles:true}));
        await new Promise(resolve=>requestAnimationFrame(resolve));
      }
    });
    await cdp.send("Tracing.end");
    await complete;
    return {...counts,mostLayers:most,layerIds:layers.size};
  }finally{await cdp.detach();}
}
