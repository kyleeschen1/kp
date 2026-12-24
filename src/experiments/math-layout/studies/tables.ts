import {LayoutGap} from "../layout-values.ts";
import type {Notation} from "../cases.ts";
import {piecePlayer} from "../course/piece-player.ts";
import {notationView} from "../course/notation-view.ts";
import {row} from "../course/catalog.ts";
import {practice} from "./practice.ts";
import {modes,names,type Mode} from "./rule-cards.ts";
import {baseRule,difference,keyFormula,match,remainderFormula,type Match} from "./rule-match.ts";
import "./tables.css";

const contents=`<div class="keys pairing">
    <div id="q"></div><div id="R"></div>
  </div>
  <div class="controls" id="choose">
    <select aria-label="Direction" id="direction"><option value="integral">Integrate</option><option value="derivative">Differentiate</option></select>
    <label>Constant in the numerator <select id="coefficient"><option>2</option><option>3</option></select></label>
    <button id="pin">Pin this row</button><a id="share">Link here</a>
  </div>
  <div id="pinned" class="pairing line">
    <section><h3 id="caption"></h3><div id="fixed"></div></section>
    <div id="difference" aria-live="polite"></div>
  </div>
  <table aria-label="Compare a full match and a remainder"><thead><tr>
    <th scope="col">Numerator</th><th scope="col" id="from"></th><th scope="col" id="to"></th>
  </tr></thead><tbody></tbody></table>
  <div class="line" id="rule">
    <h2>Why this rule fits</h2><div class="pairing"><div id="pattern"></div><p></p></div>
    <p><a href="?view=objects&id=calculus.substitution&role=rate">Where the inner derivative comes from</a>
      · <a href="?view=books&edition=integrals.1">Why complete the square?</a>
      · <a href="?view=integral&at=315">Compare the original split</a></p>
  </div>
  <div class="line"><h2>Practice this distinction</h2>
    <p>Put the reference away. You can return to this exact point.</p><div class="controls" id="practice"></div>
  </div>`;
