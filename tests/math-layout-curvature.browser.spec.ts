import {expect,test} from "@playwright/test";
import {visit,scrub,capture} from "./math-layout-study.ts";
test("a fixed Hessian links three surfaces to both vertical sections",async({page},info)=>{
  await visit(page,"curvature&at=1000");
  const axes=page.locator(".hessian button");
  const position=page.locator("#position");
  const dots=page.locator(".curvature .probe");
  const snapshot=()=>dots.evaluateAll(nodes=>nodes.map(n=>[n.getAttribute("cx"),n.getAttribute("cy")]));
  const start=await snapshot();
  await expect(dots).toHaveCount(3);
  const surfaces=new Set<string>();
  for(const [i,z] of ["1","0","−1"].entries()){
    await page.locator("#coefficients button").nth(i).press("Enter");
    await expect(axes.nth(1)).toHaveAttribute("aria-pressed","true");
    await expect(position).toHaveText("f(0, 1) = "+z);
    await expect(page.locator(".graph-surface__quad")).toHaveCount(144);
    surfaces.add(await page.locator(".graph-surface__quad").first().getAttribute("points")??"");
    await axes.first().click();
    await expect(position).toHaveText("f(1, 0) = 1");
    await expect(page.locator("#law")).toContainText("x²");
    await axes.last().click();
    await scrub(page,500,".timeline input");
    expect(await snapshot()).toEqual([["150","150"],["150","175"],["150","150"]]);
    await scrub(page,1000,".timeline input");
    await expect(axes).toHaveText(["2","0"]);
  }
  expect(surfaces.size).toBe(3);
  await expect(page.locator("#verdict")).toContainText("Saddle");
  await capture(page,info,"curvature");
  await page.locator("#coefficients button").first().press("Space");
  expect(await snapshot()).toEqual(start);
  await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});
  await page.locator(".reverse").click();
  await expect(position).toHaveText("f(0, 0) = 0");
  await page.locator(".curvature summary").click();
  await expect(page.locator(".graph-svg")).toHaveAttribute("data-kp-shadow-enabled","false");
  await capture(page,info,"curvature-dark",375);
  expect(await page.locator(".hessian").evaluate(e=>e.getBoundingClientRect().top-e.parentElement!.getBoundingClientRect().top)).toBe(0);
});
