import { test,expect } from "@playwright/test";
import { capture,lesson,scrub } from "./math-layout-course.ts";

test("replay the extra one without losing the displayed endpoint or changing the integral source",async({page},info)=>{
  await lesson(page,"integral&at=400");
  const visible=(name:string)=>page.locator('.proof-ink [data-part="'+name+'"][visibility=visible]');
  await expect(visible("unit")).toHaveCount(1);
  await expect(visible("second.int")).toHaveCount(1);
  const compare=()=>visible("unit").getAttribute("transform");
  const original=await compare();
  await capture(page,info,"match-split");
  for(const p of [315,510,710,900]){
    await scrub(page,p,".timeline input");
    await page.locator(".proof-ink").screenshot({path:info.outputPath("match-"+p+".png")});
  }
  await scrub(page,400,".timeline input");
  await page.locator(".reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(400);
  await scrub(page,400,".timeline input");
  expect(await compare()).toEqual(original);
  await page.getByRole("button",{name:"Finish",exact:true}).click();
  await expect(visible("inverse")).toHaveCount(6);
  await expect(page.locator(".spoken")).toContainText("arctangent");
  await capture(page,info,"match-finish",390);
  await page.getByText("Read all the steps").click();
  await expect(page.locator("ol li")).toHaveCount(6);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator(".reverse").click();
  await expect(page.locator(".spoken h2")).toHaveText("Square");
  await expect(page.locator(".timeline input")).toHaveValue("800");
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await page.locator(".play").click();
  await expect(page.locator(".timeline input")).toHaveValue("800");
});

test("the FTC strip follows a dragged bound and explains the limiting height from either side",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await lesson(page,"area&at=500",1200,true);
  await page.getByRole("button",{name:"Variable t"}).click();
  await expect(page.locator("#meaning")).toContainText("replace both");
  await page.getByRole("button",{name:"Root",exact:true}).click();
  await expect(page.locator('#definition [fill="var(--accent)"]').first()).toHaveText("√");
  await capture(page,info,"strip-average");
  const plot=page.locator("#curve svg"), box=(await plot.boundingBox())!;
  await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.6,box.y+box.height*.5);
  await page.mouse.up();
  const b=Number(await page.locator("#bound").inputValue());
  expect(b).toBeCloseTo((.6*520-38)/112,1);
  await page.locator("#side").check();
  await expect(page.locator("#ratio")).toContainText("−0.7");
  await page.getByRole("button",{name:"Limit",exact:true}).click();
  await expect(page.locator("#conclusion")).toBeVisible();
  await expect(page.locator("#ratio")).toBeHidden();
  await expect(plot).toHaveAttribute("aria-label",/Change in area 0/);
  await expect(page.locator("#why")).toContainText("height at b");
  await capture(page,info,"strip-narrow",375);
  await page.locator("#side").uncheck();
  await expect(page.locator("#why")).toContainText("height at b");
  expect(errors).toEqual([]);
  await page.getByRole("button",{name:"Area",exact:true}).click();
  await expect(page.locator("#why")).toContainText("Move b directly");
});
