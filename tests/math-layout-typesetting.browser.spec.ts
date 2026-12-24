import {test,expect,type Page} from "@playwright/test";
import {cases,tex} from "../src/experiments/math-layout/cases.ts";
import {layout} from "../src/experiments/math-layout/layout.ts";

async function extents(page:Page,style:"display"|"text",width:number,size:number){
  await page.setViewportSize({width,height:900});
  const params=new URLSearchParams({guides:"1",source:"1",size:String(size),style:style==="display"?"display":"inline"});
  await page.goto("http://127.0.0.1:4218/experiments/math-layout/?"+params);
  await expect(page.locator("#status")).toContainText("Both reference engines rendered every case");
  await expect(page.locator("[name=style]:checked")).toHaveValue(style);
  await page.evaluate(()=>document.fonts.ready.then(()=>true));
  return page.locator("#sheet > .case").evaluateAll(rows=>rows.map(row=>{
    const cells=[...row.querySelectorAll<HTMLElement>(".cell")].map(cell=>{
      const label=cell.getAttribute("aria-label");
      const gap=cell.querySelector(".gap")?.textContent;
      if(gap)return {label,gap};
      const box=cell.querySelector<HTMLElement>(".surface")!;
      const ink=box.querySelector<HTMLElement>(".ink")!;
      const em=parseFloat(getComputedStyle(box).fontSize);
      const pin=ink.querySelector(".pin")!.getBoundingClientRect().top;
      // KaTeX struts measure its line layout. SVG text ink and path
      // bounds have different meanings, so use both engines' viewports.
      const frames=[...ink.querySelectorAll(":scope > svg, :scope > .katex > .katex-html > .base > .strut")]
        .map(e=>e.getBoundingClientRect());
      const w=ink.getBoundingClientRect().width/em;
      const r=(pin-Math.min(...frames.map(f=>f.top)))/em;
      const d=(Math.max(...frames.map(f=>f.bottom))-pin)/em;
      const b=(pin-box.getBoundingClientRect().top)/em;
      const scroll=cell.querySelector(".scroll")!;
      return {label,values:[w,r,d,b],em,overflow:scroll.scrollWidth-scroll.clientWidth};
    });
    return {id:row.id,source:row.querySelector("code")!.textContent,cells};
  }));
}

type Row=Awaited<ReturnType<typeof extents>>[number];
function format(v:number){
  const s=v.toFixed(3);
  return s==="-0.000"?"0.000":s.replace("-","−");
}
function line(row:Row,i:number,style:string){
  const [kp,ka,mj]=row.cells.map(c=>c.values);
  const absolute=(m:number[]|undefined)=>m?m.map(format).join(" / "):"Gap";
  const delta=(m:number[]|undefined)=>kp&&m?absolute(kp.slice(0,3).map((v,i)=>v-m[i]!)):"—";
  const query=style==="display"?"":"&style=inline";
  const link="http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1"+query+"#"+row.id;
  return "| ["+String(i+1).padStart(2,"0")+" "+cases[i]!.title+"]("+link+") | "+
    [absolute(kp),absolute(ka),absolute(mj),delta(ka),delta(mj)].join(" | ")+" |";
}

test("typesetting extents compare twelve fixed rows against independent references",async({page,browser},info)=>{
  console.log("EXTENT ENV",browser.version(),await page.evaluate(()=>[navigator.platform,devicePixelRatio]));
  for(const style of ["display","text"] as const){
    for(const [width,size] of [[1440,30],[375,22]] as const){
      const rows=await extents(page,style,width,size);
      expect(rows.map(r=>r.id)).toEqual(cases.map(c=>c.id));
      let drift=0,modelError=0;
      rows.forEach((row,i)=>{
        const fixture=cases[i]!;
        expect(row.source).toBe(tex(fixture.notation));
        expect(row.cells.map(c=>c.label)).toEqual(["KP prototype","KaTeX","MathJax"]);
        const baselines:number[]=[];
        for(const [j,cell] of row.cells.entries()){
          if(!cell.values){
            expect([j,row.id]).toEqual([0,"stretch"]);
            expect(cell.gap).toContain("assembled delimiter");
            continue;
          }
          expect(cell.em).toBe(size);
          expect(cell.values.every(Number.isFinite)).toBe(true);
          baselines.push(cell.values[3]!);
          if(j===0){
            const m=layout(fixture.notation,style);
            [m.width,m.rise,m.depth].forEach((v,k)=>{
              modelError=Math.max(modelError,Math.abs(v-cell.values![k]!)*size);
            });
          }
        }
        expect(baselines.length).toBe(row.id==="stretch"?2:3);
        drift=Math.max(drift,(Math.max(...baselines)-Math.min(...baselines))*size);
        if(width===1440)console.log("EXTENT ROW "+style+" "+line(row,i,style));
      });
      const overflow=rows.filter(r=>r.cells.some(c=>c.overflow)).map(r=>r.id);
      console.log("EXTENT CHECK",style,width,{drift,modelError,overflow});
      expect(drift).toBeLessThan(.1);
      expect(modelError).toBeLessThan(.1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
      const pictures=width===1440?["nested","continued","matrix","sum","fences"]:["sum","radical"];
      for(const id of pictures)
        await page.locator("#"+id).screenshot({path:info.outputPath(style+"-"+width+"-"+id+".png")});
    }
  }
});
