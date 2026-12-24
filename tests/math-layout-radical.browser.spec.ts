import {expect,test} from "@playwright/test";
import {capture,scrub,visit} from "./math-layout-study.ts";

test("a growing root keeps its roof joined on either hook path",async ({page},info)=>{
  await visit(page,"root-growth");
  const select=(name:string)=>page.getByRole("button",{name,exact:true});
  const stage=page.locator("#radical");
  const part=(role:string)=>stage.locator('[data-root-part="'+role+'"]');
  const seek=(p:number)=>scrub(page,p,".timeline input");
  const writes=()=>stage.evaluate(el=>{
    const observed=new MutationObserver(()=>{});
    observed.observe(el,{childList:true,subtree:true,attributes:true});
    const slider=document.querySelector<HTMLInputElement>(".timeline input")!;
    for(const pos of [450,620,903,998,845,210,0]){
      slider.value=String(pos);
      slider.dispatchEvent(new Event("input",{bubbles:true}));
    }
    const notes=observed.takeRecords();
    observed.disconnect();
    return [...new Set(notes.map(n=>n.attributeName??n.type))].sort();
  });
  expect(await writes()).toEqual(["aria-label","transform","visibility"]);
  await expect(part("index")).toHaveCount(1);
  await capture(page,info,"root-start");
  await seek(500);
  const pose=()=>stage.locator("svg").evaluate(el=>el.innerHTML);
  const middle=await pose();
  await seek(755);
  await capture(page,info,"root-tall");
  await seek(880);
  await capture(page,info,"root-entry");
  await seek(755);
  await select("Reverse").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(755);
  await seek(500);
  expect(await pose()).toEqual(middle);
  await select("Taller").click();
  const stem=await part("corner").getAttribute("transform");
  await capture(page,info,"root-finish");
  await page.getByLabel("Redraw the hook").check();
  expect(await part("corner").getAttribute("transform")).toBe(stem);
  expect(await writes()).toEqual(["aria-label","d","transform","visibility"]);
  await page.getByLabel("Sum of squares").check();
  await page.getByLabel("Index 3").uncheck();
  await expect(part("index")).toHaveCount(0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await select("Next").press("Enter");
  await expect(page.locator(".timeline input")).toHaveValue("500");
  await select("Next").click();
  await expect(part("z").locator("text")).toBeVisible();
  await page.locator(".reference-pair summary").click();
  await expect(page.locator("[data-engine=MathJax] > svg")).toHaveCount(2);
  await expect(page.locator("[data-engine=KaTeX] .katex")).toHaveCount(2);
  await capture(page,info,"root-alternate",375);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await select("Back").click();
  await expect(page.locator(".timeline input")).toHaveValue("1000");
});
