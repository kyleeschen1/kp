import {decodePngRgba} from "./helpers/png-raster-diff.ts";
import {expect,test,type Page} from "@playwright/test";
const url="/experiments/math-layout/cartesian.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  });
}

test("cartesian layout studio compares the same ten plots and keeps a circle round",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1320,height:930});
  await page.goto(url);
  await settle(page);
  const shot=(name:string)=>page.screenshot({path:info.outputPath(name+".png")});
  await shot("studies");
  await expect(page.locator("nav")).toBeVisible();
  await expect(page.locator("section")).toHaveCount(11);
  await expect(page.locator(".plates figure")).toHaveCount(30);
  const first=page.locator("#circle");
  await expect(page.locator("#theme")).toHaveValue("Paper");
  for(const mode of ["axes","major","minor"]){
    const figure=first.locator(`[data-mode=${mode}]`);
    const box=(await figure.locator(".curve").boundingBox())!;
    expect(box.width).toBeCloseTo(box.height,1);
    for(const role of [".curve",".blue",".amber",".axes",".major",".minor"])
      await expect(figure.locator(role)).toHaveCSS("stroke-width","1.4px");
    const count=await figure.locator(".major,.minor").evaluateAll(els=>els.filter(el=>el.getAttribute("d")).length);
    expect(count).toBe(["axes","major","minor"].indexOf(mode));
  }
  const prose=first.locator("p"),math=first.locator(".formula path").first();
  const box=await prose.boundingBox();
  await expect(prose).toHaveCSS("-webkit-text-stroke-width","0.65px");
  await expect(math).toHaveCSS("stroke-width","0.55px");
  await page.locator("#weight").press("Home");
  await expect(prose).toHaveCSS("-webkit-text-stroke-width","0.33px");
  await expect(math).toHaveCSS("stroke-width","0.23px");
  expect(await prose.boundingBox()).toEqual(box);
  await page.locator("#weight").fill("100");
  const slider=first.locator("input");
  const owner=await first.locator(".blue").first().elementHandle();
  await slider.press("End");
  await expect(first.locator("output")).toHaveText("90°");
  expect(await owner!.evaluate(el=>el.isConnected)).toBe(true);
  await first.getByRole("button").click();
  await expect.poll(async()=>Number(await slider.inputValue())).toBeLessThan(95);
  await first.getByRole("button").click();
  await expect(first.getByRole("button")).toHaveText("Play");
  await page.locator("#jump").selectOption("secant");
  await page.locator("#secant input").press("End");
  await expect(page.locator("#secant output")).toHaveText("h = 0");
  await shot("tangent");
  await page.locator("#jump").selectOption("transform");
  await page.locator("#transform input").press("End");
  await settle(page);
  await shot("transform");
  await page.locator("#jump").selectOption("market");
  await page.locator("#theme").selectOption("Paper");
  await settle(page);
  await shot("market");
  await page.locator("#jump").selectOption("sine");
  await shot("sine");
  expect(errors).toEqual([]);
});

