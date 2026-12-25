import {test,expect,type Page} from "@playwright/test";
import { capture } from "./math-layout-study.ts";
import {writeFile} from "node:fs/promises";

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

test("prose first rail prepares behind each sentence and starts only in clear space",async({page},info)=>{
  const root=page.locator("#argument"),live=root.locator(".underlay");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    for(const [i,id] of ["replace","square"].entries()){
      for(const moment of ["0&hold=read.0.5","0",".56"]){
        await page.goto(url+"?stage=prose&at="+moment+"#"+id);
        await expect(root).toHaveAttribute("data-at",String((i+parseFloat(moment))/2));
        await expect(live).toHaveAttribute("data-present","");
        const state=await root.evaluate((el,id)=>{
          const cue=el.querySelector("#"+id+" .cue")!,box=cue.getBoundingClientRect();
          const rail=el.querySelector('[data-passage="'+id+'"]')!;
          const stage=el.querySelector(".underlay")!;
          const marks=Array.from(stage.querySelectorAll('path[visibility="visible"]'),m=>m.getBoundingClientRect());
          return {clearance:Math.min(...marks.map(r=>r.top))-box.bottom,
            attached:rail.getBoundingClientRect().top-box.bottom,opacity:Number(getComputedStyle(stage).opacity),
            gap:el.querySelector("#square .cue")!.getBoundingClientRect().top-
              el.querySelector("#replace .cue")!.getBoundingClientRect().bottom,
            active:getComputedStyle(rail).getPropertyValue("--rail-ink"),inset:box.left-el.getBoundingClientRect().left};
        },id);
        await page.screenshot({path:info.outputPath(`prose-${width}-${id}-${moment.length}.png`)});
        expect(state.gap).toBeLessThan(120);
        await expect(root.locator("#composition .statement")).toHaveCSS("opacity","1");
        await expect(root.locator("#twice .statement")).toHaveCSS("opacity",String(i));
        await expect(root.locator("#whole .statement")).toHaveCSS("opacity","0");
        expect(state.inset).toBe(0);
        expect(state.attached).toBeGreaterThan(0);
        expect(state.attached).toBeLessThan(10);
        expect(state.active.trim()).toBe("100%");
        if(moment.includes("hold")){
          await expect(root).toHaveAttribute("data-phase","reading");
          expect(state.opacity).toBe(1);
          expect(state.clearance).toBeLessThan(0);
        }else{
          expect(state.clearance).toBeGreaterThan(0);
          expect(state.opacity).toBe(1);
        }
      }
    }
    await root.getByRole("slider").press("PageUp");
    await expect(root).toHaveAttribute("data-at","0.5");
    await page.screenshot({path:info.outputPath("prose-stop-"+width+".png")});
  }
});

test("feathered rail starts each change above the sentence and settles without a shadow",async({page},info)=>{
  const root=page.locator("#argument"),stage=root.locator(".underlay");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    for(const [i,id] of ["replace","square"].entries()){
      for(const p of [.09,.32,.56,.68]){
        await page.goto(url+"?stage=feather&at="+p+"#"+id);
        await expect(root).toHaveAttribute("data-at",String((i+p)/2));
        const pose=await stage.evaluate((el,key)=>{
          const cue=document.querySelector("#"+key+" .cue")!;
          const words=document.createRange();
          words.selectNodeContents(cue);
          const overlap=Array.from(el.querySelectorAll('path[visibility="visible"]')).some(mark=>{
            const r=mark.getBoundingClientRect();
            return Array.from(words.getClientRects()).some(b=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top);
          });
          const cover=getComputedStyle(el,"::after"),z=(e:Element)=>Number(getComputedStyle(e).zIndex);
          return {overlap,front:z(cue)<z(el)&&z(el)<z(document.querySelector("[data-derivation-handle]")!),
            feather:cover.maskImage.includes("radial-gradient")&&cover.opacity==="1",sharp:getComputedStyle(el).filter==="none"};
        },id);
        await page.screenshot({path:info.outputPath("feather-"+width+"-"+id+"-"+Math.round(100*p)+".png")});
        expect(pose.front&&pose.feather&&pose.sharp).toBe(true);
        if(p===.09)expect(pose.overlap).toBe(true);
      }
    }
    await root.getByRole("slider").press("PageUp");
    await expect(root).toHaveAttribute("data-at","0.5");
    expect(await stage.evaluate(el=>getComputedStyle(el,"::after").opacity)).toBe("0");
    await root.getByRole("slider").press("End");
    await expect(stage).toHaveCSS("opacity","0");
    await expect(root.locator("#whole .statement")).toHaveCSS("opacity","1");
  }
});

test("continuous rail keeps the text in front while the same input emerges in two places",async({page},info)=>{
  const root=page.locator("#argument");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    for(const [id,p] of [["replace",.31],["replace",.64],["square",.31],["square",.54],["square",.72]] as const){
      await page.goto(url+"?stage=flow&at="+p+"#"+id);
      await expect(root).toHaveAttribute("data-at",String(((id==="replace"?0:1)+p)/2));
      await expect(root).toHaveAttribute("data-stage","flow");
      const cue=root.locator("#"+id+" .cue");
      await expect(cue).toHaveCSS("background-color","rgba(0, 0, 0, 0)");
      await expect(cue).not.toHaveCSS("text-shadow","none");
      if(p===.31){
        const surface=await cue.evaluate(el=>{
          const r=el.getBoundingClientRect();
          const stage=document.querySelector(".underlay svg")!.getBoundingClientRect();
          return document.elementFromPoint(r.left+r.width/2,stage.top+stage.height/2)?.closest(".cue")===el;
        });
        expect(surface).toBe(true);
      }else if(p>=.64)await expect(root.locator(".underlay")).toHaveCSS("opacity","1");
      await page.screenshot({path:info.outputPath(`flow-${width}-${id}-${Math.round(p*100)}.png`)});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    }
  }
});

test("continuous rail shares a paused crossing and leaves one clean reading at each end",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.setViewportSize({width:360,height:740});
  await page.emulateMedia({colorScheme:"dark"});
  await page.goto(url+"?stage=flow#composition");
  const root=page.locator("#argument"),handle=root.getByRole("slider");
  await expect(root).toHaveAttribute("data-phase","record");
  await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
  await expect(root.locator("#composition .statement")).toHaveCSS("opacity","1");
  await handle.press("PageDown");
  for(let i=0;i<10;i++)await handle.press("ArrowRight");
  await expect(root).toHaveAttribute("data-phase","reading");
  const position=await root.getAttribute("data-travel");
  await page.locator("#options summary").click();
  const link=await page.locator("#permalink").getAttribute("href");
  expect(new URL(link!).searchParams.get("hold")).toMatch(/^read\./);
  await page.goto(link!);
  await expect(root).toHaveAttribute("data-phase","reading");
  expect(Number(await root.getAttribute("data-travel"))).toBeCloseTo(Number(position),8);
  await page.screenshot({path:info.outputPath("flow-dark.png")});
  await handle.press("End");
  await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
  await expect(root.locator("#whole .statement")).toHaveCSS("opacity","1");
  await page.emulateMedia({forcedColors:"active"});
  await expect(root).toHaveAttribute("data-stage","under");
  await page.emulateMedia({forcedColors:"none",reducedMotion:"reduce"});
  await expect(root.locator(".underlay")).toBeHidden();
  await expect(root.locator(".statement math")).toHaveCount(3);
  await page.emulateMedia({media:"print",reducedMotion:"no-preference"});
  await expect(root.locator(".underlay")).toBeHidden();
  for(const record of await root.locator(".statement").all())await expect(record).toHaveCSS("opacity","1");
  await page.emulateMedia({media:"screen"});
  await expect(root).toHaveAttribute("data-live","");
  expect(errors).toEqual([]);
});

