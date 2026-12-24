import { LayoutGap } from "../layout-values.ts";
import { calculusTable } from "./calculus-table.ts";
import { backward,forward,variants } from "./chain-example.ts";
import { piecePlayer } from "./piece-player.ts";
import { referenceTable,type Selection } from "./reference-table.ts";
import { practiceUrl } from "./reference.ts";
import "./rules.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="rules">
    <div class="controls ref-controls">
      <select id="direction" aria-label="Read the table">
        <option value="forward">Differentiate</option>
        <option value="reverse">Find a primitive</option>
      </select>
      <a href="#worked" id="jump">Try a composition ↓</a>
      <a id="save">Link to this comparison</a>
    </div>
    <p id="convention" class="note"></p>
    <div id="reference"></div>
    <section id="worked" class="line">
      <div class="controls"><h2>Recognize the inner derivative</h2>
        <label>Factor before cosine <select id="multiplier"></select></label>
        <button id="flip"></button></div>
      <p id="reserved"></p>
      <div id="walk"></div>
    </section>
  </section>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const direction=root.querySelector<HTMLSelectElement>("#direction")!;
  const multiplier=root.querySelector<HTMLSelectElement>("#multiplier")!;
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  for(const [id,text] of variants)multiplier.add(new Option(text,id));
  direction.value=params.get("direction")??"forward";
  multiplier.value=params.get("factor")??"exact";
  if(!direction.value||!multiplier.value)throw new LayoutGap("rules","Choose a direction and a listed factor.");
  let table:ReturnType<typeof referenceTable>,clock:ReturnType<typeof piecePlayer>|undefined;
  let chosen:Selection={row:params.get("row")??"chain",pin:params.get("pin")??"",column:params.get("column")??"0"};
  let at=0;
  const reverse=()=>direction.value==="reverse";
  function save(p:number){
    at=p;
    const state=new URLSearchParams({view:"rules",...chosen,direction:direction.value,
      factor:multiplier.value,at:String(Math.round(p*1000))});
    q("save").setAttribute("href","?"+state+(chosen.row==="chain"?"#worked":"#reference"));
  }
  function work(initial=false){
    clock?.dispose();clock=undefined;
    const hidden=chosen.row!=="chain";
    q("worked").hidden=hidden;
    q("walk").replaceChildren();
    q("jump").textContent=hidden?"Try the composition example ↓":"Go to the worked example ↓";
    if(hidden){save(0);return;}
    q("flip").textContent=reverse()?"Check by differentiating":"Read in reverse";
    multiplier.parentElement!.hidden=!reverse();
    const extra=reverse()&&multiplier.value==="extra";
    q("reserved").textContent=extra?"J stands for one fixed antiderivative of cos(x² + 1). This substitution leaves J to be found separately.":"";
    const proof=reverse()?backward(multiplier.value):forward;
    clock=piecePlayer(q("walk"),proof,{...initial?{}:{initial:0},sample:save});
  }
  function render(initial=false){
    if(!initial)table.dispose();
    q("convention").textContent=reverse()?"Read from integrand to primitive. Add an arbitrary constant on the interval.":
      "Read each derivative with respect to x. A prime means one derivative.";
    table=referenceTable(q("reference"),calculusTable(reverse()),chosen,next=>{
      const changed=next.row!==chosen.row;
      chosen=next;
      if(changed)work();else save(at);
    },id=>practiceUrl("rules",id,reverse()));
    work(initial);
  }
  direction.addEventListener("change",()=>render(),{signal});
  q("jump").addEventListener("click",()=>table.select("chain"),{signal});
  multiplier.addEventListener("change",()=>work(),{signal});
  q("flip").addEventListener("click",()=>{direction.value=reverse()?"forward":"reverse";render();q("worked").scrollIntoView();},{signal});
  render(true);
  if(location.hash==="#row-explanation")q("row-explanation").scrollIntoView();
  if(location.hash==="#worked"&&!q("worked").hidden)q("worked").scrollIntoView();
  return {pause(){clock?.pause();},dispose(){controller.abort();table.dispose();clock?.dispose();}};
}
