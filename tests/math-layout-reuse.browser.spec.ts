import {test,expect} from "@playwright/test";
import {lesson,capture,scrub} from "./math-layout-course.ts";
import {withoutLayout} from "./math-layout-measure.ts";
import {renderingTime} from "./math-layout-trace.ts";

test("reused power entries keep their own ink through timing, font, spacing and binding edits",async({page},info)=>{
  test.setTimeout(60_000);
  const root=await lesson(page,"reuse&scope=row&at=500",1250,true);
  const table=root.locator("#powers"),counts=root.locator("#counts");
  for(const [k,n] of Object.entries({marks:2528,layouts:35,motions:6,outlines:23,parts:80,warm:false}))
    await expect(table).toHaveAttribute("data-"+k,String(n));
  await expect(counts).toHaveAttribute("data-samples","3");
  const selected=table.locator("[aria-pressed=true]");
  const paths=()=>table.evaluate(el=>[...el.querySelectorAll("path")].map(p=>
    [p.getAttribute("d"),p.getAttribute("visibility"),p.getAttribute("transform"),p.getAttribute("data-address")]));
  const kept=await paths();
  await selected.press("ArrowRight");
  await expect(selected).toHaveAccessibleName(/4 times x/);
  await selected.press("ArrowLeft");
  await root.locator("#offset").selectOption("each");
  await expect(counts).toHaveAttribute("data-samples","16");
  await root.locator("#scope").selectOption("all");
  await expect(counts).toHaveAttribute("data-samples","256");
  await root.locator("#offset").selectOption("row");
  await expect(counts).toHaveAttribute("data-samples","48");
  await root.locator("#offset").selectOption("together");
  await expect(counts).toHaveAttribute("data-samples","6");
  await scrub(page,330,"#time input");
  await capture(page,info,"shared-powers");
  const simultaneous=await paths();
  await root.locator("#mode").selectOption("direct");
  await expect(counts).toHaveAttribute("data-samples","256");
  expect(await paths()).toEqual(simultaneous);
  await root.locator("#mode").selectOption("shared");
  await expect(table).toHaveAttribute("data-warm","true");
  await root.locator("#scope").selectOption("row");
  await scrub(page,500,"#time input");
  expect(await paths()).toEqual(kept);
  const factor=selected.locator('[data-part="fixed"]').first();
  const fixed=await factor.getAttribute("transform"),ink=await factor.getAttribute("d");
  await root.locator("#gap").selectOption("0.5");
  expect(await factor.getAttribute("transform")).not.toEqual(fixed);
  await expect(factor).toHaveAttribute("d",ink!);
  await root.locator("#font").selectOption("mono");
  expect(await factor.getAttribute("d")).not.toEqual(ink);
  await expect(table).toHaveAttribute("data-retained","2");
  await root.locator("#variable").selectOption("y");
  await expect(table).toHaveAttribute("data-revision","2");
  await expect(table).toHaveAttribute("data-retained","1");
  await expect(selected).toHaveAccessibleName(/3 times y/);
  await expect(factor).toHaveAttribute("data-symbol","x");
  await capture(page,info,"rebound-powers",385);
  await root.locator("#again").click();
  await expect(table).toHaveAttribute("data-warm","true");
  await root.locator("#cold").click();
  await expect(table).toHaveAttribute("data-warm","false");
  await root.locator("#scope").selectOption("cell");
  const before=await selected.innerHTML();
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await scrub(page,0,"#time input");
  expect(await selected.innerHTML()).toBe(before);
});

