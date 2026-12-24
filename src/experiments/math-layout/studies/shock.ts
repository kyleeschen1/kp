import {button,number} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {games,profiles,type Game,type Measure} from "../night/market-model.ts";
import {assumptions,changes,contrasts,guide,outcome,pair,title,type Change} from "./shock-model.ts";
import {paperPlot} from "./shock-plot.ts";
import "./shock.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="shock">
    <div class="controls change"></div>
    <p class="note premises">${assumptions}</p>
    <div class="controls games"></div>
    <div class="pairing line">
      <figure>
        <div class="print-plot" role="img"></div>
        <figcaption><div class="keys"><span>Demand</span><span>Marginal cost</span><span>Marginal revenue</span></div>
          <p class="note legend"></p><p class="note mr"></p>
          <div class="ends"></div></figcaption>
        <div class="missing"><h2>What would we need to know?</h2><p></p></div>
      </figure>
      <div>
        <div class="controls turn"><button>Previous</button><span class="note"></span><button>Next model</button></div>
        <h2 class="model-title" tabindex="-1"></h2><p class="rule"></p>
        <p class="explain"></p><p class="description"></p>
        <div class="variable"><p class="current"></p><div class="scrub"></div></div>
      </div>
    </div>
    <fieldset class="line"><legend>Choose what to compare</legend><div class="controls"></div></fieldset>
    <div class="ledger"><table><caption></caption><thead></thead><tbody></tbody></table></div>
    <p class="note foot">Each cell compares the start with the end. One value means it stayed fixed. Profit sums across all sellers.
      Lost surplus uses the efficient output for that column’s demand and cost.</p>
    <p class="crosslink"><a href="night.html?view=market">Explore the original games</a> ·
      <a href="night.html?view=market-inverse">Can the same prices come from different shocks?</a></p>
  </section>`;
  const at=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const query=new URLSearchParams(location.search);
  let game:Game=games.find(g=>g===query.get("game"))??"monopoly";
  let change:Change=changes.find(([id])=>id===query.get("shock"))?.[0]??"cost";
  let cursor:ReturnType<typeof paperPlot>|undefined;
  const before=root.querySelector<HTMLButtonElement>(".turn button:first-child")!;
  const after=root.querySelector<HTMLButtonElement>(".turn button:last-child")!;
  const shifts=changes.map(([id,text])=>button(at(".change"),text,()=>{
    player.pause();change=id;render();
  }));
  const cases=games.map(g=>button(at(".games"),title(g),()=>visit(g)));
  const fields=contrasts.map(([id,text])=>{
    const label=document.createElement("label"),box=document.createElement("input");
    box.type="checkbox";box.value=id;
    box.checked=id==="Q"||id==="P";
    box.onchange=()=>{player.pause();render();};
    label.append(box," "+text);at("fieldset .controls").append(label);
    return {id,box};
  });
  function visit(next:Game){
    player.pause();game=next;render();
  }
  function walk(dir:number){
    visit(games[games.indexOf(game)+dir]!);
    at(".model-title").focus({preventScroll:true});
  }
  before.onclick=()=>walk(-1);after.onclick=()=>walk(1);
  function ledger(steps:ReturnType<typeof guide>){
    const head=at("thead").appendChild(document.createElement("tr"));
    for(const value of ["Model",...steps[0]!.values.map(v=>v.label)]){
      const th=head.appendChild(document.createElement("th"));th.scope="col";th.textContent=value;
    }
    for(const row of steps){
      const tr=at("tbody").appendChild(document.createElement("tr"));
      tr.dataset["game"]=row.game;
      if(row.game===game)tr.setAttribute("aria-current","true");
      const th=tr.appendChild(document.createElement("th"));
      th.scope="row";button(th,row.title,()=>{visit(row.game);at(".games").scrollIntoView({block:"start"});cases[games.indexOf(game)]!.focus({preventScroll:true});});
      for(const {before,value} of row.values){
        tr.appendChild(document.createElement("td")).textContent=value===before?value:before+" → "+value;
      }
    }
  }
  function paint(p:number){
    const r=outcome(game,change,p);
    if(r.kind==="conditional"||change==="rewrite"||!cursor)return;
    cursor(r);
    at(".current").textContent=`A = ${number(r.A)}, m = ${number(r.m)}   ·   ${pair(r)}`;
  }
  function render(){
    const selected:Measure[]=fields.filter(f=>f.box.checked).map(f=>f.id);
    for(const {box} of fields)box.disabled=box.checked&&selected.length===1;
    const steps=guide(change,selected);
    const i=games.indexOf(game),step=steps[i]!;
    shifts.forEach((b,j)=>b.setAttribute("aria-pressed",String(changes[j]![0]===change)));
    cases.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    before.disabled=i===0;after.disabled=i===steps.length-1;
    at(".turn span").textContent=(i+1)+" of "+steps.length;
    at(".model-title").textContent=step.title;
    at(".rule").textContent=step.rule;
    at(".explain").textContent=profiles[game].explain;
    const result=step.change;
    const missing=result.kind==="undetermined";
    at(".print-plot").hidden=at("figcaption").hidden=missing;
    at(".missing").hidden=!missing;
    at(".variable").hidden=missing||change==="rewrite";
    const chart=at(".print-plot");
    if(result.kind==="undetermined"){
      cursor=undefined;
      chart.replaceChildren();chart.removeAttribute("aria-label");
      at(".missing p").textContent=result.reason;
      at(".description").textContent="The table lists what each comparison would require. No common price or quantity follows from the stated information.";
    }else{
      cursor=paperPlot(chart,result.old,result.next);
      const monopoly=game==="monopoly";
      at(".keys span:last-child").hidden=at(".mr").hidden=!monopoly;
      at(".mr").textContent="Small squares mark where marginal revenue equals cost. Go up to demand to read the selling price.";
      at(".legend").textContent=change==="rewrite"?"One point and one set of curves. Both readings coincide.":
        "Open circle before, filled circle after. Dashes show the original position of each shifted line.";
      if(change!=="rewrite")at(".legend").append(" The small moving dot follows the change.");
      at(".ends").textContent=pair(result.old)+(change==="rewrite"?"":"   →   "+pair(result.next));
      at(".description").textContent=step.text;
    }
    at("caption").textContent=changes.find(c=>c[0]===change)![1]+" · Start and end";
    at("thead").replaceChildren();at("tbody").replaceChildren();
    ledger(steps);
    paint(player.position());
  }
  const player=timeline(at(".scrub"),{id:"shock",label:"Change one assumption",durationMs:3100,initial:.5,
    stops:["Before","After"],reading:p=>p===0?"Initial values":p===1?"Final values":"Partway through the change",paint});
  render();
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
