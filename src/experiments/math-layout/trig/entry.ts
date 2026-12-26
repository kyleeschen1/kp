import {degreesText,heading,mirror} from "../circle/model.ts";
import {readingPosition,turnDuration} from "../captions/score.ts";
import {drawing,opening,scene,steps,type Leg} from "./model.ts";

const root=document.documentElement;
const figure=document.querySelector("figure")!;
const plot=document.querySelector<SVGSVGElement>(".diagram")!;
const point=plot.querySelector<SVGGElement>("#point")!;
const sections=steps.map(id=>document.getElementById(id)!);
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const reflect=document.querySelector<HTMLButtonElement>("#reflect")!;
const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>("[data-leg]"));
const value=document.getElementById("value")!;
const ink=Object.fromEntries(Array.from(plot.querySelectorAll("[id]"),e=>[e.id,e]));
function attr(id:string,key:string,v:number|string){
  ink[id]!.setAttribute(key,String(v));
}
let stops:number[]=[],duration=1,frame=0;
let pose:ReturnType<typeof scene>=opening;
let manual:number|undefined,selected:Leg|undefined,preview:Leg|undefined;
function paint(){
  const degrees=manual??pose.degrees;
  const d=drawing({...pose,degrees},preview??selected);
  plot.setAttribute("viewBox",d.viewBox);
  attr("mark","r",4.6+3*pose.spread);
  attr("hit","r",24+26*pose.spread);
  attr("point","transform","translate("+d.point+")");
  attr("point","aria-valuenow",degrees);
  attr("point","aria-valuetext",degreesText(degrees));
  attr("turn","d",d.angle);
  attr("length","d",d.rim);
  attr("length","opacity",pose.arc);
  attr("theta","transform","translate("+d.label+")");
  attr("theta","opacity",d.theta);
  attr("radius","d","M0 0L"+d.point);
  attr("horizontal","d",d.x);
  attr("vertical","d",d.y);
  attr("horizontal","opacity",d.horizontal);
  attr("vertical","opacity",d.vertical);
  attr("trace","opacity",pose.spread);
  attr("scale","opacity",1-pose.spread);
  attr("turn","opacity",1-pose.spread);
  attr("curve","d",d.trace);
  attr("guide","d",d.guide);
  attr("tip","transform","translate("+d.tip+")");
  if(value.textContent!==d.readout)value.textContent=d.readout;
  for(const button of buttons)button.setAttribute("aria-pressed",String(selected===button.dataset["leg"]));
}
function project(force=false){
  const next=scene(stops,scrollY,duration,reduce.matches);
  const changed=next.step!==pose.step||next.degrees!==pose.degrees||next.spread!==pose.spread;
  if(!changed&&!force)return;
  if(changed)manual=selected=preview=undefined;
  pose=next;
  for(const section of sections){
    if(section.id===pose.step)section.setAttribute("aria-current","step");
    else section.removeAttribute("aria-current");
  }
  paint();
}
// Only reflow changes the stops. Ordinary scrolling reads one coordinate.
function measure(){
  const em=parseFloat(getComputedStyle(figure).fontSize);
  const anchor=Math.min(readingPosition*innerHeight,figure.offsetHeight+em);
  duration=reduce.matches?0:turnDuration(em,innerHeight);
  root.style.setProperty("--anchor",anchor+"px");
  root.style.setProperty("--travel",duration+"px");
  stops=sections.map(s=>s.getBoundingClientRect().top+scrollY-anchor);
  project(true);
}
function visit(){
  const i=steps.findIndex(id=>"#"+id===location.hash);
  if(i<0)return;
  scrollTo({top:stops[i]!,behavior:"instant"});
  project();
}
function setAngle(d:number){
  manual=Math.max(0,Math.min(360,d));
  paint();
}
for(const [name,v] of Object.entries({role:"slider",tabindex:"0","aria-label":"Angle in degrees",
  "aria-valuemin":"0","aria-valuemax":"360"}))point.setAttribute(name,v);
point.onkeydown=e=>{
  const delta=e.shiftKey?15:1;
  const current=manual??pose.degrees;
  const d=new Map([["ArrowLeft",current-delta],["ArrowDown",current-delta],["ArrowRight",current+delta],
    ["ArrowUp",current+delta],["Home",0],["End",360]]).get(e.key);
  if(d!==undefined){e.preventDefault();setAngle(d);}
};
let drag:{id:number;matrix:DOMMatrix}|undefined;
point.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const matrix=plot.getScreenCTM()?.inverse();
  if(!matrix)return;
  drag={id:e.pointerId,matrix};
  point.setPointerCapture(e.pointerId);
};
point.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix);
  if(Math.hypot(x,y)>6)setAngle(Math.round(heading(x,y)));
};
point.onlostpointercapture=()=>{drag=undefined;};
reflect.hidden=false;
reflect.onclick=()=>setAngle(mirror(manual??pose.degrees));
for(const button of buttons){
  button.disabled=false;
  const leg=button.dataset["leg"]==="x"?"x":"y";
  button.onpointerenter=button.onfocus=()=>{preview=leg;paint();};
  button.onpointerleave=button.onblur=()=>{preview=undefined;paint();};
  button.onclick=()=>{selected=selected===leg?undefined:leg;preview=undefined;paint();};
}
root.toggleAttribute("data-ready",true);
addEventListener("scroll",()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;project();});},{passive:true});
addEventListener("resize",measure);
addEventListener("hashchange",visit);
reduce.addEventListener("change",measure);
const observer=new ResizeObserver(measure);
for(const el of [figure,...sections])observer.observe(el);
measure();
void document.fonts.ready.then(()=>{measure();visit();});
