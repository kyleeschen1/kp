import {test,expect} from "@playwright/test";
const path="/experiments/math-layout/lines.html";

test("cartesian lines layout studio adds detail without moving the drawing",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1356,height:800});
  await page.goto(path);
  await expect(page.locator("form .detail")).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const shot=(name:string)=>page.screenshot({fullPage:true,path:info.outputPath(name+".png")});
  const chart=page.locator(".plot").first();
  const marks=async()=>chart.locator(".axes,.curve,.letter").evaluateAll(nodes=>nodes.map(n=>{
    const {x,y,width,height}=n.getBoundingClientRect();
    return [x,y,width,height];
  }));
  const before=await marks();
  const pens=page.locator(".options.stroke");
  const controls=await pens.boundingBox();
  await expect(page.locator(".plot:visible")).toHaveCount(2);
  await expect(page.locator(".letter:visible")).toHaveCount(6);
  await expect(page.locator(".number:visible,.ticks:visible,.grid:visible,circle:visible")).toHaveCount(0);
  await expect(chart.locator(".curve")).toHaveCSS("stroke","rgb(201, 197, 184)");
  await expect(page.locator(".plot").last().locator(".curve")).toHaveCSS("stroke","rgb(201, 197, 184)");
  await expect(chart.locator(".axes").first()).toHaveCSS("stroke-width","1.5px");
  await expect(chart.locator(".curve")).toHaveCSS("stroke-width","1.05px");
  await expect(chart.locator(".function path").first()).toHaveCSS("stroke-width","0.15px");
  await shot("quiet");
  await page.locator("[value=quantitative]").check();
  await expect(chart.locator(".number:visible")).toHaveCount(3);
  await expect(chart.locator(".ticks")).toBeHidden();
  await expect(chart.locator(".grid:visible")).toHaveCount(2);
  expect(await marks()).toEqual(before);
  await shot("selected");
  await page.locator("[value=reference]").check();
  await expect(chart.locator(".number:visible")).toHaveCount(20);
  await expect(chart.locator(".ticks")).toBeVisible();
  await expect(chart.locator(".grid:visible")).toHaveCount(1);
  expect(await marks()).toEqual(before);
  expect(await pens.boundingBox()).toEqual(controls);
  const center=()=>chart.locator(".selected").evaluateAll(nodes=>nodes.map(n=>{
    const r=n.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2];
  }));
  const small=await center();
  await shot("scale");
  await page.locator("[value=slanted]").check();
  const large=await center();
  for(let i=0;i<small.length;i++)for(let j=0;j<2;j++){
    expect(Math.abs(small[i]![j]!-large[i]![j]!)).toBeLessThan(.5);
  }
  await page.locator("[value=upright]").check();
  await page.locator("[value=parchment]").check();
  await page.locator("[name=lines][value=previous]").check();
  await page.locator("[name=stroke][value=previous]").check();
  await page.reload();
  await expect(page.locator("[value=upright]")).toBeChecked();
  await expect(chart.locator(".digits").first()).toHaveCSS("transform","none");
  await expect(chart.locator(".function path").first()).toHaveCSS("stroke-width","0.92px");
  await expect(chart.locator(".curve")).toHaveCSS("stroke-width","1.5px");
  await shot("previous");
  await page.locator("[value=none]").check();
  await expect(chart.locator(".letter path").first()).toHaveCSS("stroke","none");
  await page.locator("[value=qualitative]").check();
  await expect(chart.locator(".grid:visible,.number:visible,.ticks:visible")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("cartesian lines layout studio preserves arrow tips and mathematical labels at narrow widths",async({page},info)=>{
  await page.goto(path+"?field=charcoal&detail=reference");
  await expect(page.locator(".plot:visible")).toHaveCount(1);
  for(const width of [390,320,570,812,1120]){
    await page.setViewportSize({width,height:820});
    await page.screenshot({fullPage:true,path:info.outputPath("lines"+width+".png")});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    const graph=page.locator(".plot:visible");
    const box=(await graph.boundingBox())!;
    const tip=(await graph.locator(".right").boundingBox())!;
    expect(tip.x+tip.width).toBeCloseTo(box.x+box.width,0);
    for(const text of await graph.locator(".letter,.pair").all()){
      const b=(await text.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(box.x);
      expect(b.x+b.width).toBeLessThan(box.x+box.width);
    }
  }
});
test("built Cartesian lines opens with only the qualitative graph without script",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  await page.goto("http://127.0.0.1:4218"+path);
  await expect(page.locator(".letter:visible")).toHaveCount(6);
  await expect(page.locator(".grid:visible,.number:visible,.options:visible")).toHaveCount(0);
  await page.close();
});
