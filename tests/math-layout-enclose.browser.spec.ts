import {test,expect} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";

test("physical containment compares print, close curves and bounded arguments in both directions",async({page},info)=>{
  const root=await lesson(page,"enclose");
  await capture(page,info,"physical");
  const motion=async(p:number)=>scrub(page,p,".timeline input");
  for(const value of ["nested","fraction","x"]){
    await root.locator("#argument").selectOption(value);
    await motion(1000);
    const rows=root.locator(".variants svg");
    const contacts=await rows.evaluateAll(rows=>{
      const failures:string[]=[];
      for(const view of rows){
        const pairs=[...view.querySelectorAll<SVGPathElement>("path")];
        for(const path of pairs){
          const parent=path.closest("[data-zone]");
          const role=parent?.getAttribute("data-zone");
          if(role!=="leading"&&role!=="trailing")continue;
          const local=path.getScreenCTM()!.inverse();
          const r=path.getBoundingClientRect();
          for(const other of pairs){
            if(parent?.contains(other))continue;
            const b=other.getBoundingClientRect(),n=other.getScreenCTM()!.inverse();
            for(let y=Math.max(b.top,r.top);y<Math.min(b.bottom,r.bottom);y+=.18)
              for(let x=Math.max(b.left,r.left);x<Math.min(b.right,r.right);x+=.18){
                const q=new DOMPoint(x,y);
                if(path.isPointInFill(q.matrixTransform(local))&&other.isPointInFill(q.matrixTransform(n)))failures.push(role);
              }
          }
        }
      }
      return failures;
    });
    expect(contacts).toEqual([]);
    const before=await rows.evaluateAll(list=>list.map(svg=>svg.innerHTML));
    await capture(page,info,"physical-"+value);
    await motion(380);
    await expect(root.locator(".variants svg > [data-zone=function]").first()).toHaveAttribute("opacity","0");
    await motion(540);
    await motion(0);
    await motion(1000);
    expect(await rows.evaluateAll(list=>list.map(svg=>svg.innerHTML))).toEqual(before);
  }
  await root.locator("#argument").selectOption("fraction");
  await root.locator("#release").click();
  await expect.poll(async()=>Number(await page.locator(".timeline input").inputValue())).toBeLessThan(950);
  await motion(610);
  await capture(page,info,"admission",385);
  const select=root.getByLabel("Declaration");
  await expect(root.locator("#meaning")).toContainText("6.");
  await select.selectOption("product");
  await expect(root.locator("#meaning")).toContainText("8.");
  await select.selectOption("group");
  await expect(root.locator("#meaning")).toContainText("2.");
  await expect(root.locator(".contrasts math")).toHaveText(["f(x)+1=7","f(x+1)=12"]);
});
