import { expect, type Page } from "@playwright/test";
export { capture, scrub } from "./math-layout-study.ts";

export async function lesson(page:Page, view:string, width=1220,built=false) {
  await page.setViewportSize({width,height:905});
  await page.goto((built?"http://127.0.0.1:4218":"")+"/experiments/math-layout/course.html"+(view?"?view="+view:""));
  const root=page.locator("#course");
  await expect(root).toHaveAttribute("aria-busy","false");
  await expect(root).not.toHaveAttribute("role","alert");
  return root;
}
