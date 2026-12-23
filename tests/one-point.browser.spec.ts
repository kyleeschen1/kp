import { expect, test, type Page } from "@playwright/test";
import { tex } from "../src/tutorial/one-point/formulas.ts";
import { address, story, timeline } from "../src/tutorial/one-point/score.ts";

const url = "/" + address;
const front = '[data-sheet="growth"]';
async function open(page: Page, suffix = "") {
  page.on("pageerror", e => console.log(e.message));
  page.on("console", m => { if (m.type() === "error") console.log(m.text()); });
  await page.goto(url + suffix);
  const root = page.locator("[data-one-point]");
  await expect(root).toHaveAttribute("data-one-point", /ready|text|repair-required/, { timeout: 15000 });
  await expect(page.locator(".rw-gap")).toHaveCount(0);
}
async function scroll(page: Page, local: number) {
  await page.evaluate(async y => {
    const pin = document.querySelector<HTMLElement>(".rw-pin")!;
    const origin = Math.max(0, Math.round(pin.parentElement!.getBoundingClientRect().top + scrollY) - parseFloat(pin.style.top));
    scrollTo(0, origin + y);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, local);
  await expect(page.locator(".rw-gap")).toHaveCount(0);
}


test("one-point projects the same comparison in both directions", async ({ page }, info) => {
  test.setTimeout(60000);
  for (const width of [320, 390, 1280]) {
    const height = width === 320 ? 568 : width === 390 ? 844 : 800;
    await page.setViewportSize({ width, height });
    await open(page);
    const card = page.locator(front);
    const save = (name: string) => page.screenshot({ path: info.outputPath(name + "-" + width + ".png") });
    await save("opening");
    const { rows } = timeline(story(10000, "full"), height);
    for (const { beat, start, end } of rows) {
      if (beat.span) {
        await scroll(page, (start + end) / 2);
        if ("math" in beat && beat.id !== "write") {
          await expect(card.locator('[data-live="material-scene"] [data-kp-equation-material-owner-id]').first()).toBeAttached();
        }
        if (beat.id === "target") {
          const plot = (await card.locator("svg").boundingBox())!;
          const base = card.locator('[data-live] [data-kp-equation-material-semantic-entity-id="base"]').first();
          expect((await base.boundingBox())!.y).toBeGreaterThan(plot.y + plot.height);
        }
        if (beat.id === "annual" || beat.id === "stop") await checkInk(page);
        if (width === 390) await save(beat.id + "-mid");
      }
      await scroll(page, end + 1);
      await expect(card).toHaveAttribute("data-cue", beat.id);
      if (beat.id === "target") {
        await scroll(page, start + (end - start) * .55);
        await expect(card.locator('[data-mark="end"]')).toContainText("yr");
        await scroll(page, end + 1);
      }
      await save(beat.id);
      await checkInk(page);
      const box = (await card.boundingBox())!;
      expect.soft(box.y + box.height, beat.id).toBeLessThanOrEqual(height);
      if ("math" in beat) {
        await expect(card.locator(".rw-audible annotation")).toHaveText(tex(beat));
        const pose = card.locator("[data-live]");
        await expect(pose).toHaveAttribute("data-live", beat.id === "write" ? "source-native" : "target-native");
      }
    }
    for (const row of rows.reverse()) {
      await scroll(page, row.start);
      await expect(card).toHaveAttribute("data-cue", row.beat.id);
    }
  }
});

async function checkInk(page: Page) {
  const overflow = await page.locator(front + " svg").evaluate(svg => {
    const box = svg.getBoundingClientRect();
    return [...svg.querySelectorAll("path, text, circle")].filter(el => {
      if (!el.getClientRects().length || Number(getComputedStyle(el).opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.left < box.left - 2 || r.right > box.right + 2 || r.top < box.top - 2 || r.bottom > box.bottom + 2;
    }).map(el => el.getAttribute("data-mark"));
  });
  expect.soft(overflow).toEqual([]);
}

test("one-point algebra returns to the precise suspended exponent", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&cue=log&p=0.437");
  const card = page.locator(front);
  const claim = card.getByRole("link", { name: "logarithm" });
  const child = page.locator('[data-sheet="symbol"]');
  await expect(card).toHaveAttribute("data-progress", "0.437");
  const original = await card.elementHandle();
  await claim.click();
  await expect(child).toBeVisible();
  await expect(child).toContainText("The missing exponent");
  await expect(child.locator('[data-live="target-native"]')).toBeAttached();
  await page.screenshot({ path: info.outputPath("study.png") });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.keyboard.press("Escape");
  await expect(claim).toBeFocused();
  await expect(card).toHaveAttribute("data-progress", "0.437");
  expect(await original!.evaluate(el => el.isConnected)).toBeTruthy();
  await page.goForward();
  await expect(child).toBeVisible();
  await child.getByRole("button", { name: "Close and return to the equation" }).click();
  await expect(claim).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "&cue=log&p=0.437#algebra");
  await expect(child).toBeVisible();
  await page.goBack();
  await expect(claim).toBeFocused();
  await expect(card).toHaveAttribute("data-progress", "0");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(card).toHaveAttribute("data-progress", "0.437");
});

test("one-point changes the duration, units, common income and reading without changing the model", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, "&cue=try");
  const slider = page.getByRole("slider");
  const result = page.locator("output");
  await expect(result).toContainText("10.25% ahead $4,264 apart");
  const ratio = page.getByRole("button", { name: "Ratio" });
  const top = page.locator('[data-mark="upper"]');
  for (const years of [0, 1, 10, 20, 70, 71, 72]) {
    await slider.fill(String(years));
    await checkInk(page);
    const button = await ratio.boundingBox();
    const output = await result.boundingBox();
    const label = await page.locator('label[for="duration"]').boundingBox();
    const track = await slider.boundingBox();
    expect.soft(track!.x).toBeGreaterThan(label!.x + label!.width);
    expect.soft(output!.x).toBeGreaterThan(button!.x + button!.width);
    expect.soft(output!.y + output!.height).toBeLessThan(568);
  }
  await ratio.click();
  await expect(top).toHaveText("2.0187×");
  const dollars = page.getByRole("button", { name: "Dollars" });
  await dollars.click();
  await ratio.click();
  await expect(top).toHaveText("2.0187×");
  await slider.press("ArrowLeft");
  await expect(top).toHaveText("1.9991×");
  await slider.press("Home");
  await expect(top).toHaveText("1.0000×");
  await expect(result).toContainText("0% ahead $0 apart");
  await page.screenshot({ path: info.outputPath("tied.png") });
  await slider.fill("20");
  await page.screenshot({ path: info.outputPath("twenty.png") });
  await expect(page.locator("[data-comparison]")).toContainText("21.55%");
  await expect(page.locator("[data-comparison] annotation")).toContainText("^{20}");
  await expect(top).toHaveText("1.2155×");
  await page.getByText("Would twenty years double the lead?").click();
  await page.screenshot({ path: info.outputPath("answer.png") });
  await page.reload();
  await expect(top).toHaveText("1.2155×");
  await page.getByRole("link", { name: "$20,000" }).click();
  await expect(page.locator(front)).toContainText("$20,000");
  await page.getByRole("link", { name: /just the graphs/ }).click();
  await expect(page.locator("[data-one-point]")).toHaveAttribute("data-one-point", "ready");
  await expect(page.locator(front + " .rw-scene")).toHaveCount(0);
  const short = timeline(story(20000, "graphs"), 568);
  for (const row of short.rows) {
    await scroll(page, row.end);
    await checkInk(page);
  }
  await expect(slider).toHaveValue("20");
  await expect(page.locator(".katex")).toHaveCount(0);
  await expect(result).toContainText("$17,931");
  await dollars.click();
  await expect(top).toContainText("$");
  await ratio.click();
  await expect(top).toHaveText("1.2155×");
  await page.getByRole("link", { name: "Read as text" }).click();
  await expect(page.locator("[data-one-point]")).toHaveAttribute("data-one-point", "text");
  await expect(page.locator("article")).toContainText("After 20 years");
  await open(page, "&mode=text");
  await expect(page.locator(".katex math")).toHaveCount(7);
  await page.goto(url + "&route=graphs&cue=log");
  await expect(page.locator('[data-problem="invalid-position"]')).toBeVisible();
});
