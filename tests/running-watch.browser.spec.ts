import { expect, test, type Page } from "@playwright/test";

const url = "/?view=ftc-tutorial&lesson=running-watch";
async function open(page: Page, suffix = "") {
  page.on("pageerror", error => console.log(error.stack));
  page.on("console", msg => { if (msg.type() === "error") console.log(msg.text()); });
  await page.goto(url + suffix);
  await expect(page.locator("[data-running-watch]")).toHaveAttribute("data-running-watch", /ready|repair-required/, { timeout: 18_000 });
  await healthy(page);
}

async function healthy(page: Page) {
  const problem = await page.locator(".rw-gap").allTextContents();
  expect(problem).toEqual([]);
}

async function seek(page: Page, id: string, p: number) {
  await page.locator(`[data-watch-cue="${id}"]`).evaluate(async (el, progress) => {
    const from = Number(el.getAttribute("data-start")), to = Number(el.getAttribute("data-end"));
    scrollTo(0, from + progress * (to - from));
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, p);
  await healthy(page);
  await expect(page.locator(`.rw-pin[data-cue="${id}"]`)).toHaveCount(1);
}

async function advance(page: Page, distance: number) {
  await page.evaluate(async dy => {
    window.scrollBy(0, dy);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, distance);
}

test("essay area keeps the same drawing and reading distances across prose placements", async ({ page }, info) => {
  const pin = page.locator(".rw-pin[data-essay]");
  const paragraph = pin.locator(".rw-group:not([inert]) .rw-essay-prose:visible p:not([aria-hidden])");
  const held = pin.locator(".rw-held-question");
  const plot = pin.locator('[data-sheet="minute"] .rw-plot');
  for (const width of [390, 1280, 320]) {
    const height = width === 320 ? 620 : 844;
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    let control;
    for (const layout of ["essay", "caption", "hybrid"]) {
      await open(page, `&attention=${layout}&cue=minute&p=0.437`);
      await expect(pin.locator(".kp-caption-frame")).toHaveCount(layout === "essay" ? 0 : 1);
      const rect = (await plot.boundingBox())!;
      const prose = (await paragraph.boundingBox())!;
      // Firefox rounds viewport edges independently as the plot moves.
      // Coordinates inherit that noise from the measured plot height.
      const area = (await plot.locator('[data-mark="overlap"]').getAttribute("d"))!;
      const snapshot = {
        copy: await paragraph.innerText(), commands: area.match(/[A-Za-z]/g),
        geometry: [rect.width, rect.height, ...area.match(/-?\d+(?:\.\d+)?/g)!.map(Number)],
        distances: await pin.locator("[data-watch-cue]").evaluateAll(cues => {
          const start = Number(cues[0]!.getAttribute("data-start"));
          return cues.map(c => ["data-start", "data-end"].map(key => Number(c.getAttribute(key)) - start));
        })
      };
      control ??= snapshot;
      expect(snapshot).toEqual({
        ...control, geometry: control.geometry.map(value => expect.closeTo(value, 3))
      });
      if (layout === "essay") expect(prose.y + prose.height).toBeLessThanOrEqual(rect.y);
      else expect(prose.y).toBeGreaterThanOrEqual(rect.y + rect.height);
      if (layout === "hybrid") {
        const box = (await held.boundingBox())!;
        expect(box.y + box.height).toBeLessThanOrEqual(rect.y);
      } else await expect(held).toHaveCount(0);
      await pin.screenshot({ path: info.outputPath(`${layout}-${width}-placement.png`) });
      expect((await pin.boundingBox())!.height).toBeLessThan(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if (layout === "essay") continue;
      const why = pin.locator("button[data-why-area], p:not([aria-hidden]) [data-why-area]");
      await why.click();
      await expect(held).toBeHidden();
      await expect(page).toHaveURL(new RegExp("attention=" + layout + ".*#why-area$"));
      await page.keyboard.press("Escape");
      await expect(why).toBeFocused();
      await expect(pin.locator('[data-sheet="area"]')).toBeHidden();
      await expect(pin).toHaveAttribute("data-progress", "0.437");
      await expect(paragraph).toHaveText(snapshot.copy);
      await seek(page, "cancel", .45);
      await pin.screenshot({ path: info.outputPath(`${layout}-${width}-cancel.png`) });
      await seek(page, "out", 1);
      expect((await plot.boundingBox())!.y).toBeCloseTo(rect.y, 0);
      await pin.screenshot({ path: info.outputPath(`${layout}-${width}-out.png`) });
      if (width === 390 && layout === "hybrid") {
        await seek(page, "minute", 1);
        await pin.locator("button[data-choose]").click();
        await pin.getByRole("button", { name: "Distance" }).click();
        await expect(page).toHaveURL(/#watch-hybrid$/);
        await page.reload();
        await expect(pin).toHaveAttribute("data-inspecting", "window");
        await page.keyboard.press("Escape");
        await expect(held).toBeVisible();
        await expect(pin).toHaveAttribute("data-essay", "shaded");
      }
      await page.getByRole("link", { name: "Read as text" }).click();
      await expect(page.getByRole("link", { name: "Read with motion" })).toHaveAttribute("href", new RegExp("attention=" + layout + "$"));
    }
  }
});

test("essay area and ordinary inspection keep separate controls and remeasure the same minute", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&attention=essay&cue=minute&p=.437");
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("button[data-why-area], p:not([aria-hidden]) [data-why-area]");
  await pin.locator("button[data-choose]").click();
  await pin.getByRole("button", { name: "Distance" }).click();
  await expect(pin).toHaveAttribute("data-inspecting", "window");
  await expect(why).toBeHidden();
  const sheet = pin.locator('[data-sheet="minute"]');
  expect((await sheet.boundingBox())!.y).toBe((await pin.boundingBox())!.y);
  await expect(sheet.locator("[data-resume]")).toBeInViewport();
  await page.setViewportSize({ width: 412, height: 700 });
  await advance(page, 0);
  await healthy(page);
  await page.keyboard.press("Escape");
  await expect(pin).toHaveAttribute("data-progress", "0.437");
  await expect(why).toBeVisible();
  await expect(pin.locator("[data-area-back]")).toBeHidden();
  await why.click();
  await expect(pin.locator("[data-area-back]")).toBeVisible();
  await expect(why).toBeHidden();
  await page.goBack();
  await expect(pin.locator("[data-area-back]")).toBeHidden();
  await expect(why).toBeFocused();
});

test("essay area cards lift and recede within the phone gutter", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&attention=essay&cue=minute&p=.437");
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("button[data-why-area], p:not([aria-hidden]) [data-why-area]");
  const edge = pin.locator("[data-area-back]");
  const width = (await pin.locator(".rw-group:not([inert])").boundingBox())!.width;
  const settled = async () => {
    await page.waitForFunction(() => !document.querySelector("[data-leaving]") &&
      !document.querySelector(".rw-pin[data-essay]")!.getAnimations({ subtree: true }).length);
    await healthy(page);
  };
  const capture = async (name: string) => {
    await page.screenshot({ path: info.outputPath(name + ".png") });
  };
  // Pause the actual live elements, including on engines without snapshot support.
  const inspect = async (direction: "open" | "return") => {
    const names = await pin.evaluate(el => {
      const moving = [];
      for (const animation of el.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getTiming().duration) * .25;
      }
      for (const sheet of el.querySelectorAll<HTMLElement>("[data-sheet]"))
        if (sheet.getAnimations().length) moving.push(sheet.dataset["sheet"]);
      return moving;
    });
    expect(names).toEqual(["minute", "area"]);
    await capture("during-" + direction);
    await pin.evaluate(el => {
      for (const animation of el.getAnimations({ subtree: true })) animation.finish();
    });
  };
  await why.click();
  await inspect("open");
  await expect(edge).toBeFocused();
  await settled();
  await capture("one-sheet");
  await page.keyboard.press("Escape");
  await inspect("return");
  await expect(why).toBeFocused();
  await settled();
  await expect(pin).toHaveAttribute("data-progress", "0.437");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await why.click();
  await advance(page, 620);
  await pin.locator("p:not([aria-hidden]) [data-why-seconds]").click();
  await expect(edge).toHaveAccessibleName(/Back to the product/);
  await settled();
  for (const size of [{ width: 320, height: 620 }, { width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    await page.setViewportSize(size);
    await advance(page, 0);
    const front = (await pin.locator(".rw-group:not([inert])").boundingBox())!;
    const parent = (await edge.boundingBox())!;
    expect(parent.x).toBeLessThan(front.x);
    expect(parent.x).toBeGreaterThan(0);
    expect(parent.y).toBeLessThan(front.y);
    expect(front.x + front.width).toBeLessThanOrEqual(size.width);
    expect(front.width).toBe((await pin.boundingBox())!.width);
    if (size.width === 390) expect(front.width).toBe(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    await capture("stack-" + size.width);
  }
});

test("essay area keeps the original elements suspended through interruption and reverse", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&attention=essay&cue=minute&p=.437");
  const pin = page.locator(".rw-pin[data-essay]");
  const sheets = pin.locator("[data-sheet]");
  const first = pin.locator('p:not([aria-hidden]) a[data-why-area]');
  const second = pin.locator('p:not([aria-hidden]) a[data-why-seconds]');
  await expect(sheets).toHaveCount(1);
  const minute = await first.elementHandle();
  const curve = await pin.locator('.rw-plot [data-mark="overlap"]').elementHandle();
  await expect(first).toHaveAttribute("href", /p=0.437#why-area$/);
  await first.click();
  await expect(sheets).toHaveCount(2);
  await advance(page, 620);
  const factor = pin.locator('[data-sheet="area"] [data-live="material-scene"] [data-kp-equation-material-owner-id]').first();
  const token = await factor.elementHandle();
  const pose = await factor.evaluate(el => el.outerHTML);
  await second.press("Enter");
  await expect(sheets).toHaveCount(3);
  await expect(pin.locator("[data-sheet]:not([inert])")).toHaveCount(1);
  await expect(pin.locator('[data-sheet="area"]')).toHaveAttribute("inert", "");
  await expect(first).not.toBeFocused();
  await advance(page, 500);
  expect(await token!.evaluate(el => el.outerHTML)).toBe(pose);
  await page.keyboard.press("Escape");
  await expect(second).toBeFocused();
  expect(await factor.evaluate((el, saved) => el === saved, token!)).toBe(true);
  // Reopen before the previous sheet has finished retreating.
  await second.press("Enter");
  await expect(pin).toHaveAttribute("data-card", "seconds");
  await page.keyboard.press("Escape");
  await expect(second).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(first).toBeFocused();
  await expect(pin.locator("[data-leaving]")).toHaveCount(0);
  expect(await first.evaluate((el, saved) => el === saved, minute!)).toBe(true);
  expect(await pin.locator('[data-sheet="minute"] .rw-plot [data-mark="overlap"]')
    .evaluate((el, saved) => el === saved, curve!)).toBe(true);
  await expect(sheets).toHaveCount(3);
  await healthy(page);
});

test("essay area cards share a resting place and offer a return at each conclusion", async ({ page }, info) => {
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("button[data-why-area], p:not([aria-hidden]) [data-why-area]");
  const seconds = pin.locator("p:not([aria-hidden]) [data-why-seconds]");
  const close = pin.getByRole("button", { name: /^Close and return/ });
  const resume = pin.getByRole("button", { name: /^↖ Return/ });
  const paper = () => pin.locator(".rw-group:not([inert])").evaluate(el => {
    const { backgroundColor, borderRadius, boxShadow } = getComputedStyle(el);
    const { x, y, width, height } = el.getBoundingClientRect();
    return { front: { x, y, width, height }, backgroundColor, borderRadius, boxShadow };
  });
  const layout = async () => {
    const surface = await paper();
    const { front } = surface;
    const corner = (await close.boundingBox())!;
    const { width, height } = page.viewportSize()!;
    expect(corner.width).toBeGreaterThanOrEqual(44);
    expect(corner.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(front.x + front.width / 2 - width / 2)).toBeLessThan(1);
    const top = (await pin.boundingBox())!.y;
    if (top > 8) expect(Math.abs(front.y + front.height / 2 - height / 2)).toBeLessThan(1);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(front.y + front.height).toBeLessThanOrEqual(height);
    return { surface, corner, plot: await pin.locator(".rw-group:not([inert]) .rw-plot").boundingBox() };
  };
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [1280, 800]] as const) {
    await page.setViewportSize({ width, height });
    await open(page, "&attention=essay&cue=minute&p=.437");
    const minute = await page.evaluate(() => scrollY);
    const root = await paper();
    expect(root.boxShadow).not.toBe("none");
    await expect(close).toBeHidden();
    await expect(pin.locator("[data-area-back]")).toBeHidden();
    await page.screenshot({ path: info.outputPath(`minute-${width}.png`) });
    await why.click();
    await expect(close).toBeVisible();
    const resting = await layout();
    expect(resting.surface).toEqual(root);
    await advance(page, 620);
    await expect(resume).toBeHidden();
    await seconds.click();
    await expect(close).toHaveAccessibleName(/rectangle/);
    expect(await layout()).toEqual(resting);
    await advance(page, 2000);
    await expect(resume).toContainText("Return to the rectangle");
    expect(await layout()).toEqual(resting);
    await page.screenshot({ path: info.outputPath(`return-${width}.png`) });
    await resume.click();
    await expect(seconds).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(620);
    await seconds.click();
    await close.click();
    await expect(seconds).toBeFocused();
    await advance(page, 2000);
    await expect(resume).toContainText("Return to the minute");
    expect(await layout()).toEqual(resting);
    await resume.focus();
    await advance(page, -200);
    await expect(resume).toBeHidden();
    await expect(pin.locator("[data-area-back]")).toBeFocused();
    await advance(page, 200);
    await resume.press("Enter");
    await expect(why).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(minute);
    await expect(close).toBeHidden();
    expect(await paper()).toEqual(root);
    // The root still belongs to the document. It leaves with the end
    // of the passage and comes back on the same scroll clock.
    await seek(page, "five", 1);
    const next = page.getByRole("heading", { name: "How short a comparison do we need?" });
    await next.evaluate(el => el.scrollIntoView({ block: "center" }));
    const heading = (await next.boundingBox())!;
    const released = (await paper()).front;
    expect(released.y).toBeLessThan(root.front.y);
    expect(released.y + released.height).toBeLessThan(heading.y);
    await page.screenshot({ path: info.outputPath(`release-${width}.png`) });
    await seek(page, "minute", .437);
    expect(await paper()).toEqual(root);
  }
});

test("essay area saves the visible moment if focus scrolls before the next paint", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 730 });
  await open(page, "&attention=essay&cue=minute&p=1");
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("p:not([aria-hidden]) [data-why-area]");
  const seconds = pin.locator("p:not([aria-hidden]) [data-why-seconds]");
  const interrupt = (button: typeof why) => button.evaluate(el => {
    const shown = scrollY;
    scrollBy(0, -133);
    if (!(el instanceof HTMLAnchorElement)) throw new Error("Expected a claim link");
    el.click();
    return shown;
  });
  const minute = await interrupt(why);
  await expect(pin.locator("[data-area-back]")).toBeFocused();
  await advance(page, 620);
  const product = await interrupt(seconds);
  await expect(pin).toHaveAttribute("data-card", "seconds");
  await page.keyboard.press("Escape");
  await expect(seconds).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(product);
  await page.keyboard.press("Escape");
  await expect(why).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(minute);
  await advance(page, 200);
  await expect(pin).toHaveAttribute("data-cue", "in");
});

