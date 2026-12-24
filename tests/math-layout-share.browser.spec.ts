import {test,expect} from "@playwright/test";
import {lesson,capture} from "./math-layout-course.ts";

test("carry an edited path into a fresh student reader and preserve it after a bad edit",async({page,context},info)=>{
  const root=await lesson(page,"lesson&goal=modes");
  await root.locator("#source-link").click();
  const area=root.locator("#source");
  const source=JSON.parse(await area.inputValue());
  source.release.startM=-.45;
  source.at=437;
  await area.fill(JSON.stringify(source));
  await root.locator("#apply").click();
  const read=root.locator("#read"),link=await read.getAttribute("href");
  const reference=await root.locator("#example output").textContent();
  await capture(page,info,"exchange");
  await area.fill(JSON.stringify({...source,steps:["observe","modes"]}));
  await root.locator("#apply").click();
  await expect(area).toHaveAttribute("aria-invalid","true");
  await expect(root.locator("#parse-status")).toContainText("Add");
  expect(await read.getAttribute("href")).toEqual(link);
  await root.locator("#restore").click();
  expect(JSON.parse(await area.inputValue())).toEqual(source);
  await capture(page,info,"exchange-small",375);
  const other=await context.newPage();
  await other.goto(new URL(link!,page.url()).href);
  const book=other.locator(".lesson-reader");
  await expect(book.locator("input")).toHaveValue("437");
  await expect(book.locator("output")).toHaveText(reference!);
  await expect(book.locator(".pages button")).toHaveCount(source.steps.length);
  await expect(other.locator("textarea")).toHaveCount(0);
  await other.getByRole("link",{name:"Try a prediction"}).click();
  await expect(other.locator(".practice-settings")).toContainText("−0.45 m");
  await other.getByLabel("Opposite motion",{exact:true}).check();
  await other.locator(".check-answer").click();
  await expect(other.locator(".feedback")).toHaveAttribute("data-result","right");
  await other.close();
});

test("a malformed student link explains the repair instead of inventing a lesson",async({page})=>{
  await page.goto("/experiments/math-layout/course.html?view=share&read=read#%7B%7D");
  await expect(page.locator("#course[role=alert]")).toContainText("version");
  await expect(page.locator(".lesson-reader")).toHaveCount(0);
});