test("cartesian layout studio shares settings, restores addresses and fits narrow screens",async({page},info)=>{
  await page.setViewportSize({width:1280,height:900});
  await page.goto(url+"?theme=Graphite#circle");
  await settle(page);
  await page.locator("#tune").click();
  await page.locator("#pen").press("End");
  await page.locator("#divisions").press("End");
  await page.locator("#label").press("End");
  await page.locator("#padding").press("End");
  await settle(page);
  await page.screenshot({path:info.outputPath("controls.png")});
  await expect(page.locator("#line .axes").first()).toHaveCSS("stroke-width","2px");
  await page.locator("#view").selectOption("minor");
  await page.locator("#width").selectOption("480");
  await settle(page);
  expect((await page.locator("#circle .plane:visible").boundingBox())!.width).toBeCloseTo(480);
  await page.locator("#width").selectOption("320");
  await page.locator("#paper").fill("#121314");
  await page.locator("#ink").fill("#ddeeff");
  await page.locator("#jump").selectOption("secant");
  await page.locator("#secant input").press("End");
  await page.reload();
  await settle(page);
  await expect(page.locator("#secant output")).toHaveText("h = 0");
  const top=(await page.locator("#secant").boundingBox())!.y;
  expect(top).toBeCloseTo((await page.locator("nav").boundingBox())!.height,0);
  await expect(page.locator("#ink")).toHaveValue("#ddeeff");
  await expect(page.locator("#paper")).toHaveValue("#121314");
  await page.locator("#jump").selectOption("circle");
  await expect(page.locator("#theme")).toHaveValue("Graphite");
  await expect(page.locator("#pen")).toHaveValue("2");
  await expect(page.locator(".plates figure:visible")).toHaveCount(10);
  expect((await page.locator("#circle .plane:visible").boundingBox())!.width).toBeCloseTo(320);
  for(const w of [390,320]){
    await page.setViewportSize({width:w,height:815});
    await settle(page);
    await page.screenshot({path:info.outputPath("phone-"+w+".png")});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    const clipped=await page.locator("figure:visible .tick").evaluateAll(els=>els.filter(el=>{
      const b=el.getBoundingClientRect();return b.left<0||b.right>innerWidth;
    }).map(el=>el.textContent));
    expect(clipped).toEqual([]);
  }
  await page.locator("#tune").click();
  await page.locator("#reset").click();
  await expect(page.locator("#pen")).toHaveValue("1");
  await page.screenshot({path:info.outputPath("tune-phone.png")});
  await page.keyboard.press("Escape");
  await expect(page.locator("#tuning")).toBeHidden();
});

test("built Cartesian drawings remain visible without client scripting",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try{
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.locator(".plane:visible")).toHaveCount(30);
    await expect(page.locator("nav:visible")).toHaveCount(0);
    await expect(page.locator("#circle .amber")).toHaveCount(3);
    await expect(page.locator("#saddle .cut:visible")).toHaveCount(2);
    await expect(page.locator("#circle p")).toHaveCSS("-webkit-text-stroke-width","0.65px");
  }finally{await page.close();}
});

test("cartesian layout studio pairs the direct GPU section with SVG and restores its reading",async({page},info)=>{
  const errors:string[]=[],imports:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(/graph-webgl-three|\/three(\.|\/)/.test(r.url()))imports.push(r.url());});
  const shot=(name:string)=>page.screenshot({path:info.outputPath(name+".png")});
  await page.setViewportSize({width:1280,height:930});
  await page.goto(url+"#saddle");
  await settle(page);
  await shot("saddle");
  await expect(page.locator("#medium")).toHaveText("Surface · WebGL");
  const canvas=page.locator("#saddle canvas");
  await expect(canvas).toBeVisible();
  const left=page.locator(".drawing").first();
  const right=page.locator(".drawing").last();
  const initial=await right.locator(".cut").getAttribute("d");
  await page.locator("#slice").press("Home");
  await expect(right.locator(".cut")).not.toHaveAttribute("d",initial!);
  await page.locator("#slice").fill("1.5");
  await page.locator("#turn").press("End");
  await expect(page.locator("#inspect")).toHaveText("Return");
  await settle(page);
  await shot("flat");
  // Inspect the actual burgundy stroke at the planar endpoint. This catches
  // missing shader ink even when labels and all projected coordinates agree.
  async function coverage(node:typeof left){
    const {pixels,width,height}=decodePngRgba(await node.screenshot({scale:"css"}));
    let area=0;
    const columns=new Map<number,number>();
    for(let i=0;i<width*height;i++){
      const red=pixels[i*4]!-pixels[i*4+1]!;
      if(red>30){area++;if(!columns.has(i%width))columns.set(i%width,Math.floor(i/width));}
    }
    return {area,columns};
  }
  const planar=await coverage(right),gpu=await coverage(left);
  expect(planar.columns.size).toBeGreaterThan(250);
  const missing=[...planar.columns].filter(([x,y])=>Math.abs((gpu.columns.get(x)??-100)-y)>2);
  expect(missing.length).toBeLessThan(6);
  const positions=async()=>page.locator(".drawing").evaluateAll(els=>els.map(el=>{
    const r=el.getBoundingClientRect();return [r.width,r.height,...Array.from(el.querySelectorAll(".tick"),t=>t.getBoundingClientRect().x-r.x)];
  }));
  const before=await positions();
  expect(before[0]![2]).toBeCloseTo(before[1]![2]!,1);
  await page.locator("#weight").press("End");
  await settle(page);
  expect(await positions()).toEqual(before);
  expect((await coverage(left)).area).toBeGreaterThan(gpu.area);
  expect((await coverage(right)).area).toBeGreaterThan(planar.area);
  await expect(right.locator(".cut")).toHaveCSS("stroke-width","2.1px");
  await page.reload();await settle(page);
  await expect(page.locator("#weight")).toHaveValue("150");
  await expect(page.locator("#slice")).toHaveValue("1.5");
  await expect(page.locator("#turn")).toHaveValue("100");
  await page.locator("#inspect").click();
  await expect(page.locator("#inspect")).toHaveText("Pause");
  await page.locator("#inspect").click();
  await expect(page.locator("#inspect")).toHaveText("Return");
  await page.locator("#inspect").click();
  await expect(page.locator("#turn")).toHaveValue("0");
  await expect(page.locator("#inspect")).toHaveText("Face on");
  await page.locator("#weight").fill("100");
  await page.locator("#theme").selectOption("Graphite");
  await settle(page);await shot("saddle-graphite");
  await expect(left.locator("canvas")).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await page.locator("#theme").selectOption("Plum");
  await page.locator("#jump").selectOption("saddle");
  await settle(page);await shot("saddle-phone");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
  expect(imports).toEqual([]);
});