test("essay area cards return through the product to the interrupted minute", async ({ page }, info) => {
  const minute = "&attention=essay&cue=minute&p=0.437";
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("button[data-why-area], p:not([aria-hidden]) [data-why-area]");
  const seconds = pin.getByRole("link", { name: "The seconds cancel" });
  const edge = pin.locator("[data-area-back]");
  const copy = pin.locator(".rw-group:not([inert]) .rw-essay-prose:visible p:not([aria-hidden])");
  const capture = async (name: string) => {
    await expect(copy).toHaveCount(1);
    const bounds = (await pin.boundingBox())!;
    expect(bounds.height).toBeLessThanOrEqual(page.viewportSize()!.height - 8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    await pin.screenshot({ path: info.outputPath(name + ".png"), animations: "disabled" });
  };
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
    await open(page, minute);
    const passage = await copy.innerText();
    const at = await page.evaluate(() => scrollY);
    await why.click();
    await expect(edge).toBeFocused();
    await expect(seconds).toBeHidden();
    const y = width === 320 ? 410 : 620;
    await advance(page, y);
    await expect(seconds).toBeVisible();
    const product = await copy.innerText();
    const marks = await owner(page, "minute", width === 320 ? "source-native" : "material-scene");
    await capture("product-" + width);
    await seconds.press("Enter");
    await expect(edge).toHaveAccessibleName(/Back to the product/);
    await expect(edge).toBeFocused();
    await expect(seconds).toBeHidden();
    await expect(copy).toContainText("one-second trips");
    await expect(page).toHaveURL(/#why-seconds$/);
    const drawing = pin.locator('[data-sheet="seconds"] .rw-plot');
    await expect(drawing.locator('[data-mark^="duration-"]')).toHaveText(["1 s", "1 s"]);
    await advance(page, 640);
    await expect(copy).toContainText("number two");
    await expect(drawing).toHaveCSS("opacity", "0");
    await owner(page, "minute", "target-native");
    await capture("units-" + width);
    await advance(page, 200);
    await expect(drawing).toHaveCSS("opacity", "1");
    await expect(copy).toContainText("six metres");
    const columns = pin.locator('.rw-plot [data-mark^="trip-"]:visible');
    await expect(columns).toHaveText(["3 m", "3 m"]);
    await capture("distance-" + width);
    await advance(page, -180);
    await expect(columns).toHaveCount(0);
    await expect(drawing).toHaveCSS("opacity", "0");
    if (width === 390) await page.keyboard.press("Escape");
    else await edge.click();
    await expect(seconds).toBeFocused();
    await expect(copy).toHaveText(product);
    expect(await page.evaluate(() => scrollY)).toBe(y);
    expect(await owner(page, "minute", width === 320 ? "source-native" : "material-scene")).toEqual(marks);
    await page.goBack();
    await expect(why).toBeFocused();
    await expect(copy).toHaveText(passage);
    expect(await page.evaluate(() => scrollY)).toBe(at);
    await expect(pin).toHaveAttribute("data-progress", "0.437");
  }
  await open(page, minute + "#why-seconds");
  await expect(edge).toHaveAccessibleName(/Back to the product/);
  await page.reload();
  await expect(edge).toBeFocused();
  await page.goBack();
  await expect(seconds).toBeFocused();
  await expect(pin).toHaveAttribute("data-area-step", "units");
  await advance(page, 130);
  const y = await page.evaluate(() => scrollY);
  await seconds.click();
  await page.setViewportSize({ width: 412, height: 730 });
  await page.goBack();
  await expect(seconds).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(y);
  await page.goForward();
  await expect(edge).toHaveAccessibleName(/Back to the product/);
  await edge.click();
  await expect(seconds).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(why).toBeFocused();
  await expect(pin).toHaveAttribute("data-progress", "0.437");
  await healthy(page);
});

test("essay area detour carries both factors and gives back the exact interrupted minute", async ({ page }, info) => {
  const pin = page.locator(".rw-pin[data-essay]");
  const why = pin.locator("p:not([aria-hidden]) a[data-why-area]");
  const back = page.getByRole("button", { name: "Back to the minute" });
  const outline = pin.locator('[data-sheet="minute"] .rw-plot [data-mark="overlap"]');
  const minute = "&attention=essay&cue=minute&p=";
  const study = async (name: string, y: number, width: number) => {
    await advance(page, y - await page.evaluate(() => window.scrollY));
    await healthy(page);
    await expect(pin).toHaveAttribute("data-area-step", name);
    await expect(pin.locator(".rw-group:not([inert]) .rw-essay-prose:visible p:not([aria-hidden])")).toHaveCount(1);
    await pin.screenshot({ path: info.outputPath(`essay-${width}-${name}-${y}.png`) });
  };
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    await open(page, minute + ".437");
    const before = await outline.getAttribute("d");
    const departure = await page.evaluate(() => scrollY);
    await why.press("Enter");
    await expect(back).toBeFocused();
    await study("steady", 270, width);
    await study("product", 410, width);
    await owner(page, "minute", "source-native");
    await study("product", 620, width);
    const moving = await owner(page, "minute", "material-scene");
    await expect(pin.locator('[data-mark="steady-1"]')).toBeHidden();
    expect(moving.map(mark => mark.id)).toEqual(expect.arrayContaining(["elapsed", "per-second", "unit-second"]));
    await study("units", 1010, width);
    await owner(page, "minute", "target-native");
    await expect(pin.locator('[data-mark="steady-1"]')).toBeVisible();
    for (const part of ["per-second", "unit-second"]) {
      const symbol = pin.locator(`[data-step="measure"] [data-endpoint="target"] [data-kp-semantic-entity-id="${part}"]`);
      expect(await symbol.evaluate(el => getComputedStyle(el, "::after").content)).not.toBe("none");
    }
    await study("bounds", 1300, width);
    await study("refine", 1770, width);
    await study("finish", 1900, width);
    await expect(pin.locator('[data-sheet="area"] .rw-answer')).toContainText("186.67");
    await study("product", 620, width);
    expect(await owner(page, "minute", "material-scene")).toEqual(moving);
    await page.keyboard.press("Escape");
    await expect(why).toBeFocused();
    await expect(pin).toHaveAttribute("data-progress", "0.437");
    // Firefox can change the last few bits of a fractional SVG viewport
    // after remeasurement. Check every control point as well as the exact cue.
    const after = await outline.getAttribute("d");
    const coordinates = (path: string) => path.match(/-?[0-9.]+/g)!.map(Number);
    expect(after!.replace(/-?[0-9.]+/g, "")).toBe(before!.replace(/-?[0-9.]+/g, ""));
    const oldPoints = coordinates(before!), points = coordinates(after!);
    expect(points).toHaveLength(oldPoints.length);
    points.forEach((value, i) => expect(value).toBeCloseTo(oldPoints[i]!, 3));
    expect(await page.evaluate(() => scrollY)).toBe(departure);
    await page.goForward();
    await expect(back).toBeVisible();
    await page.setViewportSize({ width: 412, height: 730 });
    await study("units", 1010, 412);
    await back.click();
    await expect(why).toBeFocused();
    await expect(pin).toHaveAttribute("data-progress", "0.437");
    await seek(page, "minute", 1);
    await why.click();
    await page.reload();
    await expect(back).toBeFocused();
    await page.goBack();
    await expect(why).toBeFocused();
    await expect(pin).toHaveAttribute("data-essay", "shaded");
    await advance(page, 200);
    await expect(pin).toHaveAttribute("data-cue", "in");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, minute + "1#why-area");
  await study("product", 520, 412);
  await owner(page, "minute", "source-native");
  await study("product", 720, 412);
  await owner(page, "minute", "target-native");
  await back.click();
  await expect(why).toBeFocused();
});

