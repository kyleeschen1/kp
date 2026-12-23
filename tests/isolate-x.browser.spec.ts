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

test("isolate-x reference connects two occurrences of 16 and returns to the moving logarithm", async ({ page }, info) => {
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await open(page, "&cue=log&p=0.437");
    const title = page.getByRole("button", { name: "Exponential equations" });
    const original = await page.evaluate(() => scrollY);
    await title.click();
    const card = page.locator(front);
    await expect(card).toHaveAttribute("data-sheet", "reference");
    await expect.poll(() => card.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(card.locator("details")).toHaveCount(4);
    await expect(card.locator('details [aria-current="step"]')).toHaveAttribute("data-visit", "log");
    await expect(card.locator(".ix-context annotation")).toHaveText(latex("sixteen"));
    await page.screenshot({ path: info.outputPath("outline-" + width + ".png") });
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Compare" })).toHaveAttribute("aria-selected", "true");
    await expect.poll(() => card.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await page.screenshot({ path: info.outputPath("compare-" + width + ".png") });
    const panel = page.locator("#ix-table");
    for (const id of ["twice", "sixteen", "eight", "smaller"] as const)
      await expect(panel.locator('[data-visit="' + id + '"] annotation')).toHaveText(latex(id));
    expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await panel.evaluate(el => { el.scrollTop = el.scrollHeight; });
    await page.screenshot({ path: info.outputPath("outcomes-" + width + ".png") });
    await panel.locator('[data-visit="divide"]').click();
    await expect(card).toHaveAttribute("data-cue", "divide");
    await expect.poll(() => card.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await page.screenshot({ path: info.outputPath("visit-" + width + ".png") });
    await page.getByRole("button", { name: "Return · Read the logarithm" }).click();
    await expect(card).toHaveAttribute("data-cue", "log");
    await expect(card).toHaveAttribute("data-progress", "0.437");
    await expect(title).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(original);
  }
});

test("isolate-x reference keeps the entry boundary through disclosure, tabs and visits", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page);
  const first = page.getByRole("button", { name: "Lesson", exact: true });
  await first.click();
  const outline = page.locator("#ix-outline");
  await expect(outline).toBeVisible();
  await expect.poll(() => page.locator(front).evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.screenshot({ path: info.outputPath("entry.png") });
  const worked = page.getByRole("checkbox");
  await expect(worked).not.toBeChecked();
  const solution = outline.locator('[data-visit="eight"] .katex');
  await expect(solution).toBeHidden();
  await expect(outline.getByText("Divide by 2", { exact: true })).toBeHidden();
  await page.getByRole("tab", { name: "Compare" }).click();
  await expect(page.locator("#ix-table .katex:visible")).toHaveCount(1);
  await worked.check();
  await expect(page.locator("#ix-table .katex:visible")).toHaveCount(6);
  await page.getByRole("tab", { name: "Lesson" }).click();
  await expect(solution).toBeVisible();
  for (const summary of (await outline.locator("summary").all()).slice(1)) {
    await summary.click();
  }
  const practice = outline.locator("details").last();
  await expect(practice.getByRole("button")).toHaveCount(1);
  await expect(practice.locator("button annotation")).toHaveText(latex("predict"));
  await expect(outline.locator("button:not(.ix-branch)")).toHaveCount(lesson.length);
  expect(await outline.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  await page.keyboard.press("Escape");
  await expect(first).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.keyboard.press("c");
  await page.getByRole("tab", { name: "Compare" }).press("Enter");
  await page.locator('#ix-table [data-visit="power"]').first().press("Enter");
  await expect(page.locator(front)).toHaveAttribute("data-cue", "power");
  await page.keyboard.press("c");
  await expect(outline.locator('[aria-current="step"]')).toHaveAttribute("data-visit", "power");
  await expect(worked).not.toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ix-table .katex:visible")).toHaveCount(1);
  await page.goBack();
  await page.getByRole("button", { name: "Continue here" }).click();
  await expect(page.locator(".ix-visit")).toBeHidden();
  await page.keyboard.press("c");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#ix-table .katex:visible")).toHaveCount(4);
});

test("isolate-x reference preserves the reading hold, both claims and browser history", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "&cue=power");
  const active = page.locator(front);
  const { rows } = lessonClock(lesson, 844);
  const y = rows.find(row => row.cue.id === "power")!.start + 25;
  await scroll(page, y);
  const saved = await page.evaluate(() => scrollY);
  for (const id of ["take", "subtract"]) {
    await page.keyboard.press("c");
    await expect(page.locator(front)).toHaveAttribute("data-sheet", "reference");
    expect(await page.locator(front).evaluate(el => el.getAnimations().length)).toBe(0);
    if (id === "subtract") await page.locator("#ix-outline summary").first().click();
    await page.locator('#ix-outline .ix-branch[data-visit="' + id + '"]').click();
    await expect(active).toHaveAttribute("data-sheet", "balance");
    await page.keyboard.press("Escape");
    await expect(active).toHaveAttribute("data-cue", id);
    await expect(page.getByRole("link", { name: "both sides" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(active).toHaveAttribute("data-cue", "power");
    expect(await page.evaluate(() => scrollY)).toBe(saved);
    await page.goForward();
    await expect(active).toHaveAttribute("data-cue", id);
    await page.goBack();
    await expect(active).toHaveAttribute("data-cue", "power");
  }
  await page.keyboard.press("c");
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("button", { name: /Close and return/ }).click();
  await expect(active).toHaveAttribute("data-cue", "power");
  await page.goForward();
  await expect(active).toHaveAttribute("data-sheet", "reference");
  await page.goBack();
  await expect(active).toHaveAttribute("data-cue", "power");
});

test("isolate-x overview carries a settled result and never completes a moving equation", async ({ page }, info) => {
  const pin = page.locator(".rw-pin");
  const mark = pin.locator("[data-landmark]");
  const settle = () => expect.poll(() => pin.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  for (const [cue, p, width] of [["sixteen", "1", 390], ["log", "0.437", 320], ["restore", "1", 920], ["power", "0", 390]] as const) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 800 });
    await open(page, "&cue=" + cue + "&p=" + p);
    await pin.evaluate(el => {
      el.querySelector<HTMLButtonElement>('h2:not([hidden]) button')!.click();
      for (const animation of el.getAnimations({ subtree: true })) animation.pause();
    });
    await expect(pin.locator('[data-landmark="title"]')).toHaveText("Exponential equations");
    await expect(mark).toHaveCount(cue === "log" ? 1 : 2);
    await expect(pin.locator('#ix-outline [aria-current="step"]')).toHaveAttribute("data-visit", cue);
    for (const fraction of [.25, .5, .75]) {
      await pin.evaluate((el, t) => {
        for (const animation of el.getAnimations({ subtree: true }))
          animation.currentTime = Number(animation.effect!.getTiming().duration) * t;
      }, fraction);
      await page.screenshot({ path: info.outputPath("overview-" + cue + "-" + fraction + ".png") });
    }
    // Reverse before the landmark has landed.
    await page.keyboard.press("Escape");
    await expect(page.locator(front)).toHaveAttribute("data-cue", cue);
    await settle();
    await expect(mark).toHaveCount(0);
    await expect(page.locator(front)).toHaveAttribute("data-progress", p);
  }
});

test("isolate-x overview slides only peer views, preserves each scroll and cancels cleanly", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await open(page, "&cue=log&p=0.437");
  const pin = page.locator(".rw-pin");
  const outline = page.locator("#ix-outline");
  const table = page.locator("#ix-table");
  const settle = () => expect.poll(() => pin.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press("c");
  await settle();
  await page.getByRole("checkbox").check();
  await outline.locator("summary").first().click();
  const scrollTop = await outline.evaluate(el => { el.scrollTop = 130; return el.scrollTop; });
  expect(scrollTop).toBeGreaterThan(0);
  const tabs = page.getByRole("tablist");
  const initial = await tabs.boundingBox();
  await page.getByRole("tab", { name: "Compare" }).focus();
  const moving = await pin.evaluate(el => {
    el.querySelector<HTMLButtonElement>("#ix-compare")!.click();
    const panels = [...el.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
    for (const panel of panels) {
      for (const a of panel.getAnimations()) {
        a.pause();
        a.currentTime = Number(a.effect!.getTiming().duration) / 2;
      }
    }
    return panels.map(panel => panel.getBoundingClientRect().left);
  });
  expect(moving[0]).toBeLessThan(0);
  expect(moving[1]).toBeGreaterThan(10);
  expect(await tabs.boundingBox()).toEqual(initial);
  await expect(outline).toHaveAttribute("inert", "");
  await page.keyboard.press("ArrowLeft");
  await settle();
  await page.keyboard.press("ArrowRight");
  await settle();
  const comparison = await table.evaluate(el => { el.scrollTop = 90; return el.scrollTop; });
  expect(comparison).toBeGreaterThan(0);
  await page.keyboard.press("ArrowLeft");
  await settle();
  expect(await outline.evaluate(el => el.scrollTop)).toBe(scrollTop);
  await expect(outline.locator("details[open]")).toHaveCount(2);
  await expect(page.getByRole("checkbox")).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await settle();
  expect(await table.evaluate(el => el.scrollTop)).toBe(comparison);
  await page.keyboard.press("Escape");
  await expect(page.locator(front)).toHaveAttribute("data-progress", "0.437");
  await settle();
  await page.keyboard.press("c");
  await page.setViewportSize({ width: 320, height: 568 });
  await expect(pin.locator("[data-landmark]")).toHaveCount(0);
  await expect(page.locator(front)).toHaveAttribute("data-sheet", "reference");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.keyboard.press("ArrowRight");
  await expect(outline).toHaveAttribute("inert", "");
  expect(await pin.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.keyboard.press("Escape");
  // Reduced motion paints an endpoint, while history keeps the fractional place.
  await expect(page.locator(front)).toHaveAttribute("data-progress", "0");
  await expect(page.locator(front + " [data-live]")).toHaveAttribute("data-live", "source-native");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(front)).toHaveAttribute("data-progress", "0.437");
});

test("isolate-x pointing follows the same 2 and x, then restores the precise occurrence", async ({ page }, info) => {
  const card = page.locator(front);
  const note = card.locator(".ix-note");
  const hit = (id: string) => card.locator(
    '[data-live="source-native"] [data-endpoint="source"] [data-kp-semantic-entity-id="' + id + '"], ' +
    '[data-live="target-native"] [data-endpoint="target"] [data-kp-semantic-entity-id="' + id + '"], ' +
    '[data-live="material-scene"] [data-kp-equation-material-semantic-entity-id="' + id + '"]'
  ).first();
  for (const [width, height, p, role] of [
    [390, 844, "1", "base"], [320, 568, "0.437", "base"], [1024, 780, "0.437", "unknown"]
  ] as const) {
    await page.setViewportSize({ width, height });
    await open(page, "&cue=log&p=" + p);
    const before = await page.evaluate(() => scrollY);
    const ink = (await hit(role).boundingBox())!;
    await page.screenshot({ path: info.outputPath("pointer-" + width + ".png") });
    await page.mouse.click(ink.x + ink.width / 2, ink.y + ink.height / 2);
    await expect(note).toHaveAttribute("data-pinned", "");
    await expect(card.locator('[data-algebra-cue="log"]')).toBeVisible();
    expect(await hit(role).boundingBox()).toEqual(ink);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    expect(new URL(page.url()).hash).toBe("");
    await expect.poll(() => note.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(note.getByRole("radio")).toHaveCount(p === "1" && role === "base" ? 3 : 0);
    const bubble = (await note.boundingBox())!;
    expect(bubble.y).toBeGreaterThan(ink.y + ink.height);
    expect(bubble.y + bubble.height).toBeLessThanOrEqual(height);
    expect(bubble.x).toBeGreaterThan(0);
    expect(bubble.x + bubble.width).toBeLessThan(width);
    await page.screenshot({ path: info.outputPath("popup-" + width + ".png") });
    const action = (await note.getByRole("button").boundingBox())!;
    await page.mouse.click(action.x + action.width / 2, action.y + action.height / 2);
    await expect(card).toHaveAttribute("data-sheet", "symbol");
    await expect(page.locator('[data-sheet="solve"]')).toHaveAttribute("inert", "");
    await expect(card).toHaveAttribute("data-point", role);
    await expect(card.getByRole("heading")).toHaveText(role === "base" ? "The base" : "The missing exponent");
    await expect.poll(() => card.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    const heading = (await card.getByRole("heading").boundingBox())!;
    const copy = (await card.locator("#ix-meaning").boundingBox())!;
    expect(heading.y + heading.height).toBeLessThan(copy.y);
    expect(copy.y + copy.height).toBeLessThan(ink.y);
    await page.screenshot({ path: info.outputPath("inspect-" + width + ".png") });
    await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "source-native");
    await page.screenshot({ path: info.outputPath("back-" + width + ".png") });
    await card.getByRole("button", { name: /Follow .* forward/ }).click();
    await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "material-scene");
    await page.keyboard.press("Escape");
    await expect(card).toHaveAttribute("data-sheet", "solve");
    await expect.poll(() => card.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(card.getByRole("button", { name: role === "base" ? "Inspect 2" : "Inspect x" })).toBeFocused();
    await expect(card).toHaveAttribute("data-progress", p);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    expect(await hit(role).boundingBox()).toEqual(ink);
  }
});

test.describe("isolate-x pointing with touch", () => {
  test.use({ hasTouch: true });
  test("only the indicated marks on the logarithm step respond", async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 568 });
    const card = page.locator(front);
    async function tap(id: string, outside = false) {
      const mark = card.locator('[data-live="target-native"] [data-endpoint="target"] [data-kp-semantic-entity-id="' + id + '"]');
      const b = (await mark.first().boundingBox())!;
      await page.touchscreen.tap(b.x + b.width / 2, b.y + (outside ? b.height + 22 : b.height / 2));
    }
    await open(page, "&cue=twice&p=1");
    await tap("base");
    await expect(card.getByRole("button", { name: "Inspect 2" })).toHaveCount(0);
    await expect(card.locator(".ix-note")).toBeHidden();
    await open(page, "&cue=log&p=1");
    await expect(card.locator(".rw-stage")).toHaveAttribute("data-discover", "");
    await tap("remainder");
    await tap("base", true);
    await expect(card.locator(".ix-note")).toBeHidden();
    await tap("base");
    await expect(card.locator(".ix-note")).toContainText("The base");
    await tap("remainder");
    await expect(card.locator(".ix-note")).toBeHidden();
    await tap("base");
    // Locator.tap may scroll a sticky target to the viewport centre,
    // which is a request to dismiss. Tap the actual visible coordinates.
    const follow = card.locator(".ix-note .ix-expand");
    await expect.poll(() => follow.evaluate(el => el.parentElement!.getAnimations({ subtree: true }).length)).toBe(0);
    const path = card.getByRole("radiogroup");
    const popup = card.locator(".ix-note");
    const before = (await popup.boundingBox())!;
    for (const [index, phrase] of [[1, "The operator"], [2, "The expression"], [0, "The base"]] as const) {
      const option = path.getByRole("radio").nth(index);
      const box = (await option.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(40);
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(option).toBeChecked();
      await expect(card.locator('.ix-readings [aria-hidden="false"]')).toContainText(phrase);
      expect(await popup.boundingBox()).toEqual(before);
      if (index === 2) {
        await expect.poll(() => card.locator(".ix-field").evaluate(el => el.getAnimations().length)).toBe(0);
        await page.screenshot({ path: info.outputPath("scope-touch.png") });
      }
    }
    expect(await popup.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    const link = (await follow.boundingBox())!;
    expect(link.y + link.height).toBeLessThan(568);
    await page.touchscreen.tap(link.x + link.width / 2, link.y + link.height / 2);
    await expect(card.getByRole("heading")).toHaveText("The base");
    await expect.poll(() => card.evaluate(el => el.getAnimations().length)).toBe(0);
    await card.getByRole("button", { name: "Close and return to the equation" }).tap();
    await expect(card.getByRole("button", { name: "Inspect 2" })).toBeFocused();
    await open(page, "&cue=predict&p=1");
    await expect(card.getByRole("button", { name: "Inspect 2" })).toHaveCount(0);
    await expect(card.locator(".ix-note")).toBeHidden();
    await expect(card.locator(".rw-essay-prose p:not([inert])")).toHaveText("What would you do first? Then how would you get x alone?");
  });
});

test("isolate-x pointing with keys, direct entry, reduced motion and plain text", async ({ page }) => {
  const card = page.locator(front);
  await open(page, "&cue=log&p=0.437");
  const control = card.getByRole("button", { name: "Inspect x" });
  await control.focus();
  await expect(card.locator(".ix-note")).toContainText("The missing exponent");
  await page.keyboard.press("Enter");
  await expect(card.locator(".ix-note .ix-expand")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card.getByRole("button", { name: "Close and return to the equation" })).toBeFocused();
  await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "source-native");
  await page.setViewportSize({ width: 375, height: 667 });
  await expect(card.getByRole("heading")).toHaveText("The missing exponent");
  await page.goBack();
  await expect(control).toBeFocused();
  await expect(card).toHaveAttribute("data-progress", "0.437");
  await page.goForward();
  await expect(card).toHaveAttribute("data-point", "unknown");
  await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "material-scene");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "&cue=log&p=1#inspect-base");
  await card.getByRole("button", { name: /Follow 2 back/ }).click();
  await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "source-native");
  await card.getByRole("button", { name: /Follow 2 forward/ }).click();
  await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "target-native");
  await page.keyboard.press("Escape");
  await expect(card.getByRole("button", { name: "Inspect 2" })).toBeFocused();
  await open(page, "&mode=text#log");
  await page.getByText("What does 2 mean here?").click();
  await expect(page.locator("#log details p").first()).toBeVisible();
  await expect(page.locator("#log details summary annotation")).toHaveText(["\\log_{2}", "\\log_{2}16"]);
  await page.goto(url + "&cue=factor#inspect-base");
  await expect(page.locator(".rw-gap")).toHaveAttribute("data-problem", "invalid-position");
});

