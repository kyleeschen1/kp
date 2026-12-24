import { test,expect } from "@playwright/test";
import { lesson,capture,scrub } from "./math-layout-course.ts";

test("one cost increase has two pass through rates and no fabricated differentiated outcome",async({page},info)=>{
  const root=await lesson(page,"models&pin=competition&at=1000#explore");
  const read=root.locator("#active"),compare=root.locator("#compare");
  await expect(read).toContainText("Q = 4.5, P = 9.5");
  await expect(compare).toContainText("price +3");
  await expect(root.locator('[data-pin="other"]')).toBeVisible();
  await capture(page,info,"pass-through");
  await root.locator("#change").selectOption("demand");
  await expect(read).toContainText("Q = 6, P = 8");
  await scrub(page,1000,"#time input");
  await expect(read).toContainText("Q = 7.5, P = 9.5");
  await expect(compare).toContainText("quantity +3, price 0");
  await root.locator(".pin").selectOption("variety");
  await expect(compare).toContainText("undetermined");
  await expect(root.locator('[data-pin="other"]')).toBeHidden();
  await root.locator('[data-row="variety"] button').click();
  await expect(root.locator("#outcome")).toBeHidden();
  await root.locator(".pin").selectOption("");
  await expect(root.locator("#time")).toBeHidden();
  await root.locator('[data-row="competition"] button').click();
  await root.locator(".pin").selectOption("bertrand");
  await expect(root.locator('[data-pin="other"]')).toHaveAttribute("r","11");
  await root.locator("#permalink").click();
  await expect(root.locator("#change")).toHaveValue("demand");
  await expect(read).toContainText("Q = 15, P = 2");
});

test("compare two return paths on a common clock and change rate without moving the time",async({page},info)=>{
  const root=await lesson(page,"models&table=dynamics&pin=heavy&rate=1&at=125#explore",390);
  await expect(root.locator("#active")).toContainText("0.7358");
  await expect(root.locator("#compare")).toContainText("Heavy damping");
  await scrub(page,2,"#rate");
  await expect(root.locator("#active")).toContainText("0.406");
  await expect(root.locator("#time input")).toHaveValue("125");
  await capture(page,info,"dynamics-phone");
  await root.locator("#time .play").click();
  await expect.poll(async()=>Number(await root.locator("#time input").inputValue())).toBeGreaterThan(125);
  await scrub(page,125,"#time input");
  await root.locator("#permalink").click();
  await expect(root.locator("#active")).toContainText("0.406");
  await root.locator("#table").selectOption("markets");
  await root.locator("#table").selectOption("dynamics");
  await expect(root.locator("#time input")).toHaveValue("125");
  await scrub(page,0,"#time input");
  await expect(root.locator("#active")).toContainText("y ≈ 1, slope ≈ 0");
});
