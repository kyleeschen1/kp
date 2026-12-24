import { addressOf } from "../latex/projection.ts";
import { LayoutGap } from "../layout-values.ts";
import { number } from "../night/dom.ts";
import { patterns,orders,captureExample } from "./composition.ts";
import { notationView } from "./notation-view.ts";
import { piecePlayer } from "./piece-player.ts";
import { inputs } from "../passage/definition.ts";
import "./substitute.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="substitute">
    <div class="panel controls">
      <select aria-label="Substitution">
        <option value="fg">First g, then f</option><option value="gf">First f, then g</option>
        <option value="capture">Replace x with t in an integral</option>
        <option value="renamed">Rename the local variable</option>
      </select>
      <a id="save">Link to this reading</a>
    </div>
    <div id="rules" class="controls"></div>
    <div id="working"></div>
    <div class="lesson-note" id="capture" hidden><p></p><button>Rename t to u first</button></div>
    <section id="evaluate" class="lesson-note line">
      <div class="controls">
        <label for="trial">x = <output></output></label>
        <input type="range" id="trial" min="${Math.min(...inputs)}" max="${Math.max(...inputs)}" step=".5">
      </div>
      <table><thead><tr><th>Order</th><th>After one function</th><th>After both</th></tr></thead>
        <tbody><tr id="fg"><th scope="row">f(g(x))</th><td></td><td></td></tr>
        <tr id="gf"><th scope="row">g(f(x))</th><td></td><td></td></tr></tbody></table>
      <p class="note" role="status"></p>
      <details><summary>Where is each replacement?</summary><p id="history"></p></details>
      <a href="?view=shelf&id=calculus.chain">How does a derivative read these two layers?</a>
    </section>
  </section>`;
  const controller=new AbortController(),signal=controller.signal;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const field=root.querySelector("select")!,trial=root.querySelector<HTMLInputElement>("#trial")!;
  const params=new URLSearchParams(location.search);
  field.value=params.get("order")??"fg";
  const x=Number(params.get("x")??"2");
  if(!Number.isInteger(2*x)||x<Number(trial.min)||x>Number(trial.max))
    throw new LayoutGap("x","Choose a half step from −4 to 5.");
  trial.value=String(x);
  let clock:ReturnType<typeof piecePlayer>|undefined,at=0;
  for(const rule of patterns)notationView(q("#rules"),rule);
  function save(p:number){
    at=p;
    const state=new URLSearchParams({view:"substitute",order:field.value,x:trial.value,at:String(Math.round(p*1000))});
    q("#save").setAttribute("href","?"+state);
  }
  function evaluate(){
    const t=trial.valueAsNumber;
    q("output").textContent=number(t);
    for(const id of ["fg","gf"] as const){
      const s=orders[id].at(t);
      const cells=q("#"+id).querySelectorAll("td");
      cells[0]!.textContent=number(s.inner);
      cells[1]!.textContent=number(s.result);
      q("#"+id).classList.toggle("current",field.value===id);
    }
    q("[role=status]").textContent=orders.fg.at(t).result===orders.gf.at(t).result?
      "These outputs coincide at this input. Try a neighboring value to see why that does not establish equality of the functions.":
      "Changing the order changes the output at this input. Try x = −0.5 to find where they agree.";
    save(at);
  }
  function render(initial=false){
    clock?.dispose();clock=undefined;
    const host=q("#working");
    host.replaceChildren();
    const order=field.value;
    const config={...initial?{}:{initial:0},sample:save};
    q("#capture").hidden=true;
    q("#rules").hidden=q("#evaluate").hidden=order!=="fg"&&order!=="gf";
    if(order==="fg"||order==="gf"){
      const study=orders[order];
      q("#history").textContent=`In ${study.outer.name}(t) = ${study.outer.source.source}, substitute the same inner result for t at ${study.sites.map(s=>"character "+(s.at.start+1)).join(" and ")}.`;
      clock=piecePlayer(host,study.proof,config);
      evaluate();
    }else if(order==="capture"||order==="renamed"){
      const study=captureExample(order==="renamed");
      if(study.kind==="capture"){
        const diagram=notationView(host,study.original);
        const hit=study.plan.conflicts[0]!;
        diagram.focus(addressOf(hit.site));
        q("#capture").hidden=false;
        q("#capture p").textContent=study.message;
        save(0);
      }else clock=piecePlayer(host,study.proof,config);
    }else throw new LayoutGap("order","Choose one of the four substitutions.");
  }
  field.addEventListener("change",()=>render(),{signal});
  q("#capture button").addEventListener("click",()=>{field.value="renamed";render();},{signal});
  trial.addEventListener("input",evaluate,{signal});
  render(true);
  return {pause(){clock?.pause();},dispose(){controller.abort();clock?.dispose();}};
}
