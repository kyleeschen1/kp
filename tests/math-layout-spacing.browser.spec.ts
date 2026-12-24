import {test,expect} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";
import {lookup,face} from "../src/experiments/math-layout/face/math-face.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {outline} from "../src/experiments/math-layout/face/outlines.ts";

test("sample filled ink for 2704 pairs before and after actual row placement",async({page})=>{
  const letters=[..."ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"];
  const glyphs=letters.map(s=>{
    const g=lookup(s,s);
    return {path:outline(g.id,s),advance:Math.round(g.width*face.units),
      placed:letters.map(b=>Math.round(typeset(s+b).marks[1]!.x*face.units))};
  });
  const counts=await page.evaluate(glyphs=>{
    const surface=new OffscreenCanvas(1400,1240);
    const ctx=surface.getContext("2d",{willReadFrequently:true})!;
    // Independent raster check at one pixel per design unit, baseline y=940.
    const masks=glyphs.map(g=>{
      ctx.resetTransform();
      ctx.clearRect(0,0,1400,1240);
      ctx.translate(200,940);ctx.scale(1,-1);ctx.fill(new Path2D(g.path));
      const pixels=ctx.getImageData(0,0,1400,1240).data;
      const rows=Array.from({length:1240},()=>[] as number[]);
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]!>=128){
        const n=(i-3)/4,x=n%1400;
        if(x===0||x===1399||n<1400||n>=1239*1400)throw Error("Truncated glyph.");
        rows[Math.floor(n/1400)]!.push(x);
      }
      return rows;
    });
    let before=0,after=0,total=0;
    for(const [i,a] of masks.entries())for(const [j,b] of masks.entries()){
      const collide=(advance:number)=>a.some((row,y)=>{
        const other=b[y]!;
        if(!row.length||!other.length||row.at(-1)!<advance+other[0]!)return false;
        return other.some(x=>row.includes(advance+x));
      });
      if(collide(glyphs[i]!.advance))before++;
      if(collide(glyphs[i]!.placed[j]!))after++;
      total++;
    }
    return {before,after,total};
  },glyphs);
  console.log("Chromium fill coverage",counts);
  expect(counts.total).toBe(2704);
  expect(counts.before).toBeGreaterThan(55);
  expect(counts.after).toBe(0);
});

test("release the reservation with fixed and changing line lengths at the same anchor",async({page},info)=>{
  const root=await lesson(page,"spacing");
  const read=()=>root.locator(".reservation").evaluateAll(list=>list.map(host=>{
    const anchor=host.querySelector('path[data-symbol="="]')!.getBoundingClientRect();
    return {x:anchor.x,y:anchor.y,after:host.querySelector("span")!.getBoundingClientRect().x};
  }));
  await scrub(page,0,".timeline input");
  const start=await read();
  await scrub(page,490,".timeline input");
  expect(await read()).toEqual(start);
  await capture(page,info,"reserved");
  await scrub(page,1000,".timeline input");
  const end=await read();
  expect(end[0]).toEqual(start[0]);
  expect(end[1]!.x).toBe(start[1]!.x);
  expect(end[1]!.y).toBe(start[1]!.y);
  expect(end[1]!.after).toBeLessThan(start[1]!.after-12);
  await root.locator("select").selectOption("Vx");
  await expect(root.locator("#change")).toContainText("without");
  await root.locator("select").selectOption("PT");
  await expect(root.locator("#change")).toContainText("0.093");
  await capture(page,info,"optical-gap",375);
});
