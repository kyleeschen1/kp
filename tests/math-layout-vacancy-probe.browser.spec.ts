import {test,expect} from "@playwright/test";
import {visit} from "./math-layout-study.ts";

test("measure one prepared vacancy pass per engine without synchronous geometry reads",async({page,browser})=>{
  for (const engine of ["kp","grid"]) {
    await visit(page,"vacant-row&only="+engine,{built:true});
    const result=await page.evaluate(async()=>{
      const stage=document.querySelector<HTMLElement>(".board")!;
      const range=document.querySelector<HTMLInputElement>(".timeline input")!;
      const initial=Array.from(stage.querySelectorAll("[data-cell]"));
      const marks=stage.querySelectorAll("[data-instance]").length;
      const sample=(v:number)=>{
        range.value=String(v);
        range.dispatchEvent(new Event("input",{bubbles:true}));
      };
      const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
      const sorted=(a:number[])=>a.sort((x,y)=>x-y);
      let reads=0,parents=0,styles=0;
      const box=Element.prototype.getBoundingClientRect;
      const list=Element.prototype.getClientRects;
      const glyph=SVGGraphicsElement.prototype.getBBox;
      const css=window.getComputedStyle;
      await tick();
      await tick();
      const initialMs=stage.dataset["setupMs"];
      const observer=new MutationObserver(items=>{
        for(const item of items){
          if(item.type==="childList") parents+=item.addedNodes.length;
          if(item.attributeName==="style") styles++;
        }
      });
      const intervals:number[]=[],work:number[]=[];
      let batchMs=0;
      try{
        Element.prototype.getBoundingClientRect=function(){reads++;return box.call(this);};
        Element.prototype.getClientRects=function(){reads++;return list.call(this);};
        SVGGraphicsElement.prototype.getBBox=function(){reads++;return glyph.call(this);};
        window.getComputedStyle=(e,pseudo)=>{reads++;return css(e,pseudo);};
        observer.observe(stage,{attributes:true,childList:true,subtree:true});
        let prev=await tick();
        // Include exact initial and final states, reverse the whole sequence
        // and then use a separate batch of direct, nonadjacent seeks.
        for(let i=0;i<=120;i++){
          const start=performance.now();
          sample(Math.round((60-Math.abs(60-i))*1000/60));
          work.push(performance.now()-start);
          const now=await tick();
          intervals.push(now-prev);
          prev=now;
        }
        const start=performance.now();
        for(let i=0;i<120;i++)sample((i*431)%1001);
        batchMs=performance.now()-start;
        await tick();
      } finally {
        observer.disconnect();
        Element.prototype.getBoundingClientRect=box;
        Element.prototype.getClientRects=list;
        SVGGraphicsElement.prototype.getBBox=glyph;
        window.getComputedStyle=css;
      }
      return {platform:navigator.platform,dpr:devicePixelRatio,
        initialMs,placements:Number(stage.dataset["reads"]),reads,styles,parents,cells:initial.length,marks,
        retained:initial.every(node=>node.isConnected&&stage.contains(node)),
        frameMedian:sorted(intervals)[60],frame95:intervals[114],event95:sorted(work)[114],batchMs};
    });
    expect(result.reads).toBe(0);
    expect(result.retained).toBe(true);
    expect(result.cells).toBe(12);
    expect(result.placements).toBe(engine==="kp"?0:42);
    expect(result.parents).toBeGreaterThan(0);
    await page.setViewportSize({width:375,height:800});
    await expect(page.locator(".board")).toHaveAttribute("data-preparations","2");
    const resizeMs=await page.locator(".board").getAttribute("data-setup-ms");
    console.log("VACANCY",JSON.stringify({engine,browser:browser.version(),...result,resizeMs}));
  }
});
