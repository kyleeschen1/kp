import { expect, test, type Page } from "@playwright/test";
import { lessonClock } from "../src/tutorial/isolate-x/clock.ts";
import { lesson, balance, latex, partsOf } from "../src/tutorial/isolate-x/score.ts";

const url = "/?view=ftc-tutorial&lesson=isolate-x";
const front = ".rw-group:not([inert], [hidden])";
async function open(page: Page, suffix = "") {
  page.on("pageerror", e => console.log(e.message));
  page.on("console", m => { if (m.type() === "error") console.log(m.text()); });
  await page.goto(url + suffix);
  const root = page.locator("[data-isolate-x]");
  await expect(root).toHaveAttribute("data-isolate-x", /ready|text|repair-required/, { timeout: 15000 });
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

test("isolate-x reads the actual equation poses and material in both directions", async ({ page }, info) => {
  test.setTimeout(65000);
  for (const width of [320, 390, 1280]) {
    const height = width === 320 ? 568 : width === 390 ? 844 : 800;
    await page.setViewportSize({ width, height });
    await open(page);
    const active = page.locator(front);
    await page.screenshot({ path: info.outputPath("start-" + width + ".png") });
    const { rows } = lessonClock(lesson, height);
    for (const row of rows) {
      const id = row.cue.id;
      if (row.cue.action) {
        await scroll(page, (row.start + row.end) / 2);
        await expect(active).toHaveAttribute("data-cue", id);
        await expect(active.locator('[data-live="material-scene"] [data-kp-equation-material-owner-id]').first()).toBeAttached();
        if (id === "twice" || id === "sixteen") {
          const ink = (role: string) => active.locator('[data-live] [data-kp-equation-material-semantic-entity-id="' + role + '"]');
          const equals = (await ink("equals").boundingBox())!;
          const result = (await ink("remainder").first().boundingBox())!;
          expect(result.x).toBeGreaterThan(equals.x + equals.width);
        }
        if (width === 390 || ["raise", "log", "divide", "subtract"].includes(id))
          await page.screenshot({ path: info.outputPath(id + "-motion-" + width + ".png") });
      }
      await scroll(page, row.end + 1);
      await expect(active).toHaveAttribute("data-cue", id);
      const live = active.locator(".rw-scene[data-live]");
      await expect(live).toHaveAttribute("data-live", row.cue.action ? "target-native" : "source-native");
      const pose = live.locator(row.cue.action ? '[data-endpoint="target"]' : '[data-endpoint="source"]');
      const expected: string[] = partsOf(row.cue.line).flatMap(part => typeof part === "string" ? [] : [part[0]]);
      const owners = await pose.locator("[data-kp-semantic-entity-id]").evaluateAll(els =>
        els.map(el => el.getAttribute("data-kp-semantic-entity-id")).sort());
      if (id === "divide" || id === "halve") expected.push("left-rule", "right-rule");
      expect(owners, id).toEqual(expected.sort());
      const box = (await pose.locator(".katex-html").boundingBox())!;
      const card = (await active.boundingBox())!;
      expect(box.x, id).toBeGreaterThan(card.x);
      expect(box.x + box.width, id).toBeLessThan(card.x + card.width);
      expect(box.height).toBeGreaterThan(10);
      expect(card.y + card.height).toBeLessThanOrEqual(height);
      expect(await active.locator(".rw-audible annotation").textContent()).toBe(latex(row.cue.line));
      if (width === 320 || ["factor","divide","log","count","subtract"].includes(id))
        await page.screenshot({ path: info.outputPath(id + "-" + width + ".png") });
    }
    await scroll(page, rows.find(r => r.cue.id === "raise")!.start);
    await expect(active.locator(".rw-scene[data-live]")).toHaveAttribute("data-live", "source-native");
    await expect(active.locator(".rw-audible annotation")).toHaveText(latex("factor"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test("isolate-x keeps the measured exponent and base through script size changes", async ({ page }) => {
  await open(page, "&cue=raise&p=0.5");
  const { rows } = lessonClock(lesson, 740);
  const paper = page.locator(front);
  for (const width of [360, 375, 412, 430, 480, 768]) {
    await page.setViewportSize({ width, height: 740 });
    for (const cue of ["raise", "log", "check-four", "log", "raise"]) {
      const row = rows.find(r => r.cue.id === cue)!;
      await scroll(page, (row.start + row.end) / 2);
      await expect(paper).toHaveAttribute("data-cue", cue);
      const layer = paper.locator('[data-live="material-scene"]');
      for (const id of ["base", cue === "check-four" ? "four" : "unknown"]) {
        const glyph = layer.locator('[data-kp-equation-material-semantic-entity-id="' + id + '"]');
        await expect(glyph).toHaveCount(1);
        await expect(glyph).toBeVisible();
      }
    }
  }
});

test("isolate-x returns to the exact claim through history, resize and reduced motion", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&cue=subtract&p=0.437");
  const active = page.locator(front);
  const link = page.getByRole("link", { name: "both sides", exact: true });
  const resume = page.getByRole("button", { name: /↖ Return/ });
  const back = page.locator("[data-parent-card]");
  const x = page.getByRole("button", { name: /^Close and return/ });
  const paper = await active.elementHandle();
  const originalY = await page.evaluate(() => scrollY);
  await link.press("Enter");
  await expect(back).toBeFocused();
  await expect(page).toHaveURL(/#both-sides$/);
  await expect(page.locator('[data-sheet="solve"]')).toHaveAttribute("inert", "");
  await page.keyboard.press("Escape");
  await expect(link).toBeFocused();
  await expect(active).toHaveAttribute("data-progress", "0.437");
  // Focus returns at the start of the lift. A Playwright click retry on
  // moving text forces scrollIntoView and advances the lesson in Firefox.
  await expect.poll(() => active.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(originalY);
  await link.click();
  await expect(back).toBeFocused();
  await page.setViewportSize({ width: 320, height: 568 });
  const { rows } = lessonClock(balance, 568);
  for (const row of rows) {
    await scroll(page, row.end + 1);
    await expect(active).toHaveAttribute("data-cue", row.cue.id);
  }
  await page.screenshot({ path: info.outputPath("balance.png") });
  await resume.click();
  await expect(link).toBeFocused();
  await expect(active).toHaveAttribute("data-progress", "0.437");
  expect(await active.evaluate((el, saved) => el === saved, paper)).toBe(true);
  await page.goForward();
  await expect(x).toBeVisible();
  await page.goBack();
  await expect(link).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await link.click();
  await x.click();
  await expect(active).toHaveAttribute("data-progress", "0");
  await expect(active.locator("[data-live=material-scene]")).toHaveCount(0);
  await open(page, "&cue=take&p=0.6#both-sides");
  await back.click();
  await expect(active).toHaveAttribute("data-cue", "take");
  await expect(link).toBeFocused();
  await open(page, "&cue=power");
  await expect(active).toHaveAttribute("data-cue", "power");
  await expect(active.getByRole("heading", { name: "Exponential equations" })).toHaveCSS("opacity", "1");
  await expect(active.locator(".rw-guide")).toHaveCSS("opacity", "1");
  await page.getByRole("link", { name: "Read as text" }).click();
  await expect(page.locator("[data-isolate-x]")).toHaveAttribute("data-isolate-x", "text");
  await expect(page.locator(".rw-notation")).toHaveCount(0);
  await expect(page.locator("#raise annotation")).toHaveText([latex("factor"), latex("power")]);
  await expect(page.locator(".rw-prose h2")).toHaveText(["Two kinds of equations", "Exponential equations", "Your turn"]);
  await expect(page.locator("#answer annotation")).toHaveText(latex("answer"));
  await page.goto(url + "&cue=log&p=2");
  await expect(page.locator(".rw-gap")).toHaveAttribute("data-problem", "invalid-position");
});

test("isolate-x continuity survives pausing, reversal and switching cards", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const card = page.locator(front);
  const { rows } = lessonClock(lesson, 568);
  const capture = (name: string) => page.screenshot({ path: info.outputPath(name + ".png") });
  const ink = (id: string) => card.locator('[data-live] [data-kp-equation-material-semantic-entity-id="' + id + '"]')
    .first().evaluate(el => {
      const rect = el.getBoundingClientRect();
      return { opacity: Number(getComputedStyle(el).opacity), top: rect.top, bottom: rect.bottom };
    });
  for (const [cue, p, from, to] of [
    ["twice", .28, "total", "remainder"], ["eight", .28, "remainder", "eight"],
    ["sixteen", .28, "total", "remainder"]
  ] as const) {
    const row = rows.find(r => r.cue.id === cue)!;
    const middle = Math.round(row.start + (row.end - row.start) * p);
    await scroll(page, middle);
    await capture(cue + "-exchange");
    const old = await ink(from), next = await ink(to);
    expect(old.opacity).toBeGreaterThan(0);
    expect(next.opacity).toBeGreaterThan(0);
    // The DOM boxes include font leading. Compare centers, not line-box edges.
    const center = (old.top + old.bottom) / 2;
    if (cue === "eight") expect(center).toBeGreaterThan(next.bottom);
    else expect(center).toBeLessThan(next.top);
    await scroll(page, middle + 1);
    expect((await ink(from)).opacity).toBeLessThan(old.opacity);
    expect((await ink(to)).opacity).toBeGreaterThan(next.opacity);
    await scroll(page, row.end);
    await scroll(page, middle);
    expect(await ink(to)).toEqual(next);
    expect(await ink(from)).toEqual(old);
  }

  const final = rows.at(-1)!;
  for (const [id, p, direction] of [["equals", .1, -1], ["new-equals", .76, 1]] as const) {
    const at = Math.round(final.start + (final.end - final.start) * p);
    await scroll(page, at);
    const half = await ink(id);
    expect(half.opacity).toBeGreaterThan(0);
    expect(half.opacity).toBeLessThan(1);
    await scroll(page, at + 1);
    expect(((await ink(id)).opacity - half.opacity) * direction).toBeGreaterThan(0);
    await scroll(page, final.end);
    await scroll(page, at);
    expect(await ink(id)).toEqual(half);
  }

  const seam = rows[1]!.top;
  await scroll(page, seam);
  await capture("text-exchange");
  const copy = card.locator("[data-exchanging]");
  const positions = () => copy.evaluateAll(els => els.map(el => {
    const { top, bottom } = el.getBoundingClientRect();
    return { top, bottom, opacity: Number(getComputedStyle(el).opacity), visible: getComputedStyle(el).visibility };
  }));
  const before = await positions();
  expect(before).toHaveLength(2);
  expect(before[0]!.bottom).toBeLessThan(before[1]!.top);
  for (const part of before) {
    expect(part.opacity).toBeGreaterThan(0);
    expect(part.visible).toBe("visible");
  }
  await expect(card.locator("[data-algebra-cue]:not([aria-hidden], [inert])")).toHaveCount(1);
  await scroll(page, seam - 1);
  expect((await positions())[1]!.opacity).toBeLessThan(before[1]!.opacity);
  await scroll(page, seam);
  expect(await positions()).toEqual(before);
  await page.getByRole("link", { name: "both sides", exact: true }).press("Enter");
  await expect(card).toHaveAttribute("data-sheet", "balance");
  const child = lessonClock(balance, 568);
  for (const row of child.rows.filter(r => r.cue.action === "evaluate-both")) {
    await scroll(page, (row.start + row.end) / 2);
    await capture(row.cue.id + "-exchange");
    expect((await ink("remainder")).opacity).toBeGreaterThan(0);
    expect((await ink("total")).opacity).toBeGreaterThan(0);
  }
  await scroll(page, child.rows.at(-1)!.top);
  await capture("return-copy");
  const arrow = await card.evaluate(el => Number(getComputedStyle(el, "::after").opacity));
  expect(arrow).toBeGreaterThan(0);
  expect(arrow).toBeLessThan(1);
  await page.keyboard.press("Escape");
  await expect(card).toHaveAttribute("data-sheet", "solve");
  await expect.poll(positions).toEqual(before);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(copy).toHaveCount(0);
  await expect(card.locator("[data-algebra-cue]:not([inert])")).toHaveCSS("opacity", "1");
});

test("isolate-x sections keep a reference while the unknown changes roles", async ({ page }, info) => {
  for (const [width, height] of [[320, 568], [390, 844], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await open(page, "&cue=raise&p=0.5");
    const card = page.locator(front);
    const { rows } = lessonClock(lesson, height);
    const row = (id: string) => rows.find(r => r.cue.id === id)!;
    const contrast = row("raise"), power = row("power"), practice = row("predict");
    const shot = async (name: string, y: number) => {
      await scroll(page, Math.round(y));
      await page.screenshot({ path: info.outputPath(name + "-" + width + ".png") });
    };
    const title = card.locator('[data-section="exponent"]');
    const copy = card.locator(".rw-guide");
    const example = card.locator(".rw-factor-reference");
    await shot("two-kinds", contrast.start - 4);
    await expect(example).toHaveCSS("opacity", "1");
    await expect(copy).toHaveCSS("opacity", "0");
    await shot("roles", contrast.end);
    const factor = example.locator(".katex-html");
    const live = card.locator('[data-live] [data-endpoint="target"] .katex-html');
    const above = (await factor.boundingBox())!;
    const below = (await live.boundingBox())!;
    expect(above.y + above.height).toBeLessThan(below.y);
    await expect(factor).toHaveText("2x+3=19");
    await expect(card.locator("[data-kp-focus-deck-annotation]")).toHaveCount(2);
    await shot("title", (power.top + power.start) / 2);
    await expect(example).toHaveCSS("opacity", "0");
    await expect(title).toHaveCSS("opacity", "1");
    const mainTitle = await title.elementHandle();
    const announced = (await title.boundingBox())!;
    await shot("settled", power.start);
    expect(await title.evaluate((node, saved) => node === saved, mainTitle)).toBe(true);
    await expect(copy).toHaveCSS("opacity", "1");
    const settled = (await title.boundingBox())!;
    expect(settled.y).toBeLessThan(announced.y);
    expect(settled.width).toBeLessThan(announced.width);
    const text = card.locator('[data-algebra-cue="power"]');
    const paragraph = (await text.boundingBox())!;
    const equation = (await card.locator('[data-live] [data-endpoint="source"] .katex-html').boundingBox())!;
    expect(settled.y + settled.height).toBeLessThan(paragraph.y);
    expect(paragraph.y + paragraph.height).toBeLessThan(equation.y);
    await shot("into-take", row("take").top - 10);
    const guide = (await copy.boundingBox())!;
    expect(guide.y).toBeLessThan(settled.y);
    await shot("logarithm", row("log").end);
    await shot("invitation", (practice.start + practice.end) / 2);
    const ink = card.locator("[data-live] [data-kp-equation-material-owner-id]");
    expect(await ink.evaluateAll(nodes => nodes.every(node => Number(getComputedStyle(node).opacity) === 0))).toBe(true);
    await expect(card.getByRole("heading", { name: "Your turn" })).toBeVisible();
    await expect(copy).toHaveCSS("opacity", "0");
    await shot("try", practice.end);
    await expect(copy).toHaveCSS("opacity", "1");
    await scroll(page, contrast.end);
    expect(await factor.boundingBox()).toEqual(above);
    expect(await live.boundingBox()).toEqual(below);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "&cue=predict&p=0.5");
  const active = page.locator(front);
  await expect(active.getByRole("heading", { name: "Your turn" })).toHaveCSS("opacity", "1");
  await expect(active.locator(".rw-stage")).toHaveCSS("opacity", "0");
  await expect(active.locator("[data-live=material-scene]")).toHaveCount(0);
  await open(page, "&cue=predict&p=1");
  await expect(active.locator(".rw-stage")).toHaveCSS("opacity", "1");
  await expect(active.locator(".rw-guide")).toHaveCSS("opacity", "1");
});
