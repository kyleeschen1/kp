import { svg,number } from "../night/dom.ts";
import { horizon, type Instant } from "./orbit.ts";
import { quantities,traces,type Quantity,type Run } from "./spring-run.ts";

// All three plots use the same time axis. The sampled paths are context,
// never a second clock or the source of the selected value.
const px=(t:number)=>42+t/horizon*424;
const py=(v:number,max:number)=>58-43*v/max;
const raw=(n:number)=>String(Number(n.toFixed(4)));

function plot(parent:HTMLElement,q:Quantity){
  const {name,unit}=quantities[q];
  const figure=document.createElement("figure");
  figure.dataset["trace"]=q;
  const title=document.createElement("figcaption"), amount=document.createElement("output");
  amount.setAttribute("aria-live","off");
  title.append(name,amount);figure.append(title);parent.append(figure);
  const ink=svg(figure,"svg",{viewBox:"0 0 486 117",role:"img"});
  const high=svg(ink,"text",{x:34,y:20,"text-anchor":"end"});
  const low=svg(ink,"text",{x:34,y:106,"text-anchor":"end"});
  svg(ink,"path",{d:"M42 8V108 M42 58H466",class:"axes"});
  for(const t of [2,4,6,8])svg(ink,"path",{d:`M${px(t)} 55v6`,class:"axes"});
  const context=svg(ink,"path",{class:"trace"});
  const guide=svg(ink,"line",{y1:7,y2:108,class:"guide"});
  const point=svg(ink,"circle",{class:"reading-dot",r:5.5});
  if(q==="a"){
    ink.setAttribute("viewBox","0 0 486 144");
    for(const t of [0,2,4,6,8])svg(ink,"text",{x:px(t),y:134,"text-anchor":"middle"},String(t)+(t===8?" s":""));
  }
  function set(run:Run){
    const limit=run.scale[q];
    high.textContent=number(limit,2);
    low.textContent=number(-limit,2);
    context.setAttribute("d","M"+run.points.map(p=>raw(px(p.t))+" "+raw(py(p[q],limit))).join("L"));
  }
  function show(run:Run,frame:Instant){
    const x=raw(px(frame.t));
    point.setAttribute("cx",x);point.setAttribute("cy",raw(py(frame[q],run.scale[q])));
    guide.setAttribute("x1",x);guide.setAttribute("x2",x);
    amount.value=number(frame[q],3)+" "+unit;
    ink.setAttribute("aria-label",name+" at "+number(frame.t,3)+" seconds is "+amount.value);
  }
  return {ink,show,set};
}

export function drag(ink:SVGSVGElement,hit:SVGElement,signal:AbortSignal,action:(x:number)=>void){
  function move(e:PointerEvent){
    const matrix=ink.getScreenCTM();
    if(matrix)action(new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()).x);
  }
  hit.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    hit.setPointerCapture(e.pointerId);move(e);
  },{signal});
  hit.addEventListener("pointermove",e=>{if(hit.hasPointerCapture(e.pointerId))move(e);},{signal});
}

export function graphs(host:HTMLElement,signal:AbortSignal,seek:(p:number)=>void){
  const figures=traces.map(q=>plot(host,q));
  for(const {ink} of figures)drag(ink,ink,signal,x=>seek(Math.max(0,Math.min(1,(x-42)/424))));
  return {
    set:(r:Run)=>figures.forEach(f=>f.set(r)),
    show:(r:Run,s:Instant)=>figures.forEach(f=>f.show(r,s))
  };
}
