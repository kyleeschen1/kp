import {test,expect} from "@playwright/test";
import {lesson,capture} from "./math-layout-course.ts";

test("search objects by role and compare the Fourier rotation with the two Hessian entries",async({page},info)=>{
  const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
  const root=await lesson(page,"objects&id=fourier.four&role=turn",1230,true);
  const search=root.locator("input"),matches=root.locator("#matches");
  const click=(role:string)=>root.locator('#roles [data-role="'+role+'"]').click();
  await expect(matches.locator("option")).toHaveCount(25);
  await expect(root.locator("#forms math")).toHaveCount(2);
  await expect(root.locator("#example tbody td.chosen")).toHaveText(["1","−i","−1","i"]);
  await expect(root.locator("#result")).toContainText("X₁ = 2, magnitude 2");
  await capture(page,info,"fourier-roles");
  await root.locator("#forms [data-concept=index]").last().click();
  await expect(root.locator("#forms .chosen")).toHaveCount(6);
  await expect(root.locator("#example tbody td.chosen")).toHaveText(["0","1","2","3"]);
  await click("coefficient");
  await root.locator("#signal").selectOption("B");
  await expect(root.locator("#result")).toContainText("−2i, magnitude 2");
  await root.locator("#share").click();
  await expect(root.locator("#signal")).toHaveValue("B");
  await expect(root.locator("#roles [aria-pressed=true]")).toHaveText("Coefficient");
  await root.locator("#bin").selectOption("0");
  await expect(root.locator("#result")).toContainText("undefined");
  await click("turn");
  await root.locator("#detail a").click();
  await expect(root.locator("#term")).toContainText("Clockwise");
  await root.locator("#uses a").first().click();
  await expect(root.locator("#roles [aria-pressed=true]")).toHaveText("Rotation");
  await search.fill("nowhere");
  await expect(matches).toBeDisabled();
  await search.fill("mixed partial");
  await expect(matches.locator("option")).toHaveCount(1);
  await search.press("Enter");
  await expect(root.locator("#term")).toHaveText("Hessian at a point");
  await expect(root.locator("#forms .chosen[data-symbol=f]")).toHaveCount(3);
  await expect(root.locator("#result")).toContainText("total is 10");
  await root.locator("#direction").selectOption("1");
  await expect(root.locator("#result")).toContainText("total is 2");
  await capture(page,info,"hessian-action");
  await root.locator("#action [data-concept=diagonal]").first().click();
  await expect(root.locator("#roles [aria-pressed=true]")).toHaveText("Pure partials");
  await root.locator("#share").click();
  await expect(root.locator("#direction")).toHaveValue("1");
  await root.locator("#check summary").click();
  await expect(root.locator("#check p")).toContainText("fourth powers");
  await capture(page,info,"object-phone",378);
  expect(await root.locator("#forms .study-math").evaluateAll(forms=>forms.every(f=>f.scrollWidth<=f.clientWidth+1))).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(378);
  expect(errors).toEqual([]);
});

test("the object library names four changes and rejects a role on the wrong revision",async({page})=>{
  const root=await lesson(page,"objects&id=spring.elastic",382);
  for(const [kind,text] of [["synonym","displacement"],["macro","square"],["rewrite","nonzero"],["model","drag"]] as const){
    await root.locator('#kinds [data-kind="'+kind+'"]').press("Enter");
    await expect(root.locator("#relation")).toContainText(text);
    await root.locator("#filter").selectOption(kind);
    await expect(root.locator("#matches")).toBeEnabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(382);
  }
  await root.locator("#relation a").nth(1).click();
  await expect(root.locator("#term")).toHaveText("Oscillator with linear drag");
  for(const [query,reason] of [["&role=turn","role"],["&rev=older","revision"],["&u=5","direction"]] as const){
    await page.goto("/experiments/math-layout/course.html?view=objects&id=derivative.hessian"+query);
    await expect(root).toHaveAttribute("role","alert");
    await expect(root).toContainText(reason);
  }
});