test("lifted crossing changes the equation as the sentence passes behind the working ink",async({page},info)=>{
  const root=page.locator("#argument");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    for(const [section,p] of [["replace",.57],["replace",.64],["square",.52]] as const){
      await page.goto(url+"?stage=lift&at="+p+"#"+section);
      await expect(root).toHaveAttribute("data-at",String(((section==="replace"?0:1)+p)/2));
      await page.evaluate(()=>document.fonts.ready);
      await expect(root).toHaveAttribute("data-phase","changing");
      await expect(root.locator(".underlay")).toHaveCSS("opacity","1");
      const overlap=await root.evaluate((e,id)=>{
        const words=document.createRange();
        words.selectNodeContents(e.querySelector("#"+id+" .cue")!);
        const stage=e.querySelector(".underlay")!;
        const veil=getComputedStyle(stage,"::after");
        const overText=Array.from(stage.querySelectorAll('path[visibility="visible"]')).some(mark=>{
          const r=mark.getBoundingClientRect();
          return Array.from(words.getClientRects()).some(b=>b.left<r.right&&b.right>r.left&&b.top<r.bottom&&b.bottom>r.top);
        });
        return {overText,veiled:veil.maskImage!=="none"&&veil.opacity==="1",
          overflow:document.documentElement.scrollWidth-innerWidth};
      },section);
      await page.screenshot({path:info.outputPath(`lift-${width}-${Math.round(p*100)}.png`)});
      expect.soft(overlap.overText).toBe(true);
      expect.soft(overlap.veiled).toBe(true);
      expect.soft(overlap.overflow).toBeLessThanOrEqual(1);
    }
  }
});

test("lifted crossing leaves the prose operable and a docked equation still when changing views",async({page})=>{
  await page.setViewportSize({width:970,height:820});
  await page.goto(url+"?stage=lift&at=.52#square");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.76");
  await root.locator("#square .condition-link").focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#why")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-visit="scope"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(root).toHaveAttribute("data-at","0.76");
  await page.setViewportSize({width:375,height:710});
  await root.getByRole("slider").press("PageUp");
  await expect(root).toHaveAttribute("data-phase","record");
  await page.locator("#options summary").click();
  await page.locator("#distance-0").selectOption("Generous");
  await page.locator("#stage").selectOption("under");
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await expect(root).toHaveAttribute("data-at","0.5");
  await expect(root).toHaveAttribute("data-phase","record");
  const distance=await root.evaluate(el=>{
    const r=el.querySelector("#twice")!.getBoundingClientRect();
    return r.top+r.height/2-parseFloat(getComputedStyle(el).getPropertyValue("--reading-line"));
  });
  expect(Math.abs(distance)).toBeLessThan(1);
  // Scrolling away releases the explicit stop. A change of view here
  // must not drag the reader back from the introduction or exercises.
  for(const [stage,at] of [["lift","0"],["under","1"]] as const){
    await page.evaluate(start=>scrollTo(0,start?0:document.body.scrollHeight),at==="0");
    await expect(root).toHaveAttribute("data-at",at);
    await page.locator("#stage").selectOption(stage);
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    if(at==="0")expect(await page.evaluate(()=>scrollY)).toBe(0);
    else await expect(root).not.toBeInViewport();
  }
});

for(const stage of ["under","lift"])test("working copy and permanent record hand off once, reverse and survive a new measure · "+stage,async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.setViewportSize({width:940,height:820});
  await page.goto(url+(stage==="lift"?"?stage=lift":""));
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-phase",/./);
  await expect(root.locator(".underlay")).toHaveAttribute("aria-hidden","true");
  await expect(root.locator("math")).toHaveCount(3);
  const dock=async(i:number,offset:number)=>root.evaluate(async(el,{i,offset})=>{
    const paper=el.querySelectorAll<HTMLElement>("[data-state]")[i]!;
    const band=parseFloat((el as HTMLElement).style.getPropertyValue("--reading-line"));
    const r=paper.getBoundingClientRect();
    scrollBy(0,r.top+r.height/2-band-offset);
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const marks=(scope:Element)=>Array.from(scope.querySelectorAll("path"))
      .filter(p=>getComputedStyle(p).visibility!=="hidden"&&getComputedStyle(p).opacity!=="0")
      .map(p=>{const b=p.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}).sort((a,b)=>a[0]!-b[0]!);
    const live=el.querySelector(".underlay")!;
    return {live:Number(getComputedStyle(live).opacity),paper:Number(getComputedStyle(paper.querySelector(".statement")!).opacity),
      shadow:getComputedStyle(live,"::before").content,
      marks:marks(live),reference:marks(paper)};
  },{i,offset});
  for(const i of [0,1,2,1,0]){
    const stop=await dock(i,0);
    expect([stop.live,stop.paper]).toEqual([0,1]);
    expect(stop.shadow).toBe("none");
    for(const dy of (i===0?[-1]:i===2?[1]:[1,-1])){
      const edge=await dock(i,dy);
      expect([edge.live,edge.paper]).toEqual([1,0]);
      expect(edge.marks).toHaveLength(edge.reference.length);
      edge.marks.forEach((m,j)=>m.forEach((n,k)=>expect(Math.abs(n-edge.reference[j]![k]!+(k===1?dy:0))).toBeLessThan(.6)));
    }
  }
  const launch=await frame(page,0,.59);
  await expect(root.locator("#composition .statement")).toHaveCSS("opacity","1");
  await page.screenshot({path:info.outputPath("branch.png")});
  const pose=()=>root.locator(".underlay path[visibility=visible]").evaluateAll(ms=>ms.map(m=>m.getAttribute("transform")));
  const before=await pose();
  await frame(page,1,.56);
  await page.screenshot({path:info.outputPath("admit.png")});
  expect((await frame(page,0,.59)).at).toBe(launch.at);
  expect(await pose()).toEqual(before);
  await page.setViewportSize({width:360,height:690});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  expect(Number(await root.getAttribute("data-at"))).toBeCloseTo(launch.at,8);
  expect(await pose()).toEqual(before);
  await page.emulateMedia({media:"print"});
  await expect(root.locator(".underlay")).toBeHidden();
  for(const record of await root.locator(".statement").all())await expect(record).toHaveCSS("opacity","1");
  await page.emulateMedia({media:"screen"});
  await expect(root).toHaveAttribute("data-live","");
  expect(errors).toEqual([]);
});

test("layout studio loads both styles on the running Vite server",async({page})=>{
  const failures:string[]=[];
  page.on("response",response=>{
    if(response.status()>=400)failures.push(response.status()+" "+response.url());
  });
  page.on("pageerror",error=>failures.push(error.message));
  await page.goto(url+"?stage=prose#composition");
  expect(failures).toEqual([]);
  await expect(page.locator("vite-error-overlay")).toHaveCount(0);
  await expect(page.locator("#studio")).toHaveCSS("position","fixed");
  await expect(page.locator("#argument")).toHaveCSS("--voice",/\S/);
  await page.locator("#tune").click();
  await expect(page.locator("#desk")).toBeVisible();
});

