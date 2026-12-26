import {test,expect,type Page} from "@playwright/test";

const url="/experiments/math-layout/trig.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
}
test("trig layout studio reads one circle through five ideas",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const [width,height] of [[1240,900],[390,844],[320,680]] as const){
    await page.setViewportSize({width,height});
    await page.goto(url);
    await settle(page);
    await expect(page.locator(".diagram")).toHaveCount(1);
    await page.screenshot({path:info.outputPath("intro"+width+".png")});
    for(const id of ["angle","radians","coordinates","identity","wave"]){
      await page.evaluate(id=>{location.hash=id;},id);
      await expect(page.locator("[aria-current]")).toHaveId(id);
      await settle(page);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(()=>document.querySelector("[aria-current] h2")!.getBoundingClientRect().top-
        document.querySelector("figure")!.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(-1);
      await page.screenshot({path:info.outputPath(id+width+".png")});
    }
    const halfway=await page.evaluate(()=>scrollY+parseFloat(document.documentElement.style.getPropertyValue("--travel"))/2);
    await page.evaluate(y=>scrollTo(0,y),halfway);
    await settle(page);
    const half=await page.locator("#curve").getAttribute("d");
    expect(Number(await page.getByRole("slider").getAttribute("aria-valuenow"))).toBeCloseTo(180,-1);
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    await expect(page.getByRole("slider")).toHaveAttribute("aria-valuenow","360");
    await page.screenshot({path:info.outputPath("end"+width+".png")});
    await page.evaluate(y=>scrollTo(0,y),halfway);
    await settle(page);
    expect(await page.locator("#curve").getAttribute("d")).toBe(half);
  }
  expect(errors).toEqual([]);
});
test("trig layout studio supports direct entry, reflection, drag and keyboard",async({page},info)=>{
  await page.goto(url+"?theme=Graphite#coordinates");
  await settle(page);
  const point=page.getByRole("slider");
  await expect(point).toHaveAttribute("aria-valuenow","45");
  await page.locator("[data-leg=y]").hover();
  await expect(page.locator("#horizontal")).toHaveAttribute("opacity","0.2");
  await page.locator("#reflect").click();
  await expect(page.locator("#value")).toContainText("(−0.71, 0.71)");
  await page.screenshot({path:info.outputPath("dark.png")});
  const box=(await point.boundingBox())!;
  const circle=(await page.locator(".rim").boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(circle.x+circle.width/2,circle.y,{steps:6});
  await page.mouse.up();
  await expect(point).toHaveAttribute("aria-valuenow","90");
  await point.press("ArrowLeft");
  await expect(point).toHaveAttribute("aria-valuenow","89");
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"#wave");
  await expect(point).toHaveAttribute("aria-valuenow","360");
});
test("built trig article keeps its diagram and equations without scripts",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  await page.goto("http://127.0.0.1:4218"+url);
  await expect(page.locator("section")).toHaveCount(5);
  await expect(page.locator(".diagram .rim")).toBeVisible();
  await expect(page.locator(".equation math")).toHaveCount(1);
  await expect(page.locator("#reflect")).toBeHidden();
  await page.close();
});
