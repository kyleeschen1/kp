import { expect, test, type Page } from "@playwright/test";

const url = "/experiments/math-layout/";
async function ready(page: Page) {
  await expect(page.locator("#sheet")).toHaveAttribute("aria-busy", "false");
  await expect(page.locator("#status")).toContainText("Both reference engines rendered every case");
}

test("the built sheet deep-links to a measured case without a CDN or dev server", async ({ page }) => {
  const origin = "http://127.0.0.1:4218";
  const failures: string[] = [];
  page.on("request", r => {
    if (!r.url().startsWith("data:") && new URL(r.url()).origin !== origin) failures.push(r.url());
  });
  page.on("response", r => { if (r.status() >= 400) failures.push(r.url()); });
  page.on("pageerror", e => failures.push(e.message));
  await page.goto(origin + url + "?guides=1#matrix");
  await ready(page);
  await expect(page.locator("#matrix")).toBeInViewport();
  await expect(page.locator("#matrix .metrics:visible")).toHaveCount(3);
  await expect(page.locator('#matrix .ink [data-mml-node="mtable"]')).toHaveCount(1);
  await page.getByText("Inline", { exact: true }).click();
  await ready(page);
  await expect(page.locator('#slot .ink [data-mml-node="mfrac"]')).toHaveCount(1);
  expect(failures).toEqual([]);
});

test("compare locally rendered notation and inspect real reference baselines", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("request", request => {
    if (!request.url().startsWith("http://127.0.0.1:4217/") && !request.url().startsWith("data:"))
      errors.push("Unexpected remote request " + request.url());
  });
  page.on("response", r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url);
  await ready(page);
  await expect(page.locator(".case:visible")).toHaveCount(12);
  await expect(page.locator(".ink .katex .katex-mathml math")).toHaveCount(14);
  await expect(page.locator('.ink > svg [data-mml-node="math"]')).toHaveCount(14);
  await expect(page.locator('.ink > svg:has([data-instance])')).toHaveCount(13);
  await expect(page.locator(".gap")).toHaveCount(1);
  await expect(page.locator("#stretch .gap")).toContainText("assembled");
  await expect(page.locator(".overlay:visible")).toHaveCount(0);
  const sumHeight = () => page.locator('#sum .cell[aria-label="MathJax"] .ink > svg')
    .evaluate(node => node.getBoundingClientRect().height);
  const displayHeight = await sumHeight();
  await page.screenshot({ path: info.outputPath("comparison.png"), fullPage: true });
  await page.getByLabel("Guides").check();
  await page.getByLabel("Overlay KP").check();
  await page.getByLabel("TeX", { exact: true }).check();
  await expect(page.locator("#slot code")).toContainText("a(b+c)");
  await expect(page.locator("#slot .overlay")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("guides.png") });
  for (const style of ["display", "inline"]) {
    if (style === "inline") {
      await page.getByText("Inline", { exact: true }).click();
      await ready(page);
      expect(await sumHeight()).toBeLessThan(displayHeight);
      await page.screenshot({ path: info.outputPath("inline.png"), fullPage: true });
    }
    // A leading term alone is also valid SVG. Check both the fraction and
    // the term after it so a split inline reference cannot pass as complete.
    const reference = page.locator('#slot .cell[aria-label="MathJax"] .ink');
    await expect(reference.locator('[data-mml-node="mfrac"]')).toHaveCount(1);
    await expect(reference.locator('[data-mml-node="mi"]')).toHaveCount(6);
    const problems = await page.locator(".case:visible").evaluateAll(rows => rows.flatMap(row => {
      const pins = [...row.querySelectorAll(".pin")].map(pin => pin.getBoundingClientRect().top);
      const errors = Math.max(...pins) - Math.min(...pins) > .2 ? [row.id + " baseline"] : [];
      for (const overlay of row.querySelectorAll(".overlay svg")) {
        const probe = row.querySelector(".ink > svg")!.getBoundingClientRect();
        const ref = overlay.getBoundingClientRect();
        if (Math.abs(probe.top - ref.top) > .2 || Math.abs(probe.width - ref.width) > .2)
          errors.push(row.id + " overlay");
      }
      return errors;
    }));
    expect(problems).toEqual([]);
  }
  await page.reload();
  await ready(page);
  await expect(page.getByLabel("Guides")).toBeChecked();
  await expect(page.locator('[value="text"]')).toBeChecked();
  await page.getByLabel("Overlay KP").uncheck();
  await expect(page.locator(".overlay:visible")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a missing reference cannot silently pass or hide the other columns", async ({ page }) => {
  // Vite first imports a tiny URL module, then loads the classic script.
  await page.route(/\/tex-svg\.js(?:\?.*)?$/, route =>
    new URL(route.request().url()).searchParams.has("url") ? route.continue() : route.abort());
  await page.goto(url);
  await expect(page.locator("#status")).toContainText("14 reference errors");
  await expect(page.locator(".ink .katex")).toHaveCount(14);
  await expect(page.locator(".failure")).toHaveCount(14);
  await expect(page.locator('#slot .cell[aria-label="MathJax"] svg')).toHaveCount(0);
});

