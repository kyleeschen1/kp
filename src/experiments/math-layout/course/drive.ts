import { number,svg } from "../night/dom.ts";
import { dampingControls,dampingRatio } from "./loss.ts";
import { decimal } from "./spring-run.ts";
import { prepareDriven } from "./forced.ts";
import { levelSwitch } from "./spring-reading.ts";
import { springLab } from "./spring.ts";
import { levelFrom } from "./levels.ts";
import { type Instant,horizon } from "./orbit.ts";
import { drag } from "./spring-plot.ts";
import "./drive.css";

type Driven = ReturnType<typeof prepareDriven>;
const ratio=(search:URLSearchParams)=>decimal(search,"ratio",1,.25,2,.05);
const strength=(search:URLSearchParams)=>decimal(search,"strength",1,0,2,.1);
const px=(t:number)=>20+410*t/horizon;
function components(parent:HTMLElement,signal:AbortSignal,seek:(p:number)=>void){
  const plot=svg(parent,"svg",{viewBox:"0 0 450 196",role:"img"});
  drag(plot,plot,signal,x=>seek(Math.max(0,Math.min(1,(x-20)/410))));
  svg(plot,"path",{d:"M20 8V172 M20 90H430",class:"axes"});
  const fixed=svg(plot,"path",{class:"trace transient"});
  const driven=svg(plot,"path",{class:"trace periodic"});
  const line=svg(plot,"line",{class:"guide",y1:12,y2:168});
  svg(plot,"text",{x:20,y:190},"0");
  svg(plot,"text",{x:430,y:190,"text-anchor":"end"},"8 s");
  let previous:Driven|undefined;
  return (r:Driven,t:number)=>{
    if(previous!==r){
      previous=r;
      const range=Math.max(.05,...r.parts.flatMap(p=>[Math.abs(p.wave),Math.abs(p.complement)]));
      const draw=(key:"wave"|"complement")=>"M"+r.parts.map(p=>px(p.t)+" "+(90-p[key]*78/range)).join("L");
      driven.setAttribute("d",draw("wave"));
      fixed.setAttribute("d",draw("complement"));
      plot.setAttribute("aria-label","Driven component and initial-condition adjustment over eight seconds, vertical range plus or minus "+number(range,3)+" m.");
    }
    line.setAttribute("x1",String(px(t)));line.setAttribute("x2",String(px(t)));
  };
}

function read(lab:HTMLElement,search:URLSearchParams,signal:AbortSignal,commit:()=>void,seek:(p:number)=>void){
  const level=levelSwitch(lab,search);
  level.addEventListener("change",()=>{search.set("level",level.value);commit();},{signal});
  const at=(query:string)=>lab.querySelector<HTMLElement>(query)!;
  const extra=at("#parameters-extra");
  extra.innerHTML=`<div class="drive-controls">
    <label>Drive frequency <output id="frequency"></output>
      <input type="range" aria-label="Drive frequency ratio" min=".25" max="2" step=".05" id="ratio"></label>
    <label>Peak force <output id="strength-label"></output>
      <input type="range" aria-label="Peak driving force" min="0" max="2" step=".1" id="strength"></label>
    <button id="resonance">Exact match, no drag</button></div>`;
  dampingControls(lab,search,signal,commit);
  const frequencyInput=lab.querySelector<HTMLInputElement>("#ratio")!;
  const force=lab.querySelector<HTMLInputElement>("#strength")!;
  const zeta=lab.querySelector<HTMLInputElement>("#zeta")!;
  frequencyInput.value=String(ratio(search));force.value=String(strength(search));
  for(const input of [frequencyInput,force])input.addEventListener("input",()=>{
    search.set(input.id,input.value);commit();
  },{signal});
  at("#resonance").addEventListener("click",()=>{
    frequencyInput.value="1";search.set("ratio","1");
    if(!force.valueAsNumber){force.value="1";search.set("strength","1");}
    zeta.value="0";zeta.dispatchEvent(new Event("input"));
  },{signal});
  at("#teaching").innerHTML=`<section class="loss-reading">
    <h2 id="driving"></h2><p id="response"></p>
    <div class="pairing">
      <figure id="decomposition"><figcaption>Driven part and initial conditions</figcaption>
        <div></div><p id="parts"></p></figure>
      <div><h3>Is the push adding energy?</h3><p id="power-in"></p>
        <p id="balance"></p><p id="drive-equation"></p></div>
    </div>
  </section>`;
  const chart=components(at("#decomposition div"),signal,seek);
  let last:Driven|undefined;
  return (r:Driven,f:Instant)=>{
    if(r!==last){
      last=r;
      const l=levelFrom(level.value);
      const advanced=l==="equation"||l==="engineering";
      at("#frequency").textContent=number(r.ratio)+" × natural";
      at("#strength-label").textContent=number(r.strength)+" N";
      at("#driving").textContent=!r.strength?"No external drive":r.resonant?"Undamped resonance":
        r.zeta?"Two parts of the motion":"Two persistent components";
      at("#response").textContent=!r.strength?"The initial conditions supply the entire motion.":
        r.resonant?"At the natural frequency each cycle adds to the next. The peaks grow without a fixed ceiling in this ideal model.":
        (r.zeta?"The initial adjustment dies away. The periodic part remains. ":"With no drag the free component need not die away. ")+
          "The amplitude of the periodic part is "+number(r.periodicAmplitude!,3)+" m.";
      at("#drive-equation").textContent=l==="observe"?"A push against the motion removes energy.":
        `The force oscillates at Ω = ${number(r.frequency,3)} rad/s. `+
        (advanced?"mx″ + cx′ + kx = F₀ cos(Ωt). "+
          (!r.strength?"Only the homogeneous solution remains.":r.resonant?"The extra displacement is F₀ t sin(ωt)/(2mω).":
            "The periodic amplitude is F₀ / √((k − mΩ²)² + (cΩ)²)."):"The input power is the driving force times velocity.");
    }
    chart(r,f.t);
    const wave=r.particular(f.t).x;
    at("#parts").textContent=`Solid ${number(wave,3)} m + dashed ${number(f.x-wave,3)} m ≈ ${number(f.x,3)} m`;
    const pin=f.drive*f.v,out=-f.drag*f.v;
    at("#power-in").textContent=`Input ${number(pin,3)} W · Drag loss ${number(out,3)} W · Net ${number(pin-out,3)} W`;
    at("#balance").textContent=`Spring ${number(f.restoring,3)} N · Drag ${number(f.drag,3)} N · Drive ${number(f.drive,3)} N · Net ${number(f.force,3)} N`;
  };
}
export function mount(root:HTMLElement){
  return springLab(root,{
    prepare:(s,search)=>prepareDriven(s,dampingRatio(search),ratio(search),strength(search)),
    read,
    observation(r,f){
      if(!r.strength)return "The external force is zero. Only the release and damping matter.";
      const input=f.drive*f.v;
      return Math.abs(input)<1e-7?"No appreciable energy is passing through the drive at this instant.":
        input>0?"The drive is pushing with the motion. It adds energy.":"The drive opposes the motion. It removes energy.";
    }
  });
}
