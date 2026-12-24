import { extent } from "../face/box.ts";
import { distance,prepareComparison } from "../face/comparison.ts";
import { drawBox } from "../face/paint.ts";
import { referenceSlot } from "../reference-slot.ts";
import { katexHtml,mathJaxSvg } from "../references.ts";

const engines=["KP Equation","KaTeX","MathJax"];
type Comparison=ReturnType<typeof prepareComparison>;
type Engine=Parameters<typeof mathJaxSvg>[0];

function cell(art:Element|Error,index:number,example:Comparison){
  const section=document.createElement("div");
  section.className="sample";
  section.innerHTML=`<h3>${engines[index]}</h3><div class="viewport" aria-hidden="true">
    <div class="area"><span class="print"><span class="pin"></span></span>
      <span class="slot"></span></div></div><p class="dimensions note"></p>`;
  const print=section.querySelector<HTMLElement>(".print")!;
  const area=section.querySelector<HTMLElement>(".area")!;
  const detail=section.querySelector<HTMLElement>(".dimensions")!;
  if(art instanceof Error){
    section.querySelector(".viewport")!.remove();
    detail.textContent=art.message;
    return {section,print,area,detail,error:true};
  }
  print.prepend(art);
  if(index){
    const copy=document.createElement("span");copy.className="comparison-overlay";
    drawBox(copy,example.box,example.source);
    area.append(copy);
    copy.style.marginTop=-example.box.rise+"em";
  }else{
    const b=extent(example.box.marks);
    const outline=document.createElement("span");
    outline.className="visible-ink";
    const style=outline.style;
    style.marginLeft=b.left+"em";style.marginTop=b.top+"em";
    style.width=(b.right-b.left)+"em";style.height=(b.bottom-b.top)+"em";
    area.append(outline);
  }
  return {section,print,area,detail,error:false};
}

export async function comparisonRow(example:Comparison,display:boolean,engine:Engine|Error){
  const {sample,source,box}=example;
  const row=document.createElement("article");
  row.id=sample.id;row.className="comparison-row";
  row.innerHTML=`<div class="row-head">
    <h2><a></a></h2><span class="difference note"></span></div><p class="prompt"></p>
    <div class="spoken"></div><div class="three"></div>
    <details class="copy-source"><summary>Source and measurements</summary>
      <textarea rows="2" aria-label="Settled TeX" readonly></textarea>
      <div class="controls"><button type="button">Copy TeX</button><span role="status" class="note"></span></div>
      <p class="note ink-data"></p>
      <details><summary>MathML</summary><pre></pre></details>
    </details>`;
  const heading=row.querySelector("a")!;
  heading.textContent=sample.title;
  row.querySelector(".prompt")!.textContent=sample.question;
  row.querySelector(".spoken")!.innerHTML=example.math;
  row.querySelector("pre")!.textContent=example.math;
  row.querySelector("textarea")!.value=source;
  const kp=drawBox(document.createElement("span"),box,source).view;
  const ka=katexHtml(source,display);
  const jax=engine instanceof Error?engine:await mathJaxSvg(engine,source,display)
    .catch((e:unknown)=>e instanceof Error?e:new Error(String(e)));
  const cells=[kp,ka,jax].map((art,i)=>cell(art,i,example));
  row.querySelector(".three")!.append(...cells.map(c=>c.section));
  const b=extent(box.marks);
  row.querySelector(".ink-data")!.textContent=`KP ink extends from ${b.left.toFixed(3)} to ${b.right.toFixed(3)} em horizontally, ${(-b.top).toFixed(3)} em above and ${b.bottom.toFixed(3)} em below the baseline. ${box.marks.length} visible pieces.`;
  function read(size:number){
    return cells.map(c=>c.error?undefined:referenceSlot(c.print,size,sample.id));
  }
  function show(metrics:ReturnType<typeof read>,address:string){
    const good=metrics.filter(m=>m!==undefined);
    const peak=Math.max(...good.map(m=>m.rise)),depth=Math.max(...good.map(m=>m.depth));
    const wide=Math.max(...good.map(m=>m.width));
    heading.href=address+"#"+row.id;
    row.style.setProperty("--height",(peak+depth+.9)+"em");
    row.style.setProperty("--base",(peak+.45)+"em");
    row.style.setProperty("--width",(wide+.9)+"em");
    metrics.forEach((m,i)=>{
      if(!m)return;
      const c=cells[i]!;
      c.area.style.setProperty("--offset",m.offset+"em");
      c.area.style.setProperty("--rise",m.rise+"em");
      c.area.style.setProperty("--slot-width",m.width+"em");
      c.area.style.setProperty("--slot-height",(m.rise+m.depth)+"em");
      c.detail.textContent=`W ${m.width.toFixed(3)}  ↑ ${m.rise.toFixed(3)}  ↓ ${m.depth.toFixed(3)}`;
    });
    const baseline=metrics[0]!;
    const deviations=metrics.flatMap((m,i)=>i&&m?[{...distance(baseline,m),engine:engines[i]}]:[]);
    const largest=deviations.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change))[0];
    const difference=row.querySelector(".difference")!;
    difference.textContent=largest?`Largest difference · KP ${largest.key} ${largest.change>0?"+":""}${largest.change.toFixed(3)} em vs ${largest.engine}`:"No reference measurements.";
    const change=largest?Math.abs(largest.change):0;
    row.dataset["delta"]=String(change);
    row.dataset["status"]=good.length===3?"measured":"incomplete";
    return change;
  }
  function fit(px:number,size:number){
    const w=parseFloat(row.style.getPropertyValue("--width"))*size;
    row.classList.toggle("wide",w*3+24>px);
  }
  return {row,read,show,fit};
}