test("essay connects the fixed denominator to area and returns to the original readings", async ({ page }, info) => {
  const pin = page.locator(".rw-pin[data-essay]");
  const plot = pin.locator(".rw-plot");
  const paragraph = pin.locator(".rw-group:not([inert]) .rw-essay-prose:visible p:not([aria-hidden])");
  for (const width of [390, 320, 1280]) {
    const height = width === 320 ? 620 : 844;
    await page.setViewportSize({ width, height });
    await open(page, "&attention=essay&cue=puzzle");
    const snap = async (name: string) => {
      await expect(pin).toHaveAttribute("data-essay", name);
      await expect(paragraph).toHaveCount(1);
      const rect = await pin.boundingBox();
      expect(rect!.height).toBeLessThan(height);
      expect(await paragraph.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual((await plot.boundingBox())!.y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await pin.screenshot({ path: info.outputPath(`essay-${width}-${name}.png`) });
    };
    const trace = () => plot.locator('[data-mark="mean-trace"]').getAttribute("d");
    const original = await trace();
    const y = (await plot.boundingBox())!.y;
    const space = await pin.locator(".rw-guide").evaluate(el => Math.round(el.getBoundingClientRect().height));
    await snap("puzzle");
    await advance(page, space + 20);
    await snap("definition");
    await expect(pin.locator(".rw-quotient .katex")).toBeVisible();
    await advance(page, -space - 20);
    await expect(pin).toHaveAttribute("data-essay", "puzzle");
    for (const [id, p, name] of [["rectangle", 1, "rectangle"], ["minute", .4, "minute"],
      ["minute", 1, "shaded"], ["in", 1, "in"], ["out", 1, "out"], ["cancel", .45, "cancel"]] as const) {
      await seek(page, id, p);
      await snap(name);
      if (name === "minute" || name === "shaded") {
        const estimates = plot.locator('[data-mark="estimates"]');
        if (name === "minute") await expect(estimates).toBeVisible();
        else await expect(estimates).toBeHidden();
      }
      expect((await plot.boundingBox())!.y).toBeCloseTo(y, 0);
    }
    await seek(page, "cancel", 1);
    await advance(page, space + 20);
    await snap("recall");
    expect(await trace()).toBe(original);
    await open(page, "&attention=essay&cue=shared");
    await advance(page, 130);
    await snap("difference");
    await expect(pin.locator(".rw-answer")).toContainText("−0.60 m");
  }
  const prose = await pin.locator(".rw-essay-prose:visible p").allTextContents();
  await seek(page, "minute", .5);
  await pin.locator("a[data-why-area]:visible").click();
  await advance(page, 620);
  await pin.locator("a[data-why-seconds]:visible").click();
  const area = await pin.locator(".rw-group[data-area-step] .rw-essay-prose p").allTextContents();
  expect(area).toHaveLength(9);
  await page.keyboard.press("Escape");
  await expect(pin).toHaveAttribute("data-card", "area");
  await page.keyboard.press("Escape");
  await expect(pin).not.toHaveAttribute("data-card", /./);
  await page.getByRole("link", { name: "Read as text" }).click();
  await expect(page.locator("[data-running-watch]")).toHaveAttribute("data-running-watch", "text");
  const text = await page.locator(".rw-article").innerText();
  for (const sentence of prose) expect(text).toContain(sentence);
  const areaNote = page.locator(".rw-prose > details.rw-area-note");
  await areaNote.locator(":scope > summary").click();
  await page.getByText("Why do the seconds cancel?", { exact: true }).click();
  await expect(areaNote.locator("details")).toContainText("number two still matters");
  const detail = await areaNote.innerText();
  for (const sentence of area) expect(detail).toContain(sentence);
  expect(detail).toContain("4 equal intervals");
  expect(detail).toContain("128 equal intervals");
  await expect(page.locator(".rw-area-note .katex")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Read with motion" })).toHaveAttribute("href", /attention=essay/);
});

test("cinematic watch keeps both seconds on one scale through inspection, reversal and return", async ({ page }, info) => {
  const pin = page.locator(".rw-pin[data-cinema]");
  const strip = (id: string) => pin.locator(`.rw-plot [data-mark="${id}"]`);
  const bounds = () => Promise.all(["leaving", "entering"].map(id => strip(id).boundingBox()));
  const snap = (name: string) => pin.screenshot({ path: info.outputPath(`cinema-${name}.png`) });
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    await open(page, "&attention=cinema&cue=shared");
    await expect(pin).toHaveAttribute("data-pair", "distances");
    const together = await bounds();
    const [a, b] = together;
    expect(a!.width).toBeCloseTo(b!.width, 1);
    expect(a!.height).toBeGreaterThan(b!.height);
    expect(a!.y + a!.height).toBeCloseTo(b!.y + b!.height, 1);
    expect(a!.x + a!.width).toBeLessThan(b!.x);
    // Equality alone also passes for two stationary one-second slivers.
    expect(a!.width).toBeGreaterThan(45);
    for (const [id, box] of [["out", a!], ["in", b!]] as const) {
      const label = await pin.locator(`.rw-film [data-kp-focus-deck-annotation="${id}"]`).boundingBox();
      expect(label!.x + label!.width / 2).toBeCloseTo(box.x + box.width / 2, 0);
    }
    await snap(width + "-side");
    const scroll = async (offset: number) => page.evaluate(async dy => {
      scrollBy(0, dy);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, offset);
    await scroll(105);
    await expect(pin).toHaveAttribute("data-pair", "difference");
    await expect(pin.locator(".rw-answer")).toContainText("−0.60 m");
    await snap(width + "-diff");
    await scroll(-105);
    expect(await bounds()).toEqual(together);
    if (width === 320) {
      await open(page, "&attention=cinema&cue=puzzle");
      await snap(width + "-puzzle");
      const label = await pin.locator('.rw-film [data-mark="mean"]').boundingBox();
      const tick = await strip("read-3.4").boundingBox();
      expect(label!.x).toBeGreaterThan(tick!.x + tick!.width);
      const current = await pin.locator('.rw-film [data-mark="right-value"]').boundingBox();
      expect(label!.x + label!.width).toBeLessThan(current!.x);
      continue;
    }
    await scroll(-255);
    const moving = await bounds();
    expect(moving[0]!.width).toBeLessThan(a!.width);
    expect(moving[0]!.x).toBeLessThan(a!.x);
    await strip("entering").click();
    await expect(pin).toHaveAttribute("data-inspecting", "incoming");
    await snap(width + "-inspect");
    await page.keyboard.press("Escape");
    await expect(pin).not.toHaveAttribute("data-inspecting");
    await expect(pin.locator("button[data-choose]")).toBeFocused();
    expect(await bounds()).toEqual(moving);
    const hide = await page.addStyleTag({ content: `
      .rw-pin { filter: grayscale(1); }
      .rw-prompts, .rw-answer, .rw-tools, .rw-film span, .rw-plot text { visibility: hidden; }
    ` });
    await snap(width + "-silent-moving");
    await scroll(145);
    await snap(width + "-silent-pair");
    await hide.evaluate(el => el.parentNode?.removeChild(el));
    await scroll(110);
    expect(await bounds()).toEqual(together);
    for (const [id, p] of [["opening", .5], ["puzzle", 1], ["rectangle", 1], ["minute", 1],
      ["in", 1], ["out", 1], ["collect", 0], ["subtract", .4], ["cancel", .55], ["cancel", 1], ["ten", .5]] as const) {
      await seek(page, id, p);
      if (id === "puzzle") {
        const start = await strip("mean").getAttribute("cx");
        await scroll(240);
        expect(Number(await strip("mean").getAttribute("cx"))).toBeGreaterThan(Number(start));
        await snap(width + "-crossing");
        await scroll(140);
      }
      await snap(width + "-" + id + "-" + Math.round(100 * p));
    }
    await seek(page, "cancel", .45);
    await pin.locator("button[data-choose]").press("Enter");
    await pin.getByRole("button", { name: "Shared area" }).press("Enter");
    await expect(pin).toHaveAttribute("data-inspecting", "common");
    await page.keyboard.press("Escape");
    await expect(pin).not.toHaveAttribute("data-inspecting");
    await owner(page, "cancel", "material-scene");
    await seek(page, "out", 1);
    const home = await bounds();
    expect(moving[0]!.width).toBeGreaterThan(home[0]!.width);
    await seek(page, "collect", 0);
    expect(await bounds()).toEqual(home);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, "&attention=cinema&cue=shared");
    expect(await bounds()).toEqual(together);
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
});

test("guided cancellation preserves the original clock and gives the motion room", async ({ page }, info) => {
  const positions = () => page.locator("[data-watch-cue]").evaluateAll(els =>
    els.map(el => [el.getAttribute("data-start"), el.getAttribute("data-end")]));
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 850 });
    await open(page, "&cue=cancel&p=0.5");
    const original = await positions();
    const pin = page.locator('[data-passage="watch"] .rw-pin');
    const snap = async (name: string) => pin.screenshot({ path: info.outputPath(`watch-${width}-${name}.png`) });
    await snap("original");
    await open(page, "&attention=guided&cue=cancel&p=0.5");
    expect(await positions()).toEqual(original);
    const answer = pin.locator(".rw-answer");
    const preview = pin.locator(".rw-next");
    await expect(answer).toBeEmpty();
    await expect(preview).toHaveCSS("opacity", "0");
    await snap("middle");
    const graph = pin.locator(".rw-plot");
    const visual = () => graph.evaluate(plot => {
      const fill = (id: string) => getComputedStyle(plot.querySelector(`[data-mark="${id}"]`)!).fillOpacity;
      return { middle: Number(fill("overlap")), edge: Number(fill("leaving")) };
    });
    const mid = await visual();
    for (const cue of ["out", "shared", "collect", "subtract", "cancel", "ten"]) {
      await seek(page, cue, .5);
      const active = cue !== "out" && cue !== "ten";
      await expect(pin.locator(".rw-guide:visible")).toHaveCount(Number(active));
      await expect(pin.locator(".rw-cue:visible")).toHaveCount(1);
      if (!active) continue;
      if (cue !== "shared") await expect(answer).toBeEmpty();
      if (cue === "subtract") expect((await visual()).middle).toBeLessThan(mid.middle);
      if (cue === "cancel") expect(await visual()).toEqual(mid);
      await snap(cue);
      await seek(page, cue, 1);
      if (cue === "cancel") {
        expect((await visual()).edge).toBeGreaterThan(mid.edge);
        await expect(answer).toContainText("0.60 m");
        await expect(pin.locator('.rw-audible[role="status"]')).toContainText("subtracted");
        await snap("settled");
      }
    }
    await seek(page, "cancel", .5);
    expect(await visual()).toEqual(mid);
    await expect(answer).toBeEmpty();
    await expect(pin.locator('.rw-audible[role="status"]')).toBeEmpty();
    expect(await positions()).toEqual(original);
  }
});

