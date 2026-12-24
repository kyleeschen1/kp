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
  await expect(page.locator(".ink .katex .katex-mathml math")).toHaveCount(15);
  await expect(page.locator('.ink > svg [data-mml-node="math"]')).toHaveCount(15);
  await expect(page.locator('.ink > svg:has([data-instance])')).toHaveCount(14);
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
  await expect(page.locator("#status")).toContainText("15 reference errors");
  await expect(page.locator(".ink .katex")).toHaveCount(15);
  await expect(page.locator(".failure")).toHaveCount(15);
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
      for (const step of [120, 270, 480, 590, 720, 750, 920, 950, 1000, 900, 270, 0]) {
        range.valueAsNumber = step;
        range.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return { reads, changes: [...new Set(observer.takeRecords().map(r => r.attributeName ?? r.type))] };
    } finally {
      Element.prototype.getBoundingClientRect = original;
      observer.disconnect();
    }
  });
  expect(playback.reads).toBe(0);
  expect(playback.changes.sort()).toEqual(["opacity", "transform"]);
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

async function seek(page: Page, step: number) {
  await page.locator(".scrub input").evaluate((node: HTMLInputElement, value) => {
    node.valueAsNumber = value;
    node.dispatchEvent(new Event("input", { bubbles: true }));
  }, step);
}

// Compare realized ink relative to its baseline. The moving SVG reserves
// extra space above the equation for the lift and the second factor.
async function geometry(page: Page, selector: string) {
  return page.locator(selector).evaluate((svg: SVGSVGElement) => {
    const rect = svg.getBoundingClientRect(), box = svg.viewBox.baseVal;
    const baseline = rect.top - box.y * rect.height / box.height;
    return [...svg.querySelectorAll("[data-instance]")].flatMap(node => {
      if (getComputedStyle(node).opacity === "0") return [];
      const ink = node.getBoundingClientRect();
      return [{ text: node.textContent, left: ink.left - rect.left, top: ink.top - baseline,
        width: ink.width, height: ink.height }];
    }).sort((a, b) => a.left - b.left || a.top - b.top);
  });
}

async function compareEndpoint(page: Page, id: "slot" | "distributed") {
  const actual = await geometry(page, ".motion-ink svg");
  const reference = await geometry(page, "#" + id + ' .cell[aria-label="KP prototype"] .ink > svg');
  expect(actual.length).toBe(reference.length);
  for (const [i, ink] of reference.entries()) {
    expect(actual[i]!.text).toBe(ink.text);
    for (const key of ["left", "top", "width", "height"] as const)
      expect(Math.abs(actual[i]![key] - ink[key])).toBeLessThan(.15);
  }
}

test("follow the two factors in case 01", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(url + "#distribution");
  await ready(page);
  const demo = page.locator("#distribution");
  await expect(demo).toBeInViewport();
  await expect(demo.locator(".scrub input")).toHaveValue("750");
  await expect(demo.locator(".pair math")).toHaveCount(1);
  await expect(page.locator("#distributed code")).toContainText("ab+ac");
  const factors = demo.locator('[data-from="source.factor.a"]');
  await expect(factors).toHaveCount(2);
  await expect(factors.first()).toHaveAttribute("data-to", "target.factor.a.0");
  await expect(factors.last()).toHaveAttribute("data-to", "target.factor.a.1");
  await expect(factors.last()).toHaveCSS("opacity", "0");
  await compareEndpoint(page, "slot");
  await page.screenshot({ path: info.outputPath("restore.png") });
  for (const step of [865, 880, 885, 895, 910, 925, 940, 955, 1000]) {
    await seek(page, step);
    await demo.locator(".motion-ink").screenshot({ path: info.outputPath("branch-" + step + ".png") });
  }
  await expect(factors.last()).toHaveCSS("opacity", "1");
  await compareEndpoint(page, "distributed");
  await page.setViewportSize({ width: 390, height: 844 });
  await demo.evaluate(node => node.scrollIntoView());
  await page.screenshot({ path: info.outputPath("distributed-phone.png") });
  await page.locator("#size").press("End");
  const fits = () => demo.locator(".motion-ink").evaluate(node =>
    node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight);
  expect(await fits()).toBe(true);
  await page.locator("#size").fill("30");
  await page.getByText("Inline", { exact: true }).click();
  await ready(page);
  await expect(demo.locator(".scrub input")).toHaveValue("1000");
  await expect(demo.getByRole("button", { name: "Distribute" })).toHaveAttribute("aria-pressed", "true");
  await compareEndpoint(page, "distributed");
  await seek(page, 910);
  expect(await fits()).toBe(true);
  await demo.evaluate(node => node.scrollIntoView());
  await page.screenshot({ path: info.outputPath("branch-inline-phone.png") });
  await demo.getByRole("button", { name: "Restore" }).press("Enter");
  await compareEndpoint(page, "slot");
});

test("play, change direction, interrupt and seek the same retained marks", async ({ page }) => {
  await page.clock.install({ time: 0 });
  await page.goto(url + "#distribution");
  await ready(page);
  await page.clock.pauseAt(60_000);
  const slider = page.locator(".scrub input");
  const play = page.locator(".play"), reverse = page.locator(".reverse");
  const nodes = page.locator(".motion-ink [data-instance]");
  const owners = await nodes.elementHandles();
  const frame = () => nodes.evaluateAll(marks => marks.map(node => [node.getAttribute("transform"), node.getAttribute("opacity")]));
  const start = await frame();
  await play.click();
  await page.clock.runFor(1088);
  const middle = await frame();
  const step = Number(await slider.inputValue());
  expect(step).toBeGreaterThan(890);
  expect(step).toBeLessThan(930);
  await reverse.click();
  await expect(reverse).toHaveText("Pause");
  await page.clock.runFor(272);
  const back = Number(await slider.inputValue());
  expect(back).toBeLessThan(step);
  await reverse.click();
  const interrupted = await frame();
  await page.clock.runFor(160);
  expect(await frame()).toEqual(interrupted);
  await seek(page, step);
  expect(await frame()).toEqual(middle);
  await seek(page, back);
  expect(await frame()).toEqual(interrupted);
  await play.click();
  await page.clock.runFor(1300);
  await expect(slider).toHaveValue("1000");
  await reverse.click();
  await page.clock.runFor(612);
  const rewinding = await frame();
  const reversingStep = Number(await slider.inputValue());
  await seek(page, reversingStep);
  expect(await frame()).toEqual(rewinding);
  await reverse.click();
  await page.clock.runFor(6800);
  expect(await frame()).toEqual(start);
  await expect(slider).toHaveValue("0");
  expect(await nodes.count()).toBe(owners.length);
  for (const owner of owners) expect(await owner.evaluate(node => node.isConnected)).toBe(true);
});

test("reduced motion and keyboard navigation land directly on settled readings", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url + "#distribution");
  await ready(page);
  const slider = page.locator(".scrub input");
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("1000");
  await compareEndpoint(page, "distributed");
  await expect(page.getByRole("button", { name: "Next" })).toBeDisabled();
  await page.getByRole("button", { name: "Back" }).press("Enter");
  await expect(slider).toHaveValue("750");
  await compareEndpoint(page, "slot");
  await slider.press("Home");
  await expect(page.getByRole("button", { name: "Back" })).toBeDisabled();
  await page.getByRole("button", { name: "Next" }).press("Space");
  await expect(slider).toHaveValue("250");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".play")).toHaveText("Play");
  await seek(page, 910);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(slider).toHaveValue("1000");
  await compareEndpoint(page, "distributed");
});
