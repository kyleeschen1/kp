import {test,expect,type Page} from "@playwright/test";
const url="/experiments/math-layout/captions.html";
async function settle(page:Page){
  await page.evaluate(async()=>{
    await document.fonts.ready;
    for(let n=0;n<4;n++)await new Promise(requestAnimationFrame);
  });
}
test("caption layout studio paints the selected paper without external CSS or fonts",async({page})=>{
  await page.setViewportSize({width:1280,height:850});
  await page.goto(url);
  await settle(page);
  const measure=(await page.locator("#reading").boundingBox())!.width;
  await page.route("**/*",route=>{
    const req=route.request();
    if(["font","stylesheet"].includes(req.resourceType())||req.url().includes("/captions/entry.ts"))return route.abort();
    return route.continue();
  });
  for(const [theme,expected] of [["Midnight","rgb(16, 21, 34)"],["Paper","rgb(250, 248, 243)"]] as const){
    await page.goto(url+"?theme="+theme);
    await expect(page.locator("html")).toHaveCSS("background-color",expected);
    expect((await page.locator("#reading").boundingBox())!.width).toBeCloseTo(measure);
  }
});
test("caption layout studio compares notebook ink with the exact live 45 degree pose",async({page},info)=>{
  for(const width of [1120,390]){
    await page.setViewportSize({width,height:844});
    await page.goto(url+"#graph-study");
    await settle(page);
    await expect(page.locator("#graph-study [data-rule=f] .curve")).toBeVisible();
    await page.screenshot({path:info.outputPath("study-"+width+".png")});
    const frame=(selector:string)=>page.locator(selector+" .rotation-plot > svg").evaluate(el=>
      [...el.querySelectorAll(".axis,.rim,[id$=radius],[id$=arc],[id$=point]")].map(mark=>{
        const style=getComputedStyle(mark);
        return {path:mark.getAttribute("d"),x:mark.getAttribute("cx"),y:mark.getAttribute("cy"),
          color:style.stroke,width:style.strokeWidth};
      }));
    const frozen=await frame("#graph-study");
    expect(frozen.map(m=>m.width)).toEqual(Array(5).fill("0.8px"));
    expect(frozen[2]!.color).not.toBe(frozen[3]!.color);
    await page.goto(url+"?angle=45#matrix-follow");
    await settle(page);
    await page.screenshot({path:info.outputPath("symbols-"+width+".png")});
    await expect(page.locator("#matrix [data-parameter=theta]").first()).toHaveCSS("color",frozen[2]!.color);
    expect(await frame("#matrix")).toEqual(frozen);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  }
});
test("caption layout studio docks both turns without spacing out upcoming text",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>{errors.push(e.message);console.log(e.message);});
  for(const width of [390,1140]){
    const theme=width===390?"Midnight":"Paper";
    await page.setViewportSize({width,height:844});
    await page.goto(url+"?theme="+theme);
    await settle(page);
    const shot=(name:string)=>page.screenshot({path:info.outputPath(name+"-"+width+".png")});
    await shot("open");
    expect(errors).toEqual([]);
    await expect(page.locator(".block[data-live]")).toHaveCount(2);
    const readingY=844*.56,line=theme==="Paper"?37:38;
    await expect(page.locator(".captions p").first()).toHaveCSS("line-height",line+"px");
    await expect(page.locator(".captions p").first()).toHaveCSS("letter-spacing",theme==="Paper"?"0.8px":"1.2px");
    await expect(page.locator(".illustration table")).toHaveCount(0);
    await expect(page.locator(".reference .inline-math svg path")).toHaveCount(2);
    await expect(page.locator("#matrix .formula")).toHaveCSS("opacity","0");
    for(const id of ["circle","matrix"]){
      const root=page.locator("#"+id);
      const angle=root.locator("input");
      const captions=root.locator(".captions p");
      const before=await captions.first().boundingBox();
      const next=await captions.nth(1).boundingBox();
      expect(next!.y-before!.y-before!.height).toBeCloseTo(24,0);
      const dormant=await root.locator(".track").boundingBox();
      const turn=await captions.nth(2).boundingBox();
      expect(dormant!.y).toBeGreaterThan(next!.y+next!.height);
      expect(dormant!.y+dormant!.height).toBeLessThanOrEqual(turn!.y);
      const opacity=()=>root.locator(".track").evaluate(el=>Number(getComputedStyle(el,"::before").opacity));
      expect(await opacity()).toBeGreaterThan(0);
      expect(await opacity()).toBeLessThan(.5);
      await page.getByRole("link",{name:(id==="circle"?"A quarter turn":"Rotation matrix")+" at 45°"}).click();
      await settle(page);
      await shot(id);
      await expect(angle).toHaveValue("45");
      await expect(root.locator(".track")).toHaveAttribute("data-ready","");
      const bar=(await root.locator(".track").boundingBox())!;
      expect(Math.abs(bar.y+bar.height/2-readingY)).toBeLessThan(1);
      expect(Math.abs((await root.locator(".pointer").boundingBox())!.y-readingY)).toBeLessThan(1);
      expect(await opacity()).toBe(1);
      await expect(captions.nth(2)).toHaveAttribute("aria-current","step");
      await expect(page.locator(".captions [aria-current]")).toHaveCount(1);
      await expect(page.locator('.block[data-focus=""]')).toHaveCount(1);
      const positions=()=>root.evaluate(el=>["header",".plot",'p[data-kind="transform"]','p[data-kind="compare"]'].map(s=>el.querySelector(s)!.getBoundingClientRect().top));
      const start=await positions();
      const same=async()=>{
        const next=await positions();
        next.forEach((v,i)=>expect(Math.abs(v-start[i]!)).toBeLessThan(1));
      };
      await page.evaluate(()=>scrollBy(0,65));
      await expect.poll(async()=>Number(await angle.inputValue())).toBeGreaterThan(55);
      await same();
      await page.evaluate(()=>scrollBy(0,-130));
      await expect.poll(async()=>Number(await angle.inputValue())).toBeLessThan(35);
      await same();
      await angle.press("End");
      await expect(angle).toHaveValue("90");
      // A wrapped turn takes more travel before the result reaches the arrow.
      const result=(await captions.last().boundingBox())!;
      await page.evaluate(dy=>scrollBy(0,dy),result.y+line/2-readingY+20);
      await settle(page);
      await shot(id+"-result");
      await expect(captions.last()).toHaveAttribute("aria-current","step");
      expect(await root.locator(".track").getAttribute("data-ready")).toBeNull();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
    await page.goto("about:blank");
  }
  expect(errors).toEqual([]);
});

