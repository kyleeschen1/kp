import {test,expect} from "@playwright/test";
import {lesson,scrub} from "./math-layout-course.ts";

test("drag through the driven response, remove damping at a match, then compare at the same time",async({page},info)=>{
  const root=await lesson(page,"drive&level=engineering&at=653&ratio=1.5");
  const param=root.locator("#time input");
  await root.locator("#resonance").click();
  await expect(root.locator("#zeta")).toHaveValue("0");
  await expect(root.locator("#driving")).toHaveText("Undamped resonance");
  await expect(root.locator("#drive-equation")).toContainText("t sin");
  await expect(param).toHaveValue("653");
  await expect(root).not.toContainText(/Infinity|NaN|undefined/);
  await root.locator("#teaching").screenshot({path:info.outputPath("resonance.png")});
  await root.locator("#decomposition svg").click();
  await expect(param).toHaveValue("500");
  await root.locator("#instant").click();
  await expect(root.locator("#driving")).toHaveText("Undamped resonance");
  await root.getByRole("button",{name:"Light",exact:true}).click();
  await expect(root.locator("#response")).toContainText("0.625 m");
  await scrub(page,0,"#strength");
  await expect(root.locator("#driving")).toHaveText("No external drive");
  await root.getByRole("link",{name:"Damping",exact:true}).click();
  await expect(root.locator("#regime")).toHaveText("Underdamped");
  await expect(param).toHaveValue("500");
});
