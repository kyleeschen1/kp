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
    const group=file.endsWith(".html")?"document":file.endsWith(".css")?"css":file.endsWith(".woff2")?"fonts":
      components.includes("virtual:kp-prepared-slot")?"data":components.some(s=>compile.test(s))?"layout":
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