test("cartesian layout studio keeps linked SVG coordinates when WebGL is unavailable",async({page})=>{
  await page.addInitScript(()=>{
    const native=HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype,"getContext",{value:function(this:HTMLCanvasElement,kind:string,...rest:unknown[]){
      return kind==="webgl2"?null:Reflect.apply(native,this,[kind,...rest]);
    }});
  });
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?theme=Carbon&slice=-2#saddle");
  await expect(page.locator("#gpu-status")).toContainText("unavailable");
  await expect(page.locator("#saddle .cut:visible")).toHaveCount(2);
  await page.locator("#inspect").click();
  const paths=await page.locator("#saddle .cut").evaluateAll(els=>els.map(el=>el.getAttribute("d")));
  expect(paths[0]).toBe(paths[1]);
  await expect(page.locator("#turn")).toHaveValue("100");
  await expect(page.locator("#theme")).toHaveValue("Carbon");
});

test("built Cartesian page uses the direct renderer and survives WebGL context loss",async({page})=>{
  const errors:string[]=[],scripts:string[]=[];
  page.on("pageerror",err=>errors.push(err.message));
  page.on("request",r=>{if(r.resourceType()==="script")scripts.push(r.url());});
  await page.goto("http://127.0.0.1:4218"+url+"?theme=Plum&turn=42.25&slice=-1#saddle");
  await settle(page);
  await expect(page.locator("#medium")).toHaveText("Surface · WebGL");
  await page.locator("#slice").press("ArrowRight");
  expect(new URL(page.url()).searchParams.get("turn")).toBe("42.25");
  await page.locator("#saddle canvas").evaluate((el:HTMLCanvasElement)=>{
    const gl=el.getContext("webgl2")!;
    gl.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await expect(page.locator("#gpu-status")).toContainText("context lost");
  await expect(page.locator("#saddle .cut:visible")).toHaveCount(2);
  await page.locator("#turn").press("End");
  const paths=await page.locator("#saddle .cut").evaluateAll(els=>els.map(el=>el.getAttribute("d")));
  expect(paths[0]).toBe(paths[1]);
  expect(scripts.some(src=>src.includes("cartesian-"))).toBe(true);
  expect(scripts.filter(src=>/three|paint-webgl/.test(src))).toEqual([]);
  expect(errors).toEqual([]);
});
