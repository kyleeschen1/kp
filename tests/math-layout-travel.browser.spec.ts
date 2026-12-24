import {test,expect,type Page} from "@playwright/test";

const path="/experiments/math-layout/passage.html";
const tick=(page:Page)=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const position=async(page:Page)=>Number(await page.locator("#argument").getAttribute("data-at"));
const open=async(page:Page,url=path+"?at=0.5#replace")=>{
  await page.setViewportSize({width:940,height:810});
  await page.goto(url);
  await expect(page.locator("#argument")).toHaveAttribute("data-phase","changing");
  await tick(page);
};

test("direct grip, native takeover, keyboard and exact link seek the same paper",async({page},info)=>{
  await open(page);
  const handle=page.getByRole("slider",{name:/Inspect/});
  expect(await position(page)).toBe(.25);
  const h=(await handle.boundingBox())!;
  const x=h.x+h.width/2,y=h.y+h.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y+65,{steps:8});
  await expect(page.locator("#argument")).toHaveAttribute("data-derivation-dragging","true");
  await page.mouse.up();
  await tick(page);
  const after=await position(page);
  expect(after).toBeGreaterThan(.32);
  await page.evaluate(()=>scrollBy(0,2));
  await tick(page);
  expect(await position(page)).toBeGreaterThan(after);
  expect(await position(page)).toBeLessThan(after+.01);
  await page.screenshot({path:info.outputPath("grip.png")});
  await handle.press("Home");
  expect(await position(page)).toBe(0);
  await handle.press("PageDown");
  expect(await position(page)).toBe(.5);
  await handle.press("End");
  expect(await position(page)).toBe(1);
  await handle.press("PageUp");
  expect(await position(page)).toBe(.5);
  await handle.press("ArrowLeft");
  await expect(page.locator("#argument")).toHaveAttribute("data-phase","hold");
  await page.locator("#options summary").click();
  const href=await page.locator("#permalink").getAttribute("href");
  await page.goto(href!);
  await expect(page.locator("#argument")).toHaveAttribute("data-phase","hold");
  await expect(handle).toHaveAttribute("aria-valuetext",/Step 1/);
});

test("continuous rail keeps both sentences close around the middle equation",async({page},info)=>{
  const root=page.locator("#argument");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    const measure=async(distance="")=>{
      const settings=distance?"&distance-0="+distance+"&distance-1="+distance:"";
      await page.goto(path+"?stage=flow"+settings+"#twice");
      await expect(root).toHaveAttribute("data-at","0.5");
      await page.evaluate(()=>document.fonts.ready);
      await tick(page);
      const gap=await root.evaluate(el=>{
        const box=(selector:string)=>el.querySelector(selector)!.getBoundingClientRect();
        const before=box("#replace .cue"),after=box("#square .cue"),stage=box(".underlay svg");
        const nav=document.querySelector("nav")!.getBoundingClientRect();
        return {size:after.top-before.bottom,above:stage.top-before.bottom,below:after.top-stage.bottom,
          visible:before.top>=nav.bottom&&after.bottom<=innerHeight};
      });
      await page.screenshot({path:info.outputPath(`flow-spacing-${width}-${distance||"default"}.png`)});
      expect(gap.visible).toBe(true);
      expect(gap.above).toBeGreaterThan(0);
      expect(gap.below).toBeGreaterThan(0);
      return gap.size;
    };
    const original=await measure("Generous"),regular=await measure(),short=await measure("Short");
    expect(regular).toBeLessThan(original/2);
    expect(short).toBeLessThan(regular);
    await info.attach("Sentence spacing at "+width,{body:JSON.stringify({original,regular,short}),contentType:"application/json"});
    for(const distance of ["Regular","Short"]){
      for(const p of [.54,.6,.64]){
        await page.goto(path+"?stage=flow&distance-0="+distance+"&at="+p+"#replace");
        await expect(root).toHaveAttribute("data-at",String(p/2));
        const clearance=await root.evaluate(el=>{
          const cue=el.querySelector("#replace .cue")!.getBoundingClientRect();
          const marks=el.querySelectorAll('.underlay path[data-part="call.1"][visibility=visible]');
          return marks.length?Math.min(...Array.from(marks,m=>m.getBoundingClientRect().top))-cue.bottom:0;
        });
        expect(clearance).toBeGreaterThan(0);
        if(p===.6)await page.screenshot({path:info.outputPath(`flow-rise-${width}-${distance}.png`)});
      }
    }
  }
});

