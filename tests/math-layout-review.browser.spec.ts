import {expect,test} from "@playwright/test";
import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {groups} from "../src/experiments/math-layout/passage/comparisons.ts";
import {withoutLayout} from "./math-layout-measure.ts";
const root="http://127.0.0.1:4218/experiments/math-layout/";

test("start with the article and find the comparisons by keyboard without downloading those readers",async({page,browser},info)=>{
  const files=new Set<string>(),errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",request=>{
    if(request.url().startsWith("http:"))files.add(new URL(request.url()).pathname.slice(1));
  });
  await page.setViewportSize({width:980,height:880});
  await page.goto(root+"passage.html");
  const index=page.locator("#comparisons");
  await expect(page.locator("#argument")).toHaveAttribute("data-at","0");
  await expect(index).not.toHaveAttribute("open","");
  await page.screenshot({path:info.outputPath("start.png")});
  await page.getByRole("link",{name:"Lab index"}).press("Enter");
  await expect(index).toHaveAttribute("open","");
  await expect(index.locator("section")).toHaveCount(groups.length);
  await expect(index.locator("a")).toHaveCount(groups.flatMap(g=>g[1]).length);
  await expect(index.locator("summary")).toBeInViewport();
  await expect(index.locator("summary")).toBeFocused();
  await page.screenshot({path:info.outputPath("comparisons.png")});
  await page.setViewportSize({width:360,height:788});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await index.evaluate(el=>el.scrollIntoView({block:"start"}));
  await page.screenshot({path:info.outputPath("index-on-phone.png")});
  await page.emulateMedia({media:"print"});
  await expect(index).toBeHidden();
  await page.emulateMedia({media:"screen"});
  const dir="dist/math-layout/";
  const manifest:Record<string,string[]>=JSON.parse(readFileSync(dir+".vite/math-layout-modules.json","utf8"));
  let bytes=0,gzip=0;
  for(const file of files){
    const data=readFileSync(dir+file);bytes+=data.length;gzip+=gzipSync(data,{level:9}).length;
    expect([file,...manifest[file]??[]].join(" ")).not.toMatch(/katex|mathjax|tex-svg|fontMetricsData|math-layout\/studies\//i);
  }
  console.log("ARTICLE DELIVERY",browser.version(),JSON.stringify({files:files.size,bytes,gzip}));
  await index.locator("summary").click();
  await page.locator("#options summary").click();
  await page.locator(".topics a[href='#comparisons']").click();
  await expect(index).toHaveAttribute("open","");
  await index.getByText("Inspect a moving copy").click();
  await expect(page.locator("#argument")).toHaveAttribute("data-at","0.32");
  await page.locator('.underlay path[data-part="call.1"][data-symbol="x"]').click();
  await page.getByRole("button",{name:"First use"}).click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator("#inspect")).toBeFocused();
  expect(errors).toEqual([]);
});

test("every index destination reaches its named reading on the built server",async({page})=>{
  test.setTimeout(120000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(page.url()+" "+e.message));
  await page.goto(root+"passage.html#comparisons");
  const hrefs=await page.locator("#comparisons a").evaluateAll(nodes=>nodes.map(n=>(n as HTMLAnchorElement).href));
  expect(new Set(hrefs).size).toBe(groups.flatMap(g=>g[1]).length);
  for(const href of hrefs){
    expect(href.startsWith(root)).toBe(true);
    const url=new URL(href);
    await test.step(href.slice(root.length),async()=>{
      await page.goto(href);
      const lesson=url.searchParams.get("view");
      if(lesson){
        const host=page.locator("#course");
        await expect(host).toHaveAttribute("aria-busy","false");
        await expect(host).toHaveAttribute("data-lesson",lesson);
        await expect(host).not.toHaveAttribute("role","alert");
        if(url.hash)await expect(page.locator(url.hash)).toHaveCount(1);
      }else if(url.pathname.endsWith("passage.html")||url.pathname.endsWith("signed.html")){
        await expect(page.locator("#argument-value")).toBeAttached();
        if(url.hash==="#scope"||url.hash==="#power")await expect(page.locator('[data-visit="'+url.hash.slice(1)+'"]')).toBeVisible();
        else if(url.hash)await expect(page.locator(url.hash)).toBeVisible();
        if(url.searchParams.has("edition"))await expect(page.getByRole("dialog")).toBeVisible();
      }else await expect(page.locator("[aria-busy]")).toHaveAttribute("aria-busy","false");
      expect(errors).toEqual([]);
    });
  }
});

test("direct seeks in the numeric article keep the prepared ink with no synchronous layout",async({page})=>{
  await page.goto(root+"signed.html#check");
  await expect(page.locator("#check .runner input")).toBeVisible();
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));});
  const outcome=await withoutLayout(page,()=>page.evaluate(()=>{
    const runner=document.querySelector<HTMLInputElement>("#check .runner input")!;
    const surface=document.querySelector("#check .evaluating svg")!;
    const marks=[...surface.children],start=surface.innerHTML;
    for(const i of [997,1392,3000,2160,115,2900,1732,0]){
      runner.value=String(i);
      runner.dispatchEvent(new Event("input",{bubbles:true}));
    }
    return {same:marks.every((m,i)=>surface.children[i]===m),back:surface.innerHTML===start};
  }));
  expect(outcome).toEqual({same:true,back:true});
});
