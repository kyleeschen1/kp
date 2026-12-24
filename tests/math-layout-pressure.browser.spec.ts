import { test,expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { lesson,capture,scrub } from "./math-layout-course.ts";
import { measureGrid } from "./math-layout-pressure-probe.ts";
import { rendering } from "./math-layout-playback-probe.ts";

test("move a row of powers without changing its neighbors, then retrace the same glyphs",async({page},info)=>{
  const root=await lesson(page,"pressure&at=0&size=8&m=2&n=3");
  const active=root.locator("#powers [aria-pressed=true]"),adjacent=root.locator('#powers [data-m="3"][data-n="3"]');
  const resting=await adjacent.innerHTML();
  const before=await active.innerHTML();
  await expect(root.locator("button.moves")).toHaveCount(8);
  await scrub(page,500,"#time input");
  await expect(active).toHaveAccessibleName(/3 times x to power 3 minus one/);
  expect(await adjacent.innerHTML()).toBe(resting);
  await capture(page,info,"power-row");
  await scrub(page,1000,"#time input");
  await expect(active).toHaveAccessibleName(/power 2, times y to power 2/);
  await scrub(page,0,"#time input");
  expect(await active.innerHTML()).toBe(before);
  await root.locator("#scope").selectOption("cell");
  await active.press("ArrowDown");
  await active.press("ArrowRight");
  await expect(active).toHaveAttribute("data-n","4");
  await expect(active).toHaveAttribute("data-m","3");
  await scrub(page,750,"#time input");
  const selected=await active.innerHTML();
  await root.locator("#here").click();
  await expect(root.locator("#time input")).toHaveValue("750");
  expect(await active.innerHTML()).toBe(selected);
  await page.emulateMedia({reducedMotion:"reduce"});
  await root.locator(".reverse").click();
  await expect(root.locator("#time input")).toHaveValue("500");
  await root.locator("#size").selectOption("16");
  await root.locator("#scope").selectOption("all");
  await capture(page,info,"power-phone",390);
  await expect(root.locator("button.moves")).toHaveCount(256);
});

test("built power table compares preparation, replay and frame cost under geometry guards",async({page,browser},info)=>{
  test.setTimeout(120_000);
  const files=new Set<string>(),errors:string[]=[];
  page.on("response",response=>files.add(new URL(response.url()).pathname.slice(1)));
  page.on("pageerror",error=>errors.push(error.message));
  const root=await lesson(page,"pressure&size=4&scope=cell",1280,true);
  const reports=[];
  for(const [size,scope] of [[8,"all"],[16,"cell"],[16,"row"],[16,"all"]] as const){
    const result=await page.evaluate(measureGrid,{scope,size});
    expect(result.cells).toBe(size*size);
    expect(result.active).toBe(scope==="cell"?1:scope==="row"?size:size**2);
    expect(result.retained).toBe(true);
    expect(result.redundant).toBe(0);
    expect(result.unique).toBe(result.glyphs);
    expect(result.changed).toBe(result.eligible);
    if(scope==="all")expect(result.changed).toBeGreaterThan(400);
    expect(result.outside).toBe(0);
    expect(result.blocked).toEqual([]);
    const render=await rendering(page);
    reports.push({...result,render});
  }
  await capture(page,info,"power-large");
  const dir="dist/math-layout/";
  const chunks:Record<string,string[]>=JSON.parse(readFileSync(dir+".vite/math-layout-modules.json","utf8"));
  let raw=0,gzip=0;
  for(const file of files){
    const bytes=readFileSync(dir+file);
    raw+=bytes.length;gzip+=gzipSync(bytes,{level:9}).length;
    expect(file).not.toMatch(/katex|mathjax|tex-svg/i);
    if(file.endsWith(".js")){
      expect(chunks[file]).toBeDefined();
      expect(chunks[file]!.join("\\n")).not.toMatch(/katex|mathjax|tex-svg|fontMetricsData|\/latex\//i);
    }
  }
  console.log("TABLE COST",browser.version(),JSON.stringify({reports,download:{files:files.size,raw,gzip}}));
  const saved=await root.locator("#powers").innerHTML();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await scrub(page,100,"#time input");
  expect(await root.locator("#powers").innerHTML()).toBe(saved);
  expect(errors).toEqual([]);
});
