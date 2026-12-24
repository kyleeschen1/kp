import {test,expect,type Page} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";

async function measure(page:Page){
  return page.locator(".prose article").evaluateAll(cards=>cards.map(card=>{
    const at=(s:string)=>card.querySelector<HTMLElement>(s)!;
    const rect=(s:string)=>at(s).getBoundingClientRect();
    const column=rect(".column");
    const inline=card.querySelector<SVGTextElement>(".fit text")!;
    const point=inline.getStartPositionOfChar(0).matrixTransform(inline.getScreenCTM()!);
    const neighbor=rect(".neighbor");
    const round=(v:number)=>Math.round(v*100)/100;
    const lines=rect(".intro").height/parseFloat(getComputedStyle(at(".intro")).lineHeight);
    const hit=[...card.querySelectorAll<HTMLButtonElement>("button:not([hidden])")].map(b=>{
      const glyph=b.closest(".fit")?inline:card.querySelector<SVGTextElement>('[data-role="'+b.dataset["choice"]+'"]')!;
      const {x,y,width,height}=glyph.getBBox();
      const center=new DOMPoint(x+width/2,y+height/2).matrixTransform(glyph.getScreenCTM()!);
      const box=b.getBoundingClientRect();
      return center.x>=box.left&&center.x<=box.right&&center.y>=box.top&&center.y<=box.bottom;
    });
    return {lines:Math.round(lines),baseline:round(point.y-rect(".phrase i").top),
      word:[round(neighbor.left-column.left),round(neighbor.top-column.top)],
      next:round(rect(".after").top-column.top),width:round(column.width),
      overflow:at(".column").scrollWidth-at(".column").clientWidth,hit};
  }));
}

test("prose holds a baseline through line wraps and settles before resizing",async({page},info)=>{
  await visit(page,"prose");
  const at=(v:number)=>scrub(page,v,".timeline input");
  for(const mode of ["Full","Narrow","Phone"]){
    if(mode==="Phone")await page.setViewportSize({width:375,height:825});
    else await page.getByRole("button",{name:mode,exact:true}).click();
    const samples:Awaited<ReturnType<typeof measure>>[]=[];
    for(const t of [0,250,500,750,910,1000,0]){
      await at(t);
      const pair=await measure(page);
      for(const item of pair){
        expect(Math.abs(item.baseline)).toBeLessThan(.5);
        expect(item.hit.every(Boolean)).toBe(true);
        expect(item.overflow).toBeLessThanOrEqual(1);
      }
      samples.push(pair);
      if(t===1000&&mode==="Narrow")await capture(page,info,"prose-narrow");
      if(t===0&&mode==="Full")await capture(page,info,"prose");
    }
    expect(samples.at(-1)).toEqual(samples[0]);
    const held=samples.map(a=>a[0]!),moving=samples.map(a=>a[1]!);
    expect(new Set(held.map(a=>a.next)).size).toBe(1);
    expect(held.every(a=>a.word.join()===held[0]!.word.join())).toBe(true);
    expect(moving[1]!.next-moving[0]!.next).toBeGreaterThan(20);
    expect(moving[1]!.next).toBe(moving[2]!.next);
    expect(moving[1]!.word).not.toEqual(moving[0]!.word);
    console.log("paragraph",mode,JSON.stringify([0,1,3,5].map(i=>samples[i])));
  }
  const compact=page.locator(".prose .settle");
  await at(1000);
  await compact.locator(".fit button").click();
  await expect(page.locator(".picked")).toContainText("Inline a");
  await compact.locator("[data-choice=copy]").click();
  await expect(page.locator(".picked")).toContainText("a in ac");
  await at(500);
  await compact.locator("[data-choice=factor]").press("Enter");
  await expect(page.locator(".picked")).toContainText("Common a");
  await capture(page,info,"prose-mobile");
  await page.locator(".timeline .reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(500);
  await at(0);
  await expect(compact.locator("[data-choice=copy]")).toBeHidden();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(compact).toHaveCount(0);
});
