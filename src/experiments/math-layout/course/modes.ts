import { number } from "../night/dom.ts";
import { timeline } from "../night/timeline.ts";
import { cases,coupled,selection,type Pair,type PairFrame } from "./coupled.ts";
import { levelFrom,type Level } from "./levels.ts";
import { together } from "./modes-figure.ts";
import { controls,horizon } from "./orbit.ts";
import { springLinks } from "./spring-links.ts";
import { levelSwitch } from "./spring-reading.ts";
import { address,decimal,release } from "./spring-run.ts";
import "./spring.css";
import "./modes.css";

const fields={
  startM:{...controls.startM,label:"First position"},
  otherM:{...controls.startM,label:"Second position",initial:0},
  speedMPerS:{...controls.speedMPerS,label:"First velocity"},
  otherV:{...controls.speedMPerS,label:"Second velocity",initial:0},
  massKg:{...controls.massKg,label:"Each mass"},
  rateNPerM:{...controls.rateNPerM,label:"Outer stiffness"},
  bridge:{label:"Middle stiffness",min:0,max:10,step:.25,initial:3,unit:"N/m"}
} as const;
function setup(search:URLSearchParams){
  const extra=(key:"bridge"|"otherM"|"otherV")=>{
    const {initial,min,max,step}=fields[key];
    return decimal(search,key,initial,min,max,step);
  };
  return coupled(release(search),extra("bridge"),extra("otherM"),extra("otherV"));
}

function insight(r:Pair,level:Level){
  const equal=!r.bridge;
  const fact=equal?"With the middle spring removed, both patterns have the same frequency. The masses move independently.":
    "Moving together leaves the middle spring relaxed. Moving in opposite directions stretches or compresses it. That extra restoring force makes the second pattern faster.";
  if(level==="observe")return fact;
  const spectrum=` Together ${number(r.same.w,3)} rad/s · Opposite ${number(r.opposite.w,3)} rad/s.`;
  switch(level){
    case "energy":return fact+" The middle spring stores energy ½κ(x₂ − x₁)²."+spectrum;
    case "calculus":return "The middle spring adds κ(x₂ − x₁) to the first force and its negative to the second. Add the accelerations and this term disappears. "+fact;
    case "equation":return "Add and subtract the equations. The half-sum satisfies ma″ + ka = 0 and the half-difference satisfies mb″ + (k + 2κ)b = 0."+spectrum;
    case "engineering":return "The stiffness matrix has k + κ on its diagonal and −κ off it. Its eigenvectors (1, 1) and (1, −1) give squared frequencies k/m and (k + 2κ)/m."+spectrum+
      (equal?" Any orthonormal pair is also a valid modal basis here.":"");
  }
}

function account(f:PairFrame){
  return `First ${number(f.left.total,4)} J + second ${number(f.right.total,4)} J + middle spring ${number(f.shared,4)} J ≈ ${number(f.total,4)} J`;
}

