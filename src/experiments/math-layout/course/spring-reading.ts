import { shelfUrl } from "./catalog.ts";
import { LayoutGap } from "../layout-values.ts";
import { number, button } from "../night/dom.ts";
import { levels,levelFrom,skills,explanations,available,type Section } from "./levels.ts";
import { dictionary,formula,scope,symbolFor,type SymbolName } from "./spring-math.ts";
import type { Instant } from "./orbit.ts";
import type { Run } from "./spring-run.ts";
import "./spring-reading.css";

export function levelSwitch(lab:HTMLElement,search:URLSearchParams){
  const top=document.createElement("div");
  top.className="controls level-switch";
  top.innerHTML=`<label>Background <select id="level"></select></label>
    <a href="#teaching">Read the explanation ↓</a>`;
  lab.prepend(top);
  const selector=top.querySelector("select")!;
  for(const [id,spec] of Object.entries(levels))selector.add(new Option(spec.name,id));
  selector.value=levelFrom(search.get("level"));
  return selector;
}

export function springReading(lab:HTMLElement,search:URLSearchParams,signal:AbortSignal,commit:()=>void){
  const panel=lab.querySelector<HTMLElement>("#teaching")!;
  const selector=levelSwitch(lab,search);
  panel.innerHTML=`<h2>One horizontal spring</h2>
    <p>Measure from the relaxed position. Assume an ideal spring on a frictionless track with no outside push after release.</p>
    <div class="notation-help">
      <div class="controls" id="choose-role"></div>
      <p id="definition-title"></p><p id="definition-meaning"></p><p id="definition-links" class="note"></p><a id="definition-entry" class="note">Open the definition and its uses</a>
    </div>
    <div id="sections"></div>
    <details><summary>What does this reading assume?</summary><p id="known"></p><ul id="missing"></ul></details>`;
  const at=(key:string)=>panel.querySelector<HTMLElement>(key)!;
  let role:SymbolName=search.has("role")?symbolFor(search.get("role")!):"x";
  let nodes:HTMLElement[]=[];
  let buttons:HTMLButtonElement[]=[];
  let readings:Map<Section,HTMLElement>=new Map();
  const present=()=>nodes.some(n=>n.dataset["symbol"]===role);
  const help=at(".notation-help");
  function highlight(){
    if(!present()&&!help.hidden)throw new LayoutGap("role","Choose a symbol introduced by this reading.");
    for(const n of nodes)n.classList.toggle("chosen",n.dataset["symbol"]===role);
    for(const b of buttons)b.setAttribute("aria-pressed",String(b.dataset["role"]===role));
    for(const graph of lab.querySelectorAll<HTMLElement>("[data-trace]"))
      graph.classList.toggle("inspecting",!help.hidden&&graph.dataset["trace"]===role);
    at("#definition-meaning").textContent=dictionary[role][3];
    const entries:Partial<Record<SymbolName,string>>={k:"spring.k",x:"spring.x",m:"spring.m",v:"spring.v",F:"spring.force",E:"spring.energy",a:"spring.equation"};
    const id=entries[role];
    at("#definition-entry").hidden=!id;
    if(id)at("#definition-entry").setAttribute("href",shelfUrl(id));
    const related=[...readings.keys()].filter(id=>panel.querySelector(`[data-section="${id}"] [data-symbol="${role}"]`));
    at("#definition-links").textContent="Appears in "+related.map(id=>explanations[id].name).join(" · ")+".";
    if(help.hidden)search.delete("role");else search.set("role",role);
  }
  function inspect(name:SymbolName){
    role=name;highlight();commit();
  }
  function rebuild(reset:boolean) {
    const level=levelFrom(selector.value);
    const {knows}=levels[level];
    search.set("level",level);
    const {steps,missing}=available(knows);
    at("#known").textContent="Assumes "+knows.map(k=>skills[k]).join(", ")+".";
    at("#missing").replaceChildren(...[...missing].map(([id,needs])=>{
      const item=document.createElement("li");
      item.textContent=explanations[id].name+" needs "+needs.join(" and ")+".";
      return item;
    }));
    at("#sections").replaceChildren();
    readings=new Map();
    for(const id of steps){
      const step=document.createElement("section");
      const card=explanations[id];
      step.dataset["section"]=id;
      step.innerHTML=`<div><h3>${card.name}</h3><p>${card.text}</p></div>
        <div class="current">${id==="observe"?"":formula(id)}<p></p></div>`;
      at("#sections").append(step);
      readings.set(id,step.querySelector(".current p")!);
    }
    nodes=[...panel.querySelectorAll<HTMLElement>("[data-symbol]")];
    const used=[...new Set(nodes.map(n=>symbolFor(n.dataset["symbol"]!)))];
    const controls=at("#choose-role");
    controls.replaceChildren("Inspect");
    buttons=used.map(name=>{
      const b=button(controls,dictionary[name][0],()=>inspect(name));
      b.dataset["role"]=name;
      b.setAttribute("aria-label","Inspect "+dictionary[name][1].toLowerCase());
      return b;
    });
    help.hidden=!nodes.length;
    if(reset&&!present())role="x";
    highlight();
  }
  rebuild(false);
  panel.addEventListener("click",event=>{
    if(event.target instanceof Element){
      const name=event.target.closest("[data-symbol]")?.getAttribute("data-symbol");
      if(name){inspect(symbolFor(name));help.scrollIntoView({block:"nearest"});}
    }
  },{signal});
  selector.addEventListener("change",()=>{rebuild(true);commit();},{signal});
  signal.addEventListener("abort",()=>buttons.forEach(b=>{b.onclick=null;}),{once:true});
  return (run:Run,f:Instant)=>{
    if(!help.hidden) {
      const [symbol,title,unit]=dictionary[role];
      at("#definition-title").textContent=title+" · "+symbol+" = "+number(scope(run,f)[role],3)+" "+unit;
    }
    for(const [id,node] of readings) {
      switch(id) {
        case "observe": node.textContent=`After ${number(f.t,3)} s the speed is ${number(Math.abs(f.v),3)} m/s.${run.amplitude===0?" This mass stays at rest.":""}`;break;
        case "force": node.textContent=`F = ${number(f.restoring,3)} N`;break;
        case "energy":node.textContent=`${number(f.kinetic,4)} J + ${number(f.elastic,4)} J ≈ ${number(f.total,4)} J`;break;
        case "rate":node.textContent=`a = ${number(f.a,3)} m/s²`;break;
        case "frequency":node.textContent=`ω ≈ ${number(run.omega,3)} rad/s · T ≈ ${number(run.period,3)} s`;break;
        case "solution":node.textContent=`x(${number(f.t,3)}) ≈ ${number(f.x,4)} m`;break;
      }
    }
  };
}
