import "katex/dist/katex.css";
import { tex } from "../cases.ts";
import { draw } from "../slot-player.ts";
import { timeline } from "../night/timeline.ts";
import { compileProof, type Proof } from "./proof-motion.ts";
import "./proof.css";

export function proofPlayer(host:HTMLElement,proof:Proof) {
  const plan=compileProof(proof);
  const {width,rise,depth}=plan;
  host.innerHTML=`<div class="proof-stage">
    <div class="proof-ink" role="img"></div>
    <div class="clock"></div>
    <div class="lesson-note spoken"><h2></h2><p></p></div>
    <details class="lesson-note"><summary>Read all the steps</summary><ol></ol></details>
  </div>`;
  const ink=host.querySelector<HTMLElement>(".proof-ink")!;
  const items=[...plan.material.values()];
  const picture=draw({width,rise,depth,marks:items.map(({key,mark})=>({...mark,id:key,
    ...(mark.kind==="rule"?{width:1}:{})}))});
  picture.style.removeProperty("vertical-align");
  picture.style.removeProperty("height");
  picture.style.maxWidth="100%";
  const layer=new Map(items.map(({key,part},i)=>{
    const node=picture.children[i]!;
    node.setAttribute("data-part",part);
    if(proof.attention.includes(part))node.setAttribute("fill","var(--accent)");
    return [key,node];
  }));
  ink.append(picture);
  for(const step of proof.steps){
    const item=document.createElement("li");
    const equation=document.createElement("div");
    equation.className="math-scroll formula";
    equation.setAttribute("role","img");
    equation.setAttribute("aria-label",step.reading);
    const built=plan.states[proof.steps.indexOf(step)]!.box;
    equation.append(draw(built));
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
    label:"Follow the calculation",id:proof.id,intervalsMs,durationMs:intervalsMs.reduce((a,b)=>a+b),stops,
    reading:beat=>{
      const i=Math.min(last,Math.floor(beat+1e-8));
      return Math.abs(beat-i)<1e-8?proof.steps[i]!.reading:"Moving to "+stops[i+1]!.toLowerCase()+".";
    },
    paint(p){
      const poses=plan.sample(p);
      const active=new Set(poses.filter(p=>p.opacity>0).map(m=>m.key));
      for(const [key,node] of layer)node.setAttribute("visibility",active.has(key)?"visible":"hidden");
      for(const pose of poses){
        const node=layer.get(pose.key)!;
        node.setAttribute("transform",`translate(${1000*(pose.x+width/2)} ${1000*pose.y}) scale(${pose.sx} ${pose.sy})`);
        node.setAttribute("opacity",String(pose.opacity));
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
