import {test,expect,type Page} from "@playwright/test";
import {steps} from "../src/experiments/math-layout/basis/model.ts";
const url="/experiments/math-layout/basis.html";

async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
  });
}
async function go(page:Page,id:string){
  await page.evaluate(id=>{location.hash=id;},id);
  await expect(page.locator("figure")).toHaveAttribute("data-step",id);
  await settle(page);
}
test("basis layout studio anchors the vector through the five stops",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const [width,height] of [[1120,900],[390,844],[320,690]] as const){
    await page.setViewportSize({width,height});
    await page.goto(url);
    await settle(page);
    const shot=(name:string)=>page.screenshot({path:info.outputPath(name+width+".png")});
    await shot("open");
    let start;
    for(const id of steps){
      await go(page,id);
      const box=await page.locator("#arrow .shaft").boundingBox();
      if(!start)start=box;
      expect(box).toEqual(start);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      if(id==="components")await page.locator(".show-start button").last().hover();
      if(id==="rotate"){
        await page.mouse.move(0,0);
        await page.locator("[type=range]").press("Home");
        await page.locator("[type=range]").evaluate((el:HTMLInputElement)=>{
          el.value="45";el.dispatchEvent(new Event("input"));
        });
        await settle(page);
        await expect(page.locator(".meter")).toHaveAttribute("aria-label","45 degrees. Coordinates 2.12, -0.71");
        await shot("half");
        await page.locator("[type=range]").press("End");
        await settle(page);
        await expect(page.locator(".meter")).toHaveAttribute("aria-label","90 degrees. Coordinates 1, -2");
      }
      await shot(id);
      if(id==="compare"){
        await page.locator("[data-frame=A]").click();
        await expect(page.locator("#A .hinge")).toHaveAttribute("opacity","1");
        await shot("other");
        await page.locator("#split").click();
        await expect(page.locator("#B .fixed")).toBeVisible();
        await shot("flat");
      }
      if(id==="matrix"){
        await page.locator(".columns button").last().click();
        await expect(page.locator('#B [data-entity="plot.two"]')).toHaveAttribute("data-lit","");
        await shot("column");
      }
    }
  }
  expect(errors).toEqual([]);
});
test("basis layout studio measures travel and checks reversal without probing the DOM",async({page})=>{
  await page.goto(url+"#rotate");
  await settle(page);
  const session=await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  const metrics=async()=>Object.fromEntries((await session.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  const before=await metrics();
  const trace=await page.evaluate(async()=>{
    const y=scrollY,travel=parseFloat(document.documentElement.style.getPropertyValue("--travel"));
    const meter=document.querySelector(".meter")!;
    const times:number[]=[];
    const samples:(string|null)[]=[];
    let reads=0;
    const original=Element.prototype.getBoundingClientRect;
    const styles=window.getComputedStyle;
    const offset=Object.getOwnPropertyDescriptor(HTMLElement.prototype,"offsetHeight")!;
    Element.prototype.getBoundingClientRect=function(){reads++;return original.call(this);};
    window.getComputedStyle=(...args)=>{reads++;return styles(...args);};
    Object.defineProperty(HTMLElement.prototype,"offsetHeight",{...offset,get(){reads++;return offset.get!.call(this);}});
    let writes=0;
    const changes=new MutationObserver(records=>{writes+=records.length;});
    changes.observe(document.querySelector("figure")!,{subtree:true,attributes:true,attributeFilter:["d","viewBox","points"]});
    try{
      for(let i=0;i<=40;i++){
        scrollTo(0,y+Math.round(travel*(1-Math.abs(i-20)/20)));
        await new Promise(requestAnimationFrame);
        times.push(performance.now());
        samples.push(meter.getAttribute("aria-label"));
        writes+=changes.takeRecords().length;
      }
    }finally{
      changes.disconnect();
      Element.prototype.getBoundingClientRect=original;
      window.getComputedStyle=styles;
      Object.defineProperty(HTMLElement.prototype,"offsetHeight",offset);
    }
    return {reads,writes,samples,frames:times.slice(1).map((t,i)=>t-times[i]!).sort((a,b)=>a-b)};
  });
  const after=await metrics();
  const delta=(key:string)=>after[key]!-before[key]!;
  console.log("Basis sweep", {reads:trace.reads,writes:trace.writes,layouts:delta("LayoutCount"),
    layoutMs:delta("LayoutDuration")*1000,scriptMs:delta("ScriptDuration")*1000,
    median:trace.frames[19],p95:trace.frames[37]});
  expect(trace.reads).toBe(0);
  expect(trace.writes).toBe(0);
  expect(trace.samples[20]).toBe("90 degrees. Coordinates 1, -2");
  expect(trace.samples).toEqual(trace.samples.slice().reverse());
});
test("basis layout studio keeps discrete controls and the matrix usable with reduced motion",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?tune#rotate");
  await settle(page);
  await page.locator("input[type=range]").press("Home");
  await page.locator("input[type=range]").press("ArrowRight");
  await settle(page);
  await expect(page.locator(".meter")).toHaveAttribute("aria-label",/^1 degrees/);
  await go(page,"compare");
  await page.locator("[data-frame=A]").click();
  await expect(page.locator("figure")).toHaveAttribute("data-front","A");
  await go(page,"matrix");
  await page.locator(".show-matrix .rows button").last().press("Enter");
  const leg=page.locator('#B [data-entity="plot.second"]');
  await expect(leg).toHaveAttribute("data-lit","");
  await expect(leg).toHaveCSS("display","inline");
  expect((await leg.locator(".stroke").boundingBox())!.width).toBeGreaterThan(50);
});
test("basis layout studio drags a direction and interrupts a tilt",async({page})=>{
  await page.goto(url+"#rotate");
  await settle(page);
  const grip=(await page.locator("#B .grip").boundingBox())!;
  const box=(await page.locator("#B").boundingBox())!;
  const x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);
  await page.mouse.down();
  await page.mouse.move(x+70,y-70,{steps:5});
  await page.mouse.up();
  await settle(page);
  await expect(page.locator(".meter")).toHaveAttribute("aria-label","45 degrees. Coordinates 2.12, -0.71");
  await go(page,"compare");
  await page.locator("[data-frame=A]").click();
  await page.locator("[data-frame=B]").click();
  await expect(page.locator("#B .hinge")).toHaveAttribute("opacity","1");
  await page.locator("[data-frame=A]").click();
  await go(page,"matrix");
  await expect(page.locator("#B .hinge")).toHaveAttribute("opacity","1");
  await expect(page.locator("#A")).toBeHidden();
});
test("built article exposes all five stops without scripts",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  await page.goto("http://127.0.0.1:4218"+url);
  await expect(page.locator("#arrow .shaft")).toBeVisible();
  await expect(page.locator("section")).toHaveCount(5);
  await expect(page.locator("#matrix .equation math")).toHaveCount(2);
  await page.close();
});
