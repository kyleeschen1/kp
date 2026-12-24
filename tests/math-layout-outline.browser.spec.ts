import {test,expect} from "@playwright/test";

const path="/experiments/math-layout/passage.html";
test("unfold two reasons at a saved moment and return across a font change",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.setViewportSize({width:950,height:840});
  await page.goto(path+"?at=.6#square");
  const root=page.locator("#argument"),why=page.locator("#why");
  await expect(root).toHaveAttribute("data-at","0.8");
  await why.click();
  const scope=page.locator('[data-visit="scope"]');
  await expect(scope.locator("math")).toHaveText(["(2+1)2=9","22+1=5"]);
  await page.screenshot({path:info.outputPath("scope.png")});
  const slider=scope.getByRole("slider");
  await slider.press("End");
  await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("999");
  const nested=scope.getByRole("button",{name:"What does the 2 mean?"});
  await nested.click();
  const power=page.locator('[data-visit="power"]');
  await expect(power.locator("math")).toHaveText("32=3×3=9");
  await page.addStyleTag({content:"html{font-size:19px}"});
  await page.keyboard.press("Escape");
  await expect(nested).toBeFocused();
  await expect(slider).toHaveValue("999");
  await scope.getByRole("button",{name:/Back to the example/}).click();
  await expect(why).toBeFocused();
  await expect(root).toHaveAttribute("data-at","0.8");
  await expect(page.locator("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a closed walkthrough admits a direct nested entry and the outline retains useful anchors",async({page},info)=>{
  await page.setViewportSize({width:378,height:780});
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(path+"?fold=1#power");
  await expect(page.getByRole("dialog",{name:"What does the 2 mean?"})).toBeVisible();
  await page.screenshot({path:info.outputPath("power.png")});
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator("#why")).toBeFocused();
  await page.locator("#fold").click();
  await expect(page.locator("#twice")).toBeHidden();
  await expect(page.locator("#whole")).toBeVisible();
  await page.locator("#options summary").click();
  await page.locator('.topics a[href="#replace"]').click();
  await expect(page.locator("#replace")).toBeFocused();
  await expect(page.locator("#twice")).toBeVisible();
  await expect(page.locator("#argument")).toHaveAttribute("data-phase","changing");
  expect(errors).toEqual([]);
});

test("list, explanation and play speed stay independent midway through a move",async({page},info)=>{
  await page.goto(path+"?at=.45&rate=1.5#replace");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.225");
  await page.locator("#options summary").click();
  await page.selectOption("#detail","brief");
  await expect(root.locator(".explain").first()).toBeHidden();
  await page.selectOption("#motion","paper");
  await expect(root.locator(".underlay")).toBeHidden();
  await expect(page.locator("#rate")).toHaveValue("1.5");
  await page.keyboard.press("Escape");
  await page.screenshot({path:info.outputPath("brief-list.png")});
  await expect(root.locator(".statement:visible")).toHaveCount(3);
  await page.locator("#options summary").click();
  await page.selectOption("#motion","live");
  await page.keyboard.press("Escape");
  await expect(root).toHaveAttribute("data-at","0.225");
  await expect(page.locator("#options summary")).toBeFocused();
  await expect(page.locator("#rate")).toHaveValue("1.5");
  await page.emulateMedia({media:"print"});
  await expect(root.locator(".explain").first()).toBeVisible();
  await expect(page.locator("#fold")).toBeHidden();
});

test("a list return between layout invalidations in a single turn keeps the operation exact",async({page})=>{
  await page.goto(path+"?at=.45#replace");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.225");
  await page.evaluate(async()=>{
    for(const [id,value] of [["detail","brief"],["motion","paper"],["motion","live"],["distance-0","Generous"]] as const){
      const field=document.querySelector<HTMLSelectElement>("#"+id)!;
      field.value=value;
      field.dispatchEvent(new Event("change",{bubbles:true}));
    }
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await expect(root).toHaveAttribute("data-at","0.225");
  await expect(root.locator(".explain").first()).toBeHidden();
  await expect(root.locator(".underlay svg")).toBeVisible();
});
