import { mathML } from "../face/reading.ts";
import { number } from "../night/dom.ts";
import { timeline } from "../night/timeline.ts";
import { retainedInk } from "./piece-ink.ts";
import { pieceTracks } from "./piece-tracks.ts";
import { checkedGrid,dimensions,monomial,names,participates,times,type Grid,type Spot } from "./power-grid.ts";
import { decimal } from "./spring-run.ts";
import "./pressure.css";

function prepare(spot:Spot){
  const proof=monomial(spot),path=pieceTracks(proof);
  return {spot,proof,path};
}
type Entry=ReturnType<typeof prepare>;
function project(tr:HTMLTableRowElement,{spot,proof,path}:Entry){
  const button=document.createElement("button");
  const {m,n}=spot;
  button.dataset["m"]=String(m);button.dataset["n"]=String(n);
  tr.insertCell().append(button);
  const move=retainedInk(button,path,proof.attention,proof.id+"/");
  let spoken=-1;
  function paint(p:number){
    move(p);
    const i=Math.floor(p*2+.5);
    if(i!==spoken){
      const step=proof.steps[i]!;
      button.setAttribute("aria-label",`Row ${m}, column n = ${n}. ${step.name}. ${step.reading}`);
      spoken=i;
    }
  }
  paint(0);
  return {spot,button,paint,proof};
}

function table(host:HTMLElement,size:number){
  const start=performance.now();
  const rows=Array.from({length:size},(_,r)=>Array.from({length:size},(_,c)=>prepare({m:r+1,n:c+2})));
  const prepared=performance.now();
  const table=document.createElement("table");
  table.setAttribute("aria-label","Powers of y by row and x by column");
  const top=table.createTHead().insertRow();
  const heading=(tr:HTMLTableRowElement,label:string,scope:"row"|"col")=>{
    const th=document.createElement("th");th.scope=scope;th.textContent=label;tr.append(th);
  };
  heading(top,"m, n","col");
  for(const cell of rows[0]!)heading(top,"n = "+cell.spot.n,"col");
  const body=table.createTBody();
  const entries=rows.flatMap(row=>{
    const tr=body.insertRow();
    heading(tr,"m = "+row[0]!.spot.m,"row");
    return row.map(cell=>project(tr,cell));
  });
  host.replaceChildren(table);
  const mounted=performance.now();
  const count=rows.flat().reduce((sum,cell)=>sum+cell.path.material.size,0);
  const data={size:String(size),marks:String(count),prepareMs:String(prepared-start),mountMs:String(mounted-prepared)};
  Object.assign(host.dataset,data);
  return {entries,data};
}

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="power-grid">
    <div class="controls">
      <label>Table <select id="size"></select></label>
      <label>Move <select id="scope"><option value="cell">One cell</option>
        <option value="row">One row</option><option value="all">All cells</option></select></label>
      <a id="here">Link to this reading</a>
    </div>
    <div id="time"></div>
    <div class="controls chosen"><p id="point"></p><p id="reason"></p>
      <span class="accessible"></span></div>
    <div id="powers"></div>
    <p class="note">Choose an entry by clicking or using the arrow keys. Scroll for more entries. Row m gives the power of y. Column n gives the original power of x. Powers of one are shown explicitly.</p>
    <div class="controls foot"><a href="?view=rules&row=power#row-explanation">Read the power rule</a>
      <a href="?view=drills&table=rules&row=power&mode=fresh">Try a new power</a></div>
    <details class="line"><summary>What moves on this page?</summary>
      <p id="counts"></p><p id="cost" class="note"></p>
    </details>
  </div>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const size=root.querySelector<HTMLSelectElement>("#size")!,scope=root.querySelector<HTMLSelectElement>("#scope")!;
  for(const d of dimensions)size.add(new Option(d+" × "+d,String(d)));
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  size.value=String(decimal(params,"size",8,4,16,4));
  scope.value=params.get("scope")??"row";
  let grid=checkedGrid(Number(size.value),scope.value,decimal(params,"m",2,1,16,1),decimal(params,"n",3,2,17,1));
  let model=table(q("powers"),grid.size);
  type Cell=(typeof model.entries)[number];
  let active:Cell[]=[],selected:Cell,shown:number|undefined;
  function update(next:Grid){
    grid=next;
    const {size,chosen:{m,n}}=grid;
    const {entries,data}=model;
    selected=entries[(m-1)*size+n-2]!;
    active=[];
    for(const cell of entries){
      const participating=participates(next,cell.spot);
      cell.button.classList.toggle("moves",participating);
      cell.button.tabIndex=cell===selected?0:-1;
      cell.button.setAttribute("aria-pressed",String(cell===selected));
      if(participating)active.push(cell);else cell.paint(0);
    }
    q("point").textContent=`m = ${m}, n = ${n}`;
    q("counts").textContent=`${active.length} of ${size*size} entries use this clock. The whole table retains ${data.marks} independently placed glyphs, including those used only between endpoints.`;
    q("cost").textContent=`This build took ${number(Number(data.prepareMs),1)} ms to prepare and ${number(Number(data.mountMs),1)} ms to attach the table. These times exclude downloading, browser layout and paint.`;
    shown=undefined;
  }
  function paint(p:number){
    for(const cell of active)cell.paint(p);
    const i=Math.floor(p*2+.5);
    if(shown!==i){
      const step=selected.proof.steps[i]!;
      q("reason").textContent=step.explain;
      root.querySelector(".accessible")!.innerHTML=mathML(step.notation);
      shown=i;
    }
    const {m,n}=grid.chosen;
    const state=new URLSearchParams({view:"pressure",size:size.value,scope:grid.scope,m:String(m),n:String(n),at:String(Math.round(p*1000))});
    q("here").setAttribute("href","?"+state);
  }
  update(grid);
  const clock=timeline(q("time"),{id:"power-grid",durationMs:times.reduce((a,b)=>a+b,0),intervalsMs:times,
    stops:names,label:"Differentiate with respect to x",paint,reading:b=>b===0?"Start with the function.":b===1?
      "Use n as a multiplier.":b===2?"Read the partial derivative.":"Follow the power of x."});
  function select(m:number,n:number,focus:boolean){
    clock.pause();
    update(checkedGrid(Number(size.value),scope.value,m,n));
    paint(clock.position());
    if(focus)selected.button.focus();
  }
  size.addEventListener("change",()=>{
    const width=Number(size.value);
    clock.pause();
    model=table(q("powers"),width);
    select(Math.min(width,grid.chosen.m),Math.min(width+1,grid.chosen.n),false);
  },{signal});
  scope.addEventListener("change",()=>select(grid.chosen.m,grid.chosen.n,false),{signal});
  q("powers").addEventListener("click",e=>{
    if(!(e.target instanceof Element))return;
    const b=e.target.closest("button");
    if(b)select(Number(b.dataset["m"]),Number(b.dataset["n"]),false);
  },{signal});
  q("powers").addEventListener("keydown",e=>{
    const {m,n}=grid.chosen;
    const delta=new Map([["ArrowLeft",[0,-1]],["ArrowRight",[0,1]],["ArrowUp",[-1,0]],["ArrowDown",[1,0]]]).get(e.key);
    if(!delta)return;
    e.preventDefault();
    select(Math.min(grid.size,Math.max(1,m+delta[0]!)),Math.min(grid.size+1,Math.max(2,n+delta[1]!)),true);
  },{signal});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}
