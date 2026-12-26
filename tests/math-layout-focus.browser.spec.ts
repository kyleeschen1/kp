import {test,expect} from "@playwright/test";

const url="/experiments/math-layout/focus.html";
test("height slope layout studio follows one input across views and widths",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1240,height:900});
  await page.goto(url);
  const stage=page.locator(".stage");
  const capture=async(name:string)=>{
    await page.waitForTimeout(400);
    await page.screenshot({path:info.outputPath(name+".png"),fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  };
  await expect(page.locator("html")).toHaveAttribute("data-ready","");
  await capture("start");
  await page.locator("[data-view=derivative]").click();
  await capture("equal");
  const dot=page.locator("#graph .marker circle").first();
  const ring=page.locator("#derivative .marker circle");
  const center=async(loc:typeof dot)=>loc.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  const p=await center(dot);
  expect(await center(ring)).toEqual(p);
  await page.mouse.move(p.x,p.y);
  await page.mouse.down();
  await page.mouse.move(p.x+100,p.y,{steps:8});
  await page.mouse.up();
  await expect(page.locator("#height")).toHaveText("4.5");
  await expect(page.locator("#slope")).toHaveText("3");
  await capture("different");
  await page.locator("[data-view=equation]").click();
  await capture("rules");
  await page.locator(".readings [data-inspect=slope]").click();
  await expect(page.locator("#equation [data-lit]")).toHaveCount(1);
  await page.locator("[data-view=table]").click();
  await expect(page.locator("#table [data-lit]:visible")).toHaveCount(6);
  await capture("rows");
  await page.keyboard.press("Escape");
  await page.locator("#beside").click();
  await capture("comparison");
  await page.locator("tr[data-x='-2'] button").click();
  await expect(page.locator("#slope")).toHaveText("−2");
  await page.locator("[data-view=derivative]").click();
  await capture("both");
  await page.locator("#beside").click();
  for(const width of [390,320]){
    await page.setViewportSize({width,height:width===390?844:680});
    await page.locator("#input").press("End");
    await capture("phone"+width);
    await page.locator("[data-view=graph]").click();
    await capture("graph"+width);
    await page.locator("[data-view=table]").click();
    await page.locator("#beside").click();
    await page.locator("#input").press("ArrowLeft");
    await expect(page.locator("tr[aria-current] :is(th,td)")).toHaveText(["2.9","4.205","2.9"]);
    await capture("stack"+width);
    await page.locator("#beside").click();
    await page.locator("[data-view=derivative]").click();
  }
  await expect(stage).toHaveAttribute("data-main","derivative");
  expect(errors).toEqual([]);
});
test("height slope layout studio restores the chosen view after inspection",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?x=3&tune#equation");
  const stage=page.locator(".stage");
  await expect(stage).toHaveAttribute("data-main","equation");
  await expect(page.locator("#graph")).toHaveCSS("transform","none");
  await expect(page.locator("details")).toBeVisible();
  await page.locator("summary").click();
  await page.locator("input[value=dim]").uncheck();
  await expect(page.locator("#graph .tangent")).toHaveCSS("opacity","0");
  await page.locator("summary").click();
  const tab=page.locator("[data-view=table]");
  await tab.hover();
  await page.mouse.down();
  await expect(stage).toHaveAttribute("data-main","table");
  await page.waitForTimeout(380);
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-main","equation");
  await tab.hover();
  await page.mouse.down();
  await page.mouse.move(5,5);
  await page.mouse.up();
  await expect(stage).toHaveAttribute("data-main","equation");
  await tab.focus();
  await page.keyboard.down("Space");
  await expect(stage).toHaveAttribute("data-main","table");
  await page.keyboard.press("Escape");
  await page.keyboard.up("Space");
  await expect(stage).toHaveAttribute("data-main","equation");
  await tab.press("Enter");
  await expect(page).toHaveURL(/#table$/);
  await page.reload();
  await expect(page.locator("tr[aria-current]")).toHaveAttribute("data-x","3");
  await page.locator(".readings [data-inspect=slope]").click();
  await expect(page.locator("#table [data-lit]").first()).toHaveText("−2");
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-lit]")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(stage).toHaveAttribute("data-main","graph");
  await expect(page.locator("#input")).toHaveValue("3");
});

test("height slope layout studio preserves context while changing the depth treatment",async({page},info)=>{
  await page.goto(url+"?x=2.9&tune#equation");
  await page.locator("#equation [data-inspect=height]").click();
  await page.locator("summary").click();
  await page.waitForTimeout(420);
  await expect(page.locator("#graph")).not.toHaveCSS("transform","none");
  const readings=(await page.locator(".readings").boundingBox())!;
  expect((await page.locator("details").boundingBox())!.y).toBeGreaterThan(readings.y+readings.height);
  await page.screenshot({path:info.outputPath("depth.png"),fullPage:true});
  for(const name of ["glow","shadow","occlude","depth","dim"]){
    await page.locator("input[value="+name+"]").uncheck();
    await expect(page.locator(".stage")).toHaveAttribute("data-no-"+name,"");
  }
  await expect(page.locator("#graph")).toHaveCSS("transform","none");
  await expect(page.locator("#graph")).toHaveCSS("opacity","1");
  await expect(page.locator("#height")).toHaveText("4.205");
  await expect(page.locator("#equation [data-lit]")).toHaveCount(1);
});

test("built height and slope reading works without JavaScript",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  await page.goto("http://127.0.0.1:4218"+url);
  await expect(page.locator("#graph .curve")).toBeVisible();
  await expect(page.locator("#equation rect")).toBeVisible();
  await expect(page.locator("#table tbody tr:visible")).toHaveCount(6);
  await expect(page.locator("nav")).toBeHidden();
  await page.close();
});