test("guided cancellation keeps the definition with C or in the reserved caption", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&attention=guided&cue=shared");
  const pin = page.locator('[data-passage="watch"] .rw-pin');
  const label = pin.locator('[data-kp-focus-deck-annotation="common"]');
  const definition = pin.locator(".rw-guide p");
  await expect(label).toBeVisible();
  await expect(definition).toHaveAttribute("data-at-graph", "");
  await expect(definition).toContainText("59 seconds");
  const fits = await pin.evaluate(root => {
    const bounds = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
    const overlap = bounds('[data-mark="overlap"]');
    const c = bounds('[data-live] [data-origin="common"]');
    const line = bounds('[data-kp-focus-deck-annotation="common"]');
    return line.top >= c.bottom && line.bottom < overlap.bottom &&
      line.left > overlap.left && line.right < overlap.right;
  });
  expect(fits).toBe(true);
  await seek(page, "collect", 0);
  await expect(label).toBeVisible();
  await seek(page, "collect", .25);
  await expect(label).not.toBeVisible();
  await seek(page, "shared", 1);
  await page.setViewportSize({ width: 320, height: 620 });
  await expect(label).not.toBeVisible();
  await expect(definition).not.toHaveAttribute("data-at-graph", "");
  await expect(definition).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath("watch-short.png") });
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seek(page, "shared", 1);
  await expect(definition).not.toHaveAttribute("data-at-graph", "");
  await expect(definition).toBeInViewport({ ratio: 1 });
  await expect(label).not.toBeVisible();
  await page.screenshot({ path: info.outputPath("watch-large.png") });
});