test("layout studio tunes centered lines, shares a held pose and retains landed ink",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  const root=page.locator("#argument"),desk=page.locator("#desk");
  for(const width of [1280,375]){
    await page.setViewportSize({width,height:width===375?812:870});
    await page.goto(url+"?stage=prose#twice");
    await expect(root).toHaveAttribute("data-at","0.5");
    await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
    await expect(root.locator("#twice .statement")).toHaveCSS("opacity","1");
    const center=()=>root.evaluate(el=>{
      const box=(s:string)=>el.querySelector(s)!.getBoundingClientRect();
      const mid=box("#twice svg");
      return mid.top+mid.bottom-box("#replace .cue").bottom-box("#square .cue").top;
    });
    expect(Math.abs(await center())).toBeLessThan(.2);
    await page.locator("#tune").click();
    await page.locator("#t-above").press("ArrowRight");
    await expect(page.locator("#t-below")).toHaveValue("1.15");
    await desk.locator('[data-freeze="1"]').click();
    await expect(root).toHaveAttribute("data-phase","reading");
    await page.screenshot({path:info.outputPath("desk-"+width+".png")});
    await desk.locator("#palette").selectOption({label:"Burgundy"});
    await desk.locator('[data-save="A"]').click();
    await desk.locator("#reset-all").click();
    await desk.locator('[data-load="A"]').click();
    await expect(desk.locator("#palette")).toHaveValue("Burgundy");
    await desk.locator("#guides").click();
    await desk.locator('[data-freeze="2"]').click();
    await expect(root).toHaveAttribute("data-phase","changing");
    await expect(root.locator("#twice .statement")).toHaveCSS("opacity","1");
    await expect(root.locator("#whole .statement")).toHaveCSS("opacity","0");
    await page.keyboard.press("h");
    await expect(desk).toBeHidden();
    await page.keyboard.press("h");
    await expect(desk).toBeVisible();
    await desk.locator('[data-freeze="3"]').click();
    await expect(root).toHaveAttribute("data-phase","hold");
    await desk.locator("#close-desk").click();
    await page.locator("#options summary").click();
    const link=await page.locator("#permalink").getAttribute("href");
    expect(link).toContain("layout=");
    await page.goto(link!);
    await expect(root).toHaveAttribute("data-phase","hold");
    await expect(desk.locator("#palette")).toHaveValue("Burgundy");
    await root.getByRole("slider").press("End");
    await expect(root.locator("#whole .statement")).toHaveCSS("opacity","1");
    await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
    expect(Math.abs(await center())).toBeLessThan(.2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath("landed-"+width+".png")});
  }
  expect(errors).toEqual([]);
});

test("prose landing matches the stationary glyphs before the copy releases",async({page})=>{
  const root=page.locator("#argument");
  for(const stage of ["prose","lit"])for(const [width,id,record] of [[1040,"replace","twice"],[375,"square","whole"]] as const){
    await page.setViewportSize({width,height:780});
    const layout=encodeURIComponent(JSON.stringify({offset:.4,scale:1.65,above:.4,stroke:.2}));
    const at=stage==="lit"?"0.999999":"1&hold=4.0.999";
    await page.goto(url+"?stage="+stage+"&layout="+layout+"&at="+at+"#"+id);
    await expect(root).toHaveAttribute("data-phase",stage==="lit"?"changing":"hold");
    const delta=await root.evaluate((root,id)=>{
      const marks=(selector:string)=>Array.from(root.querySelectorAll(selector),m=>{
        const {x,y,width,height}=m.getBoundingClientRect();
        return {x,y,width,height};
      }).sort((a,b)=>a.x-b.x);
      const live=marks('.underlay path[visibility="visible"]'),end=marks("#"+id+" path");
      if(!live.length||live.length!==end.length)return Infinity;
      return Math.max(...live.flatMap((a,i)=>{
        const b=end[i]!;
        return [a.x-b.x,a.y-b.y,a.width-b.width,a.height-b.height].map(Math.abs);
      }));
    },record);
    expect(delta).toBeLessThan(.15);
  }
});