test("caption layout studio keeps paper, bar and vector together through a wheel step across the endpoint",async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto(url+"?angle=81#circle-rotate");
  await settle(page);
  const samples=await page.locator("#circle").evaluate(async root=>{
    const bar=root.querySelector(".track")!,point=root.querySelector("#circle-point")!;
    const capture=()=>{
      const rect=bar.getBoundingClientRect();
      const progress=Number(getComputedStyle(root).getPropertyValue("--progress"));
      const x=Number(point.getAttribute("cx")),y=Number(point.getAttribute("cy"));
      return {progress,angle:Math.atan2(-y,x)*180/Math.PI,center:rect.top+rect.height/2};
    };
    const frames=[capture()];
    for(const dy of [82,-82]){
      window.scrollBy(0,dy);
      for(let i=0;i<24;i++){
        await new Promise(requestAnimationFrame);
        frames.push(capture());
      }
    }
    return frames;
  });
  const dock=samples[0]!.center;
  expect(samples.some(f=>f.progress>.91&&f.progress<1)).toBe(true);
  expect(samples.some(f=>f.progress===1&&f.center<dock-8)).toBe(true);
  for(const frame of samples){
    expect(frame.angle).toBeCloseTo(frame.progress*90,6);
    if(frame.progress<1)expect(Math.abs(frame.center-dock)).toBeLessThan(1);
  }
  expect(samples.at(-1)!.progress).toBeCloseTo(.9,2);
});

test("caption layout studio keeps the arrow still from first line to bar and makes room on short screens",async({page},info)=>{
  await page.setViewportSize({width:1140,height:1280});
  await page.goto(url+"#circle-one");
  await settle(page);
  const arrow=async(id:string)=>(await page.locator("#"+id+" .pointer").boundingBox())!.y;
  expect(Math.abs(await arrow("circle")-1280*.56)).toBeLessThan(1);
  await page.evaluate(()=>scrollBy(0,40));
  await settle(page);
  expect(Math.abs(await arrow("circle")-1280*.56)).toBeLessThan(1);
  await expect(page.locator("#circle-angle")).toHaveValue("0");
  await page.setViewportSize({width:375,height:600});
  await page.goto(url+"?angle=45#matrix-follow");
  await settle(page);
  const y=await arrow("matrix");
  expect(y).toBeGreaterThan(300);
  expect(y).toBeLessThanOrEqual(480);
  expect((await page.locator("#matrix header").boundingBox())!.y).toBeGreaterThanOrEqual(19);
  await page.screenshot({path:info.outputPath("compact.png")});
  await expect(page.locator("#matrix-angle")).toHaveValue("45");
  await page.locator("#matrix-angle").press("Home");
  await page.evaluate(()=>scrollBy(0,-35));
  await settle(page);
  expect(Math.abs(await arrow("matrix")-y)).toBeLessThan(1);
  expect((await page.locator("#matrix .track").boundingBox())!.y).toBeGreaterThan(y);
});