test("theater light follows the words, the actual ink and both surviving edges", async ({ page }, info) => {
  await open(page, "&attention=theater&cue=out&p=1");
  const pin = page.locator('[data-passage="watch"] .rw-pin');
  const scrim = pin.locator("canvas.rw-scrim");
  await expect(page.locator(".rw-scrim")).toHaveCount(1);
  await expect(scrim).toHaveCSS("pointer-events", "none");
  // Sample the real mask at the painted owner's center. The check is
  // relative to the surrounding paper, independent of the chosen palette.
  const covered = (selector: string) => pin.evaluate((root, s) => {
    const canvas = root.querySelector<HTMLCanvasElement>(".rw-scrim")!;
    const context = canvas.getContext("2d")!;
    const rect = canvas.getBoundingClientRect();
    const target = root.querySelector(s)!.getBoundingClientRect();
    const x = (target.left + target.width / 2 - rect.left) * canvas.width / rect.width;
    const y = (target.top + target.height / 2 - rect.top) * canvas.height / rect.height;
    if (!(x >= 0 && x < canvas.width && y >= 0 && y < canvas.height)) throw new Error("Target outside mask");
    return context.getImageData(x, y, 1, 1).data[3]! / context.getImageData(2, 2, 1, 1).data[3]!;
  }, selector);
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    const snap = (name: string) => pin.screenshot({ path: info.outputPath(`theater-${width}-${name}.png`) });
    await seek(page, "shared", 0);
    await snap("shared");
    await expect(pin.locator(".rw-guide h3 span")).toHaveCSS("background-image", "none");
    expect(await covered(".rw-guide h3")).toBeLessThan(await covered('[data-mark="overlap"]'));
    for (const id of ["collect", "subtract", "cancel"]) {
      await seek(page, id, 0);
      await page.evaluate(async () => {
        scrollBy(0, -63);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await snap(id + "-read");
      expect(await covered(".rw-guide h3")).toBeLessThan(await covered(".rw-meter"));
      await seek(page, id, 0);
      await snap(id);
      if (id === "subtract")
        expect(await covered('[data-live] [data-endpoint=source] [data-kp-semantic-entity-id=out]'))
          .toBeLessThan(await covered('[data-live] [data-endpoint=source] [data-kp-semantic-entity-id=in]'));
      if (id === "cancel") {
        await seek(page, id, .28);
        const track = (name: string) => covered(`[data-live] [data-kp-equation-material-semantic-entity-id="${name}"]`);
        const context = await track("distance");
        for (const term of ["old-common", "new-common"]) expect(await track(term)).toBeLessThan(context);
        await snap("pair");
      }
      await seek(page, id, .5);
      await snap(id + "-move");
      await seek(page, id, 1);
      await snap(id + "-rest");
    }
    const middle = await covered('[data-mark="overlap"]');
    // The later ten-second comparison keeps its own mini graph mounted.
    for (const edge of ["leaving", "entering"])
      expect(await covered(`.rw-plot [data-mark="${edge}"]`)).toBeLessThan(middle);
    await seek(page, "cancel", .5);
    expect(await covered('[data-mark="overlap"]')).toBeLessThan(middle);
    if (width === 390) {
      const mono = await page.addStyleTag({ content: ".rw-group { filter: grayscale(1); }" });
      await seek(page, "cancel", .28);
      await snap("mono");
      await mono.evaluate(el => { el.parentNode?.removeChild(el); });
    }
    // The paper is restored before the next prompt displaces this one.
    await seek(page, "cancel", 1);
    await page.locator('[data-watch-cue="cancel"]').evaluate(async el => {
      scrollBy(0, el.getBoundingClientRect().height * .95);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await expect(pin).toHaveAttribute("data-cue", "cancel");
    await expect(scrim).toBeHidden();
    await seek(page, "ten", .5);
    await expect(scrim).toBeHidden();
  }
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seek(page, "subtract", 0);
  await expect(scrim).toBeVisible();
  await pin.screenshot({ path: info.outputPath("theater-large.png") });
  await page.emulateMedia({ forcedColors: "active" });
  await seek(page, "cancel", .5);
  await expect(scrim).toBeHidden();
  await expect(pin.locator(".rw-guide h3")).toBeVisible();
});

test("compact return hands the last thought to the area and the two surviving strips", async ({ page }, info) => {
  for (const width of [390, 1280, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 620 : 844 });
    await open(page, "&attention=return&cue=out&p=1");
    const pin = page.locator('[data-passage="watch"] .rw-pin');
    const snap = async (name: string) => pin.screenshot({ path: info.outputPath(`return-${width}-${name}.png`) });
    await snap("out");
    for (const id of ["shared", "collect", "subtract", "cancel"]) {
      await seek(page, id, 0);
      const history = pin.locator(".rw-previous");
      await expect(history).toBeVisible();
      await snap(id);
      if (id === "shared") {
        await expect(pin.locator(".rw-answer")).toContainText("59 seconds");
        await expect(pin.locator(".rw-guide p")).toBeEmpty();
        continue;
      }
      await page.evaluate(async () => {
        scrollBy(0, -64);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await expect(pin).toHaveAttribute("data-progress", "0");
      await expect(pin.locator(".rw-guide h3 span")).toBeVisible();
      await snap(id + "-lead");
      if (id === "subtract") {
        await seek(page, id, .15);
        await snap("old-group");
      }
      await seek(page, id, .5);
      await snap(id + "-moving");
      await seek(page, id, 1);
      await snap(id + "-end");
    }
    await expect(pin.locator(".rw-answer")).toContainText("0.60 m");
    await expect(pin.locator(".rw-guide h3")).toHaveText("Only the edges change.");
    await seek(page, "ten", .5);
    await expect(pin.locator(".rw-guide")).toBeHidden();
    await seek(page, "cancel", .5);
    await expect(pin.locator(".rw-previous")).toHaveText("Subtract the whole old minute.");
    await expect(pin.locator(".rw-answer")).toBeEmpty();
  }
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seek(page, "shared", 1);
  await page.screenshot({ path: info.outputPath("return-large.png") });
  await seek(page, "cancel", 1);
  await page.screenshot({ path: info.outputPath("return-large-end.png") });
});

test("compact return keeps text clear and the same geometry on the tenth traversal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "&attention=return&cue=shared");
  const pin = page.locator('[data-passage="watch"] .rw-pin');
  const traverse = (count: number) => pin.evaluate(async (root, passes) => {
    const stops = ["shared", "collect", "subtract", "cancel"].flatMap(id => {
      const cue = root.querySelector<HTMLElement>(`[data-watch-cue="${id}"]`)!;
      const a = Number(cue.dataset["start"]), b = Number(cue.dataset["end"]);
      const positions = a === b ? [a, a + 38] : [a - 99, a - 66, a, (a+b)/2, a + .81*(b-a), b];
      return positions.map(y => ({ id, y }));
    });
    const issues = new Set<string>();
    const times = [];
    let anchor: number | undefined;
    const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    for (let i = 0; i < passes; i++) {
      const start = performance.now();
      for (const { id, y } of stops) {
        scrollTo(0, y);
        await frame();
        await frame();
        const bounds = (s: string) => root.querySelector(s)!.getBoundingClientRect();
        const lead = bounds(".rw-guide h3"), prev = bounds(".rw-previous");
        const graph = bounds(".rw-plot"), answer = bounds(".rw-answer");
        const error = (kind: string) => issues.add(`${kind} at ${id} (${y})`);
        anchor ??= graph.top;
        if (Math.abs(graph.top - anchor) > 1) error("graph moved");
        if (prev.bottom > lead.top || lead.bottom > bounds(".rw-meter .rw-metric").top) error("prose overlap");
        if (lead.left < 0 || lead.right > innerWidth || prev.top < 0 || answer.bottom > innerHeight) error("clipping");
        if (id === "shared" && answer.top < graph.bottom) error("definition over graph");
        if (id !== root.dataset["cue"] || root.querySelectorAll(".rw-scene[data-live]").length !== 1) error("lost cue");
      }
      times.push(Math.round(performance.now() - start));
    }
    return { issues: [...issues], times };
  }, count);
  const result = await traverse(10);
  console.log("Ten watch passes, two frame waits per position (ms)", result.times);
  expect(result.issues).toEqual([]);
  await page.setViewportSize({ width: 320, height: 620 });
  await seek(page, "shared", 1);
  expect((await traverse(1)).issues).toEqual([]);
  await page.addStyleTag({ content: "html { font-size: 125% }" });
  await page.setViewportSize({ width: 390, height: 844 });
  await seek(page, "shared", 1);
  expect((await traverse(1)).issues).toEqual([]);
});

for (const reading of ["guided", "return", "theater"]) test(`${reading} cancellation yields to inspection and returns to the exact moving pair`, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }));
  await open(page, `&attention=${reading}&cue=cancel&p=0.531`);
  const pin = page.locator('[data-passage="watch"] .rw-pin');
  const before = await owner(page, "cancel", "material-scene");
  const overlap = pin.locator('[data-mark="overlap"]');
  const ink = () => overlap.evaluate(el => getComputedStyle(el).fillOpacity);
  const original = await ink();
  const shared = pin.getByRole("button", { name: "Shared area" });
  await shared.press("Enter");
  await expect(overlap).toHaveAttribute("data-selected", "common");
  await expect(pin.locator(".rw-guide")).toBeHidden();
  if (reading === "theater") await expect(pin.locator(".rw-scrim")).toBeHidden();
  expect(Number(await ink())).toBeGreaterThan(Number(original));
  await pin.getByRole("button", { name: "Copy link" }).click();
  const evidence = await pin.getByRole("textbox").inputValue();
  expect(page.url()).toBe(evidence + "#watch-" + reading);
  expect(evidence).not.toMatch(/attention|guided/);
  await page.reload();
  await expect(pin).toHaveAttribute("data-inspecting", "common");
  await page.keyboard.press("Escape");
  await expect(shared).toBeFocused();
  await expect(pin.locator(".rw-guide")).toBeVisible();
  if (reading === "theater") await expect(pin.locator(".rw-scrim")).toBeVisible();
  await expect(pin).toHaveAttribute("data-progress", "0.531");
  await expect(page).toHaveURL(new RegExp("attention=" + reading));
  expect(await ink()).toBe(original);
  expect(await owner(page, "cancel", "material-scene")).toEqual(before);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seek(page, "cancel", .2);
  if (reading !== "guided") await expect(pin.locator(".rw-guide h3")).toHaveCSS("transform", "none");
  await owner(page, "cancel", "source-native");
  await expect(pin.locator(".rw-answer")).toBeEmpty();
  await seek(page, "cancel", .8);
  await owner(page, "cancel", "target-native");
  await expect(pin.locator(".rw-answer")).toContainText("0.60 m");
  await page.goto(evidence);
  await expect(pin).toHaveAttribute("data-inspecting", "common");
  await pin.getByRole("button", { name: "Resume" }).click();
  await expect(pin).not.toHaveAttribute("role", "dialog");
  await expect(pin).not.toHaveAttribute("data-guided");
});