test("phantom dimensions survive and the empty slot contracts in each engine", async ({ page }, info) => {
  await page.goto(url + "?guides=1&source=1#hold");
  await ready(page);
  await expect(page.locator("#hold")).toBeInViewport();
  const widths = (id: string) => page.locator("#" + id + " .ink").evaluateAll(
    nodes => nodes.map(element => element.getBoundingClientRect().width));
  for (const style of ["Display", "Inline"]) {
    await page.getByText(style, { exact: true }).click();
    await ready(page);
    const original = await widths("slot"), held = await widths("hold"), released = await widths("release");
    expect(original.length).toBe(3);
    for (const [i, w] of original.entries()) {
      expect(Math.abs(held[i]! - w)).toBeLessThan(.1);
      expect(released[i]!).toBeLessThan(w);
    }
    await page.locator("#hold").scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath("slots-" + style + ".png") });
  }
});

test("scrub the slot without replacing a glyph or moving the denominator early", async ({ page }, info) => {
  await page.goto(url);
  await ready(page);
  await page.locator(".motion summary").click();
  const stage = page.locator(".motion-ink");
  const snapshot = () => stage.locator("[data-instance]").evaluateAll(nodes =>
    nodes.map(node => ({ id: node.getAttribute("data-instance")!, pose: node.getAttribute("transform") })));
  const first = await snapshot();
  const owner = await stage.locator("text").first().elementHandle();
  const stop = (name: string) => page.getByRole("button", { name, exact: true }).click();
  await stop("Hold");
  const held = await snapshot();
  const changed = held.filter((item, i) => item.pose !== first[i]!.pose);
  expect(changed.length).toBeGreaterThan(0);
  expect(changed.every(item => item.id.includes(".top."))).toBe(true);
  await page.screenshot({ path: info.outputPath("hold.png") });
  await stop("Release");
  expect((await snapshot()).find(m => m.id.endsWith(".bar"))).not.toEqual(first.find(m => m.id.endsWith(".bar")));
  await stop("Hold");
  expect(await snapshot()).toEqual(held);
  await stop("Original");
  expect(await snapshot()).toEqual(first);
  // Probe only the synchronous scrub path. Browser-internal layout and
  // the guide measurements at preparation are outside this observation.
  const playback = await stage.evaluate(element => {
    const range = document.querySelector<HTMLInputElement>(".scrub input")!;
    const observer = new MutationObserver(() => {});
    observer.observe(element, { subtree: true, attributes: true, childList: true });
    const original = Element.prototype.getBoundingClientRect;
    let reads = 0;
    Element.prototype.getBoundingClientRect = function () { reads++; return original.call(this); };
    try {
      for (const step of [270, 750, 920, 270, 0]) {
        range.valueAsNumber = step;
        range.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return { reads, changes: [...new Set(observer.takeRecords().map(r => r.attributeName ?? r.type))] };
    } finally {
      Element.prototype.getBoundingClientRect = original;
      observer.disconnect();
    }
  });
  expect(playback).toEqual({ reads: 0, changes: ["transform"] });
  expect(await snapshot()).toEqual(first);
  await stop("Play");
  await expect(page.locator(".scrub input")).not.toHaveValue("0");
  await stop("Pause");
  await stop("Hold");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await snapshot()).toEqual(held);
  expect(await owner!.evaluate(node => node.isConnected)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("phone.png") });
  await page.locator("#size").press("End");
  await expect(page.locator("output")).toHaveText("44 px");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
