import {notationView} from "../course/notation-view.ts";
import {face} from "../face/math-face.ts";
import {paintMark,place} from "../face/paint.ts";
import {distributionMs} from "../lesson-time.ts";
import {LayoutGap} from "../layout-values.ts";
import {svg} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {examples,isStructure} from "./structure-examples.ts";
import {brace,bracePath,structureMotion} from "./structure-motion.ts";
import "./structures.css";

function under(host:SVGElement){
  return svg(host,"path",{class:"grouping",stroke:"var(--accent)",fill:"none","stroke-width":.04});
}
function paint(host:HTMLElement,plan:ReturnType<typeof structureMotion>){
  const {tracks,left,right,rise,depth,shafts,example,name}=plan;
  const image=svg(host,"svg",{viewBox:`${-left} ${-rise} ${left+right} ${rise+depth}`,role:"img"});
  image.style.width=(left+right)+"em";
  const plane=svg(image,"g");
  const paths=tracks.map(({to,color})=>{
    const path=paintMark(plane,to);
    if(color)path.setAttribute("color",to.roles[0]==="thirds"?"var(--relation)":"var(--accent)");
    return path;
  });
  const bar=name==="brace"?under(plane):undefined;
  const joints=shafts.map(({id})=>svg(plane,"path",{"data-assembly":id,
    transform:`scale(${1/face.units} ${-1/face.units})`,fill:"currentColor"}));
  let previous=-1;
  return (p:number)=>{
    const {t,offset,poses,brace}=plan.sample(p);
    image.setAttribute("aria-label",p===0?example.before:p===1?example.after:example.change);
    plane.setAttribute("transform",`translate(${offset} 0)`);
    poses.forEach(({x,y,opacity},i)=>{
      const m=tracks[i]!.to,path=paths[i]!;
      place(path,{...m,x,y});
      path.setAttribute("opacity",String(opacity));
      if(name==="fraction"&&(m.roles.includes("half")||m.roles.includes("thirds"))){
        const first=m.roles.includes("half");
        path.setAttribute("data-parent",p<.26?(first?"f":"g"):p>.74?(first?"g":"f"):"transit");
      }
    });
    if(bar&&brace)bar.setAttribute("d",brace);
    if(t===previous)return;
    previous=t;
    shafts.forEach((shaft,i)=>{
      const {d,count}=shaft.outline(t);
      joints[i]!.setAttribute("d",d);
      joints[i]!.setAttribute("data-pieces",String(count));
    });
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section id="structures" class="panel">
    <label>Change <select>${Object.entries(examples).map(([id,e])=>`<option value="${id}">${e.title}</option>`).join("")}</select></label>
    <p class="problem"></p>
    <div class="construction"></div><div class="clock"></div>
    <div class="pairing line still"><figure></figure><figure></figure></div>
    <p class="crosslink">Follow a longer calculation · <a href="?view=integral&at=315">Split an integral</a> ·
      <a href="?view=integral&at=900">Watch x + 1 change roles</a></p></section>`;
  const select=root.querySelector<HTMLSelectElement>("select")!;
  select.value=new URLSearchParams(location.search).get("case")??"radical";
  let player:ReturnType<typeof timeline>|undefined,at=0;
  function setup(){
    player?.dispose();
    const name=select.value;
    if(!isStructure(name))throw new LayoutGap("case","Choose a supported change.");
    const plan=structureMotion(name);
    const {example}=plan;
    root.querySelector(".problem")!.textContent=example.question;
    const host=root.querySelector<HTMLElement>(".construction")!;
    host.replaceChildren();
    const draw=paint(host,plan);
    root.querySelectorAll<HTMLElement>(".still figure").forEach((element,i)=>{
      const after=i===1;
      element.replaceChildren();
      const {view}=notationView(element,after?plan.target:plan.source);
      if(name==="brace"){
        const {left,right}=brace(after?plan.b:plan.a,after);
        under(view).setAttribute("d",bracePath(left,right));
        view.style.marginBottom=".6em";
      }
      const caption=document.createElement("figcaption");
      caption.textContent=after?example.after:example.before;
      element.append(caption);
    });
    player=timeline(root.querySelector(".clock")!,{
      id:"structure."+name,label:example.title,stops:["Before","After"],initial:at,readQuery:!player,
      durationMs:distributionMs,reading:p=>p===0?example.before:p===1?example.after:example.change,
      paint:p=>{at=p;draw(p);}
    });
  }
  setup();select.onchange=setup;
  return {pause:()=>player?.pause(),dispose(){player?.dispose();select.onchange=null;}};
}
