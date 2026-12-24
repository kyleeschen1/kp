import {test,expect} from "@playwright/test";
import {visit,capture} from "./math-layout-study.ts";
test("residual routes distinguish a guarantee from cancellation and hide the work on transfer",async({page},info)=>{
  await visit(page,"residuals");
  const table=page.locator(".residuals .examples"),trend=page.locator("[data-example=trend]");
  await trend.click();
  const fixed=await table.textContent();
  for(const tab of await page.locator("#routes button").all()){
    await tab.press("Enter");
    await expect(page.locator("#lens")).toContainText(await tab.innerText());
    expect(await table.textContent()).toBe(fixed);
  }
  await page.getByRole("button",{name:"Geometry"}).click();
  await capture(page,info,"residuals");
  await page.locator("#change button").click();
  await expect(trend).toContainText("Residual sum = −2/7");
  await expect(page.locator("#reason")).toContainText("x · r = 0");
  await page.locator("#practice button").press("Enter");
  await expect(table).toHaveCount(0);
  const body=page.locator(".residuals");
  await expect(body).not.toContainText("perpendicular");
  await expect(body).not.toContainText("2, 0, −2");
  await capture(page,info,"residuals-transfer",375);
  expect(await page.locator(".given span").evaluateAll(elements=>elements.every(node=>node.clientHeight<30))).toBe(true);
  await body.getByText("Check my reasoning").press("Space");
  await expect(body).toContainText("[2, 0, −2]");
  await body.locator("summary").click();
  await expect(body).toContainText("singular");
  await body.getByText("Return to the fits").click();
  await expect(trend).toHaveAttribute("aria-pressed","true");
  await expect(trend).toContainText("−2/7");
  await expect(page.locator("#lens")).toContainText("Geometry");
  await capture(page,info,"residuals-mobile");
});
