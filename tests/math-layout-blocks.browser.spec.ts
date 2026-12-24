import {expect,test} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";

test("matrix folds keep the selected entry through regrouping and reject incompatible blocks before paint",async({page},info)=>{
  await visit(page,"blocks");
  const node=page.locator('[data-entry="A.2.3"]');
  const atom=(await node.elementHandle())!;
  const position=await node.getAttribute("transform");
  const seek=(v:number)=>scrub(page,v,".timeline input");
  for(const [p,inside] of [[200,"R₂"],[400,"C₃"],[600,"A₂"],[800,"visible"]] as const){
    await seek(p);
    await expect(page.locator("#owner")).toContainText(inside);
    await expect(page.locator(".inputs [data-entry]")).toHaveCount(15);
    await expect(page.locator("[data-entry].selected")).toHaveCount(1);
    if (p===800)await capture(page,info,"blocks-open");
  }
  const before=await page.locator(".inputs").innerHTML();
  await page.getByText("Try B after row 1").click();
  await expect(page.locator(".line.controls p")).toContainText("undefined");
  expect(await page.locator(".inputs").innerHTML()).toBe(before);
  await seek(451);await seek(1000);
  expect(await atom.evaluate(n=>n.isConnected)).toBe(true);
  await expect(node).toHaveAttribute("transform",position!);
  await page.locator(".partition select").selectOption("A.1.1");
  await page.emulateMedia({reducedMotion:"reduce",colorScheme:"dark"});
  await page.getByRole("button",{name:"Blocks",exact:true}).press("Enter");
  await expect(page.locator("#owner")).toContainText("a₁₁ is inside A₁");
  await capture(page,info,"blocks-mobile",360);
  expect(await page.locator(".timeline .stops button").evaluateAll(nodes=>nodes.every(node=>node.clientHeight<38))).toBe(true);
  await page.getByRole("button",{name:"Return",exact:true}).click();
  await expect(page.locator('[data-entry="A.1.1"]')).toHaveClass(/selected/);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(node).toHaveCount(0);
});