test("continuous rail starts at the lower edge, leads the sentence and reverses the handoff",async({page},info)=>{
  const root=page.locator("#argument");
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    // Reflow and repeat navigation are separate ways to revisit this stop.
    if(width===375){
      await tick(page);
      await expect(root).toHaveAttribute("data-at","0.5");
    }
    await page.goto(path+"?stage=flow#twice");
    await tick(page);
    await expect(root).toHaveAttribute("data-at","0.5");
    // Sample the same parts of the handoff even when the rail is shorter
    // or a line wraps. The sentence enters at the lower edge, and the
    // interval ends when the final statement reaches the reading line.
    const span=await root.evaluate(el=>{
      const top=el.querySelector("#square .cue")!.getBoundingClientRect().top;
      const rect=el.querySelector("#whole")!.getBoundingClientRect(),style=getComputedStyle(el);
      return rect.top+rect.height/2-top+parseFloat(style.getPropertyValue("--stage-bottom"))-
        parseFloat(style.getPropertyValue("--reading-line"));
    });
    const pass=async(px:number)=>{
      await root.evaluate((el,dy)=>{
        const edge=parseFloat(getComputedStyle(el).getPropertyValue("--stage-bottom"));
        scrollBy(0,el.querySelector("#square .cue")!.getBoundingClientRect().top-edge+dy);
      },px);
      await tick(page);
      return root.evaluate(el=>["replace","square"].map(id=>{
        const cue=el.querySelector("#"+id+" .cue")!;
        const line=el.querySelector('[data-passage="'+id+'"]')!;
        return {rail:Number(getComputedStyle(line).opacity),
          text:parseFloat(getComputedStyle(cue).getPropertyValue("--reading-ink"))/100};
      }));
    };
    expect(await pass(-4)).toEqual([{text:1,rail:1},{text:0,rail:0}]);
    const early=await pass(span*.015);
    expect(early[1]!.rail).toBeGreaterThan(0);
    expect(early[1]!.text).toBe(0);
    const half=await pass(span*.08);
    for(const key of ["rail","text"] as const){
      expect(half[0]![key]+half[1]![key]).toBeCloseTo(1,5);
      expect(half[1]![key]).toBeGreaterThan(0);
      expect(half[0]![key]).toBeGreaterThan(0);
    }
    await page.screenshot({path:info.outputPath("flow-exchange-"+width+".png")});
    expect(await pass(span*.21)).toEqual([{text:0,rail:0},{text:1,rail:1}]);
    await expect(root).toHaveAttribute("data-at","0.5");
    expect(await pass(span*.08)).toEqual(half);
    expect(await pass(span*.015)).toEqual(early);
  }
});

test("continuous rail passes the printed middle line through a steady working equation",async({page},info)=>{
  await page.setViewportSize({width:960,height:845});
  await page.goto(path+"?stage=flow#twice");
  const root=page.locator("#argument"),grip=root.getByRole("slider");
  await expect(root).toHaveAttribute("data-at","0.5");
  const live=root.locator(".underlay");
  const x=live.locator('path[visibility=visible][data-symbol="x"]').first();
  const first=await x.elementHandle();
  const read=async()=>{
    await expect(live).toHaveCSS("opacity","1");
    await expect(root).toHaveAttribute("data-at","0.5");
    return first!.evaluate(el=>el.getBoundingClientRect().top);
  };
  const anchor=await read();
  await expect(root.locator("#twice .statement")).toHaveCSS("opacity","0");
  await page.screenshot({path:info.outputPath("flow-meeting.png")});
  const samples=[];
  for(const count of [-5,15,-10]){
    for(let i=0;i<Math.abs(count);i++){
      await grip.press(count>0?"ArrowRight":"ArrowLeft");
      samples.push(await read());
    }
    await page.screenshot({path:info.outputPath("flow-hold-"+count+".png")});
  }
  expect(Math.max(...samples.map(y=>Math.abs(anchor-y)))).toBeLessThan(.08);
});

