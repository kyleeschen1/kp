import {expect,test,type Page} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";
import {arrows} from "../src/experiments/math-layout/night/square-model.ts";

async function check(page:Page){
  const delta=await page.locator(".square-graph").evaluate((svg,edges)=>{
    let max=0;
    for(const {key,from,to} of edges){
      const line=svg.querySelector<SVGLineElement>('[data-arrow="'+key+'"]')!;
      const rule=svg.querySelector<SVGGElement>('[data-rule="'+key+'"]')!;
      const transform=rule.getScreenCTM()!;
      if (transform.b!==0||transform.c!==0)throw Error("label rotated");
      const glyph=rule.querySelector("text")!.getBoundingClientRect();
      const stage=svg.getBoundingClientRect();
      const em=stage.width/480*26;
      if (glyph.height<.4*em||glyph.height>1.7*em||glyph.left<stage.left||glyph.right>stage.right||
        glyph.top<stage.top||glyph.bottom>stage.bottom)throw Error("unbounded arrow label "+key);
      for(const [end,name] of [["1",from],["2",to]] as const) {
        const c=svg.querySelector<SVGCircleElement>('[data-node="'+name+'"] circle')!.getBoundingClientRect();
        const pt=new DOMPoint(Number(line.getAttribute("x"+end)),Number(line.getAttribute("y"+end))).matrixTransform(line.getScreenCTM()!);
        const gap=Math.abs(Math.hypot(pt.x-c.x-c.width/2,pt.y-c.y-c.height/2)-c.width/2);
        max=Math.max(max,gap);
      }
    }
    return max;
  },arrows);
  expect(delta).toBeLessThan(.5);
}

test("square to diamond stays attached and a shared answer does not certify the law",async({page},info)=>{
  await visit(page,"square");
  const label=await page.locator('[data-rule="f"] [data-instance]').first().elementHandle();
  await expect(page.locator("#verdict")).toContainText("every t");
  for(const p of [0,95,336,500,732,1000]){
    await scrub(page,p,".timeline input");
    await check(page);
  }
  const ink=page.locator(".square-graph");
  const original=await ink.innerHTML();
  await page.getByText("k(t) = 3t",{exact:true}).click();
  await expect(page.locator("#verdict")).toContainText("Same value here");
  await capture(page,info,"square-open");
  await page.getByRole("button",{name:"0",exact:true}).click();
  await expect(page.locator("#through")).toContainText("0 → 1 → 3");
  await expect(page.locator("#verdict")).toContainText("Different outputs");
  expect(await ink.innerHTML()).toEqual(original);
  await page.getByRole("button",{name:"Reverse"}).click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(1000);
  await scrub(page,342,".timeline input");
  await capture(page,info,"square-phone",375);
  await check(page);
  expect(await label!.evaluate(n=>n.isConnected)).toBe(true);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Square",exact:true}).press("Enter");
  await check(page);
  await expect(page.locator("#verdict")).toContainText("Different outputs");
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(ink).toHaveCount(0);
});
