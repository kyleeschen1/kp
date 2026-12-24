import {expect,test,type Page} from "@playwright/test";
import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {capture,scrub} from "./math-layout-study.ts";
import {allocations,rendering,workload} from "./math-layout-playback-probe.ts";

const base="http://127.0.0.1:4218/experiments/math-layout/";
const dir="dist/math-layout/";
const path="experiments/math-layout/prepared.html";
const ready=(page:Page)=>expect(page.locator("#study")).toHaveAttribute("aria-busy","false");
async function signatures(page:Page){
  const result:string[]=[];
  for(const t of [0,250,500,750,910,1000,480,910]){
    await scrub(page,t);
    result.push(await page.locator(".motion-ink svg").innerHTML());
  }
  return result;
}
const modules:Record<string,string[]>=JSON.parse(readFileSync(dir+".vite/math-layout-modules.json","utf8"));
const references=/node_modules\/(mathjax\/|katex\/dist\/katex.mjs)|\/references.ts$/;
const compile=/\/(slot-motion|layout|cases|distribution|latex-parser)\.ts$|fontMetricsData/;

function report(files:Set<string>,mode:string){
  const buckets:Record<string,{bytes:number;gzip:number;n:number}>={};
  for(const file of files){
    const data=readFileSync(dir+file),components=modules[file]??[];
    const group=file.endsWith(".html")?"document":file.endsWith(".css")?"css":/\.woff2?$/.test(file)?"fonts":
      components.some(c=>c==="virtual:kp-prepared-slot"||c.startsWith("virtual:kp-mono-"))?"data":components.some(s=>compile.test(s))?"layout":
      components.some(s=>references.test(s))||file.includes("/tex-svg-")?"references":"otherJS";
    const row=buckets[group]??={bytes:0,gzip:0,n:0};
    row.bytes+=data.length;
    row.gzip+=gzipSync(data,{level:9}).length;
    row.n++;
  }
  console.log("SLOT DOWNLOAD",mode,JSON.stringify(buckets));
  return buckets;
}

test("prepared slot plays without layout, compilation, typesetting or geometry reads",async({page,browser},info)=>{
  await page.setViewportSize({width:1260,height:890});
  const files=new Set<string>(),errors:string[]=[],denied:string[]=[];
  const root=page.locator("#study");
  let mode="prepared";
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    const file=name.endsWith("/")?name+"index.html":name;
    files.add(file);
    if(mode==="prepared"&&file.endsWith(".js")&&(!modules[file]||
      modules[file]!.some(s=>compile.test(s)||references.test(s)))){
      denied.push(file);return route.abort();
    }
    return route.continue();
  });
  await page.goto(base+"prepared.html");
  await ready(page);
  await expect(root).toHaveAttribute("data-preparations","0");
  const stats=await page.evaluate(workload);
  console.log("SLOT WORK",browser.version(),JSON.stringify(stats));
  expect(stats.blocked).toEqual([]);
  expect(stats.retained).toBe(true);
  expect(stats.identical).toBe(0);
  expect(stats.children).toBe(0);
  expect(stats.fields).toBeGreaterThan(0);
  expect(stats.found).toBeGreaterThan(0);
  const initial=await root.evaluate(n=>({...n.dataset}));
  const heap=await allocations(page);
  const trace=await rendering(page);
  console.log("SLOT SETUP",JSON.stringify({initial,heap,trace}));
  expect(heap.sampled).toBeGreaterThan(0);
  const sample=await signatures(page);
  expect(sample[4]).toEqual(sample.at(-1));
  await capture(page,info,"prepared-display");
  await page.getByRole("button",{name:"Reverse",exact:true}).click();
  await expect.poll(async()=>Number(await page.locator("input").inputValue())).toBeLessThan(910);
  await page.getByRole("button",{name:"Play",exact:true}).click();
  await scrub(page,700);
  await capture(page,info,"prepared-phone",375);
  await expect(root).toHaveAttribute("data-preparations","0");
  const lean=report(files,mode);
  expect(lean["references"]).toBeUndefined();
  expect(lean["layout"]).toBeUndefined();
  expect(lean["data"]!.n).toBe(1);
  expect(denied).toEqual([]);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(page.locator(".motion-ink svg")).toHaveCount(0);

  files.clear();mode="relayout";
  await page.setViewportSize({width:1260,height:890});
  await page.goto(base+"prepared.html?mode=relayout");
  await ready(page);
  await expect(root).toHaveAttribute("data-preparations","1");
  const live=await signatures(page);
  expect(live).toEqual(sample);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Restore"}).press("Enter");
  const timing=await root.evaluate(n=>{
    const button=n.querySelector<HTMLButtonElement>("#rebuild")!;
    const initial={...n.dataset},layout:number[]=[],mount:number[]=[];
    for(let i=0;i<51;i++){
      button.click();
      layout.push(Number(n.dataset["layoutMs"]));mount.push(Number(n.dataset["mountMs"]));
    }
    return {initial,layout:layout.sort((a,b)=>a-b)[25],mount:mount.sort((a,b)=>a-b)[25]};
  });
  console.log("SLOT REBUILD",JSON.stringify(timing));
  await expect(root).toHaveAttribute("data-preparations","52");
  await expect(page.locator(".slot-view input")).toHaveValue("750");
  await expect(page.locator(".motion-ink svg")).toHaveCount(1);
  const liveBytes=report(files,mode);
  expect(liveBytes["data"]).toBeUndefined();
  expect(liveBytes["layout"]!.n).toBeGreaterThan(0);
  expect(liveBytes["references"]).toBeUndefined();

  files.clear();mode="sheet";
  await page.goto(base);
  await expect(page.locator("#status")).toContainText("Both reference engines rendered every case");
  const sheet=report(files,mode);
  expect(sheet["references"]!.n).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test("dev and built prepared readers restore a URL and surface malformed controls",async({page})=>{
  await page.goto("/"+path+"?at=910");
  await ready(page);
  await expect(page.locator(".slot-view input")).toHaveValue("910");
  await page.goto(base+"prepared.html?mode=oops");
  await expect(page.getByRole("alert")).toContainText("relayout");
  await page.goto(base+"prepared.html?at=-1");
  await expect(page.getByRole("alert")).toContainText("1000");
});