const title=(v:Match)=>(v.direction==="integral"?"Integrate":"Differentiate")+" · "+v.split.numerator;
const clean=(s:string)=>s==="2"||s==="3"?Number(s):NaN;
// Each side is an independent statement. The same role can occur in
// both without being two owners of one placement in a combined formula.
function pair(host:HTMLElement,source:Notation,target:Notation){
  host.replaceChildren();
  notationView(host,source);host.append("→");notationView(host,target);
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  let active=match(params.get("direction")??"integral",clean(params.get("b")??"3"));
  const [way,n,other]=(params.get("pin")??(active.direction+"."+(active.b===3?2:3))).split(".");
  if(other!==undefined)throw new LayoutGap("pin","Use one fixed reading.");
  let pinned=match(way??"",clean(n??""));
  const raw=params.get("at")??(active.key==="integral.3"?"315":"0");
  if(!/^\d{1,4}$/.test(raw)||Number(raw)>1000)throw new LayoutGap("at","Use a position from 0 to 1000.");
  const page=document.createElement("section");
  page.className="rule-table panel";page.innerHTML=contents;
  root.append(page);
  const byId=(id:string)=>page.querySelector<HTMLElement>("#"+id)!;
  notationView(byId("q"),row(keyFormula,",","q′=2x+2"));
  notationView(byId("R"),row(remainderFormula,",","R′=",{numerator:"1",denominator:"q"}));
  pair(byId("pattern"),...baseRule.pair);
  byId("rule").querySelector("p")!.textContent=baseRule.claim+
    " Here q = (x + 1)² + 4 stays positive. Read the relationship backward to integrate. An added constant contributes zero to the derivative.";
  const direction=page.querySelector<HTMLSelectElement>("#direction")!;
  const intercept=page.querySelector<HTMLSelectElement>("#coefficient")!;
  const tbody=page.querySelector("tbody")!;
  const stage=document.createElement("tr"),calculation=stage.insertCell();
  stage.className="stage";
  calculation.colSpan=3;
  const study=document.createElement("div");calculation.append(study);
  let play:ReturnType<typeof piecePlayer>|undefined;
  let progress=0;
  const controller=new AbortController(),{signal}=controller;
  function pin(){
    byId("caption").textContent="Pinned · "+title(pinned);
    const fixed=byId("fixed");
    pair(fixed,pinned.input,pinned.output);
    fixed.dataset["key"]=pinned.key;
  }
  function explain(){
    const note=difference(pinned,active);
    const diff=byId("difference");
    diff.replaceChildren();
    diff.appendChild(document.createElement("p")).textContent=note.claim;
    for(const [kind,label,steps] of [["added","Now needed",note.added],["removed","No longer needed",note.removed],
      ["kept","In both",note.keep]] as const){
      if(!steps.length)continue;
      const line=diff.appendChild(document.createElement("p"));
      line.dataset["change"]=kind;
      line.appendChild(document.createElement("strong")).textContent=label+" · ";
      line.append(steps.join(" · "));
    }
  }
  function address(p:number){
    progress=p;
    const params=new URLSearchParams({view:"tables",direction:active.direction,b:String(active.b),
      pin:pinned.key,at:String(Math.round(1000*p))});
    byId("share").setAttribute("href","?"+params);
  }
  const rows=[2,3].map(b=>{
    const tr=document.createElement("tr"),th=tr.appendChild(document.createElement("th"));
    th.scope="row";
    const open=th.appendChild(document.createElement("button"));
    open.dataset["b"]=String(b);
    open.addEventListener("click",()=>activate(match(active.direction,b),0),{signal});
    return {b,tr,open,input:tr.insertCell(),output:tr.insertCell()};
  });
  function entries(){
    const reverse=active.direction==="integral";
    byId("from").textContent=reverse?"Integrand":"One primitive";
    byId("to").textContent=reverse?"Primitives":"Derivative";
    for(const {tr,b,open,input,output} of rows){
      const m=match(active.direction,b);
      open.textContent=m.split.numerator;
      input.replaceChildren();output.replaceChildren();
      const given=notationView(input,m.input),result=notationView(output,m.output);
      given.focus(reverse?"constant":"residual");result.focus(reverse?"residual":"constant");
      tbody.append(tr);
    }
  }
  function activate(item:Match,at:number){
    play?.dispose();
    const changed=item.direction!==active.direction;
    active=item;
    direction.value=active.direction;intercept.value=String(active.b);
    if(!tbody.childElementCount||changed)entries();
    for(const {b,open,tr} of rows){
      const selected=b===active.b;
      open.setAttribute("aria-pressed",String(selected));
      if(selected)tr.after(stage);
    }
    study.dataset["key"]=active.key;
    play=piecePlayer(study,active.proof,{initial:at,sample:address});
    explain();
  }
  pin();activate(active,Number(raw)/1000);
  byId("pin").addEventListener("click",()=>{
    pinned=active;pin();explain();address(progress);
  },{signal});
  const change=()=>activate(match(direction.value,clean(intercept.value)),0);
  direction.addEventListener("change",change,{signal});
  intercept.addEventListener("change",change,{signal});
  function ask(mode:Mode,button:HTMLButtonElement){
    // Detach the whole reading, including its TeX, MathML, SVG titles,
    // pause labels and pin. Keep the exact clock and nodes for return.
    play?.pause();
    const pane=practice(active,mode,()=>{
      if(signal.aborted)return;
      root.replaceChildren(page);button.focus();
    });
    root.replaceChildren(pane);
    pane.querySelector("input")!.focus();
  }
  for(const mode of modes){
    const b=byId("practice").appendChild(document.createElement("button"));
    b.dataset["mode"]=mode;b.textContent=names[mode];
    b.addEventListener("click",()=>ask(mode,b),{signal});
  }
  return {pause(){play?.pause();},dispose(){
    controller.abort();play?.dispose();
    if(!page.isConnected)root.replaceChildren();
  }};
}