test("isolate-x pointing restores an ordinary scroll hold even when the trace reverses and closes in flight", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  const log = lessonClock(lesson, 844).rows.find(row => row.cue.id === "log")!;
  await scroll(page, log.end + Math.round((log.bottom - log.end) / 2));
  const card = page.locator(front);
  const y = await page.evaluate(() => scrollY);
  const read = card.locator('[data-algebra-cue="log"]');
  const before = await read.boundingBox();
  const two = card.getByRole("button", { name: "Inspect 2" });
  await two.press("Enter");
  await expect(card.locator(".ix-note .ix-expand")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card.locator("[data-live]")).toHaveAttribute("data-live", "material-scene");
  await card.getByRole("button", { name: /Follow 2 forward/ }).click();
  await page.keyboard.press("Escape");
  await expect(two).toBeFocused();
  await expect(card).toHaveAttribute("data-cue", "log");
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await expect.poll(() => read.boundingBox()).toEqual(before);
  await scroll(page, log.bottom + 500);
  await expect(card.getByRole("button", { name: "Inspect 2" })).toHaveCount(0);
  await expect(card).not.toHaveAttribute("data-point", /.+/);
});

test("isolate-x pointing previews on dwell and dismisses without taking over reading", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&cue=log&p=1");
  const card = page.locator(front);
  const note = card.locator(".ix-note");
  const base = card.locator('[data-live] [data-endpoint="target"] [data-kp-semantic-entity-id="base"]').first();
  const b = (await base.boundingBox())!;
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await expect(note).toBeVisible();
  await expect(note.locator(".ix-expand")).toBeHidden();
  await expect.poll(() => note.evaluate(el => el.getAnimations().length)).toBe(0);
  await page.screenshot({ path: info.outputPath("hover-390.png") });
  await page.mouse.move(10, 10);
  await expect(note).toBeHidden();
  await page.mouse.move(x, y);
  await expect(note).toBeVisible();
  await page.mouse.click(x, y);
  await page.mouse.move(10, 10);
  await expect(note.locator(".ix-expand")).toBeVisible();
  await expect(note).toContainText("We raise 2 to a power to get 16.");
  await page.keyboard.press("Escape");
  await expect(note).toBeHidden();
  await expect(card.getByRole("button", { name: "Inspect 2" })).toBeFocused();
  await page.mouse.click(x, y);
  await expect(note).toBeVisible();
  const before = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 36);
  await expect(note).toBeHidden();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(before);
  expect(new URL(page.url()).hash).toBe("");
});

