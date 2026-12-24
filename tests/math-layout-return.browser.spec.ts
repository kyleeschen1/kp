import {expect,test} from "@playwright/test";

const path="/experiments/math-layout/passage.html";
test("nested symbol return preserves the second input and viewport anchor across manual drift and reflow",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1130,height:850});
  await page.goto("http://127.0.0.1:4218"+path+"?at=.64&detail=brief&distance-0=Generous&rate=1.5#replace");
  const frame=page.locator("#argument");
  const bar=page.locator("#inspect");
  await expect(frame).toHaveAttribute("data-at","0.32");
  const second=frame.locator('.underlay path[data-part="call.1"][data-symbol=x]');
  const base=async()=>frame.evaluate(node=>{
    const stage=node.querySelector("[data-derivation-handle]")!.getBoundingClientRect();
    const band=parseFloat((node as HTMLElement).style.getPropertyValue("--reading-line"));
    return {revision:node.getAttribute("data-revision"),at:node.getAttribute("data-at"),move:node.getAttribute("data-move-index"),
      settings:[...document.querySelectorAll<HTMLSelectElement>("#options select")].map(el=>el.value),
      offset:(stage.y+stage.height/2-band)/innerHeight,link:location.href,
      ink:[...node.querySelectorAll(".underlay path")].map(p=>p.outerHTML)};
  });
  const {offset,...before}=await base();
  await second.click();
  const parent=page.locator('[data-visit="inspect"]');
  const chosen=await parent.locator(".inspect").getAttribute("data-occurrence");
  expect(chosen).toBeTruthy();
  await parent.locator(".meaning summary").click();
  const definition=parent.getByRole("button",{name:"Definition of f"});
  await definition.click();
  const nested=page.locator('[data-visit="definition.f"]');
  await expect(nested.locator(".chosen")).toHaveCount(1);
  await expect(nested.locator("path").last()).toHaveClass("chosen");
  await expect(nested).toContainText("after the plus");
  await page.screenshot({path:info.outputPath("second-site.png")});
  await page.setViewportSize({width:412,height:768});
  await page.addStyleTag({content:"html {font-size:18px}"});
  await page.evaluate(()=>window.scrollTo({top:20,behavior:"instant"}));
  await page.keyboard.press("Escape");
  await expect(definition).toBeFocused();
  await expect(parent.locator(".meaning")).toHaveJSProperty("open",true);
  await expect(parent.locator(".inspect")).toHaveAttribute("data-occurrence",chosen!);
  await page.keyboard.press("Escape");
  await expect(bar).toBeFocused();
  await expect(bar).toHaveAttribute("data-selection",chosen!);
  await expect(frame.locator(".underlay rect")).toHaveAttribute("data-return",chosen!);
  await expect(frame).toHaveAttribute("data-playing","false");
  await expect.poll(async()=>Math.abs((await base()).offset-offset)).toBeLessThan(.003);
  const {offset:restored,...after}=await base();
  expect(after).toEqual(before);
  await page.screenshot({path:info.outputPath("return-phone.png")});
  await bar.press("Enter");
  await expect(parent.locator(".inspect")).toHaveAttribute("data-occurrence",chosen!);
  await page.keyboard.press("Escape");
  await frame.getByRole("slider").press("ArrowRight");
  await expect(frame.locator("rect[data-return]")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("list return keeps a chosen occurrence on paper and clears the focus mark on Escape",async({page})=>{
  await page.goto(path+"?motion=paper#twice");
  const host=page.locator("#twice .statement");
  await host.press("Enter");
  await page.getByRole("dialog").locator("select").selectOption({label:"x · second use"});
  await page.getByRole("button",{name:"Definition of g"}).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(host).toBeFocused();
  await expect(host.locator("rect[data-return]")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(host.locator("rect[data-return]")).toHaveCount(0);
});
