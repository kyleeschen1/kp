import {expect,test} from "@playwright/test";
import {capture,lesson,scrub} from "./math-layout-course.ts";

test("assembled radical, moving fractions and scopes seek cleanly in the built reader",async({page},info)=>{
  const root=await lesson(page,"structures&at=450",1190,true);
  const svg=root.locator(".construction svg");
  const count=async()=>svg.locator("[data-assembly]").evaluateAll(nodes=>nodes.map(m=>Number(m.getAttribute("data-pieces"))));
  await expect(svg.locator("[data-assembly]")).toHaveCount(3);
  const at=(n:number)=>scrub(page,n,".timeline input");
  await capture(page,info,"structure-root");
  for(const p of [0,207,370,450,670,1000]){
    await at(p);
    const islands=await svg.locator("[data-assembly]").evaluateAll(paths=>paths.map(el=>{
      if(!(el instanceof SVGPathElement))throw Error("A joined outline must have one owner.");
      const box=el.getBBox(),w=Math.ceil(box.width/6)+4,h=Math.ceil(box.height/6)+4;
      const c=new OffscreenCanvas(w,h).getContext("2d")!;
      c.translate(2,2);c.scale(1/6,1/6);c.translate(-box.x,-box.y);
      c.fill(new Path2D(el.getAttribute("d")!));
      const pixels=c.getImageData(0,0,w,h).data;
      const ink=Uint8Array.from({length:w*h},(_,i)=>Number(pixels[4*i+3]!>96));
      let count=0;
      for(let i=0;i<ink.length;i++){
        if(!ink[i])continue;
        const stack=[i];ink[i]=0;count++;
        while(stack.length){
          const j=stack.pop()!;
          for(const n of [j-w,j-1,j+1,j+w])if(ink[n]){
            ink[n]=0;stack.push(n);
          }
        }
      }
      return count;
    }));
    expect(islands).toEqual([1,1,1]);
  }
  await at(0);
  expect(await count()).toEqual([6,3,3]);
  await at(1000);
  expect(await count()).toEqual([8,5,5]);
  for(const id of ["matrix","fraction","limits","absolute","power","brace","balance"]){
    await root.locator("#structures select").selectOption(id);
    await at(0);
    if(id==="fraction")await expect(svg.locator("[data-parent=f]")).toHaveCount(3);
    await at(500);
    const mid=await svg.innerHTML();
    await at(1000);
    if(id==="fraction")await expect(svg.locator('[data-occurrence^="half"][data-parent=g]')).toHaveCount(3);
    await root.locator(".reverse").click();
    await expect.poll(async()=>Number(await root.locator(".timeline input").inputValue())).toBeLessThan(1000);
    await at(500);
    expect(await svg.innerHTML()).toBe(mid);
    if(id==="fraction"||id==="brace")await capture(page,info,"structure-"+id,380);
    expect(await root.evaluate(r=>r.scrollWidth<=r.clientWidth+1)).toBe(true);
  }
});
test("integral travel has its own spoken reading and a time-matched shrinking control",async({page},info)=>{
  const root=await lesson(page,"integral&at=315");
  await expect(root.locator(".proof-ink")).toHaveAttribute("aria-label",/same denominator/);
  await scrub(page,900,".timeline input");
  await expect(root.locator(".spoken h2")).toHaveText("Square → Finish");
  await expect(root.locator(".proof-ink")).toHaveAttribute("aria-label",/together/);
  await capture(page,info,"substitution");
  await root.getByText("Compare the original shrinking frames").click();
  await expect(page).toHaveURL(/at=900.*frame=small/);
  await expect(root.locator(".timeline input")).toHaveValue("900");
  await expect(root.locator(".spoken h2")).toHaveText("Finish");
});
