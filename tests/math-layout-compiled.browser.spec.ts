import { expect,test,type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { capture,scrub } from "./math-layout-course.ts";
import { suggested } from "../src/experiments/math-layout/course/lesson.ts";
import { packetLink } from "../src/experiments/math-layout/course/lesson-packet.ts";

const base="http://127.0.0.1:4218/experiments/math-layout/";
const dir="dist/math-layout/";
const modules:Record<string,string[]>=JSON.parse(readFileSync(dir+".vite/math-layout-modules.json","utf8"));
const banned=/katex|mathjax|tex-svg|fontMetricsData|\/latex\/|\/face\/|\/math\/|\/(?:cases|layout|references|lesson|spring-math|lesson-pages|lesson-packet|author-source|compile-book|index|share|forced|orbit|damped|coupled|drills)\.ts$/i;
const loadSize=(files:Set<string>)=>{
  const totals={files:files.size,raw:0,gzip:0,data:0,dataGzip:0};
  for(const file of files){
    const body=readFileSync(dir+file),compressed=gzipSync(body,{level:9}).length;
    totals.raw+=body.length;totals.gzip+=compressed;
    if(modules[file]?.includes("virtual:kp-spring-lesson")){
      totals.data+=body.length;totals.dataGzip+=compressed;
    }
  }
  return totals;
};

async function sample(page:Page){
  return page.locator(".lesson-reader").evaluate(root=>{
    const range=root.querySelector("input")!;
    const readings:string[]=[];
    for(const button of root.querySelectorAll<HTMLButtonElement>(".pages button")){
      button.click();
      for(const tick of [0,98,441,1000,731,0]){
        range.value=String(tick);range.dispatchEvent(new Event("input",{bubbles:true}));
        const selector="h2,.intro,.passage,.math-scroll,.fact,figure svg,output,.open-study";
        readings.push([...root.querySelectorAll(selector)].map(e=>e.outerHTML).join(""));
      }
    }
    return readings;
  });
}

test("a built seven-step lesson restores and replays while authoring, solver and reference modules are blocked",async({page,browser},info)=>{
  const errors:string[]=[],denied:string[]=[],files=new Set<string>();
  let restricted=true;
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    files.add(file);
    if(restricted&&(banned.test(file)||file.endsWith(".js")&&(!modules[file]||modules[file]!.some(m=>banned.test(m)))||
      file.endsWith(".css")&&banned.test(readFileSync(dir+file,"utf8")))){
      denied.push(file);return route.abort();
    }
    return route.continue();
  });
  await page.goto(base+"compiled.html?step=solution&at=98");
  await expect(page.locator("#book")).toHaveAttribute("data-step","solution");
  await expect(page.locator("math")).toBeVisible();
  await capture(page,info,"compiled-spring");
  await page.locator(".play").click();
  await expect.poll(async()=>Number(await page.locator("input").inputValue())).toBeGreaterThan(98);
  await scrub(page,743,".page-time input");
  await page.locator("#bookmark").click();
  await expect(page.locator("#book")).toHaveAttribute("data-step","solution");
  await expect(page.locator("input")).toHaveValue("743");
  await expect(page.locator(".open-study")).toHaveAttribute("href",/at=743/);
  await page.locator(".reverse").click();
  await expect.poll(async()=>Number(await page.locator("input").inputValue())).toBeLessThan(743);
  const prepared=await sample(page);
  expect(prepared).toHaveLength(42);
  await capture(page,info,"compiled-phone",390);
  expect(denied).toEqual([]);
  const light=loadSize(files);
  expect(light.data).toBeGreaterThan(0);
  const requested=Array.from(files).flatMap(file=>modules[file]??[]);
  expect(requested).toContain("virtual:kp-spring-lesson");
  restricted=false;files.clear();
  await page.goto(base+"course.html"+packetLink(suggested("drive","equation"),"read"));
  await expect(page.locator(".lesson-reader")).toBeVisible();
  const live=await sample(page);
  expect(live).toEqual(prepared);
  const normal=loadSize(files);
  expect(normal.data).toBe(0);
  expect(Array.from(files).flatMap(f=>modules[f]??[]).some(m=>m.endsWith("/lesson-pages.ts"))).toBe(true);
  expect(errors).toEqual([]);
  console.log("BOOK DOWNLOAD",browser.version(),JSON.stringify({prepared:light,authored:normal,requested}));
});
test("prepared lesson links validate step and time in development and built readers",async({page})=>{
  for(const endpoint of ["/experiments/math-layout/compiled.html",base+"compiled.html"]){
    await page.goto(endpoint+"?step=drive&at=923");
    await expect(page.locator("#book")).toHaveAttribute("data-step","drive");
    await expect(page.locator("input")).toHaveValue("923");
    await page.goto(endpoint+"?step=missing");
    await expect(page.getByRole("alert")).toContainText("step");
    await expect(page.locator("#bookmark")).toBeHidden();
    await page.goto(endpoint+"?at=1001");
    await expect(page.getByRole("alert")).toContainText("1000");
  }
});
