import { expect, test } from "@playwright/test";
import { visit } from "./math-layout-study.ts";
import { operatorCases } from "../src/experiments/math-layout/operator-cases.ts";

test("operator sheet compares actual sizes and composite advances in both styles", async ({page}, info) => {
  await page.setViewportSize({width:1340,height:890});
  await page.goto("/experiments/math-layout/?set=operators&guides=1");
  for (const style of ["display","text"]) {
    if (style === "text") await page.locator('input[value=text]').check({force:true});
    const sheet = page.locator("#sheet");
    await expect(sheet).toHaveAttribute("aria-busy","false");
    await expect(sheet.locator(".case")).toHaveCount(operatorCases.length);
    await expect(sheet.locator(".gap,.failure")).toHaveCount(0);
    await expect(sheet.locator(".katex")).toHaveCount(operatorCases.length);
    await expect(sheet.locator("[data-mml-node=math]")).toHaveCount(operatorCases.length);
    for (const id of ["integral", "double", "triple", "contour", "prod", "bigcup"]) {
      const r = await page.locator("#"+id).evaluate(host => {
        const sign = host.querySelector<SVGTextElement>(".ink text")!;
        const face = sign.getAttribute("font-family")!;
        const rect = (e:Element) => e.getBoundingClientRect();
        const ref = host.querySelector<HTMLElement>(".op-symbol")!;
        const row = host.querySelectorAll(".ink");
        const em = parseFloat(getComputedStyle(row[0]!).fontSize);
        return {face, ref:getComputedStyle(ref).fontFamily, ready:document.fonts.check("24px "+face),
          advance:sign.getComputedTextLength()/1000, refAdvance:rect(ref).width/em,
          kp:rect(row[0]!).width/em, ka:rect(row[1]!).width/em};
      });
      expect(r.ready).toBeTruthy();
      expect(r.ref).toContain(r.face);
      expect(r.face).toBe(style==="text"?"KaTeX_Size1":"KaTeX_Size2");
      expect(Math.abs(r.advance-r.refAdvance),JSON.stringify({id,r})).toBeLessThan(.02);
      expect(Math.abs(r.kp-r.ka),JSON.stringify({id,r})).toBeLessThan(.09);
    }
    await page.screenshot({path:info.outputPath("operators-"+style+".png")});
  }
  await page.setViewportSize({width:360,height:760});
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("moving quotient uses the display sign with a single numerator owner",async ({page},info)=>{
  await visit(page,"near-misses&at=1000");
  const stage=page.locator(".alignment svg");
  await expect(stage.locator('[font-family=KaTeX_Size2]')).toHaveCount(2);
  await expect(stage.locator('[data-part$=division] [data-instance*=top]')).toHaveCount(0);
  await stage.screenshot({path:info.outputPath("moving-integral.png")});
});
