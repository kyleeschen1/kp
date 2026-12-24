import { test,expect } from "@playwright/test";
import { lesson,capture,scrub } from "./math-layout-course.ts";
import { tallCases } from "../src/experiments/math-layout/face/tall-cases.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
import { ink } from "../src/experiments/math-layout/face/box.ts";

test("inspect addressable math paths and two script forms with the reference engines blocked",async({page},info)=>{
  const requested:string[]=[];
  await page.route(/katex|mathjax|tex-svg|\.woff|\.otf/i,route=>{requested.push(route.request().url());return route.abort();});
  const root=await lesson(page,"tall-math",1220,true);
  await expect(root.locator("#ownership")).toContainText("coordinate · inner · distance");
  await capture(page,info,"degree");
  await root.locator('[data-symbol="j"]').click();
  await expect(root.locator("#measure")).toContainText("Script depth 2");
  await root.locator("#guides").check();
  await scrub(page,54,"#glass");
  await root.locator("#restore").click();
  await expect(root.locator("#measure")).toContainText("Size 0.5 em");
  await expect(root.locator("#glass")).toHaveValue("54");
  await capture(page,info,"degree-guide");
  await root.locator("#guides").uncheck();
  for(const sample of tallCases){
    await root.locator("#shape").selectOption(sample.id);
    const {marks,rise}=typeset(sample.notation);
    const measured=await root.locator("[data-address]").evaluateAll(paths=>paths.map(p=>{
      const b=p.getBoundingClientRect(),v=p.closest("svg")!.getBoundingClientRect();
      return {x:b.x-v.x,y:b.y-v.y,w:b.width,h:b.height};
    }));
    expect(measured).toHaveLength(marks.length);
    for(const [i,m] of marks.entries()){
      const b=ink(m),r=measured[i]!;
      expect(Math.max(Math.abs(r.w-54*(b.right-b.left)),Math.abs(r.h-54*(b.bottom-b.top)),
        Math.abs(r.x-54*b.left),Math.abs(r.y-54*(b.top+rise))),m.id).toBeLessThan(.09);
    }
    if(sample.id==="columns"){
      // Measure the entire straight bracket stem in raster ink. Equal
      // geometry alone missed darker antialiased edges at connector overlaps.
      const variance=await root.locator(".equation-face").evaluate(async node=>{
        const copy=node.cloneNode(true) as SVGSVGElement;
        const size=copy.viewBox.baseVal;
        const k=54;
        copy.removeAttribute("style");
        copy.setAttribute("width",String(size.width*k));copy.setAttribute("height",String(size.height*k));
        const img=new Image();
        img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(copy));
        await img.decode();
        const canvas=document.createElement("canvas");
        canvas.width=Math.ceil(size.width*k);canvas.height=Math.ceil(size.height*k);
        const ctx=canvas.getContext("2d")!;ctx.drawImage(img,0,0,size.width*k,size.height*k);
        const widths:number[]=[];
        for(let y=k;y<canvas.height-k;y++){
          const data=ctx.getImageData(0,y,k/2,1).data;
          let amount=0;
          for(let i=3;i<data.length;i+=4)amount+=data[i]!;
          widths.push(amount/255);
        }
        return {min:Math.min(...widths),max:Math.max(...widths)};
      });
      console.log("KP Equation bracket stem at 54px",variance);
      expect(variance.min).toBeGreaterThan(2.9);
      expect(variance.max-variance.min).toBeLessThan(.06);
    }
    await root.locator("#specimen").screenshot({path:info.outputPath(sample.id+"-face.png")});
  }
  const fragment=root.locator('[data-address*=".piece"]').first();
  await fragment.click();
  await expect(fragment).toHaveAttribute("fill","currentColor");
  await root.locator('[data-symbol="x"]').first().click();
  await expect(fragment).toHaveAttribute("fill","none");
  await root.locator("#optics").selectOption("bounded");
  await root.locator("#text").check();
  await capture(page,info,"degree-small",375);
  expect(requested).toEqual([]);
});
