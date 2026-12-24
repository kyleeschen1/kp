import {test,expect} from "@playwright/test";
import {capture,lesson} from "./math-layout-course.ts";

test("explicit spaces survive a draft repair, source link and alternate reading",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const root=await lesson(page,"macros&case=space",1210,true);
  const draft=root.locator("#writing"),reading=root.locator("#imported");
  await expect(root.locator("#comparison")).toContainText("spring.elastic");
  await expect(reading.locator("mspace")).toHaveCount(1);
  await expect(root.locator("#direct mspace")).toHaveCount(0);
  await expect(root.locator("#notes")).toContainText("positive stiffness");
  await reading.locator('[data-symbol=x]').click();
  await expect(root.locator("#direct path.selected")).toHaveCount(1);
  await root.locator("summary").first().click();
  await expect(root.locator("#expanded")).toHaveText(String.raw`\frac{k\,x^2}{2}`);
  await capture(page,info,"explicit-thin");
  const before=await reading.innerHTML();
  for(const part of ["\\,","\\unsupported"]){
    const bad=part==="\\,"?"x"+part+"^2":"x+"+part+"{y}";
    await draft.fill(bad);
    await root.locator("form button").click();
    await expect(draft).toHaveAttribute("aria-invalid","true");
    expect(await draft.evaluate((d:HTMLTextAreaElement)=>d.value.slice(d.selectionStart,d.selectionEnd))).toBe(part);
    expect(await reading.innerHTML()).toEqual(before);
    await expect(root.locator("#report")).toContainText("Kept the last reading");
  }
  const source=String.raw`f\,(x)^2+f(x)`;
  await draft.fill(source);
  await root.locator("form button").click();
  await expect(root.locator("#comparison")).toContainText("At character 1");
  await root.locator("#declare").selectOption("sin");
  await root.locator("#parts button").last().click();
  await root.locator("#restore").click();
  await expect(draft).toHaveValue(source);
  await expect(root.locator("#declare")).toHaveValue("sin");
  await expect(root.locator("#parts button").last()).toHaveAttribute("aria-pressed","true");
  await expect(reading.locator("mspace")).toHaveCount(1);
  await expect(root.locator("#ops")).toContainText("application");
  await root.locator("#example").selectOption("pairs");
  await expect(reading.locator("mspace")).toHaveCount(3);
  await capture(page,info,"three-spaces",390);
  expect(errors).toEqual([]);
});
