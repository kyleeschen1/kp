import {hybridResponse,scrollMotion} from "../passage/compact-scroll.ts";
import {movingAt,span,stageAt} from "../passage/corridor.ts";
import {coordinates,scene,turn} from "./model.ts";
import {LayoutGap} from "../layout-values.ts";

const doc=document.querySelector("main")!;
const stage=document.querySelector<HTMLElement>("#stage")!;
const angle=document.querySelector<HTMLInputElement>("#angle")!;
const moment=document.querySelector<HTMLAnchorElement>("#moment")!;
const form=document.querySelector<HTMLButtonElement>("#form")!;
const symbols=document.querySelector<HTMLElement>("#symbols")!;
const numbers=document.querySelector<HTMLElement>("#numbers")!;
const digits=Array.from(document.querySelector<HTMLTemplateElement>("#digits")!.content.querySelectorAll("path"),p=>p.getAttribute("d")!);
const slots=[...turn(0).entries.map(v=>v.id),"abscissa","ordinate"].map(id=>{
  const marks=Array.from(numbers.querySelectorAll(`[data-value="${id}"]`));
  const sign=marks.length===6?marks.shift():undefined;
  if(marks.length!==5||digits.length!==10)throw new LayoutGap(id,"Expected four digits and a decimal point.");
  return {marks,sign,last:""};
});
// The equation is typeset once. No DOM geometry or TeX parsing occurs
// as the angle changes, including when the sign rounds to zero.
function displayNumbers({entries,point}:ReturnType<typeof turn>){
  const values=[...entries.map(v=>v.value),point.x,point.y];
  slots.forEach((slot,i)=>{
    const {marks,sign,last}=slot;
    const value=values[i]!;
    const text=Math.abs(value).toFixed(3);
    if(sign)sign.setAttribute("visibility",value<0&&text!=="0.000"?"visible":"hidden");
    marks.forEach((mark,j)=>{
      if(j!==1&&last[j]!==text[j])mark.setAttribute("d",digits[Number(text[j])]!);
    });
    slot.last=text;
  });
  const [a,b,c,d,x,y]=values.map(v=>Number(v.toFixed(3)));
  numbers.setAttribute("aria-label",`Rounded matrix with rows ${a}, ${b} and ${c}, ${d} times (1, 0) gives (${x}, ${y}).`);
}
const circle=document.querySelector<SVGSVGElement>("#circle")!;
const point=circle.querySelector("#point")!,radius=circle.querySelector("#radius")!;
const guides=circle.querySelector("#guides")!,arc=circle.querySelector("#arc")!;
const rows=Array.from(doc.querySelectorAll<HTMLAnchorElement>("#angles a"),link=>({
  link,row:link.closest("tr")!,degrees:Number(new URL(link.href).searchParams.get("angle"))
}));
const fields=["degrees","x","y","z"] as const;
const values=fields.map(key=>({key,node:document.getElementById(key)!}));
const steps=Array.from(doc.querySelectorAll<HTMLElement>("#cues section"));
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const motion=scrollMotion();
const response=hybridResponse("55","adaptive");
type Id=Parameters<typeof scene>[0];
let current:Id="start",progress=0;

function address(degrees:number){
  const url=new URL(location.href);
  url.hash="turn";
  url.searchParams.set("angle",String(degrees));
  if(numbers.hidden)url.searchParams.delete("form");
  else url.searchParams.set("form","numbers");
  return url.href;
}
function setForm(numeric:boolean){
  symbols.hidden=numeric;
  numbers.hidden=!numeric;
  form.textContent=numeric?"Symbols":"Numbers";
  for(const {link,degrees} of rows)link.href=address(degrees);
}
form.onclick=()=>{
  setForm(!!numbers.hidden);
  paint(current,progress);
};

function paint(id:Id,fraction:number){
  const {passage,state}=scene(id,fraction);
  current=id;
  progress=state.degrees/90;
  const text=coordinates(state);
  if(!numbers.hidden)displayNumbers(state);
  const x=94*state.point.x,y=-94*state.point.y;
  point.setAttribute("cx",String(x));
  point.setAttribute("cy",String(y));
  radius.setAttribute("d",`M0 0L${x} ${y}`);
  guides.setAttribute("d",`M${x} 0V${y}H0`);
  arc.setAttribute("d",`M94 0A94 94 0 0 0 ${x} ${y}`);
  circle.setAttribute("aria-label",`Unit circle at ${text.degrees}, point (${text.x}, ${text.y})`);
  for(const {key,node} of values)if(node.textContent!==text[key])node.textContent=text[key];
  stage.dataset["focus"]=passage.focus;
  doc.style.setProperty("--progress",progress*100+"%");
  angle.value=String(state.degrees);
  angle.setAttribute("aria-valuetext",text.degrees);
  moment.href=address(state.degrees);
  for(const step of steps)step.toggleAttribute("data-active",step.id===id);
  for(const {row,degrees} of rows){
    if(Math.abs(state.degrees-degrees)<.0005)row.setAttribute("aria-current","true");
    else row.removeAttribute("aria-current");
  }
}

