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
