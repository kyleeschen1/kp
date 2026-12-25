import {test,expect,type Page} from "@playwright/test";

const reader="/experiments/math-layout/passage.html?stage=rails";
const article=reader+"&scroll=";
const modes=["native","hybrid","resistance"] as const;
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
  });
}
const value=(page:Page)=>page.locator("#argument").evaluate(el=>Number(el.getAttribute("data-at"))*2);
const move=(page:Page,delta:number)=>page.evaluate(dy=>scrollBy(0,dy),delta);

test("hybrid layout studio keeps the bookmarked move while tuning and restores explicit long rails",async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(reader+"&at=.625#square");
  const root=page.locator("#argument"),menu=page.locator("#options summary");
  await expect(root).toHaveAttribute("data-scroll","hybrid");
  await expect(root).toHaveAttribute("data-at","0.8125");
  await page.keyboard.press("h");
  await menu.click();
  await expect(page.locator("#inertia")).toHaveValue("55");
  await expect(page.locator("#response")).toHaveValue("adaptive");
  await expect(page.locator("#timing")).toHaveValue("moves");
  await page.locator("#hybrid-settings").scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath("hybrid-settings.png")});
  const cue=root.locator("#square .cue");
  const y=(await cue.boundingBox())!.y;
  for(const [id,option] of [["inertia","85"],["response","fixed"],["timing","uniform"]] as const){
    await page.locator("#"+id).selectOption(option);
    await settle(page);
    await expect(root).toHaveAttribute("data-at","0.8125");
  }
  expect(Math.abs((await cue.boundingBox())!.y-y)).toBeGreaterThan(1);
  const link=async()=>new URL((await page.locator("#permalink").getAttribute("href"))!);
  const saved=await link();
  await page.locator("#scroll-mode").selectOption("long");
  await settle(page);
  await expect(page.locator("#hybrid-settings")).toBeHidden();
  const long=await link();
  expect(long.searchParams.get("scroll")).toBe("long");
  for(const key of ["response","timing","inertia"])expect(long.searchParams.has(key)).toBe(false);
  await page.goto("about:blank");
  await page.goto(long.href);
  await settle(page);
  await expect(root).not.toHaveAttribute("data-scroll",/.+/);
  await expect(root).toHaveAttribute("data-at","0.8125");
  await page.goto(saved.href);
  await settle(page);
  await expect(root).toHaveAttribute("data-at","0.8125");
  await expect(page.locator("#inertia")).toHaveValue("85");
  await expect(page.locator("#response")).toHaveValue("fixed");
  await expect(page.locator("#timing")).toHaveValue("uniform");
});

test("hybrid layout studio applies no inertia to direct drag even at 120 ms",async({page})=>{
  await page.goto(reader+"&inertia=120&response=fixed&at=.5#replace");
  await settle(page);
  const rail=page.locator('#argument [data-passage="replace"]');
  const box=(await rail.boundingBox())!,x=box.x+box.width/2,y=box.y+box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y+10);
  const forward=await value(page);
  expect(forward).toBeGreaterThan(.5);
  await page.mouse.move(x,y+5);
  const reverse=await value(page);
  expect(reverse).toBeLessThan(forward);
  await page.mouse.up();
  await settle(page);
  expect(await value(page)).toBe(reverse);
});

test("compact layout studio stops triggered motion during inspection and resumes from the visible pose",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(article+"native&at=0#replace");
  const root=page.locator("#argument");
  await settle(page);
  await page.mouse.move(320,410);
  await page.mouse.wheel(0,35);
  await expect.poll(()=>value(page)).toBeGreaterThan(.03);
  await page.keyboard.press("Escape");
  await settle(page);
  const paused=await value(page);
  expect(paused).toBeLessThan(.8);
  await page.keyboard.press("h");
  await settle(page);
  expect(await value(page)).toBeCloseTo(paused,8);
  await page.locator("#options summary").click();
  const link=await page.locator("#permalink").getAttribute("href");
  expect(Number(new URL(link!).searchParams.get("at"))).toBeCloseTo(paused,8);
  await page.locator("#options summary").click();
  await page.mouse.wheel(0,5);
  await expect.poll(()=>value(page)).toBeGreaterThan(paused+.02);
  await expect.poll(()=>value(page)).toBe(1);
  await page.mouse.wheel(0,-6);
  await expect.poll(()=>value(page)).toBeLessThan(.99);
  await root.getByRole("slider").press("End");
  await settle(page);
  expect(await value(page)).toBe(2);
});

