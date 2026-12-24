import { LayoutGap } from "../layout-values.ts";
import { number } from "../night/dom.ts";
import { prepareDamped,validRatio } from "./damped.ts";
import { levelFrom } from "./levels.ts";
import { levelSwitch } from "./spring-reading.ts";
import { springLab } from "./spring.ts";
import type { Instant } from "./orbit.ts";
import "./loss.css";

export function decimal(search:URLSearchParams,name:string,initial:number,min:number,max:number,step:number){
  const raw=search.getAll(name);
  if(!raw.length)return initial;
  const value=Number(raw[0]);
  if(raw.length!==1||!/^(\d+(\.\d*)?|\.\d+)$/.test(raw[0]!)||value<min||value>max||
    Math.abs((value-min)/step-Math.round((value-min)/step))>1e-7)
    throw new LayoutGap(name,`Choose a value from ${min} to ${max} in steps of ${step}.`);
  return value;
}

export const dampingRatio=(search:URLSearchParams)=>validRatio(decimal(search,"zeta",.2,0,2.5,.05));
export function dampingControls(lab:HTMLElement,search:URLSearchParams,signal:AbortSignal,commit:()=>void){
  const extra=lab.querySelector<HTMLElement>("#parameters-extra")!;
  const group=document.createElement("div");
  group.className="loss-controls";
  group.innerHTML=`<label for="zeta">Damping ratio ζ = <output for="zeta"></output></label>
    <input id="zeta" type="range" min="0" max="2.5" step=".05">
    <div class="controls"><button data-ratio="0.2">Light</button>
    <button data-ratio="1">Critical</button><button data-ratio="1.8">Heavy</button></div>`;
  extra.append(group);
  const slider=group.querySelector("input")!;
  slider.value=String(dampingRatio(search));
  const presets=[...group.querySelectorAll("button")];
  function show(){
    const v=slider.valueAsNumber;
    search.set("zeta",String(v));
    group.querySelector("output")!.value=number(v);
    for(const b of presets)b.setAttribute("aria-pressed",String(v===Number(b.dataset["ratio"])));
  }
  show();
  slider.addEventListener("input",()=>{show();commit();},{signal});
  for(const b of presets)b.addEventListener("click",()=>{slider.value=b.dataset["ratio"]!;show();commit();},{signal});
}

type LossRun=ReturnType<typeof prepareDamped>;
const paragraph=(r:LossRun)=>r.zeta===0?"No drag. Mechanical energy stays in the spring and mass.":
  r.zeta<1?"The envelope decays as the mass moves back and forth.":
    r.zeta===1?"For release from rest, this is the boundary of oscillation. The return is fast without crossing equilibrium.":
    "For release from rest, a larger drag coefficient slows the final approach. Compare Critical at the same time.";

function explanation(lab:HTMLElement,search:URLSearchParams,signal:AbortSignal,commit:()=>void) {
  const level=levelSwitch(lab,search);
  dampingControls(lab,search,signal,commit);
  const panel=lab.querySelector<HTMLElement>("#teaching")!;
  panel.innerHTML=`<div class="loss-reading">
    <h2 id="regime"></h2><p id="description"></p>
    <div class="pairing">
      <div><h3>One mass, two forces</h3><p id="forces"></p><p id="equation"></p></div>
      <div><h3>Where did the energy go?</h3><div id="budget" role="img"><span></span><span></span></div>
        <p id="energy"></p><p id="power"></p></div>
    </div>
    <div class="lesson-note" id="detail"></div>
  </div>`;
  const at=(name:string)=>panel.querySelector<HTMLElement>(name)!;
  const motion=at("#budget span"),elastic=at("#budget span+span");
  function background(){
    search.set("level",level.value);commit();
  }
  level.addEventListener("change",background,{signal});
  let previous="";
  return (run:LossRun,f:Instant)=>{
    const {damping,initial,zeta}=run;
    const lost=Math.max(0,initial.total-f.total);
    const selected=levelFrom(level.value),advanced=selected==="equation"||selected==="engineering";
    const calculus=advanced||selected==="calculus";
    const key=selected+"."+zeta;
    if(previous!==key){
      previous=key;
      at("#regime").textContent=run.regime;
      at("#description").textContent=paragraph(run);
      at("#equation").textContent=selected==="observe"?
        "The spring opposes displacement. Drag opposes velocity.":"F = −kx − cv, with c = 2ζ√(mk). Changing m or k holds ζ fixed and changes c.";
      at("#power").hidden=!calculus;
      at("#detail").textContent=advanced?
        "The equation mx″ + cx′ + kx = 0 has characteristic roots −ζω ± ω√(ζ² − 1), where ω = √(k/m). "+
        (zeta===1?"At the double root, x = [x₀ + (v₀ + ωx₀)t] exp(−ωt).":
          zeta<1?"The imaginary part ω√(1 − ζ²) sets the angular frequency.":"The less negative root sets the slow tail if its coefficient is nonzero."):
        calculus?"Differentiate E = (mv² + kx²)/2. Substituting the equation of motion gives dE/dt = −cv².":
        "Keep the initial position positive and the initial velocity zero for this comparison. A strong push toward the center can carry the mass across it even with heavy damping.";
    }
    at("#forces").textContent=`Spring ${number(f.restoring,3)} N · Drag ${number(f.drag,3)} N · Net ${number(f.force,3)} N`+
      (selected==="observe"?"":` · c = ${number(damping,3)} N·s/m`);
    motion.style.width=(initial.total?100*f.kinetic/initial.total:0)+"%";
    elastic.style.width=(initial.total?100*f.elastic/initial.total:0)+"%";
    const text=`Motion ${number(f.kinetic,4)} J · Spring ${number(f.elastic,4)} J · Lost ${number(lost,4)} J`;
    at("#budget").setAttribute("aria-label",text);
    at("#energy").textContent=text;
    at("#power").textContent=`dE/dt = −cv² ≈ ${number(-damping*f.v*f.v,4)} W`;
  };
}

export function mount(root:HTMLElement){
  return springLab(root,{
    prepare:(s,search)=>prepareDamped(s,dampingRatio(search)),
    read:explanation,
    observation(r,f){
      if(!r.amplitude)return "The mass stays still. Change the release to see a return.";
      if(!r.zeta)return "No damping. The oscillations keep their original amplitude.";
      if(f.total<1e-4*r.initial.total)return "Less than 0.01% of the initial mechanical energy remains.";
      return f.drag*f.restoring<0?"Drag and the spring pull in opposite directions.":
        !f.v?"At rest the drag force vanishes.":f.x===0?"At the center only drag acts.":"The spring and drag are slowing the mass together.";
    }
  });
}
