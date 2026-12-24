import { expect, test } from "@playwright/test";
import { visit,capture } from "./math-layout-study.ts";

test("a quiet graph keeps the selected guide distinct in light and dark reading",async({page},info)=>{
  await visit(page,"same-function");
  for(const colorScheme of ["light","dark"] as const){
    await page.emulateMedia({colorScheme});
    const stats=await page.evaluate(()=>{
      const style=(query:string)=>getComputedStyle(document.querySelector(query)!);
      return {
        curve:style(".plot svg > line").stroke, ink:style("body").color,
        guide:style(".plot [stroke-dasharray]").stroke,
        prose:style(".lead").fontSize, button:style(".play").fontSize, note:style(".eyebrow").fontSize
      };
    });
    expect(stats.curve).toBe(stats.ink);
    expect(stats.curve).not.toBe(stats.guide);
    expect(new Set([stats.prose,stats.button,stats.note]).size).toBeLessThanOrEqual(2);
    await capture(page,info,"reading-"+colorScheme,colorScheme==="light"?1200:390);
  }
});