test("guided cancellation and original traverse the same stops on first pass and replay", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const layouts = async () => (await cdp.send("Performance.getMetrics")).metrics.find(m => m.name === "LayoutCount")!.value;
  for (const [version, suffix] of [["original", ""], ["guided", "&attention=guided"]] as const) {
    await open(page, suffix + "&cue=out&p=1");
    for (const pass of ["first", "replay"]) {
      const before = await layouts();
      const sample = await page.evaluate(async () => {
        const pin = document.querySelector<HTMLElement>('[data-passage="watch"] .rw-pin')!;
        const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        const missed: string[] = [], times: number[] = [];
        for (const id of ["shared", "collect", "subtract", "cancel"]) {
          const cue = pin.querySelector<HTMLElement>(`[data-watch-cue="${id}"]`)!;
          const a = Number(cue.dataset["start"]), b = Number(cue.dataset["end"]);
          for (const p of a === b ? [1] : [0, .25, .5, .75, 1]) {
            const start = performance.now();
            scrollTo(0, a + (b - a) * p);
            await frame();
            await frame();
            times.push(Math.round(performance.now() - start));
            if (pin.dataset["cue"] !== id || Math.abs(Number(pin.dataset["progress"]) - p) > .01 ||
                pin.querySelectorAll(".rw-scene[data-live]").length !== 1) missed.push(`${id} ${p}`);
          }
        }
        return { missed, times };
      });
      // Diagnostics only. Machine load affects wall time even without changes to the reader.
      console.log("Watch two-frame stops", version, pass, JSON.stringify({ layouts: await layouts() - before, ms: sample.times }));
      expect(sample.missed).toEqual([]);
    }
  }
});

test("the common distance cancels on a reversible document clock", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await open(page);
  const snap = async (id: string) => page.screenshot({ path: info.outputPath(id + ".png") });
  await snap("first");
  for (const name of ["opening", "rectangle", "minute", "in", "out", "shared",
    "collect", "subtract", "cancel", "ten", "five", "return", "endpoints", "minus", "turn", "rise"]) {
    await seek(page, name, 1);
    await snap(name);
  }
  for (const [key, p] of [["prime", .4], ["first-speed", .66], ["two-speeds", .8]] as const) {
    await seek(page, "minus", p);
    await snap(key);
    const pin = page.locator('.rw-pin[data-cue="minus"]');
    const label = (side: string) => pin.locator(`[data-mark="${side}-edge-value"]:visible`);
    await expect(label("right")).toHaveCount(key === "prime" ? 0 : 1);
    await expect(label("left")).toHaveCount(key === "two-speeds" ? 1 : 0);
    if (key === "first-speed") await expect(pin.locator(".rw-answer")).toContainText("3.44");
    if (key === "two-speeds") await expect(pin.locator(".rw-answer")).toContainText("4.11");
  }
  for (const name of ["minus", "endpoints", "cancel", "subtract", "collect", "cancel"]) {
    await seek(page, name, 0.5);
    await snap(name + "-mid");
    const live = page.locator(`.rw-pin[data-cue="${name}"] .rw-scene[data-live]`);
    await expect(live).toHaveAttribute("data-live", "material-scene");
    if (name === "endpoints") await expect(live.locator('[data-kp-equation-material-semantic-entity-id="is"]'))
      .toHaveCSS("opacity", "0");
  }
});

async function owner(page: Page, name: string, state: "source-native" | "target-native" | "material-scene") {
  const live = page.locator(`.rw-pin[data-cue="${name}"] .rw-group:not([inert]) .rw-scene[data-live]`);
  await expect(live).toHaveAttribute("data-live", state);
  const paint = await live.evaluate(el => ({
    roots: [...el.querySelectorAll(".rw-pose")].map(node => Number(getComputedStyle(node).opacity)),
    owners: [...el.querySelectorAll<HTMLElement>("[data-kp-equation-material-owner-id]")]
      .filter(node => Number(getComputedStyle(node).opacity) > 0).map(node => ({
        id: node.dataset["kpEquationMaterialSemanticEntityId"], x: node.offsetLeft, y: node.offsetTop, inert: node.inert
      }))
  }));
  expect(paint.roots).toEqual([Number(state === "source-native"), Number(state === "target-native")]);
  expect(paint.owners.length > 0).toBe(state === "material-scene");
  expect(paint.owners.every(item => item.inert)).toBe(true);
  return paint.owners;
}

test("the two signed copies of C meet over their source and the outer minus survives", async ({ page }) => {
  await open(page, "&cue=cancel&p=0.5");
  const copies = await owner(page, "cancel", "material-scene");
  const a = copies.find(item => item.id === "new-common")!;
  const b = copies.find(item => item.id === "old-common")!;
  const m = copies.find(item => item.id === "take-common")!;
  const minus = copies.find(item => item.id === "subtract")!;
  expect(a.x).toBeLessThan(m.x);
  expect(m.x).toBeLessThan(b.x);
  expect(a.y).toBeLessThan(minus.y - 30);
  for (const name of ["cancel", "collect", "subtract", "endpoints", "minus"]) {
    await seek(page, name, 0);
    await owner(page, name, "source-native");
    await seek(page, name, .5);
    const moving = await owner(page, name, "material-scene");
    await seek(page, name, 1);
    await owner(page, name, "target-native");
    await seek(page, name, .5);
    expect(await owner(page, name, "material-scene")).toEqual(moving);
    await seek(page, name, .25);
  }
  for (const p of [.25, .55, .25]) {
    await seek(page, "subtract", p);
    const ink = (await owner(page, "subtract", "material-scene")).map(t => t.id);
    expect(ink.includes("join-old")).toBe(p < .4);
    expect(ink.includes("open-old")).toBe(p < .4);
    expect(ink.includes("close-old")).toBe(p < .4);
    expect(ink.includes("take-common")).toBe(p >= .4);
    expect(ink).toContain("subtract");
  }
  await seek(page, "cancel", .5);
  expect(await owner(page, "cancel", "material-scene")).toEqual(copies);
  await seek(page, "turn", .4);
  await expect(page.locator('.rw-pin[data-cue="turn"]')).toHaveAttribute("data-time", "72");
});

test("one edge connects equal area, a quotient, and a tangent", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await open(page, "&cue=total");
  for (const cue of ["total", "increment", "zoom", "level", "divide", "quotient", "secant", "narrow", "limit", "derivative"]) {
    for (const p of [.5, 1]) {
      await seek(page, cue, p);
      if (p === .5 && ["derivative", "increment", "quotient"].includes(cue)) {
        const parts = (await owner(page, cue, "material-scene")).map(item => item.id);
        expect(parts).not.toContain("is");
        if (cue === "quotient") expect(parts).toEqual(expect.arrayContaining(["gain","h","bar"]));
        else expect(parts).toEqual(expect.arrayContaining(["f","open","close"]));
      }
      await page.screenshot({ path: info.outputPath(cue + (p === .5 ? "-mid" : "") + ".png") });
    }
  }
});

test("text gives the calculation without starting a player and essential motion retains the stops", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", request => requests.push(request.url()));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url + "&mode=text");
  await expect(page.locator("[data-running-watch]")).toHaveAttribute("data-running-watch", "text");
  await expect(page.locator(".rw-stage, .katex-error")).toHaveCount(0);
  await expect(page.getByText(/minimum of 3.08/)).toBeVisible();
  expect(await page.locator(".rw-article math").count()).toBeGreaterThan(9);
  expect(requests.some(resource => /native-katex-scene-compositor|running-watch\/reader\.ts/.test(resource))).toBe(false);
  await page.locator(".rw-notes").evaluate(el => el.setAttribute("open", ""));
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("link", { name: "Read with motion" }).click();
  await expect(page.locator("[data-running-watch]")).toHaveAttribute("data-running-watch", /ready|repair-required/);
  await healthy(page);
  await seek(page, "opening", .5);
  await expect(page.locator(".rw-pin").first()).toHaveAttribute("data-time", "65");
  for (const cue of ["collect", "cancel", "divide", "quotient", "limit", "endpoints", "minus"]) {
    await seek(page, cue, .35);
    await owner(page, cue, "source-native");
    await seek(page, cue, .7);
    await owner(page, cue, "target-native");
  }
});

