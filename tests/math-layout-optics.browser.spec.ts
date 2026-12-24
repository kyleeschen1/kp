import { expect,test } from "@playwright/test";
import { enclosureCases } from "../src/experiments/math-layout/enclosure-cases.ts";

test("enclosure variants share the body size and link to both reference engines at the same row",async({page},info)=>{
  await page.setViewportSize({width:1420,height:850});
  await page.goto("/experiments/math-layout/?set=enclosures&size=27&guides=1#deep");
  const sheet=page.locator("#sheet");
  const ready = async()=>{
    await expect(sheet).toHaveAttribute("aria-busy","false");
    await expect(sheet.locator(".failure,.gap")).toHaveCount(0);
    await expect(sheet.locator("math")).toHaveCount(enclosureCases.length);
    await expect(sheet.locator(".case")).toHaveCount(enclosureCases.length);
  };
  await ready();
  const widths=await page.locator("#baseline .ink").evaluateAll(inks=>inks.map(e=>e.getBoundingClientRect().width));
  expect(new Set(widths).size).toBe(1);
  const vals=await page.locator("#deep .ink").evaluateAll(inks=>inks.map(ink=>[...ink.querySelectorAll("text")]
    .filter(t=>t.textContent==="j").map(t=>t.getScreenCTM()!.a)));
  expect(vals[1]![1]!).toBeLessThan(vals[0]![1]!);
  expect(vals[2]![1]).toBeCloseTo(vals[0]![1]!,4);
  await page.screenshot({path:info.outputPath("optics.png")});
  await page.locator("#alternative").click();
  await ready();
  await expect(page).toHaveURL(/set=mixed.*#deep/);
  expect(await page.locator("#size").inputValue()).toBe("27");
  for(const id of ["bell","deviations","spread"])await page.locator("#"+id)
    .screenshot({path:info.outputPath("optics-"+id+".png")});
  await page.getByText("Inline",{exact:true}).click();
  await ready();
  await page.setViewportSize({width:360,height:785});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
