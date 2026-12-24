import { test,expect } from "@playwright/test";
import { lesson,capture,scrub } from "./math-layout-course.ts";

test("trace a repeated replacement and compare both orders on a single input",async({page},info)=>{
  const root=await lesson(page,"substitute&at=500&x=2");
  await expect(root.locator('.proof-ink [data-symbol=g][visibility=visible]')).toHaveCount(2);
  await expect(root.locator("#fg td").last()).toHaveText("12");
  await expect(root.locator("#gf td").last()).toHaveText("7");
  await scrub(page,1000,".timeline input");
  await capture(page,info,"replacement");
  await scrub(page,-.5,"#trial");
  await expect(root.locator("[role=status]")).toContainText("coincide");
  await root.locator("select").selectOption("gf");
  await scrub(page,750,".timeline input");
  await root.locator("#save").click();
  await expect(root.locator(".timeline input")).toHaveValue("750");
  await expect(root.locator("#trial")).toHaveValue("-0.5");
  await expect(root.locator("#gf")).toHaveClass("current");
});
test("capture blocks the substitution until the dummy variable is renamed",async({page},info)=>{
  const root=await lesson(page,"substitute&order=capture",390);
  await expect(root.locator(".timeline")).toHaveCount(0);
  await expect(root.locator("#working .chosen")).toHaveAttribute("data-symbol","x");
  await capture(page,info,"capture-block");
  await root.locator("#capture button").click();
  await expect(root.locator(".timeline")).toHaveCount(1);
  await root.locator(".stops").getByText("Replace").click();
  await expect(root.locator('.proof-ink path[data-symbol="t"][visibility=visible]')).toHaveCount(1);
  await capture(page,info,"capture-repaired");
  await root.locator(".stops").getByText("Evaluate").click();
  await expect(root.locator(".spoken")).toContainText("2.5");
  await root.locator("select").selectOption("capture");
  await expect(root.locator(".timeline")).toHaveCount(0);
});
