import {expect,test,type Page} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";

async function placements(page:Page) {
  return page.locator(".board").evaluateAll(stages=>stages.map(stage=>{
    const b=stage.getBoundingClientRect();
    return [...stage.querySelectorAll<SVGElement>("[data-cell]")].map(node=>{
      const r=node.getBoundingClientRect();
      return {id:node.getAttribute("data-cell")!,x:r.left-b.left,y:r.top-b.top,width:r.width,height:r.height,
        baseline:r.top-b.top+Number(node.dataset["baseline"]),carried:!!node.closest(".carried")};
    }).sort((a,b)=>a.id.localeCompare(b.id));
  }));
}

test("vacant row and transpose have matching KP and Grid positions under scrubbing, reversal and resize",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await visit(page,"vacant-row");
  const select=(name:string)=>page.getByRole("button",{name,exact:true});
  const seek=(v:number)=>scrub(page,v,".timeline input");
  const panels=page.locator(".board");
  await expect(panels.first()).toHaveAttribute("data-reads","0");
  await expect(panels.last()).toHaveAttribute("data-reads","42");
  const original=await page.locator('[data-cell="row.1.3"]').first().elementHandle();
  let worst=0;
  for(const p of [0,100,200,330,400,523,600,700,800,930,1000]){
    await seek(p);
    const [kp,grid]=await placements(page);
    expect(kp).toHaveLength(12);
    expect(grid).toHaveLength(12);
    for(const [i,point] of kp!.entries()){
      const actual=grid![i]!;
      expect(actual.id).toBe(point.id);
      expect(actual.carried).toBe(point.carried);
      const gap=Math.max(Math.abs(actual.x-point.x),Math.abs(actual.baseline-point.baseline));
      worst=Math.max(gap,worst);
      expect(gap,point.id+" at "+p+" "+JSON.stringify({actual,point})).toBeLessThan(.5);
    }
    if([200,400,600,1000].includes(p))await capture(page,info,"table-"+p);
  }
  console.log("max seat difference in CSS pixels",worst);
  expect(await page.evaluate(()=>{
    const observer=new MutationObserver(()=>{});
    document.querySelectorAll(".board").forEach(stage=>observer.observe(stage,{childList:true,attributes:true,subtree:true}));
    document.querySelector(".timeline input")!.dispatchEvent(new Event("input",{bubbles:true}));
    const writes=observer.takeRecords().length;
    observer.disconnect();
    return writes;
  })).toBe(0);
  await select("Reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(1000);
  await seek(500);
  await page.setViewportSize({width:375,height:840});
  await expect(panels.first()).toHaveAttribute("data-preparations","2");
  await expect(panels.last()).toHaveAttribute("data-reads","84");
  await capture(page,info,"table-phone");
  const [kp,grid]=await placements(page);
  expect(kp!.filter(c=>c.carried)).toHaveLength(4);
  for(const [i,c]of kp!.entries())expect(Math.abs(grid![i]!.baseline-c.baseline)).toBeLessThan(.5);
  expect(await original!.evaluate(node=>node.isConnected&&!!node.closest(".carried"))).toBe(true);
  await page.emulateMedia({reducedMotion:"reduce"});
  await select("Restore").press("Enter");
  await expect(page.locator(".carried [data-cell]")).toHaveCount(0);
  expect(await original!.evaluate(node=>node.isConnected)).toBe(true);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(page.locator("[data-cell]")).toHaveCount(0);
  expect(errors).toEqual([]);
});
