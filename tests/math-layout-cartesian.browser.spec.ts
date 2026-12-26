import {expect,test,type Page} from "@playwright/test";
const url="/experiments/math-layout/cartesian.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  });
}

test("cartesian layout studio compares the same ten plots and keeps a circle round",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1320,height:930});
  await page.goto(url);
  await settle(page);
  const shot=(name:string)=>page.screenshot({path:info.outputPath(name+".png")});
  await shot("studies");
  await expect(page.locator("nav")).toBeVisible();
  await expect(page.locator("section")).toHaveCount(10);
  await expect(page.locator("figure")).toHaveCount(30);
  const first=page.locator("#circle");
  for(const mode of ["axes","major","minor"]){
    const figure=first.locator(`[data-mode=${mode}]`);
    const box=(await figure.locator(".curve").boundingBox())!;
    expect(box.width).toBeCloseTo(box.height,1);
    for(const role of [".curve",".blue",".amber",".axes",".major",".minor"])
      await expect(figure.locator(role)).toHaveCSS("stroke-width","1px");
    const count=await figure.locator(".major,.minor").evaluateAll(els=>els.filter(el=>el.getAttribute("d")).length);
    expect(count).toBe(["axes","major","minor"].indexOf(mode));
  }
  const slider=first.locator("input");
  const owner=await first.locator(".blue").first().elementHandle();
  await slider.press("End");
  await expect(first.locator("output")).toHaveText("90°");
  expect(await owner!.evaluate(el=>el.isConnected)).toBe(true);
  await first.getByRole("button").click();
  await expect.poll(async()=>Number(await slider.inputValue())).toBeLessThan(95);
  await first.getByRole("button").click();
  await expect(first.getByRole("button")).toHaveText("Play");
  await page.locator("#jump").selectOption("secant");
  await page.locator("#secant input").press("End");
  await expect(page.locator("#secant output")).toHaveText("h = 0");
  await shot("tangent");
  await page.locator("#jump").selectOption("transform");
  await page.locator("#transform input").press("End");
  await settle(page);
  await shot("transform");
  await page.locator("#jump").selectOption("market");
  await page.locator("#theme").selectOption("Paper");
  await settle(page);
  await shot("market");
  await page.locator("#jump").selectOption("sine");
  await shot("sine");
  expect(errors).toEqual([]);
});

test("cartesian layout studio shares settings, restores addresses and fits narrow screens",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto(url+"?theme=Graphite#circle");
  await settle(page);
  await page.locator("#tune").click();
  await page.locator("#pen").press("End");
  await page.locator("#divisions").press("End");
  await page.locator("#label").press("End");
  await page.locator("#padding").press("End");
  await settle(page);
  await page.screenshot({path:info.outputPath("controls.png")});
  await expect(page.locator("#line .axes").first()).toHaveCSS("stroke-width","2px");
  await page.locator("#view").selectOption("minor");
  await page.locator("#width").selectOption("480");
  await settle(page);
  expect((await page.locator("#circle .plane:visible").boundingBox())!.width).toBeCloseTo(480);
  await page.locator("#width").selectOption("320");
  await page.locator("#paper").fill("#121314");
  await page.locator("#ink").fill("#ddeeff");
  await page.locator("#jump").selectOption("secant");
  await page.locator("#secant input").press("End");
  await page.reload();
  await settle(page);
  await expect(page.locator("#secant output")).toHaveText("h = 0");
  const top=(await page.locator("#secant").boundingBox())!.y;
  expect(top).toBeCloseTo((await page.locator("nav").boundingBox())!.height,0);
  await expect(page.locator("#ink")).toHaveValue("#ddeeff");
  await expect(page.locator("#paper")).toHaveValue("#121314");
  await page.locator("#jump").selectOption("circle");
  await expect(page.locator("#theme")).toHaveValue("Graphite");
  await expect(page.locator("#pen")).toHaveValue("2");
  await expect(page.locator("figure:visible")).toHaveCount(10);
  expect((await page.locator("#circle .plane:visible").boundingBox())!.width).toBeCloseTo(320);
  for(const w of [390,320]){
    await page.setViewportSize({width:w,height:815});
    await settle(page);
    await page.screenshot({path:info.outputPath("phone-"+w+".png")});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    const clipped=await page.locator("figure:visible .tick").evaluateAll(els=>els.filter(el=>{
      const b=el.getBoundingClientRect();return b.left<0||b.right>innerWidth;
    }).map(el=>el.textContent));
    expect(clipped).toEqual([]);
  }
  await page.locator("#tune").click();
  await page.locator("#reset").click();
  await expect(page.locator("#pen")).toHaveValue("1");
  await page.screenshot({path:info.outputPath("tune-phone.png")});
  await page.keyboard.press("Escape");
  await expect(page.locator("#tuning")).toBeHidden();
});

test("built Cartesian drawings remain visible without client scripting",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try{
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.locator(".plane:visible")).toHaveCount(30);
    await expect(page.locator("nav:visible")).toHaveCount(0);
    await expect(page.locator("#circle .amber")).toHaveCount(3);
  }finally{await page.close();}
});
