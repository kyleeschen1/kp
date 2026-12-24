import { expect, type Page, type TestInfo } from "@playwright/test";

export async function visit(page: Page, view: string, { width = 1260, built = false } = {}) {
  await page.setViewportSize({ width, height: 890 });
  await page.goto((built ? "http://127.0.0.1:4218" : "") + "/experiments/math-layout/night.html?view=" + view);
  await expect(page.locator("#study")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator("#study")).not.toHaveAttribute("role", "alert");
}

export async function capture(page: Page, info: TestInfo, name: string, width?: number) {
  if (width) await page.setViewportSize({ width, height: 840 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath(name + ".png"), fullPage: true, animations: "disabled" });
}

export async function scrub(page: Page, value: number, selector = ".slot-view input") {
  await page.locator(selector).evaluate((input: HTMLInputElement, v) => {
    input.value = String(v);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }, value);
}
