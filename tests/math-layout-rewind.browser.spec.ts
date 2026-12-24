import {test,expect,type Page} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";
import {withoutLayout} from "./math-layout-measure.ts";

const slider="#position input";
const settle=async(page:Page)=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function poses(page:Page){
  return page.locator("#sum g").evaluateAll(groups=>groups.map(g=>{
    if(!(g instanceof SVGGElement))throw new Error("Missing group");
    const {e,f}=g.transform.baseVal.getItem(0).matrix;
    return {e,f,ink:g.innerHTML,moving:g.hasAttribute("data-moving")};
  }));
}

test("a folded rewind jumps to one frame in all three readers and survives interruption",async({page},info)=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const initial:number[][]=[];
  for(const mode of ["prepared","endpoints","browser"]){
    const root=await lesson(page,"rewind&step=3250&mode="+mode,1270,true);
    const work=root.locator("#sum"),details=root.locator("#cost");
    const open=root.locator("#fold");
    const notes=root.locator("#preparation");
    await expect(work.locator("g")).toHaveCount(15);
    await expect(work.locator("path")).toHaveCount(25);
    await expect(notes).toHaveAttribute("data-reads",mode==="browser"?"436":"0");
    await expect(notes).toHaveAttribute("data-parses",mode==="prepared"?"0":"1");
    await expect(notes).toHaveAttribute("data-layouts",mode==="prepared"?"0":"1");
    await expect(page.locator(slider)).toHaveValue("3250");
    const moment=await poses(page);
    await root.locator("#position .play").click();
    await expect.poll(async()=>Number(await page.locator(slider).inputValue())).toBeGreaterThan(3300);
    await root.locator("#position .reverse").click();
    await expect.poll(async()=>Number(await page.locator(slider).inputValue())).toBeLessThan(3250);
    await scrub(page,3250,slider);
    await settle(page);
    expect(await poses(page)).toEqual(moment);
    await expect(root.locator("#position .play")).toHaveText("Play");
    await details.locator("summary").click();
    await root.locator("#refresh").click();
    const count=async()=>Number(await root.locator("#samples").getAttribute("data-samples"));
    const prior=await count();
    const retained=await work.innerHTML();
    await open.click();
    await root.locator("#jump").click();
    await expect(work).toBeHidden();
    await expect(page.locator(slider)).toHaveValue("23000");
    await scrub(page,28000,slider);await scrub(page,750,slider);await scrub(page,23500,slider);
    await root.locator("#size").selectOption("44");
    await root.locator("#refresh").click();
    expect(await count()).toEqual(prior);
    expect(await work.innerHTML()).toEqual(retained);
    await open.click();
    await root.locator("#refresh").click();
    expect(await count()).toEqual(prior+1);
    await expect(work.locator("[data-moving]")).toHaveCount(2);
    await expect(notes).toHaveAttribute("data-reads",mode==="browser"?"872":"0");
    await capture(page,info,"jump-"+mode);
    await page.setViewportSize({width:380,height:760});
    await root.locator("#size").selectOption("18");
    await expect(notes).toHaveAttribute("data-reads",mode==="browser"?"1308":"0");
    await scrub(page,3250,slider);
    const observed=await withoutLayout(page,()=>page.evaluate(()=>{
      const control=document.querySelector<HTMLInputElement>("#position input")!;
      const states:number[][]=[];
      for(let k=0;k<=28;k++){
        for(const offset of [0,240,515,800]){
          control.value=String(Math.min(28000,k*1000+offset));
          control.dispatchEvent(new Event("input"));
          states.push([...document.querySelectorAll<SVGGElement>("#sum g")].flatMap(g=>{
            const mat=g.transform.baseVal.getItem(0).matrix;
            return [mat.e,mat.f];
          }));
        }
      }
      return states;
    }));
    if(mode==="prepared")initial.push(...observed);
    else{
      const worst=Math.max(...observed.flatMap((row,i)=>row.map((x,j)=>Math.abs(initial[i]![j]!-x)*18)));
      console.log("REWIND POSITION",mode,worst);
      expect(worst).toBeLessThan(mode==="browser"?.5:.00001);
    }
    await root.locator("#earlier").click();
    await expect(page.locator(slider)).toHaveValue("27000");
    await root.locator("#later").click();
    await expect(page.locator(slider)).toHaveValue("28000");
    await root.locator("#begin").click();
    await expect(page.locator(slider)).toHaveValue("0");
    await scrub(page,18255,slider);
    await root.locator("#destination").click();
    await expect(page.locator(slider)).toHaveValue("18255");
    await expect(root.locator("#size")).toHaveValue("18");
    if(mode==="browser")await capture(page,info,"jump-phone");
    const seen=await work.innerHTML();
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
    await scrub(page,0,slider);
    expect(await work.innerHTML()).toEqual(seen);
  }
  expect(errors).toEqual([]);
});

test("a hidden rewind publishes only the last request and reduced motion uses whole exchanges",async({page})=>{
  const root=await lesson(page,"rewind&step=12000",700,true);
  const work=root.locator("#sum"),time=root.locator("#position");
  const seen=await work.innerHTML();
  await page.evaluate(()=>{
    Object.defineProperty(document,"hidden",{configurable:true,get:()=>true});
    document.dispatchEvent(new Event("visibilitychange"));
  });
  for(const t of [500,23000,12500])await scrub(page,t,slider);
  expect(await work.innerHTML()).toEqual(seen);
  await page.evaluate(()=>{
    Reflect.deleteProperty(document,"hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(work.locator("[data-moving]")).toHaveCount(2);
  await page.emulateMedia({reducedMotion:"reduce"});
  await time.locator(".play").click();
  await expect(work.locator("[data-moving]")).toHaveCount(0);
  const stop=Number(await time.locator("input").inputValue());
  await time.locator(".reverse").click();
  await expect(time.locator("input")).toHaveValue(String(stop-1000));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await time.locator(".play").click();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true})));
  await expect(time.locator(".play")).toHaveText("Play");
});