test("caption layout studio preserves a direct selection across folding, links, reverse and reflow",async({page},info)=>{
  await page.setViewportSize({width:375,height:812});
  await page.goto(url+"?angle=37.2&form=numbers#matrix-follow");
  await settle(page);
  const second=page.locator("#matrix"),slider=second.locator("input"),fold=second.locator(".fold");
  await expect(slider).toHaveValue("37.2");
  await expect(second.locator("#matrix-numbers")).toBeVisible();
  const owner=await second.locator(".plot > svg").elementHandle();
  const box=(await slider.boundingBox())!;
  await page.mouse.move(box.x+box.width*.4,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.75,box.y+box.height/2);
  const right=Number(await slider.inputValue());
  expect(right).toBeGreaterThan(60);
  await page.mouse.move(box.x+box.width*.3,box.y+box.height/2);
  await page.mouse.up();
  const chosen=await slider.inputValue();
  expect(Number(chosen)).toBeLessThan(33);
  await settle(page);
  await expect(slider).toHaveValue(chosen);
  const saved=await second.locator(".link").getAttribute("href");
  const y=(await fold.boundingBox())!.y;
  await fold.click();
  await settle(page);
  await expect(second.locator(".captions")).toBeHidden();
  expect(Math.abs((await fold.boundingBox())!.y-y)).toBeLessThan(1.1);
  await fold.click();
  await settle(page);
  await expect(slider).toHaveValue(chosen);
  await page.setViewportSize({width:980,height:850});
  await settle(page);
  await expect(slider).toHaveValue(chosen);
  await second.locator(".form").click();
  await expect(second.locator("#matrix-symbols")).toBeVisible();
  await expect(slider).toHaveValue(chosen);
  expect(await owner!.evaluate(el=>el.isConnected)).toBe(true);
  await page.evaluate(()=>scrollTo(0,0));
  await settle(page);
  await expect(slider).toHaveValue("0");
  await page.locator("#circle .fold").click();
  await expect(page.locator("#circle .captions")).toBeHidden();
  await page.locator("#matrix-select").click();
  await settle(page);
  await expect(second).toHaveAttribute("data-focus","column output");
  expect(Math.abs((await second.locator(".pointer").boundingBox())!.y-850*.56)).toBeLessThan(1.1);
  expect((await second.locator("header").boundingBox())!.y).toBeGreaterThan(0);
  await page.screenshot({path:info.outputPath("matrix-column.png")});
  await page.goto("about:blank");
  await page.goto(saved!);
  await settle(page);
  await expect(slider).toHaveValue(chosen);
  await expect(second.locator("#matrix-numbers")).toBeVisible();
});

test("caption layout studio keeps both angles independent in reduced motion and short windows",async({page},info)=>{
  await page.setViewportSize({width:320,height:720});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(url+"?theme=Paper&angle=30#circle");
  await settle(page);
  await expect(page.locator("[data-live]")).toHaveCount(0);
  await expect(page.locator("#circle-angle")).toHaveValue("30");
  await page.locator("#matrix-angle").press("End");
  await expect(page.locator("#circle-angle")).toHaveValue("30");
  await expect(page.locator("#matrix-angle")).toHaveValue("90");
  await expect(page.locator("#matrix")).toHaveCSS("-webkit-text-stroke-width","0.55px");
  await expect(page.locator("#matrix .axis")).toHaveCSS("stroke-width","1.06px");
  await expect(page.locator("#matrix .formula path").first()).toHaveCSS("stroke-width","0.45px");
  await page.screenshot({path:info.outputPath("caption-static.png"),fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.setViewportSize({width:812,height:320});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await expect(page.locator("[data-live]")).toHaveCount(0);
  await page.emulateMedia({media:"print"});
  await expect(page.locator(".track").first()).toBeHidden();
});

test("built caption blocks retain all prose and accessible mathematics without JavaScript",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  try{
    await page.goto("http://127.0.0.1:4218"+url);
    await expect(page.locator(".block")).toHaveCount(2);
    await expect(page.locator(".captions p:visible")).toHaveCount(8);
    await expect(page.locator(".formula math")).toHaveCount(3);
    await expect(page.locator("button:visible")).toHaveCount(0);
    await expect(page.locator(".reference tbody tr")).toHaveCount(5);
  }finally{await page.close();}
});
