import { test,expect } from "@playwright/test";
import { lesson,capture,scrub } from "./math-layout-course.ts";

test("complete a square while holding one point fixed on the difference curve",async({page},info)=>{
  const root=await lesson(page,"square&at=600");
  const vertex=root.locator('#plot [data-point=vertex]');
  const position=await vertex.getAttribute("transform");
  await expect(root.locator("#position")).toContainText("(−3, −4)");
  await expect(root.locator('.proof-ink [data-part="translation"].linked[visibility=visible]')).toHaveCount(2);
  await capture(page,info,"square-vertex");
  await root.locator(".stops").getByText("Balance").click();
  await expect(root.locator("#sides")).toContainText("left 0, right 4, difference −4");
  await root.locator(".stops").getByText("Roots").click();
  await expect(root.locator(".reach")).toHaveAttribute("visibility","visible");
  await expect(vertex).toHaveAttribute("transform",position!);
  await root.locator('[data-point="left"]').click();
  await expect(root.locator("#position")).toContainText("(−5, 0)");
  await scrub(page,670,".timeline input");
  const paths=()=>root.locator(".proof-ink path").evaluateAll(items=>
    items.map(item=>item.getAttributeNames().sort().map(k=>[k,item.getAttribute(k)])));
  const stage=await paths();
  await scrub(page,0,".timeline input");
  await scrub(page,670,".timeline input");
  expect(await paths()).toEqual(stage);
  await root.locator("#resume").click();
  await expect(root.locator(".timeline input")).toHaveValue("670");
  await expect(root.locator("#position")).toContainText("(−5, 0)");
  await root.getByRole("button",{name:"Intercept"}).click();
  await expect(root.locator("#position")).toContainText("(0, 5)");
  await capture(page,info,"square-phone",390);
  const gap=await root.evaluate(r=>r.querySelector("#plot")!.getBoundingClientRect().top-
    r.querySelector(".proof-ink")!.getBoundingClientRect().bottom);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(100);
});
