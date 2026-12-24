import type {Page} from "@playwright/test";

// Thread-local durations can overlap. In particular, raster workers can
// run concurrently with each other and with layout on the main thread.
export async function renderingTime(page:Page,work:()=>Promise<void>){
  const cdp=await page.context().newCDPSession(page);
  const events:Record<string,{calls:number;ms:number}>={};
  for(const name of ["Paint","Layout","PrePaint","UpdateLayoutTree","RasterTask","CompositeLayers","DroppedFrame","BeginFrame"])
    events[name]={calls:0,ms:0};
  const done=new Promise<void>(resolve=>cdp.once("Tracing.tracingComplete",()=>resolve()));
  cdp.on("Tracing.dataCollected",({value})=>{
    for(const event of value){
      const name=event["name"],duration=event["dur"];
      if(name==="DroppedFrame"||name==="BeginFrame"){events[name]!.calls++;continue;}
      if(typeof name!=="string"||event["ph"]!=="X"||typeof duration!=="number"||!Object.hasOwn(events,name))continue;
      const item=events[name]!;
      item.calls++;item.ms+=duration/1000;
    }
  });
  try{
    await cdp.send("Tracing.start",{categories:"devtools.timeline,disabled-by-default-devtools.timeline,disabled-by-default-devtools.timeline.frame",transferMode:"ReportEvents"});
    try{await work();}
    finally{await cdp.send("Tracing.end");await done;}
    for(const item of Object.values(events))item.ms=Number(item.ms.toFixed(2));
    return events;
  }finally{await cdp.detach();}
}