export function mount(root:HTMLElement) {
  const search=new URLSearchParams(location.search);
  let mode=selection(search.get("mode")),r=setup(search);
  root.innerHTML=`<div class="spring-lab mode-lab">
    <div id="systems"></div><div class="spring-pair">
      <section class="bench">
        <div class="controls" id="pick-mode"></div>
        <div id="apparatus"></div>
        <div id="time"></div>
      </section>
      <figure class="paths"><figcaption>Displacement (m)<span>x₁ solid · x₂ dashed</span></figcaption>
        <div id="traces"></div><p id="compare"></p></figure>
    </div>
    <section class="tune">
      <div class="controls"><h2>Change the release</h2><button id="reset">Reset release</button>
        <a id="instant">Link to this instant</a></div>
      <div class="parameters"></div>
      <p class="note">Drag either mass to reset its position and see both modes. The outer springs are identical. Each displacement is measured from its own rest mark.</p>
    </section>
    <div id="teaching" class="line"><h2>Rebuild each displacement</h2>
      <div class="pairing"><div><p id="rule"></p><p id="split"></p></div>
        <div><h3>Energy in this selection</h3><p id="account"></p><p id="total" class="note"></p></div>
      </div>
      <p id="explain"></p>
    </div>
  </div>`;
  const at=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const controller=new AbortController(),signal=controller.signal;
  const links=springLinks(at("#systems"),search);
  const selector=levelSwitch(at(".spring-lab"),search);
  const sliders=new Map<string,HTMLInputElement>();
  const units=new Map<string,string>();
  const figure=together(at("#apparatus"),at("#traces"),signal,(side,x)=>{
    const input=sliders.get(side==="left"?"startM":"otherM")!;
    input.value=String(x);
    search.set(input.id,input.value);
    mode="both";refresh(true);
  },p=>{clock.pause();clock.seek(p);});
  for(const [key,name] of Object.entries(cases)){
    const b=document.createElement("button");b.textContent=name;b.dataset["mode"]=key;
    at("#pick-mode").append(b);
    b.addEventListener("click",()=>{mode=selection(key);refresh();},{signal});
  }
  for(const [key,{label,min,max,step,unit}] of Object.entries(fields)){
    const group=document.createElement("label");
    group.innerHTML=`<span>${label}</span><output for="${key}"></output>`;
    const input=document.createElement("input");
    input.type="range";input.id=key;input.min=String(min);input.max=String(max);input.step=String(step);
    input.setAttribute("aria-label",label+" in "+unit);
    group.append(input);at(".parameters").append(group);sliders.set(key,input);units.set(key,unit);
    input.addEventListener("input",()=>{
      search.set(key,input.value);
      refresh();
    },{signal});
  }
  selector.addEventListener("change",refreshLevel,{signal});
  function refreshLevel(){search.set("level",selector.value);refresh();}
  function rebuild(){
    search.set("mode",mode);
    const values={...r.s,otherM:r.otherM,otherV:r.otherV,bridge:r.bridge};
    for(const [key,value] of Object.entries(values)){
      const slider=sliders.get(key)!;
      slider.value=String(value);
      const unit=units.get(key)!;
      at(`[for="${key}"]`).textContent=number(value)+" "+unit;
      slider.setAttribute("aria-valuetext",number(value)+" "+unit);
    }
    for(const b of root.querySelectorAll<HTMLButtonElement>("[data-mode]"))
      b.setAttribute("aria-pressed",String(b.dataset["mode"]===mode));
    const l=levelFrom(selector.value);
    at("#rule").textContent=l==="observe"?
      "Average the two positions for the common part. Each mass supplies the rest in opposite directions.":
      "Use the half-sum a = (x₁ + x₂)/2 and half-difference b = (x₁ − x₂)/2. Apply the same split to the velocities.";
    at("#explain").textContent=insight(r,l);
    at("#compare").textContent=mode==="same"?"Equal displacements. Both curves coincide.":mode==="opposite"?
      "Equal and opposite displacements. The average stays zero.":!r.bridge?"Each mass follows its own free motion.":
      "Add the two patterns to recover both curves at every time.";
    figure.set(r,mode);
  }
  function refresh(reset=false){
    clock.pause();r=setup(search);rebuild();
    if(reset)clock.seek(0);
    paint(clock.position());
  }
  function paint(p:number){
    const f=r.at(p*horizon,mode);
    figure.show(f);
    const all=r.at(f.t);
    const common=number(all.a.x,3),relative=number(all.b.x,3);
    at("#split").textContent=`Both modes in metres · x₁ ≈ (${common}) + (${relative}) ≈ ${number(all.left.x,3)} · x₂ ≈ (${common}) − (${relative}) ≈ ${number(all.right.x,3)}`;
    at("#account").textContent=account(f);
    at("#total").textContent=`Together ${number(r.at(f.t,"same").total,4)} J + opposite ${number(r.at(f.t,"opposite").total,4)} J ≈ ${number(all.total,4)} J in both modes.`;
    const current=address(r.s,p,search);
    at("#instant").setAttribute("href",current);links(current);
  }
  at("#reset").addEventListener("click",()=>{
    for(const key of sliders.keys())search.delete(key);
    mode="both";refresh(true);
  },{signal});
  rebuild();
  const clock=timeline(at("#time"),{id:"spring.pair",label:"Time since release",
    durationMs:horizon*1000,stops:["0 s","2 s","4 s","6 s","8 s"],continuousTime:true,
    reading:beat=>"t = "+(beat*2).toFixed(3)+" s",paint});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}
