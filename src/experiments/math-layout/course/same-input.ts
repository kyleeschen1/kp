import "katex/dist/katex.css";
import { LayoutGap } from "../layout-values.ts";
import {tex} from "../cases.ts";
import {mathML} from "../face/reading.ts";
import { comparisons,packs,prepareComparison } from "../face/comparison.ts";
import { loadMathJax } from "../references.ts";
import { comparisonRow } from "./comparison-row.ts";
import "./same-input.css";

type Row=Awaited<ReturnType<typeof comparisonRow>>;
export function mount(root:HTMLElement){
  const request=new URLSearchParams(location.search);
  root.innerHTML=`<div class="proofsheet panel">
    <div class="controls">
      <select id="set" aria-label="Collection"></select>
      <label><input id="inline" type="checkbox"> Inline</label>
      <label><input id="guides" type="checkbox"> Guides</label>
      <label><input id="overlay" type="checkbox"> Overlay KP</label>
      <label><input id="rank" type="checkbox"> Largest differences first</label>
      <label>Size <select id="size"></select></label>
    </div>
    <div class="controls type-controls">
      <label>KP weight <select id="weight"><option value="thin">Thin · native</option><option value="regular">Regular · reinforced</option></select></label>
      <label>Contents <select id="contents"><option value="standard">Full</option><option value="bounded">Bounded</option></select></label>
      <label>Integral limits <select id="limits"><option value="attached">Attached</option><option value="original">Original</option></select></label>
      <label>Angles <select id="angles"><option value="long">Extend to 6 em</option><option value="font">Font only</option></select></label>
      <label><input id="open-pairs" type="checkbox"> Open italic pairs</label>
    </div>
    <p class="note" id="report" role="status"></p>
    <p class="note">Guides show the baseline, reserved space and native KP ink in em. The sources share a type size.</p>
    <details class="note"><summary>What changes in KP?</summary>
      <p>Regular adds a 0.016 em stroke to the thin outlines without changing their spacing. Bounded scales the contents of roots and fences to at least 90% and keeps scripts at or above half size.</p>
      <p>Open italic pairs reserves a full rule of white space even with the extra stroke. Inspect PT, VV and Vb in Stress cases.</p>
      <p>Attached brings the lower integral limit closer to the tail and gives it more room to the right.
      The last fixed angle spans 3 em. In the extended study only its straight sides grow. Try the inner products in Stress cases.</p>
    </details>
    <div id="references"></div>
  </div>`;
  const controller=new AbortController(),signal=controller.signal;
  const at=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const select=(q:string)=>root.querySelector<HTMLSelectElement>(q)!;
  const check=(q:string)=>root.querySelector<HTMLInputElement>(q)!;
  const sheet=at(".proofsheet"),table=at("#references"),report=at("#report");
  const group=select("#set"),size=select("#size"),inline=check("#inline"),rank=check("#rank");
  const guides=check("#guides"),overlay=check("#overlay");
  const contents=select("#contents"),weight=select("#weight"),angles=select("#angles"),limits=select("#limits");
  const open=check("#open-pairs");open.checked=request.get("pairs")==="open";
  for(const picker of [contents,weight,angles,limits]){
    picker.value=request.get(picker.id)??picker.value;
    if(!picker.value)throw new LayoutGap(picker.id,"Choose a listed type treatment.");
  }
  for(const [key,title] of Object.entries(packs)){
    const count=comparisons.filter(item=>item.pack===key).length;
    group.add(new Option(title+" · "+count,key));
  }
  group.add(new Option("All expressions · "+comparisons.length,"all"));
  group.value=request.get("set")??"operators";
  if(!group.value)throw new LayoutGap("set","Choose a listed collection.");
  for(const px of [18,24,27,32,42])size.add(new Option(px+" px",String(px)));
  size.value=request.get("px")??"27";
  if(!size.value)throw new LayoutGap("px","Choose a listed type size.");
  guides.checked=request.get("guides")==="1";
  inline.checked=request.get("style")==="inline";
  rank.checked=request.get("rank")==="1";overlay.checked=request.get("overlay")==="1";
  const address=()=>"?"+new URLSearchParams({view:"same-input",set:group.value,style:inline.checked?"inline":"display",
    contents:contents.value,weight:weight.value,limits:limits.value,angles:angles.value,pairs:open.checked?"open":"normal",
    px:size.value,guides:guides.checked?"1":"0",overlay:overlay.checked?"1":"0",rank:rank.checked?"1":"0"});
  function options(){
    sheet.classList.toggle("draw-guides",guides.checked);
    sheet.classList.toggle("overlay-kp",overlay.checked);
    table.style.setProperty("--type",size.value+"px");
  }
  const engine=loadMathJax().catch((e:unknown)=>e instanceof Error?e:new Error(String(e)));
  let ticket=0;
  let rows:Row[]=[];
  function fit(width:number){
    for(const r of rows)r.fit(width,Number(size.value));
  }
  const observer=new ResizeObserver(entries=>{
    const width=entries[0]?.contentRect.width;
    if(width)fit(width);
  });
  observer.observe(table);
  function measure(){
    options();
    for(const r of rows)r.weight(weight.value==="regular");
    const metrics=rows.map(r=>r.read(Number(size.value)));
    const width=table.clientWidth;
    const status=address();
    const results=rows.map((r,i)=>({row:r.row,delta:r.show(metrics[i]!,status)}));
    fit(width);
    const ordered=rank.checked?results.sort((a,b)=>b.delta-a.delta):results;
    if(ordered.some((r,i)=>r.row!==table.children[i]))table.replaceChildren(...ordered.map(r=>r.row));
    const ready=results.filter(r=>r.row.dataset["status"]==="measured").length;
    report.textContent=`${ready} of ${results.length} expressions measured in all three engines.${ready<results.length?" See each affected column for its location.":""}`;
    table.dataset["state"]="ready";
  }
  async function refresh(initial=false){
    const mine=++ticket,pack=group.value,display=!inline.checked;
    table.dataset["state"]="loading";rows=[];table.replaceChildren();
    report.textContent="Preparing local comparisons…";
    options();
    const list=comparisons.filter(s=>pack==="all"||s.pack===pack);
    const next:Row[]=[];
    const jax=await engine;
    for(const item of list){
      if(mine!==ticket||signal.aborted)return;
      let example;
      try{
        example=prepareComparison(item.id,display,{optics:contents.value==="bounded"?"bounded":"standard",
          angles:angles.value==="long"?"long":"font",attached:limits.value==="attached",openPairs:open.checked});
      }catch(e){
        if(!(e instanceof LayoutGap)||item.kind!=="formula")throw e;
        example={sample:item,box:null,source:tex(item.input),math:mathML(item.input,display),repair:e};
      }
      next.push(await comparisonRow(example,display,jax));
    }
    if(mine!==ticket||signal.aborted)return;
    table.append(...next.map(r=>r.row));
    // Discover fonts used by the actual rows before awaiting readiness.
    void table.offsetWidth;
    await document.fonts.ready;
    if(mine!==ticket||signal.aborted)return;
    rows=next;measure();
    if(initial&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  function run(initial=false){
    refresh(initial).catch((error:unknown)=>{
      if(signal.aborted)return;
      table.dataset["state"]="repair";
      report.textContent=error instanceof LayoutGap?error.path+" · "+error.message:"Cannot compare this collection. "+String(error);
    });
  }
  for(const picker of [group,inline,contents,angles,limits,open])picker.addEventListener("change",()=>run(),{signal});
  for(const picker of [size,rank,guides,overlay,weight])picker.addEventListener("change",()=>{if(rows.length)measure();else options();},{signal});
  table.addEventListener("click",async event=>{
    if(!(event.target instanceof HTMLButtonElement))return;
    const section=event.target.closest(".copy-source")!;
    const text=section.querySelector("textarea")!,status=section.querySelector('[role="status"]')!;
    try{
      await navigator.clipboard.writeText(text.value);
      status.textContent="TeX copied.";
    }catch{
      if(!text.isConnected)return;
      text.select();status.textContent="Source selected. Use the copy command.";
    }
  },{signal});
  run(true);
  return {dispose(){controller.abort();observer.disconnect();ticket++;}};
}
