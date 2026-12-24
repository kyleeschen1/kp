import { test,expect } from "@playwright/test";
import { lesson,capture } from "./math-layout-course.ts";

test("inspect a semantic macro, select either origin and restore an alias",async({page},info)=>{
  const root=await lesson(page,"macros");
  const input=root.locator("textarea");
  await expect(root.locator("#comparison")).toContainText("spring.elastic");
  await expect(root.locator("#direct math")).toHaveCount(1);
  await root.locator('#imported [data-symbol=x]').click();
  await expect(root.locator("#role")).toContainText("Displacement");
  expect(await input.evaluate((el:HTMLTextAreaElement)=>el.value.slice(el.selectionStart,el.selectionEnd))).toBe("x");
  await expect(root.locator('#direct path.selected[data-symbol=x]')).toHaveCount(1);
  await capture(page,info,"macro-inspector");
  await root.locator("#example").selectOption("alias");
  await root.locator('#direct [data-symbol=x]').click();
  await expect(root.locator("#origin")).toContainText("spring.x");
  await root.locator("#restore").click();
  await expect(root.locator("#role")).toContainText("written s");
  await root.locator('#imported [data-symbol="fraction bar"]').click();
  await expect(root.locator("#origin")).toContainText("spring.elastic");
  await input.fill(String.raw`\elastic{m}{x}`);
  await root.locator("form button").click();
  await expect(input).toHaveAttribute("aria-invalid","true");
  await expect(root.locator("#report")).toContainText("spring.k");
  await expect(root.locator('#imported [data-symbol=s]')).toHaveCount(1);
});
test("inspect a semantic macro and alternate readings on narrow paper",async({page},info)=>{
  const root=await lesson(page,"macros&case=open",388);
  await expect(root.locator("#comparison")).toContainText("powered argument");
  await root.locator("#declare").selectOption("sin");
  await expect(root.locator("#ops")).toContainText("application");
  await root.locator("#declare").selectOption("factor");
  await expect(root.locator("#meaning")).toContainText("product");
  await root.locator("#example").selectOption("work");
  await root.locator("#parts button").last().click();
  await expect(root.locator("#origin")).toContainText("2 occurrences");
  await expect(root.locator("#imported path.related")).toHaveCount(2);
  await capture(page,info,"macro-bound");
  for(const id of ["sum","energy","alias","named","work","rate","approach","shapes"]){
    await root.locator("#example").selectOption(id);
    await expect(root.locator("#report")).toHaveText("");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(388);
  }
  await root.locator("textarea").fill(String.raw`\det(A A^T)`);
  await root.locator("form button").click();
  await expect(root.locator("#meaning")).toContainText("determinant");
  await root.locator("#restore").click();
  await expect(root.locator("#meaning")).toContainText("determinant");
});