test("lifted crossing spends more of each rail on the operation and retraces native scroll",async({page})=>{
  const root=page.locator("#argument");
  async function sample(dy:number){
    await page.evaluate(delta=>scrollBy(0,delta),dy);
    await tick(page);
    await expect(root).toHaveAttribute("data-phase","changing");
    return {top:await page.evaluate(()=>scrollY),at:await position(page)};
  }
  for(const width of [980,375]){
    await page.setViewportSize({width,height:width===980?880:755});
    for(const [i,id] of ["replace","square"].entries()){
      async function distance(stage:string){
        await page.goto(path+"?stage="+stage+"&at=.5#"+id);
        await expect(root).toHaveAttribute("data-at",String((i+.5)/2));
        const a=await sample(-32),b=await sample(64);
        expect(await sample(-64)).toEqual(a);
        const total=await root.evaluate((el,index)=>{
          const centers=Array.from(el.querySelectorAll("[data-state]"),paper=>{
            const r=paper.getBoundingClientRect();
            return r.top+r.height/2;
          });
          return Math.round(centers[index+1]!-centers[index]!);
        },i);
        // Between the holds each operation spans half of the linear proof clock.
        const active=Math.round((b.top-a.top)*.5/(b.at-a.at));
        console.log(`${width}px · ${id} · ${stage} · ${active}px active of ${total}px`);
        return {active,total};
      }
      const under=await distance("under"),lift=await distance("lift");
      expect(lift.active).toBeGreaterThan(under.active);
      expect(lift.active/lift.total).toBeGreaterThan(under.active/under.total);
    }
  }
});

test("lifted crossing keeps the same split through a drag, change of depth, link and resize",async({page},info)=>{
  await open(page,path+"?stage=lift&at=.64#replace");
  const root=page.locator("#argument");
  const grip=page.getByRole("slider",{name:/Inspect/});
  const h=(await grip.boundingBox())!;
  const x=h.x+h.width/2,y=h.y+h.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y-32,{steps:4});
  await page.mouse.up();
  await tick(page);
  const split=await position(page);
  expect(split).toBeLessThan(.32);
  expect(split).toBeGreaterThan(.25);
  const mask=()=>root.locator(".underlay").evaluate(el=>getComputedStyle(el,"::after").maskImage);
  const before=await mask();
  await page.locator("#options summary").click();
  for(const stage of ["under","lift"]){
    await page.locator("#stage").selectOption(stage);
    await tick(page);
    expect(await position(page)).toBe(split);
    expect(await mask()).toBe(stage==="under"?"none":before);
  }
  const link=await page.locator("#permalink").getAttribute("href");
  expect(new URL(link!).searchParams.get("stage")).toBe("lift");
  await page.goto(link!);
  await expect(root).toHaveAttribute("data-at",String(split));
  await page.setViewportSize({width:350,height:730});
  await page.addStyleTag({content:"html{font-size:20px}"});
  await page.emulateMedia({colorScheme:"dark"});
  await tick(page);
  await expect(root).toHaveAttribute("data-at",String(split));
  await page.screenshot({path:info.outputPath("lift-enlarged.png")});
  await page.emulateMedia({forcedColors:"active"});
  await expect(root).toHaveAttribute("data-stage","under");
  await expect(page.locator("#stage")).toBeDisabled();
  await page.emulateMedia({forcedColors:"none",reducedMotion:"reduce"});
  await expect(root.locator(".underlay")).toBeHidden();
  await expect(root.locator(".statement math")).toHaveCount(3);
});

for(const stage of ["under","lift","flow","feather","prose"])test("length and pace stay independent, backward play stops on a wheel with no pending replay · "+stage,async({page},info)=>{
  await open(page,path+"?stage="+stage+"&at=.43#square");
  const root=page.locator("#argument");
  const getLength=async(id:string)=>(await page.locator("#"+id+" .travel").boundingBox())!.height;
  const initial=await getLength("square");
  await page.locator("#options summary").click();
  await page.locator("#distance-0").selectOption("Short");
  await page.locator("#distance-1").selectOption("Generous");
  await page.locator("#rate").selectOption("2");
  await tick(page);
  expect(await position(page)).toBe(.715);
  expect(await getLength("replace")).toBeLessThan(initial);
  expect(await getLength("square")).toBeGreaterThan(initial);
  const link=await page.locator("#permalink").getAttribute("href");
  await page.screenshot({path:info.outputPath("reading.png")});
  await page.goto(link!);
  await expect(root).toHaveAttribute("data-at","0.715");
  await page.locator("#reverse").click();
  await expect.poll(()=>position(page)).toBeLessThan(.64);
  await page.mouse.wheel(0,-8);
  await expect(root).toHaveAttribute("data-playing","false");
  await tick(page);
  const stopped=await position(page);
  await tick(page);
  expect(await position(page)).toBe(stopped);
  await page.locator("#play").click();
  await expect.poll(()=>position(page)).toBeGreaterThan(stopped);
  await expect(root).toHaveAttribute("data-playing","false");
  expect(await position(page)).toBe(1);
});