test("compact layout studio changes clocks at the same instant and reopens a resisted link",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(article+"native&timing=uniform&at=.625#square");
  const root=page.locator("#argument");
  await expect(root).toHaveAttribute("data-at","0.8125");
  await page.keyboard.press("h");
  await page.locator("#options summary").click();
  const point=async()=>root.locator("#square .cue").evaluate(el=>el.getBoundingClientRect().top);
  const y=await point();
  for(const mode of ["resistance","hybrid","native","resistance"]){
    await page.locator("#scroll-mode").selectOption(mode);
    await settle(page);
    await expect(root).toHaveAttribute("data-at","0.8125");
    expect(Math.abs(await point()-y)).toBeLessThan(1.1);
  }
  const link=await page.locator("#permalink").getAttribute("href");
  expect(new URL(link!).searchParams.get("scroll")).toBe("resistance");
  await page.goto("about:blank");
  await page.goto(link!);
  await settle(page);
  await expect(root).toHaveAttribute("data-at","0.8125");
  await page.setViewportSize({width:1280,height:844});
  await settle(page);
  await expect(root).toHaveAttribute("data-at","0.8125");
  await root.getByRole("slider").press("Home");
  await page.keyboard.press("h");
  await page.locator("#options summary").click();
  await page.locator('.topics a[href="#check"]').click();
  await settle(page);
  await expect(root).toHaveAttribute("data-at","1");
  const heading=await page.locator("#check h2").boundingBox();
  expect(heading!.y).toBeGreaterThan(50);
  expect(heading!.y).toBeLessThan(160);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(root).not.toHaveAttribute("data-live","");
  await expect(page.locator("#example")).toHaveCSS("translate","none");
  await expect(root.locator(".underlay")).toBeHidden();
  await expect(page.locator("#twice .statement")).toBeVisible();
});

test("compact layout studio keeps the same short rails, Paper grades and terminal result",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",error=>errors.push(error.message));
  for(const width of [390,1280]){
    await page.setViewportSize({width,height:844});
    const lengths=[];
    for(const mode of modes){
      await page.goto(article+mode+"&theme=Paper");
      const root=page.locator("#argument");
      await expect(root).toHaveAttribute("data-live","");
      await settle(page);
      await page.screenshot({path:info.outputPath(mode+"-start-"+width+".png")});
      const sizes=await page.evaluate(()=>{
        const box=(sel:string)=>document.querySelector(sel)!.getBoundingClientRect();
        const style=(sel:string)=>getComputedStyle(document.querySelector(sel)!);
        const last=box('[data-passage="square"]');
        return {last:last.height,mid:box('[data-passage="replace"]').height,
          tail:last.bottom-(box("#whole").top+box("#whole").height/2),clear:box("#check h2").top-last.bottom,
          prose:style(".intro").getPropertyValue("-webkit-text-stroke-width"),
          math:style(".underlay path").strokeWidth,plot:style(".curve").strokeWidth};
      });
      console.log(width,mode,sizes);
      lengths.push(sizes.mid);
      expect(sizes.mid).toBeLessThan(165);
      expect(sizes.tail).toBeGreaterThan(12);
      expect(sizes.tail).toBeLessThan(40);
      expect(sizes.clear).toBeGreaterThan(10);
      expect(sizes.prose).toBe("0.55px");
      expect(sizes.math).toBe("0.45px");
      expect(sizes.plot).toBe("1.26px");
      await root.getByRole("slider").press("End");
      await settle(page);
      await expect(root).toHaveAttribute("data-at","1");
      await page.screenshot({path:info.outputPath(mode+"-end-"+width+".png")});
    }
    expect(new Set(lengths).size).toBe(1);
  }
  expect(errors).toEqual([]);
});

for(const mode of modes)test("compact layout studio follows native scroll, reverse, drag and fast jumps · "+mode,async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(article+mode+"&at=.5#replace");
  const root=page.locator("#argument"),cue=root.locator("#replace .cue"),slider=root.getByRole("slider");
  await expect(root).toHaveAttribute("data-at","0.25");
  await settle(page);
  await page.screenshot({path:info.outputPath(mode+"-middle.png")});
  const top=async()=>(await cue.boundingBox())!.y;
  const y=await top();
  await move(page,8);
  await expect.poll(()=>value(page)).toBeGreaterThan(.53);
  await page.waitForTimeout(260);
  const forward=await value(page);
  const distance=y-await top();
  console.log(mode,{forward,distance});
  if(mode==="native")expect(forward).toBeLessThan(.8);
  if(mode==="resistance")expect(distance).toBeCloseTo(2,1);
  else expect(distance).toBeCloseTo(8,0);
  await move(page,-5);
  await expect.poll(()=>value(page)).toBeLessThan(forward-.005);
  if(mode==="native")await expect.poll(()=>value(page)).toBe(0);
  await slider.press("Home");
  await expect(root).toHaveAttribute("data-at","0");
  await slider.press("ArrowRight");
  await move(page,7);
  await expect.poll(()=>value(page)).toBeGreaterThan(.01);
  await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));
  await expect(root).toHaveAttribute("data-at","1");
  await page.evaluate(()=>scrollTo(0,0));
  await settle(page);
  await expect(root).toHaveAttribute("data-at","0");
  await slider.press("ArrowRight");
  const box=(await root.locator('[data-passage="replace"]').boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2+10,{steps:3});
  await page.mouse.up();
  const released=await value(page);
  expect(released).toBeGreaterThan(0);
  expect(released).toBeLessThan(1);
  await settle(page);
  expect(await value(page)).toBe(released);
});