test("independent prepared fraction works with both engines and all their fonts blocked",async({page},info)=>{
  const files=new Set<string>(),denied:string[]=[],errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  const banned=/katex|mathjax|tex-svg|fontMetricsData|\/latex\/|prepared-formula\.ts/i;
  await page.route("**/*",route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    files.add(file);
    if(banned.test(file)||file.endsWith(".js")&&(!modules[file]||
        modules[file]!.some(m=>banned.test(m)||compile.test(m)))||
        file.endsWith(".css")&&banned.test(readFileSync(dir+file,"utf8"))){
      denied.push(file);return route.abort();
    }
    return route.continue();
  });
  await page.setViewportSize({width:1260,height:890});
  await page.goto(base+"prepared.html?mode=independent&at=910");
  await ready(page);
  const study=page.locator("#study"),choices=study.locator(".choice button");
  await expect(study).not.toHaveAttribute("role","alert");
  await expect(study).toHaveAttribute("data-preparations","0");
  await expect(study.locator("math mfrac")).toHaveCount(2);
  const glyphs=study.locator(".motion-ink text");
  const widths=await glyphs.evaluateAll((nodes:SVGTextElement[])=>nodes.map(n=>{
    const ctm=n.getScreenCTM()!;
    return (n.getComputedTextLength()-525)*Math.hypot(ctm.a,ctm.b);
  }));
  expect(widths).toHaveLength(14);
  // Chromium rounds advances in CSS pixels before reporting SVG user units.
  for(const delta of widths)expect(Math.abs(delta)).toBeLessThan(1/32);
  const client=await page.context().newCDPSession(page);
  await client.send("DOM.enable");await client.send("CSS.enable");
  const doc=await client.send("DOM.getDocument");
  const {nodeId}=await client.send("DOM.querySelector",{nodeId:doc.root.nodeId,selector:".motion-ink text[data-role=factor]"});
  const {fonts}=await client.send("CSS.getPlatformFontsForNode",{nodeId});
  console.log("MOVING FONT",fonts,widths);
  expect(fonts.some(f=>f.isCustomFont&&/Mono/i.test(f.familyName))).toBe(true);
  await client.detach();
  const letters=study.locator("input[readonly]");
  const selected=(i:number)=>letters.nth(i).evaluate((el:HTMLInputElement)=>el.value.slice(el.selectionStart!,el.selectionEnd!));
  await choices.last().press("Enter");
  expect(await selected(0)).toBe("a");
  await expect(glyphs.filter({hasText:"a"}).last()).toHaveAttribute("data-selected","");
  await capture(page,info,"independent");
  await scrub(page,750);
  await expect(choices.last()).toBeDisabled();
  await expect(choices.first()).toHaveAttribute("aria-pressed","true");
  await scrub(page,910);
  await expect(choices.last()).toHaveAttribute("aria-pressed","true");
  await scrub(page,750);
  await study.locator("text[data-role=factor]").click();
  expect(await selected(0)).toBe("a");
  const poses=await signatures(page);
  expect(poses[4]).toEqual(poses.at(-1));
  const download=report(files,"independent");
  expect(download["fonts"]!.n).toBe(1);
  expect(download["data"]!.n).toBe(1);
  expect(download["layout"]).toBeUndefined();
  expect([...files].filter(f=>f.endsWith("woff"))[0]).toContain("mono-regular");
  await page.locator("#alternate").click();
  await ready(page);
  await expect(choices).toHaveText(["Product 1 · fu","Product 2 · fu"]);
  await choices.last().click();
  expect(await selected(0)).toBe("f");
  await page.getByRole("button",{name:"Select LaTeX"}).last().click();
  expect(await selected(1)).toBe(String.raw`y=\frac{fu+fu}{d+1}+z`);
  await capture(page,info,"independent-mobile",360);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Distribute",exact:true}).click();
  await page.getByRole("button",{name:"Back",exact:true}).press("Enter");
  await expect(choices.last()).toBeDisabled();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(page.locator(".motion-ink")).toHaveCount(0);
  expect(errors).toEqual([]);
  expect(denied).toEqual([]);
});

test("a missing independent font stops before unmeasured ink is shown",async({page})=>{
  await page.route("**/*.woff",route=>route.abort());
  await page.goto(base+"prepared.html?mode=independent");
  await expect(page.getByRole("alert")).toContainText("font · The mono control requires");
  await expect(page.locator(".motion-ink")).toHaveCount(0);
});
