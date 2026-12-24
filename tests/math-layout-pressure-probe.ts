// Serialized by Playwright. Profile seek handlers, frame pacing and retained
// identities in separate passes to keep MutationObserver out of the timing.
export async function measureGrid({scope,size}:{scope:string;size:number}){
  const select=document.querySelector<HTMLSelectElement>("#scope")!;
  const width=document.querySelector<HTMLSelectElement>("#size")!;
  const range=document.querySelector<HTMLInputElement>("#time input")!;
  const table=document.querySelector<HTMLElement>("#powers")!;
  const seek=(t:number)=>{range.value=String(t);range.dispatchEvent(new Event("input",{bubbles:true}));};
  const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
  const stats=(series:number[])=>{
    series.sort((a,b)=>a-b);
    return {median:series[Math.floor(series.length*.5)],p95:series[Math.floor(series.length*.95)],max:series.at(-1)};
  };
  const set=(el:HTMLSelectElement,value:string)=>{el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}));};
  const blocked:string[]=[],restore:(()=>void)[]=[];
  function guard(obj:object,key:string){
    const descriptor=Object.getOwnPropertyDescriptor(obj,key);
    if(!descriptor)throw new Error("Missing read "+key);
    const reject=()=>{blocked.push(key);throw Error("Forced geometry read "+key);};
    Object.defineProperty(obj,key,descriptor.get?{...descriptor,get:reject}:{...descriptor,value:reject});
    restore.push(()=>Object.defineProperty(obj,key,descriptor));
  }
  const mutations=new Set<Node>(),observer=new MutationObserver(()=>{});
  const setup:number[]=[],attach:number[]=[],handlers:number[]=[],intervals:number[]=[];
  try{
    for(const key of ["getBoundingClientRect","getClientRects","clientWidth","clientHeight","scrollWidth","scrollHeight"])
      guard(Element.prototype,key);
    for(const key of ["offsetWidth","offsetHeight","offsetTop","offsetLeft"])guard(HTMLElement.prototype,key);
    for(const key of ["getBBox","getCTM","getScreenCTM"])guard(SVGGraphicsElement.prototype,key);
    guard(SVGTextContentElement.prototype,"getComputedTextLength");
    guard(window,"getComputedStyle");
    seek(0);
    set(select,scope);
    if(width.value!==String(size)){
      for(let sample=0;sample<5;sample++){
        set(width,String(size));
        setup.push(Number(table.dataset["prepareMs"]));
        attach.push(Number(table.dataset["mountMs"]));
        await tick();
      }
    }
    const paths=Array.from(table.querySelectorAll("path"));
    const enabled=Array.from(table.querySelectorAll("button.moves path"));
    const enabledPaths=new Set<Node>(enabled);
    for(const t of [500,20,806,1000,193,790,0])seek(t);
    await tick();let previous=await tick();
    for(let i=1;i<=60;i++){
      const start=performance.now();
      seek(Math.round(i<=25?i*32:i<=40?800-(i-25)*40:200+(i-40)*40));
      handlers.push(performance.now()-start);
      const at=await tick();intervals.push(at-previous);previous=at;
    }
    const batchStart=performance.now();
    for(let i=0;i<120;i++)seek(i*431%1001);
    const batchMs=performance.now()-batchStart;
    seek(0);
    await tick();
    observer.observe(table,{attributes:true,subtree:true,childList:true});
    for(const t of [340,500,613,820,1000,0]){
      seek(t);
      for(const record of observer.takeRecords()){
        if(record.type==="childList")throw new Error("Rebuilt a cell on seek");
        if(record.target instanceof SVGPathElement)mutations.add(record.target);
      }
    }
    seek(0);
    const redundant=observer.takeRecords().length;
    return {scope,size,setup:setup.length?stats(setup):null,attach:attach.length?stats(attach):null,
      handlerMs:stats(handlers),rafMs:stats(intervals),batchMs,blocked,
      cells:table.querySelectorAll("button").length,active:table.querySelectorAll("button.moves").length,
      glyphs:paths.length,unique:new Set(paths.map(p=>p.getAttribute("data-address"))).size,
      eligible:enabled.length,changed:mutations.size,outside:[...mutations].filter(p=>!enabledPaths.has(p)).length,
      retained:paths.every(p=>table.contains(p)),redundant};
  }finally{
    observer.disconnect();restore.reverse().forEach(f=>f());
  }
}
