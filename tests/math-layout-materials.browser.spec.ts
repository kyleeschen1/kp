import {test,expect} from "@playwright/test";
import {decodePngRgba} from "./helpers/png-raster-diff.ts";
const path="/experiments/math-layout/materials.html";

test("materials layout studio compares matched drawings and independent effects",async({page},info)=>{
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.setViewportSize({width:1356,height:870});
  await page.goto(path);
  const capture=async(name:string)=>{
    await page.waitForTimeout(400);
    return page.screenshot({fullPage:true,path:info.outputPath(name+".png")});
  };
  const ground=page.locator("#rectangle .sample");
  await expect(page.locator("form")).toBeVisible();
  await expect(page.locator("input[type=checkbox]:checked")).toHaveCount(0);
  await expect(page.locator(".graph").first()).toHaveCSS("transform","none");
  const start=decodePngRgba(await capture("fields"));
  function pixel(x:number,y:number){
    const i=4*(start.width*Math.floor(y)+Math.floor(x));
    return Buffer.from(start.pixels.slice(i,i+3)).toString("hex");
  }
  for(const [i,hex] of ["191a1c","242526"].entries()){
    const frame=(await ground.nth(i).boundingBox())!;
    expect(pixel(frame.x+3,frame.y+3)).toBe(hex);
    for(const [name,fill] of [["base",i===0?"1b1c1e":"262728"],["strip-u","292f35"],["strip-v","2a2f2e"],["corner","3a3030"]]){
      const box=(await ground.nth(i).locator("."+name+" rect").boundingBox())!;
      expect(pixel(box.x+6,box.y+6)).toBe(fill);
    }
  }
  await expect(page.locator(".inks li")).toHaveCount(14);
  const ids=await page.locator("[id]").evaluateAll(nodes=>nodes.map(n=>n.id));
  expect(new Set(ids).size).toBe(ids.length);
  const reading=page.locator(".prose .native-reading").first();
  await expect(reading).toHaveCSS("position","absolute");
  await page.locator("[data-ink=rose]").first().click();
  await expect(page.locator(".inks button[aria-pressed=true]")).toHaveCount(2);
  for(const sample of ["[data-ground=a]","[data-ground=b]"]){
    const set=page.locator(sample);
    await expect(set.locator(".cut")).toHaveCSS("stroke","rgb(186, 142, 152)");
    await expect(set.locator(".corner rect")).toHaveCSS("fill","rgb(53, 44, 50)");
    await expect(set.locator(".graph circle")).toHaveCSS("fill","rgb(186, 142, 152)");
  }
  await page.locator(".try button").last().click();
  await expect(page.locator(".cut").first()).toHaveCSS("stroke","rgb(188, 164, 122)");
  const target=page.locator(".corner").first();
  await page.locator("[value=focus]").check();
  await expect(page.locator(".strip-v").first()).toHaveCSS("opacity","0.44");
  for(const name of ["glow","shadow","perspective"]){
    await page.locator("[name="+name+"]").check();
    await expect(page.locator("html")).toHaveAttribute("data-"+name,"");
  }
  await capture("focus");
  await expect(page.locator(".area").first()).not.toHaveCSS("transform","none");
  await page.reload();
  await expect(page.locator("input[type=checkbox]:checked")).toHaveCount(3);
  await expect(page.locator("[value=focus]")).toBeChecked();
  await page.locator("[value=recede]").check();
  await expect(target).toHaveCSS("opacity","0.44");
  await page.locator("[value=rest]").check();
  for(const name of ["shadow","perspective","glow"])await page.locator("[name="+name+"]").uncheck();
  await expect(page.locator(".area").first()).toHaveCSS("transform","none");
  await expect(target).toHaveCSS("opacity","1");
  expect(errors).toEqual([]);
});

test("materials layout studio keeps both fields accessible on narrow screens",async({page},info)=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(path+"?state=focus&perspective=1&field=charcoal");
  await expect(page.locator("form")).toBeVisible();
  await expect(page.locator(".graph:visible")).toHaveCount(1);
  await expect(page.locator(".graph:visible")).toHaveCSS("transform","none");
  await page.locator("[value=graphite]").check();
  await expect(page.locator(".sample[data-ground=a]:visible")).toHaveCount(0);
  await page.locator("[value=both]").check();
  await page.locator("[value=rest]").check();
  for(const width of [390,320,768,1120]){
    await page.setViewportSize({width,height:820});
    await page.screenshot({path:info.outputPath("narrow"+width+".png"),fullPage:true});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator(".area:visible")).toHaveCount(2);
  }
});
test.describe("reference size",()=>{
  test.use({deviceScaleFactor:2,viewport:{width:1356,height:830}});
  test("materials layout studio keeps the reference passage proportions",async({page},info)=>{
    await page.goto(path);
    await expect(page.locator("form")).toBeVisible();
    await page.evaluate(()=>document.fonts.ready);
    const passage=page.locator(".passage").first();
    const image=decodePngRgba(await passage.screenshot({path:info.outputPath("reference.png")}));
    expect(image.width).toBe(1356);
    expect(Math.abs(image.height-714)).toBeLessThanOrEqual(2);
    const lines=await passage.locator("p").evaluateAll(ps=>ps.map(p=>
      Math.round(p.getBoundingClientRect().height/parseFloat(getComputedStyle(p).lineHeight))));
    expect(lines).toEqual([2,3]);
  });
});

test("built materials sheet compares both fields without scripting",async({browser})=>{
  const page=await browser.newPage({javaScriptEnabled:false});
  await page.goto("http://127.0.0.1:4218"+path);
  await expect(page.locator("form")).toBeHidden();
  await expect(page.locator(".area:visible")).toHaveCount(2);
  await expect(page.locator(".cut:visible")).toHaveCount(2);
  await expect(page.locator(".graph:visible")).toHaveCount(2);
  await page.close();
});
