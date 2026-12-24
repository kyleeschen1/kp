import "katex/dist/katex.css";
import { button,number } from "./dom.ts";
import { timeline } from "./timeline.ts";
import { mountTriangle } from "./triangle-ink.ts";
import { directed, trianglePlan, type Location, type Reading } from "./triangle-reading.ts";
import "./triangle.css";

export function mount(root:HTMLElement) {
  root.innerHTML=`<section class="panel triangle">
    <div class="settings">
      <div class="controls" id="send"></div>
      <div class="controls" id="config"></div>
    </div>
    <div class="stage"><div class="width" aria-hidden="true"></div><div class="scene" role="img"></div></div>
    <div class="line figures" aria-live="polite"></div>
    <div class="travel"></div>
    <p id="slope-gap" class="note line" role="status" hidden></p>
    <p id="handover" class="note"></p>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let kind:Location="triangle",reading:Reading="slope",reversed=false;
  const stage=at(".scene");
  let stacked=stage.clientWidth<674, alive=true;
  const choices=([["slope","Move to slope"],["distance","Copy into distance"]] as const)
    .map(([id,name])=>({id,node:button(at("#send"),name,()=>{ reading=id; reset(); })}));
  const configs=([["triangle","Triangle"],["vertical","Vertical"],["same","Coincident"]] as const)
    .map(([id,name])=>({id,node:button(at("#config"),name,()=>{ kind=id; reset(); })}));
  const swap=button(at("#config"),"Swap P and Q",()=>{ reversed=!reversed; reset(); });
  function prepare(){
    const segment=directed(kind,reversed), plan=trianglePlan(segment,reading,stacked);
    const {dx,dy,distance,slope,P,Q}=segment;
    for(const {id,node} of choices) node.setAttribute("aria-pressed",String(id===reading));
    for(const {id,node} of configs) node.setAttribute("aria-pressed",String(id===kind));
    swap.disabled=kind==="same";
    swap.setAttribute("aria-pressed",String(reversed && kind!=="same"));
    const m=slope.kind==="ratio"?slope.rise+"/"+slope.run:"undefined";
    const values=["Δx = "+number(dx),"Δy = "+number(dy),"Slope "+m,"Distance "+distance];
    at(".figures").replaceChildren(...values.map(v=>{
      const field=document.createElement("span");
      field.textContent=v+" ";
      return field;
    }));
    stage.setAttribute("aria-label",`P is (${P.x}, ${P.y}). Q is (${Q.x}, ${Q.y}). ${values.join(", ")}.`);
    const gap=at("#slope-gap");
    gap.hidden=slope.kind==="ratio";
    at(".travel").hidden=!plan.to;
    if (slope.kind==="undefined") gap.textContent=slope.reason+" Division by zero leaves slope undefined. "+
      (reading==="slope" ? "The label stays here. Try Copy into distance." : "The length is still defined.");
    const travel=mountTriangle(stage,plan);
    let previous="";
    return (p:number)=>{
      travel(p);
      const status=!plan.to ? "" : reading==="slope" ?
        p===0?"One label on the vertical leg.":p===1?"The label is now the numerator. The leg remains.":
          "The original label is on its way to the numerator." :
        p===0?"The diagram keeps its label.":p===1?"Two readings of Δy. Its sign is preserved until squaring.":
          "A second reading of the same signed change is in motion.";
      if (status!==previous || !status) at("#handover").textContent=status;
      previous=status;
    };
  }
  let paint=prepare();
  const player=timeline(at(".travel"),{id:"send-y",label:"Transfer the label",durationMs:2500,
    stops:["Graph","Equation"],reading:beat=>beat===0?"Ready at the graph.":beat===1?"At the equation.":"Follow Δy.",
    paint:p=>paint(p)});
  function reset() {
    player.pause();
    paint=prepare();
    player.seek(0);
  }
  // One SVG space per container layout. A resize across layouts replaces
  // the coordinate mapping and resamples the same instant, never a new clock.
  const observer=new ResizeObserver(entries=>{
    if(!alive) return;
    const next=entries[0]!.contentRect.width<674;
    if(next===stacked)return;
    stacked=next;
    paint=prepare();
    paint(player.position());
  });
  // Replacing the drawing changes its height. Observe just the available
  // width so switching aspect ratios cannot trigger its own observer.
  observer.observe(at(".width"));
  return {pause:player.pause,dispose(){
    alive=false;
    observer.disconnect();
    player.dispose();
    for(const item of root.querySelectorAll("button")) item.onclick=null;
  }};
}
