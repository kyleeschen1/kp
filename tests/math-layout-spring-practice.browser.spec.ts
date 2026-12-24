import { test,expect } from "@playwright/test";
import { lesson,capture } from "./math-layout-course.ts";

test("predict before a reveal, address a misconception, transfer and start over at another level",async({page},info)=>{
  const root=await lesson(page,"spring-practice&level=observe");
  const check=root.locator(".check-answer"),plot=root.locator(".lesson-reader svg");
  await expect(check).toBeDisabled();
  await expect(plot).toHaveCount(0);
  await expect(root).not.toContainText("points toward");
  await root.getByLabel("Right",{exact:true}).check();await check.click();
  await expect(root.locator(".feedback")).toHaveAttribute("data-result","revisit");
  await expect(root.locator(".feedback")).toContainText("points toward");
  await capture(page,info,"practice");
  await root.locator(".transfer").click();
  await expect(plot).toHaveCount(0);await expect(check).toBeDisabled();
  await expect(root.locator(".practice-settings")).toContainText("−0.2 m");
  await root.getByLabel("Right",{exact:true}).check();await check.click();
  await expect(root.locator(".feedback")).toHaveAttribute("data-result","right");
  await root.locator("#practice-level").selectOption("engineering");
  await expect(root.locator("#practice-goal")).toHaveValue("modes");
  await expect(root.locator(".feedback")).toBeEmpty();
  await root.getByLabel("Opposite motion",{exact:true}).check();await check.click();
  await expect(root.locator(".lesson-reader")).toHaveAttribute("data-step","modes");
  await capture(page,info,"practice-small",375);
  await root.locator(".open-study").click();
  await expect(root.locator("#bridge")).toHaveValue("3");
});
