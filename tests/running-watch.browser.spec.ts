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

test("the common distance cancels on a reversible document clock", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium");
  await page.setViewportSize({ width: 1280, height: 850 });
  await open(page);
  const snap = async (id: string) => page.screenshot({ path: info.outputPath(id + ".png") });
  await snap("first");
  for (const name of ["opening", "rectangle", "minute", "in", "out", "shared",
    "collect", "subtract", "cancel", "ten", "five", "return", "endpoints", "minus", "turn", "rise"]) {
    await seek(page, name, 1);
    await snap(name);
  }
  for (const name of ["minus", "endpoints", "cancel", "subtract", "collect", "cancel"]) {
    await seek(page, name, 0.5);
    await snap(name + "-mid");
    await expect(page.locator(`.rw-pin[data-cue="${name}"] .rw-scene[data-live]`))
      .toHaveAttribute("data-live", "material-scene");
  }
});

async function owner(page: Page, name: string, state: "source-native" | "target-native" | "material-scene") {
  const live = page.locator(`.rw-pin[data-cue="${name}"] .rw-scene[data-live]`);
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

test("the two signed copies of C meet over their source and the outer minus survives", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium");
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
  await seek(page, "cancel", .5);
  expect(await owner(page, "cancel", "material-scene")).toEqual(copies);
  await seek(page, "turn", .4);
  await expect(page.locator('.rw-pin[data-cue="turn"]')).toHaveAttribute("data-time", "72");
});

test("one edge connects equal area, a quotient, and a tangent", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium");
  await page.setViewportSize({ width: 1280, height: 850 });
  await open(page, "&cue=total");
  for (const cue of ["total", "increment", "zoom", "level", "divide", "quotient", "secant", "narrow", "limit", "derivative"]) {
    for (const p of [.5, 1]) {
      await seek(page, cue, p);
      await page.screenshot({ path: info.outputPath(cue + (p === .5 ? "-mid" : "") + ".png") });
    }
  }
});

test("text gives the calculation without starting a player and essential motion retains the stops", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium");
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

test("the realized leveled roof keeps its area and gives the secant its actual slope", async ({ page }, info) => {
  test.skip(info.project.name !== "chromium");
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
