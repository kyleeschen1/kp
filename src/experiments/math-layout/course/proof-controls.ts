import { tex } from "../cases.ts";
import { timeline } from "../night/timeline.ts";
import type { Proof } from "./proof-tracks.ts";
import "./proof.css";

export type ProofOptions={initial?:number;sample?:(p:number)=>void};
export function readProof(host:HTMLElement,proof:Proof,
  prepare:(ink:HTMLElement)=>(p:number)=>void,
  settled:(equation:HTMLElement,index:number)=>void,options:ProofOptions={}) {
  host.innerHTML=`<div class="proof-stage">
    <div class="proof-ink" role="img"></div>
    <div class="clock"></div>
    <div class="lesson-note spoken"><h2></h2><p></p></div>
    <details class="lesson-note"><summary>Read all the steps</summary><ol></ol></details>
  </div>`;
  const ink=host.querySelector<HTMLElement>(".proof-ink")!;
  const paintInk=prepare(ink);
  for(const step of proof.steps){
    const item=document.createElement("li");
    const equation=document.createElement("div");
    equation.className="math-scroll formula";
    equation.setAttribute("role","img");
    equation.setAttribute("aria-label",step.reading);
    settled(equation,proof.steps.indexOf(step));
    const code=document.createElement("code");
    code.textContent=tex(step.notation);
    const source=document.createElement("details");
    source.append(Object.assign(document.createElement("summary"),{textContent:"TeX"}),code);
    item.append(equation,step.explain,source);
    host.querySelector("ol")!.append(item);
  }
  const intervalsMs=proof.moves.map(c=>c.ms);
  const last=proof.moves.length;
  let shown=-1;
  const stops=proof.steps.map(s=>s.name);
  const player=timeline(host.querySelector(".clock")!,{
    label:"Follow the calculation",id:proof.id,intervalsMs,...(options.initial!==undefined?{initial:options.initial,readQuery:false}:{}),durationMs:intervalsMs.reduce((a,b)=>a+b),stops,
    reading:beat=>{
      const i=Math.min(last,Math.floor(beat+1e-8));
      return Math.abs(beat-i)<1e-8?proof.steps[i]!.reading:
        proof.moves[i]?.readable?.during??"Moving to "+stops[i+1]!.toLowerCase()+".";
    },
    paint(p){
      paintInk(p);
      options.sample?.(p);
      const i=Math.floor(p*last+1e-8);
      const change=proof.moves[i]?.readable;
      if(change&&Math.abs(p*last-i)>1e-8){
        if(shown!==-2-i){
          shown=-2-i;
          ink.setAttribute("aria-label",change.during);
          host.querySelector(".spoken h2")!.textContent=proof.steps[i]!.name+" → "+proof.steps[i+1]!.name;
          host.querySelector(".spoken p")!.textContent=proof.steps[i+1]!.explain;
        }
        return;
      }
      const step=Math.min(last,Math.floor(p*last+.5));
      if(shown!==step){
        shown=step;
        const s=proof.steps[step]!;
        ink.setAttribute("aria-label",s.reading);
        host.querySelector(".spoken h2")!.textContent=s.name;
        host.querySelector(".spoken p")!.textContent=s.explain;
      }
    }
  });
  return player;
}
