import {expect,test} from "@playwright/test";
import {capture,visit,scrub} from "./math-layout-study.ts";

test("a second author can tell identical products apart and locate both original addends",async({page},info)=>{
  await visit(page,"latex-input&at=910");
  const source=page.locator("#latex"),copies=page.locator("#copies button");
  await source.fill(String.raw`y=\frac{f(u+u)}{d+1}+z`);
  await expect(page.locator("#specimen")).toHaveValue("edited");
  await page.locator("#read").click();
  await expect(page.locator("#explain")).toContainText("Declare this name");
  await expect(copies).toHaveCount(0);
  await page.getByText("Lesson vocabulary",{exact:true}).click();
  await page.locator("#declaration").selectOption("factor");
  await expect(copies).toHaveCount(2);
  const labels=await copies.allTextContents();
  expect(new Set(labels).size).toBe(2);
  const selection=()=>source.evaluate((el:HTMLTextAreaElement)=>[el.selectionStart,el.selectionEnd]);
  for(const [i,label] of labels.entries()){
    expect(label).toContain("f in fu");
    await copies.nth(i).press("Enter");
    expect(await selection()).toEqual([8,9]);
    await expect(page.locator("#detail")).toContainText(label!);
    await page.locator("#symbols button").filter({hasText:"u"}).nth(i).click();
    expect(await selection()).toEqual([10+2*i,11+2*i]);
  }
  await scrub(page,910);
  await capture(page,info,"repeat-product");
  await page.locator("#declaration").selectOption("sine");
  await expect(copies).toHaveCount(0);
  await expect(page.locator("#diagnosis")).toContainText("f names a function");
  await page.locator("#read").click();
  await expect(page.locator(".slot-view")).toHaveCount(0);
  await capture(page,info,"repeat-product-mobile",375);
  await page.locator("#specimen").selectOption("0");
  await expect(copies).toHaveText(["a in ab","a in ac"]);
});
