import {test,expect,type Locator} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";
import {decodePngRgba} from "./helpers/png-raster-diff.ts";

async function continuous(stage:Locator){
  const height=Number(await stage.getAttribute("data-height"));
  const raster=decodePngRgba(await stage.screenshot({scale:"css"}));
  const em=raster.height/4.4;
  for(const right of [false,true]){
    const rows:number[]=[];
    for(let i=0;i<raster.height;i++){
      let total=0;
      for(let j=0;j<raster.width*.23;j++){
        const col=right?raster.width-1-j:j;
        if(raster.pixels[4*(raster.width*i+col)]!<155)total++;
      }
      rows.push(total);
    }
    const start=rows.findIndex(v=>v>0),end=rows.length-1-rows.reverse().findIndex(v=>v>0);
    rows.reverse();
    expect(Math.abs((start+end)/2-raster.height/2)).toBeLessThan(2);
    expect(Math.abs(end-start+1-em*height)).toBeLessThan(3);
    // Separate both broad terminals from the stem at the displayed scale.
    const tip=Math.ceil(em*.14);
    const stroke=rows.slice(start+tip,end+1-tip);
    expect(Math.min(...rows.slice(start,end+1)),"gap inside "+(right?"right":"left")+" bracket").toBeGreaterThan(0);
    expect(Math.max(...stroke)-Math.min(...stroke)).toBeLessThanOrEqual(2);
    for(const section of [rows.slice(start,start+tip),rows.slice(end+1-tip,end+1)])
      expect(Math.max(...section)).toBeGreaterThan(2*Math.max(...stroke));
  }
}
test("assembled bracket joins stay closed through the third row while both references and the original gap remain",async({page},info)=>{
  await visit(page,"enclosures");
  const art=page.locator(".enclosure .stage svg");
  const seek=(v:number)=>scrub(page,v,".timeline input");
  const original=await art.locator("[data-cell]").first().elementHandle();
  for (const p of [0,100,200,300,400,500,750,1000,245]){
    await seek(p);
    if(p===0)await capture(page,info,"brackets-start");
    await continuous(art);
    if(p===1000)await capture(page,info,"brackets-full");
  }
  await page.getByRole("checkbox").check();
  await seek(500);
  await capture(page,info,"brackets-guides");
  await page.getByRole("checkbox").uncheck();
  await continuous(art);
  await page.locator(".reference-pair summary").click();
  await expect(page.locator("[data-engine=KaTeX] .katex")).toHaveCount(2);
  await expect(page.locator("[data-engine=MathJax] > svg")).toHaveCount(2);
  await expect(page.locator("[data-engine=KP]").last()).toContainText("assembled delimiter");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Three rows"}).press("Enter");
  await capture(page,info,"brackets-phone",365);
  await continuous(art);
  expect(await original!.evaluate(n=>n.isConnected)).toBe(true);
  await page.getByText("Back",{exact:true}).click();
  await expect(art.locator("[data-cell]").last()).toHaveAttribute("transform",/scale\(0\)/);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(art).toHaveCount(0);
});
