import {test,expect} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";
import {opticalFamily,pathFor} from "../src/experiments/math-layout/studies/optical-forms.ts";

test("optical drawings compare the true masters and preserve a distinct traveling coefficient",async({page},info)=>{
  const root=await lesson(page,"optical&at=640",1220,true);
  const time=(v:number)=>scrub(page,v,".timeline input");
  const coefficient=root.locator('[data-part="coefficient"]');
  const pose=()=>root.locator(".trial").innerHTML();
  const mid=await pose();
  await expect(coefficient).toHaveAttribute("data-glyph","between");
  await expect(coefficient).toHaveAttribute("opacity","1");
  await expect(coefficient).toHaveAttribute("data-origin",/power/);
  await expect(root.locator('[data-part="power"]')).toHaveAttribute("opacity","1");
  await capture(page,info,"optical-power");
  await time(0);
  await expect(root.locator('[data-optical="u1D465"]')).toHaveCount(3);
  await expect(coefficient).toHaveAttribute("opacity","0");
  await time(1000);
  await expect(root.locator('[data-optical="u1D465.sts"]')).toHaveCount(1);
  await expect(coefficient).toHaveAttribute("data-glyph","two");
  await expect(root.locator(".powers .note")).toContainText("0.396");
  await root.locator(".reverse").click();
  await expect.poll(async()=>Number(await root.locator(".timeline input").inputValue())).toBeLessThan(1000);
  await time(640);
  expect(await pose()).toEqual(mid);
  const original=await root.locator(".drawings").innerHTML();
  for(const [id,v] of [["design-width",112],["optical-size",186],["design-weight",8],["slant",-13]] as const)
    await scrub(page,v,"#"+id);
  expect(await root.locator(".drawings").innerHTML()).not.toEqual(original);
  await capture(page,info,"optical-small",380);
  await root.locator(".axes button").click();
  expect(await root.locator(".drawings").innerHTML()).toEqual(original);
  await root.locator(".audit summary").click();
  await expect(root.locator(".audit tbody tr")).toHaveCount(246);
  console.log(await root.locator(".audit .warnings").textContent());
  await expect(root.locator(".audit .report")).toContainText("Only 21");
  await root.getByRole("button",{name:"2 · Upright",exact:true}).click();
  await expect(root.locator(".previews canvas")).toHaveCount(4);
  await expect(root.locator(".previews")).toContainText("2 at 13.5");
  await page.setViewportSize({width:1150,height:850});
  await root.locator(".audit").screenshot({path:info.outputPath("optical-audit.png")});
  await page.setViewportSize({width:380,height:880});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await root.locator(".play").click();
  await expect(root.locator(".timeline input")).toHaveValue("640");
});
test("normalized curves keep the source contour at each native drawing",async({page})=>{
  const masters=[..."xo2"].flatMap(s=>opticalFamily(s).masters.map(m=>[m.d,pathFor(m.shape)]));
  const worst=await page.evaluate(paths=>{
    const ctx=new OffscreenCanvas(900,780).getContext("2d",{willReadFrequently:true})!;
    const sample=(d:string)=>{
      ctx.setTransform(1,0,0,-1,25,720);
      ctx.clearRect(-25,-60,900,780);ctx.fill(new Path2D(d));
      return ctx.getImageData(0,0,900,780).data;
    };
    return Math.max(...paths.map(([a,b])=>{
      const x=sample(a!),y=sample(b!);
      let area=0,difference=0;
      for(let i=3;i<x.length;i+=4){
        area+=x[i]!;difference+=Math.abs(x[i]!-y[i]!);
      }
      return difference/area;
    }));
  },masters);
  console.log("Optical master raster deviation",worst);
  expect(worst).toBeLessThan(.003);
});