test("quiet layout studio keeps the arrow on a continuous line with three true midpoints",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const root=page.locator("#argument"),pointer=root.getByRole("slider");
  for(const width of [1080,375]){
    // A same-fragment navigation can preserve the manually scrubbed pose.
    await page.goto("about:blank");
    await page.setViewportSize({width,height:width===375?810:880});
    await page.goto(url+"?stage=quiet#composition");
    await expect(root).toHaveAttribute("data-stage","quiet");
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
    await page.evaluate(()=>document.fonts.ready);
    await expect(root).toHaveAttribute("data-phase","record");
    const sample=()=>root.evaluate(el=>{
      const box=(s:string)=>el.querySelector(s)!.getBoundingClientRect();
      const rail=box(".energy-derivation-rail"),handle=box("[data-derivation-handle]");
      const cue=box("#replace .cue"),next=box("#square .cue");
      const point=handle.top+handle.height/2;
      const pairs=[[rail.top,cue.top],[cue.bottom,next.top],[next.bottom,rail.bottom]];
      const centers=Array.from(el.querySelectorAll("[data-state] svg"),svg=>{
        const b=svg.getBoundingClientRect();return b.top+b.height/2;
      });
      const style=getComputedStyle(el.querySelector("#replace .spoken")!);
      return {errors:pairs.map(([a,b],i)=>Math.abs((a!+b!)/2-centers[i]!)),
        x:handle.left-rail.left+handle.width/2,
        y:point-rail.top,remaining:rail.bottom-point,
        start:point-cue.top,end:point-cue.bottom,mid:point-centers[1]!,
        font:style.fontFamily,weight:style.fontWeight,color:style.color,
        textLeft:box("#replace .spoken").left,arrow:getComputedStyle(el.querySelector("[data-derivation-handle] span")!).clipPath,
        stroke:style.webkitTextStrokeWidth};
    });
    const first=await sample();
    expect(Math.max(...first.errors)).toBeLessThan(.3);
    expect(first.font).toContain("LM Roman");
    expect(first.arrow).toContain("polygon");
    await pointer.press("Home");
    expect(Math.abs((await sample()).y)).toBeLessThan(.6);
    await pointer.press("ArrowRight");
    const read=await sample();
    expect(Math.abs(read.start)).toBeLessThan(.6);
    expect(read.x).toBe(first.x);
    expect(read.textLeft).toBe(first.textLeft);
    expect(read.color).not.toBe(first.color);
    expect(read.weight).toBe(first.weight);
    expect(read.stroke).toBe(first.stroke);
    await pointer.press("ArrowRight");
    expect(Math.abs((await sample()).end)).toBeLessThan(.6);
    await expect(root).toHaveAttribute("data-at","0");
    await pointer.press("Shift+ArrowRight");
    expect(Number(await root.getAttribute("data-at"))).toBeGreaterThan(0);
    await pointer.press("ArrowDown");
    expect(Math.abs((await sample()).mid)).toBeLessThan(.6);
    await expect(root.locator("#twice .statement")).toHaveCSS("opacity","1");
    await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
    await page.screenshot({path:info.outputPath("center-"+width+".png")});
    await root.locator("#replace .spoken").first().click();
    expect(Math.abs((await sample()).start)).toBeLessThan(.6);
    await page.locator("#tune").click();
    await page.locator('[data-freeze="1"]').click();
    await page.locator("#close-desk").click();
    await page.screenshot({path:info.outputPath("cross-"+width+".png")});
    expect((await sample()).x).toBe(first.x);
    await pointer.press("End");
    expect(Math.abs((await sample()).remaining)).toBeLessThan(.6);
    await expect(root.locator("#whole .statement")).toHaveCSS("opacity","1");
    await page.screenshot({path:info.outputPath("rest-"+width+".png")});
    await pointer.press("ArrowUp");
    await expect(root).toHaveAttribute("data-phase","record");
    await pointer.press("ArrowLeft");
    await expect(root).toHaveAttribute("data-at","0.5");
    await page.emulateMedia({media:"print"});
    await expect(pointer).toBeHidden();
    await page.emulateMedia({media:"screen"});
    await expect(pointer).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("quiet layout studio follows native scroll, drag, the final pause and reverse",async({page})=>{
  await page.setViewportSize({width:1060,height:810});
  await page.goto(url+"?stage=quiet&rate=2#composition");
  const root=page.locator("#argument"),pointer=root.getByRole("slider");
  await expect(root).toHaveAttribute("data-phase","record");
  const step=()=>root.evaluate(el=>Number(el.getAttribute("data-at")));
  const travel=()=>root.evaluate(el=>Number(el.getAttribute("data-travel")));
  for(const [i,id] of ["replace","square"].entries()){
    for(const offset of [-2,2]){
      await page.evaluate(({id,offset})=>{
        const line=parseFloat(getComputedStyle(document.querySelector("#argument")!).getPropertyValue("--reading-line"));
        scrollBy(0,document.querySelector("#"+id+" .cue")!.getBoundingClientRect().bottom-line+offset);
      },{id,offset});
      await expect(root).toHaveAttribute("data-phase",offset<0?"reading":"changing");
      if(offset<0)expect(await step()).toBe(i/2);
      else expect(await step()).toBeGreaterThan(i/2);
    }
  }
  const last=await page.locator("#whole").boundingBox();
  const h=(await pointer.boundingBox())!;
  const x=h.x+h.width/2;
  await page.mouse.move(x,h.y+h.height/2);
  await page.mouse.down();
  await page.mouse.move(x,last!.y+last!.height/2+3,{steps:5});
  await page.mouse.up();
  await expect(root).toHaveAttribute("data-phase","record");
  await page.locator("#play").click();
  await expect(root).toHaveAttribute("data-phase","rest");
  await expect(root).toHaveAttribute("data-playing","false");
  expect(await travel()).toBe(1);
  await page.locator("#reverse").click();
  await expect.poll(step).toBeLessThan(.95);
  await page.locator("#reverse").click();
  const stopped=await step();
  await page.locator("#options summary").click();
  await page.locator("#stage").selectOption("prose");
  await expect(root).toHaveAttribute("data-stage","prose");
  await page.locator("#stage").selectOption("quiet");
  await expect(root).toHaveAttribute("data-stage","quiet");
  await expect.poll(step).toBeCloseTo(stopped,5);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(pointer).toBeHidden();
  await expect(root.locator(".statement math")).toHaveCount(3);
});

test("illuminated layout studio joins each sentence to its rail and runs to the next trigger",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const root=page.locator("#argument"),pointer=root.getByRole("slider");
  const position=()=>root.evaluate(el=>Number(el.getAttribute("data-at")));
  for(const width of [1080,375]){
    await page.setViewportSize({width,height:width===375?815:880});
    await page.goto(url+"?stage=lit&at=0&hold=read.0.5#replace");
    await expect(root).toHaveAttribute("data-phase","reading");
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
    await expect(pointer).toHaveCSS("opacity","0");
    const sample=()=>root.evaluate(el=>{
      const box=(s:string)=>el.querySelector(s)!.getBoundingClientRect();
      const css=(s:string)=>getComputedStyle(el.querySelector(s)!);
      const cue=box("#replace .cue"),rail=box('[data-passage="replace"]');
      const next=box("#square .cue");
      // Resolve color-mix() and rgb() through the same sRGB serialization.
      const paint=document.createElement("canvas").getContext("2d")!;
      const ink=(s:string)=>{
        paint.fillStyle=css(s).color;
        paint.fillRect(0,0,1,1);
        return Array.from(paint.getImageData(0,0,1,1).data);
      };
      return {color:ink("#replace .spoken"),quiet:ink("#square .spoken"),
        above:rail.top-cue.bottom,below:next.top-rail.bottom,inset:rail.left-cue.left,
        lit:css('[data-passage="replace"]').getPropertyValue("--rail-ink"),
        unlit:css('[data-passage="square"]').getPropertyValue("--rail-ink"),
        lines:el.querySelectorAll("#replace .veil-line").length,wrap:cue.height,
        next:next.top,height:rail.height,
        y:box("[data-derivation-handle]").top+box("[data-derivation-handle]").height/2};
    });
    const state=await sample();
    await page.screenshot({path:info.outputPath("lit-cross-"+width+".png")});
    expect(state.color).toEqual([255,255,255,255]);
    expect(Math.max(...state.quiet.slice(0,3))).toBeLessThan(160);
    expect(state.lit.trim()).toBe("100%");
    expect(state.unlit.trim()).toBe("0%");
    expect(state.inset).toBeGreaterThan(10);
    expect(state.lines).toBeGreaterThan(1);
    expect(state.above).toBeGreaterThan(0);
    expect(state.below).toBeGreaterThan(0);
    await page.locator("#tune").click();
    await page.locator("#paper").selectOption("light");
    await page.screenshot({path:info.outputPath("lit-controls-"+width+".png")});
    await page.locator("#separation").selectOption({label:"Blur only"});
    await expect(page.locator("#t-strength")).toHaveValue("0");
    await page.locator("#separation").selectOption({label:"Blur and feather"});
    await page.locator("#close-desk").click();
    await page.screenshot({path:info.outputPath("lit-paper-"+width+".png")});
    const paper=await sample();
    expect(paper.color).toEqual([8,10,16,255]);
    expect(paper.wrap).toBe(state.wrap);
    await pointer.press("ArrowRight");
    const start=await sample();
    expect(await position()).toBe(0);
    await page.evaluate(d=>scrollBy(0,d),Math.round((start.next-start.y)*.65));
    await expect.poll(position).toBeGreaterThan(.27);
    expect(await position()).toBeLessThan(.39);
    await expect(pointer).toHaveCSS("opacity","1");
    await expect(root.locator("#twice .statement")).toHaveCSS("opacity","0");
    await page.screenshot({path:info.outputPath("lit-motion-"+width+".png")});
    const middle=await sample();
    await page.evaluate(d=>scrollBy(0,d),middle.next-middle.y+2);
    await expect(root).toHaveAttribute("data-move-index","1");
    await expect(pointer).toHaveCSS("opacity","0");
    await expect(root.locator("#twice .statement")).toHaveCSS("opacity","1");
    expect((await sample()).unlit.trim()).toBe("100%");
    await pointer.press("End");
    await expect(root.locator("#whole .statement")).toHaveCSS("opacity","1");
    await expect(root.locator(".underlay")).toHaveCSS("opacity","0");
    await pointer.press("Shift+ArrowUp");
    expect(await position()).toBeLessThan(1);
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("stationary layout studio holds one equation above short instructions and can swap layers",async({page},info)=>{
  const root=page.locator("#argument"),pointer=root.getByRole("slider");
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const width of [1080,375]){
    await page.setViewportSize({width,height:width===375?815:880});
    await page.goto(url+"?stage=anticipate#replace");
    await expect(root).toHaveAttribute("data-phase","reading");
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
    const sample=()=>root.evaluate(el=>{
      const svg=el.querySelector(".underlay svg")!.getBoundingClientRect();
      const cue=el.querySelector("#replace .cue")!.getBoundingClientRect();
      const marks=Array.from(el.querySelectorAll('.underlay path[visibility="visible"]'),m=>m.getBoundingClientRect());
      return {baseline:svg.y,below:cue.top-svg.bottom,left:Math.min(...marks.map(r=>r.left))-cue.left,
        right:Math.max(...marks.map(r=>r.right)),center:cue.top+cue.height/2-svg.top-svg.height/2,
        layer:Number(getComputedStyle(el.querySelector(".underlay")!).zIndex),
        position:Number(el.getAttribute("data-at"))};
    });
    const read=await sample();
    await page.screenshot({path:info.outputPath("fixed-read-"+width+".png")});
    expect(read.below).toBeGreaterThan(10);
    expect(read.layer).toBeGreaterThan(2);
    await expect(root.locator("#replace .cue")).toHaveText("Use the same input twice.",{useInnerText:true});
    await expect(root.locator('[data-passage="replace"]')).toHaveCSS("box-shadow","none");
    await page.evaluate(d=>scrollBy(0,d),read.center);
    await expect.poll(async()=>(await sample()).position).toBeGreaterThan(0);
    await page.screenshot({path:info.outputPath("fixed-cross-"+width+".png")});
    await expect(pointer).toHaveCSS("opacity","0");
    await page.locator("#tune").click();
    await page.locator('[data-freeze="2"]').click();
    await page.locator("#close-desk").click();
    await page.screenshot({path:info.outputPath("fixed-split-"+width+".png")});
    const moving=await sample();
    const handle=(await pointer.boundingBox())!;
    await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);
    await page.mouse.down();
    await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2+24,{steps:4});
    await page.mouse.up();
    await expect.poll(async()=>(await sample()).position).toBeGreaterThan(moving.position);
    expect(Math.abs((await sample()).baseline-read.baseline)).toBeLessThan(1.1);
    await pointer.press("End");
    await page.screenshot({path:info.outputPath("fixed-end-"+width+".png")});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    for(const state of [moving,await sample()]){
      expect(Math.abs(state.baseline-read.baseline)).toBeLessThan(1.1);
      expect(Math.abs(state.left-read.left)).toBeLessThan(1.5);
      expect(state.right).toBeLessThan(width);
    }
    for(const node of await root.locator(".statement").all())await expect(node).toHaveCSS("opacity","0");
    await pointer.press("Shift+ArrowUp");
    expect((await sample()).position).toBeLessThan(1);
    await page.locator("#reverse").click();
    await expect.poll(async()=>(await sample()).position).toBeLessThan(.94);
    await page.locator("#reverse").click();
    expect(Math.abs((await sample()).baseline-read.baseline)).toBeLessThan(1.1);
    await page.locator("#options summary").click();
    for(const layer of ["front","back"]){
      await page.locator("#stage").selectOption(layer);
      await expect(root).toHaveAttribute("data-plane",layer);
      expect((await sample()).layer).toBe(layer==="front"?3:1);
    }
    await page.locator("#motion").selectOption("paper");
    await expect(root.locator(".underlay")).toBeHidden();
    for(const node of await root.locator(".statement").all())await expect(node).toBeVisible();
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("fixed line layout studio clocks just the overlap and holds the result in whitespace",async({page},info)=>{
  const root=page.locator("#argument"),line=root.getByRole("slider");
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const width of [1080,375]){
    await page.setViewportSize({width,height:width===375?815:880});
    await page.goto(url+"?stage=line&steps=contact&layout="+encodeURIComponent(JSON.stringify({size:28,height:6.2}))+"&at=0#replace");
    await expect(root).toHaveAttribute("data-plane","line");
    await page.evaluate(()=>document.fonts.ready);
    await expect(page.locator("vite-error-overlay")).toHaveCount(0);
    await expect(root.locator(".energy-derivation-rail")).toBeHidden();
    await expect(line.locator("span")).toHaveCSS("width","1px");
    await expect(root.locator("#replace .cue")).toHaveCSS("font-size",width===375?"24px":"28px");
    const sample=()=>root.evaluate(el=>{
      const box=(s:string)=>el.querySelector(s)!.getBoundingClientRect();
      const bar=box('[role="slider"] span'),cue=box("#replace .cue"),next=box("#square .cue");
      return {top:bar.top,bottom:bar.bottom,baseline:box(".underlay svg").top,entry:cue.top-bar.bottom,
        exit:cue.bottom-bar.top,next:next.top-bar.bottom,at:Number(el.getAttribute("data-at"))};
    });
    const seek=async(pixels:number)=>{
      await page.evaluate(async dy=>{
        scrollBy(0,dy);
        await new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
      },pixels);
      return sample();
    };
    const start=await sample();
    await page.screenshot({path:info.outputPath("line-contact-"+width+".png")});
    expect(Math.abs(start.entry)).toBeLessThan(1);
    expect(start.at).toBe(0);
    const half=await seek(start.exit/2);
    await page.screenshot({path:info.outputPath("line-middle-"+width+".png")});
    expect(half.at).toBeCloseTo(.25,2);
    const finish=await seek(Math.ceil(half.exit));
    await page.screenshot({path:info.outputPath("line-clear-"+width+".png")});
    expect(finish.at).toBe(.5);
    expect(finish.next).toBeGreaterThan(5);
    const rest=await seek(Math.floor(finish.next*.6));
    expect(rest.at).toBe(.5);
    const reverse=await seek((rest.entry+rest.exit)/2);
    expect(reverse.at).toBeCloseTo(.25,2);
    for(const pose of [half,finish,rest,reverse]){
      expect(Math.abs(pose.baseline-start.baseline)).toBeLessThan(1.1);
      expect(Math.abs(pose.top-start.top)).toBeLessThan(1.1);
      expect(Math.abs(pose.bottom-start.bottom)).toBeLessThan(1.1);
    }
    await line.press("End");
    expect((await sample()).at).toBe(1);
    await page.goto(url+"?stage=line&steps=contact&marker=fill&layout="+encodeURIComponent(JSON.stringify({size:24,padding:.9}))+"&at=.5#square");
    await expect(root).toHaveAttribute("data-at","0.75");
    await expect(line.locator("span")).toHaveCSS("background-image",/linear-gradient/);
    const wrapped=await sample();
    expect(wrapped.bottom-wrapped.top).toBeGreaterThan(start.bottom-start.top);
    const second=await root.locator("#square .cue").boundingBox();
    if(width===375)expect(second!.height).toBeGreaterThan(60);
    expect(Math.abs(wrapped.next+(wrapped.bottom-wrapped.top+second!.height)/2)).toBeLessThan(1);
    await page.screenshot({path:info.outputPath("line-wrapped-"+width+".png")});
    await page.locator("#options summary").click();
    await page.locator("#marker").selectOption("point");
    await expect(root).toHaveAttribute("data-marker","point");
    await page.locator("#options summary").click();
    await line.press("ArrowRight");
    expect((await sample()).at).toBe(1);
    await line.press("ArrowLeft");
    expect((await sample()).at).toBe(.5);
    const grip=(await line.boundingBox())!;
    const x=grip.x+grip.width/2,y=grip.y+grip.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+30,{steps:3});
    await page.mouse.up();
    const dragged=await sample();
    // One pixel of drag advances exactly one pixel even when the stage
    // moves the document, which fires a second scroll event.
    expect(dragged.at).toBeCloseTo(.5+.5*30/(wrapped.bottom-wrapped.top+second!.height),4);
    expect(Math.abs(dragged.next+30)).toBeLessThan(1);
    expect(Math.abs(dragged.top-wrapped.top)).toBeLessThan(1);
    await page.locator("#play").click();
    await expect.poll(async()=>(await sample()).at).toBeGreaterThan(dragged.at+.025);
    await page.locator("#reverse").click();
    await expect.poll(async()=>(await sample()).at).toBeLessThan(dragged.at);
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("depth layout studio raises only the two bound inputs and keeps their addresses",async({page},info)=>{
  await page.setViewportSize({width:1100,height:880});
  await page.goto(url+"?stage=line&steps=contact&depth=selective&layout="+encodeURIComponent(JSON.stringify({size:28}))+"&at=.64#replace");
  const root=page.locator("#argument"),work=root.locator(".underlay");
  await expect(root).toHaveAttribute("data-at","0.32");
  await expect(root.locator("#replace .cue")).toHaveCSS("font-size","28px");
  const raised=work.locator(".flight");
  await expect(raised).toHaveCount(2);
  const addresses=()=>work.locator('path[data-address]').evaluateAll(nodes=>nodes.map(m=>m.getAttribute("data-address")).sort());
  const original=await addresses();
  expect(new Set(original).size).toBe(original.length);
  for(const which of [1,0]){
    const x=raised.locator('path[data-part="call.'+which+'"][data-symbol="x"]');
    await x.click();
    await expect(page.locator('dialog .role')).toContainText(which?"after the plus":"under the square");
    await page.keyboard.press("Escape");
    await expect(root).toHaveAttribute("data-at","0.32");
    await page.keyboard.press("Escape");
  }
  await page.goto(url+"?stage=line&depth=selective&at=.5#square");
  await expect(root).toHaveAttribute("data-at","0.75");
  await page.locator("#tune").click();
  const depth=page.locator("#depth");
  for(const mode of ["selective","whole","above","behind","selective"]){
    await depth.selectOption(mode);
    await expect(root).toHaveAttribute("data-depth",mode);
    await expect(raised).toHaveCount(mode==="selective"?2:mode==="behind"?0:1);
    expect(await addresses()).toEqual(original);
    const join=work.locator('path[data-part="join"][visibility="visible"]');
    expect(await join.evaluate(m=>!!m.closest(".flight"))).toBe(mode==="above"||mode==="whole");
    await expect(root).toHaveAttribute("data-at","0.75");
    await page.screenshot({path:info.outputPath("depth-"+mode+".png")});
  }
  for(const [label,family] of [["Latin Modern 17","LM Display"],["CMU Bright","CMU Bright"],["STIX Two Text","STIX Two"],["Source Serif 4 Light","Source Serif 4"],["Montserrat Light","Montserrat Light"]] as const){
    await page.locator("#typeface").selectOption({label});
    await expect(root.locator("#replace .cue")).toHaveCSS("font-family",new RegExp(family));
    expect(await page.evaluate(async name=>(await document.fonts.load('28px "'+name+'"')).length,family)).toBeGreaterThan(0);
  }
  await page.locator("#close-desk").click();
  await root.getByRole("slider").press("End");
  await expect(raised).toHaveCount(0);
  expect(await addresses()).toEqual(original);
});

test("action layout studio keeps the proof behind expandable steps and preserves the playhead",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  for(const width of [1080,375]){
    await page.setViewportSize({width,height:815});
    await page.goto(url+"?stage=line&steps=actions&at=0&hold=read.0.55#replace");
    const root=page.locator("#argument"),stage=root.locator(".underlay"),line=root.getByRole("slider");
    await expect(root).toHaveAttribute("data-depth","behind");
    await page.evaluate(()=>document.fonts.ready);
    const button=root.getByRole("button",{name:"Use twice",exact:true});
    await expect(button).toHaveCSS("font-size","17.5px");
    await expect(stage).toHaveCSS("font-size","27px");
    await expect(stage).toHaveCSS("color",/234.*203.*153|0\.9176/);
    const edge=()=>stage.locator('path[visibility="visible"]').evaluateAll(nodes=>Math.min(...nodes.map(n=>n.getBoundingClientRect().left)));
    const start=await edge();
    expect(start-(await line.locator("span").boundingBox())!.x).toBeCloseTo(20,0);
    await page.screenshot({path:info.outputPath("actions-read-"+width+".png")});
    const labelTop=(await button.boundingBox())!.y;
    await button.click();
    await expect(root.locator("#replace .action-detail")).toBeVisible();
    await expect(root.locator("#replace .cue")).toHaveCSS("font-size","20px");
    await page.screenshot({path:info.outputPath("actions-expanded-"+width+".png")});
    expect(Math.abs((await button.boundingBox())!.y-labelTop)).toBeLessThan(1.1);
    await button.click();
    await line.press("ArrowRight");
    await expect(root).toHaveAttribute("data-at","0");
    await line.press("ArrowRight");
    await expect(root).toHaveAttribute("data-at","0.5");
    expect(Math.abs(await edge()-start)).toBeLessThan(1);
    await page.screenshot({path:info.outputPath("actions-result-"+width+".png")});
    await page.goto(url+"?stage=line&steps=actions&at=.6#square");
    await expect(root).toHaveAttribute("data-at","0.8");
    await expect(stage.locator(".flight")).toHaveCount(0);
    await page.screenshot({path:info.outputPath("actions-transform-"+width+".png")});
    await root.locator("#square .action").click();
    await expect(root.locator("#why")).toBeVisible();
    await page.locator("#options summary").click();
    await expect(page.locator("#permalink")).toHaveAttribute("href",/steps=square/);
    const saved=await page.locator("#permalink").getAttribute("href");
    for(const mode of ["continuous","explained","actions"]){
      await page.locator("#steps").selectOption(mode);
      await expect(root).toHaveAttribute("data-steps",mode);
      await expect(page.locator("#permalink")).toHaveAttribute("href",new RegExp("steps="+mode));
      await expect(root).toHaveAttribute("data-at","0.8");
      await expect(root.locator(".action:visible")).toHaveCount(mode==="continuous"?0:2);
      await expect(root.locator(".action-detail:visible")).toHaveCount(mode==="explained"?2:0);
    }
    await page.locator("#options summary").click();
    await line.press("End");
    await expect(root).toHaveAttribute("data-at","1");
    expect(Math.abs(await edge()-start)).toBeLessThan(1);
    await page.goto(saved!);
    await expect(root.locator("#why")).toBeVisible();
    await expect(root).toHaveAttribute("data-at","0.8");
    await page.locator("#reverse").click();
    await expect.poll(async()=>Number(await root.getAttribute("data-at"))).toBeLessThan(.78);
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("enclosing layout studio keeps its canvas color before scripts and fonts arrive",async({page},info)=>{
  await page.emulateMedia({colorScheme:"light"});
  await page.setViewportSize({width:1280,height:850});
  for(const [theme,expected] of [["Midnight","rgb(16, 21, 34)"],["Graphite","rgb(23, 25, 30)"],["Paper","rgb(250, 248, 243)"]] as const){
    let release!:()=>void;
    const pending=new Promise<void>(resolve=>{release=resolve;});
    await page.route("**/*",async route=>{
      const req=route.request();
      if(req.url().includes("/passage/entry.ts")||req.resourceType()==="font")await pending;
      await route.continue();
    });
    const params=theme==="Midnight"?"":theme==="Paper"?"&theme=Paper":"&layout="+encodeURIComponent(JSON.stringify({theme}));
    const canvas=()=>page.locator("html").evaluate(el=>getComputedStyle(el).backgroundColor);
    let cold:string,measure:number;
    try{
      await page.goto(url+"?stage=rails"+params+"#composition",{waitUntil:"commit"});
      await expect(page.locator("#reading h1")).toBeVisible();
      await expect(page.locator("#studio")).toHaveCount(0);
      cold=await canvas();
      measure=(await page.locator("#reading").boundingBox())!.width;
      // Playwright's screenshot waits for the fonts that we intentionally hold.
      const cdp=await page.context().newCDPSession(page);
      const frame=await cdp.send("Page.captureScreenshot");
      await writeFile(info.outputPath(theme+"-cold.png"),frame.data,"base64");
      await cdp.detach();
    }finally{release();}
    await expect(page.locator("#argument")).toHaveAttribute("data-live","");
    await page.evaluate(()=>document.fonts.ready);
    await page.unrouteAll({behavior:"wait"});
    await page.screenshot({path:info.outputPath(theme+"-ready.png")});
    expect(cold).toBe(expected);
    expect(await canvas()).toBe(expected);
    expect((await page.locator("#reading").boundingBox())!.width).toBeCloseTo(measure);
  }
});

test("enclosing layout studio uses the math family and stable line weights down to the graph ticks",async({page},info)=>{
  // Computed font-family can name a font the browser never actually used.
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  for(const [width,theme] of [[390,"Midnight"],[1280,"Paper"]] as const){
    await page.setViewportSize({width,height:844});
    await page.goto(url+"?stage=rails&scroll=long&theme="+theme+"#check");
    const plots=page.locator("#check .pair-graphs");
    await expect(page.locator("#argument")).toHaveAttribute("data-live","");
    await page.evaluate(()=>document.fonts.ready);
    await plots.evaluate(el=>el.scrollIntoView({block:"center"}));
    await page.screenshot({path:info.outputPath(theme+"-plots.png")});
    await page.locator("#try-tools").click();
    await expect(page.locator("#argument-value")).toBeFocused();
    const {root}=await cdp.send("DOM.getDocument");
    for(const selector of ["#play","#title","#tune","#check h2","#check figcaption","#check .tick","#check .caption","#check .listing .keyword"]){
      const {nodeId}=await cdp.send("DOM.querySelector",{nodeId:root.nodeId,selector});
      expect(nodeId,selector).toBeTruthy();
      const {fonts}=await cdp.send("CSS.getPlatformFontsForNode",{nodeId});
      expect.soft(fonts.map(f=>f.familyName),selector).toEqual([expect.stringMatching(/Latin Modern|LM Roman/i)]);
    }
    const size=await page.locator("#play").evaluate(el=>getComputedStyle(el).fontSize);
    for(const selector of ["#tune","#check .tick","#check .listing","#argument-value"]){
      await expect(page.locator(selector).first()).toHaveCSS("font-size",size);
    }
    const curve=plots.locator(".curve").first();
    await expect(curve).toHaveCSS("vector-effect","non-scaling-stroke");
    await expect(plots.locator(".follow").first()).toHaveCSS("vector-effect","none");
    const metrics=()=>page.evaluate(()=>{
      const style=(selector:string)=>getComputedStyle(document.querySelector(selector)!);
      return {
        type:parseFloat(style(".intro").getPropertyValue("-webkit-text-stroke-width")),
        cue:parseFloat(style(".cue .spoken").getPropertyValue("-webkit-text-stroke-width")),
        math:parseFloat(style("#definitions path").strokeWidth),
        stage:parseFloat(style(".underlay path").strokeWidth),
        curve:parseFloat(style(".pair-graphs .curve").strokeWidth),
        axis:parseFloat(style(".pair-graphs .axes path").strokeWidth),
      };
    });
    const before=await metrics();
    if(theme==="Paper")expect(before.type).toBeGreaterThan(0);
    else expect(before.type).toBe(0);
    expect(before.curve).toBeLessThan(1.5);
    expect(before.axis).toBeLessThan(before.curve);
    const box=await plots.boundingBox();
    await page.evaluate(()=>document.documentElement.style.setProperty("--ink-grade",".4px"));
    const after=await metrics();
    expect(after.type).toBeCloseTo(.4);
    for(const key of ["cue","math","stage","curve","axis"] as const)
      expect(after[key]-before[key],key).toBeCloseTo(after.type-before.type);
    expect(await plots.boundingBox()).toEqual(box);
    await page.evaluate(()=>document.documentElement.style.removeProperty("--ink-grade"));
    await page.locator("#tune").click();
    await page.screenshot({path:info.outputPath(theme+"-controls.png")});
    expect(await page.locator("#desk").evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await cdp.detach();
});

test("enclosing layout studio keeps the same occurrence and reading size across themes",async({page},info)=>{
  const root=page.locator("#argument"),cue=root.locator("#replace .cue"),stage=root.locator(".underlay");
  const noOverflow=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto(url+"?stage=rails");
    await expect(root).toHaveAttribute("data-live","");
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:info.outputPath("opening-"+width+".png")});
    await expect(page.locator("#reading nav")).toBeHidden();
    await expect(page.locator("#tune")).toBeHidden();
    await expect(page.locator("#check .trace")).toBeHidden();
    await expect(page.locator(".intro")).toHaveCSS("font-size","20px");
    await expect(page.locator("#title")).toHaveCSS("font-size","25px");
    await expect(stage).toHaveCSS("font-size","23px");
    await page.keyboard.press("Tab");
    await expect(page.locator("#show-tools")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#play")).toBeFocused();
    await expect(cue).toHaveCSS("line-height","35px");
    await expect(cue).toHaveCSS("letter-spacing","0.5px");
    await expect(cue).toHaveCSS("font-family",/LM Roman/);
    await expect(page.locator("#definitions")).toHaveCSS("color",await page.locator(".intro").evaluate(el=>getComputedStyle(el).color));
    await noOverflow();
    await page.locator("#tune").click();
    await page.locator("#typeface").selectOption({label:"Source Serif 4 Light"});
    await page.locator("#math-tone").selectOption({label:"Periwinkle"});
    await page.locator("#close-desk").click();
    await expect(cue).toHaveCSS("font-family",/Source Serif 4/);
    await expect(page.locator("#definitions")).toHaveCSS("color","rgb(169, 184, 255)");
    await page.screenshot({path:info.outputPath("source-"+width+".png")});
    await page.goto(url+"?stage=rails&at=.64#replace");
    await expect(root).toHaveAttribute("data-at","0.32");
    const original=await stage.locator("svg").elementHandle();
    const pos=await cue.boundingBox();
    await page.keyboard.press("h");
    await expect(page.locator("#tune")).toBeVisible();
    for(const name of ["Midnight","Paper","Graphite"]){
      await page.locator("#tune").click();
      await page.locator("#manuscript").selectOption(name);
      await expect(page.locator("#math-tone")).toHaveValue("Text color");
      await page.locator("#close-desk").click();
      await expect(root).toHaveAttribute("data-at","0.32");
      await expect.poll(async()=>Math.abs((await cue.boundingBox())!.y-pos!.y)).toBeLessThan(1.1);
      expect(await original!.evaluate(el=>el===document.querySelector(".underlay svg"))).toBe(true);
      await page.screenshot({path:info.outputPath(name+"-split-"+width+".png")});
    }
    await page.locator("#inspect").click();
    await expect(page.locator("dialog[open] .inspect")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(root).toHaveAttribute("data-at","0.32");
    await page.locator("#tune").click();
    await page.locator("#reading-size").selectOption({label:"Large · 32"});
    await page.locator("#close-desk").click();
    await expect(cue).toHaveCSS("font-size","32px");
    await expect(root).toHaveAttribute("data-at","0.32");
    await noOverflow();
    await page.screenshot({path:info.outputPath("large-"+width+".png")});
    await page.locator("#options summary").click();
    await noOverflow();
    const choices=page.locator("#options .choices");
    expect((await choices.boundingBox())!.width).toBeGreaterThan(280);
    const saved=await page.locator("#permalink").getAttribute("href");
    await page.goto(saved!);
    await expect(root).toHaveAttribute("data-at","0.32");
    await expect(page.locator("html")).toHaveAttribute("data-manuscript","Graphite");
    await expect(cue).toHaveCSS("font-size","32px");
    await page.keyboard.press("h");
    await page.locator("#fold").click();
    await expect(cue).toBeHidden();
    await page.locator("#fold").click();
    await expect(cue).toBeVisible();
    await page.locator("#conditions table").evaluate(el=>el.scrollIntoView({block:"center"}));
    expect(await page.locator("#conditions :is(th,td)").evaluateAll(cells=>cells.every(c=>c.scrollWidth<=c.clientWidth+1))).toBe(true);
    await page.locator("#conditions .comparison-table").evaluate(el=>el.scrollLeft=el.scrollWidth);
    await noOverflow();
    await page.screenshot({path:info.outputPath("table-"+width+".png")});
    await page.keyboard.press("h");
    await expect(page.locator("#tune")).toBeHidden();
    await page.keyboard.press("h");
    await expect(page.locator("#tune")).toBeVisible();
  }
});

test("enclosing layout studio opens directly on the foreground sentence",async({page},info)=>{
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    await page.goto(url+"?stage=rails&scroll=long&at=0&hold=read.0.77#square");
    // Native fragment scroll and the restored hold can both show the
    // same settled equation. Wait for the reader's post-load seek.
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
    const root=page.locator("#argument"),cue=root.locator("#square .cue");
    await expect(root).toHaveAttribute("data-at","0.5");
    await expect(root).toHaveAttribute("data-move-index","1");
    await page.evaluate(()=>document.fonts.ready);
    const line=cue.locator(".veil-line").first();
    await expect(line).toBeVisible();
    expect(await line.evaluate(el=>getComputedStyle(el,"::before").backdropFilter)).toBe("none");
    const prose=(await cue.boundingBox())!,stage=(await root.locator(".underlay svg").boundingBox())!;
    expect(stage.y+stage.height/2).toBeGreaterThan(prose.y);
    expect(stage.y+stage.height/2).toBeLessThan(prose.y+prose.height);
    await page.screenshot({path:info.outputPath("overlap-"+width+".png")});
    await root.getByRole("slider").press("End");
    await expect(root).toHaveAttribute("data-at","1");
    await page.locator('#conditions a[href="#square"]').click();
    await expect(root).toHaveAttribute("data-at","0.5");
    await page.evaluate(async()=>{await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
    expect((await cue.boundingBox())!.y).toBeCloseTo(prose.y,0);
    await page.goto("about:blank");
  }
});

test("enclosing layout studio keeps tools hidden through idle reading, text clicks and scrolling",async({page})=>{
  await page.goto(url+"?stage=rails");
  const nav=page.locator("#reading nav");
  await expect(page.locator("#argument")).toHaveAttribute("data-live","");
  await expect(nav).toBeHidden();
  await page.waitForTimeout(5500);
  await expect(nav).toBeHidden();
  await page.locator(".intro").click();
  await expect(nav).toBeHidden();
  await page.locator("#argument").click({position:{x:6,y:7}});
  await page.mouse.wheel(0,160);
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await page.keyboard.press("h");
  await expect(nav).toBeVisible();
  await page.keyboard.press("h");
  await expect(nav).toBeHidden();
});

test("enclosing layout studio leaves gestures and the selected instant intact on touch",async({browser})=>{
  const page=await browser.newPage({hasTouch:true,viewport:{width:375,height:815}});
  try{
    await page.goto(url+"?stage=rails");
    const root=page.locator("#argument"),tools=page.locator("#reading nav");
    await page.locator(".intro").tap();
    await expect(tools).toBeHidden();
    await page.goto(url+"?stage=rails&at=.6#replace");
    await expect(root).toHaveAttribute("data-at","0.3");
    await page.evaluate(()=>document.fonts.ready);
    const cue=root.locator("#replace .cue");
    const top=(await cue.boundingBox())!.y;
    await expect(root.locator("#twice .statement[data-covered]")).toHaveCSS("pointer-events","none");
    for(const visible of [true,false]){
      await page.touchscreen.tap(340,Math.round(top+90));
      await expect(tools).toBeVisible({visible});
      await expect(root).toHaveAttribute("data-at","0.3");
      expect((await cue.boundingBox())!.y).toBeCloseTo(top,0);
    }
    await cue.tap({position:{x:8,y:15}});
    await expect(root).toHaveAttribute("data-at","0");
    await expect(tools).toBeHidden();
  }finally{await page.close();}
});

test("enclosing layout studio respects static reading, print and leaving the experiment",async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce",colorScheme:"light"});
  await page.goto(url+"?stage=rails&theme=Midnight");
  await expect(page.locator("#motion")).toHaveValue("paper");
  await expect(page.locator(".underlay")).toBeHidden();
  await expect(page.locator("html")).toHaveCSS("background-color","rgb(16, 21, 34)");
  await page.emulateMedia({media:"print"});
  await expect(page.locator("html")).toHaveCSS("background-color","rgb(255, 255, 255)");
  await expect(page.locator("#reading nav")).toBeHidden();
  for(const row of await page.locator("[data-state]").all())await expect(row).toBeVisible();
  await page.emulateMedia({media:"screen",reducedMotion:"no-preference",colorScheme:"light"});
  await page.locator("#options summary").click();
  await page.locator("#motion").selectOption("live");
  await page.locator("#stage").selectOption("under");
  await expect(page.locator("html")).not.toHaveAttribute("data-manuscript");
  await expect(page.locator("html")).toHaveCSS("background-color","rgb(252, 251, 248)");
  await page.locator("#stage").selectOption("rails");
  await expect(page.locator("html")).toHaveAttribute("data-manuscript","Midnight");
  await page.emulateMedia({forcedColors:"active"});
  await expect(page.locator("html")).not.toHaveAttribute("data-manuscript");
});

test("enclosing layout studio keeps the working surface while prose and rails pass",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  for(const width of [1080,375]){
    await page.setViewportSize({width,height:815});
    await page.goto(url+"?stage=rails&at=.6#replace");
    const root=page.locator("#argument"),stage=root.locator(".underlay"),slider=root.getByRole("slider");
    await expect(root).toHaveAttribute("data-at","0.3");
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:info.outputPath("enclosed-"+width+".png")});
    await expect(root.locator(".action:visible,.flight")).toHaveCount(0);
    await expect(root.locator(".cue").first()).toHaveText("Use the same input twice.",{useInnerText:true});
    await expect(stage).toHaveCSS("z-index","0");
    await expect(stage.locator("canvas")).toHaveCount(0);
    const rail=root.locator('[data-passage="replace"]');
    const bar=(await rail.boundingBox())!,above=(await root.locator("#replace .cue").boundingBox())!,below=(await root.locator("#square .cue").boundingBox())!;
    expect(bar.y-above.y-above.height).toBeCloseTo(9,0);
    expect(below.y-bar.y-bar.height).toBeCloseTo(9,0);
    const owner=await stage.locator("svg").elementHandle();
    const baseline=(await stage.locator("svg").boundingBox())!.y;
    const x=bar.x+bar.width/2,y=bar.y+bar.height/2;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+16,{steps:3});
    await page.mouse.up();
    expect(Number(await root.getAttribute("data-at"))).toBeGreaterThan(.3);
    await slider.press("ArrowDown");
    await expect(root).toHaveAttribute("data-at","0.5");
    await page.screenshot({path:info.outputPath("rest-"+width+".png")});
    await root.evaluate(el=>{
      const center=(selector:string)=>{
        const box=el.querySelector(selector)!.getBoundingClientRect();
        return box.top+box.height/2;
      };
      scrollBy(0,center("#square .cue")-center(".underlay svg"));
    });
    await expect.poll(async()=>Number(await root.getAttribute("data-move-index"))).toBe(1);
    await expect(root).toHaveAttribute("data-at","0.5");
    await page.screenshot({path:info.outputPath("cross-"+width+".png")});
    expect(Math.abs((await stage.locator("svg").boundingBox())!.y-baseline)).toBeLessThan(1.1);
    await page.keyboard.press("h");
    await page.locator("#options summary").click();
    await page.locator("#rail").selectOption("none");
    await page.locator("#options summary").click();
    await expect(rail).toBeHidden();
    await slider.press("End");
    await expect(root).toHaveAttribute("data-at","1");
    expect(await owner!.evaluate(el=>el.isConnected)).toBe(true);
    await page.screenshot({path:info.outputPath("without-"+width+".png")});
    await page.locator("#tune").click();
    await expect(page.locator("#depth")).toBeHidden();
    for(const [theme,color] of [["Observatory","16, 23, 31"],["Violet","20, 20, 33"],["Graphite","23, 25, 30"],["Midnight","16, 21, 34"]] as const){
      await page.locator("#manuscript").selectOption(theme);
      await expect(page.locator("html")).toHaveCSS("background-color","rgb("+color+")");
      await expect(root).toHaveAttribute("data-at","1");
    }
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("enclosing layout studio shares a single WebGL view through both operations",async({page},info)=>{
  await page.goto(url+"?stage=rails&tracking=webgl&at=.64#replace");
  const root=page.locator("#argument"),slider=root.getByRole("slider"),canvas=root.locator("canvas");
  await expect(root).toHaveAttribute("data-at","0.32");
  await expect(canvas).toHaveCount(1);
  const first=await canvas.elementHandle();
  await page.screenshot({path:info.outputPath("tracking.png")});
  await slider.press("End");
  await expect(root).toHaveAttribute("data-at","1");
  await page.screenshot({path:info.outputPath("tracking-result.png")});
  await page.keyboard.press("h");
  await page.locator("#options summary").click();
  await page.locator("#rail").selectOption("none");
  await page.locator("#options summary").click();
  await expect(root.locator(".energy-derivation-rail")).toBeHidden();
  await slider.press("Home");
  await expect(root).toHaveAttribute("data-at","0");
  expect(await first!.evaluate(el=>el===document.querySelector(".underlay canvas"))).toBe(true);
  const active=()=>page.evaluate(async path=>(await import(path)).inspectKpWebglContextLeasePool(document).active,
    "/src/rendering/webgl-context-lease-pool.ts");
  expect(await active()).toBe(1);
  await canvas.evaluate((el:HTMLCanvasElement)=>{
    const loss=el.getContext("webgl2")!.getExtension("WEBGL_lose_context")!;
    el.addEventListener("webglcontextlost",()=>setTimeout(()=>loss.restoreContext(),80),{once:true});
    loss.loseContext();
  });
  await expect.poll(()=>active()).toBe(1);
  await expect(canvas).toBeVisible();
  await page.locator("#tune").click();
  await page.locator("#tracking").selectOption("off");
  await expect(canvas).toHaveCount(0);
  expect(await active()).toBe(0);
  await page.locator("#tracking").selectOption("webgl");
  await expect(canvas).toHaveCount(1);
  expect(await active()).toBe(1);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  expect(await active()).toBe(0);
});
