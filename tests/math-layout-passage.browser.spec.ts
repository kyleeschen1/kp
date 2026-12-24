import {test,expect,type Page} from "@playwright/test";
import { capture } from "./math-layout-study.ts";

const url="/experiments/math-layout/passage.html";
test("the composition article is a complete static edition without script",async({browser},info)=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:900,height:900}});
  try{
    const page=await context.newPage();
    const blocked:string[]=[];
    page.on("request",req=>{if(/katex|mathjax/i.test(req.url()))blocked.push(req.url());});
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.getByRole("heading",{name:"One input, two places"})).toBeVisible();
    await expect(page.locator(".statement math")).toHaveCount(5);
    await expect(page.locator('.statement svg[aria-hidden=true]')).toHaveCount(5);
    await expect(page.locator("#argument math")).toHaveText(["f(g(x))","g(x)2+g(x)","(x+1)2+(x+1)"]);
    await expect(page.locator("#check strong")).toHaveText(["12","7"]);
    await capture(page,info,"paper");
    await capture(page,info,"narrow-paper",350);
    await page.emulateMedia({media:"print"});
    await expect(page.locator("nav")).toBeHidden();
    for(const row of await page.locator("[data-state]").all())await expect(row).toBeVisible();
    expect(blocked).toEqual([]);
  }finally{await context.close();}
});

async function frame(page:Page,move:number,through:number){
  return page.evaluate(async({move,through})=>{
    const root=document.querySelector<HTMLElement>("#argument")!;
    const section=root.querySelectorAll("[data-move]")[move]!;
    const gap=section.querySelector(".travel")!.getBoundingClientRect();
    const band=parseFloat(root.style.getPropertyValue("--reading-line"));
    scrollBy(0,gap.top+through*gap.height-band);
    await new Promise(request=>requestAnimationFrame(()=>requestAnimationFrame(request)));
    const cue=section.querySelector(".cue")!.getBoundingClientRect();
    const stage=root.querySelector(".underlay")!;
    const working=stage.querySelector("svg")!.getBoundingClientRect();
    return {cue:cue.toJSON(),working:working.toJSON(),phase:root.dataset["phase"],at:Number(root.dataset["at"]),
      opacity:Number(getComputedStyle(stage).opacity),overflow:document.documentElement.scrollWidth-innerWidth};
  },{move,through});
}

test("foreground prose leads each exchange, including enlarged wrapped text and fast jumps",async({page},info)=>{
  for(const width of [1024,390]){
    await page.setViewportSize({width,height:800});
    await page.goto(url);
    if(width===390)await page.addStyleTag({content:"html { font-size: 20px }"});
    const root=page.locator("#argument");
    await expect(root).toHaveAttribute("data-phase",/./);
    await page.evaluate(()=>document.fonts.ready);
    for(const move of [0,1]){
      const cover=await frame(page,move,-.05);
      expect(cover.opacity).toBe(0);
      expect(cover.at).toBe(move/2);
      const reveal=await frame(page,move,.06);
      expect(reveal.opacity).toBeGreaterThan(0);
      expect(reveal.at).toBe(move/2);
      for(const through of [.24,.5,.88]){
        const state=await frame(page,move,through);
        expect(state.opacity).toBe(1);
        expect(state.cue.top).toBeGreaterThanOrEqual(-1);
        expect(state.cue.bottom).toBeLessThan(state.working.top);
        expect(state.overflow).toBeLessThanOrEqual(1);
        expect(state.working.bottom).toBeLessThan(800);
        if(through===.5)await page.screenshot({path:info.outputPath("lead-"+width+"-"+move+".png")});
      }
    }
    const first=await frame(page,0,.5);
    expect(first.phase).toBe("changing");
    await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
    await expect(root).toHaveAttribute("data-at","1");
    await page.evaluate(()=>scrollTo(0,0));
    await expect(root).toHaveAttribute("data-at","0");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(root.locator(".underlay")).toBeHidden();
    await expect(root.locator(".travel").first()).toBeHidden();
    await page.emulateMedia({reducedMotion:"no-preference"});
  }
});