test("the realized leveled roof keeps its area and gives the secant its actual slope", async ({ page }) => {
  await open(page, "&cue=level");
  const view = page.locator('[data-passage="one"]');
  const mean = 97 / 27;
  for (const progress of [0, .5, 1, .25]) {
    await seek(page, "level", progress);
    const roof = await view.evaluate(el => {
      const line = (key: string) => el.querySelector<SVGPathElement>(`[data-mark="${key}"]`)!;
      const lo = line("speed-g0").getPointAtLength(0).y;
      const hi = line("speed-g2").getPointAtLength(0).y;
      const profile = line("detail-profile");
      const samples = Array.from({ length: 65 }, (_, i) => {
        const { x, y } = profile.getPointAtLength(i / 64 * profile.getTotalLength());
        return { x, v: 3.4 + (lo - y) * .4 / (lo - hi) };
      });
      const width = samples.at(-1)!.x - samples[0]!.x;
      const area = samples.slice(1).reduce((a, right, i) => a + (right.v + samples[i]!.v) *
        (right.x - samples[i]!.x) * 2.5 / width, 0);
      return { area, v0: samples[0]!.v, v1: samples.at(-1)!.v };
    });
    expect(roof.area).toBeCloseTo(5 * mean, 2);
    expect(roof.v0).toBeCloseTo((1 - progress) * 31 / 9 + progress * mean, 3);
    expect(roof.v1).toBeCloseTo((1 - progress) * 3.75 + progress * mean, 3);
  }
  await seek(page, "divide", .5);
  const material = await owner(page, "divide", "material-scene");
  expect(material.find(item => item.id === "gain")!.y).toBeLessThan(material.find(item => item.id === "h")!.y);
  expect(material.some(item => item.id === "is" || item.id === "height-is")).toBe(false);
  await seek(page, "divide", 1);
  await owner(page, "divide", "target-native");
  for (const [cue, progress, h] of [["secant", 1, 5], ["narrow", 1, 1], ["limit", .5, .5], ["limit", 1, 0]] as const) {
    await seek(page, cue, progress);
    const observed = await view.evaluate(el => {
      const line = (key: string) => el.querySelector<SVGPathElement>(`[data-mark="${key}"]`)!;
      const slope = line("slope");
      const a = slope.getPointAtLength(0), b = slope.getPointAtLength(slope.getTotalLength());
      const unit = (line("total-g0").getPointAtLength(0).y - line("total-g2").getPointAtLength(0).y) / 20;
      const has = (key: string) => getComputedStyle(line(key)).display !== "none";
      return { slope: (a.y - b.y) / unit / 7, finite: has("detail-strip") && has("rise-run") && has("bounds"),
        labels: [...el.querySelectorAll(".rw-agreement span")].map(n => n.textContent!) };
    });
    // Average of 11/4+(25+s)^2/900 on 0..h, with the limit explicit.
    expect(observed.slope).toBeCloseTo(31 / 9 + (25 * h + h * h / 3) / 900, 3);
    expect(observed.finite).toBe(h !== 0);
    expect(observed.labels[0]!.match(/[\d.]+/)![0]).toBe(observed.labels[1]!.match(/[\d.]+/)![0]);
    if (h === 0) expect(observed.labels[1]).toMatch(/Tangent/);
  }
});

test("a teacher can ask about the second watch before sharing any hints", async ({ page }, info) => {
  await page.setViewportSize({width: 390, height: 844});
  await open(page, "&cue=teacher");
  const pin = page.locator('[data-passage="two"] .rw-pin');
  await expect(pin).toHaveAttribute("data-cue", "teacher");
  await expect(pin.locator(".rw-prompts h3:visible")).toContainText("thirty");
  const right = pin.locator('[data-mark="right-edge-dot"]');
  const fixed = await right.getAttribute("cx");
  const start = await pin.locator('[data-mark="left-edge-dot"]').getAttribute("cx");
  await page.screenshot({path: info.outputPath("question.png")});
  for (const p of [0, .5, .9]) {
    await seek(page, "setting", p);
    await expect(pin.locator(".rw-meter")).not.toContainText(/↑|↓|rises|falls/);
    await expect(pin.locator(".rw-scene[data-live]")).toHaveCount(0);
    expect(await right.getAttribute("cx")).toBe(fixed);
  }
  await seek(page, "setting", 1);
  await page.screenshot({path: info.outputPath("answer.png")});
  await expect(pin.locator(".rw-answer")).toContainText("3.44 m/s in, 2.78 m/s out. The average rises.");
  await expect(pin.locator(".rw-meter")).toContainText("2.94");
  expect(Number(await pin.locator('[data-mark="left-edge-dot"]').getAttribute("cx"))).toBeGreaterThan(Number(start));
  expect(await right.getAttribute("cx")).toBe(fixed);
  await seek(page, "teacher", 0);
  await expect(pin.locator(".rw-meter")).not.toContainText("2.94");
});

test("point at two different minuses, compare 70 with 72 and return in one step", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await open(page, "&cue=turn&p=0.4");
  const pin = page.locator('[data-passage="two"] .rw-pin');
  const sign = (role: string) => pin.locator(`[data-live=target-native] [data-endpoint=target] [data-kp-semantic-entity-id="${role}"]`);
  const original = await page.evaluate(() => scrollY);
  const expectReturn = async () => {
    await expect(pin).not.toHaveAttribute("role", "dialog");
    await expect(pin).toHaveAttribute("data-time", "72");
    await expect(pin).toHaveAttribute("data-progress", "0.4");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(original);
  };
  await expect(pin.locator(".rw-choices")).toBeHidden();
  await page.screenshot({ path: info.outputPath("inspect-start.png") });
  await sign("offset").click();
  await expect(pin).toHaveAttribute("data-inspecting", "earlier");
  await expect(pin.locator(".rw-inquiry")).toContainText(/60.*72.*12/);
  await page.keyboard.press("Escape");
  await expectReturn();
  await expect(pin.getByRole("button", { name: "Which time?" })).toBeFocused();
  await sign("subtract").click();
  await expect(pin).toHaveAttribute("data-inspecting", "remove");
  await expect(pin.locator(".rw-inquiry")).toContainText(/3.56.*3.96/);
  await expect(pin.locator('[data-mark="left-edge"]')).toHaveAttribute("data-selected", "remove");
  await page.screenshot({ path: info.outputPath("outer.png") });
  await pin.getByRole("button", { name: "Where did this come from?" }).click();
  await expect(pin.locator(".rw-answer")).toContainText("−0.33 m");
  await pin.getByRole("button", { name: "Earlier example" }).click();
  await expect(pin).toHaveAttribute("data-observed-time", "70");
  await expect(pin.locator(".rw-answer")).toContainText("−0.60 m");
  await page.screenshot({ path: info.outputPath("then.png") });
  await pin.getByRole("button", { name: "Use this instant" }).click();
  await expect(pin).toHaveAttribute("data-observed-time", "72");
  await pin.getByRole("slider").press("Home");
  await expect(pin.locator(".rw-inquiry")).toContainText(/3.56.*3.96/);
  await expect(pin.locator(".rw-answer")).toContainText("−0.40 m/s");
  await page.goBack();
  await expectReturn();
  await page.goForward();
  await expect(pin.locator(".rw-inquiry")).toContainText("At the limit");
  await pin.getByRole("button", { name: "Resume" }).click();
  await expectReturn();
  // Retrace the reasoning in the same session. Font-specific enclosure
  // measurements can differ in the derivative and the cancellation.
  for (const cue of ["minus", "derivative", "limit", "quotient", "divide", "subtract", "cancel"]) {
    await seek(page, cue, .5);
    await owner(page, cue, "material-scene");
  }
  await seek(page, "turn", .4);
  await expectReturn();
});

test("touch evidence survives resize, reload and a fresh session without private text", async ({ browser }, info) => {
  const mobile = { viewport: {width: 390, height: 844}, hasTouch: true };
  const session = await browser.newContext(mobile);
  let copied = "";
  try {
    const page = await session.newPage();
    await page.addInitScript(() => {
      // Force the copy-by-selection path. Keep the host clipboard intact.
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    });
    await open(page, "&cue=turn&p=0.4&note=my-private-guess");
    const pin = page.locator('[data-passage="two"] .rw-pin');
    const dialog = page.getByRole("dialog");
    await pin.locator('[data-live=target-native] [data-endpoint=target] [data-kp-semantic-entity-id="subtract"]').tap();
    await expect(dialog).toHaveAttribute("data-inspecting", "remove");
    await dialog.getByRole("button", {name:"Where did this come from?"}).tap();
    await dialog.getByRole("button", {name:"Earlier example"}).tap();
    await dialog.getByRole("slider").press("ArrowLeft");
    await expect(dialog.getByRole("slider")).toHaveValue("99");
    await dialog.getByRole("button", {name:"Copy link"}).tap();
    copied = await dialog.getByRole("textbox").inputValue();
    expect(copied).toBe(page.url());
    expect(copied).not.toMatch(/note|private|guess/);
    await page.screenshot({path: info.outputPath("compare-phone.png")});
    await expect(dialog.getByRole("button", {name:"Resume"})).toBeInViewport({ ratio: .99 });
    await expect(dialog.getByRole("textbox")).toBeInViewport({ ratio: .99 });
    await page.reload();
    await expect(dialog).toHaveAttribute("data-observed-time", "70");
    await expect(dialog.getByRole("slider")).toHaveValue("99");
    await page.setViewportSize({ width: 910, height: 750 });
    await expect(dialog.getByRole("slider")).toBeVisible();
    await dialog.getByRole("button", {name:"Use this instant"}).tap();
    await expect(dialog).toHaveAttribute("data-observed-time","72");
    await expect(dialog.getByRole("slider")).toHaveValue("99");
    await page.goBack();
    await expect(pin).not.toHaveAttribute("role", "dialog");
    await expect(pin).toHaveAttribute("data-time", "72");
    await expect(pin.getByRole("button", {name:"Why subtract?"})).toBeFocused();
    await healthy(page);
  } finally { await session.close(); }
  const clean = await browser.newContext(mobile);
  try {
    const page = await clean.newPage();
    await page.goto(copied);
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveAttribute("data-observed-time","70");
    await expect(dialog).toHaveAttribute("data-time","72");
    await expect(dialog.getByRole("slider")).toHaveValue("99");
    await dialog.getByRole("button", { name: "Resume" }).tap();
    await expect(page.locator('[data-passage="two"] .rw-pin')).toHaveAttribute("data-progress", "0.4");
    await expect(page.getByRole("button",{ name:"Why subtract?" })).toBeFocused();
    await page.screenshot({path: info.outputPath("resumed-phone.png")});
    await healthy(page);
  } finally { await clean.close(); }
});