test("built power reuse cost measures exact sync and offset cohorts in an unchanged retained grid",async({page,browser})=>{
  test.setTimeout(140_000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  await lesson(page,"reuse&at=0",1280,true);
  for(const mode of ["direct","shared"]){
    await page.selectOption("#mode",mode);
    const build=await withoutLayout(page,()=>page.evaluate(async()=>{
      const data=document.getElementById("powers")!.dataset;
      const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const measured=[];
      for(const id of ["cold","again"]){
        const button=document.getElementById(id)!;
        const times:number[][]=[];
        for(let i=0;i<5;i++){
          button.click();
          times.push([Number(data["prepare"]),Number(data["mount"]),data["warm"]==="true"?1:0]);
          await tick();
        }
        measured.push([0,1,2].map(k=>times.map(row=>row[k]!).sort((a,b)=>a-b)[2]));
      }
      return measured;
    }));
    console.log("POWER BUILD",browser.version(),mode,JSON.stringify(build));
    expect(build[1]![2]).toBe(mode==="shared"?1:0);
    for(const scope of ["cell","row","all"])for(const offset of ["together","each"]){
      await page.selectOption("#scope",scope);
      await page.selectOption("#offset",offset);
      const report=await withoutLayout(page,()=>page.evaluate(async()=>{
        const stage=document.getElementById("powers")!;
        const input=document.querySelector<HTMLInputElement>("#time input")!;
        const seek=(t:number)=>{input.value=String(t);input.dispatchEvent(new Event("input"));};
        const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve));
        const stats=(nums:number[])=>{
          const s=nums.sort((a,b)=>a-b).map(x=>Number(x.toFixed(2)));
          return [s[Math.floor(s.length/2)],s[Math.floor(s.length*.95)],s.at(-1)];
        };
        const paths=[...stage.querySelectorAll("path")];
        const within=new Set<Node>(stage.querySelectorAll(".moves path"));
        for(const t of [340,720,0,500])seek(t);
        const samples=Number(document.getElementById("counts")!.dataset["samples"]);
        seek(0);await tick();
        const handlers=[],frames=[];
        let last=await tick();
        for(let k=1;k<=60;k++){
          const t=Math.round(k<=25?k*32:k<=40?800-(k-25)*40:200+(k-40)*40);
          const start=performance.now();
          seek(t);
          handlers.push(performance.now()-start);
          const now=await tick();frames.push(now-last);last=now;
        }
        const start=performance.now();
        for(let k=0;k<120;k++)seek(k*431%1001);
        const batch=Number((performance.now()-start).toFixed(1));seek(0);await tick();
        const observer=new MutationObserver(()=>{});
        observer.observe(stage,{attributes:true,childList:true,subtree:true});
        const changed=new Set<Node>();
        let writes=0;
        try{
          for(const t of [340,500,613,820,1000,0]){
            seek(t);
            for(const rec of observer.takeRecords()){
              if(rec.type==="childList")throw new Error("Unexpected cell replacement");
              if(rec.target instanceof SVGPathElement){changed.add(rec.target);writes++;}
            }
          }
          seek(0);
          return {samples,handlers:stats(handlers),frames:stats(frames),late:frames.filter(t=>t>25).length,batch,
            retained:paths.length===2528&&paths.every(p=>stage.contains(p)),unique:new Set(paths.map(p=>p.dataset["address"])).size,
            writes,changed:changed.size,invalid:[...changed].filter(p=>!within.has(p)).length,redundant:observer.takeRecords().length};
        }finally{observer.disconnect();}
      }));
      const expected=scope==="cell"?1:scope==="row"?16:256;
      expect(report.samples).toBe(mode==="direct"||offset==="each"?expected:scope==="cell"?1:scope==="row"?3:6);
      expect(report.retained).toBe(true);
      expect(report.unique).toBe(2528);
      expect(report.redundant+report.invalid).toBe(0);
      expect(report.changed).toBe(scope==="cell"?8:scope==="row"?151:2528);
      const trace=scope==="all"&&offset==="together"?await renderingTime(page,()=>page.evaluate(async()=>{
        const range=document.querySelector<HTMLInputElement>("#time input")!;
        for(let k=0;k<=40;k++){
          range.value=String(k*25);range.dispatchEvent(new Event("input"));
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
        await new Promise(resolve=>requestAnimationFrame(resolve));
      })):undefined;
      console.log("POWER RUN",JSON.stringify({mode,scope,offset,...report,trace}));
    }
  }
  expect(errors).toEqual([]);
});
