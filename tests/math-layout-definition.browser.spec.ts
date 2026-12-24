import {test,expect} from "@playwright/test";
const url="/experiments/math-layout/passage.html";
test("a single definition supports two prose links and a reversible worked row",async({page},info)=>{
  await page.setViewportSize({width:430,height:915});
  await page.goto("http://127.0.0.1:4218"+url+"?motion=paper#replace");
  const reference=page.locator("#conditions");
  for(const [i,id] of ["accept-inner","accept-x"].entries()){
    await page.locator(".condition-link").nth(i).click();
    await expect(reference.locator(":target")).toHaveId(id);
    await expect(reference.locator(":target")).toBeInViewport();
  }
  const table=reference.locator("table");
  await expect(table.locator("tbody tr:first-child :is(th,td)")).toHaveText(["2","3","12","12"]);
  await expect(table.locator("tbody tr:last-child :is(th,td)")).toHaveText(["−2","−1","0","Undefined"]);
  await expect(page.locator("dfn")).toHaveCount(1);
  await reference.locator("summary").click();
  await expect(reference.locator(".play")).toBeHidden();
  await reference.getByText("x = −2",{exact:true}).click();
  const selected=reference.locator("[data-here]");
  await expect(selected).toHaveText("−2");
  await reference.getByText("Restrict",{exact:true}).click();
  await expect(selected).toHaveText("Undefined");
  await expect(reference.locator(".law")).toContainText("−1 is negative");
  await reference.scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("condition.png")});
  await reference.getByText("Apply f").click();
  await expect(selected).toHaveText("0");
  await reference.locator("summary").click();
  await expect(selected).toHaveCount(0);
  await expect(table).toBeVisible();
  await page.emulateMedia({media:"print"});
  await expect(reference.locator("summary")).toBeHidden();
  await expect(reference.locator("[data-domain=outside]")).toHaveText("Undefined");
  await expect(reference.locator("#condition-check")).toBeVisible();
});
test("the domain distinction survives without script or an illustrated stage",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false,viewport:{width:332,height:790}});
  await page.goto(url+"#accept-inner");
  await expect(page.locator("#conditions :target")).toBeInViewport();
  await expect(page.locator("#conditions table")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.close();
});
