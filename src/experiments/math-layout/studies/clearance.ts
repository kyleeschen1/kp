import {examples,extraction} from "./extract.ts";
import {timeline} from "../night/timeline.ts";
import {svg} from "../night/dom.ts";
import {face} from "../face/math-face.ts";
import {outline} from "../face/outlines.ts";
import {notationView} from "../course/notation-view.ts";
import {splitMs} from "../lesson-time.ts";
import "./study.css";

type Model=ReturnType<typeof extraction>;
function surface(host:HTMLElement,{from,to,law}:Model){
  const width=Math.max(from.width,to.width)+.6;
  const h=Math.max(from.rise,to.rise)+.22,d=Math.max(from.depth,to.depth)+.22;
  const canvas=svg(host,"svg",{viewBox:`${-width/2} ${-h} ${width} ${h+d}`,"aria-hidden":"true"});
  canvas.style.width=width+"em";
  const slots=law.sample(0).marks.map(({part,key,carried})=>
    svg(canvas,"path",{"data-part":part,"data-address":key,fill:carried?"var(--accent)":"currentColor"}));
  const data=document.createElement("p");
  data.className="note";
  host.after(data);
  return (s:ReturnType<typeof law.sample>)=>{
    s.marks.forEach(({mark:m,x,y,sx,sy},i)=>{
      const path=slots[i]!;
      const glyph=m.kind==="glyph";
      const k=glyph?1/face.units:1;
      const d=glyph?outline(m.glyph.id,m.id):`M0 ${-m.height/2}h1v${m.height}H0Z`;
      if(path.getAttribute("d")!==d)path.setAttribute("d",d);
      path.setAttribute("transform",`translate(${x} ${y}) scale(${sx*k} ${sy*k*(glyph?-1:1)})`);
    });
    data.textContent=s.gap>0?`Clear by at least ${s.gap.toFixed(3)} em`:`Bounds overlap by ${(-s.gap).toFixed(3)} em`;
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="controls panel">
    <select aria-label="Extraction"></select>
    <select aria-label="Compare with"><option value="simultaneous">Move together</option><option value="fixed">Fixed 40% delay</option></select>
    <span class="note" id="condition"></span></div>
    <div class="pairing experiments">
      <section><h2>Wait for clearance</h2><div class="scene"></div></section>
      <section><h2>Move together</h2><div class="scene"></div></section>
    </div><div class="clock"></div>
    <div class="line pairing"><div class="formula math-scroll"></div><div class="formula math-scroll"></div></div>
    <p class="lesson-note"></p><p class="crosslink"><a href="?view=factor&at=375">Inspect the move inside the complete derivation</a></p>`;
  const [pick,choice]=root.querySelectorAll("select");
  for(const [id,title] of examples)pick!.add(new Option(title,id));
  const query=new URLSearchParams(location.search);
  pick!.value=query.get("case")??"same";
  if(query.get("compare")==="fixed")choice!.value="fixed";
  let current=.5,timer:ReturnType<typeof timeline>|undefined;
  function render(){
    timer?.dispose();
    const model=extraction(pick!.value),{law,from,to}=model;
    const comparison=choice!.value==="fixed"?"fixed":"simultaneous";
    root.querySelector("#condition")!.textContent=model.assume;
    root.querySelectorAll("h2")[1]!.textContent=choice!.selectedOptions[0]!.textContent;
    const [primary,control]=Array.from(root.querySelectorAll<HTMLElement>(".scene"),host=>{
      host.replaceChildren();
      host.nextElementSibling?.remove();
      return surface(host,model);
    });
    root.querySelectorAll<HTMLElement>(".formula").forEach((el,i)=>{
      el.replaceChildren();notationView(el,i?model.last:model.first);
    });
    const width=(n:number)=>n.toFixed(3);
    const bar=(s:typeof law.start)=>width(s.bar.right-s.bar.left);
    root.querySelector(".lesson-note")!.textContent=`The expression goes from ${width(from.width)} to ${width(to.width)} em. The bar goes from ${bar(law.start)} to ${bar(law.end)} em. The descent starts ${Math.round(splitMs*law.descend)} ms into a ${splitMs} ms move.${model.id==="two"||model.id==="four"?" The smaller fraction letters switch to their full forms as the group descends.":""}`;
    timer=timeline(root.querySelector(".clock")!,{
      label:"Inspect the separation",id:"extract."+model.id,initial:current,readQuery:!timer,durationMs:splitMs,
      stops:["In the numerator","Beside the quotient"],
      reading:p=>law.sample(p).phase,
      paint:p=>{current=p;primary!(law.sample(p));control!(law.sample(p,comparison));}
    });
  }
  pick!.onchange=choice!.onchange=render;
  render();
  return {pause:()=>timer?.pause(),dispose:()=>timer?.dispose()};
}