test("a shared edge asks which meaning to follow and a keyboard can leave mid-motion", async ({page}) => {
  await open(page, "&cue=turn&p=0.4");
  const pin = page.locator('[data-passage="two"] .rw-pin');
  const choices = pin.locator(".rw-choices");
  await pin.locator('[data-mark="left-edge-dot"]').click();
  await expect(choices).toBeVisible();
  await expect(choices.getByRole("button", { name: "Why subtract?" })).toBeFocused();
  await expect(choices.getByRole("button", { name: "Left edge" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(choices).toBeHidden();
  await expect(pin.locator("[data-choose]")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(choices).toBeVisible();
  await choices.getByRole("button", { name: "Left edge" }).press("Enter");
  await expect(pin).toHaveAttribute("data-inspecting","lower");
  await expect(pin.locator(".rw-inquiry")).toContainText("Second 12");
  await expect(pin.locator("button[data-compare]")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(pin.locator("[data-copy]")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(pin.locator("[data-choose]")).toBeFocused();
  await expect(pin).toHaveAttribute("data-time","72");
  await seek(page, "cancel", .5);
  const source = page.locator('.rw-pin[data-cue="cancel"]');
  const before = await owner(page, "cancel", "material-scene");
  const shared = source.getByRole("button", {name:"Shared area"});
  await shared.press("Enter");
  await expect(source).toHaveAttribute("data-inspecting","common");
  await expect(source.locator("[data-mark=overlap]")).toHaveAttribute("data-selected","common");
  await expect(source.locator('[data-kp-equation-material-semantic-entity-id$="common"][data-selected]').first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(shared).toBeFocused();
  expect(await owner(page, "cancel", "material-scene")).toEqual(before);
  await healthy(page);
});

test("a subpixel address holds exactly until the next scroll and stale links offer a way back", async ({page}) => {
  const p = "0.41321";
  await open(page, "&cue=turn&p=" + p);
  const pin = page.locator('[data-passage="two"] .rw-pin');
  const plotted = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))));
  await plotted();
  await expect(pin).toHaveAttribute("data-progress", p);
  await pin.getByRole("button",{name:"Why subtract?"}).click();
  const address = new URL(page.url());
  expect(address.searchParams.get("p")).toBe(p);
  await page.keyboard.press("Escape");
  await expect(pin).not.toHaveAttribute("role","dialog");
  await plotted();
  await expect(pin).toHaveAttribute("data-progress",p);
  await page.evaluate(() => scrollBy(0, 9));
  await expect(pin).not.toHaveAttribute("data-progress",p);
  for (const key of ["rev", "from", "part", "mode"]) {
    const stale = new URL(address);
    stale.searchParams.set(key, key === "mode" ? "text" : "missing");
    await page.goto(stale.href);
    await expect(page.getByRole("alert")).toHaveAttribute("data-problem","stale-reference");
    await expect(page.locator(".rw-stage")).toHaveCount(0);
  }
  await page.getByRole("link", {name: "Read the text version"}).click();
  await expect(page.locator("[data-running-watch]")).toHaveAttribute("data-running-watch", "text");
});

test("one phone reading keeps all three brackets in the document and the watch under the caption", async ({page}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.screenshot({path: info.outputPath("opening-phone.png")});
  const report = await page.evaluate(async () => {
    const issues: string[] = [], read: string[] = [], times: number[] = [];
    const raf = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    for (const el of document.querySelectorAll<HTMLElement>("[data-watch-cue]")) {
      const cue = el.getAttribute("data-watch-cue")!;
      const pin = el.closest<HTMLElement>(".rw-pin")!;
      const start = Number(el.getAttribute("data-start")), end = Number(el.getAttribute("data-end"));
      const previous = performance.now();
      scrollTo(0, (start + end) / 2);
      await raf();
      await raf();
      times.push(performance.now() - previous);
      if (pin.getAttribute("data-cue") !== cue || el.hasAttribute("aria-hidden")) issues.push("missing " + cue);
      read.push(cue);
      const rect = (selector: string) => pin.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      const group = rect(".rw-group"), stage = rect(".rw-stage");
      if (group.bottom > innerHeight || group.top < 0) issues.push(cue + " off-screen " + group.bottom);
      if (el.getBoundingClientRect().bottom > stage.top + 1) issues.push("overlap " + cue);
      if (document.body.scrollWidth > innerWidth) issues.push("overflow " + cue);
      for (const item of pin.querySelectorAll<HTMLElement>(".rw-meter,.rw-answer,.rw-tools,.rw-next")) {
        if (item.scrollWidth > item.clientWidth + 1) issues.push("wide " + cue + " " + item.className);
      }
      for (const expr of pin.querySelectorAll<HTMLElement>(".rw-scene[data-live] .rw-pose .katex-html")) {
        const box = expr.getBoundingClientRect();
        if (box.left < group.left || box.right > group.right) issues.push("formula outside " + cue);
      }
    }
    return { issues, read, slow: times.flatMap((ms,i) => ms > 85 ? [[read[i], Math.round(ms)]] : []),
      scrollContainers: [...document.querySelectorAll(".rw-article *")].filter(el => {
        const style = getComputedStyle(el);
        return ["auto","scroll"].includes(style.overflowY) && el.scrollHeight > el.clientHeight;
      }).map(el => el.className) };
  });
  console.log("Phone traversal, two animation frames per stop", JSON.stringify(report));
  await healthy(page);
  expect(report.issues).toEqual([]);
  expect(report.scrollContainers).toEqual([]);
  for (const cue of ["out", "level", "limit", "derivative", "minus"]) {
    await seek(page, cue, cue === "limit" ? .7 : 1);
    await page.screenshot({path: info.outputPath(cue + "-phone.png")});
  }
});

test("phone chrome resizing preserves reading space and the short-screen return controls", async ({page}, info) => {
  await page.setViewportSize({width:390, height:844});
  await open(page, "&cue=turn&p=0.4");
  const pin = page.locator('[data-passage="two"] .rw-pin');
  const hold = async () => Number(await pin.getAttribute("data-from")) - await page.evaluate(() => scrollY);
  await page.evaluate(y => scrollTo(0, y - 66), Number(await pin.getAttribute("data-from")));
  await expect(pin).toHaveAttribute("data-progress","0");
  expect(await hold()).toBe(66);
  const geometry = () => page.evaluate(() => new Promise<void>(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))));
  await page.setViewportSize({width:390, height:690});
  await geometry();
  const after = await hold();
  await seek(page, "turn", .4);
  await pin.getByRole("button",{name:"Why subtract?"}).click();
  await pin.getByRole("button",{name:"Where did this come from?"}).click();
  await page.screenshot({path: info.outputPath("short-screen.png")});
  await expect(pin.getByRole("button",{name:"Resume"})).toBeInViewport({ratio:.99});
  await page.keyboard.press("Escape");
  await expect(pin).toHaveAttribute("data-time", "72");
  await expect(pin.getByRole("button",{name:"Why subtract?"})).toBeFocused();
  expect(after).toBe(66);
});

test("the explanation follows the part of the second actually drawn on the graph", async ({page}) => {
  await open(page, "&cue=in&p=0.5");
  const pin = page.locator('[data-passage="watch"] .rw-pin');
  for (const [cue, name, full] of [["in", "What enters?", "3.47"], ["out", "What leaves?", "4.07"]] as const) {
    await seek(page, cue, .5);
    const before = await page.evaluate(() => scrollY);
    const amount = await pin.locator(`[data-mark="annotation-${cue}"]`).textContent();
    const choice = pin.getByRole("button", { name });
    await choice.press("Enter");
    const panel = pin.locator(".rw-inquiry");
    await expect(panel).toContainText(amount!.split(" ")[0]! + " metres");
    await expect(panel).toContainText(full + " metres");
    if (cue === "out") {
      await pin.getByRole("button", { name: "Where did this come from?" }).click();
      // At the first example both destinations are the same.
      await expect(pin.getByRole("button", { name: "Earlier example" })).toHaveCount(0);
      await expect(pin.getByRole("slider")).toBeFocused();
      await pin.getByRole("slider").press("Home");
      await expect(panel).toContainText("At the limit");
    }
    await pin.getByRole("button", { name: "Resume" }).click();
    await expect(choice).toBeFocused();
    await expect(pin).toHaveAttribute("data-progress","0.5");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  }
  await healthy(page);
});
