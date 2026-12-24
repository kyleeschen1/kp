import {test,expect,type Locator} from "@playwright/test";
import {lesson} from "./math-layout-course.ts";

// Only rasterize overlapping rectangles. An actual overlap requires
// coverage in both filled contours, including their optional strokes.
function collisions(rows:Locator){
  return rows.evaluateAll(items=>{
    const canvas=new OffscreenCanvas(1,1),ctx=canvas.getContext("2d",{willReadFrequently:true})!;
    const px=500;
    const issues:string[]=[];
    for(const row of items){
      const pieces=[...row.querySelectorAll<SVGPathElement>('.print>.equation-face path[fill="currentColor"]')].map(path=>{
        const m=path.transform.baseVal.consolidate()!.matrix;
        const b=path.getBBox();
        const x=m.e+m.a*b.x,y=m.f+m.d*b.y;
        const width=path.getAttribute("stroke")==="currentColor"?Number(path.getAttribute("stroke-width")):0;
        const half=width*m.a/2;
        return {left:x-half,right:x+b.width*m.a+half,top:Math.min(y,y+b.height*m.d)-half,bottom:Math.max(y,y+b.height*m.d)+half,
          m,width,d:new Path2D(path.getAttribute("d")!),name:path.getAttribute("data-address")??path.getAttribute("data-join")};
      });
      for(let i=0;i<pieces.length;i++)for(let j=0;j<i;j++){
        const a=pieces[i]!,b=pieces[j]!;
        const x=Math.max(a.left,b.left),y=Math.max(a.top,b.top);
        const w=Math.ceil((Math.min(a.right,b.right)-x)*px),h=Math.ceil((Math.min(a.bottom,b.bottom)-y)*px);
        if(w<=0||h<=0)continue;
        function mask({m,d,width}:typeof a){
          canvas.width=w;canvas.height=h;
          ctx.setTransform(px*m.a,0,0,px*m.d,(m.e-x)*px,(m.f-y)*px);
          ctx.fill(d);
          if(width){ctx.lineWidth=width;ctx.lineJoin="round";ctx.stroke(d);}
          return ctx.getImageData(0,0,w,h).data;
        }
        const A=mask(a),B=mask(b);
        for(let k=3;k<A.length;k+=4)if(A[k]!>127&&B[k]!>127){
          issues.push([row.id,a.name,b.name].join(" "));
          break;
        }
      }
    }
    return issues;
  });
}
test("measure contacts under bounded content and extra stroke without changing the source",async({page},info)=>{
  test.setTimeout(75000);
  const root=await lesson(page,"same-input&set=all&px=27",1250,true);
  const ready=()=>expect(root.locator("#report")).toContainText("80 of 80",{timeout:20000});
  await ready();
  const table=root.locator("#references article");
  const initial=await root.locator("#stress-deep textarea").inputValue();
  const checks:{display:boolean;contents:string;weight:string;issues:string[]}[]=[];
  for(const display of [true,false]){
    if(!display)await root.locator("#inline").check();
    for(const contents of ["standard","bounded"]){
      await root.locator("#contents").selectOption(contents);
      await ready();
      for(const weight of ["thin","regular"]){
        await root.locator("#weight").selectOption(weight);
        await expect(root.locator("#stress-deep textarea")).toHaveValue(initial);
        const issues=await collisions(table);
        checks.push({display,contents,weight,issues});
        if(display&&contents==="bounded"&&weight==="regular"){
          for(const id of ["long","mixed","cramped","neighbors"])await root.locator("#stress-"+id)
            .screenshot({path:info.outputPath("type-"+id+".png")});
        }
      }
    }
  }
  console.log("Contact checks",JSON.stringify(checks));
  expect(checks.filter(v=>v.issues.length)).toEqual([]);
});
test("compare integral attachment and show a located gap for a font-only angle",async({page},info)=>{
  const root=await lesson(page,"same-input&set=operators&limits=original&px=42&guides=1");
  const sample=root.locator("#operators-double");
  const depth=()=>sample.locator(".dimensions").first();
  await expect(depth()).toContainText(/↓ 1.06/);
  await root.locator("#limits").selectOption("attached");
  await expect(depth()).toContainText(/↓ 0.90/);
  await root.locator("#set").selectOption("stress");
  await root.locator("#angles").selectOption("font");
  await expect(root.locator("#report")).toContainText("14 of 16");
  const long=root.locator("#stress-long");
  await expect(long).toContainText(/root.left .*no extension/);
  await expect(long.locator(".print")).toHaveCount(2);
  await expect(long.locator(".spoken>math")).toHaveCount(1);
  await long.screenshot({path:info.outputPath("type-font-only.png")});
  await root.locator("#angles").selectOption("long");
  await expect(root.locator("#report")).toContainText("16 of 16");
  await root.locator("#weight").selectOption("regular");
  await root.locator("#contents").selectOption("bounded");
  await expect(long.locator("h2 a")).toHaveAttribute("href",/contents=bounded&weight=regular/);
  await expect(long.locator('.print path[fill="none"][stroke="currentColor"]')).toHaveCount(0);
  await expect(long.locator('.print path[data-join][stroke="currentColor"]')).toHaveCount(4);
  const seams=await long.locator(".print path[data-join]").evaluateAll(paths=>paths.map(path=>{
    if(!(path instanceof SVGPathElement))throw Error("Expected one assembled outline.");
    const box=path.getBBox(),d=new Path2D(path.getAttribute("d")!);
    const canvas=new OffscreenCanvas(50,Math.ceil(box.height*.042)+2);
    const ctx=canvas.getContext("2d")!;
    ctx.translate(.46-box.x*.042,1-box.y*.042);ctx.scale(.042,.042);
    ctx.lineJoin="round";ctx.lineWidth=Number(path.getAttribute("stroke-width"));
    ctx.fill(d);ctx.stroke(d);
    const ink=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const rows=Array.from({length:canvas.height-24},(_,i)=>{
      let sum=0;
      for(let x=0;x<canvas.width;x++)sum+=ink[4*((i+12)*canvas.width+x)+3]!/255;
      return sum;
    });
    return Math.max(...rows)-Math.min(...rows);
  }));
  console.log("Reinforced straight stem variation in px",seams);
  expect(Math.max(...seams)).toBeLessThan(.06);
  const pairs=root.locator("#stress-neighbors");
  const first=()=>pairs.locator(".dimensions").first().textContent();
  const original=await first();
  await root.locator("#open-pairs").check();
  await expect(pairs.locator("h2 a")).toHaveAttribute("href",/pairs=open/);
  expect(await first()).not.toEqual(original);
  await pairs.screenshot({path:info.outputPath("open-italic.png")});
  await page.setViewportSize({width:375,height:780});
  expect(await root.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
});
