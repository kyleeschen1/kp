import {svg} from "../night/dom.ts";
import {paintMark,place} from "../face/paint.ts";
import {typeset} from "../face/typeset.ts";
import type {Segment} from "../night/directed.ts";
import type {Box} from "../face/box.ts";
import type {Transfer} from "./transfer-model.ts";

export const matrix=(m:DOMMatrix)=>`matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`;
export const mix=(a:number,b:number,t:number)=>a+t*(b-a);
export function label(host:SVGElement,box:Box,color="var(--accent)"){
  const g=svg(host,"g",{color});
  for(const m of box.marks)paintMark(g,m);
  return g;
}
export function parent(host:HTMLElement){
  const paper=svg(host,"svg",{"aria-hidden":"true",class:"paper"});
  const layer=svg(paper,"g");
  host.scrollTo(40,36);
  return {paper,layer,host};
}
export type Pane=ReturnType<typeof parent>;
export function graph(g:SVGGElement,s:Segment){
  const point=({x,y}:{x:number;y:number})=>({x:(x-114)*.62,y:(y-120)*.62});
  const a=point(s.start),b=point(s.end);
  svg(g,"path",{d:"M-70.68 -76V90.52H71",fill:"none",stroke:"var(--axis)"});
  if(s.dx&&s.dy){
    svg(g,"path",{d:`M${a.x} ${a.y}H${b.x}V${b.y}Z`,fill:"var(--tint)"});
    svg(g,"line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:"currentColor","stroke-width":2});
  }
  const names=s.dx===0&&s.dy===0?[[a,"P = Q"]] as const:[[a,"P"],[b,"Q"]] as const;
  for(const [p,name] of names){
    svg(g,"circle",{cx:p.x,cy:p.y,r:4,fill:"currentColor"});
    svg(g,"text",{x:p.x-4,y:p.y+(p.y>0?23:-13),fill:"currentColor"},name);
  }
  if(s.dx){
    svg(g,"line",{x1:a.x,y1:a.y,x2:b.x,y2:a.y,stroke:"var(--relation)","stroke-width":2});
    label(g,typeset("Δx"),"var(--relation)").setAttribute("transform",
      `translate(${(a.x+b.x)/2-14} ${a.y+(a.y>0?-8:20)}) scale(19)`);
  }
  if(s.dy){
    const d=Math.sign(b.y-a.y);
    svg(g,"line",{x1:b.x,y1:a.y,x2:b.x,y2:b.y,stroke:"var(--accent)","stroke-width":2});
    svg(g,"path",{d:`M${b.x} ${b.y}l-5 ${-10*d}h10Z`,fill:"var(--accent)"});
  }
  return {x:b.x+13,y:(a.y+b.y)/2+(s.dy?6:31),size:23};
}

export function table(g:SVGGElement){
  const data=svg(g,"g",{"data-table":"weights"});
  const row=(y:number,key:string,value:string)=>{
    const item=svg(data,"g",{transform:`translate(0 ${y})`});
    svg(item,"path",{d:"M-112 -29H112",stroke:"var(--rule)"});
    svg(item,"text",{x:-99,y:1,fill:"currentColor"},key);
    if(value)label(item,typeset(value),"var(--ink)").setAttribute("transform","translate(62 2) scale(22)");
    return item;
  };
  row(-49,"Count, n","12");
  row(1,"Sample, x","3");
  const last=row(51,"Weight, k","");
  const base=svg(data,"path",{d:"M-112 72H112",stroke:"var(--rule)"});
  const cell=svg(last,"g",{"data-cell":"weight",transform:"translate(62 2)"});
  return {cell,release(k:number){
    last.setAttribute("opacity",String(1-k));
    base.setAttribute("transform","translate(0 "+(-50*k)+")");
  }};
}
export function receiver(g:SVGGElement,model:Transfer){
  const {box,rest,start,payload}=model;
  const size=Math.min(29,248/box.width);
  const offset={x:-box.width*size/2,y:size*(box.rise-box.depth)/2};
  const math=svg(g,"g",{transform:`translate(${offset.x} ${offset.y}) scale(${size})`});
  const paths=rest.map(({end})=>paintMark(math,end));
  const vacancy=svg(math,"rect",{x:start.x-.04,y:start.y-payload.rise-.07,width:payload.width+.08,
    height:payload.rise+payload.depth+.14,rx:.065,stroke:"var(--accent)",fill:"var(--warm)",
    "stroke-dasharray":".12 .10","stroke-width":.025});
  const destination=svg(math,"g",{"data-slot":model.route==="distance"?"base":"numerator",transform:`translate(${start.x} ${start.y})`});
  return {destination,x:offset.x+size*start.x,y:offset.y+size*start.y,size,paint(r:number,t:number){
    for(const [i,{begin,end}] of rest.entries()){
      const path=paths[i]!;
      place(path,{...end,x:mix(begin.x,end.x,r),y:mix(begin.y,end.y,r)});
      if(end.kind==="rule"&&begin.kind==="rule")
        path.setAttribute("d",`M0 ${-end.height/2}h${mix(begin.width,end.width,r)}v${end.height}H0Z`);
    }
    vacancy.setAttribute("opacity",String(r*(1-t)));
  }};
}
