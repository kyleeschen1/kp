import {button,number} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {laws,cardPaths,progressOn,type Chart} from "./diagram-model.ts";
import {chart} from "./diagram-ink.ts";
import "./diagram.css";

function reading(root:HTMLElement,which:Chart){
  const maps=which==="maps";
  root.innerHTML=`<div class="controls settings"></div>
    <div class="pairing line">
      <figure><figcaption>${maps?"The four maps":"All links, before the direct path closes"}</figcaption><div class="paper"></div></figure>
      <figure><figcaption>${maps?"Same maps, new positions":"Connections at this instant"}</figcaption><div class="moving"></div></figure>
    </div>
    <div class="controls routes"></div>
    <div class="pairing line">
      <section>
        <h3>Trace one path</h3><input type="range" aria-label="Follow an arrow" min="0" max="1000">
        <div class="controls definitions"></div>
        <p class="selected-rule" role="status"></p><p class="note limit"></p>
      </section>
      <section><div class="values"></div><p class="judgment"></p></section>
    </div>
    <div class="scrub"></div>
    <p class="note foot line"></p>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let m:2|3=2,t=-1,i=0,p=0,tight=false;
  const data=()=>{
    if(maps)return laws(m,t);
    return {paths:cardPaths(),verdict:"Links here are possible next stops. Reading the label t² does not tell you to square an input."};
  };
  let model=data();
  const path=()=>model.paths[i]!;
  const scrub=root.querySelector<HTMLInputElement>("section input")!;
  scrub.value="250";
  function select(edge:string){
    player.pause();
    if(!path().arrows.some(a=>a.id===edge))i=model.paths.findIndex(r=>r.arrows.some(a=>a.id===edge));
    const j=path().arrows.findIndex(a=>a.id===edge);
    scrub.valueAsNumber=Math.round((j+.5)*1000/path().arrows.length);
    update();
  }
  const paper=chart(at(".paper"),which,model.paths,select);
  const moving=chart(at(".moving"),which,model.paths,select);
  const routeButtons=model.paths.map(({name},index)=>button(at(".routes"),name,()=>{
    player.pause();i=index;scrub.value="0";update();
  }));
  const settings=at(".settings");
  const rules=([2,3] as const).map(k=>button(settings,"k(t) = "+k+"t",()=>{
    player.pause();m=k;model=data();update();
  }));
  const tests=[-1,0,2].map(value=>button(settings,"t = "+number(value),()=>{
    player.pause();t=value;model=data();update();
  }));
  const crowd=button(settings,"Bring B and E close",()=>{
    player.pause();tight=!tight;update();
  });
  crowd.hidden=maps;
  for(const b of [...rules,...tests])b.hidden=!maps;
  const keys=[...new Set(model.paths.flatMap(r=>r.arrows.map(a=>a.id)))];
  const arrows=keys.map(id=>button(at(".definitions"),id,()=>select(id)));
  const record=model.paths.map(()=>at(".values").appendChild(document.createElement("p")));
  at(".foot").textContent=maps?"A, B, C and D each stand for the real line. The highlighted arrow is part of the selected route. Choose its name or its line to read its definition.":
    "A copy of the label t² travels from the key to stop G. The directed cycle stays intact. Select any link to read its definition.";
  function paint(pos:number){
    p=pos;
    const q=scrub.valueAsNumber/1000;
    const scene=moving(p,path(),q,tight,true);
    const active=progressOn(path(),q).arrow;
    const available=scene.wires.some(w=>w.id===active.id);
    const note=scene.gap?"B still leads to E. Only four units separate the circles, too little for its arrowhead.":
      !available?"The highlighted link exists on paper, but is closed in the moving view.":maps?
        "The small dot follows your path through the moving drawing.":scene.status;
    if(at(".limit").textContent!==note)at(".limit").textContent=note;
  }
  function update(){
    rules.forEach((b,k)=>b.setAttribute("aria-pressed",String(k+2===m)));
    tests.forEach((b,k)=>b.setAttribute("aria-pressed",String([-1,0,2][k]===t)));
    crowd.setAttribute("aria-pressed",String(tight));
    routeButtons.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===i)));
    const q=scrub.valueAsNumber/1000;
    paper(maps?0:.75,path(),q,false,false);
    const {arrow}=progressOn(path(),q);
    const all=model.paths.flatMap(r=>r.arrows);
    arrows.forEach((b,j)=>{
      const a=all.find(a=>a.id===keys[j])!;
      b.textContent=a.title;
      b.setAttribute("aria-pressed",String(a.id===arrow.id));
    });
    scrub.setAttribute("aria-valuetext",arrow.title+" · "+Math.round(q*100)+" percent of the route");
    at(".selected-rule").textContent=arrow.from+" → "+arrow.to+" · "+arrow.definition;
    model.paths.forEach((row,k)=>{
      record[k]!.textContent=row.name+"   ·   "+row.reason;
      record[k]!.classList.toggle("active",k===i);
    });
    at(".judgment").textContent=model.verdict;
    paint(p);
  }
  const player=timeline(at(".scrub"),{id:which,label:maps?"Turn the square":"Change the route",
    durationMs:maps?2250:7600,stops:maps?["Square","Diamond"]:["Rows","Cycle","Copy","Connect","Replace"],paint,
    reading:b=>maps?"Change only the shape.":b<2?"The links stay fixed.":b<3?"Join the new stop.":"Close the direct route."});
  scrub.oninput=()=>{player.pause();update();};
  update();
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="chart-study"><div class="controls kinds"></div><div class="diagrams"></div></section>`;
  const host=root.querySelector<HTMLElement>(".diagrams")!;
  let current:ReturnType<typeof reading>|undefined;
  const tabs=(["maps","cards"] as const).map((kind,i)=>button(root.querySelector(".kinds")!,i?"Changing network":"Commutative square",()=>open(kind)));
  function open(which:Chart){
    current?.dispose();
    tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===(which==="maps"?0:1))));
    current=reading(host,which);
  }
  open(new URL(location.href).searchParams.get("case")==="cards"?"cards":"maps");
  return {pause:()=>current?.pause(),dispose(){current?.dispose();root.replaceChildren();}};
}
