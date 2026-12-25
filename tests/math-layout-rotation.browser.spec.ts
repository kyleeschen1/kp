import {test,expect,type Page} from "@playwright/test";

const article="/experiments/math-layout/rotation.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  });
}
test("rotation layout studio keeps one circle and aligns the point, column, table and links",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const width of [390,1120]){
    await page.setViewportSize({width,height:844});
    const theme=width===390?"Midnight":"Paper";
    await page.goto(article+"?theme="+theme);
    await settle(page);
    const shot=(name:string)=>page.screenshot({path:info.outputPath(name+"-"+width+".png")});
    await shot("intro");
    const stage=page.locator("#stage"),angle=page.locator("#angle");
    await expect(angle).toBeVisible();
    const owner=await page.locator("#circle").elementHandle();
    const step=async(id:string)=>{
      await page.locator("#"+id).evaluate(el=>el.scrollIntoView({block:"start"}));
      await settle(page);
    };
    await step("column");
    await expect(stage).toHaveAttribute("data-focus","column");
    await expect(angle).toHaveValue("0");
    await shot("column");
    await page.locator("#angles a").filter({hasText:/^45°$/}).click();
    await settle(page);
    await expect(angle).toHaveValue("45");
    await expect(stage).toHaveAttribute("data-focus","projections");
    await expect(page.locator("#x")).toHaveText("0.707");
    await expect(page.locator("#y")).toHaveText("0.707");
    await expect(page.locator("#z")).toHaveText("0.707 + 0.707i");
    expect(Number(await page.locator("#point").getAttribute("cy"))).toBeCloseTo(-94/Math.sqrt(2),6);
    await shot("rotate");
    await page.getByRole("button",{name:"Numbers"}).click();
    await settle(page);
    await expect(page.locator("#numbers")).toHaveAccessibleName(/0.707, -0.707 and 0.707, 0.707/);
    await expect(angle).toHaveValue("45");
    await shot("numbers");
    const path=page.locator('#numbers [data-value="sine"]').nth(2);
    const seven=await path.getAttribute("d");
    const digit=await path.elementHandle();
    const bookmark=(await page.locator("#moment").getAttribute("href"))!;
    expect(new URL(bookmark).searchParams.get("form")).toBe("numbers");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    const top=(await stage.boundingBox())!.y;
    await page.evaluate(()=>scrollBy(0,25));
    await expect.poll(async()=>Number(await angle.inputValue())).toBeGreaterThan(48);
    await page.evaluate(()=>scrollBy(0,-50));
    await expect.poll(async()=>Number(await angle.inputValue())).toBeLessThan(42);
    expect((await stage.boundingBox())!.y).toBeCloseTo(top,0);
    await step("compare");
    await expect(stage).toHaveAttribute("data-focus","product");
    await expect(page.locator("#z")).toHaveText("i");
    await expect(page.locator("#numbers")).toHaveAccessibleName(/0, -1 and 1, 0/);
    expect(await path.getAttribute("d")).not.toBe(seven);
    expect(await digit!.evaluate(el=>el.isConnected)).toBe(true);
    await shot("compare");
    expect(await owner!.evaluate(el=>el.isConnected)).toBe(true);
    await angle.press("Home");
    await angle.press("ArrowRight");
    await expect(angle).toHaveValue("0.1");
    const saved=await page.locator("#moment").getAttribute("href");
    await page.goto("about:blank");
    await page.goto(saved!);
    await settle(page);
    await expect(angle).toHaveValue("0.1");
    await expect(page.locator("#degrees")).toHaveText("0.1°");
    await expect(page.locator("#numbers")).toBeVisible();
    await page.goto(bookmark);
    await settle(page);
    await expect(angle).toHaveValue("45");
    await page.setViewportSize({width:width===390?1120:390,height:780});
    await settle(page);
    await expect(angle).toHaveValue("45");
    await page.getByRole("button",{name:"Symbols"}).click();
    await expect(page.locator("#symbols")).toBeVisible();
    await expect(angle).toHaveValue("45");
  }
  expect(errors).toEqual([]);
});

test("rotation layout studio respects reduced motion and keeps narrow screens readable",async({page},info)=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:320,height:720});
  await page.goto(article+"?angle=60&form=numbers#turn");
  await settle(page);
  await expect(page.locator("#stage")).not.toHaveCSS("position","sticky");
  await expect(page.locator("#x")).toHaveText("0.5");
  await expect(page.locator("#numbers")).toBeVisible();
  await page.screenshot({path:info.outputPath("static-320.png"),fullPage:true});
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await settle(page);
  await expect(page.locator("#angle")).toHaveValue("60");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test("the built rotation lesson is legible without client script",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try{
    await page.goto("http://127.0.0.1:4218"+article);
    await expect(page.locator("h1")).toHaveText("A quarter turn");
    await expect(page.locator(".formula math")).toHaveCount(3);
    await expect(page.locator("#angles tbody tr")).toHaveCount(5);
    await expect(page.locator("#angle")).toBeHidden();
  }finally{await page.close();}
});
