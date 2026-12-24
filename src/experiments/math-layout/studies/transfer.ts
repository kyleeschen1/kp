import {timeline} from "../night/timeline.ts";
import {distributionMs} from "../lesson-time.ts";
import {notationView} from "../course/notation-view.ts";
import {transfer} from "./transfer-model.ts";
import {graph,parent} from "./transfer-panes.ts";
import {LayoutGap} from "../layout-values.ts";
import {transferInk} from "./transfer-ink.ts";
import "./transfer.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="controls panel">
    <select aria-label="What travels"><option value="table">Table to radical</option><option value="slope">Graph to slope</option><option value="distance">Graph to distance</option></select>
    <select aria-label="Action"><option value="move">Move</option><option value="copy">Copy</option></select>
    <select aria-label="Direction"><option value="triangle">P to Q</option><option value="reversed">Q to P</option>
      <option value="vertical">Vertical</option><option value="same">Same point</option></select>
    <label><input type="checkbox" checked> Move the panels</label><button type="button" id="cancel">Cancel</button>
  </div>
  <div class="transfer">
    <div class="pairing"><section><h2></h2><div class="viewport" tabindex="0" aria-label="Scroll the source"></div></section>
      <section><h2></h2><div class="viewport" tabindex="0" aria-label="Scroll the destination"></div></section></div>
    <svg class="crossing" aria-hidden="true"></svg>
    <button type="button" class="attachment" aria-expanded="false"></button>
  </div>
  <div class="clock"></div>
  <section class="lesson-note line"><p id="result"></p><p id="origin" hidden></p><div class="formula"></div>
    <p class="note">Try scrolling either panel during a move. Select the attached label to trace the source.</p></section>`;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const route=root.querySelector<HTMLSelectElement>("[aria-label='What travels']")!;
  const action=root.querySelector<HTMLSelectElement>("[aria-label=Action]")!;
  const direction=root.querySelector<HTMLSelectElement>("[aria-label=Direction]")!;
  const move=root.querySelector<HTMLInputElement>("input[type=checkbox]")!;
  const tag=q(".attachment"),cancel=root.querySelector<HTMLButtonElement>("#cancel")!;
  const query=new URLSearchParams(location.search);
  route.value=query.get("route")??"table";
  action.value=query.get("action")??"move";
  direction.value=query.get("direction")??"triangle";
  let player:ReturnType<typeof timeline>|undefined,painting:ReturnType<typeof transferInk>|undefined,current=.52;
  function dispose(){player?.dispose();painting?.dispose();}
  function render(initial=false){
    dispose();player=undefined;painting=undefined;
    const r=route.value,copy=action.value==="copy",d=direction.value;
    if((r!=="table"&&r!=="distance"&&r!=="slope")||(!["move","copy"].includes(action.value)||!d))
      throw new LayoutGap("route","Choose one of the listed routes and directions.");
    direction.hidden=r==="table";
    const model=transfer(r,d==="vertical"||d==="same"?d:"triangle",d==="reversed");
    const heads=root.querySelectorAll("h2");
    heads[0]!.textContent=r==="table"?"Values":"Directed segment";
    heads[1]!.textContent=r==="table"?"Weighted expression":r==="slope"?"Slope":"Distance";
    q("#result").textContent=model.message;
    q("#origin").hidden=true;tag.setAttribute("aria-expanded","false");
    q(".formula").replaceChildren();q(".clock").replaceChildren();
    tag.hidden=cancel.disabled=model.kind==="undefined";
    if(model.kind==="undefined"){
      root.querySelector(".crossing")!.replaceChildren();
      const [left,right]=root.querySelectorAll<HTMLElement>(".viewport");
      left!.replaceChildren();
      const {layer,paper}=parent(left!);
      layer.setAttribute("transform",`translate(${paper.clientWidth/2} ${paper.clientHeight/2})`);
      graph(layer,model.segment);
      right!.textContent="Undefined when Δx = 0";
      return;
    }
    q("#origin").textContent=`${copy?"A second instance keeps":"The traveling instance keeps"} its origin in the ${r==="table"?"weight cell. Another row still determines the column width.":"vertical displacement. The sign follows the order of the points."}`;
    notationView(q(".formula"),model.final);
    painting=transferInk(q(".transfer"),model,copy,move.checked);
    player=timeline(q(".clock"),{id:"transfer."+r,initial:current,readQuery:initial,durationMs:distributionMs,
      label:"Transfer position",stops:["Source","Destination"],
      reading:t=>t<.28?"Make room":t<.78?"In transit":copy?"Both readings":"At the destination",
      paint:p=>{current=p;painting!.paint(p);}});
  }
  for(const el of [route,action,direction,move])el.onchange=()=>render();
  tag.onclick=()=>{
    player?.pause();
    const el=q("#origin");el.hidden=!el.hidden;
    tag.setAttribute("aria-expanded",String(!el.hidden));
  };
  cancel.onclick=()=>{player?.pause();player?.seek(0);};
  render(true);
  return {pause:()=>player?.pause(),dispose};
}
