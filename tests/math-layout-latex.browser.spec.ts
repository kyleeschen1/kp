import { expect, test } from "@playwright/test";
import { capture, scrub, visit } from "./math-layout-study.ts";

test("both authoring routes give the same motion and the two copies locate the original", async ({ page }, info) => {
  const requests: string[] = [];
  page.on("request", r => requests.push(r.url()));
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await visit(page, "latex-input");
  const source = page.locator("#latex"), menu = page.locator("#specimen");
  const poses = () => page.locator(".motion-ink svg").evaluate(svg => svg.innerHTML);
  await scrub(page,910);
  const parsed = await poses();
  await capture(page, info, "latex");
  await page.locator("#direct").click();
  await scrub(page,910);
  expect(await poses()).toEqual(parsed);
  await page.locator("#read").click();
  for (const term of ["ab","ac"]) {
    await page.getByRole("button",{name:"a in " + term}).click();
    await expect(page.locator(".slot-view input")).toHaveValue("1000");
    const [start, end] = await source.evaluate((input: HTMLTextAreaElement) => [input.selectionStart,input.selectionEnd]);
    expect((await source.inputValue()).slice(start,end)).toBe("a");
    expect(start).toBe(8);
  }
  const old = await poses();
  await source.fill("y=\\frac{a(b+c)}{");
  await page.locator("#read").click();
  await expect(page.locator("#feedback")).toContainText("Kept the previous reading");
  expect(await poses()).toEqual(old);
  await page.getByRole("button", { name:"a in ab" }).click();
  await expect(page.locator("#feedback")).toContainText("draft changed");
  for (let i = 1; i < 12; i++) {
    await menu.selectOption(String(i));
    if (i === 11) await expect(page.locator(".preview")).toContainText("assembled");
    else await expect(page.locator(".preview svg")).toHaveCount(1);
  }
  await menu.selectOption({ label: "Function or product?" });
  await expect(page.locator("#explain")).toContainText("Declare this name");
  await page.getByText("Lesson vocabulary", { exact: true }).click();
  await page.locator("#declaration").selectOption("factor");
  await expect(page.locator("#meaning")).toContainText("multiply");
  await page.locator("#declaration").selectOption("sine");
  await expect(page.locator("#meaning")).toContainText("sin");
  await menu.selectOption("5");
  await capture(page, info, "bound", 375);
  await expect(page.locator("#symbols button[aria-label*='bound by']")).toHaveCount(2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await menu.selectOption("0");
  await page.locator(".play").press("Enter");
  await expect(page.locator(".slot-view input")).toHaveValue("1000");
  await capture(page, info, "latex-mobile");
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await page.locator(".reverse").click();
  await expect(page.locator(".slot-view input")).toHaveValue("1000");
  expect(requests.filter(url => /mathjax|katex-adapter|katex\.mjs/i.test(url))).toEqual([]);
  expect(errors).toEqual([]);
});
