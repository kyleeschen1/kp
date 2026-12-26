import {attention,number,quantities,read,scene,views,type View,type Quantity} from "./model.ts";
import {bindPlot} from "./plot.ts";

const get=(id:string)=>document.getElementById(id)!;
const stage=document.querySelector<HTMLElement>(".stage")!;
const input=document.querySelector<HTMLInputElement>("#input")!;
const beside=get("beside");
const example=get("example");
const graph=bindPlot(get("graph"),false,setX);
const rate=bindPlot(get("derivative"),true,setX);
const settings=document.querySelector("details")!;
const rows=Array.from(document.querySelectorAll<HTMLTableRowElement>("tr[data-x]"));
const extra=document.querySelector<HTMLTableRowElement>("#fractional")!;
const tabs=views.map(view=>document.querySelector<HTMLButtonElement>(`[data-view="${view}"]`)!);
let selection=read(new URL(location.href));
let peek:View|undefined;
let hover:Quantity|undefined,inspected:Quantity|undefined;
let hold:{view:View;id:number;start:number}|undefined;

const groups=quantities.map(role=>{
  const members=new Set(attention.transmissions.filter(link=>link.releaseMemberId==="reading."+role)
    .flatMap(link=>[link.releaseMemberId,link.receiveMemberId]));
  const marks=Array.from(members).flatMap(id=>Array.from(document.querySelectorAll(`[data-entity="${id}"]`)));
  const buttons=document.querySelectorAll<HTMLButtonElement>(`[data-inspect="${role}"]`);
  return {role,marks,buttons};
});
function highlight(){
  const target=hover??inspected;
  if(target)stage.dataset["inspecting"]=target;
  else delete stage.dataset["inspecting"];
  for(const {role,marks,buttons} of groups){
    for(const mark of marks)mark.toggleAttribute("data-lit",target===role);
    for(const button of buttons)button.setAttribute("aria-pressed",String(inspected===role));
  }
}
for(const {role,buttons} of groups){
  for(const button of buttons){
    button.onpointerenter=button.onfocus=()=>{hover=role;highlight();};
    button.onpointerleave=button.onblur=()=>{hover=undefined;highlight();};
    button.onclick=()=>{hover=undefined;inspected=inspected===role?undefined:role;highlight();};
  }
}

function save(){
  const url=new URL(location.href);
  url.hash=selection.view;
  url.searchParams.set("x",String(selection.x));
  if(selection.beside)url.searchParams.set("beside","1");
  else url.searchParams.delete("beside");
  history.replaceState(null,"",url);
}
function values(){
  const {values:r}=scene(selection,peek);
  graph(r);rate(r);
  input.value=String(r.x);
  input.setAttribute("aria-valuetext",`${r.x}. Height ${r.height}. Slope ${r.slope}.`);
  get("x-value").textContent=number(r.x);
  get("height").textContent=number(r.height);
  get("slope").textContent=number(r.slope);
  for(const row of rows){
    if(Number(row.dataset["x"])===r.x)row.setAttribute("aria-current","true");
    else row.removeAttribute("aria-current");
  }
  extra.hidden=Number.isInteger(r.x);
  if(extra.hidden)extra.removeAttribute("aria-current");
  else {
    extra.setAttribute("aria-current","true");
    const next=rows.find(row=>Number(row.dataset["x"])>r.x)!;
    if(extra.nextElementSibling!==next)next.before(extra);
    [r.x,r.height,r.slope].forEach((v,i)=>{extra.cells[i]!.textContent=number(v);});
  }
  example.children[0]!.toggleAttribute("hidden",r.x===3);
  example.children[1]!.toggleAttribute("hidden",r.x!==3);
  explain();
}
function explain(){
  const {view,values:r}=scene(selection,peek);
  const together=stage.hasAttribute("data-split")?"The two readings match.":"The ring and point coincide.";
  get("observation").textContent=view==="derivative"?
    (r.height===r.slope?`${together} Height and slope are both ${r.slope}.`:
    `The tangent at the gold point has slope ${number(r.slope)}. The ring marks that value.`):
    r.height===r.slope?
    `At ${r.x}, the height and slope happen to be equal.`:
    r.x<0?"The point is above the axis, but the curve is falling.":
    `At ${r.x}, the height is ${r.height} and the slope is ${r.slope}.`;
}
function show(){
  const {view,retreat,beside:split}=scene(selection,peek);
  stage.dataset["main"]=view;
  stage.toggleAttribute("data-retreat",retreat);
  stage.toggleAttribute("data-split",split);
  beside.setAttribute("aria-pressed",String(split));
  explain();
  views.forEach((v,i)=>{
    tabs[i]!.setAttribute("aria-pressed",String(v===view));
    get(v).inert=v==="graph"?retreat:v!==view;
  });
  if(hover){hover=undefined;highlight();}
}
function setX(value:number){
  if(value===selection.x)return;
  selection={...selection,x:value};
  values();save();
}
input.oninput=()=>setX(input.valueAsNumber);
example.onclick=()=>setX(selection.x===3?2:3);
for(const row of rows)row.onclick=()=>setX(Number(row.dataset["x"]));
beside.onclick=()=>{
  selection.beside=!selection.beside;
  if(selection.view==="graph")selection.view="derivative";
  release();save();
};

function release(){
  hold=peek=undefined;
  show();
}
function choose(view:View){
  selection.view=view;
  if(view==="graph")selection.beside=false;
  release();save();
}
tabs.forEach((button,i)=>{
  const view=views[i]!;
  button.onpointerdown=e=>{
    if(hold||e.button!==0)return;
    button.setPointerCapture(e.pointerId);
    hold={view,id:e.pointerId,start:performance.now()};
    peek=view;show();
  };
  button.onpointerup=e=>{
    if(hold?.id!==e.pointerId)return;
    if(performance.now()-hold.start<350&&document.elementFromPoint(e.clientX,e.clientY)===button)choose(view);
    else release();
  };
  button.onlostpointercapture=e=>{if(hold?.id===e.pointerId)release();};
  button.onkeydown=e=>{
    if(e.key===" "){
      e.preventDefault();
      if(!e.repeat){peek=view;show();}
    }
  };
  button.onkeyup=e=>{if(e.key===" "){e.preventDefault();release();}};
  button.onblur=()=>{if(!hold&&peek===view)release();};
  // Native keyboard and assistive clicks carry no pointer sequence.
  button.onclick=e=>{if(e.detail===0)choose(view);};
});
addEventListener("blur",release);
addEventListener("keydown",e=>{
  if(e.key!=="Escape")return;
  if(peek)release();
  else if(inspected||hover){inspected=hover=undefined;highlight();}
  else {selection.beside=false;choose("graph");}
});
addEventListener("hashchange",()=>{
  selection=read(new URL(location.href));
  inspected=undefined;highlight();release();values();
});
settings.hidden=!new URLSearchParams(location.search).has("tune");
settings.oninput=()=>{
  for(const box of settings.querySelectorAll<HTMLInputElement>("[type=checkbox]"))
    stage.toggleAttribute("data-no-"+box.value,!box.checked);
  stage.style.setProperty("--tilt",settings.querySelector<HTMLInputElement>("#tilt")!.value+"deg");
};
document.documentElement.toggleAttribute("data-ready",true);
show();values();highlight();
