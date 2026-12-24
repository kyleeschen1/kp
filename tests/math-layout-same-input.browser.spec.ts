import {test,expect} from "@playwright/test";
import {lesson} from "./math-layout-course.ts";
import {prepareComparison} from "../src/experiments/math-layout/face/comparison.ts";

test("compare all independent inputs in display and inline with aligned baselines and a copyable reading",async({page},info)=>{
  const root=await lesson(page,"same-input&set=all&guides=1",1250,true);
  const table=root.locator("#references");
  for(const display of [true,false]){
    if(!display)await root.locator("#inline").check();
    await expect(table).toHaveAttribute("data-state","ready",{timeout:30000});
    const errors=await table.locator('[data-status="incomplete"]').evaluateAll(items=>items.map(it=>it.id));
    expect(errors).toEqual([]);
    await expect(root.locator("#report")).toContainText("80 of 80");
    expect(await table.locator(".viewport").evaluateAll(list=>list.filter(e=>e.scrollWidth>e.clientWidth+1).length)).toBe(0);
    const summary=await table.locator("article").evaluateAll(items=>items.map(item=>{
      const cells=[...item.querySelectorAll<HTMLElement>(".area")];
      const offsets=cells.map(cell=>cell.querySelector(".pin")!.getBoundingClientRect().y-cell.getBoundingClientRect().y);
      return {id:item.id,drift:Math.max(...offsets)-Math.min(...offsets),
        widths:cells.map(e=>parseFloat(e.style.getPropertyValue("--slot-width"))),
        rise:cells.map(e=>parseFloat(e.style.getPropertyValue("--rise"))),
        source:item.querySelector("textarea")!.value,amount:Number(item.dataset["delta"]),
        math:item.querySelectorAll(".spoken>math").length};
    }));
    for(const r of summary){
      const p=prepareComparison(r.id,display);
      expect(r.source).toEqual(p.source);
      expect(r.math).toBe(1);
      expect(r.widths.every(w=>w>0)).toBe(true);
      expect(r.drift,r.id).toBeLessThan(.08);
      expect(Math.abs(r.rise[0]!-p.box.rise)).toBeLessThan(.002);
      expect(Math.abs(r.widths[0]!-p.box.width)).toBeLessThan(.002);
    }
    console.log("Independent slots",display,JSON.stringify(summary.filter(r=>["operators-integral","operators-double","mixed-spread","tall-degrees","lines-matrix"].includes(r.id))));
    await table.locator("#operators-double").screenshot({path:info.outputPath("same-double-"+display+".png")});
    await table.locator("#tall-degrees").screenshot({path:info.outputPath("same-degrees-"+display+".png")});
    await table.locator("#lines-matrix").screenshot({path:info.outputPath("same-lines-"+display+".png")});
  }
  await root.locator("#rank").check();
  const deltas=await table.locator("article").evaluateAll(items=>items.map(i=>Number(i.dataset["delta"])));
  expect(deltas).toEqual([...deltas].sort((a,b)=>b-a));
  await root.locator("#overlay").check();
  await root.locator("#size").selectOption("32");
  const example=table.locator("#operators-integral");
  await expect(example.locator(".comparison-overlay").first()).toBeVisible();
  await example.locator(".copy-source>summary").click();
  await example.getByRole("button",{name:"Copy TeX"}).click();
  await expect(example.locator('[role="status"]')).toContainText(/copied|selected/);
  await example.screenshot({path:info.outputPath("same-overlay.png")});
  await page.setViewportSize({width:370,height:800});
  await root.locator("#set").selectOption("mixed");await root.locator("#set").selectOption("tall");
  await expect(root.locator("#report")).toContainText("7 of 7");
  await expect(table.locator("article")).toHaveCount(7);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test("an unavailable local reference leaves the independent comparison and its accessible source",async({page})=>{
  await page.route(/tex-svg.*\.js/,route=>route.abort());
  const root=await lesson(page,"same-input&set=tall");
  await expect(root.locator("#references")).toHaveAttribute("data-state","ready");
  await expect(root.locator("#report")).toContainText("0 of 7");
  await expect(root.locator("#tall-degrees .print>.equation-face")).toBeVisible();
  await expect(root.locator(".spoken math")).toHaveCount(7);
  await expect(root.locator("#tall-degrees")).toContainText("MathJax component failed");
});
