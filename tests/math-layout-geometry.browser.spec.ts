import { expect, test } from "@playwright/test";
import { visit, scrub, capture } from "./math-layout-study.ts";

test("live geometry follows the same marks while a pinned target and hit areas hold still", async ({ page }, info) => {
  await visit(page, "live-layout&at=910");
  const live = page.locator("#live .motion-ink"), target = page.locator("#pinned svg");
  const signature = () => live.locator("[data-instance]").evaluateAll(nodes => nodes.map(n => ({
    pose: n.getAttribute("transform"), bounds: n.getBoundingClientRect().toJSON(),
    owner: n.getAttribute("data-instance"), opacity: n.getAttribute("opacity")
  })));
  await page.getByLabel("Show IDs").check();
  await capture(page, info, "geometry");
  const initial = await signature(), pinned = await target.evaluate(n => n.outerHTML);
  const guides = page.getByLabel("Guides");
  await guides.press("Space");
  await expect(guides).toBeFocused();
  await expect(live.locator(".guides")).toBeHidden();
  expect(await signature()).toEqual(initial);
  await guides.check();
  expect(await signature()).toEqual(initial);
  await expect(live.locator(".guides")).toHaveCSS("pointer-events","none");
  await scrub(page, 1000);
  await expect(page.locator("#now")).toHaveText(await page.locator("#then").innerText());
  await page.locator(".reverse").click();
  await expect.poll(async () => Number(await page.locator(".slot-view input").inputValue())).toBeLessThan(1000);
  await scrub(page, 250);
  await expect(page.locator("#now")).toHaveText("Not yet visible");
  const width = await page.locator("#width").innerText();
  await scrub(page, 500);
  await expect(page.locator("#width")).not.toHaveText(width);
  expect(await target.evaluate(n => n.outerHTML)).toBe(pinned);
  await page.getByRole("button",{ name:"Source a" }).click();
  await expect(page.locator("#origin")).toHaveText("source.factor.a");
  await page.getByRole("button",{ name:"a in ab" }).click();
  await expect(page.locator("#occurrence")).toHaveText("target.factor.a.0");
  await page.locator(".stops").getByText("Restore").click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".play").press("Enter");
  await expect(page.locator("#now")).toHaveText(await page.locator("#then").innerText());
  await capture(page,info,"pinned-mobile",375);
});
