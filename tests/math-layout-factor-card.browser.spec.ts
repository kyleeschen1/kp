import {test,expect} from "@playwright/test";
import {capture,visit} from "./math-layout-study.ts";

test("the missing term stays off screen and out of the accessibility tree until requested",async ({page},info)=>{
  await visit(page,"missing-factor",{built:true});
  const host = page.locator("#study");
  const key = page.locator("#key");
  const concealed = async () => {
    expect(await host.ariaSnapshot()).not.toMatch(/\bac\b|times c|outside the parentheses|ab\+c/);
    expect(await host.innerHTML()).not.toMatch(/\bac\b|times c|view=ask-here|ab\+c/);
    await expect(key.getByRole("link")).toHaveCount(0);
  };
  await concealed();
  await capture(page,info,"card-prompt");
  const note = page.locator("#guess");
  await note.fill("What about c?");
  const show = page.getByRole("button",{name:"Reveal answer"});
  await show.press("Enter");
  await expect(key).toContainText("shortcut gives 10 and the original gives 14");
  await capture(page,info,"card-key",375);
  await page.getByRole("button",{name:"Hide answer"}).click();
  await concealed();
  await expect(note).toHaveValue("What about c?");
  await show.click();
  await key.getByRole("link").click();
  await expect(page.locator(".slot-view input")).toHaveValue("1000");
  await page.getByRole("button",{name:"a in ac"}).click();
  await expect(page.locator("#local")).toHaveAttribute("data-occurrence","target.factor.a.1");
});
