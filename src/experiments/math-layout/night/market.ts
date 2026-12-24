import { button, number } from "./dom.ts";
import { marketGraph } from "./market-graph.ts";
import { marketTable } from "./market-table.ts";
import { conditions,games,profiles,market,walkthrough,type Shock,type Game } from "./market-model.ts";
import { timeline } from "./timeline.ts";
import "./market.css";

const page=`<div class="markets">
  <div class="controls market-mode">
    <label>Market <select id="game"></select></label>
    <div class="controls" id="shock"></div>
    <span class="math" id="givens"></span>
  </div>
  <div class="pairing">
    <div class="panel figure">
      <div id="plot" role="img"></div>
      <p class="note" id="legend"></p>
      <section id="firm" hidden>
        <p class="eyebrow">Unit changes   ·   One firm</p>
        <h2>Which customers stay?</h2>
        <p>Give each firm a demand curve of its own. How much would buyers switch if this firm alone raised its price?</p>
        <h3>Cost per unit</h3>
        <p>Specify fixed costs and the cost of supplying extra units. Compare price with average cost to judge profit.</p>
        <h3>Entry</h3>
        <p>A long-run entry condition changes the question. Explain what a new variety does to existing firms’ demand.</p>
      </section>
    </div>
    <section class="panel description">
      <div class="eyebrow" id="which"></div>
      <h2 id="game-title" tabindex="-1"></h2>
      <p id="different"></p>
      <div class="math" id="chosen-result"></div>
      <p id="why"></p><p class="note" id="firm-value"></p>
      <div class="travel"></div>
      <section hidden id="walk">
        <dl></dl>
        <div class="controls"><button id="previous">Previous</button>
          <button class="primary" id="advance">Next case</button><button id="leave">Exit walk</button></div>
      </section>
    </section>
  </div>
  <div class="controls tour-switch">
    <h2>What should we compare?</h2>
    <button class="primary" id="start"></button>
  </div>
  <table aria-label="One-period market comparison"></table>
  <p class="note line">The first four markets have identical goods, no capacity limits, a constant marginal cost m and zero fixed cost.
    The two sellers choose simultaneously. Each shock starts from A = 14 and m = 2. Entry shows (quantity, price).
    The last column lists information needed for differentiated goods.</p>
  <details class="line"><summary>Check the quantities and welfare</summary>
    <p>With inverse demand P = A − Q, potential trade is A − m. Multiply it by 1 for competition or Bertrand,
      ½ for monopoly and ⅔ for two symmetric Cournot sellers. Three Cournot sellers supply ¾.</p>
    <p>Consumer surplus is Q²/2. Combined profit is (P − m)Q. Lost surplus relative to the competitive allocation is
      (A − m − Q)²/2. Market outcomes are rounded to two decimal places when needed. The slider compares equilibria,
      with no claim about the path by which firms would reach them.</p>
  </details>
</div>`;

