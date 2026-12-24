import {test,expect,type Locator} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";

// Compare actual closed paths in CSS pixels. A positive result is a
// witnessed contact. Disjoint measured extents cover unsampled locations.
async function touches(stage:Locator,part:string){
  return stage.evaluate((host,part)=>{
    const rule=host.querySelector<SVGPathElement>('path[data-part="bar"]')!;
    const box=rule.getBoundingClientRect();
    for(const p of host.querySelectorAll<SVGPathElement>(`path[data-part="${part}"]`)){
      const b=p.getBoundingClientRect(),into=p.getScreenCTM()!.inverse();
      for(let y=Math.max(box.top,b.top);y<Math.min(box.bottom,b.bottom);y+=.075)
        for(let x=Math.max(box.left,b.left);x<Math.min(box.right,b.right);x+=.075)
          if(p.isPointInFill(new DOMPoint(x,y).matrixTransform(into)))return true;
    }
    return false;
  },part);
}
test("the painted rule clears the moving sum on the repaired path and in the original lesson",async({page},info)=>{
  const root=await lesson(page,"clearance&at=500");
  const safe=root.locator(".scene").first(),old=root.locator(".scene").last();
  expect(await touches(old,"carry")).toBe(true);
  expect(await touches(safe,"carry")).toBe(false);
  await capture(page,info,"clearance");
  const current=()=>safe.locator("path").evaluateAll(items=>items.map(p=>[p.getAttribute("d"),p.getAttribute("transform")]));
  for(const key of ["same","wide","two","four"]){
    await page.getByLabel("Extraction",{exact:true}).selectOption(key);
    await scrub(page,727,".timeline input");
    const saved=await current();
    for(const at of [1000,860,710,550,450,120,0,727]){
      await scrub(page,at,".timeline input");
      expect(await touches(safe,"carry")).toBe(false);
    }
    expect(await current()).toEqual(saved);
  }
  await page.getByLabel("Compare with").selectOption("fixed");
  await capture(page,info,"tall-clearance",385);
  await lesson(page,"factor&at=375");
  for(const at of [250,329,375,398,419,472,500,403,335]){
    await scrub(page,at,".timeline input");
    for(const part of ["open","first"])expect(await touches(root.locator(".proof-ink"),part)).toBe(false);
  }
});
