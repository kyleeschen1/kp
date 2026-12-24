import {expect,test} from "@playwright/test";

const href="/experiments/math-layout/passage.html";
for(const stage of ["under","lift","flow","feather","prose"])test("inspect either live occurrence, open its common first use and return to the exact symbol · "+stage,async({page},info)=>{
  await page.goto("http://127.0.0.1:4218"+href+"?stage="+stage+"&at=.64#replace");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.32");
  const inspect=page.locator('[data-visit="inspect"]');
  for(const which of [1,0]){
    const x=root.locator(`.underlay path[data-part="call.${which}"][data-symbol="x"]`);
    await x.click();
    await expect(root).toHaveAttribute("data-playing","false");
    await expect(inspect.locator(".role")).toContainText(which?"after the plus":"under the square");
    const occurrence=await inspect.locator(".inspect").getAttribute("data-occurrence");
    await inspect.locator(".meaning summary").click();
    await expect(inspect.locator(".meaning")).toContainText(which?"contributes 3":"contributes 9");
    if(which)await page.screenshot({path:info.outputPath("read-a-symbol.png")});
    await inspect.getByRole("button",{name:"First use"}).click();
    const source=page.locator('[data-visit="source"]');
    await expect(source.locator("[data-origin]")).toHaveAttribute("data-origin","composition.input");
    await expect(source.locator(".chosen")).toHaveCount(4);
    await page.keyboard.press("Escape");
    expect(await inspect.locator(".inspect").getAttribute("data-occurrence")).toEqual(occurrence);
    await expect(inspect.getByRole("button",{name:"First use"})).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(root).toHaveAttribute("data-at","0.32");
    await expect(page.locator("#inspect")).toBeFocused();
  }
});
test("read implicit application by keyboard and resolve a genuinely ambiguous point on paper",async({page},info)=>{
  await page.setViewportSize({width:380,height:810});
  await page.goto(href+"?motion=paper#twice");
  const host=page.locator("#twice .statement");
  await host.focus();await page.keyboard.press("Enter");
  const dialog=page.getByRole("dialog");
  await dialog.getByRole("button",{name:"Apply g to x · second use"}).click();
  await expect(dialog.locator(".chosen")).toHaveCount(4);
  await expect(dialog.locator(".syntax")).toContainText("function");
  await dialog.locator("select").selectOption({label:"Square the entire first input"});
  await expect(dialog.locator(".chosen")).toHaveCount(5);
  await expect(dialog.locator(".say")).toContainText("squared");
  await page.screenshot({path:info.outputPath("syntax-small.png")});
  await page.keyboard.press("Escape");
  await expect(host).toBeFocused();
  const picture=page.locator("#whole .statement svg");
  await picture.scrollIntoViewIfNeeded();
  const point=await picture.evaluate(el=>{
    const marks=el.querySelectorAll("path");
    const a=marks[1]!.getBoundingClientRect(),b=marks[2]!.getBoundingClientRect();
    return {x:(a.right+b.left)/2,y:(b.top+b.bottom)/2};
  });
  await page.mouse.click(point.x,point.y);
  await expect(dialog.locator(".notice")).toContainText("Which one");
  await dialog.locator(".notice button").last().click();
  await expect(dialog.locator(".say")).toContainText("Plus");
  await page.keyboard.press("Escape");
  await page.locator("#definitions .statement").first().focus();
  await page.keyboard.press("Enter");
  await dialog.locator("select").selectOption({label:"t · second use"});
  await expect(dialog.locator(".syntax")).toContainText("local parameter");
});
