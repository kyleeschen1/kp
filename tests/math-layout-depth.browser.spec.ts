import {test,expect,type Page} from "@playwright/test";
import {camera,terms,depth} from "../src/experiments/math-layout/night/depth-product.ts";
import {capture,scrub,visit} from "./math-layout-study.ts";
import {decodePngRgba} from "./helpers/png-raster-diff.ts";

async function unobscured(page:Page){
  const node=page.locator('.bead[aria-pressed="true"]');
  const color=await node.evaluate(n=>getComputedStyle(n).backgroundColor.match(/\d+/g)!.map(Number));
  const {width,height,pixels}=decodePngRgba(await node.screenshot());
  for(const fx of [.26,.74])for(const fy of [.25,.75]){
    const offset=4*(Math.floor(fy*height)*width+Math.floor(fx*width));
    color.forEach((v,i)=>expect(Math.abs(pixels[offset+i]!-v),"label interior occluded").toBeLessThan(12));
  }
}

async function checkProjection(page:Page,p:number){
  const result=await page.locator(".camera").evaluate(host=>{
    const box=host.getBoundingClientRect();
    return {width:box.width,items:Array.from(host.querySelectorAll<HTMLElement>(".bead")).map(button=>{
      const b=button.getBoundingClientRect();
      const x=b.x+b.width/2,y=b.y+b.height/2;
      const hit=document.elementFromPoint(x,y);
      return {id:button.dataset["term"],found:hit===button,x:x-box.x,y:y-box.y,ratio:b.width/b.height};
    })};
  });
  let gap=0;
  expect(result.items).toHaveLength(18);
  for(const [i,item] of result.items.entries()){
    const term=terms[i]!,expected=camera(p).project(term),scale=result.width/depth.width;
    const error=Math.hypot(item.x-expected.x*scale,item.y-expected.y*scale);
    expect(item.id).toBe(term.id);
    expect(item.found,JSON.stringify(item)).toBe(true);
    expect(item.ratio).toBeCloseTo(1,3);
    expect(error).toBeLessThan(.5);
    gap=Math.max(gap,error);
  }
  return gap;
}
test("a dot and a depth layer share the same clickable term through camera turns",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await visit(page,"depth-box");
  const bead=page.locator('.bead[aria-pressed="true"]');
  const at=(v:number)=>scrub(page,v,".timeline input");
  const pin=await bead.elementHandle();
  const match=async()=>{
    const id=await bead.getAttribute("data-term");
    for(const source of [".flat",".summands"])
      await expect(page.locator(source+' [aria-pressed="true"]')).toHaveAttribute("data-term",id!);
  };
  await expect(page.locator(".focus-term h3")).toContainText("T₂₃₂");
  await expect(bead).toHaveText("0");
  await match();
  let worst=0;
  await unobscured(page);
  for(const v of [0,345,500,720,1000]){
    await at(v);
    await page.locator(".holder").scrollIntoViewIfNeeded();
    worst=Math.max(worst,await checkProjection(page,v/1000));
    await match();
    if(v===1000)await capture(page,info,"depth-right");
  }
  await page.locator(".bead").first().click();
  await expect(page.locator(".focus-term h3")).toContainText("T₁₁₁");
  await match();
  await page.locator(".flat button").nth(4).press("Enter");
  await page.locator(".summands button").last().click();
  await match();
  await expect(page.locator("#sum")).toContainText("(−2) + 3 + 0 = 1");
  expect(await pin!.evaluate(n=>n.getAttribute("aria-pressed"))).toBe("true");
  await page.locator(".reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(1000);
  await at(0);
  await page.setViewportSize({width:360,height:820});
  await page.locator(".holder").scrollIntoViewIfNeeded();
  await page.emulateMedia({colorScheme:"dark",reducedMotion:"reduce"});
  await capture(page,info,"depth-phone");
  await unobscured(page);
  worst=Math.max(worst,await checkProjection(page,0));
  await page.getByRole("button",{name:"Next",exact:true}).click();
  await page.locator(".holder").scrollIntoViewIfNeeded();
  worst=Math.max(worst,await checkProjection(page,.5));
  console.log("Maximum projected error",worst);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(bead).toHaveCount(0);
  expect(errors).toEqual([]);
});