export function mount(root:HTMLElement) {
  root.innerHTML=page;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const dropdown=root.querySelector<HTMLSelectElement>("#game")!;
  const btn=(s:string)=>root.querySelector<HTMLButtonElement>("#"+s)!;
  const start=btn("start"), advance=btn("advance"),prev=btn("previous"),leave=btn("leave");
  let active:Game="competition", change:Shock="cost";
  let walk:{ steps:ReturnType<typeof walkthrough>; index:number }|undefined;
  const plot=marketGraph(at("#plot"));
  const setShock=([["cost","Raise cost"],["demand","Raise demand"]] as const)
    .map(([id,label])=>({id,node:button(at("#shock"),label,()=>{
      change=id;
      player.seek(0);
      paint(0);
    })}));
  for (const game of games) dropdown.append(new Option(profiles[game].name,game));
  dropdown.onchange=()=>choose(games[dropdown.selectedIndex]!);
  function choose(game:Game){
    player.pause();
    active=game;
    paint(player.position());
  }
  function ready(n:number){
    start.disabled=!n;
    start.textContent=n?"Walk through "+n+(n===1?" row":" rows"):"Choose at least one row";
  }
  const table=marketTable(root.querySelector("table")!,choose,ready);
  ready(table.selected().length);
  function paint(p:number){
    const frame=walk?.steps[walk.index];
    const game=frame?.game??active;
    const scenario=conditions(change,p);
    const {A,m}=scenario;
    const outcomes=games.map(id=>market(id,scenario));
    const value=outcomes[games.indexOf(game)]!;
    const info=profiles[game];
    const gap=value.kind==="conditional";
    dropdown.value=game;
    dropdown.disabled=!!walk;
    for(const {node,id} of setShock){
      node.disabled=!!walk;
      node.setAttribute("aria-pressed",String(id===change));
    }
    at("#givens").textContent=(gap?"First four only     ":"")+"P = "+number(A)+" − Q     ·     m = "+number(m);
    plot(value);
    at("#firm").hidden=!gap;
    at("#legend").hidden=gap;
    at("#legend").textContent=game==="monopoly"?"The smaller dot marks MR = MC. The larger one gives the selling price.":
      game==="bertrand"||game==="cournot"?"Solid dot for "+info.name+". Open ring for "+(game==="bertrand"?"Cournot":"Bertrand")+" with the same costs.":
      "The dot marks the competitive price and quantity. MC is marginal cost.";
    at("#which").textContent=walk ? "Step "+(walk.index+1)+" of "+walk.steps.length :
      gap?"A different set of assumptions":"One period   ·   Market totals";
    at("#game-title").textContent=info.name;
    at("#different").textContent=info.change;
    at("#why").textContent=info.explain;
    at("#chosen-result").textContent=gap ? "Price and quantity undetermined" :
      "Q = "+number(value.Q)+"      P = "+number(value.P);
    const firm=at("#firm-value");
    if(gap) firm.textContent="The first four columns still use the stated market parameters.";
    else if (value.firmQ===undefined) firm.textContent="The Bertrand pair reaches this same price for a different reason.";
    else if (game==="monopoly") firm.textContent="For one seller, firm and market output coincide.";
    else {
      const other=outcomes.find(o=>o.game===(game==="cournot"?"bertrand":"cournot"))!;
      if(other.kind==="computed") firm.textContent="Each firm sells "+number(value.firmQ)+
        " units. In "+profiles[other.game].name+" each would sell "+number(other.Q/2)+".";
    }
    at(".travel").hidden=!!walk||gap;
    at("#walk").hidden=!walk;
    start.hidden=!!walk;
    if(walk && frame){
      prev.disabled=walk.index===0;
      advance.textContent=walk.index===walk.steps.length-1?"Finish":"Next case";
      at("#walk dl").replaceChildren(...frame.values.flatMap(field=>{
        const dt=document.createElement("dt"),dd=document.createElement("dd");
        dt.textContent=field.label; dd.textContent=field.value;
        return [dt,dd];
      }));
    }
    table.render(game,outcomes,frame?.values.map(v=>v.id));
  }
  const player=timeline(at(".travel"),{id:"market-intervention",label:"Change one parameter",
    durationMs:3100,stops:["Baseline","+3"],paint,
    reading:beat=>beat===0?"Original parameters":(change==="cost"?"Cost m":"Demand A")+" rises by "+number(Math.round(beat*30)/10)});
  function visit(){
    paint(player.position());
    at("#game-title").focus();
  }
  function end(){
    walk=undefined;
    paint(player.position());
    start.focus();
  }
  start.onclick=()=>{
    player.pause();
    walk={index:0,steps:walkthrough(table.selected(),conditions(change,player.position()))};
    visit();
  };
  advance.onclick=()=>{
    if(!walk)return;
    if(walk.index===walk.steps.length-1) return end();
    walk.index++;
    visit();
  };
  prev.onclick=()=>{ if(walk && walk.index>0){walk.index--;visit();} };
  leave.onclick=end;
  return {pause:player.pause,dispose(){
    player.dispose();
    table.dispose();
    dropdown.onchange=null;
    for(const node of root.querySelectorAll("button"))node.onclick=null;
  }};
}
