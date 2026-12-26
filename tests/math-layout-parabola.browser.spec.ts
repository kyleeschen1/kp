import {test,expect} from "@playwright/test";
import {decodePngRgba} from "./helpers/png-raster-diff.ts";

const url="/experiments/math-layout/parabola.html";
test.use({deviceScaleFactor:2,javaScriptEnabled:false});

test("parabola layout studio reads the same point across widths",async({page},info)=>{
  await page.goto(url);
  await expect(page.getByRole("img",{name:"A point on a parabola"})).toBeVisible();
  for(const width of [709,390,320,560]){
    await page.setViewportSize({width,height:width===709?350:760});
    const image=decodePngRgba(await page.screenshot({path:info.outputPath("plot"+width+".png")}));
    const figure=page.locator(".graph");
    const box=(await figure.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.width).toBeCloseTo(width,0);
    // Both projections must reach the same point on the rendered curve
    // even when the outer columns have been cropped on a small screen.
    const distances=await figure.evaluate(el=>{
      const guides=el.querySelector<SVGPathElement>(".guide")!;
      const curve=el.querySelector<SVGPathElement>(".curve")!;
      const dot=el.querySelector("circle")!;
      const x=dot.cx.baseVal.value,y=dot.cy.baseVal.value;
      const horizontal=guides.getPointAtLength(0);
      const vertical=guides.getPointAtLength(guides.getTotalLength()/2+.01);
      let lo=0,hi=curve.getTotalLength();
      for(let i=0;i<18;i++){
        const mid=(lo+hi)/2;
        if(curve.getPointAtLength(mid).x<x)lo=mid;
        else hi=mid;
      }
      const p=curve.getPointAtLength(hi);
      return {gap:Math.hypot(p.x-x,p.y-y),run:x-horizontal.x,rise:vertical.y-y};
    });
    expect(distances.gap).toBeLessThan(.05);
    expect(distances.run).toBeCloseTo(distances.rise,1);
    for(const group of [".horizontal",".function",".point"]){
      const label=(await page.locator(group).boundingBox())!;
      expect(label.x+label.width).toBeLessThan(width);
    }
    if(width!==709)continue;
    expect([image.width,image.height]).toEqual([1418,700]);
    const at=(x:number,y:number)=>{
      const index=4*(image.width*y+x);
      return Buffer.from(image.pixels.subarray(index,index+3)).toString("hex");
    };
    const samples={field:at(15,120),grid:at(88,175),axis:at(705,160),
      point:at(910,240),guide:at(910,304),vertex:at(705,445)};
    console.log("Parabola swatches",samples);
    expect(samples).toEqual({field:"242526",grid:"363839",axis:"858684",
      point:"bca47a",guide:"71899e",vertex:"d5d2c8"});
  }
});
test("built parabola is present without a client module",async({page})=>{
  await page.goto("http://127.0.0.1:4218"+url);
  await expect(page.locator(".curve")).toBeVisible();
  await expect(page.locator("script")).toHaveCount(0);
  await expect(page.locator("desc")).toContainText("At x = 2, the height is 2");
});