// Measure normal-flow sentences on reflow only. The pinned illustration
// never supplies coordinates to the semantic clock during a scroll.
function measure(){
  const em=parseFloat(getComputedStyle(doc).fontSize);
  const height=stage.getBoundingClientRect().height;
  const band=height+1.3*em;
  doc.style.setProperty("--clearance",band+"px");
  const live=!reduce.matches&&innerHeight>band+6*em;
  doc.toggleAttribute("data-live",live);
  if(!live)return;
  const top=(id:string)=>document.getElementById(id)!.getBoundingClientRect().top+scrollY;
  const start=top("turn"),end=top("compare");
  const cue=document.querySelector<HTMLElement>("#turn p")!;
  const bottom=start+parseFloat(getComputedStyle(cue.parentElement!).paddingTop)+cue.getBoundingClientRect().height;
  const move=span(start,end,bottom,em,band,innerHeight,em,0,"lit",em,{source:start,target:end},
    {top:start,bottom,enclosed:true,railStart:top("column"),railEnd:end});
  return {band,move,column:top("column"),start:top("start")};
}
type Geometry=NonNullable<ReturnType<typeof measure>>;
let layout:Geometry|undefined;
let frame=0,owned:number|undefined;
function schedule(){
  if(!frame)frame=requestAnimationFrame(project);
}
function project(now:number){
  frame=0;
  if(!layout||scrollY===owned)return;
  owned=undefined;
  const {move,band,column,start}=layout;
  const y=scrollY+band;
  // A native fragment jump lands on a whole scroll pixel. Treat that
  // pixel as the cue's start even when the font placed it just above.
  const reached=(top:number)=>y>=top-1;
  const id=reached(move.end)?"compare":reached(move.start)?"turn":reached(column)?"column":reached(start)?"start":"question";
  const {travel,progress:p}=stageAt(move,(y-move.start)/move.length);
  if(id!=="turn"){
    motion.seed(y,now,{move:0,travel,progress:p});
    if(id!==current)paint(id,p);
    return;
  }
  const sample=motion.sample("hybrid",[move],{move:0,travel,progress:p},y,now,()=>{
    throw new LayoutGap("turn","The angle is driven by scroll distance.");
  },response);
  const visible=sample.pose?.progress??p;
  if(current!==id||progress!==visible)paint(id,visible);
  if(sample.pending)schedule();
}

// Browser scroll offsets round to pixels. A chosen angle retains its exact
// value until the reader actually moves to a different scroll offset.
function seek(fraction:number,align=true){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  if(layout){
    const {move,band}=layout;
    const travel=movingAt(move,fraction);
    if(align)window.scrollTo({top:move.start+travel*move.length-band,behavior:"instant"});
    owned=scrollY;
    motion.seed(scrollY+band,performance.now(),{move:0,travel,progress:fraction});
  }
  paint("turn",fraction);
}
function route(){
  const params=new URL(location.href).searchParams;
  setForm(params.get("form")==="numbers");
  const raw=params.get("angle");
  const degrees=Number(raw);
  if(location.hash==="#turn"&&raw?.trim()&&degrees>=0&&degrees<=90){
    seek(degrees/90);
    if(!layout)stage.scrollIntoView({block:"center"});
  }else{
    paint(current,progress);
    owned=undefined;
    motion.reset();
    schedule();
  }
}
function reflow(){
  const previous=layout;
  layout=measure();
  motion.reset();
  if(previous&&layout&&current==="turn")seek(progress,scrollY+previous.band>=previous.move.start-1);
  else if(layout)schedule();
}
angle.addEventListener("input",()=>{
  // Keep the thumb under the finger when the figure is still in the intro.
  seek(angle.valueAsNumber/90,!!layout&&scrollY+layout.band>=layout.move.start);
});
for(const link of [...rows.map(r=>r.link),moment])link.addEventListener("click",e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  history.pushState(null,"",link.href);
  route();
  angle.focus({preventScroll:true});
});
window.addEventListener("popstate",route);
window.addEventListener("hashchange",route);
window.addEventListener("scroll",schedule,{passive:true});
window.addEventListener("resize",reflow);
reduce.addEventListener("change",reflow);
doc.querySelector<HTMLElement>(".control")!.hidden=false;
layout=measure();
const observer=new ResizeObserver(reflow);
observer.observe(stage);
observer.observe(doc);
window.addEventListener("load",()=>requestAnimationFrame(route),{once:true});
route();
