import {readingPosition,turnDuration} from "../captions/score.ts";
import {smooth} from "../passage/corridor.ts";
import {splitMs} from "../lesson-time.ts";
import {heading} from "../circle/model.ts";
import {locate,pose,steps,targets,type Step,type Target} from "./model.ts";
import {bindInk} from "./ink.ts";

const root=document.documentElement;
const figure=document.querySelector("figure")!;
const ink=bindInk(figure);
const sections=steps.map(id=>document.getElementById(id)!);
const control=(id:string)=>document.querySelector<HTMLInputElement>("#"+id)!;
const slider=document.querySelector<HTMLInputElement>("[type=range]")!;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const split=document.querySelector<HTMLButtonElement>("#split")!;
const settings=document.querySelector("details")!;
const B=figure.querySelector<SVGSVGElement>("#B")!;
let direct:{y:number;step:Step;progress:number}|undefined;
let duration=0,stops:number[]=[],raf=0;
let current=pose("vector",0),progress=0,started=false;
let override:Target|undefined,preview:Target|undefined;
let flat=false,weight=1;
let tilt:{from:number;to:number;start:number}|undefined;
function schedule(){
  if(!raf)raf=requestAnimationFrame(tick);
}
function compare(){
  ink.planes(weight,flat,control("depth").checked,control("dim").checked);
  split.setAttribute("aria-pressed",String(flat));
  const label=flat?"Overlay the grids":"Compare side by side";
  if(split.textContent!==label)split.textContent=label;
}
// A range selection has more precision than an integral scroll pixel.
// Keep that sample until native travel actually moves away from the stop.
function position(){
  if(direct&&Math.abs(scrollY-direct.y)<.6)return direct;
  direct=undefined;
  return locate(scrollY,stops,duration);
}
// Browser scroll events already run at the document's rendering cadence.
// Sampling here also makes a reverse step visible in the very next frame.
function travel(){
  const next=position();
  if(next.step!==current.step||next.progress!==progress)render(next.step,next.progress);
}
function tick(time:number){
  raf=0;
  if(!tilt)return;
  const t=smooth((time-tilt.start)/(splitMs/4));
  weight=tilt.from+(tilt.to-tilt.from)*t;
  compare();
  if(t<1)schedule();
  else tilt=undefined;
}
function focus(){
  const target=preview??override;
  if(current.step==="vector"||current.step==="components")
    ink.draw(target?{...current,first:1,second:1}:current);
  ink.highlight(target??current.cue,override);
}
function render(step:Step,p:number){
  if(step!==current.step||!started){
    started=true;
    for(const section of sections){
      if(section.id===step)section.setAttribute("aria-current","step");
      else section.removeAttribute("aria-current");
    }
    tilt=preview=override=undefined;
    flat=false;
    weight=1;
  }
  progress=p;
  current=pose(step,p);
  if(step!=="components"&&step!=="vector")ink.draw(current);
  if(step==="compare")compare();
  if(step==="rotate"){
    slider.value=String(Math.round(current.frame.degrees));
    slider.setAttribute("aria-valuetext",slider.value+" degrees");
  }
  focus();
}
function measure(){
  const em=parseFloat(getComputedStyle(figure).fontSize);
  const anchor=Math.max(figure.offsetHeight+em*.7,Math.min(innerHeight*readingPosition,figure.offsetHeight+em));
  duration=reduced.matches?0:turnDuration(em,innerHeight);
  root.style.setProperty("--anchor",anchor+"px");
  root.style.setProperty("--travel",duration+"px");
  stops=sections.map(s=>s.getBoundingClientRect().top+scrollY-anchor);
  const next=position();
  render(next.step,next.progress);
}
function seek(step:Step,p=0){
  const index=steps.indexOf(step);
  const y=stops[index]!+(step==="rotate"?duration*p:step==="components"?duration*.55*p:0);
  direct={step,y,progress:p};
  scrollTo({top:y,behavior:"instant"});
  render(step,p);
}
function visit(){
  const step=steps.find(id=>location.hash==="#"+id);
  if(step)seek(step,step==="components"||reduced.matches?1:0);
}
function turnTo(degrees:number){
  seek("rotate",Math.max(0,Math.min(90,degrees))/90);
}
slider.oninput=()=>turnTo(slider.valueAsNumber);
let drag:{id:number;matrix:DOMMatrix}|undefined;
function dragTo(e:PointerEvent){
  if(!drag||e.pointerId!==drag.id)return;
  const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix);
  if(Math.hypot(x,y)<12)return;
  const d=heading(x,y);
  turnTo(d>225?0:Math.round(d));
}
B.onpointerdown=e=>{
  if(current.step!=="rotate"||drag||e.button!==0)return;
  if(e.pointerType==="touch"&&!(e.target instanceof Element&&e.target.matches(".grip")))return;
  const matrix=B.getScreenCTM()?.inverse();
  if(!matrix)return;
  drag={id:e.pointerId,matrix};
  B.setPointerCapture(e.pointerId);
  if(!(e.target instanceof Element&&e.target.matches('.grip')))dragTo(e);
};
B.onpointermove=dragTo;
B.onlostpointercapture=()=>{drag=undefined;};

for(const target of targets){
  document.querySelectorAll<HTMLElement|SVGElement>(`[data-pick="${target}"]`).forEach(el=>{
    if(el instanceof HTMLButtonElement)el.disabled=false;
    const section=el.closest("section");
    function ready(){return !section||section.id===current.step;}
    el.onpointerenter=el.onfocus=()=>{if(ready()){preview=target;focus();}};
    el.onpointerleave=el.onblur=()=>{if(preview===target){preview=undefined;focus();}};
    el.onclick=()=>{
      if(!ready())seek(target==="one"||target==="two"?"matrix":"components",1);
      preview=undefined;
      override=override===target?undefined:target;
      focus();
    };
  });
}
for(const button of figure.querySelectorAll<HTMLButtonElement>("[data-frame]")){
  button.onclick=()=>{
    const to=button.dataset["frame"]==="A"?0:1;
    flat=false;
    if(reduced.matches){weight=to;compare();return;}
    tilt={from:weight,to,start:performance.now()};
    schedule();
  };
}
split.onclick=()=>{
  if(current.step!=="compare")seek("compare");
  tilt=undefined;
  weight=Math.round(weight);
  flat=!flat;
  compare();
};
function effects(){
  figure.toggleAttribute("data-glow",control("glow").checked);
  figure.toggleAttribute("data-dim",control("dim").checked);
  if(current.step==="compare")compare();
}
settings.addEventListener("change",effects);
settings.hidden=!new URLSearchParams(location.search).has("tune");
root.toggleAttribute("data-ready",true);
effects();
addEventListener("scroll",travel,{passive:true});
addEventListener("resize",measure);
addEventListener("hashchange",visit);
reduced.addEventListener("change",()=>{
  tilt=direct=undefined;
  weight=Math.round(weight);
  const step=current.step;
  measure();
  seek(step,reduced.matches?1:0);
});
const observer=new ResizeObserver(measure);
for(const el of [figure,...sections])observer.observe(el);
measure();
void document.fonts.ready.then(()=>{measure();visit();});
