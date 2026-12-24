import {test,expect,type Page} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";

async function compare(page:Page,index:number){
  await page.mouse.move(2,3);
  await page.locator("#unit").focus();
  const buttons=page.locator(`.copies [data-copy="${index}"]`);
  const pictures=[];
  for(const b of await buttons.all())pictures.push((await b.screenshot()).toString("base64"));
  const {changed,ink,tint}=await page.evaluate(async urls=>{
    const rows=await Promise.all(urls.map(async data=>{
      const image=new Image();
      image.src="data:image/png;base64,"+data;
      await image.decode();
      const canvas=document.createElement("canvas");
      canvas.width=image.width;canvas.height=image.height;
      const ctx=canvas.getContext("2d")!;
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,image.width,image.height).data;
    }));
    const changed=rows.slice(1).map(row=>{
      if(row.length!==rows[0]!.length)throw new Error("Unmatched viewport");
      let n=0,max=0,sum=0;
      row.forEach((v,i)=>{
        const delta=Math.abs(v-rows[0]![i]!);
        if(delta>4)n++;
        max=Math.max(max,delta);sum+=delta;
      });
      return {n,max,sum};
    });
    let ink=0,tint=0;
    const pixels=rows[0]!;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+1]!<180)ink++;
      if(pixels[i]!-pixels[i+1]!>34)tint++;
    }
    return {changed,ink,tint};
  },pictures);
  expect(ink).toBeGreaterThan(8);
  // Skia quantizes the edges differently even for equal subpixel poses.
  // Keep the largest channel shift below 1/4 and the integrated absolute
  // difference under 0.5% of the equivalent dark area in the control.
  for(const d of changed){
    expect(d.max).toBeLessThan(64);
    expect(d.sum/(ink*255*3)).toBeLessThan(.005);
  }
  return {ink,tint,pictures};
}

test("shared SVG references keep local ink, clipping, hit targets, script forms and a frozen middle",async({page},info)=>{
  test.setTimeout(60_000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  const root=await lesson(page,"use&at=500",1300,true);
  const all=root.locator("#samples");
  await expect(all.locator("button")).toHaveCount(9);
  const base=await compare(page,0);
  expect(base.tint).toEqual(0);
  const fixed=await compare(page,2);
  const tiles=all.locator('[data-copy="0"]');
  for(const item of await tiles.all())await expect(item).toHaveAccessibleName(/Square g of x/);
  const locator=tiles.first().locator('path[data-key="call.1::.part.2"]');
  const offset=await locator.evaluate((mark:SVGPathElement)=>{
    const r=mark.getBoundingClientRect(),outer=mark.closest("svg")!.getBoundingClientRect();
    const toLocal=mark.getScreenCTM()!.inverse();
    for(let x=Math.ceil(r.x);x<r.right;x++)for(let y=Math.ceil(r.y);y<r.bottom;y++){
      if(mark.isPointInFill(new DOMPoint(x,y).matrixTransform(toLocal)))return {x:x-outer.x,y:y-outer.y};
    }
    throw new Error("No interior pixel of the second x");
  });
  for(const b of await tiles.all()){
    const rect=(await b.locator("svg").boundingBox())!;
    await page.mouse.click(Math.round(rect.x+offset.x),Math.round(rect.y+offset.y));
    await expect(b).toHaveAttribute("data-selected","call.1::.part.2");
  }
  expect((await compare(page,0)).tint).toBeGreaterThan(0);
  expect((await compare(page,1)).tint).toBe(0);
  await capture(page,info,"shared-scenes");
  await root.locator("#crop").check();
  const cut=await compare(page,0);
  expect(cut.ink).toBeLessThan(base.ink*.75);
  for(const b of await tiles.all()){
    const rect=(await b.locator("svg").boundingBox())!;
    await page.mouse.click(Math.round(rect.x+offset.x),Math.round(rect.y+offset.y));
    await expect(b).not.toHaveAttribute("data-selected",/./);
  }
  await root.locator("#crop").uncheck();
  for(const position of [320,1000,0,320]){
    await scrub(page,position,"#use-time input");
    await compare(page,0);
  }
  const paused=await compare(page,2);
  expect(paused.pictures).toEqual(fixed.pictures);
  for(const value of ["glyph","expression","scene"]){
    await root.locator("#unit").selectOption(value);
    await compare(page,0);
    expect(await all.evaluate(group=>{
      const refs=[...group.querySelectorAll("use")].map(el=>el.getAttribute("href")!);
      const ids=[...group.querySelectorAll("[id]")].map(el=>el.id);
      return new Set(ids).size===ids.length&&refs.every(ref=>ids.includes(ref.slice(1)));
    })).toBe(true);
    if(value!=="expression")continue;
    const glyphs=all.locator('[data-paint=glyphs] [data-copy="1"] use');
    expect(await glyphs.evaluateAll(els=>els.map(n=>n.getAttribute("data-shape")))).toEqual(["u1D465","u1D465.st","u1D465.sts"]);
    for(const b of await tiles.all()){
      await b.press("Enter");await b.press("Enter");
      await expect(b).toHaveAccessibleName(/Selected x in exponent/);
    }
    expect((await compare(page,0)).tint).toBeGreaterThan(0);
    await capture(page,info,"three-outlines",370);
    await page.setViewportSize({width:1300,height:905});
  }
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect(all.locator("defs")).toHaveCount(0);
  expect(errors).toEqual([]);
});
