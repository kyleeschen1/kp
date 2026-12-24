import { test,expect } from "@playwright/test";
import { lesson,scrub } from "./math-layout-course.ts";

test("compare weak, critical and heavy damping at a pinned time and return to free motion",async({page},info)=>{
  const root=await lesson(page,"loss&level=equation&at=250");
  const position=root.locator('[data-trace="x"] output');
  await expect(position).toContainText("−");
  await root.getByRole("button",{name:"Critical",exact:true}).click();
  await expect(root.locator("#detail")).toContainText("double root");
  await expect(root.locator("#regime")).toHaveText("Critically damped");
  const critical=parseFloat((await position.textContent())!);
  expect(critical).toBeGreaterThan(0);
  await root.getByRole("button",{name:"Heavy",exact:true}).click();
  expect(parseFloat((await position.textContent())!)).toBeGreaterThan(critical);
  await expect(root.locator("#time input")).toHaveValue("250");
  await root.locator("#instant").click();
  await expect(root.locator("#regime")).toHaveText("Overdamped");
  await expect(root.locator("#power")).toContainText("−cv²");
  await root.locator("#teaching").screenshot({path:info.outputPath("drag.png")});
  await scrub(page,0,"#zeta");
  await expect(root.locator("#regime")).toHaveText("Undamped");
  await root.locator("#level").selectOption("observe");
  await expect(root.locator("#power")).toBeHidden();
  const free=await position.textContent();
  await root.getByRole("link",{name:"Free motion",exact:true}).click();
  await expect(root).toHaveAttribute("data-lesson","spring");
  await expect(position).toHaveText(free!);
  await expect(root.locator("#level")).toHaveValue("observe");
});
