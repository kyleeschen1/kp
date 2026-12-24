import type {Page} from "@playwright/test";
declare global {interface Window { restoreLayoutProbe?:()=>string[] }}

// Instrument only the measured interval. The surrounding harness must be
// free to scroll into view, take screenshots and measure its own viewport.
export async function withoutLayout<T>(page:Page,run:()=>Promise<T>){
  await page.evaluate(()=>{
    const undo:(()=>void)[]=[],blocked:string[]=[];
    function guard(o:object,name:string){
      const d=Object.getOwnPropertyDescriptor(o,name);
      if(!d)throw new Error("Missing geometry check "+name);
      function reject(){blocked.push(name);throw new Error("Unexpected synchronous read "+name);}
      Object.defineProperty(o,name,d.get?{...d,get:reject}:{...d,value:reject});
      undo.push(()=>Object.defineProperty(o,name,d));
    }
    for(const key of ["getBoundingClientRect","getClientRects","clientWidth","clientHeight","scrollWidth","scrollHeight"])
      guard(Element.prototype,key);
    for(const key of ["offsetWidth","offsetHeight","offsetTop","offsetLeft"])guard(HTMLElement.prototype,key);
    for(const key of ["getBBox","getCTM","getScreenCTM"])guard(SVGGraphicsElement.prototype,key);
    guard(SVGTextContentElement.prototype,"getComputedTextLength");
    guard(window,"getComputedStyle");
    window.restoreLayoutProbe=()=>{undo.reverse().forEach(f=>f());return blocked;};
  });
  try{return await run();}
  finally{
    const failures=await page.evaluate(()=>{
      const restore=window.restoreLayoutProbe!;
      delete window.restoreLayoutProbe;
      return restore();
    });
    if(failures.length)throw new Error("Blocked geometry reads: "+failures.join(", "));
  }
}
