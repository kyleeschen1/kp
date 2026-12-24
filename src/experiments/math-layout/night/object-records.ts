import {button} from "./dom.ts";
import {commission,key,records,routes,type Topic} from "./example-records.ts";
import {both} from "./inverse-example.ts";
import "./object-records.css";

function paragraph(host:HTMLElement,body:string,style=""){
  const p=document.createElement("p");
  p.className=style;
  p.textContent=body;
  host.append(p);
}
export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel object-records">
    <div class="controls" id="record"></div>
    <div class="controls" id="purpose"></div>
    <label><input type="checkbox"> Include the determinant test</label>
    <div class="pairing line">
      <div id="proposal"><p class="eyebrow" id="chosen-purpose"></p><h2></h2><div class="story"></div></div>
      <div>
        <h3>What the request assumes</h3><p id="requires"></p><p class="note" id="condition"></p>
        <div class="line"><h3>Available material</h3><div id="demos"></div></div>
      </div>
    </div>
    <div class="line"><h3>Try a new case</h3><div id="transfer"></div></div>
    <details id="evidence" class="line"><summary>Check the evidence behind this entry</summary><div></div></details>
    <details class="line" id="further"><summary>Notation, limitations and related objects</summary><div></div></details>
    <details class="line" id="packet"><summary>Inspect the local tutor input as JSON</summary>
      <p class="note">Source, purpose, evidence, example and question. Keep the answer key separate. No model is called.</p><pre></pre>
    </details>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const include=root.querySelector<HTMLInputElement>("input")!;
  let topic:Topic="inverse",index=0;
  const topics=["inverse","hessian"] as const;
  const tabs=topics.map(t=>button(at("#record"),records[t].title,()=>{topic=t;index=0;prepare();}));
  let tasks:HTMLButtonElement[]=[];
  function prepare(){
    at("#purpose").replaceChildren();
    tasks=routes[topic].map((r,i)=>button(at("#purpose"),r.name,()=>{index=i;render();}));
    include.parentElement!.hidden=topic!=="inverse";
    render();
  }
  function render(){
    const record=records[topic];
    const packet=commission(topic,record.revision,index,topic==="inverse"&&include.checked);
    tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(topic===topics[i])));
    tasks.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
    at("#chosen-purpose").textContent=packet.purpose+" · "+packet.revision;
    at("#proposal h2").textContent=record.title;
    const story=at(".story");
    story.replaceChildren();
    for(const p of [packet.definition,packet.example,packet.step,...packet.optional])paragraph(story,p);
    paragraph(story,"Where it fails","eyebrow");
    paragraph(story,packet.failure);
    at("#requires").textContent=packet.prerequisites.join(" · ");
    at("#condition").textContent=packet.condition;
    const demos=at("#demos");
    demos.replaceChildren();
    for(const d of record.demos){
      if(d.kind==="gap"){
        paragraph(demos,"Missing · "+d.label,"note");
        continue;
      }
      const a=document.createElement("a");
      a.href=d.href;
      a.textContent=(d.kind==="related"?"Related · ":"Exact · ")+d.label;
      if(d.href==="#evidence")a.onclick=()=>{root.querySelector<HTMLDetailsElement>("#evidence")!.open=true;};
      demos.append(a);
    }
    const evidence=at("#evidence div");
    evidence.replaceChildren();
    if(topic==="inverse"){
      both.forEach((product,i)=>paragraph(evidence,(i?"BA":"AB")+" = "+JSON.stringify(product.value),"math"));
      paragraph(evidence,"For AB the upper-right entry is 1 × (−1) + 1 × 1. For BA it is 1 × 1 + (−1) × 1.");
    }else for(const f of records.hessian.evidence)
      paragraph(evidence,"a = "+f.coefficient+"   ·   gradient "+JSON.stringify(f.gradient)+"   ·   H = "+
        JSON.stringify(f.hessian)+"   ·   f(0, 1) = "+f.sectionAtOne+"   ·   "+f.origin);
    for(const r of record.roles)paragraph(evidence,r.name+" · "+r.meaning,"note");
    const further=at("#further div");
    further.replaceChildren();
    for(const p of [packet.syntax,packet.caution,packet.related])paragraph(further,p);
    const transfer=at("#transfer");
    transfer.replaceChildren();
    paragraph(transfer,packet.check.text);
    const show=button(transfer,"Check the new case",()=>{
      const solution=key(topic,packet.revision,packet.check.id);
      paragraph(transfer,solution.text+"  "+JSON.stringify(solution.result));
      show.disabled=true;
    });
    at("#packet pre").textContent=JSON.stringify(packet,null,2);
  }
  include.onchange=render;
  prepare();
  return {dispose(){root.replaceChildren();}};
}