test("isolate-x pointing keeps Follow reachable on a short screen and drops a pending hover on scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await open(page, "&cue=log&p=1");
  const card = page.locator(front);
  const mark = card.locator('[data-live] [data-endpoint="target"] [data-kp-semantic-entity-id="base"]').first();
  const b = (await mark.boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  const note = card.locator(".ix-note");
  await expect.poll(() => note.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const pop = (await note.boundingBox())!;
  expect(pop.y).toBeGreaterThan(0);
  const prose = (await card.locator('[data-algebra-cue="log"]').boundingBox())!;
  expect(pop.y + pop.height).toBeLessThan(prose.y);
  expect(pop.y + pop.height).toBeLessThan(b.y);
  await page.mouse.click(2, 2);
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(0, -24);
  await expect(card).not.toHaveAttribute("data-point", /.+/);
  await expect(note).toBeHidden();
});

test("isolate-x scopes preview a group, commit its meaning and return without moving the original", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&cue=log&p=1");
  const card = page.locator(front);
  const ink = (id: string) => card.locator('[data-live="target-native"] [data-endpoint="target"] [data-kp-semantic-entity-id="' + id + '"]').first();
  const base = (await ink("base").boundingBox())!;
  const op = (await ink("log").boundingBox())!;
  const input = (await ink("remainder").boundingBox())!;
  const field = card.locator(".ix-field");
  const note = card.locator(".ix-note");
  const radios = note.getByRole("radio");
  const words = note.locator('.ix-readings [aria-hidden="false"]');
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(2, 2);
  await expect(ink("base")).toHaveCSS("background-image", "none");
  await page.mouse.move(base.x, base.y + 15);
  await expect(ink("base")).toHaveCSS("background-image", /gradient/);
  await page.mouse.click(base.x + base.width / 2, base.y + base.height / 2);
  await expect(radios).toHaveCount(3);
  await expect.poll(() => note.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const spot = await note.boundingBox();
  async function checkRange(start: number, end: number) {
    await expect.poll(async () => {
      const box = (await field.boundingBox())!;
      return Math.max(Math.abs(box.x - start), Math.abs(box.x + box.width - end));
    }).toBeLessThan(1);
    expect(await ink("base").boundingBox()).toEqual(base);
    expect(await note.boundingBox()).toEqual(spot);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  }
  await checkRange(base.x, base.x + base.width);
  const middle = (await radios.nth(1).boundingBox())!;
  await page.mouse.move(middle.x + 10, middle.y + 10);
  await checkRange(op.x, base.x + base.width);
  await expect(words).toContainText("The base");
  await page.mouse.move(2, 2);
  await checkRange(base.x, base.x + base.width);
  await page.mouse.click(middle.x + 10, middle.y + 10);
  await expect(words).toContainText("The operator");
  await page.mouse.move(2, 2);
  await checkRange(op.x, base.x + base.width);
  await page.screenshot({ path: info.outputPath("scope-operator.png") });
  await page.keyboard.press("ArrowUp");
  await expect(radios.nth(2)).toBeFocused();
  await expect(words).toContainText("The expression");
  await checkRange(op.x, input.x + input.width);
  await page.screenshot({ path: info.outputPath("scope-expression.png") });
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await expect(radios.first()).toBeChecked();
  await checkRange(base.x, base.x + base.width);
  await page.keyboard.press("Escape");
  await expect(note).toBeHidden();
  await expect(field).toBeHidden();
  await expect(card.getByRole("button", { name: "Inspect 2" })).toBeFocused();
  expect(new URL(page.url()).hash).toBe("");
});

test("isolate-x scopes respect the displayed endpoint, adjacent hold and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [where, count] of [["name&p=1", 0], ["log&p=0.437", 0], ["log&p=0.7", 3], ["answer&p=0", 3]] as const) {
    await open(page, "&cue=" + where);
    const card = page.locator(front);
    await card.getByRole("button", { name: "Inspect 2" }).press("Enter");
    await expect(card.getByRole("radio")).toHaveCount(count);
    if (count) {
      await page.keyboard.press("ArrowRight");
      await expect(card.getByRole("radio").nth(1)).toBeChecked();
      expect(await card.locator(".ix-field").evaluate(el => el.getAnimations().length)).toBe(0);
    }
    await page.keyboard.press("Escape");
    await expect(card.locator(".ix-note")).toBeHidden();
  }
  // A rounded view of the next action is outside the navigable log hold.
  await open(page, "&cue=answer&p=0.1");
  await expect(page.locator(front).getByRole("button", { name: "Inspect 2" })).toHaveCount(0);
});
